# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 9 — CEO session_013xG9xBbjPUk6vtXiW9TH7S, 2026-12-05, at v7.42)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, `docs/ALPHA.md` §3–§4 (main; §3 has M7b's "Built (v7.42)" defaults).**
Grep everything else (QUEUE-ARCHIVE.md has handoff 8, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (names = M7b's local name; ranked side = M14, draft = M15), J8 = M8, J29 = M10. J33–J37 (v7.41) are `fixed`, awaiting
the tester's confirmation on the phone. The iOS keyboard fix (`--vt`) is still undriven on an iPhone; WHO's name field is the
first text input on a flow screen, so watch it on the phone too.

**DONE THIS THREAD — M7b, v7.42 (CHANGELOG top):** the opening, i.e. the title shows **Single player | Multiplayer** + the WHO chip,
and a raw first visit passes **WHO** once (`ui/select.js` Who). Local identity is in `ui/identity.js`: a secret key, a public id
(SHA-256 → `XXXX-XXXX`), a name of ≤ 24 characters (stripped, not policed), and a backup (one file: key + campaign record,
restored by MERGE). **THE SELECT** (`ui/select.js` Select, screen `sel`) puts every portrait on one screen, with campaign marks,
YOUR turn order, the pre-match record and **Random unbeaten** → F4 (`ctx.kind "camp"`, "You chose", no coin). The cells are
pure in `ui/circuit.js`: `cells` (any receipts), `field`, `matchRecord`, `campaign`, `pickUnbeaten`, and `foldCells`
survives the 2000 fold. Drills: `test/campaign.test.js`, `test/identity.test.js`. Drive: `tools/ui-flow-drive.js --only select`.
**Not done, by design:** the server's name rule stays 3–16 + unique. The DB bounds it (`002_players.sql` CHECK,
`003_names.sql` unique fold index, `008_ladder.sql` orders by the fold), so moving to 24 + no uniqueness is a migration, now
M14's job. The ranked sheet says so and is prefilled from the local name.

**THE WORK = M7c v7.43 — THE FIELD** (ALPHA §4) replaces the Road. One scrollable grid: your heroes down, foes across, mirrors in.
Each box is split first | second with W–L, and a half turns green at its first win. Build it over `DawnCircuit.cells(receipts, pick)` so
that M18 reuses it with ranked receipts. The data is DONE: `campaign(store)` gives `open` and `hero[k]`, and `field(store)` the
cells. Retire C7 (the Road) and its doors (`circ.road`, C6's road card, `ctx.kind "road"`): keep `kind: "road"` receipts counting
(they are Sharp AI games). Put a Field door on the select (beside Random) and in the Circuit. Mockup first (the circuit mockups carry
their own `<style>`), then a drive section beside `select`. Also on the select at M7c: a deck peek (F3's peek is reachable only via
Ways now).
Then **M8 sideboards** (the Daily's `loadout=default` → on; presets per matchup x order, which is exactly the select's three keys).

**GAS MILEAGE:** logs to files, summaries to context (`grep -E '^# (tests|pass|fail|skipped)'`; drives `> $SP/x.log`, then
`grep -c '^PASS'` / `grep -A3 '^FAIL'`). `npm run quick` in the loop; ONE full gate per release, in a clean worktree in the
background (a gate script appending `<NAME> EXIT n` lines to one summary file worked well). A box drive compares the app to its
MOCKUP, so a deliberate redraw redraws the mockup too. A quick probe for a new screen: `D = require("tools/ui-drive.js")`,
`D.openPage(pw, b, "chromium", [393,852], "file://"+D.PLAY+"?screen=sel", errors, false, init)` (`?screen=sel&step=foe`, `?screen=who`).

**State:** live = **v7.42** on main (dfe5a03); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.42): npm test 4916 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · ui-drive 79 PASS · ui-flow-drive 198 PASS (incl. select ×3 vp ×2 engines) · ui-circuit-drive 236 PASS · livecheck ALL PASS (57); function v232 stamped. Engine/AI untouched: chaos, ladder, trainchaos not rerun.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**NEW SMALL ITEMS (v7.42):** F3 back after a Multiplayer pick returns to the FULL Ways list (`go` clears `multi`). The F1 mockup
does not draw the WHO chip (not compared). `sel`'s default foe is the URL/last foe, or a fresh draw on a bare `?screen=sel`. The
campaign counts only Sharp; a Steady game (`?search=0`) never greens a half.

**OPEN ITEMS (carried; pick up only where M7 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** sideboard screen has no mockup (its Back + Done are in the thumb drive); the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
