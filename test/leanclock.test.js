/* test/leanclock.test.js — THE CLOCK ON THE WIRE (B3, docs/MULTIPLAYER.md 2.5; engine/net.js `createLeanSession`, `auditLean`): the mover's
   phone measures, the log carries it, both copies fold the same clock and their agreed hash covers it, and the replay ends the game as the table did. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {table, same, SP, J} = require("./helpers/leanreturn.js");
const P = require("./helpers/leanplay.js");
const K = require("../engine/clock.js"), L = require("../engine/lobby.js"), N = require("../engine/net.js"), V = require("../engine/view.js"), W = require("../engine/wire.js");
const MATCH = {match: true, rope: true, cup: false}, OFF = {match: false, rope: false, cup: false};
const time = () => { const c = {t: 1e6}; c.now = () => c.t; c.go = s => { c.t += s * 1000; }; return c; };
const opened = T => T.deckSeeds.reduce((s, d, i) => L.reduce(s, L.deckReveal(i, d)).state, T.lob);
const replay = rec => N.auditRecord(rec, {L, deal: P.deal, reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: W.hash});

test("the lobby: the host says the game's clock, a guest cannot, and nothing is on unless it is said", () => {
  assert.deepEqual(P.negotiate(["kayo", "dash"], {clock: MATCH}).s.clock, MATCH);
  assert.deepEqual(P.negotiate(["kayo", "dash"]).s.clock, OFF);
  const s = L.reduce(L.newLobby({lean: true}), {...L.hello(1, "b", true), clock: MATCH}).state; assert.deepEqual(s.clock, OFF);
  assert.equal(L.hello(1, "b", true, MATCH).clock, undefined);
});

test("a step carries the whole seconds beyond the free two, once, however many taps it took", () => {
  const c = time(), T = table(["kayo", "dash"], {clock: MATCH, wall: c.now});
  c.go(1.9); T.step(); assert.equal(T.ss[0].log()[0].s, undefined, "the free seconds cost nothing and are not sent");
  let since = null, same2 = 0;
  for(let i = 0; i < 60; i++){
    const before = T.ss[0].clock(), was = T.ss[0].log().length; c.go(7); T.step();
    const got = T.ss[0].log().slice(was), after = T.ss[0].clock(); assert.equal(got.length, 1);
    if(before.now.id !== after.now.id){ if(since && before.now.seat === got[0].seat) assert.equal((got[0].s || 0) + before.now.spent, Math.floor((c.t - since) / 1000) - K.T.FREE, "step " + i); since = c.t; }
    else same2++;
  }
  assert.ok(same2 > 3, "some decisions took several taps (" + same2 + ")");
  same(T, "two clocks"); assert.deepEqual(T.ss[0].clock(), T.ss[1].clock());
});

test("whole games on the clock: both phones, the replay and the record agree, LAST LIGHT and all", () => {
  for(const [ks, slow, light] of [[["kayo", "dash"], 3, false], [["enigma", "azalea"], 45, true]]){
    const c = time(), T = table(ks, {clock: MATCH, wall: c.now});
    for(let i = 0; i < 4000; i++){ c.go(Math.min((i * 7) % 5 * slow / 2, K.most(T.ss[0].clock()) - T.ss[0].ms() / 1000 - 1)); if(!T.step()) break;
      T.follow(); if(T.ss[0].state().over) break; }
    const over = T.ss[0].state().over; assert.ok(over, ks + " ended"); same(T, ks + "");
    assert.deepEqual(T.ss[0].clock(), T.ss[1].clock());
    assert.equal(!!T.ss[0].state().lastLight, light, ks + ": " + JSON.stringify(T.ss[0].clock().seats)); if(light) assert.equal(over.how, "clock");
    for(const seat of [0, 1]){ const r = P.audit(T.lob, T.deckSeeds, T.ss[seat].log(), {seat, state: T.ss[seat].state()}); assert.ok(r.ok, r.why); assert.deepEqual(r.truth.over, over); }
    const rec = L.leanRecord(opened(T), T.ss[0].log(), {over, turns: T.ss[0].state().turn}); assert.deepEqual(rec.clock, MATCH);
    assert.deepEqual(rec, L.leanRecord(opened(T), T.ss[1].log(), {over, turns: T.ss[1].state().turn}), "both phones write the same record");
    const r = replay(JSON.parse(JSON.stringify(rec))); assert.ok(r.ok, r.why); assert.deepEqual(r.truth.over, over);
    /* the time cannot be rewritten afterwards: a second less, no clock, a step said to be the clock's own, an entry that is not one */
    const i = rec.log.findIndex(x => x[2] > 3), bend = x => ({...rec, log: rec.log.map((y, j) => j === i ? x : y)}), e = rec.log[i];
    assert.equal(replay(bend([e[0], e[1], e[2] - 1])).ok, false); assert.equal(replay(bend([e[0], e[1], e[2], 1])).ok, false); assert.equal(replay({...rec, clock: OFF}).ok, false);
    for(const x of [[e[0], e[1], 0], [e[0], e[1], -4], [e[0], e[1], 1.5], [e[0], e[1], 9e9], [e[0], e[1], 5, 2], [e[0], e[1], 5, 1, 1]]) assert.match(replay(bend(x)).why, /malformed/, JSON.stringify(x.slice(2)));
  }
});

test("a page that was gone comes back to a decision that began when it began", () => {
  const c = time(), T = table(["kayo", "dash"], {clock: MATCH, wall: c.now}); for(let i = 0; i < 9; i++) T.step();
  for(const lose of [0, 1]){
    let i = 0; while(T.ss[0].clock().now.seat !== lose && i++ < 200) T.step();
    c.go(10); T.kill([lose]); c.go(20); T.back(); same(T, "back"); c.go(5);
    const n = T.ss[0].seq(), spent = T.ss[0].clock().now.spent; T.step(); const e = T.ss[0].log()[n];
    assert.equal(e.seat, lose); assert.equal(e.s, 33 - spent); assert.equal(T.ss[1 - lose].proof().drift.length, 0, "a dropped link is no quarrel about the time");
  }
});

test("moves told again after a page died are not measured again", () => {
  const c = time(), T = table(["enigma", "azalea"], {clock: MATCH, wall: c.now}); let i = 0;
  do { c.go(20); T.step(); } while(i++ < 25 || !T.ss[0].log().slice(-3).some(x => x.seat === 1 && x.s > 6));
  T.kill([0], 3); c.go(1); T.back(); same(T, "told again"); assert.deepEqual(T.ss[0].proof().drift, []);
});

test("a step made by the clock says so, and a phone whose time is far from the other's is noted, never judged", () => {
  const c = time(), slow = time(), T = table(["kayo", "dash"], {clock: MATCH, wall: [c.now, slow.now]}); T.step(); T.step();
  let i = 0; while(T.ss[0].clock().now.seat !== 1 && i++ < 200) T.step();
  c.go(40); slow.go(12); const n = T.ss[0].seq(); T.step();
  assert.equal(T.ss[0].log()[n].s, 10, "the mover's own number stands"); assert.deepEqual(T.ss[0].proof().drift, [{seq: n + 1, said: 10, saw: 38}]); same(T, "and play goes on");
  const rec = L.leanRecord(T.lob, T.ss[0].log(), {half: 0, deckSeed: T.deckSeeds[0], proof: T.ss[0].proof()}); assert.equal(rec.proof.drift.length, 1);
  /* B5 will ask for this: the default, marked */
  const seat = T.ss[0].clock().now.seat, a = J.defaultFor(T.truth(), seat); c.go(200); slow.go(200);
  assert.equal(T.ss[seat].submit(a, {isDefault: true}), null); T.pump(-1); same(T, "a default");
  const e = T.ss[0].log().slice(-1)[0]; assert.equal(e.d, 1); assert.equal(T.ss[0].clock().seats[seat].defaults, 1);
});

test("a number that is not whole seconds is nothing, and a night away is a day at most", () => {
  const c = time(), T = table(["kayo", "dash"], {clock: OFF, wall: c.now}); T.step();
  let i = 0; while(T.ss[0].clock().now.seat !== 1 && i++ < 200) T.step();
  c.go(9 * 86400); const n = T.ss[0].seq(); T.step(); assert.equal(T.ss[0].log()[n].s, 86400); same(T, "a night");
  i = 0; while(T.ss[0].clock().now.seat !== 1 && i++ < 200) T.step();
  const a = SP.act(T.truth(), 1, {search: false}), m = T.ss[0].seq(); T.ss[1].submit(a);
  const f = JSON.parse(T.wire[0][1]); assert.equal(f.t, "intent"); T.wire[0][1] = JSON.stringify({...f, s: "12", d: 0}); T.pump(-1);
  assert.equal(T.ss[0].log()[m].s, undefined); same(T, "junk");
});
