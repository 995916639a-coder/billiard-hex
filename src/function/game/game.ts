import { cards } from "./cards.ts";
import type { HexCard, Tier } from "./cards.ts";

export const STAGE_GOALS = [0, 5, 10] as const;
export const MAX_PICKS = STAGE_GOALS.length;
export type TierOrder = readonly [Tier, Tier, Tier];
const DRAW_SIZE = 3;
const firstStageOnly = [20, 35, 36, 51, 52];
const excludedFromFirstStage = [37, 45, 46];
const excludedFromThirdStage = [50];

export const ROUND_INDICES = [0, 1, 2] as const;
export type RoundIndex = typeof ROUND_INDICES[number];
export type RoundAction = "increase" | "decrease" | "reset";

export type Game = Readonly<{
  order: TierOrder | null;
  hands: readonly (readonly HexCard[])[];
  selected: readonly (HexCard | null)[];
  rounds: readonly [number, number, number];
}>;

export function createGame(): Game {
  return { order: null, hands: [], selected: [null, null, null], rounds: [0, 0, 0] };
}

export function confirmCity(game: Game, order: TierOrder): Game {
  return game.order ? game : { ...game, order };
}

// Each pick belongs to a fixed stage. Removing one must not move later picks.
export function nextStage(game: Game) {
  const index = game.selected.indexOf(null);
  if (!game.order || index < 0) return null;
  return { index, tier: game.order[index], goal: STAGE_GOALS[index] };
}

export function getAvailableCards(game: Game): HexCard[] {
  const next = nextStage(game);
  if (!next) return [];

  const hand = game.hands[next.index];
  if (hand) return [...hand];
  const seen = new Set(game.hands.flat().map(card => card.id));
  for (const pick of game.selected) if (pick) seen.add(pick.id);
  const stage = next.index + 1;
  return cards.filter(({ id, tier: cardTier }) => (
    cardTier === next.tier
    && !seen.has(id)
    && (stage === 1 || !firstStageOnly.includes(id))
    && (stage !== 1 || !excludedFromFirstStage.includes(id))
    && (stage !== 3 || !excludedFromThirdStage.includes(id))
  ));
}

export function drawCards(game: Game, random = Math.random): HexCard[] {
  const stage = nextStage(game);
  if (!stage) return [];
  if (game.hands[stage.index]) return [...game.hands[stage.index]];
  const pool = getAvailableCards(game);
  const count = Math.min(DRAW_SIZE, pool.length);

  // Swap each draw into the sampled prefix so it cannot be drawn again.
  for (let index = 0; index < count; index++) {
    const next = index + Math.floor(random() * (pool.length - index));
    [pool[index], pool[next]] = [pool[next], pool[index]];
  }

  return pool.slice(0, count);
}

// Reserve the whole hand when it is first shown. Reopening a stage never rerolls it.
export function dealStage(game: Game, random = Math.random): Game {
  const stage = nextStage(game);
  if (!stage || game.hands[stage.index]) return game;
  const hands = [...game.hands];
  hands[stage.index] = drawCards(game, random);
  return { ...game, hands };
}

function tierFromRoll(roll: number): Tier {
  if (roll < 0.40) return "prismatic";
  if (roll < 0.75) return "gold";
  return "silver";
}

export function drawTierOrder(random = Math.random): TierOrder {
  return [tierFromRoll(random()), tierFromRoll(random()), tierFromRoll(random())];
}

export function selectCard(game: Game, card: HexCard): Game {
  const availableCard = getAvailableCards(game).find(({ id }) => id === card.id);
  if (!availableCard) return game;
  const selected = [...game.selected];
  selected[selected.indexOf(null)] = availableCard;
  return { ...game, selected };
}

export function removeCard(game: Game, id: number): Game {
  return { ...game, selected: game.selected.map((card) => card?.id === id ? null : card) };
}

export function updateRound(game: Game, index: RoundIndex, action: RoundAction): Game {
  const rounds: [number, number, number] = [...game.rounds];
  switch (action) {
    case "increase":
      rounds[index] += 1;
      break;
    case "decrease":
      rounds[index] = Math.max(0, rounds[index] - 1);
      break;
    case "reset":
      rounds[index] = 0;
      break;
  }
  return { ...game, rounds };
}
