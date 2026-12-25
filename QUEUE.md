## HANDOFF — START HERE (HANDOFF 206 — the clock in the engine, 2026-12-25; v9.23 gated, NOT LIVE when this was written)

**MODEL: opus · EFFORT: high · NOW: B1, THE CLOCK IN THE ENGINE (`docs/MULTIPLAYER.md` sections 2.1 to 2.5, 2.9 and "B1 in detail" in section 6): `engine/clock.js`, a default for every kind of step, LAST LIGHT, thinking time kept on this phone. No network, nothing on the table yet.**
- **Why opus high:** a default that does not move the game on, or an allowance that leaks a hand, is paid for in every later step (B2 to B12).
- **START FROM the branch head of `claude/keen-fermi-dy8kzm`** (v9.23). **Its launch was refused by that session's permission check, so nothing of it was on main and the server function was still v9.22's.** See what is true now: `git show origin/main:index.html | grep -m1 'APP_VER ='`. If it still says 9.22, v9.23 is unlaunched (push, server function, DEPLOYED.json, livecheck, the playtest's verdict); tell the user so if you cannot launch it either.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission." That covers a release that passed the full gate. It does NOT open multiplayer to the public (ruling, 2026-12-12). The user, 2026-12-25: no puzzles for now.
- **1. First, the inbox:** `node tools/reports.js --status new`. The user may have answered the five questions (section 7 of the design); silence means the defaults.
- **2. `engine/clock.js`, pure:** `allow(publicState)`, `step(clock, entry)`, `burn(clock)`, all numbers in one table (rope 75/45/30, 2 s free, two candles of 45, 15 minutes, LAST LIGHT under 30 s). A drill holds `allow` equal from both seats' views.
- **3. `judge.defaultFor(g, seat)`:** one ORDINARY action, looped until the game waits on somebody else or on a new step. Read first: `judge.js:834` `autoAnswer` (it already answers some prompts), `:1112` `pendingOf`, `:6705` `moves`, and the kinds `test/speccensus.test.js` reaches.
- **4. `{t: "timeout"}`** beside `concede` (`judge.js:331`, `:1175`, `:4624`), ending `how: "clock"`. A new `how` must be known to `result_record`'s CHECK (migrations 006, 007), `recEnd` in `server/referee.js`, the result screen and the receipts: grep `"concession"` for every place. LAST LIGHT is one new top-level key, so `WIRE_V` bumps and `invariants.js` and `view.js` must know it.
- **5. The proof:** every hero with a seat that never answers ends by the third default, 0 refusals, 0 violations, and the fold is equal on both logs.
- **If it is too big for one thread:** ship 2, 3 and 5 with nothing calling them; 4 and LAST LIGHT next.
- **Then B2** (opus · high). `tools/ui-link-drive.js` is its bench: two contexts, the real PeerJS, a rendezvous it can take away. It passes on Chromium; WebKit in the container has no WebRTC, so only a real iPhone can say.
- **Known and live, B2's:** a friends' game cannot come back once the HOST's phone has slept in the middle of it (`ui/session.js` `canRejoin` is the guest's only; a reload loses `deckSeed`). From v9.23 the host's rendezvous id does come back (`engine/room.js` `reclaim`).

**v9.23, BUILT AND GATED, NOT LIVE AT THIS HANDOFF (LB):** a friend's link opens the hero grid and seats them, on an empty phone too; the host's table survives leaving the page to send it; the search says what ends it; a swipe on a fading notice no longer turns the page (it was the page, in both engines, not the drive). Cold visits to the end of a second game at three sizes, read by eye: v9.19 to v9.22 undid nothing of each other. Gate on 3e1b183: 5757 tests, 5752 pass, 0 fail, 5 skipped; scenes and fairness clean; the link, front, flow and tune drives pass.
- **Two reds, not hidden:** the flow drive's `rejoin` in Chromium failed twice under full load (`back-table` never appeared) and passed alone, in the whole modes section run beside two others, and in WebKit; the drive itself names a Chromium file:// storage loss there, which is the likely cause and not proved. `tools/twophone.js` (the classic board) ends in `PromptSheet` reading null, on v9.22 too: an old crash of the classic page, unscheduled.
- **`ui/app.js` is 60.9 KB of its 61.4:** B5 and B6 must split it before they add to it.
**The design ✅ (2026-12-25, no release, nothing on main yet):** `docs/MULTIPLAYER.md` and three mocks (`docs/crescendo/mockups/mp-1-rope.html?v=you|foe|last|away`, `mp-2-tables.html?v=three|empty`, `mp-3-draft.html`), checked for overflow and 44 px taps in Chromium at both phone sizes and looked at by eye. `npm run quick` 5462 pass / 0 fail / 5 skipped. HANDOFF 204 is in QUEUE-ARCHIVE.md.
**The five questions put to the user, each with its default:** silence loses after 2 minutes beyond the rope and candles (their older ruling: 7:30) · a sealed save on the server (default: NOT built until a yes) · cup games 15 minutes · table night Saturday 7 in the evening · rope 75/45/30 s with two candles of 45. Silence means the default.
**v9.22 ✅ LIVE:** the front door: a link card, a first visit that says what this is, "Was anything unclear?"; details: HANDOFF 204 in QUEUE-ARCHIVE.md. The announcement is NOT posted: posting is the user's.
- **Running the drives:** three lanes are fine (4 cores, 15 GB); all of ui-drive took about ten minutes that way at `UI_VP=393x852`.
**v9.21 ✅:** the finish round: every question in plain words (`test/plainwords.test.js`); details: HANDOFF 203 in QUEUE-ARCHIVE.md.
**v9.20 ✅:** the wide window (`ui/wide.css`), a hero's counters on the table (J233), the look-back over v9.16 to v9.19; details: HANDOFF 202 in QUEUE-ARCHIVE.md.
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
**ONLY THE USER'S IPHONE CAN SAY (job aid rows 45 to 66; row 66, the friend's link on two real phones, matters most before B2):** do the sounds please (row 57); does the first tutorial game teach (row 58); does the menu's blur show and stay smooth; does the title's 18 s drift warm the phone; does the hit read at a glance to someone who has never played.
**INBOX:** open `seen`: J182 (close when the user has seen the Quick pay line) · J106 (carried) · J29 J17 (the user's; J17 = the hero draft: designed, B7 and B8 build it).
**GEMINI:** round 52 (NEWBIE, v9.22) had filed nothing at v9.23. Round 53 (v9.23, the friend's link) goes out once v9.23 is live. Older rounds: HANDOFF 203 in QUEUE-ARCHIVE.md. Standing rules: `docs/PLAYTEST.md` (main); a relay pastes only its ROUND NOTE. A `link` seed and a `sweep` seed deal DIFFERENT hands.
**Known, unscheduled:** a new coach-check in a drive must `settle` before reading the "more" label · `tools/hitprobe.js` (HANDOFF 182, archived) · Gravy T1 `Play Battalion Barque | laKeep` (engine/sparring.js ~2760; the AI is closed unless a player reports it).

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
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1 @fontsource-variable/noto-serif peer@1.0.2` (`peer` is ui-link-drive's), then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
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
