# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 72 — CEO session_013xG9xAtcbwc7HDBSTWna7b, 2026-12-12, at v8.00)

**MODEL: opus · EFFORT: medium · NOW: T3, the tutorial mode, built (`docs/TUTORIAL.md` §9, line 105; PART 5's T3 row, `ALPHA-TIMELINE.md:151`). Then J55.**

**DONE (handoff 72, v8.00 live):** **P3, the CR census.** `tools/pin-cr.js` → `data/cr.js`: all 9 chapters verbatim (1,203 rules,
96 headings; examples cut and flagged `x`, chapter-8 names as `n`; `--check` diffs the live site; no page loads it).
`tools/cr-census.js` → `CR-COVERAGE.md` (GENERATED): relevance from the rule text or the pinned pool (named reasons), one verdict per
relevant rule from `tools/crindex.js --json` (now writeSync: it truncated at 64 KB on a pipe) + `tools/approx.js`'s `cr` field.
Counts: `node tools/cr-census.js` (at v8.00: 1,101 relevant; GAP 912, most of them definitions; ch.4 GAP 40, ch.7 GAP 37 = P4's list).
**The TIPS rules are pinned** (CR-COVERAGE.md "The tutorial's rules"): pitch 1.14.3 · 1.13.3a · 4.4.3c; ap 4.3.2 · 1.13.2 · 1.13.2a;
equip 8.1.4 · 8.1.4b. Drill `test/cr-census.test.js` (sabotaged: relevance forced true fails it). The Sonnet trial did not run
(this thread ran on Opus); P3 shipped clean, so P17/B11 may still try Sonnet. Gate: 5082 pass · 0 fail · 5 skipped; scenes 107/0;
fairness clean; livecheck ALL PASS; server v8.00 (fn v348).

**NOW — T3 (opus · medium):** build `docs/TUTORIAL.md` §9 in its order. Doors that already exist: `ui/app.js:476` (title `onTrain` →
`sit({kind: "tutorial", hero = foe, ctx: null})`), `ui/app.js:373` (a tutorial pick keeps the mirror), `ui/app.js:392` (`onTutorial`),
`ui/flow.js:103,214` (the Tutorial row and title link); `ui/circuit-play.js:56` `gameOf` (must return null for a tutorial). The tips:
`ui/tips.js` as DATA (§3's table), each CR quote read from `data/cr.js` by number (add it as a `<script src>` to play.html only;
`test/ui-sync.test.js` guards the order) — never typed by hand. A tip whose quote is missing does not ship (§3 line 70).
Drive at 393x852, Chromium + WebKit (`tools/ui-flow-drive.js`).
**THEN — J55** (planned; `node tools/reports.js show J55`). **The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no
ranked or multiplayer launch yet; polish single player; the Dummy is gone from play.html; every hero gets a tutorial; the torch is
handed over for the week. RUN ORDER: P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → P3 ✅ → **T3** → J55 → S1 → P4 …

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do".

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 72: none new). Open `seen`: J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J55 (planned), J8 J11 J21.
J8, J33–J39, J53, J54 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.00** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.00 (fn v348). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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
