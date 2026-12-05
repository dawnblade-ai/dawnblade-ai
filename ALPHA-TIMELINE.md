# ALPHA TIMELINE — the chapter plan (CEO session_013xG9xCDMFwjRCin8NTw4vn, 2026-12-03, at v7.32)

**What this is:** the whole Alpha chapter as ordered milestones, so every future CEO thread can cut its handoff from it.
Each new handoff = the next unfinished milestone(s) + new tester reports. Tick a milestone (✅ + version) when it ships;
never delete one. Specs: **`docs/ALPHA.md`** (the what) and **`SERVER-LEAN.md`** (the server), both on branch
`claude/ceo-hero-draft-sideboarding-pfxewt` until M1 merges them to main
(`git show origin/claude/ceo-hero-draft-sideboarding-pfxewt:docs/ALPHA.md`). Bug evidence for J8–J28: QUEUE-ARCHIVE.md,
the PREVIOUS section archived 2026-12-03 (items 1–9 = verdict, evidence, fix plan per report).

**Standing rules for the whole chapter:** tester reports first, every session (`node tools/reports.js`; the user plays one
hero at a time). One release per milestone; inline work while credits are short. Thumb-first: menus fast, Back never at
the top, primary controls in the bottom thumb zone. Gate per CLAUDE.md (npm test fail 0 / skipped 5, scenes, fairness,
chaos; play + Sharp p95 for AI changes; page drives at 393x852 for screens).

## PART 1 — SINGLE PLAYER ALPHA (ship to the public at the end of M9)

| # | milestone | contents (spec) | depends on |
|---|---|---|---|
| M1 | **Engine bugs** ✅ v7.33 | J22+J27 phantasm pop leaves the hand blocker in hand (file it + gear wear, one body, grep the trainer); J28 the victim picks what they banish/discard ("at random" stays random); J23 Arcane Barrier's pitch is the person's (pending pay). Merge `docs/ALPHA.md` + `SERVER-LEAN.md` to main in this release. | — |
| M2 | **Announcements** (the cycle's #1 QoL) ✅ v7.34 | every card effect announced as it happens (J11 triggers, J21 reveals; a census: every feed line kind has a beat); holds a little longer; a hold starts when its image has decoded (capped); preload both decks' images at match start (ALPHA §0) | M1 |
| M3 | **Allies targetable** ✅ v7.35 | J19: a visible target chooser when the foe has an ally, both engines | — |
| M4 | **Channel buttons** ✅ v7.36 | hold-to-fire charge: pass 2 s with a play / 0.5 s without; No blocks 2 s with a block available; a play (incl. attack) / confirm blocks / confirm a payment 1 s (user 2026-12-04); enter a match or the queue 2 s; harmless menus = taps; card preview = 1 s hold, a tap anywhere closes (fixes J12). One reader: does `judge.legal` hold a non-pass play. Replaces the J9/J26 two-tap plan (ALPHA §1) | M2 |
| M5 | **Board polish** ✅ v7.37 + v7.38 (J25 J15 J10; J14 J13 J24 reorder hand-lag JUDGE-keyboard + J30 J31; every answer 1 s) | threatened damage red on the health bar (J14); hand reorder arrows over the selected card; opponent hand lag; J25 pitch TL / cost TR; J24 live block values (`defendValue`); J13 declared blockers leave the fan; J10 pitch Done to the thumb zone; J15 "hit for"; J28 preview z-order; J12 JUDGE!! box vs the iOS keyboard (ALPHA §5) | M1 |
| M6 | **The sweep** ✅ v7.39 (every row but J10, which folds into M7's flow redraw) | each bug kind of M1–M5 → its cousins + a drill that keeps the kind out (ALPHA §8 table: chain close, foe choice, auto-pitch, printed vs live values, unreachable legal moves, stale board, thumb reach, unannounced effects) | M1–M5 |
| M7 | **Menus + identity + THE FIELD** | opening: title → public player ID + display name (≤ 24, text-only) → Single \| Multiplayer; secret id made at a raw first visit + local backup (export/import); Smash-style matchup select, every portrait on one screen (your hero, then the foe, campaign marks on portraits); you choose turn order in single player; pre-match record (W–L this matchup, both turn orders); "Start random unbeaten campaign match"; THE FIELD replaces the Road: one scrollable grid, your heroes down / foes across, mirrors included, each box split first/second with W–L, a half green at its first win, all green = campaign cleared; built over ANY receipts (career multiplayer reuses it) (ALPHA §3, §4) | M4 (channels on Enter) |
| M8 | **Sideboards** | on at the Daily (retire `loadout=default`, J8); presets per matchup x turn order; the sideboard guide (notes written after a game, shown before the next); recommended-board slot left empty until M12 (ALPHA §6) | M7 |
| M9 | **Alpha branding + PUBLIC ALPHA** | ALPHA mark on the title, `ALPHA v7.xx` badge everywhere the same, fan-made non-profit notice (not affiliated with LSS); a last full gate + livecheck; announce the public alpha (ALPHA §7) | M1–M8 |

Wontfix after a 2-minute check (any milestone): J18/J20 (retracted, "as printed"); J16 (legal; confirm Raydn's counters).
Carried open items (QUEUE.md "OPEN ITEMS") ride along where they touch the same code.

## PART 2 — THE AI ROUND (after the public alpha; feeds better boards and a stronger campaign)

| # | milestone | contents | depends on |
|---|---|---|---|
| M10 | **Matchup analysis** | a tool: the full hero grid, both turn orders, several seeds; per cell the win rate + WHY (damage by kind incl. arcane, reactions played/denied, over/under-blocks, pitch-starved turns, unplayed cards); separates pilot weakness from deck weakness. RULING: before any sideboard brute force | M9 |
| M11 | **AI counter-play** | each SPX-gated, A/B'd, then the ladder: over-block to deny a likely reaction (Sharp has ONE determinization, `SPXLA_K`=1: sample the foe's hand from the public list minus seen cards); withhold a planned reaction once the block beats it; vs arcane hold blues for Nullrune/Arcane Barrier, trading offense; a `CALL_WHY` key per trick | M10 |
| M12 | **Recommended boards** | precomputed OFFLINE by the improved pilot into a static data file (every hero x foe x turn order), deck size a variable leaning to the 40 minimum; rerun after every re-pin; fills M8's slot | M11 |

## PART 3 — MULTIPLAYER ALPHA (lean server, people only)

| # | milestone | contents (SERVER-LEAN.md) | depends on |
|---|---|---|---|
| M13 | **Lean protocol** | commit-play-reveal-audit: each seat shuffles its own deck, commits a hash; the foe's hidden zones are opaque uids in the reducer (the big engine job; HIDDEN-HANDS.md, `view.js`); end-of-game seed reveal + replay + `wire.hash`; server = match, record (seed + log, < 1 KB), replay only on dispute or spot check; non-reveal = forfeit; the per-action referee becomes the dispute replayer | M9 |
| M14 | **Identity on the server + Elo** | secret id sent ONLY with a ranked result, server stores its hash; name updated on each Elo update; parameterized queries, control chars stripped, 24 enforced; ONE unified Elo (1v1 + tournament) | M13 |
| M15 | **Ranked 1v1 draft** | flip winner takes draft order OR turn order (RPS retired); G ban, P ban, G ban, P ban, then G/P picks x3; one mirror pick each; 10 s secret 1-of-3 (timeout = your most-played of the three) → reveal → turn order → 1 min sideboard; Bo1; draft steps relayed + timestamped by the server | M14, M8 |
| M16 | **The ranked clock** | 15 min each while holding priority; `15:15` between the health bars (minutes, seconds in the last minute); the priority side flashes redder each second; 0:00 = loss for whoever ran out first; SUDDEN DEATH when both < 30 s (TO DESIGN, ask the user); times ride in the log (ALPHA §2) — back burner until single player is perfected | M15 |
| M17 | **Tournament mode** | 4 or 8 players, single elimination, 2–3 Bo1 rounds; group draft, simple random order, 30 s per pick, 1 optional ban each, round 1 = 2 picks, final = 1, no mirror limit; secret choice then the whole bracket revealed at once | M15, M16 |
| M18 | **Career Field** | THE FIELD over ranked receipts (the M7 component, a second data set) | M14 |

## RULINGS LOG (this thread, all user 2026-12-03)
Sideboarding at the Daily · presets per matchup + turn order, recommendations "very important" · matchup analysis + AI round
before board brute force · over-block / withhold-reaction / hold-blues-vs-arcane / cut to 40 · ranked draft order as M15 ·
timeout = most-played · Bo1 · 1 min sideboard · ranked = people only · secret id + public id + 24-char name, community honor,
guard only injection · one mirror pick · announcer longer + all effects · lean server (SERVER-LEAN.md) · tournament as M17 ·
RPS retired · one unified Elo · channel buttons + times (a play / confirm blocks / confirm a payment = 1 s, 2026-12-04; every prompt-sheet answer + Concede ≥ 1 s, 2026-12-04) · 15:15 clock, 0:00 loss, sudden death < 30 s both, back burner ·
opening flow · campaign = every matchup x turn order, you choose order · hero select on one screen · hand reorder arrows ·
threatened damage red · sideboard guide notes · 1 s preview hold · thumb-first menus · ALPHA phase, public, branding ·
mirrors on the Field · pre-match record · random unbeaten match button · Smash-style select · the Road retires into THE FIELD.
