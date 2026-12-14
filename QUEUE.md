# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 103 — CEO session_013xG9xBrBnJfTsB7TZ9AxMJ, 2026-12-14, at v8.27)

**MODEL: opus · EFFORT: high · NOW: P5f3 — CR gaps, chapter 3 sections 10 to 16 (head, hero, legs, permanent, pitch, stack, weapon; 33 GAPs; closes chapter 3).**

**DONE (handoff 103): P5f2, v8.27 LIVE. Chapter 3 sections 2-9 closed** (32 GAP -> 0). `CR_ZONES` (invariants.js ~70) gains
`pub`, checked against EVERY zone's own 3.x.1 text (all fifteen, 3.10-3.16 included: the drill's `SEC` table in
test/cr3b.test.js). Quotes at: `CR_ZONES` (3.x.1 definitions, terms 3.6.3/3.7.3/3.8.3/3.9.3), prompts.js `moveCards` (3.3.2,
3.3.2a, 3.3.3b), parser.js `arsCap` (3.3.3, 3.3.3a), judge.js `moves` (3.3.4), game.js `slotOf` (3.2.2a/3.5.2a), build.js
`applyPick` (3.2.2/3.5.2), the loadout `const gear = o.gearIdx` (3.2.3/3.5.3), the starting deck (3.7.2/3.7.5/3.7.6), view.js
`slots` (3.7.4), effects.js `fileAttack` (3.4.2/3.8.2), priority.js `declareAttack` (3.6.2/3.6.4). **One fix:** a put into a
full arsenal FAILS (CR 3.3.2a; `moveCards` overwrote the card there, which left the game; a two-card put now moves one).
New invariant warn `CHAIN-NON-CARD` (3.6.2; 0 hits in 816 games + chaos). New `test/cr3b.test.js` (10 drills); 10 sabotages caught.
Pins: crindex 611 / 516 guarded / 92 drill-only (test/crindex.test.js ~189). No approx records added.
Gate: 5318 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0/0/0; chaos clean; server v402 stamped v8.27; livecheck ALL PASS.
**NEEDS A RULING (user, carried from 102):** Topsy Turvy flips both decks; CR 3.0.13 reads "a deck" as its controller's own.
CEO default: leave it, recorded OPEN (`topsy-turvy-flips-every-deck`); the fix is a WIRE_V bump.
**Learned:** the inserter (sites.json [{file, anchor, heading, rules}], quotes from `data/cr.js`, wrap 118) takes the indent
from text BEFORE the anchor on its line: give an anchor WITHOUT its leading spaces, or the block lands at column 0.
`H.state` + `{phase:"action", step:"layer", priority:0}` and `ap:1` on the seat is enough for `J.legal`/`J.moves` to offer a play.
`B.buildMatch` returns seats in `.builds` (not `.sides`); `parseDeck` gives `{hero, gear, deck}`.

**NOW — P5f3 (opus · high):** `sed -n "/^## Chapter 3/,/^## Chapter 4/p" CR-COVERAGE.md | grep -E "^\| 3\.1[0-6]\."`. Sites:
head/legs 3.10/3.12 = the arms/chest recipe (add "head", "legs" to cr3b's slotOf drill pattern; quotes beside 3.2.2a at
game.js `slotOf`, applyPick, the loadout); 3.11 hero (the `hero` field + `soul`; 3.11.4 build.js `buildSide`; 3.11.3 the term);
3.13 permanent (`board`, entries {card, kind}; 3.13.2 only permanents: invariants.js census of `board`); 3.14.2 pitch (owner's
deck-cards: a token pitched? `ceasesToExist`); 3.15 stack (top-level `stack`, layers top = last: judge.js `resolveHeld` ~5845
reads `g.stack[g.stack.length - 1]`; 3.15.7 the queue: grep "queue" in priority.js/judge.js — likely a stated record if the
pool never queues attacks); 3.16 weapon (1h/2h/off-hand/quiver: `slotOf`, `game.handsUsed`, build.js `applyPick`'s hands).
Same recipe: drills in a new `test/cr3c.test.js` (cr3b's `SEC` table already holds 3.10-3.16's definitions: name them in a
drill title there or in cr3c); stated pin approx.test.js ~395, record pin ~315; re-pin test/crindex.test.js ~189. THEN P12.
**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → P5f2 ✅ (v8.27; 3.2–3.9) → **P5f3** → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 103: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.27** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.27. USER RULINGS: `docs/ALPHA.md` §1.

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
