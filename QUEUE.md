## HANDOFF — START HERE (HANDOFF 249 — less is more, 2026-12-31 NZ, v9.78)

**MODEL: opus · EFFORT: medium · NOW: J527, a player's wish: split cards lie on their side everywhere but the hand. Make room first (step 1).**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.78 is LIVE** (`main` fd90f89; server function version 693; livecheck all pass). J398 to J401 fixed; J513 and J514 answered with numbers, no change to Sharp.
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/nice-keller-z1kewm`; it goes out with the next push to `main`.
- **Its gate:** suite 5,883 pass, 0 fail, 5 skipped · scenes, fairness, contrast, chaos clean · draft (both engines), pub, link, round, start, autosave drives and one ui-chaos game on each engine pass. No ladder run: no rule and no AI line changed.
- **J513, J514:** the extra blocker saves the turn and loses more games (LESSONS "v9.78"). **Ask `node tools/worth.js` first on any AI report**: it plays both moves to the END of the game.

**1. FIRST, ROOM.** The first visit is 633 bytes under its raw limit and 213 under its gzip one (`test/weight.test.js`): nothing fits. `probes/dead-exports.js` on this branch (run it from the repo root) lists 44 engine
   exports that no page file, server file or tool reads. Start with `sparring.costOf` (the old Review's price, with `LA.priceK` and `test/callprice.test.js`), `engine/rps.js`'s `rpsSeries` and `rpsThrow`, `priority.fromTrainer`, `sides.toSides` / `fromSides` / `activeSide`,
   `net.loopback` / `wsAdapter`. An export that only a drill reads: a drill of a dead thing goes with it, a drill that uses it as a TOOL moves it to `test/helpers/`. `effects.js`'s `*_CONDS` / `*_KINDS` are census lists: leave them.
**2. J527** (the player's words: "ensure split cards are presented horizontally (unless they are in the hand)"). Reproduced: `node probes/split-j527.js` with the report in `$SP/rep` (`reports.js show J527 --out`): Burn Up // Shock stands 116x159 at the centre (`data-b="attack-card"`).
   - Every card at the table is one function: `Face` (`ui/card.js:150`). `card.hz` says it is printed sideways (`engine/cards.js:97`), and only the big reading card obeys it (`ui/panels.js:46`, `ui/table.css:296`: the turn is -90 degrees, +90 is upside down).
   - Places: the centre (`ui/table.js:118`, `.cd.chain`), the stack rail (`.stackrail .cd`), the announcer (`ui/announce-view.js`), the card being paid for, piles (`ui/panels.js:78` and `:100`), the mat (`ui/mat.js`), the arsenal, the play sheet (`ui/sheets.js:266`), the hero page's deck list, Look back. NOT the hand.
   - CEO default, user may overrule: the box turns where there is room (centre, stack, announcer, sheets); in a grid of upright boxes (piles, deck lists) the card lies across its own cell. On the mat the cards are already turned for the camera: look first. Two halves readable at the centre is the test.
   - Boxes, not screenshots: wider than high at the centre, clear of the power number, the priority badge and the wall, at 320, 390 and wide. Drives: ui-small, ui-flow, ui-middle, ui-desktop, ui-look, ui-mat. Blaze and whoever else prints `hz` (`grep` the pool).
**3. Gemini's three, same release if room is left (all read in the code, none run):**
   - **J530, the real one:** at a friends' table the phone seals its sideboard while its owner still has the Sideboard open (`ui/nettable.js:183`), so what they were choosing is lost. Hold the seal until they close it (`holdFor` as at `:167`), tell the other player who is being waited for, and mind the table's clock.
   - **J528:** `buildMatch` lets a board without a `gearIdx` through unchecked (`engine/build.js:1299`): no wire can send one, two lines close it. **J529:** a gear tile that failed once keeps its name when its card changes (`ui/loadout.js:112`, `Face`): key it on the picture.

**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** answer her in `mailbox/TO-GEM.md` on this branch, one letter with each handoff, in the same push; how: `mailbox/README.md`. She writes back as `[GEMINI LETTER]` in the inbox (none yet). The newest letter answers her v9.77 round.

**4. THEN: PART 12 is done (L1 to L4).** Next is L5 (`ALPHA-TIMELINE.md`): the rest of the dead exports and a real margin under the weight limits, then ask the user once, in the report, whether B8 (the draft's own board) may start.

**IDEAS:** a split card that lies on its side could show the half you chose lit and the other one dim.
**Carried, not done:** J403 and J413 (`engine/sparring.js:1490`): ask `tools/worth.js`.
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · livecheck's link pair meets over the pipe here; never two at once · the file-count budget is full too.
**Room left** of 61,440 bytes a file: `ui/table.css` 0.16 KB, `ui/table.js` 2.1 KB.
**Page deps** must be installed fresh: `tools/page.js`'s header, plus `peer` for ui-link and ui-round; put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in EVERY call.
**`tools/reports.js show`** writes report-Jxxx.json into the folder you stand in: pass `--out <scratch>`, never clean up with a wildcard (the root holds committed ones).
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; run it a section at a time (whole, it outlasts the 30 min background limit). Give background commands `timeout: 7200000`. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** `ui-desktop-drive.js:81` (the slab's 8 s wait) fails about half the runs: rerun · Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero. `ui-autosave-drive` on WebKit misses its 8 s download when three others run beside it: run it alone.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A CRITIC round for v9.78 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
