# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 78 — CEO session_013xG9x96yh78FkaSAgC2cCV, 2026-12-12, at v8.06)

**MODEL: opus · EFFORT: medium · NOW: J57, autosave a single-player game after each move (`ALPHA-TIMELINE.md:154`). Then P4 (opus · high).**

**DONE (handoff 78, v8.06 live):** (1) **J58 (tester bug, fixed first):** Prism's Passing Mirage, swung through Iris of Reality as
the turn's second Illusionist attack, was "popped by phantasm" by a 7-power block and lost Iris's go again. Mirage only NAMES phantasm
("loses and can't gain phantasm"); the pop (`engine/effects.js`, "HAS, NOT NAMES") now asks `printedKw`, not `hasKw`, with CR 8.3.13
quoted. Pool census: the two readers differ on Ash, Dream Weavers, Passing Mirage, Silent Stilettos (all references). Drill
`test/iris.test.js` J58 (failed first). (2) **S1, the strategy miner:** `tools/strategy.js` → `STRATEGY.md` (GENERATED; `node
tools/strategy.js '' '' 2 --write`, 544 games, ~60 s, 0 refusals/violations/stalls); `test/strategy.test.js` (statistics, sabotaged).
Gate 5100 pass · 0 fail · 5 skipped; scenes 107/0; fairness clean; play 816 games 0/0/0; chaos 0; livecheck ALL PASS; server fn v360.
**What S1 found (for S2):** "attacks/turn" leads almost every hero (d +1.2…+2.7): partly symptom (a seat that is ahead swings more).
The next-largest per hero, the S2 shortlist: **took/link** lower in wins (Enigma −1.52, Lyath −1.12, Kayo −1.04, Gravy −0.89: block
more); **arsenal plays** higher (Azalea +2.30, Iyslander +1.11, Bravo +0.86); **long chains** (Fai +1.37, Boltyn +1.26); **Prism
holds reactions in losses** (−1.25: spend them); **Dash pitches blue in wins** (+1.32). Candidates, not tips, until an A/B wins.

**NOW — J57 (opus · medium): autosave.** Tester, verbatim in ALPHA-TIMELINE.md:154. The single-player session is `openLocal`
(`ui/session.js:672`); every accepted move already lands in `actions` (its `onStep`, :715) and `replay()` (:734) gives the whole record
(hero, foe, seed, first, askPitch, board, actions). The store: `ui/session.js:48–74` (`dawnblade.*` keys, `readLast`/`LAST_KEY` :38/:70).
Plan: after each step write `replay()` to a new key; on opening play.html with a save present, offer "Resume" (re-deal with the same
pick and re-submit the actions, as `tools/ui-drive.js`'s report replay does); clear on game over (`ui/app.js:191` `s.forget`) and on
concede. Tutorial games too (the tips' seen-set rides along or restarts: CEO default, restarts). The carried "a reload loses `deckSeed`"
is ROOM-only (`ui/session.js:263`), not J57: leave it carried. Drive at 393×852 (Chromium + WebKit): play 3 moves, reload, resume, same
life/hand. No mid-game export (the tester said so).
RUN ORDER: … S1 ✅ (v8.06) → **J57** → P4 → P5 → P6 → S2 …
**The standing rulings (user, 2026-12-12; `docs/ALPHA.md`, PART 5):** no ranked or multiplayer launch yet; polish single player; the
Dummy is gone from play.html; every hero gets a tutorial; the torch is handed over for the week.

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate · a prevention
record in state, so the oracle can judge arcane and damage both ways · the tutorial's first tip names the mirror: "it knows your deck as well as you do" · a card-text census for every `hasKw` fire site (J58's class: a card that NAMES a keyword read as HAVING it).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 78: none new; J58 fixed in v8.06). Open `seen`: J57, J17 (draft = M15), J29 (MATCHUPS.md
answers it; mark `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8, J33–J39, J53, J54, J55, J58 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v8.06** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v8.06 (fn v360). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck, EVERY ui drive; the dir is the one `tools/page.js` names in its error): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
**WebKit in a fresh container:** `cd /opt/pw-webkit/webkit-*/minibrowser-wpe && yes | bash install-dependencies.sh` (+ `apt-get install -y libevent-2.1-7t64`).
**Gate traps:** sabotage drills anchor on exact source text (grep the anchor before repeating a line); `test/serverranked.test.js` forbids any op
named `record`/`result`/`settle`/`rate`, and the digits 1200, in referee.js; a UI class name can collide with another file's rule (J48 `.life`),
so grep the CSS first; to refresh a gate worktree, run `git reset --hard && git clean -fdq && git checkout --detach <HEAD>` BEFORE `git stash apply`;
a LOBBY_V bump moves `test/helpers/v628scenario.js`'s byte pin and needs nothing more. A one-off Node fetch to api.supabase.com needs
`NODE_USE_ENV_PROXY=1`. **Replaying a report INTO THE PAGE:** `tools/ui-drive.js` exports `launch`, `openPage`, `PLAY`; open
`play.html?hero=&foe=&seed=&first=&pace=0`, wait for `DawnUIApp.session()`, submit the report's seat-0 actions with `.submit(a)`; headless:
`require("./tools/reports.js").replay(rep, pageEnv())`. **SPX A/B:** `SPX<GATE>=none node tools/tourney.js $h '' 12` vs `SPX<GATE>=$h` from a
worktree snapshot, `xargs -P4`; boards: `tools/board-ab.js`.

**CARRIED, NOT SCHEDULED:** grep QUEUE-ARCHIVE.md "HANDOFF 64" for the full text before touching the same code. B1: the AI never uses Cutty
Shark's ability (an SPX policy). B2: the classic board offers its attack only. C: the J52 tag on hand cards. D: J45's chain and priority
picture, with J43's arrow (mock first; the user's call). The pagedeal `askPitch` default; a reload loses `deckSeed`; Dash's Mechanologist-item
board field plus its A/B; re-measuring the M12 boards after a re-pin; the S/UI/H open items; the NEEDS A RULING list. **Carry tax (handoff 65):**
an item that waits 10 handoffs is either scheduled or left in the archive. This file is re-read on every tool call, so its length is a cost.
