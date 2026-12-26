/* ============================================================
   THE APPROXIMATION LEDGER IS NOT PROSE — it is driven.

   `tools/approx.js` enumerates every place this engine knowingly differs
   from the Comprehensive Rules. This file asks the ENGINE about each one,
   which is the only thing that keeps such a list from rotting.

   IT ROTS FAST, AND THAT IS MEASURED RATHER THAN FEARED. CLAUDE.md's
   "Known approximations" section was the list before this file, and the
   sweep that produced this one found SEVEN of its entries had stopped
   being true — six closed by later work with nobody deleting the record,
   and one whose stated REASON had gone false while its conclusion held.
   `tools/ledger.js` has now cost twelve the same way. v3.41's rule is
   "when you close a recorded gap, delete the record"; v3.69's twin is
   "when a record says a thing is unbuilt, go and ask the engine". This
   file asks, every run.

   ---- THE TWO PROBE DIRECTIONS ---------------------------------------

     stated / open   the deviation IS still in place, so the probe
                     asserts THE DEVIATION. The drill goes RED the day
                     somebody builds it — which is the point: closing a
                     gap should force the record to be deleted, not leave
                     a stale sentence behind.

     closed          the record was stale and the prose is corrected, so
                     the probe asserts THE THING IS BUILT. A regression
                     is red.

   Getting the direction backwards is the failure mode to watch for: a
   probe pointed the wrong way passes both before and after the work.

   ---- EVERY RECORD HAS A PROBE, AND EVERY PROBE HAS A RECORD ---------

   The census is asserted in BOTH directions (v2.47's rule — a one-sided
   census is a coverage tool wearing a judge's coat). A record with no
   probe is a claim nothing checks; a probe with no record is a check
   nobody can find.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const A = require("../tools/approx.js");
const {APPROX, STATUSES} = A;

const X  = require("./helpers/extract.js");
const H  = require("./helpers/judged.js");
const C  = require("../engine/cards.js");
const PR = require("../engine/parser.js");
const TY = require("../engine/types.js");
const E  = require("../engine/effects.js");
const P  = require("../engine/priority.js");
const PM = require("../engine/prompts.js");
const S  = require("../engine/sides.js");
const W  = require("../engine/wire.js");
const J  = require("../engine/judge.js");

const HTML = X.html();

/* The pinned pool, in the shape everything above `mapDbCard` reasons
   about. `resolveEntry`'s output is what a card IS at the table; this is
   one step below it and is the right level for a pool-wide TEXT census. */
let _pool = null;
const pool = () => _pool || (_pool = require("./helpers/extract").readCards(X.POOL)
  .filter(c => c && c.name).map(C.mapDbCard)
  .map(m => ({name:m.n, pitch:m.p, cost:m.c, power:m.pw, def:m.d,
              tt:m.tt, ty:m.ty, tx:m.tx, kw:m.kw, gkw:m.gkw})));

const byName = nm => pool().filter(c => c.name === nm);
const one    = nm => { const r = byName(nm); assert.ok(r.length, "pool has no " + nm); return r[0]; };

/* ---- A REAL TABLE, because some of these are questions about the TURN
   STRUCTURE and only `judge.reduce` answers those. Two real precons off
   one seeded stream, seat 0's shuffle then seat 1's — the order matters or
   two peers deal different decks from the same table code (v2.49). */
const G  = require("../engine/game.js");
const BL = require("../engine/build.js");
let _tdb = null;
const tdb = () => _tdb || (_tdb = C.buildMaps(
  require("./helpers/extract").readCards(X.cardDbPath()).filter(c => c && c.name).map(C.mapDbCard)));
function table(o){
  o = o || {};
  const W2 = X.loadData();
  const heroBy = re => W2.HEROES.find(h => re.test(h.n));
  const h0 = heroBy(/kayo/i), h1 = heroBy(/dorinthea/i);
  const db = tdb(); J.setDb(db);
  const ctr = {n: 0}; let rng = H.RNG.make(o.seed || "approx");
  const b0 = BL.buildSideDefault(h0, G.parseDeck(W2.DECKS[h0.k]), db, rng, ctr); rng = b0.rng;
  const b1 = BL.buildSideDefault(h1, G.parseDeck(W2.DECKS[h1.k]), db, rng, ctr); rng = b1.rng;
  return J.newMatch({builds:[b0.b, b1.b], names:[h0.n, h1.n], heroKeys:[h0.k, h1.k],
                     rng, first:0, tokSeq:ctr.n});
}
/* Settle whatever payment a declaration opened, pitching from hand when
   the pool cannot cover it. Not a policy — a way to make the machine run. */
function settle(n, skipUid){
  let guard = 0;
  while(J.pendingOf(n) && guard++ < 40){
    const p = J.pendingOf(n), sd = n.sides[p.seat];
    if(p.need - sd.res - J.paySum(sd) > 0){
      const pick = sd.hand.find(x => x.uid !== skipUid && (x.pitch || 0) > 0 &&
                                     !(sd.paySel || []).includes(x.uid));
      if(!pick) break;
      n = J.reduce(n, {t:"paySel", uid:pick.uid}, p.seat).state;
    } else n = J.reduce(n, {t:"payConfirm"}, p.seat).state;
  }
  return n;
}

/* Every probe registers itself here, so the census below can compare the
   two sets rather than trusting that a `test(...)` call was written. */
const PROBED = new Set();
const probe = (id, fn) => {
  PROBED.add(id);
  test("approx · " + id + " — " + (APPROX[id] ? APPROX[id].status : "NO RECORD"), fn);
};

/* ============================================================
   THE CENSUS — pinned in both directions
   ============================================================ */

test("every record has a probe, and every probe has a record", () => {
  const recorded = new Set(Object.keys(APPROX));
  const missing  = [...recorded].filter(k => !PROBED.has(k));
  const orphan   = [...PROBED].filter(k => !recorded.has(k));
  assert.deepEqual(missing, [], "records with no probe — a claim nothing checks");
  assert.deepEqual(orphan,  [], "probes with no record — a check nobody can find");
});

test("every record carries a status the probes know how to point at", () => {
  for(const [k, v] of Object.entries(APPROX)){
    assert.ok(STATUSES.includes(v.status), k + " has unknown status " + v.status);
    assert.ok(["both","trainer","table"].includes(v.board), k + " has unknown board " + v.board);
    assert.ok(v.claim && v.claim.length > 40, k + " has no real claim");
    assert.ok(v.why && v.why.length > 40, k + " has no argument or waiting-on");
    assert.ok(/^v\d+\.\d+$/.test(v.swept), k + " has no sweep version");
  }
});

/* A LEDGER IS ONLY WORTH HAVING IF THE SHAPE OF IT IS PINNED (v3.21,
   v4.00). "The scan found nothing" must not be able to pass for
   "everything is accounted for", so the counts are asserted. Moving one
   is a deliberate edit to this line — the same discipline as
   `wire.test.js`'s HEADLESS list and the symmetry ledger. */
/* EVERY PROBE REACHES SOMETHING REAL (v4.35).

   v4.02 built this ledger and named the failure in its own header — "the
   probes must DRIVE" — listing four that did not, one of them "a
   hand-written state answering its own question (v2.80)". A fifth slipped
   through and was found the hard way: `aura-ward-prevention-pool` built a
   side, put an aura on its board and asserted `sd.ward === 0`, a field
   `makeSide` had just defaulted, with nothing driven in between. It
   therefore passed identically before and after v4.34 ANSWERED the
   ruling, and the record outlived its own version.

   FIX THE FAMILY, NOT THE ONE YOU FOUND (v4.21). This is the standing
   version: every probe body must reach an engine module, a helper that
   drives one, or a real source file. It is a coarse check and says so —
   it cannot tell a driven assertion from a decorative call — but it is
   the half that IS mechanical, and the sabotage below proves the scan
   alive rather than passing by finding nothing (v3.00, v3.81, v4.07). */
test("every probe reaches the engine or a real source file", () => {
  const src = fs.readFileSync(__filename, "utf8");
  const rx = /probe\("([a-z0-9-]+)",\s*\(\)\s*=>\s*\{/g;
  const spans = []; let m;
  while((m = rx.exec(src))) spans.push({id: m[1], at: m.index});
  assert.ok(spans.length >= 25, "the probe scan is aimed wrong — it found almost nothing");

  const REACHES = /\b(E|PR|P|G|GM|PM|W|S|X)\.[a-zA-Z]|H\.(J\.)?(withEffects|execute|runOps|fx|state)\(|J\.(reduce|withEffects|newMatch|legal)\(|\btable\(|\bone\(|\bbyName\(|\bpool\(\)|HTML|readFileSync/;
  const inert = [];
  for(let i = 0; i < spans.length; i++){
    const body = src.slice(spans[i].at, i + 1 < spans.length ? spans[i + 1].at : src.length)
      .replace(/\/\*[\s\S]*?\*\//g, "");
    if(!REACHES.test(body)) inert.push(spans[i].id);
  }
  assert.deepEqual(inert, [],
    "a probe that reaches nothing is a claim nothing checks — it will pass on both " +
    "sides of the change it exists to watch");

  /* THE SCAN IS PROVED ALIVE. A probe body with no engine call must be
     reported, or "found nothing" is indistinguishable from "aimed
     wrong". */
  /* BUILT BY CONCATENATION ON PURPOSE. Written as a literal it appears in
     the very file the scan reads, so the census above reports the CONTROL
     as an inert probe — which is what the first draft of this drill did.
     Check your own fixture. */
  const fake = "pro" + "be(\"control-nothing\", () => {\n  assert.equal(1, 1);\n});\n";
  const rx2 = /probe\("([a-z0-9-]+)",\s*\(\)\s*=>\s*\{/g;
  const hit = rx2.exec(fake);
  assert.equal(hit && hit[1], "control-nothing", "the probe pattern no longer matches a probe");
  assert.ok(!REACHES.test(fake), "the reach pattern claims a body that reaches nothing");
});

test("the ledger's shape is pinned — moving a record is a deliberate edit", () => {
  const n = s => Object.values(APPROX).filter(v => v.status === s).length;
  /* 30 -> 31 AT v4.45: `arena-ability-no-table-route`. v3.01's shape and
     the last of that family standing — the trainer's `boardPow` (v2.35)
     is UI, so judge has no branch and an arena permanent's activated
     ABILITY cannot be activated at the table at all. Recorded rather than
     half-built, because the four defects that version fixed were all
     UI-to-reducer wiring against routes the reducer already had, and this
     one is an engine build. */
  /* 31 -> 32 AT v4.47: `arena-ability-no-table-route` was BUILT and is
     `arena-ability-routed-at-the-table` (closed, probe turned round), and
     `arena-ability-policy-declines` is the new `stated` record beside it —
     the route works and the POLICY declines it, which is v4.24's standing
     rule and a number about the policy rather than the route. */
  /* 32 -> 33 AT v4.48: `charged-this-way-count`. V of the Vanguard is the
     pool's NINTH "+N{p} for each …" record and the one member of that family
     the new reader refuses — its subject is a STANDING grant over a window
     rather than a pump on the resolving card, and its countable ("Light
     cards charged THIS WAY") is a number nothing keeps. Recorded rather
     than half-built, and the record's own first draft named the wrong
     blocker until the engine was asked (v4.09). */
  /* 33 -> 34 AT v4.49: `steam-build-powcard-handwritten`. Making Plasma
     Barrel Shot swingable at all made its OTHER printed ability reachable,
     and that one is a powCard `build.js` writes by hand because the payload
     has no parser reader (three readers' worth of work). The behaviour is
     right — the printed gate is enforced at resolution AND, from this
     version, as a legality — so what is recorded is that the CLAUSE is
     unread and the card honestly reports `part`. */
  /* 34 -> 35 AT v4.52: `paycost-defends-trainer-only`. Found sideways
     while merging the two `payTrigger` readers into one — Brothers in
     Arms emits a `defends` payCost, reads `tier: full`, and `offerPayCost`
     is never called with that trigger, so the sheet exists on the TRAINER
     alone. v3.01's shape, and v4.21's rule finding it: census the family,
     not the member in front of you. */
  /* 35 -> 36 AT v4.53: `paycost-defends-trainer-only` was BUILT and is
     `paycost-defends-at-the-table` (closed, probe turned round), and
     building it measured a SECOND one-board wall — the trainer's own
     player-blocks path reaches no shared `defends` body at all, so Crash
     and Bash and Washed Up Wave are dead on the wall the player raises.
     One record closed, one opened, net +1. */
  /* 36 -> 37 AT v4.54: `chi-floating-is-a-bound`. There is no `sd.chi` —
     the floating Chi is DERIVED as `min(res, Chi pitched this turn)`,
     which is a BOUND rather than the exact number: spend all your Chi,
     then pitch an ordinary card, and the bound reads the new points as
     Chi. Unreachable in this pool and that is MEASURED — {c} has one
     claimant in 797 records and it prints Once per Turn — so the record
     carries the measurement and the probe asserts the deviation. */
  /* 37 -> 38 AT v4.59: `multi-target-pick-all-or-nothing`. */
  /* 38 -> 39 AT v4.60: `drx-bar-from-arsenal-unread`. */
  /* 39 holds AT v4.63: `steam-build-powcard-handwritten` was BUILT and is
     `steam-build-powcard-read` — renamed, closed, probe turned round. */
  /* 39 -> 40 AT v4.66: `layer-step-window` was built and renamed
     `play-held-on-the-stack`, and `instant-speed-plays-resolve-on-play`
     records what the table stack still collapses. */
  /* 40 -> 41 AT v4.68: `control-change-steal`, Jack Be Quick. */
  /* 41 -> 42 AT v4.71: `activation-choices-at-resolution`. */
  /* 42 holds AT v4.72: `x-cost` was BUILT and is `x-cost-declared` —
     renamed, closed, probe turned round. */
  /* 42 -> 43 AT v4.73: `crush-halving-rider` was BUILT and is
     `crush-halving-rider-read`, and `halving-reads-every-zone` records what
     both halvings stamp. */
  /* 43 holds AT v4.74: `control-change-steal` was BUILT and is
     `control-change-steal-built` — renamed, closed, probe turned round.
     43 holds AT v4.75: `spellvoid-x` was BUILT and is `spellvoid-x-read`.
     43 holds AT v4.79: `gear-sweep-timing` is `gear-filed-when-destroyed`.
     43 -> 44 AT v4.81: `auto-pitch-discard` split into `chosen-discard-asked`
     (built) and `cost-discard-auto-picked` (the cost half, stated). */
  /* 44 -> 45 AT v4.85: `activation-discard-cost-asked`, split off
     `cost-discard-auto-picked` when the activation half was built. */
  /* 45 -> 46 AT v4.89: `scorpio-lightning-attack`. */
  /* 46 -> 47 AT v4.95: `trainer-instant-doors-no-declarations`. */
  /* 47 -> 49 AT v5.03: `instant-pump-own-attack-only` and
     `attack-grant-misses-own-attack`. */
  /* 49 -> 50 AT v5.07: `played-target-partial-resolution`. */
  /* 50 -> 51 AT v5.13: `start-item-crank-unasked`. */
  /* 51 -> 52 AT v5.24: `end-phase-unless-floating-only`. */
  /* 52 -> 53 AT v5.27: `attack-power-fixed-at-declaration`. */
  /* 53 -> 54 AT v5.30: `look-named-in-shared-feed`. */
  /* 54 -> 55 AT v5.40: `soul-banish-cost-auto-picked`. */
  /* 55 -> 56 AT v5.42: `played-from-banish-files-to-banish`. */
  /* v5.59 closes `soul-banish-cost-auto-picked` and adds nothing: the count
     holds, and only the stated/closed split below moves. */
  /* 56 -> 58 AT v5.62: `trainer-no-stalemate-draw` and `no-sudden-death`, both
     `stated` (RULING (user, 2026-10-31): a match can end in a draw; sudden death
     is a future item). */
  /* v5.70 closes `trainer-instant-doors-no-declarations` and adds nothing: the
     count holds, and only the stated/closed split below moves. */
  /* v5.71 closes `end-phase-unless-floating-only` and adds nothing: the count
     holds, and only the stated/closed split below moves. */
  /* v5.72 closes `trainer-no-stalemate-draw` and adds nothing: the count holds,
     and only the stated/closed split below moves. */
  /* 58 -> 59 AT v6.42: `destroy-a-runechant-cost-unasked`, open. */
  /* 59 -> 61 AT v6.43: `zero-defence-gear-refused` and `dealt-damage-reads-attacks`, both open. */
  /* 61 -> 62 AT v6.44: `traverse-life-carries`, stated. */
  /* 62 -> 63 AT v6.47: `spectra-trigger-at-once`, stated. */
  /* v6.60 closes `dealt-damage-reads-attacks` and adds nothing. */
  /* 63 -> 64 AT v7.41: `arcane-any-target-opposing-only` (J35, stated). */
  /* 64 -> 69 AT v8.08 (P4a, CR chapter 4): `simultaneous-ko-seat-zero-first` (open), `no-agreed-draw`,
     `unprinted-game-procedures`, `inventory-outside-the-game`, `one-game-two-seats` (stated). */
  /* 69 -> 74 AT v8.09 (P4b, CR chapter 7): `chain-opens-at-the-attack-step`, `chain-time-words-unrefused`,
     `chain-link-lki-and-layer-tags`, `no-effect-puts-an-attacker-or-defender`, `one-attack-target-each` (stated). */
  /* 74 -> 85 AT v8.10 (P5a, CR chapters 5 + 9): `no-alternative-costs`, `play-permission-undeclared`,
     `effect-cost-order-fixed`, `extra-activations-one-swing`, `private-source-activation`, `layer-resolves-in-one-body`,
     `meld-resolves-once`, `meta-static-outside-the-table`, `static-kinds-the-pool-lacks`, `twin-card-one-face`,
     `split-card-names-and-pool` (stated). */
  /* 85 -> 88 AT v8.11 (P5b, the first three sections of CR chapter 6): `continuous-effects-summed`, `continuous-effects-apply-silently`,
     `properties-recomputed-on-read` (stated). */
  /* 88 -> 90 AT v8.12 (P5b2, chapter 6's replacements): `unpreventable-spares-shields`, `replacement-kinds-the-pool-prints`
     (stated). */
  /* 90 -> 91 AT v8.13 (P5b3, chapter 6's triggered effects): `triggers-resolve-in-place` (stated). */
  /* 91 -> 92 AT v8.20 (P5c, chapter 1 sections 0-4): `attack-forms-the-pool-lacks` (stated). */
  /* 92 -> 94 AT v8.21 (P5d, chapter 1 sections 5-7): `abilities-the-pool-lacks`, `modes-read-from-the-target` (stated). */
  /* 94 -> 97 AT v8.22 (P5d2, chapter 1 sections 8-11): `effect-forms-the-pool-lacks`, `events-the-pool-never-splits`,
     `state-actions-asked-where-they-happen` (stated). */
  /* 97 -> 99 AT v8.23 (P5d3, chapter 1 sections 12-15): `costs-the-pool-never-mixes`, `counters-never-diametric` (stated). */
  /* 99 -> 102 AT v8.24 (P5e, chapter 2 sections 0-7): `color-read-from-pitch`, `property-change-words`,
     `metatypes-and-monikers-outside-the-table` (stated). */
  /* 102 -> 105 AT v8.25 (P5e2, chapter 2 sections 8-15): `unmodified-pitch-and-subtypes`, `ability-layer-types`,
     `agents-read-by-type-not-trait` (stated). */
  /* 105 -> 109 AT v8.26 (P5f, chapter 3 section 0): `zone-visibility-read-from-the-zone`, `weapon-zones-are-hands`,
     `sub-cards-the-pool-never-makes` (stated), `topsy-turvy-flips-every-deck` (open; stated at v8.28 by the user's ruling). */
  /* 109 -> 110 AT v8.28 (P5f3, chapter 3 sections 10-16): `attack-queue-never-filled` (stated). */
  /* 110 -> 113 AT v8.39 (P5g1, chapter 8 sections 0-2): `demi-heroes-by-becoming`, `bow-read-from-the-loadout`,
     `keyword-events-where-asked` (stated). */
  /* 113 -> 115 AT v8.40 (P5g2, chapter 8 sections 3-4): `keywords-only-in-a-name`, `meld-at-zero` (stated). */
  /* 115 -> 126 AT v8.41 (P5g3, CR 8.5.1-8.5.19): eleven stated records, the effect forms the pool never prints. */
  /* 126 -> 127 AT v8.44 (P5g4, CR 8.5.20-8.5.31): `nothing-is-named` (stated). */
  /* 127 -> 130 AT v8.45 (P5g4b, CR 8.5.34-8.5.58): `pitch-many-never-printed`, `steal-equipped-never-printed`,
     `cheer-never-happens` (stated). */
  /* 130 -> 133 AT v8.46 (P5g4c, CR 8.5.25-8.5.52): `become-only-the-brood`, `transform-never-asked`,
     `exchange-never-printed` (stated). */
  /* 133 -> 134 AT v8.48 (P5g5, CR 8.6): `tokens-the-pool-never-makes` (stated). */
  /* 134 -> 135 AT v8.99: `action-phase-triggers-no-window` (stated), found by test/turnwatch.test.js's sweep. */
  assert.equal(Object.keys(APPROX).length, 135, "record count moved");
  /* 10 -> 12 stated AT v4.34: `ward-spend-order` (the CR gives the
     controller the order two wards apply in) and `ward-does-not-stop-
     arcane` (unchanged by that version and recorded rather than left as
     prose, because a doc claim is a test with no assertion — v3.41). */
  /* 12 -> 11 stated, 9 -> 10 closed AT v4.35: `ward-does-not-stop-arcane`
     was built one version after it was recorded and is
     `prevention-is-per-damage-type` now. Its probe turned round. */
  /* 11 -> 12 stated AT v4.36: `prevention-target-and-source`, which no
     tool here can see — the fairness sweep's three RESTRICTION-DROPPED
     checks are all about attack buffs. */
  /* 12 -> 13 stated AT v4.47: `arena-ability-policy-declines`. */
  /* 13 -> 14 AT v4.49: `steam-build-powcard-handwritten`. */
  /* 14 -> 15 AT v4.54: `chi-floating-is-a-bound`. */
  /* 15 -> 16 AT v4.59: `multi-target-pick-all-or-nothing`. What the CR says
     about a partially-legal target set is not SOURCED here — the site is
     unreachable from this sandbox and the repo carries no verbatim quote — so
     the direction is the conservative one under both readings and the record
     is what forces the decision the day somebody can check. */
  /* 16 -> 17 AT v4.60: `drx-bar-from-arsenal-unread` — the NARROWER third
     wording of the family v4.60 built. Read by the unconditional anchor it
     would bar a defence reaction from the HAND too, which is stronger than
     printed, so it refuses and the card keeps the `quotedUnread` flag. */
  /* 17 -> 16 AT v4.63: `steam-build-powcard-handwritten` was BUILT — its
     probe went RED the moment the three readers landed, which is the
     reversal a `stated` record exists to force (v4.02). */
  /* 16 -> 17 AT v4.66: `instant-speed-plays-resolve-on-play` — what the
     table stack still collapses, recorded the version it was built. */
  /* 17 -> 16 stated, 18 -> 19 closed AT v4.69: `drx-bar-from-arsenal-unread`
     was BUILT and is `drx-bar-from-arsenal-read`, its probe turned round. */
  /* 16 -> 17 AT v4.71: `activation-choices-at-resolution`. */
  /* 17 -> 18 AT v4.73: `halving-reads-every-zone`. */
  /* 18 -> 17 AT v4.75: `spellvoid-x` was BUILT and is `spellvoid-x-read`. */
  /* 17 -> 16 AT v4.77: `surge-approximated` was BUILT and is `surge-dealt-read`. */
  /* 16 -> 15 AT v4.79: `gear-sweep-timing` was BUILT and is
     `gear-filed-when-destroyed` — and its probe could never have gone red,
     because its deviation half asserted a hand-built state (v4.36). */
  /* 15 holds AT v4.81: `auto-pitch-discard` left (closed as
     `chosen-discard-asked`) and `cost-discard-auto-picked` arrived. */
  /* 15 -> 16 AT v4.95: `trainer-instant-doors-no-declarations`. */
  /* 16 -> 18 AT v5.03: `instant-pump-own-attack-only` and
     `attack-grant-misses-own-attack`. */
  /* 18 -> 19 AT v5.07: `played-target-partial-resolution`. */
  /* 19 -> 20 AT v5.11: `simultaneous-trigger-order` MEASURED — every pair
     that fires together commutes, and the two that did not were defects
     (v5.09, v5.10). */
  /* 20 -> 21 AT v5.13: `start-item-crank-unasked`, a ruling to ask. */
  /* 21 -> 22 AT v5.24: `end-phase-unless-floating-only`, the census of the
     self "unless you pay" clauses that Look Tuff's sheet started. */
  /* 22 -> 23 AT v5.27: `attack-power-fixed-at-declaration`, QUEUE item 13,
     recorded because no CR quote about an attack-proxy's power is sourced here. */
  /* 23 -> 24 AT v5.30: `look-named-in-shared-feed`, QUEUE item 15. */
  /* 24 -> 25 AT v5.40: `soul-banish-cost-auto-picked`, QUEUE v4 S8. */
  /* 25 -> 26 AT v5.42: `played-from-banish-files-to-banish`, QUEUE v4 S9. */
  /* 26 -> 25 stated AT v5.51: `played-from-banish-files-to-banish` closed. */
  /* 25 -> 24 stated AT v5.59: `soul-banish-cost-auto-picked` closed. */
  /* 24 -> 23 stated AT v5.61: `attack-grant-misses-own-attack` closed by the
     user's ruling of 2026-10-31 (V's grant includes V). */
  /* 23 -> 25 AT v5.62: `trainer-no-stalemate-draw` and `no-sudden-death`, both
     `stated` (RULING (user, 2026-10-31): a match can end in a draw; sudden death
     is a future item). */
  /* 25 -> 24 stated AT v5.70: `trainer-instant-doors-no-declarations` closed. */
  /* 24 -> 23 stated AT v5.71: `end-phase-unless-floating-only` closed — Bloodrot
     Pox's payment is asked when pitching can cover it, at both boards' end phase. */
  /* 23 -> 22 stated AT v5.72: `trainer-no-stalemate-draw` closed - the trainer's
     `setG` runs the table's `stalemateCheck`. */
  /* 22 -> 21 stated AT R9: `activation-choices-at-resolution` was built and is
     `activation-target-declared` — an ability's printed target is declared at
     activation, at both boards. */
  /* 21 -> 20 stated AT v6.00: `played-target-partial-resolution` closed — a
     target is required (RULING user 2026-11-07). */
  /* 20 -> 19 stated AT v6.02: `look-named-in-shared-feed` closed (HIDDEN HANDS H1). */
  /* 19 -> 20 AT v6.44: `traverse-life-carries` (the back face prints life "*"). */
  /* 20 -> 21 AT v6.47: `spectra-trigger-at-once` (no layer for Spectra's destroy). */
  assert.equal(n("stated"), 91, "stated count moved");   /* v8.99: + 1 (the turn watcher); v8.48: + 1 (P5g5); v8.46: + 3 (P5g4c); v8.45: + 3 (P5g4b); v8.44: + 1 (P5g4); v8.41: + 11 (P5g3); v8.40: + 2 (P5g2); v8.39: + 3 (P5g1); v8.28: + topsy-turvy-flips-every-deck (open -> stated, RULING user 2026-12-14), + attack-queue-never-filled (P5f3); v8.26: + 3 (P5f); v8.25: + 3 (P5e2); v8.24: + 3 (P5e); v8.23: + 2 (P5d3); v8.22: + 3 (P5d2); v8.21: + 2 (P5d); v8.20: - 1, `attack-power-fixed-at-declaration` closed, + 1 `attack-forms-the-pool-lacks` (P5c); v8.08: + 4, CR chapter 4; v8.09: + 5, CR chapter 7; v8.10: + 11, CR chapters 5 + 9; v8.11: + 3, CR chapter 6 (P5b); v8.12: + 2 (P5b2); v8.13: + 1 (P5b3) */
    /* v7.41: + arcane-any-target-opposing-only */
  /* 9 -> 8 open, 8 -> 9 closed AT v4.26: `trainer-fatigue-loss` was
     built. That is the reversal a `stated`/`open` record exists to force
     (v4.02) — its probe went RED the moment the gap closed, and closing
     it is a deliberate edit to this line rather than a stale sentence. */
  /* 8 -> 7 open, 10 -> 11 closed AT v4.35: `aura-ward-prevention-pool`
     was ANSWERED at v4.34 and the record survived its own version by one,
     because its probe drove nothing. */
  /* 7 -> 6 open, 12 -> 13 closed AT v4.47: the arena-ability route was
     built one version after it was recorded, and its probe went RED the
     moment the branch landed — which is the reversal an `open` record
     exists to force (v4.02). */
  /* 6 -> 7 AT v4.48: `charged-this-way-count`, and 7 -> 6 at v4.56 when it
     was BUILT — the probe went red the moment the site landed, and the
     record is `closed` with its probe turned round (v4.02). */
  /* 7 -> 8 AT v4.52: `paycost-defends-trainer-only` — found sideways
     while merging the two `payTrigger` readers, which is what a census
     of a family is for (v4.21). */
  /* 8 open holds AT v4.53: one closed (`paycost-defends-at-the-table`),
     one opened (`trainer-blocks-wall-no-defends-body`) — which is why the
     RECORD count is the one that moves and the open count does not. */
  /* 8 -> 7 AT v4.56: `charged-this-way-count` was BUILT. And the record it
     closed had a STATED REASON THAT WAS WRONG in the half it was most
     confident about — it named a missing MECHANISM for the standing grant,
     which has had a reader since v3.87, when what refused was four words of
     printed word order. Asking the engine is what corrected it (v3.69,
     v4.09), which is the second record this project has closed that way. */
  /* 7 -> 6 AT v4.57: `trainer-blocks-wall-no-defends-body` was BUILT, and
     closing it closed a SECOND defect the record did not name — the pause it
     replaced paid out of FLOATING resources only, which CR 4.4.3e makes 0 on
     the one turn that wall is ever raised. So Brothers in Arms' +2{d}, built
     at v4.53 for this exact wall, was unreachable there. Second cycle running
     in which a record's own stated reason was narrower than the defect. */
  /* 6 -> 5 AT v4.66: `layer-step-window` was BUILT and is
     `play-held-on-the-stack`, closed with its probe turned round. */
  /* 5 -> 6 AT v4.68: `control-change-steal`, recorded rather than
     half-built (HANDOFF's call). */
  /* 6 -> 5 AT v4.72: `x-cost` was BUILT — the free X is declared before
     the payment — and its probe went red the moment the mint read X. */
  /* 5 -> 4 AT v4.73: `crush-halving-rider` was BUILT. 4 -> 3 AT v4.74:
     `control-change-steal` was BUILT. */
  /* 3 -> 4 AT v4.89: `scorpio-lightning-attack`, a RULING the user owns —
     found when judge's weapon branch learned to ask a swing's gate. */
  /* 4 -> 3 AT v4.94: `cloaked-face-down-values`, CLOSED by the user's
     ruling of 2026-10-04 (statics wait for the flip). */
  /* 3 -> 2 AT v4.94: `scorpio-lightning-attack`, CLOSED by the same
     day's ruling (a resolved Lightning link still counts). */
  /* 2 -> 1 AT v5.11: `simultaneous-trigger-order` is `stated`. */
  /* 1 -> 0 AT v5.57: `cloaked-display`, the last open record, was BUILT (the
     user's ruling of 2026-07-25) and is `closed` with its probe turned round. */
  /* 0 -> 1 AT v6.42: `destroy-a-runechant-cost-unasked` — Runebleed Robe with a
     special Runechant and a token in the arena takes the token unasked. */
  /* 1 -> 3 AT v6.43: `zero-defence-gear-refused` (CR 7.3.2b: 0 is a value; both
     boards refuse a 0{d} piece, so Olde Leather Boots' +2 is unreachable) and
     `dealt-damage-reads-attacks` (Second Strike's gate reads attacks played). */
  /* 3 -> 2 AT v6.45: `zero-defence-gear-refused` is CLOSED by the user's ruling
     (a 0{d} piece may be declared, a blank may not). */
  /* 2 -> 1 AT v6.60: `dealt-damage-reads-attacks` is CLOSED (`hist.dmg`). */
  /* 1 -> 0 AT v6.66: `destroy-a-runechant-cost-unasked` is CLOSED (`boardcost`). */
  /* 0 -> 1 AT v8.08: `simultaneous-ko-seat-zero-first` (CR 4.5.4a), recorded by P4a; the fix crosses the server. */
  /* 1 -> 2 AT v8.26: + `topsy-turvy-flips-every-deck` (P5f). 2 -> 1 AT v8.28: it is STATED by the user's ruling (both decks flip). */
  assert.equal(n("open"),    1, "open count moved");
  /* 16 -> 17 AT v4.63: `steam-build-powcard-read`. 17 -> 18 AT v4.66:
     `play-held-on-the-stack`. 19 -> 20 AT v4.72: `x-cost-declared`.
     20 -> 21 AT v4.73: `crush-halving-rider-read`. 21 -> 22 AT v4.74:
     `control-change-steal-built`. 22 -> 23 AT v4.75: `spellvoid-x-read`.
     23 -> 24 AT v4.77: `surge-dealt-read`. 24 -> 25 AT v4.79:
     `gear-filed-when-destroyed`. 25 -> 26 AT v4.81: `chosen-discard-asked`. */
  /* 26 -> 27 AT v4.85: `activation-discard-cost-asked`, built. */
  /* 27 -> 28 AT v4.94: `cloaked-face-down-values`. */
  /* 29 -> 30 closed AT v5.51: `played-from-banish-files-to-banish`. */
  /* 30 -> 31 closed AT v5.57: `cloaked-display`. */
  /* 31 -> 32 closed AT v5.59: `soul-banish-cost-auto-picked`. */
  /* 32 -> 33 closed AT v5.61: `attack-grant-misses-own-attack`. */
  /* 33 -> 34 closed AT v5.70: `trainer-instant-doors-no-declarations`. */
  /* 34 -> 35 closed AT v5.71: `end-phase-unless-floating-only`. */
  /* 35 -> 36 closed AT v5.72: `trainer-no-stalemate-draw`. */
  /* 36 -> 37 closed AT R9: `activation-target-declared`. */
  /* 37 -> 38 closed AT v6.00: `played-target-partial-resolution`. */
  /* 38 -> 39 closed AT v6.02: `look-named-in-shared-feed`. */
  /* 39 -> 40 closed AT v6.45: `zero-defence-gear-refused`. */
  /* 40 -> 41 closed AT v6.60: `dealt-damage-reads-attacks`. */
  /* 41 -> 42 closed AT v6.66: `destroy-a-runechant-cost-unasked`. */
  assert.equal(n("closed"), 43, "closed count moved");   /* v8.20: + `attack-power-fixed-at-declaration` (CR 1.4.3d) */
});

/* ============================================================
   A. THE RULES MACHINE
   ============================================================ */

/* CR 7.1.2 — an attack should sit on the STACK as a layer before it
   becomes a chain link. Here it goes straight onto the chain, so the
   observable is that nothing is ever on `stack` while a link exists. */
/* BUILT AT v4.53, AND THE PROBE IS TURNED ROUND. It was `open` at v4.52
   and asserted the DEVIATION — that `effects.js` had no `defends` site —
   which is exactly what made closing it a deliberate edit here rather
   than a stale sentence (v4.02). `closed` now, so it asserts the thing is
   BUILT and goes red if it regresses. */
probe("chi-floating-is-a-bound", () => {
  /* THE PREMISE THE RECORD RESTS ON, MEASURED RATHER THAN ASSERTED IN
     PROSE (v3.41): one claimant, and it is Once per Turn. */
  const pool = require("../data/pool.js");
  const prints = pool.filter(r => /\{c\}/.test(require("../engine/cards.js").plainText(r)));
  assert.deepEqual([...new Set(prints.map(r => r.name))], ["Enigma"],
    "a second {c} cost makes the bound reachable — close the record or bank the count");
  assert.ok(/Once per Turn Instant - \{c\}\{c\}\{c\}/.test(require("../engine/cards.js").plainText(prints[0])),
    "…and the once-per-turn limit is what stops a second payment inside one turn");

  /* THE DEVIATION, DRIVEN. Spend the Chi, then raise the pool with an
     ordinary card: the bound reads the new points as Chi. A `sd.chi`
     field would answer 0 here, which is what turns this record round. */
  H.db();
  const chi  = Object.assign({}, H.card("Inner Chi", 3), {uid: 7701});
  const blue = Object.assign({}, H.card("Unmovable", 3), {uid: 7702});
  const spent = {res: 0, pitch: [chi]};
  assert.equal(PR.chiFloating(spent), 0, "with the pool empty the bound is right");
  const refilled = {res: 3, pitch: [chi, blue]};
  assert.equal(PR.chiFloating(refilled), 3,
    "AND HERE IT OVER-REPORTS: the three points came from the blue card, and " +
    "the bound cannot tell, because the exact answer depends on the ORDER of " +
    "the spends and neither zone records it");
});

probe("paycost-defends-at-the-table", () => {
  /* THE PREMISE, DRIVEN: a real pool record emits the trigger. */
  PR.fxReset();
  const bia = PR.fxParse(H.card("Brothers in Arms", 1));
  assert.equal(bia.tier, "full", "the clause IS consumed — which is why coverage could not see this");
  assert.deepEqual(bia.payCost,
    {cost: 1, taps: false, ops: [["defBuff", 2]], trigger: "defends"});
  PR.fxReset();

  /* THE TABLE HAS THE ROUTE, DRIVEN END TO END through the shared body —
     the sheet, the charge, and the number reaching what the card is
     WORTH at the wall. A source scan cannot tell a live render from a
     dead one (v4.00), and this is the half that was missing. */
  const card = Object.assign({}, H.card("Brothers in Arms", 1), {uid: 3301});
  const atk  = Object.assign({}, H.card("Raging Onslaught", 1), {uid: 3302});
  const g0 = H.state({res: 9, ap: 1},
    {hp: 20, res: 5, hand: [card], blockH: [3301], deck: [{uid: 3310, name: "F"}]},
    {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
  const g = Object.assign({}, g0, {
    pend: {card: atk, by: 0, total: atk.power, ga: false, ops: [], onHit: [],
           _qCtx: {from: "hand", atk: true}},
    stack: [{k: "atk", label: "x"}]});
  let n = J.withEffects(g, (fx, st) => ({game: fx.afterDefenders(st, [card], [])})).game;
  assert.ok(n.prompt, "the sheet opens off the declared wall at the table");
  assert.equal(n.prompt.side, 1, "addressed to the DEFENDER");
  const printed = E.defendValue(n.sides[1], card, {});
  n = J.reduce(n, {t: "promptChoose", choice: "pay"}, 1).state;
  n = J.reduce(n, {t: "promptConfirm"}, 1).state;
  assert.equal(n.sides[1].res, 4, "the printed cost is charged");
  assert.equal(E.defendValue(n.sides[1], card, {}) - printed, 2,
    "and the +{d} reaches `defendValue`, which is the one reader both walls use");

  /* AND THE TRAINER'S OWN PAUSE IS GONE (v4.57). This used to assert the
     opposite — that `index.html` kept its own `defends` scan and its own
     `mode: "defpay"` — which was true and was the OTHER gap:
     `trainer-blocks-wall-no-defends-body`, one wall over. Both walls call
     `effects.defendsTriggers` now and both sheets are the shared one, so
     the trainer has no private copy of either. See `test/defwall.test.js`. */
  /* COMMENTS STRIPPED. Both of these read the RAW source in their first
     draft and both PASSED-then-FAILED on prose: the note recording the
     retirement names `mode: "defpay"` in as many words, so a raw scan
     reports the pause still there. v4.27's own defect, inside this probe,
     and the control is routed through the scan rather than sitting beside
     it (v4.32). */
  const bare = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/[^\n]*/gm, "");
  const ctl = "/* " + "defpay" + " */";
  assert.equal(bare("x " + ctl + " y").indexOf("defpay"), -1, "the stripper works");
  const live = bare(HTML);
  assert.ok(!/px\.trigger\s*===\s*"defends"/.test(live),
    "no hand-rolled defends scan survives in the trainer");
  assert.ok(!/mode:\s*"defpay"/.test(live),
    "…and no private pause either — the queue carries all four families");

  /* THE DESTROY VERB IS STILL WITHHELD, AND ON PURPOSE. Measured: no pool
     record prints a `defends` payCost carrying `destroySelf`, and
     `applyAnswer` resolves a `destroyUid` against the GEAR and the ARENA
     — a card in the HAND wall would pay nothing. Vocabulary with no
     claimant is dead rules code that reads like a rule (v4.52). */
  assert.ok(PR.OFFER_TRIGGERS.indexOf("defends") < 0,
    "the destroy cost verb stays away from this trigger until a record prints one");
});

/* THE TRAINER HAS TWO WALLS AND ONE OF THEM REACHES NO SHARED `defends`
   BODY (v4.53). An `open` record, so the probe asserts the DEVIATION: it
   goes red the day `takeIt` reaches `afterDefenders`, which is what forces
   the record to be deleted rather than left to rot (v4.02). */
probe("trainer-blocks-wall-no-defends-body", () => {
  /* TURNED ROUND AT v4.57. It used to assert the DEVIATION — that `takeIt`
     never reached `afterDefenders` — and it went RED the moment the site
     landed, which is exactly what an `open` record's probe is for (v4.02).
     `closed` now, so it asserts the thing is BUILT.

     THE PREMISE STAYS DRIVEN: two pool families emit a `defends` trigger
     that is NOT the payCost the trainer's old scan handled. */
  const pool = require("../data/pool.js");
  const arr = Array.isArray(pool) ? pool : (pool.cards || Object.values(pool));
  const orphan = new Set();
  for(const c of arr){
    PR.fxReset();
    const fx = PR.fxParse({name: c.name, pitch: +(c.pitch || 0), tt: c.type_text || "",
      ty: c.types || [], tx: c.functional_text || "", kw: c.card_keywords || [],
      cost: c.cost, power: c.power, def: c.defense});
    for(const k of ["optCost", "millCost"])
      if(fx[k] && fx[k].trigger === "defends") orphan.add(c.name);
  }
  PR.fxReset();
  /* + Corrupted Crown AT v6.46: an EQUIPMENT optCost "defends" offer (v6.40), dealt now. The
     trainer hands its declared gear to the same body (`takeIt` passes `blockG`'s pieces as the
     `gearWall`), so the Crown reaches it on both boards. */
  assert.deepEqual([...orphan].sort(), ["Corrupted Crown", "Crash and Bash", "Washed Up Wave"],
    "the families that could not reach the player-blocks wall before v4.57");

  /* THE BUILD. Bounded at the next same-indent declaration, never by a byte
     count — a bound too WIDE hides findings and one too NARROW invents them
     (v4.05), and this probe's own first draft used `i + 6000`, which
     swallowed `confirmDefPay` and reported the deviation closed. */
  const i = HTML.indexOf("const takeIt = () => setG");
  assert.ok(i > 0, "takeIt moved — re-anchor this probe");
  const j = HTML.indexOf("\n  const ", i + 10);
  assert.ok(j > i, "the next declaration moved — re-anchor this probe");
  /* COMMENTS STRIPPED, WITH THE STRIPPER'S CONTROL ROUTED THROUGH THE SCAN
     (v4.27, v4.32). This body's prose names the shared function, so a raw
     scan would pass on the strength of a sentence rather than a call. The
     control is built by CONCATENATION, because written as a literal it would
     appear in THIS file rather than in the one being scanned. */
  const strip = t => t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/[^\n]*/gm, "");
  const ctrl = "/* " + "defendsTriggers" + " */";
  assert.equal(strip("x " + ctrl + " y").indexOf("defendsTriggers"), -1,
    "the stripper works, proved through the scan rather than beside it");
  const body = strip(HTML.slice(i, j));
  assert.match(body, /_EFX\.defendsTriggers\(s, actorOf\(s\),/,
    "the block wall calls the ONE body, naming its OWN seat as the defender");
  assert.ok(!/trigger\s*===\s*"defends"/.test(body),
    "and keeps no private scan — that copy is what made the other three families a gap");
  /* AND THE PAUSE IS THE HALF THIS RECORD SAID WOULD COST A CONTROL-FLOW
     CHANGE. It was right; the change is `_wallPending`, which generalises
     `defpay`'s private pause to the whole queue. */
  assert.match(body, /return openPrompt\(\{\.\.\.dt\.game, _wallPending: true\}\);/,
    "a queued sheet holds the wall until it is answered");
  /* AGAINST THE STRIPPED SOURCE, for the reason two lines of this file's own
     prose demonstrate: the note recording the retirement names the function. */
  assert.ok(!strip(HTML).includes("confirmDefPay"),
    "…and the family-specific pause it replaces is gone");
});

/* BUILT AT v4.66, AND THE PROBE IS TURNED ROUND. It was `layer-step-window`,
   `open`, and asserted the DEVIATION — one action took the step from `layer`
   to `attack` with nothing on the stack. It stayed green through the build
   because its fixture (an opening hand) held no instant-speed answer, and a
   window nobody can use resolves at once: CR-identical, and invisible to that
   probe. What tells the two engines apart is a seat that CAN answer. */
const stackTable = (defHand) => {
  H.db();
  const c = (nm, p, uid) => ({...H.card(nm, p), uid});
  return {...H.state({res: 9, ap: 1, hand: [c("Raging Onslaught", 1, "atk")]},
                     {res: 9, hand: defHand.map((x, i) => c(x[0], x[1], "d" + i))},
                     {turn: 3, actor: 0, turnPlayer: 0}),
          phase: "action", step: "layer", priority: 0, passed: [false, false],
          stack: [], chain: [], chainCards: []};
};
probe("play-held-on-the-stack", () => {
  let n = J.reduce(stackTable([["Oasis Respite", 1]]), {t: "play", uid: "atk", from: "hand"}, 0).state;
  const top = (n.stack || [])[n.stack.length - 1];
  assert.ok(top && top.k === "play" && top.card.uid === "atk",
    "an attack the defender could answer went straight to the chain — the layer step regressed");
  assert.equal((n.chainCards || []).length, 0, "…and it is not a chain link yet");
  assert.ok(!n.sides[0].hand.some(x => x.uid === "atk"), "…and it has left the hand for the stack");
  /* THE WINDOW IS REAL: the defender answers BEFORE it resolves. */
  n = J.reduce(n, {t: "pass"}, 0).state;
  assert.equal(n.priority, 1, "the defender never got priority over the waiting card");
  assert.equal(J.legal(n, {t: "play", uid: "d0", from: "hand"}, 1), null,
    "the defender's instant is not playable in the window");
  /* CONTROL: with nothing to answer it, it resolves at once — the one
     outcome a window nobody can use has. */
  const quiet = J.reduce(stackTable([]), {t: "play", uid: "atk", from: "hand"}, 0).state;
  assert.equal(quiet.step, "attack", "an unanswerable play waited anyway");
  assert.deepEqual(quiet.stack || [], []);
});

/* THE HALVES STILL COLLAPSED (v4.66). An instant resolves on the spot, so
   the probe plays one while the other seat holds an instant-speed answer
   and finds nothing on the stack afterwards. The day instants are held,
   this goes red and the record must move. */
probe("instant-speed-plays-resolve-on-play", () => {
  const g = stackTable([["Oasis Respite", 1]]);
  const c = {...H.card("Oasis Respite", 1), uid: "mine"};
  const g2 = J.put(g, 0, s => ({...s, hand: [c, ...s.hand]}));
  const out = J.reduce(g2, {t: "play", uid: "mine", from: "hand"}, 0);
  assert.equal(out.error, null, "fixture: the instant was refused — " + out.error);
  assert.deepEqual(out.state.stack || [], [],
    "an INSTANT now rests on the stack — the response-to-a-response half is built " +
    "and the record must move");
});

/* THE POOL'S ONLY CONTROL CHANGE (v4.68). Driven: Jack Be Quick hits a
   hero whose side holds an ally, and the ally is still theirs afterwards.
   The day the steal is built this goes red and the record must move. */
/* BUILT AT v4.74, AND THE PROBE IS TURNED ROUND — it asserted the ally
   stayed with its controller, and went red the moment the steal landed.
   It now drives the whole CYCLE the record named as the hard part: the
   ally crosses UNTAPPED, owned by the other seat, and goes home at the end
   of the action phase. */
probe("control-change-steal-built", () => {
  H.db();
  const c = (nm, p, uid) => ({...H.card(nm, p), uid});
  const ally = {...c("Swabbie", 2, "al"), life: 3};
  let g = {...H.state({res: 9, ap: 1, hand: [c("Jack Be Quick", 1, "jbq")]},
                      {hand: [], board: [{card: ally, kind: "ally", spent: true, uid: "al", life: 3}]},
                      {turn: 3, actor: 0, turnPlayer: 0}),
           phase: "action", step: "layer", priority: 0, passed: [false, false],
           stack: [], chain: [], chainCards: []};
  const hp = g.sides[1].hp;
  let n = H.drain(J.reduce(g, {t: "play", uid: "jbq", from: "hand"}, 0).state);
  for(let i = 0; i < 20 && n.step !== "resolution" && n.priority != null; i++){
    if(n.prompt){ n = J.reduce(n, J.autoAnswer(n), n.prompt.side || 0).state; continue; }
    n = J.reduce(n, {t: "pass"}, n.priority).state;
  }
  assert.ok(n.sides[1].hp < hp, "fixture: Jack Be Quick never HIT the hero, so its clause was never reached");
  const took = n.sides[0].board.find(b => b.uid === "al");
  assert.ok(took, "the ally never reached the thief's board");
  assert.equal(took.owner, 1, "the stolen entry does not say who OWNS it");
  assert.equal(took.spent, false, "\"{u} an ally they control\" — it crossed tapped");
  assert.ok(!n.sides[1].board.some(b => b.uid === "al"), "…and it is still on its owner's board too");
  const home = E.beginEndPhase(n, 0).game;
  assert.ok(home.sides[1].board.some(b => b.uid === "al" && b.owner == null),
    "the end of the action phase did not hand it back");
});

/* CR 4.1.8a hands the order of simultaneous triggers to the turn-player,
   and no sheet asks. STATED since v5.11: measured over every event, every
   pair that fires together commutes, and the two that did not were defects
   that are fixed (v5.09, v5.10) — see the record.

   THE MEASUREMENT IS THE PROBE. Which triggers can share an event is a fact
   about the PARSE, so the census below reads it: for each precon, every
   event with two or more trigger sources (cards, the tokens they make and
   the hero's own passives). The pool is frozen by the Dawnblade format, so
   this moves only when the PARSER moves — which is exactly when the order
   has to be measured again. It is an UPPER BOUND: a card's own "when this
   attacks" never shares its attack with another card's, and the census
   lists them together anyway, because pinning a narrower claim would be a
   claim this file cannot drive. */
function trigEvents(c){
  const fx = PR.fxParse(c), ev = [];
  for(const r of ((fx.atkTrigger || {}).on || [])) ev.push("play:" + r);
  if((fx.onAtk || []).length || (fx.onAtkHero || []).length) ev.push("attacks");
  const T = {attacks: "attacks", hits: "hit", defends: "defends", play: "play:self",
             entersLeaves: "enterLeave", weaponHit: "hit", selfHitHero: "hit",
             discardRandom: "discard", playAura: "play:aura", allyDiesOrPhantasm: "death"};
  for(const k of ["optCost", "payCost", "millCost"])
    if(fx[k] && fx[k].trigger) ev.push(T[fx[k].trigger] || ("?" + fx[k].trigger));
  if(fx.clash || (fx.conds || []).some(x => x && x.alsoDef)) ev.push("defends");
  if((fx.onHit || []).length || (fx.onHitHero || []).length || (fx.condOnHit || []).length
     || fx.crush || fx.hitWatch || fx.hitCounter) ev.push("hit");
  if(fx.boostBanish) ev.push("boost");
  if(fx.ctrTick) ev.push(fx.ctrTick.on === "boost" ? "boost" : "play:" + fx.ctrTick.on);
  if((fx.onLeave || []).length || (fx.condOnLeave || []).length || (fx.onDestroy || []).length) ev.push("leave");
  if((fx.onDeath || []).length) ev.push("death");
  if((fx.arsenalUp || []).length || fx.arsUpDeck || (fx.deckFaceUp || []).length) ev.push("faceUp");
  if(fx.chargeSoul) ev.push("charge");
  if(fx.handWipe || fx.rustDestroy || fx.wipePowIfIdle) ev.push("end");
  /* a DELAYED on-hit ("the next time you hit") is a hit trigger too */
  let delayed = false;
  const walk = v => { if(Array.isArray(v)){ if(v[0] === "hitNext") delayed = true; v.forEach(walk); }
                      else if(v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(fx); if(delayed) ev.push("hit");
  const sd = (fx.ops || []).find(o => o[0] === "selfDestruct");
  if(sd) ev.push(sd[1] === "end" ? "end" : sd[1] === "turn" ? "start" : "sd:" + sd[1]);
  return [...new Set(ev)];
}
/* The hero passives that TRIGGER, and on what. A static (a discount, a
   halving, a pregame placement) shares no event and is left out. */
const PASSIVE_EVENTS = {mightOnFirst6Discard: ["discard"], weaponRefresh: ["hit"],
  earthOnFirstHeroDmg: ["hit"], lightningOnSecondNonAtk: ["play:nonAtk"],
  viseraiPassive: ["play:atk", "play:nonAtk"], iceFrostbite: ["play:oppTurn"],
  energyOnOpt: ["opt"], lyathBoo: ["boo"], becomeAgent: ["end"], returnToBrood: ["end"],
  /* v6.46: Viserai, Between Worlds ("whenever you create 1 or more Runechants") and his back face
     ("at the beginning of each end phase … you may traverse"; the census builds the FRONT, so this
     one is listed for the day a deck starts on a face that prints it). */
  runeBanish: ["runeMade"], endTraverse: ["end"],
  /* v6.47 (unreleased): Prism, Advent of Thrones, "whenever a card with Herald in its name is put
     into your soul during an action phase" — listed for the day she opens. */
  soulNamedTrig: ["soulPut"]};
function trigCensus(){
  const db = tdb(), W2 = X.loadData(), out = {};
  for(const h of W2.HEROES){
    const b = BL.buildSideDefault(h, G.parseDeck(W2.DECKS[h.k]), db, H.RNG.make("census"), {n: 0}).b;
    const recs = W2.DECKS[h.k].split("\n").filter(Boolean).map(l => l.split("|"))
      .map(([, nm, p]) => C.resolveEntry(db, {name: nm, p: +p || 0, code: null, q: 1})).filter(Boolean);
    const toks = new Set();
    const walk = v => { if(Array.isArray(v)){ if(v[0] === "token" && typeof v[1] === "string") toks.add(v[1]);
                          if(v[0] === "rune") toks.add("runechant"); v.forEach(walk); }
                        else if(v && typeof v === "object") Object.values(v).forEach(walk); };
    for(const c of recs) walk(PR.fxParse(c));
    for(const k of Object.keys(PASSIVE_EVENTS)) if(typeof b[k] === "string" && b[k]) toks.add(b[k].toLowerCase());
    const hero = recs.find(c => (c.ty || []).indexOf("Hero") >= 0);
    for(const m of String((hero && hero.tx) || "").matchAll(/create an? ([A-Z][\w']*(?: [A-Z][\w']*)*) token/g))
      toks.add(m[1].toLowerCase());
    for(const t of toks){ const tc = C.resolveEntry(db, {name: t, p: 0, code: null, q: 1}); if(tc) recs.push(tc); }
    const srcs = {};
    for(const c of recs) for(const e of trigEvents(c)) (srcs[e] = srcs[e] || new Set()).add(c.dbName || c.name);
    for(const [k, evs] of Object.entries(PASSIVE_EVENTS))
      if(b[k]) for(const e of evs) (srcs[e] = srcs[e] || new Set()).add("hero:" + k);
    for(const [e, set] of Object.entries(srcs)) if(set.size >= 2) (out[e] = out[e] || {})[h.k] = [...set].sort();
  }
  const flat = {};
  for(const e of Object.keys(out).sort())
    flat[e] = Object.fromEntries(Object.keys(out[e]).sort().map(k => [k, out[e][k]]));
  return flat;
}
probe("simultaneous-trigger-order", () => {
  /* THE DEVIATION: there is no mechanism to ASK. `buildPrompt` has no
     ordering variant, so a caller that wanted one gets null, and the end
     phase's order is one fixed description. */
  const g = H.state({hand:[], deck:[]}, {});
  assert.equal(PM.buildPrompt(g, {tag:"trigorder", side:0, options:[1,2]}), null,
    "an ordering prompt now builds — CR 4.1.8a and CR 6.6.6b are BUILD-ABLE and the record must move");
  const a = E.beginEndPhase(H.state({hand:[{uid:1,name:"X",tt:"Generic Action",ty:["Generic","Action"],tx:"",kw:[]}]}, {}), 0);
  const b = E.beginEndPhase(H.state({hand:[{uid:1,name:"X",tt:"Generic Action",ty:["Generic","Action"],tx:"",kw:[]}]}, {}), 0);
  assert.deepEqual(a.msgs, b.msgs, "the end-phase order is no longer deterministic");
  /* THE MEASUREMENT: which triggers can share an event, per precon. A
     source arriving or leaving here is a parser change that can make an
     order observable — re-run the trace (CHANGELOG v5.09-v5.11) before
     moving this pin. */
  /* v6.46: Viserai, Between Worlds opened; his deck adds five event rows (Runechants and the special
     Runechants on an attack, three attack triggers (Murmuring Gloomblade's
     "attacks or hits" is one of them since this version's fix), six on-hit sources, and the two special Runechants
     again under "leave" and "start", which they destroy themselves at), all ordered by the same
     fixed rule as every other pair. Read before repinning. */
  /* v6.47: Prism opened; six Heralds put themselves into her soul ON HIT (one attack hits at a time, and
     her Herald-to-soul search is a CONSEQUENCE of that, not a simultaneous trigger), and two phantasm
     cards trigger on LEAVE (Phantasmal Haze, Wave of Reality: different objects, the same fixed rule). */
  assert.deepEqual(trigCensus(), {
    "attacks": {"arakni": ["Hyper Inflation", "Pick Up the Point"], "briar": ["Jack Be Quick", "Path of Same Ends"], "gravy": ["Golden Tipple", "Jittery Bones"], "viserai": ["Runic Fellingsong", "Spellblade Assault", "Vexing Malice"], "viseraibw": ["Embrace Ursur", "Murmuring Gloomblade", "Vexing Malice"]},
    "boost": {"dash": ["Big Bertha", "Crankshaft", "Hyper Driver"]},
    "defends": {"bravo": ["Clash of Vigor", "Crash and Bash"], "iyslander": ["Brothers in Arms", "Fyendal's Fighting Spirit"], "kayo": ["Clash of Agility", "Clash of Might", "Test of Might"], "lyath": ["Brothers in Arms", "Full of Bravado", "Stonewall Impasse"]},
    "discard": {"kayo": ["Beaten Trackers", "hero:mightOnFirst6Discard"]},
    "end": {"arakni": ["Bloodrot Pox", "Frailty", "Inertia", "hero:becomeAgent"], "azalea": ["Bloodrot Pox", "Frailty", "Inertia"]},
    "faceUp": {"azalea": ["Crow's Nest", "Dry Powder Shot", "Entangling Shot", "Ridge Rider Shot", "Spire Sniping", "Swift Shot"]},
    "hit": {"arakni": ["Art of Desire: Body", "Art of Desire: Mind", "Infect", "Mark of the Black Widow", "Mark of the Funnel Web", "Mark of the Huntsman", "Mark the Prey", "Scar Tissue", "Spike with Bloodrot"], "azalea": ["Bolt'n' Shot", "Drill Shot", "Infecting Shot", "Searing Shot"], "boltyn": ["Banneret of Salvation", "Bolt of Courage", "Engulfing Light", "Illuminate", "Light the Way", "Snatch"], "bravo": ["Boulder Drop", "Buckling Blow", "Cartilage Crush", "Chokeslam", "Crush the Weak", "Debilitate", "Disable", "Fault Line", "Flatten the Field"], "briar": ["Burn Up // Shock", "Jack Be Quick", "Rush of Power", "Scorpio, Comet Tail", "Snatch", "Static Shock", "hero:earthOnFirstHeroDmg"], "dash": ["Boom Grenade", "Under Loop"], "dorinthea": ["Dawnblade", "Refraction Bolters", "Wreck Havoc", "hero:weaponRefresh"], "fai": ["Hot on Their Heels", "Mounting Anger", "Rising Resentment", "Snatch"], "lyath": ["Goon Beatdown", "Goon Tactics", "Short Shrift", "Walk in My Shoes", "Wee Wrecking Ball"], "prism": ["Herald of Hope", "Herald of Judgment", "Herald of Protection", "Herald of Ravages", "Herald of Triumph", "Wartune Herald"], "viseraibw": ["Cullingsong Gloomblade", "Galaxxi Black", "Murmuring Gloomblade", "Plundersong Gloomblade", "Seven Sin Nebula", "Vexing Gloomblade"]},
    "leave": {"enigma": ["Phantasmal Haze", "Waning Vengeance"], "lyath": ["Act of Glory", "Booze!", "Edge of Their Seats", "Tension in the Air"], "prism": ["Phantasmal Haze", "Wave of Reality"], "viseraibw": ["Runechant of Lust", "Runechant of Sloth"]},
    "play:atk": {"briar": ["Embodiment of Lightning", "Runechant"], "viserai": ["Runechant", "hero:viseraiPassive"], "viseraibw": ["Runechant", "Runechant of Lust", "Runechant of Sloth"]},
    "play:weapon": {"boltyn": ["Courage", "Flurry"]},
    "start": {"dorinthea": ["Agility", "Vigor"], "kayo": ["Agility", "Might", "Vigor"], "lyath": ["Booze!", "Confidence", "Might"], "viseraibw": ["Runechant of Lust", "Runechant of Sloth"]}
  }, "a trigger source arrived or left — measure the order again before re-pinning");
});

/* Dash's pregame Boom Grenade carries its counter (so a crank COULD be
   offered) and nothing asks. The day a sheet opens before turn one, the
   ruling has been built and the record must move. */
probe("start-item-crank-unasked", () => {
  const W2 = X.loadData(), db = tdb(); J.setDb(db);
  const hero = k => W2.HEROES.find(h => h.k === k), ctr = {n: 0};
  let rng = H.RNG.make("s2");
  const b0 = BL.buildSideDefault(hero("dash"), G.parseDeck(W2.DECKS.dash), db, rng, ctr); rng = b0.rng;
  const b1 = BL.buildSideDefault(hero("lyath"), G.parseDeck(W2.DECKS.lyath), db, rng, ctr); rng = b1.rng;
  const g = J.newMatch({builds: [b0.b, b1.b], names: ["Dash", "Lyath"], heroKeys: ["dash", "lyath"],
                        rng, first: 0, tokSeq: ctr.n});
  const b = g.sides[0].board[0];
  assert.equal(b && b.card.name, "Boom Grenade", "fixture: seed s2 must deal the Grenade");
  assert.equal((g.sides[0].counters[b.uid] || {}).steam, 1, "fixture: the counter crank would spend is there");
  assert.ok(!g.prompt && !(g.promptQ || []).length,
    "a crank sheet opens at game start — the ruling was built and the record must move");
});

/* Bloodrot's "unless you pay" reads floating resources only. DRIVEN: 0
   floating and three blues in hand, and the damage lands with the hand
   untouched. The day it asks or pitches, the record must move. */
/* QUEUE item 13. A REAL Enigma table, a Cosmo-armed Spectral Shield
   attacking, and a counter landing on it after the declaration: the
   permanent carries it, the open attack does not. The control is the same
   swing declared WITH the counter already on, so the fixture can tell. */
probe("attack-power-fixed-at-declaration", () => {
  const B = require("../engine/build.js"), G = require("../engine/game.js"),
        RNG = require("../engine/rng.js");
  H.db();
  const set = (g, f) => { const sides = g.sides.slice(); sides[0] = f(sides[0]); return {...g, sides}; };
  const mk = ctr => {
    const Wd = X.loadData(), c = {n: 0};
    let rng = RNG.make("approx-pow");
    const h0 = Wd.HEROES.find(x => x.k === "enigma"), h1 = Wd.HEROES.find(x => x.k === "kayo");
    const b0 = B.buildSideDefault(h0, G.parseDeck(Wd.DECKS.enigma), H.db(), rng, c); rng = b0.rng;
    const b1 = B.buildSideDefault(h1, G.parseDeck(Wd.DECKS.kayo), H.db(), rng, c); rng = b1.rng;
    let g = J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k],
                        rng, first: 0, tokSeq: c.n});
    g = J.withEffects(g, (fx, n) => ({game: fx.runOps(n, [["token", "Spectral Shield", 1, "self"]], "probe")})).game;
    const sh = g.sides[0].board.find(e => /Spectral Shield/.test(e.card.name));
    g = set(g, sd => ({...sd, res: 9, hand: [], counters: ctr ? {[sh.uid]: {pow: ctr}} : {}}));
    const r = J.reduce(g, {t: "activate", uid: sh.uid}, 0);
    assert.equal(r.error, null, r.error);
    return {g: r.state, uid: sh.uid};
  };
  const plain = mk(0), armed = mk(2);
  assert.equal(armed.g.pend.total, plain.g.pend.total + 2,
    "fixture: counters on the aura AT declaration do reach the attack");
  const late = set(plain.g, sd => ({...sd, counters: {[plain.uid]: {pow: 2}}}));
  const pumped = J.withEffects(late, (fx, s2) => fx.linkPumps(s2, {defenders: 0, handBlockers: 0}));
  assert.equal(pumped.total, plain.g.pend.total + 2,
    "a counter put on the aura after the declaration does not reach the attack (CR 1.4.3d)");
  const both = set(armed.g, sd => ({...sd, counters: {[armed.uid]: {pow: 3}}}));
  const pb = J.withEffects(both, (fx, s2) => fx.linkPumps(s2, {defenders: 0, handBlockers: 0}));
  assert.equal(pb.total, armed.g.pend.total + 1, "a counter there at the declaration is counted twice, or the late one lost");
});

/* QUEUE item 15, CLOSED AT v6.02 (HIDDEN HANDS H1) — the probe is turned
   round. A LOOK is its own reading of the reveal op: `revealed` carries `_to`
   (the seat that looked) and the one line naming the card is tagged for that
   seat (`feedTo`). Every untagged line, the ones both seats read, is silent
   about the card. The line text IS the observable here: the leak is prose. */
probe("look-named-in-shared-feed", () => {
  const fx = PR.fxParse(one("Compass of Sunken Depths"));
  const look = PR.classifyClause("Look at the top card of your deck.");
  assert.deepEqual(look && look.ops, [["reveal", 1, "look"]], "a look is read as a private look");
  const top = {uid: "tp", name: "Hidden Probe", pitch: 2, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""};
  const g = H.state({name: "Gravy", deck: [top]}, {name: "Bob"});
  const n = H.runOps(g, look.ops, "Compass of Sunken Depths");
  assert.equal(n.sides[0].deck[0].uid, "tp", "the card stays on top");
  assert.equal(n.revealed && n.revealed._to, 0, "the look is addressed to the seat that looked");
  const fresh = n.feed.slice((g.feed || []).length), at = (g.feed || []).length, to = n.feedTo || {};
  const shared = fresh.filter((l, i) => to[at + i] == null).join(" | ");
  const mine = fresh.filter((l, i) => to[at + i] === 0).join(" | ");
  assert.doesNotMatch(shared, /Hidden Probe/, "no line both seats read names the card");
  assert.match(mine, /Hidden Probe/, "the seat that looked is told what it saw");
  assert.ok(fx, "and Compass parses");
});

/* QUEUE v4 S9, TURNED ROUND AT v5.51 (RULING, user, 2026-10-31). DRIVEN:
   Crouching Tiger is minted into banish and played at the table. It is
   ephemeral, so it ceases to exist: not in banish, not in the graveyard. */
probe("played-from-banish-files-to-banish", () => {
  H.db();
  let g = H.state({res: 9, ap: 1, hand: []}, {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  g.builds = [{}, {}];
  g = H.runOps(g, [["mkBanish", "crouching tiger"]], "Pouncing Paws");
  const u = g.sides[0].banish[0].uid;
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  g = J.reduce(g, {t: "play", uid: u, from: "banish"}, 0).state;
  for(let i = 0; i < 40 && (g.pend || g.step !== "layer" || g.priority !== 0); i++) g = H.move(g);
  assert.ok(!g.sides[0].banish.some(c => c.uid === u), "it no longer files back into banish");
  assert.ok(!g.sides[0].grave.some(c => c.uid === u), "an ephemeral card ceases to exist, graveyard included");
});

/* CLOSED AT v5.59 — the probe is turned round. It asserted that Boltyn's
   ability took the FRONT of a two-card soul and nothing asked which, and it
   asserts the seat is ASKED now, through `reduce` (the table's door; the
   question is a judge pending and `execute` alone never asks). The card
   still lands in the banished zone (v5.40), and test/soulcost.test.js
   drives the choice, the exactly-enough case, the AI and the trainer. */
probe("soul-banish-cost-auto-picked", () => {
  /* DRIVEN: two cards in the soul and Boltyn's ability, activated at the
     table in the reaction step of a pumped attack. */
  const W = require("./helpers/extract.js").loadData();
  const b = require("../engine/build.js").buildSide(W.HEROES.find(x => x.k === "boltyn"),
    require("../engine/game.js").parseDeck(W.DECKS.boltyn), H.db(), {},
    require("../engine/rng.js").make("approx-soul"), {n: 0}).b;
  const mk = (uid, p) => ({uid, name: "Soul " + uid, pitch: p, tt: "Light Action", ty: ["Light", "Action"], tx: "", kw: []});
  const atk = Object.assign({}, H.card("Brutal Assault", 1), {uid: "sa"});
  let g = H.state({hand: [atk], res: 9, ap: 1, soul: [mk("s1", 2), mk("s2", 1)], buffNext: 2}, {hp: 20},
                  {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  g = Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
  g = H.J.reduce(g, {t: "play", uid: "sa", from: "hand"}, 0).state;
  for(let i = 0; i < 10 && g.step !== "reaction"; i++) g = H.move(g);
  assert.equal(g.step, "reaction", "fixture: the attack did not reach its reaction step");
  const asked = H.J.reduce(g, {t: "activate", uid: "hpow", from: "hero"}, 0).state;
  assert.equal(asked.pending && asked.pending.kind, "soulcost", "the front card was banished without asking which");
  assert.deepEqual(asked.pending.uids, ["s1", "s2"], "the candidates are the soul, front first");
  assert.equal(asked.sides[0].soul.length, 2, "a card left the soul before the question was answered");
  const n = H.J.reduce(asked, {t: "soulcost", uid: "s2"}, 0).state;
  assert.deepEqual(n.sides[0].soul.map(c => c.uid), ["s1"], "the card the seat NAMED did not leave — the front did");
  assert.ok(n.sides[0].banish.some(c => c.uid === "s2"), "and it lands in the banished zone");
});

probe("end-phase-unless-floating-only", () => {
  /* THE PROBE IS TURNED ROUND AT v5.71 (v4.02's two directions). It used to
     assert the DEVIATION — the damage landing over a hand that could pay — and
     went red the day the question was built, which is the whole point of a
     `stated` record. It asserts the BRANCH now, so a regression is a red drill.

     BOTH HALVES ARE DRIVEN. The op QUEUES the shared pay sheet when floating
     plus pitchable hand reaches the cost; the table's end phase then HOLDS on it
     (a sheet that nobody opens is the v3.09 failure: silent). The trainer's half
     is `test/endpay.test.js`'s source pin, and the page drive — `Battle` is a
     closure this file cannot call. */
  const hand = [1, 2, 3].map(u => ({uid: u, name: "Blue " + u, pitch: 3,
    tt: "Generic Action", ty: ["Generic", "Action"], cost: 0}));
  const g = H.state({hp: 20, res: 0, hand}, {hp: 20});
  const n = H.runOps(g, [["selfPayOr", 3, [["dmgSelf", 2]]]], "Bloodrot Pox");
  assert.equal(n.sides[0].hp, 20, "the damage must wait for the player's answer — the record must move");
  assert.equal((n.promptQ || []).length, 1, "a hand that could pitch the three is ASKED");
  assert.equal(n.promptQ[0].tag, "pay");
  assert.equal(n.promptQ[0].side, 0, "and the question is the Pox controller's");
  assert.deepEqual(n.promptQ[0].elseOps, [["dmgSelf", 2]], "declining is what lets the damage land");
  assert.equal(n.sides[0].hand.length, 3, "and nothing was pitched for the player");
  /* THE OTHER SIDE OF THE LINE: a hand that cannot reach it is not asked. */
  const poor = H.runOps(H.state({hp: 20, res: 0, hand: []}, {hp: 20}),
    [["selfPayOr", 3, [["dmgSelf", 2]]]], "Bloodrot Pox");
  assert.equal(poor.sides[0].hp, 18, "an unpayable cost is inert — the damage lands, unasked");
  assert.equal((poor.promptQ || []).length, 0);
  /* AND THE TABLE HOLDS ON IT — the real end phase, through `reduce` */
  H.db();
  const pox = H.card("Bloodrot Pox", 0);
  let t = {...H.state({board: [{card: pox, kind: "token", spent: false, uid: pox.uid, sd: "end"}], hp: 20, res: 0, hand},
                      {hp: 20}, {turn: 2}),
           phase: "action", step: "layer", priority: 0, passed: [], firstPlayer: 0, round: 1, over: null};
  t = H.J.reduce(t, {t: "endTurn"}, 0).state || t;
  if(t.phase === "action" && t.priority != null) t = H.J.reduce(t, {t: "pass"}, t.priority).state || t;
  assert.ok(t.prompt && t.prompt.tag === "pay" && t.endHold === 0 && t.phase === "end",
    "the table's end phase does not hold on the sheet — the question is silently never asked (v3.09)");
});

/* Oasis Respite names a TARGET HERO and a SOURCE and the engine reads
   neither. DRIVEN: the pool lands on the actor and soaks two different
   sources, which one locked to a named source could not. */
probe("prevention-target-and-source", () => {
  const oa = one("Oasis Respite");                            /* prevents 4 */
  const g = H.state({hand: [{...oa, uid: 71}], res: 9, ap: 1, hp: 20}, {hp: 20}, {turn: 4});
  const played = H.execute(g, {...oa, uid: 71}, "hand", 0, {});
  assert.equal(played.sides[0].ward, 4, "fixture: the prevention must actually be granted");
  /* THE DEVIATION, BOTH HALVES. The pool is the ACTOR's, though the card
     says "target hero"; and it soaks a second, different source, though
     the card says "a source of your choice". */
  assert.equal(played.sides[1].ward || 0, 0, "the target is no longer defaulted to the actor");
  const a = H.J.withEffects(played, (fx, s2) => fx.preventDamage(s2, 0, 2, "First Source").game);
  const b = H.J.withEffects(a,      (fx, s2) => fx.preventDamage(s2, 0, 2, "Second Source").game);
  assert.equal(b.sides[0].ward, 0,
    "the pool now refuses a second source — the printed restriction is READ and " +
    "the record must move");
});

/* CR gives the controller the order two replacement effects apply in.
   DRIVEN: the fixed order is observable — a seat holding a pool AND two
   permanents of different ward spends them in exactly one sequence, and a
   prompt would let it spend them in another. */
/* An arena permanent's activated ABILITY is trainer-only. */
probe("arena-ability-routed-at-the-table", () => {
  /* THE PROBE IS TURNED ROUND AT v4.47 (v4.02's two directions). It used
     to assert the DEVIATION — `legal` refusing "prints no attack to
     activate" — and went red the day the branch arrived, which is the
     whole point of an `open` record. It asserts the BRANCH now, so a
     regression is a red drill.

     IT DRIVES `legal`, not a grep (v4.36's census): a source scan would
     pass by finding nothing exactly as a real gap does. The fixture is an
     Energy Potion — an Item whose whole printed line is `Instant - Destroy
     this: Gain {r}{r}`, which `parseHeroPower` reads in full, so what was
     refusing was the ROUTE and not the text. */
  const pot = {uid: 9403, name: "Energy Potion", tt: "Generic Item",
               ty: ["Generic", "Item"], tx: "Instant - Destroy this: Gain {r}{r}"};
  const g0 = H.state({res: 3}, {hp: 20});
  const g = {...g0, phase: "action", step: "layer", priority: 0, turnPlayer: 0, actor: 0};
  g.sides[0] = {...g.sides[0], ap: 1, board: [{uid: 9403, kind: "item", card: pot}]};
  assert.equal(J.legal(g, {t: "activate", uid: 9403}, 0), null,
    "the table has lost the arena-ability route again — v3.01's shape, restored");
  /* AND IT RESOLVES, because a `legal` that permits and a `reduce` that
     does nothing is the sev-1 category wearing a legal move's clothes
     (v3.50, and `fuzz.test.js`'s own agreement property). */
  const out = J.reduce(g, {t: "activate", uid: 9403}, 0);
  assert.equal(out.error, null, "…and `reduce` agrees with `legal`");
  assert.equal(out.state.sides[0].res, 5, "the ability RESOLVED — +2 resource");
  assert.equal(out.state.sides[0].board.length, 0, "…and the destroy cost was paid");
  /* AND THE ATTACK ROUTE BESIDE IT STILL WORKS, which is the control: a
     `legal` that permits everything in the arena satisfies the assertion
     above and says nothing (v3.98 — ask for the refusal too). */
  const ally = {uid: 9404, name: "Probe Ally", tt: "Pirate Ally", ty: ["Pirate", "Ally"],
                power: 2, life: 3, cost: 0, tx: "Action - {r}: Attack"};
  const g2 = {...g};
  g2.sides = g.sides.slice();
  g2.sides[0] = {...g.sides[0], board: [{uid: 9404, kind: "ally", card: ally, life: 3}]};
  assert.equal(J.legal(g2, {t: "activate", uid: 9404}, 0), null,
    "the arena ATTACK route stopped working");
  /* AND A PERMANENT THAT PRINTS NEITHER IS STILL REFUSED — the other half,
     or the branch is a widening rather than a reading. */
  const inert = {uid: 9405, name: "Probe Sigil", tt: "Generic Token - Aura",
                 ty: ["Generic", "Aura"], tx: "Ward 1"};
  const g3 = {...g};
  g3.sides = g.sides.slice();
  g3.sides[0] = {...g.sides[0], board: [{uid: 9405, kind: "token", card: inert}]};
  assert.match(String(J.legal(g3, {t: "activate", uid: 9405}, 0)),
    /prints no attack or ability to activate/,
    "a permanent printing neither must still refuse, and the refusal must name both");
});

probe("arena-ability-policy-declines", () => {
  /* THE DEVIATION IS THE DECLINED REMAINDER (QUEUE H20). The policy now asks
     `judge.arenaUseful` for an arena ABILITY, so the first half is turned
     round: the route has a caller, and it asks judge rather than reading
     card text. What is still declined is DRIVEN, not scanned — a policy that
     returns nothing for a board with an ability on it is indistinguishable
     from one that never looked, so each declined shape is paired with the
     control that fires (test/arenapolicy.test.js holds the firing halves). */
  const src = require("fs").readFileSync(
    require("path").join(__dirname, "..", "engine", "sparring.js"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.ok(/J\.arenaUseful\(/.test(src),
    "the policy stopped asking for an arena ABILITY — the record's claim is stale");
  assert.ok(!/fxParse|boardPow/.test(src), "and it must still read no card text");
  assert.ok(/boardAttackOf/.test(src),
    "the policy stopped asking for the arena ATTACK — the scan is aimed wrong");
  const SP = require("../engine/sparring.js");
  H.db();
  const arena = (entries, o) => {
    const g = H.state(Object.assign({res: 0, ap: 1, board: entries}, o || {}), {hp: 20},
      {actor: 0, turnPlayer: 0, turn: 3});
    return Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
  };
  const blue = uid => ({uid, name: "Probe Blue " + uid, pitch: 3, cost: 0, power: 0, def: 2,
    tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
  const gold = {uid: 9501, kind: "token", spent: false, card: H.card("Gold", 0)};
  const fealty = {uid: 9502, kind: "token", spent: false, card: H.card("Fealty", 0)};
  const used = (g, uid) => { const a = SP.act(g, 0); return !!a && a.t === "activate" && a.uid === uid; };
  const deck = [H.card("Wounding Blow", 1)];
  assert.ok(used(arena([gold], {res: 2, deck, hand: [blue("pb1")]}), 9501),
    "control: a Gold paid from floating resources IS cashed");
  assert.ok(!used(arena([gold], {res: 0, deck, hand: [blue("pb1"), blue("pb2")]}), 9501),
    "a Gold paid by pitching a card is still declined");
  assert.ok(!used(arena([fealty], {res: 2, deck, hand: [blue("pb1")]}), 9502),
    "Fealty is still declined");
});

probe("ward-spend-order", () => {
  const spec = one("Waxing Specter"), shield = one("Spectral Shield");  /* Ward 3 · Ward 1 */
  const ent = (c, u) => ({uid:u, card:c, sd:null});
  const g = H.state({board:[ent(spec,"b3"), ent(shield,"b1")], ward:1, wardTurn:1, hp:20}, {}, {turn:7});
  const out = H.J.withEffects(g, (fx, s2) => {
    const r = fx.preventDamage(s2, 0, 2, "probe");
    return Object.assign({}, r.game, {_d:r.dealt});
  });
  assert.equal(out._d, 0, "fixture: two points, and three sources that cover them");
  /* THE DEVIATION: the pool went first and the permanents followed, with no
     choice put to the seat between the two KINDS. A caller that cannot wait
     (`preventDamage` without `ask`, the classic board) takes the default
     permanent too. */
  assert.equal(out.sides[0].ward, 0, "the pool was spent first, unasked");
  assert.deepEqual(out.sides[0].board.map(b => b.card.name), ["Waxing Specter"],
    "…and the Ward 1 followed it, not the Ward 3");
  assert.deepEqual(out.promptQ || [], [],
    "nothing asked the seat which ward to spend — the record must move");
  /* THE HALF THAT IS BUILT (v9.39, J284): the same hit as an EFFECT asks which permanent, once the pool is spent. */
  const asked = H.runOps({...g, actor:1}, [["dmg", 2]], "probe");
  const q = asked.prompt || (asked.promptQ || [])[0];
  assert.ok(q && q.ward && q.side === 0 && q.ward.left === 1, "the hit player is asked which ward goes");
  assert.equal(asked.sides[0].ward, 0, "the pool still goes first, unasked");
  assert.equal(asked.sides[0].hp, 20, "and nothing lands until the answer");
  /* AND THE SHIELD HALF (v5.06): a one-event shield goes before the pool,
     unasked, and is used up by this hit while the pool is spared */
  const g2 = H.state({ward:3, wardTurn:3, wardNext:[{n:2, src:"probe", ops:[]}], hp:20}, {}, {turn:7});
  const o2 = H.J.withEffects(g2, (fx, s2) => fx.preventDamage(s2, 0, 2, "probe").game);
  assert.deepEqual(o2.sides[0].wardNext, [], "the shield went first, unasked");
  assert.equal(o2.sides[0].ward, 3, "…and the pool was spared");
});

/* CLOSED AT v4.35 — the probe TURNED ROUND, which is what a `stated`
   record exists to force (v4.02): it asserted the deviation, went RED the
   day `preventDamage` became the choke point, and now asserts the thing is
   BUILT so a regression is a failure. All four routes are driven. */
probe("prevention-is-per-damage-type", () => {
  /* THE WARD MUST BE WHERE THE DAMAGE LANDS. `arcane` is dealt to the
     OTHER seat, so the fixture arms SEAT 1 — armed at seat 0 the probe
     would pass against a fixed engine, which is the shape this project
     keeps catching in its own drills. */
  const spec = one("Waxing Specter");                          /* Ward 3 */
  const armed = () => H.state({}, {board:[{uid:"b3", card:spec, sd:null}], ward:2, wardTurn:2, hp:20},
                              {turn:7});
  /* (1) ARCANE — the pool first, then the permanent. */
  const arc = H.J.withEffects(armed(), (fx, s2) => fx.runOps(s2, [["arcane", 3]], "probe"));
  assert.equal(arc.sides[1].hp, 20, "arcane is prevented now");
  assert.equal(arc.sides[1].ward, 0, "…the pool paid what it could");
  assert.equal(arc.sides[1].board.length, 0, "…and the permanent paid the rest");

  /* (2) DIRECT damage — Boom Grenade's 4, Danger Digits' 1, a clash payoff. */
  const dir = H.J.withEffects(armed(), (fx, s2) => fx.runOps(s2, [["dmg", 3]], "probe"));
  assert.equal(dir.sides[1].hp, 20, "`dmg` took life with nothing in between");

  /* (3) DAMAGE TO YOURSELF — Bloodrot Pox's "it deals 2 damage to YOU". */
  const own = H.state({board:[{uid:"b3", card:spec, sd:null}], ward:2, wardTurn:2, hp:20}, {}, {turn:7});
  const self = H.J.withEffects(own, (fx, s2) => fx.runOps(s2, [["dmgSelf", 3]], "probe"));
  assert.equal(self.sides[0].hp, 20, "`dmgSelf` did too");

  /* (4) AND A PREVENTION THAT RUNS OUT STILL LETS THE REST THROUGH — a
     probe that only ever sees zero passes against an engine that prevents
     everything (v3.98: ask for the refusal). */
  const over = H.J.withEffects(armed(), (fx, s2) => fx.runOps(s2, [["arcane", 9]], "probe"));
  assert.equal(over.sides[1].hp, 16, "2 from the pool and 3 from the aura, and the other 4 land");
});

/* CLOSED AT v4.79. The CR files a destroyed permanent immediately, and so
   does this — by the end of the resolution that destroyed it. DRIVEN: a
   `pay` sheet whose price is the piece itself (Mark of the Huntsman's
   shape, v3.93) is answered through `applyAnswer`, and the piece is in the
   graveyard, turn-stamped, when the answer returns. The residual is the one
   v3.54 was about — a seat whose declared wall holds INDICES keeps its
   array until the wall is released — and it is asserted too, because a
   filing that ignored the wall would renumber the defenders underneath it.

   AND THE PROBE THIS REPLACES COULD NEVER GO RED. Its "deviation" half
   asserted that a hand-built state still had the piece in `gear` — the
   fixture answering its own question, v4.36's inert probe exactly, so the
   record would have survived the build that closed it. */
probe("gear-filed-when-destroyed", () => {
  const piece = uid => ({uid, name:"Probe Legs " + uid, def:1, curDef:1,
                 tt:"Generic Equipment - Legs", ty:["Generic","Equipment","Legs"], tx:"", kw:[]});
  const pay = g => {
    const live = PM.buildPrompt(g, {tag:"pay", side:0, src:"Probe", cost:0, avail:0, ops:[], destroyUid:7});
    assert.ok(live, "fixture: the sheet must build");
    return H.fx(g, (fx, s) => fx.applyAnswer(s, PM.promptChoose(live, "pay")));
  };
  const now = pay(H.state({gear:[piece(7)], grave:[]}, {}, {turn:5}));
  assert.ok(!now.sides[0].gear.some(x => x.uid === 7), "the destroyed piece is still in `gear` — the record must move back");
  assert.equal((now.sides[0].grave.find(x => x.uid === 7) || {})._gy, 5, "…and it is in the graveyard, turn-stamped");
  /* THE RESIDUAL: a wall holding indices keeps the array whole */
  const walled = pay(H.state({gear:[piece(7), piece(8)], blockG:[1], grave:[]}, {}, {turn:5}));
  assert.deepEqual(walled.sides[0].gear.map(x => x.uid), [7, 8], "a walled seat's gear was renumbered");
  assert.equal(walled.sides[0].gear[0].destroyed, true, "…and the price is still paid, as a mark");
});

/* CR 4.4.1 gives nobody priority in the end phase, so heave is offered at
   the arsenal step instead. The observable is that `heaveOffer` answers
   and `beginEndPhase` does not make the offer itself. */
probe("multi-target-pick-all-or-nothing", () => {
  /* DRIVEN, and it asserts the DEVIATION — so it goes RED the day somebody
     builds partial resolution, which is what a `stated` record is for (v4.02).
     The piece SURVIVING is half the claim: refusing before the destroy is the
     whole reason this direction is the conservative one. */
  const db = H.db();
  if(!db) return;
  const ent = (n, p, uid) => Object.assign({}, C.resolveEntry(db, {name: n, p: p, code: null, q: 1}), {uid});
  const gr = Object.assign({}, C.resolveEntry(db, {name: "Crown of Dichotomy", p: 0, code: null, q: 1}), {uid: 41});
  const BD = require("../engine/build.js");
  PR.fxReset(); BD.equipPiece(gr); PR.fxReset();
  const board = grave => Object.assign(
    H.state({gear: [gr], hand: [], grave: grave, deck: [ent("Wounding Blow", 1, 600)], res: 9, ap: 1},
      {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3}),
    {phase: "action", step: "layer", priority: 0, passed: []});
  const half = board([ent("Arcanic Shockwave", 1, 701)]);
  const why = J.legal(half, {t: "activate", uid: 41, from: "gear"}, 0);
  assert.ok(why, "the half-available activation is allowed — partial resolution exists now, "
    + "so this record is stale: read it and close it");
  assert.match(String(why), /BOTH its targets/);
  const out = J.reduce(half, {t: "activate", uid: 41, from: "gear"}, 0);
  const kept = ((out.state || half).sides[0].gear || []).find(x => x.uid === 41);
  assert.ok(!kept.destroyed, "the piece was destroyed by a refused activation");
});

probe("drx-bar-from-arsenal-read", () => {
  /* TURNED ROUND AT v4.69: it asserts the BUILD now, in the three halves the
     stated probe asked about — the narrow wording reads WITH ITS ZONE (never
     `true`, which would bar the hand), the unconditional one is unchanged,
     and the card's grant carries the bar where the rider was unread. */
  const narrow = PR.classifyClause("defense reactions can't be played from arsenal this chain link");
  assert.equal(narrow && narrow.noDrx, "arsenal",
    "the 'from arsenal' wording regressed — refused again, or widened onto the HAND door");
  const yes = PR.classifyClause("defense reactions can't be played to this chain link");
  assert.equal(yes && yes.noDrx, true, "the unconditional wording stopped reading");
  const db = H.db();
  if(!db) return;
  PR.fxReset();
  const rt = C.resolveEntry(db, {name: "Release the Tension", p: 1, code: null, q: 1});
  const fx = PR.fxParse(rt);
  const op = fx.ops.find(o => o[0] === "buffNext");
  assert.deepEqual(op && op[3], {noDrx: "arsenal"}, "the grant no longer carries the bar");
  const dr = C.resolveEntry(db, {name: "Put in Context", p: 3, code: null, q: 1});
  const link = {card: {name: "Arrow", tt: "Ranger Action - Arrow Attack", power: 3, tx: ""},
                noDrx: [{from: "arsenal", src: "Release the Tension"}]};
  assert.ok(PR.drxBarWhy(link, dr, "arsenal"), "the granted bar no longer closes the arsenal");
  assert.equal(PR.drxBarWhy(link, dr, "hand"), null, "the granted bar closes the HAND — stronger than printed");
});

probe("simultaneous-ko-seat-zero-first", () => {
  /* the deviation: both at zero, seat 0 is read as down. Turns round when a simultaneous KO is a draw. */
  const g = table();
  const both = {...g, sides: g.sides.map(s => ({...s, hp: 0}))};
  const over = J.winCheck(both).over;
  assert.ok(over, "a double KO no longer ends the game");
  assert.equal(over.winner, 1, "a simultaneous KO is no longer read as seat 0 losing: close this record");
});

probe("no-agreed-draw", () => {
  const g = table();
  assert.ok(!J.ACTIONS.some(t => /draw/i.test(t) && !/^draw$/i.test(t) && /offer|agree|accept/i.test(t)),
    "a draw offer exists now: close this record");
  assert.ok(J.reduce(g, {t: "offerDraw"}, 0).error, "an agreed draw is accepted now: close this record");
  assert.ok(J.ACTIONS.includes("concede"), "concede is gone");
});

probe("unprinted-game-procedures", () => {
  const rx = /\bextra turn\b|\bstart of the game\b|\bwins? the game\b|\bgame is a draw\b/i;
  const hit = pool().filter(c => rx.test(c.tx || "")).map(c => c.name);
  assert.ok(pool().length > 100, "the pool scan is aimed wrong");
  assert.deepEqual(hit, [], "a pool card prints one of these procedures: build it, then close this record");
});

probe("inventory-outside-the-game", () => {
  const side = S.makeSide({id: 0});
  assert.ok(!("inventory" in side) && !S.SIDE_FIELDS.includes("inventory"), "a side carries an inventory now: close this record");
  /* the pool holds two Levia cards that read the inventory; no precon lists them. A precon that does goes red here. */
  const W2 = X.loadData(), listed = new Set();
  for(const k in W2.DECKS){ const d = G.parseDeck(W2.DECKS[k]); for(const e of d.deck.concat(d.gear)) listed.add(e.name); }
  const reach = pool().filter(c => /\binventory\b/i.test(c.tx || "")).map(c => c.name);
  assert.ok(reach.length > 0, "fixture: the pool scan no longer finds the Levia cards (re-aim this probe)");
  assert.deepEqual(reach.filter(nm => listed.has(nm)), [], "a precon card reaches into the inventory: build it, then close this record");
});

probe("chain-opens-at-the-attack-step", () => {
  /* a defender holding an instant keeps the attack on the stack: the Layer Step */
  const n = J.reduce(stackTable([["Oasis Respite", 1]]), {t: "play", uid: "atk", from: "hand"}, 0).state;
  assert.equal(n.step, "layer", "fixture: the attack did not wait in the Layer Step");
  assert.equal((n.stack || []).length, 1, "fixture: the attack is not on the stack");
  assert.equal(!!n.chainOpen, false, "the chain opens when the attack is added to the stack now (CR 7.0.2a): close this record");
});

probe("chain-time-words-unrefused", () => {
  const rx = /this combat chain|this chain link/i;
  const off = [...new Set(pool().filter(c => rx.test(c.tx || "") && !(c.ty || []).some(t => /Attack|Reaction/.test(t)))
    .map(c => c.name))].sort();
  assert.deepEqual(off, ["Double Cross Strap", "Plasma Barrel Shot", "Release the Tension", "Toughness"],
    "a card that can be played with no chain open prints a chain time word: read it against CR 7.0.2b/7.0.3d");
});

probe("chain-link-lki-and-layer-tags", () => {
  assert.deepEqual(pool().filter(c => /chain link (it|this) was|played on (this|the active) chain link/i.test(c.tx || "")).map(c => c.name), [],
    "a pool card asks which chain link a layer was played on: build it, then close this record");
  const n = J.reduce(stackTable([]), {t: "play", uid: "atk", from: "hand"}, 0).state;
  assert.equal(n.pend && n.pend.card && n.pend.card.uid, "atk", "the link in flight no longer carries its card (the LKI this record leans on)");
});

probe("no-effect-puts-an-attacker-or-defender", () => {
  const rx = /\bas an? (attacking|defending) card\b|onto the combat chain|onto a chain link/i;
  assert.ok(pool().length > 100, "the pool scan is aimed wrong");
  assert.deepEqual(pool().filter(c => rx.test(c.tx || "")).map(c => c.name), [],
    "a pool card puts a card onto a chain link: build it, then close this record");
});

probe("one-attack-target-each", () => {
  const rx = /attack-targets|additional attack-target|attacks? (all|both) (opposing )?heroes/i;
  assert.deepEqual(pool().filter(c => rx.test(c.tx || "")).map(c => c.name), [],
    "a pool card gives an attack more than one attack-target: build it, then close this record");
  const n = J.reduce(stackTable([]), {t: "play", uid: "atk", from: "hand"}, 0).state;
  assert.ok(n.pend && n.pend.target && !Array.isArray(n.pend.target), "an attack carries a list of attack-targets now");
});

const named = (ps, rx) => [...new Set(ps.filter(c => rx.test(c.tx || "")).map(c => c.name))].sort();

probe("no-alternative-costs", () => {
  assert.ok(pool().length > 100, "the pool scan is aimed wrong");
  assert.deepEqual(named(pool(), /rather than pay|without paying/i), [],
    "a pool card prints an alternative cost or a free play: build its declaration (CR 5.1.3c), then close this record");
});

probe("play-permission-undeclared", () => {
  assert.deepEqual(named(pool(), /you may play|as though it were an instant/i), ["Arakni, Trap-Door", "Astral Etchings",
    "Blasmophet, Levia Consumed", "Blaze, Firemind", "Bloodfrenzy Gloomblade", "Cindering Foresight", "Cullingsong Gloomblade",
    "Demonbound Gloomblade", "Gate to i'Arathael", "Gravy Bones", "Iyslander", "Mounting Anger", "Murmuring Gloomblade",
    "Plundersong Gloomblade", "Pouncing Paws", "Rising Resentment", "Snapback", "Stir the Aetherwinds", "Vexing Gloomblade"],
    "the pool's play permissions moved: read the new one against CR 5.1.3d");
});

probe("effect-cost-order-fixed", () => {
  assert.deepEqual(named(pool(), /\bboost\b[\s\S]*as an additional cost|as an additional cost[\s\S]*\bboost\b/i), [],
    "a pool card prints boost and an additional cost: the player declares their order (CR 5.1.3e)");
  assert.deepEqual(named(pool(), /instead[^.]*\bcosts?\b|\bcosts?\b[^.]*\binstead\b/i), [],
    "a pool replacement effect touches a cost: read it against CR 5.1.9a");
});

probe("extra-activations-one-swing", () => {
  assert.deepEqual(named(pool(), /additional time|activated an additional|can be activated [^.]* times/i), ["Dorinthea"],
    "a second pool card lets an ability be activated past its LIMIT: read it against CR 5.2.3a-e");
});

probe("private-source-activation", () => {
  const hand = [...new Set(pool().filter(c => { try { return !!PR.fxParse(c).handAbility; } catch(e){ return false; } })
    .map(c => c.name))].sort();
  assert.deepEqual(hand, ["Agile Windup", "Arcane Twining", "Herald of Victoria", "Photon Splicing", "Rally the Coast Guard",
    "Reaper's Call", "Runic Disposition"], "the pool's hand abilities moved: read the new one against CR 5.2.4");
  assert.deepEqual(named(pool(), /activate this only while this is in your/i), ["Levia, Redeemed"],
    "a new activation condition names a private zone: read it against CR 5.2.4");
});

probe("layer-resolves-in-one-body", () => {
  const src = require("fs").readFileSync(require("path").join(__dirname, "..", "engine", "judge.js"), "utf8");
  assert.ok(/if\(PR\.isDR\(card\) && n\.pend\)/.test(src), "the guard that makes a linkless defence reaction defend nothing moved");
  assert.deepEqual(named(pool(), /^when(ever)? (you have|there are|a hero has) (no|\d+ or (more|fewer))/im), [],
    "a pool card prints a state-trigger: its layer checks the state again as it resolves (CR 5.3.2a)");
});

probe("meld-resolves-once", () => {
  assert.deepEqual([...new Set(pool().filter(c => / \/\/ /.test(c.name || "")).map(c => c.name))].sort(),
    ["Arcane Seeds // Life", "Burn Up // Shock"], "the pool's meld cards moved: read the new one against CR 5.3.4d");
});

probe("meta-static-outside-the-table", () => {
  assert.equal(named(pool(), /\bspecialization\b|\blegendary\b/i).length, 12,
    "the pool's meta-static abilities moved: read the new one against this record");
});

probe("static-kinds-the-pool-lacks", () => {
  assert.deepEqual(named(pool(), /\bwhen you do\b/i), [], "a pool card prints a play-static 'When you do' (CR 5.4.4c)");
  assert.deepEqual(named(pool(), /this has (power|defen[cs]e|cost|life)[^.]*equal to|\bthis's (power|defen[cs]e) is\b/i), [],
    "a pool card defines its own property in text (CR 5.4.5)");
  assert.deepEqual(named(pool(), /while this is (face-down|in your (hand|arsenal|deck))[^.]*,\s*(when|whenever|at the)/i), [],
    "a pool card prints a hidden triggered ability (CR 5.4.7b)");
});

probe("twin-card-one-face", () => {
  const tv = [...new Set(pool().filter(c => /\btraverse\b/i.test(c.tx || "")).map(c => c.name))];
  assert.ok(tv.length > 0, "the scan is aimed wrong");
  for(const nm of tv) assert.ok(pool().find(c => c.name === nm).ty.indexOf("Hero") >= 0, nm + " traverses and is not a hero");
});

probe("split-card-names-and-pool", () => {
  assert.deepEqual(named(pool(), /\bname a card\b|\bnamed card\b|\bchoose a card name\b/i), [],
    "a pool effect names a card: a split-card answers to either name (CR 9.2.2b, 9.2.2c)");
});

probe("continuous-effects-summed", () => {
  assert.deepEqual(named(pool(), /\b(halved|doubled?|double the|is equal to|base \{[pdi]\} (is|equal)|with \d+ base|with base)\b/i),
    ["Cosmo, Scroll of Ancestral Tapestry", "Iris of Reality", "Knucklehead", "Lyath Goldmane", "Plasma Barrel Shot",
     "Walk in My Shoes"], "the pool's base-or-set effects moved: read the new one against CR 6.3.3's substages");
});

probe("continuous-effects-apply-silently", () => {
  assert.ok(pool().length > 100, "the pool scan is aimed wrong");
  assert.deepEqual(named(pool(), /\b(when|whenever) [^.,]*\b(gets|gains|loses) [+-]?\d[^.,]*,/i), [],
    "a pool card triggers on a card getting a value: its application is an event (CR 6.2.5)");
});

probe("properties-recomputed-on-read", () => {
  assert.deepEqual(named(pool(), /\b(loses?|lose) (all|its|go again|[a-z]+ and)|can.t gain|can.t be (given|modified)/i),
    ["Chokeslam", "Dream Weavers", "Passing Mirage", "Reaping Blade"],
    "the pool's removals moved: does the new one meet a property another effect added (CR 6.3.6)?");
});

probe("unpreventable-spares-shields", () => {
  assert.deepEqual(named(pool(), /can.t be prevented|cannot be prevented/i), ["Murkmire Grapnel"],
    "the pool's unpreventable damage moved: read the new one against CR 6.4.10h");
});

probe("replacement-kinds-the-pool-prints", () => {
  assert.deepEqual(named(pool(), /\binstead\b/i),
    ["Absorb in Aether", "Arcane Polarity", "Blasmophet, Levia Consumed", "Cindering Foresight", "Crucible of Aetherweave",
     "Emeritus Scolding", "Overpower", "Stir the Aetherwinds", "Topsy Turvy"],
    "the pool's replacements moved: is the new one a kind the table applies at its op (CR 6.4.9, 6.4.11)?");
  assert.deepEqual(named(pool(), /enters? the arena with/i),
    ["Boom Grenade", "Golden Cog", "Hyper Driver", "Malefic Incantation", "Waxing Specter", "Zen State"],
    "the pool's identity-replacements moved (CR 6.4.8)");
  assert.deepEqual(named(pool(), /(^|[.\n] *)As [^.]*\benters?\b|\bcop(y|ies) of\b/i), [],
    "a pool card prints an 'As ... enters' or a copy (CR 6.4.8, 6.4.8a)");
  assert.deepEqual(named(pool(), /prevent (all|that|the) damage|prevent[^.]*\b(less|fewer)\b|can.t prevent/i), [],
    "a pool prevention is unsized, or cut by another effect (CR 6.4.10b, 6.4.10g)");
});

probe("triggers-resolve-in-place", () => {
  assert.deepEqual(named(pool(), /can.t trigger|don.t trigger|doesn.t trigger|prevent[^.]*\btrigger/i), [],
    "a pool card prevents a trigger: does it still count toward the limit (CR 6.6.5f)?");
  assert.deepEqual(named(pool(), /\b(when|whenever)\b[^.]*\btarget (?!(opposing )?hero\b)/i), ["Buckling Blow"],
    "a pool trigger targets something new: can it find no legal target (CR 6.6.6a)?");
  assert.deepEqual(named(pool(), /create an? [^.]*Hyper Driver|create an? [^.]*Malefic/i), [],
    "a card makes a counter clock with no counter: the unspent once-per-turn limit is now observable (CR 6.6.1c)");
});

probe("attack-forms-the-pool-lacks", () => {
  const ps = pool();
  /* Dash's Mechanologist item and Fai's Phoenix Flame (Draconic) are inside their heroes' supertypes */
  assert.deepEqual(named(ps, /start the game with|begin the game with/i), ["Dash", "Fai"],
    "a new card starts the game somewhere: is it outside its hero's supertypes (CR 1.1.3a)?");
  assert.deepEqual(named(ps, /\bdistinct\b|different names?\b/i), [], "a pool card asks whether cards are distinct (CR 1.3.4)");
  /* Condemn to Slaughter is a non-attack ACTION: it can be played only once a link has resolved, so the aura it
     destroys is no attack-source in flight. (An aura banished FROM A GRAVEYARD is not in the arena.) */
  assert.deepEqual(named(ps, /\b(destroys?|banish(es)?) (target|an?|the|each|all) [^.]*?\b(attacking|weapons?|auras?|ally|allies)\b(?! from your graveyard)/i),
    ["Condemn to Slaughter"],
    "a new card removes a weapon, aura or ally: if it can hit an attacking source mid-chain, its attack-proxy must cease (CR 1.4.3c)");
  assert.deepEqual(named(ps, /\battack (target|an?|each|the) (hero|ally|opponent|opposing)[^.]*\bwith\b/i), [],
    "a pool card prints an attack (with) effect: build its attack-layer (CR 1.4.4)");
  assert.deepEqual(named(ps, /can.t (attack|play or activate)/i), ["Bait"], "a new card stops a seat attacking (CR 1.4.6)");
  const makes = nm => ps.some(c => c.name !== nm && new RegExp("\\b" + nm + "\\b").test(c.tx || ""));
  assert.equal(makes("Bait"), false, "a pool card now creates Bait: its restriction must refuse attacks (CR 1.4.6)");
  assert.equal(makes("Ash"), false, "a pool card now creates Ash: it is a permanent CR 1.3.3 names (types.PERMANENT_SUBTYPES)");
});

probe("abilities-the-pool-lacks", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\bmacro\b/i), [], "a pool card names a macro (CR 1.5)");
  assert.deepEqual([...new Set(ps.filter(c => (c.ty || []).includes("Macro")).map(c => c.name))], [], "a pool card is a macro (CR 1.5.1)");
  assert.deepEqual(named(ps, /\bthis would (be put|leave|be destroyed|be banished|be discarded|go)\b/i), [],
    "a pool card replaces its own zone change (CR 1.7.4j)");
  assert.deepEqual(named(ps, /(if (you|they) do|this way)[\s\S]*(if (you|they) do|this way)/i), [],
    "a pool card chains two connected pairs (CR 1.7.6a)");
  assert.deepEqual(named(ps, /\bEssence of\b|\bSpecialization\b/), ["Blasmophet, Levia Consumed", "Briar", "Crow's Nest",
    "Herald of Judgment", "Ice Eternal", "Iyslander", "Knucklehead", "Levia, Redeemed", "V of the Vanguard"],
    "the pool's meta-static abilities moved: are the precon lists still legal (CR 1.7.4d)?");
});

probe("modes-read-from-the-target", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\bchoose \d/i), ["Pummel", "Two Sides to the Blade"], "a new modal card (CR 1.7.5a)");
  assert.deepEqual(named(ps, /\bchoose (?!1\b)\d/i), [], "a modal card chooses more than one mode (CR 1.7.5b, 1.7.5c, 1.7.5e)");
});

probe("effect-forms-the-pool-lacks", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\botherwise\b/i), [], "a pool card prints an 'Otherwise' effect (CR 1.8.4a)");
  assert.deepEqual(named(ps, /\bif [^.]*\b(\d+) or more\b[^.]*[.,;] *if [^.]*\b(\d+) or more\b/i), [],
    "a pool card prints a ladder of conditions on one amount (CR 1.8.4d)");
  assert.deepEqual(named(ps, /\b(each|both) (hero|player|opponent)e?s? (chooses?|names?)\b/i), [], "two players determine a parameter (CR 1.8.6a)");
  assert.deepEqual(named(ps, /\bchoose (two|three|2|3)\b|\b(two|three|2|3) target\b/i), [], "a pool card chooses two or more objects (CR 1.8.6c)");
  assert.deepEqual(named(ps, /\bup to (two|three|four|2|3|4)\b/i), ["Glisten"], "a new 'up to N' choice (CR 1.8.6c)");
  assert.deepEqual(named(ps, /\bbecomes? an attack\b|\bis an attack\b/i), [], "a pool card makes a played object an attack (CR 1.8.10a)");
  assert.deepEqual(named(ps, /\bfrom (their|any|an opponent's|your opponent's) (hand|deck)\b[^.]*\b(choose|search)/i), [],
    "a pool card picks an object from a private zone it does not own (CR 1.8.6b)");
});

probe("events-the-pool-never-splits", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\beach (hero|player|opponent)\b/i), ["Concoct Disorder", "Condemn to Slaughter"],
    "a new 'each hero' instruction: is it a multi-event a trigger reads per seat (CR 1.9.2, 1.9.2c)?");
  assert.deepEqual(PR.fxParse(ps.find(c => c.name === "Concoct Disorder")).ops, [["eachArsPut"]],
    "Concoct Disorder's multi-event is no longer one op (CR 1.9.2)");
  assert.deepEqual(named(ps, /\bsearch (your|their|a|target) deck\b/i), ["Arakni, Trap-Door", "Flamecall Awakening", "Prism, Advent of Thrones"],
    "a new hidden-deck search: can its seat fail it (CR 1.9.1c)?");
  assert.deepEqual(named(ps, /\bsearch (your|their|a|target) deck\b/i).filter(nm =>
    !/\bmay search\b/i.test(ps.find(c => c.name === nm).tx || "")), [], "a pool search is no longer optional (CR 1.9.1c)");
  assert.deepEqual(named(ps, /\broll\b|\bflip a coin\b|outside the game/i), ["Knucklehead"], "a new die, coin or outside-the-game instruction (CR 1.9.1a)");
  assert.deepEqual(named(ps, /\bwould (clash|opt|reveal)\b|\bfor each (clash|opt)\b/i), [],
    "a pool card replaces or counts one event of a named-event (CR 1.9.3a, 1.9.3b)");
});

probe("state-actions-asked-where-they-happen", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\bunique\b/i), [], "a pool card is unique (CR 1.10.2b)");
  assert.deepEqual(named(ps, /\bbind\b/i), [], "a pool card has bind (CR 1.10.2b)");
  assert.deepEqual(named(ps, /\b(you may )?look at\b/i), ["Compass of Sunken Depths", "On the Horizon", "Scout the Periphery", "Spire Sniping"],
    "a new look: is it a continuous look at a card by location (CR 1.10.2c)?");
  assert.equal(typeof G.damageAlly, "function", "the ally-damage site that clears an ally at 0 life moved (CR 1.10.2b)");
  assert.equal(typeof P.advance, "function", "priority.js's advance moved (CR 1.10.2e)");
});

probe("costs-the-pool-never-mixes", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /\b[YZ]\b/), [], "a pool card prints a second or third undefined value (CR 1.12.2c)");
  assert.deepEqual(named(ps, /\{h\}[^.:\n]*:|pay \d+ ?\{h\}/i), [], "a pool card prints a life cost (CR 1.14.2a, 1.14.2e)");
  assert.deepEqual(named(ps, /\b(when|whenever|if) (you|a player|an opponent|they) (would )?pitch|\bis pitched\b|\bwould be pitched\b/i), [],
    "a pool card triggers on or replaces a pitch (CR 1.14.3c)");
  assert.deepEqual(named(ps, /\bnegate\b|counter target/i), [], "a pool card takes a card off the stack before it resolves (CR 1.14.2f)");
  assert.deepEqual(named(ps, /would be (destroyed|discarded|banished)/i), [], "a pool card replaces a cost's event (CR 1.14.4c)");
  assert.deepEqual(named(ps, /(^|\n)[^:\n]*(\{t\}|discard|destroy|banish|remove|put|turn)[^:\n]*,\s*(\{t\}|discard|destroy|banish|remove|put|turn)[^:\n]*:/i),
    ["Carrion Crown", "Goldkiss Rum", "Gravy Bones", "Prism, Advent of Thrones", "Talishar, the Lost Prince"],
    "a new cost that generates two effects: does its order matter (CR 1.14.4a)?");
});

probe("counters-never-diametric", () => {
  const ps = pool();
  assert.deepEqual(named(ps, /-\d+\{p\} counter|\+\d+\{d\} counter/i), [], "a pool card prints a counter opposite to one the pool already puts (CR 1.15.4)");
  assert.ok(named(ps, /\+1\{p\} counter/i).length && named(ps, /-1\{d\} counter/i).length, "the pool's +1{p} and -1{d} counters moved");
});

probe("color-read-from-pitch", () => {
  const COLOR = {Red: "1", Yellow: "2", Blue: "3", "": ""};
  const raw = require("./helpers/extract").readCards(X.POOL).filter(c => c && c.name);
  assert.ok(raw.some(c => c.color === "Blue") && raw.some(c => c.color === ""), "the pool's color field did not read");
  const off = [...new Set(raw.filter(c => COLOR[c.color || ""] !== String(c.pitch == null ? "" : c.pitch)).map(c => c.name))];
  assert.deepEqual(off, [], "a pool card's color strip and pitch differ: read color as its own field (CR 2.1.2a)");
});

probe("property-change-words", () => {
  assert.deepEqual(named(pool(), /can'?t (gain|lose) \{[pdih]\}|\b(gains?|loses?) \{[pdi]\}|\b(has|have|was) (gained|lost) \{[pdi]\}/i), ["Chokeslam", "Reaping Blade"],
    "a new card asks whether a number was gained or lost: does a base change count (CR 2.0.3b, 2.0.4)?");
});

probe("metatypes-and-monikers-outside-the-table", () => {
  const ps = pool();
  const monikers = [...new Set(ps.filter(c => (c.ty || []).includes("Hero")).map(c => c.name.split(",")[0].trim().split(/\s+/)[0]))];
  assert.ok(monikers.includes("Prism") && monikers.includes("Kayo"), "the heroes' monikers did not read");
  const typed = [...new Set(ps.filter(c => !(c.ty || []).includes("Hero") && !(c.ty || []).includes("Demi-Hero")
    && (/Specialization/.test(c.tt || "") || monikers.includes((c.tt || "").split(/\s+/)[0]))).map(c => c.name))];
  assert.deepEqual(typed, [], "a pool card prints a metatype in its type box (CR 2.6.3)");
  assert.deepEqual(named(ps, /\b(gains?|loses?)\b[^.]*\bSpecialization\b/i), [], "a pool card grants or removes a metatype (CR 2.6.5)");
  assert.deepEqual(named(ps, /\b(?!your\b|hero\b)[A-Za-z]+'s soul\b/), ["Prism, Advent of Thrones"], "a new possessive soul: is it a moniker (CR 2.7.3c)?");
});

probe("unmodified-pitch-and-subtypes", () => {
  const PITCH = /\b(gains?|loses?|gets?) [+-]?\w* ?pitch\b|\bpitch (value )?(becomes|is (increased|reduced|equal))/i;
  assert.ok(PITCH.test("This gets +1 pitch.") && !PITCH.test("X is the pitch value of the card revealed this way"), "the pitch probe does not read");
  assert.deepEqual(named(pool(), PITCH), [], "a pool card modifies a pitch (CR 2.8.3)");
  assert.deepEqual(named(pool(), /\b(is|are|becomes?|gains?|loses?) (an? |also )?(aura|item|ally|arrow|figment|landmark|trap|attack)s?\b(?! (action|card|reaction|you|this|token))/i), [],
    "a pool card gives or takes away a subtype (CR 2.10.5)");
});

probe("ability-layer-types", () => {
  const WORDS = "Draconic|Chaos|Shadow|Light|Ice|Earth|Lightning|Mystic|Elemental|Reviled|Revered|Royal|aura|item|ally|weapon|equipment|attack|action|instant|reaction|hero";
  assert.deepEqual(named(pool(), new RegExp("\\b(" + WORDS + ")'?s?\\s+(activated\\s+)?(abilit|layer)", "i")), [],
    "a pool card asks an ability's or a layer's type (CR 2.15.4)");
  const pw = BL.boardPow({kind: "aura", card: {name: "Probe", tx: "Instant - {r}: Gain 1{h}."}});
  assert.ok(pw && pw.tt === "Arena Ability", "the ability stand-in carries a type now: revisit this record");
});

probe("agents-read-by-type-not-trait", () => {
  const raw = require("./helpers/extract").readCards(X.POOL).filter(c => c && c.name);
  const traited = [...new Set(raw.filter(c => (c.traits || []).includes("Agent of Chaos")).map(c => c.name))].sort();
  const agents = [...new Set(raw.filter(c => (c.types || []).includes("Demi-Hero") && (c.types || []).includes("Chaos")).map(c => c.name))].sort();
  assert.equal(traited.length, 6, "the pool's Agents of Chaos moved");
  assert.deepEqual(traited, agents, "the trait and the Chaos Demi-Heroes split: read the trait (CR 2.13.4)");
});

probe("zone-visibility-read-from-the-zone", () => {
  assert.deepEqual(named(pool(), /face.?down/i), ["Arakni, Trap-Door", "Blasmophet, Levia Consumed", "Bravo, Flattering Showman",
    "Concoct Disorder", "Levia, Redeemed"], "a new face-down printing: does it reveal or hide a card mid-move (CR 3.0.8, 3.0.8a)?");
  assert.deepEqual(named(pool(), /\breveal\b[^.]*\b(as|while|when) (it|they) (is|are) (put|moved|banished)\b/i), [],
    "a pool card reveals a card on its way to a zone (CR 3.0.7a, 3.0.4e)");
});

probe("weapon-zones-are-hands", () => {
  assert.equal(G.HANDS, 2, "the hand count moved");
  assert.deepEqual(named(pool(), /\bhave \d+ [a-z]+ zones?\b|\b(an? )?(additional|extra|another) [a-z]+ zone\b/i), ["Kayo"],
    "a new zone count (CR 3.0.10)");
  const GM = require("../engine/game.js"), D = X.loadData(), db = H.db();
  const k = D.HEROES.find(h => h.k === "kayo");
  const d = GM.parseDeck(D.DECKS[k.k]);
  const weapons = d.gear.map(e => C.resolveEntry(db, e, (k.code || "").slice(0, 3))).filter(c => c.resolved && (c.ty || []).includes("Weapon"));
  assert.ok(weapons.length <= 1, "Kayo's list holds a second weapon: read his one weapon zone (CR 3.0.10b)");
});

probe("sub-cards-the-pool-never-makes", () => {
  assert.deepEqual(named(pool(), /\bunder\b(?! (their|the attacking hero.?s?|target hero.?s?|your|its owner.?s?) control)/i), ["Ash"],
    "a new card puts or reads a card under another (CR 3.0.14, 3.0.14a)");
  assert.deepEqual(named(pool(), /\bAsh\b/), [], "a pool card creates Ash: its sub-card rules are live (CR 3.0.14b-e)");
});

probe("topsy-turvy-flips-every-deck", () => {
  assert.equal(PR.deckTopTo({deckFlip: "Topsy Turvy"}), "deckBottom", "the flip is gone");
  assert.equal(PR.deckTopTo.length, 1, "deckTopTo takes a seat now, but the user ruled (2026-12-14) that Topsy Turvy flips BOTH decks");
});

probe("attack-queue-never-filled", () => {
  const fs = require("fs"), path = require("path");
  for(const f of ["judge.js", "priority.js", "effects.js", "prompts.js", "local.js"])
    assert.ok(!/\bqueue\s*:/.test(fs.readFileSync(path.join(__dirname, "../engine", f), "utf8")),
      "engine/" + f + " writes a `queue` key: the attack queue is real now (CR 3.15.7a-f)");
  assert.deepEqual(named(pool(), /\battack (target|an?|each|the) (hero|ally|opponent|opposing)[^.]*\bwith\b|\bput [^.]* into the (attack )?queue\b/i), [],
    "a pool card adds an attack to the queue (CR 8.5.38): build the queue (CR 3.15.7a-f)");
});

probe("demi-heroes-by-becoming", () => {
  const raw = require("./helpers/extract").readCards(X.POOL).filter(c => c && c.name);
  const demi = new Set(raw.filter(c => (c.types || []).includes("Demi-Hero")).map(c => c.name));
  const W = X.loadData();
  for(const [k, list] of Object.entries(W.DECKS)){
    const d = G.parseDeck(list);
    assert.deepEqual(d.deck.concat(d.gear).filter(e => demi.has(e.name)).map(e => e.name), [],
      k + "'s list holds a Demi-Hero: it is in a card-pool now (CR 8.1.11, 8.1.11a)");
  }
  assert.deepEqual(named(pool(), /\bbecomes?\b[^.]*\b(agent|demi-hero)/i), ["Arakni, Web of Deceit"],
    "a new card makes a seat a Demi-Hero: does it enter the arena beside a hero (CR 8.1.11b)?");
});

probe("bow-read-from-the-loadout", () => {
  const raw = require("./helpers/extract").readCards(X.POOL).filter(c => c && c.name);
  const tyOf = nm => (raw.find(c => c.name === nm) || {}).types || [];
  const W = X.loadData();
  const withArrows = [], withQuiver = [];
  for(const [k, list] of Object.entries(W.DECKS)){
    const d = G.parseDeck(list);
    if(d.deck.some(e => tyOf(e.name).includes("Arrow"))){
      withArrows.push(k);
      assert.ok(d.gear.some(e => tyOf(e.name).includes("Bow") && tyOf(e.name).includes("2H")),
        k + " holds arrows and no 2H bow: ask \"only if they control a bow\" (CR 8.2.6a)");
    }
    if(d.gear.some(e => tyOf(e.name).includes("Quiver"))) withQuiver.push(k);
  }
  assert.deepEqual(withArrows, ["azalea"], "a new list holds arrows");
  assert.deepEqual(withQuiver, ["azalea"], "a new list holds a quiver: may it take an empty weapon zone (CR 8.2.15a)?");
  assert.deepEqual(named(pool(), /destroy[^.]*\bweapon|\bunequip/i), ["Flurry"],
    "a new card removes a weapon: an arrow could be left with no bow (CR 8.2.6a)");
  const arrow = pool().find(c => (c.ty || []).includes("Arrow"));
  assert.equal(PR.playZoneWhy(arrow, "arsenal", {}), null, "the bow half is read now: close this record");
});

probe("keyword-events-where-asked", () => {
  const g = table();
  for(const k of Object.keys(g)) assert.ok(!/^(events?|eventLog)$/.test(k), "a game key `" + k + "` keeps events: read CR 8.0.6a from it");
  /* `log` is the feed (judge.js, the newest LOG_KEEP lines), words for a player: no rule reads it */
  const fs = require("fs"), path = require("path");
  for(const f of ["judge.js", "effects.js", "parser.js", "priority.js"])
    assert.ok(!/\bg\.log\.(filter|some|find|indexOf|includes)\b|\bgame\.log\.(filter|some|find|indexOf|includes)\b/.test(fs.readFileSync(path.join(__dirname, "../engine", f), "utf8")),
      "engine/" + f + " reads the feed as events: CR 8.0.6a's events live there now");
  const S = require("../engine/sides.js");
  for(const k of ["made", "madeNames", "runes", "banPlay", "soulPut", "actNames"])
    assert.ok(k in S.freshHist(), "hist no longer counts `" + k + "`");
});

probe("keywords-only-in-a-name", () => {
  for(const k of ["mirage", "scrap"]){
    const re = new RegExp("\\b" + k + "\\b", "i");
    assert.deepEqual(pool().filter(c => (c.kw || []).some(x => re.test(x)) || re.test(c.tx || "")).map(c => c.name), [],
      "a pool card prints " + k + " (CR 8.3.25, 8.3.32): build it");
  }
});

probe("meld-at-zero", () => {
  const melds = pool().filter(c => (c.kw || []).some(x => /^meld$/i.test(x)));
  assert.deepEqual([...new Set(melds.map(c => c.name))].sort(), ["Arcane Seeds // Life", "Burn Up // Shock"],
    "a new meld card: read CR 8.3.38b's cost order and 8.3.38c's combined card");
  for(const c of melds) assert.equal(c.cost, 0, c.name + " costs " + c.cost + ": twice its base is not 0 now (CR 8.3.38b)");
});

/* P5g3 (CR 8.5.1-8.5.19): the effect forms the pool never prints. Each scans the pinned pool's text, sentence by sentence. */
const sentences = () => pool().flatMap(c => String(c.tx || "").replace(/\s+/g, " ").split(/(?<=\.)\s+/).map(t => ({name: c.name, t})));
const namesWhere = re => [...new Set(sentences().filter(x => re.test(x.t)).map(x => x.name))].sort();
probe("banish-forms-the-pool-lacks", () => {
  assert.deepEqual(namesWhere(/banish[^.]*\b(until|instead)\b/i), ["Herald of Judgment"],
    "a banish that lasts until something or is replaced (CR 8.5.1b, 8.5.1c): build it");
  const n = H.runOps(H.state({}, {hand: [{...H.card("Snatch", 1), uid: "b1"}]}, {turn: 3}), [["foeBanish", 1]], "probe");
  assert.deepEqual(n.sides[1].banish.map(c => c.uid), ["b1"], "a banish lands in the owner's banished zone, and stays");
  assert.ok(sentences().some(x => x.name === "Herald of Judgment" && /can't play cards from their banished zone until/.test(x.t)));
});
probe("damage-and-gain-need-life", () => {
  assert.deepEqual(namesWhere(/(damage|\{h\}) to (target |an? |each |all )?(weapon|equipment|item|aura|token|card)/i), [],
    "damage or life aimed at a lifeless object (CR 8.5.3c, 8.5.7a)");
  const n = H.runOps(H.state({hp: 20}, {}, {turn: 3}), [["life", 2]], "probe");
  assert.equal(n.sides[0].hp, 22, "life is gained by the hero");
});
probe("draws-and-discards-never-replaced", () => {
  assert.deepEqual(namesWhere(/\bdrawn\b|\bdrew\b|whenever you draw|would (draw|discard)/i), [],
    "a card that counts draws or replaces a draw or discard (CR 8.5.5c, 8.5.6a, 8.5.6c)");
  const n = H.runOps(H.state({deck: [{...H.card("Snatch", 1), uid: "d1"}]}, {}, {turn: 3}), [["draw", 1]], "probe");
  assert.deepEqual(n.sides[0].hand.map(c => c.uid), ["d1"], "a draw goes to the hand");
  assert.deepEqual(Object.keys(n.sides[0].hand[0]).filter(k => /^_dr/.test(k)), [], "a draw is stamped: something reads it now");
});
probe("looks-and-reveals-are-private", () => {
  for(const x of sentences().filter(x => /\blook at\b/i.test(x.t)))
    assert.match(x.t, /look at the top (\d+ )?cards? of/i, x.name + " looks at something other than a deck's top (CR 8.5.11c, 8.5.11d)");
  assert.deepEqual(namesWhere(/reveal[^.]*\buntil\b|until [^.]*reveal|whenever [^.]*revealed?|reveal[^.]*for the rest of/i), [],
    "a reveal until a condition, for a duration, or as a trigger (CR 8.5.17a, 8.5.17e)");
  const n = H.runOps(H.state({deck: [{...H.card("Snatch", 1), uid: "x1"}]}, {}, {turn: 3, actor: 0}), [["reveal", null, "look"]], "probe");
  assert.equal(n.revealed && n.revealed._to, 0, "a look is the looker's alone");
});
probe("loses-comes-with-cant-gain", () => {
  const loses = sentences().filter(x => /\bloses?\b(?! \d)(?! \{h\})/i.test(x.t));
  assert.deepEqual([...new Set(loses.map(x => x.name))].sort(), ["Dream Weavers", "Levia, Redeemed", "Passing Mirage"]);
  for(const x of loses) assert.match(x.t, /loses and can't gain phantasm|Cards you own lose blood debt/, x.name + " (CR 8.5.13a)");
  assert.deepEqual(namesWhere(/(gains?|gets?|have|has) blood debt/i), [], "a card GRANTS blood debt: Levia's loss now meets a non-base one");
  const P = require("../engine/parser.js");
  assert.ok(P.fxParse(H.card("Dream Weavers", 0) || H.card("Dream Weavers", 3)), "Dream Weavers reads");
});
probe("one-die-at-a-time", () => {
  assert.deepEqual(namesWhere(/\broll\b|\bdice\b/i), ["Knucklehead"], "a new roll (CR 8.5.18a)");
  assert.ok(sentences().some(x => x.name === "Knucklehead" && /Roll a 6 sided die/.test(x.t)));
  const n = H.runOps(H.state({}, {}, {turn: 3, seed: 5}), [["roll", 6]], "probe");
  assert.ok(n.lastRoll >= 1 && n.lastRoll <= 6, "one die, one face");
});
probe("every-search-is-optional", () => {
  const ss = sentences().filter(x => /\bsearch\b/i.test(x.t));
  assert.ok(ss.length >= 3, "the pool's searches went missing");
  for(const x of ss) assert.match(x.t, /you may search/, x.name + " searches without a may (CR 8.5.19c)");
  const P = require("../engine/parser.js");
  assert.ok(P.fxParse(H.card("Flamecall Awakening", 1)), "Flamecall Awakening reads");
});
probe("put-n-from-the-top-never-printed", () => {
  assert.deepEqual(namesWhere(/(\d+|second|third|fourth) (cards? )?from the top/i), [], "CR 8.5.15b");
  const n = H.runOps(H.state({}, {hand: [{...H.card("Snatch", 1), uid: "h1"}], deck: [{...H.card("Snatch", 2), uid: "d1"}]}, {turn: 3}), [["foeHandToDeck", 1]], "probe");
  assert.deepEqual(n.sides[1].deck.map(c => c.uid), ["h1", "d1"], "a put goes on top");
});
probe("token-enter-triggers-absent", () => {
  assert.deepEqual(namesWhere(/(when|whenever) [^.]*(token|runechant)[^.]* enters/i), [], "CR 8.5.2b");
  assert.deepEqual(namesWhere(/whenever you create/i), ["Viserai, Between Worlds"]);
  const n = H.runOps(H.state({}, {}, {turn: 3}), [["token", "Might"]], "probe");
  assert.ok(n.sides[0].board.some(b => b.kind === "token"), "a create puts the token in the arena");
});
probe("destroy-read-at-its-sites", () => {
  const P = require("../engine/parser.js");
  const said = namesWhere(/when this is destroyed,/i);
  assert.deepEqual(said, ["Phantasmal Haze", "Runechant of Lust", "Runechant of Sloth", "Wave of Reality"]);
  for(const nm of said){
    const c = pool().find(x => x.name === nm);
    const fx = P.fxParse({name: c.name, pitch: c.pitch, tx: c.tx, functional_text_plain: c.tx, tt: c.tt, ty: c.ty, kw: c.kw, power: c.power, def: c.def, cost: c.cost});
    assert.ok((fx.onDestroy || []).length, nm + " reads no destroy payload");
    assert.ok(!(fx.ops || []).some(o => (fx.onDestroy || []).includes(o)), nm + "'s destroy payload rides on play (CR 8.5.4a)");
  }
});
probe("modify-never-adds-a-number", () => {
  assert.deepEqual(namesWhere(/weapons?[^.]*gets? [+-]\d+\{d\}|(items?|equipment)[^.]*gets? [+-]\d+\{p\}/i), [], "CR 8.5.8a");
  const n = H.runOps(H.state({int: 4}, {}, {turn: 3, seed: 5}), [["roll", 6], ["intRoll"]], "probe");
  assert.equal(n.sides[0].int, n.lastRoll, "Knucklehead SETS the base intellect it names (CR 8.5.8b)");
});
probe("nothing-is-named", () => {
  assert.deepEqual(namesWhere(/\bname (a|an|one|two|\d+) |\bnamed\b|\bnames? (a|any) card/i), [], "a card that asks to NAME one (CR 8.5.21): build it");
  assert.deepEqual(namesWhere(/\bnames?\b/i), ["Angelic Wrath", "Luminaris, Celestial Fury", "Prism, Advent of Thrones"]);
  for(const x of sentences().filter(y => /\bnames?\b/i.test(y.t))) assert.match(x.t, /with Herald in its name/, x.name);
  const P = require("../engine/parser.js");
  assert.ok(P.fxParse(H.card("Angelic Wrath", 1)), "Angelic Wrath reads its name filter");
});

probe("pitch-many-never-printed", () => {
  assert.deepEqual(namesWhere(/\bpitch (two|three|all|them|those|each|\d+|cards)\b/i), [], "a multi-card pitch effect (CR 8.5.44a): build it");
  assert.deepEqual(namesWhere(/\bpitch it\b/i), ["Saltwater Swell"]);
  const P = require("../engine/parser.js");
  assert.match(JSON.stringify(P.fxParse(H.card("Saltwater Swell", 3))), /revColorPitch/, "Saltwater Swell pitches one revealed card");
});
probe("steal-equipped-never-printed", () => {
  assert.deepEqual(namesWhere(/\bsteal\b/i), ["Jack Be Quick"], "a new steal (CR 8.5.54b if it can take equipment): build it");
  const P = require("../engine/parser.js");
  const ops = JSON.stringify(P.fxParse(H.card("Jack Be Quick", 1)));
  assert.match(ops, /stealAlly/, "Jack Be Quick steals an ally");
});
probe("cheer-never-happens", () => {
  assert.deepEqual(namesWhere(/\bcheers?\b|\brevered\b/i), ["Prime the Crowd"], "a second cheer, or a Revered card (CR 8.5.57a): build the cheer");
  const P = require("../engine/parser.js");
  const fx = P.fxParse(H.card("Prime the Crowd", 1));
  assert.ok(!JSON.stringify(fx.ops || []).includes("cheer"), "the cheer became an op: build CR 8.5.57a");
});

probe("become-only-the-brood", () => {
  assert.deepEqual(namesWhere(/\bbecomes?\b|\bcop(y|ies)\b/i), ["Arakni, Trap-Door", "Arakni, Web of Deceit"],
    "a new become or copy (CR 8.5.25b-d: its parameters, a changed reference, the same reference twice): build it");
  const B = require("../engine/build.js");
  const six = B.agentsOf(H.db(), "chaos");
  assert.ok(six.length > 0, "fixture: no Agents read");
  const tx = nm => (pool().find(c => c.name === nm) || {}).tx || "";
  for(const a of six) assert.ok(/return to the brood/i.test(tx(a.n)), a.n + " does not return to the brood: may a seat become the Agent it is (CR 8.5.25d)?");
});
probe("transform-never-asked", () => {
  assert.deepEqual(namesWhere(/\btransform/i), ["Blasmophet, Levia Consumed", "Levia, Redeemed"],
    "a new card transforms (CR 8.5.36): build it");
  const W2 = X.loadData(), listed = new Set();
  for(const k in W2.DECKS){ const d = G.parseDeck(W2.DECKS[k]); for(const e of d.deck.concat(d.gear)) listed.add(e.name); }
  assert.ok(!listed.has("Levia, Redeemed") && !listed.has("Blasmophet, Levia Consumed"),
    "a precon lists a transform card now: build CR 8.5.36");
});
probe("exchange-never-printed", () => {
  assert.ok(pool().length > 800, "fixture: the pool scan reads nothing (re-aim this probe)");
  assert.deepEqual(namesWhere(/\bexchange/i), [], "a card exchanges (CR 8.5.49): build it");
});

probe("tokens-the-pool-never-makes", () => {
  /* P5g5 (CR 8.6): the 20 token definitions no pinned pool card makes. A new maker: add it to test/cr8g.test.js's MADE. */
  /* Pinned here: CR 8.6.1, CR 8.6.4, CR 8.6.5, CR 8.6.6, CR 8.6.7, CR 8.6.9, CR 8.6.13, CR 8.6.14, CR 8.6.15, CR 8.6.18,
     CR 8.6.23, CR 8.6.24, CR 8.6.25, CR 8.6.29, CR 8.6.32, CR 8.6.33, CR 8.6.34, CR 8.6.36, CR 8.6.37, CR 8.6.38. */
  assert.ok(pool().length > 800, "fixture: the pool scan reads nothing (re-aim this probe)");
  const CR = require("../data/cr.js");
  const never = CR.rows.filter(r => /^8\.6\.\d+$/.test(r.r) && APPROX["tokens-the-pool-never-makes"].cr.split(" ").includes(r.r));
  assert.equal(never.length, 20, "the record's rule list moved");
  for(const r of never){
    const nm = r.n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    assert.deepEqual(namesWhere(new RegExp("\\b(creates?|equip)\\b[^.]*\\b" + nm + " token", "i")), [],
      r.n + " is made by a pool card now (CR " + r.r + "): drive it in test/cr8g.test.js");
  }
  assert.ok(namesWhere(/\bcreates? a Runechant token/i).length, "fixture: the scan no longer sees a maker it should");
});
probe("one-game-two-seats", () => {
  const g = table();
  assert.equal(g.sides.length, 2);
  const down = J.winCheck({...g, sides: g.sides.map((s, i) => i === 1 ? {...s, hp: 0} : s)});
  assert.ok(down.over, "a loss with two seats no longer ends the game");
  assert.ok(!("match" in g) && !("score" in g), "the game state carries a match now: revisit this record");
});

probe("heave-window", () => {
  assert.equal(typeof E.heaveOffer, "function", "heaveOffer is gone");
  assert.equal(typeof E.heave, "function", "heave is gone");
  const tq = one("Thunder Quake");
  const card = {...tq, uid:3};
  const g = H.state({hand:[card], arsenal:null, res:3}, {});
  const offer = E.heaveOffer(g, 0);
  assert.ok(offer, "heave no longer offers with an empty arsenal and the cost in hand");
  const ep = E.beginEndPhase(g, 0);
  assert.ok(!/heave/i.test(ep.msgs.join(" ")),
    "the end phase now makes the heave offer itself — CR 4.4.1's problem is " +
    "solved or reintroduced, and either way the record must move");
});

/* a beginning-of-the-action-phase trigger never waits on the stack: Seismic Surge is gone before anybody holds priority */
probe("action-phase-triggers-no-window", () => {
  let g = table();
  const v = J.reduce({...g, sides: g.sides.map((s, i) => i !== 1 ? s : {...s, board: [...(s.board || []),
    {card: {...require("../engine/cards.js").resolveEntry(tdb(), {name: "Seismic Surge", p: 0, code: null, q: 1}), uid: "tokV"}, kind: "token", spent: false, uid: "tokV", sd: "turn"}]})}, {t: "endTurn"}, g.turnPlayer);
  let n = v.state; const seen = [n];
  for(let i = 0; i < 8 && n.turnPlayer === 0; i++){ n = J.reduce(n, n.arsenalFor != null ? {t: "arsenal", uid: null} : {t: "pass"}, n.arsenalFor != null ? n.arsenalFor : n.priority).state; seen.push(n); }
  assert.equal(n.turnPlayer, 1, "the turn was handed over"); assert.equal(n.phase, "action");
  assert.ok(!n.sides[1].board.some(b => b.uid === "tokV"), "Seismic Surge is still up: its trigger waits now, and the record must move");
  assert.equal(n.priority, 1);
  assert.ok(seen.every(s => !(s.stack || []).length), "a layer waited on the stack: the record must move");
});

/* CR 4.2.1 gives nobody priority in the start phase, so no state rests
   there: neither seat may act. */
probe("start-phase-passthrough", () => {
  /* TWO FIXTURES WERE WRONG BEFORE THE ENGINE WAS.

     The first hand-wrote `{phase:"start", priority:null}` and then
     asserted priority was null — a fabricated state answering its own
     question (v2.80), so opening the start phase to both seats was SILENT.

     The second asked the module's own `makeGame`, which is better and
     still not the claim: "nobody may act in the start phase" is CR 4.2.1
     and is GUARDED elsewhere. THE APPROXIMATION IS THAT NO STATE EVER
     RESTS THERE — so it has to be driven through a real turn handoff. */
  const start = S.makeGame({sides:[S.makeSide({id:0}), S.makeSide({id:1})]});
  assert.equal(start.phase, "start", "a fresh game no longer opens in the start phase");
  assert.equal(P.canAct(start, 0), false, "seat 0 may act in the start phase");

  let g = table();
  while(g.arsenalFor != null) g = J.reduce(g, {t:"arsenal", uid:null}, g.arsenalFor).state;
  const seen = [];
  let n = J.reduce(g, {t:"endTurn"}, g.turnPlayer).state;           seen.push(n.phase);
  if(n.phase === "action" && n.priority != null)
    n = J.reduce(n, {t:"pass"}, n.priority).state;                  seen.push(n.phase);
  let guard = 0;
  while(n.arsenalFor != null && guard++ < 5){
    n = J.reduce(n, {t:"arsenal", uid:null}, n.arsenalFor).state;   seen.push(n.phase);
  }
  assert.equal(n.turnPlayer, 1, "the handoff no longer reaches the other seat");
  assert.equal(n.phase, "action",
    "a state now RESTS in the start phase — the pass-through is closed and the " +
    "record must move (which is the right outcome the day a start-of-turn " +
    "trigger needs a pause)");
  assert.deepEqual(seen.filter(p => p === "start"), [],
    "the handoff now stops in the start phase, where CR 4.2.1 gives nobody priority");
});

/* CR 4.5.3 has three ways to lose and no more. judge.js removed the
   invented fatigue loss at v2.45 and the trainer kept it for four dozen
   versions — v3.01's shape with the invented rule on the board a PLAYER
   USES. CLOSED AT v4.26, and this probe is REVERSED: it asserted the
   deviation while the record was `open`, went red the day it was built,
   and now asserts the fix. That reversal is what a `stated`/`open`
   record is FOR (v4.02).

   THE JUDGE HALF IS DRIVEN. The trainer half is a claim about a babel
   block no drill can execute, so it is pinned as source — in BOTH
   directions (v3.98), because "the invented line is gone" is satisfied
   perfectly by a block that draws nothing and says nothing. */
probe("trainer-fatigue-loss", () => {
  /* judge: an empty deck is not a loss. */
  const g = H.state({deck:[], hand:[], hp:12}, {hp:12});
  assert.ok(!g.over, "fixture");
  const drawn = H.runOps(g, [["draw", 1]], "probe");
  assert.ok(!drawn.over, "judge.js now ends the game on an empty deck — CR 4.5.3 " +
                         "has three ways to lose and this would be a fourth");
  /* the trainer: the invented loss is GONE… */
  assert.ok(!/fatigued/.test(HTML) && !/wins by attrition/.test(HTML),
    "the invented fatigue loss is back in index.html");
  assert.ok(!/n\.over\s*=\s*\{win:\s*false\}\s*;\s*return\s*\{\.\.\.L\(n,\s*`Deck empty/.test(HTML),
    "…and so is the assignment that ended the game");
  /* …AND THE CR-CORRECT LINE IS THERE. Both halves, or a block that
     silently stopped drawing satisfies the first perfectly. */
  assert.ok(/CR 4\.5\.3: that is not a loss/.test(HTML),
    "the trainer no longer tells the player what an empty deck means — in a " +
    "training sim the sequence is the lesson");
  const J2 = fs.readFileSync(path.join(__dirname, "..", "engine", "judge.js"), "utf8");
  assert.ok(/CR 4\.5\.3: that is not a loss/.test(J2),
    "…and the two boards no longer say it the same way");
});

/* On an ATTACK card, `fx.ops` ride to RESOLUTION while the printed
   trigger fires on DECLARATION. MEASURED over the pinned pool rather
   than asserted, because the doc's number is the whole claim. */
probe("attack-ops-at-resolution", () => {
  /* THE FIRST VERSION OF THIS PROBE CLASSIFIED BY OP KIND AND WAS WRONG
     (v4.03). It read `fx.ops`, excluded the pre-run and the reveal family
     by NAME, and pinned ELEVEN — a number derived from a list of op kinds
     rather than from the engine. Driven, the answer is different: the
     pre-run in `execute` already runs `draw`/`discardRandom` at
     declaration, so three of the eleven were never late at all.

     DRIVE IT. Declare each card as a real attack and ask what has ALREADY
     happened by the time `pend` exists — an op still sitting in
     `pend.ops` is one that rides to RESOLUTION, which is the deviation
     this record is about. */
  H.db();
  const seen = new Set(); const rows = [];
  for(const c of pool()){
    if(!/when this attacks/i.test(c.tx || "")) continue;
    if(!TY.isAttack(c)) continue;
    if(/when this attacks[^.]*,\s*if\b/i.test(c.tx)) continue;   /* a nested gate is a different shape */
    if(seen.has(c.name)) continue; seen.add(c.name);
    const fx = PR.fxParse(c);
    if(!(fx.ops || []).length || fx.optCost) continue;
    const card = {...c, uid: 5000 + rows.length, cost: 0};
    const g = H.state({hand:[card], res:9, ap:1,
      deck:[{uid:8001, name:"Approx Filler A", tt:"Generic Action", ty:["Generic","Action"], tx:"", kw:[], pitch:1},
            {uid:8002, name:"Approx Filler B", tt:"Generic Action", ty:["Generic","Action"], tx:"", kw:[], pitch:1}],
      hist:{atk:0, non:0, arc:0, aura:0, made:0, booed:0, blue:0, red:0, trans:0, blueGY:0, atkNames:[]}},
      {hp:20}, {turn:3});
    let n;
    try { n = H.execute(g, card, "hand", 0, {attacking:true, isAttack:true, target:"hero"}); }
    catch(e){ assert.fail("declaring " + c.name + " threw: " + e.message); }
    const pendOps = ((n.pend && n.pend.ops) || []).map(o => o[0]);
    const kinds = (fx.ops || []).map(o => o[0]);
    const late = kinds.filter(k => pendOps.includes(k));
    rows.push({name:c.name, kinds, late});
  }
  const lateRows = rows.filter(r => r.late.length);
  const observable = lateRows.filter(r => !r.late.every(k => k === "noop"));

  /* 17 -> 15 AND 9 -> 7 AT v4.08, AND THE PROBE IS WHAT FORCED THE EDIT.
     Vexing Malice and Spellblade Assault left this census by being BUILT:
     their bare trigger routes to `fx.onAtk` and fires at declaration, so
     they no longer carry a payload in `fx.ops` at all. That is exactly
     what a `stated` record's probe is for — closing part of a gap turns
     it RED and the record has to be updated rather than left to rot
     (v4.02). */
  /* 15 -> 13 AND 7 -> 5 AT v4.78: Hyper Inflation and Pick Up the Point
     left the same way — `costTax` and `pickPrompt` joined `DECL_OPS`,
     because each is late in a way the SAME chain link can see. The three
     left carry a next-attack grant, which is late but not OBSERVABLY late:
     the next attack cannot be declared until this one resolves, and none of
     the three prints phantasm, so each always resolves. The set below is
     named for that reason rather than dropped. */
  /* 13 -> 14 AND 5 -> 6 AT v6.46: Murmuring Gloomblade (Viserai, Between Worlds, dealt now). Its
     "when this attacks or hits" Runechant fires at declaration (`fx.onAtk`, v6.46's own fix); what
     rides to resolution is its three printed-keyword `noop`s (banished-zone play, Usurp, Blood
     Debt), which change nothing there, so the OBSERVABLE set below is untouched. */
  assert.equal(rows.length, 14,
    "the number of bare when-this-attacks ATTACK cards with a payload moved");
  assert.equal(lateRows.length, 6,
    "the number whose payload rides to RESOLUTION moved");
  assert.deepEqual(observable.map(r => r.name).sort(),
    ["Brand with Cinderclaw", "Fire Tenet: Strike First", "Teklo Trebuchet 2000"],
    "the set of cards whose payload is OBSERVABLY late moved. Down means one " +
    "was moved to declaration and the ledger must say so; up is a regression. " +
    "(Three more are late and carry only a `noop`, which is not observable.)");

  /* AND THE CONTROL: the pre-run really does fire at declaration, so this
     probe can tell a late op from an early one rather than reporting
     everything late. */
  const early = rows.filter(r => !r.late.length).map(r => r.name);
  assert.ok(early.includes("Bare Fangs") && early.includes("Concoct Disorder"),
    "the declaration-time cards are no longer landing at declaration — this " +
    "probe can no longer tell the two moments apart");
});

probe("trainer-priority-machine", () => {
  assert.ok(/\bbphase\b/.test(HTML), "index.html no longer speaks bphase — the " +
    "trainer has been migrated onto priority.js and this record is closed");
  assert.equal(typeof P.fromTrainer, "function", "the shadow derivation is gone");
  assert.ok(/fromTrainer/.test(HTML), "the trainer no longer derives the CR machine at all");
  /* TWO FIXTURES WERE WRONG BEFORE THE ENGINE WAS, and both are shapes
     this project already names.

     A FLAT SCAN OF priority.js IS A FALSE POSITIVE: `fromTrainer` reads
     `t.bphase` legitimately — it is the shadow derivation and takes the
     TRAINER's state as its argument.

     AND `makeGame` REALLY DOES CARRY `bphase`. Every game carries both
     state vocabularies on purpose (v2.83), so asking the shape proves
     nothing. The claim that matters is that the CR machine never WRITES
     it: judge seeds the field and then freezes it, which is exactly the
     trap v2.83 records — a field that is present, plausible and never
     updated reads as an answer. */
  assert.deepEqual(P.PRI_FIELDS.filter(f => /^(mode|bphase)$/.test(f)), [],
    "priority.js's merged field list now carries a trainer field — the split is gone");
  let t0 = table();
  const seeded = t0.bphase;
  while(t0.arsenalFor != null) t0 = J.reduce(t0, {t:"arsenal", uid:null}, t0.arsenalFor).state;
  const seat = t0.turnPlayer;
  const atk = t0.sides[seat].hand.find(x => PR.isAttack(x));
  let t1 = settle(J.reduce(t0, {t:"play", uid:atk.uid, from:"hand"}, seat).state, atk.uid);
  assert.equal(t1.bphase, seeded,
    "judge.js now WRITES `bphase` — there are two rules vocabularies live at the " +
    "table again, and the record must move");
});

/* CR 1.4.5 makes choosing an attack-target mandatory, and the trainer
   never asks. THE MEASUREMENT IS THE ARGUMENT: its opponent is
   DUMMY_DECK, which holds no ally, so there is never a target to choose.
   This goes red the day the dummy deck gains one. */
probe("trainer-attack-target", () => {
  const W2 = X.loadData();
  assert.ok(Array.isArray(W2.DUMMY_DECK) && W2.DUMMY_DECK.length,
    "DUMMY_DECK is gone — the trainer's opponent changed shape");
  const names = W2.DUMMY_DECK.map(e => Array.isArray(e) ? e[0] : e.name);
  const allies = names.filter(nm => {
    const r = byName(nm)[0];
    return r && /\bAlly\b/i.test(r.tt || "");
  });
  assert.deepEqual(allies, [],
    "the trainer's dummy deck now holds an ally, so an attack-target choice is " +
    "reachable there and CR 1.4.5 must be built on that board");
});

/* ============================================================
   B. CARD SEMANTICS
   ============================================================ */

/* An X cost and an X quantity are refused rather than guessed. */
/* BUILT AT v5.70, AND THE PROBE IS TURNED ROUND. It was `stated` from v4.95:
   neither the arsenal-instant door nor the opponent's-turn door (nor the two
   reaction doors) paused for fusion or an X. A source probe for the wiring,
   because the doors are closures inside `Battle`, and DRIVEN for the effect:
   Ice Eternal played from the arsenal on their turn with X = 2 and a revealed
   Ice card mints two Frostbites and lands the fused arcane. The answers are
   what the sheets leave on the state; `test/instantdecl.test.js` runs the
   trainer's own question and sabotages each half. A regression to a door that
   asks nothing is red. */
probe("trainer-instant-doors-no-declarations", () => {
  const html = require("fs").readFileSync(require("path").join(__dirname, "..", "index.html"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "");
  const door = (a, b) => html.slice(html.indexOf(a), html.indexOf(b, html.indexOf(a) + 10));
  for(const [nm, a, b] of [["playRx", "const playRx = (i, addPaid) => setG", "const playRxA = () => setG"],
      ["playRxA", "const playRxA = () => setG", "const playArsenalInstant = () => setG"],
      ["playArsenalInstant", "const playArsenalInstant = () => setG", "const playFoeTurnRx = i => setG"],
      ["playFoeTurnRx", "const playFoeTurnRx = i => setG", "const foePassWindow = "]]){
    const body = door(a, b);
    assert.ok(body.length > 300, "door anchors moved");
    assert.match(body, /askInstantDecl\(/, nm + " asks no declaration again — the record must move");
  }
  const ask = door("const askInstantDecl = ", "const redoDoor = ");
  assert.match(ask, /askX\(/, "the instant doors never ask for X");
  assert.match(ask, /DawnParser\.fusionOffer\(/, "the instant doors never offer fusion");
  H.db();
  /* THE PREMISE: no reaction or instant prints either, so what reaches a door is a GRANT */
  const direct = [];
  for(const r of require("../data/pool.js")){
    if(!/Instant|Reaction/.test(r.type_text || "")) continue;
    for(const p of [1, 2, 3]){
      let c; try { c = H.card(r.name, p); } catch(e){ continue; }
      if(c && c.name && (PR.fxParse(c).fusionCost || c.cx)) direct.push(c.name + "|" + c.pitch);
    }
  }
  assert.deepEqual([...new Set(direct)], [], "a printed instant or reaction now prints fusion or an X");
  const asks = ["Aether Icevein", "Brain Freeze", "Polar Cap", "Ice Eternal"]
    .filter(nm => { const c = H.card(nm, 3); return PR.fxParse(c).fusionCost || c.cx; });
  assert.deepEqual(asks, ["Aether Icevein", "Brain Freeze", "Polar Cap", "Ice Eternal"],
    "fixture: the blue cards the arsenal door can free stopped printing fusion or an X");
  /* DRIVEN: the answers the sheets leave are honoured */
  const fuel = n => ({name: "Fuel" + n, uid: "F" + n, pitch: 3, power: null, def: 2, cost: 0,
    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []});
  const ie = {...H.card("Ice Eternal", 3), uid: "IE"}, cs = {...H.card("Cold Snap", 3), uid: "CS"};
  const g = {...H.state({res: 0, ap: 0, arsenal: ie, hand: [cs, fuel(1), fuel(2)]}, {res: 0},
    {actor: 0, turnPlayer: 1}), mode: "foeturn", pend: null, _x: 2, _fuseUid: "CS"};
  const out = H.fx(g, (f, n) => f.playAtSpeed(n, ie, "arsenal", {window: "instant"}));
  assert.equal(out.why, null);
  assert.equal(out.game.sides[1].board.filter(b => /frostbite/i.test(b.card.name)).length, 2,
    "X = 2 declared at instant speed minted no Frostbites");
  assert.equal(g.sides[1].hp - out.game.sides[1].hp, 2, "the revealed card did not fuse it");
});

probe("instant-pump-own-attack-only", () => {
  /* DRIVEN, and it asserts the DEVIATION: seat 0 holds Lightning Press in
     the defence window against seat 1's legal target, and the table
     refuses it. The day the opponent's attack is offered, this goes red. */
  const db = H.db();
  if(!db) return;
  const atk = {...H.card("Wounding Blow", 3), uid: "OPP"};
  const press = {...H.card("Lightning Press", 1), uid: "LP"};
  const g = {...H.state({hand: [press], res: 6}, {}, {turn: 3, actor: 0}),
    phase: "action", step: "reaction", turnPlayer: 1, attacker: 1, priority: 0,
    passed: [false, false], firstPlayer: 1, round: 1, over: null, stack: [], chain: [], chainCards: [atk],
    pend: {card: atk, from: "hand", by: 1, total: atk.power, ga: false, ops: [], onHit: []}};
  assert.match(String(J.legal(g, {t: "play", uid: "LP", from: "hand"}, 0)), /isn't yours$/,
    "the opponent's attack is now a legal target — the record must move");
  /* THE PREMISE: no deck holds an instant pump AND a card that rewards the
     attack it defends being pumped. */
  const GM = require("../engine/game.js"), X = require("./helpers/extract.js"), D = X.loadData();
  const both = [];
  for(const h of D.HEROES){
    const d = GM.parseDeck(D.DECKS[h.k]), sa = (h.code || "").slice(0, 3);
    const cs = [...d.gear, ...d.deck].map(e => C.resolveEntry(db, e, sa)).filter(c => c.resolved);
    const pump = cs.some(c => c.name === "Lightning Press" || c.name === "Concealed Object");
    const rewards = cs.some(c => JSON.stringify(PR.fxParse(c)).includes("defPumped"));
    if(pump && rewards) both.push(h.n);
  }
  assert.deepEqual(both, [], "a deck holds both halves — pumping the opponent's attack is no longer dominated");
});

probe("attack-grant-misses-own-attack", () => {
  /* CLOSED, PROBE TURNED ROUND. DRIVEN AT THE TABLE, asserting the thing is
     BUILT: V of the Vanguard with two Light cards charged swings for its
     printed power PLUS the +2 it grants. RULING (user, 2026-10-31): V's "Your
     attacks this combat chain get +1{p} for each Light card charged this way"
     includes V itself: "Yes." A regression back to the printed 3 is red.
     (The numbers, the next link and the chain close are `vanguardself.test.js`.) */
  const db = H.db();
  if(!db) return;
  PR.fxReset();
  const cc = (nm, p, uid) => ({...C.resolveEntry(db, {name: nm, p, code: null, q: 1}), uid});
  const v = cc("V of the Vanguard", 2, 1);
  let g = H.state({name: "Boltyn", res: 9, ap: 3, hand: [v, cc("Bolt of Courage", 1, 2), cc("Take Flight", 1, 3)]},
                  {name: "Them", res: 9, hp: 20}, {turn: 3, actor: 0, turnPlayer: 0, seed: "vov"});
  let s = J.reduce({...g, phase: "action", step: "layer", priority: 0, passed: []}, {t: "play", uid: 1, from: "hand"}, 0).state;
  for(const nx of [2, 3, null]){
    if(!(s.pending && s.pending.kind === "charge")) break;
    s = J.reduce(s, nx == null ? {t: "charge"} : {t: "charge", uid: nx}, 0).state;
  }
  let guard = 0;
  while(s.pend && s.step !== "resolution" && guard++ < 60){
    const who = s.priority; if(who == null) break;
    const r = J.reduce(s, {t: "pass"}, who); if(r.error) break; s = r.state;
  }
  assert.equal(s.step, "resolution", "the drive never reached the resolution step");
  assert.deepEqual((s.sides[0].atkBuff || []).map(b => b.amt), [2], "fixture: two Light cards charged, +2 granted");
  assert.equal(20 - s.sides[1].hp, v.power + 2,
    "V deals its printed power plus the +2 it grants (RULING user 2026-10-31) — it was the printed 3");
});

probe("played-target-partial-resolution", () => {
  /* CLOSED AT v6.00 — the probe turned round. It asserted Pass Over was LEGAL
     with nothing to banish because it also prints a transcend; a target is
     required (RULING user 2026-11-07), so it now asserts the refusal, and
     the legal play once a target exists. */
  const db = H.db();
  if(!db) return;
  const po = {...C.resolveEntry(db, {name: "Pass Over", p: 1, code: null, q: 1}), uid: "PO"};
  const mk = foeGrave => ({...H.state({hand: [po], res: 9, ap: 1}, {grave: foeGrave}, {turn: 3, actor: 0, turnPlayer: 0}),
    phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []});
  assert.match(String(J.legal(mk([]), {t: "play", uid: "PO", from: "hand"}, 0)), /can be its target/,
    "Pass Over with nothing to target is legal again — the record must move");
  const wb = {...C.resolveEntry(db, {name: "Wounding Blow", p: 1, code: null, q: 1}), uid: "wb"};
  assert.equal(J.legal(mk([wb]), {t: "play", uid: "PO", from: "hand"}, 0), null);
});

/* CLOSED AT v5.72 — the probe turned round (v4.02). It asserted the
   DEVIATION for fifty versions (the activation held on the stack with no
   target and no X, the pick opening only as it resolved); it now DRIVES the
   declaration at the table and asserts the layer carries it. */
probe("activation-target-declared", () => {
  const db = H.db();
  if(!db) return;
  const B = require("../engine/build.js");
  const cc = (nm, p, uid) => ({...C.resolveEntry(db, {name: nm, p, code: null, q: 1}), uid});
  const haunt = cc("Beckoning Haunt", 0, 41); B.equipPiece(haunt);
  let g = {...H.state({res: 9, ap: 1, gear: [haunt],
                       grave: [cc("Waning Vengeance", 1, "wv"), cc("Malefic Incantation", 1, "mi")]},
                      {res: 9, hand: [cc("Oasis Respite", 1, "oas")]},
                      {turn: 3, actor: 0, turnPlayer: 0}),
           phase: "action", step: "layer", priority: 0, passed: [false, false],
           stack: [], chain: [], chainCards: []};
  const asked = J.reduce(g, {t: "activate", uid: 41, from: "gear"}, 0).state;
  assert.equal(asked.pending && asked.pending.kind, "abtarget",
    "no target was asked for at ACTIVATION — it is being chosen at resolution again");
  assert.ok(!(asked.stack || []).length, "the activation reached the stack before its target was declared");
  const n = J.reduce(asked, {t: "abtarget", uid: "wv"}, 0).state;
  const layer = (n.stack || []).find(l => l && l.k === "play");
  assert.ok(layer, "the activation was not held for the other seat's window");
  assert.ok(!n.prompt, "a sheet opened at ACTIVATION — the pick belongs to the declaration");
  assert.equal(layer.decl._actTarget && layer.decl._actTarget.uid, "wv", "the held layer does not carry the declared target");
  assert.equal(layer.decl._x, 1, "the held layer does not carry the declared X");
  const r = H.drain(J.reduce(J.reduce(n, {t: "pass"}, 0).state, {t: "pass"}, 1).state);
  assert.ok(r.sides[0].hand.some(x => x.uid === "wv") && !r.prompt,
    "the declared target did not come back without a second choice");
});

/* CLOSED AT v4.72 — the probe turned round (v4.02). It asserted the
   refusal for seventy versions; it now DRIVES the declaration at the table
   and asserts the declared X is what the mint creates. */
probe("x-cost-declared", () => {
  const ice = byName("Ice Eternal")[0];
  assert.ok(ice, "Ice Eternal left the pool");
  H.db();
  const ie = {...H.card("Ice Eternal", 3), uid: "ie"};
  assert.equal(ie.cx, 2, "the X count on the printed cost stopped being carried");
  const g = {...H.state({res: 4, ap: 1, hand: [ie]}, {hand: []}, {turn: 3, actor: 0, turnPlayer: 0}),
             phase: "action", step: "layer", priority: 0, passed: [false, false],
             stack: [], chain: [], chainCards: []};
  const r = J.reduce(g, {t: "play", uid: "ie", from: "hand"}, 0);
  assert.ok(!r.error, String(r.error));
  assert.equal(r.state.pending && r.state.pending.kind, "xval",
    "no X was asked for — a free X is being read as something");
  const n = H.drain(J.reduce(r.state, {t: "xval", x: 2}, 0).state);
  assert.equal(n.sides[1].board.filter(b => /frostbite/i.test(b.card.name)).length, 2,
    "the declared X is not what the mint creates");
  assert.equal(n.sides[0].res, 0, "X = 2 was not charged twice");
});

/* Mask of the Swarming Claw's parametrised spellvoid is refused; the
   piece keeps its printed Arcane Barrier. DRIVEN through `arcaneSoaks`,
   which is the one reader that offers a soak. */
/* BUILT AT v4.75, AND THE PROBE IS TURNED ROUND. The old probe asked
   `arcaneSoaks(sd)` with no game at all — so X read 0 and the piece offered
   its barrier alone whatever the engine did. It PASSED against the build,
   which is v2.80's hand-written state answering its own question, and it
   is DRIVEN now: an arcane hit through `runOps` on the Mask-wearer's turn,
   with one link resolved and one being answered. */
probe("spellvoid-x-read", () => {
  const mask = byName("Mask of the Swarming Claw")[0];
  assert.ok(mask, "Mask of the Swarming Claw left the pool");
  H.db();
  const hit = (turnPlayer, by) => {
    /* ONE floating resource, so the paid barrier is offerable in both
       halves — with none, a sheet holding only an unaffordable barrier is
       never raised, and the negative half reads like nothing at all. */
    let g = H.state({hp: 20, gear: [{...mask, uid: "mk"}], res: 1, hand: []}, {hp: 20, res: 9},
                    {turn: 3, actor: 1, turnPlayer});
    g = {...g, pend: {by, total: 3, card: {name: "Probe Swing"}}, chain: [{kind: "atk"}, {kind: "arc"}]};
    const q = (H.runOps(g, [["arcane", 3]], "Probe Bolt").promptQ || []).find(p => p.tag === "soak");
    return q ? q.options.map(o => o.kind + " " + o.amount).sort() : [];
  };
  assert.deepEqual(hit(0, 0), ["barrier 1", "spellvoid 2"],
    "on the wearer's own turn X is the links they control — one resolved, one being answered");
  assert.deepEqual(hit(1, 1), ["barrier 1"],
    "on the OPPONENT's turn the wearer controls no chain link, so X is 0 and nothing is offered");
  /* THE OTHER HALF: plain spellvoid and plain arcane barrier are LIVE.
     The keyword ledger called both `inert-dummy` until v4.02, on a reason
     — "the dummy deals only physical" — that named a training prop
     retired at v2.71. */
  const L = require("../tools/ledger.js");
  const KW = L.KEYWORDS || L;
  assert.notEqual(KW["arcane barrier"].status, "inert-dummy",
    "the keyword ledger still calls arcane barrier inert — it is paid at the point " +
    "arcane damage is dealt, on both boards");
  assert.notEqual(KW["spellvoid"].status, "inert-dummy",
    "the keyword ledger still calls spellvoid inert");
});

/* Walk in My Shoes' crush rider halves the opponent's base values for a
   turn and has no reader — so it arms no next-turn entry. */
probe("steam-build-powcard-read", () => {
  /* A `closed` PROBE ASSERTS THE THING IS **BUILT**, so it goes red when it
     REGRESSES (v4.02). The `stated` probe this replaces asserted the three
     readers were missing and went red the moment v4.63 built them — which
     is the whole point of the two directions.

     THE WHOLE SENTENCE READS, AS A GATE AND AN OP. */
  assert.deepEqual(PR.classifyClause("if this has no steam counters, put a steam counter on it"),
    {status: "run", ops: [["ctrSrc", {kind: "steam", n: 1, label: "steam"}]], cond: "noCtr:steam"});
  /* AND THE PRONOUN ALONE STILL REFUSES — the pool prints "on it" meaning
     three OTHER objects (Crow's Nest's arrow, a created token, a sharpened
     sword), so a bare reading would guess. `on this` has no claimant and
     no reader, which is v4.52's rule about unclaimed vocabulary. */
  for(const t of ["put a steam counter on this", "put a steam counter on it"])
    assert.equal(PR.classifyClause(t), null, "`" + t + "` must not be read without its gate");
  const pw = PR.parseHeroPower(
    "Action - {r}{r}: If this has no steam counters, put a steam counter on it. Go again", true);
  assert.ok(pw && pw.cost === 2 && pw.ga === true && pw.kind === "action",
    "parseHeroPower answers the printed line: cost 2, go again, action speed");

  /* IT IS STILL ONE CARD — the measurement the named shape rests on. */
  const steam = pool().filter(c => { const wc = PR.weaponCost(c.tx || "");
    return !!(wc && wc.needSteam); }).map(c => c.name).sort();
  assert.deepEqual(steam, ["Plasma Barrel Shot"], "the set of `needSteam` records moved");

  /* THE CARD REPORTS FINISHED, and the powCard is the ordinary builder's —
     no hand-written text and no stamp for anything to read instead. */
  PR.fxReset();
  const card = one("Plasma Barrel Shot");
  assert.equal(PR.fxParse(card).tier, "full", "the card reads in full");
  const gr = {...card, uid: 41}; BL.equipPiece(gr);
  assert.ok(gr.powCard, "the piece has its ability");
  assert.equal(gr.powCard._buildSteam, undefined, "no hand-written stamp");
  assert.equal(gr.powCard.tx, "If this has no steam counters, put a steam counter on it. Go again",
    "the powCard carries the PRINTED line, cost prefix stripped");

  /* DRIVEN, BOTH HALVES OF THE GATE, through the real reducer. */
  H.db(); PR.fxReset();
  const g0 = {...H.state({res: 20, ap: 9, gear: [gr], counters: {}}, {},
                         {turn: 3, actor: 0, turnPlayer: 0}),
              stack: [], chain: [], boostChain: 0,
              phase: "action", step: "layer", priority: 0, passed: []};
  let out = J.reduce(g0, {t: "activate", uid: "gp41"}, 0);
  assert.ok(!out.error, "the first activation is legal: " + out.error);
  assert.equal(((out.state.sides[0].counters || {})[41] || {}).steam, 1,
    "and it puts the counter on the GUN, keyed by the piece's uid");
  const again = {...out.state,
    sides: out.state.sides.map((s, i) => i === 0 ? {...s, weaponUsed: {}, ap: 9} : s)};
  out = J.reduce(again, {t: "activate", uid: "gp41"}, 0);
  assert.ok(out.error && /already carries a steam counter/.test(out.error),
    "a second is refused BEFORE it is paid, off the same parse");
});

probe("charged-this-way-count", () => {
  /* A `closed` PROBE ASSERTS THE THING IS **BUILT**, so it goes red when it
     REGRESSES (v4.02) — the probe this replaces asserted the deviation and
     went red the moment v4.56 landed, which is the whole point of the two
     directions. The POSITIVE CONTROL is still the eight records v4.48 read:
     a reader that claimed everything would satisfy the line below perfectly
     (v3.98: ask for both halves). */
  const rows = [];
  for(const c of pool()){
    if(!(c.tx && /\+\d+\{[pd]\} for each /i.test(c.tx))) continue;
    PR.fxReset();
    const fx = PR.fxParse(c);
    const read = (fx.ops || []).some(o => Object.values(PR.PER_COUNT["{p}"]).includes(o[0])
                                       || (o[0] === "atkBuff" && !!o[4]))
              || !!(fx.defSelf && fx.defSelf.per);
    rows.push({name: c.name + "|" + c.pitch, read, tier: fx.tier});
  }
  assert.equal(rows.length, 9, "the number of pool records printing FOR-EACH moved");
  assert.deepEqual(rows.filter(r => !r.read).map(r => r.name), [],
    "every for-each record is read since v4.56 — one arriving here is a regression");

  /* THE WINDOW POSITION WAS THE HALF THIS RECORD GOT WRONG, so it is the
     half driven hardest: the standing grant has read since v3.87 and the
     database simply prints its window in the other position. */
  PR.fxReset();
  const vov = PR.fxParse(pool().find(c => c.name === "V of the Vanguard"));
  assert.equal(vov.tier, "full", "the card reads in full");
  assert.deepEqual((vov.ops || []).find(o => o[0] === "atkBuff"),
    ["atkBuff", 1, null, "chain", "perChargedLight"],
    "one printed pip, the printed window, and the countable");
  assert.ok(!vov.self, "and no flat pump is granted in its place");

  /* AND THE COUNT HALF WAS REAL. `multi` has a reader now, the offer carries
     it, and the offer SHRINKS as cards are chosen — which cannot be derived
     from the hand, because a charge is settled in `execute` long after the
     last answer. */
  const multi = pool().filter(c => { PR.fxReset();
    const cc = PR.fxParse(c).chargeCost; return !!(cc && cc.multi); })
    .map(c => c.name + "|" + c.pitch).sort();
  assert.deepEqual(multi, ["V of the Vanguard|2"],
    "the set of records whose charge cost reads `multi` moved — V of the "
    + "Vanguard is the only one");
  PR.fxReset();
  const vovC = pool().find(c => c.name === "V of the Vanguard");
  const mk = (uid, nm, pitch, ty) => ({uid, name: nm, pitch, tt: "Generic Action",
                                       ty: ty || ["Generic", "Action"], tx: ""});
  const hand = [{...vovC, uid: "src"}, mk("a1", "A", 2), mk("a2", "B", 1)];
  const off = PR.chargeOffer({...vovC, uid: "src"}, {hand}, "src");
  assert.deepEqual(Object.keys(off || {}).sort(), ["multi", "uids"],
    "the offer carries the count");
  assert.equal(off.multi, true, "and reads it as a repeated charge");
  assert.deepEqual(PR.chargeOffer({...vovC, uid: "src"}, {hand}, "src", ["a1"]).uids, ["a2"],
    "a card already chosen is off the next offer");
  /* AND THE COUNTABLE IS DRIVEN off the trace, with a non-Light card
     charged alongside as the row that separates a class test from a count. */
  assert.equal(E.powPer({_chgWay: [mk(1, "L", 2, ["Light", "Action"]),
                                   mk(2, "G", 1, ["Generic", "Action"])]},
    "perChargedLight"), 1, "only the Light card counts");
});

/* BUILT AT v4.73, AND THE PROBE IS TURNED ROUND. It asserted that Walk in
   My Shoes was the one refused crush rider of twelve; the day the rider
   read, that went red — which is the reversal an `open` record exists to
   force (v4.02). It now asserts the whole family READS, and drives the
   halving through `runOps` so a parse that armed nothing cannot pass. */
probe("crush-halving-rider-read", () => {
  /* THE FIRST DRAFT OF THE OLD PROBE PASSED VACUOUSLY — it filtered an
     `fx.crush` the card did not set. Ask the clause STATUS, and carry the
     control. MEASURED over the pinned pool: twelve cards print a `Crush -`
     rider and all twelve are read now. */
  const rows = [];
  const seen = new Set();
  for(const c of pool()){
    const cl = (PR.fxParse(c).clauses || []).find(x => /^crush\s*[-—]/i.test(x.t));
    if(!cl || seen.has(c.name)) continue; seen.add(c.name);
    rows.push({name:c.name, st:cl.st, armed: !!PR.fxParse(c).crush});
  }
  assert.equal(rows.length, 12, "the number of pool cards printing a Crush rider moved");
  assert.deepEqual(rows.filter(r => r.st !== "run").map(r => r.name), [],
    "a crush rider stopped being read");
  const wims = rows.find(r => r.name === "Walk in My Shoes");
  assert.ok(wims && wims.armed, "Walk in My Shoes' rider reads but arms no crush payload");
  /* DRIVEN: the rider's op halves THEIR attack action card NOW, and not
     their non-attack. A parse that armed an op nothing runs passes above. */
  const swing = {name:"Probe Swing", tt:"Generic Action - Attack", ty:["Generic","Action","Attack"],
                 tx:"", kw:[], power:6, def:3, pitch:1, cost:0, uid:"ps"};
  const other = {name:"Probe Rite", tt:"Generic Action", ty:["Generic","Action"],
                 tx:"", kw:[], def:3, pitch:1, cost:0, uid:"pr"};
  const g = H.runOps(H.state({}, {hand:[swing, other]}, {turn:3}),
                     (PR.fxParse(H.card("Walk in My Shoes", 2)).crush || {}).ops || [], "Walk in My Shoes");
  const hand = g.sides[1].hand;
  assert.deepEqual([hand[0].power, hand[0].def], [3, 2], "their attack action card was not halved on the spot");
  assert.equal(hand[1].def, 3, "a NON-attack action card was halved — the card names attack action cards");
});

/* A halving of cards a hero CONTROLS stamps every zone that hero holds.
   The deviation: a card sitting in a HAND is halved, where the CR's
   "control" reaches the chain and the defenders. Goes RED the day the
   halving is narrowed to controlled zones — and then this record moves. */
probe("halving-reads-every-zone", () => {
  const swing = {name:"Probe Held", tt:"Generic Action - Attack", ty:["Generic","Action","Attack"],
                 tx:"", kw:[], power:6, def:3, pitch:1, cost:0, uid:"ph"};
  const sd = H.side({hand:[swing], deck:[{...swing, uid:"pd"}], nextTurn:[{kind:"halveBase", amt:0, ready:false}]});
  const out = E.restampHalving(sd);
  assert.equal(out.hand[0].power, 3, "a card in HAND is no longer halved — the record must move");
  assert.equal(out.deck[0].power, 3, "a card in the DECK is no longer halved — the record must move");
  /* the minted-card half: the pool's only attack action card an effect
     creates prints nothing a halving can move. */
  const tiger = H.card("Crouching Tiger", 0);
  assert.ok(PR.isAtkActionCard(tiger));
  assert.ok(!(tiger.power > 1) && !(tiger.def > 1),
    "Crouching Tiger now prints a value a halving would move — a card minted mid-window is not stamped");
});

/* Surge is evaluated as `amp > 0` rather than as the arcane damage
   actually dealt. The observable: a side holding an amp with NO damage
   dealt this turn satisfies the condition. */
/* CLOSED AT v4.77, and the probe DRIVES the card rather than scanning for
   the word `amp`. Aether Quickening (pitch 3) deals 2 and surges above 2:
   with an amp of 1 into a ward of 1, two land and it must NOT surge — the
   case the `amp > 0` prediction got wrong. The positive control is the same
   card with no ward, or a probe that refused every surge would pass. */
probe("surge-dealt-read", () => {
  H.db();
  const AQ = {...H.card("Aether Quickening", 3), uid: "aq"};
  const go = ward => {
    let g = H.state({hp: 20, res: 5, ap: 1, hand: [AQ], amp: 1}, {hp: 20, res: 0, hand: [], ward},
                    {turn: 3, actor: 0, turnPlayer: 0, phase: "action"});
    g = H.execute(g, AQ, "hand", 0, {});
    return {ap: g.sides[0].ap, hp: g.sides[1].hp};
  };
  assert.deepEqual(go(1), {ap: 0, hp: 18}, "two landed and it surged anyway — the amp is being read, not the damage");
  assert.deepEqual(go(0), {ap: 1, hp: 17}, "three landed and it did not surge");
});

/* A forced pitch or discard with no printed choice is auto-picked rather
   than prompted. DRIVEN: a forced discard opens no sheet. */
/* CLOSED AT v4.81, and the probe it replaces drove `discardRandom` — the
   one discard that is RANDOM, which asks nobody on any build, so it could
   never have gone red (v4.36's inert probe, again). */
probe("chosen-discard-asked", () => {
  const c = (u, p) => ({uid:u, name:"Probe " + u, power:3, pitch:p, tt:"Generic Action - Attack",
                        ty:["Generic","Action","Attack"], tx:"", kw:[]});
  const mine = H.runOps(H.state({hand:[c(1,1), c(2,2)]}, {}), [["selfDiscard", 1], ["draw", 1]], "probe");
  const q = (mine.promptQ || [])[0];
  assert.ok(q && q.tag === "pick" && q.discard && q.side === 0, "a chosen discard no longer asks the discarder");
  assert.deepEqual(q.discard.rest, [["draw", 1]], "…and the draw printed after it rides on the sheet");
  assert.equal(mine.sides[0].hand.length, 2, "nothing is discarded before the answer");
  const theirs = H.runOps(H.state({}, {hand:[c(3,1), c(4,2)]}), [["foeDiscard", 1]], "probe");
  assert.equal(((theirs.promptQ || [])[0] || {}).side, 1, "\"they discard\" is asked of THEM");
});

/* STATED AT v4.81, NARROWED AT v4.85 — what is left of the cost half.
   DRIVEN: a non-random additional-cost discard takes a card without asking.
   Synthetic, because no pool card prints the shape (Savage Feast's is
   random), and that is why it is left: nothing a match deals reaches it. */
probe("cost-discard-auto-picked", () => {
  const db = H.db();
  if(!db) return;
  const at = (uid, name, pitch, power) => ({uid, name, pitch, cost: 0, power, def: 2,
    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], kw: [], tx: ""});
  const c = Object.assign(at(77, "Probe Additional Discard", 1, 3),
    {tx: "As an additional cost to play this, discard a card."});
  const g = H.state({hand: [c, at(1, "Probe Keep A", 1, 5), at(2, "Probe Keep B", 3, 1)], res: 9, ap: 1},
                    {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  const out = H.execute(g, c, "hand", 0), n = out.game || out;
  assert.equal(n.sides[0].grave.filter(x => /Probe Keep/.test(x.name)).length, 1,
    "fixture: the additional cost was not paid at all");
  assert.ok(!n.pending && !n.prompt && !(n.promptQ || []).length,
    "the additional-cost discard ASKS now — the record must move");
});

/* CLOSED AT v4.85 — the activation half. The probe is turned round: it
   asserted Carrion Crown took the first of two allies, and asserts the
   seat is ASKED now. Two DIFFERENT allies, because two copies of one card
   are no choice (v3.55) and the old fixture held two Barnacles. */
probe("activation-discard-cost-asked", () => {
  const db = H.db();
  if(!db) return;
  const PRx = require("../engine/parser.js");
  const cc = C.resolveEntry(db, {name: "Carrion Crown", p: 0, code: null, q: 1});
  const pw = PRx.parseHeroPower(cc.tx, true);
  const pc = {name: "Carrion Crown — ability", pitch: 0, cost: 0, power: null, def: null,
    tt: "Equipment Ability", kw: ["Go again"], gkw: [], tx: "Draw a card. Go again",
    sd: true, _discardCost: pw.discardCost.filter, _discardSubject: pw.discardCost.subject, uid: "gp901"};
  const ally = (n, u) => Object.assign({}, C.resolveEntry(db, {name: n, p: 2, code: null, q: 1}), {uid: u});
  let g = H.state({gear: [Object.assign({}, cc, {uid: 901, pow: pw, powCard: pc})],
                   hand: [ally("Barnacle", 501), ally("Swabbie", 502)], deck: [{uid: 600, name: "T", pitch: 1}], res: 9, ap: 1},
                  {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3});
  g = Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
  const s = H.J.reduce(g, {t: "activate", uid: 901, from: "gear"}, 0).state;
  assert.equal(s.pending && s.pending.kind, "discost", "the cost took an ally without asking which");
  assert.deepEqual(s.pending.uids, [501, 502]);
  assert.equal(s.sides[0].hand.length, 2, "an ally left the hand before the question was answered");
});

/* EVERY pool DECK card reads something. The probe is turned round. */
probe("pool-deck-complete", () => {
  /* THE HISTORY IS KEPT BECAUSE EACH DEPARTURE TAUGHT THE SAME LESSON.
     -Danger Digits AT v4.38, -Banneret of Salvation AT v4.41,
     -Hope Merchant's Hood AT v4.43: each time this drill went RED the
     moment the card was built, which is what an `open` record is FOR
     (v4.02), and each time it corrected the record's own stated REASON,
     because a recorded reason is only as good as the day it was measured
     (v3.69). Banneret's blocker was the TRIGGER and the DELAY, not the
     payload; the Hood's was one sentence in the parser and not "machinery
     prompts.js does not have".

     -GLISTEN AT v4.44, and it is the ONE whose blocker was named
     correctly: an ALLOCATOR, a prompt variant that APPORTIONS. So the
     record is CLOSED and this probe asserts the ABSENCE — a deck card
     arriving at `none` is a regression now, not a backlog item. */
  const want = [];
  /* A HERO IS NOT A DECK CARD AND NEITHER IS A TOKEN, and the pool holds
     all three (v3.21 keeps tokens by TYPE, v3.76 put Arakni's six Agents in
     the same way). The audit's headline "none" is over DECK cards; a flat
     census reports twelve and reads as twelve regressions that are in
     fact the pool being complete. So all three sets are pinned SEPARATELY
     — which is worth more than the one number, because it says where an
     arrival landed.

     AND THE OTHER TWO SETS ARE THIS DRILL'S POSITIVE CONTROL (v4.00,
     v3.98). An empty set is exactly what a census that stopped censusing
     returns, so a drill asserting only the empty half passes by finding
     nothing. Those two are non-empty and pinned by COUNT, so the walk is
     proved alive by the same pass that reports the deck set clean. */
  const kind = c => {
    const ty = (c.ty || []).join(" ") + " " + (c.tt || "");
    if(/\bDemi-Hero\b|\bHero\b/i.test(ty)) return "hero";
    if(/\bToken\b/i.test(ty))                return "token";
    /* v9.01 (J200): a record with NO printed type is a reminder card for a condition (CR 9.3.1, "Marked"): no list can hold it, and the
       engine keeps the condition itself (`sides.marked`). Pinned by NAME below, so a deck card that lost its types cannot hide here. */
    if(!ty.trim())                           return "condition";
    return "deck";
  };
  const none = {deck:[], hero:[], token:[], condition:[]};
  let seen = 0;
  for(const c of pool()){
    seen++;
    if(PR.fxParse(c).tier !== "none") continue;
    const k = kind(c);
    if(!none[k].includes(c.name)) none[k].push(c.name);
  }
  assert.ok(seen > 700,
    "only " + seen + " records were walked — an empty deck set off a census that " +
    "stopped censusing is the one way this drill passes by finding nothing");
  assert.deepEqual(none.deck.sort(), want.slice().sort(),
    "a DECK card reads NOTHING again. This set was emptied at v4.44 and a card " +
    "arriving in it is a regression — check whether a reader stopped matching");
  assert.deepEqual(none.condition, ["Marked"], "a record with no printed type, and not the Marked card");
  /* 9 -> 5 AT v4.09, AND FOUR OF THE FOUR THAT LEFT ARE AGENTS OF CHAOS.
     Five printed `Attack Reaction - Discard an Assassin card: …`, a cost
     `parseHeroPower` declined by design — so the transformation swapped
     Arakni's whole ability half for one nothing could read (v3.77's
     no-op blind spot wearing a hero's face). A discard from hand is the
     fifth NAMED cost now, and four of them read. The fifth, Orb-Weaver,
     still refuses on its PAYLOAD (a token equip), which is v2.29 working
     rather than a gap in that build. */
  /* 5 -> 4 AT v4.54, AND THE ONE THAT LEFT IS ENIGMA. Her clause 2 —
     "Once per Turn Instant - {c}{c}{c}: Create a Spectral Shield token
     WITH a +1{p} counter" — was the LAST unread hero clause in the pool,
     and the blocker was the PAYLOAD: the token matcher's tail had no
     ` with`, so the clause matched nothing, `parseHeroPower` refused the
     line and `build.js` built her no powCard at all (v3.47, seventh
     outing). The {c} cost read ZERO beside it, so reading the payload
     alone would have shipped a free Spectral Shield every turn. */
  /* 4 -> 6 AT v4.84, AND BOTH ARE A CORRECTION RATHER THAN A LOSS. Iyslander's
     and Viserai's passives open "Whenever …", which the if/when handler did
     not know, so a LOOSE token/runechant rule claimed each whole sentence and
     dropped its trigger. The handler reads `whenever` now, the trigger is
     one `classifyClause` has no condition for, and the clause refuses —
     while `build.js` reads both passives through its own readers, as it
     always did. The heroes' play is untouched; their record stopped
     reporting a reading nothing used. */
  /* 6 -> 8 AT v6.46: Viserai, Between Worlds and Viserai, Usurper (his two faces) joined the pool.
     Like the other heroes here, their lines are read by the build (`build.heroAbilities`, both
     faces; test/traverse.test.js), not by `fxParse`. */
  assert.equal(none.hero.length, 8,
    "the set of HEROES reading nothing moved. Exactly ONE is now an Agent of " +
    "Chaos — Trap-Door, refusing on its PAYLOAD (a deck search) rather than on " +
    "the cost; the rest are Arakni's own base form and heroes whose whole " +
    "printed line is read elsewhere, by `parseHeroPower` off the build");
  /* 7 -> 6 AT v5.53: FEALTY left, built with its only creator (Display
     Loyalty's rider, QUEUE S15) — leaving because it was built.
     6 -> 5 AT v6.41: the GATE TO I'ARATHAEL left, built with its grant
     (test/gate.test.js); its creator is the staged Pull from Beyond. */
  assert.equal(none.token.length, 5,
    "the set of TOKENS reading nothing moved. It was EIGHT at v4.02 and the " +
    "eighth was INERTIA — a token that WORKED while reading nothing, because " +
    "`effects.isInertia` matched it by NAME (v3.22's Runechant shape exactly, " +
    "and the golden rule broken). v4.03 taught the parser its printed wipe and " +
    "the by-name match is gone. The remaining seven are the honest kind: their " +
    "text has no reader and they do nothing. A tier that says `none` on a card " +
    "that WORKS is a LEAD (v3.93) — check the next one that leaves this set is " +
    "leaving because it was built, not because something started matching a name");
});

/* ============================================================
   C. RECORDS THIS SWEEP FOUND STALE — probes point the other way
   ============================================================ */

/* A runechant created BY playing an attack must NOT pop for that swing:
   the token's own trigger is "when you PLAY an attack action card", and
   one that did not exist at that instant never triggered. */
/* CLOSED AT v4.05. The probe asserts the thing IS BUILT — a card put
   face-up into the arsenal BY HEAVE fires its face-up trigger — so a
   regression is red. STILL LATENT in the pool (Thunder Quake is Guardian,
   no arrow deck holds it), which is exactly why nothing else would ever
   notice the wiring coming back out. */
probe("heave-faceup-trigger", () => {
  H.db();
  const both = {
    uid:"apx-hv", name:"Approx Heave Arrow", pitch:1, cost:0, power:3,
    tt:"Ranger Attack Action - Arrow", ty:["Ranger","Attack","Action"],
    kw:[], gkw:[],
    tx:"Heave 3\nWhen this is put face-up into your arsenal, it gets +2{p} this turn."
  };
  const g = H.state({hand:[both], res:3, ap:0}, {}, {turn:3, actor:0});
  const offer = E.heaveOffer(g, 0);
  assert.ok(offer, "fixture: the synthetic card is not heaveable");
  const h = E.heave(g, 0, offer.uid);

  /* THE READER MUST BE REACHABLE FROM OUTSIDE `makeEffects` — that is
     the whole of what v4.05 changed, and it is what a regression would
     undo first. */
  const fxq = J.withEffects({...h.game, actor:0}, fx => fx);
  assert.equal(typeof (fxq && fxq.faceUpArsenal), "function",
    "`faceUpArsenal` is no longer exposed, so no arsenal step can fire the trigger");

  const after = J.withEffects({...h.game, actor:0},
    (fx, s) => fx.faceUpArsenal(s, [], "Heave", "hand", true));
  assert.equal(after.sides[0].arsenal._arsPow, 2,
    "heave's face-up put fires no trigger again — v3.71's third site, reopened");
});

probe("runechant-same-swing", () => {
  /* SABOTAGE FOUND THIS PROBE, NOT THE ENGINE. The first draft grepped
     effects.js for `runeAtPlay` — and renaming the DECLARATION left the
     name standing in three comments, so the scan passed against an engine
     with the capture removed. A textual scan cannot tell a test from a
     NEUTERED one; drive it.

     VISERAI'S RITE IS THE ONE CARD THAT SEPARATES THE TWO READINGS. It
     mints INSIDE `execute`, before the pop site, so the new token is on
     the board when the pop runs and survives only because the firing set
     was captured by uid before the card acted. */
  H.db();
  const rune = byName("Runechant")[0];
  assert.ok(rune, "Runechant left the pool");
  const g = H.state({hand:[], res:9, ap:1,
                     board:[{uid:"r1", kind:"aura", card:rune}],
                     hist:{atk:0, non:1, arc:0, aura:0, made:0, booed:0, blue:0,
                           red:0, trans:0, blueGY:0, atkNames:[]}},
                    {hp:20}, {turn:3});
  g.builds = [{viseraiPassive:true, runeCard:rune}, {}];
  const c = {uid:90, name:"Approx Rite Swing", power:3, cost:0, pitch:1,
             tt:"Runeblade Attack Action", ty:["Runeblade","Action","Attack"],
             tx:"", kw:[], gkw:[]};
  const n = H.execute(g, c, "hand", 0, {});
  assert.equal(n.sides[1].hp, 19, "the token that WAS on the board did not pop for its printed 1");
  const left = (n.sides[0].board || []).map(b => b.card.name);
  assert.deepEqual(left, ["Runechant"],
    "the runechant the rite just conjured did not survive — the firing set is being " +
    "read AFTER the card acts, and the record must reopen");
  assert.ok(!(n.sides[0].board || []).some(b => b.uid === "r1"),
    "specifically: the survivor must be the NEW token, not the one that fired");
});

/* An ally attack is charged: its ability's own cost, and the action
   point. `allySwing` — which took the printed power off the hero's life
   for free — is gone from the live trainer. */
probe("ally-swing-free", () => {
  const live = HTML.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\ballySwing\s*\(/.test(live),
    "index.html calls allySwing again — the free ally swing is back");
  assert.equal(typeof PR.allyAttack, "function", "parser.allyAttack is gone");
  /* and the route exists on the shared path */
  const src = fs.readFileSync(path.join(X.ROOT, "engine", "effects.js"), "utf8");
  assert.ok(/from\s*===\s*"ally"|"ally"/.test(src), "the ally attack route is gone from effects.js");
});

/* "If you do, …" is READ. `thisWayMet` is its evaluator and answers a
   `way:` condition after the ops have run. */
probe("if-you-do-unread", () => {
  assert.equal(typeof E.thisWayMet, "function", "thisWayMet is gone");
  /* both spellings reach a reader */
  let both = 0;
  for(const c of pool()){
    const fx = PR.fxParse(c);
    if((fx.conds || []).some(cd => /^way:/.test(String(cd.cond)))) both++;
  }
  assert.ok(both > 0, "no pool card routes an if-you-do rider through a way: condition " +
                      "— the reader has been lost and the record must reopen");
});

/* A "when this leaves the arena" payload fires on the DEPARTURE, not on
   the play. `sweepArena` is the schedule and both boards call it. */
probe("arena-payload-on-play", () => {
  assert.equal(typeof E.sweepArena, "function", "sweepArena is gone");
  assert.equal(typeof E.tickSuspense, "function", "tickSuspense is gone");
  const might = byName("Might")[0];
  assert.ok(might, "the Might token left the pool");
  const fx = PR.fxParse(might);
  const kinds = (fx.ops || []).map(o => o[0]);
  assert.ok(kinds.indexOf("selfDestruct") >= 0,
    "Might no longer carries its own destroy — the schedule was swallowed again");
  assert.ok(kinds.indexOf("selfDestruct") < kinds.indexOf("buffNext"),
    "the payload no longer rides AFTER the destroy in printed order");
});

/* Inertia is a hand wipe at the beginning of its controller's end phase,
   and the parser's `noop` reason names the reader that runs it. */
probe("inertia-noop", () => {
  assert.equal(typeof E.resolveInertia, "function", "resolveInertia is gone");
  const cl = PR.classifyClause("inertia");
  assert.ok(cl, "the inertia clause is no longer read at all");
  assert.ok(/resolveInertia/.test(JSON.stringify(cl)),
    "the inertia noop no longer names its reader — v3.16: a noop must describe the " +
    "clause in front of it");
  /* driven: a hand is wiped */
  const g = H.state({hand:[{uid:1,name:"A",tt:"Generic Action",ty:["Generic","Action"],tx:"",kw:[]},
                           {uid:2,name:"B",tt:"Generic Action",ty:["Generic","Action"],tx:"",kw:[]}],
                     deck:[],
                     /* the ENTRY, not the card — `isInertia` reads `b.card.name` */
                     board:[{uid:9, kind:"aura", card:one("Inertia")}]}, {});
  const out = E.resolveInertia(g, 0);
  assert.ok(out && out.game, "resolveInertia no longer returns a game");
  assert.equal(out.game.sides[0].hand.length, 0, "Inertia no longer wipes the hand");
});

/* The soul is a driven zone: it is charged, it is read, and an EMPTY one
   refuses a soul-cost ability rather than granting it free. */
probe("soul-unexercised", () => {
  const g = H.state({soul:[], hand:[]}, {});
  const charged = H.runOps(g, [["soulTop", 1]], "probe");
  assert.ok(charged, "the soul op route is gone");
  assert.equal(typeof PR.abSoulCost, "function",
    "parser.abSoulCost is gone — nothing reads a soul cost");
  /* both boards refuse an empty soul before the ability resolves */
  const jsrc = fs.readFileSync(path.join(X.ROOT, "engine", "judge.js"), "utf8");
  assert.ok(/abSoulCost|abCostWhy/.test(jsrc), "judge no longer refuses an empty soul");
});

/* Seat 1 has a real action phase at the TABLE: it is issued an action
   point at the beginning of its own action phase (CR 4.3.2). */
probe("dummy-no-action-phase", () => {
  /* `makeGame` is sides.js's, not priority.js's — the first draft asked the
     wrong module and threw, which is a fixture failing rather than a record
     being wrong. */
  let h = S.makeGame({sides:[S.makeSide({id:0}), S.makeSide({id:1})]});
  h = P.endTurn(h);
  assert.equal(h.turnPlayer, 1, "the seat handoff no longer reaches seat 1");
  h = P.toPhase(h, "action");
  assert.equal(h.priority, 1, "seat 1 does not hold priority in its own action phase");
  assert.equal(P.canAct(h, 1), true, "seat 1 may not act in its own action phase");
});

/* ============================================================
   D. OPEN DESIGN QUESTIONS
   ============================================================ */

/* A board aura's printed Ward does NOT feed the prevention pool. */
probe("aura-ward-prevention-pool", () => {
  /* CLOSED AT v4.34, AND THE PROBE HAD TO BE REWRITTEN TO SEE IT. The old
     one built a side, put the aura on its board and asserted `sd.ward === 0`
     — a field `makeSide` had just defaulted to 0, with nothing driven in
     between — so it passed identically before and after the answer, and the
     record outlived its own version. A hand-written state answering its own
     question (v2.80), which is one of the four shapes v4.02 caught when this
     ledger was built. This one RESOLVES the card and then hits the hero. */
  const spec = one("Waxing Specter");                         /* Ward 3 */
  const g = H.state({hand: [{...spec, uid: 61}], res: 9, ap: 1}, {}, {turn: 5});
  const played = H.execute(g, {...spec, uid: 61}, "hand", 0, {});
  assert.equal(played.sides[0].ward || 0, 0,
    "playing a ward aura banks a prevention POOL again — the permanent carries it");
  assert.equal((played.sides[0].board || []).length, 1, "fixture: the aura must reach the arena");

  const hit = H.J.withEffects(played, (fx, s2) => {
    const r = fx.preventDamage(s2, 0, 1, "probe");
    return Object.assign({}, r.game, {_p: r.prevented});
  });
  assert.equal(hit._p, 1, "…and it is what prevents");
  assert.deepEqual(hit.sides[0].board, [],
    "…by destroying itself, which is what SEN037's reminder text prints");
});

/* A face-down (Cloaked) piece keeps its printed values: nothing changes
   them, which is the deliberate narrowness. */
/* CLOSED AT v4.94 (ruling 2026-10-04), AND THE PROBE IS TURNED ROUND: it
   used to assert the question was undecided; it asserts the ANSWER now, so
   it goes red if a face-down piece's Ward comes back on. */
probe("cloaked-face-down-values", () => {
  const eng = pool().find(c => /cloaked/i.test((c.kw || []).join(" ")) ||
                               /\bcloaked\b/i.test(c.tx || ""));
  assert.ok(eng, "no cloaked card in the pool");
  const down = {...eng, uid:31, _faceDown:true, curDef:null};
  const up   = {...eng, uid:32, curDef:null};
  assert.ok(PR.wardValue(up) > 0, "premise: the Cloaked record prints a Ward");
  assert.deepEqual(PR.wardBearers({gear: [down], board: []}), [],
    "a face-down piece's Ward is live again — the ruling says it waits for the flip");
  assert.equal(PR.wardBearers({gear: [up], board: []}).length, 1,
    "control: face-up, the Ward is live");
});

/* Scorpio's swing is refused on BOTH boards, because its gate is unread.
   DRIVEN at the table; the trainer's half is the same `activateIfOk` its
   `tryPlay` asks of every activation. Goes RED the day the gate is read
   (the user's ruling) — or the day either board stops asking. */
probe("scorpio-lightning-attack", () => {
  /* CLOSED AT v4.94 by the user's ruling of 2026-10-04, and the probe is
     turned round: it asserts the gate READS and is answered off the whole
     chain, and goes red if either regresses. */
  H.db();
  const sc = {...H.card("Scorpio, Comet Tail"), uid: 901};
  const gate = PR.fxParse(sc).activateIf;
  assert.equal(gate.kind, "ctrlAtkOf", "Scorpio's gate stopped reading");
  assert.equal(gate.cls, "lightning");
  const base = {sides: [{}, {}], actor: 0, turnPlayer: 0, pend: null};
  assert.equal(E.activateIfOk({...base, chain: []}, gate, sc), false, "an empty chain satisfies it");
  assert.equal(E.activateIfOk({...base, chain: [{kind: "atk", ty: ["Lightning", "Action", "Attack"], by: 0},
                                                {kind: "atk", ty: ["Generic"], by: 0}]}, gate, sc), true,
    "a RESOLVED Lightning link at link 1 no longer satisfies it from link 3");
});

/* BUILT AT v5.57, AND THE PROBE IS TURNED ROUND. It was `open` and asserted
   that `ArmorGrid` did NOT read `_faceDown`, which is what made closing it a
   deliberate edit here rather than a stale sentence (v4.02). `closed` now: it
   asserts the shared component DRAWS a face-down piece as a back and goes red
   if that regresses.

   A CLAIM ABOUT A REACT COMPONENT IN A BABEL BLOCK, which no drill can mount
   (no build step, no DOM here), so it is pinned as source — precisely enough
   that neutering any half breaks it. The rendered result is driven against the
   real page at 393x852 by `tools/page.js` (that is where the geometry, the
   opponent's nameless back and the flip live; it is not part of `npm test`).
   THE FILE-WIDE SCAN WAS THE WRONG SHAPE (index.html reads `_faceDown` once in
   the flip-cost legality, a rules read): ask the component itself. */
probe("cloaked-display", () => {
  const i = HTML.indexOf("function ArmorGrid");
  assert.ok(i > 0, "ArmorGrid is gone — the shared cell moved and this pin is stale");
  const body = HTML.slice(i, HTML.indexOf("\n}", i));
  /* 1. THE DECISION LIVES IN THE SHARED COMPONENT, for armour and misc alike. */
  assert.ok(/cell\(x, z, x\._faceDown \? <CloakedBack card=\{x\} own=\{!!own\}\/> : null\)/.test(body),
    "ArmorGrid no longer hands a _faceDown piece's cell a CloakedBack — a Cloaked " +
    "piece shows its face again");
  assert.equal(body.split("draw(").length - 1, 2,
    "both the four slots and the misc piece must go through the one `draw`");
  assert.ok(!/cell\(x(,|\s*,)\s*(z|"misc")\)/.test(body), "a cell is called without the back");

  /* 2. THE BACK IS THE DECK'S BACK, AND IT IS ASYMMETRIC: the name is gated on
     the owner everywhere it could appear (the tag, the title and the caption). */
  const j = HTML.indexOf("function CloakedBack");
  assert.ok(j > 0 && j < i, "CloakedBack is gone");
  const back = HTML.slice(j, HTML.indexOf("\n}", j));
  assert.ok(/className="deckback gback clip-sm"/.test(back), "the back is not the deck back");
  assert.ok(/<span className="gbtag">Cloaked<\/span>/.test(back), "the back no longer says what it is");
  const ungated = back
    .replace(/own \? card\.name\+" — face down \(Cloaked\)"/, "")
    .replace(/\{own && <span className="gbname">\{card\.name\}<\/span>\}/, "");
  assert.ok(!/card\./.test(ungated),
    "the opponent's back reads the card — a name (or anything of the card) leaks past `own`");

  /* 3. EVERY SEAT OF EVERY ArmorGrid SAYS WHOSE ARMOUR IT IS (left off, the
     name stays hidden — but a call that forgets is a back that cannot be read
     by its owner), and every cell that receives a back puts it on the tile. */
  const calls = HTML.match(/<ArmorGrid [^\n]*/g) || [];
  assert.equal(calls.length, 4, "the armour grid is drawn in four places (two boards, two seats)");
  assert.ok(calls.every(c => /\bown(=\{(true|false)\})?\s/.test(c)), "an ArmorGrid call does not say whose armour it is");
  assert.equal(calls.filter(c => /own=\{false\}/.test(c)).length, 2, "the opponent's seat is `own={false}` on both boards");
  const tiles = HTML.match(/\{back \|\| <CardFrame/g) || [];
  assert.ok(tiles.length >= 4, "the trainer's two cells and the table's two tiles must draw `back` in place of the face");
  assert.equal((HTML.match(/if\(!back\) setZoom\(/g) || []).length, 2,
    "the opponent's tile must not open the card when it is a back (trainer and table)");

  /* 4. THE PREMISE: the pool's only Cloaked record is armour (Enigma's Uphold
     Tradition, Arms), so no Cloaked weapon sits outside ArmorGrid. The day one
     does, the hero row needs the same back. */
  const pool = require("../data/pool.js");
  const cloaked = pool.filter(r => (r.card_keywords || []).some(k => /^cloaked$/i.test(k)));
  assert.deepEqual(cloaked.map(r => r.name), ["Uphold Tradition"],
    "a second Cloaked record is in the pool — is it a weapon? the hero row draws it face-up");
  assert.ok(!(cloaked[0].types || []).includes("Weapon"), "the Cloaked piece is a weapon");
});

/* Both peers hold the full state, the opponent's hand included. */
probe("peers-hold-full-state", () => {
  const hand = [{uid:1, name:"Secret", pitch:1, tt:"Generic Action",
                 ty:["Generic","Action"], tx:"", kw:[]}];
  const g = H.state({hand:[]}, {hand});
  /* A NAME IN THE PAYLOAD PROVES NOTHING: cards are INTERNED, so the
     dictionary carries every definition whatever zone references it.
     Sabotaging the hand out of the wire's field list came back SILENT
     against a `/Secret/` scan of the encoded JSON. Round-trip it and ask
     the ZONE. */
  const back = W.decode(W.encode(g));
  const oppHand = (back.sides[1].hand || []).map(c => c.name);
  assert.deepEqual(oppHand, ["Secret"],
    "the wire no longer carries the opponent's hand — hidden information has been " +
    "built and the Phase B record must move");
});

/* A DEAD POSITION ENDS AS A DRAW AT THE TABLE AND IN THE TRAINER (v5.62, v5.72).
   RULING (user, 2026-10-31). THE PROBE IS TURNED ROUND at v5.72 (v4.02's two
   directions): it used to assert the DEVIATION - no tracker in the trainer's
   source, a game-over built only from `{win:` shapes - and went red the day the
   draw was built, which is what a `stated` record is for. It asserts the BUILT
   thing now. BOTH HALVES ARE DRIVEN: the table's body ends a position with both
   decks spent and a stillness a window old, and, since R8 (2026-11-02), a card left
   in a deck does not keep it open; the trainer's real `setG` source (test/helpers/trainerfunnel.js - `Battle`
   is a closure no drill can call) runs the same states through the same body and
   ends the same position, with the same words. The page is driven by tools/page.js. */
probe("trainer-no-stalemate-draw", () => {
  const g = H.state({deck:[], hand:[], hp:12}, {deck:[], hand:[], hp:12}, {turn: 30});
  const still = {sig: J.stillSig(g), since: g.turn - J.STALEMATE_TURNS};
  const end = J.stalemateCheck({...g, still});
  assert.ok(end.over && end.over.winner === null, "the table no longer draws a dead position");
  const stocked = H.state({deck:[], hand:[], hp:12}, {deck:[{uid:"z", name:"Z", pitch:1, tt:"Generic Action", ty:["Generic","Action"], tx:"", kw:[]}], hand:[], hp:12}, {turn: 30});
  /* RULING (user, 2026-11-02): a card left in a deck is NOT a way out - nothing changing for a window draws */
  assert.ok(J.stalemateCheck({...stocked, still: {sig: J.stillSig(stocked), since: stocked.turn - 99}}).over,
    "a dead position with a card left in a deck is a draw too (R8)");
  assert.ok(!J.stalemateCheck({...stocked, still: {sig: "a position the deck has since left", since: stocked.turn - 99}}).over,
    "control: a position that moved (a deck drawn from) is not dead");
  /* THE TRAINER, driven: the same two states through its own funnel */
  const T = require("./helpers/trainerfunnel.js");
  const trainer = T.trainerFunnel({...g, mode: "act", over: null, log: [], feed: [], still});
  trainer.setG(s => s);
  assert.deepEqual(trainer.g.over, {winner: null, how: "stalemate"},
    "the trainer no longer draws a dead position through its funnel - the record must move");
  const open = T.trainerFunnel({...stocked, mode: "act", over: null, log: [], feed: [], still: {sig: J.stillSig(stocked), since: stocked.turn - 99}});
  open.setG(s => s);
  assert.deepEqual(open.g.over, {winner: null, how: "stalemate"}, "a card left in a deck does not keep the trainer open either (R8)");
  /* ONE BODY: the trainer's source asks the engine and keeps no tracker of its own */
  const html = T.HTML.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(/DawnJudge\.stalemateCheck\(/.test(html), "the trainer calls the table's check");
  assert.ok(!/\bstillSig\b|\bloopSig\b|\bdecksSpent\b|\bSTALEMATE_TURNS\b/.test(html),
    "the trainer re-declares the rule: it has one copy, in judge.js");
  assert.ok(/<DrawPanel\b/.test(html), "and the trainer's result screen shows a draw");
});

/* NO SUDDEN DEATH (v5.62). Driven for the draw, scanned for the absence. */
probe("no-sudden-death", () => {
  const g = H.state({deck:[], hand:[], hp:12}, {deck:[], hand:[], hp:12}, {turn: 30});
  const end = J.stalemateCheck({...g, still: {sig: J.stillSig(g), since: g.turn - J.STALEMATE_TURNS}});
  assert.deepEqual(end.over, {winner: null, how: "stalemate"}, "a dead position is a plain draw");
  assert.equal(end.sides[0].hp, 12, "and nothing was done to anyone to decide it");
  assert.equal(end.sides[1].hp, 12);
  for(const f of ["judge.js", "effects.js", "priority.js", "sides.js"]){
    const src = require("fs").readFileSync(require("path").join(__dirname, "..", "engine", f), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
    assert.ok(!/sudden[ _-]?death/i.test(src), f + " now speaks of sudden death — build it from the ruling and move the record");
  }
});

/* STATED AT v7.41 (J35): a played "any target" arcane card offers only the opposing side's hero and allies. */
probe("arcane-any-target-opposing-only", () => {
  if(!H.hasDb()) return;
  H.db();
  const fr = Object.assign({}, H.card("Frosting", 1), {uid: "fr1"});
  const mine = Object.assign({}, H.card("Swabbie", 2), {uid: "own1"});
  const g = H.state({hand: [fr], res: 9, ap: 1, board: [{card: mine, kind: "ally", uid: "own1", spent: false, life: 3}]}, {hp: 20},
    {turn: 3, actor: 0, turnPlayer: 0});
  g.builds = [{}, {}];
  Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: [false, false]});
  assert.match(String(J.legal(g, {t: "play", uid: "fr1", from: "hand", target: "own1"}, 0)), /no such target/,
    "your own ally is not offered — build it and move the record");
});

/* OPEN AT v6.42, CLOSED AT v6.66. DRIVEN: with a Runechant token AND a
   Runechant of Lust in the arena, the Robe's cost asks which (`boardCostOffer`,
   one uid per different card) and the reader takes the one named; with Lust
   alone, Lust pays unasked (CR 1.8.8). */
probe("destroy-a-runechant-cost-unasked", () => {
  H.db();
  const C2 = require("../engine/cards.js");
  const ST = C2.buildMaps(require("../data/staged.js").filter(c => c && c.name).map(C2.mapDbCard));
  const lust = {...C2.resolveEntry(ST, {name: "Runechant of Lust", p: 0, code: null, q: 1}), uid: "ls"};
  const tokc = {...H.tok("Runechant"), uid: "tk"};
  const both = {board: [{uid: "ls", card: lust}, {uid: "tk", card: tokc}]};
  assert.deepEqual(PR.boardCostOffer({_destroyBoard: "Runechant"}, both), {uids: ["tk", "ls"], name: "Runechant"},
    "the Robe no longer asks which Runechant pays — reopen this record");
  assert.equal(PR.boardEntryNamed(both, "Runechant", "ls").uid, "ls", "the named Runechant is not the one taken");
  assert.equal(PR.boardEntryNamed(both, "Runechant", "tk").uid, "tk");
  assert.equal(PR.boardCostOffer({_destroyBoard: "Runechant"}, {board: [{uid: "ls", card: lust}]}), null, "one candidate asked a question");
  assert.equal(PR.boardEntryNamed({board: [{uid: "ls", card: lust}]}, "Runechant").uid, "ls",
    "a special Runechant cannot pay a cost that destroys a Runechant");
});

/* CLOSED AT v6.45 (RULING, user, 2026-11-16: "0 defense can be declared as a
   blocker (blank cannot)"). DRIVEN: Olde Leather Boots (staged, printed 0{d})
   is declared against the second attack of a turn and stops 2; against the
   first it is declared and stops nothing. */
probe("zero-defence-gear-refused", () => {
  H.db();
  const C2 = require("../engine/cards.js");
  const ST = C2.buildMaps(require("../data/staged.js").filter(c => c && c.name).map(C2.mapDbCard));
  const run = attacked => {
    const boots = {...C2.resolveEntry(ST, {name: "Olde Leather Boots", p: 0, code: null, q: 1}), uid: "ob", gi: 0};
    const atk = {...H.card("Brutal Assault", 3), uid: "a1"};
    let g = {...H.state({res: 9, ap: 1, hand: [atk]},
                        {hp: 20, hand: [], gear: [boots], hist: Object.assign(S.freshHist(), {attacked})},
                        {actor: 0, turnPlayer: 0, turn: 3}),
             phase: "action", step: "layer", priority: 0, passed: []};
    g = J.reduce(g, {t: "play", uid: "a1", from: "hand"}, 0).state;
    for(let i = 0; i < 10 && g.step !== "defend"; i++) g = J.reduce(g, {t: "pass"}, g.priority).state;
    assert.equal(g.step, "defend");
    const out = J.reduce(g, {t: "defend", uid: "ob"}, 1);
    assert.equal(out.error, null, "a 0{d} piece is refused again (CR 7.3.2b) — reopen this record");
    g = out.state;
    for(let i = 0; i < 40 && g.pend; i++){ const m = H.move(g); if(m === g) break; g = m; }
    return {lost: 20 - g.sides[1].hp, power: atk.power};
  };
  const second = run(1), first = run(0);
  assert.equal(second.lost, second.power - 2, "the Boots did not stop 2 on the second attack of the turn");
  assert.equal(first.lost, first.power, "the Boots stopped damage on the first attack");
});

/* STATED AT v6.44. DRIVEN: Viserai, Between Worlds at 17 life creates his third
   Runechant of the turn, turns over to the Usurper (printed life "*"), and is
   still at 17. */
/* STATED AT v6.47. DRIVEN: the instant an attack is played at a Spectra aura, the aura is
   already destroyed and no trigger layer waits on the stack (CR 8.3.14b puts one there). */
probe("spectra-trigger-at-once", () => {
  const C2 = require("../engine/cards.js");
  const ST = C2.buildMaps(require("../data/staged.js").filter(c => c && c.name).map(C2.mapDbCard));
  const mir = {...C2.resolveEntry(ST, {name: "Passing Mirage", p: 3, code: null, q: 1}), uid: "pm"};
  const atk = {...H.card("Spellblade Assault", 1), uid: "sa"};
  let g = {...H.state({res: 9, ap: 1, hand: [atk]}, {hp: 20, hand: [], board: [{card: mir, kind: "aura", spent: false, uid: "pm"}]},
           {actor: 0, turnPlayer: 0, turn: 3}), phase: "action", step: "layer", priority: 0, passed: []};
  assert.equal(J.legal(g, {t: "play", uid: "sa", target: "pm"}, 0), null, "fixture: the attack on the aura was refused");
  const out = J.reduce(g, {t: "play", uid: "sa", target: "pm"}, 0).state;
  assert.equal((out.sides[1].board || []).some(b => b.uid === "pm"), false,
    "the Spectra aura outlived its own trigger's declaration — a layer exists now; close this record");
  assert.equal((out.stack || []).filter(l => l && l.k !== "play").length, 0, "a trigger layer sits on the stack — close this record");
});

probe("traverse-life-carries", () => {
  const C2 = require("../engine/cards.js"), B2 = require("../engine/build.js"), X = require("./helpers/extract");
  const ST = require("../data/staged.js").filter(c => c && c.name).map(C2.mapDbCard);
  const pool = H.db();
  J.setDb(C2.buildMaps(X.readPool().filter(c => c && c.name).map(C2.mapDbCard).concat(ST)));
  try {
    const front = ST.find(c => c.n === "Viserai, Between Worlds"), back = ST.find(c => c.n === "Viserai, Usurper");
    assert.equal(front.hp, 20);
    assert.equal(back.hp, null, "the back face prints a life now — recalculate with it (CR 2.5.3c) and close this record");
    let g = H.state({hp: 17, deck: []}, {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3,
      builds: [B2.heroAbilities(front, front.n), {}]});
    g = H.runOps(g, [["rune", 3]], "probe");
    assert.equal(g.builds[0].heroRec.n, "Viserai, Usurper", "fixture: no traverse happened");
    assert.equal(g.sides[0].hp, 17, "life moved on a traverse — say which reading this is");
  } finally { J.setDb(pool); }
});

/* OPENED AT v6.43, CLOSED AT v6.60. DRIVEN: Second Strike after an attack that
   dealt no damage gets NO +1{p} and go again; after one that landed, it does. */
probe("dealt-damage-reads-attacks", () => {
  H.db();
  const run = (extra, uid) => {
    const ss = {...H.card("Second Strike", 1), uid};
    let g = {...H.state({res: 9, ap: 1, hand: [ss], hist: Object.assign(S.freshHist(), extra)}, {hp: 20, hand: []},
             {actor: 0, turnPlayer: 0, turn: 3}), phase: "action", step: "layer", priority: 0, passed: []};
    g = J.reduce(g, {t: "play", uid, from: "hand"}, 0).state;
    for(let i = 0; i < 12 && !g.pend; i++) g = H.move(g);
    assert.ok(g.pend, "no chain link");
    return g;
  };
  const blocked = run({atk: 1}, "ssA"), landed = run({atk: 1, heroDmg: 1, dmg: 1}, "ssB");
  assert.equal(blocked.pend.ga, false, "an attack that dealt nothing counts as damage dealt again — reopen this record");
  assert.equal(landed.pend.ga, true, "fixture: damage that landed no longer counts");
});
