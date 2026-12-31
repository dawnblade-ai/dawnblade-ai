/* A4, GAMES KEPT (ui/shelf.js, v9.35): the last 30 games against the computer stay on the phone with their numbers. Held here over three real games:
   the record and its count come back the same, byte for byte; a game this version plays out differently shows the kept numbers and no replay; thirty and
   no more, oldest out; a full phone loses the oldest kept games and nothing else; the backup carries them. The page is tools/ui-shelf-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), M = require("../ui/moments.js"), B = require("../ui/backup.js"), H = require("../ui/shelf.js");
const mem = max => { const m = new Map(); const size = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { if(max && size() - (m.has(k) ? k.length + m.get(k).length : 0) + k.length + String(v).length > max) throw new Error("QuotaExceededError"); m.set(k, String(v)); }, removeItem: k => m.delete(k), get length(){ return m.size; }, key: i => [...m.keys()][i], m}; };
const env0 = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T}), J = env0.DawnJudge, SP = env0.DawnSparring, on = max => Object.assign({}, env0, {localStorage: mem(max)});

function game(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env0);
  while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push(rec.actions.length % 7 ? {s, a} : {s, a, n: 1234, d: 1}); g = J.reduce(g, a, s).state; }
  return rec;
}
const RECS = [game("fai", "dash", "124", 0), game("viserai", "kayo", "q1", 1), game("blaze", "briar", "q3", 1)], id = (rec, at) => [rec.seed, rec.hero, rec.foe, at.toString(36)].join(".");
const json = x => JSON.parse(JSON.stringify(x));

test("a record comes back the same, and small", () => {
  for(const rec of RECS){ const t = JSON.stringify(H.packRec(rec)); assert.deepEqual(H.openRec(JSON.parse(t)), rec); assert.ok(t.length < JSON.stringify(rec).length * .6, t.length + " of " + JSON.stringify(rec).length); }
  const odd = {hero: "a", foe: "b", seed: "1", actions: [{s: 1, a: {t: "choose", ids: ["x", {k: 1}], on: false}}, {s: 0, a: {}}, {s: 0, a: {t: "pass"}, n: 0}]}; assert.deepEqual(H.openRec(json(H.packRec(odd))), odd);
});
test("its numbers come back the same: every turn, hit, card and total, and the highlights they make", () => {
  for(const rec of RECS){
    const c = T.count(rec, env0), pics = {}; c.turns.forEach(t => t.hits.forEach(h => pics[h.name] = h.face)); c.seats.forEach(s => Object.values(s.rows).forEach(r => pics[r.name] = r.face)); H.nextOf(c).forEach(x => pics[x.name] = pics[x.name] || x);
    const b = H.openCount(json(H.packCount(c, env0)), (name, pitch) => Object.assign({}, pics[name], {name, pitch, img: (pics[name] || {}).img || null}));
    assert.deepEqual(b.seats, json(c.seats)); assert.deepEqual(b.line, json(c.line)); assert.deepEqual([b.over, b.turn, b.life, b.loose], json([c.over, c.turn, c.life, c.loose]));
    const bare = json(c.turns); bare.forEach(t => t.at = null); assert.deepEqual(json(b.turns), bare); assert.deepEqual(b.left, json([0, 1].map(i => T.left(c.end, i, env0)))); assert.deepEqual(b.next.map(x => x.name), H.nextOf(c).map(x => x.name));
    assert.deepEqual(json(M.momentsOf(b, "Zed")), json(M.momentsOf(c, "Zed")));
  }
});
test("kept, listed newest first, and opened whole", () => {
  const env = on(); RECS.forEach((r, i) => assert.equal(H.keep(id(r, 1e12 + i * 6e4), r, env), true));
  assert.deepEqual(H.ids(env), RECS.map((r, i) => id(r, 1e12 + i * 6e4)).reverse()); const size = [...env.localStorage.m.values()].reduce((n, v) => n + v.length, 0) / 3; assert.ok(size < 20000, "about " + Math.round(size) + " characters a game");
  RECS.forEach((r, i) => { const x = H.open(id(r, 1e12 + i * 6e4), env); assert.equal(x.old, false); assert.deepEqual(x.rec, r); assert.ok(x.res.end && x.res.turns.some(t => t.at), "counted again: the choices to play from are there"); });
  assert.equal(H.has(id(RECS[0], 1e12), env), true); assert.equal(H.has("nothing", env), false); assert.equal(H.open("nothing", env), null);
});
test("a game this version plays out differently shows what was counted then, and says so", () => {
  const env = on(), r = RECS[0], k = id(r, 1e12); H.keep(k, r, env); const real = T.count(r, env0);
  const edit = f => { const o = JSON.parse(env.localStorage.getItem(H.KEY + k)); f(o); env.localStorage.setItem(H.KEY + k, JSON.stringify(o)); return H.open(k, env); };
  let x = edit(o => { o.c.life = [3, 0]; }); assert.equal(x.old, true, "another life"); assert.deepEqual(x.res.life, [3, 0], "the kept numbers, not today's"); assert.ok(x.res.turns.every(t => t.at === null), "and nowhere to play from"); assert.ok(x.res.turns.flatMap(t => t.hits).some(h => h.face.img), "with their pictures");
  x = edit(o => { o.c.life = real.life; o.c.turn = 99; }); assert.equal(x.old, true, "another turn"); x = edit(o => { o.c.turn = real.turn; o.c.over = {winner: real.over.winner ? 0 : 1}; }); assert.equal(x.old, true, "another winner"); x = edit(o => { o.c.over = real.over; }); assert.equal(x.old, false, "the same again");
  x = edit(o => { o.r.actions[4] = [0, 99999]; }); assert.equal(x.old, true, "a move the rules refuse today"); assert.equal(x.res.turn, real.turn);
  env.localStorage.setItem(H.KEY + k, "{not json"); assert.equal(H.open(k, env), null, "damaged: nothing, not a crash");
});
test("a split card in a kept game still lies on its side, and no other card does (J527)", () => {
  const env = on(), r = RECS[2], k = id(r, 1e12); H.keep(k, r, env); const o = JSON.parse(env.localStorage.getItem(H.KEY + k)); o.c.turn = 99; env.localStorage.setItem(H.KEY + k, JSON.stringify(o));
  const x = H.open(k, env), rows = x.res.seats.flatMap(s => Object.values(s.rows)); assert.equal(x.old, true, "read from the kept numbers");
  const split = rows.filter(q => / \/\/ /.test(q.name)); assert.ok(split.length, "Briar played one"); assert.deepEqual(rows.filter(q => !!q.face.hz !== / \/\/ /.test(q.name)).map(q => q.name), []);
});
test("thirty and no more, oldest out; the same game twice is one", () => {
  const env = on(), r = {...RECS[0]}; env.localStorage.setItem("dawnblade.circuit", "the record"); for(let i = 0; i < 33; i++) env.localStorage.setItem(H.KEY + id(r, 1e12 + i * 6e4), "{}");
  H.keep(id(r, 1e12 + 40 * 6e4), r, env); let all = H.ids(env); assert.equal(all.length, H.MOST); assert.equal(all[0], id(r, 1e12 + 40 * 6e4)); assert.equal(all[29], id(r, 1e12 + 4 * 6e4), "the oldest are out");
  H.keep(all[0], r, env); assert.equal(H.ids(env).length, H.MOST); H.clear(env); assert.deepEqual([...env.localStorage.m.keys()], ["dawnblade.circuit"]);
});
test("a full phone: the oldest kept games give way, nothing else does, and a game that cannot fit is not kept", () => {
  const one = (() => { const e = on(); H.keep(id(RECS[0], 1e12), RECS[0], e); return [...e.localStorage.m].reduce((n, [k, v]) => n + k.length + v.length, 0); })();
  const env = on(Math.round(one * 2.5) + 400); env.localStorage.setItem("mine", "x".repeat(300)); for(let i = 0; i < 4; i++) assert.equal(H.keep(id(RECS[0], 1e12 + i * 6e4), RECS[0], env), true);
  assert.deepEqual(H.ids(env), [3, 2].map(i => id(RECS[0], 1e12 + i * 6e4))); assert.equal(env.localStorage.getItem("mine").length, 300);
  const tiny = on(500); tiny.localStorage.setItem("mine", "x"); assert.equal(H.keep(id(RECS[0], 1e12), RECS[0], tiny), false); assert.equal(tiny.localStorage.getItem("mine"), "x");
  assert.equal(H.keep("x.1", RECS[0], {...env0, localStorage: null}), false, "no storage at all is no crash");
});
test("the backup carries them, and one already here stays as it is", () => {
  const env = on(), k = id(RECS[0], 1e12); H.keep(k, RECS[0], env); const kept = B.kept(env.localStorage); assert.ok(kept[H.KEY + k]); assert.equal(B.contents(null, kept), "a game to look back on");
  assert.equal(B.contents(null, {[H.KEY + "a.1"]: "{}", [H.KEY + "a.2"]: "{}"}), "2 games to look back on");
});
