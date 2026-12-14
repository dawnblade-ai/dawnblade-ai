/* ============================================================
   CHAPTER 3 OF THE CR, PART 2 (sections 2 to 9: arms, arsenal, banished,
   chest, combat chain, deck, graveyard, hand), ASKED OF THE ENGINE (P5f2).

   Each zone's own definition (invariants.js `CR_ZONES`, now with `pub`),
   the arsenal's one-card rule (prompts.js `moveCards`: a put into a full
   arsenal FAILS, the card stays where it was; it used to overwrite the
   card already there, which then left the game), the armour zones and the
   loadout (game.js `slotOf`, build.js `applyPick` and `buildMatch`), the
   deck (build.js, view.js `slots`), the filing of a played card
   (effects.js `fileAttack`) and the combat chain (priority.js,
   invariants.js). Each test names the rules it drives; the engine names
   them at the site that does it.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const I = require("../engine/invariants.js");
const P = require("../engine/parser.js");
const G = require("../engine/game.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const V = require("../engine/view.js");
const PR = require("../engine/prompts.js");
const PRI = require("../engine/priority.js");
const H = require("./helpers/judged.js");
const { loadData } = require("./helpers/extract");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const card = (u, n, o) => Object.assign({uid: u, name: n, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const piece = (u, slot, o) => card(u, "Probe " + slot + " " + u, Object.assign({tt: "Generic Equipment - " + slot,
  ty: ["Generic", "Equipment", slot], power: null, def: 1}, o || {}));
const where = (g, uid) => I.census(g.sides[0], 0).concat(I.census(g.sides[1], 1)).filter(e => String(e.uid) === String(uid))
  .map(e => e.zone);
const at = (o) => H.state(Object.assign({name: "You"}, o || {}), {name: "Them", hand: [card("t1", "Their Card")]},
  {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3b"});

/* the fifteen zones' own first rules, from the CR's own section list */
const SEC = {arms: "3.2", arsenal: "3.3", banished: "3.4", chest: "3.5", "combat chain": "3.6", deck: "3.7", graveyard: "3.8",
  hand: "3.9", head: "3.10", hero: "3.11", legs: "3.12", permanent: "3.13", pitch: "3.14", stack: "3.15", weapon: "3.16"};

test("each zone's own definition: public or private, in the arena or outside it, owned by a player or shared (CR 3.2.1, 3.3.1, 3.4.1, 3.5.1, 3.6.1, 3.7.1, 3.8.1, 3.9.1)", () => {
  assert.deepEqual(Object.keys(SEC).sort(), Object.keys(I.CR_ZONES).sort(), "fixture: the section list is not the zone table's");
  for(const [z, sec] of Object.entries(SEC)){
    const t = crText(sec + ".1");
    const m = t.match(/zone is a (public|private) (?:equipment )?zone (in|outside) the arena/);
    assert.ok(m, "fixture: CR " + sec + ".1 does not read as a zone definition: " + t);
    const Z = I.CR_ZONES[z];
    assert.equal(Z.pub, m[1] === "public", "the " + z + " zone's visibility is not CR " + sec + ".1's");
    assert.equal(Z.arena, m[2] === "in", "the " + z + " zone's place is not CR " + sec + ".1's");
    assert.equal(Z.owned, /owned by a player/.test(t), "the " + z + " zone's owner is not CR " + sec + ".1's");
    if(!Z.owned) assert.match(t, /does not have an owner/, "a shared zone the CR gives an owner");
  }
});

test("a private zone of a foe is hidden from the seat, a public one is not: the hand, deck and arsenal against the graveyard and banished zone (CR 3.3.1, 3.4.1, 3.7.1, 3.8.1, 3.9.1)", {skip}, () => {
  H.db();
  const g = H.state({name: "You"}, {name: "Them", hand: [card("h2", "Their Hand")], deck: [card("d2", "Their Deck")],
    arsenal: card("a2", "Their Arsenal"), grave: [card("y2", "Their Grave")], banish: [card("b2", "Their Banished")]},
    {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3b"});
  const v = V.view(g, 0).sides[1];
  const seen = {hand: v.hand.map(c => c.name), deck: v.deck.map(c => c.name), arsenal: [v.arsenal.name],
    graveyard: v.grave.map(c => c.name), banished: v.banish.map(c => c.name)};
  for(const z of Object.keys(seen))
    if(I.CR_ZONES[z].pub) assert.ok(!seen[z].includes("(hidden)"), "a foe's " + z + " (public) is hidden");
    else assert.deepEqual(seen[z], ["(hidden)"], "a foe's " + z + " (private) is shown");
});

test("each zone's term names it: \"combat chain\", \"deck\", \"graveyard\" and \"hand\" are their zones (CR 3.6.3, 3.7.3, 3.8.3, 3.9.3)", () => {
  for(const r of ["3.6.3", "3.7.3", "3.8.3", "3.9.3"]){
    const m = crText(r).match(/^The term "(.+?)" refers to the (.+?) zone\.$/);
    assert.ok(m, "fixture: CR " + r + " is not a term rule");
    assert.ok(I.CR_ZONES[m[1]], "the term \"" + m[1] + "\" names no zone in the table");
    assert.equal(I.CR_ZONES[m[1]], I.CR_ZONES[m[2]], "the term \"" + m[1] + "\" is not its zone");
  }
});

test("a put into a full arsenal fails and the card stays where it was; a put of two moves one; an empty arsenal takes it (CR 3.3.2, 3.3.2a, 3.3.3, 3.3.3a, 3.3.3b)", {skip}, () => {
  H.db();
  const full = at({hand: [card("h1", "Wants In")], arsenal: card("a1", "Already Here")});
  assert.equal(P.arsEmpty(full.sides[0]), false, "a seat with a card in its arsenal reads as empty");
  assert.equal(P.arsFree(full.sides[0]), 0, "a full arsenal has room");
  const n = PR.moveCards(full, 0, "hand", "arsenal", [full.sides[0].hand[0]]);
  assert.deepEqual(where(n, "a1"), ["sides[0].arsenal"], "the card already in the arsenal left it");
  assert.deepEqual(where(n, "h1"), ["sides[0].hand"], "the put that failed moved the card anyway");
  const empty = at({deck: [card("d1", "First Off"), card("d2", "Second Off")]});
  assert.equal(P.arsEmpty(empty.sides[0]), true, "an arsenal with no card reads as full");
  const m = PR.moveCards(empty, 0, "deck", "arsenal", empty.sides[0].deck.slice());
  assert.deepEqual(where(m, "d1"), ["sides[0].arsenal"], "the first card did not go into the empty arsenal");
  assert.deepEqual(where(m, "d2"), ["sides[0].deck"], "a second card went into a one-zone arsenal, or left the game");
  assert.deepEqual(I.check(m).filter(v => v.severity === "error"), [], "the put broke an invariant");
});

test("a card in the arsenal may be played (CR 3.3.4)", {skip}, () => {
  H.db();
  const g = Object.assign(at({arsenal: card("a1", "Arsenal Strike")}), {phase: "action", step: "layer", priority: 0});
  g.sides = g.sides.map((s, i) => i === 0 ? Object.assign({}, s, {ap: 1}) : s);
  assert.equal(H.J.legal(g, {t: "play", uid: "a1", from: "arsenal"}, 0), null, "a card in the arsenal could not be played");
  assert.ok(H.J.moves(g, 0).some(a => a.t === "play" && a.from === "arsenal" && a.uid === "a1"), "the arsenal card is no move");
});

test("an armour piece goes to the zone its subtype names, one piece to a zone (CR 3.2.2, 3.2.2a, 3.5.2, 3.5.2a)", () => {
  for(const z of ["Arms", "Chest"]) assert.equal(G.slotOf(piece("p", z)).z, z.toLowerCase(), "a " + z + " piece is not in the " + z + " zone");
  assert.notEqual(G.slotOf(piece("p", "Legs")).z, "arms", "a legs piece went to the arms zone");
  const list = B.gearSlots([piece("a1", "Arms"), piece("a2", "Arms"), piece("c1", "Chest"), piece("c2", "Chest")]);
  let sel = [];
  for(const i of [0, 2, 1, 3]) sel = B.applyPick(list, sel, i);
  assert.deepEqual(sel.slice().sort(), [1, 3], "a second piece for the arms or chest zone did not evict the first");
});

const W = loadData();
const deckOf = h => G.parseDeck(W.DECKS[h.k]);
const matchOf = () => {
  const db = C.buildMaps(require("./helpers/extract").readCards(require("./helpers/extract").cardDbPath())
    .filter(c => c && c.name).map(C.mapDbCard));
  const heroes = Object.fromEntries(W.HEROES.map(h => [h.k, h]));
  const keys = ["kayo", "dorinthea"];
  const slots = k => B.gearSlots(deckOf(heroes[k]).gear.map(e => C.resolveEntry(db, e, (heroes[k].code || "").slice(0, 3) || null)));
  const boards = keys.map(k => ({gearIdx: B.defaultPicks(slots(k)), cuts: {}}));
  return {g: B.buildMatch({heroes: keys, first: 0, seed: "K7QM", boards},
    {db, heroes, decks: Object.fromEntries(W.HEROES.map(h => [h.k, deckOf(h)]))}), boards, slots, keys};
};

test("the loadout is equipped at the start of the game, each piece to its own zone; the starting deck starts in the deck zone, its owner's cards only (CR 3.2.3, 3.5.3, 3.7.2, 3.7.5, 3.7.6)", {skip}, () => {
  const {g: m, boards, slots, keys} = matchOf();
  const g = {sides: m.builds};
  keys.forEach((k, s) => {
    const gear = g.sides[s].gear || [];
    const picked = slots(k).filter(x => boards[s].gearIdx.includes(x.i)).map(x => x.c.name).sort();
    assert.deepEqual(gear.map(c => c.name).sort(), picked, k + "'s loadout is not what was picked");
    for(const z of ["arms", "chest"]) assert.ok(gear.filter(c => G.slotOf(c).z === z).length <= 1, k + " has two pieces in the " + z + " zone");
    const listed = new Set(deckOf(W.HEROES.find(h => h.k === k)).deck.map(e => e.name));
    const cards = (g.sides[s].deck || []).concat(g.sides[s].hand || []);
    assert.ok(cards.length >= 40 && Array.isArray(g.sides[s].deck), k + "'s starting deck is not a list in the deck zone");
    assert.deepEqual(cards.filter(c => !listed.has(c.name)).map(c => c.name), [], k + "'s deck holds a card its list does not");
  });
  const u0 = new Set(g.sides[0].deck.concat(g.sides[0].hand || []).map(c => c.uid));
  assert.ok(!g.sides[1].deck.concat(g.sides[1].hand || []).some(c => u0.has(c.uid)), "a card sits in both players' decks");
});

test("a seat cannot look into its own deck: two orders of one deck look the same to it (CR 3.7.4)", {skip}, () => {
  H.db();
  const a = at({deck: [card("d1", "Top Card"), card("d2", "Under It")]});
  const b = at({deck: [card("d2", "Under It"), card("d1", "Top Card")]});
  assert.deepEqual(V.view(a, 0).sides[0].deck, V.view(b, 0).sides[0].deck, "the owner can see their deck's order");
});

test("a played card is filed in its owner's graveyard, and one played from the graveyard in its owner's banished zone (CR 3.4.2, 3.8.2)", {skip}, () => {
  H.db();
  for(const seat of [0, 1]){
    const g = Object.assign(at(), {actor: seat, turnPlayer: seat});
    const c = card("p" + seat, "Played Card");
    const a = H.fx(g, (f, s) => f.fileAttack(s, c, "hand"));
    assert.deepEqual(where(a, c.uid), ["sides[" + seat + "].grave"], "a card played from hand left for another graveyard");
    const b = H.fx(g, (f, s) => f.fileAttack(s, c, "grave"));
    assert.deepEqual(where(b, c.uid), ["sides[" + seat + "].banish"], "a card played from the graveyard left for another banished zone");
  }
});

test("the combat chain opens with an attack and is empty once closed, and it holds only cards (CR 3.6.2, 3.6.4)", {skip}, () => {
  H.db();
  const g = Object.assign(at(), {phase: "action", step: "layer", chainOpen: false});
  const open = PRI.declareAttack(g, 0);
  assert.equal(open.chainOpen, true, "an attack did not open the chain");
  const shut = PRI.breakChain(Object.assign({}, open, {chain: []}));
  assert.equal(shut.chainOpen, false, "the chain stayed open after it closed");
  const codes = s => I.check(s).map(v => v.code);
  assert.ok(codes(Object.assign({}, g, {chainCards: [{by: 0, card: card("c1", "Left Behind"), from: "hand"}]})).includes("CHAIN-CLOSED-WITH-LINKS"),
    "a card left on a closed chain is not caught");
  assert.ok(codes(Object.assign({}, open, {chainCards: [{by: 0, card: null, from: "hand"}]})).includes("CHAIN-NON-CARD"),
    "a chain entry that is not a card is not caught");
  assert.ok(!codes(Object.assign({}, open, {chainCards: [{by: 0, card: card("c1", "On The Chain"), from: "hand"}]})).includes("CHAIN-NON-CARD"),
    "a card on the chain read as not a card");
});
