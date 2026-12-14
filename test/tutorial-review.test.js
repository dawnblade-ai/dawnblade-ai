/* T5a (docs/TUTORIAL.md §7): the post-game review. A tutorial game's own record is dealt again and replayed; at each real choice
   the player made, the Coach's call (DawnSparring.explain, Sharp) is asked, and the review lists the turns where the two parted.
   Held here: a player who IS the Sharp line is never told they differed; a player who is not is told, with both moves real,
   the hands at that moment exactly the replayed state's, and the three turns picked by how often they parted (earlier on a tie). */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const R = require("../tools/reports.js");
const RV = require("../ui/review.js");

const env = R.pageEnv();
env.DawnUISession = require("../ui/session.js");
const J = env.DawnJudge, SP = env.DawnSparring;
const page = g => SP.explain(g, 0, {search: true});

/* a whole game, seat 1 Sharp, seat 0 Sharp or Steady (the "player"), driven the way local.js drives one: whoever the judge waits on */
function record(hero, seed, sharp0){
  let g = env.DawnUISession.deal({hero, foe: hero, seed, first: 0, askPitch: false, board: null}, env).state;
  const actions = [];
  for(let n = 0; !g.over && n < 3000; n++){
    const s = J.waitingOn(g);
    if(s == null) break;
    const a = SP.act(g, s, {search: s === 1 || sharp0});
    const out = J.reduce(g, a, s);
    assert.ok(!out.error, "the policy was refused: " + out.error);
    actions.push({s, a}); g = out.state;
  }
  assert.ok(g.over, hero + " " + seed + ": the game ended");
  return {hero, foe: hero, seed, first: 0, askPitch: false, board: null, actions};
}
const steady = record("kayo", "7", false);

test("a move said two ways is the same move: the board leaves out a play from the hand and an attack at the hero", () => {
  assert.ok(RV.same({t: "play", uid: 3, from: "hand", target: "hero"}, {t: "play", uid: 3}));
  assert.ok(RV.same({t: "play", uid: 3, from: "hand"}, {from: "hand", uid: 3, t: "play"}));
  assert.ok(!RV.same({t: "play", uid: 3}, {t: "play", uid: 4}));
  assert.ok(!RV.same({t: "play", uid: 3}, {t: "play", uid: 3, from: "arsenal"}));
  assert.ok(!RV.same({t: "defend", uid: 9}, {t: "pass"}));
  assert.ok(!RV.same(null, {t: "pass"}));
});

test("the choices are the player's own real ones: seat 0, the move theirs, no cost being paid, more than one move legal", () => {
  const ms = RV.moments(steady, env);
  assert.ok(ms.length >= 10, "a whole game holds real choices (" + ms.length + ")");
  for(const m of ms){
    assert.strictEqual(steady.actions[m.i].s, 0);
    assert.strictEqual(J.waitingOn(m.state), 0);
    assert.ok(!J.pendingOf(m.state), "no choice is counted while a cost is being paid");
    assert.ok(J.moves(m.state, 0).length > 1);
    assert.strictEqual(m.you, steady.actions[m.i].a);
  }
});

test("a player who plays the Sharp line is never told they differed", async () => {
  const sharp = record("dorinthea", "11", true);
  const r = await RV.scan(sharp, env, {ask: page}).done;
  assert.ok(r.moments >= 10, "choices were asked (" + r.moments + ")");
  assert.strictEqual(r.diffs.length, 0, JSON.stringify(r.diffs[0] || null).slice(0, 300));
});

test("a player who does not is told where, in words, with both moves real and both hands as they stood", async () => {
  const r = await RV.scan(steady, env, {ask: page}).done;
  assert.ok(r.diffs.length > 0, "Steady parts from Sharp somewhere in a whole game");
  const ms = RV.moments(steady, env), at = Object.fromEntries(ms.map(m => [m.i, m]));
  for(const d of r.diffs){
    const m = at[d.i];
    assert.ok(m, "a difference sits on a counted choice");
    assert.ok(!RV.same(d.acts.you, d.acts.coach), "the two moves differ");
    assert.strictEqual(d.acts.you, steady.actions[d.i].a, "the player's move is the record's");
    assert.strictEqual(J.legal(m.state, d.acts.coach, 0), null, "the coach's move was legal there");
    assert.strictEqual(d.turn, m.state.turn);
    assert.ok(typeof d.you === "string" && d.you.length > 2 && typeof d.coach === "string" && d.coach.length > 2, "both said in words");
    assert.ok(!/uid|undefined|null|\{/.test(d.you + d.coach + (d.why || "")), "no identifiers in player text: " + d.you + " / " + d.coach);
    for(const s of [0, 1]) assert.deepStrictEqual(d.hands[s].map(c => c.name), m.state.sides[s].hand.map(c => c.name), "seat " + s + "'s hand");
  }
});

test("the three turns: most often apart first, the earlier on a tie, then shown in the order played", () => {
  const D = (turn, n) => Array.from({length: n}, (_, k) => ({turn, k}));
  const got = RV.pick([...D(2, 1), ...D(5, 3), ...D(7, 1), ...D(9, 2), ...D(11, 1)]);
  assert.deepStrictEqual(got.map(t => t.turn), [2, 5, 9]);
  assert.deepStrictEqual(got.map(t => t.count), [1, 3, 2]);
  assert.strictEqual(got[1].first.k, 0, "a turn shows its first difference");
  assert.strictEqual(RV.pick([]).length, 0);
  assert.strictEqual(RV.pick(D(4, 2)).length, 1);
});

test("a game that cannot be replayed is said, never half-reviewed", async () => {
  const bad = {...steady, actions: steady.actions.slice(0, 5).concat([{s: 0, a: {t: "play", uid: 99999}}])};
  await assert.rejects(RV.scan(bad, env, {ask: page}).done, /could not be replayed/);
});
