/* ============================================================
   ui-ability.test.js — THE ABILITY FACE (ui/card.js; user, 2026-11-30: "make a placeholder card for hero abilities -
   right now they show blank").

   An activated ability is no printed card: the engine builds the hero's (build.js HPOW) with no art at all, so the paying
   centre, the stack and the announcer drew an empty slate. The card object now draws every ability with a face of its own.
   What is held, for EVERY hero the precons print, built as the board builds it (`buildMatch` on `defaultBoard`):
     1. each hero's ability and each equipment ability IS an ability to the card object, with the right kicker and the
        source's own name as its title, and the engine's own text (never re-derived);
     2. NOTHING printed is: no deck card, no equipment piece, no hero card takes the ability face (it would hide real art);
     3. the hero's art reaches the ability by the name the table registers, and the DOM twin (the announcer's) draws it;
     4. every surface that draws a card by its `img` asks the card object first (static: the four call sites).
   Sabotaged once each (2026-11-30): an `isAbility` that also matched "Equipment" types (test 2 fails), a title that kept
   " — hero power" (tests 1 and 3 fail), the announcer's branch removed (test 4 fails).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");
const K = require("../ui/card.js");

const ROOT = path.join(__dirname, "..");
const CACHE = require("./helpers/extract").cardDbPath();
const skip = !fs.existsSync(CACHE) && "no cached card database";
const DATA = skip ? null : require("./helpers/extract.js").loadData();
let _db = null;
const DB = () => _db || (_db = C.buildMaps(require("./helpers/extract").readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)));

function builds(k){
  const heroes = Object.fromEntries(DATA.HEROES.map(h => [h.k, h]));
  const decks = Object.fromEntries(DATA.HEROES.map(h => [h.k, G.parseDeck(DATA.DECKS[h.k])]));
  const m = B.buildMatch({heroes: [k, k], boards: [B.defaultBoard(heroes[k], decks[k], DB()), B.defaultBoard(heroes[k], decks[k], DB())], first: 0, seed: "ab-" + k},
    {db: DB(), heroes, decks});
  return m.builds[0];
}

test("every hero's ability and every equipment ability takes the ability face, with its source's name and the engine's text", {skip}, () => {
  let heroN = 0, gearN = 0;
  for(const h of DATA.HEROES){
    const b = builds(h.k);
    if(b.HPOW){
      heroN++;
      assert.ok(K.isAbility(b.HPOW), h.k + ": the hero's ability is not an ability to the card object");
      const a = K.abilityOf(b.HPOW);
      assert.strictEqual(a.hero, true, h.k);
      assert.strictEqual(a.kicker, "Hero", h.k);
      assert.ok(a.title && !/—/.test(a.title) && b.HPOW.name.indexOf(a.title) === 0, h.k + ": title " + a.title);
      assert.strictEqual(a.text, String(b.HPOW.tx || "").replace(/\s*\n+\s*/g, " ").trim(), h.k + ": the text is the engine's");
    }
    (b.gear || []).forEach(g => { if(!g || !g.powCard) return; gearN++;
      assert.ok(K.isAbility(g.powCard), h.k + ": " + g.name + "'s ability");
      const a = K.abilityOf(g.powCard);
      assert.strictEqual(a.hero, false, g.name); assert.strictEqual(a.title, g.name, g.name);
      assert.strictEqual(a.art, g.powCard.img || g.powCard.dbImg || null, g.name + ": the equipment's own art"); });
  }
  assert.ok(heroN >= 5, "heroes with an ability: " + heroN);
  assert.ok(gearN >= 5, "equipment abilities: " + gearN);
});

test("nothing printed takes the ability face: deck cards, equipment pieces, hero cards", {skip}, () => {
  for(const h of DATA.HEROES){
    const b = builds(h.k), seen = [];
    (b.deck || []).forEach(c => seen.push(c));
    (b.gear || []).forEach(c => seen.push(c));
    assert.ok(seen.length > 20, h.k + ": read the build (" + seen.length + ")");
    seen.forEach(c => assert.ok(!K.isAbility(c), h.k + ": " + c.name + " (" + c.tt + ") took the ability face"));
  }
  assert.ok(!K.isAbility(null) && !K.isAbility({hidden: true, tt: "Hero Ability"}), "a face-down card is a back");
});

test("the hero's art reaches its ability by name; the DOM twin draws art, kicker, title and text", () => {
  const ab = {name: "Testhero — hero power", tt: "Hero Ability", tx: "Draw a card.\nThis costs {r} less.", img: null, uid: "hpow"};
  assert.strictEqual(K.abilityOf(ab).art, null, "no art before the table registers one");
  K.setAbilityArt(ab.name, "https://example.invalid/hero.webp");
  assert.strictEqual(K.abilityOf(ab).art, "https://example.invalid/hero.webp");
  assert.strictEqual(K.abilityOf(ab).text, "Draw a card. This costs {r} less.");
  /* a tiny DOM: enough for abilityDom */
  const mk = tag => ({tag, className: "", children: [], textContent: "", style: {}, classList: {add(){}},
    appendChild(c){ this.children.push(c); return c; }, set innerHTML(v){ this._html = v; }});
  const doc = {createElement: mk, createTextNode: t => ({tag: "#text", textContent: t})};
  const box = K.abilityDom(doc, ab), all = [];
  (function walk(n){ all.push(n); (n.children || []).forEach(walk); })(box);
  assert.ok(/\bab\b/.test(box.className) && /\babh\b/.test(box.className), box.className);
  assert.ok(all.some(n => n.tag === "img" && n.src === "https://example.invalid/hero.webp"), "the art");
  assert.ok(all.some(n => n.className === "ab-t" && n.textContent === "Testhero"), "the title");
  assert.ok(all.some(n => n.className === "ab-x" && /Draw a card/.test(n.textContent) && !/\{r\}/.test(n.textContent)), "the text, glyphs drawn");
  assert.ok(all.some(n => n.className === "ab-sun"), "the sunburst stands under the art for a failed load");
});

test("every surface that draws a card by its img asks the card object first", () => {
  const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
  assert.ok(/if\(isAbility\(p\.card\)\) return AbilityFace\(p\)/.test(read("ui/card.js")), "Face");
  assert.ok(/K0\.isAbility\(c\)/.test(read("ui/panels.js")), "the inspect sheet");
  assert.ok(/K\.isAbility\(c\)\) return html`<\$\{K\.Face\}/.test(read("ui/sheets.js")), "the prompt sheets' thumbs");
  assert.ok(/KC\.isAbility\(card\)\)\{ var ab = KC\.abilityDom/.test(read("ui/announce-view.js")), "the announcer's glimpse");
  assert.ok(/K\.setAbilityArt\(hp\.name/.test(read("ui/table.js")), "the table registers each seat's hero art");
});

/* J578: the tile had a reader of its own that knew three symbols of nine, and called {p} the pitch. There is one reader (ui/panels.js `Glyphs`), and it leaves no brace in any text of the pool */
test("no printed symbol reaches the glass raw: every text of the pool, by the one reader, and the tile and the tips ask it", {skip}, () => {
  const me = globalThis.self, at = require.resolve("../ui/panels.js"); delete require.cache[at];
  globalThis.self = {htmPreact: {html: (s, ...v) => ({el: s.join("|"), v}), useState: () => [], useEffect(){}, useRef: () => ({})}, DawnAnnounce: require("../engine/announce.js")};
  try { const PN = require(at), texts = new Set(require("./helpers/extract").readCards(CACHE).map(c => c && c.functional_text).filter(Boolean)); let n = 0;
    for(const t of texts){ const out = PN.Glyphs({s: t}); out.forEach(x => { if(typeof x === "string") assert.ok(!/\{[a-z]\}/i.test(x) && !/^[A-Z]$/.test(x), t.slice(0, 80)); else n++; }); }
    assert.ok(texts.size > 400 && n > 80, texts.size + " texts, " + n + " drawn symbols"); assert.ok(PN.Glyphs({s: "your base {i} is the number rolled"}).join("") === "your base intellect is the number rolled");
  } finally { delete require.cache[at]; if(me === undefined) delete globalThis.self; else globalThis.self = me; }
  const card = fs.readFileSync(path.join(ROOT, "ui/card.js"), "utf8"), tips = fs.readFileSync(path.join(ROOT, "ui/tips.js"), "utf8"); assert.match(card, /DawnUIPanels\.Glyphs/); assert.ok(!/\[rpd\]/.test(card)); assert.match(tips, /r\.card \? html`<\$\{root\.DawnUIPanels\.Glyphs\}/);
});
