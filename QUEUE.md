# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (ALPHA CHAPTER, HANDOFF 2 — CEO session_013xG9xBsEnZP9S9tGQbkH6V, 2026-12-04, at v7.34)

**PHASE: ALPHA (user, 2026-12-03) — the first public release.** The chapter plan is **`ALPHA-TIMELINE.md`** (this branch):
M1–M18; cut every handoff from it and tick milestones as they ship. Specs are now ON MAIN: `docs/ALPHA.md` (the what) and
`SERVER-LEAN.md` (ranked server), both listed in CLAUDE.md.

**EVERY SESSION FIRST:** `node tools/reports.js` — the user plays one hero at a time; new reports beat milestones. Inbox at
this handoff: 14 new (J8–J15, J17, J19, J21, J24–J26), all already planned into M2–M8 below (J11/J21 shipped in v7.34 —
mark them fixed once the user confirms the beats read well, or now if you drive them). Credits are short: inline, one release
per milestone, full gate per CLAUDE.md.

**SHIPPED THIS THREAD (both live; the function redeployed and stamped for each):**
- **v7.33 = M1 ✅** J22+J27 phantasm pop files its wall (`effects.fileWall`, judge + trainer); J28 "they banish a card from
  their hand" / Strongest Survive's failed escape = the victim's pick sheet (AI / dummy answer the back of the hand: ladder
  unchanged); J23 a person's arcane barrier opens the ordinary pay sheet (`judge.soakOwed`, `pending {kind:"pay",
  from:"prompt"}`, WIRE_V 52 → 53; only `askPitch` seats — AI keeps auto-pitch). Docs merged. Inbox marked: J22 J27 J28 J23
  fixed; J16 J18 J20 wontfix. Gate: npm test 4855/0/5, scenes 107/0, fairness clean, chaos 289 games clean, livecheck ALL PASS.
- **v7.34 = M2 ✅** every effect announced: `announce.js` line kind `effect` (the step's new feed lines in the effect voice
  `<card>: …`, one per source, `feedTo` respected, `QUIET` names bookkeeping shapes, `effectVoice` rejects narrated
  sentences); `announce-view.js` kind `effect` (glimpse + wrapping `.an-slab.fx`, glyphs as words); holds 1500 → 1900 /
  own 560 → 750 / linger 1000 → 1200; beats carry `ready` (art decode, cap 250 → 600); `session.preloadArt` at every deal.
  CENSUS drill in test/announce.test.js. Gate: npm test 4858/0/5; ui-drive PLAY (Chromium) — see CHANGELOG; custom drive at
  393x852 over 3 matchups (slabs 1–2 lines, no h-scroll, 0 errors).

**THIS HANDOFF = M3, then M4 (then M5 if room):**
- **M3 — allies targetable (J19).** Today `ui/table.js` `withTarget` sends every attack at `J.targets(...)[0]` (the hero)
  silently. Plan: when `J.targets(state, 1-me, null).length >= 2` and the selection is an attack (hand attack, weapon swing,
  arena attack — `withTarget`'s own test), the model carries `targets` (hero + each ally, names from the view) and a chip row
  in the thumb zone above the primary ("Target: Hero · <Ally>"), `ui.tgt` (reset on a new selection); the primary reads
  "Attack <ally>" when an ally is chosen; `withTarget` uses `T[ui.tgt]`. An ally attack can't be blocked (CR 7.3.2a) — say
  it in the chip's hint. Both engines (Chromium + WebKit) at 393x660 and 375x548; every chip ≥ 44 px. Classic board has no
  attack targets (trainer) — leave it. Drill: the model offers the chips only with an ally; the chosen target rides on the
  action (`judge.targetSpec`).
- **M4 — channel buttons** (hold-to-fire; replaces J9/J26's two-tap plan): ALPHA-TIMELINE M4 has every duration
  (pass 2 s with a play / 0.5 s without; No blocks 2 s with a block available; play / confirm blocks / confirm a payment 1 s;
  enter a match or queue 2 s; card preview = 1 s hold, a tap anywhere closes — fixes J12). One reader: does `judge.legal`
  hold a non-pass play. This touches the purple two-tap `careful` primary (ui/table.js) — it is replaced, not stacked.
- **M5 — board polish** (list in ALPHA-TIMELINE; J25 pitch TL / cost TR is a one-line swap in `ui/card.js` + its mockup).
Then: M6 sweep → M7 menus/identity/THE FIELD → M8 sideboards → M9 branding + PUBLIC ALPHA.

**Follow-ups found this thread (small, ride along):** the soak pay sheet's cancel item still reads "Cancel the play"
(`ui/panels.js` labelOf has no pending); an effect beat's card flies to the chain rect on leave (fine for cards, odd for
gear — consider fading in place); `QUIET` is a judgement list — if the tester finds effect beats noisy, extend it there
(the census keeps it honest); the trainer's phantasm-pop path is unreachable with the dummy (no 6-power card) but now
files its wall too, undrilled.

**Open, ask when reached:** sudden death when both clocks < 30 s (M16, back burner).

**State:** live = **v7.34** on `main`; function v7.34 stamped (see DEPLOYED.json). WIRE_V 53, DATA_VER sage-v19, 17 heroes.
**WORKERS: NONE.** Page deps: `npm install --prefix $SP/pagedeps --save-exact react@18.2.0 react-dom@18.2.0
@babel/standalone@7.23.5 peerjs@1.5.4 @supabase/supabase-js@2.115.0 @fontsource/big-shoulders-display @fontsource/spline-sans
@fontsource/spline-sans-mono @fontsource/caveat htm@3.1.1`, then `PAGE_DEPS=$SP/pagedeps NODE_PATH=/opt/node22/lib/node_modules`.
WebKit: `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-webkit node /opt/node22/lib/node_modules/playwright/cli.js install webkit`.

**OPEN ITEMS (carried):** **S** the referee trusts a sent board's legality (`build.boardFor` could run in `buildMatch` for hero
seats); a sideboard edit made while a networked lobby already sent its board applies from the next game. **UI** the sideboard
screen has no mockup / box-match drive; an AI FOE's hero ability in the glimpse is not driven; seven heroes' abilities are
refused at turn start (only fai and lyath had their paying face driven); the AI's call line for a hand ability reads "Discard X
to use its ability" even when the cost discards ANOTHER card (Rally); REVIEW-4 #3 #5–#8 #11; the phone's BACK gesture on flow
screens; a play.html livecheck. **S** the simultaneous KO (CR 4.5.4a), C4's form strip (Q19), the "judge noticed" positive
case, a room page reload, the arena ally badge on the real page; **H** the coach loses slow attrition games to the Dummy; the AI
tick's worst ~400 ms at 4x.

**NEEDS A RULING (defaults standing):** README Q1–Q28, SCREENS-CIRCUIT.md Q1–Q20, REVIEW-3 #5–#6, REVIEW-4 #5's gear strip.

**How to run the shop:** QUEUE-ARCHIVE.md, top. This thread worked inline (two releases, no workers). Gotchas: run the full
`npm test` in the background (~35 min) and keep the tree still while it runs (a mid-run edit mixes releases); the ui-director
drills pin MOTION.md's numbers — a timing change edits both; `tools/ui-drive.js --only play` is the cheap page check.
