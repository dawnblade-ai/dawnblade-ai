/* ============================================================
   CHAPTER 8 OF THE CR, PART 4 (section 5, rules 20 to 31: shuffle,
   opt, reload, turn, charge; distribute and pay are driven in
   glisten.test.js and paytoll.test.js), ASKED OF THE ENGINE (P5g4).

   Each is asked through the real effects context and the real sheet
   (`H.runOps`, `J.openPrompt`, `J.reduce`): where the card goes, whose
   deck is touched, and the honest failure when there is nothing to act
   on. A search that finds nothing still opens its owner's (empty) sheet,
   and confirming it shuffles (CR 8.5.20). What the pool never
   asks is in tools/approx.js: `nothing-is-named` (CR 8.5.21).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = H.J;
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;

const skip = !H.hasDb() && "no cached card database";
const mk = (n, p, u) => Object.assign({}, H.card(n, p), {uid: u});
const uids = z => (z || []).map(c => c && c.uid);
const deckOf = (base, k) => Array.from({length: k}, (_, i) => mk("Snatch", 1 + (i % 3), base + i));
const R = (g, a, s) => { const o = J.reduce(g, a, s); assert.ok(!o.error, JSON.stringify(a) + ": " + o.error); return o.state; };
const SEARCH = {zone: "deck", to: "hand", filter: {name: "^Phoenix Flame$"}, reveal: true, min: 0, max: 1, shuffleAfter: true};

test("a search that finds nothing still shuffles the deck it looked through; an empty deck asks nothing (CR 8.5.20, 8.5.20a)", {skip}, () => {
  assert.match(crText("8.5.20a"), /the zone is still considered shuffled/);
  const g0 = H.state({deck: deckOf(100, 8)}, {deck: deckOf(200, 4)}, {actor: 0, turnPlayer: 0, turn: 3, seed: 7});
  let g = J.openPrompt(H.runOps(g0, [["pickPrompt", SEARCH]], "Flamecall Awakening"));
  assert.ok(g.prompt && g.prompt.tag === "pick", "the owner's sheet opens even with no match (which cards match is hidden)");
  assert.deepEqual(g.prompt.cards, [], "and offers nothing");
  const rng0 = JSON.stringify(g.rng);
  g = R(g, {t: "promptConfirm"}, 0);
  assert.notEqual(JSON.stringify(g.rng), rng0, "the deck was not shuffled — the printed \"then shuffle\" was dropped");
  assert.deepEqual([...uids(g.sides[0].deck)].sort(), uids(deckOf(100, 8)).sort(), "the same cards, in a new order");
  assert.deepEqual(uids(g.sides[1].deck), uids(deckOf(200, 4)), "the other deck untouched");
  assert.match((g.feed || []).map(f => typeof f === "string" ? f : (f && f.t) || "").join(" | "), /deck is shuffled/);
  /* the empty deck: nothing to look at, nothing to order, and nothing breaks */
  const e = J.openPrompt(H.runOps(H.state({deck: []}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["pickPrompt", SEARCH]], "Flamecall Awakening"));
  assert.ok(!e.prompt, "an empty deck: the sheet lapses");
  assert.deepEqual(e.sides[0].deck, []);
});

test("a search that FINDS its card is unchanged: the sheet opens, and declining still shuffles (CR 8.5.19, 8.5.20)", {skip}, () => {
  const deck = [...deckOf(100, 3), mk("Phoenix Flame", 1, 150)];
  let g = J.openPrompt(H.runOps(H.state({deck}, {}, {actor: 0, turnPlayer: 0, turn: 3, seed: 7}), [["pickPrompt", SEARCH]], "Flamecall Awakening"));
  assert.ok(g.prompt && g.prompt.tag === "pick", "a match opens the sheet");
  const rng0 = JSON.stringify(g.rng);
  g = R(g, {t: "promptConfirm"}, 0);
  assert.notEqual(JSON.stringify(g.rng), rng0, "declined, and shuffled");
  assert.equal(g.sides[0].deck.length, 4, "nothing taken");
});

test("shuffle INTO a deck: the cards go in, THEN the deck is shuffled, and it is the asked seat's own deck (CR 8.5.20b, 8.5.20c)", {skip}, () => {
  assert.match(crText("8.5.20b"), /put the cards into the zone then shuffle that zone/);
  assert.match(crText("8.5.20c"), /shuffles their own deck/);
  const hood = {zone: "hand", to: "deck", min: 0, maxAll: true, shuffleDraw: true};
  const hand = [mk("Snatch", 1, "h1"), mk("Snatch", 2, "h2")];
  const g0 = H.state({hand, deck: deckOf(100, 6)}, {deck: deckOf(200, 4)}, {actor: 0, turnPlayer: 0, turn: 3, seed: 3});
  let g = J.openPrompt(H.runOps(g0, [["pickPrompt", hood]], "Hope Merchant's Hood"));
  assert.ok(g.prompt && g.prompt.tag === "pick");
  const rng0 = JSON.stringify(g.rng);
  g = R(g, {t: "promptSel", i: 0}, 0);
  g = R(g, {t: "promptSel", i: 1}, 0);
  g = R(g, {t: "promptConfirm"}, 0);
  assert.notEqual(JSON.stringify(g.rng), rng0, "shuffled");
  assert.equal(g.sides[0].hand.length, 2, "two back, two drawn");
  assert.equal(g.sides[0].deck.length, 6);
  assert.deepEqual([...uids(g.sides[0].hand), ...uids(g.sides[0].deck)].sort(), [...uids(hand), ...uids(deckOf(100, 6))].sort(),
    "the two cards went INTO the deck before the shuffle, so any of the eight can come back");
  assert.deepEqual(uids(g.sides[1].deck), uids(deckOf(200, 4)), "the asked seat's own deck, never the other's");
});

test("opt N looks at the top N; a deck with fewer shows them all; an empty deck opens nothing (CR 8.5.22, 8.5.22a, 8.5.22b)", {skip}, () => {
  assert.match(crText("8.5.22b"), /the opt effect fails/);
  const full = J.openPrompt(H.runOps(H.state({deck: deckOf(100, 5)}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["opt", 3]], "Test"));
  assert.equal(full.prompt.tag, "opt");
  assert.deepEqual(uids(full.prompt.cards), [100, 101, 102], "the TOP three");
  const short = J.openPrompt(H.runOps(H.state({deck: deckOf(100, 2)}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["opt", 3]], "Test"));
  assert.deepEqual(uids(short.prompt.cards), [100, 101], "opt 3 into two cards looks at both");
  const none = H.runOps(H.state({deck: []}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["opt", 3]], "Test");
  assert.equal((none.promptQ || []).length, 0, "an empty deck: the opt fails, no sheet");
  assert.ok(!J.openPrompt(none).prompt);
});

test("reload is optional, only into an EMPTY arsenal, and the card goes face-down (CR 8.5.23, 8.5.23a)", {skip}, () => {
  assert.match(crText("8.5.23"), /if the player's arsenal is empty and they choose to do so/);
  const hand = [mk("Snatch", 1, "h1")];
  /* empty arsenal: a sheet that may be declined */
  let g = J.openPrompt(H.runOps(H.state({hand}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["reload"]], "Test"));
  assert.equal(g.prompt.tag, "pick");
  assert.equal(g.prompt.min, 0, "optional");
  const declined = R(g, {t: "promptConfirm"}, 0);
  assert.equal(declined.sides[0].arsenal, null, "declined: nothing moves");
  assert.deepEqual(uids(declined.sides[0].hand), ["h1"]);
  g = R(R(g, {t: "promptSel", i: 0}, 0), {t: "promptConfirm"}, 0);
  assert.equal(g.sides[0].arsenal && g.sides[0].arsenal.uid, "h1", "into the arsenal");
  assert.ok(!g.sides[0].arsenal._faceUp, "face-down");
  /* a full arsenal: no reload at all */
  const full = H.runOps(H.state({hand, arsenal: mk("Snatch", 2, "a1")}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["reload"]], "Test");
  assert.equal((full.promptQ || []).length, 0, "the arsenal is not empty, so there is nothing to choose");
  assert.equal(full.sides[0].arsenal.uid, "a1");
});

test("turn a face-down arsenal card face-up; one already face-up fails (CR 8.5.24, 8.5.24a)", {skip}, () => {
  assert.match(crText("8.5.24a"), /the turn effect fails/);
  const down = H.runOps(H.state({arsenal: mk("Snatch", 1, "a1")}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["arsTurn"]], "Test");
  assert.equal(down.sides[0].arsenal._faceUp, true, "now public");
  const up = H.state({arsenal: Object.assign(mk("Snatch", 1, "a1"), {_faceUp: true})}, {}, {actor: 0, turnPlayer: 0, turn: 3});
  const again = H.runOps(up, [["arsTurn"]], "Test");
  assert.equal(again.sides[0].arsenal._faceUp, true);
  assert.match((again.feed || []).map(f => typeof f === "string" ? f : (f && f.t) || "").join(" | "), /already face up/, "the turn fails, and says so");
});

test("charge moves a card from hand to soul and counts as charging; any other put into the soul does not (CR 8.5.29, 8.5.29a, 8.5.29b)", {skip}, () => {
  assert.match(crText("8.5.29b"), /is not considered charging/);
  const hand = [mk("Snatch", 2, "h1")];
  let g = J.openPrompt(H.runOps(H.state({hand}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["charge", 1]], "Test"));
  /* one card, one mandatory pick: confirmed on the spot (`promptForcedSel`) */
  if(g.prompt) g = R(R(g, {t: "promptSel", i: 0}, 0), {t: "promptConfirm"}, 0);
  assert.deepEqual(uids(g.sides[0].soul), ["h1"], "into the hero's soul");
  assert.deepEqual(uids(g.sides[0].hand), [], "out of the hand");
  assert.equal(g.sides[0].hist.charged, 1, "and the player has charged");
  /* "put a card from your hand into your soul" is no charge */
  const put = {zone: "hand", to: "soul", min: 1, max: 1, title: "Put a card into your soul"};
  let p = J.openPrompt(H.runOps(H.state({hand}, {}, {actor: 0, turnPlayer: 0, turn: 3}), [["pickPrompt", put]], "Test"));
  if(p.prompt) p = R(R(p, {t: "promptSel", i: 0}, 0), {t: "promptConfirm"}, 0);
  assert.deepEqual(uids(p.sides[0].soul), ["h1"], "the card is in the soul");
  assert.ok(!p.sides[0].hist.charged, "but nothing was charged");
});
