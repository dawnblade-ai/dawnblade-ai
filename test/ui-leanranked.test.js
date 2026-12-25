/* M13 S5c — THE PAGE PLAYS LEAN RANKED. Two surfaces (`openNetworked({how: "lean-join"})`) hold their seats at a lean ranked table on
   server/referee.js in-process (test/helpers/servertransport.js), play phone to phone over a fake PeerJS at the table's own rendezvous
   (`DawnRoom.leanIdFor`), post their lobby commitments to the server BEFORE the foe sees them, check the foe's against the server's before the
   deal, and post their records at the end. The server's account reaches the end screen through `channel().rank()`. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const {loadData} = require("./helpers/extract.js");
const T = require("./helpers/judgetable.js");
const F = require("./helpers/serverfakes.js");
const {makeWorld} = require("./helpers/servertransport.js");
const {FAST} = require("./helpers/serverphone.js");
const {dealLikeThePage} = require("./helpers/pagedeal.js");
const {fakePeerLib} = require("./helpers/fakepeer.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js"), DawnClock: require("../engine/clock.js"), DawnHeads: require("../engine/heads.js"), DawnUISettle: require("../ui/settle.js")};
const BUILD = "ui-leanranked-drill";
const H = ["iyslander", "viserai"].filter(k => W.HEROES.some(h => h.k === k));
const SP = E.DawnSparring;
const wait = ms => new Promise(r => setTimeout(r, ms));

function table(o){
  o = o || {};
  const world = makeWorld({seedKey: "leanrk|" + (o.tag || ""), build: BUILD, deal: spec => dealLikeThePage(spec, 0, {askPitch: [true, true]})}), idp = F.memIdentity(), rat = F.withRatings();
  world.deps.identify = t => idp.identify(t); world.deps.rename = (p, n, f) => idp.rename(p, n, f); Object.assign(world.deps, rat.deps());
  world.deps.recordSpot = o.spot == null ? 0 : o.spot;
  const pl = (id, name) => { const tok = idp.issue(id); idp.rename(id, name, world.server.nameFold(name)); return {tok, identity: {token: async () => tok}}; };
  return {world, A: pl("P-alpha", "Alpha One"), B: pl("P-bravo", "Bravo Two")};
}
async function sitDown(x, o){
  o = o || {};
  const made = await x.world.transport("creator").post({op: "create", identity: {token: x.A.tok}, ranked: true, lean: true});
  assert.ok(made.ok, JSON.stringify(made));
  const Peer = fakePeerLib();
  const mk = (name, hero, p, pick) => S.openNetworked({how: "lean-join", code: made.table, hero, build: BUILD, transport: (o.wire || (n => x.world.transport(n)))(name),
    identity: p.identity, sleep: FAST.sleep, tune: FAST.tune, Peer, rand: T.seeded("lrk|" + name), throwPick: () => pick, dialMs: 5, ...(o.extra || {})}, env);
  const A = mk("alpha", H[0], x.A, "rock");
  await A.start();
  const B = mk("bravo", H[1], x.B, "scissors");
  await B.start();
  return {A, B, code: made.table};
}
async function playToEnd(A, B){
  for(let i = 0; i < 400 && !(A.state() && B.state()); i++) await wait(10);
  const quiet = async () => { let same = 0; for(let i = 0; i < 400 && same < 2; i++){ await wait(1); same = A.session().seq() === B.session().seq() ? same + 1 : 0; } };
  for(let i = 0; i < 4000 && !(A.state().over && B.state().over); i++){
    await quiet();
    let moved = false;
    for(const p of [A, B]){
      const st = p.state(); if(!st || st.over) continue;
      const a = SP.act(st, p.seat, {search: false}); if(!a) continue;
      if(p.submit(a) == null){ moved = true; break; }
    }
    if(!moved) await wait(5);
  }
}

test("lean ranked (S5c): two phones commit at the server, play peer to peer, record, and both end screens read the server's result", async () => {
  /* a spot check on every record: the server REPLAYS the page's own record with the page's own deal (the strongest check a page-made record can get) */
  const x = table({tag: "play", spot: 1});
  const {A, B, code} = await sitDown(x);
  assert.deepStrictEqual([A.seat, B.seat], [0, 1]);
  assert.strictEqual(A.code(), code);
  assert.ok(A.ranked() && B.ranked(), "a lean ranked table is ranked (no coach)");
  await playToEnd(A, B);
  assert.ok(A.state().over && B.state().over, "the game ended");
  const row = () => x.world.row(code);
  /* the server holds exactly the commitments both lobbies were shown */
  assert.deepStrictEqual(row().commits, {seedC: A.lobby().seedC, deckCs: A.lobby().deckCs, pks: A.lobby().pks});
  assert.ok(A.lobby().pks.every(k => /^[\w-]{87}$/.test(k)) && A.lobby().pks[0] !== A.lobby().pks[1], "each phone showed its own key for this game");
  assert.deepStrictEqual(B.lobby().deckCs, A.lobby().deckCs);
  for(let i = 0; i < 500 && !(A.channel().rank().result && B.channel().rank().result); i++) await wait(10);
  const r = row().result;
  assert.ok(r, "the server recorded a result: " + JSON.stringify({records: (row().records || []).map(x => !!x), audit: row().audit, disputed: row().disputed,
    ev: A.events().concat(B.events()).filter(e => e.t === "record" || e.t === "audit").map(e => ({t: e.t, state: e.state, ok: e.ok, why: e.why})), errs: x.world.errors.slice(0, 3)}));
  assert.deepStrictEqual(row().audit, {checked: true, failed: []}, "the page's record replays on the server");
  assert.strictEqual(r.winner, A.state().over.winner);
  for(const p of [A, B]){
    const rk = p.channel().rank();
    assert.strictEqual(rk.ranked, true);
    assert.strictEqual(rk.result.winner, r.winner);
    assert.deepStrictEqual(rk.result.change, r.change);
    assert.ok(p.events().some(e => e.t === "record" && e.state === "settled"), "seat " + p.seat + " heard its record settle");
    assert.strictEqual(rk.disputed, false);
  }
  assert.strictEqual(JSON.stringify(A.audit().record), JSON.stringify(B.audit().record));
  assert.strictEqual(A.audit().record.match, code);
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  /* THE COST: the server is asked a handful of times a game, never once per action */
  const ops = x.world.posts.map(p => p.op || (p.env && p.env.op)).filter(Boolean);
  const n = op => ops.filter(o => o === op).length;
  assert.strictEqual(n("frame"), 0, "no action reaches the server");
  assert.ok(n("commit") <= 4 && n("submit") <= 4, "commits " + n("commit") + ", submits " + n("submit"));
  console.log("# lean ranked server calls per game: " + JSON.stringify({join: n("join"), commit: n("commit"), submit: n("submit"), actions: A.session().log().length}));
  A.dispose(); B.dispose();
});

test("A(3): the foe's phone vanishes mid-game — after the grace this phone claims with its HALF record, and the silent seat forfeits", async () => {
  const x = table({tag: "vanish"});
  x.world.deps.forfeitMs = 0;   /* this world's clock ticks once per server call: the wait itself is test/serverlean.test.js's (7) */
  const {A, B, code} = await sitDown(x, {extra: {claimGraceMs: 30}});
  for(let i = 0; i < 400 && !(A.state() && B.state()); i++) await wait(10);
  /* a few moves, then bravo's phone is gone (its tab closed: no reveal, no record, no claim) */
  for(let k = 0; k < 6; k++){
    for(const p of [A, B]){ const st = p.state(); const a = st && !st.over && SP.act(st, p.seat, {search: false}); if(a) p.submit(a); }
    await wait(20);
  }
  assert.ok(!A.state().over, "the game is still going");
  B.dispose();
  for(let i = 0; i < 600 && !A.channel().rank().result; i++) await wait(10);
  const row = x.world.row(code), r = row.result;
  assert.ok(r, "the server settled the game: " + JSON.stringify({claims: (row.halves || []).map(c => !!c), ev: A.events().filter(e => e.t === "record"), bev: B.events().filter(e => e.t === "record"), errs: x.world.errors.slice(0, 2).map(String)}));
  assert.deepStrictEqual([r.winner, r.how], [A.seat, "forfeit"], "the silent seat forfeits");
  assert.deepStrictEqual((row.halves || []).map(c => !!c), [true, false], "only the seat that stayed posted a half");
  const half = JSON.parse(row.halves[A.seat].text);
  assert.strictEqual(half.deckRs[A.seat] != null && half.deckRs[1 - A.seat], null, "the half carries this seat's own deck seed and never the foe's");
  assert.strictEqual(A.channel().rank().result.how, "forfeit", "the end screen reads the forfeit");
  assert.ok(A.events().some(e => e.t === "record" && e.claim && e.state === "settled"), "the claim was heard to settle");
  A.dispose();
});

test("lean ranked (S5c): a phone that shows the server one deck commitment and its foe another is caught before the deal", async () => {
  const x = table({tag: "liar"});
  /* bravo's phone posts a FORGED deck commitment to the server, and shows the lobby its real one */
  const forged = "f".repeat(64);
  const wire = name => {
    const t = x.world.transport(name);
    return name !== "bravo" ? t : {...t, post: env => t.post(env && env.op === "commit" ? {...env, deckC: forged} : env)};
  };
  const {A, B, code} = await sitDown(x, {wire});
  for(let i = 0; i < 400 && !(A.phase() === "fault" && B.phase() === "fault"); i++) await wait(10);
  assert.strictEqual(A.phase(), "fault", "the honest phone refuses to deal");
  assert.ok(A.events().some(e => e.t === "fault" && /server never saw/.test(e.reason)), JSON.stringify(A.events().filter(e => e.t === "fault")));
  assert.strictEqual(A.state(), null, "nothing was dealt");
  assert.strictEqual(x.world.row(code).commits.deckCs[1], forged, "the server holds what the liar told it");
  A.dispose(); B.dispose();
});

test("lean ranked (S5c): seat 1 dials again until seat 0's rendezvous is up", async () => {
  const x = table({tag: "dial"});
  const made = await x.world.transport("creator").post({op: "create", identity: {token: x.A.tok}, ranked: true, lean: true});
  const Peer = fakePeerLib();
  /* seat 0's peer claims the table's id only after 120 ms: seat 1's first dials meet nobody there ("peer-unavailable") */
  function SlowPeer(id, opts){
    const self = this, h = {}; let real = null;
    this.on = (ev, fn) => { if(real) real.on(ev, fn); else (h[ev] = h[ev] || []).push(fn); return self; };
    this.connect = (t, c) => real.connect(t, c);
    this.destroy = () => { if(real) real.destroy(); };
    setTimeout(() => { real = new Peer(id, opts); for(const ev of Object.keys(h)) for(const fn of h[ev]) real.on(ev, fn); }, 120);
  }
  const dials = [];
  function CountingPeer(id, opts){ const p = new Peer(id, opts), c = p.connect; p.connect = (t, o) => { dials.push(t); return c(t, o); }; return p; }
  const mk = (name, hero, p, pick, P) => S.openNetworked({how: "lean-join", code: made.table, hero, build: BUILD, transport: x.world.transport(name),
    identity: p.identity, sleep: FAST.sleep, tune: FAST.tune, Peer: P, rand: T.seeded("dial|" + name), throwPick: () => pick, dialMs: 20}, env);
  const A = mk("alpha", H[0], x.A, "rock", SlowPeer);
  await A.start();
  const B = mk("bravo", H[1], x.B, "scissors", CountingPeer);
  await B.start();
  for(let i = 0; i < 400 && !(A.state() && B.state()); i++) await wait(10);
  assert.ok(A.state() && B.state(), "both phones were dealt: " + A.phase() + " / " + B.phase());
  assert.ok(dials.length >= 2, "seat 1 dialled more than once: " + dials.length);
  assert.ok(dials.every(t => t === E.DawnRoom.leanIdFor(made.table)), "always the table's own rendezvous");
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "fault"), []);
  A.dispose(); B.dispose();
});

test("A(4): a seat torn down while it waits for its foe takes its rendezvous id back (lean seat 0, and a friend room's host)", async () => {
  const x = table({tag: "early"});
  const made = await x.world.transport("creator").post({op: "create", identity: {token: x.A.tok}, ranked: true, lean: true});
  const Peer = fakePeerLib(), id = E.DawnRoom.leanIdFor(made.table);
  const A = S.openNetworked({how: "lean-join", code: made.table, hero: H[0], build: BUILD, transport: x.world.transport("alpha"), identity: x.A.identity,
    sleep: FAST.sleep, tune: FAST.tune, Peer, rand: T.seeded("early|a"), throwPick: () => "rock", dialMs: 5}, env);
  await A.start();
  for(let i = 0; i < 100 && !Peer.registry.has(id); i++) await wait(5);
  assert.ok(Peer.registry.has(id), "seat 0 claimed the table's rendezvous");
  A.dispose();
  assert.ok(!Peer.registry.has(id), "dispose() before the foe connects frees the table's rendezvous id");
  /* the friend room's host, the same way: its start() waits on the room, so it is not awaited */
  const P2 = fakePeerLib();
  const R = S.openNetworked({how: "room-host", code: "QZ7K", hero: H[0], build: BUILD, Peer: P2, rand: T.seeded("early|r"), throwPick: () => "rock"}, env);
  R.start();
  for(let i = 0; i < 100 && !P2.registry.size; i++) await wait(5);
  assert.strictEqual(P2.registry.size, 1, "the host claimed its room's id");
  R.dispose();
  assert.strictEqual(P2.registry.size, 0, "dispose() before the friend arrives frees the room's id");
});
