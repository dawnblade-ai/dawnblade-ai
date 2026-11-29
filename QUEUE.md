# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9x9raHtDf49sKrMnCjN, 2026-11-29, at v7.27)

**PHASE: THE FIRST CLIENT IS TESTING (the user, from 2026-11-29, all week).** The user asked for a clean slate: "remove all
the artifacts of the past and release our freshly polished new vision". v7.27 is that release. From here the work is
driven by what the tester sends: **FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` ·
`mark J<n> seen|fixed|wontfix|dup "words"`). Fix what the reports show before any new work; mark `fixed` with the release.
J5 is the v7.26 smoke test (wontfix). The inbox was EMPTY at v7.27.

**SHIPPED v7.27 (Q17 ANSWERED: yes):** play.html is THE page. A plain visit to `index.html` (address, bookmark, Home
Screen icon) goes to play.html before Babel loads; play.html no longer links to the classic board (menu row and options
link removed; a failed deal offers Try again). The classic page answers only a query: `index.html?ui=classic` (and the
drives' `?title=0`) — it stays as the trainer / regression harness and the home of Q18's unported four (hub, Trophies,
the Judge's quiz, a general rename). NEVER link play.html to a bare `index.html` (it loops; `test/ui-sync.test.js` refuses it).
`tools/livecheck.js` opens `?ui=classic` (its two-phone lobby is the classic one).

**State:** live = **v7.27** on `main` (livecheck ALL PASS); function v7.27 stamped (`DEPLOYED.json`, version 206). WIRE_V 50, DATA_VER sage-v19, 17 heroes; no rules, wire or engine change. **WORKERS: NONE.**
Gate: `npm test` 4820 / fail 0 / skipped 5; Babel blocks compile; `tools/ui-flow-drive.js` (both engines; F8's mockup lost its Classic row, so the menu rows are now box-matched); a root-URL drive
(plain visit → play.html title; `?ui=classic` → the classic board; no page errors). NOT run (no engine/trainer change):
scenes, fairness, chaos, trainchaos, `tools/ui-drive.js` whole.

**NEXT:** (1) the inbox, every session — the tester's reports ARE the work list now; (2) a play.html livecheck (today's
livecheck drives the classic lobby only: a two-phone server game through play.html's own doors would prove the default
page live); (3) REVIEW-3's open items #3–#12 (`docs/crescendo/REVIEW-3.md`, each names its owner file); (4) Q18's four
classic-only features, if the tester asks for them; (5) F3's peek → the hero sheet (needs a flow-3 mockup change first).

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven; a two-phone room page reload is not rejoinable (a room keeps no key). **H** the coach loses slow attrition
games to the Dummy. The AI tick's worst ~400 ms at 4x (in the Worker). Chromium file:// can lose a stored key across a reload.

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q17 ANSWERED v7.27), SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams with disjoint file sets in worktrees (`isolation:
worktree`; they branch from main); read each report's "workaround" and "exempted" lines before merging; gate in a CLEAN
`git worktree` of the release commit; a new body in an engine file can duplicate another drill's sabotage anchor
(v7.26) — run the full `npm test`, not only `quick`, before merging teams.
