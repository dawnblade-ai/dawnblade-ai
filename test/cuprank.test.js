/* cuprank.test.js — THE RANKED TOURNAMENT, the server's half (v9.94; server/cuproom.js "THE RANKED ONE", server/referee.js `cupTools`): signed-in players, nobody's room, and the judge's word for every game.
   The tables are the real referee's; a game is decided here by one of the two giving it up. Nothing sleeps: the clock is the drill's own. */
const test = require("node:test"), assert = require("node:assert/strict");
const F = require("./helpers/serverfakes.js"), R = require("../server/cuproom.js"), S = require("../server/referee.js"), C = require("../engine/cup.js"), L = require("../engine/lobby.js"), SHA = require("../engine/sha256.js"), RNG = require("../engine/rng.js");
const HEROES = require("../data/matchups.js").heroes, PK = i => "p" + i + "a".repeat(85);

function hall(o){
  o = o || {}; const st = F.memStore(), bus = F.memBus(), t = {now: 1e9}, logs = [], idp = F.memIdentity(), rat = F.withRatings(); let r = RNG.make(o.seed || "ranked hall"); const rnd = () => { const x = RNG.next(r); r = x.rng; return x.v; };
  const deps = {store: o.lag ? F.lagged(st) : st, broadcast: o.lag ? F.laggedBus(bus).broadcast : bus.broadcast, now: () => t.now, rand: () => rnd, heroes: HEROES, build: "b1", log: e => logs.push(e), identify: x => idp.identify(x), rename: (p, n, f) => idp.rename(p, n, f), ...rat.deps()};
  const go = async q => JSON.parse(JSON.stringify(await S.handle(JSON.parse(JSON.stringify(q)), deps))), cup = q => go({op: "cup", v: R.V, ...q}), who = [];
  const phone = i => who[i] || (who[i] = (() => { const token = idp.issue("player-" + i); idp.rename("player-" + i, "Dawn " + String.fromCharCode(65 + i), S.nameFold("Dawn " + String.fromCharCode(65 + i))); rat.set("player-" + i, 1200 + 10 * i); return {i, token, claim: "claim-of-phone-0" + String(i).padStart(2, "0")}; })());
  const enter = async i => { const p = phone(i), a = await cup({do: "enter", identity: {token: p.token}, claim: p.claim}); if(a.ok) Object.assign(p, {cup: a.cup, seat: a.seat, key: a.key}); return a; };
  const me = i => ({cup: who[i].cup, seat: who[i].seat, key: who[i].key}), say = (i, w) => cup({do: "say", ...me(i), w}), look = i => cup({do: "look", ...me(i)}), row = i => st.row(R.rowId(who[i || 0].cup));
  return {st, bus, t, go, cup, phone, who, enter, me, say, look, row, rnd, rat, idp, logs};
}
/* n players sit down, are asked, and it begins */
async function begun(h, n){ for(let i = 0; i < n; i++) assert.ok((await h.enter(i)).ok); if(n < 8) for(let k = 0; k < 2; k++){ h.t.now += R.FILL / 2; for(let i = 0; i < n; i++) await h.look(i); } for(let i = 0; i < n; i++) assert.ok((await h.say(i, {k: "ready"})).ok); assert.ok(h.row().cup, "it has begun"); return h; }
async function drafted(h, n){
  for(let k = 0; k < 90; k++){ const s = h.row().cup, st = C.stepOf(s); if(st.k === "play" || st.k === "done") return s; const seat = C.waitingOn(s)[0], i = h.who.findIndex(p => p.seat === seat), can = C.legal(s, seat);
    const a = can[Math.floor(h.rnd() * can.length)], b = can.find(x => x !== a && x != null), x = await h.say(i, st.k === "pick" ? {k: "pick", n: s.picks.length, x: st.take === 2 ? [a, b] : [a]} : {k: st.k, x: a}); assert.ok(x.ok, JSON.stringify(x)); }
  throw new Error("the draft never ends");
}
const bySeat = (h, seat) => h.who.findIndex(p => p.seat === seat);
/* two go to their table and sit down -> {code, i: [phones], keys} in the table's own order */
async function sit(h, g){
  const ph = [g.seats[g.first], g.seats[1 - g.first]].map(x => bySeat(h, x)), code = (await h.look(ph[0])).mine.table.code, keys = [];
  for(const s of [0, 1]){ const a = await h.go({op: "join", table: code, identity: {token: h.who[ph[s]].token}, claim: "table-claim-0000000" + ph[s]}); assert.ok(a.ok, JSON.stringify(a)); assert.equal(a.seat, s, "whoever begins has the first chair"); keys.push(a.frames[0].key); }
  for(const s of [0, 1]) assert.ok((await h.go({op: "sit", table: code, seat: s, key: keys[s], pk: PK(ph[s])})).ok); return {code, ph, keys};
}
const quit = (h, t, s) => h.go({op: "say", table: t.code, seat: s, key: t.keys[s], quit: true});
const live = h => C.bracket(h.row().cup).filter(g => g.live);

test("it gathers: a signed-in player has one chair; the fourth starts the wait; everybody is asked, and whoever says nothing has lost the chair", async () => {
  const h = hall(); assert.equal((await h.cup({do: "enter", claim: "claim-of-phone-000"})).refused, "bad-request"); assert.equal((await h.cup({do: "enter", identity: {token: "forged"}, claim: "claim-of-phone-000"})).refused, "identity");
  const bare = h.idp.issue("nobody"); assert.equal((await h.cup({do: "enter", identity: {token: bare}, claim: "claim-of-phone-000"})).refused, "ranked-name");
  const a = await h.enter(0); assert.equal(a.seat, 0); assert.deepEqual(a.room.chairs[0], {name: "Dawn A", bot: false, rating: 1200}); assert.deepEqual([a.room.ranked, a.room.wait, a.room.ready, a.room.host, a.mine], [true, null, null, -1, {}]);
  const again = await h.cup({do: "enter", identity: {token: h.who[0].token}, claim: "another-phone-of-mine"}); assert.deepEqual([again.cup, again.seat, again.key], [a.cup, 0, a.key], "another phone of the same player finds the same chair");
  for(const i of [1, 2]) assert.equal((await h.enter(i)).cup, a.cup); assert.equal((await h.look(0)).room.wait, null, "three are not enough"); h.t.now += 1000; assert.equal((await h.enter(3)).room.wait, R.FILL); h.t.now += 60000; for(const i of [0, 1, 2, 3]) await h.look(i); assert.equal((await h.look(0)).room.wait, R.FILL - 60000);
  assert.equal((await h.say(0, {k: "ready"})).refused, "early"); h.t.now += 60000; for(const i of [0, 1, 2, 3]) await h.look(i); h.t.now += 60000; const q = await h.look(2); assert.deepEqual([q.room.ready, q.room.wait, q.mine], [{left: R.READY, yes: 0}, null, {ready: false}]);
  assert.deepEqual((await h.say(0, {k: "ready"})).mine, {ready: true}); await h.say(0, {k: "ready"}); await h.say(1, {k: "ready"}); await h.say(2, {k: "ready"}); assert.equal(h.row().cup, null, "one has not answered"); assert.deepEqual((await h.look(0)).room.ready, {left: R.READY, yes: 3});
  h.t.now += R.READY + R.GRACE + 1; const o = await h.look(0); assert.deepEqual([o.room.state, o.room.ready, o.room.wait, o.room.chairs.filter(Boolean).length], [null, null, null, 3], "three are left, and it gathers on"); assert.equal((await h.look(3)).refused, "auth");
  assert.equal((await h.enter(3)).seat, 3, "and may sit down again"); assert.equal((await h.look(0)).room.wait, R.FILL);
  /* whoever comes while everybody is asked is there */
  for(let k = 0; k < 3; k++){ h.t.now += 60000; for(const i of [0, 1, 2, 3]) await h.look(i); } assert.ok((await h.look(0)).room.ready); const late = await h.enter(4); assert.deepEqual([late.mine.ready, late.room.ready.yes], [true, 1]);
  for(const i of [0, 1, 2]) await h.say(i, {k: "ready"}); h.t.now += R.READY + R.GRACE + 1; await h.look(0); assert.deepEqual(h.row().cup.out.map(x => x === "bye"), [false, false, false, true, false, true, true, true], "four of them play, and the silent one is not there"); assert.equal((await h.enter(3)).ok, true); assert.notEqual(h.who[3].cup, h.who[0].cup, "the next one gathers");
});
test("a phone that is not heard has no chair while it gathers; eight are asked at once and begin at once", async () => {
  const h = hall(); await h.enter(0); await h.enter(1); h.t.now += R.SILENT; await h.look(1); h.t.now += 2; const a = await h.look(1); assert.deepEqual(a.room.chairs.map(Boolean).slice(0, 2), [false, true]); assert.equal((await h.look(0)).refused, "auth");
  const k = hall({seed: "eight"}); for(let i = 0; i < 7; i++) await k.enter(i); assert.equal(k.row().ready, null); const last = await k.enter(7); assert.deepEqual(last.room.ready, {left: R.READY, yes: 0}); for(let i = 0; i < 8; i++) await k.say(i, {k: "ready"}); assert.equal(C.stepOf(k.row().cup).k, "ban"); assert.ok(k.row().cup.out.every(x => x == null));
  assert.equal((await k.enter(3)).seat, 3, "whoever plays in it finds it again"); assert.equal((await k.enter(8)).seat, 0); assert.notEqual(k.who[8].cup, k.who[0].cup);
});
test("eight sit down in the same moment: one tournament, eight chairs", async () => {
  const h = hall({lag: true, seed: "crowd"}), a = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(h.enter)); assert.ok(a.every(x => x.ok), JSON.stringify(a.filter(x => !x.ok))); assert.equal(new Set(a.map(x => x.cup)).size, 1); assert.equal(new Set(a.map(x => x.seat)).size, 8); assert.ok(h.st.conflicts > 0, "they really met");
  const b = await Promise.all([0, 1, 2, 3, 4, 5, 6, 7].map(i => h.say(i, {k: "ready"}))); assert.ok(b.every(x => x.ok), JSON.stringify(b)); assert.equal(C.stepOf(h.row().cup).k, "ban");
});
test("an evening of five: byes move no rating, every game is a ranked table of its own, and the judge's word carries the winner on", async () => {
  const h = await begun(hall({seed: "five"}), 5); await drafted(h, 5); assert.equal(live(h).filter(g => g.round === 0).length, 1, "three go through without a game"); const before = [0, 1, 2, 3, 4].map(i => h.rat.rt.get("player-" + i).rating); let games = 0;
  for(let k = 0; k < 9 && live(h).length; k++){
    const g = live(h)[0], t = await sit(h, g), row = h.st.row(t.code); games++;
    assert.deepEqual([row.cup.heroes, row.owners, row.ranked, row.creator], [[g.first, 1 - g.first].map(x => g.heroes[x]), t.ph.map(i => "player-" + i), true, null]); assert.deepEqual(row.ratings, t.ph.map(i => h.rat.rt.get("player-" + i).rating), "as they sit down");
    const other = [0, 1, 2, 3, 4].find(i => t.ph.indexOf(i) < 0); assert.equal((await h.go({op: "join", table: t.code, identity: {token: h.who[other].token}, claim: "table-claim-stranger"})).refused, "full", "nobody else sits down"); assert.ok(!JSON.stringify(await h.look(other)).includes(t.code), "nor is told where it is");
    for(const w of [{k: "end", i: g.i, n: g.try, win: g.seats[0]}, {k: "rule", i: g.i, n: g.try, win: g.seats[0]}]) assert.equal((await h.say(t.ph[0], w)).refused, "judge"); assert.equal((await h.say(t.ph[0], {k: "put", who: g.seats[1]})).refused, "host");
    const r = await quit(h, t, k % 2); assert.ok(r.ok && r.result, JSON.stringify(r)); const a = await h.look(other), now = C.bracket(a.room.state)[g.i]; assert.deepEqual([now.win, now.how], [g.seats[k % 2 ? g.first : 1 - g.first], "forfeit"], "anybody's look brings the word in");
  }
  const s = h.row().cup; assert.equal(C.stepOf(s).k, "done"); assert.equal(games, 4, "five players, four games"); assert.equal(h.rat.records, 4); const champ = bySeat(h, C.champion(s)), moved = [0, 1, 2, 3, 4].map(i => h.rat.rt.get("player-" + i).rating - before[i]);
  assert.ok(moved[champ] > 0); assert.equal(moved.reduce((a, b) => a + b, 0), 0); assert.ok(h.bus.log.length > 0); const sent = JSON.stringify(h.bus.log); for(const p of h.who) assert.ok(!sent.includes(p.key) && !sent.includes("player-") && !sent.includes(p.claim), "a push names no player id and no key"); assert.ok(!JSON.stringify(await h.look(0)).includes("player-")); assert.deepEqual(h.logs, []);
  assert.equal((await h.cup({do: "line"})).n, 0); assert.equal((await h.enter(0)).seat, 0); assert.notEqual(h.who[0].cup, h.who[1].cup, "and the next one is open"); assert.deepEqual(await h.cup({do: "line"}), {ok: true, n: 1}, "a door may say that somebody waits, and no more");
});
test("whoever does not come: two minutes for the one who waits, never while the game is on; where nobody comes nobody goes on", async () => {
  const h = await begun(hall({seed: "away"}), 4); await drafted(h, 4); const g = live(h)[0], [a, b] = g.seats.map(x => bySeat(h, x)), here = (i, at) => h.say(i, {k: "here", i: g.i, n: g.try, at}), claim = i => h.say(i, {k: "claim", i: g.i, n: g.try});
  assert.equal((await claim(a)).refused, "early"); assert.equal((await here(a, 1)).mine.table.wait, R.SHOW); h.t.now += R.SHOW - 1; assert.equal((await claim(a)).refused, "early"); await here(b, 1); h.t.now += R.FRESH; assert.equal((await claim(a)).refused, "early", "they sit there too"); await here(a, 1); h.t.now += 1;
  assert.deepEqual((await h.look(a)).room.near[g.i], g.seats.map(x => x === h.who[a].seat ? 1 : 0), "a phone that died there said no goodbye: it is not there any more"); assert.equal((await h.look(a)).mine.table.wait, R.SHOW - R.FRESH - 1, "and the two minutes are counted from when it was heard last"); await here(b, 1); await here(b, 0); assert.equal((await h.look(a)).mine.table.wait, R.SHOW);
  h.t.now += R.SHOW; const t = await sit(h, g); assert.equal((await claim(a)).refused, "early", "the game is on, whatever the page says"); assert.ok(live(h).some(x => x.i === g.i)); await quit(h, t, 0); await h.look(0);
  const k = live(h)[0], [c, d] = k.seats.map(x => bySeat(h, x)); await h.say(c, {k: "here", i: k.i, n: k.try, at: 1}); h.t.now += R.SHOW; const code = (await h.look(c)).mine.table.code; assert.ok((await h.say(c, {k: "claim", i: k.i, n: k.try})).ok); const e = C.bracket(h.row().cup)[k.i]; assert.deepEqual([e.win, e.how], [h.who[c].seat, "away"]);
  assert.equal((await h.go({op: "join", table: code, identity: {token: h.who[d].token}, claim: "table-claim-too-late"})).refused, "no-table", "and the table is shut"); assert.equal(h.rat.records, 1, "a game that never began moves no rating");
  h.t.now += R.NEVER + 1; await h.look(d); assert.deepEqual([C.stepOf(h.row().cup).k, C.champion(h.row().cup)], ["done", null], "neither came to the final");
});
test("leaving in the middle of a game gives it up; before it, the other goes through; two who vanish hold nobody up for ever", async () => {
  const h = await begun(hall({seed: "leave"}), 4); await drafted(h, 4); const [g, k] = live(h), t = await sit(h, g), c = bySeat(h, k.seats[0]); assert.ok((await h.say(t.ph[0], {k: "out"})).ok); const e = C.bracket(h.row().cup); assert.deepEqual([e[g.i].win, e[g.i].how], [h.who[t.ph[1]].seat, "forfeit"]); assert.equal(h.rat.records, 1, "it is a loss like any other");
  const lost = t.ph[0], own = h.who[lost].cup; await h.enter(lost); assert.notEqual(h.who[lost].cup, own, "whoever is beaten may sit down for the next one"); h.who[lost].cup = "GONE00";
  assert.ok((await h.say(c, {k: "out"})).ok); const f = C.bracket(h.row().cup); assert.deepEqual([f[k.i].win, f[k.i].how], [k.seats[1], "walkover"]); assert.equal(h.rat.records, 1);
  const last = live(h)[0]; await sit(h, last); h.t.now += R.LONG + 1; await h.look(t.ph[1]); assert.equal(C.stepOf(h.row().cup).k, "done");
});
test("a table of a tournament takes its own sheet and its own heroes, and no other table takes that sheet", async () => {
  const h = await begun(hall({seed: "sheet"}), 4); await drafted(h, 4); const P = require("../engine/parley.js"), HD = require("../engine/heads.js"), g = live(h)[0], ph = [g.seats[g.first], g.seats[1 - g.first]].map(x => bySeat(h, x)), code = (await h.look(ph[0])).mine.table.code, keys = [], sk = [await HD.mint(), await HD.mint()];
  for(const s of [0, 1]){ const a = await h.go({op: "join", table: code, identity: {token: h.who[ph[s]].token}, claim: "table-claim-0000000" + ph[s]}); keys.push(a.frames[0].key); } for(const s of [0, 1]) await h.go({op: "sit", table: code, seat: s, key: keys[s], pk: sk[s].pk});
  const sign = sk.map(k => HD.signer(k.jwk)), word = async (s, i, m) => ({m, g: await sign[s](P.text(code, s, i, m))}), say = async (s, l, have) => h.go({op: "say", table: code, seat: s, key: keys[s], words: [0, 1].map(x => x === s ? {from: 0, ws: l} : {from: have || 0, ws: []})});
  const hero = [g.first, 1 - g.first].map(x => g.heroes[x]), hi = async r => [await word(0, 0, L.hello(0, "b1", true, r))];
  assert.equal((await say(0, await hi(L.RANKED_RULES))).refused, "bad-word", "the draft's sheet"); const good = await hi(L.CUP_RULES); assert.ok((await say(0, good)).ok); assert.equal((await say(0, good.concat([await word(0, 1, L.hero(0, HEROES.find(x => x !== hero[0])))]))).refused, "bad-word", "a hero the bracket did not give"); assert.ok((await say(0, good.concat([await word(0, 1, L.hero(0, hero[0]))]))).ok);
  assert.equal(L.ranksTo(L.CUP_RULES), false); assert.equal(L.ranksTo(L.CUP_RULES, true), true); assert.equal(L.ranksTo(L.RANKED_RULES, true), false);
});
test("a stranger's words: whatever is sent to a ranked room, it answers in words and stays whole", async () => {
  const h = await begun(hall({seed: "strange"}), 4), bits = [null, 0, -1, 1e9, "x", {}, [], "ready", "claim", true, 3, "__proto__"], pick = () => bits[Math.floor(h.rnd() * bits.length)], ks = ["ban", "pick", "choice", "end", "here", "claim", "put", "rule", "ready", pick()];
  for(let i = 0; i < 400; i++){ const w = {k: ks[Math.floor(h.rnd() * ks.length)], x: pick(), n: pick(), i: pick(), win: pick(), at: pick(), who: pick()}, q = i % 3 ? {do: "say", ...h.me(i % 4), w} : {do: ["enter", "sit", "start", "look"][i % 4], cup: h.who[0].cup, seat: pick(), key: pick(), claim: pick(), identity: pick(), name: pick()}; const a = await h.cup(q); assert.equal(typeof a.ok, "boolean"); assert.notEqual(a.refused, "internal", JSON.stringify([q, a, h.logs.map(String)])); }
  assert.ok(h.row().chairs.slice(0, 4).every(Boolean)); assert.equal((await h.cup({do: "sit", cup: h.who[0].cup, name: "X", claim: "claim-of-phone-777"})).refused, "ranked");
});
