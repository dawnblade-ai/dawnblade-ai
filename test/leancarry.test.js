/* test/leancarry.test.js — M13 S2 CLOSED: each seat CARRIES its own lean state (tools/lean-carry.js). Both
   seats step only their own copy through the actions as they cross the wire (sealed, each owner stamping the
   cards it turns public, every revealed card slim); after every step each copy's `wire.hash` (placeholders
   levelled) equals the referee's view for that seat. The full sweep: `node tools/lean-carry.js 30`. */
const test = require("node:test");
const assert = require("node:assert/strict");
const LC = require("../tools/lean-carry.js");
const C = require("../engine/cards.js");
const GAMES = [["kayo", "dash", "lc-a", 0], ["iyslander", "blaze", "lc-b", 1], ["azalea", "viserai", "lc-c", 0], ["boltyn", "fai", "lc-d", 1]];
test("lean carry: both seats' own copies hash as the referee's views, every step, across heroes", () => {
  for(const [a, b, sd, f] of GAMES){
    const r = LC.carry(a, b, sd, f, {max: 400});
    assert.equal(r.div, null, `${a} v ${b}: ` + JSON.stringify(r.div));
    assert.ok(r.steps >= 100, `${a} v ${b}: only ${r.steps} steps`);
  }
});
test("lean carry: a wire that loses a revealed card's extra fields makes a seat diverge (the drill can see it)", () => {
  const slim = C.slimCard;
  C.slimCard = (c, db) => { const s = slim(c, db); if(s && s.x){ const x = {...s.x}; delete x.code; delete x.power; delete x.def; delete x._gy; return {...s, x}; } return s; };
  try {
    const hit = GAMES.some(([a, b, sd, f]) => LC.carry(a, b, sd, f, {max: 400}).div);
    assert.ok(hit, "no game diverged with a lossy wire");
  } finally { C.slimCard = slim; }
});
/* v7.81: three private-seed games that had parted (QUEUE handoff 51). g21: a `_kh` card pitched kept its mark through
   the pitch zone, the deck bottom and the end-phase draw (judge.clearKnown). s3c g2/g8: a known-bottom card drawn,
   discarded at random and put back under the deck was never named by its owner (view.js `revealsOf`). */
const PRIVATE = [["bravo", "lyath", "carry21", 1], ["viserai", "kayo", "s3c2", 0], ["enigma", "arakni", "s3c8", 0]];
test("lean carry, private seeds: a pitched known card and a block card that leaves and comes back stay in step", () => {
  for(const [a, b, sd, f] of PRIVATE){
    const r = LC.carry(a, b, sd, f, {private: true});
    assert.equal(r.div, null, `${a} v ${b} (${sd}): ` + JSON.stringify(r.div && {turn: r.div.turn, seat: r.div.seat, t: r.div.t, paths: r.div.paths, why: r.div.why}));
    assert.ok(r.steps >= 300, `${a} v ${b}: only ${r.steps} steps`);
  }
});
