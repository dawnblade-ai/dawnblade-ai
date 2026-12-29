/* ============================================================
   TWO RULES THE TRAINER HAD AND THE TABLE NEVER ASKED (v4.91)

   v4.90's lesson, applied as a census: every refusal in the trainer's
   `tryPlay` was read against `judge.legal`, and two had no twin there.

   1. AN ARROW IS PLAYED FROM THE ARSENAL.
      RULING (user, 2026-07-25): "all cards that are 'arrow attack's can
      ONLY be played from arsenal". The trainer refused an arrow from hand
      with its own one-line test; the table asked nothing, so all eleven of
      Azalea's arrows played straight out of her hand, and the self-play
      ladder has played them that way since the table existed.

   2. AN ADDITIONAL DISCARD COST MUST BE PAYABLE.
      > "As an additional cost to play this, discard a random card."
      >                                           — SAVAGE FEAST ×3, Kayo's
      With nothing else in hand the table swung it for its full power and
      `execute` logged the cost away. And the trainer's own test forgot the
      PITCH: one other card and nothing floating, and that card pays the
      resource cost, leaving the discard nothing to take.

   `parser.playZoneWhy` and `parser.addCostWhy` are the readers, and both
   boards ask them.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const P = require("../engine/parser");
const J = require("../engine/judge");
const INV = require("../engine/invariants");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached DB — run: node tools/audit.js";

/* seat 0 in its action phase; `card` in the zone named, `side` laid over */
function holding(card, zone, side){
  const c = {...card, uid: "UT"};
  const own = zone === "arsenal" ? {arsenal: c, hand: []} : {hand: [c]};
  return Object.assign(H.state(Object.assign({res: 9, ap: 1}, own, side || {}),
                               {hp: 20, hand: []}, {turn: 5, actor: 0}),
    {phase: "action", step: "layer", priority: 0, passed: [], firstPlayer: 0, round: 1, over: null});
}
const why = (g, from) => J.legal(g, {t: "play", uid: "UT", from}, 0);
const vanilla = (uid, pitch) => ({name: "Fuel " + uid, uid, pitch, power: 3, def: 2, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});

/* ---- 1. THE ARROW ---------------------------------------------------- */

test("an arrow is REFUSED from the hand at the table, and says why", {skip}, () => {
  H.db();
  const shot = H.card("Swift Shot", 1) || H.card("Swift Shot", 2) || H.card("Swift Shot", 3);
  assert.ok(P.isArrowCard(shot), "fixture: Swift Shot is not an Arrow any more");
  assert.match(String(why(holding(shot, "hand"), "hand")), /an arrow is played only from the arsenal/,
    "the table played an arrow out of the hand — the ruling has no reader here");
});

test("…and the SAME arrow is legal from the arsenal (both halves, v3.45)", {skip}, () => {
  /* a refusal that refuses every arrow from every zone passes the drill
     above perfectly; only this half tells the rule from a ban */
  H.db();
  const shot = H.card("Swift Shot", 1) || H.card("Swift Shot", 2) || H.card("Swift Shot", 3);
  assert.equal(why(holding(shot, "arsenal"), "arsenal"), null);
  const out = J.reduce(holding(shot, "arsenal"), {t: "play", uid: "UT", from: "arsenal"}, 0);
  assert.ok(!out.error, "the arsenal play was refused: " + out.error);
  assert.deepEqual(INV.errors(out.state), []);
});

test("a non-arrow attack is untouched — the rule is the SUBTYPE, not 'attack'", {skip}, () => {
  H.db();
  const blow = H.card("Wounding Blow", 1);
  assert.equal(why(holding(blow, "hand"), "hand"), null, "an ordinary attack from hand was refused");
});

test("the subtype is read off the STRUCTURED array, never `tt` (v2.44)", () => {
  /* SYNTHETIC (v3.73): no pool record disagrees with itself here, so only a
     fixture can tell which field is read */
  const strayWord = {name: "Stray", tt: "Ranger Action - Arrow Attack", ty: ["Ranger", "Action", "Attack"]};
  const realArrow = {name: "Real", tt: "Ranger Action - Attack", ty: ["Ranger", "Action", "Arrow", "Attack"]};
  assert.equal(P.isArrowCard(strayWord), false, "a stray word in the printed line made it an arrow");
  assert.equal(P.isArrowCard(realArrow), true);
  /* and a NAME containing the word is not a subtype */
  assert.equal(P.isArrowCard({name: "Arrowhead", tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"]}), false);
  /* the fallback for a record with no array reads the FRONT face, word-bounded */
  assert.equal(P.isArrowCard({name: "Old", tt: "Ranger Action - Arrow Attack"}), true);
  assert.equal(P.isArrowCard({name: "Old2", tt: "Ranger Action - Arrowhead Attack"}), false);
  /* AND THE RULE SITE ASKS IT. Asserted on the helper alone, `playZoneWhy`
     could call a `tt` reader and nothing here would see it — every pool
     record agrees across all three predicates (a second review of v4.91,
     measured over 797). So the same two fixtures go through the zone rule
     and through the TABLE, which is where a misread lands. */
  assert.equal(P.playZoneWhy(strayWord, "hand", {}), null, "the zone rule read the printed line, not the array");
  assert.match(String(P.playZoneWhy(realArrow, "hand", {})), /an arrow is played only from the arsenal/);
  const atk = o => Object.assign({uid: "UT", pitch: 1, power: 4, def: 2, cost: 0, tx: "", kw: []}, o);
  P.fxReset();
  assert.equal(why(holding(atk({name: "Stray Swing", tt: strayWord.tt, ty: strayWord.ty}), "hand"), "hand"), null,
    "the table refused a non-arrow whose printed line carries a stray 'Arrow'");
  assert.match(String(why(holding(atk({name: "Real Swing", tt: realArrow.tt, ty: realArrow.ty}), "hand"), "hand")),
    /an arrow is played only from the arsenal/, "the table played an array-typed arrow from hand");
  P.fxReset();
});

test("the table NAMES the zone the way the trainer does — one word, both boards", () => {
  /* "cannot be played from your grave" was the table's spelling and the
     trainer spelled "graveyard" by hand: two spellings of one refusal across
     two boards, which `prompts.promptZoneWord` exists to stop (v4.59). Found
     by a second review of v4.91. */
  const c = {...vanilla("ZW", 1), uid: "UT", name: "Zone Word Swing"};
  P.fxReset();
  const inGrave = holding(c, "hand", {hand: [], grave: [c]});
  assert.match(String(why(inGrave, "grave")), /from your graveyard —/, "the table spells the graveyard as its state key");
  const inBan = holding(c, "hand", {hand: [], banish: [c]});
  assert.match(String(why(inBan, "banish")), /from your banished zone —/, "the table spells the banished zone as its state key");
  P.fxReset();
});

test("`playableFromZone` is `!playZoneWhy` — one body, two spellings", () => {
  const arrow = {name: "A", tt: "Ranger Action - Arrow Attack", ty: ["Ranger", "Action", "Arrow", "Attack"]};
  for(const z of ["hand", "arsenal", "grave", "banish", "weapon"])
    assert.equal(P.playableFromZone(arrow, z, {}), !P.playZoneWhy(arrow, z, {}), z);
  assert.equal(P.playableFromZone(arrow, "arsenal", {}), true);
  assert.equal(P.playableFromZone(arrow, "hand", {}), false);
  assert.equal(P.playableFromZone(null, "hand", {}), false, "no card is never playable");
});

test("THE POLICY inherits the rule: an arrow in hand is never proposed from there", {skip}, () => {
  /* `sparring.act` filters every proposal through `legal`, so it cannot
     propose a refusal (its own contract) — and it must still find the
     arsenal play when there is one. */
  H.db();
  const S = require("../engine/sparring");
  const shot = {...(H.card("Swift Shot", 1) || H.card("Swift Shot", 2)), uid: "AH"};
  const g = holding(shot, "hand");
  const a = S.act(g, 0);
  assert.ok(!(a && a.t === "play" && a.uid === "AH" && a.from === "hand"), "the policy proposed an arrow from hand");
  const g2 = holding(shot, "arsenal");
  const a2 = S.act(g2, 0);
  assert.ok(a2 && a2.t === "play" && a2.from === "arsenal", "the policy no longer plays an arrow from the arsenal: "
    + JSON.stringify(a2));
});

/* ---- 2. THE ADDITIONAL DISCARD --------------------------------------- */

test("Savage Feast with nothing else in hand is REFUSED at the table", {skip}, () => {
  H.db();
  const sf = H.card("Savage Feast", 1);
  assert.equal(P.fxParse(sf).addCost.discard, 1, "fixture: Savage Feast's additional cost moved");
  assert.match(String(why(holding(sf, "hand"), "hand")), /additional cost discards 1 at random/,
    "the table swings Savage Feast for nothing again");
});

test("…and the PITCH counts: one other card and nothing floating is still refused", {skip}, () => {
  /* the half the trainer's own copy missed — that card pays the resource
     cost, so there is nothing left for the discard */
  H.db();
  const sf = H.card("Savage Feast", 1);
  const g = holding(sf, "hand", {res: 0, hand: [{...sf, uid: "UT"}, vanilla("F1", 3)]});
  assert.match(String(why(g, "hand")), /after paying for it you would hold no cards/);
  /* the near-miss: the same hand with the cost already floating */
  const g2 = holding(sf, "hand", {res: 1, hand: [{...sf, uid: "UT"}, vanilla("F1", 3)]});
  assert.equal(why(g2, "hand"), null, "a floating resource leaves the card for the discard");
  /* and two other cards: one pitches, one is discarded */
  const g3 = holding(sf, "hand", {res: 0, hand: [{...sf, uid: "UT"}, vanilla("F1", 3), vanilla("F2", 1)]});
  assert.equal(why(g3, "hand"), null);
});

test("the FEWEST-card payment decides it: pitch high, keep low (the order is load-bearing)", () => {
  /* At a cost of 1 every pool fixture is silent on the order — both sorts
     spend one card. A cost of 2 (Savage Feast under one Frostbite: Kayo v
     Iyslander reaches it) with a 1 and a 3 in hand is the shape that tells
     them apart: pitch the 3, discard the 1. Spending lowest-first takes both
     and refuses a legal play. Found by a second review of v4.91. */
  const sf = {name: "Synthetic Feast Two", uid: "S2", pitch: 1, cost: 2, power: 6, def: 3,
              tt: "Brute Action - Attack", ty: ["Brute", "Action", "Attack"], kw: [],
              tx: "As an additional cost to play this, discard a random card."};
  P.fxReset();
  const hand = [sf, vanilla("P1", 1), vanilla("P3", 3)];
  assert.equal(P.addCostWhy({res: 0, hand}, sf, 2), null, "pitching the 3 leaves the 1 for the discard");
  /* the near-miss: two 1s cannot pay 2 and keep one */
  assert.match(String(P.addCostWhy({res: 0, hand: [sf, vanilla("Q1", 1), vanilla("Q2", 1)]}, sf, 2)), /no cards/);
  P.fxReset();
});

test("…and at the TABLE, under a real Frostbite", {skip}, () => {
  H.db();
  const sf = {...H.card("Savage Feast", 1), uid: "UT"};
  const fb = {...H.tok("Frostbite"), uid: "fb1"};
  const g = holding(sf, "hand", {res: 0, hand: [sf, vanilla("P1", 1), vanilla("P3", 3)],
                                 board: [{card: fb, kind: "token", spent: false, uid: "fb1"}]});
  assert.equal(P.effCost(sf, g.sides[0], P.costCtx(g, 0)), 2, "fixture: the Frostbite no longer taxes Savage Feast");
  assert.equal(why(g, "hand"), null, "a payable Savage Feast was refused — the payment was costed lowest-first");
});

test("the payment cannot spend the card the discard needs", {skip}, () => {
  H.db();
  const sf = H.card("Savage Feast", 1);
  const g = holding(sf, "hand", {res: 0, hand: [{...sf, uid: "UT"}, vanilla("F1", 1), vanilla("F2", 1)]});
  let n = J.reduce(g, {t: "play", uid: "UT", from: "hand"}, 0).state;
  assert.equal(J.pendingOf(n) && J.pendingOf(n).kind, "pay", "fixture: no payment opened");
  n = J.reduce(n, {t: "paySel", uid: "F1"}, 0).state;
  n = J.reduce(n, {t: "paySel", uid: "F2"}, 0).state;
  assert.match(String(J.legal(n, {t: "payConfirm"}, 0)), /leaves no cards for Savage Feast's additional discard/,
    "a pitch that took both cards was accepted — the discard had nothing left");
  /* one pitched, one kept: confirmed, and the kept card is the one discarded */
  n = J.reduce(n, {t: "paySel", uid: "F2"}, 0).state;    /* toggles F2 back out */
  assert.equal(J.legal(n, {t: "payConfirm"}, 0), null);
  n = H.drain(J.reduce(n, {t: "payConfirm"}, 0).state);
  assert.ok(n.sides[0].grave.some(c => c.uid === "F2"), "the discard did not take the card the payment left");
  assert.deepEqual(INV.errors(n), []);
});

test("the played card is never its own discard, wherever it is played from", () => {
  /* the card is excluded BY UID: from the hand that removes it, from the
     arsenal it was never there — so the reader takes no zone at all */
  const sf = {name: "Synthetic Feast", uid: "S", pitch: 1, cost: 0, power: 6, def: 3,
              tt: "Brute Action - Attack", ty: ["Brute", "Action", "Attack"], kw: [],
              tx: "As an additional cost to play this, discard a random card."};
  P.fxReset();
  const sd = {res: 0, hand: [sf]};
  assert.match(String(P.addCostWhy(sd, sf, 0)), /no cards/, "from hand, the card is not its own discard");
  assert.equal(P.addCostWhy({res: 0, hand: [vanilla("X", 1)]}, sf, 0), null,
    "from the arsenal, the one card in hand pays the discard");
  P.fxReset();
});

/* ---- 4. THE HELD PLAY PAYS ITS DISCARD WHEN IT IS PLAYED -------------
   FOUND BY AN ADVERSARIAL REVIEW of this version, after every drill above
   and the ladder were green (two of four reviewers, independently). The
   table HOLDS a play on the stack (v4.66) and `execute` took the discard
   only as it resolved — so Kayo could answer his own Savage Feast with
   Agile Windup ("Instant - Discard this: …"), empty his hand, and let it
   resolve with nothing left to take. Costs are paid when a card is played,
   so `judge.holdPlay` pays it there now. */

function feast(hand, deck){
  return Object.assign(H.state({res: 0, ap: 1, hand, deck: deck || []}, {hp: 20, hand: []}, {turn: 5, actor: 0}),
    {phase: "action", step: "layer", priority: 0, passed: [], firstPlayer: 0, round: 1, over: null});
}
const playPaid = (g, pitchUid) => {
  let n = J.reduce(g, {t: "play", uid: "SF", from: "hand"}, 0).state;
  n = J.reduce(n, {t: "paySel", uid: pitchUid}, 0).state;
  return J.reduce(n, {t: "payConfirm"}, 0).state;
};

test("the discard is taken AT PLAY: an instant in hand cannot dodge it", {skip}, () => {
  H.db();
  const sf = {...H.card("Savage Feast", 1), uid: "SF"};
  const aw = {...H.card("Agile Windup", 3), uid: "AW"};
  assert.ok(/discard this/i.test(aw.tx || ""), "fixture: Agile Windup no longer discards itself as a cost");
  /* two spare cards: one is the random discard, taken BEFORE the window */
  const n = playPaid(feast([sf, aw, vanilla("F1", 1), vanilla("F2", 3)]), "F1");
  assert.equal((n.stack || []).length, 1, "fixture: the play did not wait on the stack");
  assert.equal(n.sides[0].grave.length, 1, "the additional discard was not paid when the card was played");
  assert.equal(n.sides[0].hand.length, 1, "exactly one spare card is left to answer with");
  assert.deepEqual(INV.errors(n), []);
  /* AND IT IS TAKEN ONCE: resolution reads the held discard, never pays again */
  const r = H.drain(n);
  assert.equal(r.sides[0].hand.length, 1, "the discard was paid a second time at resolution");
  assert.equal(r.sides[0].grave.length, 1);
  /* one spare card: it IS the cost, so there is nothing left to answer with */
  const m = playPaid(feast([sf, aw, vanilla("F1", 1)]), "F1");
  assert.ok(m.sides[0].grave.some(c => c.uid === "AW"), "the only spare card was not taken as the cost");
  assert.ok(!m.sides[0].hand.some(c => c.uid === "AW"), "Agile Windup survived to answer its own cost");
});

test("…and the rider still reads the card the HOLD discarded", {skip}, () => {
  /* "if a card with 6 or more {p} was discarded as an additional cost to
     play it, draw a card" — the discard is paid at the HOLD, a resolution
     before the one that fires the rider, so the cards the cost took have to
     ride to it on the layer (`_addDiscPaid`) or the rider reads nothing.
     They are read at the cost site, NOT re-credited to `_discWay` (the
     premise drill below says why); this comment said otherwise until a
     second review of v4.91 (v4.09). */
  H.db();
  const sf = {...H.card("Savage Feast", 1), uid: "SF"};
  const big = vanilla("BIG", 1); big.power = 7; big.name = "Seven Swing";
  const top = vanilla("TOP", 2);
  let n = playPaid(feast([sf, big, vanilla("F1", 1)], [top]), "F1");
  n = H.drain(n);
  assert.ok(n.sides[0].grave.some(c => c.uid === "BIG"), "fixture: the 7-power card was not the discard");
  assert.ok(n.sides[0].hand.some(c => c.uid === "TOP"),
    "the 6+-power discard paid at the hold did not reach the rider — no card drawn");
});

test("a payment that is covered and still cannot be made says WHY: a Chi cost asks for a Chi (CR 1.14.2)", {skip}, () => {
  /* a covered payment over a dead button reads as a broken screen (v2.83). Of every payment the pool can open, two are refused with the number met: more
     than the cost needs (test/ui-table.test.js holds "Take one back") and a Chi cost paid with other cards (Enigma's ability). play.html drew the second as
     "Paid 3/3" over "Pitch 1 more" until v9.65; this drill read the classic board alone and stayed green. SABOTAGE: `chiOnly` in ui/model.js made false -> red. */
  H.db();
  const T = require("../ui/table.js"), MD = require("../ui/model.js"), V = require("../engine/view.js"), G = require("../engine/game.js"), E = {DAWN_POOL: require("../data/pool.js"), ...require("./helpers/extract").loadData()};
  for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view"})) E[k] = require("../engine/" + f + ".js");
  const st0 = require("../ui/session.js").deal({hero: "enigma", foe: "bravo", seed: "3", first: 0}, E).state, me = st0.sides[0];
  const chi = {...H.card("Inner Chi", 3), uid: "CHI"}, blue = me.hand.concat(me.deck).filter(c => c.pitch === 3 && !/Chi/.test(c.name)).slice(0, 2);
  assert.equal(blue.length, 2, "fixture: two blue cards that are not Chi");
  const M = g => T.model(V.view(g, 0), {seat: 0, holder: J.waitingOn(g), legal: a => J.legal(g, a, 0), ui: {}, excess: u => MD.excessNow(g, 0, u), chi: () => J.chiNeed(g, 0), defending: false, game: G,
    paySum: J.paySum, art: [null, null], name: i => i ? "Foe" : "You", hitOf: () => null, wallOf: () => 0, tip: true});
  const go = (g, a) => { const r = J.reduce(g, a, 0); assert.ok(!r.error, JSON.stringify(a) + ": " + r.error); return r.state; };
  const see = g => { const m = M(g); return {label: m.primary.label, off: !!m.primary.disabled, paid: m.hit.have, of: m.hit.need, dim: m.hand.filter(h => h.state === "dim").map(h => h.card.uid).sort(), tip: !!m.hit.tip}; };
  const open = go({...st0, sides: [{...me, hand: [chi, ...blue]}, st0.sides[1]]}, {t: "activate", from: "hero", uid: "hpow"});
  const others = blue.map(c => c.uid).sort();
  assert.deepEqual(see(open), {label: "Pitch a Chi", off: true, paid: 0, of: 3, dim: others, tip: false}, "only the Chi is lit");
  const wrong = go(open, {t: "paySel", uid: blue[0].uid});
  assert.match(String(J.legal(wrong, {t: "payConfirm"}, 0)), /Chi/, "fixture: the judge refuses a blue card for a Chi cost");
  assert.deepEqual([see(wrong).label, see(wrong).off, see(wrong).paid], ["Pitch a Chi", true, 0], "a blue card counts for nothing here, and the button says what does");
  const right = go(open, {t: "paySel", uid: "CHI"});
  assert.equal(J.legal(right, {t: "payConfirm"}, 0), null); assert.deepEqual([see(right).off, see(right).paid], [false, 3]);
  /* and an ordinary cost says nothing of Chi */
  const held = c => ({...st0, sides: [{...me, hand: [c, chi, ...blue.filter(b => b !== c)]}, st0.sides[1]]}), plain = me.hand.concat(me.deck).find(c => c.cost > 0 && !J.legal(held(c), {t: "play", uid: c.uid, from: "hand"}, 0));
  assert.ok(plain, "fixture: a card with an ordinary cost");
  const o = see(go(held(plain), {t: "play", uid: plain.uid, from: "hand"})); assert.match(o.label, /^Pitch \d+ more$/); assert.deepEqual(o.dim, []);
});

test("the advisor coaches NEITHER refused play — driven, not scanned", {skip}, () => {
  /* advisor.js loads in Node, so the guard is asked of `advise` itself: a
     scan for the two calls passed with `if(0)` in front of each (a second
     review of v4.91). Both fixtures are the only card in hand, so a coached
     line naming either is the guard gone. */
  H.db();
  const A = require("../engine/advisor");
  const shot = {...(H.card("Swift Shot", 1) || H.card("Swift Shot", 2)), uid: "AH"};
  const g1 = holding(shot, "hand", {res: 9});
  assert.ok(!/Swift Shot/.test(A.advise(g1, {runeDmg: 1, window: "act"}).line),
    "the advisor coaches an arrow out of the hand");
  const sf = {...H.card("Savage Feast", 1), uid: "UT"};
  const g2 = holding(sf, "hand", {res: 9});
  assert.ok(!/Savage Feast/.test(A.advise(g2, {runeDmg: 1, window: "act"}).line),
    "the advisor coaches Savage Feast with nothing to discard");
  /* the controls: the arrow from the arsenal is not the advisor's hand
     question, and a Savage Feast with a spare card IS coachable */
  const g3 = holding(sf, "hand", {res: 9, hand: [sf, vanilla("F1", 1)]});
  assert.match(A.advise(g3, {runeDmg: 1, window: "act"}).line, /Savage Feast/,
    "the control: a payable Savage Feast is no longer coached, so the drill cannot tell a guard from a gag");
});

test("the rider fires with ONE line — the feed no longer says 'not met' first (v3.60)", {skip}, () => {
  /* THE FEED IS THE OBSERVABLE WHEN THE STATE IS IDENTICAL: removing the
     condition loop's skip changes no zone, and the player is told the
     condition failed one line before the draw it grants. */
  H.db();
  const sf = {...H.card("Savage Feast", 1), uid: "SF"};
  const big = vanilla("BIG", 1); big.power = 7; big.name = "Seven Swing";
  const n = H.drain(playPaid(feast([sf, big, vanilla("F1", 1)], [vanilla("TOP", 2)]), "F1"));
  assert.ok(!(n.feed || []).some(m => /condition not met \(discard6way\)/.test(m)),
    "the feed says the rider's condition failed before the rider fires");
  assert.ok((n.feed || []).some(m => /a 6\+ power card was fed to the cost/.test(m)), "and it says why it fired");
});

test("PREMISE: Savage Feast is the pool's only additional discard, and its rider is the cost site's", {skip}, () => {
  /* why the held discard is NOT credited to `_discWay`: the one rider that
     reads it is asked at the cost site, off the cards the cost took. A card
     arriving with an additional discard AND a "this way" reader of it fails
     here, and that credit becomes observable and must be built. */
  H.db();
  const pool = require("../data/pool.js"), found = new Set();
  for(const r of pool){
    const c = {name: r.name, tx: r.functional_text || "", tt: r.type_text, ty: r.types, kw: r.card_keywords,
               pitch: r.pitch, cost: r.cost, power: r.power, def: r.defense};
    const fx = P.fxParse(c);
    if(!fx.addCost || !fx.addCost.discard) continue;
    found.add(r.name);
    for(const k of fx.conds || [])
      assert.ok(!/^way:/.test(k.cond), r.name + " reads its additional discard as a 'this way' condition");
  }
  assert.deepEqual([...found], ["Savage Feast"], "the additional-discard family moved");
});
