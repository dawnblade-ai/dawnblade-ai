## HANDOFF — START HERE (HANDOFF 234 — less is more, 2026-12-29 NZ, v9.64)

**MODEL: opus · EFFORT: medium · NOW: R4a of `docs/RELICS.md`, sort the drills that lean on the classic board (brief 2). No release unless brief 3 is done.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**1. R3: v9.64 is LIVE** (main 212debb, server function deployed and stamped, livecheck all pass, 65 checks).
- `data/site.js` is the one copy of `APP_VER`, `DATA_VER`, the switches, `HEROES`, `DECKS`. `index.html` loads it as it is, `play.html` loads `min/data/site.js`. `ui/data.js` and `tools/ui-data.js` are gone; **`node tools/strip.js` writes `min/` and stamps `sw.js`.** Drills read the lists by `loadData()` or `siteJs()` (`test/helpers/extract.js`).
- `playtest.yml` fires on `data/site.js`; `ci.yml` now asks the live site for every file `play.html` names, too.
- "Shuffle up" waits for the deal (`ui/flow.js` `seatingNet`), with a drill.
- **Found on the way:** since v9.60 the opening played on top of "Back to your table" for whoever came by a friend's link and reopened the page. `ui/story.js` `due` now waits while a table or a saved game does. `ui-link-drive` was red on `main` (v9.63) for it, and no handoff said so. **Run the two-phone drives (link, round, draft, ends, pub, ranked) at every release that touches the title or a sheet over it.**
- J416 (the title's sword ran off narrow phones) and J418 (a number alone on a line in Look back) are fixed.
- **Gate:** 6128 tests, 6123 pass, 0 fail, 5 skipped · scenes 179 · fairness exit 0. Drives, Chromium: early, front, flow (first5, journey, server modes), link at four sizes, round, draft, pub, ranked part 1, look; trainchaos clean. WebKit was not run.
- CI on 212debb: `drills` and `playtest` both green (J419). The two commits after it are the deploy stamp and one line of `docs/PLAYTEST.md`: read their `drills` first.

**2. THEN, R4a (this is the NOW step).**
- Re-measure row (f) first, in a scratch worktree: cut every `<script type="text/babel">...</script>` out of `index.html`, `npm test`, list the failing files (it was 255 tests in 116 files at v9.62; R3 may have moved it).
- Sort each file: (1) guards only the classic board: delete it, with the reason; (2) guards a rule read through classic source: leave it for R4b; (3) a census that also scans `index.html`: drop that file from its list. **A table of all of them goes into `docs/RELICS.md`.** Do the (1) and (3) rows. Deleting a drill needs its reason in the table: which rule it guarded, and which drill guards it now.
- `tools/failstates.js` `sourceText` and `tools/crindex.js:122` scan `index.html` as well: they are (3) rows.
- `tools/supabase-bundle.js` `pageScripts` still reads the engine list from `index.html`; `test/helpers/isolate.js` borrows it. That moves at R5.

**3. IF THERE IS ROOM, J417 (a real one, for a player):** at 375x548 the hand row runs past the right edge and nothing says so (the weapon and the hero power are out there). `ui/table.css:173` `.handrow`. A fade at the edge that has more behind it, no words. `ui/table.css` has 0.1 KB left: the rule goes in another sheet (`ui/feel.css`) or something goes out first. It must not lie on a card that can be tapped, and must vanish when the row is at its end.

**Carried, not done:** J398 (`ui/draft.js` `tell`: one sentence for every refusal) · J399 (`engine/wire.js` `decode` throws a TypeError on a broken payload) · J400 (`ui/backup.js` `sound`: a saved game reading `true` blocks a restore) · J401 (`engine/pub.js` `spent` grows without a cap) · J403 and J413 (Sharp and Steady spend gear for nothing; J413 is Fai's Pouncing Paws and Tearing Shuko at no action points, `engine/sparring.js:1490`; the AI is closed). J398 to J401 are a polish batch for a thread that may touch `engine/`.
**Decide before R5:** `play.html` has no recovery sheet (a player there cannot get or type a recovery code); the classic page has one.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · in this container livecheck's link pair always meets over the pipe (`unpkg.com` is refused); never run two livechecks at once.
**Known flakes:** `test/leanline.test.js:143` "the slot stands until the SERVER has settled" (failed again here once in five full suites). The cause is likely the drill, not the game: it waits for "over on both" by polling and then closes the winner's page; on a stalled machine the server settles in that gap and the slot is already gone. Closing the page from inside `subscribe` would shut the gap · `ui-ends-drive --vp 393x852` "`.cols` over `.sum`" on the friend's result, also on v9.63: the paper is tilted, so its boxes measure taller than they are; the screenshot is clean (its default size, 390x664, is the one it was written for) · `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (LESSONS "v9.60") · `ui-learn-drive` at 320x568 "the arsenal tip came twice" · **four cores: a full suite took about 9 minutes here, so run it in the background and wait with one loop.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.1 KB, `ui/table.js` 1.9 KB; `ui/flow.css` is 67 KB already. `CLAUDE.md` is 19 KB, over its own 16 KB: R5 rewrites it.
**INBOX:** open `seen`: J417 J413 J385 J289 J290 J342 (Sharp) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGULAR round on v9.64 went with this handoff (the CRITIC round on v9.63 came back as J416 to J418).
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
