/* THE HAND'S WORDS (user, 2026-12-23: a crisp serif name over each hand card, its type under it). ui/card.js decides what is said:
   the printed name, and the type `types.js` reads off the structured type array. Where it is drawn is `tools/ui-drive.js --only hand`. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const K = require("../ui/card.js");
const T = require("../engine/types.js");
const { loadData } = require("./helpers/extract");
const G = require("../engine/game.js");
const C = require("../engine/cards.js");

const ROOT = path.join(__dirname, "..");
const db = C.buildMaps(require("../data/pool.js").filter(c => c && c.name).map(C.mapDbCard));
const W = loadData(), deck = new Map();
Object.keys(W.DECKS).forEach(k => { const d = G.parseDeck(W.DECKS[k]);
  d.deck.forEach(e => { const c = C.resolveEntry(db, e); if(c) deck.set(e.name + "|" + (e.p || ""), c); }); });
const named = n => { const c = [...deck.values()].find(x => x.name === n); assert.ok(c, n + " is in a deck"); return c; };

test("a hand card says its printed name and the type that decides when it can be played", () => {
  const say = n => { const w = K.handWords(named(n)); return [w.name, w.kind, w.tag]; };
  assert.deepEqual(say("Infect"), ["Infect", "Attack", ""]);
  assert.deepEqual(say("Shred"), ["Shred", "Attack React", ""]);
  assert.deepEqual(say("Frailty Trap"), ["Frailty Trap", "Defense React", ""]);
  assert.deepEqual(say("Up Sticks and Run"), ["Up Sticks and Run", "Action", ""]);
});
test("every card a deck puts in a hand has a word, and it is the engine's own answer", () => {
  assert.ok(deck.size > 300, "the decks resolved (" + deck.size + ")");
  const silent = [...deck.values()].filter(c => !K.kindWord(c)).map(c => c.name + " (" + (c.ty || []).join(" ") + ")");
  assert.deepEqual(silent, []);
  deck.forEach(c => { const w = K.kindWord(c);
    assert.equal(w === "Attack React", T.isAR(c), c.name + ": " + w); assert.equal(w === "Defense React", T.isDR(c), c.name + ": " + w);
    if(w === "Attack") assert.ok(T.isAttack(c) && T.isAction(c), c.name + " is called an attack");
    assert.equal(w === "Ally", T.isAllyCard(c), c.name + ": " + w);   /* J436: an ally read "Action", and nothing said it stays */
    if(w === "Action") assert.ok(T.isAction(c) && !T.isAttack(c), c.name + " is called an action"); });
  assert.ok([...deck.values()].some(c => T.isAllyCard(c)), "fixture: a deck with an ally");
});
test("a card on the rail that is not in the hand says its zone in the type's place", () => {
  const w = K.handWords(named("Infect"), "Arsenal");
  assert.deepEqual([w.name, w.kind, w.tag], ["Infect", "", "Arsenal"]);
});
test("an ability is called by its source's name, and a face-down card says nothing", () => {
  assert.equal(K.handWords({name: "Blossom of Spring \u2014 ability", tt: "Equipment ability", uid: 1}, "Equipment").name, "Blossom of Spring");
  assert.equal(K.handWords({hidden: true, name: "Infect"}), null);
  assert.equal(K.kindWord({hidden: true, ty: ["Action"]}), "");
});
test("a name with a long line on two lines is set tighter, a short one is not", () => {
  assert.equal(K.nameFit("Infect"), ""); assert.equal(K.nameFit("Mark of the Huntsman"), "");
  assert.equal(K.nameFit("Mask of the Swarming Claw"), " f1"); assert.equal(K.nameFit("Blade Beckoner Boots"), " f2"); assert.equal(K.nameFit("Hope Merchant's Hood"), " f3");
  /* J224: "Clash of Agility" beside "Smash Instinct" on one line each read as one sentence: a line that fills the slot is set in two */
  ["Clash of Agility", "Smash Instinct", "Carrion Crown"].forEach(n => assert.equal(K.nameFit(n), " f0", n)); ["Gravy Bones", "Snatch", "Compass of Sunken Depths", "Agile Engagement", "Vexing Gloomblade", "Dry Powder Shot"].forEach(n => assert.notEqual(K.nameFit(n), " f0", n));
  const css = fs.readFileSync(path.join(ROOT, "ui/shell.css"), "utf8"); assert.match(css, /\.hname\.f0\{padding-left:11px;padding-right:11px\}/);
  ["f1", "f2", "f3"].forEach(k => assert.match(css, new RegExp("\\.hname\\." + k + "\\{letter-spacing:-"), k + " has no rule"));
});
test("the page asks for the one cut the sheet names, and only the hand's words use it", () => {
  const link = (fs.readFileSync(path.join(ROOT, "play.html"), "utf8").match(/fonts\.googleapis\.com\/css2\?[^"]*/) || [""])[0];
  assert.match(link, /family=Noto\+Serif:wdth,wght@87\.5,700&/);
  const css = fs.readdirSync(path.join(ROOT, "ui")).filter(f => f.endsWith(".css") && f !== "tokens.css").map(f => fs.readFileSync(path.join(ROOT, "ui", f), "utf8")).join("\n");
  const rules = css.match(/[^{}]*\{[^{}]*var\(--f-card\)[^{}]*\}/g) || [];
  assert.equal(rules.length, 2, "the hand's words and the zone tag: " + rules.map(r => r.split("{")[0].trim().slice(-60)).join(" | "));
  rules.forEach(r => { assert.match(r, /font-stretch:87\.5%/); assert.ok(/font-weight:700|font:700 /.test(r), "the weight that was loaded"); });
});
