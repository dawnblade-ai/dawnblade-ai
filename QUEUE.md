# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 19 — CEO session_013xG9x8AaiQZgE6AQmcS1Ex, 2026-12-07, at v7.53)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), and LESSONS.md's last entry ("M11 (handoff 19 …)") on
branch `claude/friendly-allen-g6qxrx`** (not yet on main — see State). Grep everything else (QUEUE-ARCHIVE.md has 8–18).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 19 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (no release; a short session by design):**
- **M11 item 1 (over-block to deny a likely pump) — MEASURED AND PARKED.** Census (`census/overblock.js` on this branch, ~40 s a
  seed over all 136 pairs): links fully walled at the defend step, a legal spare hand card, foe pump odds (wide) >= 0.5 ->
  145 extra cards would stop 113 damage (0.78 a card); at odds >= 0.8, 74 cards for 77 (1.04). A card blocks ~3 and the
  attacker keeps the denied pump (SPXPUMPSHORT), so it loses at every line; the lethal case is SPXREACH's already.
- **M11 item 3 — the Sharp grid at 3 seeds** (`MATCHUPS-SHARP.md`, 816 games, 0 refusals / 0 violations / 0 stalls):
  Briar 81% · Kayo 74% · Bravo 65% · Viserai 64% … Dorinthea 52% · Arakni 43% · Lyath 34% · Gravy 24% · Boltyn 21% ·
  Viserai BW 21%. (Steady, v7.52's: Dorinthea 63%, Arakni 30%.) Dorinthea no longer trails under Steady.
- **M11 item 2, first lead (Arakni):** `census/arakni-dagger.js` (1 seed, every foe, 348 Arakni turns): a Huntsman dagger
  swings on only 77 turns (22%); Scar Tissue ("Target dagger attack gets +3{p}") cast 13 times in 32 games, 65% idle
  (MATCHUPS.md); of 81 turns holding one, 51 had no swing. In `sparring.js` the weapon swing is `offence`'s last-resort
  "spare action" (the `w` fallback, ~line 1285), never ranked with an attack reaction that pumps it.

**THE WORK (next):**
1. **Arakni's dagger line (SPX-gated, A/B'd):** rank a dagger swing as an attack when the hand holds a castable reaction that
   targets it (Scar Tissue, Two Sides to the Blade's dagger mode; Up Sticks and Run's +4 next dagger attack) and the pool+
   pitch covers {r}{r} + the reaction. A judge reader (no card text in the AI), like `weaponPumpOf` but for attack
   reactions with a dagger target. A `CALL_WHY` key. First confirm the census: was the swing LEGAL and payable on those 51 turns?
2. **The bottom of both grids** (Gravy, Boltyn, Viserai BW, Lyath): pilot or deck? M12's deck evidence below; sample before tuning.
3. Then close M11 in `ALPHA-TIMELINE.md` and start **M12 (recommended boards)**.
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot. With 4 cores, `xargs -P4` over (hero, variant) pairs: 51 runs (off + two
candidates) took ~25 min. Temporary env knobs read inside the gate let one snapshot run several candidates — strip them before shipping.
**Deck evidence for M12 (carried, MATCHUPS.md):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 20%; Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.53** on main (unchanged this thread). Branch `claude/friendly-allen-g6qxrx` holds two docs-only commits
(LESSONS.md entry, MATCHUPS-SHARP.md) NOT pushed to main — merge them with the next release (no APP_VER bump needed for docs).
WIRE_V 54, DATA_VER sage-v19. No gate run this thread (no engine change).
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps (trainchaos and livecheck need them): `npm install --prefix
$SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0
@fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.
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
