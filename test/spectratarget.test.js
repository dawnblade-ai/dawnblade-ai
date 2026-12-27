/* ============================================================
   THE COMPUTER ATTACKS A SPECTRA AURA (SPXSPECTRA, J286 to J290, v9.40)

   Gemini, 60 games: 0 of 109 legal attacks went at Pierce Reality or Passing Mirage. Held here:
     - Sharp is offered every aura as a target, for a card from the hand or the arsenal, a weapon and a permanent that attacks
     - its score prices the other seat's aura above any other permanent: at the old price of 1 no line ever gave up an attack
     - the rule policy aims a small attack at it, never a big one, one with go again, or the hit that ends the game
     - with no aura out nothing changes
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = require("../engine/judge.js"), SP = require("../engine/sparring.js");
const skip = !H.hasDb() && "no cached card database";

const side = (g, i, o) => ({...g, sides: g.sides.map((s, k) => k === i ? {...s, ...o} : s)});
const aura = (n, uid) => ({card: {...H.card(n, 3), uid}, kind: "aura", uid});
const FOE = [aura("Pierce Reality", "SPA"), aura("Passing Mirage", "SPB")];
/* Dorinthea to act: `hand`, plenty of resources, Prism's board as given */
function table(hand, board, o){
  const {match} = require("../tools/selfplay.js");
  let g = match("dorinthea", "prism", "spectra-aim", 0);
  g = side(g, 0, {hand: hand.map((c, i) => ({...c, uid: "H" + i})), arsenal: null, res: 10, ...(o && o.me)});
  return side(g, 1, {board, ...(o && o.foe)});
}
const blade = g => g.sides[0].gear.find(c => /Dawnblade/.test(c.name));
const atk = p => { const {W} = require("../tools/selfplay.js"), G = require("../engine/game.js");
  const c = G.parseDeck(W.DECKS.dorinthea).deck.map(e => H.card(e.name, e.p)).find(x => x && +x.power === p && J.legal(table([x], []), {t: "play", uid: "H0", from: "hand", target: "hero"}, 0) == null); assert.ok(c, "fixture: an attack of " + p); return c; };

test("the judge names the auras that can be attacked, and nothing else", {skip}, () => {
  const g = table([], [...FOE, {card: {...H.card("Spectral Shield", 0), uid: "SH"}, kind: "aura", uid: "SH"}]);
  assert.deepEqual(J.spectraOf(g, 1), ["SPA", "SPB"]); assert.deepEqual(J.spectraOf(g, 0), []);
});
test("Sharp is offered every aura: a card from the hand, one from the arsenal, a weapon", {skip}, () => {
  const c = atk(4), at = (g, uid) => SP.laCands(g, 0, null).filter(a => a.uid === uid).map(a => a.target || "hero").sort();
  let g = table([c], FOE);
  assert.deepEqual(at(g, "H0"), ["SPA", "SPB", "hero"]); assert.deepEqual(at(g, blade(g).uid), ["SPA", "SPB", "hero"], "the weapon");
  g = side(g, 0, {hand: [], arsenal: {...c, uid: "AR"}}); assert.deepEqual(at(g, "AR"), ["SPA", "SPB", "hero"], "the arsenal");
  g = table([c], []); assert.deepEqual(at(g, "H0"), ["hero"], "no aura, no new line"); assert.deepEqual(at(g, blade(g).uid), ["hero"]);
});
test("an aura that is gone counts for more than any other permanent that is gone, and only for the seat that attacks it", {skip}, () => {
  const g = table([], FOE, {foe: {hand: [], arsenal: null}}), v = (n, s) => SP.laEval(n, s, g).v, less = b => side(g, 1, {board: b});
  assert.equal(v(g, 0), 0); assert.equal(v(less([FOE[1]]), 0), SP.LA.spW * SP.LA.bW); assert.equal(v(less([FOE[1]]), 1), -SP.LA.bW, "her own search is as it was");
  const plain = {card: {...H.card("Spectral Shield", 0), uid: "SH"}, kind: "aura", uid: "SH"}, r = side(g, 1, {board: [plain]});
  assert.equal(SP.laEval(side(g, 1, {board: []}), 0, r).v, SP.LA.bW, "another aura keeps its price"); assert.ok(SP.LA.spW > 2);
});
test("against a hero with 3 life or less the aura is worth no more than any other permanent (J303)", {skip}, () => {
  const at = hp => { const g = table([], FOE, {foe: {hp, hand: [], arsenal: null}}); return SP.laEval(side(g, 1, {board: [FOE[1]]}), 0, g).v; };
  assert.equal(SP.LA.spLow, 3); assert.equal(at(4), SP.LA.spW * SP.LA.bW, "at 4 it keeps its price"); assert.equal(at(3), SP.LA.bW); assert.equal(at(1), SP.LA.bW);
  /* the price is the root's: a line that BRINGS her to 3 is not repriced half way */
  const g = table([], FOE, {foe: {hp: 6, hand: [], arsenal: null}}); assert.equal(SP.laEval(side(g, 1, {board: [FOE[1]], hp: 3}), 0, g).v, 3 + SP.LA.spW * SP.LA.bW);
});
test("the rule policy aims a small swing at the aura, and says why", {skip}, () => {
  const g = table([], FOE), a = SP.act(g, 0), e = SP.explain(g, 0);
  assert.deepEqual([a.t, a.uid, a.target], ["activate", blade(g).uid, "SPA"]); assert.equal(e.key, "auraPop"); assert.equal(e.line, "Swing Dawnblade at Pierce Reality");
  let n = J.reduce(g, a, 0); assert.ok(!n.error, n.error); n = n.state;
  for(let i = 0; i < 12 && n.sides[1].board.length > 1; i++){ const s = J.waitingOn(n), x = SP.act(n, s); const o = J.reduce(n, x, s); assert.ok(!o.error, o.error); n = o.state; }
  assert.deepEqual(n.sides[1].board.map(b => b.uid), ["SPB"], "it is destroyed"); assert.equal(n.sides[1].hp, g.sides[1].hp, "and no damage is dealt");
});
test("not with a big attack, not with the hit that ends the game, not with no aura there", {skip}, () => {
  const big = SP.act(table([atk(4)], FOE), 0); assert.deepEqual([big.t, big.uid, big.target], ["play", "H0", "hero"], "a big attack goes at the hero");
  const last = SP.act(table([], FOE, {foe: {hp: 3}}), 0); assert.equal(last.t, "activate"); assert.ok(!last.target || last.target === "hero", "3 life, 3 power");
  const none = SP.act(table([], []), 0); assert.equal(none.t, "activate"); assert.ok(!none.target || none.target === "hero");
});
test("an attack that keeps the action point is not given up for it", {skip}, () => {
  const {W} = require("../tools/selfplay.js"), G = require("../engine/game.js");
  const small = [...new Set(Object.values(W.DECKS).flatMap(d => G.parseDeck(d).deck).map(e => e.name + "|" + e.p))].map(k => k.split("|")).map(([n, p]) => H.card(n, +p)).filter(c => c && +c.power > 0 && +c.power <= 3);
  let ga = 0, plain = 0;
  for(const c of small){ const g = side(table([c], FOE), 0, {gear: []}), a = {t: "play", uid: "H0", from: "hand", target: "hero"}; if(J.legal(g, a, 0)) continue;
    const x = SP.act(g, 0); if(!x || x.uid !== "H0" || x.t !== "play") continue;
    const e = J.effPowerNow(g, 0, "H0", "hand"), pw = Math.max(+c.power, (e && e.power) || 0);
    if(J.keepsActionPoint(g, 0, "H0", "hand")){ ga++; assert.equal(x.target, "hero", c.name + " has go again"); } else if(pw <= 3){ plain++; assert.equal(x.target, "SPA", c.name); } else assert.equal(x.target, "hero", c.name + " attacks for " + pw); }
  assert.ok(ga >= 1 && plain >= 1, "both kinds were seen: " + ga + ", " + plain);
});
