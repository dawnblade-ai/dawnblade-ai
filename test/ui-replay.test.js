/* A2, THE REPLAY (ui/replay.js, v9.34): a finished game watched again on the real table. Held here, headless, over three real games (six heroes):
   every stop shows the very state the record's own moves make, whether it was reached forward, backward or by a jump; a step on is told move by
   move and a jump in silence; every choice of the player's is a stop and no payment is; nobody can make a move in it, and nothing on the phone
   changes; an open hand is the other side as its owner sees it. The page itself is tools/ui-replay-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), PAD = require("../ui/pad.js"), RP = require("../ui/replay.js");

const mem = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), get length(){ return m.size; }, key: i => [...m.keys()][i], m}; };
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUIPad: PAD, localStorage: mem()});
const J = env.DawnJudge, SP = env.DawnSparring, V = env.DawnView, hash = env.DawnWire.hash;

function record(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env); const at = [hash(g)], states = [g];
  while(!g.over && rec.actions.length < 4000){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}), o = J.reduce(g, a, s); assert.ok(!o.error, o.error); rec.actions.push({s, a}); g = o.state; at.push(hash(g)); states.push(g); }
  assert.ok(g.over); return {rec, at, states};
}
const GAMES = [record("bravo", "dorinthea", "a2a", 0), record("viserai", "kayo", "a2b", 1), record("iyslander", "dash", "a2c", 0)];

test("every stop is the record's own position: forward, backward and by a jump", () => {
  for(const {rec, at} of GAMES){
    const s = RP.reel(rec, env), t = s.tape, n = s.last(), here = why => assert.equal(hash(s.state()), at[s.pos()], rec.hero + " " + why + " at " + s.pos());
    assert.equal(t.n, rec.actions.length); assert.equal(s.pos(), 0); here("start");
    while(s.on()) here("on"); assert.equal(s.at(), n); assert.equal(s.pos(), t.n); assert.ok(s.state().over, "the last stop is the end of the game"); assert.equal(s.on(), false);
    for(let k = n - 1; k >= 0; k--){ assert.equal(s.go(k), true); here("back"); }
    for(const k of [n, 3, n >> 1, (n >> 1) + 1, 1, n - 1, 0]){ s.go(k); here("jump"); }
    assert.equal(s.go(0), false, "where it stands is no jump"); s.go(1e6); assert.equal(s.at(), n); s.go(-4); assert.equal(s.at(), 0);
    /* a jump, then a step: the step is made from where the jump stood */
    s.go(n >> 1); s.on(); here("on after a jump"); s.dispose();
  }
});
test("a stop is worth standing at: every choice of the player's, never inside a payment, and never two with nothing between them", () => {
  for(const {rec, states} of GAMES){
    const t = RP.tape(rec, env), mine = AG.choices(rec, env).filter(c => c.acts.you.t !== "pass").map(c => c.i), on = new Set(t.stops);
    assert.ok(mine.length > 8); mine.forEach(i => assert.ok(on.has(i) , rec.hero + ": the choice at " + i));
    t.stops.slice(1, -1).forEach(p => assert.ok(!J.pendingOf(states[p]), "stop " + p + " is not inside a payment"));
    assert.ok(t.stops.every((p, k) => !k || p > t.stops[k - 1])); assert.equal(t.stops[0], 0); assert.equal(t.stops[t.stops.length - 1], t.n);
    assert.ok(t.stops.length < t.n * .75, "passes and payments are run through: " + t.stops.length + " stops for " + t.n + " moves");
    assert.ok(t.stops.length > t.turns.length * 2, "and a turn is more than its two ends");
  }
});
test("turns: one on, one back, and back again from inside one; the line runs from its first move to its last", () => {
  const {rec, states} = GAMES[1], s = RP.reel(rec, env), t = s.tape;
  assert.deepEqual(t.turns.map(x => x.turn), [...new Set(states.map(g => g.turn | 0))], "every turn of the game, once"); t.turns.forEach(x => assert.equal(x.who, states[x.at].turnPlayer));
  for(let i = 1; i < t.turns.length; i++){ s.turnOn(); assert.equal(s.turn(), i); assert.equal(s.at(), RP.firstStop(t, i)); assert.equal(RP.lastStop(t, i - 1), s.at()); }
  s.turnOn(); assert.equal(s.at(), s.last()); s.turnBack(); assert.equal(s.at(), RP.firstStop(t, t.turns.length - 1), "from inside a turn: to its start"); s.turnBack(); assert.equal(s.turn(), t.turns.length - 2, "from its start: the one before");
  assert.ok(t.xs.every((x, k) => x >= 0 && x <= 1 && (!k || x >= t.xs[k - 1]))); assert.equal(t.xs[0], 0); assert.equal(t.xs[t.xs.length - 1], 1);
  t.xs.forEach((x, k) => assert.equal(t.xs[RP.stopNear(t, x)], x, "a finger on a stop is that stop"));
  for(const i of [0, 1]){ const d = RP.lifePath(t, i), y = d.match(/V([\d.]+)/g).map(v => +v.slice(1)), top = Math.max(...t.life.map(v => Math.max(...v)));
    assert.match(d, /^M0 [\d.]+(H[\d.]+V[\d.]+)+H1000$/); assert.equal(y[y.length - 1].toFixed(1), (100 - 100 * Math.max(0, t.end.sides[i].hp) / top).toFixed(1), "the line ends at the life the game ended at");
    /* another table of a tournament: nothing past the place that was watched (J576) */
    const cut = p => RP.lifePath(t, i, p); assert.equal(cut(t.n), d); assert.match(cut(0), /^M0 [\d.]+H0$/); for(const p of t.turns.map(x => x.at)){ const c = cut(p), x = c.match(/H([\d.]+)/g).map(v => +v.slice(1)); assert.ok(d.startsWith(c.replace(/H[\d.]+$/, ""))); assert.ok(x.every(v => v <= +(1000 * RP.xOf(t, p)).toFixed(1))); } }
});
test("J591: the line of a game you do not know the end of does not say how long it is", () => {
  for(const {rec} of GAMES){ const t = RP.tape(rec, env), n = t.turns.length, last = t.stops[t.stops.length - 1]; let was = 0;
    t.turns.forEach((x, i) => { const s = RP.scaleOf(t, x.at); assert.ok(s >= 6 && s % 2 === 0 && s >= was && s - was <= (was ? 2 : 6), "six, and then two at a time"); assert.ok(s > i + 1, "there is always room for one more turn"); was = s;
      /* the same number for a game of any length */
      assert.equal(s, RP.scaleOf({...t, turns: t.turns.slice(0, i + 1), stops: t.stops.concat(last + 9)}, x.at)); });
    assert.equal(RP.scaleOf(t, last), n, "and once its end was seen, the whole game"); }
});
test("a step on is told move by move, a jump in silence", () => {
  const {rec} = GAMES[0], s = RP.reel(rec, env); let told = [], jumps = [], drawn = 0;
  s.onStep(x => told.push(x)); s.onJump(x => jumps.push(x)); s.subscribe(() => drawn++);
  while(s.on()); assert.deepEqual(told.map(x => ({s: x.seat, a: x.action})), rec.actions, "every move of the record, in order"); assert.equal(jumps.length, 0); assert.equal(drawn, s.last());
  told.forEach((x, i) => { if(i) assert.equal(x.prev, told[i - 1].next); });
  told = []; s.go(5); assert.equal(told.length, 0); assert.equal(jumps.length, 1); const J5 = jumps[0]; assert.equal(J5.length, s.pos() - s.tape.turns[s.turn()].at, "and it hands over what this turn had played"); if(J5.length) assert.equal(J5[J5.length - 1].next, s.state());
});
test("IT IS NOT A GAME: nobody holds the move, no move is taken, and nothing on the phone changes", () => {
  const ls = globalThis.localStorage = env.localStorage, {rec} = GAMES[2], was0 = JSON.stringify(rec);
  ls.setItem(S.SAVE_KEY, "somebody's game in progress"); ls.setItem(S.LAST_KEY, "the last heroes"); const was = JSON.stringify([...ls.m]);
  const s = RP.reel(rec, env); s.start(); assert.equal(s.save, undefined, "no slot"); assert.equal(s.replay, undefined, "no record of its own"); assert.equal(s.networked, undefined);
  do { const h = hash(s.state()), c = s.choice(); assert.equal(s.holder(), null); if(c){ assert.equal(s.legal(c.acts.you), RP.WHY); assert.equal(s.submit(c.acts.you), RP.WHY); } assert.equal(s.submit({t: "pass"}), RP.WHY); assert.equal(s.submit({t: "concede"}), RP.WHY); assert.equal(hash(s.state()), h); } while(s.on());
  s.dispose(); assert.equal(JSON.stringify([...ls.m]), was); assert.equal(JSON.stringify(rec), was0, "and the record is the same bytes");
});
test("Play from here: offered where the next move was the player's own choice, and it is the seat Look back would give", () => {
  for(const {rec} of GAMES){
    const s = RP.reel(rec, env), all = new Map(AG.choices(rec, env).map(c => [c.i, c])); let n = 0;
    do { const c = s.choice(), w = all.get(s.pos()); assert.equal(!!c, !!w, "at " + s.pos()); if(c){ n++; const {state, ...rest} = w; assert.deepEqual(c, rest); } } while(s.on());
    assert.ok(n > 8); assert.equal(s.choice(), null, "nothing to choose after the end"); s.dispose();
  }
});
test("the open hand is the other side exactly as its owner sees it, and shut it is backs", () => {
  const {rec} = GAMES[0], s = RP.reel(rec, env); let seen = 0, backs = 0; const shut = RP.eyes(false, env), both = RP.eyes(true, env);
  do { const g = s.state(), a = shut(g, 0), b = both(g, 0); assert.deepEqual(a, V.view(g, 0), "shut: the seat's own view, whole"); assert.deepEqual(b.sides[0], a.sides[0]);
    assert.deepEqual(b.sides[1], V.view(g, 1).sides[1]); const names = b.sides[1].hand.map(c => c && c.name); assert.deepEqual(names, g.sides[1].hand.map(c => c.name)); seen += names.length;
    backs += a.sides[1].hand.filter(c => c && c.hidden).length;
  } while(s.on());
  assert.ok(seen > 40); assert.ok(backs > 40, "shut, their hand is backs");
});
test("the pad at a stop is the game's own pad as it stood then", () => {
  const {rec, states} = GAMES[0], s = RP.reel(rec, env); let pad = PAD.empty([states[0].sides[0].hp, states[0].sides[1].hp]); const at = [pad];
  rec.actions.forEach((x, i) => at.push(pad = PAD.record(pad, {seat: x.s, action: x.a, prev: states[i], next: states[i + 1]}, 0)));
  for(const k of [0, 4, s.last() >> 1, s.last()]){ s.go(k); assert.deepEqual(s.pad(), at[s.pos()]); }
});
test("a record the rules refuse is said to be so, never half shown", () => {
  const {rec} = GAMES[0]; assert.throws(() => RP.tape({...rec, actions: [{s: 0, a: {t: "play", uid: "nobody's"}}, ...rec.actions]}, env), /move 1 of \d+ is not allowed here/);
});
