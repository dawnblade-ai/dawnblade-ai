# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 70 — CEO session_013xG9xBVnSjQ8NAnhAL6619, 2026-12-12, at v7.98)

**MODEL: opus · EFFORT: high · NOW: T2, the tutorial's design (`docs/TUTORIAL.md` + one 393x852 mock; PART 5's T2 row, `ALPHA-TIMELINE.md:146`; read only that row, the J55 quote at :104, and the files below). Then P3 (sonnet · medium, a fresh thread).**

**DONE (handoff 70, v7.98 live):** T1 — the Dummy left play.html. F2's lead card is **Tutorial** (`ui/flow.js:102–103`, id `tutorial`, lit with
`modes().local`), the title's link reads "Tutorial" (`ui/flow.js:214`, still `data-b="train"`), and both seat the hero against ITS OWN MIRROR:
`ui/app.js:373` (`picked`: `kind "tutorial"` → `foe: k`) and `:476` (`onTrain`). `ui/session.js` has no Dummy seat (`?foe=dummy` falls back to a
hero). The Circuit shows a Dummy record only where one exists and no longer replays it; its sixth best is now "Mirror, fastest win"
(`ui/circuit-view.js` `bestTiles`, the C1 mock follows). Classic keeps its Dummy (CLAUDE.md). QUEUE item H closes as moot.
Inbox: **J55** (a wish: Arakni's Agents on the board, a livelier roll, more announcements) is recorded in PART 5 and planned as step J55 after T3; marked `seen`.
Gate: 5078 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; flow, circuit, hero drives PASS (Chromium); livecheck ALL PASS.
**A shipped bug fixed first:** `ui/model.js` `seenCard` (J37's ON HIT chip) threw on the arsenal (one card, not a list), so a game could end with
no result screen (ui-chaos: 4 of 19 games, also on v7.97). Fixed; drill `test/ui-seencard.test.js`; the 4 replays are clean. WebKit drives not run this thread.

**NOW — T2 (design only; no engine code).** Decide and write: the primer, first-time tips (one per mechanic, each with the CR line; P3 pins the
CR), coach on (`ui/menu.js:25` reads `K_COACH`, `ui/flow.js:32`), the log open, the review (T5), "tips off". Pointers: how a tutorial game is
told apart today — it is NOT: `sit()` gets `kind: "tutorial"` but the session and `ui/circuit-play.js:59–67` record it as an ordinary `ai`
game, so "tutorial games do not count on the Field" needs a `ctx` (as `camp`/`daily` do, `ui/app.js:286`) — design that field. The TIPS table
T3 builds: key → the judge reader that detects it (`engine/judge.js` `moves`/`legal`, `linkNow`) → CR quote → player line (feed-voice rules,
CLAUDE.md "Feed and voice"). Hidden hands: `HIDDEN-HANDS.md`. The mock goes in `docs/crescendo/mockups/` beside `flow-4-sitdown.html`.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week. RUN ORDER (PART 5):
P1 ✅ → P2 ✅ → T1 ✅ → **T2** → P3 → T3 → J55 → S1 → …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 70: none new after J55). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J55 (planned), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.98** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.98 (fn v344). USER RULINGS: `docs/ALPHA.md` §1.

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
