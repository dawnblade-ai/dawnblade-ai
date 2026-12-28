/* test/leanparley.test.js — A RANKED TABLE BEFORE ITS DEAL (B7c; docs/MULTIPLAYER.md "B7c as built"): the real server (server/referee.js `opSit`, `opSay`) hears two lists of
   words signed with real keys, over a clock the drill moves. engine/parley.js is the rule. What is pinned: a player who walks away from a throw, a call or any word of a draft
   loses, and not a moment before their two minutes are gone; an honest phone that was away loses nothing; and none of the ways to lie about it works. */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const F = require("./helpers/serverfakes.js"), H = require("../engine/heads.js"), L = require("../engine/lobby.js"), DR = require("../engine/draft.js"), P0 = require("../engine/parley.js"), HS = require("../engine/house.js");
const {W} = require("../tools/selfplay.js");
const ROOT = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8"), MIN = 60000, POOL = Object.keys(W.DECKS), BUILD = "b";
/* the server, with one line of it (or of the rule's) changed */
function loadServer(edits){
  const src = {"server/referee.js": read("server/referee.js"), "engine/parley.js": read("engine/parley.js")};
  for(const [f, a, b] of edits || []){ assert.equal(src[f].split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src[f] = src[f].replace(a, () => b); }
  const load = (f, req) => { const m = {exports: {}}; new Function("module", "exports", "require", "self", src[f])(m, m.exports, req, undefined); return m.exports; };
  const parley = load("engine/parley.js", p => require(path.join(ROOT, "engine", p)));
  return load("server/referee.js", p => /parley\.js$/.test(p) ? parley : require(path.join(ROOT, "server", p)));
}
const jsonb = v => Array.isArray(v) ? v.map(jsonb) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, jsonb(v[k])])) : v;
const json = v => JSON.parse(JSON.stringify(v)), seeded = n => { let x = (n * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
let KEYS = null;

/* a ranked table two people have found. `W.next()` says the next word an honest pair would say (both lists hold it: the line works); `say(seat, o)` is that phone's word to the server */
async function table(server, o){
  o = o || {}; const k = KEYS || (KEYS = [await H.mint(), await H.mint()]), signs = k.map(x => H.signer(x.jwk)), rand = seeded(7);
  const mem = F.memStore(), store = {...mem, put: (id, row, v) => mem.put(id, jsonb(row), v)}, idp = F.memIdentity(), rat = F.withRatings(), pokes = [0, 0]; let clock = 1700000000000;
  const deps = {store, build: BUILD, heroes: () => POOL, now: () => clock, rand: () => () => 0.5, broadcast: (topic, p) => { for(const s of [0, 1]) if(topic === server.topic(id, s, keys[s])){ if(p.frames.some(f => f.ch === "court")) pokes[s]++; } },
    deal: () => { throw new Error("nothing is dealt here"); }, identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: e => { throw e; }, ...rat.deps()};
  const go = async req => json(await server.handle(json(req), deps)), pl = (pid, name) => { const tok = idp.issue(pid); idp.rename(pid, name, server.nameFold(name)); return tok; };
  const toks = [pl("P-alpha", "Alpha One"), pl("P-bravo", "Bravo Two")], keys = [null, null], id = (await go({op: "create", identity: {token: toks[0]}, ranked: true, lean: true})).table;
  for(const tok of toks){ const a = await go({op: "join", table: id, identity: {token: tok}}); keys[a.seat] = a.frames.find(f => f.ch === "judge" && f.key).key; }
  let lob = L.newLobby({code: id, judge: false, lean: true, pool: POOL});
  const lists = [[], []], kept = {}, cm = [null, null], rules = o.rules || L.RANKED_RULES;
  const T = {id, keys, k, rat, pokes, go, lists, deps, lob: () => lob, tick: ms => { clock += ms; }, row: () => store.row(id), heard: [null, null],
    sign: async (seat, i, m, by) => ({m, g: await signs[by == null ? seat : by](P0.text(id, seat, i, m))}),
    word: async m => { const r = L.reduce(lob, m); assert.equal(r.error, null, m.t + ": " + JSON.stringify(r.error)); assert.ok(!r.state.fault, r.state.fault); lob = r.state; lists[m.seat].push(await T.sign(m.seat, lists[m.seat].length, m)); return m; },
    sit: s => go({op: "sit", table: id, seat: s, key: keys[s], pk: k[s].pk}),
    words: from => lists.map((l, s) => ({from: from ? from[s] : 0, ws: from ? l.slice(from[s]) : l.slice()})),
    say: (s, w) => go({op: "say", table: id, seat: s, key: keys[s], words: T.words(), have: lists.map(l => l.length), ...(w || {})}),
    ask: (s, w) => go({op: "say", table: id, seat: s, key: keys[s], ...(w || {})}),
    commit: (s, x) => { const c = cm[s]; return go({op: "commit", table: id, seat: s, key: keys[s], deckC: c.msg.c, pk: c.msg.pk, heroes: lob.heroes, words: T.words(), ...(s ? {} : {seedC: lob.seedC}), ...(x || {})}); },
    /* who has to speak now, and what an honest phone would say */
    owes: () => P0.owing(lob), stage: () => { const st = L.stepOf(lob); return st === "draft" ? DR.stepOf(lob.draft).k : st; },
    next: async seat => {
      const s = seat == null ? T.owes()[0] : seat, st = L.stepOf(lob);
      if(lob.builds[s] == null) return T.word(L.hello(s, BUILD, true, rules));
      if(s === 0 && lob.seedC == null){ const c = L.seedCommitMsg(rand, 0); kept.seedH = c.seedH; return T.word(c.msg); }
      if(st === "hero") return T.word(L.hero(s, ["enigma", "azalea"][s]));
      if(st === "throw"){ const r = lob.round || 0, id2 = "t" + s + r; if(lob.seals[s] == null){ const t = L.throwSeal(s, r, ["paper", "rock"][s], rand); kept[id2] = t.open; return T.word(t.seal); } return T.word(kept[id2]); }
      if(st === "draft"){ const d = lob.draft, k2 = DR.stepOf(d).k;
        if(k2 === "choice"){ const c = DR.chooseFor(s, DR.holds(d, s)[0], rand); kept["d" + s] = c.open; return T.word(L.draftWord(c.seal)); }
        if(k2 === "open") return T.word(L.draftWord(kept["d" + s]));
        return T.word(L.draftWord(DR.word(d, s, DR.defaultFor(d, s, POOL)))); }
      if(st === "seat") return T.word(L.seating(s, "first"));
      if(st === "board"){ if(!kept["b" + s]) kept["b" + s] = L.sideboard(s, [], {}, rand); return T.word(lob.boardCs && lob.boardCs[s] != null ? kept["b" + s].open : kept["b" + s].seal); }
      if(lob.deckCs[s] == null){ cm[s] = L.deckCommitMsg(rand, s, lob.boards[s], k[s].pk); if(!o.nocommit) assert.ok((await T.commit(s)).ok, "the commitment is taken"); return T.word(cm[s].msg); }
      if(lob.seedG == null) return T.word(L.seedAnswer(rand)); return T.word(L.seedReveal(kept.seedH, 0)); },
    to: async (f, most) => { for(let i = 0; i < 80 && !f(T); i++) await T.next(); assert.ok(f(T), "never came to it: " + T.stage()); }};
  T.cm = cm;
  if(o.sit !== 0){ await T.next(0); await T.next(1); for(const s of [0, 1]) assert.ok((await T.sit(s)).ok); }
  return T;
}
const plays = (T, r) => { assert.ok(r.ok && !r.result && !r.disputed, JSON.stringify(r)); assert.equal(T.rat.results.size, 0); };
const lost = (T, r, winner, failed) => { assert.deepEqual([r.ok, r.result && r.result.winner, r.result && r.result.how, r.result && r.result.turns, T.rat.results.size], [true, winner, "forfeit", 0, 1], JSON.stringify(r)); if(failed) assert.deepEqual(T.row().audit, {checked: true, failed}); };
/* the other phone goes silent wherever this lobby stands: called, timed to the millisecond, and lost */
async function silence(T){
  const foe = T.owes()[0], me = 1 - foe; let r = await T.say(me, {call: true});
  if(T.owes().length > 1){ plays(T, r); assert.equal(r.court.on, null, "whoever owes a word calls nobody"); await T.next(me); r = await T.say(me, {call: true}); }
  plays(T, r); assert.deepEqual([r.court.on, r.court.left, r.court.n], [foe, 2 * MIN, T.lists[foe].length]); assert.ok(T.pokes[foe] > 0, "the silent phone is told");
  T.tick(2 * MIN - 1); plays(T, await T.ask(me)); T.tick(1); lost(T, await T.ask(me), me);
}
const DRAFT = {rules: L.RANKED_DRAFT};
const D = {};
D["walks out at each kind of word"] = async server => {
  for(const [st, o] of [["throw", {}], ["seat", {}], ["throw", DRAFT], ["call", DRAFT], ["ban", DRAFT], ["pick", DRAFT], ["choice", DRAFT], ["open", DRAFT], ["board", DRAFT], ["seed", {}]]){
    const T = await table(server, o); await T.to(() => T.stage() === st); await silence(T);
  }
};
D["gives it up in words"] = async server => { for(const s of [0, 1]){ const T = await table(server, DRAFT); await T.to(() => T.stage() === "ban"); lost(T, await T.ask(s, {quit: true}), 1 - s); const again = await T.ask(1 - s); assert.equal(again.result.winner, 1 - s, "the other phone hears of it"); } };
D["nobody pays before both have sat"] = async server => {
  const T = await table(server, {sit: 0}); await T.next(0); await T.next(1); assert.ok((await T.sit(0)).ok);
  for(const w of [{quit: true}, {call: true}, {}]) assert.equal((await T.say(0, w)).refused, "unseated"); T.tick(60 * MIN); assert.equal((await T.say(0, {call: true})).refused, "unseated"); assert.equal(T.rat.results.size, 0);
};
/* an honest phone was away for a minute, once at each kind of word, and comes back: the word it owed is said, and nothing is lost by it */
D["away for a minute"] = async server => {
  const T = await table(server, DRAFT); let seen = 0, last = null;
  await T.to(() => L.stepOf(T.lob()) !== "draft" || T.stage() !== last);
  for(const st of ["call", "ban"]){ await T.to(() => T.stage() === st); const foe = T.owes()[0], me = 1 - foe; T.tick(41000); plays(T, await T.say(me, {call: true})); T.tick(50000);
    let r = await T.ask(foe); assert.equal(r.court.on, foe); assert.ok(r.court.left > 0); await T.next(foe); r = await T.say(foe); plays(T, r); assert.equal(r.court.on, null, "it spoke"); seen++; }
  assert.equal(seen, 2);
};
/* what it had left of the word is given once, 45 seconds at the most, and not for the same word again */
D["the seconds a person still has"] = async server => {
  const T = await table(server, DRAFT); await T.to(() => T.stage() === "pick"); const foe = T.owes()[0], me = 1 - foe; await T.say(me, {call: true});
  const r = await T.say(foe, {left: 9999}); assert.deepEqual([r.court.on, r.court.grace], [foe, 45000]); const two = await T.say(foe, {left: 9999}); assert.equal(two.court.grace, 45000);
  T.tick(45000); T.tick(2 * MIN - 1); plays(T, await T.ask(me)); assert.equal((await T.say(foe, {left: 9999})).court.grace, 0, "once for a word"); T.tick(1); lost(T, await T.ask(me), me);
};
/* the caller hides the word it was given: the other phone shows it, and pays only the seconds it took */
D["a caller who hides a word"] = async server => {
  const T = await table(server, DRAFT); await T.to(() => T.stage() === "ban"); const foe = T.owes()[0], me = 1 - foe, before = T.words(); await T.next(foe);
  const r = await T.ask(me, {words: before, call: true}); assert.equal(r.court.on, foe); T.tick(3000); const back = await T.say(foe); plays(T, back); assert.equal(back.court.on, null); assert.ok(T.row().court.used[foe] <= 3000);
  const seen = await T.ask(me, {have: before.map(l => l.ws.length)}); assert.equal(seen.foe.from, before[foe].ws.length); assert.deepEqual(json(seen.foe.ws).map(w => w.m.x), [T.lists[foe][seen.foe.from].m.x], "and the caller is given it");
};
/* the line is cut for the whole draft: every word goes by the server, and the two phones hold one lobby at the end */
D["a whole draft without a line"] = async server => {
  const T = await table(server, DRAFT), has = [T.lists.map(l => l.length), T.lists.map(l => l.length)];
  for(let i = 0; i < 80 && L.stepOf(T.lob()) !== "ready"; i++){ const m = await T.next(), s = m.seat, r = await T.ask(s, {words: T.words(T.row().pre.ws.map(l => l.length)), have: has[s]}); plays(T, r); has[s][s]++;
    const o = await T.ask(1 - s, {have: has[1 - s]}); assert.equal(o.foe.from, has[1 - s][s]); assert.deepEqual(jsonb(o.foe.ws), jsonb(T.lists[s].slice(o.foe.from))); has[1 - s][s] += o.foe.ws.length; }
  assert.equal(L.stepOf(T.lob()), "ready"); assert.deepEqual(T.row().commits.heroes, T.lob().heroes); assert.equal(T.row().ready, true); assert.equal(T.row().first, T.lob().first); assert.equal(T.rat.results.size, 0);
};
D["two tongues"] = async server => {
  const T = await table(server, DRAFT); await T.to(() => T.stage() === "pick"); const s = T.owes()[0], d = T.lob().draft, two = DR.legal(d, s).slice(-1)[0], ws = T.words(), i = T.lists[s].length;
  await T.next(s); const other = await T.sign(s, i, L.draftWord(DR.word(d, s, two))); assert.notDeepEqual(other.m, T.lists[s][i].m);
  plays(T, await T.say(1 - s)); ws[s].ws.push(other); lost(T, await T.ask(1 - s, {words: ws}), 1 - s, [s]);
};
/* nobody else can put a word in a list: another's signature, another place, another table */
D["a word nobody said"] = async server => {
  const T = await table(server, DRAFT); await T.to(() => T.stage() === "ban"); const s = T.owes()[0], d = T.lob().draft, i = T.lists[s].length, m = L.draftWord(DR.word(d, s, DR.legal(d, s)[1]));
  const g = f => H.signer(T.k[s].jwk)(f);
  for(const w of [await T.sign(s, i, m, 1 - s), await T.sign(s, i + 1, m), {m, g: await g(P0.text("ZZZZZZ", s, i, m))}, {m, g: await g(JSON.stringify(m))}]){ const ws = T.words(); ws[s].ws.push(w); assert.equal((await T.ask(1 - s, {words: ws})).refused, "bad-word"); }
  const ws = T.words(); ws[s].ws.push(await T.sign(s, i, L.draftWord(DR.word(d, s, "nobody")))); assert.equal((await T.ask(1 - s, {words: ws, call: true})).refused, "bad-word", "nor one the lobby would not take");
  assert.equal(T.row().pre.ws[s].length, 0, "nothing of it is kept"); assert.equal(T.rat.results.size, 0);
};
D["a gap"] = async server => { const T = await table(server, DRAFT); await T.to(() => T.stage() === "ban"); const r = await T.ask(0, {words: T.words([2, 2])}); assert.deepEqual([r.refused, r.have], ["gap", [0, 0]]); };
D["a sheet ranked does not play by"] = async server => { const T = await table(server, {sit: 0, rules: HS.makeRules({life: 40})}); await T.next(0); await T.next(1); await T.sit(0); await T.sit(1); assert.equal((await T.say(1, {call: true})).refused, "bad-word"); };
/* what the other phone was shown is what the server was given: a deck, and a key */
D["one deck for the server and one for the foe"] = async server => {
  const T = await table(server, {nocommit: true}); await T.to(() => L.stepOf(T.lob()) === "seed"); await T.to(() => T.lob().deckCs[1] != null);
  assert.ok((await T.commit(1, {deckC: "f".repeat(64), words: T.lists.map((l, s) => ({from: 0, ws: l.slice(0, s ? -1 : undefined)}))})).ok); lost(T, await T.say(0), 0, [1]);
};
D["heroes the words did not make"] = async server => {
  const T = await table(server, {...DRAFT, nocommit: true}); await T.to(() => T.lob().deckCs[0] != null && L.stepOf(T.lob()) === "seed"); const h = T.lob().heroes, bad = [POOL.find(x => h.indexOf(x) < 0), h[1]];
  assert.equal((await T.commit(0, {heroes: bad})).refused, "heroes"); assert.equal((await T.commit(0, {words: undefined})).refused, "bad-request"); assert.ok((await T.commit(0)).ok); assert.deepEqual(T.row().commits.heroes, h);
};
D["no clock and no half before the deal"] = async server => {
  const T = await table(server); await T.to(() => L.stepOf(T.lob()) === "ready"); const call = {op: "call", table: T.id, seat: 0, key: T.keys[0], have: 0, turn: 0}, claim = {op: "claim", table: T.id, seat: 0, key: T.keys[0], record: {}, turns: 1};
  for(const q of [call, claim]) assert.equal((await T.go(q)).refused, "not-dealt"); const r = await T.say(0); assert.equal(r.ready, true); assert.ok((await T.go(call)).ok, "and then it is heard");
};
/* one budget: what is spent before the deal is gone in the game */
D["the budget goes on into the game"] = async server => {
  const T = await table(server); await T.to(() => T.stage() === "seat"); const foe = T.owes()[0]; await T.say(1 - foe, {call: true}); T.tick(100000); await T.next(foe); await T.say(foe); assert.equal(T.row().court.used[foe], 100000);
  await T.to(() => L.stepOf(T.lob()) === "ready"); await T.say(0); assert.deepEqual([T.row().court.used[foe], T.row().court.calls], [100000, [0, 0]]);
};
D["no private half stands in the row"] = async server => { const T = await table(server, DRAFT); await T.to(() => L.stepOf(T.lob()) === "ready"); await T.say(0); assert.ok(T.row().pre.ws[0].length > 8); assert.ok(!T.lists.flat().some(w => w.m.deckSeed) && !JSON.stringify(T.row()).includes("deckSeed")); };
D["a phone that comes too late"] = async server => { const T = await table(server, DRAFT); await T.to(() => T.stage() === "call"); const foe = T.owes()[0]; await T.say(1 - foe, {call: true}); T.tick(2 * MIN + 1); await T.next(foe); lost(T, await T.say(foe), 1 - foe); };
for(const [name, f] of Object.entries(D)) test("before the deal: " + name, () => f(require("../server/referee.js")));

test("before the deal: each drill sees its sabotage", async () => {
  const S = "server/referee.js", E = "engine/parley.js";
  const sab = [["walks out at each kind of word", [[S, "pre && Court.ranOut(c, now, t) ? gone()", "false ? gone()"]]],
    ["walks out at each kind of word", [[E, "&& owes.indexOf(seat) < 0){", "){"]]],
    ["gives it up in words", [[S, "if(req.quit === true) return walkover(row, got, deps, foe, []);", "if(req.quit === true) return walkover(row, got, deps, seat, []);"]]],
    ["nobody pays before both have sat", [[S, "if(sat[0] && sat[1]) row.pre", "row.pre"]]],
    ["away for a minute", [[E, "(at[c.on] > c.n || owes.indexOf(c.on) < 0)", "false"]]],
    ["the seconds a person still has", [[E, "&& c.granted[seat] !== c.n", ""]]],
    ["the seconds a person still has", [[E, "Math.min(o.left * 1000, T.GRACE,", "Math.min(o.left * 1000,"]]],
    ["two tongues", [[S, "if(two.length) return {foul: two[0]};", ""]]],
    ["a word nobody said", [[S, "if(!oks.every(x => x === true)) return {refused: \"bad-word\"};", ""]]],
    ["a word nobody said", [[S, "if(!j.whole || ", "if("]]],
    ["a gap", [[S, "if(q.some((l, s) => l.from > now[s])) return {refused: \"gap\", have: now};", ""]]],
    ["a sheet ranked does not play by", [[S, "if(!j.whole || !L.ranksTo(j.lob.rules || L.RANKED_RULES))", "if(!j.whole)"]]],
    ["one deck for the server and one for the foe", [[S, "if(odd !== undefined) return {foul: odd};", ""]]],
    ["heroes the words did not make", [[S, "if(JSON.stringify(a.lob.heroes) !== JSON.stringify(req.heroes) || a.lob.first == null) return no(\"heroes\");", ""]]],
    ["the budget goes on into the game", [[E, "used: c.used.slice(), grace: c.grace.slice()}", "}"]]],
    ["a phone that comes too late", [[S, "if(Court.ranOut(c, now, t) && !(c.on === foe && a.at[foe] > c.n)) return gone();", ""]]],
    ["a caller who hides a word", [[S, "...(ws[foe].length > seen ? {foe:", "...(false ? {foe:"]]]];
  await Promise.all(sab.map(async ([name, edits]) => { let saw = false; try { await D[name](loadServer(edits)); } catch(e){ saw = e.code === "ERR_ASSERTION" || e instanceof TypeError; if(/anchor/.test(e.message)) throw e; } assert.ok(saw, "sabotage not seen: " + name + " " + edits[0][1]); }));
});
