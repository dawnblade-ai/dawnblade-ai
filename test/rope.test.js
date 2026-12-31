/* THE PRACTICE CLOCK (ui/rope.js, B5, v9.29; docs/MULTIPLAYER.md "B5 as built"), headless: the page's own session with a clock the test moves. A silent
   player loses by the third default in every hero's chair and the judge refuses nothing; what stops the clock and what does not; a kept game finds its
   clock again; the record of a timed game is the game. The page itself is tools/ui-rope-drive.js, the rules of time test/clock.test.js. */
const foldLog = require("./helpers/foldlog.js");
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
globalThis.DawnClock = globalThis.DawnClock || require("../engine/clock.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), ROPE = require("../ui/rope.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUIRope: ROPE, DawnClock: globalThis.DawnClock});
const J = env.DawnJudge, SP = env.DawnSparring, K = env.DawnClock, W = env.DawnWire, T = K.T;
const KEYS = require("../tools/selfplay.js").W.HEROES.map(h => h.k);

/* a page with a wall clock of the test's own: `go(s)` lets s seconds pass, a quarter of a second at a time, as the page looks */
function page(t){
  t.mock.timers.enable({apis: ["Date", "setInterval", "setTimeout"], now: 1e9});
  const doc = {hidden: false, ears: [], addEventListener: (n, f) => doc.ears.push(f), removeEventListener: (n, f) => { doc.ears = doc.ears.filter(x => x !== f); }};
  const e = Object.assign({}, env, {document: doc});
  return {doc, env: e, go: s => { for(let i = 0; i < s * 4; i++) t.mock.timers.tick(250); }, wake: () => doc.ears.slice().forEach(f => f()),
    /* the wall moves on in one step and nothing on the page runs meanwhile: a locked phone */
    sleep: s => t.mock.timers.setTime(Date.now() + s * 1000)};
}
function sit(p, hero, foe, seed, o){
  const said = [], s = S.openLocal({query: {hero, foe, seed, first: "0", pace: "0", search: "0", pitch: "0"}, first: 0, ...(o || {})}, p.env);
  if(!(o && o.resume)) s.timed(ROPE.OPTS);
  s.timer.onSay(x => said.push(x)); s.start(); return {s, k: s.timer, said};
}
const faults = s => s.events().filter(e => /refus|stall|fault/.test(e.t));
const kinds = said => said.map(x => x.kind).join(" ");
const act = s => s.submit(SP.act(s.state(), 0, {search: false}));
/* a move whose decision goes on (nothing opens a new one) would keep the rope: play until the decision is another */
const next = (s, k) => { const id = k.clock().now.id; for(let i = 0; i < 40 && !s.state().over && (!k.clock().now || k.clock().now.id === id); i++) assert.equal(act(s), null); };

test("nobody answers: the rope, two candles, three defaults, and the game is lost, in every hero's chair with nothing refused", t => {
  const p = page(t);
  KEYS.forEach((h, i) => {
    const {s, k, said} = sit(p, h, KEYS[(i + 1) % KEYS.length], "b5-" + h);
    for(let n = 0; n < 900 && !s.state().over; n++) p.go(1);
    const g = s.state(), c = k.clock().seats;
    assert.ok(g.over, h + ": the game goes on for ever"); assert.equal(g.over.winner, 1, h);
    assert.deepEqual(faults(s), [], h);
    assert.equal(kinds(said).replace(/rope /g, ""), "start candle candle default default lost", h);
    assert.deepEqual([c[1].used, c[1].left, c[1].candles], [0, T.MATCH, T.CANDLES], h + ": the computer's clock moved");
    assert.ok(!g.lastLight, h);
    s.dispose();
  });
});

test("the record of a timed game is the game: the plain reducer lands on the same board, and it says which moves the clock made", t => {
  const p = page(t), {s} = sit(p, "bravo", "kayo", "b5-rec");
  for(let n = 0; n < 900 && !s.state().over; n++){ p.go(n % 3 ? 4 : 90); if(!s.state().over) act(s); }
  const rec = s.replay(); assert.deepEqual(rec.clock, {match: true, rope: true});
  assert.ok(rec.actions.some(x => x.n) && rec.actions.some(x => x.d), "no seconds or no default was kept");
  assert.ok(rec.actions.every(x => x.s === 0 || !("n" in x) && !("d" in x)), "the computer's entry says time");
  const start = S.openLocal({query: {pace: "0", search: "0"}, resume: {...rec, actions: []}, apart: true}, env).state();
  let g = start; for(const x of rec.actions){ const r = J.reduce(g, x.a, x.s); assert.equal(r.error, null); g = r.state; }
  assert.equal(W.hash(g), W.hash(s.state()));
  const f = foldLog(start, rec.actions.map(x => [x.s, x.a, x.n || 0, x.d || 0]), rec.clock);
  assert.equal(f.error, null); assert.deepEqual(f.clock.seats, s.timer.clock().seats);
  s.dispose();
  /* Look back at a game lost on time: its last entry is the clock's, not a choice the player made */
  const q = sit(p, "bravo", "kayo", "b5-o2"); let had = 0; for(let n = 0; n < 900 && !q.s.state().over; n++){ had = J.moves(q.s.state(), 0).length; p.go(1); }
  assert.ok(had > 1, "the last decision had one answer: this proves nothing, pick another seed");
  const lost = q.s.replay(), last = lost.actions[lost.actions.length - 1]; q.s.dispose();
  assert.deepEqual([last.s, last.a.t], [0, "timeout"]);
  const ms = AG.choices(lost, env); assert.ok(ms.length && ms.every(m => m.i < lost.actions.length - 1), "running out of time is read as a choice");
});

test("a resumed game finds its clock where it stood, and says nothing twice; a record from before the clock opens untimed", t => {
  const p = page(t), {s, k} = sit(p, "dorinthea", "dash", "b5-back");
  p.go(100); next(s, k); p.go(20); next(s, k);
  const rec = JSON.parse(JSON.stringify(s.replay())), was = k.clock(), hash = W.hash(s.state()); s.dispose();
  assert.ok(was.seats[0].used > 60 && was.seats[0].candles === 1);
  const b = sit(p, null, null, null, {resume: rec, query: {pace: "0", search: "0"}});
  assert.equal(W.hash(b.s.state()), hash); assert.deepEqual(b.k.clock(), was);
  p.go(5); assert.equal(kinds(b.said), "", "a kept game explains the clock again");
  assert.deepEqual(b.s.replay().clock, rec.clock); b.s.dispose();
  const old = {...rec}; delete old.clock; old.actions = rec.actions.map(x => ({s: x.s, a: x.a}));
  const o = S.openLocal({query: {pace: "0", search: "0"}, resume: old}, p.env); assert.equal(o.timer, null); assert.ok(!("clock" in o.replay())); o.dispose();
});

test("the clock stands still behind what covers the table, and waits for the story, but not for ever", t => {
  const p = page(t); let held = false, busy = true;
  const {s, k} = sit(p, "viserai", "bravo", "b5-wait"); s.holdWhile(() => busy); s.waitWhile(() => held);
  p.go(6); assert.equal(k.clock().now.spent, 0); s.timer.look(); assert.equal(k.view().burning, false);
  /* the story still runs at 8 s: the decision begins there all the same */
  p.go(3 + T.FREE + T.ROPE.turn - T.SHOW); assert.equal(k.view().burning, true, "a story with no end stops the clock"); busy = false;
  const n = k.view().n; held = true; p.go(600); assert.equal(k.view().n, n, "the menu costs time");
  p.sleep(600); p.wake(); assert.equal(k.view().n, n, "a phone locked behind its menu costs time");
  held = false; p.go(3); assert.ok(k.view().n >= n - 4 && k.view().n < n, n + " -> " + k.view().n);
  s.dispose();
});

test("a phone put away: nothing is played while the page is hidden, and coming back costs one default, not three", t => {
  const p = page(t), {s, k, said} = sit(p, "dash", "kayo", "b5-away");
  p.go(3); const at = s.replay().actions.length; p.doc.hidden = true;
  p.go(400); assert.equal(s.replay().actions.length, at, "the clock played on a hidden page");
  p.doc.hidden = false; p.wake();
  assert.equal(k.clock().seats[0].defaults, 1); assert.ok(!s.state().over);
  assert.equal(said.filter(x => x.kind === "default").length, 1);
  p.go(3); assert.equal(k.clock().seats[0].defaults, 1, "the next decision began while nobody was there");
  s.dispose();
});

test("a move after the time is refused in words, a concession never is", t => {
  const p = page(t), {s, k} = sit(p, "kayo", "bravo", "b5-late"); p.go(1);
  const a = SP.act(s.state(), 0, {search: false}); p.sleep(T.FREE + T.ROPE.turn + 2 * T.CANDLE + 5);
  assert.equal(s.submit(a), ROPE.LATE); assert.equal(k.clock().seats[0].defaults, 1);
  p.go(1); p.sleep(400); assert.equal(s.submit({t: "concede"}), null); assert.ok(s.state().over); assert.deepEqual(faults(s), []); s.dispose();
});

test("fifteen minutes in all: spent, and the game is lost, whatever the rope says", t => {
  const p = page(t), {s, k, said} = sit(p, "bravo", "viserai", "b5-match");
  for(let n = 0; n < 200 && !s.state().over; n++){ p.go(Math.min(k.clock().now.left, 70)); if(!s.state().over) next(s, k); }
  const u = k.clock().seats[0];
  if(!said.some(x => x.kind === "lost")) assert.fail("used " + u.used + " s and the game ended " + JSON.stringify(s.state().over));
  assert.equal(u.left, 0); assert.match(said[said.length - 1].text, /15 minutes/); assert.equal(u.defaults, 0); s.dispose();
});

test("where the clock never sits: a tutorial, a second try, today's challenge, a table with a person, a kept game", () => {
  const s = {timed(){}, networked: false, resumed: false};
  assert.ok(ROPE.fits(s, null) && ROPE.fits(s, {kind: "circuit"}));
  ["tutorial", "again", "daily"].forEach(kind => assert.equal(ROPE.fits(s, {kind}), false, kind));
  assert.equal(ROPE.fits({...s, networked: true}), false); assert.equal(ROPE.fits({...s, resumed: true}), false); assert.equal(ROPE.fits({}), false); assert.equal(ROPE.fits(null), false);
  const had = globalThis.DawnUITune; let v = false, n = 0; globalThis.DawnUITune = {get: () => v, set(){}}; const seat = () => ({timed(){ n++; }});
  try { ROPE.sit(seat()); assert.equal(n, 0, "off, and it timed a game"); v = true; ROPE.sit(seat()); assert.equal(n, 1); ROPE.sit(seat(), {kind: "daily"}); assert.equal(n, 1); }
  finally { globalThis.DawnUITune = had; }
});

test("the clock says what it did in plain words", () => {
  const g = {phase: "action", step: "layer", turn: 1, turnPlayer: 0, priority: 0, stack: [], sides: [{blockH: [], blockG: []}, {}]}, d = {...g, step: "defend", attacker: 1, pend: {}};
  const w = (t, st) => ROPE.did([[0, {t}]], st || g);
  assert.deepEqual([w("endTurn"), w("arsenal"), w("pitchOrder"), w("pass"), w("pass", d), w("promptDecline"), w("promptPick")],
    ["ended your turn", "put nothing in your arsenal", "kept your pitched cards in the order you pitched them", "passed", "did not block", "said no", "gave the plainest answer it could"]);
  assert.equal(w("pass", {...d, sides: [{blockH: [{}], blockG: []}, {}]}), "kept the blocks you had chosen");
  assert.equal(ROPE.did([[0, {t: "payCancel"}], [0, {t: "endTurn"}]], g), "took your card back and ended your turn");
});
