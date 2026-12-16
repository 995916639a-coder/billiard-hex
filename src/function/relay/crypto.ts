import { etc, getSharedSecret, schnorr } from "@noble/secp256k1";

export const KIND = 24747;
const hex = etc.bytesToHex;
const fromHex = etc.hexToBytes;
const bytes = (text: string) => new TextEncoder().encode(text);
const base64 = (data: Uint8Array) => btoa(String.fromCharCode(...data));
const decode = (text: string) => Uint8Array.from(atob(text), c => c.charCodeAt(0));
const digest = async (text: string) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes(text)));
export const nonce = () => hex(crypto.getRandomValues(new Uint8Array(16)));

export function parseInvite(text: string): string | null {
  const value = text.trim();
  if (!/^HEX-[A-Za-z0-9_-]{43}$/.test(value)) return null;
  const key = decode(value.slice(4).replaceAll("-", "+").replaceAll("_", "/") + "=");
  return inviteFor(key) === value ? hex(key) : null;
}

const inviteFor = (key: Uint8Array) => "HEX-" + base64(key).replaceAll("+", "-").replaceAll("/", "_").slice(0, 43);

export type Packet = {
  type: "hello" | "challenge" | "join" | "data" | "ack" | "beat" | "bye" | "full";
  attempt: string;
  link?: string;
  n?: number;
  text?: string;
};

export type RelayEvent = {
  id: string;
  pubkey: string;
  created_at: number;
  tags: string[][];
  kind: number;
  content: string;
  sig: string;
};

async function eventId(e: Omit<RelayEvent, "id" | "sig">) {
  return digest(JSON.stringify([0, e.pubkey, e.created_at, e.kind, e.tags, e.content]));
}

// Only the host public key travels in the invitation. Each guest gets a different
// pairwise AES key, even if a second guest has the same invitation and password.
export async function identity(invite: string, password: string) {
  const pair = schnorr.keygen();
  const pubkey = hex(pair.publicKey);
  const host = invite ? parseInvite(invite) : pubkey;
  if (!host || !/^\d{6}$/.test(password)) throw new Error("invalid room");
  const topic = hex(await digest("billiard-hex/1/" + host));
  const code = String(100000 + parseInt(topic.slice(0, 8), 16) % 900000);
  const material = await crypto.subtle.importKey("raw", bytes(password), "PBKDF2", false, ["deriveBits"]);
  const salt = await crypto.subtle.deriveBits({
    name: "PBKDF2", salt: bytes(topic), iterations: 120000, hash: "SHA-256",
  }, material, 256);
  const keys = new Map<string, CryptoKey>();
  async function key(peer: string) {
    const cached = keys.get(peer);
    if (cached) return cached;
    // BIP-340 public keys omit parity. The ECDH shared x coordinate is independent of it.
    const shared = getSharedSecret(pair.secretKey, fromHex("02" + peer)).slice(1);
    const secret = await crypto.subtle.importKey("raw", new Uint8Array(shared), "HKDF", false, ["deriveKey"]);
    const derived = await crypto.subtle.deriveKey({
      name: "HKDF", salt, hash: "SHA-256", info: bytes("billiard-hex/1/" + host),
    }, secret, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    if (keys.size >= 8) keys.clear();
    keys.set(peer, derived);
    return derived;
  }
  if (invite) await key(host);

  async function seal(peer: string, packet: Packet): Promise<RelayEvent> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: bytes(pubkey) },
      await key(peer), bytes(JSON.stringify(packet)));
    const body = { pubkey, created_at: Math.floor(Date.now() / 1000), kind: KIND, tags: [["x", topic]],
      content: base64(etc.concatBytes(iv, new Uint8Array(cipher))) };
    const id = await eventId(body);
    return { ...body, id: hex(id), sig: hex(await schnorr.signAsync(id, pair.secretKey)) };
  }

  async function read(e: RelayEvent): Promise<Packet | null> {
    try {
      if (e.kind !== KIND || !/^[a-f0-9]{64}$/.test(e.pubkey) || e.pubkey === pubkey
        || (invite && e.pubkey !== host) || !Number.isSafeInteger(e.created_at)
        || Math.abs(Date.now() / 1000 - e.created_at) > 120
        || JSON.stringify(e.tags) !== JSON.stringify([["x", topic]])
        || typeof e.content !== "string" || e.content.length > 4096 || !/^[a-f0-9]{128}$/.test(e.sig)) return null;
      const id = await eventId(e);
      if (e.id !== hex(id)) return null;
      const data = decode(e.content);
      const text = await crypto.subtle.decrypt({
        name: "AES-GCM", iv: data.slice(0, 12), additionalData: bytes(e.pubkey),
      }, await key(e.pubkey), data.slice(12));
      if (!await schnorr.verifyAsync(fromHex(e.sig), id, fromHex(e.pubkey))) return null;
      const p = JSON.parse(new TextDecoder().decode(text));
      return typeof p?.attempt === "string" && /^[a-f0-9]{32}$/.test(p.attempt) ? p : null;
    } catch { return null; }
  }

  return { invite: invite || inviteFor(pair.publicKey), host, code, pubkey, topic, seal, read };
}
