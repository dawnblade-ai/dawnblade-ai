/* test/servertable.test.js — THE PHONE AT THE SERVER: engine/servertable.js from the phone's side, over the real server/referee.js and the faked wire
   (test/helpers/servertransport.js). What is said at a table once seated: test/leanparley.test.js, test/leanphone.test.js.
     (a) THE SIGN-IN    `supabaseIdentity` over a fake auth service: one anonymous user, kept; fresh costs no request; old is traded; a refused refresh is a new
                        user; an outage never is; callers share one request
     (b) A SEAT         the sign-in rides the join, both names and both ratings come back, the key is kept beside the game, the token is handed to nobody
     (c) THE REFUSALS   each in the phone's own words; a refused sign-in stays refused
     (d) THE WAY BACK   the same player on a second phone takes the seat; the first is told `taken`, and its kept key is let go
     (e) THE NAME CALLS `whoAmI`, `setName`: stored, read back with the rating, and why not
     (f) THE WIRE       a lost answer asked again is the same seat; a missing function is final; the switch, the door, the CDN address, the friends' second pipe */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), F = require("./helpers/serverfakes.js");
const {makeWorld, memKeep, FAST} = require("./helpers/servertransport.js"), {siteJs} = require("./helpers/extract.js"), ST = require("../engine/servertable.js");
const ROOT = path.join(__dirname, ".."), SRC = fs.readFileSync(path.join(ROOT, "engine", "servertable.js"), "utf8"), S = JSON.stringify;
function stCopy(edits){
  let src = SRC; for(const [a, b] of edits || []){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}}; new Function("module", "exports", "require", "self", src)(m, m.exports, p => require(path.join(ROOT, "engine", p)), undefined); return m.exports;
}
const guard = (p, ms) => { let t; return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error("hung")), ms || 8000); })]).finally(() => clearTimeout(t)); };
const whyOf = p => p.then(() => null, e => e.why + (e.reason ? ":" + e.reason : ""));
const seen = async (probe, edits, re) => { let bad; try { bad = await guard(probe(stCopy(edits))); } catch(e){ if(/anchor is not unique/.test(e.message)) throw e; bad = ["threw: " + (e.why || e.message)]; } assert.ok(bad.some(x => re.test(x)), "the sabotage must be seen: " + edits[0][0].slice(0, 50) + " -> " + S(bad).slice(0, 300)); };

/* a world whose server knows players, names and ratings; `open` puts a ranked table in it (the server's own `create`: the page's goes through the finder or a tournament) */
function idWorld(key, o){
  const world = makeWorld({seedKey: key}), idp = F.memIdentity(), rat = F.withRatings(); world.deps.identify = t => idp.identify(t); world.deps.rename = (p, n, f) => idp.rename(p, n, f); if(!(o && o.noRank)) Object.assign(world.deps, rat.deps());
  const player = (id, name) => { const tok = idp.issue(id); if(name) idp.rename(id, name, world.server.nameFold(name)); return {id, tok, identity: {token: async () => tok}}; };
  const open = async P => { const r = await world.transport("host").post({op: "create", ranked: true, lean: true, identity: {token: P.tok}}); assert.ok(r.ok, "fixture: a table: " + r.refused); return r.table; };
  const opts = (name, code, P, extra) => ({transport: world.transport(name), code, sleep: FAST.sleep, tune: {...FAST.tune}, rand: () => 0.5, keep: memKeep(), ...(P ? {identity: P.identity} : {}), ...(extra || {})});
  return {world, idp, rat, player, open, opts};
}

/* ---- (a) ---- */
/* a stand-in for the project's auth service: counts every request, hands out numbered sessions */
function fakeAuth(){
  const A = {reqs: [], users: 0, mode: "ok", live: new Set()};
  A.fetch = async (url, init) => {
    const body = JSON.parse(init.body), kind = /grant_type=refresh_token/.test(url) ? "refresh" : /\/auth\/v1\/signup$/.test(url) ? "signup" : "?";
    A.reqs.push({kind, url, apikey: init.headers.apikey, body});
    await new Promise(r => setImmediate(r));
    /* the outage hits the REFRESH route only: a sign-up would still work, so a sign-in that reads the outage as a refusal makes a new player */
    if(A.mode === "down" && kind === "refresh") throw new Error("fetch failed");
    if(A.mode === "500" && kind === "refresh") return {ok: false, status: 503, json: async () => ({})};
    const mint = () => { const n = ++A.users, r = "refresh-" + n; A.live.add(r); return {ok: true, status: 200, json: async () => ({access_token: "access-" + n, refresh_token: r, expires_in: 3600, user: {is_anonymous: true}})}; };
    if(kind === "signup") return mint();
    if(kind === "refresh"){ if(!A.live.has(body.refresh_token)) return {ok: false, status: 400, json: async () => ({error_code: "refresh_token_not_found"})}; A.live.delete(body.refresh_token); return mint(); }
    return {ok: false, status: 404, json: async () => ({})};
  };
  return A;
}
async function signInFailures(M){
  const bad = [], A = fakeAuth(), keep = memKeep(); let clock = 1e12;
  const cfg = {url: "https://project.example/", key: "pub-key", fetch: A.fetch};
  const id = M.supabaseIdentity(cfg, keep, {now: () => clock});
  if(id.known()) bad.push("a phone that never signed in says it has");
  const [t1, t1b] = await Promise.all([id.token(), id.token()]);
  if(t1 !== "access-1" || t1b !== "access-1") bad.push("the first ask did not answer one session to both callers: " + t1 + "," + t1b);
  if(A.reqs.length !== 1 || A.reqs[0].kind !== "signup" || A.reqs[0].apikey !== "pub-key" || A.reqs[0].url !== "https://project.example/auth/v1/signup") bad.push("the first ask was not ONE anonymous sign-up with the publishable key: " + JSON.stringify(A.reqs.map(r => r.kind)));
  if(!id.known() || keep.get("who.id", null).r !== "refresh-1") bad.push("the session was not kept on the phone");
  clock += 50 * 60 * 1000;                                   /* 10 minutes left: still good */
  if(await id.token() !== "access-1" || A.reqs.length !== 1) bad.push("a session with time left cost a request");
  clock += 9 * 60 * 1000;                                    /* 1 minute left: trade it */
  if(await id.token() !== "access-2" || A.reqs.length !== 2 || A.reqs[1].kind !== "refresh" || A.reqs[1].body.refresh_token !== "refresh-1") bad.push("an old session was not traded with its refresh token");
  if(A.users !== 2 || keep.get("who.id", null).r !== "refresh-2") bad.push("the traded session was not kept");
  /* the service is down, then answers 5xx: NOT a verdict — null now, the session untouched, no new user */
  clock += 61 * 60 * 1000;
  for(const mode of ["down", "500"]){
    A.mode = mode; const before = A.users;
    if(await id.token() !== null) bad.push("with the auth service " + mode + " a token was answered");
    if(A.users !== before || keep.get("who.id", null).r !== "refresh-2") bad.push("with the auth service " + mode + " the kept session was replaced (the player would be lost)");
  }
  A.mode = "ok";
  if(await id.token() !== "access-3" || A.reqs[A.reqs.length - 1].kind !== "refresh") bad.push("the kept session did not work once the service was back");
  /* the refresh is REFUSED (the session is gone on the server): a new anonymous user, the only way back before a recovery code */
  clock += 61 * 60 * 1000; A.live.clear(); const n0 = A.reqs.length;
  if(await id.token() !== "access-4") bad.push("a refused refresh did not end in a new sign-in");
  if(A.reqs.slice(n0).map(r => r.kind).join() !== "refresh,signup") bad.push("a refused refresh was not followed by exactly one sign-up: " + A.reqs.slice(n0).map(r => r.kind).join());
  /* nothing configured: no request, null */
  const none = M.supabaseIdentity({url: "", key: "k", fetch: A.fetch}, memKeep()); const n1 = A.reqs.length;
  if(await none.token() !== null || A.reqs.length !== n1) bad.push("a phone with no project address asked something");
  /* the door: shut, or sign-in switched off, there is no identity at all; a drive's own one wins */
  if(M.defaultIdentity({on: false, url: "u", key: "k"}, keep, {}) !== null || M.defaultIdentity({on: true, signIn: false, url: "u", key: "k"}, keep, {}) !== null) bad.push("a shut door still signs in");
  const mine = {token: async () => "x"};
  if(M.defaultIdentity({on: false}, keep, {__dawnServerIdentity: mine}) !== mine) bad.push("a drive's own sign-in was not used");
  if(typeof M.defaultIdentity({on: true, url: "u", key: "k"}, keep, {}).token !== "function") bad.push("an open door has no sign-in");
  return bad;
}
test("(a) THE SIGN-IN — one anonymous user, kept; fresh costs nothing; old is traded; a refused refresh is a new user; an outage is never a refusal", async () => {
  assert.deepEqual(await guard(signInFailures(ST)), []);
});
test("SABOTAGE (a): a sign-in that reads an outage as a refusal, never reuses a session, or shares no flight is seen", async () => {
  const sabs = [
    [["if(!resp || (resp.status !== 400 && resp.status !== 401 && resp.status !== 403)) return null;", ""]],
    [["if(rec && typeof rec.a === \"string\" && rec.a && Number(rec.exp) - 120000 > now()) return rec.a;", ""]],
    [["token(){ if(!flight){", "token(){ if(true){"]],
    [["let resp; try { resp = await ask(\"/auth/v1/token?grant_type=refresh_token\", {refresh_token: rec.r}); } catch(_){ return null; }", "let resp; try { resp = await ask(\"/auth/v1/token?grant_type=refresh_token\", {refresh_token: rec.r}); } catch(_){ resp = null; }\n      if(!resp) resp = {ok: false, status: 400};"]]];
  for(const s of sabs) assert.ok((await guard(signInFailures(stCopy(s)))).length >= 1, "the sabotage must be seen: " + s[0][0].slice(0, 50));
});


/* ---- (b) ---- */
async function seated(M){
  const bad = [], w = idWorld("seat"), P = w.player("P-zero-id", "Dawn Smith"), Q = w.player("P-one-id", "Rival One"), code = await w.open(P); w.rat.set(P.id, 1300); const keep = memKeep(), told = [];
  const a = await M.sitAt(w.opts("A", code.toLowerCase(), P, {keep, onRank: r => told.push(r)})), row = () => w.world.row(code);
  if(a.seat !== 0 || a.code !== code || S(a.names()) !== S(["Dawn Smith", null]) || S(a.rank()) !== S({ranked: true, ratings: [1300, null], result: null, disputed: false})) bad.push("the first to sit reads " + S([a.seat, a.code, a.names(), a.rank()]));
  if(S(keep.get("srv." + code, null)) !== S({seat: 0, key: row().hub.keys[0]})) bad.push("the seat was not kept beside the game");
  const b = await M.sitAt(w.opts("B", code, Q)); if(b.seat !== 1 || S(b.names()) !== S(["Dawn Smith", "Rival One"]) || S(b.rank().ratings) !== "[1300,1200]") bad.push("the second to sit reads " + S([b.seat, b.names(), b.rank()]));
  if(!a.line() || a.line() !== b.line()) bad.push("the two phones were not handed one line"); if(!told.length) bad.push("onRank told nobody");
  if(S(row().owners) !== S([P.id, Q.id])) bad.push("the seats are not their players'"); const again = await M.reclaim(w.opts("A", code, null, {keep})); if(again.seat !== 0 || S(again.names()) !== S(["Dawn Smith", "Rival One"]) || again.line() !== a.line()) bad.push("the way back with the kept key: " + S([again.seat, again.names()]));
  const joins = w.world.outbound.map(x => JSON.parse(x.text)).filter(e => e.op === "join"); if(joins.length !== 3 || !joins.slice(0, 2).every(j => S(Object.keys(j.identity)) === '["token"]' && typeof j.claim === "string") || "identity" in joins[2] || "claim" in joins[2]) bad.push("the joins are not {identity:{token}, claim}, then the key alone");
  const up = S([a.names(), a.rank(), a.lean(), b.names(), b.rank(), b.lean(), told, w.world.inbound.filter(e => e.name === "B").map(e => e.text), [...keep.m]]); for(const x of [P.tok, Q.tok, P.id, Q.id]) if(up.includes(x)) bad.push("a private string was handed up: " + x);
  const bText = S(w.world.inbound.filter(e => e.name === "B")); for(const x of [row().hub.keys[0], row().claims[0]]) if(bText.includes(x)) bad.push("the first seat's key or token reached the second phone");
  return bad;
}
test("(b) A SEAT: the sign-in rides the join, both names, both ratings and one line come back, the key is kept, the token is handed to nobody", async () => assert.deepEqual(await guard(seated(ST)), []));
test("SABOTAGE (b)", async () => {
  await seen(seated, [["claim: o.claim || SHA.nonce(), ...(typeof token === \"string\" && token ? {identity: {token}} : {})", "claim: o.claim || SHA.nonce()"]], /threw|ranked-signin/);
  await seen(seated, [["if(Array.isArray(v.names) && v.names.length === 2)", "if(false)"]], /first to sit/); await seen(seated, [["if(Array.isArray(v.ratings) && v.ratings.length === 2)", "if(false)"]], /first to sit/);
  await seen(seated, [["  kset({seat: res.seat, key});\n", ""]], /not kept|threw/);
});

/* ---- (c) ---- */
async function refusals(M){
  const bad = [], w = idWorld("why"), P = w.player("P-named", "Dawn Smith"), N = w.player("P-nameless"), Q = w.player("P-other", "Rival One"), Z = w.player("P-third", "Third One"), code = await w.open(P);
  const is = async (what, p, want) => { const got = await whyOf(p); if(got !== want) bad.push(what + ": " + got + ", not " + want); }, tok = t => ({identity: {token: t}});
  await is("no sign-in", M.sitAt(w.opts("X", code)), "ranked-signin"); await is("a sign-in with no token", M.sitAt(w.opts("X", code, null, tok(async () => null))), "ranked-signin"); await is("a sign-in that throws", M.sitAt(w.opts("X", code, null, tok(async () => { throw new Error("no storage"); }))), "ranked-signin");
  await is("no name", M.sitAt(w.opts("X", code, N)), "ranked-name"); await is("a refused sign-in", M.sitAt(w.opts("X", code, null, tok(async () => "jwt.forged"))), "identity"); await is("no such table", M.sitAt(w.opts("X", "ZZZZZZ", P)), "no-table"); await is("half a code", M.sitAt(w.opts("X", "AB", P)), "code");
  await is("no transport", M.sitAt({code}), "unavailable"); await is("a way back with nothing kept", M.reclaim(w.opts("X", code)), "auth"); if(w.world.row(code).hub.keys.some(Boolean)) bad.push("a refusal dealt a seat");
  await M.sitAt(w.opts("A", code, P)); await M.sitAt(w.opts("B", code, Q)); await is("a third", M.sitAt(w.opts("C", code, Z)), "full");
  return bad;
}
test("(c) THE REFUSALS: each in the phone's own word, and none of them deals a seat", async () => assert.deepEqual(await guard(refusals(ST)), []));
test("SABOTAGE (c)", async () => { await seen(refusals, [["\"ranked-signin\": \"ranked-signin\", ", ""]], /no sign-in/); await seen(refusals, [["\"ranked-name\": \"ranked-name\", ", ""]], /no name/);
  await seen(refusals, [["try { token = await o.identity.token(); } catch(_){ token = null; } }\n  /* THE CLAIM", "token = await o.identity.token(); }\n  /* THE CLAIM"]], /throws/); });

/* ---- (d) ---- */
async function taken(M){
  const bad = [], w = idWorld("taken"), P = w.player("P-zero-id", "Dawn Smith"), Q = w.player("P-one-id", "Rival One"), code = await w.open(P), old = memKeep(), a = await M.sitAt(w.opts("A", code, P, {keep: old})); await M.sitAt(w.opts("B", code, Q)); const k = w.world.row(code).hub.keys.slice();
  const a2 = await M.sitAt(w.opts("A2", code, P)), now = w.world.row(code).hub.keys; if(a2.seat !== a.seat || now[0] === k[0] || now[1] !== k[1]) bad.push("the second phone did not take its own player's seat, and that alone");
  const r = await a.sit("x".repeat(87)); if(r.refused !== "auth" || r.taken !== true) bad.push("the first phone's next word was answered " + S(r));
  const why = await whyOf(M.reclaim(w.opts("A", code, null, {keep: old}))); if(why !== "taken") bad.push("the way back with the old key: " + why); if(old.get("srv." + code, null) !== null) bad.push("the old key was kept"); return bad;
}
test("(d) THE WAY BACK: the same player on a second phone takes the seat; the first is told so and lets its key go", async () => assert.deepEqual(await guard(taken(ST)), []));
test("SABOTAGE (d)", async () => { await seen(taken, [["if(res.refused === \"auth\" && res.taken === true) throw fail(\"taken\", \"refused: auth (taken)\");", ""]], /old key: auth/); await seen(taken, [["if(back && (res.refused === \"auth\" || res.refused === \"no-table\")) kset(null);", ""]], /old key was kept/); });

/* ---- (e) ---- */
async function nameFailures(M){
  const bad = [], {world, player, idp, rat} = idWorld("who-e"), fresh = {rating: 1200, games: 0, wins: 0, losses: 0, draws: 0};
  const P = player("P-zero-id"), Q = player("P-one-id");
  const o = who => ({transport: world.transport("N"), identity: who.identity});
  const eq = (got, want, what) => { if(JSON.stringify(got) !== JSON.stringify(want)) bad.push(what + ": " + JSON.stringify(got)); };
  eq(await M.whoAmI(o(P)), {name: null, ...fresh}, "a new player");
  eq(await M.setName(o(P), "Dawn Smith"), {name: "Dawn Smith", ...fresh}, "a free name"); rat.set("P-zero-id", 1250);
  eq(await M.whoAmI(o(P)), {name: "Dawn Smith", ...fresh, rating: 1250}, "the name reads back");
  eq(await whyOf(M.setName(o(Q), "dawn sm1th")), "name-taken", "a look-alike of a held name");
  for(const [name, reason] of [["ab", "short"], ["Seventeen Letters X", "long"], ["Ana!", "chars"], ["Judge", "reserved"], [" Ana", "space"]])
    eq(await whyOf(M.setName(o(Q), name)), "name:" + reason, "the reason for " + JSON.stringify(name));
  eq(await whyOf(M.setName({transport: world.transport("N"), identity: {token: async () => "jwt.forged"}}, "Free Name")), "identity", "a refused sign-in");
  eq(await whyOf(M.setName({transport: world.transport("N"), identity: {token: async () => null}}, "Free Name")), "unavailable", "no sign-in");
  eq(await whyOf(M.setName({transport: world.transport("N")}, "Free Name")), "unavailable", "no identity at all");
  world.fault.dead(true);
  eq(await whyOf(M.setName(o(Q), "Free Name")), "unavailable", "a dead server");
  world.fault.dead(false);
  if(idp.names.size !== 1) bad.push("a refused name was stored");
  const sent = world.outbound.map(x => JSON.parse(x.text)).filter(e => e.op === "me");
  if(!sent.length || !sent.every(e => e.identity && typeof e.identity.token === "string" && !("table" in e))) bad.push("op me was not sent as {op, identity, name?}");
  const w2 = idWorld("who-e2", {noRank: true}), Z = w2.player("P-z", "Rival One"); eq(await M.whoAmI({transport: w2.world.transport("N"), identity: Z.identity}), {name: "Rival One"}, "a server that reads no ratings");
  return bad;
}
test("(e) THE NAME CALLS — whoAmI/setName: stored, read back, a taken look-alike, the validator's reason, a refused or missing sign-in, a dead server", async () => {
  assert.deepEqual(await guard(nameFailures(ST), 8000), []);
});
test("SABOTAGE (e): name calls that swallow 'taken', lose the reason, or send no name are seen", async () => {
  const sabs = [
    [["if(r.refused === \"name-taken\") throw fail(\"name-taken\");", "if(r.refused === \"name-taken\") return {name};"]],
    [["{reason: typeof r.reason === \"string\" ? r.reason : \"chars\"}", "{reason: \"chars\"}"]],
    [["...(name !== undefined ? {name} : {})});\n  if(r.ok) return {name:", "});\n  if(r.ok) return {name:"]]];
  for(const s of sabs) assert.ok((await guard(nameFailures(stCopy(s)), 8000)).length >= 1, "the sabotage must be seen: " + s[0][0].slice(0, 50));
});

/* ---- (f) ---- */
async function lost(M){
  const bad = [], w = idWorld("lj"), P = w.player("P-zero-id", "Dawn Smith"), Q = w.player("P-one-id", "Rival One"), code = await w.open(P); w.world.fault.loseUnkeyedJoins(1);      /* the first join is dealt a seat, its answer is lost */
  const at = w.world.store.version(code), a = await M.sitAt(w.opts("A", code, P)), after = w.world.store.version(code), b = await M.sitAt(w.opts("B", code, Q)), asks = w.world.outbound.filter(x => x.name === "A").map(x => JSON.parse(x.text));
  if(a.seat !== 0 || b.seat !== 1) bad.push("the seats are " + a.seat + " and " + b.seat); if(after !== at + 1) bad.push("asking again wrote again"); if(asks.length !== 2 || asks[0].claim !== asks[1].claim || asks[0].claim.length < 32) bad.push("it was not asked twice with one token");
  w.world.fault.conflicts(2); const P3 = w.player("P-c", "Third One"), c2 = await w.open(P3), c = await M.sitAt(w.opts("C", c2, P3)); if(c.seat !== 0) bad.push("a lost race was not asked again"); return bad;
}
test("(f) A LOST ANSWER to a join is asked again with the same token: the same seat, nothing written twice; a lost race too", async () => assert.deepEqual(await guard(lost(ST)), []));
test("SABOTAGE (f): a token per attempt makes the retry a second phone", () => seen(lost, [["try { res = await call(T, req); }", "try { if(!back) req.claim = SHA.nonce(); res = await call(T, req); }"]], /wrote again|one token/));
test("a 404 from the function is final (not retried); a network error is retried a couple of times, then unavailable", async () => {
  let posts = 0;
  const mk = status => ({post: async () => { posts++; throw Object.assign(new Error("x"), {status}); }, subscribe: () => () => {}});
  posts = 0; assert.equal(await guard(whyOf(ST.sitAt({transport: mk(404), code: "ABCDEF", sleep: FAST.sleep}))), "unavailable"); assert.equal(posts, 1, "a missing function is not asked again");
  posts = 0; assert.equal(await guard(whyOf(ST.sitAt({transport: mk(undefined), code: "ABCDEF", sleep: FAST.sleep}))), "unavailable"); assert.equal(posts, 3, "a failing network is asked three times, then given up on");
});
test("THE SWITCH in data/site.js: one config value, and no secret in it", () => {
  const site = siteJs();
  const m = site.match(/window\.SERVER_TABLE = (\{[^}]*\});/);
  assert.ok(m, "window.SERVER_TABLE is declared in the data script");
  const cfg = new Function("return " + m[1])();
  assert.equal(typeof cfg.on, "boolean"); assert.equal(cfg.fn, "table");
  assert.match(cfg.url, /^https:\/\/[a-z0-9]+\.supabase\.co$/); assert.match(cfg.key, /^sb_publishable_/);
  assert.ok(!/service_role|sb_secret_|eyJ[A-Za-z0-9_-]{20,}/.test(site), "no secret in the config");
  assert.ok(!/SERVER_CFG/.test(site), "the old unguarded config name is gone");
});
test("THE DOOR: the shipped switch is open; ?server=0 hides the server table on one phone (remembered); ?server=1 brings it back", () => {
  assert.equal(new Function("return " + siteJs().match(/window\.SERVER_TABLE = (\{[^}]*\});/)[1])().on, true, "open for everyone (user, 2026-11-14: \"Go ahead and open it up\")");
  const mk = () => { const m = new Map(); return {get: (k, f) => m.has(k) ? JSON.parse(m.get(k)) : f, set: (k, v) => m.set(k, JSON.stringify(v)), m}; };
  const keep = mk();
  assert.equal(ST.doorChoice(keep, ""), null, "no query, nothing stored: no choice, the shipped switch decides");
  assert.equal(ST.doorChoice(keep, "?server=yes"), null, "only 0 and 1 are choices");
  assert.equal(ST.doorOpen(null, true), true, "no choice + switch on: offered");
  assert.equal(ST.doorOpen(null, false), false, "no choice + switch off: not offered");
  assert.equal(ST.doorChoice(keep, "?x=1&server=0"), false, "?server=0 is the kill switch");
  assert.equal(ST.doorOpen(false, true), false, "and it beats the open switch (sabotage: drop the false branch -> offered)");
  assert.equal(ST.doorChoice(keep, ""), false, "a relaunch without the query stays hidden (remembered)");
  assert.equal(ST.doorChoice(keep, "?server=1"), true, "?server=1 brings it back");
  assert.equal(ST.doorOpen(true, false), true, "and offers it even while the shipped switch is off");
  assert.equal(ST.doorChoice(keep, ""), true, "remembered");
  const broken = {get(){ throw new Error("blocked"); }, set(){ throw new Error("blocked"); }};
  assert.equal(ST.doorChoice(broken, ""), null, "blocked storage: no choice, no throw");
  assert.equal(ST.doorChoice(broken, "?server=0"), false, "blocked storage: this load still honours the kill switch");
  assert.equal(ST.doorChoice(broken, "?server=1"), true, "blocked storage: this load is still opted in");
});
test("the server switch: off, the page's transport makes no request and loads no library", async () => {
  const w = {}, sit = t => guard(whyOf(ST.sitAt({transport: t, code: "ABCDEF", sleep: FAST.sleep})));
  assert.equal(await sit(ST.defaultTransport({on: false, url: "https://example.invalid", key: "k"}, w)), "unavailable"); assert.equal(await guard(whyOf(ST.defaultTransport(undefined, w).post({}))), "unavailable", "no config is off, too");
  assert.equal(await sit(ST.defaultTransport({on: true, url: "https://example.invalid", key: "k", fetch: async () => ({ok: false, status: 404})}, w)), "unavailable");
  const fake = {post: async () => ({ok: false}), subscribe: () => () => {}}; assert.equal(ST.defaultTransport({on: false}, {__dawnServerTransport: fake}), fake, "a drive's installed transport still wins");
});
test("the page loads the module, and no fake with it", () => {
  const src = ["play.html", "ui/lazy.js"].map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n"), tags = src.match(/<script src="[^"]+"[^>]*><\/script>/g) || []; assert.match(src, /<script src="min\/engine\/servertable\.js"( defer)?><\/script>/);
  assert.ok(tags.length > 40, "fixture: the page's tags"); for(const tag of tags) assert.ok(!/servertransport|serverfakes|referee|hub\.js/.test(tag), "a test fake, or the server, is a script tag: " + tag); assert.ok(!/memStore|memBus|referee\.js/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, "")), "the module names no fake");
});
test("loading the module costs no request; the real transport answers unavailable when its function is missing", async () => {
  const calls = [], sit = t => guard(whyOf(ST.sitAt({transport: t, code: "ABCDEF", sleep: FAST.sleep}))), tr = ST.supabaseTransport({url: "https://example.invalid", key: "k", fetch: async (u, i) => { calls.push({u, i}); return {ok: false, status: 404, json: async () => ({message: "not found"})}; }}); assert.equal(calls.length, 0, "building the transport made no request");
  assert.equal(await sit(tr), "unavailable"); assert.equal(calls.length, 1); assert.equal(calls[0].u, "https://example.invalid/functions/v1/table"); assert.equal(calls[0].i.headers.apikey, "k"); assert.ok(!("authorization" in calls[0].i.headers));
  /* a 200 that is not the server (a login page, say) reads the same */
  assert.equal(await sit(ST.supabaseTransport({url: "https://example.invalid", key: "k", fetch: async () => ({ok: true, status: 200, json: async () => ({hello: 1})})})), "unavailable"); assert.match(ST.SUPABASE_JS, /@supabase\/supabase-js@\d+\.\d+\.\d+\/dist\/umd\/supabase\.js$/, "one exact version");
});
test("PERF: the library is loaded from the pinned CDN address, never from the project URL (v6.26 asked the project for its script, so no browser ever got Realtime)", async () => {
  const srcs = [];
  const doc = {createElement: () => ({}), head: {appendChild: el => { srcs.push(el.src); }}};
  const w = global.window; delete global.window;
  try {
    const p = ST.loadSupabase({document: doc, url: "https://fokcpzplomjsraquaaid.supabase.co", key: "k"});
    p.catch(() => {});
    assert.equal(srcs.length, 1);
    assert.equal(srcs[0], ST.SUPABASE_JS, "the script address is the pinned CDN file, not config.url");
    assert.ok(srcs[0].indexOf("fokcpzplomjsraquaaid") < 0);
  } finally { if(w) global.window = w; }
  /* the page's own call path: supabaseTransport hands its whole config (url = the project) to loadSupabase */
  assert.ok(/loadSupabase\(config\)/.test(SRC), "the transport still passes its config (so the drill above is the guard)");
  /* sabotage: the old line must fail the drill's own assertion */
  const bad = stCopy([["el.src = o.libUrl || SUPABASE_JS;", "el.src = o.url || SUPABASE_JS;"]]);
  const srcs2 = [], doc2 = {createElement: () => ({}), head: {appendChild: el => { srcs2.push(el.src); }}};
  bad.loadSupabase({document: doc2, url: "https://p.example", key: "k"}).catch(() => {});
  assert.equal(srcs2[0], "https://p.example", "sabotage applied: the old code takes the project URL");
});

test("a friends' second pipe: its own socket on the public broadcast channel, silent while the channel is down, and all of it let go", async () => {
  const seen = [], states = [], got = []; let cb = null, hear = null;
  const lib = {createClient: (u, k, o) => { seen.push(["client", u, k, o.auth.persistSession]); return {channel: (t, c) => { seen.push(["channel", t, c.config]); const ch = {on: (a, f, fn) => { seen.push([a, f.event]); hear = fn; return ch; }, subscribe: fn => { cb = fn; return ch; }, send: m => { seen.push(["send", m]); return Promise.reject(new Error("x")); }}; return ch; },
    removeAllChannels: () => { seen.push(["left"]); return Promise.resolve(); }, realtime: {disconnect: () => seen.push(["cut"])}}; }};
  const c = ST.supabaseTransport({url: "https://p.example/", key: "k", lib}).channel("friend:x", m => got.push(m), s => states.push(s)); await new Promise(r => setImmediate(r));
  assert.deepEqual(seen, [["client", "https://p.example", "k", false], ["channel", "friend:x", {broadcast: {self: false}}], ["broadcast", "frame"]]);
  c.send({a: 1}); assert.equal(seen.length, 3, "nothing is said before it has joined"); cb("SUBSCRIBED"); c.send({a: 1}); assert.deepEqual(seen[3], ["send", {type: "broadcast", event: "frame", payload: {a: 1}}]);
  hear({payload: {b: 2}}); cb("CHANNEL_ERROR"); c.send({a: 2}); assert.equal(seen.length, 4); assert.deepEqual([states, got], [["joined", "lost"], [{b: 2}]]);
  c.close(); assert.deepEqual(seen.slice(4), [["left"], ["cut"]]); hear({payload: 1}); assert.equal(got.length, 1);
});

test("PERF: the page-shaped config, through supabaseTransport with NO `lib:` shortcut, asks for the script at the CDN constant, never the project address", async () => {
  /* exactly what the page builds: {...window.SERVER_TABLE, on: true}, read from data/site.js */
  const line = siteJs().match(/window\.SERVER_TABLE = (\{[^\n]*\});/);
  assert.ok(line, "the page's SERVER_TABLE line");
  const cfg = {...new Function("return " + line[1])(), on: true};
  assert.ok(/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url), "the page's config carries the PROJECT address as `url`");
  const asked = async M => {
    const srcs = [], saved = {w: global.window, d: global.document};
    global.window = {}; global.document = {createElement: () => ({}), head: {appendChild: el => { srcs.push(el.src); }}};
    try {
      const tr = M.defaultTransport(cfg);                         /* the page's own entry: no lib, no document, no url override */
      const un = tr.subscribe("table:ABCDEF:" + "0".repeat(64), () => {}, () => {});
      await new Promise(r => setImmediate(r)); un();
    } finally { if(saved.w === undefined) delete global.window; else global.window = saved.w; if(saved.d === undefined) delete global.document; else global.document = saved.d; }
    return srcs;
  };
  const good = await asked(stCopy([]));          /* a fresh copy: the loader keeps its promise per module */
  assert.deepEqual(good, [ST.SUPABASE_JS], "one script request, at the pinned CDN address");
  assert.ok(good[0].indexOf(cfg.url) < 0 && good[0] !== cfg.url + "/");
  const bad = await asked(stCopy([["el.src = o.libUrl || SUPABASE_JS;", "el.src = o.url || SUPABASE_JS;"]]));
  assert.equal(bad[0], cfg.url, "sabotage applied: the v6.26 line requests the project address and this drill sees it");
});
