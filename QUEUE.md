## HANDOFF — START HERE (HANDOFF 246 — less is more, 2026-12-31 NZ, v9.75)

**MODEL: sonnet · EFFORT: medium · NOW: the desktop challenge faces, pink and lavender, one label (brief 1).**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.75 is LIVE** (`main` 01009a0; server function version 688; livecheck all pass; playtest 8/8, J520; J484 to J489, J492, J507, J511, J512 fixed; J510 wontfix).
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json` alone, on `claude/sharp-archimedes-g25n65`). Start from that branch; it goes out with the next push to `main`.
- **Its gate:** suite 5,873 pass, 0 fail, 5 skipped · scenes, fairness, contrast clean · ui-drive (states, targets, channel, mat, play, playrx), ui-desktop, ui-small, ui-learn pass · ui-chaos kayo games clean. No engine file changed.

**1. NOW (sonnet · medium), one release:**
- **J518 (bug, reopens J493):** on a computer the finished challenge hides its two portraits. Desktop sets `data-band="compact"`, so `ui/circuit.css:221` and `:229` (`.stack.two .faces{display:none}`, `.only-c`) beat `ui/wide.css:30-31`. Drive `?screen=c8` with today's result at 1024x768 and 1440x900.
- **J519 (a player's wish, iPhone):** "Can you add one or two more  feminine color schemes like pink and lavender". `ui/paint.js:15` (`you.ids`; theirs stays orchid, so lavender must still tell the seats apart; its words at the file's head), tokens in `ui/tokens.css`, `tools/contrast.js`.
- **J517:** the white Hold slider says "Play, block, answer" but the block buttons are purple: reword the label (`ui/tune.js`), or route the block hold.

**2. THEN J473 (opus · high):** Dash starts with the first item of her list; the card says "may" (`engine/build.js:1006`, `engine/judge.js` `newMatch`; CR 4.1 in `data/cr.js:491`). It moves the lobby's sealed step (`engine/lobby.js`): a design first. Then J513 J514 (opus · high, check before believing), a polish batch (J398 to J401) or ALPHA-TIMELINE PART 11 (B8 to B10).

**Carried, not done:** J398 (`ui/draft.js` `tell`) · J399 (`engine/wire.js` `decode`) · J400 (`ui/backup.js` `sound`) · J401 (`engine/pub.js` `spent`) · J403 and J413 (`engine/sparring.js:1490`).
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · livecheck's link pair meets over the pipe here; never two at once · the file-count budget is full.
**Room left** of 61,440 bytes a file: `ui/table.css` 0.17 KB, `ui/table.js` 2.1 KB.
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; run it a section at a time (whole, it outlasts the 30 min background limit). Give background commands `timeout: 7200000`. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** `ui-desktop-drive.js:81` (the slab's 8 s wait) fails about half the runs: rerun · Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGRESSION round for v9.75 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
