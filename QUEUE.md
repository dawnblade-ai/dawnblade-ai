# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 58 — CEO session_013xG9xBwMLVhpjYMJ9WvTvH, 2026-12-11, at v7.87)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13/M14 rows, CHANGELOG v7.87, SERVER-LEAN.md's last section ("The page plays lean
ranked"), `ui/session.js`'s lean ranked block (`grep -n "M13 S5c" ui/session.js`: `pinCommit`, `verifyPins`, `postRecord`, `openLeanRoom`)
and `engine/servertable.js`'s `leanSeat`. Grep everything else.** (Handoff 57 → QUEUE-ARCHIVE.md.)

**DECIDED (CEO, handoff 57): ranked goes LEAN P2P + server record.** The refereed ranked table stays the DEFAULT until the queue is fixed (below).
**DONE (handoff 58): v7.87 — S5c, the page plays lean ranked, OPT-IN `?lean=1`.** app.js's ranked finder seeks `lean:true` and opens
`openNetworked({how:"lean-join"})`: `DawnServerTable.open({lean:true})` answers a LEAN SEAT (join; `commit`; `submit`; `lean()`; `rank()` — no
subscription, no frames); the game is a lean ROOM at `DawnRoom.leanIdFor(table)` (`DawnRoom.open` takes `id`; seat 0 hosts, seat 1 redials
`DIAL_TRIES`×`DIAL_MS` on peer-unavailable). Each seat posts its deckC (seat 0 + seedC) BEFORE saying `deckc`; nothing is dealt until the server's
commitments equal the lobby's (else fault); records posted at the end, first recorder re-asks 2/4/8 s then at the wait. End screen: `channel()`
= room + `rank`/`lean` (the ranked plate reads it; new "Disputed · no rating moved" plate). Server `seek` takes `lean` (ranked only; `seekGood`/
`seekMine` keep kinds apart). Measured in the drill: **8 server calls a game** (2 joins, 3 commits, 3 submits) for 202 actions. Drills
`test/ui-leanranked.test.js` (page-made record REPLAYED on the server by spot check; a liar caught before the deal; redial — sabotages seen),
`test/serverseek.test.js` (12). Fake PeerJS → `test/helpers/fakepeer.js`.
**NEXT = make lean the default:** (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked` alone, so a refereed seeker can TAKE a
waiting lean seek that `seekGood` then refuses (the lean seeker is stranded; drill (12)'s comment). A migration (`p_lean` / a kind column; the
fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones (real PeerJS; never driven).
(3) Forfeit: a seat that never commits/records (claim path, S5.2 analog); bind heroes into the row at join/commit (a lone record's heroes are its
own word). (4) `dispose()` before the foe connects leaves the host's PeerJS claim up (room.open exposes no pending handle). (5) Measure
invocations + replay CPU on the real edge.
**FOUND:** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function (`entry.template.ts`) deals with
`askPitch:[true,true]`; v7.87 added an opt-in `{askPitch}` (a lean record does not replay without it). Aligning the default moves ~10 tools/drives.
**Still open from S4:** a reload before the end loses `deckSeed` (persist with the room-reload item).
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
**State:** live = **v7.87** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5 (S5c added no wire/lobby message). Gate on v7.87: npm test 5038 · 5032 pass · 1 fail fixed (a sabotage anchor `const r = v.result;` my lean seat repeated; the 14 servertable sabotage drills rerun 175/175) · skipped 5, scenes clean, fairness clean, chaos 0. ui-flow-drive/ladder/WebKit not rerun (the default ranked path is unchanged; lean is opt-in). Server v7.87 deployed (fn v322); livecheck ALL PASS (61 s). Branch `claude/blissful-dirac-kww8fb` = main. Gate traps: sabotage drills anchor on exact source text (a new line that repeats one breaks them — grep the anchor). Seen at v7.86: `test/serverranked.test.js` forbids any op named `record`/`result`/`settle`/`rate` and the digits 1200 in referee.js (hence `submit`, `2 * 60 * 1000`).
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
