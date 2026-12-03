# QUEUE — the CEO handoff and the open work list

**Keep this file SHORT (under ~80 lines).** Superseded handoffs, the v1–v4 item lists, the old ORDER and the
answered NEEDS-A-RULING notes are in `QUEUE-ARCHIVE.md` on this branch (grep it, don't read it). History lives in
CHANGELOG.md (v6.30 on; older in `docs/archive/CHANGELOG-to-v6.29.md`) and LESSONS.md on main.

## HANDOFF — START HERE (CEO session_013xG9xCDMFwjRCin8NTw4vn, 2026-12-03, at v7.32 — PLANNING ONLY, nothing shipped)

**PHASE: ALPHA (user, 2026-12-03) — the first release open to the public.** The spec is **`docs/ALPHA.md`**; the server
plan is **`SERVER-LEAN.md`** (both on branch `claude/ceo-hero-draft-sideboarding-pfxewt`, not yet on main: merge them with
the first release). The tester plays one hero at a time: **`node tools/reports.js` first, every session** — reports beat
features. The J8–J28 triage evidence + fix plans: QUEUE-ARCHIVE.md, newest PREVIOUS section (items 1–9). Credits are short:
one release per bundle, inline.

**ORDER (one release each, top down):**
1. **Engine bugs:** J22+J27 (chain pop leaves the hand blocker in hand), J28 (the victim chooses what they banish or
   discard), J23 (Arcane Barrier pitch is the person's). Mark each report fixed.
2. **ANNOUNCEMENTS — the cycle's biggest QoL** (ALPHA §0): every effect announced (J11, J21), longer holds, a hold starts
   once its card image has decoded, preload both decks' images at match start.
3. **Allies can be targeted** (J19).
4. **Channel buttons + 1 s card preview** (ALPHA §1). Replaces J9/J26's two-tap plan; fixes J12's inspect.
5. **Board:** threatened damage in red on the health bar (J14), hand reorder arrows, opponent hand lag, J25 card corners,
   J24 live block values, J13 blockers leave the fan, J10 pitch Done in the thumb zone, J15 "hit for", J28's preview z-order.
6. **THE SWEEP** (ALPHA §8): each of this cycle's bug kinds → find its cousins + a drill that keeps the kind out.
7. **Menus + identity + single player** (ALPHA §3, §4): public ID + name → Single | Multiplayer; Back never at the top;
   every hero portrait on one screen; THE FIELD (the Road retires into it: campaign grid now, career multiplayer later).
8. **Sideboards** (ALPHA §6): presets per matchup x turn order, the sideboard guide (notes), on at the Daily (J8).
9. **Alpha branding** (ALPHA §7) + the fan-made notice. Then the PUBLIC ALPHA release.
10. **Then:** matchup analysis → AI counter-play round → recommended boards (item list below) → the lean server, the
   ranked clock (ALPHA §2), the ranked draft and tournament (SERVER-LEAN.md) → multiplayer alpha.
Wontfix after a 2-minute check: J18/J20 (retracted), J16 (legal; confirm Raydn's counters' source).

**AI + BOARDS PLAN (RULED 2026-12-03):** (a) MATCHUP ANALYSIS first: the 17x17 grid, both turn orders, several seeds;
per cell the win rate + WHY (damage by kind incl. arcane, reactions played/denied, over/under-blocks, pitch-starved turns,
cards unplayed). (b) AI ROUND, each SPX-gated + A/B'd: over-block to deny a likely reaction (Sharp runs ONE determinization,
`SPXLA_K`=1; sample the foe's hand from the public list minus seen cards); withhold a reaction once the block beats it;
vs arcane hold blues for Nullrune/Arcane Barrier; a `CALL_WHY` key for each. (c) RECOMMENDED BOARDS precomputed offline
into a data file by the improved pilot; deck size is a variable, lean to the 40 minimum.

**ANSWERED 2026-12-03 (in ALPHA.md):** clock 0:00 = loss (sudden death when both < 30 s: undesigned; the clock is on the
back burner); campaign = one big scrollable grid, heroes down / foes across, each box split first/second with W–L, a half
green at its first win; channel times approved + 2 s to enter a match or the queue, plain taps for harmless menus.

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
