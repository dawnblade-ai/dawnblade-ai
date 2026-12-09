/* ============================================================
   A REVEAL ON A LEAN STATE (M13 S2, v7.73, the lean spike's last readers)

   1. A PUBLIC reveal (`revealed` without `_to`) whose card later sits
      unmarked in a hidden place is STALE: `judge.clearKnown` drops it, as it
      drops a stale look. Kept, view.js had to mask it and the other seat's
      own reducer carried the placeholder past the moment it turned public.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const H = require("./helpers/judged.js");

const c = (name, uid, extra) => ({name, uid, pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], kw: [], gkw: [], ...(extra || {})});

test("a public reveal is DROPPED once its card is hidden (drawn unmarked into a hand)", () => {
  const top = c("Toughen Up", 7, {_kt: true});
  const prev = H.state({deck: [top, c("Sink Below", 8)], hand: []}, {});
  prev.revealed = {...top};
  /* the card left the deck for the hand, unmarked: the other seat cannot follow it */
  const now = {...prev, sides: [{...prev.sides[0], deck: [c("Sink Below", 8)], hand: [c("Toughen Up", 7)]}, prev.sides[1]]};
  assert.equal(J.clearKnown(now, prev).revealed, null, "a stale public reveal survived");
  /* still on top (known), or known in the hand (`_kh`): it stays */
  assert.ok(J.clearKnown(prev, prev).revealed, "a reveal still standing on its known top was dropped");
  const kh = {...prev, sides: [{...prev.sides[0], deck: [c("Sink Below", 8)], hand: [c("Toughen Up", 7, {_kh: true})]}, prev.sides[1]]};
  assert.ok(J.clearKnown(kh, prev).revealed, "a reveal of a card known in the hand was dropped");
});
