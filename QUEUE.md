# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 84 — CEO session_013xG9xA1R7JfEUq4Fsb9C7G, 2026-12-13, at v8.12)

**MODEL: opus · EFFORT: high · NOW: P5b3, the CR gaps of chapter 6's last section (6.6 triggered effects), 20 GAP. Then P6 (see ALPHA-TIMELINE.md).**

**DONE (handoff 84, v8.12 live): P5b2, CR 6.4–6.5.** `CR-COVERAGE.md`: 6.4–6.5 35 GAP -> **0** (ch 6 now 33 guarded, 37 ledger,
20 GAP). No engine behaviour changed. Quotes in `effects.js`: above `preventDamage` (6.4.2/2a/3, 6.5.5/6), its unpreventable
branch (6.4.10h), the shields block (6.4.10i, 6.4.2b, 6.4.4, 6.4.5), the pool (6.4.10j), `arcaneHit`'s general prevention
(6.4.10c), `insteadKinds` (6.4.1, 6.4.6, 6.4.7/7a/7b). Drills: `test/cr6.test.js` +5 (11 now; four sabotages each caught).
Records: new `unpreventable-spares-shields`, `replacement-kinds-the-pool-prints` (grep `since:"v8.12"`); extended
`prevention-target-and-source` (6.4.10d/e), `ward-spend-order` (6.4.10f, 6.5.1–6.5.2b). Pins: approx 88->90 (stated 47), crindex
274 / 242 guarded / 29 drill-only. **Open reading (not a bug, recorded):** a "can't be prevented" hit leaves a one-event shield
waiting; CR 6.4.10h + 6.4.10i might use it up. Only Murkmire Grapnel prints it. Ask the user only if a tester trips on it.

**NOW — P5b3 (opus · high): CR 6.6.** `CR-COVERAGE.md` chapter 6 GAP table (20: 6.6.1–6.6.6b). Leads: trigger limits (6.6.1a,
6.6.5e) = `oncePerTurn`/`weaponUsed` at `judge.js:1781`, `effects.js:4336`, `:6735` and Malefic Incantation's "Once per turn,
when you play"; order (6.6.6b) = EXTEND `simultaneous-trigger-order`'s `cr` (tools/approx.js:146; `judge.js:6103`); delayed
triggers (6.6.3/3a) = Intimidate `effects.js:304`; no retroactive trigger (6.6.2a, 6.6.5a) and a replaced event not triggering
(6.6.5b: a hit fully prevented is no hit, CR 7.5.5, already drilled). Same method: quote verbatim at the site, drive in
`test/cr6.test.js`, sabotage, or a stated record + pool probe (pins `test/approx.test.js` ~:300/~:378, `test/crindex.test.js` ~:148).
**Traps:** a SECTION number in a comment ("CR 6.6") counts as a citation: write "chapter 6". `npm run crindex` AFTER the changelog
(it cites rules too). `named()` in approx.test.js reads the pinned pool's text, so census with it before pinning a list.
RUN ORDER: … P5b ✅ (v8.11) → P5b2 ✅ (v8.12, 6.4–6.5) → **P5b3** → P6 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 84: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.12** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.12 (fn v372). USER RULINGS: `docs/ALPHA.md` §1.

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
