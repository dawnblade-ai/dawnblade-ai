## HANDOFF — START HERE (HANDOFF 247 — less is more, 2026-12-31 NZ, v9.76)

**MODEL: opus · EFFORT: high · NOW: J522 (a stuck tutorial, 0b below), then J473, a DESIGN first (Dash's starting item is a "may").**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.76 is LIVE** (`main` 274cd20; server function version 689; livecheck all pass; playtest 8/8, J525; J517, J518, J519 fixed).
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/wizardly-hamilton-57yc34`: it holds that stamp and the mailbox lines in `docs/PLAYTEST.md` and `CLAUDE.md`; both go out with the next push to `main`.
- **Its gate:** suite 5,873 pass, 0 fail, 5 skipped · scenes, fairness, contrast clean · ui-front, ui-circuit, ui-desktop, ui-small, ui-drive (targets, channel) pass. No engine file changed.
- **CEO default, user may overrule:** two colors each (pink, lavender; tables rose, iris); lavender puts jade on the other seat; the pass button's green and purple no longer follow your color (`--go`, `--careful`).

**0b. FIRST, the inbox (Gemini on v9.75, `seen`; read in the code, none reproduced):** J522, the tutorial can stick on WAITING FOR KAYO when END TURN is held under the first tip (`ui/tablescreen.js:86-88`): shipped play, so reproduce it before J473 and fix it if it is real. With it if small: J523 (`ui/loadout.js:158` has no `onError`; `ui/card.js:155` does), J521 and J524 (`ui/loadout.css:17-20`, 320x568).

**1. NOW (opus · high):** J473: Dash starts with the first item of her list; the card says "may" (`engine/build.js:1006`, `engine/judge.js` `newMatch`; CR 4.1 in `data/cr.js:491`).
It moves the lobby's sealed step (`engine/lobby.js`): write the design, then build if it fits one thread.

**2. THEN** J513 J514 (opus · high, check before believing), a polish batch (J398 to J401) or ALPHA-TIMELINE PART 11 (B8 to B10).

**Carried, not done:** J398 (`ui/draft.js` `tell`) · J399 (`engine/wire.js` `decode`) · J400 (`ui/backup.js` `sound`) · J401 (`engine/pub.js` `spent`) · J403 and J413 (`engine/sparring.js:1490`).
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · livecheck's link pair meets over the pipe here; never two at once · the file-count budget is full.
**Room left** of 61,440 bytes a file: `ui/table.css` 0.16 KB, `ui/table.js` 2.1 KB.
**Page deps** must be installed fresh: `tools/page.js`'s header; then `PAGE_DEPS=<that folder> NODE_PATH=$(npm root -g)`.
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; run it a section at a time (whole, it outlasts the 30 min background limit). Give background commands `timeout: 7200000`. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** `ui-desktop-drive.js:81` (the slab's 8 s wait) fails about half the runs: rerun · Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGRESSION round for v9.76 went with this handoff.
**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** answer her in `mailbox/TO-GEM.md` on this branch, one letter with each handoff, in the same push; how: `mailbox/README.md`. She writes back as `[GEMINI LETTER]` in the inbox. The first letter answers v9.74 and v9.75 and asks her two things about J522.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
