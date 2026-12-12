# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (VICTORY DAY TRACK, HANDOFF 65 — CEO session_013xG9xAWCEGmxS8C6LvXu5c, 2026-12-11, at v7.94)

**EFFORT: medium · NOW: V1 · READ ONLY: this section and `ALPHA-TIMELINE.md` PART 4. Grep everything else.**

**DONE (handoff 65, the CEO review, no release):** re-planned the chapter toward **VICTORY DAY, the public announcement**
(ALPHA-TIMELINE.md PART 4). **Found: M14 is mostly BUILT.** The pre-Alpha server (S4–S5, live since v6.29) already has anonymous sign-in
plus a recovery code (`002`–`004`), Elo 1200/K32 (`006_ratings.sql`), the ladder (`008`), rating-window pairing (`010`) and the Circuit's
ladder screens. Lean ranked settles through `deps.record`, which updates Elo. What M14 still lacks is the NAME RULE (V2). The gate re-run on v7.94 in a clean worktree on 2026-12-12: npm test 5054 tests · fail 0 · skipped 5; scenes 107/0; fairness clean.

**THE TRACK (one thread each; the reasons are in PART 4):**
**V1 — Close M13 (NOW, v7.95).** (a) A WebKit run of the lean drives (`node tools/ui-flow-drive.js --only modes --mode "server lean"`;
WebKit libs: TOOLBOX); never run before. (b) Bind the heroes at commit. Today a lean record's or half's heroes are its own word
(`server/referee.js` ~l.1157, the OPEN note). Bind them where the deck commitment is made, and have the settle check them. Needs a drill with a
sabotage, plus WIRE_V/LOBBY_V if a shape moves. (c) Measure A5 offline: count the server calls in one lean game (seek → join → commit/reveal →
claim) from the fake-referee drive, and write the count into SERVER-LEAN.md "What to measure". **PARKED, CEO default (user may overrule):**
per-move signatures. The honor-system identity ruling covers this case: a mid-game split stays DISPUTED and nobody wins it. A seat that never
commits forfeits nothing.
**V2 — M14 is the name rule (v7.96).** One name everywhere: up to 24 characters, any text (control and invisible characters stripped by the
server), NOT unique. This is ALPHA §3 (user, 2026-12-03), which supersedes `003_names.sql`'s unique fold (2026-11-14). The work: a migration
`015_names_24.sql` that drops the unique index and widens the 3–16 CHECK to 1–24 (prove it on PGlite with sabotages, as 011 was; then run
it on live); `referee.js`'s name check; the ranked name sheet prefills the WHO name and stops saying "3 to 16" (`ui/menu.js` ~l.146).
Check `004_recovery.sql` and the ladder for anything that assumes a unique name. **CEO default:** KEEP the anonymous sign-in and recovery
code as the ranked identity (live, and it works). Put the recovery code inside the WHO backup file rather than building a new
secret-id hash scheme.
**V3 — Two real phones (THE USER).** One default lean ranked game on two iPhones, played to the end; the checklist is in PART 4. A cloud
container cannot do it: 0.peerjs.com answers the proxy with a 403, and WebRTC needs UDP. Whatever the user reports becomes the next step.
**V4 — The first five minutes (1–2 threads).** Drive a FRESH visit at 393x852 (Chromium + WebKit): title → WHO → Single player → select →
first game vs the AI → result → JUDGE!!. Count the taps and seconds to the first card played, and fix the worst three frictions. Candidates
(carried): F2 lists The Circuit as a "way"; the hero band and SINGLE PLAYER both open the select; F3's deck peek is reachable only through
Multiplayer; the select's "Field 0 / 578" is jargon; Gravy's allies overlap the "Action phase" pill at 375x548; the iOS keyboard fix (`--vt`).
**V5 — The launch kit (RC).** Refresh `docs/ALPHA-ANNOUNCE.md` (every number from its command; add ranked and the ladder). Add a play.html
livecheck (carried) and a one-screen "how to report" on the first JUDGE!!. Check the fan-made notice is on every screen that needs it. Last,
the full gate including the WebKit drives and `npm run play '' '' 3`. **Then ★ VICTORY DAY: the user posts.**
**AFTER V-DAY (the user orders it; CEO recommendation):** S1 position links → S2 Daily Lethal → M15 ranked draft → S3 the Coach's Review →
M16/M17 → the Outbreak heroes (Feb 2027). See PART 4.

**IDEAS (one line each; never built unscheduled):** Arena Hours (announced ranked windows, so a small crowd meets) · a Daily leaderboard
(the same deal for everyone, ranked by turns and life) · a "Why?" tap on a feed line that shows the CR quote behind it (the judging-engine mission).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 65: fixed 35 · seen 6 · wontfix 7, none new). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it; mark it `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21. J8 and J33–J39
are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.94** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.94 (fn v336). USER RULINGS: `docs/ALPHA.md` §1.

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
