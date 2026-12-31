# Dawnblade AI — Architecture

Dawnblade AI is a fan-made, non-commercial training tool for the Flesh and Blood
Silver Age (SAGE) format: a player against an AI-piloted hero, or two players
at a table over a link. It is in no way affiliated with Legend Story
Studios. Flesh and Blood™ and set names are trademarks of Legend Story
Studios®. All card names, card text, characters, and artwork are © Legend Story
Studios.

> **THIS FILE IS A MAP, NOT A SPEC.** It says what is here; it asserts nothing. `CLAUDE.md` is the working manual and wins.
> Counts are not written down; each has the command that gives it.

## How we use FaB materials (the Talishar logic)

Talishar holds no special license. It operates as an unaffiliated fan project
under LSS's published Terms of Use for game and studio assets: it credits every
card image "© Legend Story Studios," displays a clear non-affiliation
disclaimer, is free to play, and sells nothing bearing LSS assets. Dawnblade AI
follows the same posture. Concretely: the disclaimer above appears in the app
and every repo README; card images, if displayed, are credited to LSS and never
baked into merchandise or paid features; the project stays free. The rules
engine itself is the safest layer of all, because game mechanics are not
copyrightable — the code here is entirely original and implements procedures,
not card text. (Orientation, not legal advice.)

**The engine implements procedures; the cards are read, never written.** No card
effect is hardcoded anywhere in this repository. Card text is the public
community dataset's, pinned verbatim, and is interpreted by a parser, so what ships
is a reader — not a transcription of anyone's rules text. That is the golden
rule in `CLAUDE.md`, and it is also why the legal posture above is comfortable:
the only card text in the repo is fetched data, pinned and never authored.

## What we take from Talishar's workflow

Talishar is split into a backend that owns all game logic and a thin frontend
that renders state. Card data lives apart from the engine, and each card is
wired to engine behaviour rather than containing logic itself. We keep the
split; we do not keep their two entry points.

The equivalent contract here is **one pure reducer**:

```js
judge.reduce(state, action, seat) -> { state, error }
```

`engine/judge.js` owns the CR turn structure and is a pure function of state and
a serializable action, which is what lets the same engine back the page, a
replay, a self-play harness and a networked peer without modification. A client
draws `view(state, seat)` (`engine/view.js`: what that seat may know), and
`engine/wire.js` serializes the state.

Where we diverge from Talishar deliberately: **cards are not wired to behaviour
by an association table.** `engine/parser.js` reads the printed text at runtime
(`classifyClause` for one sentence, `fxParse` for a whole card) and emits ops
that `engine/effects.js` resolves. Implementing a card therefore means teaching
the reader a printed *shape*, never adding a row for a card name. When a card
does something new, the fix is always a parser rule.

## The one hard constraint

**No bundler, no framework CLI, no dependencies.** `play.html` loads plain UMD scripts with ordinary `<script src>` tags;
Preact and htm come from a CDN at exact versions. GitHub Pages serves the repository root as-is, and the whole thing
runs from `file://`: open `play.html`, that is the setup. `index.html` is a small page that sends every old link there.

`min/` is the one thing a tool writes for the page: copies of `ui/`, `engine/` and `data/site.js` without their comments
(more than half the download), made by `node tools/strip.js` and committed, line for line with the sources. Edit the
sources, never `min/`; `test/strip.test.js` fails a stale copy.

`npm` only runs the test suite and the offline tools (`node --test`, zero dependencies). `test/sync.test.js` holds the
load order, `test/ui-sync.test.js` that no page file re-declares an engine export.

## Engine layout

```sh
ls engine/*.js                                   # every module
grep -oE '"min/engine/[^"]+' play.html | sort -u  # what the page loads
```

`test/wire.test.js` holds the ledger — a module is either loaded or declared
`HEADLESS`, so crossing that line is one deliberate edit.

**The rules**

| module | what |
|---|---|
| `judge.js` | the CR turn structure as `reduce(state, action, seat)`. Phases, steps, the combat chain, costs, legality |
| `effects.js` | **the one copy of the card semantics.** `runOps`, `execute`, `linkPumps`, `linkPayload`, the end phase. Phase-free on purpose |
| `parser.js` | the reading eye. `classifyClause`, `fxParse`, every printed-shape reader and keyword predicate |
| `priority.js` | who may act, right now. CR-grounded and counter-intuitive where the CR is |
| `types.js` | what a card *is*, off its structured type array — where it may be played from, in which window, where it goes afterwards |
| `build.js` | how a seat becomes a hero: the deal, the equipment slot rules, the three powCard builders |
| `sides.js` | the shape a second human can occupy — the per-side field ledger |
| `prompts.js` | the choice machinery. Eight spec-driven variants; runs no effects and touches no resources |
| `game.js` | pure state helpers: deck parsing, equipment wear, gear slotting, ally life |
| `cards.js` | deck entry → database record, and which printing a card wears |
| `invariants.js` | the guard rails. A judge that audits the **state**, not the cards |

**The seats and the session**

| module | what |
|---|---|
| `sparring.js` | a seat as a policy: `act(game, seat) -> action`. Reads **no** card text — it proposes and `judge.legal` disposes |
| `local.js` | a session with no network: the merged engine, played alone; `pace` / `onStep` (v7.18) let a board show the other seat's actions one at a time |
| `announce.js` | the announcer (`docs/archive/TABLE-TALK.md` is where it began): one accepted action and the states either side, as what is said across the table (`say`, never naming a card the viewer may not see) and the pad's life marks (`marks`) |
| `lobby.js` | the pre-game negotiation — hero, throw, sideboard. Write-once, so it needs no sequencer |
| `rps.js` | the pregame throw |
| `rng.js` | a seeded, pure, serializable random source. One seed per match |

**The wire**

| module | what |
|---|---|
| `wire.js` | the game as one JSON object, and the fingerprint that proves two phones agree |
| `net.js` | the session: handshake, sequencing, desync detection, resync, reconnect. Names no transport |
| `room.js` | the only file that knows a network exists. PeerJS over WebRTC, loaded lazily |
| `pipe.js` | the second way to a friend's phone: a PeerJS-shaped line over the server's broadcast channel, sealed end to end (play.html only) |
| `report.js` | **JUDGE!!** — the whole board written down |

**Not rules**

| module | what |
|---|---|
| `advisor.js` | the first Coach's call: pure move evaluation, state in, words out |
| `actions.js` | **headless.** A blank reference reducer — six actions over cards with no rules text, kept as proof that `priority.js` can drive a whole game with no card semantics in it |

The table above names the first modules, not all of them: `CLAUDE.md` "Engine map" has one line for each.

## One board

`engine/judge.js` runs the turn (phase / step / priority) and `engine/effects.js` resolves the cards. Until v9.66 there
was a second board, the trainer on the old `index.html`, and most of the comments that speak of "both boards", "the
trainer" or `mode` / `bphase` are about it (`docs/archive/RELICS.md`, `LESSONS.md`).

## Card data pipeline

Card stats are never typed from memory. **One pinned copy feeds both the game
and the drills** — RULING (user, 2026-11-02), "pinned pool only" (v5.74).

`tools/pin-pool.js` writes `data/pool.js` — raw upstream records from the-fab-cube's
`flesh-and-blood-cards` `develop` branch, in the database's own schema, never
authored:

```sh
node -e 'console.log(require("./data/pool.js").length)'
```

It is a script, not a `.json`, because Safari and Chrome refuse `fetch()` of a
local file over `file://`: the page loads it with a `<script src>` (it assigns
`window.DAWN_POOL`), and under Node it is `module.exports`. The page's own tag names
`min/data/pool.js` (v9.80, `tools/strip.js`): the same cards with only the fields
`mapDbCard` reads, held equal field for field by `test/lightpool.test.js`. `readPool()` in
`test/helpers/extract.js` slices out the JSON array for a fresh copy.

The page's loader (`engine/cards.js`, asked by `ui/session.js` `openDb`) maps the records into the engine's shape. There
is no download and no card cache: the phone plays exactly the text the drills tested, and errata reach a player only
when a release re-pins. `DATA_VER` (`data/site.js`) bumps when the loader's schema, field handling or source changes;
`test/loader.test.js` pins the field list. `test/poolreach.test.js` deals through the page's own loader and asserts that
every name it asks for is in the pool.

That file is why `npm test` needs no network and skips nothing. Before it
existed a fresh clone ran 749 passes and **304 silent skips**, which hid 22 pool
cards that had stopped resolving. `test/loader.test.js` pins the count *and* the
claim it stands for: every card a match can deal resolves out of the pinned file
with no live database in the process.

**Upstream moves under you.** The dataset is the-fab-cube's `develop` branch and
it is edited — one editorial pass reworded **138 of this pool's 405 cards**
(measured at v3.00; 22 of them stopped resolving, in production, while every
tool here reported success).
`test/drift.test.js` is the one drill allowed to read the live wire; it compares
what the *parser* makes of each database rather than the text, so a rewording
read identically is not an event. Refresh with `node tools/audit.js --refresh`
at the start of a release cycle, read the drift, then re-pin with
`node tools/pin-pool.js` — since v5.74 that re-pin is the only way new card
text reaches a phone.

## How much of the pool is actually read

Coverage is not faithfulness, so there are several instruments and each asks a
different question. None of them is the others' substitute.

```sh
npm test          # every drill, no network. `# fail 0`, `# skipped 5`
npm run audit     # how much of each card's printed text the parser READS
npm run fairness  # is any card STRONGER than printed? (one-sided, on purpose)
npm run sweep     # hero abilities, tokens, rulings understood but not built
npm run scenes    # does the card DO what it prints? (drives it, reads no text)
npm run anchors   # which parser READERS has the pool never reached?
npm run play      # self-play games, with the invariant judge on every state
npm run cup       # the same instrument as a bracket; `npm run eight` to READ one
node tools/approx.js   # the approximation ledger — every stated deviation
```

**The approximation ledger is where "what this does not model" lives**, and it
is data with a drill behind it rather than prose: every record carries a status,
a CR rule and a probe that *drives the engine*. A
`stated`/`open` record's probe asserts the deviation, so it goes red the day
somebody closes the gap — which forces the record to be updated rather than
leaving a stale sentence behind.

## Where the real documentation is

| file | what |
|---|---|
| `CLAUDE.md` | **the working manual.** Conventions, traps, and every rule that cost a real bug. The accurate one |
| `CHANGELOG.md` | per-version history, newest first |
| `QUEUE.md` (branch `findings/queue`) | the handoff: current state and what to pick up next |
| `LESSONS.md` | the long-form why behind every rule in `CLAUDE.md` |
| `docs/archive/` | finished plans and old handoffs (`HANDOFF.md`, `FINISH.md`, …) |
| `docs/crescendo/README.md` | the page: its files, its design, the drives |
| `docs/MULTIPLAYER.md` | two phones: time, modes, the Pub, ranked |
| `CR-INDEX.md` | every CR rule this project cites, and whether a drill guards it |
