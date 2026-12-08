# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 31 — CEO session_013xG9x9nr4Xh6B59S4jvgU2, 2026-12-08, at v7.60)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and
§8 (THE S1 RESULT, the ranked list).** Grep everything else. (Handoffs 29–30's DONE paragraphs are in QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 31: fixed 24 · seen 5 · wontfix 6; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 31): v7.60 SHIPPED** (main = M13 S2b; server fn v268; livecheck ALL PASS; gate fail 0 skipped
5, scenes, fairness, chaos clean; ladder not rerun: the flag is set by nobody, so no policy path moved). **S2b ✅:** `lean` on
the state → `holdPlay` never auto-resolves (the window always opens); `judge.canRespond(g, seat)` (exported) asks ONE seat's
own side, the lean client's auto-pass. `test/lean.test.js` (sabotaged): the lean rule + two passes land on the referee's
board. **Spike `node tools/lean-spike.js 30 lean --lean`** (new flag): OK 89.8% · read-matched 4.9% · DIVERGED 3.4% · REFUSED
1.9% (was 85.4/7.9/4.6/2.0); auto-pass reads `playableWhy`/`legal` 388/375 → 35/13 (the rest = P13 `.pitch`, slice d). Top
readers now: `judge.js (anon)` 401 + `_loopId` 387 (the draw ruling), `prompts.js` 108 (slice c). Numbers: HIDDEN-HANDS.md §8 tail.
**When the lean protocol sets `lean`:** it is a new top-level game key → WIRE_V bump then (not now: nobody sends it).
**NEEDS A RULING (S2, asked of the user, default below):** the 20-unchanged-turns draw must be computable from PUBLIC facts
under lean. Default proposal: hidden zones count by SIZE in `loopSig` on both boards (a hand that swaps cards without changing
size reads "unchanged"). Measure the ladder's draw count before/after (`npm run play '' '' 3`).
**THE WORK (next) — M13 S2, in sub-slices from §8 (each measured; `node tools/lean-spike.js 30 lean` before/after; the
policy-free ones need no A/B):**
   a. ✅ v7.59. (was: `view.js` keeps public markers on a placeholder (`_frozenBy`; then rerun the spike: thawFreeze → 0). Sharp's `laMask`
      deals into placeholder slots: check `determinize` keeps the marker, and A/B Sharp if it changes any pick.)
   NEXT = c (owner-built prompts) — or the `_loopId` slice if the user rules on S2's draw default (still unanswered at 31).
   b. ✅ v7.60. (was: The auto-pass: the lean reducer never asks whether the FOE could respond (the owner sends its own pass). Today's
      `someoneCanRespond` stays for the full-state referee; a `lean` flag on the state picks the owner-only rule. Drill: a
      lean seat's state after a pay equals lean(real after).
   c. Owner-built prompts (prompts.js :643, effects.js :6540 :6837): a prompt over a hidden zone is built and answered by its
      owner; the observer gets the answer only.
   d. P13 + "hand holds X": `legal` on the lean state trusts a foe's cost claim; the S4 replay is the check.
   e. Mid-resolution reveals (clash, boost, deck-top banish, draws into known slots): an owner reveal message (P5).
   f. `arsenal` names its card: a slot handle (P3). Then the S2 drill (every hero's self-play reproduces the same `wire.hash`
      on both lean states) closes S2.
**Carried from M12:** re-measure the boards after every re-pin/pilot change (`tools/board-ab.js`, Azalea Sharp 2nd first);
M12 depth (a second screen pass, deck size toward 40) is the user's call.
**The M13 slices after S1** (unchanged; a–f above are S2's parts):
2. **S2** the reducer accepts opaque foe uids (fix S1's list in effects.js/judge.js, one shared body; owner-answered prompts);
   drill: every hero's self-play reproduces the same `wire.hash` on both seats' opaque states.
3. **S3** commit: each seat shuffles its own deck with a private seed, sends the seed hash + board hash (lobby.js already
   commits seeds; sha256 exists); joint seed for shared randomness; WIRE_V bump.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (12 runs of 12 seeds took ~1 h on 4 cores).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.60** on main. WIRE_V 54, DATA_VER sage-v19 (unchanged). Gate on v7.60: npm test fail 0 skipped 5, scenes,
fairness, chaos clean; ladder/drives not rerun (lean flag unset); livecheck ALL PASS; server v7.60 deployed (fn version 268).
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
