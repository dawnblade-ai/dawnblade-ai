# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 91 — CEO session_013xG9xAriWY7RGGbB4tjhd3, 2026-12-13, at v8.17)

**MODEL: opus · EFFORT: high · NOW: S2 round 2b — turn the two seat wins into SPX gates and take them through the ladder. Then P9.**

**DONE (handoff 91): S2 round 2's probe, SHIPPED to main as f6933d9** (tools + report only; no APP_VER bump, no server change: nothing the
page loads moved). New `tools/s2probe.js` (header = manual): one seat changed (a `DEFAULTS` knob handed to the hero's `act`, or an SPX gate
`none` vs `<hero>`), every foe, both orders; prints each feature's shift; |shift| >= 0.2 = MOVES. `strategy.js`'s `observeGame` takes an `act`.
Ledger (`tools/strategy.js` S2, round 2 rows; a new verdict "seat win", drilled + sabotaged in `test/strategy.test.js`):
Prism reactions held: no gate moves it (she holds Angelic Wrath with no Herald, Lay Low, Figment of Hope) → tried. Lyath took/link:
`takeUpTo=1` moves it but wins 23 → 8 of 64 → tried. **Kayo `takeUpTo=2`: 579 → 613 of 768 (seat win). Dash `maxPitch=3`: 387 → 470 of
768 (seat win, the biggest AI gain S2 has seen).** Gate 5215 / 0 / 5. STRATEGY.md rerun (v8.17, 544 games, 0 faults).

**NOW — S2 round 2b (opus · high):** the knobs are `DEFAULTS.maxPitch` (`engine/sparring.js:100`) and `DEFAULTS.takeUpTo` (`:96`, read at
`:609` and `:633`). Reproduce first: `node tools/s2probe.js dash knob:maxPitch=3 24` (~2 min). Then ask whether it is a DASH finding or a
global one: `node tools/s2probe.js <h> knob:maxPitch=3 6` for every hero (`xargs -P4`, ~1 min each). Build ONE gate per knob in the CLAUDE.md
way (`subGate("SPXPITCH3")`, `SPXTAKE2`: unset = on, `none` = off, a hero list = those seats) that raises the knob on the gated seats only
(`cfg(o)` merges at `actBase` `:1459`; the gate needs `g`+`seat`, so set it inside `actBase` after `cfg`, not in DEFAULTS). A/B per seat
with `tools/tourney.js` (12 seeds; 6–12 more if unresolved), keep only the seats that win, then the full ladder (`npm run play '' '' 3`,
0 refusals/violations/stalls) and chaos. Ship with a `CALL_WHY` key and the ledger row VALIDATED (MEASURED comment beside the code).
Watch: `maxPitch` also feeds `canAfford` (`:122`), `arsenalPayable` and `arenaUseful`; Dash's block share fell 87% → 67% (the hand goes
into the attack), so check the phone bound if Sharp is on (`tools/` perf drive) and Kayo's attacks/turn (−0.13).
**P9 (next, opus · medium):** gravy, fai, briar (the P8 recipe: WITNESS.md NEVER FIRED per hero; `swing`/`cast`/`table` from the top of
`tools/scenes/viserai.js` or `arakni.js`, `drive` (pay sheets) from `iyslander.js`). Carried into P9: **Mournful Casket** "If an ally has been
put into your graveyard this turn, this gets +1{d}" answers false in `defCondMet` (`allyDied`): pass `turn` in `defendValue`'s opts from its
callers (`grep -n "defendValue(" engine/effects.js engine/judge.js`) and compare `_gy`. **The P8 judge's leftovers** (small scenes, any
thread): Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its action-phase destroy, Malefic Incantation at 0
verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P8 ✅ (v8.17) → S2 round 2 probe ✅ (f6933d9) → **S2 round 2b (the ladder)** → P9 → P10 → P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 91: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.17** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.17. USER RULINGS: `docs/ALPHA.md` §1.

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
