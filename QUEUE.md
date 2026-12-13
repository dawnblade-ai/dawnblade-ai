# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 93 — CEO session_013xG9xCRtaWvL1bXrT6JsJ6, 2026-12-13, at v8.19)

**MODEL: opus · EFFORT: medium · NOW: P10 — every card, every line: enigma, dash, azalea (the P9 recipe).**

**DONE (handoff 93): P9, SHIPPED as v8.19.** Mournful Casket's "If an ally has been put into your graveyard this turn" was read
and always false: `effects.defCondMet` (engine/effects.js, above `defSelfMet`) now answers `allyDied` from `opts.turn`, and every
`defendValue` caller passes `turn` (both walls, `judge.wallTally(sd, link, turn)`, `defValueNow`, a defense reaction's value,
`temperHold(sd, piece, hd, turn)`, `fileWall`, the trainer's `_atkOpts`). Eight scenes: gravy.js +3 (the casket, High Tide, every go
again incl. Limpit/Carrion Crown/Mage Master Boots), fai.js +3 (plain go agains; the "2 or more Draconic chain links" five + Dragon
Power; Blaze Headlong), briar.js +2 (plain go agains; Lightning Surge, Entwine Lightning, Path of Same Ends). Three sabotages caught.
Cold judge (sonnet): PASS, every value right. **FINDING:** WITNESS.md is a v7.97 census and stale: every other NEVER FIRED line of
these three heroes already resolved at the table (go again returned the point). So in P10, PROBE FIRST: one throwaway script that
plays each never-fired card at 1 ap and prints ap/damage (`sceneRun`/`table`/`gear`/`atLinks` at the top of `tools/scenes/fai.js`,
`briar.js` adds a `soak` answer); write scenes from what it prints, and look hard only at what misbehaves. Gate: 816 games 0/0/0
stalls, chaos clean, fairness clean. Trap: `test/defstatic.test.js:385` scans source for the text `handDefenders}`: keep that key LAST.

**NOW — P10 (opus · medium):** enigma (12 never fired), dash (8), azalea (23) — `sed -n "/^## enigma /,/^## /p" WITNESS.md | grep
"NEVER FIRED"`; check each name with `grep -l -F "<name>" tools/scenes/*.js test/*.js` and only CITE what a scene already drives (in
the new helper comment). End with the cold JUDGE (sonnet, a small brief: the new scenes' diff + the printed-text one-liner in this
thread's brief pattern). **Leftovers (small scenes, any thread):** P9 judge: Mage Master Boots' granted go again on the NEXT non-attack
action; Path of Same Ends' instant "{r}: This gets go again" with the arcane soaked; Carrion Crown refused with no ally in hand.
P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its action-phase destroy, Malefic Incantation
at 0 verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P8 ✅ (v8.17) → S2 round 2 ✅ (v8.18) → P9 ✅ (v8.19) → **P10** → P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 93: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.19** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.19. USER RULINGS: `docs/ALPHA.md` §1.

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
