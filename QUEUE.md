# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xBGuYw9qn5AYFwaQN1, 2026-11-29, at v7.28)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work; mark `fixed` with the release. The inbox was EMPTY at v7.28 (J5 =
the v7.26 smoke test, wontfix).

**SHIPPED v7.28 — the user's opening four (all play.html; CHANGELOG has the detail):**
1. **Announcements linger ≥ 1 s** at Standard (`ui/director.js` `LINGER`: every slab + the turn banner, never under it even
   in the accelerated queue). The real cause was pacing: the AI ticked every ~2 s while each play queued ~4 s of beats, so
   the queue backed up and halved every hold. Now the AI's tick also waits for the director to drain (`session.holdWhile`,
   human pace only, ≤ 6 s a tick). Quick/Instant keep their numbers.
2. **The centre is the ARENA.** Equipment, deck, graveyard, pitch left the table page (mat pages only). The lane's box
   (same size: every other box unchanged) shows each side's permanents: tokens ×N, each ally alone with its life
   (`game.allyLife`); yours act on a tap (`judge.boardAttackOf/boardAbilityOf`). Flights to piles go to
   `[data-anchor=<who>-zones]`. Declared equipment now stands in the WALL.
3. **The hand rail holds every route** the classic `railPlays` had: arsenal, weapon swings, equipment abilities, hero
   ability, grave/banish plays (only when legal), blockable equipment in the defend step; brass zone tags. A pitched card
   stays in the rail marked PITCHED (tap to unpitch). The arsenal step's drop slot is gone (the primary sets it).
4. **Green primary** (End turn / Pass / No block / No arsenal) when `judge.moves` lists nothing else.
SCREENS-TABLE.md and MOTION.md open with a v7.28 override box; the table mockups lost their lanes for an empty arena box.

**State:** live = **v7.28** on `main` (livecheck ALL PASS, once Pages caught up); function v7.28 stamped (`DEPLOYED.json`,
version 208). WIRE_V 50, DATA_VER sage-v19, 17 heroes; no engine, wire or rules change. **WORKERS: NONE.**
Gate: `npm test` 4825 / fail 0 / skipped 5; `tools/ui-drive.js` EVERY section (t1 states states2 states3 states4 mat play)
PASS on Chromium AND WebKit at 4 viewports; `tools/ui-chaos.js` Chromium 19 games CLEAN (0 refused taps). NOT run (no
engine/trainer change): scenes, fairness, engine chaos, trainchaos, the self-play ladder, ui-flow-drive (no flow file changed).

**Watch in the tester's reports:** an AI turn is slower at Standard now (by design: the AI waits on the announcer). If it
reads too slow, the knobs are `LINGER`, `BUSY_CAP` and the Speed setting. The rail can grow long (hand + arsenal + weapon
+ 1–3 abilities + hero): it scrolls. The resting centre is a large empty stage when the chain is empty (REVIEW-3 #5).

**NEXT:** (1) the inbox, every session; (2) a play.html livecheck (today's drives the classic lobby only); (3) REVIEW-3's
open items #3–#12 (`docs/crescendo/REVIEW-3.md`; #5's empty stage grew in v7.28); (4) Q18's four classic-only features if
the tester asks; (5) F3's peek → the hero sheet (needs a flow-3 mockup change first).

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven; a two-phone room page reload is not rejoinable (a room keeps no key); the arena's ally life badge is not
driven on the real page (Gravy Bones' allies checked by hand). **H** the coach loses slow attrition games to the Dummy.
The AI tick's worst ~400 ms at 4x (in the Worker). Chromium file:// can lose a stored key across a reload.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams with disjoint file sets in worktrees (`isolation:
worktree`; they branch from main); read each report's "workaround" and "exempted" lines before merging; gate in a CLEAN
`git worktree` of the release commit; a new body in an engine file can duplicate another drill's sabotage anchor
(v7.26) — run the full `npm test`, not only `quick`, before merging teams.
