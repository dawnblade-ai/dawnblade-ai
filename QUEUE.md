# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9x9p7ibrAAcQj7dXuSq, 2026-11-28, at v7.24)

**THE USER'S DIRECTION (2026-11-27/28): CRESCENDO — the release UI** ("establish the framework that will elevate this
to a timeless addicting competitive game"; "out with the old, in with the new — push push push"). Its own handoff is
**`docs/crescendo/README.md` on main**: START THERE ("Next" and Q17–Q20).

**SHIPPED THIS CEO: v7.24** — REVIEW-2 lands (24 of 25; three Sonnet teams table · flow+pad · circuit, each designing
its mockup then building, in its own worktree). CEO at merge: **life floors at 0** where the game ends (CR 2.5.3e;
`judge.winCheck` and the trainer's three sites; self-play byte-identical over 816 games); **a phone seated as seat 1**
was told seat 0's result, pad columns and first player at networked tables — fixed in `ui/app.js` (`rel`), drilled;
one rule for a win run (`circuit.curRun`); HIT FOR kept UNDER life (BRIEF 2); a builder's CSS overlay of another
file's text reverted. A read-only scout audited classic-vs-play.html parity (README Next 2).

**State:** live = **v7.24** on `main` (livecheck ALL PASS); function v7.24 stamped. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. SQL
unchanged. **WORKERS: NONE.**

**NEXT:** (1) **The real iPhone** on `play.html` (the user). (2) **The user's call: make play.html the default** (Q17;
"Classic board" stays one tap away) and, per classic-only feature, port or leave (Q18: rejoin after a drop, the full
hero sheet, the judge's third-device table, Trophies, the Judge's quiz, rename). (3) **REVIEW-3**: a reviewer with real
art on both engines, stills and motion — no reviewer has seen v7.24's fixes.

**NEW ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw): unreachable in today's pool (no card text hits both
heroes); seat 0 is checked first in `judge.winCheck`; the fix spans the engine, `server/referee.js`, a SQL migration
(006 pins `(how = 'stalemate') = (winner is null)`) and the clients' result validators. **S** C4's form strip needs a
per-player recent-results field from the server (Q19). **S** WebKit T1 box-match flakes are NOT load-dependent: on a quiet machine v7.23 and v7.24 alike fail 1–3 of 4
viewports (4.2 px, or the turn medallion mid-pop at 14 px) with 56–57 texts where rest has 54 — the settle captures
while an announcement is still on screen; make `tools/ui-drive.js`'s T1 settle wait for the announcer's queue. Standing:
the AI tick's worst ~400 ms at 4x (Sharp bound; in the Worker it never blocks the page); **H** the coach loses slow
attrition games to the Dummy; Chromium file:// loses the stored Ranked choice on some reloads (the flow drive notes it).

**NEEDS A RULING (defaults standing):** README Q1–Q20 (Q17 default flip ASKED; Q18 default: rejoin and the hero sheet
first; Q19 not yet; Q20 applied), SCREENS-CIRCUIT.md Q1–Q20.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread: Sonnet teams with disjoint file sets in their own
worktrees (`isolation: worktree`; they branch from main, so release first); read each report's "workaround" and
"exempted" lines before merging; gate in a CLEAN `git worktree` of the release commit; `npm run play '' '' 3`
compared byte-for-byte across releases; `tools/ui-drive.js` whole runs longer than a 10-minute foreground call — run it
in the background.
