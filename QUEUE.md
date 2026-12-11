# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 62 — CEO session_013xG9x87zwKg1ixa2oAmX8Z, 2026-12-11, at v7.92)

**READ ONLY: this section, CHANGELOG v7.92, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 61 → QUEUE-ARCHIVE.md;
handoff 58's lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the
reference for item A.)

**DONE (handoff 62):** **v7.92 — A(1), the queue keyed by kind; LEAN RANKED IS THE PAGE'S DEFAULT.** `server/supabase/014_seek_lean.sql`:
`seeks.lean` (check `seeks_lean_ranked`), index `seeks_queue_kind_idx`, the 5-argument `seek_step(p_player, p_ranked, p_lean, p_table, p_ttl)`
(010's body + same-lean candidate + a lean switch drops the old table); the 4-argument form now = `p_lean false` (old functions keep working).
**014 WAS RUN ON THE PROJECT 2026-12-11 (`ok`)** — and must be RERUN after any rerun of 009/010 (they rewrite the 4-arg form; DEPLOY.md says
so). Self-check on PGlite (twice) + `tools/sql-sab-014.js` 8/8 caught (`PGLITE_DIR=<scratch with @electric-sql/pglite>`). Function: referee.js
`opSeek` sends `lean`, entry.template.ts sends `p_lean` only when true; `withSeek` (sabotage `anyLean`) and `tools/supabase-stub.js` follow;
`test/serverseek.test.js` (12) now proves neither seeker is stranded (heartbeats still `waiting`) and that `seekGood` still guards a mixing
queue. Page: ui/app.js `leanRanked` is true unless `?lean=0`; `tools/ui-flow-drive.js`'s ranked drive runs REFEREED via `?lean=0` (asserts no
lean seek) — PASS chromium (`--only modes --mode server`). NOT driven: the default lean path in the real page (only `test/ui-leanranked.test.js`,
session-level, plays it) — that is A(2).

**NEXT, in order:**
**A. Lean ranked, the rest:** (2) Drive the DEFAULT lean ranked on two REAL phones (or first a two-page Chromium drive over the live server —
worth a `tools/liveranked.js --lean`). (3) Forfeit for a seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the
foe connects leaves the host's PeerJS claim up. (5) Measure invocations + replay CPU on the real edge. A page-level drive of the default lean
finder (fake PeerJS in `tools/ui-flow-drive.js`) would close the gap noted above.
**B. J47 follow-ups:** (1) THE AI NEVER USES CUTTY SHARK'S ABILITY — `sparring.js` reads no `"bp"` move and `judge.arenaUseful` skips any permanent
that attacks. A measured policy: activate it from FLOATING resources right before an ally attack (go again: no action point spent) — SPX gate, A/B
Gravy's seat at 3 seeds, then the ladder. (2) The classic board (index.html `myBoardCell`) still offers the attack only. (3) A non-ally
permanent's ability answers to its bare uid AND `"bp"+uid` (Gold): harmless.
**C. J52 follow-up (small):** the tag rides only the link in flight. A HAND card that would go again now (`judge.condGaNow` / printed go again)
could wear the same tag on the fan — ask the tester if the chain tag is enough first.
**D. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even
more clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish (`seen`, mock it first).
**Replaying a report INTO THE PAGE** (works, used for v7.91): `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions (`x.s === 0`) with
`DawnUIApp.session().submit(a)` (the page's AI plays seat 1 and lands on the same board), then measure boxes. Headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. Worth a `tools/reports.js shot <id> [--at N]` subcommand.
**FOUND (carried):** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**Node fetch to api.supabase.com from a one-off script needs `NODE_USE_ENV_PROXY=1`** (tools/reports.js handles it itself).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 62: fixed 35 · seen 6 · wontfix 7, none new; `show <id>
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
**State:** live = **v7.92** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Gate on v7.92 (clean worktree): npm test 5047 tests · fail 0 ·
skipped 5; scenes 107/0, fairness clean; ui-flow-drive chromium `--only modes --mode server` PASS; chaos/ladder not rerun (no rules/wire/AI
change). SQL 014 run on the project (`ok`). Server v7.92 deployed (fn v332); `supabase-bundle --check` OK; livecheck ALL PASS (73 s). Branch `claude/pensive-gates-p0djeq` = main. Gate traps: sabotage drills anchor on exact source text (a new line that repeats one breaks them — grep the anchor). `test/serverranked.test.js` forbids any op named `record`/`result`/`settle`/`rate` and the digits 1200 in referee.js. A UI class name can collide with another file's rule (J48: `.life`) — grep the CSS for a class before reusing a word. **Refreshing a gate worktree:** `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply` — a stale worktree applies with conflicts and the suite fails by the hundred.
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
