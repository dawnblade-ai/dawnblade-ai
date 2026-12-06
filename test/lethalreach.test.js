/* ============================================================
   THE FOE'S REACH (SPXLETHAL, v7.48) — M10's first finding, fixed.
   `tools/matchups.js` counted the rule pilot dying to hits it could have walled: Bravo at 1 life, four blockers in
   hand, declared nothing against a 0-power Phoenix Flame that an attack reaction then made 1. The blocker read only
   the declared total; a foe still holding a card can add to a link after the wall goes down. So when the hit plus
   that reach (`LETHAL_REACH`, read from the foe's public hand size and arsenal) would kill, the seat walls as if it
   were lethal — and above that line nothing moves.
   Sabotaged: `threat` forced to 0 fails the first two drills; the reach counted with an empty foe hand fails the third.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
const hand = (n, def) => Array.from({length: n}, (_, i) => wall("h" + (i + 1), def == null ? 3 : def));
/* seat 1 (life `hp`) defends a swing of `total`; the attacker holds `foeHand` cards */
function defend(cards, total, hp, foeHand){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: hand(foeHand).map(c => ({...c, uid: "f" + c.uid})), deck: [wall("a1", 1)]},
    {name: "Def", hp, hand: cards, deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Pinprick", by: 0, total, target: {kind: "hero", side: 1, uid: null}}});
}

test("SPXLETHAL: at 1 life a 0-power swing is walled while the foe holds a card", {skip}, () => {
  const g = defend(hand(4), 0, 1, 2);
  const x = SP.explain(g, 1);
  assert.equal(x.key, "blockReach");
  assert.equal(x.action.t, "defend");
  assert.deepEqual(x.action, SP.act(g, 1));
});

test("SPXLETHAL: a hit one short of lethal is walled while the foe holds a card", {skip}, () => {
  const g = defend(hand(3), 2, 3, 1);
  assert.equal(SP.explain(g, 1).key, "blockReach");
});

test("SPXLETHAL: two short of lethal is taken (a reach of 1, measured: 2 cost wins)", {skip}, () => {
  const g = defend(hand(3), 2, 4, 3);
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null);
});

test("SPXLETHAL: an empty-handed foe has no reach — the old line stands", {skip}, () => {
  const g = defend(hand(3), 0, 1, 0);
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null);
});

test("SPXLETHAL: high life moves nothing", {skip}, () => {
  const g = defend(hand(3), 2, 20, 3);
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null, "a 2-point hit at 20 life is still taken");
});
