/* A TOURNAMENT AGAINST THE COMPUTER, WITHOUT A PAGE (B10, ui/cupdesk.js and the words of ui/cup.js): who keeps it, what the other tables play, what is told and when.
   The rules themselves are test/cup.test.js's; the page is tools/ui-cup-drive.js's. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), C = require("../engine/cup.js"), SHA = require("../engine/sha256.js"), J = require("../engine/judge.js"), SP = require("../engine/sparring.js"), T = require("../data/matchups.js");
const D = require("./helpers/pagedeal.js"), {W} = require("./helpers/dealer.js");
const POOL = W.HEROES.map(h => h.k), CLS = h => W.HEROES.find(x => x.k === h).cls;
const load = edits => { let s = fs.readFileSync(path.join(ROOT, "ui", "cupdesk.js"), "utf8"); (edits || []).forEach(([a, b]) => { assert.equal(s.split(a).length, 2, "the sabotage's anchor: " + a); s = s.replace(a, b); }); const m = {exports: {}}; new Function("module", "exports", "require", s)(m, m.exports, x => require(path.join(ROOT, "ui", x))); return m.exports; };
const DK = load();

/* a clock that only moves when it is told to: what the desk leaves for later is done in order */
function clock(){ let q = [], id = 0, now = 0; return {setTimeout: (f, ms) => { q.push({id: ++id, at: now + (ms || 0), f}); return id; }, clearTimeout: i => { q = q.filter(x => x.id !== i); },
  step(){ if(!q.length) return false; q.sort((a, b) => a.at - b.at || a.id - b.id); const x = q.shift(); now = Math.max(now, x.at); x.f(); return true; }, get left(){ return q.length; }, get now(){ return now; }}; }
const deal = pick => D.dealLikeThePage({heroes: [pick.hero, pick.foe], boards: [null, null], first: pick.first, seed: pick.seed});
/* games that cost nothing: whoever has the smaller name wins, unless a drill wants a draw */
const paper = o => ({DawnJudge: {waitingOn: () => 0, reduce: g => ({state: {...g, over: {winner: o && o.draws && o.draws-- > 0 ? null : g.w, how: "life"}}})}, DawnSparring: {act: () => ({t: "x"})}, deal: p => ({state: {turn: 7, over: null, sides: [{hp: 3}, {hp: 0}], w: p.hero <= p.foe ? 0 : 1}})});
/* the seals' chance, out of the drill's seed: the same evening on every machine */
const chance = seed => { let n = 0; return () => parseInt(SHA.sha256(seed + "|" + n++).slice(0, 12), 16) / 2 ** 48; };
function table(o){
  o = o || {}; const t = clock(), kept = [], count = [], g = o.real ? {DawnJudge: J, DawnSparring: SP} : paper(o), env = Object.assign({}, t, {DawnJudge: g.DawnJudge, DawnSparring: g.DawnSparring}); env.setTimeout = t.setTimeout; env.clearTimeout = t.clearTimeout;
  const rand = chance(o.seed || "one"), keep = o.keep || (o.DK || DK).fresh({n: o.n || 8, seed: o.seed || "one", pool: POOL, rand}), d = (o.DK || DK).open({rand, keep, table: T, env, cls: CLS, deal: o.real ? deal : g.deal, save: k => kept.push(JSON.stringify(k)), count: (n, won) => count.push([n, won])});
  const settle = async (stop, most) => { for(let i = 0; i < (most || 40000); i++){ if(stop && stop()) return true; await null; await null; await null; if(!t.step()){ await new Promise(r => setImmediate(r)); if(!t.left) return !stop; } } return false; };
  return {d, t, kept, count, settle, keep};
}
/* my words: the first thing that may be said, unless the drill has another wish */
const mine = d => { const s = d.state(), st = C.stepOf(s), can = C.legal(s, 0).filter(x => x != null); return st.k === "pick" ? can.slice(3, 3 + st.take) : can[st.k === "ban" ? 2 : 0]; };
async function draft(x, say){ x.d.wake(); for(let i = 0; i < 40 && !x.d.state().tree; i++){ const s = x.d.state(), k = C.stepOf(s).k; if(C.legal(s, 0).length && !/-open$/.test(k)) assert.equal(x.d.say((say || mine)(x.d)), null, "my word at " + k); await x.settle(() => { const q = x.d.state(); return !!q.tree || C.legal(q, 0).length > 0 && !/-open$/.test(C.stepOf(q).k); }); } assert.ok(x.d.state().tree, "the bracket stands"); }
const end = (x, win, o) => { const m = x.d.match(); return x.d.finish(Object.assign({id: m.ctx.id, i: m.ctx.i, n: m.ctx.n, win, how: "life", life: win === "w" ? [9, 0] : [0, 9], turn: 11, rec: {hero: m.hero, foe: m.foe, seed: m.seed, first: m.urlFirst, actions: []}}, o || {})); };

test("a whole tournament of four and of eight, won: every word of the computers holds, three rounds of eight, two of four, and it is counted once", async () => {
  for(const n of [4, 8]) for(const seed of ["a", "b", "c"]){
    const x = table({n, seed}); await draft(x); const s = x.d.state(); assert.equal(s.choice.o.filter(Boolean).length, n); assert.equal(new Set([0, 1, 2, 3].map(x.d.name)).size, 4);
    s.choice.o.forEach((e, i) => assert.ok(C.holds(s, i).includes(e.x) && !C.banned(s).includes(e.x)));
    let games = 0; while(x.d.match()){ const m = x.d.match(); assert.notEqual(m.ctx.say.w, m.ctx.say.l); assert.ok(end(x, "w")); games++; x.d.wake(); await x.settle(() => !!x.d.match() || C.champion(x.d.state()) != null); }
    assert.equal(games, Math.log2(n)); assert.equal(C.champion(x.d.state()), 0); await x.settle(); assert.deepEqual(x.count, [[n, true]]); x.d.wake(); await x.settle(); assert.equal(x.count.length, 1, "never twice");
  }
});
test("LOST: the round it was lost in is told by itself, the next one only when it is asked for, and it is counted as lost", async () => {
  const x = table({n: 8, seed: "lost"}); await draft(x); x.d.wake(); await x.settle(); const round = r => C.bracket(x.d.state()).filter(g => g.round === r && g.how != null).length;
  assert.equal(round(0), 0, "while my own game is to be played nobody says how the others ended"); assert.ok(end(x, "l")); x.d.wake(); await x.settle();
  assert.deepEqual([round(0), round(1), x.d.match()], [4, 0, null]); assert.deepEqual(x.count, [[8, false]]);
  x.d.results(); await x.settle(); assert.deepEqual([round(1), round(2)], [2, 0]); x.d.results(); await x.settle(); assert.ok(C.champion(x.d.state()) > 0); assert.equal(x.count.length, 1);
});
test("IT WAITS: a page that is loaded again at any moment goes on from the very same place, my sealed ban and choice with it", async () => {
  const x = table({n: 8, seed: "again"}); await draft(x); assert.ok(x.kept.length > 40); const seen = new Set();
  for(const t of x.kept.concat()){ const k = JSON.parse(t), st = C.stepOf(k.s).k, key = st + k.s.picks.length + (k.s.bans.c[0] != null) + (k.s.choice.c[0] != null); if(seen.has(key)) continue; seen.add(key);
    const back = DK.read(k, POOL); assert.ok(back, "read again at " + key); const y = table({keep: back}); const sealed = y.d.sealed(); if(st === "ban") assert.equal(sealed, k.s.bans.c[0] != null ? k.open[0].x : undefined);
    await draft(y); assert.equal(y.d.state().n, 8); y.d.dispose(); }
  assert.ok(seen.size >= 20, String(seen.size));
  for(const bad of [null, {}, {v: 1}, {...JSON.parse(x.kept[0]), v: 9}, {...JSON.parse(x.kept[0]), n: 5}, {...JSON.parse(x.kept[0]), s: null}, {...JSON.parse(x.kept[0]), names: ["You"]}]) assert.equal(DK.read(bad, POOL), null);
  assert.equal(DK.read(JSON.parse(x.kept[0]), POOL.slice(1)), null, "a hero this page does not know");
});
/* the computers' bans are settled by the seed: whatever I have sealed changes none of them */
async function blind(K){ const out = []; for(const i of [2, 5]){ const x = table({DK: K, n: 8, seed: "blind"}); x.d.wake(); const can = C.legal(x.d.state(), 0); x.d.say(can[i]); await x.settle(() => C.stepOf(x.d.state()).k === "pick"); out.push(JSON.stringify(x.d.state().bans.o.slice(1).map(e => e.x))); } return out[0] === out[1]; }
test("the computers never see what I have sealed", async () => { assert.equal(await blind(DK), true); });
test("SABOTAGE: a computer that peeks at my ban is seen", async () => { assert.equal(await blind(load([["var a = C.act(k.s, i, o.table, k.rng, likes(i));", "var a = C.act(k.s, i, o.table, k.rng, likes(i)); if(k.open[ME] && C.stepOf(k.s).k === \"ban\") a.x = k.open[ME].x;"]])), false); });

/* ---- the other tables ---- */
async function real(K){
  const bad = [], x = table({DK: K, real: true, n: 4, seed: "real"}); await draft(x); const g = C.bracket(x.d.state()).find(q => q.live && !q.seats.includes(0)), p = x.d.watch(g.i); let a = null; p.then(v => { a = v; }); await x.settle(() => a != null);
  /* it is a real game: the rules take every move of its record, and end it as it says */
  let s = deal(a.rec).state; a.rec.actions.forEach((m, i) => { const r = J.reduce(s, m.a, m.s); if(r.error) bad.push("move " + i + ": " + r.error); s = r.state; }); if(JSON.stringify(s.over) !== JSON.stringify(a.over)) bad.push("the record ends otherwise");
  /* J579 (Gem): opening it tells nothing, and a page that comes back from half of it knows nothing either; seen to its end, it is told, and no other */
  const again = () => table({DK: K, real: true, n: 4, keep: DK.read(JSON.parse(x.kept[x.kept.length - 1]), POOL)}), over = q => C.bracket(q.d.state()).filter(z => z.how != null).map(z => z.i).join();
  if(over(x)) bad.push("told while it is watched"); x.d.dispose(); const h = again(); h.d.wake(); await h.settle(); if(over(h)) bad.push("told to somebody who left early"); a.seen(); a.seen(); const z = again(); z.d.wake(); await z.settle(() => over(z), 3000); await z.settle(null, 300); if(over(z) !== String(g.i)) bad.push("seen to its end, and not told: " + over(z));
  const now = C.bracket(z.d.state())[g.i]; if(now.how == null || now.win !== g.seats[a.over.winner]) bad.push("the bracket says another winner"); if(JSON.stringify(now.life) !== JSON.stringify(a.res.life) || now.turn !== a.res.turn) bad.push("the bracket's numbers"); if(a.me !== g.heroes[0] || a.foe !== g.heroes[1]) bad.push("the names");
  /* a page that is loaded again plays the very same game */
  const y = table({DK: K, real: true, keep: DK.read(JSON.parse(z.kept[z.kept.length - 1] || x.kept[x.kept.length - 1]), POOL)}); let b = null; y.d.watch(g.i).then(v => { b = v; }); await y.settle(() => b != null); if(!b || JSON.stringify(b.rec) !== JSON.stringify(a.rec)) bad.push("another game the second time");
  return bad;
}
test("ANOTHER TABLE PLAYS A REAL GAME: its record holds under the rules, ends as the bracket says, and is the same one after a reload", async () => { assert.deepEqual(await real(DK), []); });
test("SABOTAGE: a table whose winner is made up, or whose game is dealt anew each time, is seen", async () => {
  assert.ok((await real(load([["x.over.winner == null ? null : g.seats[x.over.winner]", "x.over.winner == null ? null : g.seats[1 - x.over.winner]"]]))).length);
  assert.ok((await real(load([["y.seen = function(){", "told(i, x); y.seen = function(){"]]))).some(w => /told/.test(w)), "a result given away on opening it"); assert.ok((await real(load([["|| k.seen.indexOf(g.i) >= 0", ""]]))).some(w => /not told/.test(w)), "a result never told");
  assert.ok((await real(load([["seed: C.seedOf(o.state(), i)", "seed: C.seedOf(o.state(), i) + Math.random()"]]))).length);
});
test("a draw at another table is played again there and then; three of them, and a coin decides", async () => {
  for(const [draws, how] of [[1, "life"], [3, "coin"]]){ const x = table({n: 4, seed: "draw", draws}); await draft(x); end(x, "l"); x.d.wake(); await x.settle(); const g = C.bracket(x.d.state()).find(q => q.round === 0 && !q.seats.includes(0)); assert.equal(g.how, how); assert.ok(g.win != null); }
});
test("MY OWN GAME: a draw is played again with another deal, the third is a coin; a word about another tournament, another try or a decided game is not heard", async () => {
  const x = table({n: 4, seed: "mine"}); await draft(x); const m = x.d.match(); assert.equal(m.ctx.say.d, "A draw is played again"); assert.equal(x.d.match().seed, m.seed, "the same deal, however often it is asked for");
  assert.equal(x.d.finish(null), false); assert.equal(end(x, "w", {id: "solo-other"}), false); assert.equal(end(x, "w", {n: 1}), false); assert.equal(end(x, "w", {i: 2}), false);
  assert.ok(end(x, null)); const m2 = x.d.match(); assert.equal(m2.ctx.n, 1); assert.notEqual(m2.seed, m.seed); assert.equal(end(x, "w", {n: 0}), false, "the first try's word comes late"); assert.ok(end(x, null)); assert.equal(x.d.match().ctx.say.d, "A coin decides it"); assert.ok(end(x, null)); assert.equal(C.bracket(x.d.state())[m.ctx.i].how, "coin");
  const y = table({n: 4, seed: "mine2"}); await draft(y); const q = y.d.match(); assert.ok(end(y, "w", {how: "concession"})); const g = C.bracket(y.d.state())[q.ctx.i]; assert.deepEqual([g.win, g.how, g.life[g.seats.indexOf(0)]], [0, "concession", 9]); assert.equal(y.d.finish({id: q.ctx.id, i: q.ctx.i, n: 0, win: "l", how: "life", life: [0, 9], turn: 3}), false, "that game is decided");
  let own = null; y.d.watch(q.ctx.i).then(v => { own = v; }); await y.settle(() => own); assert.equal(own.over.winner, 0); assert.equal(own.me, null, "my own game says You");
});
test("the computers bring more than two or three heroes between them (a crowd is worth less to each), and none of them is asked twice", async () => {
  let few = 0; for(let i = 0; i < 20; i++){ const x = table({n: 8, seed: "crowd" + i}); await draft(x); if(new Set(x.d.state().choice.o.slice(1).map(e => e.x)).size < 4) few++; } assert.ok(few <= 1, few + " of 20 evenings with fewer than four heroes among seven");
});
test("THE WORDS: a tournament is never a cup on the screen, and no line promises what is not so", () => {
  const src = fs.readFileSync(path.join(ROOT, "min", "ui", "cup.js"), "utf8") + fs.readFileSync(path.join(ROOT, "min", "ui", "cupdesk.js"), "utf8");
  const cups = t => (t.match(/"[^"\n]*"|>[^<>${}`\n]*</g) || []).filter(t => /\b[Cc]ups?\b/.test(t) && !/^"[a-z.\-/_|]*"$/.test(t) && !/^"(cup-|\[data|cup\b)/.test(t)); assert.deepEqual(cups(src), []);
  assert.deepEqual(cups('html`<h1>Your cup</h1>`, "You win the cup"'), [">Your cup<", '"You win the cup"'], "the drill's own eyes");
  const root = {htmPreact: {}, DawnUIFlow: {fullName: k => k}}, U = require("../ui/cup.js"); assert.ok(U.lines(4).length && U.lines(8).length > U.lines(4).length); void root;
  /* how my last game went (Gem, J591): the last one of mine that was played, my life first */
  const g = (seats, win, o) => ({seats, win, how: win == null ? null : "life", life: null, turn: null, ...o}), me = 1;
  assert.equal(U.past([g([0, 1], null), g([2, 3], 2, {turn: 9, life: [3, 0]})], me), null, "nothing before I have played");
  assert.equal(U.past([g([0, 1], 1, {turn: 8, life: [-2, 4]}), g([2, 3], 2, {turn: 9, life: [3, 0]}), g([1, 2], null)], me), "You won on turn 8, 4 life to 0");
  assert.equal(U.past([g([0, 1], 1, {turn: 8, life: [0, 4]}), g([1, 2], 2, {turn: 11, life: [0, 7]})], me), "You lost on turn 11, 0 life to 7");
  assert.equal(U.past([g([1, 0], 0, {turn: 3, life: [12, 20], how: "concession"})], me), "You conceded on turn 3, 12 life to 20");
  assert.equal(U.past([g([1, 0], 1, {turn: 3, life: [12, 20], how: "concession"})], me), "You won on turn 3, 12 life to 20");
  assert.equal(U.past([g([1, 0], 1, {how: "walkover"})], me), null, "a game nobody played says nothing");
});
