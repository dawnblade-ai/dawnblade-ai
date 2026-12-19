# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 144 — CEO session_013xG9xCiHJxYFzhpYX3RLCR, 2026-12-19, at v8.57)

**MODEL: opus · EFFORT: high · NOW: DBR = dead-but-running (CR 4.5.3): a seat at 0 HP mid-chain is asked to declare blockers for the NEXT link before `over` sets. Probe where `judge.js` sets `over` (damage step) vs when the next link opens; fix in ONE shared body (effects.js/judge.js, both boards); a drill for 0 HP mid-chain (sabotage it); quote CR 4.5.3 verbatim from rules.fabtcg.com in the source comment. Gate + `node tools/chaos.js`; release if the engine changes.**
Repros (Gemini r4/r5, UNVERIFIED, check first): fai vs arakni seed=4 Steady T19 (Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, Art of the Dragon: Fire opens); fai vs arakni seed=8 T21; fai vs viserai s10 Steady T23; kayo vs lyath s2 Sharp T16 (`tools/matchups.js`/`tools/reports.js replay`). Also in J62 #2 (`engine/sparring.js:2199`, `ea.over || eb.over` conflates the player's loss with the Coach's win; the Review text says "wins the game from here" on a survival block): fix with DBR if it is one line, else file it for R5.

**R4 ✅ (v8.57, handoff 143's step, P19f critic look-back; main dfff0d3):** FIXED: index.html's redirect to play.html sat BELOW the render-blocking Google Fonts sheet, so a slow line showed the classic menu/blank until the fonts returned (Gemini's "~2 s flash"); it now stands first in the head (`test/ui-sync.test.js`). MEASURED at 393x852 (element boxes, scratch probe): the announcer slab covers 60 px = 31% of the foe's half (y 60-120 of 56-250) for ~1 s, the turn banner is 48 px at y 176-224 for ~1 s; the Coach's call card exists only in the tutorial (`ui/app.js:298`, gated on `tut`; J62 #1 "dead Coach toggle" = by design, `dawnui.coach` only shows in the tutorial). Both overlays are brief, so the user's LAYOUT idea stays an IDEA (an icon pair is a redesign, not a fix). **NOT CHANGED ON PURPOSE:** "Next: arsenal" (R0 #4): the user asked for that word (J54), so it stays. Open R8 items (UI, any sonnet thread): R0 #5 (the Review ranks a turn identical to the Coach's call) and #6 (hand text ~8 px, say "hold a card to read it" in the first tip); the at-rest table is large and empty at turn 3 (the foe's portrait is dim, ~55% of the screen shows no card): the critic's lever for "visually stunning" is a resting-state camera (foe rail or the chain art lit at rest), a design thread. `tools/ui-drive.js --only t1` 375x548 still times out on cold load (the known effect); `states` at 393x852 not re-run.
**J62 (Gemini REGULAR v8.55, marked seen):** #1 by design · #2 above · #3 (Review has 0 diffs on an unpayable hand, the Coach says endTurnKeep while two cost-3 cards sit at maxPitch 2) → R5 · #4 a reload re-deals (the carried "a reload loses deckSeed") · #5 Dash after a big block: the Coach only says "Pass" (R5 reading list) · #6 S2 shipped v8.56. **GEMINI score:** r1 4 real/1 false · r2 1 · r3 5 claims/1 bug · r4 + r5 filed (DBR the one real) · J62 (REGULAR): 1 real wording bug, 1 by design, 1 known. Round 6 = the lens PART 7 names for DBR (PRO).

**R3 ✅ (handoff 142, no release; 081f42f):** Iyslander's starved hands = the generic cost-3 reds kept while blocking with defence-3 spells; SPXLIVEKEEP noise (LESSONS.md "PILOT-7").
**R5's reading list (under-blocks + the hand over-blocks R2 moved there):** Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo
(`tools/matchups.js viserai dorinthea 6`, read `over`/`wasted`); a5d4fb7's round-3 filing; PILOT-5's `SPXKEEPBEST` cut Bravo's 7 -> 1 while wins fell.
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO): 5 claims, 1 bug fixed (v8.55),
#2 measured (R2: real count, not a misplay; KNOWN NON-BUG added), 2 refuted, 1 design. Round 4 (v8.55, PRO): ask the user to paste it.
**GEMINI r4 FILED (user pasted, 2026-12-19; PRO, 260 games, built on 936e00f / sage-v19, labelled v8.55; UNVERIFIED, check each against the code first):**
verified fix: Dorinthea vs Lyath wastedRx=0 (R1's wallNow holds). (1) **DEAD-BUT-RUNNING (CR 4.5.3), the one that may be a real bug:** fai vs arakni seed=4 Steady T19 (seed=8 T21 at -1 HP): Brand with Cinderclaw drops Arakni 2 -> 0, `over` stays null, the next link (Art of the Dragon: Fire) opens and the defeated seat is asked to declare blockers until `over` sets at reaction->damage. Probe: `judge` damage step, where `over` is set vs when the next link opens; a drill for 0 HP mid-chain. Goes to R5 or its own small thread (rules = opus).
(2) wasted defense reactions vs Dawnblade: arakni s2 Steady/Sharp T1 (wall 6 live, Den of the Spider +3), arakni s4 T13 (wall 5, Frailty Trap +3), briar s1 T1 (wall 6, Sigil of Suffering +4), briar s4 T3 (wall 9, Sigil +4). Same family as R1's wallNow (Arakni/Briar reactions not yet covered?). (3) T1 over-block vs Dawnblade: dorinthea vs bravo s1 (4 gear = wall 7, still blocked Edge of Their Seats -> 10); Viserai too (the HAND over-blocks R2 moved to R5). (4) Bravo T1-T2 armour on 14/62 hits <= 4 power at 20 HP: R2 measured gear counts and found holding iron back LOSES; likely KNOWN NON-BUG. (5) lethal under-blocks (R5): kayo vs bravo s3 Sharp T23 (0-block vs Buckwild 5), dorinthea vs lyath s4 Steady T21 (0-block vs Dawnblade 3 at 1 HP holding Oasis Respite).
**GEMINI r5 = J61 (marked seen, UNVERIFIED; PRO v8.55, 240 games):** starved/dead turns Kayo vs Iyslander 145/71, Azalea vs Iyslander 89/29, Kayo vs Dash 73/38; hand over-blocks Viserai 38, Lyath 29 → R5's reading list (repros: kayo vs lyath s5 Sharp T21 wall 9 vs 7 then dead; dorinthea vs lyath s10 T1 6-card block). **DEAD-BUT-RUNNING seen twice more** (fai vs viserai s10 Steady T23; kayo vs lyath s2 Sharp T16): give it its own small opus thread before R5 (CEO default) — probe where `over` sets vs the next link opening.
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
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1, R2, R3 (3 of 3) → S2 ✅ → R4 ✅ (v8.57) → count reset; DBR is engine thread 1 of 3.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (cut, nothing pushed) → R0 P19e ✅ (v8.53) → S1 ✅ (e3429e3) → Gemini shield ✅ (v8.54) → R1 PILOT-5 ✅ (v8.55, wallNow; Bravo left) → R2 PILOT-6 ✅ (no release; gear counter) → R3 PILOT-7 ✅ (no release) → S2 cache ✅ (v8.56) → R4 P19f ✅ (v8.57) → **DBR** (dead-but-running, opus) → R5 PILOT-8 → S3 load on demand → R6 P20 desktop → R7 PILOT-9 → R8 P19g (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: a hover zoom on hand cards and keyboard play (Gemini J59; R6) · the Gemini lens as a scheduled nightly once its hit rate holds.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 143: J61 marked seen). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.57** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.57. USER RULINGS: `docs/ALPHA.md` §1.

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
