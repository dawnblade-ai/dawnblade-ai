# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 82 — CEO session_013xG9x8VhfMNvTuH3zhjCC5, 2026-12-13, at v8.10)

**MODEL: opus · EFFORT: high · NOW: P5b, the CR gaps of chapter 6 (effects: discrete, continuous, triggered, replacement, prevention), 81 GAP. Then P6 (see ALPHA-TIMELINE.md).**

**DONE (handoff 82, v8.10 live): P5a, CR chapters 5 + 9.** `CR-COVERAGE.md`: ch 5 53 GAP -> **0** (48 guarded, 30 ledger); ch 9
17 -> **0** (19 guarded, 6 ledger). **One real bug fixed (CR 5.3.4d):** a melded card resolved its LEFT side first; `parser.splitFx`
now runs the right side's ops first (no pool card's outcome changed, the feed order did). Quotes at `judge.js` (doPlay's split/X
blocks, `doAddPay`, the attack-target, `abCostWhy`, the hero-ability `activateIf` gate, `holdPlay`, the defence-reaction wall and the
"where the card went" paragraph), `parser.js` (`weaponCost`, `isSplit`, `splitFx`, Wax On's while-static) and `effects.js` (mark,
`wearMark`, the leave-the-arena header, transcend, the addPay rider, Dorinthea, Arakni's static). Drills: the new `test/cr5.test.js`
(7; sabotaged: meld order, `wearMark`), one new drill in `test/boardcost.test.js` (CR 5.1.8a), and eight titles renamed to name the
rule they drive (iceeternal, dorinthea, actgate, defstatic, arakni, soulbanish, split x2, judge). Eleven stated ledger records with
pool-scan probes (`no-alternative-costs` … `split-card-names-and-pool`; grep `since:"v8.10"` in tools/approx.js). Pins: approx 74->85
(stated 42), crindex 238 rules / 214 guarded / 21 drill-only / prose 0. **Traps met:** an approx probe body must name `pool()` (or
another REACHES token) itself, a helper that calls it does not count (`test/approx.test.js` "every probe reaches"); in approx.test.js
`P` is priority.js, the parser is `PR`; `H.runOps` takes `[["mark", 1]]`-shaped ops and needs `actor` set.

**NOW — P5b (opus · high): CR chapter 6.** `CR-COVERAGE.md:490–581` (81 GAP: 6.1 discrete, 6.2 continuous, 6.3, 6.4 replacement
incl. 6.4.10b–j, 6.5, 6.6; read the section heads in `data/cr.js` first). Same method: quote at the engine site (`effects.js`
`runOps`, `linkPumps`, the `instead` readers `rxPump`, prevention `prevention-is-per-damage-type`), drive it in a new `test/cr6.test.js`
(copy `test/cr5.test.js`'s `table()`/`walk()`/`real()`), or an honest stated ledger record with a pool-scan probe (pins:
`test/approx.test.js` ~:294 record count, ~:372 stated; `test/crindex.test.js` ~:138). Regenerate: `node tools/cr-census.js`, `node
tools/crindex.js`. Chapter 6 is big: if it runs long, ship 6.1–6.3 as P5b and leave 6.4–6.6 as P5b2 (CEO default).
RUN ORDER: … P4b ✅ (v8.09) → P5a ✅ (v8.10) → **P5b** → P6 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 82: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.10** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.10 (fn v368). USER RULINGS: `docs/ALPHA.md` §1.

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
