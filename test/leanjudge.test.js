/* test/leanjudge.test.js — THE JUDGE'S CLOCK (B4; docs/MULTIPLAYER.md 2.5 to 2.8): two real lean sessions signing with real keys (test/helpers/leanreturn.js), the real
   server (server/referee.js `opCall`, `leanClaim`) over a clock the drill moves. engine/court.js is the rule, net.js `stand`/`hear` the phones' half. The rows of 2.7's
   table are drills (1) to (5); the rest are the ways to cheat a clock. Every drill runs against the server as it is and against a sabotage it must see. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path");
const F = require("./helpers/serverfakes.js"), P = require("./helpers/leanplay.js");
const {table} = require("./helpers/leanreturn.js");
const H = require("../engine/heads.js"), L = require("../engine/lobby.js"), N = require("../engine/net.js"), V = require("../engine/view.js");
const {J, SP} = require("../tools/selfplay.js");
const ROOT = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
/* the server, with one line of it (or of the court's) changed */
function loadServer(edits){
  const src = {"server/referee.js": read("server/referee.js"), "engine/court.js": read("engine/court.js")};
  for(const [f, a, b] of edits || []){ assert.equal(src[f].split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src[f] = src[f].replace(a, () => b); }
  const load = (f, req) => { const m = {exports: {}}; new Function("module", "exports", "require", "self", src[f])(m, m.exports, req, undefined); return m.exports; };
  const court = load("engine/court.js", p => require(path.join(ROOT, "engine", p)));
  return load("server/referee.js", p => /court\.js$/.test(p) ? court : require(path.join(ROOT, "server", p)));
}
const jsonb = v => Array.isArray(v) ? v.map(jsonb) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, jsonb(v[k])])) : v;
const json = v => JSON.parse(JSON.stringify(v)), MIN = 60000;
let KEYS = null;

/* a table of two: `T` the phones and their line, `say(seat, word)` this phone's word to the server, `take(seat, r)` what the answer gives it */
async function sit(server, o){
  o = o || {};
  const k = KEYS || (KEYS = [await H.mint(), await H.mint()]);
  const T = table(o.heroes || ["enigma", "azalea"], {rules: o.rules || L.RANKED_RULES, pks: k.map(x => x.pk), heads: (lob, seat) => H.of(lob, seat, k[seat])});
  /* a row goes through Postgres's jsonb and back: the keys of every object come home in another order, and no signature or move may care */
  const mem = F.memStore(), store = {...mem, put: (id, row, v) => mem.put(id, jsonb(row), v)}, idp = F.memIdentity(), rat = F.withRatings(), logs = [], pokes = [0, 0];
  let clock = 1700000000000;
  const deps = {store, broadcast: (topic, p) => { for(const s of [0, 1]) if(topic === server.topic(id, s, keys[s]) && p.frames.some(f => f.ch === "court")){ assert.deepEqual(p.frames, [{ch: "court"}], "a poke says nothing"); pokes[s]++; } },
    deal: spec => ({state: P.deal(spec)}), build: "b", now: () => clock, rand: () => () => 0.5, recordSpot: 0,
    identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), log: e => logs.push(String(e && e.message || e)), ...rat.deps()};
  const go = async req => json(await server.handle(json(req), deps));
  const pl = (pid, name) => { const tok = idp.issue(pid); idp.rename(pid, name, server.nameFold(name)); return tok; };
  const toks = [pl("P-alpha", "Alpha One"), pl("P-bravo", "Bravo Two")], keys = [null, null];
  const id = (await go({op: "create", identity: {token: toks[0]}, ranked: true, lean: true})).table;
  for(const tok of toks){ const a = await go({op: "join", table: id, identity: {token: tok}}); keys[a.seat] = a.frames.find(f => f.ch === "judge" && f.key).key; }
  for(const seat of [0, 1]) assert.ok((await go({op: "commit", table: id, seat, key: keys[seat], heroes: T.lob.heroes, deckC: T.lob.deckCs[seat], pk: T.lob.pks[seat], ...(seat ? {} : {seedC: T.lob.seedC})})).ok);
  const X = {T, k, id, keys, store, rat, logs, pokes, go, tick: ms => { clock += ms; }, on: () => J.waitingOn(T.truth()),
    ask: seat => go({op: "call", table: id, seat, key: keys[seat]}),
    say: async (seat, word, bend) => { let st = json(await T.ss[seat].stand()); if(bend) st = await bend(st); return go({op: "call", table: id, seat, key: keys[seat], ...st, ...(word || {})}); },
    take: (seat, r) => r.foe ? T.ss[seat].hear(r.foe) : null,
    half: (seat, x) => { const s = T.ss[seat], st = s.state(), r = L.leanRecord({...T.lob, deckRs: [null, null]}, (x && x.log) || s.log(), {half: seat, deckSeed: T.deckSeeds[seat], match: id, over: st.over, turns: st.turn, proof: (x && x.proof) || s.proof()});
      return go({op: "claim", table: id, seat, key: keys[seat], record: r, turns: st.turn}); },
    signs: async n => { for(let i = 0; i < 40; i++){ await new Promise(r => setTimeout(r, i < 3 ? 0 : 2)); T.pump(-1); if(T.ss.every(s => s.proof().head && s.proof().head.n === T.ss[0].seq())) return; } },
    /* `n` moves, then on until `until(X)`; every head signed and delivered */
    play: async (n, until) => { for(let i = 0; i < n || (until && !until(X)); i++) if(!T.step()) break; T.pump(-1); T.follow(); await X.signs(); assert.ok(!T.truth().over, "the game is still going"); },
    act: seat => { const a = SP.act(T.truth(), seat, {search: false}); assert.ok(a && !J.legal(T.truth(), a, seat)); return a; },
    row: () => store.row(id)};
  if(o.play !== 0) await X.play(o.play || 40, o.until);
  return X;
}
const cut = X => { X.T.kill([], 0); };            /* the line dies, the pages live */
const forfeit = (X, r, winner) => { assert.deepEqual([r.ok, r.result && r.result.winner, r.result && r.result.how, X.rat.results.size], [true, winner, "forfeit", 1], JSON.stringify(r)); };
const plays = (X, r) => { assert.ok(r.ok && !r.result && !r.disputed, JSON.stringify(r)); assert.equal(X.rat.results.size, 0); };

const D = {};
/* (1) one phone answers the server, the other does not: its 2:00 gone, it loses, and not a second before */
D.silent = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe; cut(X);
  const r = await X.say(me, {call: true});
  plays(X, r); assert.deepEqual([r.court.on, r.court.left, r.court.n], [foe, 2 * MIN, X.T.ss[me].seq()]); assert.equal(X.pokes[foe], 1, "the silent phone is told");
  X.tick(2 * MIN - 1); plays(X, await X.ask(me)); X.tick(1); forfeit(X, await X.ask(me), me);
};
/* (1b) and so when the silent phone itself comes back too late */
D.late = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe; cut(X);
  await X.say(me, {call: true}); X.tick(2 * MIN + 5000); X.T.ss[foe].submit(X.act(foe));
  forfeit(X, await X.say(foe, {call: true}), me);
};
/* (2) both answer, their games differ in length: the longer one is the game, the shorter phone gets the move and plays on */
D.lengths = async server => {
  const X = await sit(server, {until: X => X.on() === 1}), T = X.T;
  /* the host has taken the guest's move; the line dies before the answer reaches the guest */
  const n = T.ss[1].seq(); assert.equal(T.ss[1].submit(X.act(1)), null); T.pump(1); T.follow(); cut(X);
  assert.deepEqual([T.ss[0].seq(), T.ss[1].seq()], [n + 1, n]);
  const a = await X.say(1, {call: true}); plays(X, a);                       /* the guest shows its step: the host owes */
  assert.deepEqual([a.court.on, a.court.n], [0, n]);
  const b = await X.say(0, {}); plays(X, b); assert.equal(b.court.on, null, "the longer game stops the clock");
  const c = await X.ask(1); assert.equal(X.take(1, c), null);
  assert.equal(T.ss[1].seq(), n + 1); assert.equal(T.ss[1].hash(), T.ss[0].hash()); assert.ok(!T.ss[1].pending(), "its own step is off its hands");
};
/* (3) both answer and cannot reach each other: play goes on through the judge, either way round, and the two copies stay one */
D.through = async server => {
  const X = await sit(server), T = X.T; cut(X);
  let steps = 0; const who = [0, 0];
  for(let i = 0; i < 12; i++){
    const on = X.on(), foe = 1 - on; assert.equal(T.ss[on].submit(X.act(on)), null);
    X.tick(11 * MIN);                                                        /* (the pace of calls is drill `pace`) */
    const a = await X.say(on, {call: true}); assert.equal(a.court.on, foe, "a step shown is the other's to answer");
    const b = await X.ask(foe); assert.equal(X.take(foe, b), null); assert.equal(T.ss[foe].seq(), T.ss[on].seq() + 1, "it finished the step");
    const c = await X.say(foe, {}); plays(X, c); assert.equal(c.court.on, null);
    assert.equal(X.take(on, await X.ask(on)), null); assert.equal(T.ss[on].hash(), T.ss[foe].hash());
    T.follow(); steps++; who[on]++;
  }
  assert.ok(who[0] && who[1], "each phone's moves went through: " + who);
  T.back(); await X.signs(); assert.equal(T.ss[0].hash(), T.ss[1].hash(), "and the line, back, finds one game"); assert.ok(T.step() !== undefined);
  T.pump(-1); assert.equal(T.ss[0].seq(), T.ss[1].seq()); assert.ok(T.ss[0].seq() > 40 + steps - 1);
  assert.deepEqual(T.events.filter(e => /desync|diverged|refused|mismatch|cut-back/.test(e.t)), []);
};
/* (4) both answer and both refuse to move: the one the game waits on runs out, whatever it says about its time */
D.refuse = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe;
  await X.say(me, {call: true}); X.tick(1000);
  const h = await X.say(foe, {left: 80000}); assert.equal(h.court.grace, 165000, "never more than a rope and two candles"); assert.equal(h.court.left, 2 * MIN, "its own time is not the judge's");
  X.tick(165000); const h2 = await X.say(foe, {left: 165}); assert.equal(h2.court.grace, 0, "once for one position");
  await X.say(me, {call: true}); X.tick(2 * MIN - 1); plays(X, await X.ask(me)); X.tick(1); forfeit(X, await X.ask(me), me);
};
/* (5) a signature that does not fit: that record is false, its seat loses. Here a phone signs that the game waits on the OTHER */
D.falseHead = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe, tag = H.tagOf(X.T.lob);
  await X.say(me, {call: true});
  const r = await X.say(foe, {}, async st => { const at = {...st.at, on: me}; return {...st, step: null, at: {...at, g: await H.of(X.T.lob, foe, X.k[foe]).sign(H.text(tag, at))}}; });
  assert.equal(r.parted, true); assert.equal(r.court.on, null, "nothing is timed until the games are replayed");
  assert.equal((await X.ask(me)).parted, true);
  const a = await X.half(me); assert.equal(a.waiting, true); assert.ok(X.pokes[foe] > 1);
  forfeit(X, await X.half(foe), me); assert.deepEqual(X.row().audit.failed, [foe]);
};
/* (5b) a log with a move its foe never made in it: cut there, and the game stands */
D.invented = async server => {
  const X = await sit(server, {until: X => X.on() === 1}), T = X.T, n = T.ss[1].seq();
  /* the host's own page is honest until here; then it writes the guest a move (a real, legal one: the worst it can do) */
  T.ss[1].submit(X.act(1)); T.pump(-1); T.follow(); const forged = T.ss[0].log(); assert.ok(forged.length > n);
  const true1 = T.ss[1].log().slice(0, n), proof = {head: null, drift: []};
  await X.half(1, {log: true1, proof}); const r = await X.half(0, {log: forged.slice(0, n + 1), proof});
  plays(X, r); assert.equal(r.stands.n, n, "the guest never signed it"); assert.equal(r.stands.on, 1);
  /* with the guest's own signature on it, the same log is the game */
  await X.signs(); const hd = json(T.ss[0].proof().head); assert.ok(hd.n > n);
  await X.half(1, {log: true1, proof}); const r2 = await X.half(0, {log: forged.slice(0, hd.n), proof: {head: hd, drift: []}});
  plays(X, r2); assert.equal(r2.stands.n, hd.n);
};
/* the two logs fork, and one of them carries the other seat's own signature: the seat that signed both ways loses */
D.fork = async server => {
  const X = await sit(server, {until: X => X.on() === 1}), T = X.T, n = T.ss[1].seq(), truth = T.truth();
  T.ss[1].submit(X.act(1)); T.pump(-1); T.follow(); await X.signs();
  const host = T.ss[0].log().slice(0, n + 1), hd = json(T.ss[0].proof().head); assert.ok(hd.n >= n + 1);
  /* the guest's story: it did something else there */
  const other = J.moves(truth, 1).map(m => m.a || m).find(a => a && !J.legal(truth, a, 1) && JSON.stringify(a) !== JSON.stringify((({rv, ...a}) => a)(host[n].action))) || {t: "concede"};
  const S2 = N.createSession({seat: 1, host: true, lean: true, state: V.leanCopy(P.deal(L.matchSpec(T.lob, {seat: 1, deckSeed: T.deckSeeds[1]})), 1), clock: L.clockOf(T.lob.rules), reduce: J.reduce, legal: J.legal, seal: J.seal, stamp: J.ownReveals,
    common: V.common, pack: P.slim, unpack: P.fat, restore: {log: json(host.slice(0, n)), next: 999}});
  S2.receive({t: "hello", proto: N.PROTO, wireV: require("../engine/wire.js").WIRE_V, seat: 0, lean: true, have: n, hh: host[n - 1].h}); S2.submit(other); S2.receive({t: "answer", id: 999, rv: []});
  assert.equal(S2.seq(), n + 1, "the guest's other move is a legal one");
  const full = T.ss[0].log().slice(0, hd.n);
  await X.half(0, {log: full, proof: {head: hd, drift: []}});
  forfeit(X, await X.half(1, {log: S2.log(), proof: {head: null, drift: []}}), 0); assert.deepEqual(X.row().audit.failed, [1]);
};

/* THE WAYS TO CHEAT A CLOCK. A phone calls the judge again and again on a player who is only thinking: it costs that player nothing */
D.falseCalls = async server => {
  const X = await sit(server, {play: 20}); let calls = 0;
  for(let i = 0; i < 40 && calls < 5; i++){
    const on = X.on(), me = 1 - on;
    if(me !== 0){ if(!X.T.step()) break; X.T.pump(-1); X.T.follow(); await X.signs(); continue; }
    X.tick(45000); const r = await X.say(0, {call: true}); assert.equal(r.court.on, 1); calls++;
    X.tick(2000); const h = await X.say(1, {left: 150}); assert.equal(h.court.left, 2 * MIN);
    X.tick(40000); assert.equal(X.T.ss[1].submit(X.act(1)), null); X.T.pump(-1); X.T.follow(); await X.signs();
    const m = await X.say(1, {}); assert.equal(m.court.on, null);
  }
  assert.equal(calls, 5); assert.deepEqual(X.row().court.used, [0, 0]);
};
/* a phone cuts the line while the other holds a move ready, then calls it silent */
D.cutLine = async server => {
  const X = await sit(server), on = X.on(), bad = 1 - on; X.T.ss[on].submit(X.act(on)); cut(X);
  await X.say(bad, {call: true}); X.tick(3000);
  const r = await X.say(on, {call: true}); assert.equal(r.court.on, bad, "the clock is the other's now");
  X.tick(2 * MIN); forfeit(X, await X.ask(on), on);
};
/* "I am here" with nothing to show, a head taken back, a stranger's signature, a call on oneself, two calls in a breath */
D.refusals = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe, T = X.T, tag = H.tagOf(T.lob);
  const no = (r, w) => assert.deepEqual([r.ok, r.refused], [false, w], JSON.stringify(r));
  no(await X.say(me, {call: true}, st => ({...st, at: {...st.at, n: st.at.n + 1}})), "bad-request");
  no(await X.say(me, {call: true}, st => ({...st, at: {...st.at, on: null}})), "bad-head");
  no(await X.say(me, {call: true}, async st => ({...st, at: {...st.at, g: await H.of(T.lob, foe, X.k[foe]).sign(H.text(tag, st.at))}})), "bad-head");
  no(await X.say(me, {call: true}, st => ({...st, known: st.known && {...st.known, on: null}})), "bad-head");
  no(await X.say(me, {call: true}, st => ({...st, moves: [{seq: 1}]})), "bad-request");
  no(await X.go({op: "call", table: X.id, seat: me, key: "x".repeat(32)}), "auth");
  assert.equal(X.row().court, undefined, "nothing was written");
  const self = await X.say(foe, {call: true}); assert.equal(self.court.on, null, "the game waits on the caller itself");
  await X.play(1); const on = X.on(), r = await X.say(1 - on, {call: true}); assert.equal(r.court.on, on);
  const old = json(await T.ss[on].stand()); await X.say(on, {}, st => st);
  /* its move is made and signed; the older head is no way back */
  T.ss[on].submit(X.act(on)); T.pump(-1); T.follow(); await X.signs(); assert.equal((await X.say(on, {})).court.on, null);
  no(await X.go({op: "call", table: X.id, seat: on, key: X.keys[on], ...old}), "behind");
};
/* the pace of calls: forty seconds apart, then ten minutes; the word itself is kept either way */
D.pace = async server => {
  const X = await sit(server, {play: 30}); let calls = 0;
  for(let i = 0; i < 80 && calls < 6; i++){
    if(X.on() === 1){
      const r = await X.say(0, {call: true});
      if(calls > 0){ assert.equal(r.early, calls < 5 ? 40000 : 10 * MIN, "call " + (calls + 1)); assert.equal(r.court.on, null); X.tick(r.early); assert.equal((await X.say(0, {call: true})).court.on, 1); }
      calls++;
    }
    if(!X.T.step()) break; X.T.pump(-1); X.T.follow(); await X.signs(); await X.say(0, {});
  }
  assert.equal(calls, 6);
};
/* 2:00 is for the whole game, not for each call */
D.adds = async server => {
  const X = await sit(server, {play: 20}); let spent = 0;
  for(let i = 0; i < 40; i++){
    if(X.on() !== 1){ X.T.step(); X.T.pump(-1); X.T.follow(); await X.signs(); continue; }
    X.tick(11 * MIN); const r = await X.say(0, {call: true}); assert.equal(r.court.left, 2 * MIN - spent);
    if(spent === 90000){ X.tick(30000); return forfeit(X, await X.ask(0), 0); }
    X.tick(45000); spent += 45000; X.T.step(); X.T.pump(-1); X.T.follow(); await X.signs(); await X.say(1, {});
  }
  assert.fail("the guest was never called three times");
};
/* a server that lost the caller's word that play went on would time a player who had moved: the caller's own word stops the clock for nothing */
D.wentOn = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe;
  await X.say(me, {call: true}); X.T.step(); X.T.pump(-1); X.T.follow(); await X.signs(); X.tick(10 * MIN);
  const r = await X.say(me, {}); plays(X, r); assert.equal(r.court.on, null); assert.deepEqual(X.row().court.used, [0, 0]);
};
/* two mid-game verdicts a seat, and the ruling binds: a game that left it earlier is refused */
D.appeals = async server => {
  const X = await sit(server), foe = X.on(), me = 1 - foe, n = X.T.ss[0].seq();
  for(const i of [1, 2]){ assert.equal((await X.half(me)).waiting, true); const r = await X.half(foe); plays(X, r); assert.deepEqual([r.stands.n, r.stands.on], [n, foe], "verdict " + i); }
  assert.equal((await X.half(me)).refused, "claim-cap"); assert.equal((await X.half(foe)).waiting, true, "the other seat still may");
  const tag = H.tagOf(X.T.lob), log = X.T.ss[foe].log().slice(0, n - 3).map(({t, ...c}) => c), at = {n: n - 3, c: log.reduce((x, c) => L.chainStep(x, c.h), ""), on: me, k: [[null, 0, 2, 0], [null, 0, 2, 0]]};
  const old = {at: {...at, g: await H.of(X.T.lob, foe, X.k[foe]).sign(H.text(tag, at))}, known: null, moves: log, step: null};
  assert.equal((await X.go({op: "call", table: X.id, seat: foe, key: X.keys[foe], ...old})).refused, "off-ruling");
  assert.equal((await X.say(me, {call: true})).court.on, foe, "and the clock runs again from the next call");
};
/* the game is over and the loser never opens its deck: with its own signature on the end, 2:00; a mid-game half alone gives the other phone a whole rope more */
D.reveal = async server => {
  const X = await sit(server); const a = await X.half(1 - X.on()); assert.equal(a.wait, 2 * MIN + 165000, "one phone's story");
  const Y = await sit(server, {play: 0}); for(let i = 0; i < 4000 && Y.T.step(); i++); assert.ok(Y.T.truth().over); await Y.signs();
  const w = Y.T.truth().over.winner; assert.ok(w === 0 || w === 1);
  assert.equal((await Y.half(w)).wait, 2 * MIN); Y.tick(2 * MIN); forfeit(Y, await Y.half(w), w);
};
const SERVER = loadServer();
for(const [name, f] of Object.entries(D)) test("the judge's clock: " + name, () => f(SERVER));

const R = "server/referee.js", C = "engine/court.js";
const SAB = [
  ["silent", [[C, "TOTAL: 2 * 60 * 1000,", "TOTAL: 90 * 1000,"]]],
  ["late", [[R, "if(Court.ranOut(c, now, t) && !(c.on === foe && p.at.n > c.n)) return gone();", ""]]],
  ["lengths", [[C, "(his.at.n > at || (his.at.n === at && his.stepped))", "false"]]],
  ["through", [[C, "return p && p.at.n === top.at.n && p.stepped ? 1 - top.at.on : top.at.on;", "return top.at.on;"]]],
  ["refuse", [[C, "&& c.granted[seat] !== c.n){", "){"]]],
  ["refuse", [[C, "Math.min(p.left * 1000, t.GRACE, ", "Math.min(p.left * 1000, "]]],
  ["falseHead", [[R, "|| x.on !== p.at.on)){ outs[s] = null;", ")){ outs[s] = null;"]]],
  ["invented", [[R, "(rec[s].log[n][0] === s || n + 1 <= vouched)", "true"]]],
  ["fork", [[R, "if(v0 >= at || v1 >= at){", "if(false){"]]],
  ["falseCalls", [[C, "c.until = now + g;", ""]]],
  ["cutLine", [[C, "(p.at.n === c.n && p.stepped && p.at.on === seat)", "false"]]],
  ["refusals", [[R, "if(!oks.every(x => x === true)) return no(\"bad-head\");", ""]]],
  ["refusals", [[C, "if(mine && (p.at.n < mine.at.n || ", "if(mine && (false || "]]],
  ["pace", [[C, "if(wait > 0) return {court: c, early: wait};", ""]]],
  ["adds", [[C, "c.used[seat] += running(c, now); c.on = null;", "c.on = null;"]]],
  ["wentOn", [[R, " && !(c.on === foe && p.at.n > c.n)) return gone();", ") return gone();"]]],
  ["reveal", [[R, "h.on !== null || ", ""], [R, "rec.end !== undefined && rec.proof ?", "rec.proof ?"]]],
  ["reveal", [[R, "cls[seat] = {text, at: now, turns: intIn(req.turns, 0, 100000) ? req.turns : 0, over};", "cls[seat] = {text, at: now, turns: 0, over: false};"]]],
  ["appeals", [[R, "if(asked[seat] >= APPEALS) return no(\"claim-cap\");", ""]]],
  ["appeals", [[C, "if(p.at.n < c.stands.n || ", "if("]]]
];
for(const [name, edits] of SAB) test("sabotage seen by `" + name + "`: " + edits[0][1].slice(0, 60), async () => { const srv = loadServer(edits); await assert.rejects(() => D[name](srv)); });
