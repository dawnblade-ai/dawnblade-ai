# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 105 — CEO session_013xG9xCHHA2GWoR5uC48QS4, 2026-12-14, at v8.29)

**MODEL: sonnet · EFFORT: medium · NOW: P12b — make the witness honest about go again and abilities (tools/witness.js only), regenerate WITNESS.md, list the AI's real blind spots for P12c.**

**DONE (handoff 105): P12a, v8.29 LIVE.** The AI uses Cutty Shark's "Once per Turn Action - {r}: Your next ally attack this
turn gets +1{p}. Go again" (0 uses before: `judge.arenaUseful` skips any permanent that also prints an attack). New reader
judge.js `allyPumpFirst` (next to `arenaUseful`), asked in sparring.js `offence` right after `offenceBase`, gate
`SPXALLYPUMP` (on for all seats), CALL_WHY `allyPump`. Counted: 32 uses in 48 Gravy games (305 ally attacks); Sharp kept all.
A/B Gravy's seat, `none` vs `gravy`: seeds 0-11 71 -> 69, 12-23 74 -> 76 = 145 -> 145 of 384, a tie, 0/0/0 both arms.
**Shipped on as a tie: CEO default, user may overrule** (the AI plays the card as printed; nothing measured got worse).
New `test/allypump.test.js` (2 drills; 3 sabotages caught). Gate: 5329 tests 0 fail 5 skipped; scenes + fairness clean;
play 816 games 0/0/0; chaos clean; server v406 stamped v8.29; livecheck ALL PASS.
**Learned:** (1) WITNESS.md's "NEVER FIRED: <card>: Go again (ga)" is the witness's blind spot, not the AI's: 91 of 91
printed "Go again" lines read never, because printed go again is `fx.ga` (a flag), never an op the tap sees. (2) An ability
activated by "bp"+uid / "gp"+uid is not credited to its card (`cardByUid` finds no such uid). (3) `subGate` reads env at
LOAD: a drill cannot toggle an SPX gate mid-test; check `<GATE>=none` from the command line. (4) `reduce` answers
`error: null` on success (use `!r.error` under node:assert/strict). (5) WITNESS.md is stale (generated at v7.97).

**NOW — P12b (sonnet · medium; tools only, no engine/parser/AI/server code):** tools/witness.js. (a) :100-105 the
`activate` attribution: strip a /^(bp|gp)/ prefix and credit the permanent or gear piece it names (`cardByUid` :60).
(b) :117-131 `judgeCard`: a clause's kinds come from `P.classifyClause`; "Go again" is kind `ga`, which only tapped ops
(:40 `buf.push`) can count. Credit `ga` to a card each time it is played, or its ability activated, when its parse says
the go again is printed and unconditional (`P.fxParse(c).ga === true`; for an ability line, the powCard's `kw`). A
conditional go again (High Tide, "if ... this gets go again") stays op-counted. Drill it in test/witness.test.js
(sabotage: drop the credit, see it fail). Then `node tools/witness.js '' '' 1 --write` (~15-20 min for every pair: run it in
the background, one blocking wait) and commit WITNESS.md + witness.json. Ship as a docs/tools release only if the page did
not change (no APP_VER bump needed when no page/engine file moved; CEO default). Then write the P12c list in the
handoff: the NEVER FIRED clauses that are the AI's CHOICES (an activation, a mode, a target), skipping conditions.
**THEN P12c (opus · high):** the first real blind spot from that list: reader in judge.js, gated SPX, A/B, ladder.

**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → P5f2 ✅ (v8.27; 3.2–3.9) → P5f3 ✅ (v8.28; chapter 3 closed) → P12a ✅ (v8.29; SPXALLYPUMP, a tie, shipped on) → **P12b** (witness) → P12c …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 105: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.29** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.29. USER RULINGS: `docs/ALPHA.md` §1.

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

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1 ✅ (v8.29, P12a). B2: the classic board offers its attack only. C: the J52 tag on hand cards. D: J45's chain and priority
picture, with J43's arrow (mock first; the user's call). The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
