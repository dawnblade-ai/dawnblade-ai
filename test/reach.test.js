/* ============================================================
   THE WALL'S REACH READS THE FOE'S DECK (SPXREACH, v7.51, M11's under-block census).
   After v7.50, 23 of the 25 lethal under-blocks left in the census followed a pump of +2 to +4 after the wall was
   declared (Dorinthea's Dawnblade above all); the flat reach of 1 did not see it coming. `judge.foePumpOdds` reads the
   COMPOSITION of the foe's unseen cards (hand + deck + arsenal as one multiset, public by format, never the split): when
   the foe more likely than not holds a pump reaction, the reach is the median pump.
   Sabotaged: the gate off (`SPXREACH=none`, the flat reach of 1) fails the second drill.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
const pump = uid => ({uid, name: "Heave", pitch: 1, cost: 0, power: null, def: 2,
  tt: "Generic Attack Reaction", ty: ["Generic", "Attack Reaction"], kw: [], tx: "Target attack gets +3{p}."});
/* the defender (seat 1) at its defend step against a 3, at `hp`, two cards in hand; the foe holds three cards of `foe` */
function defend(foe, hp){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: [foe("f1"), foe("f2"), foe("f3")], deck: [foe("f4"), foe("f5")]},
    {name: "Def", hp, hand: [wall("h1", 3), wall("h2", 3)], deck: [wall("d1", 1)]},
    {actor: 1, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 1, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total: 3, card: {uid: "atk", name: "Haymaker", power: 3, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], kw: [], tx: ""}, target: {kind: "hero", side: 1, uid: null}}});
}

test("SPXREACH: the reader sees the foe's pumps as a share, never the hand's split", {skip}, () => {
  const o = J.foePumpOdds(defend(pump, 5), 1);
  assert.equal(o.held, 3); assert.equal(o.share, 1); assert.deepEqual(o.pumps, [3, 3, 3, 3, 3]);
  assert.equal(J.foePumpOdds(defend(u => wall(u, 2), 5), 1).pumps.length, 0);
});

test("SPXREACH: a foe that likely holds a +3 turns a 3 at 5 life into a block", {skip}, () => {
  const d = SP.nextBlocker(defend(pump, 5), 1, SP.DEFAULTS);
  assert.ok(d && d.t === "defend", "it walls");
});

test("SPXREACH: a foe with no pump in its deck changes nothing — the 3 is taken", {skip}, () => {
  assert.equal(SP.nextBlocker(defend(u => wall(u, 2), 5), 1, SP.DEFAULTS), null);
});
