# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 23 — CEO session_013xG9xCgNDJX7ZytHw2jjjV, 2026-12-07, at v7.54)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11–M12 rows), `docs/ALPHA.md` §6, LESSONS.md's last TWO entries on main
("M11 (handoff 22)", "M11 (handoff 23)"), and the two grids' (`MATCHUPS.md`, `MATCHUPS-SHARP.md`) top tables.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 23 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 23, light, a tool + docs on main, no APP_VER bump): M11 CLOSED.** `tools/card-fate.js <hero> "<card>"
<seeds>`: where every drawn copy went (played / pitched / blocked / arsenal / held) and when it was legal. Viserai BW's Runechant
of Lust: 79 played, 85 pitched, but 73 of 96 pitches had no other card of pitch 2+ left (the rest: its twin Runechant of Sloth):
a resource-starved DECK. Boltyn's Valiant Thrust: legal 161 turns, charged on 14 (played 6); Courageous Steelhand played 74/154:
the charge shortage again (DECK). Scar Tissue (item 3 of handoff 22) skipped — v7.54 already fixed the dagger swing.
**THE WORK (next): M12, recommended boards** (`docs/ALPHA.md` §6; `build.boardFor(h, d, db, b)` reads a board as `cuts`, whole
copies of a list entry, never below `build.DECK_FLOOR` = 40; keys `board.<hero>.<foe>.<1st|2nd>` in `ui/loadout.js`).
1. Spec first, small: read `boardFor` and `ui/loadout.js`'s recommended slot (drawn empty); write the data shape for
   `data/boards.js` (generated, never authored — a `tools/` writer, like `pin-pool.js`) and one drill that loads it.
2. Candidate cuts per hero from evidence: `MATCHUPS.md`'s idle line + `tools/card-fate.js`. A cut wins only measured: the A/B
   recipe below with the board as the variable (hero vs the field, 12 seeds), Steady AND Sharp. Start with the four
   leads: Gravy's allies, Boltyn (Duty Bound Blitz / Valiant Thrust), Kayo's Wild Ride, Prism's Figment of Hope.
3. Per-foe / per-order boards only where the field board loses a cell by a margin several seeds hold (17x16x2 cells is
   too many to search blind: budget it before running).
4. Fill the slot in the UI; drive `tools/ui-drive.js --only <the sideboard section>` at 393x852. Ship with the full gate.
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot. With 4 cores, `xargs -P4` over (hero, variant) pairs: 51 runs (off + two
candidates) took ~25 min. Temporary env knobs read inside the gate let one snapshot run several candidates — strip them before shipping.
**Deck evidence for M12 (carried, MATCHUPS.md):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.54** on main. WIRE_V 54, DATA_VER sage-v19 (unchanged). Gate on v7.54: npm test fail 0 skipped 5, scenes, fairness, chaos clean, ladder 816 games 0 refusals/violations/stalls; livecheck ALL PASS; server v7.54 deployed.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps (trainchaos and livecheck need them): `npm install --prefix
$SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0
@fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.

**SMALL ITEMS (v7.42, carried):** F3 back after a Multiplayer pick returns to the FULL Ways list (`go` clears `multi`). The F1 mockup
does not draw the WHO chip (not compared). `sel`'s default foe is the URL/last foe, or a fresh draw on a bare `?screen=sel`. The
campaign counts only Sharp; a Steady game (`?search=0`) never greens a half.

**OPEN ITEMS (carried; pick up only where M8 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
