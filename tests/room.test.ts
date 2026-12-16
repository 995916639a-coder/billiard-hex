import assert from "node:assert/strict";
import { test } from "node:test";
import { STAGE_GOALS, TIERS } from "../src/function/game/index.ts";
import { HOLD_MS, blank, board, byId, change, isBoard, unlock } from "../src/function/room/index.ts";
import { Session, type Transport } from "../src/function/room/session.ts";

test("the only three windows are the break, 5 balls, 10 balls", () => {
  assert.deepEqual(STAGE_GOALS, [0, 5, 10]);
  const initial = blank();
  assert.equal(change(initial, 0, { type: "hold", stage: 0, down: true }), initial);
  const m = blank(TIERS);
  assert.equal(change(m, 1, { type: "hold", stage: 1, down: true }), m);
  assert.equal(change(m, 1, { type: "pick", stage: 0, id: 1 }), m);
  const half = change(m, 0, { type: "hold", stage: 0, down: true });
  assert.equal(unlock(half), half);
  assert.equal(change(half, 0, { type: "hold", stage: 0, down: true }), half);
});

test("all city combinations deal fixed private hands, reject invalid picks and reveal together", () => {
  for (const a of TIERS) for (const b of TIERS) for (const c of TIERS) {
    let m = blank([a,b,c]);
    const seen = [new Set<number>(), new Set<number>()];
    for (const stage of [0,1,2]) {
      m = change(m, 0, { type: "hold", stage, down: true });
      m = change(m, 1, { type: "hold", stage, down: true });
      m = unlock(m, () => 0);
      assert.equal(unlock(m), m);
      for (const [seat, hand] of m.offers.entries()) {
        assert.equal(new Set(hand).size, 3);
        assert.ok(hand.every(id => byId(id).tier === m.order![stage]));
        for (const id of hand) seen[seat].add(id);
        assert.equal(seen[seat].size, 3 * (stage + 1));
      }
      assert.deepEqual(m.offers[0], m.offers[1]);
      assert.ok(!("hands" in board(m, 1)));
      assert.equal(change(m, 0, { type: "pick", stage, id: -1 }), m);
      const first = m.offers[0][0];
      const second = m.offers[1][1];
      m = change(m, 0, { type: "pick", stage, id: first });
      assert.equal(change(m, 0, { type: "pick", stage, id: first }), m);
      assert.equal(change(m, 0, { type: "hold", stage, down: true }), m);
      assert.equal(board(m, 1).theirs.length, stage);
      assert.ok(board(m, 1).opponentPicked);
      assert.ok(isBoard(board(m, 1)));
      m = change(m, 1, { type: "pick", stage, id: second });
      assert.equal(board(m, 1).theirs[stage], first);
      assert.equal(board(m, 0).theirs[stage], second);
      assert.ok(isBoard(board(m, 0)));
    }
    assert.equal(change(m, 0, { type: "hold", stage: 3, down: true }), m);
    for (const picks of m.picks) assert.equal(new Set(picks).size, 3);
    m = change(m, 0, { type: "again", stage: 3 });
    assert.ok(m.order);
    assert.deepEqual(change(m, 1, { type: "again", stage: 3 }), blank());
  }
});

test("each seat excludes only its own previous candidates", () => {
  let match = blank(["silver", "silver", "silver"]);
  for (const stage of [0, 1]) {
    for (const seat of [0, 1] as const) {
      match = change(match, seat, { type: "hold", stage, down: true });
    }
    let rolls = 0;
    match = unlock(match, () => stage === 0 && rolls++ >= 3 ? 0.2 : 0);
    assert.deepEqual(match.offers[0], stage === 0 ? [1, 2, 3] : [5, 6, 7]);
    if (stage === 0) {
      assert.deepEqual(match.offers[1], [5, 6, 7]);
    } else {
      assert.deepEqual(match.offers[1], [1, 2, 3]);
    }
    for (const seat of [0, 1] as const) {
      match = change(match, seat, { type: "pick", stage, id: match.offers[seat][0] });
    }
  }
});

test("two sessions require simultaneous sustained holds and resume the same offer", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const host = new Session(), guest = new Session();
  const link = (other: Session): Transport => ({
    open() {}, close() {}, send: data => other.receive("message", data),
  });
  host.open(link(guest), "", "123456", "");
  host.receive("waiting", "320105|192.168.1.105");
  function join() {
    guest.open(link(host), "320105", "123456", "");
    guest.receive("connected", "");
    host.receive("connected", "");
  }
  join();
  guest.confirm(TIERS);
  assert.equal(host.room.board.order, null);
  const order = ["silver", "silver", "silver"] as const;
  host.confirm(order);
  assert.deepEqual(guest.room.board.order, order);
  const hold = (s: Session, down: boolean) => s.act({ type: "hold", stage: 0, down });
  hold(guest, true);
  t.mock.timers.tick(HOLD_MS + 20);
  assert.deepEqual(host.room.board.held, [false, true]);
  hold(host, true);
  t.mock.timers.tick(HOLD_MS - 1);
  hold(guest, false);
  t.mock.timers.tick(500);
  assert.equal(guest.room.board.offer.length, 0);
  hold(guest, true);
  host.receive("lost", "");
  t.mock.timers.tick(HOLD_MS);
  join();
  assert.deepEqual(guest.room.board.held, [false, false]);
  hold(host, true);
  hold(guest, true);
  t.mock.timers.tick(HOLD_MS);
  const hand = guest.room.board.offer;
  assert.equal(hand.length, 3);
  host.act({ type: "pick", stage: 0, id: host.room.board.offer[0] });
  host.receive("lost", "");
  join();
  assert.deepEqual(guest.room.board.offer, hand);
  assert.equal(guest.room.board.theirs.length, 0);
  guest.act({ type: "pick", stage: 0, id: hand[1] });
  assert.equal(host.room.board.theirs[0], hand[1]);
  assert.equal(guest.room.board.stage, 1);
  host.receive("lost", "");
  join();
  for (const s of [host, guest]) s.act({ type: "hold", stage: 1, down: true });
  t.mock.timers.tick(HOLD_MS);
  assert.equal(new Set([...hand, ...guest.room.board.offer]).size, 6);
  host.leave();
  assert.equal(host.room.state, "idle");
});

test("invalid room data cannot replace the current board", () => {
  const b = board(blank(TIERS), 0);
  for (const patch of [{ held: [true] }, { stage: 9 }, { offer: [999] }, { order: [0,1,2] }])
    assert.ok(!isBoard({ ...b, ...patch }));
});

test("a disconnected guest cannot unlock a stage just by sending a press", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const host = new Session();
  host.open({ open() {}, close() {}, send() {} }, "", "123456", "");
  host.receive("connected", "");
  host.confirm(TIERS);
  const hold = { type: "hold", stage: 0, down: true } as const;
  host.act(hold);
  host.receive("message", JSON.stringify(hold));
  t.mock.timers.tick(HOLD_MS * 2);
  assert.equal(host.room.board.offer.length, 0);
  host.receive("lost", "");
  assert.deepEqual(host.room.board.held, [false, false]);
});
