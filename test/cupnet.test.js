/* cupnet.test.js — A TOURNAMENT WITH FRIENDS, THE PHONES' HALF (ui/cupnet.js) against the real room (server/cuproom.js), with everything between them a JSON text that takes its time, is lost, or comes twice.
   One clock for all: it moves only when nobody has anything left to do. The page is tools/ui-friends-drive.js's. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), F = require("./helpers/serverfakes.js"), C = require("../engine/cup.js"), SHA = require("../engine/sha256.js"), RNG = require("../engine/rng.js"), HEROES = require("../data/matchups.js").heroes;
const load = (file, edits) => { let s = fs.readFileSync(path.join(ROOT, file), "utf8"); (edits || []).forEach(([a, b]) => { assert.equal(s.split(a).length, 2, "the sabotage's anchor: " + a); s = s.replace(a, b); }); const m = {exports: {}}; new Function("module", "exports", "require", s)(m, m.exports, x => require(path.join(ROOT, path.dirname(file), x))); return m.exports; };
const NET = load("ui/cupnet.js"), ROOM = load("server/cuproom.js");
const clone = v => JSON.parse(JSON.stringify(v));

function world(o){
  o = o || {}; let r = RNG.make(o.seed || "w"), q = [], ids = 0, now = 1e6, codes = 0; const rnd = () => { const x = RNG.next(r); r = x.rng; return x.v; };
  const st = F.memStore(), bus = F.memBus(), W = {st, bus, sent: [], lose: 0, loseAnswer: 0, deaf: false, dead: false, now: () => now};
  const timer = {setTimeout: (f, ms) => { q.push({id: ++ids, at: now + (ms || 0), f}); return ids; }, clearTimeout: i => { q = q.filter(x => x.id !== i); }};
  const deps = {store: st, broadcast: (t, p) => { if(!W.deaf) bus.broadcast(t, p); }, now: () => now, rand: () => rnd, heroes: HEROES};
  W.run = async (stop, ms) => { const end = now + (ms || 6e5); for(let i = 0; i < 60000; i++){ for(let j = 0; j < 12; j++) await null; await new Promise(z => setImmediate(z)); if(stop && stop()) return true; q.sort((a, b) => a.at - b.at || a.id - b.id); if(!q.length || q[0].at > end){ if(!q.length || !stop) now = end; return !stop; } const x = q.shift(); now = Math.max(now, x.at); x.f(); } return false; };
  W.phone = (name, K) => {
    const keep = new Map(), ls = {getItem: k => keep.has(k) ? keep.get(k) : null, setItem: (k, v) => keep.set(k, String(v)), removeItem: k => keep.delete(k)}, lag = () => new Promise(z => timer.setTimeout(z, 20 + Math.floor(rnd() * 120)));
    const T = {post: async e => { const x = clone(e); W.sent.push(x); await lag(); if(W.dead || W.lose > 0 && W.lose--) throw new Error("lost"); const a = clone(await (o.ROOM || ROOM).handle(x, deps, {newId: () => "ROOM" + String.fromCharCode(65 + codes++)})); await lag(); if(W.loseAnswer > 0 && W.loseAnswer--) throw new Error("lost"); return a; },
      subscribe: (t, f, s) => { const off = bus.subscribe(t, p => timer.setTimeout(() => f(p), 10 + Math.floor(rnd() * 200))); timer.setTimeout(() => s && s("joined"), 30); return off; }};
    /* games that cost nothing: whoever has the smaller name wins */
    const env = {...timer, now: () => now, localStorage: ls, DawnJudge: {waitingOn: () => 0, reduce: g => ({state: {...g, over: {winner: g.w, how: "life"}}})}, DawnSparring: {act: () => ({t: "x"})}}, N = K || o.NET || NET;
    const P = {name, keep, env, T, d: null, enter: x => N.enter({...x, name, env, transport: T, rand: rnd}).then(rec => { P.sit(); return rec; }), sit: () => { if(P.d) P.d.dispose(); P.d = N.open({rec: N.kept(env, now) || JSON.parse(keep.get(N.KEY)), env, transport: T, rate: o.rate == null ? 1 : o.rate, deal: p => ({state: {turn: 7, over: null, sides: [{hp: 3}, {hp: 0}], w: p.hero <= p.foe ? 0 : 1}})}); P.d.wake(); return P.d; },
      ended: (win, x) => { const m = P.d.match(); return N.ended(env, {i: m.ctx.i, n: m.ctx.n, win: win == null ? null : win ? m.ctx.seat : m.ctx.foe, turn: 9, how: "life", life: [3, 0], ...x}, T); }};
    return P; };
  W.rnd = rnd; W.row = c => st.row(ROOM.rowId(c)); return W;
}
const pick = (rnd, l) => l[Math.floor(rnd() * l.length)];
async function hall(W, n, people){ const l = []; for(let i = 0; i < people; i++){ const P = W.phone("P" + i); l.push(P); const e = P.enter(i ? {how: "sit", cup: l[0].d.code} : {how: "open", n}); let ok = false; e.then(() => { ok = true; }); assert.ok(await W.run(() => ok && !!P.d.room())); } return l; }
const owes = d => { const s = d.state(); return !!s && !/-open$/.test(C.stepOf(s).k) && C.legal(s, d.me).length > 0; };
function word(W, d){ const s = d.state(), st = C.stepOf(s), can = C.legal(s, d.me).filter(x => x != null), a = pick(W.rnd, can); return st.k !== "pick" ? a : st.take === 1 ? [a] : [a, pick(W.rnd, can.filter(x => x !== a))]; }
async function draft(W, l){ const own = l.map(() => ({})); for(let i = 0; i < 200; i++){ if(l.every(P => P.d.state() && P.d.state().tree)) return own; assert.ok(await W.run(() => l.some(P => owes(P.d)) || l.every(P => P.d.state() && P.d.state().tree)), "the draft stands still"); for(const P of l) if(owes(P.d)){ const k = C.stepOf(P.d.state()).k, x = word(W, P.d); assert.equal(P.d.say(x), null); own[l.indexOf(P)][k] = x; } } throw new Error("the draft never ends"); }
const same = l => new Set(l.map(P => JSON.stringify(P.d.state()))).size === 1;

test("the whole evening on every phone, 4 and 8, people and computers: one bracket, the same on all of them, and one champion", async () => {
  for(const [n, people, seed] of [[4, 4, "a"], [4, 2, "b"], [8, 5, "c"], [8, 8, "d"]]){
    const W = world({seed}), l = await hall(W, n, people); assert.ok(l[0].d.host() && !l[1].d.host()); l[0].d.start(); const own = await draft(W, l); await W.run(null, 3000); assert.ok(same(l), "one state");
    const s = l[0].d.state(); l.forEach((P, i) => { assert.equal(s.bans.o[i].x, own[i].ban, "what was said is what stands"); assert.equal(s.choice.o[i].x, own[i].choice); }); assert.equal(new Set(Array.from({length: n}, (_, i) => l[1].d.name(i))).size, n, "everybody has a name of their own");
    for(let k = 0; k < 12 && C.champion(l[0].d.state()) == null; k++){
      const P = l.find(x => x.d.match()); if(!P){ assert.ok(await W.run(() => l.some(x => x.d.match()) || C.champion(l[0].d.state()) != null), "a round of computers alone goes on by itself"); continue; }
      const m = P.d.match(), Q = m.who ? l.find(x => x.d.me === m.ctx.foe) : null;
      if(Q){ assert.ok(await W.run(() => P.d.match().table && Q.d.match().table)); const a = NET.tableOf(P.d.code, P.d.match().table), b = NET.tableOf(Q.d.code, Q.d.match().table); assert.deepEqual(a, b, "both make the same table"); assert.match(a.code, /^[A-Z]{4}$/); assert.match(a.key, /^[0-9a-f]{32}$/); assert.equal(P.d.match().urlFirst + Q.d.match().urlFirst, 1); assert.equal(m.hero, Q.d.match().foe); }
      const win = W.rnd() < .5, id = m.ctx.i; P.ended(win); if(Q) Q.ended(!win); assert.ok(await W.run(() => l.every(x => C.bracket(x.d.state())[id].how != null)), "everybody hears of it"); assert.equal(C.bracket(P.d.state())[id].win, win ? m.ctx.seat : m.ctx.foe);
    }
    await W.run(() => l.every(x => C.champion(x.d.state()) != null)); assert.ok(C.champion(l[0].d.state()) != null && same(l)); l.forEach(P => { P.d.dispose(); });
  }
});
test("computers pick one after another on every screen, though the room has them all at once", async () => {
  const W = world({seed: "slow"}), l = await hall(W, 8, 1), d = l[0].d; d.start(); await W.run(() => owes(d)); d.say(null); const seen = []; d.on(() => { const s = d.state(), k = s.picks.length; if(!seen.length || seen[seen.length - 1][0] !== k) seen.push([k, W.now()]); });
  await W.run(() => owes(d)); const at = C.pickers({...d.state(), picks: []}).findIndex(x => x.seat === 0); assert.equal(d.state().picks.length, at); const steps = seen.filter(x => x[0] > 0); assert.deepEqual(steps.map(x => x[0]), Array.from({length: at}, (_, i) => i + 1)); steps.slice(1).forEach((x, i) => assert.ok(x[1] - steps[i][1] >= NET.TIMES.STEP));
  assert.ok(d.left() > 25000 && d.left() <= 30000, "and my time begins when I can see it: " + d.left());
});
test("a word is shown at once, and is said until it is heard: lost questions, lost answers, a server that is away", async () => {
  const W = world({seed: "lost"}), l = await hall(W, 4, 2), [a, b] = l.map(P => P.d); a.start(); await W.run(() => owes(a) && owes(b)); const x = word(W, a); W.lose = 2; a.say(x); assert.equal(owes(a), false, "it is said, as far as I can see"); assert.equal(a.sealed(), x); assert.equal(a.say(x), "not now");
  await W.run(() => a.lost()); await W.run(() => !a.lost()); assert.equal(W.row(a.code).hid.ban[a.me].x, x); W.loseAnswer = 1; const y = word(W, b); b.say(y); await W.run(() => owes(a) || owes(b)); assert.equal(a.state().bans.o[b.me].x, y);
  W.dead = true; const P = owes(a) ? a : b, w = word(W, P), at = P.state().picks.length; P.say(w); assert.deepEqual(P.state().picks[at], {seat: P.me, x: w}, "my pick lies there at once"); await W.run(null, 9000); assert.ok(P.lost()); W.dead = false; await W.run(() => !P.lost() && a.state().picks.length > at && b.state().picks.length > at); assert.deepEqual(W.row(a.code).cup.picks[at].x, w);
});
test("no push arrives: the room is asked again by itself", async () => {
  const W = world({seed: "deaf"}), l = await hall(W, 4, 3); W.deaf = true; l[0].d.start(); await W.run(() => l.every(P => P.d.state()), 60000); assert.ok(l.every(P => P.d.state())); await draft(W, l); await W.run(null, 45000); assert.ok(same(l));
});
test("what only another chair's key could seal is no push, and an old one changes nothing", async () => {
  const W = world({seed: "forged"}), l = await hall(W, 4, 2), d = l[0].d, rec = NET.kept(l[0].env, W.now()), topic = SHA.seatTopic(ROOM.rowId(rec.cup), 0, rec.key), other = NET.kept(l[1].env, W.now()); await W.run(null, 500); const was = JSON.stringify(d.room()), fake = {...d.room(), host: 1};
  for(const [ver, key] of [[99, other.key], [99, "x"], [0, rec.key]]){ const frames = [{ch: "cup", m: fake}]; W.bus.broadcast(topic, {ver, frames, mac: SHA.frameMac(key, ROOM.rowId(rec.cup), 0, ver, frames)}); await W.run(null, 400); assert.equal(JSON.stringify(d.room()), was); }
  assert.ok(!JSON.stringify(W.bus.log).includes(rec.key));
});
test("the time is up: what lies marked is said, and whoever marked nothing is said for", async () => {
  const W = world({seed: "clock"}), l = await hall(W, 4, 2), [a, b] = l.map(P => P.d); a.start(); await W.run(() => owes(a) && owes(b)); const x = word(W, a); a.mark(x); assert.ok(a.left() > 28000); await W.run(() => C.stepOf(b.state()).k !== "ban", 60000); assert.equal(b.state().bans.o[a.me].x, x); assert.equal(b.state().bans.o[b.me].x, null);
  await W.run(() => a.state().tree && b.state().tree, 9e5); assert.ok(same(l) && a.state().picks.filter(p => p.seat < 2).every(p => p.auto === 1), "two sleepers still come to a bracket");
});
test("a page that is loaded again goes on from the same place: its chair, what it has sealed, a game's end nobody had heard", async () => {
  const W = world({seed: "again"}), l = await hall(W, 4, 4), P = l[2]; l[0].d.start(); await W.run(() => owes(P.d)); const x = word(W, P.d); P.d.say(x); await W.run(null, 900); P.sit(); await W.run(() => !!P.d.state()); assert.equal(P.d.sealed(), x); assert.equal(owes(P.d), false);
  for(const Q of l) if(Q !== P) Q.d.say(null); await W.run(() => l.every(Q => C.stepOf(Q.d.state()).k === "pick")); await draft(W, l); const m = P.d.match(), Q = l.find(z => z.d.me === m.ctx.foe); W.dead = true; P.ended(false); await W.run(null, 3000); assert.ok(NET.kept(P.env, W.now()).end, "kept, because nobody heard it"); W.dead = false; P.sit(); await W.run(() => { const s = Q.d.state(); return C.bracket(s)[m.ctx.i].win === Q.d.me; }); assert.equal(NET.kept(P.env, W.now()).end, null);
});
test("two sit down at their table and each sees the other; one who waits alone goes through after three minutes; whoever goes for good is met by nobody", async () => {
  const W = world({seed: "sit"}), l = await hall(W, 4, 4); l[0].d.start(); await draft(W, l); await W.run(null, 2000); const P = l.find(x => x.d.match()), Q = l.find(x => x.d.me === P.d.match().ctx.foe), at = () => [P.d.match().near, Q.d.match().near]; assert.deepEqual(at(), [[0, 0], [0, 0]]);
  P.d.here(1); await W.run(() => Q.d.match().near[1] === 1, 5000); assert.deepEqual(at(), [[1, 0], [0, 1]]); assert.ok(P.d.match().wait > 170000 && Q.d.match().wait === null); Q.d.here(1); await W.run(() => P.d.match().near[1] === 1 && Q.d.match().near[0] === 1 && P.d.match().wait === null, 5000); assert.deepEqual(at(), [[1, 1], [1, 1]]);
  Q.d.here(0); await W.run(() => P.d.match().near[1] === 0 && P.d.match().wait > 0, 5000); assert.ok(P.d.match().wait > 170000); await W.run(() => P.d.match().wait === 0, 4e5); P.d.claim(); await W.run(() => !P.d.match(), 5000); await W.run(null, 2000); const g = C.bracket(l[0].d.state()).find(x => x.how); assert.deepEqual([g.win, g.how], [P.d.me, "away"]);
  const R = l.filter(x => x !== P && x !== Q); R[0].d.leave(); assert.equal(NET.kept(R[0].env, W.now()), null); await W.run(() => { const m = P.d.match(); return m && m.ctx.foe === R[1].d.me; }, 60000); assert.equal(C.bracket(P.d.state())[2].seats.length, 2);
});
test("doors that are shut say why, and an answer that was lost gives the same chair", async () => {
  const W = world({seed: "door"}), l = await hall(W, 4, 3), code = l[0].d.code, L = W.phone("Late"); let why = null; const go = (P, x) => { why = null; P.enter(x).then(r => { why = "seat " + r.seat; }, e => { why = e.why; }); return W.run(() => why != null); };
  await go(L, {how: "sit", cup: "NOROOM"}); assert.equal(why, "no-cup"); W.loseAnswer = 1; await go(L, {how: "sit", cup: code}); assert.equal(why, "seat 3"); assert.equal(W.row(code).chairs.filter(Boolean).length, 4); await go(W.phone("Fifth"), {how: "sit", cup: code}); assert.equal(why, "full"); l[0].d.start(); await W.run(() => !!L.d.state()); await go(W.phone("Sixth"), {how: "sit", cup: code}); assert.equal(why, "begun");
  await go(W.phone("\u200b "), {how: "open", n: 4}); assert.equal(why, "name"); W.dead = true; await go(W.phone("Off"), {how: "open", n: 4}); assert.equal(why, "unavailable");
});

const SAB = [
  ["the computers' picks fall all at once", [["while(seen < s.picks.length && !bot(s.picks[seen].seat)) seen++;", "seen = s.picks.length;"]], async N => { const W = world({seed: "slow", NET: N}), l = await hall(W, 8, 1), d = l[0].d; d.start(); await W.run(() => owes(d)); d.say(null); const k = []; d.on(() => k.push(d.state().picks.length)); await W.run(() => owes(d)); return new Set(k).size > 1; }],
  ["a lost word is not said again", [["return send(w, more); }); });", "throw e; }); });"]], async N => { const W = world({seed: "lost", NET: N}), l = await hall(W, 4, 2), a = l[0].d; a.start(); await W.run(() => owes(a)); await W.run(null, 2000); W.lose = 1; a.say(null); await W.run(null, 9000); return !!(W.row(a.code).hid.ban || [])[a.me]; }],
  ["any push is believed", [["SHA.frameMac(rec.key, id, me, p.ver, p.frames) !== p.mac", "false"]], async N => { const W = world({seed: "forged", NET: N}), l = await hall(W, 4, 2), rec = N.kept(l[0].env, W.now()), frames = [{ch: "cup", m: {...l[0].d.room(), host: 1}}]; await W.run(null, 500); W.bus.broadcast(SHA.seatTopic(ROOM.rowId(rec.cup), 0, rec.key), {ver: 99, frames, mac: "no"}); await W.run(null, 400); return l[0].d.host(); }],
  ["nobody asks when no push comes", [["later(\"beat\", BEAT, look);", ""]], async N => { const W = world({seed: "deaf", NET: N}), l = await hall(W, 4, 2); await W.run(null, 2000); W.deaf = true; l[0].d.start(); return W.run(() => !!l[1].d.state(), 60000); }],
  ["a game's end is not kept", [["y.end = e; }); return heard", "}); return heard"]], async N => { const W = world({seed: "again", NET: N}), l = await hall(W, 4, 4); l[0].d.start(); await draft(W, l); W.dead = true; l[1].ended(false); await W.run(null, 3000); return !!N.kept(l[1].env, W.now()).end; }]];
for(const [name, edits, f] of SAB) test("SABOTAGE: " + name, async () => { assert.equal(await f(NET), true, "as it stands"); assert.equal(await f(load("ui/cupnet.js", edits)), false, "seen"); });
test("every table's code is one the room takes (one in six was not: it held an L)", () => {
  const R = require("../engine/room.js"), fs = require("fs"), src = fs.readFileSync(require.resolve("../ui/cupnet.js"), "utf8"), line = src.match(/LETTERS = "([A-Z]+)"/)[1];
  for(let i = 0; i < 3000; i++){ const c = NET.tableOf("ABCDEF", {tag: "tag" + i}).code; assert.ok(R.isValid(c) && R.normalize(c) === c, c); }
  assert.ok([...line].every(x => R.ALPHABET.includes(x)), "a letter no table is called by: " + [...line].filter(x => !R.ALPHABET.includes(x))); assert.ok(!R.isValid("DXLM"), "SABOTAGE: the code that did not open");
});
test("the host's phone dies: the others are told that they may lead, and settle a game; a host who plays is heard once a minute", async () => {
  const W = world({seed: "dead-host"}), l = await hall(W, 4, 3), [A, B] = l; assert.ok(await W.run(() => A.d.leads())); assert.ok(A.d.host() && !B.d.leads()); A.d.start(); await draft(W, l); await W.run(null, 3000);
  A.d.dispose(); for(let i = 0; i < 5; i++){ NET.beat(A.env, A.T); await W.run(null, 60000); } assert.ok(!B.d.leads(), "it is playing, and says so"); assert.ok(await W.run(() => B.d.leads(), 4e5), "and then it is silent"); assert.ok(!B.d.host());
  const g = C.bracket(B.d.state()).find(x => x.live && x.seats.includes(0)); B.d.rule(g.i, g.seats.find(x => x !== 0)); await W.run(null, 2000); assert.equal(C.bracket(l[2].d.state())[g.i].how, "forfeit", "everybody reads it");
});
