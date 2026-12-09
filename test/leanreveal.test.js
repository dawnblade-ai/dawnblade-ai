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

/* 2. THE KNOWN BOTTOM'S ORDER (lean spike, blaze g2 t27): a foe's pitched-to-the-bottom block shows its SET in a
      sorted order, so a card that leaves it publicly (drawn, then discarded at random) must be named WITH ITS SLOT,
      and the other seat's lean deck swaps it into place before stepping. */
const V = require("../engine/view.js");
test("a card leaving the foe's known-bottom block publicly is revealed at its slot; the lean deck swaps it in", () => {
  const kb = (n, u) => c(n, u, {_kb: true});
  const deck = [kb("Zeta", 3), kb("Alpha", 1), kb("Mid", 2)];
  const before = H.state({}, {deck});
  /* the top card went to the graveyard (public); the rest of the block stays */
  const after = {...before, sides: [before.sides[0], {...before.sides[1], deck: deck.slice(1), grave: [c("Zeta", 3)]}]};
  const rv = V.revealsOf(before, after);
  assert.deepEqual(rv.map(r => [r.owner, r.zone, r.i, r.card.uid]), [[1, "deck", 0, 3]], "the block card's slot was not revealed");
  /* seat 0's lean view holds the block sorted (Alpha, Mid, Zeta): the reveal puts Zeta on top, the set kept */
  const lean = {...V.view(before, 0), lean: true};
  assert.deepEqual(lean.sides[1].deck.map(x => x.uid), [1, 2, 3], "the drill's premise: the block is shown sorted");
  const u = J.unreveal(lean, {t: "pass", rv});
  assert.deepEqual(u.sides[1].deck.map(x => x.uid), [3, 2, 1], "the named card must swap into its slot");
  /* sabotage: a card leaving the block for a HIDDEN place (the hand) is not named */
  const hid = {...before, sides: [before.sides[0], {...before.sides[1], deck: deck.slice(1), hand: [c("Zeta", 3)]}]};
  assert.deepEqual(V.revealsOf(before, hid), [], "a private draw from the block must not be revealed");
});
