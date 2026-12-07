/* ============================================================
   THE FOE'S PUMPS, READ WIDE (SPXPUMPREAD, v7.52, M11's under-block census after v7.51).
   Of the 16 lethal under-blocks left, 10 followed a pump `judge.foePumpOdds` could not see: an INSTANT that pumps
   (Lightning Press), a MODAL reaction (Pummel's "Choose 1"), a GATED one (Courageous Steelhand's "If you've charged
   this turn"). With `wide`, each counts at the most it can print.
   Sabotaged: `cardPump` back to reactions only, no gate fired, no modes — every assertion on `wide` fails.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
const card = (uid, name, tt, ty, tx) => ({uid, name, pitch: 1, cost: 0, power: null, def: 2, tt, ty, kw: [], tx});
const instant = u => card(u, "Jolt", "Generic Instant", ["Generic", "Instant"], "Target attack action card gets +3{p}.");
/* Pummel's printed text, verbatim */
const modal = u => card(u, "Fork", "Generic Attack Reaction", ["Generic", "Attack Reaction"],
  "Choose 1; - Target club or hammer weapon attack gets +4{p}. - Target attack action card with cost 2 or more gets +4{p} and \"When this hits a hero, they discard a card.\"");
const gated = u => card(u, "Spur", "Generic Attack Reaction", ["Generic", "Attack Reaction"],
  "If you've charged this turn, target attack gets +3{p}.");
const plain = u => card(u, "Lull", "Generic Action", ["Generic", "Action"], "Draw a card.");
function board(foe){
  return H.state({name: "Atk", hand: [foe("f1"), foe("f2")], deck: [foe("f3"), plain("f4")]},
    {name: "Def", hp: 5, hand: [], deck: [plain("d1")]}, {actor: 1, turnPlayer: 0, turn: 3});
}

test("SPXPUMPREAD: an instant that pumps counts only when read wide", {skip}, () => {
  assert.equal(J.foePumpOdds(board(instant), 1).pumps.length, 0, "the narrow read: reactions only");
  const o = J.foePumpOdds(board(instant), 1, true);
  assert.deepEqual(o.pumps, [3, 3, 3]); assert.equal(o.share, 0.75); assert.equal(o.held, 2);
});

test("SPXPUMPREAD: a modal reaction counts at its biggest mode", {skip}, () => {
  assert.deepEqual(J.foePumpOdds(board(modal), 1, true).pumps, [4, 4, 4]);
});

test("SPXPUMPREAD: a gated reaction counts as if its gate fired", {skip}, () => {
  assert.equal(J.foePumpOdds(board(gated), 1).pumps.length, 0);
  assert.deepEqual(J.foePumpOdds(board(gated), 1, true).pumps, [3, 3, 3]);
});

test("SPXPUMPREAD: a card that pumps nothing stays out", {skip}, () => {
  assert.equal(J.foePumpOdds(board(plain), 1, true).pumps.length, 0);
});
