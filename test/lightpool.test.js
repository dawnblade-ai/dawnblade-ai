/* THE LIGHT POOL (v9.80). A phone downloads min/data/pool.js, not data/pool.js: the same records without what the page never asks for, a
   printing written as the name of its picture (tools/strip.js `pool`). Every drill reads the whole file. So this one holds the two together:
   both map to the same cards, field for field, and the whole file itself keeps every printing the game can show (tools/pin-pool.js `slimPool`).
   SABOTAGE: drop "health" from strip.js's READ -> red; `keptPrintings` without its SA_SETS line -> red. */
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../engine/cards.js"), G = require("../engine/game.js"), B = require("../engine/build.js"), S = require("../tools/strip.js"), PIN = require("../tools/pin-pool.js");
const { loadData, readPool } = require("./helpers/extract.js");
const WHOLE = readPool(), LIGHT = require("../min/data/pool.js"), W = loadData();
const PIC = "https://pics.example/large/";

test("the page's copy of the pool maps to the very cards the pinned pool does", () => {
  assert.equal(LIGHT.length, WHOLE.length); assert.ok(LIGHT.length > 800);
  WHOLE.forEach((r, i) => assert.deepEqual(C.mapDbCard(LIGHT[i]), C.mapDbCard(r), r.name + " " + r.pitch));
});
test("and it is worth having: under a half of the pinned file", () => {
  const size = f => require("fs").statSync(require("path").join(__dirname, "..", f)).size;
  assert.ok(size("min/data/pool.js") < size("data/pool.js") / 2);
});
test("a field the page does not read is left out, a printed 0 is kept, and an odd picture is written out whole", () => {
  const rec = (n, o) => ({name: n, pitch: "1", cost: "0", power: "", types: ["Action"], played_horizontally: false, card_keywords: [], silver_age_banned: false, functional_text: "a", ...o});
  const p = (id, file, set) => ({id, image_url: /^https/.test(file) ? file : PIC + file + ".webp", set_id: set || id.slice(0, 3)});
  const recs = [rec("One", {printings: [p("AAA001", "AAA001"), p("AAA001", "AAA001-MV"), p("AAA001", "U-AAA001")]}), rec("Two", {printings: [p("BBB002", "https://else.example/BBB002.png"), p("BBB003", "BBB003", "XXX"), {id: "CCC004", set_id: "CCC"}]})];
  const text = S.pool("head\n[\n" + recs.map(r => JSON.stringify(r)).join(",\n") + "\n]);\n"), m = {exports: {}};
  new Function("module", text)(m);
  assert.deepEqual(m.exports.map(c => c.printings), recs.map(r => r.printings.filter(x => x.image_url)));
  assert.equal(m.exports[0].cost, "0"); assert.ok(!("power" in m.exports[0]) && !("silver_age_banned" in m.exports[0]) && !("card_keywords" in m.exports[0]));
  assert.match(text, /"printings":"AAA001 AAA001-MV AAA001\|https/);
  assert.equal(text.split("\n").length, 1 + recs.length + 2, "one record a line");
});
test("the pinned pool keeps every picture a list, a Silver Age set or a card's other face asks for", () => {
  const db = C.poolDb(WHOLE), at = (r, set) => (C.mapDbCard(r).prs || {})[set];
  const named = PIN.namedCodes(W); assert.ok(named.size > 100);
  for(const k of Object.keys(W.DECKS)){ const d = G.parseDeck(W.DECKS[k]), set = (W.HEROES.find(h => h.k === k).code || "").slice(0, 3);
    for(const e of [...d.gear, ...d.deck]){ const c = C.resolveEntry(db, e, set); assert.ok(c.resolved && c.img, k + ": " + e.name + " has no picture"); } }
  /* what `slimPool` would take away must be nothing: the file is as slim as the tool makes it, and asking twice changes nothing */
  assert.deepEqual(PIN.slimPool(WHOLE, W), WHOLE);
  /* and what it takes from upstream's list is only what nobody asks for */
  const pr = (id, set, f) => ({id, set_id: set || id.slice(0, 3), image_url: PIC + (f || id) + ".webp"});
  const up = [{name: "A", types: ["Action"], printings: [pr("OLD001"), pr("OLD002"), pr("WTR009"), pr("SEN001"), pr("SEN001", "SEN", "SEN001-MV"), pr("SEN007")]}, {name: "B", types: ["Action"], printings: [pr("NEW001"), pr("NEW002", "NEW", "NEW002_BACK"), pr("NEW003")]}, {name: "C", types: ["Action"], printings: [pr("NEW002")]}];
  const [a, b, c] = PIN.slimPool(up, {HEROES: [{code: "OLD002"}], DECKS: {}});
  assert.deepEqual(a.printings.map(p => p.image_url.slice(PIC.length, -5)), ["OLD001", "OLD002", "SEN001", "SEN001-MV"]);
  assert.deepEqual(b.printings.map(p => p.id), ["NEW001", "NEW002"]); assert.deepEqual(c.printings.map(p => p.id), ["NEW002"]);
  assert.equal(at(a, "SEN"), PIC + "SEN001.webp"); assert.equal(at(up[0], "SEN"), at(a, "SEN"));
  const hero = db.byName["viserai between worlds"] || [], faces = B.facesOf(db, hero[0]);
  assert.equal(faces.length, 1, "a double-faced hero still finds the other face by its print code");
});
test("one card database for everybody who asks with the same pool", () => {
  assert.equal(C.poolDb(LIGHT), C.poolDb(LIGHT));
  assert.notEqual(C.poolDb([]), C.poolDb(LIGHT));
  assert.throws(() => C.poolDb(undefined), /pool did not load/);
});
