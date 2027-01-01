/* THE SAME GAME ON EVERY PHONE (v9.90). Two phones, a game that was sent, and the tables of two computers in a friends' tournament all rest on one promise:
   the same seed and the same moves come out the same in every browser, in every language. Three things broke it, and no drill had ever asked:
     a sort whose comparator says NaN      the worth of every attack card was NaN (`runeDmg` undefined), so each engine's sort gave its own answer: Safari 16.0 and
                                           today's pitched different cards to the same Cold Snap, and neither gave up the cheapest
     `localeCompare`                       the phone's LANGUAGE: a Czech phone files "ch" after "h"
     a lookbehind in a regex               Safari before 16.4 refuses the whole FILE for it: the title stood, and nothing behind it opened
   Here another browser is played in this process: every sort is checked (a number, never NaN, the opposite the other way round) and done by another algorithm.
   tools/ui-same-drive.js plays the same games in the real browsers, and in an old one where it is installed. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const {match, play, W} = require("../tools/selfplay.js");
const WR = require("../engine/wire.js"), A = require("../engine/advisor.js"), J = require("../engine/judge.js");
const H = require("./helpers/judged.js");
const ROOT = path.join(__dirname, "..");

/* every sort in the callback, done the other way: the comparator questioned both ways round, then an insertion sort from the far end (stable, as the
   language promises, and no engine's own). `bad` names the line of a comparator that does not keep its word. */
function otherBrowser(run){
  const was = Array.prototype.sort, lc = String.prototype.localeCompare, bad = new Set(), at = () => (new Error().stack.split("\n").slice(3).find(l => /engine/.test(l)) || "?").trim();
  let n = 0;
  Array.prototype.sort = function(cmp){
    if(!cmp) return was.call(this);
    n++;
    for(let i = 0; i < this.length; i++) for(let j = i + 1; j < this.length && j < i + 4; j++){
      const x = cmp(this[i], this[j]), y = cmp(this[j], this[i]);
      if(typeof x !== "number" || x !== x || typeof y !== "number" || y !== y) bad.add("no number: " + at());
      else if(Math.sign(x) !== -Math.sign(y)) bad.add("both ways: " + at());
    }
    /* a NaN hides behind `a.v - b.v || a.uid - b.uid`: each pair still answers, and three of them go round in a ring */
    for(let i = 0; i < this.length && i < 6; i++) for(let j = 0; j < this.length && j < 6; j++) for(let k = 0; k < this.length && k < 6; k++)
      if(i !== j && j !== k && i !== k && cmp(this[i], this[j]) < 0 && cmp(this[j], this[k]) < 0 && !(cmp(this[i], this[k]) < 0)) bad.add("goes round in a ring: " + at());
    for(let i = this.length - 2; i >= 0; i--){ const x = this[i]; let j = i + 1; while(j < this.length && cmp(x, this[j]) > 0){ this[j - 1] = this[j]; j++; } this[j - 1] = x; }
    return this;
  };
  String.prototype.localeCompare = function(){ bad.add("the phone's language: " + at()); return 0; };
  try { return {out: run(), bad: [...bad], n}; } finally { Array.prototype.sort = was; String.prototype.localeCompare = lc; }
}
const KEYS = W.HEROES.map(h => h.k);
const tell = (a, b, seed) => { const hashes = []; const r = play(match(a, b, seed, 0), 4000, {observe: (x, y, act) => hashes.push(JSON.stringify(act) + WR.hash(y))}); return hashes.concat(r.game ? [WR.hash(r.game)] : []); };

test("every hero's game comes out the same when another browser does the sorting", () => {
  /* every hero once, and the pair that gave it away: Iyslander's Cold Snap asks Blaze to pay */
  const pairs = [["blaze", "iyslander", "ice0"], ["blaze", "iyslander", "ice1"]], rest = KEYS.filter(k => k !== "blaze" && k !== "iyslander");
  for(let i = 0; i < rest.length; i += 2) pairs.push([rest[i], rest[i + 1] || "viserai", "same" + i]);
  let sorts = 0, moves = 0;
  pairs.forEach(([k, foe, seed]) => {
    const here = tell(k, foe, seed), there = otherBrowser(() => tell(k, foe, seed));
    sorts += there.n; moves += here.length;
    assert.deepEqual(there.bad, [], k + " against " + foe + ": a comparator another engine may read otherwise");
    const at = here.findIndex((x, n) => x !== there.out[n]);
    assert.equal(at, -1, k + " against " + foe + " parts at move " + at + ": " + here[at] + " / " + there.out[at]);
    assert.equal(here.length, there.out.length);
  });
  assert.ok(sorts > 5000 && moves > 2000, "it was really asked: " + sorts + " sorts, " + moves + " moves");
});

test("no card of the pool is worth NaN, whoever asks and whatever they leave out", () => {
  const g = match("viserai", "blaze", "worth", 0), pool = [...g.sides[0].deck, ...g.sides[0].hand, ...g.sides[1].deck, ...g.sides[1].hand];
  KEYS.forEach(k => { const m = match(k, "kayo", "worth", 0); pool.push(...m.sides[0].deck, ...m.sides[0].hand); });
  pool.forEach(c => [undefined, {}, {runeDmg: undefined}].forEach(ctx => assert.ok(Number.isFinite(A.advValue(c, g, ctx || {})), c.name + " is worth " + A.advValue(c, g, ctx || {}))));
});

test("the cheapest card pays for a Cold Snap, in either chair", () => {
  for(const seat of [0, 1]){   /* the one who pays; the other one plays the card */
    const hand = [["Aether Spindle", 3], ["Look Tuff", 1], ["Open the Flood Gates", 3], ["Voltic Bolt", 3]].map(([n, p], i) => ({...H.card(n, p), uid: 900 + i}));
    const payer = {name: "Payer", res: 0, hand, arsenal: {...H.card("Ice Bolt", 1), uid: "ar1"}, deck: [{uid: "d1", name: "F"}]};
    const caster = {name: "Caster", res: 9, ap: 3, hand: [{...H.card("Cold Snap", 3), uid: "cs1"}], deck: [{uid: "d2", name: "F2"}]};
    let g = {...H.state(seat ? caster : payer, seat ? payer : caster, {actor: 1 - seat, turnPlayer: 1 - seat, seed: "cold"}), phase: "action", step: "layer", priority: 1 - seat, passed: [], turn: 4};
    g = J.reduce(g, {t: "play", uid: "cs1", from: "hand"}, 1 - seat).state;
    assert.equal(g.prompt && g.prompt.tag, "pay", "the question stands"); assert.equal(g.prompt.side, seat);
    for(const a of [{t: "promptChoose", choice: "pay"}, {t: "promptConfirm"}]){ const r = J.reduce(g, a, seat); assert.ok(!r.error, JSON.stringify(r.error)); g = r.state; }
    assert.deepEqual(g.sides[seat].pitch.map(c => c.name), ["Open the Flood Gates"], "seat " + seat + " gave up the one it needs least");
  }
});

test("nothing an older Safari cannot read, and nobody's language, is in a file the page loads", () => {
  const files = [...new Set((fs.readFileSync(path.join(ROOT, "play.html"), "utf8").match(/min\/(?:engine|ui|data)\/[\w\/.-]+\.js/g) || []))].filter(f => fs.existsSync(path.join(ROOT, f)));
  assert.ok(files.length > 90, files.length + " files");
  const NO = [[/\(\?<[=!]/, "a lookbehind (Safari 16.4)"], [/\.(?:toSorted|toReversed|toSpliced|findLast|findLastIndex)\(/, "a method Safari got in 15.4 or 16"], [/\b(?:Object|Map)\.groupBy\(|Promise\.withResolvers|\bURL\.canParse/, "a method Safari got in 17"],
    [/^[^"'`]*\bstatic\s*\{/, "a static block (Safari 16.4)"]];
  const found = [];
  files.forEach(f => fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").forEach((l, i) => { NO.forEach(([re, why]) => { if(re.test(l)) found.push(f + ":" + (i + 1) + " " + why); });
    if(/^min\/engine\//.test(f) && /localeCompare|toLocale|\bIntl\./.test(l)) found.push(f + ":" + (i + 1) + " follows the phone's language"); }));
  assert.deepEqual(found, []);
});
