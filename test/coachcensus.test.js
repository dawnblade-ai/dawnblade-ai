/* test/coachcensus.test.js — THE COACH-VS-RULES CENSUS IS A TOOL (R21).

   `tools/coachcensus.js` counts, on a hero's first turn, the states where the Coach (the search) calls a different
   move than the rule policy, and names the top rows "search move | key". Briar at two seeds: 8 states (4 foes x 2),
   and every row has the shape the next thread reads (a move line, a key, a count, the rules' own move). Seed 0 vs
   Briar is a measured disagreement (Arcanic Shockwave ahead of Weave Lightning, `laOverAP`), so a census that
   finds nothing is broken, not clean. */
const test = require("node:test");
const assert = require("node:assert/strict");
const C = require("../tools/coachcensus.js");

test("coachcensus: Briar, two seeds — 8 states, rows of the shape the handoff reads", () => {
  const c = C.census("briar", 2);
  assert.equal(c.hero, "briar");
  assert.equal(c.states, 8, "foes = the hero + bravo/kayo/viserai, x 2 seeds");
  assert.ok(c.differ >= 1, "the measured Briar disagreement is found");
  assert.ok(c.differ <= c.states && c.generic <= c.differ);
  assert.equal(c.top.reduce((s, r) => s + r.n, 0), c.differ, "every differing state lands in one row");
  for(const r of c.top){
    assert.match(r.move, /^(Play|Activate|Swing|Use|Attack with|Block with|Put|Leave) |^\(no action\)$/);
    assert.equal(typeof r.key, "string");
    assert.ok(r.n >= 1);
    assert.notEqual(r.rules, r.move, "a differing row names a different rules move");
  }
  assert.ok(c.top.some(r => /Arcanic Shockwave/.test(r.move) && /^laOverAP(Held)?$/.test(r.key)));
  const ls = C.lines(c);
  assert.match(ls[0], /^briar: 8 states, \d+ differ \(\d+ on a generic key\)$/);
  assert.ok(ls.length <= 4, "the header and at most 3 rows");
});

test("coachcensus: GENERIC names the search's own keys, not the worded exceptions", () => {
  ["laHit", "laKeep", "laSafe", "laBoard", "laBoardFoe"].forEach(k => assert.ok(C.GENERIC.test(k), k));
  ["laOverAP", "laOverAPHeld", "laOverAPRes", "laSpendRes", "endTurn", "attack"].forEach(k => assert.ok(!C.GENERIC.test(k), k));
});

test("coachcensus --turn 2 (R28): the hero's own SECOND turn, reached by both seats' rule policy", () => {
  const C2 = require("../tools/coachcensus.js");
  const {match} = require("../tools/selfplay.js");
  const g = C2.reach(match("briar", "bravo", 0, 0), 2);
  assert.ok(g, "a 2-turn game reaches the hero's second turn");
  assert.equal(g.turn, 3, "the turn counter counts both seats: the hero's 2nd turn is game turn 3");
  assert.equal(g.turnPlayer, 0);
  assert.equal(g.phase, "action");
  assert.equal(g.priority, 0);
  assert.equal(C2.reach(match("briar", "bravo", 0, 0), 1).turn, 1, "N=1 is the dealt state");
  const c = C2.census("briar", 2, 2);
  assert.equal(c.turn, 2);
  assert.equal(c.states + c.ended, 8, "every game is either measured on turn 2 or counted as ended");
  assert.match(C2.lines(c)[0], /^briar T2: \d+ states, \d+ differ \(\d+ on a generic key\)/);
});
