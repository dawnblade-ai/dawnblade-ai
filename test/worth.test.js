/* test/worth.test.js — tools/worth.js plays the move Sharp made and the one a report asks for, both to the end of the game (J513, v9.78). */
const test = require("node:test"), assert = require("node:assert/strict");
const {match, J} = require("../tools/selfplay.js"), {fork, keeping, worth, head, verdict} = require("../tools/worth.js"), LA = require("../engine/sparring.js").LA;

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
test("the first line says who plays the rollouts, what the attack is and how many cards each holds; the last one, whether the deals settle it (J532)", () => {
  const was = LA.seats.slice();
  try {
    const g = match("dorinthea", "fai", "worth-1", 0); let f = null; for(const c of g.sides[1].hand){ f = fork(g, 1, 1, "defend", c.name); if(f) break; }
    const a = J.linkNow(f.g).power, say = head(f, 1, false); assert.match(say, new RegExp("^fai at " + f.g.sides[1].hp + " life with " + f.g.sides[1].hand.length + " in hand, dorinthea at " + f.g.sides[0].hp + " with " + f.g.sides[0].hand.length + " in hand, defend step, " + a + " coming in"));
    assert.match(say, /rollouts: steady$/); assert.match(head(f, 1, true), /rollouts: Sharp$/i);
  } finally { LA.seats.splice(0, LA.seats.length, ...was); }
  const r = (own, other, n) => ({own: {wins: own, dies: n - own}, other: {wins: other, dies: n - other}, deals: n});
  assert.match(verdict(r(29, 23, 60), true), /^too close to call/); assert.match(verdict(r(14, 41, 200), false), /named move wins more.*ask again with `sharp`/); assert.match(verdict(r(41, 14, 200), true), /^Sharp's move wins more/);
});
test("keep a piece this turn (J543): it starts where Sharp first uses one, the pilot does not touch it before the turn ends, and may after", () => {
  const was = LA.seats.slice(), names = ["Pouncing Paws", "Tearing Shuko"];
  try {
    assert.equal(keeping(match("fai", "iyslander", 1, 0), 1, 0, names), null, "the turn Gemini named (J413): Sharp keeps both pieces there now");
    const f = keeping(match("fai", "iyslander", 3, 0), 1, 0, names); assert.ok(f); assert.equal(f.own.t, "activate"); assert.match(head(f, 0, false), /^fai at 20 life with 0 in hand, iyslander at 16 with 2 in hand, resolution step, 5 coming in/);
    assert.equal(keeping(match("fai", "iyslander", 3, 0), 1, 0, ["No Such Piece"]), null);
    const has = g => names.filter(n => g.sides[0].gear.some(c => c.name === n)).length, first = has(f.g), seen = {own: [], other: []};
    for(const arm of ["own", "other"]) worth({...f, see: (w, n) => { if(w === arm && n.turn === 1) seen[arm].push(has(n)); }}, 0, 2);
    assert.ok(Math.min(...seen.own) < first, "Sharp's line spends a piece"); assert.ok(seen.other.length && seen.other.every(x => x === first), "the other line keeps them all turn long");
    const r = worth(f, 0, 3); assert.deepEqual(worth(f, 0, 3), r);
  } finally { LA.seats.splice(0, LA.seats.length, ...was); }
});
