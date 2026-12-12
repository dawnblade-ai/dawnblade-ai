/* T3 (docs/TUTORIAL.md §1, §3, §6): the tutorial's first-time tips. Every tip's rule is quoted VERBATIM from the pinned CR (data/cr.js),
   a tip whose rule is not pinned does not ship, the detector fires the core mechanics in a real mirror game driven by the coach, the
   queue shows each tip once per game and none with tips off, and a tutorial game is not recorded on the Field. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const TP = require("../ui/tips.js");
const CR = require("../data/cr.js");
const {loadData} = require("./helpers/extract.js");

const W = loadData(), E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room",
  DawnRNG: "rng", DawnRPS: "rps", DawnPriority: "priority", DawnTypes: "types"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js")};
const mem = () => { const m = {}; return {get: k => k in m ? m[k] : null, set: (k, v) => { m[k] = String(v); }}; };

test("every tip's rule is the pinned CR's own text, and a tip with an unpinned rule does not ship", () => {
  const byN = {}; CR.rows.forEach(r => { byN[r.r] = r; });
  assert.ok(TP.TIPS.length >= 9);
  TP.TIPS.forEach(t => t.cr.forEach(n => assert.strictEqual(TP.quote(n), byN[n] && byN[n].t, t.key + " cites CR " + n + " verbatim")));
  assert.deepStrictEqual(TP.shipping(), TP.TIPS.map(t => t.key), "all of today's tips have their rules pinned");
  TP.TIPS.push({key: "zz", title: "x", line: "x", cr: ["99.9.9"]});
  try { assert.ok(!TP.shipping().includes("zz") && TP.tip("zz") === null, "an unpinned rule keeps its tip off the table"); }
  finally { TP.TIPS.pop(); }
});

test("the lines speak to the player and name no identifiers (feed-voice rules)", () => {
  TP.TIPS.forEach(t => {
    assert.ok(!/[a-z][A-Z]|_|\{|\}|\bseat\b|\buid\b/.test(t.line + t.title), t.key + ": " + t.line);
    assert.ok(/\byou(r)?\b/i.test(t.line), t.key + " is said to the player");
  });
});

/* a real mirror game: seat 0 plays the coach's call, the AI plays seat 1; the detector reads the state at every push */
function play(hero, seed){
  const s = S.openLocal({query: {hero, foe: hero, seed, pace: "0", search: "0"}}, env);
  const m = {}, fired = {}, q = TP.queue({store: mem()}), order = [];
  s.subscribe(x => { const st = s.state(); if(!x || !st) return; const ks = TP.detect(st, 0, m, env); ks.forEach(k => { fired[k] = (fired[k] || 0) + 1; }); q.feed(ks);
    let h; while((h = q.head())){ order.push(h); q.done(); } });
  s.start();
  for(let n = 0; !s.state().over && n < 3000 && s.holder() === 0; n++) s.submit(s.suggest());
  const over = s.state().over; s.dispose();
  return {fired, order, over, q};
}

test("a mirror game fires pitch, defend and arsenal at their moments, each tip once", () => {
  const r = play("viserai", "t3viserai");
  assert.ok(r.over, "the game finished");
  ["ap", "pitch", "defend", "arsenal", "intellect"].forEach(k => assert.ok(r.fired[k], k + " fired"));
  assert.ok(r.fired.pitch > 1 && r.fired.defend > 1, "the moments recur …");
  assert.strictEqual(new Set(r.order).size, r.order.length, "… but each tip shows once");
  assert.ok(r.order.indexOf("ap") < r.order.indexOf("defend") || r.order.indexOf("pitch") < r.order.indexOf("defend"), "your first turn's tips come before the foe's first attack");
});

test("tips off shows none; a tip seen in a finished tutorial is quiet in the next; 'show tips again' brings them back", () => {
  const st = mem();
  const off = TP.queue({store: st, off: true}); off.feed(["pitch", "defend"]); assert.strictEqual(off.head(), null);
  TP.setTipsOn(false, st); const off2 = TP.queue({store: st}); off2.feed(["pitch"]); assert.strictEqual(off2.head(), null, "the stored setting");
  TP.setTipsOn(true, st);
  const a = TP.queue({store: st}); a.feed(["pitch", "pitch", "defend"]); assert.strictEqual(a.head(), "pitch"); a.done(); assert.strictEqual(a.head(), "defend");
  a.feed(["pitch"]); assert.strictEqual(a.head(), "defend", "once per game"); a.done(); assert.deepStrictEqual(a.commit(), ["pitch", "defend"]);
  const b = TP.queue({store: st}); b.feed(["pitch", "arsenal"]); assert.strictEqual(b.head(), "arsenal", "pitch was seen before");
  TP.resetSeen(st); const c = TP.queue({store: st}); c.feed(["pitch"]); assert.strictEqual(c.head(), "pitch");
  const t = c.feed(["nope"]); assert.strictEqual(t, undefined); c.done(); assert.strictEqual(c.head(), null, "an unknown key is not a tip");
  assert.ok(!TP.tutored("kano", st)); TP.markTutored("kano", st); assert.ok(TP.tutored("kano", st));
});

test("a tutorial game is not recorded on the Field (gameOf returns null for ctx.kind tutorial)", () => {
  const CPsrc = require("fs").readFileSync(require("path").join(__dirname, "..", "ui", "circuit-play.js"), "utf8");
  const root = {DawnLocal: E.DawnLocal, htmPreact: {}};
  const CP = new Function("self", "module", CPsrc + "\nreturn self.DawnUICircuitPlay;")(root, undefined);
  const s = S.openLocal({query: {hero: "viserai", foe: "viserai", seed: "t3rec", pace: "0", search: "0"}}, env);
  const over = {winner: 0, how: "life"};
  assert.ok(CP.gameOf(s, over, null), "an ordinary game is recorded");
  assert.strictEqual(CP.gameOf(s, over, {kind: "tutorial", hero: "viserai"}), null, "a tutorial is not");
  s.dispose();
});
