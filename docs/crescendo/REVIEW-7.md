<!-- REVIEW-7 (2026-12-17, P19d the look-back, CEO thread at v8.50 -> v8.51). Shots were scratch files: rerun
     `node tools/ui-drive.js --shots <dir> --art --only playrx`, `tools/ui-flow-drive.js --shots <dir> --art`. -->
# CRESCENDO design review 7: the look-back after P5g5 / PILOT-1 / P18 (v8.50, Chromium, real art)

**What was driven:** `ui-flow-drive.js` (101 PASS, 0 FAIL at 375x548 · 393x660 · 430x932 · 393x852), `ui-drive.js` `states4` (4 PASS),
`t1` (393x660 PASS), `play+rx` (393x660 PASS: turn 11, 125 taps, 0 refused taps). Running five drives at once on one box timed out
two page loads (t1 and play at 375x548), the known REVIEW-6 effect; those were not re-run at that size. WebKit was not driven this
thread (no engine code changed). The circuit (Field) drive was not re-run: no Field code has changed since REVIEW-6.

## Items, ranked

1. **FIXED v8.51: the priority band hid the attack.** In the HIT shot the band crossed the attacking card's rules text and sat on the
   DEALT number. It now rides above the card (clear of the "DAMAGE STEP" marker; measured on the live shot) and is drawn behind
   every card. Guard: `test/ui-table.test.js` (z-index and draw order). *CEO default, user may overrule.*
2. **Judged, not built: a "Chain closes" brass beat.** The close step is settled before the page draws, so the brass band
   (nobody holds priority) never shows. Not worth a timed beat: the chain simply ends and the next step label appears. Left out.
3. **Not seen in a drive (still covered by the drill):** the band pointing UP (pace=0 skips the AI's holds).
4. **Open, needs a real iPhone:** the plate clamp at the right edge (REVIEW-4 #3) and job-aid line 7 (rail and band).

## Good, keep
The numbered chain rail (gold yours, purple theirs, newest ringed); the DEALT / HIT FOR column; the step marker; the hand tray's
tags (ARSENAL, WEAPON, EQUIPMENT) clear of the card names; the flow screens (101 boxes, worst 0.0 px).
