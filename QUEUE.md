# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 25 — CEO session_013xG9xBEQjLZwu3wnH4Buqs, 2026-12-07, at v7.56)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, LESSONS.md's last two entries on main ("M12 (v7.55)", "M12 (v7.56)"),
and the header comment of `tools/boards.js`.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 25 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 25, v7.56 shipped): THE ONE-COPY SCREEN, AND THE FIRST BOARD.** `node tools/boards.js --screen <hero>
[--seeds 4] [--jobs 4]` (~5 min a hero at 4 jobs; the default plays once via `board-ab.js --part off|on`). Screened: blaze, kayo,
iyslander, azalea. **Azalea's board ships:** one Memorial Ground (2) + one Spire Sniping (2) out (47 -> 45): Steady +56/768 (blocks
17/5), Sharp +16/768 (13/9), positive on seeds 4-15 AND 16-27 under both pilots. Blaze/kayo leads regressed at fresh seeds;
iyslander had no positive line: all three are "The deck as printed" (`tried`). `--from` now pools replications, reads screen logs,
and keeps earlier `tried` on the same DATA_VER. **The confirm recipe that worked:** screen (seeds 0-3) -> top lines at 12 FRESH seeds
(`--s0 4`) Steady -> survivors Sharp + pairs of survivors Steady -> replicate the best on seeds 16-27 both pilots -> `--from $SP/*.log`.
A runner for parallel board-ab runs from a list file is trivial (`board-ab.js` takes the cut json as ONE argv: quote-safe only via
node `spawn`, not `xargs sh -c`). Signal shape: azalea's real leads were +10..+12 of 128 with blocks 3/0..4/0; noise leads were
under +8 with mixed blocks.
**THE WORK (next):**
1. Screen the remaining heroes over 40 by the most: dorinthea, fai, enigma, gravy, viseraibw (47), then the rest over 40
   (`node -e` over `W.DECKS`). Confirm per the recipe. Strong-lead heroes first; a hero with no +10 3/0 line can be marked printed.
2. Azalea: try a THIRD copy out on top of the pair (Take Aim (1) was +17 alone, but MG+SS+TA was +22 < pair's +36 Steady — rerun
   with seeds 16-27 before dropping it), and the other Memorial Ground / Spire Sniping pitches.
3. Re-measure every board after any re-pin or pilot change (`--check` flags a DATA_VER move only, not a pilot move).
4. Per-foe / per-order boards stay out until several field boards exist (`recommended` already reads `<foe>.<1st|2nd>` keys).
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (copy uncommitted tools in).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.56** on main. WIRE_V 54, DATA_VER sage-v19 (unchanged). Gate on v7.56: npm test fail 0 skipped 5, scenes,
fairness clean; sideboard drive PASS (chromium+webkit); chaos/ladder not rerun (no rules/AI change); livecheck ALL PASS; server v7.56 deployed.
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
