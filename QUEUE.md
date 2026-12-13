# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js` as a CI-free nightly: every hero × every knob, a table of movers · a per-hero knob table (each hero's best maxPitch/takeUpTo), the way round 2b found two.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 92: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.18** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.18. USER RULINGS: `docs/ALPHA.md` §1.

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
