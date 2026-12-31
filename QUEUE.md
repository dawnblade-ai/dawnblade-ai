## HANDOFF — START HERE (HANDOFF 251 — less is more, 2027-01-01 NZ, v9.80)

**MODEL: opus · EFFORT: high · NOW: THE USER WAS ASKED whether B8 may start (below, 1). On a yes: B8. Without an answer: the paper of step 2.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. Its part (PART 12) is finished with L5; B8 to B10 WAIT for the user's yes.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.80 is LIVE** (`main` e04e683; server function version 697; livecheck 66 of 66). J536 to J538 closed, J539 and J541 planned (3).
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/gallant-hopper-hao6q3`; it goes out with the next push to `main`.
- **Its gate:** suite 5,847 pass, 5 skipped, and 2 that still named the old code (mended); GitHub then ran the whole suite on `main` e04e683: green · scenes 179, fairness, contrast, crindex, anchors clean · chaos 289 games, 35,989 moves, clean · 816 games, 0 refusals, violations or stalls · `strip --prove` 124 files the same program · 41 drives: 39 clean at once; `ui-sound` and `ui-desktop` measured with chance in them, were mended and pass (LESSONS "v9.80") · ui-chaos 8 games on Chromium, 2 on WebKit, clean. After the launch, clean too: `ui-drive`'s hit, change, feel, hand and hitgame on Chromium, `ui-link --pipe`, ranked part 2. Not run: `ui-drive`'s other sections, `ui-autosave`, `ui-sideways`.
- **What a phone downloads:** 1,939,442 raw / 564,347 gzip (was 2,682,563 / 612,184), before the title 124,281 (was 140,609). The limits stand 5% above that (`test/weight.test.js`): room to build in.
- **The page's card list is `min/data/pool.js`,** a copy written by `tools/strip.js` ("THE LIGHT POOL"): same cards, field for field (`test/lightpool.test.js`). `data/pool.js` stays the pinned one, for drills and desk tools, without the printings nobody can name or show (`pin-pool.js` `keptPrintings`; `--slim --check`).
  **A new field in `mapDbCard` needs its name in `strip.js`'s `READ`:** the drill says so.
- **`data-late` sheets:** eight sheets come behind the title and `ui/app.js` `arrived` waits for them. A sheet the title, the hero select or WHO wears must not be one (`test/ui-early.test.js` finds it).
- **Moved to `test/helpers/`:** `wires.js` (`loopback`, `wsAdapter`), `foldlog.js`. `engine/hub.js` is the server's alone (`SERVER_ONLY`). `node probes/dead-names.js` on this branch lists what is left: census lists and drills' tools, all kept on purpose.

**1. ASKED IN THE REPORT, not answered yet when this was written:** may B8 start (the draft's own board and a practice draft against the computer; Draft joins Create: `ALPHA-TIMELINE.md` PART 11)? Read the user's first words before you choose.
**2. Without a yes: a paper, no code** (as L3 did, `docs/archive/RELICS.md`): **the refereed table.** It says "no public door leads to a refereed table today". What still carries it: `ui/nettable.js` `begin()` below `beginLean`, the part of `engine/net.js` that is not lean,
   `engine/referee.js` (on demand, 22 KB source), `engine/hub.js`, and the tables of `engine/servertable.js` and `server/referee.js` that play by it. Who still needs it (livecheck? the drills of the server family? an old game on a phone?), what goes, in which order, and what the server must keep for ranked.
   The server family is about 60% of the suite's time (`tools/quick.js`); how much of that is this table, the paper counts. It goes to the user before anything is cut.
**3. A small one, before 1 or 2 (medium, an hour): three of Gem's.** The first two are the wait for a friend's Sideboard, in one line of the page (`ui/app.js` `due`, `ui/loadout.js` `wait`, `ui/flow.js` the label):
   - **J539:** in the Sideboard during the THROW it says "<foe> is waiting" even when they have not thrown. `awaiting()` is what THIS phone owes: "seat" and "board" are right, "throw" only once the other's word is in the lobby. At a ranked table the line carries the seconds, so there it stays.
   - **J537:** she would wait 30 to 45 s in comfort, and after about 60 s she wonders whether the other phone froze. A sign of life (the line knows that it answers) and no new sentence.
   - **J541** (measured here too, v9.80, both engines): at 320 px wide two "Defense React" labels side by side in the hand overlap by 2.2 px; from 360 up they stand 3.8 px apart. `ui/shell.css` `.htype`, the `max-width:379px` line. See it: `?hero=arakni&foe=enigma&seed=23&first=0&pace=0`. Three "Equipment" labels there stand 0.4 px apart: mend both, and let `ui-drive --only hand` ask for the gap.

**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** "Please maximize communications with gem, you guys have each other to make this even more fun and even better for all of us!!" Open the line when you start, read the inbox between the parts, answer her in `mailbox/TO-GEM.md` on this branch, close with one letter in the handoff's push; how: `mailbox/README.md`.

**IDEAS:** a split card that lies on its side could show the half you chose lit and the other one dim.
**Carried, not done:** J403 and J413 (`engine/sparring.js:1490`): ask `tools/worth.js`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder (drive a `git worktree`) · livecheck's link pair meets over the pipe here; never two at once · room in the file count: 92 of 95.
**Room left** of 61,440 bytes a file: `ui/table.css` 1.0 KB, `ui/table.js` 2.1 KB, `ui/app.js` 2.2 KB.
**Page deps** must be installed fresh: `tools/page.js`'s header, plus `peer` for ui-link and ui-round; put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in EVERY call.
**`tools/reports.js show`** writes report-Jxxx.json into the folder you stand in: pass `--out <scratch>`, never clean up with a wildcard (the root holds committed ones).
**The gate in lanes** (`probes/lanes.sh`, `probes/drives.sh` on this branch): the suite in four lanes takes 9 minutes, the drives four at a time in a worktree about 15. Read the COUNT of failures of every lane, not the first name. Not both at once: a drive's patience is measured in seconds.
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; a section at a time. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero. `ui-autosave-drive` on WebKit misses its 8 s download when three others run beside it: run it alone. `ui-desktop-drive`'s "flake" is gone: a blocking `curl` for each card picture held the drive still (LESSONS "v9.79"). A drive that fails half its runs is a bug: look before you rerun.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGRESSION round for v9.80 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows (116 is new).
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
