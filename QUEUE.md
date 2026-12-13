# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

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
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 81: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J57, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.09** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.09 (fn v366). USER RULINGS: `docs/ALPHA.md` §1.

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
