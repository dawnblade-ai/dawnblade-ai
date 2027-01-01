/* test/serverseek.test.js — FIND A MATCH: THE QUEUE (SERVER S6.1).

   server/referee.js's {op:"seek"}, over the fake store, the fake sign-in provider, the fake ratings backend and the fake queue (test/helpers/serverfakes.js
   withSeek: what 009_seek.sql's seek_step / seek_cancel do, held to the SQL by its own self-check and tools/sql-sab-009.js). Each drill has a sabotage that fails it:

     (1) TWO STRANGERS MEET — the first seeker waits at a table the function opened for them (they create it, they sit in chair 0); the second is handed THAT
         table and sits in chair 1; the first one's heartbeat then says "taken"; a third seeker is not sent to the full table.
     (2) WHO MAY LOOK — a seek needs a chosen name; there is one kind of table, and a phone from before v9.91 that asks for another is told so.
     (3) CANCEL — a waiting seek is cancelled and its table closed (nobody can sit at it); a seek already taken is not cancelled: the phone is told where to go.
     (4) THE HEARTBEAT'S TABLE — honoured only for the caller's own open, empty table; a stranger's code is ignored (never queued, never closed).
     (5) STALE MATCHES ARE SKIPPED — a queued table that was closed meanwhile is never handed out; the queue is asked again.
     (6) A SEEKER WHO HELD A TABLE AND IS MATCHED ELSEWHERE — their own table is closed (the race of two simultaneous first seekers).
     (9) THE RATING WINDOW — a ranked seek pairs only inside 100 + 50 per 20 s waited (010_rating_window.sql).
    (10) THE USUAL WAIT — a waiting answer carries `typical` (the day's median wait, seconds) only when 5+ seeks were completed; none, a failing
         statement or a missing dependency answer without it; a heartbeat after the match never carries it (011_seek_wait.sql).
    (11) WHO ELSE IS LOOKING — a waiting answer carries `looking` ("none" | "one" | "few" | "many"), the OTHER live untaken seeks (never a number);
         your own seek and stale ones are not counted; a failing or missing count leaves the word out; matched and taken answers never carry it.
     (7) THE EDGES — no identity, a forged one, bad fields, no queue wired; the cap of open tables still applies; the answers carry public keys only. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const T = require("./helpers/dealer.js");
const F = require("./helpers/serverfakes.js");
const {json} = T;

const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "server", "referee.js"), "utf8");
const SERVER = require(path.join(ROOT, "server", "referee.js"));
function loadServer(edits){
  let src = SRC;
  for(const [a, b] of edits || []){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}};
  new Function("module", "exports", "require", "self", src)(m, m.exports, p => require(path.join(ROOT, "server", p)), undefined);
  return m.exports;
}
const probe = f => { try { return f(); } catch(e){ if(e && /sabotage anchor/.test(e.message)) throw e; return ["the probe threw: " + (e && e.message)]; } };
const KEYS = ["beat", "looking", "ok", "state", "table", "typical"];

function world(server, o){
  o = o || {};
  const store = F.memStore(), idp = F.memIdentity(), rat = F.withRatings(), sk = F.withSeek(o.seek), logs = [];
  let clock = 1700000000000, rn = 0;
  const deps = {store, broadcast: () => {}, build: T.BUILD, now: () => clock++, rand: () => T.seeded("seek|" + (o.salt || "") + "|" + (++rn)),
    identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: e => logs.push(String(e && e.message || e)), ...rat.deps(), ...(o.noSeek ? {} : sk.deps())};
  const go = req => json(server.handleNow(req, deps));
  /* every player has a name unless they are asked for without one (null) */
  const player = (id, name) => { const tok = idp.issue(id); if(name !== null) idp.rename(id, name || "Player " + id, server.nameFold(name || "Player " + id)); return {id, tok}; };
  const seek = (P, extra) => go({op: "seek", identity: {token: P.tok}, ranked: true, lean: true, ...(extra || {})}), create = P => go({op: "create", identity: {token: P.tok}, ranked: true, lean: true});
  const sit = (P, table) => go({op: "join", table, claim: "claim-" + P.id + "-" + table + "-xxxxxxxxxxxx", identity: {token: P.tok}});
  return {store, idp, sk, logs, deps, go, player, seek, sit, create};
}
const keysOk = (r, bad, what) => { const extra = Object.keys(r).filter(k => KEYS.indexOf(k) < 0); if(extra.length) bad.push(what + " carries keys off the public list: " + extra.join(",")); };

/* ---------------------------------------------------------------------------------------------- (1) */
function meetFailures(server, so){
  const bad = [], w = world(server, {salt: "meet", seek: so});
  const A = w.player("pa"), B = w.player("pb"), C = w.player("pc");
  const a = w.seek(A);
  if(!a.ok || a.state !== "waiting" || typeof a.table !== "string") return ["the first seeker did not wait: " + JSON.stringify(a)];
  keysOk(a, bad, "a waiting answer");
  if(a.beat !== server.SEEK_BEAT) bad.push("a waiting answer does not say how often to ask again");
  const row = w.store.row(a.table);
  if(!row || row.creator !== "pa" || row.ranked !== true || row.lean !== true) bad.push("the waiting table is not a ranked table created for the seeker: " + JSON.stringify(row && {creator: row.creator, ranked: row.ranked}));
  const sa = w.sit(A, a.table);
  if(!sa.ok || sa.seat !== 0) bad.push("the seeker could not sit at their own waiting table: " + JSON.stringify(sa).slice(0, 120));
  const hb = w.seek(A, {table: a.table});
  if(hb.state !== "waiting" || hb.table !== a.table) bad.push("a heartbeat did not keep the seeker waiting at the same table: " + JSON.stringify(hb));
  const b = w.seek(B);
  if(!b.ok || b.state !== "matched" || b.table !== a.table) bad.push("the second seeker was not handed the first one's table: " + JSON.stringify(b));
  keysOk(b, bad, "a matched answer");
  const sb = w.sit(B, a.table);
  if(!sb.ok || sb.seat !== 1) bad.push("the matched seeker could not sit in the second chair: " + JSON.stringify(sb).slice(0, 120));
  const hb2 = w.seek(A, {table: a.table});
  if(hb2.state !== "taken" || hb2.table !== a.table) bad.push("the first seeker's heartbeat did not say taken: " + JSON.stringify(hb2));
  const c = w.seek(C);
  if(c.state === "matched") bad.push("a third seeker was sent to a full table: " + JSON.stringify(c));
  if(c.state !== "waiting" || c.table === a.table) bad.push("the third seeker does not wait at a table of their own: " + JSON.stringify(c));
  return bad;
}
test("(1) two strangers meet at the first one's table; the heartbeat hears it; a third waits elsewhere", () => {
  assert.deepEqual(meetFailures(SERVER), []);
  assert.ok(probe(() => meetFailures(SERVER, {retake: true})).length > 0, "sabotage (a taken seek matched again) must fail");
  assert.ok(probe(() => meetFailures(SERVER, {selfMatch: true})).length > 0, "sabotage (a seeker matched to itself) must fail");
  assert.ok(probe(() => meetFailures(loadServer([["state: \"waiting\", table: a.table, beat: SEEK_BEAT, ...(t == null", "state: \"waiting\", table: a.table, ...(t == null"]]))).length > 0, "sabotage (no beat on waiting) must fail");
});

/* ---------------------------------------------------------------------------------------------- (2) */
function nameFailures(server){
  const bad = [], w = world(server, {salt: "kind"}), N = w.player("pn", null), A = w.player("pa");
  const n = w.seek(N); if(n.ok || n.refused !== "ranked-name") bad.push("a nameless player was queued: " + JSON.stringify(n)); if(w.sk.q.size || w.store.rows.size) bad.push("a refused seek left something behind");
  const w2 = world(server, {salt: "kind2"}); w2.seek(w2.player("pa")); const m = w2.seek(w2.player("pn", null)); if(m.ok || m.refused !== "ranked-name") bad.push("a nameless player was sent to somebody's table: " + JSON.stringify(m));
  /* a phone from before v9.91 that asks for the other kinds of table: told so, and nothing opened */
  for(const [old, want] of [[{ranked: undefined, lean: undefined}, "unavailable"], [{lean: undefined}, "unavailable"], [{ranked: undefined}, "bad-request"]]){ const r = w.seek(A, old); if(r.ok || r.refused !== want) bad.push("an old phone's seek " + JSON.stringify(Object.keys(old)) + " answered " + JSON.stringify(r)); }
  if(w.sk.q.size || w.store.rows.size) bad.push("an old phone's seek left something behind"); return bad;
}
test("(2) a seek needs a chosen name, and only the one kind of table there is", () => {
  assert.deepEqual(nameFailures(SERVER), []);
  assert.ok(probe(() => nameFailures(loadServer([["const bad = w || readyFor(who, deps); if(bad) return no(bad);\n    const step", "const bad = w; if(bad) return no(bad);\n    const step"]]))).some(x => /nameless/.test(x)), "sabotage (no name check) must fail");
  assert.ok(probe(() => nameFailures(loadServer([["const bad = w || readyFor(who, deps); if(bad) return no(bad);\n    const step", "const bad = readyFor(who, deps); if(bad) return no(bad);\n    const step"]]))).some(x => /old phone/.test(x)), "sabotage (an old phone queued) must fail");
});

/* ---------------------------------------------------------------------------------------------- (3) */
function cancelFailures(server){
  const bad = [], w = world(server, {salt: "cancel"});
  const A = w.player("pa"), B = w.player("pb"), C = w.player("pc");
  const a = w.seek(A);
  w.sit(A, a.table);
  const x = w.seek(A, {cancel: true});
  if(!x.ok || x.state !== "cancelled") bad.push("a waiting seek was not cancelled: " + JSON.stringify(x));
  keysOk(x, bad, "a cancel answer");
  if(!w.store.row(a.table) || w.store.row(a.table).closed !== true) bad.push("a cancelled seek's table was left open");
  const b = w.seek(B);
  if(b.state === "matched") bad.push("a cancelled seek was matched");
  const c = w.seek(C);
  if(c.state !== "matched" || c.table !== b.table) bad.push("the next two seekers did not meet: " + JSON.stringify(c));
  const late = w.seek(B, {cancel: true});
  if(late.state !== "taken" || late.table !== b.table) bad.push("a taken seek was cancelled instead of sending the phone to its table: " + JSON.stringify(late));
  if(w.store.row(b.table).closed === true) bad.push("a taken seek's table was closed by a late cancel");
  /* it was turned down all the same (v9.85): B's next search is a new one at a new table, and somebody meets them there */
  const anew = w.seek(B);
  if(anew.state !== "waiting" || anew.table === b.table) bad.push("a match turned down was handed back: " + JSON.stringify(anew));
  const D = w.player("pd"), met = w.seek(D);
  if(met.state !== "matched" || met.table !== anew.table) bad.push("the new search was not found: " + JSON.stringify(met));
  const none = w.seek(A, {cancel: true});
  if(none.state !== "none") bad.push("a cancel with no seek found something: " + JSON.stringify(none));
  return bad;
}
test("(3) cancel closes a waiting table; a taken seek is not cancelled and names its table", () => {
  assert.deepEqual(cancelFailures(SERVER), []);
  assert.ok(probe(() => cancelFailures(loadServer([["if(a.state === \"cancelled\") return then(seekDrop(a.table, who, deps), () => ({ok: true, state: \"cancelled\"}));", "if(a.state === \"cancelled\") return {ok: true, state: \"cancelled\"};"]]))).length > 0, "sabotage (cancel leaves the table open) must fail");
  assert.ok(probe(() => cancelFailures(loadServer([["return then(seekForget(a.table, who, deps), () => ({ok: true, state: \"taken\", table: a.table}));", "return {ok: true, state: \"taken\", table: a.table};"]]))).some(x => /handed back/.test(x)), "sabotage (a match turned down stays theirs) must fail");
});

/* ---------------------------------------------------------------------------------------------- (4) */
function beatFailures(server){
  const bad = [], w = world(server, {salt: "beat"});
  const A = w.player("pa"), B = w.player("pb"), S = w.player("ps");
  /* a stranger's open table (S opened it the ordinary way and sat down) */
  const made = w.create(S);
  w.sit(S, made.table);
  const a = w.seek(A, {table: made.table});
  if(a.state !== "waiting" || a.table === made.table) bad.push("a stranger's table code was queued as the seeker's own: " + JSON.stringify(a));
  if(w.store.row(made.table).closed === true) bad.push("a stranger's table was closed by someone else's seek");
  const b = w.seek(B);
  if(b.table === made.table) bad.push("the queue sent a seeker to a stranger's private table");
  return bad;
}
test("(4) the heartbeat's table is honoured only for the caller's own table", () => {
  assert.deepEqual(beatFailures(SERVER), []);
  assert.ok(probe(() => beatFailures(loadServer([["    if(!seekOpen(row) || row.creator !== who.player) return null;\n    const o", "    if(!seekOpen(row)) return null;\n    const o"], ["    return o.every(x => x == null || x === who.player) ? code : null;", "    return code;"]]))).length > 0, "sabotage (any code is queued) must fail");
});

/* ---------------------------------------------------------------------------------------------- (5) */
function staleFailures(server){
  const bad = [], w = world(server, {salt: "stale"});
  const A = w.player("pa"), B = w.player("pb"), C = w.player("pc");
  const a = w.seek(A); w.sit(A, a.table);
  /* A's table closes behind the queue's back (A closed it from another screen) */
  const cl = w.go({op: "close", table: a.table, identity: {token: A.tok}});
  if(!cl.ok) return ["the close was refused: " + JSON.stringify(cl)];
  const c = w.seek(C);                                 /* C is matched to A's (closed) seek: skipped, so C waits at its own */
  if(c.state === "matched" && c.table === a.table) bad.push("a closed table was handed out by the queue");
  const b = w.seek(B);
  if(c.state === "waiting" && (b.state !== "matched" || b.table !== c.table)) bad.push("after a stale match was skipped the next seekers did not meet: " + JSON.stringify([c, b]));
  return bad;
}
test("(5) a queued table that closed meanwhile is skipped, never handed out", () => {
  assert.deepEqual(staleFailures(SERVER), []);
  assert.ok(probe(() => staleFailures(loadServer([["        if(good) return fin({ok: true, state: \"matched\", table: a.table});", "        if(true) return fin({ok: true, state: \"matched\", table: a.table});"]]))).length > 0, "sabotage (no check of a matched table) must fail");
});

/* ---------------------------------------------------------------------------------------------- (6) */
function raceFailures(server){
  const bad = [], w = world(server, {salt: "race"});
  const A = w.player("pa"), B = w.player("pb");
  /* the race: both found the queue empty and both now wait (forced: B's seek is put in directly, older than A's) */
  const a = w.seek(A); w.sit(A, a.table);
  const made = w.create(B);
  w.sit(B, made.table);
  w.sk.q.set("pb", {table: made.table, ranked: true, lean: true, at: w.sk.clock, born: -1, seen: w.sk.clock, taken: false});
  const hb = w.seek(A, {table: a.table});
  if(hb.state !== "matched" || hb.table !== made.table) bad.push("two waiting seekers were not joined on a heartbeat: " + JSON.stringify(hb));
  if(!w.store.row(a.table) || w.store.row(a.table).closed !== true) bad.push("the table the matched seeker left was not closed");
  if(w.store.row(made.table).closed === true) bad.push("the table the seeker was sent to was closed");
  return bad;
}
test("(6) a waiting seeker matched elsewhere has its own table closed", () => {
  assert.deepEqual(raceFailures(SERVER), []);
  assert.ok(probe(() => raceFailures(loadServer([["      const fin = ans => then(seekDrop(dropped, who, deps), () => ans);", "      const fin = ans => ans;"]]))).length > 0, "sabotage (no drop on a match) must fail");
});

/* ---------------------------------------------------------------------------------------------- (7) */
function edgeFailures(server){
  const bad = [], w = world(server, {salt: "edge"});
  const A = w.player("pa");
  const r1 = w.go({op: "seek", ranked: true, lean: true});
  if(r1.ok || r1.refused !== "bad-request") bad.push("a seek with no identity was not bad-request: " + JSON.stringify(r1));
  const r2 = w.go({op: "seek", identity: {token: "jwt.forged"}, ranked: true, lean: true});
  if(r2.ok || r2.refused !== "identity") bad.push("a forged token was not refused identity: " + JSON.stringify(r2));
  for(const extra of [{ranked: false}, {ranked: "yes"}, {lean: "yes"}, {cancel: 1}, {table: "bad code!"}, {table: 7}]){
    const r = w.seek(A, extra);
    if(r.ok || r.refused !== "bad-request") bad.push("a seek with " + JSON.stringify(extra) + " was not bad-request: " + JSON.stringify(r));
  }
  const nq = world(server, {salt: "noq", noSeek: true}), P = nq.player("pp");
  const r3 = nq.seek(P);
  if(r3.ok || r3.refused !== "unavailable") bad.push("a function with no queue did not answer unavailable: " + JSON.stringify(r3));
  if(nq.store.rows.size) bad.push("a function with no queue opened a table anyway");
  /* the cap of open tables: a player with five GAMES that never ended cannot open a sixth table to wait at; five tables where nobody ever played are closed for them (v9.91; test/crowd.test.js 3) */
  const cw = world(server, {salt: "cap"}), K = cw.player("pk"), begin = code => { const row = cw.store.row(code); row.sat = [true, true]; cw.store.put(code, row, cw.store.version(code)); };
  const five = Array.from({length: server.OPEN_CAP}, () => cw.create(K).table); five.forEach(begin);
  const r4 = cw.seek(K);
  if(r4.ok || r4.refused !== "table-cap") bad.push("a seeker with five unfinished games was not refused table-cap: " + JSON.stringify(r4));
  if(five.some(c => cw.store.row(c).closed === true)) bad.push("a game that had begun was closed by a search");
  const ew = world(server, {salt: "capE"}), E5 = ew.player("pe"), mine = Array.from({length: server.OPEN_CAP}, () => ew.create(E5).table), r5 = ew.seek(E5);
  if(!r5.ok || r5.state !== "waiting" || mine.some(c => ew.store.row(c).closed !== true)) bad.push("five empty tables shut the door on their player: " + JSON.stringify(r5));
  /* no id or token in any answer */
  const all = JSON.stringify([w.seek(A), w.seek(A, {cancel: true})]);
  if(/"pa"|jwt\./.test(all)) bad.push("an answer carried a player id or a token");
  return bad;
}
test("(7) edges: identity, fields, no queue, the cap, nothing private in an answer", () => {
  assert.deepEqual(edgeFailures(SERVER), []);
  assert.ok(probe(() => edgeFailures(loadServer([["const w = wanted(req); if(w === \"bad-request\") return no(w);\n  if(req.cancel", "const w = null;\n  if(req.cancel"]]))).length > 0, "sabotage (ranked:false accepted) must fail");
  assert.ok(probe(() => edgeFailures(loadServer([["    if(typeof deps.seek !== \"function\") return no(\"unavailable\");\n    if(req.cancel === true){", "    if(req.cancel === true){"]]))).length > 0, "sabotage (no queue check) must fail");
});

/* A GAME HAS BEGUN: whoever still asks (a page of before v9.91 never stopped) is told to stay, also when the queue has long forgotten the match, and when the game is over */
function begunFailures(server){
  const bad = [], w = world(server, {salt: "begun"}), A = w.player("pa"), B = w.player("pb"), t = w.seek(A).table; w.sit(A, t); w.seek(B); w.sit(B, t);
  const on = (k, v) => { const row = w.store.row(t); row[k] = v; w.store.put(t, row, w.store.version(t)); }; on("sat", [true, true]);
  for(const over of [false, true]){ if(over) on("over", true); w.sk.clock += 90000; const n = w.store.rows.size, r = w.seek(A, {table: t});
    if(r.state !== "taken" || r.table !== t || w.store.rows.size !== n || [...w.sk.q.values()].some(e => !e.taken)) bad.push((over ? "after" : "in") + " the game a heartbeat was sent elsewhere: " + JSON.stringify(r)); }
  const C = w.player("pc"), c = w.seek(C, {table: t}); if(c.table === t) bad.push("a stranger was sent to that table");
  return bad;
}
test("(12) a heartbeat from a game that has begun finds nobody another opponent", () => {
  assert.deepEqual(begunFailures(SERVER), []);
  assert.ok(probe(() => begunFailures(loadServer([["    if(row && row.lean === true && row.creator === who.player && leanBegun(row)) return {begun: true};\n", ""]]))).length > 0, "sabotage (a game that has begun is not looked for) must fail");
  assert.ok(probe(() => begunFailures(loadServer([["row.lean === true && row.creator === who.player && leanBegun(row)) return {begun", "row.lean === true && leanBegun(row)) return {begun"]]))).length > 0, "sabotage (anybody's game) must fail");
});

/* ---------------------------------------------------------------------------------------------- (8) */
function lookingFailures(server){
  const bad = [], w = world(server, {salt: "look"});
  const r0 = w.go({op: "looking"}); if(JSON.stringify(r0) !== '{"ok":true,"ranked":0}') bad.push("an empty queue did not count 0: " + JSON.stringify(r0));
  w.seek(w.player("pa")); w.sk.q.set("far", {table: "ZZFAR", ranked: true, lean: true, born: 99, at: w.sk.clock, seen: w.sk.clock, taken: false});
  const calls0 = w.idp.calls, r1 = w.go({op: "looking"}); if(JSON.stringify(r1) !== '{"ok":true,"ranked":2}') bad.push("two waiting seekers were not counted, in numbers only: " + JSON.stringify(r1));
  if(w.idp.calls !== calls0) bad.push("looking asked the sign-in provider");
  const nq = world(server, {salt: "noq", noSeek: true});
  if(nq.go({op: "looking"}).refused !== "unavailable") bad.push("no count wired was not unavailable");
  return bad;
}
test("(8) looking: a public count of the queue, numbers only", () => {
  assert.deepEqual(lookingFailures(SERVER), []);
  assert.ok(probe(() => lookingFailures(loadServer([["  if(req.op === \"looking\") return opLooking(req, deps);\n", ""]]))).length > 0, "sabotage (no looking op) must fail");
});

/* ---------------------------------------------------------------------------------------------- (9) */
/* The fake queue stands for 010_rating_window.sql (held to it by that file's self-check and tools/sql-sab-010.js). Ratings come from the ratings fake. */
function windowFailures(so){
  const bad = [], server = SERVER, rat = F.withRatings();
  const R = {pa: 1200, pb: 1600, pc: 1250, pd: 2200};
  for(const [id, v] of Object.entries(R)) rat.rt.set(id, {rating: v, games: 5, wins: 3, losses: 2, draws: 0});
  const store = F.memStore(), idp = F.memIdentity(), sk = F.withSeek({...(so || {}), rate: p => R[p]});
  let clock = 1700000000000, rn = 0;
  const deps = {store, broadcast: () => {}, build: T.BUILD, now: () => clock++, rand: () => T.seeded("win|" + (++rn)), identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: () => {}, ...rat.deps(), ...sk.deps()};
  const go = req => json(server.handleNow(req, deps)), ids = {};
  const player = (id, name) => { ids[id] = idp.issue(id); idp.rename(id, name, server.nameFold(name)); };
  player("pa", "Alpha One"); player("pb", "Bravo Two"); player("pc", "Charlie Tre"); player("pd", "Delta Four");
  const seek = (id, extra) => go({op: "seek", identity: {token: ids[id]}, ranked: true, lean: true, ...(extra || {})});
  const a = seek("pa");
  const b = seek("pb");
  if(b.state !== "waiting") bad.push("a ranked seeker 400 points away was paired at once: " + JSON.stringify(b));
  /* real phones beat every 20 s, both refreshing their seek (a seek not seen for the ttl is forgotten); whichever beat finds the other pairs them */
  let paired = 0;
  for(let t = 20; t <= 200 && !paired; t += 20){
    sk.clock += 20e3;
    const x = seek("pb", {table: b.table}); if(x.state !== "waiting"){ paired = t; break; }
    const y = seek("pa", {table: a.table}); if(y.state !== "waiting") paired = t;
  }
  if(paired <= 100) bad.push("seekers 400 apart were paired after only " + paired + " s (window 350 at 100 s)");
  if(paired === 0 || paired > 120) bad.push("the window did not widen to 400 by 120 s (paired at " + paired + ")");
  /* THE CAP: 1000 apart (pa 1200, pd 2200) are not paired at 160 s of beats (window 450), paired by 180 s (open fully) */
  sk.q.clear();
  const a4 = seek("pa"), d4 = seek("pd");
  if(d4.state !== "waiting") bad.push("seekers 1000 apart were paired at once: " + JSON.stringify(d4));
  let capped = 0;
  for(let t = 20; t <= 200 && !capped; t += 20){
    sk.clock += 20e3;
    const x = seek("pd", {table: d4.table}); if(x.state !== "waiting"){ capped = t; break; }
    const y = seek("pa", {table: a4.table}); if(y.state !== "waiting") capped = t;
  }
  if(capped !== 0 && capped < 180) bad.push("seekers 1000 apart were paired after only " + capped + " s (window 450 at 160 s)");
  if(capped === 0 || capped > 180) bad.push("the window did not open fully by 180 s (paired at " + capped + ")");
  /* 50 apart pair at once (a fresh queue) */
  sk.q.clear();
  const a3 = seek("pa"), c = seek("pc");
  if(c.state !== "matched" || c.table !== a3.table) bad.push("seekers 50 apart were not paired at once: " + JSON.stringify(c));
  return bad;
}
test("(9) ranked pairing by rating: 400 apart wait, 50 apart pair at once, the window widens with the wait", () => {
  assert.deepEqual(windowFailures(), []);
  assert.ok(probe(() => windowFailures({noWindow: true})).length > 0, "sabotage (window ignored) must fail");
  assert.ok(probe(() => windowFailures({noWiden: true})).length > 0, "sabotage (window never widens) must fail");
  assert.ok(probe(() => windowFailures({noCap: true})).length > 0, "sabotage (window never opens fully) must fail");
});

/* ---------------------------------------------------------------------------------------------- (10) */
function typicalFailures(server, so, deps){
  const bad = [], w = world(server, {salt: "typ", seek: so});
  if(deps) Object.assign(w.deps, deps(w));
  const A = w.player("pa"), B = w.player("pb");
  const first = w.seek(A);
  if(first.state !== "waiting") return ["the first seeker did not wait: " + JSON.stringify(first)];
  if("typical" in first) bad.push("a number was told with no completed seeks behind it: " + JSON.stringify(first));
  /* four completed seeks (10,20,30,40 s) are still too few */
  for(const s of [10, 20, 30, 40]) w.sk.log.push({ranked: true, s, at: w.sk.clock});
  if("typical" in w.seek(A, {table: first.table})) bad.push("four seeks were enough to tell a number");
  w.sk.log.push({ranked: true, s: 1000, at: w.sk.clock});   /* the fifth: median 30 */
  const t5 = w.seek(A, {table: first.table});
  if(t5.typical !== 30) bad.push("five seeks (10,20,30,40,1000) did not tell the median 30: " + JSON.stringify(t5));
  /* a day later the log is stale: nothing */
  w.sk.clock += 86400e3 + 1000;
  if("typical" in w.seek(A, {table: first.table})) bad.push("a day-old log was still told");
  w.sk.clock -= 86400e3 + 1000;
  /* the heartbeat that hears 'taken' carries nothing; the matched answer carries nothing */
  const m = w.seek(B);
  if(m.state !== "matched" || "typical" in m) bad.push("a matched answer carried a number: " + JSON.stringify(m));
  const tk = w.seek(A, {table: first.table});
  if(tk.state !== "taken" || "typical" in tk) bad.push("a taken answer carried a number: " + JSON.stringify(tk));
  /* a failing or nonsense statement never fails the seek: the line is simply left out */
  for(const [what, f] of [["throws", () => { throw new Error("boom"); }], ["nonsense", () => ({n: 9, typical: -3})], ["fractional", () => ({n: 9, typical: 7.5})], ["too few", () => ({n: 2, typical: 30})], ["none", () => null]]){
    const w2 = world(server, {salt: "typ2" + what, seek: so}); w2.deps.seekWait = f;   /* handleNow is synchronous: a rejecting statement is held by the async probe in the test body */
    const P = w2.player("px"), got = w2.seek(P);
    if(!got.ok || got.state !== "waiting" || "typical" in got) bad.push("a " + what + " wait statement did not leave the line out: " + JSON.stringify(got));
  }
  const w3 = world(server, {salt: "typ3", seek: {noWait: true}}); const P3 = w3.player("pq"), g3 = w3.seek(P3);
  if(!g3.ok || g3.state !== "waiting" || "typical" in g3) bad.push("no wait dependency broke the seek or told a number: " + JSON.stringify(g3));
  return bad;
}
test("(10) the usual wait: told only from 5+ completed seeks in the last day; never on a match; a failing statement leaves it out", async () => {
  assert.deepEqual(typicalFailures(SERVER), []);
  assert.ok(probe(() => typicalFailures(SERVER, {noWait: true})).length > 0, "sabotage (the queue tells nothing) must fail");
  assert.ok(probe(() => typicalFailures(loadServer([["intIn(v.n, 5, 1e9)", "intIn(v.n, 0, 1e9)"]]))).length > 0, "sabotage (told from too few) must fail");
  assert.ok(probe(() => typicalFailures(loadServer([["intIn(v.typical, 5, 86400) ? v.typical : null", "v.typical"]]))).length > 0, "sabotage (nonsense passed on) must fail");
  assert.ok(probe(() => typicalFailures(loadServer([["try { const r = deps.seekWait(true); return isP(r) ? r.then(ok, () => null) : ok(r); } catch(_){ return null; }", "const r = deps.seekWait(true); return isP(r) ? r.then(ok) : ok(r);"]]))).length > 0, "sabotage (a failing statement fails the seek) must fail");
  assert.ok(probe(() => typicalFailures(loadServer([["fin({ok: true, state: \"taken\", table: a.table, beat: SEEK_BEAT})", "fin({ok: true, state: \"taken\", table: a.table, beat: SEEK_BEAT, typical: 30})"]]))).length > 0, "sabotage (told on taken) must fail");
  assert.ok(probe(() => typicalFailures(SERVER, {}, () => ({seekWait: r => ({n: 9, typical: 25})}))).length > 0, "sabotage (told whatever the log says) must fail");
  /* the async statement: a rejection is swallowed on the real (promise) path */
  const w = world(SERVER, {salt: "typasync"}); w.deps.seekWait = () => Promise.reject(new Error("boom"));
  const out = await SERVER.handle({op: "seek", ranked: true, lean: true, identity: {token: w.player("pz").tok}}, w.deps);
  assert.ok(out.ok && out.state === "waiting" && !("typical" in out), "a rejecting wait statement must not fail the seek: " + JSON.stringify(out));
  const w4 = world(SERVER, {salt: "typasync2"}); w4.deps.seekWait = () => Promise.resolve({n: 9, typical: 25});
  const ok4 = await SERVER.handle({op: "seek", ranked: true, lean: true, identity: {token: w4.player("py").tok}}, w4.deps);
  assert.equal(ok4.typical, 25, "an async wait statement's number must reach the answer");
});

/* ---------------------------------------------------------------------------------------------- (11) */
function crowdFailures(server, so, deps){
  /* two seekers who can meet are matched, so the word is more than "none" only for seekers outside the rating window: parked straight in the fake queue at 3000 against the waiter's 1200 */
  const bad = [], w = world(server, {salt: "crowd", seek: {rate: p => p === "pca" || p === "pci" ? 1200 : 3000, ...(so || {})}});
  if(deps) Object.assign(w.deps, deps(w));
  const ids = "abcdefghij".split("").map((c, i) => w.player("pc" + c));
  const first = w.seek(ids[0]);
  if(first.state !== "waiting") return bad.concat(["the first ranked seeker did not wait: " + JSON.stringify(first)]);
  if(first.looking !== "none") bad.push("a lone ranked seeker was not told nobody else is looking: " + JSON.stringify(first));
  const park = i => w.sk.q.set(ids[i].id, {table: "ZZCW" + i, ranked: true, lean: true, born: 100 + i, at: w.sk.clock, seen: w.sk.clock, taken: false});
  const hb = () => w.seek(ids[0], {table: first.table});
  park(1);
  const one = hb();
  if(one.state !== "waiting" || one.looking !== "one") bad.push("one other ranked seeker was not 'one': " + JSON.stringify(one));
  park(2); park(3); park(4);   /* 4 others -> few (2..4) */
  const few = hb();
  if(few.looking !== "few") bad.push("four others were not 'few': " + JSON.stringify(few));
  park(5);                      /* 5 others -> many */
  const many = hb();
  if(many.looking !== "many") bad.push("five others were not 'many': " + JSON.stringify(many));
  /* stale seeks (not seen for the ttl) are not counted; the waiter's own heartbeat keeps it live */
  w.sk.clock += (server.SEEK_TTL + 5) * 1000; w.sk.q.get(ids[0].id).seen = w.sk.clock - 1000;
  const stale = hb();
  if(stale.looking !== "none") bad.push("stale seeks were counted: " + JSON.stringify(stale));
  /* a taken seek is not looking: the matched answer and the owner's 'taken' carry no word */
  const m = w.seek(ids[8]);
  if(m.state !== "matched" || "looking" in m) bad.push("a matched answer carried the word: " + JSON.stringify(m));
  const tk = hb();
  if(tk.state !== "taken" || "looking" in tk) bad.push("a taken answer carried the word: " + JSON.stringify(tk));
  /* nonsense, a failure or a missing count leaves the word out and never fails the seek */
  for(const [what, f] of [["throws", () => { throw new Error("boom"); }], ["nonsense", () => ({friendly: 0, ranked: -3})], ["fractional", () => ({friendly: 0, ranked: 1.5})], ["none", () => null]]){
    const w2 = world(server, {salt: "crowd2" + what, seek: so}); w2.deps.seekCount = f;
    const got = w2.seek(w2.player("px"));
    if(!got.ok || got.state !== "waiting" || "looking" in got) bad.push("a " + what + " count did not leave the word out: " + JSON.stringify(got));
  }
  const w3 = world(server, {salt: "crowd3", seek: so}); delete w3.deps.seekCount;
  const g3 = w3.seek(w3.player("pq"));
  if(!g3.ok || g3.state !== "waiting" || "looking" in g3) bad.push("no count dependency broke the seek or told a word: " + JSON.stringify(g3));
  return bad;
}
test("(11) who else is looking: an approximate word (none/one/few/many) for other live seeks; own and stale excluded; never on match or taken", async () => {
  assert.deepEqual(crowdFailures(SERVER), []);
  assert.ok(probe(() => crowdFailures(loadServer([["lookingBucket(c.ranked - 1)", "lookingBucket(c.ranked)"]]))).length > 0, "sabotage (own seek counted) must fail");
  assert.ok(probe(() => crowdFailures(loadServer([["n <= 4 ? \"few\"", "n <= 3 ? \"few\""]]))).length > 0, "sabotage (few boundary moved) must fail");
  assert.ok(probe(() => crowdFailures(loadServer([["n === 1 ? \"one\"", "n === 2 ? \"one\""]]))).length > 0, "sabotage (one boundary moved) must fail");
  assert.ok(probe(() => crowdFailures(loadServer([["try { const r = deps.seekCount(SEEK_TTL); return isP(r) ? r.then(ok, () => null) : ok(r); } catch(_){ return null; }", "const r = deps.seekCount(SEEK_TTL); return isP(r) ? r.then(ok) : ok(r);"]]))).length > 0, "sabotage (a failing count fails the seek) must fail");
  assert.ok(probe(() => crowdFailures(loadServer([["fin({ok: true, state: \"taken\", table: a.table, beat: SEEK_BEAT})", "fin({ok: true, state: \"taken\", table: a.table, beat: SEEK_BEAT, looking: \"none\"})"]]))).length > 0, "sabotage (told on taken) must fail");
  assert.ok(probe(() => crowdFailures(SERVER, {}, () => ({seekCount: () => ({friendly: 99, ranked: 99})}))).length > 0, "sabotage (the queue counts everyone) must fail");
  assert.ok(probe(() => crowdFailures(SERVER, {noAge: true}, w => ({seekCount: () => w.sk.count(1e9)}))).length > 0, "sabotage (stale seeks counted) must fail");
  const w = world(SERVER, {salt: "crowdasync"}); w.deps.seekCount = () => Promise.reject(new Error("boom"));
  const out = await SERVER.handle({op: "seek", ranked: true, lean: true, identity: {token: w.player("pz").tok}}, w.deps);
  assert.ok(out.ok && out.state === "waiting" && !("looking" in out), "a rejecting count must not fail the seek: " + JSON.stringify(out));
});
