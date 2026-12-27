/* A3, HIGHLIGHTS (ui/moments.js, v9.35): the moments of a finished game worth seeing again. Held here over six real games (twelve heroes) and by hand-made
   counts: every figure in a highlight is the count's own, a place in the record is where that thing was played and where it landed, a tie is
   nobody's highlight, two picks on one moment are one card, and never a verdict. The page is tools/ui-look-drive.js and tools/ui-replay-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict");
const R = require("../tools/reports.js"); globalThis.self = globalThis; globalThis.DawnLocal = require("../engine/local.js");
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), M = require("../ui/moments.js"), PAD = require("../ui/pad.js"), RP = require("../ui/replay.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUIPad: PAD}), J = env.DawnJudge, SP = env.DawnSparring;

function game(hero, foe, seed, first){
  const rec = {hero, foe, seed, first, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env); const states = [g];
  while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; states.push(g); }
  return {rec, states, c: T.count(rec, env)};
}
const GAMES = [["fai", "dash", "124", 0], ["bravo", "dorinthea", "look-1", 0], ["viserai", "kayo", "q1", 1], ["iyslander", "prism", "q2", 0], ["blaze", "briar", "q3", 1], ["azalea", "enigma", "q4", 0]].map(x => game(...x));

test("the count says where each hit landed, where it was played, and the life it was aimed at", () => {
  for(const {rec, states, c} of GAMES){
    const L = c.line; assert.equal(L[0].i, 0);
    L.slice(1).forEach(p => { const a = states[p.i], b = states[p.i + 1]; assert.deepEqual(p.life, b.sides.map(s => s.hp | 0)); assert.notDeepEqual(p.life, a.sides.map(s => s.hp | 0)); });
    assert.equal(L.length - 1, states.filter((g, i) => i && g.sides.some((s, k) => s.hp !== states[i - 1].sides[k].hp)).length, "every change of life, once");
    c.turns.forEach(t => t.hits.forEach(h => {
      assert.ok(h.from <= h.i && h.i < rec.actions.length); assert.equal(states[h.i].turn | 0, t.turn); assert.equal(states[h.from].turn | 0, t.turn, h.name + " was played in the turn it landed");
      assert.ok(!J.pendingOf(states[h.from]), "and is watched from before its payment"); assert.ok(h.hp >= h.through && h.hp <= Math.max(states[h.i].sides[h.to].hp, h.hp));
    }));
    /* one hit in a step: its own figure is the state's */
    c.turns.flatMap(t => t.hits).forEach((h, k, all) => { if(all.filter(x => x.i === h.i).length === 1) assert.equal(h.hp, states[h.i].sides[h.to].hp, h.name); });
  }
});
test("six real games: at most five, in order, each figure the count's own, and no opinion in the words", () => {
  const seen = new Set();
  for(const {rec, c} of GAMES){
    const foe = "Zed", ms = M.momentsOf(c, foe); assert.ok(ms.length >= 1 && ms.length <= 5, rec.hero + ": " + ms.length);
    ms.forEach((m, k) => { m.k.forEach(x => seen.add(x)); if(k) assert.ok(m.turn >= ms[k - 1].turn);
      assert.ok(c.turns.some(t => t.turn === m.turn)); assert.ok(m.face && m.face.name && m.title && /[.]$/.test(m.say), JSON.stringify(m));
      assert.doesNotMatch(m.title + m.say, /undefined|null|NaN|should|mistake|good|bad|best|better|well played|coach/i);
      if(m.span){ const h = c.turns.find(t => t.turn === m.turn).hits.find(h => h.i === m.span.to && h.from === m.span.from); assert.ok(h, "its span is a hit of that turn"); } });
    if(c.life.some(l => l === 0)) assert.ok(ms.some(m => m.k.includes("The last hit")), rec.hero + ": the last hit is always one");
  }
  assert.ok(seen.size >= 6, "the six games show " + [...seen].join(", "));
});
/* a count made by hand: turns of hits [by, name, sent, through, blocked, hp] */
const made = (turns, life, over) => {
  let i = 0; const L = [{i: 0, life: [20, 20]}], hp = [20, 20], ts = turns.map((hits, n) => { const seat = [0, 1].map(() => ({sent: 0, through: 0, blocked: 0, prevented: 0, past: 0, ally: 0}));
    return {turn: n + 1, who: n % 2, seat, at: null, life: null, hits: hits.map(([by, name, sent, through, past]) => { i += 3; const h = {by, to: 1 - by, name, sent, through, blocked: sent - through - (past | 0), prevented: 0, past: past | 0, ally: 0, attack: true, i, from: i - 2, hp: hp[1 - by], face: {name}};
      hp[1 - by] -= through; if(through) L.push({i, life: hp.slice()}); seat[by].sent += sent; seat[by].through += through; seat[by].past += past | 0; return h; })}; });
  return {turns: ts, life: life || hp, line: L, over};
};
const by = (ms, k) => ms.find(m => m.k.includes(k));

test("a tie is nobody's highlight, and a small figure is none", () => {
  assert.equal(by(M.momentsOf(made([[[0, "A", 6, 6]], [[1, "B", 6, 6]]]), "Zed"), "Biggest hit"), undefined); assert.equal(by(M.momentsOf(made([[[0, "A", 7, 7]], [[1, "B", 6, 6]]]), "Zed"), "Biggest hit").title, "A for 7");
  assert.equal(by(M.momentsOf(made([[[0, "A", 3, 3]], [[1, "B", 2, 2]]]), "Zed"), "Biggest hit"), undefined); assert.equal(by(M.momentsOf(made([[[0, "A", 6, 1]], [[1, "B", 5, 0]]]), "Zed"), "Biggest block"), undefined);
  assert.equal(by(M.momentsOf(made([[[0, "A", 7, 1]], [[1, "B", 5, 0]]]), "Zed"), "Biggest block").title, "Zed stopped 6");
  assert.equal(by(M.momentsOf(made([[[0, "A", 1, 0], [0, "A", 1, 0], [0, "A", 1, 0]]]), "Zed"), "Most attacks"), undefined, "three attacks are a turn like any other"); assert.equal(by(M.momentsOf(made([[[0, "A", 1, 0], [0, "B", 1, 0], [0, "A", 1, 0], [0, "A", 1, 1]]]), "Zed"), "Most attacks").say, "You sent 4, and 1 got through.");
  assert.deepEqual(M.momentsOf(made([[[0, "A", 2, 1]], [[1, "B", 2, 1]]]), "Zed"), [], "a game without one says so");
});
test("the last hit, the closest call, and the lead", () => {
  const c = made([[[1, "Wave", 16, 16]], [[0, "Axe", 9, 9]], [[1, "Bolt", 5, 1]], [[0, "Maul", 15, 11, 4]]]); assert.deepEqual(c.life, [3, 0]);
  const ms = M.momentsOf(c, "Zed"); assert.deepEqual(by(ms, "The last hit").k, ["The last hit", "The lead changed"]); assert.equal(by(ms, "The last hit").title, "Maul for 15"); assert.match(by(ms, "The last hit").say, /^Zed had 11 life left\./); assert.equal(c.turns[3].hits[0].blocked, 0, "what was past zero is part of what was sent (J283)");
  assert.equal(by(ms, "Closest call").title, "You stayed alive on 3"); assert.equal(by(ms, "Closest call").say, "Bolt came for 5 against 4 life. You blocked 4.");
  assert.equal(by(ms, "Biggest hit").title, "Wave for 16"); assert.equal(by(ms, "Biggest hit").say, "You went from 20 life to 4.");
  const w = M.momentsOf(made([[[1, "Wave", 10, 10]], [[0, "Axe", 4, 4]], [[0, "Maul", 12, 12]], [[1, "Pin", 1, 1]]]), "Zed"); assert.equal(by(w, "The lead changed").title, "You went ahead"); assert.equal(by(w, "The lead changed").say, "Maul made it 10 life to 4. You had been 10 behind."); assert.equal(by(w, "The lead changed").turn, 3); assert.equal(by(w, "The last hit"), undefined, "nobody fell: a game given up has no last hit");
  assert.equal(by(M.momentsOf(made([[[1, "Wave", 4, 4]], [[0, "Axe", 9, 9]]]), "Zed"), "The lead changed"), undefined, "four behind is no comeback");
  const f = M.momentsOf(made([[[0, "Axe", 15, 15]], [[0, "Maul", 7, 2]], [[0, "Fist", 2, 2]]]), "Zed"); assert.equal(by(f, "Closest call").title, "Zed stayed alive on 3", "theirs, when you had none");
});
test("two picks on one moment are one card with both names", () => {
  const ms = M.momentsOf(made([[[0, "Axe", 4, 4]], [[1, "Pin", 1, 1]], [[0, "Maul", 16, 16]]]), "Zed"); assert.equal(ms.filter(m => m.title === "Maul for 16").length, 1); assert.deepEqual(by(ms, "Biggest hit").k, ["The last hit", "Biggest hit"]);
});
test("Watch runs from before it was played to just after it landed, inside its own turn", () => {
  for(const {rec, c} of GAMES){
    const t = RP.tape(rec, env);
    for(const m of M.momentsOf(c, "Zed")){
      const i = t.turns.findIndex(x => x.turn === m.turn), [a, b] = RP.windowOf(t, i, m.span); assert.ok(a < b, "something plays");
      if(!m.span){ assert.deepEqual([a, b], [RP.firstStop(t, i), RP.lastStop(t, i)]); continue; }
      assert.ok(t.stops[a] <= m.span.from || a === RP.firstStop(t, i)); assert.ok(t.stops[a + 1] > m.span.from, "no earlier than it must"); assert.ok(t.stops[b] > m.span.to, "it has landed"); assert.ok(t.stops[b - 1] <= m.span.to, "and nothing after it plays");
    }
  }
});
