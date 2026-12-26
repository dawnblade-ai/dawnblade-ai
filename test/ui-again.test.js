/* W4, TRY IT AGAIN (ui/again.js, v9.19): from Look back, the player sits back down at a choice they made. Held here, headless:
   the seat is the very position the record held, at every choice of three real games; a second try is not a game (no save slot, no record, no
   "last heroes"); the foe answers what is played NOW, and the same play gives the same game; the comparison is read at the same
   moment; a payment taken back is no choice. The page itself is tools/ui-again-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), CP = require("../ui/circuit-play.js"), PAD = require("../ui/pad.js"), CO = require("../ui/coach.js");

const mem = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), get length(){ return m.size; }, key: i => [...m.keys()][i], m}; };
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, localStorage: mem()});
const J = env.DawnJudge, SP = env.DawnSparring, hash = env.DawnWire.hash;

/* a whole game at the table itself (a session: the foe moves the way it does on the page), seat 0 straying every fourth choice */
function record(hero, foe, seed, first){
  const s = S.openLocal({query: {hero, foe, seed, first: String(first), pace: "0", search: "0", pitch: "0"}, first}, env); s.start();
  for(let n = 0, k = 0; !s.state().over && n < 4000; n++){
    const g = s.state(); let a = SP.act(g, 0, {search: false});
    if(!J.pendingOf(g) && J.waitingOn(g) === 0 && ++k % 4 === 0){ const alt = J.moves(g, 0).filter(m => m.t !== "concede" && JSON.stringify(m) !== JSON.stringify(a)); if(alt.length) a = alt[0]; }
    assert.equal(s.submit(a), null);
  }
  const out = {rec: s.replay(), end: s.state()}; assert.ok(out.end.over); s.dispose(); return out;
}
const GAMES = [record("bravo", "dorinthea", "w4a", 0), record("viserai", "kayo", "w4b", 1), record("iyslander", "dash", "w4c", 0)];
const open = (rec, more) => S.openLocal({query: {pace: "0", search: "0"}, resume: rec, apart: true, ...(more || {})}, env);
const diff = (m, more) => ({i: m.i, turn: m.turn, mine: m.mine, you: "Pass", acts: {you: m.acts.you}, ...(more || {})});

test("the seat is the position the record held, at every choice of three real games", () => {
  for(const {rec} of GAMES){
    const ms = AG.choices(rec, env); assert.ok(ms.length > 12, rec.hero + ": " + ms.length);
    for(const m of ms){
      const c = AG.cut(rec, m.i); assert.equal(c.actions.length, m.i); assert.equal(c.seed, rec.seed);
      const s = open(c); assert.equal(hash(s.state()), hash(m.state), rec.hero + " at " + m.i); assert.equal(s.holder(), 0); s.dispose();
    }
    assert.ok(rec.actions.length > ms[ms.length - 1].i, "the record itself is not cut");
  }
});
test("a second try is not a game: the save slot, the last heroes and the record are the same bytes, and its end clears nothing", () => {
  const ls = globalThis.localStorage = env.localStorage, {rec} = GAMES[0], ms = AG.choices(rec, env);
  ls.setItem(S.SAVE_KEY, "somebody's game in progress"); ls.setItem(S.LAST_KEY, "the last heroes");
  const was = JSON.stringify([...ls.m]);
  const s = open(AG.cut(rec, ms[2].i)); assert.equal(s.save, null, "there is no slot to write"); s.start();
  for(let k = 0; !s.state().over && k < 3000; k++) assert.equal(s.submit(SP.act(s.state(), 0, {search: false})), null);
  assert.ok(s.state().over); assert.equal(JSON.stringify([...ls.m]), was);
  assert.equal(CP.gameOf(s, s.state().over, {kind: "again"}), null, "it is not recorded");
  assert.ok(CP.gameOf(s, s.state().over, null), "the same end in a real game is");
  s.dispose(); ls.removeItem(S.SAVE_KEY);
  const real = S.openLocal({query: {pace: "0", search: "0"}, resume: AG.cut(rec, ms[2].i)}, env); real.save(null); assert.ok(S.readSave(env), "a resumed game still saves"); real.dispose(); S.clearSave(env);
});
test("the same play is the same game; another play is answered as it was played", () => {
  const {rec} = GAMES[1], ms = AG.choices(rec, env), m = ms[Math.floor(ms.length / 2)];
  const run = pick => { const s = open(AG.cut(rec, m.i)); s.start(); let i = m.i;
    if(pick) assert.equal(s.submit(pick), null); else for(; i < rec.actions.length && !s.state().over; i++) if(rec.actions[i].s === 0) assert.equal(s.submit(rec.actions[i].a), null, "move " + i);
    const out = {hash: hash(s.state()), n: s.replay().actions}; s.dispose(); return out; };
  assert.equal(run(null).hash, hash(GAMES[1].end), "played as it was, it ends as it did");
  const other = J.moves(m.state, 0).find(a => a.t !== "concede" && !AG.sameIn(m.state, a, m.acts.you)), o = run(other);
  assert.deepEqual(o.n[m.i].a, other); assert.deepEqual(o.n.slice(0, m.i), rec.actions.slice(0, m.i));
});
test("only a seat apart may open a finished game, and only when it is asked to", () => {
  const {rec} = GAMES[0];
  assert.throws(() => open(rec), /already over/); assert.throws(() => S.openLocal({query: {}, resume: rec, ended: true}, env), /already over/);
  const s = open(rec, {ended: true}); assert.ok(s.state().over); assert.equal(s.replay().actions.length, rec.actions.length); s.dispose();
});
test("a game picked up part way hands its first steps over once: the notepad begins at turn 1", () => {
  const {rec} = GAMES[0], n = 60, s = open(AG.cut(rec, n)), past = s.past();
  assert.equal(past.length, n); assert.deepEqual(past.map(x => x.action), rec.actions.slice(0, n).map(x => x.a)); assert.equal(hash(past[n - 1].next), hash(s.state()));
  let p = PAD.empty(past[0].prev.sides.map(x => x.hp)); past.forEach(x => { p = PAD.record(p, x, 0); }); assert.deepEqual(PAD.finals(p), s.state().sides.map(x => x.hp));
  assert.deepEqual(s.past(), [], "once"); s.dispose();
});
test("both tries are read at the same moment: the end of the end of the player's own turn", () => {
  for(const {rec, end} of GAMES){
    for(const m of AG.choices(rec, env)){
      const u = AG.untilOf(diff(m)); assert.equal(u, m.mine ? m.turn : m.turn + 1);
      const f = AG.firstMark(rec, u, env); assert.ok(f);
      if(f.over) assert.deepEqual(f.life, end.sides.map(x => x.hp)); else assert.equal(f.turn, u + 1);
    }
    /* the first try, replayed as the second, compares equal to itself */
    const m = AG.choices(rec, env)[3], d = diff(m), t = AG.track(d, env); let g = m.state, seen = 0;
    for(const x of rec.actions.slice(m.i)){ const next = J.reduce(g, x.a, x.s).state; t.step({seat: x.s, action: x.a, prev: g, next}); g = next; if(t.see(g)){ seen++; assert.deepEqual(t.both, AG.firstMark(rec, AG.untilOf(d), env)); } }
    assert.equal(seen, 1, "said once"); assert.ok(AG.same(t.act, m.acts.you)); assert.ok(AG.moveOf(t, d, env).same);
  }
  assert.equal(AG.firstMark({...GAMES[0].rec, actions: [{s: 0, a: {t: "play", uid: "none"}}]}, 3, env), null, "a record the rules refuse has no mark");
});
test("a payment opened and taken back is no choice; the one that follows is", () => {
  let hit = 0;
  for(const {rec} of GAMES) for(const m of AG.choices(rec, env)){
    const a = J.moves(m.state, 0).filter(x => x.t === "play").find(x => { const o = J.reduce(m.state, x, 0); return !o.error && J.pendingOf(o.state) && !J.reduce(o.state, {t: "payCancel"}, 0).error; });
    if(!a) continue; hit++;
    const t = AG.track(diff(m), env), g1 = J.reduce(m.state, a, 0).state, g2 = J.reduce(g1, {t: "payCancel"}, 0).state;
    t.step({seat: 1, action: {t: "pass"}, prev: m.state, next: m.state}); assert.equal(t.act, null, "the foe's move is not mine");
    t.step({seat: 0, action: a, prev: m.state, next: g1}); assert.equal(t.act, a);
    t.step({seat: 0, action: {t: "payCancel"}, prev: g1, next: g2}); assert.equal(t.act, null);
    t.step({seat: 0, action: {t: "pass"}, prev: g2, next: g2}); assert.equal(t.act.t, "pass"); assert.equal(t.from, g2);
    /* a payment for a LATER card taken back does not undo the choice already made */
    t.step({seat: 0, action: a, prev: g2, next: g1}); t.step({seat: 0, action: {t: "payCancel"}, prev: g1, next: g2}); assert.equal(t.act.t, "pass");
  }
  /* nor does one taken back after the choice itself was paid for */
  const st = {pending: null}, pay = {pending: {seat: 0}}, on = {...env, DawnJudge: {pendingOf: g => g.pending}}, t = AG.track({turn: 3, mine: true, acts: {}}, on), go = (a, prev, next) => t.step({seat: 0, action: a, prev, next});
  go({t: "play", uid: 1}, st, pay); go({t: "payConfirm"}, pay, st); go({t: "play", uid: 2}, st, pay); go({t: "payCancel"}, pay, st); assert.equal(t.act && t.act.uid, 1);
  assert.ok(hit > 3, "real payments were taken back: " + hit);
});
test("the words: how each game ended, and what this try changed", () => {
  const m = (life, winner, how, turn) => ({turn: turn || 9, life, over: {winner, how}});
  assert.deepEqual(AG.ending(m([4, 0], 0, "life"), "Kayo"), {kind: "won", line: "You won on turn 9, 4 life to 0"});
  assert.deepEqual(AG.ending(m([0, 6], 1, "life"), "Kayo"), {kind: "lost", line: "Kayo won on turn 9, 0 life to 6"});
  assert.equal(AG.ending(m([12, 13], 1, "concession"), "Kayo").line, "You conceded on turn 9, 12 life to 13"); assert.equal(AG.ending(m([3, 3], null, "stalemate"), "Kayo").kind, "drew");
  const at = (a, b) => ({turn: 5, life: [a, b], over: null}), say = (a, b) => AG.changed(a, b, "Kayo");
  assert.equal(say(at(12, 20), at(15, 18)), "This time: 3 more life for you, 2 less life for Kayo."); assert.equal(say(at(12, 20), at(11, 20)), "This time: 1 less life for you.");
  assert.equal(say(at(12, 20), at(12, 20)), "The life totals came out the same."); assert.match(say(m([0, 6], 1), at(3, 3)), /already over/); assert.equal(say(null, at(1, 1)), null);
  const w = CO.wordsOf(AG.asCall({you: "Don't block"}), "Fault Line resolves"); assert.equal(w.k, "Last time"); assert.equal(w.line, "Don't block"); assert.ok(!("k" in CO.wordsOf({line: "Pass", why: "x"})), "the Coach keeps its own name");
});
test("two games on one paper: one scale for both, and each stops at its own last turn", () => {
  const pad = (turn, es) => { const p = PAD.empty([20, 20]); p.turn = turn; let t = 20; es.forEach(([n, d]) => { t += d; p.seats[0].push({turn: n, delta: d, total: t, source: "x"}); }); return p; };
  const long = pad(12, [[2, 5], [4, -9]]), short = pad(6, [[4, -9]]), L = PAD.lifeLine(long, 12, short), G = PAD.lifeLine(short, 0, long);
  assert.equal(L.top, 25); assert.equal(G.top, 25); assert.equal(L.seats[0].at(-1).x, 1); assert.equal(G.seats[0].at(-1).x, .5);
  assert.equal(L.seats[0][3].x, G.seats[0][1].x, "turn 4 stands in one place"); assert.deepEqual([L.turns, G.turns], [12, 6]);
  assert.deepEqual(PAD.lifeLine(long, 12), PAD.lifeLine(long, 12, null), "alone, a line is what it was");
});

/* ---- one choice, read off the record (these stood with the Review until v9.33) ---- */
test("a move said two ways is the same move: the board leaves out a play from the hand and an attack at the hero", () => {
  assert.ok(AG.same({t: "play", uid: 3, from: "hand", target: "hero"}, {t: "play", uid: 3}));
  assert.ok(AG.same({t: "play", uid: 3, from: "hand"}, {from: "hand", uid: 3, t: "play"}));
  assert.ok(!AG.same({t: "play", uid: 3}, {t: "play", uid: 4}));
  assert.ok(!AG.same({t: "play", uid: 3}, {t: "play", uid: 3, from: "arsenal"}));
  assert.ok(!AG.same({t: "defend", uid: 9}, {t: "pass"}));
  assert.ok(!AG.same(null, {t: "pass"}));
});

test("the choices are the player's own real ones: seat 0, the move theirs, no cost being paid, more than one move legal", () => {
  const ms = AG.choices(GAMES[0].rec, env);
  assert.ok(ms.length >= 10, "a whole game holds real choices (" + ms.length + ")");
  for(const m of ms){
    assert.strictEqual(GAMES[0].rec.actions[m.i].s, 0);
    assert.strictEqual(J.waitingOn(m.state), 0);
    assert.ok(!J.pendingOf(m.state), "no choice is counted while a cost is being paid");
    assert.ok(J.moves(m.state, 0).length > 1);
    assert.strictEqual(m.acts.you, GAMES[0].rec.actions[m.i].a);
  }
});

test("J86, J87 (v8.66): a gear's ability said two ways, and two copies of one card in the hand, are one choice; other cards stay apart", () => {
  const card = (uid, name, pitch) => ({uid, name, pitch});
  const g = {sides: [{hand: [card(22, "Stroke of Foresight", 1), card(32, "Stroke of Foresight", 1), card(40, "Stroke of Foresight", 3)], arsenal: card(50, "Stroke of Foresight", 1)}, {}]};
  assert.ok(AG.sameIn(g, {t: "activate", uid: "gp52"}, {t: "activate", uid: 52}), "the page's gp52 and the AI's 52 are one activation");
  assert.ok(!AG.sameIn(g, {t: "activate", uid: "gp52"}, {t: "activate", uid: 53}));
  assert.ok(AG.sameIn(g, {t: "defend", uid: 32}, {t: "defend", uid: 22}), "two red copies in the hand: one block");
  assert.ok(!AG.sameIn(g, {t: "defend", uid: 32}, {t: "defend", uid: 40}), "a red and a blue copy stay apart");
  assert.ok(!AG.sameIn(g, {t: "play", uid: 22}, {t: "play", uid: 50, from: "arsenal"}), "the hand and the arsenal stay apart");
  assert.ok(!AG.sameIn(g, {t: "defend", uid: 22}, {t: "pass"}));
});

test("J89 (v8.66): a pass while the player may block reads \"Don't block\"; a pass anywhere else stays \"Pass\"", () => {
  const ms = AG.choices(GAMES[0].rec, env);
  const blockAt = ms.find(m => (J.moves(m.state, 0) || []).some(a => a.t === "defend"));
  const elsewhere = ms.find(m => m.mine && !(J.moves(m.state, 0) || []).some(a => a.t === "defend"));
  assert.ok(blockAt && elsewhere, "the record holds both kinds of moment");
  assert.match(AG.passWords(env, blockAt.state, {t: "pass"}, "Pass"), /^Don't block/);
  assert.equal(AG.passWords(env, elsewhere.state, {t: "pass"}, "Pass"), "Pass");
  assert.equal(AG.passWords(env, blockAt.state, {t: "defend", uid: 1}, "Block with X"), "Block with X");
});

test("J93 (v8.67): a concede is never a choice to sit down at again; the moves before it still are", () => {
  /* the GAMES[0].rec game cut at its 40th own move, then the player concedes there */
  const cut = [];
  let mine = 0;
  for(const x of GAMES[0].rec.actions){ if(x.s === 0 && ++mine > 40) break; cut.push(x); }
  const rec = {...GAMES[0].rec, actions: cut.concat([{s: 0, a: {t: "concede"}}])};
  const ms = AG.choices(rec, env);
  assert.ok(ms.length > 0, "the moves before the concede are still choices");
  assert.ok(ms.every(m => m.acts.you.t !== "concede"), "the concede is not one of the player's choices");
  assert.strictEqual(ms[ms.length - 1].i < rec.actions.length - 1, true);
});
