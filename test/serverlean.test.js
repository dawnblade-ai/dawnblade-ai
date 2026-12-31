/* test/serverlean.test.js — M13 S5b: THE LEAN RANKED TABLE (server/referee.js `commit` / `record`). The phones play peer to peer
   (test/helpers/leanplay.js: a real lean lobby and two real lean sessions); the server keeps each seat's commitments and settles
   the two RECORDS (lobby.js `leanRecord`). The drills, each with its sabotage:
     (1) TWO EQUAL RECORDS -> ONE RESULT, no replay: the winner is the game's, both ratings move once; a repeat moves nothing.
     (2) A SPOT CHECK replays even equal records, and lands on the same result.
     (3) A LIAR'S RECORD (a false end, a cut log) is replayed beside the honest one: the honest game's result stands and the liar is named.
     (4) THE SERVER'S COMMITMENTS ANCHOR: records whose commitments are not the ones the seats sent here are disputed — no rating moves.
     (5) A LONE RECORD waits, then is replayed alone.
     (6) REFUSALS: a second commitment, a record before both commitments, an oversized record, a game frame, a wrong key, a casual create.
   A(3), v7.94 — THE CLAIM (a seat whose foe went silent posts its HALF record: its log, its own deck seed):
     (7) A LONE HALF waits a rope, two candles and the judge's two minutes, then the silent seat FORFEITS — one result, how "forfeit".
     (8) A HALF BESIDE THE FOE'S FULL RECORD is filled with the foe's seed; it waits for its own seat's full record, then settles on the game's winner.
     (9) TWO HALVES (both phones lost each other at the end) are filled from each other and settle on the game's winner.
    (10) A HALF THAT STOPS MID-GAME beside a longer one whose extra moves the first seat never signed for: no result, and the game stands where
         that seat's own word ends (B4; the signed cases are test/leanjudge.test.js's).
    (11) CLAIM REFUSALS: before the commitments, a seed that does not open the seat's own commitment, after its own full record; a NEWER half replaces the seat's own and restarts its wait. */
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
const probe = f => { try { return f(); } catch(e){ if(/anchor is not unique/.test(e && e.message)) throw e; return ["the probe threw: " + (e && e.message)]; } };

/* one lean game, played once for every drill: its opened lobby, the two phones' records */
let GAME = null;
function game(){
  if(GAME) return GAME;
  const {lob, deckSeeds, ss, truth} = LP.play(["azalea", "boltyn"], {rules: L.RANKED_RULES});
  assert.ok(truth.over, "the self-play finished");
  let s = lob;
  for(const seat of [0, 1]){ const r = L.reduce(s, L.deckReveal(seat, deckSeeds[seat])); assert.equal(r.error, null); s = r.state; }
  const recs = [0, 1].map(seat => L.leanRecord(s, ss[seat].log(), {match: "LEAN01", over: ss[seat].state().over, turns: ss[seat].state().turn}));
  GAME = {s, truth, recs, logs: [0, 1].map(seat => ss[seat].log())};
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
  const commit = (seat, c) => go({op: "commit", table: id, seat, key: keys[seat], heroes: g.s.heroes, ...(c || (seat === 0 ? {seedC: g.s.seedC, deckC: g.s.deckCs[0], pk: g.s.pks[0]} : {deckC: g.s.deckCs[1], pk: g.s.pks[1]}))});
  const record = (seat, rec) => go({op: "submit", table: id, seat, key: keys[seat], record: rec || g.recs[seat]});
  return {server, deps, go, id, keys, commit, record, rat, logs, row: () => store.row(id), tick: ms => { clock += ms; }};
}
const winner = () => game().truth.over.winner;
/* seat's HALF record: its own seed, the foe's unopened (the page's leanRecord {half}) */
const halfOf = (seat, o) => { const g = game(), s = {...g.s, deckRs: g.s.deckRs.map((x, i) => i === seat ? x : null)};
  const r = L.leanRecord(s, null, {half: seat}); if(!r) throw new Error("no half record"); return {...g.recs[seat], deckRs: r.deckRs, ...(o || {})}; };
const claimOf = (w, seat, rec) => w.go({op: "claim", table: w.id, seat, key: w.keys[seat], record: rec || halfOf(seat), turns: 9});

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
  w.commit(0, {seedC: g.s.seedC, deckC: "ab".repeat(32), pk: g.s.pks[0]}); w.commit(1);
  w.record(0);
  const r = w.record(1);
  if(!r.ok || r.result || r.disputed !== true || w.rat.results.size) bad.push("records off the stored commitments were not disputed: " + JSON.stringify(r));
  return bad;
}
/* a record signed for by keys this table never held: the heads in it prove nothing */
function foreignKey(server){
  const bad = [], w = world(server), g = game();
  w.commit(0, {seedC: g.s.seedC, deckC: g.s.deckCs[0], pk: "C".repeat(87)}); w.commit(1);
  w.record(0);
  const r = w.record(1);
  if(!r.ok || r.result || r.disputed !== true) bad.push("records under another key were not disputed: " + JSON.stringify(r));
  return bad;
}
/* B4b, B6a: a ranked game is played by the Standard sheet: two equal records that name any other are taken by nobody. OTHER = every sheet one rule away */
const HS = require("../engine/house.js"), OTHER = [["no clock at all", HS.QUIET], ["one hero not allowed", HS.makeRules({ban: ["kano"]})], ["a head start", HS.makeRules({head: 5})], ["no sheet", null], ["a rule nobody knows", {...HS.makeRules(), wild: 1}],
  ...Object.entries(HS.VALUES).filter(([k]) => k !== "headTo").flatMap(([k, vs]) => vs.slice(1).filter(v => v !== "draft").map(v => [k + " " + v, HS.makeRules({[k]: v})]))];      /* the drafted sheet is ranked's other one (B7c) */
function clockless(server){
  const bad = [];
  assert.ok(OTHER.length > 18);
  for(const [what, rules] of OTHER){
    const w = world(server), g = game(), lie = r => ({...r, rules}); w.commit(0); w.commit(1); w.record(0, lie(g.recs[0]));
    const r = w.record(1, lie(g.recs[1])); if(!r.ok || r.result || r.disputed !== true || w.rat.results.size) bad.push("records with " + what + " were taken: " + JSON.stringify(r));
    const h = world(server); h.commit(0); h.commit(1); const c = claimOf(h, 0, halfOf(0, {rules})); if(c.ok) bad.push("a half with " + what + " was taken: " + JSON.stringify(c));
  }
  return bad;
}
/* B4b: two equal records with a move in them that the clock forbids: one phone's word that its own replay failed has the server play the whole game again */
function askedFor(server){
  const bad = [], g = game(), at = g.recs[0].log.findIndex((e, i) => i > 6 && e[1].t !== "concede"), late = r => { const c = json(r); c.log[at][2] = 5000; return c; };
  const send = check => { const w = world(server); w.commit(0); w.commit(1); w.record(0, late(g.recs[0])); return [w, w.go({op: "submit", table: w.id, seat: 1, key: w.keys[1], record: late(g.recs[1]), ...(check ? {check: true} : {})})]; };
  const [w, r] = send(true); if(!r.ok || r.result || r.disputed !== true || w.rat.results.size || !(r.audit && r.audit.checked)) bad.push("a game one phone found wrong was settled: " + JSON.stringify(r));
  const h = world(server); h.commit(0); h.commit(1); h.record(0); const ok = h.go({op: "submit", table: h.id, seat: 1, key: h.keys[1], record: g.recs[1], check: true});
  if(!ok.result || ok.result.winner !== winner() || !ok.audit.checked) bad.push("an honest game that was asked for did not stand: " + JSON.stringify(ok));
  return bad;
}
/* B4: the heroes are the ones both seats named to the server, never a record's own word */
function otherHeroes(server){
  const bad = [], w = world(server), g = game(), lie = r => ({...r, heroes: ["azalea", "dash"]});
  w.commit(0); w.commit(1); w.record(0, lie(g.recs[0]));
  const r = w.record(1, lie(g.recs[1]));
  if(!r.ok || r.result || r.disputed !== true || w.rat.results.size) bad.push("two records naming other heroes were taken: " + JSON.stringify(r));
  if(JSON.stringify(r.commits.heroes) !== JSON.stringify(g.s.heroes)) bad.push("the answer does not carry the heroes: " + JSON.stringify(r.commits));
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
  want("seat 1 naming the seed", w.commit(1, {seedC: g.s.seedC, deckC: g.s.deckCs[1], pk: g.s.pks[1]}), "bad-request");
  w.commit(0); w.commit(1);
  want("a second, different commitment", w.commit(1, {deckC: "cd".repeat(32), pk: g.s.pks[1]}), "committed");
  want("the other pair of heroes from the second seat", w.commit(1, {deckC: g.s.deckCs[1], pk: g.s.pks[1], heroes: ["azalea", "dash"]}), "heroes");
  want("a second, different game key", w.commit(1, {deckC: g.s.deckCs[1], pk: g.s.pks[0]}), "committed");
  want("a commitment without a game key", w.commit(1, {deckC: g.s.deckCs[1]}), "bad-request");
  want("a wrong key", w.go({op: "commit", table: w.id, seat: 0, key: "x".repeat(32), seedC: g.s.seedC, deckC: g.s.deckCs[0], pk: g.s.pks[0]}), "auth");
  want("an oversized record", w.record(0, {...g.recs[0], pad: "x".repeat(w.server.RECORD_MAX)}), "too-big");
  want("a game frame", w.go({op: "frame", table: w.id, seat: 0, key: w.keys[0], n: 1, frame: {ch: "net", m: {}}}), "lean");
  w.record(0);
  want("a second, different record from the same seat", w.record(0, {...g.recs[0], chain: "0".repeat(32)}), "recorded");
  const plain = world(server, {casualLean: true});
  want("a commit on a refereed ranked table", plain.commit(0), "not-lean");
  return bad;
}

function loneHalf(server){
  const bad = [], w = world(server);
  w.commit(0); w.commit(1);
  const r0 = claimOf(w, 0);
  if(!r0.ok || r0.waiting !== true || r0.claimed.join() !== "true,false") bad.push("a lone half did not wait: " + JSON.stringify(r0));
  w.tick(JUDGE - 1);
  const r1 = claimOf(w, 0);
  if(!r1.ok || r1.waiting !== true || r1.wait !== 1 || w.rat.results.size) bad.push("a lone half settled before the judge's two minutes were gone: " + JSON.stringify(r1));
  w.tick(1);
  const r2 = claimOf(w, 0);
  if(!r2.ok || !r2.result || r2.result.winner !== 0 || r2.result.how !== "forfeit" || r2.result.turns !== 9) bad.push("the silent seat did not forfeit: " + JSON.stringify(r2));
  if(w.rat.results.size !== 1) bad.push("not exactly one result: " + w.rat.results.size);
  const late = w.record(1);
  if(!late.ok || late.result.how !== "forfeit" || w.rat.results.size !== 1) bad.push("a late record moved the settled forfeit: " + JSON.stringify(late));
  return bad;
}
function halfAndFull(server){
  const bad = [], w = world(server);
  w.commit(0); w.commit(1);
  claimOf(w, 0);
  const r1 = w.record(1);
  if(!r1.ok || r1.waiting !== true || w.rat.results.size) bad.push("a half beside a full record did not wait for its own seat's record: " + JSON.stringify(r1));
  w.tick(WAIT);
  const r2 = w.record(1);
  if(!r2.ok || !r2.result || r2.result.winner !== winner() || r2.result.how === "forfeit" || r2.audit.failed.length) bad.push("a filled half did not settle on the game's winner: " + JSON.stringify(r2));
  return bad;
}
function twoHalves(server){
  const bad = [], w = world(server);
  w.commit(0); w.commit(1);
  claimOf(w, 0);
  const r = claimOf(w, 1);
  if(!r.ok || !r.result || r.result.winner !== winner() || r.result.how === "forfeit" || r.audit.failed.length) bad.push("two halves did not settle on the game's winner: " + JSON.stringify(r));
  return bad;
}
function midGame(server){
  const bad = [], w = world(server), g = game();
  w.commit(0); w.commit(1);
  /* seat 0 lost the link 20 actions before the end; seat 1's half runs to the end (it may have invented seat 0's last moves) */
  const cut = L.leanRecord({...g.s, deckRs: [g.s.deckRs[0], null]}, g.logs[0].slice(0, -20), {half: 0, match: "LEAN01"});
  if(!cut || cut.end) return ["the cut half could not be written"];
  claimOf(w, 0, cut);
  const r = claimOf(w, 1);
  const at = 1 + g.logs[1].findIndex((c, i) => i >= g.logs[0].length - 20 && c.seat === 0), n = r.stands && r.stands.n;
  if(!r.ok || r.result || r.disputed || w.rat.results.size) bad.push("moves nobody vouched for ended the game: " + JSON.stringify(r));
  if(n !== at - 1 || r.stands.c !== g.logs[0].slice(0, n).reduce((x, c) => L.chainStep(x, c.h), "") || r.claimed.join() !== "false,false") bad.push("the game does not stand where seat 0's own word ends (" + (at - 1) + "): " + JSON.stringify(r));
  return bad;
}
function claimRefusals(server){
  const bad = [], w = world(server), g = game();
  const want = (what, r, word) => { if(r.ok || r.refused !== word) bad.push(what + " answered " + JSON.stringify(r) + ", wanted " + word); };
  want("a claim before the commitments", claimOf(w, 0), "claim-idle");
  w.commit(0); w.commit(1);
  want("a seed that does not open its own commitment", claimOf(w, 0, halfOf(0, {deckRs: ["0".repeat(32), null]})), "bad-request");
  want("a half with no heroes", claimOf(w, 0, halfOf(0, {heroes: ["azalea"]})), "bad-request");
  claimOf(w, 0);
  w.tick(WAIT);
  const newer = claimOf(w, 0, halfOf(0, {chain: "0".repeat(32)}));
  if(!newer.ok || newer.waiting !== true || newer.wait !== JUDGE) bad.push("a newer half did not replace the old one with its wait started again: " + JSON.stringify(newer));
  w.record(1);
  want("a claim after the seat's own record", claimOf(w, 1), "recorded");
  return bad;
}

const SERVER = loadServer(), WAIT = SERVER.RECORD_WAIT_MS, JUDGE = 2 * 60 * 1000 + 165 * 1000;   /* these phones sign nothing: with the foe's signature on the end it is 2:00 (test/leanjudge.test.js `reveal`) */
const drills = [["honest", honest], ["spot", spot], ["false end", s => liar(s, r => ({...r, end: {...r.end, winner: 1 - r.end.winner}}), "a false end")],
  ["cut log", s => liar(s, r => ({...r, log: r.log.slice(0, -1)}), "a cut log")], ["anchored", anchored], ["foreign key", foreignKey], ["other heroes", otherHeroes], ["no clock", clockless], ["asked for", askedFor], ["lone", lone], ["refusals", refusals],
  ["lone half", loneHalf], ["half and full", halfAndFull], ["two halves", twoHalves], ["mid-game half", midGame], ["claim refusals", claimRefusals]];
for(const [name, f] of drills) test("lean ranked table: " + name, () => assert.deepEqual(probe(() => f(SERVER)), []));

test("lean ranked table: each drill sees its sabotage", () => {
  const sab = [
    ["honest", [["recordAnchored(mine, row) && recEnd(mine.end)) return leanResult(id, row, got, deps, recEnd(mine.end)", "recordAnchored(mine, row) && recEnd(mine.end)) return leanResult(id, row, got, deps, {...recEnd(mine.end), winner: 1 - mine.end.winner}"]], honest],
    ["honest (wait)", [["if(recs[seat]){ if(now - mineAt < RECORD_WAIT_MS)", "if(recs[seat]){ if(false)"]], honest],
    ["lone half (limit)", [["left = t.TOTAL + (cls[seat].over ? 0 : t.GRACE) - (now - mineAt);", "left = t.TOTAL - (now - mineAt);"]], loneHalf],
    ["lone half (winner)", [["return leanResult(id, row, got, deps, {winner: seat, how: \"forfeit\"", "return leanResult(id, row, got, deps, {winner: 1 - seat, how: \"forfeit\""]], loneHalf],
    ["half and full (wait)", [["if(halfSeat !== undefined){", "if(false){"]], halfAndFull],
    ["two halves (fill)", [["r.deckRs[1 - s] = other;", ""]], twoHalves],
    ["mid-game half", [["(rec[s].log[n][0] === s || n + 1 <= vouched)", "true"]], midGame],
    ["heroes (record)", [["    JSON.stringify(rec.heroes) === JSON.stringify(heroesOf(row)) &&\n    (row.first", "    (row.first"]], otherHeroes],
    ["claim refusals (newer)", [["if(cls[seat] && cls[seat].text === text) return", "if(cls[seat]) return"]], claimRefusals],
    ["claim refusals (opens)", [["      L.deckOpens({lean: true, deckCs: commitsOf(row).deckCs, boards: rec.boards}, seat, rec.deckRs[seat]);", "      true;"]], claimRefusals],
    ["spot", [["const spot = (deps.rand ? deps.rand() : Math.random)() < rate || ", "const spot = false || "]], spot],
    ["false end", [["if(rec.end !== undefined && JSON.stringify(recEnd(rec.end)) !== JSON.stringify(end))", "if(false)"]], s => liar(s, r => ({...r, end: {...r.end, winner: 1 - r.end.winner}}), "a false end")],
    ["anchored", [["  if(!recordAnchored(rec, row)) return {ok: false", "  if(false) return {ok: false"], ["hash: W.hash, commits: commitsOf(row)});", "hash: W.hash});"]], anchored],
    ["anchored (keys)", [["    JSON.stringify(rec.pks) === JSON.stringify(pksOf(row)) && ", "    "], ["hash: W.hash, commits: commitsOf(row)});", "hash: W.hash});"]], foreignKey],
    ["asked for", [[" || recs.some(r => !!r && r.check === true);", ";"]], askedFor],
    ["no clock (record)", [["JSON.stringify(pksOf(row)) && L.ranksTo(rec.rules) &&", "JSON.stringify(pksOf(row)) &&"]], clockless],
    ["no clock (half)", [["JSON.stringify(heroesOf(row)) && L.ranksTo(rec.rules) &&", "JSON.stringify(heroesOf(row)) &&"]], clockless],
    ["lone", [["const RECORD_MAX = 32768, RECORD_WAIT_MS = 2 * 60 * 1000", "const RECORD_MAX = 32768, RECORD_WAIT_MS = 1e15"]], lone],
    ["refusals", [["if(recs[seat] && recs[seat].text !== text) return no(\"recorded\");", ""]], refusals]];
  for(const [name, edits, f] of sab){ const srv = loadServer(edits); assert.ok(probe(() => f(srv)).length > 0, "sabotage not seen: " + name); }
});
