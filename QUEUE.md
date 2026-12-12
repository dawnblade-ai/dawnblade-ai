# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 79 — CEO session_013xG9xCPs2UDpXyv5cBG1Si, 2026-12-12, at v8.07)

**MODEL: opus · EFFORT: high · NOW: P4a, the CR gaps of chapter 4, game structure (`ALPHA-TIMELINE.md:181`, split here). Then P4b, chapter 7 (opus · high).**

**DONE (handoff 79, v8.07 live): J57, autosave.** A single-player game (AI, tutorial, Daily, campaign) writes its recipe (`replay()`
plus its ctx) to ONE slot, `dawnblade.crescendo.save`, after every accepted step (`ui/session.js` `SAVE_KEY`/`readSave`/`writeSave`/
`clearSave`, the surface's `save(ctx)`; called from the table's `onStep` in `ui/app.js` TableScreen). The title offers **Resume**
(`ui/flow.js` Title, `data-b="resume"`; Single player stays beside it; a server seat still wins the slot). `openLocal({resume: rec})`
re-deals and re-applies every action through `judge.reduce`; a refused save throws, the app clears it and says so (screen "fail").
Game over (concede too) clears it. **CEO defaults (user may overrule):** one slot (a new game overwrites it at its first step); a
resumed tutorial restarts its tips and skips the primer; the scoresheet (pad) and log restart at the resume. Drill `test/autosave.test.js`
(+2, sabotaged twice); drive `tools/ui-autosave-drive.js` (new, 393x852, Chromium + WebKit: ALL PASS). Gate 5102 pass · 0 fail · 5
skipped; scenes 0 exit; fairness clean; ui-flow-drive 215 PASS (one "lean, no relay" Chromium miss, PASS alone: a flake), ui-drive exit 0, ui-chaos CLEAN, livecheck ALL PASS.

**NOW — P4a (opus · high): CR chapter 4 gaps.** `CR-COVERAGE.md:476–528` (chapter 4: 15 guarded, 8 ledger, **40 GAP**, listed from
:484). Many GAPs are definitions the engine obeys unnamed: for each, either cite it where the engine does it (+ a drill that asks the
engine), or an honest `tools/approx.js` entry, or ask the user (the verbatim quote in the repo). Regenerate with `node tools/cr-census.js`
(and `tools/crindex.js`; `test/crindex.test.js` pins the counts). End of turn / end phase: `effects.beginEndPhase`; phases:
`engine/priority.js`. P4b (chapter 7, `CR-COVERAGE.md:687–736`, 37 GAP from :695) is the next thread, same model.
RUN ORDER: … S1 ✅ (v8.06) → J57 ✅ (v8.07) → **P4a** → P4b → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 79: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.07** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.07 (fn v362). USER RULINGS: `docs/ALPHA.md` §1.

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
