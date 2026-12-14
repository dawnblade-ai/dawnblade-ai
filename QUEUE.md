# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 100 — CEO session_013xG9xCDGoPXVVZcHkxmTm6, 2026-12-14, at v8.24)

**MODEL: opus · EFFORT: high · NOW: P5e2 — CR gaps, chapter 2 sections 8 to 15 (pitch, power, subtypes, supertypes, text box, traits, type box, types; 41 GAPs).**

**DONE (handoff 100): P5e, v8.24 LIVE.** CR 2.0–2.7: 47 GAP -> 0 (chapter 2: 88 -> 41). No play change. Quotes at: cards.js
`mapDbCard` (2.0.1/2.0.2/2.0.5/2.2.1/2.2.2/2.4.2/2.5.2/2.7.2/2.7.4), its `cx` (2.2.2a) and `buildMaps` byNP (2.7.1); parser.js
`COLOR_PITCH` (2.1.1/2.1.2), `effCost` (2.2.4/2.2.4a), `qualMatches` costLe (2.2.4b) and named (2.7.5), `parseHeroPower`'s pips
(2.2.3/2.2.5/2.7.3/2.7.3b); build.js `boardPow` (2.0.1a); judge.js `defValueNow` (2.0.3/2.0.3a/2.3.1/2.3.3), `drawTo` (2.4.1/2.4.3);
effects.js `foeGearDef` (2.0.3c/2.0.3d), the `life` op (2.5.3d); game.js `isAlly` (2.5.1/2.5.1a), `damageAlly` (2.5.3a/2.5.3b/2.5.3g).
New `test/cr2a.test.js` (10 drills; `probe()` builds a synthetic card, `real` is the pinned pool minus tokens); Oysten's drill
in allies.test.js names 2.5.3g. Stated records: `color-read-from-pitch`, `property-change-words`, `metatypes-and-monikers-outside-the-table`.
Pins: approx records 102, stated 58; crindex 515 / 433 guarded / 79 drill-only. Seven sabotages caught.
Gate: 5289 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean; server v396 stamped v8.24; livecheck ALL PASS (release commits up to 5aa9de9).
**Learned:** the inserter (`$SP/insert.js` pattern: a SITES list of {file, unique anchor, heading, rule numbers}; quotes are
pulled from `data/cr.js`, so they are verbatim by construction; inserted before the anchor's line at its indent) did 16 sites
in one call — rebuild it from this description. A probe's regex over type lines must look where the rule says the word is
printed (a moniker check over the whole line caught "Light" and "Shadow"); "your hero's soul" and "the defending hero's soul"
are not monikers.

**NOW — P5e2 (opus · high):** `sed -n "/^## Chapter 2/,/^## Chapter 3/p" CR-COVERAGE.md` → 2.8 (4: pitch — parser `COLOR_PITCH`
~109, pitching: judge.js `paySum` ~3535), 2.9 (4: power — effects.js `basePowOf` ~12446 and `effPowerNow` ~3933, 2.9.2a a (c)
power: grep `"\*"` in build.js for the Agents' life), 2.10 (8: subtypes — types.js `SUBTYPES`/`PERMANENT_SUBTYPES` ~85; 2.10.6a's
functional list vs the pool), 2.11 (6: supertypes — test/cr1.test.js's `SUPERS` drill ~98 already reads 2.11.6a/b), 2.12 (5: text
box, self-reference "this" — parser `fxParse`; 2.12.3b a created token named in text), 2.13 (5: traits — the pool's only trait is
Agents of Chaos: build.js `agentsOf` ~149), 2.14.1a (Generic = no supertype), 2.15 (8: types — types.js `CARD_TYPES` ~74,
`cardType` ~132; 2.15.4a an activated ability layer's types: build.js `boardPow`'s `tt: "Arena Ability"`). Same recipe as P5e: the
inserter, drills in a new `test/cr2b.test.js` (copy cr2a's `probe`/`real`), stated records + probes (approx.test.js record pin
~307, stated pin ~383), `node tools/cr-census.js` + `node tools/crindex.js`, re-pin test/crindex.test.js ~175, sabotage
(replace-run-restore). THEN P5f (chapter 3, zones).

**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → **P5e2** → P5f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 100: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.24** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.24. USER RULINGS: `docs/ALPHA.md` §1.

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
