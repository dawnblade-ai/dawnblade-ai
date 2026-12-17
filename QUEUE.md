# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 133 — CEO session_013xG9x9PT997tbkoMbjDbDZ, 2026-12-17, at v8.52)

**MODEL: opus · EFFORT: high · NOW: PILOT-3 — Viserai, Between Worlds' pilot (the lowest win rate, 28%; 3 PILOT verdicts: Briar, Dash, Arakni over it). One measured fix, her seat.**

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
