<!-- REVIEW-6 (2026-12-16, P19c the look-back, CEO thread at v8.46 -> v8.47). Shots were scratch files: rerun
     `node tools/ui-drive.js --shots <dir> --art`, `tools/ui-flow-drive.js --shots <dir> --art`, `tools/ui-circuit-drive.js --shots <dir> --art`. -->
# CRESCENDO design review 6: the look-back after P5g4 / P5g4b / P5g4c (v8.46, Chromium + WebKit, real art)

**What was driven:** `tools/ui-drive.js` (t1, every state, targets, play, play+rx), `tools/ui-flow-drive.js` (title, ways, heroes,
sit-down, Tutorial, Review, menu, pad, KO, server and two-phone paths) and `tools/ui-circuit-drive.js` (the Field), at 375x548 ·
393x660 · 393x852 · 430x932, `--art`. Flow 161 PASS / 0 FAIL. Field 184 PASS / 0 FAIL. Table drive: t1 and states4 PASS on both
engines; two `page.goto` 30 s timeouts at 375x548 (t1, states4) came from three drives sharing one box and both PASS alone; the
play drive PASS (turn 10 and 11, 0 refused taps). No engine, parser, AI or server change since REVIEW-5, and none was needed.

## Against the five Melee points (BRIEF.md 25-31)

1. **Feel is a number.** No long frame flagged in the play drive. The one new thing (item 1) is a static offset.
2. **Life the biggest number.** `judgePhone` passes at every band (life 30 / 34 / 38 px).
3. **The stage is clean.** The duel (REVIEW-5 #1) holds on the live shot: both heroes' art, the turn player's half lit, nothing else
   on the plain but the step marker and the foe's one Sanctuary-style permanent.
4. **Timing is consistent.** Unchanged; not re-measured.
5. **The tap is never lost.** Every tap target >= 44 px at every size; the dead-tap drive passes; 0 refused taps in two whole games.

## Items, ranked

1. **FIXED v8.47: the chain card sat left of centre when nothing is on its right** (REVIEW-4 #6, REVIEW-5 #7). It only happens for a
   non-attack from the stack, so the model marks that chain `lone` and `.atk.lone` centres it on the stage. Attack cards, and any
   state with a HIT FOR / COST column or links, are untouched (box-match drives still 0.00 px). Guard: the play drive asserts every
   lone card within 3 px of the stage centre (556 and 472 frames in the two games).
2. **OPEN, needs a real iPhone: REVIEW-4 #3 (the name plate clamped at the right edge).** `plate` clamps `left` to
   `min(100% - 66px, max(66px, x))`; both engines pass at four sizes, but only a phone can show the notch and home-bar insets.
   It is on `docs/IPHONE-CHECKLIST.md`.

## Good, keep

The title lockup and its single cream primary; the hero grid and LAST tag; the F4 sit-down; the duel behind the table; the pay
centre's coins and "PAID 3/3" with the exact-pay beat; the green PASS; the notebook result pad; the Review's coach rows; the KO frame.
