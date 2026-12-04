# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 4 — CEO session_013xG9xCAXMgTJPFKXwj7kks, 2026-12-04, at v7.38)

**READ ONLY THIS SECTION + `ALPHA-TIMELINE.md`.** Everything older is in QUEUE-ARCHIVE.md (grep, never read whole). Specs on main:
`docs/ALPHA.md` (§8 = the M6 table), `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat
milestones; `show` writes `report-J*.json` into the cwd — pass `--out $SP`, never commit one).

**SHIPPED THIS THREAD — v7.38 = M5 ✅ (all live; function redeployed + stamped, DEPLOYED.json):** J30 J24 J31 J13 J14 + the
user's ruling "every consequential decision holds ≥ 1 s" + reorder arrows + opp hand-count lag + JUDGE box vs iOS keyboard.
Details: CHANGELOG v7.38. The two readers to know: **`judge.linkNow(g)`** `{power, wall, vals, n}` (the damage step's own
`wallTally` + `linkPumps` on a copy = what the board's "Hit for" shows) and **`judge.defValueNow(g, seat, uid)`** (a blocker's
live value). CLAUDE.md got one line saying the board reads only these. Reports marked fixed: J30 J31 J24 J13 J14.

**THIS HANDOFF = M6 THE SWEEP (ALPHA §8), then M7.** Work the §8 rows in this order (cheapest, most player-visible first):
1. **J24 row, "printed vs live"** — started: the stage's attack-card stamp now shows `linkNow.power` (v7.38). Census every other
   number the screen draws against its engine reader: hand cost after reductions, arsenal power (`judge.arsenalPower`), ally
   life, the mat pages' gear defence, hand-card power under a pump.
2. **J13 / stale board row** — the hand-count lag was the AI's mid-payment cards (fixed); also grep the announcer's holds
   (`RT.holds`) for anything else drawn from a held copy.
3. **J22/J27 row** — an `invariants.js` check: after the chain closes nothing is left on `blockH/blockG`.
4. **J28 row** — grep ops that take cards without a prompt (`slice(-`, `[0]` picks): "at random" stays random, else the owner picks.
5. **J23 row** (auto-pitch paths when a person holds the seat), **J19 row** (every legal action kind reachable by a visible
   control — a `promptctl`-style drill over `J.moves`), **J10 row** (box drive: every primary/back in the bottom thumb zone on
   every flow screen), **J11/J21 row** (a census: each feed-line kind has an announcer beat).
Then **M7** (menus + identity + THE FIELD; the queue's Find an opponent becomes a 2 s channel there).

**WATCH-OUTS (measured this thread):**
- **File caps: `ui/flow.js` 61.4 KB of 61,440 (FULL), `ui/table.js` 59.3 KB** (`test/ui-sync.test.js`, 60 KiB each). M7 grows
  flow.js: FIRST split the F8 menu (+ JUDGE!! report + concede) into `ui/menu.js` (a play.html `<script>`, ui-sync load order).
  table.js next: move `model()` or the ctx readers out.
- The AI still reads `pend.total` for incoming (`sparring.js` ~515/659/673/1877): it ignores standing grants and reaction pumps
  that `linkNow` sees. H-item for M11 (SPX-gate + A/B before changing).
- The iOS keyboard fix (`--vt` from `visualViewport.offsetTop`, `ui/boot.js`) is undriven on a real iPhone: ask the tester.
- Prompt sheets: `ui/sheets.js` sets `hold` 1000 on the answering primary/secondary; `.sh-btn` channel CSS lives in table.css
  (sheets.css must carry no CSS motion — `test/ui-prompts.test.js`).

**Still waiting on the user:** J11 J21 (v7.34 announcements, confirm they read well); J29 (AI-vs-AI win rate per matchup) = M10
(+ maybe a column on THE FIELD, M7); J8 = M8; J17 = M7.

**State:** live = **v7.38** on `main`; function v7.38 deployed (version 224) and stamped; livecheck ALL PASS. WIRE_V 53, DATA_VER sage-v19, 17 heroes.
**WORKERS: NONE.** Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
WebKit: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`.

**How to run the shop (fast path, ~1 h per release):** inline, no workers. Commit WIP, then `git worktree add --detach $SP/gate
HEAD` and run `npm test; npm run scenes; npm run fairness` there in the background (~25 min on 4 cores); meanwhile run the page
drives `for o in t1 states states2 states3 states4 targets channel mat play; do node tools/ui-drive.js --only $o; done` (both
engines) — never edit ui/ while a drive runs. Engine change → `node tools/chaos.js`. Ship: `git push origin <sha>:main`,
`node tools/supabase-deploy.js --dry-run` then for real, commit DEPLOYED.json, `node tools/supabase-bundle.js --check`,
`node tools/livecheck.js` after Pages rebuilds. Gotchas: the ui-director drills pin MOTION.md's numbers; a T-mockup box-match
must be redrawn when a screen's layout changes on purpose (T6 was, this thread).

**OPEN ITEMS (carried, unchanged):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch`
for hero seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the
sideboard screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities
are refused at turn start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads
"Discard X to use its ability" even when the cost discards ANOTHER card (Rally); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture
on flow screens; a play.html livecheck; Gravy's arena allies overlap the "Action phase" pill at 375x548; the chooser hides on a
mat page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's card flies to the
chain rect on leave (gear); the trainer's phantasm-pop path is undrilled. **S** the simultaneous KO (CR 4.5.4a), C4's form strip
(Q19), the "judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x; the AI's `pend.total` incoming (above).

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip;
sudden death when both clocks < 30 s (M16, back burner).
