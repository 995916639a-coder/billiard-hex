import { cards, TIERS } from "../game/cards.ts";
import { confirmCity, createGame, dealStage, selectCard, STAGE_GOALS, type Game, type TierOrder } from "../game/game.ts";

export const HOLD_MS = 1000;
export type Seat = 0 | 1;
type Pair<T> = [T, T];
export type Action =
  | { type: "hold"; stage: number; down: boolean }
  | { type: "pick"; stage: number; id: number }
  | { type: "again"; stage: number };

export type Match = {
  order: TierOrder | null;
  held: Pair<boolean>;
  hands: Pair<Game["hands"]>;
  offers: Pair<number[]>;
  picks: Pair<number[]>;
  again: Pair<boolean>;
};

// Each device sees its own hand. Publish the other pick only when both have chosen.
export type Board = {
  holdId?: number;
  order: TierOrder | null;
  stage: number;
  held: Pair<boolean>;
  offer: number[];
  mine: number[];
  theirs: number[];
  opponentPicked: boolean;
  again: Pair<boolean>;
};

export const byId = (id: number) => cards.find(card => card.id === id)!;
export const blank = (order: TierOrder | null = null): Match => ({
  order, held: [false, false], hands: [[], []], offers: [[], []], picks: [[], []], again: [false, false],
});

export function board(m: Match, seat: Seat): Board {
  const mine = m.picks[seat], other = m.picks[1 - seat];
  const stage = Math.min(mine.length, other.length);
  return {
    order: m.order, stage, held: m.held, mine, theirs: other.slice(0, stage),
    opponentPicked: other.length > stage, offer: m.offers[seat], again: m.again,
  };
}

function isOrder(value: unknown): value is TierOrder {
  return Array.isArray(value) && value.length === 3 && value.every(t => TIERS.includes(t));
}

export function isBoard(value: unknown): value is Board {
  if (!value || typeof value !== "object") return false;
  const b = value as Board;
  const flags = (xs: boolean[]) => Array.isArray(xs) && xs.length === 2 && xs.every(x => typeof x === "boolean");
  const list = (xs: number[]) => Array.isArray(xs) && xs.length <= 3 && xs.every(id => !!byId(id));
  return (b.holdId === undefined || Number.isSafeInteger(b.holdId))
    && (b.order === null || isOrder(b.order)) && flags(b.held) && flags(b.again)
    && list(b.mine) && list(b.theirs) && list(b.offer) && [0, 3].includes(b.offer.length)
    && b.stage === b.theirs.length && b.mine.length >= b.stage && b.mine.length <= b.stage + 1
    && typeof b.opponentPicked === "boolean" && (b.stage < 3 || !b.offer.length);
}

export function change(m: Match, seat: Seat, action: Action): Match {
  const { stage } = board(m, seat);
  if (!m.order || !action || action.stage !== stage) return m;
  if (stage === STAGE_GOALS.length) {
    if (action.type !== "again" || m.again[seat]) return m;
    if (m.again[1 - seat]) return blank();
    const again: Pair<boolean> = [...m.again];
    again[seat] = true;
    return { ...m, again };
  }
  if (action.type === "hold" && typeof action.down === "boolean"
      && !m.offers.some(hand => hand.length) && m.held[seat] !== action.down) {
    const held: Pair<boolean> = [...m.held];
    held[seat] = action.down;
    return { ...m, held };
  }
  if (action.type !== "pick" || !m.offers[seat].includes(action.id)) return m;
  const picks: Pair<number[]> = [...m.picks], offers: Pair<number[]> = [...m.offers];
  picks[seat] = [...picks[seat], action.id];
  offers[seat] = [];
  return { ...m, picks, offers };
}

// The host deals after both devices confirm the full hold interval.
export function unlock(m: Match, random = Math.random): Match {
  if (!m.order || !m.held.every(Boolean) || m.offers.some(hand => hand.length)) return m;
  const initial = confirmCity(createGame(), m.order);
  const hands: Match["hands"] = [...m.hands];
  function deal(seat: Seat) {
    let game: Game = { ...initial, hands: m.hands[seat] };
    for (const id of m.picks[seat]) game = selectCard(game, byId(id));
    hands[seat] = dealStage(game, random).hands;
    return hands[seat][m.picks[seat].length].map(card => card.id);
  }
  const offers: Match["offers"] = [deal(0), deal(1)];
  return { ...m, held: [false, false], hands, offers };
}
