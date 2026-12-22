## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 185 — R33 + R34, 2026-12-22, at v8.97)

**MODEL: opus · EFFORT: medium · NOW: R35 = ONE WORDS BATCH (v8.98), then the Coach's words rest. Engine strings, so a server deploy.**
- **J184** say what spending Blossom of Spring gives: `engine/sparring.js:2569` `laSpendRes`, `:2576-2577` `laOverAPRes(Held)` (GAIN/GOCARD fills ~2734).
- **J180** an ACTIVATE says "Do this now", not "Play this now": `engine/sparring.js:2547-2551` `laBoardFoe*` (the key is picked at :2141 and :2784).
- **J183** the Arakni primer's jargon and the ambiguous "Mark" mnemonic: `ui/tips.js:186-191` (the plan lines carry a measured claim: keep it).
- **J185** the Review also says "you matched the Coach N of M times": `ui/review.js` (the lead line, near :192). **J122** "about 1 card behind": `ui/review.js:192`.
- **J123** `engine/announce.js:72` `symWords` adds a space only after a digit, so "+N{p}" reads "+Npower".
- Read each report (`node tools/reports.js show J184 --out <dir>`) and check it against the code first: Gemini's claims are sometimes false.

**THEN (sonnet · medium), one thread each:**
- **R36 = THE LOOK-BACK + the first REGRESSION round**, and the W1 bar re-measured. Its two red rows cannot go green by more of the same: the PILOT verdicts are 16 at v8.70, each measured in PILOT-1..9; J106's pump family has had four cuts and none won (LESSONS.md "PILOT-9"). CEO proposal, needs the user's word: both rows count as met once MEASURED.
- Then D1/D2, the multiplayer DESIGN (PART 5; nothing launches), on the user's "go multiplayer".

**v8.96 ✅ (R33, J190):** identical tokens stand as separate cards until the arena row is full (`ui/table.js` `arenaFit`, `ui/model.js` `permsOf(sd, fit)`); drive `tools/ui-drive.js --only arena`.
**v8.97 ✅ (R34):** the Coach's call works in a practice match, OFF until the Menu switch (CEO default, user may overrule); `&coach=1`; short-phone rail rules now up to 700 px; drive `--only coach`.
Gate both: 5559 pass / 0 fail / 5 skipped, scenes 179/0, fairness clean, livecheck ALL PASS, server 542. Playtest of v8.96 passed (J192); read v8.97's verdict.
**INBOX:** open `seen` is 11: J184 J180 J183 J185 J122 J123 (R35) · J182 (Manifest Muscle answered R31/R32; close when the user has seen the Quick pay line) · J166 J106 (carried) · J29 J17 (the user's; MATCHUPS.md answers J29, J17 = hero draft, M15).
**CADENCE:** engine 1 of 3 = R31 ✅; R35 = 2 of 3; the look-back comes early (R36), with the bar.
**GEMINI:** rounds 30 (PRO, v8.94), 31 (NEWBIE, v8.95) and 32 (REGULAR, v8.97) are out. Standing rules: `docs/PLAYTEST.md` (main); a relay pastes only its ROUND NOTE. A `link` seed and a `sweep` seed deal DIFFERENT hands.
**Known, unscheduled:** `tools/ui-circuit-drive.js:184` fails on v8.96 too ("daily-loss buttons": the drive expects no "Review the game" button). With the Coach on in a practice match its card covers the foe's hand count and tokens on your turn (the LAYOUT idea below). A new coach-check in a drive must `settle` before reading the "more" label (preact effects land after a frame).
**Small leftovers:** Gravy T1 `Play Battalion Barque | laKeep` (check `laGoneTo` for Golden Tipple, engine/sparring.js ~2760) · `tools/hitprobe.js` (HANDOFF 182, archived) · `tools/ui-flow-drive.js` at 393x660 and F3/F8 fail on the untouched base too (mock drift, HANDOFF 177/181, archived) · `tools/ui-drive.js --only states` needs more than 550 s for both engines (run it in the background).

**Leftovers (small scenes, any thread):** P12 witness ✅ v8.69 (next: P12c, an attack's own conditional pump, see the v8.69 line). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (cut, nothing pushed) → R0 P19e ✅ (v8.53) → S1 ✅ (e3429e3) → Gemini shield ✅ (v8.54) → R1 PILOT-5 ✅ (v8.55, wallNow; Bravo left) → R2 PILOT-6 ✅ (no release; gear counter) → R3 PILOT-7 ✅ (no release) → S2 cache ✅ (v8.56) → R4 P19f ✅ (v8.57) → DBR ✅ (v8.58) → R5 PILOT-8 ✅ half (v8.59, on-hit) → S3 ✅ (v8.60) → R6 ✅ (v8.61) → R7 PILOT-9 ✅ (no release) → **R8 P19g** (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** a symbol key on the rules sheet ({r} dot, {d} shield) and a plain gloss for CR-only entries like "attack-proxy" (J111) · the first-time tutorial tip pauses the foe's turn, or closes itself when the foe acts, and points at a card's four corner numbers once (J114) · a `site` workflow that builds `tools/site.js` into a Pages artifact or a release zip a tester can drop on any host · the sound of a match (J97): a minor defeat sting distinct from the win arpeggio (`ui/audio.js` `ko`), a pitch that rises link by link down a combat chain, a little pitch/gain jitter on repeated taps · livecheck deletes its own "Lc" test player at the end of a run (the census counts 273) · **tablet delivery testing (user, 2026-12-19; idea only, scope unasked: how a build reaches and is checked on a tablet: the iPad/Android tablet layout at 768-1024 px, the tester's delivery route, a phone-browser playtest twin on a tablet viewport; ask the user which before scheduling)** · position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play) · a tutorial bar scaled to the seat (+N of its LOSSES, not of 192): a strong seat like Briar's (152/192) has little room for +5 (LESSONS.md R11a)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: the title and menus laid out for a wide window (R6 left them the phone's) · the Gemini lens as a scheduled nightly once its hit rate holds. · the search's block point with two masked deals (`SPXLA_K=2` there only): a Sharp seat that prices the foe's pump instead of betting it is not there.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (older notes, from handoff 150: J71 wontfix, the playtest wiring check; J69's three asks all shipped v8.62: mark J69 `fixed` once the user has seen it). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = `git show origin/main:index.html | grep -m1 'APP_VER ='`. WIRE_V 63, DATA_VER sage-v20, LOBBY_V 5. Server v8.95 (version 538). USER RULINGS: `docs/ALPHA.md` §1.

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
