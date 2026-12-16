# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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
**W1 bar still NOT MET:** CR ch. 8 ✅ (v8.48) · 23 PILOT verdicts (Lyath's 5 answered, v8.49; `grep "— PILOT" MATCHUPS.md`) · the user's iPhone lines
(`docs/TESTER-JOB-AID.md` on main; the T12 pick is decided). CEO default (user may overrule): W1 slips into W2's first days
as polish; multiplayer (D1) waits for the bar or the user's word.

**Leftovers (small scenes, any thread):** P12 witness: tap the attack-reaction pump (effects.js ~:6450 `attackRx`, `rx.pump`; one `if(tap) tap(card.name, ["self", rx.pump], "pre", n)` line, engine-side so opus; check `tools/oracle.js` reads a "self" op without a false contradiction) and the arsenal face-up riders (`_arsGA`). P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → P19c ✅ (v8.47: REVIEW-6; lone chain card centred) → P5g5 ✅ (v8.48: CR ch. 8 closed) → PILOT-1 ✅ (v8.49: Lyath's live wall) → **P18 chain A+B** → P19d → PILOT-2 Blaze …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 130: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (T12 decided A + B, CEO default; build = P18), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.49** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.49. USER RULINGS: `docs/ALPHA.md` §1.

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
