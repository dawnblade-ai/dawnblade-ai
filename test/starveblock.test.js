/* ============================================================
   P13b (SPXSTARVE) — AMONG EQUAL WALLS, BLOCK WITH THE CARD THE NEXT TURN CAN SPARE.

   MATCHUPS.md (v8.29) named Blaze the weakest pilot, starved 2.3 turns a game. Asked of the engine, the
   starved turns were not the pitch order: they began from a hand of two cards that cannot pay for each
   other, left by the block on the turn before. Of two cards that defend alike, the policy now gives up
   the one whose absence still leaves a hand that pays for something in it. Only the tie moves.

   EVERY DRILL ASKS FOR BOTH ANSWERS: the same fixture with one thing moved.
   Sabotage checked: SPXSTARVE=none fails the first test (the gate is read at load); the tie-break
   reversed fails the first; dropped from the sort, the first.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
/* an expensive red attack (cost 3, pitch 1) and a blue that pays for it; every card defends for 3 */
const red = uid => ({uid, name: "Red " + uid, pitch: 1, cost: 3, power: 6, def: 3,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], kw: [], tx: ""});
const blue = (uid, def) => ({uid, name: "Blue " + uid, pitch: 3, cost: 0, power: null, def: def == null ? 3 : def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
/* seat 1 defends a swing of `total` with `cards` in hand */
function defend(cards, total){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: [], deck: [blue("a1", 1)]},
    {name: "Def", hp: 20, hand: cards, deck: [blue("d1", 1)]}, {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, target: {kind: "hero", side: 1, uid: null}}});
}

test("P13b: of three cards that defend alike, a red blocks and the blue stays to pay for the other", {skip}, () => {
  const g = defend([red("r1"), red("r2"), blue("b1")], 6);
  const d = SP.nextBlocker(g, 1, SP.DEFAULTS);
  assert.ok(d && d.t === "defend", "a hit of 6 is blocked: " + JSON.stringify(d));
  assert.notEqual(d.uid, "b1", "not the blue: two reds left cannot pay for each other");
  assert.equal(d.uid, "r1", "a red, on uid");
  assert.equal(J.legal(g, d, 1), null, "the judge accepts it");
  assert.deepEqual(SP.act(g, 1), d, "act proposes the same block");
});

test("P13b: only the tie moves: a better wall still blocks first, and a live hand blocks as before", {skip}, () => {
  /* the blue defends for 4: it is the better wall, so it blocks although the reds are then stranded */
  const d = SP.nextBlocker(defend([red("r1"), red("r2"), blue("b1", 4)], 6), 1, SP.DEFAULTS);
  assert.equal(d && d.uid, "b1", "the higher defence first: " + JSON.stringify(d));
  /* two blues and a red: any block leaves a hand that pays, so the old order (lowest power) stands */
  const e = SP.nextBlocker(defend([red("r1"), blue("b1"), blue("b2")], 6), 1, SP.DEFAULTS);
  assert.equal(e && e.uid, "b1", "the lowest power, as before: " + JSON.stringify(e));
});
