import { cards } from "./cards.ts";
import type { HexCard, Tier } from "./cards.ts";

export const MAX_PICKS = 3;
const DRAW_SIZE = 3;
const firstStageOnly = [20, 35, 51];
const excludedFromFirstStage = [37, 45, 46];
const excludedFromThirdStage = [50];

export const ROUND_INDICES = [0, 1, 2] as const;
export type RoundIndex = typeof ROUND_INDICES[number];
export type RoundAction = "increase" | "decrease" | "reset";

export type Game = Readonly<{
  selected: readonly HexCard[];
  rounds: readonly [number, number, number];
}>;

export function createGame(): Game {
  return { selected: [], rounds: [0, 0, 0] };
}

export function getAvailableCards(tier: Tier, selected: readonly HexCard[]): HexCard[] {
  if (selected.length >= MAX_PICKS) return [];

  const stage = selected.length + 1;
  const selectedIds = new Set(selected.map((card) => card.id));
  return cards.filter(({ id, tier: cardTier }) => (
    cardTier === tier
    && !selectedIds.has(id)
    && (stage === 1 || !firstStageOnly.includes(id))
    && (stage !== 1 || !excludedFromFirstStage.includes(id))
    && (stage !== 3 || !excludedFromThirdStage.includes(id))
  ));
}

export function drawCards(tier: Tier, game: Game, random = Math.random): HexCard[] {
  const pool = getAvailableCards(tier, game.selected);
  const count = Math.min(DRAW_SIZE, pool.length);

  // Swap each draw into the sampled prefix so it cannot be drawn again.
  for (let index = 0; index < count; index++) {
    const next = index + Math.floor(random() * (pool.length - index));
    [pool[index], pool[next]] = [pool[next], pool[index]];
  }

  return pool.slice(0, count);
}

function tierFromRoll(roll: number): Tier {
  if (roll < 0.40) return "prismatic";
  if (roll < 0.75) return "gold";
  return "silver";
}

export function drawTierOrder(random = Math.random): readonly [Tier, Tier, Tier] {
  return [tierFromRoll(random()), tierFromRoll(random()), tierFromRoll(random())];
}

export function selectCard(game: Game, card: HexCard): Game {
  const availableCard = getAvailableCards(card.tier, game.selected).find(({ id }) => id === card.id);
  return availableCard ? { ...game, selected: [...game.selected, availableCard] } : game;
}

export function removeCard(game: Game, id: number): Game {
  return { ...game, selected: game.selected.filter((card) => card.id !== id) };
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
