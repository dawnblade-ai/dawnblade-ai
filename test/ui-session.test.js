/* DawnUISession's other tables (README step 8): the Dummy on the judge path, a server table and two phones, each behind the SAME
   surface as the local game. Drilled headless: the Dummy against the judge; the server table against server/referee.js in-process
   (test/helpers/servertransport.js — never the live network: this branch's engine differs from the deployed function); two phones
   over a fake PeerJS. Every seat's moves come from the rule policy on THAT SEAT'S VIEW. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const {loadData} = require("./helpers/extract.js");
const T = require("./helpers/judgetable.js");
const {makeWorld} = require("./helpers/servertransport.js");
const {memKeep, FAST} = require("./helpers/serverphone.js");
const {dealLikeThePage} = require("./helpers/pagedeal.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js"), DawnUILine: require("../ui/line.js")};
const BUILD = "ui-session-drill";
const H = ["iyslander", "viserai"].filter(k => W.HEROES.some(h => h.k === k));
const SP = E.DawnSparring, J = E.DawnJudge;

/* ---- the local table (the Dummy left play.html at T1, user 2026-12-12: the tutorial is a mirror) ---- */
test("modes(): what this page can run", () => {
  const m = S.modes(env);
  assert.deepStrictEqual(Object.keys(m).sort(), ["local", "room", "server"], "no Dummy mode");
  assert.ok(m.local && m.room && m.server);
  assert.deepStrictEqual(S.modes({}), {local: false, server: false, room: false});
  assert.strictEqual(S.modes({...env, SERVER_TABLE: {on: false}}).server, false);
});

test("the Dummy is gone: ?foe=dummy seats a hero, never the vanilla pile", () => {
  const s = S.openLocal({query: {hero: H[0], foe: "dummy", seed: "d1", pace: "0"}}, env);
  assert.ok(s.heroKeys[1] && W.HEROES.some(h => h.k === s.heroKeys[1]), "seat 1 is a hero: " + s.heroKeys[1]);
  assert.notStrictEqual(s.names[1], "The Dummy"); assert.ok(s.heroCard(1));
  assert.strictEqual(s.dummy, undefined, "the surface carries no Dummy flag");
  s.dispose();
});

test("the tutorial's mirror: a hero against itself deals and plays out clean on the judge path", () => {
  const s = S.openLocal({query: {hero: H[0], foe: H[0], seed: "d1", pace: "0", search: "0"}}, env);
  assert.deepStrictEqual(s.heroKeys, [H[0], H[0]]);
  const st0 = s.state();
  assert.strictEqual(st0.sides[1].hp, st0.sides[0].hp, "both seats are the same hero");
  const names = i => st0.sides[i].deck.concat(st0.sides[i].hand).map(c => c.name).sort().join("|");
  assert.strictEqual(names(1), names(0), "seat 1 holds the same deck as seat 0, not a vanilla pile");
  s.start();
  let n = 0;
  while(!s.state().over && n++ < 3000){
    const a = SP.act(s.state(), 0, {search: false});
    if(!a) break;
    assert.strictEqual(s.submit(a), null, "the person's own policy refused: " + JSON.stringify(a));
  }
  const bad = s.events().filter(e => e.t === "policy-refused" || e.t === "stalled");
  assert.deepStrictEqual(bad, []);
  assert.ok(s.state().turn > 3, "the game moved (turn " + s.state().turn + ")");
  assert.deepStrictEqual(E.DawnInvariants.errors(s.state()), []);
  s.dispose();
});

/* ---- a server table, in process ---- */
const settle = (world, ss) => world.settle(ss.map(x => x.channel()).filter(Boolean));
async function driveTable(world, A, B, maxActs){
  const ss = [A, B];
  let acts = 0;
  for(let i = 0; i < maxActs; i++){
    let moved = false;
    for(const x of ss){
      const st = x.state(); if(!st || st.over) continue;
      const a = SP.act(st, x.seat, {search: false});
      if(!a) continue;
      const why = x.submit(a);
      assert.strictEqual(why, null, "seat " + x.seat + " refused its own policy's move: " + why + " " + JSON.stringify(a));
      await settle(world, ss); acts++; moved = true; break;
    }
    if(!moved) break;
  }
  return acts;
}
const throwsOf = [["rock", "scissors"], ["paper", "rock"]];

test("a server table: two surfaces seat, negotiate the lobby, play 60 actions, and agree", async () => {
  const world = makeWorld({seedKey: "ui-session", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const mk = (name, hero, how, code, pick) => S.openNetworked({how, code, hero, build: BUILD, transport: world.transport(name), keep: memKeep(), sleep: FAST.sleep, tune: FAST.tune,
    rand: T.seeded("ui-session|" + name), throwPick: () => pick}, env);
  const A = mk("A", H[0], "server-create", undefined, "rock"), B0 = mk("B", H[1], "server-join", undefined, "scissors");
  await A.start();
  const B = mk("B", H[1], "server-join", A.code(), "scissors");
  await B.start();
  await settle(world, [A, B]);
  for(let i = 0; i < 30 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await settle(world, [A, B]);
  assert.strictEqual(A.phase(), "playing", "A: " + A.phase() + " " + JSON.stringify(A.events()));
  assert.strictEqual(B.phase(), "playing", "B: " + B.phase() + " " + JSON.stringify(B.events()));
  assert.deepStrictEqual([A.seat, B.seat].sort(), [0, 1]);
  assert.deepStrictEqual(A.heroKeys, B.heroKeys);
  const seen = []; A.onStep(e => seen.push(e));
  const acts = await driveTable(world, A, B, 60);
  assert.ok(acts >= 30, "played " + acts);
  assert.ok(seen.length > 5, "onStep heard the commits (" + seen.length + ")");
  assert.ok(seen.every(e => e.prev && e.next && e.action), "onStep carries prev/next/action");
  const [a0, b0] = [A.view(), B.view()];
  for(const i of [0, 1]) assert.strictEqual(a0.sides[i].hp, b0.sides[i].hp, "life agrees at seat " + i);
  assert.strictEqual(A.session().seq(), B.session().seq());
  assert.deepStrictEqual(world.errors, []);
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  /* a surface asked before the game begins refuses, never throws */
  assert.ok(B0.submit({t: "pass"}));
  assert.strictEqual(B0.state(), null);
  A.dispose(); B.dispose();
  assert.strictEqual(A.phase(), "closed");
});

/* ---- two phones, over a fake PeerJS ---- */
const {fakePeerLib} = require("./helpers/fakepeer.js");
test("two phones: a room host and guest negotiate the lobby, deal, play 60 actions, and agree", async () => {
  const Peer = fakePeerLib();
  const mk = (how, hero, pick) => S.openNetworked({how, code: "ABCD", hero, build: BUILD, Peer, rand: T.seeded("room|" + how), throwPick: () => pick}, env);
  const A = mk("room-host", H[0], "rock"), B = mk("room-guest", H[1], "scissors");
  await Promise.all([A.start(), B.start()]);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for(let i = 0; i < 100 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await wait(20);
  assert.strictEqual(A.phase(), "playing", JSON.stringify(A.events()));
  assert.strictEqual(B.phase(), "playing", JSON.stringify(B.events()));
  assert.strictEqual(A.seat, 0); assert.strictEqual(B.seat, 1);
  /* "playing" is the lobby's word; the first snapshot reaches the guest a tick later (v7.26: under load this raced the hero-card check) */
  const dealt = p => { const st = p.session() && p.session().state(); return !!(st && st.sides && st.sides[0] && st.sides[1]); };
  for(let i = 0; i < 200 && !(dealt(A) && dealt(B)); i++) await wait(10);
  assert.ok(dealt(A) && dealt(B), "both phones hold the dealt state");
  /* THE MAT's hero cell on a networked table: each phone resolves both heroes from the keys their sides carry, the same cards a local deal resolves */
  const lo = S.openLocal({query: {hero: H[0], foe: H[1], seed: "hcnet", pace: "0"}}, env);
  for(const i of [0, 1]){ const a = A.heroCard(i), b = B.heroCard(i); assert.ok(a && Array.isArray(a.ty) && a.name, "seat " + i + " has its hero card"); assert.strictEqual(a.name, b.name); assert.strictEqual(a.name, lo.heroCard(i).name); }
  lo.dispose();
  /* a phone's view lags its peer's commit by a tick: act only when both have seen the same commits */
  const quiet = async () => { let same = 0; for(let i = 0; i < 400 && same < 3; i++){ await wait(3); same = A.session().seq() === B.session().seq() ? same + 1 : 0; } };
  let acts = 0;
  for(let i = 0; i < 60; i++){
    let moved = false;
    await quiet();
    for(const x of [A, B]){
      const st = x.state(); if(!st || st.over) continue;
      const a = SP.act(st, x.seat, {search: false}); if(!a) continue;
      assert.strictEqual(x.submit(a), null); acts++; moved = true; break;
    }
    if(!moved) await wait(15);
  }
  assert.ok(acts >= 30, "played " + acts);
  for(const i of [0, 1]) assert.strictEqual(A.view().sides[i].hp, B.view().sides[i].hp);
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  /* A ROOM IS LEAN (M13 S3c): both decks committed in the lobby, each phone steps its own copy, and neither copy ever
     held the other's hand or deck — they agree on the canary (the common part) only */
  for(const p of [A, B]){ const lb = p.lobby(); assert.ok(lb.lean && lb.deckCs.every(c => /^[0-9a-f]{64}$/.test(c)) && lb.seedH, "a lean lobby, both decks committed, the seed open"); assert.strictEqual(p.session().lean, true); }
  assert.strictEqual(A.session().hash(), B.session().hash(), "the canary agrees");
  /* re-masking a phone's copy from its own seat changes nothing on the foe's side: it held no card that seat may not see
     (a known card — a reveal, the known bottom — stands as itself, as in the truth's view) */
  const V = env.DawnView, Wr = env.DawnWire;
  for(const [p, foe] of [[A, 1], [B, 0]]){ const st = p.state(), sd = st.sides[foe];
    assert.ok(sd.deck.length && sd.deck.some(c => V.isPh(c)), "the foe's deck is placeholders");
    assert.strictEqual(Wr.hash(V.level(V.reView(st, 1 - foe).sides[foe], 0)), Wr.hash(V.level(sd, 0)), "seat " + (1 - foe) + "'s copy holds nothing of the foe's it may not see"); }
  A.dispose(); B.dispose();
});

/* M13 S4: a room played to the END opens both deck seeds (lobby `deckr`) and each phone audits the whole game by replaying
   its log (net.js `auditLean`, drilled hard in test/leanaudit.test.js); a phone whose foe never opens its deck reads a forfeit */
async function roomToEnd(tag, o){
  o = o || {};
  const Peer = fakePeerLib();
  const mk = (how, hero, pick) => S.openNetworked({how, code: tag, hero, build: BUILD, Peer, rand: T.seeded("s4|" + tag + how), throwPick: () => pick, revealMs: o.revealMs}, env);
  const A = mk("room-host", H[0], "rock"), B = mk("room-guest", H[1], "scissors");
  await Promise.all([A.start(), B.start()]);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  for(let i = 0; i < 300 && !(A.state() && B.state() && A.state().sides && B.state().sides); i++) await wait(10);
  if(o.mute) o.mute(A, B);
  const quiet = async () => { let same = 0; for(let i = 0; i < 400 && same < 2; i++){ await wait(1); same = A.session().seq() === B.session().seq() ? same + 1 : 0; } };
  for(let i = 0; i < 4000 && !(A.state().over && B.state().over); i++){
    await quiet();
    let moved = false;
    for(const x of [A, B]){
      const st = x.state(); if(!st || st.over) continue;
      const a = SP.act(st, x.seat, {search: false}); if(!a) continue;
      if(x.submit(a) == null){ moved = true; break; }
    }
    if(!moved) await wait(5);
  }
  return {A, B, wait};
}
test("two phones (S4): a room played to the end opens both decks and each phone's audit of the whole game passes", async () => {
  const {A, B, wait} = await roomToEnd("FAWN");
  assert.ok(A.state().over && B.state().over, "the game ended");
  for(let i = 0; i < 200 && !(A.audit() && B.audit()); i++) await wait(10);
  for(const p of [A, B]){
    assert.ok(p.audit() && p.audit().ok, "seat " + p.seat + "'s audit: " + JSON.stringify(p.audit()));
    assert.strictEqual(p.audit().steps, A.session().log().length);
    assert.ok(p.lobby().deckRs.every(x => typeof x === "string"), "both deck seeds open");
    assert.ok(p.events().some(e => e.t === "audit" && e.ok));
  }
  /* S5: each phone holds the RECORD; two honest phones hold the same one, and the dispute replayer passes it */
  assert.ok(A.audit().record && B.audit().record, "both phones hold a record");
  assert.strictEqual(JSON.stringify(A.audit().record), JSON.stringify(B.audit().record));
  assert.strictEqual(A.audit().record.match, "FAWN");
  assert.deepStrictEqual(A.events().concat(B.events()).filter(e => e.t === "refused" || e.t === "fault"), []);
  A.dispose(); B.dispose();
});
test("two phones (S4): a foe that never opens its deck is a forfeit on the other phone", async () => {
  /* the guest's lobby frames stop crossing once the game is dealt: its `deckr` never reaches the host */
  const mute = (A, B) => { const ch = B.channel(), send = ch.send.bind(ch); ch.send = f => f && f.ch === "lobby" ? undefined : send(f); };
  const {A, B, wait} = await roomToEnd("MUTE", {revealMs: 150, mute});
  assert.ok(A.state().over, "the game ended");
  for(let i = 0; i < 100 && !A.audit(); i++) await wait(10);
  assert.deepStrictEqual([A.audit().ok, A.audit().forfeit], [false, 1], JSON.stringify(A.audit()));
  assert.strictEqual(A.audit().record, undefined, "a forfeit carries no record (the foe's deck never opened)");
  A.dispose(); B.dispose();
});

/* ---- the coin, rematch, the door ---- */
test("seating(): the coin off the seed, the winner chooses, the AI winner always goes first", () => {
  let p = null, a = null;
  for(let n = 0; n < 40 && !(p && a); n++){ const c = S.coinCall("coin" + n, env); if(c.winner === 0) p = p || "coin" + n; else a = a || "coin" + n; }
  assert.ok(p && a, "both coin sides occur");
  assert.deepStrictEqual(S.coinCall(p, env), {winner: 0, first: null, needsChoice: true});
  assert.strictEqual(S.coinCall(p, env, "first").first, 0);
  assert.strictEqual(S.coinCall(p, env, "second").first, 1);
  assert.deepStrictEqual(S.coinCall(a, env), {winner: 1, first: 1, needsChoice: false});
  assert.deepStrictEqual(S.coinCall(a, env, "second"), {winner: 1, first: 1, needsChoice: false}, "the AI's call is a rule, not the person's choice");
  assert.deepStrictEqual(S.coinCall(p, env), S.coinCall(p, env), "reproducible from the seed");
  /* openLocal takes the call */
  assert.strictEqual(S.openLocal({query: {hero: H[0], foe: H[1], seed: "f1", pace: "0"}, first: 1}, env).state().turnPlayer, 1);
});

for(const foe of ["hero", "mirror"]){
  test("local rematch (" + foe + "): same heroes, a fresh seed, the coin's first turn; the old table is disposed", () => {
    const s = S.openLocal({query: {hero: H[0], foe: foe === "mirror" ? H[0] : H[1], seed: "r1", pace: "0"}}, env);
    const r = s.rematch({seed: "r2", choice: "second"});
    assert.strictEqual(r.pick.seed, "r2"); assert.notStrictEqual(r.pick.seed, s.pick.seed);
    assert.strictEqual(r.pick.hero, s.pick.hero); assert.strictEqual(r.pick.foe, s.pick.foe);
    assert.strictEqual(r.pick.foe, foe === "mirror" ? H[0] : H[1]);
    const want = S.coinCall("r2", env, "second");
    assert.deepStrictEqual(r.seating, want);
    assert.strictEqual(r.state().turnPlayer, want.first);
    assert.notDeepStrictEqual(r.state().sides[0].hand.map(c => c.uid + c.name), s.state().sides[0].hand.map(c => c.uid + c.name), "a fresh deal");
    r.start();
    assert.strictEqual(r.rematch({seed: "r3", first: 1}).state().turnPlayer, 1, "an explicit first beats the coin");
    r.dispose();
  });
}

test("modes(): the ?server= door, read the way index.html does", () => {
  const mem = new Map(); const ls = {getItem: k => mem.has(k) ? mem.get(k) : null, setItem: (k, v) => mem.set(k, v)};
  const at = (search, on) => S.modes({...env, SERVER_TABLE: {on}, localStorage: ls, location: {search}}).server;
  assert.strictEqual(at("", false), false);
  assert.strictEqual(at("", true), true);
  assert.strictEqual(at("?server=1", false), true, "the tester's door opens it");
  assert.strictEqual(at("", false), true, "and is remembered");
  assert.strictEqual(at("?server=0", true), false, "?server=0 closes it and forgets");
  assert.strictEqual(at("", true), false);
  assert.strictEqual(S.modes({...env, SERVER_TABLE: {on: true}, localStorage: {getItem(){ throw new Error("blocked"); }, setItem(){ throw new Error("blocked"); }}, location: {search: ""}}).server, true, "blocked storage never throws");
});

/* ---- the lobby's coin, driven by the flow; and a server rematch ---- */
async function seatServer(world, mk, A, B){
  await A.start(); await B.start();
  await settle(world, [A, B]);
}
test("a server table: the throw and the seating call wait for the person (manual), then the game plays; the coin reads out", async () => {
  const world = makeWorld({seedKey: "ui-manual", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const mk = (name, hero, how, code, pick, extra) => S.openNetworked({how, code, hero, build: BUILD, transport: world.transport(name), keep: memKeep(), sleep: FAST.sleep, tune: FAST.tune,
    rand: T.seeded("ui-manual|" + name), throwPick: () => pick, ...(extra || {})}, env);
  const A = mk("A", H[0], "server-create", undefined, "rock", {manual: {throw: true, seat: true}});
  await A.start();
  const B = mk("B", H[1], "server-join", A.code(), "scissors");
  await B.start();
  const seenAwait = []; A.onAwait(x => seenAwait.push(x));
  for(let i = 0; i < 20 && A.awaiting() !== "throw"; i++) await settle(world, [A, B]);
  assert.strictEqual(A.awaiting(), "throw", "paused at its own throw: " + A.phase());
  assert.strictEqual(B.phase(), "lobby", "the other seat waits on it");
  assert.ok(A.throwNow("lizard"), "a bad throw is refused");
  assert.strictEqual(A.throwNow("rock"), null);
  assert.ok(A.throwNow("rock"), "a second throw is refused");
  for(let i = 0; i < 20 && A.awaiting() !== "seat"; i++) await settle(world, [A, B]);
  assert.strictEqual(A.awaiting(), "seat", "rock beats scissors: A calls the seating");
  assert.strictEqual(A.coin().winner, A.seat);
  assert.strictEqual(A.coin().first, null);
  assert.ok(A.callSeating("sideways"));
  assert.strictEqual(A.callSeating("second"), null);
  for(let i = 0; i < 20 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await settle(world, [A, B]);
  assert.strictEqual(A.phase(), "playing", JSON.stringify(A.events()));
  assert.strictEqual(A.coin().first, B.seat, "second means the other seat goes first");
  assert.strictEqual(A.state().turnPlayer, B.seat);
  assert.deepStrictEqual(seenAwait.filter(Boolean), ["throw", "seat"]);
  assert.strictEqual(A.awaiting(), null);
  A.dispose(); B.dispose();
});

test("a server table: a rematch needs both to ask, then again() sits both at the new table", async () => {
  const world = makeWorld({seedKey: "ui-rematch", build: BUILD, deal: spec => dealLikeThePage(spec)});
  const mk = (name, hero, how, code, pick) => S.openNetworked({how, code, hero, build: BUILD, transport: world.transport(name), keep: memKeep(), sleep: FAST.sleep, tune: FAST.tune,
    rand: T.seeded("ui-rematch|" + name), throwPick: () => pick}, env);
  const A = mk("A", H[0], "server-create", undefined, "rock"); await A.start();
  const B = mk("B", H[1], "server-join", A.code(), "scissors"); await B.start();
  for(let i = 0; i < 20 && !(A.phase() === "playing" && B.phase() === "playing"); i++) await settle(world, [A, B]);
  assert.strictEqual(A.phase(), "playing");
  await assert.rejects(A.askRematch(), e => e.why === "rematch-playing", "not while the game is on");
  await assert.rejects(A.again(), e => e.why === "no-rematch");
  const heard = []; B.onRematch(r => heard.push(r));
  assert.strictEqual(B.submit({t: "concede"}), null);
  await settle(world, [A, B]);
  assert.strictEqual(A.phase(), "ended");
  assert.strictEqual((await A.askRematch()).state, "waiting");
  await settle(world, [A, B]);
  assert.ok(B.rematch().theirs && heard.length, "the other seat hears the ask");
  const old = A.code();
  assert.strictEqual((await B.askRematch()).state, "ready");
  await settle(world, [A, B]);
  const [A2, B2] = await Promise.all([A.again(), B.again()]);
  assert.notStrictEqual(A2.code(), old);
  assert.strictEqual(A2.code(), B2.code());
  assert.strictEqual(A.phase(), "closed");
  for(let i = 0; i < 30 && !(A2.phase() === "playing" && B2.phase() === "playing"); i++) await settle(world, [A2, B2]);
  assert.strictEqual(A2.phase(), "playing", JSON.stringify(A2.events()));
  assert.strictEqual(B2.phase(), "playing");
  A2.dispose(); B2.dispose();
});

test("two phones: a room has no rematch protocol, and says so", async () => {
  const Peer = fakePeerLib();
  const mk = (how, hero, pick) => S.openNetworked({how, code: "WXYZ", hero, build: BUILD, Peer, rand: T.seeded("rm|" + how), throwPick: () => pick}, env);
  const A = mk("room-host", H[0], "rock"), B = mk("room-guest", H[1], "scissors");
  await Promise.all([A.start(), B.start()]);
  assert.strictEqual(A.rematch(), null);
  await assert.rejects(A.askRematch(), e => e.why === "no-rematch");
  await assert.rejects(A.again(), e => e.why === "no-rematch");
  A.dispose(); B.dispose();
});

/* THE PAGER's mat pages want each hero's resolved card, beside heroArt (ui/table.js `Live` hands it to DawnUIMat.model as ctx.hero) */
test("the session surfaces carry heroCard(seat) beside heroArt(seat): the resolved hero card (and for a mirror, both seats)", () => {
  const s = S.openLocal({query: {hero: H[0], foe: H[1], seed: "hc1", pace: "0"}}, env);
  [0, 1].forEach(i => { const c = s.heroCard(i); assert.ok(c && c.name && Array.isArray(c.ty), "seat " + i + " has its hero card"); assert.strictEqual(s.heroArt(i), c.img || null); });
  s.dispose();
  const d = S.openLocal({query: {hero: H[0], foe: H[0], seed: "hc2", pace: "0"}}, env);
  assert.strictEqual(d.heroCard(1).name, d.heroCard(0).name); d.dispose();
});

/* THE LINGER (user, 2026-11-29): at the human pace the AI's next move waits while the table still announces (holdWhile), and
   moves once the announcer is idle. Real timers: the first tick is aiPace's 500 ms. Sabotage: a `later` that ignores `busy`
   acts at ~500 ms while the table is still announcing, and the first assertion fails. */
test("the human pace: the AI's tick waits while the table is busy announcing, then acts", async () => {
  const s = S.openLocal({query: {hero: H[0], foe: H[1], seed: "linger1", search: "0"}, first: 1}, env);
  assert.strictEqual(s.pick.pace, -1, "no ?pace: the human pace");
  let busy = true, steps = 0;
  s.onStep(() => steps++);
  s.holdWhile(() => busy);
  s.start();
  await new Promise(r => setTimeout(r, 1200));
  assert.strictEqual(steps, 0, "the AI held its move while the announcer was busy");
  busy = false;
  await new Promise(r => setTimeout(r, 400));
  assert.ok(steps >= 1, "the announcer idle, the AI moved");
  s.dispose();
});

/* W3: AND FOR A PERSON WHO IS READING (waitWhile): a tip, the menu or the notepad over a table alone holds the AI with NO cap (the announcer's
   hold gives up after 6 s). The clock is moved on by hand. Sabotage: count `held` against BUSY_CAP and the AI moves at the second look. */
test("the human pace: the AI waits for as long as something is being read, past the announcer's cap, then acts", async () => {
  const s = S.openLocal({query: {hero: H[0], foe: H[1], seed: "linger1", search: "0"}, first: 1}, env), real = Date.now;
  let reading = true, steps = 0, on = 0;
  s.onStep(() => steps++);
  s.waitWhile(() => reading);
  Date.now = () => real() + on;
  try {
    s.start();
    await new Promise(r => setTimeout(r, 900));
    on = 60000;
    await new Promise(r => setTimeout(r, 400));
    assert.strictEqual(steps, 0, "a minute on, the AI still waits for the reader");
    reading = false;
    await new Promise(r => setTimeout(r, 400));
    assert.ok(steps >= 1, "read: the AI moved");
  } finally { Date.now = real; s.dispose(); }
});

/* V7: Menu > Speed reaches the foe's own pace (it was a flat 2 s before every play at every speed); read at each tick */
test("the foe's pace follows the player's Speed; Standard is unchanged", () => {
  let v = null; const at = (s, a) => { v = s; return S.paceNow({localStorage: {getItem: k => k === "dawnui.speed" ? v : null}})(null, a); };
  const play = {t: "play"}, wall = {t: "defend"}, pass = {t: "pass"};
  [null, "standard", "nonsense"].forEach(s => assert.deepStrictEqual([at(s, play), at(s, wall), at(s, pass), at(s, null)], [2000, 900, 110, 500]));
  assert.deepStrictEqual([at("quick", play), at("quick", wall)], [1200, 540]);
  assert.deepStrictEqual([at("instant", play), at("instant", wall)], [300, 135]);
  assert.strictEqual(S.paceNow({})(null, play), 2000, "blocked storage is Standard");
});
