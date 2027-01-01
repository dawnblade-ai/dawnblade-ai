/* test/leanphone.test.js — THE PHONE'S HALF, THE LADDER AND THE RECOVERY CODE, ASKED AT THE TABLE PEOPLE PLAY AT (docs/REFEREED.md, step 1; beside test/leanstays).
   engine/servertable.js `open({lean: true})` over the fake wire (test/helpers/servertransport.js) and the real referee; the game is test/helpers/leantable.js's:
     (1) SITTING DOWN     each refusal reaches the phone in its own word; an answer that is lost seats the same chair; the key goes to the caller's own keep; no token in anything handed up
     (2) WHO IS THERE     both phones read both names and ratings, and that it counts; the line between the two is the same on both and nobody else's
     (3) THE RESULT       reaches the phone whose record came last at once, and the other when it asks again; a lost version race is asked again; the numbers are the server's
     (4) ANOTHER PHONE    the same player sits down elsewhere: the old phone is told `taken` at its next word, and loses nothing for it
     (5) THE LADDER       that game is in the recent results with its true winner, heroes and ending, and lists nobody
     (6) A RECOVERY CODE  is not spent on a phone whose throwaway player holds a chair here, and nothing moves; a player who recovers sits in their own chair
   Each against a broken copy too. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const H = require("./helpers/leantable.js"), F = require("./helpers/serverfakes.js"), LP = require("./helpers/leanplay.js"), {makeWorld} = require("./helpers/servertransport.js"), {FAST} = require("./helpers/serverphone.js");
const {SERVER, loadServer, world, seated, game, winner} = H, ROOT = path.join(__dirname, ".."), S = JSON.stringify, REAL = require("../engine/servertable.js");
function phoneCopy(edits){ let src = fs.readFileSync(path.join(ROOT, "engine", "servertable.js"), "utf8"); for(const [a, b] of edits){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  const m = {exports: {}}; new Function("module", "exports", "require", "self", src)(m, m.exports, p => require(path.join(ROOT, "engine", p)), undefined); return m.exports; }
const probe = async f => { try { return await f(); } catch(e){ if(/anchor is not unique/.test(e && e.message)) throw e; return ["the probe threw: " + (e && e.message)]; } };

/* two players and the wire to the real server; `open(player, code)` is the page's own call */
function wire(o){
  o = o || {}; const ST = o.phone || REAL, g = game(), idp = F.memIdentity(), rat = F.withRatings(), w = makeWorld({server: o.server || SERVER, seedKey: "leanphone", build: g.recs[0].build, deal: spec => ({state: LP.deal(spec)})});
  Object.assign(w.deps, rat.deps(), {identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), recordSpot: 0});
  const pl = (id, name) => { const tok = idp.issue(id); if(name) idp.rename(id, name, SERVER.nameFold(name)); const kept = {}; return {id, tok, kept, keep: {get: (k, d) => k in kept ? kept[k] : d, set: (k, v) => { kept[k] = v; }}}; };
  const open = (p, code, x) => ST.open({mode: "join", code, lean: true, transport: w.transport(p.id), identity: {token: async () => p.tok}, keep: p.keep, sleep: FAST.sleep, tune: FAST.tune, rand: () => 0.5, ...(x || {})});
  const made = async p => (await w.transport("maker").post({op: "create", identity: {token: p.tok}, ranked: true, lean: true})).table;
  const commit = h => h.commit(g.s.deckCs[h.seat], h.seat === 0 ? g.s.seedC : undefined, g.s.pks[h.seat], g.s.heroes);
  return {w, g, idp, rat, pl, open, made, commit, A: pl("P-alpha", "Alpha One"), B: pl("P-bravo", "Bravo Two")};
}
const why = p => p.then(() => "sat down", e => e.why);

async function sitting(o){
  const bad = [], x = wire(o), code = await x.made(x.A), N = x.pl("P-nameless"), G = {...x.pl("P-g"), tok: "jwt.forged"}, n = x.w.store.version(code);
  for(const [what, p, want] of [["nobody signed in", {...N, tok: null}, "ranked-signin"], ["no name yet", N, "ranked-name"], ["a forged sign-in", G, "ranked-signin"]]){ const got = await why(x.open(p, code)); if(got !== want) bad.push(what + ": the phone reads " + got + ", wanted " + want); }
  if(x.w.store.version(code) !== n) bad.push("a refusal wrote something"); if(await why(x.open(x.A, "K7M2PQ")) !== "no-table") bad.push("a code nobody opened");
  x.w.fault.loseUnkeyedJoins(1); const a = await x.open(x.A, code), b = await x.open(x.B, code); if(a.seat === b.seat) return bad.concat("both in one chair");
  const row = x.w.row(code); if(S(row.owners) !== S(a.seat === 0 ? [x.A.id, x.B.id] : [x.B.id, x.A.id])) bad.push("the lost answer cost a chair: " + S(row.owners));
  if(await why(x.open(x.pl("P-charlie", "Charlie Three"), code)) !== "full") bad.push("a third player sat down");
  const k = x.A.kept["srv." + code]; if(!k || k.seat !== a.seat || typeof k.key !== "string") bad.push("the seat's key is not in the caller's keep: " + S(k));
  const up = S([a.names(), a.rank(), a.lean(), a.line(), a.code, a.seat]); for(const s of [x.A.tok, x.B.tok, x.A.id, x.B.id, k && k.key]) if(s && up.includes(s)) bad.push("a secret is handed up to the page");
  const again = await x.open(x.A, code, {mode: "resume"}); if(again.seat !== a.seat || again.line() !== a.line()) bad.push("the kept key does not hold the chair");
  return bad;
}
async function whoIsThere(o){
  const bad = [], x = wire(o), code = await x.made(x.A); x.rat.set(x.A.id, 1300); const a = await x.open(x.A, code), b = await x.open(x.B, code); const sat = []; for(const h of [a, b, a]) sat.push((await h.sit(x.g.s.pks[h.seat])).ok); if(S(sat) !== "[true,true,true]") bad.push("sitting was refused: " + S(sat)); const two = (p, q) => S(a.seat === 0 ? [p, q] : [q, p]);
  for(const [what, h] of [["the first phone", a], ["the second", b]]){ if(S(h.names()) !== two("Alpha One", "Bravo Two")) bad.push(what + " reads the names " + S(h.names())); const r = h.rank(); if(r.ranked !== true || S(r.ratings) !== two(1300, 1200) || r.result || r.disputed) bad.push(what + " reads " + S(r)); }
  if(!/^[0-9a-f]{32}$/.test(a.line() || "") || a.line() !== b.line()) bad.push("the two phones hold no common line"); if(S(x.w.posts).includes(a.line())) bad.push("the line was posted");
  return bad;
}
async function theResult(o){
  const bad = [], x = wire(o), {a, b} = await dealt(x), by = [a, b].sort((p, q) => p.seat - q.seat), g = x.g; if(a.rank().result) bad.push("a result before the game");
  const r0 = await by[0].submit(g.recs[0]); if(!r0.ok || by[0].rank().result) bad.push("one record alone made a result: " + S(r0).slice(0, 90));
  x.w.fault.conflicts(2); await by[1].submit(g.recs[1]); const got = by[1].rank().result; if(!got || got.winner !== winner() || got.how !== g.truth.over.how) return bad.concat("the last phone reads " + S(got));
  if(by[0].rank().result) bad.push("the first phone read it before it asked"); await by[0].submit(g.recs[0]); if(S(by[0].rank().result) !== S(got)) bad.push("the first phone reads another result: " + S(by[0].rank().result));
  const end = by.map(h => x.rat.rating(h === a ? x.A.id : x.B.id).rating); if(S(got.change.map(c => c.to)) !== S(end) || got.change[winner()].to <= got.change[winner()].from || x.rat.results.size !== 1) bad.push("the numbers are not the server's: " + S([got.change, end, x.rat.results.size]));
  return bad;
}
/* as the page leaves it once both decks are committed: both sat down (the signed words between the two are test/leanparley's) */
async function dealt(x){
  const code = await x.made(x.A), a = await x.open(x.A, code), b = await x.open(x.B, code); for(const h of [a, b]){ const r = await x.commit(h); assert.ok(r.ok, S(r)); }
  const row = x.w.row(code); x.w.store.put(code, {...row, sat: [true, true], pre: {ws: [[], []]}, ready: true}, x.w.store.version(code)); return {code, a, b};
}
async function anotherPhone(o){
  const bad = [], x = wire(o), {code, a, b} = await dealt(x), A2 = {...x.A, ...(() => { const kept = {}; return {kept, keep: {get: (k, d) => k in kept ? kept[k] : d, set: (k, v) => { kept[k] = v; }}}; })()};
  const a2 = await x.open(A2, code); if(a2.seat !== a.seat || a2.line() !== a.line()) bad.push("the same player did not get the same chair");
  const r = await a.submit(x.g.recs[a.seat]); if(r.ok || r.refused !== "auth" || r.taken !== true) bad.push("the old phone is told " + S(r).slice(0, 80)); if(await why(x.open(x.A, code, {mode: "resume"})) !== "taken") bad.push("the old phone's way back does not say `taken`");
  await b.submit(x.g.recs[b.seat]); await a2.submit(x.g.recs[a2.seat]); const got = a2.rank().result; if(!got || got.winner !== winner()) bad.push("the game did not end on the new phone: " + S(got));
  return bad;
}
function onTheLadder(server){
  const bad = [], w = world(server), A = w.player("P-alpha", "Alpha One"), B = w.player("P-bravo", "Bravo Two"), lad = F.withLadder(w.rat, w.idp), read = () => H.json(server.handleNow({op: "ladder"}, {...w.deps, ...lad.deps()}));
  const t = seated(w, A, B); t.commit(0); t.commit(1); w.store.put(t.id, {...w.row(t.id), sat: [true, true], pre: {ws: [[], []]}, ready: true}, w.store.version(t.id)); t.record(0); if(read().recent.length) bad.push("half a game is on the ladder"); t.record(1);
  const r = read(), x = r.recent[0]; if(r.recent.length !== 1 || S([x.names, x.heroes, x.winner, x.how]) !== S([t.who.map(p => p.name), game().s.heroes, winner(), game().truth.over.how]) || !(x.at > 0)) bad.push("the recent result is not the game's: " + S(r.recent)); if(r.ladder.length) bad.push("one game put somebody on the ladder");
  return bad;
}
function recovering(server){
  const bad = [], w = world(server), A = w.player("P-alpha", "Alpha One"), B = w.player("P-bravo", "Bravo Two"), T = w.player("P-throwaway", "Throw Away"), N = w.player("P-new"), rec = F.withRecovery(w.idp), id = w.ranked(A).table, a = w.sit(id, A), held = w.ranked(B).table; w.sit(held, T);
  Object.assign(w.deps, {mint: (p, h, d) => rec.mint(p, h, d), redeem: (t, h) => rec.redeem(t, h)}); const code = w.go({op: "recovery-mint", identity: {token: A.tok}}).code, redeem = (p, tables) => w.go({op: "recovery-redeem", identity: {token: p.tok}, code, tables});
  if(!code) return ["no code was made"]; const at = () => S([w.store.json(id), w.store.json(held), [...rec.codes.entries()], w.idp.names.get(T.id)]), was = at(), r = redeem(T, [id, held]); if(r.ok || r.refused !== "recovery-seated") bad.push("a throwaway with a chair was answered " + S(r)); if(at() !== was || rec.deleted.length) bad.push("a refused code moved something");
  const ok = redeem(N, [id]); if(!ok.ok || ok.name !== "Alpha One") return bad.concat("the code was spent, or is not the player's: " + S(ok)); const j = w.sit(id, N); if(!j.ok || j.seat !== a.seat || j.owned !== true || S(j.names).indexOf("Alpha One") < 0) bad.push("the recovered phone does not sit in its own chair: " + S([j.refused, j.seat]));
  for(const e of w.answers.concat(w.sent)) for(const s of [A.id, B.id, T.id, N.id, A.tok, N.tok]) if(S(e).includes(s)) bad.push("a player's id or token stands in an answer"); return bad;
}

const both = (name, f, sabs) => { test(name, async () => assert.deepEqual(await f({}), [])); test("SABOTAGE: " + name, async () => { for(const [what, o, re] of sabs){ const got = await probe(() => f({...(o.phone ? {phone: phoneCopy(o.phone)} : {}), ...(o.server ? {server: loadServer(o.server)} : {})})); assert.ok(got.some(x => re.test(x)), what + " was not seen: " + S(got)); } }); };
both("(1) SITTING DOWN, in the phone's own words", sitting, [
  ["a phone that gives up at the first lost answer", {phone: [["if(++netFails > tune0.joinFailCap) throw e;", "throw e;"]]}, /threw/],
  ["a key that is not kept", {phone: [["if(o.lean === true) kset(\"srv.\" + code, {seat: res.seat, key});", ""]]}, /./]]);
both("(2) WHO IS THERE: names, ratings, one line", whoIsThere, [["a phone that reads the names once and never again", {phone: [["    if(r.ok) read(r);\n    return r;", "    return r;"]]}, /reads the names|reads \{/]]);
both("(3) THE RESULT reaches both", theResult, [["a lost race is not asked again", {phone: [["      if(r.ok || r.refused !== \"conflict\") break;\n      await sleep(Math.min(tune.max, tune.base * Math.pow(2, k)) * (0.5 + rand()));\n    }\n    if(r.ok) read(r);", "      break;\n    }\n    if(r.ok) read(r);"]]}, /the last phone reads/],
  ["the winner turned round", {phone: [["result = {winner: got.winner, how", "result = {winner: 1 - got.winner, how"]]}, /the last phone reads/]]);
both("(4) ANOTHER PHONE of the same player", anotherPhone, [["the old phone is told nothing", {phone: [["if(res.refused === \"auth\" && res.taken === true) throw fail(\"taken\", \"refused: auth (taken)\");", ""]]}, /does not say/]]);
test("(5) THE LADDER says the game that was played", () => assert.deepEqual(onTheLadder(SERVER), []));
test("SABOTAGE (5): the other winner", async () => { assert.ok((await probe(() => onTheLadder(loadServer([["heroes: heroesOf(row).slice(), winner: end.winner, how: end.how,", "heroes: heroesOf(row).slice(), winner: 1 - end.winner, how: end.how,"]])))).some(x => /not the game's/.test(x))); });
test("(6) A RECOVERY CODE and a chair at a lean table", () => assert.deepEqual(recovering(SERVER), []));
test("SABOTAGE (6): a server that does not look at the chair", async () => { assert.ok((await probe(() => recovering(loadServer([["if(held) return no(\"recovery-seated\");", "if(false) return no(\"recovery-seated\");"]])))).some(x => /throwaway with a chair/.test(x))); });
