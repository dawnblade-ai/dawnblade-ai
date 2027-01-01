/* ============================================================
   A SPEC ONLY CARRIES FIELDS `prompts.js` READS (v4.42)

   CLAUDE.md states this rule in SIX places and nothing enforced it:

     "A prompt spec only carries fields `buildPrompt` knows about.
      `arsStamp` had to be added there explicitly; until it was, the
      Bracers' +1 was silently dropped."                        — v2.34

   It has cost a real defect five more times since — `taps` (v3.33), `by`
   (v3.28), `faceUp` (v3.69), `lateGa` (v3.93), `spendCtr` (v4.24) — and
   v3.53 found the same rule broken at the CONSUMER end, where `moveFoe`
   carried `{from, to}` for four versions while `applyAnswer` moved hand
   to deck-top whatever it was told. **The sheet opened, the right card
   was offered, the feed said it moved, and nothing moved.**

   SO THE CENSUS IS DRIVEN, NOT GREPPED. Every field that reaches
   `prompts.js` in real games is collected and held to being NAMED there.
   A source scan over the queue sites would report the fields somebody
   WROTE; this reports the fields that arrive.

   IT CAME BACK CLEAN over 32 legs of real Flesh and Blood — 35 fields,
   all named — and a clean result is worth having PROVED (v3.97, v4.00).
   (That was the v4.42 reading. The count is a PIN rather than a constant:
   `drive` names it and the first drill asserts it, so re-derive it from
   there rather than from this sentence — v4.17.)

   THE SET IS SAMPLE-DEPENDENT, AND THAT IS HANDLED RATHER THAN IGNORED.
   Sixteen legs reach 32 fields and thirty-two reach 35, so a pin taken
   off "some games" is a pin on a sample (v4.40, one census over). The
   tournament is a PURE FUNCTION of the card database and its seeds
   (v4.39) — nothing in `leg` draws from a random stream — so this drives
   an exact, named set of legs and the 35 is reproducible. Verified twice.

   AND THE FIRST RUN REPORTED ZERO FIELDS. `T.leg` was handed `{key: name}`
   rather than the tool's own entrants, and it answers `threw: true`
   instead of raising — so the census found nothing and looked exactly
   like a feature that does not exist (v3.81). The leg count and the
   throw count are both asserted now.

   AND THE SCANS READ THE DOCUMENTATION (v4.44). Every naming scan here
   ran over the RAW source, comments included — which is v4.27's own
   defect (`failstates.js` counting a keyword named in a comment) inside
   a drill. It cost this file's sharpest claim: `ANSWER_READS` held
   `optional` on the strength of two comments using the ordinary English
   word, and `applyPrompt` reads no such field. **A member that is in the
   set for a comment's sake can never LEAVE it**, so the one thing this
   drill exists to catch — v3.53's consumer that stopped obeying its spec
   — was unwatchable for that field.

   MEASURED BOTH WAYS (v3.33) BEFORE CHANGING IT: the file scan and
   `buildPrompt`'s are UNCHANGED — all 35 fields are named in CODE, with
   the body going 21,830 chars to 5,546 — so both clean results get
   strictly stronger. Only `applyPrompt`'s set moves, losing exactly the
   two comment-only members.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

/* PATCHED BEFORE `tournament.js` IS REQUIRED, because `effects.js`
   DESTRUCTURES `buildPrompt` at require time (`const {buildPrompt, …} =
   PR`). Patch it afterwards and that copy is the original — the census
   then reports only judge's own call site and silently misses the whole
   card-resolution path. */
const PM = require("../engine/prompts.js");
const reached = new Set();
const realBuild = PM.buildPrompt;
PM.buildPrompt = function(game, spec){
  if(spec && typeof spec === "object")
    for(const k of Object.keys(spec)) reached.add(k);
  return realBuild.apply(this, arguments);
};
const T = require("../tools/tournament.js");

const ROOT = path.join(__dirname, "..");
const RAW = fs.readFileSync(path.join(ROOT, "engine/prompts.js"), "utf8");
/* CODE ONLY. A census of what a function READS must not count what a
   comment MENTIONS (v4.27) — and `//` is stripped at line start only,
   because a `https://` in a citation is not a comment (v4.27 again). */
const stripComments = src => src
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "");
const PROMPTS = stripComments(RAW);

/* The ring is each entrant against the next and against the fourth along,
   with the seed naming the pairing, plus one leg named in `drive` for the
   row it keeps. Deterministic, ~1.5s. The COUNT is asserted by the first
   drill; do not restate it here (v4.17).

   WHAT 32 LEGS REACH IS A MEASUREMENT, AND ONE SPEC SITE IS OUTSIDE IT.
   The tags that arrive are pay 52 · pick 78 · soak 51 · opt 23 · modal 3,
   and CRANK's own `pay` spec (v4.24, Dash's Hyper Driver) is reached by
   NONE of them — a sabotage planted there came back SILENT, which is a
   fact about what the legs reach rather than a weak drill (v3.62, v4.34:
   when a sabotage is silent, ask which half of the guard your fixture
   reaches). So this census speaks for the sites these games drive, and a
   field added at an unreached site is invisible to it. Recorded rather
   than papered over; the honest widening is more legs, not a looser
   claim. */
let legs = 0, threw = 0;
/* THE FIELDS `applyPrompt` READS — derived once and pinned, because a
   field leaving this set is a consumer that stopped obeying its spec
   (v3.53). The rest are the sheet's alone: a title, a hint, a stamp that
   rides onto the card the answer moves. */
/* +banStamp (v6.41): `applyPrompt` asks only WHETHER a pick with no `to`
   carries one, to keep its "revealed from" line off a grant that reveals
   nothing (the Gate to i'Arathael). The stamp itself is still written by
   effects.applyAnswer. */
/* + awaken AT v6.47: Prism's "Awaken target figment" pick (`applyPrompt` awakens the chosen figment). */
const ANSWER_READS = ["amount", "awaken", "banStamp", "by", "cards", "cost", "defUid", "destroyUid", "discard", "elseOps",
                      "faceUp", "filter", "keepTop", "max", "min", "ops", "options",
                      "reveal", "side", "spendCtr", "src", "tag", "tapHero", "tapUid", "taps",
                      "to", "ward", "wayRider", "zone"];
/* +reveal (hand reveals, after H3): a WORD match in `applyPrompt` — its
   existing `tag === "reveal"` branch and "revealed from" line — not a read of
   the pick spec's `reveal` field. That field is read by effects.applyAnswer,
   which marks the picked card known in hand (`_kh`); buildPrompt carries it. */
/* +defUid v5.36: the `pay` branch hands it out (`out.defUid`) so the paid
   +{d} lands on the named defender (v4.53). It was always read; it joined
   because the ring now reaches Brothers in Arms' sheet. */
/* +faceUp v5.32: the pick's feed line asks whether an arsenal put is face
   down, because a face-down card is not named to the seat across (QUEUE v3 S2). */
/* -optional v4.44: it was here for two comments' sake and nothing reads it. */
/* +keepTop v4.91: `applyPrompt`'s opt branch reads it to put the cards back
   ON TOP rather than offering the bottom — a reorder is not an opt (v3.72).
   It joined because it now ARRIVES (see the pin below), not because the
   reader moved. */
/* +discard v4.81: `applyPrompt` reads it to leave the move's line to
   `effects.discardChosen`, which names the seat and the card. */
/* +spendCtr v4.48: THE REACH LIMIT v4.42 RECORDED IS DISCHARGED. That
   version's one silent sabotage named crank's own `pay` prompt as a spec
   site "32 legs never reach", and wrote down that the honest widening is
   MORE LEGS rather than a looser claim. The legs did widen — not by adding
   any, but because v4.48 corrected three attacks from a flat +1 to a
   printed multiplier, so the policy's own power arithmetic changed and the
   same 32 deterministic legs now play a different game. A sample-dependent
   census moving when the ENGINE moves is the property, not a fault. */

const drive = () => {
  if(legs) return;
  const E = T.ENTRANTS;
  /* AND THE 46th (v8.73, R11c): `ctrStamp` LEFT A THIRD TIME. Azalea's seat now loads with Death Dealer before the
     Bracers (SPXKEEPPIECE), so the ring's games moved off the counter sheet that reached it. Searched over every pairing
     and both chairs: Dash v Enigma (seed "ctr-3-8") with Enigma's chair first reaches it, and neither seat is Azalea's.
     ADDED, for v4.58's reason; every other field it brings is pinned.
     MOVED AT v9.90: what the rules call the cheapest card of a hand was a NaN until then, and other cards were given up once it was a number, so that
     game went another way. Asked of Enigma against everybody, both chairs: eight games reach it, Enigma v Dash under "ctr-8-3" among them. SWAPPED, one leg for one field. */
  { const r = T.leg(E[8], E[3], "ctr-8-3", 1); legs++; if(r && r.threw) threw++; }
  for(let i = 0; i < E.length; i++)
    for(const j of [(i + 1) % E.length, (i + 4) % E.length]){
      if(i === j) continue;
      const r = T.leg(E[i], E[j], "spec-" + i + "-" + j, 0);
      legs++; if(r && r.threw) threw++;
    }
  /* THE 33rd LEG IS NAMED, AND IT IS THE ANSWER TO A ROW THIS CENSUS LOST
     (v4.58). The colour-gate fix stopped Blaze Headlong gaining a free
     action point off its own play, so `sparring.act` plays a different game
     and the ring above stopped reaching a `ctrPut` sheet with two or more
     candidates — `ctrStamp` LEFT the set.

     The wrong answer is to drop it from the pin. A CENSUS THAT LOSES A ROW
     READS EXACTLY LIKE ONE WITH NOTHING TO REPORT (v3.81, v4.07), and
     v4.44's `optional` is the worked example from the other side: a member
     that cannot leave the set can never be watched leaving it, so v3.53's
     consumer-stopped-obeying was unwatchable for that field. v4.42 recorded
     this file's own answer when a field is unreached — *the honest widening
     is MORE LEGS, not a looser claim* — and v4.48 discharged its reach limit
     in the other direction, by the engine moving. This is the same rule with
     the sign flipped.

     MEASURED rather than guessed: every pairing outside the ring was driven
     and Enigma v Dash is the first that reaches it (Re-Charge! is Dash's).
     It brings NO other field with it, which is why the pinned set below is
     unchanged at 38 — a widening that moved the pin would be a fixture
     change wearing a fix's clothes.

     AND IT MOVED AGAIN AT v4.82, for the same kind of reason. Anchoring the
     plain draw stopped Art of Desire drawing a free card on every attack and
     gave Golden Tipple its Gold, so the games moved again and Enigma v Dash
     STOPPED reaching the sheet — measured, that leg then contributed no
     field the other 33 did not. It is REPLACED rather than kept, because a
     leg whose recorded job is done by nothing is a comment that is no
     longer true. Enigma v Boltyn is now the first pairing outside the ring
     that reaches it: Astral Etchings, Enigma's own, over three candidates.
     Still ONE leg for ONE field, so the count and the pinned set both
     stand.

     AND A THIRD TIME AT v5.04. A declared defender stopped being
     pitchable, so the seat policy pays from a smaller hand and Enigma v
     Boltyn stopped reaching the sheet. Measured over every pairing outside
     the ring: six reach it, every one Enigma's, and Azalea v Enigma is the
     first. Replaced, for the reason given above.

     AND A FOURTH TIME AT v5.24. Look Tuff's "unless you pay" became the
     player's call on the pay sheet, so the policy's games moved and Azalea
     v Enigma stopped reaching it. Measured over every pairing and both
     chairs: four reach it, every one Enigma's, and Enigma v Azalea under
     its own seed is the first. It is ADDED rather than swapped: Azalea v
     Enigma still carries `keepTop` (Spire Sniping's reorder), which left
     the set the moment that leg went. 35 -> 36 legs; the set stands. */
  /* AND A LEG FOR COLD SNAP'S FREEZE PICK (v7.76). Numbering a deck's uids after its private shuffle (M13 S3)
     re-dealt every leg, and no ring leg nor any Iyslander pairing under its ring seed reached `freezeSide` any more.
     Measured over Iyslander against every entrant, both chairs, three seeds: Iyslander v E[4] under "fz3" is the
     first. ADDED, as the legs above.
     MOVED AT v8.30: SPXSTARVE (of two equal walls, block with the card the next turn can spare) re-routed that game and
     it stopped reaching the pick. Measured over Iyslander against every entrant, both chairs, seeds fz3-fz6: Iyslander v
     E[0] under "fz3" is the first. SWAPPED, one leg for one field: the count and the pinned set stand. */
  { const r = T.leg(E[1], E[0], "fz3-1-0", 0); legs++; if(r && r.threw) threw++; }
  { const r = T.leg(E[5], E[8], "spec-5-8", 0); legs++; if(r && r.threw) threw++; }
  { const r = T.leg(E[8], E[5], "spec-8-5", 0); legs++; if(r && r.threw) threw++; }
  /* AND THE 34th IS THE SAME RULE A SECOND TIME (v4.59). Generalising the
     activation-pick legality means Fai's hero ability is refused when his
     graveyard holds no Phoenix Flame — three resources and his once-per-turn
     were being spent on a sheet that skipped itself — so he plays a
     different game and the ring's own Fai legs stopped reaching Flamecall
     Awakening's deck search. `shuffleAfter` LEFT the set, exactly as
     `ctrStamp` did one version ago and for the same kind of reason: the
     ENGINE moved, and this census is sample-dependent by construction.

     MORE LEGS, NOT A LOOSER CLAIM (v4.42, v4.58). Measured: nine pairings
     outside the ring reach it and Iyslander v Fai is the first; every field
     it brings is already pinned, so the set below is unchanged at 38 and
     only the leg count moves. A widening that moved the pin would be a
     fixture change wearing a fix's clothes. */
  { const r = T.leg(E[1], E[7], "spec-1-7", 0); legs++; if(r && r.threw) threw++; }
  /* AND THE 35th (v5.04): CRANK'S OFFER (`avail`, `spendCtr` on the `pay`
     sheet, v4.24). The same change moved the ring's games off it. Measured
     over every pairing Dash can sit in, both chairs: exactly one reaches
     it — Dash v Fai with Fai's chair first, the ring's own pairing turned
     round. Every other field it brings is already pinned.
     REPLACED AT v6.71: SPXCONDGA (Fai plays a gated go-again attack first) moved that game off it.
     Measured over every Dash pairing, both chairs: seventeen reach it; Dash v Kayo with Dash's chair
     first is the first, and holds no Fai seat to move again. Swapped, so the count stands. */
  { const r = T.leg(E[3], E[0], "spec-3-0", 0); legs++; if(r && r.threw) threw++; }
  /* AND THE 37th (v5.36): `keepTop` LEFT AGAIN. The seat policy now plays a
     go-again non-attack before its attack, so Azalea's games moved and
     Enigma v Azalea stopped reaching Spire Sniping's reorder. Measured over
     every pairing, both chairs and three seeds: three reach it, and Bravo v
     Azalea with Azalea's chair first is one. ADDED, for v5.24's reason.
     `defUid` ARRIVED in the same move (Brothers in Arms' defends payment,
     v4.53, now reached by the ring) and is pinned below. */
  /* AND REPLACED AT v5.38: the policy now plays the attack that keeps the
     action point first and holds a grant with no attack to take it, so
     Bravo v Azalea stopped reaching the reorder. Measured over every
     pairing, both chairs: five reach it, and Azalea v Kayo with Azalea's
     chair first is the first. Swapped, so the count stands. */
  /* AND REPLACED AGAIN (QUEUE v4 H11): the seat no longer destroys a piece
     for a resource it cannot spend, so Azalea's game against Kayo moved and
     the leg above stopped reaching the reorder. Measured over every pairing,
     both chairs: Azalea v Kayo with Kayo's chair first is the first to
     reach it. Swapped, so the count stands. */
  { const r = T.leg(E[5], E[0], "fs-5-0-1", 1); legs++; if(r && r.threw) threw++; }
  /* AND THE 38th (v5.41): `charge` LEFT. Boltyn's seat now charges before it
     swings (QUEUE v4 H6), so his soul is rarely empty when Roaring Beam asks
     and the ring stopped reaching its charge-your-soul pick. Measured over
     every pairing, both chairs and three seeds: only Azalea v Boltyn reaches
     it. ADDED, for v4.58's reason; every other field it brings is pinned. */
  { const r = T.leg(E[5], E[11], "ch-5-11-a", 0); legs++; if(r && r.threw) threw++; }
  /* AND THE 39th (QUEUE v4 H8): `ctrStamp` LEFT AGAIN. While it defends, the
     seat now plays only a card that helps the link, so the ring's games moved
     off a counter sheet with two candidates. Measured over every pairing and
     both chairs: Fai v Enigma with Enigma's chair first is the first to reach
     it. ADDED, for v4.58's reason; every other field it brings is pinned. */
  { const r = T.leg(E[7], E[8], "ctr-7-8-1", 1); legs++; if(r && r.threw) threw++; }
  /* AND THE 40th (QUEUE v4 H12-H14a): `charge` LEFT AGAIN. Boltyn's seat now
     charges the colour the card pays off for, so his soul moved and Azalea v
     Boltyn with Azalea's chair first stopped reaching Roaring Beam's charge
     pick. Measured over every pairing, both chairs and four seeds: Azalea v
     Boltyn with Boltyn's chair first is the first to reach it. ADDED, for
     v4.58's reason; every other field it brings is pinned. */
  { const r = T.leg(E[5], E[11], "ch-5-11-a", 1); legs++; if(r && r.threw) threw++; }
  /* AND THE 41st (QUEUE v4 H18): `defUid` and `tapUid` LEFT TOGETHER. An amp-only
     ability now waits for an arcane card to take it, so the ring's games moved off the
     defends payment and the tap payment. Measured over every pairing, both chairs, with
     the seed named below: entrants 0 v 1 with entrant 0's chair first reaches both. ADDED,
     for v4.58's reason; every other field it brings is already pinned. */
  { const r = T.leg(E[0], E[1], "scan-0-1", 0); legs++; if(r && r.threw) threw++; }
  /* AND THE 42nd (azalea-gravy-3): `defUid` and `tapUid` LEFT TOGETHER AGAIN. A
     resource piece is now spent for the attack it pays for, and Death Dealer is no
     longer paid for with the only arrow it was to put, so the games moved off the
     defends payment and the tap payment a second time. Measured over every pairing
     and both chairs, with the seed named below: entrants 0 v 14 reaches both, and
     brings no other field than the pinned ones. ADDED, for v4.58's reason. */
  { const r = T.leg(E[0], E[14], "scan-0-14", 0); legs++; if(r && r.threw) threw++; }
};

/* BOUND A FUNCTION AT THE NEXT SAME-LEVEL DECLARATION, NEVER AT A CHAR
   COUNT (v4.05). The first draft of this file sliced `buildPrompt` as
   `indexOf(...) + 9000` and reported EIGHT fields the sheet "ignores" —
   every one of them an artefact of the cut, because the real body is
   17,519 characters. A bound that is too narrow invents findings exactly
   as one that is too wide hides them. */
const fnBody = name => {
  const i0 = PROMPTS.indexOf("function " + name);
  if(i0 < 0) return null;
  const rest = PROMPTS.slice(i0 + 1);
  const m = rest.match(/\n(?:function |const [A-Za-z_$][\w$]*\s*=)/);
  return PROMPTS.slice(i0, i0 + 1 + (m ? m.index : rest.length));
};

test("the driven census is alive — the legs really ran", () => {
  drive();
  /* 42 -> 44 AT v6.47: a seventeenth entrant (Prism) makes the ring 34 legs. */
  /* 45 -> 46 AT v8.73: the named ctrStamp leg (R11c). */
  assert.equal(legs, 46, "the leg count moved; the pinned field set is taken at 46 "
    + "(34 in the ring, plus the named legs that keep `keepTop`, `ctrStamp`, "
    + "`shuffleAfter`, crank's `avail`/`spendCtr`, `charge` and `freezeSide` in it — see `drive`)");
  assert.equal(threw, 0,
    "a leg threw — `leg` reports that as `threw: true` rather than raising, so a "
    + "census built on it reports ZERO exactly as a missing feature does (v3.81)");
  assert.ok(reached.size > 20, "only " + reached.size + " spec fields arrived — aimed wrong");
});

test("every spec field that reaches prompts.js is pinned", () => {
  drive();
  assert.deepEqual([...reached].sort(), [
    /* +classRider AT v6.46: Embrace Ursur's "If it's Runeblade, … If it's Shadow, …" (v6.40,
       `optCost.classRiders`), reached by the drive now that Viserai, Between Worlds is dealt. */
    /* +awaken AT v6.47: Prism's awaken pick, reached once she is dealt. */
    /* +freezeSide AT v6.64: Cold Snap's freeze pick ("freeze a card in their arsenal"), reached now that
       Iyslander casts it from her arsenal on the opponent's turn (SPXOPPARS). Named in `buildPrompt`;
       read by `applyAnswer` (effects.js). */
    /* +about AT v7.91 (J50): Crow's Nest's pay sheet names the arrow it asks about. Named in `buildPrompt`; display only. */
    /* +ward AT v9.39 (J284): which ward stops the damage. The rest of the hit rides in it; named in `buildPrompt`, read by `promptLapse` and `applyPrompt`. */
    "about", "amount", "arsStamp", "avail", "awaken", "banStamp", "by", "cards", "charge", "classRider", "cost", "costRider",
    "ctrHeld", "ctrSpend", "ctrStamp", "defUid", "destroyEffect", "destroyUid", "discard", "elseOps", "equipStamp",
    "exactPitch", "faceUp", "filter", "freezeSide", "hint", "jab", "keepTop", "lateGa", "max", "min", "moveFoe", "n",
    "ops", "optional", "options", "playThisTurn", "reveal", "shuffleAfter", "side", "spendCtr",
    "src", "tag", "tapHero", "tapUid", "taps", "title", "to", "ward", "wayRider", "zone",
  /* +reveal (hand reveals, after H3) — Crash and Bash's reveal cost and Flamecall
     Awakening's search: the picked card is shown to both seats, so applyAnswer marks
     it known in hand (`_kh`). Named in `buildPrompt`. */
  /* +destroyEffect RULING-B (ship/rules-qa) — Mark of the Huntsman's "you may CHOOSE TO
     destroy this and mark them": CR 1.8.3b makes the destroy an effect made if able, so
     the sheet is asked though the piece is gone. Named in `buildPrompt`; read by
     `promptDestroyGone` and `payPolicy`. */
  /* +exactPitch v5.71 — Bloodrot Pox's pay sheet (`selfPayOr` asks when pitching can
     cover the {r}{r}{r}) asks for the smallest pitch the cost allows. It arrives on the
     legs where a seat holding cards has a Pox in front of it at its end phase — Arakni's
     and Azalea's chairs put them there — with no leg written. Named in `buildPrompt`
     (`exactPitch`), and `applyAnswer` and the trainer's seat-1 answer both read it. */
  /* +keepTop v4.91 — Spire Sniping's reorder (v3.72's `lookOrder`, which
     shares the opt sheet behind this flag). It arrived on the same 34 legs
     with no leg written, and the reason is the version's own rule: an arrow
     is played from the ARSENAL now, so Azalea's arrows reach the table the
     way they are printed to and Spire Sniping's "put or turned face up"
     trigger fires in a driven game. Until v4.91 she played them from hand,
     where no arsenal trigger fires. */
  /* +discard v4.81 — a chosen discard's continuation (whose card asked, the
     ops printed after the discard, and what reads it). It arrived on the same
     34 legs with no leg written, so a non-random discard with a real choice
     happens in driven games — the engine used to make that choice itself. */
  /* +wayRider v4.77 — what waits on a deferred arcane hit LANDING ("…if
     damage is dealt this way", surge, Turn to Mindfire's tap). It arrived
     on the same 34 legs with no leg written, so a hero wearing an arcane
     barrier really is hit by one of those cards in a driven game — which is
     why their riders being answered FALSE against a barrier was a live
     defect, not a latent one. */
  /* -xPay v5.72 — Beckoning Haunt's X is declared with its target when the
     ability is ACTIVATED and priced off the declared `_x` (`effCost`), so no
     pick settles an X and the field that carried it (+xPay, v4.71) left the
     census: the pick the declaration narrows (`filter.onlyUid`) is an
     ordinary single-card pick. The parse's `tgt` and `xOf` are deleted at
     the queue site, so neither travels. */
  /* +charge v4.64 — Roaring Beam's charge made as an EFFECT, and it arrived
     on the same 34 legs with no leg written, so Boltyn really does play it
     into an empty soul in a driven game: the route is not latent. */
  /* +shuffleAfter v4.58 — Flamecall Awakening's deck search, and THIS
     CENSUS IS WHERE ITS LIVENESS WAS FIRST PROVED. The field arrived on the
     same 32 deterministic legs with no new leg written, which means Fai
     really does search his deck in a driven game rather than the route
     being latent. It is `shuffleDraw`'s SIBLING, not a widening: it draws
     nothing and it fires whether or not a card was taken. */
  /* +avail +spendCtr v4.48, AND NEITHER IS A NEW QUEUE SITE. The set is
     sample-dependent — this file's own header says so — and v4.48 changed
     what three attacks are WORTH, from a flat +1 to the printed multiplier,
     so the same 32 deterministic legs play a different game and reach two
     more sheets. `spendCtr` is crank's (v4.24) and `avail` is a `pay`
     spec's; both were already read by `prompts.js`, which is what the two
     assertions below then confirm. v4.42 recorded `spendCtr` as a REACH
     LIMIT of this fixture and said the honest widening is more legs — this
     is that limit closing, by the engine moving rather than the claim
     loosening. */
  ], "the set of spec fields reaching prompts.js moved — a NEW one is the v2.34 "
   + "defect waiting to happen, and one LEAVING is a queue site that stopped saying it");
});

test("every field that arrives is NAMED in prompts.js", () => {
  drive();
  const unread = [...reached].filter(k => !new RegExp("\\b" + k + "\\b").test(PROMPTS)).sort();
  assert.deepEqual(unread, [],
    "spec fields prompts.js never names — they are silently dropped, which is v2.34's "
    + "`arsStamp` and v3.33's `taps`: " + unread.join(", "));
});

test("the scan is proved alive against a control", () => {
  /* A NAMING SCAN THAT MATCHES EVERYTHING PASSES BY FINDING NOTHING
     (v3.81, v4.00). A field name nothing could mention must come back
     unnamed, or the drill above proves only that the regex works. */
  assert.equal(/\bthisSpecFieldDoesNotExist\b/.test(PROMPTS), false);
  assert.ok(/\barsStamp\b/.test(PROMPTS), "the scan cannot see arsStamp — it is aimed wrong");
  /* AND THE STRIPPER IS PROVED ALIVE THROUGH THE CENSUS, not beside it
     (v4.32): the control word is built by CONCATENATION, because written
     as a literal it would appear in this very file and only prompts.js is
     scanned — so it is the STRIPPED SOURCE that must not contain it while
     the raw source does. */
  const marker = "optional" + " " + "cost can be modelled";
  assert.ok(RAW.includes(marker), "the control phrase left prompts.js — pick another");
  assert.equal(PROMPTS.includes(marker), false,
    "stripComments did not remove a block comment, so every scan here is reading prose");
  assert.ok(PROMPTS.length < RAW.length / 2,
    "the stripped source is barely smaller than the raw one — the stripper is aimed wrong");
});

test("`buildPrompt` itself names EVERY field that arrives", () => {
  drive();
  /* THE RULE, STATED EXACTLY AS CLAUDE.md STATES IT: "a spec only carries
     fields `buildPrompt` knows about." Bounded properly, that is true of
     all 35 — there is no half the sheet ignores, which is a stronger
     result than the one this drill's first draft reported. */
  const body = fnBody("buildPrompt");
  assert.ok(body && body.length > 4000,
    "buildPrompt's body came out " + (body ? body.length : 0) + " chars — the bound is wrong, "
    + "and a bound that is too narrow INVENTS findings (v4.05). The figure is CODE ONLY "
    + "(5,546 of 21,830 raw), because a scan that counts comments reports a field as read "
    + "when a sentence merely mentions it (v4.27)");
  const unread = [...reached].filter(k => !new RegExp("\\b" + k + "\\b").test(body)).sort();
  assert.deepEqual(unread, [],
    "spec fields `buildPrompt` never names — v2.34's `arsStamp`, silently dropped: "
    + unread.join(", "));
});

test("the fields that ride to the ANSWER are read there too", () => {
  drive();
  /* v3.53 FOUND THIS RULE BROKEN AT THE CONSUMER END: `moveFoe` carried
     `{from, to}` for four versions while `applyAnswer` moved hand to
     deck-top whatever it was told — the sheet opened, the right card was
     offered, the feed said it moved, and NOTHING MOVED. So the fields
     `applyPrompt` names are pinned, and a field leaving that set is a
     consumer that stopped obeying its spec. */
  const tail = fnBody("applyPrompt");
  assert.ok(tail && tail.length > 2000, "applyPrompt's body came out wrong — check the bound");
  const inAnswer = [...reached].filter(k => new RegExp("\\b" + k + "\\b").test(tail)).sort();
  assert.deepEqual(inAnswer, ANSWER_READS,
    "the set of spec fields `applyPrompt` reads moved — say which step reads it now");
  assert.ok(inAnswer.length && inAnswer.length < reached.size,
    "applyPrompt reads SOME of them and not all — a set of 0 or of everything means "
    + "the bound is wrong rather than the engine");
});
