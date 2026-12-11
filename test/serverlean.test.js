/* test/serverlean.test.js — M13 S5b: THE LEAN RANKED TABLE (server/referee.js `commit` / `record`). The phones play peer to peer
   (test/helpers/leanplay.js: a real lean lobby and two real lean sessions); the server keeps each seat's commitments and settles
   the two RECORDS (lobby.js `leanRecord`). The drills, each with its sabotage:
     (1) TWO EQUAL RECORDS -> ONE RESULT, no replay: the winner is the game's, both ratings move once; a repeat moves nothing.
     (2) A SPOT CHECK replays even equal records, and lands on the same result.
     (3) A LIAR'S RECORD (a false end, a cut log) is replayed beside the honest one: the honest game's result stands and the liar is named.
     (4) THE SERVER'S COMMITMENTS ANCHOR: records whose commitments are not the ones the seats sent here are disputed — no rating moves.
     (5) A LONE RECORD waits, then is replayed alone.
     (6) REFUSALS: a second commitment, a record before both commitments, an oversized record, a game frame, a wrong key, a casual create. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const F = require("./helpers/serverfakes.js");
const LP = require("./helpers/leanplay.js");
const L = require("../engine/lobby.js");
const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "server", "referee.js"), "utf8");
function loadServer(edits){
  let src = SRC;
  for(const [a, b] of edits || []){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}};
  new Function("module", "exports", "require", "self", src)(m, m.exports, p => require(path.join(ROOT, "server", p)), undefined);
  return m.exports;
}
const json = v => JSON.parse(JSON.stringify(v));
const probe = f => { try { return f(); } catch(e){ return ["the probe threw: " + (e && e.message)]; } };

/* one lean game, played once for every drill: its opened lobby, the two phones' records */
let GAME = null;
function game(){
  if(GAME) return GAME;
  const {lob, deckSeeds, ss, truth} = LP.play(["azalea", "boltyn"]);
  assert.ok(truth.over, "the self-play finished");
  let s = lob;
  for(const seat of [0, 1]){ const r = L.reduce(s, L.deckReveal(seat, deckSeeds[seat])); assert.equal(r.error, null); s = r.state; }
  const recs = [0, 1].map(seat => L.leanRecord(s, ss[seat].log(), {match: "LEAN01", over: ss[seat].state().over, turns: ss[seat].state().turn}));
  GAME = {s, truth, recs};
  return GAME;
}

function world(server, o){
  o = o || {};
  const store = F.memStore(), idp = F.memIdentity(), rat = F.withRatings(), logs = [];
  let clock = 1700000000000; const g = game();
  const deps = {store, broadcast: () => {}, deal: spec => ({state: LP.deal(spec)}), build: g.recs[0].build, now: () => clock, rand: () => () => 0.5,
    recordSpot: o.spot != null ? o.spot : 0, identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: e => logs.push(String(e && e.message || e)), ...rat.deps()};
  const go = req => json(server.handleNow(req, deps));
  const player = (id, name) => { const tok = idp.issue(id); idp.rename(id, name, server.nameFold(name)); return {id, tok}; };
  const A = player("P-alpha", "Alpha One"), B = player("P-bravo", "Bravo Two");
  const made = go({op: "create", identity: {token: A.tok}, ranked: true, lean: o.casualLean ? undefined : true});
  const id = made.table, keys = [null, null];
  for(const pl of [A, B]){ const a = go({op: "join", table: id, identity: {token: pl.tok}}); keys[a.seat] = (a.frames.find(f => f.ch === "judge" && f.key) || {}).key; }
  const commit = (seat, c) => go({op: "commit", table: id, seat, key: keys[seat], ...(c || (seat === 0 ? {seedC: g.s.seedC, deckC: g.s.deckCs[0]} : {deckC: g.s.deckCs[1]}))});
  const record = (seat, rec) => go({op: "submit", table: id, seat, key: keys[seat], record: rec || g.recs[seat]});
  return {server, deps, go, id, keys, commit, record, rat, logs, row: () => store.row(id), tick: ms => { clock += ms; }};
}
const winner = () => game().truth.over.winner;

function honest(server){
  const bad = [], w = world(server), g = game();
  assert.equal(JSON.stringify(g.recs[0]), JSON.stringify(g.recs[1]), "two honest phones write the same record");
  assert.deepEqual(g.recs[0].end, {winner: winner(), how: g.truth.over.how, turns: g.truth.turn});
  for(const s of [0, 1]){ const c = w.commit(s); if(!c.ok) bad.push("commit " + s + ": " + JSON.stringify(c)); }
  const c0 = w.commit(0);
  if(!c0.ok || c0.commits.seedC !== g.s.seedC || c0.commits.deckCs.join() !== g.s.deckCs.join()) bad.push("the commit answer does not carry both commitments: " + JSON.stringify(c0));
  const r0 = w.record(0);
  if(!r0.ok || r0.waiting !== true || w.rat.results.size) bad.push("the first record did not wait: " + JSON.stringify(r0));
  const r1 = w.record(1);
  if(!r1.ok || !r1.result || r1.result.winner !== winner() || r1.audit.checked !== false) bad.push("two equal records did not settle on the game's winner without a replay: " + JSON.stringify(r1));
  if(w.rat.results.size !== 1) bad.push("not exactly one result recorded: " + w.rat.results.size);
  const again = w.record(0);
  if(!again.ok || !again.result || w.rat.results.size !== 1) bad.push("a repeat moved the ratings again");
  return bad;
}
function spot(server){
  const bad = [], w = world(server, {spot: 1});
  w.commit(0); w.commit(1); w.record(0);
  const r = w.record(1);
  if(!r.ok || !r.result || r.result.winner !== winner() || r.audit.checked !== true || r.audit.failed.length) bad.push("a spot check did not replay to the same result: " + JSON.stringify(r));
  return bad;
}
function liar(server, forge, what){
  const bad = [], w = world(server), g = game(), L1 = forge(json(g.recs[1]));
  w.commit(0); w.commit(1); w.record(0);
  const r = w.record(1, L1);
  if(!r.ok || !r.result || r.result.winner !== winner() || JSON.stringify(r.audit) !== JSON.stringify({checked: true, failed: [1]})) bad.push(what + ": the honest result did not stand with the liar named: " + JSON.stringify(r));
  return bad;
}
function anchored(server){
  const bad = [], w = world(server), g = game();
  /* the seats sent the server commitments the game never used: the records (which carry the game's own) stand on nothing */
  w.commit(0, {seedC: g.s.seedC, deckC: "ab".repeat(32)}); w.commit(1);
  w.record(0);
  const r = w.record(1);
  if(!r.ok || r.result || r.disputed !== true || w.rat.results.size) bad.push("records off the stored commitments were not disputed: " + JSON.stringify(r));
  return bad;
}
function lone(server){
  const bad = [], w = world(server);
  w.commit(0); w.commit(1);
  const r0 = w.record(0);
  if(!r0.waiting) bad.push("a lone record did not wait");
  w.tick(WAIT);
  const r1 = w.record(0);
  if(!r1.ok || !r1.result || r1.result.winner !== winner() || r1.audit.checked !== true) bad.push("a lone record past the wait was not replayed alone: " + JSON.stringify(r1));
  return bad;
}
function refusals(server){
  const bad = [], w = world(server), g = game();
  const want = (what, r, word) => { if(r.ok || r.refused !== word) bad.push(what + " answered " + JSON.stringify(r) + ", wanted " + word); };
  want("a record before the commitments", w.record(0), "uncommitted");
  want("seat 1 naming the seed", w.commit(1, {seedC: g.s.seedC, deckC: g.s.deckCs[1]}), "bad-request");
  w.commit(0); w.commit(1);
  want("a second, different commitment", w.commit(1, {deckC: "cd".repeat(32)}), "committed");
  want("a wrong key", w.go({op: "commit", table: w.id, seat: 0, key: "x".repeat(32), seedC: g.s.seedC, deckC: g.s.deckCs[0]}), "auth");
  want("an oversized record", w.record(0, {...g.recs[0], pad: "x".repeat(w.server.RECORD_MAX)}), "too-big");
  want("a game frame", w.go({op: "frame", table: w.id, seat: 0, key: w.keys[0], n: 1, frame: {ch: "net", m: {}}}), "lean");
  w.record(0);
  want("a second, different record from the same seat", w.record(0, {...g.recs[0], chain: "0".repeat(32)}), "recorded");
  const plain = world(server, {casualLean: true});
  want("a commit on a refereed ranked table", plain.commit(0), "not-lean");
  return bad;
}

const SERVER = loadServer(), WAIT = SERVER.RECORD_WAIT_MS;
const drills = [["honest", honest], ["spot", spot], ["false end", s => liar(s, r => ({...r, end: {...r.end, winner: 1 - r.end.winner}}), "a false end")],
  ["cut log", s => liar(s, r => ({...r, log: r.log.slice(0, -1)}), "a cut log")], ["anchored", anchored], ["lone", lone], ["refusals", refusals]];
for(const [name, f] of drills) test("lean ranked table: " + name, () => assert.deepEqual(probe(() => f(SERVER)), []));

test("lean ranked table: each drill sees its sabotage", () => {
  const sab = [
    ["honest", [["recordAnchored(mine, row) && recEnd(mine.end)) end = recEnd(mine.end);", "recordAnchored(mine, row) && recEnd(mine.end)) end = {...recEnd(mine.end), winner: 1 - mine.end.winner};"]], honest],
    ["honest (wait)", [["if(!other && now - recs[seat].at < RECORD_WAIT_MS)", "if(false)"]], honest],
    ["spot", [["const spot = (deps.rand ? deps.rand() : Math.random)() < rate;", "const spot = false;"]], spot],
    ["false end", [["if(rec.end !== undefined && JSON.stringify(recEnd(rec.end)) !== JSON.stringify(end))", "if(false)"]], s => liar(s, r => ({...r, end: {...r.end, winner: 1 - r.end.winner}}), "a false end")],
    ["anchored", [["  if(!recordAnchored(rec, row)) return {ok: false", "  if(false) return {ok: false"], ["hash: W.hash, commits: commitsOf(row)});", "hash: W.hash});"]], anchored],
    ["lone", [["const RECORD_MAX = 32768, RECORD_WAIT_MS = 2 * 60 * 1000", "const RECORD_MAX = 32768, RECORD_WAIT_MS = 1e15"]], lone],
    ["refusals", [["if(recs[seat] && recs[seat].text !== text) return no(\"recorded\");", ""]], refusals]];
  for(const [name, edits, f] of sab) assert.ok(probe(() => f(loadServer(edits))).length > 0, "sabotage not seen: " + name);
});
