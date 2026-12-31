/* test/leanrope.test.js — A RANKED TABLE PLAYS TO THE CLOCK (B4b; docs/MULTIPLAYER.md 2.1 to 2.5): what the clock refuses (engine/clock.js `late`, asked by both phones
   and by the replay: engine/net.js `timed`), that no honest phone is ever refused by it, the keeper of a table with a person (ui/pair.js) through a whole ranked game
   on the real server, and the finger on a button that is held to act. */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const P = require("./helpers/leanplay.js"), {table, same, SP, J} = require("./helpers/leanreturn.js");
const {loopback} = require("./helpers/wires.js");
const K = require("../engine/clock.js"), L = require("../engine/lobby.js"), N = require("../engine/net.js"), V = require("../engine/view.js"), W = require("../engine/wire.js");
const T = K.T, MATCH = L.RANKED_RULES;
const KEYS = require("../tools/selfplay.js").W.HEROES.map(h => h.k);

/* the same net.js with its timekeeper asleep: what a page rewritten to ignore the clock would run */
const LAX = (() => { const src = fs.readFileSync(path.join(__dirname, "../engine/net.js"), "utf8"), a = "const why = K.late(k, e, g, whole);", b = "const gone = back ? null : K.late(clock, d ? [seat, action, s, 1] : [seat, action, s], state);";
  for(const x of [a, b]) assert.equal(src.split(x).length - 1, 1, "sabotage anchor: " + x);
  const m = {exports: {}}; new Function("module", "exports", "require", "self", src.replace(a, "const why = null;").replace(b, "const gone = null;"))(m, m.exports, p => require(path.join(__dirname, "../engine", p)), undefined); return m.exports; })();
const wall = () => { const c = {t: 1e6}; c.now = () => c.t; c.go = s => { c.t += s * 1000; }; return c; };

const opened = () => { const {s, deckSeeds} = P.negotiate(["kayo", "dash"], {rules: MATCH}); return K.openClock(P.truthOf(s, deckSeeds), L.clockOf(MATCH)); };

/* two phones that both ignore the clock play a game; at each decision `bend(seat, truth, clock)` may say what the mover sends instead: {a, s, d} */
function lax(keys, bend, max){
  const {s: lob, deckSeeds} = P.negotiate(keys, {rules: MATCH}), c = wall(), lb = loopback(), ends = [lb.a, lb.b]; let truth = P.truthOf(lob, deckSeeds), n = 0, bent = 0;
  const ss = [0, 1].map(seat => LAX.createSession({seat, host: seat === 0, lean: true, state: V.leanCopy(P.deal(L.matchSpec(lob, {seat, deckSeed: deckSeeds[seat]})), seat), reduce: J.reduce, legal: J.legal, seal: J.seal,
    clock: L.clockOf(lob.rules), wall: c.now, stamp: J.ownReveals, common: V.common, pack: P.slim, unpack: P.fat, send: m => ends[seat].send(m)}));
  ends[0].session = ss[0]; ends[1].session = ss[1]; ss[1].join();
  for(let i = 0; i < (max || 80) && !truth.over && !bent; i++){
    const seat = J.waitingOn(truth), x = bend(seat, truth, ss[seat].clock());
    if(x){ bent = 1; c.go(x.s + T.FREE); }
    assert.equal(ss[seat].submit(x ? x.a : SP.act(truth, seat, {search: false}), x && x.d ? {isDefault: true} : undefined), null);
    const log = ss[0].log(); for(; n < log.length; n++){ const r = J.reduce(truth, P.fat(log[n].action), log[n].seat); assert.equal(r.error, null); truth = r.state; }
  }
  assert.ok(bent, "the bent move was never made"); assert.equal(ss[0].hash(), ss[1].hash());
  const replay = NN => NN.auditLean({truth: P.truthOf(lob, deckSeeds), log: ss[0].log(), reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: W.hash, clock: L.clockOf(lob.rules), unpack: P.fat});
  return {ss, lob, deckSeeds, strict: replay(N), blind: replay(LAX)};
}
const seen = (r, re) => { assert.match(r.strict.why, re); assert.equal(r.strict.at, r.ss[0].seq(), "refused at the bent move itself"); assert.match(r.blind.why, /stops before/, "without the rule the same log is a game: the rule is what refuses it"); };

test("a move played after its own rope and candles is refused by the replay, by the second it is late and not before", () => {
  const late = by => lax(["kayo", "dash"], (seat, g, c) => c.n > 6 && seat === 1 ? {a: SP.act(g, seat, {search: false}), s: K.most(c) - T.FREE + by} : null);
  seen(late(0), /out of time: its time was gone/); seen(late(400), /out of time/);
  assert.match(late(-1).strict.why, /stops before/, "the last second is the player's");
});

test("\"the clock did it\" covers no choice of one's own, and no default comes early", () => {
  const some = (seat, g) => J.moves(g, seat).map(m => m.a || m).find(a => a.t === "play" && !J.legal(g, a, seat));
  seen(lax(["bravo", "kayo"], (seat, g, c) => some(seat, g) ? {a: some(seat, g), s: K.most(c) - T.FREE, d: 1} : null), /plainest answer/);
  seen(lax(["bravo", "kayo"], (seat, g, c) => c.n > 4 ? {a: J.defaultFor(g, seat), s: 3, d: 1} : null), /before the time was gone/);
});

test("two phones that keep the rule: a late move never leaves the phone, a page that sends one is told no, and a host that writes one is left alone with it", () => {
  const c = wall(), Tb = table(["kayo", "dash"], {rules: MATCH, wall: c.now}); let i = 0;
  while(Tb.ss[0].clock().now.seat !== 1 && i++ < 200) Tb.step();
  const g = Tb.truth(), a = SP.act(g, 1, {search: false}), n = Tb.ss[0].seq(), most = K.most(Tb.ss[1].clock());
  c.go(most); assert.match(Tb.ss[1].submit(a), /^out of time/); assert.equal(Tb.wire.length, 0); assert.ok(!Tb.ss[1].pending());
  Tb.ss[0].receive({t: "intent", id: 900, seat: 1, action: a, s: most}); assert.equal(Tb.ss[0].seq(), n);
  assert.match(JSON.parse(Tb.wire.pop()[1]).reason, /out of time/);
  /* the plainest answer, marked as the clock's own, is the one move left */
  assert.equal(Tb.ss[1].submit(J.defaultFor(g, 1), {isDefault: true}), null); Tb.pump(-1); Tb.follow(); same(Tb, "the default"); assert.equal(Tb.ss[0].clock().seats[1].defaults, 1);
  i = 0; while(Tb.ss[0].clock().now.seat !== 0 && i++ < 200) Tb.step();
  /* the host's own late move, as a rewritten page would say it: this phone does not follow, and the whole game told again does not help */
  const b = SP.act(Tb.truth(), 0, {search: false}), m = Tb.ss[1].seq(), e = {t: "commit", seq: m + 1, seat: 0, action: b, id: 901, s: K.most(Tb.ss[0].clock()), h: "0"};
  Tb.ss[1].receive(e); assert.equal(Tb.ss[1].seq(), m); assert.ok(Tb.events.some(x => x.who === 1 && x.t === "desync" && /out of time/.test(x.reason)));
});

test("no honest phone is refused: in every hero's chair, at every decision, the default its own copy plays is the default of the whole game", () => {
  let asked = 0; const kinds = new Set();
  for(const [i, k] of KEYS.entries()){
    const Tb = table([k, KEYS[(i + 5) % KEYS.length]], {rules: MATCH, wall: () => 1e6});
    for(let j = 0; j < 90; j++){
      const g = Tb.truth(); if(g.over) break; const c = Tb.ss[0].clock(), seat = c.now.seat, copy = Tb.ss[seat].state();
      const want = J.defaultFor(copy, seat); assert.ok(want, k + ": no default"); kinds.add(g.pending ? g.pending.kind : g.prompt ? g.prompt.tag : g.phase);
      const sent = J.seal(copy, want, seat), e = [seat, sent, K.most(c) - T.FREE, 1];
      assert.equal(K.late(c, e, g, true), null, k + " " + JSON.stringify([want, J.defaultFor(g, seat)])); assert.equal(K.late(c, e, Tb.ss[1 - seat].state()), null, k + ": the other phone would refuse it");
      asked++; if(!Tb.step()) break;
    }
  }
  assert.ok(asked > KEYS.length * 60 && kinds.size >= 5, asked + " " + [...kinds]);
});

test("the third default is the loss, a match clock at nothing is the loss, and `most` says how long there was", () => {
  let c = opened(); const seat = c.now.seat;
  assert.equal(K.most(c), T.FREE + T.ROPE.turn + 2 * T.CANDLE);
  const bare = o => ({...c, seats: c.seats.map((s, i) => i === seat ? {...s, ...o} : s)}), end = {t: "endTurn"};
  assert.match(K.late(bare({defaults: 2}), [seat, end, 200, 1]), /third default/); assert.equal(K.late(bare({defaults: 2}), [seat, {t: "timeout"}, 200]), null); assert.equal(K.late(bare({defaults: 1}), [seat, end, 200, 1]), null);
  const poor = bare({left: 40}); assert.equal(K.most(poor), T.FREE + 40); assert.equal(K.late(poor, [seat, end, 39]), null); assert.match(K.late(poor, [seat, end, 40]), /gone/); assert.match(K.late(poor, [seat, end, 40, 1]), /third default|gone/);
  assert.equal(K.late({...bare({defaults: 2}), rope: false, match: false}, [seat, end, 9999]), null, "a friends' table counts and refuses nothing");
  assert.equal(K.late(bare({defaults: 2}), [seat, {t: "concede"}, 9999]), null);
});

/* ---- a whole ranked game, on the real page session and the real server (test/ui-leanranked.test.js's own table) ---- */
const S = require("../ui/session.js"), ROPE = require("../ui/rope.js"), PAIR = require("../ui/pair.js"), {loadData} = require("./helpers/extract.js"), G = require("./helpers/judgetable.js"), F = require("./helpers/serverfakes.js");
const {makeWorld} = require("./helpers/servertransport.js"), {FAST} = require("./helpers/serverphone.js"), {dealLikeThePage} = require("./helpers/pagedeal.js"), {fakePeerLib} = require("./helpers/fakepeer.js");
const env = {...loadData(), DAWN_POOL: require("../data/pool.js"), DawnParley: require("../engine/parley.js"), DawnUIParley: require("../ui/parley.js"), DawnHouse: require("../engine/house.js"), DawnDraft: require("../engine/draft.js"), DawnUISettle: require("../ui/settle.js"), DawnUILine: require("../ui/line.js"), DawnUIRope: ROPE, DawnUIPair: PAIR};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire",
  DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps", DawnClock: "clock", DawnHeads: "heads"})) env[k] = require("../engine/" + f + ".js");
const nap = ms => new Promise(r => setTimeout(r, ms));
async function ranked(o){
  o = o || {}; const c = wall(), world = makeWorld({seedKey: "rope|" + (o.tag || ""), build: "rope", deal: spec => dealLikeThePage(spec, 0, {askPitch: [true, true]})}), idp = F.memIdentity(), rat = F.withRatings();
  world.deps.identify = t => idp.identify(t); world.deps.rename = (p, n, f) => idp.rename(p, n, f); Object.assign(world.deps, rat.deps()); world.deps.recordSpot = 1;
  const pl = (id, name) => { const tok = idp.issue(id); idp.rename(id, name, world.server.nameFold(name)); return tok; }, toks = [pl("P-alpha", "Alpha One"), pl("P-bravo", "Bravo Two")];
  const made = await world.transport("creator").post({op: "create", identity: {token: toks[0]}, ranked: true, lean: true}), Peer = fakePeerLib();
  const mk = (i, hero, pick) => S.openNetworked({how: "lean-join", code: made.table, hero, build: "rope", transport: world.transport("p" + i), identity: {token: async () => toks[i]}, sleep: FAST.sleep, tune: FAST.tune, Peer,
    rand: G.seeded("rope|" + i), throwPick: () => pick, dialMs: 5, wall: c.now, every: () => 0, judge: {every: 10}}, {...env, ...(o.env ? o.env[i] : {})});
  const A = mk(0, "viserai", "rock"); await A.start(); const B = mk(1, "bravo", "scissors"); await B.start();
  for(let i = 0; i < 400 && !(A.state() && B.state()) && A.phase() !== "fault" && B.phase() !== "fault"; i++) await nap(5);
  const said = [[], []]; [A, B].forEach((p, i) => p.timer && p.timer.onSay(x => said[i].push(x)));
  const level = async () => { for(let i = 0; i < 2000; i++){ if(A.session().seq() === B.session().seq() && !A.session().pending() && !B.session().pending()) return; await nap(1); } assert.fail("the phones never agreed"); };
  return {A, B, c, world, said, level, row: () => world.row(made.table)};
}

test("a player who is awake and never answers: their own phone plays two defaults and gives the game up, both phones and the server agree, and the judge is never called", async () => {
  const {A, B, c, world, said, level, row} = await ranked({tag: "silent"}); let faces = 0;
  assert.ok(A.timer && B.timer && A.timer.two && A.timer.judged); assert.deepEqual(A.lobby().rules, MATCH);
  for(let i = 0; i < 400 && !A.state().over; i++){
    await level(); if(A.state().over) break;
    if(A.holder() === 0){ c.go(1); assert.equal(A.submit(SP.act(A.state(), 0, {search: false})), null); continue; }
    const k = B.session().clock(), most = K.most(k);
    c.go(most - B.session().ms() / 1000 - 5); A.timer.look(); B.timer.look(); await level(); if(B.session().clock().n !== k.n) continue;
    /* five seconds to go: both screens show the same rope, on the side that decides */
    const a = A.timer.view(), b = B.timer.view(); assert.deepEqual([a.them.burning, a.them.n, b.burning, b.n, a.mine, b.them.mine], [true, b.n, true, 5, false, false]); assert.deepEqual([a.left, a.them.left], [b.them.left, b.left]); faces++;
    await nap(25);   /* time for both pages to ask themselves whether to call the judge */
    c.go(5.2); B.timer.look(); await nap(2);
  }
  await level();
  assert.ok(faces >= 3); const g = A.state(); assert.deepEqual([g.over.winner, g.over.how], [0, "clock"]); assert.deepEqual(B.state().over, g.over);
  assert.equal(said[1].map(x => x.kind).join(" "), "start candle default default lost", JSON.stringify(said[1]));   /* this drill looks once in a decision: both candles are gone at that look */
  assert.deepEqual(said[0].map(x => x.kind), ["start"], "the other player is told nothing about a rope that is not theirs");
  for(let i = 0; i < 400 && !(row().result); i++) await nap(5);
  assert.deepEqual([row().result.winner, row().result.how, row().audit], [0, "clock", {checked: true, failed: []}]);
  assert.equal(world.posts.filter(p => p.call || p.op === "claim").length, 0, "the judge was called on a player who was awake");   /* the silent look a decision over 90 s earns (ui/settle.js `belt`) calls nobody */
  assert.deepEqual(A.events().concat(B.events()).filter(e => /fault|refused|desync|late/.test(e.t)), []);
  assert.match(B.timer.line(), /^You thought \d+:\d\d\. Longest: /); A.dispose(); B.dispose();
});

test("a tap after the time is refused in words, and the default is played there and then", async () => {
  const {A, B, c, level} = await ranked({tag: "late"}); const on = A.holder() === 0 ? A : B, seat = on.seat;
  const a = SP.act(on.state(), seat, {search: false}); c.go(K.most(on.session().clock()) + 60);
  assert.equal(on.submit(a), ROPE.LATE); await level(); assert.equal(A.session().clock().seats[seat].defaults, 1);
  assert.equal(on.submit({t: "concede"}), null); await level(); assert.equal(B.state().over.how, "concession"); A.dispose(); B.dispose();
});

test("a finger that was down in time is in time: the entry counts to the press, not to the end of the hold", async () => {
  const {A, B, c, level} = await ranked({tag: "hold"}), on = A.holder() === 0 ? A : B, seat = on.seat, k = on.session().clock(), a = SP.act(on.state(), seat, {search: false});
  c.go(K.most(k) + .3); const d = {at: Date.now() - 700, ms: 1000};
  ROPE.within(d, () => { on.timer.look(); assert.equal(on.session().pending(), false, "the clock played under the finger"); assert.equal(on.submit(a), null); }); await level();
  const e = A.session().log()[0]; assert.deepEqual([e.seat, e.d, e.s], [seat, undefined, K.most(k) - T.FREE - 1]); assert.equal(ROPE.pressed(), null); A.dispose(); B.dispose();
});

test("a host that would play a ranked game by other rules finds nobody to play: no clock, or heroes brought from home", async () => {
  const HS = require("../engine/house.js");
  for(const [tag, rules] of [["off", HS.makeRules({heroes: "draft", rope: "off"})], ["own", HS.STANDARD]]){
  const {A, B} = await ranked({tag, env: [{DawnLobby: {...env.DawnLobby, RANKED_RULES: rules}}, {}]});
  assert.equal(B.phase(), "fault"); assert.match(B.fault(), /by other rules/); assert.equal(B.state(), null); A.dispose(); B.dispose();
  }
});

test("the judge in words: nobody is told of a line that is only slow, both of one that is timed", () => {
  const T0 = Date.now(), now = Date.now; let t = T0, court = null, away = 0; Date.now = () => t;
  try {
    const c = opened(), seat = c.now.seat;
    const mk = me => PAIR.pair({env: {DawnClock: K, DawnJudge: J}, seat: me, every: () => 0, judge: () => court, away: () => away, foe: () => "Bravo", sess: {clock: () => c, ms: () => 1000, seq: () => 7, pending: () => false, state: () => ({turn: 1}), submit: () => null}});
    const foe = mk(1 - seat), me = mk(seat); assert.equal(foe.view().judge, null);
    court = {on: seat, n: 7, left: 120000, grace: 0, at: t}; assert.deepEqual(me.view().judge, {k: "you", n: 120}); assert.equal(foe.view().judge, null);
    t += PAIR.TOLD; assert.deepEqual(foe.view().judge, {k: "foe", n: 116}); assert.match(PAIR.bench(foe.view().judge, "Bravo").h, /timing Bravo/);
    court = {...court, n: 6}; assert.equal(foe.view().judge, null, "it has moved since"); court = null; away = t; assert.equal(foe.view().judge, null); t += 3000; assert.deepEqual(foe.view().judge, {k: "away"});
  } finally { Date.now = now; }
});
