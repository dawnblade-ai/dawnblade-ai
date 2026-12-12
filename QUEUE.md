# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 66 — CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-12, at v7.94)

**MODEL: opus · EFFORT: medium · NOW: P1 · READ ONLY: this section and, in `ALPHA-TIMELINE.md` PART 5, the WEEK 1 table, the tutorial track with its RUN ORDER, and the model list (`grep -n` them, read those line ranges). Grep everything else.**

**RULING (user, 2026-12-12): NO ranked or multiplayer launch yet.** Polish single player first: testing, the CR, and small gains across the
player-vs-AI experience. **Training the AI is how we validate every line of every card and every relevant CR rule.** Multiplayer (a seasonal
ranked hero draft, ranked 4- and 8-player tournaments, casual public lobbies with every mode, and a time solution; Arena's rope considered)
is designed and built in WEEK 2, and launches only once the game is polished. Handoff 65's VICTORY DAY track (PART 4) is superseded.
**RULING (user, 2026-12-12): multiplayer is NOT gated or hidden. The user is the only tester of the single-player version.**
**RULING (user, 2026-12-12, last): the DUMMY LEAVES THE GAME; every hero gets a TUTORIAL** (a mirror match with extra text, the log, the coach,
and heuristics and mnemonics from the best strategies found). Keep perfecting the AI in every matchup; explore deeper strategies and win
conditions. **The torch is handed over for the week: build thread by thread without interruption; the user talks through the inbox.** PART 5's
"TUTORIAL AND STRATEGY TRACK" has the steps (T1–T5, S1–S2) and the RUN ORDER, which supersedes the WEEK 1 table's day column.

**DONE (handoffs 65–66, the CEO review, no release):** the gate re-run on v7.94 in a clean worktree on 2026-12-12: npm test 5054 tests ·
fail 0 · skipped 5; scenes 107/0; fairness clean. The two-week plan is ALPHA-TIMELINE.md PART 5: WEEK 1 (P1–P17, single-player polish, with
a measurable EXIT BAR) and WEEK 2 (D1–D2 design, B1–B11 build). Measured gaps: only 116 of the 456 card names appear in an in-play scene; the
CR has ~1,380 numbered rules and our code cites 131; MATCHUPS.md dates from v7.54.

**NOW — P1, the witness (census half).** Build `tools/witness.js`. It runs self-play over every hero pair (both turn orders, Sharp vs Sharp,
a few seeds; reuse `tools/selfplay.js`'s `match`/`play`, as `tools/card-fate.js` does), and counts, for each card × printed clause, how many times
the clause fired. Read the fired clauses from the engine's own record (the ops `effects.runOps` resolved, or the announcer's events), never
by re-parsing in the tool. It writes `WITNESS.md` (GENERATED; a header saying how to rerun it): per hero deck, the cards never played, the
clauses never fired, and the fired counts. Add a drill that a known card's clause is counted, sabotaged once to see it fail. Find the
cheapest honest hook, never a mirror of an effect. **Pointers (CEO pre-read, so you need not explore):** `tools/selfplay.js:107`
`play(g, limit, {observe(before, after, a, s)})` is the per-transition hook `tools/matchups.js` already uses (v7.48); `engine/effects.js:1452`
`const runOps = (s, ops, srcName, srcCard)` is a closure inside the effects factory (see `test/helpers/judged.js` for how a ctx is built), so a
per-op record needs a test-only ctx option; `tools/card-fate.js` shows a tool reading fates off transitions. Scene coverage per deck at v7.94
(card names quoted in `tools/scenes/*.js` / distinct names in `W.DECKS[k]`): viseraibw 2/25 · blaze 2/23 · prism 2/23 · bravo 3/29 ·
dorinthea 3/28 · kayo 5/26 · viserai 5/26 · arakni 6/30 · iyslander 7/30 · gravy 7/29 · fai 8/32 · briar 9/31 · enigma 10/32 · dash 8/25 ·
azalea 10/31 · boltyn 10/26 · lyath 12/29 (this is P6–P11's order unless the witness says otherwise).
**In the background, same thread:** `node tools/matchups.js '' '' 4 --write` from a clean worktree snapshot (the AI's report card at v7.94).
**With the commit:** copy the 2026-12-12 ruling (PART 5's quote) into `docs/ALPHA.md` near the top. Tools and docs only: no APP_VER bump
unless the page changes. **THEN:** none: P2 is `opus · high`, so it gets a fresh thread. **Why the witness matters twice:** its census also feeds S1's strategy miner, so
record what each transition did in a form a later tool can read again (a JSON census beside WITNESS.md).

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows
the CR quote behind it. (Details: PART 4.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 66: fixed 35 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark it `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21. J8 and J33–J39
are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.94** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.94 (fn v336). USER RULINGS: `docs/ALPHA.md` §1.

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
