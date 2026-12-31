/* THE COUNT (A1, ui/tally.js, v9.33; docs/AFTER-THE-GAME.md §3 and §7). "A number that is wrong once is never believed again", so the books are held
   to the point over a game of every hero, for each seat and each turn: sent = got through + blocked + prevented + past zero + taken by an ally, and the
   life lost is the pad's. Then each term is sabotaged, and the game the mock was drawn from gives the mock's figures (those were counted by a
   throwaway probe before this file was written, so the two readings are independent). */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), PLAY = require("../tools/selfplay.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG});
const J = env.DawnJudge, SP = env.DawnSparring, H = env.HEROES.map(h => h.k);

function game(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env);
  while(!g.over && rec.actions.length < 4000){ const s = J.waitingOn(g), a = SP.act(g, s), o = J.reduce(g, a, s); assert.ok(!o.error, o.error); rec.actions.push({s, a}); g = o.state; }
  assert.ok(g.over, hero + " against " + foe + " never ended"); return {rec, end: g};
}
const GAMES = H.flatMap((h, i) => [[h, H[(i + 1) % H.length], "tally-a" + i, i % 2], [h, H[(i + 6) % H.length], "tally-b" + i, (i + 1) % 2]]).map(x => game(...x));
const COUNTS = GAMES.map(x => T.count(x.rec, env)), KEYS = ["sent", "through", "blocked", "prevented", "past", "ally"];
/* every way one game's books can be wrong */
function faults(c, x){
  const out = [], hp = AG.dealt(x.rec, env).sides.map(s => s.hp), who = x.rec.hero + "/" + x.rec.foe;
  const say = (ok, m) => { if(!ok) out.push(who + ": " + m); };
  for(const t of c.turns) t.seat.forEach((q, s) => say(q.sent === q.through + q.blocked + q.prevented + q.past + q.ally, "turn " + t.turn + " seat " + s + " " + JSON.stringify(q)));
  let life = hp.slice();
  for(const t of c.turns){ [0, 1].forEach(s => { life[s] += (t.gained || [0, 0])[s] - (t.own || [0, 0])[s] - t.seat[1 - s].through; }); say(life.join() === t.life.join(), "turn " + t.turn + " ends at " + t.life + ", the count says " + life); life = t.life.slice(); }
  [0, 1].forEach(s => { const q = c.seats[s], f = c.seats[1 - s], rows = Object.values(q.rows), sum = k => rows.reduce((a, r) => a + r[k], 0);
    say(c.loose[s] === 0, "life nobody announced: " + c.loose[s]); say(hp[s] - x.end.sides[s].hp === f.through + q.own - q.gained, "seat " + s + "'s life against the pad's");
    say(q.sent === q.through + f.blocked + f.prevented + q.past + q.ally, "seat " + s + " in all");
    for(const k of KEYS.slice(0, 4)) say(sum(k) === q[k] , "seat " + s + "'s cards add up to " + sum(k) + " " + k + ", the seat to " + q[k]);
    for(const k of ["sent", "through", "past", "ally"]) say(c.turns.reduce((a, t) => a + t.seat[s][k], 0) === q[k], "seat " + s + "'s turns and its " + k);
    say(q.used === q.played + q.pitched + q.blockedWith + q.spent, "seat " + s + "'s cards used"); say(!q.rows.Something, "a card with no name"); });
  return out;
}

test("the books balance to the point: every hero, both seats, every turn, and every card's row", () => {
  assert.ok(GAMES.length >= 34); const bad = COUNTS.flatMap((c, i) => faults(c, GAMES[i])); assert.deepEqual(bad.slice(0, 5), []);
  /* and the games held what can go wrong: a prevention, arcane, a blow past zero, a cost in life, a gain */
  const all = k => COUNTS.reduce((a, c) => a + c.seats[0][k] + c.seats[1][k], 0); for(const k of ["prevented", "arcane", "past", "own", "gained", "ally", "pitched", "spent", "lost"]) assert.ok(all(k) > 0, "no game of these had any " + k);
  assert.equal(COUNTS.reduce((a, c, i) => a + (GAMES[i].end.over.how === "life" ? 0 : c.waits), 0), 0, "arcane damage was asked about and never answered");
});
test("a listener left out is caught: each kind of record the engine sends, dropped, breaks the books", () => {
  const EAR = env.DawnEffects.EAR, own = Object.getOwnPropertyDescriptor(EAR, "fn");
  for(const k of ["atk", "dmg", "took", "lose", "debt", "gain", "stop"]){
    let fn = null, cut = 0; Object.defineProperty(EAR, "fn", {configurable: true, get: () => fn && (e => { if(e.k === k){ cut++; return; } fn(e); }), set: v => { fn = v; }});
    let bad = 0; try { for(let i = 0; i < GAMES.length && !bad; i++) bad = faults(T.count(GAMES[i].rec, env), GAMES[i]).length; } finally { Object.defineProperty(EAR, "fn", own); }
    assert.ok(cut > 0, "no game of these sent a " + k); assert.ok(bad > 0, "the books balance without " + k);
  }
  assert.equal(EAR.fn, null);
});
test("nobody listens to a live game: the listener is off outside the count, even when the count throws", () => {
  const EAR = env.DawnEffects.EAR; assert.equal(EAR.fn, null);
  assert.throws(() => T.count({...GAMES[0].rec, actions: GAMES[0].rec.actions.slice(0, 9).concat({s: 0, a: {t: "play", uid: "none"}})}, env), /could not be replayed \(move 10\)/); assert.equal(EAR.fn, null);
});
test("the count changes nothing: the game it dealt again is the game that was played", () => {
  COUNTS.forEach((c, i) => assert.equal(env.DawnWire.hash(c.end), env.DawnWire.hash(GAMES[i].end)));
});
test("the mock's game gives the mock's figures (Fai against Dash, seed 124, the search in both seats)", () => {
  /* the game of the mock, move for move as v9.82 played it: the figures are a promise about that game, not about how Fai plays today */
  const R = require("./helpers/roads.js"), road = R.of("mock"), g = R.deal(road), actions = road.acts.map(x => ({s: x[0], a: x[1]})), r = {game: R.walk("mock")}, c = T.count({actions}, env, g), [f, d] = c.seats, one = x => Math.round(x * 10) / 10;
  assert.deepEqual([c.over.winner, c.turn, c.life, c.loose], [0, 11, [1, 0], [0, 0]]);
  assert.deepEqual([one(f.through / f.turns), one(d.through / d.turns)], [3.3, 3.8]); assert.deepEqual([one(f.sent / f.turns), one(d.sent / d.turns)], [9, 7]);
  assert.deepEqual([f.blocked, d.blocked], [16, 33]); assert.deepEqual([f, d].map(s => one(T.per(T.worth(s), s.used))), [2.5, 3]);
  assert.deepEqual([0, 1].map(s => { const l = T.left(r.game, s, env); return [l.damage, l.cards]; }), [[47, 22], [82, 20]]);
  assert.deepEqual(c.turns.map(t => [t.turn, t.who, t.seat[t.who].through, t.seat[t.who].blocked]), [[1,0,4,2],[2,1,14,4],[3,0,10,0],[4,1,4,6],[5,0,0,6],[6,1,0,3],[7,0,2,6],[8,1,1,3],[9,0,3,12],[10,1,0,0],[11,0,1,7]]);
  const p = f.rows["Phoenix Flame"]; assert.deepEqual([p.attacks, p.sent, p.extra], [3, 5, 5], "it prints 0; bonuses made it 5"); assert.deepEqual([f.rows["Scar for a Scar"].sent, f.rows["Cinderskin Devotion"].blocked], [8, 6]);
});
test("Blood debt is its owner's cost, never the opponent's damage", () => {
  let seen = 0; COUNTS.forEach((c, i) => c.seats.forEach((q, s) => { if(q.own){ seen++; assert.ok(!Object.values(c.seats[1 - s].rows).some(r => /blood debt/i.test(r.name))); } })); assert.ok(seen);
});
test("a card used is one its owner used: what the opponent took is lost, and gear and weapons use up none", () => {
  for(const c of COUNTS) for(const q of c.seats) for(const r of Object.values(q.rows)) for(const k of ["sent", "through", "extra", "blocked", "prevented", "gained", "played", "blocks", "pitched", "spent", "lost"]) assert.ok(Number.isInteger(r[k]) && r[k] >= 0, r.name + " " + k + " " + r[k]);
  COUNTS.forEach((c, i) => c.seats.forEach((q, s) => { const w = (GAMES[i].end.sides[s].gear || []).filter(x => x.power > 0); w.forEach(x => { const r = q.rows[T.plain(x.name)]; if(r) assert.equal(r.played + r.pitched + r.spent, 0, x.name); }); }));
});
test("each turn's place to play from is the player's own first choice of it", () => {
  COUNTS.slice(0, 6).forEach((c, i) => { const all = AG.choices(GAMES[i].rec, env); for(const t of c.turns){ const first = all.filter(x => x.turn === t.turn)[0]; assert.equal(t.at ? t.at.i : null, first ? first.i : null); if(t.at){ assert.equal(t.at.turn, t.turn); assert.ok(t.at.you.length > 2 && !/uid|undefined|null|\{/.test(t.at.you)); } } });
  assert.ok(COUNTS.some(c => c.turns.some(t => t.at)));
});
test("several blows in one moment: the last hit is the one that did it, and nobody ever had less than 0 life (J391)", () => {
  const M = require("../ui/moments.js"), x = game("viseraibw", "viserai", "neg-2", 0), c = T.count(x.rec, env), hits = c.turns.flatMap(t => t.hits);
  assert.ok(hits.filter(h => h.past && !h.through).length >= 2, "this game must end with blows on a hero already at 0"); assert.ok(hits.every(h => h.hp >= 0), JSON.stringify(hits.map(h => h.hp).filter(n => n < 0)));
  const last = M.momentsOf(c, "Zed").find(m => m.k.includes("The last hit")); assert.match(last.say, /had [1-9]\d* life left/);
});
