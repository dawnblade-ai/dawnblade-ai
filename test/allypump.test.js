/* ============================================================
   P12a (SPXALLYPUMP) — AN ALLY PUMP WITH GO AGAIN GOES BEFORE THE ALLY ATTACK IT RAISES.

   Cutty Shark, Quick Clip prints "Once per Turn Action - {r}: Your next ally attack this
   turn gets +1{p}. Go again". WITNESS.md: Gravy's AI made 111 ally attacks with it and
   used the ability 0 times, because `judge.arenaUseful` passes over a permanent that also
   prints an attack. `judge.allyPumpFirst` answers it; the policy asks before an ally
   attack and `legal` disposes.

   EVERY DRILL ASKS FOR BOTH ANSWERS: the same fixture with one thing moved.
   Sabotage checked: SPXALLYPUMP=none fails the second test (the gate is read at load);
   `allyPumpFirst` never answering, or always answering, fails both.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const SP = require("../engine/sparring.js");
const J = H.J;

const skip = H.hasDb() ? false : "no card database";

function arena(entries, o){
  const g = H.state(Object.assign({res: 0, ap: 1, board: entries}, o || {}), {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
}
const shark = (uid, spent) => {
  const c = H.card("Cutty Shark, Quick Clip", 2);
  return {uid, kind: "ally", card: {...c, uid}, life: +c.life || 1, spent: !!spent};
};
const blue = uid => ({uid, name: "Blue " + uid, pitch: 3, cost: 0, power: 0, def: 2,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});

test("P12a: the reader answers the ability before an ally attack, and only then", {skip}, () => {
  H.db();
  const g = arena([shark(50)], {res: 2});
  const ap = J.allyPumpFirst(g, 0, {t: "activate", uid: 50}, {maxPitch: 2});
  assert.deepEqual(ap, {uid: "bp50", cost: 1, amt: 1}, "{r} for +1{p} on the ally attack about to be made");
  assert.equal(J.allyPumpFirst(g, 0, {t: "activate", uid: "bp50"}, {}), null, "not before the ability itself");
  assert.equal(J.allyPumpFirst(g, 0, {t: "pass"}, {}), null, "not before a pass");
  assert.equal(J.allyPumpFirst(g, 0, null, {}), null, "not with nothing to follow");
  /* the pool cannot pay both {r} and {r}: one short, and no card to pitch */
  assert.equal(J.allyPumpFirst(arena([shark(50)], {res: 1}), 0, {t: "activate", uid: 50}, {}), null, "unaffordable: held");
  /* a pitchable card covers the difference */
  assert.ok(J.allyPumpFirst(arena([shark(50)], {res: 1, hand: [blue("h1")]}), 0, {t: "activate", uid: 50}, {}), "a pitch pays for it");
  /* once per turn: spent, it is not offered again */
  const used = H.drain(J.reduce(g, {t: "activate", uid: "bp50"}, 0).state);
  assert.equal(J.allyPumpFirst(used, 0, {t: "activate", uid: 50}, {}), null, "once per turn");
});

test("P12a: the AI uses Cutty Shark's ability, then attacks with the ally for one more", {skip}, () => {
  H.db();
  const prev = process.env.SPXALLYPUMP;
  try {
    delete process.env.SPXALLYPUMP;
    const g = arena([shark(50)], {res: 2});
    assert.equal(J.legal(g, {t: "activate", uid: 50}, 0), null, "the attack is legal");
    const x = SP.explain(g, 0);
    assert.deepEqual(x.action, {t: "activate", uid: "bp50"}, "the pump first: " + JSON.stringify(x.action));
    assert.equal(x.key, "allyPump");
    assert.deepEqual(x.action, SP.act(g, 0), "explain proposes exactly what act does");
    const n = H.drain(J.reduce(g, x.action, 0).state);
    assert.equal(n.sides[0].ap, 1, "go again: the action point is kept");
    const nx = SP.act(n, 0);
    assert.ok(nx && nx.t === "activate" && nx.uid === 50, "then the ally attacks: " + JSON.stringify(nx));
    const r = J.reduce(n, nx, 0);
    assert.ok(!r.error, String(r.error));
    assert.equal(J.linkNow(r.state).power, +H.card("Cutty Shark, Quick Clip", 2).power + 1, "for +1{p}");
    /* the same fixture, a pool that pays for the attack alone: the attack goes as it did */
    const solo = SP.act(arena([shark(50)], {res: 1}), 0);
    assert.ok(solo && solo.t === "activate" && solo.uid === 50, "unaffordable: the attack alone: " + JSON.stringify(solo));
  } finally { if(prev === undefined) delete process.env.SPXALLYPUMP; else process.env.SPXALLYPUMP = prev; }
});
