## HANDOFF — START HERE (HANDOFF 235 — less is more, 2026-12-29 NZ, v9.64)

**MODEL: opus · EFFORT: high · NOW: R4b of `docs/RELICS.md`, the 11 files marked R4b (brief 1). Then, only if there is room, brief 2.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. R4a is DONE** (main cb907b2: drills, docs and tools only, so no release: v9.64 is still live and the server still matches).
- The table of all 116 is in `docs/RELICS.md` ("The 116"). 7 drill files deleted, the trainer's halves cut out of the rest, four censuses off `index.html`. With the Babel blocks cut out, 35 tests in 15 files still fail (it was 255 in 116).
- The rule index lost no guarded rule: CR 4.3.1 is cited by `test/runechants.test.js` now. `test/phasebar.test.js` is a new drill on the live table (nothing in `ui/` reads the frozen `mode` or `bphase`), seen failing.
- **Gate:** 5937 tests, 5932 pass, 0 fail, 5 skipped · scenes and fairness exit 0. No ui drive: nothing a page loads was touched. CI on cb907b2: `drills` green, test and live check.

**1. NOW, R4b.** Each row marked **R4b** in the table names the live rule and where it lives now:
buildid (2), crkw, dichotomy (the place label), pipwords, poolreach (3), promptctl (the whole file), servertable (3: the key in a report, `setDb`, the poll's cost), sides (the whole file), split (2), stalemate (the draw's words), zonerule (why a payment is refused).
- For each: look first for a `ui-*` drill that holds it already (then delete, and say so in the table). If none does, point the drill at `ui/`, break the rule in `ui/` once and see it fail, then drop the classic half.
- **A rule `ui/` does NOT follow is a find, not a drill to delete:** fix it if it is small (that makes a release), else file it.
- The servertable key block is a safety rule (a game's signing key never leaves in a report). It must not be weaker afterwards.
- Done when cutting the Babel blocks fails only approx, effects, efxsurface, html-balance, shadow and sync (R5's). Measure as in RELICS (f).

**2. IF THERE IS ROOM, or the thread after: small phones, v9.65 (sonnet · medium would do).** Gemini's CRITIC round on v9.64, not checked yet, and J417:
- J417: at 375x548 the hand row runs past the right edge and nothing says so. `ui/table.css:173` `.handrow`. A fade at the edge with more behind it, no words, in `ui/feel.css` (`ui/table.css` has 0.1 KB left). Never over a card that can be tapped, gone at the row's end.
- J420, J421 (320x568): "VISERAI Between Worlds" takes three lines, in the list of heroes not allowed and on the hero card. J422: a hero's name touches its portrait ring at 320. J423: one word alone on a line, in the concede sheet at 1280 and in "Your Record" at 320 (`text-wrap: pretty`).

**3. A QUESTION, own thread, opus · high: J424 to J426, Gemini PRO.** Sharp is said to pass while a block or a 0-cost defense reaction still saves it, and to pass a reaction that wins now. Seeds are in each report. The AI is closed unless a player reports, so FIRST only replay the three smallest (J426, and both of J425) and say if they are true. A certain win or a certain save passed up is a fault any player sees; if true, a fix is right under the ruling's spirit, but measured by the usual ladder. If the search meant it (dead next turn anyway), it is a known non-bug: write that in `docs/PLAYTEST.md`.

**Carried, not done:** J398 (`ui/draft.js` `tell`: one sentence for every refusal) · J399 (`engine/wire.js` `decode` throws a TypeError on a broken payload) · J400 (`ui/backup.js` `sound`: a saved game reading `true` blocks a restore) · J401 (`engine/pub.js` `spent` grows without a cap) · J403 and J413 (Sharp and Steady spend gear for nothing; J413 is Fai's Pouncing Paws and Tearing Shuko at no action points, `engine/sparring.js:1490`; the AI is closed). J398 to J401 are a polish batch for a thread that may touch `engine/`.
**Decide before R5:** `play.html` has no recovery sheet (a player there cannot get or type a recovery code); the classic page has one.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · in this container livecheck's link pair always meets over the pipe (`unpkg.com` is refused); never run two livechecks at once.
**Known flakes:** `test/leanline.test.js:143` "the slot stands until the SERVER has settled" (failed again here once in five full suites). The cause is likely the drill, not the game: it waits for "over on both" by polling and then closes the winner's page; on a stalled machine the server settles in that gap and the slot is already gone. Closing the page from inside `subscribe` would shut the gap · `ui-ends-drive --vp 393x852` "`.cols` over `.sum`" on the friend's result, also on v9.63: the paper is tilted, so its boxes measure taller than they are; the screenshot is clean (its default size, 390x664, is the one it was written for) · `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (LESSONS "v9.60") · `ui-learn-drive` at 320x568 "the arsenal tip came twice" · **four cores: a full suite took about 9 minutes here, so run it in the background and wait with one loop.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.1 KB, `ui/table.js` 1.9 KB; `ui/flow.css` is 67 KB already. `CLAUDE.md` is 19 KB, over its own 16 KB: R5 rewrites it.
**INBOX:** open `seen`: J417 J420 J421 J422 J423 J424 J425 J426 J413 J385 J289 J290 J342 (Sharp) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. CRITIC and PRO rounds on v9.64 came back as J420 to J426, not scored yet. A REGRESSION round on v9.64 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** (`data/site.js`): `node tools/strip.js`, then `--check`. A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1 @fontsource-variable/noto-serif peer@1.0.2` (`peer` is ui-link-drive's), then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
**WebKit in a fresh container:** `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh` (+ `apt-get install -y libevent-2.1-7t64`).
**Gate traps:** read the `drills` workflow too, 8 to 11 minutes after the push: a slow runner finds timing faults this machine does not (a drill that COUNTS or says "at once" needs clocks a stall cannot reach) · WIRE_V is pinned twice (`test/wire.test.js`, `test/dichotomy.test.js`); sabotage drills anchor on exact source text (grep the anchor before repeating a line); `test/serverranked.test.js` forbids any op
named `record`/`result`/`settle`/`rate`, and the digits 1200, in referee.js; a UI class name can collide with another file's rule (J48 `.life`),
so grep the CSS first; to refresh a gate worktree, run `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply`;
a LOBBY_V bump moves `test/helpers/v628scenario.js`'s byte pin and needs nothing more. A one-off Node fetch to api.supabase.com needs
`NODE_USE_ENV_PROXY=1`. **Replaying a report INTO THE PAGE:** `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions with `.submit(a)`; headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. **SPX A/B:** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h` from a
worktree snapshot, `xargs -P4`; boards: `tools/board-ab.js`.
