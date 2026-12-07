# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 26 — CEO session_013xG9xAD3772meH8hGqKhJE, 2026-12-07, at v7.57)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, LESSONS.md's last two entries on main ("M12 (v7.56)", "M12 (v7.57)"),
and the header comment of `tools/boards.js`.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 26 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 26, v7.57): THE SECOND BOARD (FAI).** Screened dorinthea (best +1), fai, enigma, gravy (+6),
viseraibw (+8): dorinthea/gravy/viseraibw printed. **Fai ships: one Arcane Polarity (1) out** — Steady +42/768 (15/7), Sharp
+33/768 (15/8), positive on all four runs. **Enigma printed:** Big Blue Sky / Astral Etchings (1) gained Steady at 24 seeds
but lost Sharp at seeds 16-27 (-1, -9); pair -14. `boards.js` now VETOES a cut on any losing run (seed range x pilot), and
`--from` keeps earlier boards for heroes the run did not measure (it used to erase them — azalea's logs are gone).
`data/boards.js` = azalea + fai. **Batch runner:** `experiments/board-batch.js` on this branch: `node board-batch.js <list.json>
<logdir> [jobs]` from a main worktree; list = `[[hero, cut, ["12","--s0","4","--sharp"]], ...]`; writes `ALL.done`. Cost on 4
cores: a 4-seed screen ~5 min; 8 Steady 12-seed runs ~15 min; a batch with 5-6 Sharp runs ~40-60 min.
**THE WORK (next):**
1. Screen the rest (all but blaze, kayo, iyslander, azalea, dorinthea, fai, enigma, gravy, viseraibw): viserai, dash, bravo,
   arakni, boltyn, briar, lyath, prism. Recipe: screen -> top lines (>= +10, blocks >= 3/0) Steady `12 --s0 4` -> survivors
   Sharp + survivor pairs Steady -> best replicated `--s0 16` both pilots -> `node tools/boards.js --from $SP/...logs`
   (pass EVERY log of the hero: tried counts and the veto read them). Note: a screen where every line is positive means
   the one default-board baseline was unlucky (fai) — fresh seeds still decide.
2. Fai: a second copy (Fire that Burns Within on top of Arcane Polarity was +13 Steady, below AP alone — rerun at 16-27).
   Azalea: a third copy on top of the pair (Take Aim (1)), and the other pitches.
3. Re-measure every board after any re-pin or pilot change (`--check` flags a DATA_VER move only).
4. Per-foe / per-order boards stay out until several field boards exist (`recommended` reads `<foe>.<1st|2nd>` keys).
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (copy uncommitted tools in).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.57** on main. WIRE_V 54, DATA_VER sage-v19 (unchanged). Gate on v7.57: npm test fail 0 skipped 5, scenes,
fairness clean; chaos/ladder/drives not rerun (data + tool change only); livecheck ALL PASS; server v7.57 deployed (fn version 262).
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
