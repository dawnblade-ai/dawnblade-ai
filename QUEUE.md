# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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

**P5g5 (opus · medium), after P19c:** CR 8.6.1–8.6.38 are the 38 token DEFINITIONS (`awk '/^\*\*GAP/,0' CR-COVERAGE.md | grep -E "^\| 8\.6"`).
All 38 names resolve in the cached card DB; first check which the pinned pool (`data/pool.js`) and the precons make. Pattern: one census drill
in a new `test/cr8g.test.js` that, for each token the table can make, asserts the database record's type, subtype and ability text agree with
the CR's definition (cite every 8.6.N in the test name), the quote at the token op (`effects.js:2498`, `k==="token"`), and one stated
record + probe for the tokens no precon can make (`tokens-the-pool-never-makes`). Then `node tools/crindex.js`, `node tools/cr-census.js`,
re-pin `test/crindex.test.js` (three counts at ~:222) and `test/approx.test.js` (record count ~:326, stated count ~:400). That closes ch. 8.
**THEN** P5g5 (8.6, 38 GAP, opus · medium); then the PILOT pass (opus high, an A/B per loser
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
RUN ORDER: … P13e ✅ (v8.32; P13 closed) → T4a ✅ (v8.33) → T4b ✅ (v8.34) → T5a ✅ (v8.35) → T5b ✅ (v8.36; T5 closed) → P15 ✅ (v8.37: the Tutorial leads) → P16a ✅ (v8.38: the table sweep, 5/5) → P16b ✅ (mock) → P17 ✅ (bar measured, not met) → P5g1 ✅ (v8.39: ch. 8.0–8.2 closed; DR vs ally fixed) → P5g2 ✅ (v8.40: ch. 8.3–8.4 closed; a swing at a missing target refused) → P5g3 ✅ (v8.41: 8.5.1–8.5.19 closed) → P19 ✅ (v8.42: the duel; REVIEW-5) → P19b ✅ (v8.43: one tap less) → P5g4 ✅ (v8.44: 8.5.20–31) → P5g4b ✅ (v8.45: 8.5.34–58; clash fix) → P5g4c ✅ (v8.46: 8.5.25–52; retrieve fix) → **P19c** (look-back) → P5g5 → PILOT …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two. · the Review's price as a coaching drill: replay the costliest choice and let the player try again.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 127: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43+J45 (mock ready: table-12-chain.html, awaiting the user's pick), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.46** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.46. USER RULINGS: `docs/ALPHA.md` §1.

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
