/* A6, A REPLAY AS A LINK (ui/share.js, v9.41): the whole game stands in the address after the #. Held here over real games: it comes back move for move and
   small; a link sent today opens tomorrow (one is pinned, letter for letter); a two-phone game is refused and nothing secret or personal is in the address; a cut or
   changed link says so; what a stranger wrote is looked at before the rules see it. The page is tools/ui-share-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), M = require("../ui/moments.js"), K = globalThis.DawnUIFlow = require("../ui/flow.js"), FR = require("../ui/friend.js"), H = require("../ui/share.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T}), J = env.DawnJudge, SP = env.DawnSparring;
function game(hero, foe, seed, first, askPitch){
  const rec = {hero, foe, seed, first, askPitch: !!askPitch, board: null, actions: []}; let g = AG.dealt(rec, env);
  while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push(rec.actions.length % 7 ? {s, a} : {s, a, n: 1234, d: 1}); g = J.reduce(g, a, s).state; }
  return rec;
}
const RECS = [game("fai", "dash", "124", 0), game("viserai", "kayo", "q1", 1, true), game("blaze", "briar", "q3", 1)], COUNTS = RECS.map(r => T.count(r, env));
const plain = rec => ({...rec, actions: rec.actions.map(x => ({s: x.s, a: x.a}))}), hashOf = u => u.slice(u.indexOf("#")), sealed = t => H.MARK + H.stamp(H.press(t)) + H.press(t);
const LINK = H.link(RECS[0], COUNTS[0], {steady: true}, env);

test("the link opens the same game, move for move, and is short enough for any message", () => {
  RECS.forEach((rec, i) => {
    const u = H.link(rec, COUNTS[i], {steady: i === 1}, env), x = H.read(hashOf(u)), o = H.opened(x, env);
    assert.deepEqual(x.rec, plain(rec)); assert.equal(x.steady, i === 1); assert.equal(x.at, null); assert.equal(o.old, false);
    assert.deepEqual(o.res.turns.map(t => t.life), COUNTS[i].turns.map(t => t.life)); assert.ok(u.length < 1000, u.length + " characters"); assert.match(u, /^https:\/\/dawnblade-ai\.github\.io\/dawnblade-ai\/play\.html#r=1[A-Za-z0-9_-]+$/);
  });
  const board = {gearIdx: [0, 2, 5], cuts: {"12": 1}}, b = H.understood(H.unpress(H.press(H.written({...RECS[0], board}, [0, 1, 2, 3], false, 0)))); assert.deepEqual(b.rec.board, board, "the sender's sideboard is part of the deal");
});
test("a highlight travels with it, and is told by name to somebody who was not there", () => {
  const c = COUNTS[0], ms = M.momentsOf(c, "Dash", "Fai"), m = ms.find(x => x.span), w = M.momentsOf(c, "Dash"); assert.equal(ms.length, w.length);
  assert.deepEqual(H.read(hashOf(H.link(RECS[0], c, {moment: m}, env))).at, {turn: m.turn, span: m.span}); assert.deepEqual(H.read(hashOf(H.link(RECS[0], c, {moment: {turn: 3, span: null}}, env))).at, {turn: 3, span: null});
  RECS.forEach((r, i) => M.momentsOf(COUNTS[i], "Zed", "Fai").forEach(x => assert.doesNotMatch(x.title + x.say, /\byou/i))); assert.ok(w.some(x => /\bYou\b/.test(x.title + x.say)), "at home it is still You");
  assert.equal(H.words("Fai", "Dash", 14, null), "Fai against Dash, 14 turns. Watch it in Dawnblade."); assert.equal(H.words("Fai", "Dash", 14, {title: "Ball Lightning for 9", turn: 3}), "Ball Lightning for 9. Fai against Dash, turn 3. Watch it in Dawnblade.");
  assert.equal(H.endWords([0, 14, 12, 0], "Fai", "Dash"), "Fai won on turn 14, 12 life to 0"); assert.equal(H.endWords([1, 9, 0, 3], "Fai", "Dash"), "Dash won on turn 9, 3 life to 0"); assert.equal(H.endWords([-1, 40, 5, 6], "Fai", "Dash"), "A draw on turn 40, 5 life to 6");
});
const PINNED = "McjHnaN536OYA7NCBFSpvbJ6Hc3MHgheXxSH7_x73LV8MB23GdYvzXyPFOvRUWatIg8ccU7uM2kGRkys", STAMP = "eo";
/* THE FORMAT IS A PROMISE: links stand in other people's messages. If this fails, a table in ui/share.js moved: put it back, and give the new format a new digit */
test("a link sent on the day this shipped still opens, letter for letter", () => {
  const text = '["fai","dash","124",0,0,null,1,[0,14,12,0],[3,20,24],["newMove a b"],[[10,3,"hand","hero"],[6,4],[4],[0],[1],[9,107],[56,1,"x"],[2]]]';
  assert.equal(H.press(text), PINNED); assert.equal(H.unpress(PINNED), text); assert.equal(H.stamp(PINNED), STAMP); assert.deepEqual(H.understood(text).rec.actions.slice(-2), [{s: 0, a: {t: "newMove", a: 1, b: "x"}}, {s: 0, a: {t: "endTurn"}}]);
});
test("never a two-phone game, and nothing of the person: not in the address, not in what it unpacks to", () => {
  const secret = {deckSeed: "SECRETdeck", key: "SECRETkey", k: "SECRETk", name: "SECRETname", pid: "SECRETpid", clock: {turn: 75}, at: 1766800000000};
  for(const two of [{deckSeed: "SECRETdeck"}, {seat: 1}, {seat: 0}, {lean: true}, {net: {log: []}}]) assert.throws(() => H.link({...RECS[0], ...two}, COUNTS[0], {}, env), /only a game against the computer/);
  const {deckSeed, ...rest} = secret, u = H.link({...RECS[0], ...rest}, COUNTS[0], {}, env), text = H.unpress(hashOf(u).slice(H.MARK.length + 2));
  assert.doesNotMatch(u + text, /SECRET|1766800000000|1234|clock/); assert.deepEqual(Object.keys(H.read(hashOf(u)).rec), ["hero", "foe", "seed", "first", "askPitch", "board", "actions"]);
});
test("a link cut short or changed says so; one a sentence closed with a full stop opens", () => {
  const h = hashOf(LINK), bad = x => assert.throws(() => H.read(x), e => e.why === "damaged", String(x).slice(0, 40));
  [h.slice(0, -1), h.slice(0, -40), h.slice(0, 20), "#r=1", "#r=", "", null, "#r=2" + h.slice(4), h.slice(0, 60) + (h[60] === "A" ? "B" : "A") + h.slice(61), h + "AB", "#r=1" + "A".repeat(20000)].forEach(bad);
  assert.deepEqual(H.read(h + ".").rec, plain(RECS[0])); assert.deepEqual(H.read(h + ").").rec, plain(RECS[0]));
});
test("a stranger wrote it: what is not a game never reaches the rules, and a game that cannot be is told, not a crash", () => {
  const good = JSON.parse(H.written(RECS[0], [0, 14, 12, 0], false, 0)), w = f => { const o = JSON.parse(JSON.stringify(good)); f(o); return sealed(JSON.stringify(o)); };
  for(const f of [o => o.pop(), o => o[0] = "<b>", o => o[1] = 7, o => o[2] = {}, o => o[2] = "x".repeat(99), o => o[5] = "board", o => o[5] = {}, o => o[7] = [0, 1], o => o[7][1] = "1", o => o[8] = [1], o => o[9] = ["__proto__ x"], o => o[9] = ["constructor.x"], o => o[10] = {}, o => o[10][0] = [9999], o => o[10][0] = [-4], o => o[10][0] = 5, o => o[10][0] = [10, 1], o => o[10][0] = null, o => o[10] = Array(6001).fill([0])]) assert.throws(() => H.read(w(f)), e => e.why === "damaged", String(f));
  for(const t of ["{", "null", "[]", "7", ""]) assert.throws(() => H.read(sealed(t)), e => e.why === "damaged");
  for(const f of [o => o[10][0] = [10, "constructor", "hand", "hero"], o => o[10][0] = [10, null, {}, []], o => o[10].splice(3, 1), o => o[2] = "another seed", o => o[7][2] = 11, o => o[5] = {gearIdx: ["a", null, 1e9, -3], cuts: {x: "y"}}, o => o[10] = []]){ const o = H.opened(H.read(w(f)), env); assert.equal(o.old, true, String(f)); }
  const t0 = Date.now(); let n = 0; for(let i = 0; i < 10; i++){ let s = "", x = i * 7919 + 1; while(s.length < 3000){ x = (x * 48271) % 2147483647; s += "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"[x % 64]; } try { H.read(H.MARK + H.stamp(s) + s); } catch(e){ assert.equal(e.why, "damaged"); n++; } } assert.equal(n, 10); assert.ok(Date.now() - t0 < 40000);
});
test("the address is asked once, before the title, and is wiped when the game is left", () => {
  assert.equal(FR.replayIn(hashOf(LINK)), hashOf(LINK)); assert.equal(FR.replayIn("#k=" + "a".repeat(32)), null); assert.equal(FR.replayIn(""), null); assert.equal(FR.linkKey(hashOf(LINK)), null);
  const seen = [], e = {location: {search: "?pace=0", pathname: "/play.html", hash: hashOf(LINK)}, history: {state: null, replaceState: (a, b, u) => seen.push(u)}, addEventListener(){}}; K.spendLink(e); assert.deepEqual(seen, ["/play.html?pace=0"]);
  e.location.hash = hashOf(LINK); K.spendLink(e, true); assert.equal(seen.length, 2, "stepping back onto it wipes it there"); e.location.hash = hashOf(LINK) + "x"; K.spendLink(e, true); assert.equal(seen.length, 2, "another one, opened over this page, is let through"); seen.pop();
  e.location.hash = ""; K.spendLink(e); assert.equal(seen.length, 1, "an address with neither is left alone");
  assert.equal(AG.asCall({you: "Block", sent: true}).k, "In the game"); assert.equal(AG.asCall({you: "Block"}).k, "Last time");
});
