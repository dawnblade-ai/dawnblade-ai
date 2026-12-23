## HANDOFF — START HERE (THE VISUAL CHAPTER, HANDOFF 190 — V3 the hit, 2026-12-23, live v9.04, v9.05 built)

**MODEL: opus · EFFORT: medium · NOW: is v9.05 live? `git show origin/main:index.html | grep -m1 'APP_VER ='`. If it still says 9.04, v9.05 waits on the branch `claude/amazing-cray-fhg45t` (54c87739, gated) for the user's yes: ask once, then ship it (TOOLBOX, Ship), mark J203 J204 J166 `fixed`. If it says 9.05, go straight to V3.**
- **Already read:** Gemini's FINISH report. Nothing from it is left to triage; see v9.05 below.
- **Then the round:** Gemini's round 38 (its note is at the foot of the last relay): `node tools/reports.js --status new`, and check every finding on the live version BEFORE believing it.

**THEN:**
- **V3, the hit (ALPHA-TIMELINE.md PART 8, the plan and its test):** a hit, a full block, a prevented hit and a lethal hit must each LOOK different at a glance: size by damage, the life number travels, a blocked attack breaks on the wall. ui/director.js: `contactHit` :392, `KINDS.hit` :408, `KINDS.prevent` :428, `KINDS.ko` :560, `KINDS.tell` :586 (a full block is only a `tell` today: a pause, nothing drawn). Reuse those beats, no new assets. director.js and table.js are near the 60 KB cap: new code goes in its own file.
- **Look with:** `tools/ui-drive.js --only t1|states|play`, shots at 375x548, 390x699, 393x852, reduced motion too; `panfps` alone.
- After V3: the LOOK-BACK, then V4. A report from the user goes first. D1/D2 multiplayer design only on "go multiplayer".

**v9.05 BUILT, waits for the user's launch (Gemini's 17-hero plan, checked line by line; CHANGELOG.md, LESSONS.md "Gemini's 17-hero plan, checked"):**
- **True:** Arcane Barrier pieces were priced one by one, so three were refused though one blue pays all, and the Coach said "Take it" (`soakPolicy`, engine/effects.js; gate `SPXSOAK`). J203, J204, J166. `data/boards.js` was stale.
- **False:** "the sideboard cannot hold a board per foe and order" (it could; only `gear` was missing) · "Boltyn's Halo is activated 0 times" (16 of 30 games here, Steady, v Blaze) · J201 fixed in v9.03 (it was v9.01) · J182 fixed (still `seen`) · its untested picks for Arakni and Dash v Iyslander and Gravy v Viserai LOSE games.
- **Shipped as data:** 26 equipment boards, 8 heroes v Blaze and Iyslander, 48 paired games per order per pilot, kept only if ahead under Steady AND Sharp and z >= 2.5 (`tools/boards.js --from-matchups`). Dropped: prism (3), fai v viserai, fai v briar, dorinthea v bravo and v viserai, viseraibw v enigma. The field cuts for azalea, fai, briar held on 384 fresh pairings; azalea's Sharp gain is +2, close to nothing.
- **Gate at 54c87739:** 5626 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, 816 games and 289 chaos games with 0 refusals, violations, stalls. Drives in both engines at 375x548 and 393x852: states, states2, states3, hand, feel, sideboard; play and playrx.
- **LEARNED:** a drive run beside the suite and the tournament (load 13 on 4 cores) times out on taps; `play` needs about 4 minutes a game and a cut-off reads as "browser has been closed", not as a finding; run drives alone, one `--only` name at a time (a comma list matches nothing and prints nothing).
- **Not checked:** "the computer over-blocks with 40-card lists" (Gemini: Dorinthea about 22 blocks a game v Fai). The AI is closed unless a player reports it.
- **Next ideas from it:** the computer opponent never sideboards (a Blaze player meets no arcane gear) · a player sees a recommended board only by opening the Sideboard: one line on the versus screen could say one exists.

**v9.02 to v9.04 ✅ (the user's own idea thread, "vibe"; CHANGELOG.md has each):** v9.02 full screen, and three Home Screen steps on iPhone · v9.03 the readable hand (outlined serif name above, type below) · v9.04 the feel (`ui/feel.css`, `docs/crescendo/MOTION.md` 3.19; drive: `--only feel`, `--only full`, `--only hand`).
Gate at v9.04: 5620 pass / 0 fail / 5 skipped, scenes and fairness exit 0, server 556. Chaos on the final feel code: 3 games clean, 0 refused taps.
**ONLY THE USER'S IPHONE CAN SAY (job aid rows 44 to 46):** does the menu's blur show and stay smooth (the Linux WebKit draws no blur); does the title's 18 s drift warm the phone. Either comes out alone.
**LEARNED:** a check that measures a moving sheet must wait for it to land (`landed` in `runFull`), never a fixed pause. · Before blaming the newest effect, measure the release before it. · OPEN in LESSONS.md: the azalea hold finding, seen twice, never again in 46 runs.
**INBOX:** open `seen`: J203 J204 J166 (built in v9.05; mark `fixed` when it is live) · J182 (close when the user has seen the Quick pay line) · J106 (carried) · J29 J17 (the user's; MATCHUPS.md answers J29, J17 = hero draft, M15).
**CARRIED FROM R36 (never run; do it as V6 or any small thread):** the look-back over v8.94 to v8.98 at 375x548, 390x699, 393x852 · score Gemini's round 33 (REGRESSION on v8.98) from the inbox · the pitch-tip probe: `TUT_HERO=arakni FLOW_VP=375x548 node tools/ui-flow-drive.js --chromium-only --only modes --mode tutorial` fails about half its runs, "the pitch tip never showed" (`tools/ui-flow-drive.js:742`); does the drive outrun the tip, or does a short phone never teach paying?
**GEMINI:** round 36 (v9.01, REGULAR): nothing arrived in the inbox. Round 37 (FINISH, v9.04) arrived as a file, not in the inbox: the 17-hero sideboard plan plus a shipping review of v9.03. Round 38 = the plan's open rows, both pilots. Standing rules: `docs/PLAYTEST.md` (main); a relay pastes only its ROUND NOTE. A `link` seed and a `sweep` seed deal DIFFERENT hands.
**Known, unscheduled:** `tools/ui-circuit-drive.js:184` ("daily-loss buttons": the drive expects no "Review the game" button) fails on v8.96 too · `tools/ui-flow-drive.js` at 393x660 and F3/F8 fail on the untouched base (mock drift, HANDOFF 177/181, archived) · with the Coach on, its card covers the foe's hand count and tokens on your turn (V5) · a new coach-check in a drive must `settle` before reading the "more" label · `tools/hitprobe.js` (HANDOFF 182, archived) · Gravy T1 `Play Battalion Barque | laKeep` (engine/sparring.js ~2760; the AI is closed unless a player reports it).

**Leftovers (small scenes, any thread):** P12 witness ✅ v8.69 (next: P12c, an attack's own conditional pump, see the v8.69 line). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** the Review shows a big mistake and a small one differently (J185) · a symbol key on the rules sheet ({r} dot, {d} shield) and a plain gloss for CR-only entries like "attack-proxy" (J111) · the first-time tutorial tip pauses the foe's turn, or closes itself when the foe acts, and points at a card's four corner numbers once (J114) · a `site` workflow that builds `tools/site.js` into a Pages artifact or a release zip a tester can drop on any host · the sound of a match (J97): a minor defeat sting distinct from the win arpeggio (`ui/audio.js` `ko`), a pitch that rises link by link down a combat chain, a little pitch/gain jitter on repeated taps · livecheck deletes its own "Lc" test player at the end of a run (the census counts 273) · **tablet delivery testing (user, 2026-12-19; idea only, scope unasked: how a build reaches and is checked on a tablet: the iPad/Android tablet layout at 768-1024 px, the tester's delivery route, a phone-browser playtest twin on a tablet viewport; ask the user which before scheduling)** · position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play) · a tutorial bar scaled to the seat (+N of its LOSSES, not of 192): a strong seat like Briar's (152/192) has little room for +5 (LESSONS.md R11a)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: the title and menus laid out for a wide window (R6 left them the phone's) · the Gemini lens as a scheduled nightly once its hit rate holds. · the search's block point with two masked deals (`SPXLA_K=2` there only): a Sharp seat that prices the foe's pump instead of betting it is not there.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (older notes, from handoff 150: J71 wontfix, the playtest wiring check; J69's three asks all shipped v8.62: mark J69 `fixed` once the user has seen it). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = `git show origin/main:index.html | grep -m1 'APP_VER ='`. WIRE_V 63, DATA_VER sage-v20, LOBBY_V 5. Server v9.04 (version 556). USER RULINGS: `docs/ALPHA.md` §1.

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

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1 ✅ (v8.29, P12a). B2: the classic board offers its attack only. C: the J52 tag on hand cards. The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
