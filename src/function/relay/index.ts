import type { Transport } from "../room/session.ts";
import { identity, nonce, type Packet, type RelayEvent } from "./crypto.ts";
import { RelayPool, type Dial } from "./pool.ts";

type Notify = (type: string, data: string) => void;
type Peer = { key: string; attempt: string; link: string };
type Pending = { text: string; n: number; last: number; start: number };

// A single-use transport. The host retains the match across link changes.
// No card data is sent until an authenticated join answers a fresh challenge.
export class PublicRoom implements Transport {
  private notify: Notify;
  private dial: Dial;
  private pool?: RelayPool;
  private id?: Awaited<ReturnType<typeof identity>>;
  private tickId?: ReturnType<typeof setInterval>;
  private closed = false;
  private host = false;
  private shown = false;
  private online = false;
  private peer?: Peer;
  private attempt = "";
  private started = 0;
  private lastPeer = 0;
  private lastSent = 0;
  private lastStats = 0;
  private seq = 0;
  private received = 0;
  private pending: Pending[] = [];
  private input = Promise.resolve();
  private output = Promise.resolve();
  private backlog = 0;

  constructor(notify: Notify, dial: Dial = url => new WebSocket(url)) {
    this.notify = notify;
    this.dial = dial;
  }

  async open(invite: string, password: string) {
    this.host = !invite;
    try {
      const id = await identity(invite, password);
      if (this.closed) return;
      this.id = id;
      this.attempt = nonce();
      this.started = Date.now();
      this.pool = new RelayPool(id.topic, this.dial, e => this.enqueue(e));
      this.tickId = setInterval(() => this.tick(), 250);
      this.tick();
    } catch {
      this.fail("无法初始化公网房间，请核对邀请码并使用新版系统 WebView");
    }
  }

  private enqueue(event: RelayEvent) {
    if (this.backlog >= 24 || this.closed || !this.id || event.pubkey === this.id.pubkey) return;
    this.backlog++;
    this.input = this.input.then(async () => {
      const packet = await this.id?.read(event);
      if (packet && !this.closed) this.accept(event.pubkey, packet);
    }).catch(() => this.fail("公网同步失败，请重新进入房间")).finally(() => { this.backlog--; });
  }

  private post(key: string, packet: Packet) {
    this.lastSent = Date.now();
    this.output = this.output.then(async () => {
      if (!this.id || this.closed) return;
      const event = await this.id.seal(key, packet);
      if (!this.closed) this.pool?.publish(event);
    }).catch(() => this.fail("公网消息发送失败，请重新进入房间"));
  }

  private toPeer(body: Omit<Packet, "link" | "attempt">) {
    if (!this.peer) return;
    const { key, attempt, link } = this.peer;
    this.post(key, { ...body, attempt, link });
  }

  private tick() {
    const pool = this.pool, id = this.id;
    if (this.closed || !pool || !id) return;
    pool.tick();
    const now = Date.now();
    if (now - this.lastStats >= 1000) {
      this.lastStats = now;
      this.notify("stats", JSON.stringify(pool.stats()));
    }
    if (this.host && !this.shown && pool.healthy) {
      this.shown = true;
      this.notify("stats", JSON.stringify(pool.stats()));
      this.notify("waiting", id.code + "|" + id.invite);
    }
    if (this.online) {
      if (now - this.lastPeer > 25000 || (this.pending.length && now - this.pending[0].start > 12000)) {
        this.disconnect();
        return;
      }
      if (!pool.live) return;
      const retry = this.pending.find(item => now - item.last >= 1400);
      if (retry) this.transmit(retry);
      else if (now - this.lastSent > 7000) this.toPeer({ type: "beat" });
      return;
    }
    if (!this.shown && (pool.refused || now - this.started > 24000)) {
      this.notify("stats", JSON.stringify(pool.stats()));
      this.fail(pool.healthy ? "未收到房主回应，请核对邀请码和密码，确认双方网络可用" : "公共中继不可用，请切换网络或改用局域网");
      return;
    }
    if (!pool.live) return;
    if (this.host) {
      if (this.peer && now - this.lastPeer > 10000) this.peer = undefined;
      if (now - this.lastSent > (pool.healthy ? 8000 : 3000)) {
        this.post(id.pubkey, { type: "beat", attempt: this.attempt });
      }
    } else if (now - this.lastSent > 2300) {
      this.post(id.host, { type: "hello", attempt: this.attempt });
    }
  }

  private accept(key: string, p: Packet) {
    if (this.host && p.type === "hello") {
      if (!this.shown) return;
      if (this.peer && (key !== this.peer.key || p.attempt !== this.peer.attempt)) {
        this.post(key, { type: "full", attempt: p.attempt });
        return;
      }
      if (!this.peer) {
        this.peer = { key, attempt: p.attempt, link: nonce() };
        this.lastPeer = Date.now();
      }
      this.toPeer({ type: "challenge" });
      return;
    }
    if (!this.host && !this.online && p.attempt === this.attempt) {
      if (p.type === "full") {
        this.fail("房间已满或上一次连接尚未断开，请稍后再试");
        return;
      }
      if (p.type === "challenge" && p.link && /^[a-f0-9]{32}$/.test(p.link)) {
        this.peer = { key, attempt: p.attempt, link: p.link };
        this.toPeer({ type: "join" });
        return;
      }
    }
    if (!this.peer || this.peer.key !== key || p.attempt !== this.peer.attempt || p.link !== this.peer.link) return;
    if (!this.online) {
      if (this.host ? p.type !== "join" : p.type !== "data" || p.n !== 1) return;
      this.online = true;
      this.lastPeer = Date.now();
      this.notify("connected", this.id!.code);
    }
    this.lastPeer = Date.now();
    if (p.type === "bye") {
      this.disconnect();
    } else if (p.type === "ack" && Number.isSafeInteger(p.n) && p.n! <= this.seq) {
      this.pending = this.pending.filter(item => item.n > p.n!);
    } else if (p.type === "data" && typeof p.text === "string" && p.text.length <= 2048) {
      // An out-of-order frame stays unacknowledged. Retransmission fills the gap.
      if (p.n === this.received + 1) {
        this.received++;
        this.notify("message", p.text);
      }
      this.toPeer({ type: "ack", n: this.received });
    }
  }

  send(text: string) {
    if (!this.online || this.closed) return;
    if (this.pending.length >= 24) { this.disconnect(); return; }
    const item = { n: ++this.seq, text, start: Date.now(), last: 0 };
    this.pending.push(item);
    this.transmit(item);
  }

  private transmit(item: Pending) {
    item.last = Date.now();
    this.toPeer({ type: "data", n: item.n, text: item.text });
  }

  private disconnect() {
    this.pending = [];
    this.seq = this.received = 0;
    this.online = false;
    this.peer = undefined;
    this.notify("lost", "");
    if (!this.host) this.close();
  }

  private fail(reason: string) {
    if (this.closed) return;
    this.notify("error", reason);
    this.close();
  }

  close() {
    if (this.closed) return;
    this.closed = true;
    clearInterval(this.tickId);
    const peer = this.peer, pool = this.pool;
    if (this.online && peer && this.id && pool?.live) {
      void this.id.seal(peer.key, { type: "bye", link: peer.link, attempt: peer.attempt })
        .then(event => pool.publish(event)).catch(() => {}).finally(() => pool.close());
    } else pool?.close();
    this.id = undefined;
  }
}
