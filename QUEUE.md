# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 69 — CEO session_013xG9xB99UXiZtbGxAQRhfk, 2026-12-12, at v7.97)

**MODEL: opus · EFFORT: medium · NOW: T1, retire the Dummy from play.html (PART 5's T1 row, `ALPHA-TIMELINE.md:140`; read only that row and the files below). Then T2 (opus · high, a fresh thread).**

**DONE (handoff 69, v7.97 live, server fn v342):** P2 — the witness's oracle. `effects.runOps` hands its optional tap the state before
and after each op (`engine/effects.js` `_one`, ~:1465 and the loop at ~:3530); `tools/oracle.js` checks draw, res, life, rune, token,
buffNext, gaNext, ga, discardRandom and arcane (arcane one-sided: the engine keeps no prevention record). Full Sharp census, 578 games:
**12,364 ops checked, 0 contradictions**, 0 stalls, 0 refusals. `WITNESS.md` now lists the NOOPS THAT RESOLVED (7,189 resolutions, 25
reasons, 73 cards): most name where they are honoured (costs, restrictions, statics), so it is the list P6–P11 CONFIRM by scene, not all
gaps. Drill `test/oracle.test.js` (each check: real engine passes, skipped branch fires; draw sabotaged for real). J53: the user's note
("the small card backs under the health bars, 4 should be 2") is exactly what v7.96 fixed; marked with it.
Gate: 5076 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; chaos 289 games 0 findings; livecheck ALL PASS.

**NOW — T1 (exact pointers, at v7.97):** `ui/flow.js:102` (the lead "Train on the Dummy · Start here" way), `:113–114` (`seatingLocal`'s
dummy branch), `:214` (the title's "Train" link, `data-b="train"`), `:226–227` (the `on`/`icon` maps), `:298`/`:305` (f4's dummy foe);
`ui/app.js:54`, `:56`, `:230`, `:299`, `:372`, `:391` (`onDummy`), `:397`, `:406`, `:412`, `:417`; then `grep -n dummy ui/session.js ui/circuit*.js`
and `tools/ui-flow-drive.js` (`dummyJourney`, ~:1100) plus every drill that walks it (`grep -ln "dummy" test/ui-*.test.js tools/ui-*.js`).
The "Start here" slot becomes the tutorial placeholder (an AI mirror until T3). CEO default (user may overrule): the classic board
(`?ui=classic`) keeps its dummy as the internal regression harness; update CLAUDE.md's "dummy seat" line to say so. QUEUE's item H closes as moot.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; training the AI validates every card line and CR rule; the Dummy leaves play.html; every hero gets a tutorial; the torch is handed
over for the week. RUN ORDER (PART 5): P1 ✅ → P2 ✅ → **T1** → T2 → P3 → T3 → S1 → …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate (a
stall or contradiction in the Sharp census fails the release, ~3 min on 4 cores now) · a prevention record in state (who prevented how
much), so the oracle can judge arcane and damage in both directions.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 69: fixed 37 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.97** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.97 (fn v342). USER RULINGS: `docs/ALPHA.md` §1.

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
