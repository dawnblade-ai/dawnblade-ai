## HANDOFF — START HERE (HANDOFF 252 — the draft chapter, 2027-01-01 NZ, v9.82)

**MODEL: opus · EFFORT: high · NOW: THE USER WAS ASKED whether B9 may start (below, 1). On a yes: B9. Without an answer: the paper of step 2.**
- **THE CHAPTER (user, 2026-12-31, in answer to "May the draft chapter start?"):** "Draft it up!! This should be the fun part :)". Less is more still stands: a screen explains nothing it can show.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.82 is LIVE** (`main` 25f6d5e; server function version 701; livecheck 65 of 65). v9.81 was the draft, v9.82 Gem's answer to it an hour later (J544). J537, J539 and J541 fixed; J542 to J545 read.
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/intelligent-fermat-hazfeb`; it goes out with the next push to `main`.
- **Its gate:** suite 5,857 pass, 0 fail, 5 skipped (v9.82, twice whole today; GitHub ran it green on v9.81) · on v9.81 (no engine or card file changed after it): scenes 179, fairness, contrast, crindex, anchors clean · 816 games, 0 refusals, violations or stalls · chaos clean · 58 drives: 53 clean at once, four red on an overloaded machine and clean alone, and `ui-pub` red by its own fault (it looked for "fish" in chance letters; mended, rerun at 393x852 only); ui-chaos 5 games on two engines, one finding under load that its own replay did not repeat (LESSONS "v9.81" says what was mended). Ten drives again for v9.82. Not run: `ui-autosave`, `ui-drive` hitgame, states2 to states4, the pipe roads but `ui-draft --pipe`
- **What it is:** `docs/MULTIPLAYER.md` 4.3 "B8 as built". One board for a friend, a ranked game and the computer (`ui/draft.js`); the computer's chair in `ui/solo.js`; `tasteOf` in `engine/draft.js`; what a taste costs: `node tools/drafts.js --taste`.
- **Two new drills:** `test/solo.test.js` and `tools/ui-practice-drive.js` (it exports the board's measure for `ui-draft-drive`). `ui-drive --only hand` runs at 320 px too.

**1. ASKED IN THE REPORT, not answered yet when this was written:** may B9 start (`docs/MULTIPLAYER.md` 4.4 and 6: seasons by the New Zealand quarter with a soft reset, a migration; Ranked becomes the draft, `?ranked=draft` turns into the one ranked table)? It changes the database, so it waits for the word. Ranked stays closed to the public after it, too.
**2. Without a yes: a paper, no code** (as L3 did, `docs/archive/RELICS.md`): **the refereed table.** It says "no public door leads to a refereed table today". What still carries it: `ui/nettable.js` `begin()` below `beginLean`, the part of `engine/net.js` that is not lean,
   `engine/referee.js` (on demand, 22 KB source), `engine/hub.js`, and the tables of `engine/servertable.js` and `server/referee.js` that play by it. Who still needs it (livecheck? the drills of the server family? an old game on a phone?), what goes, in which order, and what the server must keep for ranked.
   The server family is about 60% of the suite's time (`tools/quick.js`); how much of that is this table, the paper counts. It goes to the user before anything is cut.
**3. Small ones, with 1 or 2:**
   - **The table the computer drafts by is old:** `data/matchups.js` was made at v9.53. Rerun `tools/matchups.js` (its header says how long) and look at `node tools/drafts.js` before and after; the taste's cost is counted against it.
   - **J413 has numbers now** (Gemini, J543; the same here to the game): Fai uses Pouncing Paws and Tearing Shuko at the end of a turn with no action point left, and by keeping them wins 273 of 400 instead of 227 (Steady; Sharp 34 against 29 of 60, not settled). `node tools/worth.js fai iyslander 1 0 1 0 "skip:Pouncing Paws,Tearing Shuko" 400`.
     The place is the "spare action" fallback in `engine/sparring.js` ("A PIECE THAT PAYS WITH ITSELF IS NOT A SPARE ACTION"): ask first WHY the piece is spent there (what does it do with no attack left to help? `judge.landsNothing`, `idleOK`), then gate it per seat, A/B at 6 to 12 seeds, the ladder. One step of its own, opus · high.
   - **Gem was asked two things about the draft** (does a second a word hold over a whole draft, and can one still see what the computer looked at; do newcomers understand the flip's four answers). The answer decides `BREATH` in `ui/solo.js` and the words in `ui/draft.js` `ROWS`.

**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** "Please maximize communications with gem, you guys have each other to make this even more fun and even better for all of us!!" Open the line when you start, read the inbox between the parts, answer her in `mailbox/TO-GEM.md` on this branch, close with one letter in the handoff's push; how: `mailbox/README.md`.

**IDEAS:** a split card that lies on its side could show the half you chose lit and the other one dim.
**Carried, not done:** J413 (3, above) and J403 beside it (`engine/sparring.js`, the same fallback): ask `tools/worth.js`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder (drive a `git worktree`) · livecheck's link pair meets over the pipe here; never two at once · room in the file count: 92 of 95.
**Room left** of 61,440 bytes a file: `ui/table.css` 1.0 KB, `ui/table.js` 2.1 KB, `ui/app.js` 1.2 KB (write new things elsewhere: `ui/solo.js`, `ui/select.js`).
**Page deps** must be installed fresh: `tools/page.js`'s header, plus `peer` for ui-link and ui-round; put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in EVERY call.
**`tools/reports.js show`** writes report-Jxxx.json into the folder you stand in: pass `--out <scratch>`, never clean up with a wildcard (the root holds committed ones).
**The gate in lanes** (`probes/lanes.sh`, `probes/drives.sh` on this branch): the suite in four lanes takes 9 minutes, the drives four at a time in a worktree about 15. Read the COUNT of failures of every lane, not the first name. Not both at once, and nothing else beside three lanes of drives (v9.81: a fourth lane and a test run turned four of them red): a drive's patience is measured in seconds.
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; a section at a time. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero. `ui-autosave-drive` on WebKit misses its 8 s download when three others run beside it: run it alone. `ui-desktop-drive`'s "flake" is gone: a blocking `curl` for each card picture held the drive still (LESSONS "v9.79"). A drive that fails half its runs is a bug: look before you rerun.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A NEWBIE round on the draft (v9.82) went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows (116 and 117 are new).
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
