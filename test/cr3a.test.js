/* ============================================================
   CHAPTER 3 OF THE CR, PART 1 (section 0, zones in general), ASKED OF THE ENGINE (P5f).

   The fifteen zones and where each lives in the state (invariants.js
   `CR_ZONES`), the arena, an exposed zone, public and private, a move,
   clearing, and a zone named with no owner. Each test drives the reader
   the table asks and names the rules it drives; the engine names them at
   the site that does it. What the pool never asks is in tools/approx.js
   (`zone-visibility-read-from-the-zone`, `weapon-zones-are-hands`,
   `sub-cards-the-pool-never-makes`), and one deviation the user ruled on
   (`topsy-turvy-flips-every-deck`: both decks flip, RULING user 2026-12-14).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const I = require("../engine/invariants.js");
const P = require("../engine/parser.js");
const G = require("../engine/game.js");
const S = require("../engine/sides.js");
const V = require("../engine/view.js");
const PR = require("../engine/prompts.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const words = s => s.replace(/\.$/, "").replace(/;.*$/, "").split(/, (?:and )?| and /).map(w => w.trim());
const card = (u, n, o) => Object.assign({uid: u, name: n, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const piece = (u, slot, o) => card(u, "Probe " + slot, Object.assign({tt: "Generic Equipment - " + slot,
  ty: ["Generic", "Equipment", slot], power: null, def: 1}, o || {}));
const token = (u, n) => card(u, n, {tt: "Generic Token - Aura", ty: ["Generic", "Token", "Aura"], power: null});
const where = (g, uid) => I.census(g.sides[0], 0).concat(I.census(g.sides[1], 1)).filter(e => String(e.uid) === String(uid));

test("the fifteen zones: each player's own, the shared three, and the arena, each at its place in the state (CR 3.0.1, 3.0.2, 3.0.5, 3.0.5b, 3.1.2a)", () => {
  const Z = I.CR_ZONES, names = Object.keys(Z).sort();
  const fifteen = words(crText("3.0.1").split(": ")[1]);
  assert.equal(fifteen.length, 15, "fixture: CR 3.0.1 lists fifteen zones");
  assert.deepEqual(names, fifteen.sort(), "the zone table is not CR 3.0.1's list");
  const own = words(crText("3.0.2").match(/has their own (.+?) zones;/)[1]).concat(["weapon"]);
  assert.deepEqual(names.filter(z => Z[z].owned).sort(), own.sort(), "a zone owned per player is not CR 3.0.2's");
  assert.deepEqual(names.filter(z => !Z[z].owned).sort(), ["combat chain", "permanent", "stack"], "the shared zones moved");
  const arena = words(crText("3.0.5").match(/all the (.+?) zones\./)[1]);
  assert.deepEqual(names.filter(z => Z[z].arena).sort(), arena.sort(), "the arena is not CR 3.0.5's list");
  const out = words(crText("3.0.5b").match(/^The (.+?) zones are not/)[1]);
  assert.deepEqual(names.filter(z => !Z[z].arena).sort(), out.sort(), "a zone outside the arena is not CR 3.0.5b's");
  const side = S.makeSide({});
  for(const z of names) if(Z[z].field !== "chainCards" && Z[z].field !== "stack")
    assert.ok(Z[z].field in side, "a seat carries no " + Z[z].field + " for the " + z + " zone");
  const arenaFields = new Set(names.filter(z => Z[z].arena).map(z => Z[z].field));
  assert.ok(P.ARENA_ZONES.length && P.ARENA_ZONES.every(f => arenaFields.has(f)), "a move destination read as the arena is not an arena zone");
  for(const z of names.filter(z => !Z[z].arena)) assert.ok(!P.ARENA_ZONES.includes(Z[z].field), z + " is read as the arena");
  for(const f of I.LIST_ZONES.filter(f => f !== "soul"))
    assert.ok(names.some(z => Z[z].field === f), "the census walks " + f + ", which no CR zone names");
});

test("an armour zone with no live piece is exposed, and an empty zone is still a zone (CR 3.0.1a)", () => {
  const sd = {gear: [piece("g1", "Head"), piece("g2", "Chest", {destroyed: true})]};
  assert.deepEqual(G.exposedZones(sd).sort(), ["arms", "chest", "legs"], "the exposed zones are wrong");
  assert.equal(G.hasExposedZone({gear: ["Head", "Chest", "Arms", "Legs"].map((z, i) => piece("q" + i, z))}), false,
    "a full set of armour left a zone exposed");
  assert.deepEqual(G.exposedZones({gear: []}).sort(), ["arms", "chest", "head", "legs"], "an empty zone ceased to exist");
});

test("a seat sees its own hand and arsenal, knows its deck's cards but not their order, and sees none of a foe's private cards (CR 3.0.3, 3.0.3a)", {skip}, () => {
  H.db();
  const g = H.state({name: "You", hand: [card("h1", "Mine")], deck: [card("d1", "Zed On Top"), card("d2", "Alpha Below")], arsenal: card("a1", "My Arsenal")},
                    {name: "Them", hand: [card("h2", "Theirs")], deck: [card("d3", "Their Top")]}, {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3a"});
  const v = V.view(g, 0);
  assert.deepEqual(v.sides[0].hand.map(c => c.name), ["Mine"], "the owner cannot look at their own hand");
  assert.equal(v.sides[0].arsenal.name, "My Arsenal", "the owner cannot look at their own arsenal");
  assert.deepEqual(v.sides[0].deck.map(c => c.name), ["Alpha Below", "Zed On Top"], "the owner's deck shows its order (or not its cards)");
  assert.deepEqual(v.sides[1].hand.map(c => c.name), ["(hidden)"], "a foe's hand is public");
  assert.deepEqual(v.sides[1].deck.map(c => c.name), ["(hidden)"], "a foe's deck is public");
});

test("a move is one step: the card is in exactly one zone after it, no move when origin is destination, and \"the arena\" is the permanent zone (CR 3.0.5a, 3.0.7, 3.0.7b, 3.1.2)", {skip}, () => {
  H.db();
  const g = H.state({name: "You", hand: [card("h1", "Mover"), card("h2", "Stayer")], grave: [card("y1", "Old One"), card("y2", "Older One")]},
                    {name: "Them"}, {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3a"});
  const a = PR.moveCards(g, 0, "hand", "grave", [g.sides[0].hand[0]]);
  assert.deepEqual(where(a, "h1").map(e => e.zone), ["sides[0].grave"], "the moved card is not in exactly its destination");
  assert.equal(PR.moveCards(g, 0, "grave", "grave", [g.sides[0].grave[1]]), g, "a move from the graveyard into the graveyard moved");
  const b = PR.moveCards(g, 0, "hand", "arena", [g.sides[0].hand[1]]);
  const e = b.sides[0].board.find(x => x.uid === "h2");
  assert.ok(e && e.card.name === "Stayer" && !e.spent, "a card put into the arena is not a permanent on the board");
  assert.deepEqual(where(b, "h2").map(x => x.zone), ["sides[0].board"]);
});

test("clearing: a token bound for a zone that cannot hold it ceases to exist (a hand holds only deck-cards), in the arena it stays; a destroyed card goes to its OWNER's graveyard (CR 3.0.11, 3.0.12, 3.0.12a, 3.9.2)", {skip}, () => {
  H.db();
  const t = token("t1", "Probe Token"), c = card("h1", "Real Card");
  assert.equal(P.ceasesToExist(t, "hand"), true, "a token survives the move to a hand");
  assert.equal(P.ceasesToExist(t, "grave"), true, "a cleared token is filed");
  assert.equal(P.ceasesToExist(t, "board"), false, "a token put into the arena ceased to exist");
  assert.equal(P.ceasesToExist(c, "grave"), false, "a cleared card ceased to exist");
  const g = H.state({name: "You", board: [{card: t, kind: "aura", spent: false, uid: "t1"}]}, {name: "Them"}, {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3a"});
  const a = PR.moveCards(g, 0, "board", "hand", [t]);
  assert.deepEqual(where(a, "t1"), [], "a token moved to a hand is still somewhere");
  const theirs = card("s1", "Borrowed Aura", {tt: "Generic Action - Aura", ty: ["Generic", "Action", "Aura"], power: null});
  const g2 = H.state({name: "You", board: [{card: theirs, kind: "aura", spent: false, uid: "s1", owner: 1}]}, {name: "Them"},
                     {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3a"});
  const n = H.fx(g2, (f, s) => f.spectraStrike(s, 0, "s1", "Probe"));
  assert.deepEqual(where(n, "s1").map(x => x.zone), ["sides[1].grave"], "a destroyed card was not filed in its owner's graveyard");
});

test("a zone named with no owner is the controller's: \"a banished zone\" reads as \"your banished zone\" (CR 3.0.13)", () => {
  const ssn = "Activate this only if you've played a card from a banished zone this turn.";
  const probe = tx => P.fxParse(card("n" + tx.length, "Probe Nebula " + tx.length, {tt: "Generic Action", ty: ["Generic", "Action"], tx})).activateIf;
  const a = probe(ssn), b = probe(ssn.replace("a banished", "your banished"));
  assert.ok(a && a.kind === "banPlayed", "\"a banished zone\" is not read");
  assert.equal(a.kind, b.kind, "\"a banished zone\" and \"your banished zone\" read apart");
});
