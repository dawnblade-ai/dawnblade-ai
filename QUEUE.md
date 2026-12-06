# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 11 — CEO session_013xG9xAS4w7mV62jc14R7NQ, 2026-12-06, at v7.44)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M9 row, `docs/ALPHA.md` §7 (+ §6's "Built (v7.44)" defaults) on main.**
Grep everything else (QUEUE-ARCHIVE.md has handoffs 8–10, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.44 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (names = M7b's local name; ranked side = M14, draft = M15), J29 = M10. **J8 (Daily sideboarding) is built at v7.44:
mark it `fixed` once the tester confirms.** J33–J37 (v7.41) are `fixed`, awaiting the tester's word. Still undriven on an iPhone: the iOS
keyboard fix (`--vt`) incl. WHO's name field, THE FIELD's two-way scroll, and now the sideboard guide's textarea (16 px, so no zoom).

**DONE THIS THREAD — M8, v7.44 (CHANGELOG top): SIDEBOARDS.** `ui/loadout.js` holds a matchup's two boards, GOING 1ST | GOING 2ND
(a toggle that opens on this game's order, "this game"); Done saves only touched orders under `board.<hero>.<foe>.<1st|2nd>`;
`session.savedBoard(env, hero, foe, first)` = matchup board → hero board (`loadout.<hero>`, what a networked table still sends) → default.
THE GUIDE: one note per matchup (`guide.<hero>.<foe>`, `session.guideNote/setGuide`, 600 chars), written on the sideboard screen or
the result pad's book button (a sheet, local tables only), shown on F4 (`.gnote`, left of the swap pill, drilled clear of names/coin).
The RECOMMENDED slot is drawn empty (M12 fills it). The Daily wears your board (app.js passes no `loadout`; the URL door remains for
drives), and its F4 shows Deck. Small: the Field remembers its door (`s.fieldFrom`), so Back after a backed-out sit-down returns to the select.
Mockup `flow-10-sideboard.html` (its inline `<style>` is loadout.css's rules). Drives: flow "F4 sideboard" boxes, `--only sideboard`
(4 runs), the select drive's Field-Back check (sabotaged: bites), circuit Daily expects Deck.

**THE WORK = M9 ALPHA BRANDING + PUBLIC ALPHA (v7.45)** (ALPHA §7, the M9 row): an ALPHA mark on the title, one `ALPHA v7.xx` badge
drawn the same everywhere, the fan-made non-profit notice (not affiliated with LSS); a last full gate (+ chaos, ladder, trainchaos —
untouched since v7.40-ish, rerun them for the public cut) + livecheck. **Announcing the public alpha is the USER's call: prepare
the words, do not post anywhere.** Mock first (F1's mockup also lacks the WHO chip; draw both).
**Still small (carried from M8):** the deck peek on the select (F3's peek only via Ways); the Field has no motion (a half's green could pop
on arrival from a win); the guide in the ranked 1-minute window (M15); a networked table's board per matchup (the lobby's board step
does not know the foe: `session.js` "board" step).

**State:** live = **v7.44** on main (4ce9c39; release a11931d); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.44): npm test 4919 / fail 0 / skipped 5 · scenes clean · fairness clean · ui-drive 79 PASS · ui-flow-drive 208 PASS · ui-circuit-drive 236 PASS · livecheck ALL PASS (58; the first run right after the push failed 3 while Pages caught up — rerun clean); function v236 stamped. Engine/AI untouched: chaos, ladder, trainchaos not rerun (M9 reruns them).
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
