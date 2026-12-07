# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 16 — CEO session_013xG9xBM7Yx3BVRd1YSxjLm, 2026-12-07, at v7.51)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), CHANGELOG's top (v7.50, v7.51) and LESSONS.md's last entry
("M11 (v7.50–v7.51)") on main.** Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–15), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.51 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 (M10: `MATCHUPS.md` answers it — mark it `fixed` with a pointer once the user has
seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.50 + v7.51 (CHANGELOG top), both M11, both A/B'd per seat (12 seeds, 192 games a seat).**
- **The census tool:** `matchups.js`'s `observeGame(k0, k1, seed, first, sharp, onUnder)` hands each lethal under-block to `onUnder`
  (power at the defend step vs the close, every spare card, whether `judge.legal` would have taken it). `node tools/underblocks.js` (6 heroes
  x every foe x 2 seeds, ~40 s) — sample the misplay, then fix the cause (LESSONS' last entry; use the real leak power - wall, never
  `took`, which is capped at the life left).
- **SPXRXLIVE v7.50 (a bug):** `act` closed the reaction branch for BOTH seats once `pend.rxPump` was set, and `rxHold` read `pend.total`
  (the PLAYED power). The defender now meets a resolved pump at `judge.linkNow`; the attacker keeps its one-pump stop. +25 wins over 17
  seats (Enigma +10, Viserai +5, Dorinthea +4), Iyslander -3 = noise at 24 seeds. Census 34 -> 25. Drill `test/rxlive.test.js`.
- **SPXREACH v7.51:** `judge.foePumpOdds(view, seat)` reads the foe's unseen COMPOSITION (hand + deck + arsenal as one multiset; on a
  view, the real cards plus `unseen`); when the foe more likely than not holds a pump reaction, the wall's reach is their median, else +1.
  +6 wins, none down more than 1. Census 25 -> 16. Drill `test/reach.test.js`. It MUST be asked on the seat's view (`sparring.js`'s
  `seatView`, cached per state) — the first cut read the real state and broke "POLICY ON THE VIEW" (test/view.test.js).
- **Baselines moved:** with SPXRXLIVE on for every opponent, Arakni's own-seat wins fell 72 -> 55 and Dorinthea's 125 -> 111 (their pumps
  now get answered). Compare off/on in ONE run, never across runs.

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd by the recipe below, then the ladder):
1. **The 16 lethal under-blocks left** (`node tools/underblocks.js`, ~40 s: 14 after a pump with no defence reaction left, 2 with no pump):
   still mostly pumps after the wall where the odds stayed under 0.5 or the pump beat the median. Try REACH_ODDS 0.4 / the max pump
   (measure two values: a flat +2 cost 20 wins at v7.48).
2. **Arakni and Dorinthea after v7.50** — the pump decks lost ground to defenders that now answer. Over-pumping into a held defence
   reaction is the attacker's half: hold the pump until the defender has passed (or count the defender's `drCoverNow`-style odds).
3. **The ALPHA M11 list:** over-block to deny a likely reaction (Sharp's one determinization); vs arcane hold blues for Nullrune/Arcane
   Barrier. A `CALL_WHY` key each.
4. **Regenerate and read the grids:** `node tools/matchups.js '' '' 4 --write` (~2 min; MATCHUPS.md is still v7.49's) and
   `'' '' 3 --sharp --write` (~12 min) — Sharp's grid was 1 seed.
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot (~20 min). Never re-checkout a worktree a background run is using.
**Deck evidence for M12 (carried, MATCHUPS.md v7.49):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 22%; Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.

**State:** live = **v7.51** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.51): npm test pass 4935 / fail 0 / skipped 5 · scenes clean · fairness clean · chaos clean (0 findings) · trainchaos CLEAN (18) ·
ladder `'' '' 3` 816 games, 0 refusals / 0 violations / 0 stalls (2 draws) · livecheck ALL PASS (the first run, before Pages rebuilt,
failed on the version match: wait for the page to show the new APP_VER) · function v250 stamped.
Not re-run (no UI change since v7.47): the page drives. One census pin moved on purpose (keycensus: `rxPump` on judge's one-board list).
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
