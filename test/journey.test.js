/* EVERY POOL CARD, EVERY JOURNEY ITS TYPE PROMISES — AND EVERY ONE IT
   FORBIDS — driven through the real reducer.

   The user's Phase 1 brief: "ensure everything moves around properly in a
   2 player game … the function of each different card type and their full
   usability from pitch to play." Every other drill in this file's
   neighbourhood asks about one card or one clause. This asks the same
   four questions of all 401, off the TYPE alone:

     can it be PITCHED for its printed pitch value
     can it be PLAYED in a window its type opens, and does it LAND in the
       zone its type sends it to
     can it be DECLARED as a defender
     and — the half that matters more — is it REFUSED everywhere its type
       says it may not go

   ---- BOTH DIRECTIONS, AND THE SECOND ONE IS THE POINT ------------------

   Written one-sided first, this census reported a clean 401 while a Block
   card was a free 0-cost play and a defence reaction could be declared as
   a defender. Both are sev-3 "illegal play allowed" — the direction that
   steals games — and both were invisible, because asking only "can this
   card do what its type promises" cannot see a card doing MORE.

   That is the same shape as the audit measuring coverage rather than
   faithfulness, and as `fairness.js` being deliberately one-sided. A
   census that only counts what works is a coverage tool wearing a
   judge's coat.

   ---- IT READS NO CARD TEXT --------------------------------------------

   Every expectation comes from `types.js` — the printed type line — and
   every answer from `judge.legal`. No clause is parsed and no rules box
   is read, so a failure here is always the MACHINE getting a card type
   wrong, never a card being read wrong. That distinction is the whole
   reason Phase 1 is separate from Phase 3. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const J = require("../engine/judge");
const TY = require("../engine/types");
const PR = require("../engine/parser");
const GM = require("../engine/game");
const C = require("../engine/cards");
const B = require("../engine/build");
const P = require("../engine/priority");
const RNG = require("../engine/rng");
const INV = require("../engine/invariants");
const { loadData } = require("./helpers/extract");

const CACHE = require("./helpers/extract").cardDbPath();
const skip = !fs.existsSync(CACHE) && "no cached DB — run: node tools/audit.js";

const W = loadData();
let _db = null, _pool = null, _base = null;
const DB = () => _db || (_db = C.buildMaps(
  require("./helpers/extract").readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)));

/* Every distinct card the fifteen precons deck, gear included. */
function pool(){
  if(_pool) return _pool;
  const db = DB(), seen = new Set(), out = [];
  for(const h of W.HEROES){
    const d = GM.parseDeck(W.DECKS[h.k]), sa = (h.code || "").slice(0, 3);
    for(const e of [...d.gear, ...d.deck]){
      const c = C.resolveEntry(db, e, sa);
      if(!c.resolved) continue;
      const k = c.name + "|" + c.pitch;
      if(seen.has(k)) continue;
      seen.add(k); out.push(c);
    }
  }
  return (_pool = out);
}

/* One real seated match, reused. Each probe forks it rather than dealing
   again — 401 cards times a fresh shuffle is a minute of nothing. */
function base(){
  if(_base) return _base;
  const h0 = W.HEROES.find(h => /kayo/i.test(h.n)), h1 = W.HEROES.find(h => /dorinthea/i.test(h.n));
  const ctr = {n: 0};
  let rng = RNG.make("journey");
  const b0 = B.buildSideDefault(h0, GM.parseDeck(W.DECKS[h0.k]), DB(), rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, GM.parseDeck(W.DECKS[h1.k]), DB(), rng, ctr); rng = b1.rng;
  return (_base = J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n],
    heroKeys: [h0.k, h1.k], rng, first: 0, tokSeq: ctr.n}));
}

const SEAT = 0, OPP = 1;
/* Vanilla fuel with no rules text at all: something to pitch, and
   something to be attacked with. Nothing here is a pool card, so a
   failure can never be the fuel being misread. */
const fuel = n => ({name: "Fuel" + n, uid: "F" + n, pitch: 3, power: null, def: 2, cost: 0,
                    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
const VANILLA = {name: "Swing", uid: "SW", pitch: 0, power: 6, def: 0, cost: 0,
                 tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []};

/* The card under test in hand, with resources and action points to spare
   so nothing is refused for being unaffordable — this is a census of
   TYPES, and cost is a separate question with its own drills. */
function holding(card, zone){
  const c = {...card, uid: "UT"};
  /* THE ZONE IS A TYPE QUESTION TOO (v4.91): an Arrow is played from the
     arsenal and nowhere else (ruling 2026-07-25), so the play census holds
     one there. Every other journey here holds the card in hand. */
  const ars = zone === "arsenal";
  const g = J.put(base(), SEAT, s => ({...s, hand: [...(ars ? [] : [c]), fuel(1), fuel(2), fuel(3), fuel(4)],
    ap: 3, res: 12, arsenal: ars ? c : null, paySel: [], pitch: [], grave: [], board: []}));
  return {g, c};
}

/* Stand in the defend step with the card under test in the defender's
   hand, so "may this block" can be asked of it. */
function inDefendStep(card){
  const {g} = holding(card);
  let n = J.put(g, OPP, s => ({...s, hand: [VANILLA], ap: 3, res: 9}));
  n = P.toPhase({...n, turnPlayer: OPP, actor: OPP}, "action");
  const out = J.reduce(n, {t: "play", uid: "SW", from: "hand"}, OPP);
  if(out.error) return null;
  n = out.state;
  for(let i = 0; i < 8 && n.step !== "defend"; i++) n = J.reduce(n, {t: "pass"}, n.priority).state;
  return n.step === "defend" ? n : null;
}

/* Resolve a play all the way through its payment. */
/* Every card in the pool that prints boost is asked, so the census
   records that it saw the question rather than merely tolerating it. */
const boostsAsked = [], splitsAsked = [], chargesAsked = [], xAsked = [];

function settle(n){
  for(let i = 0; i < 12 && J.pendingOf(n); i++){
    const p = J.pendingOf(n), sd = n.sides[p.seat];
    /* BOOST IS AN ADDITIONAL COST (v2.84), so it belongs in the helper
       that resolves a play through its costs. Answered YES here, on
       purpose: the census is about where a card ENDS UP, and taking the
       boost is the branch that also moves a second card (the banished
       top of deck) — so it exercises the route that can put a card in
       two zones, which is the failure `invariants.js` exists to catch. */
    if(p.kind === "boost"){
      boostsAsked.push(p.card.name);
      n = J.reduce(n, {t: "boost", yes: true}, p.seat).state;
      continue;
    }
    /* A SPLIT CARD DECLARES A HALF BEFORE IT IS PLAYED (v3.34), so the
       journey now has one more step in it. Answered as the LEFT half,
       which is the Action side on both pool split cards and therefore the
       journey this census is measuring — the card still ends in the
       graveyard either way, because it is ONE card however many textboxes
       resolve. Recorded so a census that stopped being asked cannot pass
       by finding nothing. */
    /* A FUSION OFFER IS DECLINED (v7.72): a hidden hand is asked even with no card of the talent (judge.js
       `maybeFuse`, M13 S2), and declining moves nothing extra. */
    if(p.kind === "fuse"){
      n = J.reduce(n, {t: "fuse", uid: null}, p.seat).state;
      continue;
    }
    if(p.kind === "split"){
      splitsAsked.push(p.card.name);
      n = J.reduce(n, {t: "split", half: 0}, p.seat).state;
      continue;
    }
    /* CHARGE IS DECLINED (v4.33), for the same reason as `addPay` below:
       the census is about where the PLAYED card lands, and declining is
       the branch that moves nothing extra. Recorded rather than merely
       tolerated — until v4.33 `execute` took this cost without asking, so
       these three cards walked through this census with a card silently
       leaving the hand and nothing here knew. */
    if(p.kind === "charge"){
      chargesAsked.push(p.card.name);
      n = J.reduce(n, {t: "charge", uid: null}, p.seat).state;
      continue;
    }
    /* X IS DECLARED BEFORE THE PAYMENT (v4.72), and declared as ZERO here
       for `addPay`'s reason below — the census is about where the PLAYED
       card lands, and X = 0 is the branch that creates nothing extra.
       Recorded, so a census that stopped being asked cannot pass. */
    if(p.kind === "xval"){
      xAsked.push(p.card.name);
      n = J.reduce(n, {t: "xval", x: 0}, p.seat).state;
      continue;
    }
    /* An optional additional cost is DECLINED here: the census is about
       where a card lands, and declining is the branch that moves nothing
       extra. */
    if(p.kind === "addPay"){
      n = J.reduce(n, {t: "addPay", yes: false}, p.seat).state;
      continue;
    }
    if(p.need - sd.res - J.paySum(sd) > 0){
      const f = sd.hand.find(x => x.uid !== p.card.uid && !(sd.paySel || []).includes(x.uid));
      if(!f) return J.reduce(n, {t: "payCancel"}, p.seat).state;
      n = J.reduce(n, {t: "paySel", uid: f.uid}, p.seat).state;
    } else n = J.reduce(n, {t: "payConfirm"}, p.seat).state;
  }
  return n;
}
const whereIs = (n, uid) =>
  (n.chainCards || []).some(x => x.card.uid === uid) ? "chain"
  : (n.sides[SEAT].board || []).some(b => b.uid === uid) ? "arena"
  : (n.sides[SEAT].grave || []).some(x => x.uid === uid) ? "grave"
  : (n.sides[SEAT].hand || []).some(x => x.uid === uid) ? "hand" : "nowhere";

/* ---- CAN DO ------------------------------------------------------------ */

test("every pool card can be pitched for its printed pitch value", {skip}, () => {
  const bad = [], seenPitch = [];
  for(const card of pool()){
    if(!(card.pitch > 0)) continue;
    const {g} = holding(card);
    /* a real payment, opened by a card that costs more than the pool holds */
    const costly = {...VANILLA, uid: "CX", cost: 3, pitch: 0};
    const n = J.put(g, SEAT, s => ({...s, hand: [...s.hand, costly], res: 0}));
    const out = J.reduce(n, {t: "play", uid: "CX", from: "hand"}, SEAT);
    if(out.error){ bad.push(card.name + ": could not open a payment — " + out.error); continue; }
    const why = J.legal(out.state, {t: "paySel", uid: "UT"}, SEAT);
    if(why){ bad.push(card.name + " (p" + card.pitch + ") could not be pitched: " + why); continue; }
    const paid = J.reduce(out.state, {t: "paySel", uid: "UT"}, SEAT).state;
    if(J.paySum(paid.sides[SEAT]) !== card.pitch)
      bad.push(card.name + " pitched for " + J.paySum(paid.sides[SEAT]) + ", prints " + card.pitch);
    seenPitch.push(card.name);
  }
  assert.deepEqual(bad, []);
  assert.ok(seenPitch.length > 300, "the drill only exercised " + seenPitch.length + " cards");
});

test("a card played in an open window lands in the zone its TYPE sends it to", {skip}, () => {
  const bad = [], tally = {chain: 0, arena: 0, grave: 0}, gated = [], untargeted = [], arrowsFromHand = [];
  for(const card of pool()){
    /* AN ARROW IS ASKED BOTH WAYS (v4.91): refused from the hand, with the
       reason, and driven from the arsenal, where its journey is measured.
       Both halves off the TYPE, so this census still reads no card text. */
    const zone = TY.hasSubtype(card, "Arrow") ? "arsenal" : "hand";
    if(zone === "arsenal"){
      const h = holding(card).g;
      const no = J.legal(h, {t: "play", uid: "UT", from: "hand"}, SEAT);
      if(/an arrow is played only from the arsenal/.test(String(no))) arrowsFromHand.push(card.name);
      else bad.push(card.name + " is an Arrow and was not refused from the HAND: " + no);
    }
    const {g} = holding(card, zone);
    const open = P.speedAllowed(g, SEAT);
    if(!TY.playWindows(card).some(w => open.includes(w))) continue;
    const why = J.legal(g, {t: "play", uid: "UT", from: zone}, SEAT);
    /* A CARD'S OWN PRINTED "PLAY THIS ONLY IF …" (v4.90) is not a type
       failure: the table never asked it before this version, and this
       census reads no card text, so it cannot meet the gate itself. Those
       refusals are collected and PINNED below; the cards' destinations are
       driven with the gate met in test/playif.test.js. */
    if(why && /can't be played — /.test(why)){ gated.push(card.name); continue; }
    /* A NON-ATTACK THAT PUMPS "TARGET ATTACK" (v5.03) needs one, and an
       empty state holds none — the same kind of refusal: a printed
       condition this census cannot meet, pinned below and driven with the
       target present in test/instantpump.test.js. */
    if(why && /targets an attack you control|nothing it can target|can be its target|no attack is on the chain/.test(why)){ untargeted.push(card.name); continue; }
    if(why){ bad.push(card.name + " is playable by type and was refused: " + why); continue; }
    const want = TY.destination(card);
    const got = whereIs(settle(J.reduce(g, {t: "play", uid: "UT", from: zone}, SEAT).state), "UT");
    if(got !== want) bad.push(`${card.name} [${TY.cardType(card).types.join("+")}] want ${want}, got ${got}`);
    else tally[want]++;
  }
  assert.deepEqual(bad, []);
  assert.deepEqual(gated.sort(), ["Bear Hug", "Duty Bound Blitz", "Duty Bound Blitz", "Run Roughshod"],
    "the cards refused by their OWN printed play condition in an empty state moved");
  /* The counts are a partition and they are checked, so a census that
     quietly stopped driving anything cannot pass by reporting nothing.
     chain 175 -> 171 AT v4.90: the four gated records above are attacks,
     and the census can no longer reach their play (see test/playif). */
  /* +Astral Etchings, +Memorial Ground AT v5.07: a played card whose ONLY
     effect is a printed target is refused when the target is absent, and an
     empty state holds no aura with ward and no graveyard. Driven with the
     target present in test/notarget.test.js. */
  /* +A Drop in the Ocean, +Edict of Steel, +Pass Over, +Preserve Tradition AT
     v6.00: a target is required (RULING user 2026-11-07), even on a card that
     prints something beside it. Driven in test/targetreq.test.js. */
  /* +Angelic Wrath AT v6.47: "Target attack action card with Herald in its name" needs its target (targetreq). */
  assert.deepEqual(untargeted.sort(), ["A Drop in the Ocean", "Angelic Wrath", "Astral Etchings", "Edict of Steel", "Lightning Press", "Memorial Ground", "Pass Over", "Preserve Tradition"],
    "the cards refused for want of a printed TARGET in an empty state moved (v5.03, v5.07, v6.00)");
  /* grave 91 -> 90 AT v5.03: Lightning Press is an instant, and the
     census can no longer reach its play without an attack to target. ONE
     record, not three: this census walks the DECK LISTS, and Briar decks
     the red printing alone (the pool file holds all three pitches). */
  /* grave 90 -> 88 AT v5.07: Astral Etchings and Memorial Ground above. */
  /* grave 88 -> 84 AT v6.00: the four the target rule added above. */
  /* v6.46: Viserai, Between Worlds opened: 171 -> 185 chain, 23 -> 25 arena, 84 -> 87 grave. */
  /* v6.47: + Prism's attacks (chain +15) and three arena records (Figment of Hope, Passing Mirage, Pierce Reality). */
  assert.deepEqual(tally, {chain: 200, arena: 28, grave: 87},
    "the pool's play destinations moved — that is a rules change, so it is a deliberate edit here");
  /* AND EVERY ARROW WAS REFUSED FROM THE HAND (v4.91). Twelve records,
     eleven names (Infecting Shot is printed at two pitches in the pool) —
     the arrows Azalea decks. Pinned as a COUNT and a premise, because a
     census that stopped asking would report nothing refused. */
  assert.equal(arrowsFromHand.length, 12, "the arrow census moved: " + arrowsFromHand.join(", "));
  /* AND THE BOOST QUESTION WAS ACTUALLY ASKED (v2.84). Without this the
     census passes just as well on an engine that never opens the pending
     — the cards still reach the chain, because declining and never being
     asked land in the same place.

     ELEVEN NAMES, NINETEEN PRINTINGS. The pool has 19 `name|pitch` cards
     printing Boost and 11 distinct names; this collects names, so it
     counts 11. Both numbers are correct and they are written down
     together because they otherwise read as a discrepancy — the same
     entries-vs-cards split that makes `sweep` say 17 where `failstates`
     says 16.

     AND IT IS A CENSUS OF WHAT *PRINTS* THE KEYWORD, not what mentions
     it. Hyper Driver ("when you boost a card") and Re-Charge! ("the next
     attack you boost this turn") both answer `hasKw` TRUE and neither
     prints it; offering them the cost is strictly stronger than printed.
     If either name appears in this list, `printedKw` has regressed to
     `hasKw`. */
  /* AND THE SPLIT DECLARATION WAS ACTUALLY ASKED. Without this the census
     passes just as well on an engine that never opens the pending — both
     halves resolving unasked and the card still reaching the graveyard,
     which is precisely the bug v3.34 fixed. Exactly two records in the
     pool are printed horizontally. */
  assert.deepEqual([...new Set(splitsAsked)].sort(),
    ["Arcane Seeds // Life", "Burn Up // Shock"],
    "every split card must be ASKED which half is being played");
  const names = [...new Set(boostsAsked)].sort();
  assert.equal(names.length, 11,
    "every card printing boost must be asked the question: " + names.join(", "));
  for(const ref of ["Hyper Driver", "Re-Charge!"])
    assert.ok(!names.includes(ref),
      ref + " only MENTIONS boost — it must never be offered the additional cost");
  /* AND THE CHARGE WAS ACTUALLY ASKED (v4.33). Until then `execute` took
     the cost without asking, so all three of these walked through this
     census with a card silently leaving the hand and nothing here knew.
     Pinned as a SET, because "3 charges asked" is the same number on an
     engine that asks the wrong three. */
  /* 3 -> 6 AT v4.48, AND THIS CENSUS REPORTING IT IS THE POINT. The
     database prints the subject TWO WAYS AT ONCE — nine records say "your
     HERO'S soul" and seven say "your soul" — and `fx.chargeCost`'s anchor
     required the word "hero", so the seven plain ones were never asked and
     their riders could never fire. Six of those seven are live: Beaming
     Bravado's +1{p} and Light the Way's GO AGAIN are both gated on "if a
     yellow card is charged THIS WAY", and no charge ever happened. This set
     is pinned rather than counted precisely so a widening shows up here as
     a named edit. */
  assert.deepEqual([...new Set(chargesAsked)].sort(),
    ["Beaming Bravado", "Bolt of Courage", "Engulfing Light",
     "Light the Way", "Take Flight", "V of the Vanguard"],
    "every card printing charge must be asked the question");
  /* THE FREE X (v4.72). Beckoning Haunt's X is an ACTIVATION's and settled
     by its pick, so it never reaches a play census; the one card PLAYED
     with an X in its printed cost is the one that must be asked. */
  assert.deepEqual([...new Set(xAsked)].sort(), ["Ice Eternal"],
    "every card printing an X cost must be asked to declare X");
});

test("anything printing defence, bar a defence reaction, can be declared", {skip}, () => {
  const bad = [];
  let n = 0;
  for(const card of pool()){
    if(card.def == null || PR.isDR(card)) continue;
    const g = inDefendStep(card);
    if(!g){ bad.push(card.name + ": could not reach the defend step"); continue; }
    const why = J.legal(g, {t: "defend", uid: "UT"}, SEAT);
    if(why) bad.push(card.name + " (def " + card.def + ") was refused as a defender: " + why);
    else n++;
  }
  assert.deepEqual(bad, []);
  assert.ok(n > 300, "only " + n + " cards were actually offered as defenders");
});

/* ---- MUST NOT DO -------------------------------------------------------
   The half that a one-sided census cannot see. Written without these, this
   file reported a clean 401 while a Block card was a free 0-cost play and
   a defence reaction could be declared as a defender. */

test("a card with no open window is REFUSED, and told why", {skip}, () => {
  const bad = [];
  const kinds = {};
  for(const card of pool()){
    const {g} = holding(card);
    const open = P.speedAllowed(g, SEAT);
    if(TY.playWindows(card).some(w => open.includes(w))) continue;
    const why = J.legal(g, {t: "play", uid: "UT", from: "hand"}, SEAT);
    if(!why){ bad.push(card.name + " [" + TY.cardType(card).types.join("+") + "] was PLAYED with no window open"); continue; }
    /* A REFUSAL NOBODY CAN READ IS A DEAD TAP, which is the failure mode
       this codebase cares most about — indistinguishable from a bug. */
    if(!why.includes(card.name)) bad.push(card.name + ": refusal does not name the card — " + why);
    const k = TY.cardType(card).types.join("+") || "(none)";
    kinds[k] = (kinds[k] || 0) + 1;
  }
  assert.deepEqual(bad, []);
  /* Equipment is worn, a Weapon is activated, a Block may only be pitched
     or declared, and a reaction belongs to the reaction step (CR 8.1.2a /
     8.1.3a). Every one of the 112 is one of those.

     The 15 reconciles with CLAUDE.md's "eleven swinging weapons": four
     Weapon-typed cards print no power (Death Dealer, Plasma Barrel Shot,
     Cosmo, Crucible of Aetherweave) and are activated for a non-attack
     ability instead. That is the pinned `types.isWeaponType` vs
     `parser.isWeapon` split, counted from the other end. */
  /* v6.46: + his three equipment, two weapons (Seven Sin Nebula, Galaxxi Black, both swinging)
     and one defence reaction (Weeping Battleground). */
  /* v6.47: + Prism's three equipment, two weapon records and one defence reaction (Lay Low). */
  assert.deepEqual(kinds, {"Equipment": 64, "Weapon": 19, "Block": 4,
                           "Attack Reaction": 20, "Defense Reaction": 17},
    "the set of cards with no action-phase play changed");
});

test("CR 8.1.3a — a defence reaction is never DECLARED as a defender", {skip}, () => {
  const bad = [];
  let n = 0;
  for(const card of pool()){
    if(!PR.isDR(card) || card.def == null) continue;
    const g = inDefendStep(card);
    if(!g){ bad.push(card.name + ": could not reach the defend step"); continue; }
    const why = J.legal(g, {t: "defend", uid: "UT"}, SEAT);
    if(!why) bad.push(card.name + " was declared as a defending card — CR 8.1.3a");
    else n++;
  }
  assert.deepEqual(bad, []);
  assert.equal(n, 17, "the pool's defence reactions changed in number");   /* v6.46: + Weeping Battleground; v6.47: + Prism's */
});

test("a card cannot pitch for itself, whatever it is", {skip}, () => {
  const bad = [];
  for(const card of pool()){
    if(!(card.pitch > 0)) continue;
    const {g} = holding(card);
    const n = J.put(g, SEAT, s => ({...s, res: 0}));
    const out = J.reduce(n, {t: "play", uid: "UT", from: "hand"}, SEAT);
    if(out.error || !J.pendingOf(out.state)) continue;   /* it was free, or unplayable */
    if(!J.legal(out.state, {t: "paySel", uid: "UT"}, SEAT))
      bad.push(card.name + " was allowed to pitch for its own cost");
  }
  assert.deepEqual(bad, []);
});

/* THE POOL'S TYPE CENSUS IS A PARTITION, and that is what makes the
   numbers above trustworthy rather than decorative: every one of the 401
   is counted exactly once, so a card quietly changing type shows up as
   two counts moving rather than as nothing at all. */
test("the four journeys account for every card in the pool", {skip}, () => {
  let playable = 0, unplayable = 0, pitchable = 0, defendable = 0;
  for(const card of pool()){
    const {g} = holding(card);
    const open = P.speedAllowed(g, SEAT);
    if(TY.playWindows(card).some(w => open.includes(w))) playable++; else unplayable++;
    if(card.pitch > 0) pitchable++;
    if(card.def != null && !PR.isDR(card)) defendable++;
  }
  assert.equal(playable + unplayable, pool().length);
  assert.deepEqual({total: pool().length, playable, unplayable, pitchable, defendable},
    /* v6.46: Viserai, Between Worlds opened, 401 -> 426 cards. */
    /* v6.47: + Prism's 25 records (playable +19, unplayable +6, pitchable +20, defendable +19). */
    {total: 451, playable: 327, unplayable: 124, pitchable: 368, defendable: 371});
});

/* ===================================================================
   BOOST — THE ADDITIONAL COST (v2.84)

   Printed reminder text, read off the card image because the database
   carries none for keywords:

     Boost (As an additional cost to play this, YOU MAY banish the top
     card of your deck. If it's a Mechanologist card, this gains go again.)

   Three things do work in that sentence and each gets a drill: it is
   OPTIONAL, the banished card leaves the DECK for the BANISH zone, and
   the go again rides on the banished card's TYPE rather than on the
   attack's. Driven through `reduce`, never scanned — the whole point of
   the merge is that this is the path a player takes.
   =================================================================== */
const boostCard = () => pool().find(c => PR.printedKw(c, "boost"));

/* A Mechanologist card on top, so the go-again arm is reachable, and a
   non-Mechanologist one for the arm that is not. */
const topped = (card, top) => {
  const {g} = holding(card);
  return J.put(g, SEAT, s => ({...s, deck: [{...top, uid: "TOP"}, ...s.deck], banish: []}));
};
const MECH = {name: "Boost-drill Mech", uid: "TOP", pitch: 1, power: 3, cost: 0,
              tt: "Mechanologist Action - Attack", ty: ["Mechanologist","Action","Attack"], kw: [], tx: ""};
const PLAIN = {name: "Boost-drill Plain", uid: "TOP", pitch: 1, power: 3, cost: 0,
               tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], kw: [], tx: ""};

test("boost opens a pending, and it is OPTIONAL", {skip}, () => {
  const card = boostCard();
  assert.ok(card, "no card in the pool prints boost — the fixture is wrong, not the engine");
  let g = topped(card, PLAIN);
  const out = J.reduce(g, {t: "play", uid: "UT", from: "hand"}, SEAT);
  assert.equal(out.error, null);
  const p = J.pendingOf(out.state);
  assert.ok(p && p.kind === "boost", "playing a boost card must ask before it resolves");

  /* DECLINING IS A COMPLETE ANSWER, and it must cost nothing: the deck is
     untouched and nothing reaches the banish zone. */
  const no = J.reduce(out.state, {t: "boost", yes: false}, SEAT);
  assert.equal(no.error, null);
  assert.equal(no.state.sides[SEAT].deck[0].uid, "TOP", "declining must not banish the top card");
  assert.equal((no.state.sides[SEAT].banish || []).length, 0, "and must banish nothing at all");
  assert.equal(J.pendingOf(no.state), null, "the pending is spent either way");
});

test("accepting boost moves the top card DECK -> BANISH, exactly once (CR 8.3.9, 8.3.9a)", {skip}, () => {
  const card = boostCard();
  let g = topped(card, PLAIN);
  const before = g.sides[SEAT].deck.length;
  const asked = J.reduce(g, {t: "play", uid: "UT", from: "hand"}, SEAT).state;
  const yes = J.reduce(asked, {t: "boost", yes: true}, SEAT);
  assert.equal(yes.error, null);
  const sd = yes.state.sides[SEAT];
  assert.equal(sd.deck.length, before - 1, "exactly one card leaves the deck");
  assert.ok(!sd.deck.some(c => c.uid === "TOP"), "and it is the TOP one");
  assert.ok((sd.banish || []).some(c => c.uid === "TOP"), "which lands in the banish zone");
  /* A CARD IN TWO ZONES IS THE FAILURE THE JUDGE EXISTS FOR, and a
     banish that copied rather than moved would look correct in the log. */
  assert.deepEqual(INV.errors(yes.state).filter(v => /ZONE/.test(v.code)), []);
});

test("the go again rides on the BANISHED card's type, not the attack's", {skip}, () => {
  const card = boostCard();
  const swing = top => {
    const asked = J.reduce(topped(card, top), {t: "play", uid: "UT", from: "hand"}, SEAT).state;
    return J.reduce(asked, {t: "boost", yes: true}, SEAT).state;
  };
  const mech = swing(MECH), plain = swing(PLAIN);
  /* READ THE LINK, NOT THE ACTION POINT. The obvious observable is `ap`,
     and it is the wrong one: an attack's action point is charged when the
     link RESOLVES, in `linkPayload`, not when it is declared — so both
     arms read the same `ap` while the attack is still on the chain, and
     the drill passes on an engine where boost does nothing. (That is what
     it did when first written.) `pend.ga` is the flag boost actually
     sets, and it is state rather than prose. */
  assert.equal(mech.pend.ga, true, "a Mechanologist card banished grants go again");
  assert.equal(plain.pend.ga, false, "any other card does not");
  /* Both arms must genuinely have boosted, or the pair above is two
     readings of an attack that never paid the cost. */
  for(const [n, s] of [["mech", mech], ["plain", plain]])
    assert.ok((s.sides[SEAT].banish || []).some(c => c.uid === "TOP"),
      n + " never banished the top card — the arms are not comparable");
});

test("boost blocks the game until answered, for BOTH seats", {skip}, () => {
  const card = boostCard();
  const asked = J.reduce(topped(card, PLAIN), {t: "play", uid: "UT", from: "hand"}, SEAT).state;
  /* The asked seat may only answer... */
  assert.match(J.legal(asked, {t: "pass"}, SEAT) || "", /answer boost/,
    "the seat mid-decision may not do anything else");
  /* ...and the other seat may do nothing, because the card is mid-play. */
  assert.ok(J.legal(asked, {t: "pass"}, OPP), "the other seat is blocked too");
  /* And a boost answer with nothing pending is refused rather than silently
     dropped — without this the action is a no-op that reads as accepted. */
  assert.match(J.legal(topped(card, PLAIN), {t: "boost", yes: true}, SEAT) || "", /nothing to boost/);
});

test("an empty deck never asks a question with one answer", {skip}, () => {
  const card = boostCard();
  const g = J.put(topped(card, PLAIN), SEAT, s => ({...s, deck: []}));
  const out = J.reduce(g, {t: "play", uid: "UT", from: "hand"}, SEAT);
  assert.equal(out.error, null);
  assert.equal(J.pendingOf(out.state), null,
    "with nothing to banish the play resolves straight through — buildPrompt's own rule");
});

test("judge's state never retains the spent boost answer", {skip}, () => {
  const card = boostCard();
  const asked = J.reduce(topped(card, PLAIN), {t: "play", uid: "UT", from: "hand"}, SEAT).state;
  for(const yes of [true, false]){
    const out = J.reduce(asked, {t: "boost", yes}, SEAT).state;
    assert.equal(out._doBoost, undefined,
      "_doBoost must be stripped — a sticky answer boosts the NEXT card that prints the keyword");
  }
});
