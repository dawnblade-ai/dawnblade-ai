/* test/privateseed.test.js — M13 S3a (v7.76): each seat's deck is shuffled by its OWN private seed, and nothing a seat
   can see depends on the foe's. (1) uids are numbered in DEALT order, so a uid names no card; (2) the pregame placements
   (Dash's item, Fai's Phoenix Flame) are taken from the list, not the shuffled deck; (3) a seat's lean copy built with a
   stranger's seed for the foe hashes as the referee's view, at the deal and through play (tools/lean-carry.js --private;
   the full sweep: `node tools/lean-carry.js 30 <seed> --private`). */
const test = require("node:test");
const assert = require("node:assert/strict");
const LC = require("../tools/lean-carry.js");
const S = require("../tools/selfplay.js");
const Wr = require("../engine/wire.js");

const deal = (k0, k1, seeds) => ({...S.match(k0, k1, "ps", 0, null, seeds), lean: true});
test("private seeds: a deck's uids run in dealt order (a uid names a position, never a card)", () => {
  for(const g of [deal("kayo", "dash", ["a", "b"]), deal("fai", "lyath", ["c", "d"])])
    for(const sd of g.sides){
      const all = sd.hand.concat(sd.deck).map(c => c.uid).filter(u => typeof u === "number");
      const sorted = all.slice().sort((x, y) => x - y);
      assert.deepEqual(sorted, Array.from({length: all.length}, (_, i) => sorted[0] + i), "uids are one contiguous run");
    }
});
test("private seeds: the foe's seed changes nothing this seat sees, at the deal (dash's item, fai's flame)", () => {
  for(const [a, b] of [["dash", "fai"], ["fai", "dash"], ["kayo", "boltyn"]]){
    const g = deal(a, b, ["mine", "theirs"]);
    for(const s of [0, 1]){
      const alt = deal(a, b, s === 0 ? ["mine", "stranger"] : ["stranger", "theirs"]);
      assert.equal(Wr.hash(LC.level(LC.lean(alt, s), 0)), Wr.hash(LC.level(LC.lean(g, s), 0)), `${a} v ${b}, seat ${s}`);
    }
  }
});
test("private seeds: the foe's deck order DOES change the foe's own deal (the drill can see a seed)", () => {
  const x = deal("dash", "fai", ["mine", "theirs"]), y = deal("dash", "fai", ["mine", "stranger"]);
  assert.notEqual(Wr.hash(LC.level(x, 0)), Wr.hash(LC.level(y, 0)));
});
test("private seeds: each seat carries its own copy, knowing only its own seed, through play", () => {
  for(const [a, b, sd, f] of [["boltyn", "briar", "ps-a", 0], ["gravy", "arakni", "priv13", 1], ["dash", "fai", "ps-c", 0]]){
    const r = LC.carry(a, b, sd, f, {max: 500, private: true});
    assert.equal(r.div, null, `${a} v ${b}: ` + JSON.stringify(r.div && {...r.div, A: undefined, B: undefined}));
    assert.ok(r.steps >= 100, `${a} v ${b}: only ${r.steps} steps`);
  }
});
