# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 77 — CEO session_013xG9xADvBbAhdpDy7qMUVx, 2026-12-12, at v8.05)

**MODEL: opus · EFFORT: high · NOW: S1, the strategy miner (`ALPHA-TIMELINE.md:153`; J57 is the row under it). Then J57 (autosave), opus · medium.**

**DONE (handoff 77, v8.05 live): J55 part 3, the silent moments.** `tools/silence.js` (new): self-play census of public changes with
no `announce.say` line. v8.04: 989 of 5059 public changes over 48 games silent (3 in 4 the chain closing); v8.05: 31. `engine/announce.js`:
a `close` line (CHAIN CLOSED, CR 7.7.1; the log says it, `ui/announce-view.js` makes no beat of it), a layer that resolves with no effect
line said resolving with its "Next … +N" grant (`resolvedLayer`, CR 5.3.1), a hero ability that resolves at once said by the hero (card
null), and EVENTS for enters play / enters with counters / loses its counters / burns bright. `test/announce.test.js` +5 (each
sabotaged); `test/crindex.test.js` pins 132 rules / 123 guarded. Gate 5097 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean;
livecheck ALL PASS; server fn v358. No play.html drive was run (log-only lines + effect slabs; `test/ui-announce.test.js` passes).
What stays silent (31): a card moved by a prompt's answer (hand↔deck↔graveyard, face-down arsenal by an effect) and end-phase counters.
**Seen in the census, not fixed:** tokens missing from the pool — "no card named \"spectral shield\" / \"Might\" / \"agility\" in the
database — token not created" (QUIET by design, so honest, but a real gap in play); worth a card-pass look (`node tools/silence.js 48`).

**NOW — S1 (opus · high), the strategy miner.** `tools/strategy.js` → `STRATEGY.md` (GENERATED). Hooks: `tools/selfplay.js:124`
(`opts.observe(before, after, action, seat)`), `tools/matchups.js:91` `observeGame` (the pattern to copy: judge readers only),
`tools/witness.js:89`. Per hero and matchup, winners vs losers: damage per turn, block-or-take, arsenal use, pitch order, go-again
chains, held vs spent reactions, the life threshold where the race flips. Candidates ranked by effect size; no policy change in S1.
**THEN — J57 (opus · medium): autosave a single-player game after each move** (tester, 2026-12-12, recorded in ALPHA-TIMELINE.md).
Start at `ui/session.js:48–74` (the localStorage store, `LAST_KEY`); the carried "a reload loses `deckSeed`" is the same work. A
finished game forgets its seat (`ui/app.js` `s.forget`). No mid-game export (the tester said so).
RUN ORDER: … J55 ✅ (v8.03–v8.05) → **S1** → J57 → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 77: none new; J57 marked `seen`, scheduled). Open `seen`: J57, J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.05** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.05 (fn v358). USER RULINGS: `docs/ALPHA.md` §1.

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
