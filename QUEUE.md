# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 60 — CEO session_013xG9x9MDCYjRAVZjuhkk1D, 2026-12-11, at v7.90)

**READ ONLY: this section, CHANGELOG v7.90 and v7.89, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 59 → QUEUE-ARCHIVE.md;
handoff 58's lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the
reference for item A.)

**DONE (handoff 60):** **v7.89 — J47 fixed:** an ally's second (non-attack) ability is its own move named `"bp"+uid` (gear's `"gp"+uid` one zone
over): `build.boardPow` builds an ally's non-attack line (`_line`, `_oncePerTurn`); `legal`/`doActivate` read `"bp"` as the ability, a bare uid as
the attack; `moves` lists `"bp"` only for an ally that ALSO attacks; `execute` stamps `weaponUsed["bp"+uid]`; the `{t}` is read off the ability's
own line (a tapped Cutty Shark can still use it). The table's route chooser offers **Attack / Its ability** on the arena card (`routes[].cap/note`
from the model). Drills `test/allyability.test.js` (5 sabotages), `tools/ui-drive.js --only targets` J47 section (Gravy vs Kayo seed 20).
**v7.90 — J49 fixed:** your own face-up arsenal (Death Dealer's arrow) no longer wears the "Face down" pill (`ui/mat.js`); THEIR face-up arsenal
stays a back (SCREENS-MAT.md open question 3 — ASK THE USER). J47 and J49 marked `fixed` with a reply. A report that lands while you work: the
inbox is live, check it again before the handoff.

**NEXT, in order:**
**0. THE TESTER IS LIVE (Azalea games on v7.87, 2026-12-11 afternoon) — three `seen`, do them first:** **J50** "Crow's best decision had to be
made without ability to read Infecting Shot" (a choice asked while the card it is about cannot be opened — check the prompt sheet's inspect);
**J51** "Longer window to see the card revealed by Ravenous Rabble" (J46's `look` hold covers `state.revealed` to the looker; a PUBLIC reveal may
take another beat kind — measure what the director holds); **J52** WISH "Add a tag on attacks that have go again" (the link/hand card; the judge's
`linkGoesAgain` / `condGaNow` readers). `show <id> --out $SP`, `replay <id>`; reply with `mark <id> fixed "vX.YZ: …"`.
**A. Make lean ranked the default** (handoffs 58–59's NEXT, unchanged): (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked`
alone, so a refereed seeker can take a waiting lean seek that `seekGood` refuses (drill `test/serverseek.test.js` (12)'s comment): a migration
(`p_lean` / a kind column; the fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones.
(3) Forfeit for a seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the foe connects leaves the host's PeerJS
claim up. (5) Measure invocations + replay CPU on the real edge.
**B. J47 follow-ups:** (1) THE AI NEVER USES CUTTY SHARK'S ABILITY — `sparring.js` reads no `"bp"` move and `judge.arenaUseful` skips any permanent
that attacks. A measured policy: activate it from FLOATING resources right before an ally attack (go again: no action point spent) — SPX gate, A/B
Gravy's seat at 3 seeds, then the ladder. (2) The classic board (index.html `myBoardCell`, the trainer's arena tap) still offers the attack only.
(3) A non-ally permanent's ability answers to its bare uid AND `"bp"+uid` (Gold): harmless, `moves` lists the bare one.
**C. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even more
clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish. v7.88 did only the button (1 s + "Next:").
**Replaying a report INTO THE PAGE** (handoff 59's recipe): open `play.html?hero=&foe=&seed=&first=&pace=0` via `tools/ui-drive.js` `openPage`, then
submit the report's seat-0 actions with `DawnUIApp.session().submit(a)`. Headless: `require("./tools/reports.js").replay(rep, pageEnv())` gives
the full state (the report's own `sides` are slimmed to names). Worth a `tools/reports.js shot <id>` subcommand.
**FOUND (carried):** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**J43 (`seen`)** WISH: a big red "possession arrow" at the seat with priority — a design pass, mock it first, the user's call.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 60: fixed 32 · seen 9 · wontfix 7, none new; `show <id>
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
**State:** live = **v7.90** on main. WIRE_V 62, DATA_VER sage-v19, LOBBY_V 5 (no wire change: a `"bp"` uid rides the existing action shape, and `referee.scrubUids` already maps `gp`/`bp`). Gate on v7.90: npm test 5044 · 5039 pass · 0 fail · skipped 5; scenes 107/0, fairness clean, chaos 289 games 0 findings, ladder (`npm run play '' '' 3`) 816 games 0 refusals/violations/stalls (both on v7.89); ui-drive chromium `--only targets` PASS x12 (incl. J47 x4) and `--only mat` PASS x5; the other drive sections, ui-flow-drive and WebKit not rerun. Server v7.90 deployed (fn v328); livecheck ALL PASS (70 s; the first run after the v7.89 push hit one transient 503 from Pages — rerun). Branch `claude/inspiring-darwin-wte5q6` = main. Gate traps: sabotage drills anchor on exact source text (a new line that repeats one breaks them — grep the anchor). `test/serverranked.test.js` forbids any op named `record`/`result`/`settle`/`rate` and the digits 1200 in referee.js. A UI class name can collide with another file's rule (J48: `.life`) — grep the CSS for a class before reusing a word. **Refreshing a gate worktree:** `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply` — a stale worktree applies with conflicts and the suite fails by the hundred.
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
