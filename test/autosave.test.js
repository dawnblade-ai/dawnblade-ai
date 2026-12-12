/* J57, THE AUTOSAVE (tester 2026-12-12: "we need autosave after each move"): a single-player game saves its recipe after every step,
   a fresh page re-deals it to the same position (the same state hash, life and hand), a finished game clears the slot, and a save the
   rules no longer accept is refused whole, never half-played. Drilled headless on the judge path with an in-memory localStorage. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const {loadData} = require("./helpers/extract.js");

const W = loadData();
const E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnWire: "wire", DawnInvariants: "invariants", DawnRNG: "rng", DawnRPS: "rps"})) E[k] = require("../engine/" + f + ".js");
const mem = () => { const m = new Map(); return {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m}; };
const envWith = ls => ({...W, ...E, DAWN_POOL: require("../data/pool.js"), localStorage: ls});
const H = W.HEROES.map(h => h.k);
const SP = E.DawnSparring;

/* play `n` of the person's moves (the AI answers at once, unpaced), saving after every step the way the table does */
function play(s, n){
  const off = s.onStep(() => s.save({kind: "tutorial", hero: s.pick.hero, tips: true}));
  let k = 0;
  while(!s.state().over && k++ < n){ const a = SP.act(s.state(), 0, {search: false}); if(!a) break; assert.strictEqual(s.submit(a), null); }
  off();
}

test("a saved game resumes to the same position: state, life, hand, whose turn", () => {
  const ls = mem(), env = envWith(ls);
  const s = S.openLocal({query: {hero: H[0], foe: H[1], seed: "j57", pace: "0", search: "0"}, first: 1}, env);
  s.start(); play(s, 14);
  const sv = S.readSave(env);
  assert.ok(sv, "the slot holds the game");
  assert.strictEqual(sv.rec.actions.length, s.replay().actions.length, "every step is in the save");
  assert.deepStrictEqual(sv.ctx, {kind: "tutorial", hero: H[0], tips: true}, "the ctx rides along");
  const r = S.openLocal({query: {pace: "0", search: "0"}, resume: sv.rec}, env);
  assert.strictEqual(r.resumed, true);
  assert.strictEqual(E.DawnWire.hash(r.state()), E.DawnWire.hash(s.state()), "the same position");
  assert.deepStrictEqual(r.state().sides.map(x => x.hp), s.state().sides.map(x => x.hp));
  assert.deepStrictEqual(r.state().sides[0].hand.map(c => c.uid), s.state().sides[0].hand.map(c => c.uid));
  assert.deepStrictEqual(r.pick.first, 1);
  s.dispose();
  /* the resumed game plays on, and its end clears the slot */
  r.start(); play(r, 3000);
  assert.ok(r.state().over, "the game ended");
  assert.strictEqual(S.readSave(env), null, "a finished game is not offered back");
  assert.deepStrictEqual(E.DawnInvariants.errors(r.state()), []);
  r.dispose();
});

test("a save the rules refuse is refused whole (never half-played), and an empty or foreign slot is no save", () => {
  const ls = mem(), env = envWith(ls);
  const s = S.openLocal({query: {hero: H[0], foe: H[1], seed: "j57b", pace: "0", search: "0"}}, env);
  s.start(); play(s, 6);
  const sv = S.readSave(env);
  const bad = {...sv.rec, actions: sv.rec.actions.concat([{s: 0, a: {t: "play", uid: "no-such-card"}}])};
  assert.throws(() => S.openLocal({query: {pace: "0"}, resume: bad}, env), /could not be replayed/);
  assert.throws(() => S.openLocal({query: {pace: "0"}, resume: {...sv.rec, hero: "no-such-hero"}}, env), /not on this page/);
  ls.setItem(S.SAVE_KEY, JSON.stringify({v: 0, rec: sv.rec}));
  assert.strictEqual(S.readSave(env), null, "an older save format is not offered");
  ls.setItem(S.SAVE_KEY, "{not json");
  assert.strictEqual(S.readSave(env), null);
  S.clearSave(env);
  assert.strictEqual(ls.getItem(S.SAVE_KEY), null);
  s.dispose();
});
