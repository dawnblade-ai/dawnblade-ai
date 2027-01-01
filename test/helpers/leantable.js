/* test/helpers/leantable.js — A LEAN RANKED TABLE AT THE SERVER, asked the way the page asks it: two signed-in players over the fakes
   (serverfakes.js), and one whole game two real sessions played (leanplay.js), whose commitments and records any drill may hand in.
     loadServer(edits)          server/referee.js, sabotaged where `edits` say
     game()                     the game: {s: the opened lobby, truth, recs: [record, record], logs}
     world(server, o)           o: {store?, rat?, noRank?, deps? (over the fakes)} -> {go, ask (the same through `handle`), player, ranked(pl) -> the answer to `create`, sit(code, pl), row(code), snap(code), sent, answers, rat, idp, logs, tick(ms)}
     seated(w, A, B)            a table both sit at -> {id, keys: [seat 0's, seat 1's], who: [player, player], at: {A's seat}, commit(seat), record(seat, rec), pk(seat)} */
const assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), F = require("./serverfakes.js"), LP = require("./leanplay.js"), L = require("../../engine/lobby.js");
const ROOT = path.join(__dirname, "..", ".."), SRC = fs.readFileSync(path.join(ROOT, "server", "referee.js"), "utf8"), json = v => JSON.parse(JSON.stringify(v));
function loadServer(edits){
  let src = SRC; for(const [a, b] of edits || []){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}}; new Function("module", "exports", "require", "self", src)(m, m.exports, p => require(path.join(ROOT, "server", p)), undefined); return m.exports;
}
let GAME = null;
function game(){
  if(GAME) return GAME; const {lob, deckSeeds, ss, truth} = LP.play(["azalea", "boltyn"], {rules: L.RANKED_RULES}); assert.ok(truth.over, "the self-play finished");
  let s = lob; for(const seat of [0, 1]){ const r = L.reduce(s, L.deckReveal(seat, deckSeeds[seat])); assert.equal(r.error, null); s = r.state; }
  return GAME = {s, truth, logs: [0, 1].map(i => ss[i].log()), recs: [0, 1].map(i => L.leanRecord(s, ss[i].log(), {match: "LEAN01", over: ss[i].state().over, turns: ss[i].state().turn}))};
}
function world(server, o){
  o = o || {}; const store = o.store || F.memStore(), idp = F.memIdentity(), rat = F.withRatings(o.rat), logs = [], sent = [], answers = [], g = game(); let clock = 1700000000000, x = 88172645;
  const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  const deps = {store, broadcast: (t, p) => sent.push({topic: t, payload: json(p)}), deal: spec => ({state: LP.deal(spec)}), build: g.recs[0].build, now: () => clock, rand: () => rnd, recordSpot: 0,
    identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: e => logs.push(String(e && e.message || e)), ...(o.noRank ? {} : rat.deps()), ...(o.deps || {})};
  const go = req => { const a = json(server.handleNow(req, deps)); answers.push(a); return a; };
  const ask = async req => { const a = json(await server.handle(req, deps)); answers.push(a); return a; };
  return {server, store, idp, rat, deps, logs, sent, answers, go, ask, tick: ms => { clock += ms; }, row: c => store.row(c),
    player: (id, name) => { const tok = idp.issue(id); if(name) idp.rename(id, name, server.nameFold(name)); return {id, tok, name}; },
    ranked: (pl, extra) => go({op: "create", identity: {token: pl.tok}, ranked: true, lean: true, ...(extra || {})}),
    sit: (code, pl, extra) => go({op: "join", table: code, identity: {token: pl.tok}, ...(extra || {})}), close: (code, pl) => go({op: "close", table: code, identity: {token: pl.tok}}),
    snap: c => JSON.stringify([store.json(c), store.version(c), sent.length, rat.records, store.rows.size])};
}
const keyOf = a => (a.frames.find(f => f.ch === "judge" && f.key) || {}).key;
function seated(w, A, B, code){
  const id = code || w.ranked(A).table, a = w.sit(id, A), b = w.sit(id, B), g = game(); assert.ok(a.ok && b.ok && a.seat !== b.seat, "both sit down: " + JSON.stringify([a.refused, b.refused]));
  const keys = [], who = []; keys[a.seat] = keyOf(a); keys[b.seat] = keyOf(b); who[a.seat] = A; who[b.seat] = B;
  const as = (seat, req) => w.go({table: id, seat, key: keys[seat], ...req});
  return {id, keys, who, joins: [a, b], as, sat: seat => as(seat, {op: "sit", pk: g.s.pks[seat]}),
    commit: seat => as(seat, {op: "commit", heroes: g.s.heroes, deckC: g.s.deckCs[seat], pk: g.s.pks[seat], ...(seat === 0 ? {seedC: g.s.seedC} : {})}), record: (seat, rec) => as(seat, {op: "submit", record: rec || g.recs[seat]})};
}
module.exports = {loadServer, SERVER: loadServer(), game, world, seated, keyOf, json, winner: () => game().truth.over.winner};
