## HANDOFF — START HERE (HANDOFF 237 — less is more, 2026-12-30 NZ, v9.66)

**MODEL: opus · EFFORT: medium · NOW: v9.67 = the tester's five small faults (brief 1), then R5b of `docs/RELICS.md`, the sweep (brief 2).**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff. We need to begin clean up the experience. Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus, hack and slash and make things simple - remove extra text and give the players the ability to discover things. I think it would also be cool if the player could make a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery". ALPHA-TIMELINE PART 12. B8 to B10 WAIT (QUEUE-ARCHIVE.md, HANDOFF 228).
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission". It covers a release that passed the full gate. RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. R5a is DONE and v9.66 is LIVE** (main e8ceebc; server deployed and stamped at d3ff64b; livecheck all pass, 65 checks; `playtest` 8 of 8, J452).
- `index.html` is 2 KB: it sends every visit to `play.html`, query and hash whole. `tools/ui-door-drive.js` opens the old links in Chromium and WebKit, and was seen failing with the hash dropped.
- The server bundle holds the same 27 engine files, now cut from `play.html`'s tags. `parley.js` must load after `court.js` there: `SERVER_ONLY` in `tools/supabase-bundle.js`, and a drill on the order.
- Seven approximation rows left with the trainer, one came: `cloaked-face-drawn` in `tools/approx.js` (Enigma's face-down Uphold Tradition is drawn to its owner with its face; the user ruled "SHOW CARD BACK ON THE PLAYERS BOARD", 2026-07-25). Small, visible, not done.
- J444 fixed with it (a number alone on a line in Look back). The leanline flake is fixed.
- **Gate:** 5879 tests, 5874 pass, 0 fail, 5 skipped · scenes and fairness exit 0 · ui drives: door, link (three ways), look (five sizes, and J444's own game), send, front, early, sw. CI: `drills` green on e8ceebc, d3ff64b, a54a557 and 96763c4. main is at 96763c4, tools and docs only since the release.

**1. FIRST, small, all true, all in `ui/`** (each report has its steps: `node tools/reports.js show <id> --out <scratch>`):
- **J448, the one a player feels:** with a table waiting, "Back to your table" must be the first, big button on the title. `ui/flow.js:264`: only `p.resume` takes that place now; `p.back` falls under Single Player.
- **J450:** the red reason takes three lines at 320x568 over the hand's names. `.reason`, `ui/shell.css:126`. Two lines at most (Kayo, Predatory Plating).
- **J451:** hero names touch the portrait's ring by half a pixel at 320x568 (J422, J439 again). `tools/ui-small-drive.js` should ask for it with the ring counted.
- **J445:** `aria-modal="true"` on `ui/pub.js:171` and `ui/takeback.js:88`. Read first if each really stops the page behind it; `test/ui-names.test.js` is the drill.
- **J449:** `ui/backup.js:111` takes a list for `circuit`; add the `Array.isArray` test. (J447 cannot happen on a phone: in KNOWN NON-BUGS.)

**2. THEN R5b, the sweep; the same release.** `docs/RELICS.md` "Found on the way" is the list. Check each for a live use before it goes (`git grep`), commit in steps.
- Tools of the classic board alone: `serverpage` `twophone` `trainchaos` `promptsweep` `tapsweep` `judge-drive` `liveranked` `talk` `perf-page` `perf-practice` `page-audit`, `contrast`'s page half, `phone/`, `page.js`'s smoke check and `open()`. KEEP `page.js`'s `makeAnswer`, `depsDir` and fonts: every ui drive uses them.
- `UI-GUIDE.md` and `docs/TABLE-TALK.md` to the archive · six switches in `data/site.js` (`THROW_MODE` `DUMMY_GEAR` `DUMMY_DECK` `DUMMY_INT` `JUDGE_QS` `TROPHIES`) · `DawnLocal.recordResult` / `recordPvp`, which have no caller left · stale `index.html` words in `ui/`, `tools/`, `ARCHITECTURE.md`.
- `CLAUDE.md` under 16 KB (`wc -c CLAUDE.md`, 18 KB now): rewrite, do not append; what leaves goes to `LESSONS.md`.
- **Done when:** the gate is green, no live use is left behind, v9.67 is out. If brief 1 and the tools fill the thread, ship those and leave `CLAUDE.md` to the next.

**3. THE THREAD AFTER, or instead if R5b is blocked: A QUESTION, own thread, opus · high: J424 to J426, Gemini PRO.** Sharp is said to pass while a block or a 0-cost defense reaction still saves it, and to pass a reaction that wins now. Seeds are in each report. The AI is closed unless a player reports, so FIRST only replay the three smallest (J426, and both of J425) and say if they are true. A certain win or a certain save passed up is a fault any player sees; if true, a fix is right under the ruling's spirit, but measured by the usual ladder. If the search meant it (dead next turn anyway), it is a known non-bug: write that in `docs/PLAYTEST.md`.

**Carried, not done:** J398 (`ui/draft.js` `tell`: one sentence for every refusal) · J399 (`engine/wire.js` `decode` throws a TypeError on a broken payload) · J400 (`ui/backup.js` `sound`: a saved game reading `true` blocks a restore) · J401 (`engine/pub.js` `spent` grows without a cap) · J403 and J413 (Sharp and Steady spend gear for nothing; J413 is Fai's Pouncing Paws and Tearing Shuko at no action points, `engine/sparring.js:1490`; the AI is closed). J398 to J401 are a polish batch for a thread that may touch `engine/`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · in this container livecheck's link pair always meets over the pipe (`unpkg.com` is refused); never run two livechecks at once.
**Known flakes:** `ui-ends-drive --vp 393x852` "`.cols` over `.sum`" on the friend's result, also on v9.63: the paper is tilted, so its boxes measure taller than they are; the screenshot is clean (its default size, 390x664, is the one it was written for) · `ui-middle-drive --engine webkit` "whose move it is touches the edge" · all of `ui-drive.js` takes over half an hour: split by `--only` · flow `rejoin` in Chromium (LESSONS "v9.60") · `ui-learn-drive` at 375x548 and 320x568, about 1 run in 6 on v9.64 and v9.65 alike (its deal has no seed): "the arsenal tip came twice", the tip gone before it is measured, a defend tip never reached · `ui-result-drive` in WebKit at 430x932 and 1024x768 when other drives share the machine (alone it passes) · **four cores: a full suite took about 9 minutes here, so run it in the background and wait with one loop.**
**Room left** of 61,440 bytes a file: `ui/table.css` 0.2 KB, `ui/table.js` 1.2 KB; `ui/flow.css` is 67 KB already.
**INBOX:** open `seen`: J445 J448 J449 J450 J451 (brief 1), J447 (no phone reaches it) · J424 J425 J426 J413 J385 J289 J290 J342 (Sharp) · J270 J271 J272 J275 J182 J106 J29 J17: see HANDOFF 228. `tools/reports.js show <id>` writes a file into the repo unless `--out <scratch>` is given.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. All rounds on v9.65 are scored (J444 to J451). A round on v9.66 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.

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
