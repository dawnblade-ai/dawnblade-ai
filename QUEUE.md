# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 155 — CEO session_013xG9xCUkihKVNi9ZCUBjJw, 2026-12-19, at v8.67)

**MODEL: sonnet · EFFORT: medium · NOW: S6 = hosting-ready (ALPHA-TIMELINE.md PART 7 row S6, line ~353): a new `tools/site.js --out <dir>` copies exactly the files a first visit to play.html loads (reuse `tools/weight.js`: `measure()` :31 walks `localRefs` :10 / `cssRefs` :21; add index.html (the redirect), sw.js and whatever manifest/icons the pages name) + `.nojekyll` into one folder and prints the file count and bytes. Serve that folder (`python3 -m http.server` from the scratchpad) and point `node tools/livecheck.js --url http://localhost:<port>/` at it (`--url` exists, :49): the load rows must pass; the server-table rows need the live function, so say which ran. A drill `test/site.test.js`: the copied set holds every `<script src>`/`<link href>` play.html names, and nothing under test/ tools/ docs/ server/. No APP_VER unless a page file changes. THEN (same model, only if NOW ships under ~60 calls): THE UI TRIO below, one release (v8.68). Page deps: TOOLBOX. Stop at ~120 tool calls.**

**v8.67 ✅ (S5 + J93; live, server v8.67 deployed (version 482), gate 5512 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, livecheck ALL PASS; read the playtest verdict first: `node tools/reports.js --source playtester`):** (1) **the census:** `node tools/dbcensus.js` (read-only; `--sweep` deletes; each junk rule is quoted from the SQL that already deletes it lazily). DB 16.6 MB; the public tables are 3.05 MB, the rest is Postgres's and Supabase's own schemas (pg_catalog ~10.9 MB, auth ~2.9 MB). Junk by the server's own rules: ONE stale seek (the v8.66 playtest's), swept; tables idle 48 h were already gone; 0 `zz-` rows anywhere. `test/dbcensus.test.js` keeps the sweep off players, identities, recovery, ratings and auth, and off results/reports except a `zz-` mark. (2) **J93 (Gemini):** a concede counted as a Review "choice" priced as losing the game: `ui/review.js` `choicesOf` skips it (drill in `test/tutorial-review.test.js`, sabotaged red).
**FOR THE USER (one line, not swept):** 273 livecheck test players ("Lc…", one per run, `tools/livecheck.js:18`), 524 nameless players never seen again, 246 used recovery codes, 1063 anonymous sign-ins, 9 wontfix reports; well under 1 MB together. CEO default (user may overrule): keep them; deleting players needs the user's word.
**THE UI TRIO (sonnet; each `seen` in the inbox):** **J85** the result pad's note button (`ui/flow.css:510` `.f7 .gnb`, `top:12px`; desktop :590) sits ON the foe's portrait: move it beside "Run it back?" (`ui/circuit.css:144`) or into `.acts2`; `tools/ui-flow-drive.js --only boxes --screen "result pad"` stays green. **J92** the title subtitle ("Flesh and Blood practice. Ready-made decks, your hero.") wraps to 2 lines at 393x852 and the Player chip (top 346 px) clips "hero."; also the duplicate tilted ALPHA stamp is hidden only at >=900 px (grep the subtitle in `ui/`). **J94** desktop: `[data-b='review-sheet']` (`ui/review.js:221`) spans 1280 px; give it the 480 px centred column the result pad got in v8.65 (`ui/flow.css:590` pattern). Verify with element boxes (`tools/ui-drive.js`, `tools/ui-desktop-drive.js`).
**STILL OPEN, unverified (leave unless seen):** J66's edge `ui/review.js` (`!(c.gap > 0)` hides a `over:"survive"` price with gap 0) · JUDGE!! is an insider word on the menu (`ui/menu.js:104`, J81: left as the brand). R0 #5 is answered by `sameIn` where the two moves are one card or one gear.
**CADENCE:** the look-back count is 0 (slim steps do not count). After S6 (and the trio): R9 scenes (opus · medium), R10 P17b, R11 tutorial gaps (PART 7 rows).
**GEMINI score:** r8 (REGULAR, v8.64): 4 filed, 3 real (fixed v8.66). r9 (CRITIC, v8.65): 6 filed (J92-J97): J93 real (fixed v8.67), J95/J96 already fixed by v8.66, J92/J94 real UI (the trio), J97 audio = IDEAS. Round 10's lens: REGULAR (v8.67).
**CHANGELOG note:** CHANGELOG.md on main holds v8.67 at the top.

**R7 ✅ (no release; LESSONS.md "PILOT-9", edb3080 on main):** the Sharp short wall (dorinthea-vs-lyath 15839 first=1 T16) is the search's ONE masked deal (`LA.dets` = 1) holding no pump: its rollout's Drag Down made the wall of 4 enough. A lethal floor under the search (SPXBLOCKFLOOR) fixes the case but costs wins, 414 -> 400 under SPXLA=all (3 seeds, 816 games a side); without the reach 414 -> 408. Steady's two-pump reach (SPXREACH2) almost never fires: 1639 -> 1637 (12 seeds). J66/J67's Briar wall=0 deaths were v8.58's: Rush of Power parses as `onHitHero: [["arcane",1]]`, `hitDmgNow` sums it, 0 such deaths at v8.61. Next lead if reopened: `SPXLA_K=2` at block points only (prices the gamble; doubles the block search's cost, phone bound first).
**R6 ✅ (v8.61; UI only):** the desktop table (`ui/tokens.css`/`ui/table.css` tails, `deskHand` in `ui/table.js`, `pointerWords` in `ui/boot.js`, `tools/ui-desktop-drive.js`). Its leftovers are R8's item (3); the title and menus' wide layout is an IDEA.
**R8's open items (from R4, archived as handoff 144):** R0 #5 (the Review ranks a turn identical to the Coach's call), #6 (hand text ~8 px: "hold a card to read it" in the first tip), the at-rest table's empty middle (a resting-state camera, a design thread); `tools/ui-drive.js --only t1` 375x548 cold-load timeout.
**The hand over-block reading list (R2 -> R5 -> R7; unscheduled after PILOT-9):** Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo
(`tools/matchups.js viserai dorinthea 6`, read `over`/`wasted`); a5d4fb7's round-3 filing; PILOT-5's `SPXKEEPBEST` cut Bravo's 7 -> 1 while wins fell.
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO): 5 claims, 1 bug fixed (v8.55),
#2 measured (R2: real count, not a misplay; KNOWN NON-BUG added), 2 refuted, 1 design. Round 4 (v8.55, PRO): ask the user to paste it.
**GEMINI r4/r5 (archived word for word in handoff 145, QUEUE-ARCHIVE.md):** (1) dead-but-running FIXED v8.58; (2) wasted defense reactions vs Dawnblade (Arakni Den of the Spider / Frailty Trap, Briar Sigil of Suffering: wallNow's family) and (3) the T1 over-blocks vs Dawnblade, still open, unscheduled (R7 took the under-blocks); (4) Bravo's turn-1 armour = KNOWN NON-BUG; (5) the zero-blocks = the pump family (four cuts, LESSONS.md PILOT-9). r5's starved turns (Kayo/Azalea vs Iyslander) = PILOT-7's verdict (deck price).
**EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block (`PROMPT-GEMINI.md`). R4's round: CRITIC.
**Gemini's other v8.52-53 notes (in chat, for R4, unverified):** the first load flashes the classic menu ("TRAIN AGAINST THE DUMMY") ~2 s before
play.html · Kayo T1: the Coach names Knucklehead while its rail card sits 67 px off-screen with no scroll cue · a tapped hand card lifts 10 px,
no zoom · the PITCH tip covers COST/PAID and never explains pitch colours · CHANGE > opens WELCOME/WHO'S PLAYING before the hero grid ·
the Review's `costWords()` (ui/review.js:149-168) mixes +/- deltas, and RvHand shows names only.
**A second `Glyphs` lives in `ui/sheets.js` (:226, spans, not the svg):** a near-mirror of `panels.js`'s; fold it into one when either is next touched.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`.
**Carried from R0 (small, any thread, needs the page deps):** `tools/ui-drive.js --only states` fails at 393x852 ON v8.52 ITSELF (`locator.count: Target page ... closed`
in the "their turn" pass-through loop, ~:497, 300 iterations); 375x548 / 393x660 / 430x932 pass. Likely a page timeout: cap the loop by time, not count.
**R0's open items for R4 (critic look-back):** #4 "Next: arsenal" jargon under END TURN · #5 the Review can rank a turn where YOU = the Coach's call · #6 hand-card text ~8 px at rest.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 19 PILOT verdicts at v8.53 (`grep -c "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main). CEO default: the polish loop runs until the bar is met or the user says "go multiplayer".
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1, R2, R3 (3 of 3) → S2 ✅ → R4 ✅ (v8.57) → count reset; DBR ✅ (v8.58) = engine thread 1 of 3, R5 ✅ (v8.59) = 2 of 3; S3 and R6 (UI) do not count; R7 ✅ (no release) = 3 of 3; R8 is the look-back, then the count resets.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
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

**IDEAS (one line each; never built unscheduled):** the sound of a match (J97): a minor defeat sting distinct from the win arpeggio (`ui/audio.js` `ko`), a pitch that rises link by link down a combat chain, a little pitch/gain jitter on repeated taps · livecheck deletes its own "Lc" test player at the end of a run (the census counts 273) · **tablet delivery testing (user, 2026-12-19; idea only, scope unasked: how a build reaches and is checked on a tablet: the iPad/Android tablet layout at 768-1024 px, the tester's delivery route, a phone-browser playtest twin on a tablet viewport; ask the user which before scheduling)** · position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: the title and menus laid out for a wide window (R6 left them the phone's) · the Gemini lens as a scheduled nightly once its hit rate holds. · the search's block point with two masked deals (`SPXLA_K=2` there only): a Sharp seat that prices the foe's pump instead of betting it is not there.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 150: J71 wontfix, the playtest wiring check; J69's three asks all shipped v8.62: mark J69 `fixed` once the user has seen it). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.67** on main. WIRE_V 63, DATA_VER sage-v20, LOBBY_V 5. Server v8.67. USER RULINGS: `docs/ALPHA.md` §1.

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
