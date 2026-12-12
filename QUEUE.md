# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 80 — CEO session_013xG9xCdogDJV2RaiaN352H, 2026-12-12, at v8.08)

**MODEL: opus · EFFORT: high · NOW: P4b, the CR gaps of chapter 7, combat (`ALPHA-TIMELINE.md:181`). Then P5 (opus · high).**

**DONE (handoff 80, v8.08 live): P4a, CR chapter 4.** `CR-COVERAGE.md` chapter 4: 40 GAP -> **0** (36 guarded, 25 ledger, 1
cited-only: 4.3.1, 2 drill-only: 4.1.5/4.1.5a, cited in `engine/lobby.js` BOARDC but the scanner did not count it; cheap to look at).
How it was done: each rule quoted at the engine site that does it (`judge.js` newMatch header + winCheck + `legalBody`'s over refusal +
stalemateCheck's idle line + the turn walk's `toPhase`; `priority.js` PHASES/endTurn; `build.js` applyPick; `game.js` parseDeck;
`view.js` slots; `lobby.js` BOARDC) and driven by the new `test/cr4.test.js` (7 drills, sabotaged 3 ways) or an existing drill renamed to
name the rule (`test/stalemate.test.js` 4.5.4d/e, `test/lobby.test.js` sealed boards). Five ledger records (`tools/approx.js`, probes
in `test/approx.test.js`): `simultaneous-ko-seat-zero-first` (**OPEN**, CR 4.5.4a: winCheck reads seat 0 first; the fix crosses the
server's result path), `no-agreed-draw`, `unprinted-game-procedures` (pool scan: extra turn, start of the game, wins the game, is a draw),
`inventory-outside-the-game` (the pool's two Levia cards read it; no precon lists them), `one-game-two-seats`. Pins moved: approx 64->69
(stated 26, open 1), crindex 157 rules / 147 guarded / 6 drill-only. **Traps met:** a section pointer ("CR 4.1") or a rule cited in code
with no drill turns crindex's UNGUARDED set red, so cite only what a drill drives; a comment list "CR a, b and c" counts only the first
number unless each follows "CR " in one comma list ("CR 4.1.4b, 4.1.5, 4.1.5a" works). Comments only: no rule changed for a player.

**NOW — P4b (opus · high): CR chapter 7 gaps.** `CR-COVERAGE.md:640–689` (chapter 7: 32 guarded, 8 ledger, 5 drill-only, **37 GAP**,
the table from :648). Same method as P4a: quote at the engine site (combat: `engine/judge.js` declare/defend/damage, `engine/priority.js`
steps :66 STEPS and `advance`), drive it in a new `test/cr7.test.js` (copy `test/cr4.test.js`'s `table()`), or an honest ledger record
with a probe (bump the pins in `test/approx.test.js` ~:292/:366/:425 and `test/crindex.test.js` ~:138). Regenerate with `node
tools/cr-census.js` and `node tools/crindex.js`. Many chapter 7 GAPs are the combat chain as a zone (7.0.2…): `g.chain`/`chainOpen`.
RUN ORDER: … J57 ✅ (v8.07) → P4a ✅ (v8.08) → **P4b** → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 80: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.08** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.08 (fn v364). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
**WebKit in a fresh container:** `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh` (+ `apt-get install -y libevent-2.1-7t64`).
**Gate traps:** sabotage drills anchor on exact source text (grep the anchor before repeating a line); `test/serverranked.test.js` forbids any op
named `record`/`result`/`settle`/`rate`, and the digits 1200, in referee.js; a UI class name can collide with another file's rule (J48 `.life`),
so grep the CSS first; to refresh a gate worktree, run `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply`;
a LOBBY_V bump moves `test/helpers/v628scenario.js`'s byte pin and needs nothing more. A one-off Node fetch to api.supabase.com needs
`NODE_USE_ENV_PROXY=1`. **Replaying a report INTO THE PAGE:** `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions with `.submit(a)`; headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. **SPX A/B:** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h` from a
worktree snapshot, `xargs -P4`; boards: `tools/board-ab.js`.

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1: the AI never uses Cutty
Shark's ability (an SPX policy). B2: the classic board offers its attack only. C: the J52 tag on hand cards. D: J45's chain and priority
picture, with J43's arrow (mock first; the user's call). The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
