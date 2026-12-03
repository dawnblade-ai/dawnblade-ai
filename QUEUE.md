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
10. **FEATURE ASKS — RULED (user, 2026-12-03), plan only; build after the bug ORDER, in this order:**
   **(a) MATCHUP ANALYSIS first** (RULING: before any sideboard brute force). A tool runs the 17x17 grid both turn orders at
   several seeds and reports per cell: win rate + WHY (damage by kind incl. arcane, reactions played/denied, block over/under,
   pitch-starved turns, cards left unplayed). Tells pilot weakness from deck weakness. Cost: one ladder per seed.
   **(b) AI ROUND — play around counters** (each SPX-gated, A/B per CLAUDE.md): ① OVER-BLOCK to deny a likely reaction
   (Sharp runs ONE determinization, `SPXLA_K`=1, so it barely models hidden reactions: sample the foe's hand from the public
   precon list minus seen cards); ② the attacker WITHHOLDS a planned reaction once the block already beats it (save the card);
   ③ vs ARCANE (Nullrune/Arcane Barrier): hold blues to pitch for the barrier, trading offense for it (a pitch-reserve read
   from `arcaneOf`); ④ new `CALL_WHY` keys for each so "<Hero>'s call" teaches them.
   **(c) RECOMMENDED BOARDS** (J8): precomputed offline into a data file, 17x16x2 cells, by the improved pilot; deck size is a
   variable, prefer cutting to the 40 minimum (consistency). Sideboarding IS on at the Daily; presets per matchup+turn order.
   **(d) RANKED DRAFT (J17):** flip winner takes draft order OR turn order. G ban, P ban, G ban, P ban, then G/P picks x3.
   10 s secret choice of 1 of 3 (timeout = the player's MOST-PLAYED hero among the three) → reveal → turn order → 1 MIN
   sideboard. BEST OF 1. PEOPLE ONLY (no AI draft). MIRROR RULE (user, 2026-12-03): each player may make ONE mirror pick (picking
   a hero the foe already holds), so mirrors exist but either player can dodge one at the secret choice.
   **(e) IDENTITY (J17 "name yourself"):** secret player id made at a raw first visit, held + backed up LOCALLY by the player
   (export/import). Sent ONLY at a ranked result, to the server (never over PeerJS to the foe); server stores a HASH. Display
   name any text ≤ 24 chars, changeable anytime, sent with each Elo update (server updates it if changed). No dupe/profanity
   policing (community honor); ONLY guard injection: text-only rendering everywhere, server strips control chars + checks length.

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
