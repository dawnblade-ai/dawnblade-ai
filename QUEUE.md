# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 102 — CEO session_013xG9x8YAjSNzeT4yPjwfNK, 2026-12-14, at v8.26)

**MODEL: opus · EFFORT: high · NOW: P5f2 — CR gaps, chapter 3 sections 2 to 9 (arms, arsenal, banished, chest, combat chain, deck, graveyard, hand; 32 GAPs; 3.1 closed with 3.0).**

**DONE (handoff 102): P5f, v8.26 LIVE. Chapter 3 section 0 closed** (28 GAP -> 0, plus 3.1.2/3.1.2a). New `CR_ZONES` in
invariants.js ~52 (the 15 zones -> state field, owned, arena; 3.0.1/3.0.2/3.0.5/3.0.5b). Quotes at: game.js `exposedZones`
(3.0.1a), view.js `slots` (3.0.3/3.0.3a), prompts.js `moveCards` (3.0.5a/3.0.7/3.0.7b/3.1.2), effects.js `fileDestroyed`
(3.0.12), parser.js `ceasesToExist` (3.0.11/3.0.12a), `ARENA_ZONES` (3.1.2a), Seven Sin Nebula's "a banished zone" (3.0.13).
**One fix:** `moveCards` with origin = destination now returns the game unchanged (CR 3.0.7b; it re-put the card on top).
New `test/cr3a.test.js` (6 drills). Stated: `zone-visibility-read-from-the-zone`, `weapon-zones-are-hands` (Kayo's "You have
1 weapon zone" is unread; his list holds one weapon), `sub-cards-the-pool-never-makes`. OPEN: `topsy-turvy-flips-every-deck`.
Pins: approx 109 records, 64 stated, 2 open; crindex 579 / 484 guarded / 92 drill-only. Nine sabotages caught.
Gate: 5308 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0/0/0; chaos clean; server v400 stamped v8.26; livecheck ALL PASS.
**NEEDS A RULING (user):** Topsy Turvy prints "if one or more cards would be put on top of a deck"; CR 3.0.13 reads a zone named
without an owner as the CONTROLLER's, so only Topsy's controller's deck would flip. The engine flips both decks (`game.deckFlip`,
`parser.deckTopTo(game)` has no seat). CEO default: leave it, recorded OPEN, until the user rules; the fix is a WIRE_V bump.
**Learned:** rebuild the inserter + sabotage runner each thread (scratch is wiped): insert.js reads `sites.json` [{file, anchor,
heading, rules}] and wraps `CR n (verbatim): "…"` at 118 from `data/cr.js`; sabotage.js takes [[file, anchor, replacement, test]].
A comment that names a NEW CR number (3.9.2 here) makes it cited-only: name it in a drill title too.

**NOW — P5f2 (opus · high):** `sed -n "/^## Chapter 3/,/^## Chapter 4/p" CR-COVERAGE.md` -> the 3.2–3.9 GAPs. Sites: equipment
zones 3.2/3.5 (subtype -> zone: game.js `slotOf` ~72, build.js loadout ~90 `handsUsed`); arsenal 3.3 (3.3.2a an occupied arsenal
FAILS the put — LEAD: prompts.js ~1261 `s.arsenal = cards[0] || s.arsenal` overwrites; its callers check at queue time only,
effects.js ~2787 Reload `arsEmpty` and ~5422 `arsPutQueue` — drill a put whose arsenal filled before the answer; 3.3.3 the
arsenal = all arsenal zones, sides' single `arsenal`); banished 3.4 and graveyard 3.8 (owner's cards only: `fileDestroyed`
`home`); combat chain 3.6 (`chainCards`, judge.js close ~4224, "open" = `pend`/chain); deck 3.7 (3.7.4 no looking:
view.js `slots` canon order; 3.7.5 face down ordered); hand 3.9. Same recipe; drills in a new `test/cr3b.test.js`; stated pin
approx.test.js ~395, record pin ~315; re-pin test/crindex.test.js ~195. THEN P5f3 (3.10–3.16; 33 GAPs), then P12.

**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → **P5f2** → P5f3 → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 102: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.26** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.26. USER RULINGS: `docs/ALPHA.md` §1.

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
