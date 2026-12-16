import type { NodeStats } from "../relay/pool.ts";
import { HOLD_MS, blank, board, change, isBoard, unlock, type Action, type Board, type Seat } from "./index.ts";
import { createGame, updateRound, type RoundIndex, type RoundAction, type TierOrder } from "../game/game.ts";

export interface Transport {
  open(room: string, password: string, ip: string): void;
  send(data: string): void;
  close(): void;
}

export type Room = {
  state: "idle" | "connecting" | "waiting" | "online" | "lost";
  seat: Seat;
  code: string;
  address: string;
  network: "lan" | "public";
  invite: string;
  nodes: NodeStats[];
  error: string;
  board: Board;
};

function initial(): Room {
  return {
    state: "idle", seat: 0, code: "", address: "", error: "", board: board(blank(), 0),
    network: "lan", invite: "", nodes: [],
  };
}

export class Session {
  counters = createGame();
  count(index: RoundIndex, action: RoundAction) {
    this.counters = updateRound(this.counters, index, action);
    this.update({});
  }

  room = initial();
  private match = blank();
  private timer?: ReturnType<typeof setTimeout>;
  private bridge?: Transport;
  private hostHeld = false;
  private guestHeld = false;
  private pressing = false;
  private holdId = 0;
  private listeners = new Set<() => void>();

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => { this.listeners.delete(fn); };
  };

  private update(patch: Partial<Room>) {
    if (patch.state === "idle" || (patch.board && !patch.board.order && this.room.board.order)) {
      this.counters = createGame();
    }
    this.room = { ...this.room, ...patch };
    this.listeners.forEach(fn => fn());
  }

  open(bridge: Transport, code: string, password: string, ip: string, network: Room["network"] = "lan") {
    this.leave();
    this.bridge = bridge;
    this.update({
      state: "connecting", network, code: network === "lan" ? code : "",
      invite: network === "public" ? code : "", seat: code ? 1 : 0,
    });
    bridge.open(code, password, ip);
  }

  leave(rejoin = false) {
    clearTimeout(this.timer);
    this.pressing = false;
    this.bridge?.close();
    this.bridge = undefined;
    this.match = blank();
    const { network, invite, seat } = this.room;
    this.update(rejoin ? { ...initial(), network, invite, seat } : initial());
  }

  receive(type: string, data: string) {
    if (!this.bridge) return;
    const host = this.room.seat === 0;
    if (type === "stats" && this.room.network === "public") {
      this.update({ nodes: JSON.parse(data) });
    } else if (type === "waiting" && host) {
      const [code, address] = data.split("|");
      this.update(this.room.network === "public"
        ? { code, invite: address, state: "waiting" } : { code, address, state: "waiting" });
    } else if (type === "error") {
      const { seat, code, network, invite, nodes } = this.room;
      this.leave();
      this.update({ error: data, seat, code, network, invite, nodes });
    } else if (type === "lost") {
      clearTimeout(this.timer);
      this.pressing = this.hostHeld = this.guestHeld = false;
      this.match = { ...this.match, held: [false, false], again: [false, false] };
      this.update({ state: "lost", board: host ? board(this.match, 0) : board(blank(), 1) });
    } else if (type === "connected") {
      this.update({ state: "online", code: data || this.room.code });
      if (host) this.publish();
    } else if (type === "message" && this.room.state === "online") {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (host) {
        if (message?.type === "confirmed" && message.stage === this.room.board.stage
          && (this.room.network === "lan" || message.holdId === this.holdId)) {
          this.guestHeld = true;
          this.tryUnlock();
        } else this.apply(1, message);
      } else if (isBoard(message)) {
        this.update({ board: message });
        clearTimeout(this.timer);
        if (this.pressing && message.held.every(Boolean)) {
          this.timer = setTimeout(() => {
            this.bridge?.send(JSON.stringify({ type: "confirmed", stage: message.stage, holdId: message.holdId }));
          }, HOLD_MS);
        }
      }
    }
  }

  confirm(order: TierOrder) {
    if (this.room.state !== "online" || this.room.seat || this.match.order) return;
    this.match = blank(order);
    this.publish();
  }

  act(action: Action) {
    if (this.room.state !== "online") return;
    if (this.room.seat) {
      if (action.type === "hold") {
        this.pressing = action.down;
        if (!action.down) clearTimeout(this.timer);
      }
      this.bridge?.send(JSON.stringify(action));
    } else this.apply(0, action);
  }

  private apply(seat: Seat, action: Action) {
    const next = change(this.match, seat, action);
    if (this.match === next) return;
    this.match = next;
    this.hostHeld = this.guestHeld = false;
    clearTimeout(this.timer);
    if (next.held.every(Boolean)) {
      this.holdId++;
      this.timer = setTimeout(() => {
        if (next !== this.match || this.room.state !== "online") return;
        this.hostHeld = true;
        this.tryUnlock();
      }, HOLD_MS);
    }
    this.publish();
  }

  private tryUnlock() {
    if (!this.hostHeld || !this.guestHeld || !this.match.held.every(Boolean)) return;
    this.match = unlock(this.match);
    this.publish();
  }

  private publish() {
    const guest = board(this.match, 1);
    if (this.room.network === "public") guest.holdId = this.holdId;
    this.bridge?.send(JSON.stringify(guest));
    this.update({ board: board(this.match, 0) });
  }
}
