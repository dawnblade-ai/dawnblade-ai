/* M13 S5c — THE PAGE PLAYS LEAN RANKED. Two surfaces (`openNetworked({how: "lean-join"})`) hold their seats at a lean ranked table on
   server/referee.js in-process (test/helpers/servertransport.js), play phone to phone over a fake PeerJS at the table's own rendezvous
   (`DawnRoom.leanIdFor`), post their lobby commitments to the server BEFORE the foe sees them, check the foe's against the server's before the
   deal, and post their records at the end. The server's account reaches the end screen through `channel().rank()`. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const {loadData} = require("./helpers/extract.js");
const T = require("./helpers/dealer.js");
const F = require("./helpers/serverfakes.js");
const {makeWorld} = require("./helpers/servertransport.js");
const {FAST} = require("./helpers/servertransport.js");
const {dealLikeThePage} = require("./helpers/pagedeal.js");
const {fakePeerLib} = require("./helpers/fakepeer.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js"), DawnClock: require("../engine/clock.js"), DawnHeads: require("../engine/heads.js"), DawnParley: require("../engine/parley.js"), DawnUIParley: require("../ui/parley.js"), DawnHouse: require("../engine/house.js"), DawnDraft: require("../engine/draft.js"), DawnUISettle: require("../ui/settle.js"), DawnUILine: require("../ui/line.js")};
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
  assert.deepStrictEqual(row().commits, {heroes: A.lobby().heroes, seedC: A.lobby().seedC, deckCs: A.lobby().deckCs, pks: A.lobby().pks});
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
  assert.strictEqual(n("call") + n("claim"), 0, "AN HONEST GAME NEVER CALLS THE JUDGE (docs/MULTIPLAYER.md 2.6)");
  assert.ok(n("commit") <= 4 && n("submit") <= 4, "commits " + n("commit") + ", submits " + n("submit"));
  console.log("# lean ranked server calls per game: " + JSON.stringify({join: n("join"), commit: n("commit"), submit: n("submit"), actions: A.session().log().length}));
  A.dispose(); B.dispose();
});

/* the judge's clock at a drill's speed: the server's own seconds, a rope that is gone after 0.15 s, calls as close together as they come */
const quick = (x, total) => { x.world.deps.now = () => Date.now(); x.world.deps.judge = {TOTAL: total, GAP: 0, GAP_LATE: 0, CALLS: 1000}; return {extra: {judge: {every: 10, slack: 0, limit: 0.15, step: 60}}}; };
const both = async (A, B) => { for(let i = 0; i < 400 && !(A.state() && B.state()); i++) await wait(10); };
const step = p => { const st = p.state(), a = st && !st.over && !p.session().pending() && SP.act(st, p.seat, {search: false}); return a ? p.submit(a) == null : false; };
const told = (x, A, B, code) => { const row = x.world.row(code); return JSON.stringify({court: row.court && {...row.court, posts: 0}, claims: (row.halves || []).map(c => !!c), a: A.events().slice(-6), b: B.events().slice(-6), errs: x.world.errors.slice(0, 2).map(String)}); };

test("B4: the foe's phone vanishes mid-game — this phone calls the judge by itself, and the silence loses", async () => {
  const x = table({tag: "vanish"});
  const {A, B, code} = await sitDown(x, quick(x, 400));
  await both(A, B);
  for(let k = 0; k < 6; k++){ step(A); step(B); await wait(5); }
  assert.ok(!A.state().over, "the game is still going");
  B.dispose();
  /* alpha goes on for as long as the game waits on it: the last of its moves is the one nobody answers */
  for(let i = 0; i < 600 && !A.channel().rank().result; i++){ step(A); await wait(10); }
  const row = x.world.row(code), r = row.result;
  assert.ok(r, "the server settled the game: " + told(x, A, B, code));
  assert.deepStrictEqual([r.winner, r.how], [A.seat, "forfeit"], "the silent seat forfeits");
  assert.ok(row.court.calls[A.seat] >= 1); assert.strictEqual(row.halves, undefined, "no record is asked of anybody: a signature and a clock");
  assert.strictEqual(A.channel().rank().result.how, "forfeit", "the end screen reads the forfeit");
  assert.ok(A.events().some(e => e.t === "record" && e.claim && e.state === "settled"), "the page was told");
  const calls = x.world.posts.filter(p => p.op === "call").length; assert.ok(calls <= 8, calls + " requests");
  A.dispose();
});

test("B4: the line is cut and stays cut, both phones are awake — the game goes on through the judge, and nobody loses by it", async () => {
  const x = table({tag: "cut"});
  const {A, B, code} = await sitDown(x, quick(x, 60000));
  await both(A, B);
  for(let k = 0; k < 6; k++){ step(A); step(B); await wait(5); }
  const seq0 = A.session().seq();
  /* not a frame crosses any more, either way: neither page is told (a line that dies without a word) */
  for(const p of [A, B]) p.session().receive = () => {};
  const t0 = Date.now();
  while(Date.now() - t0 < 6000 && Math.min(A.session().seq(), B.session().seq()) < seq0 + 12){ step(A); step(B); await wait(10); }
  assert.ok(Math.min(A.session().seq(), B.session().seq()) >= seq0 + 12, "twelve moves went through the server: " + A.session().seq() + "/" + B.session().seq() + " from " + seq0 + " " + told(x, A, B, code));
  const n = Math.min(A.session().seq(), B.session().seq()) - 1;
  assert.strictEqual(A.session().log()[n].h, B.session().log()[n].h, "one game on both phones");
  const row = x.world.row(code); assert.ok(!row.result && !row.disputed && !row.halves, told(x, A, B, code));
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "judge-parted" || e.t === "desync"), []);
  A.dispose(); B.dispose();
});

test("B4: a page that signs that the game waits on the other phone: both pages send their half by themselves, the server replays, and the liar loses", async () => {
  const x = table({tag: "parted"}), HD = env.DawnHeads; let lie = false;
  /* bravo's page signs, with its own true key, that it is alpha's move */
  env.DawnHeads = {...HD, of: (lob, seat, key, e) => { const h = HD.of(lob, seat, key, e); return seat === 1 && h ? {...h, text: t => h.text(lie ? {...t, on: 0} : t)} : h; }};
  try {
    const {A, B, code} = await sitDown(x, quick(x, 3000));
    await both(A, B);
    for(let k = 0; k < 6; k++){ step(A); step(B); await wait(5); }
    const on = () => env.DawnJudge.waitingOn(A.state());
    for(let i = 0; i < 300 && !(on() === 1 && A.session().seq() === B.session().seq() && !A.session().pending()); i++){ if(on() === 0) step(A); await wait(5); }
    assert.strictEqual(on(), 1);
    lie = true; const s = B.session(), real = s.stand;
    s.stand = async () => { const st = await real(); return {...st, step: null, at: {...st.at, on: 0}}; };
    for(let i = 0; i < 500 && !A.channel().rank().result; i++) await wait(10);
    const row = x.world.row(code), r = row.result;
    assert.ok(r, told(x, A, B, code)); assert.deepStrictEqual([r.winner, r.how, row.audit.failed], [0, "forfeit", [1]]);
    assert.deepStrictEqual(row.halves.map(h => !!h), [true, true], "both pages answered the judge");
    for(let i = 0; i < 200 && !B.channel().rank().result; i++) await wait(10);
    assert.strictEqual(B.channel().rank().result.how, "forfeit", "and both are told");
    A.dispose(); B.dispose();
  } finally { env.DawnHeads = HD; }
});

test("lean ranked (S5c): a phone that shows the server one deck commitment and its foe another loses the game before the deal", async () => {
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
  /* B7c: both of its words are signed, so the server sees two decks and the game is lost there and then (test/leanparley.test.js drills the server's half) */
  assert.deepStrictEqual([A.fault(), B.fault()], ["won before the deal", "lost before the deal"]);
  const row = x.world.row(code); assert.deepStrictEqual([row.result.winner, row.result.how, row.result.turns, row.audit], [0, "forfeit", 0, {checked: true, failed: [1]}]);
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
