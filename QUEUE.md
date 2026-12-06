# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 14 — CEO session_013xG9xBAvdKdAwS5xRi4QHL, 2026-12-06, at v7.47)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M10 row), `docs/ALPHA.md` §0 on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–13), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.47 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 = M10. J8, J33–J39 are `fixed`, waiting for the tester to confirm. Still not driven
on a real iPhone: the iOS keyboard fix (`--vt`), the Field's two-way scroll, the sideboard guide's textarea, the title (badge/stamp/notice, v7.47's links).

**DONE THIS THREAD — v7.47 (CHANGELOG top), the user's "simplify the menus, streamline the experience":** the title went from 8 exits to
2 buttons + 3 links: SINGLE PLAYER (the select), MULTIPLAYER (F2 multi), **The Circuit** (C6: daily, field, standing, record, heroes),
**Train** (the Dummy in ONE tap with the title's hero, F4 changes it), **Learn the rules**. Gone from the title: *Ways to play* (it
repeated both buttons) and *Your record* (a C6 tile). C1–C3's Back → C6 (`nav.toCircuit`), C6's Back → title. F2 (all five ways) opens
from the Circuit's "Play a game" buttons. **J39's sweep is built:** `tools/ui-flow-drive.js --only press` presses every control on 14
menu screens with a real pointer and holds it (sabotaged with the old `.ib:active{top:2px}`: fails). Clean. It does not cover the table.
**Streamline ideas not done (the user's call or the next thread):** F2 lists The Circuit as a "way" (from C6 it loops back); the hero
band and SINGLE PLAYER both open the select; F3's deck peek is now reachable only through Multiplayer (fold it into the select = the
carried "deck peek on the select"); the select's "Field 0 / 578" is jargon to a newcomer; the in-game menu (F8) is already lean.

**THE WORK = PART 2, M10 MATCHUP ANALYSIS** (unchanged from handoff 13; the M10 row; it answers J29): a tool over the full hero grid,
both turn orders, several seeds; per cell the win rate and WHY (damage by kind, reactions played or denied, over- and under-blocks,
pitch-starved turns, unplayed cards), pilot weakness vs deck weakness. Start from `tools/selfplay.js` (`match`, `play`, `classify`) and
`npm run play`. Offline (a tool plus a generated report), like `npm run eight` and `cup`. RULING: before any sideboard brute force.
**Still small (carried):** the deck peek on the select; the Field has no motion; the guide in the ranked 1-minute window (M15); a
networked table's board per matchup (the lobby's board step does not know the foe).


**State:** live = **v7.47** on main (`git log origin/main`); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.47): npm test pass 4916 / fail 0 / skipped 5 · scenes clean · fairness clean · ui-circuit-drive 118 PASS (Chromium) · ui-flow-drive
journey + boxes PASS (Chromium) · press PASS (Chromium + WebKit, 393x852 + 375x548) · livecheck ALL PASS (one Pages 503 on data/crkw.js, rerun clean)
· function v242 stamped. Not re-run (UI-only release): chaos, trainchaos, the ladder, ui-drive (last clean at v7.45/v7.46, handoff 13).
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js --dry-run` then for real; commit DEPLOYED.json;
`node tools/supabase-bundle.js --check`; `node tools/livecheck.js`. Page deps: `npm install --prefix $SP/pagedeps --save-exact
react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display
@fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**Bumping APP_VER regenerates `ui/data.js`** (`node tools/ui-data.js`, then `--check`). A play.html runtime error shows only in a drive: grep its log for `pageerror`.

**SMALL ITEMS (v7.42, carried):** F3 back after a Multiplayer pick returns to the FULL Ways list (`go` clears `multi`). The F1 mockup
does not draw the WHO chip (not compared). `sel`'s default foe is the URL/last foe, or a fresh draw on a bare `?screen=sel`. The
campaign counts only Sharp; a Steady game (`?search=0`) never greens a half.

**OPEN ITEMS (carried; pick up only where M8 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** the F8 menu sheet's close X stays at the sheet top; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
livecheck's classic two-phone drive flaked once at v7.40 (guest refused "the pitch zone is put in order at the end of the
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
