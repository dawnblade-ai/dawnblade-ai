/* ============================================================
   THE CR INDEX IS A VERDICT, NOT A REPORT.

   `tools/crindex.js` scores every CR rule this project cites as
   **guarded** / **UNGUARDED** / drill-only / prose, and its whole argument
   is that a rules revision arrives as a renumbered CR rather than as a
   diff — so the cost of absorbing one is exactly how many places encode a
   rule where nothing would turn red.

   IT HAD A GATE THAT COULD NEVER BE GREEN, AND NOTHING RAN IT. `--check`
   demanded ZERO unguarded rules; several of the project's citations are
   SECTION POINTERS — a whole section named as a whole rather than a rule —
   and no drill can drive one, so the gate exited non-zero on every run
   since v3.17 and no drill and no CI step ever called it. A check that is
   always red is a check nobody reads: v3.41's doc-claim-with-no-assertion
   in a green-CI coat.

   AND WRITING THIS FILE MOVED THE INDEX, WHICH IS THE HAZARD THE TOOL'S
   OWN HEADER NAMES. Its first draft spelled two of those section pointers
   in this comment — prose, in a file the scan classifies as a DRILL — and
   both were upgraded from UNGUARDED to guarded on the strength of a
   sentence that drives nothing. Same trap `sync.test.js` documents, and
   the same answer: REWORD THE PROSE RATHER THAN WEAKEN THE SCAN. Nothing
   below spells a citation it does not drive; the pinned sets are built
   from the tool's output, never typed.

   RE-DERIVED AT v4.02, eighty-five versions after the numbers were last
   written down: **63 distinct rules, 50 guarded, 3 UNGUARDED**. The
   verdicts had not moved at all — a CLEAN RESULT, and worth having PROVED
   rather than assumed (v3.97, v4.00), which is why the sets are pinned
   below: "the scan found nothing" must not be able to pass for "everything
   is accounted for".

   THE CITATION COUNT HAD MOVED, AND IT WAS THE TOOL COUNTING ITSELF. It
   scans every `*.md` in the root and WRITES `CR-INDEX.md` into that same
   directory, so 123 of the 1123 citations it reported were its own output
   — and, worse, a rule that appeared once could never leave the index,
   because the report had written it down. Found by SABOTAGE: a fake rule
   injected into engine/ to prove this drill bites was still in the index
   after the sabotage was reverted. Excluded at v4.02; the honest count is
   1000.

   THE ONE THING THAT DID MOVE IS THE `prose` BUCKET, 6 -> 4, and the
   approximation ledger moved it. A rule cited only in documentation is one
   this project has written ABOUT and never encoded; two of them are now
   pinned by a drill that asserts the deviation and fails the day it is
   built. That is the ledger doing its job at the level of the index.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const idxAll = () => JSON.parse(execFileSync(process.execPath,
  [path.join(ROOT, "tools", "crindex.js"), "--json"],
  {cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024}));
const idx = () => idxAll().rules;

const by = (rs, v) => rs.filter(r => r.verdict === v).map(r => r.rule).sort();

test("crindex — the verdict counts are pinned", () => {
  const rs = idx();
  /* 63 -> 61 AT v4.75, and NOT because anything was built: the two rules
     for continuous and delayed effects were cited only inside SWEEP.md, by
     failstates.js's "no schedule to fire on" category label, and left the
     day that category emptied. A generated report is not documentation, so
     it is not an input now. (The rule numbers are deliberately not written
     here — this file is scanned, and naming them would cite them.) */
  /* 61 -> 62 and 51 -> 52 guarded AT v5.84: the concession rule, cited where
     the record against an AI hero counts a concession as a loss and drilled
     there (that record left at v9.67). */
  /* 62 -> 67 and 52 -> 57 guarded AT R9 (ship/rules-qa): the CR text for an
     activated ability's declared target and a failed targeted effect, read
     verbatim at rules.fabtcg.com, cited where it is built and drilled
     (effects.js, test/abdecl.test.js). */
  /* 67 -> 70 and 57 -> 60 guarded AT S-1: CR 8.3.4, 8.3.4b, 7.4.2c — dominate against a
     played defence reaction (parser.defCapRxWhy, test/defcap.test.js). */
  /* 70 -> 73 and 60 -> 63 guarded AT S-2: CR 8.5.10, 8.5.10a, 8.5.10b —
     intimidate as one body (effects.intimidateFoe, test/intimidateop.test.js). */
  /* 73 -> 75 and 63 -> 65 guarded AT S-4: CR 8.5.12a, 8.5.12b — life loss is
     not damage (effects `loseLife`, test/loselife.test.js). */
  /* 75 -> 80 and 65 -> 70 guarded AT RULING-A: CR 5.4.2, 6.2.2d, 6.2.3, 6.2.3c, 6.2.3d — Arakni's
     static is read continuously (effects linkPumps, test/arakni.test.js). */
  /* 80 -> 81 and 70 -> 71 guarded AT RULING-B: CR 1.8.3b — "may choose to"
     destroy is an effect made if able (parser payCost, test/jab.test.js). */
  /* 81 -> 82 and 71 -> 72 guarded AT v6.00: a target is required — the
     legal-play check, cited where it is built and drilled (effects.js,
     test/targetreq.test.js). */
  /* 82 -> 86 and 72 -> 76 guarded AT v6.02 (HIDDEN HANDS H1): CR 3.0.4a, 3.0.4b,
     3.0.4c, 3.0.4d — private and public zones, and public objects in a private
     zone (engine/view.js, test/view.test.js). */
  /* 86 -> 88 and 76 -> 78 guarded AT S-items (ship/s-items-counters-scout): CR 3.0.9,
     1.15.3 — a card that leaves the arena becomes a new object and its counters
     cease to exist (game.js resetLeavers, test/ctrreset.test.js). */
  /* 88 -> 89 and 78 -> 79 guarded AT the arsenal close-out: CR 3.1.1a, the zones outside the
     arena (parser.arsenalPutSource, test/arsenalsrc.test.js). */
  /* 89 -> 91 and 79 -> 81 guarded AT v6.38: CR 8.3.11 and 8.3.11a, Blood Debt and its
     public-source rule (parser.bloodDebt, effects.beginEndPhase, test/blooddebt.test.js). */
  /* 91 -> 93 and 81 -> 83 guarded AT v6.39: CR 8.3.49 and 8.3.49a, Usurp
     (parser.usurps, effects.execute, test/usurp.test.js). */
  /* 93 -> 94 and 83 -> 84 guarded AT v6.42: CR 1.8.8, "counts as" (parser `fx.countsAs`,
     test/runechants.test.js names it). */
  /* 94 -> 97 and 84 -> 87 guarded AT v6.43: CR 6.4.10a, 7.2.3b, 7.3.1 (effects
     `creditHeroDmg` / `noteAttacked`, test/conditionals.test.js names them). */
  /* 97 -> 103 and 87 -> 93 guarded AT v6.44: CR 8.5.60, 8.5.60a (traverse), 9.1.1, 9.1.2,
     9.1.2c (double-faced cards) and 2.5.3c (a changed base life), cited at `effects.traverse`
     and `build.facesOf`; test/traverse.test.js names them. */
  /* 103 -> 104 and 93 -> 94 guarded AT v6.45: CR 2.3.2, a printed 0 is a defence and a blank
     is none (`game.gearDeclareWhy`, test/defcap.test.js names it). */
  /* 104 -> 111 and 94 -> 101 guarded AT v6.47 (Prism reader 3): CR 8.2.16, 8.2.16a, 8.2.16b
     (figments), 8.5.43, 8.5.43a (awaken), 9.1.3, 9.1.3b (flip-cards), cited at `effects.awaken`,
     `build.flipBackOf`, `parser.offArenaFace` and `types.js`; test/figment.test.js names them. */
  /* 111 -> 116 and 101 -> 106 guarded AT v6.47 (Prism reader 5): Spectra's three rules and
     the attack step's "no legal attack-target" and "attack event" rules, quoted where the
     target and the clearing are built and drilled in test/spectra.test.js. */
  /* 116 -> 118 and 106 -> 108 guarded AT v6.60: the deck-building rule (the hero sheet's
     keyword row leaves those keywords out) and Fusion's written form (the row's lookup finds
     the rule from "Ice Fusion"), cited in engine/cards.js, driven in test/crkw.test.js. */
  /* 118 -> 121 and 108 -> 111 guarded AT v6.65: CR 5.1.6, 5.1.7 and 5.1.10, a held play pays the
     price calculated as it was played (judge.holdPlay, test/heldprice.test.js names them). */
  /* 121 -> 122 and 111 -> 112 guarded AT v6.71: CR 1.0.2, a restriction beats an allowance (Out
     Pace's "can't be defended by equipment", parser.noEquipDefendWhy, test/outpace.test.js names it). */
  /* 122 -> 125 and 112 -> 115 guarded AT v7.18 (Table Talk): CR 5.1.1 and 5.1.2 (a play is announced) and CR 3.14.1 (the
     pitch zone is public), cited where the announcer is built (engine/announce.js) and driven over whole games from
     both seats (test/announce.test.js names them). */
  /* 125 -> 127 and 115 -> 118 guarded, prose 2 -> 1, AT v7.24: CR 2.5.3e and 2.5.3f, a life total is never
     negative, and the life-loss rule left prose for the engine: judge.winCheck floors the downed hero at 0
     (test/lifefloor.test.js, REVIEW-2 #3). */
  /* 127 -> 131 and 118 -> 122 guarded AT Alpha M6 (the sweep of J22/J27): the declaration rule that puts declared cards
     onto the chain link and three close-step rules (an attack gone before the damage, the permanents' return, the
     clearing), quoted verbatim where `closeChain` and `prompts.promptSideZone` are built and driven in
     test/declclose.test.js. */
  /* 131 -> 132 and 122 -> 123 guarded AT v8.05 (J55c): CR 5.3.1, the top layer resolving when all pass, quoted where
     announce.js says a layer resolving and drilled in test/announce.test.js. */
  /* 132 -> 133 and 123 -> 124 guarded AT v8.06 (J58): CR 8.3.13, phantasm as an ability the attack HAS, quoted at the
     pop in effects.js and drilled in test/iris.test.js. */
  /* 133 -> 157 and 124 -> 147 guarded, 5 -> 6 drill-only AT v8.08 (P4a, CR chapter 4): the start-of-game procedure,
     the turn's phases, the game's end, each quoted at its engine site and driven in test/cr4.test.js (and the lobby's
     sealed boards, test/lobby.test.js); the new drill-only rule is the simultaneous KO, whose ledger probe drives it. */
  /* 157 -> 186 and 147 -> 174 guarded, 6 -> 9 drill-only AT v8.09 (P4b, CR chapter 7): the combat chain as a zone, its
     steps and the damage, each quoted at its engine site and driven in test/cr7.test.js; the three new drill-only rules
     are named by their ledger probes in test/approx.test.js (CR 7.0.2a, 7.0.2b, 7.0.3d). */
  /* 186 -> 238 and 174 -> 214 guarded, 9 -> 21 drill-only AT v8.10 (P5a, CR chapters 5 + 9): playing a card and
     activating an ability, a layer's resolution, the static abilities, transcend, split-cards and the mark, each quoted
     at its engine site and driven in test/cr5.test.js (or a renamed drill); the twelve new drill-only rules are named
     by their ledger probes' messages in test/approx.test.js (the census ranks the ledger first). */
  /* 238 -> 251 and 214 -> 225 guarded, 21 -> 23 drill-only AT v8.11 (P5b, the first three sections of CR chapter 6):
     discrete effects, layer- and static-continuous effects, and stage 7 before stage 8, each quoted at its engine site
     and driven in test/cr6.test.js; the two new drill-only rules are named by their ledger probes' messages in
     test/approx.test.js (CR 6.2.5, 6.3.6). */
  /* 251 -> 274 and 225 -> 242 guarded, 23 -> 29 drill-only AT v8.12 (P5b2, chapter 6's replacement and prevention):
     self-replacement, the one-event shield, the shielding pool, the typed prevention and the prevention before the event,
     each quoted at its engine site and driven in test/cr6.test.js; the six new drill-only rules are named by the
     `replacement-kinds-the-pool-prints` probe's messages in test/approx.test.js. */
  /* 274 -> 287 and 242 -> 252 guarded, 29 -> 32 drill-only AT v8.13 (P5b3, chapter 6's triggered effects): the trigger
     limit, the ordinal, the state trigger, the delayed trigger, the no-retroactive trigger, the modified event and the
     order of simultaneous triggers, each quoted at its engine site and driven by a drill; the three new drill-only rules
     are named by the `triggers-resolve-in-place` probe's messages in test/approx.test.js. */
  /* 287 -> 288 and 252 -> 253 guarded AT v8.16 (P7b): CR 8.3.10, Temper read at chain close (game.gearBlockApply's
     `hold`), driven in test/game.test.js and tools/scenes/dorinthea.js. */
  /* 288 -> 342, 253 -> 299 guarded and 32 -> 40 drill-only AT v8.20 (P5c, chapter 1 sections 0 to 4): what a player,
     hero, card-pool, object, card, permanent and attack are, each cited at its engine site and driven in
     test/cr1.test.js; the drill-only eight are the five `attack-forms-the-pool-lacks` names (test/approx.test.js) and
     the supertype lists, hybrids and Essence the card-pool drill reads (CR 2.11.6a, 2.14.1b, 8.3.16). */
  /* 342 -> 380, 299 -> 328 guarded and 40 -> 49 drill-only AT v8.21 (P5d, chapter 1 sections 5 to 7): layers and
     abilities, each cited at its engine site and driven in test/cr1b.test.js or beside its card (handability, defstatic,
     frostbite, parser, kayo, rxtarget, loot); the new drill-only nine are named by the `abilities-the-pool-lacks` and
     `modes-read-from-the-target` probes' messages in test/approx.test.js. */
  /* 380 -> 421, 328 -> 354 guarded and 49 -> 64 drill-only AT v8.22 (P5d2, chapter 1 sections 8 to 11): effects,
     events, game state and priority, each cited at its engine site and driven in test/cr1c.test.js or beside its card
     (paytoll, latecond, defstatic, takecensus, costtax, priority); the new drill-only fifteen are named by the
     `effect-forms-the-pool-lacks`, `events-the-pool-never-splits` and `state-actions-asked-where-they-happen` probes'
     messages in test/approx.test.js. */
  /* 421 -> 472, 354 -> 397 guarded and 64 -> 72 drill-only AT v8.23 (P5d3, chapter 1 sections 12 to 15): numbers,
     assets, costs and counters, each cited at its engine site and driven in test/cr1d.test.js or beside its card
     (iceeternal, lyath, walkinmyshoes, arakni, chi, cosmo, carrion); the new drill-only eight are named by the
     `costs-the-pool-never-mixes` and `counters-never-diametric` probes' messages in test/approx.test.js. */
  /* 472 -> 515, 397 -> 433 guarded and 72 -> 79 drill-only AT v8.24 (P5e, chapter 2 sections 0 to 7): properties,
     color, cost, defense, intellect, life, metatypes and names, each cited at its engine site and driven in
     test/cr2a.test.js (or test/allies.test.js for the death of an ally); the new drill-only seven are 2.6.6 (cr2a's
     Specialization drill) and the six named by the `color-read-from-pitch`, `property-change-words` and
     `metatypes-and-monikers-outside-the-table` probes' messages in test/approx.test.js. */
  /* 515 -> 553, 433 -> 467 guarded and 79 -> 83 drill-only AT v8.25 (P5e2, chapter 2 sections 8 to 15): pitch, power,
     subtypes, supertypes, the text box, traits, the type box and types, each cited at its engine site and driven in
     test/cr2b.test.js or beside its card (cr1d, basepow, fealty, cr1); the new drill-only four (2.8.3, 2.10.5, 2.13.4,
     2.15.4) are named by the `unmodified-pitch-and-subtypes`, `ability-layer-types` and `agents-read-by-type-not-trait`
     probes' messages in test/approx.test.js. */
  /* 553 -> 579, 467 -> 484 guarded and 83 -> 92 drill-only AT v8.26 (P5f, chapter 3 section 0): the fifteen zones
     (invariants.js `CR_ZONES`), an exposed zone, public and private, a move, the arena, clearing and an unowned zone,
     each cited at its engine site and driven in test/cr3a.test.js; the new drill-only nine (3.0.4e, 3.0.7a, 3.0.8,
     3.0.8a, 3.0.10, 3.0.10b, 3.0.14, 3.0.14a, 3.0.14b) are named by the `zone-visibility-read-from-the-zone`,
     `weapon-zones-are-hands` and `sub-cards-the-pool-never-makes` probes' messages in test/approx.test.js. */
  /* 579 -> 611 and 484 -> 516 guarded AT v8.27 (P5f2, chapter 3 sections 2-9): each zone's own definition and term
     (invariants.js `CR_ZONES` with `pub`), the arsenal's one card (a put into a full arsenal fails, prompts.js
     `moveCards`), the arms and chest zones and the loadout, the deck, the filing of a played card and the combat
     chain, each cited at its engine site and driven in test/cr3b.test.js. */
  /* 611 -> 641, 516 -> 544 guarded and 92 -> 94 drill-only AT v8.28 (P5f3, chapter 3 sections 10-16; chapter 3
     closed): the head, hero, legs, permanent, stack and weapon zones' definitions, the loadout, the hero and its soul,
     two invariant warns (BOARD-NON-PERMANENT, PITCH-NOT-OWNED) and the stack's order, each cited at its engine site and
     driven in test/cr3c.test.js; the new drill-only two (3.15.7a, 8.5.38) are named by the `attack-queue-never-filled`
     probe's messages in test/approx.test.js. */
  /* 641 -> 690, 544 -> 593 guarded AT v8.39 (P5g1, chapter 8 sections 0-2): what a keyword is, the type keywords
     and the subtype keywords, each cited at its engine site and driven in test/cr8a.test.js; the Demi-Hero (8.1.11)
     is named by the `demi-heroes-by-becoming` probe's message in test/approx.test.js. */
  /* 690 -> 743, 593 -> 643 guarded and 94 -> 97 drill-only AT v8.40 (P5g2, chapter 8 sections 3-4): the ability keywords and the label
     keywords, each cited at its engine site and driven in test/cr8b.test.js or in the keyword's own drill (game,
     arcane, ward, heave, crank, cloaked, piercing, split, keywordgate, crush, drawthen, waydealt, prefix, hitnext);
     8.3.1c refuses a swing at a target that is not there. The new drill-only three (8.3.25, 8.3.32, 8.3.38b) are named
     by the `keywords-only-in-a-name` and `meld-at-zero` probes in test/approx.test.js. */
  /* 743 -> 804, 643 -> 674 guarded and 97 -> 127 drill-only AT v8.41 (P5g3, CR 8.5.1-8.5.19, the effect keywords banish
     … search): each op cited at its `runOps` site and driven in test/cr8c.test.js or the op's own drill (loselife,
     cr1d, crank, glisten, optorder, decksearch, phantasmlose); the forms the pool never prints are eleven stated
     records, each named by its probe in test/approx.test.js. */
  /* 804 -> 822, 674 -> 691 guarded and 127 -> 128 drill-only AT v8.44 (P5g4, CR 8.5.20-8.5.31: shuffle, opt, reload,
     turn, charge, distribute, pay): each cited at its engine site and driven in test/cr8d.test.js, glisten.test.js or
     paytoll.test.js; the drill-only one is 8.5.21, named by the `nothing-is-named` probe in test/approx.test.js. */
  /* 822 -> 841, 691 -> 709 guarded and 128 -> 129 drill-only AT v8.45 (P5g4b, CR 8.5.34-8.5.58: freeze, pitch, clash, amp, mark, steal, the crowd's boo, sharpen):
     each cited at its engine site and driven in test/cr8e.test.js (the clash's no-power reveal FIXED); the forms the
     pool never prints are three stated records, each named by its probe in test/approx.test.js. */
  /* 841 -> 864, 709 -> 728 guarded and 129 -> 133 drill-only AT v8.46 (P5g4c, CR 8.5.25-8.5.52: become, create a card,
     equip, transcend, retrieve, return to the brood): each cited at its engine site (`game.equipWhy` for 8.5.41b/c) and
     driven in test/cr8f.test.js (a retrieve into a full pair of hands FIXED); the four drill-only are 8.5.25b, 8.5.25d,
     8.5.36 and 8.5.49, named by the `become-only-the-brood`, `transform-never-asked` and `exchange-never-printed` probes. */
  /* 864 -> 903, 728 -> 746 guarded and 133 -> 154 drill-only AT v8.48 (P5g5, CR 8.6, the 38 token definitions; ch. 8
     closed): the 18 a precon or its hero makes are cited at the token op and driven in test/cr8g.test.js; the 20 no
     pool card makes, and CR 8.6 itself, are drill-only, named by the `tokens-the-pool-never-makes` probe. */
  /* 903 -> 905, 746 -> 748 guarded AT v9.39 (J284): CR 6.5.1 and 6.5.2, the order of a player's own replacement effects: which ward goes is
     asked (`parser.wardAsk`), driven in test/wardchoice.test.js. */
  /* 905 -> 903, 748 -> 746 guarded, 154 -> 155 drill-only, 3 -> 1 UNGUARDED and 0 -> 1 prose AT R4a (docs/archive/RELICS.md): the classic
     page left the corpus. No rule lost its drill: what moved are four SECTION numbers its comments cited, and every rule under
     them that the judge runs is still guarded. */
  /* AT v9.67 the concession rule lost its drill with the old record and has one where the judge ends the game (test/judge.test.js). */
  assert.equal(rs.length, 903, "the number of distinct CR rules this project cites moved");
  /* 50 -> 51 guarded and 6 -> 5 drill-only AT v4.66: CR 7.1.2, built. */
  assert.equal(by(rs, "guarded").length,  746, "guarded count moved");
  assert.equal(by(rs, "UNGUARDED").length,  1, "UNGUARDED count moved");
  assert.equal(by(rs, "drill-only").length, 156, "drill-only count moved");
  assert.equal(by(rs, "prose").length, 0, "prose count moved");
});

/* A COUNT IS NOT A SET. Two rules swapping buckets keeps every number
   above intact, which is exactly the shape v3.98's qualifier census had to
   fix — so the members are pinned too. */
test("crindex — the UNGUARDED set is the one section pointer, by name", () => {
  const rs = idx();
  assert.deepEqual(by(rs, "UNGUARDED"), ["7"],
    "a rule crossed into UNGUARDED, or one of the section pointers grew a drill. " +
    "READ THE SITE FIRST — an UNGUARDED verdict is a LEAD, not a finding: it " +
    "measures CITATION coverage, and v3.17's own first run had a false alarm " +
    "(CR 8.1.3 cited where the rule is 8.1.3a, behaviour driven over all fifteen " +
    "of the pool's defence reactions) beside a real one.");
});

test("crindex — the prose-only set is pinned, and it is where the unbuilt rules live", () => {
  const rs = idx();
  /* ["7.5.2"] -> [] AT v8.09 (P4b): CR 7.5.2, the damage, is quoted in `strike` and driven in test/cr7.test.js. */
  assert.deepEqual(by(rs, "prose"), [],
    "the set of rules cited ONLY in documentation moved. A rule leaving this set " +
    "has been encoded (good — check it gained a drill too); a rule arriving has " +
    "been written about and not built, and belongs in tools/approx.js.");
  /* AND THE LAYER-STEP RULE IS GUARDED NOW (v4.66). It sat in `drill-only`
     for as long as it was unbuilt — cited by no engine code, pinned by the
     probe that asserted the deviation. Building it is what moved it, and the
     ledger record for it moved in the same edit, so the two cannot disagree
     about which rule was built. */
  const A = require("../tools/approx.js");
  const lay = A.APPROX["play-held-on-the-stack"];
  assert.equal(lay.status, "closed", "the layer-step record must say it is built");
  const rule = lay.cr.replace(/^CR /, "");
  assert.ok(by(rs, "guarded").includes(rule),
    "the layer-step rule is no longer cited by engine code AND a drill — it regressed");
});

/* A GENERATED REPORT IS NOT AN INPUT (v4.75). What one cites is a category
   label printed once per broken card, so the index would move with the
   POOL's health rather than with the source. v4.02 excluded this tool's own
   report by name; the family is recognised by its header, and the set is
   pinned so a report arriving or a doc losing its header is a deliberate edit. */
test("crindex — generated reports are recognised by their header and never counted", () => {
  const j = idxAll();
  assert.deepEqual(j.reports, ["AUDIT.md", "CARD_PROGRESS.md", "CR-COVERAGE.md", "CR-INDEX.md", "STACK.md", "SWEEP.md", "WITNESS.md"],
    "the set of root reports the index treats as GENERATED moved");
  /* ASK WHAT THE CORPUS READS, NOT WHAT IT FOUND. Today the reports cite
     nothing, so a citation check passes with them read — a census with
     nothing to report cannot express a weakened check (v4.58). */
  for(const f of j.reports) assert.ok(!j.docsRead.includes(f), f + " is read as documentation");
  /* and the control: hand-written docs are still read, and still cite */
  assert.ok(j.docsRead.includes("CLAUDE.md") && j.docsRead.includes("CHANGELOG.md"),
    "the docs corpus stopped reading the real docs");
  const cited = new Set(j.rules.flatMap(r => r.docs.map(s => s.split(":")[0])));
  assert.ok(cited.has("CLAUDE.md") && cited.has("CHANGELOG.md"), "the real docs are read and cite nothing");
});

test("crindex --check passes, and it is the gate that could not before", () => {
  const out = execFileSync(process.execPath,
    [path.join(ROOT, "tools", "crindex.js"), "--check"],
    {cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024});
  assert.match(out, /check: the UNGUARDED set is exactly the 1 allowed section pointer/,
    "`--check` no longer reports a clean verdict");
});
