# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it). · `tools/s2probe.js`: the "does the mechanism move the feature" census, before any S2 A/B.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 89: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.16** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.16. USER RULINGS: `docs/ALPHA.md` §1.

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
