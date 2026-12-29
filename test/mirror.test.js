/* ============================================================
   mirror.test.js — the SOLO MIRROR (v2.63) held to its own claims.

   With a hero in seat 1 the opponent plays real cards, and every
   rule that used to be asked of one seat is now asked of two. A
   three-tester round on v2.64 found five ways that had gone wrong,
   and what they had in common is that NO EXISTING DRILL COULD SEE
   ANY OF THEM:

     - the coverage audit counts clauses consumed, not who consumed
       them;
     - `npm run fairness` is deliberately one-sided;
     - `invariants.js` audits STATE, and the worst of the five was a
       control-flow dead end, which is not an illegal state at all
       (`__dawnJudge` stayed empty for the whole soft-locked game).

   So the drills here pin the seat and the gate, never the log line.
   Two kinds, and the split is forced rather than chosen: what lives
   in `engine/` is driven for real, and what is still a closure
   inside `Battle` is pinned by reading the source — the same
   compromise test/actor.test.js and test/sides.test.js already make.
   Each one below was proven to bite by reintroducing the bug it
   describes and watching it go red.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const E = require("../engine/effects.js");
const RNG = require("../engine/rng.js");

/* ---- the engine half: driven for real ------------------------------- */

function stubCtx(over){
  const base = {
    L: (s, msg) => ({...s, log: [msg, ...(s.log || [])], feed: [...(s.feed || []), msg]}),
    act: s => s.sides[s.actor || 0],
    actMut: n => { n.sides = n.sides.slice(); const i = n.actor || 0; n.sides[i] = {...n.sides[i]}; return n.sides[i]; },
    actorOf: s => s.actor || 0,
    bAct: () => ({runeDmg: 1, atkPowOffChain: 0, mightOnFirst6Discard: false}),
    bFoe: () => ({runeDmg: 1, atkPowOffChain: 0, mightOnFirst6Discard: false}),
    built: {runeDmg: 1},
    db: {},
    foe: s => s.sides[1 - (s.actor || 0)],
    foeMut: n => { n.sides = n.sides.slice(); const i = 1 - (n.actor || 0); n.sides[i] = {...n.sides[i]}; return n.sides[i]; },
    gy: (turn, ...cards) => cards.map(c => ({...c, _gy: turn})),
    gyDisc: (turn, ...cards) => cards.map(c => ({...c, _gy: turn, _disc: true})),
    had6ThisTurn: () => false,
    mkRune: s => s,
    openPrompt: s => s,
    tokSeq: (() => { let i = 0; return () => ++i; })(),
    typeAbbr: () => "action",
    winCheck: s => s
  };
  return Object.assign(base, over || {});
}

/* `fxParse` memoizes on `name|pitch`, so every card a drill invents needs
   a UNIQUE name or two drills silently share one answer. */
let seq = 0;
const card = over => Object.assign({
  name: "Drill Card " + (++seq), uid: 100 + seq, pitch: 1, cost: 0, power: 4,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: ""
}, over || {});

function twoSeats(){
  const side = who => ({name: who, hp: 20, res: 0, ap: 1, amp: 0, ward: 0, awd: 0,
    buffNext: 0, int: 4, hand: [], deck: [], grave: [], banish: [], pitch: [],
    board: [], soul: [], counters: {}, hist: {}, gear: []});
  return {sides: [side("you"), side("them")], actor: 0, turn: 3,
    log: [], feed: [], rng: RNG.make("mirror-drill")};
}

test("payAddCost is EXPORTED — the mirror's only honest way to pay it", () => {
  const fx = E.makeEffects(stubCtx());
  assert.strictEqual(typeof fx.payAddCost, "function",
    "foePlay reaches this through _EFX; unexported, the trainer would need a second copy");
});

for(const seat of [0, 1]){
  test(`payAddCost discards from the ACTING seat — actor ${seat}`, () => {
    const efx = E.makeEffects(stubCtx());
    const g = twoSeats();
    g.actor = seat;
    const mine = [card({name: "Fodder A" + seat}), card({name: "Fodder B" + seat})];
    const theirs = [card({name: "Bystander " + seat})];
    g.sides[seat].hand = mine;
    g.sides[1 - seat].hand = theirs;

    const played = card({name: "Feast " + seat, tx: "As an additional cost to play this discard a random card."});
    const out = efx.payAddCost(g, played, {addCost: {discard: 1, random: true}});

    assert.strictEqual(out.discarded.length, 1, "exactly the printed number is paid");
    assert.strictEqual(out.game.sides[seat].hand.length, 1, "the ACTING seat pays out of its own hand");
    assert.strictEqual(out.game.sides[seat].grave.length, 1, "and it lands in the acting seat's graveyard");
    /* The half that makes it a real cost rather than a reshuffle: the other
       seat is untouched. Without the actor borrow in foePlay this is where
       seat 0 was quietly paying seat 1's bills. */
    assert.strictEqual(out.game.sides[1 - seat].hand.length, 1, "the other seat's hand is untouched");
    assert.strictEqual(out.game.sides[1 - seat].grave.length, 0, "and its graveyard is untouched");
  });
}

test("payAddCost stamps _disc — an additional-cost discard is a DISCARD", () => {
  const efx = E.makeEffects(stubCtx());
  const g = twoSeats();
  g.actor = 1;
  g.sides[1].hand = [card({name: "Stamped Fodder"})];
  const out = efx.payAddCost(g, card({name: "Feast Stamped"}), {addCost: {discard: 1, random: true}});
  const gone = out.game.sides[1].grave[0];
  /* `gyDisc`, not `gy`. Kayo's whole identity asks "have you discarded a
     card with 6 or more {p} this turn", and `had6ThisTurn` requires BOTH
     `_gy === turn` and `_disc` — an attack reaches the graveyard at
     declaration, so the stamp is what tells a cost from a corpse. */
  assert.strictEqual(gone._disc, true, "stamped as a discard");
  assert.strictEqual(gone._gy, g.turn, "and turn-stamped, or the 6+ family cannot see it");
  assert.ok((out.game._discWay || []).length === 1, "_discWay carries it for the discard6way riders");
});

test("payAddCost stores the rng back — a stalled stream repeats the last draw", () => {
  const efx = E.makeEffects(stubCtx());
  const g = twoSeats();
  g.sides[0].hand = [card({name: "Rng Fodder A"}), card({name: "Rng Fodder B"})];
  const before = g.rng.n;
  const out = efx.payAddCost(g, card({name: "Feast Rng"}), {addCost: {discard: 1, random: true}});
  assert.ok(out.game.rng.n > before,
    "a random discard must consume the seeded stream, or a replay diverges");
});

/* ---- the trainer half: pinned by reading the source ------------------
   These four live inside `Battle`'s React closures and cannot be
   required from Node. A source guard is weaker than driving the code,
   so each pins the GATE that was missing rather than an identifier
   that survives deleting it. */



test("promptConfirm pays out to the prompt's SIDE, not always to seat 0", () => {
  /* THE BODY MOVED to engine/effects.js in v2.77 (`applyAnswer`), so a
     guard aimed at index.html would now find only the setG wrapper — and
     a source guard aimed at the wrong file PASSES BY FINDING NOTHING.
     Repointed, with both anchors asserted found. */
  const EFFECTS = require("./helpers/extract.js").effects();
  const a0 = EFFECTS.indexOf("  const applyAnswer = (s, prompt, ao) => {");
  const b0 = EFFECTS.indexOf("  const fileAttack = (s2, card, from) => {");
  assert.ok(a0 > 0 && b0 > a0, "anchors moved — repoint this drill deliberately");
  const body = EFFECTS.slice(a0, b0);
  /* THE BUG: `spec.side` has meant "whose call is this" since v2.17, but
     this function charged `youMut` and ran the ops at the ambient actor.
     The opponent's Beaten Trackers modal was drained on the PLAYER's next
     execute, so the player collected the action point and the opponent
     kept the gear it was printed to destroy. */
  assert.ok(/p\.side/.test(body), "the prompt's side must be read");
  assert.ok(/actor:\s*pSide/.test(body), "and borrowed for the payout");
  assert.ok(!/const ps = youMut\(n\)/.test(body),
    "the payment must not be hardcoded to seat 0");
});


test("go again is a GAIN on the shared path, for whichever seat is acting", () => {
  /* THIS DRILL WAS SLICING `foePlay` (v2.83). That was the mirror's own
     copy of the arithmetic; burning it did not weaken the claim, because
     the claim belongs to `execute` — the ONE body both boards resolve a
     card through — where it is asked of `act(n)` rather than of `opp(n)`.
     Repointed rather than deleted: a rule with no drill is worse than a
     drill aimed at a retired copy. */
  const EFFECTS = require("./helpers/extract.js").effects();
  /* REPOINTED AGAIN AT v3.34: the charge now asks `splitCostsAP`, which
     falls through to `costsAP` for every ordinary card and reads the
     DECLARED half of a split one. */
  const a0 = EFFECTS.indexOf("    const apCost = P.splitCostsAP(card, _half, opts && opts.window) ? 1 : 0;");
  assert.ok(a0 > 0, "anchor moved — repoint this drill deliberately");
  const body = EFFECTS.slice(a0, a0 + 400);
  /* GO AGAIN IS A GAIN, NOT A REFUND — `ga ? keep : -1` cannot say +1, and
     spelling it out is what makes an instant cost nothing (CR 8.1.6). */
  assert.ok(/actMut\(n\)\.ap\s*=\s*act\(n\)\.ap\s*-\s*apCost\s*\+\s*\(ga\s*\?\s*1\s*:\s*0\)/.test(body),
    "the action point is spent and go again GAINS one back — for the ACTING seat");
  /* An action costs the point and an instant does not (CR 8.1.1 / 8.1.6).
     Folded back into a ternary this becomes unsayable, which is the bug
     v2.39 fixed: Achilles Accelerator netted to zero and did nothing. */
  assert.ok(/splitCostsAP\(card/.test(body),
    "and the cost itself is asked, never assumed to be 1");
});


/* ===================================================================
   INSTANT-SPEED ACTIVATION ON THEIR TURN (v2.71, step 2)

   Spellfire Cloak prints "Activate this ability only during an
   opponent's turn". `fx.activateIf.kind === "foeTurn"` has read that
   gate since v2.x — and the ONLY function that consults it, `tryPlay`,
   refuses outright while `mode === "block"`. So the gate named a window
   the engine could never be in when it was asked. It is Iyslander's only
   Chest piece: equipped in every game she plays, dead in every one.
   =================================================================== */

/* THE GATE IS A FUNCTION NOW, SO DRIVE IT.

   Written as a grep for `activateInstant(gr.powCard,"hero",i)` this drill
   went GREEN with the whole route disabled — replacing `if(instAb)` with
   `if(false)` leaves the call text sitting right there for the scan to
   find. A false PASS, which is worse than no drill, and exactly the trap
   HANDOFF.md's rule 4b names. `parser.instantAbilityReady` was extracted
   so the decision can be called instead of read. */
test("instantAbilityReady: the printed facts, and only those", () => {
  const P = require("../engine/parser.js");
  const sd = used => ({weaponUsed: used || {}});
  const piece = over => Object.assign({
    uid: 7, pow: true, destroyed: false,
    powCard: {uid: "gp7", _instant: true}
  }, over || {});

  assert.equal(P.instantAbilityReady(piece(), sd()), true, "a fresh instant ability is available");
  assert.equal(P.instantAbilityReady(piece({destroyed: true}), sd()), false,
    "a shattered piece has no ability left — Spellfire Cloak destroys itself to pay");
  assert.equal(P.instantAbilityReady(piece({powCard: {uid: "gp7", _instant: false}}), sd()), false,
    "an ACTION-speed ability is not legal in an instant window (CR 8.1.1 vs 8.1.6)");
  assert.equal(P.instantAbilityReady(piece({pow: false}), sd()), false, "no ability, no route");
  /* The flag is namespaced "gp"+uid so it cannot collide with the piece's
     own swing; reading the bare uid would let a spent ability fire twice. */
  assert.equal(P.instantAbilityReady(piece(), sd({gp7: true})), false, "already used this turn");
  assert.equal(P.instantAbilityReady(piece(), sd({7: true})), true,
    "the WEAPON's swing flag is a different limit and must not block the ability");
  assert.equal(P.instantAbilityReady(null, sd()), false, "and it tolerates an empty slot");
});


test("engine/effects.js states no PHASE — that is the whole of the split", () => {
  const fs = require("fs"), path = require("path");
  const raw = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  /* Comments are stripped first: this module's prose is ABOUT the phases it
     used to write, so a scan that reads them reports the bug it documents.
     Same discipline as sync.test.js's and html-balance.test.js's. */
  const code = raw.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");
  const writes = code.match(/mode\s*:\s*"|\.mode\s*=\s*"/g) || [];
  assert.deepEqual(writes, [],
    "a card effect must never say what phase the game is in — that is the caller's, " +
    "and it is the one thing that kept judge.js from ever calling these semantics");
  /* THE LIST SHRANK IN v2.77 and this is a deliberate edit to the ledger.
     Two reads went, and each was a place where a caller driving
     `phase`/`step` would have been refused by a vocabulary it does not
     speak:

       .mode!=="stack"   resolveStack's own guard, and a duplicate of the
                         test the trainer's wrapper already makes one line
                         above the call. The honest question is `!s.pend`
                         — is there a link to resolve.
       .mode==="block"   the "-N power" shave. Whether there is a hostile
                         attack in flight is not a phase question; it is
                         `pend.by !== actorOf` for judge.js and `incoming`
                         for the trainer, and both are now named.

     What is left is ONE shape, and it is honest about being a fallback:
       .mode==="block" / .mode==="foeturn"
                         inside the foeTurn CONDITION, reached only when a
                         state carries no priority fields (every drill that
                         hand-rolls one). The real answer is
                         `turnPlayer !== actorOf`, which is why the pair
                         may look redundant and is not. */
  /* NORMALISED, because the pin is about the SHAPE and not the spacing:
     sharing the reader into `foeTurnNow` (v3.04) reformatted the same two
     reads as `.mode === "block"` and turned this red for a whitespace
     difference. Still exactly two, still named, still a deliberate edit to
     add one. */
  const reads = (code.match(/\.mode\s*[!=]==?\s*"[a-z]+"/g) || [])
    .map(r => r.replace(/\s+/g, "")).sort();
  assert.deepEqual(reads,
    ['.mode==="block"', '.mode==="foeturn"'].sort(),
    "effects.js's remaining mode READS are pinned — adding one is a deliberate edit");
  /* AND THEY LIVE IN ONE PLACE NOW. Both are inside `foeTurnNow`, shared
     by the foeTurn CONDITION and the foeTurn activation GATE; a second
     copy of that expression is how the gate came to answer with the
     trainer's vocabulary. */
  assert.match(code, /const foeTurnNow\s*=/,
    "the fallback has one home — if it is inlined again, two callers will drift");

});

test("the activateIf gate has ONE reader", () => {
  const E = require("../engine/effects.js");
  /* THE READER LEFT index.html IN v3.04. It was written inside `Battle`,
     so judge.js had no printed activation gate at all — 17 non-weapon
     equipment abilities across 12 heroes were unactivatable at the table.
     The trainer now delegates, and this drives the shared function rather
     than grepping for its source, which is the project's own preference:
     a scan is satisfied by whatever survives deleting the gate. */
  assert.strictEqual(typeof E.activateIfOk, "function");

  /* "NOT YOUR TURN" IS BOTH their combat window and their action phase.
     Read as mode==="block" alone the ability was unreachable on any turn
     the opponent did not attack. Asked of the CR machine now, with the
     mode test surviving only for a state that carries no priority fields. */
  const gate = {kind: "foeTurn"};
  assert.equal(E.activateIfOk({sides: [{}, {}], turnPlayer: 1, actor: 0}, gate), true,
    "their turn, by the CR machine");
  assert.equal(E.activateIfOk({sides: [{}, {}], turnPlayer: 0, actor: 0}, gate), false,
    "your own turn is not theirs — without this the gate could always say yes");
  assert.equal(E.activateIfOk({sides: [{}, {}], mode: "foeturn"}, gate), true,
    "their ACTION PHASE, on a state with no priority fields");
  assert.equal(E.activateIfOk({sides: [{}, {}], mode: "block"}, gate), true,
    "and their combat window");
});

test("perTurnCleared has one home", () => {
  const P = require("../engine/parser.js");
  assert.strictEqual(typeof P.perTurnCleared, "function",
    "it reads a printed line, which is parser.js's job");
  /* A TAP and a per-turn ALLOWANCE expire differently (CR 4.4.3d). They
     coincide for a weapon swing and stop coinciding at the first
     `Instant - Once per Turn` equipment ability — Crucible of
     Aetherweave, in Iyslander's gear, now activatable on their turn.
     Without this the allowance would come back once per ROUND. */
  const tapped = {gear:[{uid:"w1", tx:"Once per Turn Instant - {t}: Do a thing."}],
                  weaponUsed:{w1:true}};
  assert.deepEqual(P.perTurnCleared(tapped), {w1:true}, "a TAP survives the turn boundary");
  const allowance = {gear:[{uid:"w2", tx:"Once per Turn Instant - {r}: Do a thing."}],
                     weaponUsed:{w2:true}};
  assert.deepEqual(P.perTurnCleared(allowance), {}, "a per-turn ALLOWANCE comes back");
  /* AN ABILITY'S FLAG IS NAMESPACED — "gp"+uid, so it cannot collide with
     the piece's own swing. The gear lookup therefore has to strip it: with
     the bare uid the piece is never found, every ability entry falls
     through as an allowance, and a TAPPED ability silently untaps at the
     wrong seat's turn boundary. The fixture above cannot see that — its
     uids carry no prefix — so it is asked explicitly here. */
  const tappedAbility = {gear:[{uid:9, tx:"Once per Turn Instant - {t}: Do a thing."}],
                         weaponUsed:{gp9:true}};
  assert.deepEqual(P.perTurnCleared(tappedAbility), {gp9:true},
    "a tapped ABILITY is still tapped, and its namespaced flag must resolve to its piece");
  const allowanceAbility = {gear:[{uid:9, tx:"Once per Turn Instant - {r}: Do a thing."}],
                            weaponUsed:{gp9:true}};
  assert.deepEqual(P.perTurnCleared(allowanceAbility), {},
    "and a NON-tapping ability's allowance still comes back — Crucible of Aetherweave");
});




test("dummyDefence is no longer part of the module's contract", () => {
  /* The measurable result of the split: the one context key that was a
     statement about the TRAINER's opponent rather than about cards. */
  assert.ok(!E.CTX_KEYS.includes("dummyDefence"),
    "effects.js must not need a way to declare the opponent's blockers");
  assert.strictEqual(typeof E.makeEffects(stubCtx()).afterDefenders, "function",
    "afterDefenders is the second half of a declaration and must be exported");
});

test("afterDefenders is inert without a declaration, and clears it", () => {
  const efx = E.makeEffects(stubCtx());
  const g = twoSeats();
  const out = efx.afterDefenders(g);
  assert.ok(!("_declared" in out), "no declaration in flight — nothing to do");
  assert.ok(!out._fizzled, "and nothing fizzled");
  /* A dangling `_declared` would be resolved by a LATER play as if it were
     its own attack, so consuming it is part of the contract. */
  const withDecl = {...g, _declared: {card: card({name: "Declared Atk", tx: ""}), total: 4, declNote: ""}};
  const done = efx.afterDefenders(withDecl, []);
  assert.ok(!("_declared" in done), "the declaration is consumed, never left dangling");
});

/* "IF IT'S NOT YOUR TURN" IS A QUESTION ABOUT THE TURN (v2.73).

   Read as `mode==="block"` this meant "they are swinging at me" — the only
   shape the opponent's turn had until v2.71 gave them an action phase. The
   moment `mode:"foeturn"` existed it silently answered FALSE there, so an
   Emeritus Scolding played in the new window took the ordinary branch and
   dealt 4 where it prints 6.

   DRIVEN, not grepped. The first version of this drill matched
   `s.turnPlayer !== actorOf(s)` in the source and went green with the
   guard around it replaced by `false` — the identifier survives, which is
   trap 4b for the third time in this change. Printed text in, damage out. */
const SCOLDING = "Deal 4 arcane damage to target hero. If Emeritus Scolding is played " +
                 "during an opponents turn, instead deal 6 arcane damage to them.";

function scold(over){
  const efx = E.makeEffects(stubCtx());
  const g = Object.assign(twoSeats(), {mode: "act", chain: [], stack: [], hitSeq: 0,
    boostChain: 0, turn: 2}, over || {});
  const c = card({name: "Emeritus Scolding " + (over && over._tag || ""), pitch: 1, cost: 0,
    power: null, tt: "Wizard Action", ty: ["Wizard", "Action"], tx: SCOLDING});
  /* MEASURE THE ACTOR'S FOE, not seat 1. With the actor borrowed to seat 1
     (which is exactly what `foePlay` does to resolve the opponent's own
     card) the arcane damage lands on seat 0, and a helper hardcoded to
     seat 1 reports a flat 0 for every such case — a drill that fails for a
     reason that has nothing to do with what it is testing. */
  const me = g.actor || 0, them = 1 - me;
  g.sides[me].hand = [c];
  const before = g.sides[them].hp;
  const out = efx.execute(g, c, "hand", 0);
  return before - out.sides[them].hp;
}

test("Emeritus Scolding deals 6 on THEIR action phase, not just mid-combat", () => {
  /* The new window: their action phase, priority passed to you. Before
     v2.73 this branch read false and the card was quietly weaker. */
  assert.strictEqual(scold({_tag: "foeturn", mode: "foeturn", turnPlayer: 1, actor: 0}), 6,
    "their turn is their TURN — the printed 6 applies in their action phase");
  /* And the shape that always worked: their combat window. */
  assert.strictEqual(scold({_tag: "block", mode: "block", turnPlayer: 1, actor: 0}), 6,
    "and still applies while they are swinging");
});

test("...and 4 on your own turn — the control that makes the pair mean anything", () => {
  /* Without this the drill above passes just as well when the condition is
     ignored and every Scolding deals 6. */
  assert.strictEqual(scold({_tag: "own", mode: "act", turnPlayer: 0, actor: 0}), 4,
    "your own action phase takes the printed base, never the instead");
});

test("the foeTurn fallback still answers on a state with no priority fields", () => {
  /* Every drill that hand-rolls a state omits phase/step/turnPlayer, and
     `withPriority` only merges them through the trainer's setG. The
     fallback is why those states still get a sensible answer. */
  assert.strictEqual(scold({_tag: "fb-block", mode: "block"}), 6, "falls back to the window");
  assert.strictEqual(scold({_tag: "fb-act", mode: "act"}), 4, "and to your own turn");
});

test("seat 1 playing it on ITS OWN turn gets 4 — the discriminator", () => {
  /* THE CASE THE FALLBACK CANNOT ANSWER, and the reason the turn read is
     not just tidier. During the mirror's swing the trainer is in
     `mode:"block"` and `foePlay` BORROWS THE ACTOR to seat 1 to resolve
     the card's own effects. Read as `mode==="block"` the condition says
     "not your turn" — but it IS seat 1's turn, so the old reading handed
     the opponent 6 where the card prints 4, on every Scolding it played.

     Stronger than printed, which is the direction that steals games, and
     `npm run fairness` is deliberately one-sided against ever seeing it
     because the clause is consumed either way. */
  assert.strictEqual(scold({_tag: "theirs-own", mode: "block", turnPlayer: 1, actor: 1}), 4,
    "it is seat 1's own turn — the instead must not fire for the turn player");
  /* And the mirror image, so the pair cannot both be satisfied by a
     constant: you acting during their turn still gets the 6. */
  assert.strictEqual(scold({_tag: "yours-their-turn", mode: "block", turnPlayer: 1, actor: 0}), 6,
    "while you act during their turn, it does");
});
