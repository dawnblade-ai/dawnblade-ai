# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (THE LENS WEEK, HANDOFF 148 — CEO session_013xG9xBoChtVbSc846b9UkE, 2026-12-19, at v8.61)

**MODEL: opus · EFFORT: high · NOW: R7 = PILOT-9, an AI policy A/B (ALPHA-TIMELINE.md PART 7 row R7). Two jobs, each may end "no release": (1) the Sharp search walled SHORT at a lethal power that never moved: `node tools/matchups.js lyath dorinthea 5 --sharp`, game lyath-vs-dorinthea seed 15839 (first=1) T16 (pd 7, wall 5, hp 2, Tension in the Air spare); the search's wall is `o.wallSet` (engine/sparring.js ~:1697-1699, set at ~:2151), Steady has no such case. (2) the pump family: two earlier reach cuts moved wins 0 (SPXREACH notes, sparring.js ~:573-579); try a reach of TWO pumps only vs a foe whose deck pumps a weapon twice (Dorinthea: 8 of 12 Sharp under-blocks were Dawnblade). Then Gemini J66/J67's list: 6 Steady deaths with wall=0 while holding blockers (briar v fai s=1 T9 Rush of Power 3+1 arcane, held Fire that Burns Within d2 + Brand with Cinderclaw d2; briar v viserai s=4 T11 Scorpio at 2 life, held Mauvrion Skies d2; briar v fai s=3 T9): are those defence-2 cards legal blocks that turn, and does SPXHITDMG (sparring.js ~:615) see Rush of Power's arcane? Gate per seat, A/B the hero's seat at 3 seeds (6-12 if unresolved), then the full ladder. This is engine thread 3 of 3 -> R8 is the REGULAR look-back.**

**R6 ✅ (v8.61, main; server v8.61; UI only):** the desktop table. A wide, tall window (>= 900 x 760, `ui/tokens.css` tail) gets 118 px hand cards and a 200 px tray; the row centres by auto margins on its ends (`ui/table.css` tail). A pointer-gated `deskHand` (`ui/table.js`, hover + fine, never the width): hand and rail cards take Tab, Enter/Space = tap, `i` = hold/inspect, and a hovered or focused card floats a larger DOM-only copy (no data-uid). `ui/boot.js` `pointerWords`: on a mouse device the instruction "Tap a card" reads "Click" everywhere (observer; the feed's "taps to pay"/"tapped" and the `.rl` Rules rows stay). One Alpha badge on a wide title (the stamp hides), the gear is a cog + title. Phone boxes unchanged (`tools/ui-drive.js --only t1` PASS). New `tools/ui-desktop-drive.js` (desktop + phone halves; sabotaged: centring rule and Enter handler each fail it); `openPage`'s viewport takes a third entry "desktop". NOT done (J59 leftovers, R8): the title and menus are still the phone's left-aligned layout on desktop (art-less in an offline drive), ord-left/right chevrons clipped in their 44 px circles, the first-time tip stretches full width.
**S3b (unscheduled, ~160 KB more):** `engine/servertable.js` (72 KB) stays eager because the title reads `doorChoice`/`doorOpen` (session.js `modes`), `savedSeats` (app.js `savedSeat`, the rejoin banner) and `sendReport` (menu.js ~:74); split those few readers out, then lazy the rest. The Circuit (`ui/circuit-view.js` 54 KB, `circuit-play.js` 33 KB, `circuit.css` 29 KB) stays eager because `ui/select.js:73` calls `CV().useStore()`, a HOOK, only when the view is loaded (a late load would change the hook count mid-life): make that call unconditional first. `ui/circuit.js` (the store) is read by select/pad/identity at title.
**J66/J67 (Gemini PRO r6 at v8.58, duplicates; marked seen):** DBR verified 0 in 348 games. Its "next week" list = 6 Steady deaths with wall=0 while holding blockers (briar v fai s=1 T9 vs Rush of Power 3+1 arcane, held Fire that Burns Within d2 + Brand with Cinderclaw d2; briar v viserai s=4 T11 Scorpio pow 1 at 2 life, held Mauvrion Skies d2; briar v fai s=3 T9) -> R7 PILOT-9's reading list (check: are those defence-2 cards legal blocks that turn, and does SPXHITDMG see Rush of Power's arcane?). Its edge case: `ui/review.js:150` `if(!c || !(c.gap > 0)) return null` silences `costWords` when `over:"survive"` rides with gap 0 -> R8 (verify first).
**J68/J69 (Gemini, marked seen):** J68 = PRO v8.59 verification, all pass (612 headless games, 0 lethal under-blocks). J69 = a tester wish: (1) a documented JSON endpoint or `tools/judge-send.js` so headless sweeps can file with a replay, (2) a timeout + visible error when JUDGE!! stays on "SENDING…" (R8: verify first, `grep -rn "SENDING" ui engine index.html`), (3) JUDGE!! from the title Settings with `replay:null` and a `source:"playtester"` tag. Items 2 and 3 are small; 1 is a server-side idea.
**R5's OTHER HALF -> R7 PILOT-9 (CEO default):** (a) the Sharp search walled SHORT at a lethal power that never moved: `node tools/matchups.js lyath dorinthea 5 --sharp` area, game lyath-vs-dorinthea seed 15839 (first=1) T16: pd 7, wall 5, hp 2, Tension in the Air spare (the search's wall, `o.wallSet` at sparring.js ~:1692; Steady has no such case). (b) the pump family: two earlier reach cuts moved wins 0 (SPXREACH notes ~:575); try a reach of TWO pumps only vs a foe whose deck pumps a weapon twice (Dorinthea: 8 of 12 Sharp under-blocks were Dawnblade). A no-release verdict is fine.
**R8's open items (from R4, archived as handoff 144):** R0 #5 (the Review ranks a turn identical to the Coach's call), #6 (hand text ~8 px: "hold a card to read it" in the first tip), the at-rest table's empty middle (a resting-state camera, a design thread); `tools/ui-drive.js --only t1` 375x548 cold-load timeout.
**R3 ✅ (handoff 142, no release; 081f42f):** Iyslander's starved hands = the generic cost-3 reds kept while blocking with defence-3 spells; SPXLIVEKEEP noise (LESSONS.md "PILOT-7").
**R7's reading list (was R5's: the hand over-blocks R2 moved there):** Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo
(`tools/matchups.js viserai dorinthea 6`, read `over`/`wasted`); a5d4fb7's round-3 filing; PILOT-5's `SPXKEEPBEST` cut Bravo's 7 -> 1 while wins fell.
**GEMINI score:** r1 (v8.52) 4 real, 1 false · r2 (v8.53) 1 real (shield, v8.54) · r3 (v8.53, PRO): 5 claims, 1 bug fixed (v8.55),
#2 measured (R2: real count, not a misplay; KNOWN NON-BUG added), 2 refuted, 1 design. Round 4 (v8.55, PRO): ask the user to paste it.
**GEMINI r4/r5 (archived word for word in handoff 145, QUEUE-ARCHIVE.md):** (1) dead-but-running FIXED v8.58; (2) wasted defense reactions vs Dawnblade (Arakni Den of the Spider / Frailty Trap, Briar Sigil of Suffering: wallNow's family) and (3) the T1 over-blocks vs Dawnblade, both OPEN for R7; (4) Bravo's turn-1 armour = KNOWN NON-BUG; (5) the zero-blocks = the pump family (R7). r5's starved turns (Kayo/Azalea vs Iyslander) = PILOT-7's verdict (deck price).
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
**STANDING CADENCE:** one look-back after every 3 engine threads. Count since R0: R1, R2, R3 (3 of 3) → S2 ✅ → R4 ✅ (v8.57) → count reset; DBR ✅ (v8.58) = engine thread 1 of 3, R5 ✅ (v8.59) = 2 of 3; S3 and R6 (UI) do not count; R7 = 3 of 3, then R8 the look-back.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (cut, nothing pushed) → R0 P19e ✅ (v8.53) → S1 ✅ (e3429e3) → Gemini shield ✅ (v8.54) → R1 PILOT-5 ✅ (v8.55, wallNow; Bravo left) → R2 PILOT-6 ✅ (no release; gear counter) → R3 PILOT-7 ✅ (no release) → S2 cache ✅ (v8.56) → R4 P19f ✅ (v8.57) → DBR ✅ (v8.58) → R5 PILOT-8 ✅ half (v8.59, on-hit) → S3 ✅ (v8.60) → R6 ✅ (v8.61) → **R7 PILOT-9** → R8 P19g (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: the title and menus laid out for a wide window (R6 left them the phone's) · the Gemini lens as a scheduled nightly once its hit rate holds.
· **LAYOUT (user, 2026-12-19, iPhone screenshot at v8.55):** the announcer banner and the Coach's call stack over the top of the foe's board (the foe's rail and the chain are hidden while you decide). Idea: fold both into two icon buttons with an unread dot; a tap opens a large popup. The Coach's popup could show the longer reasoning (the `CALL_WHY` key plus the lines it weighed); the announcer's could carry card images. Probe first: how much of the foe's board each covers at 393x852 (`tools/ui-drive.js`, element boxes); keep the Coach one tap away at the decision (it is the lesson). Fits R4's critic look-back or R6; unscheduled.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 148: J66-J69 marked seen). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.61** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.61. USER RULINGS: `docs/ALPHA.md` §1.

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
