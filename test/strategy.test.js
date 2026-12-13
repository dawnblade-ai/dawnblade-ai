/* test/strategy.test.js — S1, the strategy miner's statistics (tools/strategy.js). Synthetic rows: the
   miner's arithmetic is asserted, never a self-play outcome (a measuring instrument asserts nothing). */
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tools/strategy.js");

const row = (hero, res, v) => ({hero, foe: "x", res, ...Object.fromEntries(T.FEATURES.map(([k]) => [k, null])), ...v});

test("effect: Cohen's d of wins over losses, null under the minimum or with no spread", () => {
  const e = T.effect([3, 4, 5], [1, 2, 3], 3);
  assert.equal(e.w, 4); assert.equal(e.l, 2); assert.equal(e.d, 2);          /* means 4 and 2, pooled sd 1 */
  assert.equal(T.effect([3, 4], [1, 2, 3], 3), null, "two wins were compared");
  assert.equal(T.effect([2, 2, 2], [2, 2, 2], 3), null, "no spread gave a number");
  assert.equal(T.effect([3, null, 4, 5], [1, 2, 3, NaN], 3).d, 2, "a missing value was counted");
});

test("mine: per hero, ranked by |d|; draws are neither side", () => {
  const rows = [
    row("a", "W", {atkTurn: 3, blockShare: 0.5}), row("a", "W", {atkTurn: 4, blockShare: 0.6}), row("a", "W", {atkTurn: 5, blockShare: 0.4}),
    row("a", "L", {atkTurn: 1, blockShare: 0.6}), row("a", "L", {atkTurn: 2, blockShare: 0.4}), row("a", "L", {atkTurn: 3, blockShare: 0.5}),
    row("a", "D", {atkTurn: 99, blockShare: 0}),
  ];
  const m = T.mine(rows, 3).a;
  assert.deepEqual([m.games, m.wins, m.losses], [7, 3, 3]);
  assert.equal(m.cands[0].k, "atkTurn", "the largest gap does not lead");
  assert.equal(m.cands[0].d, 2);
  assert.equal(m.cands.find(c => c.k === "blockShare").d, 0);
});

test("the S2 ledger: every row names its gate, its numbers and a verdict; a row not shipped names its code", () => {
  assert.ok(T.S2.length > 0, "the ledger is empty");
  for(const r of T.S2){
    for(const f of ["round", "hero", "feature", "gate", "policy", "result", "verdict", "ver"]) assert.ok(r[f] != null && r[f] !== "", `${r.gate}: no ${f}`);
    /* an SPX gate, or (round 2 on) a knob: a DEFAULTS value of the policy handed to the hero's seat by tools/s2probe.js */
    const knob = /^knob (\w+)=\d+$/.exec(r.gate);
    assert.ok(/^SPX[A-Z0-9]+$/.test(r.gate) || (knob && knob[1] in require("../engine/sparring.js").DEFAULTS), `${r.gate}: not an SPX gate name or a policy knob`);
    assert.ok(["VALIDATED", "seat win", "tried"].includes(r.verdict), `${r.gate}: verdict ${r.verdict}`);
    if(r.verdict !== "VALIDATED") assert.ok(r.ref, `${r.gate}: a policy not shipped names no commit or command holding its code`);
  }
});
