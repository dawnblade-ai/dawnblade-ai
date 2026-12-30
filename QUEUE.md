## HANDOFF — START HERE (HANDOFF 245 — less is more, 2026-12-31 NZ, v9.74 built, NOT published)

**MODEL: sonnet · EFFORT: medium · NOW: publish v9.74 if `main` does not have it, then the phone batch (brief 1).**
- **THE CHAPTER (user, 2026-12-28):** "Transition into a less is more efficiency cycle": cut before you add (QUEUE-ARCHIVE.md, HANDOFF 242; ALPHA-TIMELINE PART 12). B8 to B10 WAIT.
- **ONE THREAD AT A TIME.** Before you start: `git log -5 --format='%h %ci %s' origin/main` and the session list.
- **LAUNCHING:** the user, 2026-12-23: "Yes launch you never need my permission" (a release that passed the full gate). RANKED is not open to the public.
- **Standing rulings:** no coaching beyond the tutorial · New Zealand time for everything (`engine/nz.js`) · the AI and the cards are closed unless a player reports something.
- **Never log, store in a backup or report** `deckSeed`, the link's `#k=` or a game's signing key.

**0. v9.74 IS NOT LIVE (check first).** It stands on `claude/kind-clarke-dvtwh7` (049e2ee), on top of f50c88f (v9.73's server stamp, also not on `main`). The thread's `git push origin HEAD:main` was refused by the permission check: it may need the user's OK; end the turn on that call, never go round it.
- **Its gate:** suite 5,873 pass, 0 fail, 5 skipped · scenes, fairness clean (run before the last move of code between two ui files) · tools/ui-desktop-drive all pass · contrast and ui-chaos kayo pass. No engine file changed.
- **After the push:** `node tools/supabase-deploy.js --dry-run`, for real, commit `DEPLOYED.json`, `supabase-bundle.js --check`, `livecheck.js`; then `mark` J493 J494 J495 J496 J497 J498 J499 J501 `fixed` v9.74, and read `drills` and `playtest`.

**What v9.74 is** (LESSONS "v9.74"): one Escape = one layer (J496 J497 J494) · the desktop hover card is measured against the board and steps aside, or draws at 190 px (`ui/card.js` `zoomOn`, `zoomPlace`, `KEEP`; J495 J499 J501) · the challenge portraits are cut inside the card's black border (J498 J493).

**1. NOW the phone batch (sonnet · medium), none checked:** J492 (the cost ring over a long name, `ui/table.css:164`) · J486 + J485 (power stamp on the "On hit" badge at 320x568: `ui/shell.css:83`, `ui/table.css:167`) · J484 (lone stack card under the priority pill, 320x568) · J489 + J487 (sideboard check over a two-line fallback name: `ui/loadout.css:19`) · J488 ("Now" badge clipped: `ui/mat.css:122-125`) · J507 (tutorial first turn: END TURN acts under the open "First time" tip) · J510 J511 J512 (320x568: notice over the foe's hand, PASS subtitle cut mid-word, PAYING badges overhang).

**2. THEN J473 (opus · high):** Dash starts with the first item of her list; the card says "may" (`engine/build.js:1006`, `engine/judge.js` `newMatch`; CR 4.1 in `data/cr.js:491`). It moves the lobby's sealed step (`engine/lobby.js`): a design first. Then J513 J514 (Gemini on Sharp with askPitch: opus · high, check before believing), a polish batch (J398 to J401) or ALPHA-TIMELINE PART 11 (B8 to B10).

**Carried, not done:** J398 (`ui/draft.js` `tell`) · J399 (`engine/wire.js` `decode` throws on a broken payload) · J400 (`ui/backup.js` `sound`) · J401 (`engine/pub.js` `spent` grows) · J403 and J413 (gear spent for nothing, `engine/sparring.js:1490`).
**Still true:** a new ending = a row under "How a table ends" and a scenario in `ui-ends-drive` · a default is part of every kept game (`wear: 2`) · never edit sources or `min/` while a drive runs from the same folder · livecheck's link pair meets over the pipe here; never two at once · the file-count budget (`test/weight.test.js`) is full: a new ui file does not fit.
**Room left** of 61,440 bytes a file: `ui/table.css` 0.2 KB, `ui/table.js` 2.1 KB; `ui/flow.css` is 67 KB already.
**Known flakes:** `ui-desktop-drive` `tools/ui-desktop-drive.js:81` (the slab's 8 s wait) fails about half the runs, on v9.73 too: rerun · the rest in QUEUE-ARCHIVE.md, HANDOFF 244.
**GEMINI:** the template is at the foot of `docs/PLAYTEST.md`. Its v9.74 round goes out only once v9.74 is live.
**ONLY THE USER'S IPHONE CAN SAY:** the job aid's rows.
**State:** live = `git show origin/main:data/site.js | grep -m1 'APP_VER ='`. Server: `server/supabase/DEPLOYED.json`. USER RULINGS: `docs/ALPHA.md` §1.
**TOOLBOX:** unchanged: QUEUE-ARCHIVE.md, HANDOFF 244, its last paragraph (ship, page deps, WebKit, gates, replays).
