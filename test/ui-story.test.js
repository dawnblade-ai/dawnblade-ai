/* THE OPENING AND THE COLORS (v9.60: ui/story.js, ui/paint.js). tools/ui-front-drive.js does the same in a browser. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const S = require("../ui/story.js"), C = require("../ui/paint.js"), Circuit = require("../ui/circuit.js"), css = fs.readFileSync(path.join(__dirname, "../ui/tokens.css"), "utf8");
const phone = (m = {}) => ({m, localStorage: {getItem: k => k in m ? m[k] : null, setItem: (k, v) => { m[k] = String(v); }}, DawnCircuit: Circuit});

test("the opening plays by itself once, at the front door alone", () => {
  const e = phone(), q = {screen: "f1", pace: null};
  assert.equal(S.due(e, q), true);
  assert.equal(S.due(e, {screen: "f9", pace: null}), false, "a friend's link goes to the table"); assert.equal(S.due(e, {screen: "shared", pace: null}), false); assert.equal(S.due(e, {screen: "f1", pace: "0"}), false);
  assert.equal(S.due(e, q, true), false, "a table or a saved game that waits comes first (v9.64)"); assert.equal(S.due(e, q, false), true, "and the opening is only put off");
  S.told(e); assert.equal(S.due(e, q), false);
  assert.equal(S.due({get localStorage(){ throw new Error("no"); }}, q), false, "a phone that keeps nothing is not told every time");
});
test("every moment says when or where, and every fact has its source", () => {
  assert.ok(S.BEATS.length <= 5, "less is more");
  S.BEATS.forEach(b => { assert.ok(b.w && b.h && b.p && b.src, JSON.stringify(b)); assert.ok(b.h.length <= 40, b.h); });
  assert.ok(S.BEATS.some(b => /Thank you,\s+Legend Story Studios/.test(b.h)));
});
test("a color is one of the set, kept, and drawn by tokens.css; the first of each is the game as it came", () => {
  const e = phone(); assert.equal(C.get("you", e), "jade"); assert.equal(C.get("sky", e), "slate");
  for(const k of Object.keys(C.SETS)) for(const id of C.SETS[k].ids) assert.ok(css.includes("[data-" + k + "=" + id + "]{"), k + " " + id + " has no color");
  const top = n => new RegExp("--" + n + ":\\s*(#[0-9A-F]{6})").exec(css)[1], row = id => css.split("[data-" + id + "]{")[1].split("}")[0];
  assert.ok(row("you=jade").includes("--you:" + top("you"))); assert.ok(row("sky=slate").includes("--mat-1:" + top("mat-1")));
  assert.equal(C.set("sky", "wine", e), true); assert.equal(C.get("sky", e), "wine"); assert.equal(C.set("sky", "pink", e), false);
  e.m["dawnui.you"] = "<b>"; assert.equal(C.get("you", e), "jade");
  const seen = []; for(let i = 0; i < 7; i++) seen.push(C.turn("sky", e)); assert.deepEqual(seen, ["moss", "ash", "rose", "iris", "slate", "night", "wine"]);
});
test("dark words stay readable on every seat color, and light ones on every table", () => {
  const lum = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);
  const con = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
  for(const m of css.matchAll(/\[data-you=(\w+)\]\{--you:(#\w{6})/g)) assert.ok(con(m[2], "#0A0E10") >= 7, m[1]);
  for(const m of css.matchAll(/\[data-sky=(\w+)\]\{.*?--mat-3:(#\w{6})/g)) for(const ink of ["#F5F0E4", "#CFCABD", "#97A2A6"]) assert.ok(con(ink, m[2]) >= 4.5, m[1] + " " + ink + " " + con(ink, m[2]).toFixed(2));
});
test("the last color is found: it opens with a win as Dorinthea and not before", () => {
  const e = phone(), won = {id: "a", at: 1, me: "dorinthea", foe: "kayo", result: "w", kind: "camp", first: true};
  assert.equal(C.set("you", "dawn", e), false); assert.equal(C.get("you", e), "jade");
  const s = Circuit.empty(); e.DawnUICircuitView = {store: () => s};
  s.games.push({...won, result: "l"}); assert.equal(C.opened("dawn", e), false); s.games.push({...won, me: "kayo"}); assert.equal(C.opened("dawn", e), false);
  s.games.push(won); assert.equal(C.set("you", "dawn", e), true); assert.equal(C.get("you", e), "dawn");
  e.DawnUICircuitView = {store: () => Circuit.empty()}; assert.equal(C.get("you", e), "jade", "another record on this phone has not found it");
});
