/* test/campaign.test.js — THE FIELD's cells (Alpha M7b, docs/ALPHA.md §4): ui/circuit.js cells / field / campaign /
   pickUnbeaten. Pure drills on store fields. SABOTAGE LOG (each applied to ui/circuit.js, this file run, the named drill seen to FAIL,
   then reverted): campaignGame without the sharp gate -> "steady"; fold drops foldCells -> "fold"; cellKey ignores first -> "orders";
   campaign skips mirrors (me === foe) -> "mirrors"; pickUnbeaten ignores green -> "random"; M7c: no `field` event, a `half` on every win ->
   "half and field events". */
const test = require("node:test");
const assert = require("node:assert");
const C = require("../ui/circuit.js");
const {loadData} = require("./helpers/extract.js");

const HEROES = loadData().HEROES, N = HEROES.length;
let seq = 0;
const G = o => Object.assign({id: "c" + (++seq), at: 1e12 + seq, kind: "ai", me: "iyslander", foe: "gravy", level: "sharp", result: "w", how: "life",
  turns: 6, life: [7, 0], first: 1, seed: "1", dv: "x"}, o || {});
const rec = (s, me, foe) => { const f = C.field(s), at = first => f[C.cellKey(me, foe, first)] || {w: 0, l: 0, d: 0}; return {first: at(true), second: at(false)}; };   /* a matchup, both turn orders */
const play = (s, list) => list.reduce((st, o) => C.record(st, G(o), HEROES).store, s);

test("orders: a win going first greens only the first half", () => {
  const s = play(C.empty("d"), [{first: 1}, {first: 0, result: "l"}]);
  const r = rec(s, "iyslander", "gravy");
  assert.deepStrictEqual(r.first, {w: 1, l: 0, d: 0});
  assert.deepStrictEqual(r.second, {w: 0, l: 1, d: 0});
  const c = C.campaign(s, HEROES);
  assert.strictEqual(c.total, N * N * 2);
  assert.strictEqual(c.green, 1);
  assert.strictEqual(c.hero.iyslander.green, 1);
  assert.strictEqual(c.hero.iyslander.total, N * 2);
  assert.ok(c.open.some(h => h.me === "iyslander" && h.foe === "gravy" && h.first === false));
  assert.ok(!c.open.some(h => h.me === "iyslander" && h.foe === "gravy" && h.first === true));
});

test("steady, dummy, friend and ranked games are not the campaign", () => {
  const s = play(C.empty("d"), [{level: "steady"}, {kind: "dummy", foe: "dummy", level: null}, {kind: "friend", level: null}, {kind: "ranked", level: null}]);
  assert.strictEqual(C.campaign(s, HEROES).green, 0);
  const road = play(s, [{kind: "road"}, {kind: "daily", day: "2026-12-01", me: "fai", foe: "kayo", first: 0}]);
  assert.strictEqual(C.campaign(road, HEROES).green, 2);
});

test("mirrors are cells", () => {
  const s = play(C.empty("d"), [{me: "kayo", foe: "kayo", first: 0}]);
  assert.strictEqual(C.campaign(s, HEROES).green, 1);
  assert.deepStrictEqual(rec(s, "kayo", "kayo").second, {w: 1, l: 0, d: 0});
});

test("fold: a game folded at FOLD still counts in its cell, and the cells survive a save/load", () => {
  let s = play(C.empty("d"), [{me: "fai", foe: "lyath", first: 0}]);
  for(let i = 0; i < C.FOLD; i++) s = play(s, [{kind: "dummy", foe: "dummy", level: null}]);
  assert.ok(!s.games.some(g => g.me === "fai"), "the fai game folded away");
  assert.deepStrictEqual(rec(s, "fai", "lyath").second, {w: 1, l: 0, d: 0});
  const mem = {}, st = {getItem: k => mem[k] == null ? null : mem[k], setItem: (k, v) => { mem[k] = v; }};
  assert.ok(C.save(s, st));
  assert.deepStrictEqual(rec(C.load(st), "fai", "lyath").second, {w: 1, l: 0, d: 0});
});

test("cells over any receipts (M18 reuses it)", () => {
  const c = C.cells([G({kind: "ranked", result: "d"}), G({kind: "ranked", first: 0})], g => g.kind === "ranked");
  assert.deepStrictEqual(c[C.cellKey("iyslander", "gravy", true)], {w: 0, l: 0, d: 1});
  assert.deepStrictEqual(c[C.cellKey("iyslander", "gravy", false)], {w: 1, l: 0, d: 0});
});

test("random: pickUnbeaten never answers a green half, and null once all are green", () => {
  const two = HEROES.slice(0, 2), [a, b] = two.map(h => h.k);
  let s = play(C.empty("d"), [{me: a, foe: a, first: 1}, {me: a, foe: a, first: 0}, {me: a, foe: b, first: 1}, {me: a, foe: b, first: 0},
    {me: b, foe: a, first: 1}, {me: b, foe: a, first: 0}, {me: b, foe: b, first: 1}]);
  for(const r of [0, 0.3, 0.6, 0.999]) assert.deepStrictEqual(C.pickUnbeaten(s, two, r), {me: b, foe: b, first: false});
  s = play(s, [{me: b, foe: b, first: 0}]);
  assert.strictEqual(C.pickUnbeaten(s, two, 0.5), null);
});

/* M7c: the half / field events — a half greens once (a second win, a Steady win, a loss: no event); the LAST open half fires `field` */
test("half and field events", () => {
  const ev = (s, o) => C.record(s, G(o), HEROES);
  let r = ev(C.empty("d"), {first: 0});
  assert.deepStrictEqual(r.events.filter(e => e.t === "half"), [{t: "half", me: "iyslander", foe: "gravy", first: false}]);
  assert.ok(!ev(r.store, {first: 0}).events.some(e => e.t === "half"), "a second win in a green half is no event");
  assert.ok(!ev(r.store, {first: 1, level: "steady"}).events.some(e => e.t === "half"), "a Steady win greens nothing");
  assert.ok(!ev(r.store, {first: 1, result: "l"}).events.some(e => e.t === "half"), "a loss greens nothing");
  let s = C.empty("d");
  const halves = C.campaign(s, HEROES).open, last = halves.pop();
  s = halves.reduce((st, h) => C.record(st, G({me: h.me, foe: h.foe, first: h.first ? 1 : 0}), HEROES).store, s);
  assert.strictEqual(C.campaign(s, HEROES).open.length, 1);
  assert.ok(!ev(s, {me: last.me, foe: last.foe, first: last.first ? 1 : 0, result: "l"}).events.some(e => e.t === "field"));
  r = ev(s, {me: last.me, foe: last.foe, first: last.first ? 1 : 0});
  assert.strictEqual(r.events[0].t, "field", "clearing the campaign leads the plate");
  assert.strictEqual(C.campaign(r.store, HEROES).open.length, 0);
});
