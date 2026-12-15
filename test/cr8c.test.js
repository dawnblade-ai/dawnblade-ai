/* ============================================================
   CHAPTER 8 OF THE CR, PART 3 (section 5, rules 1 to 19: the effect
   keywords banish … search), ASKED OF THE ENGINE (P5g3).

   Each effect keyword is one `runOps` op (engine/effects.js), so each is
   asked here through the real effects context (`H.runOps`): the zone it
   moves a card to, the seat it lands on, and the honest failure when
   there is nothing to act on. Keywords that already had a driven drill
   now name their rule there (loselife.test.js 8.5.3d, cr1d.test.js
   8.5.7b, crank.test.js 8.5.16, glisten.test.js 8.5.16b, optorder.test.js
   8.5.15c, decksearch.test.js 8.5.19, phantasmlose.test.js 8.5.13). What
   the pool never asks is in tools/approx.js: `banish-forms-the-pool-lacks`,
   `damage-and-gain-need-life`, `draws-and-discards-never-replaced`,
   `looks-and-reveals-are-private`, `loses-comes-with-cant-gain`,
   `one-die-at-a-time`, `every-search-is-optional`,
   `put-n-from-the-top-never-printed`, `token-enter-triggers-absent`,
   `destroy-read-at-its-sites` and `modify-never-adds-a-number`.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;

const skip = !H.hasDb() && "no cached card database";
const mk = (n, p, u) => Object.assign({}, H.card(n, p), {uid: u});
const uids = z => (z || []).map(c => c && c.uid);

test("banish moves the card to its OWNER's banished zone; a banish rider counts only what that banish took, never a card already there (CR 8.5.1, 8.5.1a)", {skip}, () => {
  assert.match(crText("8.5.1"), /moves the object to its owner's banished zone/);
  const g = H.state({}, {hand: [mk("Snatch", 1, "h1")]}, {turn: 3});
  const n = H.runOps(g, [["foeBanish", 1]], "Test");
  assert.deepEqual(uids(n.sides[1].hand), [], "the card left its owner's hand");
  assert.deepEqual(uids(n.sides[1].banish), ["h1"], "into its OWNER's banished zone");
  assert.deepEqual(uids(n.sides[0].banish || []), [], "not the banisher's");
  /* 8.5.1a: the red card already in the zone was put there earlier; the rider pays only for a card THIS banish took */
  const rider = {pitch: 1, word: "red", ops: [["life", 2]]};
  const base = {banish: [mk("Snatch", 1, "b0")], hp: 20};
  const blue = H.runOps(H.state({...base, deck: [mk("Snatch", 3, "t1")]}, {}, {turn: 3}), [["banTop", 1, rider]], "Test");
  assert.deepEqual(uids(blue.sides[0].banish), ["t1", "b0"]);
  assert.equal(blue.sides[0].hp, 20, "a red card already banished paid out for a blue one banished now");
  const red = H.runOps(H.state({...base, deck: [mk("Snatch", 1, "t1")]}, {}, {turn: 3}), [["banTop", 1, rider]], "Test");
  assert.equal(red.sides[0].hp, 22, "the red card this banish took pays out");
});

test("create puts the token into the arena as it is made, under the seat the clause names (CR 8.5.2, 8.5.2a, 8.5.2c)", {skip}, () => {
  assert.match(crText("8.5.2c"), /enters the arena under the control of the player instructed to create it/);
  const mine = H.runOps(H.state({}, {}, {turn: 3}), [["token", "Might"]], "Test");
  const b = (mine.sides[0].board || []).find(x => x && x.card && x.card.name === "Might");
  assert.ok(b && b.kind === "token", "Might is on the creator's board as a token");
  assert.equal((mine.sides[1].board || []).length, 0);
  assert.match(b.card.tx || b.card.functional_text_plain || "", /destroy this/i, "with the token's own printed properties (8.5.2a)");
  const theirs = H.runOps(H.state({}, {}, {turn: 3}), [["token", "Might", null, "foe"]], "Test");
  assert.equal((theirs.sides[0].board || []).length, 0);
  assert.ok((theirs.sides[1].board || []).some(x => x && x.card && x.card.name === "Might"), "a token made in the opponent's zone enters THAT zone");
  const none = H.runOps(H.state({}, {}, {turn: 3}), [["token", "No Such Token Anywhere"]], "Test");
  assert.equal((none.sides[0].board || []).length, 0, "an unknown token is not created out of nothing");
});

test("deal: damage takes life and is credited to the source's controller; a prevention of ARCANE damage leaves physical damage alone, and a physical hit is no arcane event (CR 8.5.3, 8.5.3a, 8.5.3b, 8.5.3e, 8.5.3f)", {skip}, () => {
  assert.match(crText("8.5.3f"), /cannot modify or prevent another type of damage/);
  const g = H.state({hp: 20}, {hp: 20, arcShield: 3}, {turn: 3});
  const phys = H.runOps(g, [["dmg", 2]], "Test");
  assert.equal(phys.sides[1].hp, 18, "an arcane shield prevented physical damage (8.5.3f)");
  assert.equal(phys.sides[1].arcShield, 3, "and spent itself on it");
  assert.equal(phys.sides[0].hist.dmg, 1, "the damage is the dealer's (8.5.3a)");
  assert.equal(phys.sides[0].hist.arc || 0, 0, "a physical hit counted as arcane damage dealt (8.5.3e)");
  const arc = H.runOps(g, [["arcane", 2]], "Test");
  assert.equal(arc.sides[1].hp, 20, "the shield is for arcane (8.5.3b)");
  const open = H.runOps(H.state({hp: 20}, {hp: 20}, {turn: 3}), [["arcane", 2]], "Test");
  assert.equal(open.sides[1].hp, 18);
  assert.ok((open.sides[0].hist.arc || 0) >= 1, "arcane damage dealt is counted as arcane");
});

test("discard puts a hand card into its owner's graveyard, stamped a discard; with an empty hand it fails; a card DESTROYED off a deck goes to its owner's graveyard and is no discard (CR 8.5.4, 8.5.5, 8.5.5a, 8.5.5b)", {skip}, () => {
  assert.match(crText("8.5.5b"), /no cards in their hand, the discard effect fails/);
  const n = H.runOps(H.state({}, {hand: [mk("Snatch", 1, "h1")]}, {turn: 3}), [["foeDiscard", 1]], "Test");
  assert.deepEqual(uids(n.sides[1].hand), []);
  const gy = n.sides[1].grave.find(c => c.uid === "h1");
  assert.ok(gy && gy._disc === true && gy._gy === 3, "the graveyard copy is turn-stamped AS A DISCARD");
  const empty = H.runOps(H.state({}, {hand: [], grave: []}, {turn: 3}), [["foeDiscard", 1]], "Test");
  assert.deepEqual(empty.sides[1].grave, [], "a discard from an empty hand put something in the graveyard");
  /* 8.5.5a: a card destroyed off the top of a deck reaches the same graveyard, and it is NOT a discard */
  const mill = H.runOps(H.state({}, {deck: [mk("Snatch", 1, "d1")], grave: []}, {turn: 3}), [["foeDeckDestroy", 1]], "Test");
  const milled = mill.sides[1].grave.find(c => c.uid === "d1");
  assert.ok(milled && milled._gy === 3, "the destroyed card is filed, turn-stamped");
  assert.ok(!milled._disc, "a card destroyed into the graveyard counted as discarded");
});

test("draw moves the top card to the hand; drawing past an empty deck fails and loses nothing (CR 8.5.6, 8.5.6b)", {skip}, () => {
  assert.match(crText("8.5.6b"), /no cards in their deck, the draw effect fails/);
  const g = H.state({deck: [mk("Snatch", 1, "d1"), mk("Snatch", 2, "d2")], hp: 20}, {}, {turn: 3});
  const one = H.runOps(g, [["draw", 1]], "Test");
  assert.deepEqual(uids(one.sides[0].hand), ["d1"], "the TOP card");
  assert.deepEqual(uids(one.sides[0].deck), ["d2"]);
  const three = H.runOps(g, [["draw", 3]], "Test");
  assert.deepEqual(uids(three.sides[0].hand), ["d1", "d2"], "two cards, not three");
  const past = H.runOps(three, [["draw", 1]], "Test");
  assert.deepEqual(uids(past.sides[0].hand), ["d1", "d2"], "an empty deck drew something");
  assert.equal(past.sides[0].hp, 20);
  assert.ok(!H.J.winCheck(past).over, "an empty deck lost the game");
});

test("gain: life gained raises the hero's total; an action point off its player's turn is no gain (CR 8.5.7, 8.5.7b)", {skip}, () => {
  const g = H.runOps(H.state({hp: 20}, {}, {turn: 3}), [["life", 3]], "Test");
  assert.equal(g.sides[0].hp, 23);
  const off = H.runOps(H.state({ap: 0}, {}, {turn: 3, actor: 0, turnPlayer: 1}), [["ap", 1]], "Test");
  assert.equal(off.sides[0].ap, 0, "a non-turn player gained an action point");
});

test("gets: Knucklehead's roll SETS base intellect, and a granted keyword joins the ones already there (CR 8.5.8, 8.5.8b, 8.5.9, 8.5.9a)", {skip}, () => {
  assert.match(crText("8.5.8b"), /base numerical property/);
  const g = H.state({int: 4}, {}, {turn: 3, seed: 7});
  const n = H.runOps(g, [["roll", 6], ["intRoll"]], "Knucklehead");
  assert.equal(n.sides[0].int, n.lastRoll, "base intellect is the number rolled");
  assert.equal(n.sides[0].intWas, 4, "and the printed base is kept to come back");
  const k = H.runOps(H.state({}, {}, {turn: 3}), [["gainKw", "go again"], ["gainKw", "dominate"]], "Test");
  assert.deepEqual(k._kwGrant, ["go again", "dominate"], "a second grant replaced the first");
});

test("look: the looker alone learns the top card, which stays private and in place (CR 8.5.11, 8.5.11a, 8.5.11b)", {skip}, () => {
  assert.match(crText("8.5.11b"), /does not become a public object and it is not put into another zone/);
  const g = H.state({deck: [mk("Snatch", 1, "x1"), mk("Snatch", 2, "x2")]}, {}, {turn: 3, actor: 0});
  const n = H.runOps(g, [["reveal", null, "look"]], "Test");
  assert.equal(n.revealed.uid, "x1");
  assert.equal(n.revealed._to, 0, "shown to the seat that looked, and nobody else");
  assert.deepEqual(uids(n.sides[0].deck), ["x1", "x2"], "the look moved a card");
  assert.ok(!n.sides[0].deck[0]._kt, "a look made the card a KNOWN top (public)");
  const empty = H.runOps(H.state({deck: []}, {}, {turn: 3}), [["reveal", null, "look"]], "Test");
  assert.ok(!empty.revealed, "a look at an empty deck showed something");
});

test("reveal: the top card is shown to both seats and stays where it is (CR 8.5.17, 8.5.17b, 8.5.17c)", {skip}, () => {
  assert.match(crText("8.5.17c"), /does not change its position in the deck/);
  const g = H.state({deck: [mk("Snatch", 1, "x1"), mk("Snatch", 2, "x2")]}, {}, {turn: 3, actor: 0});
  const n = H.runOps(g, [["reveal", null]], "Test");
  assert.equal(n.revealed.uid, "x1");
  assert.equal(n.revealed._to, undefined, "a reveal is to every seat");
  assert.deepEqual(uids(n.sides[0].deck), ["x1", "x2"], "the reveal moved a card");
  assert.ok(n.sides[0].deck[0]._kt, "both seats know the top card now");
});

test("put: a card put on top of an empty deck is its whole deck, and goes on top (CR 8.5.15, 8.5.15a)", {skip}, () => {
  assert.match(crText("8.5.15a"), /considered to be put on top of the deck/);
  const n = H.runOps(H.state({}, {hand: [mk("Snatch", 1, "h1")], deck: []}, {turn: 3}), [["foeHandToDeck", 1]], "Test");
  assert.deepEqual(uids(n.sides[1].deck), ["h1"]);
  const two = H.runOps(H.state({}, {hand: [mk("Snatch", 1, "h1")], deck: [mk("Snatch", 2, "d1")]}, {turn: 3}), [["foeHandToDeck", 1]], "Test");
  assert.deepEqual(uids(two.sides[1].deck), ["h1", "d1"], "ON TOP, not under");
});

test("put a counter: the one thing that can take it takes it, and nothing takes it when nothing can (CR 8.5.14)", {skip}, () => {
  const blade = mk("Dawnblade", 0, "w1");
  const g = H.state({gear: [blade], counters: {}}, {}, {turn: 3});
  const n = H.runOps(g, [["ctrPut", {kind: "pow", n: 1, label: "+1{p}", filter: {tt: "weapon"}}]], "Test");
  const none = H.runOps(H.state({gear: [], counters: {}}, {}, {turn: 3}), [["ctrPut", {kind: "pow", n: 1, label: "+1{p}", filter: {tt: "weapon"}}]], "Test");
  assert.deepEqual(none.sides[0].counters, {}, "a counter appeared with nothing to hold it");
  assert.deepEqual(n.sides[0].counters, {w1: {pow: 1}}, "the one weapon took the counter, with no sheet");
});

test("roll: a six-sided die comes up every face from one to six, and the same seed rolls the same face (CR 8.5.18, 8.5.18b)", {skip}, () => {
  assert.match(crText("8.5.18b"), /uniquely distinguishable faces/);
  const faces = new Set();
  for(let s = 1; s < 80; s++){
    const n = H.runOps(H.state({}, {}, {turn: 3, seed: s}), [["roll", 6]], "Knucklehead");
    assert.ok(Number.isInteger(n.lastRoll) && n.lastRoll >= 1 && n.lastRoll <= 6, "rolled " + n.lastRoll);
    faces.add(n.lastRoll);
    assert.equal(H.runOps(H.state({}, {}, {turn: 3, seed: s}), [["roll", 6]], "Knucklehead").lastRoll, n.lastRoll, "a replay rolled another face");
  }
  assert.deepEqual([...faces].sort(), [1, 2, 3, 4, 5, 6]);
});

test("search: a deck with no matching card offers a sheet with nothing on it, so the search may fail; an empty deck opens no sheet and shuffles nothing (CR 8.5.19a, 8.5.19d)", {skip}, () => {
  assert.match(crText("8.5.19d"), /If the zone is empty, the search effect fails/);
  const P = require("../engine/parser.js");
  const open = names => {
    P.fxReset();
    const flame = mk("Flamecall Awakening", 1, 900);
    const deck = names.map((nm, i) => mk(nm, 1, 910 + i));
    const g = H.state({hand: [flame], deck, res: 9, hist: {red: 1, blue: 0, non: 0, atkNames: [], playTy: []}}, {},
      {turn: 3, actor: 0, seed: "cr8c"});
    return H.J.openPrompt(H.execute(g, flame, "hand", 0, {attacking: true, isAtk: true, target: "hero"}));
  };
  const miss = open(["Brothers in Arms", "Brothers in Arms"]);
  assert.equal(miss.prompt && miss.prompt.tag, "pick");
  assert.deepEqual(miss.prompt.cards, [], "no Phoenix Flame in the deck, so nothing to take");
  assert.equal(miss.prompt.min, 0, "and the player may come back with nothing (8.5.19a)");
  const none = open([]);
  assert.ok(!none.prompt, "an empty deck opened a search sheet");
  assert.equal(none.sides[0].deck.length, 0);
  assert.equal(none.rng.n, 0, "a failed search shuffled");
  P.fxReset();
});
