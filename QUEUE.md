## HANDOFF — START HERE (HANDOFF 230 — less is more, 2026-12-29 NZ, at v9.62)

**MODEL: opus · EFFORT: high · NOW: L3, THE RELICS, PAPER FIRST (brief 2). THEN L4, a stranger's first ten minutes (opus · medium), in its own thread.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **OPEN QUESTION to the user, no answer yet:** their message of 2026-12-27 ends in the middle, "Make sure the".
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**1. v9.62 (L2) — ✅ LIVE, server version 662, livecheck ALL PASS (every move by push this time).**
- **Words on screen, 25 screens at 393x852: 1948 → 1577 (19%). The plan asked a third; it was NOT reached.** What is left is mostly data (the Field's 1st/2nd boxes 135, the result's notepad 78, Look back's stats and highlights 157 each) and the legal notice in Settings. CEO default, user may overrule: L2 is closed; L4 looks again with a stranger's eyes.
- **Cut:** every Circuit header's second line and most sentences under cards; an unplayed hero is just the hero; today's challenge is three short lines; the two doors have no slogans; Look back's card rows open their sentence on a tap (new check in `ui-look-drive`, sabotaged and seen to fail).
- **The one mystery:** a tap on the bare table leaves a ring in your color (`ui/boot.js` foot, `.touchring` in `ui/feel.css`). Job aid 109, 110.
- **The Circuit's four doors were NOT merged** (C1 to C4 share tabs already); say so if L4 finds a stranger lost there.
- **Fixed:** J405 J407 J408 J409 J410 (narrow phones). J406 not reproduced; J411 wontfix (it asked for words back).
- **Gate:** 6127 tests, 6122 pass, 0 fail, 5 skipped; scenes and fairness clean; no engine or AI change, so no chaos or ladder. Drives green: look, circuit, flow, small, front, sums, shelf, pub, send, safe, draft, ends, mat, ui-drive t1/tune/play/states. The mockups moved with the words (circuit 1-8, flow 3, 4, 6).
- **`ui-desktop-drive` times out** at `tools/ui-desktop-drive.js:81` (waiting for the sit-down slab to stop), **on v9.61 too**, alone at load 1. Not new, not looked into. Ten minutes in L3 or L4.

**2. NOW, L3 (opus · high): THE RELICS. Paper first; nothing is deleted before it.** `index.html` is 794 KB, 163 files under `test/` and `tools/` name it, and it is no page a player opens. Say what still needs it, what moves where, what is lost, in which steps.
- **The data block:** `index.html:1621` (`APP_VER`), `:1641` (`DATA_VER`), `:1656` (`HEROES`), `:1681` (`DECKS`). `tools/ui-data.js:27` reads it into `ui/data.js`; `test/helpers/extract.js` loads it for the drills.
- **The classic board:** the babel blocks at `index.html:2451`, `:2954`, `:8629`, `:11726`; `TABLE_BUILD` at `:9603`. A drill that guards a RULE moves with the rule.
- **The docs:** `UI-GUIDE.md`, `GEMMY.md`, `STRATEGY.md`, `DESKTOP-TASKS.md`, old ROADMAPs; `CLAUDE.md` is 18.9 KB against its own 16.
- **Done when:** the paper is on main with numbered steps and each step's model, and the first step that deletes nothing anybody needs has shipped if the thread is still short.

**Carried, not done:** J398 (`ui/draft.js` `tell`: one sentence for every refusal) · J399 (`engine/wire.js` `decode` throws a TypeError on a broken payload) · J400 (`ui/backup.js` `sound`: a saved game reading `true` blocks a restore) · J401 (`engine/pub.js` `spent` grows without a cap) · J403 (Sharp spends gear early; the AI is closed). J398 to J401 are a polish batch for a thread that may touch `engine/`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder.
**Known flakes:** `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (an init script that writes localStorage, LESSONS "v9.60") · `ui-learn-drive` at 320x568 "the arsenal tip came twice" (not told apart yet) · **four cores: one test suite and one lane of drives.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.1 KB, `ui/table.js` 1.9 KB; `ui/flow.css` is 67 KB already.
**INBOX:** open `seen`: J385 J289 J290 J342 (Sharp) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. The NEWBIE round on v9.60/v9.61 filed J405 to J411: five of seven real. A round on v9.62 goes with this handoff.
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
