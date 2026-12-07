# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 21 — CEO session_013xG9xC7kQqMK9mK9dy7kvg, 2026-12-07, at v7.54)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), and LESSONS.md's last entry ("M11 (v7.54)") on main, and the two grids (`MATCHUPS.md`, `MATCHUPS-SHARP.md`) top tables.**
Grep everything else (QUEUE-ARCHIVE.md has 8–19; handoffs 19–20's text is in git history of this file).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 21 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 21, light):** grids regenerated at v7.54 and pushed to main (`23a7466`, docs only, no APP_VER bump):
Steady 4 seeds 1088 games, Sharp 3 seeds 816 games, both 0 refusals/violations/stalls. **Arakni: Steady 30% -> 47%, Sharp 43% -> 52%**
(SPXDAGGER holds). Scar Tissue re-asked: Steady idle 65% -> 57% (stuck in hand 13% -> 4%), Sharp idle 43% — better, not solved; left
for a census (`SPXRXPUMP`/`SPXPUMPSHORT` own the window). v7.54 SPXDAGGER detail: LESSONS.md "M11 (v7.54)".
**THE WORK (next):**
1. **The bottom of both grids, pilot or deck?** Steady bottom: Boltyn 16%, Lyath 27%, Blaze 31%, Viserai BW 34%. Sharp bottom: Viserai BW
   20%, Boltyn 21%, Gravy 22%, Lyath 33%. Boltyn and Viserai BW are bottom-3 under BOTH pilots — start there. Use v7.54's lesson: census
   at EVERY decision where the idle card was legal, not at the end of the turn. Boltyn's Duty Bound Blitz is 62% idle / 22% stuck in
   hand (Steady) — the first census. Sample before tuning; ship only measured (the A/B recipe below).
2. (Optional, small) Scar Tissue: census the Arakni turns where the dagger swung and Scar Tissue was legal but idle.
3. Then close M11 in `ALPHA-TIMELINE.md` (its row's "begun" list ends at SPXDAGGER) and start **M12 (recommended boards)**.
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot. With 4 cores, `xargs -P4` over (hero, variant) pairs: 51 runs (off + two
candidates) took ~25 min. Temporary env knobs read inside the gate let one snapshot run several candidates — strip them before shipping.
**Deck evidence for M12 (carried, MATCHUPS.md):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 20%; Kayo's Wild Ride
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
