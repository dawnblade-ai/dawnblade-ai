/* REJOIN on play.html (docs/crescendo/SCREENS-REJOIN.md): the headless half. The seat this phone may claim back (`DawnUIApp.savedSeat`), the words a refusal
   gets, the session's `server-reclaim` over the in-process referee (a reload: a new surface, the same stored key, the SAME game), the honest link states
   (`link()`), `forget()` (a finished game is not offered again) and a room guest's `rejoin()` over a fake PeerJS. The screens are driven by
   tools/ui-flow-drive.js (the "rejoin" journeys). Never the live network. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const APP = require("../ui/app.js");
const {loadData} = require("./helpers/extract.js");
const T = require("./helpers/judgetable.js");
const {makeWorld} = require("./helpers/servertransport.js");
const {memKeep, FAST} = require("./helpers/serverphone.js");
const {dealLikeThePage} = require("./helpers/pagedeal.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js")};
const BUILD = "ui-rejoin-drill";
const H = ["iyslander", "viserai"].filter(k => W.HEROES.some(h => h.k === k));
const SP = E.DawnSparring;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* a phone's localStorage, as DawnUISession.pageStore and the app read it */
function fakeRoot(){
  const m = new Map();
  const ls = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }, key: i => [...m.keys()][i] == null ? null : [...m.keys()][i], get length(){ return m.size; }};
  return {m, localStorage: ls, DawnServerTable: E.DawnServerTable, DawnUISession: S};
}
const seatRec = (seat, at, extra) => JSON.stringify({seat, key: "k".repeat(20) + seat, role: "joiner", at, ...(extra || {})});

test("savedSeat(): the newest fresh seat in this phone's store, nothing else", () => {
  const r = fakeRoot();
  assert.strictEqual(APP.savedSeat(r), null, "an empty store offers nothing");
  const now = Date.now();
  r.m.set("dawnblade.srv.OLDOLD", seatRec(0, now - 4 * 24 * 3600 * 1000));       /* four days: past the window */
  r.m.set("dawnblade.srv.NOKEY2", JSON.stringify({seat: 1, at: now}));            /* no key: not a seat */
  r.m.set("dawnblade.srv.NOSEAT", JSON.stringify({key: "abc", at: now}));         /* no seat: not a seat */
  r.m.set("dawnblade.crescendo.last", JSON.stringify({hero: "iyslander"}));        /* not a table at all */
  assert.strictEqual(APP.savedSeat(r), null, "an old, keyless, seatless or unrelated record is never offered");
  r.m.set("dawnblade.srv.AAAAAA", seatRec(1, now - 5000));
  r.m.set("dawnblade.srv.BBBBBB", seatRec(0, now - 1000, {role: "creator"}));
  const s = APP.savedSeat(r);
  assert.strictEqual(s.code, "BBBBBB"); assert.strictEqual(s.role, "creator", "the newest wins, with the role the seat was opened as");
  r.m.delete("dawnblade.srv.BBBBBB");
  assert.strictEqual(APP.savedSeat(r).code, "AAAAAA");
  assert.strictEqual(APP.savedSeat({}), null, "a page with no storage or engine never throws");
  assert.strictEqual(APP.savedSeat({localStorage: {get length(){ throw new Error("blocked"); }}, DawnServerTable: E.DawnServerTable}), null, "blocked storage never throws");
});

test("rejoinWords(): each refusal says what happened; only a silent server offers Try again", () => {
  const w = x => APP.rejoinWords(x, "K7QM2X");
  for(const why of ["no-table", "auth", "taken"]){ assert.ok(!w(why).again, why + " is final: no retry"); assert.ok(w(why).title.length > 4 && !/error|fail/i.test(w(why).title + w(why).text)); }
  for(const why of ["unavailable", "wire", undefined]) assert.ok(w(why).again, String(why) + " can be tried again");
  assert.match(w("no-table").text, /K7QM2X/, "the words name the table");
  assert.match(w("unavailable").text, /kept/, "a silent server keeps the seat, and says so");
  assert.ok(new Set(["no-table", "auth", "taken", "unavailable"].map(x => w(x).title)).size === 4, "four different answers");
});

/* ---- a reload at a server table ---- */
const settle = (world, ss) => world.settle(ss.map(x => x.channel()).filter(Boolean));
async function drive(world, ss, n){
  let acts = 0;
  for(let i = 0; i < n; i++){
    let moved = false;
    for(const x of ss){
      const st = x.state(); if(!st || st.over) continue;
      const a = SP.act(st, x.seat, {search: false}); if(!a) continue;
      assert.strictEqual(x.submit(a), null); await settle(world, ss); acts++; moved = true; break;
    }
    if(!moved) break;
  }
  return acts;
}
async function seated(world){
  const root = fakeRoot(), keep = S.pageStore(root);
  const mk = (name, hero, how, code, pick, k) => S.openNetworked({how, code, hero, build: BUILD, transport: world.transport(name), keep: k, sleep: FAST.sleep, tune: FAST.tune,
    rand: T.seeded("ui-rejoin|" + name), throwPick: () => pick}, env);
  const A = mk("A", H[0], "server-create", undefined, "rock", keep); await A.start();
  const B = mk("B", H[1], "server-join", A.code(), "scissors", memKeep()); await B.start();
  for(let i = 0; i < 30 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await settle(world, [A, B]);
  assert.strictEqual(A.phase(), "playing"); assert.strictEqual(B.phase(), "playing");
  return {root, keep, mk, A, B};
}

test("a reload at a server table: the stored seat is offered, server-reclaim seats the same player in the SAME game, and the game plays on", async () => {
  const world = makeWorld({seedKey: "ui-rejoin", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const {root, keep, mk, A, B} = await seated(world);
  assert.ok(await drive(world, [A, B], 12) >= 6);
  const offered = APP.savedSeat(root);
  assert.ok(offered && offered.code === A.code() && offered.role === "creator", "the open table is offered from the store: " + JSON.stringify(offered));
  const seatBefore = A.seat, hpBefore = A.view().sides.map(x => x.hp), seqBefore = A.session().seq();
  A.dispose();                                                            /* the page goes away: the key stays */
  assert.ok(APP.savedSeat(root), "leaving a live game keeps the seat on the phone");
  const A2 = mk("A", H[0], "server-reclaim", offered.code, "rock", keep);
  assert.strictEqual(A2.link(), null, "before the channel opens the link says nothing");
  await A2.start();
  for(let i = 0; i < 30 && A2.phase() !== "playing"; i++) await settle(world, [A2, B]);
  for(let i = 0; i < 30 && !A2.state(); i++) await settle(world, [A2, B]);
  assert.strictEqual(A2.phase(), "playing", "the reclaimed seat replays into the game: " + A2.phase() + " " + JSON.stringify(A2.events()));
  assert.strictEqual(A2.seat, seatBefore, "the same chair");
  assert.deepStrictEqual(A2.view().sides.map(x => x.hp), hpBefore, "the same life totals");
  assert.ok(A2.session().seq() >= seqBefore, "the same game, not a new deal");
  assert.ok(["waiting", "seated"].includes(A2.link()), "the link reads the channel: " + A2.link());
  assert.ok(await drive(world, [A2, B], 10) >= 3, "and it plays on");
  assert.deepStrictEqual(world.errors, []);
  assert.deepStrictEqual(A2.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  /* the game ends: the seat is forgotten, so the title stops offering it */
  assert.ok(APP.savedSeat(root));
  B.submit({t: "concede"}); await settle(world, [A2, B]);
  assert.ok(A2.state().over, "the game ended");
  A2.forget();
  assert.strictEqual(APP.savedSeat(root), null, "a finished game's seat is not offered again");
  A2.dispose(); B.dispose();
});

test("a reclaim the table refuses says why, and a seat the referee no longer knows is deleted so it is never offered twice", async () => {
  const world = makeWorld({seedKey: "ui-rejoin-no", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const root = fakeRoot(), keep = S.pageStore(root);
  const open = (code, k) => S.openNetworked({how: "server-reclaim", code, hero: H[0], build: BUILD, transport: world.transport("A"), keep: k, sleep: FAST.sleep, tune: FAST.tune, rand: T.seeded("x")}, env).start().then(() => "opened", e => e.why);
  assert.strictEqual(await open("ZZZZ22", keep), "auth", "no seat on this phone: nothing to claim");
  root.m.set("dawnblade.srv.ZZZZ22", seatRec(0, Date.now()));
  assert.ok(APP.savedSeat(root), "a stored seat is offered...");
  assert.strictEqual(await open("ZZZZ22", keep), "no-table", "...the referee has no such table");
  assert.strictEqual(APP.savedSeat(root), null, "...and the dead record is gone");
  /* a real table, a key that is not the chair's */
  const {root: r2, keep: k2, mk, A, B} = await seated(world);
  const code = A.code(); A.dispose();
  const rec = JSON.parse(r2.m.get("dawnblade.srv." + code)); rec.key = "wrongkey" + "x".repeat(12); r2.m.set("dawnblade.srv." + code, JSON.stringify(rec));
  assert.strictEqual(await open(code, k2), "auth", "a stranger's key is seated nowhere");
  assert.strictEqual(APP.savedSeat(r2), null, "and a key the table refused is deleted");
  B.dispose();
});

test("a server table's link is told honestly: reconnecting while the server is silent, seated again once it answers, closed when the seat is gone", async () => {
  const world = makeWorld({seedKey: "ui-rejoin-link", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const {A, B} = await seated(world);
  const heard = []; const off = A.onLink(x => heard.push(x));
  const mover = [A, B].find(x => x.holder() === x.seat);
  assert.ok(mover, "someone holds priority");
  try {
  world.fault.dead(true);
  assert.strictEqual(mover.submit(SP.act(mover.state(), mover.seat, {search: false})), null);
  const link = x => x.link();
  for(let i = 0; i < 200 && !["reconnecting", "unavailable"].includes(link(mover)); i++) await wait(2);
  assert.ok(["reconnecting", "unavailable"].includes(link(mover)), "a silent server reads as a failing link, not as seated: " + link(mover));
  world.fault.dead(false);
  for(let i = 0; i < 400 && ["reconnecting", "unavailable"].includes(link(mover)); i++) await wait(2);
  assert.ok(!["reconnecting", "unavailable"].includes(link(mover)), "the link comes back when the server answers: " + link(mover));
  assert.ok(heard.some(x => x === "reconnecting" || x === "unavailable"), "onLink told the screen: " + heard.join());
  off();
  A.dispose();
  assert.strictEqual(A.link(), "closed", "a surface that left reads closed");
  } finally { world.fault.dead(false); A.dispose(); B.dispose(); }
});

/* ---- two phones: the guest's reconnect ---- */
function fakePeerLib(){
  const registry = new Map();
  const mkConn = () => { const h = {}; const c = {open: false, closed: false, other: null, on(ev, fn){ (h[ev] = h[ev] || []).push(fn); return c; }, fire(ev, d){ (h[ev] || []).forEach(fn => fn(d)); },
    send(m){ if(c.open && c.other) setImmediate(() => c.other.fire("data", JSON.parse(JSON.stringify(m)))); },
    close(){ if(c.closed) return; c.closed = true; c.open = false; c.fire("close"); if(c.other && !c.other.closed) c.other.close(); }}; return c; };
  function Peer(id){
    const self = this, h = {}; this.id = id || "rnd-" + Math.random().toString(36).slice(2);
    this.on = (ev, fn) => { (h[ev] = h[ev] || []).push(fn); return self; };
    this.fire = (ev, d) => (h[ev] || []).forEach(fn => fn(d));
    this.destroy = () => { registry.delete(self.id); };
    this.connect = target => {
      const host = registry.get(target), mine = mkConn(), theirs = mkConn(); mine.other = theirs; theirs.other = mine;
      if(!host){ setTimeout(() => self.fire("error", {type: "peer-unavailable"}), 0); return mine; }
      setTimeout(() => { host.fire("connection", theirs); mine.open = theirs.open = true; mine.fire("open"); theirs.fire("open"); }, 0);
      return mine;
    };
    registry.set(this.id, this);
    setTimeout(() => self.fire("open", this.id), 0);
  }
  return Peer;
}

test("two phones: a guest whose link dropped dials the same code again and lands on the host's game; a host cannot, and a dead table says so", async () => {
  const Peer = fakePeerLib();
  const seen = [];
  const mk = (how, hero, pick) => S.openNetworked({how, code: "RJAB", hero, build: BUILD, Peer, rand: T.seeded("rj|" + how), throwPick: () => pick, onStatus: x => seen.push(how + ":" + x)}, env);
  const A = mk("room-host", H[0], "rock"), B = mk("room-guest", H[1], "scissors");
  await Promise.all([A.start(), B.start()]);
  for(let i = 0; i < 100 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await wait(20);
  assert.strictEqual(B.phase(), "playing");
  assert.strictEqual(A.canRejoin(), false, "the host's page IS the table: nothing to dial");
  await assert.rejects(() => A.rejoin(), e => e.why === "none");
  assert.strictEqual(B.canRejoin(), true);
  const quiet = async () => { let same = 0; for(let i = 0; i < 400 && same < 3; i++){ await wait(3); same = A.session().seq() === B.session().seq() && !A.session().pending() && !B.session().pending() ? same + 1 : 0; } };
  const play = async n => { let acts = 0; for(let i = 0; i < n; i++){ await quiet(); let moved = false; for(const x of [A, B]){ const st = x.state(); if(!st || st.over) continue; const a = SP.act(st, x.seat, {search: false}); if(!a) continue; assert.strictEqual(x.submit(a), null); acts++; moved = true; break; } if(!moved) await wait(10); } return acts; };
  assert.ok(await play(12) >= 6);
  /* the guest's link dies, and the host goes on without it */
  await quiet();   /* nothing in flight at the drop (a lean step is a round trip) */
  for(let i = 0; i < 30 && A.holder() !== A.seat; i++){ await play(1); await quiet(); }
  assert.strictEqual(A.holder(), A.seat, "the host holds priority at the drop");
  const seqDrop = B.session().seq();
  B.channel().peer().destroy(); B.channel().close();
  assert.strictEqual(B.link(), "closed", "the guest's link reads closed");
  await wait(30);
  /* A ROOM IS LEAN (M13 S3c): the host's own step waits on the guest's part (PROPOSE → ANSWER), so a host alone cannot play
     on; its one move is held, and lands when the guest is back. (The drill played on until the host held priority.) */
  let hostActs = 0;
  for(let i = 0; i < 40 && !hostActs; i++){ const st = A.state(); const a = st && !st.over && A.holder() === A.seat ? SP.act(st, A.seat, {search: false}) : null; if(a && A.submit(a) === null) hostActs++; else await wait(10); }
  await wait(30);
  assert.strictEqual(A.session().seq(), seqDrop, "the host's step waits on the guest's answer");
  assert.strictEqual(B.session().seq(), seqDrop, "the guest, cut off, saw none of it");
  await B.rejoin();
  assert.strictEqual(B.link(), "connected");
  await quiet();
  assert.strictEqual(hostActs, 1, "the host moved while alone");
  assert.ok(A.session().seq() > seqDrop, "the held move landed once the guest was back (" + seqDrop + " -> " + A.session().seq() + ")");
  const hp = A.view().sides.map(x => x.hp);
  assert.deepStrictEqual(B.view().sides.map(x => x.hp), hp, "the guest is on the host's game, at the same life totals");
  assert.strictEqual(B.session().seq(), A.session().seq(), "and has caught up on everything it missed");
  assert.ok(await play(10) >= 3, "and the game plays on after the rejoin");
  await quiet();
  for(const i of [0, 1]) assert.strictEqual(A.view().sides[i].hp, B.view().sides[i].hp);
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  /* the host's table goes away: the dial answers truthfully, it never says "back" */
  A.dispose();
  await wait(30);
  await assert.rejects(() => B.rejoin(), e => /Nobody is sitting at table RJAB/.test(e.message), "a dead table is said as it is");
  B.dispose();
  await assert.rejects(() => B.rejoin(), e => e.why === "none", "a surface that left does not dial");
});
