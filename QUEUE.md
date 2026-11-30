# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xALLuEAwHyNSZ6qRjN, 2026-11-30, at v7.32)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The user also sends notes in the chat that opens a session: those
are the work list too. **A report's triage recipe (J6 taught it):** `show` → `replay` (lands on the board?) → ask the
judge (`legal`) the move the tester expected: null = a SCREEN bug (ui/), a reason = an ENGINE question. To see it on the
real page, feed the AI seat the report's recorded moves (an init script wrapping `DawnSparring.act`, indexed by
`session.replay().actions.length`; side calls to the policy, like the hero's call, must not advance it).

**SHIPPED v7.31 — the user's note and the first tester report** (CHANGELOG v7.31, LESSONS v7.31):
1. "The pitch reordering needs to happen at the end step and only then — check the rules." CONFIRMED by the CR: 4.4.1 "Players
   do not get priority during the End Phase"; 4.4.3c "Each player puts all cards in their pitch zone … on the bottom of their
   deck in any order. … hidden information." The judge now ASKS at (c) (after the arsenal, turn-player first): game key
   `pitchFor`, `waitingOn` returns it, everything else refused for both seats; `pitchOrder` refused anywhere else. Only a side
   carrying `askPitch` is asked (`newMatch({askPitch})`: the page's person at an AI table, both seats at server / two-phone
   tables), and only when its zone holds 2+ cards that are not all one card. AI seats, self-play and drills are unasked (pitched
   order, as before v7.30). Policy answer `pitchKeep` (pitched order). play.html: "Pitch order?" + a numbered sheet with ‹ › and
   Done, opened by itself, not dismissable; the mat's pitch pile is now look-only. Classic board: auto-answers the pitched
   order. `?pitch=0` deals the person unasked (the drives' state sections use it). WIRE_V 51 → 52; replay recipes carry
   `askPitch` (a v7.30 report replays unasked; its hash differs only by the new side field).
2. **J6** (Kayo v Viserai): "Rally the Coast Guard's instant ability should be active". The judge allowed it; play.html drew the
   declared blocker in the WALL, which only inspected. A wall card of yours whose hand ability is legal now lights, a tap
   selects it, the primary reads "Activate …" (then the discard sheet). Proven on the real page by replaying J6 move for move.
   J6 marked fixed. Inbox at handoff: no open report.

**SHIPPED v7.32 — J7** ("Seems like we may have lost the ability to side board"). True since v7.27: play.html dealt the person
the default board everywhere (README Q14 had parked the loadout). The sit-down's **Deck** button now opens a sideboard
(`ui/loadout.js` + `ui/loadout.css`): equipment tiles (tap wear/off, hold read) and deck rows (tap cuts a copy, floor 40),
Reset, Done. Saved per hero under the CLASSIC key `dawnblade.loadout.<hero>` ({gearIdx, cuts}), so both pages share it; worn
at AI / Dummy / server / two-phone tables (`session.savedBoard`), NOT at the Daily (`loadout=default`). New engine body
`build.boardFor` makes any board legal for its deck (slot rules replayed, quivers last; cuts ≤ printed; floor `DECK_FLOOR`);
`boardFor(null)` = the default board exactly. The replay recipe carries the board. J7 marked fixed.

**State:** live = **v7.32** on `main`; function v7.32 stamped. WIRE_V 52, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Gate (clean worktree, v7.32): `npm test` 4848 / pass 4843 / fail 0 / skipped 5; v7.31's: scenes 107/0; fairness clean; chaos 289 games
clean (both seats now asked their pitch order there, ~3 asks a game); ui-drive EVERY section PASS on Chromium and WebKit (WebKit rerun alone: its browser process died once while
other pages ran beside it — run WebKit drives with nothing else on the CPU); v7.32 re-ran PLAY both engines PASS; ui-flow-drive 132
PASS both engines (v7.31 and v7.32); ui-chaos Chromium 15 games CLEAN, 0 refused taps; livecheck ALL PASS for both releases. NOT run: the self-play
ladder (the policy change is reachable only when asked, which self-play never is), trainchaos (the trainer is untouched).
WebKit: this container had none; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js
install webkit` (+ `install-deps webkit`) installs it in ~1 min. Page deps: `npm install --prefix $SP/pagedeps` (tools/page.js
header + htm@3.1.1), then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**NEXT:** (1) the inbox and the user's next notes; (2) still unconfirmed from v7.30: the purple two-tap Pass shows only
where passing wastes the action point (not off-turn, not in the reaction step); (3) REVIEW-4's open items
(`docs/crescendo/REVIEW-4.md`): #3 the name-plate over the zone tag, #5 the bare resting centre (watermark cheap; the gear
strip needs a ruling), #6 the opponent's chain card off centre, #7 ANY BLOCKS? crowding the arena, #8 the mat page's bottom
row at the screen edge, #11 F4's roll banner over the face (#12, the Speed row's glyph, DONE in v7.31: a gauge) — each moves a box the drives pin
to a mockup: change the mockup with it; (4) the phone's BACK gesture on flow screens leaves play.html; (5) a play.html
livecheck; (6) Q18's classic-only features if asked.

**OPEN ITEMS:** **S** the referee trusts a sent board's legality (`lobby.js` checks shape only; `build.boardFor` could run in
`buildMatch` for hero seats — safe now that it is order-robust); a sideboard edit made while a networked lobby already sent
its board applies from the next game. **UI** the sideboard screen has no mockup / box-match drive yet (driven by hand: 393x660
Chromium, 375x548 WebKit, every control ≥ 44 px, no h-scroll); an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X to use its
ability" even when the cost discards ANOTHER card (Rally); a pitch-order setting ("always keep the pitched order") if the
tester finds the end-of-turn sheet noisy (ask first). **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the
"judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three items, no workers). Gotcha: the full
ui-drive takes ~45 min for both engines; a section that ends a turn must answer (or skip, `pitch=0`) the pitch sheet.
