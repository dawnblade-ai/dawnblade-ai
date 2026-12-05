# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 8 — CEO session_013xG9x99T2hvBGoT9nepH3o, 2026-12-05, at v7.41)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main) + `SERVER-LEAN.md` "Identity".** Grep
everything else (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md), never read it whole.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go; `show <id> --out $SP` — never leave a report-J*.json in
the repo). Open `seen`: J17 (names = M7b, draft = M15), J8 = M8, J29 = M10, J11 + J21 shipped. **J33–J37 shipped in v7.41, marked
`fixed`** — the tester (iPhone, Iyslander vs Gravy) should confirm them on the phone; reopen any that still bite. The iOS keyboard
fix (`--vt`) is still undriven on an iPhone.

**DONE THIS THREAD — the tester round, v7.41 (not an M7 step; M7b moved to v7.42):** J33 the pass/no-block hold with plays left is
1.5 s (ALPHA §1 table). J34 the priority holder's life bar glows in its colour; its portrait ring and your primary flash three
times as priority arrives, then hold (opacity-only: an endless pulse slowed WebKit's flick drive). J35 arcane "any target" (Frosting,
Ice Bolt, Aether Hail, …) can be aimed at an opposing ally: parser `["arcane", n, "any"]` + `arcAnyTarget`, judge `targetWhy`,
effects `arcaneAlly`, the table's chooser ("Target", "Play at <ally>"); own-side targets + on-hit "any target" are stated in
`tools/approx.js` `arcane-any-target-opposing-only`. J36 the ‹ › reorder arrows ride on a refused card's reason chip, so the hand
reorders on their turn. J37 an ON HIT chip under the attack in flight opens the cards that put a "when this hits" clause on it
(`pend.hitSrc`, `judge.hitNow`). Drills: `test/arcally.test.js`, `test/hitnow.test.js`, ui-table J34; drives: ui-drive states (J36 on
their turn), targets (J35 Iyslander vs Gravy, plays until an ally stands).

**THE WORK = M7b v7.42 (this next thread), then M7c v7.43 (the thread after).** One release per thread: build, gate, ship, livecheck,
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

**State:** live = **v7.41** on main (12e9458); WIRE_V 54, DATA_VER sage-v19.
Gate (v7.41): npm test 4905 tests / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 0 findings · ladder 816 games, 0 refusals /
violations / stalls · trainchaos CLEAN · ui-drive 79 PASS · ui-flow-drive 184 PASS · ui-circuit-drive 236 PASS · livecheck ALL PASS; function v230 stamped.
**Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js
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
turn" while lagging; rerun clean). **J35 follow-ups:** your own hero/allies as an arcane "any target", and an on-hit "any target" (Vexing Gloomblade) still at the hero
(`tools/approx.js`); the AI never aims arcane at an ally (it sends no target). **H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
