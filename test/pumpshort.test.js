/* ============================================================
   A PUMP THAT CANNOT LAND STAYS HOME (SPXPUMPSHORT, v7.53, M11's attacker census).
   Of 406 pumps Arakni and Dorinthea cast into their own reaction step (2 seeds, every foe), 67 left the hit at 0:
   Out for Blood's +3 into a wall 3 above the attack. `judge.pumpShortNow` answers "even the most this card adds
   leaves the live power at or under the wall, and it does nothing else"; the attacker then passes (`rxShort`).
   Sabotaged: the filter dropped from `reaction` fails the first drill (the pump is cast); `<=` turned to `<` in the
   reader fails the tie; the go-again guard dropped fails the third (a go again is worth its card).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
/* a unique name per text: `fxParse` memoizes on name|pitch */
let seq = 0;
const ar = (uid, tx) => ({uid, name: "Shove " + uid + " " + (++seq), pitch: 1, cost: 0, power: null, def: 2,
  tt: "Generic Attack Reaction", ty: ["Generic", "Attack Reaction"], kw: [], tx});
/* the attacker (seat 0) at its own reaction step, holding priority: the link at `total`, a wall of `w` declared */
function rx(total, w, atkHand){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: atkHand, deck: [wall("a1", 1)]},
    {name: "Def", hp: 20, hand: [wall("b1", w)], deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  const sides = g.sides.slice(); sides[1] = Object.assign({}, sides[1], {blockH: ["b1"]});
  return Object.assign({}, g, {sides, phase: "action", step: "reaction", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, card: {uid: "atk", name: "Haymaker", power: total, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], kw: [], tx: ""}, target: {kind: "hero", side: 1, uid: null}}});
}
const PUMP = "Target attack gets +3{p}.";

test("SPXPUMPSHORT: a +3 into a wall 3 above the attack is held, with its reason", {skip}, () => {
  const g = rx(3, 6, [ar("p1", PUMP)]);
  assert.equal(J.pumpShortNow(g, 0, "p1", "hand"), true);
  const e = SP.explain(g, 0);
  assert.notEqual(e.action && e.action.t, "play", "the pump is not cast");
  assert.equal(e.key, "rxShort");
  assert.ok(e.why && !/\b(uid|pend|wall)\b/.test(e.why), "the reason reads like a coach");
});

test("SPXPUMPSHORT: a pump that makes the hit land is cast", {skip}, () => {
  const g = rx(3, 5, [ar("p1", PUMP)]);
  assert.equal(J.pumpShortNow(g, 0, "p1", "hand"), false);
  const a = SP.act(g, 0);
  assert.equal(a && a.t, "play"); assert.equal(a.uid, "p1");
});

test("SPXPUMPSHORT: a pump that also gives go again is worth its card on a dead link", {skip}, () => {
  const g = rx(3, 6, [ar("p1", "Target attack gets +3{p} and go again.")]);
  assert.equal(J.pumpShortNow(g, 0, "p1", "hand"), false);
  assert.equal((SP.act(g, 0) || {}).t, "play");
});

test("SPXPUMPSHORT: a defence cut is a pump too", {skip}, () => {
  const cut = () => ar("s1", "Target card defending an attack gets -2{d} this combat chain.");
  assert.equal(J.pumpShortNow(rx(1, 3, [cut()]), 0, "s1", "hand"), true, "-2 on a 3 leaves 1 against 1");
  assert.equal(J.pumpShortNow(rx(2, 3, [cut()]), 0, "s1", "hand"), false, "-2 on a 3 lets 1 through");
});

test("SPXPUMPSHORT: no link, no answer", {skip}, () => {
  const g = Object.assign({}, rx(3, 6, [ar("p1", PUMP)]), {pend: null});
  assert.equal(J.pumpShortNow(g, 0, "p1", "hand"), false);
});
