import assert from "node:assert/strict";
import { test } from "node:test";
import { cards } from "../src/function/game/cards.ts";
import {
  TIERS,
  confirmCity,
  createGame,
  dealStage,
  drawCards,
  drawTierOrder,
  getAvailableCards,
  nextStage,
  removeCard,
  selectCard,
  updateRound,
} from "../src/function/game/index.ts";

function card(id: number) {
  const found = cards.find((item) => item.id === id);
  assert.ok(found, `Missing migrated card ${id}`);
  return found;
}

test("migrated cards keep unique IDs and their original tier counts", () => {
  assert.equal(new Set(cards.map(({ id }) => id)).size, 52);
  assert.deepEqual(TIERS.map((tier) => cards.filter((item) => item.tier === tier).length), [18, 16, 18]);
});

test("drawing and choosing are blocked until the city is confirmed", () => {
  const initial = createGame();
  assert.equal(nextStage(initial), null);
  assert.deepEqual(getAvailableCards(initial), []);
  assert.deepEqual(drawCards(initial), []);
  assert.equal(dealStage(initial), initial);
  assert.equal(selectCard(initial, card(1)), initial);
  const game = confirmCity(initial, TIERS);
  assert.equal(confirmCity(game, ["gold", "silver", "gold"]), game);
  assert.equal(selectCard(game, card(22)), game);
  assert.equal(initial.order, null);
});

test("all 27 city orders bind draws and replacement picks to their stages", () => {
  for (const a of TIERS) for (const b of TIERS) for (const c of TIERS) {
    const order = [a, b, c] as const;
    let game = confirmCity(createGame(), order);
    const seen = new Set<number>();
    for (const [index, tier] of order.entries()) {
      assert.deepEqual(nextStage(game), { index, tier, goal: index * 5 });
      game = dealStage(game, () => 0);
      const drawn = game.hands[index];
      assert.equal(drawn.length, 3);
      assert.ok(drawn.every((card) => card.tier === tier));
      for (const card of drawn) seen.add(card.id);
      assert.equal(seen.size, (index + 1) * 3);
      assert.equal(dealStage(game, () => 0.99), game);
      game = selectCard(game, drawn[0]);
    }
    assert.equal(nextStage(game), null);
    assert.deepEqual(drawCards(game), []);
    for (const [index, picked] of game.selected.entries()) {
      assert.ok(picked);
      const removed = removeCard(game, picked.id);
      assert.equal(nextStage(removed)?.index, index);
      assert.equal(nextStage(removed)?.tier, order[index]);
      assert.deepEqual(drawCards(removed, () => 0.95), game.hands[index]);
      assert.deepEqual(selectCard(removed, picked), game);
    }
  }
});

test("solo keeps all three candidates through re-selection and resets on a fresh game", () => {
  const start = () => dealStage(confirmCity(createGame(), ["silver", "silver", "silver"]), () => 0);
  const first = start();
  const [a, b, c] = first.hands[0];
  assert.equal(selectCard(first, card(5)), first);
  const reselect = removeCard(selectCard(first, a), a.id);
  const second = dealStage(selectCard(reselect, b), () => 0);
  for (const seen of [a, b, c]) assert.equal(selectCard(second, seen), second);
  assert.deepEqual(second.hands[1].map(card => card.id), [5, 6, 7]);
  assert.deepEqual(first.hands, [[a, b, c]]);
  assert.deepEqual(start(), first);
});

test("the candidate pool enforces phase restrictions and excludes selected cards", () => {
  const ids = (selected: ReturnType<typeof card>[]) => TIERS.flatMap((tier) => {
    const game = selected.reduce(selectCard, confirmCity(createGame(), [
      selected[0]?.tier ?? tier, selected[1]?.tier ?? tier, selected[2]?.tier ?? tier,
    ]));
    return getAvailableCards(game).map(({ id }) => id);
  });

  const first = ids([]);
  for (const id of [20, 35, 36, 51, 52, 50]) assert.ok(first.includes(id));
  for (const id of [37, 45, 46]) assert.ok(!first.includes(id));

  const second = ids([card(1)]);
  for (const id of [37, 45, 46, 50]) assert.ok(second.includes(id));
  for (const id of [1, 20, 35, 36, 51, 52]) assert.ok(!second.includes(id));

  const third = ids([card(1), card(2)]);
  assert.ok(third.includes(37));
  for (const id of [1, 2, 20, 35, 36, 51, 52, 50]) assert.ok(!third.includes(id));
  assert.deepEqual(ids([card(1), card(2), card(3)]), []);
});

test("a draw returns three different cards from the requested tier", () => {
  const game = selectCard(confirmCity(createGame(), drawTierOrder(() => 0.9)), card(1));
  const drawn = drawCards(game, () => 0);
  assert.deepEqual(drawn.map(({ id }) => id), [2, 3, 5]);
  assert.ok(drawn.every(({ tier }) => tier === "silver"));
  assert.deepEqual(game.selected, [card(1), null, null]);
});

test("city draws retain the original probability boundaries", () => {
  const rolls = [0.3999, 0.4, 0.75][Symbol.iterator]();
  assert.deepEqual(drawTierOrder(() => Number(rolls.next().value)), ["prismatic", "gold", "silver"]);
  assert.deepEqual(drawTierOrder(() => 0.7499), ["gold", "gold", "gold"]);
});

test("confirming a card enforces the selection limit and removing a card reopens a stage", () => {
  const first = selectCard(confirmCity(createGame(), drawTierOrder(() => 0.9)), card(1));
  assert.equal(selectCard(first, card(1)), first);
  const full = [2, 3].reduce((game, id) => selectCard(game, card(id)), first);
  assert.equal(selectCard(full, card(5)), full);
  const updated = selectCard(removeCard(full, 2), card(5));
  assert.deepEqual(updated.selected.map((item) => item?.id), [1, 5, 3]);
});

test("round counters stay independent and never go below zero", () => {
  const initial = createGame();
  const incremented = updateRound(initial, 1, "increase");
  assert.deepEqual(initial.rounds, [0, 0, 0]);
  assert.deepEqual(incremented.rounds, [0, 1, 0]);
  assert.deepEqual(updateRound(incremented, 0, "decrease").rounds, [0, 1, 0]);
  assert.deepEqual(updateRound(incremented, 1, "decrease").rounds, [0, 0, 0]);
  assert.deepEqual(updateRound(incremented, 1, "reset").rounds, [0, 0, 0]);
});
