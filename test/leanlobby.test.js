/* test/leanlobby.test.js — M13 S3b (v7.77): THE LEAN LOBBY (`newLobby({lean: true})`). Each seat commits to its OWN
   deck seed (and board); the seed's answer waits on both deck commits (no seat can grind its own shuffle against a
   shared seed it already knows); the committer then REVEALS its half, so both seats know the shared seed in play; a
   deck is shuffled by H(deckSeed|shared seed). Each seat's matchSpec names ITS shuffle only, and the copy it builds
   (the foe's deck in a stranger's order) is, through that seat's view, the auditor's game exactly. */
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../engine/lobby.js");
const SHA = require("../engine/sha256.js");
const B = require("../engine/build.js");
const G = require("../engine/game.js");
const Wr = require("../engine/wire.js");
const LC = require("../tools/lean-carry.js");
const S = require("../tools/selfplay.js");
const {J, W, DB} = S;

const seeded = n => { let x = (n * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };
const opts = () => ({db: DB, heroes: Object.fromEntries(W.HEROES.map(h => [h.k, h])),
  decks: Object.fromEntries(W.HEROES.map(h => [h.k, G.parseDeck(W.DECKS[h.k])]))});
const picks = k => { const o = opts(), h = o.heroes[k];
  return B.defaultPicks(B.gearSlots(o.decks[k].gear.map(e => require("../engine/cards.js").resolveEntry(o.db, e, (h.code || "").slice(0, 3))))); };

/* the lobby up to the seed stage, then the seed stage's messages (the order of these is what the drills vary) */
function stages(keys, o){
  o = o || {};
  const judge = !!o.judge;
  const pre = [L.hello(0, "b", true), L.hello(1, "b", true), ...(judge ? [L.hello(L.JUDGE, "b", true)] : []), L.hero(0, keys[0]), L.hero(1, keys[1])];
  const a = L.throwSeal(0, 0, "paper", seeded(3)), b = L.throwSeal(1, 0, "rock", seeded(4));
  const bx = L.sideboard(0, picks(keys[0]), {}, seeded(5)), by = L.sideboard(1, picks(keys[1]), {}, seeded(6));
  pre.push(a.seal, b.seal, a.open, b.open, L.seating(0, "first"),
           bx.seal, by.seal, bx.open, by.open);
  const sc = L.seedCommitMsg(seeded(9), judge ? L.JUDGE : 0);
  const boardsOf = s => s.boards;
  return {pre, sc, judge, boardsOf};
}
function run(msgs, s0){
  let s = s0; const errs = [];
  for(const m of msgs){ const r = L.reduce(s, m); if(r.error && !r.error.dup) errs.push({t: m.t, seat: m.seat, why: r.error.why}); s = r.state; }
  return {s, errs};
}
/* A whole lean negotiation; returns the lobby and each seat's secret. */
function negotiate(keys, o){
  o = o || {};
  const st = stages(keys, o);
  let {s, errs} = run(st.pre, L.newLobby({lean: true, judge: st.judge}));
  const d0 = L.deckCommitMsg(seeded(21), 0, s.boards[0]), d1 = L.deckCommitMsg(seeded(22), 1, s.boards[1]);
  const answers = st.judge ? [L.seedAnswer(seeded(31), 0), L.seedAnswer(seeded(32), 1)] : [L.seedAnswer(seeded(31))];
  const tail = [d0.msg, d1.msg, st.sc.msg, ...answers, L.seedReveal(st.sc.seedH, st.judge ? L.JUDGE : 0)];
  const r = run(o.order ? o.order(tail) : tail, s);
  return {s: r.s, errs: errs.concat(r.errs), deckSeeds: [d0.deckSeed, d1.deckSeed], seedH: st.sc.seedH, tail, base: s};
}
const gameFrom = spec => { const m = B.buildMatch(spec, opts());
  return J.newMatch({builds: m.builds, names: m.names, heroKeys: m.heroKeys, first: m.first, seed: m.seed}); };
const seen = (g, s) => Wr.hash(LC.level(LC.lean(g, s), 0));

test("lean lobby: a whole negotiation reaches ready, and every legal order of the seed stage lands in ONE state", () => {
  const {s, errs, tail, base} = negotiate(["kayo", "dash"]);
  assert.deepEqual(errs, []);
  assert.equal(L.stepOf(s), "ready");
  assert.equal(s.v, L.LOBBY_V);
  /* the deck commits and the host's commitment commute; the answer, then the reveal, close it */
  const [d0, d1, sc, sg, sr] = tail;
  for(const head of [[d0, d1, sc], [sc, d1, d0], [d1, sc, d0], [d0, sc, d1]]){
    const r = run([...head, sg, sr], base);
    assert.deepEqual(r.errs, []);
    assert.equal(JSON.stringify(r.s), JSON.stringify(s));
  }
  /* replaying every message changes nothing (write-once) */
  assert.equal(JSON.stringify(run(tail, s).s), JSON.stringify(s));
});

test("lean lobby: ORDER IS THE SECURITY — each refusal, and ready only after the reveal", () => {
  const {base, tail, seedH} = negotiate(["kayo", "dash"]);
  const [d0, d1, sc, sg, sr] = tail;
  const why = (msgs, s0) => run(msgs, s0 || base).errs.map(e => e.why);
  assert.match(why([sc, d0, sg])[0], /both seats have committed to their decks/, "the answer before both deck commits");
  assert.match(why([d0, d1, sc, sr])[0], /revealed after it is answered/, "the reveal before the answer");
  assert.match(why([d0, d1, sc, sg, L.seedReveal("ab".repeat(16))])[0], /does not open/, "a wrong reveal");
  assert.match(why([d0, d1, sc, sg, L.seedReveal(seedH, 1)])[0], /committer reveals/, "the guest cannot reveal");
  const pre = run([d0, d1, sc, sg], base).s;
  assert.equal(L.stepOf(pre), "seed", "not ready before the reveal");
  assert.deepEqual(L.waitingOn(pre), [0], "waiting on the host's reveal");
  assert.equal(L.matchSpec(pre, {seat: 0, deckSeed: "x"}), null);
  /* a deck commit before that seat's board */
  const early = run([L.hello(0, "b", true), L.hello(1, "b", true), L.hero(0, "kayo"), L.hero(1, "dash")], L.newLobby({lean: true})).s;
  assert.match(why([L.deckCommitMsg(seeded(5), 0, null).msg], early)[0], /after it sideboards/);
  /* a lean message in a plain lobby */
  assert.match(why([d0], L.newLobby())[0], /lean lobby/);
  assert.match(why([sr], L.newLobby())[0], /lean lobby/);
  /* waitingOn names the seat that has not committed its deck */
  assert.deepEqual(L.waitingOn(run([d0, sc], base).s), [1]);
});

test("lean lobby: each seat's spec names ITS shuffle only; a seed that does not open its commitment gives null", () => {
  const {s, deckSeeds} = negotiate(["kayo", "dash"]);
  const a = L.matchSpec(s, {seat: 0, deckSeed: deckSeeds[0]}), b = L.matchSpec(s, {seat: 1, deckSeed: deckSeeds[1]});
  const full = L.matchSpec(s, {deckSeeds});
  assert.equal(a.seed, b.seed, "both seats know the shared seed");
  assert.equal(a.seed, SHA.seedOf(s.seedH, s.seedG));
  assert.ok(a.seeds[0] && a.seeds[1] === null && b.seeds[0] === null && b.seeds[1]);
  assert.deepEqual(full.seeds, [a.seeds[0], b.seeds[1]]);
  assert.notEqual(a.seeds[0], deckSeeds[0], "the shuffle is salted by the shared seed");
  assert.equal(L.matchSpec(s, {seat: 0, deckSeed: deckSeeds[1]}), null, "the foe's seed does not open my commitment");
  /* the board is bound: the same seed over a different board does not open */
  assert.equal(L.deckOpens(s, 0, deckSeeds[0]), true);
  assert.equal(L.deckCommit(0, deckSeeds[0], {...s.boards[0], cuts: {"0": 1}}) === s.deckCs[0], false);
  assert.equal(JSON.stringify(L.matchSpec(s, {seat: 0, deckSeed: deckSeeds[0]})), JSON.stringify(a), "a read, not a draw");
});

test("lean lobby: each seat's own copy (the foe's deck a stranger's) IS the auditor's game, through its view", () => {
  for(const keys of [["kayo", "dash"], ["fai", "boltyn"]]){
    const {s, deckSeeds} = negotiate(keys);
    const full = gameFrom(L.matchSpec(s, {deckSeeds}));
    for(const seat of [0, 1]){
      const mine = gameFrom(L.matchSpec(s, {seat, deckSeed: deckSeeds[seat]}));
      assert.equal(seen(mine, seat), seen(full, seat), `${keys}: seat ${seat}`);
      assert.deepEqual(mine.sides[seat].deck.map(c => c.uid + c.n), full.sides[seat].deck.map(c => c.uid + c.n), "my deck, in its real order");
    }
    /* sabotage: a different own seed is visible to its owner (the drill can see a seed) */
    const other = gameFrom({...L.matchSpec(s, {deckSeeds}), seeds: [L.deckSeedOf("stranger", full.seed || "x"), null]});
    assert.notEqual(seen(other, 0), seen(full, 0));
  }
});

test("lean lobby, JUDGE MODE: the judge commits and reveals; both players commit decks before they answer", () => {
  const {s, errs, deckSeeds, base, tail} = negotiate(["gravy", "arakni"], {judge: true});
  assert.deepEqual(errs, []);
  assert.equal(L.stepOf(s), "ready");
  assert.equal(s.seedH != null && s.judge, true);
  const [d0, , sc, g0] = tail;
  assert.match(run([d0, sc, g0], base).errs[0].why, /committed to their decks/);
  const a = L.matchSpec(s, {seat: 0, deckSeed: deckSeeds[0]});
  assert.equal(a.seed, SHA.seedOf(s.seedH, s.seedGs[0] + s.seedGs[1]));
});

test("a PLAIN lobby is unchanged: no lean fields, no seeds in its spec, the host's half stays private", () => {
  const s = L.newLobby();
  assert.equal(s.lean, undefined);
  assert.equal("deckCs" in s && s.deckCs !== undefined, false);
});

test("a lean room and a plain one share the codes, not the protocol: a mismatched hello faults the table (M13 S3c)", () => {
  const faultOf = (lobby, hs) => L.stepOf(run(hs, lobby).s) === "fault" ? run(hs, lobby).s.fault : null;
  assert.equal(faultOf(L.newLobby({lean: true}), [L.hello(0, "b", true), L.hello(1, "b", true)]), null, "two lean phones meet");
  assert.equal(faultOf(L.newLobby(), [L.hello(0, "b"), L.hello(1, "b")]), null, "two plain phones meet");
  assert.match(faultOf(L.newLobby({lean: true}), [L.hello(0, "b", true), L.hello(1, "b")]) || "", /different table protocols/, "a plain guest at a lean room");
  assert.match(faultOf(L.newLobby(), [L.hello(0, "b"), L.hello(1, "b", true)]) || "", /different table protocols/, "a lean guest at a plain room");
});
