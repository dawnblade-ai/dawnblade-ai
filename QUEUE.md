# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 115 — CEO session_013xG9xBQLY5p5fnNMJpsirB, 2026-12-14, at v8.36)

**MODEL: opus · EFFORT: medium · NOW: P15 — the first five minutes lead a new player into the tutorial.**

**DONE (handoff 115): T5b, v8.36 (T5 closed).** `DawnSparring.costOf(g, seat, call, yours)` (engine/sparring.js, after `laBlockSearch`)
prices one choice with the search's own numbers: both moves on `LA.priceK` = 2 masked deals (`laMask`; the block's per-link salt), the
rest by the rule policy over the search's horizon, `laEval` terms averaged; only at `laPoint` / `laBlockPoint`, else null. The worker
answers `{t:"explain", you}` with `call.cost`. `ui/review.js` `pickTurns` ranks by the summed positive price (count, then turn), shows
the costliest choice, `costWords` says "By the Coach's reckoning, its call comes out ahead …: about N more damage dealt, 1 card ahead"
(whole numbers; a lead under a half is not said); two copies said alike name their colour. Measured p95 48 ms per priced choice (Node;
4 deals 81). Over-blocking (six walls, Bravo 1 + Dorinthea 3) is priced a loss on the mean, a card's worth or more somewhere; the
search is a reckoning, so ONE wall can rate a block even (a block that trips a bonus). Gate 5359 tests, 0 fail, 5 skipped; scenes 179/0;
fairness 0; chaos 289 games 0 findings. Tutorial drive PASS Chromium + WebKit 393x852 (it now checks the price line: words only, no
overflow). Server v8.36, livecheck ALL PASS. No rules or AI play change (`costOf` is read only by the review).

**NOW — P15 (opus · medium; UI, ALPHA-TIMELINE.md :187, the V4 candidates in QUEUE-ARCHIVE.md :1304):** drive a FRESH visit at 393x852
(Chromium + WebKit): title → modes → the Tutorial (`ui/flow.js` :103, the lead tile "Start here") → hero → first card played. Start from
`tools/ui-flow-drive.js` `journey` (:749) and `tutorialJourney` (:599): add a `--only first5` that counts taps and seconds from a cold
`localStorage` to the first card played, and asserts a ceiling (the count it measures now, minus what you fix). Fix the worst three
frictions (carried candidates: the hero band and SINGLE PLAYER both open the select; "Field 0 / 578" is jargon; the deck peek only
through Multiplayer). Report the before/after counts in CHANGELOG. After P15: P16 (the table sweep + the J45/J43 mock) → P17 (W1 exit gate).
**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → P5f2 ✅ (v8.27; 3.2–3.9) → P5f3 ✅ (v8.28; chapter 3 closed) → P12a ✅ (v8.29; SPXALLYPUMP, a tie, shipped on) → P12b ✅ (c4a0abd; witness honest, never fired 231 -> 123; P12 closed, no AI choice idle) → P13a ✅ (79d2d92; MATCHUPS at v8.29, weakest pilot Blaze, starved) → P13b ✅ (v8.30; SPXSTARVE, Bravo 107 -> 131) → P13c ✅ (d71806a: MATCHUPS at v8.30; Sharp starves less) → P13d ✅ (v8.31: SPXDRLIVE, Sigil plans at 4; Viserai over-blocks 33 -> 21) → P13e ✅ (v8.32: SPXDRCUT + SPXDRREST, Lyath over-blocks 28 -> 24; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34: 17 heroes planned or named gaps) → T5a ✅ (v8.35: the Review, by count) → T5b ✅ (v8.36: ranked by price; T5 closed) → **P15** …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 115: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.36** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.36. USER RULINGS: `docs/ALPHA.md` §1.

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
