/* ============================================================
   CHAPTER 1 OF THE CR, PART 2a (sections 5 to 7), ASKED OF THE ENGINE (P5d).

   Layers (section 6) and abilities (section 7): what a layer is, who owns
   and controls it, the three kinds of ability, and when each one works.
   Each test drives the table and names the rules it drives; the engine
   names them at the site that does it. Others are drilled where their
   card already is (handability, defstatic, frostbite, parser, kayo,
   rxtarget, loot). Macros (section 5) and what the pool never asks are in
   tools/approx.js (`abilities-the-pool-lacks`, `modes-read-from-the-target`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const PR = require("../engine/priority.js");
const T = require("../engine/types.js");
const P = require("../engine/parser.js");
const G = require("../engine/game.js");
const B = require("../engine/build.js");
const RNG = require("../engine/rng.js");
const H = require("./helpers/judged.js");
const X = require("./helpers/extract.js");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const POOL = require("../data/pool.js").filter(c => c && c.name);
const byName = (n, p) => POOL.find(c => c.name === n && !(c.types || []).includes("Token") && (p == null || !c.pitch || +c.pitch === +p))
  || POOL.find(c => c.name === n);
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const drawInstant = u => ({uid: u, name: "Probe Instant " + u, pitch: 1, cost: 0, def: null,
  tt: "Generic Instant", ty: ["Generic", "Instant"], tx: "Draw a card.", kw: []});
const real = (nm, uid, p) => ({...H.card(nm, p == null ? 1 : p), uid});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function walk(n, until){
  for(let i = 0; i < 40 && !until(n); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    if(n.priority == null) break;
    n = step(n, {t: "pass"}, n.priority);
  }
  return n;
}
function table(you, them, seed){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 9, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr1b"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}
function _match_unused(k0, k1){
  const W = X.loadData(), c = {n: 0};
  let rng = RNG.make("cr1-match");
  const h0 = W.HEROES.find(x => x.k === k0), h1 = W.HEROES.find(x => x.k === k1);
  const b0 = B.buildSideDefault(h0, G.parseDeck(W.DECKS[k0]), H.db(), rng, c); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(W.DECKS[k1]), H.db(), rng, c); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: 0, tokSeq: c.n});
}


test("a layer is a card-layer or an activated-layer on the stack, owned and controlled by the seat that put it there; a resolution ability works only as it resolves (CR 1.6.1, 1.6.1a, 1.6.1b, 1.6.2, 1.6.2a, 1.6.2b, 1.7.1b, 1.7.4c)", {skip}, () => {
  /* a draw action waits on the stack while the other seat may answer (seat 1 holds an instant) */
  const drawAct = vanilla("x1", {power: null, def: null, tt: "Generic Action", ty: ["Generic", "Action"], tx: "Draw a card."});
  let n = table({hand: [drawAct], deck: [vanilla("d0")]}, {res: 3, hand: [drawInstant("i1")], deck: [vanilla("d1")]});
  n = step(n, {t: "play", uid: "x1", from: "hand"}, 0);
  let top = n.stack[n.stack.length - 1];
  assert.equal(n.stack.length, 1, "the action did not wait on the stack");
  assert.equal(top.card.uid, "x1", "the card-layer is not the card");
  assert.equal(top.seat, 0, "the card-layer is not the seat that put it on the stack");
  assert.equal(n.sides[0].hand.length, 0, "the card did not leave the hand");
  assert.equal(n.sides[0].deck.length, 1, "the action drew before it resolved");
  n = walk(n, s => !(s.stack || []).length);
  assert.equal(n.sides[0].hand.length, 1, "the resolved action did not draw for its controller");
  assert.equal(n.sides[1].hand.length, 1, "the other seat drew");
  assert.ok(n.sides[0].grave.some(c => c.uid === "x1"), "the resolved card was not filed");
  /* an activated-layer: the weapon's ability, on the stack only, its source still in the arena */
  const blade = real("Dawnblade", "wpn", 0);
  let w = table({ap: 2, gear: [blade]}, {res: 3, hand: [drawInstant("i2")], deck: [vanilla("d3")]});
  w = step(w, {t: "activate", uid: "wpn"}, 0);
  top = w.stack[w.stack.length - 1];
  assert.equal(top.card.uid, "wpn", "the activated-layer's source is not the weapon");
  assert.equal(top.seat, 0, "the activated-layer is not the activating seat's");
  assert.ok(w.sides[0].gear.some(c => c.uid === "wpn"), "the source left the arena to become the layer");
  w = walk(w, s => !(s.stack || []).length);
  assert.equal((w.stack || []).length, 0, "the activated-layer outlived its resolution");
  assert.ok(w.sides[0].gear.some(c => c.uid === "wpn"), "the weapon left the arena");
});

test("abilities are read from rules text into three kinds: activated, resolution, static; a property-static works in any zone (CR 1.7.1, 1.7.2, 1.7.3, 1.7.3a, 1.7.3b, 1.7.3c, 1.7.4f)", {skip}, () => {
  H.db();
  assert.ok(P.fxParse(real("Arcane Twining", "h1", 3)).handAbility, "an activated ability did not read");
  const fi = P.fxParse(drawInstant("i9"));
  assert.ok((fi.ops || []).length > 0 && !fi.handAbility, "a resolution ability did not read, or read as activated");
  const lust = real("Runechant of Lust", "l1", 1);
  assert.equal(P.fxParse(lust).countsAs, "runechant", "a static ability did not read");
  assert.ok(P.isRunechantCard(lust), "a property-static did not work from a hand");
  const plain = P.fxParse(vanilla("v1"));
  assert.ok(!plain.handAbility && !plain.countsAs && !(plain.ops || []).length, "a card with no rules text has an ability");
});

test("a defending action card's own text does nothing: its resolution ability never runs (CR 1.7.4, 1.7.4a)", {skip}, () => {
  const drawer = vanilla("b1", {def: 3, tx: "Draw a card.", tt: "Generic Action", ty: ["Generic", "Action"], power: null});
  assert.ok((P.fxParse(drawer).ops || []).length, "premise: the card prints a resolution ability");
  let n = table({hand: [vanilla("a1", {power: 5})]}, {res: 3, hand: [drawer], deck: [vanilla("d1"), vanilla("d2")]});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  n = walk(n, s => s.step === "defend");
  const deck = n.sides[1].deck.length, hand = n.sides[1].hand.filter(c => c.uid !== "b1").length;
  n = step(n, {t: "defend", uid: "b1"}, 1);
  n = walk(n, s => !s.pend);
  assert.equal(n.sides[1].deck.length, deck, "the defending card's draw ran");
  assert.equal(n.sides[1].hand.length, hand, "the defender gained a card");
  assert.ok(n.sides[1].grave.some(c => c.uid === "b1"), "the defending card was not filed after the chain");
});
