/* ============================================================
   M12 — RECOMMENDED BOARDS. A board in `data/boards.js` names its cuts as [name, pitch, copies]
   (engine/build.js `namedCuts`), never by entry index, so a re-pin cannot point a cut at another card.
   These drills hold the reader to the list it is given, and every generated board to being legal as written.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const B = require("../engine/build");
const G = require("../engine/game");
const { W, DB } = require("../tools/selfplay");

const deckOf = k => G.parseDeck(W.DECKS[k]);
const heroOf = k => W.HEROES.find(h => h.k === k);
const sum = c => Object.keys(c).reduce((a, i) => a + c[i], 0);

test("namedCuts: a name and pitch find the one list entry; a pitch tells two printings apart", () => {
  const d = deckOf("boltyn");
  const c = B.namedCuts(d, [["Duty Bound Blitz", 2, 2]]);
  const i = d.deck.findIndex(e => e.name === "Duty Bound Blitz" && e.p === 2);
  assert.ok(i >= 0);
  assert.deepEqual(c, {[i]: 2});
  assert.notEqual(i, d.deck.findIndex(e => e.name === "Duty Bound Blitz" && e.p === 1));
});

test("namedCuts: a name the list does not hold is dropped, never guessed", () => {
  const d = deckOf("gravy");
  assert.deepEqual(B.namedCuts(d, [["Not A Card", null, 2], "junk", null]), {});
  assert.deepEqual(B.namedCuts(d, null), {});
});

test("namedCuts through boardFor: copies capped and the 40-card floor holds", () => {
  const k = "gravy", d = deckOf(k), h = heroOf(k);
  const size = d.deck.reduce((a, e) => a + e.q, 0);
  const cut = d.deck.map(e => [e.name, e.p || null, 9]);   /* ask for everything */
  const b = B.boardFor(h, d, DB, {gearIdx: B.defaultBoard(h, d, DB).gearIdx, cuts: B.namedCuts(d, cut)});
  assert.equal(size - sum(b.cuts), B.DECK_FLOOR);
  Object.keys(b.cuts).forEach(i => assert.ok(b.cuts[i] <= d.deck[i].q));
});

test("data/boards.js: every recommended board names real cards and is legal as written", () => {
  const f = path.join(__dirname, "..", "data", "boards.js");
  if(!fs.existsSync(f)) return;
  const R = require(f);
  assert.ok(R && R.boards && typeof R.boards === "object");
  for(const k of Object.keys(R.boards)){
    const h = heroOf(k), d = deckOf(k);
    assert.ok(h && d, "a board for a hero this page does not deal: " + k);
    for(const slot of Object.keys(R.boards[k])){
      const rec = R.boards[k][slot];
      const cuts = B.namedCuts(d, rec.cut);
      assert.equal(sum(cuts), rec.cut.reduce((a, x) => a + x[2], 0), k + "/" + slot + ": a cut names a card the list does not hold");
      const b = B.boardFor(h, d, DB, {gearIdx: B.defaultBoard(h, d, DB).gearIdx, cuts});
      assert.deepEqual(b.cuts, cuts, k + "/" + slot + ": boardFor changed the board (over the floor or the printed copies)");
    }
  }
});
