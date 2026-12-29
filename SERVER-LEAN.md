# Server lean — the browser plays, the server keeps score

**Status: the plan as ruled (user, 2026-12-03). What is built of it, and what is open: `docs/MULTIPLAYER.md`.** This is the reference for every server-side decision
from now on. Read it with `SUPABASE.md` (what Supabase is for) and `docs/archive/ROADMAP-MULTIPLAYER.md` (the first plan's phases).

## The ruling

> "I want to run as lean as possible when it comes to having a lot of players at a time and overall usage of
> resources should lean toward players storing a bulk of the engine in their own browsers with tightly
> compressed game state files being the only thing hitting our matchmaking/ladder framework." — user, 2026-12-03

**The one-line rule: the browser runs the game; the server is touched to MATCH players and to RECORD a result,
and otherwise only when a result is disputed.** Every new server feature is checked against this file. A design
that calls the server once per game action is wrong by default.

## What the server does — and nothing else

| job | when | size |
|---|---|---|
| matchmaking / lobby | once per queue entry | a few hundred bytes |
| WebRTC signaling (PeerJS) | once per match | handshake only; game traffic is peer to peer |
| draft relay (ranked + tournament) | once per draft step | tiny; see "Drafts" below |
| result submission | once per player per game | the game RECORD (below), well under 1 KB gzipped |
| Elo + name update | once per ranked result | one row |
| dispute replay | only on disagreement or a spot check | one engine replay, server side |

**The game record is the seed and the log, not the state** (SUPABASE.md §2, measured: three whole self-play
games were 517–797 bytes gzipped). The record is `{matchId, DATA_VER, APP_VER, heroes, board hashes, first,
seed commitments + reveals, log}`, gzipped, plus the final `wire.hash`. Never upload snapshots: they are 10–100x
larger and rot with `DATA_VER`.

**What it costs now:** the server table referees EVERY action (a function call per `reduce`); those same three
games had 280–470 actions each. Lean is two submissions per game. The per-action referee is not deleted: it
becomes the DISPUTE REPLAYER (the same bundle, `tools/supabase-bundle.js`, run on a whole log at once).

## How hands stay hidden without a server referee

`docs/archive/ROADMAP-MULTIPLAYER.md` fact 4 said ranked needs the server to hold the authoritative state. This plan replaces
that with **commit, play, reveal, audit** — and should update that fact when built:

1. **Commit.** Each seat makes a private seed, shuffles ITS OWN deck with it, and sends only a hash of the seed
   (and of its sideboarded board). Shared randomness (coin flip, "at random" across seats) is a joint seed:
   both commit, both reveal, XOR.
2. **Play.** Each client runs `judge.reduce` on a state where the foe's hidden zones are OPAQUE uids. A card's
   identity travels in the action the moment it becomes public (played, pitched, revealed, blocked). An effect
   that lets you see a foe's hidden card is answered by its owner, to you only. An owner's choice from a hidden
   zone is the owner's prompt (as J28 needs anyway). This is the big engineering piece: the reducer today
   assumes full state. `HIDDEN-HANDS.md` and `view.js` (`laMask`, `determinize`) are the starting point.
3. **Reveal.** At game end both seats reveal their seeds. Each client replays the whole log against the revealed
   decks and checks the final `wire.hash`.
4. **Audit.** Both submit the record. **Agree → Elo updates with no replay. Disagree, missing, or a spot-check
   draw → the server replays.** The record that does not reproduce loses. Not revealing = forfeit. The spot-check
   rate is a cost knob (start small, raise it if cheating shows up).

Accepted limits (community honor, the user's ruling on identity applies here too): a player can run the AI in
another tab as a helper; we do not engineer around it.

## Ranked modes the server serves (rulings, user 2026-12-03)

**The design is now `docs/MULTIPLAYER.md` (2026-12-25): the 1v1 draft runs between the phones, the server times only silence.**

**Ranked 1v1 (best of 1, people only).** Flip winner takes draft order OR turn order; the loser gets the other.
Draft: G ban, P ban, G ban, P ban, G pick, P pick, G pick, P pick, G pick, P pick. Each player may make ONE mirror
pick (picking a hero the foe already holds). 10 s secret choice of 1 of your 3 (timeout = your most-played of the
three) → reveal → turn order → 1 min sideboard (presets + recommendations). **Rock-paper-scissors is RETIRED for
now (user, 2026-12-03)**: the flip decides; `docs/archive/ROADMAP-MULTIPLAYER.md`'s 2026-11-07 RPS plan is superseded.

**Tournament (ranked).** 4 or 8 players, single elimination, 2 or 3 Bo1 rounds, one champion. The whole group
drafts together: NO mirror limit (8 players x 3 picks would exceed the hero pool anyway), each player has 1 ban
and may skip it, first pick round = 2 heroes each, final pick round = 1. Pick order: **simple random**, **30 s
per pick**. Each player secretly chooses 1 of their 3, then **the whole bracket is revealed at once**. **ONE unified
Elo** for tournament and solo queue (all rulings user, 2026-12-03).

**Ranked clock:** 15 minutes per player, counting while they hold priority (`docs/ALPHA.md` §2). The clock runs in the
browsers; every logged action carries its time and both peers time each other, so a dispute replay can check it.

**Drafts are server-light:** a draft is ~10 tiny messages. The server relays and timestamps them (the timers must
not trust a client clock); the secret choice is a commit (hash) at the 10 s mark and a reveal after both commit.

## Identity (rulings, user 2026-12-03)

- A **secret player id** is made on a raw first visit and kept in the browser; the player backs it up locally
  (export/import file). It is sent ONLY with a ranked result, ONLY to the server, never over PeerJS to a foe.
  The server stores a HASH of it, so a leaked table cannot impersonate anyone.
- **Display name**: any text up to 24 characters, changed as often as the player likes, sent with every Elo
  update (the server updates it when it changed). No policing of duplicates, smurfs, imposters or profanity.
- **The one guard: no code injection.** Names render as text only (Preact escapes; never `innerHTML`,
  `dangerouslySetInnerHTML`, or a name in a URL/attribute unescaped); the server strips control and invisible
  characters, enforces the 24, and uses parameterized queries only.

## Client side of "lean"

- The engine, card pool and AI already ship to the browser (`data/pool.js`, `engine/*.js`) — that IS the bulk.
  Keep it cacheable: assets are content-stable per release, so the browser cache does the work.
- **Recommended sideboards** (QUEUE item 10c) are computed offline and shipped as a static data file — zero
  server cost per player.
- Card images: preload both decks' images at match start (the decks are known); this also serves the announcer.

## What to measure before and after

Per game: server function invocations, bytes up/down, DB rows written. Per day: invocations at N concurrent
games. The target is a constant number of server calls per game, independent of game length.

## The record, measured (v7.85, M13 S5a)

`lobby.leanRecord` on four self-play lean games (`test/leanaudit.test.js`'s harness; build id and match id included):

| matchup | commits | record gzipped | raw JSON | dispute replay (Node) |
|---|---|---|---|---|
| Kayo / Dash | 516 | 1036 B | 11.7 KB | 546 ms |
| Azalea / Boltyn | 371 | 964 B | 8.7 KB | 366 ms |
| Gravy / Fai | 435 | 1005 B | 10.0 KB | 428 ms |
| Viserai / Prism | 624 | 1174 B | 14.1 KB | 623 ms |

The log alone is 565–769 B; the rest is the commitments and openings (~350 B of hex that does not compress). Dropped
from the 1 KB target on purpose: a record without its commitments cannot be anchored (it could carry a whole forged
game), and a per-commit hash (16 hex) would be ~10 KB — one chain over them all replaces it. Revealed cards (`rv`) stay
out: the whole game holds the cards. A replay's CPU (~0.6 s for a long game) is the number to watch against the edge
function's limit: disputes and spot checks only. Re-measure with the replay before raising the spot-check rate.


## The server takes the record (v7.86, M13 S5b — server half)

A **lean ranked table** (`create` with `ranked:true, lean:true`) keeps three things and plays nothing: each seat's lobby
commitments (`commit`, write-once, sent BEFORE the foe sees them), each seat's record (`submit`, ≤ 32 KB JSON), and the
result. Per game that is **4 calls** (2 commits + 2 records) whatever the game's length, against one call per action
(280–620) on the refereed table. Two equal records anchored to the stored commitments settle with **no replay**; the
replay (~0.4–0.6 s CPU, the number to watch against the edge limit) runs only on unequal records, a lone record past
2 minutes, or a 10% spot check (`RECORD_SPOT`). Still open (S5c): the page opens no lean ranked table yet; a phone must
check its foe's lobby commitments against the `commit` answer; a seat that never commits or records is not yet a forfeit.

## The page plays lean ranked (v7.87, M13 S5c — the default since v7.92; `?lean=0` opts out)

The page's ranked finder (unless `?lean=0`) seeks `lean: true` and sits as a LEAN SEAT (`DawnServerTable.open({lean})`: join, `commit`, `submit`;
no subscription, no frames). The game is a lean room at the table's own PeerJS id (`DawnRoom.leanIdFor`; seat 0 hosts, seat 1 redials). Each seat
posts its commitment before the foe sees it, and nothing is dealt until the server holds the commitments the lobby was shown. Both phones post
their records; the first asks again until it hears the result. **8 calls a game** in the drill (2 joins, 3 commits, 3 submits; 202 actions).
**The default since v7.92** (`?lean=0` asks a refereed ranked game): 014_seek_lean.sql keys the queue by kind (a `lean` column; the 5-argument
`seek_step`), so a refereed seeker can no longer take a lean seek the function then refuses. Still open: a seat that
never commits/records = forfeit (the claim path); heroes in a lone record are its own word; a host's pending PeerJS claim is not released by
`dispose()` before the foe connects; ~~a reload loses `deckSeed`~~ (v9.36: the game is kept, docs/MULTIPLAYER.md "B4c as built"); invocations and replay CPU measured on the real edge.


## A silent foe forfeits (v7.94, handoff 63 item A3; since v9.31 the judge's clock)

**v9.31 (B4):** a phone that goes quiet in the middle is timed by `{op:"call"}` and signed heads, 2:00 a game, with no replay; `claim` is for a deck
never opened and for two stories that cannot both be true, and a game in the middle now has a verdict instead of a dispute; the heroes are bound at
`commit`. The reference is `engine/court.js` and `docs/MULTIPLAYER.md` "B4 as built". What follows is how it was before.

`{op:"claim", table, seat, key, record, turns?}` on a lean table takes the seat's HALF record (`lobby.js leanRecord {half}`: its log, its own
deck seed — it must open the stored commitment; the server never shows a half). The page posts it when the foe never opens its deck
(`REVEAL_MS`) or the lean link stays down mid-game for `CLAIM_GRACE_MS`. With the other seat's record or half on file, each half is filled
with the other's seed and the records settle as before. A lone half waits the forfeit limit, then the silent seat forfeits (`how:"forfeit"`).
**Without per-move signatures a game that stopped in the middle cannot be refereed:** a filled half that replays legally but unfinished
disputes the game (no rating); a full record that stops early is still a liar. So the worst a quitter can force is a dispute (before v7.94 a
quitter who never revealed left no result at all). (v9.28: both phones now sign the game after every move and `commit` stores their keys; the server does not read them yet, B4 in `docs/MULTIPLAYER.md`.) Still open: per-move signatures (would let a mid-game split be judged: the seat the game
waits on loses, as on the refereed table); a record's heroes are its own word (bind them at commit); a seat that never commits forfeits nothing
(until v9.58: once both have sat, `sit` and `say` judge it, docs/MULTIPLAYER.md "B7c as built").
