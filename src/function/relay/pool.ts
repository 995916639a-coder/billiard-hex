import { KIND, type RelayEvent } from "./crypto.ts";

export const RELAYS = [
  "wss://nos.lol", "wss://nostr.mom", "wss://relay.snort.social",
  "wss://relay.agentry.com", "wss://relay.routstr.com", "wss://nostr.rblb.it",
];
export type Dial = (url: string) => WebSocket;
export type NodeStats = {
  name: string; connected: boolean; sent: number; echoes: number; drops: number;
  rejected: number; rtt: number | null;
};

type Node = {
  stats: NodeStats;
  socket?: WebSocket;
  retryAt: number;
  openedAt: number;
  attempts: number;
  lastEcho: number;
  pending: Map<string, number>;
};

// Subscribe first. Only an echoed ephemeral event demonstrates a working return path.
export class RelayPool {
  private nodes: Node[] = RELAYS.map(url => ({
    stats: { name: url.slice(6), connected: false, sent: 0, echoes: 0, drops: 0, rejected: 0, rtt: null },
    retryAt: 0, openedAt: 0, attempts: 0, lastEcho: 0, pending: new Map(),
  }));
  private seen = new Set<string>();
  private dial: Dial;
  private topic: string;
  private event: (event: RelayEvent) => void;

  constructor(topic: string, dial: Dial, event: (event: RelayEvent) => void) {
    this.topic = topic;
    this.dial = dial;
    this.event = event;
  }

  stats() {
    return this.nodes.map(node => ({
      ...node.stats, rtt: Date.now() - node.lastEcho < 25000 ? node.stats.rtt : null,
    }));
  }
  get refused() { return this.nodes.every(node => node.retryAt === Infinity); }
  get live() { return this.nodes.some(node => node.stats.connected); }
  get healthy() { return this.nodes.some(node => node.lastEcho && Date.now() - node.lastEcho < 25000); }

  tick() {
    const now = Date.now();
    for (const node of this.nodes) {
      if (node.socket) {
        if ((!node.stats.connected && now - node.openedAt > 9000)
          || (node.pending.size && now - (node.lastEcho || node.openedAt) > 30000)) this.drop(node);
      } else if (now >= node.retryAt) this.connect(node);
    }
  }

  private connect(node: Node) {
    node.openedAt = Date.now();
    let socket: WebSocket;
    try { socket = this.dial("wss://" + node.stats.name); }
    catch { this.drop(node); return; }
    node.socket = socket;
    socket.onopen = () => {
      if (node.socket !== socket) return;
      try {
        socket.send(JSON.stringify(["REQ", "hex", { kinds: [KIND], "#x": [this.topic], limit: 0 }]));
        node.stats.connected = true;
      } catch { this.drop(node); }
    };
    socket.onclose = socket.onerror = () => { if (node.socket === socket) this.drop(node); };
    socket.onmessage = ({ data }) => {
      if (node.socket !== socket || typeof data !== "string" || data.length > 6000) return;
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (!Array.isArray(m)) return;
      // Some nodes offer optional AUTH. Never sign it or attempt payment.
      if (m[0] === "CLOSED" || (m[0] === "OK" && m[2] === false)) {
        node.stats.rejected++;
        this.drop(node);
        if (!String(m[m.length - 1]).startsWith("rate-limited:")) node.retryAt = Infinity;
        return;
      }
      if (m[0] !== "EVENT" || m[1] !== "hex" || !/^[a-f0-9]{64}$/.test(m[2]?.id)) return;
      const e: RelayEvent = m[2];
      const sent = node.pending.get(e.id);
      if (sent !== undefined) {
        node.pending.delete(e.id);
        node.stats.echoes++;
        node.lastEcho = Date.now();
        node.stats.rtt = node.lastEcho - sent;
        node.attempts = 0;
        return;
      }
      if (this.seen.has(e.id)) return;
      this.seen.add(e.id);
      if (this.seen.size > 256) this.seen.delete(this.seen.values().next().value!);
      this.event(e);
    };
  }

  publish(event: RelayEvent) {
    const data = JSON.stringify(["EVENT", event]);
    for (const node of this.nodes) {
      if (!node.stats.connected || !node.socket) continue;
      try {
        node.pending.set(event.id, Date.now());
        if (node.pending.size > 32) node.pending.delete(node.pending.keys().next().value!);
        node.socket.send(data);
        node.stats.sent++;
      } catch { this.drop(node); }
    }
  }

  private drop(node: Node) {
    const socket = node.socket;
    node.socket = undefined;
    if (node.stats.connected) node.stats.drops++;
    node.stats.connected = false;
    node.pending.clear();
    node.lastEcho = 0;
    node.retryAt = Date.now() + Math.min(60000, 2500 * 2 ** node.attempts++);
    socket?.close();
  }

  close() { this.nodes.forEach(node => this.drop(node)); }
}
