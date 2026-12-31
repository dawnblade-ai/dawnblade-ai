/* cuproom.test.js — A TOURNAMENT BETWEEN PEOPLE, the server's half (server/cuproom.js, B10): the room over the fake store and bus, by many phones at once.
   Nothing here sleeps: the clock is the drill's own. */
const test = require("node:test"), assert = require("node:assert/strict");
const F = require("./helpers/serverfakes.js"), R = require("../server/cuproom.js"), C = require("../engine/cup.js"), SHA = require("../engine/sha256.js"), RNG = require("../engine/rng.js");
const HEROES = require("../data/matchups.js").heroes;

function hall(o){
  o = o || {}; const st = F.memStore(), bus = F.memBus(), t = {now: 1e6}, logs = []; let r = RNG.make(o.seed || "hall"), codes = 0;
  const rnd = () => { const x = RNG.next(r); r = x.rng; return x.v; };
  const deps = {store: o.lag ? F.lagged(st) : st, broadcast: o.lag ? F.laggedBus(bus).broadcast : bus.broadcast, now: () => t.now, rand: () => rnd, heroes: o.heroes || HEROES, log: e => logs.push(e)};
  const go = async q => JSON.parse(JSON.stringify(await R.handle({op: "cup", v: R.V, ...JSON.parse(JSON.stringify(q))}, deps, {newId: () => "CODE" + String.fromCharCode(65 + codes++)})));
  /* `people` phones in a room for n; each keeps what it was told */
  const fill = async (n, people, x) => { const a = await go({do: "open", n, name: "P0", claim: "claim-of-phone-000", ...x}); assert.ok(a.ok, JSON.stringify(a)); const ph = [a];
    for(let i = 1; i < people; i++){ const b = await go({do: "sit", cup: a.cup, name: "P" + i, claim: "claim-of-phone-00" + i}); assert.ok(b.ok, JSON.stringify(b)); ph.push(b); }
    const me = i => ({cup: a.cup, seat: ph[i].seat, key: ph[i].key}); return {code: a.cup, ph, me, say: (i, w) => go({do: "say", ...me(i), w}), look: i => go({do: "look", ...me(i)}), start: i => go({do: "start", ...me(i || 0)}), row: () => st.row(R.rowId(a.cup)), pushes: () => bus.log.filter(e => true)}; };
  return {st, bus, t, go, fill, rnd, logs};
}
const ROOM = ["cup", "n", "host", "secs", "chairs", "state", "near", "left", "over"];   /* all that everybody is told: a new key is a decision */
const pickOf = (rnd, l) => l[Math.floor(rnd() * l.length)];
/* every person says what it owes, in an order chance makes, until the bracket stands */
async function draft(h, c, people, seen){
  for(let i = 0; i < 80; i++){
    const s = c.row().cup, st = C.stepOf(s), owe = C.waitingOn(s).filter(x => x < people); if(st.k === "play" || st.k === "done") return s;
    assert.ok(owe.length, "nobody to say anything at " + st.k); const x = pickOf(h.rnd, owe), can = C.legal(s, x), a = pickOf(h.rnd, can), b = pickOf(h.rnd, can.filter(y => y !== a));
    const w = st.k === "pick" ? {k: "pick", n: s.picks.length, x: st.take === 2 ? [a, b] : [a]} : {k: st.k, x: a}, r = await c.say(x, w); assert.ok(r.ok, JSON.stringify([w, r])); if(seen) seen(x, w, r);
  }
  throw new Error("the draft never ends");
}

test("a room fills: the first free chair, the same chair for the same phone, and nobody after the start", async () => {
  const h = hall(), c = await h.fill(4, 3), again = await h.go({do: "sit", cup: c.code, name: "P2", claim: "claim-of-phone-002"});
  assert.deepEqual(c.ph.map(p => p.seat), [0, 1, 2]); assert.deepEqual([again.seat, again.key], [2, c.ph[2].key], "an answer that was lost is asked for again");
  assert.deepEqual(again.room.chairs, [{name: "P0", bot: false}, {name: "P1", bot: false}, {name: "P2", bot: false}, null]);
  assert.equal((await c.start(1)).refused, "host"); assert.equal((await c.say(1, {k: "ban", x: null})).refused, "word");
  const s = await c.start(0); assert.ok(s.ok && s.room.state && s.room.chairs[3].bot, "the computer takes the empty chair"); assert.equal(s.room.left, 30000);
  assert.equal((await h.go({do: "sit", cup: c.code, name: "Late", claim: "claim-of-phone-009"})).refused, "begun"); assert.equal((await h.go({do: "sit", cup: c.code, name: "P1", claim: "claim-of-phone-001"})).seat, 1, "but a phone that sat finds its chair");
  const full = await h.fill(4, 4, {claim: "claim-of-phone-000"}); assert.equal((await h.go({do: "sit", cup: full.code, name: "Fifth", claim: "claim-of-phone-005"})).refused, "full");
});
test("nobody speaks for another chair, and a room is not a table", async () => {
  const h = hall(), c = await h.fill(4, 4); await c.start(); const key = c.ph[1].key;
  for(const bad of [{seat: 0, key}, {seat: 1, key: key.slice(1) + "0"}, {seat: 1}, {seat: 9, key}, {seat: "1", key}]) assert.equal((await h.go({do: "say", cup: c.code, ...bad, w: {k: "ban", x: null}})).refused, "auth", JSON.stringify(bad));
  assert.equal((await h.go({do: "look", cup: "NOBODY", seat: 0, key})).refused, "no-cup"); assert.equal((await h.go({do: "look", cup: c.code, seat: 1, key, v: 2})).refused, "wire");
  const S = require("../server/referee.js"); for(const op of ["join", "resync", "frame"]) assert.equal((await S.handle({op, table: R.rowId(c.code), seat: 1, key}, {store: h.st, broadcast: () => {}, now: () => 1})).ok, false, op);
});
test("what is secret stays secret: no push and no other chair's answer names a ban or a choice before all are in, nor ever the key of a table", async () => {
  const h = hall({seed: "secret"}), c = await h.fill(8, 8); await c.start(); const own = {}, tags = new Set();
  await draft(h, c, 8, (x, w, r) => { if(w.k === "pick") return; own[w.k + x] = w.x; const st = C.stepOf(c.row().cup).k; if(st !== w.k) return;
    assert.deepEqual(r.mine[w.k], {x: w.x}, "my own word is told to me");
    const last = h.bus.log[h.bus.log.length - 1], box = last.payload.frames[0].m.state[w.k === "ban" ? "bans" : "choice"]; assert.ok(box.o.every(e => e == null) && /^[0-9a-f]{64}$/.test(box.c[x]), "others see that I have spoken, not what");
    const sent = JSON.stringify(last.payload), hid = c.row().hid[w.k].filter(Boolean); assert.ok(hid.length && hid.every(e => !sent.includes(e.nonce)), "an opening went out with the seal"); assert.deepEqual(Object.keys(last.payload.frames[0].m), ROOM);
    assert.deepEqual([Object.keys(r), Object.keys(r.room)], [["ok", "ver", "room", "mine"], ROOM]); assert.ok(hid.every(e => e.seat === x || !JSON.stringify(r).includes(e.nonce)), "and none in an answer"); });
  for(let i = 0; i < 8; i++){ const a = await c.look(i); assert.ok(a.mine.table, "everybody has a table"); tags.add(a.mine.table.tag); } assert.equal(tags.size, 4, "one for each two");
  const all = JSON.stringify(h.bus.log), secret = c.row().secret; for(const t of [...tags, secret, ...c.ph.map(p => p.key), "claim-of-phone"]) assert.ok(!all.includes(t), "a push tells what only one chair may know");
  for(let i = 0; i < 8; i++){ const text = JSON.stringify(await c.look(i)); assert.ok(!text.includes(secret) && !text.includes("claim-of") && [...tags].filter(t => text.includes(t)).length === 1 && c.ph.every(p => !text.includes(p.key))); }
  const e = h.bus.log[h.bus.log.length - 1], m = e.payload, to = c.ph.find(p => SHA.seatTopic(R.rowId(c.code), p.seat, p.key) === e.topic); assert.ok(to, "on a chair's own channel"); assert.equal(m.mac, SHA.frameMac(to.key, R.rowId(c.code), to.seat, m.ver, m.frames), "sealed with its key");
});
test("eight phones speak at the same moment, and every word counts", async () => {
  const h = hall({lag: true, seed: "crowd"}), c = await h.fill(8, 8); await c.start(); const s = c.row().cup;
  const r = await Promise.all(c.ph.map((p, i) => c.say(i, {k: "ban", x: i % 3 ? s.pool[i] : null}))); assert.ok(r.every(x => x.ok), JSON.stringify(r.filter(x => !x.ok))); assert.ok(h.st.conflicts > 0, "they really met");
  const now = c.row().cup; assert.equal(C.stepOf(now).k, "pick"); assert.deepEqual(now.bans.o.map(e => e.x), c.ph.map((p, i) => i % 3 ? s.pool[i] : null));
  const twice = await Promise.all([1, 2, 3].map(() => c.say(now.order[0], {k: "pick", n: 0, x: C.legal(now, now.order[0]).slice(0, 2)}))); assert.ok(twice.every(x => x.ok) && c.row().cup.picks.length === 1, "one word said three times is one word");
});
test("a whole evening, people and computers mixed, 4 and 8: one champion, whoever speaks first", async () => {
  for(const [n, people, seed] of [[4, 4, "a"], [4, 1, "b"], [8, 5, "c"], [8, 8, "d"], [8, 2, "e"]]){
    const h = hall({seed}), c = await h.fill(n, people); await c.start(); await draft(h, c, people); let k = 0;
    for(; k < 60; k++){ const s = c.row().cup, live = C.bracket(s).filter(g => g.live); if(!live.length) break; const g = pickOf(h.rnd, live), ps = g.seats.filter(x => x < people), win = pickOf(h.rnd, g.seats), w = {k: "end", i: g.i, n: g.try, win, turn: 9, life: [3, 0], how: "life"};
      if(!ps.length){ assert.ok((await c.say(0, w)).ok, "two computers: anybody who watched may say it"); assert.equal(C.bracket(c.row().cup)[g.i].win, win); continue; }
      if(ps.length === 1){ assert.ok((await c.say(ps[0], w)).ok); assert.equal(C.bracket(c.row().cup)[g.i].win, win, "the computer has no phone: its player's word is enough"); continue; }
      assert.ok((await c.say(win, w)).ok); assert.equal(C.bracket(c.row().cup)[g.i].how, null, "I won, says one: not enough"); assert.ok((await c.say(g.seats.find(x => x !== win), w)).ok); assert.equal(C.bracket(c.row().cup)[g.i].win, win); }
    const e = await c.look(0); assert.ok(e.room.over && C.champion(e.room.state) != null, n + "/" + people); assert.equal(e.mine.table, undefined); assert.deepEqual(h.logs, []);
  }
});
test("the clock is the server's: whoever asks after the time finds that the word was said; without a clock nobody is hurried", async () => {
  const h = hall({seed: "late"}), c = await h.fill(4, 3); await c.start(); await c.say(0, {k: "ban", x: "prism"});
  h.t.now += 30000 + R.GRACE; assert.equal(C.stepOf((await c.look(0)).room.state).k, "ban", "not a moment early"); h.t.now += 1; const a = await c.look(0); assert.equal(C.stepOf(a.room.state).k, "pick", "the time was up");
  assert.deepEqual([0, 1, 2].map(i => a.room.state.bans.o[i].x), ["prism", null, null], "whoever said nothing bans nobody"); assert.ok(a.room.left > 29000 && a.room.left <= 30000 + 4 * R.BREATH, "a new step, a whole time: " + a.room.left);
  for(let i = 0; i < 30 && C.stepOf(c.row().cup).k !== "play"; i++){ h.t.now += 60000; assert.ok((await c.look(1)).ok); } const s = c.row().cup; assert.equal(C.stepOf(s).k, "play", "a room of sleepers comes to its bracket"); assert.ok(s.picks.filter(p => p.seat < 3).every(p => p.auto === 1) && s.picks.filter(p => p.seat === 3).every(p => !p.auto));
  const q = hall({seed: "slow"}), d = await q.fill(4, 4, {secs: 0}); await d.start(); q.t.now += 9e6; assert.equal((await d.look(2)).room.left, null); assert.equal(C.stepOf(d.row().cup).k, "ban");
});
test("how a game ended: two agree, or one says I lost; where they do not agree the host says; nobody else is asked", async () => {
  const h = hall({seed: "ends"}), c = await h.fill(4, 4); await c.start(); await draft(h, c, 4); const g = () => C.bracket(c.row().cup), [a, b] = g()[0].seats, other = g()[1].seats, w = win => ({k: "end", i: 0, n: 0, win});
  const tag = async i => (await c.look(i)).mine.table; const t0 = await tag(a); assert.deepEqual(t0, await tag(b)); assert.ok([a, b].includes(t0.host)); assert.notEqual(t0.tag, (await tag(other[0])).tag);
  assert.equal((await c.say(other[0], w(a))).refused, "word", "not your game"); await c.say(a, w(a)); await c.say(b, w(b)); assert.equal(g()[0].how, null, "each says I won");
  const wrong = c.ph.findIndex((p, i) => i !== 0); assert.equal((await c.say(wrong, {k: "rule", i: 0, n: 0, win: a})).refused, "host"); assert.ok((await c.say(0, {k: "rule", i: 0, n: 0, win: null})).ok); assert.equal(g()[0].try, 1, "the host has it played again");
  const t1 = await tag(a); assert.ok(t1.n === 1 && t1.tag !== t0.tag, "at another table"); assert.ok((await c.say(b, {k: "end", i: 0, n: 1, win: a})).ok); assert.equal(g()[0].win, a, "I lost: enough"); assert.equal(await tag(a), undefined, "until the other game is over");
});
test("a table is sat down at: both are told, the line is said to stand, and whoever waits alone for three minutes goes through", async () => {
  const h = hall({seed: "near"}), c = await h.fill(4, 4); await c.start(); await draft(h, c, 4); const [a, b] = C.bracket(c.row().cup)[0].seats, other = C.bracket(c.row().cup)[1].seats[0], at = (i, k, n) => c.say(i, {k: "here", i: 0, n: n || 0, at: k}), near = async () => (await c.look(other)).room.near;
  assert.deepEqual(await near(), {}); assert.equal((await c.look(a)).mine.table.wait, null, "nobody waits yet"); const r = await at(a, 1); assert.deepEqual([r.room.near, r.mine.table.wait], [{0: [1, 0]}, R.WAIT]);
  assert.equal((await at(other, 1)).refused, "word", "not your table"); assert.equal((await at(a, 1, 1)).refused, "word"); assert.equal((await at(a, 3)).refused, "bad-request");
  h.t.now += R.WAIT - 1; assert.equal((await c.say(a, {k: "claim", i: 0, n: 0})).refused, "early"); await at(b, 1); h.t.now += 9e5; assert.equal((await c.say(a, {k: "claim", i: 0, n: 0})).refused, "early", "they sit there"); assert.equal((await c.look(a)).mine.table.wait, null);
  await at(a, 2); assert.deepEqual(await near(), {0: [2, 1]}, "the line stands: they may call"); await at(b, 0); assert.equal((await c.look(a)).mine.table.wait, R.WAIT, "they got up: a whole wait again"); assert.equal((await c.say(b, {k: "claim", i: 0, n: 0})).refused, "early", "nobody claims a table they do not sit at");
  h.t.now += R.WAIT; assert.ok((await c.say(a, {k: "claim", i: 0, n: 0})).ok); const g = C.bracket(c.row().cup)[0]; assert.deepEqual([g.win, g.how], [a, "away"]); assert.deepEqual(await near(), {}, "a table that is over is empty");
  /* a draw: the next try is another table, and nobody sits there yet */
  const [x, y] = C.bracket(c.row().cup)[1].seats, z = {k: "here", i: 1, n: 0, at: 1}; await c.say(x, z); for(const i of [x, y]) await c.say(i, {k: "end", i: 1, n: 0, win: null}); assert.deepEqual((await c.look(a)).room.near, {}); assert.equal((await c.say(x, z)).refused, "word");
});
test("a host whose phone died holds nobody up: after three minutes of silence anybody may do what only the host could; a host who is heard keeps it, and that is news to nobody", async () => {
  const h = hall({seed: "gone"}), c = await h.fill(4, 3), lead = async i => (await c.look(i)).mine.lead; assert.deepEqual([await lead(0), await lead(1)], [true, undefined]);
  h.t.now += R.WAIT - 1000; assert.equal((await c.start(1)).refused, "host"); const sent = h.bus.log.length, ver = (await c.look(0)).ver; assert.equal(h.bus.log.length, sent, "nobody is told that the host was heard"); assert.equal((await c.look(0)).ver, ver, "and it is written down once a minute at most");
  h.t.now += R.WAIT - 1000; assert.equal((await c.start(1)).refused, "host", "the host was heard"); h.t.now += 2000; assert.equal(await lead(1), true); assert.ok((await c.start(1)).ok, "somebody else begins"); assert.equal(c.row().host, 0, "it is still their tournament");
  await draft(h, c, 3); const g = () => C.bracket(c.row().cup), bot = g().find(x => x.seats && x.seats.includes(3)); await c.look(0); const w = {k: "rule", i: bot.i, n: 0, win: 3, how: "forfeit"}; assert.equal((await c.say(1, w)).refused, "host", "the host is back"); h.t.now += R.WAIT + 1; assert.ok((await c.say(1, w)).ok); assert.deepEqual([g()[bot.i].win, g()[bot.i].how], [3, "forfeit"]);
  assert.ok((await c.say(1, {k: "put", who: 0})).ok); assert.equal(c.row().host, 1); assert.equal(await lead(2), undefined, "a new host has the whole time before them");
});
test("leaving: before the start the chair is free again and the next one is host; afterwards the others go on; the last one shuts the room", async () => {
  const h = hall({seed: "leave"}), c = await h.fill(4, 3); assert.ok((await c.say(0, {k: "out"})).ok); assert.equal(c.row().host, 1); assert.equal(c.row().chairs[0], null); assert.equal((await c.look(0)).refused, "auth");
  assert.equal((await h.go({do: "sit", cup: c.code, name: "New", claim: "claim-of-phone-007"})).seat, 0); assert.ok((await c.start(1)).ok);
  assert.equal((await c.say(2, {k: "put", who: 1})).refused, "host"); assert.equal((await c.say(1, {k: "put", who: 1})).refused, "bad-request"); assert.ok((await c.say(1, {k: "put", who: 0})).ok); assert.ok(c.row().cup.out[0]);
  assert.ok((await c.say(1, {k: "out"})).ok); assert.equal(c.row().host, 2); const s = await c.look(2); assert.ok(s.ok && !s.room.over); assert.ok((await c.say(2, {k: "out"})).ok); assert.equal((await c.look(2)).refused, "no-cup", "nobody is left");
});
test("a stranger's words: whatever is sent, the room answers in words, stays whole and gives nothing away", async () => {
  const h = hall({seed: "junk"}), c = await h.fill(4, 4); await c.start(); const junk = [null, 0, "x", [], {}, {k: "ban"}, {k: "ban", x: "nobody"}, {k: "ban", x: ["kayo"]}, {k: "pick", n: 0, x: ["kayo", "kayo"]}, {k: "pick", n: 99, x: null}, {k: "choice", x: "kayo"}, {k: "end", i: 0, n: 0, win: 0}, {k: "end", i: -1}, {k: "end", i: 2, n: 0, win: 9, life: "x"},
    {k: "rule", i: 0, n: 0, win: 77}, {k: "put", who: "1"}, {k: "put", who: 99}, {k: "seal", at: "ban", c: "0".repeat(64)}, {k: "open"}, {k: "__proto__"}, {k: "here"}, {k: "here", i: 0, n: 0, at: "1"}, {k: "claim", i: 0, n: 0}, {k: "claim"}];
  const walk = async () => { const was = JSON.stringify(c.row()); for(const w of junk) for(const i of [0, 1]){ const r = await c.say(i, w); assert.ok(r.ok || /^(word|bad-request|host)$/.test(r.refused), JSON.stringify([w, r])); if(!r.ok) assert.ok(!r.room, "a refusal carries nothing"); } assert.equal(JSON.stringify(c.row()), was, "and nothing moved"); };
  await walk(); await draft(h, c, 4); junk.splice(11, 1); await walk();
  for(const q of [{do: "open", n: 5, name: "A", claim: "claim-of-phone-000"}, {do: "open", n: 4, name: "", claim: "claim-of-phone-000"}, {do: "open", n: 4, name: "A".repeat(25), claim: "claim-of-phone-000"}, {do: "open", n: 4, name: "A", claim: "short"}, {do: "open", n: 4, name: "A", claim: "claim-of-phone-000", secs: 3}, {do: "sit", cup: "../x", name: "A", claim: "claim-of-phone-000"}, {do: "dance", cup: c.code}, {}]) assert.equal((await h.go(q)).refused, "bad-request", JSON.stringify(q));
  assert.equal((await h.go({do: "open", n: 8, name: "A", claim: "claim-of-phone-000", bar: HEROES.slice(0, 7)})).refused, "few", "a pool that cannot last");
});
