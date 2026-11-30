/* THE PITCH ORDER (v7.30; user, 2026-11-30: "you need to be able to reorder the pitch"). CR 4.4.3c, verbatim: "Each player puts all
   cards in their pitch zone (if any) on the bottom of their deck in any order. [8.5.15] The order cards are put on the bottom of the
   deck this way is hidden information." judge's `pitchOrder` {uids} rewrites the owner's pitch zone, the end phase puts the zone
   under the deck in that order, and engine/view.js gives the other seat the zone in canonical order. Asserts on zones only. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js");
const J = env.DawnJudge, V = env.DawnView;
const uids = z => (z || []).map(c => String(c.uid));

/* a real deal, then three cards of seat 0's hand laid in its pitch zone (the fixture: what pitching three would leave there) */
function fixture(){
  const st = S.deal({ hero: "iyslander", foe: "viserai", seed: "2", first: 0 }, env).state;
  const sd = st.sides[0], three = sd.hand.slice(0, 3);
  assert.strictEqual(three.length, 3, "the fixture: three cards in hand");
  const sides = st.sides.slice(); sides[0] = { ...sd, hand: sd.hand.slice(3), pitch: three };
  return { ...st, sides };
}

test("pitchOrder: the owner sets the order, any time, without priority; nothing else moves", () => {
  const g = fixture(), was = uids(g.sides[0].pitch), want = was.slice().reverse();
  assert.notDeepStrictEqual(want, was, "the fixture: a different order exists");
  const o = J.reduce(g, { t: "pitchOrder", uids: want }, 0);
  assert.strictEqual(o.error, null);
  assert.deepStrictEqual(uids(o.state.sides[0].pitch), want, "the zone is in the named order");
  assert.deepStrictEqual(uids(o.state.sides[0].hand), uids(g.sides[0].hand), "the hand did not move");
  assert.deepStrictEqual(uids(o.state.sides[0].deck), uids(g.sides[0].deck), "the deck did not move");
  assert.strictEqual(J.waitingOn(o.state), J.waitingOn(g), "priority did not move");
  assert.strictEqual(o.state.sides[0].ap, g.sides[0].ap, "no action point spent");
  /* the seat NOT holding priority may set its own order too (the order is not a play) */
  const sides = g.sides.slice(); sides[1] = { ...g.sides[1], pitch: g.sides[1].hand.slice(0, 2), hand: g.sides[1].hand.slice(2) };
  const g1 = { ...g, sides };
  assert.notStrictEqual(J.waitingOn(g1), 1, "the fixture: seat 1 does not hold priority");
  assert.strictEqual(J.legal(g1, { t: "pitchOrder", uids: uids(g1.sides[1].pitch).reverse() }, 1), null);
});

test("pitchOrder is refused unless it names exactly the cards in YOUR pitch zone, once each", () => {
  const g = fixture(), p = uids(g.sides[0].pitch);
  assert.ok(J.legal(g, { t: "pitchOrder", uids: p.slice(0, 2) }, 0), "a card left out");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: [p[0], p[0], p[1]] }, 0), "a card named twice");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: [p[0], p[1], String(g.sides[0].hand[0].uid)] }, 0), "a card from the hand");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: "x" }, 0), "not a list");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: [] }, 1), "seat 1's pitch zone is empty: nothing to order");
  assert.ok(J.legal({ ...g, over: { winner: 1 } }, { t: "pitchOrder", uids: p.reverse() }, 0), "the game is over");
});

test("the end phase puts the zone under the deck in the order set (CR 4.4.3c)", () => {
  let g = fixture();
  const want = uids(g.sides[0].pitch); want.push(want.shift());   /* a rotation: not the dealt order, not its reverse */
  g = J.reduce(g, { t: "pitchOrder", uids: want }, 0).state;
  const deckN = g.sides[0].deck.length;
  let o = J.reduce(g, { t: "endTurn" }, 0); assert.strictEqual(o.error, null, o.error); g = o.state;
  for(let i = 0; i < 20 && g.sides[0].pitch.length; i++){
    const w = J.waitingOn(g);
    const a = g.arsenalFor === w ? { t: "arsenal", uid: null } : env.DawnSparring.act(g, w, {});
    o = J.reduce(g, a, w); assert.strictEqual(o.error, null, JSON.stringify(a) + ": " + o.error); g = o.state;
  }
  assert.strictEqual(g.sides[0].pitch.length, 0, "the end phase emptied the pitch zone");
  const deck = uids(g.sides[0].deck);
  /* the end phase draws from the TOP afterwards, so the bottom three are the zone, in the order set */
  assert.ok(deck.length >= deckN, "nothing was drawn from under the block");
  assert.deepStrictEqual(deck.slice(-3), want, "the bottom of the deck is the pitch zone in the order its owner set");
});

test("the other seat sees which cards are pitched, never the order set; the owner sees it", () => {
  const g = fixture(), p = uids(g.sides[0].pitch);
  const canon = uids(V.view(g, 1).sides[0].pitch);
  assert.deepStrictEqual(canon.slice().sort(), p.slice().sort(), "the foe sees the same cards");
  /* every order the owner may set reads the SAME to the foe */
  for(const order of [p, p.slice().reverse(), [p[1], p[2], p[0]]]){
    const g2 = J.reduce(g, { t: "pitchOrder", uids: order }, 0).state;
    assert.deepStrictEqual(uids(V.view(g2, 1).sides[0].pitch), canon, "the foe's view does not move with the order");
    assert.deepStrictEqual(uids(V.view(g2, 0).sides[0].pitch), order, "the owner sees the order set");
  }
});
