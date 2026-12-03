# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 1 — CEO session_013xG9xCDMFwjRCin8NTw4vn, 2026-12-03, at v7.32, nothing shipped)

**PHASE: ALPHA (user, 2026-12-03) — the first release open to the public.** The chapter plan is **`ALPHA-TIMELINE.md`** (this
branch): milestones M1–M18 in three parts (single player alpha → AI round → multiplayer alpha) + this thread's rulings log.
**Cut every future handoff from it** and tick milestones there as they ship. Specs: `docs/ALPHA.md` + `SERVER-LEAN.md` on
branch `claude/ceo-hero-draft-sideboarding-pfxewt` (`git show origin/claude/ceo-hero-draft-sideboarding-pfxewt:docs/ALPHA.md`).

**EVERY SESSION FIRST:** `node tools/reports.js` — the user is playing one hero at a time; new reports beat milestones.
Credits are short: inline, one release per milestone, full gate per CLAUDE.md.

**THIS HANDOFF = M1, then M2 (then M3 if room):**
- **M1 — engine bugs (one release):** J22+J27, J28, J23. The verdict, evidence and fix plan for each are in QUEUE-ARCHIVE.md,
  the PREVIOUS section archived 2026-12-03 (its items 1–3). In the same release: **merge `docs/ALPHA.md` and `SERVER-LEAN.md`
  into main** (`git checkout origin/claude/ceo-hero-draft-sideboarding-pfxewt -- docs/ALPHA.md SERVER-LEAN.md
  ROADMAP-MULTIPLAYER.md`), add both to CLAUDE.md's reference list, mark the reports fixed. Also mark J18/J20/J16 wontfix
  after the 2-minute check.
- **M2 — announcements (the user's #1 QoL):** every effect announced (J11, J21; a census drill: every feed line kind has a
  beat), holds a little longer (`ui/director.js`: the foe-play hold is 1500 ms today), a hold starts once its card image has
  decoded (capped), preload both decks' images at match start. Drive it on the phone-size page.
- **M3 — allies targetable (J19).**
Then the next handoff: M4 channel buttons → M5 board polish → M6 sweep → M7 menus/identity/THE FIELD → M8 sideboards →
M9 branding + PUBLIC ALPHA.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.32** on `main`; function v7.32 stamped. WIRE_V 52, DATA_VER sage-v19, 17 heroes. **WORKERS: NONE.**
Gate and tooling notes for v7.32: QUEUE-ARCHIVE.md's newest section. Still open from it (after the ORDER): REVIEW-4 #3 #5–#8
#11, the phone's BACK gesture leaving play.html, a play.html livecheck, Q18's classic-only features if asked.

**OPEN ITEMS:** **S** the referee trusts a sent board's legality (`lobby.js` checks shape only; `build.boardFor` could run in
`buildMatch` for hero seats — safe now that it is order-robust); a sideboard edit made while a networked lobby already sent
its board applies from the next game. **UI** the sideboard screen has no mockup / box-match drive yet (driven by hand: 393x660
Chromium, 375x548 WebKit, every control ≥ 44 px, no h-scroll); an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are refused at turn
start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X to use its
ability" even when the cost discards ANOTHER card (Rally); a pitch-order setting ("always keep the pitched order") if the
tester finds the end-of-turn sheet noisy (ask first). **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the
"judge noticed" positive case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow
attrition games to the Dummy; the AI tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. Sonnet teams in worktrees; gate in a CLEAN `git worktree` of the release
commit; run the full `npm test` before merging. This session worked inline (three items, no workers). Gotcha: the full
ui-drive takes ~45 min for both engines; a section that ends a turn must answer (or skip, `pitch=0`) the pitch sheet.
