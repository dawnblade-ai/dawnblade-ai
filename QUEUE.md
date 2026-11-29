# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xBQREgNsJWR6SX2hg8, 2026-11-29, at v7.24)

**THE USER'S DIRECTION (2026-11-29): THE MAT PAGES.** After reviewing the v7.24 table: "The armor needs to be arranged
in the classic layout, as do deck, pitch and discard. For this reason [I] think we should make a new system. If you
swipe left you will see your board laid out in the classic order - and if you swipe right you will see your
opponent. This allows you to inspect each card on their board easier including the hero card." **The user said they
will NOT reply in this thread**, so the defaults (Q21–Q25) stand. CRESCENDO is still the mission (release UI).

**THE PLAN: `docs/crescendo/MAT.md`** (on the branch `claude/card-table-layout-redesign-zx4n31`, which is main + docs
only; merge it into your working branch first, and it reaches main with the v7.25 release). It covers the classic
grid from CR v2.4.0's layout text (equipment plus-shape on the left; weapon · hero · weapon with the arsenal below;
graveyard · pitch · deck · banished on the right; arena cells for permanents), the pager (THEIR BOARD | TABLE | YOUR
BOARD; only the plain turns, while the bout, hand and hub stay; mat pages are for reading; the table comes back when a
decision opens; back gestures never drop a live game), and the traps (the director's `data-uid` resolver and the
drives' `data-b` names must never hit an offscreen copy).
**Steps:** (1) one Sonnet designer writes SCREENS-MAT.md and mockups M1–M6, box-checked in Chromium + WebKit at 4 sizes;
(2) two Sonnet builders in their own worktrees: A the mat (`ui/mat.js`, `ui/mat.css`, the pile browser in `panels.js`,
`test/ui-mat.test.js`) and B the pager (`table.js`/`app.js`/`director.js`, `ui-drive` + `ui-chaos` swipe drives); (3) the
CEO merges and gates in a clean worktree, then releases **v7.25** (`npm run play` byte-identical, since there's no
engine change), with livecheck and supabase-deploy; (4) the lane echoes the mat's left-to-right order (Q24); (5)
REVIEW-3, now with the mat pages. Worker worktrees branch from main, which won't have MAT.md until it is
merged: push the docs to main first (docs only), or paste MAT.md into the worker's prompt.

**State:** live = **v7.24** on `main` (livecheck ALL PASS); function v7.24 stamped. **WIRE_V 50**, DATA_VER sage-v19,
17 heroes. SQL unchanged. **WORKERS: NONE.** This session planned only.

**AFTER THE MAT PAGES (from the v7.24 handoff, unchanged):** the real iPhone on `play.html` (the user); the user's
call on making play.html the default (Q17) and porting classic-only features (Q18; the mat pages' hero card and pile
browser cover part of "the full hero sheet"); REVIEW-3.

**NEW ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw): unreachable in today's pool (no card text hits both
heroes); seat 0 is checked first in `judge.winCheck`; the fix spans the engine, `server/referee.js`, a SQL migration
(006 pins `(how = 'stalemate') = (winner is null)`) and the clients' result validators. **S** C4's form strip needs a
per-player recent-results field from the server (Q19). **S** WebKit T1 box-match flakes are NOT load-dependent: on a quiet machine v7.23 and v7.24 alike fail 1–3 of 4
viewports (4.2 px, or the turn medallion mid-pop at 14 px) with 56–57 texts where rest has 54 — the settle captures
while an announcement is still on screen; make `tools/ui-drive.js`'s T1 settle wait for the announcer's queue. Standing:
the AI tick's worst ~400 ms at 4x (Sharp bound; in the Worker it never blocks the page); **H** the coach loses slow
attrition games to the Dummy; Chromium file:// loses the stored Ranked choice on some reloads (the flow drive notes it).

**NEEDS A RULING (defaults standing):** README Q1–Q25 (Q21–Q25 the mat pages, in MAT.md; Q17 default flip ASKED; Q18 default: rejoin and the hero sheet
first; Q19 not yet; Q20 applied), SCREENS-CIRCUIT.md Q1–Q20.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread: Sonnet teams with disjoint file sets in their own
worktrees (`isolation: worktree`; they branch from main, so release first); read each report's "workaround" and
"exempted" lines before merging; gate in a CLEAN `git worktree` of the release commit; `npm run play '' '' 3`
compared byte-for-byte across releases; `tools/ui-drive.js` whole runs longer than a 10-minute foreground call — run it
in the background.
