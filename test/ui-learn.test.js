/* W3 (v9.18): LEARNING THE GAME (ui/learn.js). The rules sheet's plain word for a keyword is ours, so it is held to the pinned rules three
   ways: every keyword a deck here prints has one, every one names a row of the Comprehensive Rules, and the row's own text is always drawn
   beside it. The turn's steps are the tutorial's own sentences, so the sheet cannot say it another way. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const {readPool} = require("./helpers/extract.js");
const C = require("../engine/cards.js"), K = require("../data/crkw.js"), T = require("../ui/tips.js"), L = require("../ui/learn.js");

test("every keyword the pinned cards print has a plain word, and every plain word is a keyword they print", () => {
  const seen = {}, pool = readPool();
  const bare = k => k.replace(/ (\d+|X)$/, "");
  pool.forEach(c => [...(c.card_keywords || []), ...(c.granted_keywords || [])].forEach(k => { const r = C.crKeyword(bare(k), K.rows); if(r) seen[r.n] = c.name; }));
  assert.ok(Object.keys(seen).length > 40, "the pool's keywords were read: " + Object.keys(seen).length);
  assert.deepEqual(Object.keys(seen).filter(k => !L.GLOSS[k]).map(k => k + " (" + seen[k] + ")"), [], "a printed keyword with no plain word");
  const text = pool.map(c => c.functional_text || "").join("\n");
  assert.deepEqual(Object.keys(L.GLOSS).filter(k => !seen[k] && !new RegExp("\\b" + k + "\\b", "i").test(text)), [], "a plain word no card needs");
  const names = new Set(K.rows.map(r => r.n));
  assert.deepEqual(Object.keys(L.GLOSS).filter(k => !names.has(k)), [], "a plain word with no rule to stand beside");
});

/* the numbers in a plain word are the rule's own numbers (a gloss that says 5 where Crush says 4 is a wrong rule) */
test("a number in a plain word is in the rule", () => {
  const word = {one: "1", two: "2", twice: "twice", fourth: "4"}, by = {}; K.rows.forEach(r => { by[r.n] = r.t; });
  const bad = [];
  for(const [k, g] of Object.entries(L.GLOSS)){
    const nums = [...(g.match(/\d+/g) || []), ...(/\bfourth\b/.test(g) ? [word.fourth] : [])];
    nums.forEach(n => { if(!new RegExp("(^|\\D)" + n + "(\\D|$)").test(by[k])) bad.push(k + ": " + n); });
  }
  /* Guardwell's 0 is what a counter for every point leaves; Temper's rule spells zero; Retrieve's 1 is its one {r} */
  assert.deepEqual(bad.sort(), ["Guardwell: 0", "Retrieve: 1", "Temper: 0"]);
  assert.match(by.Guardwell, /equal to its \{d\}/); assert.match(by.Temper, /zero \{d\}/); assert.match(by.Retrieve, /pay \{r\}/);
});

/* J231: Sharpen's plain word said "+1 power until the end of the turn", so a sword with three counters looked safe to sharpen */
test("a rule that takes ALL of something says all in its plain word", () => {
  const all = K.rows.filter(r => L.GLOSS[r.n] && /remove all/.test(r.t));
  assert.ok(all.some(r => r.n === "Sharpen"));
  all.forEach(r => assert.match(L.GLOSS[r.n], /\ball\b.*come off/, r.n));
});

test("the plain words speak to a player: no symbols, no jargon of the rules, no identifiers", () => {
  for(const [k, g] of Object.entries(L.GLOSS)){
    assert.ok(!/[{}_—]|[a-z][A-Z]|\b(static|triggered|discrete|proxy|additional cost|arena|resolution)\b/.test(g), k + ": " + g);
    assert.ok(/[.]$/.test(g) && g.length <= 170, k + " is a sentence or two: " + g.length);
  }
});

/* drawn: a tree walked for its text, so the sheet itself is what is asked */
function sheet(tab, over){
  const out = [];
  const html = (strs, ...vals) => ({s: strs, v: vals});
  const walk = x => {
    if(x == null || typeof x === "boolean" || typeof x === "function") return;
    if(Array.isArray(x)) return x.forEach(walk);
    if(!x.s) return void out.push(String(x));
    x.s.forEach((s, i) => { out.push(s);
      if(i >= x.v.length) return; const v = x.v[i];
      if(typeof v === "function" && /<$/.test(s)){ const pr = {}; for(let j = i + 1; j < x.v.length && !x.s[j].includes(">"); j++){ const m = /([\w-]+)=$/.exec(x.s[j]); if(m) pr[m[1]] = x.v[j]; } walk(v(pr)); }
      else walk(v); });
  };
  const run = f => new Function("self", "module", "require", fs.readFileSync(path.join(__dirname, "..", "ui", f), "utf8"));
  const root = {htmPreact: {html, useState: () => [tab, () => {}], useRef: () => ({current: null}), useEffect(){}}, DAWN_CRKW: K, DawnUITips: T,
    DawnTypes: require("../engine/types.js"), DawnUIFlow: {Ico: () => null, readLast: () => ({hero: "x"}), catalog: {byKey: () => ({}), list: () => [{k: "x"}], info: () => ({groups: [{card: {name: "Drill Swing", pitch: 1, cost: 2, power: 6, def: 3}}]})}}, ...over};
  run("card.js")(root); run("learn.js")(root);
  walk(root.DawnUILearn.Rules({onClose(){}, onTutorial(){}}));
  return out.join("");
}
test("How to play: the goal, a card's corners, the turn in the tutorial's words, the signs and the way to the tutorial", () => {
  const t = sheet("play");
  assert.match(t, /Bring theirs to 0 life and you win/);
  T.CORNERS.forEach(c => assert.ok(t.includes(c.t) && t.includes(c.at) && t.includes(c.s), c.t));
  let at = -1; L.TURN.forEach(k => { const tip = T.TIPS.find(x => x.key === k); assert.ok(tip, k + " is a tip"); const i = t.indexOf(tip.line); assert.ok(i > at, k + " stands after the one before it"); at = i; });
  assert.ok(t.indexOf("The signs") > at && /rules-tutorial/.test(t));
  assert.ok(!t.includes("attack-proxy"), "the rules' own definitions are on the other page");
});
test("Keywords: the plain word first with its rule verbatim under it, then every other row", () => {
  const t = sheet("words", {DawnUIPanels: {Glyphs: p => String(p.s)}});
  K.rows.forEach(r => assert.ok(t.includes(r.t), r.n + "'s own text is there"));
  for(const [k, g] of Object.entries(L.GLOSS)) assert.ok(t.indexOf(g) > 0 && t.indexOf(K.rows.find(r => r.n === k).t, t.indexOf(g)) > 0, k + ": the word, then the rule");
  const rest = t.indexOf("The rest"); assert.ok(rest > 0);
  assert.ok(Object.values(L.GLOSS).every(g => t.indexOf(g) < rest) && t.indexOf(K.rows.find(r => r.n === "Mentor").t) > rest, "the decks' own come first");
});
