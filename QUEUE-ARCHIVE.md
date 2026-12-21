## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 180 — CEO session_013xG9x8tEUcJQuJwqWtkaef, 2026-12-21, at v8.92)

**MODEL: sonnet · EFFORT: medium · NOW: R30 = THE LOOK-BACK (UI/CSS only; no engine, parser, AI or server code). Stop at ~100 tool calls. Lead: the Coach's 3-line clamp at 375x548, which three Gemini rounds have now hit (J167, J170/J171, J178): STOP trimming templates and ship the IDEAS fix: tap `.tut-coach` (or its reason `p`) to open the full reason (toggle a class that drops `-webkit-line-clamp` under `@media (max-height:600px)` in `ui/flow.css` ~622; a `data-b` hook; a small "more" affordance only when `scrollHeight > clientHeight`). Drive: extend `tools/ui-flow-drive.js`'s tutorial run at `FLOW_VP=375x548` to put a long reason in (J178's worst: `laOverAPResHeld` 201 chars), assert clipped (scrollH > clientH) then tap -> clientH >= scrollH and the rail still ends above the pill (+4 px, R24's margin) or the tip scrolls; RED first. Then J174 (`tools/ui-drive.js --only states4`, read the chevron/pill numbers) and J175 (Rule-open tip top vs the 52 px bout header at 375x548, `.tut-tip`): confirm or refute each with numbers, fix if real. Job aid: one line for the tap. Gate, ship v8.93 (APP_VER changes -> server deploy for version match: `node tools/supabase-deploy.js --dry-run` then real; commit DEPLOYED.json). Then R31 = engine 1 of 3 (OPUS medium): J177 below.**
**R31 LEAD (J177, Gemini PRO v8.90, real):** `laHitOver`'s "about N more damage" is one masked deal (`SP.LA.dets=1`); Gemini replayed both lines on the real state: Dash T1 exact 14 of 39, 5 of 39 really <= 0 (e.g. Dash vs Bravo s=4 claims +7, real 0). Fix in words first: only name a number when the line's margin holds on 2-3 extra determinizations (or say "more damage" with no number); a drill over a seeded state where one deal overclaims. Check the census (`node tools/coachcensus.js dash 20`) before and after.
**Small leftover (any thread):** Gravy T1 `Play Battalion Barque | laKeep` (seed 18 x3 foes; the rules play Golden Tipple; `laKeepOver`'s fill did not take: check `laGoneTo` for Tipple, engine/sparring.js ~2725).

**v8.92 ✅ (R29 = engine thread 3 of 3; gate 5556 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, chaos 0 (289 games), livecheck ALL PASS, server version 532 (DEPLOYED.json v8.92 · sage-v20 b5a91b2ba3b4); no AI MOVE changed (comment only), so `npm run play` was not rerun):**
- **`tools/abpair.js <hero> <GATE> [seeds=12]`**: the four A/B arms in parallel (`SPXLA=all`, two halves x off/on, `$TOURNEY_S0` the base) and a VERDICT (WIN / UNRESOLVED / NO WIN / INCOMPLETE) vs +5 of 384 with neither half negative. ~9 min wall here. Drill `test/abpair.test.js` (canned text; sabotaged red).
- **Arakni T2 Blossom of Spring (SPXKEEPRES):** off 76 + 76 = 152, on 72 + 79 = 151 of 384: NO WIN. Gate stays off (comment records it, engine/sparring.js ~252); PROMPT-GEMINI.md's Blossom line now names Arakni. LESSONS.md "R29": don't A/B this gate on a third hero without a new reason.
**INBOX (marked at v8.92):** J179 fixed (playtester v8.91, 8 of 8). J177 seen (R31). J178 seen (R30). J174 J175 seen (R30). J166 seen (carried).
**CADENCE:** R27-R29 = engine 1-3 ✅. R30 = the look-back. R31-R33 = engine 1-3.
**GEMINI score:** round 26 PRO v8.90 (J177, J178): 2 filed; J177 real in kind (one deal), J178 real (the clamp). Round 27 = CRITIC on v8.91 (not back yet). Round 28 = NEWBIE on v8.92 (this relay's final report).
**IDEAS (carried):** a SEEDED tutorial drive · the Review's `costWords` wants the made/spent split · `tools/liveprobe.js` (drives the LIVE site) · J166 Marked tip on tap · the playtester retries a hung section once · `tools/ui-drive.js --each` · a Coach-words length drill over EVERY fill key · "Do this now" for a gear activation (not "Play this now") · `tools/abpair.js --hero-seat-only` (the foe on shipped knobs, not searching).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 176 — CEO session_013xG9x9mgN5CouvGxf9xFqg, 2026-12-20, at v8.88)

**MODEL: sonnet · EFFORT: medium · NOW: R26 = THE LOOK-BACK (UI + words only: no engine, parser, AI or server code; the engine count resets after it). Stop at ~80 tool calls. Take the two layout bugs, each with a drive assert that is RED before the fix: (1) J164 (Gemini CRITIC v8.86, 375x548): Tutorial -> Prism -> Sit down -> Start, tap "Rule" on the FIRST TIME / ACTION POINTS tip: the CR citations make the card taller than its scroll box and it opens scrolled to the BOTTOM, hiding the "FIRST TIME" label and heading. Fix: keep scrollTop 0 on expand (or a scroll cue); assert in `tools/ui-flow-drive.js` (its tipBoxes block, J148's) that after the Rule tap the tip's heading box is inside the tip's visible box. (2) J157 (Gemini PRO v8.84, a real iPhone at 393x852): the REACTION STEP pill sits under the bottom-left of the red YOUR PRIORITY banner, over its left chevron; assert pill.bottom <= banner.top (or no overlap) in `tools/ui-drive.js` (`runStates4`'s R1 block reaches a reaction step). Then read whatever Gemini's round 24 (NEWBIE v8.88) filed (`node tools/reports.js --status new`), fix what is small and real, carry the rest. Gate (`npm test` fail 0 skipped 5; UI drives at 393x852 + 375x548), ship v8.89 (UI-only: no server deploy needed unless `tools/supabase-bundle.js --check` says so). Then R27 = engine thread 1 of 3 (opus high), lead below.**
**R27 LEAD (engine 1 of 3, opus high):** `node tools/coachcensus.js all 20` after R25: 181 calls on a generic key (was 319). The worst: **Blaze 32 of 80**, Dash 26, Dorinthea 23, Gravy 21. R25's recipe: STEP 1 probe (`n.la.d`, `n.a0`, the line ends `n.la.end`/`n.la.end0`: a temporary `console.error` after `const hit = a && n.tags.find(...)` in `explainNow`, then `git checkout engine/sparring.js`); read the hero's primer (`ui/tips.js`). Primer broken -> A/B a seat gate (R24's SPXKEEPPLAY shape); else words that name the card and what the line buys.

**v8.88 ✅ (R25 = engine thread 3 of 3; gate 5547 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, chaos 0 (289 games), `play '' '' 3` 816 games 0 refusals/violations/stalls, livecheck ALL PASS, server version 524 (DEPLOYED.json v8.88 · sage-v20 f4b900c55024)):**
- **Bravo's T1 swing, NO A/B NEEDED:** the probe showed the Coach swings Sledge of Anvilheim (or plays Disable) where the rules play Thunder Quake / Debilitate / Chokeslam / Cartilage Crush, and its line keeps that card for no less damage (`b.d` {dealt 0..+1, cards +1}). Bravo's primer is all blocks, so nothing contradicts it: words. `laKeepOver` ("Do this instead of playing Thunder Quake. Played out to the end of your turn, it lands as much damage and keeps Thunder Quake in your hand for their turn and your next."; "about 2 less damage but keeps"; the zone is read off the line's end: 28 of these lines ARSENAL the card, so "in your arsenal"). A line that still plays the rules' card later: `laKeepFirst` ("Do this before Cartilage Crush…"). Reaches Kayo, Dash, Enigma, Gravy too.
- **J159 FIXED:** the search keeps the rules' line end (`b.end0`); a board call names what its line has in play that the other has not (`laBoardNamed` / `laBoardEvenNamed` / `laBoardSpendNamed`: "ends the turn with Passing Mirage in play, which the other way does not"; Suraya when only this line makes her). Prism 48 -> 2 generic.
- **J165 FIXED** (Gemini CRITIC v8.86): `laOverAP` over a spending board line read "but … but"; now "spends more of your equipment to leave more on the board".
- **The playtester's watchdog:** v8.87's `playtest` run hung 28 min in the `sw` section (`navigator.serviceWorker.ready` never resolved) until the job's 30-min timeout killed it, so NO verdict was filed. Each section is now capped (`PLAYTEST_SECTION_MS`, 240 s) and `ready` at 60 s, so a hang files a FAIL. By hand on live v8.87: version + sw pass. If v8.88's run hangs/fails in `sw` again, it is real: read the run's artifact screenshots.
- Census, all heroes, generic calls: 319 -> 181. Drills `test/sharpboard.test.js` R25 + J159/J165 (each branch sabotaged red); `test/explain.test.js` key list (+5). Job aid line 28. LESSONS.md "R25". Gemini KNOWN NON-BUGS gained Bravo's Sledge swing.
**INBOX (marked at v8.88):** J159 J165 fixed. J163 fixed (v8.87's version section passed; the run then hung in sw, now watched). J164 seen (R26). J157 seen (R26).
**CADENCE:** R23, R24, R25 = engine 1-3 ✅. R26 = the look-back (sonnet), then the count resets: R27 = engine 1.
**GEMINI score:** round 23 (CRITIC v8.86): J164 real (layout, R26), J165 real (words, fixed): 2 of 2. Round 24 = NEWBIE on v8.88 (re-issued in this relay's final report: no NEWBIE v8.87 report arrived).
**IDEAS (carried):** an A/B helper that runs both halves x on/off in parallel and prints the four `WINS:` counts · `coachcensus.js --turn N` (T2/T3 calls are unmeasured) · a SEEDED tutorial drive · the Review's `costWords` wants the made/spent split · a `tools/liveprobe.js` that drives the LIVE site · the Marked crosshair could open a one-line "Marked: ..." tip on tap · the Coach's 3-line clamp at 375x548 could open the full reason on tap · the playtester could retry a hung section once before failing it.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 175 — CEO session_013xG9xCFs5PxREFE5ncHEgi, 2026-12-20, at v8.87)

**MODEL: opus · EFFORT: high · NOW: R25 = ENGINE THREAD 3 OF 3. Stop at ~100 tool calls. Lead: Bravo's T1 "Swing Sledge of Anvilheim | laKeep" (10x in `node tools/coachcensus.js bravo 20`, where the rules play Thunder Quake): a GENERIC key on a move a newbie questions (the Coach swings the hammer, the rules swing the big card). STEP 1 (no edit): what the line buys: R24's probe is the shape (a temporary `console.error(JSON.stringify(n.la.d))` right after `const hit = a && n.tags.find(...)` in `explainNow`, a scratch script over `match("bravo", foe, seed, 0)`, then `git checkout engine/sparring.js`); read Bravo's primer (`ui/tips.js`) and Sledge/Thunder Quake's printed text (`data/pool.js`). STEP 2: if it breaks his primer, A/B a seat gate (R24's SPXKEEPPLAY shape: `KEEPPLAY_SEATS`, the `keepPlayOn` line in `actSharp`): `SPXLA=all tools/tourney.js bravo '' 12`, both halves `TOURNEY_S0=0/12` x on/off as 4 background runs (~8 min; read the `WINS:` line), bar +5 of 384. No win: words (a `laKeep*` key naming the card kept and what the swing buys, from `b.d`; PLAY/DMG/KEPT fill in `explainNow` is the pattern). Second, if calls remain: J159 (Gemini PRO v8.84) Prism's `laBoardEven` generic words (`coachcensus.js prism 20`). Then gate, chaos, `npm run play '' '' 3`. Ship v8.88. Then the look-back R26 (sonnet medium: UI + words; J157 and whatever Gemini's round 24 files).**
**SMALL, any thread (sonnet UI ok): J157 (Gemini PRO v8.84, a real iPhone screenshot at 393x852): the REACTION STEP pill sits under the bottom-left of the red YOUR PRIORITY banner, over its left chevron; assert pill.bottom <= banner.top (or beside it) in the reaction-step drive (`tools/ui-drive.js`, `runStates4`'s R1 block reaches a reaction step).**

**v8.87 ✅ (R24 = engine thread 2 of 3; gate 5545 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, chaos 0, `play '' '' 3` 816 games 0 refusals/violations/stalls, livecheck ALL PASS, server version 522 (DEPLOYED.json v8.87 · sage-v20 95875a8696e4)):**
- **Azalea's T1 hold, A/B'd, NO MOVE SHIPPED.** The held line (8 of 80 states, over Read the Glide Path 3, Death Dealer 3, Scout the Periphery 2) deals 1-2 less and keeps a card and her equipment (`b.d` {dealt -1..-2, cards +1, spent -2..-3}). New seat gate SPXKEEPPLAY (`KEEPPLAY_SEATS = []`, any rule-policy move): census 8 -> 0; `SPXLA=all tools/tourney.js azalea '' 12` seeds 0-23: off 94 + 100 = 194, on 97 + 95 = 192 of 384. Words: `laHoldPlay` / `laHoldPlayEven` ("Hold Read the Glide Path and end your turn. Played out, this turn lands only about 2 more damage. Holding keeps a card in your hand and your equipment ready for their turn and your next."; "Hold off on Death Dealer" for an activation).
- **`judge.abAttacks`** (new reader: the swing route `legal` takes, `parser.isWeapon`). `laSwings` asked `abIsWeapon` (the TYPE line), so Death Dealer's arsenal load was called "Swung now" in 2 Azalea states.
- **J160 FIXED:** a marked hero wears a 16 px red crosshair on its portrait's outer top corner (either seat). Drive: `tools/ui-drive.js --only states4` (Arakni marks Kayo on T1, every seed), red with the field forced off. A word badge was wider than the 30-40 px portrait: don't.
- **J162 FIXED** (Gemini CRITIC v8.85): the tutorial Coach card at 375x548 clears the pill by 6 px and clamps its reason at 3 lines; `tools/ui-flow-drive.js` asserts 4 px (red before, Briar + Prism green).
- Drill `test/sharpboard.test.js` R24 (sabotaged red twice). Job aid line 27. LESSONS.md "R24". Gemini KNOWN NON-BUGS gained the Azalea hold.
- **Drive deps:** `htm@3.1.1` must be in the page-deps install (`tools/page.js` header now lists it), or every play.html drive dies on `html` undefined.
**INBOX (marked at v8.87):** J160 J162 fixed. J163 (playtester v8.86: the `version` section timed out waiting for the title on its first visit; the other 7 passed) seen: if the v8.87 run passes, mark it fixed; if `version` fails again, it is real (read `tools/playtest-smoke.js` `section("version"`). J157 seen (SMALL). J159 seen (R25). J134 seen.
**CADENCE:** R23, R24 = engine 1-2 ✅. R25 = engine 3, then the look-back R26.
**GEMINI score:** round 23 (CRITIC v8.85): J162 real (layout, fixed). Round 24 = NEWBIE on v8.87 (the relay's final report).
**IDEAS (carried):** an A/B helper that runs both halves x on/off in parallel and prints the four `WINS:` counts (R23 and R24 did it by hand) · `coachcensus.js --turn N` · a SEEDED tutorial drive · the Review's `costWords` wants the made/spent split · a `tools/liveprobe.js` that drives the LIVE site · the Marked crosshair could open a one-line "Marked: ..." tip on tap (the CR's meaning) · the Coach's 3-line clamp at 375x548 could open the full reason on tap.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 174 — CEO session_013xG9xA4jYZ8HHpAkA9vbc2, 2026-12-20, at v8.86)

**MODEL: opus · EFFORT: high · NOW: R24 = ENGINE THREAD 2 OF 3. Stop at ~100 tool calls. Lead: Azalea's T1 hold. `node tools/coachcensus.js azalea 20`: "End your turn | laHold" 8x where the rules play Read the Glide Path (a go-again NON-attack, so R23's `laHoldSwing` does not fire and the words stay generic). STEP 1 (no edit): what the held line buys: R23 left `NOTE.la` (the search's best, `b.d` + `b.end`) and `NOTE.a0` (the rules' move) on every explain; a temporary `console.error(JSON.stringify(n.la.d))` under `key === "laHold"` in `explainNow` prints it (R23 did exactly this, then removed it). Read Read the Glide Path's printed text (`data/pool.js`) and Azalea's primer (`ui/tips.js`). STEP 2: if the hold breaks her primer, A/B a gate (SPXKEEPSWING's shape: `KEEPSWING_SEATS`, `laSwings` in sparring.js; widen to "the rules play anything" as a new gate, not by editing the measured one): `SPXLA=all tools/tourney.js azalea '' 12`, both halves `TOURNEY_S0=0/12` in parallel (4 cores: 4 runs ~8 min), bar +5 of 384. No win: words (a `laHold*` key naming the card and what holding buys, from `b.d`). Then gate, chaos, `npm run play '' '' 3`. Ship v8.87. Then R25 = engine 3 of 3 (candidates: Bravo's "Swing Sledge of Anvilheim | laKeep" 10x over Thunder Quake; J159 Prism's laBoardEven generic words), then the look-back R26.**
**SMALL, any thread (sonnet UI ok, take both): J160 (a real tester, v8.83, Arakni vs Enigma): the hero's "marked" status (`sides.marked`, engine/sides.js:217; the feed says "Enigma is marked") is NEVER drawn in play.html (grep `marked` in ui/: nothing). Show a small Mark badge by the marked hero's life (either seat), with a drive assert in `tools/ui-drive.js`. J157 (Gemini PRO v8.84, a real iPhone screenshot at 393x852): the REACTION STEP pill sits under the bottom-left of the red YOUR PRIORITY banner, over its left chevron; assert pill.bottom <= banner.top (or beside it) in the reaction-step drive.**

**v8.86 ✅ (R23 = engine thread 1 of 3; gate 5544 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, chaos 0, `play '' '' 3` 816 games 0 refusals/violations/stalls, livecheck ALL PASS, server version 520 (DEPLOYED.json v8.86 · sage-v20 3b33f1695c9a)):**
- **J155 replayed and FIXED:** Azalea/Briar T1-3, 60 `laOverAP` calls: the go-again card is played in 40, held in 16, pitched in 4. `laSearch` keeps each line's end state (`best.end`, first deal), `laGoneTo` reads it, and the call says "Do this instead of leading with <card>" (`laOverAPHeld`). J151's Briar seed-0 state is now `laOverAPHeld` (Weave Lightning stays home).
- **J154 FIXED:** a one-use resource piece spent ahead of the go-again card says both (`laOverAPRes`, `laOverAPResHeld`). The `!/Spend$/` gate on `laSpendRes` stays (no drill showed a Spend-key line on a one-use piece).
- **J158 A/B'd, NO MOVE SHIPPED:** new seat gate SPXKEEPSWING (`KEEPSWING_SEATS = []`): Bravo T1 holds 14 -> 0; `SPXLA=all tools/tourney.js bravo '' 12` seeds 0-23: 238 off / 238 on (113/125 by half, both ways). The held line keeps a card for no less damage (Thunder Quake costs 6). Words: `laHoldSwing` ("Hold Thunder Quake and end your turn. Swung now, it costs you more cards than it costs them to block, and your hand is worth more as blocks on their turn."). Drills `test/sharpboard.test.js` (J154 J155 J158, each sabotaged red). Job aid line 26. LESSONS.md "R23". Gemini KNOWN NON-BUGS gained the Bravo hold.
**INBOX (marked at v8.86):** J154 J155 J158 fixed. J145 J148 J150 fixed (playtester v8.85 pass, J161 fixed). J157 J160 seen (SMALL above). J159 seen (R25 candidate). J134 seen.
**CADENCE:** R23 = engine 1 ✅. R24 = engine 2 (Azalea hold), R25 = engine 3, then the look-back R26.
**GEMINI score:** round 22 (PRO v8.84): J158 real (words, fixed), J159 real-ish (generic words, carried), J157 real (layout, small). Round 23 = CRITIC on v8.86 (the relay's final report; R22's 375x548 layouts are the first thing to try).
**IDEAS (carried):** the Review's `costWords` wants the made/spent split · a `tools/liveprobe.js` that drives the LIVE site · an A/B helper that runs both halves x on/off in parallel and prints the four counts (R23 did it by hand: 4 background runs, ~8 min) · `coachcensus.js --turn N` (R23's T1-3 replay script is the shape: step both seats with the rules, explain at each seat-0 own-turn decision) · a SEEDED tutorial drive.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 172 — CEO session_013xG9x9fgDJ11DkWbyUZML9, 2026-12-20, at v8.84)

**MODEL: sonnet · EFFORT: medium · NOW: R22 = THE LOOK-BACK (cadence: engine threads R19, R20, R21 done; the count resets after this). UI + words only, no engine/AI edit. Stop at ~100 tool calls. (1) The three SMALL layout items together, each asserted in a drive and sabotaged: J145 (the hero preview's right label `.dk-l` ellipsises mid-word at 375x548, `ui/flow.css` tail: shorten to "TAP A CARD" or let it wrap), J148 (the first-time tip `[data-b="tip"]` at 375x548 is y 48-248, 4 px over the bout header `[data-b="bout"]` b=52: give it 6 px clear), J150 (at 375x548 a 3-line Coach's call `[data-b="coach-call"]` y 58-155 covers the phase pill `[data-b="pill"]` y 142-160: at max-height 600 put the "Coach's call" label inline with the line, or step the pill; assert rail.bottom <= pill.top in `tools/ui-flow-drive.js`'s T3b block, `FLOW_VP=375x548 TUT_HERO=briar`, and the same with `TUT_HERO=prism`). (2) Read Gemini round 22 (PRO on v8.84) in the inbox (`node tools/reports.js --status new`), check each claim against the code before filing it real. (3) Ship v8.85 (gate, livecheck, server deploy). Then R23 = engine thread 1 of 3 (lead below).**
**R23 LEAD (opus high, an A/B): Bravo's T1 hold.** `node tools/coachcensus.js bravo 20`: the Coach says "End your turn | laHold" in 14 of 60 Bravo T1 states where the rules swing Thunder Quake (Azalea: 10 of 80, the rules activate Death Dealer). A newbie reads "skip your attack". Bravo's primer says nothing about it. STEP 1: what the held line buys (the search's `b.d` terms: a temporary `NOTE.lab = b` in `actSharp`'s last line, as R21's probe; LESSONS.md "R21"). STEP 2: A/B a seat gate that forbids the search's `endTurn` when the rules attack (`SPXLA=all tools/tourney.js bravo '' 12`, both halves `TOURNEY_S0=0/12`, then 24-47 if a half is flat). No win: words (laHold names what is kept for the block, e.g. "Thunder Quake is worth more as a block on their turn").

**v8.84 ✅ (R21 = engine thread 3 of 3; gate 5541 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, chaos 0, `play '' '' 3` 816 games 0 refusals/violations/stalls, livecheck ALL PASS, server version 516 (DEPLOYED.json v8.84 · sage-v20 ca030059c43c)):**
- **`tools/coachcensus.js [hero|all] [seeds=20]`** (STEP 1): per hero, T1 states, how many differ (rules vs Coach), how many on a generic key, the top 3 "move | key (rules: move)" rows. Drill `test/coachcensus.test.js` (sabotaged red). `all 20` ~1 min.
- **STEP 2, the worst hero: Prism** (48 of 80 differing calls on a generic key). **STEP 3, words only** (no row breaks a primer; Prism's primer is about taking the figment). Her "this spends some of your equipment" (`laBoardSpend`) fired 40 times; measured `d.spent` (the line's gear lost minus the rules' line's): > 0 in 5, = 0 in 27, < 0 in 8. New `laBoardEven` ("The other way to start spends at least as much of your equipment, and played out, this one leaves more on the board…") unless the line spends more. `OVERAP_GAIN` got the spend keys (no more "comes out ahead"). No move changed (Prism 64 of 80 differ before and after). Drill `test/sharpboard.test.js` R21 (sabotaged red). Job aid line 24. LESSONS.md "R21" (with the census's other unacted rows: Bravo/Azalea `laHold`, Dorinthea Dawnblade vs Blossom, Dash all generic).
**INBOX (marked at v8.84):** J152 fixed (playtester v8.83 pass). J145 J148 J150 seen (R22 part 1). J134 seen.
**CADENCE:** R19, R20, R21 = engine 1-3 ✅. R22 = the look-back. Then R23 = engine thread 1 of 3 (Bravo's T1 hold).
**GEMINI score:** round 21 = REGULAR on v8.83 (not yet back). Round 22 = PRO on v8.84 (the relay's final report).
**IDEAS (carried):** the Review's `costWords` wants the made/spent split · a `tools/liveprobe.js` that drives the LIVE site · an A/B helper that runs both halves x on/off in parallel and prints the four counts · `coachcensus.js --turn N` (T1 only today; later turns need a played-out start).


## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 166 — CEO session_013xG9xCsXvi2XCuZiqdWJpu, 2026-12-20, at v8.78)

**MODEL: sonnet · EFFORT: medium · NOW: R16 = the Gemini copy/UI sweep (no engine, AI or server logic): J126 (scroll the Coach's ringed rail tile into view at 393x852), J127 (the fallback's "equipment" on a WEAPON says "weapon"; Azalea's turn-1 load gets its own `CALL_WHY` key: copy + one key), J128 (the hero preview at 375x548: separator after "AS PRINTED", the deck strip clipped under SIT DOWN), J129 (Prism's primer: gloss Herald/figment in plain words, test `tutorial-primer` pins the gates), J130 (defense not defence in `ui/tips.js`, then `feedvoice`), and NEW (R15): at 375x548 the tutorial's first-time tips (ap, goagain, intellect, defend, equip) sit under the Coach's rail (tip top 48-90, rail bottom 171-190; probe: `tools/ui-flow-drive.js`'s tutorial journey with its vp set to [375, 548], scratch copy — probably old, the drive only runs 393x852; check v8.77 first). A copy fix in `engine/sparring.js`'s `CALL_WHY` text alone is still copy. Stop at ~80 tool calls; ship as v8.79.**

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 162 — CEO session_013xG9xC8nRzahRD3VKMTTt4, 2026-12-20, at v8.74)

**MODEL: sonnet · EFFORT: medium · NOW: R13 = the CRITIC pass on the 14 tutorial primers (copy + layout only; no engine/AI/server code). ONE item: open `play.html?screen=f2` > TUTORIAL > each hero (`ui/tips.js` `PLANS` :180, `Primer` :283, `PRIMER_LEAD`/`PRIMER_GAP`; `tools/ui-flow-drive.js` `TUT_HERO=<key>` drives one) at 393x852 and 375x548; read each primer as a stranger: does the plan line say what to DO in the first turn, in player words, no jargon (J116's class), does Start sit in the thumb zone, does any primer run long? Fix copy in `PLANS` only for lines you can check against the hero's printed cards (golden rule: no invented effects); list the rest as IDEAS. Drill = the existing primer box asserts across all 14 (`for h in $(...cat.list keys); do TUT_HERO=$h node tools/ui-flow-drive.js --chromium-only --only modes --mode tutorial; done`). If room remains: J116's hero-mechanic tips (arcane/Embodiment/fusion) as IDEAS only. Gemini round 15: CRITIC on the primers. Stop at ~80 tool calls.**

**v8.74 ✅ (R12, the look-back; UI only; gate 5529 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, livecheck ALL PASS, server version 496):** **J117** (real): in a tutorial the card the Coach's call names wears a pulsing brass ring (`.cd.coachpt`, `ui/table.css` tail; `ui/app.js` passes `call.action.uid` as `point` to `DawnUITable.Live`; `ui/table.js` sets `m.point` and the class on hand, rail and your board cards; still under reduced motion). Only while the rail and the Coach are on, nothing at a networked table. Drill in `tools/ui-flow-drive.js` (tutorial journey, Chromium + WebKit 393x852): exactly one ringed element and its `data-uid` is the call's card, none when the call names no card; sabotaged, it fails. **J118(2)** (real): a hero picked at the grid is written to the Title's remembered hero at once (`ui/app.js` `picked`; `ui/session.js` now exports `readLast`/`writeLast`), so Back from the sit-down no longer leaves "YOUR HERO: KAYO"; drilled and sabotaged. J118(1) is the desktop pointer wording (J114). J120 = the playtester's v8.73 pass. Not checked on a real iPhone: the ring's look on a 80x112 hand card (job-aid line added).
**CADENCE:** R11a/b/c + R12 done, the count RESETS: engine thread 1 of 3 is next after R13. Queue: **Briar's tutorial gap** (R11a: nothing clears; her seat wins ~152/192; lead: Azalea's wall blocks with def-3 arrows while her arsenal is empty), then the next two engine threads (the hand over-block reading list below), then the look-back. Briar and any AI A/B = opus; high only for the A/B.
**GEMINI score:** r13 (NEWBIE, v8.71): 3 of 4 real or half (J115, J117, J118(2) fixed). Round 14 (REGULAR on Azalea, v8.73) not yet back. Round 15: CRITIC.
**CEO defaults (user may overrule):** the ring is brass (the Coach's colour) and pulses; a hero picked in Single Player or the Tutorial grid is the Title's hero.
**HOSTING NOTES (for the user, one line):** `node tools/site.js --out dist`, upload `dist/` to any static host (https for the service worker). CEO default: no CI job publishes `dist/` yet (user may overrule).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 159 — CEO session_013xG9xB3WPyCaXjPFvtB6Cj, 2026-12-20, at v8.71)

**MODEL: opus · EFFORT: high · NOW: R11b = the seat screen on the other four tutorial gaps (ALPHA-TIMELINE.md PART 7 row R11). From a worktree snapshot, one hero at a time in the background, output to a file, ONE blocking wait each: `node tools/seatscreen.js boltyn 12 4 > $SP/boltyn.txt` (~15 min: 53 gates x 2 arms x 192 games), then `lyath`, `azalea`, `viseraibw`. Any gate AT THE BAR (+5 of 192) gets its second sample: `TOURNEY_S0=12 node tools/seatscreen.js <hero> 12 4 <GATE>`; both halves up = a PLANS entry (`ui/tips.js:180`, evidence beside each line, a drill in the tips test) and, for a `seatGate` knob, the hero joins its `*_SEATS` list (`engine/sparring.js:218-230`; then `npm run play '' '' 3` 0/0/0). Write each hero's table into LESSONS.md "R11b" (the R11a entry is the template) and update the gap comment (`ui/tips.js:256-260`). If none clears: R11c = the first NEW reader for the closest hero (a hero-specific decision none of the 53 gates makes). Gemini lens: NEWBIE on Briar (round 12). Stop at ~100 tool calls.**

**v8.71 ✅ (R11a, Briar; J108 fixed; gate 5525 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0; server version 490; livecheck ALL PASS):** **Briar: no policy clears the bar.** All 53 gates, seeds 0-11 (`SPX<GATE>=none` vs `=briar`, 192 games an arm, baseline 152): RXLIVE +4, PITCH3 +4, RXPLAN +3, the rest -6..+2. Second sample (seeds 12-23): RXLIVE -1, RXPLAN -1, PITCH3 +4; PITCH3 at seeds 24-47 +3, -4 (613 -> 620 of 768: noise). Briar keeps the generic line. Her seat wins ~79% already, so +5 of 192 is an eighth of her losses: her next plan needs a NEW reader, not a gate. LESSONS.md "R11a". New tool: `tools/seatscreen.js` (the whole screen in one command). **J108** (Gemini PRO: Scar Tissue said its rider rode AND "on-hit clauses need an attack — skipped") fixed: `engine/effects.js` `_rxRode`, drill in `test/reactions.test.js` (sabotaged). J108 `fixed`, J109 (v8.70 playtest, all 8 passed) `seen`.
**CADENCE:** R11a = engine thread 1 of 3 (the J108 feed fix). R11b = 2 of 3.
**GEMINI score:** r11 (PRO): J106 = the pump family, J107 real (v8.70), J108 real (v8.71). Round 12: NEWBIE on Briar (asked in v8.71's report).
**CHANGELOG note:** CHANGELOG.md on main holds v8.71 at the top.
**HOSTING NOTES (for the user, one line):** `node tools/site.js --out dist`, upload `dist/` to any static host (https for the service worker). CEO default: no CI job publishes `dist/` yet (user may overrule).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 158 — CEO session_013xG9xAvdAWGEpQwEDrj6XW, 2026-12-20, at v8.70)

**MODEL: opus · EFFORT: high · NOW: R11a = Briar's tutorial plan (ALPHA-TIMELINE.md PART 7 row R11; ONE hero per thread). `ui/tips.js:256-258` lists the five gaps; Briar is the closest to the bar (best: SPXRXLIVE, 160 -> 163 of 192). A/B a Briar-seat policy at 3 seeds (6-12 if unresolved) per CLAUDE.md "The AI": `node tools/tourney.js briar '' 12` with `SPX<GATE>=none` vs `=briar` from a worktree snapshot; if one clears the bar, add Briar's `PLANS` lines (`ui/tips.js:180`, evidence beside each line) and drill them; if none does, write the verdict in LESSONS.md and take Boltyn (7.3 -> 7.8 of 28) the next thread. Gemini lens for the block: NEWBIE on Briar. Stop at ~100 tool calls.**

**v8.70 ✅ (R10 = P17b, the W1 bar re-measured; J107 fixed; gate green, scenes 179/0, fairness exit 0):** **W1 bar: NOT MET.** Row by row: witness 0 contradictions in 578 games, 0 deck entries unused ✅ · the rulebook census 1203 numbered rules, 0 GAP ✅ · MATCHUPS regenerated at v8.70 (816 games): 0 refusals / 0 violations / 0 stalls ✅, PILOT verdicts 19 -> **16** (each measured in PILOT-1..9, none fixed, so "answered" is honest only as "measured") ❌ · first five minutes green on Chromium (8 taps, 3.1 s) and WebKit (6 taps) ✅ · inbox: J106 (Gemini PRO: 16 lethal under-blocks, all after a pump with no defense reaction left, `node tools/underblocks.js`; the pump family, PILOT-9's four cuts did not beat it) ❌ · the iPhone lines wait for the user ⏳ (`docs/TESTER-JOB-AID.md`). **J107** (the Review after a T1 concede said "0 choices ... every one was the Coach's call") now reads "No choices were made in this game." (`ui/review.js` `leadWords`). J105 = v8.69's playtest, all 8 sections passed. J105 J106 marked `seen`, J107 `fixed`.
**CADENCE:** the look-back count is 0 (R10 changed no engine code). R11 is an AI-policy thread: engine thread 1 of 3.
**GEMINI score:** r11 (PRO, v8.68): J106 = the known pump family (unscheduled), J107 real (fixed v8.70). Round 12's lens: NEWBIE (on Briar).
**CHANGELOG note:** CHANGELOG.md on main holds v8.70 at the top.
**HOSTING NOTES (for the user, one line):** `node tools/site.js --out dist`, upload `dist/` to any static host (https for the service worker). CEO default: no CI job publishes `dist/` yet (user may overrule).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 157 — CEO session_013xG9xAJGdVVzJfD4yHFjvm, 2026-12-19, at v8.69)

**MODEL: sonnet · EFFORT: medium · NOW: R10 = P17b, the W1 bar re-measured (ALPHA-TIMELINE.md PART 7 row R10; the bar is PART 5 line ~192, "W1 EXIT BAR"). Run each bar row's own command, write the honest verdict (met / not met, row by row, with the number) into this file's "W1 bar" line and the R10 row; no code change unless a row's own tool is broken. Gemini lens for the block: NEWBIE (a fresh private tab). Stop at ~100 tool calls.**

**v8.69 ✅ (R9 part 1, the witness family; live, server deployed, gate 5524 pass / 0 fail / 5 skipped, livecheck ALL PASS; read the v8.69 playtest verdict first: `node tools/reports.js --source playtester`, scenes 179/0, fairness exit 0, chaos clean):** (1) **The witness hears the pumps:** `attackRx` taps `["self", N]` around the reaction layer's push, `faceUpArsenal` taps its riders (`ga`, `self`) around the stamp; listeners only. `tools/oracle.js`'s `ga` accepts the arsenal stamp; `self` stays counted-not-checked (Look Tuff's `self` rides `runOps` with no branch). `test/witnesstap.test.js`, sabotaged red 3 ways. WITNESS.md regenerated at v8.69: never fired 123 -> 107, 0 contradictions in 578 games, every attack-reaction pump (Pummel, Out for Blood, Overpower, Scar Tissue, Two Sides, Ironsong, Agile Engagement, Nip at the Heels, Courageous Steelhand ...) now fired. The 31 `(self)` clauses still NEVER FIRED are an attack's OWN conditional pump ("if ..., this gets +N{p}": Bare Fangs, Rough Up, Wounded Bull, Widowmaker ...) applied in place by `judge.linkNow`'s readers, not an op: a P12c tap at that reader is the next witness lead (opus, engine-side). (2) **J103/J104 (Gemini r11 early, REGULAR v8.67), fixed:** `laBoard` no longer says the played card stays on the board; the Review's lead counts in grammar (`ui/review.js` `leadWords`). J103 J104 marked `fixed`, J102 (v8.68 playtest, all passed) `seen`.
**HOSTING NOTES (for the user, one line):** to host it elsewhere: `node tools/site.js --out dist`, upload `dist/` to any static host (https for the service worker); the server tables still talk to the Supabase project in `ui/data.js`. CEO default: no CI job publishes `dist/` yet (user may overrule).
**CADENCE:** the look-back count is 0 (R9's tap changed no behaviour, so it does not count). After R10: R11 tutorial gaps (opus · high; one hero per thread); the rest of R9's Leftovers stay "any thread".
**GEMINI score:** r9 (CRITIC, v8.65): 6 filed, J93/J92/J94 real (fixed v8.67-68), J95/J96 fixed v8.66, J97 audio = IDEAS. r10 (REGULAR, v8.66 per J99/J100): 2 filed, both repeats of J92/J94 (fixed v8.68). r11 (PRO, v8.69): ask the user to paste it. J103/J104 (REGULAR v8.67, filed before r11) both real, fixed v8.69. Round 12's lens: NEWBIE.
**CHANGELOG note:** CHANGELOG.md on main holds v8.68 at the top.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 155 — CEO session_013xG9xCUkihKVNi9ZCUBjJw, 2026-12-19, at v8.67)

**MODEL: sonnet · EFFORT: medium · NOW: S6 = hosting-ready (ALPHA-TIMELINE.md PART 7 row S6, line ~353): a new `tools/site.js --out <dir>` copies exactly the files a first visit to play.html loads (reuse `tools/weight.js`: `measure()` :31 walks `localRefs` :10 / `cssRefs` :21; add index.html (the redirect), sw.js and whatever manifest/icons the pages name) + `.nojekyll` into one folder and prints the file count and bytes. Serve that folder (`python3 -m http.server` from the scratchpad) and point `node tools/livecheck.js --url http://localhost:<port>/` at it (`--url` exists, :49): the load rows must pass; the server-table rows need the live function, so say which ran. A drill `test/site.test.js`: the copied set holds every `<script src>`/`<link href>` play.html names, and nothing under test/ tools/ docs/ server/. No APP_VER unless a page file changes. THEN (same model, only if NOW ships under ~60 calls): THE UI TRIO below, one release (v8.68). Page deps: TOOLBOX. Stop at ~120 tool calls.**

**v8.67 ✅ (S5 + J93; live, server v8.67 deployed (version 482), gate 5512 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, livecheck ALL PASS; read the playtest verdict first: `node tools/reports.js --source playtester`):** (1) **the census:** `node tools/dbcensus.js` (read-only; `--sweep` deletes; each junk rule is quoted from the SQL that already deletes it lazily). DB 16.6 MB; the public tables are 3.05 MB, the rest is Postgres's and Supabase's own schemas (pg_catalog ~10.9 MB, auth ~2.9 MB). Junk by the server's own rules: ONE stale seek (the v8.66 playtest's), swept; tables idle 48 h were already gone; 0 `zz-` rows anywhere. `test/dbcensus.test.js` keeps the sweep off players, identities, recovery, ratings and auth, and off results/reports except a `zz-` mark. (2) **J93 (Gemini):** a concede counted as a Review "choice" priced as losing the game: `ui/review.js` `choicesOf` skips it (drill in `test/tutorial-review.test.js`, sabotaged red).
**FOR THE USER (one line, not swept):** 273 livecheck test players ("Lc…", one per run, `tools/livecheck.js:18`), 524 nameless players never seen again, 246 used recovery codes, 1063 anonymous sign-ins, 9 wontfix reports; well under 1 MB together. CEO default (user may overrule): keep them; deleting players needs the user's word.
**THE UI TRIO (sonnet; each `seen` in the inbox):** **J85** the result pad's note button (`ui/flow.css:510` `.f7 .gnb`, `top:12px`; desktop :590) sits ON the foe's portrait: move it beside "Run it back?" (`ui/circuit.css:144`) or into `.acts2`; `tools/ui-flow-drive.js --only boxes --screen "result pad"` stays green. **J92** the title subtitle ("Flesh and Blood practice. Ready-made decks, your hero.") wraps to 2 lines at 393x852 and the Player chip (top 346 px) clips "hero."; also the duplicate tilted ALPHA stamp is hidden only at >=900 px (grep the subtitle in `ui/`). **J94** desktop: `[data-b='review-sheet']` (`ui/review.js:221`) spans 1280 px; give it the 480 px centred column the result pad got in v8.65 (`ui/flow.css:590` pattern). Verify with element boxes (`tools/ui-drive.js`, `tools/ui-desktop-drive.js`).
**STILL OPEN, unverified (leave unless seen):** J66's edge `ui/review.js` (`!(c.gap > 0)` hides a `over:"survive"` price with gap 0) · JUDGE!! is an insider word on the menu (`ui/menu.js:104`, J81: left as the brand). R0 #5 is answered by `sameIn` where the two moves are one card or one gear.
**CADENCE:** the look-back count is 0 (slim steps do not count). After S6 (and the trio): R9 scenes (opus · medium), R10 P17b, R11 tutorial gaps (PART 7 rows).
**GEMINI score:** r8 (REGULAR, v8.64): 4 filed, 3 real (fixed v8.66). r9 (CRITIC, v8.65): 6 filed (J92-J97): J93 real (fixed v8.67), J95/J96 already fixed by v8.66, J92/J94 real UI (the trio), J97 audio = IDEAS. Round 10's lens: REGULAR (v8.67).
**CHANGELOG note:** CHANGELOG.md on main holds v8.67 at the top.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 154 — CEO session_013xG9xBt9cMkH4Q9xpSa6cE, 2026-12-19, at v8.66)

**MODEL: opus · EFFORT: high · NOW: S5 = the database census, then the sweep (ALPHA-TIMELINE.md PART 7 row S5, line ~352). READ-ONLY FIRST: every Supabase table's rows and bytes (`server/supabase/0*.sql` create them: `tables` 001, `players`/`identities`/`recovery` 002, `recovery_attempts` 004, ratings 006, ladder 008, seek 009, reports 013; SUPABASE.md names them), via api.supabase.com (the proxy injects the token; a one-off Node fetch needs `NODE_USE_ENV_PROXY=1`; `tools/supabase-deploy.js` shows the project ref and call shape). Then delete ONLY what the repo's own retention calls junk (`001_tables.sql:48` rooms older than 48 h; `zz-selfcheck*`/`zz-namecheck*` rows the self-checks left) and list anything else for the user in ONE plain line. Never touch `fixed`/`seen` reports or ranked data. No APP_VER unless code changes. Stop at ~120 tool calls.**

**v8.66 ✅ (S4 + inbox; live, server v8.66 deployed (version 480), gate 5508 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, audit 455 full (unchanged), livecheck ALL PASS; read the playtest verdict first: `node tools/reports.js --source playtester`):** (1) **the pool diet:** `tools/pin-pool.js` `KEEP` + `slimRecord` (records keep only the fields the page or a Node reader asks for); `data/pool.js` 1.54 -> 0.97 MB raw, 136 -> 82 KB gz; a first visit 5.13 -> 4.62 MB raw, 1.386 -> 1.331 MB gz (`test/weight.test.js` re-pinned at +5%). `functional_text_plain` is derived: `engine/cards.js` `plainText` (index.html's loader binds the same function); `slimRecord` refuses a re-pin where the derivation does not give upstream's plain text back. All 851 records map byte-identically before and after (the engine plays the same cards). `node tools/pin-pool.js --slim [--check]` needs no fetch. `unique_id` is gone (16 KB gz of random ids): `test/staged.test.js` keys on name|pitch (no two records share one). The card SET is unchanged, CEO default (user may overrule): 30 records are kept by type, not by a list (tokens the engine can mint + Arakni's Agents + 3 demi-heroes no hero becomes), ~3.5% of the file. (2) **J90 (the user's):** a popped Runechant's arcane prompt showed a blank face (a token that left play is in no zone): `ui/table.js` `cardNamed` falls back to the pool by name, tokens only. (3) **Gemini J86/J87/J89:** `ui/review.js` `sameIn` (gp52 = 52; two same-colour copies in hand = one choice) and `passWords` ("Don't block" at a block step); drills in `test/tutorial-review.test.js`. (4) The flow drive's F7 result-pad count was red since v8.65 (its Review button): a `skip` note in `tools/ui-flow-drive.js:69`.
**OPEN, J85 (seen; small UI, a sonnet thread or fold into a release):** the result pad's note button (`ui/flow.css:510` `.f7 .gnb`, `top:12px`) sits ON the foe's portrait in the top bar. Move it beside the "Run it back?" cap (`ui/circuit.css:144`) or into `.acts2`; `tools/ui-flow-drive.js --only boxes --screen "result pad"` must stay green.
**NOT RUN this thread:** the WebKit half of `tools/ui-flow-drive.js` (its browser closed on the first screen: a fresh container needs TOOLBOX's WebKit deps first). The playtest workflow covers a real phone browser.
**CADENCE:** the look-back count is 0 (slim steps do not count). After S5: S6 hosting-ready (sonnet), R9 scenes, R10 P17b, R11 tutorial gaps (PART 7 rows).
**GEMINI score:** r8 (REGULAR, v8.64): 4 filed (J86-J89): 3 real Review label bugs (fixed v8.66), 1 already fixed (J88, v8.65). Round 9's lens: REGULAR (S4 is a slim release: does anything load slower or break).
**CHANGELOG note:** CHANGELOG.md on main holds v8.66 at the top.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 153 — CEO session_013xG9xBPDJmvTu7uqBPvsyB, 2026-12-19, at v8.65)

**MODEL: opus · EFFORT: high · NOW: S4 = the pool diet (ALPHA-TIMELINE.md PART 7 row S4, line ~351): `tools/pin-pool.js` writes only the fields the page reads and only the cards a precon list prints (RULING, user, 2026-11-23); DATA_VER bump (now sage-v19; `mapDbCard` is mirrored in `useCardDB`, `test/loader.test.js`), server redeploy, a release (v8.66). Measure first: `node tools/weight.js` before/after (`test/weight.test.js` pins the budget), `test/drift.test.js` reads the re-pin, `node tools/pin-crkw.js --check`. Stop at ~120 tool calls. IF this release goes out anyway, fold in J85 (below) ONLY if it is a 5-minute UI fix; otherwise leave it for a sonnet thread. Page deps: TOOLBOX.**

**v8.65 ✅ (R8c, UI only; live, server v8.65 deployed (version 478), gate 5506 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, livecheck ALL PASS; the playtest verdict arrives ~10-20 min after the push: `node tools/reports.js --source playtester`, read it first):** the whole-match look-back, one match per size (393x852, 1280x800: title -> Single player -> hero -> the table to the last life -> the result -> the Review -> the rematch; script pattern in this thread: `ui-drive.js` `launch`/`openPage`, `DawnUIApp.session()` `holder()`/`suggest()`/`submit()`, MEASURE + `judgePhone` every 5th decision): 0 page errors, 0 refusals at either size. Three finds, all fixed: (1) **the Review was the tutorial's alone** (`ui/app.js:320`, `review=${(tut || kind === "local") && s.replay …}`): a regular never saw it, now every Single player result pad offers "Review the game" (guard: `tools/ui-flow-drive.js` journey); (2) **desktop result pad and tutorial primer/start/rail stretched to 1260 px** (J82/J83; `ui/flow.css` and `ui/circuit.css` tails, a 480 px column; guards in `tools/ui-desktop-drive.js` `colBox`); (3) **the chain rail's "Chain"/"N links" were 9 px** (`ui/table.css:427,433`, now 11). A play-through with `suggest()` is always the Coach's call, so the Review said "every one was the Coach's call": the Review's differing-turn path stays covered by the flow drive's "stray" tutorial game.
**OPEN, filed J85 (design choice, small, UI only):** the result pad's note button (`ui/flow.css:510` `.f7 .gnb`, `top:12px`) sits ON the foe's portrait in the top bar (phone and desktop). It needs a spot that is not the bar and not over the paper's GG corner (e.g. beside the "Run it back?" cap line, `ui/circuit.css:144`, or in `.acts2`). Checked and NOT a bug: a hand card partly off the left edge (`hand-0` x -59..-78) is the hand row's own scroll; the result button named `data-b="rematch"` is the primary NEXT UNBEATEN (the sec REMATCH is `new`): a name quirk only.
**STILL OPEN, unverified (leave unless seen):** J66's edge `ui/review.js:150` (`!(c.gap > 0)` hides a `over:"survive"` price with gap 0: find ONE real review record first) · R0 #5 (`pickTurns` `ui/review.js:132` only sees `diffs`, built from `!sameMove` at :105: needs a real record where `moveKey` differs for the same-looking move) · JUDGE!! is an insider word on the menu (`ui/menu.js:104`, J81: left as the brand).
**CADENCE:** R8 was the look-back (3 of 3 after R4); the count is back to 0. Next look-back after three engine threads. After S4: S5 database census + sweep, S6 hosting-ready, R9 scenes, R10 P17b, R11 tutorial gaps (PART 7 rows).
**GEMINI score:** r7 (REGULAR, v8.63): 2 filed (J82, J83), both real, both desktop, fixed (J82 v8.64, J83 v8.65). Round 8's lens: PRO or CRITIC (user pastes the round).
**CHANGELOG note:** CHANGELOG.md on main holds v8.65 at the top.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 152 — CEO session_013xG9xAmLp1ZwWHdonfSA2F, 2026-12-19, at v8.64)

**MODEL: sonnet · EFFORT: medium · NOW: R8c = the whole-match look-back, the one R8 item still never driven (ALPHA-TIMELINE.md PART 7 row R8). UI only; stop at ~60 tool calls. Play ONE whole match per seat size (393x852, desktop 1280x800) as a REGULAR: title -> Single player (no WHO now) -> a hero -> the table -> the Review -> the rematch. Use `tools/ui-drive.js`'s `launch`/`openPage`/`PLAY` with `play.html?hero=&foe=&seed=&first=&pace=0` (TOOLBOX), assert on element boxes, and file what is wrong with `tools/judge-send.js --source ceo`. Fix what is small and UI-only in the SAME release (v8.65); no finds = no release, say so. STILL OPEN, unverified (leave unless the look-back shows one): J66's edge `ui/review.js:150` (`!(c.gap > 0)` hides a `over:"survive"` price with gap 0: first find ONE real review record where it happens) · R0 #5 (the Review ranks a turn where YOU = the Coach's call: `pickTurns` `ui/review.js:132` only sees `diffs`, which `reviewScan` :105 builds from `!sameMove`, so it needs a real record where `moveKey` differs for the same-looking move, e.g. two copies of one card) · JUDGE!! is an insider word on the menu (`ui/menu.js:104`, J81: left as the brand). THEN (a separate thread, NOT this one): S4 pool diet = **opus · high** (PART 7 row S4: `tools/pin-pool.js`, DATA_VER bump, server redeploy). Page deps: TOOLBOX.**

**v8.64 ✅ (R8b, UI only; live, server v8.64 deployed, gate 5506 pass / 0 fail / 5 skipped, scenes + fairness clean, livecheck ALL PASS):** Gemini's NEWBIE round J78-J81 + R8's leftovers. A first Single player goes straight to the heroes (`ui/app.js` `single`; WHO still opens from Multiplayer and the title chip; CEO default, user may overrule; flow drive asserts it). Pay hint and first tips say "the 1, 2 or 3 in its top-left corner is what it pays" and "to read a card, hold it" (`ui/table.js:169`, `ui/tips.js`). Title line "Flesh and Blood practice. Ready-made decks, your hero." (`ui/flow.js:246`). Desktop: reorder arrows are drawn SVG chevrons centred in their circles, the first-time tip is a 440 px card on a wide window (`ui/table.css`, `ui/flow.css`; box asserts in `tools/ui-desktop-drive.js`). Welcome card says "this device". J78-J81 marked fixed; J77 (v8.63 playtest, 8/8) seen. The v8.64 playtest verdict arrives ~10-20 min after the push: `node tools/reports.js --source playtester`; read it first.
**CHANGELOG note:** CHANGELOG.md on main holds v8.64 at the top. GEMINI score: r6 (NEWBIE, v8.62): 4 filed, all 4 real/small, 4 shipped v8.64 (J80 is a design choice, decided). Keep the NEWBIE lens only if the hit rate holds; round 7's lens is REGULAR (a whole match, then the Review).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 151 — CEO session_013xG9xAsMxD75CCLLpXznYF, 2026-12-19, at v8.63)

**MODEL: sonnet · EFFORT: medium · NOW: R8b = the rest of P19g, UI only (ALPHA-TIMELINE.md PART 7 row R8). v8.63 took Gemini's four desktop finds (J73-J76: Escape closes Inspect/pile/Review; "TAP" capitals and "the first you tap is" follow the mouse; J73 "tap them" is a card's own rule, wontfix). STILL OPEN, in order, ONE release with what lands: (1) the whole-match look-back that was never driven: ONE match per seat size (393x852, desktop 1280x800), the Review, the rematch, as a regular; file what is wrong with `tools/judge-send.js --source ceo`; (2) J66's edge: `ui/review.js:150` `if(!c || !(c.gap > 0)) return null` would silence a `over:"survive"` price with gap 0 (the search's v is +-1000, `engine/sparring.js:1965`; first find ONE real review record where it happens, else leave it: unverified); (3) R6's desktop leftovers: the ord-left/right chevrons clipped in their 44 px circles, the first-time tip stretching full width (`tools/ui-desktop-drive.js`, add one box assert per fix); (4) R0 #5 (the Review ranks a turn where YOU = the Coach's call; `pickTurns`, `ui/review.js:~130`) and #6 (hand text ~8 px at rest: "hold a card to read it" in the first tip); (5) the Welcome sheet says "on this phone" on desktop (`ui/select.js:52`, minor). Stop at ~60 tool calls. Engine needed -> leave it. NEXT after R8b: S4 pool diet (PART 7). Page deps: TOOLBOX.**

**v8.63 ✅ (R8 half, UI only):** `ui/table.js` (Escape effect before `asksMe`), `ui/review.js` (Escape in `ReviewSheet`), `ui/boot.js` (`TAPWORD`/`clickWord`, case-insensitive, `is` added, `them` dropped), drill in `tools/ui-desktop-drive.js`. J72 (playtest v8.62: all 8 sections passed) -> fixed. The v8.63 playtest verdict arrives ~10-20 min after the push: `node tools/reports.js --source playtester`; read it first.
**CHANGELOG note:** CHANGELOG.md on main holds v8.63 at the top.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 150 — special ops CEO session_013xG9x856Jq72QvE8wTcosQ, 2026-12-19, at v8.62)

**SPECIAL OPS ✅ (v8.62, outside the relay; the user asked):** the playtest loop from Gemini's J69 spec. `.github/workflows/playtest.yml`
runs BY ITSELF on every push to main that changes index.html: it waits for Pages to serve the new APP_VER, plays the live site in
mobile Chromium (`tools/playtest-smoke.js`), and files its verdict in the inbox as `source playtester` (J71 = the wiring check, wontfix).
So: after you ship, the verdict arrives ~10-20 min later; the NEXT thread reads it first (`node tools/reports.js --source playtester`),
marks a pass `seen` -> `fixed`/`wontfix`, and treats a FAIL as the first item. `tools/judge-send.js` files from a script (Gemini: `--source gemini`).
R8's item (1) (J69 #2, JUDGE!! on SENDING forever) SHIPPED in v8.62: 15 s abort + the reason; JUDGE!! also opens from the title's cog.

**MODEL: sonnet · EFFORT: medium · NOW: R8 = P19g, the REGULAR look-back (ALPHA-TIMELINE.md PART 7 row R8): drive one whole match per seat size (393x852 phone, the desktop viewport `openPage` names "desktop"), the Review and the rematch, as a regular player would; then fix what is small and VERIFIED, in this order, and ship ONE release with what lands: (1) ✅ v8.62; (2) J66's edge: `ui/review.js:150` `if(!c || !(c.gap > 0)) return null` silences `costWords` when `over:"survive"` rides with gap 0 (verify with a drill first); (3) R6's desktop leftovers: the ord-left/right chevrons clipped in their 44 px circles, the first-time tip stretching full width (`tools/ui-desktop-drive.js` asserts boxes; add one per fix); (4) R0 #5 (the Review ranks a turn where YOU = the Coach's call) and #6 (hand text ~8 px at rest: "hold a card to read it" in the first tip). Stop at ~60 tool calls; what is left stays here. UI only: if a fix needs engine/, leave it for an opus thread. Page deps: TOOLBOX.**


## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 148 — CEO session_013xG9xBoChtVbSc846b9UkE, 2026-12-19, at v8.61)

**MODEL: opus · EFFORT: high · NOW: R7 = PILOT-9, an AI policy A/B (ALPHA-TIMELINE.md PART 7 row R7). Two jobs, each may end "no release": (1) the Sharp search walled SHORT at a lethal power that never moved: `node tools/matchups.js lyath dorinthea 5 --sharp`, game lyath-vs-dorinthea seed 15839 (first=1) T16 (pd 7, wall 5, hp 2, Tension in the Air spare); the search's wall is `o.wallSet` (engine/sparring.js ~:1697-1699, set at ~:2151), Steady has no such case. (2) the pump family: two earlier reach cuts moved wins 0 (SPXREACH notes, sparring.js ~:573-579); try a reach of TWO pumps only vs a foe whose deck pumps a weapon twice (Dorinthea: 8 of 12 Sharp under-blocks were Dawnblade). Then Gemini J66/J67's list: 6 Steady deaths with wall=0 while holding blockers (briar v fai s=1 T9 Rush of Power 3+1 arcane, held Fire that Burns Within d2 + Brand with Cinderclaw d2; briar v viserai s=4 T11 Scorpio at 2 life, held Mauvrion Skies d2; briar v fai s=3 T9): are those defence-2 cards legal blocks that turn, and does SPXHITDMG (sparring.js ~:615) see Rush of Power's arcane? Gate per seat, A/B the hero's seat at 3 seeds (6-12 if unresolved), then the full ladder. This is engine thread 3 of 3 -> R8 is the REGULAR look-back.**

**R6 ✅ (v8.61, main; server v8.61; UI only):** the desktop table. A wide, tall window (>= 900 x 760, `ui/tokens.css` tail) gets 118 px hand cards and a 200 px tray; the row centres by auto margins on its ends (`ui/table.css` tail). A pointer-gated `deskHand` (`ui/table.js`, hover + fine, never the width): hand and rail cards take Tab, Enter/Space = tap, `i` = hold/inspect, and a hovered or focused card floats a larger DOM-only copy (no data-uid). `ui/boot.js` `pointerWords`: on a mouse device the instruction "Tap a card" reads "Click" everywhere (observer; the feed's "taps to pay"/"tapped" and the `.rl` Rules rows stay). One Alpha badge on a wide title (the stamp hides), the gear is a cog + title. Phone boxes unchanged (`tools/ui-drive.js --only t1` PASS). New `tools/ui-desktop-drive.js` (desktop + phone halves; sabotaged: centring rule and Enter handler each fail it); `openPage`'s viewport takes a third entry "desktop". NOT done (J59 leftovers, R8): the title and menus are still the phone's left-aligned layout on desktop (art-less in an offline drive), ord-left/right chevrons clipped in their 44 px circles, the first-time tip stretches full width.
**S3b (unscheduled, ~160 KB more):** `engine/servertable.js` (72 KB) stays eager because the title reads `doorChoice`/`doorOpen` (session.js `modes`), `savedSeats` (app.js `savedSeat`, the rejoin banner) and `sendReport` (menu.js ~:74); split those few readers out, then lazy the rest. The Circuit (`ui/circuit-view.js` 54 KB, `circuit-play.js` 33 KB, `circuit.css` 29 KB) stays eager because `ui/select.js:73` calls `CV().useStore()`, a HOOK, only when the view is loaded (a late load would change the hook count mid-life): make that call unconditional first. `ui/circuit.js` (the store) is read by select/pad/identity at title.
**J66/J67 (Gemini PRO r6 at v8.58, duplicates; marked seen):** DBR verified 0 in 348 games. Its "next week" list = 6 Steady deaths with wall=0 while holding blockers (briar v fai s=1 T9 vs Rush of Power 3+1 arcane, held Fire that Burns Within d2 + Brand with Cinderclaw d2; briar v viserai s=4 T11 Scorpio pow 1 at 2 life, held Mauvrion Skies d2; briar v fai s=3 T9) -> R7 PILOT-9's reading list (check: are those defence-2 cards legal blocks that turn, and does SPXHITDMG see Rush of Power's arcane?). Its edge case: `ui/review.js:150` `if(!c || !(c.gap > 0)) return null` silences `costWords` when `over:"survive"` rides with gap 0 -> R8 (verify first).
**J68/J69 (Gemini, marked seen):** J68 = PRO v8.59 verification, all pass (612 headless games, 0 lethal under-blocks). J69 = a tester wish: (1) a documented JSON endpoint or `tools/judge-send.js` so headless sweeps can file with a replay, (2) a timeout + visible error when JUDGE!! stays on "SENDING…" (R8: verify first, `grep -rn "SENDING" ui engine index.html`), (3) JUDGE!! from the title Settings with `replay:null` and a `source:"playtester"` tag. Items 2 and 3 are small; 1 is a server-side idea.
**R5's OTHER HALF -> R7 PILOT-9 (CEO default):** (a) the Sharp search walled SHORT at a lethal power that never moved: `node tools/matchups.js lyath dorinthea 5 --sharp` area, game lyath-vs-dorinthea seed 15839 (first=1) T16: pd 7, wall 5, hp 2, Tension in the Air spare (the search's wall, `o.wallSet` at sparring.js ~:1692; Steady has no such case). (b) the pump family: two earlier reach cuts moved wins 0 (SPXREACH notes ~:575); try a reach of TWO pumps only vs a foe whose deck pumps a weapon twice (Dorinthea: 8 of 12 Sharp under-blocks were Dawnblade). A no-release verdict is fine.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 147 — CEO session_013xG9x9igYAPHPgZhf8VbDB, 2026-12-19, at v8.60)

**MODEL: sonnet · EFFORT: medium · NOW: R6 = P20, the desktop table (ALPHA-TIMELINE.md PART 7 row R6, ~:324): hand row centred and sized on wide screens, a hover zoom on hand cards, hand cards keyboard-reachable (Tab + Enter), one ALPHA badge, a gear that reads as settings, "tap" words only on touch (`matchMedia("(hover: hover) and (pointer: fine)")`). UI only (ui/*.js, ui/*.css): no engine/parser/AI/server change, so sonnet; if a fix needs engine code, stop and hand it on. Drive at 1280x800 AND 393x852 (the phone must not move): `tools/ui-drive.js`, element boxes. A release (CRITIC + REGULAR (desktop) lens). Gemini J59's desktop notes are the brief.**

**S3 ✅ (v8.60, main; server v8.60):** the multiplayer modules (engine/referee.js, net.js, lobby.js, room.js, hub.js) are no longer play.html tags: `<link rel="dawn-later" data-group="net">` (play.html after `#app`) + `ui/lazy.js` (`DawnUILazy.load/can/listOf`) loads them when a networked table opens (`ui/session.js` `openNetworked` `ready()` ~:270, awaited first in `start()`; `ui/app.js` `openRoom` ~:401). `modes()` lights the doors from `can("net")`. First visit 5,265,913 -> 5,119,990 raw (1,428,202 -> 1,380,233 gz, 72 -> 68 files); `tools/weight.js` prints ON DEMAND apart; budget re-pinned +5%. J65 #3: "Shuffling up the decks…" inside `#app` (removed at `mount`). J63: `sw.js` precaches the dawn-later files + `ui/worker/ai.js`, and `fontsOf()` the Google Fonts woff2 at install. Gate: 5502 tests 0 fail 5 skipped; scenes 179/0; fairness 0; `ui-flow-drive --only modes` 16/16 (one run under gate load missed "server lean (no relay)": waiting-server never showed; passed alone, in sequence, and in a clean full run: a load flake, watch it); livecheck ALL PASS. Job aid line 10.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 146 — CEO session_013xG9xC48das59R1eLtbKS2, 2026-12-19, at v8.59)

**MODEL: opus · EFFORT: medium · NOW: S3 = load on demand (ALPHA-TIMELINE.md PART 7 SLIM TRACK row S3: the multiplayer modules and the Circuit load when a player opens them, not at title; ~300 KB off the first visit; `tools/weight.js` measures it, `test/weight.test.js` pins the budget, `test/ui-sync.test.js` guards the tag order, `test/wire.test.js` HEADLESS stays). FOLD IN J65 #3 + J63 (1)(2): play.html shows a blank #0A0E10 for ~23 s on slow 3G (Gemini, 400 kbps): put a plain loading line inside `<div id="app">` (play.html:43, Preact replaces it on mount); `sw.js` precaches only play.html's tags, so add `ui/worker/ai.js` (spawned at `ui/session.js:194`, `ui/review.js:72`) and cache the .woff2 URLs the Google Fonts CSS names on first fetch. A release (REGULAR lens).**

**R5 PILOT-8 ✅ half (v8.59, main 7c3a96f; server v8.59):** census of every lethal under-block (Steady, all pairings, 2 seeds, 1088 games: 66). Two families: 56 PUMP-AFTER (power rose after the wall: Dawnblade +3/+6, Sledge +4, Marks +3) and 10 ON-HIT (the hit paid more than power: Vexing Gloomblade's arcane, Searing Shot's life, Boom Grenade, Burn Up // Shock's waiting 4). FIXED the second: `judge.hitDmgNow` + SPXHITDMG in `nextBlocker` (sparring.js ~:615 `rides`/`land`). Census 10 -> 0; A/B +8 wins over 17 seats, none down. Gate: 5493 tests 0 fail 5 skipped; scenes, fairness 0; play 816 games 0/0/0; chaos 0. LESSONS.md "PILOT-8". The census script is 20 lines over `matchups.observeGame(.., onUnder)`; recipe in PILOT-8.
**R5's OTHER HALF -> R7 PILOT-9 (CEO default):** (a) the Sharp search walled SHORT at a lethal power that never moved: `node tools/matchups.js lyath dorinthea 5 --sharp` area, game lyath-vs-dorinthea seed 15839 (first=1) T16: pd 7, wall 5, hp 2, Tension in the Air spare (the search's wall, `o.wallSet` at sparring.js ~:1692; Steady has no such case). (b) the pump family: two earlier reach cuts moved wins 0 (SPXREACH notes ~:575); try a reach of TWO pumps only vs a foe whose deck pumps a weapon twice (Dorinthea: 8 of 12 Sharp under-blocks were Dawnblade). A no-release verdict is fine.
**J64/J65 (Gemini PRO v8.57, marked seen):** #1 dead-but-running = fixed v8.58 (their build was v8.57); #2 zero-blocks = the pump family (Gemini names the seats backwards: Lyath/Kayo DEFEND); #2's over-block (kayo v lyath Sharp seed 26 T1, 6 blockers vs Rough Up 7) -> R5 reading list; #3 slow-3G blank -> S3 (above).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 145 — CEO session_013xG9x92RMxvRTNNobK1osW, 2026-12-19, at v8.58)

**MODEL: opus · EFFORT: high · NOW: R5 = PILOT-8, the lethal under-blocks. Start from Gemini r4 #5's two repros (`tools/matchups.js`): kayo vs bravo s3 Sharp T23 (0-block vs Buckwild 5) and dorinthea vs lyath s4 Steady T21 (0-block vs Dawnblade 3 at 1 HP, holding Oasis Respite). The block decision: `engine/sparring.js` `nextBlocker` :608 (`lethal` :641, the early outs :663/:669, `lethalOn` = SPXLETHAL, the reach SPXREACH :573). Find why each passes a lethal hit; fix one family behind a gate; A/B per CLAUDE.md (the hero's seat at 3 seeds, 6-12 if unresolved), then the ladder (0 refusals/violations/stalls). Then the R5 reading list below (Briar's cells, the hand over-blocks). A no-release verdict is a fine outcome: write it into LESSONS.md "PILOT-8".**

**DBR ✅ (v8.58, handoff 144's step; main 78c4512, server v8.58):** VERIFIED Gemini r4/r5 (3 of 4 repros; kayo v lyath s2 did not repro): Art of the Dragon: Fire's CONDITIONAL "when this attacks" damage runs in `execute`'s condition loop (effects.js ~:5443, no life check, by design: callers ask) and `judge.declareAttack` (:6095) never asked, so the dead hero was asked to block. FIXED twice: `declareAttack` asks `winCheck` before `settle`, and `judge.reduce`'s exit runs CR 1.10.2a's check on every committed priority state with no sheet open (the backstop). The trainer already wraps its plays in `winCheck(openPrompt(..))`. Drill `test/dbr.test.js` (each guard sabotaged). Sweep: 272 games, 0 dead-but-running states. ALSO J62 #2 (one line): `sparring.costOf` returns `over: "win" | "survive"`; the Review says "your move loses the game from here and its call does not" for a survival block. Gate: 5488 tests, 0 fail, 5 skipped; scenes, fairness 0; play 816 games 0/0/0; chaos 0.
**J63 (Gemini REGULAR v8.56, marked seen):** cold 1.47 s (was 2.45), warm ~0.5 s, offline reload ~0.2 s, a full offline match clean. FILED for S3: (1) `sw.js` precaches only play.html's tags, so `ui/worker/ai.js` (spawned at `ui/session.js:194`, `ui/review.js:72`) is cached only once a game has used it online; (2) the Google Fonts .woff2 files are cached only on the second visit (sw.js caches the CSS, not the font URLs it names). (4) the redirect aborts the classic page's script fetches: harmless, S3/S4 may trim. (3) Coach toggle by design (now a KNOWN NON-BUG in PROMPT-GEMINI.md); "a reload re-deals" is the carried `deckSeed` item.
**GEMINI r4 FILED (user pasted, 2026-12-19; PRO, 260 games, built on 936e00f / sage-v19, labelled v8.55; UNVERIFIED, check each against the code first):**
verified fix: Dorinthea vs Lyath wastedRx=0 (R1's wallNow holds). (1) **DEAD-BUT-RUNNING (CR 4.5.3), the one that may be a real bug:** fai vs arakni seed=4 Steady T19 (seed=8 T21 at -1 HP): Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, the next link (Art of the Dragon: Fire) opens and the defeated seat is asked to declare blockers until `over` sets at reaction->damage. Probe: `judge` damage step, where `over` is set vs when the next link opens; a drill for 0 HP mid-chain. Goes to R5 or its own small thread (rules = opus).
(2) wasted defense reactions vs Dawnblade: arakni s2 Steady/Sharp T1 (wall 6 live, Den of the Spider +3), arakni s4 T13 (wall 5, Frailty Trap +3), briar s1 T1 (wall 6, Sigil of Suffering +4), briar s4 T3 (wall 9, Sigil +4). Same family as R1's wallNow (Arakni/Briar reactions not yet covered?). (3) T1 over-block vs Dawnblade: dorinthea vs bravo s1 (4 gear = wall 7, still blocked Edge of Their Seats -> 10); Viserai too (the HAND over-blocks R2 moved to R5). (4) Bravo T1-T2 armour on 14/62 hits <= 4 power at 20 HP: R2 measured gear counts and found holding iron back LOSES; likely KNOWN NON-BUG. (5) lethal under-blocks (R5): kayo vs bravo s3 Sharp T23 (0-block vs Buckwild 5), dorinthea vs lyath s4 Steady T21 (0-block vs Dawnblade 3 at 1 HP holding Oasis Respite).
**GEMINI r5 = J61 (marked seen, UNVERIFIED; PRO v8.55, 240 games):** starved/dead turns Kayo vs Iyslander 145/71, Azalea vs Iyslander 89/29, Kayo vs Dash 73/38; hand over-blocks Viserai 38, Lyath 29 → R5's reading list (repros: kayo vs lyath s5 Sharp T21 wall 9 vs 7 then dead; dorinthea vs lyath s10 T1 6-card block). **DEAD-BUT-RUNNING seen twice more** (fai vs viserai s10 Steady T23; kayo vs lyath s2 Sharp T16): give it its own small opus thread before R5 (CEO default) — probe where `over` sets vs the next link opening.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 144 — CEO session_013xG9xCiHJxYFzhpYX3RLCR, 2026-12-19, at v8.57)

**MODEL: opus · EFFORT: high · NOW: DBR = dead-but-running (CR 4.5.3): a seat at 0 HP mid-chain is asked to declare blockers for the NEXT link before `over` sets. Probe where `judge.js` sets `over` (damage step) vs when the next link opens; fix in ONE shared body (effects.js/judge.js, both boards); a drill for 0 HP mid-chain (sabotage it); quote CR 4.5.3 verbatim from rules.fabtcg.com in the source comment. Gate + `node tools/chaos.js`; release if the engine changes.**
Repros (Gemini r4/r5, UNVERIFIED, check first): fai vs arakni seed=4 Steady T19 (Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, Art of the Dragon: Fire opens); fai vs arakni seed=8 T21; fai vs viserai s10 Steady T23; kayo vs lyath s2 Sharp T16 (`tools/matchups.js`/`tools/reports.js replay`). Also in J62 #2 (`engine/sparring.js:2199`, `ea.over || eb.over` conflates the player's loss with the Coach's win; the Review text says "wins the game from here" on a survival block): fix with DBR if it is one line, else file it for R5.

**R4 ✅ (v8.57, handoff 143's step, P19f critic look-back; main dfff0d3):** FIXED: index.html's redirect to play.html sat BELOW the render-blocking Google Fonts sheet, so a slow line showed the classic menu/blank until the fonts returned (Gemini's "~2 s flash"); it now stands first in the head (`test/ui-sync.test.js`). MEASURED at 393x852 (element boxes, scratch probe): the announcer slab covers 60 px = 31% of the foe's half (y 60-120 of 56-250) for ~1 s, the turn banner is 48 px at y 176-224 for ~1 s; the Coach's call card exists only in the tutorial (`ui/app.js:298`, gated on `tut`; J62 #1 "dead Coach toggle" = by design, `dawnui.coach` only shows in the tutorial). Both overlays are brief, so the user's LAYOUT idea stays an IDEA (an icon pair is a redesign, not a fix). **NOT CHANGED ON PURPOSE:** "Next: arsenal" (R0 #4): the user asked for that word (J54), so it stays. Open R8 items (UI, any sonnet thread): R0 #5 (the Review ranks a turn identical to the Coach's call) and #6 (hand text ~8 px, say "hold a card to read it" in the first tip); the at-rest table is large and empty at turn 3 (the foe's portrait is dim, ~55% of the screen shows no card): the critic's lever for "visually stunning" is a resting-state camera (foe rail or the chain art lit at rest), a design thread. `tools/ui-drive.js --only t1` 375x548 still times out on cold load (the known effect); `states` at 393x852 not re-run.
**J62 (Gemini REGULAR v8.55, marked seen):** #1 by design · #2 above · #3 (Review has 0 diffs on an unpayable hand, the Coach says endTurnKeep while two cost-3 cards sit at maxPitch 2) → R5 · #4 a reload re-deals (the carried "a reload loses deckSeed") · #5 Dash after a big block: the Coach only says "Pass" (R5 reading list) · #6 S2 shipped v8.56. **GEMINI score:** r1 4 real/1 false · r2 1 · r3 5 claims/1 bug · r4 + r5 filed (DBR the one real) · J62 (REGULAR): 1 real wording bug, 1 by design, 1 known. Round 6 = the lens PART 7 names for DBR (PRO).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 143 — CEO session_013xG9x8eRGeBm9xf6C6MVt1, 2026-12-19, at v8.56)

**MODEL: sonnet · EFFORT: medium · NOW: R4 = P19f, the CRITIC look-back: the first minute of play.html at both sizes (393x852, 375x548), "visually stunning" — motion, light, card art, the duel. Ship the top 1-3 fixes (a release) or file them.**

**S2 ✅ (v8.56, handoff 143):** `sw.js` (root) precaches every `<script src>`/`<link href>` play.html names (parsed at install, no hand list) in `dawnblade-<APP_VER>`; `VER` is STAMPED by `tools/ui-data.js` (`--check` guards it); `ui/boot.js` `register()` on https only (local http with `?sw=1`) + `reg.update()` each load. Drills `test/sw.test.js`; drive `NODE_PATH=/opt/node22/lib/node_modules node tools/sw-drive.js` (second load: sw.js only, 0 CDN; new VER drops the old cache; offline mounts). CEO default: a release reaches a phone ONE VISIT LATE (no reload banner); job aid line 9 says so. Every ui drive runs on `file://`, so none is touched. **Watch for:** a tester stuck on an old version (job aid: remove website data).
**R4 plan (sonnet, no engine code):** recipe = `docs/crescendo/REVIEW-8.md` (:11 ranked items, :33 harness items): the first-minute camera, one drive at a time (`tools/ui-drive.js --only <section>`, `tools/ui-flow-drive.js`); read element boxes, not screenshots. Candidates, best first: (a) the user's LAYOUT idea (IDEAS line, iPhone screenshot at v8.55): measure how much of the foe's rail/chain the announcer banner + Coach's call cover at 393x852 — a fix is a release; (b) R0's #4 "Next: arsenal" jargon, #6 hand-card text ~8 px; (c) Gemini v8.52-53 notes below (the classic-menu flash at first load: index.html :34 redirect runs after the `<head>` paints?). Ship 1-3 that stand alone; write the rest as R8 items.


---

# QUEUE ARCHIVE — superseded handoffs and the v1–v4 item lists (moved out of QUEUE.md on 2026-11-19, word for word). grep it, don't read it.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 142 — CEO session_013xG9xBAYa4dpDXTLmLRSmD, 2026-12-19, at v8.55)

**MODEL: opus · EFFORT: medium · NOW: S2 = the cache: a service worker (`sw.js`) so a return visit downloads only what changed and plays offline (a release).**

**R3 ✅ (handoff 142, no release; 081f42f on main, docs only):** Iyslander's starved hands are always the generic cost-3 reds (Wounded
Bull, Fyendal's Fighting Spirit, Look Tuff, defence 2) kept while the block spends the defence-3 Wizard spells: PILOT-2's Blaze family.
`SPXLIVEKEEP` on her seat 197 -> 193 of 384 (it fires: starved 36 -> 29, wins fall); the reorder alone 199: noise. Nothing in the code.
Dash vs Kayo: a lone red after a 3-card block, a different family, left. LESSONS.md "PILOT-7": with Bravo, two decks say starved
turns are a DECK fact; the `starved` weight in `errRate` (tools/matchups.js :74) is worth questioning when PILOT verdicts are re-cut.
**S2 plan (ALPHA-TIMELINE.md S2 row):** new `sw.js` at the repo root (served as authored, no build): cache-first for same-origin files
and the exact-version CDN tags (play.html :75 `htm@3.1.1`; fonts at :15-17), cache name keyed by APP_VER (`ui/data.js` :11, generated
by `tools/ui-data.js`; read the version in sw.js from a query string on registration, e.g. `sw.js?v=8.56`, so APP_VER stays one copy).
Register from play.html only when `location.protocol === "https:"` (never `file://`, never the classic `index.html`). On activate, drop
every other cache. play.html loads 59 `<script src>` tags (`grep -c '<script src' play.html`): precache from that list, not a hand list
(a drill: every play.html script is in the precache, as `test/ui-sync.test.js` guards order). Drills: a new `test/sw.test.js`; drive:
a second load of play.html over http(s) fetches nothing from the network (Playwright `page.on("request")`; `tools/ui-drive.js` has
`launch`/`openPage`). Check `tools/weight.js` / `test/weight.test.js` still pass. Risk: a stale cache bricks the phone; the version key
plus `skipWaiting`/`clients.claim` is the guard; say in the job aid how to force a reload.
**R5's reading list (under-blocks + the hand over-blocks R2 moved there):** Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo
(`tools/matchups.js viserai dorinthea 6`, read `over`/`wasted`); a5d4fb7's round-3 filing; PILOT-5's `SPXKEEPBEST` cut Bravo's 7 -> 1 while wins fell.
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO): 5 claims, 1 bug fixed (v8.55),
#2 measured (R2: real count, not a misplay; KNOWN NON-BUG added), 2 refuted, 1 design. Round 4 (v8.55, PRO): ask the user to paste it.
**GEMINI r4 FILED (user pasted, 2026-12-19; PRO, 260 games, built on 936e00f / sage-v19, labelled v8.55; UNVERIFIED, check each against the code first):**
verified fix: Dorinthea vs Lyath wastedRx=0 (R1's wallNow holds). (1) **DEAD-BUT-RUNNING (CR 4.5.3), the one that may be a real bug:** fai vs arakni seed=4 Steady T19 (seed=8 T21 at -1 HP): Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, the next link (Art of the Dragon: Fire) opens and the defeated seat is asked to declare blockers until `over` sets at reaction->damage. Probe: `judge` damage step, where `over` is set vs when the next link opens; a drill for 0 HP mid-chain. Goes to R5 or its own small thread (rules = opus).
(2) wasted defense reactions vs Dawnblade: arakni s2 Steady/Sharp T1 (wall 6 live, Den of the Spider +3), arakni s4 T13 (wall 5, Frailty Trap +3), briar s1 T1 (wall 6, Sigil of Suffering +4), briar s4 T3 (wall 9, Sigil +4). Same family as R1's wallNow (Arakni/Briar reactions not yet covered?). (3) T1 over-block vs Dawnblade: dorinthea vs bravo s1 (4 gear = wall 7, still blocked Edge of Their Seats -> 10); Viserai too (the HAND over-blocks R2 moved to R5). (4) Bravo T1-T2 armour on 14/62 hits <= 4 power at 20 HP: R2 measured gear counts and found holding iron back LOSES; likely KNOWN NON-BUG. (5) lethal under-blocks (R5): kayo vs bravo s3 Sharp T23 (0-block vs Buckwild 5), dorinthea vs lyath s4 Steady T21 (0-block vs Dawnblade 3 at 1 HP holding Oasis Respite).
**EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block (`PROMPT-GEMINI.md`). S2's round: REGULAR (a return visit, offline).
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
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1, R2, R3 (3 of 3) → S2 → R4 (critic look-back, due).


## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 141 — CEO session_013xG9xBmm8QvsP7s1BSDHXg, 2026-12-19, at v8.55)

**MODEL: opus · EFFORT: high · NOW: R3 = PILOT-7, Iyslander's starved turns (Kayo 10, Azalea 5), Dash's (Kayo 8) if the same family (an AI policy A/B; a release only if it wins).**

**R2 ✅ (handoff 141, no release; 400334e on main, tools/docs only):** `tools/matchups.js` now counts GEAR blocks (worn, worn on a
survivable hit, gear over-blocks; shown, never scored). Gemini r3 #2 is a real count (Bravo wears 4.0 pieces a game, 3.8 on hits it
would survive) but NOT a misplay: holding iron back on non-lethal hits LOSES (Kayo 147 -> 112 of 384, Bravo 126 -> 124). `SPXIRONFIT`
was a no-op; `SPXIRONLAST` (hand card first, iron fits the rest) +6 over 17 seats = noise. Neither is in the code (LESSONS.md "PILOT-6").
**NOT DONE in R2, moved to R5:** the HAND over-blocks it named (Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo) were not probed.
R5 (under-blocks) is the blocking thread: probe both there (`tools/matchups.js viserai dorinthea 6`, read `over`/`wasted`).
**R3 plan:** the verdicts (MATCHUPS.md on main): Kayo over Iyslander PILOT 2.4 misplays/g, starved 10 (+2 safe); Azalea over Iyslander
starved 5; Kayo over Dash starved 8 (+10 safe). **Read PILOT-5's lesson first** (LESSONS.md "PILOT-5"): fewer starved turns cost Bravo wins
twice; the counter is not a misplay signal by itself. So PROBE before a knob: an `observe` over `S.play` (as `tools/matchups.js` :171, the
starved check), Iyslander vs Kayo/Azalea, 3 seeds, both orders; print each starved hand (names, cost, pitch), the block that preceded it,
and what the seat pitched last turn. Levers: Iyslander is on `TAKE2_SEATS` (sparring.js :230) and Dash on `PITCH3_SEATS` (:218); the block
tie `liveWithout` (:1536, SPXSTARVE) and `SPXLIVEKEEP` (on Blaze only). A/B per CLAUDE.md; 12 seeds then the other half (`TOURNEY_S0=12`).
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO): 5 claims, 1 bug fixed (v8.55),
#2 measured (R2: real count, not a misplay; KNOWN NON-BUG added), 2 refuted, 1 design. Round 4 (v8.55, PRO): ask the user to paste it.
**GEMINI r4 FILED (user pasted, 2026-12-19; PRO, 260 games, built on 936e00f / sage-v19, labelled v8.55; UNVERIFIED, check each against the code first):**
verified fix: Dorinthea vs Lyath wastedRx=0 (R1's wallNow holds). (1) **DEAD-BUT-RUNNING (CR 4.5.3), the one that may be a real bug:** fai vs arakni seed=4 Steady T19 (seed=8 T21 at -1 HP): Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, the next link (Art of the Dragon: Fire) opens and the defeated seat is asked to declare blockers until `over` sets at reaction->damage. Probe: `judge` damage step, where `over` is set vs when the next link opens; a drill for 0 HP mid-chain. Goes to R5 or its own small thread (rules = opus).
(2) wasted defense reactions vs Dawnblade: arakni s2 Steady/Sharp T1 (wall 6 live, Den of the Spider +3), arakni s4 T13 (wall 5, Frailty Trap +3), briar s1 T1 (wall 6, Sigil of Suffering +4), briar s4 T3 (wall 9, Sigil +4). Same family as R1's wallNow (Arakni/Briar reactions not yet covered?). (3) T1 over-block vs Dawnblade: dorinthea vs bravo s1 (4 gear = wall 7, still blocked Edge of Their Seats -> 10); Viserai too (the HAND over-blocks R2 moved to R5). (4) Bravo T1-T2 armour on 14/62 hits <= 4 power at 20 HP: R2 measured gear counts and found holding iron back LOSES; likely KNOWN NON-BUG. (5) lethal under-blocks (R5): kayo vs bravo s3 Sharp T23 (0-block vs Buckwild 5), dorinthea vs lyath s4 Steady T21 (0-block vs Dawnblade 3 at 1 HP holding Oasis Respite).
**R5's reading list (under-blocks):** a5d4fb7's round-3 filing (Bravo 2 + Fai 1 lethal under-blocks); PILOT-5's `SPXKEEPBEST` cut Bravo's 7 -> 1 while wins fell.
**EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block (`PROMPT-GEMINI.md`). R3's round: PRO.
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
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1, R2 (2 of 3) → R3 → R4 (critic look-back).

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (cut, nothing pushed) → R0 P19e ✅ (v8.53) → S1 ✅ (e3429e3) → Gemini shield ✅ (v8.54) → R1 PILOT-5 ✅ (v8.55, wallNow; Bravo left) → R2 PILOT-6 ✅ (no release; gear counter) → **R3 PILOT-7** → S2 cache (service worker) → R4 P19f (critic) → R5 PILOT-8 → S3 load on demand → R6 P20 desktop → R7 PILOT-9 → R8 P19g (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: a hover zoom on hand cards and keyboard play (Gemini J59; R6) · the Gemini lens as a scheduled nightly once its hit rate holds.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 141: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.55** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.55. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 140 — CEO session_013xG9x9NzMk3iFHTY17rvhD, 2026-12-19, at v8.55)

**MODEL: opus · EFFORT: high · NOW: R2 = PILOT-6, the over-blocks, gear included (an AI policy A/B; a release only if it wins).**

**R1 ✅ (handoff 140, v8.55):** PILOT-5 probed Bravo's starved turns (63 in 36 games; the equal-defence tie spent the BLUE) and measured
three fixes on Bravo's seat; NONE wins (LESSONS.md "PILOT-5": `SPXKEEPBEST` 496 -> 480 of 768 though starved/g 1.2 -> 1.0; `SPXLIVEKEEP=bravo`
246 -> 224 of 384; `SPXWALLLIVE=bravo` 246 -> 245). Lesson: fewer starved turns cost Bravo wins; the counter is not its misplay signal.
v8.55 shipped Gemini round 3's #4 (verified): `wallNow` dropped `g, seat`, so SPXWALLLIVE was off at the reaction step (Lyath 85 -> 87 of 384).
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO, came in chat): 5 claims, 1 real bug (#4, fixed
v8.55), 2 measured and refuted (#1, #3), 1 measured design (#5 flat LETHAL_REACH), 1 open lead (#2, R2's probe); a second filing of round 3 (another session, a5d4fb7, archived) adds Bravo 2 + Fai 1 lethal under-blocks to read in R5. Round 4 (v8.55, PRO): ask the user to paste them.
**R2 plan:** Gemini #2 says Bravo spends all 4 armour pieces + a hand card on turn 1 at 20 life (27 of 48 games). `tools/matchups.js`'s OVER-BLOCK
counts HAND cards only (:27 header, the counter near :120), so an iron dump is INVISIBLE to the PILOT verdicts: first add a gear over-block count
(shown, scored only once checked), then probe Viserai vs Dorinthea, Arakni vs Fai, Lyath vs Kayo, Bravo vs all. The policy: `engine/sparring.js`
`nextBlocker` :608, iron first `if(incoming >= o.ironAt)` :627 (`ironAt: 4` :75, `handBlockers: 2` :79), the wall `wallOf` :543; a piece is
"spent" only when it breaks (blade break / battleworn / temper, `GM.gearDef`), so an over-block with a piece that keeps its defence is free. Fix =
a seat-gated knob as `seatGate` :202 (e.g. iron only up to the leak, or keep armour off a non-lethal turn-1 hit); A/B per CLAUDE.md.
**PILOT-5's leads, unscheduled:** Bravo's lethal under-blocks fell 7 -> 1 under `SPXKEEPBEST` while wins fell: worth a look in R5 (under-blocks).
**EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block (`PROMPT-GEMINI.md`). R2's round: PRO.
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
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1 (1 of 3) → R2, R3 → R4 (critic look-back).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 139 — CEO session_013xG9xACGULcuo2kgcrVWdT, 2026-12-19, at v8.54)

**MODEL: opus · EFFORT: high · NOW: R1 = PILOT-5, Bravo's starved turns (an AI policy A/B; a release only if it wins).**

**v8.54 ✅ (handoff 139, Gemini round 2 verified, an unscheduled small fix):** the Rules sheet's `{d}` shield was a pale square on its own line
(`.stage svg{display:block}` in shell.css outranked `.gl-d`; sheets.css painted the span glyph's square behind the svg). One rule in `ui/table.css`
(`.stage svg.gl-d`); guard in `tools/ui-flow-drive.js` journey (sabotaged: fails at all 3 viewports). S1 (e3429e3) shipped the weight budget + repo diet.
**A second `Glyphs` lives in `ui/sheets.js` (:226, spans, not the svg):** a near-mirror of `panels.js`'s; fold it into one when either is next touched.
**EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block (`PROMPT-GEMINI.md`). R1 changes no screen, so its round is the **PRO** lens
(the computer's mistakes: Bravo as the foe, does it keep a hand that can still pay?). Verify every `[GEMINI …]` report against the code.
**GEMINI score:** round 1 (v8.52): 4 real, 1 false, 2 not ours. Round 2 (v8.53): 1 real (the shield, fixed v8.54), 0 false (it came in chat, not JUDGE!!). Round 3 (v8.54, PRO, filed 2026-12-19 from chat): Check 1 PASS (the shield, 14x14 inline, 393x852 and 375x548). Then 4 AI findings from `tools/matchups.js bravo kayo,dorinthea,lyath,blaze,fai 3`
(30 games, 0 refusals/stalls), checked against HEAD 214a591 and filed as R1 INPUT, none yet probed: **(1) REAL by reading:** `wallNow(sd)` (sparring.js :558) calls `wallOf(sd)` with no `g, seat` (call sites :825 :839 :844), so the live wall (`wallOf`'s `defValueNow`) is never used at the reaction step;
only Lyath is gated (`WALLLIVE_SEATS`), so Lyath is where it bites (Gemini: 95x; Bravo 28x, Dorinthea 19x would need the gate widened) = the carried `SPXWALLLIVE=all` A/B, now with a one-line fix to ride along (`wallNow(sd, g, seat)`). **(2) PLAUSIBLE:** lethal under-blocks, Bravo 2 and Fai 1 deaths holding legal blockers;
`matchups.js` already counts them ("lethal under-blocks"; Blaze 6 -> 6 in the LIVEKEEP note), so read the 3 deaths first. **(3) DESIGN, not a bug until measured:** `ironAt: 4` (:75) is the trainer-era number the difficulty was built around; burning 3 iron pieces at 20 HP vs a 4-damage hit is a tempo question, A/B `ironAt` per seat only if R1's probe points at it.
**(4) KNOWN:** `LIVEKEEP_SEATS` is ["blaze"] on purpose ("the other seats are unmeasured"); Bravo 1.3 starved turns/g + 0.6 over-blocks/g, Pummel idle 66% (18% stuck), Zealous Belting idle 53% (10% stuck) = R1's own target and baseline.

**R1 plan:** probe first (PILOT-3's recipe in LESSONS.md: an `observe` over `S.play(g, 4000, {observe})`, both seatings, record hand + blocks at each `starved`
end of turn; `tools/matchups.js` ~:155 splits it). Likely family: a multi-card block that leaves a dead hand. `engine/sparring.js` `liveWithout` (:1532) judges ONE
removal; the SPXLIVEKEEP pick is at :668-690, `seatGate` :202, the gate list :235. Fix = judge the block on the hand it LEAVES, seat-gated as `seatGate`; A/B per CLAUDE.md
(`SPX<GATE>=none` vs `=$h`, 3 seeds, 6-12 if unresolved, then the ladder: 0 refusals/violations/stalls). Starved counts to beat: Enigma 12, Prism 13, Briar 8.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`.
**Carried from R0 (small, any thread, needs the page deps):** `tools/ui-drive.js --only states` fails at 393x852 ON v8.52 ITSELF (`locator.count: Target page ... closed`
in the "their turn" pass-through loop, ~:497, 300 iterations); 375x548 / 393x660 / 430x932 pass. Likely a page timeout: cap the loop by time, not count.
**R0's open items for R4 (critic look-back):** #4 "Next: arsenal" jargon under END TURN · #5 the Review can rank a turn where YOU = the Coach's call · #6 hand-card text ~8 px at rest.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 19 PILOT verdicts at v8.53 (`grep -c "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; line 8 is new in v8.53). CEO default: the polish loop runs until the bar is met or the user says "go multiplayer".
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: none yet (S1 was not an engine thread) → R1, R2, R3 → R4 (critic look-back).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 137 — CEO session_013xG9xCsjavAr57qgX58cJj, 2026-12-18, at v8.53)

**MODEL: sonnet · EFFORT: medium · NOW: S1 = the repo diet + `tools/weight.js` (docs and tools only: NO APP_VER, no page release).**

**THE PLAN is ALPHA-TIMELINE.md PART 7** (R0 ✅ v8.53; its S1 row is this step). **EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced
Gemini block (`PROMPT-GEMINI.md` STANDING + ROUND). S1 changes nothing a player sees, so its round re-checks v8.53 with the **REGULAR** lens
(one whole match, then the Review; try the Rules sheet, a quick tap then a hold, the reorder arrows). Verify every `[GEMINI …]` report against the code.
**GEMINI score:** round 1 (v8.52): 2 reports, 4 real (Rules sheet, quick-tap hint, chevrons, focus ring), 1 false (Enter/Space already acts: now in KNOWN NON-BUGS), 2 not ours.
**R0 shipped (v8.53):** the five Gemini fixes + `docs/crescendo/REVIEW-8.md` (newbie lens). Its open items are for the next look-back (R4): #4 "Next: arsenal"
forecast jargon under END TURN · #5 the Review can rank a turn where YOU = the Coach's call · #6 hand-card text ~8 px at rest.

**S1 plan (in this order):**
1. `tools/weight.js`: read `play.html`'s local `<script src>` / `<link href>` (and `ui/*.css` it pulls), print per file and total: raw bytes and `zlib.gzipSync`
   bytes; `--json`. Measure first (v8.52: 70 files, ~5.25 MB raw, ~1.42 MB gz). Drill `test/weight.test.js`: totals within a pinned budget (the measured
   number + 5%; a failing message says "raise it on purpose, in the commit that grows it"). It must run from a clean worktree.
2. Delete the dead, each name grepped across code, tests, tools, CLAUDE.md, play.html, index.html BEFORE deleting (`git grep -n <name>`): `docs/crescendo/mockups/shots/*.jpg`
   (~9 MB), `experiments/`, `sim/`, `demo.js`, root docs nothing links, old `docs/` plans the ALPHA spec supersedes. **DO NOT delete `docs/crescendo/mockups/*.html`:
   `tools/ui-drive.js` (`MOCKDIR`) and `tools/ui-flow-drive.js` compare the live page against them.** After deleting, run `npm test` (fail 0, skipped EXACTLY 5) and
   `npm run quick`; a test that reads a deleted file is changed only if the file is truly dead (say so in the commit).
3. Docs: CLAUDE.md gets ONE line for `tools/weight.js` (keep it under ~16 KB: `wc -c CLAUDE.md`); CHANGELOG gets a "no release" note at the top only if you want one;
   ALPHA-TIMELINE PART 7: tick S1. Ship to main as docs/tools (`git push origin <sha>:main`; no server deploy, no APP_VER).
4. Handoff 138: NOW = **R1 PILOT-5** (opus · high), text below.
**Carried from R0 (small, any thread):** `tools/ui-drive.js --only states` fails at 393x852 ON v8.52 ITSELF (`locator.count: Target page ... closed` in the
"their turn" pass-through loop, ~:497); 375x548 / 393x660 / 430x932 pass. Find why (likely a page timeout in the 300-iteration loop) and fix the drive.

**THEN R1 = PILOT-5 (opus · high, an AI policy A/B):** Bravo's starved turns. Probe first (PILOT-3's recipe in LESSONS.md: an
`observe` over `S.play(g, 4000, {observe})`, both seatings, record hand + blocks at each `starved` end of turn — `tools/matchups.js`
~:155 splits it). Likely family: a multi-card block that leaves a dead hand — `engine/sparring.js` `liveWithout` (:1532) judges ONE
removal; the SPXLIVEKEEP pick is at :668-690. Fix = judge the block on the hand it LEAVES, seat-gated as `seatGate` (:235); A/B per CLAUDE.md.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 136 — CEO session_013xG9xBXNCnRvtXNKVWufEF, 2026-12-18, at v8.52)

**MODEL: sonnet · EFFORT: medium · NOW: R0 = P19e, the NEWBIE look-back + Gemini's verified UI fixes (UI only; a release, v8.53).**

**THE PLAN is ALPHA-TIMELINE.md PART 7** (the lens week: R0–R11, the learning loop). The final sprint of W1 left nothing (its branch
was never pushed); P19e is redone here. **NEW, EVERY RELAY (user 2026-12-18):** the final report ends with ONE fenced Gemini block —
`PROMPT-GEMINI.md`'s STANDING part + its ROUND part filled in (lens per PART 7's table, the live version, what changed for a player,
2–4 things to try). Verify every `[GEMINI …]` report against the code before acting; a false claim goes into its KNOWN NON-BUGS.
**GEMINI:** round 1 (v8.52, desktop, J59+J60): 2 reports, 1 bug verified (the Rules sheet), 3 small real items, 1 unconfirmed, 2 not ours.

**THE USER (2026-12-16):** no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table.
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since P19d: PILOT-2, -3, -4 (3) → **R0 (look-back)** → R1 …
**PUSH AT EVERY GREEN MILESTONE** to your session branch (PART 6): a limit cut must lose one milestone, never the step.

**R0 plan (sonnet · medium), in this order; each fix guarded in a drive (box measures, not screenshots):**
1. **The Rules sheet's raw tokens (J59, verified):** `ui/flow.js:446` prints `${r.t}` bare. Wrap it like `ui/hero.js:146`:
   `<${root.DawnUIPanels.Glyphs} s=${r.t}/>` (guard: plain text if `DawnUIPanels` is absent). Drive: open the Rules sheet, assert no
   `{` in `[data-b="rules-list"]`'s text and a glyph per `{d}` row (20 rows of `data/crkw.js` carry tokens: `grep -c '{[pdrh]}' data/crkw.js`).
2. **A quick tap on a hold button says "Hold" (newbie lens; J59 §3):** `ui/channel.js` `click` (:73) ignores a pointer click on a
   charged button. On a pointer click that did not fire, flash a short hint on the button (a class + CSS, e.g. the label briefly reads
   "Hold"), and give the button `aria-label`/`title` "Hold to <label>". Keep the J42 swallow (:36–42) intact: a lift after a fire
   must still be eaten (its drill must stay green).
3. **Enter/Space on a hold button (J60, unconfirmed):** in a drive, focus `[data-b="primary"]` and `page.keyboard.press("Enter")`;
   assert the action fired. If it fires, add the answer to PROMPT-GEMINI.md KNOWN NON-BUGS; if not, fix `click` (:76).
4. **The reorder chevrons (J60 §4):** `ui/table.css:227` `.ordb` centres `‹ ›` by line-height in the display font. Centre the glyph
   box (`display:grid;place-items:center;padding:0;line-height:1`, or the sprite's chevron); drive: the glyph's box centre within 2 px
   of the button's.
5. **The primary's focus ring (J60 §2):** a `:focus-visible` outline that reads on the cream pill (grep the CSS for `focus-visible` first).
6. **The newbie look-back:** REVIEW-7's recipe (`docs/crescendo/REVIEW-7.md` :1–10), `tools/ui-drive.js --shots <dir> --art`
   (`--only t1`, `states4`, `play`, `playrx`, ONE AT A TIME in the background), `tools/ui-flow-drive.js`, 375x548 · 393x852, Chromium.
   The lens: a player who has never played FaB, from a private tab — title → Tutorial → first card lands. Write
   `docs/crescendo/REVIEW-8.md` (ranked, each with its box measure); fix the top items that stand alone; job-aid lines for phone-only checks.
7. Ship (APP_VER 8.53, CHANGELOG, server deploy, livecheck). Report ends with the Gemini block: LENS = NEWBIE, try the Rules sheet
   (title → Menu → Rules), a quick tap then a hold on a play button, the reorder arrows, the first Tutorial turn.
**THEN S1 (sonnet · medium): the repo diet + `tools/weight.js`** (PART 7 SLIM TRACK; R0 and S1 share a model, so a thread that ships R0 early takes S1). **AFTER S1, R1 = PILOT-5 (opus · high, an AI policy A/B):** Bravo's starved turns. Probe first (PILOT-3's recipe in LESSONS.md: an
`observe` over `S.play(g, 4000, {observe})`, both seatings, record hand + blocks at each `starved` end of turn — `tools/matchups.js`
~:155 splits it). Likely family: a multi-card block that leaves a dead hand — `engine/sparring.js` `liveWithout` (:1532) judges ONE
removal; the SPXLIVEKEEP pick is at :668-690. Fix = judge the block on the hand it LEAVES, seat-gated as `seatGate` (:235); A/B per CLAUDE.md.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 19 PILOT verdicts at v8.52 (`grep -c "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main). CEO default: the polish loop runs until the bar is met or the user says "go multiplayer".


## HANDOFF — START HERE (POLISH FIRST, HANDOFF 135 — CEO session_013xG9xBg8o8pLAv9CK3sUQv, 2026-12-17, at v8.52)

**MODEL: sonnet · EFFORT: medium · NOW: P19e — the look-back (3 threads since P19d: PILOT-2, PILOT-3, PILOT-4). UI/docs only; a fix that needs engine code waits for PILOT-5.**

**IN FLIGHT (2026-12-18):** the user's last sprint of W1 (CEO session_013xG9xBbnMmc3u9sUxYc2bW, opus, max effort, a swarm) is doing P19e on
branch `claude/loving-thompson-gvy97o`. **The plan for next week is ALPHA-TIMELINE.md PART 6 (the reset week).** If this line is still
here, that thread was cut by the limit: follow PART 6's "IF A THREAD WAS CUT", then redo or ship P19e.

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19d: PILOT-2 (1) ✅ → PILOT-3 (2) ✅ → PILOT-4 (3) ✅ → **P19e (look-back)** → PILOT-5 (1) …

**THE USER (2026-12-16):** wants no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table (do this / right
when / version). When the user asks for the job aid, send that file (SendUserFile). Line 7 (chain rail + band) was reworded at v8.51.

**DONE (handoff 135): PILOT-4, NO RELEASE (live stays v8.52).** Tool + docs on main: `tools/matchups.js` splits `starved` into `starved`
(scored) and `starvedSafe` (a starved end of turn after a SURVIVAL block, `savedBy`: the hand blockers were all that kept the seat
alive; shown, never in `errRate`); drill in `test/matchups.test.js` (sabotaged: no split fails). MATCHUPS.md regenerated (816 games,
0/0/0): PILOT 22 -> 19, DECK 58, VARIANCE 5. Fell away: Azalea>Blaze, Dash>Viserai BW, Dorinthea>Lyath, Lyath>Blaze; new: Prism>Bravo.
LESSONS.md tail "PILOT-4". The surviving 19 are real: the TRUE starved turn leads (Bravo 12/13/8 in its cells, Iyslander 10, Viserai BW 9,
Dash 8, Lyath 7); over-blocks lead Viserai (12) and Arakni (12).

**P19e plan (sonnet · medium):** follow REVIEW-7's recipe (`docs/crescendo/REVIEW-7.md` :1–10): drive `tools/ui-drive.js --shots <dir>
--art` (`--only t1`, `states4`, `play`, `playrx` SEPARATELY, ONE AT A TIME in the background — five at once timed out page loads),
`tools/ui-flow-drive.js`, at 375x548 · 393x852, Chromium (WebKit too if time: no engine code changed since v8.51, so optional). Nothing
UI shipped since REVIEW-7, so the look is at the WHOLE game's first minute (title -> Tutorial -> select -> first turn): the initial visual
impact (user 2026-12-16: "the initial visual impact of the game on the player is extremely important"). Write `docs/crescendo/REVIEW-8.md`
(ranked items, each with its box measure), fix the top items that stand alone (UI only, a release), each guarded in a drive; add a
job-aid line for anything only a phone can judge.
**THEN PILOT-5 (opus · high, an AI policy A/B):** Bravo's starved turns. Probe first (PILOT-3's recipe in LESSONS.md: an `observe` over
`S.play(g, 4000, {observe})`, both seatings, record the hand + blocks at each `starved` end of turn — `tools/matchups.js` ~:155 now splits
it). Likely family: a multi-card block that leaves a dead hand — `engine/sparring.js` `liveWithout` (:1532) judges ONE removal; the
SPXLIVEKEEP pick is at :668-690. Fix = judge the block on the hand it LEAVES (all declared blockers removed), seat-gated as `seatGate`
(:235); A/B per CLAUDE.md (tourney 3 seeds each seat, then matchups).
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`. **Drive tip (UI threads):** one drive at a time; `--only t1`, `states4`, `play`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 19 PILOT verdicts at v8.52, honest counter (`grep "— PILOT" MATCHUPS.md`; Lyath 4, Bravo 3, Arakni 3, Blaze 2, Viserai BW 2, Iyslander 2, Azalea, Dash, Viserai 1 each) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; line 7 now v8.51). CEO default (user may overrule): W1 slips into W2's first days as polish;
multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → PILOT-1 ✅ (v8.49: Lyath's live wall) → P18 ✅ (v8.50: chain rail + priority band) → P19d ✅ (v8.51: REVIEW-7; band off the attack) → PILOT-2 ✅ (v8.52: Blaze keeps a turn it can pay for) → PILOT-3 ✅ (no release: two fixes measured and left; MATCHUPS v8.52) → PILOT-4 ✅ (no release: the honest starved counter, PILOT 22 -> 19) → **P19e look-back** → PILOT-5 Bravo's starved turns …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 135: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.52** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.52. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 134 — CEO session_013xG9xACS92awbBidjSS6xE, 2026-12-17, at v8.52)

**MODEL: opus · EFFORT: medium · NOW: PILOT-4 — make `tools/matchups.js`'s STARVED counter honest (a starved turn after a block that kept the seat alive is not a misplay), regenerate MATCHUPS.md, re-count the PILOT verdicts. Tool + docs only: no engine, no release.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19d: PILOT-2 (1) ✅ → PILOT-3 (2) ✅ → **PILOT-4 (3)** → look-back P19e (sonnet · medium).

**THE USER (2026-12-16):** wants no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table (do this / right
when / version). When the user asks for the job aid, send that file (SendUserFile). Line 7 (chain rail + band) was reworded at v8.51.

**DONE (handoff 134): PILOT-3, NO RELEASE (live stays v8.52).** Docs on main (7fe9229): MATCHUPS.md regenerated at v8.52 (816 games in
100 s, 0/0/0; PILOT verdicts 23 -> 22, DECK 56, VARIANCE 4; Blaze 39% -> 46%, Viserai BW 28% -> 25%) and LESSONS.md's tail "PILOT-3". Two fixes
measured on Viserai BW's seat and LEFT (relay rule: two failed approaches, stop): `SPXLIVEKEEP=viseraibw` (matchups 26% -> 26%, starved/g
0.8 -> 0.7) and `SPXREACHMAX` (the reach at the foe's biggest pump, line 0.25; tourney 384 games 75 -> 72). Neither is in the code. FOUND:
(1) its starved turns are a ONE-card hand after a 2-3-card block (`liveWithout` judges one removal, so each block "leaves a live hand" until
the last); (2) several follow a block that kept it alive at 1-5 life — the counter scores survival as a misplay; (3) its lethal under-blocks
are pumps after the wall (Briar's Lightning Surge +3 at 1 life; Arakni's Mark of the Huntsman +3 at 1-2 life), a long-shot family.

**PILOT-4 plan (opus · medium, `tools/matchups.js` only):** the starved check is at ~:148-152 (`act.t === "endTurn"`); the link's close at
~:117-145 has `bh` (declared hand blockers), `val`, `ln`, `sd.hp`. Record per seat, at each close where it DEFENDED with hand cards,
whether the hit was lethal without them (`ln.power - (ln.wall - sum of val(bh)) >= sd.hp`); clear it at the seat's own endTurn. Split
`starved` into `starved` (no survival block since its last turn: the misplay, still in `errRate` ~:64) and `starvedSafe` (shown, never
scored); add the column to the hero table (~:234-237) and the cell line (~:262). Regenerate (`node tools/matchups.js '' '' 3 --write`, ~2 min);
re-count `grep -c "— PILOT" MATCHUPS.md` and list the verdicts that fall away. A verdict that survives is a real pilot gap: name the worst
family for PILOT-5 (likely the multi-card block that starves: judge the block on the hand it LEAVES). Drill: a scripted game state where
a lethal-forced block precedes a starved end of turn lands in `starvedSafe` (sabotage: drop the split, see it fail). Ship = docs commit to
main + LESSONS.md line; no APP_VER (precedent d71806a, 7fe9229). Probe script for the starved hands: copy PILOT-3's from LESSONS.md's recipe
(an `observe` over `S.play(g, 4000, {observe})`, both seatings `S.match(foe, hero, …)`; `observeGame`'s 6th arg is `onUnder`).
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`. **Drive tip (UI threads):** one drive at a time; `--only t1`, `states4`, `play`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 22 PILOT verdicts at v8.52 (`grep "— PILOT" MATCHUPS.md`; Lyath 5, Blaze 4, Viserai BW 3, Arakni 3, Bravo 2, Iyslander 2, Azalea, Dash, Viserai 1 each) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; line 7 now v8.51). CEO default (user may overrule): W1 slips into W2's first days as polish;
multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → PILOT-1 ✅ (v8.49: Lyath's live wall) → P18 ✅ (v8.50: chain rail + priority band) → P19d ✅ (v8.51: REVIEW-7; band off the attack) → PILOT-2 ✅ (v8.52: Blaze keeps a turn it can pay for) → PILOT-3 ✅ (no release: two fixes measured and left; MATCHUPS v8.52) → **PILOT-4 the honest starved counter** → P19e look-back …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 134: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.52** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.52. USER RULINGS: `docs/ALPHA.md` §1.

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


## HANDOFF — START HERE (POLISH FIRST, HANDOFF 133 — CEO session_013xG9x9PT997tbkoMbjDbDZ, 2026-12-17, at v8.52)

**MODEL: opus · EFFORT: high · NOW: PILOT-3 — Viserai, Between Worlds' pilot (the lowest win rate, 28%; 3 PILOT verdicts: Briar, Dash, Arakni over it). One measured fix, its seat.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19d: PILOT-2 (1) ✅ → **PILOT-3 (2)** → (3) → look-back P19e.

**THE USER (2026-12-16):** wants no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table (do this / right
when / version). When the user asks for the job aid, send that file (SendUserFile). Line 7 (chain rail + band) was reworded at v8.51.

**DONE (handoff 133): PILOT-2, v8.52 LIVE (server v8.52).** Blaze's misplay family = BLOCKING AWAY THE FUEL: the Wizard spells defend 3,
the generic attacks (Wounded Bull, Fyendal's Fighting Spirit: cost 3, pitch 1) defend 2, so "best defence first" spent the blue and left two
attacks that cannot pay for each other (the STARVED turn: 16 of them in 24 probe games). `sparring.js` `nextBlocker` (~:672–690): gate
`SPXLIVEKEEP` (`seatGate`, `LIVEKEEP_SEATS = ["blaze"]`, ~:222): short of lethal, a card that leaves a live hand (`liveWithout`) blocks first;
when every block leaves a dead hand, the hit is taken (`CALL_WHY.wallLiveKeep`). MEASURED, Blaze's seat, `none` vs `blaze`: tourney 384 games
138 -> 142 (74 -> 80, 64 -> 62: noise); `tools/matchups.js blaze '' 3`: win 39% -> 46%, dmg/turn 1.7 -> 1.9, starved/g 1.8 -> 1.2, lethal
under-blocks 6 -> 6, misplays vs Prism 3.1 -> 2.0, vs Lyath 3.1 -> 1.8. Left: reorder alone (139), take-the-hit with life to spare (141).
Blaze still shows 4 PILOT cells (misplays 1.6–2.7/g): the remaining starved turns are not blocks (the arsenal holds a cost-3 red).
Gate: 5473 tests, 0 fail, 5 skipped; scenes 179/0; fairness 0; ladder 816 games 0/0/0; chaos 0. MATCHUPS.md is still v8.38 (not regenerated).

**PILOT-3 plan (opus · high):** Viserai, Between Worlds (key `viseraibw`; `grep -n "Viserai, Between Worlds" MATCHUPS.md`: :64 Briar, 4 lethal
under-blocks; :67 Dash, starved 6; :96 Arakni, starved 12). CHEAP FIRST TRY: `SPXLIVEKEEP=viseraibw` vs `none` (the gate reads a list), if its
starved turns are PILOT-2's family. Else: probe the class the way PILOT-2 did — a script over `S.play(g, 4000, {observe})` (`tools/selfplay.js`)
that logs the seat's hand at each block before a starved turn, or the under-block (`tools/matchups.js` has `onUnder`). Fix through `judge` readers in
`sparring.js` behind a `seatGate`; A/B: `SPX<GATE>=none|viseraibw TOURNEY_S0=0|12 node tools/tourney.js viseraibw '' 12` (4 jobs, `xargs -P4`,
~10 min, from a worktree), then `tools/matchups.js viseraibw '' 3` gate off/on (the misplay numbers), then the ladder. A new `CALL_WHY`
key moves `test/explain.test.js`'s unreached list (~:178): run it. Unresolved → write the numbers here.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`. **Drive tip (UI threads):** one drive at a time; `--only t1`, `states4`, `play`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`; Lyath's 5 and Blaze's 4 measured, v8.49/v8.52) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; line 7 now v8.51). CEO default (user may overrule): W1 slips into W2's first days as polish;
multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → PILOT-1 ✅ (v8.49: Lyath's live wall) → P18 ✅ (v8.50: chain rail + priority band) → P19d ✅ (v8.51: REVIEW-7; band off the attack) → **PILOT-2 ✅ (v8.52: Blaze keeps a turn it can pay for)** → **PILOT-3 Viserai BW** …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 133: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.52** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.52. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 132 — CEO session_013xG9xCHcF9ak9uHXU4uPRm, 2026-12-17, at v8.51)

**MODEL: opus · EFFORT: high · NOW: PILOT-2 — Blaze Firemind's pilot (4 PILOT verdicts, all Blaze losing: Briar, Prism, Azalea, Lyath over Blaze). One measured fix, several seeds on both seats.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19d: PILOT-2 (1) → next two engine/rules threads (2, 3) → look-back P19e.

**THE USER (2026-12-16):** wants no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table (do this / right
when / version). When the user asks for the job aid, send that file (SendUserFile). Line 7 (chain rail + band) was reworded at v8.51.

**DONE (handoff 132): P19d, v8.51 LIVE.** The look-back (`docs/crescendo/REVIEW-7.md`, main). Drove flow (101 PASS), states4, t1, play+rx at
Chromium; one real find: the red priority band crossed the attack card's rules text and the DEALT number. Fixed: `ui/table.css:431`
`.pband` is now `top:calc(var(--atk-top) - 56px)` and `z-index:0` (behind every card); drill `test/ui-table.test.js` last test
(sabotaged). The brass "Chain closes" beat was judged not worth building. Gate: 5470 tests, 0 fail, 5 skipped; scenes + fairness 0.
Not re-driven this thread: WebKit, the Field drive, the 375x548 play drive (timeouts from five drives sharing one box: run ONE drive at a time).

**PILOT-2 plan (opus · high):** read PILOT-1's recipe in `QUEUE-ARCHIVE.md` ("HANDOFF 129", `grep -n "PILOT-1"`): per-seat SPX gate, A/B the
hero's seat at 3 seeds (6–12 if unresolved), then the full ladder (0 refusals/violations/stalls). The verdicts: `grep -n "Blaze" MATCHUPS.md`
lines 62, 91, 100, 126 — the first number is the LOSER (Blaze) misplays/game: 2.1, 2.6, 1.7, 3.1 vs 0.3; starved 6/13/7/15; Briar's line
adds 2 lethal under-blocks. Find the ONE misplay class Blaze repeats (replay a loss via `tools/selfplay.js`/`tools/board-ab.js`), fix it in
`sparring.js`'s policy through `judge` readers only, ship it only measured. Unresolved results go in this file.
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all`. **Drive tip (UI threads):** one drive at a time; `--only t1`, `states4`, `play`.
**W1 bar still NOT MET:** CR ch. 8 ✅ · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`; Lyath's 5 answered) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; line 7 now v8.51). CEO default (user may overrule): W1 slips into W2's first days as polish;
multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → PILOT-1 ✅ (v8.49: Lyath's live wall) → P18 ✅ (v8.50: chain rail + priority band) → **P19d ✅ (v8.51: REVIEW-7; band off the attack)** → **PILOT-2 Blaze** …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 132: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.51** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.51. USER RULINGS: `docs/ALPHA.md` §1.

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


## HANDOFF — START HERE (POLISH FIRST, HANDOFF 131 — CEO session_013xG9x9SrmsxUCNnE8EAfna, 2026-12-16, at v8.50)

**MODEL: sonnet · EFFORT: medium · NOW: P19d — the look-back (3 threads since P19c: P5g5, PILOT-1, P18). UI/docs only; any fix it finds that needs engine code waits for PILOT-2.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19c: P5g5 (1) ✅ → PILOT-1 (2) ✅ → P18 (3) ✅ → **P19d (look-back)** → PILOT-2 Blaze (1) …

**THE USER (2026-12-16):** wants no option sheets: decide, mark "CEO default", list under "Decided for you" in `docs/TESTER-JOB-AID.md`
(main). EVERY thread that ships something only a real phone can check ADDS ONE PLAIN LINE to its "Try these" table (do this / right
when / version). When the user asks for the job aid, send that file (SendUserFile). Line 7 (the chain rail + band) is new at v8.50.

**DONE (handoff 131): P18, v8.50 LIVE.** T12 A + B built on play.html (UI only). `ui/model.js` (after `walled`, ~:236) builds `crail`
(the combat chain's `chainCards` by `by`, then stack layers not already a link, numbered; the newest `isNew`; "N resolves first" with a
stack, else "N links"; shown from 2 entries; `brk` when nobody holds / close step) and `band` (`up` when `ctx.holder !== me`; `brk` brass).
`ui/table.js` Stage renders `.crail` (a column: the row of links, the note under it, so a GO AGAIN tag on the attack is clear) / `.cbrk` /
`.pband`; `ui/table.css` tail block (T12). Compact: rail left, links only; band a 14 px chevron strip. Drill: `test/ui-table.test.js`
"T12" (AI game, every state; sabotaged: an inverted band fails). Drive: a scratch box drive (rail/band vs pill, ask, tray, hub, hit,
stack, go-again, on-hit) at 393x852 + 375x548, Chromium + WebKit, 2 games each: 0 overlaps; `ui-drive.js --only play` + `states4` PASS.
NOT SEEN in a drive: the band pointing UP (pace=0 skips the AI's holds; the drill covers it) and the brass break (the close step is
settled before the page draws: the brass band likely never shows — P19d may judge whether a short "Chain closes" beat is worth adding).

**P19d plan (sonnet · medium):** follow REVIEW-6's recipe (`docs/crescendo/REVIEW-6.md` :1–10): drive `tools/ui-drive.js --shots <dir>
--art` (run `--only t1`, `states4`, `play`, `playrx` SEPARATELY in the background; the full drive is >10 min), `tools/ui-flow-drive.js`,
`tools/ui-circuit-drive.js` at 375x548 · 393x852, Chromium + WebKit, real art. LOOK at the new chain rail + band in `playrx` shots with
art (does the band hide the attack's power or the HIT FOR number? if so, CEO default: drop its opacity or move it to the seam under the
wall). Write `docs/crescendo/REVIEW-7.md` (ranked items, each with its box measure), fix the top items that stand alone (UI only), each
guarded in a drive. THEN PILOT-2 = Blaze (opus · high).
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all` (every seat with conditional-defence gear or hand cards).
**Drive tip (UI threads):** the full `ui-drive.js` takes >10 min here; run `--only t1`, `states4`, `play` separately, in the background.
**W1 bar still NOT MET:** CR ch. 8 ✅ (v8.48) · 23 PILOT verdicts (Lyath's 5 answered, v8.49; `grep "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; T12 built v8.50). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 129 — CEO session_013xG9x9WjCK38YLoUSYCiL7, 2026-12-16, at v8.48)

**MODEL: opus · EFFORT: high · NOW: PILOT-1 — Lyath Goldmane's pilot (5 of the 23 PILOT verdicts are Lyath losing). Plan is below.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19c: P5g5 (1) ✅ → **PILOT-1 (2)** → (3) → look-back P19d (works from `docs/crescendo/REVIEW-6.md`, main).

**DONE (handoff 129): P5g5, v8.48 LIVE — CR chapter 8 CLOSED (CR-COVERAGE GAP 0).** `test/cr8g.test.js`: the 18 tokens a precon OR ITS
HERO makes (Briar makes both Embodiments; the census reads heroes too) each match their CR 8.6 definition (supertypes, subtypes,
power, life, every quoted ability); five printings reword an ability (8.6.2, 8.6.10, 8.6.11, 8.6.12, 8.6.20), each pair pinned verbatim.
The 20 no pool card makes: stated record `tokens-the-pool-never-makes` + probe. Citations at the token op (`effects.js` ~:2498).
No behaviour change; no record disagreed. crindex 903 rules / 746 guarded / 154 drill-only; approx 134 records, 90 stated.
**Trap learned:** a "CR x.y" in index.html's APP_VER comment counts as a CODE citation in crindex (trainer group): keep CR numbers out of it.

**PILOT-1 plan (opus · high):** losers by PILOT verdict (`grep "— PILOT" MATCHUPS.md | sed -E 's/^- \*\*.* over (.*) [0-9]+%\*\*.*/\1/' | sort | uniq -c`):
Lyath 5, Blaze 4, Viserai BW 3, Arakni 3, Iyslander 2, Dash 2, Bravo 2, Viserai 1, Azalea 1. Lyath's lines (MATCHUPS.md ~:58–80): over-blocks
13 vs Dorinthea, 6 vs Kayo; starved 8 vs Kayo. Read `engine/sparring.js` ~:630–690 (Lyath's hand-of-five spend, the over-block leak
notes) and ~:217 (Lyath -17 on the knob table). Find ONE misplay family with `CALL_WHY` (`explain`) on a replayed loss, fix it behind an
`SPXFIX` gate (~:146–156), A/B Lyath's seat (`SPXFIX=none` vs `SPXFIX=lyath`, `tools/tourney.js lyath '' 12`, 3 seeds, 6–12 if
unresolved), then `npm run play '' '' 3` (0 refusals/violations/stalls). Unresolved → write the numbers here. Then PILOT-2 = Blaze,
or P18 the moment the user picks a T12 drawing.
**Drive tip (UI threads):** the full `ui-drive.js` takes >10 min here; run `--only t1`, `states4`, `play` separately, in the background.
**W1 bar still NOT MET:** CR ch. 8 ✅ (v8.48) · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`) · the user's iPhone checklist
(`docs/IPHONE-CHECKLIST.md` on main, incl. the T12 pick for J43/J45). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → **PILOT-1 Lyath** → PILOT-2 Blaze → P19d …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 129: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (mock ready: table-12-chain.html, awaiting the user's pick), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.48** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.48. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 128 — CEO session_013xG9xBh1dXxtDUo3a5RsPy, 2026-12-16, at v8.47)

**MODEL: opus · EFFORT: medium · NOW: P5g5 — CR 8.6.1–8.6.38, the token definitions (closes chapter 8). Plan is below.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads. P19c is
DONE; the count restarts: **P5g5 (1)** → PILOT pass / next rules thread (2) → (3) → look-back P19d (works from `docs/crescendo/REVIEW-6.md`, main).

**DONE (handoff 128): P19c, v8.47 LIVE.** Every screen driven on real art, Chromium + WebKit, four sizes: flow 161 PASS, Field 184 PASS, table
drive clean (two 30 s `page.goto` timeouts at 375x548 when three drives share the box — run them one at a time, each `timeout 170`-per-section
`--only t1|states4|play`, and they PASS). **One fix:** a foe's non-attack play on the chain hung left of centre (REVIEW-4 #6 / REVIEW-5 #7); the
model marks it `chain.lone`, `.atk.lone` centres it (`ui/model.js`, `ui/table.js:122`, `ui/table.css`); the play drive asserts every such frame
within 3 px (556 frames, 0 off). `docs/crescendo/REVIEW-6.md` written (items: #1 fixed; #2 REVIEW-4 #3 the name plate, needs a real iPhone).
Gate: 5442 pass, 0 fail, 5 skipped; scenes 179 passing; livecheck ALL PASS; server v8.47 deployed. No rules finding this thread.
**Drive tip:** the full `ui-drive.js` (no `--only`) takes >10 min here; run `--only t1`, `states4`, `play` separately, in the background.

**P5g5 plan (opus · medium):** CR 8.6.1–8.6.38 are the 38 token DEFINITIONS (`awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.6"`).
All 38 names resolve in the cached card DB; first check which the pinned pool (`data/pool.js`) and the precons make. Pattern: one census drill
in a new `test/cr8g.test.js` that, for each token the table can make, asserts the database record's type, subtype and ability text agree with
the CR's definition (cite every 8.6.N in the test name), the quote at the token op (`effects.js:2498`, `k==="token"`), and one stated
record + probe for the tokens no precon can make (`tokens-the-pool-never-makes`). Then `node tools/crindex.js`, `node tools/cr-census.js`,
re-pin `test/crindex.test.js` (three counts at ~:222) and `test/approx.test.js` (record count ~:326, stated count ~:400). That closes ch. 8.
**THEN** the PILOT pass (opus high, an A/B per loser
seat, SPX gates) — or P18 the moment the user picks a T12 drawing.
**W1 bar still NOT MET:** CR ch. 8 38 GAP (P5g5) · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`) · the user's iPhone checklist
(`docs/IPHONE-CHECKLIST.md` on main, incl. the T12 pick for J43/J45). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → **P5g5** → PILOT …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 128: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (mock ready: table-12-chain.html, awaiting the user's pick), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.47** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.47. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 126 — CEO session_013xG9x9N15Rqp2zdx7DoF4j, 2026-12-16, at v8.45)

**MODEL: opus · EFFORT: medium · NOW: P5g4c — CR 8.5.25 become/copy, transform, create, equip, transcend, exchange, retrieve, return to the brood (30 GAP, the rest of 8.5), one slice, ship v8.46.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** after every 3 engine/rules threads, one LOOK-BACK thread (sonnet · medium: drive
every screen on real art, compare to Melee's flow, fix what stands alone, update REVIEW-N). Count since P19b: P5g4 (1) → P5g4b (2) →
**P5g4c (3)** → **P19c the look-back** → P5g5. P19c works from `docs/crescendo/REVIEW-5.md` (item 7, chain card left of centre, is the only
open item; REVIEW-4 #3 name plate clamped but unmeasured on a real iPhone).

**DONE (handoff 126): P5g4b, v8.45 LIVE.** CR 8.5.34–8.5.58 slice (19 rules) closed: freeze, pitch (Saltwater Swell), clash, amp, mark,
steal (Jack Be Quick), the crowd's boo, sharpen — each quoted at its site (`effects.js`; sharpen in `parser.js`) and driven in the new
`test/cr8e.test.js` (9 drills; sabotage of the clash rank and the amp caught). **One real fix:** a clash scored no power / an empty deck as
0, so a 0-power attack tied them; CR 8.5.45b says any power wins (`resolveClash`'s `rank`). Three stated ledger records + probes:
`pitch-many-never-printed`, `steal-equipped-never-printed`, `cheer-never-happens` (no pool card is Revered, so nobody is ever cheered).
Ch. 8 GAP 87 → 68. **Learned:** engine cards carry `power: null` for no {p} (`cards.js`, CR 2.9.2), but `zonePow` folds it to 0 —
any rule that must tell "no power" from 0 has to ask `c.power != null` itself.

**P5g4c (opus · medium), one thread:** `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.5\."` lists the 30. Pool survey: copy/exchange
print nowhere (ledger); become = the Arakni brood (8.5.25, 8.5.52 return to the brood); transform = Levia/Blasmophet; create (card);
equip = Orb-Weaver; transcend; retrieve. Same pattern: verbatim quote at the op site, drills in a new `test/cr8f.test.js`, an approx.js
record + probe for what the pool never prints; then `node tools/crindex.js`, `node tools/cr-census.js`, re-pin `test/crindex.test.js`
(three counts) and `test/approx.test.js` (record count + the stated count). If 30 is too many for one thread, ship become/brood/transform
and leave the rest for P5g5's thread.
**THEN** P19c the look-back (sonnet · medium); then P5g5 (8.6, 38 GAP, opus · medium); then the PILOT pass (opus high, an A/B per loser
seat, SPX gates) — or P18 the moment the user picks a T12 drawing.
**W1 bar still NOT MET:** CR ch. 8 68 GAP (P5g4c, P5g5) · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`) · the user's iPhone checklist
(`docs/IPHONE-CHECKLIST.md` on main, incl. the T12 pick for J43/J45). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → **P5g4c** → P19c (look-back) → P5g5 → PILOT …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 126: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (mock ready: table-12-chain.html, awaiting the user's pick), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.45** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.45. USER RULINGS: `docs/ALPHA.md` §1.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 123 — CEO session_013xG9xA5D4MzTY1EhhKhbqv, 2026-12-16, at v8.42)

**MODEL: sonnet · EFFORT: medium · NOW: P19b — the Melee look-back's leftovers: one less tap per paid play (auto-play on an exact payment), then REVIEW-5's open items.**

**The user's words (2026-12-16, with P19's relay prompt; ALPHA-TIMELINE.md "Later rulings"):** "the initial visual impact of the game on
the player is extremely important as is the overall responsiveness and intuitive nature of the flow. Tap in to the true spirit of
flesh and blood and bring the action to life!" P19b serves exactly this; then P5g4 (CEO default, user may overrule).

**DONE (handoff 123): P19, v8.42 LIVE.** `docs/crescendo/REVIEW-5.md` (every screen driven, Chromium + WebKit, real art, 4 sizes;
8 ranked items with boxes; REVIEW-4: #5 #7 #11 #12 now fixed, #3 #6 #8 open). Shipped: **the duel** (both heroes' art behind the
table, the turn player's half lit; `ui/table.js` `duel`, `ui/table.css` `.duel`); "Any blocks?" right-aligned with a card in the
stage (it hit the attack card + Go again tag at every size); the thinking chip on the hub (it ran across the chain); the glimpse's
ability name capped at 26 px (J19 drive FAIL: 31.86 > life 30); the End turn forecast never cut ("Next: arsenal · Viserai’s turn",
"their turn" past 30 chars, `ui/model.js` `nextOf`). Guards: `tools/ui-drive.js` play (duel; chip on every step), T6 clearance,
channel (forecast fit); `test/ui-table.test.js` 30-char drill (sabotage caught). Gate: 5412 tests 0 fail 5 skipped; scenes 179;
fairness clean; ui-drive play/play+rx both engines PASS; circuit 236/0; flow 219/1 (first5 WebKit, below). Inbox: 0 new.
**Learned:** three `--art` drives at once time out `page.goto` at 30 s (t1/states4 at 375x548): run them one after another. A drive's
box-match against a mockup fails on a deliberate move: change `docs/crescendo/mockups/table.css` the same way, in the same commit.

**P19b (sonnet · medium), one thread:** (1) **Auto-play on an exact payment** (REVIEW-5 #5): when a pitch makes the payment whole
(`L({t:"payConfirm"}) == null` in `ui/model.js` ~:288, the primary "Play <card>"), send `payConfirm` after a short beat (one
`setTimeout` in `ui/table.js`'s pay tap, ~:345 `if(a.t === "payConfirm") RT.tipSeen()`), cancelled by any other tap. Over-payment
and a hand ability's pay keep the confirm. Guard: `tools/ui-flow-drive.js` first5 (FIRST5_TAPS, ~:813) passes on BOTH engines
(it failed WebKit at 8 > 7: pick, Play, pitch, pitch, confirm); T3/T3b (`tools/ui-drive.js` ~:400–470) still see their paying
states (drive them with an under-payment); `test/ui-table.test.js` a drill for the rule. (2) REVIEW-4 #3 (the name plate at the
right edge: `.peek` clamp, `ui/table.js` `plate`) re-measure; #8 the mat page's bottom row (`ui/mat.css .mat-page`). Ship v8.43.
**THEN** P5g4 (8.5.20–, 69 GAP: `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.5\.([2-9][0-9])"`, opus · medium), P5g5 (8.6, 38);
then the PILOT pass (opus high, an A/B per loser seat, SPX gates) — or P18 the moment the user picks a T12 drawing.
**W1 bar still NOT MET:** CR ch. 8 107 GAP (P5g4–5) · 23 PILOT verdicts (`grep "— PILOT" MATCHUPS.md`) · the user's iPhone checklist
(`docs/IPHONE-CHECKLIST.md` on main, incl. the T12 pick for J43/J45). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 122 — CEO session_013xG9x9hpCPhNwAyiusw7Cx, 2026-12-15, at v8.41)

**MODEL: opus · EFFORT: medium · NOW: P19 — THE MELEE LOOK-BACK (the user's new step, 2026-12-15): look again at the interface and the controls against the Melee bar, tie up the loose ends, improve the look.**

**The user's words (2026-12-15, ALPHA-TIMELINE.md "Later rulings"):** "add in an extra step where we really look back at the interface
and the controls and compare it to Melee again, and try to tie everything up and keep improving the overall look of everything. And
now that we've learned a little more". Scheduled NEXT, ahead of P5g4 (CEO default, user may overrule).

**DONE (handoff 122): P5g3, v8.41 LIVE. CR 8.5.1–8.5.19: 62 GAP -> 0** (chapter 8 now 169 -> 107 GAP). No play change: every effect
keyword already did what its rule says. Quotes at effects.js's `runOps` sites (draw, foeDiscard, foeBanish, banTop, token, dmg, arcane,
life, ap, gainKw, intRoll, reveal, roll, ctrPut, foeHandToDeck, foeDeckDestroy, ctrEnd) and the search shuffle (`p.shuffleAfter`). New
`test/cr8c.test.js` (13 drills, 4 sabotages caught); 7 drills that already drove a rule now NAME it (loselife, cr1d, crank, glisten,
optorder, decksearch, phantasmlose). Ledger +11 stated (the forms no pool card prints: `banish-forms-the-pool-lacks`,
`damage-and-gain-need-life`, `draws-and-discards-never-replaced`, `looks-and-reveals-are-private`, `loses-comes-with-cant-gain`,
`one-die-at-a-time`, `every-search-is-optional`, `put-n-from-the-top-never-printed`, `token-enter-triggers-absent`,
`destroy-read-at-its-sites`, `modify-never-adds-a-number`). Pins: approx 126 records / 82 stated; crindex 804 / 674 guarded / 127
drill-only. Gate: 5412 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0/0/0; chaos 289 clean; server v430 stamped
v8.41; livecheck ALL PASS. Inbox: 0 new.
**Learned:** an approx PROBE must reach the engine (test "every probe reaches the engine or a real source file"): a pool-text scan
alone is inert, so give each probe one `H.runOps` / `P.fxParse` line that drives the claim. Two hand cards make `foeDiscard` /
`foeBanish` queue the VICTIM's pick sheet (CR: the victim picks); drill with one card to see the move.

**P19 (opus · medium), one thread:** (1) read `docs/crescendo/BRIEF.md` 25–31 (the five Melee points), POLISH.md "The five
conditions", `docs/crescendo/REVIEW-4.md`'s header (STATUS: #1 #2 #4 #9 #10 fixed; the rest open) and `docs/IPHONE-CHECKLIST.md`.
(2) Drive play.html at 393x660 and 375x548, Chromium AND WebKit, real art: `node tools/ui-drive.js --shots <scratch> --art` (sections:
t1 states play mat targets channel; `--only` one at a time), plus `tools/ui-flow-drive.js` (title, Tutorial, select, Review) and
`tools/ui-circuit-drive.js` (the Field); look at every shot. (3) Write `docs/crescendo/REVIEW-5.md`: ranked items, each with the file
and the element box that shows it (life the biggest number, one primary button, taps >= 44 px, nothing clipped, same event = same
timing, controls where the thumb is); mark REVIEW-4's open items fixed or open. (4) Fix the top items that stand alone (`ui/*.css`,
`ui/table.js`, `ui/sheets.js`…; grep a class name across ui/*.css first, J48), each guarded by a box assert in the drive that saw it;
ship as v8.42. Leftovers become P19b. A cold judge (sonnet) on before/after shots is allowed. T12 (J43/J45) stays the user's pick.
**THEN** P5g4 (8.5.20–, 69 GAP: `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.5\.([2-9][0-9])"`), P5g5 (8.6, 38); then the
PILOT pass (opus high, an A/B per loser seat, SPX gates) — or P18 the moment the user picks a T12 drawing.


## HANDOFF — START HERE (POLISH FIRST, HANDOFF 121 — CEO session_013xG9x8qndo1xsGFMD2d9jW, 2026-12-15, at v8.40)

**MODEL: opus · EFFORT: medium · NOW: P5g3 — CR 8.5.1–8.5.19 GAPs (62 -> 0: the effect keywords banish … search), the way P5g2 closed 8.3–8.4.**

**DONE (handoff 121): P5g2, v8.40 LIVE. CR 8.3–8.4: 57 GAP -> 0** (chapter 8 now 226 -> 169 GAP). **One bug fixed:** a weapon or ally
swing whose `target` named nothing fell through to the opposing hero (`doActivate` reads `a.target` unchecked); `judge.legalBody`'s
activate branch now refuses it, "no such attack-target" (CR 8.3.1c). Quotes at: judge.js (the proxy, above `const inPlay`), effects.js
(go again x3, `isBoostPlay`, `heaveOffer`, Ward N, `_susp`, crush), game.js (`gearBlockApply`, watery grave), parser.js (the deck
keywords' NOOPs, `arcaneSoaks`, `isEphemeral`, `defCapWhy`, piercing, stealth, crank, `isCloaked`, split cards, reprise, rupture,
quickstrike, high tide, surge, `KW_PREFIX`, unity). New `test/cr8b.test.js` (10 drills; 8 sabotages caught) + a reprise drill in
drawthen.test.js (8.4.3a); 24 keyword drills that already drove their rule now NAME it (game, arcane, ward, heave, crank, cloaked,
piercing, split, journey, cr7, allies, crush, keywordgate, defreaction, hitnext, prefix, waydealt, tokenzone). Ledger +2 stated:
`keywords-only-in-a-name` (Mirage, Scrap), `meld-at-zero` (8.3.38b/c); Ash's Material (8.4.5) joined `attack-forms-the-pool-lacks`.
Pins: approx 115 records / 71 stated; crindex 743 / 643 guarded / 97 drill-only. Gate: 5388 tests 0 fail 5 skipped; scenes 179;
fairness clean; play 816 games 0/0/0; chaos clean; server v428 stamped v8.40; livecheck ALL PASS. Inbox: 0 new.
**Learned:** CITE AN EXISTING DRILL before writing one: most keywords already had a driven drill, and adding "(CR n)" to its test name
guards the rule (crindex reads the whole test file). A comment inserted between two lines can break a SOURCE-TEXT drill that slices N
chars after an anchor (`test/mirror.test.js:305`, 400 chars after `const apCost`): grep the tests for the anchor line first. The inserter
(~20 lines, scratch is wiped): sites.json [{file, anchor (unique line), heading, rules}] → `/* heading` + `CR n (verbatim): "…"` from
`data/cr.js`, wrapped at 118, inserted ABOVE the anchor at its indent; never anchor inside an existing comment (judge.js 7.2.2b was).

**P5g3 (opus · medium):** `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.5\.([0-9]|1[0-9])[a-z]? "` — 62 rules: banish 8.5.1abc,
create 8.5.2abc, deal 8.5.3a–f, destroy 8.5.4a, discard 8.5.5abc, draw 8.5.6abc, gain 8.5.7ab (7b: a non-turn-player's action point
gain fails), gets 8.5.8ab, gets/is 8.5.9a, look 8.5.11a–d, loses 8.5.13a, put counter 8.5.14, put/return 8.5.15abc, remove counter
8.5.16ab, reveal 8.5.17a–e, roll 8.5.18ab (no pool card rolls? check: a ledger record), search 8.5.19a–d. Sites: effects.js `runOps`'s
op cases (grep `k==="draw"`, `"banish"`, `"discard"`, `"token"`), game.js zone helpers, prompts.js `moveCards`. First grep the tests
for each op's existing drill and cite it; new drills in `test/cr8c.test.js`; pins approx.test.js ~319 / ~395, crindex.test.js ~210.
**THEN** P5g4 (8.5.20–, 69), P5g5 (8.6, 38); then the PILOT pass (opus high, an A/B per loser seat, SPX gates) — or P18 the moment
the user picks a T12 drawing (`ui/` table + `table.css`; holder = judge priority; guard 375x548 in `tools/ui-drive.js`).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 120 — CEO session_013xG9xAFnJaeUpMdGyQBu3G, 2026-12-15, at v8.39)

**MODEL: opus · EFFORT: medium · NOW: P5g2 — CR chapter 8.3–8.4 GAPs (57 -> 0: ability keywords + label keywords), the way P5g1 closed 8.0–8.2.**

**DONE (handoff 120): P5g1, v8.39 LIVE. CR 8.0–8.2: 61 GAP -> 0** (chapter 8 now 287 -> 226 GAP). **One bug fixed:** a defense reaction
could answer an attack on an ALLY (CR 8.2.8d forbids it); priority.js `speedAllowed` now gives the defending seat only instants then,
through `game.targetCanBeDefended` (priority.js now loads game.js: page + server already load it first). Quotes at: types.js (keyword
kinds above `PERMANENT_SUBTYPES`, `NO_PLAY`, `destination`), parser.js (`hasKw`, the window table, `ceasesToExist`, the arrow line in
`playZoneWhy`), game.js (`parseDeck`, `slotOf`, `damageAlly`, `resetAllyLife`), build.js (`applyPick`, the loadout, `agentsOf`),
judge.js (hero zone, defend gear, ally attack, the 7.3.2a gate), priority.js (`declareAttack`, the fix). New `test/cr8a.test.js`
(11 drills; 5 sabotages caught). Ledger +3 stated: `demi-heroes-by-becoming`, `bow-read-from-the-loadout` (8.2.6a's bow half unread,
8.2.15a quiver only beside a 2H), `keyword-events-where-asked` (8.0.6a); Ash (8.2.12) joined `attack-forms-the-pool-lacks`. Pins:
approx 113 records / 69 stated; crindex 690 / 593 guarded / 94 drill-only. Gate: 5375 tests 0 fail 5 skipped; scenes 179; fairness
clean; play 816 games 0/0/0; chaos clean; server v426 stamped v8.39; livecheck ALL PASS. Inbox: 0 new.
**Learned:** the inserter (scratch is wiped; ~20 lines): sites.json [{file, anchor (one unique line), heading, rules}], insert the block
BEFORE the anchor line at its indent, `CR n (verbatim): "…"` wrapped at 118 from `data/cr.js`; a header row with empty text (8.2.7)
gets "prints its keyword with no rules text of its own". A rule cited only in code + ledger reads UNGUARDED in crindex: name it in the
probe's message too (8.1.11). A sabotage must change behaviour the drill can see (the off-hand cap was also enforced by the hand count).

**P5g2 (opus · medium):** `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.[34]\."` — 45 in 8.3 (attack-proxy 8.3.1, battleworn,
blade break, go again 8.3.5abc, legendary/specialization/unlimited (deck legality: build/formats), arcane barrier, boost 8.3.9ab,
spellvoid, heave 8.3.18ab, ward, ephemeral, overpower 8.3.22ab, piercing, stealth, mirage, crank, scrap, guardwell, cloaked, meld
8.3.38abc, watery grave, suspense) and 12 in 8.4 (crush 8.4.2a, reprise 8.4.3a, material, rupture, surge, solflare, unity, flow, high
tide, quickstrike). Most have a reader already: grep the keyword in parser.js/effects.js (`KW_VOCAB_SRC` parser.js ~83) and quote at it;
a keyword no rule reads gets a stated record. New drills in `test/cr8b.test.js`; pins approx.test.js ~316 / ~395, crindex.test.js ~203.
If it runs long, ship 8.3 and pass 8.4 on. **THEN** P5g3–4 (8.5, 131, split at 8.5.20), P5g5 (8.6, 38); then the PILOT pass (opus high,
an A/B per loser seat, SPX gates) — or P18 the moment the user picks a T12 drawing (`ui/` table + `table.css`; holder = judge priority;
guard 375x548 in `tools/ui-drive.js`).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 119 — CEO session_013xG9x9Giq6UwQcKhbHc1wN, 2026-12-15, at v8.38)

**MODEL: opus · EFFORT: medium · NOW: P5g1 — CR chapter 8.0–8.2 GAPs (61 -> 0), the way P5c–P5f3 closed chapters 1–3.**

**DONE (handoff 119): P17, no release (main 7fdac15; APP_VER still v8.38).** The W1 exit bar, measured (see ALPHA-TIMELINE.md under P17):
✅ witness 578 games, 0 contradictions, 0 cards never used (124 clauses never fired, was 123) · ✅ fresh MATCHUPS at v8.38 (816 games,
refusals 0 · violations 0 · stalls 0; MATCHUPS.md rewritten) · ✅ first5 PASS on Chromium + WebKit (9 taps, 3.0 / 6.9 s) · ✅ inbox:
0 new, no open bug (J11/J21 are announcement wishes) · ✅ `states3` green again on both engines, every size: viserai seed 1 now opens
with Flying High (cost 0), so no pitch card showed; the drive deals bravo seed 1, whose first play pitches (tools/ui-drive.js ~:714).
**NOT MET:** ❌ CR-COVERAGE chapter 8 (Keywords) has **287 GAP** (8.0: 8 · 8.1: 19 · 8.2: 34 · 8.3: 45 · 8.4: 12 · 8.5: 131 · 8.6: 38) ·
❌ **23 PILOT verdicts** unanswered (losers: Viserai, Lyath, Blaze, Dash, Arakni, Iyslander, Bravo, Azalea; `grep "— PILOT" MATCHUPS.md`) ·
⏳ **the user's iPhone checklist**: `docs/IPHONE-CHECKLIST.md` on main (6 lines, incl. the T12 pick for J43/J45). CEO default (user may
overrule): W1 slips into W2's first days as polish; multiplayer (D1) waits for the bar or the user's word, per the plan.

**P5g1 (opus · medium):** `node tools/cr-census.js` → CR-COVERAGE.md; take every GAP row with rule 8.0.x–8.2.x (`awk '/^\*\*GAP/,0'
CR-COVERAGE.md | grep "^| 8\.[012]\."`) and guard it (a drill citing it), ledger it (`tools/approx.js`, honest status) or mark it
not relevant — the method in QUEUE-ARCHIVE.md, grep "P5f3". Release if any engine fix lands. **THEN** P5g2 (8.3–8.4, 57), P5g3–4 (8.5,
131, split at 8.5.20), P5g5 (8.6, 38); then the PILOT pass (opus high, an A/B per loser seat, SPX gates) — or P18 the moment the user
picks a T12 drawing (`ui/` table + `table.css`; holder = judge priority; guard 375x548 in `tools/ui-drive.js`).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 118 — CEO session_013xG9xAA7k4JRYaFQw5vZ2E, 2026-12-15, at v8.38)

**MODEL: opus · EFFORT: medium · NOW: P17 — the W1 exit gate (ALPHA-TIMELINE.md "W1 EXIT BAR"), incl. fixing or recording `tools/ui-drive.js --only states3`, then a real-iPhone checklist for the user.**

**DONE (handoff 118): P16b, no release (mock only; main e7c155a, APP_VER still v8.38).** `docs/crescendo/mockups/table-12-chain.html` (listed in
mockups/index.html): a sheet of three drawings of J45/J43 on T7, each with its "chain breaks" moment, each captioned with its cost at 375x548:
A the chain rail (numbered links in an 18 px strip along the centre's top; at compact it moves left of the pill and drops its words),
B the priority arrow band (red band across the centre, chevrons toward the holder; brass at the break; 30 px drawn OVER the cards),
C the edge glow (holder's half breathes red, zero layout, a word chip). CEO read, not a ruling: A answers J45, B/C answer J43; A+B is
most complete. J45 and J43 stay `seen` — **mock ready, awaiting the user's pick** (do not `mark` them fixed). The user's pick becomes
a build step (P18, opus medium: `ui/` table + `table.css`; the holder is `judge` priority; guard 375x548 with `tools/ui-drive.js`).
Drive-free check: the page rendered in Chromium at 393x852 and 375x548, no pageerror.

**P17 (opus · medium):** run the W1 exit bar list in ALPHA-TIMELINE.md (witness 0 contradictions, CR-COVERAGE 0 GAP, fresh MATCHUPS 0
refusals/violations/stalls, first-five-minutes drive green on both engines, inbox 0 open bugs). `states3` fails on both engines since
handoff 116 (T5's glimpse ~50 px right of its mock, `glimpse-pitch` missing): fix or record it. Then write the real-iPhone checklist
(iOS keyboard fix, the Field's two-way scroll, the sideboard guide, BACK gesture, the T12 pick) for the user as a short doc.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 116 — CEO session_013xG9xCn6zzxz1AxCTfqrsv, 2026-12-14, at v8.37)

**MODEL: opus · EFFORT: medium · NOW: P16a — the table sweep (the five carried UI items); the J45/J43 mock is P16b.**

**DONE (handoff 116): P15, v8.37.** `node tools/ui-flow-drive.js --only first5` (new, `first5Journey`, before `rematchJourney`): a COLD
visit (no INIT: no last choice, no name, no tutored hero) at 393x852 follows the title's lead button to its first move with real pointer
taps (`page.click`: the hand's `press` ignores a DOM `.click()`), Chromium + WebKit; asserts a mirror, `FIRST5_TAPS` = 7 (tips aside),
30 s. Before: SINGLE PLAYER led, 8 taps, no coach. After: (1) a player with no `readLast()` and nothing to resume sees **Tutorial** as
the title's primary (`ui/flow.js` `Title`, `data-b="lead-tut"`; Single player beside it; Multiplayer takes the Tutorial link's place);
(2) a Tutorial's first game seats you first (`ui/app.js` `sit`: `urlFirst` 0 for a tutorial ctx; the rematch still rolls) — CEO
default, user may overrule; (3) the select's "Field 0 / 578" reads "Matchups won 0 of 578" (`ui/select.js` :90; the select drive checks it
fits). Found answered: the deck peek is on F4 ("Deck"). Kept: the hero band and SINGLE PLAYER both open the select. Gate 5359 tests, 0 fail, 5 skipped; scenes 179/0; fairness 0; first5 PASS both engines (6–9 taps, 2–5 s). Server v8.37, livecheck ALL PASS. **FOUND, PRE-EXISTING (fails identically on main v8.36):** `tools/ui-drive.js --only states3` FAILS on both engines at every size: T5's glimpse is ~50 px right of its mock and `glimpse-pitch` is missing — fold into P16a. `ui-flow-drive` "server lean (no relay)" 393x660 flaked once (rerun PASS).

**NOW — P16a (opus · medium; UI, ALPHA-TIMELINE.md :188):** five carried table items, each with a box drill in a drive (CLAUDE.md "UI"):
(1) Gravy's allies overlap the "Action phase" pill at 375x548 (drive `?hero=gravy` at 375x548, `tools/ui-drive.js`; find the pill and the
ally row boxes); (2) the F8 menu sheet's close X scrolls away with the sheet (`ui/menu.js`, `data-b="menu-close"`; keep it pinned);
(3) the phone's BACK gesture on the FLOW screens (only the table handles `popstate`: `ui/app.js` :120–134; F2/F3/F4/select/WHO should
step back as their Back button does); (4) the soak pay sheet's cancel says "Cancel the play" (`ui/panels.js` :131 `payCancel`; say what
is cancelled for a soak); (5) an effect beat's gear flies to the chain rect (grep `ui/director.js` for the beat's target). Ship what
stands; split the rest. **THEN P16b** (opus · medium): a MOCK (docs/crescendo/mockups/) of J45's chain and priority picture with J43's
possession arrow, for the user to rule on; no code. After P16: P17 (the W1 exit gate + a real-iPhone checklist for the user).

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → P5f2 ✅ (v8.27; 3.2–3.9) → P5f3 ✅ (v8.28; chapter 3 closed) → P12a ✅ (v8.29; SPXALLYPUMP, a tie, shipped on) → P12b ✅ (c4a0abd; witness honest, never fired 231 -> 123; P12 closed, no AI choice idle) → P13a ✅ (79d2d92; MATCHUPS at v8.29, weakest pilot Blaze, starved) → P13b ✅ (v8.30; SPXSTARVE, Bravo 107 -> 131) → P13c ✅ (d71806a: MATCHUPS at v8.30; Sharp starves less) → P13d ✅ (v8.31: SPXDRLIVE, Sigil plans at 4; Viserai over-blocks 33 -> 21) → P13e ✅ (v8.32: SPXDRCUT + SPXDRREST, Lyath over-blocks 28 -> 24; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34: 17 heroes planned or named gaps) → T5a ✅ (v8.35: the Review, by count) → T5b ✅ (v8.36: ranked by price; T5 closed) → P15 ✅ (v8.37: the Tutorial leads; 8 -> 7 taps, coach on) → **P16a** → P16b → P17 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 114 — CEO session_013xG9x8G5NH6S1meZanXEm9, 2026-12-14, at v8.35)

**MODEL: opus · EFFORT: high · NOW: T5b — the review ranks turns by what a choice cost, not by a count.**

**DONE (handoff 114): T5a, v8.35.** A tutorial's result pad has **Review the game** (`ui/flow.js` Result, `data-b="review"`), opening
`ui/review.js` (new, `DawnUIReview`): `moments(rec)` re-deals `session.replay()` and replays it; a CHOICE = seat 0 holds the move
(`waitingOn`), no cost pending (`pendingOf`), `moves` > 1. `scan` asks `DawnSparring.explain(state, 0, {search:true})` per choice through
the worker (`ui/worker/ai.js` new `{t:"explain"}`; main-thread fallback); a diff = `!same(you, coach)` (`moveKey` drops from:hand and
target:hero). `pick` = the 3 turns with the MOST differing choices (earlier on a tie), in turn order, each with its first diff, the
coach's why and both hands. `sparring.js` exports `lineOf` as **`moveLine`** (`lineOf`, `norm`, `same` collide with ui/engine names:
`test/ui-sync.test.js`). New `test/tutorial-review.test.js` (6; 5 sabotages caught); `test/ui-ai-worker.test.js` +1 (explain). The
tutorial drive's first game now plays `TUT_LOOP("stray")` (every 6th choice another legal move) and checks the sheet: PASS Chromium +
WebKit, 393x852 (3 turns / 1 turn listed). Gate 5353 tests, 0 fail, 5 skipped; scenes, fairness 0; chaos 289 games 0 findings. No rules or AI change. Server v8.35, livecheck ALL PASS. The flaky "defend tip never showed" did not recur (4 drives).

**NOW — T5b (opus · high; an AI-eval read, UI-side):** "differed most" by VALUE. At each differing choice, score both moves with the
search's own numbers: `laCands` (engine/sparring.js :1867) lists the candidates, `laEval` (:1922) / `laSearch` (:1957) score them from
`laMask`'s view (never a hidden card); expose ONE reader (e.g. `sparring.costOf(g, seat, a, b)` -> the search's value gap, `null` when
either move is outside its candidates) and send it from the worker with the explain answer. `ui/review.js` `pickTurns` (:109) ranks by
the summed gap (count as the tie-break), and the sheet says it plainly ("the call kept N more life / card" only if the number means
that; else "the coach rated its move higher"). Drill: a known-bad move (block with every card when no block is needed) outranks a
near-tie. Keep p95 per choice inside the phone bound (CLAUDE.md: Sharp p95 < 150 ms). If the value is not honest to say, ship the
count with a "why this turn" line and record why. After T5: P15 (the first five minutes lead a new player into the tutorial) → P16 → P17.
## HANDOFF — START HERE (POLISH FIRST, HANDOFF 113 — CEO session_013xG9xA73SsBQLccvHpae8K, 2026-12-14, at v8.34)

**MODEL: opus · EFFORT: high · NOW: T5 — the post-game review (the Coach's Review, built for the tutorial first).**

**DONE (handoff 113): T4b, v8.34.** `ui/tips.js` `PLANS` now has Fai (SPXCONDGA 431 -> 464 of 768), Gravy (SPXGRAVE 61 -> 79 of 288,
SPXBOOTS 132 -> 154, SPXCROWN 154 -> 165), Iyslander (TAKE2, RXPLAN, STARVE), Kayo (TAKE2), Prism (SPXPUT 170 -> 307), Viserai
(TAKE2, RXLIVE). **Lyath and Viserai Between Worlds are honest gaps** (in the `honest gaps):` comment). `test/tutorial-primer.test.js`
`T4A = HEROES` (all 17). Gate 5346 tests, 0 fail, 5 skipped; scenes, fairness 0; drive: lyath/iyslander/viserai tutorial pass on
Chromium + WebKit EXCEPT a flaky "the defend tip never showed" (Iyslander, 1 browser per run, alternating; the primer assertions pass
and the step is a game-timing one: look at it if T5 touches the tutorial flow). No engine change. Server v8.34, livecheck ALL PASS.

**NOW — T5 (opus · high; a design step):** read `docs/TUTORIAL.md` §7 (:91) and `ALPHA-TIMELINE.md` T5 (:157) first. A **Review** button
after the result screen's line (tutorial only): the game's own record (`session.replay()`, `ui/app.js` :328), the three turns where
the player's play and the Sharp line (`sparring.explain`/`act` from the turn's position) differed most, in plain words, both hands
shown (the game is over, so HIDDEN-HANDS allows it); worker `ui/worker/ai.js` keeps the phone responsive. If it is bigger than one
thread, ship the part that stands alone (the replay + "turn where you differed", no ranking) and split the rest. Drive it at 393x852.
After T5: P15 (the first five minutes lead a new player into the tutorial) → P16 → P17.


## HANDOFF — START HERE (POLISH FIRST, HANDOFF 112 — CEO session_013xG9x9nnLg5aB638VyMvf9, 2026-12-14, at v8.33)

**MODEL: sonnet · EFFORT: medium · NOW: T4b — hero primers and mnemonics, the other eight heroes (fai … viseraibw).**

**DONE (handoff 112): T4a, v8.33.** `ui/tips.js` `PLANS` (just below `PRIMER_GAP`) + `plan(hero)`; `Primer` renders the
lines as `ul.plan` and the mnemonic as `.tut-mn` (`data-b="primer-mn"`; never `.mn`: that is the menu sheet's class);
`ui/app.js` passes `plan`/`mn` from `TP.plan(tutHero)`. The bar: a policy that MEASURED +5 wins of 192 or more on the hero's
own seat; evidence comment above every line. Arakni 2 lines, Blaze 3, Bravo 3, Dash 1, Dorinthea 2, Enigma 3; **Azalea,
Boltyn, Briar: honest gaps** (listed in the `honest gaps):` comment, which the drill reads; no mnemonic). New
`test/tutorial-primer.test.js` (4 drills; sabotaged 3 ways); `tools/ui-flow-drive.js` checks the primer's plan (TUT_HERO=<key>
picks the hero; default viserai = the gap). Gate 5346 tests, 0 fail, 5 skipped; scenes, fairness 0; drive Chromium + WebKit
(viserai and bravo). No engine change. Server v8.33, livecheck ALL PASS.

**NOW — T4b (sonnet · medium; UI data only, no engine — CEO default, the plan's table says opus):** add `PLANS` entries
for fai, gravy, iyslander, kayo, lyath, prism, viserai, viseraibw, same bar and voice as T4a; a hero below the bar joins the
`honest gaps):` comment as `key (best: …)` on one line. Evidence already found (grep `engine/sparring.js` for `<Hero> \d+ ->`,
CHANGELOG.md for SPXSTARVE): **Kayo** SPXTAKE2 272 -> 293 (sparring.js :216; STRATEGY.md S2 round 2: 579 -> 613 of 768);
**Iyslander** SPXTAKE2 163 -> 197, SPXRXPLAN 68 -> 82 (:668), SPXSTARVE 86 -> 94 (CHANGELOG v8.30), the cloak pay 287 -> 308
of 768 (:2167); **Viserai** SPXTAKE2 166 -> 182, SPXRXLIVE 85 -> 90 (:793), SPXRXPLAN 87 -> 90 (below the bar); **Lyath**
SPXDRREST 45 -> 45 (tie) and takeUpTo=1 lost: likely a gap; **Prism** SPXPUMPSHORT 151 -> 153 (below): likely a gap;
**Fai** 114 -> 113: check the rest; **Gravy, Viserai Between Worlds**: grep. Then `test/tutorial-primer.test.js`'s `T4A` list
becomes all 17 (`HEROES`), drive `TUT_HERO=iyslander node tools/ui-flow-drive.js --only modes --mode tutorial` (+ default),
gate, ship v8.34 (server deploy: APP_VER moves). After T4b: T5 (the post-game review; ALPHA-TIMELINE.md PART 5).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 111 — CEO session_013xG9x8CuMqKqumxXG1T3Jh, 2026-12-14, at v8.32)

**MODEL: opus · EFFORT: medium · NOW: T4a — hero primers and mnemonics, the first nine heroes (arakni … enigma).**

**DONE (handoff 111): P13e, v8.32 (SPXDRCUT + SPXDRREST); P13 closed.** `judge.drCoverNow` carries `cut` (`drCut`, judge.js
just above `drDefPlan`: an unconditional top-level `atkMinus`, Drag Down's -3{p}); `sparring.js`'s `drCover` (defPlan + cut,
just above `nextBlocker`) is the one figure RXPLAN and rxFit read. Cut alone changed no decision (Drag Down's cut <= takeUpTo
3, so the takeUpTo rule already held), so a second rule, **SPXDRREST**: the leak a payable reaction LEAVES is weighed like any
small hit (rest <= takeUpTo and the best hand card cannot stop the rest -> the hand stays home). Probe (Lyath, 15 foes, 2
seeds, 60 games; `probes/overblock.js`, now reads `R=<checkout>/` from env): over-blocks 28 -> 24, non-lethal 5 -> 1.
**A/B 12 seeds, 192 games a seat: Lyath 45 -> 45, Viserai 86 -> 86, Enigma 125 -> 125 (game for game: take-two seats);
0/0/0 every arm; a tie, shipped on (CEO default).** Only Lyath's deck holds Drag Down. Gate: 5342 tests, 0 fail after re-anchoring `test/freepick.test.js`'s Sigil of Silphidae leg 2 -> "2e" (the policy moved leg 2's game), 5 skipped; scenes, fairness, chaos 0; ladder 816 games 0/0/0. Server v8.32, livecheck ALL PASS.

**NOW — T4a (opus · medium; ALPHA-TIMELINE.md PART 5, the T4a/b row):** the tutorial primer's plan line and mnemonic for
arakni, azalea, blaze, boltyn, bravo, briar, dash, dorinthea, enigma (T4b: the other eight). Spec: `docs/TUTORIAL.md` §2
(:29-41: plan line, mnemonic slot that never renders empty, first line "It knows your deck as well as you do."). Code:
`ui/tips.js:171-186` (`PRIMER_LEAD`, `PRIMER_GAP`, `Primer` reads `p.plan`; add the mnemonic line), `ui/app.js:264`
(passes NO `plan` today: wire it from a per-hero table). Sources, per hero: `STRATEGY.md` "## Per hero" (:59) and "## S2"
(:44), the shipped SPX gates' MEASURED comments in `engine/sparring.js` (e.g. SPXTAKE2 seats, SPXPITCH3 on Dash,
SPXSTARVE), MATCHUPS.md. Rule: each line keeps its evidence in a source comment beside it (policy, seeds, win delta); a
hero with no validated heuristic gets its precon's printed plan only (honest gap). Player text follows the feed-voice
rules (no ids/fields/versions; `test/feedvoice`/`noopvoice`). Drill the table (every hero has a plan or the gap line;
no empty mnemonic); drive `tools/ui-flow-drive.js --only modes --mode tutorial` at 393x852 (Chromium + WebKit). Ship v8.33.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 110 — CEO session_013xG9xA1UaGz8wQiwJZcjdv, 2026-12-14, at v8.31)

**MODEL: opus · EFFORT: high · NOW: P13e — Lyath over-blocks beside Drag Down: count a defence reaction's -N{p} as cover; A/B Lyath's seat 12 seeds.**

**DONE (handoff 110): P13d, v8.31 (SPXDRLIVE).** Asked the engine (probe: `probes/overblock.js` on THIS branch; `node
probes/overblock.js <hero> <foe,foe,...> <seeds> [n examples]`, run from the main checkout; it buckets every over-block
by the `explain` key of each declared card). Viserai, 15 foes, 2 seeds: 33 over-blocks; 19 were a last defence reaction
cast into a leak of 1, and 17 of those held a **Sigil of Suffering** (prints 3, deals its own arcane, so defends for 4)
that `SPXRXPLAN` read at 3. Fix: `judge.drCoverNow` now carries `defPlan` (`drDefPlan`, engine/judge.js just below
`drCoverNow` ~:2370: `E.defendValue` with the card's own self-met `arcDealt` gate); `nextBlocker` reads it behind
`SPXDRLIVE` (engine/sparring.js ~:669). Over-blocks 33 -> 21 (the rest: 13 lethal/reach by design, 2 gear `wallOf` <
live wall). **A/B, Viserai's seat 12 seeds: 85 -> 86 (a tie), 0/0/0 both arms; shipped on (CEO default).** Gate: 5337 tests 0 fail 5 skipped, ladder 816 games 0/0/0, chaos 0; the gate also surfaced a ui-announce drill blind spot,
fixed (effect descriptor keeps its named source as `src`). Server v8.31, livecheck ALL PASS.

**NOW — P13e (opus · high; AI policy A/B):** the Lyath probe (60 games) found 28 over-blocks: 19 lethal/reach (by
design), and the clean bug: Lyath declares Power Play + Wee Wrecking Ball (2+2) against 6, then casts **Drag Down**
(def 0, "When this defends an attack, the attack gets -3{p}", fx op `["atkMinus",3]`), which makes both redundant.
`drCoverNow` lists Drag Down at def 0, so `SPXRXPLAN` (sparring.js ~:660-672) never plans around it. Teach `drDefPlan`
(or a sibling `cutPlan` field) the reaction's unconditional `atkMinus` (a top-level op; the judge reads it, the AI reads
no text), and let RXPLAN test `defPlan + cut >= leak`; check the reaction step's `rxFit` (sparring.js ~:795, `num(x.c,
"def") >= leak`) reads the same cover. Gate `SPX<NAME>`, A/B Lyath's seat 12 seeds (`SPX<GATE>=none node tools/tourney.js
lyath '' 12` vs `=lyath`, from a worktree snapshot, both arms in parallel ~10 min), the full ladder, ship v8.32. Drill:
extend `test/rxplan.test.js` (pattern: `H.card("Drag Down", <pitch>)`). After P13e, P13 can close: run order goes to T4a.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 109 — CEO session_013xG9xAg72ZWw8NiC9Gfn3S, 2026-12-14, at v8.30)

**MODEL: opus · EFFORT: high · NOW: P13d — Viserai (the Warmonger/Steady seat) over-blocks: one measured fix, A/B at 12 seeds on its own seat.**

**DONE (handoff 109): P13c, MATCHUPS.md at v8.30 (d71806a on main; docs release, no APP_VER; 816 games).** Pilot table, Steady 3 seeds:
over-blocks/g Viserai **0.9** (win 41%, hits holding 5.3), Lyath 0.5 (23%), Bravo/Dorinthea/Boltyn 0.3-0.4; starved/g Blaze 1.8 (was
worst; 38% win, 8 lethal under-blocks), Bravo 1.5, Dash 1.2, Iyslander 1.1. PILOT verdicts name Viserai as loser with 10 over-blocks
vs Kayo and **16 vs Dorinthea** (100% cells); Dorinthea over Lyath 9. Weakest by win is Boltyn (11%) but its cells read DECK, not pilot.
**Sharp cross-check (1 seed, 116 games; `matchups.js blaze,bravo,iyslander,lyath '' 1 --sharp`, whole grid shown): Sharp starves LESS
than Steady** (Blaze 0.7 vs 1.8, Bravo 0.5 vs 1.5, Iyslander 0.5 vs 1.1) and over-blocks ~0 on Viserai (0.0), so `laBlockSearch`
needs no starve fix; the over-block is a STEADY-seat policy gap. Dash starves 1.4 under Sharp (1.2 Steady) with 0 reactions: a deck
shape, noted, not scheduled. One Sharp seed is noisy (2 games a cell).

**NOW — P13d (opus · high; AI policy A/B):** read `nextBlocker` (engine/sparring.js :584, the `spare`/`takeUpTo`/`handBlockers`
caps ~:625-640) and ask the ENGINE why Viserai over-blocks: probe with an `observe` hook on `selfplay.play` at `defend`/reaction close,
as P13b did (over-block = a declared hand card could have stayed home and the wall still stops the link; `tools/matchups.js` header
has the exact measure). Likely causes to test, not assume: the lethal branch (`threat` from `foeReach`) counting reach that never
lands; arcane-heavy Viserai (27/71 combat/arcane) blocking combat it need not. Gate the fix `SPX<NAME>` (on for all), A/B Viserai's
seat 12 seeds (`SPX<GATE>=none node tools/tourney.js viserai '' 12` vs on, worktree snapshot, `xargs -P4`), then the full ladder
(0/0/0) and `npm test`. If Viserai is clean, take Lyath (0.5/g; `spare` rule H21b was written for it). Ship v8.31 (APP_VER, server deploy).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 108 — CEO session_013xG9xAj29xwQzhjHJm9f2H, 2026-12-14, at v8.30)

**MODEL: sonnet · EFFORT: medium · NOW: P13c — MATCHUPS.md at v8.30 plus the Sharp cross-check; name the next weakest pilot.**

**DONE (handoff 108): P13b, v8.30 LIVE (5aaa2a5; server v8.30).** ASKED THE ENGINE: Blaze's starved turns were NOT
`pitchPick`'s order (0-7 of 50 could have paid under another pitch). They began from a hand of two cards that cannot pay
for each other, left by the block the turn before (of 541 Blaze blocks, 132 killed a payable hand; 78 had an equal-defence
card to give up instead; Bravo 48/147, Iyslander 49/102). FIX: `sparring.nextBlocker` (~:650) breaks a defence tie toward
the card whose absence leaves a payable hand (`liveWithout`, just above `affordableWithin`), gate `SPXSTARVE` (on for all).
A/B each hero's own seat, 12 seeds, 192 games, none -> on: **Bravo 107 -> 131 (all 12 seeds up)**, Iyslander 86 -> 94,
Blaze 70 -> 75; 0/0/0 every arm. Ladder 816 games 0/0/0; tests 5330/0/5. Drill `test/starveblock.test.js`. Three self-play
pins re-routed and re-pinned (explain.test.js reasons, speccensus's freeze leg -> "fz3-1-0", ui-table T6 seed "7").
**Sharp is NOT yet checked:** `laBlockSearch` (sparring.js ~:2060) seeds from `nextBlocker` but scores block sets itself,
and the score does not see next-turn payability, so the Circuit may not get the fix.

**NOW — P13c (sonnet · medium; tools and docs only, no engine change):** `node tools/matchups.js '' '' 3 --write` (Steady,
1088 games, background, one blocking wait) and `node tools/matchups.js blaze,bravo,iyslander,lyath '' 1 --sharp` (the
Sharp cross-check: does Sharp starve less than Steady on these seats?). Commit MATCHUPS.md (docs release, no APP_VER).
Write P13d's handoff from it: the weakest pilot now (Lyath was next: 23% win, over-blocks 0.5/g, hits holding 2.4) and
its biggest misplay kind, with file:line pointers; if Sharp still starves on Blaze/Bravo, P13d may be "teach
`laBlockSearch`'s score the next turn's payability" instead (opus · high, A/B under `--sharp`). How the probe was done:
an `observe` hook on `selfplay.play` at `defend` actions, testing the kept hand with the `liveWithout` rule.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 107 — CEO session_013xG9xAK2WvGqc2nMqtEJ5V, 2026-12-14, at v8.29)

**MODEL: opus · EFFORT: high · NOW: P13b — one measured fix for Blaze, Firemind's pitch starvation (sparring.js `pitchPick`, ~:254).**

**DONE (handoff 107): P13a, 79d2d92 on main (MATCHUPS.md only; docs release, no APP_VER, no server change).** v8.29, 1088 games, 0/0/0.
**The pilot in MATCHUPS is STEADY, not Sharp** (header: "the rule AI (Steady) in both seats"); `--sharp` is a flag (~1 s a game, whole grid ~5 min,
-> MATCHUPS-SHARP.md). P13 fixes ship to Steady's policy but check the Sharp cross-check before claiming a pilot fix reaches players
(the Circuit plays Sharp). **Verdicts over the lopsided cells: PILOT 30 · DECK 58 · VARIANCE 6.**
**Losing with a PILOT verdict, by hero (count, mean misplays/game over the winner's):** Blaze 8 (+2.7) · Bravo 4 (+2.8) · Lyath 4 (+2.1) ·
Iyslander 4 (+1.6) · Viserai 2 · Viserai BW 2 · Fai 2 · Dash 1 · Prism 1 · Arakni 1 · Dorinthea 1. Win rates: Lyath 23%, Viserai BW 30%,
Blaze 32%, Arakni 37%, Gravy 38%, Viserai 40% (Kayo 81% top).
**The weakest pilot is Blaze (32% win; 8 PILOT losses; starved 2.3/g, the highest on the grid, with Bravo 2.0; lethal under-blocks 10, the most).**
Its biggest misplay kind is **STARVED** (the turn ends with an action point and a non-blue action card in hand, and `judge.moves` has no
`play`: it cannot pay — `tools/matchups.js:148-152`). Losses show starved 8-36 a cell (Kayo over Blaze: 36). The function that decides the
payment is `pitchPick` (engine/sparring.js:254): it pitches the HIGHEST pitch first, in as few cards as possible, so an early cheap play
can pitch the card a later play needed; the order of plays (what `act` starts the turn with) is the other half. Blaze also leaves
Cindering Foresight 45% idle of 611 draws (MATCHUPS "unplayed" list). Second target: Bravo (starved 2.0/g, +2.8 misplays), then Lyath
(over-blocks 0.5/g, hits holding 2.4).

**NOW — P13b (opus · high):** gate it `SPXSTARVE` (a new gate; grep `SPX` in sparring.js for the pattern), A/B Blaze's seat at 3 seeds
(6-12 if unresolved) with `SPX<GATE>=none node tools/tourney.js blaze '' 12` vs `=blaze` from a worktree snapshot, ladder 0/0/0, and ask
the engine (not this note) why the hand starves before choosing the fix: replay a starved Blaze turn from `observeGame`'s `onUnder`
hook. If the A/B is unresolved, record it in this file and move to Bravo. A fix ships as v8.30 (APP_VER, DEPLOYED.json).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 105 — CEO session_013xG9xCHHA2GWoR5uC48QS4, 2026-12-14, at v8.29)

**MODEL: sonnet · EFFORT: medium · NOW: P12b — make the witness honest about go again and abilities (tools/witness.js only), regenerate WITNESS.md, list the AI's real blind spots for P12c.**

**DONE (handoff 105): P12a, v8.29 LIVE.** The AI uses Cutty Shark's "Once per Turn Action - {r}: Your next ally attack this
turn gets +1{p}. Go again" (0 uses before: `judge.arenaUseful` skips any permanent that also prints an attack). New reader
judge.js `allyPumpFirst` (next to `arenaUseful`), asked in sparring.js `offence` right after `offenceBase`, gate
`SPXALLYPUMP` (on for all seats), CALL_WHY `allyPump`. Counted: 32 uses in 48 Gravy games (305 ally attacks); Sharp kept all.
A/B Gravy's seat, `none` vs `gravy`: seeds 0-11 71 -> 69, 12-23 74 -> 76 = 145 -> 145 of 384, a tie, 0/0/0 both arms.
**Shipped on as a tie: CEO default, user may overrule** (the AI plays the card as printed; nothing measured got worse).
New `test/allypump.test.js` (2 drills; 3 sabotages caught). Gate: 5329 tests 0 fail 5 skipped; scenes + fairness clean;
play 816 games 0/0/0; chaos clean; server v406 stamped v8.29; livecheck ALL PASS.
**Learned:** (1) WITNESS.md's "NEVER FIRED: <card>: Go again (ga)" is the witness's blind spot, not the AI's: 91 of 91
printed "Go again" lines read never, because printed go again is `fx.ga` (a flag), never an op the tap sees. (2) An ability
activated by "bp"+uid / "gp"+uid is not credited to its card (`cardByUid` finds no such uid). (3) `subGate` reads env at
LOAD: a drill cannot toggle an SPX gate mid-test; check `<GATE>=none` from the command line. (4) `reduce` answers
`error: null` on success (use `!r.error` under node:assert/strict). (5) WITNESS.md is stale (generated at v7.97).

**NOW — P12b (sonnet · medium; tools only, no engine/parser/AI/server code):** tools/witness.js. (a) :100-105 the
`activate` attribution: strip a /^(bp|gp)/ prefix and credit the permanent or gear piece it names (`cardByUid` :60).
(b) :117-131 `judgeCard`: a clause's kinds come from `P.classifyClause`; "Go again" is kind `ga`, which only tapped ops
(:40 `buf.push`) can count. Credit `ga` to a card each time it is played, or its ability activated, when its parse says
the go again is printed and unconditional (`P.fxParse(c).ga === true`; for an ability line, the powCard's `kw`). A
conditional go again (High Tide, "if ... this gets go again") stays op-counted. Drill it in test/witness.test.js
(sabotage: drop the credit, see it fail). Then `node tools/witness.js '' '' 1 --write` (~15-20 min for every pair: run it in
the background, one blocking wait) and commit WITNESS.md + witness.json. Ship as a docs/tools release only if the page did
not change (no APP_VER bump needed when no page/engine file moved; CEO default). Then write the P12c list in the
handoff: the NEVER FIRED clauses that are the AI's CHOICES (an activation, a mode, a target), skipping conditions.
**THEN P12c (opus · high):** the first real blind spot from that list: reader in judge.js, gated SPX, A/B, ladder.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 104 — CEO session_013xG9x9hXaktJn2QUuiDmZt, 2026-12-14, at v8.28)

**MODEL: opus · EFFORT: high · NOW: P12a — the AI's first blind spot: Cutty Shark's "+1{p} to your next ally attack. Go again" (never fired), one SPX gate, A/B'd.**

**DONE (handoff 104): P5f3, v8.28 LIVE. Chapter 3 closed** (3.10-3.16: 33 GAP -> 0; ch 3 now 86 guarded / 22 ledger / 0 GAP).
Quotes at: invariants.js `CR_ZONES` (3.10.1-3.16.1 defs, terms 3.11.3/3.15.2), game.js `slotOf` (3.10.2a/3.12.2a/3.16.2a),
build.js `applyPick` (3.10.2/3.12.2/3.16.2) + the loadout (3.x.3), judge.js `newMatch`'s `hero:` (3.11.2/3.11.4/3.11.5), the stack
push (3.15.3/3.15.4) and `resolveLayer` (3.15.5/3.15.6), priority.js `queueEmpty` (3.15.7/3.15.7e). Two new invariant warns,
`BOARD-NON-PERMANENT` (3.13.2) and `PITCH-NOT-OWNED` (3.14.2): 0 hits in 816 games + chaos; invariants.js now loads types.js.
New stated record `attack-queue-never-filled` (3.15.7a-d/f). New `test/cr3c.test.js` (8 drills); 9 sabotages caught.
**RULING (user, 2026-12-14): "Topsy turvy I think both players should be affected".** `topsy-turvy-flips-every-deck` open -> stated;
no play change (the engine already flipped both decks). Ledger: 110 records, 66 stated, 1 open (`simultaneous-ko-seat-zero-first`).
Pins: crindex 641 / 544 guarded / 94 drill-only. Gate: 5327 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games
0/0/0; chaos 289 games clean; server v404 stamped v8.28; livecheck ALL PASS.
**Learned:** a held action resolves AT ONCE unless the other seat can answer (`someoneCanRespond`): a stack drill must give the
foe an instant and resources. Instants and reactions never rest on the stack (`instant-speed-plays-resolve-on-play`), so a
two-layer stack only exists if a drill builds it (copy the held layer with a new card: cr3c's last drill).

**NOW — P12a (opus · high):** WITNESS.md:734 — Gravy's Cutty Shark, Quick Clip prints "Once per Turn Action - {r}: Your next
ally attack this turn gets +1{p}. Go again"; the AI activates its attack (111 times) but never this. Start: sparring.js ~714-722
(`arenaPump`, asks `J.arenaUseful(g, seat, {kinds: ["pump"]})`): find why Cutty's ability is not a "pump" `arenaUseful` offers
(grep `arenaUseful` in judge.js), make the policy (go again is the point: worth {r} when an ally attack follows), gate it
(`SPX<GATE>`, the SPXTAKE2 pattern), A/B Gravy's seat at 3 seeds (6-12 if unresolved), then the ladder (0/0/0). Rerun
`node tools/witness.js` and confirm the clause fires. THEN P12b: the next never-fired clause the AI could choose (WITNESS.md
per hero; most of the 231 are conditions, e.g. Kayo's 6{p} discards, which are not choices: skip those).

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 101 — CEO session_013xG9xC7odyvQ6Pexghfc4D, 2026-12-14, at v8.25)

**MODEL: opus · EFFORT: high · NOW: P5f — CR gaps, chapter 3 section 0 (zones: general; 31 GAPs). Chapter 3 has 96: split P5f 3.0 / P5f2 3.1–3.9 / P5f3 3.10–3.16.**

**DONE (handoff 101): P5e2, v8.25 LIVE. Chapter 2 closed** (41 GAP -> 0). One fix: CR 2.15.6a lists Demi-Hero as a TYPE; types.js
had it in SUBTYPES (the six Agents had no type; the type-line fallback read "Demi-Hero" as Hero) — now in `CARD_TYPES` before Hero.
Quotes at: cards.js `mapDbCard` (2.8.2/2.8.4/2.9.2/2.12.1-3), judge.js `paySum` (2.8.1), effects.js `basePowOf` (2.9.2a),
`effPowerNow` (2.9.1/2.9.3), Fealty grant (2.11.5) and reprieve `if(sp.spare)` (2.12.3b); types.js `CARD_TYPES` (2.15.x),
`PERMANENT_SUBTYPES` (2.10.x), `known` (2.11.2/2.11.3/2.14.1a); parser.js `CLASS_TALENT_WORDS` (2.11.6b), `selfRe` (2.12.3a),
Cosmo (2.15.5); build.js `buildSide` (2.11.1), `agentsOf` (2.13.1-3a). New `test/cr2b.test.js` (6 drills); numbers added to drills in
cr1d (payment), basepow, fealty x2, cr1 (card-pool). Stated: `unmodified-pitch-and-subtypes`, `ability-layer-types`, `agents-read-by-type-not-trait`.
Pins: approx 105 records, 61 stated; crindex 553 / 467 guarded / 83 drill-only. Seven sabotages caught.
Gate: 5298 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0/0/0; chaos clean; server v398 stamped v8.25; livecheck ALL PASS.
**Learned:** the pool prints a subtype the CR lists nowhere: Disease (the three pox tokens) — cr2b's `UNLISTED`. The inserter is
`$SP/insert.js` + a `sites.json` of {file, anchor, heading, rules} (14 sites in one call; rebuild it: wrap at 118, quotes from
`data/cr.js` rows, `/* HEADING` then `   CR n (verbatim): "…"` with 6-space continuation, ` */` on the last line, inserted before
the anchor's line at its indent). A sabotage runner (`$SP/sabotage.js`: [file, unique anchor, replacement, test]) did 7 in one call.

**NOW — P5f (opus · high):** `sed -n "/^## Chapter 3/,/^## Chapter 4/p" CR-COVERAGE.md` → 3.0's GAPs: 3.0.1/3.0.1a (the 15 zones —
view.js `ZONES` ~104, invariants.js `LIST_ZONES` ~41 and `census` ~58), 3.0.2 (each player's own zones: sides.js `makeSide`),
3.0.3/3.0.3a/3.0.4e (public/private — view.js `hiddenFrom` ~184, `CARRIERS` ~88; HIDDEN-HANDS.md), 3.0.5/3.0.5a/b (the arena =
arms…weapon zones: game.js `slotOf` ~72, sides' `gear`/`board`), 3.0.7/3.0.7a/b (a moved object is a new object: prompts.js
`moveCards` ~1224, effects.js `sweepArena` ~10985; tokens cease to exist), 3.0.8/3.0.8a (private→public reveal), 3.0.10a–c,
3.0.11/3.0.12/3.0.12a (clear = owner's graveyard), 3.0.13 (unowned zone refs), 3.0.14/3.0.14a–e (sub-cards: soul? `under`?
grep "under" — likely a stated record). Same recipe: inserter, drills in a new `test/cr3a.test.js` (cr2b's `step`/`walk`/`one`),
stated records + probes (approx.test.js record pin ~311, stated pin ~388), `node tools/cr-census.js` + `node tools/crindex.js`,
re-pin test/crindex.test.js ~190, sabotage runner. THEN P5f2 (3.1–3.9), P5f3 (3.10–3.16), then P12.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 100 — CEO session_013xG9xCDGoPXVVZcHkxmTm6, 2026-12-14, at v8.24)

**MODEL: opus · EFFORT: high · NOW: P5e2 — CR gaps, chapter 2 sections 8 to 15 (pitch, power, subtypes, supertypes, text box, traits, type box, types; 41 GAPs).**

**DONE (handoff 100): P5e, v8.24 LIVE.** CR 2.0–2.7: 47 GAP -> 0 (chapter 2: 88 -> 41). No play change. Quotes at: cards.js
`mapDbCard` (2.0.1/2.0.2/2.0.5/2.2.1/2.2.2/2.4.2/2.5.2/2.7.2/2.7.4), its `cx` (2.2.2a) and `buildMaps` byNP (2.7.1); parser.js
`COLOR_PITCH` (2.1.1/2.1.2), `effCost` (2.2.4/2.2.4a), `qualMatches` costLe (2.2.4b) and named (2.7.5), `parseHeroPower`'s pips
(2.2.3/2.2.5/2.7.3/2.7.3b); build.js `boardPow` (2.0.1a); judge.js `defValueNow` (2.0.3/2.0.3a/2.3.1/2.3.3), `drawTo` (2.4.1/2.4.3);
effects.js `foeGearDef` (2.0.3c/2.0.3d), the `life` op (2.5.3d); game.js `isAlly` (2.5.1/2.5.1a), `damageAlly` (2.5.3a/2.5.3b/2.5.3g).
New `test/cr2a.test.js` (10 drills; `probe()` builds a synthetic card, `real` is the pinned pool minus tokens); Oysten's drill
in allies.test.js names 2.5.3g. Stated records: `color-read-from-pitch`, `property-change-words`, `metatypes-and-monikers-outside-the-table`.
Pins: approx records 102, stated 58; crindex 515 / 433 guarded / 79 drill-only. Seven sabotages caught.
Gate: 5289 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean; server v396 stamped v8.24; livecheck ALL PASS (release commits up to 5aa9de9).
**Learned:** the inserter (`$SP/insert.js` pattern: a SITES list of {file, unique anchor, heading, rule numbers}; quotes are
pulled from `data/cr.js`, so they are verbatim by construction; inserted before the anchor's line at its indent) did 16 sites
in one call — rebuild it from this description. A probe's regex over type lines must look where the rule says the word is
printed (a moniker check over the whole line caught "Light" and "Shadow"); "your hero's soul" and "the defending hero's soul"
are not monikers.

**NOW — P5e2 (opus · high):** `sed -n "/^## Chapter 2/,/^## Chapter 3/p" CR-COVERAGE.md` → 2.8 (4: pitch — parser `COLOR_PITCH`
~109, pitching: judge.js `paySum` ~3535), 2.9 (4: power — effects.js `basePowOf` ~12446 and `effPowerNow` ~3933, 2.9.2a a (c)
power: grep `"\*"` in build.js for the Agents' life), 2.10 (8: subtypes — types.js `SUBTYPES`/`PERMANENT_SUBTYPES` ~85; 2.10.6a's
functional list vs the pool), 2.11 (6: supertypes — test/cr1.test.js's `SUPERS` drill ~98 already reads 2.11.6a/b), 2.12 (5: text
box, self-reference "this" — parser `fxParse`; 2.12.3b a created token named in text), 2.13 (5: traits — the pool's only trait is
Agents of Chaos: build.js `agentsOf` ~149), 2.14.1a (Generic = no supertype), 2.15 (8: types — types.js `CARD_TYPES` ~74,
`cardType` ~132; 2.15.4a an activated ability layer's types: build.js `boardPow`'s `tt: "Arena Ability"`). Same recipe as P5e: the
inserter, drills in a new `test/cr2b.test.js` (copy cr2a's `probe`/`real`), stated records + probes (approx.test.js record pin
~307, stated pin ~383), `node tools/cr-census.js` + `node tools/crindex.js`, re-pin test/crindex.test.js ~175, sabotage
(replace-run-restore). THEN P5f (chapter 3, zones).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 99 — CEO session_013xG9xCDGoPXVVZcHkxmTm6, 2026-12-14, at v8.23)

**MODEL: opus · EFFORT: high · NOW: P5e — CR gaps, chapter 2 sections 0 to 7 (properties: general, color, cost, defense, intellect, life, metatype, name; 47 GAPs).**

**DONE (handoff 99): P5d3, v8.23 LIVE.** CR 1.12–1.15: 51 GAP -> 0; **chapter 1 has no GAP left.** One play fix (CR 1.13.2b):
the `ap` op (effects.js ~2023) grants no action point off its player's action phase (other seat's turn, start or end phase);
no pool card reached it. New `test/cr1d.test.js` (6 drills: symbols read as properties; assets gained, AP only in the action
phase; a payment short / exact / past its need; a Chi pays a resource cost; a cost of 0 opens no payment; a declared X rides
on its layer `decl._x` until it resolves). Renamed: lyath, walkinmyshoes, iceeternal x3, arakni x2, chi x3, cosmo, carrion.
Engine quotes: effects.js (`halveN`, X mint, gaining assets, powCtr), judge.js (X ceiling floor, xval legality, `HELD_DECL`,
payConfirm legality, `doPayConfirm`, cost-0 door, discard effect-cost), parser.js (`PER_COUNT` symbols, `chiFloating`,
`pitchExcessWhy`), sides.js (assets), build.js (Agents' life *), game.js (counters). Ledger (stated): `costs-the-pool-never-mixes`,
`counters-never-diametric`. Pins: approx records 99, stated 55; crindex 472 / 397 guarded / 72 drill-only. Gate: 5276 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean; server v394 stamped v8.23; livecheck ALL PASS (release commits up to 901a89c).
**Learned:** the AP for an action card is spent when it RESOLVES, not at play (a held card on the stack still shows `ap` 1) —
recorded in `costs-the-pool-never-mixes` (CR 1.14.2f); a played card resolves at once unless the other seat could answer, so a
drill that inspects the stack gives that seat an instant and resources (cr1d's `holds`). The inserter script (scratchpad, not
in repo) took 17 sites in one call; it supports an `inside` mode for anchors inside an existing comment.

**NOW — P5e (opus · high):** `sed -n "/^## Chapter 2/,/^## Chapter 3/p" CR-COVERAGE.md` → 2.0 (10: properties, numeric base vs
modified, 2.0.3c no negative value — grep `Math.max(0` at judge.js `defValueNow` ~3912 / `linkNow`, 2.0.3d counters), 2.1 (3:
color vs pitch), 2.2 (8: cost — `judge.handNow` ~3399, parser `effCost`/`costTaxes`; 2.2.4b "refers to the unmodified cost"),
2.3 (2: defense), 2.4 (3: intellect — draw-up in `effects.beginEndPhase`), 2.5 (7: life, living-card, ally life), 2.6 (6:
metatypes — hero/talent locks, `types.js` ~74), 2.7 (8: names and monikers — grep the parser's name matcher). Same recipe as
P5d3: inserter script over `data/cr.js`, drills in a new `test/cr2a.test.js` (copy cr1d's helpers; `holds` for stack checks)
or renames; stated records + probes (approx.test.js record pin ~307, stated pin ~383); `node tools/cr-census.js` +
`node tools/crindex.js`, re-pin test/crindex.test.js ~170; a sabotage script (replace-run-restore). THEN P5e2 (2.8–2.15, 41), P5f (ch 3).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 98 — CEO session_013xG9x96DojRCv6NgTQjt4C, 2026-12-14, at v8.22)

**MODEL: opus · EFFORT: high · NOW: P5d3 — CR gaps, chapter 1 sections 12 to 15 (numbers, assets, costs, counters; 51 GAPs, chapter 1's last).**

**DONE (handoff 98): P5d2, v8.22 LIVE (comments, drills, ledger; no play change).** CR 1.8–1.11: 47 GAP -> 0 (chapter 1: 98 -> 51).
New `test/cr1c.test.js` (4 drills: a resolving draw acts for the seat controlling its source, played on seat 1's turn; the player
who plays regains priority, passes hand it across, both passing resolves and the turn-player gains it; an illegal action returns
the SAME state object and an unpaid play is abandoned by `payCancel` with nothing spent; a hero at 0 life loses with priority null).
Existing drills renamed to their rules: priority.test (1.11.1–1.11.4a), paytoll Winter's Bite (1.8.4b, 1.8.3a), latecond Short
Shrift (1.8.4), defstatic no-defence (1.8.7, 1.8.7a) and Blade Beckoner (1.8.4c), takecensus Boulder Drop (1.8.6), costtax Brand
(1.8.10). Engine citations: effects.js (`execute`, `payOr`, `pumped`, `victimPick`, `defendValue`), parser.js (unless-pay reader,
Wax On while-reader, Draconic next attack), judge.js (`reduceBody`'s refusal, `winCheck`, `holdPlay`'s `P.give`), priority.js
(`give`, `pass`). Ledger (stated): `effect-forms-the-pool-lacks`, `events-the-pool-never-splits`, `state-actions-asked-where-they-happen`.
Pins: approx records 97, stated 53; crindex 421 / 354 guarded / 64 drill-only. Gate: 5268 tests 0 fail 5 skipped; scenes 179; fairness clean; play 816 games 0 refusals/violations/stalls; chaos clean; server v392 stamped v8.22; livecheck ALL PASS (release commits up to e8dd363).
**Learned:** a script that inserts the quotes (read `data/cr.js`, assert each anchor unique, refuse a `*/` in the text) did all 13 sites
in one call (scratchpad only; it is not in the repo); four sabotages via a replace-run-restore script, one call. In approx.test.js `P` is priority.js and `PR` is the parser.

**NOW — P5d3 (opus · high):** `sed -n "/^## Chapter 1/,/^## Chapter 2/p" CR-COVERAGE.md` → 1.12 (19: integers, rounding — effects.js
~9912 `Math.ceil(x / 2)`; X — judge.js `doXval` ~5539; the symbols {d}{i}{h}{p}{r}{c}{t}{u} — parser.js's symbol readers), 1.13
(11: assets — action points `ap`, resources `res`, life, chi; 1.13.2b no action point off your action phase), 1.14 (17: costs — judge.js
`paySum` ~3500, `doPaySel` ~4985, `doPayConfirm` ~5011, `doPayCancel` ~4990; pitch only on demand 1.14.3b; effect-costs = the
`pending` costs, CLAUDE.md "A COST is a pending"), 1.15 (4: counters; 1.15.4 diametric counters — grep the counter adder first).
Same recipe as P5d2: write a small inserter script (anchor → comment block, quotes read from `data/cr.js`), drills in a new `test/cr1d.test.js` (copy cr1c's helpers,
all of them: the table helper spans two lines past the H.state call) or a rename of a drill that drives it; stated records +
probes (approx.test.js record pin ~307, stated pin ~381); `node tools/cr-census.js` + `node tools/crindex.js`, re-pin
test/crindex.test.js ~170. Chi: check the pool first (13 hits for "chi" in data/pool.js, maybe substrings). THEN P5e (ch 2, 92), P5f (ch 3, 96).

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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 95 — CEO session_013xG9xAXPQo2PX2iBEu8RtF, 2026-12-13, at v8.19 + 7453f24)

**MODEL: opus · EFFORT: high · NOW: P5c — CR gaps, chapter 1 part 1 (CR 1.0–1.4, 59 GAPs).**

**DONE (handoff 95): P11, on main as 7453f24 (scenes only, NO release: APP_VER stays v8.19, server untouched). P6–P11 CLOSED.**
Probed every NEVER FIRED line of boltyn (12) and lyath (18): NONE misbehaved. Eight scenes: boltyn.js +4 ("if you've charged" on
Raydn / Valiant Thrust / Courageous Steelhand; Take Flight charges a yellow, goes again, opens Duty Bound Blitz; Beaming Bravado +1
only for yellow; Flat Trackers / Garland / Edict go again), lyath.js +4 (five go-agains incl. Stand Strong with Act of Glory; Mocking
Blow +4 after Villainous Pose's boo, not after Sadistic Scowl; Short Shrift and Wee Wrecking Ball pumped then crush; Power Play from
arsenal; Blade Beckoner Plating vs a weapon). Cited only: Unity pieces + Springboard (dorinthea.js), Blade Beckoner Helm, Titan's Fist,
Goons (bravo.js), Walk in My Shoes. Three sabotages caught (charged, booed, pumped). `c.drive` now settles a charge cost from
`o.charge` (uids; other optional costs declined). Cold judge (sonnet): PASS. Gate: 5249 tests 0 fail 5 skipped (after splitting one
scene's observation: `test/scenes.test.js` wants >= 2 checks a scene), fairness clean, scenes 179.

**NOW — P5c (opus · high):** CR 1.0–1.4 GAPs (`sed -n "/^## Chapter 1/,/^## Chapter 2/p" CR-COVERAGE.md | grep -E "^\| *1\.[0-4]\b"`),
the P5a/P5b recipe (grep QUEUE-ARCHIVE.md "HANDOFF 83"): for each rule, the engine obeys it (cite it in the source comment that does
+ a drill), approximates it (a `tools/approx.js` record, verbatim quote), or it is a definition no code needs (a named not-relevant
reason in `tools/cr-census.js`, if it offers one). Regenerate CR-COVERAGE.md; 1.0–1.4 GAP -> 0. A real bug found = a release.
THEN P5d (CR 1.5–1.15, 139 GAPs; split it if it won't fit), P5e (ch 2, 92), P5f (ch 3, 96).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 92 — CEO session_013xG9xASrK7bt8hbjqR1e2s, 2026-12-13, at v8.18)

**MODEL: opus · EFFORT: medium · NOW: P9 — every card, every line: gravy, fai, briar (the P8 recipe), plus Mournful Casket.**

**DONE (handoff 92): S2 round 2b, SHIPPED as v8.18.** Two knob gates, on the MEASURED seats only (`engine/sparring.js`: `seatGate`
reads an SPX gate whose unset value is a seat list; `seatCfg` is the ONE place a seat's knobs are settled, read by `actBase` and
Sharp's `laBlockSets`; a caller's own knob still wins, so `tools/s2probe.js knob:` arms still work). **SPXPITCH3** (maxPitch 3): Dash
only, 187 -> 232 of 384 (seeds 0-23); it lost on every other seat (Kayo -37, Bravo -20 of 192). **SPXTAKE2** (takeUpTo 2): Iyslander
+34, Bravo +25, Enigma +24, Kayo +21, Dorinthea +20, Blaze +18, Viserai +16 of 384; both 12-seed halves gained on every one; Lyath
-17, Azalea -11, Dash -8 left out. New CALL_WHY `blockTight` (a hit of 3 blocked by a take-2 seat). Ledger rows VALIDATED
(`tools/strategy.js` S2). Drills: `test/seatknobs.test.js` (sabotaged three ways). Ladder 816 games 0/0/0 stalls, chaos clean.
**Also fixed:** Disable's crush named the foe's FACE-DOWN arsenal card in the feed (`engine/effects.js` `foeArsBottom`; the feed-leak
drill caught it once the new blocks re-routed a game). Fixtures re-seeded: T6 (`test/ui-table.test.js` "6"), the phantasm tip
(`test/tutorial-tips.test.js` "t3benigma2"), the reason census pin (`test/explain.test.js`). NOT rerun: STRATEGY.md (the report
prints the ledger; rerun it in any S2 thread). Not measured: Sharp's phone bound with the new knobs (Sharp's blocks ask `seatCfg`).

**NOW — P9 (opus · medium):** gravy, fai, briar (the P8 recipe: WITNESS.md NEVER FIRED per hero; `swing`/`cast`/`table` from the top
of `tools/scenes/viserai.js` or `arakni.js`, `drive` (pay sheets) from `iyslander.js`). Carried into P9: **Mournful Casket** "If an ally
has been put into your graveyard this turn, this gets +1{d}" answers false in `defCondMet` (`allyDied`): pass `turn` in `defendValue`'s
opts from its callers (`grep -n "defendValue(" engine/effects.js engine/judge.js`) and compare `_gy`. End with the cold JUDGE (sonnet).
**The P8 judge's leftovers** (small scenes, any thread): Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its
action-phase destroy, Malefic Incantation at 0 verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P8 ✅ (v8.17) → S2 round 2 ✅ (probe f6933d9, ladder v8.18) → **P9** → P10 → P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 91 — CEO session_013xG9xAriWY7RGGbB4tjhd3, 2026-12-13, at v8.17)

**MODEL: opus · EFFORT: high · NOW: S2 round 2b — turn the two seat wins into SPX gates and take them through the ladder. Then P9.**

**DONE (handoff 91): S2 round 2's probe, SHIPPED to main as f6933d9** (tools + report only; no APP_VER bump, no server change: nothing the
page loads moved). New `tools/s2probe.js` (header = manual): one seat changed (a `DEFAULTS` knob handed to the hero's `act`, or an SPX gate
`none` vs `<hero>`), every foe, both orders; prints each feature's shift; |shift| >= 0.2 = MOVES. `strategy.js`'s `observeGame` takes an `act`.
Ledger (`tools/strategy.js` S2, round 2 rows; a new verdict "seat win", drilled + sabotaged in `test/strategy.test.js`):
Prism reactions held: no gate moves it (she holds Angelic Wrath with no Herald, Lay Low, Figment of Hope) → tried. Lyath took/link:
`takeUpTo=1` moves it but wins 23 → 8 of 64 → tried. **Kayo `takeUpTo=2`: 579 → 613 of 768 (seat win). Dash `maxPitch=3`: 387 → 470 of
768 (seat win, the biggest AI gain S2 has seen).** Gate 5215 / 0 / 5. STRATEGY.md rerun (v8.17, 544 games, 0 faults).

**NOW — S2 round 2b (opus · high):** the knobs are `DEFAULTS.maxPitch` (`engine/sparring.js:100`) and `DEFAULTS.takeUpTo` (`:96`, read at
`:609` and `:633`). Reproduce first: `node tools/s2probe.js dash knob:maxPitch=3 24` (~2 min). Then ask whether it is a DASH finding or a
global one: `node tools/s2probe.js <h> knob:maxPitch=3 6` for every hero (`xargs -P4`, ~1 min each). Build ONE gate per knob in the CLAUDE.md
way (`subGate("SPXPITCH3")`, `SPXTAKE2`: unset = on, `none` = off, a hero list = those seats) that raises the knob on the gated seats only
(`cfg(o)` merges at `actBase` `:1459`; the gate needs `g`+`seat`, so set it inside `actBase` after `cfg`, not in DEFAULTS). A/B per seat
with `tools/tourney.js` (12 seeds; 6–12 more if unresolved), keep only the seats that win, then the full ladder (`npm run play '' '' 3`,
0 refusals/violations/stalls) and chaos. Ship with a `CALL_WHY` key and the ledger row VALIDATED (MEASURED comment beside the code).
Watch: `maxPitch` also feeds `canAfford` (`:122`), `arsenalPayable` and `arenaUseful`; Dash's block share fell 87% → 67% (the hand goes
into the attack), so check the phone bound if Sharp is on (`tools/` perf drive) and Kayo's attacks/turn (−0.13).
**P9 (next, opus · medium):** gravy, fai, briar (the P8 recipe: WITNESS.md NEVER FIRED per hero; `swing`/`cast`/`table` from the top of
`tools/scenes/viserai.js` or `arakni.js`, `drive` (pay sheets) from `iyslander.js`). Carried into P9: **Mournful Casket** "If an ally has been
put into your graveyard this turn, this gets +1{d}" answers false in `defCondMet` (`allyDied`): pass `turn` in `defendValue`'s opts from its
callers (`grep -n "defendValue(" engine/effects.js engine/judge.js`) and compare `_gy`. **The P8 judge's leftovers** (small scenes, any
thread): Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its action-phase destroy, Malefic Incantation at 0
verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P8 ✅ (v8.17) → S2 round 2 probe ✅ (f6933d9) → **S2 round 2b (the ladder)** → P9 → P10 → P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 90 — CEO session_013xG9xBsvDAL5CSYSpUJvUy, 2026-12-13, at v8.17)

**MODEL: opus · EFFORT: high · NOW: S2 round 2 — probe that a mechanism MOVES its feature (~30 games) before any policy; A/B only a mover. Then P9.**

**DONE (handoff 90): P8 for viserai, iyslander and arakni, SHIPPED v8.17** (server v8.17 deployed, DEPLOYED.json committed; livecheck ALL PASS).
**Bug fixed:** On the Horizon's "When this defends, look at the top card of your deck" never fired: the parser left the look in the
PLAY-time ops of a Block (never played). An ungated "when this defends" payload on a card never played (Block/Equipment) now rides
`fx.onDef` (parser.js, `r.onDef`; opt-in key) and `effects.defendsTriggers` runs it at the defender's seat; Drag Down (a defense
reaction printing the same trigger) keeps its -3{p} on the play: the scene's control. **Scenes:** viserai.js +3, iyslander.js +4,
arakni.js +2, each sabotaged and caught; cold judge (Sonnet): every value right; 2 gaps closed (Cold Snap's freeze, the Chelicera).
Moved pins: `test/fxcensus.test.js` (`onDef`), `test/witness.test.js` (seed 8199 → 8269,
same shape; sabotaged `abPayCeiling`, caught). Gate: 5215 pass / 0 fail / 5 skipped; scenes 155/155; fairness clean; chaos 0; ladder 816 games 0 refusals/violations/stalls.

**NOW — S2 round 2 (opus · high):** the ledger is `tools/strategy.js:182` (`S2`, round 1: two Azalea policies, both noise); the report is
`STRATEGY.md:44`. Round 1's lesson: a policy that does not move its own feature cannot move wins. So FIRST a probe, ~30 games per arm with the
gate on and off, reading only the feature: candidates Prism "reactions held", Kayo / Lyath "took/link", Dash "blue pitch" (`STRATEGY.md`
"Per hero" lists each feature's effect size). Only a gate that moves its feature gets the A/B (CLAUDE.md "The AI": SPX gate per seat, 3 seeds,
6–12 if unresolved, then the full ladder). Record every probe in `S2` (verdict "tried" or "VALIDATED"), rerun the report. A probe with no
mover is a result: ship the ledger and the report, no policy. The `tools/s2probe.js` idea below is the tool for it if one is needed.
**P9 (next, opus · medium):** gravy, fai, briar (the P8 recipe: WITNESS.md NEVER FIRED per hero; `swing`/`cast`/`table` from the top of
`tools/scenes/viserai.js` or `arakni.js`, `drive` (pay sheets) from `iyslander.js`). Carried into P9: **Mournful Casket** "If an ally has been
put into your graveyard this turn, this gets +1{d}" answers false in `defCondMet` (`allyDied`): pass `turn` in `defendValue`'s opts from its
callers (`grep -n "defendValue(" engine/effects.js engine/judge.js`) and compare `_gy`. **The P8 judge's leftovers** (small scenes, any
thread): Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its action-phase destroy, Malefic Incantation at 0
verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P7b ✅ (v8.16) → P8 ✅ (v8.17) → **S2 (round 2)** → P9 → P10 → P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 89 — CEO session_013xG9x8xTUZkUzz7PddByHW, 2026-12-13, at v8.16)

**MODEL: opus · EFFORT: medium · NOW: P8, every card, every line, for viserai, iyslander and arakni (the P7b recipe). Then S2 round 2.**

**DONE (handoff 89): P7b for dorinthea, SHIPPED v8.16** (server v8.16 deployed, DEPLOYED.json committed; livecheck ALL PASS). **Bug fixed (CR 8.3.10):** Temper wore
a piece at its block and destroyed it at 0, so a live +1{d} never held it up: Gauntlets/Helm of Unity with a hand card, Basalt
Boots beside a Surge, Stonewall Impasse after a won clash. Now `effects.temperHold(side, piece, handDefenders)` (`defendValue`
at base 0, no weapon, no attacker) is `game.gearBlockApply`'s 2nd arg at all three walls (judge `strike` via `wallTally`'s
`holds`, the trainer's wall, `fileWall`); drilled in test/game.test.js; CR-INDEX 288 rules / 253 guarded. Mournful Casket
still answers false (the P9 note below). **Scenes:** dorinthea.js +9 (13), each sabotaged and caught; cold judge (Sonnet): every
value right, its five gaps closed in the 9th scene. Gate: 5206 pass / 0 fail / 5 skipped; scenes 146/146; fairness clean; chaos 0; ladder 816 games 0 refusals/violations/stalls.

**NOW — P8 (opus · medium):** WITNESS.md `:87` iyslander (10 NEVER FIRED), `:137` viserai (14), `:525` arakni (13). Already driven,
so only CITE: Blade Beckoner Boots/Gauntlets/Helm (blaze.js, bravo.js), Look Tuff + Wounded Bull + Blossom of Spring + Malefic
Incantation (blaze.js / viseraibw.js), Nullrune Gloves (kayo.js), Trot Along (dorinthea.js). To DRIVE: the go-again lines (read
`ap` after resolution: `cast` in dorinthea.js), Viserai's "if you've played or created an aura this turn" trio (Hit the High
Notes +2, Runerager Swarm go again, Shrill of Skullform +3: with and without an aura), Sigil of Suffering +1{d} after arcane,
On the Horizon's look, Ice Eternal fused, Stir the Aetherwinds "instead"; Arakni's Mark of the Huntsman on a marked hero, and the
dagger / stealth reactions (Scar Tissue, Spike with Bloodrot, Stains of the Redback, Two Sides to the Blade both modes) — each on a
legal target and refused on a wrong one. Copy `gear`/`swing`/`cast`/`table` from the top of `tools/scenes/dorinthea.js` (`swing`
answers a modal sheet and a pick). Sabotage: a tiny script that swaps one exact engine line, ran
`node tools/scenes.js <hero>`, restored (assert the anchor is unique). A new CR quote in the engine moves `test/crindex.test.js`'s
pins: rerun `npm run crindex` and pin the new counts with a comment. Then the cold judge (Sonnet), gate, ship v8.17.
**P9 note (Gravy, carried from 88):** Mournful Casket "If an ally has been put into your graveyard this turn, this gets +1{d}"
answers false in `defCondMet` (`allyDied`): a side holds no turn number. Pass `turn` in `defendValue`'s opts from its callers
(`grep -n "defendValue(" engine/effects.js engine/judge.js`) and compare `_gy`; `temperHold` will then hold it up too.
RUN ORDER: … P7 ✅ (v8.15) → P7b ✅ (v8.16) → **P8** → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**S2 round 2 (from handoff 87):** before writing a policy, probe in ~30 games that the mechanism MOVES THE FEATURE; candidates:
Prism "reactions held", Kayo / Lyath "took/link", Dash "blue pitch". The S2 ledger is in `tools/strategy.js`.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 88 — CEO session_013xG9x87wiVrXunSAxjYfR7, 2026-12-13, at v8.15)

**MODEL: opus · EFFORT: medium · NOW: P7b, every card, every line, for dorinthea (the P6 recipe). Then P8.**

**DONE (handoff 88): P7 for kayo + bravo, SHIPPED v8.15** (server fn v378, livecheck ALL PASS). **Bug fixed:** Basalt Boots
(Bravo's own legs) never got "+1{d} if you control a Seismic Surge": the line parses into `conds` with a `defBuff` op, and
`effects.defendValue` read only `defSelf`. Now `defCondMet(cond, defSide)` reads a defender's own condition off its
CONTROLLER; the Surge test is one helper, `controlsSeismic`, used by both askers. **Found, not fixed (Gravy's P9):** Mournful
Casket "If an ally has been put into your graveyard this turn, this gets +1{d}" has the same shape (`allyDied`) and still answers
false in `defCondMet`: a side holds no turn number; pass `turn` in `defendValue`'s opts from its 5 callers (`effects.js` ~6889,
~9496, ~9508; `judge.js` ~3737, ~3751, ~3865, ~5812) and compare `_gy`. **Scenes:** kayo.js +7, bravo.js +7 (14), each sabotaged
and caught; a cold judge (Sonnet) found every value right and five gaps, all closed. Gate: 5195 pass / 0 fail / 5 skipped;
scenes 137/137; fairness clean; ladder 816 games 0 refusals/violations/stalls; chaos 0.

**NOW — P7b (opus · medium):** dorinthea (WITNESS.md `:349`, 21 NEVER FIRED + Nullrune Gloves). Scenes go in
`tools/scenes/dorinthea.js` (218 lines; it has its own `swing` at `:22`). Copy the `swing(c, n, A, blocks, react)` helper
from `tools/scenes/bravo.js` (top of file; `react` plays an attack reaction in the reaction step) and `gear`. Already driven
elsewhere, so only cite: Blossom of Spring (viseraibw.js), Nullrune Gloves (kayo.js), Dawnblade's second-hit counter (check
blaze.js; drive the end-phase wipe `wipePowIfIdle` here). Mostly go-again lines (read `ap` after the link) and weapon pumps
(Out for Blood, Overpower + its Reprise +6 "instead", Stroke of Foresight, Ironsong Response's Reprise, Agile Engagement on a
Warrior attack and NOT on another class, Run Through on a sword only, Nip at the Heels on base 3 or less); Gauntlets/Helm of
Unity with a hand card (`defSelfMet` "withHandDefender"); Springboard Somersault from arsenal; Scar for a Scar behind on life.
Sabotage helper that worked: a script that swaps one exact engine line, runs `node tools/scenes.js <hero>`, restores
(anchors must be unique; a +1 threshold sabotage cannot bite a 7+ hit). Then the cold judge, gate, ship v8.16.
RUN ORDER: … P6 ✅ (v8.14) → S2 round 1 (tried, no ship) → P7 ✅ (kayo + bravo, v8.15) → **P7b** → P8 → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**S2 round 2 (from handoff 87):** before writing a policy, probe in ~30 games that the mechanism MOVES THE FEATURE; candidates:
Prism "reactions held", Kayo / Lyath "took/link", Dash "blue pitch". The S2 ledger is in `tools/strategy.js`.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 87 — CEO session_013xG9xCYp3ccwYDdQCfzShV, 2026-12-13, at v8.14)

**MODEL: opus · EFFORT: medium · NOW: P7, every card, every line, for kayo, bravo and dorinthea (ALPHA-TIMELINE.md's P6–P11 row; the P6 recipe). Then P8.**

**DONE (handoff 87): S2 round 1, TRIED, NOT SHIPPED (no release; live stays v8.14).** Azalea's "arsenal plays" (d +2.09) became two
policies, each A/B'd on her seat at 48 seeds (768 games per arm, `TOURNEY_S0` chunks, `xargs -P4`, ~2 min): SPXARSKEEP (a payment
keeps the attack the arsenal step would store) 445 -> 446; SPXLOADFIRST (Death Dealer loads an empty arsenal first) 445 -> 437. Both
noise, 0 refusals/violations/stalls. LOADFIRST moved its mechanism (loads 51 -> 83 of 84 chances) and NOT the feature (arsenal plays
0.97/turn both ways): the feature is an outcome of winning. Code on commit `bdb6e27` (branch claude/upbeat-faraday-jlkbt6), reverted.
On main: `tools/strategy.js` gains the **S2 ledger** (`S2` array, printed as its own STRATEGY.md section, pinned by
`test/strategy.test.js`); STRATEGY.md regenerated at v8.14; LESSONS.md "S2 round 1". **S2 round 2 rule:** before writing a policy,
probe in ~30 games (an `observe` hook on `selfplay.play`) that the mechanism MOVES THE FEATURE; only then A/B for wins. Round 2's
candidates: Prism "reactions held" (-1.25), Kayo / Lyath "took/link" (a defence read), Dash "blue pitch" (`pitchPick` already pitches
highest first, so probe what else starves blues).

**NOW — P7 (opus · medium):** the P6 recipe, for kayo, bravo, dorinthea (WITNESS.md: kayo `:43` 9 findings, bravo `:230` 18,
dorinthea `:349` 22; regenerate the witness first ONLY if it is cheap: `node tools/witness.js '' '' 1 --write` is slow). Scenes go in
`tools/scenes/kayo.js` (277 lines), `bravo.js` (219), `dorinthea.js` (218): force every NEVER FIRED line and every GEAR NEVER USED
piece, and drive each hero's own ability. Copy `settle` from `tools/scenes/prism.js` (stop when `!pend && !stack.length`). Sabotage
each in the engine and see it fail. A line that CANNOT fire is a bug to fix (P6 found Seven Sin Nebula's gate). Then a cold judge
(subagent, `model: sonnet`, a small brief: the scene files + the witness lines). Gate per CLAUDE.md, then ship v8.15. Too big for one
thread: ship kayo + bravo, split dorinthea into P7b.
RUN ORDER: … P6 ✅ (v8.14) → S2 round 1 (tried, no ship) → **P7** → P8 → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 86 — CEO session_013xG9x87drcxjqZy6RJbbcn, 2026-12-13, at v8.14)

**MODEL: opus · EFFORT: high · NOW: S2 round 1, deeper strategy: make ONE of STRATEGY.md's strongest candidates an SPX policy, A/B it, ship it only if it wins. Then P7.**

**DONE (handoff 86, v8.14 live): P6, viseraibw + blaze + prism, every never-fired line forced.** ONE REAL BUG FIXED: Seven Sin Nebula
could never attack (its gate "if you've played a card from a banished zone this turn" was parsed as `playedNamed` = a card NAMED
"card from a banished zone"); now `activateIf.kind "banPlayed"` (`parser.js`, above the `playedNamed` reader) answered off `hist.banPlay`
(`effects.activateIfOk`, `ACT_IF_KINDS`; census pin in `test/condcensus.test.js`). Scenes: `tools/scenes/viseraibw.js` (6, new),
`prism.js` (4, new), `blaze.js` (+6 = 8): every NEVER FIRED witness line (mostly go again, a flag the witness never counts as an op:
read off the action point), the two GEAR NEVER USED pieces (Nebula, Olde Leather Boots, Iris of Reality), and all three heroes' own
abilities DRIVEN. Each sabotaged in the engine and caught. Cold judge (Sonnet): every `want` correct; its REWORK (Blaze's ability only
inspected; Pull from Beyond's blue case) is done. Its leftover coverage asks (not values), for a later pass: Nebula's {t}, Malefic's verse
tick and death, Opt 2's look, Guardwell, Spellvoid, the Herald search's decline / non-Herald / outside-action-phase paths (all in
`test/figment.test.js` already). Gate: 5185 tests, 0 fail, 5 skipped; scenes 122/0 (+16 since); fairness 0; play 816 games 0/0/0;
chaos clean. Server v8.14 (fn v376). WITNESS.md NOT regenerated (`node tools/witness.js '' '' 1 --write`, slow): Nebula should now show use.
**LESSON for P7–P11:** a scene's settle loop must stop when nothing is in flight (`!pend && !stack.length`); passing on an open chain
ends the turn and resets the action points you meant to read. Copy `settle` from `tools/scenes/prism.js`.

**NOW — S2 round 1 (opus · high):** ALPHA-TIMELINE.md's S2 row. Pick the strongest candidate in `STRATEGY.md:12–43` that a policy can
act on (most are "attacks/turn": e.g. Dash +2.70, Boltyn +2.46; Azalea "arsenal plays" +2.30), read its hero's section (`STRATEGY.md:44`
on), and write it as ONE SPX-gated policy in `engine/sparring.js` (the gate pattern: `envOf` at `sparring.js:1743`, the gate list near
`:136–205`). It reads judge readers only, never card text. Measure per CLAUDE.md "The AI": A/B the hero's seat at 3 seeds
(`SPX<GATE>=none node tools/tourney.js <hero> '' 12` vs `=<hero>`, `xargs -P4`), 6–12 if unresolved; then the full ladder
(`npm run play '' '' 3`: 0 refusals/violations/stalls). A win gets a `CALL_WHY` line and goes into STRATEGY.md as VALIDATED with its
numbers; a loss is recorded there as tried (one line) and S2 round 2 (after P8) picks the next. THEN: P7 (bravo, dorinthea, kayo;
opus · medium), the same recipe as P6.
RUN ORDER: … P5b3 ✅ (v8.13) → P6 ✅ (v8.14) → **S2** → P7 → P8 → S2 (round 2) → P9 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 85 — CEO session_013xG9x8LfvrdaK5C3ArCE9z, 2026-12-13, at v8.13)

**MODEL: opus · EFFORT: medium · NOW: P6, every card, every line, for viseraibw, blaze and prism (see ALPHA-TIMELINE.md's P6–P11 row). Then S2.**

**DONE (handoff 85, v8.13 live): P5b3, CR 6.6. CR chapter 6 is closed:** `CR-COVERAGE.md` ch 6 20 GAP -> **0** (42 guarded,
48 ledger). No engine behaviour changed. Quotes in `effects.js`: `ctrClock`'s header (6.6.1a, 6.6.5e) and its sweep (6.6.5c),
above `briarLightning` (6.6.1b, 6.6.5d), `intimidateFoe` (6.6.3, 6.6.3a), the Runechant pop's `atkTrigAt` note (6.6.5a), the
`runeOnHit && total>0` hit site (6.6.5b); `judge.js`'s end-phase trigger note (6.6.6b). Drills: `test/cr6.test.js` +2 (13 now;
both sabotaged and caught); existing drills now name their rules (ctrclock's latch and Hyper Driver, dorinthea's second hit,
jab's prevented hit). Records: new `triggers-resolve-in-place` (no triggered-layer; 6.6.1/1c/1d/2/2a/4/5/5f/6/6a), extended
`simultaneous-trigger-order` (6.6.6b). Pins: approx 90->91 (stated 48), crindex 287 / 252 guarded / 32 drill-only.
Gate: 5170 tests, 0 fail, 5 skipped; scenes 107/0; fairness 0. Server v8.13 (fn v374).

**NOW — P6 (opus · medium): three heroes, every card, every line.** viseraibw (2/25 cards in a scene), blaze (2/23), prism
(2/23). There is NO `tools/scenes/viseraibw.js` or `prism.js` yet: copy `tools/scenes/blaze.js`'s shape (`tools/scenes/runner.js`
runs them; `test/scenes.test.js` drills the same file). `WITNESS.md` has a section per hero (`grep -n "^## viseraibw\|^## blaze\|^## prism"
WITNESS.md`) with its NEVER FIRED lines: each of those gets a scene that forces it. Per card: verbatim text (`data/pool.js`) ↔ parsed
ops (`node -e` with `parser.fxParse`) ↔ the witness record. Hero abilities, equipment and tokens included. End with a cold judge
(`Agent`, `model: sonnet`, a small brief: the hero's verbatim text + the scene list → PASS or REWORK). If three heroes run long,
ship one or two and split the rest (CEO default). A release each is fine; one release for the step is cheaper.
RUN ORDER: … P5b3 ✅ (v8.13) → **P6** → S2 → P7 … P11 → P5c–f → P12 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 84 — CEO session_013xG9xA1R7JfEUq4Fsb9C7G, 2026-12-13, at v8.12)

**MODEL: opus · EFFORT: high · NOW: P5b3, the CR gaps of chapter 6's last section (6.6 triggered effects), 20 GAP. Then P6 (see ALPHA-TIMELINE.md).**

**DONE (handoff 84, v8.12 live): P5b2, CR 6.4–6.5.** `CR-COVERAGE.md`: 6.4–6.5 35 GAP -> **0** (ch 6 now 33 guarded, 37 ledger,
20 GAP). No engine behaviour changed. Quotes in `effects.js`: above `preventDamage` (6.4.2/2a/3, 6.5.5/6), its unpreventable
branch (6.4.10h), the shields block (6.4.10i, 6.4.2b, 6.4.4, 6.4.5), the pool (6.4.10j), `arcaneHit`'s general prevention
(6.4.10c), `insteadKinds` (6.4.1, 6.4.6, 6.4.7/7a/7b). Drills: `test/cr6.test.js` +5 (11 now; four sabotages each caught).
Records: new `unpreventable-spares-shields`, `replacement-kinds-the-pool-prints` (grep `since:"v8.12"`); extended
`prevention-target-and-source` (6.4.10d/e), `ward-spend-order` (6.4.10f, 6.5.1–6.5.2b). Pins: approx 88->90 (stated 47), crindex
274 / 242 guarded / 29 drill-only. **Open reading (not a bug, recorded):** a "can't be prevented" hit leaves a one-event shield
waiting; CR 6.4.10h + 6.4.10i might use it up. Only Murkmire Grapnel prints it. Ask the user only if a tester trips on it.

**NOW — P5b3 (opus · high): CR 6.6.** `CR-COVERAGE.md` chapter 6 GAP table (20: 6.6.1–6.6.6b). Leads: trigger limits (6.6.1a,
6.6.5e) = `oncePerTurn`/`weaponUsed` at `judge.js:1781`, `effects.js:4336`, `:6735` and Malefic Incantation's "Once per turn,
when you play"; order (6.6.6b) = EXTEND `simultaneous-trigger-order`'s `cr` (tools/approx.js:146; `judge.js:6103`); delayed
triggers (6.6.3/3a) = Intimidate `effects.js:304`; no retroactive trigger (6.6.2a, 6.6.5a) and a replaced event not triggering
(6.6.5b: a hit fully prevented is no hit, CR 7.5.5, already drilled). Same method: quote verbatim at the site, drive in
`test/cr6.test.js`, sabotage, or a stated record + pool probe (pins `test/approx.test.js` ~:300/~:378, `test/crindex.test.js` ~:148).
**Traps:** a SECTION number in a comment ("CR 6.6") counts as a citation: write "chapter 6". `npm run crindex` AFTER the changelog
(it cites rules too). `named()` in approx.test.js reads the pinned pool's text, so census with it before pinning a list.
RUN ORDER: … P5b ✅ (v8.11) → P5b2 ✅ (v8.12, 6.4–6.5) → **P5b3** → P6 … P11 → P5c–f → P12 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 82 — CEO session_013xG9x8VhfMNvTuH3zhjCC5, 2026-12-13, at v8.10)

**MODEL: opus · EFFORT: high · NOW: P5b, the CR gaps of chapter 6 (effects: discrete, continuous, triggered, replacement, prevention), 81 GAP. Then P6 (see ALPHA-TIMELINE.md).**

**DONE (handoff 82, v8.10 live): P5a, CR chapters 5 + 9.** `CR-COVERAGE.md`: ch 5 53 GAP -> **0** (48 guarded, 30 ledger); ch 9
17 -> **0** (19 guarded, 6 ledger). **One real bug fixed (CR 5.3.4d):** a melded card resolved its LEFT side first; `parser.splitFx`
now runs the right side's ops first (no pool card's outcome changed, the feed order did). Quotes at `judge.js` (doPlay's split/X
blocks, `doAddPay`, the attack-target, `abCostWhy`, the hero-ability `activateIf` gate, `holdPlay`, the defence-reaction wall and the
"where the card went" paragraph), `parser.js` (`weaponCost`, `isSplit`, `splitFx`, Wax On's while-static) and `effects.js` (mark,
`wearMark`, the leave-the-arena header, transcend, the addPay rider, Dorinthea, Arakni's static). Drills: the new `test/cr5.test.js`
(7; sabotaged: meld order, `wearMark`), one new drill in `test/boardcost.test.js` (CR 5.1.8a), and eight titles renamed to name the
rule they drive (iceeternal, dorinthea, actgate, defstatic, arakni, soulbanish, split x2, judge). Eleven stated ledger records with
pool-scan probes (`no-alternative-costs` … `split-card-names-and-pool`; grep `since:"v8.10"` in tools/approx.js). Pins: approx 74->85
(stated 42), crindex 238 rules / 214 guarded / 21 drill-only / prose 0. **Traps met:** an approx probe body must name `pool()` (or
another REACHES token) itself, a helper that calls it does not count (`test/approx.test.js` "every probe reaches"); in approx.test.js
`P` is priority.js, the parser is `PR`; `H.runOps` takes `[["mark", 1]]`-shaped ops and needs `actor` set.

**NOW — P5b (opus · high): CR chapter 6.** `CR-COVERAGE.md:490–581` (81 GAP: 6.1 discrete, 6.2 continuous, 6.3, 6.4 replacement
incl. 6.4.10b–j, 6.5, 6.6; read the section heads in `data/cr.js` first). Same method: quote at the engine site (`effects.js`
`runOps`, `linkPumps`, the `instead` readers `rxPump`, prevention `prevention-is-per-damage-type`), drive it in a new `test/cr6.test.js`
(copy `test/cr5.test.js`'s `table()`/`walk()`/`real()`), or an honest stated ledger record with a pool-scan probe (pins:
`test/approx.test.js` ~:294 record count, ~:372 stated; `test/crindex.test.js` ~:138). Regenerate: `node tools/cr-census.js`, `node
tools/crindex.js`. Chapter 6 is big: if it runs long, ship 6.1–6.3 as P5b and leave 6.4–6.6 as P5b2 (CEO default).
RUN ORDER: … P4b ✅ (v8.09) → P5a ✅ (v8.10) → **P5b** → P6 … P11 → P5c–f → P12 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 81 — CEO session_013xG9xADSf4sRgijohHaHgX, 2026-12-13, at v8.09)

**MODEL: opus · EFFORT: high · NOW: P5a, the CR gaps of chapters 5 and 9 (layers, cards and abilities; twin-cards), 70 GAP. Then P5b (opus · high).**

**DONE (handoff 81, v8.09 live): P4b, CR chapter 7.** `CR-COVERAGE.md` chapter 7: 37 GAP -> **0** (59 guarded, 18 ledger, 5
drill-only, unchanged). **One real bug fixed (CR 7.5.2b):** an attack on an ally that was gone before the damage step still recorded a
5-damage HIT (on-hit, crush, hit counts fired off nothing); `judge.strike` now deals 0 (guard right after `let total`). How the rest was
done: quotes at `judge.js` (the chainCards site in the attack declaration, the proxy `inPlay` line, the spectra clear, `afterDefenders`'
pop, `strike`, `closeChain`, `resolveHeld`), `priority.js` (toReaction/toDamage/toResolution, the pass-walk header) and `effects.js`
(Unity); drills in the new `test/cr7.test.js` (8, a driven chain each; sabotaged: the 7.5.2b guard, the damage step's priority) plus two
renamed (`test/judge.test.js` phantasm pop = 7.2.2d, `test/defstatic.test.js` Unity = 7.0.5e). Five ledger records, all stated, probes
in `test/approx.test.js`: `chain-opens-at-the-attack-step`, `chain-time-words-unrefused` (pins the 4 pool cards), `chain-link-lki-and-
layer-tags`, `no-effect-puts-an-attacker-or-defender`, `one-attack-target-each`. Pins: approx 69->74 (stated 31), crindex 186 rules /
174 guarded / 9 drill-only / prose 0. **Trap met:** a probe's assert MESSAGE naming "CR 7.0.2a" counts as a drill site (drill-only in
crindex); harmless, since the census ranks the ledger first. A `ty` entry reads "Attack Reaction", so test types with a regex.

**NOW — P5a (opus · high): CR chapters 5 + 9.** `CR-COVERAGE.md:484–547` (chapter 5, 53 GAP: declaring method, costs, X, targets
5.1.3–5.1.4, the stack and abilities) and `:958–` (chapter 9, 17 GAP: twin-cards 9.1.4…; check relevance first, the census says the pool
has a Transcend/double-faced card). Same method as P4a/P4b: quote at the engine site (`judge.js` doPlay/commitPlay/`resolveHeld`,
`priority.js`, `parser.js` costs), drive it in a new `test/cr5.test.js` (copy `test/cr7.test.js`'s `table()`/`walk()`), or an honest
ledger record with a pool-scan probe (pins: `test/approx.test.js` ~:294 record count, ~:367 stated; `test/crindex.test.js` ~:138).
Regenerate: `node tools/cr-census.js`, `node tools/crindex.js`. **P5 IS SPLIT (CEO default, user may overrule):** chapters 1–3, 5, 6, 9
hold 537 GAPs, about ten threads at this pace. Order: P5a ch 5 + 9 (70) → P5b ch 6, effects (81) → then P6–P11 (every card); chapters
1–3 (386 GAP, mostly definitions: concepts, properties, zones) move after P11 as P5c–P5f, so the card sweep is not starved.
RUN ORDER: … P4a ✅ (v8.08) → P4b ✅ (v8.09) → **P5a** → P5b → P6 … P11 → P5c–f → P12 …
## HANDOFF — START HERE (POLISH FIRST, HANDOFF 80 — CEO session_013xG9xCdogDJV2RaiaN352H, 2026-12-12, at v8.08)

**MODEL: opus · EFFORT: high · NOW: P4b, the CR gaps of chapter 7, combat (`ALPHA-TIMELINE.md:181`). Then P5 (opus · high).**

**DONE (handoff 80, v8.08 live): P4a, CR chapter 4.** `CR-COVERAGE.md` chapter 4: 40 GAP -> **0** (36 guarded, 25 ledger, 1
cited-only: 4.3.1, 2 drill-only: 4.1.5/4.1.5a, cited in `engine/lobby.js` BOARDC but the scanner did not count it; cheap to look at).
How it was done: each rule quoted at the engine site that does it (`judge.js` newMatch header + winCheck + `legalBody`'s over refusal +
stalemateCheck's idle line + the turn walk's `toPhase`; `priority.js` PHASES/endTurn; `build.js` applyPick; `game.js` parseDeck;
`view.js` slots; `lobby.js` BOARDC) and driven by the new `test/cr4.test.js` (7 drills, sabotaged 3 ways) or an existing drill renamed to
name the rule (`test/stalemate.test.js` 4.5.4d/e, `test/lobby.test.js` sealed boards). Five ledger records (`tools/approx.js`, probes
in `test/approx.test.js`): `simultaneous-ko-seat-zero-first` (**OPEN**, CR 4.5.4a: winCheck reads seat 0 first; the fix crosses the
server's result path), `no-agreed-draw`, `unprinted-game-procedures` (pool scan: extra turn, start of the game, wins the game, is a draw),
`inventory-outside-the-game` (the pool's two Levia cards read it; no precon lists them), `one-game-two-seats`. Pins moved: approx 64->69
(stated 26, open 1), crindex 157 rules / 147 guarded / 6 drill-only. **Traps met:** a section pointer ("CR 4.1") or a rule cited in code
with no drill turns crindex's UNGUARDED set red, so cite only what a drill drives; a comment list "CR a, b and c" counts only the first
number unless each follows "CR " in one comma list ("CR 4.1.4b, 4.1.5, 4.1.5a" works). Comments only: no rule changed for a player.

**NOW — P4b (opus · high): CR chapter 7 gaps.** `CR-COVERAGE.md:640–689` (chapter 7: 32 guarded, 8 ledger, 5 drill-only, **37 GAP**,
the table from :648). Same method as P4a: quote at the engine site (combat: `engine/judge.js` declare/defend/damage, `engine/priority.js`
steps :66 STEPS and `advance`), drive it in a new `test/cr7.test.js` (copy `test/cr4.test.js`'s `table()`), or an honest ledger record
with a probe (bump the pins in `test/approx.test.js` ~:292/:366/:425 and `test/crindex.test.js` ~:138). Regenerate with `node
tools/cr-census.js` and `node tools/crindex.js`. Many chapter 7 GAPs are the combat chain as a zone (7.0.2…): `g.chain`/`chainOpen`.
RUN ORDER: … J57 ✅ (v8.07) → P4a ✅ (v8.08) → **P4b** → P5 → P6 → S2 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 79 — CEO session_013xG9xCPs2UDpXyv5cBG1Si, 2026-12-12, at v8.07)

**MODEL: opus · EFFORT: high · NOW: P4a, the CR gaps of chapter 4, game structure (`ALPHA-TIMELINE.md:181`, split here). Then P4b, chapter 7 (opus · high).**

**DONE (handoff 79, v8.07 live): J57, autosave.** A single-player game (AI, tutorial, Daily, campaign) writes its recipe (`replay()`
plus its ctx) to ONE slot, `dawnblade.crescendo.save`, after every accepted step (`ui/session.js` `SAVE_KEY`/`readSave`/`writeSave`/
`clearSave`, the surface's `save(ctx)`; called from the table's `onStep` in `ui/app.js` TableScreen). The title offers **Resume**
(`ui/flow.js` Title, `data-b="resume"`; Single player stays beside it; a server seat still wins the slot). `openLocal({resume: rec})`
re-deals and re-applies every action through `judge.reduce`; a refused save throws, the app clears it and says so (screen "fail").
Game over (concede too) clears it. **CEO defaults (user may overrule):** one slot (a new game overwrites it at its first step); a
resumed tutorial restarts its tips and skips the primer; the scoresheet (pad) and log restart at the resume. Drill `test/autosave.test.js`
(+2, sabotaged twice); drive `tools/ui-autosave-drive.js` (new, 393x852, Chromium + WebKit: ALL PASS). Gate 5102 pass · 0 fail · 5
skipped; scenes 0 exit; fairness clean; ui-flow-drive 215 PASS (one "lean, no relay" Chromium miss, PASS alone: a flake), ui-drive exit 0, ui-chaos CLEAN, livecheck ALL PASS.

**NOW — P4a (opus · high): CR chapter 4 gaps.** `CR-COVERAGE.md:476–528` (chapter 4: 15 guarded, 8 ledger, **40 GAP**, listed from
:484). Many GAPs are definitions the engine obeys unnamed: for each, either cite it where the engine does it (+ a drill that asks the
engine), or an honest `tools/approx.js` entry, or ask the user (the verbatim quote in the repo). Regenerate with `node tools/cr-census.js`
(and `tools/crindex.js`; `test/crindex.test.js` pins the counts). End of turn / end phase: `effects.beginEndPhase`; phases:
`engine/priority.js`. P4b (chapter 7, `CR-COVERAGE.md:687–736`, 37 GAP from :695) is the next thread, same model.
RUN ORDER: … S1 ✅ (v8.06) → J57 ✅ (v8.07) → **P4a** → P4b → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 78 — CEO session_013xG9x96yh78FkaSAgC2cCV, 2026-12-12, at v8.06)

**MODEL: opus · EFFORT: medium · NOW: J57, autosave a single-player game after each move (`ALPHA-TIMELINE.md:154`). Then P4 (opus · high).**

**DONE (handoff 78, v8.06 live):** (1) **J58 (tester bug, fixed first):** Prism's Passing Mirage, swung through Iris of Reality as
the turn's second Illusionist attack, was "popped by phantasm" by a 7-power block and lost Iris's go again. Mirage only NAMES phantasm
("loses and can't gain phantasm"); the pop (`engine/effects.js`, "HAS, NOT NAMES") now asks `printedKw`, not `hasKw`, with CR 8.3.13
quoted. Pool census: the two readers differ on Ash, Dream Weavers, Passing Mirage, Silent Stilettos (all references). Drill
`test/iris.test.js` J58 (failed first). (2) **S1, the strategy miner:** `tools/strategy.js` → `STRATEGY.md` (GENERATED; `node
tools/strategy.js '' '' 2 --write`, 544 games, ~60 s, 0 refusals/violations/stalls); `test/strategy.test.js` (statistics, sabotaged).
Gate 5100 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; play 816 games 0/0/0; chaos 0; livecheck ALL PASS; server fn v360.
**What S1 found (for S2):** "attacks/turn" leads almost every hero (d +1.2…+2.7): partly symptom (a seat that is ahead swings more).
The next-largest per hero, the S2 shortlist: **took/link** lower in wins (Enigma −1.52, Lyath −1.12, Kayo −1.04, Gravy −0.89: block
more); **arsenal plays** higher (Azalea +2.30, Iyslander +1.11, Bravo +0.86); **long chains** (Fai +1.37, Boltyn +1.26); **Prism
holds reactions in losses** (−1.25: spend them); **Dash pitches blue in wins** (+1.32). Candidates, not tips, until an A/B wins.

**NOW — J57 (opus · medium): autosave.** Tester, verbatim in ALPHA-TIMELINE.md:154. The single-player session is `openLocal`
(`ui/session.js:672`); every accepted move already lands in `actions` (its `onStep`, :715) and `replay()` (:734) gives the whole record
(hero, foe, seed, first, askPitch, board, actions). The store: `ui/session.js:48–74` (`dawnblade.*` keys, `readLast`/`LAST_KEY` :38/:70).
Plan: after each step write `replay()` to a new key; on opening play.html with a save present, offer "Resume" (re-deal with the same
pick and re-submit the actions, as `tools/ui-drive.js`'s report replay does); clear on game over (`ui/app.js:191` `s.forget`) and on
concede. Tutorial games too (the tips' seen-set rides along or restarts: CEO default, restarts). The carried "a reload loses `deckSeed`"
is ROOM-only (`ui/session.js:263`), not J57: leave it carried. Drive at 393×852 (Chromium + WebKit): play 3 moves, reload, resume, same
life/hand. No mid-game export (the tester said so).
RUN ORDER: … S1 ✅ (v8.06) → **J57** → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 77 — CEO session_013xG9xADvBbAhdpDy7qMUVx, 2026-12-12, at v8.05)

**MODEL: opus · EFFORT: high · NOW: S1, the strategy miner (`ALPHA-TIMELINE.md:153`; J57 is the row under it). Then J57 (autosave), opus · medium.**

**DONE (handoff 77, v8.05 live): J55 part 3, the silent moments.** `tools/silence.js` (new): self-play census of public changes with
no `announce.say` line. v8.04: 989 of 5059 public changes over 48 games silent (3 in 4 the chain closing); v8.05: 31. `engine/announce.js`:
a `close` line (CHAIN CLOSED, CR 7.7.1; the log says it, `ui/announce-view.js` makes no beat of it), a layer that resolves with no effect
line said resolving with its "Next … +N" grant (`resolvedLayer`, CR 5.3.1), a hero ability that resolves at once said by the hero (card
null), and EVENTS for enters play / enters with counters / loses its counters / burns bright. `test/announce.test.js` +5 (each
sabotaged); `test/crindex.test.js` pins 132 rules / 123 guarded. Gate 5097 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean;
livecheck ALL PASS; server fn v358. No play.html drive was run (log-only lines + effect slabs; `test/ui-announce.test.js` passes).
What stays silent (31): a card moved by a prompt's answer (hand↔deck↔graveyard, face-down arsenal by an effect) and end-phase counters.
**Seen in the census, not fixed:** tokens missing from the pool — "no card named \"spectral shield\" / \"Might\" / \"agility\" in the
database — token not created" (QUIET by design, so honest, but a real gap in play); worth a card-pass look (`node tools/silence.js 48`).

**NOW — S1 (opus · high), the strategy miner.** `tools/strategy.js` → `STRATEGY.md` (GENERATED). Hooks: `tools/selfplay.js:124`
(`opts.observe(before, after, action, seat)`), `tools/matchups.js:91` `observeGame` (the pattern to copy: judge readers only),
`tools/witness.js:89`. Per hero and matchup, winners vs losers: damage per turn, block-or-take, arsenal use, pitch order, go-again
chains, held vs spent reactions, the life threshold where the race flips. Candidates ranked by effect size; no policy change in S1.
**THEN — J57 (opus · medium): autosave a single-player game after each move** (tester, 2026-12-12, recorded in ALPHA-TIMELINE.md).
Start at `ui/session.js:48–74` (the localStorage store, `LAST_KEY`); the carried "a reload loses `deckSeed`" is the same work. A
finished game forgets its seat (`ui/app.js` `s.forget`). No mid-game export (the tester said so).
RUN ORDER: … J55 ✅ (v8.03–v8.05) → **S1** → J57 → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 76 — CEO session_013xG9xAamoUmwixxpoumoq7, 2026-12-12, at v8.04)

**MODEL: opus · EFFORT: medium · NOW: J55c, the table's silent moments given lines (`ALPHA-TIMELINE.md:152`, part 3). Then S1.**

**DONE (handoff 76, v8.04 live): J55 part 2, the die rolls.** `ui/flow.js`: pure `dieRoll(won)` (beside `seatingLocal`) → `{faces, land}`;
lands on 6 if you won the roll, 2 if you lost (cosmetic, the engine's `coinCall` still decides); the `Die` component tumbles in the coin
slot at 800 ms for 640 ms (WAAPI on the svg, so the director's `start` beat on the wrapper composes), faces changing; reduced motion shows
the landing face at once. `ui/director.js` gained a read-only `reduced()` (its `reduce()` with no argument CLEARS the switch: never call it
to read). Drill `test/ui-flow.test.js` +1 (sabotaged twice); `tools/ui-flow-drive.js` rematchJourney now asserts ≥ 4 faces seen and the
landing face. A scratch drive at 393x852, Chromium + WebKit, normal and reduced motion: tumbles 9 faces / lands at once. Gate: 5092 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean;
livecheck ALL PASS; server fn v356. J55 stays `fixed` (the tester sees it).

**NOW — J55c (opus · medium), the silent moments:**
1. **The census:** a scratch drive (or headless: `require("./tools/reports.js").replay` / `npm run play`'s seeds) that steps games and
   logs every state change for which `engine/announce.js` `say(step, viewer)` (:255; its EVENTS table + `eventVoice` :187) returns no line.
   Count by kind (zone moves, counters, life, tokens, equipment destroyed, arsenal, …); print the top ten.
2. **The worst few given a line**, in `announce.js` (it is engine code: the feed-voice rules, `sv`/`sp`, never naming the unseen —
   `HIDDEN-HANDS.md`). Drills: `test/helpers/voice.js` (`noopvoice`/`feedvoice`), plus one per new line, sabotaged.
   The table's log reads it at `ui/app.js:183`, the slabs at `ui/announce-view.js:65`.
If the census alone fills the thread, ship it as a tool (`tools/silence.js`) and pass the lines on.
**THEN — S1** (opus · high, the strategy miner). RUN ORDER: … J55 ✅ (1 v8.03, 2 v8.04) → **J55c** → S1 → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 75 — CEO session_013xG9x8Cez6XNjrPUiHzUVw, 2026-12-12, at v8.03)

**MODEL: opus · EFFORT: medium · NOW: J55b, F4's die roll animated + the silent moments given lines (`ALPHA-TIMELINE.md:152`). Then S1.**

**DONE (handoff 75, v8.03 live): J55 part 1, Arakni's Agents on the mat.** New judge reader `agentsNow(g, seat)` (`engine/judge.js`,
beside `linkKwsNow`): `{cls, agents: [resolved cards, name order], now: name|null}` from `build.becomeAgent` (read through `_brood`
while she is an Agent) and `build.agentsOf`; null for every other hero. `ui/mat.js`: `BROOD` {col 2, row 3}, a free spot inside the
hero, not in GRID (still twelve cells); `Brood` = a stack + count + "Agents" label; tap → the pile sheet (`ui/panels.js` Pile gained
`note` + `mark`: a "Now" badge); once she IS an Agent, the hero cell shows that Agent and a tap inspects it. `ui/table.js` mctx passes
`brood`. Drill `test/ui-mat.test.js` +2 (sabotaged twice). Gate: 5091 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean;
ui-drive --only mat exit 0; a scratch drive at 393x852 (Chromium + WebKit) put the cell clear of every zone, inside the screen, six in
the sheet; livecheck ALL PASS; server v8.03 (fn v354). J55 marked `fixed` (its note says the roll and lines come next).
**Not driven live:** the transformed state on the page (no seed was hunted that reaches it); the model drill covers it. The art does
not load under file:// drives, so the shots show grey faces. **CEO default:** her hero cell shows the Agent she has become.

**NOW — J55b (opus · medium), UI only, the engine's choice untouched:**
1. **F4's die roll animated:** `ui/flow.js` `SitDown` (~:297, the `sg.die` branch ~:318; `seatingLocal` sets `die: true` ~:115). A
   real roll per MOTION.md, honouring reduced motion; the drive's F4 checks (`tools/ui-flow-drive.js` rematchJourney reads `[data-b="coin"].die`).
2. **The silent moments:** a drive that logs each state change with no `announce.say` line (`engine/announce.js`), the worst few given a
   line (feed-voice rules; `noopvoice`/`feedvoice` drills).
If both will not fit, ship (1) alone and pass (2) on.
**THEN — S1** (opus · high, the strategy miner). RUN ORDER: … T3 ✅ → J55 ✅ (part 1) → **J55b** → S1 → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 73 — CEO session_013xG9x9uXuHzcyqbizVXNKr, 2026-12-12, at v8.01)

**MODEL: opus · EFFORT: medium · NOW: T3b, the tutorial's last pieces (the Coach's WHY, the log open, the tips Settings row, keyword and hero tips). Then J55.**

**DONE (handoff 73, v8.01 live): T3a, the tutorial teaches.** `ctx: {kind: "tutorial", hero, tips}` from both doors (`ui/app.js`
`tutCtx`, `onTrain`, `picked`; a non-mirror foe drops it; a rematch keeps it); F4 labels "your mirror" and fixes the foe; `gameOf` returns
null (no Field record). The primer (once per hero, `dawnui.tut.<hero>`, stored at game end; the game starts on Start). `ui/tips.js`: nine
tips as DATA, each rule quoted verbatim from `data/cr.js` by number (`quote`/`shipping`), the detector (`detect`, judge readers only),
the queue (once per game, Tips off, seen-once marks), `Primer` + `TipCard`. CEO default, user may overrule: `data/cr.js` (230 KB) is NOT a
play.html `<script>`; `TP.loadCR` injects it when a tutorial table opens. Drill `test/tutorial-tips.test.js` (sabotaged twice); drive
`tools/ui-flow-drive.js --only modes --mode tutorial` (393x852, Chromium + WebKit: primer once, 8 tips each once, Tips off holds, no Field game).
Gate: 5087 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; all mode journeys PASS; livecheck ALL PASS; server v8.01 (fn v350).

**NOW — T3b (opus · medium), docs/TUTORIAL.md §3–§6, the rest of §9:**
1. **The Coach's call with its WHY (§4):** in a tutorial, a slim strip over the table naming the coach's move and its `CALL_WHY` line:
   `DawnSparring.explain` (`engine/sparring.js:2356`, keys at :2160), rendered beside the TipCard in `ui/app.js:253` (TableScreen's
   overlay; `tut` at :164). Never over the hand, the ask or the hub; seat 0's own move only (the AI reads no hidden card).
2. **The log open (§5):** a folded strip of the last 2–3 lines of `log.current` (TableScreen), opening the menu's log view (`ui/menu.js:115`).
3. **Settings row (§6):** "Tutorial tips" switch + "Show tips again" beside the coach row (`ui/menu.js:96`): `TP.setTipsOn`, `TP.resetSeen`.
4. **Keyword and hero tips (§3's last rows):** a keyword on a link aimed at you (`judge.linkNow`) quoted from the CR's chapter-8 rows
   (`n` field in data/cr.js); the hero tip on the first legal `{t:"activate", from:"hero", uid:"hpow"}`, quoting `s.heroCard(0)`'s
   printed text verbatim. Add each to `TIPS` + `detect` (`ui/tips.js:76`) and the drill.
Drive: extend `tutorialJourney` (`tools/ui-flow-drive.js`, `TUT_LOOP`). Then tick T3 in ALPHA-TIMELINE.md (PART 5, T3 row).
**THEN — J55** (planned; `node tools/reports.js show J55`). RUN ORDER: P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → P3 ✅ → T3a ✅ → **T3b** → J55 → S1 → P4 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 72 — CEO session_013xG9xAtcbwc7HDBSTWna7b, 2026-12-12, at v8.00)

**MODEL: opus · EFFORT: medium · NOW: T3, the tutorial mode, built (`docs/TUTORIAL.md` §9, line 105; PART 5's T3 row, `ALPHA-TIMELINE.md:151`). Then J55.**

**DONE (handoff 72, v8.00 live):** **P3, the CR census.** `tools/pin-cr.js` → `data/cr.js`: all 9 chapters verbatim (1,203 rules,
96 headings; examples cut and flagged `x`, chapter-8 names as `n`; `--check` diffs the live site; no page loads it).
`tools/cr-census.js` → `CR-COVERAGE.md` (GENERATED): relevance from the rule text or the pinned pool (named reasons), one verdict per
relevant rule from `tools/crindex.js --json` (now writeSync: it truncated at 64 KB on a pipe) + `tools/approx.js`'s `cr` field.
Counts: `node tools/cr-census.js` (at v8.00: 1,101 relevant; GAP 912, most of them definitions; ch.4 GAP 40, ch.7 GAP 37 = P4's list).
**The TIPS rules are pinned** (CR-COVERAGE.md "The tutorial's rules"): pitch 1.14.3 · 1.13.3a · 4.4.3c; ap 4.3.2 · 1.13.2 · 1.13.2a;
equip 8.1.4 · 8.1.4b. Drill `test/cr-census.test.js` (sabotaged: relevance forced true fails it). The Sonnet trial did not run
(this thread ran on Opus); P3 shipped clean, so P17/B11 may still try Sonnet. Gate: 5082 pass · 0 fail · 5 skipped; scenes 107/0;
fairness clean; livecheck ALL PASS; server v8.00 (fn v348).

**NOW — T3 (opus · medium):** build `docs/TUTORIAL.md` §9 in its order. Doors that already exist: `ui/app.js:476` (title `onTrain` →
`sit({kind: "tutorial", hero = foe, ctx: null})`), `ui/app.js:373` (a tutorial pick keeps the mirror), `ui/app.js:392` (`onTutorial`),
`ui/flow.js:103,214` (the Tutorial row and title link); `ui/circuit-play.js:56` `gameOf` (must return null for a tutorial). The tips:
`ui/tips.js` as DATA (§3's table), each CR quote read from `data/cr.js` by number (add it as a `<script src>` to play.html only;
`test/ui-sync.test.js` guards the order) — never typed by hand. A tip whose quote is missing does not ship (§3 line 70).
Drive at 393x852, Chromium + WebKit (`tools/ui-flow-drive.js`).
**THEN — J55** (planned; `node tools/reports.js show J55`). **The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no
ranked or multiplayer launch yet; polish single player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is
handed over for the week. RUN ORDER: P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → P3 ✅ → **T3** → J55 → S1 → P4 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 71 — CEO session_013xG9xCA1qZm2S4q3rx7QJJ, 2026-12-12, at v7.99)

**MODEL: sonnet · EFFORT: medium · NOW: P3, the CR census (PART 5's P3 row, `ALPHA-TIMELINE.md:175`; read only that row and the files below). Then T3 (opus · medium, a fresh thread).**

**DONE (handoff 71, v7.99 live):** **J56 first** (a shipped bug, tester on iPhone): a pile opened by a tap (their soul) closed itself or stuck.
Cause: `ui/table.js` `press` commits a tap on pointer-up, and the browser's own click for that touch then hit the veil the tap had just drawn.
Fix: `ghostEat` (same file, above `press`) eats the one click after a committed tap at that spot (0.7 s, 24 px). Every pile browser has a
foot **Close** in the thumb zone (`ui/panels.js` `PileFoot`, `ui/mat.css` `.pfoot`, the tester's wish). Drill: `tools/ui-drive.js --only mat`,
the "J56" block. J56 marked `fixed`. **T2 shipped as design:** `docs/TUTORIAL.md` (the `ctx.kind "tutorial"` field, the primer, the TIPS
table, coach on, log open, tips off, T3's build list in §9) + `docs/crescendo/mockups/tutorial-1-tip.html` (primer + tip, 393x852).
Gate: 5078 pass · 0 fail · 5 skipped; scenes and fairness clean; mat drive PASS Chromium + WebKit (4 sizes; sabotaged: the J56 block fails without `ghostEat`); flow drive 216 PASS; livecheck ALL PASS.

**NOW — P3 (Sonnet; no engine, parser, AI or server code).** The row says it all: pin the CR's chapters verbatim with a tool (model:
`tools/pin-crkw.js`, which fetches chapter 8 from `https://rules.fabtcg.com/en/cr/08-keywords/` and writes `data/crkw.js`; never by hand),
then `tools/cr-census.js` → `CR-COVERAGE.md` (GENERATED), each relevant rule one verdict (guarded / cited-only / drill-only / approx-ledger
/ **GAP**); reuse `tools/crindex.js`'s citation scan (it writes `CR-INDEX.md`) rather than a second scanner. **Also for T3:** pin the quotes
`docs/TUTORIAL.md` §3's TIPS table needs; three rows say "P3 finds" (the resource/pitch rule, action points, equipment): name the rule
numbers in CR-COVERAGE.md so T3 can cite them. Keep the pinned file out of the page's loaded scripts unless T3 needs it (then a `<script src>`,
no build step). This is the Sonnet trial (PART 5): if it ships clean, Sonnet keeps steps like it.
**THEN — T3 (opus · medium):** build `docs/TUTORIAL.md` §9, in that order; the doors are `ui/app.js` `onTrain` (title, passes `ctx: null`
today) and `picked` (`kind "tutorial"`); `ui/circuit-play.js` `gameOf` returns null for a tutorial.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week. RUN ORDER (PART 5):
P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → **P3** → T3 → J55 → S1 → …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 70 — CEO session_013xG9xBVnSjQ8NAnhAL6619, 2026-12-12, at v7.98)

**MODEL: opus · EFFORT: high · NOW: T2, the tutorial's design (`docs/TUTORIAL.md` + one 393x852 mock; PART 5's T2 row, `ALPHA-TIMELINE.md:146`; read only that row, the J55 quote at :104, and the files below). Then P3 (sonnet · medium, a fresh thread).**

**DONE (handoff 70, v7.98 live):** T1 — the Dummy left play.html. F2's lead card is **Tutorial** (`ui/flow.js:102–103`, id `tutorial`, lit with
`modes().local`), the title's link reads "Tutorial" (`ui/flow.js:214`, still `data-b="train"`), and both seat the hero against ITS OWN MIRROR:
`ui/app.js:373` (`picked`: `kind "tutorial"` → `foe: k`) and `:476` (`onTrain`). `ui/session.js` has no Dummy seat (`?foe=dummy` falls back to a
hero). The Circuit shows a Dummy record only where one exists and no longer replays it; its sixth best is now "Mirror, fastest win"
(`ui/circuit-view.js` `bestTiles`, the C1 mock follows). Classic keeps its Dummy (CLAUDE.md). QUEUE item H closes as moot.
Inbox: **J55** (a wish: Arakni's Agents on the board, a livelier roll, more announcements) is recorded in PART 5 and planned as step J55 after T3; marked `seen`.
Gate: 5078 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; flow, circuit, hero drives PASS (Chromium); livecheck ALL PASS.
**A shipped bug fixed first:** `ui/model.js` `seenCard` (J37's ON HIT chip) threw on the arsenal (one card, not a list), so a game could end with
no result screen (ui-chaos: 4 of 19 games, also on v7.97). Fixed; drill `test/ui-seencard.test.js`; the 4 replays are clean. WebKit drives not run this thread.

**NOW — T2 (design only; no engine code).** Decide and write: the primer, first-time tips (one per mechanic, each with the CR line; P3 pins the
CR), coach on (`ui/menu.js:25` reads `K_COACH`, `ui/flow.js:32`), the log open, the review (T5), "tips off". Pointers: how a tutorial game is
told apart today — it is NOT: `sit()` gets `kind: "tutorial"` but the session and `ui/circuit-play.js:59–67` record it as an ordinary `ai`
game, so "tutorial games do not count on the Field" needs a `ctx` (as `camp`/`daily` do, `ui/app.js:286`) — design that field. The TIPS table
T3 builds: key → the judge reader that detects it (`engine/judge.js` `moves`/`legal`, `linkNow`) → CR quote → player line (feed-voice rules,
CLAUDE.md "Feed and voice"). Hidden hands: `HIDDEN-HANDS.md`. The mock goes in `docs/crescendo/mockups/` beside `flow-4-sitdown.html`.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week. RUN ORDER (PART 5):
P1 ✅ → P2 ✅ → T1 ✅ → **T2** → P3 → T3 → J55 → S1 → …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 69 — CEO session_013xG9xB99UXiZtbGxAQRhfk, 2026-12-12, at v7.97)

**MODEL: opus · EFFORT: medium · NOW: T1, retire the Dummy from play.html (PART 5's T1 row, `ALPHA-TIMELINE.md:140`; read only that row and the files below). Then T2 (opus · high, a fresh thread).**

**DONE (handoff 69, v7.97 live, server fn v342):** P2 — the witness's oracle. `effects.runOps` hands its optional tap the state before
and after each op (`engine/effects.js` `_one`, ~:1465 and the loop at ~:3530); `tools/oracle.js` checks draw, res, life, rune, token,
buffNext, gaNext, ga, discardRandom and arcane (arcane one-sided: the engine keeps no prevention record). Full Sharp census, 578 games:
**12,364 ops checked, 0 contradictions**, 0 stalls, 0 refusals. `WITNESS.md` now lists the NOOPS THAT RESOLVED (7,189 resolutions, 25
reasons, 73 cards): most name where they are honoured (costs, restrictions, statics), so it is the list P6–P11 CONFIRM by scene, not all
gaps. Drill `test/oracle.test.js` (each check: real engine passes, skipped branch fires; draw sabotaged for real). J53: the user's note
("the small card backs under the health bars, 4 should be 2") is exactly what v7.96 fixed; marked with it.
Gate: 5076 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; chaos 289 games 0 findings; livecheck ALL PASS.

**NOW — T1 (exact pointers, at v7.97):** `ui/flow.js:102` (the lead "Train on the Dummy · Start here" way), `:113–114` (`seatingLocal`'s
dummy branch), `:214` (the title's "Train" link, `data-b="train"`), `:226–227` (the `on`/`icon` maps), `:298`/`:305` (f4's dummy foe);
`ui/app.js:54`, `:56`, `:230`, `:299`, `:372`, `:391` (`onDummy`), `:397`, `:406`, `:412`, `:417`; then `grep -n dummy ui/session.js ui/circuit*.js`
and `tools/ui-flow-drive.js` (`dummyJourney`, ~:1100) plus every drill that walks it (`grep -ln "dummy" test/ui-*.test.js tools/ui-*.js`).
The "Start here" slot becomes the tutorial placeholder (an AI mirror until T3). CEO default (user may overrule): the classic board
(`?ui=classic`) keeps its dummy as the internal regression harness; update CLAUDE.md's "dummy seat" line to say so. QUEUE's item H closes as moot.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; training the AI validates every card line and CR rule; the Dummy leaves play.html; every hero gets a tutorial; the torch is handed
over for the week. RUN ORDER (PART 5): P1 ✅ → P2 ✅ → **T1** → T2 → P3 → T3 → S1 → …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate (a
stall or contradiction in the Sharp census fails the release, ~3 min on 4 cores now) · a prevention record in state (who prevented how
much), so the oracle can judge arcane and damage in both directions.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 69: fixed 37 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.97** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.97 (fn v342). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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


### PREVIOUS — HANDOFF 68's top section (CEO session_013xG9xACUcZU7De9kkxxGh7, 2026-12-12, at v7.96) (archived 2026-12-12: P2 shipped in v7.97)

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 68 — CEO session_013xG9xACUcZU7De9kkxxGh7, 2026-12-12, at v7.96)

**MODEL: opus · EFFORT: high · NOW: P2, the witness's oracle half (its brief below, unchanged from handoff 67). Then T1 (opus · medium, a fresh thread).**

**DONE (handoff 68, v7.96 live, server fn v340):** J53 — the user's note: the foe's hand BACKS under the life bars showed 4 for a 2-card
hand at Dorinthea's reaction step. The judge keeps a declared hand defender (`blockH`) in the hand array until the chain closes; the table's
count (`ui/model.js` `half()`, `handN`) now leaves those out beside the pay-lag cards (drill `test/ui-table.test.js` "J53", sabotaged; page
drive of the report at 390x699: 2 backs in Chromium and WebKit). J54 — the user's wish: on your turn End turn's line reads "Next: End phase ·
arsenal · <foe>'s turn" when the end phase will offer the arsenal (`ui/model.js` `nextOf`). Both quoted in ALPHA-TIMELINE.md PART 5.
Gate: 5054 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; ui-drive channel + states clean; livecheck ALL PASS.

**NOW — P2, the oracle half (READ ONLY `tools/witness.js`, the whole tool, and PART 5's P2 row in `ALPHA-TIMELINE.md`).** For each op kind the witness can check, compare the state AFTER the op with what the op claims, and
report every contradiction with its seed, the hero pair, the turn order and the action index to replay. **Design (CEO default, user may
overrule):** the tap already gets `(srcName, op)` per op; widen it to pass the state before and the running state after each op
(`runOps`' `n` before and after the op's branch, `engine/effects.js:1463–1470`: snapshot only the fields a check reads, cheaply, only when
a tap exists). Checks, most frequent first (`witness.json` census counts: noop 22,685 · buffNext 6,651 · token 6,187 · draw 2,347 · rune
2,313 · arcane 2,137 · res 1,841 · life 1,336 · gaNext 1,062 · discardRandom 651 · ga 547): draw → the actor's hand grows by
min(v, deck) · token → a token card appears · rune → the runechant count rises · res → resources rise by v · life → life rises (capped at
max) · ga → go again is granted · discardRandom → the hand shrinks and the graveyard grows. Damage/arcane: life falls unless prevented
(read the prevention record, never re-derive it). A test-side oracle that READS state; never a mirror of the effect. Each check gets a
drill that sabotages it (break the op's branch once, see the check fire). Fix small contradictions; queue the rest at the front.
**Also list, in WITNESS.md, the `noop` ops that RESOLVED in play** (22,685): each is a printed clause the engine skips in a real game.
Group them by the noop's reason and card: that is the honest-gap list P6–P11 starts from.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet; polish single
player; training the AI validates every card line and CR rule; the Dummy leaves play.html; every hero gets a tutorial; the torch is handed
over for the week. RUN ORDER (PART 5): P1 ✅ → **P2** → T1 → T2 → P3 → T3 → S1 → …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate (a
stall or contradiction in the Sharp census fails the release, ~7 min on 4 cores).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 68: fixed 37 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.96** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.96 (fn v340). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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


### PREVIOUS — HANDOFF 66's top section (CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-12, at v7.94) (archived 2026-12-12: P1 shipped in v7.95)

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 67 — CEO session_013xG9x8kKEcq18WyyTQKny1, 2026-12-12, at v7.95)

**MODEL: opus · EFFORT: medium · NOW: J53, the inbox bug (the hand at the reaction step) · READ ONLY: this section and the J53 report. Then the next thread takes P2 (opus · high; its brief is below, unchanged).**

**NOW — J53 (user, iPhone 390x699, v7.92, Dorinthea vs Viserai BW, turn 1): "Cards in hand in reaction step not correctly represented".**
A real report from shipped play, so it goes before P2 (the relay rule). `node tools/reports.js show J53 --out <dir>` · `replay J53` (lands:
10 actions, seed 995712456, hash 1482eab0b6a3be74). The position: Dorinthea swung Dawnblade at 6 (Lead with Speed's +3); Viserai BW blocked
with Bloodfrenzy Gloomblade + Vexing Malice; reaction step, Dorinthea to act; hand = Stroke of Foresight, Hit and Run (an attack reaction).
Drive it INTO THE PAGE at 390x699 (TOOLBOX "Replaying a report INTO THE PAGE"), in Chromium AND WebKit, and read every hand card's box: which
cards show as playable (`judge.moves`), their live numbers (`judge.handNow`), dimming, tags (QUEUE C: the J52 tag rides only the link in
flight). Find what is wrong; fix it with a drill on element boxes; release. If the drive shows nothing wrong, ask the user one question in
the report (`mark J53 seen "<question>"`) and go on to P2 in the same thread only if under ~60 tool calls (P2 is opus · high: else stop).

**THEN — P2 (opus · high), the brief:** READ ONLY `tools/witness.js` (the whole tool) and PART 5's P2 row in `ALPHA-TIMELINE.md`.

**The standing rulings (user, 2026-12-12; quoted in `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet;
polish single player; training the AI validates every card line and CR rule; the Dummy leaves play.html; every hero gets a tutorial; the
torch is handed over for the week (build thread by thread; the user talks through the inbox). RUN ORDER (PART 5): P1 ✅ → **P2** → T1 → T2 → P3 → T3 → S1 → …

**DONE (handoff 67, v7.95 live):** P1, the witness census. `tools/witness.js` (4 worker processes; `node tools/witness.js '' '' 2 --write`,
~7 min) writes `WITNESS.md` + `witness.json` (GENERATED): every pair incl. mirrors, both orders, Sharp vs Sharp, 1,156 games. Per card:
played/blocked/activated/pitched and the op kinds that resolved FROM it; per printed clause FIRED / NEVER FIRED / UNTRACKED. The hook:
`engine/effects.js:201` (`const tap = ctx.tap`) and `:1465` (`if(tap) tap(srcName, op)` in `runOps`); the tool wraps `E.makeEffects`
(`tools/witness.js:34`) and switches the tap on only for the drive loop's real `judge.reduce`, never Sharp's search (drilled).
**The witness's first find, fixed:** Sharp's Arakni froze the game (activate → discard → can't pay → cancel, forever) because `legal`
counted the card its discard cost spends as its pitch too (`judge.abPayCeiling`, `engine/judge.js:3456`; drilled on the real position).
MATCHUPS.md refreshed (v7.94, Steady, 1088 games, 0/0/0): **Boltyn 13% · Lyath 26% · Viserai BW 30% · Blaze 32%** (P13's leads).
Totals at v7.95: 475 deck entries, 0 never used (by name, all decks); 846 clauses: 231 never fired, 378 untracked; 0 stalls in 1,156 Sharp games after the fix.

**NOW — P2, the oracle half.** For each op kind the witness can check, compare the state AFTER the op with what the op claims, and
report every contradiction with its seed, the hero pair, the turn order and the action index to replay. **Design (CEO default, user may
overrule):** the tap already gets `(srcName, op)` per op; widen it to pass the state before and the running state after each op
(`runOps`' `n` before and after the op's branch, `engine/effects.js:1463–1470`: snapshot only the fields a check reads, cheaply, only when
a tap exists). Checks, most frequent first (`witness.json` census counts: noop 22,685 · buffNext 6,651 · token 6,187 · draw 2,347 · rune
2,313 · arcane 2,137 · res 1,841 · life 1,336 · gaNext 1,062 · discardRandom 651 · ga 547): draw → the actor's hand grows by
min(v, deck) · token → a token card appears · rune → the runechant count rises · res → resources rise by v · life → life rises (capped at
max) · ga → go again is granted · discardRandom → the hand shrinks and the graveyard grows. Damage/arcane: life falls unless prevented
(read the prevention record, never re-derive it). A test-side oracle that READS state; never a mirror of the effect. Each check gets a
drill that sabotages it (break the op's branch once, see the check fire). Fix small contradictions; queue the rest at the front.
**Also list, in WITNESS.md, the `noop` ops that RESOLVED in play** (22,685): each is a printed clause the engine skips in a real game.
Group them by the noop's reason and card: that is the honest-gap list P6–P11 starts from.
**After P2:** T1 (opus · medium, a fresh thread).

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate (a
stall or contradiction in the Sharp census fails the release, ~7 min on 4 cores).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 67: fixed 35 · seen 7 · wontfix 7, none new; J53 is NOW). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it, refreshed at v7.94; mark it `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8 and J33–J39 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.95** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.95 (fn v338). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 66 — CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-12, at v7.94)

**MODEL: opus · EFFORT: medium · NOW: P1 · READ ONLY: this section and, in `ALPHA-TIMELINE.md` PART 5, the WEEK 1 table, the tutorial track with its RUN ORDER, and the model list (`grep -n` them, read those line ranges). Grep everything else.**

**RULING (user, 2026-12-12): NO ranked or multiplayer launch yet.** Polish single player first: testing, the CR, and small gains across the
player-vs-AI experience. **Training the AI is how we validate every line of every card and every relevant CR rule.** Multiplayer (a seasonal
ranked hero draft, ranked 4- and 8-player tournaments, casual public lobbies with every mode, and a time solution; Arena's rope considered)
is designed and built in WEEK 2, and launches only once the game is polished. Handoff 65's VICTORY DAY track (PART 4) is superseded.
**RULING (user, 2026-12-12): multiplayer is NOT gated or hidden. The user is the only tester of the single-player version.**
**RULING (user, 2026-12-12, last): the DUMMY LEAVES THE GAME; every hero gets a TUTORIAL** (a mirror match with extra text, the log, the coach,
and heuristics and mnemonics from the best strategies found). Keep perfecting the AI in every matchup; explore deeper strategies and win
conditions. **The torch is handed over for the week: build thread by thread without interruption; the user talks through the inbox.** PART 5's
"TUTORIAL AND STRATEGY TRACK" has the steps (T1–T5, S1–S2) and the RUN ORDER, which supersedes the WEEK 1 table's day column.

**DONE (handoffs 65–66, the CEO review, no release):** the gate re-run on v7.94 in a clean worktree on 2026-12-12: npm test 5054 tests ·
fail 0 · skipped 5; scenes 107/0; fairness clean. The two-week plan is ALPHA-TIMELINE.md PART 5: WEEK 1 (P1–P17, single-player polish, with
a measurable EXIT BAR) and WEEK 2 (D1–D2 design, B1–B11 build). Measured gaps: only 116 of the 456 card names appear in an in-play scene; the
CR has ~1,380 numbered rules and our code cites 131; MATCHUPS.md dates from v7.54.

**NOW — P1, the witness (census half).** Build `tools/witness.js`. It runs self-play over every hero pair (both turn orders, Sharp vs Sharp,
a few seeds; reuse `tools/selfplay.js`'s `match`/`play`, as `tools/card-fate.js` does), and counts, for each card × printed clause, how many times
the clause fired. Read the fired clauses from the engine's own record (the ops `effects.runOps` resolved, or the announcer's events), never
by re-parsing in the tool. It writes `WITNESS.md` (GENERATED; a header saying how to rerun it): per hero deck, the cards never played, the
clauses never fired, and the fired counts. Add a drill that a known card's clause is counted, sabotaged once to see it fail. Find the
cheapest honest hook, never a mirror of an effect. **Pointers (CEO pre-read, so you need not explore):** `tools/selfplay.js:107`
`play(g, limit, {observe(before, after, a, s)})` is the per-transition hook `tools/matchups.js` already uses (v7.48); `engine/effects.js:1452`
`const runOps = (s, ops, srcName, srcCard)` is a closure inside the effects factory (see `test/helpers/judged.js` for how a ctx is built), so a
per-op record needs a test-only ctx option; `tools/card-fate.js` shows a tool reading fates off transitions. Scene coverage per deck at v7.94
(card names quoted in `tools/scenes/*.js` / distinct names in `W.DECKS[k]`): viseraibw 2/25 · blaze 2/23 · prism 2/23 · bravo 3/29 ·
dorinthea 3/28 · kayo 5/26 · viserai 5/26 · arakni 6/30 · iyslander 7/30 · gravy 7/29 · fai 8/32 · briar 9/31 · enigma 10/32 · dash 8/25 ·
azalea 10/31 · boltyn 10/26 · lyath 12/29 (this is P6–P11's order unless the witness says otherwise).
**In the background, same thread:** `node tools/matchups.js '' '' 4 --write` from a clean worktree snapshot (the AI's report card at v7.94).
**With the commit:** copy the 2026-12-12 ruling (PART 5's quote) into `docs/ALPHA.md` near the top. Tools and docs only: no APP_VER bump
unless the page changes. **THEN:** none: P2 is `opus · high`, so it gets a fresh thread. **Why the witness matters twice:** its census also feeds S1's strategy miner, so
record what each transition did in a form a later tool can read again (a JSON census beside WITNESS.md).

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows
the CR quote behind it. (Details: PART 4.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 66: fixed 35 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark it `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21. J8 and J33–J39
are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.94** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.94 (fn v336). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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


### PREVIOUS — HANDOFF 65's top section (CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-11, at v7.94) (archived 2026-12-12: superseded by the user's ruling before any thread ran it)

## HANDOFF — START HERE (VICTORY DAY TRACK, HANDOFF 65 — CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-11, at v7.94)

**EFFORT: medium · NOW: V1 · READ ONLY: this section and `ALPHA-TIMELINE.md` PART 4. Grep everything else.**

**DONE (handoff 65, the CEO review, no release):** re-planned the chapter toward **VICTORY DAY, the public announcement**
(ALPHA-TIMELINE.md PART 4). **Found: M14 is mostly BUILT.** The pre-Alpha server (S4–S5, live since v6.29) already has anonymous sign-in
plus a recovery code (`002`–`004`), Elo 1200/K32 (`006_ratings.sql`), the ladder (`008`), rating-window pairing (`010`) and the Circuit's
ladder screens. Lean ranked settles through `deps.record`, which updates Elo. What M14 still lacks is the NAME RULE (V2). The gate re-run on v7.94 in a clean worktree on 2026-12-12: npm test 5054 tests · fail 0 · skipped 5; scenes 107/0; fairness clean.

**THE TRACK (one thread each; the reasons are in PART 4):**
**V1 — Close M13 (NOW, v7.95).** (a) A WebKit run of the lean drives (`node tools/ui-flow-drive.js --only modes --mode "server lean"`;
WebKit libs: TOOLBOX); never run before. (b) Bind the heroes at commit. Today a lean record's or half's heroes are its own word
(`server/referee.js` ~l.1157, the OPEN note). Bind them where the deck commitment is made, and have the settle check them. Needs a drill with a
sabotage, plus WIRE_V/LOBBY_V if a shape moves. (c) Measure A5 offline: count the server calls in one lean game (seek → join → commit/reveal →
claim) from the fake-referee drive, and write the count into SERVER-LEAN.md "What to measure". **PARKED, CEO default (user may overrule):**
per-move signatures. The honor-system identity ruling covers this case: a mid-game split stays DISPUTED and nobody wins it. A seat that never
commits forfeits nothing.
**V2 — M14 is the name rule (v7.96).** One name everywhere: up to 24 characters, any text (control and invisible characters stripped by the
server), NOT unique. This is ALPHA §3 (user, 2026-12-03), which supersedes `003_names.sql`'s unique fold (2026-11-14). The work: a migration
`015_names_24.sql` that drops the unique index and widens the 3–16 CHECK to 1–24 (prove it on PGlite with sabotages, as 011 was; then run
it on live); `referee.js`'s name check; the ranked name sheet prefills the WHO name and stops saying "3 to 16" (`ui/menu.js` ~l.146).
Check `004_recovery.sql` and the ladder for anything that assumes a unique name. **CEO default:** KEEP the anonymous sign-in and recovery
code as the ranked identity (live, and it works). Put the recovery code inside the WHO backup file rather than building a new
secret-id hash scheme.
**V3 — Two real phones (THE USER).** One default lean ranked game on two iPhones, played to the end; the checklist is in PART 4. A cloud
container cannot do it: 0.peerjs.com answers the proxy with a 403, and WebRTC needs UDP. Whatever the user reports becomes the next step.
**V4 — The first five minutes (1–2 threads).** Drive a FRESH visit at 393x852 (Chromium + WebKit): title → WHO → Single player → select →
first game vs the AI → result → JUDGE!!. Count the taps and seconds to the first card played, and fix the worst three frictions. Candidates
(carried): F2 lists The Circuit as a "way"; the hero band and SINGLE PLAYER both open the select; F3's deck peek is reachable only through
Multiplayer; the select's "Field 0 / 578" is jargon; Gravy's allies overlap the "Action phase" pill at 375x548; the iOS keyboard fix (`--vt`).
**V5 — The launch kit (RC).** Refresh `docs/ALPHA-ANNOUNCE.md` (every number from its command; add ranked and the ladder). Add a play.html
livecheck (carried) and a one-screen "how to report" on the first JUDGE!!. Check the fan-made notice is on every screen that needs it. Last,
the full gate including the WebKit drives and `npm run play '' '' 3`. **Then ★ VICTORY DAY: the user posts.**
**AFTER V-DAY (the user orders it; CEO recommendation):** S1 position links → S2 Daily Lethal → M15 ranked draft → S3 the Coach's Review →
M16/M17 → the Outbreak heroes (Feb 2027). See PART 4.

**IDEAS (one line each; never built unscheduled):** Arena Hours (announced ranked windows, so a small crowd meets) · a Daily leaderboard
(the same deal for everyone, ranked by turns and life) · a "Why?" tap on a feed line that shows the CR quote behind it (the judging-engine mission).

### PREVIOUS — HANDOFF 64's section and every carried list below it (CEO session_013xG9xBc8SrQHTGYwTdzmmj, 2026-12-11, at v7.94) (archived 2026-12-11 by handoff 65, which restructured QUEUE.md: grep here for B1–B3, C, D, FOUND, OPEN ITEMS, SMALL ITEMS, NEEDS A RULING, deck evidence)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 64 — CEO session_013xG9xBc8SrQHTGYwTdzmmj, 2026-12-11, at v7.94)

**READ ONLY: this section, CHANGELOG v7.94, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 63 → QUEUE-ARCHIVE.md;
lean-ranked reference: SERVER-LEAN.md's last two sections, `server/referee.js` "M13 S5b" header + `leanClaim`/`settleLean`, `ui/session.js` `postClaim`.)

**DONE (handoff 64):** **v7.94 — A(3): a lean ranked foe who goes silent FORFEITS.** The hole: a loser closing the app before opening its deck
left the winner no postable record (it needs both seeds) — no result at all. Now `{op:"claim"}` on a lean table takes the seat's HALF record
(`lobby.leanRecord {half}`; own seed must open its stored commitment; stored in `row.halves` — NOT `row.claims`, the join's seat tokens). Other
seat's record/half on file → each half FILLED with the other's seed, settled as two records. Lone half → waits forfeitLimit (7.5 min) → silent
seat forfeits. Half beside a full record waits 2 min for its seat's full record. A filled half that replays legal but UNFINISHED → DISPUTED (no
signatures: a longer log may hold moves never made); a FULL record that stops early is still a liar. `net.auditLean` checks the chain before it
says `unfinished`. Page: the REVEAL_MS timeout and a lean link down 20 s mid-game (`CLAIM_GRACE_MS`) post the claim; reconnect calls it off.
Drills: `test/serverlean.test.js` (7)–(11) + sabotages; `test/ui-leanranked.test.js` vanish→forfeit (its world clock ticks per CALL: `forfeitMs 0`).

**NEXT, in order:**
**A. Lean ranked, the rest:** (2) The DEFAULT lean ranked on two REAL phones (the user, or a machine whose network allows 0.peerjs.com: a
`tools/liveranked.js --lean` would write two test players to live — ask first). (3) DONE v7.94 except: bind heroes at commit (a record's/half's heroes are its own word); per-move signatures would let a mid-game
split be judged (the seat waited on loses) instead of disputed — a big job, the user's call; a seat that never COMMITS forfeits nothing (ruling?). (5) Measure invocations + replay CPU on the real edge. (6) WebKit run of `--mode "server lean"` (not yet run; needs the libs below).
**B. J47 follow-ups:** (1) THE AI NEVER USES CUTTY SHARK'S ABILITY — `sparring.js` reads no `"bp"` move and `judge.arenaUseful` skips any permanent
that attacks. A measured policy: activate it from FLOATING resources right before an ally attack (go again: no action point spent) — SPX gate, A/B
Gravy's seat at 3 seeds, then the ladder. (2) The classic board (index.html `myBoardCell`) still offers the attack only. (3) A non-ally
permanent's ability answers to its bare uid AND `"bp"+uid` (Gold): harmless.
**C. J52 follow-up (small):** the tag rides only the link in flight. A HAND card that would go again now (`judge.condGaNow` / printed go again)
could wear the same tag on the fan — ask the tester if the chain tag is enough first.
**D. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even
more clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish (`seen`, mock it first).
**Replaying a report INTO THE PAGE** (works, used for v7.91): `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions (`x.s === 0`) with
`DawnUIApp.session().submit(a)` (the page's AI plays seat 1 and lands on the same board), then measure boxes. Headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. Worth a `tools/reports.js shot <id> [--at N]` subcommand.
**FOUND (carried):** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**Node fetch to api.supabase.com from a one-off script needs `NODE_USE_ENV_PROXY=1`** (tools/reports.js handles it itself).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 63: fixed 35 · seen 6 · wontfix 7, none new; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide.
**USER RULINGS (handoff 46, in `docs/ALPHA.md` §1):** non-decision taps STAY; WISH later: per-button channel time.
**OPEN (new, v7.76):** Dash's "may start with a Mechanologist item" is a player's choice: make it a board field (`boardFor`,
lobby board, board hash) — the user's call which default; Dash's ladder strength moved (Grenade always, was random) — A/B it.
**Carried from M12:** re-measure the boards after every re-pin/pilot change (`tools/board-ab.js`, Azalea Sharp 2nd first);
M12 depth (a second screen pass, deck size toward 40) is the user's call.
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (12 runs of 12 seeds took ~1 h on 4 cores).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.94** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Gate on v7.94 (clean worktree): npm test 5054 tests · fail 0 ·
skipped 5; scenes 107/0, fairness clean, chaos exit 0. Server v7.94 deployed (fn v336); `supabase-bundle --check` OK; livecheck ALL PASS (75 s).
Branch `claude/focused-rubin-481sfm` = main. Not run: WebKit drives, ui-flow-drive (no UI surface changed). Gate traps: sabotage drills anchor on exact source text (a new line that repeats one breaks them — grep the anchor). `test/serverranked.test.js` forbids any op named `record`/`result`/`settle`/`rate` and the digits 1200 in referee.js. A UI class name can collide with another file's rule (J48: `.life`) — grep the CSS for a class before reusing a word. **Refreshing a gate worktree:** `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply` — a stale worktree applies with conflicts and the suite fails by the hundred.
**Livecheck right after a push fails until Pages serves the new APP_VER** — poll the page for it first.
**LOBBY_V bumps move
`test/helpers/v628scenario.js`'s byte pin**: it reads the lobby `v` back as 3 (as it does wireV); a bump needs nothing more.
**WebKit in a fresh container** needs its libs: `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh`
(+ `apt-get install -y libevent-2.1-7t64`).
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps (trainchaos and livecheck need them): `npm install --prefix
$SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0
@fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.

**SMALL ITEMS (v7.42, carried):** F3 back after a Multiplayer pick returns to the FULL Ways list (`go` clears `multi`). The F1 mockup
does not draw the WHO chip (not compared). `sel`'s default foe is the URL/last foe, or a fresh draw on a bare `?screen=sel`. The
campaign counts only Sharp; a Steady game (`?search=0`) never greens a half.

**OPEN ITEMS (carried; pick up only where M8 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).

### PREVIOUS — HANDOFF 62's top section (CEO session_013xG9x87zwKg1ixa2oAmX8Z, 2026-12-11, at v7.92) (archived 2026-12-11)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 63 — CEO session_013xG9xBy2JB64Ax5MEnmd7u, 2026-12-11, at v7.93)

**READ ONLY: this section, CHANGELOG v7.93, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 62 → QUEUE-ARCHIVE.md;
handoff 58's lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the
reference for item A.)

**DONE (handoff 63):** **v7.93 — the DEFAULT lean ranked game, driven in the real page; A(4); an honest F9 failure.** `tools/ui-flow-drive.js
--only modes --mode "server lean"` (chromium PASS, 23 steps): the page's own finder seeks ranked+lean, a refereed seeker is NOT paired with it,
a lean seeker is; the foe is a second in-page `lean-join` surface (`window.__mkTransport("B")`, its own sign-in) over the fake PeerJS; throw,
seating, board, foe concedes, plate 1200 -> 1216, one result, the server REPLAYED the page's record clean (`recordSpot` 1), no frame op. Needed
app.js's lean `open` to pass `peerSeam()`. **A(4):** `room.open({onHandle})` + `session.js` `pendRoom` — `dispose()` before the foe connects frees
the PeerJS id (lean seat 0 AND a friend room's host; drill in `test/ui-leanranked.test.js`, `fakePeerLib().registry`). **F9 fail** says "Could not
reach the other phone." for a friend room and a server-seated lean seat (drive `"server lean (no relay)"`). Sabotages seen for all three.
**THE CLOUD CONTAINER CANNOT REACH 0.peerjs.com** (proxy 403) — a live lean game cannot be driven from here; it needs real phones or a person.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 62 — CEO session_013xG9x87zwKg1ixa2oAmX8Z, 2026-12-11, at v7.92)

**DONE (handoff 62):** **v7.92 — A(1), the queue keyed by kind; LEAN RANKED IS THE PAGE'S DEFAULT.** `server/supabase/014_seek_lean.sql`:
`seeks.lean` (check `seeks_lean_ranked`), index `seeks_queue_kind_idx`, the 5-argument `seek_step(p_player, p_ranked, p_lean, p_table, p_ttl)`
(010's body + same-lean candidate + a lean switch drops the old table); the 4-argument form now = `p_lean false` (old functions keep working).
**014 WAS RUN ON THE PROJECT 2026-12-11 (`ok`)** — and must be RERUN after any rerun of 009/010 (they rewrite the 4-arg form; DEPLOY.md says
so). Self-check on PGlite (twice) + `tools/sql-sab-014.js` 8/8 caught (`PGLITE_DIR=<scratch with @electric-sql/pglite>`). Function: referee.js
`opSeek` sends `lean`, entry.template.ts sends `p_lean` only when true; `withSeek` (sabotage `anyLean`) and `tools/supabase-stub.js` follow;
`test/serverseek.test.js` (12) now proves neither seeker is stranded (heartbeats still `waiting`) and that `seekGood` still guards a mixing
queue. Page: ui/app.js `leanRanked` is true unless `?lean=0`; `tools/ui-flow-drive.js`'s ranked drive runs REFEREED via `?lean=0` (asserts no
lean seek) — PASS chromium (`--only modes --mode server`). NOT driven: the default lean path in the real page (only `test/ui-leanranked.test.js`,
session-level, plays it) — that is A(2).


### PREVIOUS — HANDOFF 60's top section (CEO session_013xG9x9MDCYjRAVZjuhkk1D, 2026-12-11, at v7.90) (archived 2026-12-11)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 61 — CEO session_013xG9x9fssRWfvUdcEZLKfZ, 2026-12-11, at v7.91)

**READ ONLY: this section, CHANGELOG v7.91, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 60 → QUEUE-ARCHIVE.md;
handoff 58's lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the
reference for item A.)

**DONE (handoff 61):** **v7.91 — the three Azalea reports, all `fixed` with a reply:** **J50** a `pay` spec may carry `about` (the card the
question is about; Crow's Nest's arrow) — `buildPrompt` declares it, the sheet draws an ABOUT strip (face + printed text) under the asking
card's (`ui/sheets.js`, `.sh-about`); WIRE_V 62 → 63 (prompt field; `test/wire.test.js`/`dichotomy.test.js` pins moved, digest unchanged;
`test/speccensus.test.js` pins `about`). **J51** `announce.js` EVENTS voices "X reveals Y (pitch N) off the top" as its own effect beat, so
J46's `look` hold fires on Ravenous Rabble (it was folded into the attack's line). **J52** the link in flight that goes again
(`judge.linkGoesAgain`) wears a GO AGAIN tag (`chain.ga`, class `.gatag` — `.goagain` was taken). Drills: arscycle (J50), announce (J51),
linknow (J52), each sabotaged. Driven into the real page (393×852, Chromium) from the reports' own actions: ABOUT strip and GO AGAIN boxes on
screen, 0 page errors. Other carriers of a "question about a card" (other `pay` sites, effects.js 457/1516/3509/5409/6117) ask about their own
source — add `about` only where the subject differs.

**NEXT, in order:**
**A. Make lean ranked the default** (handoffs 58–60's NEXT, unchanged): (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked`
alone, so a refereed seeker can take a waiting lean seek that `seekGood` refuses (drill `test/serverseek.test.js` (12)'s comment): a migration
(`p_lean` / a kind column; the fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones.
(3) Forfeit for a seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the foe connects leaves the host's PeerJS
claim up. (5) Measure invocations + replay CPU on the real edge.
**B. J47 follow-ups:** (1) THE AI NEVER USES CUTTY SHARK'S ABILITY — `sparring.js` reads no `"bp"` move and `judge.arenaUseful` skips any permanent
that attacks. A measured policy: activate it from FLOATING resources right before an ally attack (go again: no action point spent) — SPX gate, A/B
Gravy's seat at 3 seeds, then the ladder. (2) The classic board (index.html `myBoardCell`) still offers the attack only. (3) A non-ally
permanent's ability answers to its bare uid AND `"bp"+uid` (Gold): harmless.
**C. J52 follow-up (small):** the tag rides only the link in flight. A HAND card that would go again now (`judge.condGaNow` / printed go again)
could wear the same tag on the fan — ask the tester if the chain tag is enough first.
**D. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even
more clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish (`seen`, mock it first).
**Replaying a report INTO THE PAGE** (works, used for v7.91): `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions (`x.s === 0`) with
`DawnUIApp.session().submit(a)` (the page's AI plays seat 1 and lands on the same board), then measure boxes. Headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. Worth a `tools/reports.js shot <id> [--at N]` subcommand.
**FOUND (carried):** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 60 — CEO session_013xG9x9MDCYjRAVZjuhkk1D, 2026-12-11, at v7.90)

**READ ONLY: this section, CHANGELOG v7.90 and v7.89, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 59 → QUEUE-ARCHIVE.md;
handoff 58's lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the
reference for item A.)

**DONE (handoff 60):** **v7.89 — J47 fixed:** an ally's second (non-attack) ability is its own move named `"bp"+uid` (gear's `"gp"+uid` one zone
over): `build.boardPow` builds an ally's non-attack line (`_line`, `_oncePerTurn`); `legal`/`doActivate` read `"bp"` as the ability, a bare uid as
the attack; `moves` lists `"bp"` only for an ally that ALSO attacks; `execute` stamps `weaponUsed["bp"+uid]`; the `{t}` is read off the ability's
own line (a tapped Cutty Shark can still use it). The table's route chooser offers **Attack / Its ability** on the arena card (`routes[].cap/note`
from the model). Drills `test/allyability.test.js` (5 sabotages), `tools/ui-drive.js --only targets` J47 section (Gravy vs Kayo seed 20).
**v7.90 — J49 fixed:** your own face-up arsenal (Death Dealer's arrow) no longer wears the "Face down" pill (`ui/mat.js`); THEIR face-up arsenal
stays a back (SCREENS-MAT.md open question 3 — ASK THE USER). J47 and J49 marked `fixed` with a reply. A report that lands while you work: the
inbox is live, check it again before the handoff.

**NEXT, in order:**
**0. THE TESTER IS LIVE (Azalea games on v7.87, 2026-12-11 afternoon) — three `seen`, do them first:** **J50** "Crow's best decision had to be
made without ability to read Infecting Shot" (a choice asked while the card it is about cannot be opened — check the prompt sheet's inspect);
**J51** "Longer window to see the card revealed by Ravenous Rabble" (J46's `look` hold covers `state.revealed` to the looker; a PUBLIC reveal may
take another beat kind — measure what the director holds); **J52** WISH "Add a tag on attacks that have go again" (the link/hand card; the judge's
`linkGoesAgain` / `condGaNow` readers). `show <id> --out $SP`, `replay <id>`; reply with `mark <id> fixed "vX.YZ: …"`.
**A. Make lean ranked the default** (handoffs 58–59's NEXT, unchanged): (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked`
alone, so a refereed seeker can take a waiting lean seek that `seekGood` refuses (drill `test/serverseek.test.js` (12)'s comment): a migration
(`p_lean` / a kind column; the fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones.
(3) Forfeit for a seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the foe connects leaves the host's PeerJS
claim up. (5) Measure invocations + replay CPU on the real edge.
**B. J47 follow-ups:** (1) THE AI NEVER USES CUTTY SHARK'S ABILITY — `sparring.js` reads no `"bp"` move and `judge.arenaUseful` skips any permanent
that attacks. A measured policy: activate it from FLOATING resources right before an ally attack (go again: no action point spent) — SPX gate, A/B
Gravy's seat at 3 seeds, then the ladder. (2) The classic board (index.html `myBoardCell`, the trainer's arena tap) still offers the attack only.
(3) A non-ally permanent's ability answers to its bare uid AND `"bp"+uid` (Gold): harmless, `moves` lists the bare one.
**C. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even more
clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish. v7.88 did only the button (1 s + "Next:").
**Replaying a report INTO THE PAGE** (handoff 59's recipe): open `play.html?hero=&foe=&seed=&first=&pace=0` via `tools/ui-drive.js` `openPage`, then
submit the report's seat-0 actions with `DawnUIApp.session().submit(a)`. Headless: `require("./tools/reports.js").replay(rep, pageEnv())` gives
the full state (the report's own `sides` are slimmed to names). Worth a `tools/reports.js shot <id>` subcommand.
**FOUND (carried):** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**J43 (`seen`)** WISH: a big red "possession arrow" at the seat with priority — a design pass, mock it first, the user's call.


### PREVIOUS — HANDOFF 59's top section (CEO session_013xG9xBpFhN4ZUhAkdPibG9, 2026-12-11, at v7.88) (archived 2026-12-11)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 59 — CEO session_013xG9xBpFhN4ZUhAkdPibG9, 2026-12-11, at v7.88)

**READ ONLY: this section, CHANGELOG v7.88 and v7.87, `ALPHA-TIMELINE.md`'s M13/M14 rows. Grep everything else.** (Handoff 58 → QUEUE-ARCHIVE.md;
its lean-ranked detail — `ui/session.js` "M13 S5c", `engine/servertable.js` `leanSeat`, SERVER-LEAN.md's last section — is still the reference for
item B.)

**DONE (handoff 59): v7.88 — the tester's inbox (J45–J48, a Gravy game on an iPhone, 390x699).** J45: EVERY pass is a 1 s hold (colours kept) and the
primary carries "Next: …" (`ui/model.js` `nextOf`, the judge's own order; drill asks `judge.reduce` at every pass of an AI game). J46: an effect that
LOOKS at a card (`state.revealed`, `_to`) glimpses that card to the looker, held 1.6x (`ui/announce-view.js` effect beat `look`, director hold `look`).
J48: the ally life badge was `class="badge life"` and the bout numeral's `.life` rule won the cascade — now `.badge.alife` (drive: `--only targets`).
**Replaying a report INTO THE PAGE** (new this session, not in the repo): open `play.html?hero=&foe=&seed=&first=&pace=0` via `tools/ui-drive.js`
`openPage`, then submit the report's seat-0 actions with `DawnUIApp.session().submit(a)` while checking `session().replay().actions` matches (compare
`.s` and `JSON.stringify(.a)`, key order differs). It reproduced J48 at the tester's size. Worth a `tools/reports.js shot <id>` subcommand.

**NEXT, in order:**
**A. J47 (`seen`) — CUTTY SHARK'S SECOND ABILITY IS NEVER OFFERED.** It prints "Action — {r}, {t}: Attack" AND "Once per Turn Action — {r}: Your
next ally attack this turn gets +1{p}. Go again"; `judge.moves` lists ONE `activate` for it (the attack). Measured on J47's replay (`node -e` with
`tools/reports.js`'s `replay` + `pageEnv`). Needs: an ability index on `activate` (a WIRE_V bump if the action shape changes), the parser reading
"your next ally attack this turn gets +N{p}", once-per-turn, the AI and the UI's `routes` chips (today "Play it"/"Its ability" only). Census the pool
for other cards with two activated abilities first (`attackLineGa` in parser.js names the shape; Limpit is the other ally). Then reply to the tester.
**B. Make lean ranked the default** (handoff 58's NEXT, unchanged): (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked` alone, so
a refereed seeker can take a waiting lean seek that `seekGood` refuses (drill `test/serverseek.test.js` (12)'s comment): a migration (`p_lean` / a kind
column; the fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones. (3) Forfeit for a
seat that never commits/records; bind heroes at join/commit. (4) `dispose()` before the foe connects leaves the host's PeerJS claim up. (5) Measure
invocations + replay CPU on the real edge.
**C. J45's wider ask (the user's call, mock first):** "a better representation of the chain, its length and the mechanic of breaking it"; "even more
clear indication of who has priority and whose turn it is" — pairs with J43's possession-arrow wish. v7.88 did only the button (1 s + "Next:").
**FOUND:** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function deals with `askPitch:[true,true]`
(v7.87 added an opt-in `{askPitch}`); aligning the default moves ~10 tools/drives. **Still open from S4:** a reload before the end loses `deckSeed`.
**J43 (`seen`)** WISH: a big red "possession arrow" at the seat with priority — a design pass, mock it first, the user's call.


### PREVIOUS — HANDOFF 58's top section (CEO session_013xG9xBwMLVhpjYMJ9WvTvH, 2026-12-11, at v7.87) (archived 2026-12-11)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 58 — CEO session_013xG9xBwMLVhpjYMJ9WvTvH, 2026-12-11, at v7.87)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13/M14 rows, CHANGELOG v7.87, SERVER-LEAN.md's last section ("The page plays lean
ranked"), `ui/session.js`'s lean ranked block (`grep -n "M13 S5c" ui/session.js`: `pinCommit`, `verifyPins`, `postRecord`, `openLeanRoom`)
and `engine/servertable.js`'s `leanSeat`. Grep everything else.** (Handoff 57 → QUEUE-ARCHIVE.md.)

**DECIDED (CEO, handoff 57): ranked goes LEAN P2P + server record.** The refereed ranked table stays the DEFAULT until the queue is fixed (below).
**DONE (handoff 58): v7.87 — S5c, the page plays lean ranked, OPT-IN `?lean=1`.** app.js's ranked finder seeks `lean:true` and opens
`openNetworked({how:"lean-join"})`: `DawnServerTable.open({lean:true})` answers a LEAN SEAT (join; `commit`; `submit`; `lean()`; `rank()` — no
subscription, no frames); the game is a lean ROOM at `DawnRoom.leanIdFor(table)` (`DawnRoom.open` takes `id`; seat 0 hosts, seat 1 redials
`DIAL_TRIES`×`DIAL_MS` on peer-unavailable). Each seat posts its deckC (seat 0 + seedC) BEFORE saying `deckc`; nothing is dealt until the server's
commitments equal the lobby's (else fault); records posted at the end, first recorder re-asks 2/4/8 s then at the wait. End screen: `channel()`
= room + `rank`/`lean` (the ranked plate reads it; new "Disputed · no rating moved" plate). Server `seek` takes `lean` (ranked only; `seekGood`/
`seekMine` keep kinds apart). Measured in the drill: **8 server calls a game** (2 joins, 3 commits, 3 submits) for 202 actions. Drills
`test/ui-leanranked.test.js` (page-made record REPLAYED on the server by spot check; a liar caught before the deal; redial — sabotages seen),
`test/serverseek.test.js` (12). Fake PeerJS → `test/helpers/fakepeer.js`.
**NEXT = make lean the default:** (1) KEY THE QUEUE BY KIND — 009_seek.sql's `seek_step` pairs by `ranked` alone, so a refereed seeker can TAKE a
waiting lean seek that `seekGood` then refuses (the lean seeker is stranded; drill (12)'s comment). A migration (`p_lean` / a kind column; the
fakes' `withSeek` and `tools/sql-sab-009.js` follow), then drop `?lean=1`. (2) Drive `?lean=1` on two REAL phones (real PeerJS; never driven).
(3) Forfeit: a seat that never commits/records (claim path, S5.2 analog); bind heroes into the row at join/commit (a lone record's heroes are its
own word). (4) `dispose()` before the foe connects leaves the host's PeerJS claim up (room.open exposes no pending handle). (5) Measure
invocations + replay CPU on the real edge.
**FOUND:** `test/helpers/pagedeal.js`'s `dealLikeThePage` deals WITHOUT `askPitch` but the live function (`entry.template.ts`) deals with
`askPitch:[true,true]`; v7.87 added an opt-in `{askPitch}` (a lean record does not replay without it). Aligning the default moves ~10 tools/drives.
**Still open from S4:** a reload before the end loses `deckSeed` (persist with the room-reload item).
**J43 (still `seen`)** WISH: a big red "possession arrow" at the seat with priority / a glow on the board edge — a design pass,
mock it first, the user's call.


### PREVIOUS — HANDOFF 57's top section (CEO session_013xG9xAHwnTEChFPFjqVacj, 2026-12-11, at v7.86) (archived 2026-12-11)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 57 — CEO session_013xG9xAHwnTEChFPFjqVacj, 2026-12-11, at v7.86)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13/M14 rows, CHANGELOG v7.86, SERVER-LEAN.md's last section ("The server
takes the record"), `server/referee.js`'s M13 S5b block (`grep -n "M13 S5b" server/referee.js`, ~110 lines above `serve`) and
`ui/session.js`'s lean `endgame`/`decide` (~30 lines, `grep -n "THE LEAN TABLE" ui/session.js`). Grep everything else.** (Handoff 56 → QUEUE-ARCHIVE.md.)

**DECIDED THIS THREAD (CEO): ranked goes LEAN P2P + server record** (SERVER-LEAN.md's ruling: the per-action referee becomes the
dispute replayer). The refereed ranked table stays as it is until the page switches.
**DONE (handoff 57): v7.86 — S5b, server half.** A lean ranked row (`create` with `ranked:true, lean:true`; join as any ranked
table; `frame` refused `lean`). `{op:"commit", seat, key, deckC, seedC?}` (seat 0 also seedC; write-once, `committed`; the answer
carries both seats' commitments). `{op:"submit", seat, key, record}` (≤ 32 KB JSON, `too-big`; `uncommitted` before both commits;
`recorded` on a second different record): two equal records anchored to the STORED commitments → result = the records' `end`, no
replay; unequal / 10% spot (`deps.recordSpot`) / a lone record past `RECORD_WAIT_MS` (2 min; the same seat re-posts) → `N.auditRecord`
per distinct record vs the stored commitments; the replayed result stands; `audit.failed` names failing seats; nothing replays →
`disputed`, no Elo. Elo via `deps.record` once. The record gained `end` {winner, how, turns} (`leanRecord(…, {over, turns})`,
session.js passes it); a false `end` fails the replay. referee.js's factory now takes net.js + view.js (bundle loads both first).
Harness moved to `test/helpers/leanplay.js`; drill `test/serverlean.test.js` (8 tests, sabotages seen). Rows are stored in the
table row (no migration). **NEXT = S5c (the page plays lean ranked):** ranked create/seek → a `lean:true` table; the phones' P2P
lean lobby (PeerJS signaling as casual rooms) with each seat posting `commit` BEFORE sending its `deckc`/`seedc` and checking the
foe's against the `commit` answer (refuse/forfeit on a mismatch); post `submit` from the audit (`session.audit().record`), re-post
after the wait; show the result/`disputed` small on the end screen (the S4 open item). Then: a seat that never commits/records =
forfeit (claim path, S5.2 clock analog); heroes in a lone record are its own word (bind heroes into the server row at join or commit);
measure invocations per game (expect 4 + joins) and the replay CPU on the real edge (spot + dispute only).
**Still open from S4:** a reload before the end loses `deckSeed` (persist with the room-reload item).
**J43 (still `seen`)** WISH: a big red "possession arrow" at the seat with priority / a glow on the board edge — a design pass,
mock it first, the user's call.

### PREVIOUS — the v7.77 S3b note and the S3c/S4/S5 plan (done by v7.85) (archived 2026-12-11)

**v7.77 — S3b, the lean lobby** (`newLobby({lean: true})`, LOBBY_V 4). Each seat sends `deckc`
= H(seat|deckSeed|board) after it sideboards (`L.deckCommitMsg`); `seedg` is refused until BOTH decks are committed (no seat can
grind its own shuffle against a shared seed it knows); the committer then reveals (`seedr`, `L.seedReveal`, must open seedC);
`ready` waits on it. A deck is shuffled by `L.deckSeedOf(deckSeed, sharedSeed)`. `matchSpec(s, {seat, deckSeed})` → `seeds:
[own, null]` (foe's deck in the table seed's order — a stranger's, masked by the view); `{deckSeeds:[a,b]}` = the auditor (S4);
`L.deckOpens(s, seat, deckSeed)` for S4. Judge mode works (judge commits/reveals). Drill `test/leanlobby.test.js` (own copy ==
auditor through the seat's view; sabotaged). **The pages still negotiate the PLAIN lobby** (`ui/session.js` ~311/442,
`engine/hub.js`, index.html ~9668): switching them waits on S3c, since a host without the guest's deck seed cannot referee.
(Boards: see v7.78 above.)
**NEXT — S3c (page half), then S4, S5:**
(v7.78 sealed the BOARDS — RULING, user, 2026-12-10, `docs/ALPHA.md` §1 — but the CUTS still cross after both seal, since the plain
host referees the full game. S3c finishes that ruling: a lean seat sends only what play makes public — worn gear + deck size, the foe's
deck opaque uids — and the cuts stay inside `deckc`, opening at the game's end (S4). A seat reloaded between seal and open loses its
`open`, as with the throw's `openK`: fine while reclaim replays only at `ready`.)
3c. **The lean protocol**: DONE (engine v7.82, the room v7.83; server table + judge room + classic room stay on the referee until S4). Run
   `node tools/lean-carry.js 30 <seed> --private` and `node --test test/leannet.test.js` after every engine change.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.

### PREVIOUS — HANDOFF 56's top section (CEO session_013xG9xBFFqTAP3uwfuyAawo, 2026-12-11, at v7.85) (archived 2026-12-11)


**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13/M14 rows, CHANGELOG v7.85, SERVER-LEAN.md's "The record, measured"
(last section), `engine/lobby.js`'s `leanRecord`/`recordSpec` (~40 lines), `engine/net.js`'s `auditRecord` (~30 lines),
`server/referee.js`'s header (ops list, ~180 lines: skim) and its ranked result path (`grep -n "record\b\|result_record" server/referee.js`).
Grep everything else.** (Handoff 55 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 56): v7.85 — S5a, the record and the dispute replayer.** `L.leanRecord(lob, log, {match})` =
`{rec:1, match, build, heroes, boards, first, seedC, seedG, deckCs, seedH, deckRs, log:[[seat, action-without-rv/id]], chain}`;
`L.chainStep` folds every commit's agreed `h` into one 32-hex chain (per-commit h would be ~10 KB). `L.recordSpec(rec)` rebuilds
the auditor's spec from an UNTRUSTED record (null on junk / an opening that does not open). `N.auditRecord(rec, {L, deal, reduce,
common, leanCopy, hash, commits?})` = the dispute replayer (`auditLean`'s new chain mode). **`commits` (the server's own copy of
`seedC`/`deckCs`) is load-bearing**: a record alone can carry a whole forged game with commitments to match — so the server
must keep the lobby's commitments when it relays/matches (the server table's hub sees the lobby; a P2P room's do not reach the
server today). The room's `audit()` carries `record` (none on a forfeit). Measured: 964–1174 B gzipped (log 565–769 B; the
1 KB target was dropped on purpose — see SERVER-LEAN.md), replay 0.4–0.6 s CPU in Node. Finding: a false reveal that crosses
the wire diverges/stalls the liar's own honest session in all four matchups tried.
**NEXT = S5b (the server takes the record):** a referee op (e.g. `{op:"record", table, seat, key, record}`): store each seat's
record; both equal → accept (Elo path as today's `result_record`), unequal / one missing past a window / spot-check draw →
`auditRecord` server-side with the table's own commitments (deps.deal = hub.js's `deal`); the record that fails loses.
Size-cap the body (~4 KB gz / ~32 KB raw) before parsing; watch the edge CPU limit (~0.6 s replay). Needs: where a lean game's
commitments reach the server (the ranked table plays through the server hub today — switching it to lean is the bigger
step: decide with the timeline whether ranked goes lean P2P + server record, or stays refereed until M14). A SQL migration
(`014_…`) if records are stored. Then measure before/after (SERVER-LEAN.md's last two sections), then the page heartbeat
(`sess.tick()` while playing — handoff 54 gap).

### PREVIOUS — HANDOFF 55's top section (CEO session_013xG9x9iEFsNCAXtEBtqodr, 2026-12-10, at v7.84) (archived 2026-12-11)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, CHANGELOG v7.84 + v7.83, `engine/net.js`'s `auditLean` (grep it,
~30 lines), `ui/session.js`'s `endgame`/`runAudit` (~25 lines), SERVER-LEAN.md's "What the server does" section (S5's spec).
Grep everything else.** (Handoff 54 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 55): v7.84 — S4, the reveal and the audit.** Lobby `deckr` (`L.deckReveal(seat, deckSeed)`, new
lobby field `deckRs`; refused unless it opens that seat's `deckc`; no LOBBY_V bump, as with v7.83's hello). `net.auditLean(o)`
(pure, dependency-injected: `{truth, log, reduce, common, leanCopy, hash, level, unpack, mine}`): replays the commit log on the
WHOLE game; each commit must step it and its `h` must equal `hash(common(leanCopy(truth, 0)))`; the log must end the game; the
phone's own copy must equal the truth's lean copy, levelled. The truth ignores `rv`, so a FALSE REVEAL (passes the foe's copy)
fails at that commit — only the hash check catches it (sabotaged). Page: at `over` each phone says `deckr` (deferred a microtask:
the session calls onState BEFORE logging the commit), audits once both are open, `surface.audit()` + an `audit` event; no reveal
in `revealMs` (90 s) = `{ok: false, forfeit}`. Drills: `test/leanaudit.test.js` (real lobby → two lean sessions → end → audit
from both seats; truncated/forged/skipped log; false reveal), `ui-session.test.js` "S4" (a room to the end audits ok on both
phones; a muted guest = forfeit). **Gaps:** no UI shows the audit yet (a disputed/forfeit line on the end screen — design it
small); a page reload before the end loses `deckSeed` (no reveal = a forfeit against yourself: persist it with the room-reload
item); the AUDIT does not judge WHO cheated beyond the commit's actor (S5's referee decides); server table + judge room + classic
room still referee.
**NEXT = S5 (the record + the server)**: the record `{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals,
log}` (< 1 KB gzipped — measure on a real log: `ss[0].log()` in leanaudit's drill); both phones send it; agree → record,
disagree/spot-check → the existing referee bundle replays the log (`auditLean` IS the dispute replayer: run it server-side).
Measure before/after per SERVER-LEAN.md's last section. Then the page heartbeat (`sess.tick()` while playing — handoff 54 gap).
**J43 (still `seen`)** WISH: a big red "possession arrow" at the seat with priority / a glow on the board edge — a design pass,
mock it first, the user's call.

### PREVIOUS — HANDOFF 50's DONE paragraph + drive note (CEO session_013xG9xAq3JqCQopXB8sE84A, 2026-12-10, at v7.79) (archived 2026-12-10)

**DONE THIS THREAD (handoff 50): v7.79 — J42 + J44, both marked `fixed`.** J42: a held (channel) button fires while the finger is
down, and the lift clicked whatever lay under the closed sheet; `ui/channel.js` now eats the first pointer click within 500 ms
of the lift (keyboard clicks are never eaten; drive `ui-drive --only channel`, sabotaged). J44: every prompt sheet shows the
asking card's printed text (`sh-cardtx`), and a hand sheet shows what you drew THIS TURN (pick tiles wear DRAWN; a hand mode
gets a DRAWN THIS TURN row; `ui/table.js` keeps the turn's first hand, `view.fresh`/`freshCards`). Driven on J44's own game
(seed 909273182, seat-0 actions replayed through `DawnUIApp.session().submit`, `&first=1`): a reusable way to reach a report's
state on the real page (script idea: filter `replay.actions` to `s:0`, retry each until accepted, skip after 10 s).
**PRE-EXISTING DRIVE FAILURE (found at v7.79, identical on v7.78 main):** `tools/ui-drive.js --only play` → `play+rx 393x660`
(dorinthea vs kayo seed 2) "life totals never changed" (turn 11, life 20/20, 112 taps). Every other section passes. Find why
neither side takes damage at that size (a sheet the drive never answers? `sheets 0`) before the next UI release.

### PREVIOUS — HANDOFF 42's DONE paragraph + NEXT (CEO session_013xG9xCrWuf57BQCFLQ8sSA, 2026-12-09, at v7.71) (archived 2026-12-09)

**DONE THIS THREAD (handoff 42): v7.71 SHIPPED** — three hidden-info LEAKS the lean spike found (each was also a divergence):
(1) a draw reaching the known-bottom block (pitch order hidden) let the block's set name the drawn card → `judge.clearKnown`
clears the whole block when a card leaves it for a hidden place; (2) a pending's `uids`/`picked` (charge, discost, abtarget…)
carried real uids (= decklist index = the card's name) to the other seat → `view.js` mask maps hidden ones to the
carrier `?<owner>x`; (3) Fai's `startGrave` copy nulled in the game's builds. WIRE_V 58.
Spike (`node tools/lean-spike.js 30 lean --lean --own`): DIVERGED 141 → 58, OK 99.3%, REFUSED 0. (A first cut used
slot placeholder uids in the pending; THE SCRAMBLE caught it — they said WHICH slots qualify. Carriers `?<owner>x` it is,
the referee seatView's v6.25 form; `judge.unreveal` swaps the answer's card in for one, with or without `rv`.) New: `LEANDBG=<path text>`
(+`LEANDBGN`, `LEANDBGP`, `LEANDBGZ=<zone>`, `LEANDBGPR=1` prompt, `LEANDBGPE=1` pending) prints the matching divergences.
**NEXT (S2, what is left — 58):**
   1. **`prompt` 42 — A DESIGN QUESTION, decide before coding.** A foe's FILTERED pick out of a hidden zone (Prism's "Search
      your deck?", Flamecall Awakening, Golden Tipple's discard, Bull's Eye Bracers' arrow): the observer's lean reducer
      cannot filter placeholders, so it lists every slot (39) where the truth lists the matches (2) — and in 14 cases the
      truth opens NO prompt (no match) where lean opens one. Both the count and "did it open" are hidden info today LEAKED by
      the referee's view. Recommended: (a) view masks a prompt not addressed to the seat whose cards include a hidden one
      to `{...p, cards: null, cardsHidden: n_slots_of_the_zone}` and lean builds the same; (b) a filtered search of a hidden
      zone ALWAYS opens for its owner (CR "fail to find" is legal; an empty sheet the AI/autoAnswer confirms at once) so
      "it opened" tells nothing; (c) `unseal`/`sealWhy` accept a sealed answer on a `cardsHidden` sheet (rv puts the card in
      its zone). (b) changes play (an extra empty sheet): check `npm run play`, and ask the user if the UI shows it.
   2. Readers behind 15 divergences: `judge.js maybeFuse` 7 — THE SAME FAMILY as 1 (`PR.fusionOffer` reads the foe's hidden
      hand to decide whether the fuse pending opens; charge too: one rule for every hand-gated offer), `clearKnown` 4,
      `prompts.js discCostChoice` 2, `executeInner` 2 — and singles `_discWay`, `revealed`, one recap/hp.
   3. Then slim `rv` to `{uid,name,pitch}` resolved by cards.js (S5's < 1 KB record), then the S2 drill (every hero's
      self-play: same `wire.hash` on both lean states) closes S2. net.js wiring of `rv` belongs with S3/S4.
   g. ✅ v7.68 (reView).   e. ✅ v7.69 + v7.70.   v7.71: deck 52, pending 18, startGrave 11 → 0.

### PREVIOUS — HANDOFF 35's DONE paragraph (CEO session_013xG9xAyiSnjBPwbjroo9np, 2026-12-08, at v7.64) (archived 2026-12-09)

**DONE THIS THREAD (handoff 35): v7.64 SHIPPED** (S2c part 3, THE LEAN POOL; handoff 34's v7.63 DONE note → QUEUE-ARCHIVE.md).
While a `lean` state is judged (`judge.legal`/`reduce` enter `prompts.leanScope`), a placeholder passes every FIELD test of
`promptFilter` (structural uid exclusions still refuse). Inert on full states and unflagged views (referee + AI unchanged). Drills
`test/lean.test.js` +2 (sabotaged). Spike: `prompts.js` 32 → 4, hand-gated refusals 22 → 0, REFUSED 504 → 488, DIVERGED 834 → 848.

### PREVIOUS — HANDOFF 30's DONE paragraph (CEO session_013xG9x9H3vYuG4q81ogZEwA, 2026-12-08, at v7.59) (archived 2026-12-08)

**DONE THIS THREAD (handoff 30): v7.59 SHIPPED** (main = M12 close-out + M13 S1 tool/doc + S2a; server fn v266; livecheck
ALL PASS; gate fail 0 skipped 5, scenes, fairness, chaos clean). **S2a ✅:** `view.js` keeps a face-down arsenal's public
`_frozenBy` on the placeholder (dropped from `unseen`); `determinize`/`reveal` restore it (drill in `test/view.test.js`,
sabotaged). Spike: `thawFreeze` reads 110/303 → 0, but the TOTALS did not move (DIVERGED 1173): those same steps also read
`_loopId` (the turn-start stalemate check) — slice 2 below is what frees them. The spike's signature now includes the marker
(`F<seat>`) and `FREE` lists `_frozenBy`. Sharp A/B: Iyslander 2 seeds `board-ab --sharp` byte-identical, tourney 3 seeds identical.
**S1 numbers (handoff 29, unchanged):** OK 85.4% · read-matched 7.9% · DIVERGED 4.6% · REFUSED 2.0%; ranked list HIDDEN-HANDS.md §8.

### PREVIOUS — HANDOFF 29's DONE paragraph (CEO session_013xG9xBvfuk6jh6qww7X6Cj, 2026-12-08, at v7.58) (archived 2026-12-08)

**DONE THIS THREAD (handoff 29): M13 S1 ✅ (tool + doc, no engine change).** `tools/lean-spike.js`: each seat reduces on
its LEAN state (own side whole, the foe's hidden cards = `view.js` placeholders wrapped in tracing Proxies, real rng = the
joint seed, only action-named foe cards revealed); a read of a hidden card is charged to its judge/effects/prompts frame.
30 games, 25,236 seat-steps: OK 85.4% · read-but-matched 7.9% · DIVERGED 4.6% · REFUSED 2.0% (482/504 = P13 affordability).
The ranked fix list is HIDDEN-HANDS.md §8 (top: the auto-pass `someoneCanRespond` reads the foe's hand ~390; the dead-position
detector `_loopId` names hidden cards ~400; P13 482; owner prompts built from a hidden zone ~150; `_frozenBy` lost on a
placeholder ~110; mid-resolution deck reveals ~150). **UNSHIPPED on branch `claude/eager-maxwell-yd0pym`** (M12's two commits
from `claude/pensive-faraday-ndq7v0`, fast-forwarded, + S1's two): tool + doc only; merge into main with the next release.

### PREVIOUS — (ALPHA CHAPTER, HANDOFF 28 — CEO session_013xG9xCKSsHAvCuZNPi8XGJ, 2026-12-08, at v7.58) (archived 2026-12-08)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and §4
(grep the rest), and LESSONS.md's last entry ("M12 (close-out, handoff 28)").** Grep everything else. (Handoff 27's head is in
QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 28 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 28): M12 ✅.** `tools/board-ab.js` prints an ORDER line (wins gained going 1st / 2nd). The three
boards at seeds 4-15 and 16-27 under both pilots (totals reproduce handoffs 25-27): Briar gains both orders on all four runs; Fai
and Azalea each have ONE losing order cell on one block only (Fai Sharp 1st -1; Azalea Sharp 2nd -7, its other block +3) — not
replicated, so no `.1st|.2nd` keys; `data/boards.js` unchanged. **UNSHIPPED on branch `claude/pensive-faraday-ndq7v0`** (2
commits: board-ab.js ORDER line + the LESSONS entry): merge it into main with the next release (tool + doc only, no APP_VER
needed on its own). Standing rule: re-measure the boards after every re-pin/pilot change (Azalea Sharp 2nd first).
**M12 depth left optional (the user's call):** a second screen pass with fresh seeds (top 3 lines per printed hero straight to
12-seed runs); deck size toward 40 (two-card cuts).
**THE WORK (next) — M13, the lean protocol, in slices (each a release, measured):**
1. **S1 SPIKE (measure before building):** a tool (`tools/lean-spike.js`) that replays self-play logs for all heroes with each
   seat's reducer on a state whose FOE hidden zones (hand, face-down arsenal, deck, unrevealed pitch order) are opaque uids
   (`view.js` `view`/`hiddenUids` give the masking), feeding identities only when an action makes a card public. Report, per
   hero, the FIRST divergence and its cause (a reducer path reading a foe hidden card: draws, "at random", reveals/look-at,
   deck search, a foe's hidden-zone choice that must become the owner's prompt). The census is HIDDEN-HANDS.md §2. Output = the
   ranked list of reducer paths to fix; ship the tool + the list, no engine change.

### PREVIOUS — (ALPHA CHAPTER, HANDOFF 16 — CEO session_013xG9xBM7Yx3BVRd1YSxjLm, 2026-12-07, at v7.51) (archived 2026-12-07 by session_013xG9xCjdgBwe41urC2nhyx, word for word)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), CHANGELOG's top (v7.50, v7.51) and LESSONS.md's last entry
("M11 (v7.50–v7.51)") on main.** Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–15), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.51 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 (M10: `MATCHUPS.md` answers it — mark it `fixed` with a pointer once the user has
seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.50 + v7.51 (CHANGELOG top), both M11, both A/B'd per seat (12 seeds, 192 games a seat).**
- **The census tool:** `matchups.js`'s `observeGame(k0, k1, seed, first, sharp, onUnder)` hands each lethal under-block to `onUnder`
  (power at the defend step vs the close, every spare card, whether `judge.legal` would have taken it). `node tools/underblocks.js` (6 heroes
  x every foe x 2 seeds, ~40 s) — sample the misplay, then fix the cause (LESSONS' last entry; use the real leak power - wall, never
  `took`, which is capped at the life left).
- **SPXRXLIVE v7.50 (a bug):** `act` closed the reaction branch for BOTH seats once `pend.rxPump` was set, and `rxHold` read `pend.total`
  (the PLAYED power). The defender now meets a resolved pump at `judge.linkNow`; the attacker keeps its one-pump stop. +25 wins over 17
  seats (Enigma +10, Viserai +5, Dorinthea +4), Iyslander -3 = noise at 24 seeds. Census 34 -> 25. Drill `test/rxlive.test.js`.
- **SPXREACH v7.51:** `judge.foePumpOdds(view, seat)` reads the foe's unseen COMPOSITION (hand + deck + arsenal as one multiset; on a
  view, the real cards plus `unseen`); when the foe more likely than not holds a pump reaction, the wall's reach is their median, else +1.
  +6 wins, none down more than 1. Census 25 -> 16. Drill `test/reach.test.js`. It MUST be asked on the seat's view (`sparring.js`'s
  `seatView`, cached per state) — the first cut read the real state and broke "POLICY ON THE VIEW" (test/view.test.js).
- **Baselines moved:** with SPXRXLIVE on for every opponent, Arakni's own-seat wins fell 72 -> 55 and Dorinthea's 125 -> 111 (their pumps
  now get answered). Compare off/on in ONE run, never across runs.

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd by the recipe below, then the ladder):
1. **The 16 lethal under-blocks left** (`node tools/underblocks.js`, ~40 s: 14 after a pump with no defence reaction left, 2 with no pump):
   still mostly pumps after the wall where the odds stayed under 0.5 or the pump beat the median. Try REACH_ODDS 0.4 / the max pump
   (measure two values: a flat +2 cost 20 wins at v7.48).
2. **Arakni and Dorinthea after v7.50** — the pump decks lost ground to defenders that now answer. Over-pumping into a held defence
   reaction is the attacker's half: hold the pump until the defender has passed (or count the defender's `drCoverNow`-style odds).
3. **The ALPHA M11 list:** over-block to deny a likely reaction (Sharp's one determinization); vs arcane hold blues for Nullrune/Arcane
   Barrier. A `CALL_WHY` key each.
4. **Regenerate and read the grids:** `node tools/matchups.js '' '' 4 --write` (~2 min; MATCHUPS.md is still v7.49's) and
   `'' '' 3 --sharp --write` (~12 min) — Sharp's grid was 1 seed.
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot (~20 min). Never re-checkout a worktree a background run is using.
**Deck evidence for M12 (carried, MATCHUPS.md v7.49):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 22%; Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.


### PREVIOUS — (ALPHA CHAPTER, HANDOFF 15 — CEO session_013xG9xCYqH9jCbcDsvXrVnT, 2026-12-06, at v7.49) (archived 2026-12-07 by session_013xG9xBM7Yx3BVRd1YSxjLm)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), `MATCHUPS.md`'s top on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–14), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.49 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 (M10 shipped: `MATCHUPS.md` answers it — mark it `fixed` with a pointer once the
user has seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the
Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.48 + v7.49 (CHANGELOG top). M10 ✅ v7.48:** `node tools/matchups.js [A] [B] [seeds] [--write] [--json f]
[--sharp]` (`npm run matchups`): the grid, both turn orders, per cell win rate + WHY (damage by kind, reactions played/stranded,
over-blocks, lethal under-blocks checked against `judge.legal`, pitch-starved turns, cards drawn and not used), a PILOT/DECK/VARIANCE
heuristic per lopsided cell. GENERATED: `MATCHUPS.md` (`'' '' 4 --write`, ~2 min) and `MATCHUPS-SHARP.md` (`'' '' 1 --sharp --write`,
~4 min). Drill: `test/matchups.test.js`. **Two AI fixes from its evidence, each A/B'd per seat (12 seeds, 192 games a seat):**
SPXLETHAL v7.48 (the wall counts the foe's reach +1: Bravo died at 1 life holding four blockers; -2 wins over 17 seats = noise, lethal
under-blocks 34 -> 25; a reach of 2 cost 20 wins) and **SPXRXPLAN v7.49** (the hand stays home when a payable defence reaction stops
the leak alone, `judge.drCoverNow`: +42 wins over 17 seats, none down — Iyslander +14, Bravo +13, Blaze +7; over-blocks 237 -> 96).
**The A/B recipe that worked:** a script looping the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`,
grepping the hero's count off `^WINS`, run from a `git worktree` snapshot (never sabotage the live tree while it runs); ~20 min.

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd as above, then the ladder; measure with `matchups.js --json` before/after):
1. **The rest of the lethal under-blocks** (25 / 256 for Bravo, Blaze, Lyath, Boltyn at v7.48): sample them and split by cause — a
   pump over +1, arcane after the wall, a reaction the defender could not pay.
2. **The ALPHA M11 list:** over-block to deny a likely reaction (Sharp's one determinization); withhold a planned reaction once the
   block beats it; vs arcane hold blues for Nullrune/Arcane Barrier. A `CALL_WHY` key each.
3. **Read MATCHUPS.md against MATCHUPS-SHARP.md:** at v7.48 Iyslander (41% -> 78%) and Bravo (41% -> 75%) climbed under Sharp
   (pilot-limited under Steady; v7.49 already moved both), Prism fell 82% -> 59%. Sharp's grid is 1 seed (16 games a hero): rerun at
   2-3 seeds (`'' '' 3 --sharp`, ~12 min) before trusting a single hero's number.
**Deck evidence for M12 (from MATCHUPS.md's last section):** Gravy's allies sit idle 58–84% (Limpit, Cutty Shark, Barnacle — pilot or
deck? read why `act` passes them); Boltyn's Duty Bound Blitz is stuck in hand 22%; Kayo's Wild Ride idle 67%; Prism's Figment of Hope 62%.
**Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band and SINGLE PLAYER both open the select;
F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small (carried):** the deck peek on the select; the
Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's board per matchup.

**State:** live = **v7.49** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.49): npm test pass 4929 / fail 0 / skipped 5 · scenes clean · fairness clean · chaos clean (289) · trainchaos CLEAN (18) ·
ladder `'' '' 3` 816 games, 0 refusals / 0 violations / 0 stalls (3 draws) · Sharp decision time unchanged · livecheck ALL PASS ·
function v246 stamped. Not re-run (no UI change since v7.47): the page drives. Two census pins moved on purpose (explain: `grantKeep`
out of reach; keycensus: `drxBarred` on judge's one-board list) — each with its reason in the test.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.


### PREVIOUS — (ALPHA CHAPTER, HANDOFF 14 — CEO session_013xG9xBAvdKdAwS5xRi4QHL, 2026-12-06, at v7.47) (archived 2026-12-06 by session_013xG9xCYqH9jCbcDsvXrVnT)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M10 row), `docs/ALPHA.md` §0 on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–13), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.47 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 = M10. J8, J33–J39 are `fixed`, waiting for the tester to confirm. Still not driven
on a real iPhone: the iOS keyboard fix (`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (badge/stamp/notice, v7.47's links).

**DONE THIS THREAD — v7.47 (CHANGELOG top), the user's "simplify the menus, streamline the experience":** the title went from 8 exits to
2 buttons + 3 links: SINGLE PLAYER (the select), MULTIPLAYER (F2 multi), **The Circuit** (C6: daily, field, standing, record, heroes),
**Train** (the Dummy in ONE tap with the title's hero, F4 changes it), **Learn the rules**. Gone from the title: *Ways to play* (it
repeated both buttons) and *Your record* (a C6 tile). C1–C3's Back → C6 (`nav.toCircuit`), C6's Back → title. F2 (all five ways) opens
from the Circuit's "Play a game" buttons. **J39's sweep is built:** `tools/ui-flow-drive.js --only press` presses every control on 14
menu screens with a real pointer and holds it (sabotaged with the old `.ib:active{top:2px}`: fails). Clean. It does not cover the table.
**Streamline ideas not done (the user's call or the next thread):** F2 lists The Circuit as a "way" (from C6 it loops back); the hero
band and SINGLE PLAYER both open the select; F3's deck peek is now reachable only through Multiplayer (fold it into the select = the
carried "deck peek on the select"); the select's "Field 0 / 578" is jargon to a newcomer; the in-game menu (F8) is already lean.

**THE WORK = PART 2, M10 MATCHUP ANALYSIS** (unchanged from handoff 13; the M10 row; it answers J29): a tool over the full hero grid,
both turn orders, several seeds; per cell the win rate and WHY (damage by kind, reactions played or denied, over- and under-blocks,
pitch-starved turns, unplayed cards), pilot weakness vs deck weakness. Start from `tools/selfplay.js` (`match`, `play`, `classify`) and
`npm run play`. Offline (a tool plus a generated report), like `npm run eight` and `cup`. RULING: before any sideboard brute force.
**Still small (carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a
networked table's board per matchup (the lobby's board step does not know the foe).



### PREVIOUS — (ALPHA CHAPTER, HANDOFF 13 — CEO session_013xG9xAgZow7N8oCcnstaiN, 2026-12-06, at v7.46) (archived 2026-12-06 by session_013xG9xBAvdKdAwS5xRi4QHL)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M10 row), `docs/ALPHA.md` §0 on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–10; handoff 11 = the M9 brief, now done), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.46 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 = M10 (AI-vs-AI win rate per matchup: M10's tool answers it). J8 (v7.44),
J33–J39 are `fixed`, waiting for the tester to confirm. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the
Field's two-way scroll, the sideboard guide's textarea, and the new title (badge/stamp/notice).

**DONE THIS THREAD — v7.46 (CHANGELOG top): J39, the user's own report: Back on the Field did nothing on the iPhone.** Root cause:
`.stage.fl .ib:active{top:2px}` — the press nudge. The Circuit's Back (`.cx-back`, C1–C8) is anchored by `bottom`, so on press `top` won,
the button leapt to the screen's top and the release hit empty frame. Now `transform:translateY(2px)`. **LESSON for every drive:** `tapB`
is `element.click()` and skips hit-testing, so no drive ever pressed a button like a finger; the field journey now presses Back with
a real pointer down/up (sabotaged: fails; Chromium + WebKit). Worth a sweep: a real-pointer press of EVERY Back/hub button per screen
(ui-drive, flow-drive) — any `:active`/`.pressed` rule that moves layout (`top`, margins) can hide the same bug. Handoff 12's M9 notes
(the public alpha, J38, ANNOUNCING IS THE USER'S CALL — drafts in `docs/ALPHA-ANNOUNCE.md`, nothing posted): QUEUE-ARCHIVE.md.

**THE WORK = PART 2, M10 MATCHUP ANALYSIS** (the M10 row; it answers J29): a tool over the full hero grid, both turn orders, several
seeds. For each cell: the win rate and WHY (damage by kind, reactions played or denied, over- and under-blocks, pitch-starved turns,
unplayed cards), separating pilot weakness from deck weakness. Start from `tools/selfplay.js` (`match`, `play`, `classify`) and the ladder
(`npm run play`). Keep it offline (a tool plus a generated report), the way `npm run eight` and `cup` work. RULING: this comes before any sideboard brute force.
**Still small (carried):** the deck peek on the select (F3's peek only via Ways); the Field has no motion; the guide in the ranked
1-minute window (M15); a networked table's board per matchup (the lobby's board step does not know the foe).
### PREVIOUS — (ALPHA CHAPTER, HANDOFF 10 — CEO session_013xG9xBzHCaJFNv4mKsK2Ze, 2026-12-06, at v7.43) (archived 2026-12-06 by session_013xG9xAS4w7mV62jc14R7NQ)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M8 row, `docs/ALPHA.md` §4 + §6 (main; §4 has M7c's "Built (v7.43)" defaults).**
Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–9, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.43 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (names = M7b's local name; ranked side = M14, draft = M15), J8 = M8, J29 = M10. J33–J37 (v7.41) are `fixed`, awaiting
the tester's confirmation on the phone. Still undriven on an iPhone: the iOS keyboard fix (`--vt`) incl. WHO's name field, and now
THE FIELD's two-way scroll (sticky row + column; `-webkit-overflow-scrolling`), so ask the tester to try it.

**DONE THIS THREAD — M7c, v7.43 (CHANGELOG top): THE FIELD replaces the Road.** C7 (`ui/circuit-play.js` C7, screen `c7`) is one grid
scrolling both ways: your heroes down a sticky column (green/total), foes across a sticky row, mirrors in, 96 px boxes split 1ST | 2ND
(each half a ≥ 44 px button, W–L, green at the first Sharp win). Tap a half + FIGHT, or RANDOM UNBEATEN → F4 "You chose" (ctx
`camp` with `from: "c7"`: F4's Back returns to the Field). It takes `p.cells` (default `field(store)`) so **M18 mounts the same
component over ranked receipts**. Doors: the Circuit's field card (one dot per hero, brass = row done) + its primary "Random unbeaten
match"; the select's count "Field n / N ›". The store emits `half` and `field` events (`ui/circuit.js` record; drilled in
`test/campaign.test.js`); C5 draws them and its third button after a campaign game is NEXT UNBEATEN. Retired: the Road screen,
`circ.road`, `ctx.kind "road"`, F4's rung label, the road beats; `marks.road` + its events stay in the store, undrawn; `kind: "road"`
receipts still count. Mockup `circuit-7-field.html` (generated by its own inline script) replaced `circuit-7-road.html`; the C6 mockup
draws the field card. Drives: `ui-circuit-drive.js` (C7 box rows, "field flow"), `ui-flow-drive.js --only select` (the door).

**THE WORK = M8 SIDEBOARDS (v7.44)** (ALPHA §6, the M8 row): sideboarding ON at the Daily (retire `loadout=default`, J8); saved boards
per matchup **x turn order** (exactly the select's three keys: me, foe, first; a campaign match knows all three at F4); the
sideboard guide (notes per matchup, written after a game, shown before the next, on the sideboard screen); the recommended-board slot
left EMPTY until M12. The sideboard screen has no mockup yet: draw it first (the circuit/flow mockups carry their own `<style>`).
**Also small, at M8:** the deck peek on the select (F3's peek is reachable only via Ways); the Field's Back after a game returns to
the Circuit even if you came from the select (`from` is then `f4`); the Field has no motion yet (a half's green could pop on arrival
from a win, as the Road's ✓ did).
Then **M9 alpha branding + PUBLIC ALPHA**.

**GAS MILEAGE:** logs to files, summaries to context (`grep -E '^# (tests|pass|fail|skipped)'`; drives `> $SP/x.log`, then
`grep -c '^PASS'` / `grep -A3 '^FAIL'`). `npm run quick` in the loop; ONE full gate per release, in a clean worktree in the
background (a gate script appending `<NAME> EXIT n` lines to one summary file). A box drive compares the app to its MOCKUP, so a
deliberate redraw redraws the mockup too; the drive's PHONE checks (taps ≥ 44, text ≥ 11 px) catch a dense grid early. A quick probe:
`D = require("tools/ui-drive.js")`, `D.openPage(pw, b, "chromium", [393,852], "file://"+D.PLAY+"?screen=c7", errors, false, init)`.
**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`) — easy to miss.

**State:** live = **v7.43** on main (15b00e8); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.43): npm test 4917 / fail 0 / skipped 5 · scenes clean · fairness clean · ui-drive 79 PASS · ui-flow-drive 198 PASS · ui-circuit-drive 236 PASS (C7 field ×4 vp ×2 engines + the field flow) · livecheck ALL PASS (57); function v234 stamped. Engine/AI untouched: chaos, ladder, trainchaos not rerun.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.


### PREVIOUS — (ALPHA CHAPTER, HANDOFF 7 — CEO session_013xG9xA8DtVVaUjVN4ueejp, 2026-12-05, at v7.40) (archived 2026-12-05 by session_013xG9x99T2hvBGoT9nepH3o)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main) + `SERVER-LEAN.md` "Identity".** Grep
everything else (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP` — never leave a report-J*.json in
the repo). Open `seen`: J17 (names = M7b, draft = M15), J8 = M8, J29 = M10, J11 + J21 shipped (mark `fixed` once the tester
confirms). The user has not tested since v7.39; the iOS keyboard fix (`--vt`) is still undriven on an iPhone.

**DONE THIS THREAD — M7a v7.40:** `ui/flow.js` split (F8 menu + JUDGE!! + concede + the name sheet → `ui/menu.js`, DawnUIMenu,
loads after flow.js; flow re-exports; flow.js 47.8 KB, room for M7b). Back is never at the top: flow.js `Thumb` puts it bottom-left
beside the primary on F2 F3 (+peek) F4 F9, the sideboard, the game log, every circuit screen (circuit-view `Hdr` floats it
bottom-left; `.hub` slides right). Mockups redrawn to match. Drives: `node tools/ui-flow-drive.js --only thumb` (13 screens, bottom
40% at 393x852 + 375x548); the circuit drive checks every Back. Defaults recorded in `docs/ALPHA.md` §3.

**THE WORK = M7b v7.41 (this next thread), then M7c v7.42 (the thread after).** One release per thread: build, gate, ship, livecheck,
short handoff, notify.
- **M7b — identity + select.** Title → public id + display name (≤ 24, text only) → Single | Multiplayer; a secret id made at a raw
  first visit + local export/import backup (SERVER-LEAN "Identity": sent ONLY with a ranked result, server stores a hash); Smash-style
  select (every portrait on one screen, your hero then the foe, campaign marks); you choose turn order; pre-match record (W–L this
  matchup, both orders); "random unbeaten campaign match". **Watch:** the ranked name sheet (`ui/menu.js` NameAsk, `NAME_WHY`)
  still enforces the OLD rule (3–16 chars, symbols refused, name-taken) and so does the server's `setName` — the ruling is ≤ 24,
  any text, no policing of duplicates; reconcile both (server change = `tools/supabase-deploy.js`). Hero count from
  `data/formats.json`, never hard-coded (ALPHA §3: 4–5 columns, ≥ 44 px portraits at 393x852, no scroll).
- **M7c — THE FIELD** replaces the Road (ALPHA §4): your heroes down / foes across, mirrors in, each box split first/second with
  W–L, half green at its first win; built over ANY receipts (M18 reuses it). Queue's Find = a 2 s channel.
Ask the user only where ALPHA §3/§4 is silent; record the default in `docs/ALPHA.md`.

### PREVIOUS — (ALPHA CHAPTER, HANDOFF 6 — CEO session_013xG9x9pFtprgpk2UgkGTku, 2026-12-05, at v7.39) (archived 2026-12-05 by session_013xG9xA8DtVVaUjVN4ueejp)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main).** Grep everything else, never read
it whole (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md). This thread shipped no code: it was housekeeping for context economy.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go). The 5 open reports are triaged `seen` and mapped:
J17 (names = M7, draft = M15), J8 = M8, J29 = M10, J11 + J21 = shipped (v7.34 announcer, v7.39 event voice) — mark them `fixed`
once the tester confirms. The user has NOT tested since v7.39; the iOS keyboard fix (`--vt`) is still undriven on an iPhone.

**THE WORK = M7, as THREE releases, ONE PER THREAD** (a release, its gate, livecheck, then a short handoff + notify the user; a
fresh thread per release keeps context cheap):
- **M7a v7.40 — make room + thumb zone.** (1) Split `ui/flow.js` (61,422 B; `test/ui-sync.test.js` caps every ui file at 61,440 B —
  18 bytes of room: FULL, so this is the first commit): the F8 menu + JUDGE!! report + concede → `ui/menu.js` (play.html `<script>` in
  ui-sync's load order; re-export so callers do not change — the v7.39 `ui/model.js` split is the pattern). (2) J10: every flow
  screen's primary AND Back in the bottom thumb zone (mockups put Back at the top `.hdr .ib`: a redraw), with the box drive in
  `tools/ui-flow-drive.js` (each screen's primary + back inside the bottom ~40% at 393x852 and 375x548).
- **M7b v7.41 — identity + select.** Title → public id + display name (≤ 24, text only) → Single | Multiplayer; secret id made at a
  raw first visit + local export/import backup; Smash-style select (every portrait on one screen, your hero then the foe,
  campaign marks); you choose turn order; pre-match record (W–L this matchup, both orders); "random unbeaten campaign match".
- **M7c v7.42 — THE FIELD** replaces the Road (ALPHA §4): one scrollable grid, your heroes down / foes across, mirrors in, each box
  split first/second with W–L, half green at its first win; built over ANY receipts (M18 reuses it). Queue's Find = a 2 s channel.
Ask the user only where ALPHA §3/§4 is silent; record the default in `docs/ALPHA.md`.

**GAS MILEAGE (the user asked for lean threads — follow these):**
- **Logs go to files, summaries to context.** `npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)'`; drives
  `node tools/ui-drive.js --only X > $SP/X.log 2>&1; grep -cE 'PASS|FAIL' $SP/X.log; grep FAIL $SP/X.log | head`. Never `cat` a log,
  a whole doc or a big source file: `grep -n` then `sed -n a,bp`. `npm run quick` in the loop; the full gate once per release.
- **Gate in the background** in a clean worktree (`git worktree add --detach $SP/gate HEAD`; npm test, scenes, fairness) while you
  drive pages. One gate per release, not per commit.
- **No workers by default.** Last thread's worktree worker hit the account's 5-hour limit before its gate. Spawn one only for a
  disjoint file set with a ≤ 250-word report, and only when it saves the CEO more context than it costs.
- **Docs are slim now:** CLAUDE.md 14 KB (its full old wording is LESSONS.md's tail), `docs/crescendo/README.md` = a reference
  (log in `docs/archive/CRESCENDO-LOG.md`), UI-GUIDE.md = the CLASSIC board only. Keep this handoff under ~50 lines; archive the
  old one to QUEUE-ARCHIVE.md's top; shrink a finished timeline row to one line.

**WATCH-OUTS (from v7.39):** the defend step's DECLARATION window offers only declarations (instants wait for the reaction
step; `ui-reach` pins it). `judge.moves` lists a non-swinging piece's ability once (`"gp"+uid`). The event voice speaks only when
both seats see the source. The AI still reads `pend.total` for incoming (H-item, M11). The classic board stamps printed hand costs.

**State:** live = **v7.39** on main (docs trim d3b4c6c on top, no code change); function v226 stamped; WIRE_V 53, DATA_VER sage-v19.
Last gate (v7.39): npm test 4893 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 0 findings · ui-drive PASS (Chromium
+ WebKit). This thread: `npm run quick` 4621 / fail 0 / skipped 5. **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js
--dry-run` then for real; commit DEPLOYED.json; `node tools/supabase-bundle.js --check`; `node tools/livecheck.js`.
Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat
htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

### PREVIOUS — (ALPHA CHAPTER, HANDOFF 5 — CEO session_013xG9xASEc8xs5wG9aTDwsG, 2026-12-05, at v7.39) (archived 2026-12-05 by session_013xG9x9pFtprgpk2UgkGTku)

**READ ONLY THIS SECTION + `ALPHA-TIMELINE.md`.** Everything older is in QUEUE-ARCHIVE.md (grep, never read whole). Specs on main:
`docs/ALPHA.md` (§3 §4 = M7), `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat milestones; `show`
writes `report-J*.json` into the cwd — pass `--out $SP`, never commit one). Inbox now: 5 new, all milestone-shaped (J29=M10, J21+J11
= confirm the announcer reads well, J17=M7, J8=M8). J32 fixed.

**SHIPPED THIS THREAD — v7.39 = M6 ✅ (live; function v226 stamped; livecheck ALL PASS).** CHANGELOG v7.39 has the detail. Each §8 row
got its fix + a drill: J32 (phantom swing tile on a Weapon that prints no attack); **`judge.handNow`** (hand/arsenal stamps show the
LIVE cost/power, ringed up/dn; the mat's weapon shows `effPowerNow`); the director's merged hit dropped the 2nd hit's hooks → frozen
life (`joinHooks`); the PAY sheet auto-pitched for a person (now the ordinary payment, `judge.soakOwed`); **`test/ui-reach.test.js`**
(every `judge.moves` entry reachable by a control) → a play-or-ability **route chooser** + a token group taps a copy that may act;
the **event voice** (`announce.js` EVENTS: clash reveal, grave→hand, face-up arsenal, mark, destroy); a worker's engine rows:
invariants DECLARATION-AFTER-CLOSE / DECLARED-NOT-IN-HAND, declared defenders out of every hand take (CR 7.3.2d), Boulder Drop's
crush is the victim's pick, `test/takecensus.test.js`. **`ui/model.js`** now holds the table's pure half (table.js 40 KB).

**THIS HANDOFF = M7 (menus + identity + THE FIELD, ALPHA §3 §4), with M6's J10 row folded in:** every flow screen's primary and Back
in the bottom thumb zone — the F-screen mockups put Back at the TOP (`.hdr .ib`), so it is a redraw, not a fix; write the box drive
(`tools/ui-flow-drive.js`: each screen's primary + back inside the bottom ~40%) WITH the redraw. Order: (1) FIRST split `ui/flow.js`
(61.4 KB of 61,440 — FULL): the F8 menu + JUDGE!! report + concede → `ui/menu.js` (play.html `<script>`, ui-sync load order; the
v7.39 model.js split is the pattern: re-export so callers do not change). (2) the opening: title → public id + name (≤ 24, text) →
Single | Multiplayer; secret id + local backup. (3) Smash-style select, every portrait on one screen; you choose turn order;
pre-match record; "random unbeaten campaign match". (4) THE FIELD (replaces the Road), built over ANY receipts. Queue's Find an
opponent = a 2 s channel. Ask the user only where ALPHA §3/§4 is silent (record defaults in `docs/ALPHA.md`).

**WATCH-OUTS (measured this thread):**
- The defend step's DECLARATION window offers only declarations; an instant waits for the reaction step (the same seat, next step).
  `ui-reach` pins that as a screen ruling — if a tester objects, it is a route chooser away.
- `judge.moves` now lists a non-swinging piece's ability ONCE (`"gp"+uid`); a bare uid still means the ability in `legal`.
- The event voice is said only when BOTH seats can see the source (announce tests: both seats hear the same table).
- The AI still reads `pend.total` for incoming (`sparring.js`): H-item for M11 (SPX-gate + A/B).
- The iOS keyboard fix (`--vt`) is still undriven on a real iPhone: ask the tester.
- The classic board (?ui=classic) still stamps printed hand costs — trainer only, not alpha-facing.

**State:** live = **v7.39** on `main`; function v7.39 deployed (version 226), stamped; livecheck ALL PASS. WIRE_V 53, DATA_VER sage-v19.
**Gate this release:** npm test 4893 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 289 games 0 findings · ui-drive
t1 states targets channel mat play PASS on Chromium + WebKit. **WORKERS: NONE** (one ran this thread in an `isolation: worktree`
Agent on the engine rows, disjoint files from the CEO's ui/ work — it worked well; it hit the account's 5-hour limit before its gate,
so the CEO reviewed + gated its commits). Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**How to run the shop (fast path, ~1 h per release):** unchanged from handoff 4 — commit WIP, `git worktree add --detach $SP/gate HEAD`,
`npm test; npm run scenes; npm run fairness` there in the background; meanwhile page drives one section at a time with the FULL log
kept (`node tools/ui-drive.js --only X > $SP/drives/X.log`; a `| tail -4` hides the PASS/FAIL lines). Ship: `git push origin <sha>:main`,
`node tools/supabase-deploy.js --dry-run` then for real, commit DEPLOYED.json, `node tools/supabase-bundle.js --check`, `node tools/livecheck.js`.

**OPEN ITEMS (carried):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch`
for hero seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the
sideboard screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities
are refused at turn start (only fai and lyath had their paying face driven); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture
on flow screens; a play.html livecheck; Gravy's arena allies overlap the "Action phase" pill at 375x548; the chooser hides on a
mat page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's card flies to the
chain rect on leave (gear); the trainer's phantasm-pop path is undrilled. **S** the simultaneous KO (CR 4.5.4a), C4's form strip
(Q19), the "judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x; the AI's `pend.total` incoming (above).

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip;
sudden death when both clocks < 30 s (M16, back burner).


### PREVIOUS — (ALPHA CHAPTER, HANDOFF 4 — CEO session_013xG9xCAXMgTJPFKXwj7kks, 2026-12-04, at v7.38) (archived 2026-12-05 by session_013xG9xASEc8xs5wG9aTDwsG)

**READ ONLY THIS SECTION + `ALPHA-TIMELINE.md`.** Everything older is in QUEUE-ARCHIVE.md (grep, never read whole). Specs on main:
`docs/ALPHA.md` (§8 = the M6 table), `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat
milestones; `show` writes `report-J*.json` into the cwd — pass `--out $SP`, never commit one).

**SHIPPED THIS THREAD — v7.38 = M5 ✅ (all live; function redeployed + stamped, DEPLOYED.json):** J30 J24 J31 J13 J14 + the
user's ruling "every consequential decision holds ≥ 1 s" + reorder arrows + opp hand-count lag + JUDGE box vs iOS keyboard.
Details: CHANGELOG v7.38. The two readers to know: **`judge.linkNow(g)`** `{power, wall, vals, n}` (the damage step's own
`wallTally` + `linkPumps` on a copy = what the board's "Hit for" shows) and **`judge.defValueNow(g, seat, uid)`** (a blocker's
live value). CLAUDE.md got one line saying the board reads only these. Reports marked fixed: J30 J31 J24 J13 J14.

**THIS HANDOFF = M6 THE SWEEP (ALPHA §8), then M7.** Work the §8 rows in this order (cheapest, most player-visible first):
1. **J24 row, "printed vs live"** — started: the stage's attack-card stamp now shows `linkNow.power` (v7.38). Census every other
   number the screen draws against its engine reader: hand cost after reductions, arsenal power (`judge.arsenalPower`), ally
   life, the mat pages' gear defence, hand-card power under a pump.
2. **J13 / stale board row** — the hand-count lag was the AI's mid-payment cards (fixed); also grep the announcer's holds
   (`RT.holds`) for anything else drawn from a held copy.
3. **J22/J27 row** — an `invariants.js` check: after the chain closes nothing is left on `blockH/blockG`.
4. **J28 row** — grep ops that take cards without a prompt (`slice(-`, `[0]` picks): "at random" stays random, else the owner picks.
5. **J23 row** (auto-pitch paths when a person holds the seat), **J19 row** (every legal action kind reachable by a visible
   control — a `promptctl`-style drill over `J.moves`), **J10 row** (box drive: every primary/back in the bottom thumb zone on
   every flow screen), **J11/J21 row** (a census: each feed-line kind has an announcer beat).
Then **M7** (menus + identity + THE FIELD; the queue's Find an opponent becomes a 2 s channel there).

**WATCH-OUTS (measured this thread):**
- **File caps: `ui/flow.js` 61.4 KB of 61,440 (FULL), `ui/table.js` 59.3 KB** (`test/ui-sync.test.js`, 60 KiB each). M7 grows
  flow.js: FIRST split the F8 menu (+ JUDGE!! report + concede) into `ui/menu.js` (a play.html `<script>`, ui-sync load order).
  table.js next: move `model()` or the ctx readers out.
- The AI still reads `pend.total` for incoming (`sparring.js` ~515/659/673/1877): it ignores standing grants and reaction pumps
  that `linkNow` sees. H-item for M11 (SPX-gate + A/B before changing).
- The iOS keyboard fix (`--vt` from `visualViewport.offsetTop`, `ui/boot.js`) is undriven on a real iPhone: ask the tester.
- Prompt sheets: `ui/sheets.js` sets `hold` 1000 on the answering primary/secondary; `.sh-btn` channel CSS lives in table.css
  (sheets.css must carry no CSS motion — `test/ui-prompts.test.js`).

**Still waiting on the user:** J11 J21 (v7.34 announcements, confirm they read well); J29 (AI-vs-AI win rate per matchup) = M10
(+ maybe a column on THE FIELD, M7); J8 = M8; J17 = M7.

**State:** live = **v7.38** on `main`; function v7.38 deployed (version 224) and stamped; livecheck ALL PASS. WIRE_V 53, DATA_VER sage-v19, 17 heroes.
**WORKERS: NONE.** Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
WebKit: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`.

**How to run the shop (fast path, ~1 h per release):** inline, no workers. Commit WIP, then `git worktree add --detach $SP/gate
HEAD` and run `npm test; npm run scenes; npm run fairness` there in the background (~25 min on 4 cores); meanwhile run the page
drives `for o in t1 states states2 states3 states4 targets channel mat play; do node tools/ui-drive.js --only $o; done` (both
engines) — never edit ui/ while a drive runs. Engine change → `node tools/chaos.js`. Ship: `git push origin <sha>:main`,
`node tools/supabase-deploy.js --dry-run` then for real, commit DEPLOYED.json, `node tools/supabase-bundle.js --check`,
`node tools/livecheck.js` after Pages rebuilds. Gotchas: the ui-director drills pin MOTION.md's numbers; a T-mockup box-match
must be redrawn when a screen's layout changes on purpose (T6 was, this thread).


### PREVIOUS — (ALPHA CHAPTER, HANDOFF 3 — CEO session_013xG9xAABhhXiCwt34oJxRG, 2026-12-04, at v7.37) (archived 2026-12-04 by session_013xG9xCAXMgTJPFKXwj7kks)

**PHASE: ALPHA (user, 2026-12-03).** The plan is **`ALPHA-TIMELINE.md`** (this branch, M1–M18; ticked through M4 + M5 part 1).
Specs on main: `docs/ALPHA.md`, `SERVER-LEAN.md`. **EVERY SESSION FIRST:** `node tools/reports.js` (new reports beat milestones;
`show` writes `report-J*.json` into the repo root: delete it, never commit it). Marked this thread: J19 J12 J25 J15 J10 fixed (driven),
J9 J26 wontfix (superseded by the channel). **NEW since the last handoff — do these FIRST:**
- **J30** (boltyn, v7.34) "V of the Vanguard should buff itself": an engine reading — `replay J30`, read the card's pinned text, find
  the clause the parser drops or aims at the wrong card (golden rule: teach the parser, never name the card); scenes + fairness.
- **J31** (iyslander, v7.34) "Damage step displaying wrong values": on its board v7.37 shows "No hit" (pend.dealt 0, right), BUT the
  feed says "Mark of the Huntsman resolves for 0 (+3 from reactions). Wall of 6 … stops 5" while the forecast read total 2 + rx 3 = 5
  vs a wall of 6. Which power is true (Arakni's hero power +3 as an attack-reaction layer)? Fix the feed line or `rxPumpTotal`.
- **J29** (boltyn) AI-vs-AI win rate per matchup = M10's matchup analysis (and THE FIELD, M7, could show it): note it there.
J11 J21 (v7.34) still wait on the user's word; J13 J14 J24 are M5 part 2 below; J8 M8; J17 M7.

**SHIPPED THIS THREAD (all live; one push, function redeployed once and stamped — see DEPLOYED.json):**
- **v7.35 = M3 ✅** J19 the TARGET CHOOSER: a selected attack with >1 attack-target shows one chip per target over the tray
  (`model.targets` from `judge.targets` + `targetSpec`, `ui.tgt` per selection, hero first); "Attack <ally>", "can't be blocked";
  the spec rides on the action. `ui/pager.js` (the pager, moved out of table.js: its 60 KB cap). Drive: `ui-drive --only targets`.
- **v7.36 = M4 ✅** `ui/channel.js` ChannelButton (hold to fire, fill in the button's ink, haptic + cue). Primary `hold`: pass-like
  2 s purple while `J.moves` lists any other move / 0.5 s green when none; play, block, payment, arsenal, pitch Done 1 s; Close a
  tap. Shuffle up 2 s. Card preview 1 s (ring while it charges). J12: an inspect closes only on a press that started on it.
  Every drive page sets `DAWN_CHANNEL = 0` unless its URL has `channel=1`; `ui-drive --only channel` holds the real charges.
- **v7.37 = M5 part 1 ✅** J25 pitch TL / cost TR; J15 "Dealt N" (`pend.dealt`) once the damage step has dealt; J10 the pitch
  order's sheet sits on the bottom edge, Done full width in the thumb zone.
- Gates: npm test 4854→4855 /0/5 each release, scenes 107/0, fairness clean; ui-drive t1/states/states2-4/targets/channel/mat/
  play (Chromium + WebKit, 4 viewports), ui-flow-drive ALL PASS, ui-chaos CLEAN (14 Chromium games; its 900 s budget left the WebKit
  games unstarted), livecheck ALL PASS after Pages rebuilt.

**THIS HANDOFF = M5 part 2, then M6:**
- **J13 declared blockers leave the fan:** in the defend step the wall is still empty (`model` builds `wall` only when
  `v.step !== "defend"`); a declared card stays in the hand as `blk`. Plan: build the wall in the defend step too (hand blockH +
  gear blockG), drop walled cards from the fan / rail, a wall tap in the defend step UNDECLARES (`{t:"defend", uid}` toggles, as the
  hand tap does today). Redraw `docs/crescendo/mockups/table-6-defend.html` (its `hand-blocker` moves to the wall) and update T6 in
  ui-drive (it asserts `.handrow .cd.blk` and box-matches hand-#0..#3).
- **J14 threatened damage on the health bar:** the bar's `ghost`/`fill` (Bout) — paint the part `model.hit.n` would take, red,
  while a hit is forecast (not after "Dealt"); the defender's side only.
- **J24 live block values:** Blade Beckoner equips "+1{d} vs a weapon attack" — the rail/wall `def` is `game.gearDef` (printed +
  battleworn) not the engine's live defence vs THIS attack. Find the judge's reader the AI uses (`defendValue`?) and show it.
- **Hand reorder arrows** over the selected card (ALPHA §5); **the opponent's hand count lags** (is it the announcer's held view?);
  **the JUDGE!! box vs the iOS keyboard** (J12's second half: the text box goes off screen; `visualViewport`).
- Then **M6 the sweep** (ALPHA §8 table), M7 menus/identity/THE FIELD (the queue's Find an opponent becomes a 2 s channel there).

**Follow-ups found this thread:** Gravy's arena allies overlap the "Action phase" pill at 375x548 (compact band; see the J19
screenshots); the chooser hides on a mat page but a selection survives a pan; prompt sheets' confirms are still taps (ALPHA §1 names
plays/blocks/payments only — ask before channelling sheets); the soak pay sheet's cancel still reads "Cancel the play"; an effect
beat's card flies to the chain rect on leave (gear); the trainer's phantasm-pop path is undrilled.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.37** on `main`; function v7.37 deployed (version 222) and stamped. WIRE_V 53, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono
@fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`. WebKit:
`PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`.

**OPEN ITEMS (carried):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch` for hero
seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the sideboard
screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are
refused at turn start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X
to use its ability" even when the cost discards ANOTHER card (Rally); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture on flow
screens; a play.html livecheck. **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the "judge noticed" positive
case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI
tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread worked inline (three releases, one push, no workers). THE GATE IN A
WORKTREE: `git worktree add --detach $SP/gate HEAD` and run npm test + scenes + fairness THERE in the background (~40 min) — the
main tree stays free for the next milestone; push the gated commit only (`git push origin <sha>:main`). Never edit ui/ while a
page drive runs (each viewport reloads the files). Gotchas: the ui-director
drills pin MOTION.md's numbers — a timing change edits both; `tools/ui-drive.js --only play` is the cheap page check.

### PREVIOUS — (ALPHA CHAPTER, HANDOFF 2 — CEO session_013xG9xBsEnZP9S9tGQbkH6V, 2026-12-04, at v7.34)

**PHASE: ALPHA (user, 2026-12-03) — the first public release.** The chapter plan is **`ALPHA-TIMELINE.md`** (this branch):
M1–M18; cut every handoff from it and tick milestones as they ship. Specs are now ON MAIN: `docs/ALPHA.md` (the what) and
`SERVER-LEAN.md` (ranked server), both listed in CLAUDE.md.

**EVERY SESSION FIRST:** `node tools/reports.js` — the user plays one hero at a time; new reports beat milestones. Inbox at
this handoff: 14 new (J8–J15, J17, J19, J21, J24–J26), all already planned into M2–M8 below (J11/J21 shipped in v7.34 —
mark them fixed once the user confirms the beats read well, or now if you drive them). Credits are short: inline, one release
per milestone, full gate per CLAUDE.md.

**SHIPPED THIS THREAD (both live; the function redeployed and stamped for each):**
- **v7.33 = M1 ✅** J22+J27 phantasm pop files its wall (`effects.fileWall`, judge + trainer); J28 "they banish a card from
  their hand" / Strongest Survive's failed escape = the victim's pick sheet (AI / dummy answer the back of the hand: ladder
  unchanged); J23 a person's arcane barrier opens the ordinary pay sheet (`judge.soakOwed`, `pending {kind:"pay",
  from:"prompt"}`, WIRE_V 52 → 53; only `askPitch` seats — AI keeps auto-pitch). Docs merged. Inbox marked: J22 J27 J28 J23
  fixed; J16 J18 J20 wontfix. Gate: npm test 4855/0/5, scenes 107/0, fairness clean, chaos 289 games clean, livecheck ALL PASS.
- **v7.34 = M2 ✅** every effect announced: `announce.js` line kind `effect` (the step's new feed lines in the effect voice
  `<card>: …`, one per source, `feedTo` respected, `QUIET` names bookkeeping shapes, `effectVoice` rejects narrated
  sentences); `announce-view.js` kind `effect` (glimpse + wrapping `.an-slab.fx`, glyphs as words); holds 1500 → 1900 /
  own 560 → 750 / linger 1000 → 1200; beats carry `ready` (art decode, cap 250 → 600); `session.preloadArt` at every deal.
  CENSUS drill in test/announce.test.js. Gate: npm test 4858/0/5; ui-drive PLAY (Chromium) — see CHANGELOG; custom drive at
  393x852 over 3 matchups (slabs 1–2 lines, no h-scroll, 0 errors).

**THIS HANDOFF = M3, then M4 (then M5 if room):**
- **M3 — allies targetable (J19).** Today `ui/table.js` `withTarget` sends every attack at `J.targets(...)[0]` (the hero)
  silently. Plan: when `J.targets(state, 1-me, null).length >= 2` and the selection is an attack (hand attack, weapon swing,
  arena attack — `withTarget`'s own test), the model carries `targets` (hero + each ally, names from the view) and a chip row
  in the thumb zone above the primary ("Target: Hero · <Ally>"), `ui.tgt` (reset on a new selection); the primary reads
  "Attack <ally>" when an ally is chosen; `withTarget` uses `T[ui.tgt]`. An ally attack can't be blocked (CR 7.3.2a) — say
  it in the chip's hint. Both engines (Chromium + WebKit) at 393x660 and 375x548; every chip ≥ 44 px. Classic board has no
  attack targets (trainer) — leave it. Drill: the model offers the chips only with an ally; the chosen target rides on the
  action (`judge.targetSpec`).
- **M4 — channel buttons** (hold-to-fire; replaces J9/J26's two-tap plan): ALPHA-TIMELINE M4 has every duration
  (pass 2 s with a play / 0.5 s without; No blocks 2 s with a block available; play / confirm blocks / confirm a payment 1 s;
  enter a match or queue 2 s; card preview = 1 s hold, a tap anywhere closes — fixes J12). One reader: does `judge.legal`
  hold a non-pass play. This touches the purple two-tap `careful` primary (ui/table.js) — it is replaced, not stacked.
- **M5 — board polish** (list in ALPHA-TIMELINE; J25 pitch TL / cost TR is a one-line swap in `ui/card.js` + its mockup).
Then: M6 sweep → M7 menus/identity/THE FIELD → M8 sideboards → M9 branding + PUBLIC ALPHA.

**Follow-ups found this thread (small, ride along):** the soak pay sheet's cancel item still reads "Cancel the play"
(`ui/panels.js` labelOf has no pending); an effect beat's card flies to the chain rect on leave (fine for cards, odd for
gear — consider fading in place); `QUIET` is a judgement list — if the tester finds effect beats noisy, extend it there
(the census keeps it honest); the trainer's phantasm-pop path is unreachable with the dummy (no 6-power card) but now
files its wall too, undrilled.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.34** on `main`; function v7.34 stamped (see DEPLOYED.json). WIRE_V 53, DATA_VER sage-v19, 17 heroes.
**WORKERS: NONE.** Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
WebKit: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`. (archived 2026-12-04 by session_013xG9xAABhhXiCwt34oJxRG)

### PREVIOUS — ALPHA CHAPTER, HANDOFF 1 — CEO session_013xG9xCDMFwjRCin8NTw4vn, 2026-12-03, at v7.32, nothing shipped) (archived 2026-12-04 by session_013xG9xBsEnZP9S9tGQbkH6V)

**PHASE: ALPHA (user, 2026-12-03) — the first release open to the public.** The chapter plan is **`ALPHA-TIMELINE.md`** (this
branch): milestones M1–M18 in three parts (single player alpha → AI round → multiplayer alpha) + this thread's rulings log.
**Cut every future handoff from it** and tick milestones there as they ship. Specs: `docs/ALPHA.md` + `SERVER-LEAN.md` on
branch `claude/ceo-hero-draft-sideboarding-pfxewt` (`git show origin/claude/ceo-hero-draft-sideboarding-pfxewt:docs/ALPHA.md`).

**EVERY SESSION FIRST:** `node tools/reports.js` — the user is playing one hero at a time; new reports beat milestones.
Credits are short: inline, one release per milestone, full gate per CLAUDE.md.

**THIS HANDOFF = M1, then M2 (then M3 if room):**
- **M1 — engine bugs (one release):** J22+J27, J28, J23. The verdict, evidence and fix plan for each are in QUEUE-ARCHIVE.md,
  the PREVIOUS section archived 2026-12-03 (its items 1–3). In the same release: **merge `docs/ALPHA.md` and `SERVER-LEAN.md`
  into main** (`git checkout origin/claude/ceo-hero-draft-sideboarding-pfxewt -- docs/ALPHA.md SERVER-LEAN.md
  ROADMAP-MULTIPLAYER.md`), add both to CLAUDE.md's reference list, mark the reports fixed. Also mark J18/J20/J16 wontfix
  after the 2-minute check.
- **M2 — announcements (the user's #1 QoL):** every effect announced (J11, J21; a census drill: every feed line kind has a
  beat), holds a little longer (`ui/director.js`: the foe-play hold is 1500 ms today), a hold starts once its card image has
  decoded (capped), preload both decks' images at match start. Drive it on the phone-size page.
- **M3 — allies targetable (J19).**
Then the next handoff: M4 channel buttons → M5 board polish → M6 sweep → M7 menus/identity/THE FIELD → M8 sideboards →
M9 branding + PUBLIC ALPHA.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.32** on `main`; function v7.32 stamped. WIRE_V 52, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Gate and tooling notes for v7.32: QUEUE-ARCHIVE.md's newest section. Still open from it (after the ORDER): REVIEW-4 #3 #5–#8
#11, the phone's BACK gesture leaving play.html, a play.html livecheck, Q18's classic-only features if asked.

**OPEN ITEMS:** **S** the referee trusts a sent board's legality (`lobby.js` checks shape only; `build.boardFor` could run in
`buildMatch` for hero seats — safe now that it is order-robust); a sideboard edit made while a networked lobby already sent
its board applies from the next game. **UI** the sideboard screen has no mockup / box-match drive yet (driven by hand: 393x660
Chromium, 375x548 WebKit, every control ≥ 44 px, no h-scroll); an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X to use its
ability" even when the cost discards ANOTHER card (Rally); a pitch-order setting ("always keep the pitched order") if the
tester finds the end-of-turn sheet noisy (ask first). **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the
"judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three items, no workers). Gotcha: the full
ui-drive takes ~45 min for both engines; a section that ends a turn must answer (or skip, `pitch=0`) the pitch sheet.

### PREVIOUS (CEO session_013xG9x8CSqSq49yc6Q3WkZF, 2026-12-03, at v7.32, archived 2026-12-03 by session_013xG9xCDMFwjRCin8NTw4vn — its ORDER items 1–9 hold the J-report triage EVIDENCE + fix plans)

**PHASE: THE TESTER'S FIRST WEEK — 21 open reports (J8–J28), all v7.32 play.html.** The user said: don't take reports at face
value. This session triaged by replay + engine reads (no code changed, NO REPORT MARKED — mark them as you fix). Credits are
short this week: work in the ORDER below, one release per bundle, inline (no worker teams). Triage recipe as before:
`node tools/reports.js show|replay J<n>`; to locate a card after a replay, `tools/reports.js` exports `replay(rep).state`.

**ORDER (verdict · evidence · plan):**
1. **J22 + J27 — ENGINE BUG, CONFIRMED.** A phantasm pop leaves the declared HAND blocker in hand (J22: Savage Feast uid 16;
   J27: Fyendal's Fighting Spirit uid 5 — both replay to `hand`). Cause: judge holds declared hand blockers ON `blockH` while
   they stay in `hand` until `strike` files them; `afterDefenders`' fizzle branch calls `closeChain`, which clears
   `blockH/blockG/blockRx` WITHOUT filing them. Fix in the one body: on a pop, file the wall to the graveyard (as `strike`
   does), and run the declared GEAR's close-of-chain wear (blade break / battleworn / temper — check which `strike` applies) —
   CR 7.7 close: chain cards go to the graveyard. Grep the trainer for the same hole. Drill: pop with a 6-power hand blocker +
   a gear blocker; sabotage = revert. Mark J22, J27 fixed.
2. **J28 — ENGINE GAP, CONFIRMED.** `effects.js` `foeBanish` (≈l.1840) takes `hand.slice(-v)` — the victim never chooses
   ("they banish a card from their hand" = the victim's choice). Same shape in the `foeDiscard` family (≈l.1807) and
   `foeDiscardUnlessReveal`'s fallback: read each card's text — "at random" stays random, otherwise queue a `pick` prompt
   addressed to the FOE seat (AI answers by policy; dummy/self-play keep a deterministic default). Audit every pool card on
   these ops (`npm run audit`). Then `npm run fairness` + chaos. J28's second half ("card previews ended up behind the graveyard
   window") is a z-order screen bug — drive it.
3. **J23 — ENGINE/SCREEN GAP, LIKELY.** Arcane Barrier (Nullrune) payment: the person answered the soak prompt, then the
   engine auto-pitched Bare Fangs. The pitch must be the person's (the same pay sheet as a card's cost). Find the barrier's
   payment path (`wardValue`/soak in effects) and route it through `pending` pay when the seat is asked.
4. **J25 — SCREEN BUG, CONFIRMED.** `ui/card.js` stamps cost TL / pitch TR; a printed FaB card has PITCH top-left, COST
   top-right. Swap (and the mockup the drives pin it to).
5. **J24 + J13 — SCREEN.** J24: the engine DOES add Blade Beckoner's +1 vs a weapon (J16's feed: "Gauntlets 2"); the mat shows
   the printed value until resolution. Stamp declared blockers through `E.defendValue`. J13: declared hand blockers stay in
   `hand` until the damage step (item 1), so the fan still shows them — hide `blockH` uids from the person's fan / show them in
   the arena at declaration.
6. **Pass / no-block UX — J9, J26 (+ old NEXT 2).** J26: "No blocks" wants a two-tap confirm in red. J9: Pass in the
   resolution step should read "Break the chain" (purple, two-tap) when a play could be made. One rule for all three: the
   two-tap warning shows exactly when the judge has a legal non-pass play for the seat. Drive both engines.
7. **Smaller screen items:** J10 pitch-order Done → bottom (thumb reach); J12 inspect flashes and vanishes + the JUDGE!! text
   box goes off-screen with the iOS keyboard (visualViewport); J15 "hit for…" wrong in damage/resolution step (replay J15 on
   the page first — screen or announcer?); J14 show threatened damage on the life bars (preview, not a change); J19 attacking
   allies is undiscoverable (a target chooser hint when the foe has an ally).
8. **Announcer — J11, J21 + TIMING (user 2026-12-03): beats must last a little longer — cards sometimes haven't loaded. Start each hold
   when the card image has decoded (`img.decode()`, capped), preload both decks' images at match start, lengthen the foe-play hold
   (`ui/director.js`). Goal: EVERY card effect announced as it happens.** Say triggered card text: J11 a trigger that deals 2 arcane, J21 Strongest Survive's reveal.
   `engine/announce.js` `say` — feed lines exist; the announcer needs to pick them up.
9. **No fix — mark after a 2-minute check:** J18/J20 Swabbie's 7 (the tester retracted it: wontfix "as printed"). J16
   Boltyn/Raydn twice: Flurry ("you may attack with the weapon twice this turn") popped THAT turn and Boltyn's hero power
   granted go again — legal; confirm where Raydn's +4 counters come from, then wontfix with the reason in the triage words.
10. **FEATURE ASKS — RULED (user, 2026-12-03), plan only; build after the bug ORDER, in this order:**
   **(a) MATCHUP ANALYSIS first** (RULING: before any sideboard brute force). A tool runs the 17x17 grid both turn orders at
   several seeds and reports per cell: win rate + WHY (damage by kind incl. arcane, reactions played/denied, block over/under,
   pitch-starved turns, cards left unplayed). Tells pilot weakness from deck weakness. Cost: one ladder per seed.
   **(b) AI ROUND — play around counters** (each SPX-gated, A/B per CLAUDE.md): ① OVER-BLOCK to deny a likely reaction
   (Sharp runs ONE determinization, `SPXLA_K`=1, so it barely models hidden reactions: sample the foe's hand from the public
   precon list minus seen cards); ② the attacker WITHHOLDS a planned reaction once the block already beats it (save the card);
   ③ vs ARCANE (Nullrune/Arcane Barrier): hold blues to pitch for the barrier, trading offense for it (a pitch-reserve read
   from `arcaneOf`); ④ new `CALL_WHY` keys for each so "<Hero>'s call" teaches them.
   **(c) RECOMMENDED BOARDS** (J8): precomputed offline into a data file, 17x16x2 cells, by the improved pilot; deck size is a
   variable, prefer cutting to the 40 minimum (consistency). Sideboarding IS on at the Daily; presets per matchup+turn order.
   **(d)+(e) RANKED 1v1 DRAFT, TOURNAMENT MODE, IDENTITY (J17):** all rulings (2026-12-03) now live in **`SERVER-LEAN.md`**
   (on branch `claude/ceo-hero-draft-sideboarding-pfxewt` — merge to main with the next release). Its rule: the browser runs
   the game; the server only matches, records (seed + log, < 1 KB) and replays on dispute. Open questions are marked there.

### PREVIOUS (CEO session_013xG9xBoES9xMxXgxvL448B, 2026-11-30, at v7.30, archived 2026-11-30 by session_013xG9xALLuEAwHyNSZ6qRjN)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The inbox was EMPTY at v7.30 (J5 = the v7.26 smoke test, wontfix).
The user also sends notes in the chat that opens a session: those are the work list too.

**SHIPPED v7.30 — the user's three notes (2026-11-30)** (CHANGELOG v7.30, LESSONS v7.30):
1. "Back button on menus not working great; change heroes not always responsive." EVERY Circuit screen's back arrow and
   tabs were dead to a finger (`.cx .vw` lay over them); the "Tap to change ›" / "Change ›" / name / shade / coin / slab
   labels swallowed the hero taps. Fixed in CSS. The flow drive's `dead` section now HIT-TESTS every control (it used
   `el.click()`, which never hit-tests); sabotaged. The in-game menu's back was already fine (probed).
2. "Make the button purple and require double press to pass if you have an action point." `ui/table.js` `careful`: on your
   own action phase, nothing on the stack, no link in flight, ap > 0 and the judge lists other moves → orchid End turn /
   Pass; the first tap arms ("Tap again to end turn", 2.5 s, any change disarms), the second sends. Green still wins.
   ASSUMPTION to confirm with the user: purple only where passing would waste the point (not in the reaction step, not
   off-turn), and no double press when green (nothing else to do).
3. "You need to be able to reorder the pitch." Engine: judge `pitchOrder {uids}` (CR 4.4.3c "in any order … hidden
   information"), a free action like a concession; the end phase puts the zone under in that order; the view hides the
   order from the foe (PITCH_ORDER_PUBLIC). UI: YOUR BOARD (mat page) → tap your pitch → numbered cards with ‹ ›.
   WIRE_V 50 → 51. Drill `test/pitchorder.test.js`. ASSUMPTION: the reorder lives on the mat page only; if the tester
   cannot find it, an end-of-turn prompt or a centre chip is the next step (ask first).

**State:** live = **v7.30** on `main` (livecheck ALL PASS after Pages caught up); function v7.30 stamped (version 212).
WIRE_V 51, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** Gate: `npm test` 4834 / pass 4829 / fail 0 / skipped 5;
scenes 107/0; fairness clean; engine chaos 289 games clean; ladder 1 seed 272 games 0 refusals/violations/stalls;
ui-drive EVERY section PASS on Chromium AND WebKit at 4 viewports (incl. T9's two-tap End turn); ui-flow-drive 132 PASS
both engines; ui-circuit-drive 236 PASS; ui-chaos Chromium 17 games CLEAN, 0 refused taps. Gotcha: never pipe a drive
into `head` — it kills the run early (SIGPIPE) and hides the WebKit half.

**NEXT:** (1) the inbox and the user's next notes; (2) ask the user to confirm the two ASSUMPTIONS above; (3) REVIEW-4's
open items (`docs/crescendo/REVIEW-4.md`): #5 the bare resting centre (hero-art watermark cheap; the gear strip needs a
ruling), #3 the name-plate over the zone tag, #6 the opponent's chain card off centre with no HIT FOR, #7 ANY BLOCKS?
crowding the arena, #8 the mat page's bottom row at the screen edge, #11 F4's roll banner over the face, #12 the Speed
row's sun glyph; (4) the phone's own BACK gesture on flow screens leaves play.html (only the table holds history): worth
a pushState per screen if the tester means that; (5) a play.html livecheck; (6) Q18's classic-only features if asked.

**OPEN ITEMS:** **UI** an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the classic board has no pitch-order control (play.html only).
**S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the "judge noticed" positive case, a room page reload, the
arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three small items, no workers).

### PREVIOUS (CEO session_013xG9x9raHtDf49sKrMnCjN, 2026-11-29, at v7.27, archived 2026-11-29 by session_013xG9xBGuYw9qn5AYFwaQN1)

**PHASE: THE FIRST CLIENT IS TESTING (the user, from 2026-11-29, all week).** The user asked for a clean slate: "remove all
the artifacts of the past and release our freshly polished new vision". v7.27 is that release. From here the work is
driven by what the tester sends: **FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` ·
`mark J<n> seen|fixed|wontfix|dup "words"`). Fix what the reports show before any new work; mark `fixed` with the release.
J5 is the v7.26 smoke test (wontfix). The inbox was EMPTY at v7.27.

**SHIPPED v7.27 (Q17 ANSWERED: yes):** play.html is THE page. A plain visit to `index.html` (address, bookmark, Home
Screen icon) goes to play.html before Babel loads; play.html no longer links to the classic board (menu row and options
link removed; a failed deal offers Try again). The classic page answers only a query: `index.html?ui=classic` (and the
drives' `?title=0`) — it stays as the trainer / regression harness and the home of Q18's unported four (hub, Trophies,
the Judge's quiz, a general rename). NEVER link play.html to a bare `index.html` (it loops; `test/ui-sync.test.js` refuses it).
`tools/livecheck.js` opens `?ui=classic` (its two-phone lobby is the classic one).

**State:** live = **v7.27** on `main` (livecheck ALL PASS); function v7.27 stamped (`DEPLOYED.json`, version 206). WIRE_V 50, DATA_VER sage-v19, 17 heroes; no rules, wire or engine change. **WORKERS: NONE.**
Gate: `npm test` 4820 / fail 0 / skipped 5; Babel blocks compile; `tools/ui-flow-drive.js` (both engines; F8's mockup lost its Classic row, so the menu rows are now box-matched); a root-URL drive
(plain visit → play.html title; `?ui=classic` → the classic board; no page errors). NOT run (no engine/trainer change):
scenes, fairness, chaos, trainchaos, `tools/ui-drive.js` whole.

**NEXT:** (1) the inbox, every session — the tester's reports ARE the work list now; (2) a play.html livecheck (today's
livecheck drives the classic lobby only: a two-phone server game through play.html's own doors would prove the default
page live); (3) REVIEW-3's open items #3–#12 (`docs/crescendo/REVIEW-3.md`, each names its owner file); (4) Q18's four
classic-only features, if the tester asks for them; (5) F3's peek → the hero sheet (needs a flow-3 mockup change first).

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven; a two-phone room page reload is not rejoinable (a room keeps no key). **H** the coach loses slow attrition
games to the Dummy. The AI tick's worst ~400 ms at 4x (in the Worker). Chromium file:// can lose a stored key across a reload.

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q17 ANSWERED v7.27), SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6.

### PREVIOUS (CEO session_013xG9x9EoVAFjod7a9BTree, 2026-11-29, at v7.25, archived 2026-11-29 by session_013xG9x9UvZQKus55Hoo8bjs)

**SHIPPED v7.25: THE MAT PAGES** (`docs/crescendo/MAT.md` rev 2, `SCREENS-MAT.md`; the CRESCENDO README's Next and
session log are current). play.html is three pages under a fixed bout: YOUR BOARD | THE TABLE (unchanged) | THEIR
BOARD. Each board is the WC-coverage camera's half: the classic 3×7 layout, cards sideways facing their owner, theirs
turned 180°; every card, the hero included, opens the inspect sheet; the piles open a browser. The user's words were
"swipe left to see the left side of the table, swipe right to see the right"; the build reads that as a natural pager
(drag right brings your board in from the left; ← and the left portrait do the same). `PAGES` is one constant if the
user meant the other direction. The user has not seen the pages yet.

**State:** live = **v7.25** on `main` (livecheck ALL PASS); function v7.25 stamped (`DEPLOYED.json`). **WIRE_V 50**,
DATA_VER sage-v19, 17 heroes. SQL unchanged. No engine change: `npm run play '' '' 3` byte-identical to v7.24.
**WORKERS: NONE.** Gate: `npm test` 4799 / fail 0 / skipped 5; scenes, fairness, chaos (engine, UI with swipes), flow,
circuit and `ui-drive` (both engines × 4 viewports, mat section twice) clean.

**What the merge taught (in the README's session log):** a new stylesheet must scope its rules (`mat.css`'s bare
`.mn`/`.mh` reached the menu sheets; now held by `test/ui-sync.test.js`); a press on the announcer's scrim is a skip,
so a page drive must land live AI beats before it drags; headless WebKit's mouse moves take 10–140 ms each, so a
velocity check runs at the page's own clock (`flick` in `tools/ui-drive.js`).

**NEXT:** (1) the real iPhone on `…/play.html` (the user) — the mat pages, the swipe, the tall band; (2) REVIEW-3 with
real art on both engines, stills AND motion, the mat pages included — and decide whether a sideways drag on the
announcer's scrim should turn the page (today it skips the announcement); (3) the user's call on making play.html
the default (Q17) and porting classic-only features (Q18; the mats' hero card and pile browser cover part of "the
full hero sheet").

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw): unreachable in today's pool (no card text hits both
heroes); seat 0 is checked first in `judge.winCheck`; the fix spans the engine, `server/referee.js`, a SQL migration
(006 pins `(how = 'stalemate') = (winner is null)`) and the clients' result validators. **S** C4's form strip needs a
per-player recent-results field from the server (Q19). **S** WebKit T1 box-match flakes are NOT load-dependent: on a quiet machine v7.23 and v7.24 alike fail 1–3 of 4
viewports (4.2 px, or the turn medallion mid-pop at 14 px) with 56–57 texts where rest has 54 — the settle captures
while an announcement is still on screen; make `tools/ui-drive.js`'s T1 settle wait for the announcer's queue (v7.25's
two full runs passed all 4). Standing:
the AI tick's worst ~400 ms at 4x (Sharp bound; in the Worker it never blocks the page); **H** the coach loses slow
attrition games to the Dummy; Chromium file:// loses the stored Ranked choice on some reloads (the flow drive notes it).

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q21–Q28 the mat pages, in MAT.md rev 2, applied in v7.25; Q17 default flip ASKED; Q18 default: rejoin and the hero sheet
first; Q19 not yet; Q20 applied), SCREENS-CIRCUIT.md Q1–Q20.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread: Sonnet teams with disjoint file sets in their own
worktrees (`isolation: worktree`; they branch from main, so release first); read each report's "workaround" and
"exempted" lines before merging; gate in a CLEAN `git worktree` of the release commit; `npm run play '' '' 3`
compared byte-for-byte across releases; `tools/ui-drive.js` whole runs longer than a 10-minute foreground call — run it
in the background.

### PREVIOUS (CEO session_013xG9xBQREgNsJWR6SX2hg8, 2026-11-29, at v7.24, archived 2026-11-29 by session_013xG9x9EoVAFjod7a9BTree)

**THE USER'S DIRECTION (2026-11-29): THE MAT PAGES.** After reviewing the v7.24 table: "The armor needs to be arranged
in the classic layout, as do deck, pitch and discard. For this reason [I] think we should make a new system. If you
swipe left you will see your board laid out in the classic order - and if you swipe right you will see your
opponent. This allows you to inspect each card on their board easier including the hero card." **The user said they
will NOT reply in this thread**, so the defaults (Q21–Q25) stand. CRESCENDO is still the mission (release UI).

**THE PLAN: `docs/crescendo/MAT.md`** (on the branch `claude/card-table-layout-redesign-zx4n31`, which is main + docs
only; merge it into your working branch first, and it reaches main with the v7.25 release). It covers the classic
grid from CR v2.4.0's layout text (equipment plus-shape on the left; weapon · hero · weapon with the arsenal below;
graveyard · pitch · deck · banished on the right; arena cells for permanents), the pager (THEIR BOARD | TABLE | YOUR
BOARD; only the plain turns, while the bout, hand and hub stay; mat pages are for reading; the table comes back when a
decision opens; back gestures never drop a live game), and the traps (the director's `data-uid` resolver and the
drives' `data-b` names must never hit an offscreen copy).
**Steps:** (1) one Sonnet designer writes SCREENS-MAT.md and mockups M1–M6, box-checked in Chromium + WebKit at 4 sizes;
(2) two Sonnet builders in their own worktrees: A the mat (`ui/mat.js`, `ui/mat.css`, the pile browser in `panels.js`,
`test/ui-mat.test.js`) and B the pager (`table.js`/`app.js`/`director.js`, `ui-drive` + `ui-chaos` swipe drives); (3) the
CEO merges and gates in a clean worktree, then releases **v7.25** (`npm run play` byte-identical, since there's no
engine change), with livecheck and supabase-deploy; (4) the lane echoes the mat's left-to-right order (Q24); (5)
REVIEW-3, now with the mat pages. Worker worktrees branch from main, which won't have MAT.md until it is
merged: push the docs to main first (docs only), or paste MAT.md into the worker's prompt.

**State:** live = **v7.24** on `main` (livecheck ALL PASS); function v7.24 stamped. **WIRE_V 50**, DATA_VER sage-v19,
17 heroes. SQL unchanged. **WORKERS: NONE.** This session planned only.

**AFTER THE MAT PAGES (from the v7.24 handoff, unchanged):** the real iPhone on `play.html` (the user); the user's
call on making play.html the default (Q17) and porting classic-only features (Q18; the mat pages' hero card and pile
browser cover part of "the full hero sheet"); REVIEW-3.

**NEW ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw): unreachable in today's pool (no card text hits both
heroes); seat 0 is checked first in `judge.winCheck`; the fix spans the engine, `server/referee.js`, a SQL migration
(006 pins `(how = 'stalemate') = (winner is null)`) and the clients' result validators. **S** C4's form strip needs a
per-player recent-results field from the server (Q19). **S** WebKit T1 box-match flakes are NOT load-dependent: on a quiet machine v7.23 and v7.24 alike fail 1–3 of 4
viewports (4.2 px, or the turn medallion mid-pop at 14 px) with 56–57 texts where rest has 54 — the settle captures
while an announcement is still on screen; make `tools/ui-drive.js`'s T1 settle wait for the announcer's queue. Standing:
the AI tick's worst ~400 ms at 4x (Sharp bound; in the Worker it never blocks the page); **H** the coach loses slow
attrition games to the Dummy; Chromium file:// loses the stored Ranked choice on some reloads (the flow drive notes it).

### PREVIOUS (CEO session_013xG9x9p7ibrAAcQj7dXuSq, 2026-11-28, at v7.24, archived 2026-11-29 by session_013xG9xBQREgNsJWR6SX2hg8)

**THE USER'S DIRECTION (2026-11-27/28): CRESCENDO — the release UI** ("establish the framework that will elevate this
to a timeless addicting competitive game"; "out with the old, in with the new — push push push"). Its own handoff is
**`docs/crescendo/README.md` on main**: START THERE ("Next" and Q17–Q20).

**SHIPPED THIS CEO: v7.24** — REVIEW-2 lands (24 of 25; three Sonnet teams table · flow+pad · circuit, each designing
its mockup then building, in its own worktree). CEO at merge: **life floors at 0** where the game ends (CR 2.5.3e;
`judge.winCheck` and the trainer's three sites; self-play byte-identical over 816 games); **a phone seated as seat 1**
was told seat 0's result, pad columns and first player at networked tables — fixed in `ui/app.js` (`rel`), drilled;
one rule for a win run (`circuit.curRun`); HIT FOR kept UNDER life (BRIEF 2); a builder's CSS overlay of another
file's text reverted. A read-only scout audited classic-vs-play.html parity (README Next 2).

**State:** live = **v7.24** on `main` (livecheck ALL PASS); function v7.24 stamped. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. SQL
unchanged. **WORKERS: NONE.**

**NEXT:** (1) **The real iPhone** on `play.html` (the user). (2) **The user's call: make play.html the default** (Q17;
"Classic board" stays one tap away) and, per classic-only feature, port or leave (Q18: rejoin after a drop, the full
hero sheet, the judge's third-device table, Trophies, the Judge's quiz, rename). (3) **REVIEW-3**: a reviewer with real
art on both engines, stills and motion — no reviewer has seen v7.24's fixes.

### PREVIOUS (CEO session_013xG9xA6vFW9WwQ3FBuhVEU, 2026-11-28, at v7.23, archived 2026-11-28 by session_013xG9x9p7ibrAAcQj7dXuSq)

**THE USER'S DIRECTION (2026-11-27/28): CRESCENDO — the release UI**, and this thread: "establish the framework that
will elevate this to a timeless addicting competitive game". "Out with the old, in with the new — push push push."
Its own handoff is **`docs/crescendo/README.md` on main**: START THERE.

**SHIPPED THIS CEO (three releases, all live, livecheck ALL PASS):** **v7.21** the CRESCENDO build lands on main
(`play.html` beside the classic page, which is still the default). **v7.22** THE CIRCUIT (`ui/circuit*.js`,
SCREENS-CIRCUIT.md C1–C9): Your record, hero mastery, the Road through every AI hero, Today's challenge (one deal per
UTC day for everyone), the ladder, the result plate; plus the engine's effects context built once per db
(`judge.withFx`; self-play byte-identical). **v7.23** ranked from play.html (FRIENDLY | RANKED on F3, no coach at a
table with a person, the rating plate on both phones).

**State:** live = **v7.23** on `main`; function v7.23 stamped. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. SQL
unchanged. **WORKERS: NONE.**

**NEXT:** (1) **`docs/crescendo/REVIEW-2.md`** — the second design review with real art, 25 findings, NONE fixed: the
table is ~45% empty while gear/arena read as ~30 px thumbnails, HIT FOR is tiny, life shows -1 at the end (check the
CR before clamping), the result pad has no "one more" hook, C2's portraits are washed out. A design pass then a build.
(2) **The real iPhone** on `play.html` (the user), then (3) **ask to make play.html the default** (the user leans yes).

**NEW ITEMS:** **S** WebKit T1 box-match flakes under CPU load (the world 4.2 px low; passes on a quiet machine; the
settle now waits for animations; still open). **S** the AI tick's worst is ~400 ms at 4x (on the Sharp bound; the
profile is flat: `legal`/`settle`/`stalemateCheck` inside search). **H** (standing) the coach loses slow attrition games
to the Dummy. The Worker still parses `data/pool.js` a second time. **S** Playwright's Chromium on file:// loses the
stored Ranked choice across a reload on ~4 of 15 runs (the page reads it back; a second page never sees it; no page code
removes the key); `tools/ui-flow-drive.js` is strict on WebKit and NOTES it on Chromium: prove it over http (or on a
real Android phone) and make Chromium strict again.

**NEEDS A RULING (defaults standing):** README Q1–Q14, SCREENS-CIRCUIT.md Q1–Q20 (LSS event names for the road's
tiers; UTC day; streak on, informational) and the ranked builder's: coach absent at friendly AND ranked (F8, applied).

**How to run the shop:** as before (QUEUE-ARCHIVE.md, top). This thread: Sonnet workers with disjoint file sets, the
CEO checkpointing their WIP on the stop hook; release gates run in a CLEAN `git worktree` of the release commit
(a worker editing `ui/` makes a shared-tree drive meaningless); `npm run play` compared byte-for-byte across releases.

### PREVIOUS (CEO session_013xG9x84b3jca3ZpKGRmHXL, 2026-11-28, at v7.20, archived)


**THE USER'S DIRECTION (2026-11-27): CRESCENDO — the release UI, "the last hurrah".** "Never settle, always look to
make the game better and better and stick to the spirit of the source material." Its own handoff is
**`docs/crescendo/README.md` on the branch `claude/vigilant-gates-qz10xn`** (NOT yet on main): START THERE.

**SHIPPED THIS CEO (on the branch, no release; live stays v7.20):** the new shell `play.html` + `ui/` (Preact + htm,
no Babel), README steps 0–9: every table state and flow screen box-matches its mockup in Chromium AND WebKit at four
phone viewports; the AI's search runs in a Worker; the session seats the local AI, the Dummy, the server table and two
phones, with rematch; chaos (random taps through whole games, every hero) is clean. WebKit drives work (the two
Playwright hosts were allowed; the environment's setup script installs WebKit). Engine touched twice:
`prompts.js` refuses a selection index the sheet does not hold; `sparring.js` exports `wallNow`.

**State:** live = **v7.20** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged.

**NEXT:** README "Next": (1) release v7.21 from the branch (merge to main is the user's go: this session could push only
its branch; engine files changed, so `supabase-deploy` + DEPLOYED.json), (2) the real iPhone on `play.html`,
(3) then ask the user to make play.html the default.

**NEW ITEMS:** **S** engine perf: at 4x CPU the UI's long tasks are the engine's own (`judge.js effectsFor` rebuilt
on every call, then `executeInner`/`runOps`; worst 124 ms on an AI tick). **H** the coach (Sharp) loses slow
attrition games to the Dummy (Iyslander 4/12 seeds, Fai 2/12, Kayo 0/12; turns 36-37; engine clean).

**NEEDS A RULING (defaults standing):** README Q1–Q14 (Q13 the roll/the throw, Q14 a Deck button for the
undesigned loadout are new). Add to Home Screen stays decision C.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, top), plus: three builders with disjoint file sets ran at once
(table · flow · session); the CEO checkpointed their in-progress files as labelled ungated WIP commits (the stop hook
asks for commits, the container is ephemeral) and committed each gated round on its report. The account's 5-hour
usage limit stopped workers twice: resume them with SendMessage after the reset.

### PREVIOUS (CEO session_013xG9x8ois1huSReX34RriM, 2026-11-27, at v7.20, archived 2026-11-28 by session_013xG9x84b3jca3ZpKGRmHXL)

**THE USER'S DIRECTION NOW (2026-11-27): CRESCENDO — "the last hurrah".** A new graphical framework for the RELEASE
version, "a blank new canvas", designed first in great detail by a team of Sonnet designers, then built by a team of
Sonnet developers, "sparing no expense"; the bar is Melee ("perfectly polished … facilitates fair competitive games");
the user reports "extreme difficulty in polishing the output on the actual phone". **Everything is in
`docs/crescendo/` on main — its `README.md` is the mission's handoff: START THERE.** The user: walk step by step,
keep the CEO's context lean, write a handoff and notify the user to start a new thread at the end of each session.

**SHIPPED THIS CEO (docs only, no release; live stays v7.20):** the design (`BRIEF.md`, `DESIGN-SYSTEM.md` +
`tokens.css`, `MOTION.md`, `SCREENS-TABLE.md`, `SCREENS-FLOW.md`, `mockups/` — 11 table states, 9 flow screens, a
style tile, a motion lab, a gallery, shots) and the foundation (`FRAMEWORK.md`, `PHONE.md`, `probe.html`). Key finding:
in-browser Babel is ≈93% of load (first paint 17.5 s at 4x CPU throttle; 0.75 s without it) and no drive has ever
run WebKit or Safari's visible 393×660. **Decision: the new shell is `play.html` + `ui/*.js`, Preact + htm, no Babel**
(README.md "CEO decisions").

**State:** live = **v7.20** on `main` (Table Talk's little details; its QUEUE handoff was never written — see
CHANGELOG.md v7.20 and TABLE-TALK.md's log). **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL
unchanged (001..012). Weekly sweep Mondays 06:17 UTC.

**NEXT:** `docs/crescendo/README.md` "Next" — step 0 is asking the user to allow the two Playwright download hosts
(WebKit drives); step 1 the `play.html` skeleton. Ask the user to open `…/docs/crescendo/mockups/` and
`…/docs/crescendo/probe.html` on the phone (a screenshot of the probe calibrates everything) and to answer
README.md's Q1–Q7. The busy work (the archived v7.19 handoff's NEXT: G2, prompts as a hand source, small board
debts, the parked list) waits behind CRESCENDO unless the user asks.

**NEEDS A RULING (defaults standing):** README.md Q1–Q8; Add to Home Screen stays decision C; share text as v7.08;
presence waits on a yes. Table Talk's own questions: TABLE-TALK.md §13.

**How to run the shop:** as the archived v7.19 handoff's last paragraph (QUEUE-ARCHIVE.md, top), plus: Sonnet
workers get ONE file set each, a scratch dir, "do not commit", and a ≤250-word report; the CEO commits. A worker
can stop at the account's 5-hour usage limit — its files stay on disk; resume it with SendMessage after the reset.

### PREVIOUS (CEO session_013xG9xAG79cJkbJ6nxVKsk3, 2026-11-26, at v7.19, archived 2026-11-27 by session_013xG9x8ois1huSReX34RriM)

**THE USER'S DIRECTION NOW (2026-11-26, this CEO's opening):** "We are currently focused on polishing the design. Things
need to be as simple as possible — focus on the cards and the experience of playing in real life — but still with the
health bar callout to a fighting game." **The design mission (Table Talk) is the current focus**: its vision, research
and OWN handoff are **`docs/TABLE-TALK.md` on main** — start there, then this file's busy work if asked. G2–G5 below
overlap it: read TABLE-TALK.md §11 first.

**STANDING (unchanged):** gameplay first, keep it simple; the hand is the flat `HandRow` (never bring an arc back); the
classic board is the Stage table (`docs/GRAPHICS-PLAN.md`); Table Talk sits beside it behind a switch (`?talk=1`, the
title's "Try the new table") until the user makes it the default.

**SHIPPED THIS CEO (alone, no workers):**
- **v7.19 the bout** (TABLE-TALK.md §5, §11 TT1a): the new table opens with both lives as fighting-game bars in ONE
  strip across the top (`TalkBout`, reusing the classic HUD's `LifeBar`/`LifeNum`, read off the pad's marks; a damage
  pop; the turn as a round timer; a tap opens the pad). The pad left the mat (the chain has the full width); the heroes
  left the side rows; the call starts below the bout so the bars stay in view; "Any blocks?" / "No response" on the
  hub; the stack's ask line dropped, the defend ask shortened (talk only — the classic board is unchanged).
- Gates: npm test 4642/4637/0/5 · babel 4/4 · page.js 370/372 on the first cut (2 glimpse-size FAILs, fixed: talk.js
  clean at all three sizes after) · serverpage 490/0 · livecheck ALL PASS · function v190. Not run (no engine/rules/AI/
  trainer change): scenes, fairness, play, chaos, trainchaos.

**State:** live = **v7.19** on `main`. **WIRE_V 50** (no wire change), DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
SQL unchanged (001..012). Function v190. Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (any order; workers allowed per `experiments/WORKER-PROMPT-UI.txt` — UPDATE its CEO session id; next letter **AG**):**
- **Ask the user** how the bout and the new table feel on the phone (TABLE-TALK.md §13 Q2–Q7 still open; Q1 answered).
- **Table Talk next steps** are in TABLE-TALK.md's handoff (gear as small cards, TT1 rest, TT2, TT3).
- **G2 the card face legible at hand-row size** (76..104 px).
- **Prompts as a hand source** (STAGE C.1 pick/target/modal/opt/alloc/reveal → the row + hub; opt ORDER = QUEUE S12).
- **Small board debts:** the table's JUDGE!! reaches 21 px below (`::after`); player names only inside the sheets;
  `.dhand` CSS is dead.
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–11 + v7.06–v7.19 items; v7.19: the bout on the phone, a hit's pop, a tap on the bars opens the pad).

**NEEDS A RULING (defaults standing):** Add to Home Screen stays decision C unless the user says yes to the storage
split; share text as v7.08; presence waits on a yes. Table Talk's own questions: TABLE-TALK.md §13.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05/v7.07 handoffs). Page deps:
`npm install --prefix $SP/pagedeps …` (tools/page.js header, incl. `@fontsource/caveat`), run with
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`. page.js ~11 min, serverpage ~13 min: run them in the
BACKGROUND on a worktree of the commit you ship. A CSS change moves `test/slicecensus.test.js`'s `<style>` pin (read
the diff, repin with a history line). After the push, wait for Pages to serve the new APP_VER before `livecheck.js`
(it fails on mixed builds until then). npm test regenerates CR-INDEX.md line numbers — commit them.


### PREVIOUS (CEO session_013xG9xC2gp6ZU3xUkekmsVm, 2026-11-26, at v7.18)

**THE DESIGN MISSION IS ITS OWN TRACK (user, 2026-11-26: "reimagine the entire interface … for ranked mode we want to
mimic [a real table] as close as possible — no log of game actions just a simple scratch sheet of life total changes …
bold announcements of game actions as if the opp is dictating their plays").** Its vision, research (TRP 5.1 / 5.8, PPG
3.2, quoted) and OWN handoff are **`docs/TABLE-TALK.md` on main** ("Table Talk"), with a flow mockup at
`docs/design/flow.html`. **Work it only when the user asks for the design mission**; this file stays the busy work.
G2–G5 below overlap it: read TABLE-TALK.md §11 before starting one (TT1/TT3/TT4 cover G3/G4/G5 for the new table).

**STANDING (unchanged):** gameplay first, keep it simple; the hand is the flat `HandRow` (the wheel is retired — never
bring an arc back); the classic board is the Stage table (`docs/GRAPHICS-PLAN.md`), Table Talk sits beside it behind
a switch until the user makes it the default.

**SHIPPED THIS CEO (alone, no workers):**
- **v7.17 the glance** ("the card previews broke"): v7.15 hid the peek card under 700 px tall and v7.16 kept the hide —
  every iPhone in Safari (~660 px tall) showed a tapped card's NAME ONLY. The card shows at every height, >= 150 px where
  there is room, under the jump row; tapjudge reports controls under the open glance as exempt. Drill `peekJudge` at
  **393x660** (the iPhone's real height — new to the drives) and 320x568, both boards; the v7.15 hide put back FAILS.
- **v7.18 Table Talk, a preview** (TABLE-TALK.md has it all): `engine/announce.js` (new), `local.js` pace/onStep/
  nudge/dispose, TableBoard's pieces built once (`askEl` … `overlaysEl`; the classic board renders identical DOM),
  `TalkTable` behind the title's "Try the new table" / `?talk=1`. Drills: test/announce.test.js, test/local.test.js,
  tools/talk.js (page.js runs it at 393x660, 393x852, 320x568). test/tabletarget.test.js now follows a NAMED arena cell.
- Gates: v7.17 — npm test 4627/4622/0/5 · babel 4/4 · page.js 354/354 · serverpage 490/0 · trainchaos CLEAN 18 ·
  scenes 107/0 · fairness clean · livecheck ALL PASS · function v186. v7.18 — npm test 4642/4637/0/5 · babel 4/4 ·
  page.js 372/372 (the 18 talk rows new) · serverpage 490/0 · trainchaos CLEAN 18 · scenes 107/0 · fairness clean ·
  livecheck ALL PASS · the LIVE new table driven through the proxy (real fonts incl. Caveat, real art): 6 glimpses,
  0 errors (`docs/ux/talk-live-glimpse-pitch.jpg`) · function v188.

**State:** live = **v7.18** on `main`. **WIRE_V 50** (no wire change), DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
SQL unchanged (001..012). Function v188. Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (any order; workers allowed per `experiments/WORKER-PROMPT-UI.txt` — UPDATE its CEO session id; next letter **AG**):**
- **Ask the user** how the hand row and the new table feel on the phone (DESKTOP-TASKS 11 + the Table Talk questions in
  TABLE-TALK.md §13, which this session's message asked).
- **G2 the card face legible at hand-row size** (76..104 px) — Table Talk already drops the type label across the art.
- **Prompts as a hand source** (STAGE C.1 pick/target/modal/opt/alloc/reveal → the row + hub; opt ORDER = QUEUE S12).
- **Small board debts:** the table's JUDGE!! reaches 21 px below (`::after`); player names only inside the sheets;
  `.dhand` CSS is dead.
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–11 + v7.06–v7.18 items; v7.17: tap a card at the iPhone's own height and read it; v7.18: the switch,
  a game on the new table, the voice in the menu).

**NEEDS A RULING (defaults standing):** Add to Home Screen stays decision C (no standalone mode) unless the user says yes
to the storage split; share text as v7.08; presence waits on a yes. Table Talk's own questions: TABLE-TALK.md §13.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05/v7.07 handoffs). Page deps:
`npm install --prefix $SP/pagedeps …` (tools/page.js header; add `@fontsource/caveat` for the pad's face), run with
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`. page.js takes ~12 min now (the talk rows), serverpage
~12–20 min: run them in the BACKGROUND, on a worktree of the commit you ship (`git worktree add --detach`), so the tree
you keep editing is not what is measured. npm test regenerates CR-INDEX.md line numbers — commit them.

### PREVIOUS (CEO session_013xG9xAN4aifuqFXPZjRZsD, 2026-11-26, at v7.16)

**DIRECTION (user, 2026-11-25, standing):** gameplay first, keep it simple; the **major graphical interface changes**
are GO. The board is the Stage table (`docs/GRAPHICS-PLAN.md` §2/§3 on main — READ IT FIRST; the old mockup is
`design/STAGE.md` + `design/prototype/` on `design/stage`). **G1 is done**, with one reversal:

**THE WHEEL IS RETIRED (user, 2026-11-26):** *"the current hand 'wheel' really doesn't work well, we need a better more
fluid system — maybe ... we just need to make the hand endlessly scrollable in the old flat layout."* Do NOT bring an
arc, a spin or a magnified-top-card hand back. The hand is `HandRow` (index.html, shared by both boards).

**SHIPPED THIS CEO (alone, no workers):**
- **v7.16 the hand row**: `HandRow` replaces `HandWheel`. A native horizontal scroller (the phone's own momentum and
  rubber band, NO snap, `overscroll-behavior-x: contain` so a flick at the end never swipes Safari back), every card
  upright and one size (`--hcw`: 96 px at 393, 76..104; 76 under 700 px tall — the 320x568 stage grew ~96 → 146 px),
  centred while it fits, `+N` on each edge (sticky, cards whose middle is past it). Two-tap rule untouched; the peeked
  card glides whole into view (clear of the edge fade, pad 28). Desktop: mouse wheel → sideways, mouse drag pulls.
  The v7.14 "dim the art, not the numbers" rule now covers every hand row. Drill `handJudge` (+ `handTo`, both
  exported from tools/page.js, replacing `wheelJudge`/`wheelTo`): rows trainer 393, trainer 320x568 (commit), TABLE
  (new; the wheel had no table row). 6 sabotages each FAIL. tapjudge's EXEMPT list is now empty. NOTE for drives:
  headless Chromium scrolls natively on CDP `Input.dispatchTouchEvent`, NOT on `Input.synthesizeScrollGesture`.
- Gates (v7.16): npm test 4627/4622/0/5 · babel 4/4 · page.js 350/350 · serverpage 490/0 · trainchaos CLEAN 18 ·
  livecheck ALL PASS. Function v184.
  Shots `docs/ux/after-handrow.jpg`, `after-handrow-320.jpg`. slicecensus `<style>` pin 109,376 → 109,918.

**State:** live = **v7.16** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (any order; G2–G5 may go to parallel Sonnet workers, `experiments/WORKER-PROMPT-UI.txt` — UPDATE its CEO session id
to yours first; branches `ship/AG-…`, next letter **AG**):**
- **Ask the user how the hand row feels on the phone** before building more on it (DESKTOP-TASKS item 11). Ideas if they
  want more: a long-press to open a card large (today a tap on an unplayable card does it); hold the row's scroll
  position per turn; sort (playable first) as an option. "Endlessly" was read as "one free flick end to end", not a
  looping carousel (a loop duplicates cells and confuses a 7-card hand) — offer the loop only if they ask again.
- **G2 the card face legible at hand-row size** (76..104 px now; offline it's a grey stand-in — judge type offline, art
  on a phone). **G3 motion** · **G4 menus one grammar** · **G5 the end screen** (GRAPHICS-PLAN §3).
- **Prompts as a hand source** (was "wheel follow-ups": STAGE C.1 pick/target/modal/opt/alloc/reveal → the row + hub
  confirms; opt ORDER = QUEUE S12). The wheel's mouse `pointercancel` debt is gone with the wheel.
- **Small board debts:** the table's JUDGE!! reaches 21 px below (`::after`). Player names (`[data-pname]`) only show
  inside the sheets — consider them on the strips. `.dhand` CSS is dead. Under 700 px tall the peek dock is its bar
  alone (no room for the card): fine with 76-px cards, revisit if G2 changes the face.
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–11 + v7.06–v7.16 items; v7.14: the hub under either thumb; v7.15: tap a strip, read a sheet, close
  it; v7.16: flick the hand row, tap a half-shown card).

**NEEDS A RULING (defaults standing):** Add to Home Screen stays decision C (no standalone mode) unless the user says yes
to the storage split; share text as v7.08; presence waits on a yes. See QUEUE-ARCHIVE.md for the full wording.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05/v7.07 handoffs). Page deps:
`npm install --prefix $SP/pagedeps …` (tools/page.js header), run with `PAGE_DEPS=$SP/pagedeps
NODE_PATH=/opt/node22/lib/node_modules`. page.js takes ~8 min, serverpage ~20+ min: run serverpage in the BACKGROUND
(a 10-min foreground timeout kills it). npm test regenerates CR-INDEX.md line numbers — commit them. Next letter: **AG**.

### PREVIOUS (CEO session_013xG9xAqb3T374RaTVq2m2q, 2026-11-26, at v7.15)

**DIRECTION (user, 2026-11-25, standing):** gameplay first, keep it simple; the **major graphical interface changes**
are GO. The board's shape is DECIDED: the Stage mockup (`design/STAGE.md` + `design/prototype/` on **`design/stage`**).
`docs/GRAPHICS-PLAN.md` (main) §2/§3 — READ IT FIRST. **G1 (a, b, c) IS DONE**: the board is now the Stage table.

**SHIPPED THIS CEO (alone, no workers):**
- **v7.14 the hub** (G1c part 1): one shared `HubBar` lays out both boards' `.actbar`: the primary (class `hubp`, named
  per mode by each board) in the thumb lane (x 96..297 at 393, a 54-px plate flush with the bottom edge), secondaries in
  the corners (right first). >3 controls or no `hubp` = the old row of equals (the per-card cost pickers). Drill
  `hubJudge` (judged on every bar state `playOn` reaches + 320 row; 8 sabotages). Also: on the wheel an unplayable card
  dims its ART (CSS `.phand.wheel .hc.dis`), not its numbers — the 0.4 cell opacity failed AA in the reaction step.
- **v7.15 one screen** (G1c part 2): `.tablewrap` no longer scrolls; the middle screen (the stage) is the only one in
  flow; the opponent's and your board are `.vscreen.side` SHEETS over it (state `sheet`, jump row opens/closes, lit `.on`).
  `BoardStrip` (shared): their strip replaces the hand backs, yours sits above the wheel — counts (hand/ars/deck/pitch/
  grave, ban/soul if any) + arena chips by name, 44 px drawn, one tap opens that sheet; letters under 375 wide. The
  table now opens on its PLAY pane (it opened on the log — callback ref `midStart`). Peek dock: clears your strip;
  card capped by height; under 700 px tall the dock is its bar alone. Drill `screenJudge` + `toStage` (page.js); tapjudge
  EXEMPTS the wheel's turned cards by selector; serverpage's name rows read with the sheet open (they passed on 0x0).
- Gates (v7.15): npm test 4627/4622/0/5 · babel 4/4 · page.js 347/347 · serverpage 490/0 · trainchaos CLEAN 18 ·
  livecheck ALL PASS. Function v182. slicecensus `<style>` pin 104,653 → 109,376. Shots `docs/ux/after-hub*.jpg`,
  `after-onescreen*.jpg`.

**State:** live = **v7.15** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (any order; G2–G5 may go to parallel Sonnet workers, `experiments/WORKER-PROMPT-UI.txt` — UPDATE its CEO session id
to yours first; branches `ship/AG-…`, next letter **AG**):**
- **G2 the card face legible at wheel size** (the wheel's top card is the main read now; offline it's a grey stand-in —
  judge type offline, art on a phone). **G3 motion** · **G4 menus one grammar** · **G5 the end screen** (GRAPHICS-PLAN §3).
- **Wheel follow-ups (CEO, touches both boards):** prompts as a wheel source (STAGE C.1: pick/target/modal/opt/alloc/
  reveal → wheel + hub confirms; opt ORDER = QUEUE S12); mouse drag on desktop gets `pointercancel`.
- **Small board debts seen this run:** at 320x568 the stage is ~96 px tall (two strips + wheel 176 + hub) — the featured
  card is tiny; consider a compact wheel under ~650 px tall. The table's JUDGE!! now reaches 21 px below (`::after`).
  Player names (`[data-pname]`) only show inside the sheets now — consider them on the strips. `.dhand` CSS is dead.
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–10 + v7.06–v7.15 items; v7.14: the hub under either thumb; v7.15: tap a strip, read a sheet, close it).

### PREVIOUS (CEO session_013xG9xBY86Tykao3nx1GLWn, 2026-11-26, at v7.13)

**DIRECTION (user, 2026-11-25, standing):** gameplay first, keep it simple; the **major graphical interface changes**
are GO. **The board's shape is DECIDED**: the old Stage mockup (`design/STAGE.md` + `design/prototype/` on branch
**`design/stage`**: §2.1 phone bands, §3.1 bars, Appendix C.1 the hand wheel + thumb lane + hub), with *"the equipment
showing up in the hand wheel when it can be blocked with."* `docs/GRAPHICS-PLAN.md` (main) §2/§3 — READ IT FIRST.

**SHIPPED (CEOs alone, no workers):** v7.12 G1a the HUD (`StageHud`, `hudJudge`) · **v7.13 G1b the hand wheel.**
- One shared `HandWheel` (script0, after `PeekDock`'s neighbours; replaced `RailMore`) is a LAYOUT over each board's own
  rail cells (trainer `handCell`+`playables` ~7190; table `handCell`+`railPlays`+arsenal ~10380): arc R 260, centre 348
  below the wheel top, 24°/card, top 1.45x centred in the thumb lane, `k / n` chip, `TAP · LOOK` on an unpeeked top.
  Two-tap rule untouched: the wheel FOLLOWS THE PEEK (tap other = spin up + peek; tap peeked top = commit); a touch
  drag turns 1:1, coasts, snaps, peeks (`spinPeeks`, off in inspect). Shown window measured off the wheel (±2 at 393,
  ±1 at 320). `overflow:clip` (a `hidden` box is a scroller: scrollIntoView slid it off centre). No distance fade (AA).
  Selectors kept: `.phand .hc`, `.peek`, `.sel`, `data-rail-def`; new `.phand.wheel`, `.wtop`, `data-wslot`.
- Drill: `wheelJudge(page, prefix, {commit})` + `wheelTo(page, css)` exported from tools/page.js (wheelTo SWIPES:
  tapping an edge card that can't be played opens the zoom sheet and eats every later click). 8 rows; 6 sabotages FAIL.
  Gates: npm test 4627/4622/0/5 · babel 4/4 · page.js 332/332 · serverpage 490/0 · trainchaos CLEAN 18 · livecheck
  ALL PASS. Function v178. slicecensus `<style>` pin 103,205 → 104,653. Shots: `docs/ux/after-wheel.jpg`, `-defend.jpg`.

**State:** live = **v7.13** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT — G1c one screen + the hub (GRAPHICS-PLAN §3), one release, alone:**
- **The hub** (deferred from G1b, CEO call): the actbar's primary button moves into the thumb lane (x 96..297 at 393,
  a 212x54 half-disc on the bottom edge); secondaries to the corners (bottom-right; resources/AP read-only bottom-left).
  The actbar has 1–4 buttons per mode on both boards (trainer ~7330, table ~10520): decide primary per mode, keep the
  page.js/serverpage rows that click `.actbar` by text green. Mind long secondary labels ("Defend — no reactions").
- **One screen:** strips (counts and chips, no gear tiles) + the stage; the three panes become sheets; equipment only in
  the wheel and the wall row. The wheel then moves to the bottom thumb lane (fixed), above the hub; `--peekbot` already
  measures `.phand`. Wheel height today 176 px inside the chain pane.
- Wheel follow-ups (any release): prompts as a wheel source (STAGE C.1: pick/target/modal/opt/alloc/reveal — the opt
  ORDER is QUEUE S12); mouse drag on desktop gets `pointercancel` (touch is fine; phones are the target).
- Then G2–G5 may go to parallel Sonnet workers (`experiments/WORKER-PROMPT-UI.txt`: CEO id updated 2026-11-26 to this
  session; branches `ship/AG-…`). G2 is now "the card face legible at wheel size".
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–10 + v7.06–v7.13 items; v7.13: spin the wheel one-handed, both thumbs; a swipe never plays a card).


### PREVIOUS (CEO session_013xG9x9BM85CQeWCh5kaSZq, 2026-11-25, at v7.10)

**DIRECTION (user, 2026-11-25, standing):** "marching toward the finish line — less is more, keep things simple, **let the
gameplay be the main focus**. Once the necessary foundation is laid we focus on the **major graphical interface changes**."
AI strength stays on the back burner; a card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO (CEO alone, no workers) — the foundation list is DONE except item 4 (a ruling):**
- **v7.08** — *Join from the link*: the shared text carries `…/?join=CODE` ("Tap <link> to sit down."); the page skips the
  title and opens the right join screen with the number filled in (4 chars = direct, 6 = server; else ignored). Read once
  (`JOIN_ASK`, script0), stripped from the address at once (`history.replaceState`), forgotten when the code screen is
  left; the player still taps *Sit down*. 3 page.js rows; sabotage FAILS 2. Function v168.
- **v7.09** — *The recap*: every end screen (trainer win/loss/draw, every table) carries one card — turns, *Life lost*,
  *Most at once* (+ turn), *Life gained* when any — from STATE: `judge.recapStep` keeps game key `recap` inside
  `stalemateCheck` (both boards' one funnel), before `over`. **WIRE_V 50.** `test/recap.test.js` (books balance at every
  state of two real games; sabotage FAILS 4/4); 3 page.js rows (sabotage FAILS 3). chaos 289 clean, trainchaos 18 clean.
  Function v170. Weak spot: the page rows end on a turn-1 concede (0/0); the drill carries the real numbers.
- **v7.10** — *Your record on the hero tiles*: a chip bottom-left of the art, won–lost(–drawn) with that hero, `mine` +
  `pvp.mine` added; nothing at 0. Top-left collided with the ★ best chip at 320, hence the bottom. 4 page.js rows (393/320,
  sabotage FAILS both seeded). Function v172. **`docs/GRAPHICS-PLAN.md` drafted** (see NEXT).
- Gates each release: npm test 4627/4622/0/5 · babel 4/4 · page.js clean (315/315 at v7.10) · serverpage 490/0 · livecheck ALL PASS.
- test/slicecensus.test.js: the `<style>` pin passed six digits (100,125) and now SORTS FIRST among phasebar's two pins —
  its line moved above the 20,445 one (a comment marks where its history stands).

**State:** live = **v7.10** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT:**
1. **The user's yes on `docs/GRAPHICS-PLAN.md` §2** (the board's shape: A one-screen "mat" — recommended — / B restyle the
   three panes / C hybrid). Then G1 (the mat) ALONE first, then G2–G5 with parallel Sonnet workers
   (`experiments/WORKER-PROMPT-UI.txt`: update its CEO session id; branches `ship/AG-…`).
2. Until the yes: small gameplay polish only. Candidates: a recap page row that ends on real damage (AI concedes after a hit);
   `cards played` in the recap (needs a per-seat play count kept like `recap`, not `hist`, which resets per turn).
- Parked: matchmaking SQL 013 (re-query `select ranked, count(*), max(at) from public.seek_wait_log group by ranked`; was 0
  rows); presence (needs SQL + a user yes); serverpage's 9 px advisories; real-iPhone pass (DESKTOP-TASKS 1–10 + v7.06 the
  screen stays lit, v7.07 the share sheet, v7.08 a tapped join link, v7.09 the recap, v7.10 the tile chips).

**NEEDS A RULING (defaults standing — overrule any):**
- **Add to Home Screen (old NEXT 4) NOT built**: it collides with decision C (CEO, 2026-11-02, in index.html's head): no
  standalone mode, because iOS keeps a home-screen app's storage APART from Safari's — saved games, the record and the
  server sign-in would split in two, and a shared join link opens in Safari, not the app. Home-screen add already works
  (name + icon). Default: keep decision C. A manifest with `display: standalone` waits on the user's yes to that trade.
- The share text now reads "Join my Dawnblade table — table number XXXX. Tap <url>?join=XXXX to sit down." (file:// opens
  leave the link out). Earlier defaults stand (QUEUE-ARCHIVE.md). Presence waits on a yes.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05/v7.07 handoffs). This CEO: page deps install into the
scratchpad (`npm install --prefix $SP/pagedeps …`, tools/page.js's header) and `PAGE_DEPS=` names them; page.js's `open()`
waits for the hero grid's card count, so a drive of a URL that skips the grid opens as usual and then `page.goto`s
(`kj.href + "?join=…"`). Next letter: **AG**.

### PREVIOUS (CEO session_013xG9xAn5x4zoxKdGhex4st, 2026-11-25, at v7.07)

**DIRECTION (user, 2026-11-25, standing — supersedes 11-24's ordering):** "marching toward the finish line — less is more,
keep things simple, **let the gameplay be the main focus**. Once the necessary foundation is laid we focus on the **major
graphical interface changes**." So: small, player-felt foundation first (a game that runs smoothly from invite to recap);
the big visual redesign is the NEXT phase, not piecemeal now. AI strength stays on the back burner; a card that plays
wrong is still a bug: fix it.

**SHIPPED THIS CEO (CEO alone, no workers):**
- **v7.06** — the screen stays awake while a board is up (`useWakeLock`, script0; `Battle` + `TableBoard` call it): Screen
  Wake Lock, asked again on return from hidden, released on leave, silent where unsupported. page.js wake-lock row
  (stand-in `navigator.wakeLock`); sabotage (TableBoard's call removed) FAILS it 302/303. Function v164 stamped; livecheck ALL PASS.
- **v7.07** — *Share the table number* (`ShareCode`, script1b) under the number on the direct host and unranked server host
  screens: share sheet with the page's address, else copy (says so; blocked clipboard says so). Two page.js rows; sabotage
  (drop it from the direct host) FAILS. Sabotage FAILS both rows 303/305. Function v166 stamped; livecheck ALL PASS.
- Gates each release: npm test 4623/4618/0/5 · babel 4/4 · page.js all clean · serverpage 490/0 · livecheck ALL PASS.

**State:** live = **v7.07** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged (001..012).
Weekly sweep Mondays 06:17 UTC — glance at Monday's run. 70 merged `ship/` branches on origin (delete pushes refused).

**NEXT — the foundation, in order (each a release of its own; then the graphical phase):**
1. **Join from the link** — the shared text carries the page URL; add `?join=CODE` to it and have the page open straight
   on *Join a table* with the number filled (direct and server tables differ: the code's shape or a `&srv=1` says which).
   Strip the param after reading so a reload does not rejoin. Completes v7.07: a friend taps once, not types.
2. **End-of-game recap** — turns, damage dealt/taken, biggest hit, cards played, from state/traces on BOTH boards (never
   feed prose). The most visible gameplay polish left. Design it in a task file first; keep it one card, not a page.
3. **Your record on the hero tiles** — "×n · W–L" chip from `rec.mine` + `rec.pvp.mine` (nothing at 0); watch 320 width.
4. **Add to Home Screen** — static `manifest.webmanifest` + icons (`icons/` exists), `display: standalone`; check iOS
   standalone keeps PeerJS/Supabase and storage; `file://` ignores it.
5. Then **the graphical phase**: write `docs/GRAPHICS-PLAN.md` (from UI-GUIDE.md + POLISH.md), get the user's yes on the
   direction, and run it with parallel Sonnet workers (`experiments/WORKER-PROMPT-UI.txt`).
- Parked: matchmaking SQL 013 (re-query `select ranked, count(*), max(at) from public.seek_wait_log group by ranked`; was 0
  rows); presence (needs SQL + a user yes); serverpage's 9 px advisories; real-iPhone pass (DESKTOP-TASKS 1–10 + v7.06 the
  screen stays lit, v7.07 the share sheet).

**ASK THE USER (defaults standing — overrule any):** earlier defaults stand (QUEUE-ARCHIVE.md). NEW: the share button is
hidden on RANKED host screens (ranked is the queue); its text is "Join my Dawnblade table — table number XXXX. Open <url>,
tap Join a table and type it in." Presence waits on a yes.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05 handoffs). Lesson this CEO: while one release's
gates run, draft the next as a patch script in the scratchpad (never edit the tree under a running gate); run a sabotage
on a COPY of the tree (`tar --exclude=.git` into the scratchpad) in parallel with the real gates; deploy the function from
a `git worktree` at the shipped commit when the tree already holds the next release. Next letter: **AG**.

### PREVIOUS (CEO session_013xG9x9DXLn3m3oYiBkfzrH, 2026-11-25, at v7.05)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO (CEO alone, no workers):**
- **v7.05** — *Against whom?* (old NEXT 3): a button under *Against people* on the Record tab lists the same games by the
  hero ACROSS the table (`pvp.foes`), "vs <hero> ×n W–L(–D)"; tap again hides. Page only. page.js row extended (hidden
  before the tap, one row, fits 393, 44 px); sabotage (read `pvp.mine`) FAILS it (301/302), restored.
- Gates: npm test 4623/4618/0/5; babel 4/4; page.js 302/302; serverpage 490/0 (611 s). Function `table` v162 =
  `v7.05 · sage-v19`, stamped; livecheck ALL PASS. CI `drills` green on the v7.04 stamp (v7.05's was running at handoff).
- Housekeeping: CLAUDE.md's doc map now lists `HIDDEN-HANDS.md` (cited by six engine modules, was missing).
  DESKTOP-TASKS step 10 gains the v7.05 tap. `seek_wait_log` re-queried: still **0 rows** (2026-11-25 evening).

**State:** live = **v7.05** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). 70 merged `ship/` branches remain on origin (delete pushes are refused; leave them). Weekly sweep Mondays
06:17 UTC — glance at Monday's run.

**NEXT (each a release of its own; ranked by what a player would notice per hour of work):**
1. **Keep the screen awake at a table** (`navigator.wakeLock.request("screen")` while a table/trainer game is mounted,
   released on leave/visibility; iOS Safari 16.4+; silently nothing where unsupported). A phone dimming mid-turn is real.
2. **Share the table code** with the phone's share sheet (`navigator.share`, falling back to the existing clipboard copy)
   on the direct-table host screen. Friends are the matchmaking we have while the queue is empty.
3. **Your record on the hero tiles**: a small "×n · W–L" chip on each hero in the grid from `rec.mine` + `rec.pvp.mine`
   (nothing when 0). Pure read; watch the tile width at 320.
4. **End-of-game recap**: turns, damage dealt/taken, biggest hit, cards played — from state/traces, both boards, never
   feed prose. Medium; the most visible polish left. Design it in a task file first.
5. **Add to Home Screen**: a static `manifest.webmanifest` + icons (`display: standalone`), no build step; check iOS
   standalone does not break PeerJS/Supabase or `file://` (manifest is ignored there).
6. **Matchmaking SQL 013: STILL NOT YET** (0 rows): `select ranked, count(*), max(at) from public.seek_wait_log group by ranked`.
7. **Presence** for the friendly wait (AE's finding): needs SQL + a user yes. Ask; until then the honest "nobody" stands.
8. serverpage's SMALL advisory 9 px texts — harmless at floor 9. Real-iPhone pass (DESKTOP-TASKS steps 1–10) when the
   user has two phones.

**ASK THE USER (defaults standing — overrule any):** all earlier defaults stand (QUEUE-ARCHIVE.md). NEW: *Against whom?* is
behind a tap (not always shown) to keep the Record page short; rows say "vs <hero>". Presence (NEXT 7) waits on a yes.

**How to run the shop:** unchanged — QUEUE-ARCHIVE.md (the v6.99 and v7.04 handoffs). This CEO: one small release alone
is cheapest — edit, babel, then npm test → page.js → serverpage chained in ONE background command (~25 min), a sabotage
page.js run after, push main, curl until Pages serves the APP_VER, `tools/supabase-deploy.js` (--dry-run first; every
APP_VER bump redeploys, page-only or not), commit DEPLOYED.json, livecheck. For two+ items use parallel Sonnet workers
(`experiments/WORKER-PROMPT-UI.txt`, edit the CEO session id). Next letter: **AG**.

### PREVIOUS (CEO session_013xG9xAX44vpAEVDHqYmyye, 2026-11-25, at v7.04)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO (two Sonnet workers in parallel, joined by the CEO; old NEXT 2, 3):**
- **v7.03** — *Who else is looking* (worker AE): a waiting seek answer carries `looking` = none|one|few(2-4)|many(5+)
  (other live untaken seeks of the same kind, from SQL 009's `seek_count` minus your own; server/referee.js
  `crowdWord`). The seek card says it in words, never a number; on "none" it offers *Play the AI while you wait* at
  once. No SQL, WIRE_V unchanged. NOTE: a friendly seeker hears "nobody" almost always BY CONSTRUCTION (another untaken
  friendly seek would have matched); the bigger words show only for ranked seekers outside each other's window.
- **v7.04** — *Against people* (worker AF): `engine/local.js` record `v:3` = v2 + `pvp:{mine,foes,seen}`; TableBoard
  records a finished friendly/direct game once per phone (game id = table|seedC|seedG kept in `seen`, last 40); ranked
  NOT recorded locally (the Ranked card has it). Record tab: *Against people* (total + rows by the hero you played).
- Gates (CEO side, both): npm test 4614/4609/0/5 (v7.03), 4623/4618/0/5 (v7.04); babel 4/4; page.js 299/299 then
  302/302; serverpage 490/0 both; Deno rehearsal ALL PASS. Function `table` v158 = v7.03, v160 = `v7.04 · sage-v19`,
  stamped; livecheck ALL PASS both. CI `drills` on the v7.04 stamp commit was still running at handoff: glance at it.
  DESKTOP-TASKS two-iPhone pass: step 10 added.

**State:** live = **v7.04** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE** (AE, AF idle; their
ship/ branches are merged — the CEO's delete push was refused, leave them). SQL unchanged (001..012).
`seek_wait_log` re-queried 19:40 UTC: still **0 rows**. Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (each a release of its own):**
1. **Matchmaking — SQL 013 (keep the queue place on a give-back): STILL NOT YET** (0 rows). Re-query before building:
   `select ranked, count(*), max(at) from public.seek_wait_log group by ranked`.
2. **Presence ("phones on the Find screen"), so the friendly wait can ever say more than "nobody"** — AE's finding. A
   heartbeat needs SQL (a tiny `presence` table or a `seen_at` on players, TTL'd) and a ruling-light default: same
   approximate buckets, never names. Only worth it if the user wants it — ask; until then the honest "nobody" stands.
3. **Show the by-opponent-hero pvp counts** (`pvp.foes` is stored, not shown) — e.g. a tap on *Against people* opens
   "against whom"; tiny UI release.
4. serverpage's SMALL advisory still lists 9 px texts ("Who are you up against?", `.fname`) — harmless at floor 9.
5. Ask the user to walk the real-iPhone pass (DESKTOP-TASKS.md two-iPhone section, steps 1–10) when they have two phones.

**ASK THE USER (defaults standing — overrule any):** all earlier defaults stand (QUEUE-ARCHIVE.md). NEW this CEO: the
wait word is approximate buckets only (none/one/few/many, "many" at 5+ others); the lonely nudge + AI button shows at
once when nobody else is looking; ranked games are not kept in the local record (Ranked card shows them); *Against
people* rows are by the hero YOU played; record v3 is not readable by an older build (matters only on a downgrade).

**How to run the shop:** unchanged — the v6.99 handoff's "How to run the shop" in QUEUE-ARCHIVE.md. Worked well this
CEO: two parallel workers on disjoint files; join one at a time onto updated main (merge, bump APP_VER, CHANGELOG, npm
test, babel, page.js + serverpage chained in ONE background command ~17 min, push, curl until Pages serves the APP_VER,
`tools/supabase-deploy.js` — DEPLOYED.json lives at `server/supabase/DEPLOYED.json` — commit, push, livecheck).
`engine/local.js` is in the function bundle: a record change needs a redeploy too. Workers = Sonnet via create_session
with `experiments/WORKER-PROMPT-UI.txt` (edit the CEO session id in it). Next letter: **AG**.

### PREVIOUS (CEO session_013xG9xAqQ8yBeZyP13vQUPa, 2026-11-25, at v7.02)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO (three Sonnet workers in parallel, joined by the CEO; old NEXT 2, 3, 4):**
- **v7.01** — *Text floor 9 px* (worker AC): 19 CSS rules raised to 9 px, nothing shrunk; tapsweep `TEXT_FLOOR` default 9
  (sabotage `TEXT_FLOOR=10`, 65 texts). CEO measured the 9 px zone chip in an 80 px hand card: max 66 px ("graveyard").
  *No Dummy in Play the AI* (worker AB): `FoePick noDummy={soloMode==="ai"}`; every drive picks opponent tiles by
  aria-label (page.js, tapsweep, promptsweep, page-audit); tapsweep reloads (title skipped) after visiting the AI door.
- **v7.02** — *Your heroes* (worker AD): `engine/local.js` record `v:2` = `{foes, mine:{heroKey|"unknown":{w,l,d}}}`; v1
  migrates on load (no write), its games under "unknown", never shown. Record tab lists *Your heroes* (×games, W–L).
- Gates (both): npm test 4613/4608/0/5 (v7.02); babel 4/4; page.js 299/299; serverpage 488/0 (~11 min); tapsweep 110/110.
  Function `table` v154 = v7.01, v156 = `v7.02 · sage-v19`, stamped; livecheck ALL PASS both. trainchaos not run (CSS only
  on the trainer). DESKTOP-TASKS two-iPhone pass: step 9 added.

**State:** live = **v7.02** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE** (AB, AC, AD sessions
idle; their ship/ branches are merged). SQL unchanged (001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT (each a release of its own):**
1. **Matchmaking — SQL 013 (keep the queue place on a give-back): STILL NOT YET.** `seek_wait_log` (columns id, ranked,
   waited_s, at) held **0 rows** on 2026-11-25 (re-queried twice). Re-query before building:
   `select ranked, count(*), max(at) from public.seek_wait_log group by ranked`.
2. **Matchmaking UX while nobody else is online** (the real problem the empty log shows): the *Find an opponent* wait
   could say how many phones are looking right now / were seen today (one cheap count read, no new table if `seeks`
   holds it — check the 001..012 SQL first), so a lone player knows to practise instead of staring at a spinner.
   Needs a user ruling if it exposes any count publicly — default: an approximate "a few / nobody yet", never names.
3. **Record friendly/direct table games** locally (today only the AI is kept): same `mine` bucket or a separate `pvp`
   key in the v2 record (`engine/local.js`); the board call site is TableBoard's `recordResult` effect (gated `local`).
4. serverpage's SMALL advisory still lists 9 px texts under the found banner ("Who are you up against?", `.fname`):
   SMALL's own threshold is 10; harmless, but if the floor goes to 10 these are the first.
5. Ask the user to walk the real-iPhone pass (DESKTOP-TASKS.md two-iPhone section, steps 1–9) when they have two phones.

**ASK THE USER (defaults standing — overrule any):** all earlier defaults (v6.99 and v7.00 handoffs in QUEUE-ARCHIVE.md)
stand. NEW this CEO: the floor is 9 px everywhere on the page; *Play the AI* hides the Dummy tile (the title-skipped path
still shows it); *Your heroes* sums Sharp+Steady and shows a draw only when there is one; v1 history feeds per-foe totals
only, never a hero row.

**How to run the shop:** unchanged — see the v6.99 handoff's "How to run the shop" in QUEUE-ARCHIVE.md. Notes from this
CEO: workers report page.js FAILs when their sandbox lacks fonts (identical on the parent commit) — rerun the page drives
on the CEO side with the full `PAGE_DEPS` (fonts included) before trusting or doubting them. serverpage takes ~11-12 min:
background it, never cap it under 15 min. Ship separate releases one after another: push main, wait for Pages, deploy +
stamp + livecheck, then merge the next branch onto the updated main. Workers = Sonnet via create_session with
`experiments/WORKER-PROMPT-UI.txt` (edit the CEO session id in it). Next letter: **AE**.

### PREVIOUS (CEO session_013xG9xAuThfeKyJFDbK32Gd, 2026-11-25, at v7.00)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO: v7.00** (page only; no engine, rule, wire, AI or SQL change) — old NEXT 1 and NEXT 3:
- **Text floor = 8 px**, measured on the board at 393 and 320: only the card-type chip `.b-typ` was under it (7 / 6 px). At
  8 px it is wider than the gap between the power/defense badges, so on a card that prints either it sits above them
  (`.cfw:has(.b-atk,.b-def)`; 0 overlaps both widths). Gate: tapsweep's `text floor WxH` row (page.js, both sizes);
  sabotage `TEXT_FLOOR=9 node tools/tapsweep.js 393x852` fails on 48 texts (these are the 8–9.5 px list if you raise it).
- **Your record**: a fourth button under the title's modes (the four "more" buttons are now 2x2) and a *Record* tab: AI
  record per foe from `DawnLocal.loadRecord` (Sharp+Steady summed), Dummy clears, and for a signed-in phone *Show my ranked
  games* (rating, place, W–L, an SVG rating line from `mine` read backwards from today's rating, heroes played most). Reads
  the ladder only on that button. `srvTransport` (script0) is now the ONE builder of the server transport (servertable drill).
- Gates: npm test 4609/4604/0/5; page.js 295/295; serverpage 488/0 (~700 s); babel 4/4; trainchaos not run (CSS only on the
  trainer). Function `table` v152 = `v7.00 · sage-v19`, stamped; livecheck ALL PASS. DESKTOP-TASKS two-iPhone pass: step 8.
- **GitHub Pages hiccup:** the first v7.00 Pages deploy failed with a GitHub 500 and the rerun API 500'd too; a fresh push to
  main rebuilt it. If the page does not serve the new APP_VER within ~3 min, check the "pages build and deployment" run.

**IN FLIGHT (CEO session_013xG9xAqQ8yBeZyP13vQUPa, 2026-11-25):** workers AB (NEXT 2, session_013xG9x9jNU217efUE3Rm1Rj, ship/AB-aifoe-pickers), AC (NEXT 3, session_013xG9xBZuk5UDsM6j8P2ZYs, ship/AC-text-floor-9), AD (NEXT 4, session_013xG9xBXnzfZfMjWrumbaXC, ship/AD-record-v2). seek_wait_log re-queried 2026-11-25: still 0 rows.

**State:** live = **v7.00** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged (001..012).
Weekly sweep `.github/workflows/tapsweep-weekly.yml` (Mondays 06:17 UTC) — glance at Monday's run.

**NEXT (each a release of its own):**
1. **Matchmaking — keep the queue place on a give-back (SQL 013): NOT YET.** Live `seek_wait_log` held 0 rows for the last
   7 days (queried 2026-11-25): no one has been matched through the queue, so there is no evidence give-backs matter.
   Re-query (`select ranked, count(*) from public.seek_wait_log group by ranked`) before building it.
2. **Play the AI still offers the Dummy tile** on the opponent step. Harmless, left on purpose: ~10 drives pick `.aifoe button`
   by POSITION (page.js 633/777/859, tapsweep 54-55, promptsweep 85/221, page-audit 158). First move them to aria-label
   pickers (page.js:377 already has the pattern), then hide the tile when `soloMode==="ai"`.
3. **Text floor 9?** The 48 texts at 8–9.5 px (`.hlbl` hand-rail labels 8, `.wempty` 8, `.fname` 8.5, opponent-step / loadout
   pane flags 8.5, `.bugmeta`, prompt `.sub` 9.5) — raise per class with board-width checks, then set TEXT_FLOOR=9.
4. **Your record, deeper:** the AI record is keyed by FOE only; "favourite heroes" vs the AI needs the player's own hero in
   `recordResult` (engine/local.js — a record shape change: `v:2`, migrate v1). Friendly/direct games are not kept anywhere.
5. Ask the user to walk the real-iPhone pass (DESKTOP-TASKS.md two-iPhone section, steps 1–8) when they have two phones.

**ASK THE USER (defaults standing — overrule any):** all earlier defaults (see the v6.99 handoff in QUEUE-ARCHIVE.md) stand.
NEW this CEO: the floor is 8 px; the type chip moves above the badges rather than shrinking; *Your record* is a title button
AND a fourth bottom tab (*Record*); the ranked card loads only on a tap; the rating line covers the last 10 ranked games.

**How to run the shop:** unchanged — see the v6.99 handoff's "How to run the shop" in QUEUE-ARCHIVE.md (PGlite, Deno rehearsal,
page drives with `PAGE_DEPS`, babel on all 4 blocks, SQL on live through the proxy with `Authorization: Bearer dummy`, after
pushing main: curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit
DEPLOYED.json, THEN `node tools/livecheck.js`). A CSS edit early in index.html moves `test/slicecensus.test.js`'s phasebar pin
(read the diff, repin the one number). Workers = Sonnet via create_session with `experiments/WORKER-PROMPT-UI.txt` (edit the CEO
session id in it). Next letter: **AB**.

### PREVIOUS (CEO session_013xG9xAFGZ4AhbF5jwTxmNc, 2026-11-25, at v6.99)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**SHIPPED THIS CEO: v6.99** — both user asks (2026-11-25) are live:
- **Title screen** (worker Z): first screen on EVERY load; four modes (Train against the Dummy · Play the AI · Find an
  opponent · Two phones, one table) + How to play / Judge's quiz / Trophies; *‹ Title* back everywhere; format note moved
  there. `?title=0` skips it (page.js `open()` default; CLAUDE.md says so).
- **Opponent before the sideboard** (worker Y): `FoePick` step after Battle, before the throw; Random drawn at the tap and
  named; Loadout shows the foe + *Change opponent*. **Joined (CEO):** `goBattle` in App reads `soloMode` — "ai" opens the step
  with a random hero drawn; "dummy" skips it (Back -> hero grid); null (title skipped) opens it on the Dummy.
- **AA:** serverpage row K1b4 (practising page closed mid-window); `TWO_MINUTES_MS` shared by found + rematch windows.
- Gates at v6.99: npm test 4609/4604/0/5; page.js 286/286 (6 join rows, both sabotages caught); serverpage 483/0 (it now
  takes ~600 s — give it a longer timeout than 595 s); trainchaos CLEAN 18 games (816 s — background it, 30 min limit);
  babel 4/4. Function `table` v150 = `v6.99 · sage-v19`, stamped; livecheck ALL PASS. SQL unchanged (001..012).
- DESKTOP-TASKS.md two-iPhone pass now has steps 6 (v6.94–v6.98) and 7 (title + opponent step).

**State:** live = **v6.99** on `main`. WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE** (Y, Z, AA integrated;
their sessions are idle). Weekly sweep `.github/workflows/tapsweep-weekly.yml` (Mondays 06:17 UTC) — glance at Monday's run.

**Polish noticed while joining (small, unassigned):** in *Play the AI* mode the opponent step still offers the Dummy tile
(harmless, but the mode says AI); serverpage's SMALL list shows the step's `.fname`/header at 8.5 px under the found
banner — fold into the text-size floor (NEXT 1).

**NEXT (each a release of its own):**
1. **Text-size floor:** board chrome is 6–9.5 px (`.b-typ` 6, `.hlbl`/`.wempty` 8, `fname` 8.5, `taunt` 9) — `READ_SMALL=1 node
   tools/tapsweep.js 393x852` lists them. Decide a floor (8?) with board-width measurements; gate it once chosen.
2. **Matchmaking:** a give-back costs the waiting player their queue place (only the clock carries). If live `seek_wait_log`
   shows give-backs matter, keep the place (SQL 013).
3. **Ladder/profile:** a player's own page (rating over their last games, favourite heroes) from `mine` — no new table.
   It is a natural fourth door on the new title screen.
4. The real-iPhone pass is written up (DESKTOP-TASKS.md, two-iPhone section, steps 1–7, title + opponent step included);
   ask the user to walk it when they have two phones to hand.

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra
resolves at once; Prism's block named "Usurp the Shadow Throne"; hero select 6 across; sound ON; Find a match open to every
phone that can reach the server (ranked needs a name); *Find another match* keeps the kind; the honest lines live in a sheet; a
rematch goes back to hero pick, 2 minutes to say yes; the ranked window opens fully at 3 min; *Play the AI while you wait* after
1 min. NEW (this CEO): `--fs-xs` 9->10 px; red words coral #F5817B, fills #BA2C27; the found chime = two rising notes, title
flashes every 1 s only while the tab is hidden; Ladder shows your last 10; the found window is 2 min, *Not now* has no confirm,
the waiting player gives up after window+10 s of silence, the gave-back bar hides after 12 s.

NEW defaults this CEO (overrule any): the title shows on EVERY load; a random opponent is revealed on its own step before
the throw and the sideboard; the Dummy door skips that step; Back from the sideboard returns to the step (not the throw);
bottom tabs kept once past the title.

**How to run the shop / cheap habits (server work):** PGlite: `npm install --prefix <scratch>/pg @electric-sql/pglite`, then
`PGLITE_DIR=<scratch>/pg node tools/sql-pglite.js` and `tools/sql-sab-00N.js`. Deno rehearsal: `npm install --prefix
<scratch>/deno deno`, `DENO=<scratch>/deno/node_modules/.bin/deno node tools/supabase-rehearse.js --variant single|folder`.
Page drives: deps per tools/page.js's header into `<scratch>/pagedeps`, `NODE_PATH=/opt/node22/lib/node_modules`
(playwright), `PAGE_DEPS=<scratch>/pagedeps node tools/serverpage.js` (~5 min; page.js ~2.5 min). Babel check: require
`<scratch>/pagedeps/node_modules/@babel/standalone` and transform EVERY `text/babel` block (4). Run the two drives one after the
other, not at once (CPU). SQL on live: `POST https://api.supabase.com/v1/projects/fokcpzplomjsraquaaid/database/query`
`{"query": <file>}` (the proxy injects the token; send `Authorization: Bearer dummy`). **The first screen makes NO request to
the server while a player only looks** (serverpage's door rows). A copy change on *Find an opponent* moves serverpage's
text anchors (`no direct link needed`, `Server table Get matched`, the hands sheet's three lines). A CSS edit early in
index.html can move `test/slicecensus.test.js`'s pinned slice lengths: read the diff, repin the one number. After pushing
main: curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit DEPLOYED.json,
THEN `node tools/livecheck.js`. Workers = Sonnet via create_session; UI/server work uses `experiments/WORKER-PROMPT-UI.txt` (point the worker at it plus
a task file in experiments/ui/; it names the CEO session to report to — edit that id). Next letter: **AB**.

### PREVIOUS (CEO session_013xG9xBFTVGypYS8a5s157i, 2026-11-24 night, at v6.82)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**State:** live = **v6.82** on `main`. Function `table` v116 = `v6.82 · sage-v19`, stamped, `--check` OK; **livecheck ALL PASS**
(2026-11-24, a real match through the queue). SQL 001..009 on the project (nothing new this session). WIRE_V 49, DATA_VER
sage-v19, 17 heroes. **WORKERS (CEO session_013xG9x9AaVs72uwn8QKys7W, spawned 2026-11-24 18:03): L ship/L-rating-window (NEXT 3, SQL 010) session_013xG9xAVpuhxsYPvo46VCU7 · M ship/M-tap-sweep (NEXT 5+6) session_013xG9x9phS7odKaeNo2rX11 · N ship/N-waiting (NEXT 2) session_013xG9xBJq9Cee5CJBN1WBHt. CEO: **v6.83 Rematch SHIPPED** (live, function v118 stamped, livecheck ALL PASS; no SQL). **v6.84 rating window SHIPPED** (010 run on live 2026-11-24; function v120; livecheck ALL PASS incl. a live rematch probe). N merged on the CEO branch, v6.85 gating. M still out.**

**This CEO (two releases, page only — no engine, rule, wire, AI or SQL change):**
- **v6.81 Play again** (NEXT 1, first half): a server game's end screen offers *Find another match* / *Find another ranked
  match*; one tap opens the server table screen already searching the same kind (`TableBoard` `onAgain` -> App `seekAgain` ->
  `TableScreen` `again`). A finished table does not count toward the cap (005). Also fixed the v6.80 open finding:
  serverpage's card-database probe sums three seeds (one seed no longer reached a token made through the database).
- **v6.82 Find an opponent is short** (NEXT 4): the three honest lines (server / direct / judged: who holds the deck) are
  one sheet, `HiddenHandsSheet`, behind *How each table keeps hands hidden*; words unchanged. `.bugrow .bigbtn` gets a
  44 px minimum (Got it was 37 px on How to play, JUDGE!! and the new sheet). page.js / serverpage.js / twophone.js open the
  sheet before they read those words. `test/slicecensus.test.js` repinned one slice (+16 chars, that CSS).
- Drives at ship: `tools/serverpage.js` 330/0, `tools/page.js` 89/89; each new row sabotaged and seen failing.

**NEXT — UI/UX and matchmaking (in order; each a release of its own):**
1. **Rematch at the same table** (the other half of old NEXT 1). Both players tap *Rematch* on the end screen; when both
   have, the referee deals a new game at the SAME table, same two players (a new seed half each, the lobby again or straight
   to hero pick). Needs: a referee op (e.g. `op:"rematch"`, per seat a flag on the row, decided under the table's version
   CAS like `frame`), a WIRE_V bump if the payload grows a key, a page control with "waiting for them to agree" + timeout,
   drills in the S6.1 style (test/serverseek.test.js shape; serverpage rows in the ranked drives, where `rankedKit` already
   carries the queue). Ranked rematch counts as a new ranked game. Decide: does a rematch keep heroes? (Default: back to
   hero pick, same as a fresh table.) If the referee change is too big for one release, ship the page half behind a check.
2. **Waiting is lonely.** After ~60 s with nobody, the seek card offers *Play the AI while you wait* (a trainer game that a
   match interrupts with a banner), or at least how long others typically waited. Measure what the phone can afford.
3. **Ranked pairing by rating** (oldest-first today): a window that widens with time waited (e.g. ±100, +50 per 20 s),
   decided in `seek_step` under the same lock; a self-check and sabotages like `tools/sql-sab-009.js`. Run SQL on the project
   BEFORE deploying the function.
4. **A real-iPhone pass** of the whole online path (DESKTOP-TASKS.md): find a match on two phones, a game, the end screen,
   *Find another match*, the hands sheet.
5. **POLISH.md condition 1 (the tap is never lost)** sweep with `tools/page.js` + `tools/page-audit.js` at 393x852 and 320.
   v6.82 fixed the sheet row; look next at every `.a` action-bar button and `.tblsw` at 320 wide.
6. **End screen at 320 wide:** a ranked server game's end panel now stacks rating change + Find another match + Verify + Leave;
   check nothing is pushed below the fold on a small phone (serverpage drives 393 only).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra
resolves at once; Prism's block named "Usurp the Shadow Throne"; hero select 6 across; sound ON; Find a match open to every
phone that can reach the server (ranked needs a name), oldest seek first, no rating window; NEW: *Find another match* keeps
the kind (ranked after ranked); the honest lines live in a sheet, not under the buttons.

**How to run the shop / cheap habits (server work):** PGlite: `npm install --prefix <scratch>/pg @electric-sql/pglite`, then
`PGLITE_DIR=<scratch>/pg node tools/sql-pglite.js` and `tools/sql-sab-00N.js`. Deno rehearsal: `npm install --prefix
<scratch>/deno deno`, `DENO=<scratch>/deno/node_modules/.bin/deno node tools/supabase-rehearse.js --variant single|folder`.
Page drives: deps per tools/page.js's header into `<scratch>/pagedeps`, `NODE_PATH=/opt/node22/lib/node_modules`
(playwright), `PAGE_DEPS=<scratch>/pagedeps node tools/serverpage.js` (~5 min; page.js ~2.5 min). Babel check: require
`<scratch>/pagedeps/node_modules/@babel/standalone` and transform both `text/babel` blocks. Run the two drives one after the
other, not at once (CPU). SQL on live: `POST https://api.supabase.com/v1/projects/fokcpzplomjsraquaaid/database/query`
`{"query": <file>}` (the proxy injects the token; send `Authorization: Bearer dummy`). **The first screen makes NO request to
the server while a player only looks** (serverpage's door rows). A copy change on *Find an opponent* moves serverpage's
text anchors (`no direct link needed`, `Server table Get matched`, the hands sheet's three lines). A CSS edit early in
index.html can move `test/slicecensus.test.js`'s pinned slice lengths: read the diff, repin the one number. After pushing
main: curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit DEPLOYED.json,
THEN `node tools/livecheck.js`. Workers = Sonnet via create_session with `experiments/WORKER-PROMPT-PREAMBLE.txt` (rewrite
its middle for UI work). Next letter: **L**.

### PREVIOUS (CEO session_013xG9x9UVm71YberhKraFde, 2026-11-24 evening, at v6.80 — the first UI/matchmaking handoff)

**DIRECTION (user, 2026-11-24): the AI logic is on the BACK BURNER** ("it will always have room for improvement"); lead with
**graphical UI / UX polish and matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.
The AI-strength handoff that came before is the top entry of QUEUE-ARCHIVE.md (its census tools still live in `experiments/`).

**State:** live = **v6.80** on `main` (Find a match). Function `table` = `v6.80 · sage-v19`. SQL 001..009 run on the project
(009_seek.sql 2026-11-24, `ok` twice on real Postgres). WIRE_V 49, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Function `table` v112, stamped, `--check` OK; **livecheck ALL PASS** with a real match through the queue on live (2026-11-24).

**This CEO (v6.80, SERVER S6.1):** matchmaking. `op:"seek"` (a queue: nobody waiting -> the function opens a table for the
seeker, who sits in chair one with a heartbeat every 20 s; somebody waiting -> sent to THEIR table) and `op:"looking"` (public
count). Page: *Find a match* leads the server group of *Find an opponent*; the server table screen has it too (ranked by the
switch); a ticking waiting card with *Stop looking*; a buzz + tab title when found. Drills test/serverseek.test.js (8),
`tools/sql-sab-009.js` (15), serverpage +22 rows, livecheck + rehearse play one real match through the queue.

**NEXT — UI/UX and matchmaking (pick in order; each is a release of its own):**
1. **Rematch / play again.** The end screen of a server game offers *Find another match* (same kind) and, when both agree,
   *Rematch* at the same table (a new deal, same two players). Today a player walks back through three screens.
2. **Waiting is lonely.** After ~60 s with nobody, the seek card offers *Play the AI while you wait* (a trainer game that a
   match interrupts with a banner) — or at least shows how long others typically wait. Measure what the phone can afford.
3. **Ranked pairing by rating** (oldest-first today): a window that widens with time waited (e.g. ±100, +50 per 20 s),
   decided in `seek_step` under the same lock; drill it like 009's self-check (sabotage file `tools/sql-sab-009.js`).
4. **Find an opponent is long.** Four honest-line paragraphs sit under the buttons; fold them into one "How each table keeps
   hands hidden" sheet. `tools/page.js` and `tools/serverpage.js` read those words: move the assertions with them.
5. **A real-iPhone pass** of the whole online path (DESKTOP-TASKS.md): find a match on two phones, a game, the end screen.
6. **POLISH.md condition 1 (the tap is never lost)** sweep with `tools/page.js` + `tools/page-audit.js` at 393x852 and 320.
7. **Open finding:** `tools/serverpage.js` card-database probe reads 0 missing tokens (its seeded Viserai game no longer
   reaches a token the sabotage removes). It fails identically on clean v6.79 (checked), so it predates S6.1. Give it a seed that mints a token, or check the token directly.

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra
resolves at once; Prism's block named "Usurp the Shadow Throne"; hero select 6 across; sound ON; NEW: Find a match is open to
every phone that can reach the server (no name needed for friendly; ranked needs a name), oldest seek first, no rating window.

**How to run the shop / cheap habits (server work):** PGlite: `npm install --prefix <scratch>/pg @electric-sql/pglite`, then
`PGLITE_DIR=<scratch>/pg node tools/sql-pglite.js` and `tools/sql-sab-00N.js`. Deno rehearsal: `npm install --prefix
<scratch>/deno deno`, `DENO=<scratch>/deno/node_modules/.bin/deno node tools/supabase-rehearse.js --variant single|folder`.
Page drives: deps per tools/page.js's header into `<scratch>/pagedeps`, `NODE_PATH=/opt/node22/lib/node_modules`
(playwright), `PAGE_DEPS=<scratch>/pagedeps node tools/serverpage.js` (~5 min). SQL on live: `POST
https://api.supabase.com/v1/projects/fokcpzplomjsraquaaid/database/query` `{"query": <file>}` (the proxy injects the token;
send `Authorization: Bearer dummy`); run new SQL BEFORE deploying the function that calls it. **The first screen makes NO
request to the server while a player only looks** (serverpage's door rows): server reads belong on the server table screen.
A copy change on *Find an opponent* moves serverpage's text anchors (`no direct link needed`, `Server table Get matched`).
After pushing main: curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit
DEPLOYED.json, THEN `node tools/livecheck.js`. Workers = Sonnet via create_session with
`experiments/WORKER-PROMPT-PREAMBLE.txt` (it is AI-measurement flavoured: rewrite its middle for UI work). Next letter: **L**.

### PREVIOUS (CEO session_013xG9xCCHmaDbKTPm38cqzb, 2026-11-24 afternoon, at v6.79 — the last AI-strength handoff)

**State:** live = **v6.79** on `main`, unchanged this session (nothing measured positive, so nothing shipped). Function `table` v110 =
`v6.79 · sage-v19`. WIRE_V 49, DATA_VER sage-v19, 17 heroes, approx ledger 0 open, pool 455/455. **WORKERS: NONE** (J and K reported, archived).

**This CEO (all DEAD, 0 refusals / violations in every run; files under `experiments/` on this branch):**
- **Arsenal search** (CEO, `arsenal-search-v679/`): Sharp picks the face-down card by playing each out through the foe's turn and its
  own next turn. -26 of 3264 (margin 3: -6, noise). The rule's "best attack face down" holds.
- **Pitch-choice search** (worker J, `j-pitchsearch/`): 64% of own-turn payments have a real alternative card, but the score cannot tell
  them apart (flat mu, own horizon ends after the draw-up): +8 of 6528 over 24 seeds, Gravy -21.
- **Hand worth by printed numbers** (worker K, `handworth/`): def-weighted hand in laEval -19; arsenal card by power -114 (Sharp hoards);
  the same def term in the block search -40.
- **Gravy is the canary, not a bug:** it lost in every arm because it leans on Sharp most: rule policy 23 wins of 384 vs Sharp 89.
- Chaos **d14 and d15 CLEAN** (289 games each, ~33.6k random legal moves). Next salt **d16**.
- v6.79's base reproduces exactly on main (dash 108, lyath 59, arakni 106): the `tgt` files in `search-shape-v678b/` ARE the v6.79
  base for seeds 0-11 (`*.tgt.txt`) and 12-23 (`*.tgt.s2.txt`). Reuse them; do not remeasure.

**LESSONS (keep):** (1) a hand card spent on their turn is missing from yours. (2) Blocked damage still costs the foe cards. (3) A lever
that "fires but changes nothing" → look for a reader blind to it. (4) A rule on one board only is a bug. (5) Making a step cheaper is
decision-identical by construction (sha256 the action logs). (6) A search drill that holds "A0 stands" can be passing on a budget
bail-out — assert `LA.stats.over` 0. (7) `xargs -L1` splits on spaces: each ENV=val its own word; one result file per run.
(8) NEW: **Sharp's search is saturated in shape AND score.** Budget, horizon, mu, dets, targets (shipped), arsenal, pitch, hand
worth and gear have all been measured. Everything that looks past this turn's end or prices specific held cards LOSES. A new choice
the score cannot tell apart ties to A0 and measures flat. Do not open another search-shape probe without a new instrument.

**How to run the shop:** unchanged (QUEUE-ARCHIVE.md). Workers = Sonnet via create_session, self-contained prompt; this session's
prompt preamble (`experiments/WORKER-PROMPT-PREAMBLE.txt`) worked first time for both (rules + measurement + base files + report-and-stop), at ~$0.80 each. Next letter: **L**.

**NEXT:**
00. **Strength now lives in the ROLLOUT POLICY, not the search.** Sharp plays the rule policy (`actBase`) inside every rollout, so
   a better rule is a better Steady AND a better Sharp. Census the weakest seats (viseraibw 43, boltyn 47, lyath 59, gravy 41 of 192)
   with `never.js` / `calls.js` for a decision the rule gets wrong, then fix it as a rule (SPX gate, A/B the hero's seat with SPXLA=all).
1. Gated ops still read only as PRINTED by the policy (census `experiments/census/gated.js`): low volume, take only with a census.
2. Chaos: d8-d15 CLEAN; next **d16**; trainer `node tools/trainchaos.js '' 3 3` after any Battle change.
3. Compass of Sunken Depths (Gravy), Energy Potion (Dorinthea, Fai) — skip unless a game reaches them.
4. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md + docs/OUTBREAK-PROBE.md. Also open: a real-iPhone
   timing (DESKTOP-TASKS.md).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** censuses in `experiments/census/` (copy out with `git archive origin/findings/queue experiments | tar x`; they require
main's tools by absolute path): `never.js <hero> <seeds>` (legal vs used), `instead.js <hero> <seeds> "<card>"` (what was played
instead), `endaura.js <hero> <seeds>` (what was still castable at the turn's last action), **`calls.js <hero> <seeds> "<card>"` (new:
every call that touched the card — played/pitched/blocked/arsenalled, own or opp turn, with the reason key)**. Each runs in ~10 s at 1 seed.
**An experiment can surface an engine bug — read INVARIANT VIOLATIONS and REFUSALS in every A/B, not only the win count.** A/B:
`SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND `'' hero 12` — four in parallel ~5 min on 4 cores; a variant probe is an env
var read inline (delete it after; keep the diff as `experiments/*.patch`). **A subGate is ON when its env var is empty.** A result
inside ~10 wins of 192 at 12 seeds is noise: go to 24 seeds (new seeds 12-23 are the honest second sample). A new reason key moves
test/explain.test.js's unreached pin; a newly reached prompt field moves test/speccensus.test.js; a new judge-only parser reader moves
test/keycensus.test.js. `npm test` rewrites CR-INDEX.md line numbers: `npm run crindex` before committing. After pushing main, curl
until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit DEPLOYED.json, THEN livecheck.

### PREVIOUS (CEO session_013xG9x8HgMKuk2aa2wUQPCV, 2026-11-24 night, at v6.79)

**State:** live = **v6.79** on `main`, livecheck ALL PASS. Function `table` v110 = `v6.79 · sage-v19`, stamped, `--check` OK.
WIRE_V 49, DATA_VER sage-v19, 17 heroes, approx ledger 0 open, pool 455/455. **WORKERS IN FLIGHT (CEO session_013xG9xCCHmaDbKTPm38cqzb, 2026-11-24 14:28Z, Sonnet):** J `session_013xG9x8wauLXTKFuj1vwrUY` (ship/j-pitchsearch: Sharp searches WHICH card to pitch, item 00a) · K `session_013xG9xBb6BYLKcSfaSMLzkX` (ship/k-handworth: hand composition by printed def in laEval, item 00b). CEO: chaos d14.

**This CEO:** v6.79 = Sharp also proposes every attack at the hero AND at each ally (`SPXLATGT`, `laCands`; CR 1.4.5). 24 seeds,
own seat: +19 (s1) and +9 (s2) = +28 of 6528, no hero down > 3. Small but principled and both samples positive. Drill latarget.
**Measured and DEAD at the 600 budget** (`experiments/search-shape-v678b/`, NOTES.md + tables): horizon "opp" -53 on 9 heroes;
mu 1.0 -9; mu 2.25 +29 then -25; a gear term in `laEval` (standing equipment defence) +13 then -17. With v6.78's 900/450 results,
**Sharp's knobs (budget, horizon, mu, dets) are exhausted** — the remaining strength is in WHAT it considers and how it scores.
**New probe:** `laX` (patch `laX-perhero-probe.patch`): `SPXLA_XH=<hero> SPXLA_XSET="k=v,..."` overrides any `LA` field inside one
hero's searches — a per-hero A/B of any search setting with no code edit. Run probes from a scratch `git worktree`, never the main
tree (editing engine/ mid-sweep changes later runs). **v6.78's base78 reproduces exactly from a worktree** (890 = 890): it is a
valid base for seeds 0-11; a seeds 12-23 base (`*.base78.s2.txt`) is now in the same folder — reuse both, skip re-measuring base.

**LESSONS (keep):** (1) a hand card spent on their turn is missing from yours. (2) Blocked damage still costs the foe cards. (3) A lever
that "fires but changes nothing" → look for a reader blind to it. (4) A rule on one board only is a bug. (5) Making a step cheaper is
decision-identical by construction (sha256 the action logs). (6) A search drill that holds "A0 stands" can be passing on a budget
bail-out — assert `LA.stats.over` 0. (7) NEW: `xargs -L1` splits a job line on spaces — pass each ENV=val as its own word ("$@").
xargs STOPS the whole sweep if any child is killed by a signal; a background Bash task dies at its timeout (default 30 min: pass
7200000) and the container can restart mid-sweep — write one result file per run and resume only the empty ones.

**How to run the shop:** unchanged (QUEUE-ARCHIVE.md, previous handoff): one worker per item or the CEO alone on 4 cores; one sweep of
17 runs x 12 seeds ≈ 15 min at 4 parallel. Ship gates and the deploy order are in CLAUDE.md. Next worker letter: J.

**NEXT:**
00. **Strength via search SCORING and BREADTH** (knobs are done). Ideas, each a per-hero `laX`/gate probe, 12 seeds then 12-23:
   (a) breadth: `laCands` still proposes one pitch plan and one arsenal choice (end of turn is a single `endTurn`) — census how often the
   arsenal pick differs between the rule and a searched alternative; (b) scoring: `laEval` prices a held card flat (mu) whatever it is —
   a card's worth by what it does (def for a blocker, power for an attack) through a judge reader, not card text; (c) the defend search
   pre-sort charges a gear block 0.5 but `laEval` charges it 0 (the gear term above was flat, so this is likely fine — note only).
1. Gated ops still read only as PRINTED by the policy (census `experiments/census/gated.js`): low volume, take only with a census.
2. Chaos: d8-d13 CLEAN (289 games each); next **d14**; trainer `node tools/trainchaos.js '' 3 3` after any Battle change.
3. Weakest seats (viseraibw, lyath, iyslander, boltyn) look like deck ceilings for this policy; gains there need search/scoring.
4. Compass of Sunken Depths (Gravy), Energy Potion (Dorinthea, Fai) — skip unless a game reaches them.
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md + docs/OUTBREAK-PROBE.md. Also open: a real-iPhone
   timing (DESKTOP-TASKS.md); v6.79 adds candidates only when the foe has an ally, inside the same step cap.

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** censuses in `experiments/census/` (copy out with `git archive origin/findings/queue experiments | tar x`; they require
main's tools by absolute path): `never.js <hero> <seeds>` (legal vs used), `instead.js <hero> <seeds> "<card>"` (what was played
instead), `endaura.js <hero> <seeds>` (what was still castable at the turn's last action), **`calls.js <hero> <seeds> "<card>"` (new:
every call that touched the card — played/pitched/blocked/arsenalled, own or opp turn, with the reason key)**. Each runs in ~10 s at 1 seed.
**An experiment can surface an engine bug — read INVARIANT VIOLATIONS and REFUSALS in every A/B, not only the win count.** A/B:
`SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND `'' hero 12` — four in parallel ~5 min on 4 cores; a variant probe is an env
var read inline (delete it after; keep the diff as `experiments/*.patch`). **A subGate is ON when its env var is empty.** A result
inside ~10 wins of 192 at 12 seeds is noise: go to 24 seeds (new seeds 12-23 are the honest second sample). A new reason key moves
test/explain.test.js's unreached pin; a newly reached prompt field moves test/speccensus.test.js; a new judge-only parser reader moves
test/keycensus.test.js. `npm test` rewrites CR-INDEX.md line numbers: `npm run crindex` before committing. After pushing main, curl
until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit DEPLOYED.json, THEN livecheck.

### PREVIOUS (CEO session_013xG9xB8VHgWznFkVzaV77n, 2026-11-23 evening, at v6.78)


**State:** live = **v6.78** on `main`, livecheck ALL PASS. Function `table` v108 = `v6.78 · sage-v19`, stamped, `--check` OK.
WIRE_V 49, DATA_VER sage-v19, 17 heroes, approx ledger 0 open, pool 455/455. **WORKERS: NONE** (this CEO ran everything itself on
the 4 cores — cheaper than workers for A/B sweeps; one sweep of 51 runs x 12 seeds = ~45 min).

**This CEO:** v6.78 = Sharp's OWN-TURN search budget 300 -> 600 steps (`LA.budgetOwn`, env `SPXLA_BO`; the defend search keeps
`LA.budget` 300). A/B each hero's own seat, 24 seeds (two samples): 3215 -> 3300 of 6528, no hero down > 1; 2 determinizations
won the same (3303) at 2x steps and cost Arakni 18 — not taken. Page at 4x: max p95 110 (own 123 fai), worst 194. Evidence:
`experiments/sharp-budget-v678/` (tables, run.sh, time2.js = H's time.js + XB/XK/TAG env). A drill (aiqa "does not bin a known
arrow") had been passing on a BUDGET BAIL-OUT; moved az6 -> az10 and now asserts `over` 0 / `unverified` >= 1. `tools/tourney.js`
takes `TOURNEY_S0=12` (seeds 12-23 without re-running 0-11). **RULING (user, 2026-11-23): only cards a precon list prints** —
recorded in CLAUDE.md, ROADMAP-NEWDECKS.md, docs/OUTBREAK-PROBE.md.
**Budget is SATURATED at 600 (measured after the ship, v6.78 baseline, 12 seeds, own seat):** own-turn 900 = 1592 vs 1590,
defend budget 450 = 1598 vs 1590 of 3264 — both noise, 0 refusals/violations (`table2.txt`). Do not spend more steps; spend
them DIFFERENTLY (below). Per-hero probe: `experiments/sharp-budget-v678/perhero-budget-probe.patch` (SPXLA_XH + XB/XBO/XK).

**LESSONS (keep):** (1) a hand card spent on their turn is missing from yours — off-turn pitch is CLOSED; a resource that is not a
card (the Cloak) is its positive form. (2) Blocked damage still costs the foe cards — never rank on landed damage alone. (3) A lever
that "fires but changes nothing" → look for a reader blind to it. (4) A rule on one board only is a bug. (5) Sharp's budget is
engine STEPS, so making a step cheaper is decision-identical by construction — prove it with sha256 of full action logs; the profile
is now flat (no single function >5%). (6) NEW: a search drill that holds "A0 stands" can be passing on a budget
bail-out — assert `LA.stats.over` is 0 before trusting it.

**How to run the shop (works well):** one Sonnet worker per item via create_session with a SELF-CONTAINED prompt (git log of this
file 2026-11-23 has the shape: rules preamble + one task + "report with send_message to the CEO session, then stop"). Workers push
only ship/<letter>-*, never main, never bump APP_VER. Archive each on its report. A limit stop sends NO report: set a send_later
check-in (~90 min), then get_session + list_events. The CEO cherry-picks onto main (CR-INDEX.md conflict: take main's, `npm run
crindex`), re-gates (npm test fail 0 / skipped 5, scenes, fairness, `npm run play '' '' 3`, chaos; babel + trainchaos if index.html's
babel blocks moved), bumps APP_VER + CHANGELOG, pushes main, curls until Pages serves the new APP_VER, `tools/supabase-deploy.js`
(--dry-run first), commits DEPLOYED.json, `node tools/livecheck.js`. Next worker letter: J.

**NEXT:**
00. **Strength via search, continued.** v6.78 took own-turn 600; more steps (900) and a bigger
   defend budget (450) are flat. Remaining levers are SHAPE, not size: (a) `laCands` breadth — what lines the search even
   considers (census which A0-overrules exist vs which candidates were never listed, gravy/boltyn/viseraibw first); (b) horizon
   "opp" was flat at 300 — retest at 600 now that the cap no longer bites; (c) `mu`/`bMu` (held-card worth) sweep at the new
   budget; (d) 2 dets only for heroes that gained (azalea +14 extra, lyath, viseraibw) is cherry-picking — skip unless a principle
   (e.g. dets for decks with random reveals) explains it. Each: per-hero probe, 12 seeds, then 12-23 with TOURNEY_S0. Also open: a real-iPhone
   measurement (DESKTOP-TASKS.md). Weak-seat ideas: Sharp's `laCands` breadth (what candidates it even considers) for gravy/boltyn.
1. Gated ops still read only as PRINTED by the policy (census `experiments/census/gated.js`): token/draw/gainKw/buffNext/arcane —
   each 1-8 cards; low volume, take only with a census showing the gate holds often.
2. Chaos: d8-d11 CLEAN (289 games each; d11 also EPS=0.6, v6.77); next **d12**; trainer `node tools/trainchaos.js '' 3 3` after any Battle change (v6.69 run: clean).
3. Weakest seats (viseraibw, lyath, iyslander, boltyn) have all been censused today and look like deck ceilings for this policy;
   a further gain there likely needs Sharp/search, not a rule.
4. Compass of Sunken Depths (Gravy) — skip unless Sharp's mask learns it. Energy Potion (Dorinthea, Fai) would need cloakFirst to
   scan `sd.board`; no game reaches it.
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md + docs/OUTBREAK-PROBE.md (reader build order). Wire: next cut if needed is HZOOM (~500 B/seat).


### PREVIOUS (CEO session_013xG9x9iZ6h3pqkkhaHmRjq, 2026-11-22, at v6.67; tools-only since)

**State:** live = **v6.67** on `main`, livecheck ALL PASS. Function `table` version 86 = `v6.67 · sage-v19`, stamped, `--check` OK.
**WIRE_V 49** (`boardcost`). DATA_VER sage-v19. 17 heroes. Branch `claude/elegant-einstein-st9zq6` = main + `tools/trainchaos.js` + its CLAUDE.md line (tools only, NOT on main yet: merge it with the next release).
page.js 89/89 at 393x852 as of v6.66. **Approximation ledger: 0 open** (21 stated, 42 closed). Pool 455/455 full.

**Shipped today:**
- **v6.66 rules:** Runebleed Robe's "destroy this and a Runechant you control" asks WHICH when a token and a Runechant of
  Lust/Sloth are both there (CR 1.8.8). `parser.boardCostOffer`, judge `boardcost` pending (3 activation routes), trainer
  `boardpick` (both doors), `_destroyUid` in HELD_DECL, AI `judge.boardCostAnswer`. Closed the ledger's last open record.
  Drill test/boardcost.test.js. Unreachable with today's built decks (Robe = Viserai, Lust/Sloth = Viserai BW).
- **New tool `tools/chaos.js`** (in CLAUDE.md's validation list): random LEGAL moves mixed into self-play at rate EPS; reports
  legal/reduce disagreement, throws, invariants, NO-ZONE, wire round-trip + replay divergence (the two phones), view throws,
  rule-policy and Sharp refusals. ~1M random legal moves over the day across all 289 pairings: **0 engine findings.**
- **v6.67 AI:** the one finding — a payment over-pitched by someone else got `payConfirm` (refused); now `payBack` takes a card
  back. Ladder byte-identical to v6.66. Drill test/payback.test.js.

**NEXT, in order:**
0. **Chaos, further** (cheap, high yield for "a person could, the policy never did"):
   (a) DONE (session_013xG9x9iZ6h3pqkkhaHmRjq): **`tools/trainchaos.js`** taps random enabled buttons on the REAL page (page.js
   offline, 393x852) through whole trainer games, every hero; reads pageerror/console.error and `window.__dawnJudge`. 56 games, all to
   game over, **0 findings** (an earlier 18 found only the tool artifact below). Lesson in its header: two `.click()`s in ONE page task both read the pre-render closure and a peeked
   card commits twice (CARD-DUP-IN-ZONE) — not reachable by a thumb (React flushes between real events), so taps are separate tasks.
   Next: more seeds (`node tools/trainchaos.js '' 3 3`, ~45 min); run it after any `Battle` change (CLAUDE.md lists it).
   (b) chaos on the STAGED decks before they open (`tools/staged-play.js` builds them) — waits for Outbreak.
   (c) table chaos: d1–d5 done, 2,023 games, 761,284 random legal moves, 0 findings (d4 EPS 0.4, d5 EPS 0.6 this session). Next salt: d6.
1. Weakest ladder seats (rule policy, 48 games each, v6.65 ladder): Viserai BW 22, Lyath 28, Iyslander 33, Gravy/Blaze 34 of 96.
   Lyath looks like a deck/halving ceiling; BW is strong under Sharp (the page's AI). Prefer correcting advice over chasing wins:
   run `never.js <hero> 1` for each and look for a printed play the call never offers. Done for BW/Gravy/Blaze/Lyath
   (2026-11-22): left untried — BW's Runechant of Sloth/Lust off-turn (43/0, 35/0; likely loses the usurp synergy),
   Gravy's Timesnap Potion (62/2) and Jittery Bones (67/8).
2. Spellfire Cloak as a payment source on the opponent's turn (instead of pitching a card) — only if a census shows the off-turn
   pitch is often a card she needed. A/B per the habits.
3. Compass of Sunken Depths (Gravy) — info the AI cannot use; skip unless Sharp's mask learns it (view.js).
4. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** censuses in `experiments/census/` (copy out with `git archive origin/findings/queue experiments | tar x`; they require
main's tools by absolute path): `never.js <hero> <seeds>` (legal vs used), `instead.js <hero> <seeds> "<card>"` (what was played
instead), `endaura.js <hero> <seeds>` (what was still castable at the turn's last action, new). **An experiment can surface an engine
bug — read INVARIANT VIOLATIONS and REFUSALS in every A/B, not only the win count** (v6.64's two fixes came from one). A/B:
`SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND `'' hero 12` — four in parallel ~5 min on 4 cores. **A subGate is ON when its
env var is empty** — an experiment you do not ship must be deleted, not left gated. A new reason key moves test/explain.test.js's
unreached pin; a newly reached prompt field moves test/speccensus.test.js; a new judge-only parser reader moves test/keycensus.test.js.
After pushing main, curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js`, THEN livecheck.

### PREVIOUS (CEO session_013xG9x8zcxAkbX2jCAXysk4, 2026-11-22, at v6.65)

**State:** live = **v6.65** on `main`, livecheck ALL PASS. Function `table` version 82 = `v6.65 · sage-v19`, stamped, `--check` OK.
**WIRE_V 48** (a held layer's `price`). DATA_VER sage-v19. 17 heroes. Session branch `claude/quirky-brahmagupta-2pr645` == main.
page.js 89/89 at 393x852 as of v6.63 (deps: `npm install --prefix <scratch>/pagedeps ...` per its header; v6.65 touched no UI).

**Shipped v6.65:**
- **Rules: a held play pays the price it was PLAYED at** (CR 5.1.6/5.1.7/5.1.10, quoted in judge.holdPlay and LESSONS "CR READINGS").
  v6.64's Frostbite was one input of a class: `execute` re-read the whole price at resolution. Rune Flash waiting with one Runechant,
  a second made at instant speed -> refunded 1 (silent); one destroyed (Runebleed Robe) -> charged 1 more. `holdPlay` records `price`,
  `execute` charges it (`_heldPrice`). Audit: `costOff` is only Seismic Surge (start of action phase), `nextTurn` taxes are born
  not-ready, so neither can be born in the window. A probe over the full ladder found 0 held plays whose price moved (the rule
  policy never did it; a person or Sharp could). Drill test/heldprice.test.js.
- **SPXOPPAMP:** Crucible of Aetherweave amps Iyslander's off-turn arsenal cast. 266 -> 279 of 768 (both chairs up), reason `oppArsAmp`.
- **Measured and dropped:** Spellfire Cloak paying for those casts — its {r} never unlocked one (0/111 windows; on == off over 384
  games). Its real value is SAVING a pitched card on an off-turn cast (a card for Arcane Barrier 1) — a payment-policy question.

**Measured after v6.65 shipped (Blaze, 12 seeds each chair, wins of 384; both deleted — do not retry as-is):**
- SPXOPPHAND — a free hand card granted instant speed off-turn (Cindering Foresight) cast in the opponent's last window:
  125 -> 85. Its amp and energy are worth more on Blaze's own turn.
- SPXOPPENERGY — Blaze's hero pick (and the spell it banished) in the opponent's last window: 125 -> 97. The energy and the
  pitch come out of his own turn. Emeritus Scolding's off-turn 6 alone might differ, but the AI cannot read that clause.

**Earlier (v6.64):** Frostbite-in-the-window fix (`frostAt`), SPXOPPARS (Iyslander casts her arsenal on the opponent's turn),
Gravy's discard-cost pitch. Dropped then (do not retry as-is): Lyath's Suspense auras in the opponent's last window (127 -> 112).

### PREVIOUS (CEO session_013xG9xCE5fBQAM6Mkv8rwdc, 2026-11-21, at v6.59)

**State:** live = **v6.59** on `main`, livecheck ALL PASS. Function `table` version 70 = `v6.59 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. Session branch `claude/nice-fermi-nw1gm0` == main.

**Shipped v6.59** (CHANGELOG has every number):
- **SPXRIDER** (`judge.riderPick` / `judge.riderLead`): Embrace Ursur's "banish a card from hand" sheet was declined 15/15, and
  a Gloomblade was swung BEFORE Embrace Ursur. Now a card that still plays from banish and fires a rider is banished, and
  Embrace Ursur leads while a payable Gloomblade waits. **Viserai BW, own seat, 12 seeds each chair: rule policy 76 -> 114 of
  384; Sharp (`SPXLA=all`) 92 -> 104.** Ladder clean. Drill test/embraceursur.test.js.
- First game points at the Coach's call once per phone (`coachSeen`, `.advnew`); page.js 83/83.
- Ruled out: Jittery Bones (Gravy) — never held while a turn ended; the point always went to a bigger or go-again play.

**NEXT, in order:**
1. **Sharp under-uses SPXRIDER** (+12 vs the rule policy's +38). Census Sharp's root picks (`SPXLA=all`, `SP.explain` keys) on
   Viserai BW turns where `J.riderLead` is true: does `laHit` pick a Gloomblade first? Its playout scores damage only to the end of
   the turn, so the Runechant (dealt later) may be under-counted, or the mask may hide the banish follow-up.
2. Viserai BW's other census rows (`experiments/census/never.js viseraibw 1`): Murmuring Gloomblade from banish 50/10,
   Bloodfrenzy from banish 44/15. Check the same way (what was played instead, never just legal-vs-used).
3. **Newcomer path:** the hero sheet could say each hero's play style in one line (data in HEROES, sourced from the precon's
   own product text, not invented prose). Drive at 393x852.
4. Compass of Sunken Depths (Gravy) — info the AI cannot use; skip unless Sharp's mask learns it (view.js).
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).


### PREVIOUS (CEO session_013xG9xAEHGDJRHeNPdYa83U, 2026-11-21, at v6.58)
**State:** live = **v6.58** on `main`, livecheck ALL PASS. Function `table` version 68 = `v6.58 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. Session branch `claude/keen-hopper-gumd4k` == main.

**Vision this thread: the stranger.** The AI plays like someone who means it, and a person who has never held a FaB card can pick
the game up. **Shipped — v6.57 and v6.58** (CHANGELOG has every number):
- **How to play** sheet under the roster (six paragraphs, coach voice; `tools/page.js` walks it). **Link preview**: description +
  Open Graph + `icons/share.png` (original art, `tools/icon.js` writes it with PAGE_DEPS' fonts).
- **SPXRXPUMP** (`judge.pumpsNow`): the attacking reaction window casts only an attack reaction, a pump/hit rider, or a permanent.
  All 11 affected heroes within the band (sum 1872 -> 1885 of 4224); ships for the advice it corrects.
- **SPXTOKENPIECE** (`judge.tokenPiece`, `TOKEN_DEF` 1): Runehold Release / Flat Trackers before the attack.
  Viserai BW 136 -> 141 of 768, **Boltyn 224 -> 253 of 768**.
- v6.58: How to play wears a gold frame on a phone that has never opened it (`howSeen`), quiet text after.

**Measured and RULED OUT this thread (don't chase again):**
- Holding auras/items out of the attacking window: **Lyath 133 -> 95 of 384** (Suspense auras belong in the arena). Permanents stay in.
- Stand Strong (Lyath) via tokenPiece: it costs {r}{r}{r}, not admitted; identical either way.
- Timesnap Potion (Gravy, 62 / 2): every legal state competes with an attack for the same point, and it pitches 3. Not a leak.
- Runechant of Lust / Sloth on the opponent's turn: becoming a plain Runechant early discards the printed usurp rider.

**NEXT, in order:**
1. **Jittery Bones** (Gravy) 69 / 8 — an attack ranked below his bigger ones; check whether its mill-for-go-again rider is ever
   the better line before calling it a leak.
2. Viserai BW is still bottom (18-22 on the ladder). Look at what she pitches vs plays (`experiments/census/rx.js`-style census of her calls).
3. **Newcomer path, next steps:** the hero sheet could say each hero's play style in one line (data in HEROES, sourced, not prose
   in code); the first trainer turn could point at the Coach's call once. Drive both at 393x852.
4. Compass of Sunken Depths (Gravy) — info the AI cannot use; skip unless Sharp's mask learns it (view.js).
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** the census `experiments/census/never.js <hero> <seeds>` (copy it out with `git archive origin/findings/queue
experiments | tar x`; it requires main's tools by absolute path). A/B: `SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND
`'' hero 12` — four in parallel ~5 min. **A subGate is ON when its env var is empty** — an experiment you do not ship must be
deleted, not left gated. A self-play fixture (a seed a drill replays) moves whenever a hero's policy moves: re-anchor it (search
seeds for the same key), never weaken it. After pushing main, curl until the page serves the new APP_VER, THEN livecheck — it fails
on the build handshake until `tools/supabase-deploy.js` has run.

### PREVIOUS (CEO session_013xG9x8RqUofeXdc97YwD9o, 2026-11-21, at v6.55)


**State:** live = **v6.55** on `main`, livecheck ALL PASS. Function `table` version 62 = `v6.55 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/nifty-cray-ahkvfc` == main.

**Shipped this thread:** **v6.55 Gravy takes the Tipple** (`judge.cyclePick`, SPXCYCLE): Golden Tipple's "discard a yellow, draw +
Gold" was declined 49/272. Own seat **103 -> 135 of 384**; ladder Gravy 24 -> 30.

**Measured and RULED OUT (don't chase again):**
- **Arakni's retrieves** (dagger back for {r}): taken whenever reachable, own seat 174 -> **143** (the {r} is a pitched card). Taken
  only from floating resources: 172 vs 174, level. The structural decline is right.
- **Suspense auras at the close of the opponent's turn** (Lyath; a reader on `printedKw(c,"suspense")`, played after the turn player
  passed on an empty stack): own seat 128 -> 120, noise-to-negative. Same lesson as QUEUE v4 H8 (`reaction`'s comment): cards pitched
  on their turn are next turn's hand.
- **Gate to i'Arathael never activated** (Viserai BW, 0/38): on 12 of 14 legal turns every banished blood-debt card was already
  playable; the Gate is redundant there.
- **Corrupted Crown / Embrace Ursur** (a whole card for +1) and Condemn to Slaughter: trade-offs, not leaks.
- **Opponents attack Suraya** 122 of 207 swings while she is out — but `targetFor` only names an ally it KILLS (unblockable, CR
  7.3.2a), and she is Ward 4 plus an attacker every turn. Not a leak.

**The probes** (`experiments/census/` on this branch): `never.js <hero> <seeds>` — per card/ability, the turns it was LEGAL vs USED,
split own/opp turn (~1 min a seed). `gate.js`, `suraya.js` as above. `experiments/energy/decline.js` (the optional-pick census) now
lists only the ruled-out rows. **Finding from never.js:** the AI plays NO instant on the opponent's turn outside a reaction window
(Glisten 0/116, Lyath's suspense 0/~300, Arcane Polarity 0/42). The suspense test says that's mostly right; Glisten's counters
survive to the end of HIS next end phase, so a Glisten at their turn's close is +4 weapon power for a whole turn — untested.

**NEXT, in order:**
1. **Boltyn (23, 2nd from bottom):** Garland of Spring legal 266 own turns, used 7 (resource gear hold — probably deliberate, check
   `landsNothing`); Glisten at the close of the opponent's turn (above) — A/B it as its own gate.
2. **Gravy still low (30):** Mage Master Boots legal 432 / used 1, Timesnap Potion 62 / 1, Limpit 127 / 5, Carrion Crown 66 / 2.
   `never.js gravy 2` then read why each is held (idle? landsNothing?).
3. Viserai BW (18, bottom): Blossom of Spring 204 / 12, Runehold Release 157 / 23 (gear "destroy this: gain {r}" / Runechant) — the
   rest of his never-does list was clean.
4. Blaze opp-turn energy (219 windows, 0 uses) — same shape as the suspense test, expect negative; low priority.
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** `npm run quick` inner loop. Full `npm test` ~10 min: once at the end. A gated A/B: `SPXFOO=none node tools/tourney.js
hero '' 12` vs on, AND `'' hero 12` — four in parallel ~5 min. The decline census is ~20 s, not 2 min. Don't edit engine files while a
background suite runs. After pushing main, curl the page until it serves the new APP_VER, THEN `livecheck.js`.

---

### Previous handoff (v6.52), kept for its census notes

**The census that found both AI wins** (`npm run play '' '' 6`, 1632 games, ~3 min, before v6.50): wins of 32 a seed — Briar 28.3, Kayo 25.3,
Dorinthea 24.5 ... Blaze 10.5, Lyath 9.2, Boltyn 8.2, Viserai BW 7.5, Gravy 7.2. **The method that worked twice:** for a bottom hero, count
what the AI NEVER does that `legal` offers (probe: tally actions by kind and zone over 16 games; then ask `legal` at each decision for the
missing kind). Gravy: zero graveyard plays. Lyath: hero ability legal ~every turn, used only on his own turn where half of it is dead.
Ruled out (don't chase): Lyath's wall (halving is applied at build), end-turn "holds" of resource gear (deliberate), Boltyn's charging
(long measured history in QUEUE-ARCHIVE, v5.68 H24).


### PREVIOUS (CEO session_013xG9xBabg1FM1NrVtAAD1y, 2026-11-21, at v6.49)

**State:** live = **v6.49** on `main`, livecheck ALL PASS. Function `table` version 50 = `v6.49 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/dazzling-wright-tsnh88` == main.

**Done this thread (v6.49):**
- **UX step 7 done (prompt sheets):** a `target` sheet drew NO cards (Confirm dark forever; no producer yet); the soak sheet printed a
  literal "{r}"; its running total is now a `PStat` (big "2/3 still gets through"); selection tags moved off the pitch pip.
  Every prompt kind can be rendered without a game: mount `PromptSheet` with hand-made `p` objects via `ReactDOM.render` inside
  `open()` (it is a page global). The script: `experiments/ui/sheets.js` on this branch.
- **Wire budget:** opening snapshot 15821 -> 15202 B (`rulesBuild` slims `heroRec.pr` to codes + back-face markers + `_first`).
- **H: awaken timing measured NULL:** instant hero ability first fired earlier (15/20 with an action point left, vs 6/17) but Prism won
  82 vs 86 of 192 (12 seeds). Patch: `experiments/awaken-first/`. `npm run play prism '' 12` takes ~1 min: A/B is cheap.

**NEXT, in order:**
1. **UX steps 6, 8, 9** (motion, type tokens, sound) — docs/ux/UX-ROADMAP.md §3. Step 8 is mechanical (inline fontSize -> `--fs-*`).
   Step 9 needs sound files we may legally ship (self-made or CC0, under `assets/`).
2. **AI ideas need a NEW angle** — Prism awaken (null), Viserai BW (four nulls, QUEUE-ARCHIVE "VISERAI BW POLICY"). Try a
   win-rate census per hero first (`npm run play '' '' 6`) and attack the weakest hero's numbers, not a guess.
3. **Phase 4 (Outbreak, 2027-02)**: when the lists publish, ROADMAP-NEWDECKS.md.
4. Wire: next cut if needed is HZOOM (~500 B/seat; `_first` art could be re-derived).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4.

**Cheap habits:** `npm run quick` inner loop (~2 min). The full `npm test` is ~10 min: run it ONCE at the end, in the background, and
read failures with `node --test "test/*.test.js" > tap.txt; grep -n "^not ok" tap.txt` (npm test swallows `--test-reporter`). Source-
order pins exist for the policy (allyseat: hero ability AFTER the attacks) — a gated experiment that moves a branch trips them, so
keep experiments as patches. A `<style>` change moves `slicecensus`'s phasebar pin; a PromptSheet change moves promptctl's width pin.
page.js deps: `npm install --prefix <scratch>/deps ...` (its header), pass `deps:` to `open()`. After pushing main, curl the page until
it serves the new APP_VER, THEN `livecheck.js`.

### PREVIOUS (CEO session_013xG9xAAoQteCjpQ2SqFUcp, 2026-11-21, at v6.48)

**State:** live = **v6.48** on `main`, livecheck ALL PASS. Function `table` version 48 = `v6.48 · sage-v19`, stamped, `--check` OK.
**WIRE_V 45** (a chain entry gained `out`). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/stoic-rubin-3lscdg` == main.

**Done this thread (v6.48):**
- **UX step 5 finished:** every resolved chain link records `out` = hit / blocked / prevented (`effects.linkOutcome`, fed by judge's strike,
  the trainer's strike and the dummy's `takeIt`); the featured slot stamps it (`LinkStamp`), chain tiles dim/ring (test/linkout.test.js).
- **UX step 4 done:** roster tiles show the illustration, a picked-hero banner (`HeroBanner`) under the roster, the legend names every group.
  Kept 6 across (4 across pushes Battle off the first screen). Real art CAN be checked from the sandbox: curl the LSS S3 images into scratch
  and serve them through `page.route` (docs/ux/UX-ROADMAP.md §2 rows I-J say how).
- **The "AI never awakens" note was stale:** 12 seated Prism games, 10 awakenings (last-resort branch `heroAbility`, legal at 315/3014 decisions).

**NEXT, in order:**
1. **UX roadmap steps 6–9** (motion, prompt sheet pass, type tokens, sound) — docs/ux/UX-ROADMAP.md §3. Step 7 (prompt sheets) is the
   most player-visible. Drive with `tools/page.js`'s `open()`; play a card from the rail = tap, then tap the PEEKED tile again
   (re-measure its box: the peek lifts it), and confirm "Pitch & play" once the status line says covered.
2. **H-item: awaken timing for Prism** (an earlier awaken, Suraya's Ward 4 / attack): SPX-gate, 3 seeds, then the ladder. Then Viserai BW's
   starvation (QUEUE-ARCHIVE "VISERAI BW POLICY").
3. **Phase 4 (Outbreak, 2027-02)**: when the lists publish, ROADMAP-NEWDECKS.md.
4. Wire budget: opening snapshot ~15.8 KB of 16384 (table.test.js); next cut `heroRec` (~1.2 KB/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4.

**Cheap habits:** `npm run quick` inner loop (~2 min); a digest of failing drills (`--test-reporter=spec | awk '/failing tests/{p=1} p'`);
a UI change that grows `<style>` moves `slicecensus`'s phasebar pin (read, note, repin). After pushing main, wait for Pages to serve the
new APP_VER BEFORE `livecheck.js` (curl the page until it does), or the handshake rightly refuses the mixed builds.

### PREVIOUS (CEO session_013xG9x9bRibS57y9pv9vJyZ, 2026-11-18, at v6.46) — PRISM IN PROGRESS, UNRELEASED
**NEXT THREAD, START HERE (in this order):**
1. **Take the unreleased work first:** `git fetch origin claude/epic-feynman-cewlp0 && git merge --no-edit FETCH_HEAD`
   into your own session branch. `main` (live v6.46) does NOT have it. Run `npm test` (expect fail 0, skipped 5).
2. **Release plan (user, 2026-11-18, "the most important thing is ... keep making progress without hitting our limits"):**
   do NOT release per reader. Keep building Prism on the branch; ship ONE release (APP_VER, CHANGELOG, DATA_VER, function
   redeploy, livecheck) when she opens. Nothing on the branch changes the live pool, so waiting costs players nothing.
3. **Continue Prism at ROADMAP-NEWDECKS.md Phase 3** (the authority on order and status). Next reader: the hero's trigger
   "whenever a card with Herald in its name is put into your soul during an action phase, you may search your deck for a
   figment, put it into the arena, then shuffle" (a soul-entry event + an existing deck-search pick with `to` arena).
   Then Suraya as an ally ("{r}{r}: Attack", Ward 4), Iris, Spectra/phantasm-loss, -1{p}, Lay Low, Herald of Judgment.
4. **Owed before she opens:** the cup cuts a 17th hero silently (`tools/tournament.js` FIELD, noted there): ask the user
   (32 seats with byes, or a play-in). The AI never awakens a figment (policy work is on the back burner, so a person
   piloting her is the target; she may open as a person-only hero if the user agrees: ASK).
- **RULINGS (user):** 2026-11-17 "throw the player vs ai development on the back burner and move along to prism";
  2026-11-18 "The training dummy out of the tournament is a great thing!" (recorded in tools/tournament.js).
- **On the branch (all validated per commit: npm test 0 fail/5 skipped, audit 430/430, scenes 107/0, fairness clean,
  babel OK):** byCode front face; Prism readers 1 (soul + rider), 2a ("with Herald in its name"), 3 (figments enter the
  arena; Prism's awaken -> Suraya; front filed off the arena + invariant BACK-FACE-OFF-ARENA); the cup ruling.
- **Pins to unpin when she opens:** anchors.test.js (3 staged-only parser lines), crindex 111/101, slicecensus prompts.js.
- **Cheap habits that worked:** probes with staged cards (`test/figment.test.js` `withStaged`); `npm test` piped through
  `grep -E '^# (tests|pass|fail|skipped)|^not ok'`; a sonnet agent for read-only diagnosis. Expensive: Sharp A/B
  (`SPXLA=all`, ~55 s / 45 games) — not needed for Prism readers.

### PREVIOUS (CEO session_013xG9x9bRibS57y9pv9vJyZ, 2026-11-17, at v6.46) — VISERAI BW POLICY: FOUR LEADS, ALL NULL
- **State:** live still v6.46 (0cdb3e2). UNRELEASED on `claude/epic-feynman-cewlp0`: `buildMaps`' `byCode` keeps the FRONT
  face under a shared print code (both copies, cards.js + index.html; 13 codes moved, SBW001 among them; drill in
  traverse.test.js, sabotaged; npm test 4430/0/5). Not user-visible (names resolve first): ride the next release.
- **MEASURE FIRST: `npm run play` (tourney) runs the RULE policy in both seats; Sharp needs `SPXLA=all`** (~55 s per 45 games).
  Baseline viseraibw at 3 seeds: rules 10/45, Sharp-all 13/45. Probe (Sharp-all, 60 games): 146 of 455 own turns pass at an
  action point, but 61 with an empty hand and 79 with one unaffordable card: starvation, not missed plays.
- **TRIED AND REVERTED (measured; do not redo without a new idea)** — probes in `experiments/viseraibw-policy/`:
  (1) Gate to i'Arathael "never activated": correct. Every blood-debt action in his deck prints its own banish line, so the
  Gate unlocks nothing here (an `arenaUseful` "banPlay" kind was built, found idle, removed). Matters only for a future deck.
  (2) Hold heal-only cards (Arcane Polarity) until the 4-life gate: LOSES (viseraibw 10->8, blaze 16->11, briar 42->34, fai =,
  3 seeds): casting the free card thins the hand for the end-phase draw. Burning it is right.
  (3) Go-again non-attacks first in the no-attack branch: viseraibw 19 = 19 at 6 seeds (no effect).
  (4) Sharp counts playable banished cards as held (`fromBan`): Sharp-all 13 -> 9. Worse.
- **NEXT:** policy ideas for him should start from the starvation numbers (what he pitches vs plays per turn, arsenal use),
  not from the pass count. Or accept he is a weak AI seat and move to (2) Prism (soul zone first, ROADMAP-NEWDECKS.md).
- **ASK THE USER (still open):** the cup's dummy fills only while heroes < 16, so it is out now; confirm.

### PREVIOUS (CEO session_013xG9xAMiFN6pmpxfvY4LPe, 2026-11-17, at v6.46) — VISERAI, BETWEEN WORLDS IS OPEN
- **State:** live = v6.46 on `main` (0cdb3e2), livecheck ALL PASS. Function `table` version 44 = build `v6.46 · sage-v18`,
  stamped; `--check` OK. WIRE_V 44, **DATA_VER sage-v18**. No unreleased work. 16 heroes; `npm run play '' '' 3` = 720 games.
- **DONE v6.46:** key `viseraibw`, `short: "Viserai BW"` (new `heroShort(h)`: every label used to cut at the comma, so two tiles
  read "VISERAI"), `blk` names his block. Pool via `node tools/pin-pool.js --add-staged` (new; 27 records, nothing else moved).
  `SA_SETS` + SBW. Fixed by dealing him: Murmuring Gloomblade's "when this attacks OR hits" read only the hit half; the audit's
  token scan ("Arathael") and go-again check (it missed riders; 6 older false flags cleared too). Ledger knows Blood Debt / Usurp /
  Traverse. Cup: the dummy fills only while heroes < 16 (it is out now): **confirm with the user** (it read the 2026-08-16 ruling's reason).
- **AI:** traverse sheet keys `traverseStay` / `traverseBack` (gate SPXTRAV, off; 17 v 15 wins, noise). **He is a weak AI
  opponent (~1 in 9 seated games)**: not the engine (all 25 cards `full`), mostly not sequencing (66% of usurp attacks find a
  Runechant); printed attacks average 2.6{p} and the deck lives on combos. Policy work, measured per CLAUDE.md, is NEXT.
- **STILL OWED:** drive the trainer's traverse sheet on the page (needs 3 Runechants in a turn; shared openPrompt path, undriven);
  the AI never raises Olde Leather Boots (0{d}) for its +2; `byCode` lets the back face shadow the front under SBW001 (heroes
  resolve by NAME first, so nothing breaks; check before Prism adds more double-faced records).
- **NEXT:** (1) Viserai BW AI policy (seated probe: `node tools/staged-play.js` still works but the ladder seats him now:
  `npm run play viseraibw '' 6`). (2) Prism: soul zone first (ROADMAP-NEWDECKS.md).

### PREVIOUS (CEO session_013xG9xAMiFN6pmpxfvY4LPe, 2026-11-17, at v6.45)
- **State:** live = v6.45 on `main` (1a45fcd), livecheck ALL PASS. Function `table` version 42 = build `v6.45 · sage-v17`,
  stamped; `--check` OK. WIRE_V 44. No unreleased work. The v6.44 block below still holds except where this one says.
- **DONE v6.45, the 0{d} ruling** (user, 2026-11-16: "0 defense can be declared as a blocker (blank cannot)"):
  `game.gearDeclareWhy`, one body both boards call; `zero-defence-gear-refused` CLOSED; `test/defcap.test.js` (4 drills, sabotaged
  4 ways). The AI's wall still takes only pieces above 0, so it never raises Olde Leather Boots for their +2 (policy work).
- **NEXT:** the opening release for Viserai, Between Worlds (item 2 of the v6.44 NEXT list), then his AI policy, then Prism.
  Scouted: two heroes would show as "Viserai" (`HEROES[].n` must be the full name); `resolveHero` takes byName first, then
  byCode, then a substring match, so the old deck's `H|Viserai|0|SVI001` must keep resolving to the old record.

### PREVIOUS (CEO session_013xG9xAMiFN6pmpxfvY4LPe, 2026-11-16, at v6.44)
- **State:** live = v6.44 on `main` (e532f80), livecheck ALL PASS. Function `table` version 40 = build `v6.44 · sage-v17`,
  stamped; `--check` OK. WIRE_V 44. No unreleased work. Everything in the blocks below still holds.
- **DONE v6.44, reader 7: the double-faced hero and traverse** (`test/traverse.test.js`, sabotaged 24 ways). `effects.traverse`
  (CR 8.5.60 / 8.5.60a) swaps the ability half of the build, the brood's route; `build.facesOf` finds the other face (hero
  records sharing a print code where exactly one image is `_BACK`; upstream has a promo code shared by two unrelated heroes);
  the build remembers `_face`. Passives `runeBanish` / `runeTraverse` / `firstAtkGaKw` / `endTraverse`; per-turn facts
  `hist.runes` / `actNames` / `atkKws`. `effects.runesMade` is called once per creation EVENT at all four Runechant sites.
  The end-phase "you may traverse" is step (10) of `beginEndPhase`, a two-mode sheet, staying first (the AI stays).
- **RULINGS (user, 2026-11-16):** (1) life carries over on a traverse ("Perfect"; `traverse-life-carries`, stated).
  (2) "0 defense can be declared as a blocker (blank cannot)": `zero-defence-gear-refused` is to be BUILT next (a dealt-card
  change: 27 pool 0{d} pieces; `test/defcap.test.js` pins the old refusal; measure the ladder).
- **THE ROADMAP GATE IS MET:** `node tools/staged-play.js viseraiBetweenWorlds 21` (new; seats a staged hero): 630 games,
  0 refusals / violations / stalls, 225 games ended on the other face. Census: no gap, both faces.
- **BUT THE AI CANNOT PILOT HIM: 72 won, 558 lost.** Measured over 12 games: 12.3 plays from hand and 1.1 from banish per game,
  3.8 life lost to blood debt, 23 of 86 own turns ended with the action point unspent, the opponent left on 11 life. Seen in
  feeds: a go-again non-attack (Runehold Release, Malefic Incantation, Otherworldly Sins) and then a pass. Seven Sin Nebula
  needs a banish play first. This is the H-work before he is an AI opponent; a PERSON piloting him is unaffected.
- **NEXT, in order:** (1) the 0{d} ruling. (2) the opening release: `pin-pool.js` takes staged records AND both faces (the back is
  on no list); `cards.buildMaps` `byCode` lets the back overwrite the front under the shared code (heroes resolve by name
  first: check every `byCode` reader); `DECKS` / `HEROES` entry, art path (the back's art is `_BACK`), DATA_VER, formats.json;
  drive the trainer's traverse sheet on the page (`tools/page.js`). (3) AI policy for Viserai, measured per CLAUDE.md
  (`keepsActionPoint` reads no banished card's own go again yet, only the Usurper's grant). (4) Prism.
- **RELEASE NOTES:** pins that moved: `anchors` (runOps vocabulary 101, `traverse` has no parser emitter), `crindex` (103 / 93),
  `approx` (62 records, 20 stated), `dichotomy` + `wire` (WIRE_V), `dorinthea` needs a `HERO_STATICS` row per new passive.
  Do NOT restore a sabotage with `git checkout <file>` when the file has uncommitted real edits (lost one edit that way).

### PREVIOUS (CEO session_013xG9xBdjSPqxKpK2H4msnK, 2026-11-16, at v6.43)
- **State:** live = v6.43 on `main` (c50ea36 = 762e3a3 + the stamp), livecheck ALL PASS. Function `table` version 38 = build
  `v6.43 · sage-v17`, stamped; `--check` OK. WIRE_V 43. No unreleased work. Everything in the blocks below still holds.
- **DONE v6.42, reader 6: the special Runechants** (`test/runechants.test.js`). They count as Runechants (CR 1.8.8); usurp asks
  WHICH Runechant through a `usurp` pending. CORRECTION: "When this is destroyed, create a Runechant token" did NOT already
  work (v6.41's note was wrong): `onDestroy` was only paid on phantasm pops; it is now paid at every destroy site. Runebleed
  Robe is a second "destroy a Runechant" consumer.
- **DONE v6.43, reader 8: the small conditionals** (`test/conditionals.test.js`). Three per-turn facts: `hist.attacked`,
  `hist.heroDmg`, `hist.banPlay`; a `bancost` pending (optional graveyard banish as an additional cost). Usurp item (b) is
  CLOSED: `effPowerNow` and the Coach count the +2.
- **NEEDS A RULING / OPEN (all recorded in tools/approx.js):**
  - `zero-defence-gear-refused`: CR 7.3.2b says "0 is a value", yet both boards refuse to declare a 0{d} piece, so Olde Leather
    Boots' +2 is unreachable and no pool 0{d} piece can defend. `test/defcap.test.js` pins the refusal. **ASK THE USER.**
  - `dealt-damage-reads-attacks`: Second Strike (a dealt card) fires after a swing blocked to nothing: stronger than printed.
  - `destroy-a-runechant-cost-unasked`: the Robe never asks which Runechant.
  - `test/referee.test.js`'s leak scanner now skips a hex `h` state hash: worth a second look.
  - Usurp (c) "the PLAYER usurped" still has no per-turn fact. Older lists (reader 4 a/b; reader 5 trainer route + AI policy
    for WHEN to open a Gate) still stand.
- **MEASURE:** `node tools/newdecks-census.js`: Viserai rows 35 full / 0 part / 0 none; Prism 21 full / 4 part / 7 none.
- **NEXT: reader 7, the double-faced hero: the LAST thing before Viserai can open.** Scout: nothing in engine/ has two faces
  (grep traverse/face finds only face-down gear and arsenal); staged "Viserai, Between Worlds" and "Viserai, Usurper" are
  separate and unlinked. Traverse = CR 8.5.60 / 8.5.60a, double-faced cards = CR 9.1: quote verbatim when built. Hero -> seat is
  build.js `parseHeroPower` / `heroAbilityLine` (one hero record, one ability shape today). "3 or more Runechants created this
  turn" can read `hist.made`/`madeNames` (must count special Runechants). "created or activated a Gate this turn" needs an
  activation fact. Usurper: "first attack action card with blood debt you play each turn gets go again". The CR does not say
  whether a Young/Demon hero pair shares life or which double-faced category it is: read 9.1 in full first, ask the user if
  unsettled. After 7: the opening release (pin-pool.js takes staged records, DATA_VER bump, formats.json), then Prism.
- **RELEASE NOTES:** pins that moved: v6.42 `approx`, `crindex`, `dichotomy`, `explain`, `sheetdoors`, `slicecensus`,
  `soulcost`, `split`, `wire` tests + audit.json; v6.43 the same plus `condcensus`, `referee`, `runechants` (and WIRE_V 42, 43).
  The permission system refused a SUBAGENT's push to main; the CEO session pushed it after the user approved: ask early.

### PREVIOUS (CEO session_013xG9xApGfLDx12ufVr73HU, 2026-11-16, at v6.41)
- **State:** live = v6.41 on `main` (8ffc0bb), livecheck ALL PASS. Function `table` version 36 = build `v6.41 · sage-v17`,
  stamped; `--check` OK. No unreleased work. Everything in the blocks below still holds. WIRE_V unchanged (41).
- **DONE v6.41, reader 5: the Gate to i'Arathael's grant** (`test/gate.test.js`, sabotaged thirteen ways). `RX_BAN_PLAY` in
  parser.js: a `pickPrompt` over `zone:"banish"`, no `to`, `tgt` (declared at activation, v5.72's route), `banStamp
  {playThisTurn}` -> `_playTurn`, which `playZoneWhy` already reads. "blood debt" joined `KW_VOCAB_SRC`. Both boards' target
  buttons look in banish too. `tools/pin-pool.js` `tokenNames` reads the Gate's whole name.
- **CORRECTION TO THE BLOCK BELOW (ask the engine, not the note):** open item (c) there was wrong. The Gate record IS in the
  pinned pool and Pull from Beyond minted it already; only the ability was unread. Also: EVERY staged blood debt card prints
  its own banished-zone line, so in this deck the Gate changes nothing about what is playable; it matters for Viserai,
  Usurper's "created or activated a Gate this turn" (reader 7), which has NO per-turn fact yet (creation by name exists
  since v5.53; activation does not).
- **OPEN FROM READER 5 (owed before Viserai opens):** the trainer's route for the Gate is undriven; the AI declares a target
  when asked (`abtarget`) but has no policy for WHEN to open a Gate and no reason key. The older open lists (reader 4 a/b,
  Usurp a/b/c) still stand.
- **MEASURE:** `node tools/newdecks-census.js`: Viserai rows 27 full / 8 part / 0 none; Prism 21 / 4 / 7.
- **NEXT: reader 6**, the special Runechants (Runechant of Lust / Sloth, "Runeblade Instant - Aura"): "This counts as a
  Runechant" (`parser.isRunechant`; `usurpTarget` must return CANDIDATES and the cost becomes a `pending`, Usurp open item
  a), "When an attack usurps this, create a Runechant token / it gets go again" (reads `pend.usurped` plus the destroyed
  card), "At the beginning of your action phase or when you play an attack action card, destroy this" (unread);
  "When this is destroyed, create a Runechant token" already reads. Then 7 (hero, traverse), 8 (small conditionals).
- **RELEASE NOTES FOR THE NEXT READER:** a reader that takes a record out of a "reads nothing" set moves SIX pins, all
  read-then-repin: `approx.test.js` (tokens reading nothing), `arenaability.test.js` (census, both halves),
  `dichotomy.test.js` (activation-pick family; the own-card hazard), `speccensus.test.js` (`ANSWER_READS`),
  `stilettos.test.js` (tier counts). The scratchpad does not survive a worker restart: commit to the dev branch before a
  long validation run, and run the chain with the background flag, not `&`.

### PREVIOUS (CEO session_013xG9x8TRjNcbSSsM6xnoj1, 2026-11-15, at v6.40)
- **State:** live = v6.40 on `main` (162578c), livecheck ALL PASS. Function `table` version 34 = build `v6.40 · sage-v17`,
  stamped; `--check` OK. No unreleased work. Everything in the blocks below still holds. **WIRE_V is 41** (was 40).
- **DONE v6.40, reader 4: banish a card, then ask what it was** (`test/banishif.test.js`, sabotaged ten ways).
  Pull from Beyond = new op `banTop` (own deck; colour rider on `op[2]`, `foeBanishTop`'s twin). Embrace Ursur =
  `optCost.classRiders` (list form of Halo's `classRider`; closed class list `RIDER_CLASSES` in parser.js). Corrupted Crown =
  the existing `optCost` defends offer; a bare "card" reads only with banish + the printed hand; `defUid` now rides on a pick.
- **NEW ENGINE FACTS:** (1) what a card prints AFTER an opt waits for the opt: `fxParse` folds a `banTop` into the opt op
  (`op[2].then`), the sheet carries it as `ops`, it runs when the sheet is answered. Only `banTop` is folded; any other op
  after an opt still runs first (no pool card has one: measure again when a new deck prints one). (2) in `defendsTriggers`
  a pick that moves a hand card excludes the caller's `wall` (filter `notUids`); that body must never read `blockH`
  (`test/bravo.test.js`). (3) `test/helpers/v628scenario.js` reads the row's `wireV` back as 40 before hashing, so a
  WIRE_V bump no longer breaks the v6.28 fixture.
- **OPEN FROM READER 4 (owed before Viserai opens):** (a) the trainer's wall is undriven for the Crown (the shared body is
  called, but whether its `wall` holds the player's declared cards there is unchecked); (b) the AI's answers to the two new
  sheets are whatever `judge.autoAnswer` does with an optional pick: unmeasured, needs a reason key; (c) Pull from Beyond's
  payout names the Gate token, which cannot be minted until reader 5 (it logs "no card named" and creates nothing).
- **STILL OPEN FROM USURP (v6.39):** (a) special Runechants make WHICH Runechant a choice: `usurpTarget` must return
  candidates and the cost becomes a `pending`; (b) `judge.effPowerNow` and the Coach do not count the +2; (c) 8.3.49a's
  "the PLAYER usurped" has no per-turn fact.
- **MEASURE:** `node tools/newdecks-census.js`: Viserai rows 26 full / 8 part / 1 none (was 19 / 12 / 4); Prism 21 / 4 / 7.
- **NEXT: reader 5** (the Gate to i'Arathael token and its grant; the token-name scan reads it as "arathael": probe in
  staged.test.js; the token op must resolve a STAGED record, and the judge's db is the pool), then 6, 7, 8.
- **RELEASE NOTES FOR THE NEXT READER:** pins that move with any parser/effects/prompts edit, all "read first, then repin":
  `test/anchors.test.js` (unreached `classifyClause` lines by whole source line; the `runOps` vocabulary count and its
  no-emitter list), `test/slicecensus.test.js` + `test/dichotomy.test.js` (the pick branch of `buildPrompt`),
  `test/promptside.test.js` (a `promptQ` push must be a literal with `side`, a known builder, or `Object.assign(builder(`).
  A prompt field = a WIRE_V bump (wire.js header, `test/wire.test.js`, `test/dichotomy.test.js`). The validation chain in one
  background command takes ~8 minutes; `tools/page.js` (~140 s) afterwards, never beside `npm test`.

### PREVIOUS (CEO session_013xG9xBi58nHH6Jvs5J1qrM, 2026-11-15, at v6.39)
- **State:** live = v6.39 on `main` (34e1a47), livecheck ALL PASS. Function `table` version 32 = build `v6.39 · sage-v17`,
  stamped; `--check` OK. No unreleased work. Everything in the two blocks below still holds.
- **DONE v6.38, reader 2: Blood Debt** (CR 8.3.11 / 8.3.11a). One life per carrier in the seat's own `banish`, in
  `effects.beginEndPhase` step (6a); life loss, not damage. `parser.bloodDebt`, `test/blooddebt.test.js`.
  NEW ENGINE FACT: a beginning-of-end-phase trigger can end the game (`judge.doEndTurn` runs `winCheck` after the triggers and
  returns before step (a); the trainer's `endTurn` / `foeEnd` ask the same).
- **DONE v6.39, reader 3: Usurp** (CR 8.3.49 / 8.3.49a). Paid at the top of `effects.executeInner`, BEFORE `atkTrigAt` is
  captured (the usurped Runechant deals no arcane; the rest pop); +2 is a gain under the cap; the link carries `pend.usurped`.
  "If able" = no question asked. `parser.usurps`, `parser.usurpTarget`, `test/usurp.test.js`.
- **OPEN FROM USURP (owed before Viserai opens):** (a) reader 6's special Runechants make WHICH Runechant a player's choice:
  `usurpTarget` must return candidates and the cost becomes a `pending`; "when an attack usurps this" reads `pend.usurped` plus
  the destroyed card; (b) `judge.effPowerNow` and the Coach (`advisor.js`) do not count the +2, so the AI and the call
  under-read a Gloomblade by 2; (c) 8.3.49a's "the PLAYER is considered to have usurped" has no per-turn fact (no staged
  card asks yet).
- **NEXT: reader 4** (banish-then-colour/type conditionals: Pull from Beyond, Embrace Ursur, Corrupted Crown), then 5-8.
- **RELEASE NOTES FOR THE NEXT READER:** a new `classifyClause` line no pool card reaches is pinned in `test/anchors.test.js`
  BY ITS WHOLE SOURCE LINE. A CR number first cited in engine source needs a drill that names it (`npm run crindex`; repin
  `test/crindex.test.js`, now 93 cited / 83 guarded). `tools/page.js` takes ~140 s; do not run it beside `npm test`.
  The whole validation set chained in one background command takes ~7 minutes.

### NEW DECKS — READ THIS FIRST (CEO session_013xG9x9uyRyTvTysrhdXW6D, 2026-11-15, at v6.37)
- **State:** live = v6.37 on `main` (9d61853), livecheck ALL PASS. Function `table` version 28 = build `v6.37 · sage-v17`,
  stamped; `--check` OK. No unreleased work. The older block below (v6.36) still holds for everything else.
- **RULINGS (user, 2026-11-15, "Yes to all"):** (1) the pool is NO LONGER frozen at fifteen: a new Silver Age precon joins when
  the engine reads its whole list (`data/formats.json` `dawnblade.growth`); bans and benches still never remove anything;
  (2) pin the new text NOW from the-fab-cube's unmerged branch `usurp-the-shadow-throne` (develop still has 15 sets).
- **THE PLAN is `ROADMAP-NEWDECKS.md` on main.** Order: Viserai, Between Worlds (SBW) -> Prism, Advent of Thrones (SAT) ->
  Outbreak (SLV Mortimer, SFC α-01, 2027-02: spoilers only, no lists; ask the user for `fabrary.net` when lists publish).
- **STAGED, NOT POOLED:** `data/staged.js` (`tools/pin-staged.js`, source = ONE upstream commit; `test/staged.test.js`) holds
  both decks' records. The page does not load it. Readers are built and drilled against it. The day a hero opens, `pin-pool.js`
  must learn to take a record develop lacks from the staged file (that release bumps DATA_VER).
- **MEASURE:** `node tools/newdecks-census.js` (no network). Viserai rows now 12 full / 19 part / 4 none; Prism 21 / 4 / 7.
- **DONE v6.37, reader 1:** "You may play this from your banished zone" (`test/banroute.test.js`). The route already existed
  (`playZoneWhy`, `fx.fromBan`); the soul zone exists too (Boltyn). A reader no pool card reaches must be added to the pin in
  `test/anchors.test.js` ("every parser reading the pool never reaches").
- **NEXT, in order (ROADMAP "Viserai" list):** 2 Blood Debt -> 3 Usurp -> 4 banish-then-colour/type conditionals -> 5 Gate to
  i'Arathael token (the token-name scan reads it as "arathael": probe in staged.test.js) -> 6 special Runechants -> 7 the
  double-faced hero and traverse -> 8 small conditionals. Quote the CR verbatim (rules.fabtcg.com/en/cr/08-keywords/ is reachable).
  Do not cite a CR number in docs before the rule is built (`test/crindex.test.js` pins prose-only citations).
- **Each reader is a full release** (engine file changes -> function redeploy -> stamp -> main -> livecheck), even though no
  dealt card changes. A plain `git push` of docs/data that the page does not load needs no version bump (done once, 817e5c7).

### NEW THREAD: READ THIS BLOCK FIRST (written 2026-11-15 by CEO session_013xG9x9AK7kNX6rG3LLzLuR)
- **State:** live = v6.36 on `main` (e58200c), livecheck ALL PASS. Function `table` version 26 = build `v6.36 · sage-v17`,
  stamped; `--check` OK. SQL 001-008 unchanged. No unreleased work.
- **v6.36 = THE USER'S ANSWERS (2026-11-15), all RULINGS:** (1) NO AUTO-PASS, ever ("gives too much info to the opp"); instead the
  player's own Pass button is GREEN when nothing else can be started and PURPLE when an action point is unspent and something
  could be started (Pass, "Pass — let X block", Done defending, End turn; `data-pass` = free / hold). One reader:
  `judge.moves(g, seat)` (new, read-only; `test/moves.test.js`, sabotaged). (2) THE CONCEDE BUTTON IS REMOVED from the board
  ("It has no place there completely remove it"); the engine action and "closing a started ranked table = concession" stay.
  (3) Forfeit: the absent player loses and the winner waits the clock out; an honour system, nothing to build.
- **NOT DECIDED:** the CR-shaped defend step (defender declares, then the attacker gets priority; engine + AI + wire). The user
  answered the auto-pass route with the colours and did not say "go" on the rework. Asked again; do not start it unasked.
- **NOT DONE:** the trainer's Pass / End buttons (`Battle`) have no colours (table only). A real forfeit claim is still unproven
  on live. There is now no in-game way to concede a casual or AI game except Leave.
- **HOW THIS THREAD WORKED:** inline, no subagents. Scratch deps: the PAGE_DEPS list in `tools/page.js`'s header; playwright from
  `/opt/node-tools/node_modules`. `test/slicecensus.test.js` pins the size of `TableBoard`: repin after reading the diff.
- **Supabase access / EVERY RELEASE / parked AI items / known limits:** unchanged, see the archived sections below.


## SUPERSEDED (2026-12-10) — HANDOFF 54 (CEO session_013xG9xCYhMZbS5qLiwTcHa3, at v7.83)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 54 — CEO session_013xG9xCYhMZbS5qLiwTcHa3, 2026-12-10, at v7.83)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, CHANGELOG v7.83 + v7.82, `ui/session.js`'s `beginLean` (grep it, ~40
lines) and the lean lobby lines in its `step()` (grep `deckCommitMsg`, `seedReveal`), `engine/lobby.js`'s `matchSpec` +
`deckOpens` (S4's auditor entry points). Grep everything else.** (Handoff 53 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 54): v7.83 — S3c's page half: the play.html two-phone ROOM plays lean.** `ui/session.js`: `lean =
!server`; the room opens `newLobby({lean})`, says `L.hello(seat, build, lean)`; after its board opens each seat sends
`L.deckCommitMsg` (keeps `deckSeed` in the closure — NOT persisted); the guest answers the seed only once both `deckCs` are in;
the host then `seedReveal`s. `beginLean()`: `matchSpec(lob, {seat, deckSeed})` → `buildMatch` → `newMatch` → `V.leanCopy(g, seat)`
(new export, lean-carry uses it) → `createLeanSession` with slim/fat `pack`/`unpack` over the page's `db`. `surface.view()` =
`V.reView(state, seat)` for a lean lobby. NEW: `lobby.hello` carries `lean`, and a lean/plain hello mismatch FAULTS (the classic
board's room shares the PeerJS codes and would stall at the seed). NEW: lean `session.pending()`. Drills: `ui-session.test.js`
(room is lean, canary equal, re-masking a copy changes nothing on the foe side — sabotaged: dealing the full sides fails it),
`ui-rejoin.test.js` (a lean host CANNOT play on alone: its move is held as a PROPOSE and lands after the guest dials back),
`leanlobby.test.js` (hello mismatch), `ui-flow-drive.js --only modes --mode phone` (the real page: room lean, guest ready).
**Not done / known gaps of the page half:** nobody calls `sess.tick()` on a room (plain sessions never did either): a lost
PROPOSE/COMMIT frame is only repaired by the next message or a rejoin — consider a page heartbeat (setInterval tick while playing).
A HOST page reload loses `deckSeed` and the log (the room-reload item was already open). A person tapping on the host while its
own PROPOSE is out queues the tap; a now-illegal queued tap surfaces as a local "refused" event (the guest always had this).
**NEXT = S4 (reveal + replay)** — design first, small: at `over`, each phone sends its `deckSeed` (new lobby-or-net message,
after the end); each checks `L.deckOpens(lob, foe, seed)`; builds the AUDITOR state `matchSpec(lob, {deckSeeds: [a, b]})` →
newMatch, replays its log (host: `sess.log()`; guest: its applied log = the same commits) through `J.reduce`, and checks each
commit's `h` against `V.common(V.leanCopy(truth, seat))`-hash and its own end state levelled == `leanCopy(truth, seat)`.
Non-reveal (timeout) = forfeit, mismatch = "disputed" (S5 sends it to the server referee). Then S5 (the record + server).

## SUPERSEDED (2026-12-09) — HANDOFF 45 (CEO session_013xG9x9qsPW9WpoVP1DzjNs, at v7.74)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 45 — CEO session_013xG9x9qsPW9WpoVP1DzjNs, 2026-12-09, at v7.74)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and
§8 (THE S1 RESULT, the ranked list).** Grep everything else. (Handoff 44's DONE paragraph → QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 45: fixed 25 · seen 5 · wontfix 7 — J41 Phoenix Flame was correct play; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide's t**DONE THIS THREAD (handoff 45): v7.74 SHIPPED** — the lean spike at **DIVERGED 0** (`node tools/lean-spike.js 30 lean
--lean --own`, ~100 s; OK 99.8%, REFUSED 0, `--own` = referee rv every step). (1) A card leaving the foe's KNOWN-BOTTOM
block (`_kb`, shown as a sorted set) publicly is an `rv` at its slot (`view.revealsOf`); `judge.unreveal` (now exported)
swaps it in — closed Blaze's `_discWay` AND Enigma's deck reveal. (2) `effects.js selfPayOr` (Bloodrot Pox): a veiled hand
always gets the pay sheet; the owner declines what it cannot reach. (3) `judge.sheetReachWhy` now guards EVERY pay sheet,
at promptChoose "pay" and at confirm (the full state had accepted an unreachable pay and dodged the damage free; chaos
found the choose-side gap). WIRE_V 61. Drills: `leanreveal` (+1), `endpay` (+1, one rewritten to `_kh` hands).
**Tell the user (told in handoff 45's chat; await their verdict):** v7.72–v7.74 add taps on a hidden hand: an EMPTY
search/fuse sheet, a one-candidate discard cost (Carrion Crown / Agents of Chaos / Rally), and now an unpayable Bloodrot
Pox sheet (decline). If they dislike them, the UI may auto-answer these client-side (the owner's own device knows).
andidate veiled discost client-side.
**NEXT (S2, what is left):**
   1. ✅ v7.74 (the 3 singles; spike 0). Re-run the spike with more seeds (`... 60 lean2 --lean --own`) for rarer ones first.
   2. Slim `rv` to `{uid,name,pitch}` resolved by cards.js (S5's < 1 KB record), then the S2 drill (every hero's
      self-play: same `wire.hash` on both lean states) closes S2. net.js wiring of `rv`/sealed uids belongs with S3/S4
      (a sealed `cards` uid of a card going to a HIDDEN place names it — the wire must not send it: S3/S4).
   a–g ✅ v7.59–v7.71 (QUEUE-ARCHIVE.md, handoffs 41–42). v7.72: the veiled search. v7.73: the veiled discard cost + stale reveal. v7.74: spike 0.
**S2 sub-slices a–g are all shipped** (v7.59–v7.71; their notes: QUEUE-ARCHIVE.md, handoff 41). What is left is NEXT above.
**Carried from M12:** re-measure the boards after every re-pin/pilot change (`tools/board-ab.js`, Azalea Sharp 2nd first);
M12 depth (a second screen pass, deck size toward 40) is the user's call.
**The M13 slices after S1** (unchanged; a–f above are S2's parts):
2. **S2** the reducer accepts opaque foe uids (fix S1's list in effects.js/judge.js, one shared body; owner-answered prompts);
   drill: every hero's self-play reproduces the same `wire.hash` on both seats' opaque states.
3. **S3** commit: each seat shuffles its own deck with a private seed, sends the seed hash + board hash (lobby.js already
   commits seeds; sha256 exists); joint seed for shared randomness; WIRE_V bump.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.
**The A/B recipe (unchanged for SPX gates):** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, from a `git worktree`
snapshot, `xargs -P4`. For boards use `tools/board-ab.js` from a worktree snapshot (12 runs of 12 seeds took ~1 h on 4 cores).
**Deck evidence (carried; v7.55 showed idle is not a cut signal):** Gravy's allies idle 58–84%; Boltyn's charge cards (Duty Bound Blitz gate opens 19/114 turns, Valiant Thrust charged 14/161 — too few go-again chargers, handoffs 22–23); Viserai BW starved of pitch (Runechant of Lust/Sloth pitched with no alternative, handoff 23); Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.74** on main. WIRE_V 61, DATA_VER sage-v19 (unchanged). Gate on v7.74: npm test 4995 · fail 0 ·
skipped 5, scenes 107/0, fairness clean, chaos 0/0 (after the choose-side fix), ladder 816 games 0 refusals/violations/
stalls (trainchaos not run: no trainer code touched). Server v7.74 deployed (fn v296); livecheck ALL PASS (74 s). Inbox:
J41 wontfix. Branch `claude/jolly-bell-w4tumu` = main.

## SUPERSEDED (2026-12-09) — HANDOFF 43 DONE paragraph (CEO session_013xG9xArFiiM4EEwZ6ycqfi, at v7.72)

**DONE THIS THREAD (handoff 43): v7.72 SHIPPED** — handoff 42's DESIGN QUESTION decided as recommended (a)+(b)+(c), and
the fusion offer under the same rule. A FILTERED pick out of the owner's deck, or a hand the other seat has not seen whole
(`parser.handVeiled`: a card without `_kh`), is a VEILED SEARCH (`prompts.promptVeiled`): it ALWAYS opens for its owner
(empty when nothing matches; never confirmed on the spot), the other seat sees `view.veilPrompt` (cards/min/max/sel null),
the lean observer builds the same in `judge.openPrompt`, and `judge.unseal` builds its sheet from the sealed pick.
`judge.maybeFuse`: same — an empty offer on a hidden hand; `uids: null` to the other seat; the feed never says "holds no …
card". play.html: an empty pick reads NOTHING MATCHES / CONTINUE (`ui/sheets.js`; NOT driven on a phone). WIRE_V 59.
Spike: DIVERGED 58 → 9 (prompt 42 → 0, maybeFuse → 0), OK 99.5%, REFUSED 0. **The user has not seen (b)** (an extra empty
sheet when a search/fuse finds nothing, trainer too) — tell them; if they dislike the tap, the UI may auto-send CONTINUE
for an EMPTY veiled sheet client-side (the protocol must still see it open).

## SUPERSEDED (2026-12-09) — HANDOFF 39 DONE paragraph (CEO session_013xG9x8ygQLbdP95K5ULPfK, at v7.68)

**DONE THIS THREAD (handoff 39): v7.68 SHIPPED** (S2g; handoff 38's v7.67 DONE note → QUEUE-ARCHIVE.md).
S2g: `view.reView(lean, seat)` re-masks a LEAN state (a real card in a now-hidden slot → placeholder + `unseen`; a placeholder
stays, renamed to its slot; own side + joint rng kept); `judge.reduce` applies it after every lean step (`lean` + `viewSeat`);
`view.js` = judge.js's 11th factory arg. Spike by default (`node tools/lean-spike.js 30 lean --lean`): DIVERGED 759 → 312,
OK 98.3%, REFUSED 0 (the tracer ignores view.js frames). `test/lean.test.js` +3 (sabotaged). **NEXT = e** (HIDDEN-HANDS §8
item 9's S2g note lists the readers left with `--ex`: zonePow :1886, executeInner :4791/:5650 boost banish, resolveClash
:7664, judge :849–850 token/face test, clearKnown :4361 `._from`, faceUpArsenal).

## SUPERSEDED (2026-12-09) — HANDOFF 37 DONE paragraph (CEO session_013xG9xAFLG7Ad2FufRgkzo7, at v7.66)

**DONE THIS THREAD (handoff 37): v7.66 SHIPPED** (S2d, P13 TRUSTED; handoff 36's v7.65 DONE note → QUEUE-ARCHIVE.md).
The lean counter moved to `parser.js` (`leanScope`/`leanPh`, prompts.js reuses it); inside it a hand placeholder counts
`PITCH_CEIL` (3, drill reads the pool) in `payCeiling`, `chiValue`, `addCostWhy` (`parser.pitchOf`). Spike `--lean`: REFUSED
488 → 0, read-matched 636 → 113, DIVERGED 848 → 841, OK 96.4%. Drill `test/lean.test.js` +3 (sabotaged). **S2d is DONE. NEXT = f
then e** (f is engine-only and owns 92+65+6 `sides/FOE/arsenal` no-read divergences; e needs the owner-reveal message).

## SUPERSEDED (2026-12-08) — HANDOFF 31 DONE paragraph (CEO session_013xG9x9nr4Xh6B59S4jvgU2, at v7.60)

**DONE THIS THREAD (handoff 31): v7.60 SHIPPED** (main = M13 S2b; server fn v268; livecheck ALL PASS; gate fail 0 skipped
5, scenes, fairness, chaos clean; ladder not rerun: the flag is set by nobody, so no policy path moved). **S2b ✅:** `lean` on
the state → `holdPlay` never auto-resolves (the window always opens); `judge.canRespond(g, seat)` (exported) asks ONE seat's
own side, the lean client's auto-pass. `test/lean.test.js` (sabotaged): the lean rule + two passes land on the referee's
board. **Spike `node tools/lean-spike.js 30 lean --lean`** (new flag): OK 89.8% · read-matched 4.9% · DIVERGED 3.4% · REFUSED
1.9% (was 85.4/7.9/4.6/2.0); auto-pass reads `playableWhy`/`legal` 388/375 → 35/13 (the rest = P13 `.pitch`, slice d). Top
readers now: `judge.js (anon)` 401 + `_loopId` 387 (the draw ruling), `prompts.js` 108 (slice c). Numbers: HIDDEN-HANDS.md §8 tail.
**When the lean protocol sets `lean`:** it is a new top-level game key → WIRE_V bump then (not now: nobody sends it).
**NEEDS A RULING (S2, asked of the user, default below):** the 20-unchanged-turns draw must be computable from PUBLIC facts
under lean. Default proposal: hidden zones count by SIZE in `loopSig` on both boards (a hand that swaps cards without changing
size reads "unchanged"). Measure the ladder's draw count before/after (`npm run play '' '' 3`).

## SUPERSEDED (2026-12-03) — HANDOFF (CEO session_013xG9xALLuEAwHyNSZ6qRjN, 2026-11-30, at v7.32)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The user also sends notes in the chat that opens a session: those
are the work list too. **A report's triage recipe (J6 taught it):** `show` → `replay` (lands on the board?) → ask the
judge (`legal`) the move the tester expected: null = a SCREEN bug (ui/), a reason = an ENGINE question. To see it on the
real page, feed the AI seat the report's recorded moves (an init script wrapping `DawnSparring.act`, indexed by
`session.replay().actions.length`; side calls to the policy, like the hero's call, must not advance it).

**SHIPPED v7.31 — the user's note and the first tester report** (CHANGELOG v7.31, LESSONS v7.31):
1. "The pitch reordering needs to happen at the end step and only then — check the rules." CONFIRMED by the CR: 4.4.1 "Players
   do not get priority during the End Phase"; 4.4.3c "Each player puts all cards in their pitch zone … on the bottom of their
   deck in any order. … hidden information." The judge now ASKS at (c) (after the arsenal, turn-player first): game key
   `pitchFor`, `waitingOn` returns it, everything else refused for both seats; `pitchOrder` refused anywhere else. Only a side
   carrying `askPitch` is asked (`newMatch({askPitch})`: the page's person at an AI table, both seats at server / two-phone
   tables), and only when its zone holds 2+ cards that are not all one card. AI seats, self-play and drills are unasked (pitched
   order, as before v7.30). Policy answer `pitchKeep` (pitched order). play.html: "Pitch order?" + a numbered sheet with ‹ › and
   Done, opened by itself, not dismissable; the mat's pitch pile is now look-only. Classic board: auto-answers the pitched
   order. `?pitch=0` deals the person unasked (the drives' state sections use it). WIRE_V 51 → 52; replay recipes carry
   `askPitch` (a v7.30 report replays unasked; its hash differs only by the new side field).
2. **J6** (Kayo v Viserai): "Rally the Coast Guard's instant ability should be active". The judge allowed it; play.html drew the
   declared blocker in the WALL, which only inspected. A wall card of yours whose hand ability is legal now lights, a tap
   selects it, the primary reads "Activate …" (then the discard sheet). Proven on the real page by replaying J6 move for move.
   J6 marked fixed. Inbox at handoff: no open report.

**SHIPPED v7.32 — J7** ("Seems like we may have lost the ability to side board"). True since v7.27: play.html dealt the person
the default board everywhere (README Q14 had parked the loadout). The sit-down's **Deck** button now opens a sideboard
(`ui/loadout.js` + `ui/loadout.css`): equipment tiles (tap wear/off, hold read) and deck rows (tap cuts a copy, floor 40),
Reset, Done. Saved per hero under the CLASSIC key `dawnblade.loadout.<hero>` ({gearIdx, cuts}), so both pages share it; worn
at AI / Dummy / server / two-phone tables (`session.savedBoard`), NOT at the Daily (`loadout=default`). New engine body
`build.boardFor` makes any board legal for its deck (slot rules replayed, quivers last; cuts ≤ printed; floor `DECK_FLOOR`);
`boardFor(null)` = the default board exactly. The replay recipe carries the board. J7 marked fixed.

**State:** live = **v7.32** on `main`; function v7.32 stamped. WIRE_V 52, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Gate (clean worktree, v7.32): `npm test` 4848 / pass 4843 / fail 0 / skipped 5; v7.31's: scenes 107/0; fairness clean; chaos 289 games
clean (both seats now asked their pitch order there, ~3 asks a game); ui-drive EVERY section PASS on Chromium and WebKit (WebKit rerun alone: its browser process died once while
other pages ran beside it — run WebKit drives with nothing else on the CPU); v7.32 re-ran PLAY both engines PASS; ui-flow-drive 132
PASS both engines (v7.31 and v7.32); ui-chaos Chromium 15 games CLEAN, 0 refused taps; livecheck ALL PASS for both releases. NOT run: the self-play
ladder (the policy change is reachable only when asked, which self-play never is), trainchaos (the trainer is untouched).
WebKit: this container had none; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js
install webkit` (+ `install-deps webkit`) installs it in ~1 min. Page deps: `npm install --prefix $SP/pagedeps` (tools/page.js
header + htm@3.1.1), then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**NEXT:** (1) the inbox and the user's next notes; (2) still unconfirmed from v7.30: the purple two-tap Pass shows only
where passing wastes the action point (not off-turn, not in the reaction step); (3) REVIEW-4's open items
(`docs/crescendo/REVIEW-4.md`): #3 the name-plate over the zone tag, #5 the bare resting centre (watermark cheap; the gear
strip needs a ruling), #6 the opponent's chain card off centre, #7 ANY BLOCKS? crowding the arena, #8 the mat page's bottom
row at the screen edge, #11 F4's roll banner over the face (#12, the Speed row's glyph, DONE in v7.31: a gauge) — each moves a box the drives pin
to a mockup: change the mockup with it; (4) the phone's BACK gesture on flow screens leaves play.html; (5) a play.html
livecheck; (6) Q18's classic-only features if asked.

**OPEN ITEMS:** **S** the referee trusts a sent board's legality (`lobby.js` checks shape only; `build.boardFor` could run in
`buildMatch` for hero seats — safe now that it is order-robust); a sideboard edit made while a networked lobby already sent
its board applies from the next game. **UI** the sideboard screen has no mockup / box-match drive yet (driven by hand: 393x660
Chromium, 375x548 WebKit, every control ≥ 44 px, no h-scroll); an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X to use its
ability" even when the cost discards ANOTHER card (Rally); a pitch-order setting ("always keep the pitched order") if the
tester finds the end-of-turn sheet noisy (ask first). **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the
"judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three items, no workers). Gotcha: the full
ui-drive takes ~45 min for both engines; a section that ends a turn must answer (or skip, `pitch=0`) the pitch sheet.



## SUPERSEDED (2026-11-30) — HANDOFF (CEO session_013xG9xAwLaE59xbRKvk1CJb, 2026-11-30, at v7.29)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work. The inbox was EMPTY at v7.29 (J5 = the v7.26 smoke test, wontfix).

**SHIPPED v7.29 — the ability face** (user: hero abilities "show blank"). The rail tile was fine; the blank was the
ENGINE's ability card (build.js HPOW, no art) wherever it was drawn: paying centre, stack, glimpse. Fixed in the card
object, not the engine: `ui/card.js` `AbilityFace` / `abilityDom` draw any card whose type line ends "Ability" (hero AND
equipment) with the source's art (table.js registers each seat's hero art by the ability's name), a brass sunburst
fallback, kicker, two-line name, and the engine's text at ≥110 px wide; wired into panels (inspect), sheets (Thumb),
announce-view (glimpse). Drill `test/ui-ability.test.js`. Plus REVIEW-4 #1 #2 #4 #9 #10 and a 1 px zone-tag clip.

**State:** live = **v7.29** on `main` (livecheck ALL PASS, APP_VER confirmed live); function v7.29 stamped (version 210).
WIRE_V 50, DATA_VER sage-v19, 17 heroes; no engine, wire or rules change. **WORKERS: NONE.**
Gate: `npm test` 4829 / fail 0 / skipped 5; ui-drive EVERY section PASS on Chromium AND WebKit at 4 viewports (run one
section at a time — parallel runs on 4 cores flaked states3/panfps); ui-flow-drive PASS; ui-chaos Chromium 17 games CLEAN,
0 refused taps. NOT run (no engine change): scenes, fairness, engine chaos, trainchaos, the ladder.

**NEXT:** (1) the inbox; (2) REVIEW-4's open items (`docs/crescendo/REVIEW-4.md`): #5 the bare resting centre (a hero-art
watermark is cheap; a gear strip needs a ruling), #3 the name-plate covers the zone tag and touches the right edge,
#6 the opponent's chain card off centre with no HIT FOR column, #7 ANY BLOCKS? crowds the arena row, #8 the mat page's
bottom row meets the screen edge (mind the mat box-match drive), #11 F4's roll banner over the face, #12 the Speed row's
sun glyph; (3) a play.html livecheck; (4) Q18's classic-only features if the tester asks; (5) F3's peek → the hero sheet.

**OPEN ITEMS:** **UI** an AI FOE's hero ability in the glimpse is not driven (the DOM twin is drilled; no seed reached it);
seven heroes' abilities are refused at turn start, so only fai and lyath had their paying face driven. The rest as before:
**S** the simultaneous KO (CR 4.5.4a), **S** C4's form strip (Q19), the "judge noticed" positive case, a room page reload,
the arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging.


## SUPERSEDED (2026-11-30) — HANDOFF (CEO session_013xG9xBGuYw9qn5AYFwaQN1, 2026-11-29, at v7.28)

**PHASE: THE FIRST CLIENT IS TESTING (the user, all week from 2026-11-29).** The tester's reports ARE the work list.
**FIRST, EVERY SESSION: `node tools/reports.js`** (list · `show J<n>` · `replay J<n>` · `mark J<n> seen|fixed|wontfix|dup
"words"`). Fix what the reports show before new work; mark `fixed` with the release. The inbox was EMPTY at v7.28 (J5 =
the v7.26 smoke test, wontfix).

**SHIPPED v7.28 — the user's opening four (all play.html; CHANGELOG has the detail):**
1. **Announcements linger ≥ 1 s** at Standard (`ui/director.js` `LINGER`: every slab + the turn banner, never under it even
   in the accelerated queue). The real cause was pacing: the AI ticked every ~2 s while each play queued ~4 s of beats, so
   the queue backed up and halved every hold. Now the AI's tick also waits for the director to drain (`session.holdWhile`,
   human pace only, ≤ 6 s a tick). Quick/Instant keep their numbers.
2. **The centre is the ARENA.** Equipment, deck, graveyard, pitch left the table page (mat pages only). The lane's box
   (same size: every other box unchanged) shows each side's permanents: tokens ×N, each ally alone with its life
   (`game.allyLife`); yours act on a tap (`judge.boardAttackOf/boardAbilityOf`). Flights to piles go to
   `[data-anchor=<who>-zones]`. Declared equipment now stands in the WALL.
3. **The hand rail holds every route** the classic `railPlays` had: arsenal, weapon swings, equipment abilities, hero
   ability, grave/banish plays (only when legal), blockable equipment in the defend step; brass zone tags. A pitched card
   stays in the rail marked PITCHED (tap to unpitch). The arsenal step's drop slot is gone (the primary sets it).
4. **Green primary** (End turn / Pass / No block / No arsenal) when `judge.moves` lists nothing else.
SCREENS-TABLE.md and MOTION.md open with a v7.28 override box; the table mockups lost their lanes for an empty arena box.

**State:** live = **v7.28** on `main` (livecheck ALL PASS, once Pages caught up); function v7.28 stamped (`DEPLOYED.json`,
version 208). WIRE_V 50, DATA_VER sage-v19, 17 heroes; no engine, wire or rules change. **WORKERS: NONE.**
Gate: `npm test` 4825 / fail 0 / skipped 5; `tools/ui-drive.js` EVERY section (t1 states states2 states3 states4 mat play)
PASS on Chromium AND WebKit at 4 viewports; `tools/ui-chaos.js` Chromium 19 games CLEAN (0 refused taps). NOT run (no
engine/trainer change): scenes, fairness, engine chaos, trainchaos, the self-play ladder, ui-flow-drive (no flow file changed).

**Watch in the tester's reports:** an AI turn is slower at Standard now (by design: the AI waits on the announcer). If it
reads too slow, the knobs are `LINGER`, `BUSY_CAP` and the Speed setting. The rail can grow long (hand + arsenal + weapon
+ 1–3 abilities + hero): it scrolls. The resting centre is a large empty stage when the chain is empty (REVIEW-3 #5).

**NEXT:** (1) the inbox, every session; (2) a play.html livecheck (today's drives the classic lobby only); (3) REVIEW-3's
open items #3–#12 (`docs/crescendo/REVIEW-3.md`; #5's empty stage grew in v7.28); (4) Q18's four classic-only features if
the tester asks; (5) F3's peek → the hero sheet (needs a flow-3 mockup change first).

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven; a two-phone room page reload is not rejoinable (a room keeps no key); the arena's ally life badge is not
driven on the real page (Gravy Bones' allies checked by hand). **H** the coach loses slow attrition games to the Dummy.
The AI tick's worst ~400 ms at 4x (in the Worker). Chromium file:// can lose a stored key across a reload.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams with disjoint file sets in worktrees (`isolation:
worktree`; they branch from main); read each report's "workaround" and "exempted" lines before merging; gate in a CLEAN
`git worktree` of the release commit; a new body in an engine file can duplicate another drill's sabotage anchor
(v7.26) — run the full `npm test`, not only `quick`, before merging teams.

## SUPERSEDED HANDOFF (CEO session_013xG9x9UvZQKus55Hoo8bjs, 2026-11-29, at v7.26)

**FIRST, EVERY SESSION: READ THE JUDGE'S INBOX.** The user is starting to test and asked that JUDGE!! reports go straight
to the database for us to read. v7.26 does that: `node tools/reports.js` lists the open reports, `show J<n>` prints one
(note, kind, invariants, events, the feed's tail; the whole JSON to a file), `replay J<n>` deals and plays a play.html
report again onto its reported board (wire.hash), `mark J<n> seen|fixed|wontfix|dup "words"` triages. Fix what the
reports show before new work; mark `fixed` with the release ("v7.27: …"). J5 is the release smoke test (wontfix).
The inbox: `public.reports` (`server/supabase/013_reports.sql`, run on the project), written only by the function's
`report` op; 120/hour and 5000 open caps. A classic-board report has no replay (the trainer keeps no action log).

**SHIPPED v7.26:** JUDGE!! → the inbox on both pages (kind chips, the reference `J<n>` shown, honest failure words +
the file; play.html's menu row says when "the judge noticed" an AI refusal, a stall or an invariant error); report v3
(`kind page client replay hash events`, `report.fit` under the 200 KB cap). Three Sonnet teams: REJOIN on play.html
(`SCREENS-REJOIN.md`), the HERO SHEET (`SCREENS-HERO.md`, `ui/hero.js`, tap a hero on a mat page), REVIEW-3
(`REVIEW-3.md`: 12 items, #1 the 320-wide table and #2 the scrim drag turns the page FIXED; the WebKit T1 settle flake FIXED).

**State:** live = **v7.26** on `main` (livecheck ALL PASS); function v7.26 stamped (`DEPLOYED.json`, version 204).
**WIRE_V 50**, DATA_VER sage-v19, 17 heroes. SQL: 013 run. No rules change. **WORKERS: NONE.**
Gate (clean worktree of 586f393): `npm test` 4819 / fail 0 / skipped 5; scenes 107/0; fairness 0; flow drive and
`tools/ui-hero-drive.js` both engines PASS; `tools/judge-drive.js` ALL PASS (both pages; a page-sent report replays
onto its own hash); Babel blocks compile. NOT run this release: `tools/ui-drive.js` whole (REVIEW-3 ran t1/mat/states
on both engines), chaos/trainchaos (no engine or trainer-rule change).

**NEXT:** (1) the inbox, every session; (2) the real iPhone (the user): mat pages, swipe, rejoin, the hero sheet, JUDGE!!
Send; (3) REVIEW-3's open items #3–#12 (each names its owner file); F3's peek → the hero sheet needs a flow-3 mockup
change first; (4) the user's call on making play.html the default (Q17) — of Q18's list only the hub, Trophies, the
Judge's quiz and a general rename remain classic-only.

**OPEN ITEMS:** **S** the simultaneous KO (CR 4.5.4a: a draw), unreachable in today's pool (engine + referee + SQL 006 +
validators together). **S** C4's form strip needs a server field (Q19). **UI** the "judge noticed" hint's positive case
is not driven (no way to provoke an AI refusal on the real page); a two-phone room page reload is not rejoinable (a room
keeps no key). **H** the coach loses slow attrition games to the Dummy. The AI tick's worst ~400 ms at 4x (in the Worker).
Chromium file:// can lose a stored key across a reload (the rejoin drive reseeds it and says so; WebKit is strict).

**NEEDS A RULING (defaults standing):** README Q1–Q28 (Q17 default flip ASKED; Q18: rejoin + hero sheet PORTED),
SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6 (design questions).

## Superseded handoff (CEO session_013xG9xANWs8F7hM5BDPZsWV, at v7.11; archived 2026-11-26 by session_013xG9xAD84uGkxF8L7UGHXS)

**DIRECTION (user, 2026-11-25, standing):** gameplay first, keep it simple; the **major graphical interface changes**
are now GO. **The board's shape is DECIDED** (user, this session, answering GRAPHICS-PLAN §2): *"I don't think there is
enough room to show the equipment on the main screen with the hand. Reference our old mockup with the health bars and
the hand wheel - make sure the equipment is showing up in the hand wheel when it can be blocked with."* The old mockup =
`design/STAGE.md` + `design/prototype/` on branch **`design/stage`** (§2.1 phone bands, §3 health bars, Appendix C.1 the
hand wheel + thumb lane + hub). `docs/GRAPHICS-PLAN.md` (main) §2/§3 are rewritten to it — READ IT FIRST.

**SHIPPED THIS CEO (alone, no workers):**
- **v7.11** — at the TABLE, equipment that can block joins the hand rail in the defend step (`railPlays`, script1b: every
  piece `judge.legal` lets you `defend`, listed first, ⛨ DEF once declared; `data-rail-def` on the cell). The trainer's
  `playables()` already did this, so the wheel has a complete source on both boards. A declared rail piece's zone chip
  steps under ⛨ DEF (`.hc.sel .b-zone`). 2 page.js rows (AI goes first → first defend step: rail set == legal set, two
  taps declare); sabotage FAILS (rail empty). Gates: npm test 4627/4622/0/5 · babel 4/4 · page.js 321/321 · serverpage
  490/0 · livecheck ALL PASS (first run hit Pages mid-propagation: "different builds" — rerun once `curl` shows the new
  APP_VER). Function v174. slicecensus `<style>` pin 100,125 → 100,271.

**State:** live = **v7.11** on `main`. **WIRE_V 50**, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.** SQL unchanged
(001..012). Weekly sweep Mondays 06:17 UTC — glance at Monday's run.

**NEXT — G1, in order, each a release, alone (GRAPHICS-PLAN §3):**
1. **G1a the HUD**: two skewed fighting-game life bars, numeral BESIDE each bar (STAGE §3.1 + App. B P2: never over it),
   chip trail, hand pips, turn; one shared component replacing `LifeHud` on both boards; no HUD text under a transformed
   ancestor (drill it); boxes at 393x852 and 320x568.
2. **G1b the hand wheel**: one shared `HandWheel` fed by the rail entries (trainer: hand + `playables()`; table: hand +
   `railPlays()` + arsenal) — top card magnified, spin/snap, tap top = commit, tap other = spin it up (the two-tap rule
   as motion); the hub (primary button) in the thumb lane x 96..297. Gear appears ONLY when it has a legal play (block in
   defend, swing, ability). Prompts on the wheel (STAGE C.1) can follow in a later step.
3. **G1c one screen**: strips as counts/chips with NO gear tiles, the stage (chain + wall row, gear in the wall), the
   three panes become sheets. Then G2 (card faces at wheel size), G3 motion, G4 menus, G5 end screen — G2–G5 may go to
   parallel Sonnet workers (`experiments/WORKER-PROMPT-UI.txt`: CEO id updated 2026-11-25; branches `ship/AG-…`).
- Parked (unchanged): matchmaking SQL 013; presence (SQL + a yes); serverpage 9 px advisories; real-iPhone pass
  (DESKTOP-TASKS 1–10 + v7.06–v7.11 items; v7.11: block with a piece from the hand rail at a table).

**NEEDS A RULING (defaults standing):** Add to Home Screen stays decision C (no standalone mode) unless the user says yes
to the storage split; share text as v7.08; presence waits on a yes. See QUEUE-ARCHIVE.md for the full wording.

**How to run the shop:** as before (QUEUE-ARCHIVE.md, v6.99/v7.04/v7.05/v7.07 handoffs). This CEO: page deps install into the
scratchpad (`npm install --prefix $SP/pagedeps …`, tools/page.js's header) and `PAGE_DEPS=` names them; page.js's `open()`
waits for the hero grid's card count, so a drive of a URL that skips the grid opens as usual and then `page.goto`s
(`kj.href + "?join=…"`). Next letter: **AG**.

## Superseded handoff (CEO session_013xG9x9AaVs72uwn8QKys7W, at v6.86; archived 2026-11-24 by session_013xG9xBhp1ZDNBkoYpUuM35)

### (was) HANDOFF (CEO session_013xG9x9AaVs72uwn8QKys7W, 2026-11-24 late, at v6.86)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**State:** live = **v6.86** on `main`. Function `table` v124 = `v6.86 · sage-v19`, stamped, `--check` OK; **livecheck ALL PASS**
(now also proves the live function knows `op:"rematch"`). SQL **001..011** on the project (011 run 2026-11-24). WIRE_V 49
(unchanged: Rematch rides its own sealed `rematch` channel, not the game payload), DATA_VER sage-v19, 17 heroes.
**v6.87 SHIPPED (P, item 4): Leave takes the rematch ask back, cap line, live rematch probe in livecheck — function v126 stamped, livecheck ALL PASS.** Follow-up: inline Close buttons for the cap's open codes in RematchRow.
**v6.88 SHIPPED (O, items 2+3): practice grid tidy, practice measured at 4x (nothing to fix) — function v128, livecheck ALL PASS.**
**v6.89 SHIPPED (Q, item 5): "Players usually find a match in about N s" — SQL 011 run on live, function v130, livecheck ALL PASS. livecheck now deletes its own 0 s probe wait from seek_wait_log (Management API; WARN if unreachable) — any OTHER live seek probe must do the same.**
**v6.90 SHIPPED (P follow-up): Close a full table on the rematch screen, then Ask again — function v132, livecheck ALL PASS. O's feed-voice audit: 0 feed lines speak to "you" (pin stays 19).**
**v6.91 SHIPPED (Q+P): typical wait on the practice bar; trainer babel split into 3 blocks (trainer ~331k / server UI ~158k / App+mount ~12k; html-balance caps 450k each, mount last). New page code: top-level statements only use EARLIER blocks' names; new components go in the small blocks. Function v134, livecheck ALL PASS.**
**WORKERS OUT (CEO session_013xG9xBhp1ZDNBkoYpUuM35, 2026-11-24 eve):** O `ship/O-practice` (items 2+3) session_013xG9x91mB8js1JxFxUvTtU · P `ship/P-rematch` (item 4) session_013xG9x9W7FG6U7PY1jZdzei · Q `ship/Q-waitview` (item 5, SQL 011) session_013xG9xADdaJFbcBqyZcCLSp · R `ship/R-promptsweep` (item 6) session_013xG9xB1Bzw2ykQJmN9bTer. Briefs: experiments/WORKER-PROMPT-UI.txt + experiments/ui/TASK-<L>.txt. If this CEO died: read each branch and integrate.

**This CEO (four releases, workers L, M, N):**
- **v6.83 Rematch** (CEO): `op:"rematch"` in server/referee.js (seat key; game over; both asks within REMATCH_MS 2 min -> the
  completing player opens a NEW table of the same kind; both seats get its code by sealed push and in join/resync `rematch`;
  a lost race closes its orphan). servertable `rematch()/onRematch/askRematch`. Page `RematchRow` on the server end screen;
  App routes the code through TableScreen `again.rematch` -> `srvSit("join")`. `.bigbtn.alt` min-height 44 px. Drills
  test/serverrematch.test.js (7), test/serverrematchphone.test.js (2), serverpage RM rows.
- **v6.84 Ranked pairing by rating** (L): 010_rating_window.sql, ±100 +50/20 s on the LONGER wait, opens fully at 180 s (CEO
  default), tools/sql-sab-010.js 15/15, serverseek drill 9.
- **v6.85 Play the AI while you wait** (N): after 60 s on Find a match, a practice game while the search heartbeats; a
  *Your match is ready* banner with *Join them*. serverpage K1b (11 rows).
- **v6.86 The tap is never lost** (M): 44 px hit areas everywhere at 393 and 320 (one CSS block), `.reveal` scrolls when the
  end panel is too tall (320 + Rematch). New `tools/tapjudge.js` (real hit area via elementFromPoint) + `tools/tapsweep.js`
  (every screen, ~2 min); page.js now 133 screens; serverpage 364 rows.

**NEXT — UI/UX and matchmaking (in order; each a release of its own):**
1. **A real-iPhone pass** of the whole online path (DESKTOP-TASKS.md): find a match on two phones, a game, the end screen,
   **Rematch** both ways, *Find another match*, practice while waiting + the banner, the hands sheet.
2. **Measure practice-while-waiting** at 4x CPU throttle (tools/perf-page.js; N reasoned the cost, did not measure it).
3. **Practice mode is tidy:** the hero grid in practice still carries the lobby's format note and How to play below it; hide
   them while the *Still looking* bar is up.
4. **Rematch, the loose ends:** *Leave the table* after asking should take the ask back (today it goes stale in 2 min); a
   ranked player at their open-table cap gets a refusal sentence — check it reads well on the page; a full live rematch (two
   phones, a game, both ask) in livecheck instead of the op probe.
5. **Matchmaking visibility:** "how long others typically waited" (needs a server read: a small 011 view of recent seek
   waits, public numbers only), or a ranked "players looking near your rating" count.
6. **Sweep the rest with the new tools:** `tools/tapsweep.js` / `tools/page-audit.js` at 320 for every hero's prompts (M
   covered 3 table prompts and the trainer's); jump row reads 43 px by a half-pixel probe (left alone).



## HANDOFF ARCHIVE (CEO session_013xG9xADa79zsMdfx4Ha7Ri, superseded 2026-11-23 at v6.73)

### (was) HANDOFF (CEO session_013xG9xADa79zsMdfx4Ha7Ri, 2026-11-22, at v6.72)

**State:** live = **v6.72** on `main`, livecheck ALL PASS. Function `table` version 96 = `v6.72 · sage-v19`, stamped, `--check` OK.
**WIRE_V 49**. DATA_VER sage-v19. 17 heroes. Approximation ledger: 0 open. Pool 455/455.
Ladder v6.69 (816 games, 48 each): briar 81 prism 76 kayo 71 dorinthea 60 azalea 59 enigma 57 dash 50 fai 48 viserai 42 bravo 42
blaze 39 arakni 38 gravy 37 boltyn 32 iyslander 30 lyath 28 viseraibw 24. 0 refusals / violations / stalls (2 draws). Noise band max 9.

**Shipped v6.70:** Bravo SPXARSPAY (arsenal never stores a card next turn cannot pay, `judge.arsenalPayable`) + SPXFLIPCRUSH
(hero flip only when the rider applies, before the attack; `judge.arsTurnPays`, one body `parser.arsGrantMet`): **309 -> 371 of
768**. Dash's 19/199 changed arsenal steps are late-game empty-deck cases (correct; 12 seeds neutral). Trainer chaos v6.69 clean.
**The new shape to hunt: a free/cheap ability the policy never looks at** (Bravo's flip; Fai's Fealty 221/0 — worker A on it).

**Shipped today (v6.69):** SPXCLOAK (`cloakPay`: Spellfire Cloak pays an off-turn cost when the seat's own line, played out
both ways, pitches fewer cards; Iyslander 287->308, Blaze 246->270 of 768 at 24 seeds/chair; phone p95 9 ms) and SPXSTIRIDLE
(advice fix: an arsenal Stir with no taker is held; `judge.instantNextTakers`). Measured NOs: Blaze energy off-turn, Viserai BW
Runechants off-turn, Boltyn charge-keep. **The off-turn lesson held four times; the Cloak is its positive form (a resource
that is not a card).** Latent: Energy Potion (Dorinthea, Fai) would need cloakFirst to scan `sd.board`; no game reaches it.

**Lesson sweep (worker A, `experiments/census/offsweep.js`, rerun after any off-turn policy change):** every off-turn play from hand,
forked to see what its pitch would have done. Only defence plays pitch next turn's card >70%. Both candidates NOISE at 24 seeds:
H36 Lyath boo only for leak >= 2 (230 -> 228 of 768; the Might token pays), H37 hold 1-point defence reactions (blaze +6, enigma -4,
iyslander +4). `experiments/H36-H37-NOTES.md`. Off-turn pitch is now closed as a lever.

**H38 Fai Fealty — ZERO effect (`experiments/H38-fai-fealty-NOTES.md`):** spending Fealty fires but changes nothing, because
**`judge.keepsActionPoint` cannot see CONDITIONAL go again** (cond-gated `ga`: drac2 Cinderskin Devotion / Hot on Their Heels /
Enflame / Display Loyalty, lifeLt Scar for a Scar). **SPXCONDGA SHIPPED v6.71: Fai 431 -> 464 of 768**; 13 heroes print gated ga;
Fealty on top still noise (H40, `experiments/H40-*`).

**Never-sweep v6.70 (worker B, 16 heroes, legal>=50 / used<=5%):** the "free ability never looked at" shape does NOT recur.
Own-turn abilities are used or have nothing to pay; off-turn ones all cost a hand card (out by the lesson). Leads: Blaze Aether
Quickening 1/96 played; Dash Hyper Driver 51/2 (expected noise, skipped). **H39 SPXARCRANK NEGATIVE** (rank arcane by landed
damage vs attack power minus expected block): Blaze 136->109, Iyslander 134->116 of 384. **LESSON: blocked damage still has value —
it costs the foe hand cards. Never rank on landed damage alone.** `experiments/H39-arcane-rank-NEGATIVE.patch` (has judge.arcaneSoakOf).

**Rules-gap audit v6.70 (worker B):** audit 455/455 full, 0 one-clause gaps, no noop that matters. ONE real bug: **Out Pace
("can't be defended by equipment") was enforced only in the trainer — FIXED v6.72 (CR 1.0.2)** (`fx.noEquipDefend` read at index.html, no judge reader): at the
table 18 equipment defends in 48 Dash games that should be illegal. Worker B fixing (parser reader, one body, judge.legal). Also:
failstates.js/sweep.js grep only index.html for keyword carriers — 44 stale false positives; fix in a separate commit.

**Gated-op census (worker A, `experiments/census/gated.js`):** of ops under `conds`, power (effPowerNow), ga (v6.71) and life
are read gated-now; token/draw/gainKw/arcane/buffNext are not read at all. Next: Lyath Mocking Blow's on-attack self-boo makes its
own +4 (worker A, SPXBOOSELF). Dorinthea Hit and Run: CLOSED NO (deck runs only the blue +1; Dawnblade's swing never keeps the AP
when H&R is legal: 0 swing-first chances in 96 games).

**WORKERS IN FLIGHT (assigned 2026-11-22 ~21:50Z by CEO session_013xG9xADa79zsMdfx4Ha7Ri, env_011rwpp2MyBTt3cEsZKDoVGk):**
- `session_013xG9xCPAciqbr5nPRbgoCS` (Opus) — shipped SPXSTIRIDLE (v6.69), SPXARSPAY/SPXFLIPCRUSH (v6.70); now SPXBOOSELF (Lyath) — pushes ONLY `ship/fai-fealty` (and its earlier ship/* branches).
- `session_013xG9x8VDdx8D1FfSJq5SjC` (Opus) — shipped SPXCLOAK (v6.69); trainchaos clean; SPXARCRANK negative; shipped Out Pace (v6.72); Hit and Run closed NO; now the ONE-BOARD LOGIC sweep (trainer-inline rules vs judge) + chaos d8 on `ship/oneboard`.
Both report via send_message to the CEO; neither pushes main. A limit stop sends NO report: check with get_session
(status_bucket failed) / list_events and nudge. A new CEO tells both its session id. The CEO replays + re-validates + ships.

**NEXT, in order:**
1. ~~Blaze off-turn, energy -> arcane cast~~ **CLOSED NEGATIVE (worker A, 2026-11-22)**: ~95% of what an off-turn cast spends is
   next turn's card (taker held into the next opp turn 4%, its pitch cards 6%); 12 seeds own/other of 192: off 64/61, first window
   48/49, late window 57/50, lethal-only 64/61. 0 refusals/violations. Cards limit Blaze, not energy; his hero banishes from HAND,
   so no arsenal version exists. `experiments/H33-blaze-energy-offturn-{NEGATIVE.patch,NOTES.md}`, census/blazeoff-*.js.
2. Chaos, further: trainer (`node tools/trainchaos.js '' 3 3`, ~45 min, after any `Battle` change); table salt d7 CLEAN (289 games, EPS 0.3, 0 findings, 2026-11-22); next salt **d8**; staged decks
   wait for Outbreak (`tools/staged-play.js`).
3. Weakest seats, by census (worker A, 2026-11-22; `experiments/H34-H35-NEXT3-NOTES.md`): Iyslander's low-use cards are blue
   pitch/blockers doing their job. **MISPLAY:** Stir the Aetherwinds cast off-turn from the arsenal (SPXOPPARS) 16x/96 games, each
   pitching hand cards, never followed by a Wizard card. SPXSTIRIDLE (`judge.instantNextTakers`) is win-noise (24 seeds 287->284 of
   768) but corrects the call: worker A is finishing it (drill + CALL_WHY) to ship as an advice fix. Viserai BW Runechant of
   Lust/Sloth off-turn: NEGATIVE (114 -> 94 / 100 of 384; destroyed at his action phase, never usurped). Viserai BW and Lyath look
   like deck ceilings. Boltyn: worker B. Unmeasured, low value: Gate to i'Arathael activation (98/0, 71/0).
4. ~~Spellfire Cloak as the off-turn payment~~ **SHIPPING v6.69 (worker B, SPXCLOAK, key `cloakPay`)**: census 70/130 of Iyslander's
   off-turn pitches were one card for one last point with the Cloak legal. v2 plays the seat's own line out both ways (opponent
   passes only) and spends the piece only when fewer cards are pitched. 24 seeds/chair: Iyslander 287->308, Blaze 246->270 of 768.
   Boltyn: charge-keep (`experiments/H33-boltyn-chargekeep-NOISE.patch`) 238->244 noise; Glisten off-turn not a line; deck ceiling.
5. Compass of Sunken Depths (Gravy) — skip unless Sharp's mask learns it (view.js).
6. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).


## SUPERSEDED HANDOFF (CEO session_013xG9xAXQ9r9hWnresN2KmP, 2026-11-22, at v6.62)

**State:** live = **v6.62** on `main`, livecheck ALL PASS (at v6.60 a first run reported 1 failed check that reruns did not
reproduce — watch for a flaky server-table check). Function `table` version 76 = `v6.62 · sage-v19`, stamped, `--check` OK. **WIRE_V 46**
(`hist.dmg`). DATA_VER sage-v19. 17 heroes. Session branch `claude/determined-curie-6rl15k` == main.

**Shipped v6.62:** SPXARSPOW (`judge.arsenalPower`): the arsenal step ranks on power FROM the arsenal, so Lyath's Power Play
(+5 from arsenal) is stored and swung (Lyath 126 -> 127, noise; ships for the advice). Ladder clean. Note: `never.js` does not
count arsenal plays reliably — `experiments/census/arsenal.js` / `arsenal-trace.js` follow the stored card instead.

**Shipped v6.61:** a zoomed card's keywords open their CR rules (`CardKw` in `CardModal`, every board); the hero sheet prints the
hero card's ability verbatim. page.js 88/88. **Settled: Sharp is NOT worse on Viserai BW** — own seat only (`SPXLA=viseraibw`) he
wins 277/384 vs the rule policy's 115 (the v6.59 "104" had Sharp in every seat); the wall search is worth 69 of those.

**Shipped v6.60** (CHANGELOG has every number):
- **Keywords on the hero banner/sheet, tap for the CR definition.** `cards.deckKeywords` (from `card_keywords`, params folded,
  deck-building keywords out) + `cards.crKeyword` over **`data/crkw.js`** — pinned verbatim from CR chapter 8 by
  **`tools/pin-crkw.js`** (130 rows; `--check` each release cycle, CLAUDE.md says so). Drill test/crkw.test.js; page.js 86/86.
- **Rules: `dealtDmg` reads `hist.dmg`** (damage that landed, hero or ally) — approx `dealt-damage-reads-attacks` CLOSED (open 1 left:
  `destroy-a-runechant-cost-unasked`, which never arises: the Robe is in Viserai's list, the special Runechants in Viserai BW's).
  Briar 164 -> 156 of 192 (Second Strike no longer goes again after a blocked swing). Ladder clean.
- **SPXBANFIRST**: on a power/cost tie the banished copy is played first (Viserai BW 114 -> 115, ships for the advice).
- Ruled out: Sharp skipping the Embrace Ursur lead (keeps it 13/16); Viserai BW's Gloomblades in banish (never left unplayed at
  end of turn; misses are fair rankings). Censuses: `experiments/census/sharprider.js`, `over.js`, `banins.js`.

**NEXT, in order:**
1. The in-game peek (`PeekDock`, tap-to-close) shows no keywords; a newcomer mid-game meets "Phantasm" there first. A keyword line
   that does not steal the closing tap (POLISH condition 1) — design it at 393x852 before building.
2. AI census next targets: the weakest ladder seats (Viserai BW 22, Lyath 29, Iyslander 32 of 96). Lyath's other rows: Brothers in
   Arms 47/8, Act of Glory 27/5 (own turn) — run `instead.js`. Then Iyslander.
3. Compass of Sunken Depths (Gravy) — info the AI cannot use; skip unless Sharp's mask learns it (view.js).
4. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON; Prism as the 2nd-strongest AI (default: fine for a sparring partner).

**Cheap habits:** the census `experiments/census/never.js <hero> <seeds>` (copy it out with `git archive origin/findings/queue
experiments | tar x`; it requires main's tools by absolute path). **A better census asks what was played INSTEAD**
(`experiments/census/instead.js <hero> <card>`, new): legal-vs-used counts flag cards that simply lost a fair ranking. Prompt answers
hide too: grep the census for `declineOptional` per sheet `src`. A/B: `SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND
`'' hero 12` — four in parallel ~5 min (Sharp: prefix `SPXLA=all`, ~15 min at 12 seeds). **A subGate is ON when its env var is
empty** — an experiment you do not ship must be deleted, not left gated. After pushing main, curl until the page serves the new
APP_VER, THEN `tools/supabase-deploy.js`, THEN livecheck.

## SUPERSEDED HANDOFF (CEO session_013xG9xA52ADmXDnyNU3TXDV, 2026-11-21, at v6.56)

**State:** live = **v6.56** on `main`, livecheck ALL PASS. Function `table` version 64 = `v6.56 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/intelligent-galileo-46nta8` == main.

**Shipped this thread — v6.56, the AI spends what it held** (five gates, CHANGELOG has every number):
SPXPIECE (0-defence resource piece pays for the next play: Garland/Blossom), SPXGLISTEN (`judge.weaponPumpOf`; Glisten before the
swing, and a weapon ranks on printed power + its +1{p} counters), SPXBOOTS (`gaNextPiece`, `nonAtkHeld`: Boots -> non-attack keeps the
point -> attack), SPXCROWN (`discardDrawPiece`: Carrion Crown's discard is free when the ally plays from the graveyard), SPXPOLARITY
(`effects.lifeNow` / `judge.lifeGainOf`: a life gain is played when its "instead" is true). Ladder vs gates off: **Gravy 30 -> 40,
Boltyn 23 -> 28, Viserai BW 18 -> 21**; 0 refusals/violations/stalls. Drill: test/gearpolicy.test.js.

**Measured and RULED OUT this thread (don't chase again):**
- **Glisten at the close of the opponent's turn:** equal to the start of his own turn (counters last to HIS end phase either way).
- **Holding Arcane Polarity until it is worth 4** (and out of the attack reaction window): 80 -> 64 of 384. It clogs hand AND arsenal.
- **Gravy deploys allies before hand attacks:** 165 -> 143 of 384.
- Arakni's ladder dip with SPXPIECE on (47 -> 38) is the field: her own seat A/B'd level (164 vs 163).

**NEXT, in order:**
1. **The attacking reaction window casts the cheapest instant as a "pump"** (`reaction()` in sparring.js, `rxAttack`): when NOT
   defending there is no `defendsNow`-style filter, so any legal instant goes (that is how Polarity was spent for 1). The defending
   side was fixed by QUEUE v4 H8. A narrow test (life gains only) measured negative because it also held the card; try a filter of
   "affects this link" (a judge reader, `pumpsNow`) as its own gate, A/B several heroes — expect it to matter for Briar/Viserai/BW.
2. **Compass of Sunken Depths** (Gravy): legal on 433 opposing turns, used 0 ("{t}: look at the top card"). The AI uses no info;
   only worth it if the look feeds Sharp's mask (view.js). Probably skip.
3. **Gravy's Timesnap Potion** 63 / 2 and **Jittery Bones** 69 / 8; Boltyn's **Flat Trackers** 53 / 5 (destroy: Agility token).
   Run `never.js <hero> 1` first — the probe is ~1 min a seed.
4. Viserai BW is still bottom (21): Runehold Release 157 / 23 (destroy: Runechant) and Runechant of Lust/Sloth at opp turn 0 / ~40 —
   the latter is the suspense shape (expect negative).
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

## HANDOFF ARCHIVE (CEO, 2026-11-15, at v6.35) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

### NEW THREAD: READ THIS BLOCK FIRST (written 2026-11-15 by CEO session_013xG9xBLTcXdm4N76msAF64)
- **State:** live = v6.35 on `main` (3e45fbe), livecheck ALL PASS (median 297 ms, p95 493). Function `table` version 24 =
  build `v6.35 · sage-v17`, stamped; `--check` OK. SQL 001-008 unchanged. No unreleased work.
- **v6.35 = THE USER'S SEVEN ANSWERS (2026-11-15), all RULINGS now:** (1) `FORFEIT_MS` = 7.5 minutes; (2) the clock is a
  CHESS CLOCK, on whoever must decide, NEVER paused ("I do expect it to be tricky") - `judge.waitingOn` and the stamp are
  UNCHANGED (engine truth: in the defend step the attacker holds priority until it passes, CR 7.3.3, then the defender);
  the attacker's button now reads "Pass — let <hero> block" so a polite attacker knows the table waits on that tap;
  (3) the 0-turn lobby forfeit stays; (4) short games count - honour system, "let chaos reign"; (5) a named phone may redeem a
  recovery code - "as much freedom as possible to start"; (6) ladder floor 3 / top 50 / last 10 stay; (7) the two liveranked
  test players and their one result were DELETED from the project (results 0, rated players 0 afterwards).
- **OPEN, the honest remainder of (2):** while the attacker has not tapped Pass, the defender's thinking burns the ATTACKER's
  clock. A true fix needs one of: the page passing for an attacker who has nothing but Pass (needs a legal-action
  enumerator; reveals "no instant in hand" by speed), or a CR-shaped declare-then-priority defend step in `judge.js`
  (engine + AI + wire change). Not built; told to the user.
- **ALSO OPEN:** Concede is offered only in the defend step and asks no confirmation (a misclick is a ranked loss); a real
  forfeit claim has never been waited out on live (offline only); `tools/serverpage.js` now derives its clock jumps from the limit.
- **HOW THIS THREAD WORKED:** inline, no subagents (small release). Scratch deps for `tools/serverpage.js`: the PAGE_DEPS
  list in `tools/page.js`'s header; playwright from `/opt/node-tools/node_modules`.
- **Supabase access / EVERY RELEASE / parked AI items / known limits:** unchanged, see the archived section just below.

## HANDOFF ARCHIVE (CEO, 2026-11-15, at v6.34) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

### NEW THREAD: READ THIS BLOCK FIRST (written 2026-11-14 by CEO session_013xG9xCQHaLR2DeWf3gSrzu)
- **State:** live = v6.34 on `main` (cd326b5), livecheck ALL PASS (push 40, fallback 0, median 293 ms, p95 395). Function
  `table` version 22 = build `v6.34 · sage-v17`, stamped; `--check` OK. SQL 001-008 all RUN on the project (re-running 004
  or 006 restores old function bodies: run 007 again after). No unreleased work. THE S4/S5 PLAN IS COMPLETE.
- **v6.34 = S5.3 SHIPPED** (`server/S5-LOG.md`, `docs/progress/v6.34.md`): public `{op:"ladder"}` (`008_ladder.sql`
  `ladder_get`, read-only): top 50 named players with >= 3 ranked games, rating desc / games / name; the caller's own line;
  last 10 results. Ladder screen from the first screen, the server table screen and the name sheet. No caching.
- **FULL RANKED GAME PROVEN ON LIVE** (`NODE_PATH=/opt/node-tools/node_modules node tools/liveranked.js --go`, ALL PASS,
  2026-11-15): two fresh players, ranked table, concession, 1216/1184 in `me`, both end screens, recent results, ladder
  floor. It LEFT on the project: players Lcmwh6nttgH / Lcmwh6nttgG (1 game each), one result row visible under "Latest
  games". Do not run it routinely (each run adds two players and a public result). Offered the user to delete them.
- **v6.33:** forfeit clock (ranked, claim-based, `FORFEIT_MS` 5 min, `judge.waitingOn`), close of a started ranked game =
  concession, recovery keeps a throwaway with a ranked footprint. **v6.32:** ranked tables, Elo 1200/K32 (`006`).
  **v6.31:** board names, 5-table cap, close.
- **STILL UNPROVEN ON LIVE:** a real 5-minute forfeit claim (offline only).
- **ASKED THE USER, UNANSWERED (defaults are what is built):** (1) forfeit limit 5 min? (2) pause the clock in the defend
  step? today it runs on the ATTACKER (CR 7.3.3, they must pass) — CEO recommends pausing; (3) a 0-turn lobby forfeit after
  both heroes are chosen — keep? (4) friends trading concessions — a minimum game length? (5) refuse a recovery redeem when
  the phone's own player already has a name? (6) ladder floor 3 / top 50 / last 10 — keep? (7) delete the two test players?
- **NEXT (no order given by the user yet):** act on the answers above; a live forfeit proof needs a clock override or a
  5-minute wait; the Concede button exists only in the defend step (found by liveranked) — worth a look; parked AI items.
- **Subagents hit the 5-hour limit silently (status failed):** work is committed step by step; resume with SendMessage after reset.
- **v6.30 = S4.3 SHIPPED** (`server/S4-LOG.md`, CHANGELOG, `docs/progress/v6.30.md`): ops `recovery-mint` (code shown once,
  15 chars / 74 bits, only its SHA-256 stored, 730 days, a new code retires the old) and `recovery-redeem` (the new phone's
  sign-in is re-pointed to the code's player in one transaction; its throwaway player is deleted; wrong/used/expired = one
  answer; 8 wrong tries per sign-in per hour = limited; refused while the throwaway is seated at a table the page lists).
  Name sheet has "Get a recovery code" / "I have a code". WIRE_V stays 40.
- **NEXT, in order:** S5 ranked
  (results/ratings written only by the function, Elo 1200, forfeit clock, leaderboard).
- **ASKED the user 2026-11-14, unanswered (default built = allowed):** a phone whose player already has a NAME and redeems a
  code gives that player up (name freed). Refuse instead?
- **KNOWN LIMITS:** the seated-throwaway check only knows the tables the page sends (a seat at an unlisted table is left
  with a deleted player); each livecheck run leaves one named player ("Lc…") on the project and uses 4 of the 30
  anonymous sign-ins per hour per address; a LOST refresh answer can still cost the session (now recoverable by code);
  two tabs of one browser are one player.
- **USER ANSWERS (2026-11-14, "Yes to all"), still standing:** recovery code is enough for the first ladder (no email/Google);
  cap 5 open tables per player; names unique; one player on two phones: last one wins.
- **HOW THIS THREAD WORKED (user asked: low context, cheaper Claudes do the work):** the CEO stays thin; ONE in-session
  `sonnet` subagent per feature with a self-contained brief (read CLAUDE.md + S4-LOG, commit after every step, offline only,
  no push/deploy, release prep included, factual report); the CEO re-runs npm test/scenes/fairness, reads the SQL, runs the
  SQL + deploys + stamps + pushes main + livecheck. Session branch fast-forwarded into `main`. The user is kind and brief.
- **Supabase access:** the access token lives ONLY in the environment's credential store for `api.supabase.com` (worked all
  session). Approved scope: this project only, the SQL files, the function `table`, the auth switch. Nothing else without asking.
- **EVERY RELEASE:** validate -> run any new SQL -> bundle + deploy `table` (folder variant, multipart, DEPLOY.md) +
  `--stamp` (commit the stamp) -> push main -> `NODE_PATH=/opt/node-tools/node_modules node tools/livecheck.js` -> CI
  `drills` green -> update this section.
- **Parked AI items:** Lyath (`experiments/lyath-*`, `lyath2-*`; lead = aura pumps unseen by `effPowerNow`). Unverified: the
  4x-throttled phone bound for Sharp after v6.24.

## HANDOFF ARCHIVE (CEO, 2026-11-14, at v6.29) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

### NEW THREAD: READ THIS BLOCK FIRST (written 2026-11-14 by CEO session_013xG9x96ShtY8zh3QNW5NzA)
- **State:** live = v6.29 on `main` (3662cce), livecheck ALL PASS (both phones signed in; push 42, fallback 0, median 287 ms,
  p95 404). Function `table` version 12 = build `v6.29 · sage-v17`, stamped; `supabase-bundle --check` OK. No unreleased work.
- **v6.29 = S4.1 + S4.2 SHIPPED** (`server/S4-LOG.md`, CHANGELOG, `docs/progress/v6.29.md`): anonymous sign-in is ON in the
  project; `002_players.sql` + `003_names.sql` are RUN; the page signs in lazily at a server table (`servertable.supabaseIdentity`,
  session kept under `who.id`); a seat belongs to its player; same player on a second phone takes the seat (old phone reads
  "taken"); player names via `{op:"me"}` (`whoAmI`/`setName`), UNIQUE on `referee.nameFold` (capitals, spaces, look-alikes);
  a name at a join is refused; the lobby shows both names. Sign-in failing = a casual table, as v6.28.
- **VERIFIED live:** `PATCH .../config/auth {"external_anonymous_users_enabled":true}`; `POST /auth/v1/signup {}`;
  `POST /auth/v1/token?grant_type=refresh_token` (bad token 400); `/auth/v1/user` (bad token 403); `identity_resolve` and
  `player_rename` through the function (two real anonymous players, look-alike name refused).
- **NEXT, in order:** S4.3 recovery code (`recovery` table + `recovery_use` exist in 002; needs: a function op that mints a
  code for the signed-in player and one that redeems it INTO the new phone's anonymous identity, a sheet on the page, livecheck
  covers reclaim) -> names on the board during the game (lobby only today) -> cap 5 open tables per player -> S5 ranked
  (results/ratings written only by the function, Elo 1200, forfeit clock, leaderboard).
- **KNOWN LIMITS (told to the user):** identity is per phone until S4.3; a LOST refresh answer can cost the session (Supabase
  rotates refresh tokens) = a new player; two tabs of one browser are one player (cannot hold both seats of a table);
  30 anonymous sign-ins per hour per address, no captcha.
- **USER ANSWERS (2026-11-14, "Yes to all"), still standing:** recovery code is enough for the first ladder (no email/Google);
  cap 5 open tables per player; names unique; one player on two phones: last one wins.
- **HOW THIS THREAD WORKED:** one session did the work inline (no subagents), commit after every step, branch
  `claude/inspiring-ritchie-630ocp` fast-forwarded into `main`. Scratch deps it needed: `@electric-sql/pglite` (sql-pglite),
  `deno` (rehearse), PAGE_DEPS with the exact versions in `tools/page.js`'s header. The user is kind and brief.
- **Supabase access:** the access token lives ONLY in the environment's credential store for `api.supabase.com` (worked all
  session). Approved scope: this project only, the SQL files, the function `table`, the auth switch above. Nothing else without asking.
- **EVERY RELEASE:** validate -> bundle + deploy `table` + `--stamp` (commit the stamp) -> push main ->
  `NODE_PATH=/opt/node-tools/node_modules node tools/livecheck.js` -> CI `drills` green -> update this section.
- **Parked AI items:** Lyath (`experiments/lyath-*`, `lyath2-*`; lead = aura pumps unseen by `effPowerNow`). Unverified: the
  4x-throttled phone bound for Sharp after v6.24.

## HANDOFF ARCHIVE (CEO, 2026-11-14, at v6.28) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

### NEW THREAD: READ THIS BLOCK FIRST (written 2026-11-14 by CEO session_013xG9xCPR11GYcDV7QGiWyX, which is ending)
- **State:** live = v6.28 on `main` (dc2ee48), CI green, livecheck ALL PASS. The hosted server table (Supabase)
  is OPEN to everyone and fast (user's two-phone test: "things happen in an instant now").
- **Unreleased work:** branch `claude/amazing-franklin-ycg51z` = main + 5 commits (S4.1 sign-in core, offline;
  `server/S4-LOG.md`). Start from that branch. `supabase-bundle --check` is STALE there by design.
- **USER ANSWERS (2026-11-14, "Yes to all"):** (1) ENABLE anonymous sign-in on the Supabase project — approved,
  NOT yet done (try Management API `PATCH /v1/projects/fokcpzplomjsraquaaid/config/auth`, UNVERIFIED field name;
  else ask the user to flip the dashboard toggle); (2) a recovery code is enough for the first ladder (no
  email/Google yet); (3) cap 5 open tables per player; (4) display names UNIQUE (case-folded); (5) one player on
  two phones: last one wins. Also confirmed earlier: no legal target -> unplayable (RULING 2026-11-13); the four
  independent-effect cards (Edict of Steel, Preserve Tradition, Pass Over, A Drop in the Ocean) were asked about
  and never contradicted.
- **NEXT, in order:** S4.2 (page signs in lazily when a server table is opened + display-name sheet; run
  `002_players.sql`; redeploy; verify `mkIdentify` against the real `/auth/v1/user`) -> S4.3 recovery code +
  livecheck covers reclaim -> table cap -> S5 ranked (results/ratings written only by the function, Elo 1200,
  forfeit clock, leaderboard). Plan details: the S4 bullets below and `server/S4-LOG.md`.
- **HOW THIS THREAD WORKED (user asked for low context + cheapest agents):** the CEO stays thin; every job goes
  to an in-session `sonnet` subagent (haiku for read-only scouting) with a self-contained brief, "commit after
  every step" (containers restart without warning; work in worktrees/branches survived every time), no push;
  the CEO reviews the report, fast-forwards `main`, runs livecheck, confirms CI. The two old Opus worker
  sessions were never woken. The user is kind and brief: ask at most a few plain questions, recommend an answer.
- **Supabase access:** project URL/key are public (below). The access token lives ONLY in the cloud
  environment's credential store for `api.supabase.com` (still saved as of this writing; the user may revoke
  it — then ask again through request_credential, never chat). Approved scope so far: this project only, the
  SQL files, the one function `table`, and now enabling anonymous sign-in. Nothing else without asking.
- **EVERY RELEASE:** validate -> push main -> re-bundle + redeploy `table` + `--stamp` when APP_VER/DATA_VER or
  a bundled file changed (the page and function must report the same build) ->
  `NODE_PATH=/opt/node-tools/node_modules node tools/livecheck.js` -> CI `drills` green -> update this section.
- **Parked AI items:** Lyath (two diagnoses filed: `experiments/lyath-*`, `lyath2-*`; lead = aura pumps unseen
  by `effPowerNow`). Unverified: the 4x-throttled phone bound for Sharp after v6.24.

- **Live: v6.28** (WIRE_V 40, DATA_VER sage-v17). Progress reports: `docs/progress/v6.27.md`, `v6.28.md`.
- **v6.28: THE SERVER TABLE IS OPEN TO EVERYONE** (user, 2026-11-14: "Go ahead and open it up"; project is
  unannounced). `SERVER_TABLE.on: true`; `?server=0` hides it on one phone. After every push run
  `NODE_PATH=/opt/node-tools/node_modules node tools/livecheck.js` (live page + function build + a real two-seat
  game in Chromium; the env now allows the live page and its CDNs). v6.28 livecheck: ALL PASS, 40/40 by push,
  median 284 ms, p95 561. NEXT: S4 sign-in (needs the user's OK to enable anonymous sign-ins in Supabase).
- **S4.1 BUILT, UNRELEASED** (session branch `claude/amazing-franklin-ycg51z`, ahead of main; `server/S4-LOG.md`):
  `referee.join` takes `identity:{token,name?}` via `deps.identify`; seat owners in the row (ROW_V 3, reads v2;
  casual rows stay v2, byte-identical to v6.28); takeover retires the old key; `validateName`; draft
  `server/supabase/002_players.sql` (PGlite ok, NOT run on the project); entry `mkIdentify` UNVERIFIED, undeployed.
  `supabase-bundle --check` reads STALE on that branch by design. Plan: S4.2 page signs in lazily + name sheet
  (needs anonymous sign-in ON) -> S4.3 recovery code -> S5 ranked (results/ratings written only by the function).
  ASKED 2026-11-14, unanswered: (1) enable anonymous sign-in? (2) recovery code enough, no email/Google?
  (3) cap 5 open tables per player? Open design: unique names? two phones of one player = last one wins.
- **CEO since 2026-11-13: `session_013xG9xCPR11GYcDV7QGiWyX`** (Fable; user asked for LOW CONTEXT and the cheapest
  agents: in-session haiku/sonnet subagents did v6.23; the two Opus workers were NOT woken, still standing by).
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** workers in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO; replay each ship/* branch onto main
  with cherry-pick (only the fix commits, never experiments/ commits), re-validate, CEO alone pushes main, confirm
  CI `drills`. Workers hit the 5-hour limit with NO report: get_session (status_bucket failed), nudge after reset.

**v6.16:** grantHold (`SPXGRANTPAY`, `judge.grantTakers` o.idlePick, key `grantHold`): a grant waits when no
swing it pumps can be paid for. Lost dagger grants 19→6; Arakni rule 12.33→13.00, Sharp 24.33→26.00 (3 seeds).
Ladder 0/0/0/0. CI green on main 53f7c7c (drills run 42534449390, live URL verified).
**v6.17:** grantBeforeSwing (`SPXWPNFIRST`): with only a weapon swing to follow, a grant that pumps it goes first.
Census 100→0 (Dorinthea 85). Dorinthea 18.00→19.00 (+1 every seed), Viserai 12.33→13.00, Arakni 13.00→13.67. Ladder 0/0/0.
**v6.18:** `parser.arsenalPutSource` + `test/arsenalsrc.test.js` + invariant COUNTERS-INTO-ARSENAL: no pool card moves
a permanent arena→arsenal (hand/deck only), so the counters-route item is CLOSED. No behaviour change. Ladder 0/0/0.
Sharp reaction search PARKED after pass 2 (`experiments/sharp-reactions-2.patch` 798f59e: Dor −1.00, Gravy −0.50 at 6 seeds).
**v6.19:** Line Crossers scoped re-pin (`pin-pool.js --only`; lifeTie reads "as (a|another) hero"); DATA_VER
sage-v16. NOT taken: Hyper Inflation yellow/blue power drift (decks play red only) — `pin-pool --check` says STALE
until a deliberate full re-pin. Ladder 0/0/0.
**CEO SUCCESSION:** session_013xG9xCnjwgSC6P9f3uUE9W hit the lineage-depth limit (8); the USER is starting a Fable
CEO thread from a fresh session. The new CEO tells both workers its id. Referee host: user asked which is cheapest —
answer Cloudflare Workers + DO (free plan, no pause; Supabase free projects pause after 7 idle days); awaiting confirm.

**v6.23:** full re-pin (38 records; no deck-played text/number moved; Hyper Inflation item CLOSED) + Silver Age
legality DERIVED from the pinned DB (`tools/silver-age.js`, drill in `test/formats.test.js`): 9 bans, Briar as
`kind: hero`, `benched` null (the DB has no bench field). Residual in DESKTOP-TASKS.md: fabtcg.com unread (403).
**H-LYATH-ATTACK DIAGNOSED, nothing shipped** (`experiments/lyath-attack-census.js`): 414/14,148 own-turn first
actions differ rule vs Sharp; gap is DIFFUSE (attack search ~+6 wins/seed, blocks ~+4). Largest single class
attack->attack ~+2.5/seed: rule ranks printed power then cost, Sharp picks cost-0 attacks with conditional
self-pumps (Mocking Blow +4 once booed). SPXNETPOW (power minus cost) PARKED: Lyath +0.83 @12 (t 2.1) but Bravo
-1.17 (t -2.9), Gravy -1.00; `experiments/lyath-netpow-NEGATIVE.patch`. NEXT IDEA (unbuilt): a judge reader for a
card's EFFECTIVE power now (conds live inline in `effects.execute`; needs a dry-run), ceiling ~+2.5/seed.
**v6.24:** effPower (`SPXEFFPOW` default ON, `effects.condMetNow` one body, `judge.effPowerNow`, key `effPower`):
hand attacks rank by the power they would have NOW (decidable-and-true self-pumps only; 22 of 38 cond entries
decided, 16 stay printed: pumped, reprise, discard6way, chargedPitch, pitch6, defLt, chainLinkGe, hasGa, pitchBlue).
Rule: Lyath +0.67 @24 (t 2.64); fai/bravo/viserai/iyslander/boltyn noise @24, blaze/briar noise @12; 7 heroes
byte-identical. Sharp @6: lyath +1.33 (t 1.58), no loss. Ladder 0/0/0. NOT RE-RUN: the 4x-throttled phone p95
(unthrottled 12-18 ms per searched decision; step cap untouched). Probes: `experiments/effpow-*`, `sharp-ab/`.
Lyath's remaining gap: activate-first (133 diffs) and free non-attack first (65) classes — undiagnosed.
**v6.25:** (i) RULING (user, 2026-11-13) no legal target -> unplayable; was already built at v6.00, gap closed for
Scuttle Toes' ability (`effects.playTargetWhy` untapAlly). ASKED, unanswered: confirm it covers Edict of Steel,
Preserve Tradition, Pass Over, A Drop in the Ocean (independent effects). (ii) SERVER S1: `server/referee.js`
`handle(request, deps)` — stateless, rehydrates the hub from a stored row per request, version check, per-seat
broadcast; fakes `test/helpers/serverfakes.js`; drill `test/serverref.test.js`; ~20 ms/action, cold 82-93 ms
(Node/Deno), row <= 77 KB; log `server/S1-LOG.md`. (iii) LEAK FIXED: uid-KEYED maps (`weaponUsed`, `counters`,
`hist.wpnHits`) are redacted in `view.js` `redactKeyed`; charge pending `picked` scrubbed in `referee.js`;
scanners now read uids inside KEYS. 210-pair sweep clean.
**SERVER = SUPABASE (user, 2026-11-13).** Project `https://fokcpzplomjsraquaaid.supabase.co`, publishable key
`sb_publishable_E-p8S8CA_F2C-RD25nLiuw_xPZttEAu` (both public). Host is on the env allowlist; auth health 200,
no functions deployed, anonymous sign-ins OFF. NEVER ask for the service-role key or an access token in chat
(request_credential or dashboard). PLAN: S2 page transport + "join a server table" vs the fake (no account
needed) -> S3 SQL migration + deploy + two-phone smoke + keep-alive ping (free projects pause ~7 idle days)
-> S4 anonymous sign-in, seat = auth.uid() -> S5 = H4 ranked. Supabase API details are UNVERIFIED (docs
unreachable; verify at S3). ASKED, unanswered: casual table first? paused-project fallback to the direct
table OK? deploy via this env (needs api.supabase.com + token) or the user's dashboard?
**v6.26 — THE SERVER TABLE IS DEPLOYED (2026-11-14), behind a tester's door.** Supabase function `table`
(verify_jwt off; folder bundle 25 files/3.5 MB; health `GET /functions/v1/table` reports the build) + SQL
`public.tables`/`table_put` (RLS forced, 0 policies; rows idle > 48 h deleted on create). Page: `engine/servertable.js`,
`window.SERVER_TABLE.on` false; `?server=1` opts a phone in (`?server=0` forgets). Per-seat public channels with
derived names + HMAC seal over CANONICAL JSON (Realtime re-sorts keys). Live: median ~190 ms, p95 ~440 ms, cold ~530 ms.
Keep-alive: `.github/workflows/keepalive.yml`. Logs: `server/S3-DEPLOY-LOG.md`, `server/supabase/DEPLOY.md`;
repeatable live drill `tools/supabase-live.js`. Also fixed: the page never registered the card DB with the judge
(`DawnJudge.setDb`) so its own replay could not find tokens.
- **EVERY RELEASE: re-bundle + redeploy + `--stamp`** (CLAUDE.md Release). Needs a Supabase access token in the
  env credential store for `api.supabase.com` (user may have revoked it after v6.26: ask via request_credential,
  never chat). Until redeployed, the server table's handshake refuses.
- **v6.27 (2026-11-14):** the user's two-phone test WORKED but moves took up to ~5 s to reach the other phone.
  Cause: `servertable.loadSupabase` asked the PROJECT address for supabase-js, so no browser ever got a push
  (drills injected the library). Fixed + 2 s fallback heal while push is down; real page in Chromium vs live:
  push 234 ms median, p95 475. Function v7 = build v6.27, stamped. `server/PERF-LOG.md`. UNEXPLAINED: user saw
  <=5 s where the bug measured ~20 s. ASKED the user to re-test.
- **RE-TEST PASSED (user, 2026-11-14, v6.27):** "Like night and day ... things happen in an instant now." A real
  two-phone server game works and is fast. ANSWERED: opened in v6.28.
- **(superseded) two-phone test address:** `https://dawnblade-ai.github.io/dawnblade-ai/?server=1`
  (UNVERIFIED: a real phone browser's websocket + the jsdelivr supabase-js path). If it passes: flip `on: true`.
- **NEXT:** S4 anonymous sign-in (currently OFF in the project), seat = auth.uid(), private channels; then H4 ranked.
**H-LYATH2 DIAGNOSED, PARKED** (`experiments/lyath2-NOTES.md`): Sharp's pre-attack plays are all Instants or
the hero ability. Ceilings @12: free instant first +1.83, hero ability first +1.17. Blanket rules lose (always
hero ability first -2.17). `judge.instantFirst` (SPXINSTFIRST, dry-run + effPowerNow) faded: +0.92 @12, +0.58
@24, +0.18 @72 (t 1.09) -> NOT shipped (`experiments/lyath2-instantfirst-ship-OFF.patch`). LEAD: Suspense is an
aura pumping the first attack each turn; effPowerNow cannot see aura pumps.

**CLOSED / PARKED (v6.16 wave):**
- **H-OVERBLOCK** CLOSED, not a misplay: filter −1.83 (t −3.19); Sharp price SPXOBPRICE 1/2/4 → +0.00/−0.17/−1.17.
  Patches `experiments/spxoverblock.patch`, `spxobprice.patch`.
- **H-SHIELD** PARKED: SPXSHIELD2 (hold only at the attacker's last link at an ally; `judge.linkLastAtAlly`) at 12
  seeds split rule 6.50→5.92 (t≈−2.2) vs Sharp 7.92→8.42 (t≈+1.7). Patch `experiments/spxshield2.patch` (982bc26
  on ship/s-items-counters-scout). Own-turn casts feed Gravy's watery-grave engine; go-again ally links fire 20/22.

**IN FLIGHT (2026-11-10):**
- **H-GRANTSWING-LYATH FIXED in v6.20:** `judge.grantedSwings` counts a grant only when no hand/arsenal attack could take
  it. Lyath 8.00=8.00 (12 seeds 7.33→7.42); Arakni/Dorinthea gains hold; 12 heroes byte-identical.
- **SPX GATE AUDIT CLEAN** (RXFIT, GRANTPAY, WPNFIRST, IDLE, PAY, SOAK, LOOK; own seat, rule, all 15, 3 seeds): no
  resolved loss; Blaze/SOAK −1 at 3 seeds → −0.17 (t≈−0.5) at 12 = noise. SPXLABOARD all-hero audit (Sharp seat): gains lyath +3,
  enigma +3, blaze +1.67, bravo +1.33, boltyn +1, iyslander +0.67; fai/dash/briar flat; arakni noise (−0.25 @12);
  AZALEA FIXED in v6.22: foe-side debuff tokens carry `madeBy` and count for the maker (Azalea 23.67→24.08 @12;
  Gravy/Viserai gains hold). WIRE_V 40.
  `session_013xG9xAMN9v4UxqgJGzXBSH` STANDING BY.
- **H-BOARD SHIPPED v6.21** (`SPXLABOARD`, key laBoard): Sharp's laEval prices permanents by printed numbers. Gravy
  7.75→13.25 /28 (t 4.89, 12 seeds), Viserai 23.17→25.42, Kayo +1, Dorinthea +0.67; phone p95 ≤103 ms. bW tuning:
  KEEP 1 (0.5 = same; 2 loses: Gravy −3.17, Viserai −1.67 at 6 seeds). Census #3 stays parked (hidden-info gamble).
  Lyath RULE walls PARKED (SPXFODDER, `experiments/spxfodder.patch` 13e6e97: −2.33 at 3 seeds both variants; Lyath's
  halved {p}/{d} make the hand look like threats; Sharp's block edge needs its action search). Lyath's
  defender buff PARKED (SPXDEFBUFF, `experiments/spxdefbuff.patch` 10f4d34: −2.67 / −1.00 at 3 seeds; the own-turn
  Might rider is worth {r}{r}). Lyath's Steady gap is attack play, not walls or the buff.
  `session_013xG9xCgDniyTy1T4jVmNfK`: Azalea fixed (v6.22); STANDING BY for the server deploy.
- Census also: Lyath's gap is POLICY (rule 9/84 vs Sharp 41/84); Gravy's is mostly deck. Rare and parked: Sharp dies to a
  go-again follow-up after relying on a reaction (4/1,260).
- Wins/84 at v6.18 (Sharp seat vs the 14 others): briar 83, bravo 76, dorinthea 76, kayo 75, dash 74, arakni 72, azalea 72,
  iyslander 69, viserai 69, fai 64, enigma 62, blaze 58, boltyn 57, lyath 41, gravy 28.
- **LESSON:** a policy gate must be A/B'd own-seat on EVERY hero it can fire for, not just the target heroes.

**WAITING ON THE USER (asked 2026-11-08, re-asked at v6.15 and v6.16):** (1) server for the referee: Cloudflare
Workers+DO (recommended), Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until
they answer. (2) a real two-phone (and judge) game — DESKTOP-TASKS.md. If they report, act on it first.

**NEXT:** the server deploy (a WebSocket URL + "join a server table"), then **H4 · ranked** (HIDDEN-HANDS.md
§6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** parked: sudden death · carried UNRESOLVED: Blaze soak (shipped because it corrects the call).

## HANDOFF ARCHIVE (CEO, 2026-11-08, at v6.15) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.15** (WIRE_V 39). Progress reports: `docs/progress/v6.14.md`, `v6.15.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** unchanged (workers in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO, replay each ship/* branch
  onto main, re-validate, CEO alone pushes main, confirm CI `drills`). Workers hit the 5-hour limit with NO
  report: get_session (status_bucket failed) and nudge after the reset.

**v6.15:** grantSwing (`SPXGRANTSWING`, `judge.grantedSwings`, key `grantSwing`): a weapon a pending grant
pumps ranks at its pumped power. H-DAGGER: lost dagger grants 34/38 → 19/39; Arakni rule 11.67→12.67, Sharp
23.00→24.33; Dorinthea 16.67→18.00 (3 seeds). Ladder 0/0/0/0.

**AI OPEN:**
- **H-OVERBLOCK** CLOSED, measured not a misplay: filter −1.83 (t −3.19); Sharp price SPXOBPRICE 1/2/4 →
  +0.00 / −0.17 / −1.17 (t −2.13) at 12 seeds. Patches `experiments/spxoverblock.patch`, `spxobprice.patch`.
- **SHARP REACTIONS** (ASSIGNED, H3 author): extend Sharp's search into reaction windows (H-SHIELD's real fix).
- **H-SHIELD** Gravy's Throw Caution on ally attacks: PARKED. SPXSHIELD lost wins (own-turn casts feed his
  watery-grave engine; ally links with go again fire 20/22). SPXSHIELD2 (hold only at the attacker's LAST link
  at an ally; `judge.linkLastAtAlly`, key rxAllyLastHold) at 12 seeds: rule 6.50→5.92 (t≈−2.2), Sharp
  7.92→8.42 (t≈+1.7). Opposite directions, not shipped; patch `experiments/spxshield2.patch` (982bc26 on
  ship/s-items-counters-scout). Real fix = Sharp searching reaction windows (bigger item).
- **H-DAGGER residue:** 19 grants still lost, 0 of them correct trades (Up Sticks played with no affordable swing to
  follow; 7 turns made no attack after it). ASSIGNED to the AI worker.
- **UNRESOLVED (carried):** Blaze soak A/B 12 seeds (8.50→8.25, t≈−0.8), shipped because it corrects the call.

**WAITING ON THE USER (asked 2026-11-08, re-asked at v6.15):** (1) server for the referee: Cloudflare
Workers+DO (recommended), Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until
they answer. (2) a real two-phone (and judge) game — DESKTOP-TASKS.md. If they report, act on it first.

**WORKERS (both report to the current CEO):**
- CEO since 2026-11-08 (after v6.15): `session_013xG9xCnjwgSC6P9f3uUE9W`.
- `session_013xG9xCgDniyTy1T4jVmNfK` (Opus, H3 author): H-OVERBLOCK closed; ASSIGNED Sharp reaction-window
  search; first in line for the server deploy.
- `session_013xG9xAMN9v4UxqgJGzXBSH` (Opus, AI, pushes ONLY `ship/s-items-counters-scout`): ASSIGNED H-SHIELD
  re-think DONE (parked); now ASSIGNED the H-DAGGER residue.

**NEXT:** the server deploy (a WebSocket URL + "join a server table"), then **H4 · ranked** (HIDDEN-HANDS.md
§6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** a board→arsenal move would keep counters (no route today) · Line Crossers re-pin ·
parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-08, at v6.14) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.14** (WIRE_V 39). Progress reports: `docs/progress/v6.13.md`, `v6.14.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** unchanged from the archive below (workers in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO,
  replay each ship/* branch onto main, re-validate, CEO alone pushes main, confirm CI `drills`). Workers hit the
  5-hour limit with NO report: get_session (status_bucket failed) and nudge after the reset.

**v6.14:** rxFit (`SPXRXFIT`, key `rxFit`): defending, the reaction that alone covers the leak goes first.
Enigma rule 13.67→14.50 (6 seeds, t≈3.5), Sharp noise. FEED-7 CLOSED: Bravo's Carapace order was already right
since v5.99; `test/payorder.test.js` pins it on both boards.

**AI OPEN (from the v6.14 census, Sharp, 84 games/hero):**
- **H-SHIELD** Gravy's Throw Caution: 14 of 20 unused shields were cast at attacks on his ALLIES (CR 7.3.2a).
  A hold (SPXSHIELD, linkAtAlly + own-turn self-shield) cut unused 20→1 but lost wins at 12 seeds (rule
  6.25→5.50, t≈−1.7; ally-only 6.25→5.75). Not shipped. Patch in worker session_013xG9xAMN9v4UxqgJGzXBSH's
  scratchpad. Suspects: a shield still catches a later hero hit; Pirate-card synergies.
- **H-DAGGER** Arakni: Up Sticks and Run's +4 dagger grant lost when Danger Digits throws the dagger (51/38/8).
- **H-OVERBLOCK** Enigma: block-step planning blocks a hand card, then casts a reaction that alone covered it.
- Probe artefacts, not misplays: Lyath/Enigma wards as "grantExpired", Gravy resFizzle, Blaze Absorb rider.
- **UNRESOLVED (carried):** Blaze soak A/B 12 seeds (8.50→8.25, t≈−0.8), shipped because it corrects the call.

**WAITING ON THE USER (asked 2026-11-08):** (1) server for the referee: Cloudflare Workers+DO (recommended),
Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until they answer. (2) a real
two-phone (and judge) game — DESKTOP-TASKS.md, never tested on real PeerJS. If they report, act on it first.

**WORKERS (both report to the current CEO):**
- `session_013xG9xCgDniyTy1T4jVmNfK` (Opus, H3 author): IDLE, standing by for the server deploy.
- `session_013xG9xAMN9v4UxqgJGzXBSH` (Opus, AI, pushes ONLY `ship/s-items-counters-scout`): assigned
  H-DAGGER at v6.14; merges main (dc44922) in first.

**NEXT:** the server deploy (a WebSocket URL + "join a server table"), then **H4 · ranked** (HIDDEN-HANDS.md
§6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** a board→arsenal move would keep counters (no route today) · Line Crossers re-pin ·
parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-08, at v6.13) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.13** (WIRE_V 39). Progress reports: `docs/progress/v6.12.md`, `v6.13.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** workers as cloud sessions in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO at once, Sonnet
  mechanical / Opus rules-AI-design; workers push `ship/*` and report under 30 lines via send_message. The CEO
  **replays each branch onto current main** (cherry-pick; regenerate CR-INDEX.md on conflict with
  `npm run crindex`, never hand-merge it), re-validates there (suite fail 0 / skipped 5, scenes, fairness,
  babel if index.html's babel blocks moved, `tools/page.js` for UI, `TWOPHONE_SEED=N node tools/twophone.js`
  + `... judge` for table work, `tools/serverrun.js` DENO=<bin> for referee work, the 630-game ladder), is the
  only one who pushes main, and confirms CI (`drills`). Page deps + deno go in a scratch dir (tools/page.js
  header; `npm install --prefix <dir> deno`). **WIRE_V:** the second branch to ship takes the next number.
  **Workers hit the 5-hour usage limit and a limit stop sends NO report.** Check idle workers with
  get_session (status_bucket failed) and nudge them. Tell them to push after every green fix.
  **Never instruct a worker to force-push** (the auto-mode classifier blocks it): have it merge main in.

**v6.13:** FEED-7 play-line order (Big Bertha, Oasis Respite; `test/feedorder.test.js`) and one SPX gate per
AI misplay fix (SPXPAY, SPXIDLE, SPXSOAK, SPXLOOK inside SPXFIX). Dorinthea's v6.10 jump is ALL the Bolters fix.
**UNRESOLVED (carried):** Blaze soak A/B at 12 seeds (8.50→8.25, t≈−0.8), shipped because it corrects the call.

**WAITING ON THE USER (asked 2026-11-08):** (1) server for the referee: Cloudflare Workers+DO (recommended),
Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until they answer. (2) a real
two-phone (and judge) game — DESKTOP-TASKS.md, never tested on real PeerJS. If they report, act on it first.

**WORKERS IN FLIGHT (both assigned 2026-11-08 ~15:00Z by CEO session_013xG9xAQUh8vzsEbNZBXUNs):**
- `session_013xG9xAMN9v4UxqgJGzXBSH` (Opus, AI, may push ONLY `ship/s-items-counters-scout`): misplay census
  of the AI hero for Fai, Enigma, Arakni, Blaze, Gravy, Lyath; fix the top one or two via judge readers, each
  its own SPX gate + CALL_WHY key; A/B own seat 3 seeds (6–12 if unresolved), ladder. Merges main in first.
- `session_013xG9xCgDniyTy1T4jVmNfK` (Opus, H3 author): FEED-7's Bravo case ("paid 1 and tapped Magmatic
  Carapace" prints before the pitch, pay-sheet path) on `ship/feed-order-bravo` from cace5fc; drill both
  boards; ladder identical. Reuse it for the server deploy once a provider is chosen.

**NEXT:** the server deploy (a WebSocket URL + "join a server table"), then **H4 · ranked** (HIDDEN-HANDS.md
§6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** a board→arsenal move would keep counters (no route today) · Line Crossers re-pin ·
parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-08, at v6.12) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.12** (WIRE_V 39). Progress reports: `docs/progress/v6.11.md` (v6.10–6.11), `v6.12.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** workers as cloud sessions in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO at once, Sonnet
  mechanical / Opus rules-AI-design; workers push `ship/*` and report under 30 lines via send_message. The CEO
  **replays each branch onto current main** (branches are often cut from an older main), re-validates there
  (suite fail 0 / skipped 5, scenes, fairness, babel if index.html's babel blocks moved, `tools/page.js` for
  UI, `TWOPHONE_SEED=N node tools/twophone.js` + `... judge` for table work, `tools/serverrun.js` DENO=<bin>
  for referee work, the 630-game ladder), is the only one who pushes main, and confirms CI (`drills`).
  Page deps + deno go in a scratch dir (tools/page.js header; `npm install --prefix <dir> deno`).
  **WIRE_V:** two branches may bump it to the same number; the second to ship takes the next number.
  **Workers hit the 5-hour usage limit and a limit stop sends NO report.** Check idle workers with
  get_session (status_bucket failed) and nudge them. Tell them to push after every green fix.
  The AI worker may push ONLY to `ship/s-items-counters-scout` (its designated branch).

**v6.10:** six carried AI misplays fixed (judge readers `landsNothing`, `gaAbilityRedundant`/`linkGoesAgain`,
`payBuysGoAgain`, `soakPolicy` card price; gates SPXFIX/SPXSOAK). **UNRESOLVED:** Blaze soak A/B at 12 seeds
(8.50→8.25, t≈−0.8), shipped because it corrects the call. **v6.11:** hand reveals public (`_kh`). **v6.12:** `judge.takerPlays` (boots' taker), `judge.lookChoice` (SPXLOOK).

**WAITING ON THE USER (asked 2026-11-08):** (1) server for the referee: Cloudflare Workers+DO (recommended),
Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until they answer. (2) a real
two-phone (and judge) game — DESKTOP-TASKS.md, never tested on real PeerJS. If they report, act on it first.

**WORKERS IN FLIGHT:**
- `session_013xG9xAMN9v4UxqgJGzXBSH` (Opus, AI): idle. **TO SHIP:** `d701b61` on `ship/s-items-counters-scout`
  (one gate per fix: SPXPAY, SPXIDLE beside SPXSOAK/SPXLOOK, all inside SPXFIX; default unchanged). Replay
  onto main, suite + ladder, push (no APP_VER bump needed). Dorinthea's 11.67→17.33 is ALL the Bolters fix
  (per-seed [9,13,13]→[18,17,17], identical with only SPXPAY on). Free for the next AI item.
- `session_013xG9xCgDniyTy1T4jVmNfK` (Opus, H3 author): idle. **TO SHIP:** `ship/feed-order` @ `fb4b61e` (from
  900e2f1): FEED-7 play-line order, effects.execute only (Big Bertha's boost line + trigger now after the
  declaration line via `boostAfter`; Oasis Respite's play line before its riders). Drill
  `test/feedorder.test.js` (5, sabotaged). Worker's run: suite 0 fail/5 skipped, page.js 78/78, ladder
  identical to baseline. Replay onto main, re-validate (incl. page.js and twophone), ship as v6.13.
  Open from FEED-7: Bravo's "paid 1 and tapped Magmatic Carapace" prints before the pitch (pay-sheet path) —
  offer it to this worker. Reuse it for the server deploy once a provider is chosen.

**NEXT:** the server deploy (a WebSocket URL + "join a server table"), then **H4 · ranked** (HIDDEN-HANDS.md
§6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** a board→arsenal move would keep counters (no route today) · trainer QA for Fai,
Enigma, Arakni, Blaze, Gravy, Lyath · Line Crossers re-pin · parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-08, at v6.09) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.09** (release `b6a5529`; then `607c7fc` seeded/strict page drives; report `b579ca6`).
  Progress report: `docs/progress/v6.09.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** workers as cloud sessions in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO at once, Sonnet
  mechanical / Opus rules-AI-design; workers push `ship/*` and report under 30 lines via send_message; the CEO
  re-validates on the MERGED tree (suite fail 0 / skipped 5, scenes, fairness, babel, `tools/page.js` screens,
  `tools/twophone.js` + `tools/twophone.js judge` with `TWOPHONE_SEED` for table work, `tools/serverrun.js`
  with DENO=<binary> for referee work, the 630-game ladder), is the only one who pushes main, confirms CI.
  Page deps + deno install into a scratch dir (tools/page.js header; `npm install --prefix <dir> deno`).
  **Workers hit the 5-hour usage limit and a limit stop sends NO report** — check idle workers with
  get_session (status_bucket failed) and nudge them; tell them to push after every green fix.

**H3 SHIPPED (v6.08–v6.09):** judge mode (`engine/hub.js`, LOBBY_V 3: a third browser holds the deck, both
phones blind, seat keys, seed from all three); `net.refereeHost` serves N seats; host/judge save every commit;
`net.wsAdapter` + Workers-shaped isolate (`test/helpers/isolate.js`) + Deno prove the referee server-side.
`test/helpers/blind.js` is THE blindness check (names every legitimate grant: `_kb _kt _kh`, Scout's look,
both-seat reveals); twophone fails hard on it after every action. v6.08: counters reset on leaving the arena
(`game.resetLeavers`), Scout the Periphery reads the target's deck (WIRE_V 37).

**WAITING ON THE USER (asked 2026-11-08):** (1) server for the referee: Cloudflare Workers+DO (CEO's
recommendation), Supabase Edge (also H4 accounts), or neither — needs an account; build nothing until they
answer. (2) a real two-phone (and judge) game — DESKTOP-TASKS.md, never tested on real PeerJS.

**WORKERS IN FLIGHT:**
- `session_013xG9xAMN9v4UxqgJGzXBSH` (Opus) — the six carried AI misplays (Refraction Bolters go-again, soak
  pitching, Bolt'n Boots on an arrow with go again, Gravy's boots taker, Enigma Uphold, Frost Spike) on
  `ship/ai-misplays`, each measured per CLAUDE.md. It hit the usage limit once with nothing pushed; resumed.
- `session_013xG9xCgDniyTy1T4jVmNfK` (Opus, H3 author) — standing by; reuse it for the server deploy.

**NEXT:** the server deploy once a provider is chosen (a WebSocket URL + a "join a server table" button), then
**H4 · ranked** (HIDDEN-HANDS.md §6: accounts, Elo, result authority, forfeit clocks).

**SMALLER OPEN ITEMS:** hand-reveal variants beyond foeReveal/fusion (clash, Strongest Survive…) not marked
known (stay hidden, the safe side) · Scout's AI choice is always the opponent's deck (not weighed) · a
board→arsenal move would keep counters (no route today) · play-line ORDER in the feed (Big Bertha / Oasis) ·
trainer QA for Fai, Enigma, Arakni, Blaze, Gravy, Lyath · Line Crossers re-pin · parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-07, at v6.07) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.07** (main `843053b`; report `beec9cf`). Progress report: `docs/progress/v6.07.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** workers as cloud sessions in env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO at once, Sonnet
  mechanical / Opus rules-AI-design; workers push `ship/*` and report under 30 lines via send_message; the CEO
  re-validates on the MERGED tree (suite fail 0 / skipped 5, scenes, fairness, babel, `tools/page.js` screens
  + FAILs, `tools/twophone.js` for table work, the 630-game ladder), is the only one who pushes main, then
  confirms CI. **Loop any new multi-game drill (≥10x) before trusting it** (v6.07's candidate flaked 1 in 2).
  The account's 5-hour usage limit can stop a worker: tell workers to push each increment as soon as it is green.

**H2 SHIPPED (v6.03–v6.07):** sha256 + sealed throw (LOBBY_V 2); `engine/referee.js` host authority; the
two-phone table runs through it (guest holds only its view, seed commit-reveal, pause/persist/resume/rejoin,
post-game reveal + Verify this game); honest "host's phone holds the deck" line; AI table filters feed by
`feedTo`; known top `_kt` / known in hand `_kh` (game.js KNOWN_MARKS). WIRE_V 36.
**RULINGS (user, 2026-11-07), now in view.SWITCHES:** SOUL_PUBLIC true, OWNER_SEES_INTIMIDATED true,
PITCH_ORDER_PUBLIC false. Soul public moved Azalea's Sharp −0.25/14 over 12 seeds (all vs Boltyn).

**NOT YET TESTED:** two real phones over real PeerJS (every check used a stubbed network). Worth a
DESKTOP-TASKS.md entry or asking the user to play one game across two phones.

**NEXT — H3 · neutral referee (M–L, 2–3 sessions):** the same `referee.js` in a third browser (judge mode
for a store table) and proven server-side behind `net.wsAdapter`. Scope and drills: HIDDEN-HANDS.md §6.
Then H4 (ranked: accounts, Elo, result authority).

**SMALLER OPEN ITEMS:** NEW: counters bag outlives its card leaving the arena (Malefic Incantation bounced
to hand may re-enter with stale counters — S-item) · hand-reveal variants beyond foeReveal/fusion (clash,
Strongest Survive…) are not marked known (stay hidden, the safe side) · Scout the Periphery reads "target
hero's deck" but the engine looks at the actor's own deck (S-item, rules). CARRIED: six AI misplays (Refraction
Bolters go-again, soak pitching, Bolt'n Boots on an arrow with go again, Gravy's boots taker, Enigma Uphold,
Frost Spike) · play-line ORDER in the feed (Big Bertha / Oasis) · trainer QA for Fai, Enigma, Arakni, Blaze,
Gravy, Lyath · Line Crossers re-pin · parked: sudden death. RESOLVED this thread: page.js screen count (AI
table now seeded in drives; 73/73) and the 4 old layout FAILs (absent on every v6.03–v6.07 run).

## HANDOFF ARCHIVE (CEO, 2026-11-07, at v6.02) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.02** (main `501bc4f`, Hidden hands H1). Progress report: `docs/progress/v6.02.md`.
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
- **HOW TO WORK:** unchanged from the v6.01 handoff below (workers as cloud sessions in
  env_011rwpp2MyBTt3cEsZKDoVGk, at most TWO at once, Sonnet mechanical / Opus rules-AI-design, workers push
  `ship/*` and report under 30 lines via send_message, the CEO re-validates on the merged tree, is the only
  one who pushes main, then confirms CI test + deploy). **Count page.js screens, not just FAILs**
  (v6.02: 72 vs 73 — an opportunistic check dropped out when the AI's path shifted).

**H1 SHIPPED (v6.02):** `engine/view.js` on the page; `view(state, seat)`; `CARRIERS` census; own deck as
composition (`_unordered`), foe `unseen`/`unseenGear`; known slots `_kb` (`judge.clearKnown`); laMask =
`determinize(view)`; per-seat `revealed._to` + `feedTo` game key; WIRE_V 34. Drills: `test/view.test.js`.

**NEXT — H2 (L), FIRST SHIPPABLE:** `engine/referee.js` run by the host; guest gets views + per-seat commits;
WIRE_V 35; slot handles for P3; desync canary on view hashes; seed + throw commit-reveal (pure-JS SHA-256);
post-game seed/log reveal with "verify this game" replay; UI filters the feed by `feedTo`; honest UI line
"host holds the deck". Scope and drills: HIDDEN-HANDS.md §6 (on main since v6.02). One Opus worker.
**H1 leftovers to fold into H2:** a known slot for a revealed top card (the table never clears `revealed`),
a card a reveal showed in a hand, Brain Freeze's hand-to-top.

**RULINGS (user, 2026-11-07) — the three view questions are ANSWERED:** SOUL_PUBLIC = true ("Yes"), OWNER_SEES_INTIMIDATED = true ("Yes"), PITCH_ORDER_PUBLIC = false ("No"). Being built by the H2 worker (session_013xG9xCX29A7TysLXVsSQNC) as `ship/h2-rulings` → v6.03, measured (SOUL_PUBLIC moves Azalea's Sharp), then H2 continues on top.

**SMALLER OPEN ITEMS:** NEW: Scout the Periphery reads "target hero's deck" but the engine looks at the
actor's own deck (S-item, rules) · Azalea Sharp −0.89 over 9 seeds vs v6.01 (t −1.5, unresolved; all from
the hidden soul) · page.js: 4 pre-existing layout FAILs (jump rows' hit areas 42 < 44, a crowded table action
bar) and the table skip-hit-area check is path-dependent — make it deterministic. CARRIED: six AI misplays
(Refraction Bolters go-again, soak pitching, Bolt'n Boots on an arrow with go again, Gravy's boots taker,
Enigma Uphold, Frost Spike) · play-line ORDER in the feed (Big Bertha / Oasis) · trainer QA for Fai, Enigma,
Arakni, Blaze, Gravy, Lyath · Line Crossers re-pin · parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-07, at v6.01) — superseded by the section above

**Keep this section SHORT (under ~50 lines).** History lives in the archived handoffs below, CHANGELOG.md
and `docs/progress/` on main. Do not start a root handoff file.

- **Live: v6.01** (main `5beae0e`). Progress report: `docs/progress/v6.01.md` (covers v5.73 -> v6.01).
- **MISSION (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and
  judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.
- **CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread."
  Each shipped release wave -> `docs/progress/vX.YY.md` on main + a fresh CEO session from this handoff;
  the old CEO stands down.
- **HOW TO WORK (lessons paid for):** the CEO stays small and dispatches workers as cloud sessions
  (`create_session`, `environment_id` env_011rwpp2MyBTt3cEsZKDoVGk = the `dawnblade-ai` environment,
  which can read rules.fabtcg.com). **At most two workers at once** (five Opus workers spent the weekly
  usage limit in a day once and froze work for four days). Sonnet for mechanical shippers, Opus for
  rules, AI and design. Workers push `ship/*` / `research/*` / `findings/*` branches and report in
  under 30 lines via send_message; the CEO renumbers if needed (APP_VER + CHANGELOG per commit),
  re-validates on the merged tree (suite, scenes, fairness, babel, `tools/page.js`, ladder; plus
  `SPXLA=all` for AI changes) and pushes main. Then confirm CI (test + deploy jobs) green.
- **RULINGS 2026-11-07:** coin = vs AI forever, rock-paper-scissors = ranked ladder · hidden hands is
  a must · a card that needs a target needs a legal one (shipped v6.00).

**NEXT — HIDDEN HANDS (the big project).** Design: `research/hidden-hands` -> `HIDDEN-HANDS.md`,
`engine/view.js` (spike), `test/view.test.js`, `tools/hidden-census.js`, `tools/hidden-spike.js`.
One `engine/referee.js` holds the full state and sends each seat `view(state, seat)` + reveals; judge
stays the one rules body. Spike: 13,231/13,231 actions legal from the actor's own view; 5.8% of steps
need a mid-resolution reveal; 2.2% can't be observer-validated (affordability before pitch).
Leaks to close: game.rng in shared state (future draws computable), uids name cards (decklist index),
the lobby throw is sent in the clear, Compass's private look sits in shared `revealed`.
Census: 117 printings / 87 names touch hidden info, 13 protocol cases (hardest: random pick from a
hidden hand, Flamecall Awakening search+shuffle, legality that reads a hidden hand, Clash, boost).
- **H1 (M):** real `view()` + card-carrier census + scramble drill; laMask = determinize(view); per-seat
  feed and `revealed`.  **H2 (L) FIRST SHIPPABLE:** host-as-referee, WIRE_V 34, seed + throw
  commit-reveal, post-game replay verify; guest sees nothing hidden (host still can — say so in the UI).
  **H3 (M-L):** neutral referee (third device / free-tier server).  **H4 (L):** ranked Elo ladder.
- **QUESTIONS FOR THE USER (asked in docs/progress/v6.01.md):** is the soul public (charge)? may the
  owner look at their face-down intimidated card? is the order of pitched cards on the deck bottom known
  to the opponent? Do not decide without a verbatim CR quote or the user's answer.

**SMALLER OPEN ITEMS:** six AI misplays with causes (Refraction Bolters go-again, soak pitching, Bolt'n
Boots on an arrow with go again, Gravy's boots taker, Enigma Uphold, Frost Spike) · play-line ORDER in the
feed (Big Bertha before the boost banish; Oasis +1 life before the play line) · trainer QA not yet
covering Fai, Enigma, Arakni, Blaze, Gravy, Lyath · Line Crossers upstream rewording waits for a
deliberate re-pin · parked: sudden death.

## HANDOFF ARCHIVE (CEO, 2026-11-02..07, v5.73 -> v6.01) — superseded by the section above

**Keep this section SHORT (under ~50 lines): current state, decisions, who is doing what, next.**
History goes in the archived handoffs below it and in CHANGELOG.md. Do not start a root handoff file.

- **Live: v5.99** (`841f322`). Session start was v5.73 (`218a5fe`). Shipped 2026-11-02: v5.74 pinned pool ·
  v5.75 R8 draw · v5.76 P0 trainer block crash · v5.77 lookahead search on the AI hero (+3.06 of 28,
  t 11.1, 0/0/0; phone p95 96 ms) · v5.78 Sharp/Steady · v5.79 table results/copy · v5.80 layout + 44px
  hit areas · v5.81 feed/voice · v5.82 home-screen icon (original, `icons/`, not standalone) · docs:
  player README, `tools/page-audit.js`, `docs/archive/POLISH-AUDIT-1.0.md` · v5.83 the AI-opponent picker
  gets its own loadout screen (v5.78 had crushed deck trimming to 15px) · v5.84 a per-device W-L-D record
  per AI hero and level (`dawnblade.aiRecord`, engine/local.js) · v5.85 Sharp searches its BLOCKS too
  (+4.58 of 28 over v5.77, t 17.8, held-out +4.72; block p95 125 ms). Arsenal search and K/mu/margin
  tuning did NOT pay (experiments/LOOKAHEAD.md "PHASE (c)").
- **How the CEO works now (context is the scarce resource):** every build/measure job runs in its
  own cloud session (`create_session`, outcome branch `ship/*` or `research/*`), which messages the
  CEO a short report when its branch is pushed. Workers never push `main`; the CEO re-verifies
  (suite, scenes, fairness, ladder) and deploys. One release = one item.

**DECISIONS (user, 2026-11-02):**
- **R8 — YES.** "Nothing at all changes for 20 turns" ends the game as a DRAW even with cards in a
  deck (`blaze-enigma-46`). **SHIPPED v5.75** (`5c5553f`): ladder 0/0/0, same 2 draws; blaze-enigma-46 draws at turn 55.
- **Card data — PINNED POOL ONLY. SHIPPED v5.74** (`aa15b16`): `data/pool.js` (UMD, `window.DAWN_POOL`)
  is the one copy the page loads and every drill requires; no live fetch, no card cache; first load
  23.5 MB -> 1.43 MB. Verified by the CEO: 3896 drills 0 fail 5 skipped, scenes 107/0, fairness clean,
  babel ok, `tools/page.js` 28/28. Open from it: (a) upstream reworded **Line Crossers** ("as a hero"
  -> "as another hero"; the parser reads it part instead of full) — the pool keeps the old text until
  a deliberate re-pin, which must decide whether that is errata or a database fix; (b) the old live
  filter kept 19 extra hero printings (e.g. "Kayo, Berserker Runt"); pin-pool drops them and all 15
  heroes resolve to the same record.
- **Next big project — LOOKAHEAD AI** (chosen over hidden hands for two phones). Phase 1 spike in
  flight on `research/lookahead`: feasibility, one searched decision behind a gate, house A/B.
  Constraints: no hidden information, no card text, deterministic, `explain` keeps reason keys,
  phone budget well under 100 ms a decision.
  **Phase 1 = GO** (`research/lookahead`, `experiments/LOOKAHEAD.md`): own-action search, rule policy
  drives both seats in rollouts, hidden info masked (`laMask`), eval = life swing + 1.5 x cards held.
  Own-seat A/B 12 seeds: every hero up, pooled +2.84 of 28, 12/15 at t>2; ladder 0/0/0 but the
  spread is unchanged (stdev 15.7). **Phase 2 decisions (CEO):** purpose = a STRONGER partner on
  every AI seat (no handicapping strong decks); loadout gets "Sharp" (search, default) / "Steady"
  (rules); phone bound p95 < 150 ms, worst < 400 ms at 4x CPU throttle; ship (a) search default-on,
  (b) the control, (c) arsenal/blocks later, each measured.
- **R9 — UNDECIDED, research needed** (user: "Not sure on that, we'll have to research"). The
  sandbox's network policy blocks `rules.fabtcg.com` and `fabtcg.com`, so the CR text on when an
  activated ability declares its target could not be read. Unblock: the user allows those domains,
  or a desktop session quotes CR 5.2 / the play-steps rule verbatim. Patch still held:
  `experiments/R9-activation-target-declared.patch` (base 71192de; re-pin approx counts on apply).
- **R10 — CLOSED AS STATED (CEO, under the user's trust grant).** Accepting Crank on Dash's
  pregame item would only spend a steam counter for an action point the action phase overwrites
  (`ap:1`), so no player would take it; `start-item-crank-unasked` stays stated, nothing to build.

**QA SWEEP DONE (v5.85):** findings/qa-a (S 4 incl. P1 S-1 dominate vs hand defence reactions, P1 S-2
Sadistic Scowl Intimidate noop at the table; H 5 incl. P1 Azalea bins arrow, P1 Dorinthea passes with AP;
FEED 4; RULING R-a, R-b) and findings/qa-b (no S; H 5 incl. Fai never plays Crouching Tiger; FEED 7;
RULING Preserve Tradition with no target). Trainer feeds NOT COVERED by either reader.
**CR IS REACHABLE (2026-11-06):** the user approved a personal cloud environment `dawnblade-ai`
(env_011rwpp2MyBTt3cEsZKDoVGk) that allows rules.fabtcg.com + fabtcg.com. Start rules work there.
R9 SETTLED by verbatim CR 5.2.2b + 5.1.4a + 1.8.5: targets are declared on activation.
**SHIPPED v5.86-v5.91 (rules-qa):** R9 targets on activation (CR 5.2.2b/5.1.4a/1.8.5; fizzle per 1.8.9 +
5.3.4b; WIRE_V 33) · dominate counts hand defence reactions (8.3.4b) · Intimidate on both boards (8.5.10) ·
life loss is not damage (8.5.12b) · Arakni's bonus read continuously (6.2.3c/d) · Huntsman still marks
after Danger Digits (1.8.3b's own example; reverses v5.17). Quotes in LESSONS.md "CR READINGS".
**NEEDS A RULING (user):** Preserve Tradition / Pass Over with NO legal target: playable? (CR 5.1.4a/5.1.5 do
not say outright; 6.6.6a covers triggers only.) CEO lean: not playable.
**AI-QA SHIPPED v5.93-v5.96:** Fai plays banished cards (banishPlays) · weapons unlock a held resource
piece (resUnlockWeapon) · Sharp re-checks a lucky-deal winner on 4 deals (laLucky; Azalea +2.67/+1.33 t>=3.7)
· honest endTurnKeep / payNoPiece reasons. Did NOT pay: verifying every overrule (-0.37), every lucky winner.
**TRAINER QA (findings/qa-c, v5.96):** 10 games / 9 heroes on the page: 0 crashes, 0 state defects. COACH
P1: the Coach never advises a weapon swing (advisor advCardOut uses isAttack). 3 COACH P2 + 7 FEED/UI.
SHIPPED v5.97 (Coach advises weapon swings) · v5.98 (COACH-2/3/4) · v5.99 (trainer FEED-1..7). Left: FEED-7's
play-line ORDER (Big Bertha before the boost banish; Oasis +1 life before the play line) needs a restructure
of the play path's announce/pitch/trigger order; COACH-5 (P3). Not covered: Fai, Enigma, Arakni, Blaze,
Gravy, Lyath trainer games; a trainer win.
**CI FIX (7a511fd):** the deploy check now waits for the pushed APP_VER (v5.92's red run was Pages lag).
**OPEN H-ITEMS (not built, measured leads):** QA-A H-3 Refraction Bolters never destroyed for go again
(effects.payPolicy/autoAnswer) · H-4 soaks pitch a whole card for 1 point (effects.soakPolicy) · H-5 Bolt'n
Boots on an arrow that already has go again · QA-B H-3 Gravy pays for Mage Master Boots with no taker (needs
a grantTakers-style reader for gear) · H-4 Enigma Uphold · H-5 Frost Spike.
**BUDGET LESSON (CEO, 2026-11-06):** five concurrent Opus worker sessions in one day spent the account's
weekly limit and froze everything for four days. Run at most two workers at once, use Sonnet for
mechanical merges/shippers, and keep Opus for rules reading, search design and audits.
**MISSION (user, 2026-11-07):** "the ultimate FABTCG silver age precon competitive gaming environment and
judging engine. 100% fan made non profit for fun for glory no ads forever."
**RULINGS (user, 2026-11-07):**
- COIN: "Keep the coin flip for now I like the speed of it. Let's plan for the ranked Elo ladder we will use
  rock paper scissors but for vs ai use coin flip." -> vs AI = coin (permanent); RPS = the future ranked ladder.
- HIDDEN HANDS: "Hidden hands is a must." -> the next big project (`peers-hold-full-state`); prerequisite for
  a ranked ladder.
- PRESERVE TRADITION / PASS OVER: "You're right - target required." -> a card whose effect needs a target
  cannot be played without a legal target (CR 5.1.4a + 5.1.5 + this ruling).
**CADENCE (user, 2026-11-07):** "With each version make a progress report and start a new CEO thread." ->
each shipped release wave gets `docs/progress/vX.YY.md` + a fresh CEO session that starts from this handoff.
**OPEN DECISIONS (older; A, PT and hidden hands now RULED above):** (A, USER) the coin screen says "the throw returns for launch" — bring back
rock-paper-scissors for 1.0 or drop the line? (D) SHIPPED v5.84. Parked: hidden hands, sudden death.

**AI policy hunts are paused:** H25, H27, H28, H30, H31 did not ship (the hand-written vein is
thin; detail in the archive below). Their patches are in `experiments/`.

## HANDOFF ARCHIVE (CEO, 2026-11-01, at v5.73) — superseded by the section above

**This section is the handoff.** Root `HANDOFF.md`/`WEEK.md` were retired to `docs/archive/` on
2026-10-31; do not start a new root handoff file — rewrite this section instead.

- **Live: v5.55** (`0813ae7`) plus a docs commit (`9051f58`). Verified: 3742 drills, 0 fail,
  5 skipped; scenes 107/0; fairness clean; both babel blocks compile; 21 engine scripts +
  `.nojekyll` in the pushed commit; CI green on v5.53, v5.54, v5.55. The live URL and the CDNs are
  blocked from the cloud sandbox, so the real page was not driven this session.
- **Shipped this session (CEO thread, Opus):**
  - v5.53 S15: Display Loyalty's Fealty rider reads (`parser.quotedAtkHero`); Fealty reads in full
    (`dracCard` grant + `_drac` stamp; end-phase clock, `hist.madeNames`). Found under it: no ATTACK
    ever entered `hist.playTy`, so Static Shock / Star Fall never counted a Lightning attack. Fixed.
  - v5.54 FEED 21: class/talent capitals (`parser.CLASS_TALENT_WORDS`), riders say what they do
    (`effects.riderWords`), Flying High's colour after the pump. Ladder byte-identical.
  - v5.55 R5 (ruling below): an attack counts its own chain link (`parser.dracNow`,
    `dracLinksNow`, `pend.linked`). 6 seeds vs v5.54: Fai 105 -> 114, nothing else moved > 4.
  - Docs: eleven finished plans/handoffs moved to `docs/archive/` (with an index); `CLAUDE.md` has a
    docs map and derives the version instead of stating it.
- **Round 2 (CEO + Sonnet agents in worktrees, 2026-10-31):** `fe947a8` **`tools/page.js`**, an
  offline harness that drives the real page at 393×852 (CDNs + card DB served locally; deps in a
  scratch dir — see its header). **v5.56** Death Dealer's put never pitches its only arrow + AI
  `resUnlock` (6-seed stalls 2 -> 1). **v5.57** Cloaked card back (`cloaked-display` CLOSED — the
  ledger has 0 open records). **v5.58** H20: the AI cashes arena abilities (`judge.arenaUseful`;
  Lyath 259 -> 296, Gravy 150 -> 172 over 72 paired seeds). Agents do the build and measurement;
  the CEO verifies each patch on main (suite, scenes, fairness, babel, ladder, harness) and pushes.
- **RULED 2026-10-31 (user), in flight with Sonnet agents:**
  > RULING (user, 2026-10-31): *"A match can certainly end in a draw - in the future we may need a
  > sudden death mechanic, there is one in place for tournaments already."*
  > RULING (user, 2026-10-31): V of the Vanguard's bonus includes V itself: *"Yes."*
  - R6 -> the table ends a dead position (both decks empty, nothing changing for N full turns) as a
    DRAW; the ladder reports `draws` apart from `stalls`. Sudden death: record, don't build.
  - R7 -> V of the Vanguard counts itself (closes `attack-grant-misses-own-attack`).
- **SHIPPED after the rulings:** **v5.61** R7 V of the Vanguard counts itself. **v5.62** R6 a dead
  position is a DRAW at the table (`judge.reduce`, 20 still turns, `over.how: "stalemate"`; ladder
  reports `draws` apart from `stalls`; WIRE_V 30). **v5.63** H21b spare-card block (`blockSpare`):
  a deliberate field shift — Kayo 43 -> 68, Bravo 25 -> 37, Enigma 26 -> 37, Blaze 20 -> 30, Gravy
  17 -> 25; Dorinthea 51 -> 30, Arakni 47 -> 31, Boltyn 33 -> 23, Lyath 23 -> 16 (spread unchanged,
  stdev 17.2 -> 17.5). Revert `a1bf6c9` to undo. The losers' own play is unchanged; their chip hits
  now meet blocks. NEXT for balance: Lyath (16) and the chip decks; Briar still leads (79).
- **v5.64** H22 `rxHold`: a defender holds its defence reaction when the wall already stops the hit
  (37-51% of the chip decks' reactions were wasted). Ladder wins at 3 seeds now: briar 79 · kayo 67 ·
  dash 53 · fai 52 · azalea 48 · viserai 46 · bravo 46 · enigma 44 · iyslander 43 · blaze 32 ·
  dorinthea 29 · arakni 27 · gravy 22 · lyath 20 · boltyn 20; 0/0/0, 2 draws. Negatives measured with
  it (not shipped): holding against small leaks, a one-point cushion, skipping an attacker's reaction
  on a lookahead. NEXT for balance: Briar (79) and Kayo (67) lead by a wide margin; Boltyn, Lyath and
  Gravy trail at ~20.
- **v5.65** Jack Be Quick keeps its go again (an answered late prompt puts it on the attacker's
  link). The same audit found NO over-grant behind Briar's or Kayo's lead (census in CHANGELOG):
  their lead is deck and policy. **v5.66** H23 Duty Bound Blitz setup (`gateColour` / `gateKeep` /
  `gateFirst`; Boltyn own-seat 5.92 -> 7.19 of 28, 48 seeds). Ladder now: briar 79 · kayo 67 · dash
  53 · fai 52 · azalea 48 · viserai 46 · bravo 45 · enigma 44 · iyslander 42 · blaze 31 · dorinthea 29
  · arakni 27 · gravy 23 · boltyn 22 · lyath 20; 0/0/0, 2 draws.
- **v5.67** R6 tightened: a repeating dead position (by-name loop tracker `still.loop`, 8-turn ring,
  20 turns) draws; over 10,080 games only `lyath-boltyn-24` is a new draw. WIRE_V 31. **v5.68** H24:
  the AI charges V of the Vanguard with every spare Light card (`judge.chargeMore`; Boltyn t 2.0 and
  3.0 on two 96-seed sets). Ladder identical to v5.66.
- **R8 ASKED of the user (2026-11-01), do not build until answered:** `blaze-enigma-46` stalls —
  Enigma holds a full hand (= intellect) she never plays, so she never draws from the 8 cards left in
  her deck; Blaze has nothing; 1 life each; nothing changes from turn 35. Proposed: "nothing at all
  changes for 20 turns -> draw, even with cards in a deck" (trade-off: two humans idling that long
  get a forced draw).
- **v5.69** H26 `markFirst`: the AI's FIRST hand-ability activation (Reaper's Call marks before a
  stealth attack); Arakni 27 -> 33. **H27 NEGATIVE:** pay with the least-waste card (Gravy 8.00 ->
  3.38 naive, 7.63 value-safe) — highest-pitch-first is right. In flight: the other hand abilities
  the AI never uses (Agile Windup, Arcane Twining, Photon Splicing…).
- **v5.70** the trainer's instant doors ask fusion and X (`trainer-instant-doors-no-declarations`
  CLOSED). **v5.71** Bloodrot Pox payable by pitching (`end-phase-unless-floating-only` CLOSED;
  `endHold` on the table, WIRE_V 32; a dummy's Pox no longer bills the player). Ledger: 0 open,
  23 stated, 35 closed. Ladder at v5.71: briar 78 · kayo 66 · dash 54 · fai 51 · azalea 50 · bravo 45
  · enigma 44 · viserai 42 · iyslander 41 · arakni 33 · blaze 32 · dorinthea 30 · boltyn 22 · gravy
  21 · lyath 19; 0/0/0, 2 draws. Candidate next stated items for players: `trainer-no-stalemate-draw`
  (R6's trainer twin), `activation-choices-at-resolution`, `start-item-crank-unasked`,
  `peers-hold-full-state` (hidden hands over the network — large).
- **v5.72** the trainer draws a dead position through the table's `judge.stalemateCheck`
  (`trainer-no-stalemate-draw` CLOSED). Ledger: 0 open, 22 stated, 36 closed. NOTE: the held R9
  patch (base 71192de) touches `tools/approx.js` and `test/approx.test.js` counts too — when the
  user rules, apply it with `git apply --3way` on current main and re-pin the counts (stated/closed).
- **v5.73** H29 (Lyath): a pump grant waits until it and its attack are affordable together, and the
  pitch keeps that attack (`judge.grantReserve`, keys `grantKeep` / `grantWait`); Lyath 19 -> 28.
  Ladder at v5.73: briar 78 · kayo 66 · dash 53 · fai 51 · azalea 49 · bravo 44 · viserai 42 ·
  iyslander 42 · enigma 41 · blaze 31 · arakni 31 · dorinthea 31 · lyath 28 · boltyn 21 · gravy 20;
  0/0/0, 2 draws. Bottom now: Gravy 20, Boltyn 21. A direction question is open with the user:
  hidden hands for two-phone play (`peers-hold-full-state`) as the next big project?
- **H30 HELD (CEO, 2026-11-01):** block more when a seat fizzles resources (`judge.wastePerTurn` >= 0.5
  per own turn lowers `takeUpTo` by one; key `blockWaste`). Gravy own-seat +1.08 (t 3.5) / +0.42
  (t 1.0) / +0.38 (t 1.9) of 14 on three sets; ladder Gravy 20 -> 35 — BUT Lyath 28 -> 19 (own seat
  -0.75, t -3.6, 3 up / 15 down), Dash -0.25..-0.4, Fai -0.1..-0.25, and it widened an existing
  drill's band. Not shipped: no second independent set resolves, and it regresses the hero just
  lifted. Patch `experiments/H30-wasteblock-HELD.patch`. Leads it found: (1) 85% of Gravy's 503
  ally deploys die before swinging (the survivors swing ~6 times each) — deploy timing / protection;
  (2) Gold is rarely kept for the hero's loot ability because the arena draw spends it first.
- **H31 NOISE (2026-11-01):** Gravy's allies dying unswung is BY DESIGN. 196 of 198 deploys spend the
  turn's last action point and nothing in the deck lets an ally swing the turn it enters, so every
  deploy is a one-swing decoy the opponent correctly kills next turn (`targetFor`, CR 7.3.2a; 197 of
  198 killing attacks had 3+ power vs ally life 1-4). Every hold/deploy-first variant was negative;
  "free ally first when none is out" pooled +0.09 of 14 over four clean 40-seed sets (noise). No other
  hero has an ally. Patch `experiments/H31-ally-decoy-NOISE.patch`.
- **THE AI-POLICY VEIN IS THIN:** of the last eight policy hunts, four shipped (H26, H29 and the
  earlier H23/H24) and H25, H27, H28, H30, H31 did not. Further balance gains likely need a different
  approach (e.g. a lookahead / search for the action choice, or deck-specific plans), which is a
  direction question for the user rather than another leak hunt.
- **R10 ASKED of the user (2026-11-01), low stakes, not built:** does Dash's "You may start the game
  with a Mechanologist item with cost 2 or less in the arena" make the item ENTER the arena for
  Crank ("As this enters the arena, you may remove a steam counter from it. If you do, gain an action
  point")? The repo already treats the placement as entering for Boom Grenade's "enters with a steam
  counter" (v5.13). But a pregame action point is overwritten (priority.js sets `ap:1` entering the
  action phase), so accepting would only cost the counter; a yes also needs WHEN the point lands.
  Build if yes: a pending Crank pay prompt at `newMatch` and the trainer's opening, AI declines,
  WIRE_V 33.
- **R9 ASKED of the user (2026-11-01), BUILT AND HELD:** is an ACTIVATED ability's target (and X)
  declared when it is ACTIVATED, before the opponent may respond (as CR 1.4.5 says for an
  attack-target), or chosen when it resolves? The repo quotes no CR text for a non-attack ability's
  target. In the pool only Beckoning Haunt (Viserai; Action speed, rests on the stack, picks a card)
  is affected; the other target-printing abilities are instant/reaction and resolve at once. Patch
  `experiments/R9-activation-target-declared.patch` (base 71192de; table `abtarget` pending, trainer
  `targetpick`, fizzle if the target is gone, WIRE_V 33; 3894 drills, 16 sabotages, page drive on
  both boards, ladder byte-identical). Ship it if the user says "declared on activation".
- **H28 NOISE (2026-11-01):** the other hand abilities the AI never uses. Census: 12 printings in
  the pool, 5 cards in decks — Reaper's Call (done, v5.69), Arcane Twining and Photon Splicing (Amp 1;
  Iyslander, Blaze), Agile Windup (Agility token; Kayo), Rally the Coast Guard (+3 defence while
  defending; Kayo, legal in only 10 states over 196 games). Iyslander amp, pooled over 396 seeds:
  about +0.10 of 14 (noise); Blaze amp leans negative (-0.46 t -2.6 at worst, never positive); Kayo
  token +0.06..+0.10 (noise). Patch `experiments/H28-hand-abilities-NOISE.patch` (env-gated, do
  not apply). The AI-policy vein is thinning: H25, H27 negative and H28 noise in a row.
- **H25 NEGATIVE (2026-11-01):** hold instants that change nothing on the seat's own turn
  (prevent-only cards, Glisten off a weapon link; reader `rxWaste`, key `rxWait`). Own-seat, 24
  paired seeds: Boltyn 7.04 -> 6.50 (t -1.4), Glisten-only -0.46 (t -1.8), Lyath 0, Gravy +0.17
  (t 0.9). Cause: the "wasted" play is free CYCLING — a held dead card occupies a hand slot and costs
  a draw (blockSpare's reason, the other way round). Patch `experiments/H25-rxwait-negative.patch`.
  Leads it saw, untested: Gravy floats ~1 resource per own turn because `pitchPick` takes the highest
  pitch first even when a lower card pays exactly (also high in won games — may not be a leak);
  Arakni holds its mark cards (Reaper's Call, Mark the Prey, Lair of the Spider) at turn end about
  twice as often in losses as in wins.
- **NEXT (measured leads, not built):**
  1. ~~R6 detection gap~~ SHIPPED v5.67. Original note: **R6 detection gap:** a dead position where a hero ability keeps cycling cards (Lyath) never
     trips "nothing changing" — `lyath-boltyn-24` stalled in a 48-seed run (outside the ladder's
     seeds). Refine the test (e.g. both decks empty AND no LIFE change for N turns AND no card that
     can deal damage is playable) — ask the user only if the refinement is a rules choice.
  2. ~~V of the Vanguard charges once~~ SHIPPED v5.68.
  3. Glisten sits dead in 1.2 hands per lost Boltyn game.
  4. Briar/Kayo lead by deck+policy: the remaining balance work is the bottom four
     (Lyath, Boltyn, Gravy, Arakni ~20-27).
- **Open for the next session:** the trainer's twin of the R6 draw and sudden death (both stated in
  `tools/approx.js`); 23 stated approximations remain (`node tools/approx.js`), 0 open.
- **v5.59** soul-banish cost asks which card (`soul-banish-cost-auto-picked` CLOSED). **v5.60** the
  nameless "Go again granted." line removed (split out of H21).
- **The two rulings as they were asked (2026-10-31):**
  - **R6, dead position.** `node tools/tourney.js '' '' 6` still has ONE stall (arakni-dash-5 or
    azalea-gravy-3 after v5.56): both decks empty, nobody can ever deal damage, CR 4.5.3 has no
    deck-out loss. Draw? AI concedes? Something else?
  - **R7, V of the Vanguard** (`attack-grant-misses-own-attack`): does "Your attacks this combat
    chain get +1{p} for each Light card charged this way" include V itself? Today only later attacks.
- **H21 (policy, MEASURED, HELD — CEO 2026-10-31).** `sparring.nextBlocker`: a hand bigger than
  `maxPitch + 1` holds a spare card, and a spare card blocks any hit that would leak (reason
  `blockSpare`, via `J.handFree`; patch `experiments/H21-spare-block.patch`, built by a Sonnet agent).
  Own-seat A/B, 12 seeds paired: Bravo 8.1 -> 11.8 (t 5.9, 12/0), Blaze 7.6 -> 9.7 (t 4.2), Gravy
  4.2 -> 5.6 (t 3.4), Enigma 10.2 -> 11.3 (t 2.1). **Not shipped:** with every seat on, the 3-seed
  ladder has 1 stall (`gravy-viserai-2`, a dead position — R6's class) and the collateral is large
  and unexplained: Kayo 14.3 -> 23.0, Arakni 15.7 -> 8.7, Dorinthea 17 -> 10.7, Lyath 7.7 -> 4.3.
  Next: rule R6 first (dead positions), then find out why Kayo gains ~9 (likely her 6-power hits
  meeting fewer blocks, or Kayo's own blocking changing) before shipping; consider the rule only
  against hits that would actually leak damage the seat cannot afford. The patch also drops a
  nameless "Go again granted." feed line in effects.js — split that out as its own FEED fix.
- **How to work** (unchanged): `CLAUDE.md` is the core; one item per release; re-verify before
  fixing; sabotage every new drill; ladder at 3 seeds (6+ for a balance claim, both sides of the
  change). Work in fresh sessions. A Sonnet shipper suits a mechanical release; keep judgement work
  (rules readings, new mechanics) in Opus.
- **NEXT, in order:**
  1. ~~Two stalls outside the standard ladder~~ — one fixed at v5.56, the other is R6 (a ruling).
     Original note: **Two stalls outside the standard ladder** (CEO, 2026-10-31). `node tools/tourney.js '' '' 6`
     stalls `azalea-gravy-3` (turn 686) and `arakni-dash-5` (turn 1768), identically on v5.54 and
     v5.55; seeds 0–2 have none, so `npm run play '' '' 3` does not see them. Replay one with
     `tools/selfplay.js` (`match(a, b, seed, first)` then `play`) and read what both seats do near
     the end before deciding: a policy loop is an H-item, a game with no way to end is a rules
     question for the user (CR 4.5.3: there is no deck-out loss).
  2. ~~`cloaked-display`~~ SHIPPED v5.57. Next instead: weak-hero policy (Gravy, Blaze, Bravo,
     Enigma trail at 5–9 wins a seed) and player-facing choices the ledger auto-picks
     (`soul-banish-cost-auto-picked` was in flight at v5.58). Original note: **`cloaked-display`** (open approx record): the card back on the board. A UI job; read
     `UI-GUIDE.md` first and drive the page at 393×852 — which needs a machine that can reach the CDN.
  3. The unresolved H-items in THE ORDER below.
- **Latent, recorded:** (a) a non-permanent played FROM THE GRAVEYARD still files to banish (R2
  covered banish only); every watery-grave card in the pool is an ally, so no pool card reaches it —
  ask the user before changing. (b) Synthetic only: a quoted "gain 1{h}" rider is relocated by a loose
  life matcher (NEEDS A RULING section, second bullet). Record, don't build.

## R2-R4 — THREE RULINGS (user, 2026-10-31)

> RULING (user, 2026-10-31): *"To grave like normal even if it is played from banish."*
> RULING (user, 2026-10-31): Unity counts a defence reaction played from hand: *"Yes"*.
> RULING (user, 2026-10-31): *"Soul is public."*

- **R2 (engine): a card played from the banished zone goes to the GRAVEYARD after it resolves**, like
  any card, turn-stamped (`_gy`). Today both filing paths put it back into banish: `effects.js`
  `execute` (non-attacks) and `fileAttack` (attacks). S9's play-permission strip stays (the card must
  not keep `_playTurn`/`_asInstant`). An ephemeral card (Crouching Tiger) still ceases to exist on its
  way to the graveyard (`parser.ceasesToExist`). Close the approx record
  `played-from-banish-files-to-banish` with its probe turned round. Drill the real routes: Blaze's
  ability (Snapback), Pouncing Paws (Crouching Tiger), Mounting Anger / Rising Resentment's banished
  attack. Check what else reads a banished card that was played (Art of Desire-style "banished" counts).
- **R3 (engine): Unity counts a defence reaction played from hand.** Unity prints "When this defends
  together with a card from hand"; `handDefenders` counts declared hand cards (`blockH`) only, so a
  defence reaction played from hand later in the same link does not lift it (44 times at 3 seeds).
  `parser.rxDefenders(..., fromHand)` (v5.21) is the reader that already knows those cards. Both boards.
  Drill: Gauntlets/Helm of Unity defending with only a played-from-hand defence reaction gets its bonus;
  one played from the ARSENAL does not.
- **R4 (no change): the soul is public.** The feed lines that name charged/soul cards are right.
  Nothing to build; recorded so nobody hides them.

## v4 — THE AI PILOTS HEROES (CEO, 2026-10-18)

> RULING (user, 2026-10-18): *"Yes it is time for the ai to learn to play the heroes - I'm
> confident the cards are suitable :)"*

This **supersedes the 2026-08-16 seat ruling** ("a seat the dummy fills is ALWAYS the vanilla
pile. There is no hero the dummy plays as", CLAUDE.md:12091 on v5.34) for the TABLE's AI seat.
The trainer (`Battle`) keeps the tuned `[3,4,5]` dummy; nothing about it changes. A networked
seat is still a person who picks their own hero. Answers Stage §8.3 / open question 3.

**H1. Seat a hero AI at the table.** ~~One release.~~ **SHIPPED v5.35, CEO-verified:** 3611 tests, 0 fail,
5 skipped, scenes 107/107, all 21 script tags in the pushed commit, CI and Pages green, and the 210-game
ladder byte-identical to v5.34.
- **Record the ruling** verbatim with its date in CLAUDE.md, in place of the 2026-08-16
  paragraph (keep the old one, struck through, with "superseded 2026-10-18"), in
  HANDOFF-MERGE.md's DECISIONS list, and in `tools/rulings.json` if seat rulings live there.
- **The choice.** On the loadout's "Fight the new engine" path the player picks the opponent:
  **The Dummy** (the vanilla pile, as today) or **any of the 15 heroes**, plus **Random**. Reuse
  the P1 hero list and art (`HeroArt`), never a second roster. One state field holds the key, or
  null for the dummy. Do not name it `oppH`: that name was retired with the old picker, and a
  fresh name keeps the history readable.
- **The build.** `index.html:7732` passes `heroes: [seating.h.k, <choice>]`. The AI seat's
  loadout is `build.defaultPicks`, the same as self-play. `sparring.act` already drives
  seat 1 through `local.js`, so no policy change belongs in this release.
- **`VsStrip`** shows the chosen hero's portrait, name and printed life for P2, or the dummy.
- **The note under the button must say only what is measured.** "An AI pilots <hero> with the
  policy self-play uses. Untuned." Quote no win rate unless it was measured for that pair on
  this release (`node tools/tourney.js <yours> <theirs> 3`).
- **Mirrors** (the same hero on both sides) are allowed. The ladder skips them (v4.31), so they
  are unmeasured; say so in the changelog.
- **Guards.** `test/flow.test.js:80-100` pins "no opponent picker" and "the trainer and the
  table seat the SAME punching bag". Retire those two claims deliberately and pin the new ones:
  the trainer still deals `buildVanilla(DUMMY_DECK…)`; the table seats exactly the chosen key
  or null; no second roster; and the networked lobby is untouched.
- **Drive it on the phone page at 393x852** (the v4.28 pre-ship browser step): pick a hero,
  play to the first strike, check no dead tap and no overflow. Measure one game per hero for
  `POLICY REFUSALS 0` and `INVARIANT VIOLATIONS 0` through `local.js`, not just `selfplay.js`.

**H2. SHIPPED as v5.36 (`9e79547`), CEO-verified 2026-10-18:** 3615 drills, 0 fail, 5 skipped;
scenes 107/107; all 21 engine script tags in the pushed commit; CI drills and Pages green; the
3-seed ladder is byte-identical to the CEO's scratch experiment.

**H2. A non-attack that keeps the action point goes BEFORE the attack.** One release. CEO-measured
on v5.34 in a scratch copy (method below); re-measure in the real tree before shipping.
- **The gap.** `sparring.offence` ranks every attack first and every non-attack last
  (sparring.js:455-600). So Azalea fires her arrow, spends the turn's action point, and her
  "your next arrow attack gets +N … Go again" cards (Lace with Frailty/Bloodrot/Inertia, Take Aim,
  Read the Glide Path, Nimblism, Call in the Big Guns) never land on it. Measured on v5.34: 1 win in
  28 games, 0.7 a seed over 3 seeds.
- **The rule.** If the seat has an attack available (a card with printed power in hand or arsenal,
  or a board attacker), first play the cheapest affordable non-attack that **keeps the action
  point**, ties on pitch then uid. Then the existing ranking runs as before.
- **"Keeps the action point" is one judge reader, not card text in sparring.js** (its contract):
  `judge.keepsActionPoint(g, seat, uid, from)`, true when the card's own printed go again is
  unconditional, the same fact `execute` grants (`fxParse(card).ga === true`; v2.31's layout
  rule). The `boardAttackOf` / `abWindowOf` / `chiNeed` seam (v3.84, v4.38, v4.54). Do NOT widen
  it to instants or to conditional go again in this release: neither was measured.
- **The experiment patch** (inside `offence`, just above `const pick = from`):
  ```js
  const haveAtk = from.some(x => x.c && num(x.c, "power") > 0) || allies.length > 0;
  if(haveAtk){
    const first = from.map(x => ({c: x.c, uid: x.c && x.c.uid, from: x.from}))
      .filter(x => x.c && num(x.c, "power") <= 0 && KEEPS_AP(x.c))   /* → judge.keepsActionPoint */
      .filter(x => affordableWithin(sd, x.c, o))
      .sort((a, b) => num(a.c, "cost") - num(b.c, "cost") || num(a.c, "pitch") - num(b.c, "pitch") || byUid(a, b))
      .find(x => legal(g, {t: "play", uid: x.uid, from: x.from}, seat));
    if(first) return {t: "play", uid: first.uid, from: first.from};
  }
  ```
- **Measured, the change on ONE hero's seat only, every opponent on the old policy** (A/B; 14
  games a seed, 3 seeds, `tourney.js <hero> '' 3`):

  | hero | old | new | |
  |---|---|---|---|
  | Azalea | 1·0·0 (0.3) | 4·2·6 (4.0) | disjoint, REAL |
  | Lyath | 3·2·4 (3.0) | 7·6·9 (7.3) | REAL |
  | Viserai | 10·5·4 (6.3) | 14·12·11 (12.3) | REAL |
  | Briar | 12·11·9 (10.7) | 14·14·14 (14.0) | REAL |
  | the other 11 | | | within ±1–2, overlapping (noise) |

  On the full ladder (both seats on the new policy), Blaze 17.3 → 10.3 and Iyslander 16.7 → 8.3.
  **That is the zero-sum ladder, not self-harm**: with only their own seat switched they are
  unchanged (8.7 → 8.3 each). Report both tables; the full ladder is what `npm run play` shows.
- **Stalls 0 → 1 on the full ladder** (Gravy v Azalea 3 and Enigma v Iyslander 1 in the A/B runs).
  All are genuine draws: both decks and hands empty, or a hand of four cards with no play
  (Unmovable, two Put in Context, Astral Etchings with no aura). CR 4.5.3 has no deck-out loss
  (v3.80, v4.58). Record it in the changelog; do not invent a rule to end them.
- **Drill it** in `test/sparring.test.js`: a go-again non-attack plus an attack in hand → the
  non-attack is proposed first; a non-attack WITHOUT go again plus an attack → the attack first;
  no attack available → unchanged order. The drill must not depend on the parser in sparring.js.
  Sabotage the reader and the ordering.
- **sparring.js's header still says "NOT an AI opponent … should stay legible rather than become
  good" (sparring.js:48-54).** The 2026-10-18 ruling supersedes the first half: say so, and keep the
  legibility half, which still holds.

**H3. SHIPPED as v5.37 (`0d82fbf`), CEO-verified 2026-10-18:** 3623 drills, 0 fail, 5 skipped;
scenes 107/107; 21 engine script tags and `.nojekyll` in the pushed commit; CI drills and Pages
green; the 3-seed ladder is byte-identical to the CEO's scratch experiment; `boost` route 0 -> 825.

**H3. The AI seat boosts when its own deck makes boost pay.** One release. CEO-measured on v5.36
(`9e79547`) in a scratch copy; re-measure in the real tree before shipping.
- **The gap.** `sparring.payAction` declines every boost (`if(p.kind === "boost") return {t:"boost",
  yes:false}`, sparring.js:144), on the reasoning that the banished card "is hidden from it — so
  there is nothing to weigh". Boost's reminder pays go again when the banished card is a
  Mechanologist card, and **Dash's deck is 44 of 44 Mechanologist**, so declining costs him every
  go again his deck is built on. He was the weakest hero on the v5.36 ladder (4.7 wins a seed).
- **Why the old reasoning no longer holds.** The ORDER of the deck is hidden; its COMPOSITION is
  not. A player knows their decklist minus every card they have seen, which is exactly the
  remaining deck as a multiset. So the policy weighs a probability the seat legitimately has, not
  a card it cannot see. Rewrite the v2.84 comment to say this, and keep its point that the policy
  never peeks at `deck[0]`.
- **The fix.** `judge.boostShare(g, seat)`: the share of `g.sides[seat].deck` (the remaining deck
  only; never the hand, never the order) that a boost would pay off for. `sparring` accepts boost
  when the share is at least 1/2, else declines. It reads no card text: judge answers, as with
  `keepsActionPoint`, `boardAttackOf` and `chiNeed`.
- **One reader of "does this banished card pay boost".** effects.js:4722 tests
  `/mechanologist/i.test(top.tt)`. Move it to one parser reader (for example
  `parser.boostPays(card)`) that reads the structured array `ty` (v2.39: the array is the
  authority), and have both effects.js and `boostShare` ask it. Measured: `tt` and `ty` agree on
  all 797 pool records, so this moves nothing today and is right the day they diverge. Pin that.
- **Measured** (3 seeds, scratch copy):

  | | before | after |
  |---|---|---|
  | Dash, only his seat on the rule (`tourney.js dash '' 3`, 42 games a side) | 2 · 3 · 4 (3.0 of 14) | 12 · 10 · 12 (11.3 of 14) |
  | Dash's average game length | 22.7 turns | 12.7 turns |
  | Full ladder, every seat on the rule (`tourney.js '' '' 3`) | Dash 4.7 a seed | Dash 22.3 a seed |
  | refusals · violations · stalls (full ladder) | 0 · 0 · 1 | 0 · 0 · 1 (the same deck-out draw, `gravy-azalea-2`) |

  Intervals disjoint by a wide margin: real. The others move down a little, which is the
  zero-sum ladder, not self-harm (H2's per-seat method).
- **The threshold is a stated choice that this pool never tests.** Only Dash's deck holds a boost
  card (38 of 44 print it) and his share at the deal is 1.0, so 1/2 and "always" give identical
  ladders (measured: SPBT 0, 0.5 and 0.7 all give 12 · 10 · 12). Pin both premises as drills: the
  set of decks holding a printed boost is {dash}, and its share at the deal is 1.0. The day a second
  boost deck arrives, somebody re-measures the threshold.
- **Drills.** `boostShare` counts the remaining deck and not the hand (a fixture with Mechanologist
  cards in hand only answers 0); the policy accepts at a share of 1/2 and declines just below it
  (synthetic decks); `sparring` still reads no card text (the existing guard). Add a `boost` route
  counter to `tools/selfplay.js` on the engine's own phrase (`Boost: <card> banished`), pinned
  against the engine's spelling (v3.81), and confirm it is non-zero after the fix and 0 before it.
  Sabotage: the threshold, the hand/deck split, and the reader move.
- **The ladder line in CLAUDE.md and FINISH.md that names the policy declining boost** should be
  updated in the same release, so no doc still says the seat never boosts.

**H4. SHIPPED as v5.38 (`fa7b7e0`), CEO-verified 2026-10-24.**
- 3635 drills, 0 fail, 5 skipped; scenes 107/107.
- 21 engine script tags and `.nojekyll` are in the pushed commit; CI drills and Pages are green.
- Gravy Bones (11.3) and Fai (18.3) match the experiment exactly.
- **The shipped reader is wider than the experiment, and that is measured rather than assumed.** The
  merge into one `keepsActionPoint` adds an AURA attack carrying a +1{p} counter, which is Cosmo's
  printed go-again rider, `auraAttackOf().gaWithCounters`.
  - On the full ladder Enigma reads 11.7 against 8.7 for the experiment and 9.7 for v5.37.
  - Her own-seat A/B with and without that branch overlaps: [7,5,6] against [6,3,4]. The direction
    is consistent; the size is unresolved at 3 seeds.
  - It is a faithful reading of a printed rider, so it stays.
- v5.38 full ladder: briar 26.0, dash 23.0, dorinthea 20.7, kayo 18.7, fai 18.3, arakni 18.3,
  viserai 18.0, enigma 11.7, gravy 11.3, bravo 10.3, azalea 8.0, lyath 8.0, blaze 7.3, boltyn 5.7,
  iyslander 4.0.

**H4. Sequence the go-again chain: the attack that keeps the action point goes first, and a
next-attack grant waits for an attack to take it.** One release (v5.38). Measured by an investigator on v5.37
(`0d82fbf`) and re-measured by the CEO in a fresh copy; numbers below are the CEO's. Re-measure in
the real tree before shipping. The experiment, gated on `SPX`, is
`experiments/H4-gravy-experiment.patch` on this branch (applies cleanly to `0d82fbf`); ship the
RULE, never the gate.
- **The gap, half 1 (ranking).** `sparring.offence` ranks attacks on printed power alone, so a
  go-again attack (Golden Tipple, Saltwater Swell, 1-3 power) sits behind a bigger attack or an ally
  deploy that spends the action point, and is then stranded. In Gravy Bones' 42 games, 231 of 305
  plays that spent the last action point were made while an affordable attack that keeps its own
  point was in hand (Golden Tipple stranded 229 times, Saltwater Swell 139).
- **The gap, half 2 (grants with no taker).** H2's "go-again non-attack first" step asks only
  whether any card with power exists, so a pure next-attack grant is played when no attack can take
  it: an ally card in hand or an unaffordable attack counts. Pirate-ally grants (Avast Ye!, Loot the
  Arsenal, Loot the Hold, Yo Ho Ho!): 162 played, 40 used. Flying High: 56 played, 26 used. With the
  rule: 69 played / 61 used, and 46 / 46.
- **The rule.**
  - Among the attacks the seat can make, the one that keeps the action point goes first. That means
    its own unconditional go again, an arsenal stamp, or a waiting `gaNext` / `gaNextQ` grant it
    matches.
  - Ties fall back to the existing order: power, then cost, then uid.
  - A non-attack whose WHOLE payload is next-attack grants (`buffNext` / `gaNext` ops, no conditions,
    no optional cost) is held until an attack the grant's qualifier admits is legal now and
    affordable without the grant card.
- **Two judge readers, and one may be the existing one.**
  - The experiment adds `judge.attackKeepsActionPoint(g, seat, uid, from)` beside H2's
    `keepsActionPoint`, plus `judge.grantTakers(g, seat, uid, from)` (null unless a pure grant; else
    the legal attacks its qualifier admits, as `{uid, from, cost}`, through `qualMatches`).
  - **Prefer ONE reader of "does this play keep the action point"**: extend `keepsActionPoint` to
    answer for attacks and board allies too, rather than shipping a sibling with a near-identical
    name (v3.61, two records of one fact). If the merge moves H2's non-attack answers (a non-attack
    can match a `gaNextQ`, e.g. Mage Master Boots), measure it; if it moves the ladder, keep two
    readers and say why in the header.
  - **Either way, fix the latent defect the investigator found in `keepsActionPoint`.** It answers
    TRUE for Limpit, Hop-a-long and Cutty Shark in hand, because `fx.ga` carries the go again from
    the ally's ATTACK line, while `execute` grants a deploy nothing (`abilityGa`). Repro: seed
    `gravy-arakni-0`, turn 9; `keepsActionPoint(Limpit, "hand")` is true, and the deploy takes ap
    1 -> 0. It is latent today only because H2's caller filters to power <= 0. Pin it.
- **Measured** (3 seeds; wins a seed):

  | | v5.37 | with the rule |
  |---|---|---|
  | Gravy Bones, own seat only (`tourney.js gravy '' 3`, of 14) | 3 · 4 · 2 | 6 · 6 · 8 (two runs byte-identical) |
  | Gravy Bones, full ladder, rule on every seat | 5.3 [4,6] | 11.3 [11,12], disjoint |
  | Fai, full ladder | 12.7 [11,15] | 18.3 [18,19], disjoint |
  | Bravo · Lyath · Iyslander, full ladder | 13.3 · 10.7 · 6.7 | 10.7 · 8.0 · 4.0, none disjoint (zero-sum) |
  | refusals · violations · stalls | 0 · 0 · 1 | 0 · 0 · 2 |
  | `npm test` (rule gated) | | 3618 pass, 0 fail, 5 skipped |

- **The two stalls are draws in which no seat can deal damage, CEO-checked, and both seats are not
  empty-handed in the strict sense.**
  - `iyslander-azalea-1`: both decks and hands are empty and both arsenals hold one card. Iyslander's
    is On the Horizon (a Block). Azalea's is Lace with Frailty, which is LEGAL, but it is a grant with
    no attack to take it, so the rule holds it.
  - `gravy-briar-2`: Gravy's Cutty Shark, Quick Clip costs 1 to attack and he cannot raise it. Briar's
    Scorpio needs a Lightning attack on the chain.
  - CR 4.5.3 has no deck-out loss. `aiseat.test.js`'s draw check reads deck and hand only (not the
    arsenal), so it would accept the first; say so in that drill's comment, or tighten the drill to
    "no seat has a legal play that can deal damage" if that is cheap.
- **Drills.**
  - The reader(s):
    - own go again keeps the point;
    - an ally deploy does not;
    - a board ally whose attack line prints go again does;
    - a waiting bare `gaNext` does;
    - a `gaNextQ` entry matches or misses by its qualifier;
    - a conditional go again does not.
  - `grantTakers`:
    - null for a card that prints anything besides grants;
    - never lists the grant itself;
    - respects the qualifier: a Pirate-ally grant with only a non-Pirate attack lists nothing.
  - The policy:
    - holds a pure grant with no taker and plays it with one;
    - ranks a 1-power go-again attack before a 5-power one without go again.
  - Sabotage each: drop the `kap` key, drop `grantOK`, count the grant card as its own taker, and
    restore the ally false positive.
  - `keycensus.test.js` gains `abilityGa` and `qualMatches` as judge-only readers, with the reason.
- **Recorded, not built (feed text, for the next feed batch).** Deploying an ally prints "<ally>:
  the weapon's attack — its cost is paid when it swings". This is `parser.js:721`'s noop reason for
  every `Action - …: Attack` line, so an ally's attack line is called a weapon's. Repro: Gravy Bones v
  Dorinthea, seed 0, turn 5, "Riggermortis: the weapon's attack — …". The rules are right; only the
  line is wrong.
- **Also seen, not built:**
  - Golden Tipple's optional discard is always declined.
  - Offence never proposes a graveyard play (watery grave).
  - Every ally deploy spends the last action point, 40 of them while a board ally could still attack.
  Candidates for H5+ once measured.

**H5. SHIPPED as v5.39 (`10f41e2`), CEO-verified 2026-10-24:** 3640 drills, 0 fail, 5 skipped;
scenes 107/107; 21 engine script tags and `.nojekyll` in the pushed commit; CI drills and Pages
green; the full 3-seed ladder is byte-identical to the CEO's re-measure of the gated experiment
(nobody moves beyond it). v5.39 ladder: briar 26.0, dash 22.7, dorinthea 20.0, kayo 19.3, fai 17.7,
arakni 17.7, viserai 17.0, iyslander 12.3, gravy 10.7, enigma 10.3, bravo 9.3, azalea 7.3,
blaze 7.3, lyath 6.7, boltyn 5.3. Stalls: 1 (`gravy-briar-2`, a no-damage draw).

**H5. A non-attack that spends the action point: the biggest printed arcane goes first.** One
release (v5.39). Measured by an investigator on v5.38 (`fa7b7e0`) and re-measured by the CEO in a
fresh copy; the numbers below are the CEO's. Re-measure in the real tree before shipping. The
experiment, gated on `SPX`, is `experiments/H5-iyslander-experiment.patch` on this branch and
applies to `fa7b7e0`. Ship the RULE, never the gate.
- **The gap.** When the seat has no attack to make, `sparring.offence` ranks its non-attacks
  CHEAPEST first, so it spends Iyslander's one action point on the smallest damage. In her 42 games
  she made 153 non-attack plays that spent the point, and in 79 of them a legal non-attack printing
  more arcane was in hand or arsenal: +1 x13, +2 x10, +3 x20, +4 x15, +5 x21. That is about 258
  arcane, roughly 6 a game, left unplayed. A typical case is a 1-arcane Frosting played with a
  5-arcane Ice Bolt legal in the same hand.
- **The rule.** Among the non-attacks the seat would spend its action on, play the one printing the
  most UNCONDITIONAL arcane damage first. Ties fall back to the existing order: cost, then pitch,
  then uid. A non-attack printing no arcane ranks as 0.
  - H2's go-again step runs before this, so a card that keeps the action point still goes first.
- **The reader.** `judge.arcaneOf(g, seat, uid, from)` returns the card's printed arcane through
  `parser.arcAmount`. That is the same reader Blaze's ability prices with: unconditional ops only, so
  a gated "instead deal N" is not counted and an X is not guessed. A card the seat does not hold in
  that zone (hand or arsenal) answers 0.
  - `keycensus.test.js`'s one-board reader pin moves deliberately, because `arcAmount` is now also
    asked by judge (the v5.37 `boostPays` and v5.38 `abilityGa` precedent). Give the reason line.
- **Measured** (3 seeds; wins a seed):

  | | v5.38 | with the rule |
  |---|---|---|
  | Iyslander, own seat only (`tourney.js iyslander '' 3`, of 14) | 5 · 1 · 2 | 6 · 6 · 8 (two runs byte-identical) |
  | Iyslander, full ladder, rule on every seat | 4.0 [3,5] | 12.3 [9,14], disjoint |
  | every other hero, full ladder | | moves by at most 1.4, inside the band (MAX 5) |
  | refusals · violations · stalls | 0 · 0 · 2 | 0 · 0 · 1 (`gravy-briar-2`, the existing no-damage draw) |

  - The probe confirms the mechanism. Plays made while a higher-arcane alternative was legal went
    79 -> 0, and 5-arcane plays went 25 -> 54.
  - Blaze, the other arcane deck, does not move (7.3 -> 7.3). Do not claim the rule helps him.
- **Drills.**
  - `arcaneOf` reads the printed number (two cards differing only in arcane), ignores a gated
    "instead" rider, and answers 0 for a card not held.
  - The policy plays the 5-arcane card over the cheaper 1-arcane one in the same hand.
  - A go-again non-attack still goes first (H2 is unchanged).
  - Ties fall back to cost.
  - Sabotage: the sort key dropped, the key inverted, and the reader counting a gated rider.
- **Also measured, not built (H6+ candidates for Iyslander):**
  - A Block card (On the Horizon) set in the arsenal is never played from there.
  - Crucible of Aetherweave's amp is activated and then wasted on 278 of her turns.
  - Both A/Bs overlapped at 3 seeds (`all-hypotheses.patch` in the investigator's scratchpad), so
    they stay recorded rather than built.

**S8. SHIPPED as v5.40 (`844ee9d`), CEO-verified 2026-10-24.**
- 3650 drills, 0 fail, 5 skipped; scenes 107/107.
- 21 engine script tags and `.nojekyll` are in the pushed commit; CI drills and Pages are green.
- The repro's Bolt of Courage#29 now lands in `banish`.
- The new self-play fault NO-ZONE reads 0. It read 202 on v5.39: 134 soul banishes, plus 68
  transcends, a second vanishing-card defect it found. A transcended card now keeps its uid.
- Ladder: Boltyn 5.3 -> 5.7, nobody else beyond 0.6. The policy, not the gate, is Boltyn's binding
  constraint (H6).
- The cost choice is recorded as `soul-banish-cost-auto-picked` (stated).

**S8. A soul card banished as a cost goes to NO zone, and Duty Bound Blitz's gate reads the soul
instead of the event. ENGINE, ships BEFORE H6 (v5.40).** Found by the Boltyn investigator on v5.39;
CEO-reproduced with `experiments/S8-soul-repro.js` (`node experiments/S8-soul-repro.js <tree>`).
- **The vanishing card.** `effects.js:3396` pays `abSoulCost` with
  `actMut(n).soul = act(n).soul.slice(_sc)` and puts the cards nowhere. Boltyn's hero ability and
  Radiant Touch both pay it.
  - Repro: in Boltyn v Dorinthea, seed `boltyn-dorinthea-0`, turn 5, the hero ability banishes
    Bolt of Courage#29, which ends up in NO zone.
  - `effects.js:1871` (`soulSpend`) is the same shape. v4.50 measured zero claimants for it, so it is
    probably latent; fix it through the same body anyway.
  - The cards go to the BANISHED zone. A banish from the soul is a banish, and both lines say so in
    the feed.
  - **No guard here sees a card in no zone.** `invariants.js` catches a card in TWO zones, and one in
    none falls out of the census silently. That is CLAUDE.md's own warning from v2.21 and v3.07.
    Consider a self-play fault for it: a non-token, non-ephemeral uid present in one state and in no
    zone in the next. It would have caught this, and it is how this family stops recurring. Size it
    honestly; if it is more than a small instrument, record it as its own item instead.
- **The gate.** Duty Bound Blitz prints "Play this only if a yellow card has been put into your soul
  this turn". That is an EVENT. `effects.playIfOk`'s `soulPitch` (`effects.js:9877`) asks whether a
  yellow card stamped `_soulT === turn` is IN the soul now.
  - Boltyn's ability banishes the freshest soul card. So in the same repro, a yellow card is charged
    and then banished, and `judge.legal` refuses the face-up Duty Bound Blitz with "no yellow card
    has been put into your soul this turn". Weaker than printed, and live in his deck.
  - Record the event: for example, `hist` keeps the pitch of every card put into the soul this turn,
    written by the three soul writers (`effects.js:3833` charge, `:8183` ascend, `prompts.js:1051`
    pick to soul). CR 4.4.4 clears it with `hist`, and the gate reads it.
  - v4.90's source census of the three writers is the place to hold all three to it.
- **Which soul card is banished is the engine's choice, not the player's.** The front, which is the
  card just charged. Search the repo for a verbatim CR quote about who chooses a cost's object before
  building anything.
  - If the choice is cheap through v4.85's `discost` pending shape, build it.
  - Otherwise record it beside `cost-discard-auto-picked`, for example as
    `soul-banish-cost-auto-picked` (stated, with a probe).
  - The event-gate fix above makes the choice matter less.
- Drills: drive the repro (the card lands in `banish`; the gate opens after a yellow is charged and
  banished in one turn; it stays shut with no yellow put in); census the soul writers; sabotage each.
  Re-measure the ladder; expect Boltyn to move, since Duty Bound Blitz becomes playable more often.
  Name any hero that moves.

**H6. SHIPPED as v5.41 (`5a76ddf`), CEO-verified 2026-10-25:** 3658 drills, 0 fail, 5 skipped;
scenes 107/107; 21 engine script tags and `.nojekyll` in the pushed commit; CI drills and Pages
green; NO-ZONE 0. Boltyn 5.7 -> 11.3 [10,14] on the full ladder, disjoint; nobody else separates.
v5.41 ladder: briar 26.0, dash 22.7, dorinthea 20.3, kayo 18.7, arakni 18.0, fai 17.3, viserai 16.7,
iyslander 11.3, boltyn 11.3, gravy 10.3, enigma 10.0, bravo 8.7, azalea 7.0, blaze 5.7, lyath 5.7.

**H6. Boltyn: charge first, then swing the weapon the charge pumped. POLICY, ships AFTER S8
(v5.41).** Measured by the investigator on v5.39 (`10f41e2`) and CEO re-measured in a fresh copy;
re-measure on top of S8 before shipping, because S8 changes his games. The experiment is
`experiments/H6-boltyn-experiment.patch` on this branch, gated on `SPX` (and `SPH`). Ship the RULE.
- **The gap.** Boltyn's deck turns on "if you've charged this turn", and the policy ranks attacks on
  printed power alone. Over 42 games and 377 Boltyn turns:
  - 302 turns make exactly one attack.
  - Only 148 turns are charged, and 109 of those end without Raydn swinging, though Raydn is 0 power
    and +3 once charged.
  - Take Flight, which has go again only once charged, went first in 47 of the 113 turns it was held.
  - Uncharged 4-power attacks were walled on 90 of 92 swings.
- **The rule.**
  - Before the seat has charged this turn, an attack that offers an additional-cost charge outranks
    the other attacks, if the hand can pay its cost and keep a card to charge. One whose go again the
    charge switches on goes first among those.
  - Once charged, such an attack counts as keeping the action point.
  - A weapon whose swing the charge pumped above its printed base swings before any hand attack that
    does not keep the point.
- **The reader.** `judge.chargeView(g, seat, uid, from)` gives, off the parse:
  - `charged` (`hist.charged`);
  - `offers` (`fx.chargeCost`);
  - `gaIf` (a `charged`-gated `ga`);
  - `base` (`effects.basePowOf`);
  - `power` (base, plus +1{p} counters on a weapon, plus every charge-gated `self` pump once charged).

  `chargeRoom` in sparring uses printed numbers only. Consider whether `chargeView` should fold into
  an existing reader (v3.61); one record per fact.
- **Measured on v5.39** (3 seeds; wins a seed):

  | | v5.39 | with the rule |
  |---|---|---|
  | Boltyn, own seat only (of 14) | 1 · 2 · 2 | 6 · 4 · 8 (two runs byte-identical) |
  | Boltyn, full ladder, rule on every seat | 5.3 [4,7] | 11.0 [10,13], disjoint |
  | everyone else | | inside the band (MAX 4); only Boltyn charges, so all 546 non-Boltyn games are identical |
  | refusals · violations · stalls | 0 · 0 · 1 | 0 · 0 · 1 (the same `gravy-briar-2` draw) |
  | `npm test` with the gated patch | | 3640, 0 fail, 5 skipped |

- **Measured, not built (A/B overlapped H1 alone):**
  - Charge the colour a rider or a held gate asks for; this cut missed-yellow charges from 61 to 2,
    but did not move wins.
  - Set a play-restricted card face down into the arsenal last.
- Drills: `chargeView` answers per field; the policy picks the charge-offering attack first when it
  can keep a card to charge, swings the pumped weapon once charged, and does neither when uncharged
  with no charge card. Sabotage the rank, `chargeRoom`, and the weapon candidate.

**S9. SHIPPED as v5.42 (`469d8e3`), CEO-verified 2026-10-25:** 3665 drills, 0 fail, 5 skipped; scenes
107/107; all 21 engine script tags and `.nojekyll` in the pushed commit; CI drills and Pages green; the
3-seed ladder byte-identical to v5.41 (the AI never played from banish). The repro under the H7 policy
reads 25 banish plays and 0 replays on v5.42, where v5.41 finds a replay by the third game.

**S9. A card played from banish under "you may play it this turn" goes back into banish STILL
PLAYABLE, so it can be played again, without limit. ENGINE.**
Found by the Blaze investigator on v5.41 (`5a76ddf`); CEO-reproduced.
- **The defect.** Both filing paths put a card played from banish (or the graveyard) back into
  banish: `effects.js:~5433` (`execute`, non-attacks) and `fileAttack` `:~6583` (attacks). Its
  play-permission stamps (`_playTurn`, `_asInstant`) travel with it, so `parser.playableFromZone`
  (`:~9646`) answers "playable" again the same turn.
  - Repro: `SPX=blaze node experiments/S9-banish-replay-repro.js <tree>`, run against a tree carrying
    `experiments/H7-blaze-negative.patch`, whose policy plays from banish. It prints "blaze-boltyn-0
    turn 7: Snapback#15 played from banish, back in banish with _playTurn=7, legal to play AGAIN:
    true".
  - `execute` is shared, so a HUMAN on either board can do it today. Crouching Tiger (Pouncing
    Paws; cost 0, go again) then gives unlimited attacks in one turn. With that policy on every
    seat, 35 Fai games livelock at turn 1-2.
  - It is invisible to today's ladder only because the AI never plays from banish (Blaze's pick
    parses `min:0`, and `autoAnswer` declines it). It is sev-3, illegal play allowed.
- **The fix that needs no ruling.** "You may play it this turn" is ONE permission. Strip the
  play-permission stamps when the played card is filed after it resolves, on BOTH paths, through one
  helper.
  - Drill it on the real routes: Blaze's ability (Snapback), Pouncing Paws (Crouching Tiger), and
    Mounting Anger / Rising Resentment's banished attack.
  - Each is playable once, then refused with a sentence.
- **The feed and the state disagree for Crouching Tiger.** It is ephemeral, and the feed says "it
  ceases to exist" while the card lands back in banish. Make the two agree with whatever destination
  rules.
- **Minor, same release.** `mkBanish` (`effects.js:~2438`) mints with the deck ENTRY's lowercased
  name (`{...rec}` keeps "crouching tiger"); v5.28 fixed only the "springs into" line. Use the
  database's name, as v3.33's token mint does.
- **The destination is a RULING, not a build** (see NEEDS A RULING). The filing comment calls
  banish-on-resolution "the printed rule for the cards that reach back into those zones". Measured
  over the pool, no card that grants a play from banish prints that: Blaze's ability, Pouncing Paws,
  Mounting Anger, Rising Resentment, Gate to i'Arathael. The repo has no verbatim CR quote either
  way. Keep the destination unchanged and record it as stated with a probe, e.g.
  `played-from-banish-files-to-banish`.

**H7 (Blaze): a CLEAN NEGATIVE once S9's defect is neutralised; nothing to ship.** Measured on v5.41
by the investigator; the experiment is kept at `experiments/H7-blaze-negative.patch`.
- On the frozen engine, "play the banished card, and hold instants on the opponent's turn" read
  Blaze [5,2,3] -> [10,9,8]. 293 of 401 banish plays in the probe were REPLAYS through the S9
  defect.
- With the defect neutralised, the result is [7,5,5], which overlaps and is not real.
- "Hold instants on the opponent's turn" also costs Boltyn his defensive instants (Toe the Line,
  Glisten): his interval falls [10,14] -> [5,7]. It must not ship as a blanket rule.
- Measured leaks, recorded:
  - 9.8 energy unspent per Blaze turn.
  - Cindering Foresight's amp lapses on the opponent's turn 261 times.
  - Crucible's {r} amp pitches the last card in hand 207 times.
  - Every "arcane before attacks" or "spend energy" variant was negative in probes.
- Re-measure after S9 ships; the honest answer today is that the policy's Blaze gap is not yet
  found.

**THE USER'S BUG REPORT, 2026-10-25** (`dawnblade-bug-kayo-t1-1792898007684.json`, v5.40, the table, Kayo v
an AI Blaze, opponent first). Four observations; all four are real, and they make three items.
> *"my blaze opp whispered on t1 and I got to opt, also while opting unjustly I couldn't figure out how to
> reorder cards. Lastly I think guardwell on the predatory plating might be coded slightly wrong - the piece
> should remain in play with -2 defense after blocking with it but one time it went to grave after blocking
> … I do like the 'usable' equipment and hero cards etc to show up in the hand rail but they don't in the vs
> ai mode."*

**S10. SHIPPED as v5.43 (`c5d4e02`), CEO-verified 2026-10-25:** 3673 drills, 0 fail, 5 skipped; scenes
107/107; both repros now answer the right seat; all 21 engine script tags and `.nojekyll` in the pushed
commit; CI drills and Pages green; the 3-seed ladder byte-identical to v5.42. New census
`test/promptside.test.js` (every `promptQ` push names a side) and `test/platingseat.test.js`.

**S10. Two seat defects, ENGINE, after S9 (v5.43). CEO-reproduced and fixed in a scratch copy:
`experiments/S10-opt-seat-controlpow.patch` (3 lines), suite 0 fail / 5 skipped.**
- **(a) An opt resolved by seat 1 opens on SEAT 0, over seat 0's deck.** The two opt specs
  (`effects.js:2070`, `opt`; `:2105`, `lookOrder`) carry no `side`, and `prompts.buildPrompt` defaults a
  missing side to 0. In the report, Blaze (seat 1) played Whisper of the Oracle and the sheet offered Kayo
  the top three of KAYO's deck. Blaze's energy still landed, because it is credited at the queue.
  - It is a free opt for whoever sits in seat 0, at the table and over the network alike. The trainer
    cannot reach it, because its seat 1 never opts.
  - Every existing opt drill runs at seat 0, the one seat where the default happens to be right.
  - Repro: `node experiments/S10-opt-seat.js <tree>` prints `actor 1 opt: prompt.side=0 cards=Wild Ride,
    Buckwild, Bare Fangs`.
  - Fix: `side: actorOf(n)` on both specs.
  - Census the family: every `promptQ` push in `effects.js` names a `side` or goes through a `*Spec(…,
    side)` builder. Measured, these two were the only ones without one. Pin that set, so that a new spec
    without a side fails a drill rather than defaulting to seat 0. Drive the opt at seat 1 on both variants.
- **(b) "Activate this only if you control a card with 6 or more {p}" counts the OPPONENT's attack.**
  `activateIfOk`'s `controlPow` (`effects.js:9814`) adds `s.pend.card` whoever declared it.
  - Repro: `node experiments/S10-plating.js <tree>`. Dorinthea (seat 1) swings a 6-power attack.
    Kayo's Predatory Plating "Destroy this: Gain {r}" is then LEGAL for seat 0 in the attack, defend,
    reaction, damage and resolution steps. It must be refused in all five, with the card's own sentence.
  - Fix: count `pend.card` only when `pend.by` is the asking seat, the test `chainAtkOf` already makes.
  - Positive control: Kayo's own 6-power attack still enables it (checked).
  - This is half of the user's Guardwell report; S11 has the other half. **Guardwell itself is right:**
    the SKA006 printing reads "When the combat chain closes, if this defended, put -1{d} counters on it
    equal to its {d}". The piece stays in play at 0. Upstream's `keyword.csv` has an empty Guardwell row;
    record the printing in CLAUDE.md the way Heave and Retrieve were.
- **Measured:** the 3-seed full ladder is BYTE-IDENTICAL with the patch (630 games, 0 refusals, 0 violations,
  1 stall gravy-briar-2, as v5.41). The policy never reorders an opt and never fires the Plating on the
  opponent's turn, so neither defect could move a ladder number. Both are human-facing.

**S11. SHIPPED as v5.44 (`5f0ea7a`), CEO-verified 2026-10-25:** 3679 drills, 0 fail, 5 skipped; scenes
107/107; both babel blocks compile; all 21 engine script tags and `.nojekyll` in the pushed commit; it
touches `index.html` only, and the 3-seed ladder is byte-identical to v5.43. The Shipper drove it at 393x852:
Kayo's Plating declares and survives, the rail offers its ability on Kayo's turn, and Gravy replays
Limpit from the graveyard. Its "Limpit keeps its point" finding is the Compass working as printed
(FEED TEXT item 20).

**S11. The table's hand rail and gear tiles, UI (v5.44).** Reported by the user; CEO-read in source.
- **The rail.** The trainer's hand rail appends `playables` (`index.html:5443`): weapon swings, each
  equipment ability's powCard, the hero power, and cards playable from the graveyard or banish. The
  table's rail (`:7409`) shows the hand and the arsenal only. Build the same rail at the table.
  - Each entry is an ACTION, lit when `mine(a)` (judge.legal) and dim otherwise, two-tap to commit. The UI
    reads no card text (v3.84), so judge decides what is legal.
  - **The graveyard and banish half is a missing ROUTE, not only a missing button.** `judge.legal`
    accepts `from: "grave"` / `"banish"`, but the table has no control that sends one. A human Gravy
    Bones cannot replay a watery-grave ally there, and a human Kayo cannot play Crouching Tiger. Offer
    exactly the cards `judge.legal` accepts from those zones, so a 30-card graveyard does not flood the
    rail.
  - Keep the armour grid's tiles as well. The user likes the rail, so the rail is the addition.
- **The tile's one tap picks the ABILITY over DEFEND** (`:7133`, `cellAct = swing ? : ability ? : defend`).
  In the defend step, once the attacker passes, the defender holds priority. If the piece's instant is
  legal there, the tile commits the ability. With S10(b) unfixed that is exactly how the Plating "went
  to grave after blocking": a double tap meant to block destroyed it for {r}.
  - Rule: while `defend` (or "stop defending") is legal for the piece, the tile's tap is the
    declaration. The ability is reached from the rail entry above, which is the trainer's shape: two rows
    for two routes.
  - Pin it with a census in the style of `test/tapdoor.test.js`.
- Drive it on the phone page at 393x852 (the v4.28 step): Kayo blocking a 6-power swing with the
  Plating. The tap declares it, the rail offers the ability only on Kayo's own turn, and no tap is dead.

**S12. SHIPPED as v5.45 (`cbbc0ae`), CEO-verified 2026-10-25:** 3692 drills, 0 fail, 5 skipped; scenes
107/107; both babel blocks compile; all 21 engine script tags and `.nojekyll` in the pushed commit; CI and
Pages green; the 3-seed ladder byte-identical to v5.44. The Shipper drove a reorder at 393x852 on both
boards.

**S12. Opt can only send cards to the bottom; it cannot ORDER the ones kept on top. UI + prompts (v5.45).**
- The ruling `effects.js:2059` records: "look at the top X, then put them back on top or bottom IN ANY
  ORDER". The sheet (`PromptSheet`, `index.html:2367`, shared by both boards) offers only the top/bottom
  toggle, and `applyPrompt` keeps the kept cards in the order they were dealt. It is weaker than printed,
  on every opt card in the pool, and the user looked for the control and found none.
- **The model.** `prompt.order`, a permutation of the kept indices (default: dealt order), and one
  reader `promptMove(prompt, i, dir)` in `prompts.js`, used by both boards.
  - `applyPrompt` writes the kept cards in `order`.
  - The table needs a new action in `PROMPT_ACTIONS`; `test/promptctl.test.js` will demand the control
    (v4.61).
  - The ORDER of the cards sent to the bottom stays a stated approximation: no pool record reads the
    bottom of a deck (`applyPrompt`'s own note).
- **The control** (CEO's call, one-hand phone):
  - The sheet shows the cards in their RESULTING order, left to right as drawn, each labelled
    "1st draw", "2nd draw"… or "bottom".
  - Tapping a card still toggles top/bottom.
  - Each kept card carries two arrows under it, "◀" (earlier) and "▶" (later), each at least 36x28.
  - The hint says both: "Tap a card to send it to the bottom. ◀ ▶ change the order you draw them in."
- **`keepTop` (Spire Sniping) gets the arrows too.** Its "tap to put it under the rest" toggle stays
  as it is.
- **Policy:** `autoAnswer` keeps the dealt order, so the ladder is unchanged by construction. Say so,
  and prove it by running it.
- **Design note for the stage (Appendix C.1):** on the wheel, the arrows become the wheel's order. A
  spin decides the draw order, and a tap on the top card sends it to the bottom. The CEO updates
  STAGE.md.

**H8. SHIPPED as v5.46 (`97b4b75`), CEO-verified 2026-10-25:** 3696 drills, 0 fail, 5 skipped; scenes
107/107; both babel blocks compile; all 21 engine script tags and `.nojekyll` in the pushed commit; the
3-seed ladder is identical to the CEO's H8 measurement. New drill: `test/defending.test.js`.

**H8 (Lyath). While it defends, the seat plays only a card that helps the link. POLICY, after S12
(v5.46). CEO-measured on v5.44; the patch is ready: `experiments/H8-lyath-defending.patch`
(3 files, 78 lines).**
- **The gap.** `sparring.reaction` plays the cheapest legal card in every reaction window, and
  on the opponent's turn that includes any instant.
  - So Lyath spent his Guardian Instant Auras (The Suspense is Killing Me, Edge of Their Seats,
    Tension in the Air, Act of Glory) and Concealed Object while being attacked. That was 194
    plays and 105 pitches on the opponent's turn in 28 games; Briar pitches once there and Kayo
    plays nothing.
  - He began his own action phase with two cards or fewer in about 70 of 219 turns. He never made
    a second attack in a turn, and made none in 67.
  - Probes: `experiments/H8-handsize.js`, `H8-turns.js`, `H8-zero.js`, `H8-conds.js`,
    `H8-read.js`. Each takes `<tree> <hero>`.
- **The rule.** While the seat is defending (`pend.by` is the other seat), the reaction branch
  proposes only a card that helps this link: a defence reaction, or a card whose payload prevents
  damage. Everything else waits for the seat's own turn.
- **Judge reader:** `judge.defendsNow(g, seat, uid, from)` is true when `fxParse(card).dr` holds,
  or when an op is one of `ward`, `revWard`, `arcShield`, `awd`. Drill it on Drag Down, Oasis
  Respite, Toe the Line and Throw Caution (true) and on Edge of Their Seats and Concealed Object
  (false), and pin the op set.
- **Measured (3 seeds, `node tools/tourney.js lyath '' 3`):**
  - Lyath's own seat: [2,3,3] -> [5,6,6], DISJOINT.
  - Rejected: E2, "play instants before the attack on your own turn", read [1,2,4] alone and
    [4,4,3] together with E1.
  - With the rule on Azalea's or Gravy's own seat only, the results are byte-identical; on
    Boltyn's, [4,9] -> [5,8], overlapping.
- **Full ladder with the rule on every seat:** 0 refusals, 0 violations, **0 stalls** (v5.44: 1),
  and no hero's interval separates. Means v5.44 -> rule:
  - up: lyath 5.7->7.7, blaze 5.7->7.7, bravo 8.7->10.7, enigma 10.0->10.7;
  - down: gravy 10.3->7.7, azalea 7.0->5.0, boltyn 11.3->9.7, iyslander 11.3->10.7;
  - the top seven are within one win either way.
  - The dips are opponents improving, not the rule on their own seat (above).
- **The census moves.** `test/speccensus.test.js` loses `ctrStamp` (v4.58's shape). The patch adds
  a 39th leg, Fai v Enigma with Enigma's chair first (seed `ctr-7-8-1`), measured as the first
  pairing that still reaches it. Every other field is unchanged, and the suite is 0 fail.
- Drills:
  - Lyath defending holds Edge of Their Seats and plays Drag Down.
  - On his own turn the held aura is still playable.
  - Sabotage the `defending` test, the reader's `dr` half, and each op.

**S14. SHIPPED as v5.49 (`4616e81`), CEO-verified 2026-10-26:** 3710 drills, 0 fail, 5 skipped; scenes
107/0; babel ok; scripts + `.nojekyll` present; CI and Pages green; ladder byte-identical to v5.47. The
CEO's mislabel probe reads 0 of 16 `chargeFirst` calls on a card without a charge (was 38 of 54).

**S14 (original item). The call's reason names a charge for a card that offers none. VOICE ONLY (with feed 19-20).**
Found by the CEO on v5.47, tracing Fai. `sparring.js` `pickWhy` tests `rankC(x) < 3 && x.cv &&
!x.cv.charged` before `x.kap`; `judge.chargeView` answers an object for every hand/arsenal card
(`offers:false` for one with no charge), and `rankC` is 0 for any attack that keeps the point. So
every go-again attack, for a seat that has not charged, is labelled `chargeFirst` ("Swing the attack
that lets you charge first…"). Measured over 15 self-play games, one per hero: 54 `chargeFirst`
calls, 38 on a card that offers no charge (Fai 16, Gravy 7, Arakni/Briar/Azalea 4, Viserai 2,
Enigma 1). Repro: Fai v Kayo seed 0, turn 1, Ronin Renegade. Order the key `kap` first, then the
charge rank; the action never moves, so the ladder stays byte-identical. Drill: `chargeFirst` only
names a card whose `chargeView.offers` is true (Boltyn positive, Fai's Ronin Renegade near-miss).
Sent to the Shipper 2026-10-26 with feed 19-20.

**H12 + H13 + H14a SHIPPED as v5.50 (`c24c6b4`) by Shipper 3, CEO-verified 2026-10-31** (see HANDOFF).

**H12 (policy, every hero with a free optional pick). MEASURED REAL — ship it.** `judge.autoAnswer` answers a
`min:0` pick with an empty selection, so the AI declines every optional pick, including ones it has
already paid for. Census, 60 self-play games on v5.47 (pick | zone->to | rider | times declined):
- **paid, then its payload declined:** Death Dealer's put (the {r} paid) 18, Bull's Eye Bracers' put
  (the piece destroyed) 8, Blaze's hero power banish 18.
- **free cards declined:** Rise from the Ashes (Phoenix Flame back to hand) 2, Flamecall Awakening's
  deck search 3, Jack Be Quick's graveyard banish for +1 and go again 4, Sigil of Silphidae's
  graveyard banish for 1 arcane 3, Crash and Bash's reveal for a Seismic Surge 8, reloads 5.
- **priced, left alone:** Pick Up the Point / Up Sticks and Run retrieve ({r}), Condemn to
  Slaughter, Golden Tipple's discard, Mounting Anger / Rising Resentment's hand banish.
- Experiment (judge.js, `SPX`-gated): take the pick when it is cost 0, no `filters`/`discard`/
  `maxAll`, and is either a dead zone (grave/deck/banish) to hand or banish, a reveal, or hand to an
  empty arsenal. Best card by printed power, ties on uid. Blaze's banish is NOT in it: the policy
  never plays from banish (H7).
- **Result (CEO, v5.47, `experiments/H12-free-picks.patch`, census `experiments/H12-optpicks-census.js`).**
  - Azalea own seat, 12 seeds: [6,4,3,3,2,2,2,4,1,2,2,2] (2.8) -> [11,6,9,9,3,9,12,10,9,6,10,9] (8.6),
    up on 12 of 12 seeds. One seed (s4: 3) keeps the own-seat intervals touching.
  - `PCLS=ars` alone gives the IDENTICAL result, so the hand-to-arsenal put (Death Dealer, Bull's Eye
    Bracers, reload) carries all of it. `dead` and `rev` are free by construction and move nothing
    measurable (Fai 8.3 -> 9.3 at 6 seeds, Briar/Viserai/Bravo noise at 3).
  - Full ladder with every seat on (the shipping configuration), 3 seeds: Azalea [11,6,5] (7.3) ->
    [21,15,21] (19.0), DISJOINT. Every other hero inside the band. 0 refusals, 0 violations, 0 stalls.
- **Build it ungated in `judge.autoAnswer`** as a named reader (e.g. `judge.freePick(p)` answering the
  class or null), so a pick's freeness is stated once. Keep the exclusions exactly: any `cost`,
  `filters`, `discard`, `maxAll`, a caller-supplied pool (`zone == null`), a board or gear zone, a
  hand-to-banish or hand-to-graveyard move.
- **Drills (real cards):** taken: Death Dealer and Bull's Eye Bracers (the arrow reaches the arsenal,
  Death Dealer draws), Rise from the Ashes and Flamecall Awakening (a Phoenix Flame to hand), Crash and
  Bash (the reveal mints a Seismic Surge). Still declined: Pick Up the Point's retrieve ({r}),
  Condemn to Slaughter, Golden Tipple's discard, Mounting Anger's hand banish, Blaze's hand banish.
  Sabotage each class and each exclusion.
- **The call's voice:** `explain` keys a taken optional pick as `pickMin` ("Choose this one."). A key
  of its own reads better, e.g. "Take it. It costs you nothing."
- **The spec census may move** (Azalea's games change): more legs, not a looser claim.

**H13 (policy, Enigma/Bravo/Iyslander/Kayo). Ship WITH H12: the arsenal step never stores a card
that cannot leave it.** Found by the CEO on v5.47 (`experiments/H13-apleft.js enigma`): at the end
of Enigma's turns her arsenal held Test of Strength 48 times and On the Horizon 43. The arsenal
step takes the highest-power card in hand, so a hand with no attack stores a BLOCK card (or an
Inner Chi), which has no play, cannot be pitched or declared as a defender from the arsenal, and
clogs the slot for the rest of the game.
- **The fix:** `judge.arsenalUsable(g, seat, uid)` answers `types.isPlayable`, and the arsenal step
  filters on it; with no usable card it leaves the arsenal empty and the card stays in hand to block
  or pitch. Patch: `experiments/H13-arsenal-usable.patch`; with H12: `experiments/H12-H13-combined.patch`.
- **Measured: noise in wins, dominant by construction.** Enigma [5,4,4,7,6,5] (5.2) -> [5,6,5,5,7,5]
  (5.5) at 6 seeds; Bravo and Kayo byte-identical, Iyslander noise. Full ladder with H12+H13 on every
  seat: 0 refusals, 0 violations, 0 stalls; Azalea 19.0 as with H12 alone.
- **Why ship a noise move:** "[Hero]'s call" shows this branch to the player, and it currently says
  "Keep your biggest attack face down" while storing a Block card. H11's reason. Give the arsenal
  step's reason a second key for a non-attack ("Keep it face down. It can be played from there.")
  and say "arsenalSkip" when only unusable cards are left.
- **Drills:** Enigma's hand of Test of Strength + On the Horizon leaves the arsenal empty; a hand
  with an attack still stores it; Inner Chi is never stored. Sabotage the filter.

**H14a (policy, Boltyn). Ship WITH H12 + H13: charge the colour the card asks for.** Found by the
CEO on v5.47 tracing Boltyn. The charge answer takes the LOWEST pitch, and Beaming Bravado ("if a
yellow card is charged this way, this gets +1{p}") and Light the Way (go again on hit if a yellow
was charged) pay off only for a yellow, so the AI charged a red over a yellow in hand.
- **The fix:** `judge.chargePitchWanted(g)` answers the pitch the pending card's `chargedPitchN`
  condition asks for (null if none); the charge answer prefers that pitch, then the lowest, then uid.
  Patch: `experiments/H14a-boltyn-charge-colour.patch`; all three: `experiments/H12-H13-H14a-combined.patch`.
- **Measured: noise in wins.** Boltyn [6,3,4,2,5,8] (4.7) -> [5,4,7,2,7,8] (5.5) at 6 seeds. Full
  ladder with H12+H13+H14a on every seat: 0 refusals, 0 violations, 0 stalls; Boltyn 9.3, Azalea 19.0.
- **Why ship it:** the call says "Charge your lowest-pitch card" while the card in play prints "if a
  yellow card is charged". Give it a reason of its own ("Charge a yellow card. This card pays off
  for yellow.").
- **Drill:** Beaming Bravado with a red and a yellow in hand charges the yellow; Bolt of Courage
  (asks no colour) still charges the red. Sabotage the preference.
- **Not built, recorded:** Duty Bound Blitz ("play this only if a yellow card has been put into your
  soul this turn") in hand also wants a yellow charged, from ANOTHER card; and a charge attack with no
  go again can spend the last action point before the Raydn swing the charge pumped (Boltyn T7,
  Dorinthea seed 0). Both are sequencing judgements, measure before building.

**H15 (policy): a last-resort ability never pitches a card. NEGATIVE, not shipped.** CEO, measured
on top of H12+H13+H14a (`experiments/H15-no-pitch-fallback-NEGATIVE.patch`, census
`experiments/H15-abpitch-census.js`). The census over 120 games found the gear/hero fallback paying
by pitch often: Crucible of Aetherweave (Blaze 70, Iyslander 54), Lyath's hero ability 23, Death
Dealer 15, Fai 10, Enigma 9 + Uphold Tradition 6, Bravo 6, Beckoning Haunt 4.
- Holding every such activation, own seat at 3 seeds: Iyslander [5,4,8] -> [8,7,8] (overlapping);
  Blaze, Fai, Enigma flat; Lyath 4.3 -> 3.3, Viserai 8.3 -> 6.0, Azalea 8.7 -> 6.0, Bravo 5.3 -> 3.7.
- Read: a pitched ability is often worth its card. Lyath's end-of-turn boo makes a Might token for his
  next attack, and Death Dealer's put (H12) needs its {r}. If anything, the lead is Crucible's amp
  alone (it lapses at end of turn with no arcane left to play), and it overlaps.

**H16 (policy, Blaze/Fai): take Blaze's banish and play from banish, WITHOUT H7's "hold instants".
NOISE, not shipped.** On H12+H13+H14a: Blaze [1,2,5,1,4,3] (2.7) -> [2,3,3,3,5,3] (3.2) at 6 seeds;
Fai identical. H7's reading stands.

**H17 (policy, Gravy): rank an ally DEPLOY apart from a swing. NEGATIVE both ways, not shipped.**
On H12+H13+H14a, Gravy 179 of 277 turns end with an ally able to attack and no action point. The
offence ranks an ally card in hand by printed power as though deploying it were a swing
(`experiments/H17-ally-deploy-last.patch`, `judge.allyDeploy`). Deploy last: [3,2,4,1,4,2] (2.7)
-> [3,3,5,0,2,2] (2.5); deploy first (`DEPFIRST`): [1,3,2,2,3,3] (2.3). The ordering is not
Gravy's lever. His 1-life allies die to any swing at them, which the opponent's policy correctly takes
(CR 7.3.2a), and 12 of his cards print no defence.

**H19 (policy, Lyath): boo with the hero ability before an attack that wants a boo. NOISE, not
shipped.** Mocking Blow gets +N "if you've been booed this turn"; 15 of its swings came before any boo
in 28 games. `judge.wantsBoo` + `judge.heroBoos` (`experiments/H19-lyath-boo-first-NOISE.patch`)
moved the boo first: "no boo this turn" 15 -> 0, damage per swing 1.8 -> 2.1, but wins [4,3,6,4,6,2]
(4.2) -> [5,3,4,5,7,4] (4.7) at 6 seeds. The ability's {r}{r} is paid by a pitched card either way.

**H18 (policy, Blaze/Iyslander): an amp-only ability waits for an arcane card to take it. CONSISTENT
PAIRED GAIN, interval rule NOT met; queue for the next policy release.** Found by the CEO tracing
Blaze on H12+H13+H14a. With no attack in hand the gear fallback runs before the non-attack branch,
so Crucible of Aetherweave ("the next card you play this turn with an arcane damage effect … plus
1") was activated FIRST every turn, pitching a card. On turn 3 (Blaze v Dorinthea seed 0) it pitched
Emeritus Scolding, the arcane card, to amp an Arcane Polarity that deals none.
- **The rule:** `judge.abAmpTakers(g, seat, uid)` answers null unless the piece's whole payout is
  `amp`, else its effective cost and the arcane cards (`arcaneOf > 0`) in hand and arsenal. The
  fallback holds it unless the seat can pay BOTH the ability and one taker out of floating plus the
  rest of the hand. v5.38's `grantOK` (a pure grant waits for its taker), one route over.
  Patch: `experiments/H18-amp-takers.patch` (on top of the combined H12-H14a tree, `SPX4`-gated).
- **Measured at 12 seeds, own seat:** Blaze [1,2,5,1,4,3,2,4,8,1,2,1] (2.8) ->
  [2,3,5,3,6,2,6,6,7,5,2,4] (4.3), paired +1.4 (8 up, 2 down, 2 level; paired t about 2.8).
  Iyslander [5,4,8,5,7,3,4,7,6,4,2,6] (5.1) -> [7,7,9,4,8,5,6,7,4,7,8,5] (6.4), paired +1.3 (8 up,
  3 down; t about 2.1). Min/max intervals overlap for both.
- Ship it with the next policy release on the principle and the call: today "[Hero]'s call" tells the
  player to pitch their damage card for an amp nothing will take. Give the held case no key (it is
  simply not proposed); the activation keeps `gearAbility`, or better "Amp it. An arcane card follows."
- Drills: Crucible with only a non-arcane card left is not activated; with an affordable arcane card
  it is, and the arcane card then deals +1; Spellfire Cloak / Talismanic Lens are unaffected.

**S15 (engine): Display Loyalty's granted rider and the Fealty token it creates. Fai's deck. Weaker
than printed, visible in the audit.** Found by the CEO in a refreshed `npm run audit` on v5.49 (the
committed AUDIT.md still reads v5.01; refresh it with the next release).
- Display Loyalty prints "If you control 2 or more Draconic chain links, this gets go again and
  \"When this attacks a hero, create a Fealty token.\"" The head (`drac2` -> `ga`) reads; the rider
  is `fx.quotedUnread`, refused on purpose at v3.10 ("triggers on *attacks* rather than hits").
  It is the LAST unread quoted rider in the pool.
- The machinery exists now: a condition entry carries `atkHero` (v3.46), and the condition loop runs
  an attack's conditions at declaration, which is when a granted "when this attacks a hero" fires.
  So the rider is one more `{cond: "drac2", op: <token Fealty>, atkHero: true}` entry.
- **Build Fealty with it, or not at all** (v3.72: building a source makes what it creates
  reachable). Fealty reads `none` today: "Instant - Destroy this: The next card you play this turn
  is Draconic" and "At the beginning of your end phase, if you haven't created a Fealty token or
  played a Draconic card this turn, destroy this." Without the clock a Fealty sits in the arena
  forever. The grant is for the next CARD (not attack) and must be spent by it (v4.06's `dracNext`
  lesson). `hist.playTy` already records the structured types, Draconic included; "created a Fealty
  token this turn" needs a record of its own.
- The AI never activates an arena ability (v4.47), so the ladder will barely move; the human playing
  Fai gets the printed card. Drills: the rider fires only at 2+ Draconic links and only at a hero; the
  token's ability makes the next card Draconic once; the clock keeps it while the condition holds
  and destroys it when it does not.

**S13. SHIPPED as v5.47 (`91fb2ba`), CEO-verified 2026-10-26:** 3705 drills, 0 fail, 5 skipped;
scenes 107/0; both babel blocks compile; 21 engine scripts + `.nojekyll` in the pushed commit; CI
and Pages green. Ladder at 3 seeds byte-identical to the CEO's H8+S13 measurement
(`full-s13b`), 0 refusals / 0 violations / 0 stalls. The trainer's box is labelled "Coach's call"
and still runs `advise`, because `sparring.explain` needs a judge state and the trainer's seat 1 is
the tuned `[3,4,5]` dummy. The table's box is "<Hero>'s call".

**S13 (original item). "[Hero]'s call": the advisor box says what the hero AI would do in your seat. UI + sparring
(v5.46).** RULING (user, 2026-10-25): *"Instead of 'Claude's call' replace it with '[kayo]'s call'
which tells the player what the hero ai would do in each situation."*
- **The call is the policy, run for the player's seat.** At the table (local sessions, seat 0, the
  same gate the Advisor has today at `index.html:7380`), the box runs `sparring.act(g, mySeat)` and
  says that action in words. The AI seat across the table runs the same function, so the box and the
  opponent cannot disagree about how the AI plays. It reads nothing the player cannot see; the policy
  is already held to that.
- **One body: `sparring.explain(g, seat)` → `{action, line, why}`.**
  - `action` is exactly what `act` returns. A drill drives self-play and asserts
    `explain(g,s).action` deep-equals `act(g,s)` on every state.
  - `line` names the action with card NAMES only, and names are not card text. It is the imperative
    addressed to the player: "Play Bare Fangs", "Pitch Wild Ride", "Block with Predatory Plating",
    "Swing Mandible Claw", "Use Kayo's ability", "Put Bare Fangs in your arsenal", "Boost it",
    "Opt: keep all three on top", "Pass", "End your turn".
  - Every action type the policy can emit has a line. Census it both ways: drive self-play over the
    ladder seeds, collect every `a.t`, and fail on any type with no line.
- **`why` is the branch that decided, never a guess written afterwards.** `act` gains an OPT-IN
  note out-param (v3.58), `act(g, seat, o, note)`, and each branch sets `note.why` to a key. The
  keys and their sentences live in one table beside `act`. Measured branches, each with a reason
  the code already states:
  - **pending:** the cheapest pitch that covers the cost; boost when half the remaining deck pays
    for it (H3); the lowest-pitch charge (v4.99); declining a price it cannot weigh (v4.24).
  - **prompt:** decline what is optional; take the printed minimum; keep an opt's order.
  - **arsenal:** the biggest attack goes face down.
  - **defend:** blocks to stay out of lethal; takes up to N rather than spend a card; equipment
    first, because iron wears instead of leaving.
  - **offence:** a non-attack that keeps the action point goes first (H2); arcane first (H5); the
    go-again chain (H4); charge, then swing the pumped weapon (H6); the biggest affordable attack;
    an ally that dies to this swing (v3.81); non-attacks last (v3.80).
  - **reaction:** the cheapest legal reaction, one per link.
  - **nothing to do:** pass or end the turn.
  - Each sentence is coach-voiced and plain, with no version numbers and no identifiers.
    `test/noopvoice.test.js`'s rules apply.
- **Waiting is a call too.** When the seat cannot act (`act` returns null), the line says who holds
  priority: "Dorinthea is deciding."
- **The label.** "✦ Kayo's call", taken from the seat's hero name before the comma, as the rail's
  `them.name.split(",")[0]` does. `build.js:815`'s turn-one read is "Kayo's read", and
  "Claude's read" goes with it.
- **The trainer cannot run the policy** (its state is `mode`/`bphase`, not the CR machine). It
  keeps `advisor.js`, relabelled "✦ Coach's call", so no box claims to be the hero AI where it
  is not. The CEO reports that choice to the user. A drill: the string "Claude's call" appears
  nowhere in `index.html`.
- **THE ENGINE HALF IS BUILT AND MEASURED (CEO, 2026-10-25):** `experiments/S13-explain-H11.patch`,
  402 lines over judge.js, sparring.js and speccensus, REBASED onto v5.46 (`97b4b75`): it applies cleanly,
  the suite is 0 fail, and the ladder is identical to the prototype.
  - `sparring.explain(g, seat)` returns `{action, key, why, line}`. A module-level `NOTE` is set
    only inside `explain`, and every return site calls `tag(key, action)`, so `act` alone is
    unchanged. The reason table is `sparring.CALL_WHY`, 46 keys. `BY_TYPE` gives the reason for
    a site a drill pins verbatim (`addPay`).
  - **Checked by `experiments/S13-explain-check.js <tree>`.** Over 30 self-play games and 15,076
    states, for both seats: 0 mismatches between `explain(...).action` and `act(...)`, 0 actions
    without a reason, and 0 with no line. Make it a drill. Eleven keys are not reached by that
    sample, which is expected.
  - **Names that collide with the guards were renamed:** `allyAttack` is a banned parser name, and
    `WHY` is read as a bare call in index.html's prose. Keep `CALL_WHY`.
  - **H11 is folded in, because the call shows this branch to the player.** The gear fallback
    activated any legal equipment ability, so Blossom of Spring, Garland of Spring and Predatory
    Plating were destroyed for {r} at the end of a turn with nothing to spend it on.
    `judge.abPieceForRes` holds a self-destroying ability whose whole payout is resources. A blunter
    first draft also blocked Beckoning Haunt's aura return, and the census showed it (`xPay` left).
    - The full ladder with H8+H11 is 0/0/0, and every hero's interval overlaps H8 alone.
    - The census swaps its `keepTop` leg to `fs-5-0-1` (Azalea v Kayo, Kayo's chair first). The
      suite is 0 fail.
  - **What is left for the Shipper:**
    - the drills: equality over self-play, every action type has a line, the reason sentences
      under `noopvoice`'s rules, and sabotage of `tag` sites;
    - the UI: the box label, the table wiring, the trainer relabel and the "Claude's call" absence
      drill;
    - the phone drive.
- **Drive it on the phone page at 393x852:**
  - Kayo v the AI: the box updates on every state, at the action phase, the defend step, a pitch
    payment, an opt sheet and the arsenal step.
  - Doing what the box says never meets a refusal.
  - The ladder is byte-identical (the note out-param is unused there). Run it to prove that.

**H9 (Azalea): a CLEAN NEGATIVE.** CEO-measured on v5.44 with H8 applied, 3 seeds.
- **The lead.** Azalea's hero ability, her engine, is used 26 times in 28 games. The policy proposes
  a hero ability after every attack, and once her arsenal arrow has been shot the ability has
  nothing to put on the bottom. She takes 38 "no aim counter" misses, and Crow's Nest is offered
  19 times.
- **The experiment.** An action-speed hero ability whose own go again is unconditional goes before
  the attack. The reader is `heroKeepsAP`; Azalea and Bravo qualify, and Boltyn's attack-reaction
  ability does not.
  - Always first: Azalea [2,3,4] -> [0,1,2], WORSE, because it cycles away the arrow she would
    have shot. Bravo [7,2,7] -> [7,1,7].
  - Only when the arsenal card is not a legal attack: Azalea [2,2,4], Bravo [6,2,5], both noise.
- Nothing ships. Her gap is still open: aim counters, and the 185 arrows she blocks with
  from hand, are the next leads.

**H7b (Blaze) re-measured after S9, on H8: overlapping, not shipped.** Playing the card Blaze's
ability banishes "this turn" (the H7 patch's `playNowPick` and banish play):
- 6 seeds: [3,2,5,3,6,3] (3.7) -> [5,5,6,6,9,4] (5.8). The intervals overlap at [4,6].
- H7's stricter "reactions only on the opponent's turn" hold adds nothing on top of H8
  (identical numbers).
- The same patch without H8, on v5.44: [5,2,3,1,4,2] (2.8) -> [7,5,5,7,10,5] (6.5). The intervals
  touch at 5.
- Recorded rather than shipped, under the standard every H item has met.

**H10 (Bravo): noise, not shipped.** CEO-measured on H8, 6 seeds.
- **The lead.** He deals 1.4 a swing (8.4 power into a 5.9 wall) and uses his hero ability 18
  times in 28 games. The ability flips a face-down arsenal card, and one with crush gets +2{p} and
  dominate.
- **The experiment.** Flip first when the arsenal is face down, then attack with the card stamped
  this turn.
  - It fires: ability uses 18 -> 75, damage per swing 1.4 -> 1.9.
  - Wins [7,2,7,7,4,2] (4.8) -> [5,1,7,8,6,3] (5.0), overlapping.

**H8+.** One gap at a time, one investigator at a time, each rebased on the latest release.
Waiting, by the v5.44 ladder: Bravo (8.7), Gravy (10.3, 7.7 under H8); Lyath has H8, Azalea H9 and Blaze H7b are recorded;
then Blaze again after S9. **Order: H12 + H13 + H14a (one policy release; feed 19-20 shipped v5.48, S14 v5.49), then S15,
then the next census lead, one at a time.**

## v3 — STAGE INCREMENT 1 INPUTS (CEO, 2026-10-17)

The v2 queue is complete. These come from the Stage design (`design/STAGE.md` on branch
`design/stage`, Appendix B), measured over the 210-game self-play corpus at `4d42c58`. Every
line reference below was re-read on `origin/main` at `4d42c58`. They are the feed and state
work of **increment 1, "Truth first" (v5.31)**, which changes no look. Same rules as v2: one
item per release unless it says batch, re-verify first, and update `tools/selfplay.js`'s route
regexes in the same commit as any wording change (v3.81).

**S1. `strike` records the power it subtracted the wall from as `pend.power`.** Neither
`pend.total` (the declared power) nor `pend._struck` (stamped before the late bonuses,
`effects.js:7442`) is that number. Counting prevention, an equation `power − wall → dealt`
is wrong on 282 of 4,224 hero strikes against `total`, 97 against `_struck`, and 0 against
the total `linkPumps` returns (`pre.total` in `strike`). One key at `judge.js:2220`. State
hashes change once, deliberately: re-pin them in that commit and say so.

**S2. The shared feed names hidden cards: 2,124 lines, 10 shapes, every game.** Compass and
Scout the Periphery are already recorded (`look-named-in-shared-feed`, v5.30). Not yet:
- `(b) <card> is set in the arsenal, face down.` — `judge.js:3457`, 1,347 lines, 210 games.
  Name the seat, not the card.
- Opt and Spire Sniping's reorder: `prompts.js:1179-1184` (214 lines). The "sent to the
  bottom" branch (`:1184`) never fired, but it names cards the same way.
- Azalea's ability names the face-down arsenal card it sends to the deck: `effects.js:1435`
  (46 of 61 lines of that shape).
- Hand-to-deck moves with no printed reveal (Rising Sun, Setting Moon; Stroke of Foresight's
  mode): `prompts.js:1218-1221` (29 lines).
- Boulder Drop's crush names the card forced from the defender's hand: `effects.js:1283` (3).
Batch into one release. Check the trainer's feed for the same lines.

**S3. Second person in the shared feed: 1,716 engine-voice lines in 27 shapes.** Both seats
read the feed (v2.83). Largest first, with where the text is written:
- noop reasons: `parser.js:1713` (299), `parser.js:2510` (263), `parser.js:880/882` (152),
  `parser.js:3146` (44), `parser.js:1925` (2);
- `condWhy` phrases: `effects.js:3002-3025` (13 shapes, about 445 lines);
- `effects.js:581` (118), **`effects.js:8151`** (118, Dorinthea's "your hero ability frees
  it"), `effects.js:2699` (86), `effects.js:2675` (52), `effects.js:2241`, `2324`, `4033`,
  `4359`, and the next-attack labels from `parser.js:4086-4087` via `effects.js:1629`.
The 845 quoted token lines (`effects.js:1996`, `created on X's board — <printed line>`) are
the card's own printed text and are NOT a defect. Batch; widen `test/noopvoice.test.js` so a
noop reason cannot say "you"/"your".

**S4. Hard-coded names and a lowercased name in engine strings.** `effects.js:581` prints
"Kayo makes Might" and `parser.js:1713` prints "Gravy Bones'": a hero and a token named
inside the engine (golden rule). `effects.js:2430` prints `norm(v)`, so the feed reads
"Your next crouching tiger". Rides with S3.

**S5. Every attack prints its declaration twice.** `judge.js:3377` ("attacks with / swings")
and `effects.js:5076` ("— N power on the chain"), 4,443 of 4,443 attacks. Keep one line that
carries both facts. Mind the `swing`/`attack` route counters (v4.46).

**S6. A defender the feed never names.** When the wall totals 0, `strike` prints no Wall line,
so a card that defended for 0 (a halved card hit by Shred, 3 strikes in 2,100 games) is never
mentioned. Print the wall when anything was declared.

**S7. Doc fixes (ride with any release).** `ROADMAP-MULTIPLAYER.md:232` still calls the
2026-07-25 "no AI opponent" decision "still right"; it was reversed 2026-08-14. CLAUDE.md
points to `HANDOFF.md` ("THE NEW DIRECTION") for that reversal; it lives in
`HANDOFF-MERGE.md:188`.

**Not for the shipper (UI, increment 5):** the trainer's `onState` funnel calls
`DawnInvariants.errors(st)` (`index.html:6809`), so the warn band is still unread on the page
(v4.39). The Stage judge's eye reads `check()`.

## THE ORDER — v2 (work this list; numbers in brackets point at the item text)

Done: [1] v5.12, [2] v5.13. Also shipped from the trigger-order measurement: v5.09, v5.10,
v5.11. **Order items 1–7 are SHIPPED** as v5.14 (N1), v5.15 (N2), v5.16 ([3]), v5.17 ([4]),
v5.18 ([5]), v5.19 (N3) and v5.20 ([6]). The CEO verified v5.20: 3541 tests, 0 fail, 5 skipped,
fairness clean, scenes 107/107, every script tag present in the pushed commit.
Then **item 8 ([7]+N4+N5) v5.21, 9b ([8] Shred) v5.22, and 10 (N6) v5.23** shipped. The CEO
verified v5.23: 3559 tests, 0 fail, 5 skipped, scenes 107/107, every script tag present.
Then **11 v5.24, R1 v5.25, 12 v5.26, 13 v5.27 (recorded, unsourced), 14 v5.28 + v5.29, and
15 v5.30 (recorded)** shipped. **THE QUEUE IS COMPLETE.** The CEO verified v5.30: 3594 tests,
0 fail, 5 skipped, scenes 107/107, fairness clean, every script tag present. The approximation
ledger reads 24 stated, 1 open (`cloaked-display`, a UI job) and 29 closed.
**v3 (S1–S7) is SHIPPED** as v5.31 (S1 `pend.power`), v5.32 (S2 hidden cards), v5.33 (S3+S4 seat voice,
names) and v5.34 (S5 one declaration line, S6 a wall worth 0 is named, S7 doc pointers). The CEO verified
v5.34: 3607 tests, 0 fail, 5 skipped, scenes 107/107, fairness clean, all 21 script tags and `.nojekyll` in
the pushed commit, and the 210-game ladder byte-identical to v5.32 (0 stalls, 0 refusals, 0 violations,
every route counter unchanged). **Increment 1 of the Stage design is complete.** The three items under
NEEDS A RULING stay open.

1. **[N1] A declared defender's "Discard this" hand ability is legal and pulls it out of
   the wall.** Sev-3, both boards. CEO-verified on v5.13.
2. **[N2] The trainer's aura-attack door has no action-point gate.** Waxing Specter swings
   at 0 AP and leaves `ap: -1`. Sev-3, trainer only.
3. [3] Tokens in graveyards.
4. [4] Mark of the Huntsman paid with a card that's already gone.
5. [5] Late go again dropped at the table.
6. **[N3] Malefic Incantation's Runechant is made AFTER the "played or created an aura
   this turn" gate is read.** CEO-verified on v5.13.
7. [6] Run Through's "your next sword attack" rider.
8. [7] A played defense reaction is in the wall but not in the counts. Fold in **[N4]**
   and **[N5]**.
9. **[R1] THE MARK RULING (user, 2026-10-14) — build next, after item 8.** See "R1" below.
9b. [8] Shred is legal with nothing to target.
10. **[N6] `playTargetWhy` treats an untargeted `ctrPut` as targeted.** It refuses Uphold
    Tradition's flip on the trainer. This is the other half of v1's rejection note.
11. [9] Look Tuff's "unless you pay" tests floating resources only.
12. **[N7] Murkmire Grapnel's "can't be prevented" does nothing.** Verify first.
13. [10] Counters on an attacking aura after declaration.
14. FEED BATCH: [11]–[18] plus **[N8]–[N11]**. One or two releases.
15. [19] Record the Compass hidden-information leak; [N12] doc fix rides with any release.

## v2 ITEMS

**N1. A declared defender's "Discard this" hand ability is legal, and it pulls the card out
of the wall.** Source: review-b §1. CEO-verified on v5.13: `legal: null`, then the card is in
the graveyard while `blockH` still lists it, and amp is 1.
- v5.04 censused the hand readers and missed this door. `handAbilityOK`
  (`effects.js:~9494`) checks `handFree` for a "Discard a card" cost, but never asks
  `P.isDeclaredDefender` for a `cost:"self"` ability.
- So the seat blocks, sees the attack, withdraws the 3{d} for value (Arcane Twining amp 1,
  Agile Windup's Agility, Reaper's Call's mark), and the damage step skips the missing card.
- Rally the Coast Guard's "Discard a card", gated "while defending", must stay legal.
- Add the door to `test/defenderzone.test.js`'s census. Both boards: `judge.js:~1091` and
  the trainer's `activateHand`.

**N2. The trainer's aura-attack door has no action-point gate.** Source: review-b §2.
- The trainer's only AP gate is `costsAP(card) && act(s).ap<1`, which reads the AURA's own
  type line. Waxing Specter is a Mystic Illusionist **Instant** - Aura, but Cosmo's grant
  is an **Action** ("Once per Turn Action - {r}: Attack").
- So at 0 AP she swings, and `linkPayload` charges the point she doesn't have
  (`NEGATIVE-AP`, CR 4.4.3e).
- The table refuses it ("no action point left"). Refuse on `ap < 1` in the aura block, and
  the ally block for symmetry, whatever the card's own type. `index.html:~3977`, `~4207`.
- Repro: review-b §2.

**N3. Malefic Incantation's Runechant is created after the aura-turn gate is read.** Source:
feed-d §1. CEO-verified on v5.13 (viserai v dash, seed `d11`, first 1).
- Feed: "Runerager Swarm: condition not met (no aura played or created this turn)", then
  Malefic's verse comes off, then "+1 Runechant".
- `auraTurn` is evaluated in the condition loop (`effects.js:~4027`), and
  `ctrClock(n, "atkPlay")` fires Malefic afterwards (`~4617`).
- Runerager Swarm loses its go again; Hit the High Notes loses +2 and Shrill of Skullform
  +3. The next card that turn does see it.
- CR 7.2-style reasoning (a "when you play" trigger resolves above the card) says the
  Runechant exists before the attack resolves. So either fire the play clock before the
  loop, or settle `auraTurn` late like `pumped`.
- Measure which "when you play an attack action card" creators exist (the Runechant pop
  site at v2.23 is the precedent) and drive both orders. Repro: feed-d §1.

**N4. (with [7]) The trainer's defence-reaction doors count `handDefenders` off the wrong
structure.** Source: review-a F2.
- `playRx` and `playRxA` (`index.html:~3438`, `~3492`) pass
  `s.stack.filter(l=>l.k==="def"&&l.gi==null)`. Those are the DUMMY's defenders on the
  PLAYER's attack.
- In the defence window the player's declared hand defenders are `you(s).blockH`, which is
  what the trainer's own wall and judge's wall use.
- Latent today: only the Unity line emits `withHandDefender`, and both Unity records are
  equipment. Fix it while you are in [7].

**N5. (with [7]) `playAtSpeed`'s `handBlockers` forward is load-bearing and undrilled.**
Source: review-a F1.
- Sabotaging `handBlockers: o.handBlockers || 0` to `0` was SILENT on the full suite, yet it
  is the only way the trainer's reaction doors feed reprise (Ironsong Response +3 vs +0).
- Add the both-halves drill.

**N6. `playTargetWhy` treats every `ctrPut` as targeted.** Source: review-b §3.
- Uphold Tradition prints "Put a +1{p} counter on **an** aura you control with ward". That is
  untargeted, and the flip itself turns its Ward 1 on (ruling 2026-10-04).
- But the trainer's `tryPlay` (`index.html:~4050`) asks `playTargetWhy` for powCards too, and
  with no ward aura it refuses ("nothing it can target"). The table allows it, and so does the
  trainer on the opponent's turn: the trainer disagrees with itself.
- Re-Charge! prints the same untargeted shape and escapes only through its `buffNext`.
- Mark `ctrPut` targeted off the printed word "target", and keep the census of
  `playTargetWhy`'s claimants (review-b lists them) both directions.

**N7. Murkmire Grapnel's "can't be prevented" sets `n._unpreventable`, which nothing reads.**
Source: review-b, noted out of scope. Verify it first. If it is real, the damage is
preventable against its printed text (weaker). Drive it against a ward and a one-event shield.

FEED (add to the batch):
- **N8.** "N unspent 'this turn' grants expire". `preventDamage` never decrements `wardTurn`,
  so a fully spent Oasis Respite still counts. `held` sums `buffNext` as a NUMBER, so one +6
  grant prints "6 grants". `effects.js:~10298-10345`. (feed-d §3)
- **N9.** Lyath's boo line `effects.js:~2674`: "The crowd boos you — Reviled, and your Bravo
  cards know it." It is hard-coded second person in a shared feed, and **no pool card prints
  "Bravo"** (CEO grep), so the second half is false. Name the seat with `sv`, and check the
  45-literal ledger moves. (feed-d §4)
- **N10.** Pouncing Paws: "crouching tiger springs into your banished zone". Lowercase card
  name, and a hand-rolled "your" (use `sp`). (feed-d, out-of-scope note)
- **N11.** Wax On: "Wax On answers at instant speed — +3 defence" prints the card's own
  defence as if it were a bonus. Also the noop reason "Pouncing Paws — ability: playable this
  turn — the flag is set when the card is created" joins [12]. (feed-d notes)

DOC:
- **N12.** CLAUDE.md still tells readers to widen `parser.pumpRead` (deleted at v5.02), at
  ~line 7013 ("ADD IT TO BOTH LISTS — `parser.pumpRead` and `fairness.PUMP_OPS`") and ~483
  ("The fallback's existing magnitude test is what suppresses it"). Correct both in the next
  release's CLAUDE.md edit. (review-b §4)

INFORMATIONAL (no action): review-a F3 (the trainer's CR 7.3.2b refusal can't fire, because
its opponent's turn is one link) and F4 (`needEmpty`/`arsFree` coincide while `arsCap` is
always 1). Both are measured and stated; don't build anything for them.

## STATE DEFECTS — v1 item text (numbers referenced above)

1. ~~SHIPPED v5.12~~ **A played attack reaction's go again is the TARGET's, not its controller's** — CEO-verified.
   Stains of the Redback ×3 and Run Through ×3 grant go again to their target AND bank an
   instant's "+1 action point" for the player who played them (`ap 1 -> 2` on play; arakni v
   viserai seed `ar3`, first 1). That is a free action point and steals games. v3.74 fixed
   this for ABILITIES (`_attackRx`); a played AR card falls through to `fx.ga`.
   Sites: `engine/effects.js:~3635` (the ga chain), `~5437` (the AP arithmetic). Census the
   pool's attack reactions that carry `fx.ga`: does any print a go again of its OWN?
   Repro: FINDINGS-feed-a.md §1. Direction: stronger.

2. ~~SHIPPED v5.13~~ **Dash's starting item enters with no counters and no clock** — CEO-verified.
   `build.js:~829` places the item as a bare entry: Hyper Driver has no steam counters (a
   boost yields no {r}), and Boom Grenade has no steam counter and no `sd` stamp, so its
   printed "destroy this unless you remove a steam counter" never runs (3 start sweeps, still
   on the board). Route the placement through the same enters-the-arena body `execute` uses
   (`effects.js:~5315/5330`). Whether crank is offered at game start is a separate RULING:
   record it, don't guess it. Repro: FINDINGS-feed-b.md §3 (C hd.js, D bg.js).
   Direction: Grenade stronger, Driver weaker.

3. **Tokens reach graveyards (a token that leaves the arena ceases to exist)** — CEO-verified.
   End of enigma v lyath (seed s3, first 1): Lyath's graveyard holds 12 Might tokens. Pass
   Over then offers a token as a legal banish target. Ephemeral already has a "ceases to
   exist" path (`parser.isEphemeral`, `gy()`/`toGrave`); a token should share it. Census
   every writer into a graveyard and every reader that counts or picks from one, and consider
   an invariant (a token in a graveyard is an error). Repro: FINDINGS-feed-b.md §7 (H tokg.js).

4. **Mark of the Huntsman's "destroy this and mark them" is paid with a card that's already
   gone** — CEO-verified. Danger Digits' jab makes the dagger hit and its last sentence
   destroys it; the queued pay sheet then carries `destroyUid` for a card in the graveyard.
   Accepting destroys nothing (`gear.find` misses silently at `effects.js:~5948`), the mark
   still lands, and the feed claims "destroyed Mark of the Huntsman". Rule: an unpayable cost
   is inert, never free (v2.04). At minimum, refuse at answer time (the rider must not
   resolve) and lapse the sheet as declined, with a true feed line. Repro:
   FINDINGS-feed-a.md §3 (a3.js). Direction: stronger when accepted.

5. **A late go again is dropped at the table** — CEO-verified. Pulping and Bolt'n' Shot
   ("defended by fewer than 2 non-equipment cards" / "pumped") get `pend.ga = true` in
   `linkPumps`, but `judge.strike` rebuilds `pend` from the pre-pump `link`
   (`judge.js:~2200`), so the point never arrives (1 declared blocker → ap 0, want 1).
   `_struck` is dropped by the same line. Repro: FINDINGS-feed-b.md §1 (A pulp.js).
   Direction: weaker, CR-exact board only.

6. **Run Through's "your NEXT sword attack this turn gets +N{p}" pumps the attack it targets**
   — CEO-verified (rx layer pump 2, `buffQ` empty). That attack is already on the chain, so
   "next" is a later sword attack (Dorinthea's hero hands her one). Read it as a
   sword-qualified `buffQ` grant. Census the attack reactions printing "your next … attack"
   so the v3.11 "a reaction pumps the attack it's played on" rule keeps every card it was
   right for. Repro: FINDINGS-feed-b.md §4 (E rt.js).

7. **A played defense reaction is in the wall but not in the "defended by / with" counts** —
   reader-verified, not re-run here. Reprise ("defended with a card from their hand") and
   defLt2/defLt2any count `blockH`/`blockG` and never `blockRx`, while the wall already adds
   its defence. A resolved defense reaction is a defending card, so it should count, with
   timing as played. Sites: `judge.js:~2275` (`declaredWall`), `strike`'s `handBlockers`
   (`~2034–2129`), and the trainer's equivalents. Repro: FINDINGS-feed-b.md §2 (B rep.js).

8. **Shred is legal with nothing to target** — reader-verified. `rxNoTargetWhy` reads
   `modes`/`selfQ`/`gaQ`, and `fx.defDebuff` is a FOURTH home of a target qualifier, so Shred
   is played and spent with an empty wall or against a non-Assassin attack. This is the v4.88
   lesson again. Repro: FINDINGS-feed-a.md §2.

9. **Look Tuff's "unless you pay {r}" tests floating resources only** — reader-verified.
   "Look Tuff: can't pay 1" prints while the hand holds pitchable cards (pitch-on-demand
   ruling, 2026-08-01). Offer the payment the way the shared pay sheet does, and census the
   other self "unless you pay" clauses. Site: `effects.js:~4423`. Repro: FINDINGS-feed-c.md §1.

10. **+1{p} counters put on an attacking aura after declaration never reach the attack** —
    reader-verified, MEDIUM rules reading. Astral Etchings (instant speed with a Spectral
    Shield) on a Cosmo-armed attacking aura: the counters land and `pend.total` is unchanged.
    `powCtr` is read once at declaration (`effects.js:~4502`). Find a sourced CR quote in the
    repo about an attack-proxy's power following its source before building; if there isn't
    one, record it in `tools/approx.js` as stated and move on. Repro: FINDINGS-feed-b.md §5.

## FEED TEXT — batch into one or two releases

**Items 11–18 SHIPPED** in v5.28 (11–15) and v5.29 (16–18); CEO-checked against v5.44 source on
2026-10-25. **19 and 20 SHIPPED as v5.48 (`9f8f20a`), CEO-verified 2026-10-26** (3709 drills, 0 fail,
5 skipped; CI green; ladder byte-identical to v5.47). The feed batch is closed.

11. Pick result lines print raw state keys: `Swift Shot → deckTop from grave.` (also the
    sheet hint `From your grave → deckTop`). Use `promptZoneWord` and a destination word.
    `prompts.js:~1167`, `~492`. (feed-a §4)
12. Noop reasons leak engine voice into the feed: `off fx.noDrx`, `cost read by the weapon
    reader` (every swing), `activation gate — checked before the ability can be used`. Reword
    them, and widen `test/noopvoice.test.js` to ban dotted `fx.` fields and "reader".
    `parser.js:~3776, ~721, ~3672, ~3146`. (feed-a §7, feed-b §8a)
13. Payment-averts lines: `Kayo paid 1 — the rider resolves.` for Winter's Bite / Cold Snap,
    where the payment PREVENTS the consequence (`ops: []`, `elseOps`). `prompts.js:~1268`.
    (feed-c §2)
14. v5.06 leftover: `Throw Caution to the Wind: 1 of that damage is prevented — the other 2
    goes with this hit.` The unused points are lost with the event. `effects.js:~839`.
    (feed-c §3)
15. False skip line on discard6way cards: `Bare Fangs: no additional-cost discard to feed —
    bonus skips.` while the bonus lands (6 → 8). `effects.js:~4636`. (feed-c §4)
16. Start-phase trigger lines print BEFORE `— X's turn N —`, so they read as the previous end
    phase. Say the header first. `judge.js:~3647` vs `~3612–3640`; check the trainer too.
    (feed-a §5)
17. Waxing Specter's enters-clause condition is evaluated when it ATTACKS as a Cosmo weapon:
    `condition not met (no blue card in Enigma's pitch zone)` on every swing. State is
    unaffected; the line is noise. (feed-b §8b)
18. Equipment "Destroy this:" abilities print the effect, then `The piece shatters — cost
    paid.` The piece is only marked destroyed after `runOps`, so it is live during its own
    effect (latent state). Pay the cost first. `effects.js:~5244`. (feed-a §6)
19. Deploying an ally prints `<ally>: the weapon's attack — its cost is paid when it swings.`
    (CEO, 2026-10-24, from the H4 investigation.) It is `parser.js:721`'s noop reason for
    every `Action - …: Attack` line, and `classifyClause` cannot see the card's type.
    - Measured over the pool, 26 cards carry it: 10 allies, 13 weapons, Bait (a token aura) and
      Teklovossen.
    - It reaches the feed only on an ally DEPLOY, because weapons are equipped, never played, and
      tokens are minted. That is the 10 allies, for example Riggermortis (Gravy Bones v Dorinthea,
      seed 0, turn 5).
    - Fix: one neutral wording true of both, such as `its attack — the cost is paid each time it
      attacks`. No drill pins the string (`grep "weapon's attack" test/` finds only an unrelated
      test title). `noopvoice.test.js` holds the voice.
20. A Compass of Sunken Depths go again does not name the Compass (CEO, 2026-10-25, from the S11
    report). Playing Limpit from the graveyard with the Compass equipped prints "Go again — action
    point kept." with no source.
    - The Shipper read it as an engine defect ("an ally from the graveyard keeps its point"). Measured,
      the engine is right: with the Compass the point is kept (1 -> 1), and without it the point is
      spent (1 -> 0). Repro: `node experiments/S11-limpit-compass.js <tree>`.
    - A line that leaves out its source reads as a bug even to us, so name the grant's source, as
      `heroAbilityName` does for hero triggers (v5.08): "Compass of Sunken Depths: the first
      watery-grave card from the graveyard this turn goes again."

21. **Grant lines lowercase printed class names and hide the rider** (CEO, 2026-10-26, reading v5.49
    self-play feeds). `parser.qualLabel` joins `qual.g` as stored, so the feed prints "Next draconic or
    ninja attack action card +3." (Rise from the Ashes), "Next runeblade attack", "Next pirate ally
    attack", "Next lightning or elemental attack". The cards print the class capitalised ("Draconic or
    Ninja"); subtypes such as arrow and dagger are lowercase in rules text too, so capitalise only
    the CLASS and TALENT words (`ACTION_CLASSES` and the talent list are the vocabulary).
    - `effects.riderWords` falls back to ", and a granted ability" for any rider it cannot name, so
      Yo Ho Ho! and the Loot cards print "Next pirate ally attack, and a granted ability." Name the
      quoted rider's own words, or say what it does ("…, and its hit makes a Gold token").
    - "Next attack if it is blue +N." (Flying High) reads backwards; "Next blue attack +N" or
      "Next attack +N if it is blue".
    - Voice only. `effects.js:1658` is the line, `parser.js:4086` the label.

## RECORD, DON'T BUILD

19. Compass of Sunken Depths "looks at" the top card and the shared table feed NAMES it to
    both seats. This is a hidden-information leak at the table, by recorded design
    (`parser.js:~3113`). Record it in `tools/approx.js` (table board) with a probe. A per-seat
    feed is a UI decision. (feed-c §5)

## REJECTED

- feed-b §6, Uphold Tradition activated with no aura: its line is "Put a +1{p} counter on an
  aura you control with ward" — NOT targeted — and the flip itself turns its Ward 1 on. The
  activation is legal and not a paid no-op.

## R1 — THE MARK RULING (user, 2026-10-14)

> "Marks wear off when the hero is hit by an opponent's attack or an effect but otherwise
> sticks around — I'd say even if a hero transforms the mark will stay on!"

Record it verbatim, with the date, wherever rulings are recorded (`tools/rulings.json`, and
`tools/approx.js` if a stated record is affected). Nothing clears `marked` today; `sides.js`
is the only place it is ever `false`. Build it this way:

- **Cleared by a HIT from an opponent's attack.** CR 7.5.5: damage actually dealt. A swing
  blocked to nothing or fully prevented is not a hit and does not clear. A hit on an ally does
  not clear the hero's mark.
- **The hit fiction counts.** Danger Digits' "the dagger has hit" is a hit by definition.
- **Order inside the hit.** Snapshot marked-ness AT the hit, then clear it, then resolve the
  on-hit triggers.
  - "When this hits a MARKED hero" (Mark of the Black Widow, Mark of the Funnel Web) must
    still fire off the snapshot.
  - "When this hits a hero, mark them" (Mark the Prey, Scar Tissue, Two Sides, Hot on Their
    Heels, Mark of the Huntsman) re-marks AFTER the clear, so the hero ends that hit marked.
  - Drill both: a two-case drill can't tell clear-then-trigger from trigger-then-clear.
- **Persists through transformation.** Arakni becoming an Agent, and returning to the brood,
  changes nothing about anyone's mark. Pin it with a drill.
- **"Or an effect" — ANSWERED (user, 2026-10-14): "the effect would specifically need to
  remove a mark."** Non-attack damage (arcane, a Runechant) does NOT clear a mark. Only an
  effect whose text says to remove the mark does, and over the pinned pool NO card prints one,
  so there is nothing to build for that half. Record both quotes verbatim. Pin the premise as a
  drill: a census proving no pool record removes a mark, so the day one arrives it is a
  decision rather than a silent no-op. No `stated` record is needed.
- **Measure the ladder on both sides.** Arakni's whole deck reads marks (Agents,
  Black Widow, Funnel Web, Stains' discount, Graphene Chelicera), so expect her to move.
  Report it, and don't retune the policy inside the rules fix.

## NEEDS A RULING FROM THE USER (do not build)

- **ANSWERED 2026-10-31 and SHIPPED as v5.55:** *"Yes, an attack counts its own chain link."*
  **R5 (asked 2026-10-31, CEO). Does an attack count ITS OWN chain link?** Fai's "If you control 2
  or more Draconic chain links" cards (Cinderskin Devotion, Display Loyalty, Hot on Their Heels,
  Phoenix Flame, Enflame's rungs, Searing Emberblade's static) are read at declaration against
  `parser.dracLinks(chain)`, and the asking attack is not on the strip yet (`linkPayload` pushes
  it). So the SECOND Draconic attack in a row does not get go again; the THIRD does. Driven
  (`effects.execute`, Cinderskin/Display Loyalty/Enflame, 0/1/2 prior Draconic links): `ga` false,
  false, true. Against it: the user's ruling of 2026-07-25 ("the first attack each turn is chain
  link 1"), and the engine's own Rupture reader (`chainLinkGe`), which counts `chain.length + 1`.
  If the attack counts itself, the fix is one reader (`dracLinks` plus a Draconic `pend`) and every
  `dracN` gate, Fai's discount and Mounting Anger's bound move with it; Fai gets markedly stronger,
  so it ships with a ladder at 3+ seeds. No CR quote in the repo; do not build until ruled.
- **Latent, synthetic only (CEO, 2026-10-31):** a quoted rider whose payload is "gain 1{h}" is
  RELOCATED: `"…this gets go again and \"When this attacks, gain 1{h}.\""` parses as `{drac2, life 1}`
  with the go again lost and no `quotedUnread` flag (a loose life matcher claims the sentence ahead
  of the "gets go again and" branch). No pool card prints it; `npm run unanchored` only walks the
  pool. Record, don't build.

- **ANSWERED 2026-10-31, see R2-R4.** **Where does a card played from the banished zone go after it resolves?** The graveyard, or
  back to banish? Blaze's ability, Pouncing Paws' Crouching Tiger, Mounting Anger and Rising
  Resentment grant "you may play it this turn" from banish, and none prints a destination. The
  engine files it back into banish (`effects.js:~5433`, `fileAttack`), and the repo has no CR quote
  either way. S9 closes the replay loop without deciding this. Asked 2026-10-25.

- ~~**May the AI pilot a hero?**~~ **RULED 2026-10-18, see v4 at the top.** Original note: (Stage §8.3.) RULING 2026-08-16 says a seat the dummy fills is
  always the vanilla pile (CLAUDE.md:12059). The Stage design's vs-AI tiers, its L9 lesson
  and AI-vs-AI exhibitions need a hero-piloting AI. Asked 2026-10-17.
- **ANSWERED 2026-10-31, see R2-R4.** **Unity and a defence reaction from hand.** Unity prints "When this defends together with
  a card from hand". `handDefenders` counts declared hand cards (`blockH`) only, so a defence
  reaction played from hand later does not lift it (44 times at 3 seeds). Timing says that is
  right; v5.21's rule (every count of a wall sees a played reaction) points the other way.
- **ANSWERED 2026-10-31, see R2-R4.** **Is the soul hidden?** Not sourced in the repo. If it is, "`X charges <card> into X's
  hero's soul`" (`effects.js:1099`, 127 lines), "`<card> goes from the hand to the soul`"
  (`prompts.js:1218`) and Banneret's pay-off line (`effects.js:1647`) name hidden cards too.

- ~~**Mark never expires.**~~ **RULED 2026-10-14, see R1.** Original note: Nothing clears `marked` once it is set (`sides.js:171` is the only
  `false`), so Arakni's Agents and Black Widow / Funnel Web riders keep reading it for the
  rest of the game. The repo has no sourced rule for when a mark ends. Ask the user.

## SUPERSEDED HANDOFF (CEO session_013xG9xBJwLD8vUGmMy4KUA1, 2026-11-21, at v6.47)

**State:** live = **v6.47** on `main` (`git log origin/main -1`), livecheck ALL PASS (two-phone server game seated).
Function `table` version 46 = build `v6.47 · sage-v19`, stamped, `--check` OK. WIRE_V unchanged. **DATA_VER sage-v19.**
17 heroes. No unreleased work. Session branch `claude/adoring-edison-xzk7s2` == main plus nothing.

**Done this thread (v6.47, one release):**
- **Prism, Advent of Thrones OPENED** (17th hero). Readers 5–7 (Spectra CR 8.3.14, "loses and can't gain phantasm",
  Pierce Reality, Heralds' -1{p}, Lay Low, Herald of Judgment's lock, Luminaris' or-group) by a worker; the opening (pool,
  DATA_VER sage-v19, 40 census repins, each noted) finished here. **Found by the repins:** Ironhide Gauntlet dropped its
  quoted "When the combat chain closes, destroy this." (stronger than printed): now `breakAtClose` (test/ironhide.test.js).
- **UX overhaul started** — `docs/ux/UX-ROADMAP.md` is the plan (audit, what is built, steps 1–9; before/after shots in
  `docs/ux/`). Built: `EndPanel` (one result screen), `LifeHud` + `LifeNum` (life totals, flashes), tap feedback,
  `RailMore` (hand rail "+N"), board-pane fit on short phones, ONE primary loadout button named for the foe (it used to
  start the trainer with an AI hero picked). Roadmap steps 1–3 done, step 5 half (needs an engine hit/prevented fact
  on a chain entry, in `effects.js`).
- **Cheaper sessions:** `npm run quick` (inner loop, skips the server family, ~2.3 min vs ~5); `node tools/supabase-deploy.js`
  (cut + deploy + stamp; `--dry-run`); CHANGELOG.md trimmed to v6.30+ (54 KB, was 1.4 MB); this file (3 KB, was 209 KB).
- **Cup past 16 heroes** (CEO default, for the user to overrule): all heroes play the qualifier, the top 16 make the bracket.

**NEXT, in order:**
1. **UX roadmap step 4** (hero-select with art: check online, offline art is grey stand-ins), **step 5's second half**
   (chain-link hit/block/prevented flash: add the fact in `effects.js`, then the UI), then 6–9. One worker per step in a
   worktree works well: give it the roadmap and `npm run quick`; tell it NOT to touch engine/ while an engine worker runs.
2. **H-item: the AI never awakens a figment** (Prism wins ~44% of seated games without it). Measure per CLAUDE.md (SPX gate,
   3 seeds, then the ladder). Then Viserai BW's starvation (QUEUE-ARCHIVE "VISERAI BW POLICY": four leads tried, all null).
3. **Phase 4 (Outbreak, 2027-02)**: when the lists publish, ROADMAP-NEWDECKS.md.
4. Wire budget: the opening snapshot is ~15.8 KB of 16384 (table.test.js); the next cut is `heroRec` (~1.2 KB/seat).

**ASK THE USER (decisions made by default this thread — overrule any):**
- The cup: every hero plays the qualifier, the top 16 make the bracket (tools/tournament.js).
- Prism opens as an AI seat too, though the AI never awakens (she wins 44% anyway).
- Spectra resolves at once (`spectra-trigger-at-once`, stated, table only): no stack layer of its own.
- Prism's loadout block is "Usurp the Shadow Throne" (both new decks came from that upstream branch) — confirm the product name.

**Cheap habits (measured this thread):**
- Agents in worktrees for independent work (one engine, one UI) halve the wall time; the CEO merges. Agents can hit the usage
  limit mid-task: commit their worktree as WIP and finish by hand (this thread did).
- A digest of failing drills, not raw output: `node --test --test-reporter=spec test/X.test.js | awk '/failing tests/{p=1} p'`
  then grep `actual:|expected:` lines. A census repin is read, annotated in the drill, and only then moved.
- Opening a hero moves ~40 census pins (pool counts, families). Budget a session for it, or do it in the same worker that
  built the readers.

## (superseded 2026-11-21 by the v6.54 handoff) HANDOFF (CEO session_013xG9xCkP4yVbvz1X7saGFP, 2026-11-21, at v6.52)

**State:** live = **v6.52** on `main`, livecheck ALL PASS. Function `table` version 56 = `v6.52 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/serene-hopper-di9us5` == main.

**Done this thread (v6.50–v6.52) — the UX roadmap is FINISHED (steps 1–9):**
- **v6.50 sound** (`Sfx`: hit thud / block clank / prevention hiss, synthesized with Web Audio, no files; `LinkSfx` beside `LinkStamp` on
  both boards; ♪ mute on the nav row, `dawnblade.sound`). **Type scale** `--fs-*` (166 sizes named), no inline fontSize left.
- **v6.50 rules: watery grave counted only blue ATTACKS** (`hist.blueGY` bumped in `fileAttack` alone). `playZoneWhy` now also reads the
  graveyard's `_gy` stamps. **AI `gravePlays` (SPXGRAVE)**: Gravy 61 -> 79 of 288 own-seat games.
- **v6.51 motion**: `Glide` + `FeatCard` fly the committed card from its rail tile to the featured slot (FLIP, 240 ms, 17 ms frames at 4x
  throttle, off under reduced motion). The trainer's coach now names graveyard plays.
- **v6.52 Lyath boos while defending** (`judge.defActGainNow`, `rxBoo`, SPXBOO): 117 -> 140 of 384 own-seat; ladder Lyath 30 -> 35.

**The census that found both AI wins** (`npm run play '' '' 6`, 1632 games, ~3 min, before v6.50): wins of 32 a seed — Briar 28.3, Kayo 25.3,
Dorinthea 24.5 ... Blaze 10.5, Lyath 9.2, Boltyn 8.2, Viserai BW 7.5, Gravy 7.2. **The method that worked twice:** for a bottom hero, count
what the AI NEVER does that `legal` offers (probe: tally actions by kind and zone over 16 games; then ask `legal` at each decision for the
missing kind). Gravy: zero graveyard plays. Lyath: hero ability legal ~every turn, used only on his own turn where half of it is dead.
Ruled out (don't chase): Lyath's wall (halving is applied at build), end-turn "holds" of resource gear (deliberate), Boltyn's charging
(long measured history in QUEUE-ARCHIVE, v5.68 H24).

**NEXT, in order:**
1. **Same method on Blaze (ladder 32), Viserai BW (20), Boltyn (27), Gravy (24)**: Blaze's hero ability is legal in 149 of 201 turns and used
   in 41 (an instant that makes a Wizard non-attack an instant — when does that pay?). Gravy's own ability (destroy a Gold: draw, discard)
   legal 31 turns, used 16. Gravy still bottom-3: Mage Master Boots held 16 times as "land nothing".
2. **Phase 4 (Outbreak, 2027-02)**: when the lists publish, ROADMAP-NEWDECKS.md.
3. The UX roadmap is done; next UI work would be POLISH.md's bar or a phone pass on the real device (DESKTOP-TASKS.md).
4. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
**sound defaults ON** (a ♪ toggle mutes it; iOS's ringer switch also silences Web Audio).

**Cheap habits:** `npm run quick` inner loop (~2.5 min). The full `npm test` is ~10 min: run it ONCE at the end, and read failures with
`node --test "test/*.test.js" 2>/dev/null | grep "^not ok"`. A gated A/B on one hero: `SPXFOO=none npm run play hero '' 12` vs on, AND the
other chair (`'' hero 12`) — four runs in parallel take ~3 min. Source-order pins exist for the policy (allyseat now anchors on
`tag("heroAbility", ...)`); keycensus pins the judge-only parser readers. page.js deps: `npm install --prefix <scratch>/deps ...` (its
header); a board drive needs the coin screen: click `.rseatpick button` 0 before `.lo .actbar [data-start=...]`. After pushing main, curl the
page until it serves the new APP_VER, THEN `livecheck.js`.

---

## Superseded handoff (CEO session_013xG9xAAQbamsKsHUf7TJLq, 2026-11-21, at v6.54)

**State:** live = **v6.54** on `main`, livecheck ALL PASS. Function `table` version 60 = `v6.54 · sage-v19`, stamped, `--check` OK.
WIRE_V 45 (unchanged). DATA_VER sage-v19. 17 heroes. No unreleased work. Session branch `claude/upbeat-darwin-ofj5u7` == main.

**Done this thread — two AI leaks, both "a paid/free optional pick the AI declined":**
- **v6.53 Blaze spends his energy** (`judge.ctrPickTakers`, SPXENERGY): the ability was activated 93x/32 games and the banish sheet
  declined every time (~10 energy unspent per game). Own seat 113 -> 136 of 384; ladder Blaze 32 -> 40.
- **v6.54 Prism takes her figment** (`judge.freePick` class "put", SPXPUT): the Herald search (deck -> arena) was declined 157x/272
  games. Own seat **170 -> 307 of 384**, all 24 seeds up; ladder Prism 38 -> 81 (2nd behind Briar 85).

**The new method (cheaper than the never-does census):** `experiments/energy/decline.js` — one seed of every pairing (272 games, ~2 min),
tallies every optional pick the AI answered with `declineOptional`, by hero and source. `experiments/energy/blaze-census.js` is the
per-hero ability census (NB `J.legal` returns the REFUSAL, null = legal — the first version of the probe read it inverted).

**NEXT, in order:**
1. **The rest of the decline census** (each its own gate + A/B, 12 seeds both chairs): Arakni's dagger retrieves, Pick Up the Point 45 +
   Up Sticks and Run 31 (grave -> gear, priced {r} by the retrieve keyword; a dagger back for 1 is probably right when a slot is free);
   Golden Tipple 51 (discard a yellow: draw + Gold — card-neutral plus a Gold, likely right); then the real tradeoffs: Corrupted Crown 32
   (hand banish for +1{d}), Condemn to Slaughter 18, Embrace Ursur 6, Mounting Anger 6.
2. **Opponents attack Suraya** (Ward 4 ally) instead of Prism — seen in prism-kayo-3 (7 and 5 power swung at her). Maybe right (she
   attacks back), maybe a foe-policy leak now that she shows up every game; count it before touching it.
3. Blaze still ends ~5 energy up: the ability is never used on the opponent's turn (219 legal windows, 0 uses). Unmeasured.
4. Viserai BW (bottom, 6.0/seed), Gravy (8.0), Boltyn (8.0): the never-does census, as in the v6.52 handoff (Gravy's own ability legal
   31 turns used 16; Mage Master Boots held as "land nothing").
5. Phase 4 (Outbreak, 2027-02): when the lists publish, ROADMAP-NEWDECKS.md. Wire: next cut if needed is HZOOM (~500 B/seat).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra resolves at
once (`spectra-trigger-at-once`); Prism's block named "Usurp the Shadow Throne"; hero select kept 6 across rather than the roadmap's 4;
sound defaults ON. **New: Prism is now the 2nd-strongest AI** (her deck finally does its thing) — fine for a sparring partner? Default: yes.

**Cheap habits:** `npm run quick` inner loop (~2.5 min). The full `npm test` is ~10 min: run it ONCE at the end. A gated A/B on one hero:
`SPXFOO=none node tools/tourney.js hero '' 12` vs on, AND the other chair (`'' hero 12`) — four in parallel take ~5 min. Don't edit
engine files while a background suite runs (it reads them). page.js deps: `npm install --prefix <scratch>/deps ...`. After pushing main,
curl the page until it serves the new APP_VER, THEN `livecheck.js`.

---

## Superseded handoff (archived 2026-11-25 by CEO session_013xG9x8sybtytAYZSGDYiE1)

## HANDOFF — START HERE (CEO session_013xG9x8sybtytAYZSGDYiE1 took over 2026-11-24 late, at v6.93; previous CEO session_013xG9xBhp1ZDNBkoYpUuM35)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**State:** live = **v6.97** on `main`. Function `table` v146 = `v6.97 · sage-v19`, stamped; **livecheck ALL PASS**. SQL **001..012** on the
project (012 `ladder_get` + `mine`, run 2026-11-25). WIRE_V 49, DATA_VER sage-v19, 17 heroes. Gates at v6.96: npm test 4608/4603/0/5,
page.js 219/219, serverpage 437/0. Weekly sweep workflow (`tapsweep-weekly.yml`) first run (by hand, 2026-11-25) SUCCESS in 20 min.
**WORKERS OUT (Sonnet):** (W server-screen contrast DONE -> v6.97) · X `session_013xG9xAY7oyHzHXwYybp97V`
the found-match window: countdown, *Not now*, expiry, the other side re-seeks (TASK-X; may need SQL 013). Next letter: **Y**.

**CEO session_013xG9x8 (v6.94-v6.96, workers S T U V):** v6.94 (U) WCAG AA contrast measure `tools/contrast.js` in the tap sweep,
fixed in tokens (`--r` darker, new text inks `--rt`/`--bt`, `--fs-xs` 10px) · v6.95 (S) trainer drill door `?drill=1` ->
`window.__battle`, `promptsweep --trainer` 612/612, weekly CI · v6.96 (T+V) found-match chime + hidden-tab title flash; *Your last
ranked games* on the Ladder (SQL 012) · v6.97 (W) contrast rows on the server screens; `--rt` -> #F5817B. Merging tip: S/U/V each repin slicecensus's phasebar slice — they ADD (95030 +288 +472).

**Previous CEO (seven releases, workers O P Q R; briefs experiments/WORKER-PROMPT-UI.txt + experiments/ui/TASK-*.txt):**
- **v6.87** (P) Leave takes the rematch ask back; table-cap line; `tools/rematchprobe.js` in livecheck + Deno rehearsal.
- **v6.88** (O) practice grid tidy while *Still looking*; `tools/perf-practice.js`: the heartbeat costs nothing measurable at 4x.
- **v6.89** (Q) *Players usually find a match in about N s*: 011 `seek_wait_log` (kind+seconds only) + `seek_wait_stats`
  (median of 24 h, n>=5, else nothing); rides the seek answer. **Any new LIVE seek probe must delete its own row** (livecheck's
  `probeWaitQuery`, pinned by test/livecheckwait.test.js).
- **v6.90** (P) Close a full table right on the rematch screen, then *Ask again* (`servertable.closeOwn`).
- **v6.91** (Q+P) the typical wait on the practice bar; **index.html now has 4 text/babel blocks** (script0 · trainer ·
  server UI · App+mount LAST); html-balance caps each at 450k (Babel's 500k note crashes the drives). Top-level statements use
  only EARLIER blocks' names; new components go in the small blocks.
- **v6.92** (R) `tools/promptsweep.js` (real games, every hero, 393+320): opt/arrows/tags to 44 px / xs; the zoom modal above
  sheets; the jump row's 43 px was REAL (border), now 45. O's audit: no feed line speaks to "you" (pin 19 is all prompts/refusals).
- **v6.93** (R) `promptsweep --inject`: all 8 prompt kinds x 17 heroes x 393/320 forced via real specs (612 sheets); a 4-option
  soak at 320 pushed CONFIRM off screen -> the sheet's list scrolls. page.js drill (153 screens).

**NEXT — UI/UX and matchmaking (each a release of its own):**
1. **A real-iPhone pass** (DESKTOP-TASKS.md) — now also: Leave withdrawing a rematch ask, the cap's Close + Ask again, the
   typical-wait line on the seek card and the practice bar, the prompt sheets at 320 (iPhone SE).
2. The **trainer** prompt sheets: `--inject` covers the TABLE only (the trainer's state is not on window); expose it or inject
   through Battle, then sweep all 17 heroes.
3. **Match found while practising:** the banner is silent — a short sound (sound is ON by default) + the tab title flashing,
   so a player in another tab or looking away does not miss the 2-minute window. Measure it does not fire for the AI game.
4. **Readability sweep:** text contrast (WCAG AA) and minimum sizes on every screen in BOTH themes at 393/320 — tools/page-audit.js
   is the base; fix in the CSS tokens, not per element.
5. **Ladder / profile polish:** a player's own last ranked games (heroes, result, rating change) on the Ladder screen — data
   already in `recent`/`you`; no new table without a reason.
6. **Small:** `tools/promptsweep.js` and `tools/tapsweep.js` are by-hand tools — consider a weekly CI job (no live wire).

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra
resolves at once; Prism's block named "Usurp the Shadow Throne"; hero select 6 across; sound ON; Find a match open to every
phone that can reach the server (ranked needs a name); *Find another match* keeps the kind; the honest lines live in a sheet.
NEW: a **rematch goes back to hero pick** (heroes are not kept), each player has **2 minutes** to say yes; the ranked window
**opens fully at 3 minutes**; *Play the AI while you wait* appears after **1 minute**.

## Superseded handoff (CEO session_013xG9x8sybtytAYZSGDYiE1, at v6.98; archived 2026-11-25 by session_013xG9xAFGZ4AhbF5jwTxmNc)

**DIRECTION (user, 2026-11-24, standing): the AI logic is on the BACK BURNER**; lead with **graphical UI / UX polish and
matchmaking**. Do not open AI-strength probes. A card that plays wrong is still a bug: fix it.

**State:** live = **v6.98** on `main`. Function `table` v148 = `v6.98 · sage-v19`, stamped; **livecheck ALL PASS**. SQL **001..012** on
the project (012 = `ladder_get` + `mine`, run 2026-11-25). WIRE_V 49, DATA_VER sage-v19, 17 heroes. Gates at v6.98: npm test
4608/4603/0/5, page.js 219/219, serverpage 477/0. Weekly sweep `.github/workflows/tapsweep-weekly.yml` (Mondays 06:17 UTC; tap
sweep + both prompt sweeps; first run by hand 2026-11-25 SUCCESS, 20 min) — glance at Monday's run.
**WORKERS: NONE** (S T U V W X integrated and stopped). Briefs: experiments/WORKER-PROMPT-UI.txt + experiments/ui/TASK-*.txt.

**This CEO (five releases, workers S..X):**
- **v6.94** (U) `tools/contrast.js`: real rendered WCAG AA (alpha, opacity, composited bg) in the tap sweep, a readability row
  per screen; fixed in TOKENS: `--r` #BA2C27 (fills), new text inks `--rt`/`--bt` (red/blue WORDS), `--fs-xs` 10px. One theme.
- **v6.95** (S) trainer drill door: `?drill=1` -> `window.__battle` {state, raise} (absent otherwise, a page.js row proves it);
  `promptsweep --trainer` 612/612 clean; the weekly workflow.
- **v6.96** (T+V) match found: `found` chime (Sfx CUES), title flash while hidden. *Your last ranked games* on the Ladder (SQL 012).
- **v6.97** (W) readability rows on every server screen in serverpage.js; `--rt` -> #F5817B.
- **v6.98** (X) the found-match window: *join within 1:42* countdown, *Not now*, expiry gives the seat back (`closeTable`); the
  waiting player is told, and goes back to looking (same kind, clock carries on) on close or window+10 s of silence.
- **Merging tip:** workers each repin slicecensus's phasebar slice from the same base — the deltas ADD; run the file to confirm.
  Generated CR-INDEX.md conflicts: take either side, `npm run crindex`.

**NEXT — UI/UX and matchmaking (each a release of its own):**
1. **A real-iPhone pass** (DESKTOP-TASKS.md; add these there): Leave withdrawing a rematch ask; the cap's Close + Ask again;
   the typical-wait line; prompt sheets at 320 (SE); the new inks (does coral red read as red?); the found chime on iOS
   (Web Audio needs a prior tap — is the context unlocked by then?); the countdown + *Not now*; the Ladder's own-games card.
2. **Text-size floor:** board chrome is 6–9.5 px (`.b-typ` 6, `.hlbl`/`.wempty` 8, `fname` 8.5, `taunt` 9) — `READ_SMALL=1 node
   tools/tapsweep.js 393x852` lists them. Decide a floor (8?) with board-width measurements; gate it once chosen.
3. **Found-match late path:** "the practising player closed the page" (B gives up after window+10 s) is code-covered, not driven
   — add a serverpage row (close A's page mid-window).
4. **Matchmaking next:** a give-back currently costs the waiting player their queue place (only the clock carries). If live
   `seek_wait_log` shows give-backs matter, keep the place (SQL 013). Also consider: rematch/found windows from one constant.
5. **Ladder/profile:** a player's own page (rating over their last games, favourite heroes) from `mine` — no new table.

**ASK THE USER (defaults standing — overrule any):** the cup (all heroes qualify, top 16 bracket); Prism as an AI seat; Spectra
resolves at once; Prism's block named "Usurp the Shadow Throne"; hero select 6 across; sound ON; Find a match open to every
phone that can reach the server (ranked needs a name); *Find another match* keeps the kind; the honest lines live in a sheet; a
rematch goes back to hero pick, 2 minutes to say yes; the ranked window opens fully at 3 min; *Play the AI while you wait* after
1 min. NEW (this CEO): `--fs-xs` 9->10 px; red words coral #F5817B, fills #BA2C27; the found chime = two rising notes, title
flashes every 1 s only while the tab is hidden; Ladder shows your last 10; the found window is 2 min, *Not now* has no confirm,
the waiting player gives up after window+10 s of silence, the gave-back bar hides after 12 s.

**How to run the shop / cheap habits (server work):** PGlite: `npm install --prefix <scratch>/pg @electric-sql/pglite`, then
`PGLITE_DIR=<scratch>/pg node tools/sql-pglite.js` and `tools/sql-sab-00N.js`. Deno rehearsal: `npm install --prefix
<scratch>/deno deno`, `DENO=<scratch>/deno/node_modules/.bin/deno node tools/supabase-rehearse.js --variant single|folder`.
Page drives: deps per tools/page.js's header into `<scratch>/pagedeps`, `NODE_PATH=/opt/node22/lib/node_modules`
(playwright), `PAGE_DEPS=<scratch>/pagedeps node tools/serverpage.js` (~5 min; page.js ~2.5 min). Babel check: require
`<scratch>/pagedeps/node_modules/@babel/standalone` and transform EVERY `text/babel` block (4). Run the two drives one after the
other, not at once (CPU). SQL on live: `POST https://api.supabase.com/v1/projects/fokcpzplomjsraquaaid/database/query`
`{"query": <file>}` (the proxy injects the token; send `Authorization: Bearer dummy`). **The first screen makes NO request to
the server while a player only looks** (serverpage's door rows). A copy change on *Find an opponent* moves serverpage's
text anchors (`no direct link needed`, `Server table Get matched`, the hands sheet's three lines). A CSS edit early in
index.html can move `test/slicecensus.test.js`'s pinned slice lengths: read the diff, repin the one number. After pushing
main: curl until the page serves the new APP_VER, THEN `tools/supabase-deploy.js` (--dry-run first), commit DEPLOYED.json,
THEN `node tools/livecheck.js`. Workers = Sonnet via create_session; UI/server work uses `experiments/WORKER-PROMPT-UI.txt` (point the worker at it plus
a task file in experiments/ui/; it names the CEO session to report to — edit that id). Next letter: **Y**.

## SUPERSEDED HANDOFF 8 (ALPHA CHAPTER — CEO session_013xG9x99T2hvBGoT9nepH3o, 2026-12-05, at v7.41)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main) + `SERVER-LEAN.md` "Identity".** Grep
everything else (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP` — never leave a report-J*.json in
the repo). Open `seen`: J17 (names = M7b, draft = M15), J8 = M8, J29 = M10, J11 + J21 shipped. **J33–J37 shipped in v7.41, marked
`fixed`** — the tester (iPhone, Iyslander vs Gravy) should confirm them on the phone; reopen any that still bite. The iOS keyboard
fix (`--vt`) is still undriven on an iPhone.

**DONE THIS THREAD — the tester round, v7.41 (not an M7 step; M7b moved to v7.42):** J33 the pass/no-block hold with plays left is
1.5 s (ALPHA §1 table). J34 the priority holder's life bar glows in its colour; its portrait ring and your primary flash three
times as priority arrives, then hold (opacity-only: an endless pulse slowed WebKit's flick drive). J35 arcane "any target" (Frosting,
Ice Bolt, Aether Hail, …) can be aimed at an opposing ally: parser `["arcane", n, "any"]` + `arcAnyTarget`, judge `targetWhy`,
effects `arcaneAlly`, the table's chooser ("Target", "Play at <ally>"); own-side targets + on-hit "any target" are stated in
`tools/approx.js` `arcane-any-target-opposing-only`. J36 the ‹ › reorder arrows ride on a refused card's reason chip, so the hand
reorders on their turn. J37 an ON HIT chip under the attack in flight opens the cards that put a "when this hits" clause on it
(`pend.hitSrc`, `judge.hitNow`). Drills: `test/arcally.test.js`, `test/hitnow.test.js`, ui-table J34; drives: ui-drive states (J36 on
their turn), targets (J35 Iyslander vs Gravy, plays until an ally stands).

**THE WORK = M7b v7.42 (this next thread), then M7c v7.43 (the thread after).** One release per thread: build, gate, ship, livecheck,
short handoff, notify.
- **M7b — identity + select.** Title → public id + display name (≤ 24, text only) → Single | Multiplayer; a secret id made at a raw
  first visit + local export/import backup (SERVER-LEAN "Identity": sent ONLY with a ranked result, server stores a hash); Smash-style
  select (every portrait on one screen, your hero then the foe, campaign marks); you choose turn order; pre-match record (W–L this
  matchup, both orders); "random unbeaten campaign match". **Watch:** the ranked name sheet (`ui/menu.js` NameAsk, `NAME_WHY`)
  still enforces the OLD rule (3–16 chars, symbols refused, name-taken) and so does the server's `setName` — the ruling is ≤ 24,
  any text, no policing of duplicates; reconcile both (server change = `tools/supabase-deploy.js`). Hero count from
  `data/formats.json`, never hard-coded (ALPHA §3: 4–5 columns, ≥ 44 px portraits at 393x852, no scroll).
- **M7c — THE FIELD** replaces the Road (ALPHA §4): your heroes down / foes across, mirrors in, each box split first/second with
  W–L, half green at its first win; built over ANY receipts (M18 reuses it). Queue's Find = a 2 s channel.
Ask the user only where ALPHA §3/§4 is silent; record the default in `docs/ALPHA.md`.

**GAS MILEAGE:** logs to files, summaries to context (`grep -E '^# (tests|pass|fail|skipped)'`; drives `> $SP/x.log`, then
`grep -c '^PASS'`/`grep -A3 '^FAIL'`). `npm run quick` in the loop; one full gate per release, in a clean worktree in the background.
Never `git stash` while a background drive runs (it reads the tree). No workers by default. A box drive compares the app to its
MOCKUP: a deliberate redraw redraws the mockup too (`docs/crescendo/mockups/flow.css` mirrors `ui/flow.css`; circuit mockups carry
their own `<style>`). Shots: `--shots $SP/dir`, montage with PIL into ONE image before reading it.

**State:** live = **v7.41** on main (12e9458); WIRE_V 54, DATA_VER sage-v19.
Gate (v7.41): npm test 4905 tests / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 0 findings · ladder 816 games, 0 refusals /
violations / stalls · trainchaos CLEAN · ui-drive 79 PASS · ui-flow-drive 184 PASS · ui-circuit-drive 236 PASS · livecheck ALL PASS; function v230 stamped.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js
--dry-run` then for real; commit DEPLOYED.json; `node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps:
`npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat
htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

## (ARCHIVED) HANDOFF 9 (ALPHA CHAPTER — CEO session_013xG9xBbjPUk6vtXiW9TH7S, 2026-12-05, at v7.42)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, `docs/ALPHA.md` §3–§4 (main; §3 has M7b's "Built (v7.42)" defaults).**
Grep everything else (QUEUE-ARCHIVE.md has handoff 8, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (names = M7b's local name; ranked side = M14, draft = M15), J8 = M8, J29 = M10. J33–J37 (v7.41) are `fixed`, awaiting
the tester's confirmation on the phone. The iOS keyboard fix (`--vt`) is still undriven on an iPhone; WHO's name field is the
first text input on a flow screen, so watch it on the phone too.

**DONE THIS THREAD — M7b, v7.42 (CHANGELOG top):** the opening, i.e. the title shows **Single player | Multiplayer** + the WHO chip,
and a raw first visit passes **WHO** once (`ui/select.js` Who). Local identity is in `ui/identity.js`: a secret key, a public id
(SHA-256 → `XXXX-XXXX`), a name of ≤ 24 characters (stripped, not policed), and a backup (one file: key + campaign record,
restored by MERGE). **THE SELECT** (`ui/select.js` Select, screen `sel`) puts every portrait on one screen, with campaign marks,
YOUR turn order, the pre-match record and **Random unbeaten** → F4 (`ctx.kind "camp"`, "You chose", no coin). The cells are
pure in `ui/circuit.js`: `cells` (any receipts), `field`, `matchRecord`, `campaign`, `pickUnbeaten`, and `foldCells`
survives the 2000 fold. Drills: `test/campaign.test.js`, `test/identity.test.js`. Drive: `tools/ui-flow-drive.js --only select`.
**Not done, by design:** the server's name rule stays 3–16 + unique. The DB bounds it (`002_players.sql` CHECK,
`003_names.sql` unique fold index, `008_ladder.sql` orders by the fold), so moving to 24 + no uniqueness is a migration, now
M14's job. The ranked sheet says so and is prefilled from the local name.

**THE WORK = M7c v7.43 — THE FIELD** (ALPHA §4) replaces the Road. One scrollable grid: your heroes down, foes across, mirrors in.
Each box is split first | second with W–L, and a half turns green at its first win. Build it over `DawnCircuit.cells(receipts, pick)` so
that M18 reuses it with ranked receipts. The data is DONE: `campaign(store)` gives `open` and `hero[k]`, and `field(store)` the
cells. Retire C7 (the Road) and its doors (`circ.road`, C6's road card, `ctx.kind "road"`): keep `kind: "road"` receipts counting
(they are Sharp AI games). Put a Field door on the select (beside Random) and in the Circuit. Mockup first (the circuit mockups carry
their own `<style>`), then a drive section beside `select`. Also on the select at M7c: a deck peek (F3's peek is reachable only via
Ways now).
Then **M8 sideboards** (the Daily's `loadout=default` → on; presets per matchup x order, which is exactly the select's three keys).

**GAS MILEAGE:** logs to files, summaries to context (`grep -E '^# (tests|pass|fail|skipped)'`; drives `> $SP/x.log`, then
`grep -c '^PASS'` / `grep -A3 '^FAIL'`). `npm run quick` in the loop; ONE full gate per release, in a clean worktree in the
background (a gate script appending `<NAME> EXIT n` lines to one summary file worked well). A box drive compares the app to its
MOCKUP, so a deliberate redraw redraws the mockup too. A quick probe for a new screen: `D = require("tools/ui-drive.js")`,
`D.openPage(pw, b, "chromium", [393,852], "file://"+D.PLAY+"?screen=sel", errors, false, init)` (`?screen=sel&step=foe`, `?screen=who`).

**State:** live = **v7.42** on main (dfe5a03); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.42): npm test 4916 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · ui-drive 79 PASS · ui-flow-drive 198 PASS (incl. select ×3 vp ×2 engines) · ui-circuit-drive 236 PASS · livecheck ALL PASS (57); function v232 stamped. Engine/AI untouched: chaos, ladder, trainchaos not rerun.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

## HANDOFF 12 (session_013xG9x9nMYzVZ4ou8zpAjfS, v7.45) — its DONE notes, superseded by handoff 13

**DONE THIS THREAD — M9, v7.45 (CHANGELOG top): THE PUBLIC ALPHA IS LIVE (not announced).** `DawnUIFlow.Alpha` is one
two-tone `ALPHA v<APP_VER>` badge, on the title's top-left and in the menu's new about block (`data-b="about"`, title gear + in-game).
The flow journey checks that both say the same thing at the same size (sabotaged: the check fails). The title also gets a tilted ALPHA stamp
on the sun and a notice in its foot ("Not affiliated with Legend Story Studios"; at compact a single line), and the full notice is
`DawnUIFlow.NOTICE`. Mockups flow-1 (now with the WHO chip as well) and flow-8 were updated and are box-compared.
**J38** (Dorinthea, Dawnblade's second swing "missing"): the engine was right (the swing costs 1; the player had 0 resources, no cards, and
Blossom of Spring live). `judge.raiseHint` now ends every "cannot raise it" refusal with the resource pieces that could pay for it
(parsed `res` op, asked via `legal`). `test/raisehint.test.js`. A/B on Sharp self-play: the same games step for step, no slowdown.
**ANNOUNCING IS THE USER'S CALL:** drafts in `docs/ALPHA-ANNOUNCE.md` on main (long, Discord, one-line). Nothing has been posted.

## HANDOFF 17 (superseded by handoff 18, 2026-12-07)


**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), CHANGELOG's top (v7.52) and LESSONS.md's last entry on main.**
Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–16), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.52 = go — it answered 502 once, retry; `show <id> --out $SP`,
never a report-J*.json in the repo). Open `seen`: J17 (ranked side = M14, draft = M15), J29 (`MATCHUPS.md` answers it — mark it `fixed`
with a pointer once the user has seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS
keyboard fix (`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.52 (CHANGELOG top), M11 item 1.**
- **The census, read for its cause:** `observeGame`'s `onUnder` payload now carries `atDef` (the defend-step state). Asking
  `judge.foePumpOdds` on it showed 10 of 16 deaths followed a pump the reader could not see (instants, modal and gated reactions).
- **SPXPUMPREAD v7.52:** `foePumpOdds(g, seat, wide)` — with `wide`, instants count beside reactions, every gate fired, the biggest
  mode. +2 wins over 17 seats (none down > 1), census 16 -> 15. Drill `test/pumpread.test.js`.
- **Measured, NOT shipped:** REACH_ODDS 0.25 + the MAX pump: census 16 -> 11 but wins +0 (Blaze -4, Viserai +3). The deaths left are
  long shots (odds 0.06–0.2: two Lightning Press in a deck). **Item 1 is done — stop tuning the reach;** the census is now luck.
  The 2–3 Dorinthea deaths at odds 0.6–0.8 died to a pump above the median (+4/+6) or two pumps — only Sharp's search would see that.

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd by the recipe below, then the ladder):
1. **Arakni and Dorinthea after v7.50** — the pump decks lost ground to defenders that now answer. The attacker's half: hold the
   pump until the defender has passed its reaction step (or weigh the defender's `drCoverNow`-style odds from its composition —
   the same multiset `foePumpOdds` reads, but for defence reactions).
2. **The ALPHA M11 list:** over-block to deny a likely reaction (Sharp's one determinization); vs arcane hold blues for

## HANDOFF 18 (superseded by handoff 19, 2026-12-07, word for word)

### was: HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 18 — CEO session_013xG9xAKcjTDbgrZcrqyU42, 2026-12-07, at v7.53)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M11 row), CHANGELOG's top (v7.53) and LESSONS.md's last entry on main.**
Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–17), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.53 = go — it answered 502 once, retry; `show <id> --out $SP`,
never a report-J*.json in the repo). Open `seen`: J17 (ranked side = M14, draft = M15), J29 (`MATCHUPS.md` answers it — mark it `fixed`
with a pointer once the user has seen it). J8, J33–J39 are `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS
keyboard fix (`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD — v7.53 (CHANGELOG top), M11 item 1 (the attacker's half).**
- **The attacker census** (scratch script, 2 seeds, every foe — rebuild it from `observeGame`'s `observe` hook: at the attacker's first
  reaction-step play note `linkNow` power/wall, at the link's close sort it landed-by / landed-anyway / answered (wall rose) / short):
  Arakni + Dorinthea, 406 pumps: 156 landed by the pump, 129 landed anyway, 54 answered, **67 short** (never past the wall).
- **SPXPUMPSHORT v7.53:** `judge.pumpShortNow` (+ `effects.gatesOpenNow`) — the most the card adds still <= wall and it is bare -> hold
  (`rxShort`). Short 67 -> 33 (the rest carry riders: go again, reprise draw/buff, tokens). A/B +5 over 17 seats (Arakni 54 -> 58, none
  down > 1). Drill `test/pumpshort.test.js`; `test/rxhold.test.js`'s attacker drill now blocks with one card.
- **"Answered" (13%) left alone** — a card-for-card trade. **Arcane item measured and PARKED:** 1 seed over all 136 pairs, only 5
  heroes ever see a soak sheet (~125 in 272 games), a barrier stops <= 1 a sheet, 0 sheets starved of resources -> holding blues for
  Arcane Barrier has too little to win (LESSONS v7.53). Revisit only if a tester reports it.
- Win counts barely move for Arakni/Dorinthea from any reaction-step fix now; their gap is elsewhere (offence order, or the deck — M12).

**THE WORK = THE REST OF M11** (each SPX-gated, A/B'd by the recipe below, then the ladder):
1. **Over-block to deny a likely reaction** (ALPHA M11's last trick): the defender reads the attacker's pump odds (`foePumpOdds`,
   already in the wall's reach) — the open question is the attacker's side: does Arakni/Dorinthea lose to over-blocks? Census first
   (count links where the foe's wall exceeded power+median pump), then decide. A `CALL_WHY` key.
2. **Why Arakni (54/192) and Dorinthea trail** — not the reaction step any more (v7.53 census). Sample their turns for
   offence order / stealth-mark sequencing before tuning; maybe it is the deck (M12's evidence).
3. **Sharp's grid:** `node tools/matchups.js '' '' 3 --sharp --write` (~12 min; still 1 seed). The Steady grid is v7.52's (4 seeds).
**The A/B recipe:** a script over the 17 hero keys, `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h`, grepping the
hero's count off `^WINS`, run from a `git worktree` snapshot. With 4 cores, `xargs -P4` over (hero, variant) pairs: 51 runs (off + two
candidates) took ~25 min. Temporary env knobs read inside the gate let one snapshot run several candidates — strip them before shipping.
**Deck evidence for M12 (carried, MATCHUPS.md):** Gravy's allies idle 58–84%; Boltyn's Duty Bound Blitz stuck 20%; Kayo's Wild Ride
idle 67%; Prism's Figment of Hope 62%. **Streamline ideas (carried, the user's call):** F2 lists The Circuit as a "way"; the hero band
and SINGLE PLAYER both open the select; F3's deck peek only via Multiplayer; the select's "Field 0 / 578" is jargon. **Still small
(carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a networked table's
board per matchup.
**State:** live = **v7.53** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.53): npm test pass 4943 / fail 0 / skipped 5 (+ the rxhold fix after) · scenes clean · fairness clean · chaos clean (0
findings) · ladder `'' '' 3` 816 games, 0 refusals / 0 violations / 0 stalls (2 draws) · livecheck ALL PASS · function v254 stamped.
Not re-run (no trainer or UI change since v7.47): trainchaos, the page drives.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps (trainchaos and livecheck need them): `npm install --prefix
$SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0
@fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then
`PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.


## (archived 2026-12-07) HANDOFF 24

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 24 — CEO session_013xG9x8qR54YXEMnfb7R44Y, 2026-12-07, at v7.55)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, `docs/ALPHA.md` §6, LESSONS.md's last entry on main ("M12 (v7.55)"),
and the header comments of `tools/board-ab.js` and `tools/boards.js`.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 23 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 24, v7.55 shipped): M12's PIPELINE, END TO END, and a negative result.** `tools/board-ab.js <hero>
'<cut json>' [seeds] [--sharp] [--foes a,b] [--s0 N]`: hero vs the field, both orders, the SAME seeds on the default board and on a
cut list (`[[name, pitch|null, copies]]`, `build.namedCuts`; an empty cut measures delta 0 — the control). `tools/boards.js
--measure [heroes] | --from <logs> | --check` writes `data/boards.js` (GENERATED; a cut wins only if it beats the printed deck under
Steady AND Sharp, in total and in seed blocks; `tried` records measured heroes). play.html + index.html load it; the sideboard's
Recommended slot (`ui/loadout.js` `recommended`) shows a board with **Use it**, "The deck as printed" for a measured hero with no
winner, else "Not built yet". Drive: `tools/ui-flow-drive.js --only sideboard`. **RESULT: all 8 lead cuts LOST (Steady, 12 seeds, 384
games):** Gravy allies -51/-18, Kayo Wild Ride -15 (+Buckwild -58), Boltyn Blitz/Thrust -10/-23, Prism Figment of Hope -154 (+Lay Low
-138). "Idle" counts pitched copies — it is NOT a cut signal (LESSONS "M12 (v7.55)"). The file holds no board today.
**THE WORK (next): M12 step 2 again, with a better candidate source.**
1. A ONE-COPY SCREEN: add `--screen <hero>` to `tools/boards.js` — every list entry with a copy to spare, one copy cut, Steady at 4
   seeds (~23 entries x 128 x 2 games x 0.35 s ~ 35 min a hero on one core; `--jobs 4`). Budget it: start with 3 heroes over 40
   by the most (`node -e` over `W.DECKS`: blaze 48; kayo, iyslander, azalea, dorinthea, fai, enigma, gravy, viseraibw 47).
2. Confirm the screen's top 2–3 at 12 seeds Steady, then Sharp (~1 s a game: ~13 min per candidate per core); combine winners
   (two one-copy cuts that each win need their own A/B together). Add confirmed ones to CANDIDATES; `--measure` writes the file.
3. If no single copy ever wins for a hero, that is the answer for that hero ("The deck as printed") — record it in `tried`.
4. Per-foe / per-order boards stay out until a field board exists (`recommended` already reads `<foe>.<1st|2nd>` keys).

## (archived) HANDOFF (ALPHA CHAPTER, HANDOFF 25 — CEO session_013xG9xBEQjLZwu3wnH4Buqs, 2026-12-07, at v7.56)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, LESSONS.md's last two entries on main ("M12 (v7.55)", "M12 (v7.56)"),
and the header comment of `tools/boards.js`.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 25 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 25, v7.56 shipped): THE ONE-COPY SCREEN, AND THE FIRST BOARD.** `node tools/boards.js --screen <hero>
[--seeds 4] [--jobs 4]` (~5 min a hero at 4 jobs; the default plays once via `board-ab.js --part off|on`). Screened: blaze, kayo,
iyslander, azalea. **Azalea's board ships:** one Memorial Ground (2) + one Spire Sniping (2) out (47 -> 45): Steady +56/768 (blocks
17/5), Sharp +16/768 (13/9), positive on seeds 4-15 AND 16-27 under both pilots. Blaze/kayo leads regressed at fresh seeds;
iyslander had no positive line: all three are "The deck as printed" (`tried`). `--from` now pools replications, reads screen logs,
and keeps earlier `tried` on the same DATA_VER. **The confirm recipe that worked:** screen (seeds 0-3) -> top lines at 12 FRESH seeds
(`--s0 4`) Steady -> survivors Sharp + pairs of survivors Steady -> replicate the best on seeds 16-27 both pilots -> `--from $SP/*.log`.
A runner for parallel board-ab runs from a list file is trivial (`board-ab.js` takes the cut json as ONE argv: quote-safe only via
node `spawn`, not `xargs sh -c`). Signal shape: azalea's real leads were +10..+12 of 128 with blocks 3/0..4/0; noise leads were
under +8 with mixed blocks.
**THE WORK (next):**
1. Screen the remaining heroes over 40 by the most: dorinthea, fai, enigma, gravy, viseraibw (47), then the rest over 40
   (`node -e` over `W.DECKS`). Confirm per the recipe. Strong-lead heroes first; a hero with no +10 3/0 line can be marked printed.
2. Azalea: try a THIRD copy out on top of the pair (Take Aim (1) was +17 alone, but MG+SS+TA was +22 < pair's +36 Steady — rerun
   with seeds 16-27 before dropping it), and the other Memorial Ground / Spire Sniping pitches.
3. Re-measure every board after any re-pin or pilot change (`--check` flags a DATA_VER move only, not a pilot move).
4. Per-foe / per-order boards stay out until several field boards exist (`recommended` already reads `<foe>.<1st|2nd>` keys).

## SUPERSEDED: HANDOFF 26 (v7.57), head through THE WORK

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 26 — CEO session_013xG9xAD3772meH8hGqKhJE, 2026-12-07, at v7.57)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, LESSONS.md's last two entries on main ("M12 (v7.56)", "M12 (v7.57)"),
and the header comment of `tools/boards.js`.** Grep everything else.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 26 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 26, v7.57): THE SECOND BOARD (FAI).** Screened dorinthea (best +1), fai, enigma, gravy (+6),
viseraibw (+8): dorinthea/gravy/viseraibw printed. **Fai ships: one Arcane Polarity (1) out** — Steady +42/768 (15/7), Sharp
+33/768 (15/8), positive on all four runs. **Enigma printed:** Big Blue Sky / Astral Etchings (1) gained Steady at 24 seeds
but lost Sharp at seeds 16-27 (-1, -9); pair -14. `boards.js` now VETOES a cut on any losing run (seed range x pilot), and
`--from` keeps earlier boards for heroes the run did not measure (it used to erase them — azalea's logs are gone).
`data/boards.js` = azalea + fai. **Batch runner:** `experiments/board-batch.js` on this branch: `node board-batch.js <list.json>
<logdir> [jobs]` from a main worktree; list = `[[hero, cut, ["12","--s0","4","--sharp"]], ...]`; writes `ALL.done`. Cost on 4
cores: a 4-seed screen ~5 min; 8 Steady 12-seed runs ~15 min; a batch with 5-6 Sharp runs ~40-60 min.
**THE WORK (next):**
1. Screen the rest (all but blaze, kayo, iyslander, azalea, dorinthea, fai, enigma, gravy, viseraibw): viserai, dash, bravo,
   arakni, boltyn, briar, lyath, prism. Recipe: screen -> top lines (>= +10, blocks >= 3/0) Steady `12 --s0 4` -> survivors
   Sharp + survivor pairs Steady -> best replicated `--s0 16` both pilots -> `node tools/boards.js --from $SP/...logs`
   (pass EVERY log of the hero: tried counts and the veto read them). Note: a screen where every line is positive means
   the one default-board baseline was unlucky (fai) — fresh seeds still decide.
2. Fai: a second copy (Fire that Burns Within on top of Arcane Polarity was +13 Steady, below AP alone — rerun at 16-27).
   Azalea: a third copy on top of the pair (Take Aim (1)), and the other pitches.
3. Re-measure every board after any re-pin or pilot change (`--check` flags a DATA_VER move only).
4. Per-foe / per-order boards stay out until several field boards exist (`recommended` reads `<foe>.<1st|2nd>` keys).

## SUPERSEDED: HANDOFF 27 (v7.58), head through THE WORK

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 27 — CEO session_013xG9xAU1WWPYiQi5z9ee7F, 2026-12-08, at v7.58)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M12 row, LESSONS.md's last two entries on main ("M12 (v7.57)", "M12 (v7.58)"),
and the header comment of `tools/boards.js`.** Grep everything else. (Handoff 26's head is in QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 27 = go; `show <id> --out $SP`, never a
report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once the user has seen
it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the Field's
two-way scroll, the sideboard guide's textarea, the title (v7.47's links).

**DONE THIS THREAD (handoff 27, v7.58): EVERY HERO SCREENED; THE THIRD BOARD (BRIAR).** Screened viserai, dash, bravo, arakni,
boltyn, briar, lyath, prism. **Briar ships: one Arcane Polarity (1) + one Cloud Cover (1) out** — Steady +36/768 (18/5), Sharp
+31/768 (13/4), all four runs positive (singles gained too, less). Printed: arakni/bravo/dash/lyath/prism (no screen line >= +5),
boltyn (six +6..+10 lines ALL lost at 12 seeds, -8..-19), viserai (Mauvrion Skies (1) +10/+4 Steady, -5 Sharp: vetoed).
**Extra copies, measured, NOT better:** Azalea pair + Take Aim (1) Steady +22, +19 (pair alone ~+56); Fai AP + Fire that Burns
Within Steady +13, +11 (AP alone +42), Sharp 4-15 +16 (AP alone +6) — boards unchanged (logs not passed to `--from`; the
CANDIDATES comment does not list them). `data/boards.js` = azalea + fai + briar; 14 heroes printed. Batch runner unchanged:
`experiments/board-batch.js` on this branch (copy into a main worktree; list = `[[hero, cut, ["12","--s0","4","--sharp"]], ...]`).
**THE WORK (next) — close M12, then open M13:**
1. M12 close-out (cheap): per-turn-order read of the three boards (does each board gain going 1st AND 2nd? board-ab.js runs both
   orders — split its output, or add a `--order` flag); if one order loses, write `<foe-agnostic>.1st|2nd` keys only after a
   replication. Then mark M12 ✅ in ALPHA-TIMELINE.md (re-measure after every re-pin/pilot change stays a standing rule).
2. Optional M12 depth (the user's call): a second screen pass with fresh seeds (`--screen` plays the default ONCE: its magnitude
   is noise, only its ranking means anything — LESSONS "M12 (v7.58)"), taking the top 3 lines of each printed hero straight to
   12-seed runs; deck size toward 40 (two-card cuts).
3. M13 (the lean protocol) is the next milestone: read SERVER-LEAN.md + the M13 row, then plan it in slices (it is the big
   engine job: opaque foe uids in the reducer).

## Handoff 32 DONE (v7.61, archived 2026-12-08)

**DONE THIS THREAD (handoff 32): v7.61 SHIPPED** (main = M13 S2's draw; server fn v270; livecheck ALL PASS; gate fail 0
skipped 5, scenes, fairness, chaos, trainchaos clean). **RULING (user, 2026-12-08) "20 unchanged turn plan sounds good to me!":**
`judge.stillSig`/`loopSig` read hidden zones (hand, deck, intimidated, face-down arsenal/gear) by SIZE, the pitch as a set,
on both boards. Ladder `npm run play '' '' 3` before/after IDENTICAL (816 games, 1 draw dash-boltyn-0, 0/0/0). Spike
`--lean`: OK 89.8 → 92.3% · read-matched 4.9 → 2.4% · DIVERGED 3.4% · REFUSED 1.9%; `_loopId`+`judge.js (anon)` 788 → 29.
`test/lean.test.js` +2 drills (sabotaged); `test/referee.test.js`'s `still` sabotage turned around (the tracker is public
now). Possible follow-up: `R.seatView` may stop cutting `still` (it no longer leaks); not done. Top readers now: `prompts.js`
108 (slice c), `effects.js` 94 + `executeInner` 58, `resolveClash` 34 (P5, slice e).

### Handoff 33 DONE (moved at handoff 34)
**DONE THIS THREAD (handoff 33): v7.62 SHIPPED** (S2c part 1; handoff 32's v7.61 DONE note → QUEUE-ARCHIVE.md). A pay/soak
sheet's reach (`avail` = res + hand pitch summed) is the OWNER's: on a `lean` state `prompts.js ownerReach` → null and the soak
keeps every option; `effects.reachOf` lets the owner's `soakPolicy`/`payPolicy` count it; `judge.sheetReachWhy` refuses a confirm
the owner cannot reach (the pay clamp would forgive it; an observer's placeholder hand is trusted → S4). `view.js` withholds
`avail` from the non-addressed seat on EVERY state (it leaked the foe's hand pitch total). Drills: `test/lean.test.js` +3
(sabotaged), `test/view.test.js`'s laMask reference counts "foe sheet's reach" apart. Spike `--lean`: DIVERGED 907 → 875,
`prompts.js` 108 → 75. Ladder identical (816 games, 1 draw, 0/0/0).


### Handoff 34's DONE note (moved at handoff 35)

**DONE THIS THREAD (handoff 34): v7.63 SHIPPED** (S2c part 2, THE SEALED ANSWER; handoff 33's v7.62 DONE note → QUEUE-ARCHIVE.md).
`judge.seal(g, a, seat)` (owner-side, deterministic, runs one `reduce`) stamps a `promptConfirm` with `cards` (picked uids, `sel`
order) and `pitch` (uids its pay pitches). `legal` → `sealWhy` refuses a `cards` the sheet does not hold (a lean placeholder slot is
trusted); `reduce` → `unseal` swaps the revealed card in for its placeholder on a lean state; `effects.autoPitch(…, {only})` pitches
exactly `pitch` (one shared `pitchOne` body). WIRE_V 55. Drills `test/lean.test.js` +3 (sabotaged). Spike (now seals): DIVERGED 875 →
834, `prompts.js` 75 → 32, `faceUpArsenal` 18 → 8 (HIDDEN-HANDS §8 tail).

## SUPERSEDED (2026-12-09) — HANDOFF 36 DONE paragraph (CEO session_013xG9x9EZrHfTCNqfEMFkFp, at v7.65)

**DONE THIS THREAD (handoff 36): v7.65 SHIPPED** (S2c part 4, THE SEAL ON THE WIRE; handoff 35's v7.64 DONE note → QUEUE-ARCHIVE.md).
`net.js` sessions take `seal` (`judge.seal`) and apply it in every submit path on the sender's own state/view (play.html
`ui/session.js` + classic table pass `DawnJudge.seal`); a placeholder pick (own face-down deck) stays unsealed; a queued intent
now sends its in-flight (sealed) action. Drill: `test/hostref.test.js` THE SEAL ON THE WIRE + sabotage (Prism v Lyath — Kayo v
Azalea answers no sealable sheet). WIRE_V stays 55 (fields shipped at v7.63). **S2c is DONE. NEXT = d** (below).

## Handoff 38's DONE note (v7.67), archived at handoff 39

**DONE THIS THREAD (handoff 38): v7.67 SHIPPED** (S2f + J40; handoff 37's v7.66 DONE note → QUEUE-ARCHIVE.md).
S2f: the owner seals the arsenal step to `{t:"arsenal", slot}` (hand index; `judge.seal`/`arsSlot`/`arsUid`), WIRE_V 56;
`test/lean.test.js` +2 (sabotaged). J40 `fixed`: the inspector draws an `hz` (sideways, Meld) card landscape (`ui/table.css`).
**THE RE-VIEW FINDING (read HIDDEN-HANDS §8 item 9):** `node tools/lean-spike.js 30 lean --lean --review` (the lean client
re-views its state after each step) → DIVERGED 759 → 312: arsenal 10 → 0, deck 328 → 50, pitch 58 → 0, hand 47 → 0. Most
no-read divergences were knowledge the lean seat KEPT that view.js forgets. **NEXT = g, then e.**


## SUPERSEDED (2026-12-09) — HANDOFF 40 DONE paragraph (CEO session_013xG9x9ewKLbNsRwN429LM8, at v7.69)

**DONE THIS THREAD (handoff 40): v7.69 SHIPPED** (S2e, the reveal message; handoff 39's v7.68 DONE note → QUEUE-ARCHIVE.md).
S2e: `view.revealsOf(before, after)` = the cards some seat could not see before a step and can after (never a draw, never a
card that left unseen), at their slots; `judge.reveals(g, a, seat)` stamps them on the action as `rv` on a full state;
`revealWhy` refuses an `rv` not at its slot; a lean seat `unreveal`s them before stepping. WIRE_V 57. Spike (stamps `rv` by
default; `--norv` without): DIVERGED 312 → 141, OK 99.0%, REFUSED 0. `test/lean.test.js` +2 (sabotaged). **NEXT** (HIDDEN-HANDS
§8's S2e note): (1) wire `rv` into net.js like the seal (S2c part 4) — who stamps it on two phones (each owner its own cards;
a clash needs both: a round trip); (2) the no-read diffs left: `sides/FOE/deck` 52, `prompt` 41, `pending` 18, `startGrave` 11
(LEANDBG=1 prints the first); readers `maybeFuse` 7, `clearKnown` 4; (3) `rv` carries whole cards — S5 wants `{uid,name,pitch}`.

### Handoff 41 DONE (moved at handoff 42, 2026-12-09)

**DONE THIS THREAD (handoff 41): v7.70 SHIPPED** (S2e part 2; handoff 40's v7.69 DONE note → QUEUE-ARCHIVE.md).
`judge.ownReveals(lean, a, seat)`: on a seat's lean state, the reveals of its OWN cards only (`view.revealsOf(b, a, owner)`),
computed before the re-view (a private look given to the foe, `revealed._to`, Azalea's "Whose deck", is masked from the
owner's view). Actor stamps its part, the other seat answers with its part; together = the referee's `rv` in all 13,290
spike steps (`node tools/lean-spike.js 30 lean --lean --own`); answer needed in 141 steps (1.1%). DIVERGED 141 unchanged.
`test/lean.test.js` +3 (private look sabotaged). **NEXT:** (1) the remaining S2 diffs: no-read `sides/FOE/deck` 52, `prompt`
41, `pending` 18, `startGrave` 11 (LEANDBG=1 prints the first); readers `maybeFuse` 7, `clearKnown` 4; (2) slim `rv` to
`{uid,name,pitch}` resolved by cards.js (S5's < 1 KB record); (3) the S2 drill (every hero's self-play: same `wire.hash` on
both lean states) closes S2. net.js wiring of `rv`/the answer belongs with the lean session (S3/S4): HIDDEN-HANDS §8
recommends the other seat's part ride the per-action ack (S4's hash ack), not a detector.

### Handoff 41 THE WORK list (S2 a–g, moved at handoff 42)

**THE WORK (next) — M13 S2, in sub-slices from §8 (each measured; `node tools/lean-spike.js 30 lean` before/after; the
policy-free ones need no A/B):**
   a. ✅ v7.59. (was: `view.js` keeps public markers on a placeholder (`_frozenBy`; then rerun the spike: thawFreeze → 0). Sharp's `laMask`
      deals into placeholder slots: check `determinize` keeps the marker, and A/B Sharp if it changes any pick.)
   ✅ the draw (v7.61, the `_loopId` slice).
   b. ✅ v7.60. (was: The auto-pass: the lean reducer never asks whether the FOE could respond (the owner sends its own pass). Today's
      `someoneCanRespond` stays for the full-state referee; a `lean` flag on the state picks the owner-only rule. Drill: a
      lean seat's state after a pay equals lean(real after).
   c. ✅ Owner-built prompts, parts 1–4 (v7.62–v7.65: reach, sealed answer, lean pool, the seal on the wire). Still open from the
      spike: `effects.js (anon)` 80 (:1886 `zonePow` in a discard-deferred pass; :1474 fxParse in a hero-ability prompt),
      `executeInner` 60, `resolveClash` 34 (= e, P5), `legalBody` 19. Rerun `node tools/lean-spike.js 30 lean --lean` first.
   d. ✅ v7.66 (P13 trusted: a hand placeholder counts the pitch ceiling inside the lean scope).
   e. Mid-resolution reveals (clash, boost, deck-top banish, draws into known slots): an owner reveal message (P5).
      Spike top after d: `effects.js (anon)` 79, `executeInner` 54, `resolveClash` 34, `judge.js clearKnown` 24 + `stamp` 23;
      no-read: `sides/FOE/deck` 264, `sides/FOE/pitch` 58 (P12 order), `hand` 41, `prompt` 40.
   f. ✅ v7.67 (the arsenal slot). Then the S2 drill (every hero's self-play reproduces the same `wire.hash`
      on both lean states) closes S2.

## Handoff 44 DONE (moved at handoff 45)

**DONE THIS THREAD (handoff 44): v7.73 SHIPPED** — spike DIVERGED 9 → 3 (`node tools/lean-spike.js 30 lean --lean --own`,
~80 s; OK 99.8%, REFUSED 0). (1) An activation's DISCARD COST on a hidden hand is veiled, v7.72's rule: `judge.askDiscCost`
always opens the `discost` pending on a hidden hand (`parser.handVeiled`), ONE candidate included (`prompts.discCostChoice(ab,
sd, all)`), `veiled`, `uids: null` to the other seat (view.js's generic veil), whose lean `legal` takes the owner's uid. A
KNOWN hand (`_kh`) is unchanged. (2) A STALE PUBLIC REVEAL is dropped (`judge.clearKnown`: `revealed` without `_to` whose card
sits unmarked in a hidden place). WIRE_V 60. Drills: `discost` (+1), new `leanreveal`, `carrion`/`handability` hold `_kh`.
**Tell the user (told in handoff 44's chat; await their verdict):** v7.72's (b) (an extra EMPTY sheet when a search/fuse finds nothing, trainer too) now also covers Carrion Crown / Agents of Chaos / Rally: a one-candidate discard cost asks
(one extra tap on a hidden hand). If they dislike the taps, the UI may auto-send a ONE-candidate veiled discost client-side.


---

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 46 — CEO session_013xG9xAhHxy4BvvAiPASJ4z, 2026-12-09, at v7.75)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), `HIDDEN-HANDS.md` §2 (census) and
§8's last paragraphs (v7.74, v7.75).** Grep everything else. (Handoff 45's text → QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 46: fixed 25 · seen 5 · wontfix 7; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide.
**USER RULINGS THIS THREAD (in `docs/ALPHA.md` §1):** (1) non-decision taps STAY (an empty search sheet, a one-candidate
discard cost, an unpayable pay sheet's decline): "I want them to feel the actions and mechanics that are at play" — never
auto-answer them client-side. (2) WISH, later: each player customizes the channel time per button (a settings screen
over §1's table; `ui/channel.js`'s `scaled` applies one page-wide factor today — per-button overrides would sit there).
**DONE THIS THREAD (handoff 46): v7.75 SHIPPED — S2 CLOSED.** `tools/lean-carry.js` (+ `test/leancarry.test.js`): each seat
CARRIES its own lean copy through the wire (sealed, owner-stamped `rv`, slim cards); per step its levelled `wire.hash` =
the referee's view. Found 7 roots the one-step spike could not (CHANGELOG v7.75; LESSONS "v7.75"); after: 90 games ×3 seed
sets, 38,945 steps, **0 divergences**, ~120 B/action. `cards.js slimCard/fatCard`: a revealed card = `{uid,name,pitch}` + a
delta, exact, 550 → 77 B (`test/slimcard.test.js`). 60-seed spike at v7.74 (before the fixes): 2 diverged, 2 rv mismatches
(azalea, `ownReveals` vs referee on a pass: re-check with `node tools/lean-spike.js 60 lean2 --lean --own` — likely closed).
**NEXT — S3, then S4, S5 (the M13 slices):**
3. **S3** commit: each seat shuffles its own deck with a private seed, sends the seed hash + board hash (lobby.js already
   commits seeds; sha256 exists); joint seed for shared randomness. Wire the lean protocol into `net.js` here: `rv` cards go
   SLIM (`slimCard`), each owner stamps its own (`judge.ownReveals`, the round trip). A sealed `cards` uid of a card going to
   a HIDDEN place names it — the wire must not send it. Run `node tools/lean-carry.js 30 <seed>` after every engine change.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.


## SUPERSEDED (2026-12-10) — HANDOFF 47 (CEO session_013xG9x8E9X6frmKhpgDUqLi, at v7.76)

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 47 — CEO session_013xG9x8E9X6frmKhpgDUqLi, 2026-12-09, at v7.76)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), CHANGELOG v7.76, `engine/lobby.js`
lines 1-60 + the SEEDC/SEEDG cases (~295-345).** Grep everything else. (Handoff 46's text → QUEUE-ARCHIVE.md.)

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at handoff 47: fixed 25 · seen 5 · wontfix 7; `show <id>
--out $SP`, never a report-J*.json in the repo). Open `seen`: J17 (M14/M15), J29 (`MATCHUPS.md` answers it — mark `fixed` once
the user has seen it). J8, J33–J39 `fixed`, waiting for the tester. Still not driven on a real iPhone: the iOS keyboard fix
(`--vt`), the Field's two-way scroll, the sideboard guide.
**USER RULINGS (handoff 46, in `docs/ALPHA.md` §1):** non-decision taps STAY; WISH later: per-button channel time.
**DONE THIS THREAD (handoff 47): v7.76 — S3a, private deck seeds, the ENGINE side.** `buildMatch` takes `spec.seeds` (each
seat's own deck seed; the shared stream = the table seed alone); `selfplay.match(…, seeds)`. A deck's uids are numbered AFTER
its shuffle (a list-order uid NAMED its card). Dash's item / Fai's Phoenix Flame come from the LIST before the shuffle (Dash =
list's first eligible = Boom Grenade, was random). `tools/lean-carry.js --private`: each seat builds its copy from ITS seed
only (foe's = a stranger's), checked at the deal + every step: **30 games, 0 divergences** (plain mode too). Fixes it found:
the pregame picks; `view.js` no longer masks a pending's `picked`; `judge.clearKnown` breaks the known bottom when the pitch
goes under and the next draw takes from it in ONE action. Drill `test/privateseed.test.js`. Ten fixtures re-pinned (CHANGELOG).
**NEXT — S3b, S3c, then S4, S5:**
3b. **Lobby** (`engine/lobby.js`, LOBBY_V bump): today the HOST holds the whole seed and the guest builds BLIND. New: each seat
   sends `H(deckSeed)` (+ board hash) and keeps deckSeed; the SHARED seed must be known to BOTH during play, so after the
   guest answers seedG the host REVEALS seedH (joint = existing `seedOf(seedH, seedG)`). `matchSpec` carries `seeds:[own|null]`;
   each client builds the foe's deck from a stranger seed (its view masks it: privateseed.test.js proves the view is equal).
   Judge mode (third device): the judge holds no deck seeds; it can only referee at S4's reveal. Drill: hostref-style table.
3c. **Wire the lean protocol into `net.js`**: each seat steps its OWN lean copy (no host full state); `rv` cards go SLIM, each
   owner stamps its own (`judge.ownReveals`). A sealed `cards` uid of a card going to a HIDDEN place still names a uid: since
   v7.76 a uid names only an opening deck position, so this is now acceptable (say so in HIDDEN-HANDS §8).
   Mid-game shuffles use the SHARED `g.rng` (effects.js ~7089/7130): the foe knows the permutation; with private
   decks that leaks only where the foe knew slots before (a known top/bottom). Decide: owner-private shuffle stream (each
   seat's own rng, committed) — likely needed for S4's replay to stay exact. Run `node tools/lean-carry.js 30 <seed> --private`
   after every engine change.
4. **S4** reveal + replay: end-of-game seed reveal, each client replays the log and checks `wire.hash`; non-reveal = forfeit.
5. **S5** the server: the record (`{matchId, DATA_VER, APP_VER, heroes, board hashes, first, commits+reveals, log}` < 1 KB
   gzipped), agree → record, disagree/spot-check → the existing referee bundle replays the log (the dispute replayer).
   Measure before/after per SERVER-LEAN.md's last section.

## HANDOFF 48 (superseded 2026-12-10 by handoff 49) — its body carried into 49; see git history of QUEUE.md on this branch.

## SUPERSEDED (2026-12-10) — HANDOFF 49 DONE + NEW REPORTS paragraphs (CEO session_013xG9xB4DJveTtumSduTyaZ, at v7.78)

**DONE THIS THREAD (handoff 49): v7.78 — SEALED SIDEBOARDS.** RULING (user, 2026-12-10, `docs/ALPHA.md` §1): "we shouldn't see our
opponent's sideboard choices before the game starts." The board step is seal-then-open like the throw (LOBBY_V 5): `L.sideboard(seat,
gearIdx, cuts, rand) → {board, seal, open}`; `board` is refused before BOTH `boardc` seals and unless it opens its own (`L.canOpenBoard`).
Both pages + every helper/drive updated. **Not yet hidden: the CUTS after both seal** (the plain host referees the full game). S3c
must finish the ruling: in a lean game a seat sends only what play makes public (its worn gear + deck size; the foe's deck is opaque
uids), the cuts stay inside `deckc` and open at the game's end (S4). A reloaded seat between its seal and open loses its `open`
(same as the throw's `openK`) — fine while reclaim replays only at `ready`.
**NEW REPORTS (marked `seen`, UI, iPhone, v7.76 Dorinthea vs Viserai):** J42 "don't pay" on Refraction Bolters' pay sheet opens the
menu right after (a tap falls through — `replay J42`); J44 Stroke of Foresight's prompt: show the card's text and WHICH card was drawn;
J43 WISH: a big red "possession arrow" pointing at the seat with priority, maybe a glow around the board edge. J42/J44 are one small
UI release; J43 is a design pass (mock it first, the user's call).



## (archived at handoff 52) HANDOFF 51's head

### HANDOFF 51 (ALPHA CHAPTER, HANDOFF 51 — CEO session_013xG9xC2B4MSXYxWTQcP1gP, 2026-12-10, at v7.80)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), CHANGELOG v7.77–v7.79, `engine/lobby.js`
(grep `lean`/`DECKC`/`SEEDR`/`BOARDC`), `engine/net.js` lines 1-80 + its host/guest step path.** Grep everything else. (Handoffs 48–49 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 51): v7.80 — S3c PART 1, the owner-private shuffle stream + the play+rx drive fixed.** A seat with a
private deck seed shuffles mid-game with `side.shuf` (build.js `withShuf`, `seedFrom(seed + ":shuffle")`), never the joint `g.rng`;
the foe's view holds `RNG_HIDDEN`; a seat's own copy (`seeds: [mine, null]`) holds the stranger's stream hidden and a shuffle there
only forgets the order (`effects.shuffleDeck`, both shuffle sites); `judge.rulesBuild` keeps it out of the game's `builds` (it had
leaked the foe's stream through `g.builds`). WIRE_V 62, SIDE_FIELDS 55. HIDDEN-HANDS §8 "S3c part 1". The play+rx failure was the
DRIVE: it blocked every point, spent Dorinthea's hand vs Kayo, so she passed her turns (10 turns at 20/20); now blocks to <= 2, and a
"life never changed" failure dumps the feed + own-turn hands; `--only playrx` runs that pairing alone.
**PRE-EXISTING lean-carry divergences (identical on v7.79):** `node tools/lean-carry.js 30 carry --private` → g21 bravo v lyath t27
`/sides/1/hand/3-4` after a pass; seed `s3c` → g2 viserai v kayo t22 `/_discWay/0/*`, g8 enigma v arakni t31 `/sides/0/hand/2-3`.
v7.76 reported 0 on the default seed `carry`, so g21 is LIKELY a regression between v7.76 and v7.79 (bisect: `git worktree` per version). Chase these FIRST: 3c's net.js wiring relies on lean copies.

## HANDOFF 52 (superseded by 53 — CEO session_013xG9x8tPA7pLEgBQjsUJn4, 2026-12-10, at v7.81)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, `SERVER-LEAN.md` (7 KB, whole), CHANGELOG v7.77–v7.81, `engine/lobby.js`
(grep `lean`/`DECKC`/`SEEDR`/`BOARDC`), `engine/net.js` lines 1-80 + its host/guest step path.** Grep everything else. (Handoffs 48–51 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 52): v7.81 — the three pre-existing lean-carry divergences closed.** (1) g21 bravo v lyath: a pitched card
still marked `_kh` (known in hand) rode pitch → deck bottom → end-phase draw in ONE action and came back face up at a slot that leaked
the hidden pitch order — `judge.clearKnown` now clears the pitch zone, and the pitch joins the deck with only `_kb`. (2) s3c g2/g8: a
known-bottom card drawn, discarded at random and put back under (Reincarnate) "stayed" in the block, so its owner never named it;
`view.revealsOf` now counts a block card named by a public trace outside the deck. `lean-carry 30 --private` = 0 divergences on seeds
`carry`, `s3c`, `x9` (90 games). Drill `test/leancarry.test.js` §3 (each fix reverted fails it). No WIRE_V change. The v7.76→v7.79
"regression" was not one: g21 needed both a `_kh` pitch and a deck that ran into the block, which private seeds first produced.
**NEXT = 3c's net.js wiring (below)** — the lean copies are now clean enough to build on.

## HANDOFF 53 (superseded by 54) (ALPHA CHAPTER, HANDOFF 53 — CEO session_013xG9xCefGeEqSCr1Fcn2xC, 2026-12-10, at v7.82)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M13 row, CHANGELOG v7.82, `engine/net.js`'s lean block (grep `createLeanSession`,
~200 lines), `ui/session.js` lines ~300-400 (the room's lobby → `N.createSession({referee: true ...})`), `test/leannet.test.js`
(its `table()` is the exact option set a page must pass).** Grep everything else. (Handoff 52 → QUEUE-ARCHIVE.md.)

**DONE THIS THREAD (handoff 53): v7.82 — S3c's engine half: the lean two-phone session.** `N.createSession({lean: true, stamp:
J.ownReveals, common: V.common, pack/unpack: slim/fat rv cards, seal: J.seal, reduce, legal, state: <own lean copy>})`. Each phone
steps only its own copy; host = sequencer only. Guest acts: INTENT → host stamps its part → COMMIT. Host acts: PROPOSE → guest
ANSWER (its part) → COMMIT — ALWAYS (measured: the guest's part is needed on 57/5,640 steps and a placeholder-count predicate missed
21 — end-phase draws from the known bottom). Canary = `V.common` (hidden zones cut to sizes; equal on 8,667 steps). Never a
snapshot: catch-up / reload replay from the host's full log; a guest that still parts → status `diverged` (S4 decides). The host
pre-checks nothing on a foe action (its cards are placeholders until `rv` is unrevealed): `reduce`'s refusal is the NACK.
`V.level` moved from lean-carry into view.js. No WIRE_V change (new message types only ride a lean session).
**NEXT = 3c's page half:** switch the ROOM (two phones; not the server table yet) in `ui/session.js` to `newLobby({lean: true})`
+ the lean session: after own board send `L.deckCommitMsg(rand, me, board)` (keep `deckSeed` private), the host's `seedReveal`
after the answer, build own copy = `view(newMatch(matchSpec(lob, {seat, deckSeed})), seat)` with `rng` kept (lean-carry's `lean()`;
consider exporting it from view.js), `lean: true` on the state. `view:` then = `V.reView(sess.state(), seat)` (own side whole is
fine for its own screen — check what the board reads). Drive it: `tools/ui-flow-drive.js` two-phone room + `ui-chaos.js`. The
classic board's room (index.html ~9668) and `hub.js` (judge) stay on the referee until S4. A rematch/room reload: `o.state` is the
start copy; a reload needs the lobby secrets (`deckSeed`) persisted beside the room's saved state.

## HANDOFF 74 (superseded by 75) (POLISH FIRST, HANDOFF 74 — CEO session_013xG9xBYRCsgBS1mvQS59aw, 2026-12-12, at v8.02)

**MODEL: opus · EFFORT: medium · NOW: J55, Arakni's Agents on the mat, a livelier die roll, the silent moments given lines (`ALPHA-TIMELINE.md:152`). Then S1.**

**DONE (handoff 74, v8.02 live): T3b, the tutorial coaches. T3 is complete.** In a tutorial (`ui/app.js` TableScreen, `railOn`): a rail over
the foe's half (`.tut-rail`, `ui/flow.css`) with the log's last two lines (a tap opens the menu's log: Menu `view` prop) and, on your move,
the Coach's call + its WHY (`DawnSparring.explain`, memoized on the state). The coach is on in every tutorial; the menu toggle is that game's
last word (Menu `coach` prop; the store untouched). Settings: "Tutorial tips" + "Show tips again" (`ui/menu.js` `tipRows`: at a table only
in a tutorial, in the title's Settings always). Tips: the hero row (quotes `heroCard(0).tx`; fires on a legal hero `activate`; 10 of 17
heroes reach it) and four keyword rows (dominate, overpower, piercing, phantasm; CR 8.3.x verbatim) via the new judge reader
`linkKwsNow(g, names)` (printed via `hasKwNow`, plus a granted one-card cap / piercing on `pend`, minus `loseKw`). Stealth's CR row
"means nothing": no tip. Census moves: `hasKwNow` left keycensus's trainer-only set. Drill +2 tests (sabotaged three ways); the tutorial
drive checks the rail's line/why, its box clear of hand/hub/your half/every tip, the log strip, the per-game coach toggle (sabotaged).
**CEO default, user may overrule:** the rail sits over the foe's half and can cover the top of an attack card in the stage while it shows.
Gate: 5089 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; ui-flow-drive (all) 216 PASS · 0 FAIL; livecheck ALL PASS (a first run hit a
transient CDN tunnel error; rerun clean); server v8.02 (fn v352). Not rerun: `npm run play`/chaos (the only engine change is a new pure reader no policy asks).

**NOW — J55 (opus · medium), UI only, the engine's choice untouched** (`node tools/reports.js show J55`; mark it `fixed` when shipped):
1. **Arakni's Agents on the mat:** the six Chaos Demi-Heroes `engine/build.js:147` `agentsOf` derives (and :164/:301 notes; `_isAgent`
   :445). Show them on Arakni's mat (`ui/mat.js` hero cell :158), the current one marked, each tappable to its card (the card sheet the
   mat cells already open). Ask the build/state, never card text in the UI.
2. **F4's die roll animated:** `ui/flow.js` `SitDown` :297 (the `sg.die` branch :318; `seatingLocal` sets `die: true` :115–117). A
   real roll per MOTION.md, honouring reduced motion; the drive's F4 checks (`tools/ui-flow-drive.js` rematchJourney reads `[data-b="coin"].die`).
3. **The silent moments:** a drive that logs each state change with no `announce.say` line (`engine/announce.js`), the worst few given a
   line (feed-voice rules; `noopvoice`/`feedvoice` drills).
If it will not fit one thread, ship (1) alone and split (2)+(3) in the handoff.
**THEN — S1** (opus · high, the strategy miner). RUN ORDER: … T3 ✅ → **J55** → S1 → P4 → P5 → P6 → S2 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 93 — CEO session_013xG9xCRtaWvL1bXrT6JsJ6, 2026-12-13, at v8.19)

**MODEL: opus · EFFORT: medium · NOW: P10 — every card, every line: enigma, dash, azalea (the P9 recipe).**

**DONE (handoff 93): P9, SHIPPED as v8.19.** Mournful Casket's "If an ally has been put into your graveyard this turn" was read
and always false: `effects.defCondMet` (engine/effects.js, above `defSelfMet`) now answers `allyDied` from `opts.turn`, and every
`defendValue` caller passes `turn` (both walls, `judge.wallTally(sd, link, turn)`, `defValueNow`, a defense reaction's value,
`temperHold(sd, piece, hd, turn)`, `fileWall`, the trainer's `_atkOpts`). Eight scenes: gravy.js +3 (the casket, High Tide, every go
again incl. Limpit/Carrion Crown/Mage Master Boots), fai.js +3 (plain go agains; the "2 or more Draconic chain links" five + Dragon
Power; Blaze Headlong), briar.js +2 (plain go agains; Lightning Surge, Entwine Lightning, Path of Same Ends). Three sabotages caught.
Cold judge (sonnet): PASS, every value right. **FINDING:** WITNESS.md is a v7.97 census and stale: every other NEVER FIRED line of
these three heroes already resolved at the table (go again returned the point). So in P10, PROBE FIRST: one throwaway script that
plays each never-fired card at 1 ap and prints ap/damage (`sceneRun`/`table`/`gear`/`atLinks` at the top of `tools/scenes/fai.js`,
`briar.js` adds a `soak` answer); write scenes from what it prints, and look hard only at what misbehaves. Gate: 816 games 0/0/0
stalls, chaos clean, fairness clean. Trap: `test/defstatic.test.js:385` scans source for the text `handDefenders}`: keep that key LAST.

**NOW — P10 (opus · medium):** enigma (12 never fired), dash (8), azalea (23) — `sed -n "/^## enigma /,/^## /p" WITNESS.md | grep
"NEVER FIRED"`; check each name with `grep -l -F "<name>" tools/scenes/*.js test/*.js` and only CITE what a scene already drives (in
the new helper comment). End with the cold JUDGE (sonnet, a small brief: the new scenes' diff + the printed-text one-liner in this
thread's brief pattern). **Leftovers (small scenes, any thread):** P9 judge: Mage Master Boots' granted go again on the NEXT non-attack
action; Path of Same Ends' instant "{r}: This gets go again" with the arcane soaked; Carrion Crown refused with no ally in hand.
P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae's enter/leave arcane and its action-phase destroy, Malefic Incantation
at 0 verse and its once-per-turn, Pick Up the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P8 ✅ (v8.17) → S2 round 2 ✅ (v8.18) → P9 ✅ (v8.19) → **P10** → P11 → P5c–f → P12 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 94 — CEO session_013xG9xAvfdm2DP1oS3zkh4S, 2026-12-13, at v8.19 + 522fa40)

**MODEL: opus · EFFORT: medium · NOW: P11 — every card, every line: boltyn, lyath (the P10 recipe). Closes P6–P11.**

**DONE (handoff 94): P10, on main as 522fa40 (scenes only, NO release: APP_VER stays v8.19, server untouched).** Probed every
NEVER FIRED line of enigma (12), dash (8), azalea (23): NONE misbehaved (WITNESS.md is stale, as P9 found). Eight scenes: enigma.js
+2 (Fluid Motion / Manifest Muscle / Second Tenet each pay only on their own fact; Spears' go again; Unmovable +1 from arsenal),
dash.js +1 (Re-Charge! go again; Talishar shatters at 3 rust), azalea.js +5 (nine plain go agains; Bull's Eye Bracers and Death Dealer
put an arrow up, then Swift Shot's go again / Dry Powder's +2; Bolt'n' Shot only when pumped; Drill/Infecting Shot aim; Widowmaker at
0/1/2 defenders). Three sabotages caught. Cold judge (sonnet): PASS, every value right. **NEW TOOL:** `c.drive(g, A, {blocks, react})`
in `tools/scenes/runner.js` plays/activates one thing for seat 0 and runs it to the end (pick prompts take the first card; seat 1 blocks
with `blocks`, reacts once with `react(n)`); returns `{n, dmg, worth, ap}`. Use it; do NOT copy `sceneRun` again. Table helpers to copy:
`deskA`/`gearA` at the top of azalea.js. Gate: 5241 tests 0 fail 5 skipped, fairness clean, scenes 171.

**NOW — P11 (opus · medium):** boltyn (12 never fired), lyath (18) — `sed -n "/^## boltyn /,/^## /p" WITNESS.md | grep "NEVER FIRED"`;
`grep -l -F "<name>" tools/scenes/*.js test/*.js` and only CITE what a scene drives (the new helper comment). PROBE FIRST (one scratch
script with `R.ctx().drive`), scene what it prints, look hard only at what misbehaves. A non-attack must stop at the layer (`drive` does);
a pick "you may" needs an answer or it declines. Ship as a release ONLY if the engine changes; scenes alone go to main as a plain commit
plus a CHANGELOG "after v8.19" note (as 522fa40). End with the cold JUDGE (sonnet, small brief). Then mark P6–P11 ✅ in ALPHA-TIMELINE.md.
**Leftovers (small scenes, any thread):** P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P9 ✅ (v8.19) → P10 ✅ (522fa40, scenes only) → **P11** → P5c–f → P12 …

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 117 — CEO session_013xG9x8Jvkq79sTaGud65oN, 2026-12-14, at v8.38)

**MODEL: sonnet · EFFORT: medium · NOW: P16b — a MOCK of J45's chain and priority picture with J43's possession arrow, for the user to rule on; no code.**

**DONE (handoff 117): P16a, v8.38.** All five carried table items closed. (3) BACK on the flow screens: `ui/app.js` `holdFlow` (one history
entry off the title and the table; a back pops it and presses the screen's own `aria-label="Back"` button; a table unwinding onto our
entry is told apart by a per-page token); drills `test/ui-pager.test.js` (its `fakeRoot` now keeps several listeners per event) and
`node tools/ui-flow-drive.js --only back` (new, real `history.back()`). (4) `ui/panels.js` `cancelWord`: a soak's cancel reads "Back to
the barriers", a toll's "Back to the choice" (model `payCancel`, the hub's aria-label); drill in `test/arcane.test.js`. (5) an effect
beat's card flies to the chain only if it is on the chain/stack after the step, else fades in place (`ui/announce-view.js` `onChain`,
`stays` → `fadeOut`, `ui/director.js` announce leave); drill in `test/ui-announce.test.js`. FOUND ANSWERED, now drilled: (1) Gravy's
allies clear the pill at 375x548 (J35 in `tools/ui-drive.js --only targets` asserts no arena card crosses `[data-b="pill"]`, every
size, both engines); (2) the F8 X stays put while the menu body scrolls (the tutorial journey asserts it). Gate 5361 tests, 0 fail, 5
skipped; scenes 179/0; fairness 0; targets/tutorial/back PASS both engines. Server v8.38, livecheck ALL PASS. FLAKE seen once: WebKit
J19 at 375x548 "life 20 30px is not the largest type" (passed on rerun and on main). STILL OPEN, PRE-EXISTING (handoff 116):
`tools/ui-drive.js --only states3` fails on both engines (T5's glimpse ~50 px right of its mock, `glimpse-pitch` missing) — P17 must
fix or record it (it is part of "the drives green").

**NOW — P16b (sonnet · medium; ALPHA-TIMELINE.md :188), a mock only, no code:** one new file `docs/crescendo/mockups/table-12-chain.html`
(copy the head and `table.css` link of `table-4-attack.html` / `table-7-reaction.html`; 393x852 frame). The tester's words (inbox, `seen`):
J45 "We need a better representation of the chain, its length and the mechanic of breaking it." J43 "a big red 'possession clock' style
arrow board that points in the direction of the player who has priority … we want priority to hit the players attention every time,
maybe even a little around the whole board". Draw 2–3 variants side by side (e.g. A: a chain-link rail with numbered links and a
"chain breaks" moment; B: the priority arrow as a band across the centre; C: an edge glow on the holder's half), each captioned with
what it costs the screen at 375x548. Add the file to `docs/crescendo/mockups/index.html`'s list. Then mark J45/J43 in the handoff as
"mock ready — awaiting the user's pick" (do not `mark` them fixed). Ship = push the mock to main (no APP_VER bump: no page change;
CEO default). **THEN P17** (opus · medium): the W1 exit gate (ALPHA-TIMELINE.md "W1 EXIT BAR") incl. states3, and a real-iPhone
checklist for the user.


## (archived at handoff 125) HANDOFF 124 head
### HANDOFF (POLISH FIRST, HANDOFF 124 — CEO session_013xG9x8wxDgCd4ktGZcAqNF, 2026-12-16, at v8.43)

**MODEL: opus · EFFORT: medium · NOW: P5g4 — CR 8.5.20 on (69 GAP): close the rules in `CR-COVERAGE.md` the way P5g1–3 did, one slice, ship v8.44.**

**The user's words (2026-12-16, again with the relay prompt):** "add in an extra step where we really look back at the interface and the
controls and compare it to Melee again, and try to tie everything up and keep improving the overall look of everything." The same
ask as 2026-12-15 (P19). CEO default, user may overrule: it is now a STANDING CADENCE: after every 3 engine/rules threads, one
LOOK-BACK thread (sonnet · medium: drive every screen on real art, compare to Melee's flow, fix what stands alone, update REVIEW-N).
**P19c (the next look-back) comes after P5g4 and P5g5.** It starts from `docs/crescendo/REVIEW-5.md`: item 7 (chain card left of centre) is the
only open item; REVIEW-4 #3 (name plate) is clamped but unmeasured on a real iPhone.

**DONE (handoff 124): P19b, v8.43 LIVE.** An exact payment plays itself: pitch the cost and the card goes after 450 ms (`ui/model.js`
`payAuto`: exact, > 0 pitched, not a hand ability / prompt cost, no sheet open; `ui/table.js` `autoKey` effect; any tap changes the key
and cancels). A paid play is now pick, Play, pitch. The mat page keeps 14 px / the safe-area inset under its bottom row (REVIEW-4 #8;
mockup `mat.css` moved the same way). Drive guards: `ui-flow-drive` first5 (an `auto` branch: waits for the auto-play, taps the
confirm only after 1.2 s, i.e. an over-payment) passes Chromium 6 taps / WebKit 8 (2 tips); `ui-drive` T3 now drives an
OVER-payment (an exact one never shows its confirm); `test/ui-table.test.js` "ONE TAP LESS" (12 seeds, exact / over / under; sabotage
caught). Gate: 5413 tests 0 fail 5 skipped; scenes 179; fairness clean; full ui-drive green (the one WebKit channel fail at 430x932,
"End turn does not fill while held", was load from a second drive running at once; alone it passes). Inbox: 0 new.
**Learned:** never run two drives at once (a timing drive reads a loaded machine as a failure); the full `ui-drive` takes ~25 min, run
it in the background to a file and wait with one until-loop; `--only states` + `--only channel` are the quick re-checks.

**P5g4 (opus · medium), one thread:** `awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.5\.([2-9][0-9])"` lists the 69; take a slice you can
close with quoted CR text and a scene each (P5g1–3's pattern; quotes at `effects.js` `runOps` sites; `tools/approx.js` for the unsettled).
**THEN** P5g5 (8.6, 38 GAP, opus · medium); then **P19c the look-back (sonnet · medium)**; then the PILOT pass (opus high, an A/B per loser
seat, SPX gates) — or P18 the moment the user picks a T12 drawing.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 127 — CEO session_013xG9xCSBgrTJTNXbxHaPMm, 2026-12-16, at v8.46)

**MODEL: sonnet · EFFORT: medium · NOW: P19c — the look-back: drive every screen on real art, compare to Melee's flow, fix what stands alone, write REVIEW-6.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** after every 3 engine/rules threads, one LOOK-BACK thread (sonnet · medium: drive
every screen on real art, compare to Melee's flow, fix what stands alone, update REVIEW-N). Count since P19b: P5g4 (1) → P5g4b (2) →
P5g4c (3) ✅ → **P19c the look-back (now)** → P5g5 (1) → … P19c works from `docs/crescendo/REVIEW-5.md` (main): item 7 (line 48, the
chain card left of centre when nothing is on its right) is the only open item; REVIEW-4 #3 (name plate clamped) is unmeasured on a real
iPhone. Drives: `tools/ui-drive.js`, `tools/ui-flow-drive.js`, `tools/ui-circuit-drive.js` (393×852, Chromium + WebKit; WebKit setup in
the TOOLBOX). Write `docs/crescendo/REVIEW-6.md` in REVIEW-5's shape (Melee's five points, items ranked with boxes, "Good, keep"). UI only:
no engine, parser, AI or server change in this thread (a rules finding goes in the handoff for an opus thread). Ship v8.47 if anything
changed; the server must still match (`node tools/supabase-deploy.js --dry-run`).

**DONE (handoff 127): P5g4c, v8.46 LIVE.** CR 8.5.25–8.5.52 (30 rules) closed: become (the brood), create a card, equip, transcend,
retrieve, return to the brood — each quoted at its site (`effects.js`; 8.5.41b/c in the new `game.equipWhy`) and driven in the new
`test/cr8f.test.js` (10 drills; sabotage of the fix and of the equip check both caught). **One real fix:** a retrieve (Pick Up the Point,
Up Sticks and Run) offered a graveyard dagger with both hands holding a weapon (a Mark beside a Graphene Chelicera), so Arakni paid {r}
for a third weapon; CR 8.5.51a: a card that cannot be equipped cannot be paid for. `equipWhy` is now the one answer for a token equip and a
retrieve. Three stated ledger records + probes: `become-only-the-brood` (8.5.25b–d), `transform-never-asked` (8.5.36, Levia's inventory
cards), `exchange-never-printed` (8.5.49). **Section 8.5 has no GAP left; ch. 8 GAP 68 → 38** (all in 8.6). Gate: 5442 pass, 0 fail, 5
skipped; scenes, fairness, chaos clean; play 816 games, 0 refusals/violations/stalls (1 draw). Server v8.46 (version 440); livecheck ALL PASS.



## HANDOFF — START HERE (POLISH FIRST, HANDOFF 130 — CEO session_013xG9xAQ2PnHvrDMx8ToWJw, 2026-12-16, at v8.49)

**MODEL: opus · EFFORT: medium · NOW: P18 — build the chain picker A + B (J43/J45) on play.html. Plan is below.**

**STANDING CADENCE (user 2026-12-15/16, CEO default):** one LOOK-BACK thread (sonnet · medium) after every 3 engine/rules threads.
Count since P19c: P5g5 (1) ✅ → PILOT-1 (2) ✅ → **P18 (3)** → look-back P19d (works from `docs/crescendo/REVIEW-6.md`, main).

**THE USER (2026-12-16, in chat):** "I don't understand the iPhone checklist or the choice you want me to make — see if you can make an
executive decision or request new permissions to finish the checklist. Otherwise, keep a running 'tester job aid' that I will request
before my next testing session." → **`docs/TESTER-JOB-AID.md` (main) is that aid. EVERY thread that ships something only a real phone can
check ADDS ONE PLAIN LINE to its "Try these" table** (do this / right when / version). Never ask the user to pick between options: decide,
mark it "CEO default", list it under "Decided for you". When the user asks for the job aid, send that file (SendUserFile). No permission
reaches an iPhone from the container (WebKit at 393x852 is already done), so its lines wait for the user's session.

**DONE (handoff 130): PILOT-1, v8.49 LIVE.** Lyath's misplay family = OVER-BLOCKS FROM A PRINTED WALL: `sparring.js` `wallOf` summed printed
defence; Blade Beckoner Helm/Plating (+1{d} vs a weapon attack) made her declare all five pieces + a hand card at Dawnblade 6 (wall 9). Now
`wallOf(sd, g, seat)` reads `judge.defValueNow` (gate `SPXWALLLIVE`, a `seatGate`, `WALLLIVE_SEATS = ["lyath"]`, ~:222, :527). MEASURED, her
seat, 24 seeds, 384 games: wins 84 -> 85 (0-11: 44 -> 48; 12-23: 40 -> 37, noise); over-blocks 26 -> 21 (16 foes, 2 seeds). Her remaining
over-blocks are the LETHAL/REACH family (hp 1-4: "Block with everything" plus Dorinthea's pump reach), a measured policy, left alone. Her
losses are mostly not the blocks (MATCHUPS calls 9 of her cells DECK). **T12 DECIDED: A + B** (CEO default at the user's request).

**P18 plan (opus · medium, UI only, no engine change):** build A (the chain rail: numbered links, who played each, which resolves first; the
break = a dashed seam + "Chain closes: 2, then 1") + B (the red priority band, chevrons toward the holder, brass with no arrow at the break)
from `docs/crescendo/mockups/table-12-chain.html` (CSS :30–41 `.rail`, the band's rules after it; at 375x548 drop A's title and B's words).
Code: `ui/model.js` ~:206–250 (the stage: `rail`, `links`, `chain`) and :172 (`ctx.holder`, J34's life-bar glow; B adds, replaces nothing),
`ui/table.js` ~:112–125 (stage markup), `ui/table.css` (grep the class names in every ui/*.css first, J48). Drive `tools/ui-drive.js --only
play` and `states4` at 393x852 and 375x548, Chromium + WebKit: the rail and band cover neither the hand nor the step pill. Then ADD a job-aid
line ("watch the chain: the numbered dots and the red arrow"). THEN the look-back P19d; then PILOT-2 = Blaze (opus · high).
**Carried from PILOT-1 (unscheduled):** an A/B of `SPXWALLLIVE=all` (every seat with conditional-defence gear or hand cards).
**Drive tip (UI threads):** the full `ui-drive.js` takes >10 min here; run `--only t1`, `states4`, `play` separately, in the background.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 161 — CEO session_013xG9xAMpgo5eiYGWnFWCeh, 2026-12-20, at v8.73)

**MODEL: sonnet · EFFORT: medium · NOW: R12 = the look-back (UI only, no engine/AI/server code; the cadence's 3 of 3 is done). ONE item: the Coach POINTS at its card (J117, real): in the tutorial, the hand/arsenal/gear card named by the Coach's call gets a visible ring, so a newcomer does not have to hold every card to find it. `ui/app.js` ~:265 already has `call = DawnSparring.explain(...)` (`call.action.uid`, `call.action.from`); pass the uid down to the table and add a class on that card (`ui/table.js` hand/arsenal render, `ui/card.js`); grep the CSS for the class name first (J48 `.life`). Ring only while railOn && coachOn; nothing at a networked table. Drill: `tools/ui-drive.js` at 393x852 asserts the ringed element's box is the card the call names (Chromium + WebKit). If room remains: J118(2), the Single Player hero pick does not reach the Tutorial (Title keeps "YOUR HERO: KAYO"). Gemini round 14: REGULAR on Azalea (her new plan). Stop at ~80 tool calls.**

**v8.73 ✅ (R11c; J115–J119 triaged; gate 5529 pass / 0 fail / 5 skipped, scenes 179/0, fairness exit 0, play 816 games 0/0/0, chaos exit 0; server version 494; livecheck ALL PASS):** Azalea's census (a probe over `selfplay.play`, 96 games): 472 of 764 turns begin with an EMPTY arsenal (arrows are arsenal-only, CR 8.2.6a), and 76 of ~200 empty starts with an arrow in hand opened on Bull's Eye Bracers (destroy this: load an arrow) while Death Dealer (load AND draw, stays) was legal: the spare-action fallback walked gear by uid. New reader `judge.abSpendsPiece`, new seatGate **SPXKEEPPIECE** (`KEEPPIECE_SEATS = ["azalea"]`, `engine/sparring.js`): a piece that stays first. Bracers-first 76 -> 1; seat screen seeds 0-95 **809 -> 848 of 1536** (-2, -1, +6, +9, -3, +21, +1, +8): at the bar (+4.9 a block), CEO call: shipped with her PLANS line ("load with the bow, save the bracers"). **Briar is the last tutorial gap** (R11a: nothing clears; her seat wins ~152/192; next Azalea lead: her wall blocks with def-3 arrows while her arsenal is empty). LESSONS.md "R11c". **J115** fixed (the call names the half: "Play Shock", "Meld both halves of ..."). **J116** half: the Instants tip lost "priority". Gate fixes: `test/speccensus.test.js` leg 46 (`ctrStamp`, Dash v Enigma "ctr-3-8"), `test/ui-announce.test.js` hidden names match whole words ("INFECT" vs "INFECTING SHOT").
**CADENCE:** R11a/b/c = engine threads 1-3 of 3 ✅ → R12 look-back (now) → the count resets. After R12: the CRITIC pass on the tutorial primer of all 14 heroes, J118(2), J116's arcane/Embodiment/fusion tips, J114's tip-closes-on-foe-turn (IDEAS below).
**GEMINI score:** r13 (NEWBIE on Briar, v8.71): J115 real (fixed v8.73), J116 half (priority fixed; hero-mechanic tips an IDEA), J117 real (R12), J118 half (CLICK = desktop pointer, as J114; the hero-pick sync real). 3 of 4 real or half: keep the lens. Round 14: REGULAR on Azalea.
**CHANGELOG note:** CHANGELOG.md on main holds v8.73 at the top.
**HOSTING NOTES (for the user, one line):** `node tools/site.js --out dist`, upload `dist/` to any static host (https for the service worker). CEO default: no CI job publishes `dist/` yet (user may overrule).

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 165 — CEO session_013xG9x8WtqKJwuvnoDUBXhB, 2026-12-20, at v8.77) (header line archived at handoff 166; its NOW was R15 = Briar, done v8.78)
