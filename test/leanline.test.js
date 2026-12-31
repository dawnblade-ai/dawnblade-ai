/* test/leanline.test.js — A RANKED GAME SURVIVES A LOST LINE AND A PAGE THE PHONE THREW AWAY (B4c; ui/line.js, ui/friend.js, ui/settle.js `lone`; docs/MULTIPLAYER.md "B4c as
   built"). Two page sessions, each with a storage of its own, on the real server in this process (test/helpers/servertransport.js) and a rendezvous that can be cut. */
const test = require("node:test"), assert = require("node:assert/strict");
const S = require("../ui/session.js"), FR = require("../ui/friend.js"), {loadData} = require("./helpers/extract.js"), G = require("./helpers/judgetable.js"), F = require("./helpers/serverfakes.js");
const {makeWorld} = require("./helpers/servertransport.js"), {FAST} = require("./helpers/serverphone.js"), {dealLikeThePage} = require("./helpers/pagedeal.js"), {fakePeerLib} = require("./helpers/fakepeer.js"), {fakeBus} = require("./helpers/fakebus.js");
const env0 = {...loadData(), DAWN_POOL: require("../data/pool.js"), DawnParley: require("../engine/parley.js"), DawnUIParley: require("../ui/parley.js"), DawnHouse: require("../engine/house.js"), DawnDraft: require("../engine/draft.js"), DawnUISettle: require("../ui/settle.js"), DawnUILine: require("../ui/line.js"), DawnUIRope: require("../ui/rope.js"), DawnUIPair: require("../ui/pair.js"), DawnUIFriend: FR};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire",
  DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps", DawnClock: "clock", DawnHeads: "heads", DawnPipe: "pipe"})) env0[k] = require("../engine/" + f + ".js");
const SP = env0.DawnSparring, K = env0.DawnClock, PI = env0.DawnPipe, nap = ms => new Promise(r => setTimeout(r, ms));
const LINE = {beat: 40, quiet: 400, wake: 60, dial: 10, cap: 40, hello: 400, pipe: 100}, JUDGE = {every: 10, soon: 60, back: 400, lag: 300, tell: 100, step: 200};
const until = async (f, m) => { for(let i = 0; i < 1200; i++){ if(f()) return; await nap(5); } assert.fail(typeof m === "function" ? m() : m); };

/* o: spot (1 = the server replays every record), judge (its own numbers), more (each phone's env), Peer, tune (settle's) */
async function ranked(tag, o){
  o = o || {}; const c = {t: 1e6}, world = makeWorld({seedKey: "line|" + tag, build: "line", deal: spec => dealLikeThePage(spec, 0, {askPitch: [true, true]})}), idp = F.memIdentity(), rat = F.withRatings();
  world.deps.identify = t => idp.identify(t); world.deps.rename = (p, n, f) => idp.rename(p, n, f); Object.assign(world.deps, rat.deps()); world.deps.recordSpot = o.spot == null ? 1 : o.spot;
  if(o.judge){ world.deps.now = () => Date.now(); world.deps.judge = {GAP: 0, GAP_LATE: 0, CALLS: 1000, ...o.judge}; }
  const pl = (id, name) => { const tok = idp.issue(id); idp.rename(id, name, world.server.nameFold(name)); return tok; }, toks = [pl("P-alpha", "Alpha One"), pl("P-bravo", "Bravo Two")];
  const made = await world.transport("creator").post({op: "create", identity: {token: toks[0]}, ranked: true, lean: true}), Peer = o.Peer || fakePeerLib(); assert.ok(made.ok, JSON.stringify(made));
  const phone = i => { const m = new Map(), ls = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }}, on = [];
    const P = {m, on, env: {...env0, localStorage: ls, sessionStorage: ls, addEventListener: (t, f) => { if(t === "storage") on.push(f); }, removeEventListener(){}, ...(o.more || {})}, slot: () => FR.kept(P.env, true)};
    P.open = back => { const r = back ? P.slot() : null; if(back) assert.ok(r, "the ranked game is kept on this phone");
      P.s = S.openNetworked({how: "lean-join", code: made.table, hero: ["viserai", "bravo"][i], build: "line", transport: world.transport("p" + i), identity: {token: async () => { P.signed = (P.signed || 0) + 1; return toks[i]; }}, sleep: FAST.sleep, tune: FAST.tune, lineTune: LINE,
        Peer, rand: r ? undefined : G.seeded("line|" + i), throwPick: () => ["rock", "scissors"][i], dialMs: 5, wall: () => c.t, every: () => 0, judge: {...JUDGE, ...(o.tune || {})}, line: () => FR.pipe(P.env), ...(o.open || {}), ...(r ? {resume: r} : {})}, P.env); return P.s.start(); };
    return P; };
  const A = phone(0), B = phone(1), row = () => world.row(made.table); await A.open(); await B.open();
  if(o.early) return {A, B, world, row, code: made.table, rat, end(){ A.s.dispose(); B.s.dispose(); }};
  await until(() => A.s.state() && B.s.state() || A.s.phase() === "fault" || B.s.phase() === "fault", () => "never dealt: " + A.s.phase() + "/" + B.s.phase());
  assert.deepEqual([A.s.phase(), B.s.phase()], ["playing", "playing"], JSON.stringify([A.s.fault(), B.s.fault()]));
  const T = {A, B, c, world, row, code: made.table, Peer, toks,
    calls: () => world.posts.filter(p => p.op === "call" && p.at !== undefined).length,
    level: () => { const a = A.s.session(), b = B.s.session(); return a.seq() === b.seq() && !a.pending() && !b.pending() && a.status() === "ready" && b.status() === "ready"; },
    lined: () => T.level() && A.s.link() === "connected" && B.s.link() === "connected",
    step(p){ const st = p.s.state(), a = st && !st.over && !p.s.session().pending() && SP.act(st, p.s.seat, {search: false}); return a ? p.s.submit(a) == null : false; },
    async play(n){ let k = 0; for(let i = 0; i < n; i++){ await until(T.level, () => "the phones never agreed: " + T.say()); if(A.s.state().over) break; const p = A.s.holder() === 0 ? A : B; assert.ok(T.step(p), T.say()); k++; } await until(T.level, () => T.say()); assert.equal(A.s.session().hash(), B.s.session().hash()); return k; },
    async turnOf(seat){ for(let i = 0; i < 200 && (A.s.holder() !== seat || A.s.state().phase !== "action" || A.s.state().pending || A.s.state().prompt); i++) await T.play(1); assert.equal(A.s.holder(), seat); },
    say: () => JSON.stringify({seq: [A, B].map(p => p.s.session() && [p.s.session().seq(), p.s.session().status(), p.s.session().pending(), p.s.link()]), court: row().court && {...row().court, posts: 0}, ev: [A, B].map(p => p.s.events().slice(-5)), err: world.errors.slice(0, 2).map(String)}),
    odd: () => A.s.events().concat(B.s.events()).filter(e => /^(refused|fault|desync|diverged|judge-parted|start-mismatch|bad-head|clock-fault)$/.test(e.t)),
    async settled(){ await until(() => row().result || row().disputed, () => "never settled: " + T.say()); return row().result; },
    end(){ A.s.dispose(); B.s.dispose(); }};
  return T;
}

test("a dropped line comes back by itself: the step that was out lands, no button is asked for, and the judge is not called", async () => {
  const T = await ranked("drop"), {A, B, Peer} = T;
  try {
    assert.ok(await T.play(10) >= 6); await T.turnOf(0); const seq = B.s.session().seq();
    Peer.cut(); assert.deepEqual([A.s.link(), B.s.link()], ["reconnecting", "reconnecting"]); assert.ok(T.step(A), "the host moves while alone"); assert.equal(A.s.session().seq(), seq);
    assert.ok(!A.s.away() && !B.s.away(), "nothing covers a ranked table");
    await until(() => T.lined() && A.s.session().seq() > seq, () => "the held step lands: " + T.say()); await T.play(8);
    for(let i = 0; i < 5; i++){ await T.play(3); Peer.cut(); if(!A.s.state().over) T.step(A.s.holder() === 0 ? A : B); await until(T.lined, () => "cut " + i + ": " + T.say()); }
    assert.equal(T.calls(), 0, "the judge was called"); assert.deepEqual(T.odd(), []);
  } finally { T.end(); }
});

test("the page itself is gone (the host's, the friend's, both): the kept game goes on where it stood, its seat claimed with its own key, and the server settles it", async () => {
  const T = await ranked("page"), {A, B} = T;
  try {
    await T.play(9); const signed = [A.signed, B.signed];
    for(const who of [[A], [B], [A, B]]){
      const hash = A.s.session().hash(), seq = A.s.session().seq(), hand = who[0].s.view().sides[who[0].s.seat].hand.map(c => c.name);
      who.forEach(p => p.s.dispose()); await Promise.all(who.map(p => p.open(true)));
      assert.equal(who[0].s.phase(), "playing", "the game stands before the line does"); assert.equal(who[0].s.past().length, seq);
      await until(T.lined, () => "the line finds the other phone: " + T.say()); assert.deepEqual([A.s.session().hash(), A.s.session().seq()], [hash, seq]);
      assert.deepEqual(who[0].s.view().sides[who[0].s.seat].hand.map(c => c.name), hand, "the same hand"); assert.ok(await T.play(6) >= 2);
    }
    assert.deepEqual([A.signed, B.signed], signed, "nobody signs in again: the seat's key holds the chair"); assert.equal(T.calls(), 0, "the judge was called");
    await T.turnOf(1); assert.equal(B.s.submit({t: "concede"}), null); const r = await T.settled();
    assert.deepEqual([r.winner, r.how, T.row().audit], [0, "concession", {checked: true, failed: []}]);
    await until(() => !A.slot() && !B.slot(), "a settled game is not offered again"); assert.deepEqual(T.odd(), []);
  } finally { T.end(); }
});

test("the slot: it stands beside a friend's game, never enters a backup, and a second window takes the game while the first lets go of the server too", async () => {
  const T = await ranked("slot"), {A, B} = T;
  try {
    await T.play(4); const o = A.slot(); assert.ok(o.deckSeed && o.srv.key && o.key && o.code === T.code && o.net.log.length); assert.equal(FR.read(A.env).code, T.code);
    A.env.localStorage.setItem(FR.KEY, JSON.stringify({...o, code: "ABCD", srv: undefined})); assert.equal(FR.kept(A.env, false).code, "ABCD"); assert.equal(FR.read(A.env).code, T.code, "the game whose clock runs is offered first");
    FR.clear(A.env, false); assert.ok(A.slot(), "clearing one leaves the other");
    const keys = [...A.m.keys()], kept = require("../ui/backup.js").kept({length: keys.length, key: i => keys[i], getItem: k => A.m.get(k)}); assert.ok(!JSON.stringify(kept).includes(o.deckSeed) && !JSON.stringify(kept).includes(o.srv.key));
    assert.ok(!/srv\./.test(keys.join(" ")), "and the title's list of refereed seats never holds it: " + keys);
    FR.mark(A.env, T.code); assert.equal(FR.straight(A.env, null).code, T.code); FR.mark(A.env, null); assert.equal(FR.straight(A.env, T.code), null, "a link's code is a friend's, never this");
    await T.turnOf(1); const first = B.s, on = B.on.slice(), n = () => T.world.posts.length; await B.open(true); on.forEach(f => f({key: FR.keyOf(true), newValue: "x"}));
    assert.equal(first.stuck(), "elsewhere"); assert.ok(first.away()); const n0 = n(); assert.equal(first.session().submit(SP.act(first.state(), 1, {search: false})), null); await nap(300); assert.equal(n(), n0, "the older window still talks to the server"); first.dispose();
    await until(T.lined, () => "the new window has the game: " + T.say()); assert.ok(await T.play(3) >= 1);
  } finally { T.end(); }
});

test("a game the judge ended while the page was gone is told as ended the moment the table listens, with the rating's move, and is offered no more", async () => {
  const T = await ranked("ended", {judge: {TOTAL: 400}, tune: {slack: 0, limit: .1}}), {A, B, c} = T;
  try {
    await T.play(6); await T.turnOf(1); B.s.dispose(); assert.ok(B.slot());
    for(let i = 0; i < 600 && !T.row().result; i++){ c.t += 100; await nap(5); }
    assert.deepEqual([T.row().result.winner, T.row().result.how], [0, "forfeit"]);
    await B.open(true); const heard = []; assert.equal(B.s.phase(), "playing", "the way back leads to the table"); B.s.subscribe(g => heard.push(g.over)); await nap(5);
    assert.deepEqual([heard, B.s.phase(), B.s.holder()], [[{winner: 0, how: "forfeit"}], "ended", null]); assert.match(B.s.submit({t: "pass"}), /over/);
    assert.ok(B.s.channel().rank().result.change[1].to < 1200, "the end screen has its numbers"); assert.equal(B.slot(), null); assert.equal(A.slot(), null);
  } finally { T.end(); }
});

test("the other phone is gone for good: a page that came back alone waits its time, plays on through the judge, and wins by the silence", async () => {
  const T = await ranked("alone", {judge: {TOTAL: 700}}), {A, B} = T;
  try {
    await T.play(6); await T.turnOf(1); B.s.dispose(); A.s.dispose(); await B.open(true);      /* the guest is back; the host never is */
    assert.match(B.s.submit(SP.act(B.s.state(), 1, {search: false})), /^session is/, "it may have lost moves the host holds: not at once");
    await until(() => T.step(B), () => "it is let go: " + T.say()); assert.ok(B.s.events().some(e => e.t === "alone"));
    await until(() => { T.step(B); return T.row().result; }, () => "the judge never ended it: " + T.say()); assert.deepEqual([T.row().result.winner, T.row().result.how], [1, "forfeit"]);
  } finally { T.end(); }
});

test("a page that comes back with moves missing is given them before it may play: no second story is ever signed", async () => {
  const T = await ranked("lost", {judge: {TOTAL: 60000}}), {A, B} = T;
  try {
    for(const p of [A, B]){
      await T.play(7); await T.turnOf(p.s.seat); const old = p.m.get(FR.keyOf(true)); assert.ok(T.step(p)); const o = p === A ? B : A;
      /* signed for, as below: a move nobody signed may be taken back (net.js `returned`), and a busy machine closed the page before the signature had crossed */
      await until(() => T.level() && (o.s.session().proof().head || {}).n === o.s.session().seq(), "played, and signed for"); const seq = A.s.session().seq(), hash = A.s.session().hash();
      p.s.dispose(); p.m.set(FR.keyOf(true), old); await p.open(true); assert.ok(p.s.session().seq() < seq, "the phone's last write was lost");
      await until(T.lined, () => "caught up: " + T.say()); assert.deepEqual([p.s.session().seq(), p.s.session().hash()], [seq, hash]);
    }
    /* and with no line to ask on: the judge's word tells it that moves are missing. It is never let go to make one twice; the line, when it is back, brings them */
    await T.play(5); await T.turnOf(0); const old = A.m.get(FR.keyOf(true)); assert.ok(T.step(A)); await until(() => T.level() && (B.s.session().proof().head || {}).n === B.s.session().seq(), "played, and signed for"); const seq = B.s.session().seq(), hash = B.s.session().hash(); A.s.dispose(); T.Peer.off = true;
    A.m.set(FR.keyOf(true), old); await A.open(true); assert.ok(A.s.session().seq() < seq); await until(() => A.s.events().some(e => e.t === "judge-parted"), () => "it is told: " + T.say());
    await nap(JUDGE.back + 300); assert.ok(!A.s.events().some(e => e.t === "alone"), "it was let go before it had them: " + T.say()); assert.match(A.s.submit(SP.act(A.s.state(), 0, {search: false}) || {t: "pass"}), /^session is/);
    T.Peer.off = false; await until(T.lined, () => "the line brings them: " + T.say()); assert.deepEqual([A.s.session().seq(), A.s.session().hash()], [seq, hash]); assert.ok(await T.play(6) >= 2);
    assert.ok(!T.row().result && !T.row().disputed); assert.deepEqual(T.odd().map(e => e.t).filter(t => t !== "judge-parted"), []);
  } finally { T.end(); }
});

test("a line cut in the middle of a step: the other phone finishes it through the judge, the line comes back first, and it is one game", async () => {
  const T = await ranked("mid", {judge: {TOTAL: 60000}}), {A, B, Peer} = T;
  try {
    /* a step of the host's that the guest then answers: both are out when the line comes back */
    const answers = () => { const st = A.s.state(), a = A.s.holder() === 0 && SP.act(st, 0, {search: false}), r = a && env0.DawnJudge.reduce(st, a, 0), c = r && !r.error && !r.state.over && K.openClock(r.state, {}); return !!(c && c.now && c.now.seat === 1); };
    await T.play(4); for(let i = 0; i < 80 && !answers(); i++) await T.play(1); assert.ok(answers()); const seq = A.s.session().seq(), ear = A.s.session().hear; A.s.session().hear = () => null;      /* the host is not told by the judge: only the line can */
    Peer.off = true; Peer.cut(); assert.ok(T.step(A)); await until(() => B.s.session().seq() === seq + 1, () => "the guest finishes the host's step: " + T.say()); const h = B.s.session().hash();
    assert.equal(A.s.session().seq(), seq); assert.ok(T.step(B)); assert.ok(B.s.session().pending()); Peer.off = false; await until(T.lined, () => "one game again: " + T.say());
    assert.equal(A.s.session().log()[seq].h, h, "the host took its own step back as the guest finished it"); assert.ok(A.s.session().seq() >= seq + 2, "and the guest's own next step was not lost");
    A.s.session().hear = ear; await T.play(8); assert.deepEqual(T.odd(), []);
  } finally { T.end(); }
});

test("the last move, then the page died: the slot stands until the SERVER has settled the game, and the way back opens the deck", async () => {
  const T = await ranked("last"), {A, B} = T;
  try {
    await T.play(8); const real = env0.DawnLobby.deckReveal; await T.turnOf(1);
    /* the winner's page dies before its deck is opened */
    /* closed in the very step that ends the game on it: polled for, a stalled machine let the server settle first, and the slot was gone already */
    let died = false; A.s.subscribe(g => { if(g.over && !died){ died = true; A.s.dispose(); } }); assert.equal(B.s.submit({t: "concede"}), null); await until(() => died, "over on both");
    assert.ok(real && A.slot(), "a game that is over but not settled is still kept"); A.s.forget(); assert.ok(A.slot(), "leaving the result does not drop it either");
    await A.open(true); const heard = []; A.s.subscribe(g => heard.push(g.over && g.over.how)); const r = await T.settled(); assert.deepEqual([r.winner, r.how], [0, "concession"]); assert.equal(heard[0], "concession");
    await until(() => !A.slot() && !B.slot(), "and then it goes");
  } finally { T.end(); }
});

test("the clock runs while the page is gone: four minutes away cost one default and no more", async () => {
  const T = await ranked("away"), {A, B, c} = T;
  try {
    await T.play(4); await T.turnOf(1); const n = A.s.session().clock().n, seq = A.s.session().seq(); B.s.dispose(); c.t += 240e3; await B.open(true); await until(T.lined, () => T.say());
    const said = []; B.s.timer.onSay(x => said.push(x.kind)); assert.ok(B.s.session().ms() >= 239e3, "the time away counts: " + B.s.session().ms());
    assert.match(B.s.submit(SP.act(B.s.state(), 1, {search: false})), /time/i, "a move after the rope is late, whoever was away"); for(let i = 0; i < 20; i++){ B.s.timer.look(); A.s.timer.look(); await nap(5); } await until(T.level, "level");
    const k = A.s.session().clock(); assert.equal(k.seats[1].defaults, 1); assert.ok(A.s.session().seq() > seq && k.n > n); assert.deepEqual(said, ["default"]); assert.ok(!A.s.state().over); assert.deepEqual(T.odd(), []);
  } finally { T.end(); }
});

/* PeerJS out of reach altogether: two networks that cannot meet */
const Dead = function(){ const h = {}; this.on = (e, f) => { (h[e] = h[e] || []).push(f); return this; }; this.destroy = () => {}; setTimeout(() => (h.error || []).forEach(f => f({type: "network"})), 0); };
test("two networks that cannot meet: the server hands the two seats, and nobody else, the key of their second pipe; the game plays over it, and a page comes back over it", async () => {
  const bus = fakeBus(), fast = {batch: 2, ack: 10, again: 60, hi: 25, nobody: 200, join: 1000, tick: 200, doubt: 60}, T = await ranked("pipe", {Peer: Dead, more: {SERVER_TABLE: {on: true}, __dawnServerTransport: {channel: bus.channel}, DawnPipe: {...PI, lib: o => PI.lib({...o, tune: fast})}}}), {A, B, world} = T;
  try {
    assert.deepEqual([A.s.channel().via(), B.s.channel().via()], ["pipe", "pipe"]); assert.ok(await T.play(10) >= 6);
    const key = T.row().line; assert.match(key, /^[0-9a-f]{32}$/);
    for(const p of [A, B]){ p.s.dispose(); await p.open(true); await until(T.lined, () => "back over the pipe: " + T.say()); assert.ok(await T.play(4) >= 2); }
    const topics = [...new Set(bus.log.map(e => e.topic))]; assert.ok(topics.includes(PI.topicOf(key)) && topics.length === 2, "the lobby's key, then one of their own: " + topics); assert.equal(bus.log[bus.log.length - 1].topic === PI.topicOf(key), false);
    assert.ok(!/deckSeed|"action"|lobby/.test(bus.log.map(e => e.s).join("")));
    /* who is told: a seat that joins, never a third player, a push, a public answer, or either page's events */
    const idp = await world.transport("x").post({op: "join", table: T.code, claim: "c".repeat(32)}); assert.ok(!idp.ok && !JSON.stringify(idp).includes(key));
    const ask = op => world.transport("x").post({op, table: T.code, seat: 0, key: A.slot().srv.key}), call = await ask("say"); assert.ok(call.ok && !JSON.stringify(call).includes(key)); assert.equal((await ask("call")).refused, "not-dealt", "no clock runs on a game nobody has told the server of (B7c)");
    assert.ok(!JSON.stringify(world.posts).includes(key) && !JSON.stringify([A.s.events(), B.s.events()]).includes(key) && ![A, B].some(p => [...p.m.values()].join("").includes(key)));
    await T.turnOf(0); assert.equal(A.s.submit({t: "concede"}), null); assert.equal((await T.settled()).winner, 1); assert.deepEqual(T.odd(), []);
  } finally { T.end(); }
});

test("a phone whose line answers but never lets it move is not held: it plays on through the judge", async () => {
  const T = await ranked("held", {judge: {TOTAL: 60000}}), {A, B, Peer} = T;
  try {
    await T.play(6); await T.turnOf(1); const a = A.s.session(), real = a.receive; a.receive = m => { if(m && m.t !== "hello") real(m); };      /* the host's page answers no guest that comes back */
    Peer.cut(); await until(() => A.s.link() === "connected" && B.s.link() === "connected", "the line is back"); await nap(20); assert.equal(B.s.session().status(), "handshaking");
    const seq = a.seq(); await until(() => { T.step(B); return a.seq() > seq; }, () => "its step reaches the host by the judge: " + T.say()); assert.ok(!T.row().disputed && !T.row().result);
  } finally { T.end(); }
});

test("the way back says no in words, and only where trying again can help does it offer to", () => {
  for(const why of ["no-table", "auth", "taken", "old-save"]) assert.ok(!FR.refused(why, "K7QM2X", true).again, why); assert.ok(FR.refused("unavailable", "K7QM2X", true).again);
  assert.match(FR.refused("old-save", "K7QM2X", true).text, /ranked/); assert.match(FR.refused("old-save", "K7QM").text, /new table together/);
});

/* ---- BEFORE THE DEAL (B7c; ui/parley.js). The server's half is test/leanparley.test.js, the pages' own tools/ui-ends-drive.js --only ranked ---- */
/* every word of the draft as silence would say it, by whoever is asked */
const DR = env0.DawnLobby && require("../engine/draft.js"), drafts = P => P.forEach(p => { const d = p.s.awaiting() === "draft" && p.s.draft(); if(d) p.s.draftSay(DR.defaultFor(d, p.s.seat, [])); });
const ops = w => w.posts.reduce((m, p) => ({...m, [p.op]: (m[p.op] || 0) + 1}), {});
test("an honest ranked game says little to the server: each phone sits down, commits and records, and nobody asks the judge", async () => {
  const T = await ranked("honest"), {A, B, world} = T;
  try { await T.play(6); await T.turnOf(0); assert.equal(A.s.submit({t: "concede"}), null); assert.equal((await T.settled()).winner, 1); const o = ops(world);
      assert.ok(o.sit <= 4 && o.commit <= 4 && !o.say && !o.call && !o.claim && !o.frame, JSON.stringify(o)); assert.deepEqual(T.row().commits.heroes, A.s.lobby().heroes); assert.equal(A.s.lobby().draft.log.length, 12, "the heroes were drafted");
  } finally { T.end(); }
});
/* v9.83: the page that had shown the wait once stayed "in front" for good, so a player away in a practice draft was seated, and a missed bell was a lost game */
test("a player who leaves the wait for a practice draft is not seated at a ranked table until they come back to it", async () => {
  const T = await ranked("practice", {early: true, open: {manual: {draft: true, show: true}}}), {A, B} = T, sat = () => T.row().sat || [false, false];
  try {
    A.s.show(true); A.s.show(false); B.s.show(true); await until(() => sat()[1] && A.s.here(), () => "the friend is there and sits " + JSON.stringify([sat(), A.s.here(), B.s.here(), A.s.phase(), B.s.phase(), A.s.fault(), B.s.fault()])); await nap(80); assert.deepEqual([sat()[0], A.s.counts(), B.s.counts()], [false, false, false], "nobody can lose yet");
    A.s.show(true); await until(() => A.s.counts() && B.s.counts() && A.s.draft(), "back at the wait: both sit, and the draft begins"); A.s.show(false); assert.ok(A.s.counts(), "who has sat has sat");
  } finally { T.end(); }
});
test("a Sideboard left open at a ranked table has its seconds (30), and then the board goes as it was saved: the game is dealt and the judge is not asked (J530)", async () => {
  const P = env0.DawnParley; assert.equal(P.most({...env0.DawnLobby.newLobby({lean: true}), builds: ["a", "b"]}), 0, "a word a phone says by itself has none");
  const T = await ranked("side", {early: true, open: {manual: {draft: true}, parley: {every: 10, scale: 20, auto: 60}}}), {A, B, world} = T;
  try {
    await until(() => A.s.draft() && B.s.draft(), "at the draft"); B.s.siding(true);
    await until(() => { drafts([A, B]); return B.s.awaiting() === "board"; }, "the Sideboard is waited for"); assert.equal(P.most(B.s.lobby()), 30); await until(() => B.s.table().left() != null, "timed"); assert.ok(B.s.table().left() > 0, "and they are shown"); assert.equal(A.s.state(), null);
    await until(() => A.s.phase() === "playing" && B.s.phase() === "playing", () => "dealt: " + A.s.fault() + "/" + B.s.fault()); const o = ops(world); assert.ok(!o.say && !o.call && !T.row().result, JSON.stringify(o));
  } finally { T.end(); }
});
test("getting up from a ranked table after both have sat loses it; a page that is loaded again loses nothing", async () => {
  for(const who of [0, 1]){
    const T = await ranked("up" + who, {early: true, open: {manual: {draft: true}}}), P = [T.A, T.B], X = P[who], Y = P[1 - who];
    try {
      await until(() => P.every(p => p.s.counts() && p.s.draft()), "both have sat"); assert.equal(T.row().result, undefined);
      /* loaded again: the new page has the table, and the old one goes without a word */
      const old = X.s; assert.ok(X.slot().pre, "the lobby is kept"); await X.open(true); X.on.forEach(f => f({key: FR.keyOf(true), newValue: "x"})); old.dispose(); await until(() => X.s.counts() && X.s.link() === "connected" && X.s.draft(), () => "the same table: " + JSON.stringify([who, X.s.counts(), X.s.link(), X.s.phase(), X.s.fault(), X.s.awaiting(), T.row().sat, ops(T.world)])); await nap(60);
      assert.ok(!T.row().result && Y.s.counts() && Y.s.phase() !== "fault", "nothing is lost by it"); assert.ok(!ops(T.world).call);
      X.s.dispose(); await until(() => Y.s.phase() === "fault", "the other one is told"); assert.equal(Y.s.fault(), "won before the deal"); const r = T.row().result; assert.deepEqual([r.winner, r.how, r.turns, T.rat.results.size], [1 - who, "forfeit", 0, 1]); assert.deepEqual(Y.s.channel().rank().result.change.map(c => Math.sign(c.to - c.from))[1 - who], 1);
      await until(() => !Y.slot(), "nothing is offered again");
    } finally { T.end(); }
  }
});
