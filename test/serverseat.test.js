/* test/serverseat.test.js — A SEAT, AND WHOSE IT IS: what server/referee.js answers about a player and a chair, whatever is played at it. (Moved to the
   table people play at when the refereed one went, v9.91; test/leanstays.test.js asks the rest: who may sit, the way back, closing, one result, no leak.)
     (1) THE SIGN-IN   forged, expired, malformed, a provider that is down or talks nonsense: each its own word, and nothing moves
     (2) A NAME        the validator; op `me`: one holder per fold, the rating beside it; a join takes no name
     (3) THE CLAIM     a join asked again with its token is the same seat, key and line, and writes nothing
     (4) THE RACE      two requests on one version: one applies; two (and eight) tables opened at once stop at five
     (5) BARE ANSWERS  a request that is not one, a failure inside: a word, never a message that could carry a card
     (6) LEDGERS       no provider, no rating arithmetic, no page script, no engine export declared again; the Elo table */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), F = require("./helpers/serverfakes.js"), H = require("./helpers/leantable.js");
const {SERVER, loadServer, world, seated, keyOf, json} = H, ROOT = path.join(__dirname, ".."), SRC = fs.readFileSync(path.join(ROOT, "server", "referee.js"), "utf8"), VEC = require("./fixtures/elo-vectors.json");
const S = JSON.stringify, two = w => [w.player("P-alpha", "Alpha One"), w.player("P-bravo", "Bravo Two")];
const seen = async (probe, edits, re, what) => { let bad; try { bad = await probe(loadServer(edits)); } catch(e){ if(/anchor is not unique/.test(e && e.message)) throw e; bad = ["threw: " + (e && e.message)]; }
  assert.ok(bad.some(x => re.test(x)), "the sabotage must be seen: " + what + " -> " + S(bad).slice(0, 300)); };

/* ---- (1) ---- */
function signIn(server){
  const bad = [], w = world(server), [A, B] = two(w), id = w.ranked(A).table, a = w.sit(id, A), gone = w.player("P-gone", "Gone Four"); w.idp.expire(gone.tok);
  const at = w.snap(id), said = (what, r, want) => { if(r.ok || r.refused !== want || r.frames) bad.push(what + " answered " + S(r).slice(0, 90) + ", wanted " + want); };
  said("a forged token", w.sit(id, {tok: "jwt.forged"}), "identity"); said("an expired token", w.sit(id, gone), "identity"); said("a forged token with a claim", w.sit(id, {tok: "jwt.forged"}, {claim: "tokenAAAAAAAAAAAAAAAA"}), "identity");
  said("a forged token on a held key", w.go({op: "join", table: id, seat: a.seat, key: keyOf(a), identity: {token: "jwt.forged"}}), "identity");
  said("another player on a held key", w.go({op: "join", table: id, seat: a.seat, key: keyOf(a), identity: {token: B.tok}}), "seat-owned");
  for(const identity of [null, 7, "tok", [], {}, {token: 5}, {token: ""}, {token: "x".repeat(4097)}]) for(const req of [{op: "join", table: id}, {op: "create"}, {op: "me"}])
    said(req.op + " with identity " + S(identity).slice(0, 20), w.go({...req, ...(req.op === "create" ? {ranked: true, lean: true} : {}), identity}), "bad-request");
  if(w.snap(id) !== at) bad.push("a refusal changed the table");
  const odd = (what, identify, want, lines) => { const x = world(server), P = x.player("P-odd", "Odd Name"), t = x.ranked(P).table, was = x.snap(t); x.deps.identify = identify; const r = x.sit(t, P); said(what, r, want);
    if(x.snap(t) !== was) bad.push(what + " dealt a seat"); if(x.logs.length !== lines || S(r).includes("provider down")) bad.push(what + ": logged " + x.logs.length + ", answered " + S(r)); };
  odd("a function with no identify", undefined, "identity", 0); odd("a provider that is down", () => { throw new Error("provider down"); }, "internal", 1); odd("a provider that talks nonsense", () => ({player: {x: 1}}), "internal", 1);
  return bad;
}
test("(1) THE SIGN-IN: a forged, expired, malformed or unsupported token is refused and changes nothing; an outage is `internal`, not a verdict", () => assert.deepEqual(signIn(SERVER), []));
test("SABOTAGE (1)", async () => {
  await seen(signIn, [["    if(who == null) return no(\"identity\");\n    if(typeof who !== \"object\" || typeof who.player !== \"string\" || !PLAYER_RE.test(who.player)) throw new Error(\"identify answered something that is not a player\");\n    if(!fresh)", "    if(who == null) who = {player: \"P-anybody\", name: \"Any Body\"};\n    if(!fresh)"]], /forged token/, "nobody taken for somebody");
  await seen(signIn, [["if(who && owners[req.seat] !== who.player) return no(\"seat-owned\");", ""]], /another player on a held key/, "another player rides the key");
});

/* ---- (2) ---- */
const GOOD = ["Dawn Smith", "Ana", "Zoë López", "Иван Петров", "李明华", "田中 太郎", "محمد علي", "สมชาย ใจดี", "Ng Văn An", "Player 42", "ÅÄÖ Åse", "a".repeat(16), "Ωmega Λab"];
const BAD = [["", "short"], ["ab", "short"], ["a".repeat(17), "long"], [" Ana", "space"], ["Ana ", "space"], ["Ana  Lee", "space"], ["Ana\tLee", "chars"], ["Ana\nLee", "chars"],
  ["Ana!", "chars"], ["Ana_Lee", "chars"], ["Ana\u{1F600}", "chars"], ["\u{1F600}\u{1F600}\u{1F600}", "chars"], ["A\u200bna", "chars"], ["A\u202ena", "chars"], ["-Ana", "chars"], ["Ana\u0300\u0301\u0302\u0303\u0304", "chars"],
  ["Admin", "reserved"], ["Dawn Blade", "reserved"], ["ADMIN", "reserved"], ["a d m i n", "reserved"], ["Adm1n", "reserved"], ["\u0430dmin", "reserved"], ["Judge", "reserved"], ["You", "reserved"], ["Dawnblade", "reserved"],
  ["Mod", "reserved"], ["Referee", "reserved"], [null, "type"], [42, "type"], [{}, "type"]];
function names(server){
  const bad = [], v = server.validateName;
  for(const g of GOOD){ const r = v(g); if(!r.ok) bad.push("a good name refused: " + g + " (" + r.reason + ")"); }
  for(const [n, why] of BAD){ const r = v(n); if(r.ok || r.reason !== why) bad.push("the bad name " + S(n) + " answered " + S(r)); }
  const a = v("Jos\u00e9"), b = v("Jose\u0301"); if(!a.ok || !b.ok || a.name !== b.name) bad.push("NFC is not applied");
  return bad;
}
function me(server){
  const bad = [], w = world(server), P = w.player("P-zero"), Q = w.player("P-one"), heard = [], ask = (x, name, deps) => { const r = json(server.handleNow({op: "me", identity: {token: x.tok || x}, ...(name !== undefined ? {name} : {})}, {...w.deps, ...(deps || {})})); heard.push(r); return r; };
  const nums = {rating: 1200, games: 0, wins: 0, losses: 0, draws: 0}, eq = (what, r, want) => { if(S(r) !== S(want)) bad.push(what + ": " + S(r).slice(0, 110)); };
  eq("a new player", ask(P), {ok: true, name: null, ...nums}); if(w.idp.renames) bad.push("asking who I am wrote to the registry");
  for(const [name, reason] of [["ab", "short"], ["Admin", "reserved"], ["Ana!", "chars"], [5, "type"]]) eq("the name " + S(name), ask(P, name), {ok: false, refused: "bad-request", field: "name", reason});
  if(w.idp.renames) bad.push("an invalid name reached the registry");
  eq("a free name", ask(P, "Dawn Smith"), {ok: true, name: "Dawn Smith", ...nums}); eq("the stored name", ask(P), {ok: true, name: "Dawn Smith", ...nums});
  for(const name of ["Dawn Smith", "dawn smith", "DAWNSMITH", "Dawn Sm1th"]) eq("another player asking for " + name, ask(Q, name), {ok: false, refused: "name-taken"});
  eq("a refused name", ask(Q), {ok: true, name: null, ...nums}); eq("the holder restyling", ask(P, "dawn SMITH"), {ok: true, name: "dawn SMITH", ...nums}); eq("a second free name", ask(Q, "Rival One"), {ok: true, name: "Rival One", ...nums});
  w.rat.record({game: "g-me", table: "TME", players: [P.id, Q.id], names: [null, null], heroes: ["k", "d"], winner: 0, how: "life", turns: 4, build: null, started: 0, ended: 0});
  eq("the winner", ask(P), {ok: true, name: "dawn SMITH", rating: 1216, games: 1, wins: 1, losses: 0, draws: 0}); eq("the loser", ask(Q), {ok: true, name: "Rival One", rating: 1184, games: 1, wins: 0, losses: 1, draws: 0});
  eq("a forged token", ask("jwt.forged", "Free Name"), {ok: false, refused: "identity"}); eq("no registry", ask(P, "Free Name", {rename: undefined}), {ok: false, refused: "identity"}); eq("no provider", ask(P, undefined, {identify: undefined}), {ok: false, refused: "identity"});
  eq("a registry that is down", ask(P, "Free Name", {rename: () => { throw new Error("registry down P-zero"); }}), {ok: false, refused: "internal"}); eq("a registry that talks nonsense", ask(P, "Free Name", {rename: () => "maybe"}), {ok: false, refused: "internal"});
  eq("without ratings", ask(P, undefined, {rating: undefined}), {ok: true, name: "dawn SMITH"});
  /* a name belongs to the player, never to a join */
  const id = w.ranked({tok: P.tok}).table, at = w.snap(id); for(const name of ["ab", "Ana!", 5, "Rival One"]) eq("a name at a join", w.go({op: "join", table: id, identity: {token: P.tok, name}}), {ok: false, refused: "bad-request", field: "name", reason: "at-join"});
  if(w.snap(id) !== at) bad.push("a name at a join changed the table"); const b = w.sit(id, Q) && w.sit(id, P); if(!b.ok || S(b.names.slice().sort()) !== S(["Rival One", "dawn SMITH"])) bad.push("the joins do not show the stored names: " + S(b.names));
  if(/P-zero|P-one|jwt\./.test(S([heard, w.answers, w.sent]))) bad.push("a player id or a token reached an answer");
  return bad;
}
test("(2) A NAME: 3 to 16 letters and digits of any script, single spaces, no symbols, nothing reserved however it is spelled; NFC", () => assert.deepEqual(names(SERVER), []));
test("(2) OP ME: a name is validated, stored once, unique on its fold, shown by the joins, with the rating beside it; no join takes one", () => assert.deepEqual(me(SERVER), []));
test("SABOTAGE (2)", async () => {
  for(const [a, b] of [["if(!/^[\\p{L}\\p{M}\\p{Nd} ]+$/u.test(s) || !/^[\\p{L}\\p{Nd}]/u.test(s)) return {ok: false, reason: \"chars\"};", ""], ["if(NAME_FOLDED.includes(nameFold(s))) return {ok: false, reason: \"reserved\"};", ""],
    ["if(s !== s.trim()) return {ok: false, reason: \"space\"};", ""]]) await seen(names, [[a, b]], /bad name/, a.slice(0, 40));
  await seen(me, [["return then(deps.rename(who.player, want, nameFold(want)), r => {", "return then(deps.rename(who.player, want, want), r => {"]], /another player asking/, "no fold");
  await seen(me, [["if(r === \"taken\") return no(\"name-taken\");", "if(r === \"taken\") return {ok: true, name: want};"]], /another player asking/, "taken read as stored");
  await seen(me, [["    if(!v.ok) return no(\"bad-request\", {field: \"name\", reason: v.reason});\n    want = v.name;", "    want = req.name;"]], /the name/, "no validator");
  await seen(me, [["return then(deps.rating(seen.player), rt => ({...ans, ...ratingOf(rt)}));", "return then(deps.rating(\"P-one\"), rt => ({...ans, ...ratingOf(rt)}));"]], /the winner/, "another player's rating");
  await seen(me, [["return then(deps.rating(seen.player), rt => ({...ans, ...ratingOf(rt)}));", "return then(deps.rating(seen.player), rt => ({...ans, ...ratingOf(rt), player: seen.player}));"]], /player id/, "the player named");
  await seen(me, [["if(idn.name !== undefined) return no(\"bad-request\", {field: \"name\", reason: \"at-join\"});", ""]], /a name at a join/, "a name at a join");
});

/* ---- (3) ---- */
function claim(server){
  const bad = [], w = world(server), [A, B] = two(w), C = w.player("P-charlie", "Charlie Three"), id = w.ranked(A).table, T = x => ({claim: "token" + x.repeat(16)});
  const a = w.sit(id, A, T("A")), at = w.snap(id), again = w.sit(id, A, T("A"));      /* the first answer was "lost" */
  if(!a.ok || !again.ok) return ["a claimed join was refused: " + S([a.refused, again.refused])]; if(again.seat !== a.seat || keyOf(again) !== keyOf(a) || !keyOf(a) || again.line !== a.line) bad.push("the retry is not the same seat, key and line");
  if(w.snap(id) !== at) bad.push("the retry wrote to the table"); if(w.sit(id, B, T("A")).refused !== "seat-owned") bad.push("another player used the token");
  const b = w.sit(id, B, T("B")); if(!b.ok || b.seat === a.seat) bad.push("the other token did not get the other chair"); if(w.sit(id, C, T("C")).refused !== "full") bad.push("a third token was seated");
  const late = w.sit(id, A, T("A")); if(!late.ok || late.seat !== a.seat || keyOf(late) !== keyOf(a)) bad.push("the token stopped working once the table filled");
  for(const c of ["short", 7, "has space 16 chars!!", "x".repeat(65)]) if(w.sit(id, A, {claim: c}).refused !== "bad-request") bad.push("the malformed claim " + S(c).slice(0, 20));
  /* a takeover rides one too: the same new phone asks twice and is the same new phone */
  const n1 = w.sit(id, A, T("N")), v = w.snap(id), n2 = w.sit(id, A, T("N")); if(!n1.ok || keyOf(n1) === keyOf(a) || keyOf(n2) !== keyOf(n1) || w.snap(id) !== v) bad.push("a takeover asked again is another takeover");
  const dead = w.go({op: "join", table: id, seat: a.seat, key: keyOf(a)}); if(dead.refused !== "auth" || dead.taken !== true) bad.push("the old phone's key still sits");
  return bad;
}
test("(3) THE CLAIM: a join asked again with its token gets the same seat, key and line and writes nothing; a takeover too; other tokens take the other chair", () => assert.deepEqual(claim(SERVER), []));
test("SABOTAGE (3): a server that ignores the token", () => seen(claim, [["const prior = tok === undefined ? undefined : [0, 1].find(s => claims[s] != null && keyEq(claims[s], tok));", "const prior = undefined;"]], /retry|another player used|takeover asked/, "the token ignored"));

/* ---- (4) ---- */
async function race(server, wrap){
  const bad = [], inner = F.memStore(), slow = world(server, {store: inner, deps: {store: F.lagged(wrap ? wrap(inner) : inner)}}), [A, B] = [slow.player("P-alpha", "Alpha One"), slow.player("P-bravo", "Bravo Two")];
  const id = (await slow.ask({op: "create", identity: {token: A.tok}, ranked: true, lean: true})).table, sit = P => slow.ask({op: "join", table: id, identity: {token: P.tok}}), v0 = inner.version(id);
  const both = await Promise.all([sit(A), sit(B)]), won = both.filter(r => r.ok), lost = both.filter(r => r.refused === "conflict");
  if(won.length !== 1 || lost.length !== 1 || lost[0].retry !== true) bad.push("two at once: " + S(both.map(r => r.refused || "ok"))); if(inner.version(id) !== v0 + 1) bad.push("the row moved " + (inner.version(id) - v0) + " versions");
  const next = await sit(both[0].ok ? B : A); if(!next.ok || (won[0] && next.seat === won[0].seat)) bad.push("the loser's retry did not get the other chair");
  return bad;
}
async function openRace(server){
  const bad = []; for(const n of [2, 8]){
    const inner = F.memStore(), lag = F.lagged(inner), w = world(server, {store: inner, deps: {store: lag}}), P = w.player("P-racer", "Racer One"), Q = w.player("P-bystander", "By Stander"), mk = x => w.ask({op: "create", identity: {token: x.tok}, ranked: true, lean: true});
    for(let i = 0; i < 4; i++) if(!(await mk(P)).ok) return ["a setup table was refused"];
    const rs = await Promise.all([...Array.from({length: n}, () => mk(P)), mk(Q)]), other = rs.pop(), ok = rs.filter(r => r.ok).length, capped = rs.filter(r => r.refused === "table-cap").length;
    if(ok !== 1 || capped !== n - 1 || inner.openOf("P-racer").length !== 5) bad.push(n + " tables opened at once at four open: " + ok + " opened, " + capped + " refused"); if(!other.ok) bad.push("a bystander's table was refused: " + other.refused); }
  return bad;
}
test("(4) THE RACE: two requests on one version, exactly one applies and the other is told to ask again", async () => assert.deepEqual(await race(SERVER), []));
test("(4) at four open, two (and eight) tables opened at once make exactly one more; a bystander's is untouched", async () => assert.deepEqual(await openRace(SERVER), []));
test("(4) a store that cannot count opens no table", () => { const store = F.memStore(); delete store.createCapped; const w = world(SERVER, {store}), [A] = two(w); assert.equal(w.ranked(A).refused, "unavailable"); assert.equal(store.rows.size, 0); });
test("SABOTAGE (4)", async () => {
  const blind = s => ({...s, get: id => s.get(id), put: (id, row) => s.put(id, row, s.version(id))}); assert.ok((await race(SERVER, blind)).length >= 1, "a store that ignores the version must be seen");
  await seen(openRace, [["then(deps.store.createCapped(id, newRow(id, who.player, deps), who.player, OPEN_CAP), p => {", "then(deps.store.openOf(who.player).length >= OPEN_CAP ? {capped: true, open: []} : deps.store.put(id, newRow(id, who.player, deps), 0), p => {"]], /opened at once/, "count, then insert");
});

/* ---- (5) ---- */
test("(5) BARE ANSWERS: what is not a request is refused, a failure inside is one word, a taken code is not opened twice", async () => {
  const w = world(SERVER), [A] = two(w); for(const q of [null, 7, {}, {op: "nope"}, {op: "join"}, {op: "join", table: "a b"}, {op: "submit", table: "x".repeat(40)}, {op: "constructor", table: "T1"}]) assert.equal((await w.ask(q)).refused, "bad-request", S(q));
  assert.equal(w.sit("NOPE", A).refused, "no-table"); const mine = w.ranked(A, {table: "T1"}); assert.equal(mine.ok, true); assert.deepEqual(w.ranked(A, {table: "T1"}), {ok: false, refused: "exists", retry: false});
  assert.match(w.ranked(A).table, /^[A-HJ-NP-Z2-9]{6}$/, "a generated table code");
  const logs = [], boom = {...w.deps, log: e => logs.push(e), store: {get(){ throw new Error("hidden card 123456"); }, put(){}}}; assert.deepEqual(json(await SERVER.handle({op: "join", table: "T1", identity: {token: A.tok}}, boom)), {ok: false, refused: "internal"}); assert.equal(logs.length, 1);
  assert.throws(() => SERVER.handleNow({op: "join", table: "T1", identity: {token: A.tok}}, {...w.deps, store: F.lagged(w.store)}), /synchronous/);
});

/* ---- (6) ---- */
const CODE = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
test("LEDGER: the server's core names no provider, no URL, no SQL, and does no rating arithmetic", () => {
  assert.ok(!/supabase|auth\/v1|fetch\(|https?:\/\//i.test(CODE), "provider-free"); assert.ok(/deps\.identify/.test(CODE) && /deps\.record/.test(CODE) && /deps\.rating/.test(CODE));
  assert.ok(!/Math\.pow|\*\* ?\(|1200|expected score|\belo\b/i.test(CODE) && !/\bK ?[=*]/.test(CODE), "no Elo"); assert.ok(!/select |insert into|rpc\/|result_record|rating_get/i.test(CODE), "no SQL");
  const sql = fs.readFileSync(path.join(ROOT, "server", "supabase", "006_ratings.sql"), "utf8"); assert.equal((sql.match(/select 1200/g) || []).length, 1, "the starting rating is stated once"); assert.equal((sql.match(/select 32/g) || []).length, 1, "K is stated once");
});
test("LEDGER: server/referee.js is no page script and declares no engine export again", () => {
  assert.ok(!fs.readFileSync(path.join(ROOT, "play.html"), "utf8").includes("server/"), "play.html must not load the server");
  const exp = new Set(); for(const f of fs.readdirSync(path.join(ROOT, "engine")).filter(x => x.endsWith(".js"))){ let m; try { m = require(path.join(ROOT, "engine", f)); } catch(_){ continue; } for(const k of Object.keys(m || {})) exp.add(k); }
  assert.ok(exp.size > 100, "the census found the engine's exports: " + exp.size);
  const decl = [...SRC.matchAll(/^(?:async )?(?:function|const|let|var)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]); assert.ok(decl.includes("handle") && decl.includes("joinAs"), "the census read the source"); assert.deepEqual(decl.filter(n => exp.has(n)), []);
});
function elo(rat){
  const bad = []; VEC.vectors.forEach((v, i) => { const a = "vec-a" + i, b = "vec-b" + i; rat.set(a, v.a).set(b, v.b);
    const r = rat.record({game: "vec-" + i, table: "VECTOR", players: [a, b], names: [null, null], heroes: ["k", "d"], winner: v.outcome === "a" ? 0 : v.outcome === "b" ? 1 : null, how: v.outcome === "draw" ? "stalemate" : "life", turns: 5, build: null, started: 0, ended: 0});
    if(r.ratings[0].to !== v.after[0] || r.ratings[1].to !== v.after[1]) bad.push("vector " + i + " " + S(v)); });
  return bad;
}
test("THE ELO TABLE: the fake ratings backend is the shared vectors' (the SQL is held to the same ones by tools/sql-pglite.js)", () => {
  assert.equal(VEC.start, 1200); assert.equal(VEC.k, 32); assert.deepEqual(elo(F.withRatings()), []); assert.ok(elo(F.withRatings({k: 16})).length >= 1, "(control) a wrong K is seen");
  assert.ok(VEC.vectors.length >= 10 && VEC.vectors.some(v => v.outcome === "draw") && VEC.vectors.some(v => v.a !== v.b));
});
