# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 86 — CEO session_013xG9x87drcxjqZy6RJbbcn, 2026-12-13, at v8.14)

**MODEL: opus · EFFORT: high · NOW: S2 round 1, deeper strategy: make ONE of STRATEGY.md's strongest candidates an SPX policy, A/B it, ship it only if it wins. Then P7.**

**DONE (handoff 86, v8.14 live): P6, viseraibw + blaze + prism, every never-fired line forced.** ONE REAL BUG FIXED: Seven Sin Nebula
could never attack (its gate "if you've played a card from a banished zone this turn" was parsed as `playedNamed` = a card NAMED
"card from a banished zone"); now `activateIf.kind "banPlayed"` (`parser.js`, above the `playedNamed` reader) answered off `hist.banPlay`
(`effects.activateIfOk`, `ACT_IF_KINDS`; census pin in `test/condcensus.test.js`). Scenes: `tools/scenes/viseraibw.js` (6, new),
`prism.js` (4, new), `blaze.js` (+6 = 8): every NEVER FIRED witness line (mostly go again, a flag the witness never counts as an op:
read off the action point), the two GEAR NEVER USED pieces (Nebula, Olde Leather Boots, Iris of Reality), and all three heroes' own
abilities DRIVEN. Each sabotaged in the engine and caught. Cold judge (Sonnet): every `want` correct; its REWORK (Blaze's ability only
inspected; Pull from Beyond's blue case) is done. Its leftover coverage asks (not values), for a later pass: Nebula's {t}, Malefic's verse
tick and death, Opt 2's look, Guardwell, Spellvoid, the Herald search's decline / non-Herald / outside-action-phase paths (all in
`test/figment.test.js` already). Gate: 5185 tests, 0 fail, 5 skipped; scenes 122/0 (+16 since); fairness 0; play 816 games 0/0/0;
chaos clean. Server v8.14 (fn v376). WITNESS.md NOT regenerated (`node tools/witness.js '' '' 1 --write`, slow): Nebula should now show use.
**LESSON for P7–P11:** a scene's settle loop must stop when nothing is in flight (`!pend && !stack.length`); passing on an open chain
ends the turn and resets the action points you meant to read. Copy `settle` from `tools/scenes/prism.js`.

**NOW — S2 round 1 (opus · high):** ALPHA-TIMELINE.md's S2 row. Pick the strongest candidate in `STRATEGY.md:12–43` that a policy can
act on (most are "attacks/turn": e.g. Dash +2.70, Boltyn +2.46; Azalea "arsenal plays" +2.30), read its hero's section (`STRATEGY.md:44`
on), and write it as ONE SPX-gated policy in `engine/sparring.js` (the gate pattern: `envOf` at `sparring.js:1743`, the gate list near
`:136–205`). It reads judge readers only, never card text. Measure per CLAUDE.md "The AI": A/B the hero's seat at 3 seeds
(`SPX<GATE>=none node tools/tourney.js <hero> '' 12` vs `=<hero>`, `xargs -P4`), 6–12 if unresolved; then the full ladder
(`npm run play '' '' 3`: 0 refusals/violations/stalls). A win gets a `CALL_WHY` line and goes into STRATEGY.md as VALIDATED with its
numbers; a loss is recorded there as tried (one line) and S2 round 2 (after P8) picks the next. THEN: P7 (bravo, dorinthea, kayo;
opus · medium), the same recipe as P6.
RUN ORDER: … P5b3 ✅ (v8.13) → P6 ✅ (v8.14) → **S2** → P7 → P8 → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 86: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.14** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.14 (fn v376). USER RULINGS: `docs/ALPHA.md` §1.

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
