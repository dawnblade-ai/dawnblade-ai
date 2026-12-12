# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 71 — CEO session_013xG9xCA1qZm2S4q3rx7QJJ, 2026-12-12, at v7.99)

**MODEL: sonnet · EFFORT: medium · NOW: P3, the CR census (PART 5's P3 row, `ALPHA-TIMELINE.md:175`; read only that row and the files below). Then T3 (opus · medium, a fresh thread).**

**DONE (handoff 71, v7.99 live):** **J56 first** (a shipped bug, tester on iPhone): a pile opened by a tap (their soul) closed itself or stuck.
Cause: `ui/table.js` `press` commits a tap on pointer-up, and the browser's own click for that touch then hit the veil the tap had just drawn.
Fix: `ghostEat` (same file, above `press`) eats the one click after a committed tap at that spot (0.7 s, 24 px). Every pile browser has a
foot **Close** in the thumb zone (`ui/panels.js` `PileFoot`, `ui/mat.css` `.pfoot`, the tester's wish). Drill: `tools/ui-drive.js --only mat`,
the "J56" block. J56 marked `fixed`. **T2 shipped as design:** `docs/TUTORIAL.md` (the `ctx.kind "tutorial"` field, the primer, the TIPS
table, coach on, log open, tips off, T3's build list in §9) + `docs/crescendo/mockups/tutorial-1-tip.html` (primer + tip, 393x852).
Gate: 5078 pass · 0 fail · 5 skipped; scenes and fairness clean; mat drive PASS Chromium + WebKit (4 sizes; sabotaged: the J56 block fails without `ghostEat`); flow drive 216 PASS; livecheck ALL PASS.

**NOW — P3 (Sonnet; no engine, parser, AI or server code).** The row says it all: pin the CR's chapters verbatim with a tool (model:
`tools/pin-crkw.js`, which fetches chapter 8 from `https://rules.fabtcg.com/en/cr/08-keywords/` and writes `data/crkw.js`; never by hand),
then `tools/cr-census.js` → `CR-COVERAGE.md` (GENERATED), each relevant rule one verdict (guarded / cited-only / drill-only / approx-ledger
/ **GAP**); reuse `tools/crindex.js`'s citation scan (it writes `CR-INDEX.md`) rather than a second scanner. **Also for T3:** pin the quotes
`docs/TUTORIAL.md` §3's TIPS table needs; three rows say "P3 finds" (the resource/pitch rule, action points, equipment): name the rule
numbers in CR-COVERAGE.md so T3 can cite them. Keep the pinned file out of the page's loaded scripts unless T3 needs it (then a `<script src>`,
no build step). This is the Sonnet trial (PART 5): if it ships clean, Sonnet keeps steps like it.
**THEN — T3 (opus · medium):** build `docs/TUTORIAL.md` §9, in that order; the doors are `ui/app.js` `onTrain` (title, passes `ctx: null`
today) and `picked` (`kind "tutorial"`); `ui/circuit-play.js` `gameOf` returns null for a tutorial.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week. RUN ORDER (PART 5):
P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → **P3** → T3 → J55 → S1 → …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 71: none new after J56). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J55 (planned), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.99** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.99 (fn v346). USER RULINGS: `docs/ALPHA.md` §1.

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
