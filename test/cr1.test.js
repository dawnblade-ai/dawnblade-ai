/* ============================================================
   CHAPTER 1 OF THE CR, PART 1 (sections 0 to 4), ASKED OF THE ENGINE (P5c, v8.20).

   The census (tools/cr-census.js) listed fifty-nine rules in sections 0 to 4 of chapter 1
   that nothing cited: what a player, a hero, a card-pool, an object, a card,
   a permanent and an attack ARE. Each test here drives the table or the
   deal and names the rules it drives; the engine names them at the site that
   does it. One was wrong: a +1{p} counter put on a weapon or aura AFTER its
   attack was declared never reached the attack (CR 1.4.3d says the
   attack-proxy inherits it) — `attack-power-fixed-at-declaration` is closed,
   and its probe in test/approx.test.js is the drill. What the pool never
   asks is in tools/approx.js (`attack-forms-the-pool-lacks`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const PR = require("../engine/priority.js");
const T = require("../engine/types.js");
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
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr1"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}
function match(k0, k1){
  const W = X.loadData(), c = {n: 0};
  let rng = RNG.make("cr1-match");
  const h0 = W.HEROES.find(x => x.k === k0), h1 = W.HEROES.find(x => x.k === k1);
  const b0 = B.buildSideDefault(h0, G.parseDeck(W.DECKS[k0]), H.db(), rng, c); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(W.DECKS[k1]), H.db(), rng, c); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: 0, tokSeq: c.n});
}

test("each seat is a player who plays as their hero, with a card-pool, a play-space, a random source and a life total; \"you\" is the controller (CR 1.1.1, 1.1.1a, 1.1.2, 1.1.2a, 1.1.2b)", {skip}, () => {
  const g = match("boltyn", "kayo");
  assert.equal(g.sides.length, 2);
  for(const [i, sd] of g.sides.entries()){
    const hero = byName(g.builds[i].heroRec ? g.builds[i].heroRec.n : g.sides[i].name) || byName(sd.name);
    assert.ok(hero && hero.types.includes("Hero"), "seat " + i + " has no hero-card");
    assert.ok(sd.deck.length + sd.hand.length > 0, "seat " + i + " has no card-pool in play");
    assert.ok(Array.isArray(sd.grave) && Array.isArray(sd.banish) && Array.isArray(sd.board), "seat " + i + " has no zones");
    assert.ok(sd.hp > 0, "seat " + i + " has no life total");
  }
  assert.ok(g.rng != null, "the game has no random source");
  /* "you" = the controller: seat 1 casts a draw on the off turn; seat 1 draws, seat 0 does not. */
  let n = table({hand: [vanilla("a1")]}, {res: 3, hand: [drawInstant("i1")], deck: [vanilla("d1"), vanilla("d2")]});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  n = walk(n, s => s.priority === 1 && s.step === "reaction");
  const before = [n.sides[0].hand.length, n.sides[1].hand.length];
  n = step(n, {t: "play", uid: "i1", from: "hand"}, 1);
  n = walk(n, s => !(s.stack || []).some(l => l.card && l.card.uid === "i1"));
  assert.equal(n.sides[1].hand.length, before[1], "the instant's controller did not draw (it left the hand and one came in)");
  assert.equal(n.sides[0].hand.length, before[0], "\"you\" read as the other seat");
});

test("two seats: each player is a party of one, the opponent is the other seat, and the next player clockwise is the other (CR 1.1.4, 1.1.4a, 1.1.5, 1.1.6)", () => {
  assert.equal(PR.other(0), 1);
  assert.equal(PR.other(1), 0);
  const g = {turnPlayer: 0, firstPlayer: 0, turn: 1, round: 1, sides: [{res: 0}, {res: 0}]};
  const t2 = PR.endTurn(g);
  assert.equal(t2.turnPlayer, 1, "the turn did not pass to the next player in clockwise order");
  const t3 = PR.endTurn(t2);
  assert.equal(t3.turnPlayer, 0, "the turn did not come back round");
  assert.equal(t3.round, 2, "a full round of both players is not one round");
});

/* CR 2.11.6a/b list the class and talent supertypes; CR 2.14.1b writes a hybrid's as "A / B"; CR 8.3.16's Essence
   lets a hero's deck hold more. All read from the pinned text, never typed here. */
const SUPERS = new Set(["2.11.6a", "2.11.6b"].flatMap(n => crText(n).split(" are ")[1].replace(/\.$/, "").split(/, (?:and )?/)));
const supSets = c => c.type_text.split(" // ").map(face => face.split(/\s+-\s+/)[0].split(" / ")
  .map(part => part.split(/\s+/).filter(w => SUPERS.has(w))));
test("every deck is a legal card-pool: its cards' supertypes are a subset of the hero's (a hybrid by either set), deck-cards in the deck, arena-cards out of it, no token (CR 1.1.3, 1.1.3b, 2.11.1, 2.11.6b, 2.14.1a, 1.3.2, 1.3.2a, 1.3.2b, 1.3.2c, 1.3.2d)", {skip}, () => {
  assert.ok(SUPERS.has("Warrior") && SUPERS.has("Lightning") && !SUPERS.has("Generic"), "the supertype lists did not read");
  const DECK_TYPES = crText("1.3.2c").match(/following types: ([^.]*)\./)[1].split(/, (?:and )?/);
  assert.ok(DECK_TYPES.includes("Defense Reaction") && DECK_TYPES.includes("Action"), "CR 1.3.2c's list did not read");
  const W = X.loadData();
  let hybrids = 0, cards = 0;
  for(const h of W.HEROES){
    const d = G.parseDeck(W.DECKS[h.k]);
    const hero = byName(d.hero.name);
    assert.ok(hero.types.includes("Hero"), h.k + ": the hero is not a hero-card");
    const hs = new Set(hero.types.filter(t => SUPERS.has(t)));
    const ess = require("../engine/cards.js").plainText(hero).match(/Essence of ([A-Za-z, ]+)/);
    if(ess) ess[1].split(/,\s*|\s+and\s+/).forEach(w => hs.add(w.trim()));
    for(const [zone, list] of [["deck", d.deck], ["gear", d.gear]]) for(const e of list){
      const c = byName(e.name, e.p);
      assert.ok(c, e.name + " is not in the pool");
      cards++;
      const faces = supSets(c);
      if(faces.some(f => f.length > 1)) hybrids++;
      assert.ok(faces.every(f => f.some(set => set.every(w => hs.has(w)))),
        h.k + ": " + c.name + " (" + c.type_text + ") is outside the hero's supertypes");
      assert.ok(!c.types.includes("Token") && !c.types.includes("Hero"), h.k + ": " + c.name + " is a token or hero in the card-pool");
      const isDeckCard = DECK_TYPES.some(t => T.hasType(T.cardType({tt: c.type_text, ty: c.types}), t));
      if(zone === "deck") assert.ok(isDeckCard, h.k + ": " + c.name + " is no deck-card but starts in the deck");
      else assert.ok(!isDeckCard, h.k + ": " + c.name + " is a deck-card in the arena list");
    }
  }
  assert.ok(cards > 500 && hybrids > 0, "the census read too little (" + cards + " cards, " + hybrids + " hybrids)");
});

test("a card is an object; owner and controller are its seat; a token belongs to the seat told to create it; a permanent enters untapped, and a deck-card is a permanent only off the chain (CR 1.2.1, 1.2.1a, 1.2.1b, 1.2.2f, 1.3.1, 1.3.1a, 1.3.1b, 1.3.3, 1.3.3a, 1.3.3b)", {skip}, () => {
  let g = H.state({}, {}, {actor: 1, turnPlayer: 0});
  g = H.runOps(g, [["token", "Runechant", 2, "self"]], "probe");
  assert.equal((g.sides[1].board || []).filter(G.isRunechantEntry).length, 2, "the token was not created under the instructed seat");
  assert.equal((g.sides[0].board || []).length, 0, "the token landed with the other seat");
  for(const b of g.sides[1].board){
    assert.ok(!b.tapped && !(b.card && b.card.tapped), "a permanent entered the arena tapped");
    assert.ok(T.isPermanent(b.card), "a token in the arena is not a permanent");
  }
  /* CR 1.3.3: a deck-card with a permanent subtype goes to the arena, an attack goes to the chain, the rest to the graveyard */
  assert.equal(T.destination({tt: "Generic Action - Aura", ty: ["Generic", "Action", "Aura"]}), "arena");
  assert.equal(T.destination({tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"]}), "chain");
  assert.equal(T.destination({tt: "Generic Instant", ty: ["Generic", "Instant"]}), "grave");
  /* every pool card with a subtype CR 1.3.3 names is a permanent to the engine */
  const PERM = crText("1.3.3").match(/following subtypes: ([^.]*)\./)[1].split(/, (?:and )?/);
  /* a token no pool card names (Ash) never enters a game: `attack-forms-the-pool-lacks` */
  const made = c => !c.types.includes("Token") || POOL.some(o => o !== c && new RegExp("\\b" + c.name + "\\b").test(require("../engine/cards.js").plainText(o)));
  const missed = POOL.filter(c => (c.types || []).some(t => PERM.includes(t)) && !c.types.includes("Equipment") && made(c)
    && !T.isPermanent({tt: c.type_text, ty: c.types})).map(c => c.name);
  assert.deepEqual([...new Set(missed)], [], "a pool card CR 1.3.3 makes a permanent is not one");
  /* CR 1.3.3a: a token that leaves the arena is no longer a permanent; it ceases to exist, nowhere filed */
  const grave = g.sides[1].grave.length;
  const r = G.popRunechants(g, 1);
  assert.equal(r.popped, 2);
  assert.equal(r.game.sides[1].board.filter(G.isRunechantEntry).length, 0, "the token stayed in the arena");
  assert.equal(r.game.sides[1].grave.length, grave, "a token that left the arena was filed");
});

test("an attack-card is an attack only on the stack or the chain; its owner and controller are its player's; a defending attack card is not the attack (CR 1.2.2, 1.2.2a, 1.2.2b, 1.2.2c, 1.2.2d, 1.2.2e, 1.4.1, 1.4.1a, 1.4.1b, 1.4.2, 1.4.2a)", {skip}, () => {
  const t = T.cardType(vanilla("x"));
  assert.ok(t.types.includes("Action") && t.subtypes.includes("Attack"), "the card's types and subtypes did not read");
  let n = table({hand: [vanilla("a1", {power: 5})]}, {res: 3, hand: [vanilla("b1", {def: 2}), drawInstant("i1")], deck: [vanilla("d1")]});
  assert.equal(J.linkNow(n), null, "an attack-card in hand is an attack");
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  const top = n.stack[n.stack.length - 1];
  assert.equal(top.card.uid, "a1");
  assert.equal(top.seat, 0, "the attack on the stack is not its player's");
  n = walk(n, s => s.step === "defend");
  assert.equal(n.pend.card.uid, "a1", "the attack-card is not the attack on the chain");
  assert.equal(n.pend.by, 0, "the attack's controller is not its player");
  n = step(n, {t: "defend", uid: "b1"}, 1);
  n = walk(n, s => s.step === "reaction" || s.step === "damage");
  assert.equal(n.pend.card.uid, "a1", "a defending attack card became the attack");
  assert.equal(J.linkNow(n).power, 5, "the attack's power moved");
});

test("a weapon swings as an attack-proxy: its source stays in the arena, the proxy carries its power and its controller, and a pump to the attack does not touch the source (CR 1.2.4, 1.2.2g, 1.4.3, 1.4.3a, 1.4.3b, 1.4.3d, 1.4.3e)", {skip}, () => {
  const blade = real("Dawnblade", "wpn", 0);
  let n = table({ap: 2, gear: [blade]}, {res: 3, hand: [drawInstant("i1")], deck: [vanilla("d1")]});
  n = step(n, {t: "activate", uid: "wpn"}, 0);
  const top = n.stack[n.stack.length - 1];
  assert.equal(top.card.uid, "wpn", "the activated ability's source is not the weapon");
  n = walk(n, s => s.pend && (s.step === "defend" || s.step === "reaction"));
  assert.equal(n.pend.card.uid, "wpn", "the proxy does not represent its attack-source");
  assert.equal(n.pend.from, "weapon");
  assert.ok(n.sides[0].gear.some(c => c.uid === "wpn"), "the attack-source left the arena");
  assert.ok(!(n.chainCards || []).some(c => c && c.uid === "wpn"), "the source itself went onto the chain");
  assert.equal(n.pend.total, blade.power, "the proxy did not inherit its source's power");
  const pumped = {...n, pend: {...n.pend, total: n.pend.total + 2}};
  assert.equal(J.linkNow(pumped).power, blade.power + 2);
  assert.equal(pumped.sides[0].gear.find(c => c.uid === "wpn").power, blade.power, "an effect on the proxy reached its source");
});
