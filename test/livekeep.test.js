/* ============================================================
   PILOT-2 (SPXLIVEKEEP) — A NEXT TURN THAT PAYS FOR SOMETHING OUTRANKS A NON-LETHAL BLOCK.

   MATCHUPS.md (v8.38) called four of Blaze's losses PILOT, and the error it counted most was the STARVED turn
   (6, 13, 7 and 15 over six games each). Asked of the engine: Blaze's Wizard spells defend for 3 and its generic
   attacks (Wounded Bull, Fyendal's Fighting Spirit: cost 3, pitch 1) for 2, so "best defence first" spent the blue
   that pays and kept two attacks that cannot pay for each other. P13b (starveblock.test.js) moved only the tie.
   On the measured seats, short of a lethal hit: a card whose absence still leaves a hand that pays blocks first,
   and when every block would leave a dead hand, the hit is taken and the turn kept.

   EVERY DRILL ASKS FOR BOTH ANSWERS: the same fixture on another seat, and the lethal hit.
   Sabotage checked: LIVEKEEP_SEATS emptied fails the first two tests; the take-the-hit branch dropped fails the
   second; `!lethal` dropped from `liveFirst` fails the third.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
/* an expensive attack (cost 3, pitch 1, defence 2) and a blue spell that pays for it (cost 2, pitch 3, defence 3) */
const red = uid => ({uid, name: "Red " + uid, pitch: 1, cost: 3, power: 6, def: 2,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], kw: [], tx: ""});
const blue = uid => ({uid, name: "Blue " + uid, pitch: 3, cost: 2, power: null, def: 3,
  tt: "Wizard Action", ty: ["Wizard", "Action"], kw: [], tx: ""});
/* seat 1 (hero key `hk`, `hp` life) defends a swing of `total` with `cards` in hand */
function defend(hk, cards, total, hp){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: [], deck: [blue("a1")]},
    {name: "Def", heroKey: hk, hp: hp || 20, hand: cards, deck: [blue("d1")]}, {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, target: {kind: "hero", side: 1, uid: null}}});
}

test("PILOT-2: Blaze blocks with the attack it cannot pay for, not the blue that pays", {skip}, () => {
  const g = defend("blaze", [red("r1"), red("r2"), blue("b1")], 6);
  assert.equal(g.sides[1].heroKey, "blaze", "the fixture seats Blaze");
  const d = SP.nextBlocker(g, 1, SP.DEFAULTS);
  assert.equal(d && d.uid, "r1", "a red, although the blue defends for one more: " + JSON.stringify(d));
  assert.equal(J.legal(g, d, 1), null, "the judge accepts it");
  /* the same hand on a seat the gate does not name: the higher defence blocks, as before */
  const e = SP.nextBlocker(defend("kayo", [red("r1"), red("r2"), blue("b1")], 6), 1, SP.DEFAULTS);
  assert.equal(e && e.uid, "b1", "another seat: best defence first: " + JSON.stringify(e));
});

test("PILOT-2: when every block leaves a dead hand, Blaze takes the hit and says why", {skip}, () => {
  const g = defend("blaze", [red("r1"), blue("b1")], 6);
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null, "the red and the blue pay for each other: no block");
  const x = SP.explain(g, 1);
  assert.ok(!x.action || x.action.t !== "defend", "the call is no block: " + JSON.stringify(x.action));
  assert.equal(x.key, "wallLiveKeep");
  assert.ok(/cannot pay/.test(x.why), x.why);
  const e = SP.nextBlocker(defend("kayo", [red("r1"), blue("b1")], 6), 1, SP.DEFAULTS);
  assert.equal(e && e.uid, "b1", "another seat blocks: " + JSON.stringify(e));
});

test("PILOT-2: a lethal hit is blocked whatever it leaves", {skip}, () => {
  const d = SP.nextBlocker(defend("blaze", [red("r1"), blue("b1")], 6, 6), 1, SP.DEFAULTS);
  assert.equal(d && d.uid, "b1", "6 at 6 life: best defence first: " + JSON.stringify(d));
});
