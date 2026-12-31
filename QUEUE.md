## HANDOFF — START HERE (HANDOFF 250 — less is more, 2026-12-31 NZ, v9.79)

**MODEL: opus · EFFORT: medium · NOW: L5, the last row of PART 12: the exports nobody reads, and a real margin under the weight limits.**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.79 is LIVE** (`main` bbf4707; server function version 695; livecheck all pass). J527 to J530 and J532 to J534 closed.
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/amazing-newton-ujygd2`; it goes out with the next push to `main`.
- **Its gate:** suite 5,849 pass, 0 fail, 5 skipped · scenes 179, fairness, contrast, chaos clean · 816 games, 0 refusals, violations or stalls · `strip --prove` 125 files the same program · drives: split and look (both engines), link (Chromium at every size, the second pipe, WebKit), round, ranked part 3, draft, start, small, middle, lastact, again, hero, desktop, send, sums, ward, mat, flow (boxes and modes), circuit, result, learn, front, early, shelf, replay · 17 ui-chaos games on Chromium and 2 on WebKit, clean.
- **J527:** `hz` = lies on its side (`ui/shell.css` `.hz`, chosen in `ui/card.js` `lies`); `hzt` = a picture turned in place where every card is turned already (the mats, a notice's thumb). `tools/ui-split-drive.js` holds every place at five sizes. A held-up card is one shared reader now: `CardUp` (`ui/flow.js`), used by the hero grid and the Sideboard.
- **Found on the way:** the mats drew the OLDEST card of a graveyard on top. Every pile is filed newest first by the engine; only the pitch zone is not (LESSONS "v9.79").

**1. L5.** The first visit is 2,682,563 raw (limit 2,700,000) and 612,184 gzipped (limit 616,000); before the title 140,609 of 141,700. `node probes/dead-exports.js` on this branch (run it from the repo root) still lists 33 names. Read them in three heaps:
   - **Go:** `net.loopback` / `wsAdapter` (ten drills and two helpers use them as TOOLS: to `test/helpers/`), `parser` (`wardTotal`, `instantAbilityReady`, `rxAllowed`, `arsenalPutSource`), `priority.canAct`, `types` (`isEquipment`, `typeCostsAP`, `permanentKind`), `game.pipWords`, `clock.foldLog`, `draft.BANS`, `pipe.isKey`, `room.openJudge`, `effects` (`handAbilityOK`, `condOnHitKnown`).
     A name only a drill reads: a drill of a dead thing goes with it; a drill that uses it as a TOOL moves it to `test/helpers/`.
   - **Stay:** census lists (`*_CONDS`, `*_KINDS`, `KNOWN_MARKS`, `CR_ZONES`, `PROMPT_ZONES`, `KEYED_MAPS`, `NON_CARD_SIDE_FIELDS`, `GAME_KEYS`): a drill reads them on purpose.
   - **Before a test file is deleted, read every `test(` in it:** two live drills nearly went out with `callprice.test.js`, and rules 7.6.2 and 7.6.3 lost their only drill until `crindex` said so. Run `node tools/crindex.js --check` after a cut.
   - `node tools/strip.js --prove <folder with @babel/standalone>` proves the stripped page is the same program.
**2. THEN ask the user once,** in the report: may B8 (the draft's own board, `ALPHA-TIMELINE.md` PART 11) start? The "less is more" part is finished with L5.

**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** "Please maximize communications with gem, you guys have each other to make this even more fun and even better for all of us!!" Open the line when you start, read the inbox between the parts, answer her in `mailbox/TO-GEM.md` on this branch, close with one letter in the handoff's push; how: `mailbox/README.md`. Two letters came while v9.79 was built (J532, J533), and J534 was fixed within the hour.

**IDEAS:** a split card that lies on its side could show the half you chose lit and the other one dim.
**Carried, not done:** J403 and J413 (`engine/sparring.js:1490`): ask `tools/worth.js`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder (drive a `git worktree`) · livecheck's link pair meets over the pipe here; never two at once · the file-count budget is full too.
**Room left** of 61,440 bytes a file: `ui/table.css` 1.0 KB, `ui/table.js` 2.1 KB, `ui/app.js` 2.2 KB.
**Page deps** must be installed fresh: `tools/page.js`'s header, plus `peer` for ui-link and ui-round; put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in EVERY call.
**`tools/reports.js show`** writes report-Jxxx.json into the folder you stand in: pass `--out <scratch>`, never clean up with a wildcard (the root holds committed ones).
**The gate in lanes** (`probes/lanes.sh`, `probes/drives.sh` on this branch): the suite in four lanes takes 9 minutes, the drives four at a time in a worktree about 15. Read the COUNT of failures of every lane, not the first name. Not both at once: a drive's patience is measured in seconds.
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; a section at a time. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero. `ui-autosave-drive` on WebKit misses its 8 s download when three others run beside it: run it alone. `ui-desktop-drive`'s "flake" is gone: a blocking `curl` for each card picture held the drive still (LESSONS "v9.79"). A drive that fails half its runs is a bug: look before you rerun.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGRESSION round for v9.79 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows (114 and 115 are new).
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
