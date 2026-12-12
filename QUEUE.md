# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 73 — CEO session_013xG9x9uXuHzcyqbizVXNKr, 2026-12-12, at v8.01)

**MODEL: opus · EFFORT: medium · NOW: T3b, the tutorial's last pieces (the Coach's WHY, the log open, the tips Settings row, keyword and hero tips). Then J55.**

**DONE (handoff 73, v8.01 live): T3a, the tutorial teaches.** `ctx: {kind: "tutorial", hero, tips}` from both doors (`ui/app.js`
`tutCtx`, `onTrain`, `picked`; a non-mirror foe drops it; a rematch keeps it); F4 labels "your mirror" and fixes the foe; `gameOf` returns
null (no Field record). The primer (once per hero, `dawnui.tut.<hero>`, stored at game end; the game starts on Start). `ui/tips.js`: nine
tips as DATA, each rule quoted verbatim from `data/cr.js` by number (`quote`/`shipping`), the detector (`detect`, judge readers only),
the queue (once per game, Tips off, seen-once marks), `Primer` + `TipCard`. CEO default, user may overrule: `data/cr.js` (230 KB) is NOT a
play.html `<script>`; `TP.loadCR` injects it when a tutorial table opens. Drill `test/tutorial-tips.test.js` (sabotaged twice); drive
`tools/ui-flow-drive.js --only modes --mode tutorial` (393x852, Chromium + WebKit: primer once, 8 tips each once, Tips off holds, no Field game).
Gate: 5087 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; all mode journeys PASS; livecheck ALL PASS; server v8.01 (fn v350).

**NOW — T3b (opus · medium), docs/TUTORIAL.md §3–§6, the rest of §9:**
1. **The Coach's call with its WHY (§4):** in a tutorial, a slim strip over the table naming the coach's move and its `CALL_WHY` line:
   `DawnSparring.explain` (`engine/sparring.js:2356`, keys at :2160), rendered beside the TipCard in `ui/app.js:253` (TableScreen's
   overlay; `tut` at :164). Never over the hand, the ask or the hub; seat 0's own move only (the AI reads no hidden card).
2. **The log open (§5):** a folded strip of the last 2–3 lines of `log.current` (TableScreen), opening the menu's log view (`ui/menu.js:115`).
3. **Settings row (§6):** "Tutorial tips" switch + "Show tips again" beside the coach row (`ui/menu.js:96`): `TP.setTipsOn`, `TP.resetSeen`.
4. **Keyword and hero tips (§3's last rows):** a keyword on a link aimed at you (`judge.linkNow`) quoted from the CR's chapter-8 rows
   (`n` field in data/cr.js); the hero tip on the first legal `{t:"activate", from:"hero", uid:"hpow"}`, quoting `s.heroCard(0)`'s
   printed text verbatim. Add each to `TIPS` + `detect` (`ui/tips.js:76`) and the drill.
Drive: extend `tutorialJourney` (`tools/ui-flow-drive.js`, `TUT_LOOP`). Then tick T3 in ALPHA-TIMELINE.md (PART 5, T3 row).
**THEN — J55** (planned; `node tools/reports.js show J55`). RUN ORDER: P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → P3 ✅ → T3a ✅ → **T3b** → J55 → S1 → P4 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 73: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J55 (planned), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.01** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.01 (fn v350). USER RULINGS: `docs/ALPHA.md` §1.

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
