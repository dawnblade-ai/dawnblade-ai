# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 101 — CEO session_013xG9xC7odyvQ6Pexghfc4D, 2026-12-14, at v8.25)

**MODEL: opus · EFFORT: high · NOW: P5f — CR gaps, chapter 3 section 0 (zones: general; 31 GAPs). Chapter 3 has 96: split P5f 3.0 / P5f2 3.1–3.9 / P5f3 3.10–3.16.**

**DONE (handoff 101): P5e2, v8.25 LIVE. Chapter 2 closed** (41 GAP -> 0). One fix: CR 2.15.6a lists Demi-Hero as a TYPE; types.js
had it in SUBTYPES (the six Agents had no type; the type-line fallback read "Demi-Hero" as Hero) — now in `CARD_TYPES` before Hero.
Quotes at: cards.js `mapDbCard` (2.8.2/2.8.4/2.9.2/2.12.1-3), judge.js `paySum` (2.8.1), effects.js `basePowOf` (2.9.2a),
`effPowerNow` (2.9.1/2.9.3), Fealty grant (2.11.5) and reprieve `if(sp.spare)` (2.12.3b); types.js `CARD_TYPES` (2.15.x),
`PERMANENT_SUBTYPES` (2.10.x), `known` (2.11.2/2.11.3/2.14.1a); parser.js `CLASS_TALENT_WORDS` (2.11.6b), `selfRe` (2.12.3a),
Cosmo (2.15.5); build.js `buildSide` (2.11.1), `agentsOf` (2.13.1-3a). New `test/cr2b.test.js` (6 drills); numbers added to drills in
cr1d (payment), basepow, fealty x2, cr1 (card-pool). Stated: `unmodified-pitch-and-subtypes`, `ability-layer-types`, `agents-read-by-type-not-trait`.
Pins: approx 105 records, 61 stated; crindex 553 / 467 guarded / 83 drill-only. Seven sabotages caught.
Gate: 5298 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0/0/0; chaos clean; server v398 stamped v8.25; livecheck ALL PASS.
**Learned:** the pool prints a subtype the CR lists nowhere: Disease (the three pox tokens) — cr2b's `UNLISTED`. The inserter is
`$SP/insert.js` + a `sites.json` of {file, anchor, heading, rules} (14 sites in one call; rebuild it: wrap at 118, quotes from
`data/cr.js` rows, `/* HEADING` then `   CR n (verbatim): "…"` with 6-space continuation, ` */` on the last line, inserted before
the anchor's line at its indent). A sabotage runner (`$SP/sabotage.js`: [file, unique anchor, replacement, test]) did 7 in one call.

**NOW — P5f (opus · high):** `sed -n "/^## Chapter 3/,/^## Chapter 4/p" CR-COVERAGE.md` → 3.0's GAPs: 3.0.1/3.0.1a (the 15 zones —
view.js `ZONES` ~104, invariants.js `LIST_ZONES` ~41 and `census` ~58), 3.0.2 (each player's own zones: sides.js `makeSide`),
3.0.3/3.0.3a/3.0.4e (public/private — view.js `hiddenFrom` ~184, `CARRIERS` ~88; HIDDEN-HANDS.md), 3.0.5/3.0.5a/b (the arena =
arms…weapon zones: game.js `slotOf` ~72, sides' `gear`/`board`), 3.0.7/3.0.7a/b (a moved object is a new object: prompts.js
`moveCards` ~1224, effects.js `sweepArena` ~10985; tokens cease to exist), 3.0.8/3.0.8a (private→public reveal), 3.0.10a–c,
3.0.11/3.0.12/3.0.12a (clear = owner's graveyard), 3.0.13 (unowned zone refs), 3.0.14/3.0.14a–e (sub-cards: soul? `under`?
grep "under" — likely a stated record). Same recipe: inserter, drills in a new `test/cr3a.test.js` (cr2b's `step`/`walk`/`one`),
stated records + probes (approx.test.js record pin ~311, stated pin ~388), `node tools/cr-census.js` + `node tools/crindex.js`,
re-pin test/crindex.test.js ~190, sabotage runner. THEN P5f2 (3.1–3.9), P5f3 (3.10–3.16), then P12.

**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → **P5f** → P5f2 → P5f3 → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 101: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.25** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.25. USER RULINGS: `docs/ALPHA.md` §1.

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
