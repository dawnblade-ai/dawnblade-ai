/* test/cup.test.js — A TOURNAMENT OF FOUR OR EIGHT (B10; engine/cup.js, docs/MULTIPLAYER.md 4.5; rulings: user, 2026-12-03).
   What it promises: everybody bans at once and sees it at once; two heroes, then one, in an order nobody could know; any number may hold a hero; one of the three is chosen in secret and
   the bracket is known to nobody before the last of them is open; from every state there is a way to the end, whoever leaves and however often a game is drawn. */
const test = require("node:test"), assert = require("node:assert/strict");
const C = require("../engine/cup.js"), D = require("../engine/draft.js"), R = require("../engine/rng.js"), T = require("../data/matchups.js"), S = require("../tools/selfplay.js");
const POOL = S.W.HEROES.map(h => h.k), seeded = n => { let r = R.make(n); return () => { const x = R.next(r); r = x.rng; return x.v; }; };
const cup = (n, o) => C.newCup({id: "t1", n, pool: POOL, ...(o || {})});
const ok = (s, m) => { const r = C.reduce(s, m); assert.equal(r.error, null, JSON.stringify(m) + " " + (r.error && r.error.why)); return r.state; };
const no = (s, m, re) => { const r = C.reduce(s, m); assert.ok(r.error, "refused: " + JSON.stringify(m)); assert.equal(r.state, s, "and the state is as it was"); if(re) assert.match(r.error.why, re); return r.error; };
/* everybody who is asked seals and then shows: xs(seat) -> what */
const both = (s, xs, rand) => { const w = C.waitingOn(s).map(i => C.sealFor(s, i, xs(i), rand)); w.forEach(x => { s = ok(s, x.seal); }); w.slice().reverse().forEach(x => { s = ok(s, x.open); }); return s; };
const picks = (s, xs) => { while(C.stepOf(s).k === "pick"){ const st = C.stepOf(s); s = ok(s, C.pickWord(s, st.seat, xs ? xs(s, st) : C.legal(s, st.seat).slice(0, st.take))); } return s; };
const upTo = (n, k, seed, o) => { let s = cup(n, o); const rand = seeded(seed || 1); if(k === "ban") return s; s = both(s, i => i % 2 ? POOL[i] : null, rand); if(k === "pick") return s; s = picks(s); if(k === "choice") return s; return both(s, i => C.holds(s, i)[i % 3], rand); };
const live = s => C.bracket(s).filter(g => g.live);

test("four and eight, and a pool that lasts: n + 3 heroes, for every ban there can be", () => {
  for(const n of [4, 8]){ assert.ok(cup(n)); assert.equal(cup(n, {pool: POOL.slice(0, n + 2)}), null); const s0 = cup(n, {pool: POOL.slice(0, n + 3)}); assert.ok(s0);
    let s = both(s0, i => POOL[i], seeded(3)); assert.equal(C.banned(s).length, n); s = picks(s); for(let i = 0; i < n; i++) assert.equal(new Set(C.holds(s, i)).size, 3); }
  for(const x of [2, 3, 5, 6, 7, 16, "4", null]) assert.equal(cup(x), null, String(x)); assert.equal(cup(4, {id: ""}), null); assert.equal(cup(4, {id: "<b>"}), null); assert.equal(cup(4, {pool: POOL.concat("fai")}), null); assert.equal(cup(4, {pool: POOL.concat("<b>")}), null); assert.equal(cup(4, {out: [9]}), null); assert.equal(cup(4, {out: [0, 1, 2]}), null, "nobody to play");
  assert.equal(C.newCup(null), null);
});
test("all bans are made at once, sealed, and shown together; nobody has to ban", () => {
  let s = cup(4); assert.equal(C.stepOf(s).k, "ban"); assert.deepEqual(C.waitingOn(s), [0, 1, 2, 3]); assert.equal(C.legal(s, 0)[0], null);
  const w = ["kayo", null, "kayo", "prism"].map((x, i) => C.sealFor(s, i, x, seeded(i + 1))); s = ok(s, w[2].seal); assert.deepEqual(C.waitingOn(s), [0, 1, 3]); no(s, w[2].open, /too early/); assert.equal(no(s, w[2].seal).dup, true); no(s, C.sealFor(s, 2, "fai", seeded(9)).seal, /cannot change/);
  assert.ok(!JSON.stringify(w.map(x => x.seal)).includes("kayo"), "a seal says nothing"); for(const i of [0, 1, 3]) s = ok(s, w[i].seal); assert.equal(C.stepOf(s).k, "ban-open"); assert.ok(C.canOpen(s, 0)); no(s, {...w[0].open, x: "fai"}, /not what was sealed/); no(s, {...w[0].open, seat: 1}, /not what was sealed/);
  for(const i of [3, 0, 2]) s = ok(s, w[i].open); assert.equal(s.order, null, "no order while one ban is hidden"); assert.equal(no(s, w[3].open).dup, true); s = ok(s, w[1].open);
  assert.deepEqual(C.banned(s).sort(), ["kayo", "prism"], "banned twice is banned once, and a ban let go takes nobody"); assert.deepEqual(s.order.slice().sort(), [0, 1, 2, 3]); assert.ok(!C.legal(s, s.order[0]).includes("kayo"));
  let bad = cup(4); const q = C.sealFor(bad, 0, "nobody", seeded(2)); bad = ok(bad, q.seal); for(const i of [1, 2, 3]) bad = ok(bad, C.sealFor(bad, i, null, seeded(i)).seal); no(bad, q.open, /not in this tournament/);
});
test("two heroes each in an order made by chance, then one each the other way round; any number may hold a hero", () => {
  for(const n of [4, 8]){ let s = upTo(n, "pick", 5); const o = s.order, seen = []; assert.deepEqual(C.pickers(s).map(t => t.seat), o.concat(o.slice().reverse())); assert.deepEqual(C.pickers(s).map(t => t.take), new Array(n).fill(2).concat(new Array(n).fill(1)));
    s = picks(s, (x, st) => { assert.deepEqual(C.waitingOn(x), [st.seat]); assert.deepEqual(C.legal(x, (st.seat + 1) % n), []); no(x, C.pickWord(x, (st.seat + 1) % n, ["bravo", "kayo"]), /another player/); seen.push(st.seat); return st.take === 2 ? ["bravo", "kayo"] : ["briar"]; });
    assert.equal(seen.length, 2 * n); for(let i = 0; i < n; i++) assert.deepEqual(C.holds(s, i), ["bravo", "kayo", "briar"]); assert.equal(C.stepOf(s).k, "choice"); }
  let s = upTo(4, "pick", 5); const a = s.order[0]; no(s, C.pickWord(s, a, ["bravo"]), /two different/); no(s, C.pickWord(s, a, ["bravo", "bravo"]), /two different/); no(s, C.pickWord(s, a, "bravo")); no(s, C.pickWord(s, a, ["bravo", POOL[1]]), /banned/); no(s, C.pickWord(s, a, ["bravo", "zed"]), /not in this/);
  const m = C.pickWord(s, a, ["bravo", "kayo"]); s = ok(s, m); assert.equal(no(s, m).dup, true); no(s, {...m, x: ["bravo", "enigma"]}, /filled/); s = picks(s, (x, st) => st.take === 2 ? ["bravo", "kayo"] : st.seat === a ? (no(x, C.pickWord(x, a, ["bravo"]), /hold that hero/), ["briar"]) : ["gravy"]);
  assert.deepEqual(C.holds(s, a), ["bravo", "kayo", "briar"]);
  /* the order is chance's: every chair is first about as often as another */
  const first = [0, 0, 0, 0]; for(let k = 0; k < 400; k++) first[upTo(4, "pick", 100 + k).order[0]]++; assert.ok(first.every(x => x > 60 && x < 140), first.join());
});
test("the choice is made in secret, and the whole bracket is shown at once: before the last one is open nobody can read it, and nobody can bend it", () => {
  let s = upTo(8, "choice", 7); assert.equal(s.tree, null); assert.deepEqual(C.bracket(s), []); no(s, C.endWord(s, 0, "judge", 0), /no such game/); const w = C.waitingOn(s).map(i => C.sealFor(s, i, C.holds(s, i)[0], seeded(20 + i)));
  w.forEach(x => { s = ok(s, x.seal); }); w.slice(1).forEach(x => { s = ok(s, x.open); assert.equal(s.tree, null); assert.equal(s.salt, null); }); no(s, {...w[0].open, x: C.holds(s, 0)[1]}, /not what was sealed/); const last = ok(s, w[0].open);
  assert.deepEqual(last.tree.slice().sort(), [0, 1, 2, 3, 4, 5, 6, 7]); const g = C.bracket(last); assert.equal(g.length, 7); assert.deepEqual(g.map(x => x.round), [0, 0, 0, 0, 1, 1, 2]); assert.equal(live(last).length, 4); assert.deepEqual(g[0].heroes, g[0].seats.map(i => C.holds(last, i)[0]));
  /* the number of the last one to show was sealed long ago: another number is another seal, so there is one bracket and no second look */
  assert.deepEqual(ok(s, w[0].open).tree, last.tree); assert.notDeepEqual(upTo(8, "play", 8).tree, upTo(8, "play", 9).tree); let cheat = upTo(4, "choice", 3); const z = C.sealFor(cheat, 0, "gravy", seeded(1)); cheat = ok(cheat, z.seal); for(const i of [1, 2, 3]) cheat = ok(cheat, C.sealFor(cheat, i, C.holds(cheat, i)[0], seeded(i)).seal); no(cheat, z.open, /not one of the three/);
  /* who meets whom is chance's */
  const meets = {}; for(let k = 0; k < 600; k++){ const t = upTo(4, "play", 1000 + k).tree, x = t.indexOf(0) ^ 1; meets[t[x]] = (meets[t[x]] || 0) + 1; } assert.ok([1, 2, 3].every(i => meets[i] > 140 && meets[i] < 260), JSON.stringify(meets));
});
test("a game is over when the judge says so, when both players say the same, or when one says that they lost", () => {
  const s = upTo(4, "play", 11), g = C.bracket(s)[0], [a, b] = g.seats, other = C.bracket(s)[1].seats[0]; assert.deepEqual(C.waitingOn(s), [0, 1, 2, 3]); assert.equal(C.gameFor(s, a).i, 0);
  no(s, C.endWord(s, 0, other, a), /only its two players/); no(s, C.endWord(s, 0, a, other), /one of the two/); no(s, C.endWord(s, 2, "judge", a), /one of the two|not begun/); no(s, C.endWord(s, 0, null, a), /only its two/); no(s, {...C.endWord(s, 0, a, a), win: undefined}, /one of the two/);
  const j = ok(s, C.endWord(s, 0, "judge", b, {life: [0, 12], turn: 9, how: "life"})); assert.equal(C.bracket(j)[0].win, b); assert.deepEqual(C.bracket(j)[0].life, [0, 12]); assert.equal(C.gameFor(j, b), null, "the other half still plays"); assert.equal(C.beaten(j, a), 0); assert.equal(C.beaten(j, b), null); assert.equal(no(j, C.endWord(s, 0, "judge", b)).dup, true); no(j, C.endWord(s, 0, "judge", a), /decided/);
  const one = ok(s, C.endWord(s, 0, a, a)); assert.equal(C.bracket(one)[0].win, null, "a winner alone is believed by nobody"); assert.equal(no(one, C.endWord(s, 0, a, a)).dup, true); no(one, C.endWord(s, 0, a, b), /otherwise/); assert.equal(C.bracket(ok(one, C.endWord(s, 0, b, a)))[0].win, a); const split = ok(one, C.endWord(s, 0, b, b)); assert.equal(C.bracket(split)[0].win, null, "two winners are none"); assert.ok(C.bracket(split)[0].live); assert.equal(C.bracket(ok(split, C.endWord(s, 0, "judge", a)))[0].win, a, "then the judge says");
  assert.equal(C.bracket(ok(s, C.endWord(s, 0, a, b)))[0].win, b, "who says that they lost is believed"); for(const x of [{life: [1]}, {life: [1, "2"]}, {turn: -1}, {turn: 1e9}, {how: "magic"}]) no(s, C.endWord(s, 0, "judge", a, x)); no(s, {...C.endWord(s, 0, "judge", a), n: 1}, /too early/); no(s, {...C.endWord(s, 0, "judge", a), i: 3}, /no such game/); no(s, {...C.endWord(s, 0, "judge", a), i: "0"}, /no such game/);
});
test("a draw is played again with another deal, and after three of them a coin decides, so that no evening stands still", () => {
  let s = upTo(4, "play", 12); const seeds = new Set(), g0 = C.bracket(s)[0]; for(let k = 0; k < C.TRIES; k++){ assert.ok(C.bracket(s)[0].live); assert.equal(C.bracket(s)[0].try, k); seeds.add(C.seedOf(s, 0)); const old = C.endWord(s, 0, "judge", g0.seats[0]); s = k === 1 ? ok(ok(s, C.endWord(s, 0, g0.seats[0], null)), C.endWord(s, 0, g0.seats[1], null)) : ok(s, C.endWord(s, 0, "judge", null)); if(k + 1 < C.TRIES) no(s, old, /that try is over/); }
  assert.equal(seeds.size, C.TRIES); assert.equal(C.bracket(s)[0].how, "coin"); assert.ok(g0.seats.includes(C.bracket(s)[0].win)); const who = [0, 0], starts = [0, 0]; for(let k = 0; k < 200; k++){ let x = upTo(4, "play", 300 + k); starts[C.bracket(x)[0].first]++; for(let i = 0; i < 3; i++) x = ok(x, C.endWord(x, 0, "judge", null)); who[C.bracket(x)[0].seats.indexOf(C.bracket(x)[0].win)]++; } assert.ok(Math.min(...who, ...starts) > 70, who.join() + " " + starts.join());
});
test("the whole tree, 4 and 8: n - 1 games, the winners meet, one champion who lost to nobody", () => {
  for(const n of [4, 8]) for(let k = 0; k < 30; k++){ let s = upTo(n, "play", 50 + k), played = 0; const rnd = seeded(k); while(C.stepOf(s).k === "play"){ const l = live(s), g = l[Math.floor(rnd() * l.length)]; s = ok(s, C.endWord(s, g.i, "judge", g.seats[rnd() < .5 ? 0 : 1])); played++; }
    assert.equal(played, n - 1); const ch = C.champion(s), gs = C.bracket(s); assert.equal(C.beaten(s, ch), null); assert.equal(gs.filter(g => g.win === ch).length, C.rounds(n)); for(let i = 0; i < n; i++) if(i !== ch) assert.ok(C.beaten(s, i) != null); assert.deepEqual(C.waitingOn(s), []); assert.equal(C.stepOf(s).k, "done"); no(s, C.outWord(0), /over/); for(const g of gs) assert.equal(new Set(g.seats).size, 2); }
  assert.deepEqual([C.roundName(8, 0), C.roundName(8, 1), C.roundName(8, 2), C.roundName(4, 0), C.roundName(4, 1)], ["Quarterfinal", "Semifinal", "The final", "Semifinal", "The final"]);
});
test("an empty chair is asked nothing and stops nobody; two of them meet only when there are more of them than players", () => {
  for(let k = 0; k < 120; k++) for(const gone of [[2], [2, 5], [0, 3, 6]]){ let s = upTo(8, "play", 700 + k, {out: gone}); const g = C.bracket(s).slice(0, 4); assert.ok(g.every(x => !x.seats.every(i => gone.includes(i)))); assert.equal(g.filter(x => x.how === "walkover").length, gone.length); assert.equal(live(s).filter(x => x.round === 0).length, 4 - gone.length); while(C.stepOf(s).k === "play"){ const x = live(s)[0]; s = ok(s, C.endWord(s, x.i, "judge", x.seats[0])); } assert.ok(!gone.includes(C.champion(s))); }
  const many = upTo(8, "play", 4, {out: [0, 1, 2, 3, 4]}); assert.ok(C.bracket(many).some(g => g.how === "walkover" && g.win === null), "nobody goes on out of a game nobody plays"); assert.equal(live(many).length >= 1, true);
});
test("whoever leaves, whenever they leave, the others go on to a champion; and no word of anybody can stop it", () => {
  let left = 0; const at = {};
  for(let k = 0; k < 500; k++){ const n = k % 2 ? 8 : 4, rnd = seeded(9000 + k); let s = cup(n), steps = 0; const secret = {};
    while(C.stepOf(s).k !== "done"){ assert.ok(++steps < 400, "it ends"); const st = C.stepOf(s), w = C.waitingOn(s); assert.ok(w.length, "somebody is always asked: " + st.k);
      const here = s.out.map((x, i) => x == null ? i : -1).filter(i => i >= 0); if(rnd() < .06 && here.length > 1){ const x = here[Math.floor(rnd() * here.length)]; s = ok(s, C.outWord(x)); assert.equal(no(s, C.outWord(x)).dup, true); at[st.k] = 1 + (at[st.k] || 0); left++; continue; }
      const i = w[Math.floor(rnd() * w.length)]; if(st.k === "ban" || st.k === "choice"){ const c = C.legal(s, i), x = C.sealFor(s, i, c[Math.floor(rnd() * c.length)], rnd); secret[i] = x; s = ok(s, x.seal); } else if(/open/.test(st.k)) s = ok(s, secret[i].open); else if(st.k === "pick") s = ok(s, C.pickWord(s, i, C.legal(s, i).slice(0, st.take)));
      else { const g = live(s)[Math.floor(rnd() * live(s).length)]; s = ok(s, C.endWord(s, g.i, "judge", rnd() < .2 ? null : g.seats[rnd() < .5 ? 0 : 1])); } }
    const ch = C.champion(s), here = s.out.map((x, i) => x == null ? i : -1).filter(i => i >= 0); if(here.length === 1) assert.ok(ch != null); if(ch != null) assert.equal(C.beaten(s, ch), null); }
  assert.ok(left > 300 && Object.keys(at).length === 6, JSON.stringify(at));
  let s = upTo(4, "pick", 2); const a = s.order[0]; s = ok(s, C.outWord(a)); assert.notEqual(C.stepOf(s).seat, a); no(s, C.pickWord(s, a, ["fai", "dash"]), /empty/); no(s, {t: "cup", k: "out", seat: 9}, /no such chair/);
});
test("every word twice, and every word a stranger could make up, changes nothing", () => {
  let s = cup(4); const said = [], rand = seeded(77), put = m => { s = ok(s, m); said.push(m); for(const old of said) assert.equal(no(s, JSON.parse(JSON.stringify(old))).dup, true, JSON.stringify(old)); };
  for(const at of ["ban", "choice"]){ const w = C.waitingOn(s).map(i => C.sealFor(s, i, at === "ban" ? POOL[i] : C.holds(s, i)[1], rand)); w.forEach(x => put(x.seal)); w.forEach(x => put(x.open)); while(C.stepOf(s).k === "pick"){ const st = C.stepOf(s); put(C.pickWord(s, st.seat, C.legal(s, st.seat).slice(0, st.take))); } }
  while(C.stepOf(s).k === "play"){ const g = live(s)[0]; put(C.endWord(s, g.i, "judge", g.seats[0])); } assert.deepEqual(said.reduce((x, m) => C.reduce(x, JSON.parse(JSON.stringify(m))).state, cup(4)), s, "the list of words is the tournament"); assert.deepEqual(JSON.parse(JSON.stringify(s)), s, "and it can be kept as it is");
  for(const at of ["ban", "pick", "choice", "play"]){ const x = upTo(4, at, 6); for(const m of [null, 7, "cup", {}, {t: "draft"}, {t: "cup"}, {t: "cup", seat: 0}, {t: "cup", k: "seal", seat: 0}, {t: "cup", k: "seal", at: "ban", seat: 0, c: "x"}, {t: "cup", k: "seal", at: "constructor", seat: 0, c: "a".repeat(64)}, {t: "cup", k: "open", at: "ban", seat: 0, x: "fai", nonce: 4}, {t: "cup", k: "pick", seat: 0, n: 0, x: null}, {t: "cup", k: "pick", seat: 0, n: "0", x: ["fai", "dash"]}, {t: "cup", k: "pick", seat: 0, n: 0, x: ["fai", "dash"], auto: true}, {t: "cup", k: "end"}, {t: "cup", k: "end", i: 0, n: 0, by: "judge", win: 9}, {t: "cup", k: "end", i: 0, n: 0, by: "__proto__", win: 0}, {t: "cup", k: "out"}, {t: "cup", k: "out", seat: "1"}]) no(x, m); }
});
test("a computer's chair says only what may be said, the same each time it is asked, and never looks at what is hidden", () => {
  const sent = new Set(), bans = new Set(); for(let k = 0; k < 60; k++){ let s = cup(k % 2 ? 8 : 4), rng = R.make(k); const taste = s.out.map(() => { const t = D.tasteOf(POOL, rng); rng = t.rng; return t.taste; }), ask = (i, x = s) => { const a = C.act(x, i, T, rng, taste[i]); assert.deepEqual(C.act(x, i, T, rng, taste[i]), a); rng = a.rng; return a.x; };
    for(const at of ["ban", "choice"]){ const w = []; for(const i of C.waitingOn(s)){ const x = ask(i); (at === "ban" ? bans : sent).add(x); assert.ok(C.legal(s, i).includes(x)); const q = C.sealFor(s, i, x, seeded(k * 9 + i)); w.push(q); s = ok(s, q.seal); } w.forEach(q => { s = ok(s, q.open); }); s = picks(s, (x, st) => ask(st.seat, x)); } assert.equal(C.stepOf(s).k, "play"); assert.equal(C.act(s, 0, T, rng).x, undefined); }
  assert.ok(sent.size >= 10 && bans.size >= 8, sent.size + " " + bans.size);
  /* what a chair says while the others' seals are lying there is what it says with other seals lying there */
  const a = upTo(4, "choice", 5), b = ok(a, C.sealFor(a, 1, C.holds(a, 1)[0], seeded(1)).seal), c = ok(a, C.sealFor(a, 1, C.holds(a, 1)[2], seeded(2)).seal); assert.deepEqual(C.act(b, 0, T, R.make(3)), C.act(c, 0, T, R.make(3)));
});
