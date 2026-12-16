import assert from "node:assert/strict";
import { test, type TestContext } from "node:test";
import { setTimeout as wait } from "node:timers/promises";
import { TIERS } from "../src/function/game/index.ts";
import { Session } from "../src/function/room/session.ts";
import { PublicRoom } from "../src/function/relay/index.ts";
import { identity, nonce, parseInvite, type RelayEvent } from "../src/function/relay/crypto.ts";
import { RELAYS, type Dial } from "../src/function/relay/pool.ts";

const password = "100009";

async function until(check: () => boolean) {
  const start = performance.now();
  while (!check()) {
    if (performance.now() - start > 6500) assert.fail("timed out waiting for relay state: " + check);
    await wait(15);
  }
}

// In-memory Nostr nodes. Only the WebSocket is replaced, including in the retry test.
function network(t: TestContext) {
  type Client = { socket: WebSocket; url: string; topic?: string; session: Session };
  const clients = new Set<Client>();
  const options = {
    echo: true, drop: (_sender: Session, _event: RelayEvent) => false,
  };
  function connect(session: Session, invite = "", urls = RELAYS) {
    const dial: Dial = url => {
      const deliver = (target: Client, frame: unknown[]) => {
        const data = JSON.stringify(frame);
        queueMicrotask(() => target.socket.onmessage?.({ data } as MessageEvent));
      };
      const client: Client = {
        url, session,
        socket: {
          close() { clients.delete(client); },
          send(raw: string) {
            const [kind, event, filter] = JSON.parse(raw);
            if (kind === "REQ") {
              client.topic = filter["#x"][0];
              if (!urls.includes(url)) deliver(client, ["CLOSED", "hex", "restricted: unavailable"]);
              return;
            }
            deliver(client, ["OK", event.id, true, ""]);
            const drop = options.drop(session, event);
            for (const target of clients) {
              if (target.url !== url || target.topic !== event.tags[0][1]) continue;
              if (target === client ? !options.echo : drop) continue;
              deliver(target, ["EVENT", "hex", event]);
            }
          },
        } as WebSocket,
      };
      clients.add(client);
      queueMicrotask(() => client.socket.onopen?.({} as Event));
      return client.socket;
    };
    const link = new PublicRoom((type, data) => session.receive(type, data), dial);
    session.open(link, invite, password, "", "public");
    t.after(() => session.leave());
  }
  return { connect, options, clients };
}

test("only the invited pair can read a signed room message with the right password", async () => {
  const host = await identity("", password);
  assert.equal(parseInvite(host.invite), host.pubkey);
  assert.equal(parseInvite(host.code), null);
  assert.equal(parseInvite(host.invite + "x"), null);
  const guest = await identity(host.invite, password);
  const other = await identity(host.invite, password);
  const wrong = await identity(host.invite, "100008");
  const packet = { type: "data", text: "private hand", attempt: nonce(), n: 1 } as const;
  const event = await host.seal(guest.pubkey, packet);
  assert.ok(!JSON.stringify(event).includes(packet.text));
  assert.deepEqual(await guest.read(event), packet);
  assert.equal(await other.read(event), null);
  assert.equal(await host.read(await wrong.seal(host.pubkey, packet)), null);
  assert.equal(await guest.read({ ...event, sig: "0".repeat(128) }), null);
  assert.equal(await guest.read({ ...event, content: "changed" }), null);
  assert.equal(await guest.read({ ...event, tags: [] }), null);
  assert.equal(await guest.read(await other.seal(guest.pubkey, packet)), null);
});

test("OK alone cannot open a room, and cancellation closes pending sockets", async t => {
  const { connect, options, clients } = network(t);
  options.echo = false;
  const host = new Session();
  connect(host);
  await until(() => host.room.nodes.some(n => n.sent > 0));
  assert.equal(host.room.state, "connecting");
  assert.equal(host.room.invite, "");
  host.leave();
  assert.equal(clients.size, 0);
  connect(host);
  host.leave();
  await wait(100);
  assert.equal(clients.size, 0);
  assert.equal(host.room.state, "idle");
});

test("one shared relay supports a private match, retransmission, full room and rejoin", async t => {
  const { connect, options } = network(t);
  const host = new Session(), guest = new Session(), extra = new Session();
  connect(host, "", RELAYS.slice(0, 3));
  await until(() => host.room.state === "waiting");
  const { invite, code } = host.room;
  assert.match(code, /^\d{6}$/);
  assert.ok(host.room.nodes.some(n => n.rejected && !n.connected));
  let dropped = "";
  options.drop = (sender, event) => {
    if (sender !== host || host.room.state !== "online") return false;
    dropped ||= event.id;
    return dropped === event.id;
  };
  connect(guest, invite, RELAYS.slice(2));
  await until(() => !!dropped);
  host.confirm(TIERS); // second snapshot reaches the guest before the first
  await until(() => !!guest.room.board.order);
  assert.equal(guest.room.code, code);
  assert.deepEqual(guest.room.board.order, TIERS);
  connect(extra, invite);
  await until(() => !!extra.room.error);
  assert.match(extra.room.error, /已满/);
  for (const s of [host, guest]) s.act({ type: "hold", stage: 0, down: true });
  await until(() => guest.room.board.offer.length === 3);
  const hand = guest.room.board.offer;
  const pick = host.room.board.offer[0];
  host.act({ type: "pick", stage: 0, id: pick });
  await until(() => guest.room.board.opponentPicked);
  assert.deepEqual(guest.room.board.theirs, []);
  guest.leave();
  await until(() => host.room.state === "lost");
  connect(guest, invite);
  await until(() => guest.room.board.opponentPicked);
  assert.deepEqual(guest.room.board.offer, hand);
  guest.act({ type: "pick", stage: 0, id: hand[1] });
  await until(() => guest.room.board.stage === 1);
  assert.deepEqual(guest.room.board.theirs, [pick]);
  assert.deepEqual(host.room.board.theirs, [hand[1]]);
  host.leave();
  await until(() => guest.room.state === "lost");
  guest.leave(true);
  assert.equal(guest.room.network, "public");
  assert.equal(guest.room.invite, invite);
  assert.equal(guest.room.seat, 1);
  assert.equal(guest.room.nodes.length, 0);
});

test("all nodes refusing a room returns to the entry without showing an invite", async t => {
  const { connect, clients } = network(t);
  const host = new Session();
  connect(host, "", []);
  await until(() => !!host.room.error);
  assert.match(host.room.error, /中继不可用/);
  assert.equal(host.room.invite, "");
  assert.equal(host.room.state, "idle");
  assert.equal(clients.size, 0);
});

test("local echoes on separate relays cannot connect two players", async t => {
  const { connect } = network(t);
  const host = new Session(), guest = new Session();
  connect(host, "", [RELAYS[0]]);
  await until(() => host.room.state === "waiting");
  connect(guest, host.room.invite, [RELAYS[1]]);
  await until(() => guest.room.nodes.some(n => n.echoes > 0));
  const now = Date.now();
  t.mock.method(Date, "now", () => now + 24100);
  // Real timers still tick. Only the transport's deadline moves forward.
  await until(() => !!guest.room.error || guest.room.state === "online");
  assert.equal(guest.room.state, "idle");
  assert.equal(guest.room.invite, host.room.invite);
  assert.equal(host.room.state, "waiting");
});

test("a delayed hold confirmation cannot unlock a new press on the same stage", t => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const host = new Session();
  let holdId = 0;
  host.open({ open() {}, close() {}, send(text) { holdId = JSON.parse(text).holdId; } },
    "", password, "", "public");
  host.receive("connected", "134567");
  host.confirm(TIERS);
  const press = { type: "hold", stage: 0, down: true } as const;
  host.act(press);
  host.receive("message", JSON.stringify(press));
  const old = holdId;
  host.act({ ...press, down: false });
  host.act(press);
  t.mock.timers.tick(1100);
  host.receive("message", JSON.stringify({ type: "confirmed", stage: 0, holdId: old }));
  assert.deepEqual(host.room.board.offer, []);
  host.receive("message", JSON.stringify({ type: "confirmed", stage: 0, holdId }));
  assert.equal(host.room.board.offer.length, 3);
  host.leave();
});
