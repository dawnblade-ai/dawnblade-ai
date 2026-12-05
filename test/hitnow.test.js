/* J37 (tester 2026-12-05: "I'd like to see a little indicator if an on-hit effect is active and the ability to check what it is").
   `judge.hitNow` reads the link in flight: the "when this hits" clauses it will pay out and the cards that put them there
   (`pend.hitSrc`, stamped where each clause joins the link — the attack's own text, a matched next-attack grant, an attack
   reaction's rider). The board's ON HIT chip is this reader. */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = require("../engine/judge.js");

const SKIP = !H.hasDb() && "card database not cached";
const swing = (pre, atkName) => {
  const atk = Object.assign({}, H.card(atkName, 1), {uid: 700});
  const pres = pre.map((nm, i) => Object.assign({}, H.card(nm, 1), {uid: 710 + i}));
  let g = H.state({hand: [...pres, atk], res: 20, ap: 5}, {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  for(const c of pres) g = H.execute(g, c, "hand", 0);
  return H.execute(g, atk, "hand", 0);
};

test("J37: an attack that prints its on-hit names itself", {skip: SKIP}, () => {
  const g = swing([], "Herald of Hope");
  const h = J.hitNow(g);
  assert.ok(h, "Herald of Hope prints \"When this hits\": the chip shows");
  assert.deepEqual(h.from, ["Herald of Hope"]);
  assert.equal(h.more, false);
});

test("J37: an attack with no on-hit clause has no chip", {skip: SKIP}, () => {
  assert.equal(J.hitNow(swing([], "Dry Powder Shot")), null);
});

test("J37: a next-attack grant's rider names the grant (Drop the Anchor onto an arrow)", {skip: SKIP}, () => {
  const g = swing(["Drop the Anchor"], "Dry Powder Shot");
  assert.ok((g.pend.onHitHero || []).length, "the rider joined the link (fixture check)");
  const h = J.hitNow(g);
  assert.ok(h, "the granted clause shows a chip");
  assert.deepEqual(h.from, ["Drop the Anchor"], "named by the card that granted it, not the arrow");
});

test("J37: once the damage is dealt the chip is gone", {skip: SKIP}, () => {
  const g = swing([], "Herald of Hope");
  assert.equal(J.hitNow({...g, pend: {...g.pend, dealt: 3}}), null);
  assert.equal(J.hitNow({...g, pend: null}), null);
});
