/* test/leannet.test.js — M13 S3c: THE LEAN TWO-PHONE SESSION (net.js `createLeanSession`). Each phone steps ONLY its
   own lean copy; the host sequences; each card's owner stamps what a step turns public of its own cards (a host
   action round-trips PROPOSE/ANSWER for the guest's part). Beside the two phones a full state steps as the truth, and
   after every commit each phone's copy must be, levelled, exactly the truth seen from its seat (lean-carry's check,
   now through the real session and its wire). Also: a dropped commit and a reload recover from the LOG (never a
   snapshot: a lean copy holds its own hidden cards), no host message names a card the step did not turn public,
   and a forged commit parts the guest for good. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {loopback} = require("./helpers/wires.js");
const N = require("../engine/net.js");
const V = require("../engine/view.js");
const Wr = require("../engine/wire.js");
const C = require("../engine/cards.js");
const LC = require("../tools/lean-carry.js");
const S = require("../tools/selfplay.js");
const {J, SP, DB} = S;

const slim = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, DB)}))} : a;
const fat = a => a && a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.fatCard(r.card, DB)}))} : a;
const seen = (L) => Wr.hash(V.level(L, 0));

function table(k0, k1, seed, first, hostSeat, o){
  o = o || {};
  const P = [seed + ":p0", seed + ":p1"];
  const truth = {...S.match(k0, k1, seed, first, null, P), lean: true};
  const copy = s => LC.lean({...S.match(k0, k1, seed, first, null, P.map((x, i) => i === s ? x : "stranger" + i)), lean: true}, s);
  const lb = loopback(), ev = [[], []];
  const mk = (s, end, stamp) => N.createSession({seat: s, host: s === hostSeat, lean: true, state: copy(s),
    reduce: J.reduce, legal: J.legal, seal: J.seal, stamp: stamp || J.ownReveals, common: V.common, pack: slim, unpack: fat,
    send: m => end.send(m), onEvent: e => ev[s].push(e)});
  const ends = hostSeat === 0 ? [lb.a, lb.b] : [lb.b, lb.a];
  const ss = [0, 1].map(s => mk(s, ends[s], o.stamp && s !== hostSeat ? o.stamp : null));
  ends[0].session = ss[0]; ends[1].session = ss[1];
  ss[1 - hostSeat].join();
  return {truth, ss, ends, ev, copy, mk, hostSeat, lb};
}
/* the truth steps over every commit the host has made since it last looked */
function sync(T){
  const log = T.ss[T.hostSeat].log();
  T.n = T.n || 0;
  for(; T.n < log.length; T.n++){
    const c = log[T.n], r = J.reduce(T.truth, fat(c.action), c.seat);
    if(r.error) return "the truth refuses the commit: " + r.error;
    T.prev = T.truth; T.truth = r.state; T.last = c;
  }
  return null;
}
/* one step: the truth's actor picks, its OWN phone submits; the host's commit is what the truth steps */
function step(T){
  const g = T.truth, H = T.ss[T.hostSeat];
  for(const s of [0, 1]){
    const a = SP.act(g, s, {search: false});
    if(!a || J.legal(g, a, s)) continue;
    const n0 = H.log().length;
    if(T.ss[s].submit(a)) continue;
    if(H.log().length === n0) return {stuck: "no commit for " + a.t};
    const why = sync(T);
    return why ? {stuck: why} : {ok: true};
  }
  return {stuck: "no seat could move"};
}
function same(T, seats){
  for(const v of seats || [0, 1]){
    const A = seen(T.ss[v].state()), B = seen(LC.lean(T.truth, v));
    if(A !== B) return "seat " + v + " parted: " + Wr.diffPaths(V.level(T.ss[v].state(), 0), V.level(LC.lean(T.truth, v), 0), 6, V.LEVEL_SKIP).join(" ");
  }
  return null;
}

test("lean net: two phones play whole games on their own copies, each equal to the truth through its seat", () => {
  const games = [["kayo", "dash", 0], ["azalea", "bravo", 1], ["viserai", "kayo", 0]];
  let steps = 0, proposals = 0, answeredWithCards = 0;
  games.forEach(([k0, k1, hostSeat], i) => {
    const T = table(k0, k1, "lnet" + i, i % 2, hostSeat);
    assert.equal(T.ss[1 - hostSeat].status(), "ready");
    for(let k = 0; k < 3000 && !T.truth.over; k++){
      const r = step(T);
      assert.ok(r.ok, `${k0} v ${k1} t${T.truth.turn}: ${r.stuck}`);
      const why = same(T);
      assert.equal(why, null, `${k0} v ${k1} step ${k} (${T.last && T.last.action.t}): ${why}`);
      /* the host's commit names only cards the step turned public (the truth's reveal set) */
      const pub = new Set(V.revealsOf(T.prev, T.truth).map(x => String(x.card.uid)));
      for(const x of fat(T.last.action).rv || []) assert.ok(pub.has(String(x.card.uid)), `a commit named ${x.card.name}, which the step kept hidden`);
      steps++;
    }
    assert.ok(T.truth.over, `${k0} v ${k1} finished`);
    proposals += T.ss[hostSeat].stats().proposals;
    answeredWithCards += T.ss[hostSeat].log().filter(c => c.seat === hostSeat && (c.action.rv || []).some(x => x.owner !== hostSeat)).length;
    assert.equal(T.ss[1 - hostSeat].status(), "ready");
    assert.equal(T.ss[0].hash(), T.ss[1].hash(), "the canary agrees at the end");
  });
  assert.ok(steps > 300 && proposals > 100, `played ${steps} steps, ${proposals} proposals`);
});

test("lean net: a dropped commit is caught up from the log; a reloaded guest replays the whole log; never a snapshot", () => {
  const T = table("bravo", "lyath", "lnet-drop", 0, 0);
  for(let k = 0; k < 40; k++) assert.ok(step(T).ok);
  /* lose the host's frames for a host action and a guest action (whichever comes first, a PROPOSE or a COMMIT) */
  let dropped = 0;
  for(let k = 0; k < 2; k++){ T.ends[0].drop = true; const r = step(T); T.ends[0].drop = false;
    if(!r.ok){ T.ss[0].tick(); T.ss[1].tick(); assert.equal(sync(T), null); }
    dropped++; }
  for(let k = 0; k < 3; k++){ T.ss[1].tick(); T.ss[0].tick(); assert.equal(sync(T), null); }
  assert.equal(T.ss[1].status(), "ready", "the gap was repaired");
  assert.ok(T.ev[1].some(e => e.t === "resync-requested"), "the guest asked");
  assert.equal(same(T), null);
  for(let k = 0; k < 10; k++){ assert.ok(step(T).ok); assert.equal(same(T), null); }
  /* exactly ONE proposal lost while the guest is level: only the host's heartbeat re-sends it */
  const real = T.ends[0].send; let lost = 0;
  T.ends[0].send = m => { if(m.t === N.MSG.PROPOSE && !lost){ lost++; return; } real(m); };
  for(let k = 0; k < 60 && !lost; k++){ const r = step(T); if(!lost) assert.ok(r.ok); }
  T.ends[0].send = real;
  assert.equal(lost, 1, "a host action came up");
  assert.equal(sync(T), null);
  T.ss[0].tick(); assert.equal(sync(T), null);
  assert.equal(same(T), null, "the re-sent proposal was answered and committed");
  for(let k = 0; k < 5; k++) assert.ok(step(T).ok);
  for(let k = 0; k < 30; k++) assert.ok(step(T).ok);
  /* a reload: a fresh guest from its own start state */
  const fresh = T.mk(1, T.ends[1]); T.ends[1].session = fresh; T.ss[1] = fresh;
  fresh.join();
  assert.equal(fresh.status(), "ready");
  assert.equal(same(T), null, "the reloaded guest replayed to the truth");
  for(let k = 0; k < 20 && !T.truth.over; k++){ assert.ok(step(T).ok); assert.equal(same(T), null); }
  const all = T.ends[0].log.concat(T.ends[1].log);
  assert.ok(!all.some(m => m.t === N.MSG.SNAPSHOT), "no snapshot crossed");
  assert.throws(() => T.ss[0].snapshot());
});

test("lean net: a forged commit parts the guest, and a replay from its own start cannot hide it", () => {
  const T = table("kayo", "dash", "lnet-forge", 0, 0);
  for(let k = 0; k < 20; k++) assert.ok(step(T).ok);
  const real = T.ends[0].send;
  T.ends[0].send = m => real(m.t === N.MSG.COMMIT || m.t === N.MSG.CATCHUP
    ? JSON.parse(JSON.stringify(m).replace(/"h":"[0-9a-f]+"/g, '"h":"deadbeef"')) : m);
  step(T);
  assert.ok(T.ev[1].some(e => e.t === "desync"), "the canary fired");
  assert.equal(T.ss[1].status(), "diverged", "and the replay from the log parted again");
  assert.notEqual(T.ss[1].submit({t: "pass"}), null, "a diverged phone plays on no further");
});

test("lean net: the guest's part is needed — a guest that stamps nothing parts within a few games (sabotage)", () => {
  let parted = false;
  for(let i = 0; i < 6 && !parted; i++){
    const T = table("bravo", "lyath", "lnet-sab" + i, i % 2, 0, {stamp: () => []});
    for(let k = 0; k < 3000 && !T.truth.over && !parted; k++){
      if(!step(T).ok){ parted = true; break; }
      if(same(T) || T.ss[1].status() !== "ready") parted = true;
    }
  }
  assert.ok(parted, "without the guest's own reveals the copies must part");
});
