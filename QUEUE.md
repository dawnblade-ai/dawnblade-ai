# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P19d ✅ (v8.51) → PILOT-2 ✅ (v8.52) → PILOT-3 ✅ (no release) → PILOT-4 ✅ (no release; PILOT 22 -> 19) → W1's last sprint (cut, nothing pushed) → R0 P19e ✅ (v8.53) → S1 ✅ (e3429e3) → Gemini shield ✅ (v8.54) → **R1 PILOT-5** → R2 PILOT-6 → R3 PILOT-7 → S2 cache (service worker) → R4 P19f (critic) → R5 PILOT-8 → S3 load on demand → R6 P20 desktop → R7 PILOT-9 → R8 P19g (regular) → S4 pool diet → S5 database census + sweep → S6 hosting-ready → R9 scenes → R10 P17b → R11 tutorial gaps.
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.
· desktop: a hover zoom on hand cards and keyboard play (Gemini J59; R6) · the Gemini lens as a scheduled nightly once its hit rate holds.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 139: none new; J59 J60 `fixed` in v8.53). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (built v8.50, P18; mark `fixed` once the tester has seen job-aid line 7), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.54** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.54. USER RULINGS: `docs/ALPHA.md` §1.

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
