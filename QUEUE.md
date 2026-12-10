# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 54 — CEO session_013xG9xCYhMZbS5qLiwTcHa3, 2026-12-10, at v7.83)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, CHANGELOG v7.83 + v7.82, `ui/session.js`'s `beginLean` (grep it, ~40
lines) and the lean lobby lines in its `step()` (grep `deckCommitMsg`, `seedReveal`), `engine/lobby.js`'s `matchSpec` +
`deckOpens` (S4's auditor entry points). Grep everything else.** (Handoff 53 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 54): v7.83 — S3c's page half: the play.html two-phone ROOM plays lean.** `ui/session.js`: `lean =
!server`; the room opens `newLobby({lean})`, says `L.hello(seat, build, lean)`; after its board opens each seat sends
`L.deckCommitMsg` (keeps `deckSeed` in the closure — NOT persisted); the guest answers the seed only once both `deckCs` are in;
the host then `seedReveal`s. `beginLean()`: `matchSpec(lob, {seat, deckSeed})` → `buildMatch` → `newMatch` → `V.leanCopy(g, seat)`
(new export, lean-carry uses it) → `createLeanSession` with slim/fat `pack`/`unpack` over the page's `db`. `surface.view()` =
`V.reView(state, seat)` for a lean lobby. NEW: `lobby.hello` carries `lean`, and a lean/plain hello mismatch FAULTS (the classic
board's room shares the PeerJS codes and would stall at the seed). NEW: lean `session.pending()`. Drills: `ui-session.test.js`
(room is lean, canary equal, re-masking a copy changes nothing on the foe side — sabotaged: dealing the full sides fails it),
`ui-rejoin.test.js` (a lean host CANNOT play on alone: its move is held as a PROPOSE and lands after the guest dials back),
`leanlobby.test.js` (hello mismatch), `ui-flow-drive.js --only modes --mode phone` (the real page: room lean, guest ready).
**Not done / known gaps of the page half:** nobody calls `sess.tick()` on a room (plain sessions never did either): a lost
PROPOSE/COMMIT frame is only repaired by the next message or a rejoin — consider a page heartbeat (setInterval tick while playing).
A HOST page reload loses `deckSeed` and the log (the room-reload item was already open). A person tapping on the host while its
own PROPOSE is out queues the tap; a now-illegal queued tap surfaces as a local "refused" event (the guest always had this).
**NEXT = S4 (reveal + replay)** — design first, small: at `over`, each phone sends its `deckSeed` (new lobby-or-net message,
after the end); each checks `L.deckOpens(lob, foe, seed)`; builds the AUDITOR state `matchSpec(lob, {deckSeeds: [a, b]})` →
newMatch, replays its log (host: `sess.log()`; guest: its applied log = the same commits) through `J.reduce`, and checks each
commit's `h` against `V.common(V.leanCopy(truth, seat))`-hash and its own end state levelled == `leanCopy(truth, seat)`.
Non-reveal (timeout) = forfeit, mismatch = "disputed" (S5 sends it to the server referee). Then S5 (the record + server).
**J43 (still `seen`)** WISH: a big red "possession arrow" at the seat with priority / a glow on the board edge — a design pass,
mock it first, the user's call.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 50: fixed 27 · seen 6 · wontfix 7; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide.
**USER RULINGS (handoff 46, in `docs/ALPHA.md` §1):** non-decision taps STAY; WISH later: per-button channel time.
**v7.77 — S3b, the lean lobby** (`newLobby({lean: true})`, LOBBY_V 4). Each seat sends `deckc`
= H(seat|deckSeed|board) after it sideboards (`L.deckCommitMsg`); `seedg` is refused until BOTH decks are committed (no seat can
grind its own shuffle against a shared seed it knows); the committer then reveals (`seedr`, `L.seedReveal`, must open seedC);
`ready` waits on it. A deck is shuffled by `L.deckSeedOf(deckSeed, sharedSeed)`. `matchSpec(s, {seat, deckSeed})` → `seeds:
[own, null]` (foe's deck in the table seed's order — a stranger's, masked by the view); `{deckSeeds:[a,b]}` = the auditor (S4);
`L.deckOpens(s, seat, deckSeed)` for S4. Judge mode works (judge commits/reveals). Drill `test/leanlobby.test.js` (own copy ==
auditor through the seat's view; sabotaged). **The pages still negotiate the PLAIN lobby** (`ui/session.js` ~311/442,
`engine/hub.js`, index.html ~9668): switching them waits on S3c, since a host without the guest's deck seed cannot referee.
(Boards: see v7.78 above.)
**NEXT — S3c (page half), then S4, S5:**
(v7.78 sealed the BOARDS — RULING, user, 2026-12-10, `docs/ALPHA.md` §1 — but the CUTS still cross after both seal, since the plain
host referees the full game. S3c finishes that ruling: a lean seat sends only what play makes public — worn gear + deck size, the foe's
deck opaque uids — and the cuts stay inside `deckc`, opening at the game's end (S4). A seat reloaded between seal and open loses its
`open`, as with the throw's `openK`: fine while reclaim replays only at `ready`.)
3c. **The lean protocol**: DONE (engine v7.82, the room v7.83; server table + judge room + classic room stay on the referee until S4). Run
   `node tools/lean-carry.js 30 <seed> --private` and `node --test test/leannet.test.js` after every engine change.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.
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
**State:** live = **v7.83** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5 (hello's new optional `lean` field: no bump — a skewed build faults anyway). Gate on v7.83: npm test 5020 · fail 0 · skipped 5, scenes 107/0, fairness clean, chaos 0, lean-carry 30 --private 0 diverged (13,002 steps), ui-flow-drive phones (drop+end) PASS chromium (ladder, ui-chaos, WebKit not rerun: no rules/AI change). Server v7.83 deployed (fn v314); livecheck ALL PASS (69 s). Branch `claude/jolly-edison-jj0r2n` = main.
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
