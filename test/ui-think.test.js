/* HOW LONG A PERSON THINKS (ui/think.js; docs/MULTIPLAYER.md section 1): counted per decision, on the game's own clock, kept with the
   finished game on this phone, and sent nowhere. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const S = require("../tools/selfplay.js");
const TH = require("../ui/think.js");
const C = require("../ui/circuit.js");
const {J, SP} = S;

function stage(state, o){
  let t = 0, fn = null, hidden = null;
  const doc = {hidden: false, addEventListener: (k, f) => { hidden = f; }};
  const s = {seat: 0, networked: !!(o && o.networked), onStep: f => { fn = f; }};
  const w = TH.watch(s, {document: doc}, () => t);
  let g = state;
  return {w, get g(){ return g; },
    go(seat, action, sec){ t += sec * 1000; const r = J.reduce(g, action, seat); assert.equal(r.error, null); const e = {seat, action, prev: g, next: r.state}; g = r.state; fn(e); },
    away(){ doc.hidden = true; hidden(); doc.hidden = false; hidden(); }};
}
const deal = () => S.match("kayo", "dash", "think", 0);

test("a decision is counted once, by its kind, however many taps it took", () => {
  const s = stage(deal()), sd = () => s.g.sides[0];
  assert.equal(s.w.read(), null, "nothing before the first decision");
  /* a play opened and taken back twice, then the turn ended: one decision of 4+4+4+4+4 = 20 s */
  const c = sd().hand.find(x => { const r = J.reduce(s.g, {t: "play", uid: x.uid, from: "hand"}, 0); return !r.error && r.state.pending && r.state.pending.kind === "pay"; });
  assert.ok(c, "a card with a price in hand");
  for(let i = 0; i < 2; i++){ s.go(0, {t: "play", uid: c.uid, from: "hand"}, 4); s.go(0, {t: "payCancel"}, 4); }
  s.go(0, {t: "endTurn"}, 4);
  let r = s.w.read();
  assert.deepEqual(r.turn, [0, 0, 0, 1, 0, 0, 0]);
  assert.equal(r.s, 20); assert.deepEqual(r.long, [20, 1, "turn"]);
  /* the foe's time is not yours */
  s.go(1, {t: "pass"}, 90);
  assert.equal(s.w.read().s, 20);
});

test("time the page was hidden in is not thinking", () => {
  const s = stage(deal());
  s.away(); s.go(0, {t: "endTurn"}, 600);
  const r = s.w.read();
  assert.equal(r.away, 1); assert.equal(r.s, 0); assert.equal(r.long, null);
});

test("a networked table's first decision began in the lobby: not counted", () => {
  const s = stage(deal(), {networked: true});
  s.go(0, {t: "endTurn"}, 50);
  assert.equal(s.w.read(), null);
});

test("a finished game keeps it, a broken one is dropped, and nothing that leaves the phone names it", () => {
  const think = {turn: [1, 0, 0, 0, 0, 0, 2], block: [0, 0, 0, 0, 0, 0, 0], other: [9, 0, 0, 0, 0, 0, 0], s: 190, away: 1, long: [90, 3, "turn"]};
  const game = {id: "a.1", at: 5, kind: "ai", me: "kayo", foe: "dash", result: "w", how: "life", turns: 9, life: [3, 0]};
  const kept = g => C.record(C.empty("d"), g).store.games[0];
  assert.deepEqual(kept({...game, think}).think, think);
  assert.deepEqual(kept({...game, think: {...think, secret: "x"}}).think, think, "only the numbers");
  for(const bad of [null, 5, {}, {...think, turn: [1]}]) assert.equal(kept({...game, think: bad}).think, undefined);
  assert.equal(kept({...game, how: "clock"}).how, "clock");
  const src = fs.readFileSync(path.join(__dirname, "../ui/think.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(src, /fetch|XMLHttp|sendBeacon|localStorage|WebSocket/);
});
