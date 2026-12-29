/* ======================================================================
   THE TRAINER'S DEFEND DOOR ASKS WHAT judge.legal ASKS (v4.96)

   The second half of the reverse census (v4.95 read the play doors). Read
   against `judge.legal`'s defend refusals, `toggleBlock` was missing three:

     * the DEFENDER CAP (dominate, Confidence, overpower) — `parser.defCapWhy`
       is the one body now, and judge asks it too;
     * CR 7.3.2b, a piece already spent on this chain — the player's side
       never recorded `chainBlocked` at all, while a comment in `finishBlock`
       said that field "refuses the re-declaration";
     * and its two refusals were SILENT returns, with `handAct` pre-screening
       so a dimmed card was a dead tap.

   The cap and the re-block are LATENT on this board — the dummy's swing is
   fabricated with no card and it has one action point — and both are drilled
   anyway, because a rule on one board is the recurring defect (v3.01). The
   body is DRIVEN; the door, a React closure, is pinned by source scan.
   ====================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/parser");

const atk = (name, kw, tx) => ({name, uid: "A", power: 6, def: 0, cost: 0, pitch: 1,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: tx || "", kw: kw || []});
const hcard = (uid, o) => Object.assign({name: "H" + uid, uid, def: 3, pitch: 1, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const piece = uid => ({name: "Helm" + uid, uid, def: 1, tt: "Generic Equipment - Head",
  ty: ["Generic", "Equipment", "Head"], tx: "", kw: []});

test("dominate: one card from hand, and equipment does not count (the recorded reading)", () => {
  P.fxReset();
  const pend = {card: atk("Dom Test", ["Dominate"], "**Dominate**")};
  assert.equal(P.defCapWhy(pend, [], hcard(1), false), null, "the first card is free to declare");
  const one = [{card: hcard(1), gear: false}];
  assert.match(P.defCapWhy(pend, one, hcard(2), false), /can't be defended by more than 1 card from hand/);
  assert.equal(P.defCapWhy(pend, one, piece(9), true), null, "a piece of equipment is not a card from hand");
  /* …and a piece ALREADY declared does not use up the one card from hand —
     the declared list carries which side of the wall each entry is on */
  assert.equal(P.defCapWhy(pend, [{card: piece(9), gear: true}], hcard(1), false), null,
    "a raised helm was counted as the dominate card");
  P.fxReset();
});

test("a granted cap rides on the link, and an attack with none caps nothing", () => {
  const pend = {card: atk("Plain Test"), defCap: {n: 2, count: "nonBlock"}};
  const two = [{card: hcard(1), gear: false}, {card: piece(9), gear: true}];
  assert.match(P.defCapWhy(pend, two, hcard(2), false), /more than 2 non-block cards/,
    "Confidence counts EQUIPMENT — a Block is the one thing it excludes");
  assert.equal(P.defCapWhy({card: atk("Free Test")}, two, hcard(2), false), null);
  assert.equal(P.defCapWhy(null, two, hcard(2), false), null, "no link, no cap — the trainer's dummy swing");
  /* a link with no card still names something */
  assert.match(P.defCapWhy({defCap: {n: 1, count: "hand"}}, [{card: hcard(1), gear: false}], hcard(2), false),
    /^that attack can't/);
});


