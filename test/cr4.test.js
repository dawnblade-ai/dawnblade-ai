/* ============================================================
   CHAPTER 4 OF THE CR, GAME STRUCTURE, ASKED OF THE ENGINE (P4a, v8.08).

   The census (tools/cr-census.js) listed forty chapter-4 rules nothing cited:
   most of them definitions the table obeyed without naming. Each test here
   drives the engine for one group and names the rules it drives; the engine
   names them at the site that does it. What the engine does NOT do is in
   tools/approx.js, with a probe in test/approx.test.js.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const X  = require("./helpers/extract.js");
const H  = require("./helpers/judged.js");
const C  = require("../engine/cards.js");
const G  = require("../engine/game.js");
const BL = require("../engine/build.js");
const TY = require("../engine/types.js");
const P  = require("../engine/priority.js");
const V  = require("../engine/view.js");
const J  = require("../engine/judge.js");

const W = X.loadData();
let _db = null;
const db = () => _db || (_db = C.buildMaps(X.readCards(X.cardDbPath()).filter(c => c && c.name).map(C.mapDbCard)));
const heroOf = k => W.HEROES.find(h => h.k === k);
function table(k0, k1, first, seed){
  const h0 = heroOf(k0), h1 = heroOf(k1), d = db(); J.setDb(d);
  const ctr = {n: 0}; let rng = H.RNG.make(seed || "cr4");
  const b0 = BL.buildSideDefault(h0, G.parseDeck(W.DECKS[h0.k]), d, rng, ctr); rng = b0.rng;
  const b1 = BL.buildSideDefault(h1, G.parseDeck(W.DECKS[h1.k]), d, rng, ctr); rng = b1.rng;
  const g = J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first, tokSeq: ctr.n});
  return {g, builds: [b0.b, b1.b], heroes: [h0, h1]};
}

test("the start-of-game procedure: no priority, heroes placed, the chosen first player, decks, hands to intellect (CR 4.1.1, 4.1.2, 4.1.3, 4.1.6, 4.1.10)", () => {
  /* CR 4.1.1: the seating opens with nobody holding priority, in the start phase */
  const seated = P.seat({sides: []}, 1);
  assert.equal(seated.priority, null, "a seated game hands out priority before the action phase");
  assert.equal(seated.phase, "start");
  for(const first of [0, 1]){
    const {g, builds, heroes} = table("kayo", "dorinthea", first);
    assert.equal(g.turnPlayer, first, "CR 4.1.3: the chosen first-turn-player does not take the first turn");
    assert.equal(g.firstPlayer, first);
    for(const i of [0, 1]){
      const sd = g.sides[i], b = builds[i];
      assert.equal(sd.hero, b.HZOOM.name, "CR 4.1.2: the hero is not in its zone");
      assert.equal(sd.hand.length, b.int, "CR 4.1.10: the opening hand is not the hero's intellect");
      assert.equal(sd.hand.length + sd.deck.length, b.deck.length, "CR 4.1.6: the deck is not the build's deck");
      assert.deepEqual(sd.hand.map(c => c.uid), b.deck.slice(0, b.int).map(c => c.uid), "CR 4.1.10: the hand is not drawn off the top");
    }
    /* CR 4.1.10: the first turn-player begins their turn; the start phase passes into the action phase */
    assert.equal(g.phase, "action");
    assert.equal(g.priority, first, "the first turn-player does not hold priority in their action phase");
    assert.equal(g.sides[first].ap, 1);
    assert.equal(g.sides[1 - first].ap, 0);
  }
});

test("a hero's printed start is placed face up and out of the deck (CR 4.1.2a, 4.1.6b, 4.1.8c)", () => {
  const {g, builds} = table("fai", "dash", 0, "cr4-start");
  const fai = g.sides[0], card = builds[0].startGrave;
  assert.ok(card, "fixture: Fai's build has no graveyard start");
  assert.equal(fai.grave.length, 1, "Fai does not start with the card in the graveyard");
  assert.equal(fai.grave[0].name, card.name);
  assert.equal(fai.grave[0]._gy, 0, "the pregame graveyard card is stamped as put there this turn");
  const elsewhere = fai.deck.concat(fai.hand).filter(c => c.uid === fai.grave[0].uid);
  assert.deepEqual(elsewhere, [], "the graveyard start is also in the deck or hand");
  const dash = g.sides[1], item = builds[1].startItem;
  assert.ok(item, "fixture: Dash's build has no start item");
  assert.ok((dash.board || []).some(p => p && (p.uid === item.uid || (p.card && p.card.uid === item.uid))),
    "Dash's start item is not in the arena");
  assert.ok(!dash.deck.concat(dash.hand).some(c => c.uid === item.uid), "the start item is also in the deck or hand");
  /* CR 4.1.8c: face up — the other seat sees it by name */
  const seen = V.view(g, 0).sides[1].board || [];
  assert.ok(seen.some(p => p && !V.isPh(p.card || p)), "the start item is not face up to the other seat");
});

test("one arena-card per armour slot; a second evicts the first (CR 4.1.4, 4.1.4a)", () => {
  const helm = {name: "Helm A", types: ["Generic", "Equipment"], type_text: "Generic Equipment - Head", tt: "Generic Equipment - Head", ty: ["Generic", "Equipment"], def: 1};
  const helm2 = {...helm, name: "Helm B", def: 2};
  const list = BL.gearSlots([helm, helm2]);
  assert.equal(list[0].s.z, "head", "fixture: the slot reader does not see a head piece");
  let sel = BL.applyPick(list, [], 0);
  sel = BL.applyPick(list, sel, 1);
  assert.deepEqual(sel, [1], "two pieces in one head slot");
});

test("no precon puts an arena-card in its deck (CR 4.1.6a)", () => {
  const d = db(), bad = [];
  for(const h of W.HEROES){
    const parsed = G.parseDeck(W.DECKS[h.k]);
    assert.ok(parsed.gear.length > 0, "fixture: " + h.k + " lists no arena-cards");
    for(const e of parsed.deck){
      const c = C.resolveEntry(d, e);
      if(c && (TY.hasType(c, "Equipment") || TY.isWeaponType(c))) bad.push(h.k + ": " + c.name);
    }
  }
  assert.deepEqual(bad, []);
});

test("a starting deck is private: the other seat sees no card of it (CR 4.1.8b)", () => {
  const {g} = table("kayo", "dorinthea", 0, "cr4-view");
  const v = V.view(g, 1);
  assert.equal(v.sides[0].deck.length, g.sides[0].deck.length);
  assert.ok(v.sides[0].deck.every(c => V.isPh(c)), "seat 1 can read a card of seat 0's deck");
  assert.ok(!v.sides[1].hand.some(c => V.isPh(c)), "fixture: a seat cannot read its own hand");
});

test("a turn is start, action, end, with one turn-player; the start phase ends into the action phase (CR 4.0.3a, 4.0.3b, 4.2.3)", () => {
  assert.deepEqual(P.PHASES, ["start", "action", "end"]);
  let {g} = table("kayo", "dorinthea", 0, "cr4-turn");
  const handed = P.endTurn(g);
  assert.equal(handed.turnPlayer, 1, "CR 4.0.3b: the turn does not pass to the other seat");
  assert.equal(handed.phase, "start");
  assert.equal(handed.priority, null);
  let n = J.reduce(g, {t: "endTurn"}, 0).state, guard = 0;
  while(n.turnPlayer === 0 && guard++ < 20){
    const who = n.arsenalFor != null ? n.arsenalFor : n.priority;
    const a = n.arsenalFor != null ? {t: "arsenal", uid: null} : {t: "pass"};
    const r = J.reduce(n, a, who); assert.ok(!r.error, r.error); n = r.state;
  }
  assert.equal(n.turnPlayer, 1, "the turn never reached seat 1");
  assert.equal(n.phase, "action", "CR 4.2.3: the start phase did not proceed to the action phase");
  assert.equal(n.sides[1].ap, 1);
});

test("a player wins when the other loses, and the game ends at once (CR 4.0.1, 4.5.1, 4.5.2a)", () => {
  const {g} = table("kayo", "dorinthea", 0, "cr4-end");
  const down = {...g, sides: g.sides.map((s, i) => i === 1 ? {...s, hp: 0} : s)};
  const over = J.winCheck(down);
  assert.deepEqual(over.over && [over.over.winner, over.over.how], [0, "life"], "CR 4.5.2a: the seat left standing does not win");
  assert.equal(over.priority, null);
  const r = J.reduce(over, {t: "pass"}, 0);
  assert.ok(r.error, "CR 4.5.1: an action was accepted after the game ended");
  assert.equal(J.reduce(over, {t: "concede"}, 1).error != null, true, "a concession was accepted after the game ended");
});
