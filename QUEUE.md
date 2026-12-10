# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 52 — CEO session_013xG9x8tPA7pLEgBQjsUJn4, 2026-12-10, at v7.81)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), CHANGELOG v7.77–v7.81, `engine/lobby.js`
(grep `lean`/`DECKC`/`SEEDR`/`BOARDC`), `engine/net.js` lines 1-80 + its host/guest step path.** Grep everything else. (Handoffs 48–51 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 52): v7.81 — the three pre-existing lean-carry divergences closed.** (1) g21 bravo v lyath: a pitched card
still marked `_kh` (known in hand) rode pitch → deck bottom → end-phase draw in ONE action and came back face up at a slot that leaked
the hidden pitch order — `judge.clearKnown` now clears the pitch zone, and the pitch joins the deck with only `_kb`. (2) s3c g2/g8: a
known-bottom card drawn, discarded at random and put back under (Reincarnate) "stayed" in the block, so its owner never named it;
`view.revealsOf` now counts a block card named by a public trace outside the deck. `lean-carry 30 --private` = 0 divergences on seeds
`carry`, `s3c`, `x9` (90 games). Drill `test/leancarry.test.js` §3 (each fix reverted fails it). No WIRE_V change. The v7.76→v7.79
"regression" was not one: g21 needed both a `_kh` pitch and a deck that ran into the block, which private seeds first produced.
**NEXT = 3c's net.js wiring (below)** — the lean copies are now clean enough to build on.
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
**NEXT — S3c, then S4, S5:**
(v7.78 sealed the BOARDS — RULING, user, 2026-12-10, `docs/ALPHA.md` §1 — but the CUTS still cross after both seal, since the plain
host referees the full game. S3c finishes that ruling: a lean seat sends only what play makes public — worn gear + deck size, the foe's
deck opaque uids — and the cuts stay inside `deckc`, opening at the game's end (S4). A seat reloaded between seal and open loses its
`open`, as with the throw's `openK`: fine while reclaim replays only at `ready`.)
3c. **Wire the lean protocol into `net.js`**: each seat steps its OWN lean copy (no host full state); `rv` cards go SLIM, each
   owner stamps its own (`judge.ownReveals`). (DONE v7.80: the sealed-uid note is in HIDDEN-HANDS §8; mid-game shuffles use
   the owner-private `side.shuf`.) Then switch the pages to `newLobby({lean:true})`
   (session.js: send `deckCommitMsg` after own board, `seedReveal` after the answer; build with `matchSpec(lob, {seat, deckSeed})`). Run `node tools/lean-carry.js 30 <seed> --private`
   after every engine change.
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
**State:** live = **v7.81** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5. Gate on v7.81: npm test 5015 · fail 0 · skipped 5, scenes 107/0, fairness clean, chaos 0, ladder 816 games 0 refusals/violations/stalls (ui drives not rerun: no UI change). Server v7.81 deployed (fn v310); livecheck ALL PASS (75 s). Branch `claude/trusting-mendel-yo008o` = main.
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
