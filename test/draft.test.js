/* test/draft.test.js — THE HERO DRAFT (B7a; engine/draft.js, docs/MULTIPLAYER.md 4.3): twelve words in one order, a secret choice, and a computer that drafts.
   What it promises: whose step it is is read and never stored; a word said twice changes nothing; nobody runs out of heroes to pick; a choice cannot be answered,
   changed or made up; and the computer says only what may be said, the same each time it is asked. */
const test = require("node:test"), assert = require("node:assert/strict");
const D = require("../engine/draft.js"), R = require("../engine/rng.js"), T = require("../data/matchups.js"), S = require("../tools/selfplay.js");
const POOL = S.W.HEROES.map(h => h.k), seeded = n => { let r = R.make(n); return () => { const x = R.next(r); r = x.rng; return x.v; }; };
const start = (winner, pool) => D.newDraft({pool: pool || POOL, winner: winner || 0});
const say = (s, seat, x) => { const r = D.reduce(s, D.word(s, seat, x)); assert.equal(r.error, null, r.error && r.error.why); return r.state; };
const now = (s, x) => say(s, D.waitingOn(s)[0], x), no = (s, m, re) => { const r = D.reduce(s, m); assert.ok(r.error, "refused"); assert.equal(r.state, s, "and the state is as it was"); if(re) assert.match(r.error.why, re); return r.error; };
/* the two calls, four bans and six picks a list gives */
const run = (s, xs) => xs.reduce(now, s);
const FULL = ["play-first", "draft-second", "kayo", "prism", null, "briar", "fai", "dash", "azalea", "fai", "bravo", "lyath"];
/* a whole draft by the computer: [state, words said, the final choice's messages] */
function computer(seed, winner, pool, act){
  let s = start(winner, pool), rng = R.make(seed); const said = [], put = m => { const r = D.reduce(s, m); assert.equal(r.error, null, JSON.stringify(m) + " " + (r.error && r.error.why)); s = r.state; said.push(m); };
  while(s.log.length < D.WORDS.length){ const seat = D.waitingOn(s)[0], a = (act && act[seat] || D.draftAct)(s, seat, T, rng); rng = a.rng; put(D.word(s, seat, a.x)); }
  const c = [0, 1].map(seat => { const a = (act && act[seat] || D.draftAct)(s, seat, T, rng); rng = a.rng; return D.chooseFor(seat, a.x, seeded(seed * 2 + seat)); }); put(c[0].seal); put(c[1].seal); put(c[1].open); put(c[0].open);
  return {s, said};
}

test("the order: the winner calls, the other one calls, four bans and six picks in turns, a choice", () => {
  let s = start(1); const seen = []; for(const x of FULL){ const st = D.stepOf(s); assert.deepEqual(D.waitingOn(s), [st.seat]); assert.deepEqual(D.legal(s, 1 - st.seat), []); seen.push(st.k[0] + st.seat); s = now(s, x); }
  assert.equal(seen.join(" "), "c1 c0 b1 b0 b1 b0 p1 p0 p1 p0 p1 p0"); assert.deepEqual(D.banned(s), ["kayo", "prism", "briar"], "a ban let go takes nobody"); assert.deepEqual(D.holds(s, 1), ["fai", "azalea", "bravo"]); assert.deepEqual(D.holds(s, 0), ["dash", "fai", "lyath"]); assert.equal(D.mirrors(s, 0), 1); assert.equal(D.mirrors(s, 1), 0);
  assert.equal(D.stepOf(s).k, "choice"); assert.deepEqual(D.waitingOn(s), [0, 1]); assert.equal(D.result(s), null);
});
test("one flip, two levers: the winner chooses who starts the game, the other one who starts the draft, and nobody holds both", () => {
  assert.deepEqual(D.legal(start(0), 0), ["play-first", "play-second"]); assert.deepEqual(D.legal(now(start(0), "play-second"), 1), ["draft-first", "draft-second"]);
  const want = {"play-first draft-first": [1, 0], "play-first draft-second": [0, 0], "play-second draft-first": [1, 1], "play-second draft-second": [0, 1]};
  for(const [k, [drafts, plays]] of Object.entries(want)) for(const w of [0, 1]){ const [a, b] = k.split(" "), s = run(start(w), [a, b]); assert.equal(D.drafter(s), w ? 1 - drafts : drafts, k); assert.equal(D.starter(s), w ? 1 - plays : plays, k); assert.equal(D.stepOf(s).seat, D.drafter(s)); }
  assert.equal(D.starter(start(0)), null); const s = now(start(0), "play-first"); assert.equal(D.starter(s), 0, "the sides are known before the draft's order is"); assert.equal(D.drafter(s), null);
  for(const x of ["draft-first", "draft-second"]) no(start(0), D.word(start(0), 0, x), /who starts the game/); for(const x of ["play-first", "play-second"]) no(s, D.word(s, 1, x), /settled/); no(s, D.word(s, 1, "sleep"), /no such call/);
});
test("what may be picked: not a banned hero, not one you hold, and one of theirs once", () => {
  let s = run(start(0), ["play-first", "draft-second", "kayo", null, null, null]); no(s, D.word(s, 0, "kayo"), /banned/); no(s, D.word(s, 0, "nobody"), /not in this draft/); no(s, D.word(s, 0, null)); no(s, D.word(s, 0, undefined));
  s = run(s, ["fai", "fai", "dash"]); no(s, D.word(s, 1, "fai"), /hold that hero already/); assert.ok(!D.legal(s, 1).includes("dash") && D.legal(s, 1).includes("briar"), "one mirror each"); no(s, D.word(s, 1, "dash"), /one mirror/);
  s = now(s, "briar"); assert.ok(D.legal(s, 0).includes("briar"), "the other seat still has its own"); s = now(s, "briar"); assert.equal(D.mirrors(s, 0), 1);
  const b = run(start(0), ["play-first", "draft-second", "kayo"]); no(b, D.word(b, 1, "kayo"), /banned/); assert.equal(D.legal(b, 1)[0], null, "a ban may be let go"); assert.ok(!D.legal(b, 1).includes("kayo"));
});
test("a word said again changes nothing, one out of its place is refused, and neither seat speaks for the other", () => {
  let s = start(0); const said = []; for(const x of FULL){ const m = D.word(s, D.waitingOn(s)[0], x); said.push(m);
    no(s, {...m, seat: 1 - m.seat}, /other player/); no(s, {...m, n: m.n + 1}, /too early/); no(s, {...m, k: m.k === "ban" ? "pick" : "ban"}, /this is the time/); const r = D.reduce(s, m); s = r.state;
    for(const old of said){ assert.equal(no(s, JSON.parse(JSON.stringify(old))).dup, true); assert.ok(!no(s, {...old, x: "zzz"}, /filled/).dup); } }
  /* both phones, each with the words in the order they reached it and every one of them twice */
  for(const twice of [m => [m, m], m => [m]]) assert.deepEqual(said.flatMap(twice).reduce((x, m) => D.reduce(x, m).state, start(0)), s);
  for(const m of [null, 7, "draft", {}, {t: "hero"}, {t: "draft"}, {t: "draft", k: "pick", seat: 2, n: 0, x: "fai"}, {t: "draft", k: "call", seat: 0, n: -1, x: "play-first"}, {t: "draft", k: "call", seat: 0, n: 0.5, x: "play-first"}, {t: "draft", k: "call", seat: 0, n: 0, x: "play-first", auto: "yes"}]) no(start(0), m);
});
test("nobody runs dry: nine heroes are enough for every draft, and eight are not", () => {
  /* every way the six picks can go once four heroes are gone */
  const dry = n => { const pool = POOL.slice(0, n), s0 = {pool, winner: 0, log: [["call", 0, "play-first"], ["call", 1, "draft-second"]].concat(pool.slice(0, 4).map((h, i) => ["ban", i % 2, h])).map(([k, seat, x]) => ({k, seat, x})), seals: [null, null], open: [null, null]}; let bad = 0, ends = 0;
    (function go(s){ if(s.log.length === D.WORDS.length){ ends++; return; } const seat = D.waitingOn(s)[0], can = D.legal(s, seat); if(!can.length){ bad++; return; } for(const h of can) go(D.reduce(s, D.word(s, seat, h)).state); })(s0); return {bad, ends}; };
  const nine = dry(9), eight = dry(8); assert.equal(nine.bad, 0); assert.ok(nine.ends > 1000, String(nine.ends)); assert.ok(eight.bad > 0, "eight can run dry, so MIN_POOL is not one too many"); assert.equal(D.MIN_POOL, 9);
  assert.equal(start(0, POOL.slice(0, 8)), null); assert.ok(start(0, POOL.slice(0, 9))); assert.equal(D.newDraft({pool: POOL, winner: 2}), null); assert.equal(start(0, POOL.concat("fai")), null, "a hero twice"); assert.equal(start(0, POOL.slice(0, 9).concat("<b>")), null); assert.equal(D.newDraft(null), null);
});
test("the choice is made blind: sealed by both, then shown, and it can be neither early nor changed nor made up", () => {
  let s = run(start(0), FULL); const a = D.chooseFor(0, "fai", seeded(1)), b = D.chooseFor(1, "dash", seeded(2)), other = D.chooseFor(0, "azalea", seeded(3));
  no(run(start(0), FULL.slice(0, 11)), a.seal, /picks are not over/); no(s, a.open, /too early/); no(s, {...a.seal, c: "x"}, /no seal/); s = D.reduce(s, a.seal).state; assert.ok(!D.canOpen(s, 0)); no(s, a.open, /too early/); assert.equal(no(s, a.seal).dup, true); no(s, other.seal, /cannot change/); assert.deepEqual(D.waitingOn(s), [1]);
  s = D.reduce(s, b.seal).state; assert.ok(D.canOpen(s, 0) && D.canOpen(s, 1)); assert.deepEqual(D.legal(s, 0), ["fai", "azalea", "bravo"]); no(s, other.open, /not the hero that was sealed/); no(s, D.chooseFor(0, "lyath", seeded(1)).open, /not one of the three/); no(s, {...a.open, nonce: undefined}, /sealed/); no(s, {...a.open, seat: 1});
  const one = D.reduce(s, a.open).state; assert.equal(D.result(one), null); assert.equal(no(one, a.open).dup, true); const end = D.reduce(one, b.open).state; assert.deepEqual(D.result(end), {heroes: ["fai", "dash"], first: 0}); assert.deepEqual(D.waitingOn(end), []); assert.deepEqual(D.legal(end, 0), []);
  assert.deepEqual(D.reduce(D.reduce(s, b.open).state, a.open).state, end, "whoever shows first"); assert.equal(no(end, D.word(run(start(0), FULL.slice(0, 3)), 1, "fai")).dup, undefined); no(end, {t: "draft", k: "pick", n: 12, seat: 0, x: "gravy"}, /too early/);
  assert.ok(!JSON.stringify(a.seal).includes("fai"), "a seal says nothing of the hero");
});
test("silence: first and first, no ban, the most played hero that is still open", () => {
  let s = start(0); assert.equal(D.defaultFor(s, 0), "play-first"); assert.equal(D.defaultFor(s, 1), undefined, "nobody waits for them"); s = now(s, "play-first"); assert.equal(D.defaultFor(s, 1), "draft-first");
  s = now(s, "draft-second"); assert.equal(D.defaultFor(s, 0), null); s = run(s, ["kayo", null, null, null]); assert.equal(D.defaultFor(s, 0, ["kayo", "gone", "lyath", "fai"]), "lyath"); assert.ok(POOL.includes(D.defaultFor(s, 0))); assert.ok(POOL.includes(D.defaultFor(s, 0, [])));
  s = run(s, ["fai", "dash", "azalea", "bravo", "lyath", "gravy"]); assert.equal(D.defaultFor(s, 1, ["kayo", "fai", "gravy"]), "gravy"); const m = D.word(start(0), 0, "play-first", true); assert.equal(D.reduce(start(0), m).state.log[0].auto, 1, "the list says that it was the clock");
});
test("the table: a number for each pair that this game can deal, and the two sides of it agree", () => {
  assert.deepEqual(T.heroes.slice().sort(), POOL.slice().sort(), "a hero joined or left: node tools/matchups.js (its header), then --table"); assert.equal(T.w.length, POOL.length); assert.ok(T.games >= 800 && T.first > 30 && T.first < 70);
  T.w.forEach((r, i) => { assert.equal(r.length, POOL.length); r.forEach((v, j) => { assert.ok(Number.isInteger(v) && v >= 0 && v <= 100); assert.equal(v + T.w[j][i], 100, T.heroes[i] + " " + T.heroes[j]); }); assert.equal(r[i], 50); });
  const cell = (a, b, wins, games) => ({a, b, sa: {wins, draws: 0, games, first: {g: 0, w: 0}}, sb: {wins: games - wins, draws: 0, games, first: {g: 0, w: 0}}}), t = require("../tools/matchups.js").tableOf([{cells: {x: cell("a", "b", 6, 6), y: cell("a", "c", 3, 6), z: cell("b", "c", 0, 6)}, faults: {games: 18}}], ["c", "b", "a"]);
  assert.ok(t.w[2][1] > 80 && t.w[2][1] < 100, "six of six is no certainty: " + t.w[2][1]); assert.equal(t.w[1][2], 100 - t.w[2][1]); assert.ok(t.w[1][0] < 20);
});
test("mix: what a blind choice is worth, and how to make it", () => {
  const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 3), a + " is not " + b), rps = D.mix([[50, 0, 100], [100, 50, 0], [0, 100, 50]]); near(rps.v, 50); rps.p.forEach(p => near(100 * p, 33, 6)); near(D.mix([[70, 60], [40, 30]]).v, 60); assert.ok(D.mix([[70, 60], [40, 30]]).p[0] > .98, "what is better against everything is what is chosen"); near(D.mix([[20, 80, 45]]).v, 20); near(D.mix([[100, 0], [0, 100]]).v, 50);
});
test("three hundred drafts by the computer: nothing refused, nobody else's word, the same each time it is asked", () => {
  for(let i = 0; i < 300; i++){ const {s} = computer(i, i % 2, i % 3 ? POOL : POOL.slice(i % 8, i % 8 + 9)); const r = D.result(s); assert.ok(r && [0, 1].every(k => D.holds(s, k).length === 3 && D.holds(s, k).includes(r.heroes[k]) && D.mirrors(s, k) <= 1)); }
  assert.deepEqual(computer(7, 0).s, computer(7, 0).s); for(const f of [40, 52, 60]) assert.deepEqual([D.draftAct(start(0), 0, {...T, first: f}, R.make(1)).x, D.draftAct(now(start(0), "play-first"), 1, {...T, first: f}, R.make(1)).x], [f < 50 ? "play-second" : "play-first", "draft-second"]); const s = run(start(0), FULL.slice(0, 6)), f = JSON.stringify(s); D.draftAct(s, D.waitingOn(s)[0], T, R.make(1)); assert.equal(JSON.stringify(s), f, "asking changes nothing"); assert.equal(D.draftAct(s, 1 - D.waitingOn(s)[0], T, R.make(1)).x, undefined);
});
test("the computer drafts better than chance, from either chair, and not always alike", () => {
  const at = h => T.heroes.indexOf(h), chance = (s, seat, t, rng) => { const p = R.pick(rng, D.legal(s, seat)); return {x: p.v, rng: p.rng}; }; const good = h => T.w[at(h)].reduce((x, y) => x + y, 0) / T.heroes.length; let sum = 0, taken = 0; const N = 200, bans = new Set(), firsts = new Set();
  for(let i = 0; i < N; i++){ const me = i % 2, act = me ? [chance, D.draftAct] : [D.draftAct, chance], {s} = computer(1000 + i, i % 4 < 2 ? 0 : 1, POOL, act), r = D.result(s); sum += T.w[at(r.heroes[me])][at(r.heroes[1 - me])]; const b = s.log.find(e => e.k === "ban" && e.seat === me).x; bans.add(b); taken += good(b); firsts.add(D.holds(s, me)[0]); }
  assert.ok(taken / N > 60, "it bans the strong: " + (taken / N).toFixed(1)); assert.ok(sum / N > 58, "won in a hundred by the table: " + (sum / N).toFixed(1)); assert.ok(bans.size >= 3 && firsts.size >= 4, bans.size + " first bans, " + firsts.size + " first picks");
});
