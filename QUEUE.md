# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 7 — CEO session_013xG9xA8DtVVaUjVN4ueejp, 2026-12-05, at v7.40)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main) + `SERVER-LEAN.md` "Identity".** Grep
everything else (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP` — never leave a report-J*.json in
the repo). Open `seen`: J17 (names = M7b, draft = M15), J8 = M8, J29 = M10, J11 + J21 shipped (mark `fixed` once the tester
confirms). The user has not tested since v7.39; the iOS keyboard fix (`--vt`) is still undriven on an iPhone.

**DONE THIS THREAD — M7a v7.40:** `ui/flow.js` split (F8 menu + JUDGE!! + concede + the name sheet → `ui/menu.js`, DawnUIMenu,
loads after flow.js; flow re-exports; flow.js 47.8 KB, room for M7b). Back is never at the top: flow.js `Thumb` puts it bottom-left
beside the primary on F2 F3 (+peek) F4 F9, the sideboard, the game log, every circuit screen (circuit-view `Hdr` floats it
bottom-left; `.hub` slides right). Mockups redrawn to match. Drives: `node tools/ui-flow-drive.js --only thumb` (13 screens, bottom
40% at 393x852 + 375x548); the circuit drive checks every Back. Defaults recorded in `docs/ALPHA.md` §3.

**THE WORK = M7b v7.41 (this next thread), then M7c v7.42 (the thread after).** One release per thread: build, gate, ship, livecheck,
short handoff, notify.
- **M7b — identity + select.** Title → public id + display name (≤ 24, text only) → Single | Multiplayer; a secret id made at a raw
  first visit + local export/import backup (SERVER-LEAN "Identity": sent ONLY with a ranked result, server stores a hash); Smash-style
  select (every portrait on one screen, your hero then the foe, campaign marks); you choose turn order; pre-match record (W–L this
  matchup, both orders); "random unbeaten campaign match". **Watch:** the ranked name sheet (`ui/menu.js` NameAsk, `NAME_WHY`)
  still enforces the OLD rule (3–16 chars, symbols refused, name-taken) and so does the server's `setName` — the ruling is ≤ 24,
  any text, no policing of duplicates; reconcile both (server change = `tools/supabase-deploy.js`). Hero count from
  `data/formats.json`, never hard-coded (ALPHA §3: 4–5 columns, ≥ 44 px portraits at 393x852, no scroll).
- **M7c — THE FIELD** replaces the Road (ALPHA §4): your heroes down / foes across, mirrors in, each box split first/second with
  W–L, half green at its first win; built over ANY receipts (M18 reuses it). Queue's Find = a 2 s channel.
Ask the user only where ALPHA §3/§4 is silent; record the default in `docs/ALPHA.md`.

**GAS MILEAGE:** logs to files, summaries to context (`grep -E '^# (tests|pass|fail|skipped)'`; drives `> $SP/x.log`, then
`grep -c '^PASS'`/`grep -A3 '^FAIL'`). `npm run quick` in the loop; one full gate per release, in a clean worktree in the background.
Never `git stash` while a background drive runs (it reads the tree). No workers by default. A box drive compares the app to its
MOCKUP: a deliberate redraw redraws the mockup too (`docs/crescendo/mockups/flow.css` mirrors `ui/flow.css`; circuit mockups carry
their own `<style>`). Shots: `--shots $SP/dir`, montage with PIL into ONE image before reading it.

**State:** live = **v7.40** on main (ba4c4ea); WIRE_V 53, DATA_VER sage-v19.
Gate (v7.40): npm test 4893 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · ui-flow-drive 184 PASS (Chromium + WebKit, after
the F3 fix) · ui-circuit-drive 133 PASS · ui-drive 71 PASS · livecheck ALL PASS (the 1st run's classic two-phone drive timed out on a
guest pitch-order refusal under lag — a flake, see OPEN ITEMS); function v228 stamped. **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js
--dry-run` then for real; commit DEPLOYED.json; `node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps:
`npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat
htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**OPEN ITEMS (carried; pick up only where M7 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** sideboard screen has no mockup (its Back + Done are in the thumb drive); the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
