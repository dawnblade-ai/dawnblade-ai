# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 15 — CEO session_013xG9xCYqH9jCbcDsvXrVnT, 2026-12-06, at v7.49)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), `MATCHUPS.md`'s top on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–14), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.49 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 (M10 shipped: `MATCHUPS.md` answers it — mark it `fixed` with a pointer once the
user has seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the
Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.48 + v7.49 (CHANGELOG top). M10 ✅ v7.48:** `node tools/matchups.js [A] [B] [seeds] [--write] [--json f]
[--sharp]` (`npm run matchups`): the grid, both turn orders, per cell win rate + WHY (damage by kind, reactions played/stranded,
over-blocks, lethal under-blocks checked against `judge.legal`, pitch-starved turns, cards drawn and not used), a PILOT/DECK/VARIANCE
heuristic per lopsided cell. GENERATED: `MATCHUPS.md` (`'' '' 4 --write`, ~2 min) and `MATCHUPS-SHARP.md` (`'' '' 1 --sharp --write`,
~4 min). Drill: `test/matchups.test.js`. **Two AI fixes from its evidence, each A/B'd per seat (12 seeds, 192 games a seat):**
SPXLETHAL v7.48 (the wall counts the foe's reach +1: Bravo died at 1 life holding four blockers; -2 wins over 17 seats = noise, lethal
under-blocks 34 -> 25; a reach of 2 cost 20 wins) and **SPXRXPLAN v7.49** (the hand stays home when a payable defence reaction stops
the leak alone, `judge.drCoverNow`: +42 wins over 17 seats, none down — Iyslander +14, Bravo +13, Blaze +7; over-blocks 237 -> 96).
**The A/B recipe that worked:** a script looping the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`,
grepping the hero's count off `^WINS`, run from a `git worktree` snapshot (never sabotage the live tree while it runs); ~20 min.

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd as above, then the ladder; measure with `matchups.js --json` before/after):
1. **The rest of the lethal under-blocks** (25 / 256 for Bravo, Blaze, Lyath, Boltyn at v7.48): sample them and split by cause — a
   pump over +1, arcane after the wall, a reaction the defender could not pay.
2. **The ALPHA M11 list:** over-block to deny a likely reaction (Sharp's one determinization); withhold a planned reaction once the
   block beats it; vs arcane hold blues for Nullrune/Arcane Barrier. A `CALL_WHY` key each.
3. **Read MATCHUPS.md against MATCHUPS-SHARP.md:** at v7.48 Iyslander (41% -> 78%) and Bravo (41% -> 75%) climbed under Sharp
   (pilot-limited under Steady; v7.49 already moved both), Prism fell 82% -> 59%. Sharp's grid is 1 seed (16 games a hero): rerun at
   2-3 seeds (`'' '' 3 --sharp`, ~12 min) before trusting a single hero's number.
**Deck evidence for M12 (from MATCHUPS.md's last section):** Gravy's allies sit idle 58–84% (Limpit, Cutty Shark, Barnacle — pilot or
deck? read why `act` passes them); Boltyn's Duty Bound Blitz is stuck in hand 22%; Kayo's Wild Ride idle 67%; Prism's Figment of Hope 62%.
**Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band and SINGLE PLAYER both open the select;
F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small (carried):** the deck peek on the select; the
Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's board per matchup.

**State:** live = **v7.49** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.49): npm test pass 4929 / fail 0 / skipped 5 · scenes clean · fairness clean · chaos clean (289) · trainchaos CLEAN (18) ·
ladder `'' '' 3` 816 games, 0 refusals / 0 violations / 0 stalls (3 draws) · Sharp decision time unchanged · livecheck ALL PASS ·
function v246 stamped. Not re-run (no UI change since v7.47): the page drives. Two census pins moved on purpose (explain: `grantKeep`
out of reach; keycensus: `drxBarred` on judge's one-board list) — each with its reason in the test.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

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
