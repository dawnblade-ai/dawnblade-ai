/* A5, YOUR NUMBERS OVER MANY GAMES (ui/sums.js, v9.37): one small sum a game, kept beside the shelf and longer than it. Held here over real games: the sum
   holds the count's own figures; many games add up; a game from before v9.37 has no gifts and never a 0 for them; 200 and no more, oldest out; a full
   phone loses the oldest sums and nothing else; the hero's page and the page itself count the same games. The page is tools/ui-sums-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = globalThis.DawnUIAgain = require("../ui/again.js"), T = globalThis.DawnUITally = require("../ui/tally.js"); globalThis.DawnUILook = require("../ui/look.js");
const H = globalThis.DawnUIShelf = require("../ui/shelf.js"), N = globalThis.DawnUISums = require("../ui/sums.js"), B = require("../ui/backup.js"), CV = require("../ui/circuit-view.js");
const mem = max => { const m = new Map(); const size = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { if(max && size() - (m.has(k) ? k.length + m.get(k).length : 0) + k.length + String(v).length > max) throw new Error("QuotaExceededError"); m.set(k, String(v)); }, removeItem: k => m.delete(k), get length(){ return m.size; }, key: i => [...m.keys()][i], m}; };
const env0 = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T}), J = env0.DawnJudge, SP = env0.DawnSparring, on = max => Object.assign({}, env0, {localStorage: mem(max)});
function game(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env0);
  while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; }
  return rec;
}
const RECS = [game("bravo", "dash", "n1", 0), game("bravo", "dash", "n2", 1), game("bravo", "briar", "n3", 0)], CS = RECS.map(r => T.count(r, env0)), AT = i => 1e12 + i * 6e4;
const id = (rec, at) => [rec.seed, rec.hero, rec.foe, at.toString(36)].join("."), json = x => JSON.parse(JSON.stringify(x));
const LOOKS = N.ROW.filter(k => k !== "lost");

test("a game's sum is the count's own figures, both sides, and small", () => {
  const env = on(); RECS.forEach((r, i) => assert.equal(N.keep(id(r, AT(i)), r, CS[i], env), true));
  const all = N.games("bravo", null, env); assert.equal(all.length, 3); for(const v of env.localStorage.m.values()) assert.ok(v.length < 3500, v.length + " characters");
  all.forEach((g, i) => { const c = CS[i]; assert.deepEqual([g.hero, g.foe, g.winner, g.first, g.turn, g.known], ["bravo", RECS[i].foe, c.over.winner, RECS[i].first, c.turn, true]);
    [0, 1].forEach(s => { N.TOT.forEach(k => assert.equal(g.seats[s][k], c.seats[s][k], k)); const want = Object.values(c.seats[s].rows).filter(r => LOOKS.some(k => r[k]));
      assert.ok(want.length > 5); assert.deepEqual(g.seats[s].rows.map(r => [r.name, ...N.ROW.map(k => r[k])]), want.map(r => [r.name, ...N.ROW.map(k => r[k])])); }); });
});
test("many games add up, by matchup too, and each number says how many games it stands on", () => {
  const env = on(); RECS.forEach((r, i) => N.keep(id(r, AT(i)), r, CS[i], env));
  assert.deepEqual(N.foes("bravo", env), [{foe: "dash", n: 2}, {foe: "briar", n: 1}]); assert.equal(N.games("bravo", "dash", env).length, 2); assert.equal(N.games("dash", null, env).length, 0, "the hero played, not the hero met");
  const o = N.gather(N.games("bravo", null, env)); assert.deepEqual([o.n, o.known, o.won + o.lost + o.drawn], [3, 3, 3]); assert.equal(o.won, CS.filter(c => c.over.winner === 0).length);
  [0, 1].forEach(s => { N.TOT.forEach(k => assert.equal(o.seats[s][k], CS.reduce((n, c) => n + c.seats[s][k], 0), k));
    o.cards[s].forEach(r => { const each = CS.map(c => c.seats[s].rows[r.name]).filter(x => x && LOOKS.some(k => x[k])); assert.equal(r.in, each.length, r.name); N.ROW.forEach(k => assert.equal(r[k], each.reduce((n, x) => n + x[k], 0), r.name + " " + k)); assert.equal(r.uses, r.played + r.blocks + r.pitched + r.spent || r.attacks || r.hits); }); });
  const L = N.ranked(o.cards[0], o, "game"), v = L.map(r => { const x = N.value(r, o, "game"); return (x.own || 0) + (x.lent || 0); }); assert.deepEqual(v, v.slice().sort((a, b) => b - a));
  const sent = o.cards[0].reduce((n, r) => n + r.sent, 0); assert.equal(sent, o.seats[0].sent, "no card's damage is missing");
  assert.equal(N.headWords({n: 3, won: 1, lost: 1, drawn: 1}), "3 games: 1 won, 1 lost, 1 drawn."); assert.equal(N.headWords({n: 1, won: 1, lost: 0, drawn: 0}), "1 game: 1 won, 0 lost."); assert.equal(N.headWords({n: 0}), "No games yet.");
});
test("a value for each game and for each use, and no number where there is none", () => {
  const r = {sent: 6, blocked: 3, prevented: 0, gained: 0, attacks: 2, blocks: 1, uses: 5, gave: 4, took: 0}, o = {n: 4, known: 2}, z = {sent: 0, blocked: 0, prevented: 0, gained: 0, attacks: 0, blocks: 0, uses: 3, gave: 0, took: 0};
  assert.deepEqual(N.value(r, o, "game"), {own: 9 / 4, lent: 4 / 2}, "a gift is shared over the games that know of gifts"); assert.deepEqual(N.value(r, {n: 4, known: 4}, "use"), {own: 9 / 5, lent: 4 / 5});
  assert.deepEqual(N.value(z, o, "game"), {own: null, lent: null}, "a card that was only pitched has no number, not a 0"); assert.deepEqual(N.value({...z, uses: 0}, o, "use"), {own: null, lent: null}); assert.deepEqual(N.value({...z, attacks: 1}, o, "game").own, 0, "an attack for nothing is a fact");
});
test("a game kept before v9.37 is taken in from its kept numbers, knows no gifts, and says so", () => {
  const env = on(); globalThis.localStorage = null;
  RECS.slice(0, 2).forEach((r, i) => { globalThis.DawnUISums = null; H.keep(id(r, AT(i)), r, env); globalThis.DawnUISums = N; });
  /* as v9.36 wrote it: a row stops before the gifts, and nobody asked whether power went unnamed */
  const k0 = H.KEY + id(RECS[0], AT(0)), o = JSON.parse(env.localStorage.getItem(k0)); const strip = x => { if(Array.isArray(x)) x.forEach(strip); else if(x && typeof x === "object") Object.values(x).forEach(strip); };
  const c0 = H.openCount(o.c, (name, pitch) => ({name, pitch, img: null})); assert.equal(c0.seats[0].rows[Object.keys(c0.seats[0].rows)[0]].got != null, true);
  c0.seats.forEach(s => { delete s.gave; delete s.took; Object.values(s.rows).forEach(r => { delete r.gave; delete r.took; delete r.got; }); }); delete c0.unnamed;
  N.keep("probe.bravo.dash.1", RECS[0], c0, env); const old = N.games("bravo", "dash", env)[0]; assert.equal(old.known, false); env.localStorage.removeItem(N.KEY + "probe.bravo.dash.1");
  assert.equal(N.adopt(env), 2); assert.equal(N.adopt(env), 0, "once"); assert.equal(N.games("bravo", "dash", env).length, 2);
  const fresh = N.games("bravo", "dash", env)[1], g = N.gather([old, fresh]); assert.deepEqual([g.n, g.known], [2, 1]); assert.match(N.noteWords(g), /Only 1 of these 2 games can say which card gave a bonus\./);
  const only = N.gather([old]); assert.ok(only.cards[0].every(r => r.gave === null && r.took === null && r.got === null), "nobody knows is not 0"); assert.ok(only.cards[0].every(r => N.value(r, only, "game").lent === null)); assert.match(N.noteWords(only), /This game was kept before Dawnblade could say/); assert.doesNotMatch(N.noteWords(N.gather([fresh])), /can say|before/);
  const u = json(CS[0]); u.unnamed = [1, 0]; assert.equal(N.sumOf(RECS[0], u).k, 0, "power nobody named: the game does not claim to know");
  const half = N.gather([{...fresh, known: false}, fresh]), alone = N.gather([fresh]), sum = o => o.cards[0].reduce((n, r) => n + (r.gave | 0) + (r.got | 0), 0); assert.ok(sum(alone) > 0); assert.equal(sum(half), sum(alone), "and what it half knows is not added");
});
test("the shelf writes the sum with the game, and a sum outlives the thirty", () => {
  const env = on(), r = RECS[0]; H.keep(id(r, AT(0)), r, env); assert.deepEqual(N.ids(env), [id(r, AT(0))]); H.clear(env); assert.deepEqual(N.ids(env), [id(r, AT(0))], "clearing the kept games leaves the numbers");
});
/* v9.92: the record's own numbers (ui/circuit.js `lifetime`). Sabotaged: the hits of both sides asked, the last blow cut at the life that was left, a sum read as the other seat's */
test("four numbers a game for the record, and the games from before get theirs from what this phone still has", () => {
  const C = globalThis.DawnUICircuit = require("../ui/circuit.js"), env = on();
  CS.forEach(c => { const b = T.brief(c), mine = c.turns.flatMap(t => t.hits).filter(h => h.by === 0), top = Math.max(...mine.map(h => h.through + h.past));
    assert.deepEqual([b.d, b.b, b.h], [c.seats[0].through, c.seats[0].blocked, top]); assert.ok(b.h > 0 && mine.some(h => h.name === b.by && h.through + h.past === b.h)); });
  assert.ok(CS.some(c => c.over.winner === 0 && c.seats[0].past > 0), "a game here ends past 0 life, or the last blow is not asked");
  let s = C.empty("d"); RECS.forEach((r, i) => { const w = CS[i].over.winner; s = C.record(s, {id: id(r, AT(i)), at: AT(i), kind: "ai", me: r.hero, foe: r.foe, level: "sharp", result: w === 0 ? "w" : w === 1 ? "l" : "d", how: "life", turns: CS[i].turn, life: [0, 0], first: 0}, []).store; });
  H.keep(id(RECS[0], AT(0)), RECS[0], env); N.keep(id(RECS[1], AT(1)), RECS[1], CS[1], env);   /* one whole game, one sum, one gone */
  const f = N.fill(s, env); assert.deepEqual(f.games[0].num, T.brief(CS[0])); assert.deepEqual(f.games[1].num, {d: CS[1].seats[0].through, b: CS[1].seats[0].blocked, h: 0, by: null}); assert.equal(f.games[2].num, undefined);
  assert.equal(N.fill(f, env), null, "once"); const l = C.lifetime(f, "solo"); assert.deepEqual([l.n, l.known, l.d, l.h], [3, 2, CS[0].seats[0].through + CS[1].seats[0].through, T.brief(CS[0]).h]);
});
test("two hundred and no more, oldest out; the same game twice is one", () => {
  const env = on(), r = RECS[0]; env.localStorage.setItem("dawnblade.circuit", "the record"); for(let i = 0; i < 203; i++) env.localStorage.setItem(N.KEY + id(r, AT(i)), "{}");
  N.keep(id(r, AT(300)), r, CS[0], env); let all = N.ids(env); assert.equal(all.length, N.MOST); assert.equal(all[199], id(r, AT(300))); assert.equal(all[0], id(r, AT(4))); N.keep(all[199], r, CS[0], env); assert.equal(N.ids(env).length, N.MOST); assert.equal(env.localStorage.getItem("dawnblade.circuit"), "the record");
});
test("a full phone: the oldest sums give way, nothing else does; damage and no storage are no crash", () => {
  const one = JSON.stringify(N.sumOf(RECS[0], CS[0])).length + N.KEY.length + 25, env = on(Math.round(one * 2.5) + 400); env.localStorage.setItem("mine", "x".repeat(300));
  for(let i = 0; i < 4; i++) assert.equal(N.keep(id(RECS[0], AT(i)), RECS[0], CS[0], env), true); assert.deepEqual(N.ids(env), [2, 3].map(i => id(RECS[0], AT(i)))); assert.equal(env.localStorage.getItem("mine").length, 300);
  const tiny = on(400); tiny.localStorage.setItem("mine", "x"); assert.equal(N.keep(id(RECS[0], AT(0)), RECS[0], CS[0], tiny), false); assert.equal(tiny.localStorage.getItem("mine"), "x");
  const bad = on(); bad.localStorage.setItem(N.KEY + id(RECS[0], AT(1)), "{not json"); bad.localStorage.setItem(N.KEY + id(RECS[0], AT(2)), '{"v":1,"s":[]}'); bad.localStorage.setItem(N.KEY + "short", "{}"); assert.deepEqual(N.games("bravo", null, bad), []);
  assert.equal(N.keep("x.a.b.1", RECS[0], CS[0], {...env0, localStorage: null}), false); assert.deepEqual(N.ids({localStorage: null}), []); assert.equal(N.adopt({localStorage: null}), 0);
});
test("a seed may hold dots; the hero and the hero met are read from the end", () => {
  assert.deepEqual(N.whose("1.5.x.bravo.dash.lq0"), {hero: "bravo", foe: "dash"}); assert.deepEqual(N.whose("7.fai.ira.a1"), {hero: "fai", foe: "ira"}); assert.equal(N.whose("a.1"), null);
});
test("the button's number is the page's: the kept games and the sums, each game once", () => {
  const env = on(), keys = [H.KEY + "7.bravo.dash.a1", N.KEY + "7.bravo.dash.a1", N.KEY + "1.5.bravo.dash.a2", N.KEY + "7.bravo.briar.a3", N.KEY + "7.dash.bravo.a4", "dawnblade.circuit"], was = [globalThis.localStorage, globalThis.DawnUILazy];
  globalThis.localStorage = Object.fromEntries(keys.map(k => [k, "{}"])); globalThis.DawnUILazy = {can: () => true};
  try { assert.deepEqual([CV.numbers("bravo"), CV.numbers("bravo", "dash"), CV.numbers("dash"), CV.numbers("ira")], [3, 2, 1, 0]); globalThis.DawnUILazy = {can: () => false}; assert.equal(CV.numbers("bravo"), 0, "a page that cannot open it does not offer it"); }
  finally { globalThis.localStorage = was[0]; globalThis.DawnUILazy = was[1]; }
});
test("the backup carries the sums, and says so in words", () => {
  const env = on(), k = id(RECS[0], AT(0)); N.keep(k, RECS[0], CS[0], env); const kept = B.kept(env.localStorage); assert.ok(kept[N.KEY + k]); assert.equal(B.contents(null, kept), "the numbers of a game"); assert.equal(B.contents(null, {[N.KEY + "1.a.b.1"]: "{}", [N.KEY + "1.a.b.2"]: "{}"}), "2 games' numbers");
});
test("facts, never verdicts; and the words fit both sides", () => {
  const code = fs.readFileSync(path.join(__dirname, "..", "ui", "sums.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, ""); assert.doesNotMatch(code, /coach|explain\(|costOf|mistake|should|better|worse|best|strong|weak|cut this|DawnSparring/i);
  const r = {in: 2, attacks: 3, played: 3, blocks: 1, sent: 12, blocked: 3, prevented: 0, gained: 0, hits: 0, pitched: 0, spent: 0, lost: 0, got: 4, gave: 0, took: 0, extra: 6};
  assert.equal(N.cardWords(r, {n: 3}, "Dash"), "In 2 of 3 games: attacked 3 times, blocked once. 4 of its damage came from other cards."); assert.match(N.cardWords({...r, sent: 0, got: null}, {n: 1}, "Dash"), /^In 2 of 1 game: /);
});
