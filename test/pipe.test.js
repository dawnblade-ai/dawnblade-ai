/* THE SECOND PIPE (B2b, engine/pipe.js): a friends' game over a public broadcast channel. What is pinned: every frame arrives once and in order over a
   channel that loses, repeats and shuffles them; nobody without the secret can listen, speak or play a recording back; and engine/room.js moves
   to it when the direct line will not form, comes back over it, and leaves nothing calling. tools/ui-link-drive.js plays it on two pages. */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/pipe.js"), R = require("../engine/room.js");
const {fakeBus} = require("./helpers/fakebus.js"), {fakePeerLib} = require("./helpers/fakepeer.js");

const wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms) => { for(const end = Date.now() + (ms || 3000); Date.now() < end;){ if(f()) return true; await wait(4); } return !!f(); };
const T = {batch: 3, ack: 15, again: 40, slow: 80, hi: 25, nobody: 150, join: 300, tick: 60, miss: 3, doubt: 40, pend: 400};
const mk = (bus, secret, tune) => P.lib({secret, channel: bus.channel, tune: {...T, ...(tune || {})}});
/* for a drill that COUNTS messages: silence is asked about, and an unanswered frame sent again, far later than a loaded machine takes. With the short clocks a
   slow runner counted the idle question too (one run in twelve; the drills workflow of v9.28) */
const CALM = {tick: 20000, again: 20000, slow: 20000};
const still = async bus => { let n; do { n = bus.n; await wait(60); } while(bus.n !== n); return n; };
async function pair(bus, secret, tune){
  const L = mk(bus, secret, tune), h = new L("host"), g = new L(), out = {h, g, hs: [], gs: [], closed: []};
  h.on("connection", c => { out.hc = c; c.on("data", m => out.hs.push(m)); c.on("close", () => out.closed.push("h")); });
  await new Promise(r => g.on("open", r)); const c = out.gc = g.connect("host"); c.on("data", m => out.gs.push(m)); c.on("close", () => out.closed.push("g"));
  assert.ok(await until(() => c.open && out.hc && out.hc.open), "both ends open"); return out;
}

test("a key is 128 bits of hex, and the channel's name gives away neither it nor the table", () => {
  const k = P.newKey(); assert.ok(P.canSeal()); assert.match(k, /^[0-9a-f]{32}$/); assert.notEqual(k, P.newKey());
  assert.match(P.topicOf(k), /^friend:[0-9a-f]{64}$/); assert.ok(!P.topicOf(k).includes(k));
  assert.equal(P.lib({secret: null, channel: () => {}}), null, "no secret, no pipe"); assert.equal(P.lib({secret: k}), null, "nor without a channel");
});

test("a channel that loses, repeats and shuffles: every frame still arrives once, in order, both ways", async () => {
  const bus = fakeBus(); bus.lose = n => n % 5 === 0; bus.twice = n => n % 3 === 0; bus.late = n => n % 4 === 1;
  const x = await pair(bus, P.newKey(), {miss: 30}), N = 120;
  for(let i = 0; i < N; i++){ x.gc.send({i, by: "g"}); x.hc.send({i, by: "h"}); if(i % 7 === 0) await wait(5); }
  assert.ok(await until(() => x.hs.length >= N && x.gs.length >= N, 8000), x.hs.length + " and " + x.gs.length); await wait(150);
  assert.deepEqual(x.hs.map(m => m.i), [...Array(N).keys()]); assert.deepEqual(x.gs.map(m => m.i), [...Array(N).keys()]); assert.ok(x.hs.every(m => m.by === "g"));
  x.g.destroy(); x.h.destroy();
});

test("frames said in one breath travel together, a quiet line says almost nothing, and a frame is a copy", async () => {
  const calm = fakeBus(), y = await pair(calm, P.newKey(), CALM); let n = await still(calm); const m = {deep: {v: 1}};
  for(let i = 0; i < 20; i++) y.gc.send(m); m.deep.v = 2;
  assert.ok(await until(() => y.hs.length === 20)); await until(() => calm.n - n >= 2); assert.equal(await still(calm) - n, 2, "20 frames and their answer: " + (calm.n - n) + " messages"); assert.equal(y.hs[19].deep.v, 1);
  y.g.destroy(); y.h.destroy();
  const bus = fakeBus(), x = await pair(bus, P.newKey()); await wait(40); n = bus.n; const t0 = Date.now(); await wait(T.tick * 8); const ticks = (Date.now() - t0) / T.tick; assert.ok(bus.n > n, "silence is asked about"); assert.ok(bus.n - n <= ticks * 1.5, "one question and one answer in two ticks: " + (bus.n - n) + " in " + ticks); assert.deepEqual(x.closed, []);
  /* a long frame is not cut and does not hold up the others */
  x.hc.send({s: "z".repeat(60000)}); x.hc.send({s: "after"}); assert.ok(await until(() => x.gs.length === 2)); assert.equal(x.gs[0].s.length, 60000);
  x.g.destroy(); x.h.destroy();
});

test("the last words go before the goodbye: said and closed in one breath, they are still heard (v9.90)", async () => {
  const bus = fakeBus(), x = await pair(bus, P.newKey(), CALM), order = []; x.hc.on("data", m => order.push(m.left ? "left" : "other")); x.hc.on("close", () => order.push("closed"));
  x.gc.send({left: true}); x.gc.close(); assert.ok(await until(() => order.length === 2)); assert.deepEqual(order, ["left", "closed"]); x.g.destroy(); x.h.destroy();
  const y = await pair(fakeBus(), P.newKey(), CALM), seen = []; y.gc.on("data", m => seen.push(m.n)); y.hc.send({n: 1}); y.hc.send({n: 2}); y.h.destroy(); assert.ok(await until(() => y.closed.length === 2)); assert.deepEqual(seen, [1, 2], "and where the whole page's line goes");
});

test("the service reads nothing: no word of a frame, no key and no table is in what crosses", async () => {
  const bus = fakeBus(), key = P.newKey(), x = await pair(bus, key); x.gc.send({t: "secret-move", uid: "iyslander"}); await until(() => x.hs.length);
  const all = bus.log.map(e => e.topic + e.s).join("\n"); assert.ok(bus.log.length > 3);
  for(const w of ["secret-move", "iyslander", key]) assert.ok(!all.includes(w), w); x.g.destroy(); x.h.destroy();
});

test("a stranger who knows the channel's name can say nothing, and a recording opens and moves nothing", async () => {
  const bus = fakeBus(), key = P.newKey(), topic = P.topicOf(key), x = await pair(bus, key, CALM); let doors = 0; x.h.on("connection", () => doors++);
  x.gc.send({n: 1}); await until(() => x.hs.length); const tape = bus.log.map(e => JSON.parse(e.s));
  /* the same words again, junk, and frames sealed with another key under this channel's name */
  for(const m of tape) bus.say(topic, m); const heard = await still(bus); for(const m of [null, 7, {}, ...["a", "b", "c", "d"].map(g => ({v: 1, f: "g", k: "hi", g, i: "!!", x: "%%"})), {v: 1, f: "g", k: "d", g: tape[0].g, i: "AAAA", x: "AAAA"}]) bus.say(topic, m);
  assert.equal(await still(bus) - heard, 0, "junk is not even answered"); assert.equal(x.hs.length, 1); assert.deepEqual(x.closed, []); assert.equal(doors, 0);
  const g0 = tape.find(m => m.f === "g").g; x.gc.close(); assert.ok(await until(() => x.closed.length === 2), "leaving is said, not waited out");
  /* the whole conversation once more, now that its line is gone: the call is answered, and then nothing in the tape fits the host's new half */
  for(const m of tape.filter(m => m.f === "g")){ assert.equal(m.g, g0); bus.say(topic, m); await wait(5); }
  await wait(60); assert.equal(doors, 0, "no line opens from a recording"); assert.equal(x.hs.length, 1);
  const Q = mk(bus, P.newKey()), q = new Q(); let said = null; q.on("error", e => { said = e.type; }); q.on("open", () => q.connect("host")); assert.ok(await until(() => said)); assert.equal(said, "peer-unavailable", "another key is another room");
  x.g.destroy(); x.h.destroy(); q.destroy();
});

test("a line whose other end says nothing at all dies by itself; a channel that never opens says so", async () => {
  const bus = fakeBus(), x = await pair(bus, P.newKey()); bus.lose = () => true; assert.ok(await until(() => x.closed.length === 2, 1500)); x.g.destroy(); x.h.destroy();
  const off = fakeBus(); off.down = true; const L = mk(off, P.newKey()), g = new L(); let e = null; g.on("error", x => { e = x; }); assert.ok(await until(() => e, 1000)); assert.equal(e.type, "network"); g.destroy();
  await wait(100); assert.equal(bus.inside(), 0, "every channel is left");
});

/* ---- engine/room.js over the two of them ---- */
const tune = {beat: 30, quiet: 120, wake: 60, dial: 10, cap: 30, hello: 200, first: 120, pipe: 700};
/* PeerJS whose rendezvous works and whose data channel never opens: two networks that cannot reach each other */
function deafLib(){ const L = fakePeerLib(); const D = function(id){ L.call(this, id); const real = this.connect; this.connect = t => { if(!D.deaf) return real(t);
  const c = {open: false, on(){ return c; }, send(){}, close(){}}; if(!L.registry.get(t)) setTimeout(() => this.fire("error", {type: "peer-unavailable"}), 0); else D.asked++; return c; }; }; D.registry = L.registry; D.cut = L.cut; D.deaf = true; D.asked = 0; return D; }
const line = (bus, key) => ({key, pipe: s => mk(bus, s), tune});
async function sit(bus, Peer, key, more){
  const said = {h: [], g: []}, up = R.open({code: "K7QM", host: true, Peer, ...line(bus, key), ...(more || {}), onStatus: s => said.h.push(s)}); await wait(20);
  const g = await R.open({code: "K7QM", host: false, Peer, ...line(bus, key), ...(more || {}), onStatus: s => said.g.push(s)}); const got = {h: [], g: []}; g.listen(m => got.g.push(m)); g.send({hello: 1});
  const h = await up; h.listen(m => got.h.push(m)); return {h, g, said, got};
}
const K = {a: "a".repeat(64), b: "b".repeat(64)}, holdBoth = t => { t.h.hold({mine: K.a, theirs: K.b}); t.g.hold({mine: K.b, theirs: K.a}); };
const both = t => t.h.status() === "connected" && t.g.status() === "connected";

test("the direct line gets its try; when it will not form the same table opens over the pipe, and the first word is not lost", async () => {
  const bus = fakeBus(), Peer = deafLib(), t = await sit(bus, Peer, P.newKey());
  assert.equal(Peer.asked, 1, "direct was tried first"); assert.deepEqual([t.h.via(), t.g.via()], ["pipe", "pipe"]); assert.deepEqual(t.got.h, [{hello: 1}]);
  t.h.send({n: 1}); t.h.send({n: 2}); assert.ok(await until(() => t.got.g.length === 2)); assert.deepEqual(t.got.g, [{n: 1}, {n: 2}]); assert.ok(!t.said.h.concat(t.said.g).some(s => s === "error" || s === "closed"), JSON.stringify(t.said));
  t.g.close(); assert.ok(await until(() => t.h.status() === "closed"), "the lobby's rule holds on the pipe too: the friend left"); t.h.close(); await wait(100);
  assert.equal(bus.inside(), 0); assert.equal(Peer.registry.size, 0);
});

test("a host back from Messages finds its door's socket dead without a word, and opens a fresh one; a friend at the door is not cut off", async () => {
  const bus = fakeBus(), Peer = deafLib(), key = P.newKey(); let handle = null; const up = R.open({code: "K7QM", host: true, Peer, ...line(bus, key), onHandle: h => { handle = h; }}); await wait(30);
  bus.mute(); assert.equal(bus.inside(), 0, "gone, and nobody told"); handle.wake(); await wait(20); assert.equal(bus.inside(), 1);
  const g = await R.open({code: "K7QM", host: false, Peer, ...line(bus, key)}); handle.wake(); g.send({hello: 1}); const h = await up, got = []; h.listen(m => got.push(m)); assert.deepEqual(got, [{hello: 1}]); assert.equal(h.via(), "pipe"); h.close(); g.close();
});

test("where the direct line forms nothing crosses the pipe, and the host leaves its channel", async () => {
  const bus = fakeBus(), Peer = deafLib(); Peer.deaf = false; const t = await sit(bus, Peer, P.newKey()); assert.deepEqual([t.h.via(), t.g.via()], ["direct", "direct"]);
  await wait(100); assert.deepEqual(bus.log.map(e => JSON.parse(e.s).k), ["up"], "but the host saying it is there"); assert.equal(bus.inside(), 0); assert.deepEqual(t.got.h, [{hello: 1}], "said once, heard once"); t.h.close(); t.g.close();
});

test("a link without its key, and a page that cannot seal, have the direct line only", async () => {
  const bus = fakeBus(), Peer = deafLib(); Peer.deaf = false; const t = await sit(bus, Peer, null); assert.equal(t.g.via(), "direct"); assert.equal(bus.opened, 0); t.h.close(); t.g.close();
});

test("PeerJS out of reach altogether: both phones still meet; and nobody at the table is still said in a player's words", async () => {
  const bus = fakeBus(), key = P.newKey(); const Dead = function(){ const h = {}; this.on = (e, f) => { (h[e] = h[e] || []).push(f); return this; }; this.destroy = () => {}; setTimeout(() => (h.error || []).forEach(f => f({type: "network"})), 0); };
  const t = await sit(bus, Dead, key); assert.equal(t.g.via(), "pipe"); assert.ok(!t.said.h.includes("error")); t.h.close(); t.g.close();
  await assert.rejects(R.open({code: "ZZ99", host: false, Peer: fakePeerLib(), ...line(bus, P.newKey())}), /Nobody is sitting at table ZZ99/);
  const off = fakeBus(); off.down = true; await assert.rejects(R.open({code: "ZZ99", host: true, Peer: Dead, ...line(off, key)}), /matchmaking relay/, "nothing answers at all: the host is told");
});

test("a kept game over the pipe: a silent phone is given up and called back, the link's key opens nothing any more, and closing leaves nothing calling", async () => {
  const bus = fakeBus(), Peer = deafLib(), key = P.newKey(), t = await sit(bus, Peer, key); holdBoth(t); await wait(60); assert.ok(both(t));
  const beats = bus.n; await wait(300); assert.ok(bus.n - beats < 14, "the heartbeat is the pipe's slow one: " + (bus.n - beats)); assert.ok(both(t));
  bus.lose = () => true; assert.ok(await until(() => t.said.h.includes("reconnecting") && t.said.g.includes("reconnecting"), 3000), "silence is noticed"); bus.lose = null;
  assert.ok(await until(() => both(t), 6000), "each finds the other again"); assert.equal(t.g.via(), "pipe");
  t.got.g.length = 0; t.h.send({on: 1}); assert.ok(await until(() => t.got.g.length)); assert.deepEqual(t.got.g, [{on: 1}]);
  /* the friend's link, tapped by somebody else after the deal: another room now */
  let e = null; await R.open({code: "K7QM", host: false, Peer, ...line(bus, key)}).catch(x => { e = x; }); assert.ok(e, "refused"); assert.ok(both(t));
  const n = t.said.h.length; t.g.bye(); assert.ok(await until(() => t.said.h.slice(n).includes("reconnecting"), 60), "bye is heard at once"); assert.ok(await until(() => both(t), 4000));
  t.h.close(); t.g.close(); await wait(150); assert.equal(bus.inside(), 0); const end = bus.n; await wait(200); assert.equal(bus.n, end); assert.equal(Peer.registry.size, 0);
});

test("the friend's page is killed and opened again while the host still thinks the old line stands: the door beside it lets the friend in", async () => {
  const bus = fakeBus(), Peer = deafLib(), slow = {beat: 5000, quiet: 60000}, key = P.newKey(), t = await sit(bus, Peer, key, {tune: {...tune, ...slow}}); t.h.hold({mine: K.a, theirs: K.b}); await wait(60);
  const back = await R.open({code: "K7QM", host: false, Peer, keep: {mine: K.b, theirs: K.a}, ...line(bus, null), tune: {...tune, ...slow}}), got = []; back.listen(m => got.push(m));
  assert.ok(await until(() => back.status() === "connected", 4000)); assert.ok(!t.said.h.includes("reconnecting"), "the host never had to notice"); t.h.send({again: 1}); assert.ok(await until(() => got.length)); assert.deepEqual(got, [{again: 1}]);
  t.h.close(); back.close(); t.g.close();
});

test("the hosting page is killed without a word and opened again: the friend's line learns it at once, and not from its silence", async () => {
  const bus = fakeBus(), Peer = deafLib(), long = {tick: 60000}, key = P.newKey(), ln = k => ({key: k, pipe: s => mk(bus, s, long), tune: {...tune, beat: 5000, quiet: 60000}});   /* a stalled test is not a page that slept */
  const up = R.open({code: "K7QM", host: true, Peer, ...ln(key)}); await wait(20); const said = [], g = await R.open({code: "K7QM", host: false, Peer, ...ln(key), onStatus: s => said.push(s)}); g.listen(() => {}); g.send({hello: 1}); const h = await up; h.listen(() => {});
  h.hold({mine: K.a, theirs: K.b}); g.hold({mine: K.b, theirs: K.a}); await wait(150); assert.equal(g.via(), "pipe"); assert.ok(!said.includes("reconnecting"), "the move to the deal's own channel is not a dropped line");
  const linkRoom = P.topicOf(key), n = bus.log.length; await wait(60); g.send({x: 1}); await wait(30); assert.ok(bus.log.slice(n).every(e => e.topic !== linkRoom), "nothing more is said under the link's key");
  /* killed: its channel is simply gone. The old handle is silenced by losing every message it says */
  const dead = bus.log.length; const kill = bus.channel; assert.ok(dead); h.peer(); bus.mute(); bus.channel = kill;
  const back = await R.open({code: "K7QM", host: true, Peer, keep: {mine: K.a, theirs: K.b}, ...ln(null)}), got = []; back.listen(m => got.push(m));
  assert.ok(await until(() => back.status() === "connected" && g.status() === "connected", 1500), "long before a minute of silence"); g.send({on: 1}); assert.ok(await until(() => got.length)); assert.deepEqual(got, [{on: 1}]); back.close(); g.close(); h.close();
});

test("a game that began on the direct line goes on over the pipe when the networks change, and back", async () => {
  const bus = fakeBus(), Peer = deafLib(); Peer.deaf = false; const t = await sit(bus, Peer, P.newKey()); holdBoth(t); await wait(20); assert.equal(t.g.via(), "direct");
  Peer.deaf = true; Peer.cut(); assert.ok(await until(() => both(t) && t.g.via() === "pipe" && t.h.via() === "pipe", 5000));
  t.h.send({m: 1}); assert.ok(await until(() => t.got.g.length)); Peer.deaf = false; bus.down = true; assert.ok(await until(() => both(t) && t.g.via() === "direct" && t.h.via() === "direct", 6000), t.g.status() + " " + t.g.via() + " " + t.h.status() + " " + t.h.via());
  t.h.close(); t.g.close(); await wait(100); assert.equal(bus.inside(), 0);
});
