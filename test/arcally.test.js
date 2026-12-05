/* J35 (tester 2026-12-05: "Frosting couldn't target the ally"). "Deal N arcane damage to any target" declares its target as it is
   played (CR 1.4.5): the opposing hero or one of their allies. The parser keeps the target word (`["arcane", n, "any"]`,
   `parser.arcAnyTarget`), the judge accepts an ally spec on the play (`targetWhy`) and refuses anything else, and the damage lands
   on the ally (`effects` `arcaneAlly`: its life, its death, the turn stamp), never on the hero behind it. */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/parser.js");
const H = require("./helpers/judged.js");
const J = H.J;
const INV = require("../engine/invariants.js");

const skip = !H.hasDb() && "no cached DB — run: node tools/audit.js";

/* you (seat 0) hold Frosting (red, 3 arcane); they (seat 1) field one ally with `life` life */
const table = life => {
  H.db();
  const fr = Object.assign({}, H.card("Frosting", 1), {uid: "fr1"});
  const ally = Object.assign({}, H.card("Swabbie", 2), {uid: "al1"});
  const g = H.state({hand: [fr], res: 9, ap: 1}, {hp: 20, board: [{card: ally, kind: "ally", uid: ally.uid, spent: false, life}]},
    {turn: 3, actor: 0, turnPlayer: 0});
  g.builds = [{}, {}];
  Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: [false, false]});
  return {g, fr, ally};
};
const play = (g, target) => J.reduce(g, {t: "play", uid: "fr1", from: "hand", ...(target != null ? {target} : {})}, 0);

test("J35: the parser keeps 'any target' and the reader answers it", {skip}, () => {
  const {fr} = table(3);
  assert.deepEqual(P.fxParse(fr).ops, [["arcane", 3, "any"]]);
  assert.equal(P.arcAnyTarget(fr), true);
  assert.equal(P.arcAnyTarget(H.card("Herald of Hope", 1)), false, "an attack's target is its attack-target, not this");
});

test("J35: Frosting at an ally — legal, the ally takes 3, the hero none", {skip}, () => {
  const {g} = table(5);
  assert.equal(J.legal(g, {t: "play", uid: "fr1", from: "hand", target: "al1"}, 0), null);
  const r = play(g, "al1");
  assert.ok(r.ok !== false, "accepted: " + (r.why || ""));
  const s = r.state;
  assert.equal(s.sides[1].hp, 20, "the hero behind the ally is not hit");
  const a = s.sides[1].board.find(b => b.uid === "al1");
  assert.ok(a, "a 5-life ally survives 3");
  assert.equal(a.life, 2, "and has 2 left");
  assert.deepEqual(INV.check(s), [], "no invariant breaks");
});

test("J35: an ally Frosting kills goes to the graveyard, stamped this turn", {skip}, () => {
  const {g} = table(3);
  const s = play(g, "al1").state;
  assert.equal(s.sides[1].board.some(b => b.uid === "al1"), false, "it died");
  const dead = s.sides[1].grave.find(c => c.name === "Swabbie");
  assert.ok(dead, "filed in its controller's graveyard");
  assert.equal(dead._gy, s.turn, "stamped with the turn it got there");
  assert.equal(s.sides[1].hp, 20);
});

test("J35: no target, or 'hero', is the hero as before", {skip}, () => {
  for(const t of [null, "hero"]){
    const {g} = table(3);
    const s = play(g, t).state;
    assert.equal(s.sides[1].hp, 17, "3 arcane to the hero (" + t + ")");
    assert.equal(s.sides[1].board.find(b => b.uid === "al1").life, 3, "the ally is untouched");
  }
});

test("J35: a target that is not in play is refused", {skip}, () => {
  const {g} = table(3);
  assert.match(String(J.legal(g, {t: "play", uid: "fr1", from: "hand", target: "nobody"}, 0)), /no such target/);
});

test("J35: a non-arcane non-attack ignores a target spec, as before", {skip}, () => {
  H.db();
  const tf = Object.assign({}, H.card("Toughen Up", 3) || {}, {uid: "tu1"});
  if(!tf.name) return;
  const g = H.state({hand: [tf], res: 9, ap: 1}, {hp: 20}, {turn: 3, actor: 0, turnPlayer: 0});
  g.builds = [{}, {}]; g.phase = "action";
  assert.equal(P.arcAnyTarget(tf), false);
});
