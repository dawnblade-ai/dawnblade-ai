# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9x9UvZQKus55Hoo8bjs, 2026-11-29, at v7.26)

**FIRST, EVERY SESSION: READ THE JUDGE'S INBOX.** The user is starting to test and asked that JUDGE!! reports go straight
to the database for us to read. v7.26 does that: `node tools/reports.js` lists the open reports, `show J<n>` prints one
(note, kind, invariants, events, the feed's tail; the whole JSON to a file), `replay J<n>` deals and plays a play.html
report again onto its reported board (wire.hash), `mark J<n> seen|fixed|wontfix|dup "words"` triages. Fix what the
reports show before new work; mark `fixed` with the release ("v7.27: …"). J5 is the release smoke test (wontfix).
The inbox: `public.reports` (`server/supabase/013_reports.sql`, run on the project), written only by the function's
`report` op; 120/hour and 5000 open caps. A classic-board report has no replay (the trainer keeps no action log).

**SHIPPED v7.26:** JUDGE!! → the inbox on both pages (kind chips, the reference `J<n>` shown, honest failure words +
the file; play.html's menu row says when "the judge noticed" an AI refusal, a stall or an invariant error); report v3
(`kind page client replay hash events`, `report.fit` under the 200 KB cap). Three Sonnet teams: REJOIN on play.html
(`SCREENS-REJOIN.md`), the HERO SHEET (`SCREENS-HERO.md`, `ui/hero.js`, tap a hero on a mat page), REVIEW-3
(`REVIEW-3.md`: 12 items, #1 the 320-wide table and #2 the scrim drag turns the page FIXED; the WebKit T1 settle flake FIXED).

**State:** live = **v7.26** on `main` (livecheck ALL PASS); function v7.26 stamped (`DEPLOYED.json`, version 204).
**WIRE_V 50**, DATA_VER sage-v19, 17 heroes. SQL: 013 run. No rules change. **WORKERS: NONE.**
Gate (clean worktree of 586f393): `npm test` 4819 / fail 0 / skipped 5; scenes 107/0; fairness 0; flow drive and
`tools/ui-hero-drive.js` both engines PASS; `tools/judge-drive.js` ALL PASS (both pages; a page-sent report replays
onto its own hash); Babel blocks compile. NOT run this release: `tools/ui-drive.js` whole (REVIEW-3 ran t1/mat/states
on both engines), chaos/trainchaos (no engine or trainer-rule change).

**NEXT:** (1) the inbox, every session; (2) the real iPhone (the user): mat pages, swipe, rejoin, the hero sheet, JUDGE!!
Send; (3) REVIEW-3's open items #3–#12 (each names its owner file); F3's peek → the hero sheet needs a flow-3 mockup
change first; (4) the user's call on making play.html the default (Q17) — of Q18's list only the hub, Trophies, the
Judge's quiz and a general rename remain classic-only.

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven (no way to provoke an AI refusal on the real page); a two-phone room page reload is not rejoinable (a room
keeps no key). **H** the coach loses slow attrition games to the Dummy. The AI tick's worst ~400 ms at 4x (in the Worker).
Chromium file:// can lose a stored key across a reload (the rejoin drive reseeds it and says so; WebKit is strict).

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q17 default flip ASKED; Q18: rejoin + hero sheet PORTED),
SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6 (design questions).

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams with disjoint file sets in worktrees (`isolation:
worktree`; they branch from main); read each report's "workaround" and "exempted" lines before merging; gate in a CLEAN
`git worktree` of the release commit; a new body in an engine file can duplicate another drill's sabotage anchor
(v7.26) — run the full `npm test`, not only `quick`, before merging teams.
