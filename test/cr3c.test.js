/* ============================================================
   CHAPTER 3 OF THE CR, PART 3 (sections 10 to 16: head, hero, legs,
   permanent, pitch, stack, weapon), ASKED OF THE ENGINE (P5f3). Closes
   chapter 3.

   Each zone's own definition (invariants.js `CR_ZONES`), the head, legs
   and weapon zones (game.js `slotOf`, build.js `applyPick` and the
   loadout), the hero zone and its soul (judge.js `newMatch`), the
   permanent and pitch zones' contents (two invariant warns,
   BOARD-NON-PERMANENT and PITCH-NOT-OWNED), and the stack's order
   (judge.js: a layer goes on top, the top one resolves first). The attack
   queue the table never fills is in tools/approx.js
   (`attack-queue-never-filled`). Each test names the rules it drives; the
   engine names them at the site that does it.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const I = require("../engine/invariants.js");
const G = require("../engine/game.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const J = require("../engine/judge.js");
const PRI = require("../engine/priority.js");
const H = require("./helpers/judged.js");
const { loadData } = require("./helpers/extract");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const card = (u, n, o) => Object.assign({uid: u, name: n, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const piece = (u, tt, o) => card(u, "Probe " + tt + " " + u, Object.assign({tt, ty: tt.replace(/\(.*\)/, "").split(/\s+-?\s*/).filter(Boolean),
  power: null, def: 1}, o || {}));
const codes = g => I.check(g).map(v => v.code);

const SEC = {head: "3.10", hero: "3.11", legs: "3.12", permanent: "3.13", stack: "3.15", weapon: "3.16"};

test("the last six zones' own definitions: public, in the arena or outside it, owned or shared; \"hero\" and \"stack\" name their zones (CR 3.10.1, 3.11.1, 3.12.1, 3.13.1, 3.15.1, 3.16.1, 3.11.3, 3.15.2)", () => {
  for(const [z, sec] of Object.entries(SEC)){
    const t = crText(sec + ".1");
    const m = t.match(/zone is a (public|private) (?:equipment )?zone (in|outside) the arena/);
    assert.ok(m, "fixture: CR " + sec + ".1 does not read as a zone definition: " + t);
    const Z = I.CR_ZONES[z];
    assert.equal(Z.pub, m[1] === "public", "the " + z + " zone's visibility is not CR " + sec + ".1's");
    assert.equal(Z.arena, m[2] === "in", "the " + z + " zone's place is not CR " + sec + ".1's");
    assert.equal(Z.owned, /owned by a player/.test(t), "the " + z + " zone's owner is not CR " + sec + ".1's");
  }
  assert.match(crText("3.11.3"), /"hero" refers to the card with the type hero/);
  assert.equal(I.CR_ZONES.hero.field, "hero", "the term hero does not name the hero zone's field");
  assert.match(crText("3.15.2"), /"stack" refers to the stack zone/);
  assert.equal(I.CR_ZONES.stack.field, "stack", "the term stack does not name the stack zone's field");
});

test("a piece goes to the zone its subtype names: head, legs, a weapon, an off-hand or a quiver; a 2H weapon takes both weapon zones (CR 3.10.2a, 3.12.2a, 3.16.2a)", () => {
  assert.equal(G.slotOf(piece("h", "Generic Equipment - Head")).z, "head");
  assert.equal(G.slotOf(piece("l", "Generic Equipment - Legs")).z, "legs");
  assert.notEqual(G.slotOf(piece("h2", "Generic Equipment - Head")).z, "legs", "a head piece went to the legs zone");
  const one = G.slotOf(piece("w1", "Brute Weapon - Claw (1H)", {power: 3}));
  const two = G.slotOf(piece("w2", "Warrior Weapon - Sword (2H)", {power: 2}));
  const off = G.slotOf(piece("o", "Generic Equipment - Off-Hand"));
  const qvr = G.slotOf(piece("q", "Ranger Equipment - Quiver"));
  assert.deepEqual([one.z, one.h], ["1h", 1], "a 1H weapon does not take one weapon zone");
  assert.deepEqual([two.z, two.h], ["2h", 2], "a 2H weapon does not take two weapon zones");
  assert.deepEqual([off.z, off.h], ["off", 1], "an off-hand does not take a weapon zone");
  assert.equal(qvr.z, "qvr", "a quiver is not a weapon-zone piece");
  assert.equal(G.HANDS, 2, "a seat does not have two weapon zones");
});

test("one piece to a zone: a second head or legs piece evicts the first; a third weapon-zone piece evicts one, a 2H evicts both 1H (CR 3.10.2, 3.12.2, 3.16.2)", () => {
  const list = B.gearSlots([piece("h1", "Generic Equipment - Head"), piece("h2", "Generic Equipment - Head"),
    piece("l1", "Generic Equipment - Legs"), piece("l2", "Generic Equipment - Legs"),
    piece("w1", "Brute Weapon - Claw (1H)", {power: 3}), piece("w2", "Brute Weapon - Claw (1H)", {power: 3}),
    piece("w3", "Brute Weapon - Claw (1H)", {power: 3}), piece("w4", "Warrior Weapon - Sword (2H)", {power: 2})]);
  let sel = [];
  for(const i of [0, 2, 1, 3]) sel = B.applyPick(list, sel, i);
  assert.deepEqual(sel.slice().sort(), [1, 3], "a second piece for the head or legs zone did not evict the first");
  for(const i of [4, 5]) sel = B.applyPick(list, sel, i);
  assert.deepEqual(sel.filter(i => i >= 4).sort(), [4, 5], "two 1H weapons did not fill the two weapon zones");
  sel = B.applyPick(list, sel, 6);
  assert.equal(sel.filter(i => i >= 4).length, 2, "a third 1H weapon fit beside two");
  assert.ok(sel.includes(6), "the third 1H weapon was not equipped");
  sel = B.applyPick(list, sel, 7);
  assert.deepEqual(sel.filter(i => i >= 4), [7], "a 2H weapon did not take both weapon zones");
});

const W = loadData();
const deckOf = h => G.parseDeck(W.DECKS[h.k]);
const matchOf = keys => {
  const db = C.buildMaps(require("./helpers/extract").readCards(require("./helpers/extract").cardDbPath())
    .filter(c => c && c.name).map(C.mapDbCard));
  const heroes = Object.fromEntries(W.HEROES.map(h => [h.k, h]));
  const slots = k => B.gearSlots(deckOf(heroes[k]).gear.map(e => C.resolveEntry(db, e, (heroes[k].code || "").slice(0, 3) || null)));
  const boards = keys.map(k => ({gearIdx: B.defaultPicks(slots(k)), cuts: {}}));
  const m = B.buildMatch({heroes: keys, first: 0, seed: "C3QM", boards},
    {db, heroes, decks: Object.fromEntries(W.HEROES.map(h => [h.k, deckOf(h)]))});
  return {m, heroes};
};

test("the loadout is equipped at the start of the game: up to one head and one legs piece, the weapons within two weapon zones (CR 3.10.3, 3.12.3, 3.16.3)", {skip}, () => {
  const keys = ["dorinthea", "kayo"];
  const {m} = matchOf(keys);
  keys.forEach((k, s) => {
    const gear = m.builds[s].gear || [];
    for(const z of ["head", "legs"]) assert.ok(gear.filter(c => G.slotOf(c).z === z).length <= 1, k + " has two pieces in the " + z + " zone");
    assert.ok(G.handsUsed(gear) <= G.HANDS, k + "'s weapons overfill the two weapon zones");
    assert.ok(gear.some(c => ["1h", "2h"].includes(G.slotOf(c).z)), k + " starts the game without a weapon equipped");
    assert.ok(gear.some(c => ["head", "legs"].includes(G.slotOf(c).z)), k + " starts the game without a head or legs piece");
  });
});

test("each player starts with their hero card in their hero zone, one card, the soul beside it empty (CR 3.11.2, 3.11.4, 3.11.5)", {skip}, () => {
  const keys = ["boltyn", "kayo"];
  const {m, heroes} = matchOf(keys);
  const g = J.newMatch({builds: m.builds, first: 0, seed: "C3QM", heroKeys: keys});
  keys.forEach((k, s) => {
    const sd = g.sides[s];
    assert.equal(typeof sd.hero, "string", "the hero zone holds more or less than one card");
    assert.equal(sd.hero, m.builds[s].HZOOM.name, k + "'s hero is not its build's hero card");
    assert.match(sd.hero, new RegExp(heroes[k].n.split(",")[0]), k + "'s hero zone holds another hero");
    assert.deepEqual(sd.soul, [], k + "'s soul does not start empty");
  });
});

test("the permanent zone holds only permanents: an action card there fires BOARD-NON-PERMANENT, an aura does not (CR 3.13.2)", () => {
  const aura = card("a1", "Probe Aura", {tt: "Generic Action - Aura", ty: ["Generic", "Action", "Aura"], power: null, def: null});
  const act = card("x1", "Probe Action", {tt: "Generic Action", ty: ["Generic", "Action"], power: null});
  const ok = H.state({board: [{card: aura, kind: "aura", uid: "a1"}]}, {});
  assert.ok(!codes(ok).includes("BOARD-NON-PERMANENT"), "an aura in the permanent zone was refused");
  const bad = H.state({board: [{card: act, kind: "aura", uid: "x1"}]}, {});
  assert.ok(codes(bad).includes("BOARD-NON-PERMANENT"), "an action card in the permanent zone went unseen");
});

test("a pitch zone holds only its owner's deck-cards: a token, or a card the other seat owns, fires PITCH-NOT-OWNED (CR 3.14.2)", () => {
  const own = card("p1", "Probe Pitched");
  assert.ok(!codes(H.state({pitch: [own]}, {})).includes("PITCH-NOT-OWNED"), "its owner's card in the pitch zone was refused");
  assert.ok(codes(H.state({pitch: [{...own, token: true}]}, {})).includes("PITCH-NOT-OWNED"), "a token in the pitch zone went unseen");
  assert.ok(codes(H.state({pitch: [{...own, _owner: 1}]}, {})).includes("PITCH-NOT-OWNED"), "the foe's card in the pitch zone went unseen");
});

const drawAct = u => card(u, "Probe Draw " + u, {power: null, def: null, tt: "Generic Action", ty: ["Generic", "Action"], tx: "Draw a card."});
function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}

test("a layer goes on top as layer N+1; the top layer is the last and resolves first, and the one under it stays (CR 3.15.3, 3.15.4, 3.15.5, 3.15.6, 3.15.7, 3.15.7e)", {skip}, () => {
  H.db();
  const g = H.state({name: "You", res: 9, ap: 1, hand: [drawAct("x1")], deck: [card("d0", "Probe Top"), card("d1", "Probe Next")]},
    /* the other seat holds an instant it could answer with, so the play waits on the stack (`someoneCanRespond`) */
    {name: "Them", res: 3, hand: [card("i1", "Probe Instant i1", {power: null, def: null, tt: "Generic Instant", ty: ["Generic", "Instant"],
      tx: "Draw a card."})], deck: [card("e1", "Probe Theirs")]}, {actor: 0, turnPlayer: 0, turn: 3, seed: "cr3c"});
  let n = {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
  assert.ok(PRI.stackEmpty(n) && PRI.queueEmpty(n), "an empty stack and queue do not read as empty");
  n = step(n, {t: "play", uid: "x1", from: "hand"}, 0);
  assert.equal(n.stack.length, 1, "premise: the action waits on the stack");
  assert.ok(!PRI.stackEmpty(n), "a stack with a layer reads as empty");
  /* a second layer of the same seat's, on top (the table holds one action-speed play at a time, so it is set here) */
  const L2 = {...n.stack[0], card: drawAct("x2"), label: "Probe Draw x2 (on the stack)"};
  n = {...n, stack: [...n.stack, L2]};
  assert.equal(n.stack[n.stack.length - 1].card.uid, "x2", "fixture: the new layer is not layer N+1");
  n = step(n, {t: "pass"}, 0);
  n = step(n, {t: "pass"}, 1);
  assert.equal(n.stack.length, 1, "both passing did not resolve exactly the top layer");
  assert.equal(n.stack[0].card.uid, "x1", "the layer under the top did not become the top");
  assert.ok(n.sides[0].grave.some(c => c.uid === "x2") && !n.sides[0].grave.some(c => c.uid === "x1"),
    "the top layer was not the one that resolved");
  assert.equal(n.sides[0].hand.filter(c => /^d/.test(c.uid)).length, 1, "the top layer's draw did not happen");
});
