# ALPHA TIMELINE — the chapter plan (CEO session_013xG9xCDMFwjRCin8NTw4vn, 2026-12-03, at v7.32)

**What this is:** the whole Alpha chapter as ordered milestones, so every future CEO thread can cut its handoff from it.
Each new handoff = the next unfinished milestone(s) + new tester reports. Tick a milestone (✅ + version) when it ships;
never delete one (a finished row shrinks to one line; its detail is in CHANGELOG.md). Specs on main: **`docs/ALPHA.md`**
(the what) and **`SERVER-LEAN.md`** (the server). Bug evidence for J8–J28: QUEUE-ARCHIVE.md (grep "J2[0-9]").

**Standing rules for the whole chapter:** tester reports first, every session (`node tools/reports.js`; the user plays one
hero at a time). One release per milestone; inline work while credits are short. Thumb-first: menus fast, Back never at
the top, primary controls in the bottom thumb zone. Gate per CLAUDE.md (npm test fail 0 / skipped 5, scenes, fairness,
chaos; play + Sharp p95 for AI changes; page drives at 393x852 for screens).

## PART 1 — SINGLE PLAYER ALPHA (ship to the public at the end of M9)

| # | milestone | contents (spec) | depends on |
|---|---|---|---|
| M1 | **Engine bugs** ✅ v7.33 | J22+J27 phantasm pop, J28 the victim picks, J23 Arcane Barrier pitch; ALPHA.md + SERVER-LEAN.md merged | — |
| M2 | **Announcements** ✅ v7.34 | every effect announced (J11, J21), longer holds, image decode + preload | M1 |
| M3 | **Allies targetable** ✅ v7.35 | J19 target chooser, both engines | — |
| M4 | **Channel buttons** ✅ v7.36 | hold-to-fire times (see RULINGS LOG); 1 s preview hold (J12) | M2 |
| M5 | **Board polish** ✅ v7.37 + v7.38 | J14 J13 J24 J25 J15 J10(pitch) J28 J12 J30 J31, hand reorder, foe hand lag | M1 |
| M6 | **The sweep** ✅ v7.39 | ALPHA §8 rows + their drills (ui-reach, takecensus, handNow, event voice); J10 thumb row → M7 | M1–M5 |
| M7 | **Menus + identity + THE FIELD** (3 releases: M7a split + thumb zone ✅ v7.40, M7b identity + select ✅ v7.42 (server name rule → M14), M7c THE FIELD ✅ v7.43) | opening: title → public player ID + display name (≤ 24, text-only) → Single \| Multiplayer; secret id made at a raw first visit + local backup (export/import); Smash-style matchup select, every portrait on one screen (your hero, then the foe, campaign marks on portraits); you choose turn order in single player; pre-match record (W–L this matchup, both turn orders); "Start random unbeaten campaign match"; THE FIELD replaces the Road: one scrollable grid, your heroes down / foes across, mirrors included, each box split first/second with W–L, a half green at its first win, all green = campaign cleared; built over ANY receipts (career multiplayer reuses it) (ALPHA §3, §4) | M4 (channels on Enter) |
| M8 | **Sideboards** ✅ v7.44 | on at the Daily (retire `loadout=default`, J8); presets per matchup x turn order; the sideboard guide (notes written after a game, shown before the next); recommended-board slot left empty until M12 (ALPHA §6) | M7 |
| M9 | **Alpha branding + PUBLIC ALPHA** ✅ v7.45 (announcing = the user's call: drafts in docs/ALPHA-ANNOUNCE.md) | ALPHA mark on the title, `ALPHA v7.xx` badge everywhere the same, fan-made non-profit notice (not affiliated with LSS); a last full gate + livecheck; announce the public alpha (ALPHA §7) | M1–M8 |

Wontfix after a 2-minute check (any milestone): J18/J20 (retracted, "as printed"); J16 (legal; confirm Raydn's counters).
Carried open items (QUEUE.md "OPEN ITEMS") ride along where they touch the same code.

## PART 2 — THE AI ROUND (after the public alpha; feeds better boards and a stronger campaign)

| # | milestone | contents | depends on |
|---|---|---|---|
| M10 | **Matchup analysis** ✅ v7.48 (`tools/matchups.js`, `MATCHUPS.md`; first fix SPXLETHAL) | a tool: the full hero grid, both turn orders, several seeds; per cell the win rate + WHY (damage by kind incl. arcane, reactions played/denied, over/under-blocks, pitch-starved turns, unplayed cards); separates pilot weakness from deck weakness. RULING: before any sideboard brute force | M9 |
| M11 | **AI counter-play** ✅ closed handoff 23 (idle-card leads were DECK-shaped: `tools/gate-census.js`, `tools/card-fate.js`; shipped: SPXLETHAL v7.48, SPXRXPLAN v7.49, SPXRXLIVE v7.50, SPXREACH v7.51, SPXPUMPREAD v7.52, SPXPUMPSHORT v7.53, SPXDAGGER v7.54; arcane item and the over-block parked by census — QUEUE.md handoffs 18–20) | each SPX-gated, A/B'd, then the ladder: over-block to deny a likely reaction (Sharp has ONE determinization, `SPXLA_K`=1: sample the foe's hand from the public list minus seen cards); withhold a planned reaction once the block beats it; vs arcane hold blues for Nullrune/Arcane Barrier, trading offense; a `CALL_WHY` key per trick | M10 |
| M12 | **Recommended boards** 🟡 pipeline + UI slot v7.55; v7.56 the one-copy screen (`boards.js --screen`) found the FIRST board (Azalea: -1 Memorial Ground, -1 Spire Sniping); v7.57 the SECOND (Fai: -1 Arcane Polarity (1)); v7.58 the THIRD (Briar: -1 Arcane Polarity (1), -1 Cloud Cover (1)) and every hero screened, 14 printed — next: per-turn-order check, then ✅ (QUEUE.md handoff 27) | precomputed OFFLINE by the improved pilot into a static data file (every hero x foe x turn order), deck size a variable leaning to the 40 minimum; rerun after every re-pin; fills M8's slot | M11 |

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
