# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xAwLaE59xbRKvk1CJb, 2026-11-30, at v7.29)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The inbox was EMPTY at v7.29 (J5 = the v7.26 smoke test, wontfix).

**SHIPPED v7.29 — the ability face** (user: hero abilities "show blank"). The rail tile was fine; the blank was the
ENGINE's ability card (build.js HPOW, no art) wherever it was drawn: paying centre, stack, glimpse. Fixed in the card
object, not the engine: `ui/card.js` `AbilityFace` / `abilityDom` draw any card whose type line ends "Ability" (hero AND
equipment) with the source's art (table.js registers each seat's hero art by the ability's name), a brass sunburst
fallback, kicker, two-line name, and the engine's text at ≥110 px wide; wired into panels (inspect), sheets (Thumb),
announce-view (glimpse). Drill `test/ui-ability.test.js`. Plus REVIEW-4 #1 #2 #4 #9 #10 and a 1 px zone-tag clip.

**State:** live = **v7.29** on `main` (livecheck ALL PASS, APP_VER confirmed live); function v7.29 stamped (version 210).
WIRE_V 50, DATA_VER sage-v19, 17 heroes; no engine, wire or rules change. **WORKERS: NONE.**
Gate: `npm test` 4829 / fail 0 / skipped 5; ui-drive EVERY section PASS on Chromium AND WebKit at 4 viewports (run one
section at a time — parallel runs on 4 cores flaked states3/panfps); ui-flow-drive PASS; ui-chaos Chromium 17 games CLEAN,
0 refused taps. NOT run (no engine change): scenes, fairness, engine chaos, trainchaos, the ladder.

**NEXT:** (1) the inbox; (2) REVIEW-4's open items (`docs/crescendo/REVIEW-4.md`): #5 the bare resting centre (a hero-art
watermark is cheap; a gear strip needs a ruling), #3 the name-plate covers the zone tag and touches the right edge,
#6 the opponent's chain card off centre with no HIT FOR column, #7 ANY BLOCKS? crowds the arena row, #8 the mat page's
bottom row meets the screen edge (mind the mat box-match drive), #11 F4's roll banner over the face, #12 the Speed row's
sun glyph; (3) a play.html livecheck; (4) Q18's classic-only features if the tester asks; (5) F3's peek → the hero sheet.

**OPEN ITEMS:** **UI** an AI FOE's hero ability in the glimpse is not driven (the DOM twin is drilled; no seed reached it);
seven heroes' abilities are refused at turn start, so only fai and lyath had their paying face driven. The rest as before:
**S** the simultaneous KO (CR 4.5.4a), **S** C4's form strip (Q19), the "judge noticed" positive case, a room page reload,
the arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging.
