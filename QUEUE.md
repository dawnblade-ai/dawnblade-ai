## HANDOFF — START HERE (THE STRANGER'S FIRST HOUR, HANDOFF 202 — the finish round, 2026-12-25, at v9.20)

**MODEL: opus · EFFORT: high · NOW: W6, THE FINISH ROUND (ALPHA-TIMELINE.md PART 9, its last step), unless the user has named something else first. UI and words only: no rule, AI or wire change.**
- **Why opus high:** it is the last pass before strangers see the game. Nothing in it is hard to build; all of it is judging a screen by eye and deciding what is good enough. If the inbox is empty and only the list in 2 is left, opus medium does it.
- **START FROM the branch head of `claude/happy-carson-360rs0`:** live main plus the DEPLOYED.json stamp for v9.20, which goes to main with your release.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission." A release that has passed the full gate ships without asking; say in the report that it went live.
- **1. First, the inbox:** `node tools/reports.js --status new` (`show <id> --out <scratch>`; the eight report files already in the repo are tracked, never `rm report-J*`). Gemini's round 50 (FINISH, v9.20) is the FINISH REPORT this step is named for; J234 and J235 below came from a PRO round on v9.19. Check every finding on the page BEFORE believing it.
- **2. The known small things, all seen by eye on v9.20, none urgent:**
  - **J234 (Gemini, real, checked on v9.20):** Escape closes every sheet but not the Sideboard, and does nothing on the sit-down either. One listener that presses the Back button in sight would do for every screen before the match (`[data-b="back"]`: ui/loadout.js:167, ui/select.js:63 114, ui/flow.js:92 `Thumb`, 372); the sheets that take Escape themselves (ui/menu.js:111, ui/learn.js:106, ui/review.js:277, ui/again.js:103) go first;
  - **J235 (Gemini, real, checked):** "Matchups won 0 of 578" on the pick takes a tap on 15 px of height at every size (ui/select.js:91, `.ask .cp` ui/select.css:34): a hit area of 44 px, with the portraits under it still taking theirs;
  - `tools/ui-circuit-drive.js` C6 at 375x548 is 4 px off (`.k1 .pt`: the small band makes the portraits 40 px, ui/circuit.css:277, the mockup says 44): settle it, one side or the other, so the drive is green;
  - `tools/ui-flow-drive.js` F3 and F8 have failed on old mockups for twenty handoffs: redraw the mockups from the page or drop the two boxes with the reason written down. A drive that is always red hides a real one;
  - "on this phone" is said on a computer (ui/circuit-play.js:190, ui/circuit-view.js:252 273 290 293 299, ui/pad.js:114): "here" or "on this device";
  - "Viserai BW" is a name nobody explains (ui/select.js:31, ui/flow.js:311): the pick has room for "Viserai · Between Worlds" on two lines, above all on a wide window;
  - at 393x852 the ATTACK STEP pill just touches the attacking card; the Quick pay line lies over permanents on small phones (ui/table.js:313);
  - the middle of the table is empty on a foe turn where nothing happens; the sideboard's small mono labels.
- **3. The question only the user can answer, for the report, in one line:** is it time to show strangers, and to whom first? PART 9 ends here. The next chapter is theirs to name; "go multiplayer" opens D1/D2 (PART 5, design first, nothing launches). Offer two or three next chapters in plain words, not a table.
- **Open question to the user (do not build unasked):** a save that follows the player by itself, kept on the server beside the ranked sign-in, instead of a file. The file works on their phone (2026-12-25).
- **Running the drives:** two lanes at most, and give states, play and flow 20 minutes each. The next look-back is due after v9.22.

**v9.20 ✅ LIVE (CHANGELOG.md; LESSONS.md "The wide window"):**
- **J233 (user):** a hero's counters are `sd.counters.hero`, not a uid: drawn beside the action points on both sides (ui/table.js `Marks`), on the rail tile and on the board page; the banish that spends them says held, price, left (ui/sheets.js `ctrSpend`).
- **The look-back:** four releases walked by eye. What was wrong: two tips on one block (`equip` now waits for a later attack), a tip over the attack on a 548 px phone (`short` lines, `.tut-tip.slim`), a line said twice by the Coach, three captions.
- **W5:** `ui/wide.css` behind the link's own `media`: 700 px columns; 900 x 560 the poster title, the 2 x 9 pick, the face-to-face sit-down; a tablet upright gets taller portraits. `tools/ui-desktop-drive.js` holds it at 1280x800, 1440x900, 1024x768 and 820x1180.
- **Gate:** suite 5741 tests, 5736 pass / 0 fail / 5 skipped, scenes 179/0, fairness clean. Drives that pass: desktop, again, result, safe, early, sound, hero, mat, learn, and every section of `ui-drive.js` (coach now also at 1366x650 and 1024x768; `play` passes in WebKit again); learn and again in WebKit. `npm run play` and engine chaos were not run: no rule or AI change.
- **Red once, green alone (load):** `hitgame` in WebKit (the last blow seen 368 ms of 400), flow's `rejoin` at 393x660, one UI-chaos find in 14 games ("the table did not come back": the check gave a slide 800 ms where 6 s is stuck; it now waits like the others). Red and old: circuit C6 at 375x548, flow F3 and F8 (step 2).
- **Live:** 7d764b9 on main, livecheck all pass, live playtest 8 of 8 (J236), Blaze's energy read on the live page. The CI drills were still running when this was written.
- **The coach drive found an old one:** in a 650 px laptop window the attack was taller than the middle and the Coach lay on its power; the foot of `ui/wide.css` sizes the table by the height. 720 to 759 px and a phone on its side were not looked at by eye.

**v9.19 ✅:** try it again (`ui/again.js`): a second try from the Review, kept nowhere; details: HANDOFF 201 in QUEUE-ARCHIVE.md.
**v9.17 + v9.18 ✅:** the sound of a match (`ui/audio.js`) and the first five minutes (`ui/learn.js`, `session.waitWhile`, tips on your side of the table); details: HANDOFF 200 in QUEUE-ARCHIVE.md.
**v9.15 + v9.16 ✅:** the look-back over the notices' words, and the whole save (`ui/backup.js` `KEEPS`: a new stored key must be named there or as staying in `test/identity.test.js`); details: HANDOFF 199 in QUEUE-ARCHIVE.md.
**v9.14 ✅:** from the Home Screen icon: the stage is the safe area, `#app` the glass (`docs/crescendo/PHONE.md` 6); details: HANDOFF 198 in QUEUE-ARCHIVE.md. The user, 2026-12-25: full screen "works great now".
**v9.13 ✅:** the playmat (`ui/mat.js` `Cloth` + `FACE`, `tools/ui-mat-drive.js` 29 sizes); details: HANDOFF 198 in QUEUE-ARCHIVE.md.
**v9.12 ✅:** the end of a game (V8): the result wears the winner's face and light, the pad draws the game as a line, the Review shows cards; details: HANDOFF 197 in QUEUE-ARCHIVE.md.
**v9.11 ✅:** the light download (`min/`, `tools/strip.js`): a first visit 1408 → 563 KB; details: HANDOFF 196 in QUEUE-ARCHIVE.md.
**v9.10 ✅:** speed (V7): the title before the engine, a swipe without a stall, the Speed setting reaches the computer; details: HANDOFF 195 in QUEUE-ARCHIVE.md.
**v9.09 ✅:** the match-up look-back (V6): damage names the card that dealt it, the foe's hand is a number, no question in code; details: HANDOFF 194 in QUEUE-ARCHIVE.md.
**v9.08 ✅:** the crowded table (V5): the Coach beside your hand, notices step back to lines on your move; details: HANDOFF 193 in QUEUE-ARCHIVE.md.
**v9.07 ✅:** nothing changes silently (`ui/change.js`); details: HANDOFF 192 in QUEUE-ARCHIVE.md.
**v9.02 to v9.05 ✅:** v9.02 full screen · v9.03 the readable hand · v9.04 the feel · v9.05 Gemini's 17-hero plan, checked (arcane barriers priced by the card; 26 equipment boards). Details: CHANGELOG.md and HANDOFF 190 in QUEUE-ARCHIVE.md.
**ONLY THE USER'S IPHONE CAN SAY (job aid rows 45 to 61):** do the sounds please (row 57); does the first tutorial game teach (row 58); does the menu's blur show and stay smooth; does the title's 18 s drift warm the phone; does the hit read at a glance to someone who has never played.
**CLOSED:** the "hold did not open the panel" finding: the drill gave up at 1.97 s, a hold is 1 s and a loaded machine paints at 2.3 s (LESSONS.md). `tools/ui-chaos.js` waits 6 s, parks the real mouse and prints the press when one fails (v9.12).
**INBOX:** open `seen`: J234 J235 (HANDOFF 202, step 2) · J182 (close when the user has seen the Quick pay line) · J106 (carried) · J29 J17 (the user's; MATCHUPS.md answers J29, J17 = hero draft, M15).
**GEMINI:** round 50 (FINISH, v9.20) goes out with this relay's report. Round 49 (v9.19; it came back as PRO) filed J234 and J235, both real and small, open. Round 48 (NEWBIE, v9.18) filed J231 (real, fixed in v9.19). Round 47 (NEWBIE, v9.16): nothing in the inbox by v9.18. Round 46 (CRITIC, v9.13) filed J228 (real, fixed in v9.16). Round 45 (REGRESSION, v9.12) went out with the other thread's. Round 44 (CRITIC, v9.11) filed J222 J223 (fixed in v9.12) and J224 (real, fixed since). Round 43 (REGULAR, v9.10) filed J220 (real). Rounds 41 (REGRESSION, v9.08) and 42 (NEWBIE, v9.09): nothing in the inbox by v9.10. Round 40 (CRITIC, v9.07) filed J215, J216. Round 39 (REGRESSION, v9.06): J213 so far, wontfix. Round 38 (REGULAR, v9.05) filed J211. Round 36 (v9.01, REGULAR): nothing arrived in the inbox. Round 37 (FINISH, v9.04) arrived as a file, not in the inbox: the 17-hero sideboard plan plus a shipping review of v9.03. Standing rules: `docs/PLAYTEST.md` (main); a relay pastes only its ROUND NOTE. A `link` seed and a `sweep` seed deal DIFFERENT hands.
**Known, unscheduled:** `tools/ui-flow-drive.js` at 393x660 and F3/F8 fail on the untouched base (mock drift, HANDOFF 177/181, archived) · a new coach-check in a drive must `settle` before reading the "more" label · `tools/hitprobe.js` (HANDOFF 182, archived) · Gravy T1 `Play Battalion Barque | laKeep` (engine/sparring.js ~2760; the AI is closed unless a player reports it).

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

**IDEAS (one line each; never built unscheduled):** a quiet tick when a menu button is pressed (v9.17 left the menus silent) · a held card names its own keywords with the plain word from `ui/learn.js` GLOSS · a `site` workflow that builds `tools/site.js` into a Pages artifact or a release zip a tester can drop on any host · livecheck deletes its own "Lc" test player at the end of a run (the census counts 273) · **tablet delivery testing (user, 2026-12-19; idea only, scope unasked: how a build reaches and is checked on a tablet: the iPad/Android tablet layout at 768-1024 px, the tester's delivery route, a phone-browser playtest twin on a tablet viewport; ask the user which before scheduling)** · position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play) · a tutorial bar scaled to the seat (+N of its LOSSES, not of 192): a strong seat like Briar's (152/192) has little room for +5 (LESSONS.md R11a)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.
· the Gemini lens as a scheduled nightly once its hit rate holds. · the search's block point with two masked deals (`SPXLA_K=2` there only): a Sharp seat that prices the foe's pump instead of betting it is not there.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (older notes, from handoff 150: J71 wontfix, the playtest wiring check; J69's three asks all shipped v8.62: mark J69 `fixed` once the user has seen it). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = `git show origin/main:index.html | grep -m1 'APP_VER ='`. WIRE_V 63, DATA_VER sage-v20, LOBBY_V 5. Server: see DEPLOYED.json. USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1 @fontsource-variable/noto-serif`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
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
