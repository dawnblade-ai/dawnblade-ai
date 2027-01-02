/* HOW EVERYBODY DID IN THE DAILY CHALLENGE (v9.95, the user's idea and their yes, 2027-01-02), drilled at both ends.
   THE REFEREE (server/referee.js opDaily): one nameless result a phone and day goes to the store, the facts come back, and nothing else of the request goes along; a day that does not
   exist, a key that is no key, a result off the list and a store that answers nonsense are refused. 017_daily.sql has its own self-check (tools/sql-pglite.js).
   THE PHONE (ui/circuit-play.js crowdOf, crowdWords, finish): the official try is sent ONCE, a lost answer is asked again with the same number, a practice try is never sent, nothing in
   the message says whose it is, and a page without an answer says what it always said. */
"use strict";
const {test} = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const SERVER = require("../server/referee.js"), DAY = "2027-01-02", K1 = "a1".repeat(16);

function opFailures(server){
  const bad = [], asked = [], ok = (c, m) => { if(!c) bad.push(m); };
  const run = (req, ans) => { let a; try { a = server.handleNow({op: "daily", ...req}, {store: {}, log: () => {}, daily: x => { asked.push(x); return ans || {n: 3, won: 1, turns: 9}; }}); } catch(e){ a = {refused: "internal"}; } return a; };
  const put = run({day: DAY, key: K1, r: "w", turns: 9, identity: {token: "secret"}, name: "Ada"});
  ok(JSON.stringify(put) === JSON.stringify({ok: true, day: DAY, n: 3, won: 1, turns: 9}), "the facts: " + JSON.stringify(put));
  ok(JSON.stringify(asked.pop()) === JSON.stringify({day: DAY, key: K1, r: "w", turns: 9}), "nothing but the day, the number, the result and the turns goes along");
  run({day: DAY}); ok(JSON.stringify(asked.pop()) === JSON.stringify({day: DAY}), "a question writes nothing");
  for(const q of [{}, {day: "2027-02-31"}, {day: "2027-1-2"}, {day: 20270102}, {day: "1999-01-02"}, {day: DAY, key: "short", r: "w", turns: 9}, {day: DAY, key: K1.toUpperCase(), r: "w", turns: 9}, {day: DAY, key: null, r: "w", turns: 9}, {day: DAY, key: K1, r: "x", turns: 9}, {day: DAY, key: K1, r: "w", turns: 0}, {day: DAY, key: K1, r: "w", turns: 2.5}, {day: DAY, key: K1, r: "w"}]){
    ok(run(q).refused === "bad-request", "refused: " + JSON.stringify(q)); ok(!asked.length, "and never asked of the store: " + JSON.stringify(q)); asked.length = 0; }
  const q = {day: DAY, key: K1, r: "l", turns: 9};
  ok(run(q, {late: true}).refused === "late", "a day that is over"); ok(run(q, {busy: true}).refused === "busy", "too many at once");
  ok(run({day: DAY}, {n: 0, won: 0, turns: null}).ok === true, "a day nobody has played");
  for(const a of [{n: 1, won: 2, turns: 9}, {n: 2, won: 1, turns: null}, {n: 2, won: 0, turns: 9}, {n: -1, won: 0, turns: null}, {n: 0, won: 0, turns: null}, {}, [], {n: "3", won: 1, turns: 9}]) ok(run(q, a).ok !== true, "nonsense is not passed on: " + JSON.stringify(a));
  ok(server.handleNow({op: "daily", day: DAY}, {store: {}}).refused === "unavailable", "a function before 017");
  return bad;
}
const loadServer = edits => { let src = fs.readFileSync(path.join(__dirname, "../server/referee.js"), "utf8"); for(const [a, b] of edits){ assert.equal(src.split(a).length, 2, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}}; new Function("module", "exports", "require", src)(m, m.exports, x => x.startsWith(".") ? require(path.join(__dirname, "../server", x)) : require(x)); return m.exports; };
test("the referee: a nameless result goes in once, the day's facts come out, and nothing else is taken or told", () => assert.deepEqual(opFailures(SERVER), []));
test("SABOTAGE: each rule of it is missed when it is gone", () => {
  for(const [what, edits] of [["any day", [["if(!realDay(req.day) || (put", "if((put"]]], ["any key", [["DAILY_KEY.test(req.key) && ", ""]]], ["any result", [["[\"w\", \"l\", \"d\"].includes(req.r) && ", ""]]], ["the whole request goes along", [["put ? {day: req.day, key: req.key, r: req.r, turns: req.turns} : {day: req.day}", "req"]]],
    ["late is an error", [["if(a && a.late === true) return no(\"late\");", ""]]], ["more won than played", [["!intIn(a.won, 0, a.n)", "!intIn(a.won, 0, 1e9)"]]], ["a counted try on an empty day", [[" || (put && a.n < 1)", ""]]]])
    assert.ok(opFailures(loadServer(edits)).length, "must be seen: " + what);
});

/* ---- the phone ---- */
globalThis.htmPreact = globalThis.htmPreact || {html: () => null, useState: x => [x, () => {}], useEffect: () => {}, useRef: () => ({current: null})};
function phone(edits){
  const box = {}, posts = [], root = {DAWN: 1, SERVER_TABLE: {on: true}, navigator: {}, localStorage: {getItem: k => k in box ? box[k] : null, setItem: (k, v) => { box[k] = String(v); }, removeItem: k => { delete box[k]; }}};
  const load = (f, ed) => { let src = fs.readFileSync(path.join(__dirname, "..", f), "utf8"); for(const [a, b] of ed || []){ assert.equal(src.split(a).length, 2, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); } new Function("self", "module", "globalThis", src)(root, undefined, root); };
  root.htmPreact = globalThis.htmPreact; root.DawnRNG = require("../engine/rng.js"); root.DawnNZ = require("../engine/nz.js"); root.DawnSHA = require("../engine/sha256.js"); root.DawnLocal = {outcomeOf: (o, seat) => o.winner == null ? "d" : o.winner === seat ? "w" : "l"};
  root.HEROES = [{k: "kayo", n: "Kayo"}, {k: "fai", n: "Fai"}, {k: "dash", n: "Dash"}];
  load("ui/circuit.js"); load("ui/circuit-view.js"); load("ui/circuit-play.js", edits);
  root.DawnUISession = {pageStore: () => ({get: (k, f) => "dawnblade." + k in box ? JSON.parse(box["dawnblade." + k]) : f, set: (k, v) => { box["dawnblade." + k] = JSON.stringify(v); }}), modes: () => ({server: root.open !== false})};
  root.say = q => ({ok: true, day: q.day, n: 31, won: 12, turns: 11});
  root.DawnServerTable = {defaultTransport: () => ({post: q => { posts.push(q); return Promise.resolve().then(() => root.say(q)); }})};
  return {root, box, posts, P: root.DawnUICircuitPlay};
}
async function phoneFailures(edits){
  const bad = [], ok = (c, m) => { if(!c) bad.push(m); }, same = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ": " + JSON.stringify(a)), R = {r: "w", turns: 9, life: 5, me: "kayo", foe: "fai"}, FACTS = {n: 31, won: 12, turns: 11};
  let p = phone(edits), key;
  same([await p.P.crowdOf(DAY, null), p.posts.pop(), Object.keys(p.box)], [FACTS, {op: "daily", day: DAY}, []], "before you play, it only asks");
  p.root.say = () => { throw new Error("no line"); }; ok(await p.P.crowdOf(DAY, R) === null, "no answer, no words"); key = p.posts.pop().key;
  p.root.say = q => ({ok: true, day: q.day, ...FACTS}); same(await p.P.crowdOf(DAY, R), FACTS, "asked again"); const sent = p.posts.pop();
  same(sent, {op: "daily", day: DAY, key, r: "w", turns: 9}, "the same number, and nothing that says whose it is"); ok(/^[0-9a-f]{32}$/.test(key), "a number the server takes: " + key);
  await p.P.crowdOf(DAY, R); same(p.posts.pop(), {op: "daily", day: DAY}, "sent once: from then on it only asks");
  await p.P.crowdOf("2027-01-03", R); ok(p.posts.pop().key !== key, "another day, another number");
  p = phone(edits); p.root.say = () => ({ok: false, refused: "late"}); await p.P.crowdOf(DAY, R); p.posts.length = 0; await p.P.crowdOf(DAY, R); ok(!("key" in p.posts.pop()), "a day that is over is not sent for ever");
  p = phone(edits); p.root.say = () => ({ok: false, refused: "busy"}); await p.P.crowdOf(DAY, R); p.posts.length = 0; await p.P.crowdOf(DAY, R); ok("key" in p.posts.pop(), "a busy server is asked again");
  for(const a of [{ok: true, day: "2027-01-01", ...FACTS}, {ok: true, day: DAY, n: 3, won: 4, turns: 9}, {ok: true, day: DAY, n: "3", won: 1, turns: 9}, {ok: true, day: DAY, n: 3, won: 1}, null, {}]){ p.root.say = () => a; ok(await p.P.crowdOf(DAY, null) === null, "not a day's facts: " + JSON.stringify(a)); }
  p = phone(edits); p.root.navigator.webdriver = true; await p.P.crowdOf(DAY, R); ok(!("key" in p.posts.pop()), "a browser driven by a program is not a player");
  p = phone(edits); p.root.open = false; ok(await p.P.crowdOf(DAY, R) === null && !p.posts.length, "a page without the server asks nobody");

  /* the end of a game: the official try goes out once and comes back onto the plate; the second try of the day, and any other game, stays here */
  p = phone(edits); const day = p.root.DawnCircuit.dayOf(), flush = () => new Promise(r => setTimeout(r, 5)), told = [];
  const game = (seed, ctx, over) => p.P.finish({seat: 0, heroKeys: ["kayo", "fai"], pick: {seed, search: true}, state: () => ({turn: 9, sides: [{hp: 5}, {hp: 0}], firstPlayer: 0})}, over || {winner: 0, how: "life"}, ctx, {update: m => told.push(m)});
  const D = {kind: "daily", day, seed: "s", first: 0}; game("other", null); await flush(); ok(!p.posts.length, "an ordinary game is nobody's business");
  const m = game("one", D); await flush(); same([p.posts.length, p.posts[0] && p.posts[0].r, p.posts[0] && p.posts[0].turns, told.length, told[0] && told[0].crowd], [1, "w", 9, 1, FACTS], "the official try, once, and the facts come onto the plate");
  const beat = p.P.beatsOf(m.events, m.game, m.store, FACTS).find(b => b.k === "daily"); ok(beat.d === "31 have played today. 12 won. Winning took 11 turns on average." && beat.t === "Won in 9 turns", "the plate: " + JSON.stringify(beat));
  ok(/your fastest daily win/i.test(p.P.beatsOf(m.events, m.game, m.store).find(b => b.k === "daily").d), "and with no answer what it always said");
  game("two", D, {winner: 1, how: "life"}); await flush(); ok(p.posts.length === 1, "practice is not sent"); p = phone(edits); told.length = 0; const c = game("three", D); c.cancel(); await flush(); ok(!told.length && p.posts.length === 1, "the table is gone: counted all the same, and nobody is told");
  const W = p.P.crowdWords; same([W(null), W({n: 0, won: 0, turns: null}), W({n: 1, won: 1, turns: 9}), W({n: 1, won: 0, turns: null}), W({n: 31, won: 12, turns: 11}), W({n: 4, won: 0, turns: null}), W({n: 4, won: 4, turns: 8}), W({n: 1, won: 1, turns: 9}, true), W({n: 4, won: 0, turns: null}, true), W({n: 31, won: 12, turns: 11}, true)],
    ["", "", "1 has played today. 1 won.", "1 has played today. Nobody has won yet.", "31 have played today. 12 won.", "4 have played today. Nobody has won yet.", "4 have played today. All won.", "You are the first to play it today.", "4 have played today. Nobody has won yet.", "31 have played today. 12 won. Winning took 11 turns on average."], "the words");
  return bad;
}
test("the phone: the day's official try is sent once and without a name, and the others' facts stand where they were asked for", async () => assert.deepEqual(await phoneFailures(), []));
test("SABOTAGE: each rule of the phone's half is missed when it is gone", async () => {
  for(const [what, edits] of [["sent every time", [["|| mine && mine.done)", ")"]]], ["a new number for each try", [["if(!mine){ mine", "if(true){ mine"]]], ["a program counts", [["if(!rec || bot ||", "if(!rec ||"]]], ["busy is an end", [["a.no === \"late\" ||", "a.no === \"busy\" || a.no === \"late\" ||"]]], ["another day's facts", [["r.day === msg.day && ", ""]]],
    ["practice counts", [["if(told.events.some(function(e){ return e.t === \"daily\"; })){", "if(g.kind === \"daily\"){"]]], ["a table that is gone is told", [["if(c && !gone) update", "if(c) update"]]]])
    assert.ok((await phoneFailures(edits)).length, "must be seen: " + what);
});
