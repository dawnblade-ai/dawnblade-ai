/* ======================================================================
   THE v5.85 QA SWEEP'S AI MISPLAYS, EACH IN ITS POSITION

   The QA readers (findings/qa-a, findings/qa-b, section H) found these in
   self-play. Each section below is one cause and one fix:

   1. A CARD PLAYABLE FROM BANISHMENT WAS NEVER OFFERED (QA-B H-1). Pouncing
      Paws makes a Crouching Tiger "you may play this turn" in the banished
      zone. No candidate list in sparring.js looked there, so Fai destroyed
      two pieces of equipment for a go-again attack and then ended the turn
      with it legal and the action point unspent - and the call said
      "Nothing worth doing is left".

   2. A RESOURCE PIECE WAS NEVER SPENT FOR A WEAPON SWING (QA-A H-2).
      v5.56's unlock spends Blossom of Spring when its {r} makes a held
      ATTACK CARD playable, and asked only the hand, the arsenal and the
      allies. Dorinthea passed at an action point with Blossom and an
      unswung Dawnblade at a 4-life Arakni, and died the next turn.

   3. ONE LUCKY DEAL OVERRULED THE RULES (QA-A H-1, QA-B H-2). The search
      plays every opening out on ONE masked deal, the seat's own deck order
      included. Azalea's ability bins the arrow in the arsenal and flips the
      top card; on a deal with a good arrow on top, the flip outscored the
      known arrow, and Sharp threw it away. Kayo's Knucklehead rolled high on
      its one deal. An overrule is now checked on `LA.verify` deals.

   4. TWO REASON LINES SAID SOMETHING FALSE (QA-B FEED-1, QA-A H-3). The
      call said "Nothing worth doing is left" with a play still legal, and
      declining a destroy-this price said "It isn't worth the cards".

   DRIVEN through `sparring.act`, `judge.legal` and `judge.reduce`, with the
   sabotage (the old behaviour) asked beside every new answer.
   ====================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/parser.js");
const J = require("../engine/judge.js");
const SP = require("../engine/sparring.js");
const B = require("../engine/build.js");
const H = require("./helpers/judged.js");
const {match} = require("../tools/selfplay.js");

const skip = !H.hasDb() && "no cached card database";
const ent = (n, p, uid) => Object.assign({}, H.card(n, p), {uid});
const piece = (n, uid) => { const g = ent(n, 0, uid); P.fxReset(); B.equipPiece(g); P.fxReset(); return g; };
const atLayer = g => Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
const settle = g => { for(let i = 0; i < 40 && (g.pend || g.prompt || (g.stack || []).length || g.step !== "layer" || g.priority !== 0); i++) g = H.move(g); return g; };

/* ---- 1. the banished Tiger ------------------------------------------ */
function tigerTurn(){
  H.db();
  let g = H.state({name: "Fai", res: 0, ap: 1, hand: [], gear: []}, {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3});
  g.builds = [{}, {}];
  g = H.runOps(g, [["mkBanish", "crouching tiger"]], "Pouncing Paws");
  return atLayer(g);
}

test("a Crouching Tiger playable from banishment is played, not passed on", {skip}, () => {
  const g = tigerTurn(), tiger = g.sides[0].banish[0];
  const play = {t: "play", uid: tiger.uid, from: "banish"};
  assert.equal(J.legal(g, play, 0), null, "control: the judge lets the Tiger be played this turn");
  for(const search of [false, true]){
    const x = SP.explain(g, 0, {search});
    assert.equal(x.action && x.action.t, "play", (search ? "Sharp" : "Steady") + ": " + JSON.stringify(x.action));
    assert.equal(x.action.uid, tiger.uid);
    assert.equal(x.action.from, "banish");
    assert.notEqual(x.key, "endTurn", "the call no longer says nothing is left");
  }
  const n = settle(J.reduce(g, SP.act(g, 0), 0).state);
  assert.ok(!(n.sides[0].banish || []).some(c => c.uid === tiger.uid), "the Tiger left the banished zone");
  assert.equal(n.sides[0].ap, 1, "and it went again");
  /* sabotage: a Tiger the judge refuses (no longer playable this turn) is not offered */
  const stale = {...g, sides: [{...g.sides[0], banish: [{...tiger, _playTurn: g.turn - 2}]}, g.sides[1]]};
  assert.notEqual(J.legal(stale, play, 0), null, "control: a Tiger from an earlier turn is refused");
  for(const search of [false, true]) assert.notEqual((SP.act(stale, 0, {search}) || {}).from, "banish", "a refused banished card is not proposed");
});

/* ---- 2. Blossom pays for the Dawnblade swing -------------------------- */
function bladeTurn(gear){
  const g = H.state({name: "Dorinthea", gear, hand: [], arsenal: null, res: 0, ap: 1},
    {hp: 4, hand: []}, {actor: 0, turnPlayer: 0, turn: 5});
  return atLayer(g);
}
const SWING = {t: "activate", uid: 42}, BLOSSOM = {t: "activate", uid: 41};

test("Blossom of Spring is spent when its resource pays for a weapon swing, under its own reason", {skip}, () => {
  let g = bladeTurn([piece("Blossom of Spring", 41), piece("Dawnblade", 42)]);
  assert.notEqual(J.legal(g, SWING, 0), null, "control: the Dawnblade costs {r} the seat cannot raise yet");
  assert.equal(J.legal(g, BLOSSOM, 0), null, "control: Blossom is legal");
  const x = SP.explain(g, 0, {search: false});
  assert.deepEqual(x.action, BLOSSOM, "spends the piece: " + JSON.stringify(x.action));
  assert.equal(x.key, "resUnlockWeapon");
  assert.match(x.why, /weapon/);
  g = settle(J.reduce(g, x.action, 0).state);
  assert.equal(g.sides[0].res, 1, "Blossom paid its resource");
  assert.equal(g.sides[0].ap, 1, "and kept the action point");
  assert.deepEqual(SP.act(g, 0, {search: false}), SWING, "then the Dawnblade swings");
});

test("H11 stays: with no weapon to pay for, Blossom is held", {skip}, () => {
  const g = bladeTurn([piece("Blossom of Spring", 41)]);
  assert.equal(J.legal(g, BLOSSOM, 0), null, "control: Blossom is legal");
  assert.notDeepEqual(SP.act(g, 0, {search: false}), BLOSSOM, "nothing waits on the resource");
});

/* ---- 3. an overrule holds on more than one deal ----------------------- */
/* Azalea's opening hand with one of its arrows set in the arsenal. On the
   search's first deal the flip finds a better arrow; on four it does not.
   v6.78: the fixture moved az6 -> az10. On az6 the four-deal "keep" was the
   300-step budget running OUT (LA.stats.over; A0 stood by default), not the
   verify rejecting: with the own-turn search at 600 steps the flip held on 4,
   6 and 8 deals there. az10's rejection is the verify's own (`unverified`,
   with `over` 0) — asserted below, so a budget bail-out cannot pass again. */
function azalea(){
  /* "az15" (v7.76): numbering uids after the private shuffle re-dealt "az10"; az15 deals the same shape (scanned az11-az18) */
  const g0 = match("azalea", "viserai", "az15", 0), sd = g0.sides[0];
  const arr = sd.hand.find(c => /Arrow/.test(c.tt || ""));
  return {...g0, sides: [{...sd, arsenal: arr, hand: sd.hand.filter(c => c !== arr)}, g0.sides[1]]};
}
const withLA = (o, f) => { const keep = {...SP.LA}; Object.assign(SP.LA, o); try { return f(); } finally { Object.assign(SP.LA, keep); } };

test("Sharp does not bin a known arrow for a flip that won on one deal", {skip}, () => {
  const g = azalea(), HPOW = {t: "activate", from: "hero", uid: "hpow"};
  assert.equal(J.legal(g, HPOW, 0), null, "control: the ability is legal");
  assert.notEqual(SP.act(g, 0, {search: false}).uid, "hpow", "control: the rules do not flip");
  /* sabotage: one deal (the old search) takes the flip. Scored without the board term
     (`bW: 0`, ship/sharp-board): with it, even one deal keeps the arrow on this fixture, so
     the board term would hide the very overrule the verify exists to catch. */
  assert.deepEqual(withLA({verify: 1, bW: 0}, () => SP.act(g, 0, {search: true})), HPOW, "one deal overrules into the flip");
  const fresh = () => ({decisions: 0, searched: 0, overruled: 0, steps: 0, ms: 0, maxSteps: 0, over: 0, hist: {}});
  let st = null;
  const a = withLA({verify: 4, stats: fresh()}, () => { const x = SP.act(g, 0, {search: true}); st = SP.LA.stats; return x; });
  assert.notEqual(a.uid, "hpow", "four deals keep the arrow: " + JSON.stringify(a));
  assert.equal(st.over, 0, "the search finished inside its budget — not a bail-out");
  assert.ok(st.unverified >= 1, "the verify is what turned the flip down");
  /* under the old scoring the rule policy's move stands; with the board term (ship/sharp-board)
     the search keeps the arrow by FIRING it from the arsenal — still not the flip */
  assert.deepEqual(withLA({verify: 4, bW: 0}, () => SP.act(g, 0, {search: true})), SP.act(g, 0, {search: false}), "and, scored the old way, the rule policy's move stands");
  assert.ok(a.uid === g.sides[0].arsenal.uid || JSON.stringify(a) === JSON.stringify(SP.act(g, 0, {search: false})), "with the board term: the known arrow, or the rules' move");
});

test("the verified call reads nothing hidden: scrambled hidden cards give the same call", {skip}, () => {
  const RNG = require("../engine/rng.js");
  const g = azalea(), o = g.sides[1], me = g.sides[0];
  const hand = o.hand.slice(), deck = o.deck.slice(), j = deck.findIndex(c => c.name !== hand[0].name);
  [hand[0], deck[j]] = [deck[j], hand[0]];
  const h = {...g, rng: RNG.make("scrambled"), sides: [{...me, deck: me.deck.slice().reverse()}, {...o, hand, deck: deck.reverse()}]};
  assert.notDeepEqual(h.sides[0].deck.map(c => c.uid), g.sides[0].deck.map(c => c.uid), "the scramble moved this seat's deck");
  for(const verify of [1, 4]){
    const a = withLA({verify}, () => SP.explain(g, 0, {search: true})), b = withLA({verify}, () => SP.explain(h, 0, {search: true}));
    assert.deepEqual(b.action, a.action, "verify " + verify + ": the same action");
    assert.equal(b.key, a.key, "verify " + verify + ": the same reason");
  }
});

test("the laKeep reason claims cards kept, not damage dealt", () => {
  assert.doesNotMatch(SP.CALL_WHY.laKeep, /hits|damage|hard/);
  assert.match(SP.CALL_WHY.laKeep, /cards in hand/);
});

/* ---- the reason lines (QA-B FEED-1, QA-A H-3's reason) ----------------- */
test("ending the turn with a play still legal says it is held, not that nothing is left", {skip}, () => {
  const held = bladeTurn([piece("Blossom of Spring", 41)]);
  const x = SP.explain(held, 0, {search: false});
  assert.equal(x.action && x.action.t, "endTurn", "control: the rules end the turn");
  assert.equal(x.key, "endTurnKeep", "Blossom is still legal, so the call says it is held");
  /* sabotage: with nothing legal the old line stands */
  const bare = bladeTurn([]);
  assert.equal(SP.explain(bare, 0, {search: false}).key, "endTurn");
});

test("declining a destroy-this price names the piece, not cards", {skip}, () => {
  const PRM = require("../engine/prompts.js");
  const base = bladeTurn([piece("Refraction Bolters", 43)]);
  const ask = (destroyUid, cost) => ({...base, prompt: PRM.buildPrompt(base, {tag: "pay", side: 0, cost, destroyUid,
    title: "Destroy Refraction Bolters?", card: base.sides[0].gear[0]})});
  const decline = g => { const x = SP.explain(g, 0, {search: false}); return x.key === "payYes" ? null : x; };
  /* the piece's price is free; the other is {r} the seat (no hand, nothing floating) cannot raise */
  const piece1 = decline(ask(43, 0)), cards = decline(ask(null, 1));
  assert.ok(piece1 && cards, "control: the policy declines both");
  assert.equal(piece1.key, "payNoPiece");
  assert.equal(cards.key, "payNo", "sabotage: a price with no piece keeps the cards line");
});
