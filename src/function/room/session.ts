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
  error: string;
  board: Board;
};

function initial(): Room {
  return { state: "idle", seat: 0, code: "", address: "", error: "", board: board(blank(), 0) };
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

  open(bridge: Transport, code: string, password: string, ip: string) {
    this.leave();
    this.bridge = bridge;
    this.update({ state: "connecting", code, seat: code ? 1 : 0 });
    bridge.open(code, password, ip);
  }

  leave() {
    clearTimeout(this.timer);
    this.bridge?.close();
    this.bridge = undefined;
    this.match = blank();
    this.update(initial());
  }

  receive(type: string, data: string) {
    if (!this.bridge) return;
    const host = this.room.seat === 0;
    if (type === "waiting" && host) {
      const [code, address] = data.split("|");
      this.update({ code, address, state: "waiting" });
    } else if (type === "error") {
      const { seat, code } = this.room;
      this.leave();
      this.update({ error: data, seat, code });
    } else if (type === "lost") {
      clearTimeout(this.timer);
      this.match = { ...this.match, held: [false, false], again: [false, false] };
      this.update({ state: "lost", board: host ? board(this.match, 0) : board(blank(), 1) });
    } else if (type === "connected") {
      this.update({ state: "online" });
      if (host) this.publish();
    } else if (type === "message" && this.room.state === "online") {
      let message;
      try { message = JSON.parse(data); } catch { return; }
      if (host) {
        if (message?.type === "confirmed" && message.stage === this.room.board.stage) {
          this.guestHeld = true;
          this.tryUnlock();
        } else this.apply(1, message);
      } else if (isBoard(message)) {
        this.update({ board: message });
        clearTimeout(this.timer);
        if (message.held.every(Boolean)) {
          this.timer = setTimeout(() => {
            this.bridge?.send(JSON.stringify({ type: "confirmed", stage: message.stage }));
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
      if (action.type === "hold" && !action.down) clearTimeout(this.timer);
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
    this.bridge?.send(JSON.stringify(board(this.match, 1)));
    this.update({ board: board(this.match, 0) });
  }
}
