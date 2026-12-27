/* ============================================================
   THE COMPUTER AIMS A WEAPON (SPXWPNTGT, J341, v9.50)

   Gemini, 35 games against Gravy with allies out: 51 of 51 swings of a weapon named no target, though an ally was a legal one. Held here:
     - Sharp is offered every ally of the other seat as a target for a weapon, beside the hero
     - the rule policy swings at the ally the swing kills, as it does with every other attack, and says why
     - not where it kills nothing, not when the swing would end the game, and with no ally out nothing changes
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = require("../engine/judge.js"), SP = require("../engine/sparring.js"), G = require("../engine/game.js");
const skip = !H.hasDb() && "no cached card database";
const {match, W} = require("../tools/selfplay.js");

const side = (g, i, o) => ({...g, sides: g.sides.map((s, k) => k === i ? {...s, ...o} : s)});
const crew = [...new Map(G.parseDeck(W.DECKS.gravy).deck.map(e => H.card(e.name, e.p)).filter(c => c && /Ally/.test(c.tt || "") && +c.power > 0).map(c => [c.name, c])).values()];
const ally = (life, uid) => ({card: {...crew[0], uid}, kind: "ally", uid, life});
/* Dorinthea to act with her sword (3 power) and nothing else, Gravy's board as given */
const table = (board, foe) => side(side(match("dorinthea", "gravy", "weapon-aim", 0), 0, {hand: [], arsenal: null, res: 10}), 1, {board, ...foe});
const blade = g => g.sides[0].gear.find(c => /Dawnblade/.test(c.name));

test("Sharp is offered every ally as a target for the weapon, and none that is not there", {skip}, () => {
  assert.ok(crew.length, "fixture: an ally with power");
  const at = g => SP.laCands(g, 0, null).filter(a => a.uid === blade(g).uid).map(a => a.target || "hero").sort();
  assert.deepEqual(at(table([ally(9, "A1"), ally(2, "A2")])), ["A1", "A2", "hero"]); assert.deepEqual(at(table([])), ["hero"]);
});
test("the rule policy swings at the ally the weapon kills, says why, and the ally is gone", {skip}, () => {
  const g = table([ally(9, "A1"), ally(2, "A2")]), a = SP.act(g, 0), e = SP.explain(g, 0);
  assert.deepEqual([a.t, a.uid, a.target], ["activate", blade(g).uid, "A2"]); assert.equal(e.key, "allyTake");
  let n = J.reduce(g, a, 0); assert.ok(!n.error, n.error); n = n.state;
  for(let i = 0; i < 12 && n.sides[1].board.length > 1; i++){ const s = J.waitingOn(n), o = J.reduce(n, SP.act(n, s), s); assert.ok(!o.error, o.error); n = o.state; }
  assert.deepEqual(n.sides[1].board.map(b => b.uid), ["A1"]); assert.equal(n.sides[1].hp, g.sides[1].hp, "and the hero is not hit");
});
test("not at an ally that lives through it, and not instead of the hit that ends the game", {skip}, () => {
  const to = g => { const a = SP.act(g, 0); assert.equal(a.uid, blade(g).uid, JSON.stringify(a)); return a.target || "hero"; };
  assert.equal(to(table([ally(9, "A1")])), "hero"); assert.equal(to(table([ally(2, "A2")], {hp: 3})), "hero"); assert.equal(to(table([])), "hero");
});
