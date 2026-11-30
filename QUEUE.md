# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xBoES9xMxXgxvL448B, 2026-11-30, at v7.30)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The inbox was EMPTY at v7.30 (J5 = the v7.26 smoke test, wontfix).
The user also sends notes in the chat that opens a session: those are the work list too.

**SHIPPED v7.30 — the user's three notes (2026-11-30)** (CHANGELOG v7.30, LESSONS v7.30):
1. "Back button on menus not working great; change heroes not always responsive." EVERY Circuit screen's back arrow and
   tabs were dead to a finger (`.cx .vw` lay over them); the "Tap to change ›" / "Change ›" / name / shade / coin / slab
   labels swallowed the hero taps. Fixed in CSS. The flow drive's `dead` section now HIT-TESTS every control (it used
   `el.click()`, which never hit-tests); sabotaged. The in-game menu's back was already fine (probed).
2. "Make the button purple and require double press to pass if you have an action point." `ui/table.js` `careful`: on your
   own action phase, nothing on the stack, no link in flight, ap > 0 and the judge lists other moves → orchid End turn /
   Pass; the first tap arms ("Tap again to end turn", 2.5 s, any change disarms), the second sends. Green still wins.
   ASSUMPTION to confirm with the user: purple only where passing would waste the point (not in the reaction step, not
   off-turn), and no double press when green (nothing else to do).
3. "You need to be able to reorder the pitch." Engine: judge `pitchOrder {uids}` (CR 4.4.3c "in any order … hidden
   information"), a free action like a concession; the end phase puts the zone under in that order; the view hides the
   order from the foe (PITCH_ORDER_PUBLIC). UI: YOUR BOARD (mat page) → tap your pitch → numbered cards with ‹ ›.
   WIRE_V 50 → 51. Drill `test/pitchorder.test.js`. ASSUMPTION: the reorder lives on the mat page only; if the tester
   cannot find it, an end-of-turn prompt or a centre chip is the next step (ask first).

**State:** live = **v7.30** on `main` (livecheck ALL PASS after Pages caught up); function v7.30 stamped (version 212).
WIRE_V 51, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** Gate: `npm test` 4834 / pass 4829 / fail 0 / skipped 5;
scenes 107/0; fairness clean; engine chaos 289 games clean; ladder 1 seed 272 games 0 refusals/violations/stalls;
ui-drive EVERY section PASS on Chromium AND WebKit at 4 viewports (incl. T9's two-tap End turn); ui-flow-drive 132 PASS
both engines; ui-circuit-drive 236 PASS; ui-chaos Chromium 17 games CLEAN, 0 refused taps. Gotcha: never pipe a drive
into `head` — it kills the run early (SIGPIPE) and hides the WebKit half.

**NEXT:** (1) the inbox and the user's next notes; (2) ask the user to confirm the two ASSUMPTIONS above; (3) REVIEW-4's
open items (`docs/crescendo/REVIEW-4.md`): #5 the bare resting centre (hero-art watermark cheap; the gear strip needs a
ruling), #3 the name-plate over the zone tag, #6 the opponent's chain card off centre with no HIT FOR, #7 ANY BLOCKS?
crowding the arena, #8 the mat page's bottom row at the screen edge, #11 F4's roll banner over the face, #12 the Speed
row's sun glyph; (4) the phone's own BACK gesture on flow screens leaves play.html (only the table holds history): worth
a pushState per screen if the tester means that; (5) a play.html livecheck; (6) Q18's classic-only features if asked.

**OPEN ITEMS:** **UI** an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the classic board has no pitch-order control (play.html only).
**S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the "judge noticed" positive case, a room page reload, the
arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three small items, no workers).
