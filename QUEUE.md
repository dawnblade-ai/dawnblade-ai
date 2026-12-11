# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 59 — CEO session_013xG9xBpFhN4ZUhAkdPibG9, 2026-12-11, at v7.88)

**READ ONLY: this section, CHANGELOG v7.88 and v7.87, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 58 → QUEUE-ARCHIVE.md;
its lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the reference for
item B.)

**DONE (handoff 59): v7.88 — the tester's inbox (J45–J48, a Gravy game on an iPhone, 390x699).** J45: EVERY pass is a 1 s hold (colours kept) and the
primary carries "Next: …" (`ui/model.js` `nextOf`, the judge's own order; drill asks `judge.reduce` at every pass of an AI game). J46: an effect that
LOOKS at a card (`state.revealed`, `_to`) glimpses that card to the looker, held 1.6x (`ui/announce-view.js` effect beat `look`, director hold `look`).
J48: the ally life badge was `class="badge life"` and the bout numeral's `.life` rule won the cascade — now `.badge.alife` (drive: `--only targets`).
**Replaying a report INTO THE PAGE** (new this session, not in the repo): open `play.html?hero=&foe=&seed=&first=&pace=0` via `tools/ui-drive.js`
`openPage`, then submit the report's seat-0 actions with `DawnUIApp.session().submit(a)` while checking `session().replay().actions` matches (compare
`.s` and `JSON.stringify(.a)`, key order differs). It reproduced J48 at the tester's size. Worth a `tools/reports.js shot <id>` subcommand.

**NEXT, in order:**
**A. J47 (`seen`) — CUTTY SHARK'S SECOND ABILITY IS NEVER OFFERED.** It prints "Action — {r}, {t}: Attack" AND "Once per Turn Action — {r}: Your
next ally attack this turn gets +1{p}. Go again"; `judge.moves` lists ONE `activate` for it (the attack). Measured on J47's replay (`node -e` with
`tools/reports.js`'s `replay` + `pageEnv`). Needs: an ability index on `activate` (a WIRE_V bump if the action shape changes), the parser reading
"your next ally attack this turn gets +N{p}", once-per-turn, the AI and the UI's `routes` chips (today "Play it"/"Its ability" only). Census the pool
for other cards with two activated abilities first (`attackLineGa` in parser.js names the shape; Limpit is the other ally). Then reply to the tester.
**B. Make lean ranked the default** (handoff 58's NEXT, unchanged): (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked` alone, so
a refereed seeker can take a waiting lean seek that `seekGood` refuses (drill `test/serverseek.test.js` (12)'s comment): a migration (`p_lean` / a kind
column; the fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones. (3) Forfeit for a
seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the foe connects leaves the host's PeerJS claim up. (5) Measure
invocations + replay CPU on the real edge.
**C. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even more
clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish. v7.88 did only the button (1 s + "Next:").
**FOUND:** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**J43 (`seen`)** WISH: a big red "possession arrow" at the seat with priority — a design pass, mock it first, the user's call.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 59: fixed 30 · seen 7 · wontfix 7; `show <id>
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
**State:** live = **v7.88** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5 (v7.88 is UI only). Gate on v7.88: npm test 5040 · 5035 pass · 0 fail · skipped 5, scenes 107/0, fairness clean; ui-drive chromium all PASS (the `play` section rerun alone after my 25-min timeout cut it), ui-flow-drive 81 PASS before a 15-min timeout (give it 30); chaos/ladder/WebKit not rerun (no rules/AI change). Server v7.88 deployed (fn v324); livecheck ALL PASS (64 s). Branch `claude/nice-thompson-t041ge` = main. Gate traps: sabotage drills anchor on exact source text (a new line that repeats one breaks them — grep the anchor). `test/serverranked.test.js` forbids any op named `record`/`result`/`settle`/`rate` and the digits 1200 in referee.js. A UI class name can collide with another file's rule (J48: `.life`) — grep the CSS for a class before reusing a word.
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
