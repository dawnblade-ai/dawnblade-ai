# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9x8CSqSq49yc6Q3WkZF, 2026-12-03, at v7.32 — PLANNING ONLY, nothing shipped)

**PHASE: THE TESTER'S FIRST WEEK — 21 open reports (J8–J28), all v7.32 play.html.** The user said: don't take reports at face
value. This session triaged by replay + engine reads (no code changed, NO REPORT MARKED — mark them as you fix). Credits are
short this week: work in the ORDER below, one release per bundle, inline (no worker teams). Triage recipe as before:
`node tools/reports.js show|replay J<n>`; to locate a card after a replay, `tools/reports.js` exports `replay(rep).state`.

**ORDER (verdict · evidence · plan):**
1. **J22 + J27 — ENGINE BUG, CONFIRMED.** A phantasm pop leaves the declared HAND blocker in hand (J22: Savage Feast uid 16;
   J27: Fyendal's Fighting Spirit uid 5 — both replay to `hand`). Cause: judge holds declared hand blockers ON `blockH` while
   they stay in `hand` until `strike` files them; `afterDefenders`' fizzle branch calls `closeChain`, which clears
   `blockH/blockG/blockRx` WITHOUT filing them. Fix in the one body: on a pop, file the wall to the graveyard (as `strike`
   does), and run the declared GEAR's close-of-chain wear (blade break / battleworn / temper — check which `strike` applies) —
   CR 7.7 close: chain cards go to the graveyard. Grep the trainer for the same hole. Drill: pop with a 6-power hand blocker +
   a gear blocker; sabotage = revert. Mark J22, J27 fixed.
2. **J28 — ENGINE GAP, CONFIRMED.** `effects.js` `foeBanish` (≈l.1840) takes `hand.slice(-v)` — the victim never chooses
   ("they banish a card from their hand" = the victim's choice). Same shape in the `foeDiscard` family (≈l.1807) and
   `foeDiscardUnlessReveal`'s fallback: read each card's text — "at random" stays random, otherwise queue a `pick` prompt
   addressed to the FOE seat (AI answers by policy; dummy/self-play keep a deterministic default). Audit every pool card on
   these ops (`npm run audit`). Then `npm run fairness` + chaos. J28's second half ("card previews ended up behind the graveyard
   window") is a z-order screen bug — drive it.
3. **J23 — ENGINE/SCREEN GAP, LIKELY.** Arcane Barrier (Nullrune) payment: the person answered the soak prompt, then the
   engine auto-pitched Bare Fangs. The pitch must be the person's (the same pay sheet as a card's cost). Find the barrier's
   payment path (`wardValue`/soak in effects) and route it through `pending` pay when the seat is asked.
4. **J25 — SCREEN BUG, CONFIRMED.** `ui/card.js` stamps cost TL / pitch TR; a printed FaB card has PITCH top-left, COST
   top-right. Swap (and the mockup the drives pin it to).
5. **J24 + J13 — SCREEN.** J24: the engine DOES add Blade Beckoner's +1 vs a weapon (J16's feed: "Gauntlets 2"); the mat shows
   the printed value until resolution. Stamp declared blockers through `E.defendValue`. J13: declared hand blockers stay in
   `hand` until the damage step (item 1), so the fan still shows them — hide `blockH` uids from the person's fan / show them in
   the arena at declaration.
6. **Pass / no-block UX — J9, J26 (+ old NEXT 2).** J26: "No blocks" wants a two-tap confirm in red. J9: Pass in the
   resolution step should read "Break the chain" (purple, two-tap) when a play could be made. One rule for all three: the
   two-tap warning shows exactly when the judge has a legal non-pass play for the seat. Drive both engines.
7. **Smaller screen items:** J10 pitch-order Done → bottom (thumb reach); J12 inspect flashes and vanishes + the JUDGE!! text
   box goes off-screen with the iOS keyboard (visualViewport); J15 "hit for…" wrong in damage/resolution step (replay J15 on
   the page first — screen or announcer?); J14 show threatened damage on the life bars (preview, not a change); J19 attacking
   allies is undiscoverable (a target chooser hint when the foe has an ally).
8. **Announcer — J11, J21.** Say triggered card text: J11 a trigger that deals 2 arcane, J21 Strongest Survive's reveal.
   `engine/announce.js` `say` — feed lines exist; the announcer needs to pick them up.
9. **No fix — mark after a 2-minute check:** J18/J20 Swabbie's 7 (the tester retracted it: wontfix "as printed"). J16
   Boltyn/Raydn twice: Flurry ("you may attack with the weapon twice this turn") popped THAT turn and Boltyn's hero power
   granted go again — legal; confirm where Raydn's +4 counters come from, then wontfix with the reason in the triage words.
10. **FEATURE ASKS — RULED (user, 2026-12-03), plan only, build after the bug ORDER:**
   **J8 RULING:** sideboarding IS available at the Daily (retire `loadout=default` there). Saved presets per matchup AND turn
   order + a recommended board per matchup/turn order are "very important". Plan: recommended boards are PRECOMPUTED offline
   by a self-play search tool into a data file (17x16x2 cells), never on the phone; rerun after every re-pin like silver-age.js.
   **J17 RULING (ranked HERO DRAFT):** flip winner chooses EITHER draft order OR turn order (loser gets the other). Draft:
   G ban, P ban, G ban, P ban, G pick, P pick, G pick, P pick, G pick, P pick (4 bans, 3 picks each). Then each player has
   10 s to SECRETLY choose 1 of their 3. Reveal → turn order decided (by whoever holds it) → sideboarding. Still open: the
   10 s timeout default, best-of (counterpicks between games?), a sideboard timer, ranked vs people only or vs the AI too
   (needs a draft policy), and J17's "name yourself" half.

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
