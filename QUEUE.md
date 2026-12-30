## HANDOFF — START HERE (HANDOFF 242 — less is more, 2026-12-30 NZ, v9.71)

**MODEL: opus · EFFORT: high · NOW: J490 (a Sharp game may hang), then Gemini's seven computer-player reports (J476 to J482): check, fix what is real, measured.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**Shipped by 241's thread:** v9.70 (J460 J467 J468 J469) and v9.71 (J461 to J463, desktop). Server matches. `tools/ui-desktop-drive.js` holds J461 to J463.

**1. NOW: the reports, none verified** (`tools/reports.js show <id> --out <scratch>` has the seeds; Gemini's claims have been wrong before).
- **J490 FIRST:** an optional `{r}` pay (Brothers in Arms) counts resources it cannot spend (the card itself, another defender), so Sharp loops `promptConfirm` -> `payCancel` to step 3000. Seeds `v970-arakni-lyath-1` first=0, `v970-lyath-prism-0` first=0. Steady finishes. If real it hangs a live Sharp game: the prompt's `avail` is the likely fix (`engine/prompts.js`, `engine/judge.js`), then WIRE_V per CLAUDE.md if the shape moves.
- **J479 · J480 · J481** say J424/J425 came back on Sharp: seeds `v969-b-041-blaze-dorinthea`, `v969-b-027-arakni-arakni`, `v969-b-031-arakni-gravy`. Check these first: a death with a save in hand is the loudest.
- **J482** reopens J424 (dash vs lyath, a Sharp survival audit).
- **J476:** `lastIron` spends all three Blade Beckoner pieces where one saves; `WALLLIVE_SEATS` is lyath alone (`engine/sparring.js:224`, `:573-588`, `:782`).
- **J477:** `lastIron` (`engine/sparring.js:647`) skips Washed Up Wave, whose +2 comes after an optional cost.
- **J478:** Steady passes a visible death holding an instant or an activation (Steady has no `laSave`; that may be the intended gap between the two levels: decide, "CEO default").
- A policy change ships only measured (CLAUDE.md "The AI"). Read LESSONS "v9.69" first. Fix the real ones, mark the rest with the reason.

**2. AFTER THAT, the screen batch (sonnet · medium), six from Gemini on v9.70, none checked:** J486 + J485 (power stamp on the "On hit" badge at 320x568: `ui/shell.css:83`, `ui/table.css:167`) · J484 (lone stack card under the priority pill, 320x568) · J489 + J487 (sideboard check over a two-line fallback name: `ui/loadout.css:19`) · J488 ("Now" badge clipped: `ui/mat.css:122-125`).

**3. THEN J473 (opus · high):** Dash starts with the first item of her list; the card says "may" (`engine/build.js:1006`, `engine/judge.js` `newMatch`; CR 4.1 in `data/cr.js:491`). It moves the lobby's sealed step (`engine/lobby.js`), so it is a design first. Then a polish batch (J398 to J401) or one of ALPHA-TIMELINE PART 11 (B8 to B10). The user's newest word wins: they have not said "less is more" is over.

**IDEAS (from Gemini, J475; not scheduled; CEO default, user may overrule):** a Fine-tune slider for how long a hold takes (`primary.hold`, `ui/model.js:376`; `DAWN_CHANNEL`, `ui/channel.js`).

**Carried, not done:** J398 (`ui/draft.js` `tell`) · J399 (`engine/wire.js` `decode` throws on a broken payload) · J400 (`ui/backup.js` `sound`) · J401 (`engine/pub.js` `spent` grows) · J403 and J413 (gear spent for nothing, `engine/sparring.js:1490`: they can go with NOW if the same code is open).
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · in this container livecheck's link pair always meets over the pipe (`unpkg.com` is refused); never run two livechecks at once.
**Known flakes:** `ui-link-drive` at 390x664 timed out once (a 30 s wait) while four other jobs ran, then passed 4 of 4 · `ui-ends-drive --vp 393x852` "`.cols` over `.sum`" on the friend's result, also on v9.63: the paper is tilted, so its boxes measure taller than they are; the screenshot is clean (its default size, 390x664, is the one it was written for) · `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (LESSONS "v9.60") · `ui-learn-drive` at 375x548 and 320x568, about 1 run in 6 on v9.64 and v9.65 alike (its deal has no seed): "the arsenal tip came twice", the tip gone before it is measured, a defend tip never reached · `ui-result-drive` in WebKit at 430x932 and 1024x768 when other drives share the machine (alone it passes) · `ui-small-drive` timed out once (8 s) beside a full suite, then passed alone · `ui-chaos.js` over all heroes takes up to 15 minutes: never under a short `timeout`, a killed run prints a FIND per hero ("browser has been closed"); one hero at a time with `--hero` · **four cores: a full suite took about 9 minutes here, so run it in the background and wait with one loop.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.2 KB, `ui/table.js` 1.2 KB; `ui/flow.css` is 67 KB already.
**INBOX:** open `seen`: J490 J476 to J482 (NOW) · J484 to J489 (brief 2) · J473 (brief 3) · J413 J385 J289 J290 J342 (Sharp) · J447 (no phone reaches it) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGRESSION round on v9.71 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** (`data/site.js`): `node tools/strip.js`, then `--check`. A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1 @fontsource-variable/noto-serif peer@1.0.2` (`peer` is ui-link-drive's), then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
**WebKit in a fresh container:** `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh` (+ `apt-get install -y libevent-2.1-7t64`).
**A/B of two engine copies in one process:** each copy needs its own card database (`require(<copy>+"/test/helpers/judged.js").db()`); run the same code in both seats first, it must fork in no game (LESSONS "v9.69"). **The suite in two lanes** (four cores): `node --test --test-concurrency=2` over `test/{server*,referee,wsreferee,hostref}.test.js` beside the same over the rest, in a clean worktree. Put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in every call: a shell variable does not live on. **Gate traps:** read the `drills` workflow too, 8 to 11 minutes after the push: a slow runner finds timing faults this machine does not (a drill that COUNTS or says "at once" needs clocks a stall cannot reach) · WIRE_V is pinned twice (`test/wire.test.js`, `test/dichotomy.test.js`); sabotage drills anchor on exact source text (grep the anchor before repeating a line); `test/serverranked.test.js` forbids any op
named `record`/`result`/`settle`/`rate`, and the digits 1200, in referee.js; a UI class name can collide with another file's rule (J48 `.life`),
so grep the CSS first; to refresh a gate worktree, run `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply`;
a LOBBY_V bump moves `test/helpers/v628scenario.js`'s byte pin and needs nothing more. A one-off Node fetch to api.supabase.com needs
`NODE_USE_ENV_PROXY=1`. **Replaying a report INTO THE PAGE:** `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions with `.submit(a)`; headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. **SPX A/B:** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h` from a
worktree snapshot, `xargs -P4`; boards: `tools/board-ab.js`.
