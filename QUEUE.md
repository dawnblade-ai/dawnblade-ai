# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 83 — CEO session_013xG9xBndDr6xvWMaah143n, 2026-12-13, at v8.11)

**MODEL: opus · EFFORT: high · NOW: P5b2, the CR gaps of chapter 6's last three sections (6.4 replacement + prevention, 6.5 their order, 6.6 triggered effects), 55 GAP. Then P6 (see ALPHA-TIMELINE.md).**

**DONE (handoff 83, v8.11 live): P5b, CR 6.1–6.3.** `CR-COVERAGE.md`: 6.1–6.3 26 GAP -> **0** (ch 6 now 17 guarded, 18 ledger,
55 GAP). No engine behaviour changed: the engine already did each rule. Quotes in `effects.js` at `runOps`' op loop (6.1.1/6.1.2),
the condition loop's `condMetNow` call (6.1.3), the end phase's step (8) "THIS TURN" (6.2.1/6.2.2/6.2.2a), `buffNext` (6.2.4),
`revWard` (6.2.2b), above `halveN` (6.3.1–6.3.3, stage 7 before 8). Drills: the new `test/cr6.test.js` (6; sabotaged: op order,
the buffNext sweep). Three stated records (`continuous-effects-summed`, `continuous-effects-apply-silently`,
`properties-recomputed-on-read`; grep `since:"v8.11"`). Pins: approx 85->88 (stated 45), crindex 251 / 225 guarded / 23 drill-only.
**Trap met:** a comment naming a SECTION ("CR 6.1-6.3") counts as a drill-only citation of CR 6.1 and 6.3: write "chapter 6".

**NOW — P5b2 (opus · high): CR 6.4–6.6.** `CR-COVERAGE.md:500–554` (55 GAP). Engine sites: `effects.js:1040` `preventDamage`
(6.4.10b–j, 6.5.5), `:4865` `insteadKinds` (6.4.7 self-replacement: Arcane Polarity, driven in `test/blaze.test.js:272`),
`wardNext` at `:2149`/`:3281` (6.4.10i fixed-prevention, Throw Caution in `test/cr6.test.js`), triggers: `judge.js:6103`
(4.1.8a order), `:4151`. Existing records to EXTEND (add the CR numbers to their `cr` field rather than a new record):
`simultaneous-trigger-order` (tools/approx.js:146, 6.6.6b), `prevention-target-and-source` (:299, 6.4.10d/e), `ward-spend-order`
(:387, 6.4.10f, 6.5.1). Same method as P5b: quote verbatim, drive in `test/cr6.test.js`, sabotage, or a stated record + probe
(pins `test/approx.test.js` ~:300 and ~:378; `test/crindex.test.js` ~:148). If it runs long, ship 6.4–6.5 and leave 6.6 (CEO default).
RUN ORDER: … P5a ✅ (v8.10) → P5b ✅ (v8.11, 6.1–6.3) → **P5b2** → P6 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 83: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.11** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.11 (fn v370). USER RULINGS: `docs/ALPHA.md` §1.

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
