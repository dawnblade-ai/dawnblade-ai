# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 74 — CEO session_013xG9xBYRCsgBS1mvQS59aw, 2026-12-12, at v8.02)

**MODEL: opus · EFFORT: medium · NOW: J55, Arakni's Agents on the mat, a livelier die roll, the silent moments given lines (`ALPHA-TIMELINE.md:152`). Then S1.**

**DONE (handoff 74, v8.02 live): T3b, the tutorial coaches. T3 is complete.** In a tutorial (`ui/app.js` TableScreen, `railOn`): a rail over
the foe's half (`.tut-rail`, `ui/flow.css`) with the log's last two lines (a tap opens the menu's log: Menu `view` prop) and, on your move,
the Coach's call + its WHY (`DawnSparring.explain`, memoized on the state). The coach is on in every tutorial; the menu toggle is that game's
last word (Menu `coach` prop; the store untouched). Settings: "Tutorial tips" + "Show tips again" (`ui/menu.js` `tipRows`: at a table only
in a tutorial, in the title's Settings always). Tips: the hero row (quotes `heroCard(0).tx`; fires on a legal hero `activate`; 10 of 17
heroes reach it) and four keyword rows (dominate, overpower, piercing, phantasm; CR 8.3.x verbatim) via the new judge reader
`linkKwsNow(g, names)` (printed via `hasKwNow`, plus a granted one-card cap / piercing on `pend`, minus `loseKw`). Stealth's CR row
"means nothing": no tip. Census moves: `hasKwNow` left keycensus's trainer-only set. Drill +2 tests (sabotaged three ways); the tutorial
drive checks the rail's line/why, its box clear of hand/hub/your half/every tip, the log strip, the per-game coach toggle (sabotaged).
**CEO default, user may overrule:** the rail sits over the foe's half and can cover the top of an attack card in the stage while it shows.
Gate: 5089 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; ui-flow-drive (all) 216 PASS · 0 FAIL; livecheck ALL PASS (a first run hit a
transient CDN tunnel error; rerun clean); server v8.02 (fn v352). Not rerun: `npm run play`/chaos (the only engine change is a new pure reader no policy asks).

**NOW — J55 (opus · medium), UI only, the engine's choice untouched** (`node tools/reports.js show J55`; mark it `fixed` when shipped):
1. **Arakni's Agents on the mat:** the six Chaos Demi-Heroes `engine/build.js:147` `agentsOf` derives (and :164/:301 notes; `_isAgent`
   :445). Show them on Arakni's mat (`ui/mat.js` hero cell :158), the current one marked, each tappable to its card (the card sheet the
   mat cells already open). Ask the build/state, never card text in the UI.
2. **F4's die roll animated:** `ui/flow.js` `SitDown` :297 (the `sg.die` branch :318; `seatingLocal` sets `die: true` :115–117). A
   real roll per MOTION.md, honouring reduced motion; the drive's F4 checks (`tools/ui-flow-drive.js` rematchJourney reads `[data-b="coin"].die`).
3. **The silent moments:** a drive that logs each state change with no `announce.say` line (`engine/announce.js`), the worst few given a
   line (feed-voice rules; `noopvoice`/`feedvoice` drills).
If it will not fit one thread, ship (1) alone and split (2)+(3) in the handoff.
**THEN — S1** (opus · high, the strategy miner). RUN ORDER: … T3 ✅ → **J55** → S1 → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 74: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J55 (planned), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.02** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.02 (fn v352). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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
