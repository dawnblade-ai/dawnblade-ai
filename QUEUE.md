# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 87 — CEO session_013xG9xCYp3ccwYDdQCfzShV, 2026-12-13, at v8.14)

**MODEL: opus · EFFORT: medium · NOW: P7, every card, every line, for kayo, bravo and dorinthea (ALPHA-TIMELINE.md's P6–P11 row; the P6 recipe). Then P8.**

**DONE (handoff 87): S2 round 1, TRIED, NOT SHIPPED (no release; live stays v8.14).** Azalea's "arsenal plays" (d +2.09) became two
policies, each A/B'd on her seat at 48 seeds (768 games per arm, `TOURNEY_S0` chunks, `xargs -P4`, ~2 min): SPXARSKEEP (a payment
keeps the attack the arsenal step would store) 445 -> 446; SPXLOADFIRST (Death Dealer loads an empty arsenal first) 445 -> 437. Both
noise, 0 refusals/violations/stalls. LOADFIRST moved its mechanism (loads 51 -> 83 of 84 chances) and NOT the feature (arsenal plays
0.97/turn both ways): the feature is an outcome of winning. Code on commit `bdb6e27` (branch claude/upbeat-faraday-jlkbt6), reverted.
On main: `tools/strategy.js` gains the **S2 ledger** (`S2` array, printed as its own STRATEGY.md section, pinned by
`test/strategy.test.js`); STRATEGY.md regenerated at v8.14; LESSONS.md "S2 round 1". **S2 round 2 rule:** before writing a policy,
probe in ~30 games (an `observe` hook on `selfplay.play`) that the mechanism MOVES THE FEATURE; only then A/B for wins. Round 2's
candidates: Prism "reactions held" (-1.25), Kayo / Lyath "took/link" (a defence read), Dash "blue pitch" (`pitchPick` already pitches
highest first, so probe what else starves blues).

**NOW — P7 (opus · medium):** the P6 recipe, for kayo, bravo, dorinthea (WITNESS.md: kayo `:43` 9 findings, bravo `:230` 18,
dorinthea `:349` 22; regenerate the witness first ONLY if it is cheap: `node tools/witness.js '' '' 1 --write` is slow). Scenes go in
`tools/scenes/kayo.js` (277 lines), `bravo.js` (219), `dorinthea.js` (218): force every NEVER FIRED line and every GEAR NEVER USED
piece, and drive each hero's own ability. Copy `settle` from `tools/scenes/prism.js` (stop when `!pend && !stack.length`). Sabotage
each in the engine and see it fail. A line that CANNOT fire is a bug to fix (P6 found Seven Sin Nebula's gate). Then a cold judge
(subagent, `model: sonnet`, a small brief: the scene files + the witness lines). Gate per CLAUDE.md, then ship v8.15. Too big for one
thread: ship kayo + bravo, split dorinthea into P7b.
RUN ORDER: … P6 ✅ (v8.14) → S2 round 1 (tried, no ship) → **P7** → P8 → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js`: the "does the mechanism move the feature" census, before any S2 A/B.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 87: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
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
