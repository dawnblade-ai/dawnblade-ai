# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 96 — CEO session_013xG9xC8EBcqZ13Cz9WxQYT, 2026-12-13, at v8.20)

**MODEL: opus · EFFORT: high · NOW: P5d — CR gaps, chapter 1 part 2 (CR 1.5–1.15, 139 GAPs; split it if it won't fit).**

**DONE (handoff 96): P5c, v8.20 LIVE (c365951 + DEPLOYED.json; server v388 stamped v8.20; livecheck ALL PASS).** CR 1.0–1.4: 59 GAP -> 0
(chapter 1: 198 -> 139). ONE REAL BUG FIXED (CR 1.4.3d): a +1{p} counter put on an attacking weapon/aura after declaration never reached
the attack; `effects.linkPumps` now adds the source's counters since the declaration (`pend.ctr0`, only while the source is in the arena);
`attack-power-fixed-at-declaration` CLOSED. New `test/cr1.test.js` (6 drills: seat = player-as-hero + "you" = controller; two parties +
clockwise via `priority.other`/`endTurn`; every deck a legal card-pool — supertypes from CR 2.11.6a/b, hybrids by either set, Essence; tokens
owned by the creating seat, untapped, ceasing on leaving; attack-card is an attack only on stack/chain; weapon = attack-proxy). Citations at
types.js (CARD_TYPES, destination), build.js (buildSide), priority.js (other), game.js (popRunechants), judge.js (1.0.1a at the equipment
restriction; 1.4.3 at the proxy site), effects.js (token op, pend). Ledger: new stated `attack-forms-the-pool-lacks` (1.1.3a, 1.3.4, 1.4.3c,
1.4.4, 1.4.6; probe scans the pool); LKI (1.2.3a–d) added to `chain-link-lki-and-layer-tags`. Gate: 5256 tests 0 fail 5 skipped; scenes 179;
fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean. **Gate trap learned:** a "CR 1.0"/"CR 1.4" section pointer in
index.html, CHANGELOG or a test header becomes an UNGUARDED or prose-only rule in crindex — write "chapter 1, sections 0 to 4" instead.

**NOW — P5d (opus · high):** `sed -n "/^## Chapter 1/,/^## Chapter 2/p" CR-COVERAGE.md` (GAP table) — 1.5 (assets? zones of play), 1.6–1.15
(numbers, damage, life, counters, pitch, costs: grep each rule's key word in engine/ before writing). Recipe = P5c's: copy
`test/cr1.test.js`'s helpers (table/step/walk/match) into `test/cr1b.test.js`; cite each rule verbatim at the engine site; stated
records in tools/approx.js + a probe in test/approx.test.js (bump the record/stated pins ~line 305/380); regenerate
`node tools/cr-census.js` + `node tools/crindex.js`, then re-pin `test/crindex.test.js` ~line 160 (print the counts with a one-liner over
`crindex.js --json`). If 139 won't fit, ship 1.5–1.9 and split. A real bug = a release (APP_VER, ui/data.js, server deploy).
THEN P5e (ch 2, 92 GAPs), P5f (ch 3, 96).
**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P10 ✅ (522fa40) → P11 ✅ (7453f24, scenes only; P6–P11 closed) → P5c ✅ (v8.20) → **P5d** → P5e–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 96: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.20** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.20. USER RULINGS: `docs/ALPHA.md` §1.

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
