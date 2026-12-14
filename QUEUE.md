# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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
**Leftovers (small scenes, any thread):** P11: Prime the Crowd's +4 on the next attack and its cheer/boo; Sadistic Scowl's intimidate;
Booze!'s boo on leaving and its start-of-turn destroy; Stand Strong's Confidence token doing its job.
P10 judge: Bracers' and Death Dealer's refusals with a full arsenal, Death Dealer once per turn;
Drill Shot's -1{d} counter (lands as `curDef`, unasserted), Infecting Shot's pox and the Laces' tokens on hit, Bolt'n' Shot's reload on
hit, Drop the Anchor's tap, Release the Tension's no-arsenal-reactions, Widowmaker's no defense reactions, Re-Charge!'s steam and boost.
P9 judge: Mage Master Boots' go again on the NEXT non-attack action; Path of Same Ends' instant with the arcane soaked; Carrion Crown
refused with no ally in hand. P8 judge: Condemn to Slaughter's aura trade, Sigil of Silphidae, Malefic Incantation at 0 verse, Pick Up
the Point / Up Sticks and Run retrieving a dagger.
RUN ORDER: … P5c ✅ (v8.20) → P5d ✅ (v8.21) → P5d2 ✅ (v8.22) → P5d3 ✅ (v8.23; chapter 1 closed) → P5e ✅ (v8.24) → P5e2 ✅ (v8.25; chapter 2 closed) → P5f ✅ (v8.26; 3.0 closed) → P5f2 ✅ (v8.27; 3.2–3.9) → P5f3 ✅ (v8.28; chapter 3 closed) → **P12a** → P12b …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 104: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.28** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.28. USER RULINGS: `docs/ALPHA.md` §1.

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

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1: the AI never uses Cutty
Shark's ability (an SPX policy). B2: the classic board offers its attack only. C: the J52 tag on hand cards. D: J45's chain and priority
picture, with J43's arrow (mock first; the user's call). The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
