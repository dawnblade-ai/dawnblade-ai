/* ============================================================
   ui-feel.test.js — THE FEEL (ui/feel.css; user, 2026-12-23): the small touches keep their promises.
   What moves is transform and opacity; all of it is behind the one reduced-motion gate; the times are the ones the user gave; nothing
   loops behind a blurred menu; a card pulses once a turn and a number knocks only as it drops.
   ============================================================ */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const UI = path.join(__dirname, "..", "ui"), strip = s => s.replace(/\/\*[\s\S]*?\*\//g, ""), read = f => strip(fs.readFileSync(path.join(UI, f), "utf8"));
const css = read("feel.css");
/* the body of every `@... {}` block whose head matches */
function blocks(src, re){ const out = []; let m; const g = new RegExp(re.source, "g");
  while((m = g.exec(src))){ let i = src.indexOf("{", m.index), d = 0, j = i; do { if(src[j] === "{") d++; if(src[j] === "}") d--; j++; } while(d); out.push({all: src.slice(m.index, j), head: src.slice(m.index, i), body: src.slice(i + 1, j - 1)}); }
  return out; }
const gates = blocks(css, /@media[^{]*prefers-reduced-motion:no-preference/), frames = blocks(css, /@keyframes/);
const rule = sel => { const m = css.split("}").map(x => x.split("{")).filter(x => x.length >= 2 && x[x.length - 2].trim().split(",").some(s => s.trim() === sel) || x.length >= 2 && x[x.length - 2].trim() === sel); return m.map(x => x[x.length - 1]).join(";"); };

test("only transform and opacity move", () => {
  assert.ok(frames.length >= 8);
  for(const f of frames) for(const p of f.body.matchAll(/([\w-]+)\s*:/g)) assert.ok(["transform", "opacity"].includes(p[1]), f.head.trim() + " moves " + p[1]);
  for(const t of css.matchAll(/transition\s*:([^;}]+)/g)) assert.match(t[1].trim(), /^transform /, "a transition of " + t[1]);
});
test("every movement, and the blur, is behind the reduced-motion gate", () => {
  let rest = css; gates.concat(frames).forEach(b => { rest = rest.replace(b.all, ""); });
  assert.ok(gates.length >= 1 && gates.some(g => /animation/.test(g.body)));
  assert.doesNotMatch(rest, /animation|transition|backdrop-filter/, "something moves for a player who asked for no motion");
});
test("the times are the ones asked for", () => {
  const has = (sel, re) => assert.match(rule(sel), re, sel);
  has(".stage.fl .f1 .mark", /feel-up 280ms/); assert.match(css, /feel-up\{from\{opacity:0;transform:translateY\(6px\)\}/);
  has(".stage.fl .f1 .bg::before", /feel-drift 18s [^;]*infinite alternate/);
  has(".stage.fl :is(.btn,.link)", /transition:transform 100ms/); has(".stage.fl :is(.btn,.link):is(:active,.pressed)", /scale\(\.97\)/);
  has(".stage.fl .f8.rise .sheet", /feel-rise 220ms cubic-bezier\(\.22,1,\.36,1\)/); has(".stage.fl .f8 .scrim", /[^-]backdrop-filter:blur\(8px\)/); has(".stage.fl .f8 .scrim", /-webkit-backdrop-filter:blur\(8px\)/);
  has(".stage.fl .sw::after", /transition:transform 140ms/); has(".ticked", /feel-bump 120ms/); assert.match(css, /feel-bump\{[^@]*scale\(1\.15\)/);
  const step = [...Array(12)].map((_, i) => +/animation-delay:(\d+)ms/.exec(rule(".stage.fl .f8.rise .mb>:nth-child(" + (i + 1) + ")"))[1]);
  step.slice(1).forEach((d, i) => assert.equal(d - step[i], 25, "row " + (i + 2)));
  assert.match(read("table.css"), /\.pband\{[^}]*animation:cueIn 180ms/, "the priority banner");
  assert.match(css, /\.spark\{animation:feel-pulse \d+ms \w+ 1\}/, "one pulse, once");
});
/* a backdrop blur is redrawn whenever anything behind it moves: every loop that can stand behind an open menu is held while it is open. A new
   `infinite` anywhere must be sorted here: held by .mopen, or on a screen that has no menu. */
const NO_MENU = [".f9 .halo", ".f9 .horizon i", ".dots i", ":is(.dsl,.dbn).now", ".cu-g.mine", ".cu-g.busy .cu-eye"];   /* the waiting screens, the "thinking" dots, the place a draft is filling, a tournament's next game: none is up with a menu */
test("nothing loops behind an open menu", () => {
  const held = css.split("}").map(x => x.split("{")).filter(x => /animation-play-state:paused/.test(x[x.length - 1])).map(x => x[x.length - 2]).join(","), found = [];
  for(const f of fs.readdirSync(UI).filter(f => f.endsWith(".css"))) for(const m of read(f).matchAll(/([^{}]+)\{([^{}]*)\}/g)) if(/animation:[^;}]*infinite/.test(m[2])) found.push(m[1].trim());
  assert.ok(found.length >= 5, "the loops moved: " + found);
  for(const s of found){ const tail = s.replace(".stage.fl ", ""); assert.ok(NO_MENU.includes(tail) || held.includes(tail), s + " loops behind the menu's blur"); }
  const app = fs.readFileSync(path.join(UI, "app.js"), "utf8") + fs.readFileSync(path.join(UI, "tablescreen.js"), "utf8"); assert.equal((app.match(/ mopen"/g) || []).length, 2, "the table and the title both say a menu is open");
});

const C = require("../ui/card.js"), lit = (m, turn, keys) => [...C.freshLit(m, turn, keys)].sort();
test("a card pulses the first time it lights in a turn, and not each time the move comes back", () => {
  const m = {on: new Set()};
  assert.deepEqual(lit(m, "1/true", ["a", "b"]), ["a", "b"], "the turn opens: what you can play");
  assert.deepEqual(lit(m, "1/true", ["a", "b"]), ["a", "b"], "a redraw keeps the pulse that is running");
  assert.deepEqual(lit(m, "1/true", []), [], "the move is theirs");
  assert.deepEqual(lit(m, "1/true", ["b"]), [], "b was playable already this turn");
  assert.deepEqual(lit(m, "1/true", ["b", "react"]), ["react"], "a reaction lights for the first time");
  assert.deepEqual(lit(m, "2/false", ["b"]), ["b"], "a new turn asks again");
});
test("a number knocks as it drops: not at first sight, not as it rises, once for each drop", () => {
  const r = {n: 20, k: 0, down: false};
  assert.deepEqual(C.tickOf(r, 20), {k: 0, cls: ""});
  assert.deepEqual(C.tickOf(r, 17), {k: 1, cls: " ticked"});
  assert.deepEqual(C.tickOf(r, 17), {k: 1, cls: " ticked"}, "a redraw must not replay it");
  assert.deepEqual(C.tickOf(r, 15), {k: 2, cls: " ticked"}, "the next hit replays it");
  assert.deepEqual(C.tickOf(r, 18), {k: 2, cls: ""}, "gaining life does not");
});
