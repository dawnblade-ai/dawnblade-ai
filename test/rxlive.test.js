/* ============================================================
   THE REACTION STEP READS THE LIVE POWER (SPXRXLIVE, v7.50, M11's under-block census).
   Blaze at 1 life, wall 6, passed holding a payable Absorb in Aether against a Dawnblade played at 3 that Dorinthea's
   attack reaction had pumped to 7 — twice wrong: `act` skipped the reaction branch for BOTH seats once any pump had
   resolved on the link (`pend.rxPump`), and `rxHold` measured the wall against `pend.total`, the played figure.
   Sabotaged: the gate off (`SPXRXLIVE=none`) fails the first drill; `incoming` back to `pend.total` alone fails it too
   (the hold fires); `pumpedStop` dropped for both seats fails the third (the attacker stacks a second pump).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
const drx = (uid, def) => ({uid, name: "Brace " + uid, pitch: 1, cost: 0, power: null, def,
  tt: "Generic Defense Reaction", ty: ["Generic", "Defense Reaction"], kw: [], tx: ""});
/* the defender (seat 1) at the reaction step, holding priority, its wall of `w` declared, the link played at `total`
   and pumped by `pump` from a resolved attack reaction */
function rx(total, pump, w, hand, hp, atkHand){
  const blocker = wall("b1", w);
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: atkHand || [], deck: [wall("a1", 1)]},
    {name: "Def", hp: hp || 20, hand: [blocker, ...hand], deck: [wall("d1", 1)]},
    {actor: 1, turnPlayer: 0, turn: 3});
  const sides = g.sides.slice(); sides[1] = Object.assign({}, sides[1], {blockH: ["b1"]});
  return Object.assign({}, g, {sides, phase: "action", step: "reaction", attacker: 0, priority: 1, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, rxPump: pump, card: {uid: "atk", name: "Haymaker", power: total, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], kw: [], tx: ""}, target: {kind: "hero", side: 1, uid: null}}});
}

test("SPXRXLIVE: the pump is met — a defence reaction is cast against the live power", {skip}, () => {
  const g = rx(3, 4, 6, [drx("r1", 4)], 1);
  assert.equal(J.linkNow(g).power, 7, "the reader sees the pump");
  const a = SP.act(g, 1);
  assert.equal(a && a.t, "play"); assert.equal(a.uid, "r1");
});

test("SPXRXLIVE: a wall that still stops the pumped link holds the reaction", {skip}, () => {
  const g = rx(3, 2, 6, [drx("r1", 4)], 1);
  assert.notEqual((SP.act(g, 1) || {}).t, "play");
});

test("SPXRXLIVE: the attacker keeps its one-pump stop", {skip}, () => {
  const ar = {uid: "p1", name: "Shove p1", pitch: 1, cost: 0, power: null, def: 2,
    tt: "Generic Attack Reaction", ty: ["Generic", "Attack Reaction"], kw: [], tx: "Target attack gets +2{p}."};
  const g0 = rx(3, 2, 0, [], 20, [ar]);
  const g = Object.assign({}, g0, {actor: 0, priority: 0});
  assert.notEqual((SP.act(g, 0) || {}).t, "play");
});
