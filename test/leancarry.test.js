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
