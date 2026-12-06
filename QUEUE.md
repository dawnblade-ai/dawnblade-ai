# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 12 — CEO session_013xG9x9nMYzVZ4ou8zpAjfS, 2026-12-06, at v7.45)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s PART 2 (M10 row), `docs/ALPHA.md` §0 on main.** Grep everything else
(QUEUE-ARCHIVE.md has handoffs 8–10; handoff 11 = the M9 brief, now done), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty at v7.45 = go; `show <id> --out $SP`, never a report-J*.json in the repo).
Open `seen`: J17 (ranked side = M14, draft = M15), J29 = M10 (AI-vs-AI win rate per matchup: M10's tool answers it). J8 (v7.44) and
J33–J38 are `fixed`, waiting for the tester to confirm. Still not driven on a real iPhone: the iOS keyboard fix (`--vt`), the
Field's two-way scroll, the sideboard guide's textarea, and the new title (badge/stamp/notice).

**DONE THIS THREAD — M9, v7.45 (CHANGELOG top): THE PUBLIC ALPHA IS LIVE (not announced).** `DawnUIFlow.Alpha` is one
two-tone `ALPHA v<APP_VER>` badge, on the title's top-left and in the menu's new about block (`data-b="about"`, title gear + in-game).
The flow journey checks that both say the same thing at the same size (sabotaged: the check fails). The title also gets a tilted ALPHA stamp
on the sun and a notice in its foot ("Not affiliated with Legend Story Studios"; at compact a single line), and the full notice is
`DawnUIFlow.NOTICE`. Mockups flow-1 (now with the WHO chip as well) and flow-8 were updated and are box-compared.
**J38** (Dorinthea, Dawnblade's second swing "missing"): the engine was right (the swing costs 1; the player had 0 resources, no cards, and
Blossom of Spring live). `judge.raiseHint` now ends every "cannot raise it" refusal with the resource pieces that could pay for it
(parsed `res` op, asked via `legal`). `test/raisehint.test.js`. A/B on Sharp self-play: the same games step for step, no slowdown.
**ANNOUNCING IS THE USER'S CALL:** drafts in `docs/ALPHA-ANNOUNCE.md` on main (long, Discord, one-line). Nothing has been posted.

**THE WORK = PART 2, M10 MATCHUP ANALYSIS** (the M10 row; it answers J29): a tool over the full hero grid, both turn orders, several
seeds. For each cell: the win rate and WHY (damage by kind, reactions played or denied, over- and under-blocks, pitch-starved turns,
unplayed cards), separating pilot weakness from deck weakness. Start from `tools/selfplay.js` (`match`, `play`, `classify`) and the ladder
(`npm run play`). Keep it offline (a tool plus a generated report), the way `npm run eight` and `cup` work. RULING: this comes before any sideboard brute force.
**Still small (carried):** the deck peek on the select (F3's peek only via Ways); the Field has no motion; the guide in the ranked
1-minute window (M15); a networked table's board per matchup (the lobby's board step does not know the foe).

**State:** live = **v7.45** on main (release 5f6ed8d + function stamp); WIRE_V 54, DATA_VER sage-v19 (both unchanged).
Gate (v7.45, the public cut): npm test 4921 / fail 0 / skipped 5 · scenes 107 clean · fairness clean · chaos 289 games clean ·
trainchaos 18 CLEAN · ladder 816 games, 0 refusals/violations/stalls (3 draws) · ui-drive 79 · ui-flow-drive 208 · ui-circuit-drive
236 PASS · livecheck ALL PASS (58) · function v238 stamped.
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
