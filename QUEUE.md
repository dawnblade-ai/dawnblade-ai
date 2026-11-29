# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9x9EoVAFjod7a9BTree, 2026-11-29, at v7.25)

**SHIPPED v7.25: THE MAT PAGES** (`docs/crescendo/MAT.md` rev 2, `SCREENS-MAT.md`; the CRESCENDO README's Next and
session log are current). play.html is three pages under a fixed bout: YOUR BOARD | THE TABLE (unchanged) | THEIR
BOARD. Each board is the WC-coverage camera's half: the classic 3×7 layout, cards sideways facing their owner, theirs
turned 180°; every card, the hero included, opens the inspect sheet; the piles open a browser. The user's words were
"swipe left to see the left side of the table, swipe right to see the right"; the build reads that as a natural pager
(drag right brings your board in from the left; ← and the left portrait do the same). `PAGES` is one constant if the
user meant the other direction. The user has not seen the pages yet.

**State:** live = **v7.25** on `main` (livecheck ALL PASS); function v7.25 stamped (`DEPLOYED.json`). **WIRE_V 50**,
DATA_VER sage-v19, 17 heroes. SQL unchanged. No engine change: `npm run play '' '' 3` byte-identical to v7.24.
**WORKERS: NONE.** Gate: `npm test` 4799 / fail 0 / skipped 5; scenes, fairness, chaos (engine, UI with swipes), flow,
circuit and `ui-drive` (both engines × 4 viewports, mat section twice) clean.

**What the merge taught (in the README's session log):** a new stylesheet must scope its rules (`mat.css`'s bare
`.mn`/`.mh` reached the menu sheets; now held by `test/ui-sync.test.js`); a press on the announcer's scrim is a skip,
so a page drive must land live AI beats before it drags; headless WebKit's mouse moves take 10–140 ms each, so a
velocity check runs at the page's own clock (`flick` in `tools/ui-drive.js`).

**NEXT:** (1) the real iPhone on `…/play.html` (the user) — the mat pages, the swipe, the tall band; (2) REVIEW-3 with
real art on both engines, stills AND motion, the mat pages included — and decide whether a sideways drag on the
announcer's scrim should turn the page (today it skips the announcement); (3) the user's call on making play.html
the default (Q17) and porting classic-only features (Q18; the mats' hero card and pile browser cover part of "the
full hero sheet").

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw): unreachable in today's pool (no card text hits both
heroes); seat 0 is checked first in `judge.winCheck`; the fix spans the engine, `server/referee.js`, a SQL migration
(006 pins `(how = 'stalemate') = (winner is null)`) and the clients' result validators. **S** C4's form strip needs a
per-player recent-results field from the server (Q19). **S** WebKit T1 box-match flakes are NOT load-dependent: on a quiet machine v7.23 and v7.24 alike fail 1–3 of 4
viewports (4.2 px, or the turn medallion mid-pop at 14 px) with 56–57 texts where rest has 54 — the settle captures
while an announcement is still on screen; make `tools/ui-drive.js`'s T1 settle wait for the announcer's queue (v7.25's
two full runs passed all 4). Standing:
the AI tick's worst ~400 ms at 4x (Sharp bound; in the Worker it never blocks the page); **H** the coach loses slow
attrition games to the Dummy; Chromium file:// loses the stored Ranked choice on some reloads (the flow drive notes it).

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q21–Q28 the mat pages, in MAT.md rev 2, applied in v7.25; Q17 default flip ASKED; Q18 default: rejoin and the hero sheet
first; Q19 not yet; Q20 applied), SCREENS-CIRCUIT.md Q1–Q20.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread: Sonnet teams with disjoint file sets in their own
worktrees (`isolation: worktree`; they branch from main, so release first); read each report's "workaround" and
"exempted" lines before merging; gate in a CLEAN `git worktree` of the release commit; `npm run play '' '' 3`
compared byte-for-byte across releases; `tools/ui-drive.js` whole runs longer than a 10-minute foreground call — run it
in the background.
