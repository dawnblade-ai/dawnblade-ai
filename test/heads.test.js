/* test/heads.test.js — SIGNED HEADS (B3, docs/MULTIPLAYER.md 2.7; engine/heads.js, engine/net.js `createLeanSession`): two real lean
   sessions over a link that can be cut, each signing the game after every move with its own real key. What the signatures are for: a page that
   lost its last writes is told only what it did sign, a page cannot take back a move it signed, and a third party can read where a game stood. */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("../engine/heads.js"), L = require("../engine/lobby.js"), W = require("../engine/wire.js"), V = require("../engine/view.js");
const {table, same, finish, SP, J} = require("./helpers/leanreturn.js");

let KEYS = null;
const keys = async () => KEYS || (KEYS = [await H.mint(), await H.mint()]);
const signed = async ks => { const k = await keys(); return table(ks, {pks: k.map(x => x.pk), heads: (lob, seat) => H.of(lob, seat, k[seat])}); };
/* the signatures travel beside the moves: let the pending ones be made, delivered and checked */
const settle = async T => { for(let i = 0; i < 12; i++){ await new Promise(r => setTimeout(r, i < 3 ? 0 : 1)); T.pump(-1); if(T.ss.every(s => s.proof().head && s.proof().head.n === T.ss[0].seq())) return; } };
/* where the next line reads the newest signature: a busy machine may need longer than those twelve turns (v9.47, it failed once beside three drives) */
const signedNow = async T => { const end = Date.now() + 5000; do await settle(T); while(Date.now() < end && !T.ss.every(s => s.proof().head && s.proof().head.n === T.ss[0].seq())); };
const play = async (T, n) => { for(let i = 0; i < n && T.step(); i++) await settle(T); };

test("a key signs, its public half checks, and nothing else passes", async () => {
  const [a, b] = await keys(), lob = {seedC: "s", deckCs: ["x", "y"], pks: [a.pk, b.pk]}, me = H.of(lob, 0, a), they = H.of(lob, 1, b);
  assert.match(a.pk, L.PK_RE); assert.notEqual(a.pk, b.pk);
  const t = me.text({n: 3, c: "cc", on: 1, k: [[null, 0, 2, 0], [null, 5, 2, 0]]}), g = await me.sign(t);
  assert.equal(await they.verify(t, g), true); assert.equal(await me.own(t, g), true); assert.equal(await H.verify(a.pk, t, g), true, "a judge holding neither key");
  assert.equal(await me.verify(t, g), false, "it is not the other phone's");
  assert.equal(await they.verify(me.text({n: 4, c: "cc", on: 1, k: [[null, 0, 2, 0], [null, 5, 2, 0]]}), g), false, "another move");
  assert.equal(await they.verify(me.text({n: 3, c: "cd", on: 1, k: [[null, 0, 2, 0], [null, 5, 2, 0]]}), g), false, "another game before it");
  assert.equal(await H.verify(a.pk, H.of({...lob, seedC: "other"}, 0, a).text({n: 3, c: "cc", on: 1, k: [[null, 0, 2, 0], [null, 5, 2, 0]]}), g), false, "another game");
  assert.equal(await they.verify(t, "junk"), false); assert.equal(await H.verify("junk", t, g), false);
  assert.equal(H.of({...lob, pks: [a.pk, null]}, 0, a), null, "one key is no agreement"); assert.equal(H.of(lob, 0, b), null, "not this seat's key"); assert.equal(H.of(lob, 0, null), null);
  assert.equal(await H.mint({crypto: {}}) === null || typeof (await H.mint({crypto: {}})).pk === "string", true);
});

test("a whole game: each phone holds the other's signature on the newest move, and it says where the game stood", async () => {
  const T = await signed(["kayo", "dash"]), k = await keys(), tag = H.tagOf(T.lob);
  for(let i = 0; i < 4000 && T.step(); i++) if(i % 9 === 0){
    await signedNow(T); const seq = T.ss[0].seq();
    for(const seat of [0, 1]){
      const {n, c, on, k: clocks, g} = T.ss[seat].proof().head, foe = 1 - seat;
      assert.equal(n, seq, "the newest move"); assert.equal(on, J.waitingOn(T.truth())); assert.equal(clocks.length, 2);
      assert.equal(await H.verify(k[foe].pk, H.text(tag, {n, c, on, k: clocks}), g), true);
      assert.equal(await H.verify(k[seat].pk, H.text(tag, {n, c, on, k: clocks}), g), false);
      assert.equal(c, T.ss[0].log().reduce((x, m) => H.chainStep(x, m.h), ""), "the chain is the record's own");
    }
  }
  await settle(T); finish(T, "signed to the end");
  assert.equal(T.events.filter(e => e.t === "bad-head").length, 0);
});

test("either page dies again and again, a host with its last writes lost: every signed move comes back and the game ends the same", async () => {
  const T = await signed(["enigma", "azalea"]); let deaths = 0;
  for(let i = 0; i < 4000; i++){
    if(!T.step()) break;
    if(i % 23 !== 22) continue;
    await signedNow(T); const seq = T.ss[0].seq(), h = T.ss[0].hash();   /* "signed" is the promise: on a slow machine twelve turns are not enough (GitHub, v9.96: the last two moves were not signed yet) */
    T.kill(deaths % 2 ? [1] : [0], deaths % 2 ? 0 : 3); T.back(); await settle(T);
    same(T, "death " + deaths); assert.equal(T.ss[0].seq(), seq, "nothing signed is lost"); assert.equal(T.ss[0].hash(), h); deaths++;
  }
  assert.ok(deaths >= 5, deaths + " deaths"); assert.equal(T.events.filter(e => e.t === "cut-back").length, 0); await settle(T); finish(T, "after " + deaths);
});

/* the host's page died and lost its last writes; the friend answers its question with a log bent by `bend` */
async function toldBy(bend, mute){
  const T = await signed(["enigma", "azalea"]); await play(T, 30);
  const deaf = () => { for(let i = T.wire.length; i--;) if(T.wire[i][0] === 1 && /"t":"head"/.test(T.wire[i][1])) T.wire.splice(i, 1); };
  if(mute) for(let i = 0, own = 0; i < 40 && own < 1; i++){ T.step(); await new Promise(r => setTimeout(r, 4)); deaf(); T.pump(-1); own += T.ss[0].log().slice(-1)[0].seat === 0; }
  let i = 0; while(!T.ss[0].log().slice(-3).some(c => c.seat === 0) && i++ < 40) await play(T, 1);
  const seq = T.ss[0].seq(), signedTo = T.ss[1].proof().head.n;
  T.kill([0], 3); const recv = T.ss[0].receive;
  T.ss[0].receive = m => recv(m.t === "catchup" ? bend(JSON.parse(JSON.stringify(m))) : m);
  T.back(); await settle(T); T.ss[0].receive = recv;
  return {T, seq, signedTo};
}
test("a made-up move for the host's seat is not taken, whatever comes with it", async () => {
  const concede = m => { const i = m.commits.map(c => c.seat).lastIndexOf(0); m.commits[i].action = {t: "concede"}; m.commits.length = i + 1; return m; };
  for(const bend of [concede, m => { delete concede(m).head; return m; }, m => { m.head.g = "A".repeat(86); return m; }, m => { m.head.n = m.commits.length ? m.commits[0].seq : 0; return concede(m); }]){
    const {T, seq} = await toldBy(bend), g = T.ss[0].state();
    assert.equal(g.over || null, null, "the host did not concede"); assert.ok(T.ss[0].seq() < seq); assert.equal(T.ss[0].status(), "ready");
    assert.ok(T.events.some(e => e.t === "cut-back" && e.who === 0)); assert.equal(T.ss[1].status(), "diverged", "the phone that lied holds the true signature, and its game ends there");
  }
  const {T, seq} = await toldBy(m => m); assert.equal(T.ss[0].seq(), seq, "the honest answer brings everything back"); same(T, "honest");
});
test("the host's last move, unsigned when its page died and its writes with it: cut on both phones, and play goes on", async () => {
  const {T, seq, signedTo} = await toldBy(m => m, true);
  assert.ok(signedTo < seq, "the friend held no signature on it"); same(T, "both went back"); assert.ok(T.ss[0].seq() < seq && T.ss[0].seq() >= signedTo);
  assert.ok(T.events.some(e => e.t === "cut-back")); T.follow = () => {}; 
  for(let i = 0; i < 6; i++){ const g = V.leanCopy(T.ss[0].state(), 0); for(const st of [0, 1]){ const a = SP.act(T.ss[st].state(), st, {search: false}); if(a && !J.legal(T.ss[st].state(), a, st) && J.waitingOn(g) === st){ assert.equal(T.ss[st].submit(a), null); T.pump(-1); break; } } }
  await settle(T); same(T, "play goes on"); assert.ok(T.ss[0].seq() > signedTo);
});

test("a host that forgets a move it signed is not followed back", async () => {
  const T = await signed(["kayo", "dash"]); await play(T, 25);
  const seq = T.ss[1].seq(), h = T.ss[1].hash(), log = T.ss[0].log();
  T.ss[1].receive({t: "catchup", from: 0, commits: log.slice(0, seq - 4)});
  assert.equal(T.ss[1].status(), "diverged"); assert.equal(T.ss[1].seq(), seq, "nothing was undone"); assert.equal(T.ss[1].hash(), h);
  assert.match(T.events.filter(e => e.t === "diverged").pop().reason, /had signed/);
  /* the whole log is taken again as before */
  const U = await signed(["kayo", "dash"]); await play(U, 25); const s = U.ss[1].seq();
  U.ss[1].receive({t: "catchup", from: 0, commits: U.ss[0].log()}); await settle(U); same(U, "the same game again"); assert.equal(U.ss[1].seq(), s);
});

test("a head the other phone did not sign is not kept, and the game goes on without it", async () => {
  const T = await signed(["kayo", "dash"]); await play(T, 6); const was = T.ss[0].proof().head;
  T.step(); T.wire.length = 0; const n = T.ss[0].seq();
  T.ss[0].receive({t: "head", n, g: was.g}); T.ss[0].receive({t: "head", n: n + 5, g: was.g}); T.ss[0].receive({t: "head", n, g: 7});
  await new Promise(r => setTimeout(r, 20));
  assert.equal(T.ss[0].proof().head.n, was.n); assert.equal(T.events.filter(e => e.t === "bad-head").length, 1);
});

test("a page that cannot sign plays the old way", () => {
  const T = table(["kayo", "dash"]); for(let i = 0; i < 20; i++) T.step();
  assert.equal(T.ss[0].proof().head, null); assert.ok(!T.wire.some(x => /"head"/.test(x[1]))); T.kill([0], 2); T.back(); same(T, "on the friend's word");
});
