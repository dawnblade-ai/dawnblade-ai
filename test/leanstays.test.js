/* test/leanstays.test.js — WHAT MUST STAY, ASKED AT THE TABLE PEOPLE PLAY AT (docs/REFEREED.md, step 1). Sign-in, names, the cap of five, closing, one result,
   no forging and no leak were drilled at the refereed table alone until v9.89 (it went in v9.91). The same questions here, at the ranked table there is
   (test/helpers/leantable.js: the real server over the fakes, one whole game two real sessions played), each with its sabotage:
     (1) WHO MAY SIT      two different, named, signed-in players: each refusal has its own word and writes nothing; both names and both ratings on both phones
     (2) THE WAY BACK     the same player on a new phone: a fresh key, the same chair and line; the old phone is told `taken`; the game goes on to its result
     (3) THE CAP          five open tables, the sixth refused with their codes; sitting at another's costs nothing; a settled game lets go
     (4) CLOSE            an empty table goes quietly; A GAME THAT HAS BEGUN IS GIVEN UP BY CLOSING IT (the hole of v7.92 to v9.88: it counted for nobody); a result is never closed over
     (5) ONE RESULT       the winner's, both ratings moved once, whatever is asked again; a store that fails loses nothing
     (6) NO FORGING       a winner named in any request changes nothing
     (7) NO LEAK          no player id, token or deck seed in any answer or push
     (8) THE TABLE THAT IS GONE   a page of before v9.91 that asks for the refereed table is refused in a word it can say, and nothing is written
   What else there is (records, halves, the judge's clock, the words before the deal) is test/serverlean, leanjudge and leanparley. */
const test = require("node:test"), assert = require("node:assert/strict"), H = require("./helpers/leantable.js"), {SERVER, loadServer, world, seated, keyOf, game, winner} = H;
const probe = f => { try { return f(); } catch(e){ if(/anchor is not unique/.test(e && e.message)) throw e; return ["the probe threw: " + (e && e.message)]; } }, two = w => [w.player("P-alpha", "Alpha One"), w.player("P-bravo", "Bravo Two")];
const S = JSON.stringify, rate = (w, P) => w.rat.rating(P.id).rating, met = t => { t.sat(0); t.sat(1); return t; }, dealt = t => { t.commit(0); t.commit(1); return t; };
/* as the page leaves it: both sat down, then both decks were committed. The signed words between the two are test/leanparley's; here the row is given what they leave */
const played = (w, t) => { dealt(t); const row = w.row(t.id); w.store.put(t.id, {...row, sat: [true, true], pre: {ws: [[], []]}, ready: true}, w.store.version(t.id)); return t; };

function whoMaySit(server){
  const bad = [], w = world(server), [A, B] = two(w), N = w.player("P-nameless"), X = w.player("P-charlie", "Charlie Three"), made = w.ranked(A), id = made.table;
  if(!made.ok) return ["a named, signed-in player could not open a lean ranked table: " + S(made)]; if(w.row(id).lean !== true || w.row(id).creator !== A.id) bad.push("the row is not a lean one with its creator");
  const said = (what, r, want) => { if(r.ok || r.refused !== want) bad.push(what + " answered " + S(r).slice(0, 90) + ", wanted " + want); }; let at = w.snap(id);
  said("create without a sign-in", w.go({op: "create", ranked: true, lean: true}), "ranked-signin"); said("create by a nameless player", w.ranked(N), "ranked-name"); said("create with a forged token", w.ranked({tok: "jwt.forged"}), "identity");
  said("a lean table that is not ranked", w.go({op: "create", identity: {token: A.tok}, lean: true}), "bad-request"); said("lean that is not true", w.ranked(A, {lean: "yes"}), "bad-request");
  said("join without a sign-in", w.go({op: "join", table: id}), "ranked-signin"); said("join by a nameless player", w.sit(id, N), "ranked-name"); said("join with a forged token", w.sit(id, {tok: "jwt.forged"}), "identity");
  if(w.snap(id) !== at) bad.push("a refusal wrote something");
  w.rat.set(A.id, 1300); const a = w.sit(id, A), again = w.sit(id, A); if(!again.ok || again.seat !== a.seat || w.row(id).owners.filter(Boolean).length !== 1) bad.push("one player took both chairs");
  const b = w.sit(id, B); if(!b.ok || b.seat === a.seat) return bad.concat("the second player did not take the other chair");
  const back = w.go({op: "join", table: id, seat: a.seat, key: keyOf(again)}), pair = (x, y) => S(a.seat === 0 ? [x, y] : [y, x]);
  for(const [what, r] of [["the second player", b], ["the first, asked again", back]]) if(r.ranked !== true || S(r.ratings) !== pair(1300, 1200) || S(r.names) !== pair("Alpha One", "Bravo Two")) bad.push(what + " does not see both names and ratings: " + S([r.names, r.ratings]));
  at = w.snap(id); said("a third player", w.sit(id, X), "full"); if(w.snap(id) !== at) bad.push("a full table was written to");
  const none = world(server, {noRank: true}), P = none.player("P-a2", "Alpha Two"), r = none.ranked(P); if(r.ok || r.refused !== "unavailable" || none.store.rows.size) bad.push("a server without ratings opened a ranked table");
  return bad;
}
function theWayBack(server){
  const bad = [], w = world(server), [A, B] = two(w), t = played(w, seated(w, A, B)), s = t.joins[0].seat, old = t.keys[s], other = t.keys[1 - s], c = w.sit(t.id, A);
  if(!c.ok || c.seat !== s || c.owned !== true) return ["the owner could not come back: " + S(c).slice(0, 90)]; const key = keyOf(c);
  if(!key || key === old) bad.push("no fresh key"); if(w.row(t.id).hub.keys[1 - s] !== other) bad.push("the other seat's key changed"); if(S(w.row(t.id)).includes(old)) bad.push("the old key stands in the row in the clear");
  if(typeof t.joins[0].line !== "string" || c.line !== t.joins[0].line) bad.push("the new phone was not handed the table's line"); if(S(c.commits) !== S(w.row(t.id).commits) && c.commits) bad.push("the commitments changed");
  const at = w.snap(t.id); for(const req of [{op: "submit", record: game().recs[s]}, {op: "claim", record: game().recs[s]}, {op: "say"}, {op: "join"}]){ const r = w.go({table: t.id, seat: s, key: old, ...req}); if(r.ok || r.refused !== "auth" || r.taken !== true || r.line) bad.push("the old phone's `" + req.op + "` answered " + S(r).slice(0, 80)); }
  const x = w.go({op: "submit", table: t.id, seat: s, key: "0".repeat(32), record: game().recs[s]}); if(x.refused !== "auth" || "taken" in x) bad.push("a stranger's key was told `taken`"); if(w.snap(t.id) !== at) bad.push("a refused phone changed the table");
  if(w.sent.filter(e => e.payload.frames.some(f => f.taken)).length !== 1) bad.push("the old phone was not told once");
  t.keys[s] = key; t.record(0); const r = t.record(1); if(!r.result || r.result.winner !== winner()) bad.push("the game did not reach its result on the new phone: " + S(r).slice(0, 90));
  return bad;
}
function theCap(server, store){
  const bad = [], w = world(server, {store}), [A, B] = two(w), ids = Array.from({length: 5}, () => w.ranked(A).table), n = w.store.rows.size, six = w.ranked(A);
  if(six.refused !== "table-cap" || six.cap !== 5 || S(six.open) !== S(ids) || S(Object.keys(six).sort()) !== S(["cap", "ok", "open", "refused"])) bad.push("the sixth answered " + S(six)); if(w.store.rows.size !== n) bad.push("a refused table was written");
  const t = seated(w, A, B, ids[0]); for(const id of ids.slice(1)) w.sit(id, B); let mine = 0; for(let i = 0; i < 5; i++) if(w.ranked(B).ok) mine++; if(mine !== 5) bad.push("sitting at others' tables cost the guest their own: " + mine);
  played(w, t); if(w.ranked(A).refused !== "table-cap") bad.push("a game that is played does not count as open"); t.record(0); if(w.ranked(A).refused !== "table-cap") bad.push("a game with one record does not count as open");
  t.record(1); if(!w.ranked(A).ok || w.ranked(A).refused !== "table-cap") bad.push("a settled game did not let go of exactly one place");
  if(!w.close(ids[1], A).ok || !w.ranked(A).ok) bad.push("a closed table did not free its place");
  return bad;
}
function closing(server){
  const bad = [], w = world(server), [A, B] = two(w), none = () => w.rat.records, e = w.ranked(A).table;
  if(w.close(e, B).refused !== "not-creator" || w.close(e, {tok: "jwt.forged"}).refused !== "identity") bad.push("somebody else closed it");
  if(S(w.close(e, A)) !== S({ok: true}) || w.row(e).closed !== true || none()) bad.push("an empty table did not go quietly"); if(w.sit(e, B).refused !== "no-table") bad.push("a closed table still seats people");
  const q = seated(w, A, B); if(S(w.close(q.id, A)) !== S({ok: true}) || none()) bad.push("two who took a chair and never met: closing cost somebody something");
  /* both phones heard each other: from here it counts */
  for(const [what, t, how, heroes] of [["both sat down", met(seated(w, A, B)), "forfeit", ["none", "none"]], ["the game was dealt", played(w, seated(w, A, B)), "concession", game().s.heroes], ["dealt by two programs that never said `sit`", dealt(seated(w, A, B)), "concession", game().s.heroes]]){
    const a0 = rate(w, A), b0 = rate(w, B), r = w.close(t.id, A), loser = t.who.indexOf(A), row = w.row(t.id);
    if(!r.ok || r.conceded !== true || !r.result || r.result.winner !== 1 - loser || r.result.how !== how || S(r.result.heroes) !== S(heroes)) bad.push(what + ": closing it answered " + S(r).slice(0, 170));
    if(!(rate(w, A) < a0 && rate(w, B) > b0)) bad.push(what + ": the ratings did not move"); if(row.closed === true || row.over !== true) bad.push(what + ": the table was closed over its own result");
    const rs = t.record(1 - loser); if(!rs.result || rs.result.winner !== 1 - loser) bad.push(what + ": the other phone cannot read how it ended: " + S(rs).slice(0, 90)); const k = none(); if(!w.close(t.id, A).ok || none() !== k) bad.push(what + ": closed twice, counted twice");
  }
  /* the winner's record is in, or the loser's own: the table waits for the other one, whoever would rather it were gone */
  const t = played(w, seated(w, A, B)), before = none(); t.record(1 - t.who.indexOf(A)); if(w.close(t.id, A).refused !== "early" || none() !== before || w.row(t.id).closed === true) bad.push("a record that was in could be closed over");
  /* the other phone fell silent and this one has asked for the game: giving it up now would hand it to whoever left */
  const h = played(w, seated(w, A, B)), me = h.who.indexOf(A), n0 = none(), g = game(), half = {...g.recs[me], deckRs: g.recs[me].deckRs.map((x, i) => i === me ? x : null)}; delete half.end; const c = h.as(me, {op: "claim", record: half, turns: 9});
  if(!c.ok || c.waiting !== true) bad.push("(the claim itself) " + S(c).slice(0, 90)); if(w.close(h.id, A).refused !== "early" || none() !== n0) bad.push("a claim that was running was closed over by the one who made it");
  const r = t.record(t.who.indexOf(A)); if(!r.result || r.result.winner !== winner()) bad.push("and the game did not settle afterwards: " + S(r).slice(0, 90)); if(!w.close(t.id, A).ok || !w.row(t.id).result || w.row(t.id).closed === true) bad.push("a settled game was closed over");
  return bad;
}
function oneResult(server){
  const bad = [], w = world(server), [A, B] = two(w), t = played(w, seated(w, A, B)), win = t.who[winner()], lose = t.who[1 - winner()]; t.record(0); w.rat.failing = true; const sick = t.record(1);
  if(sick.ok || sick.refused !== "internal" || w.row(t.id).result || w.row(t.id).closed === true || !w.logs.length) bad.push("a store that failed: " + S(sick).slice(0, 90)); w.rat.failing = false;
  const r = t.record(1); if(!r.result || r.result.winner !== winner() || S([rate(w, win), rate(w, lose)]) !== S([1216, 1184])) bad.push("the result or the ratings are wrong: " + S([r.result, rate(w, win), rate(w, lose)]));
  t.record(0); t.record(1); w.sit(t.id, A); w.close(t.id, A); t.as(1, {op: "say", quit: true}); t.as(0, {op: "claim", record: game().recs[0]}); if(w.rat.results.size !== 1 || rate(w, win) !== 1216 || w.row(t.id).result.winner !== winner()) bad.push("asked again, it counted again");
  const me = P => w.go({op: "me", identity: {token: P.tok}}), a = me(win), b = me(lose); if(S([a.rating, a.games, a.wins, a.losses]) !== "[1216,1,1,0]" || S([b.rating, b.games, b.wins, b.losses]) !== "[1184,1,0,1]") bad.push("`me` does not say it: " + S([a, b])); return bad;
}
function noForging(server){
  const bad = [], w = world(server), [A, B] = two(w), t = played(w, seated(w, A, B)), forged = {winner: 0, how: "life", result: {winner: 0, how: "life"}, ratings: [3000, 0], over: {winner: 0}, end: {winner: 0, how: "life", turns: 3}};
  for(const s of [0, 1]) for(const op of ["join", "commit", "sit", "say", "call", "claim", "frame", "submit", "record", "result", "settle"]) t.as(s, {op, ...forged}); w.go({op: "close", table: t.id, identity: {token: B.tok}, ...forged}); w.go({op: "me", identity: {token: A.tok}, rating: 3000}); w.ranked(A, forged);
  if(w.rat.records || w.row(t.id).result || w.row(t.id).over) bad.push("a request that named a winner reached the ratings"); const f = t.as(0, {op: "frame", n: 1, frame: {ch: "net", m: {t: "over", winner: 0}}}); if(f.refused !== "bad-request") bad.push("a move was taken here: " + S(f).slice(0, 80));
  const lie = {...game().recs[1 - winner()], end: {...game().recs[0].end, winner: 1 - winner()}}; t.record(1 - winner(), lie); const r = t.record(winner()); if(!r.result || r.result.winner !== winner() || S(r.audit.failed) !== S([1 - winner()])) bad.push("the loser's word stood: " + S(r).slice(0, 120)); return bad;
}
function noLeak(server){
  const bad = [], w = world(server), [A, B] = two(w), t = played(w, seated(w, A, B)); w.sit(t.id, A); t.keys[t.joins[0].seat] = keyOf(w.answers[w.answers.length - 1]); t.record(0); t.record(1); const u = played(w, seated(w, A, B)); w.close(u.id, A); w.close(u.id, B); w.go({op: "me", identity: {token: A.tok}});
  if(!w.answers.some(a => a.result) || !w.sent.length) bad.push("nothing was asked"); const hay = S([w.answers, w.sent]); for(const [what, x] of [["a player's id", A.id], ["a player's id", B.id], ["a sign-in", A.tok], ["a sign-in", B.tok], ["a deck seed", game().s.deckRs[0]], ["a deck seed", game().s.deckRs[1]]]) if(hay.includes(x)) bad.push(what + " is in an answer or a push");
  if(S(w.sent).includes(w.row(t.id).line)) bad.push("the table's line is in a push"); return bad;
}
/* what the page of v9.90 could still ask for at ?lean=0 or ?pub=0, and the rows its tables left behind */
function theTableThatIsGone(server){
  const bad = [], w = world(server), [A, B] = two(w), id = {identity: {token: A.tok}}, said = (what, r, want) => { if(r.ok || r.refused !== want) bad.push(what + " answered " + S(r).slice(0, 90) + ", wanted " + want); };
  const t = seated(w, A, B), all = () => S([...w.store.rows.keys()].map(k => w.snap(k))); for(const [code, row] of [["CASUAL", {v: 2, hub: {keys: ["k".repeat(32), null], spec: null}, nonces: [0, 0]}], ["REFRNK", {v: 5, ranked: true, creator: A.id, owners: [A.id, null], hub: {keys: ["k".repeat(32), null], spec: null}}]]) w.store.put(code, {wireV: w.row(t.id).wireV, id: code, claims: [null, null], ...row}, 0);
  const at = all();
  said("a friendly table", w.go({op: "create"}), "unavailable"); said("a friendly table, signed in", w.go({op: "create", ...id}), "unavailable"); said("a refereed ranked table", w.go({op: "create", ranked: true, ...id}), "unavailable");
  said("a friendly search", w.go({op: "seek", ...id}), "unavailable"); said("a refereed ranked search", w.go({op: "seek", ranked: true, ...id}), "unavailable"); said("a chair at a friendly table", w.go({op: "join", table: "CASUAL"}), "wire");
  for(const r of [{op: "join", ...id}, {op: "join", seat: 0, key: "k".repeat(32)}, {op: "claim", seat: 0, key: "k".repeat(32)}]) said("`" + r.op + "` at a refereed ranked table", w.go({table: "REFRNK", ...r}), "no-table");
  for(const op of ["frame", "resync", "rematch", "constructor", "__proto__", 7]) said("`" + op + "`", t.as(0, {op, n: 9, frame: {ch: "net", m: {t: "resync"}}}), "bad-request");
  if(all() !== at) bad.push("something was written"); if(!w.close("REFRNK", A).ok || w.row("REFRNK").closed !== true || w.rat.records) bad.push("its creator could not put an old table away"); return bad;
}
const DRILLS = [
  ["(1) WHO MAY SIT: two different, named, signed-in players, each refusal with its own word and nothing written, both names and ratings on both phones", whoMaySit, [
    ["no sign-in is asked for", [["if(req.identity === undefined) return fresh ? no(\"ranked-signin\") :", "if(req.identity === undefined) return"]]], ["no name is asked for", [["const bad = readyFor(who, deps); if(bad) return no(bad);\n    /* the lobby shows", "const bad = null;\n    /* the lobby shows"], ["joinAs(req, got, deps, {player: who.player, name: validateName(who.name).name", "joinAs(req, got, deps, {player: who.player, name: null"]]], ["the creator needs no name", [["const bad = readyFor(who, deps); if(bad) return no(bad);\n    return then(deps.store.createCapped", "return then(deps.store.createCapped"]]],
    ["a lean table that is not ranked", [["(req.lean !== undefined && (req.lean !== true || req.ranked !== true)) ?", "false ?"]]], ["the rating is not kept", [["; row.ratings = put(ratingsOf(row), who.rating);", ";"]]]]],
  ["(2) THE WAY BACK: a new phone gets a fresh key to the same chair, the old one is told `taken`, and the game reaches its result", theWayBack, [
    ["the old key is just wrong", [["if((seat === 0 || seat === 1) && typeof key === \"string\" && retiredOf(row)[seat].includes(retireHash(row.id, seat, key))) return no(\"auth\", {taken: true});", ""]]], ["the old key stays", [["key = dealKey(deps), put =", "key = oldKey || newKey(deps), put ="]]],
    ["no line for the new phone", [["const lineOf = row => row.lean === true && typeof row.line === \"string\" ? {line: row.line} : {};", "const lineOf = row => row.lean === true && !(row.retired || [[], []]).some(l => l.length) ? {line: row.line} : {};"]]]]],
  ["(3) THE CAP: five open tables, the sixth refused with their codes; a chair at another's costs nothing; a settled game lets go", theCap, [
    ["a table is made without a count", [["then(deps.store.createCapped(id, newRow(id, who.player, deps), who.player, OPEN_CAP), p => {", "then(deps.store.put(id, newRow(id, who.player, deps), 0), p => {"]]], ["a settled game stays open", [["    row.over = true;\n    return save(id, row, got.version, deps, pushed, [], {...pub(row), ...leanPub(row)});", "    return save(id, row, got.version, deps, pushed, [], {...pub(row), ...leanPub(row)});"]]]]],
  ["(4) CLOSE: an empty table goes quietly, a game that has begun is given up by closing it, and no result is closed over", closing, [
    ["closing a game that has begun costs nothing (v7.92 to v9.88)", [["if(got.row.lean === true && !got.row.disputed && leanBegun(got.row)){", "if(false){"]]], ["it counts for the one who closed it", [["then(walkover(row, got, deps, 1 - seat, [], bothIn(row)", "then(walkover(row, got, deps, seat, [], bothIn(row)"]]],
    ["a record is closed over", [["return recsOf(row).some(Boolean) || halvesOf(row)[seat] ?", "return halvesOf(row)[seat] ?"]]], ["one's own claim is closed over", [["return recsOf(row).some(Boolean) || halvesOf(row)[seat] ?", "return recsOf(row).some(Boolean) ?"]]], ["two chairs are enough", [["leanBegun = row => bothIn(row) || satOf(row).every(Boolean);", "leanBegun = row => ownersOf(row).every(Boolean);"]]], ["only a dealt game counts", [["leanBegun = row => bothIn(row) || satOf(row).every(Boolean);", "leanBegun = row => bothIn(row);"]]],
    ["anybody may", [["if(got.row.creator == null || got.row.creator !== who.player) return no(\"not-creator\");", ""]]]]],
  ["(5) ONE RESULT: the winner's, both ratings moved once whatever is asked again, and a store that fails loses nothing", oneResult, [
    ["the other seat wins", [["row.result = {winner: end.winner, how: end.how, turns: end.turns, heroes: res.heroes.slice()", "row.result = {winner: 1 - end.winner, how: end.how, turns: end.turns, heroes: res.heroes.slice()"]]], ["a failure is swallowed", [["ended: now};\n  return then(deps.record(res), rec => {", "ended: now};\n  let kept; try { kept = deps.record(res); } catch(_){ kept = {ratings: [{from: 0, to: 0}, {from: 0, to: 0}]}; }\n  return then(kept, rec => {"]]]]],
  ["(6) NO FORGING: a winner named in a request changes nothing, no move is taken here, and the loser's word does not stand", noForging, [
    ["records are believed unread", [["if(texts[1 - seat] != null && texts[1 - seat] === texts[seat] && !spot", "if(texts[1 - seat] != null && !spot"]]]]],
  ["(7) NO LEAK: no player's id, sign-in or deck seed in any answer or push, nor the table's line in a push", noLeak, [
    ["the ids ride the result", [["row.result = {winner: end.winner, how: end.how, turns: end.turns, heroes: res.heroes.slice()", "row.result = {players: owners, winner: end.winner, how: end.how, turns: end.turns, heroes: res.heroes.slice()"]]], ["the records ride the answer", [["  recorded: recsOf(row).map(r => !!r)", "  records: recsOf(row), recorded: recsOf(row).map(r => !!r)"]]]]],
  ["(8) THE TABLE THAT IS GONE: a page of before v9.91 is refused in a word it can say, and nothing is written", theTableThatIsGone, [
    ["any row is a table", [["return got.row.lean === true ? fn(req, got, deps) : no(\"no-table\");", "return fn(req, got, deps);"]]], ["the kind is not asked", [[" : req.lean !== true ? \"unavailable\" : null;", " : null;"]]]]]];
for(const [name, drill, sabotages] of DRILLS){
  test(name, () => assert.deepEqual(drill(SERVER), []));
  test("SABOTAGE " + name.slice(0, name.indexOf(":")), () => { for(const [what, edits] of sabotages){ const sab = loadServer(edits); assert.ok(probe(() => drill(sab)).length, "must be seen: " + what); } });
}
