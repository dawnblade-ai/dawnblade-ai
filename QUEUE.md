# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.
**THE RELAY:** every thread starts from `PROMPT-CEO-RELAY.md` (this branch): one step → ship → the next handoff → ping the user.

## HANDOFF — START HERE (POLISH FIRST, HANDOFF 67 — CEO session_013xG9x8kKEcq18WyyTQKny1, 2026-12-12, at v7.95)

**MODEL: opus · EFFORT: medium · NOW: J53, the inbox bug (the hand at the reaction step) · READ ONLY: this section and the J53 report. Then the next thread takes P2 (opus · high; its brief is below, unchanged).**

**NOW — J53 (user, iPhone 390x699, v7.92, Dorinthea vs Viserai BW, turn 1): "Cards in hand in reaction step not correctly represented".**
A real report from shipped play, so it goes before P2 (the relay rule). `node tools/reports.js show J53 --out <dir>` · `replay J53` (lands:
10 actions, seed 995712456, hash 1482eab0b6a3be74). The position: Dorinthea swung Dawnblade at 6 (Lead with Speed's +3); Viserai BW blocked
with Bloodfrenzy Gloomblade + Vexing Malice; reaction step, Dorinthea to act; hand = Stroke of Foresight, Hit and Run (an attack reaction).
Drive it INTO THE PAGE at 390x699 (TOOLBOX "Replaying a report INTO THE PAGE"), in Chromium AND WebKit, and read every hand card's box: which
cards show as playable (`judge.moves`), their live numbers (`judge.handNow`), dimming, tags (QUEUE C: the J52 tag rides only the link in
flight). Find what is wrong; fix it with a drill on element boxes; release. If the drive shows nothing wrong, ask the user one question in
the report (`mark J53 seen "<question>"`) and go on to P2 in the same thread only if under ~60 tool calls (P2 is opus · high: else stop).

**THEN — P2 (opus · high), the brief:** READ ONLY `tools/witness.js` (the whole tool) and PART 5's P2 row in `ALPHA-TIMELINE.md`.

**The standing rulings (user, 2026-12-12; quoted in `docs/ALPHA.md` near the top and PART 5):** no ranked or multiplayer launch yet;
polish single player; training the AI validates every card line and CR rule; the Dummy leaves play.html; every hero gets a tutorial; the
torch is handed over for the week (build thread by thread; the user talks through the inbox). RUN ORDER (PART 5): P1 ✅ → **P2** → T1 → T2 → P3 → T3 → S1 → …

**DONE (handoff 67, v7.95 live):** P1, the witness census. `tools/witness.js` (4 worker processes; `node tools/witness.js '' '' 2 --write`,
~7 min) writes `WITNESS.md` + `witness.json` (GENERATED): every pair incl. mirrors, both orders, Sharp vs Sharp, 1,156 games. Per card:
played/blocked/activated/pitched and the op kinds that resolved FROM it; per printed clause FIRED / NEVER FIRED / UNTRACKED. The hook:
`engine/effects.js:201` (`const tap = ctx.tap`) and `:1465` (`if(tap) tap(srcName, op)` in `runOps`); the tool wraps `E.makeEffects`
(`tools/witness.js:34`) and switches the tap on only for the drive loop's real `judge.reduce`, never Sharp's search (drilled).
**The witness's first find, fixed:** Sharp's Arakni froze the game (activate → discard → can't pay → cancel, forever) because `legal`
counted the card its discard cost spends as its pitch too (`judge.abPayCeiling`, `engine/judge.js:3456`; drilled on the real position).
MATCHUPS.md refreshed (v7.94, Steady, 1088 games, 0/0/0): **Boltyn 13% · Lyath 26% · Viserai BW 30% · Blaze 32%** (P13's leads).
Totals at v7.95: 475 deck entries, 0 never used (by name, all decks); 846 clauses: 231 never fired, 378 untracked; 0 stalls in 1,156 Sharp games after the fix.

**NOW — P2, the oracle half.** For each op kind the witness can check, compare the state AFTER the op with what the op claims, and
report every contradiction with its seed, the hero pair, the turn order and the action index to replay. **Design (CEO default, user may
overrule):** the tap already gets `(srcName, op)` per op; widen it to pass the state before and the running state after each op
(`runOps`' `n` before and after the op's branch, `engine/effects.js:1463–1470`: snapshot only the fields a check reads, cheaply, only when
a tap exists). Checks, most frequent first (`witness.json` census counts: noop 22,685 · buffNext 6,651 · token 6,187 · draw 2,347 · rune
2,313 · arcane 2,137 · res 1,841 · life 1,336 · gaNext 1,062 · discardRandom 651 · ga 547): draw → the actor's hand grows by
min(v, deck) · token → a token card appears · rune → the runechant count rises · res → resources rise by v · life → life rises (capped at
max) · ga → go again is granted · discardRandom → the hand shrinks and the graveyard grows. Damage/arcane: life falls unless prevented
(read the prevention record, never re-derive it). A test-side oracle that READS state; never a mirror of the effect. Each check gets a
drill that sabotages it (break the op's branch once, see the check fire). Fix small contradictions; queue the rest at the front.
**Also list, in WITNESS.md, the `noop` ops that RESOLVED in play** (22,685): each is a printed clause the engine skips in a real game.
Group them by the noop's reason and card: that is the honest-gap list P6–P11 starts from.
**After P2:** T1 (opus · medium, a fresh thread).

**IDEAS (one line each; never built unscheduled):** position links (a game as a < 1 KB link) · Daily Lethal (puzzles mined from self-play)
· Arena Hours · a Daily leaderboard · a "Why?" tap on a feed line that shows the CR quote behind it · the witness as a CI gate (a
stall or contradiction in the Sharp census fails the release, ~7 min on 4 cores).

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (at handoff 67: fixed 35 · seen 7 · wontfix 7, none new; J53 is NOW). Open `seen`: J17 (draft = M15),
J29 (MATCHUPS.md answers it, refreshed at v7.94; mark it `fixed` once the user has seen it), J43 (the possession arrow; mock it first), J8 J11 J21.
J8 and J33–J39 are `fixed` and waiting for the tester. Not yet tried on a real iPhone: the iOS keyboard fix, the Field's two-way scroll, the sideboard guide.
**State:** live = **v7.95** on main. WIRE_V 63, DATA_VER sage-v19, LOBBY_V 5. Server v7.95 (fn v338). USER RULINGS: `docs/ALPHA.md` §1.

**TOOLBOX.** **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run`, then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`, which fails until Pages serves the new APP_VER (poll the page first).
**Bumping APP_VER** regenerates `ui/data.js` (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep
its log for `pageerror`. **Page deps** (trainchaos, livecheck): `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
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
