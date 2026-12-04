# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 3 — CEO session_013xG9xAABhhXiCwt34oJxRG, 2026-12-04, at v7.37)

**PHASE: ALPHA (user, 2026-12-03).** The plan is **`ALPHA-TIMELINE.md`** (this branch, M1–M18; ticked through M4 + M5 part 1).
Specs on main: `docs/ALPHA.md`, `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat milestones;
`show` writes `report-J*.json` into the repo root: delete it, never commit it). Marked this thread: J19 J12 J25 J15 J10 fixed (driven),
J9 J26 wontfix (superseded by the channel). **NEW since the last handoff — do these FIRST:**
- **J30** (boltyn, v7.34) "V of the Vanguard should buff itself": an engine reading — `replay J30`, read the card's pinned text, find
  the clause the parser drops or aims at the wrong card (golden rule: teach the parser, never name the card); scenes + fairness.
- **J31** (iyslander, v7.34) "Damage step displaying wrong values": on its board v7.37 shows "No hit" (pend.dealt 0, right), BUT the
  feed says "Mark of the Huntsman resolves for 0 (+3 from reactions). Wall of 6 … stops 5" while the forecast read total 2 + rx 3 = 5
  vs a wall of 6. Which power is true (Arakni's hero power +3 as an attack-reaction layer)? Fix the feed line or `rxPumpTotal`.
- **J29** (boltyn) AI-vs-AI win rate per matchup = M10's matchup analysis (and THE FIELD, M7, could show it): note it there.
J11 J21 (v7.34) still wait on the user's word; J13 J14 J24 are M5 part 2 below; J8 M8; J17 M7.

**SHIPPED THIS THREAD (all live; one push, function redeployed once and stamped — see DEPLOYED.json):**
- **v7.35 = M3 ✅** J19 the TARGET CHOOSER: a selected attack with >1 attack-target shows one chip per target over the tray
  (`model.targets` from `judge.targets` + `targetSpec`, `ui.tgt` per selection, hero first); "Attack <ally>", "can't be blocked";
  the spec rides on the action. `ui/pager.js` (the pager, moved out of table.js: its 60 KB cap). Drive: `ui-drive --only targets`.
- **v7.36 = M4 ✅** `ui/channel.js` ChannelButton (hold to fire, fill in the button's ink, haptic + cue). Primary `hold`: pass-like
  2 s purple while `J.moves` lists any other move / 0.5 s green when none; play, block, payment, arsenal, pitch Done 1 s; Close a
  tap. Shuffle up 2 s. Card preview 1 s (ring while it charges). J12: an inspect closes only on a press that started on it.
  Every drive page sets `DAWN_CHANNEL = 0` unless its URL has `channel=1`; `ui-drive --only channel` holds the real charges.
- **v7.37 = M5 part 1 ✅** J25 pitch TL / cost TR; J15 "Dealt N" (`pend.dealt`) once the damage step has dealt; J10 the pitch
  order's sheet sits on the bottom edge, Done full width in the thumb zone.
- Gates: npm test 4854→4855 /0/5 each release, scenes 107/0, fairness clean; ui-drive t1/states/states2-4/targets/channel/mat/
  play (Chromium + WebKit, 4 viewports), ui-flow-drive ALL PASS, ui-chaos CLEAN (14 Chromium games; its 900 s budget left the WebKit
  games unstarted), livecheck ALL PASS after Pages rebuilt.

**THIS HANDOFF = M5 part 2, then M6:**
- **J13 declared blockers leave the fan:** in the defend step the wall is still empty (`model` builds `wall` only when
  `v.step !== "defend"`); a declared card stays in the hand as `blk`. Plan: build the wall in the defend step too (hand blockH +
  gear blockG), drop walled cards from the fan / rail, a wall tap in the defend step UNDECLARES (`{t:"defend", uid}` toggles, as the
  hand tap does today). Redraw `docs/crescendo/mockups/table-6-defend.html` (its `hand-blocker` moves to the wall) and update T6 in
  ui-drive (it asserts `.handrow .cd.blk` and box-matches hand-#0..#3).
- **J14 threatened damage on the health bar:** the bar's `ghost`/`fill` (Bout) — paint the part `model.hit.n` would take, red,
  while a hit is forecast (not after "Dealt"); the defender's side only.
- **J24 live block values:** Blade Beckoner equips "+1{d} vs a weapon attack" — the rail/wall `def` is `game.gearDef` (printed +
  battleworn) not the engine's live defence vs THIS attack. Find the judge's reader the AI uses (`defendValue`?) and show it.
- **Hand reorder arrows** over the selected card (ALPHA §5); **the opponent's hand count lags** (is it the announcer's held view?);
  **the JUDGE!! box vs the iOS keyboard** (J12's second half: the text box goes off screen; `visualViewport`).
- Then **M6 the sweep** (ALPHA §8 table), M7 menus/identity/THE FIELD (the queue's Find an opponent becomes a 2 s channel there).

**Follow-ups found this thread:** Gravy's arena allies overlap the "Action phase" pill at 375x548 (compact band; see the J19
screenshots); the chooser hides on a mat page but a selection survives a pan; prompt sheets' confirms are still taps (ALPHA §1 names
plays/blocks/payments only — ask before channelling sheets); the soak pay sheet's cancel still reads "Cancel the play"; an effect
beat's card flies to the chain rect on leave (gear); the trainer's phantasm-pop path is undrilled.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.37** on `main`; function v7.37 deployed (version 222) and stamped. WIRE_V 53, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono
@fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`. WebKit:
`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`.

**OPEN ITEMS (carried):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch` for hero
seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the sideboard
screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are
refused at turn start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X
to use its ability" even when the cost discards ANOTHER card (Rally); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture on flow
screens; a play.html livecheck. **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the "judge noticed" positive
case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI
tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread worked inline (three releases, one push, no workers). THE GATE IN A
WORKTREE: `git worktree add --detach $SP/gate HEAD` and run npm test + scenes + fairness THERE in the background (~40 min) — the
main tree stays free for the next milestone; push the gated commit only (`git push origin <sha>:main`). Never edit ui/ while a
page drive runs (each viewport reloads the files). Gotchas: the ui-director
drills pin MOTION.md's numbers — a timing change edits both; `tools/ui-drive.js --only play` is the cheap page check.
