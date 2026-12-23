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
      const gear = rec.gear || [], gearIdx = B.namedGear(h, d, DB, gear), worn = gearIdx.map(i => d.gear[i].name);
      const b = B.boardFor(h, d, DB, {gearIdx, cuts});
      assert.deepEqual(b.cuts, cuts, k + "/" + slot + ": boardFor changed the board (over the floor or the printed copies)");
      assert.deepEqual(b.gearIdx.slice().sort(), gearIdx.slice().sort(), k + "/" + slot + ": boardFor changed what is worn");
      assert.deepEqual(gear.filter(n => !worn.includes(n)), [], k + "/" + slot + ": a piece the hero does not own or cannot wear with the rest");
      if(slot !== "field"){
        const m = slot.match(/^(\w+)\.(1st|2nd)$/);
        assert.ok(m && heroOf(m[1]) && m[1] !== k, k + "/" + slot + ": no such matchup");
        assert.ok(gear.length || rec.cut.length, k + "/" + slot + ": recommends the default board");
        for(const p of ["steady", "sharp"]) assert.ok(rec[p][1] > rec[p][0] && rec[p][2] >= rec[p][1], k + "/" + slot + ": not ahead under " + p);
      }
    }
  }
});

test("namedGear: a piece goes on over the default board and takes the slot it is printed for; an unknown name is dropped", () => {
  const h = heroOf("bravo"), d = deckOf("bravo"), name = i => d.gear[i].name, def = B.defaultBoard(h, d, DB).gearIdx;
  assert.deepEqual(B.namedGear(h, d, DB, []), def); assert.deepEqual(B.namedGear(h, d, DB, null), def); assert.deepEqual(B.namedGear(h, d, DB, ["Not A Piece"]), def);
  const on = B.namedGear(h, d, DB, ["Nullrune Gloves"]).map(name), was = def.map(name);
  assert.ok(on.includes("Nullrune Gloves") && !on.includes("Blade Beckoner Gauntlets") && was.includes("Blade Beckoner Gauntlets"), "the arms piece it replaces comes off");
  assert.equal(on.length, was.length);
  assert.deepEqual(B.namedGear(h, d, DB, [was[0]]), def, "naming a piece already worn does not take it off");
});

/* tools/boards.js keep(): what a matchup board must show before a player reads it */
test("a matchup board is kept per turn order, only ahead under both pilots and past chance", () => {
  const log = console.log; console.log = () => {}; let keep; try { ({keep} = require("../tools/boards.js")); } finally { console.log = log; }
  const o = (off, on, up, dn) => ({n: 48, off, on, up, dn}), row = (pilot, a, b, x) => ({hero: "kayo", foe: "blaze", pilot, gear: ["Nullrune Hood"], cut: [], ord: [a, b], ...x});
  const good = o(20, 40, 22, 2), flat = o(24, 24, 5, 5), lucky = o(24, 27, 6, 3), bad = o(30, 20, 2, 12);
  let r = keep([row("steady", good, flat), row("sharp", good, good)]);
  assert.deepEqual(Object.keys(r.kayo), ["blaze.1st"], "level under one pilot: that order is not kept");
  assert.deepEqual([r.kayo["blaze.1st"].steady, r.kayo["blaze.1st"].sharp], [[20, 40, 48], [20, 40, 48]]);
  assert.deepEqual(keep([row("steady", lucky, bad), row("sharp", lucky, good)]), {}, "a lead chance explains is not kept, nor one pilot's loss");
  assert.deepEqual(keep([row("steady", good, good)]), {}, "one pilot alone keeps nothing");
  r = keep([row("steady", o(5, 10, 6, 1), flat), row("steady", o(5, 10, 6, 1), flat), row("sharp", good, flat)]);
  assert.deepEqual(r.kayo["blaze.1st"].steady, [10, 20, 96], "the chunks of one run add up");
  r = keep([row("steady", good, good), row("sharp", good, good), row("steady", o(20, 46, 27, 1), flat, {gear: ["Nullrune Robe"]}), row("sharp", o(20, 46, 27, 1), flat, {gear: ["Nullrune Robe"]})]);
  assert.deepEqual([r.kayo["blaze.1st"].gear, r.kayo["blaze.2nd"].gear], [["Nullrune Robe"], ["Nullrune Hood"]], "the stronger of two boards, order by order");
});
