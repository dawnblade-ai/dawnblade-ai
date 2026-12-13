# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 97 — CEO session_013xG9xAqVqoGaM34b7BEJ7V, 2026-12-13, at v8.21)

**MODEL: opus · EFFORT: high · NOW: P5d2 — CR gaps, chapter 1 sections 8 to 11 (effects, events, 47 GAPs).**

**DONE (handoff 97): P5d, v8.21 LIVE (comments, drills, ledger; no play change).** CR 1.5–1.7: 41 GAP -> 0 (chapter 1: 139 -> 98).
New `test/cr1b.test.js` (3 drills: card-/activated-layer owned and controlled by its seat and waiting on the stack, a resolution
ability only on resolve; three ability kinds via `fxParse`; a defending action card's text never runs). Existing drills now name
their rules (handability 1.7.4b/1.7.1a, defstatic 1.7.4g, frostbite 1.7.4h, parser runeRed 1.7.4e, kayo Reincarnate 1.7.4i,
rxtarget Pummel 1.7.5/1.7.5d, loot 1.7.6/1.7.6b/1.7.6c/1.7.7). Engine citations: judge.js (`holdPlay`'s layer, the hand-ability
branch of `legalBody`, `a.t === "defend"`, `resolveHeld`), parser.js (`fxParse`, `frostCount`, `effCost`, countsAs, Wax On),
effects.js (Reincarnate, `fx.modes`, `thisWayMet`). Ledger: stated `abilities-the-pool-lacks` (1.5.x, 1.7.4d, 1.7.4j, 1.7.6a),
`modes-read-from-the-target` (1.7.5a/b/c/e); 1.6.2c joined `triggers-resolve-in-place`. Pins: approx records 94, stated 50;
crindex 380 / 328 guarded / 49 drill-only. Gate: 5256 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean; server v390 stamped v8.21; livecheck ALL PASS (release commits up to 12dc015).
**Learned:** an instant or reaction resolves on play at the table (`instant-speed-plays-resolve-on-play`), so a drill that wants a
layer WAITING uses an action-speed card with the other seat holding an answer. The CHANGELOG trap bit again: "CR 1.6.2c" in prose =
a prose-only rule; write "the triggered-layer rule". A cheap move: rename an existing drill to name the rule it already drives.

**NOW — P5d2 (opus · high):** `sed -n "/^## Chapter 1/,/^## Chapter 2/p" CR-COVERAGE.md` → 1.8 (19: effects — optional `may`, CR
1.8.3b already quoted at parser.js ~6306; conditional if/unless/while; undetermined parameters 1.8.6 → `effects.victimPick` ~11583
and prompts.js; missing property = 0, 1.8.7a; "your next attack" 1.8.10 → parser.js ~3977/4285), 1.9 (11: events, multi-event,
named-event), 1.10 (11), 1.11 (6). Print each rule's text with a one-liner over `data/cr.js` (`CR.rows`, fields r/t). Recipe = P5d's:
cite verbatim at the engine site (a script that reads `data/cr.js` keeps quotes exact), drills in a new `test/cr1c.test.js` (copy
cr1b's helpers) or a rename of a drill that already drives it; stated records + probes (approx.test.js ~305 and ~380 pins);
`node tools/cr-census.js` + `node tools/crindex.js`, re-pin test/crindex.test.js ~160. Comments-only engine change is still a
release (APP_VER, ui/data.js, server deploy). THEN P5d3 (1.12–1.15, 51 GAPs), P5e (ch 2, 92), P5f (ch 3, 96).
**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P10 ✅ (522fa40) → P11 ✅ (7453f24, scenes only; P6–P11 closed) → P5c ✅ (v8.20) → P5d ✅ (v8.21) → **P5d2** → P5d3 → P5e–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 97: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.21** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.21. USER RULINGS: `docs/ALPHA.md` §1.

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
