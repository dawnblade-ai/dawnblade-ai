# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 6 — CEO session_013xG9x9pFtprgpk2UgkGTku, 2026-12-05, at v7.39)

**READ ONLY: this section, `ALPHA-TIMELINE.md`'s M7 row, and `docs/ALPHA.md` §3–§4 (main).** Grep everything else, never read
it whole (QUEUE-ARCHIVE.md, LESSONS.md, CHANGELOG.md). This thread shipped no code: it was housekeeping for context economy.

**FIRST, EVERY SESSION:** `node tools/reports.js --status new` (empty = go). The 5 open reports are triaged `seen` and mapped:
J17 (names = M7, draft = M15), J8 = M8, J29 = M10, J11 + J21 = shipped (v7.34 announcer, v7.39 event voice) — mark them `fixed`
once the tester confirms. The user has NOT tested since v7.39; the iOS keyboard fix (`--vt`) is still undriven on an iPhone.

**THE WORK = M7, as THREE releases, ONE PER THREAD** (a release, its gate, livecheck, then a short handoff + notify the user; a
fresh thread per release keeps context cheap):
- **M7a v7.40 — make room + thumb zone.** (1) Split `ui/flow.js` (61,422 B; `test/ui-sync.test.js` caps every ui file at 61,440 B —
  18 bytes of room: FULL, so this is the first commit): the F8 menu + JUDGE!! report + concede → `ui/menu.js` (play.html `<script>` in
  ui-sync's load order; re-export so callers do not change — the v7.39 `ui/model.js` split is the pattern). (2) J10: every flow
  screen's primary AND Back in the bottom thumb zone (mockups put Back at the top `.hdr .ib`: a redraw), with the box drive in
  `tools/ui-flow-drive.js` (each screen's primary + back inside the bottom ~40% at 393x852 and 375x548).
- **M7b v7.41 — identity + select.** Title → public id + display name (≤ 24, text only) → Single | Multiplayer; secret id made at a
  raw first visit + local export/import backup; Smash-style select (every portrait on one screen, your hero then the foe,
  campaign marks); you choose turn order; pre-match record (W–L this matchup, both orders); "random unbeaten campaign match".
- **M7c v7.42 — THE FIELD** replaces the Road (ALPHA §4): one scrollable grid, your heroes down / foes across, mirrors in, each box
  split first/second with W–L, half green at its first win; built over ANY receipts (M18 reuses it). Queue's Find = a 2 s channel.
Ask the user only where ALPHA §3/§4 is silent; record the default in `docs/ALPHA.md`.

**GAS MILEAGE (the user asked for lean threads — follow these):**
- **Logs go to files, summaries to context.** `npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)'`; drives
  `node tools/ui-drive.js --only X > $SP/X.log 2>&1; grep -cE 'PASS|FAIL' $SP/X.log; grep FAIL $SP/X.log | head`. Never `cat` a log,
  a whole doc or a big source file: `grep -n` then `sed -n a,bp`. `npm run quick` in the loop; the full gate once per release.
- **Gate in the background** in a clean worktree (`git worktree add --detach $SP/gate HEAD`; npm test, scenes, fairness) while you
  drive pages. One gate per release, not per commit.
- **No workers by default.** Last thread's worktree worker hit the account's 5-hour limit before its gate. Spawn one only for a
  disjoint file set with a ≤ 250-word report, and only when it saves the CEO more context than it costs.
- **Docs are slim now:** CLAUDE.md 14 KB (its full old wording is LESSONS.md's tail), `docs/crescendo/README.md` = a reference
  (log in `docs/archive/CRESCENDO-LOG.md`), UI-GUIDE.md = the CLASSIC board only. Keep this handoff under ~50 lines; archive the
  old one to QUEUE-ARCHIVE.md's top; shrink a finished timeline row to one line.

**WATCH-OUTS (from v7.39):** the defend step's DECLARATION window offers only declarations (instants wait for the reaction
step; `ui-reach` pins it). `judge.moves` lists a non-swinging piece's ability once (`"gp"+uid`). The event voice speaks only when
both seats see the source. The AI still reads `pend.total` for incoming (H-item, M11). The classic board stamps printed hand costs.

**State:** live = **v7.39** on main (docs trim d3b4c6c on top, no code change); function v226 stamped; WIRE_V 53, DATA_VER sage-v19.
Last gate (v7.39): npm test 4893 / fail 0 / skipped 5 · scenes 107/0 · fairness clean · chaos 0 findings · ui-drive PASS (Chromium
+ WebKit). This thread: `npm run quick` 4621 / fail 0 / skipped 5. **Ship:** `git push origin <sha>:main`; `node tools/supabase-deploy.js
--dry-run` then for real; commit DEPLOYED.json; `node tools/supabase-bundle.js --check`; `node tools/livecheck.js`.
Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0 @babel/standalone@7.23.5 peerjs@1.5.4
@supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat
htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.

**OPEN ITEMS (carried; pick up only where M7 touches the same code):** **S** the referee trusts a sent board's legality
(`build.boardFor` in `buildMatch` for hero seats); a sideboard edit after a networked lobby sent its board applies next game; the
simultaneous KO (CR 4.5.4a); C4's form strip (Q19); a room page reload. **UI** sideboard screen has no mockup/drive; the phone's BACK
gesture on flow screens; a play.html livecheck; Gravy's allies overlap the "Action phase" pill at 375x548; the chooser hides on a mat
page but a selection survives a pan; the soak pay sheet's cancel reads "Cancel the play"; an effect beat's gear flies to the chain
rect; seven heroes' turn-start abilities refused (only fai, lyath driven); REVIEW-4 #3 #5–#8 #11; the trainer's phantasm-pop path.
**H** the coach loses slow attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** crescendo README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear
strip; sudden death when both clocks < 30 s (M16, back burner).
