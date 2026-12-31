## HANDOFF — START HERE (HANDOFF 248 — less is more, 2026-12-31 NZ, v9.77)

**MODEL: opus · EFFORT: high · NOW: J513 and J514, two reports that Sharp lets a deadly hit through (check before believing).**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add. B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.77 is LIVE** (`main` 0c1e38c; server function version 691; livecheck all pass; J473, J521 to J524 fixed). Its playtest verdict (`source playtester`) had not come in when this was written: read it, mark it.
- **The server stamp is one commit AHEAD of `main`** (`DEPLOYED.json`). Start from `claude/relaxed-einstein-qxdl4h`: it holds that stamp and the mailbox lines in `docs/PLAYTEST.md` and `CLAUDE.md`; both go out with the next push to `main`.
- **Its gate:** suite 5,879 pass, 0 fail, 5 skipped · scenes, fairness, contrast, chaos clean · 816 games, 0 refusals, violations or stalls · ui-start (new), ui-learn, ui-small, ui-send, ui-round, ui-flow (sideboard, first5, modes) and ui-chaos (Dash, Fai) pass.
- **What Dash or Fai starts with** is `board.start` (`engine/build.js` `startOf`; -1 = none; absent = the list's first), sealed in the same step as the rest (ruling, user, 2026-12-10). CEO default, user may overrule: one step, and the computer's Dash keeps Boom Grenade.
- **Found on the way:** the deal trusted the other phone's sideboard. `buildMatch` now makes every board legal (LESSONS "A board off a wire").
- LOBBY_V 10, RECORD_V 5, WIRE_V 68. A build no longer carries `read` and `hasBoost` (dead since the old page left).

**1. NOW (opus · high), an AI change ships only measured:** `node tools/reports.js show J513`, then J514. Seeds are in the reports.
- **J513:** `engine/sparring.js:2930` answers `wallDone` once the wall covers the hit, at 2 life with cards still in the foe's hand.
- **J514:** `laTake` (`engine/sparring.js:2435`) takes Mark the Prey at 6 life while the foe's arsenal is live.
- Replay each named position first. Gemini counted survival over 12 to 20 shuffles, which is few: repeat with more. If real, gate it per seat (`SPX`) and A/B at 6 to 12 seeds before the ladder. If not, mark it with the numbers. J403 and J413 (`engine/sparring.js:1490`) sit next door.

**GEM'S MAILBOX (user, 2026-12-31; every handoff carries this line on):** answer her in `mailbox/TO-GEM.md` on this branch, one letter with each handoff, in the same push; how: `mailbox/README.md`. She writes back as `[GEMINI LETTER]` in the inbox. The newest letter answers v9.75's round and asks her two things about J513 and J514.

**2. THEN** a polish batch (J398 to J401, sonnet · medium) or ALPHA-TIMELINE PART 11 (B8 to B10; ask the chapter first).

**IDEAS:** eight `report-J*.json` files (J115 to J159) sit at the repo's root, committed by accident at v9.62: remove them with the next release.
**Carried, not done:** J398 (`ui/draft.js` `tell`) · J399 (`engine/wire.js` `decode`) · J400 (`ui/backup.js` `sound`) · J401 (`engine/pub.js` `spent`) · J403 and J413 (`engine/sparring.js:1490`).
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · livecheck's link pair meets over the pipe here; never two at once · the file-count budget is full, and the download is 0.3 KB under its gzip limit: cut first.
**Room left** of 61,440 bytes a file: `ui/table.css` 0.16 KB, `ui/table.js` 2.1 KB.
**Page deps** must be installed fresh: `tools/page.js`'s header, plus `peer` for ui-link and ui-round; put `SP`, `PAGE_DEPS`, `NODE_PATH` in one file and source it in EVERY call.
**`tools/reports.js show`** writes report-Jxxx.json into the folder you stand in: pass `--out <scratch>`, never clean up with a wildcard (the root holds committed ones).
**Drives:** `ui-drive` takes `--chromium-only --only <section>`, NOT `--engine`; run it a section at a time (whole, it outlasts the 30 min background limit). Give background commands `timeout: 7200000`. `states2` 375x548 fails on the live version too (T6/T7/T9 boxes).
**Known flakes:** `ui-desktop-drive.js:81` (the slab's 8 s wait) fails about half the runs: rerun · Chromium "browser has been closed" cascades in a long ui-chaos run: rerun by hero.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. A REGULAR round for v9.77 went with this handoff.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
