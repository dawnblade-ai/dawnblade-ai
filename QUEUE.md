# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 5 — CEO session_013xG9xASEc8xs5wG9aTDwsG, 2026-12-05, at v7.39)

**READ ONLY THIS SECTION + `ALPHA-TIMELINE.md`.** Everything older is in QUEUE-ARCHIVE.md (grep, never read whole). Specs on main:
`docs/ALPHA.md` (§3 §4 = M7), `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat milestones; `show`
writes `report-J*.json` into the cwd — pass `--out $SP`, never commit one). Inbox now: 5 new, all milestone-shaped (J29=M10, J21+J11
= confirm the announcer reads well, J17=M7, J8=M8). J32 fixed.

**SHIPPED THIS THREAD — v7.39 = M6 ✅ (live; function v226 stamped; livecheck ALL PASS).** CHANGELOG v7.39 has the detail. Each §8 row
got its fix + a drill: J32 (phantom swing tile on a Weapon that prints no attack); **`judge.handNow`** (hand/arsenal stamps show the
LIVE cost/power, ringed up/dn; the mat's weapon shows `effPowerNow`); the director's merged hit dropped the 2nd hit's hooks → frozen
life (`joinHooks`); the PAY sheet auto-pitched for a person (now the ordinary payment, `judge.soakOwed`); **`test/ui-reach.test.js`**
(every `judge.moves` entry reachable by a control) → a play-or-ability **route chooser** + a token group taps a copy that may act;
the **event voice** (`announce.js` EVENTS: clash reveal, grave→hand, face-up arsenal, mark, destroy); a worker's engine rows:
invariants DECLARATION-AFTER-CLOSE / DECLARED-NOT-IN-HAND, declared defenders out of every hand take (CR 7.3.2d), Boulder Drop's
crush is the victim's pick, `test/takecensus.test.js`. **`ui/model.js`** now holds the table's pure half (table.js 40 KB).

**THIS HANDOFF = M7 (menus + identity + THE FIELD, ALPHA §3 §4), with M6's J10 row folded in:** every flow screen's primary and Back
in the bottom thumb zone — the F-screen mockups put Back at the TOP (`.hdr .ib`), so it is a redraw, not a fix; write the box drive
(`tools/ui-flow-drive.js`: each screen's primary + back inside the bottom ~40%) WITH the redraw. Order: (1) FIRST split `ui/flow.js`
(61.4 KB of 61,440 — FULL): the F8 menu + JUDGE!! report + concede → `ui/menu.js` (play.html `<script>`, ui-sync load order; the
v7.39 model.js split is the pattern: re-export so callers do not change). (2) the opening: title → public id + name (≤ 24, text) →
Single | Multiplayer; secret id + local backup. (3) Smash-style select, every portrait on one screen; you choose turn order;
pre-match record; "random unbeaten campaign match". (4) THE FIELD (replaces the Road), built over ANY receipts. Queue's Find an
opponent = a 2 s channel. Ask the user only where ALPHA §3/§4 is silent (record defaults in `docs/ALPHA.md`).

**WATCH-OUTS (measured this thread):**
- The defend step's DECLARATION window offers only declarations; an instant waits for the reaction step (the same seat, next step).
  `ui-reach` pins that as a screen ruling — if a tester objects, it is a route chooser away.
- `judge.moves` now lists a non-swinging piece's ability ONCE (`"gp"+uid`); a bare uid still means the ability in `legal`.
- The event voice is said only when BOTH seats can see the source (announce tests: both seats hear the same table).
- The AI still reads `pend.total` for incoming (`sparring.js`): H-item for M11 (SPX-gate + A/B).
- The iOS keyboard fix (`--vt`) is still undriven on a real iPhone: ask the tester.
- The classic board (?ui=classic) still stamps printed hand costs — trainer only, not alpha-facing.

**State:** live = **v7.39** on `main`; function v7.39 deployed (version 226), stamped; livecheck ALL PASS. WIRE_V 53, DATA_VER sage-v19.
**Gate this release:** npm test 4893 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 289 games 0 findings · ui-drive
t1 states targets channel mat play PASS on Chromium + WebKit. **WORKERS: NONE** (one ran this thread in an `isolation: worktree`
Agent on the engine rows, disjoint files from the CEO's ui/ work — it worked well; it hit the account's 5-hour limit before its gate,
so the CEO reviewed + gated its commits). Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**How to run the shop (fast path, ~1 h per release):** unchanged from handoff 4 — commit WIP, `git worktree add --detach $SP/gate HEAD`,
`npm test; npm run scenes; npm run fairness` there in the background; meanwhile page drives one section at a time with the FULL log
kept (`node tools/ui-drive.js --only X > $SP/drives/X.log`; a `| tail -4` hides the PASS/FAIL lines). Ship: `git push origin <sha>:main`,
`node tools/supabase-deploy.js --dry-run` then for real, commit DEPLOYED.json, `node tools/supabase-bundle.js --check`, `node tools/livecheck.js`.

**OPEN ITEMS (carried):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch`
for hero seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the
sideboard screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities
are refused at turn start (only fai and lyath had their paying face driven); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture
on flow screens; a play.html livecheck; Gravy's arena allies overlap the "Action phase" pill at 375x548; the chooser hides on a
mat page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's card flies to the
chain rect on leave (gear); the trainer's phantasm-pop path is undrilled. **S** the simultaneous KO (CR 4.5.4a), C4's form strip
(Q19), the "judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x; the AI's `pend.total` incoming (above).

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip;
sudden death when both clocks < 30 s (M16, back burner).
