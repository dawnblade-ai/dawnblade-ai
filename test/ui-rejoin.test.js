/* THE WAY BACK on play.html: the headless half, over a fake PeerJS. The line that calls back by itself, a page that is gone and comes back to the kept game, the
   second pipe, a stranger who knows the code, `forget()` (a finished game is not offered again). The screens: tools/ui-friends-drive.js. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const FR = require("../ui/friend.js");
const {loadData} = require("./helpers/extract.js");
const T = require("./helpers/dealer.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js"), DawnUILine: require("../ui/line.js")};
const BUILD = "ui-rejoin-drill";
const H = ["iyslander", "viserai"].filter(k => W.HEROES.some(h => h.k === k));
const SP = E.DawnSparring;
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---- two phones (B2, v9.25): the line calls back by itself, and either page picks the game up from its own phone ---- */
const {fakePeerLib} = require("./helpers/fakepeer.js");
const LINE = {beat: 40, quiet: 400, wake: 60, dial: 10, cap: 40, hello: 400};
/* a phone: its own storage and its own page (a reload is a new surface over the same storage) */
function phone(Peer, how, hero, pick, code, more, key){
  const m = new Map(), ls = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }};
  const P = {m, env: {...env, DawnUIFriend: FR, localStorage: ls, sessionStorage: ls, addEventListener: (t, f) => { if(t === "storage") (P.on = P.on || []).push(f); }, removeEventListener(){}, ...(more || {})}, slot: () => FR.read(P.env),
    open(resume){ const r = resume ? P.slot() : null; if(resume) assert.ok(r, "the game is kept on this phone");
      P.s = S.openNetworked({how, code, hero, build: BUILD, Peer, tune: LINE, rand: T.seeded("rj|" + how), throwPick: () => pick, line: FR.pipe(P.env, r ? null : key || null), ...(r ? {resume: r} : {})}, P.env); return P.s.start(); }};
  return P;
}
const until = async (f, m) => { for(let i = 0; i < 600; i++){ if(f()) return; await wait(5); } assert.fail(m); };
const level = (A, B) => { const a = A.s.session(), b = B.s.session(); return a.status() === "ready" && b.status() === "ready" && a.seq() === b.seq() && !a.pending() && !b.pending() && A.s.link() === "connected" && B.s.link() === "connected"; };
const play2 = async (A, B, n) => { let acts = 0; for(let i = 0; i < n; i++){ await until(() => level(A, B), "the two phones agree"); let moved = false;
    for(const x of [A.s, B.s]){ const st = x.state(); if(!st || st.over) continue; const a = SP.act(st, x.seat, {search: false}); if(!a) continue; assert.strictEqual(x.submit(a), null); moved = true; acts++; break; } if(!moved) break; }
  await until(() => level(A, B), "the two phones agree"); assert.strictEqual(A.s.session().hash(), B.s.session().hash()); return acts; };
async function friends(code, Lib, more, key){
  const Peer = Lib || fakePeerLib(), A = phone(Peer, "room-host", H[0], "rock", code, more, key), B = phone(Peer, "room-guest", H[1], "scissors", code, more, key);
  await Promise.all([A.open(), B.open()]); await until(() => A.s.phase() === "playing" && B.s.phase() === "playing", "both play");
  return {Peer, A, B, end: () => { A.s.dispose(); B.s.dispose(); }};
}

test("two phones: a dropped line comes back by itself, and the step that was out lands", async () => {
  const {Peer, A, B, end} = await friends("RJAB");
  try {
    assert.ok(await play2(A, B, 12) >= 6);
    assert.ok(A.s.kept() && B.s.kept(), "nobody has to press anything");
    for(let i = 0; i < 30 && A.s.holder() !== A.s.seat; i++) await play2(A, B, 1);
    const seq = B.s.session().seq(), act = SP.act(A.s.state(), A.s.seat, {search: false});
    Peer.cut(); assert.strictEqual(A.s.link(), "reconnecting"); assert.strictEqual(B.s.link(), "reconnecting"); assert.strictEqual(A.s.away(), false, "a blink is not told");
    assert.strictEqual(A.s.submit(act), null, "the host moves while alone"); assert.strictEqual(A.s.session().seq(), seq);
    await until(() => level(A, B) && A.s.session().seq() > seq, "the held step lands");
    assert.ok(await play2(A, B, 10) >= 3);
    assert.deepStrictEqual(A.s.events().concat(B.s.events()).filter(e => /refused|fault|desync|diverged/.test(e.t)), []);
  } finally { end(); }
});

/* B2b (v9.26): two networks that cannot reach each other. PeerJS is out of reach here altogether; the same game over the server's broadcast channel */
test("two phones over the second pipe: the lobby's first word is heard, the game plays, a killed page comes back, and nothing can be read", async () => {
  const PI = require("../engine/pipe.js"), bus = require("./helpers/fakebus.js").fakeBus(), Dead = function(){ const h = {}; this.on = (e, f) => { (h[e] = h[e] || []).push(f); return this; }; this.destroy = () => {}; setTimeout(() => (h.error || []).forEach(f => f({type: "network"})), 0); };
  const fast = {batch: 2, ack: 10, again: 60, hi: 25, nobody: 200, join: 1000, tick: 200, doubt: 60}, more = {SERVER_TABLE: {on: true}, __dawnServerTransport: {channel: bus.channel}, DawnPipe: {...PI, lib: o => PI.lib({...o, tune: fast})}};
  const {A, B, end} = await friends("RJPQ", Dead, more, PI.newKey());
  try {
    assert.deepStrictEqual([A.s.channel().via(), B.s.channel().via()], ["pipe", "pipe"]); assert.ok(await play2(A, B, 12) >= 6);
    for(const x of [A, B]){ const seq = A.s.session().seq(); x.s.dispose(); await x.open(true); await until(() => level(A, B), "the line finds the other phone"); assert.strictEqual(A.s.session().seq(), seq); assert.ok(await play2(A, B, 5) >= 2); }
    assert.deepStrictEqual(A.s.events().concat(B.s.events()).filter(e => /refused|fault|desync|diverged/.test(e.t)), []);
    assert.ok(!A.m.get(FR.KEY).includes("pipe") && bus.log.length > 30 && !/deckSeed|"action"|lobby/.test(bus.log.map(e => e.s).join("")));
    B.s.submit({t: "concede"}); await until(() => A.s.audit() && B.s.audit(), "audited"); assert.ok(A.s.audit().ok && B.s.audit().ok);
  } finally { end(); }
});

test("FR.pipe and the link's key: only where a page can seal and the server's door is there", () => {
  const PI = require("../engine/pipe.js"), k = PI.newKey(), ch = () => {}, full = {DawnPipe: PI, DawnServerTable: E.DawnServerTable, SERVER_TABLE: {on: true, url: "https://x.example", key: "k"}};
  assert.strictEqual(typeof FR.pipe(full, k).pipe(k), "function"); assert.strictEqual(FR.pipe(full, k).key, k); assert.strictEqual(FR.pipe(full).key, null);
  for(const o of [{...full, DawnPipe: null}, {...full, DawnPipe: {...PI, canSeal: () => false}}, {...full, SERVER_TABLE: {on: false}}, {...full, SERVER_TABLE: null}, {...full, __dawnServerTransport: {post: ch}}]) assert.deepStrictEqual(FR.pipe(o, k), {});
  let on = null, n = 0; const d = {hidden: true, addEventListener: (t, f) => { on = f; }, removeEventListener: (t, f) => { if(f === on) on = null; }}, off = FR.onShow({document: d}, () => n++); on(); assert.strictEqual(n, 0, "going away is not coming back"); d.hidden = false; on(); assert.strictEqual(n, 1); off(); assert.strictEqual(on, null); FR.onShow({}, () => {})();
  assert.strictEqual(FR.linkKey("#k=" + k), k); for(const h of ["", null, "#k=" + k + "0", "#k=" + k.slice(1), "#k=XYZ", "#a"]) assert.strictEqual(FR.linkKey(h), null); for(const e of [".", ")", "%20", " "]) assert.strictEqual(FR.linkKey("#k=" + k + e), k, "a full stop behind a link (J580)");
});

test("two phones: the page itself is gone (the host's, the friend's, both), and the kept game goes on where it stood", async () => {
  const {Peer, A, B, end} = await friends("RJCD");
  try {
    await play2(A, B, 9);
    for(const who of [[A], [B], [A, B]]){
      const hash = A.s.session().hash(), seq = A.s.session().seq(), hand = who[0].s.view().sides[who[0].s.seat].hand.map(c => c.name);
      who.forEach(x => x.s.dispose()); await Promise.all(who.map(x => x.open(true)));
      assert.strictEqual(who[0].s.phase(), "playing", "the game stands before the line does");
      assert.strictEqual(who[0].s.past().length, seq, "with every move for the notepad");
      await until(() => level(A, B), "the line finds the other phone"); assert.strictEqual(A.s.session().hash(), hash); assert.strictEqual(A.s.session().seq(), seq);
      assert.deepStrictEqual(who[0].s.view().sides[who[0].s.seat].hand.map(c => c.name), hand, "the same hand");
      assert.ok(await play2(A, B, 6) >= 2);
    }
    /* the end: both decks open, both audits pass, and the slot is empty on both phones */
    assert.ok(A.slot() && B.slot()); B.s.submit({t: "concede"}); await until(() => A.s.audit() && B.s.audit(), "audited");
    assert.ok(A.s.audit().ok && B.s.audit().ok, JSON.stringify([A.s.audit().why, B.s.audit().why])); A.s.forget(); B.s.forget();
    assert.strictEqual(A.slot(), null); assert.strictEqual(B.slot(), null, "a finished game is not offered again");
  } finally { end(); }
});

test("two phones: a stranger who knows the code is turned away from a game in play, and the friend is not", async () => {
  const {Peer, A, B, end} = await friends("RJEF"); let X = null;
  try {
    await play2(A, B, 4); B.s.dispose(); await until(() => A.s.link() === "reconnecting", "the host is alone");
    X = await E.DawnRoom.open({code: "RJEF", host: false, Peer}); const got = []; X.listen(m => got.push(m)); X.send({ch: "net", m: {t: "hello", seat: 1}}); await wait(60);
    assert.deepStrictEqual(got, [], "not a word of the game"); assert.strictEqual(X.status(), "full", "told the table is taken, not that the line broke"); assert.strictEqual(A.s.link(), "reconnecting");
    await B.open(true); await until(() => level(A, B), "the friend is back"); assert.ok(await play2(A, B, 4) >= 1);
  } finally { if(X) X.close(); end(); }
});

test("the kept game: its secret stays, another version is refused in words, a second window takes over, and a drop is said after a moment", async () => {
  const {A, B, end} = await friends("RJGH");
  try {
    await play2(A, B, 4); const o = A.slot(); assert.ok(o.deckSeed && o.net.log.length && o.code === "RJGH");
    assert.deepStrictEqual(Object.keys(require("../ui/backup.js").kept({length: 1, key: () => FR.KEY, getItem: () => A.m.get(FR.KEY)})), [], "never in the backup file");
    assert.ok(!B.m.get(FR.KEY).includes(o.deckSeed), "nor on the other phone");
    const first = B.s, on = B.on.slice(); await B.open(true); on.forEach(f => f({key: FR.KEY, newValue: "x"}));
    assert.strictEqual(first.stuck(), "elsewhere"); assert.match(FR.words("Kayo", "elsewhere").title, /another window/); await until(() => level(A, B), "the new window has the game"); assert.ok(await play2(A, B, 3) >= 1); first.dispose();
    A.s.dispose(); await assert.rejects(S.openNetworked({how: "room-host", code: "RJGH", hero: H[0], build: BUILD, resume: {...o, wire: o.wire - 1}}, A.env).start(), e => e.why === "old-save");
    await assert.rejects(S.openNetworked({how: "room-host", code: "RJGH", hero: H[0], build: BUILD, resume: {...o, net: {...o.net, log: o.net.log.map((c, i) => i ? c : {...c, h: "x"})}}}, A.env).start(), e => e.why === "old-save");
    assert.match(FR.refused("old-save").text, /updated/); assert.ok(FR.refused(undefined).again);
    await until(() => B.s.away(), "the friend is told the phone is gone"); assert.strictEqual(require("../ui/flow.js").netStage(B.s), "drop");
    assert.strictEqual(FR.straight(A.env, null), null); assert.ok(FR.straight(A.env, "RJGH"), "the same link leads back in"); FR.mark(A.env, "RJGH"); assert.ok(FR.straight(A.env, null), "so does the same tab");
    assert.strictEqual(FR.read(A.env, Date.now() + 4 * 24 * 3600 * 1000), null, "three days and it is let go");
  } finally { end(); }
});
