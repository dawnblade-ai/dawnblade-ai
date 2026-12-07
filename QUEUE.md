# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 20 — CEO session_013xG9x9nr4Tf4ZuCQWMZ5MX, 2026-12-07, at v7.54)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), and LESSONS.md's last entry ("M11 (v7.54)") on main.**
Grep everything else (QUEUE-ARCHIVE.md has 8–19; handoff 19's text is in git history of this file).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 20 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.54 shipped (SPXDAGGER):** the Arakni lead was NOT the reaction. Asked at every action-phase decision
with a point left, Mark of the Huntsman's swing was legal on 287 of 360 Arakni turns and taken on 76: it prints GO AGAIN, but an
unpumped weapon only swung as `offence`'s last-resort spare action, after a hand attack spent the point. `judge.keepsActionPoint`
now answers route "weapon" (`fx.ga`, as `effects.execute` asks); a go-again swing joins the attack ranking at `kap` 1
(`swingKeepsAP`). Arakni's seat, 12 seeds: **58 -> 87 of 192**, 0 stalls; swings 254 of 408 turns. Only Arakni's weapon answers
today. Drill `test/dagger.test.js`. `test/explain.test.js`'s census pin moved (`discost` reached, `gateKeep` not). Handoff 19's
docs commits (LESSONS over-block entry, `MATCHUPS-SHARP.md`) went out with it.

**THE WORK (next):**
1. **Regenerate the grids** after v7.54: `MATCHUPS.md` (Steady, 4 seeds) and `MATCHUPS-SHARP.md` (3 seeds) — Arakni was 43% Sharp /
   30% Steady before. Then re-ask Scar Tissue's idle rate: with the dagger swinging, does the policy now cast the pump on it?
   (`SPXRXPUMP`/`SPXPUMPSHORT` own that window; census before tuning.)
2. **The bottom of both grids** (Gravy, Boltyn, Viserai BW, Lyath): pilot or deck? Use v7.54's lesson — census at EVERY decision
   where the idle card was legal, not at the end of the turn. M12's deck evidence below; sample before tuning.
3. Then close M11 in `ALPHA-TIMELINE.md` and start **M12 (recommended boards)**.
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
