## HANDOFF — START HERE (HANDOFF 233 — less is more, 2026-12-29 NZ, v9.63)

**MODEL: opus · EFFORT: medium · NOW: R3 of `docs/RELICS.md`, the data script becomes `data/site.js` (brief 2). It is a release: v9.64.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**1. R2, livecheck on play.html: done, on `main`, no release (tools and docs only; live stays v9.63, server version 664).**
- `tools/livecheck.js` now walks two pairs of phones through the live `play.html`, side by side: a friend's link, and the page's finder (`?pub=0`) at a table the server referees. 64 checks, all pass, 50 to 60 s. With the sockets cut it fails in five places and exits 1.
- **In this container the link pair always meets over the pipe**: `unpkg.com` (PeerJS) is refused by the session's network. The direct line is NOT checked here; `ui-link-drive` checks it offline.
- **A cut-short run leaves its phone in the live friendly queue for a minute.** The check waits for an empty queue, and takes its own phones and its wait row back out. Never run two at once.
- The classic lobby walk moved to `tools/liveranked.js`, its only user. Its offline proof passes (18 checks, both sabotages seen).
- `play.html` has no recovery sheet: a player there cannot get or type a recovery code (the check asks the server through the page's own module). The classic page has one; decide before R5 deletes it.
- **Gate:** 6128 tests, 6123 pass, 0 fail, 5 skipped · scenes 179 · fairness exit 0.
- Read the `drills` run on the newest `main` commit first (`playtest` does not fire: `index.html` did not change).

**2. THEN, R3 (this is the NOW step).**
- **First, one line of the page** (a real fault, found at R2): `ui/flow.js:168` `seatingNet`, `ready: s.phase && s.phase() === "playing"` must also ask `s.state && s.state()`. At a refereed table "Shuffle up" lights a moment before the deal lands; a tap in between opened the table on no game ("reading 'sides'"). The two-second hold hides it and no public door leads there. Give it a drill that fails without it.
- **Then the file:** `data/site.js` holds what `index.html`'s data `<script>` declares (from `window.CDN` to its `</script>`); both pages load it. Who slices it today: `tools/ui-data.js:27`, `tools/supabase-bundle.js:56-60`, `test/helpers/extract.js:29` `loadData`, `test/helpers/isolate.js:41`, `.github/workflows/ci.yml:69,99-125`, `.github/workflows/playtest.yml:22` (`paths:`) and `:86`, `tools/livecheck.js` `pageAndScripts` (it falls back to `ui/data.js`). `ui/data.js` and its generator go; the `sw.js` stamp stays.
- `CLAUDE.md` says `grep APP_VER index.html`, and so do its release lines: move them with it. It stays under 16 KB.

**Carried, not done:** J398 (`ui/draft.js` `tell`: one sentence for every refusal) · J399 (`engine/wire.js` `decode` throws a TypeError on a broken payload) · J400 (`ui/backup.js` `sound`: a saved game reading `true` blocks a restore) · J401 (`engine/pub.js` `spent` grows without a cap) · J403 and J413 (Sharp and Steady spend gear for nothing; J413 is Fai's Pouncing Paws and Tearing Shuko at no action points, `engine/sparring.js:1490`; the AI is closed). J398 to J401 are a polish batch for a thread that may touch `engine/`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder.
**Known flakes:** `test/leanline.test.js:143` "the slot stands until the SERVER has settled" (failed once in a full suite, passed 5 times alone and in the next full run) · `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (LESSONS "v9.60") · `ui-learn-drive` at 320x568 "the arsenal tip came twice" · **four cores: one test suite and one lane of drives.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.1 KB, `ui/table.js` 1.9 KB; `ui/flow.css` is 67 KB already.
**INBOX:** open `seen`: J413 J385 J289 J290 J342 (Sharp) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. The NEWBIE round on v9.63 stands (it went with HANDOFF 232); the next one goes with v9.64.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:index.html | grep -m1 'APP_VER ='`. Server: `DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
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
