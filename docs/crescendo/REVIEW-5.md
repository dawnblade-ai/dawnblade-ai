<!-- REVIEW-5 (2026-12-16, P19 the Melee look-back, CEO thread at v8.41 -> v8.42). Shots were scratch files and are not kept:
     rerun `node tools/ui-drive.js --shots <dir> --art`, `tools/ui-flow-drive.js --shots <dir> --art`, `tools/ui-circuit-drive.js --shots <dir> --art`. -->
# CRESCENDO design review 5: the Melee look-back (v8.41, Chromium + WebKit, real art)

**What was driven:** `tools/ui-drive.js` (every section), `tools/ui-flow-drive.js` (title, ways, heroes, sit-down, the Tutorial's
first five, the Review, menu, result pad, KO), `tools/ui-circuit-drive.js` (the Field) at 375x548 · 393x660 · 393x852 · 430x932, both
engines, `--art`. Before the fixes: circuit 236 PASS / 0 FAIL; flow 219 PASS / 1 FAIL (first5, WebKit); table 3 FAIL (J19's type
size; two `page.goto` 30 s timeouts with three drives sharing the box, gone on a rerun). Each item names the box that shows it.

**The user's bar (2026-12-16):** "the initial visual impact of the game on the player is extremely important as is the overall
responsiveness and intuitive nature of the flow. Tap in to the true spirit of flesh and blood and bring the action to life!"

## Against the five Melee points (BRIEF.md 25–31)

1. **Feel is a number.** The play drive's frame log holds (no long frames flagged in 10 turns at 393x660). The two new things in this
   pass animate opacity only.
2. **Life the biggest number.** One breach: see item 4. Everywhere else `judgePhone` passes (life 30/34/38 px by band).
3. **The stage is clean.** One primary on every screen driven. The resting table was the opposite of "every pixel has a job": a bare
   400 px plain (item 1).
4. **Timing is consistent.** Unchanged since REVIEW-4 (the director's fixed beats); not re-measured here.
5. **The tap is never lost.** Every tap target >= 44 px at every size (`judgePhone`, t1 and states). Dead-tap drive: PASS.

## Items, ranked

1. **FIXED v8.42: the table at rest was an empty plain** (REVIEW-4 #5; journey-3-table, live-*-393x660: the stage between the halves
   held only "ACTION PHASE"). Now **the duel**: both heroes' art behind the play, theirs above the seam and yours below, the way the
   F4 sit-down stages them; the turn player's half burns brighter (opacity .08 -> .20, 420 ms, transform/opacity only).
   `ui/table.js` `duel`, `ui/table.css` `.duel`. Guard: the play drive asserts 2 layers, exactly the turn player's lit, lit <= .3,
   `pointer-events:none` and `elementFromPoint` at the stage's centre never lands on it.
2. **FIXED v8.42: "Any blocks?" ran into the attack card and its Go again tag at every size** (REVIEW-4 #7). Measured: 393x660 ask
   `10,157 123x25` meets attack-card `94,181 116x159` and goagain `122,171 60x22`; 375x548 ask `8,137 92x20` meets attack-card
   `102,149`. With a card in the stage the question now stands right, over the HIT FOR column (the compact band already did this for
   the step pill). `ui/table.css` + the mockup's `table.css`. Guard: T6 asserts 3 px clearance from the Go again tag, the attack card
   and every card of their half.
3. **FIXED v8.42: the "is thinking" chip ran across the chain** (play-chromium-393x660-hit: "VISERAI IS THINKING" over the Go again tag
   and the ATTACK STEP pill). It now sits on the hub, over the disabled primary: the one place that says whose move it is.
   `ui/flow.css .think`. Guard: every step of the play drive, a shown chip covers no card, tag, pill, HIT FOR or life, and stays
   inside the hub's box.
4. **FIXED v8.42: an ability's name in the glimpse out-sized life** (J19 drive FAIL at 375x548: the face's `13.5cqw` on the 236 px
   glimpse = 31.86 px over life's 30). Capped at 26 px (`ui/announce.css`). Guard: the existing J19 `judgePhone`.
5. **FIXED v8.43: an exact payment plays itself.** (Was: a full payment still asked for one more tap.) T3 (393x660): "PAID 3/3" and the primary still reads "PLAY LOOK TUFF".
   The WebKit Tutorial deal (first5) took 8 taps to the first move, ceiling 7: pick, Play, pitch, pitch, confirm. Proposal: when the
   pitched cards cover the cost exactly, the play goes (a short undo beat instead of the confirm). One tap off every paid play.
   Touches `ui/table.js`'s pay flow and the T3/T3b mockup states; a CEO call with a drive, not a CSS fix.
6. **FIXED v8.42 (nextOf, 30-char drill): the primary's sub-line truncates** ("Next: End phase · arsenal · Vise…" at 393x660 and 375x548, journey-3-table).
   Shorten the forecast (drop "End phase", or the foe's name for "their turn") or measure and drop the tail item; guard: the sub's
   `scrollWidth <= clientWidth` in t1.
7. **OPEN: the chain card sits left of centre when nothing is on its right** (REVIEW-4 #6, unchanged by design while HIT FOR/COST hold
   the column; the announce shots show it on the foe's non-attack plays).
8. **FIXED v8.43: the mat page's bottom row near the screen edge** (REVIEW-4 #8): `.mat-page` keeps 14 px (or the safe-area inset) under its last row; the mockup's `mat.css` moved the same way (mat drive 20 boxes 0.00 px at both sizes).

## P19b look-back (v8.43)

Against Melee's flow (tap, tap, done): a paid play was pick, Play, pitch, pitch, confirm. It is now pick, Play, pitch: when the pitched cards cover the cost EXACTLY the table plays the card after a 450 ms beat (any tap in that beat changes the state and cancels it). Over-payment, a payment resources already cover, a hand ability and a prompt's cost keep their confirm. First5 (Tutorial, 393x852): Chromium 6 taps / 2.2 s, WebKit 8 taps (2 tips) / 6 s, ceiling 7 plus tips. REVIEW-4 #3 (name plate at the right edge): `plate` clamps `left` to `min(100% - 66px, max(66px, x))`, so it cannot leave the screen; still unmeasured on a real iPhone.

## REVIEW-4's items now

#1 #2 #4 #9 #10 fixed (v7.29) · #5 fixed (item 1) · #7 fixed (item 2) · #11 fixed (F4: "THE ROLL / YOU GO FIRST" rides the seam,
clear of both faces) · #12 fixed (the menu's Speed row is a gauge) · #3 not re-measured · #6 open (item 7) · #8 open (item 8).

## Good, keep

The title lockup and its single cream primary; the hero grid (17 heroes on one screen, LAST tag); the F4 sit-down; the pay centre's
coins and "PAID 3/3"; the green PASS; the notebook result pad ("GG"); the Review's coach rows with both hands; the KO frame.
