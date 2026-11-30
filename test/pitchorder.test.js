/* THE PITCH ORDER, AT THE END PHASE'S STEP (c) AND ONLY THEN (v7.31; user, 2026-11-30: "the pitch reordering needs to happen at
   the end step and only then - check the rules to verify"). CR 4.4.3c, verbatim: "Each player puts all cards in their pitch zone
   (if any) on the bottom of their deck in any order. [8.5.15] The order cards are put on the bottom of the deck this way is hidden
   information." v7.30 let a seat rewrite the order at any moment; the order is chosen AS the cards go under, inside the end-of-turn
   procedure. The judge asks a seat whose side carries `askPitch` (the page's person) at (c), waits on it alone (`pitchFor`), and
   refuses `pitchOrder` at any other time. Asserts on zones, `pitchFor` and `waitingOn` only. */
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js") };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require("../ui/session.js");
const J = env.DawnJudge, V = env.DawnView, SP = env.DawnSparring;
const uids = z => (z || []).map(c => String(c.uid));
const sig = c => c.name + "|" + c.pitch;

/* a real deal (seat 0 asked when `ask`), then `n` cards of a seat's hand laid in its pitch zone — what pitching them would leave.
   The cards picked are DIFFERENT cards (name and colour), so the order is a real choice; `same` picks one card's copies instead. */
function fixture(o){
  o = o || {};
  const st = S.deal({ hero: "iyslander", foe: "viserai", seed: "2", first: 0, askPitch: o.ask !== false }, env).state;
  const sides = st.sides.slice();
  for(const [seat, n] of Object.entries(o.pitch || { 0: 3 })){
    const sd = sides[seat], pool = sd.hand.concat(sd.deck), picked = [];
    for(const c of pool) if(picked.length < n && !picked.some(p => sig(p) === sig(c))) picked.push(c);
    assert.strictEqual(picked.length, n, "the fixture: " + n + " different cards for seat " + seat);
    const out = new Set(picked.map(c => c.uid));
    sides[seat] = { ...sd, hand: sd.hand.filter(c => !out.has(c.uid)), deck: sd.deck.filter(c => !out.has(c.uid)), pitch: picked };
  }
  if(o.askAlso) sides[1] = { ...sides[1], askPitch: true };
  return { ...st, sides };
}
/* end the turn and walk the end phase until it asks for the pitch order or the turn has passed (the arsenal left empty) */
function toPitchStep(g){
  const tp = g.turnPlayer, turn = g.turn;
  let o = J.reduce(g, { t: "endTurn" }, tp); assert.strictEqual(o.error, null, o.error); g = o.state;
  /* `endTurn` is a pass carrying intent (CR 4.3.4): the other seat's last window comes first */
  for(let i = 0; i < 40 && g.turn === turn && g.pitchFor == null; i++){
    const w = J.waitingOn(g);
    assert.ok(w === 0 || w === 1, "the end phase waits on a seat");
    const a = g.arsenalFor === w ? { t: "arsenal", uid: null } : SP.act(g, w, {});
    o = J.reduce(g, a, w); assert.strictEqual(o.error, null, JSON.stringify(a) + ": " + o.error); g = o.state;
  }
  return g;
}

test("pitchOrder is refused outside the end phase's (c): the order is not set mid-turn", () => {
  const g = fixture(), p = uids(g.sides[0].pitch);
  assert.strictEqual(g.phase, "action", "the fixture: seat 0's action phase");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: p.slice().reverse() }, 0), "the owner, holding priority, mid-turn");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: p }, 0), "even the order as it stands");
  assert.ok(!J.moves(g, 0).some(a => a.t === "pitchOrder"), "and no move offers it");
});

test("the end phase asks a person's seat at (c) and waits on it alone; nothing else moves until it answers", () => {
  const g = toPitchStep(fixture());
  assert.strictEqual(g.phase, "end");
  assert.strictEqual(g.pitchFor, 0, "seat 0 is asked its pitch order");
  assert.strictEqual(J.waitingOn(g), 0, "the game waits on seat 0");
  assert.strictEqual(g.sides[0].pitch.length, 3, "the zone has not gone under yet");
  /* everything else is refused, for both seats — a concession is not */
  for(const [a, s] of [[{ t: "pass" }, 0], [{ t: "pass" }, 1], [{ t: "arsenal", uid: null }, 0], [{ t: "endTurn" }, 0],
                       [{ t: "pitchOrder", uids: uids(g.sides[0].pitch) }, 1]])
    assert.ok(J.legal(g, a, s), JSON.stringify(a) + " by seat " + s + " while seat 0 orders its pitch");
  assert.strictEqual(J.legal(g, { t: "concede" }, 1), null, "a concession is never blocked");
  const mv = J.moves(g, 0);
  assert.ok(mv.length && mv.every(a => a.t === "pitchOrder"), "the asked seat's only moves are orders");
  assert.deepStrictEqual(J.moves(g, 1), [], "the other seat has none");
});

test("the answer puts the zone under the deck in that order, and the turn carries on (CR 4.4.3c)", () => {
  let g = toPitchStep(fixture());
  const want = uids(g.sides[0].pitch); want.push(want.shift());   /* a rotation: not the pitched order, not its reverse */
  const deckN = g.sides[0].deck.length, turn = g.turn;
  const o = J.reduce(g, { t: "pitchOrder", uids: want }, 0);
  assert.strictEqual(o.error, null, o.error); g = o.state;
  assert.strictEqual(g.pitchFor, null, "nobody is asked any more");
  assert.strictEqual(g.sides[0].pitch.length, 0, "the zone went under");
  assert.deepStrictEqual(uids(g.sides[0].deck).slice(-3), want, "the bottom of the deck is the zone, in the order named");
  assert.ok(g.sides[0].deck.length >= deckN + 3 - 4, "the zone joined the deck (the draw to intellect takes from the top)");
  assert.ok(g.turn > turn && g.turnPlayer === 1 && g.phase === "action", "the turn passed to seat 1");
});

test("a name list that is not exactly the zone, once each, is refused", () => {
  const g = toPitchStep(fixture()), p = uids(g.sides[0].pitch);
  assert.ok(J.legal(g, { t: "pitchOrder", uids: p.slice(0, 2) }, 0), "a card left out");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: [p[0], p[0], p[1]] }, 0), "a card named twice");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: [p[0], p[1], String(g.sides[0].hand[0].uid)] }, 0), "a card from the hand");
  assert.ok(J.legal(g, { t: "pitchOrder", uids: "x" }, 0), "not a list");
  assert.strictEqual(J.legal(g, { t: "pitchOrder", uids: p.slice().reverse() }, 0), null, "the zone, reordered");
});

test("an unasked seat is never asked: its zone goes under in the order pitched", () => {
  const f = fixture({ ask: false }), want = uids(f.sides[0].pitch);
  assert.strictEqual(f.sides[0].askPitch, false, "the fixture: the seat is not asked");
  const g = toPitchStep(f);
  assert.notStrictEqual(g.phase, "end", "the end phase ran to its close without stopping at (c)");
  assert.strictEqual(g.pitchFor == null, true);
  assert.deepStrictEqual(uids(g.sides[0].deck).slice(-3), want, "the zone went under as it was pitched");
});

test("no real choice, no question: one card, or copies of one card", () => {
  const one = toPitchStep(fixture({ pitch: { 0: 1 } }));
  assert.notStrictEqual(one.phase, "end", "one card: nothing to order");
  /* two copies of the same card (same name, same colour) */
  const f = fixture({ pitch: { 0: 0 } }), sd = f.sides[0];
  const pair = sd.deck.concat(sd.hand).filter((c, i, all) => all.some((d, j) => j !== i && sig(d) === sig(c)));
  const a = pair[0], b = pair.find(c => c !== a && sig(c) === sig(a));
  assert.ok(a && b, "the fixture: a deck with two copies of one card");
  const sides = f.sides.slice();
  sides[0] = { ...sd, deck: sd.deck.filter(c => c !== a && c !== b), hand: sd.hand.filter(c => c !== a && c !== b), pitch: [a, b] };
  const g = toPitchStep({ ...f, sides });
  assert.notStrictEqual(g.phase, "end", "two copies of one card: nothing to order");
});

test("both seats asked: the turn-player first, then the other (CR 4.4.3c, each player)", () => {
  let g = toPitchStep(fixture({ pitch: { 0: 3, 1: 2 }, askAlso: true }));
  assert.strictEqual(g.pitchFor, 0, "the turn-player first");
  g = J.reduce(g, { t: "pitchOrder", uids: uids(g.sides[0].pitch) }, 0).state;
  assert.strictEqual(g.phase, "end");
  assert.strictEqual(g.pitchFor, 1, "then the other seat");
  assert.strictEqual(g.sides[0].pitch.length, 3, "no zone goes under until both have answered");
  const want = uids(g.sides[1].pitch).reverse();
  const o = J.reduce(g, { t: "pitchOrder", uids: want }, 1);
  assert.strictEqual(o.error, null, o.error);
  assert.deepStrictEqual(uids(o.state.sides[1].deck).slice(-2), want, "seat 1's zone, in its order");
  assert.strictEqual(o.state.sides[0].pitch.length + o.state.sides[1].pitch.length, 0, "both zones went under");
});

test("the policy answers when asked: the order as pitched (`pitchKeep`)", () => {
  const g = toPitchStep(fixture());
  const ex = SP.explain(g, 0);
  assert.deepStrictEqual(ex.action, { t: "pitchOrder", uids: g.sides[0].pitch.map(c => c.uid) });
  assert.strictEqual(ex.key, "pitchKeep");
  assert.strictEqual(J.legal(g, ex.action, 0), null, "and the judge takes it");
});

test("the other seat sees which cards are pitched, never their order; the owner sees it", () => {
  const g = toPitchStep(fixture()), p = uids(g.sides[0].pitch);
  const canon = uids(V.view(g, 1).sides[0].pitch);
  assert.deepStrictEqual(canon.slice().sort(), p.slice().sort(), "the foe sees the same cards");
  for(const order of [p, p.slice().reverse(), [p[1], p[2], p[0]]]){
    const sides = g.sides.slice(), by = new Map(g.sides[0].pitch.map(c => [String(c.uid), c]));
    sides[0] = { ...g.sides[0], pitch: order.map(u => by.get(u)) };
    const g2 = { ...g, sides };
    assert.deepStrictEqual(uids(V.view(g2, 1).sides[0].pitch), canon, "the foe's view does not move with the order");
    assert.deepStrictEqual(uids(V.view(g2, 0).sides[0].pitch), order, "the owner sees its own order");
  }
});

test("the page's session deals the person asked and the AI not, and its replay recipe says so", () => {
  const d = S.deal({ hero: "kayo", foe: "viserai", seed: "7", first: 0, askPitch: true }, env).state;
  assert.deepStrictEqual(d.sides.map(s => s.askPitch), [true, false]);
  const off = S.deal({ hero: "kayo", foe: "viserai", seed: "7", first: 0 }, env).state;
  assert.deepStrictEqual(off.sides.map(s => s.askPitch), [false, false], "a recipe without it (a report before v7.31) deals unasked");
});
