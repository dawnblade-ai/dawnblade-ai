# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 56 — CEO session_013xG9xBFFqTAP3uwfuyAawo, 2026-12-11, at v7.85)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13/M14 rows, CHANGELOG v7.85, SERVER-LEAN.md's "The record, measured"
(last section), `engine/lobby.js`'s `leanRecord`/`recordSpec` (~40 lines), `engine/net.js`'s `auditRecord` (~30 lines),
`server/referee.js`'s header (ops list, ~180 lines: skim) and its ranked result path (`grep -n "record\b\|result_record" server/referee.js`).
Grep everything else.** (Handoff 55 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 56): v7.85 — S5a, the record and the dispute replayer.** `L.leanRecord(lob, log, {match})` =
`{rec:1, match, build, heroes, boards, first, seedC, seedG, deckCs, seedH, deckRs, log:[[seat, action-without-rv/id]], chain}`;
`L.chainStep` folds every commit's agreed `h` into one 32-hex chain (per-commit h would be ~10 KB). `L.recordSpec(rec)` rebuilds
the auditor's spec from an UNTRUSTED record (null on junk / an opening that does not open). `N.auditRecord(rec, {L, deal, reduce,
common, leanCopy, hash, commits?})` = the dispute replayer (`auditLean`'s new chain mode). **`commits` (the server's own copy of
`seedC`/`deckCs`) is load-bearing**: a record alone can carry a whole forged game with commitments to match — so the server
must keep the lobby's commitments when it relays/matches (the server table's hub sees the lobby; a P2P room's do not reach the
server today). The room's `audit()` carries `record` (none on a forfeit). Measured: 964–1174 B gzipped (log 565–769 B; the
1 KB target was dropped on purpose — see SERVER-LEAN.md), replay 0.4–0.6 s CPU in Node. Finding: a false reveal that crosses
the wire diverges/stalls the liar's own honest session in all four matchups tried.
**NEXT = S5b (the server takes the record):** a referee op (e.g. `{op:"record", table, seat, key, record}`): store each seat's
record; both equal → accept (Elo path as today's `result_record`), unequal / one missing past a window / spot-check draw →
`auditRecord` server-side with the table's own commitments (deps.deal = hub.js's `deal`); the record that fails loses.
Size-cap the body (~4 KB gz / ~32 KB raw) before parsing; watch the edge CPU limit (~0.6 s replay). Needs: where a lean game's
commitments reach the server (the ranked table plays through the server hub today — switching it to lean is the bigger
step: decide with the timeline whether ranked goes lean P2P + server record, or stays refereed until M14). A SQL migration
(`014_…`) if records are stored. Then measure before/after (SERVER-LEAN.md's last two sections), then the page heartbeat
(`sess.tick()` while playing — handoff 54 gap).
**Still open from S4:** no UI shows the audit (a disputed/forfeit line on the end screen — design it small); a reload before
the end loses `deckSeed` (persist with the room-reload item).
**J43 (still `seen`)** WISH: a big red "possession arrow" at the seat with priority / a glow on the board edge — a design pass,
mock it first, the user's call.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 50: fixed 27 · seen 6 · wontfix 7; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide.
**USER RULINGS (handoff 46, in `docs/ALPHA.md` §1):** non-decision taps STAY; WISH later: per-button channel time.
**OPEN (new, v7.76):** Dash's "may start with a Mechanologist item" is a player's choice: make it a board field (`boardFor`,
lobby board, board hash) — the user's call which default; Dash's ladder strength moved (Grenade always, was random) — A/B it.
**Carried from M12:** re-measure the boards after every re-pin/pilot change (`tools/board-ab.js`, Azalea Sharp 2nd first);
M12 depth (a second screen pass, deck size toward 40) is the user's call.
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (12 runs of 12 seeds took ~1 h on 4 cores).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.85** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5 (S5a added no wire/lobby message). Gate on v7.85: npm test 5026 · fail 0 · skipped 5, scenes 107/0, fairness clean, chaos 0, lean-carry 30 s4 --private 0 diverged (12,821 steps), leannet 4/0. ui-flow-drive/ladder/WebKit not rerun (no rules/AI/UI-layout change; the record rides the end-of-game audit). Server v7.85 deployed (fn v318); livecheck ALL PASS (77 s). Branch `claude/sharp-planck-9me4ty` = main.
**Livecheck right after a push fails until Pages serves the new APP_VER** — poll the page for it first.
**LOBBY_V bumps move
`test/helpers/v628scenario.js`'s byte pin**: it reads the lobby `v` back as 3 (as it does wireV); a bump needs nothing more.
**WebKit in a fresh container** needs its libs: `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh`
(+ `apt-get install -y libevent-2.1-7t64`).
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
