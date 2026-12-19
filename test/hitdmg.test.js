/* ============================================================
   THE DAMAGE THE HIT CARRIES (R5 PILOT-8, SPXHITDMG). The lethal under-block census (tools/matchups.js's `onUnder`, Steady,
   every cell, 2 seeds, 1088 games at v8.58) found 10 of 66 deaths where the wall read the hit's POWER and the hit then paid
   damage of its own: Vexing Gloomblade's 2 arcane on hit, Searing Shot's lost life, Boom Grenade's 4, Burn Up // Shock's
   waiting 4. `judge.hitDmgNow` reads that rider off the link and the attacker's board (public), and `nextBlocker` counts it
   when the hit lands: leak + rider at the seat's life is lethal, so the wall meets it whole.
   Sabotaged: `rides` forced to 0 fails the second, third and fourth drills; the reader's `hitNext` loop removed fails the
   third; `loseLife` dropped from the sum fails the first.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const J = require("../engine/judge.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
const hand = (n, def) => Array.from({length: n}, (_, i) => wall("h" + (i + 1), def == null ? 3 : def));
const ATK = {uid: "atk1", name: "Pinprick", pitch: 1, cost: 0, power: 3, def: 2, tt: "Generic Action - Attack",
  ty: ["Generic", "Action", "Attack"], kw: [], tx: ""};
/* seat 1 (life `hp`) defends a swing of `total` whose link carries `pend`; the attacker holds no card (no reach) */
function defend(total, hp, pend, atkSide){
  const g = H.state(Object.assign({name: "Atk", res: 0, ap: 0, hand: [], deck: [wall("a1", 1)]}, atkSide || {}),
    {name: "Def", hp, hand: hand(3), deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: Object.assign({card: ATK, name: ATK.name, by: 0, total, target: {kind: "hero", side: 1, uid: null}, onHit: [], onHitHero: []}, pend)});
}

test("hitDmgNow reads the link's own on-hit damage and life loss; conditional riders and other ops are not counted", {skip}, () => {
  assert.equal(J.hitDmgNow(defend(3, 4, {onHitHero: [["arcane", 2, "any"]]})), 2);
  assert.equal(J.hitDmgNow(defend(3, 4, {onHit: [["dmg", 1]], onHitHero: [["loseLife", 1], ["token", "inertia", 1, "foe"]]})), 2);
  assert.equal(J.hitDmgNow(defend(3, 4, {condOnHit: [{cond: "x", ops: [["arcane", 3]]}]})), 0);
  assert.equal(J.hitDmgNow(defend(3, 4, {dealt: 3, onHitHero: [["arcane", 2]]})), 0, "a dealt link carries nothing more");
});

test("SPXHITDMG: a 3-point hit at 4 life carrying 2 arcane is walled as lethal", {skip}, () => {
  const g = defend(3, 4, {onHitHero: [["arcane", 2, "any"]]});
  const x = SP.explain(g, 1);
  assert.equal(x.key, "blockLethal");
  assert.equal(x.action.t, "defend");
  assert.equal(SP.nextBlocker(defend(3, 4, {}), 1, SP.DEFAULTS), null, "the same hit with no rider is taken (the old line)");
});

test("SPXHITDMG: the attacker's waiting next-hit grant (Burn Up // Shock's 4) rides the hit", {skip}, () => {
  const g = defend(2, 5, {}, {hitNext: [{ops: [["arcane", 4]], heroOnly: true, src: "Burn Up // Shock"}]});
  assert.equal(J.hitDmgNow(g), 4);
  assert.equal(SP.explain(g, 1).key, "blockLethal");
});

test("SPXHITDMG: the attacker's hit watcher (Boom Grenade) rides a hit it qualifies for", {skip}, () => {
  const bg = H.card("Boom Grenade", 1);
  assert.ok(bg, "fixture: Boom Grenade is in the pool");
  const MECH = {...ATK, tt: "Mechanologist Action - Attack", ty: ["Mechanologist", "Action", "Attack"]};
  const g = defend(2, 5, {card: MECH}, {board: [{card: bg, kind: "item", uid: "bg1"}]});
  assert.equal(J.hitDmgNow(g), 4, "Boom Grenade's 4 is read");
  assert.equal(SP.explain(g, 1).key, "blockLethal");
  assert.equal(J.hitDmgNow(defend(2, 5, {}, {board: [{card: bg, kind: "item", uid: "bg1"}]})), 0,
    "its own qualifier: a Generic attack does not set it off");
});

test("SPXHITDMG: a wall that stops the hit stops its rider — nothing more is spent", {skip}, () => {
  const g = defend(3, 2, {onHitHero: [["arcane", 5]]});
  const n = Object.assign({}, g, {sides: g.sides.map((s, i) => i === 1 ? Object.assign({}, s, {blockH: ["h1"]}) : s)});
  assert.equal(SP.nextBlocker(n, 1, SP.DEFAULTS), null, "a wall of 3 against 3 is done, rider or not");
});
