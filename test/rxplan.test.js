/* ============================================================
   THE WALL KNOWS ITS OWN DEFENCE REACTION (SPXRXPLAN, v7.48, M11's first trick).
   `tools/matchups.js` counted Enigma over-blocking 1.1 times a game: a hand card declared against 6, then Unmovable (7)
   cast in the reaction step, which stopped the link by itself. When the best hand card would leave a leak anyway and a
   defence reaction the seat can pay for covers the whole leak alone (`judge.drCoverNow`), the hand stays home.
   Sabotaged: the rule's `return null` removed fails the first drill; the `x.def >= leak` test dropped fails the second.
   P13d (SPXDRLIVE): the reaction is planned at the defence it will have once its own text resolves (`defPlan`): Sigil of
   Suffering prints 3, deals its own arcane, and so defends for 4. Sabotaged: `defPlan` read as the printed `def` fails
   the Sigil drill (the hand card is declared).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
const drx = (uid, def, cost) => ({uid, name: "Brace " + uid, pitch: 1, cost: cost || 0, power: null, def,
  tt: "Generic Defense Reaction", ty: ["Generic", "Defense Reaction"], kw: [], tx: ""});
function defend(cards, total, hp){
  const g = H.state({name: "Atk", res: 0, ap: 0, hand: [], deck: [wall("a1", 1)]},
    {name: "Def", hp: hp || 20, hand: cards, deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, g, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, card: {uid: "atk", name: "Haymaker", power: total, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], kw: [], tx: ""}, target: {kind: "hero", side: 1, uid: null}}});
}

test("SPXRXPLAN: a reaction that stops the hit alone keeps the hand card home", {skip}, () => {
  const g = defend([wall("h1", 3), drx("r1", 7)], 6);
  assert.equal(J.drCoverNow(g, 1).length, 1, "the reader sees the defence reaction");
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null);
  const x = SP.explain(g, 1);
  assert.notEqual(x.action && x.action.t, "defend");
  assert.equal(x.key, "wallRxPlan");
});

test("SPXRXPLAN: a reaction that does not cover the leak changes nothing", {skip}, () => {
  const g = defend([wall("h1", 3), drx("r1", 2)], 6);
  const d = SP.nextBlocker(g, 1, SP.DEFAULTS);
  assert.equal(d && d.uid, "h1");
});

test("SPXRXPLAN: a reaction the seat cannot pay for changes nothing", {skip}, () => {
  const g = defend([wall("h1", 3), drx("r1", 7, 9)], 6);   /* cost 9: the hand cannot pitch for it */
  assert.equal((SP.nextBlocker(g, 1, SP.DEFAULTS) || {}).uid, "h1");
});

test("SPXRXPLAN: a lethal hit still blocks with everything", {skip}, () => {
  const g = defend([wall("h1", 3), drx("r1", 7)], 6, 5);
  assert.equal(SP.explain(g, 1).key, "blockLethal");
});

test("SPXDRLIVE: Sigil of Suffering plans at 4 (its own arcane meets its gate), so the hand card stays home", {skip}, () => {
  const sig = {...H.card("Sigil of Suffering", 1), uid: "r1"};
  const g = defend([wall("h1", 3), sig], 4);
  const c = J.drCoverNow(g, 1)[0];
  assert.equal(c.def, 3, "printed");
  assert.equal(c.defPlan, 4, "planned: its arcane is dealt before its defence is counted");
  assert.equal(SP.nextBlocker(g, 1, SP.DEFAULTS), null);
  assert.equal(SP.explain(g, 1).key, "wallRxPlan");
});

test("SPXDRLIVE: a reaction with no self-met gate plans at its printed defence", {skip}, () => {
  const g = defend([wall("h1", 3), drx("r1", 3)], 4);
  assert.equal(J.drCoverNow(g, 1)[0].defPlan, 3);
  assert.equal((SP.nextBlocker(g, 1, SP.DEFAULTS) || {}).uid, "h1");
});
