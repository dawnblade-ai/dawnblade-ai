/* test/worth.test.js — tools/worth.js plays the move Sharp made and the one a report asks for, both to the end of the game (J513, v9.78). */
const test = require("node:test"), assert = require("node:assert/strict");
const {match, J} = require("../tools/selfplay.js"), {fork, worth} = require("../tools/worth.js"), LA = require("../engine/sparring.js").LA;

test("the fork is a state where the named move is legal and Sharp made another; both arms run to the end, the same way twice", () => {
  const was = LA.seats.slice();
  try {
    const g = match("dorinthea", "fai", "worth-1", 0), hand = g.sides[1].hand.map(c => c.name);
    let f = null; for(const n of hand){ f = fork(g, 1, 1, "defend", n); if(f) break; }
    assert.ok(f, "some card could have blocked on the first turn"); assert.equal(f.g.turn, 1);
    assert.ok(!J.legal(f.g, f.other, 1)); assert.notDeepEqual(f.own, f.other); assert.ok(!f.g.sides[1].blockH.includes(f.other.uid), "never a blocker taken back");
    const r = worth(f, 1, 3); assert.deepEqual(worth(f, 1, 3), r);
    assert.ok(r.own.wins + r.own.dies <= 3 && r.other.wins + r.other.dies <= 3);
    assert.equal(fork(g, 1, 1, "defend", "No Such Card"), null);
  } finally { LA.seats.splice(0, LA.seats.length, ...was); }
});
