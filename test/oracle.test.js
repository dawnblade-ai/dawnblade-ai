/* ============================================================
   THE ORACLE (ALPHA P2) — tools/oracle.js checks each op against the state after it

   `effects.runOps` calls the context's tap with the state before ("pre") and after ("post") every op. For each op kind
   the oracle knows, two claims:
   1. the REAL engine passes: the parser's own ops for a printed clause, run through judge.js's own effects context on a
      real state, give no contradiction (and the check really ran: `checked` counts it);
   2. a BROKEN branch is caught: the same op heard with the state left as it was (the branch skipped — the sabotage
      the oracle exists for; for arcane, damage beyond the printed amount) gives a contradiction naming the kind.
   Sabotaged for real once (runOps' draw branch taking one card fewer): drill 1's draw case fails with "draw 2: hand grew by 1".
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../engine/effects.js");
const O = require("../tools/oracle.js");

/* The tap goes in before judge.js builds its (memoized) effects context: this file runs in its own process. */
let orc = O.make();
const _make = E.makeEffects;
E.makeEffects = ctx => _make({...ctx, tap: (src, op, phase, g) => orc.tap(src, op, phase, g)});

const H = require("./helpers/judged.js");
const P = require("../engine/parser.js");
const skip = !H.hasDb() && "card database not cached";

const opsOf = t => { const r = P.classifyClause(t); assert.equal(r.status, "run", t); return r.ops; };
function world(){
  const c = () => H.card("Wild Ride");
  const deck = [c(), c(), c()].map((x, i) => ({...x, uid: "d" + i}));
  const hand = [c(), c()].map((x, i) => ({...x, uid: "h" + i}));
  return H.state({hp: 20, res: 0, deck, hand}, {hp: 20});
}

const CASES = [
  ["draw", "Draw 2 cards."],
  ["res", "Gain 2 {r}."],
  ["life", "Gain 3 {h}."],
  ["rune", "Create 2 Runechant tokens."],
  ["token", "Create a Seismic Surge token."],
  ["buffNext", "Your next attack this turn gets +2{p}."],
  ["gaNext", "Your next attack this turn gets go again."],
  ["discardRandom", "Discard a random card."],
  ["arcane", "Deal 2 arcane damage to any opposing hero."],
  ["ga", "Go again"],
];

for(const [kind, text] of CASES){
  test(`oracle ${kind}: the real engine passes "${text}"`, {skip}, () => {
    orc = O.make();
    H.runOps(world(), opsOf(text), "Oracle Drill");
    assert.equal(orc.checked[kind] || 0, 1, `${kind} was checked once`);
    assert.deepEqual(orc.found, [], orc.found.map(f => f.why).join("; "));
  });
  test(`oracle ${kind}: a skipped (arcane: doubled) branch is a contradiction`, {skip}, () => {
    orc = O.make();
    const g = world(), op = opsOf(text).find(o => o[0] === kind);
    orc.tap("Oracle Drill", op, "pre", g);
    /* arcane dealt short is a prevention the engine keeps no record of, so its sabotage is the branch dealing TOO MUCH */
    const post = kind !== "arcane" ? g : {...g, sides: [g.sides[0], {...g.sides[1], hp: g.sides[1].hp - 2 * op[1] - 1}]};
    orc.tap("Oracle Drill", op, "post", post);
    assert.equal(orc.found.length, 1, `${kind}: the do-nothing branch is caught`);
    assert.equal(orc.found[0].kind, kind);
  });
}

test("oracle life: a life lock the state carries may fizzle the gain (no contradiction)", () => {
  orc = O.make();
  const a = {_gaGrant: false, actor: 0, sides: [{hp: 20, lifeLock: true}, {hp: 10}]};
  orc.tap("x", ["life", 3], "pre", a);
  orc.tap("x", ["life", 3], "post", a);
  assert.deepEqual(orc.found, []);
});

test("oracle arcane: life that RISES under arcane damage is a contradiction", () => {
  orc = O.make();
  orc.tap("x", ["arcane", 2], "pre", {actor: 0, sides: [{}, {hp: 10}]});
  orc.tap("x", ["arcane", 2], "post", {actor: 0, sides: [{}, {hp: 11}]});
  assert.match(orc.found[0].why, /ROSE/);
});
