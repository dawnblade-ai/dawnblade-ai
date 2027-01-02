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
| M12 | **Recommended boards** ✅ handoff 28 — pipeline + UI slot v7.55; one-copy screen (`boards.js --screen`) v7.56; boards for Azalea (v7.56), Fai (v7.57), Briar (v7.58), every hero screened, 14 printed; the turn-order split (`board-ab.js` ORDER line) found no order losing on both seed blocks, so one board per hero, both orders. Standing: re-measure after every re-pin/pilot change | precomputed OFFLINE by the improved pilot into a static data file (every hero x foe x turn order), deck size a variable leaning to the 40 minimum; rerun after every re-pin; fills M8's slot | M11 |

## PART 3 — MULTIPLAYER ALPHA (lean server, people only)

| # | milestone | contents (SERVER-LEAN.md) | depends on |
|---|---|---|---|
| M13 | **Lean protocol** (v7.59–v7.94: the default for ranked since v7.92; closes with PART 4's V1) | commit-play-reveal-audit: each seat shuffles its own deck, commits a hash; the foe's hidden zones are opaque uids in the reducer (the big engine job; HIDDEN-HANDS.md, `view.js`); end-of-game seed reveal + replay + `wire.hash`; server = match, record (seed + log, < 1 KB), replay only on dispute or spot check; non-reveal = forfeit; the per-action referee becomes the dispute replayer | M9 |
| M14 | **Identity on the server + Elo** (MOSTLY BUILT before the Alpha, server S4–S5, live since v6.29: sign-in + recovery, Elo, the ladder, rating-window pairing; left: the name rule = PART 4's V2) | secret id sent ONLY with a ranked result, server stores its hash; name updated on each Elo update; parameterized queries, control chars stripped, 24 enforced; ONE unified Elo (1v1 + tournament) | M13 |
| M15 | **Ranked 1v1 draft** | flip winner takes draft order OR turn order (RPS retired); G ban, P ban, G ban, P ban, then G/P picks x3; one mirror pick each; 10 s secret 1-of-3 (timeout = your most-played of the three) → reveal → turn order → 1 min sideboard; Bo1; draft steps relayed + timestamped by the server | M14, M8 |
| M16 | **The ranked clock** | 15 min each while holding priority; `15:15` between the health bars (minutes, seconds in the last minute); the priority side flashes redder each second; 0:00 = loss for whoever ran out first; SUDDEN DEATH when both < 30 s (TO DESIGN, ask the user); times ride in the log (ALPHA §2) — back burner until single player is perfected | M15 |
| M17 | **Tournament mode** | 4 or 8 players, single elimination, 2–3 Bo1 rounds; group draft, simple random order, 30 s per pick, 1 optional ban each, round 1 = 2 picks, final = 1, no mirror limit; secret choice then the whole bracket revealed at once | M15, M16 |
| M18 | **Career Field** | THE FIELD over ranked receipts (the M7 component, a second data set) | M14 |

## PART 4 — VICTORY DAY (CEO review, handoff 65, 2026-12-11, at v7.94)

**SUPERSEDED 2026-12-12 by PART 5** (RULING, user: no ranked or multiplayer launch yet; single player is polished first). Kept as the
record; its findings still hold (M14 mostly built; position links, Daily Lethal and the Coach's Review stay on the idea list for after the polish).

**Where we stand.** Single player shipped whole (M1–M9, v7.33–v7.45). The AI round closed (M10–M12, v7.48–v7.58). The lean protocol (M13)
took v7.59–v7.94 and has been the ranked default since v7.92. M14 turned out to be mostly BUILT before the Alpha: sign-in plus recovery, Elo,
the ladder, rating-window pairing and the Circuit's screens all came from server S4–S5 and have been live since v6.29. **No missing feature
stands between us and the public announcement.** What does: (1) proof on real phones, (2) the name rule, (3) a first-five-minutes pass,
(4) a launch kit. **VICTORY DAY = the user posts the announcement** (drafts in `docs/ALPHA-ANNOUNCE.md`). Ranked depth (M15–M17) ships
AFTER launch, as updates. A small launch crowd needs things that work with one person online (the AI, puzzles, shared games) more than a
draft that needs two.

| # | step | contents | who |
|---|---|---|---|
| V1 | **Close M13** | the lean drives on WebKit; heroes bound at commit; server calls per lean game measured. Parked (CEO default): per-move signatures, a forfeit for a seat that never commits | a thread |
| V2 | **M14 = the name rule** | 24 characters, any text, not unique (migration 015); keep the anonymous sign-in plus recovery code, and put the code in the WHO backup | a thread |
| V3 | **Two real phones** | one default lean ranked game on two iPhones: both name sheets → Find an opponent (ranked) → paired → sideboard → play to a real end (not a concession) → both see the result and the rating change → the Circuit's ladder shows the game. JUDGE!! anything odd. Then one more game where one phone closes the app mid-game: the other should win by forfeit after the wait | the user (a thread fixes what turns up) |
| V4 | **The first five minutes** | a fresh-visit drive with taps and seconds to the first card played; fix the worst three frictions | 1–2 threads |
| V5 | **The launch kit (RC)** | the announcement's numbers, a play.html livecheck, a how-to-report card, the full gate including WebKit and the play ladder | a thread |
| ★ | **VICTORY DAY** | the user posts (the long form on Reddit, the short form on Discord) | the user |

**AFTER V-DAY: the seasons (CEO recommendation; the user orders them).** One primitive powers three firsts for FaB: **a position is a
link.** A game is a seed plus a log, under 1 KB (SERVER-LEAN "The record, measured"). `session.replay()` already returns it, and
`tools/reports.js replay` already rebuilds any game from it.

| # | step | contents | why |
|---|---|---|---|
| S1 | **Position links** | "Share this game": the record rides in the URL fragment (never sent to a server). A viewer steps through it from either seat, with both hands open once the game is over. JUDGE!! reports open the same way | the update one week after launch: a second reason to post |
| S2 | **Daily Lethal** | an offline miner runs self-play and keeps the positions where lethal exists this turn but the AI's own line misses it. One a day. The engine checks the answer (did the foe reach 0 before your turn ended?). A Wordle-style share line with no spoilers | async: needs no second player |
| M15 | **Ranked draft** | as planned (J17) | once the queue has people in it |
| S3 | **The Coach's Review** | after a game, the three turns that decided it: where your play and the Sharp line differ most, said in plain words. Chess has had Game Review for years; nothing like it exists for FaB | the training sim's crown |
| M16–M17 | **The clock, tournaments** | as planned | |
| NEW | **The Outbreak heroes** | Mortimer and α-01 (February 2027), as their precons print (`ROADMAP-NEWDECKS.md`) | new heroes are the best reason to come back |

**Kept for later:** Arena Hours (announced ranked windows, so a small crowd meets); a Daily leaderboard; a "Why?" tap on a feed line that
shows the CR quote behind it (the judging-engine mission).

**Process rules from the review.** One step per thread, about one release each, started with `PROMPT-CEO-RELAY.md`. The handoff names its
EFFORT: medium by default; high for protocol or security design, a rules ruling, or an AI policy A/B. An item carried for 10 handoffs is either
scheduled or left in the archive. Every tool call re-reads the handoff, so its length is a cost; measured on the last relay threads, re-reading
context was about 55% of a thread's bill and thinking about 5%.

## PART 5 — POLISH FIRST (RULING, user, 2026-12-12; CEO plan, handoff 66)

> "I don't want to launch ranked/multiplayer at all yet. Focus on the single player experience. Testing, continued analysis of the
> comprehensive rules, and a push for marginal improvements across the board to the player vs ai experience. Use training the ai as an
> opportunity to validate every line of every card and every relevant section of the CR. Once the game is fully polished only then will we
> prepare to launch multiplayer - seasonal ranked hero draft, ranked 4 person and 8 person tourney modes and casual public lobbies with all
> modes available. Some time solution will be necessary too - I do consider mtg arena's rope mechanic." (user, 2026-12-12)

> J53 note (user, 2026-12-12): "the cards I mean are the small card backs that represent the opponents hand right under the health bars - 4
> cards show but it should be 2". J54 wish (user, 2026-12-12): "On the end turn button just squeeze the word arsenal in there to give the
> player more peace of mind". Both shipped in v7.96 (handoff 68): the foe's backs leave out its declared blockers; End turn's line names the arsenal step.

> J55 wish (user, 2026-12-12, v7.97, Arakni vs Kayo on an iPad): "We need to find the arakni transformation tokens and display them on
> board also let's jazz up the die roll - we still need more announcements sometimes i think game looks great on my iPad btw :)"
> CEO plan (handoff 70): step **J55** below, after T3 (the engine already deals the six Agents of Chaos, `engine/build.js:130`; this is
> the board showing them, a livelier F4 roll, and a census of moments the announcer stays silent).

> J56 bug + wish (user, 2026-12-12, v7.97, iPhone): "Previous game got stuck when I opened opponent boltyns soul from the playmat screen -
> the x button wouldn't work. there should also be a lower button to close the window in the thumb range". Fixed in v7.99 (handoff 71): the
> tap's own click no longer closes or jams a sheet it opens, and every pile browser has a Close at the foot.

**Where the gaps are, measured at v7.94 (rerun these; never trust the numbers here):**
- **Cards.** The parser reads all 456 card names in full (`AUDIT.md`), but only **116** are named in an in-play scene (`tools/scenes/`). That
  leaves **~340 cards never checked against their printed text in actual play**. (Count: the names from `require("./data/pool.js")` found
  quoted in `tools/scenes/*.js`.)
- **Rules.** The CR has 9 chapters and **~1,380 numbered rules** (the 9 pages at rules.fabtcg.com/en/cr/, counting rule numbers). Our code
  cites **131** of them, 122 guarded by a drill (`CR-INDEX.md`). Nobody has yet listed which of the other ~1,250 matter to Dawnblade.
- **The AI.** `MATCHUPS.md` dates from v7.54, 40 releases ago. There, Lyath won 27%, Blaze 31% and Viserai BW 34% under the Steady pilot.
  The AI never uses Cutty Shark's ability (QUEUE B1).
- **Approximations.** `tools/approx.js` holds 64 entries: 22 stated, 42 closed.

**THE IDEA: training the AI IS the validation.** Every self-play game already plays every card the AI chooses. **THE WITNESS**
(`tools/witness.js`) makes that coverage explicit and adds a check. For each card and each clause it prints, the witness counts how often the
clause fired. Then, for every op it can check (draw → the hand grows, damage → life drops unless something prevented it, a token appears,
go again → an action point, +N power → the link's power), it compares the state after the op against what the op claims. The witness is a
test-side oracle that reads the game state; it never re-implements an effect (CLAUDE.md "no mirrors"). It writes `WITNESS.md` (generated):
- every clause **witnessed** (N games);
- every **contradiction** (a bug lead, with the seed to replay it);
- every card or clause **never fired**. Each needs either a scene that forces it or an AI policy that uses it, so idle cards become AI
  training leads.

### THE TUTORIAL AND THE STRATEGY TRACK (RULING, user, 2026-12-12, later the same night)

> "Tutorial mode. I want to scrap the 'dummy' from the game entirely. For every hero have a tutorial mode which is a mirror match with a
> ton of extra text and extra features like game log and coaching and even heuristics and pneumonics you are able to create and convey to
> the player based on the most effective strategies you are able to find. Continue to perfect the ai strategy for every matchup and explore
> other deeper level strategies and win conditions to make every game great and prepare new players for the rigor of ranked play." (user)
> The user then handed over the torch for the week: build thread by thread without interruption; testing talk goes through the inbox.

**THE CEO'S LINK: every tip is a tested policy.** The tutorial's heuristics and mnemonics come out of the AI work, never out of the air.
A strategy idea becomes an SPX policy for the AI. If it wins its A/B (CLAUDE.md's recipe: several seeds, both seats), it becomes a
**validated heuristic**: the AI plays it, and the tutorial teaches it with its evidence. If it loses, it is not taught. The strategy research
(S-steps) feeds the curriculum (T-steps), so making the AI better and teaching players come from the same work. Card text shown in a tip is
quoted verbatim from the pool and never paraphrased into an effect; rules text is quoted from the pinned CR (P3).

| # | step | contents | model · effort |
|---|---|---|---|
| T1 ✅ v7.98 | **Retire the Dummy from the game.** Remove it from play.html: the lead "Train on the Dummy · Start here" way (`ui/flow.js:102`, the `on` map at :226, the f4 card at :298), `ui/app.js` (:54, :56, :230, :299, :372: `kind "dummy"`), `ui/session.js`, the Circuit files, `tools/ui-flow-drive.js`'s `dummyJourney` (:1100) and every drill that walks it. The tutorial takes the "Start here" slot (a placeholder until T3: the AI mirror). **CEO default:** the classic board (`?ui=classic`, unlinked) keeps its dummy as the INTERNAL regression harness, because CLAUDE.md says the trainer does not retire until its drills pass on the table. Porting those drills is carried for after the week. Update CLAUDE.md's "dummy seat" lines to say this. QUEUE's item H (the coach losing to the Dummy) closes as moot | opus · medium |
| T2 ✅ v7.99 | **The tutorial's design** (`docs/TUTORIAL.md` + a 393x852 mock): a mirror match against the AI at Sharp, the same opponent as the campaign, so lessons carry over. Its layers: (1) a pre-game **primer**: the hero's plan in three lines plus its mnemonic (T4); (2) **first-time tips**, one per mechanic the first time it happens (pitching, defending, reactions, go again, the arsenal, equipment, the hero's own ability), each quoting the CR line it rests on; (3) **the Coach's call** on by default, with its WHY; (4) **the game log** open; (5) **the post-game review** (T5). **CEO defaults:** the foe's hand stays hidden during play (ranked rigor; HIDDEN-HANDS.md); the review shows both hands, because the game is over; tutorial games do not count on the Field; a "tips off" switch exists for repeat games | opus · high |
| T3 ✅ v8.02 (T3a v8.01, T3b v8.02) | **The tutorial mode, built.** "Tutorial" on the select for every hero (17); the mirror deal; the first-time-tip engine (a TIPS table keyed by mechanic → the judge reader that detects it → its CR quote → its line of player text, following the feed-voice rules); coach and log on. Drives at 393x852 in Chromium + WebKit | opus · medium |
| J55 (1) ✅ v8.03 · (2) ✅ v8.04 · (3) ✅ v8.05 | **Arakni's Agents on the board, a livelier roll, more announcements** (J55, user 2026-12-12): (1) Arakni's mat shows the Agents of Chaos it can become (the six Chaos Demi-Heroes `engine/build.js:130–170` derives), the current one marked, each tappable to its card; (2) F4's die roll gets a real roll animation (MOTION.md; `ui/flow.js` SitDown, the `die` flag of `seatingLocal`); (3) a census of the table's silent moments (a drive that logs each state change with no `announce.say` line), the worst few given a line. UI only; the engine's choice is untouched | opus · medium |
| S1 ✅ v8.06 | **The strategy miner.** `tools/strategy.js` reads self-play, using the witness's and matchups' observe hooks. Per hero and matchup, it asks what the winners did that the losers did not: damage per turn, when they blocked or took the hit, arsenal use, pitch order, go-again chains, holding versus spending reactions, the life thresholds where the race flips. It writes candidate heuristics, ranked by effect size, into `STRATEGY.md` (GENERATED) | opus · high |
| J57 ✅ v8.07 | **Autosave a single-player game** (tester J57, 2026-12-12, verbatim: "I want to be able to save the single player game progress and game state so that it can be played in small doses and time invested can be protected, we need autosave after each move. We don’t need to be able to export the save file mid game however - but once a game is started let’s help players see it through even if they get interrupted for a while"). After each accepted move, the game's record (seed, seats, actions) goes to localStorage; reopening play.html offers to resume; a finished game clears it. `ui/session.js:48–74`; folds in the carried "a reload loses `deckSeed`" | opus · medium |
| S2 | **Deeper strategy: win conditions and matchup plans.** The top candidates from S1 become SPX policies, A/B'd (both seats, several seeds), then the ladder. Explore: who is the aggressor in each matchup (the role read from MATCHUPS); racing versus grinding (no deck-out loss here, and a dead position is a draw); arcane reach; the arsenal as a weapon; Sharp's sampling of the foe's hand (`SPXLA_K` > 1) within the phone bound (p95 < 150 ms). It may take several threads, run one per day beside the card pass. Each winning policy gets a `CALL_WHY` line, and goes into STRATEGY.md as VALIDATED with its numbers | opus · high |
| T4a ✅ v8.33 · T4b | **Hero primers and mnemonics** (two threads, nine and eight heroes): per hero, three validated heuristics (S2) plus a short mnemonic a new player can carry into ranked. Each line keeps its evidence in a source comment beside it: the policy, the seeds, the win delta. A hero with no validated heuristic yet gets its deck's printed plan only (honest gaps) | opus · medium |
| T5a ✅ v8.35 · T5b ✅ v8.36 (handoff 115; ranked by the search's own price, `costOf`) | **The post-game review** (the Coach's Review from PART 4, built for the tutorial first): the three turns where your play and the Sharp line differed most, said in plain words, with both hands shown. It replays the game's own record (`session.replay()`); the worker (`ui/worker`) keeps the phone responsive | opus · high |

**RUN ORDER for WEEK 1 (it supersedes the WEEK 1 table's day column):** P1 ✅ → P2 ✅ → T1 ✅ → T2 ✅ → P3 ✅ → T3 ✅ (v8.01 + v8.02) → J55 ✅ (v8.03, v8.04, v8.05) → S1 ✅ (v8.06) → J57 ✅ (v8.07) → P4 ✅ (P4a ch. 4, P4b ch. 7) → P5 (P5a ✅ v8.10, P5b ✅ v8.11, P5b2 ✅ v8.12, P5b3 ✅ v8.13) → P6 ✅ (v8.14) → S2 round 1 (tried, no ship: STRATEGY.md's S2 ledger, handoff 87) → P7 ✅ (kayo + bravo, v8.15) → P7b ✅ (dorinthea, v8.16) →
P8 ✅ (viserai, iyslander, arakni, v8.17) → S2 round 2 probe ✅ (f6933d9: Kayo and Dash win their seat) → S2 round 2b ✅ (v8.18: SPXPITCH3 on Dash, SPXTAKE2 on seven seats) → P9 ✅ (v8.19: gravy/fai/briar, Mournful Casket fixed) → P10 ✅ (522fa40: enigma/dash/azalea, scenes only) → P11 ✅ (7453f24: boltyn/lyath, scenes only; P6–P11 closed) → P5c ✅ (v8.20: CR 1.0–1.4, 59 GAP -> 0, CR 1.4.3d bug fixed) → P5d ✅ (v8.21: CR 1.5–1.7, 41 GAP -> 0) → P5d2 ✅ (v8.22: CR 1.8–1.11, 47 GAP -> 0) → P5d3 ✅ (v8.23: CR 1.12–1.15, 51 GAP -> 0, chapter 1 closed; AP off the action phase fixed) → P5e ✅ (v8.24: CR 2.0–2.7, 47 GAP -> 0) → P5e2 ✅ (v8.25: CR 2.8–2.15, 41 GAP -> 0, chapter 2 closed; Demi-Hero read as a type) → P5f ✅ (v8.26: CR 3.0, 28 GAP -> 0; a same-zone move is no move; Topsy Turvy vs CR 3.0.13 awaits a ruling) → P5f2 ✅ (v8.27: CR 3.2–3.9, 32 GAP -> 0; a put into a full arsenal fails) → P5f3 ✅ (v8.28: CR 3.10–3.16, 33 GAP -> 0, chapter 3 closed; Topsy Turvy flips both decks, RULING user 2026-12-14) → P12a ✅ (v8.29: Cutty Shark's ally pump, SPXALLYPUMP) → P12b ✅ (c4a0abd: the witness credits printed go again and abilities; never fired 231 -> 123; no AI choice idle, P12 closed) → P13a ✅ (79d2d92: MATCHUPS at v8.29, weakest pilot Blaze) → P13b ✅ (v8.30: SPXSTARVE, of equal walls block with the card the next turn can spare; Bravo 107 -> 131, Iyslander 86 -> 94, Blaze 70 -> 75) → P13c ✅ (d71806a: MATCHUPS at v8.30; Sharp starves less than Steady) → P13d ✅ (v8.31: SPXDRLIVE, a defence reaction planned at the defence it will have; Viserai 85 -> 86, over-blocks 33 -> 21) → P13e ✅ (v8.32: SPXDRCUT + SPXDRREST, a reaction's -N{p} is cover and its leftover leak is a small hit; Lyath 45 -> 45, over-blocks 28 -> 24; P13 closed) → P12/P13 (folded into S2's later rounds) → T4a ✅ (v8.33: nine primers; Azalea, Boltyn, Briar honest gaps) → T4b ✅ (v8.34: all 17 heroes planned or named gaps; Lyath, Viserai BW) → T5a ✅ (v8.35: the Review button and sheet, three turns by how often you parted from the Coach's call) → T5b ✅ (v8.36: the Review ranks turns by what a choice cost, the search's own price; T5 closed) → P15 (the first five minutes now lead
a new player into a tutorial) → P16 → P17. P14 is folded into T3 and T5. The week will not hold all of it. Whatever slips stays in this
order, and WEEK 2 (multiplayer) starts once the exit bar is met, or when the plan's next PART says so.
**EXIT BAR additions:** the Dummy is gone from play.html · every hero has a tutorial · every heuristic a player sees cites an A/B it won.

**MODEL AND EFFORT PER STEP (CEO, set to save credits; the handoff's first line repeats it, and so does the ping):**
- **Opus 5.5 · medium** (the default): P1, P6–P11, P15, P16, T1, T3, J55, T4a, T4b, B3, B5, B7, B8, B10.
- **Opus 5.5 · high** (protocol or security design, a rules ruling, an AI policy A/B, a design step): P2, P4, P5, P12, P13, T2, T5, S1, S2, D1, D2, B1, B2,
  B4, B6, B9.
- **Sonnet 5.5 · medium** (half the price; ONLY for steps that change no engine, parser, AI or server code: report tools, docs, drives,
  the gate run): P3, P17, B11. This is a measured trial: if P3 ships clean, keep Sonnet for steps like these; if it needs a redo, go back to Opus.
- A cold-judge subagent (P6–P11) runs with `model: sonnet`: it reads a small brief, not the whole thread.
- Never fast mode (twice the price), and never xhigh or max for a relay step: the planning thread at xhigh cost $7.

### WEEK 1 — SINGLE PLAYER POLISH (Sat Dec 12 – Fri Dec 18). One step per thread; the order matters more than the dates.

| # | day | step | effort |
|---|---|---|---|
| P1 | Sat | ✅ v7.95 (handoff 67; first find: the Sharp Arakni stall, fixed) **The witness, census half.** `tools/witness.js` runs self-play over every hero pair (both orders, a few seeds, Sharp vs Sharp) and counts every card × printed clause fired; it writes `WITNESS.md`. In the background, a fresh `node tools/matchups.js '' '' 4 --write` (the last run was v7.54). Copy the ruling above into `docs/ALPHA.md` with the step's commit | medium |
| P2 | Sat | ✅ v7.97 (handoff 68; 12,364 ops checked over 578 Sharp games, 0 contradictions; the resolved-noop list is in WITNESS.md) **The witness, oracle half.** Postcondition checks per op kind; a contradiction prints its seed and the action index to replay. Each check gets a drill that sabotages it. Fix any contradiction that is small; queue the rest at the front | high |
| P3 | Sun | ✅ v8.00 (handoff 72; 1,101 relevant rules, the GAP list in CR-COVERAGE.md) **The CR census.** Pin the CR's 9 chapters verbatim (as `tools/pin-crkw.js` pins chapter 8) with a tool, never by hand. `tools/cr-census.js` writes `CR-COVERAGE.md`: every numbered rule is either RELEVANT or not (with the reason: a keyword no pool card has, more than two players, tournament-only…). Each relevant rule gets one verdict: guarded / cited-only / drill-only / approx-ledger / **GAP** | medium |
| P4 | Sun | ✅ P4a v8.08 (handoff 80; chapter 4: 40 GAP -> 0, five ledger records, one OPEN: the simultaneous KO) · P4b v8.09 (handoff 81; chapter 7: 37 GAP -> 0, five stated ledger records, one bug fixed: an attack on a vanished ally was a hit) **CR gaps, chapters 4 + 7** (game structure, combat: every game runs them). Each relevant GAP gets a drill, a fix, or an honest `tools/approx.js` entry; anything unsettled is asked of the user (CLAUDE.md: the verbatim quote in the repo) | high |
| P5 | Mon | ✅ P5g5 v8.48 (handoff 129; CR 8.6, the 38 token definitions: 38 GAP -> 0, CHAPTER 8 CLOSED; 18 made tokens match their definitions, one stated record for the 20 never made, no play change) · ✅ P19c v8.47 (handoff 128; the look-back, REVIEW-6: flow/Field/table drives clean on both engines, one fix: a foe's non-attack play on the chain is centred) · ✅ P5g4c v8.46 (handoff 127; CR 8.5.25–8.5.52: 30 GAP -> 0, section 8.5 closed, three stated records (become corners, transform, exchange), one bug fixed: a retrieve equipped a third weapon into full hands, CR 8.5.51a; ch. 8 left: 8.6, 38 GAP, P5g5) · ✅ P5g4b v8.45 (handoff 126; CR 8.5.34–8.5.58: 19 GAP -> 0, three stated records, one bug fixed: a clash against no power is won by any power, CR 8.5.45b) · ✅ P5g4 v8.44 (handoff 125; CR 8.5.20–8.5.31, one stated record) · ✅ P5g3 v8.41 (handoff 122; CR 8.5.1–8.5.19: 62 GAP -> 0, eleven stated records (the effect forms no pool card prints), no play change) · ✅ P5g2 v8.40 (handoff 121; CR 8.3–8.4: 57 GAP -> 0, two stated records (Mirage/Scrap names only, meld at zero), one bug fixed: a swing at a target that is not there hit the hero, CR 8.3.1c) · ✅ P5g1 v8.39 (handoff 120; CR 8.0–8.2: 61 GAP -> 0, three stated records (Demi-Hero, the bow, keyword events), one bug fixed: a defense reaction answered an attack on an ally) · ✅ P5f3 v8.28 (handoff 104; CR 3.10–3.16: 33 GAP -> 0, chapter 3 closed, one stated record (the attack queue the table never fills), two invariant warns (BOARD-NON-PERMANENT, PITCH-NOT-OWNED); the user ruled Topsy Turvy flips both decks) · ✅ P5f2 v8.27 (handoff 103; CR 3.2–3.9: 32 GAP -> 0, no ledger records, one fix: a put into a full arsenal fails, CR 3.3.2a; new invariant warn CHAIN-NON-CARD) · ✅ P5f v8.26 (handoff 102; CR 3.0: 28 GAP -> 0, three stated records, one open (Topsy Turvy, CR 3.0.13, needs the user), one fix: a move from a zone into itself is no move, CR 3.0.7b) · ✅ P5e2 v8.25 (handoff 101; CR 2.8–2.15: 41 GAP -> 0, chapter 2 closed, three stated records, one fix: Demi-Hero is a type, CR 2.15.6a; ch 3 split as P5f 3.0 / P5f2 3.1–3.9 / P5f3 3.10–3.16) · ✅ P5e v8.24 (handoff 100; CR 2.0–2.7: 47 GAP -> 0, three stated records, no play change) · ✅ P5d3 v8.23 (handoff 99; CR 1.12–1.15: 51 GAP -> 0, chapter 1 closed, two stated records, one fix: no action point off the action phase, CR 1.13.2b; ch 2 split as P5e 2.0–2.7 / P5e2 2.8–2.15) · ✅ P5d2 v8.22 (handoff 98; CR 1.8–1.11: 47 GAP -> 0, three stated records, no play change) · ✅ P5d v8.21 (handoff 97; CR 1.5–1.7: 41 GAP -> 0, two stated records, no play change; 1.8–1.15 split as P5d2/P5d3) · ✅ P5c v8.20 (handoff 96; CR 1.0–1.4: 59 GAP -> 0, one stated record, one bug fixed: a counter on an attacking weapon/aura now reaches the attack, CR 1.4.3d) · ✅ P5b3 v8.13 (handoff 85; CR 6.6: 20 GAP -> 0, one stated record; chapter 6 closed) · ✅ P5b2 v8.12 (handoff 84; CR 6.4–6.5: 35 GAP -> 0, two stated records; 6.6 split off as P5b3) · ✅ P5b v8.11 (handoff 83; CR 6.1–6.3: 26 GAP -> 0, three stated records; 6.4–6.6 split off as P5b2, CEO default) · ✅ P5a v8.10 (handoff 82; chapters 5 + 9: 70 GAP -> 0, eleven stated ledger records, one bug fixed: meld resolved left side first) · (SPLIT at handoff 81, CEO default: P5a ch 5 + 9, P5b ch 6, then P6–P11, then P5c–f ch 1–3; 537 GAPs) **CR gaps, chapters 1–3, 5, 6, 9** (concepts, properties, zones, layers, effects, additional rules) | high |
| P6–P11 | ✅ ALL CLOSED · ✅ P11 7453f24 (handoff 95; boltyn/lyath: 8 scenes, nothing misbehaved, no release; `c.drive` settles a charge cost; cold judge PASS) · ✅ P10 522fa40 (handoff 93; enigma/dash/azalea: 8 scenes, nothing misbehaved, no release; `c.drive` shared in runner.js; cold judge PASS) · ✅ P9 v8.19 (handoff 92; gravy/fai/briar: 8 scenes; Mournful Casket's allyDied fixed (the turn reaches `defendValue`); WITNESS.md found stale: every other never-fired line already resolved; cold judge PASS) · ✅ P8 v8.17 (handoff 90; viserai/iyslander/arakni: 9 scenes; On the Horizon's defend-time look fixed via `fx.onDef`, Drag Down kept on its play; cold judge: every value right, 2 gaps closed, the rest carried to P9) · ✅ P7b v8.16 (handoff 89; dorinthea: 9 scenes, cold judge's 5 gaps closed; Temper now read at chain close, CR 8.3.10: a live +1{d} holds Unity/Basalt Boots/Stonewall Impasse up) · ✅ P7 v8.15 (handoff 88; kayo + bravo: 14 scenes; Basalt Boots' Surge +1{d} fixed; Mournful Casket's twin carried to P9; dorinthea split to P7b, CEO default) · ✅ P6 v8.14 (handoff 86; viseraibw/blaze/prism: 16 scenes, every never-fired line forced; Seven Sin Nebula's gate fixed; cold judge PASS after one rework) · Mon–Wed | **Every card, every line: three heroes a thread** (17 heroes, 6 threads), worst first by witness findings and fewest scenes (v7.94 order, cards in a scene / distinct cards in the deck: P6 viseraibw 2/25, blaze 2/23, prism 2/23 · P7 bravo 3/29, dorinthea 3/28, kayo 5/26 · P8 viserai 5/26, arakni 6/30, iyslander 7/30 · P9 gravy 7/29, fai 8/32, briar 9/31 · P10 enigma 10/32, dash 8/25, azalea 10/31 · P11 boltyn 10/26, lyath 12/29). For each card: the verbatim text ↔ the parsed ops ↔ the witness record. Every card the witness never saw fire gets a scene that forces it. Hero abilities, equipment and tokens are included (the carried note: "seven heroes' turn-start abilities refused (only fai, lyath driven)"). At the end, a cold JUDGE subagent reads the hero's verbatim text against the scenes: PASS or REWORK. A release each | medium (high for a ruling) |
| P12 | Thu | ✅ CLOSED · ✅ P12b c4a0abd (handoff 106; the witness made honest: printed go again, abilities, crush riders credited; never fired 231 -> 123, of which none is an AI choice: 65 conditions, 9 target pumps the witness cannot hear yet, ~13 standing reads) · ✅ P12a v8.29 (handoff 105; Cutty Shark's ally pump, SPXALLYPUMP: 0 uses -> 32 in 48 games, A/B a tie 145 -> 145 of 384, shipped on; found the witness blind to printed go again, P12b fixes the witness) · **The AI's blind spots** from the witness's never-fired list (Cutty Shark is the known one): SPX policies, gated and A/B'd per CLAUDE.md, then the ladder | high |
| P13 | Thu | PILOT-1 ✅ v8.49 (handoff 130; Lyath: the policy's wall read printed defence, now `judge.defValueNow`, SPXWALLLIVE; wins 84 -> 85 of 384, over-blocks 26 -> 21) · P18 ✅ v8.50 · P19d ✅ v8.51 (REVIEW-7; band off the attack) · PILOT-2 ✅ v8.52 (handoff 133; Blaze blocked away the blue that pays: SPXLIVEKEEP keeps a live hand; wins 138 -> 142 of 384, matchups 39% -> 46%, starved/g 1.8 -> 1.2) · PILOT-3 ✅ no release (handoff 134; Viserai BW: SPXLIVEKEEP 26% -> 26%, SPXREACHMAX 75 -> 72 of 384, both left; MATCHUPS at v8.52, PILOT 23 -> 22; found the starved counter scores survival blocks) · PILOT-4 ✅ no release (handoff 135; `tools/matchups.js` scores no starved turn after a survival block: PILOT 22 -> 19; the true starved turn leads the rest, Bravo first) · P19e look-back next, then PILOT-5 (Bravo's starved turns). **The weakest pilots** from the fresh MATCHUPS: read each PILOT verdict and make one measured fix per hero (several seeds on both seats) | high |
| P14 | Thu | **The coach**: the Coach's call explains every new policy (`CALL_WHY`); carried item H, the coach losing slow attrition games to the Dummy | medium |
| P15 | Fri | ✅ v8.37 (handoff 116; the Tutorial leads a cold visit, 8 -> 7 taps, coach on; first tutorial seats you first; "Matchups won") **The first five minutes** (single player): drive a fresh visit at 393x852 in Chromium + WebKit, count the taps and seconds to the first card played, and fix the worst three (V4's carried list) | medium |
| P16 | Fri | ✅ P16a v8.38 (handoff 117; 5/5: BACK on the flow screens, the soak's cancel words, gear's effects fade in place; Gravy's pill and the F8 X found answered, now drilled) · P16b ✅ (handoff 118; mock table-12-chain.html; T12 DECIDED A + B, handoff 130, CEO default at the user's request: build = P18) · ✅ P18 v8.50 (handoff 131; T12 A + B built: the chain rail and the priority band, UI only, drill "T12") **The table sweep**: the carried UI items (Gravy at 375x548, the F8 close X, the BACK gesture, the soak sheet's cancel wording, the effect beat's gear) plus a MOCK of J45/J43's chain and priority picture for the user to rule on | medium |
| P17 | Fri | ✅ handoff 119 (7fdac15, no release): measured, NOT met — witness 0 contradictions ✅, MATCHUPS v8.38 0/0/0 ✅, first5 both engines ✅, inbox 0 bugs ✅, states3 fixed ✅; CR ch. 8 287 GAP ❌ (P5g1–5), 23 PILOT verdicts ❌, iPhone checklist `docs/IPHONE-CHECKLIST.md` awaits the user ⏳ **The W1 exit gate** (below), then a real-iPhone checklist for the user | medium |
| P19 | Tue | ✅ P19 v8.42 (handoff 123; REVIEW-5: the duel behind the table, "Any blocks?" / the thinking chip / the glimpse name / the forecast un-collided) · P19b NEXT (auto-play on an exact payment, REVIEW-4 #3 #8). **The Melee look-back** (RULING, user, 2026-12-15, below): drive every play.html screen a player meets (title, Tutorial, select, the table's turn, the sheets, the Review, the Field) at 393x660 and 375x548, Chromium AND WebKit, real art; judge each against `docs/crescendo/BRIEF.md`'s five Melee points and POLISH.md's five conditions; write `docs/crescendo/REVIEW-5.md` (ranked items, each with its element-box measure), mark REVIEW-4's leftovers fixed or still open; then fix the top items that stand alone in one thread (look AND controls: the one primary button, tap targets ≥ 44 px, consistent timing, life the biggest number), each guarded in `tools/ui-drive.js`. What does not fit becomes P19b | opus · medium |

**W1 EXIT BAR ("fully polished", measurable):** every pool card witnessed in self-play or forced by a scene, with 0 open contradictions ·
every relevant CR rule guarded or in the approximation ledger with an honest status · a fresh MATCHUPS with 0 refusals, violations or
stalls, and every PILOT verdict answered · the first-five-minutes drive green on both engines · 0 open bugs in the inbox · the user's
iPhone checklist passed. Steps that slip roll into W2; **multiplayer work starts only once the bar is met, or the user says so.**

### WEEK 2 — MULTIPLAYER: DESIGN, THEN BUILD (Sat Dec 19 – Fri Dec 25). Nothing launches.

The foundation is already live: the lean protocol (M13), Elo and the ladder (server S4–S5), the queue, the Circuit. Week 2 designs and
builds the modes on top of it. Each design step ends with the user's rulings recorded here and in `docs/MULTIPLAYER.md` (new; it takes
over the multiplayer parts of `docs/ALPHA.md` §2 and SERVER-LEAN's "Ranked modes").

| # | day | step | effort |
|---|---|---|---|
| D1 ✅ | Sat | **The time design**: the rope (proposal below) plus a phone-size mock of the burning rope; the user rules | high |
| D2 ✅ | Sat | **Modes design**: seasons (length, soft reset, the past season's standings), the hero draft (M15's spec revisited for seasons), 4/8 tournaments (M17's spec, plus no-shows and byes), casual public lobbies (every mode, unrated, settings per table); what the server stores per game (SERVER-LEAN discipline: a constant number of calls); screen mocks | high |
| B1 | Sun | **The rope in the engine**: one judge reader for "time ran out" — the default answer for every prompt kind (pass / no block / decline an optional; the victim's pick and "at random" keep their rules). A drill per prompt kind (`speccensus`) | high |
| B2 | Sun | **The rope on the wire**: times ride the lean log; the waiting phone claims a timeout; 3 timeouts = a loss; the dispute replay checks the times. WIRE_V bump | high |
| B3 | Sun | **The rope on the page**: the burning rope on the priority holder's side, a sound and a haptic; a "practice clock" flag lets the user feel it against the AI | medium |
| B4 | Mon | **Public lobbies, server**: open tables with mode + settings + public/private; a list op; pruning; PGlite proof with sabotages | high |
| B5 | Mon | **Public lobbies, page**: the Lobbies screen (list, filter by mode, create with settings, join with a tap); drives | medium |
| B6 | Tue | **The draft, engine**: a pure reducer (G ban, P ban, G ban, P ban, picks ×3, one mirror pick each, a secret 1-of-3 commit/reveal, timeout = your most-played) with drills, no network | high |
| B7 | Tue | **The draft, server + page**: the server relays and timestamps; the select becomes the draft board (built for it in M7b) | medium |
| B8 | Wed | **Seasons**: a migration (season on results and ratings, the soft reset); the Circuit shows the season and last season's final standings | medium |
| B9 | Thu | **Tournaments, engine**: a bracket reducer (4/8, single elimination, byes, a no-show forfeits) and the group draft | high |
| B10 | Thu–Fri | **Tournaments, server + page**: the lobby fills → ready check → group draft → secret choice → the bracket revealed at once → rounds | medium |
| B11 | Fri | **(Christmas: light)** every mode on two phones in the drives (Chromium + WebKit), then the multiplayer launch checklist (the real-phone tests return here) | medium |

**THE TIME PROPOSAL (D1; the user rules).** What Arena does, from fan guides and forum posts (no official rules page found; see
`docs/MULTIPLAYER.md` sources): each turn has a timer that every action extends; a burning rope shows when it is about to run out; a
burn-out spends a timeout extension or, with none left, forces a pass; its tournament mode adds a per-player match clock that ticks only
while that player must act. Players' main complaint is "roping": using the whole allowance on every decision to tilt the opponent.
**Proposal for Dawnblade:**
- **The rope, every multiplayer mode.** Each decision has an allowance. In its last 15 s a rope burns along the deciding player's side.
  At burn-out the judge plays that decision's DEFAULT (B1) and counts a TIMEOUT. A third timeout in a game loses it.
- **The match clock, ranked and tournaments only.** The 15:15 clock already ruled (`docs/ALPHA.md` §2) bounds the whole game: it ticks only
  while you must act, and 0:00 loses. The rope stops a single stall; the clock stops a slow game.
- **The anti-roping touch:** the allowance per decision is SHORT when the judge sees only one legal answer for you (the same reader that
  sets the 0.5 s channel), and longer when there is a real choice. Hold-to-fire channel time never counts against you.
- **Casual lobbies** choose: rope on (the default) or off for friends. **Single player** has no rope, unless "practice clock" is on.
- Open for the user: the allowance numbers; whether timeouts refill (Arena: three clean turns earn one); sudden death when both clocks are
  under 30 s (back burner since 2026-12-03).

## PART 6 — THE RESET WEEK (the prep for next week: CEO session_013xG9xBbnMmc3u9sUxYc2bW, 2026-12-18, the last sprint of WEEK 1, at v8.52)

> "create a preparation file for the next week so when we hit the limit we can get back to the grind after the reset" (user,
> 2026-12-18, opening a max-effort sprint thread: "swarm", "do it on a tiny scale to zoom in and continue to observe the product and
> make marginal improvements")

**This PART is that file.** One plan, one handoff (CLAUDE.md: never a new root handoff file), and the relay prompt already reads the
newest PART, so after the reset nothing new is needed: **open a fresh thread on the MODEL · EFFORT that QUEUE.md's first line names,
paste the fence of `PROMPT-CEO-RELAY.md`, done.**

**IF A THREAD WAS CUT BY THE LIMIT, mid-step:** its work lives only where it was pushed. (1) `git fetch origin`, then look at the
session branch the handoff's IN FLIGHT line names: `git log --oneline origin/main..origin/<that branch>`. (2) Commits there that main
lacks: gate them in a clean worktree (CLAUDE.md "Validation") and ship them as the step, or the half that stands alone. (3) Nothing
there: redo the step from the handoff. **From now on (CEO default):** a relay thread pushes to its own session branch at every green
milestone (`git push -u origin <session-branch>`), so a limit cut loses at most one milestone; a long thread writes an IN FLIGHT line
into QUEUE.md's handoff before its long work.

**WHERE WEEK 1 ENDED (measure, never trust these words):** live `grep APP_VER index.html` · the W1 exit bar (PART 5): CR ch. 1–8
closed (`CR-COVERAGE.md`) ✅ · the witness, 0 contradictions (`WITNESS.md`) ✅ · MATCHUPS 0 refusals/violations/stalls ✅ · OPEN: the
PILOT verdicts (`grep -c "— PILOT" MATCHUPS.md`: 19 at v8.52) and the user's iPhone pass (`docs/TESTER-JOB-AID.md` on main).

**THE RESET WEEK RUN ORDER** (CEO default, user may overrule): W1's last bar items, a look-back after every 3 engine threads, then
WEEK 2 exactly as PART 5 orders it. The 19 PILOT verdicts fall into four families (MATCHUPS.md at v8.52, the honest counter of PILOT-4):

| # | step | model · effort |
|---|---|---|
| R1 | **PILOT-5, Bravo's starved turns** (Enigma 12, Prism 13, Briar 8). QUEUE.md holds the probe recipe and the file:line pointers | opus · high |
| R2 | **PILOT-6, the over-blocks** (Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo): blocking more than the hit needs | opus · high |
| R3 | **PILOT-7, Iyslander's starved turns** (Kayo 10, Azalea 5); Dash's (Kayo 8) in the same thread if the family is the same | opus · high |
| R4 | **P19f, the look-back** (`docs/crescendo/REVIEW-8.md`'s recipe: the first-minute camera, both sizes, one drive at a time) | sonnet · medium |
| R5 | **PILOT-8, the lethal under-blocks** (Briar's cells: Viserai BW 4, Blaze 3, Arakni 3, Azalea 2; Dorinthea over Viserai 3) | opus · high |
| R6 | **PILOT-9, whatever a fresh `node tools/matchups.js '' '' 4 --write` still calls PILOT** (Lyath's cells lead at v8.52) | opus · high |
| R7 | **The leftover scenes** (QUEUE.md "Leftovers": the P8–P12 judge items, the P12 witness tap) | opus · medium |
| R8 | **P19g, the look-back** | sonnet · medium |
| R9 | **P17b, the W1 bar re-measured** (each bar row's own command; the verdict, honest, in QUEUE.md) | sonnet · medium |
| → | **WEEK 2** (PART 5: D1 the time design, D2 the modes, B1…B11) once the bar is met **or the user says "go multiplayer"**. Until then the polish loop goes on: the worst PILOT family left, a look-back every 3 | per PART 5 |

**ONLY THE USER CAN (no code, no option sheets):**
- **The iPhone pass:** ask any thread "send me the tester job aid", try its lines on the live site in Safari (about 15 minutes), and tap
  JUDGE!! on anything that looks wrong. It is the one bar item that needs hands.
- **Multiplayer's start:** say "go multiplayer" whenever you want it. D1 will then put three rope numbers to you (time per decision,
  whether timeouts refill, sudden death) with a CEO default for each that you can simply accept.
- **Nothing else.** Every other pick is a CEO default, listed under "Decided for you" in the job aid.

## PART 7 — THE LENS WEEK (WEEK 2's first half: CEO session_013xG9xBXNCnRvtXNKVWufEF, 2026-12-18, at v8.52)

> "Clean up the mess from our final sprint and then make a plan to learn from the results if possible. … the goal was to continue
> to find ways to observe the final product from different lenses such as newbie, regular, pro, critic and fine tune the overall end
> product and make it even more visually stunning. … write a prompt for the Gemini agent with every relay from now on if you think
> it's useful." (user, 2026-12-18)

**WHAT THE FINAL SPRINT LEFT (measured 2026-12-18):** nothing. The max-effort swarm (P19e, branch `claude/loving-thompson-gvy97o`)
never pushed: the branch does not exist on origin, main is still `b58ecb8` (PILOT-4), live v8.52. Its only trace is PART 6 and the
IN FLIGHT line (now cleared). **LESSON (CEO default, user may overrule):** no more swarms or max-effort sprints; one thread, one step,
push to the session branch at every green milestone (PART 6's rule). A swarm spends a week's budget in one sitting and a cut loses
all of it. The useful result of the night came from outside: the user's Gemini agent (J59, J60).

**WHAT GEMINI FOUND (J59, J60, desktop Chrome 1280x937, Briar tutorial; checked against the code):**
- REAL: the Rules sheet prints raw `{d}` `{r}` `{h}` `{p}` (20 rows of `data/crkw.js`): `ui/flow.js:446` prints `r.t` bare, the hero
  sheet (`ui/hero.js:146`) wraps it in `DawnUIPanels.Glyphs`. Our drives never asserted on that text. → R0.
- REAL, small: the reorder chevrons sit off-centre in their 44 px circles (`ui/table.css:227`); the primary button's focus ring is the
  browser's 1 px default on a cream pill; a quick tap on a hold button gives no word that it wants a hold (newbie lens; the user
  saw Gemini stuck on "the 2 second button" too). → R0.
- NOT OURS: "Battleworn is triggered-static ability", "Blood debt means" are the CR's own words (pinned verbatim).
- UNCONFIRMED: Enter/Space on a hold button "did nothing". `ui/channel.js:76` fires a keyboard click (detail 0); the agent likely sent
  synthetic keys. R0 settles it with a real `page.keyboard.press("Enter")` in a drive.
- DESKTOP (real, lower priority; the game is phone-first but the alpha is public): the hand row sits left in a 1280 px window with
  92x128 cards; no hover zoom; hand cards not keyboard-reachable; duplicate ALPHA badges on the title; the Settings gear reads as a
  sun; copy says "tap"/"phone" on desktop. → R6 (P20).
- KNOWN GAP, not a bug: five heroes' tutorials fall back to the generic plan (`ui/tips.js:256-258`) until a policy is proven. → R11.

**THE LEARNING LOOP (CEO default, user may overrule).** Four lenses, each with two observers: our drive (measures boxes) and Gemini
(plays like a person). Every look-back thread takes the next lens; every relay's final report hands the user a filled-in Gemini prompt
(`PROMPT-GEMINI.md`) for the lens that fits what just shipped. The inbox closes the loop: each `[GEMINI …]` report is verified against
the code before it is fixed; a false one goes into PROMPT-GEMINI.md's KNOWN NON-BUGS so it is never filed twice. QUEUE.md keeps one
GEMINI line: rounds, reports, verified. Three rounds under 1 in 3 verified → the lens is dropped. The lenses:
NEWBIE (the first ten minutes) · REGULAR (one whole match + the Review) · PRO (rules, the AI's mistakes, card power) · CRITIC (the look).
A PILOT release gets the PRO lens; a look-back gets its own lens; a scenes/rules release gets PRO.

**THE RUN ORDER (replaces PART 6's table; same steps, R0 and R6 added, R11 named):**

| # | step | lens (us · Gemini) | model · effort |
|---|---|---|---|
| R0 ✅ | **P19e, the NEWBIE look-back + Gemini's verified fixes** (shipped v8.53, 2026-12-18; `docs/crescendo/REVIEW-8.md`). A release | newbie · newbie | sonnet · medium |
| R1 ✅ | **PILOT-5, Bravo's starved turns** (handoff 140: three fixes measured on Bravo's seat, none wins; v8.55 shipped Gemini r3's `wallNow` fix, Lyath 85 -> 87 of 384) | — · pro | opus · high |
| R2 ✅ (no release; the gear counter, LESSONS.md "PILOT-6"; the hand over-blocks move to R5) | **PILOT-6, the over-blocks, gear included** (Viserai 12 vs Dorinthea, Arakni 12 vs Fai, Lyath 6 vs Kayo; Gemini r3 #2: Bravo's turn-1 iron dump, invisible to the hand-only counter) | — · pro | opus · high |
| R3 ✅ (no release; SPXLIVEKEEP and the reorder measured on Iyslander, noise; LESSONS.md "PILOT-7") | **PILOT-7, Iyslander's starved turns** (Kayo 10, Azalea 5); Dash's (Kayo 8) if the same family | — · pro | opus · high |
| R4 ✅ v8.57 | **P19f, the CRITIC look-back**: the first minute, both sizes, "visually stunning" — motion, light, card art, the duel | critic · critic | sonnet · medium |
| DBR ✅ v8.58 | **Dead-but-running** (Gemini r4/r5): a hero at 0 life ends the game at once (`declareAttack` + the `reduce` backstop, CR 1.10.2a); J62 #2's Review wording | — · pro | opus · high |
| R5 ✅ half (v8.59, SPXHITDMG: the wall counts a hit's on-hit damage; the pump half and the Sharp short wall move to R7; LESSONS.md "PILOT-8") | **PILOT-8, the lethal under-blocks** (Briar's cells; Dorinthea over Viserai 3) | — · pro | opus · high |
| R6 ✅ v8.61 | **P20, the desktop table**: hand row centred and sized on wide screens, a hover zoom, hand cards keyboard-reachable, one ALPHA badge, a gear that reads as settings, "tap" words only on touch | critic · regular (desktop) | sonnet · medium |
| R7 ✅ (no release; the Sharp lethal floor 414 -> 400 and the two-pump reach 1639 -> 1637 measured, LESSONS.md "PILOT-9") | **PILOT-9, whatever a fresh `node tools/matchups.js '' '' 4 --write` still calls PILOT** | — · pro | opus · high |
| R8 ✅ THREE parts (R8c v8.65: the whole-match look-back, the Review now follows every Single player match, desktop result pad + tutorial cards capped, chain rail 11 px) ✅ two halves (v8.63: Gemini's desktop finds J73-J76; v8.64 R8b: newbie finds J78-J81, desktop leftovers; R8c holds ONLY the whole-match look-back) | **P19g, the REGULAR look-back**: one whole match per seat size, the Review, the rematch | regular · regular | sonnet · medium |
| R9 ✅ part 1 (v8.69: the witness hears attack-reaction pumps and arsenal riders, never fired 123 -> 107; the P8–P11 judge scenes stay on QUEUE.md's Leftovers, any thread) | **The leftover scenes** (QUEUE.md "Leftovers": P8–P12 judge items, the P12 witness tap) | — · pro | opus · medium |
| R10 ✅ v8.70 (bar NOT MET: PILOT 19 -> 16, J106 open, iPhone lines wait; every other row met) | **P17b, the W1 bar re-measured** (each bar row's own command; the verdict, honest, in QUEUE.md) | — · newbie (a fresh private tab) | sonnet · medium |
| R11 ◐ (R11a Briar v8.71: no gate clears, LESSONS.md "R11a"; `tools/seatscreen.js`; R11b ✅ v8.72: Boltyn, Lyath, Viserai BW cleared, Azalea noise, LESSONS.md "R11b"; R11c = a new reader for Azalea) | **The five tutorial gaps** (Azalea, Boltyn, Briar, Lyath, Viserai BW): one hero per thread, a policy A/B until one clears the bar, then its plan lines | — · newbie on that hero | opus · high |
| → | **WEEK 2 proper** (PART 5: D1 the time design, D2 the modes, B1…B11) once the bar is met **or the user says "go multiplayer"** | per PART 5 | per PART 5 |

The cadence holds: a look-back after every 3 engine threads (R0 · R1–R3 · R4 · R5, R7 · R8 …; R6 is UI, it does not count).
**ONLY THE USER CAN:** the iPhone pass (ask for the tester job aid) · paste each relay's Gemini block into Gemini (optional, ~20 min) ·
"go multiplayer". Nothing else; every pick above is a CEO default.

**THE SLIM TRACK (user, 2026-12-18: "make everything very small as possible in the end game … delete some old files and clean up the
whole database and prepare for it to be potentially hosted and as little streamlined piece as possible that will need to be
downloaded each visit"). CEO plan, user may overrule.**
WHERE IT STANDS (measured 2026-12-18, v8.52; re-measure, never trust): play.html loads **70 files, 5.25 MB raw, ~1.42 MB gzipped**
(Pages gzips), plus the Preact CDN script and Google Fonts, and **nothing is cached on purpose**, so a return visit can fetch it all
again. Heaviest: `data/pool.js` 1.54 MB (but 137 KB gzipped), `engine/effects.js` 796 KB (274 KB gz) and `engine/parser.js` 709 KB
(250 KB gz): mostly comments, which gzip cannot remove. Single player also loads the multiplayer modules (net, lobby, servertable,
room, hub: ~200 KB raw) and the Circuit (~110 KB). The repo is 36 MB (docs 17 MB: mockup shots, the archive); players never download it,
but every thread clones it. Measure command (S1 makes it a tool): the loop in handoff 136's chat, `grep -oE '(src|href)=…' play.html`.

| # | step | what it buys | model · effort |
|---|---|---|---|
| S1 ✅ e3429e3 | **The repo diet + `tools/weight.js`**: a tool that prints what one visit downloads (files, raw, gzip), with a drill that fails if it grows past a pinned budget. Then delete the dead: `docs/crescendo/mockups/shots/*.jpg` (~9 MB; the reviews quote box measures, not shots), `experiments/`, `sim/`, `demo.js`, root docs nothing links (grep every name in code, tests, CLAUDE.md first), old `docs/` plans the ALPHA spec supersedes. History stays in git. No APP_VER (docs/tools only) | smaller clones, cheaper threads | sonnet · medium |
| S2 ✅ v8.56 | **The cache (a service worker)**: `sw.js` caches every file the page loads, keyed by APP_VER, so a return visit downloads only what changed (0 bytes on an unchanged version, and it plays offline). Registers only on https, never on `file://`; a new APP_VER drops the old cache; drill + drive (a second load fetches nothing). A release | the biggest per-visit win | opus · medium |
| S3 | ✅ v8.60 (handoff 147: the five multiplayer modules on demand, 146 KB off; servertable + the Circuit = S3b, see QUEUE) **Load on demand**: the multiplayer modules and the Circuit load when a player opens them, not at title. `test/ui-sync.test.js` guards the order; `test/wire.test.js` HEADLESS stays. A release | ~300 KB off the first visit | opus · medium |
| S4 ✅ v8.66 | **The pool diet** (handoff 154: fields only; 136 -> 82 KB gz; the card set kept, CEO default): `tools/pin-pool.js` writes only the fields the page reads and only the cards a precon list prints (the RULING of 2026-11-23); DATA_VER bump, server redeploy. A release | the biggest file, smaller | opus · high |
| S5 ✅ (v8.67, `tools/dbcensus.js`: one stale seek swept; the rest listed for the user) | **The database census, then the sweep**: read-only first: every Supabase table's rows and bytes (SUPABASE.md names them), what is stale (expired rooms, old test rows, `wontfix` reports' payloads). Then delete only what SUPABASE.md's own retention calls junk; anything else is listed for the user in ONE plain line. Never touch `fixed`/`seen` reports or ranked data | a clean, small database | opus · high |
| S6 ✅ v8.68 | **Hosting-ready**: `tools/site.js` copies exactly the files a visit loads (from `tools/weight.js`'s list) + `.nojekyll` into one folder, so the game can be hosted anywhere as a small static site; livecheck can point at it | "potentially hosted" | sonnet · medium |
| ? | **Shrinking the code itself** (stripping comments: effects/parser/judge would shrink by roughly half) is a BUILD STEP, which CLAUDE.md's one hard constraint forbids. It needs the user's word: a tool-generated, committed `min/` copy (like `ui/data.js`, checked by a drill, still runs from `file://`) is the CEO's recommended shape if the user says yes | ~0.5 MB gz | — |

**WHERE IT RUNS:** S1 right after R0 (cheap, sonnet); S2 after R3; S3 after R5; S4–S6 after R8. Slim steps are not engine threads:
they do not count toward the look-back cadence. Gemini's lens on a slim release: REGULAR (does anything load slower or break offline).
**Branch cleanup (2026-12-18):** 198 old `claude/*` branches are fully contained in main and safe to delete (6 more hold unmerged, weeks-old
work: kept). This session's push of the deletion was refused; the user can allow it, or delete them at github.com → Branches.

## PART 8 — THE VISUAL CHAPTER (CEO planning session, 2026-12-22, session_013xG9xCbDuMZaT6VUNDy7jp, from v8.99)

> "Don't overthink the ai 'smartness' - steer all our efforts in the visual department. I believe the card functionality and ai competence is in
> the green. The final stage is to continue to improve the visuals. Maximize and minimize and optimize. Add in any settings that the player can
> use to fine tune their experience such as hold time and notification time." (user, 2026-12-22)
> "The action needs to be clearly narrated and easy to follow, when multiple things happen they need to stack down the screen and pile up, each
> with their own timer of how long to disappear." (user, 2026-12-22)

**WHAT CHANGES (CEO reading, user may overrule):** the W1 bar's PILOT rows and the J106 pump family are CLOSED (the user's "in the green"); AI,
card and parser work starts only from a player's report. The three words order every step: **MAXIMIZE** = the moment that matters is bigger and
clearer; **MINIMIZE** = what does not matter now steps back; **OPTIMIZE** = no wait, no dropped frame, no needless tap.

**THE TEST EVERY VISUAL STEP PASSES (cheap, in this order):** a person new to FaB can say what just happened from ONE screenshot · nothing readable
shrinks and no tap target goes under 44 px · frames hold (`panfps` p95 ≤ 16.8 ms, run ALONE: with four drives beside it, it reads 33 ms) · the first
visit stays inside `test/weight.test.js` · it works with reduced motion and with Fine-tune at both ends · the look is judged from SHOTS a person opens
(one sheet: 375x548, 393x852, both engines), not from a drill alone (V1's form change passed its drill with the table left dark).

| # | step | word | what the player sees | model · effort |
|---|---|---|---|---|
| V1 ✅ v8.99 | The pile, Fine-tune, art ready early; J195 J196 J197 | all three | notices stack, each with its bar; tap or swipe closes one; ten settings; counters on cards; Arakni turns over into the new form | — |
| V2 ✅ v9.00 | **The table at rest.** The middle of the table is dark and empty between plays, and GO AGAIN touches the step pill on the chain. Give the rest state a purpose: the last thing that happened stays small in the centre until the next (who, what, result), the two arenas light up as they matter, one clear "your move" cue. Fix the pill collision, and the red priority band ("BRIAR'S PRIORITY"), which a third notice line covers by half at 390x699 | maximize + minimize | you always know whose move it is and what the last play did | opus · medium |
| **J200** ✅ v9.01 | **The Marked card** (user, 2026-12-22) on the marked hero's board, and J201's "chichichi" | maximize | you see who is marked, with the real card | opus · medium |
| V3 ✅ v9.06 | **The hit.** A hit, a full block, a prevented hit and a lethal hit must each LOOK different at a glance: size by damage, the life number travels, a blocked attack breaks on the wall. Reuse the director's beats (`KINDS.hit`), no new assets | maximize | damage you can feel; a block that looks like a block | opus · medium |
| V4 ✅ v9.07 | **Every state change has a look** (J197's class): a census of what the engine can change that the table shows only as words or not at all (counters ✅, forms ✅; then marks, frozen or tapped permanents, intimidated cards face down, auras about to leave, gear used up), then the missing ones, commonest first | maximize | nothing changes silently | opus · medium |
| V5 ✅ v9.08 | **The crowded table.** The LAYOUT idea (user, 2026-12-19): with the Coach on, its card and the newest notice cover the foe's board. Measure how much, then fold them into two icons with an unread dot, or move the Coach's card next to your hand | minimize | the foe's board is visible while you decide | opus · medium |
| V6 ✅ v9.09 | **The match-up look-back.** Screenshot census: every hero once on each side, six fixed moments each (opening, a payment, a wall of blocks, a hit, a busy board, the result; `probes/census.js` on this branch does the first five and flags cut words, dead pictures and broken rules: all 17 heroes were clean at 390x699 and 375x548 on v8.99), read as contact sheets; fix the worst five | all three | no hero looks worse than another | — |
| V7 ✅ v9.10 | **Speed.** First card on screen, tap to first response, and frame times on a slowed phone (4x) at the busiest boards; cut the worst (known: the first swipe of a match stalls 45 ms in Chromium, about 117 ms in WebKit, while the side pages are built). Pros: a two-tap turn where the rules allow it (auto pitch + hold "tap" today); ask what else slows them | optimize | faster first game, no stutter late in a long one | opus · medium |
| V8 ✅ v9.12 | **Outside the match.** Title, hero select, Review and result with the same care: one contact sheet, one critic pass, one release | maximize | the first ten seconds look like the game does | sonnet · medium |

**CADENCE:** one step a thread, V2 first. A report from the user goes before the step. Every third release is a look-back at the last three (shots,
three sizes) and asks Gemini for a REGRESSION round. After V4, ask the user which of V5 to V8 they want first: it is their eye the chapter serves.
**OPEN TO THE USER (defaults taken):** notices stay 4 s, 4 at once · auto pitch, auto pass and "All card art" (about 25 MB) are off until chosen.

## PART 9 — THE STRANGER'S FIRST HOUR (a PROPOSAL, CEO, 2026-12-24, at v9.12; the user has not chosen)

The visual chapter made the match clear to someone who watches it. This one asks whether someone who has never met it stays. The five steps come from the
IDEAS list and the tester's reports, not from new invention; each is one release, UI only.

| # | step | what the player gets | from | model · effort |
|---|---|---|---|---|
| W1 ✅ v9.15 | **The look-back** over v9.08 to v9.14 and its leftovers (QUEUE.md HANDOFF 198). Needs no choice | six releases that do not undo each other | cadence | opus · high |
| W2 ✅ v9.17 | **The sound of a match**: a defeat that does not sound like a win, a chain whose hits rise link by link, a tap that never sounds twice the same | you can hear how the game goes | J97 | opus · medium |
| W3 ✅ v9.18 | **The first five minutes**: a tutorial tip stops the foe's clock, points once at a card's four corners; a key for the symbols | nobody loses the thread in the first turn | J111 J114 | opus · high |
| W4 ✅ v9.19 | **Try it again**: from the Review, sit back down at the choice that cost the most and play it the other way | a loss teaches something in one tap | the ideas list | opus · high |
| W5 ✅ v9.20 | **The wide window**: title, menus and result laid out for a computer and a tablet, not a phone in the middle | it looks made for the screen it is on | R6, the tablet idea | opus · medium |
| W6 ✅ v9.21 | **The finish round**: Gemini's FINISH REPORT, the last fixes, and the user's word on showing strangers | a date | PART 1 | opus · high |

**Instead, on the user's word:** "go multiplayer" opens D1/D2 (PART 5, WEEK 2: design first, nothing launches).

## PART 10 — AFTER THE GAME (user, 2026-12-26; CEO planning thread, at v9.31)

RULING (user): "post game stuff - replay and highlights and a statistics such as value per card, damage per turn, damage left in deck, damage blocked etc. I don't
love the coaches review, I think we want to back off of the 'coaching' beyond the tutorial and give people the tools to figure things out on their own." On the
order: "You can choose the order on this stuff it is pretty trivial whatever is most efficient". The design: `docs/AFTER-THE-GAME.md`, mock `mockups/after-1.html`.

| # | step | what the player gets | model · effort |
|---|---|---|---|
| A1 ✅ v9.33 | the count, the Stats and Cards tabs; the Review and the Coach leave everything but the tutorial | the numbers, and no more grading | opus · high |
| A2 ✅ v9.34 | the replay: the real table fed from the record | watch any game again, play on from any choice | opus · high |
| A3 + A4 ✅ v9.35 | highlights with Watch; the last 30 games kept (one thread if A3 ships early) | the moments worth seeing, and last week's loss | opus · medium |
| B4b ✅ | a ranked table plays to the clock: shipped in v9.32, before A1 | per `docs/MULTIPLAYER.md` | opus · high |
| B4c ✅ v9.36 | the ranked line: the redial, the second pipe and the kept game at a ranked table | a ranked game survives a phone call | opus · high |
| A5 ✅ v9.37 | who gave each bonus (no wire change needed), then your numbers over many games | "which of my cards do the work" | opus · high |
| A6 ✅ v9.41, v9.42 | a replay as a link; Look back after a friend's game | show somebody that turn | opus · high |
| → | PART 11 | | |

## PART 11 — THE TWO DOORS: RANKED AND PUB (user, 2026-12-26; the same planning thread)

RULING (user): "For the multiplayer execution. Two game modes ranked or pub. Ranked then has draft or tournament. Pub has create or join and create has as many
options as we can think of including draft and tournament." Then: "add this to the queue for the next thread". The design: `docs/MULTIPLAYER.md` 4.0 and 4.2, mock
`mockups/mp-4-doors.html`. After A6, one release each; section 6 there is the reference. None opens multiplayer to the public.

| # | step | what the player gets | model · effort |
|---|---|---|---|
| B6a ✅ v9.45 | one rule sheet for a table, agreed in the lobby and kept in the record | a friends' table by its own rules | opus · high |
| B6b ✅ v9.46 | the two doors; the Pub's Create and Join (the list is open to everybody since v9.53, a password optional); waiting never stops play | one person online has a good evening | opus · high |
| B6c ✅ v9.49 | another round between two phones: best of 3, winner stays, open hands, take back a move | an evening, not one game | opus · high |
| LB ✅ v9.50 to v9.52 | look-back over B1 to B6 | every way a table can end says what happened and what to press | opus · high |
| B7a ✅ v9.53 | the draft in the engine, and a computer that drafts (paper: `docs/MULTIPLAYER.md` 4.3) | nothing yet to see | opus · high |
| — ✅ v9.54 | New Zealand time (user, 2026-12-27: "Time zone for everything should be New Zealand to try to please lss"); Sharp takes the surest win | table night at one hour everybody can read | opus · high |
| — ✅ v9.55 | two take-backs asked at once no longer wait for each other (J368); a password nobody can see is none (J369) | found by Gemini | opus · high |
| B7b ✅ v9.56 | the draft at a friends' table and in the Pub, between two phones, on a plain board | a draft with a friend | opus · high |
| — ✅ v9.57 | six reports (J372 to J377): Sharp plays the card that ends the game; a keyboard keeps its place | found by Gemini | opus · high |
| B7c ✅ v9.58 | the server hears of a ranked game before its deal | a ranked throw or draft that is walked out of is judged | opus · high |
| — ✅ v9.59 | five reports on the draft board and Look back (J387 to J391) | found by Gemini | opus · high |
| B8 ✅ v9.81 | its board, practice draft; Draft joins Create | a draft with friends, or alone | opus · high |
| B9: ✅ v9.83 Ranked is the draft · ✅ v9.84 seasons built, ASLEEP (the live database waits for the user's yes) · ✅ v9.85 "Same three", the search goes on (J550) · ✅ v9.86 the first row by the hand (J552) | seasons; Ranked becomes the draft | the Ranked door is whole | opus · high |
| B10 + B11 ✅ v9.87, v9.88 (against the computer; with friends behind the Pub's door). Ranked's door waits for Ranked | tournaments of 4 and 8 behind both doors | the shape is whole | opus · high, then medium |
| After the tournament ✅ v9.89 (J563 to J567): the Circuit's page is gone, a record behind each door, the daily among the heroes, tokens that fan, the gavel | less is more, from the user's phone | `docs/REFEREED.md` steps 1 and 2 done; the cut (3, 4) and Ranked's door wait for the user | opus · high |
| B12 | every mode on two phones, both engines, then the launch list | ✅ v9.90 (the walk), v9.91 (Ranked is open) | opus · medium |

## PART 12 — LESS IS MORE (user, 2026-12-28, at v9.59; the newest PART, it goes before PART 11's B8 to B10)

The user's words stand in QUEUE.md, HANDOFF 229. Cut before you add; a screen explains nothing it can show; let players find things.

| step | what | model | state |
|---|---|---|---|
| L1 | the opening (a tribute, the history, the mission), a quiet title, short menus, the player's colors | opus · high | ✅ v9.60, v9.61 |
| L2 | the table, the Circuit, the result and Look back say less; one or two things to find | opus · medium | ✅ v9.62 (words down 19%, not a third) |
| L3 | the relics: a paper on the classic board and the old docs, then the steps it names | opus · high | R1 ✅ (the paper, `docs/RELICS.md`) · R2 ✅ (livecheck plays play.html) · R3 ✅ v9.64 (`data/site.js`) · R4 ✅ v9.65 (the drills play the live page) · R5a ✅ v9.66 (the old board is gone, its links live on) · R5b ✅ v9.67 (the sweep) · R6 ✅ v9.68 (old plans to the archive). **L3 is done, and PART 12 with it** |
| L4 | a look back: a stranger's first ten minutes, start to finish, on a phone | opus · medium | ✅ v9.63 |
| — | player and tester reports, v9.64 to v9.78 | opus | ✅ (CHANGELOG) |
| — | J527 (a player, 2026-12-31: "ensure split cards are presented horizontally (unless they are in the hand)"), with J528 to J530 and J532 to J534 | opus · medium | ✅ v9.79 |
| L5 | what the page still carries: exports nobody reads, a margin under the weight limits | opus · medium | ✅ v9.80 (612 KB to 564 on a first visit, 141 to 124 before the title). **PART 12 is done**; B8 waits for the user's yes |

## RULINGS LOG (this thread, all user 2026-12-03)
Sideboarding at the Daily · presets per matchup + turn order, recommendations "very important" · matchup analysis + AI round
before board brute force · over-block / withhold-reaction / hold-blues-vs-arcane / cut to 40 · ranked draft order as M15 ·
timeout = most-played · Bo1 · 1 min sideboard · ranked = people only · secret id + public id + 24-char name, community honor,
guard only injection · one mirror pick · announcer longer + all effects · lean server (SERVER-LEAN.md) · tournament as M17 ·
RPS retired · one unified Elo · channel buttons + times (a play / confirm blocks / confirm a payment = 1 s, 2026-12-04; every prompt-sheet answer + Concede ≥ 1 s, 2026-12-04) · 15:15 clock, 0:00 loss, sudden death < 30 s both, back burner ·
opening flow · campaign = every matchup x turn order, you choose order · hero select on one screen · hand reorder arrows ·
threatened damage red · sideboard guide notes · 1 s preview hold · thumb-first menus · ALPHA phase, public, branding ·
mirrors on the Field · pre-match record · random unbeaten match button · Smash-style select · the Road retires into THE FIELD.

**Later rulings:** 2026-12-18 (user, later): "we need to prepare to, make everything very small as possible in the end game. So, you need to delete some old files and clean up the whole database and prepare for it to be, potentially hosted and as little streamlined piece as possible that will need to be downloaded each visit." (PART 7's SLIM TRACK S1–S6; comment-stripping needs the user's word on the no-build rule: CEO default, user may overrule). 2026-12-18 (user, opening the week): "Clean up the mess from our final sprint and then make a plan to learn from the results if possible." · "the goal was to continue to find ways to observe the final product from different lenses such as newbie, regular, pro, critic and fine tune the overall end product and make it even more visually stunning." · "write a prompt for the Gemini agent with every relay from now on if you think it's useful." (PART 7: the lens rotation, PROMPT-GEMINI.md, every relay's report ends with a Gemini block: CEO default, user may overrule). 2026-12-16 (user, again with the relay prompt): "add in an extra step where we really look back at the interface and the controls and compare it to Melee again, and try to tie everything up and keep improving the overall look of everything." (the same ask as 2026-12-15, so it is a STANDING CADENCE: one look-back thread after every 3 engine/rules threads; P19b shipped v8.43; P19c follows P5g4–5: CEO default, user may overrule). 2026-12-16 (user, with P19's relay prompt): "That sounds good the initial visual impact of the game on the player is extremely important as is the overall responsiveness and intuitive nature of the flow. Tap in to the true spirit of flesh and blood and bring the action to life! Appreciate u" (P19 shipped the duel behind the table; P19b, one tap less per paid play, is next: CEO default, user may overrule). 2026-12-15 (user, CEO relay prompt): "add in an extra step where we really look back at the interface and the controls and compare it to Melee again, and try to tie everything up and keep improving the overall look of everything. And now that we've learned a little more" (WEEK 1's P19, the Melee look-back, scheduled as the next step, ahead of P5g4: CEO default, user may overrule). 2026-12-14 (user, a rules ruling): "Topsy turvy I think both players should be affected" (Topsy Turvy's flip covers both decks; tools/approx.js `topsy-turvy-flips-every-deck`, stated at v8.28). 2026-12-12 (user): no ranked or multiplayer launch yet; polish single player first (testing, the CR, the AI vs
2026-12-16 (user, in chat with the relay prompt): "I don't understand the iPhone checklist or the choice you want me to make see if you
can make an executive decision or request new permissions to finish the checklist. Otherwise, keep a running 'tester job aid' that I will
request before my next testing session." → CEO (handoff 130): T12 = A + B (CEO default); the checklist became `docs/TESTER-JOB-AID.md`
(main), one plain line per phone-only check, kept by every thread; no permission reaches an iPhone from the container.
the player), validating every card line and every relevant CR rule through AI training; then multiplayer: seasonal ranked hero
draft, ranked 4- and 8-player tournaments, casual public lobbies with every mode, and a time solution (Arena's rope considered). PART 5. Also 2026-12-12 (user): multiplayer is NOT gated; the user is the only tester
of the single-player version. Also 2026-12-12 (user): the Dummy leaves the game; every hero gets a TUTORIAL (a mirror match with extra text, the log,
the coach, and heuristics and mnemonics from the best strategies found); keep perfecting the AI in every matchup, explore deeper strategies and
win conditions, and prepare new players for ranked. The torch is handed over for the week; testing goes through the inbox. PART 5's tutorial track.
2026-12-21 (user, a real Enigma game via the inbox, J182, v8.91): "Should manifest muscle get +1 from the aura creation or only tokens count? Please double check. Also id like to turn off the auto pitch feature" — planned R31/R32 (QUEUE.md HANDOFF 181): a rules check against the pinned card text, and a per-device "ask before paying" switch in the Menu (CEO default: default on as today, user may overrule).
2026-12-21 (CEO, R31, v8.94): J177 fixed (the Coach names a damage number only when it holds on 3 deals). R32 opens with J182 (1), the user's Manifest Muscle question, as a rules check (OPUS high).
2026-12-22 (user, the progress review, passing on Gemini's notes on the loop): standing rules in the repo, Jxx lists and seeds in each round, a shrink check, a regression pass. All taken (`docs/PLAYTEST.md`). J182 answered: Manifest Muscle is right as built, and the auto-pitch switch exists (Menu > Quick pay, v8.77). Run order now R32 to R35 in QUEUE.md HANDOFF 183.
2026-12-22 (user, a real Enigma mirror via the inbox, J189, v8.94): "Uphold tradition needs to tell you which of your spectral shield tokens is the one on the chain" — fixed v8.95.
2026-12-22 (user, J190, same game): "I think we should wait until the board is full to stack tokens " — planned as R33 (NOW).
2026-12-22 (CEO, R32 ✅, v8.95): J187, J131/J182 (Quick pay says so once), J189; the inbox cut from 44 seen rows to 12. Run order now R33 (J190) · R34 (Coach at the table) · R35 (words) · R36 (look-back) in QUEUE.md HANDOFF 184.
2026-12-22 (CEO, R33 ✅ v8.96, R34 ✅ v8.97): J190 done (tokens apart until the row is full); the Coach comes to the practice match, off until switched on (CEO default, user may overrule). Run order now R35 (words) · R36 (look-back) in QUEUE.md HANDOFF 185.
2026-12-22 (CEO, R35 ✅ v8.98): plainer words from the Coach and the Review (J184 J180 J183 J185 J122 J123). Next: R36 (look-back, the W1 bar re-measured, the first REGRESSION round) in QUEUE.md HANDOFF 186.
2026-12-22 (user, opening this thread): the visual chapter, quoted at the top of PART 8. Also: "I wish we could make some kind of preload of all the card images so there is no delay" (v8.99: both decks before the match, all art as a switch) and "you can only over pitch if you can under pitch first" (checked: CR 1.14.3b, a card may be pitched only while it helps pay; the engine had it right, the page now shows it).
2026-12-22 (user, real games via the inbox, v8.94): J195 "We need visuals for +1 counters on auras" · J196 "give us a little x or make it so we can close notices with swipes" · J197 "We still need a dramatic announcement whenever arakni changes forms" — all three built in v8.99.
2026-12-22 (user, a real Arakni v Enigma game via the inbox, v8.99): J199 "The current phase of the turn needs to be moved in front of the priority bar" (v9.00: the band is gone, nothing covers the phase) · J200 "Find the actual mark token and put it on the marked hero's board" (v9.01: first in the marked hero's row and on that hero's board page).
2026-12-23 (user, opening this thread): "our budget has a little more room than usual so don't be afraid to push the limits for now" — V4 runs at high effort. (CEO, V3 ✅ v9.06): follow the number; the lethal blow is seen for the first time. Next: the look-back, then V4, whose census is measured (`probes/silent.js`).
2026-12-23 (CEO, V4 ✅ v9.07): nothing changes silently (`ui/change.js`); the look-back over v9.03 to v9.06 was clean. The user is asked which of V5 to V8 comes first; default V5, the crowded table.
2026-12-24 (CEO, V5 ✅ v9.08): the Coach stands beside your hand in one of four places, not behind an icon: the call is the lesson and is read without a tap; the notices step back to lines once the move is yours. Next by the table: V6 at opus high (it carries the look-back, J215, J216 and the foe's hand count), then V7, V8; the user may reorder.
2026-12-24 (CEO, V6 ✅ v9.09): about 300 shots of 17 heroes read as sheets; the worst were not looks but words: damage named the wrong card, questions asked in the engine's words. J215 J216 fixed, the foe's hand is a number, the R36 rows closed. Next by the table: V7 speed, at opus high while the budget has room, then V8; the user may reorder.
2026-12-24 (CEO, V7 ✅ v9.10): the title comes before the engine (4G 1.7 → 0.9 s), a first visit downloads the game once (2.8 → 1.4 MB), the first swipe does not stall (Chromium only: WebKit never did), and the Speed setting reaches the computer's thinking time. The user is asked about comment-free copies (1.4 → 0.6 MB), which bends "no build step"; default no. Next: V8 at opus high, then the look-back over v9.08 to v9.11 and a new chapter.
2026-12-24 (CEO, V8 ✅ v9.12): the result wears the face and the light of whoever won, the pad opens with the game as a line, the Review shows cards and how much a choice weighed. The visual plan is done. Next: the look-back, then PART 9, which is a proposal: the user picks or reorders.

2026-12-24 (CEO, the user's ask, v9.13): the two board pages lie on the hero's own playmat, turned to its owner, every gap even at 29 phone sizes. Next: the look-back (W1), then the user picks from PART 9.

2026-12-24 (user, while v9.15 was being checked): "Feature request - single player progress included in save state" — built the same day as v9.16: the backup file carries everything a player builds alone, the game in progress included.
2026-12-24 (CEO, W1 ✅ v9.15): the look-back. No release had undone another; the notices' words were the fault, and every one was read. CEO defaults, the user may overrule: the title says ALPHA once; a hero has one short name on the table; on restore the file's settings and sideboards win and a game in progress here stays. Next: W2 (sound). Asked of the user: does PART 9's order stand, and should the save follow the player by itself through the server?
2026-12-24 (CEO, W2 ✅ v9.17 and W3 ✅ v9.18, one thread): a chain climbs and a loss sounds like one; the tutorial opens on a card's four corners, the foe waits while anything is being read, and the rules sheet teaches before it defines. CEO defaults, the user may overrule: the foe also waits under the menu and the life pad at a table played alone; tips stand on your side of the table. Next: W4 (try it again).
2026-12-25 (CEO, W4 ✅ v9.19): from the Review, one tap sits you back down at a choice with the same cards; when that turn is done both tries lie side by side. CEO defaults, the user may overrule: a second try is not a game (no record, no save slot); the Coach keeps quiet until you have chosen; every priced turn has the button, not only the costliest. Next: the look-back over v9.16 to v9.19, then W5 (the wide window).
2026-12-25 (user, opening this thread): "Full screen mode works great now and I was able to load my save up no problem" (job aid lines 44, 55, 56 off the list). And from a real Blaze game via the inbox, J233: "We need a representation of how many energy counters blaze has on her" (v9.20).
2026-12-25 (CEO, the look-back and W5 ✅ v9.20): a hero's counters are on the table and a spend says its price; tips are one line on a short phone; a computer and a tablet have a layout of their own. CEO defaults, the user may overrule: you sit on the left on a wide window; lists and settings stay a narrow column. Next: W6, the finish round, PART 9's last step.
2026-12-25 (CEO, W6 ✅ v9.21): the finish round; PART 9 is done. Every question is in plain words, and the drives that were always red are green. CEO defaults, the user may overrule: the sheets say "the extra effect" and leave the naming to the card's text; the opponent pick no longer counts steps. Asked of the user: is it time to show strangers, and to whom first? Next chapter, one of: the front door, puzzles, multiplayer design (QUEUE.md HANDOFF 203, step 2). Until they answer: the first hour, walked.
2026-12-25 (user, opening this thread): "Front door then multiplayer don't spend any time on puzzles for now!" This answers HANDOFF 203's question, orders the next two chapters, and parks Daily Lethal (PART 4, S2).
2026-12-25 (CEO, the front door ✅ v9.22): a link shows a picture and one sentence, a first visit says what this is, and the first three results ask what was unclear. CEO defaults, the user may overrule: strangers are shown the game in small circles first, drafts in docs/ALPHA-ANNOUNCE.md, nothing posted; the question stops after three games or one answer. Next: PART 5, WEEK 2: D1 and D2 in one thread as docs/MULTIPLAYER.md, design only, then the look-back, then B1.
2026-12-25 (CEO, D1 and D2 ✅, design only): `docs/MULTIPLAYER.md` with three mocks. ITS SECTION 6 REPLACES PART 5's B1 to B11 as the build order (LB, B1 to B12, model and effort each). CEO defaults, the user may overrule: the rope 75/45/30 s and two candles of 45 s; the third default loses; Last Light; each phone calls its own time, signed; per-game signed heads come before the rope on the wire; ranked becomes the draft; seasons by quarter; open tables stored nowhere; a table night. Five questions are with the user, each with a default. Next: the look-back over v9.19 to v9.22, then B1.
2026-12-25 (CEO, LB ✅ v9.23): the look-back, with a friend's link that works on an empty phone. NOW: B1, the clock in the engine.
2026-12-25 (CEO, B1 ✅ v9.24): the rules of time in the engine, nothing on the table yet. CEO defaults, the user may overrule: the rope belongs to a DECISION, not a tap; both clocks under 30 s stop at once; a cup level at Last Light plays on turn by turn, four at most, then the dice. NOW: B2, a game survives a phone call.

2026-12-25 (CEO, B2 ✅ v9.25): a friends' game survives a phone call; both phones keep it and call back by themselves. CEO defaults, the user may overrule: the kept game is offered for three days as "Back to your table", under Single player; a tab the phone threw away goes straight back; no Reconnect button. The second pipe is a step of its own (B2b). NOW: B2b.

2026-12-25 (CEO, B2b ✅ v9.26): two phones whose networks cannot reach each other play over the server's channel, sealed end to end. CEO defaults, the user may overrule: the key rides in the link, so a link cut short after the four letters has the direct way only; the direct way gets 8 seconds first. NOW: B3.

2026-12-25 (CEO, B3 ✅ v9.28, both halves in one thread): each move of a two-phone game carries the seconds it took, and both phones sign the game after every move, so neither can add a move for the other or take one back. No game is timed out yet. CEO defaults, the user may overrule: B5 (the rope on the page and a practice clock against the computer) comes BEFORE B4 (the judge's clock), because it is the first part the user can feel alone; opus · high while the budget has room (user, 2026-12-25). NOW: B5, then B4.

2026-12-26 (CEO, B5 ✅ v9.29): the practice clock. Against the computer, off until switched on in the Menu: 75, 45 and 30 seconds, two candles of 45, 15 minutes in all; the third time the clock has to play for you, the game is lost. CEO defaults, the user may overrule: your time starts when the table has finished telling what happened and stands still behind the menu, the notepad or a tip; only your minutes are shown; today's challenge has no clock. The user, the same day: "We are under utilizing Gemini feel free to extend the prompts" and "our budget has a little more room than usual". NOW: B4, the judge's clock, opus · high.

2026-12-26 (CEO, v9.30, the same thread): Gemini's J256 and J257, the big card beside the plate and two boards.

2026-12-26 (CEO, B4 ✅ v9.31): the judge's clock. A phone that goes quiet in a ranked game has two minutes of silence for the whole game, then it loses; a cut line costs nobody the game; when two phones tell two stories the server replays both. CEO defaults, the user may overrule: 2:00 at ranked tables between two phones (the older 7:30 stays where the server referees every move); a phone that answers is given time and is not charged for it; two appeals a seat. NOW: B4b, the ranked table plays to the rope and the minutes, opus · high; then B6, open tables.

2026-12-26 (CEO, planning thread, design only, no release): PART 10, after the game. CEO defaults, the user may overrule: the Review leaves the tutorial too; five stats, both sides; their hand is hidden in a replay until you switch it on; the last 30 games are kept; recommended boards stay. NOW: A1, before the ranked clock.

2026-12-26 (CEO, the same planning thread, design only): PART 11, Ranked and Pub. CEO defaults, the user may overrule: Ranked has no options; games with changed life, a head start or open hands go in the history and earn nothing; every rule that is not Standard is shown before you sit down; a friend's link is a Pub table only the link opens; watching a game comes last. B4c takes the place of B4b, which shipped in v9.32.
2026-12-27 (CEO, B6c ✅ v9.48 + v9.49, one deploy): another round, best of three, open hands, a move taken back. CEO defaults, the user may overrule: the loser chooses who starts (the tournament rules' own habit); a hero stays for the whole match; a table waits an hour between two games; open hands and moves back are practice and count toward nothing; a move cannot come back once a card was drawn or shown, a deck changed or chance was asked. Next: LB, then the draft.

2026-12-26 (CEO, B4b ✅ v9.32): a ranked table plays to the clock. Both players see both ropes and both 15 minutes; a move after the time is refused by both phones and by the server; when a phone goes quiet a card says the judge is timing it. Not open to the public. CEO defaults, the user may overrule: the clock cannot be switched off at a ranked table; the pictures run on the player's own time, two seconds free, cut short after four.

2026-12-26 (CEO, A1 ✅ v9.33): Look back is live. After a game: five numbers for both players, a chart turn by turn, every card that did something, and "Play from here" on every turn with a choice in it. The Coach speaks in the Tutorial only. CEO defaults, the user may overrule: a bonus counts for the attack it was added to; a card that only helped shows a dash; damage past 0 life is shown apart.

2026-12-26 (CEO, A2 ✅ v9.34, A3 + A4 ✅ v9.35): any finished game against the computer can be watched again on the real table, played on from any choice, and its few best moments are one tap away; the last 30 stay on the phone. CEO defaults, the user may overrule: five highlights at most, from both sides, by the numbers alone; 30 games; friends' games are not kept yet. Next: B4c, at opus high.
2026-12-26 (CEO, B4c ✅ v9.36): a ranked game now survives a lost connection and a closed page, and two closed networks can meet. Ranked stays closed to the public. CEO defaults, the user may overrule: a page that comes back with no line waits 25 s before it may play on; time away counts as if awake. Next: A5, first without a wire change (the engine's own listeners), then the numbers over many games.
2026-12-26 (CEO, A5 ✅ v9.37): Look back names the card behind every bonus, and a hero's page and the sideboard open your numbers over the last 200 games. CEO defaults, the user may overrule: a gift stands beside its giver in gold and is never added to a total; cards are ranked by what they did and nothing says what to do about it; 200 games. v9.38 the same day: the plain shield goes before the one with counters (J284, asked by a player), Highlights counts lethal damage once (J283). Next: the player chooses which ward is spent (J284), at opus high; then the computer learns to attack Spectra auras (J286, J287, Gemini), then A6, a replay as a link.
2026-12-26 (CEO, v9.39 and v9.40 ✅, two player reports and one of Gemini's): the player chooses which ward stops the damage (J284); the last play leaves the table when the next turn starts (J292); the computer attacks Prism's auras (J286 to J288), measured as neutral in strength and shipped for what the player sees. CEO defaults, the user may overrule: no question when the wards are alike; the computer gives up only an attack of 3 power or less at Steady. Next: A6, a replay as a link (measured: about 1,000 characters, 1,339 at worst), at opus high.
2026-12-27 (CEO, A6 ✅ v9.41 and v9.42): a finished game against the computer can be sent as a link, and Look back works after a friend's game too. CEO defaults, the user may overrule: whoever opens a link gets a replay and may play on from it, and nothing of theirs is written; after a friend's game there is no replay, because their hand stays theirs. NOW: B6a, one rule sheet for a friends' table, opus · high.
2026-12-27 (CEO, v9.43 ✅): the middle of a computer's screen stands together (J301), Sharp goes for the win against a nearly dead Prism (J303), and Gravy wears his own gloves (J305, a player). CEO defaults, the user may overrule: old games replay in the gear they were played with.
2026-12-27 (CEO, v9.44 ✅): the attack stays on the table when an instant answers it (J315), and an iPhone's short middle can be read (J281); both the user's reports. CEO default, the user may overrule: in a short middle "Any blocks?" leaves once a blocker is declared, and a sum with no defence is not written.
2026-12-27 (CEO, B6a ✅ v9.45): a table between two phones plays by the rules its host chose, and the friend reads them before sitting down. CEO defaults, the user may overrule: Standard comes first, so a friends' game has a clock unless it is switched off; that clock stands still while a phone is away; another starting life or a head start counts nowhere but in the history; slow is 120 seconds a turn, fast is 40. NOW: B6b, the two doors and the Pub, opus · high. Its list of tables is a public door: built, then opened by the user's word.
2026-12-27 (CEO, B6b ✅ v9.46): Multiplayer is two doors, and whoever waits plays the computer until a bell rings. CEO defaults, the user may overrule: the list of open tables is built whole and stays closed behind one line until the user says yes; until then the Pub offers the search for the next player and a friend's link; a stranger has 20 seconds, a friend all the time there is; "Not now" and silence both take the table off the list; table night is a guess at Saturday evening in America. NOW: B6c, another round between two phones, opus · high.
2026-12-27 (CEO, LB ✅ v9.50): the look-back over multiplayer. 42 ways a table between two phones ends were enacted; nine of them left somebody waiting or told them something untrue, and none does now. CEO defaults, the user may overrule: a silent phone is given 30 seconds before the first card; a player who does not answer there may be left after 45; the draft is built in three steps (engine, two phones, board) instead of two. NOW: B7a, the draft in the engine, opus · high. v9.51 the same day: a card read out of a pile lies on top of it, and three sentences Gemini caught. v9.52: a turn that drew cards can no longer be taken back.
2026-12-27 (user, v9.53): "Pub list open to all but adding a password should be an option". Done the same day. (CEO, B7a ✅ v9.53): the draft is in the engine, with a computer that drafts; nothing yet to see. CEO defaults, the user may overrule: a draft needs nine heroes; six wrong passwords rest a table for a minute; the password itself is never sent. NEXT: three reports that Sharp walks past a win (J355, J357, J358), opus · high, then B7b, the draft between two phones, opus · high. Ranked stays closed until the user says so.
2026-12-28 (CEO, B7b ✅ v9.56): two friends can draft their heroes. CEO defaults, the user may overrule: 15 seconds a call, 30 a ban or a pick; out of time takes the marked hero; one game to a draft, another round drafts again; a draft is kept for an hour on the phone. v9.57 the same day: six reports. NOW: B7c, the server's half, opus · high.
2026-12-28 (CEO, B7c ✅ v9.58): a ranked game counts from the moment both players sit down; whoever gets up or goes silent before the first card loses it, and a phone call costs nothing. CEO defaults, the user may overrule: from sitting down and not from the first ban (a lost coin toss is no reason to look again); 30 seconds a throw, 15 to say who starts. Five small-phone reports the same day. NOW: B8, the draft's real board and the practice draft, opus · high. Ranked stays closed until the user says so.
2026-12-28 (user): "Transition into a less is more efficiency cycle": PART 12. (CEO, L1, v9.60): the opening, the colors, the quiet title. CEO defaults, the user may overrule: the opening plays once per phone; one color is found with a first win as Dorinthea; B8 to B10 wait.
2026-12-28 (CEO, L2, v9.62, run on Sonnet 5.6): the pages say less and one thing is unwritten. CEO defaults, the user may overrule: L2 is closed at a fifth fewer words, not a third; the Field keeps its 1st and 2nd labels; the NEWBIE round's asks for more words were declined.
2026-12-29 NZ (CEO, L3 step R1, no release): `docs/RELICS.md`. CEO defaults, the user may overrule: Table Talk goes with the classic board; L4 goes before R2 to R6. (user, the same day: they do not remember what "Make sure the" was; closed.)
2026-12-29 NZ (CEO, L4, v9.63): a stranger's first ten minutes. CEO defaults, the user may overrule: the first tutorial shows the goal, not the plan; counts and records wait for a first game.
2026-12-29 NZ (CEO, L3 step R2, no release): the live check left the classic board. Open for R5: play.html has no recovery sheet, the classic page has.
2026-12-29 NZ (CEO, L3 step R3, v9.64): the version and the lists are one file. CEO defaults, the user may overrule: the opening waits while a table or a saved game does; the title's sword keeps a half-length button (J416).
2026-12-29 NZ (CEO, L3 step R4b, v9.65): the last eleven drills left the classic board. CEO defaults, the user may overrule: a refusal stands in the middle of the screen; no recovery sheet until ranked opens; R5 is two threads.
2026-12-30 NZ (CEO, L3 step R5a, v9.66): `index.html` is a small redirect. CEO defaults, the user may overrule: every old link opens the new page, a table link included; the weekly tap sweep of the old board is gone; the tester's five small faults go before the sweep.
2026-12-30 NZ (CEO, v9.68 and L3 step R6): a phone on its side is asked to turn; the old plans are archived. CEO defaults, the user may overrule: the game stays upright-only; a clock runs on under the picture.
2026-12-30 NZ (CEO, v9.69): the computer uses its last armour, looks for a way to live, and finishes a game within reach (J424, J425, Gemini). A player's report opened the AI for this one step; it is closed again. CEO default, the user may overrule: Steady gets the armour rule too, the rest is Sharp's.
2026-12-30 NZ (CEO, v9.72, Gemini's computer reports): a blocker pays for nothing, and Sharp sees the wall. CEO defaults, the user may overrule: Steady still does not look ahead (J478) and does not gamble on a hidden card (J477). J500, a player's ask for hold times by button color, goes first in HANDOFF 243.
2026-12-30 NZ (CEO, v9.73, a player's ask J500): a hold time for each color of button. CEO defaults, the user may overrule: "white again" is read as "and white too"; every color still starts at 1 s; the left end of the slider is a plain tap.
2026-12-31 NZ (CEO, v9.74, Gemini's desktop reports): Escape goes back one layer, the hover card steps aside from the board, the portraits lose the card's black border. CEO default, the user may overrule: the hover card may stand to one side of its card, a little smaller. Live.

2026-12-31 NZ (a player, J519, at v9.73): "Can you add one or two more  feminine color schemes like pink and lavender ". Planned: HANDOFF 246, brief 1.

2026-12-31 NZ (user): "Gemini's mailbox. Can you make a folder in the repo where you can send Gemini responses to the reports she submits. Then modify the relay and the handoff to inform your future selves to send responses back to gem I want you two to be able to communicate a little better". Done: `mailbox/` on this branch.
2026-12-31 NZ (user): "We are fully in the opus extra gear now. Cruising on the highway at 100mph. We have some usage to go through. Get in your groove and let's win this relay race!! Please maximize communications with gem, you guys have each other to make this even more fun and even better for all of us!! Thank you thank you good luck and have fun!" (CEO, v9.79 ✅): J527 to J530, J532 to J534. CEO defaults, the user may overrule: a split card lies small across its own cell in a pile and a deck list; a friend's open Sideboard is waited for without a limit, a ranked one for 30 seconds; the name over a hand card stays (J533).
2026-12-31 (user, answering "May the draft chapter start?"): "Get in your groove and let's win this relay race!! Please maximize communications with gem ... Draft it up!! This should be the fun part :)" (CEO, B8 ✅ v9.81, v9.82): the draft's board and a draft against the computer. CEO defaults, the user may overrule: no row of ten marks, each side's own five places instead; the computer likes other heroes every evening, which costs it about one game in a hundred; it takes about a second a word (Gemini, J544) and gives you no clock; the button stands in Single player beside Random.
2026-12-31 (user, the same words to the next thread; the question "May ranked seasons start next?" is not answered in them) (CEO, B9 ✅ v9.83, v9.84): Ranked is the draft; seasons written, proven offline and asleep. CEO defaults, the user may overrule: a player who looks for a ranked game may practice a draft meanwhile, and the bell brings them back; whoever does not hear the bell is not seated and loses nothing; Season 1 is January to March 2027; a finish among the first three stays on a player's line for good.
2026-12-31 (user, answering "May the ranked seasons start? May I start on tournaments for 4 and 8 players next?"): "Go for the tournaments and start the 'alpha' season! Amazing work!!!!" (CEO, B9 awake; B10, B11 ✅ v9.87, v9.88): Season 1 runs to 31 March 2027 (New Zealand); tournaments of 4 and 8 against the computer and with friends. CEO defaults, the user may overrule: any number of players may hold a hero; the first ban is secret; the computer takes every empty chair at the start; the other tables are real games of the quick hand, and no result is told before your own game is over; with friends 30 s a word, three minutes alone at the table and you go through, a host who is silent for three minutes may be stood in for; a game between two people is watched by nobody; on screen it is a "tournament".
2026-12-31, three reports from a phone at the table: "Let's remove the circuit button. Make the records for single/multi exist behind those buttons. Squeeze the daily challenge into the single player side of things as well." (J563) · "Runechants should group together and fan out and add a quantity marker to the stack" (J564) · "runechant tokens only can group up not fully stack until the board is full" (J565). Done: v9.89 ✅. CEO defaults, the user may overrule: the record's word is "Your record" on both sides and stands nowhere before the first finished game; the daily is two faces on one tile; every token that comes in numbers fans, not Runechants alone; a game the host may settle wears a gavel and no word.
2027-01-01 (user): "Scrap the old table and launch if you're ready!! It's go time!!" (CEO, B12 ✅ v9.91): the refereed table is gone, Ranked is open and says so in the game; the words for the world are in `docs/ALPHA-ANNOUNCE.md` and the posting is the user's. CEO defaults, the user may overrule: the door says who is looking, or table night (Saturday, 7 pm in New Zealand) on the reader's own clock; the link's card says what the game is and promises no coach; an edited sideboard is kept by Done alone (J587). Waiting for the user's word: the ranked tournament; J589 (the sides of the table by who goes first).
2027-01-02 NZ (user, answering "Shall I start the ranked tournament after 'Your record'?" and "Do you want the new look for the ranked table?"): "Yes and yes for the questions. That was my idea with the colors and draft order!" (CEO, v9.92 ✅, v9.93 and v9.94 ✅ in one deploy): "Your record" is six numbers a side; left is whoever goes first, in every mode, in the two colors each player picks; the ranked tournament is open. CEO defaults, the user may overrule: the rule of sides holds in practice and with friends too; your own board never turns round, only its page changes place; Look back keeps "You" first; whoever stays silent at the flip gets "first"; the switch in Your record says "Multiplayer". The tournament: eight chairs, it begins three minutes after the fourth sits down or at eight; 30 seconds for "Are you here?"; empty chairs are byes and never computers; a bye or a no-show moves no rating, every game that was begun does; two minutes for somebody who does not come; getting up in the middle loses the game; one gathers at a time.
2027-01-02 NZ (a wish of the user's, carried by Gem, J598): "Daily Challenge Live Results Database & Realtime Board" (one row a player and day, the first finished run counts, how many played and won, a polling fallback; "No rush at all"). It waited for the user's own yes, because something would leave the phone outside a ranked game.
2027-01-02 NZ (user, typed, answering "shall the Daily Challenge show how everybody did today?"): "Yes, show how everybody did in the Daily Challenge!" and then: "Launch them both as soon as they pass!" (CEO, v9.95 ✅): how many have played, how many won, what a win took on average. CEO defaults, the user may overrule: no list of names; one nameless row a phone and day, and the phone is believed; yesterday still counts; before you play the page says two numbers, afterwards three.
2027-01-02 NZ (user, typed, opening a thread): "We are fully in the opus extra gear now. Cruising on the highway at 100mph. We have some usage to go through." and "Please maximize communications with gem, you guys have each other to make this even more fun and even better for all of us!!"
2027-01-02 NZ (user, the JUDGE!! button, J604): "The boards need to be mirrored left/right when the player is going second" (CEO, v9.96 ✅): your board and theirs, left to right; the rows stay (CEO default, user may overrule: mirrored, not turned round as under the stream's camera).
2027-01-02 NZ, 7 pm: THE FIRST TABLE NIGHT WAS EMPTY (no search, no chair, no Pub table). CEO, v9.96 ✅: the hour goes into the reader's own calendar (`table-night.ics`), the search says how long it has waited. The next one: Saturday 2027-01-09. Telling people outside the game is the user's.
