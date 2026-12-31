/* The pregame throw. The rule that matters is the second half of it:
   the winner CHOOSES the seating rather than being handed the first turn. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {RPS_THROWS, rpsResolve, rpsSeat} = require("../engine/rps.js");

test("rock-paper-scissors: every pairing resolves the printed way", () => {
  assert.equal(rpsResolve("rock","scissors"), 1);
  assert.equal(rpsResolve("scissors","paper"), 1);
  assert.equal(rpsResolve("paper","rock"), 1);
  assert.equal(rpsResolve("scissors","rock"), -1);
  assert.equal(rpsResolve("paper","scissors"), -1);
  assert.equal(rpsResolve("rock","paper"), -1);
});

test("rock-paper-scissors: same throw is a tie, not a win", () => {
  for(const t of RPS_THROWS) assert.equal(rpsResolve(t,t), 0);
});

test("rock-paper-scissors: a non-throw fails loudly instead of tying", () => {
  assert.equal(rpsResolve("lizard","rock"), null);
  assert.equal(rpsResolve("rock",undefined), null);
});

test("rock-paper-scissors is antisymmetric across the whole table", () => {
  /* summed rather than negated: strict equality separates 0 from -0 */
  for(const a of RPS_THROWS) for(const b of RPS_THROWS)
    assert.equal(rpsResolve(a,b) + rpsResolve(b,a), 0, `${a} vs ${b}`);
});

test("seating: the winner CHOOSES — winning does not mean going first", () => {
  assert.equal(rpsSeat(0,"first"), 0);
  assert.equal(rpsSeat(0,"second"), 1);
  assert.equal(rpsSeat(1,"first"), 1);
  assert.equal(rpsSeat(1,"second"), 0);
});

test("seating: an unresolved throw or a junk choice seats nobody", () => {
  assert.equal(rpsSeat(null,"first"), null);
  assert.equal(rpsSeat(0,"maybe"), null);
});
