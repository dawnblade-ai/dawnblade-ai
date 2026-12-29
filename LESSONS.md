# LESSONS.md — the long-form history behind every rule in CLAUDE.md

**Archived 2026-10-31.** Until v5.49 this file WAS `CLAUDE.md`. It had grown to
~14,000 lines (~200,000 tokens), and because CLAUDE.md is loaded into every
session and every helper agent and re-read on every step, it had become the
single largest cost of working on this project. It was moved here word for
word; the slim core that sessions load is the new `CLAUDE.md`.

**Search it, don't read it:** `grep -n -i "<topic>" LESSONS.md`. Each section
is headed with the version that wrote it. Comments in the code that say
"CLAUDE.md's …" refer to this file. New lessons go to the top of
`CHANGELOG.md` and, when they are long-form, here.

---

# Dawnblade — Flesh and Blood AI Training Sim

A single-file browser game: a Flesh and Blood sparring simulator where the player
pilots a real hero deck against an iron-armored training dummy, with an AI advisor
("Claude's call") reading the board.

**It plays DAWNBLADE, a fan-made sub-format of Silver Age (declared 2026-09-26).**
The pool is FROZEN at the fifteen Chapter 1–3 precons as printed, and it does
NOT follow Silver Age's rolling ban list or its seasonal hero bench: a card
Silver Age has banned stays legal here. That is `data/formats.json`, held by
`test/formats.test.js`. **Do not "fix" a banned card out of a deck list.**
Silver Age's own legality is recorded BESIDE the format (`silverAge.banned`),
and is `null` until the desktop task in `DESKTOP-TASKS.md` fills it.

**Live at:** https://dawnblade-ai.github.io/dawnblade-ai/ (GitHub Pages)
**Current version:** v5.49

---

## The one hard constraint

**No build step. Ever.** No bundler, no ES modules, no framework CLI, no
`package.json` build. The site is served directly by GitHub Pages and opened on an
iPhone; React and Babel come from CDN `<script>` tags. Everything must run exactly
as authored, including from `file://`.

**What ships is `index.html` + `engine/*.js`** (changed in v2.20 — before that it
was literally one file). The engine modules are plain UMD scripts loaded with
ordinary `<script src>` tags, which is *not* a build step and costs nothing at
runtime. What it buys is that a shared function exists **once**. Until v2.20 every
shared function was hand-copied into `index.html` and a test kept the two copies
textually identical; that guard caught real drift (`boardRed`) but the duplication
was a permanent tax on every engine change, and it silently missed anything nobody
remembered to list (`makeSide`, `freshHist`).

Load order (`parser.js` must precede `advisor` / `cards` / `prompts`, which take it
as their factory argument), then a small plain-JS **bridge** lifts the engine's
exports into the bare names the babel blocks call. `test/sync.test.js` guards all
of this — see "The no-mirror rule" below.

File structure inside `index.html`:
- one `<style>` block (single `</style>` — CSS is appended before it)
- a plain data `<script>` — CDN paths, `APP_VER`, `DATA_VER`, `HEROES`, `DECKS`, etc.
- the `engine/*.js` `<script src>` tags + the bridge (plain JS, **not** `text/babel`,
  so there is no ambiguity about scope — it declares real globals with `var`)
- `script0` (`text/babel`) — loader, card resolver, UI shell
- `script1` (`text/babel`) — trainer: Ticker, ChainLink, CardFrame, Battle, WinPanel,
  Loadout, Pregame, App

Both babel blocks are compiled as *scripts*, not modules, so their top-level `const`
becomes a global `var` — which is how `script1` sees names declared in `script0` and
in the bridge. Do not "fix" this into modules; it is load-bearing.

---

## Card data — the golden rule

**Never invent or hardcode card effects.** Card text streams at runtime from the
public Flesh and Blood card database and is parsed by `classifyClause` / `fxParse`.
If a card does something new, the fix is *always* to teach the parser to read its
text — never to special-case the card by name.

### THE TEXT IS UPSTREAM'S, AND IT MOVES UNDER YOU (v3.00)

The corollary of the golden rule, and it cost 22 cards before anyone priced
it. The database is the-fab-cube's **`develop` branch**: it is edited, and
the game fetches it live. Between v2.84 and v3.00 an editorial pass reworded
**138 of this pool's 405 cards** — contractions expanded, "it" resolved to
"this", "its owner's deck" to "your deck", "or greater" to "or more". The
parser survived 116 of them. **22 stopped resolving, in production, and every
tool here reported success**: coverage printed a lower number without
comparing it to anything, the fairness sweep is one-sided toward cards that
are too STRONG, and `npm test` skipped.

- **`data/pool.json` is the pinned pool** — **797 records**, every card the
  pool can reach, written by `tools/pin-pool.js`. **Fetched data, never
  authored.** The whole drill suite reads it, which is why the suite now
  needs no network and skips nothing. **That sentence read 764 for
  seventeen versions** while the file held 797, and it was the only place
  the number lived — so `test/loader.test.js` pins it now, together with
  the CLAIM it makes: every card a match can DEAL resolves out of the
  pinned file with no live database in the process. A count alone says
  nothing about reach (a pool missing one deck entry is the same number
  and a broken fixture), and that drill is deliberately UNGATED, because
  *the suite needs no network* is exactly the property it states.
- **The GAME still streams the live database.** Pinning the fixture must not
  pin the player, or errata stop reaching anybody.
- **`test/drift.test.js` is the ONE drill allowed to read the live wire.** It
  compares what the PARSER makes of each database rather than the text, so a
  rewording read identically is not an event, and it covers cards, **hero
  passives and tokens** — written for deck entries alone it would have missed
  Dorinthea, whose ability stopped being recognised entirely. Refresh with
  `node tools/audit.js --refresh` at the start of a release cycle.
- **READ BOTH WORDINGS.** `DATA_VER` keys a localStorage cache, so a player
  who opened the game last week holds the OLD text while a player opening it
  today gets the new; the two populations coexist until every cache turns
  over. `parser.js`'s `SYNONYMS` table levels the recurring idioms in one
  place — **every entry a synonym of one printed form, never a change of
  meaning**, which is why `has` is levelled only where it governs a pump and
  never where it asks a question ("if this has 3 rust counters"). Where the
  two wordings are genuinely not synonyms, widen the anchor instead.
- **An UNANCHORED match hides an unbuilt clause.** Stir the Aetherwinds read
  `full` because one loose regex consumed a whole sentence and modelled half
  of it; upstream splitting that sentence in two is the only reason anyone
  found out. Its tier is `part` now, on purpose.

- `DATA_VER` (e.g. `"sage-v13"`) keys the localStorage cache. **Bump it whenever the
  loader's schema or card-field handling changes**, or users will run on stale data.
- Printed keywords (`card_keywords`) and *granted* keywords (`granted_keywords`) must
  stay separate. Merging them caused the Kayo bug: conditional go-again was granted
  unconditionally.
- **`card_keywords` is a keyword INDEX, not a claim of unconditional possession
  (v2.31).** It lists every keyword *appearing* on the card, including ones the
  text only grants conditionally — so keeping it apart from `gkw` is necessary
  but **not sufficient**. Seeding `fx.ga` straight from it gave **27 pool cards
  unconditional go again against their own printed text**: Buckwild went again on
  an empty pitch zone, and Runerager Swarm logged *"condition not met"* and then
  went again anyway. Go again keeps your action point, so it is the most valuable
  keyword in the game to get wrong.

  The discriminator is the printed **layout**: the database puts real keyword
  lines in their own paragraph, so a printed go again stands alone on a line
  while a granted one sits inside a sentence. If the text never mentions it at
  all, trust the list. 77 cards keep it, 27 lose it, and the conditional path
  still grants it when the condition is actually met.

### THREE KEYWORD PREDICATES, THREE QUESTIONS (v2.84)

Reaching for the wrong one is how a keyword gets granted off raw text.

| | asks |
|---|---|
| `hasKw` | it appears ANYWHERE — list or text. **Deliberately loose and load-bearing**: 58 pool cards grant go again inside a sentence and really do gain it |
| `hasKwNow` | …and no `if`/`unless` gates every mention of it |
| `printedKw` | the card **CARRIES** it as printed rules text — nothing about whether it currently applies |

**An ADDITIONAL COST cannot be conditionally granted**, which is what
`printedKw` exists for. Boost is printed on the card or it is not — so
*"when you boost a card"* (Hyper Driver) and *"the next attack you boost
this turn"* (Re-Charge!) are **references to the mechanic**, and `hasKw`
answers TRUE for both. Offering their controller boost's cost is strictly
stronger than printed.

The trainer escaped only because `maybeBoost` also tests `isAttack` and
both cards are Mechanologist **non-attacks** — an accident, not the rule.
A non-attack that genuinely printed Boost would be wrong there.

---

## Versioning & release

- `APP_VER` bumps by 0.01 per release. It is displayed in-game.
- **v2.0x line starts at v2.01** (2026-07-22): marks the engine/ extraction +
  pool audit system. Below 2.0 = single-file-only history; 2.0+ = engine/ and
  index.html co-exist under the sync-guard rule (see below).
- After any change: validate (below), then **`git push origin main` — that IS the
  deploy.** `origin` is `git@github.com:dawnblade-ai/dawnblade-ai.git` over SSH,
  and GitHub Pages serves `main` at the root of the repo, so a push is live in
  about a minute. There is no build and no upload step.
  **Verify the push, not just the tests:** a Pages site can serve `index.html`
  and 404 every script, which looks fine until a tap does nothing. Check the
  URL returns 200 *and* that **every script the page actually loads** does.

  **DERIVE THE COUNT, NEVER STATE IT.** This line read "all 15 `engine/*.js`
  files" for a long time and the real number was 21 — the ledger grew and
  the sentence did not, which is a doc claim rotting (v3.41). The page loads
  every module except the HEADLESS ones, so ask the file:

  ```sh
  grep -o '<script src="engine/[a-z]*\.js"' index.html | sed 's/.*src="//;s/"//' | sort -u
  ```

  **AND WHEN THE LIVE URL IS UNREACHABLE, SAY SO** rather than reporting the
  deploy verified. A sandbox whose egress policy denies `github.io` can still
  check the half that causes those 404s — that every script tag resolves to a
  file in the PUSHED commit (`git cat-file -e origin/main:<path>`), and that
  `.nojekyll` is present, which is what makes Pages serve the files as-is.
  That is a real subset of the check, not the whole of it, and the difference
  belongs in the report.
  (Until 2026-08-03 this repo had no remote and the file was hand-uploaded
  through GitHub's web UI, which is why 55 commits read "Add files via upload".)
- **The per-version summary lives in `CHANGELOG.md`, not in `index.html`.** Until
  v2.32 it accumulated inside the `APP_VER` comment, which reached 14,723
  characters on one line and shipped to every player on every page load. Add a
  new section at the top of `CHANGELOG.md` and keep the `APP_VER` comment to a
  single sentence.

---

## Validation — run before every ship

Fast path, no network, run on every change:
```
npm test
```
This is `node --test "test/*.test.js"` — **3710 drills** at v5.49.
`# skipped` must read **0** with a live database cached, and **5** without
one: those five are `test/drift.test.js`, which reads the live wire on
purpose. Anything else skipping means a fixture went missing. **The
number is a PIN, not a constant** — it went 4 → 5 at v4.32, when the
*upstream has published* probe joined that file, and CI asserts it so
that moving it is a deliberate edit in both places.

**AND THAT NUMBER IS RE-DERIVED, NEVER TRUSTED** — it read **2264** for
long enough that the suite had grown by forty drills underneath it, which
is a doc claim rotting exactly as the engine-module count did (v3.41).
The suite prints it:

```sh
npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)'
```

**READ THE SKIP COUNT, NOT ONLY THE FAIL COUNT (v3.00).** Until v3.00 a
fresh clone ran this as **749 passes and 304 SILENT SKIPS**: every drill
that needs a card gated on `tools/.cache/card.json`, a 22MB download that
is gitignored. "1053 green" therefore meant "green on the machine that had
happened to fetch" — and on a clean clone it was hiding 22 pool cards that
had stopped resolving and a card sitting in two zones on the merged path.
The pool is pinned in `data/pool.json` now (`tools/pin-pool.js`), so the
suite needs no network and skips nothing. **A drill that skipped is not a
drill that passed.**
1. **Bracket balance** on both `text/babel` blocks (`test/html-balance.test.js`).
   String- and template-literal-aware, not regex-literal-aware — the
   offending regexes are pre-neutralized inside the checker.
   It also rejects an **orphaned comment terminator** (a block comment
   closed twice, so the prose after the first close becomes code). That is
   not hypothetical: it shipped in v2.27 and broke the page completely
   while all 338 drills stayed green, because the orphaned prose happened
   to contain balanced brackets. **Bracket balance alone cannot see it.**
   A regex ending in a star-slash looks identical to that, so add any new
   one to the pre-neutralize list rather than weakening the check.
2. **Deck integrity** (`test/decks.test.js`): exactly 15 decks, each deck +
   gear summing to exactly 55 cards.
3. **Parser/game/advisor drills** (`test/parser.test.js`, `game.test.js`,
   `advisor.test.js`): `weaponCost`, `classifyClause` conditionals, the `{p}`
   pump parser, the Kayo printed-vs-granted regression, equipment wear, the
   fxParse memo gotcha.
4. **No-mirror guard** (`test/sync.test.js`): every engine module is loaded,
   `parser.js` loads before its dependents, the bridge lifts every name the
   trainer calls bare, and — the real check — **no engine export is re-declared
   inside `index.html`**, which would silently shadow the module. It also pins
   the engine/trainer **name collisions** (`endTurn`, `other` — `you` was
   retired in v2.24); see "The no-mirror rule" below.
   **It scans raw source, comments included**, so English prose that reads
   like a call trips it: a comment saying "both refusals it can give (…"
   made the guard report `give` as an unbridged bare call. Reword the prose
   rather than weakening the scan — same discipline as
   `html-balance.test.js`'s pre-neutralize list.
5. **Multiplayer groundwork** (`test/sides.test.js`, `test/priority.test.js`,
   `test/rps.test.js`) — see "The two-player migration" below.
   **`test/actor.test.js`** is the actor/perspective ledger: it fails if a
   MIGRATED rules function still reaches for `you(`/`opp(`, and if a PENDING
   one has quietly stopped — see "ACTOR vs PERSPECTIVE" below.
6. **The sync layer** (`test/wire.test.js`, `test/net.test.js`,
   `test/actions.test.js`) — serialization round-trips, the rules
   fingerprint, and two sessions driven at each other over a loopback
   with packet loss, desync and reconnect. See "The sync layer" below.
6a2. **The counter clock** (`test/ctrclock.test.js`) — the three printed
   halves of a permanent on a counter clock, the reprieve, and the pool
   census pinned as SETS. See "A PERMANENT ON A COUNTER CLOCK" below.
   **`test/crank.test.js`** is its keyword half and the on-hit SUBJECT
   census; **`test/noopvoice.test.js`** holds every `noop` reason that
   can reach a pool card to reading as game text, because `runOps` prints
   it verbatim into the feed.
6b. **The Phase 1 rebuild** (`test/build.test.js`, `test/judge.test.js`,
   `test/types.test.js`, `test/sparring.test.js`, `test/journey.test.js`, `test/loader.test.js`,
   `test/fuzz.test.js`).
   `build.test.js` asks the two questions the eight-gear bug proved
   nobody was asking: is the loadout LEGAL, and is the build SYMMETRIC.
   `judge.test.js` drives **two real precons at each other** and watches
   a whole game — the first drills here that see a game rather than a
   clause. `sparring.test.js` holds the seat policy to its contract:
   every action legal, no card text, deterministic, and the winner
   following the hero rather than the chair. All skip cleanly without
   the cached DB.
   **ASSERT ON HANDS, LIFE AND ZONES — NEVER ON `feed` PROSE.** Two of
   v2.45's nine bugs lived under green drills that read the log: the end
   phase really did print (a) through (f) in order, and it really did
   say "draws to intellect". It was drawing for the wrong hero.
6d2. **The cost-atom census** (`test/costcensus.test.js`) — every ATOM of
   every printed activation cost, against the flag or named reader that
   accounts for it, DRIVEN off the real parse. **29 distinct costs over
   104 records**, both directions pinned, and it found a printed cost
   paid half at the version it was written — see "A COST PAID HALF"
   above. A cost is where being wrong is FREE VALUE rather than a
   missing feature (v2.04), which is why it earns a census of its own.
6d. **The approximation ledger** (`test/approx.test.js`) — every record in
   `tools/approx.js` has a probe that DRIVES the engine, and the status says
   which way it points. A `stated`/`open` record's drill goes RED the day
   the gap is closed, which is v3.41's rule as a test rather than as prose.
   `test/crindex.test.js` pins the CR index's verdict SETS and runs
   `--check`, which could never be green before v4.02.
6e. **Source-slice widths** (`test/slicecensus.test.js`) — every drill that
   reads a function out of a source file, with its width and its file pinned.
   A slice that widens has started reading its neighbours; v4.57 found two,
   one of which was asserting about a different function than the one the
   drill names. See "EVERY SOURCE SLICE A DRILL TAKES".
6f. **Prompt controls** (`test/promptctl.test.js`) — every answer the prompt
   module ACCEPTS, against a control on the shared sheet that can send it,
   both directions. `speccensus` asks whether `buildPrompt` names every field
   a spec carries and `judge.test.js` whether the table can send every action
   `PROMPT_ACTIONS` accepts; **neither asked whether the SHEET has a
   control**, which is how v3.90's optional modal went four dozen versions
   unrefusable on both boards. It also pins `promptChoose`'s answer
   vocabulary — see "AN ANSWER THE MODULE ACCEPTS WITH NO CONTROL THAT SENDS
   IT".
7. **Marker sweep** — grep for the new identifiers to confirm every edit landed.

Slower path, needs network the first time, run before shipping any card-text
or parser change:
```
npm run audit          # regenerate AUDIT.md — read it, look for new gaps/flags
node tools/audit.js --write-baseline   # only once you've reviewed the diff —
                                        # repins the coverage floor so future
                                        # runs fail if a card's tier regresses
```
`test/coverage.test.js` then checks every pool card still resolves and no
card's `fxParse` tier dropped below the pinned baseline (skips cleanly if
`tools/.cache/card.json` / `tools/coverage-baseline.json` aren't present).

### `npm run scenes` — DOES THE CARD *DO* WHAT IT PRINTS? (v3.70)

```
npm run scenes            every hero
npm run scenes azalea     one hero, or any name fragment
npm run scenes --all      every observation, not just the failures
```

**EVERY OTHER TOOL HERE ANSWERS A QUESTION ABOUT TEXT.** The audit asks
whether a clause was READ; the fairness sweep whether the reading is too
generous; `failstates.js` whether unread text is dangerous; `npm run play`
watches behaviour and **reads no card text by contract**. Nothing drove a
card and checked what HAPPENED — and six live defects went through that
hole in seven releases, **five of them in cards the audit called `full`**
(reload face-up, ward inert at the table, dominate unenforced, and the two
reaction abilities offered at action speed).

A scene sets up a real judge-shaped board, plays the mechanic, and returns
**named observations** — hands, life, zones, counters, action points.
**Never the feed** (v2.45: two of nine bugs lived under drills that read
the log, where the end phase really did print (a)–(f) in order while
drawing for the wrong hero).

**THE SCENES ARE DATA WITH TWO READERS.** `tools/scenes.js` prints the
report and `test/scenes.test.js` runs the same objects as drills, so a
green suite and a green report cannot disagree — the no-mirror rule, in
the place a report would otherwise rot.

**IT ANSWERS A QUESTION THE DRILLS CANNOT.** `test/` is organised per
MECHANIC, which is right for building a reader and useless for *"does
Azalea work"*. The hero comes from the **filename**, so a scene cannot
claim to be about a hero whose file it is not in.

**EACH SCENE CARRIES ITS `why`** — the defect it exists for, which is a
re-sabotage instruction rather than documentation. All eight defects the
first scenes were written against were reintroduced and all eight were
caught.

**TWO RULES ARE DRILLED**: a scene observes at least two things (one
observation is usually asserting that nothing crashed), and an observation
returned but never checked is a FAILURE rather than a silence.

**AND THE FIRST SCENE WAS WRONG, NOT THE ENGINE.** It invented a `{zone}`
argument `pow6` does not take. Check your own fixture before believing a
new instrument — v3.50's sabotage pass found four weak drills to four real
bugs.

### AN ATTACK REACTION'S GO AGAIN IS THE TARGET'S (v3.74)

> *"Target attack with {p} greater than its base **gets go again**."*

`fx.ga` read that as the ABILITY's own, so activating one handed its
controller an **action point** (CR 5.3.5 — go again is a GAIN, not a
refund). **Three of the pool's four attack-reaction abilities print the
shape** — Bolt'n Boots, Stalker's Steps, Boltyn's hero — and **not one**
prints a go again of its own. The first two have done it since v3.63
built the route.

**INVISIBLE TO EVERY TOOL HERE**, for v3.73's reason two versions
running: a powCard is built by `build.js` out of a printed line and is
NOT a pool card, so neither the audit nor the fairness sweep looks at
one. Driving the ability is the only thing that does.

The ability's OWN go again arrives as a **keyword**, put on the powCard by
`build.js` from `parseHeroPower`'s trailing read — so reading `kw` keeps a
real one and drops the payload's. Its ops were already held back one line
down, for the identical reason.

### A DEAD BUTTON IN BOTH DIRECTIONS AT ONCE (v3.74)

The trainer's hero-power button tested `heroPow.kind === "instant"` and had
no case for an ATTACK REACTION — so Boltyn's ability was **enabled in the
action phase**, where `tryPlay` refuses it, and **disabled in the stack
window**, where it is the only legal play.

`parser.abWindow` is the one reader of which window an ability has (v3.63);
what belongs in the trainer is its mapping from that window to its own
`mode` vocabulary, stated once in `heroPowWindowOK`. **v3.63's rule one
site further out**: there it was the powCard BUILDERS that needed grepping,
here it is the places that OFFER what they built.

### BOLTYN — THE SOUL, AND A COST NOTHING CHARGED (v3.74)

Five deck cards and both hero clauses are soul-shaped, and the hero read
nothing.

**CLAUSE 1 IS TWO GATES ANSWERED IN TWO PLACES.** *"You've charged this
turn"* is his own turn history; *"while defended by an attack action
card"* is a fact about the WALL, so it lives in `linkPumps` beside the
late conditions — and **which cards defend is the CALLER's answer**, the
same split the wall itself keeps. A caller that says nothing answers no.

**HE PRINTS 1, SO NO POOL FIXTURE CAN TELL A READ NUMBER FROM A HARDCODED
ONE.** Sabotaging the capture to a literal was SILENT against every driven
drill; a synthetic hero record is what sees it (v3.32).

**CLAUSE 2 IS BOLT'N BOOTS' SHAPE ONE COST OVER.** `parser.abSoulCost` is
the one reader, both boards refuse an empty soul BEFORE the ability
resolves (v3.11), and `execute` guards it too — an unpayable cost is
INERT, never free (v2.04), because `reduce` is fed by JSON off a wire.

**THE REFUSAL WAS RECORDED, AND IT CAME DUE.** `test/rxability.test.js`
carried the reason in its own assertion text — *"his cost is a soul banish
nothing builds"*. Third recorded refusal discharged this fortnight, and
the drill keeps him as its POSITIVE control now: one that only ever
asserts `skip` passes against a credit that was deleted outright.

### BRAVO — AND THE MACHINERY HE NEEDED ALREADY EXISTED (v3.73)

> *"Action - {r}{r}, {t}: Turn a face-down card in your arsenal face-up.
> If it has crush, it gets +2{p} and dominate this turn. Go again"*

His deck read **100%** and his hero read **0%** — the sharpest
illustration in the pool of why deck coverage was never the binding
constraint. And Azalea's v3.71 build already turns a card face up, fires
its triggers and stamps a conditional bonus onto it; the `{t}` route has
charged a hero tap since v3.48. **What was missing was the EVENT and the
keyword test.** Before building machinery for a shape, check whether the
machinery is the shape you already have (v3.58, again).

**ONE READER FOR TWO HEROES' GRANT SENTENCE.** Azalea tests a TYPE and
stamps a keyword; Bravo tests a KEYWORD and stamps power AND a keyword.
`arsGrant` is the one matcher with a discriminator — two nearly-identical
regexes is where the drift starts.

**AND IT IS MATCHED ON THE LEVELLED CLAUSE.** A whole-card reader scans
`fx.clauses` RAW, so `SYNONYMS` has not reached it, and `it's` levels to
`it is` (v3.36) — which the database already prints BOTH ways. An anchor
spelling only the contraction works today and dies the moment upstream
levels the other way.

**`printedKw`, NEVER `hasKw`** (v2.84's three questions). **Crash and
Bash is the one pool card that tells them apart** — it prints *"reveal a
card WITH CRUSH from your hand"* and carries none. Drilled against an
ordinary non-crush card the assertion is SILENT under sabotage, because
the two predicates agree on every other card in the pool (v3.26).

### TURNING IS NOT PUTTING (v3.73)

Spire Sniping alone prints *"put **or turned** face up"*; every other
arsenal trigger in the pool says *"put"*, and Bravo's ability is the
pool's only card that TURNS one. Read off the clause rather than
defaulted either way: defaulted true, four of Azalea's arrows gain a
bonus their text never grants; defaulted false, Spire Sniping loses a
printed line of play.

**Measured before it was carried** — no deck holds both (Bravo is
Guardian, the arrows are Ranger), so it is LATENT. It is still a printed
distinction, and a reader that ignores one is reading the card wrong
whether or not anything notices today. Same treatment v3.65 gave the
ally-attack route.

### A HERO POWCARD IS NOT A POOL CARD (v3.73)

`fxParse`'s whole-text self-pump fallback read Bravo's *"it gets +2{p}"* a
**second** time and queued it as a pump for his next attack — whether or
not the card had crush. v2.33's Bull's Eye Bracers trap ("it" is the card
in the ARSENAL) one hero over, and VALUE-DOUBLED on the fairness sweep's
own terms.

**NO TOOL HERE WOULD HAVE SEEN IT.** The audit and the sweep both walk the
POOL, and a hero powCard is built by `build.js` out of the hero's printed
line — it is in neither. **Driving the ability is the only thing that
looks at one.** The fallback itself is gone (v5.02, retired with
`pumpRead`), so this cannot happen by that route any more; a powCard's pump
is read once, by the reader that owns it.

### A REORDER IS NOT AN OPT (v3.72)

Spire Sniping prints *"look at the top 2 cards of your deck, then put them
back **in any order**"*. Opt lets you send cards to the **BOTTOM**, so
reading it as opt is wrong in both directions at once: stronger, because
a card could be buried — and it would fire **Blaze's** *"whenever you
OPT"* energy trigger off a card that does not opt. **A card does not opt
because it looks.**

`lookOrder` is its own op, sharing the opt SHEET behind a `keepTop` flag
(one line in `applyPrompt`) and nothing else. **With one card there is no
order to choose**, so the sheet skips itself — and unlike an opt there is
no "or the bottom" alternative to make it a decision.

**IT WAS A RECORDED REFUSAL, AND THE DRILL WENT RED THE MOMENT IT WAS
BUILT.** `test/parser.test.js` carried the reason in its own assertion
text for two versions. That is what a recorded refusal is FOR (v3.38),
and it is the second one this fortnight to come due by building the
payload rather than by loosening a reader.

### A TRIGGER WITH NO EVENT, AND THE FAMILY BEHIND IT (v3.72)

Crow's Nest — her SPECIALIZATION — reads *"whenever an arrow is put
face-up into your arsenal **from your deck**, you may pay {r}. If you do,
put an aim counter on it."* **Nothing in the pool could do that** until
v3.71 built her hero ability. It is also the pool's **ONLY source of aim
counters**, which three of her arrows read: a whole family dead behind
one hero ability.

- **THE WATCHER IS NOT THE CARD BEING PUT** — a Quiver in the GEAR zone,
  so a board-only scan finds nothing (v3.33, v3.55: both zones).
- **THE SOURCE ZONE IS THE CALLER'S ANSWER.** `applyAnswer`'s route puts
  from HAND and so does `heave`; a default of `"deck"` fires this off
  every reload, which is v3.69's bug one trigger over. A caller that says
  nothing gets no trigger — weaker than printed and visible.
- **"IT" IS THE ARROW THAT WAS PUT**, so the destination is decided in
  `fxParse` where the whole card is visible. Read off the piece alone,
  `["aim",1]` lands on whatever is on the chain — a different card, on a
  different turn.

### WHEN YOU BUILD A SOURCE, ASK WHICH CONDITIONS IT JUST MADE REACHABLE (v3.72)

*"If **this** has an aim counter"* was evaluated as *"does ANY counter bag
on my side hold an aim counter"* — so one aimed arrow would have pumped
**every other arrow in the deck**. It was unreachable for exactly as long
as it was wrong, because Crow's Nest is the only card that can make one
and its trigger had no event to fire on.

**v3.57 states this rule about a CONDITION** (a new gate can expose
payload paths that were never asked to carry one). This is the same
sentence about a SOURCE, and it is the more dangerous direction: a
condition nobody can reach is an approximation with no cost, right up
until the turn somebody builds the thing that reaches it.

### A CLAUSE THAT PRICED A PLAY THAT COULD NOT HAPPEN (v3.85)

> *"Your first Spectral Shield attack each turn costs {r} less to
> activate."*

Enigma's clause 1, and it was unreachable until v3.84 built Cosmo — which
is the whole reason her hero read **0 of 2** while her deck read 62%.
**When a hero clause refuses, ask whether the play it names EXISTS.**

**THE NAME AND THE AMOUNT ARE BOTH READ** (v3.21). A boolean would move
*"Spectral Shield"* into the engine; a hardcoded 1 is right for her
printing and wrong for any other. **It is spent by a swing from a card of
that NAME** — `hist.auraAtkNames`, the twin of `atkNames` — and CR 4.4.4
clears `hist` at the turn boundary, so *"each turn"* needs nothing else.

**AND IT IS THE CALLER'S ANSWER**, because it lives on a build the parser
cannot see. All three readers pass it, so no two disagree about the cost
(v3.80's three-cost-readers lesson taken as an instruction).

**FOUR SABOTAGES CAME BACK SILENT**, and each fixture that fixed one is a
shape already named here: she prints ONE PIP (a synthetic hero printing
two), every driven fixture mints Spectral SHIELDS (Waxing Specter is the
other ward aura), a FULL POOL means the discount never decides legality
(zero resources is where it is the whole question), and 1 minus 1 cannot
express a negative cost.

**A FIXTURE DRIVEN THROUGH A POLICY IS A FIXTURE THE POLICY CAN CONSUME.**
The two-shield drill resolved its first attack with `sparring.act` — and
since v3.84 the policy attacks with auras, so it spent the second Shield
mid-resolution. It closes the chain with PASSES now. Second time in two
versions; the first was a resource assertion taken after the policy had
spent.

**AND `assert.notEqual(x, undefined)` CANNOT SEE AN EXPLICIT `null`**,
because `null == undefined` loosely — which is the exact distinction the
"no hero answers undefined" drill exists to make. It asks `k in d` now.
The passive census also accepts `object` (second widening; v3.21 added
`string`), and `buildVanilla` answers `null` for one — the empty value of
the type, never a boolean standing in for it.

### A GUARD THAT WAS NEVER COPIED (v3.98)

The same census one reader over: every QUALIFIER ATOM the pool emits,
against `qualMatches` — the single matcher for five families of
single-shot grant. An atom the parser emits and the matcher ignores is a
printed RESTRICTION dropped (v2.30's arrow buff on a sword).

**IT FOUND A SHAPE, NOT A MISSING TEST.** `instantNextQ` entries were
`{...qualifier, amp}` — the grant's PAYLOAD mixed into the object being
matched, where every other family keeps them apart. The entry is
`{q, amp}` now and `WIRE_V` went **4 → 5**, because a v4 entry read by a
v5 client has no qualifier at all.

**AND THE REAL FIND IS ONE LAYER DOWN: `takeDefCap` (v3.64) was missing
the guard `takeGaNext` has had since v3.43**, and its own header cites
that function as *"same shape and same rule"* — it copied the shape and
not the guard. A stale entry off a wire capped EVERY attack's wall.

**TWO GROUPS, AND THE PRINTED CARD DECIDES WHICH.** `buffQ`/`atkBuff`/
`costOff` **may** be bare — *"your next attack gets +3{p}"* prints no
restriction and `q: null` is the faithful reading. `gaNextQ`/
`instantNextQ`/`defCapNext` are qualified **by construction**, so no `q`
is a stale entry and never a grant. Both halves are pinned.

**`qualMatches` PASSES EVERY FIELD TEST VACUOUSLY ON AN OBJECT WITH NO
QUALIFIER KEYS**, so a drill that only asks for MATCHES can never see any
of this. **Ask for the refusal** — two of three silent sabotages needed
exactly that, and the third had hit a different taker entirely (three
`findIndex` lines look alike), which is what turned up `takeDefCap`.

### WHEN A ROUTE LEARNS A THIRD WINDOW, GREP THE READERS THAT ENUMERATE WINDOWS (v4.10)

`build.heroAbilityLine` matched `action` and `instant` and not `attack
reaction` — so for Arakni's four built Agents it found **no printed line
at all** and fell back to `heroPow.eff`, which is truncated at the first
period. **That is the exact v3.39 defect the reader exists to fix**, and
what it dropped is the whole second half of each Agent.

**A CLAUSE THAT NEVER REACHES THE POWCARD IS A GAP NO TOOL CAN SEE.** It
was not refusing; it was removed before anything could look at it, which
is v3.41's *a refusal nobody is told about is a lie* one step earlier.
They read `skip` now — over-reporting in the safe direction (v3.86).

`classifyClause` (v3.59) and `parseHeroPower` (v3.63) each had to be told
about the attack-reaction prefix; this is the **third** reader. And
widening a prefix list changes every hero the reader already answered
for, so the measurement is both-directions: five lines move, and Boltyn's
qualifier is pinned unchanged as the control.

### THE POWCARD'S NAME IS ITS MEMO KEY (v4.10)

`fxParse` memoizes on `name|pitch`. CLAUDE.md has documented that as a
**drill** gotcha since v2.20; here it was a **production defect**. Four
Agents built their ability under the one name `"Arakni — hero power"`, so
whichever parsed first decided the TARGET QUALIFIER for all four —
driven, become Tarantula (target **dagger**), then become Black Widow,
and her ability still targets daggers.

**LATENT UNTIL v4.09 BUILT THE COST**: with every Agent ability refusing
there was no powCard to collide. v3.72's rule — building a SOURCE can
make a defect reachable that was wrong the whole time it could not be.

**THE SHORTEST NAME USED IS THE SHORTEST ONE THAT IS UNIQUE AMONG THE
HEROES A MATCH CAN HOLD.** The comma-split is right where the part before
the comma is the identity ("Kayo, Armed and Dangerous") and exactly wrong
where the part after it is. A Demi-Hero keeps its whole name; the fifteen
playable heroes are pinned unchanged.

**AND THE DRILL DRIVES THEM IN ORDER**, because parsing Tarantula first
is what poisons the key: a drill that parses Widow alone passes against
the broken engine.

### A DISCARD IS THE FIFTH NAMED ACTIVATION COST (v4.09)

v3.76 gave Arakni six Agents to become; v3.77 recorded that **every one
of their abilities refused**, five of them on one cost. So the mechanic
fired, announced itself in the feed, swapped her whole ability half, and
left her with an ability nothing reads — the no-op blind spot wearing a
hero's face, **worse than an unbuilt card because the game TELLS the
player something happened**.

**THE COST WAS THE WHOLE BLOCKER, and the diagnostic is one line**: hand
the same printed line a payable cost and `parseHeroPower` answers in full
— `kind: "attackRx"`, the window reads, the powCard builds, and
`effects.attackRx` has resolved a targeted pump onto the open link since
v3.63. Named rather than relaxed, beside v3.39's counter, v3.74's soul
banish, v3.86's named permanent and v3.99's turn-this-face-up.

**THE SUBJECT MUST BE ONE `optFilter` CAN PIN** (v3.53), so the
class-qualified `"card"` is a CLOSED vocabulary, measured: the words the
pool prints in that position are `assassin`, `shadow`, `random` and
`yellow`, and only the first two are CLASSES. **`random` is the one that
matters** — it is a different mechanic (`discardRandom`), and admitting
it builds a filter matching NOTHING, which is an unpayable cost dressed
as a payable one. Measured pool-wide before and after: exactly FOUR
records' parse moved, all Agents.

**A COST IS NOT THE EFFECT.** The discard is deliberately NOT credited to
`_discWay`: that trace answers a *"discarded THIS WAY"* clause, and "this
way" names the way the EFFECT describes rather than the way its price was
paid. v2.04 draws the same boundary from the other side.

### A GREEN SUITE SAYS NOTHING ABOUT A PATH NO DRILL REACHES (v4.09)

Two of this build's three call sites, in their first draft, named
functions that **do not exist** — `creditDiscard`, taken from a COMMENT
rather than from the file, and `P.promptFilter`, which lives in
`prompts.js` and is CURRIED. Both would have thrown from inside a reducer
whose contract is that it never throws, and **2246 drills stayed green**.
A third write was silently WIPED by `execute`'s own per-resolution clear
three hundred lines below it.

**CHECK THE FUNCTION EXISTS BEFORE CALLING IT, AND CHECK WHERE THE STATE
YOU WRITE IS CLEARED.** A name that appears in prose is not a name that
appears in the file — this project's own comments are the most convincing
source of a function that was never written. And the only thing that
finds any of it is driving the path: a parse assertion would have passed
against all three.

**AND CORRECTING A PIN CAUGHT A CARD NAMED FROM MEMORY.** Moving the
ledger's `none` hero set 9 → 5, I wrote that the two Agents left were
Orb-Weaver and Trap-Door. Measured: Orb-Weaver is `part`, and the other
record is **Web of Deceit** — not an Agent at all, but Arakni's own base
form, the one that prints *"you become a random Agent of Chaos"*. Check
your own fixture, and check it by asking rather than by remembering.

### A BARE "WHEN THIS ATTACKS" FIRES ON DECLARATION (CR 7.2, v4.08)

The trigger was **flattened into `fx.ops`** — the parse recorded that the
card had a payload and not that the payload had a **schedule** — so it
rode to RESOLUTION with `pend.ops`. Vexing Malice's 2 arcane landed
*after* the swing's own damage; Spellblade Assault's Runechants reached
the board *after* the wall had been declared against a board that did not
have them.

**BOTH ARE WEAKER THAN PRINTED, because the defender never had to answer
them** — a hero who would have died to the arcane got to block first.
CR 7.2 puts a when-this-attacks trigger on the stack ABOVE the attack,
which is the same reasoning that has put the Runechant POP at declaration
since v2.23, a few lines up in the same function.

**`fx.onAtk` IS A SEPARATE LIST, NOT A WIDENING OF `onAtkHero`** (v3.46).
A bare trigger fires on ANY attack-target and a gated one does not, so
collapsing them fires these off a swing at an ALLY — the direction that
list exists to stop. A drill drives exactly that case.

**AND `parser.DECL_OPS` IS A PINNED ALLOW-LIST.** A kind nobody has
reasoned about stays where it is — unchanged and visible — rather than
being moved into a moment nothing has checked it in; a blacklist is the
bug (v3.35, v3.80). Its header names why each of the others stays behind,
which is v4.04's rule that *a blanket approximation hides which parts of
it are actually hard*.

### ASK THE FUNCTION THAT HOLDS THE READER — AGAIN (v4.08)

A hand-split scan reported **three** cards. Asked of `fxParse` instead,
Arcanic Shockwave's arcane is **conditional** — *"When this attacks, IF
IT WAS FUSED, …"* — so it lives in `fx.conds`, where the condition loop
has run it at declaration all along. v3.56's rule; the honest blast
radius is two cards, six records.

**AND A FIXTURE WHOSE CARD DOES TWO THINGS HAS TESTED NEITHER** (v3.26).
Two runechant drills used Vexing Malice as their probe attack; once its
trigger fired at declaration it opened a FOURTH soak sheet of its own and
the count moved. A vanilla attack is the better fixture either way.

**THE `stated` RECORD FORCED ITS OWN EDIT.** `attack-ops-at-resolution`'s
probe went RED the moment part of the gap closed — which is exactly what
a `stated` record is for (v4.02) — and the numbers were re-derived rather
than guessed: 15 cards carry a payload, 7 hold it to resolution, FIVE are
observably late.

**AND A SABOTAGE THAT CANNOT EXPRESS ITS BUG PROVES NOTHING** (v3.62,
again). Dropping the `return` from `else if(…){ fx.onAtk.push(op);
return; }` came back SILENT — an `else if` chain skips the fallthrough
whether or not the branch returns, so the op was never in both lists. The
double-fire sabotage has to push to both explicitly.

### CENSUS WHAT AN OP WRITES AGAINST WHAT TAKES IT BACK (v4.07)

v4.06 fixed one grant nothing cleared. The generalisation is a census —
**every field an op WRITES, against the sweep meant to expire it** — and
it found three more, all printed *"this turn"* and none of them in
`beginEndPhase`'s step (8): `amp` (Absorb in Aether, Cindering
Foresight), `runeHitNext` (Mauvrion Skies), and the whole **prevention
pool** (Cloud Cover, Oasis Respite, Toe the Line, Throw Caution, three
equipment abilities).

**THE BUG ONLY SHOWS WHEN THE GRANT IS NOT SPENT.** All three are
single-shot grants consumed by the card they name, so they look correct
in every drill that spends them — and the ordinary case for a prevention
is that nobody attacks into it. It then follows its controller into every
later turn of the game. **Stronger than printed**, which the one-sided
fairness sweep is built not to see.

**A SWEEP MUST BE COUNTED BY ITS OWN GATE.** Step (8) skips a seat
holding nothing, so a field swept inside that branch but absent from
`held` expires only on a turn when something *else* expires — right by
coincidence, and indistinguishable in a green suite from right.

### ONE POOL, TWO SOURCES, TWO WINDOWS (v4.07)

`ward` is fed by the *"prevent … this turn"* family **and** by an aura's
printed `Ward N`. Measured: **every printed prevention in the pool says
"this turn"; not one aura keyword does.**

**SWEEPING THE POOL WHOLE WOULD DECIDE AN OPEN RULING BY ACCIDENT** —
whether a board aura's ward feeds the prevention pool is v3.84's
undecided question. So the window is read off the printed clause (v3.87),
`wardTurn`/`awdTurn` carry only the windowed portion, and the sweep takes
exactly that. **They are not a second pool**: nothing spends them and
`preventDamage` reads the total; they exist so the sweep can tell the two
sources apart. Symmetry ledger 48 → 50.

**AND THAT RECORD WAS WRONG IN THE OTHER DIRECTION.** It said *"not
decided"*, which reads as *nothing happens* — measured, all three ward
auras parse to `[["ward", N]]` and `execute` adds it, so the question was
**answered by accident, in the affirmative, as a one-shot that outlives
the aura**. v3.69: when a record says a thing is undecided, ask the
engine.

**THE RIDER MERGE DROPPED THE WINDOW.** `fxParse` rewrites the ward op to
pair Toe the Line's two sentences, and a fresh literal **overwrote
`op[2]`** — so the one card printing both a rider and a window lost one.
v2.34's rule at the consumer end (v3.53), and that card is its own
fixture.

### A SCAN AIMED AT ONE WORDING UNDER-REPORTS (v4.07)

Three of this version's own fixtures were wrong before the engine was,
and each is a shape this file names:

- `prevent the next \d+` found **six** records — Cloud Cover and Toe the
  Line print *"The next time you would be dealt damage this turn,
  **prevent N of that damage**"*, which that spelling never reaches.
  **A scan aimed at the wrong shape under-reports exactly as a missing
  feature does** (v3.81). Drive `classifyClause` instead.
- the same census asked the **CARD** rather than the **CLAUSE**, so
  Waning Vengeance's `Ward 3` looked windowed by a pitch condition three
  lines away. A window belongs to the clause that prints it.
- a *"window always on"* sabotage came back **SILENT**, because no pool
  prevention omits the phrase. The near-miss is synthetic (v3.73) and is
  the only thing separating *the window is READ* from *the window is
  assumed*.

### FUSION IS A COST, AND IT WAS TAKEN WITHOUT BEING PAID (v4.27)

> **"[TALENT] Fusion"** — as an additional cost to play this, **YOU MAY**
> reveal a [TALENT] card from your hand. — SIY014's reminder text

`fx.fusionCost` parsed the keyword line and `execute` settled `fused` by
**SCANNING THE HAND**: the bonus landed on every play that could take it,
**no card was ever named**, and the opponent learned nothing. The block's
own comment said why — *"nothing moves zones, so there is no real
downside"* — which is **true about the ZONES and false about the COST**.
What a reveal charges is **INFORMATION**, and taking the bonus while
naming no card is the reward without the cost (v2.04 from the other end).
A *"you may"* that cannot be refused is stronger than printed (v3.90).

**16 records, six cards, live in two precons — and every one read `tier:
full` throughout.** The clause WAS consumed, so coverage is blind; and
the one-sided sweep does not model a cost that was skipped.

**`parser.fusionOffer` IS THE ONE READER** of which cards could pay, so
the offer, the legality of the answer and `execute`'s own re-derivation
cannot disagree. The talent comes off the **structured array** (v2.39):
measured over 797 records for both talents, the two readers agree on every
one, so it moves nothing today and is right the day they diverge.

**BOTH BOARDS ASK, BEFORE THE CARD RESOLVES** — boost's shape one cost
over. A COST cannot be a queued prompt (v3.34), so it is a `pending` and
the answer rides as `_fuseUid`. `PENDING_KINDS` four → five.

**THE ANSWER IS NOT YES/NO.** One button per eligible card, because WHICH
card is the decision. And `execute` **re-derives** it, because `reduce` is
fed by JSON off a wire (v2.48).

**THE FEED IS THE REVEAL** (v2.83): the card is NAMED, through `sv`. 44
firings in 210 games, with its own route counter and the two spellings
pinned against each other (v3.81, v3.84).

**AND THE THIRD ROW WAS UNEXPRESSIBLE.** The old engine could not tell
*"no Ice card in hand"* from *"did not reveal one"*, and only one of those
is a decision the card offers.

**ALL SIX POOL RECORDS THAT PRINT FUSION ARE TYPED `Elemental` AND NOT ONE
CARRIES THE TALENT IT ASKS FOR** — so the self-exclusion guard is latent
and its sabotage is silent against every real fixture. A synthetic Ice
card that prints Ice Fusion is what sees it (v3.73).

### A HIDDEN CARD IS A COUNT IN THE SHARED FEED (v5.32)

The arsenal set, opt, a reorder, a hand-to-deck pick, Azalea's cycle and Boulder Drop's crush named
cards only one seat had seen (QUEUE v3 S2). Each names the seat and a count now; a graveyard pick and
a face-up arsenal card are public and keep their names (`test/hiddenfeed.test.js`). **When a line
names a card, ask which zone it came from and which it went to: two hidden zones mean a count.**

### A REASON IS KEYED BY THE RANK THAT CHOSE THE CARD (v5.49)

`pickWhy` asked about the charge before go again, and `chargeView` answers for every card, so go-again
attacks were called "charge first" (QUEUE S14). Go again is asked first now, and the census in
`test/explain.test.js` requires every "chargeFirst" to name a card that offers a charge. **When a
reason reads a field every card has, ask whether it is the field that ranked this one.**

### A FEED LINE NAMES ITS SOURCE, AND ITS REASON FITS EVERY CARRIER (v5.48)

An activated attack's `noop` reason said "the weapon's attack" on every ally deploy (QUEUE FEED 19);
it is one neutral sentence now, censused over its 26 carriers in `test/feedsource.test.js`. A go
again printed "Go again — action point kept." with no source (FEED 20); `gaSourceName` names the
resolving card, and Compass of Sunken Depths' grant names the Compass through
`parser.gyFirstGaSource`. **When a reason is shared by many cards, check it is true of all of them.**

### [HERO]'S CALL IS THE SEAT POLICY'S OWN MOVE (v5.47)

The table's advisor box ran `advisor.advise`, a second policy that could disagree with the seat (QUEUE
S13). It shows `sparring.explain(g, mySeat)` now: `act`'s move, the reason keyed by the `tag` at its
return site (`CALL_WHY`), and a line naming the cards. The trainer keeps `advise` as the Coach's call.
H11: the gear fallback skips a piece that pays only resources (`judge.abPieceForRes`). The tags are
byte-identical on the ladder; `test/explain.test.js` holds `explain` to `act` at every state.
**When advice and play can disagree, show the play.**

### WHILE IT DEFENDS, THE SEAT PLAYS ONLY WHAT HELPS THE LINK (v5.46)

`sparring.reaction` played the cheapest legal card in every window, so Lyath spent his instant auras
on the opponent's turn and opened his own with two cards or fewer (QUEUE v4 H8). While `pend.by` is
the other seat, it proposes only what `judge.defendsNow` admits: a defence reaction, or an op in
`DEFENDS_OPS` (`test/defending.test.js`). Lyath's own seat goes [2,3,3] to [5,6,6], disjoint.
**A window where a card is legal is not a window where it is worth playing.**

### AN OPT IS PUT BACK IN ANY ORDER (v5.45)

The opt sheet only toggled top/bottom, so kept cards went back in the dealt order (QUEUE v4 S12).
`prompt.order` is a permutation; `prompts.promptMove` is its one writer, `optOrder` its one reader.
`applyPrompt` writes in that order, the table sends a `promptMove` action, and both boards draw ◀ ▶
on each kept card, labelled by draw (`test/optorder.test.js`). The policy keeps the dealt order, so
the ladder is byte-identical. **A printed "in any order" is a decision: give it a control.**

### THE TABLE'S RAIL HAS EVERY ROUTE, AND THE TILE DECLARES FIRST (v5.44)

The table's gear tile tried the ability before defend, so in the defend step Fai's Pouncing Paws and
Tearing Shuko (each a legal defender AND a legal instant activation) answered a block tap by
activating (QUEUE v4 S11). The tile declares while `defend` is legal; `railPlays` puts the trainer's
`playables()` on the rail as legal-gated actions (swings, `"gp"+uid` abilities, the hero power,
graveyard and banish cards `judge.legal` accepts), and `usePeek` re-peeks on a different verb so one
route's peek cannot commit another (`test/tablerail.test.js`). **When one tap can mean two actions,
ask which one the player is most likely making, and put the other on the rail.**

### A QUEUED PROMPT NAMES ITS SEAT, AND "YOU CONTROL" IS YOURS (v5.43)

`buildPrompt` defaults a missing `side` to 0, and the two opt specs carried none, so a seat-1 opt
opened on seat 0 over seat 0's deck (QUEUE v4 S10a). `test/promptside.test.js` reads every `promptQ`
push in `effects.js` and requires a side on the literal, a pinned `*Spec(…, side)` builder, or a pinned
variable. `controlPow` counted the opponent's live attack as "a card you control", so Kayo's Predatory
Plating was legal on Dorinthea's turn (S10b); it asks `pend.by` now (`test/platingseat.test.js`).
**Guardwell's printing (SKA006):** "When the combat chain closes, if this defended, put -1{d} counters
on it equal to its {d}": the piece stays in play at 0, and upstream's `keyword.csv` row is empty.
**A default that is right at seat 0 is a drill that only ever runs at seat 0: drive seat 1.**

### "YOU MAY PLAY IT THIS TURN" IS ONE PLAY (v5.42)

A card played from banish under a this-turn permission was filed back into banish with
`_playTurn`/`_asInstant`/`_banPow`/`_banCostOff` intact, so it could be replayed forever, on both
paths (`execute`, `fileAttack`) (QUEUE v4 S9). `parser.spendPlayGrant` is the one body both ask. The
DESTINATION is not decided: it stays banish, recorded as `played-from-banish-files-to-banish`.
Crouching Tiger's ephemeral line is conditional now, and `mkBanish` uses the database's name
(`test/banishreplay.test.js`). **A drill that iterates the list under test cannot see an entry
dropped from it: assert a literal.**

### CHARGE FIRST, THEN THE WEAPON THE CHARGE PUMPED (v5.41)

`sparring.offence` ranked attacks on printed power, so Boltyn's turn was one uncharged attack and his
deck's "if you've charged this turn" never fired (QUEUE v4 H6). Before the seat has charged, an attack
that offers a charge and leaves a card in hand to charge goes first (the go-again one ahead); once
charged, a weapon the charge pumped above its base swings before a hand attack that keeps nothing.
`judge.chargeView` answers every fact (`test/chargerank.test.js`). Boltyn 5.7 → 11.3 a seed, disjoint.
**A seat that never charges must rank exactly as before: drive the uncharged half too.**

### A SOUL BANISH IS A BANISH, AND A SOUL PUT IS AN EVENT (v5.40)

Boltyn's soul cost and `soulSpend` sliced cards off the soul into no zone; `banishFromSoul` is the
one body and they land in `banish` (QUEUE v4 S8). Duty Bound Blitz's gate read the soul's contents,
so a yellow charged and banished shut it; `hist.soulPut` is the event, written by every soul writer
through `parser.soulPutNote`. `tools/selfplay.js`'s `NO-ZONE` fault reports a card that leaves every
zone, and found a transcended card changing uid (it keeps it now). **A card in no zone is invisible
to a census: compare consecutive states.**

### THE BIGGEST PRINTED ARCANE GOES FIRST (v5.39)

With no attack to make, `sparring.offence` played its non-attacks cheapest first, so Iyslander spent
her action point on a 1-arcane Frosting with a 5-arcane Ice Bolt legal (QUEUE v4 H5). The seat ranks
non-attacks by unconditional printed arcane through `judge.arcaneOf` (wrapping `parser.arcAmount`),
then cost, pitch and uid. Iyslander 4.0 → 12.3 a seed, disjoint; Blaze does not move. **A tie-break
drill needs a fixture where the key under test is the ONLY key that separates the cards.**

### THE ATTACK THAT KEEPS THE POINT GOES FIRST (v5.38)

`sparring.offence` ranked attacks on printed power, so a go-again attack sat behind a bigger one that
spent the action point, and a pure next-attack grant was played with nothing left to take it (QUEUE
v4 H4). The seat now ranks a point-keeping play first and holds a grant until `judge.grantTakers`
names an attack its qualifier admits, payable without the grant. `judge.keepsActionPoint` is ONE
reader mirroring `execute`, and it fixed a latent false positive: an ally in HAND carries its attack
line's go again in `fx.ga`, and the deploy keeps nothing (`abilityGa`). Gravy 5.3 → 11.3 and Fai
12.7 → 18.3 a seed, disjoint; both new stalls are genuine draws. **When one reader answers for
every play, drive the plays it never used to see.**

### THE ORDER IS HIDDEN, THE COMPOSITION IS NOT (v5.37)

`sparring.payAction` declined every boost because the banished card is the top of the seat's own
deck. A player knows their decklist minus every card seen, so `judge.boostShare` answers the share
of the REMAINING deck a boost pays off for (never the hand, never `deck[0]`), and the seat boosts at
1/2 or more (QUEUE v4 H3). `parser.boostPays` is the one reader, off `ty`, asked by `execute` too.
Dash with only his seat switched: 3.0 → 11.3 of 14 wins a seed. **A route counter must spell the
line as the feed prints it**: judge trims the declaration note, and a regex expecting a leading
space read 0 over 630 games while both string pins were green, so the pin drives a game now.

### A GO-AGAIN NON-ATTACK GOES BEFORE THE ATTACK (v5.36)

`sparring.offence` ranked every attack first, so the attack spent the action point and every
"your next attack gets +N … Go again" card sat in hand (Azalea won 1 of 28). With an attack
available, a non-attack whose own printed go again is unconditional now goes first, asked through
`judge.keepsActionPoint` so the policy still reads no card text (QUEUE v4 H2). A/B with one seat
switched: Azalea 0.3 → 4.0, Lyath 3.0 → 7.3, Viserai 6.3 → 12.3, Briar 10.7 → 14.0 wins a seed,
intervals disjoint. **A policy change is measured one seat at a time; the full ladder is zero-sum.**

### AN AI SEAT WEARS A HERO, AT THE TABLE ONLY (v5.35)

RULING (user, 2026-10-18): *"Yes it is time for the ai to learn to play the heroes - I'm
confident the cards are suitable :)"* The table path offers the Dummy, any of the 15 heroes, or
Random; the seat is `sparring.act` on `build.defaultBoard`, the one body self-play's
`buildSideDefault` now calls (`{}` would deal every printed piece, v2.41). The trainer still
deals `buildVanilla(DUMMY_DECK…)`; `test/aiseat.test.js` plays one game per hero through
`local.js`. **When a ruling reverses an old one, strike the old one through and keep it.**

### ONE DECLARATION LINE, AND A WALL WORTH 0 IS NAMED (v5.34)

`execute` prints an attack's declaration with its power; judge's `declareAttack` printed a second
"attacks with X for N" about the same `_declared.total` (QUEUE v3 S5). And `strike` named the wall
only when it totalled more than 0 (S6), so a worn block read as no block (`test/declline.test.js`).
**When two layers both announce one event, the one that knows more keeps the line.**

### A LINE BOTH SEATS READ NAMES THE SEAT (v5.33)

About two dozen engine lines said you/your in the shared feed, hidden because seat 0 is named "You"
(QUEUE v3 S3+S4). They go through `sv`/`sp` now (`sv` knows `are`), noop reasons may not say
you/your (`test/noopvoice.test.js`), and `test/seatvoice.test.js` drives every pool condition
through `condWhy` with a named actor. **Write a feed line as if the reader is the other seat.**

### THE POWER THE WALL WAS SUBTRACTED FROM (v5.31)

`pend.power` is what `linkPumps` returned, the number `strike` subtracts the wall from. `total`
is the declared power and `_struck` is stamped before the late conditions, so neither answers
`power − wall → dealt` (QUEUE v3 S1; `test/strikepower.test.js`). `WIRE_V` 25 → 26. **When a
reader needs a number the engine computes and drops, record it on the link rather than
re-deriving it.**

### A LOOK THE TABLE HEARS (v5.30)

A "look at the top card" is read as `reveal` (fine in the trainer, where the opponent is a dummy),
so the shared table feed names the card to both seats. Recorded, not built:
`look-named-in-shared-feed` in `tools/approx.js` (QUEUE item 15). **A feed both seats read is a
reveal: ask whether the line is information one seat should not have.**

### A COST BEFORE ITS EFFECT, A HEADER BEFORE ITS TURN (v5.29)

The second feed batch (QUEUE item 14) is mostly order. A "Destroy this:" piece is marked
destroyed before its effect runs; the turn header prints before that turn's start-phase
triggers on both boards; and an entry clause (`ctrSelf`) is not asked when a board permanent
attacks rather than being played. N8: a windowed ward is clamped to its pool on spend, so the
end phase does not announce a spent grant. **When a line reads as the wrong moment, check the
order of the writes before rewording it.**

### A STATE KEY IS NOT A WORD (v5.28)

The shared pick line printed `spec.to` raw ("→ deckTop from grave"), and five noop reasons
named parse fields and "the reader" (QUEUE item 14). `prompts.promptDestWord` is the one
reader of a destination, and `test/noopvoice.test.js` bans `fx.` fields and "reader". **A line
built from a field is a field read aloud: route it through the reader that names it.**

### NO QUOTE, NO BUILD: A RULES QUESTION GOES TO THE LEDGER (v5.27)

A counter put on an attacking weapon or aura after the declaration does not reach the attack,
because `powCtr` is read once into `pend.total` (QUEUE item 13). Whether an attack-proxy's power
follows its source is not sourced anywhere in this repo, so it is the `stated` record
`attack-power-fixed-at-declaration` with a driven probe, not a guessed rule. **Search the repo for
a verbatim CR quote before building a rules reading; if there is none, record it.**

### A FLAG NOTHING READS, SET AFTER THE DAMAGE IT GOVERNS (v5.26)

Murkmire Grapnel's *"damage that would be dealt by this can't be prevented"* was an op
setting `n._unpreventable`, read by nothing, and an attack's ops ride to resolution (v4.08)
anyway (QUEUE item 12, N7). It is a card fact (`fx.unpreventable`) now, and the attack's
damage hands it to `preventDamage` on both boards: judge's `strike` and the trainer's
`resolveStack` (`test/unpreventable.test.js`). No ward or shield is spent on it. **An op
that only sets a field on the state is a lead: grep for the reader.**

### A HIT WEARS THE MARK OFF (v5.25)

> RULING (user, 2026-10-14): *"Marks wear off when the hero is hit by an opponent's attack
> or an effect but otherwise sticks around — I'd say even if a hero transforms the mark will
> stay on!"* And on the effect half: *"the effect would specifically need to remove a mark."*

Nothing cleared `marked` before. `effects.wearMark` clears it at a hero hit (CR 7.5.5: damage
actually dealt, never an ally hit), in `linkPayload` AFTER the v5.09 snapshot and BEFORE the
on-hit triggers, so "hits a MARKED hero" fires and "mark them" re-marks. Danger Digits' fiction
is a hit too. Non-attack damage does not clear it, no pool record removes a mark (census), and
transformation leaves it alone (`test/markwear.test.js`). **It returns a COPY**: `foeMut`
replaces `sides` on the object it is handed, and `_atHit` IS that object, so an in-place clear
erased the snapshot. When you write beside a snapshot, ask whether it is a reference.
Arakni 27.0 → 23.3 a seed on three seeds, intervals disjoint (real).

### "UNLESS YOU PAY" IS THE PLAYER'S CALL (v5.24)

Look Tuff auto-decided off floating resources and printed "can't pay" over a pitchable
hand (QUEUE item 11). A declaration-time sheet has opened at the declaration since
v4.80, so the shared pay sheet asks, with the penalty on `elseOps`
(`test/looktuff.test.js`). Bloodrot Pox, the pool's other self "unless", has no
priority window to ask in and is recorded (`end-phase-unless-floating-only`). **When a
comment calls something an approximation forced by a wall, check whether the wall is
still there.**

### "ON AN AURA" IS NOT "ON TARGET AURA" (v5.23)

`playTargetWhy` read every `ctrPut` as targeted, so the trainer refused Uphold
Tradition's flip with no ward aura while the table allowed it (QUEUE N6). The spec
carries `target: true` off the printed word, and the emitters are pinned both ways in
`test/notarget.test.js`. **A refusal for a missing target needs the printed word
"target"; without it the effect finds nothing and the rest resolves.**

### A TARGET QUALIFIER HAS A FOURTH HOME, AND A DEFENDER IS A TARGET (v5.22)

`rxNoTargetWhy` read `modes`, `selfQ` and `gaQ`; Shred's restriction rides on
`fx.defDebuff`, and its target is a DEFENDER, so it was legal with nothing defending or
against a non-Assassin attack (QUEUE item 9). The wall is the third argument, the
caller's answer on every route (`test/shred.test.js`). **When a reader names the homes
of a field, census the parse for a home it does not name.**

### A PLAYED DEFENCE REACTION IS A DEFENDING CARD IN THE COUNTS TOO (v5.21)

The wall summed `blockRx` since v3.25, and reprise, `defLt2` and `defLt2any` counted
only `blockH`/`blockG`, so one wall gave two answers (QUEUE item 8). `parser.rxDefenders`
is the one reader: `all` for the non-equipment counts, `fromHand` for reprise, off a
`from` stamp both play sites write (`WIRE_V` 25). The trainer's DR doors count `blockH`
for Unity, not the dummy's stack layers (N4), and `playAtSpeed`'s `handBlockers`
forward is drilled (N5); `test/rxdefcount.test.js`. **When a wall adds a card, ask
whether every count of that wall sees it.**

### "YOUR NEXT ATTACK" ON A REACTION IS A LATER ATTACK (v5.20)

`parser.rxPump` folded a "your next attack" op into the reaction's pump, so Run
Through's "your next sword attack this turn gets +N{p}" landed on the attack it
targeted (QUEUE item 6). The op runs through `attackRx`'s `runOps` as a qualified grant
(`test/runthrough.test.js`). **v3.11's rule (a reaction pumps the attack it is played
on) is about a TARGETED pump; when the card says "next", it means a later attack.**

### A PLAY TRIGGER RESOLVES BEFORE THE CARD'S CONDITIONS (v5.19)

Malefic Incantation's "when you play an attack action card … create a Runechant" ticked
after the condition loop, so Hit the High Notes, Shrill of Skullform and Runerager Swarm
never saw the aura their own play had created (QUEUE N3). The clock fires above the
loop and below the Runechant pop's firing-set capture (`test/playclock.test.js`). **When
you move a call above a branch, the guards it carried may start doing work: drill the
case the branch used to exclude.**

### THE LINK AFTER THE PUMPS IS THE LINK (v5.18)

`judge.strike` rebuilt `pend` from the link it captured before `linkPumps`, so the
late conditions' go again (Pulping, Bolt'n' Shot) and the struck power `_struck` were
thrown away at the table while the trainer kept them (QUEUE item 5;
`test/latega.test.js`). The rebuild spreads the post-pump `pend` over the captured
one. **When a function captures state and a callee writes it, rebuild from what the
callee left.**

### A PRICE WHOSE PIECE IS GONE LAPSES (v5.17)

Danger Digits' jab makes Mark of the Huntsman hit and then destroys it, so the dagger's
own "destroy this and mark them" offer was drained about a card in the graveyard, and
accepting marked for free (QUEUE item 4). `prompts.promptDestroyGone` is the one reader;
`buildPrompt` lapses the sheet, both drains print `promptLapseLine`, and `applyAnswer`
refuses a crafted answer (`test/destroygone.test.js`). **When a cost is queued, ask
whether it can still be paid when it is asked.**

### A TOKEN THAT LEAVES THE ARENA CEASES TO EXIST (v5.16)

Five sites had said so since v2.23, and the writers a tracer found over the ladder
did not ask (QUEUE item 3: twelve Might in one graveyard, and Pass Over offering one).
`parser.ceasesToExist(card, to)` is the one reader: a token outside the board and gear,
an ephemeral card bound for a graveyard. Every graveyard funnel asks it, and
`invariants.js` names a token anywhere else (`TOKEN-OUT-OF-ARENA`), so a forgotten writer
fails self-play (`test/tokenzone.test.js`). **When a rule is stated at five sites, census
the writers it governs, then make the STATE the guard, not the list.**

### A BOARD ATTACK COSTS A POINT WHATEVER THE CARD IS (v5.15)

The trainer gated the action point on `costsAP(card)`, the card's own type line, and an
aura's attack is Cosmo's "Action -" grant, so Waxing Specter (an Instant - Aura) swung
at 0 points (QUEUE N2). `parser.routeCostsAP(card, from)` is the one reader, asked by
both boards (`test/routeap.test.js`). **When a route borrows a card's play, ask whose
type line prices it.**

### A DECLARED DEFENDER CANNOT DISCARD ITSELF (v5.14)

v5.04 made every reader of the spendable hand skip the wall, and the hand-ability door
was missed: it asks about the card's OWN uid, so "Discard this" on a declared defender
was legal on both boards, and it withdrew the block for value (QUEUE N1).
`effects.handAbilityWhy` is the one body and `handAbilityOK` its negation; Rally the
Coast Guard's "discard A card", gated "while defending", is the positive control
(`test/defenderzone.test.js`). **When a census asks about the free hand, ask which
door spends the card itself.**

### A PREGAME PLACEMENT IS AN ENTRY TOO (v5.13)

Dash's starting item was a bare board entry: no counters, no `sd` clock (QUEUE
item 2). A played permanent gets both through `execute`, a token through the mint,
and `effects.placeStartItem` is now the third route, called by `judge.newMatch` and
by both trainer seats (`test/startitem.test.js`). `selfDestructOf` and `enterCtrOf`
are the one reader of each fact. Crank at game start is a ruling, recorded as
`start-item-crank-unasked`. **When you find a route that skips what every other
route gets, census every way a card reaches that zone.**

### A PLAYED ATTACK REACTION'S GO AGAIN IS THE TARGET'S TOO (v5.12)

v3.74 fixed the ability route and the played card kept reading `fx.ga`, so Stains of
the Redback and Run Through banked their controller an action point on every play
(QUEUE item 1). `execute` asks `printedKw(card, "go again")` for a played attack
reaction's own, and `attackRx` asks the same discriminator before granting the
target (`test/rxgaowner.test.js`). **When a fix lands on one route, census the
routes that reach the same reader.**

### MEASURE AN ORDER BY TRACING THE EVENT, NOT BY READING THE PAIRS (v5.11)

`simultaneous-trigger-order` is `stated`: a tracer on every trigger fire site, run
over the 3-seed ladder, showed every pair that fires together commutes, and the two
that did not were defects rather than orders (v5.09, v5.10). The recipe is in
`CHANGELOG.md` v5.11; its probe pins the pool's trigger census, so a parser change
that adds a trigger source forces the trace again. **An instrument that records
what fired together finds what a list of pairs cannot: the trigger that never
fired at all.**

### A POP DOES NOT SWALLOW THE DEFENDER'S TRIGGERS (v5.10)

Phantasm and "when this defends" fire on one event, the wall becoming final, and
`afterDefenders` returned on a pop before `defendsTriggers` ran. Four 6-power
attack action cards with a defend trigger (Clash of Might, Agility, Vigor and
Brothers in Arms) are themselves poppers, so each lost its own trigger. The
defender's triggers now resolve first, with the attack still on the chain, which is
the order that needs no ruling about "the attacking hero" after the attack is gone
(`test/phantasmdefends.test.js`). **When a branch returns early, ask what else that
event triggered.**

### A TRIGGER EXISTS AT THE EVENT; ITS ORDER IS DECIDED AFTER (v5.09)

"When this hits a MARKED hero" (Mark of the Black Widow, Mark of the Funnel Web) was
asked after the hit's other on-hit ops ran, so Two Sides to the Blade's granted
"mark them" satisfied it on a hero who was unmarked when hit. CR 4.1.8a's order
decides which simultaneous trigger RESOLVES first, never which ones EXIST.
`linkPayload` takes `_atHit` before `pend.onHit` runs, and every state gate in the
`condOnHit` loop reads it; a `way:` gate still reads the traces the ops leave
(v3.60). Found by tracing which triggers fire together on one event over the
3-seed ladder (`test/hitmoment.test.js`). **When two triggers share an event, ask
whether one of them changes the other's condition before you ask about order.**

### THE FEED NAMES WHAT WAS MISSING, AND WHAT MADE IT (v5.08)

`condWhy` is the one body for "condition not met (…)", and both evaluators ask it:
`execute`'s condition loop and `linkPayload`'s hit-time copy. The hit-time copy had
its own phrase list, and it printed `playedCls:lightning` into the feed. `wayWhy`
words an unmet "…this way" gate. Every token line leads with its source, and
`heroAbilityName` names a hero trigger off the hero CARD, never the seat ("You") and
never `sd.hero` (the hero KEY, a string). **When a second evaluator has its own
words, it drifts from the first**: this one had re-introduced a defect v4.97 fixed in
the main loop. `test/feedvoice.test.js` asks `condWhy` about every condition the
pool emits, through the whole parse.

### A PRINTED TARGET ON A PLAYED CARD (v5.07)

`effects.playTargetWhy` refuses a played card whose WHOLE payload is a targeted op
with nothing to target (Astral Etchings, Memorial Ground), asking the reader that
op's own resolution uses (`ctrPutCands`, `promptPickAskable`). A card printing
something BESIDE its target resolves the rest — the CR's answer is unsourced here,
so that is `played-target-partial-resolution`, stated, and a ruling to ask.
**Build a refusal for the shape a ruling is not needed for**, and record the rest:
the whole-payload case is the paid no-op v4.49 already refuses.

### ONE EVENT IS NOT A BUDGET (v5.06)

*"Prevent the next N damage"* is a budget spread over hits; *"the next time you
would be dealt damage, prevent N of that damage"* is one event, and what it does
not use is gone. Both filled `sd.ward`, so a shield of 3 that met a 1 kept 2 (46
banked points over 240 pairings). Shields live on `sd.wardNext`, each carrying its
own rider, are spent first by `preventDamage`, and are swept at the end phase.
**When two printed shapes feed one number, ask whether they spend the same way**,
and when you retire a field, check every scene and drill that only READS it: one
would have gone on passing by reading its own fixture.

### A CARD PLAYED IS NOT AN ABILITY ACTIVATED (v5.05)

Viserai's rite and Briar's Lightning both print *"PLAY a … non-attack action
card"*, and `execute` is reached by every route: a weapon swing fired the rite,
and `hist.non` counted instants, defence reactions and activated abilities.
`parser.isCardPlay(from)` is the allow-list of play zones, and
`isNonAtkActionPlay(card, from, half)` asks the type of what was played (a split
card is its half). **When a hero asks about cards PLAYED, ask which routes reach
the line**, and keep a mint that fires on an exact count inside the branch that
moves the count. The Briar drill's "non-attack action card" was a Defense
Reaction, which is v3.13 again: a fixture that pins an anomaly legitimises it.

### A DECLARED DEFENDER IS NOT IN THE HAND (v5.04)

Both boards hold the wall as uids into the hand (`blockH`) until the damage
step, so a declared defender LOOKS like a hand card to every hand reader. It is
on the combat chain. On the previous engine the seat policy pitched one 191
times and played one 114 times in 240 games: the card blocked AND paid, or
blocked AND resolved, and a declaration was withdrawn after CR 7.3.2b had fixed
it. `parser.handFree(sd, self)` is the one reader of the spendable hand, and
five hand-rolled copies of its filter now ask it (`test/defenderzone.test.js`
censuses a sixth). **When a representation keeps a card in a zone it has left,
census every reader of that zone**, not only the one that turned up the bug.

### AN INSTANT THAT PUMPS "TARGET ATTACK" NEEDS ONE (v5.03)

Lightning Press (an Instant) and Concealed Object's `{t}` ability print *"target
attack … gets +N{p}"* and are not attack reactions, so `execute` sent the pump to
`buffNext`: the target and its qualifier dropped, and it landed on the NEXT
attack of any kind (Briar's Scorpio, a weapon, swung for +3). It resolves through
`runOps`' `self` case now, onto the seat's own `pend`. `effects.pumpTargetWhy` is
the one reader, asked before anything moves by judge's play branch,
`rxTargetWhy`, `tryPlay`, `activateInstant` and `playAtSpeed`
(`test/instantpump.test.js`). **When a card names a target, ask which route
resolves it**: the reaction route had the target reader since v3.11 and the
instant route never reached it. Recorded rather than built:
`instant-pump-own-attack-only` (the opponent's attack is not offered) and
`attack-grant-misses-own-attack` (V of the Vanguard's grant lands after its own
damage; the reading that includes V is unsourced, so it waits for a ruling).

### A READER THAT ONLY ANSWERS WHEN IT IS WRONG IS RETIRED, NOT WIDENED (v5.02)

The whole-text self-pump fallback was widened five times, each time because a
new reader owned a "+N{p}" it read a second time. **Census the claimants before
the sixth widening**: of 20 pool records reaching it, none was a pump the parser
had missed, and three were live (Concealed Object, Cutty Shark, The Suspense is
Killing Me). Deleted, with `pumpRead`; `test/selfpump.test.js` pins the
non-attacks that still carry `fx.self`. **A safety net with no catch is dead
rules code that reads like a rule** (v4.11), and its only defence is the drill
someone wrote for a wording the database has never printed.

### A HANDLER RETURNED FROM A CLICK IS A DEAD TAP (v5.01)

`tapTwice(card, verb, commit)` RETURNS a handler. The trainer's arena row
wrote `onClick={()=>{ … return tapTwice(…) }}`, so React called the arrow and
dropped what it returned: no ally attack and no arena ability ever ran from
that row, while every source scan showed the right call in the right place.
It is an IIFE now (`onClick={(()=>{ … return tapTwice(…) })()}`), `gearBtn`'s
shape, and `test/tapdoor.test.js` censuses every plain-arrow `onClick` for a
returned `tapTwice`. **Found only by driving the tap on the real page** (v4.85:
an enabled control in front of a silent guard reads like a working one).

The same census of the trainer's weapon door found a one-board limit: it
refused every second swing, where judge reads the printed `Once per Turn` /
`{t}`, so Sledge of Anvilheim swung once in solo play. `parser.swingSpentWhy`
is the one reader. And an aura Cosmo arms (v3.84) had no trainer route at
all; `from==="aura"` is the ally door's twin, priced off `auraAttackOf`.

### READ A FEED, NOT ONLY A COUNT — AN ARSENAL ABILITY THAT DID NOTHING (v5.00)

Reading one Azalea self-play feed line by line found three paid no-ops that
repeated every turn: Death Dealer ({r}), Bull's Eye Bracers (destroy this)
and Azalea's own ability (her once-per-turn). v4.59's refusal asked about a
PICK, and an arsenal payload never opens one. `effects.arsNoOpWhy` is the one
body, and both `judge.abCostWhy` and the trainer's `tryPlay` ask it. It
refuses only when the arsenal is the WHOLE payload. **When a rule refuses one
payload shape, census the other shapes an activation's whole payload can
take.** The same reading found the token-created line doubling its period
and two possessives hand-rolled past `sp`. No counter here can see a line
that reads wrong; only reading one can.

### ONE CLAUSE, TWO EVENTS — "ATTACKS OR DEFENDS" (v4.97)

The defend half of *"when this attacks or defends, if …"* was flagged `approx`
and dropped, so Fyendal's Fighting Spirit and Full of Bravado did nothing on
a block (six records, `tier: full`). `alsoDef` rides on the gated cond entry
and `effects.defendsTriggers` answers it at the defender's seat from a closed
vocabulary (`DEFENDS_CONDS`). **An `approx` flag on a clause is a recorded
gap the audit counts as read**. The last one (Concealed Object's "enters the arena") was exact rather than approximate, and the field is retired at v4.98.
The same census made every "condition not met" reason a phrase
(`test/notmetvoice.test.js` drives every gated pool card).

### A FINISHED GAME IS A STATE EVERY DOOR MUST ASK ABOUT (v4.96)

Driven on the page, a probe that kept tapping after its hero died reached
-534 life: `takeIt` never asked `s.over` and the bar stayed lit under the
loss panel. `sheetFirst`, the guard every trainer door opens with, asks it
first now, so the rule lives once. The same version read the defend door
against `judge.legal`: the defender cap is one body (`parser.defCapWhy`), the
player's side records `chainBlocked` (CR 7.3.2b), and the door names its
refusals instead of `handAct` pre-screening them into dead taps.

### FOUR DOORS, ONE BODY, AND IT PAYS ON DEMAND (v4.95)

The reverse census of v4.91: every `judge.legal` refusal read against the
trainer's doors. The trainer's four instant-speed doors (a reaction from hand
or arsenal, Iyslander's arsenal instant, an instant on the opponent's turn)
were each a private copy of "play a card". Each one charged the PRINTED cost
(no Frostbite, no discount), refused unless it already FLOATED (RULING
2026-08-01 forbids banking, and CR 4.4.3e leaves 0 on the opponent's turn, so
every costed defence reaction was dead), skipped `execute` (nothing a play
records was recorded), and read a defence reaction's value BEFORE its text
ran (Sigil of Suffering's own arcane never met its own +1{d}).
`effects.playAtSpeed` is the one body: `effCost`, pitch on demand for the
shortfall, `execute`, then `defendValue`. `parser.payCeiling` moved out of
judge so both boards ask one reader of what the hand could raise.
**When a door resolves a card without `execute`, census what `execute`
records** — the charge was the visible defect and the history was the quiet
one. Recorded: those doors ask no fusion or X
(`trainer-instant-doors-no-declarations`).

### A FACE-DOWN PIECE'S ABILITIES WAIT FOR THE FLIP (v4.94)

> RULING (user, 2026-10-04): *"you have to flip cloaked cards using their
> active abilities before you can use their static abilities."*

Uphold Tradition, the pool's only Cloaked card, prevented damage with its
Ward 1 from the moment it was dealt face-down. `parser.abilitiesLive` is the
one reader (destroyed OR face-down is off, a board entry read through its
card), and every scan that reads a static or a trigger off the gear zone asks
it: `wardBearers`, `auraAttackOf`, `arcaneSoaks`, `gyFirstGaKw`, the two
counter readers, and five watcher scans in `effects.js`. **Eleven scans each
wrote `!g.destroyed` by hand**, and a census in `test/cloakedlive.test.js`
holds them to the reader. Triggers are off too, which is the conservative
reading of "static". Defence is moot and PINNED: no Cloaked record prints
one, so the day one does a drill asks the question.

### A LIGHTNING ATTACK ANYWHERE ON THE CHAIN (v4.94)

> RULING (user, 2026-10-04): *"For Scorpio the lightning attack has to be on
> the chain even if it was link 1 and you are link 3."*

Scorpio, Comet Tail's gate was `unreadable` and refused on both boards. It
reads as `ctrlAtkOf` now, answered by `effects.chainAtkOf` off the whole
chain plus the live link. **A chain entry had no type and no controller**, so
`linkPayload` stamps `ty` (the structured array, v2.39) and `by`, and
`WIRE_V` went 22 -> 23. The fixtures that wrote a chain by hand passed
against a push that stamped nothing; a driven Fry-then-Scorpio drill is what
bites. Measured: **59 Scorpio swings in 48 Briar games, against 0**; her
ladder moved 16.0 -> 18.0 with overlapping intervals (noise by v4.40's rule).
The CR site is unreachable from the sandbox, so both are recorded as the
user's rulings rather than as CR citations.

### A CARD IS PITCHED ONLY WHILE THE COST IS UNPAID (v4.93)

RULING (2026-08-01): no pitching to bank. Both boards enforced WHEN a payment
opens and neither enforced HOW MUCH it may take, so paying 1 with two blues
floated 5. `parser.pitchExcessWhy` is the one reader and both payment confirms
ask it. **The rule is sequential**: legal exactly when SOME selected card was
still needed (it can be pitched last, and may overshoot) — "every card needed"
refuses a red-then-blue that the rule allows. **A Chi cost is a second
requirement** (v4.54): Enigma's {c}{c}{c} opens a payment with resources
already floating, and a resource-only test refuses every Chi payment there is.

### AN ATTACK'S BASE POWER IS ONE READER, AND PUT IN CONTEXT IS ENFORCED (v4.92)

"Base {p}" is the printed power for most attacks, the WARD for an aura Cosmo
turns into a weapon (v3.84), and a printed DEFINITION for Plasma Barrel Shot
(v4.49). Four of five sites wrote `card.power || 0`, so against an aura attack
or the Gun the base read zero and Arakni's traps fired off an unpumped attack.
`effects.basePowOf` / `attackBase` are the reader; the traps' `defPumped` asks
`pendPumped`, which also counts a reaction pump already resolved onto the
link (`pend.rxPump`), which that copy missed.

**PUT IN CONTEXT'S LIMIT WAS A RULE ON NEITHER BOARD.** The trainer checked it
in the DECLARATION door, below an early return for every defence reaction —
and the card IS one (it is played, never declared, CR 8.1.3a). So the check
could never run, and the table had none. `effects.defLimitWhy(card, base)` is
asked by `judge.legal` in the defence-reaction window and by both trainer
reaction doors, refusing before the card leaves the hand (ruling 2026-07-25).
**When you find a check, ask whether its door is one the card can reach.**

**AND A SECOND REVIEW OF THE PREVIOUS VERSION FOUND SEVEN THINGS ITS FIRST
MISSED**, every one a shape this file names: two scans that pinned the inner
refusal and not the gate around it (`if(!(…))` and `&& false` both passed), a
structured-array claim asserted on the helper and never at the rule site, a
greedy order no fixture could express until a Frostbite raised the cost to
2, an advisor guard scanned where it could be DRIVEN, three comments
disagreeing about one fact, a missed `WIRE_V` bump (22 now), and one refusal
spelled two ways across two boards (`promptZoneWord`, which learned
`banish`). **Run the review again after the fixes land**: the first pass
found the hold, the second found that the drills guarding it could be gagged.

### WHEN YOU FIND A RULE IN THE TRAINER, CENSUS THE TRAINER (v4.91)

v4.90 wrote the rule down (*grep judge for it*); this version ran it over
every refusal in the trainer's play doors, each read against `judge.legal`.
Two had no twin at the table and both were sev-3:

- **An arrow is played from the arsenal** (ruling 2026-07-25). The trainer
  refused it with a private line; the table played all eleven of Azalea's
  arrows from hand. `parser.playZoneWhy` is the zone rule WITH its reason,
  `playableFromZone` is `!playZoneWhy`, and the trainer's door now asks it
  for every zone a card is played from (hand, arsenal, graveyard, banish).
  The subtype is `parser.isArrowCard`, off the structured array.
- **An additional discard cost must be payable.** Savage Feast swung at the
  table with an empty hand and logged the cost away; the trainer's own check
  forgot that a card PITCHED for the resource cost is not there to discard.
  `parser.addCostWhy` asks whether some payment leaves enough behind (the
  fewest-card payment is the greedy one), and both payment confirms refuse a
  pitch that spends the discard's cards.

**AND A LADDER MOVE YOU ATTRIBUTE TO THE POLICY IS A CLAIM — MEASURE IT.**
Azalea fell 4.3 → 2.0 wins a seed and the first reading blamed the arsenal
pick. A policy fix built to test that changed the pick ZERO times in 58
arsenal steps (her arrows are already her biggest cards), so the drop is the
rule — one arrow a turn — and the fix was not shipped.

### A RULE THAT LIVES IN A TRAINER CLOSURE DOES NOT EXIST AT THE TABLE (v4.90)

`fx.playIf` ("Play this only if …") was answered by a closure inside
`Battle` and nowhere else, so `judge.legal` never asked it: Bear Hug, Run
Roughshod and Duty Bound Blitz were playable at the table against their own
first line, and the self-play ladder played Duty Bound Blitz 40 times in 16
Boltyn games with nearly no yellow card charged. `effects.playIfOk` is the
one evaluator now, it reads the printed number, colour and turn the closure
dropped, and `had6ThisTurn` is one body both contexts hand `execute`.
**When you find a rule in the trainer, grep judge for it**: v3.01's shape,
and the trainer being a React closure is what hides it from every drill.

- **"This turn" on a zone needs a stamp at every writer.** `_soulT` is set
  by the three writers that add to a soul, and a source census holds them.
- **A ladder move can be about the POLICY.** Boltyn fell 7.3 → 1.0 wins a
  seed: the illegal plays are gone, and `sparring.act` never takes an
  optional charge (v4.33), so the card is dead to it. Report that; do not
  tune it inside a rules fix.
- **RE-MEASURED AND REVERSED AT v4.99**, as its own change: the policy takes
  one charge with its lowest-pitch card, and Boltyn's ladder went 2.0 →
  9.7 a seed (disjoint). A stated policy choice is a measurement, and
  measurements expire when the rules under them move.

### A GATE THE PARSER READS AND NOTHING ANSWERS IS A GATE WAVED THROUGH (v4.89)

`activateIfOk` ended `return true`, and `playedNamed` had no branch, so Quick
Clicks (go again) and Swiftstrike Bracers (+2{p}) activated with no Nimblism
played. The census pinned the kind as EMITTED and never asked whether it was
ANSWERED. Now the fallthrough refuses, `hist.playNames` answers the gate, and
`test/condcensus.test.js` asks both directions. **When a census pins what a
reader emits, pin that each one has a branch**: a half census reports read
for a rule that does nothing.

- **An evaluator's default is a ruling.** An unknown kind answering TRUE is
  an ability escaping its printed limit; answering FALSE is inert, never
  free (v2.04).
- **A swing is an activation.** judge's weapon branch never asked the swing's
  gate, so Scorpio swung freely at the table and the trainer refused it.
  Its condition is a ruling the user owns (`scorpio-lightning-attack`),
  **answered and built at v4.94**: a Lightning link anywhere on the chain.
- **Two drills used Scorpio as a cost-0 swing** and were valid only while the
  table ignored its gate; Raydn, Duskbane carries the property now.

### THE TRAINER HAS NO ORACLE, SO EVERY DOOR IS A RULE (v4.88)

The table dims every control off `judge.legal`; the trainer's controls each
call their own `setG` door. A dead-tap sweep (tap every lit control at phone
dimensions, flag any tap that changes nothing and says nothing) found instant
abilities dead in the reaction window and nine doors with no live-sheet
guard. `sheetFirst` is the one guard and `test/sheetdoors.test.js` holds
every door in `Battle` to it. **When you add a trainer control, add its door
to that census**: an unguarded door is a play the table refuses.

**AND READ REACT STATE FROM THE ROOT.** A DOM node's fiber can be the stale
alternate, so a probe that reads state through one reports live taps as
dead. Walk `#root`'s `__reactContainer$…` current tree instead.

**A PRINTED TARGET IS ONE READER, ASKED BEFORE ANYTHING MOVES.** Four sites
asked whether an attack reaction had a legal target and each asked a
different piece: `judge.legal` asked `selfQ` alone, so Pummel (its
restrictions ride on `fx.modes`) and Run Through (on `gaQ`) were LEGAL at
the table against an attack they cannot target, and were spent for nothing.
`effects.rxNoTargetWhy` is the one reader now, asked by `judge.legal`,
`rxTargetWhy`, `attackRx` and all three trainer doors
(`test/rxtarget.test.js`). **A target qualifier lives on `selfQ`, `gaQ` OR
`fx.modes`, so a check that names one of them is a check that misses the
others.** And a sparring drill was passing because of it: its "unrestricted"
reaction was Two Sides to the Blade.

### A HAND ABILITY IS AN ACTIVATION TOO (v4.87)

"Instant - Discard this: …" prints no resource cost, so nothing priced it:
Frostbite neither taxed it nor shattered. `parser.handAbilityTax` is the
hand-ability route through `costTaxes`, `effects.frostShatter` is the one
shatter both `execute` and `activateHandAbility` ask, and Rally the Coast
Guard's "Discard a card" asks which card through `discCostChoice`. **Every
activation route is a place a tax can be missed**: v4.86 found the ally
attack, this found the hand; the next one added must go through
`costTaxes` too.

### A TAX READS WHICH PAYMENTS IT REACHES (v4.86)

Frostbite prints "cards **and abilities**", Hyper Inflation "**cards** …
to **play**", Cartilage Crush "their first **action**". `effCost` added all
three to everything, and an ally's or an aura's attack (priced off its own
line, never `effCost`) paid none: Frostbite was destroyed by an activation
it never taxed. `parser.costTaxes(c, sd, o, route)` is the one reader, with
`isActivation` and `isActionPaid` beside it, and the ally/aura route is the
caller's answer. **When a cost has two readers, a tax added to one is a tax
the other does not charge**: v3.44 correctly kept the ally attack off
`effCost`, and every tax written after that missed it.

### A BUTTON OFFERED, AND A GUARD ABOVE IT THAT REFUSED THE TAP (v4.85)

`tryPlay` returned on `mode === "stack"` before it read anything, so its own
`_attackRx` legality (written for that mode) was unreachable. Every
attack-reaction ABILITY was dead on the trainer in the only window it is
legal in, while v3.74's `heroPowWindowOK` enabled the button there. **Found
by driving the page at phone dimensions**; the drill beside it had recorded
the tap as "unvalidated rather than reported as shipped", and that record
came due. The guard lets `_attackRx` through, `resolvePlay` keeps the
window, and `rxWall` is the one reader of the wall both reaction routes ask.

**WHEN YOU FIX WHERE A CONTROL IS OFFERED, DRIVE THE TAP.** An enabled
button in front of a silent guard reads exactly like a working one in every
source scan.

**AN ACTIVATION'S DISCARD COST ASKS WHICH CARD**, as a pending before the
payment (`discost` at the table, `discpick` on the trainer, the `xval`
shape). `prompts.discCostChoice` is the one reader, and it asks only when
two different cards could pay. `holdPlay` clears the declarations it
captures, because an activation reaches it without `commitPlayBoosted`.

### `npm run unanchored` — THE CENSUS, STANDING (v4.84)

The census below, promoted: a `vm`-realm copy of `parser.js` with every
`c.match(` and `.test(c)` in `classifyClause` wrapped. Seeing the `.test(c)`
rules is what found the tenth defect: **the if/when handler did not know
`whenever`**, so every "Whenever …" sentence fell to a loose payload rule
(Teklovossen's discard lost its trigger and hero gate). `when(?:ever)?` now,
with exactly four records' parse moving. 72 sentences in 16 families are
pinned, each with its reason. **A family arriving is a rule that has started
to swallow sentences: read them before pinning.**

### THE UNANCHORED-MATCH CENSUS, RUN ONCE (v4.83)

Instrument every `c.match` in `classifyClause`, parse the pool, and for each
clause that reads `run` compare the match that produced it with the whole
sentence. Most leftovers are legitimate (a target, a window, a sentence a
whole-card reader claims later). Three were not: **Aether Spindle's "opt X"
read as opt 1** (`m[1]==="x" ? 1`), **Spectral Manifestations' gated counters
dropped** at the token rule's comma, and **The Suspense is Killing Me's
standing "first attack each turn" fired once on play**. All `tier: full`.

- **An X the engine counts off an event is a `way:` gate** whose op takes the
  number from the trace (`dealtX`), so an arcane barrier's sheet carries it.
- **A standing static on a permanent is a card fact read where it applies**
  (`fx.firstAtk`, at the declaration), never an op fired on play.
- **A drill that asserts a card's parse can be asserting its bug.**
  `chi.test.js` pinned Manifestations' bare mint as "already read"; v3.13's
  rule, a guard that pins an anomaly legitimises it.

### A MATCHER ANCHORED AT NEITHER END ANSWERS FOR EVERY SENTENCE IT APPEARS IN (v4.82)

The plain draw was `c.match(/draw … cards?/)` and sat above every payload
reader, so "draw a card AND create a Gold token", "…and this gets +2{p}",
"…then put a card … on the bottom" and Art of Desire's whole "whenever this
banishes a red card, draw a card and gain 1{h}" all read as a bare draw.
Every one was `tier: full`. **Anchor the loose rule itself** rather than
writing a fourth compound rule above it: three earlier fixes each stopped it
stealing one wording and left it free to steal the next.

- **`RX_DRAW_THEN`** sends the tail back through `classifyClause`; an
  unreadable tail, or one with its own schedule, refuses the whole sentence.
- **The put-back** is a hand pick; "top or bottom" is `modalPrompt` first.
- **Art of Desire's trigger rides on its banish** (`foeBanishTop[2]`), which
  now files the card into the banished zone instead of into no zone.
- **Transcend stashes and flips at the filing**, so the feed reads in printed
  order and a hand pick the card queued excludes the fresh Chi (`notUid`).

**WHEN YOU ANCHOR A LOOSE RULE, CENSUS WHAT IT WAS ANSWERING.** Instrument
the rule's `return`, parse the pool, and read every sentence that reaches it
(`drawcensus`, one scratch script): the census is what found the dropped
trigger, the lost banish and the transcend order.

### A DISCARD WITH NO RANDOMNESS IS THE DISCARDER'S CHOICE (v4.81)

`selfDiscard`/`foeDiscard` took the back of the hand on both boards, so
Portside Exchange's Gold, Jittery Bones' go again and "they discard a card"
were all decided by the engine. With a real choice (a hand bigger than the
discard) the op now queues a pick addressed to the DISCARDER and HALTS the op
list. What follows rides on the sheet as `discard: {by, self, rest, conds,
costRider}` and runs back at `by` once `discardChosen` has filed the cards
(`gyDisc`, afterDiscard at the discarder).

- **A condition that reads a discard waits for it**: `execute`'s
  `runWayConds` and `linkPayload`'s on-hit loop hand `way:discardPitchN` and
  `way:took` to the sheet (`attachDiscardRider`), and a modal cost's rider
  goes the same way. v4.77's `wayRider` shape, one trace over.
- **The seat policy keeps the old answer** (`promptDiscardDefault`), so the
  ladder measures the route, not a new policy.
- **COSTS are not this.** An activation discard cost is paid before
  resolution and needs a pending, not a sheet (`cost-discard-auto-picked`,
  stated).

**WHEN YOU MAKE A CHOICE ASK, GREP FOR WHO ANSWERED IT BEFORE.** The trainer
answers seat 1's `soak` and `pay` sheets itself. A discard sheet addressed to
the dummy would otherwise have been put to the PLAYER.

### A "WHEN THIS ATTACKS" SHEET IS ASKED WHEN IT ATTACKS (v4.80)

The ops fire at declaration (v4.08), but the SHEETS they queue did not open
there. `execute`'s attack branch stops at `_declared` (v2.73), before its own
`openPrompt`, and neither board drained the queue after declaring. So Jack Be
Quick's +1{p}, Jittery Bones' go again, Fire that Burns Within's +2{p}, Pick
Up the Point's retrieve and every Runechant soak were answered AFTER the
damage they change. **218 sheets per ladder seed.**

- **Table:** `declareAttack` ends `openPrompt(settle(n))`.
- **Trainer:** `resolvePlay` pauses with `_declPending` (`_wallPending`'s
  twin, v4.57), and `openPrompt` resumes `afterDeclare`. The dummy measures
  `pend.total`, so an answered pump is on the swing it blocks.
- **The trainer now freezes under a live sheet** (`tryPlay`,
  `activateInstant`, `endTurn`, `closeChain`), as `judge.legal` always did.

**WHEN AN EFFECT QUEUES A SHEET, ASK WHICH CALLER DRAINS IT, ON EACH BOARD.**
"Prompts drain at the tail of `execute`" is true of every branch but the one
that returns early, and an attack's is the one that does. v4.78 wrote the
sentence and its drill drained the queue by hand. Drills that walk a real
precon through the attack step now use `H.move`, which answers a live sheet
before passing.

### A DESTROYED PIECE IS FILED WHEN IT IS DESTROYED (v4.79)

v3.54 filed destroyed gear at the controller's end phase and stated it as an
approximation whose observable difference *"needs a destroy AND a retrieve
inside one turn cycle"*. **Arakni's deck is that cycle**: Mark of the Huntsman
destroys itself, and Pick Up the Point retrieves a dagger from the graveyard,
which was empty every time the loop was played inside one turn.

**v3.54's reason was about WALLS and it is kept exactly.** The trainer's
`blockG` is INDICES into `gear`, so `effects.fileDestroyedGear` spares a seat
with a declared wall (either board, uniformly) and the seat the trainer's
`{k:"def", gi}` layers point into. Every other destroyed piece is filed by the
end of the resolution that destroyed it: at the tail of `execute` and
`applyAnswer` (wrappers, so no return inside either body is missed), and
where each board releases a combat wall: judge's `strike`, the trainer's
`resolveStack` and `finishBlock`. The end-phase sweep stays as the net.

**A DRILL THAT READ `.destroyed` OFF THE GEAR ZONE WAS ASSERTING THE
APPROXIMATION**, not the rule. Fourteen files did. `test/helpers/judged.js`'s
`filed` and `banished` ask where the card GOES, so a regression to a flag left
in `gear` fails. **And a scene that picks a graveyard card by POSITION broke**,
because the destroyed piece is now filed in front of it. Pick by uid.

**THE RECORD'S PROBE COULD NEVER HAVE GONE RED** (v4.36's inert probe, again):
its deviation half asserted a hand-built state. When you close a record, read
its probe as though it were new.

**AND DRIVING THE LOOP AT THE TABLE FOUND v4.78's CLAIM FALSE.** A prompt
queued at declaration is not opened until `strike`, because
`judge.declareAttack` never drains the queue, and v4.78's drill drained it by
hand (`if(!g.prompt) g = J.openPrompt(g)`). **A drill that supplies the step it
is testing proves the step's consumer, not the step.** Fixed at v4.80.

### A RECORDED REASON FOR HOLDING A KIND BACK CAN GO STALE TOO (v4.78)

`DECL_OPS` (v4.08) is a pinned allow-list with a reason beside every kind it
refuses. Two of those reasons had gone stale, and asking again moved two
cards (Hyper Inflation's tax, Pick Up the Point's retrieve, both Arakni's) to
declaration, because a single chain link can observe each. A third reason
(*"`buffNext` fired here is taken by THIS attack"*) was stale in its
MECHANISM: it was written when these ops pre-ran before `pend` existed.
**Routed there and driven**, the grant waited for the next attack. It stays
out for the truer reason: moving it is unobservable.

**When you keep a thing out of an allow-list, re-check the reason at the
site it is about, not at the site it was written for.** v3.69's rule (ask
the engine, not the record), applied to a list's own header.

### DAMAGE IS JUDGED WHEN IT LANDS (v4.77)

> *"**Surge** - If this deals more than 2 damage, it gets **go again**."*
> — AETHER QUICKENING, Blaze's

**THREE DEFECTS, ONE SHAPE: a question about damage asked before the damage
had landed.** Six cards across Iyslander, Blaze and Briar, all `tier: full`.

- **Surge read a prediction** (`amp > 0`, before the op ran). It is a late
  `way:dealtOverN` now, off the trace `arcaneHit` records inside `left > 0`,
  so CR 7.5.5 governs it for free.
- **A hit DEFERRED into an arcane-barrier sheet had not landed** when the
  late pass asked, so every *"if damage is dealt this way"* read FALSE against
  any barrier-wearer, declined or not. The conditions ride on that sheet as
  `wayRider` and `applyAnswer` settles them at the DEALER's seat (borrowed
  and handed back). Go again goes on the live `pend` if the card is still the
  link, otherwise it is the action point (CR 5.3.5).
- **A soak sheet that LAPSED took its damage with it.** Options bind at build
  time, so paying for the first of three Runechant soaks left the other two
  unaskable, and the drain dropped them with their damage.
  `prompts.promptLapse` resolves a lapsed soak as its default answer, on
  **both** drains. **When a variant carries its PAYLOAD in its answer,
  "nothing to ask" is not "nothing to do".**

**WHEN A NEW ANSWER-TIME FIELD RIDES A PROMPT, THE SPEC CENSUS SAYS WHETHER IT
IS LIVE.** `wayRider` arrived on the 34 driven legs with no leg written, so
the barrier deferral happens in real games. Two premises are drills (no `way:`
gate carries `instead`; each of the six deals one arcane instance), and a
field that could only read 0 was deleted rather than kept (v4.11).

### SPELLVOID X — THE CARD ANSWERED ITS OWN REFUSAL (v4.75)

> *"**Spellvoid X**, where X is the number of chain links you control."*
> — MASK OF THE SWARMING CLAW, Fai's Head piece

Refused since v2.32 because *"the chain belongs to the ATTACKER rather than
to the hero being hit"*. **That is true, and it is exactly what the printed
"you CONTROL" answers**: a chain link is controlled by the player whose
attack it is, and every link on a chain is the turn-player's. So X counts
the wearer's own links while they are attacking, and is 0 on the opponent's
turn.

**WHEN A REFUSAL'S REASON IS A FACT, CHECK WHETHER THE CARD ALREADY STATES
IT.** A true premise is not the same thing as an unreadable card. Here the
printed text supplied the missing half of the reasoning.

- **`parser.linksControlled(g, seat)` is the one reader.** It counts the
  resolved `kind:"atk"` links on the strip (an arcane entry is not a link,
  v4.39), plus one for a `pend` the seat declared. The attack being answered
  is a link from its declaration (CR 7.2) and joins the strip only when it
  resolves (v3.99).
- **The count is the caller's answer, and never stored in the parse**
  (`name|pitch` memo, v3.39). `arcaneSoaks(sd, {links})` offers it, and a
  caller that says nothing gets 0.
- **One spelling of the where-clause.** `SPELLVOID_X` is read by the clause
  reader and by `spellvoidX`, and a printed `Spellvoid N` is never an X.

Measured: no tier moves (the line was already a `noop`); the ladder is
byte-identical because `defaultPicks` wears the Blade Beckoner Helm (1) over
the Mask (0), which is the fifth loadout-shaped zero; 8 sabotages, 8 bite.

**A GENERATED REPORT IS NOT DOCUMENTATION.** `tools/crindex.js` read
`SWEEP.md` as docs, and that report cites CR rules inside a category label
printed once per broken card. So the index's rule total moved with the
POOL's health (63 → 61 the day the last "no schedule" card was built).
v4.02 excluded the index's own report by name; the family is recognised by
its `Generated` header now, and the set is pinned. **Ask what a corpus
READS, not what it found**: the reports cite nothing today, so a citation
check passes with them included.

### A CONTROL CHANGE, OWNERSHIP FIRST (v4.74)

> *"When this hits a hero, {u} an ally they control, then steal it until
> the end of this action phase."* — JACK BE QUICK, Briar's

**THE POOL'S ONLY CONTROL CHANGE, AND THE LAST DECK CARD.** With it every
deck card in the pool reads in full: audit **405 full / 0 part**, and `npm
run gaps` reports 0 unfinished.

**THE RECORD SAID WHAT WOULD GO WRONG, SO THAT WAS BUILT FIRST.** Moving the
entry without its OWNER is a card that works until it dies, then files into
the thief's graveyard (v3.23). So the owner is stamped twice: on the board
ENTRY (`owner`, for the return) and on the CARD (`_owner`, which survives
any exit).

| | |
|---|---|
| the pick | the STEALER chooses among THEIR living allies; one is taken on the spot (v4.68) |
| the move | untapped, both stamps, and its counters bag travels with it |
| the return | `effects.returnStolen`, step (0) of `beginEndPhase`: "this ACTION phase" is over before the end phase begins. It comes home TAPPED if it swung, and only its own controller's untap step lifts that (CR 4.4.3d) |
| a death | `damageAlly` and `sweepArena`, the two ally-death sites, file into the OWNER's graveyard and strip the stamp |
| every other exit | `STOLEN-CARD-OFF-BOARD`: a stamp found anywhere but a board is a site that filed it wrongly, CAUGHT by the judges rather than trusted to a census of every board exit |

**A CARD STOLEN BACK GOES HOME**, stamps stripped: two Jacks on one ally
return it to its owner, not to a third party.

**THE WIRE NEEDED NOTHING.** Entry fields ship verbatim and `_owner` is an
underscore stamp (an instance key), so the round trip keeps both and the
hashes agree. `report.js` names a stolen entry, or a report reads like a
zone bug.

**MEASURED, AND RARE ON PURPOSE.** In 84 Briar games Jack attacked 33 times
and 23 hits found no ally to take. Only Gravy Bones fields allies, and in
60 Briar v Gravy games there was one steal, handed back, with no
violations. So the ladder is byte-identical and no route counter was added:
a number that reads ~0 because of the matchup is about the matchup (v4.24,
v4.52). The whole cycle is driven by drills and a Briar scene instead.
**23 sabotages, 23 bite.** Two first-pass silences were my fixtures: no
near-miss dropped the untap alone, and the entry-shape fixture tripped the
other half of its own check (v3.62).

### A HALVING THAT STARTS AND ENDS MID-GAME (v4.73)

> *"Crush - When this deals 4 or more damage to a hero, until the end of
> their next turn, the base {p} and {d} of attack action cards they control
> are halved, rounded up."* — WALK IN MY SHOES, Lyath's

**THE LAST OF TWELVE CRUSH RIDERS, REFUSED FOR THIRTY-FOUR VERSIONS**, and
the reason was good: `build.halveCard` halves Lyath's own cards once, at the
DEAL, because thirty readers of a base value is thirty chances to miss one
(v3.78). **The build keeps that argument rather than dropping it.** The value
still lives ON THE CARD, so every reader (the declaration, `defendValue`, the
`pumped` base, Crush the Weak's threshold, the policy, the display) sees it
without being told. What is new is only that `effects.restampHalving`
re-stamps the victim's attack action cards at the two moments the window
changes: when the crush pushes it, and when their end phase drops it.

**"UNTIL" IS NOT "DURING".** The other four next-turn riders are ARMED and do
nothing until their turn. This one is live at the crush, so the entry rides
`nextTurn` for its END alone: armed at their turn start, dropped in step (7)
of their end phase.

**THE COUNT IS DERIVED OFF THE SCHEDULE, NEVER BANKED.** Two crushes quarter,
and the first to close leaves the second standing. Nested ceilings compose,
so neither the order two windows opened in nor Lyath's own deal-time halving
in a mirror can change the answer. `_unhalvedPow`/`_unhalvedDef` hold the
value before any window, are opt-in (v3.58), and leave with the last window.

**AND THE TRAINER NEVER ARMED SEAT 1.** `armNextTurn` was called at seat 0's
turn start only, so an entry aimed at the dummy never armed and so never
EXPIRED. That was harmless while every kind waited on a swing the dummy
fabricates, and would have been a PERMANENT halving here. `foeBegin` arms it
now.

**EVERY ZONE IS STAMPED, AND THAT IS STATED** (`halving-reads-every-zone`):
the CR's "control" reaches the chain and the defenders, and a card in a hand
is held. Lyath's own static has always read the same way. A card minted
mid-window is not stamped, and that is unobservable: the pool's only attack
action card an effect creates is Crouching Tiger, which prints 0 power and
no defence (pinned as a premise).

### A FREE X, DECLARED BEFORE THE PAYMENT (v4.72)

> *"Create X Frostbite tokens under target hero's control. Then if this was
> fused, deal arcane damage to that hero equal to the number of Frostbites
> they control."* — ICE ETERNAL, cost **XX**

**THE RECORD SAID "NOTHING MODELS AN X COST" AND THE CARD WAS FREE.** The
database carries no number for `XX`, so `cost: null` read as 0. Reading the
mint alone would have shipped X Frostbites for nothing. That is v4.71's
Beckoning Haunt one route over. **When a record refuses a PAYLOAD, check
what the COST reads as first.**

**X IS A CARD FIELD AND A DECLARATION, NEVER A PARSE.** `cx` counts the X in
the printed cost on both loaders (`DATA_VER` `sage-v14`). The number is the
player's, declared as an `xval` **pending** before the payment (a cost is
never a queued prompt, v3.34), and it rides on the STATE as `_x`, never on
the action. So a crafted `play` carrying its own `x` is still asked.
`costCtx.x` hands it to every `effCost` reader. The bound is what the seat
could raise, never counting the card being paid for. `_x` is in `HELD_DECL`
and is cleared on commit, cancel and resolution. **An Action clears
`HELD_DECL` twice**, so the "commit keeps `_x`" sabotage is silent against
Ice Eternal, and a synthetic X **instant** is what reaches it.

**AN UNDECLARED X MINTS NONE.** Inert, never free (v2.04).

**"THEN IF THIS WAS FUSED" IS `way:fused`, A LATE GATE**, because its payload
(`arcaneCount`) counts every Frostbite the target controls **after** the
mint. The main loop runs before the ops (v3.60) and would count the board
without them. A `then if` whose gate is not fusion refuses.

**THE POLICY ANSWERS THE LARGEST X, AND IT COSTS FUSION, MEASURED.** Fused
plays went 10 of 21 → 1 of 20, because maximum X pitches the Ice card the
reveal needed. Recorded rather than tuned: weighing the two is a judgement
about the hand `sparring.js` does not make. `WIRE_V` 17 → 18.

### AN X THE CHOICE SETTLES, AND AN X NOTHING CHARGED (v4.71)

Beckoning Haunt's *"{x}{x}{r}, destroy this: Return target aura with cost X
…"* reads now: X is the chosen aura's cost (Blaze's shape, v3.39). **And
`parseHeroPower` used to read `{x}{x}{r}` as cost 1**, so the X pips are
counted (`x`, stamped `_xPips` by all three builders) and COUPLED: X pips
with no settling pick refuse, and so does a pick that settles an unpriced X.
**`parser.abPickBound(sd, ab, ctx)` is the one reader of what is
affordable**, asked by both boards' legality with the game's half of the
fixed cost. The queue site bounds the sheet off the resolving powCard, and
the answer charges X per pip, never pitching the aura it returned. The class
word before "(non-)attack action card" is now a closed vocabulary
(`ACTION_CLASSES`: wizard, runeblade), after "target" read as one. Choices
made at resolution rather than activation are recorded as
`activation-choices-at-resolution`.

### A GRANTED BAR RIDES ON THE PUMP AND ASKS THE ZONE (v4.70)

Release the Tension grants its next arrow *"Defense reactions can't be played
from arsenal this chain link."* `noDrx` is `true` (every zone) or the zone
NAME, `parser.quotedStatic` reads the static rider beside the on-hit
`quotedRider` (not a widening of it), the collecting arrow carries it onto
`pend.noDrx`, and **`drxBarWhy(link, card, from)` is asked by all three doors
with their own zone**. The narrow bar never closes the hand; that is the
half v4.60's refusal protected, and a drill drives it. The grant's feed line
now names what its rider does (`riderWords`); it used to say "goes again if
it hits" for every rider.

### THE SAME CARDS IS NOT THE SAME GAME (v4.69)

Both table handshakes compared `DATA_VER` alone while net.js's refusal said
*"check APP_VER / DATA_VER"*. Replaying sixteen v4.68 logs on v4.67 from the
same opening, **2 of 16 diverged**, with the same card data and the same
`WIRE_V`. **`lobby.buildId(appVer, dataVer)` is the one spelling** and the
trainer hands the same `TABLE_BUILD` to both handshakes
(`test/buildid.test.js`). **When a message names what it checks, check it
checks that.** It also means a forgotten `WIRE_V` bump can no longer desync
two releases, which is why v4.59's prompt-field ledger is not built.

### A CHOICE OF ONE IS CONFIRMED ON THE SPOT (v4.68)

v3.55's rule (*a sheet offering one forced choice is a tap that teaches
nothing*) lived only in `ctrPut`'s fast path. Measured: **114 pick sheets in
210 games** were a mandatory choice among one card, 108 of them Fai's.
`prompts.promptForcedSel` is the reader, and both boards' `openPrompt`
confirm a forced sheet through the one `applyAnswer`, with the rest of the
queue behind it. **`buildPrompt` answering null is NOT the same thing** — that
SKIPS the spec, so the printed move never happens.

**FORCED MEANS A MANDATORY `pick` OVER EXACTLY ONE CARD.** Two cards for two
deck slots is an ORDER (v4.59), and an optional pick over one card is the
printed "you may" — both still ask. **A drill about a SHEET needs two legal
candidates now**; a drill about a WRITER can take the forced answer, because
it reaches the same writer. `test/forcedpick.test.js` holds both halves and
pins the trainer's call as a whole conditional (v4.55).

**JACK BE QUICK'S STEAL WAS RECORDED, NOT BUILT** (`control-change-steal`,
open). Nothing moved an object between SIDES, and a stolen ally is
controlled by one seat and owned by the other — half-building it files a
dead ally into the wrong graveyard (v3.23). **BUILT AT v4.74** with the
ownership first — see "A CONTROL CHANGE, OWNERSHIP FIRST".

### A DRILL THAT BUILDS AN UNREACHABLE STATE CAN DECIDE A RULE (v4.67)

v4.23 fixed the order of Hyper Driver's clock and Crankshaft's put as
tick-first, and the reasoning held for exactly one state: a Driver ON THE
BOARD WITH NO COUNTERS. Its drill built that state, and no game can reach it
(every steam remover in the pool removes from its own permanent). At ONE
counter, which a game reaches every third boost, tick-first destroyed the
Driver. **When an order, a default or a tie-break is justified by a fixture,
ask whether a game can reach that fixture** — and pin the premise that says
it can't, so the day it can, the choice is re-measured.

### A PLAY WAITS FOR THE OTHER SEAT (v4.66)

**THE TABLE HOLDS A PLAY AT ACTION SPEED ON THE STACK** until both seats pass
(CR 7.1.2, CR 4.2.2). The old ledger record called the distinction one "no
card in this pool asks about". Measured, 12 of 319 same-action damage events
in 210 games hit a seat holding an instant prevention with no window to
play it.

- **`execute` is deferred whole, never split.** `judge.holdPlay` lifts the
  card onto the stack, parks the settled declarations (`HELD_DECL`) and
  locks the seat's floating resources on the layer; `resolveHeld` puts them
  back and calls `commitPlay` again. When you add a declaration that rides
  on the state into `execute`, **add it to `HELD_DECL`** or a held play
  drops it.
- **An unusable window resolves at once**, and `someoneCanRespond` asks
  `legal` as each seat. Not an approximation: a seat that cannot act can
  only pass.
- **Action speed needs an empty stack** (`priority.speedAllowed`) and
  `endTurn` refuses over a waiting card.
- **The census counts the stack**, lifted cards only. An activation's piece
  never leaves its zone.
- **Drills that read the board after a play call `H.drain`** — real precons
  carry instant gear, so most plays at the table now wait. Asserting on the
  board without draining reads a card that has not resolved yet.
- **A probe for a window needs a seat that can use it.** The old probe drove
  an opening hand with no answer in it, and stayed green through the build.

**STILL COLLAPSED, AND RECORDED:** instants and reactions resolve on play;
when-this-attacks triggers have no window of their own; leftover floating
resources wait with the held card. `instant-speed-plays-resolve-on-play`.

### A REPLACEMENT OVER A ZONE MOVE IS ONE READER EVERY WRITER ASKS (v4.65)

> *"Until end of turn, if one or more cards would be put on top of a deck,
> instead they're put on the bottom."* — TOPSY TURVY, Arakni's Head

**"A DECK" NAMES NO SEAT, SO IT IS GAME STATE** — `game.deckFlip`, `costTax`'s
shape (v4.06), and `parser.deckTopTo(game)` is the ONE reader. Every writer
that puts a card on top of a deck asks it: `moveCards`, `moveFoe`,
`foeHandToDeck`, and the opt/reorder application. **Opt is a writer because
the printing says so** — SAZ005 reads *"PUT THEM ON THE TOP"*.
`test/topsy.test.js` censuses front-inserts across the engine and the trainer,
so a new writer that forgets the question fails a drill (v4.21: fix the
family). Every writer is driven with the flip set AND unset, because a writer
that ignores the flag passes one half and a writer that always sends cards
down passes the other.

**A VALUE RESOLVED MID-CHAIN RESTARTS THE CHAIN.** The first draft put
`const _to = …` between two `else if` branches of `moveCards`; the statement
ended the chain, and every arsenal and board move fell through to the final
list write as well — thirteen drills red. **Resolve a value ABOVE the chain
that branches on it.**

**A NEW TOP-LEVEL GAME KEY IS A `WIRE_V` BUMP** (13 → 14). The zone digest
cannot see a key inside the game object, which is the prompt-field blind spot
one layer out; `costTax` went unbumped at v4.06 and the rule is written in
`wire.js`'s header now. **And `report.js` names it** under `turnMods`, because
a card that went to the bottom reads as a bug when nobody says why.

**THE FEED NAMES WHERE THE CARDS WENT, NOT WHERE THE SPEC AIMED THEM** — the
one drill in the file that reads prose, because the state is identical either
way (v3.60). The ladder is byte-identical because `defaultPicks` wears Prey
Spotters (1 defence) over Topsy Turvy (0), which is pinned as a premise.

### A CHARGE IS WHAT IT CREDITS, NOT WHERE THE CARD WENT (v4.64)

> *"If there are no cards in your soul, return this to its owner's hand,
> then **charge** your soul. (Put a card from your hand under your hero.)"*
> — ROARING BEAM, SBL032

**CHARGE AS AN EFFECT IS MANDATORY AND COMES AFTER**; charge as a cost is
refusable and comes before (v4.33). The printing settled it. It is a pick,
hand → soul, queued behind the return — so the card just returned may be the
one charged, which is what the printed *"then"* says.

**`creditCharge` IS THE ONE BODY** for what makes a card in the soul a
CHARGE — `hist.charged`, the feed line, the charged card's own *"when this is
charged"* trigger. The cost route and the effect route each move the card
their own way and both call it. **A card that reached the soul without being
credited is a charge nothing can see.** (Halo of Illumination prints *"put a
card from your hand into your soul"* without the word, and is deliberately
NOT credited: whether that counts as charging is not sourced here.)

**"UNDO THE PUSH MADE ABOVE" WAS BELOW.** Transcend's filter ran before the
graveyard push it undid, so a transcended card sat in the hand as Inner Chi
AND in the graveyard — two zones, two uids, invisible to the census. Both
"instead of the graveyard" cases are a SKIP at the push now. **When a comment
says a step happens above, check the line numbers.**

### A PARAPHRASE THAT DROPPED THE GATE, AND THE BOARD THAT NEVER ASKED (v4.63)

> *"Action - {r}{r}: If this has no steam counters, put a steam counter on
> it. Go again"* — PLASMA BARREL SHOT, Dash's

**FOURTEEN VERSIONS OF A POWCARD WRITTEN BY HAND.** `equipPiece` built this
ability as `"Put a steam counter on this. Go again."` because nothing read
the printed line — and the paraphrase DROPPED the printed gate, which
`effects.js` and `judge.abCostWhy` then each re-imposed off a `_buildSteam`
stamp. Two records of one printed condition (v3.61), both hand-written. The
line reads now and the stamp is gone; audit **398 → 399** `full`.

**A PRONOUN WHOSE ANTECEDENT IS THE GATE IS READ WHOLE.** The if/when
handler splits on the first comma and hands *"put a steam counter on IT"*
over alone, and the pool prints that pronoun meaning three OTHER objects. So
the reader sits ABOVE the handler and reads both halves at once — `ctrSrc`
behind `noCtr:<K>` — and the pronoun alone still refuses. v2.33's trap,
answered by reading rather than guessing.

**`ctrSrc` IS NOT `ctrSelf`, AND `abSourceUid` IS THE ONE ANSWER TO "WHICH
PERMANENT IS THIS".** One stamps a card ENTERING the arena; the other puts a
counter on the piece a resolving ability BELONGS to, found back off its
`gp`/`bp` uid — the match `execute` had written inline three times. It
answers the piece's real uid, never a sliced prefix (v4.49). `runOps` takes
the resolving card as an OPT-IN fourth argument that only `execute` passes,
so a rider or a leave payout refuses rather than guessing.

**AND RETIRING THE STAMP FOUND A ONE-BOARD RULE (v3.01).** v4.49 put the
paid-no-op refusal in `judge.abCostWhy` and wrote that both boards call it —
the trainer's `tryPlay` never did, and still charged {r}{r} for a log line.
`parser.abCtrGateFails` is the one reader now, asked by both, off the same
`fx.conds` the condition loop resolves. **When you retire a stamp, grep for
every reader of it AND for every board that should have been one.**

**THREE DEAD HALVES IN A NAMED SHAPE.** `parseHeroPower`'s fourth shape first
asked for a `noCtr:` gate, a present gate and no on-hit flag beside *"every
op is `ctrSrc`"* — and `ctrSrc` has one emitter, which always carries that
gate, while an ungated run is accepted by the ordinary guard anyway. All
three came back SILENT and are deleted (v4.11); the premise is a drill.

### TURN IT OVER, THEN TAKE IT IF IT IS WHAT YOU FEARED (v4.62)

> *"When this hits a hero, **YOU MAY** turn a card in their arsenal face-up,
> **THEN** destroy a defense reaction in their arsenal."*
> — WRECK HAVOC ×3, Dorinthea's

**THE POOL'S LAST `part` DECK CARD**, and with it every deck card in the pool
reads in full (audit **397 → 398** unique `full`, **8 → 7** `part`).

**THE DIAGNOSTIC IS THIS PROJECT'S CHEAPEST, RUN FROM THE HEAD END** (v3.79,
v4.43): handed `when this hits a hero, destroy a card in their arsenal`,
`classifyClause` answers in full — `onHit`, `heroOnly`, the lot — and handed
the real clause it answers **null**. So the trigger, the hero gate and the
printed *"you may"* were never the blocker and **both halves of the payload
were.** Ninth outing of v3.47's shape.

**NEITHER HALF NEEDED NEW MACHINERY** (v3.58, v3.73): `faceUpArsenal` has
turned an arsenal card and fired its triggers since v3.71 (and v3.72 taught it
that **TURNING IS NOT PUTTING** — only Spire Sniping's *"put OR turned"* can
fire on a turn), and `foeArsDestroy` has emptied the other seat's arsenal
since v3.96.

**THE SEAT IS BORROWED, NOT THREADED.** `faceUpArsenal` reads `act(n).arsenal`,
writes through `actMut`, **and runs each `arsenalUp` op through `runOps` at the
AMBIENT actor** — and every one of those belongs to the card's CONTROLLER. A
seat argument fixes the first two and leaves the third firing the opponent's
trigger for the attacker, which is v3.46's `allyDeath` inversion; so it is
borrowed for the call and **handed straight back**. Measurable rather than
theoretical: Spire Sniping's payload is a reorder of its controller's own top
two (v4.59), so at the ambient actor the attacker would look at their own deck.

**THE PRINTED TYPE IS ENFORCED AT RESOLUTION AND THE VOCABULARY IS CLOSED.**
The parser cannot see which card the arsenal holds when the trigger fires, so
the filter rides on the op. `isDR` is the printed type off the **structured
array** — *"Reaction"* contains *"action"* (v2.44). **An unknown key REFUSES
rather than falling through**: `reduce` is fed by JSON off a wire (v2.04) and
falling through destroys ANY card, which is the unrestricted `foeArsDestroy`
two rules away wearing a restriction it does not enforce (v2.30's arrow buff on
a sword, one zone over). Measured: one printed subject in 797 records, and the
bare form keeps its three claimants unmoved.

### A COSTLESS "YOU MAY" IS A ONE-MODE OPTIONAL MODAL (v4.62)

**EVERY OTHER OPTIONAL SHAPE HERE CARRIES A PRICE** — `optCost` a card out of
a zone, `payCost` resources, `millCost` a modal between two of them,
`chargeCost` a card to the soul — and the machinery is built around the cost
being the thing offered. This has none: both halves land on the opponent, so
what is offered is the **payload**.

`buildPrompt`'s floor of two modes is right for a MANDATORY modal (a forced
choice among one is a tap that teaches nothing, v3.55) and exactly wrong for an
OPTIONAL one, where the alternative is not a second mode but declining — the
distinction an optional `pick` already makes with `min: 0` over a single
candidate. The floor is `spec.optional ? 1 : 2`, **measured before it was
widened** (v3.33): `millCostSpec` is the only other setter of `optional` and it
always supplies two modes, so nothing written before this version reaches the
new branch, and a mandatory single-mode modal is still refused — the half that
keeps the floor meaning something.

**IT IS ONLY ANSWERABLE BECAUSE OF v4.61**, which found that sheet had no
Decline control on either board. Without it this opens with one button and no
way out — the printed *"you may"* made mandatory again.

**THE TWO ALTERNATIVES WERE BOTH WORSE.** A `pay` sheet with `cost: 0` needs a
fifth `payVerb` and otherwise says *"paid 0"*; a `pick` over the opponent's
arsenal **RENDERS the card being decided about**, which is the entire cost of
the clause — the sheet would hand the controller the information for free and
the decision would stop being one. **No new spec field, so no `WIRE_V` bump.**

**THE POLICY TAKES IT, AND THAT FALLS OUT** — `judge.autoAnswer` answers a
modal with `choice: 0`. v4.24's rule is to decline a price this policy cannot
weigh, and a play with no price is not that case, so unlike v4.52's Stilettos
and v4.55's Robe this route is genuinely driven: **`arsflip` reads 15 in 210
games**, and on the ladder's own seeds those 15 break down as **1 destroy, 13
turned up and survived, 1 empty arsenal, 1 already face up** — all four
branches reached, with one destroyed card in 210 games changing no outcome
(the ladder's summary block is byte-identical on both sides).

**WHY ENTANGLING SHOT IS NOT OFFERED, MEASURED.** The pool prints exactly TWO
costless *"you may"* payloads. Tapping an opponent's hero can never help them
(v3.48's ruling is that narrow), so declining Entangling Shot is strictly
DOMINATED and it is taken without asking (v4.23's reprieve); turning their
arsenal card over fires their own trigger, and the controller cannot see which
card it is. Pinned as a SET, so a third arriving is a decision rather than a
default.

**AND THE FIRST DRAFT OF THE READER MATCHED NOTHING** — the card prints
`face-up` and `SYNONYMS` levels it to `face up` before `classifyClause` sees a
word, which is v3.71's trap and this file's own standing advice: **that table
is the first place to look when a rule you verified in isolation does
nothing.** Three more fixtures were wrong before the engine was: a subject
census that matched the bare *"card"* and so named Loot the Arsenal and Wee
Wrecking Ball (v4.07); `judge.autoAnswer` takes the **GAME** and answers `null`
for a prompt, which reads exactly like a policy that declines (v4.09); and a
scan for the new op that read `fx.ops` when the payload rides in
`fx.onHitHero` (v3.45), reporting an empty set (v3.81).

**21 SABOTAGES WRITTEN, 20 APPLIED, 20 BITE.** Three of the first pass came
back silent and all three were my drills: the TURN-as-PUT sabotage needed a
PUT-ONLY trigger to bite (**Swift Shot**, whose go again the wrong reading
hands to the OPPONENT), `mayOffer`'s empty-payload guard is a wire guard no
pool record can reach and is drilled synthetically rather than deleted, and the
route counter had no pin against the engine's phrase — v3.81's rule, and a
fifth sabotage rewords the LABEL to confirm the pair. One more could not be
APPLIED, because its inverse anchor appeared twice (`arsTurn` and `foeArsUp`
call `faceUpArsenal` identically), and the harness said so rather than
reporting SILENT (v4.37).

### AN ANSWER THE MODULE ACCEPTS WITH NO CONTROL THAT SENDS IT (v4.61)

> *"When this attacks, **YOU MAY** discard a card **OR** destroy the top card
> of your deck. If that card has watery grave, this gets **go again**."*
> — JITTERY BONES ×3 · WASHED UP WAVE ×1, Gravy Bones'

**v3.90 BUILT `optional` ON A MODAL AND WROTE DOWN WHY** — *"a modal with no
way out would make a 'you may' MANDATORY — stronger than printed, and the
free-ability rule v2.04 fixed read from the other end."* **Every layer
honoured it but the one the player touches.** `buildPrompt` carries the
field, `promptDecline` gates on it, `promptChoose` records the answer,
`promptReady` lets a declined sheet confirm, `applyPrompt` runs nothing,
`judge.PROMPT_ACTIONS` accepts the action, both boards wire `onDecline`, and
`test/mill.test.js` has DRIVEN the decline through `judge.reduce` since
v3.90. **The SHEET rendered the modes and nothing else** — so Confirm stayed
dark until a mode was chosen and the only answer either board could send was
to pay.

**FOUR RECORDS, TWO CARDS, ONE DECK, EVERY ONE `tier: full`**, so a printed
choice was spent every time it was offered: a card discarded or a deck milled
on the player's behalf, which is the losing trade this project refuses to
make quietly (v3.09, v4.33).

**v3.50's SENTENCE FOR THE SEVENTH TIME, WITH A BUTTON AS THE MISSING
CALLER** — and v4.44's shape one control over. That version found the table
had no prompt sheet at all and made `PromptSheet` the one body both boards
render, which is exactly why this is a **ZERO**-board defect rather than a
one-board one, and why the fix is four lines in one place.

**NO INSTRUMENT HERE COULD SEE IT.** Coverage counts the clause CONSUMED; a
player who cannot decline is **WEAKER** than printed, the direction the
one-sided sweep is built not to look in; and **`judge.autoAnswer` answers a
modal with `choice: 0`**, so the ladder never declines one — byte-identical
at 210 games on both sides, which is the honest read rather than a clean
bill.

**IT IS A `popt` BESIDE THE MODES**, because for a modal declining IS a
choice (`promptDecline` is literally `promptChoose(p, "decline")`), so it
highlights and confirms exactly as a mode does — the treatment the `pay`
sheet has always given its own Decline. **And it goes through `onDecline`,
never `onPick("decline")`**: that is the only route carrying the `optional`
gate, so a mandatory modal stays mandatory even if this guard is widened.

### AN ANSWER THIS FUNCTION ACCEPTS IS AN ANSWER A WIRE CAN SEND (v4.61)

`promptChoose` passed `choice` through for all three variants unread, and
`judge.reduce`'s own case forwards `a.choice` with no validation either — so
`reduce` is fed by JSON off a wire (v2.04) and **three answers nothing
printed were accepted**: a **MANDATORY** modal declined (the printed cost
skipped and the rider not resolved); a mode index past the end, which left
`options[99]` undefined so the sheet resolved saying *"Mode chosen:
undefined"* and ran **NO ops** — a play paid for that does nothing, v4.49's
rule inverted; and a target index past the candidates, where **CR 1.4.5**
makes the declaration MANDATORY.

**THE VOCABULARY IS CHECKED, NEVER THE VALUE'S WORTH.** A `pay` decline is
always legal (the printed *"unless they pay"* branch) and whether the seat
can afford *"pay"* is `applyAnswer`'s, which pitches on demand (RULING
2026-08-01) — refusing it here would deny a payment the rules allow. What is
refused is a word or an index the sheet could never have produced.
**`promptIndexOK` is ONE body for both indexed answers**, because a mode and
an attack-target are the same question about one shape — a position in a list
the sheet rendered — and two copies is where one stops checking the upper
bound. It takes a numeric STRING (JSON carries both) and refuses `true`,
`null`, `""` and `1.5`. **It refuses by returning the prompt UNCHANGED**,
never by throwing: `legal` never throws and `reduce` never mutates on refusal
(`fuzz.test.js`), and an unanswered sheet leaves Confirm dark, which is the
state the player is already in. The mandatory half is **LATENT and
MEASURED** — `millCostSpec` is the engine's only builder that sets
`optional` — so it is synthetic with the optional one as its positive
control (v3.73, v3.98).

### `test/promptctl.test.js` — EVERY ANSWER HAS A CONTROL (v4.61)

v4.21's rule, and **no existing census asked this question.**
`test/speccensus.test.js` asks whether `buildPrompt` NAMES every field a spec
carries (`optional` is in that set and always was);
`test/judge.test.js` asks whether the table can SEND every action
`PROMPT_ACTIONS` accepts. Neither asks whether the **SHEET** has a control
for every answer the **MODULE** accepts, which is where this lived.

**THE ACCEPTANCE IS DRIVEN AND ONLY THE PRESENCE IS SCANNED**, because a
React component inside a `text/babel` block cannot be loaded in Node. It
drives `promptDecline` over a real `buildPrompt` prompt of all **EIGHT**
variants and pins which accept one **BOTH DIRECTIONS** (v4.12, v4.17) — a
shape that quietly stops accepting a decline is a printed *"you may"* made
mandatory again — then asserts a control exists for exactly those four and
for **none** of the other four, because a dead control reads as a broken
screen rather than as a rule (v2.83).

**IT KNOWS BOTH ROUTES TO A DECLINE**: `pick`, `alloc` and now `modal` go
through `promptDecline`, and the `pay` sheet reaches
`promptChoose(p, "decline")` directly. A census that knew one would report
the `pay` sheet as having no way out — v4.00's false POSITIVE, in the
instrument for it.

**THE BOUNDS ARE STRUCTURAL, AND THAT IS THE SECOND THING THIS FILE
LEARNED.** A quote-aware brace walk ended early **twice** — on an apostrophe
in a COMMENT (*"Gravy Bones' list"*) and, once comments were stripped, on one
in JSX **TEXT** (*"opponent's call"*), because to a counter tracking quotes
both open a string that swallows every brace until the next apostrophe.
`html-balance.test.js`'s pre-neutralize list one drill over, and **a bound
that ends early reads exactly like a clean scan** (v3.81, v4.07) — it only
failed loudly because the assertions ask for something PRESENT. The component
is bounded at the first column-0 closing brace and each tag's region at its
next sibling guard (v4.57's safer form), the widths are pinned as data, and
the stripper's control is routed THROUGH the scan (v4.32), built by
concatenation because written as a literal it would be a comment in the file
doing the reading.

**22 SABOTAGES, 20 BITE — AND BOTH SILENCES ARE CORRECT AND RECORDED.**
Neutering `promptDecline`'s own `optional` gate is silent because
`promptChoose` now refuses the word one layer down, which is where the
sabotage that DOES bite proves the rule lives: v4.52's lesson with the
layers swapped, and v4.44's `optional` from the other side — a redundancy
that cannot be observed is RECORDED rather than deleted, because
`promptDecline`'s contract is its own and making it depend on `promptChoose`
for correctness is a coupling. And planting a CR rule number in this
version's `APP_VER` comment — v4.57's own defect, reproduced on purpose — is
silent because that version re-anchored `test/priority.test.js` on the step
markers' em dash. **A sabotage aimed at a fixed bug coming back silent is the
fix holding**, and it is worth running because nothing else re-checks it.

**AND THREE FIXTURES WERE WRONG BEFORE THE ENGINE WAS**, each a named shape:
the first slice walked from the first `{` after the component's NAME, which is
its **props destructuring**, so it read the signature and stopped; `opt` reads
the deck off the **GAME** rather than the spec, so an empty deck made
`buildPrompt` answer null and the variant **fell out of the census** (v4.58's
lost row, caught only because the drill asks for every variant to be PRESENT);
and `promptDecline` for a `pick`/`alloc` CLEARS the selection, so on a sheet
with nothing selected it is textually a no-op and the first draft reported
both as refusing a decline — **a fixture that cannot tell acceptance from
refusal** (v3.62).

### A RESTRICTION WITH NO READER ON EITHER BOARD (v4.60)

> *"**Defense reactions can't be played to this chain link.**"* — WIDOWMAKER ×3,
> Azalea's · *"**Defense reaction cards can't be played this chain link.**"* —
> WRECK HAVOC ×3, Dorinthea's

Six records, two precon lists, and the clause was filed
`NOOP("the dummy plays no defence reactions — nothing to deny yet")`.

**A REASON THAT STOPPED BEING TRUE** (v3.69, v4.33, v4.43). **v4.03 built the
reaction step and gave `sparring.act` a caller for it** — the ladder plays 824
defence reactions per 630 games — so the sentence was false at the TABLE from
that version on while staying true of the trainer, whose opponent fabricates its
swing. v3.16's shape: **a noop describing a SIBLING board.**

**THREE BLINDNESSES, NOT TWO.** Coverage counts a `noop` as ACCOUNTED FOR (this
file's own *"first place to look"*); the one-sided sweep looks for a card
STRONGER than printed and a dropped restriction on the OPPONENT is the other
direction; and **`test/noopvoice.test.js` grades a reason's VOICE — version
numbers, filenames, identifiers — and cannot see one that is factually STALE.**
That census is what a reader would expect to catch this, and it is looking at a
different property.

**IT IS A CARD FACT, AND AN OP WOULD HAVE BEEN WRONG RATHER THAN MERELY
DIFFERENT.** An attack's `fx.ops` ride to RESOLUTION (v4.08), hundreds of lines
after the defend and reaction steps this governs — so a restriction pushed as an
op arrives once the window it closes has already shut. `fx.noDrx` is the shape
`fx.gyFirstGa` already uses, and v4.01's rule comes with it: **a clause-level
field only exists if the clause loop FORWARDS it.**

**"THIS CHAIN LINK" IS `pend`'s OWN LIFETIME**, so nothing is banked and nothing
expires — judge replaces `pend` at every declaration and clears it at the close
(`wardValue`'s rule, v4.34; `runeCount`'s, v2.23). A side field would have needed
the per-link sweep `blockH`/`blockG` get in `strike` (v2.46) **and** a `WIRE_V`
bump, for a fact the link already carries.

**`drxBarWhy` IS ONE BODY AND THREE DOORS ASK IT** — `judge.legal`, and the
trainer's `playRx` (hand) and `playRxA` (arsenal). It returns the **SENTENCE**
rather than a boolean, for v4.59's `promptZoneWord` reason: two spellings of one
refusal across two boards is the mirror the no-mirror rule is for, and the line
**names the card that closed the window** because in a training sim the feed is
the lesson (v3.60, v4.24). Refused **before the card leaves the hand**, beside
`nextTurnBars` and v3.11's target restriction.

**THE POLICY NEEDED NO CHANGE** — `sparring.act` filters every proposal through
`judge.legal`, so it inherits the rule and passes instead. That is its own
contract (a refusal is always a bug in the policy) paying for itself.

**THE TRAINER'S HALF IS LATENT, MEASURED RATHER THAN ASSUMED.** Both doors are
only reachable in `mode:"block"`, which `foeVanilla` enters with the swing
fabricated as `[3,4,5]` — no card, so nothing can print the restriction, and the
same measurement from the other end is that both doors already hand
`defendValue` a null attacking card. The site exists anyway (v3.01), drilled with
a synthetic `pend` (v3.73).

**THE THIRD WORDING IS NARROWER AND IS DELIBERATELY REFUSED.** The note this
version was planned from said TWO cards; measured it is **three cards, nine
records** (v4.09, and the note was mine, two days old). Release the Tension ×3
grants *"…can't be played **FROM ARSENAL** this chain link"* as a quoted ability,
which restricts one ZONE — read by the unconditional anchor it would bar a
defence reaction from the **HAND** too, which is stronger than printed and is
v2.30's arrow buff on a sword one restriction over. So the anchor stops short, the
card keeps `fx.quotedUnread` (v3.41), and **the zone is not a parameter**: with
only the two unconditional records reading it would have no claimant, which is
dead rules code that reads like a rule (v4.11, v4.52). What it waits on is
`quotedRider`, which requires `sub.onHit` by construction, so carrying a static
restriction there means widening the rider shape for all FOUR grant families that
share it. `drx-bar-from-arsenal-unread`, `stated`, with a driven probe — and the
near-miss is a **REAL pool card**, in the hero who decks both halves (v4.18).

**"CARDS" AND "REACTIONS" MEAN THE SAME THING HERE, MEASURED.** In the CR the
bare plural also covers a defence-reaction ABILITY; over 797 records the pool
prints **ZERO** (`classifyClause` guards `Action -`, `Instant -` and
`Attack Reaction -`, with no fourth prefix) and `abWindow` has no such window to
answer. `isDR` — the printed TYPE — is the whole of what either wording can reach,
and an INSTANT played in the defence window is not a defence reaction.

Measured: **exactly 6 records' parse moves, 0 tiers** (751 / 35 / 11 unchanged, so
no floor repin and the audit diff is one timestamp line plus one clause marker);
the ladder moves **one game in 630** (arakni 79 → 78, dorinthea 75 → 76) against a
band of median 3, everything else identical, stalls unchanged. **The route's
evidence is the counter it REMOVES** — `reaction` 824 → 816, eight defence
reactions denied, with `layer` and `crush` following — and **no route counter is
added**, because the event is a REFUSAL that logs nothing, so a counter could only
read 0 (v4.46, v4.24, v4.57).

### A RETIRED FUNCTION NAMED AS A LIVE ONE, ELEVEN TIMES (v4.60)

**FOUND BY WRITING ONE.** v4.60 needed to say which trainer function enters
`mode:"block"`, copied `foeSwing` out of the surrounding prose, and its own drill
then failed to find it in the file. `foeSwing` was decomposed at **v2.71** into
`foeStep` / `foeVanilla` / `foeWindowOrEnd` / `endPhaseCF`; `foePlay` went with the
solo mirror at v2.81 and its closures were burned at v2.83.

**AND `test/actor.test.js` HAS RECORDED BOTH SINCE, naming `foeVanilla` as the
escalation's home in as many words.** So the ledger knew, and **eleven shipped
comments across five files went on naming the dead ones in the PRESENT TENSE for
eighty-nine versions** — `judge.js`'s two-combat-paths diagram, `sparring.js`'s
opening paragraph, two sites in `effects.js`, one in `tools/approx.js` and five in
`index.html`. v2.53's rule one step out: **an ANCHOR naming a deleted function
keeps reporting green, and PROSE naming one sends the next reader hunting a
function that is not there** (v4.09 — this project's own comments are the most
convincing source of a name that does not exist).

**A PIN, NOT A TENSE CHECK.** Whether a sentence describes today or recounts
history is not mechanically decidable, and a scan flagging every mention would sit
red on every ship — which is how `UNFAIR` came to read 1 for nineteen versions. So
`RETIRED_NAMES` is a pinned SET and membership is the judgement: **a name goes in
it when it has a live SUCCESSOR to redirect to**, so there is no reason to write
the dead one again and the history lives in `CHANGELOG.md` and in that ledger.

**`allySwing` IS DELIBERATELY NOT IN IT, AND IS THE WORKED EXAMPLE.** Retired at
v3.44, every remaining site past tense by construction, and the ally route has no
single successor function to name instead — deleting the word would make the
history vaguer for no gain. Its sites are pinned by COUNT with a **per-site** tense
cue, because a file-wide check passes on the first past-tense sentence whatever the
others say (v3.26) — **and the count was THREE where I had written two from
memory**, which is v4.09 for the third time in one version.

### TWO TARGETS IN ONE SENTENCE (v4.59)

> *"Action - {r}, destroy this: Put target Runeblade attack action card **and**
> target Runeblade non-attack action card from your graveyard on top of your
> deck **in any order**."* — CROWN OF DICHOTOMY, Viserai's Head piece and Briar's

**MEASURED OVER 797 RECORDS IT IS THE POOL'S ONLY CARD NAMING TWO TARGETS IN
ONE SENTENCE**, and `RX_GY_DECK`'s single-target reader could not have it: the
greedy `(.+)` swallowed *"and target …"* and `pickSubject` rightly refused the
phrase. `tier: part` since the card was dealt.

**READING THE PAYLOAD CREATED THE ROUTE — v3.47's shape, EIGHTH outing.**
`parseHeroPower` refuses a line whose payload has no reader, so
`build.equipPiece` built the piece **no powCard at all** and neither board
could offer it. Nothing was wired; one sentence was read.

**ONE FILTER CANNOT SAY "ONE OF EACH".** Folded into the union with a bound of
two, the sheet accepts two Runeblade **ATTACKS** — the printed second target
silently deleted, which is v2.30's arrow buff on a sword and v3.31's swallowed
tail in the direction that steals games. So `filters` is a **LIST** and
`promptReady` asks for a **PERFECT MATCHING**. ***"Every card matches
something" is the wrong test and PASSES THE BUG*** — two attacks each match the
attack filter while the non-attack target goes uncovered — so it is Kuhn's
augmenting path rather than a pair of loops, and a third target needs no second
body.

**IT NEEDED NOTHING ELSE** (v3.58, v3.73). `promptToggleSel` has pushed onto
`sel` in **TAP ORDER** since `prompts.js` was written and `moveCards`' deckTop
branch front-inserts the list — so the printed *"in any order"* **IS** the
selection order: the first card tapped is the first card drawn. Driven **both
ways**, because a reader that always put the attack on top passes one of the
two rows perfectly (v3.26). The phrase is in the ANCHOR and is not decoration:
without it the line says nothing about which card is drawn first, so a sheet
that asked would be inventing a decision (v2.29).

**THE BOUNDS COME OFF THE LIST'S LENGTH AND NOTHING ELSE.** A spec's own
`min`/`max` are ignored where `filters` decides, because two records of one
fact is how the count comes to disagree with the matching that gates Confirm
(v3.61). And the Confirm is **disabled** until the matching is met, so the
HINT is load-bearing — a dead control reads as a broken screen rather than as
a rule (v2.83) — which is also why the two subjects keep their printed
capitalisation there (v3.53: `cased` exists for `pickSubject`, and *"runeblade"*
reads as a typo).

### A PICK ON AN ACTIVATION LINE WAS PAID FOR A LOG LINE (v4.59)

`buildPrompt` answers null on an empty candidate pool — a prompt politely
declining to show nothing, which is right THERE and **wrong at the
ACTIVATION**, because by then the cost is paid. Measured, **five pool
activation lines open a pick and THREE were spending for nothing**:

| card | cost | was |
|---|---|---|
| **Fai** | {r}{r}{r} + his once-per-turn | spent on an empty graveyard |
| **Halo of Illumination** | {r}, **destroy this** | shattered on an empty hand |
| **Hope Merchant's Hood** | **destroy this** | shattered on an empty hand |
| **Crown of Dichotomy** | {r}, **destroy this** | v4.59's own |

v2.04 made an unpayable cost **INERT** on purpose; v4.49 states the mirror,
that a **PAID** cost which does nothing is the player losing value for a play
the rules should have refused first (v3.11). `parser.abPickSpec` is the one
reader — **READ, not stamped**, because the fact lives in the PAYLOAD and
`execute` derives it from the same `fxParse` call, so a stamp would be a second
record (v3.61); `gyFirstGaKw` beside it reads its own answer the same way.
`abCostWhy` is the one body both boards call (v3.99), and the predicate is the
one `buildPrompt` itself refuses on, so the sheet and the legality cannot
disagree about whether there is anything to choose.

**BLAZE'S BY-NAME REFUSAL STAYS, AND IT IS THE SHARPER QUESTION** (v3.39): it
asks what the energy pool can **afford** (`arcLe: held`), a dynamic bound no
candidate scan knows. Two different questions rather than two records of one
fact, like `effCost`'s three readers.

**MY FIRST CENSUS SAID THE FAMILY HAD ONE MEMBER, AND IT ASKED THE WRONG
THING.** It parsed the whole printed **LINE**, which `classifyClause` files
`noop` as an activation — so every record came back with no pick and the scan
reported **ZERO**, indistinguishable from a pool with nothing in it (v3.81,
v4.07). `equipPiece` builds the powCard out of the **PAYLOAD** with the cost
prefix stripped. v4.09, again: check your own fixture by asking the file, not
by remembering what it does. **And the honest census is the drill**: a
single-target pick arriving on an activation line, or one printed on a card in
HAND (where the source would be in its own candidate pool), fails a test rather
than being silently counted.

**AN UNSATISFIABLE SHEET IS REFUSED AT `buildPrompt` TOO, AND THAT IS A
LIVELOCK GUARD.** `judge.legal` freezes the game for BOTH seats while a prompt
is live (v4.44), so a Confirm that can never light is a hard stop for both
players — and `reduce` is fed by JSON off a wire (v2.04).

**AND `abPickSpec` IS THE ONE `ab*` READER THAT CAN THROW**, because `fxParse`
memoizes on `name|pitch` and needs a name. It is reached from `judge.legal`,
whose contract is that it never throws (`fuzz.test.js`), so the guard is a
drill rather than a comment.

### THREE SMALL READERS, EACH ONE BODY (v4.59)

`promptSideZone` is `promptZone`'s **body**, split out so a caller holding only
a SIDE can ask the same question — `abCostWhy` takes `(sd, ab)` and has no game
to index, and the alternative was a synthetic `{sides:[sd]}` at the call site
or three zone shapes written twice (v4.05: expose the reader rather than
duplicating it). `promptPickPool` and `promptPickAskable` are what `buildPrompt`
and both boards share.

**AND `promptZoneWord` HAD A SECOND CALLER THE MOMENT IT EXISTED.** The state
keys are field names and one of them is not a word anybody says: this module's
own default hint read *"From your grave."* on every pick that supplies none,
and the new refusal needed the same noun on both boards. In a training sim the
feed is the lesson (v3.60, v4.24), and two spellings of one noun across two
boards is the mirror the no-mirror rule exists to stop. **It is total over
`PROMPT_ZONES` and the fallback is the key**, so it is not nine rows nobody
reads (v4.11, v4.50).

**AND THE REFUSAL'S POSSESSIVE IS `game.sp`, NOT A HAND-ROLLED `'s`** — seat 0
is literally named *"You"*, so `sd.name + "'s"` reads **"You's graveyard"**
(v4.22, v2.83).

### A PROMPT'S SHAPE IS A WIRE SHAPE, AND THE DIGEST CANNOT SEE IT (v4.59)

`WIRE_V` **11 → 12**: the live `prompt` gains `filters`, and v4.58 added
`shuffleAfter` to a pick **without bumping**. `prompt` is a GAME_KEY that ships
WHOLE, so this is v4.56's case exactly — its own paragraph in `wire.js` says
the digest covers the zone and side-field LISTS and cannot see a shape change
inside a value those lists carry uninterned. `hash` fingerprints the whole
rules state, so the moment such a sheet opens a v11 peer and a v12 peer hash
differently and `diffPaths` names `/prompt/filters`, a field neither of them
can do anything about; the handshake exists to refuse that pair.

**AND THAT BLIND SPOT IS WHY THE EARLIER OMISSION WAS SILENT** — the half of
v4.26's finding still open: *a bump that is forgotten fails no drill.*
Declaring the prompt's field set as a ledger the digest could cover is its own
piece of work. Until then every prompt-shape change is a bump BY HAND, and
`wire.js`'s header is where it is recorded.

### WHAT THE CR SAYS ABOUT A HALF-LEGAL TARGET SET IS NOT SOURCED HERE (v4.59)

With one of Crown of Dichotomy's two printed types in the graveyard and not the
other, the activation is **REFUSED** rather than resolving the half available.
`rules.fabtcg.com` is unreachable from this sandbox and the repo carries no
verbatim quote about a partially-legal target set, so reading it either way
would be restating a rule from memory — which `crindex.js`'s own contract
forbids (its gloss is HARVESTED from quotes already in the source).

**SO THE DIRECTION IS CONSERVATIVE UNDER BOTH READINGS**: refusing denies a
play the controller might be owed (weaker than printed and visible, which is
v2.29's direction for everything it cannot read), and it never DESTROYS the
piece for a partial payout — the v2.04/v4.49 mirror this whole version is
built around, so the play is still there on a later turn. The alternative is a
PROMPT SHAPE rather than a relaxation: `promptReady` would need a matching over
the filters the zone *can* cover, a different readiness rule per board state,
which is the half-built value change v3.23 says is worse than the honest gap.
`multi-target-pick-all-or-nothing`, `stated`, with a driven probe.

### `autoAnswer` AND `promptReady` MUST AGREE (v4.59)

`sparring.act` hands a live sheet to `judge.autoAnswer`, and its `pick` branch
selected cards until `sel.length >= min` — which on a multi-target sheet can be
two Runeblade **ATTACKS**, covering one of two printed targets twice. `legal`
then refuses `promptConfirm`, and **a refusal is always a bug in the policy** by
`sparring.js`'s own contract; proposed again every tick it is v4.54's livelock.
`promptMatchAssign` is the same body `promptReady` gates Confirm on, so the
ANSWER and the TEST cannot disagree — and the order it answers in is the
filters' printed order, deterministic and not a judgement about card text
(v2.46).

**LATENT, WHICH IS WHY IT HAD TO BE READ RATHER THAN COUNTED.** `defaultPicks`
never wears the Crown, so no driven game opens the sheet and the ladder reports
`POLICY REFUSALS 0` either way — v3.50's sentence about a caller, from the other
end: a caller that would propose an illegal action looks exactly like one that
works, until you read it.

**AND THE FAMILY IS SWEPT** (v4.21). `autoAnswer` answers six tags and `pick`
is the only one where the two could disagree: `soak` and `alloc` are ready by
default, and `pay`, `modal` and `target` all need a `choice` the branch sets.
The standing guard on that is the ladder's own zero, over the 34 legs
`test/speccensus.test.js` drives.

### A CENSUS THAT LOSES A ROW, A SECOND TIME (v4.59)

`test/speccensus.test.js` went **33 → 34 legs**. Fai's new refusal changed his
game, so the ring's own Fai legs stopped reaching Flamecall Awakening's deck
search and **`shuffleAfter` LEFT the set** — v4.58's `ctrStamp` one version on,
and the answer is the same: **MORE LEGS, NOT A LOOSER CLAIM** (v4.42). Measured
rather than guessed: nine pairings outside the ring reach it and Iyslander v
Fai is the first, every field it brings is already pinned, so the set stays 38
and only the leg count moves.

**AND A DRILL'S OWN COMMENT FED A SCAN IT WAS PART OF.** `test/hood.test.js`
pinned *"the pool's FIRST multi-card pick — every other `pickPrompt` is max 1"*
by grepping `parser.js` for `max: <digit>`, and v4.59's own comment there had
to spell what the union bound would be — so the raw scan read the PROSE as
code. v4.27's `failstates.js` counting a keyword named in a comment, v4.32 and
v4.44 the same thing inside a drill, **third shape in one version**. The prose
was reworded (this project's standing answer) **and** the scan strips comments
now, with its control routed both ways. The claim itself was stale besides:
there are **two** multi-card families and both are pinned, so a third is a
deliberate edit — `maxAll` means *as many as the pool holds* and `filters`
means *exactly one matching each printed target*.

### "ANOTHER" MUST NOT COUNT THE CARD ASKING (v4.58)

> *"When this attacks, if you've played **another red card** this turn, you may
> search your deck for a Phoenix Flame…"* — FLAMECALL AWAKENING, Fai's
>
> *"If you've played **another blue card** this turn, transcend."*
> — five Mystic instants, Enigma's

**SEVEN POOL RECORDS GATE ON A COLOUR AND EVERY ONE SATISFIED ITS OWN GATE.**
`execute` incremented `hist.red`/`hist.blue` off the card's own pitch **four
hundred lines above the condition loop that reads them**, so `(hist.red||0) > 0`
was true because the asking card had just made it 1. Measured: all seven print
**"ANOTHER"** and every one **is** the colour it asks about — a blue card asking
about RED would never have counted itself, so that half is pinned too, because a
record arriving that asks about the other colour is one this fix does not move.

**BLAZE HEADLONG IS THE SHARPEST — its payload is GO AGAIN**, an action point
(CR 5.3.5), this file's own *"most valuable keyword in the game to get wrong"*,
gained on every play. The five blue ones are TRANSCEND, which flips the card to
Inner Chi and returns it to hand: **an engine-granted card loop that never
stopped**, and it was worth 126 of the ladder's 180 Chi payments.

**NO TOOL HERE COULD SEE IT.** All seven read `tier: full`, because the clause IS
consumed; and `COND-BYPASSED` needs an unconditional TWIN to compare a gate
against, so a gate that is PRESENT and always TRUE leaves the one-sided sweep
nothing to compare — v3.57's lesson and v4.19's, about a gate that is decoration
rather than one that vanished.

**AND THE ENGINE ALREADY KNEW THE RULE AND APPLIED IT TO ONE COUNTER.**
`hist.non` and `hist.playTy` (v3.38) are both recorded AFTER the card resolves
and BOTH carry a comment saying exactly this, and the condition evaluator's own
comment three lines above the colour rows says these *"count a pitch VALUE and
say 'another'"*. **A recorded reason sitting beside the defect it describes**
(v3.69).

**IT SITS AFTER THE LOOP RATHER THAN BESIDE `hist.non`**, because that site is
inside the NON-ATTACK branch and both Fai records are ATTACKS — an attack's
`fx.ops` ride to resolution and never reach it. After the loop is reached by
every play, so **the counter is still incremented for the NEXT card**, the half
that must not regress, asserted both directions. `CONDONHIT_CONDS` names no
colour, so no hit-time evaluator can ask it later in the same resolution (v3.96)
— measured, which is what makes the ordering question only ever about the
declaration loop.

**IT WAS FOUND BY A FIXTURE FOR A DIFFERENT CARD.** The deck-search drill
asserted Flamecall's gate refuses with no red card played, and it did not.
**v3.72's rule: building a SOURCE makes a defect reachable that was wrong the
whole time it could not be reached** — and v4.49's Gun for the sixth time,
making a mechanic legible is what finds what is wrong with it.

**AND THE DRILL'S BLUE HALF NEEDED `H.db()`, WHICH ITS RED HALF DOES NOT.** A
transcend FLIPS the card to Inner Chi and `effects.js` resolves that record
through `getDb()`; without it the flip minted nothing and `hist.trans` read 0 on
BOTH rows — **which reads exactly like the gate refusing correctly.** v3.71's
sentence (a drill that drives a reduced engine reports on the reduced one) and
v4.09's *check your own fixture*.

### A DECK SEARCH IS A PICK OUT OF A HIDDEN, ORDERED ZONE (v4.58)

**IT NEEDED NO MACHINERY** (v3.58, v3.73): `pickPrompt` has read a zone, a
destination and a filter since `prompts.js` was written, and `moveCards` has
routed a pick to and from the deck since v4.43. What was missing is one sentence
in the parser — the Hood's shape exactly, whose recorded blocker named a zone
move the engine already had.

**THE PRINTED SHUFFLE IS WHAT PAYS FOR LOOKING.** `shuffleAfter` is
`shuffleDraw`'s SIBLING rather than a widening of it: **it draws nothing, and it
fires WHETHER OR NOT a card was taken.** Dropped, a *"you may"* search becomes a
free look at an ordered deck and its controller knows their own top for the rest
of the game — stronger than printed in the one way a pick can be. **Eighth field
to prove v2.34's rule**, and its liveness was proved by `test/speccensus.test.js`
rather than by a new drill: the field arrived on the same 32 deterministic legs
with no leg written, so **Fai really does search in a driven game.**

**THE DISPOSITION IS IN THE ANCHOR, READ WHOLE OR REFUSED** (v2.29). *"reveal
it, put it into your hand, then shuffle"* is one phrase, so a search that puts
the card anywhere else, or that does not shuffle, REFUSES rather than reading as
this one; five near-miss dispositions are drilled. **`min` is the printed "you
may"**, so the sheet gets its *Choose none* and a decline still shuffles.

**AND TRAP-DOOR'S BLOCKER IS NAMED RATHER THAN GUESSED.** The pool's other deck
search is Arakni's Agent: *"search your deck for a card, put it into your
arsenal face-down"* — a different destination, a different FACE (v3.69) and a
bare `card` subject `pickSubject` refuses on purpose (v3.53). It stays `skip`,
and the two records are pinned as the whole family.

**THE DELAY IS UNOBSERVABLE, AND THAT IS MEASURED RATHER THAN ASSUMED.** A bare
*"when this attacks"* fires at DECLARATION (CR 7.2, v4.08) and this one does; the
question is whether the searched card can be played before the damage step, and
it cannot — Phoenix Flame is an attack action card, which `rxAllowed` refuses in
both reaction windows. Drilled, so the day something changes that, somebody
decides.

### A SABOTAGE AGAINST A CENSUS WITH NOTHING TO REPORT PROVES NOTHING (v4.58)

Two of this version's sabotages aimed at the new `risen` check in
`test/coverage.test.js` and came back SILENT — **because the floor had just
been repinned, so `risen` is EMPTY and no weakening of an assertion over an
empty set can be observed.** v3.62's rule, and v4.55 records the same shape
one census over (*a census with no faults cannot express a weakened check on
its own*). **The expressible form is to sabotage the DATA**: make the floor
stale by hand and the drill bites, naming the risen half specifically.

**AND SEVEN MORE WERE NOT APPLIED RATHER THAN SILENT**, every one an anchor
written from the shape I remembered instead of the one in the file — four-space
indentation where the file has two, a two-line anchor eleven branches share,
an inverse anchor another branch already prints verbatim. **The harness said
so** instead of reporting SILENT, which is v4.37's rule doing exactly its job:
a sabotage that cannot be applied is not evidence that a drill is weak.

### THE FLOOR MUST NOT BE STALE, AND ONE OF THEM WAS (v4.58)

`test/coverage.test.js` was one-directional by design: it fails when a card
drops BELOW its pinned floor and **passes silently when a card sits above it** —
so a floor nobody repinned is a guard switched off for exactly that card, with
nothing saying so. Measured: **v4.56 built V of the Vanguard to `full` and did
not run `--write-baseline`**, so `v of the vanguard|2` sat pinned at `part` for
two versions, and a regression on that one card would have passed the file
perfectly.

It asks both directions now — **v4.12's *a census that only ever goes up is half
a census*, read from the other side** — and it is the rule this file already
states about `--write-baseline` (*"only once you've reviewed the diff"*) with
something finally enforcing the second half. It goes RED at the moment a tier
RISES, which is exactly when the author should read the audit diff and repin.

### A CENSUS THAT LOSES A ROW READS LIKE ONE WITH NOTHING TO REPORT (v4.58)

The colour fix changed what `sparring.act` plays, so `test/speccensus.test.js`'s
32 deterministic legs stopped reaching a `ctrPut` sheet with two candidates and
**`ctrStamp` LEFT the pinned set**. The wrong answer is to drop it from the pin
(v3.81, v4.07) — **v4.44's `optional` is the worked example from the other
side**, a member that cannot leave the set and so can never be watched leaving
it, which left v3.53's consumer-stopped-obeying unwatchable for that field.

v4.42 recorded this file's own answer when a field is unreached: **the honest
widening is MORE LEGS, not a looser claim**, and v4.48 discharged its reach limit
in the other direction by the engine moving. This is the same rule with the sign
flipped. **Measured rather than guessed**: every pairing outside the ring was
driven and Enigma v Dash is the first that reaches it. It brings NO other field
with it, so the pinned set of 38 is unchanged and only the LEG COUNT moves,
32 → 33 — a widening that moved the pin would be a fixture change wearing a
fix's clothes.

### A SECOND REAL DRAW, AND WHAT THE OLD ENGINE HAD INSTEAD (v4.58)

The colour fix produced **one stall in 630 games**, where v4.57 had none — and
`stalls` is one of the three numbers this file tells a reader to read first.
Driven at the same seed on both sides:

| | v4.57 | v4.58 |
|---|---|---|
| transcends | **4** | 0 |
| *"no other blue card"* refusals | 0 | **5** |
| outcome | seat 0 kills on turn 33 | 1,318 turns, no winner |

**IT IS A GENUINE DRAW, NOT A LIVELOCK, AND THE TEST IS THE STEP RATE.** v4.54's
livelock sat at ONE turn for 4,000 steps; this is 4,000 steps across 1,318 turns
— about three, which is pass·pass·end-phase. Driven 60 rounds further: no
refusal, no violation, the turn counter advancing normally, both decks EMPTY,
and neither seat holding a weapon or a playable card (Enigma's three gear pieces
include Cosmo, which turns ward AURAS into weapons, and her board is empty; her
one hand card is a non-attack needing that board; her arsenal holds a **Block**
card, which by type has no play). CR 4.5.3 has no deck-out loss, so **v3.80's
recorded shape a second time** rather than an engine defect.

**WHAT THE OLD ENGINE HAD INSTEAD WAS AN INFINITE CARD SUPPLY.** The game only
ever ended because transcend fired on every play. A stall appearing is the fix
landing; a stall that is a draw is not a bug to fix by inventing a rule.

**AND MY FIRST PROBE REPORTED A POLICY REFUSAL THAT DOES NOT EXIST**, because it
tested `out.ok` on a `reduce` that returns `{state}` / `{error}`. It printed
*"REFUSED seat1: undefined"* eighteen times — a refusal is always a bug in
`sparring.js` by its own contract, so this is the most expensive kind of wrong
fixture. v4.09, again: check your own fixture, and check it by asking the file.

### THE SECOND WALL, AND A PAYMENT NOBODY COULD AFFORD (v4.57)

**THE TRAINER RAISES TWO WALLS AND ONLY ONE REACHED A SHARED `defends` BODY.**
When the player ATTACKS, `resolvePlay` calls `afterDefenders` and gets all four
*"when this defends"* families. When the player BLOCKS — most of the game —
`takeIt` called `resolveClash` and its own hand-rolled `payCost` scan and
**nothing else**, so Crash and Bash's `optCost` (3 records) and Washed Up
Wave's `millCost` (1) were never offered on the wall the player raises.
v3.01's shape with the boards swapped; v4.53 recorded it `open` with a driven
probe, **and that probe went RED the moment the body landed** (v4.02).

**IT COULD NOT SIMPLY CALL `afterDefenders`, AND THE RECORD DID NOT DRAW THAT
DISTINCTION.** That function opens `if(!card) return n;` and the block path has
no attacking card — `foeSwing` fabricates the swing as the `[3,4,5]`
escalation — so the call would have returned immediately, done nothing, and
**looked exactly like a fix** (v3.50, sixth outing). What needs the card is
PHANTASM alone; the four families are about the DEFENDERS. So it is an
EXTRACTION: `effects.defendsTriggers` is the one body and `afterDefenders` is
one of its two callers. **Before deciding a shared body is the answer, read its
first line** — a guard written for its own caller's needs is what makes a call
a no-op.

**THE SEAT IS THE CALLER'S ANSWER, EXACTLY AS THE WALL IS** — `1 - actorOf` on
the attacker's path, `actorOf` on the block path, where the player defends AND
acts. A derived seat is right on one wall and wrong on the other
(`tapFoeHero`'s inversion, v3.48).

**AND THE PAUSE GENERALISED RATHER THAN GROWING.** `finishBlock` totals the
wall and strikes on the next line, and both `millCost` and `payCost` pay out a
`defBuff`, so a queued sheet must be answered BEFORE the total. `_wallPending`
rides into `openPrompt` — the one place that knows the queue is empty — and the
marker is **deleted before** `finishBlock` is called, or a resume inside a
resume re-enters it. That retires `defpay`'s entire private copy of the same
control flow: a mode, a queue, an action-bar branch, a statusline and a peek
chip, for one family. 922 bytes of `index.html` left.

**AND IT CLOSED A SECOND DEFECT THE RECORD NEVER NAMED.** `confirmDefPay` paid
from FLOATING resources only, and **CR 4.4.3e takes every floating resource
from BOTH seats at every end phase** — so on the opponent's turn, the only turn
this wall is raised on, the player held **0** and the Pay button was disabled.
Brothers in Arms' printed +2{d}, built at v4.53 *for this exact wall*, was
unreachable unless the player had overpaid for an instant in the same window.
The shared sheet pitches on demand (RULING 2026-08-01), which is what the
DUMMY's wall has always done with the identical card. **When you retire a
bespoke copy of a shared mechanism, diff what the copy could not do** — the
record named the control flow and missed the arithmetic.

**NO TOOL HERE COULD SEE ANY OF IT.** All four records read `tier: full`; a
defender worth less than printed and a printed line of play never offered are
both the direction the one-sided sweep is built not to look in; and `npm run
play` drives `judge.reduce`, so **no ladder number can speak about a trainer
wall at all.** Hence the route is DRIVEN and **no route counter is added** — a
counter that cannot see its own event is v4.46's defect (v4.24, v4.41, v4.52).

**`applyDefMod` LEFT THE CLOSURE'S EXPORTS AND `defBuffOf`'s TRAINER CALLERS
WENT 4 → 2.** Both are departures rather than drops: the `defpay` cycle and its
sheet's own label are gone, so two hand-rolled readers left, not two askers.
A name leaving a census is as deliberate an edit as one arriving (v4.12), and
both counts are pinned.

**FIVE PINS MOVED AND EACH WAS READ FIRST.** A pin edited without being read is
a guard switched off. Two anchored the family scan at `afterDefenders`, which
was only ever HALF the claim — v4.53 had already measured the second wall — and
both now anchor at `defendsTriggers` and assert BOTH callers, bounded at the
next declaration (v4.05). `test/clash.test.js` was **widened rather than
relaxed**: the block path must call the shared body, must NOT reach past it to
the clash half alone, and the body must run the clash on the caller's seat
BEFORE the sheets, because a clash moves a defender's value. And
`test/actor.test.js` lost `confirmDefPay`'s anchor with a recorded reason —
**an anchor naming a deleted function keeps reporting green** (v2.53).

Measured: **no pool record's parse or tier moves** (395 / 10 / 0 — no reader
changed, so no floor repin and the audit diff is one timestamp line, v4.18);
**the ladder is FULLY BYTE-IDENTICAL at three seeds on both sides**, run rather
than reasoned about (v4.43), and that result is narrow on purpose — the ladder
can only see the EXTRACTION, never the new wall.

### A DRILL THAT WAS READING THE DOCUMENTATION, FOUND BY AN `APP_VER` COMMENT (v4.57)

`test/priority.test.js` pins CR 4.4.3d's untap to the end phase by slicing
`index.html` **between the rule numbers**. v4.57's own `APP_VER` comment cited
`CR 4.4.3e`, 3,400 lines above the end phase, so the slice's END moved above
its START and the drill went red. v4.27's defect in the one line that ships to
every player — and the answer is this project's own: **reword the prose, never
weaken the scan.**

**BUT IT HAD BEEN READING PROSE ALL ALONG AND PASSING BY COINCIDENCE.** Three
comments cite `CR 4.4.3d`, the first **394 lines above the step marker**, so
`indexOf` had never once found the step. **The slice was 24,952 characters
where the step is 1,680** — fifteen times the code it meant to read — and the
one `weaponUsed = {}` in that range was the right one by accident. A bound too
wide reads exactly like a drill that passes (v4.05).

**THE FALSELY-GREEN DIRECTION IS THE DANGEROUS ONE, AND IT IS DEMONSTRATED
RATHER THAN ARGUED.** Delete the untap from step (d), plant `weaponUsed = {}`
in a comment 370 lines up, and the old anchor answers **TRUE**: the drill
passes with a CR rule's site gone. Its two siblings in the same file already
spelled the `" —"` the step markers carry; this one did not.

**AND THE FIRST DECOY COULD NOT EXPRESS THE BUG** (v3.62) — planted *before*
the first citation it fell outside the slice, both anchors read `false`, and
that reads exactly like a tightening that buys nothing. **A decoy has to sit
AFTER the anchor it is fooling.**

### `test/slicecensus.test.js` — EVERY SOURCE SLICE A DRILL TAKES (v4.57)

v4.21's rule: when you fix two members of a family, census the family. Both of
v4.57's drill findings are **a source slice whose anchors did not bound the body
the drill names**, so the census measures every one.

**WIDTH IS MEASURABLE WITHOUT KNOWING INTENT, AND INTENT IS NOT.** A comment is
a legitimate anchor — the end-phase step markers are comments *by design* — so a
check that flagged every comment anchor would sit red on every ship, which is how
`UNFAIR` came to read 1 for nineteen versions. **18 slices; the widths AND the
file distribution are pinned as data**, so one growing, or one changing which
file it reads, is a deliberate edit.

**ITS REACH IS STATED, BECAUSE A SCAN'S BLIND SPOT IS PART OF ITS CLAIM.** It
sees one shape — two quoted `indexOf` anchors on the same holder — so it is
blind to the SAFER form (bounding at the next same-indent declaration with a
`search`, which the two corrected slices now use) and to a fixed-width window,
which fails in the OPPOSITE direction (v4.05: too narrow INVENTS findings). Both
blind spots are pinned by the pattern's own control.

**AND THE INSTRUMENT HAD EVERY FAULT IT WAS BUILT TO FIND**, which is the whole
argument for sabotaging a new instrument before trusting it:

| fault | shape |
|---|---|
| reported a slice of `judge.js` no drill takes | pairing each literal against every file where both anchors happen to exist — **v4.00's false POSITIVE, in the instrument for it.** The holder's own assignment decides now |
| found ITSELF | its header spelled the pattern with quoted anchors — v4.27, v4.32, **third time in one version** |
| stripping comments to fix that ate a legitimate ANCHOR | `phasebar.test.js` bounds on a literal that IS a block-comment divider — `html-balance.test.js`'s pre-neutralize list, exactly. **Reword the prose, never weaken the scan** |
| writing that divider into the note **closed the note early** | the orphaned-terminator bug that shipped in v2.27 and broke the whole page — inside a comment about stripping comments |

**AND THREE MORE FAULTS WERE MINE.** Its control asserted the pattern REJECTS a
fixed-width window; measured, the pattern matches it and `ib <= ia` drops it, so
what is pinned is **which guard does the excluding**. The holder resolver had no
drill until a sabotage forced every holder to one file and came back **SILENT** —
the single non-`index.html` row simply dropped out and the count stayed above the
alive-check's floor, because **a census that loses a row reads exactly like one
with nothing to report** (v3.81, v4.07). And a `resolveClash` anchor was written
from the signature I remembered rather than the one in the file (v4.09).

### A GRANT FOUR WORDS OUT OF REACH (v4.56)

> *"As an additional cost to play this, you may charge your soul **any number
> of times**. Your attacks **this combat chain** get +1{p} for each Light card
> charged this way."* — V OF THE VANGUARD, the pool's ninth FOR-EACH record

`tools/approx.js` carried this as `charged-this-way-count` and named **two**
missing halves. **The half the record was most confident about was wrong**, and
the cheapest diagnostic in this project found it in one call (v3.79, v4.43).

The record said the subject *"lands nowhere near `perBoost`'s site"* so
v4.48's anchor *"is right to refuse it"* — a missing MECHANISM for the standing
grant. **Measured, `atkBuff`'s reader has existed since v3.87 and its own
comment block names THIS CARD.** What refused was the printed WORD ORDER:

| clause | read |
|---|---|
| `Your attacks get +2{p} THIS COMBAT CHAIN.` | in full |
| `Your attacks THIS COMBAT CHAIN get +2{p}.` | **nothing** |

Night's Embrace prints the window at the END and this prints it right after
the SUBJECT — **v3.36's rule verbatim** (the database prints both spellings at
once) and **v4.48's dead `perBoost` one reader over**. A recorded reason is
only as good as the day it was measured (v3.69); the way to check one is to
ASK THE ENGINE (v4.09).

**THE PLURAL IS WHAT KEEPS `buffQ`'s FAMILY OUT, AND THE BLAST RADIUS SAID
SO.** The anchor read `attacks?`, harmless **only while the window had to come
LAST** — *"your NEXT arrow attack THIS TURN gets +3{p}"* prints its window
mid-clause too, so accepting either position made the optional `s` live and
this reader swallowed the whole single-shot family: **31 records across ten
cards**, every one turned into a grant that is never spent. v3.87's own
distinction inverted, in the direction that steals games, and v3.72's rule one
reader over. The plural is a RULE rather than a coincidence of this pool —
*"your next attack"* names ONE card by construction.

**THE COUNT HALF WAS REAL AND IS BUILT.** `fx.chargeCost.multi` has read the
printed *"any number of times"* since charge was built with **nothing
consuming it** (v3.55), so the pool's one `multi` record was offered a SINGLE
charge — weaker than printed, `tier: full` on a clause that WAS read.
**The OFFER shrinks, never the hand**: a charge is settled in `execute` three
hundred lines after the last answer, so nothing has left the hand while the
offer is re-made and one uid charged twice moves one card and counts two.
`chargeOffer` takes what is already picked as a fourth OPT-IN parameter
(v3.58) and stays the ONE reader; a DECLINE ends the charging, which is
upstream's own wording and the only reading under which the sheet terminates.
**And `_chargeUid` became a LIST rather than gaining a sibling** (v3.61) — the
single charge is a list of one, so there is no second record to disagree.

**THE COUNTABLE COUNTS A COST, WHICH IS WHY IT IS THE FIRST OF ITS KIND.**
v4.48's other three `{p}` countables ask about the TABLE — the wall, the
chain, the boost record. This asks what the card's own additional cost just
PAID, off `_chgWay` (the `_discWay` family, v3.62), with the class read off
the **structured array** (v2.39, v2.44): `tt` carries stray words on five
records and *"Lightning"* is not *"Light"* (v4.25's fallback trap).

**IT IS ALSO THE FIRST COUNTABLE THAT RIDES AS A PARAMETER RATHER THAN AS ITS
OWN OP KIND**, because the line grants to a STANDING set of attacks rather
than pumping the resolving card. So `test/foreach.test.js`'s emitter census
learned a **second landing site** and pins which one each countable takes,
both directions (v4.17) — asked for an op kind alone it reported the new
countable as having no emitter, which reads exactly like v4.48's dead
`perEquipDef` and would send the next reader hunting a defect that is not
there (v4.00's false POSITIVE).

**AT A COUNT OF ZERO THE CARD GRANTS NOTHING, AND IT SAYS SO.** v4.48's whole
finding is that the old readers granted a flat +1 at a count of 0, so pushing
a `+0{p}` entry here is that bug wearing an entry. In a training sim the feed
is the lesson (v3.60): a player who declined the charge is told that is why.

**AND THE BUILD'S OWN FIRST DRAFT HAD v4.09's DEFECT.** `_chgWay` is a
per-resolution trace and **an ATTACK's ops ride to RESOLUTION**. Driven with a
defence reaction in the reaction window, the next `execute` reassigned the
trace and the grant announced *"grants nothing"* — the count went **2 → 0**.
That is the hazard `pend.fused` already rides on `pend` for: a
DECLARATION-TIME fact the resolution needs. **`chargedRec` is the ONE reader**
of whichever lifetime is live, and it carries `{pitch, ty}` rather than card
objects, because `pend` is a GAME_KEY that ships whole and uninterned (v2.49).
**`pend.chargedPitch` → `pend.chargedWay`, the name moving with the shape**;
`WIRE_V` **10 → 11**, because a v10 client handed a v11 charge pending drops
`picked` and `multi`, re-offers nothing and charges only what the last answer
named (v3.98, v4.12, v4.26).

**THE LADDER IS BYTE-IDENTICAL AT THREE SEEDS ON BOTH SIDES, AND THE REASON IS
THE POLICY.** Measured over Boltyn's 28 ladder games: the card reaches the
table **141** times, the charge is **OFFERED 125** times and **TAKEN 0**,
because `sparring.act` declines a price it cannot weigh (v4.24, v4.33). So the
grant resolves at a count of zero and says so **14** times — the new op's ZERO
branch is genuinely driven while its accept path reads 0 on the ladder, which
is a number about the POLICY rather than the route (v4.29, v4.41, and v4.48's
own Boltyn line). The accept path is driven end to end by
`test/vanguard.test.js` and by a scene instead, so it is not left with no
caller (v3.50).

**28 SABOTAGES, 28 BITE — AND THE ONE THAT CAME BACK SILENT WAS A DRILL GAP.**
Both colour gates were rewritten to ask whether any MEMBER of the record
matches, and they are answered in DIFFERENT PLACES: the declaration-time one
in `execute`'s condition loop, the hit-time one inside `linkPayload`'s own
smaller evaluator (v3.96). Neutering the first failed a drill; neutering the
second failed nothing, because the only drill naming Light the Way asserted on
the PARSE. **A gate nothing drives is a gate a later change can delete in
silence.** It is driven now, with the ACTION POINT as the observable.

**AND THE HARNESS HAD TWO FAULTS OF ITS OWN.** Its scenes reader spelled the
summary line's separator as an ERE `.` and that separator is a MIDDOT — two
bytes in UTF-8 — so the line was missed and reported as `-1`, which the bite
test read as SILENT: a scan aimed at the wrong shape (v3.81, v4.07) inside the
instrument built to catch them. And its residue check grepped for a MARKER,
which a deletion-shaped replacement does not carry (v4.37); it asks **git**
now. **Writing a failing drill into `test/` while a pass is running inflates
every later count** — v4.36's rule with the causality reversed, and the five
readings at risk were re-derived rather than trusted.

**AND TWO SENTENCES INSIDE `chargeOffer` WERE STALE** — *"none prints
`multi`"* and *"the drill pins that SET empty"*. **Both stopped being true at
v4.48**, which widened the spelling and brought this card in, and that drill
has pinned the set as exactly this card ever since. A measurement rotting
inside the function the next reader would open.

### A COST PAID HALF, AND THE CENSUS THAT FOUND IT (v4.55)

> *"**Instant** - Destroy this **and a Runechant you control**: Prevent the
> next 1 arcane damage that would be dealt to you this turn."*
> — RUNEBLEED ROBE, Viserai's Chest

**THE PROOF IS THAT IT PARSED BYTE-IDENTICALLY TO A CONTROL.** Handed only
`Instant - Destroy this: Prevent the next 1 arcane damage…`,
`parseHeroPower` answers the same `cost`, the same `sd`, the same `label` —
so the second half of a printed cost was **free**: the ability shattered the
piece and left on the board the Runechant it is printed to spend, **in the
one hero whose whole engine IS Runechants**. Each one kept is a point of
arcane damage on his next swing that the card had already charged for. Live,
in Viserai's chest slot.

**NO OTHER TOOL HERE COULD SEE IT.** The activation line is filed `noop` and
that is CORRECT — the powCard is its reader — so the card reads `tier: full`
and coverage counts the text accounted for; and the one-sided sweep models a
PAYLOAD read too generously, never a **COST that was skipped** (v4.27's
fusion one verb over, v4.33's charge one more).

**`test/costcensus.test.js` IS THE STANDING CENSUS AND IT IS WHAT FOUND IT.**
`tools/ledger.js` does KEYWORDS, `tools/approx.js` the RULES MACHINE,
`fxcensus` the parse's own fields, `condcensus` the conditions — **nothing
asked it of a COST**, which is the half of an activated ability where being
wrong is free value rather than a missing feature (v2.04). Measured: **29
distinct activation costs over 104 records**, split into ATOMS, each atom
naming the flag or the named reader that accounts for it. The Robe was the
one ACCEPTED cost carrying an atom no flag named.

**IT IS DRIVEN, NOT A TABLE OF REGEXES AGAINST REGEXES** (v3.56). Pointed at
the pre-fix parser it goes RED naming the card, the cost, the atom and the
missing flag; neutering the driven half instead costs exactly one failure of
the eight, which is what says the DRIVE carries it. **Both directions
pinned** (v4.12, v4.17) — the nine readers the pool reaches AND the four
printed atoms this reader refuses.

**AND THE DRILL'S OWN FIRST DRAFT CARRIED TWO DEAD ROWS**, for a counted
soul banish and the Gun's steam counter, both already described by a general
sibling. A table entry nothing reaches is the dead-rules-code shape the file
exists to catch (v4.11); the pin failing is what found them.

**THE WHOLE BUILD WAS THE PARSER.** `equipPiece` has stamped
`_destroyBoard` **since v3.86** as a latent guard whose own comment says
*"no pool EQUIPMENT prints this cost today"* — the measurement this version
moves. Both boards already refuse a cost naming a permanent the seat does
not control (`abCostWhy`, and the trainer's `tryPlay`), and `execute`
already destroys it into the turn-stamped graveyard through `payLeave`
(v3.58, v3.73: check whether the machinery is the shape you already have).
**One optional middle, not a second reader** — v3.79's Radiant Touch
(*"Banish **this and** a card from your soul"*) one cost verb over.

**AND `/i` IS NOT THE FIX.** The same printed verb arrives in two cases:
Gravy Bones' follows a pip (*"{t}, destroy a Gold…"*) and is lowercase, and
the Robe's OPENS the cost so the printing capitalises it. An `/i` flag reads
both — **and takes the `[A-Z]` on the NAME down with it**, claiming
*"destroy a card you control"* for a reader that would then hunt a permanent
called "card". v3.53's guard is three tokens later and is exactly what the
flag would delete, so the one letter that legitimately varies is spelled
`[Dd]`. **Found by driving it**: the first draft came back byte-identical to
the old answer, because the Robe never reached the branch at all.

**READ WHOLE OR REFUSE** (v2.29). `sd` is a LOOSE test for the word
"destroy" anywhere in the cost — which is what let the Robe fall through to
the generic reader and pay half its price — so
`destroy this and <something unnameable>` refuses the whole line now rather
than reading as a bare `destroy this` at a discount. Latent, measured,
synthetic (v3.73), **with its positive control**, because a guard that
refuses everything passes the four negative rows perfectly (v3.98).

**AND `allowDestroy` OWED THIS BRANCH ITS SIBLING** (v3.43: a guard belongs
to the SHAPE, not to the version that wrote it). v4.14's gate exists because
the HERO builder passes false and a hero destroying "this" destroys the
hero; this branch never had to ask while it always answered `sd: false`.
**The first draft without it handed a hero record a self-destroying cost
where the old reader had refused outright** — caught by measuring the blast
radius at BOTH `allowDestroy` values rather than one.

Measured: **exactly 1 record's parse moves, 0 tiers** (394 / 11 / 0
unchanged — v4.18's point, so no floor repin and the audit diff is one
timestamp line); Gravy Bones' cost **byte-identical** and pinned as the
control; **the ladder is BYTE-IDENTICAL at three seeds on both sides**, run
rather than reasoned about (v4.43) — and that is about the LOADOUT, because
`defaultPicks` ranks a chest by printed defence and takes Beckoning Haunt
(2) over the Robe (0), so a driven game never wears it (v4.43's Hood,
v4.49's Gun, v4.52's Stilettos — **fourth outing**). **No route counter is
added for that reason**: a number that can only read 0 because of the
loadout is a number about the loadout (v4.24, v4.29, v4.41, v4.52), so the
premise is a drill and the accept path is driven end to end plus a scene
that FAILS against the pre-fix engine on the game fact itself — *"none
survives to pop on the next swing: 1 (want 0)"*.

**16 sabotages, 16 bite** — one silent on the first pass and it was my own
drill: the trainer scan pinned the bare identifier, so `if(… && false)`
passed it (v4.00 verbatim, v4.54's lesson one cost over). The **whole
conditional** is pinned now, opening paren included. A second needed a
TWO-PART sabotage, because a census with no faults cannot express a weakened
check on its own (v3.62): neutering the drive against the PRE-FIX parser is
what shows the drive carrying it. And a drill named `INV` without requiring
it, which only DRIVING found (v4.09, again).

### CHI PAYS FOR CHI AND FOR RESOURCES; A RESOURCE PAYS ONLY ITS OWN (v4.54)

> *"Once per Turn Instant - **{c}{c}{c}**: Create a Spectral Shield token
> **with a +1{p} counter**."* — ENIGMA, clause 2

**THE LAST UNREAD HERO CLAUSE IN THE POOL.** Measured across all fifteen:
`analyzeHero` reports exactly three uncovered clauses and the other two are
printed ability NAMES (v3.86 annotates rather than suppresses those). Hers
was the only rule — and it was wrong in **THREE places at once, each hiding
the next**:

| | |
|---|---|
| the PAYLOAD | the token matcher's tail had no ` with`, so the clause matched **NOTHING** |
| the COST | `parseHeroPower` counts a digit else `{r}` pips — **cost 0** |
| CHI ITSELF | pitching an Inner Chi credited three ordinary resources |

`classifyClause` answered null, so the line refused and `build.js` built her
**no powCard at all**. **v3.47's shape, SEVENTH outing: reading the payload
is what creates the route.** And fixing that half alone would have SHIPPED
the free ability — v2.04's free-ability bug through the door a fix opened.

**TRY THE PRINTING — THIRTEENTH TIME, AND THE SYMBOL IS NAMED ON A DIFFERENT
CARD.** Upstream's dictionary could not settle it: `csvs/english/keyword.csv`
carries a **`Transcend` row with an EMPTY description**, exactly as
`Retrieve`'s did (v3.54). Two card faces carry the whole mechanic:

```
A Drop in the Ocean  "…transcend. (Put this into its owner's hand FLIPPED.)"
Inner Chi            "({c} can pay for {c} and/or {r} costs.)"
                     Mystic Resource - Chi, pitch THREE CHI
```

**AND THE DATABASE SAYS THEY ARE ONE CARD**: `Inner Chi`'s printings are the
`_BACK` images of exactly the printing ids the five Legendary Mystic instants
carry — SEN031..SEN035 are Enigma's. **A symbol unnamed on the card that
SPENDS it can be named on the card that MAKES it**; the scene this discharges
looked at one face and said so in as many words (v3.38, fifth refusal
discharged this cycle).

**IT IS DERIVED, NEVER BANKED.** There is **no `sd.chi`** — no side field, no
`WIRE_V` bump, no symmetry-ledger move. `parser.chiFloating` is
`min(res, Chi pitched this turn)`, off the PITCH ZONE, which CR 4.4.3c
empties at end of turn so nothing has to expire it. `runeCount`'s rule
(v2.23), `frostCount`'s (v2.74), `wardValue`'s (v4.34), and the one v3.82
had to enforce after `sd.rune` rode the wire for sixty versions with no
reader.

**SPEND NON-CHI FIRST IS A MEASUREMENT, NOT A JUDGEMENT** — a Chi does
everything a resource does and more, so preserving it is weakly dominant
(v4.23's reprieve). **AND THE BOUND IS HONEST ABOUT WHERE IT IS ONLY A
BOUND**: spend all your Chi, then pitch an ordinary card, and `min` reads the
new points as Chi. The exact answer is path-dependent and neither zone
records the order. `chi-floating-is-a-bound`, `stated`, with a driven probe —
**unreachable in this pool and that is measured**: `{c}` has ONE claimant in
797 records and it prints **Once per Turn**, so a second Chi payment inside
one turn cannot happen. Both halves of that premise are drilled.

**OFF THE STRUCTURED ARRAY, NEVER THE NAME OR `tt`** (v2.39, v2.44). Six
live records have "Chi" in the NAME and are not Chi cards — the Tenets — and
**Second Tenet of Chi: Wind is in Enigma's own deck**, so a name scan hands
her three Chi for pitching an attack. v4.25's *"Lightning Fusion"* falling
back to *"lightning"*, with the near-miss on a card the drills already deal
(v4.18: rarer and better than a synthetic).

**THREE LEGALITIES, THREE LAYERS, AND ONLY THE LAST SEES THE THIRD ROW** —
`abCostWhy` + the trainer's `tryPlay` refuse a seat that cannot **REACH** the
Chi; `payConfirm` on both boards refuses a pitch selection that covers the
COST and covers no CHI; `execute` guards the charge because `reduce` is fed
by JSON off a wire (v2.04). **The CEILING, not the floating pool**: a player
cannot pitch to bank resources, so refusing unless the Chi is already
floating makes a `{c}` cost unpayable by construction. **And the guard sits
ABOVE the charge**, not beside the soul banish and the discard three hundred
lines down — `chiFloating` is `min(res, …)`, so asked there it reads three
points short and refuses every payment that had just covered itself (v4.09,
v4.20: check where the state you read is written).

**THE PAYLOAD NEEDED NO MACHINERY.** `enterWithCounters` has taken an
override spec as its **fifth argument since v4.24** and every caller passed
`null`; the spec shape is `ctrSelf`'s exactly (v3.58, v3.73). **READ WHOLE OR
REFUSE** (v2.29) — widening the tail makes *"token with \<anything\>"* reach
that rule for the first time. **AND IT IS AN OVERRIDE, NEVER AN ADDITION**:
handed nothing, `enterWithCounters` falls back to the TOKEN's own `ctrSelf`,
so adding would stack a creator's counter on the token's. Latent and
measured; drilled with a synthetic, with Golden Cog as the control.

**AND THE POLICY HAD TO BE TOLD**, or the route is a REFUSAL rather than a
number. `payAction` confirms the moment the RESOURCE need is covered and
`pitchPick` ranks on printed pitch, so a seat holding an Inner Chi and an
ordinary blue of the same pitch would take either and be refused — and a
refusal is always a bug in `sparring.js` (its own contract). **`judge.chiNeed`
answers**, because that file reads no card text: `boardAttackOf`'s seam
(v3.84) and `abWindowOf`'s (v4.38), with the uids riding with the question
the way fusion's do (v4.27). v3.80's and v4.03's shape a third time: *a
fallback that is "always available" is a claim about the states that can
reach it.*

**THE LADDER FOUND A LIVELOCK NO DRILL COULD.** `legal` asks whether the seat
could **REACH** the Chi; the payment sheet opened only when `acost > sd.res`.
So a seat holding three ordinary resources and an **unpitched** Inner Chi
passed `legal`, opened no sheet, and was refused inside `execute` — a legal
action that changes nothing, proposed again every tick. **One game in 630 sat
at turn 8 for 4,000 steps** while every drill passed. `judge.chiShort` is the
FOURTH cost reader (v3.80's three, plus this), at all three ability-commit
sites, with the trainer asking the same question. Measured: Enigma
**10·10·11 → 14·13·14**, intervals disjoint (REAL, v4.40); **stalls 1 → 0**;
`chi` fires **180 times in 630 games**.


### A SECOND RECORD OF ONE FACT, AND THE REFUSAL THAT RESTED ON IT (v4.53)

**`runOps`'s `defBuff` case only LOGS** — it prints *"+N defense to the
wall"* and moves no number, because `runOps` cannot raise ONE named
defender. So every caller lifts it out first, and there were **SIX
hand-rolled copies of that filter across two files**, one of which wrote
into a SECOND per-defender map that only the trainer kept (`defBonus`).

**`applyDefMod` HAS BEEN THE ONE SUCH MAP SINCE v3.89 AND `defendValue`
READS IT ON BOTH BOARDS**, so the second map cost exactly what a second
record always costs:

> *"a +{d} needs a per-defender bonus map: the trainer keeps one
> (`defBonus`) and this board does not."* — `judge.js`, refusing **Rally
> the Coast Guard BY NAME** for four dozen versions against machinery it
> already had.

v3.69 verbatim, and v2.64 is the same map costing a bug in the OTHER
direction: Rally's +3 written to `defBonus` and thrown away one line before
the wall was totalled. The fix then was to CARRY it; the defect was that
there was a second thing to carry. Held on the SIDE there is nothing to
drop.

**THE FLOOR MOVES WITH IT, AND THAT IS A CORRECTION.** The trainer added
its bonus AFTER `defendValue` returned — `max(0, base + debuff) + bonus` —
so a defender a DEBUFF had taken below zero was un-floored by a later buff.
Reachable: Shred is Arakni's, Brothers in Arms is Kayo's and Gravy Bones'.

**`defBuffOf` IS THE ONE EXTRACTOR AND `defenderByUid` THE ONE LOOKUP.**
The old cost-rider scan read GEAR AND BOARD only — right for Washed Up
Wave, an equipment, and narrower than the family, since `blockH` is uids
into the HAND. v3.33/v3.55's both-zones lesson with a third zone.

### THE ROUTE v4.52 RECORDED, BUILT — AND A SECOND WALL MEASURED (v4.53)

> *"When this defends, you may pay {r}. If you do, it gets +2{d}"*
> — BROTHERS IN ARMS ×3

`paycost-defends-trainer-only` was recorded rather than half-built, with a
probe that **went RED the moment the site landed** (v4.02). **It was never
`offerPayCost`'s shape**: that body scans the GEAR and the ARENA for a
WATCHER and a declared defender is in neither — it is a card in the wall,
which `afterDefenders` already receives. The scan sits beside the two
`defends` families that body carried, and **all three are pinned as a set,
both directions** (v4.17).

**THE PAYLOAD RIDES AS `defUid`, DECLARED IN `buildPrompt`** — v2.34's
`arsStamp` rule, eighth field to prove it. Dropped, the +2{d} is paid for,
logged, and no number moves: v4.48's Big Blue Sky exactly.

**THE DESTROY VERB STAYS OFF THIS TRIGGER, MEASURED RATHER THAN LEFT
OVER.** No pool record prints a `defends` payCost carrying `destroySelf`,
and `applyAnswer` resolves a `destroyUid` against the GEAR and the ARENA —
a card in the HAND wall would pay nothing. Half-building a cost is worse
than the honest gap (v3.23), and vocabulary with no claimant is dead rules
code that reads like a rule (v4.52, one version earlier, same list).

**AND BUILDING IT MEASURED A SECOND ONE-BOARD WALL.** The trainer has TWO
and only one reaches a shared `defends` body: when the PLAYER attacks,
`resolvePlay` calls `afterDefenders` and gets all three families; when the
PLAYER BLOCKS — most of the game there — `takeIt` calls `resolveClash` and
its own `payCost` scan and nothing else, so **Crash and Bash's `optCost`
(3 records) and Washed Up Wave's `millCost` (1) are never offered on the
wall the player raises.** v3.01's shape with the boards swapped. What
blocks the call is TIMING rather than machinery — `afterDefenders` drains
through `openPrompt`, which pauses, while `finishBlock` totals the wall on
the next line — so closing it means generalising the `defpay` pause to the
whole queue, a control-flow change inside `Battle`.
`trainer-blocks-wall-no-defends-body`, `open`, with a driven probe.

**AND THE FEED SAID THE NAME TWICE.** `applyDefMod`'s line was
`${src}: ${card.name} defends for N more`, so driving the route printed
*"Brothers in Arms: Brothers in Arms defends for 2 more"*. Shred and Washed
Up Wave name a DIFFERENT card as the source, so the prefix is the point
there; these two raise THEMSELVES. In a training sim the feed is the lesson
(v3.60), so the prefix is dropped where it is the same card.

Measured: **no pool record's parse or tier moves** (394 / 11 / 0 — no
reader changed); the ladder at three seeds moves **one game on two heroes**
with both intervals overlapping entirely against a band of median 4, so it
is inside the band and the direction is what the reasoning predicts; the
route is DRIVEN instead and the new `defmod` counter reads **7 in 210
games** across all three of its sources (v4.17: in that block a number
means a feature FIRED). **28 sabotages, 28 bite** — four of the first pass
silent for reasons that were all mine: a scene reading a printed defence of
3 off a card that prints 2 (v4.09), a probe bounded by a byte count that
swallowed the next two handlers (v4.05), a scan that found `afterDefenders`
inside the body's own PROSE (v4.27, v4.32 — the stripper's control is
routed THROUGH the scan now), and a `buildPrompt` called with its two
arguments the wrong way round. **Two more could not be APPLIED at all** and
the harness said so rather than reporting SILENT, which is v4.37's rule
working: a deletion-shaped replacement is not textually unique.

### THE TRIGGER WAS THE WHOLE BLOCKER, AND BUILDING IT EXPOSED THE DROP (v4.52)

> *"Whenever an attacking ally you control dies or an attack action card
> you control is destroyed by **phantasm**, you may pay {r}{r}{r}. If you
> do, destroy this and gain 1 action point."*
> — SILENT STILETTOS, Enigma's Legs piece

Both clauses read `skip` since the card was dealt. **The cheapest
diagnostic in this project, run from the head end** (v3.79, v4.43): hand
the SAME printed line a trigger that already has a reader and it parses in
full — cost 3, the *"you may"*, the payload, all of it. So the TRIGGER was
the whole gap and every piece of machinery was already here.

**AND BUILDING IT MADE A SECOND DEFECT REACHABLE THAT HAD BEEN LATENT THE
WHOLE TIME.** `classifyClause("destroy this and gain 1 action point")`
answers `[["ap",1]]` — the payload with the printed **DESTROY** dropped,
which is v4.37's Mark of the Huntsman and v4.25's Boom Grenade one joiner
over. Built without the split, the card is an **unbounded, repeatable free
action point** off a permanent that never leaves. **v3.72's rule: when you
build a SOURCE, ask which payload paths it just made reachable** — and the
answer is that the drop was wrong the whole time it could not be reached.

**ONE PRINTED CLAUSE NAMES TWO EVENTS**, so it is ONE trigger that TWO
sites answer to — `entersLeaves`'s shape (v3.20). They are not equally
reachable and that is MEASURED: every pool record a phantasm pop can
destroy is an `Illusionist Action - Attack` (4 cards, 12 records) and
Enigma decks four, so that half is **LIVE**; the other needs an ATTACKING
ally to die and `allyDeath`'s one caller is handed `link.target` — the ally
the attack was aimed **AT** — so it is latent, gated on the caller's own
explicit answer (v3.69) and drilled with a synthetic (v3.73). Silent
Stilettos is the pool's **only** record printing the phrase.

**AND THE PRINTED TYPE IS TESTED, NOT ASSUMED.** `isAtkActionCard` changes
no answer today; v4.31 is the version that found this very block asking for
a card's power and dropping both of the keyword's printed restrictions, so
a fire site reasoning *"it can only be an attack action card anyway"* is
the shape that cost.

### `payTrigger` IS ONE READER, AND TWO OF ITS PHRASES HAD NO CARD (v4.52)

It was **two readers of one question** — `destroyTrigger` for the destroy
cost and an inline four-phrase alternation in the `you may pay` branch — so
a trigger could be added to one half and not the other. The cost VERB and
the EVENT are orthogonal (v4.21: fix the family).

**MERGING THEM MEASURED TWO PHRASES OUT OF EXISTENCE.** `this attacks` and
`this hits` had **zero pool claimants** and no `offerPayCost` fire site, so
a card reaching either parses a payload with no schedule — the single shape
`failstates.js` cannot see (v3.07). And the bare `this hits` is a phrase
**v3.45 measured and EXCLUDED by name**. v4.50's finding one reader over:
unclaimed vocabulary is dead rules code that reads like a rule.

**`OFFER_TRIGGERS` IS THE CAPABILITY SPLIT, PINNED AS A SET.** The two cost
verbs are not equally supported at every site, so the DESTROY verb requires
membership and the PAY verb does not — stated as data, drilled against
`effects.js`'s own call sites in **both directions**.

**AND ASSERTING THE REFUSAL ONE LAYER TOO HIGH PROVES NOTHING.** Restoring
`this hits` to the reader came back SILENT, because `OFFER_TRIGGERS` refuses
it anyway — the drill was asking the gate, not the reader. Ask the reader
itself (v3.56: a probe must ask the function that holds the reader).

### A ONE-BOARD RULE FOUND BY CENSUSING THE FAMILY (v4.52)

**`offerPayCost` is never called with `defends`, and a pool record emits
it.** Brothers in Arms — *"When this defends, you may pay {r}. If you do, it
gets +2{d}"*, live in **Kayo's and Gravy Bones' lists** at three pitches —
is scanned off the declared wall by `index.html` ALONE, which pauses into
`mode: "defpay"`. At the TABLE the sheet is never shown and the card blocks
for its printed 3 with a printed line of play that does not exist there.

**v3.01's shape, and NO TOOL HERE COULD SEE IT**: coverage counts the clause
consumed (`tier: full`), and a defender worth LESS than printed is the
direction the one-sided sweep is built not to look in.

**RECORDED RATHER THAN HALF-BUILT** (v3.23). It is not `offerPayCost`'s
shape as it stands — that body scans the GEAR and the ARENA for a watcher,
and a declared defender is in neither; it is a card in the wall, which
`afterDefenders` already receives. And the answer has to reach what the card
is WORTH at the wall, which is `defendValue`'s `defMod` (v3.89, v3.90)
rather than the trainer's own `defBonus`. `tools/approx.js`:
`paycost-defends-trainer-only`, `open`, with a **driven probe that goes RED
the day the site arrives** — verified by sabotage in both directions.

Measured: **exactly 1 record moves, `part` → `full`** (393 → 394 full, 12 →
11 part), floor re-pinned after reading the diff; the **ladder is
BYTE-IDENTICAL at three seeds on both sides**, run rather than reasoned
about (v4.43); the route reads **ZERO** on the ladder and that is about the
LOADOUT — `defaultPicks` ranks by printed defence and takes Enigma's Boots
(1) over the Stilettos (0), so the piece is never worn in a driven game
(v4.43's Hood, v4.49's Gun — third outing), with the premise as a drill and
the accept path driven end to end; **21 sabotages, 21 bite**, three of the
first pass silent for reasons that were all mine — a near-miss that dropped
the word under test AND the half of the phrase that was not being tested, a
fixture reaching only ONE of two destroy branches where the other covers it
(v4.50, verbatim), and the refusal asked one layer too high.

### A TIE THAT COUNTS AS A LEAD, ONE WAY ONLY (v4.51)

> *"If you have the same {h} as a hero, it also counts as **you having
> more {h} than them**, and **them having less {h} than you**."*
> — LINE CROSSERS, Lyath's Arms piece

The clause read **NOTHING since the card was dealt**, and it is wrong in
**both directions at once** — which is exactly why neither the coverage
audit nor the one-sided sweep could see it. Lyath lost Mocking Blow's boo
on a tie, and with it the Might token his own hero passive makes of one
(WEAKER); the opponent lost every *"if you have less {h}"* clause they
hold — Fyendal's Fighting Spirit, Scar for a Scar, Wounded Bull, across
five other decks (STRONGER).

**THE ASYMMETRY IS THE CARD.** Its controller counts as AHEAD; their
opponent counts as BEHIND. Nothing makes the controller count as behind
and nothing makes the opponent count as ahead, so the two readers take
their sides in **opposite orders** on purpose:

```
lifeAhead(mine, theirs)   granted by MY OWN grant   ("YOU having more")
lifeBehind(mine, theirs)  granted by THEIR grant    ("THEM having less")
```

Read the other way round, the holder turns on their own Fyendal's and the
opponent collects Mocking Blow's boo — two grants the line withholds.

**EVERY CROSS-SEAT LIFE COMPARISON GOES THROUGH THAT ONE PAIR.** Measured,
`effects.js` holds exactly three sites and all three did it inline:
`lifeGt`, `lifeLt` and `lifeLock`'s gate. A drill scans for a fourth —
**with comments stripped and the stripper's control routed THROUGH the
scan** (v4.32), because this project's own prose names the shape it
forbids and a raw scan reports that sentence as the defect (v4.27).

**THE GRANT IS DERIVED FROM THE PERMANENT, NEVER BANKED** — `wardValue`'s
shape (v4.34). A gear piece never resolves, so it has no play moment to
bank a side field at. Board AND gear, a destroyed piece grants nothing
(v3.54), and the board half is latent and drilled with a synthetic.

### A CONDITION WITH ZERO EMITTERS AND THE WRONG READING IN ITS COMMENT (v4.51)

`classifyClause` already carried a `lifeTie` CONDITION for this card, and
`effects.js` already evaluated it — and it had **never once run**, because
the clause's payload has no reader so the whole line refused. Its comment
also asserted the collapse the card does not print:

> *"ties count as 'more' and 'less' both ways (Line Crossers)"*

Two printed sentences folded into one. And a condition is the wrong SHAPE
besides: a `fx.conds` entry gates a payload, and this card has none.

**SO `test/condcensus.test.js` ASKS THE REVERSE DIRECTION NOW.** It has
asked *is every condition the pool EMITS answered?* since v3.97, and a
census that only goes one way is half a census (v4.12, v4.17, v4.50). The
reverse — *does every condition the main loop ANSWERS have an emitter?* —
found this one the day it was asked. **30 answered, 3 orphans pinned**:
`arcDealt` (printed by Sigil of Suffering, as a DEFENCE condition), `atk`
and `non` (printed by no pool record at all).

**AND THE EMITTER WALK IS DEEP AND COVERS THE POWCARDS.** A rider carries
conditions too (v3.95's `way:took`) and an ability is parsed as a card not
in the pool (v3.73), so a top-level `fx.conds` scan over pool records
reports both as orphans — v4.00's false POSITIVE twice over, and what the
first draft produced. **The powCard legs contribute nothing today and that
is PINNED rather than assumed** (v4.44): their sabotage is correctly
silent, and the day one emits a condition alone the pin moves.

Measured: **exactly 1 unique card moves, `part` → `full`** (392 → 393
full, 13 → 12 part), floor re-pinned after reading the diff; the grant
decides **3 of 339 life comparisons in 210 games**, and unlike v4.43's
Hood and v4.49's Gun the piece **IS** worn by `defaultPicks`, so the route
is genuinely driven; the ladder at three seeds is byte-identical on
**thirteen of fifteen heroes** and the two that move have intervals that
overlap entirely — **NOISE** (v4.40). **15 sabotages, 15 bite**, three of
the first pass silent for reasons that were all mine: a "counts as both"
sabotage no fixture could express until the half-piece was driven through
the SIDE reader rather than only the parse (v3.62), a non-unique inverse
anchor (v4.36), and a powCard leg another leg covers (v4.50, verbatim).

### `npm run anchors` — WHICH READERS HAS THE POOL NEVER REACHED? (v4.50)

```
npm run anchors                   the report
npm run anchors -- --json         machine-readable, for test/anchors.test.js
```

**EVERY OTHER TOOL HERE ASKS ABOUT A CARD.** The audit asks how much of a
card's text was read, the fairness sweep whether the reading was too
generous, `failstates.js` whether unread text is dangerous, `npm run
scenes` whether the card DOES what it prints. **Nothing asked about the
READER** — and that is the question v4.48 answered twice by accident:
`perEquipDef` and `perBoost` were anchored on the RULING's paraphrase
(*"where X is the number of …"*) while the database prints *"for each …"*
on every one of 797 records, so both had **never once fired** while the
four cards they were written for read a flat +1 through a loose matcher.

**TWO HALVES, BECAUSE THEY FAIL DIFFERENTLY** and no single scan sees both:

| half | asks | answer |
|---|---|---|
| **ANCHORS** | V8 coverage over a run that parses every pool record AND every powCard the three builders make — a `return R([…])` whose first byte never executed | **15 of 158** return sites |
| **OP KINDS** | every op kind something a match can DEAL emits, against `runOps`'s own dispatcher vocabulary, **both directions** | **84 of 89** kinds claimed |

**THE POWCARD HALF IS LOAD-BEARING, NOT THOROUGHNESS.** Asked of pool
records alone, TWELVE op kinds look orphaned and SEVEN are claimed by an
equipment or hero ABILITY — `arsCycle` (Azalea), `arsTurn` (Bravo),
`untapAlly` (Scuttle Toes), `roll` (Knucklehead), `mkBanish` (Pouncing
Paws), `namedBuff` (Tearing Shuko), `awd` (Runebleed Robe). A hero
powCard is built by `build.js` out of a printed line and is NOT a pool
card (v3.73), so a census stopping at the pool reports seven false
positives — v4.00's false-POSITIVE shape, and what the first run produced.

**AND THE FIRE-SITE HALF IS DELIBERATELY NOT COVERAGE.** An `else if(k ===
…)` in `effects.js` that no parse reaches says nothing — it needs a DRIVEN
GAME, which is `npm run play`'s job. The op census answers the sharper
question without a game: not *was this line executed* but **can anything a
match deals ever produce this op at all.**

**A DEAD ANCHOR IS A LEAD, NOT A FINDING** (v3.17, v4.18). Most of the
fifteen are honest — six NOOPs shadowed by a whole-card reader built later
(the four clash reasons, both inertia reasons, plus the `reprise`/`mark`
prefixes v4.21 strips) and three whose op kind is live through a DIFFERENT
anchor (`defBuff`, `atkMinus`, `res`). What makes one a DEFECT is the
v4.48 question: **does the pool print a near-miss of this wording, and is
that near-miss read by something ELSE, wrongly?**

### A BARE DIGIT THAT OUTRANKED THE PIPS (v4.50)

> *"Action - {r}{r}{r}, banish 2 cards from your soul: Attack"*
> — TEKLOVOSSEN, THE MECHROPOTENT

`weaponCost`'s cost read was `(\d+)\s*(?:resource|\{r\})` **else any
`(\d+)` anywhere in the cost string**, so a digit belonging to a different
half of a COMPOUND cost won over the pip count: **cost 2**, the `2` from
*"banish 2 cards"*. A pip CHEAPER than printed, at a reader **nine sites
ask**.

**FOUND BY ASKING THE CENSUS**, not by reading the card — `soulSpend` came
back with zero claimants, and the only two records printing that phrase
are Boltyn's activation cost and this one.

**AND MY OWN FIRST COMMENT GOT THE FALLBACK BACKWARDS.** It said the
bare-digit rung had four claimants — the Demon Ally tokens printing
*"Action - 0: Attack"* — *"so dropping it would read all four as free."*
**They ARE free.** A cost string with no pips already counts 0, so
measured over all 26 Action-Attack records the rung **changes the answer
on none of them**, and its sabotage came back SILENT for exactly that
reason (v4.11: a guard that cannot express a bug is dead code that reads
like a rule). Deleted, and **the premise is a drill instead** — a record
printing `Action - 3: Attack` fails a test rather than reading as free,
with a SYNTHETIC control routed THROUGH the scan (v4.32), because no pool
record can express the counterexample.

**THE TWO ANCHORS v4.48 NAMED AS DEAD AND LEFT STANDING ARE GONE.** Both
RULINGS are unchanged and honoured by the `for each` reader the cards
actually print, and both live readings are asserted beside the deletion.

Measured: **exactly 1 record's `weaponCost` moves, 0 tiers** (746 / 39 /
12 unchanged), and the move is LATENT — nothing becomes or equips
Teklovossen and `isWeapon` is false for a Demi-Hero Equipment, so
`equipPiece` builds it no powCard at all; **the ladder is BYTE-IDENTICAL
at three seeds on both sides**, run rather than reasoned about (v4.43);
**13 sabotages, 13 bite** — two of the first pass silent for reasons that
were both mine: disabling ONE powCard builder is covered by another
(`boardPow` needs only a readable activation line, so it builds the same
ability powCard for an equipment record), and the rung could not express
its own bug.

### THE GUN WITH NO BUTTON (v4.49)

**PLASMA BARREL SHOT is in Dash's gear list, prints three lines, and had NO
ROUTE AT ALL on either board.**

```
Once per Turn Action - Remove a steam counter from this: Attack
Action - {r}{r}: If this has no steam counters, put a steam counter on it. Go again
This card's {p} is equal to 1 plus the number of times you've boosted this combat chain.
```

`parser.isWeapon` asked whether a weapon carries a **printed power** — a proxy
for *"does this swing"*, asked at nine sites — and this card's power is a printed
**FORMULA**, so it carries none: **the predicate that decides whether it swings
refused it BECAUSE of the very line that says what it swings for.** And
`parseHeroPower` refuses a payload of *"Attack"*, so the ability branch built
nothing either.

**FOUR MORE DEFECTS ONLY BECAME VISIBLE ONCE THE ROUTE EXISTED** — v3.72's rule,
and the fifth time this cycle that making a mechanic legible is what found what
was wrong with it (v4.46, v4.47).

**THE DISCRIMINATOR IS THE QUOTE.** `weaponCost` matches a quoted GRANTED
ability inside a card's own text — Cosmo's — which v3.83 recorded as 254 illegal
0-power swings when judge asked the TYPE instead. Measured over 797 records, the
old reading and this one differ on **Plasma Barrel Shot alone**, which is what
makes it safe at every call site rather than a fourth predicate to migrate to.

**AND `test/types.test.js` PINNED THE SPLIT AT FOUR, ARGUING "the four powerless
ones need the ability route".** Right about three; about the fourth it was **a
guard pinning an anomaly, which legitimises it** (v3.13). 4 → 3, and the one
that left is pinned from BOTH ends — a drill that only lists who remains cannot
see a departure (v4.12).

**THE BASE POWER IS A PRINTED DEFINITION, NOT A PUMP.** Cosmo's is the precedent
(v3.84), and the difference from v4.48's multipliers matters both ways: *"gets +N
for each"* ADDS to a printed base, *"is equal to"* REPLACES it. It was an inline
regex over raw text in `build.js` (v3.58) and **dead twice over** — inside
`if(isWeapon(gr))`, false for the one card that needs it, *and* spelling *"you
have boosted"* where the card prints *"you've"*, because `SYNONYMS` never reaches
a raw scan (v3.36). **And the +1{p} counters ride on top**, which that branch
dropped: the card says BASE (v3.78 from the other end).

**THE SAME COUNTABLE IN TWO PRINTED GRAMMARS.** Overblast prints *"for each
**TIME**"*, this prints *"the number of **TIMES**"* — plural after *"the number
of"*, singular after *"for each"*. `perCountKey` tries the phrase then its
singular head, so the vocabulary stays **CLOSED** (which STRINGS reach a key
widens, never which keys exist) and the countable is not in the table twice.

**A FREE ACTION POINT OFF THE WRONG LINE.** The Gun's go again is on its
STEAM-BUILD line; the splitter breaks on the period so `Go again` sets `fx.ga` —
the CARD's — and the swing kept a point the attack line never grants (CR 5.3.5).
`effects.js`'s own comment said reading `fx.ga` *"for a weapon is exactly
right"*, and it was — **measured at v3.44, when the one weapon that tells the two
apart had no route at all.** `attackLineGa` is the reader and it **already
existed** (Cutty Shark's shape, v3.58/v3.73); one record moves, and Mark of the
Huntsman keeps its printed go again.

**THE STEAM COST WAS ENFORCED ON ONE BOARD.** `weaponCost` has answered
`needSteam` since it was written and the TRAINER has refused since v2.35;
`judge.legal` asked nothing, so at the table the swing was **free and
REPEATABLE** — sev-3, v3.01's shape, one limit over from `oncePerTurn` and
`taps`. `execute` spends the counter on both boards, so the state was right and
only the legality was missing.

**ONE TILE, TWO ROUTES.** The gear branch chose by ELIMINATION — right for **32**
of 33 ability-bearing pieces and wrong for the **one** with both, so whichever
branch it landed in the other button did not exist, and the swing needs a counter
only the ability puts there: **unplayable by construction.** The discriminator
already existed — `equipPiece` keys the powCard `"gp"+uid` and `execute` finds
the piece back off it — so `gp41` names the ability and a bare `41` the swing,
with **a bare uid on a piece with no attack still meaning the ability**, so none
of the other 32 callers move. Matched the way `execute` matches it, never by
slicing the prefix: a real uid is a NUMBER, and the first draft refused with *"no
such equipment"*.

**AND A PAID COST THAT RESOLVED TO NOTHING.** The steam-build ability's printed
gate is honoured at RESOLUTION, so activating it with a counter already there
charged {r}{r} and the action point to log *"it already carries a steam
counter"*. **v2.04's rule inverted**: an unpayable cost is rightly INERT; a PAID
cost that does nothing is the player losing value for a play the rules should
have refused first (v3.11). It is a legality in `abCostWhy`, the one body both
boards call (v3.99).

**WHAT IS RECORDED RATHER THAN HALF-BUILT** is that the steam-build powCard is
written BY HAND by `equipPiece`. The payload has no parser reader at all —
measured, `classifyClause` answers null for *"put a steam counter on this"*, for
*"…on it"* and for the whole gated line — so building it needs THREE readers.
`steam-build-powcard-handwritten`, with a probe that goes red the day the clause
is read.

**THE LADDER IS BYTE-IDENTICAL ON ALL FIFTEEN HEROES, AND THAT IS ABOUT THE
LOADOUT.** `defaultPicks` takes the 2H Talishar in Dash's weapon slots, so the
Gun is never worn in a driven game — v4.43's Hope Merchant's Hood exactly. A
player picks it on the loadout screen, which is the route the drills seat.

Measured: **1 record's parse moves, 0 tiers** (392 / 13 / 0); **21 sabotages, 21
bite** — the silent one was my own control, which asserted about the PARSER, so a
site refusing EVERY weapon's go again passed it; and the first fix for THAT
asserted on `ap`, which fails against a correct engine because on an attack the
point is settled at RESOLUTION (`pend.ga` is what resolves). **A drill bound too
NARROW invented a finding** (v4.05): a 3000-character slice reported the tile's
verb line missing from a body that contains it.

### "FOR EACH" IS THE WORDING THE DATABASE PRINTS (v4.48)

Four pool cards print a value **MULTIPLIED** by something countable and every
one read a **FLAT +1** — the loose `this gets +N{p}` matcher and the loose
`defBuff` one both drop everything after the pip:

| card | prints | read as |
|---|---|---|
| Fender Bender ×3 | `+1{p} for each equipment defending it` | a flat `self: 1` |
| Overblast ×3 | `+1{p} for each time you've boosted this combat chain` | a flat `self: 1` |
| Salt the Wound | `+1{p} for each attack that has hit this combat chain` | a flat `self: 1` |
| Big Blue Sky | `+1{d} for each blue card you've pitched this turn` | a `defBuff` op that only LOGS |

**WRONG IN BOTH DIRECTIONS AT ONCE, WHICH IS WHY NO TOOL HERE COULD SEE IT.**
At a count of 0 the engine grants a point the card does not; at 2 or more it
grants less than printed — the direction the one-sided sweep is built not to
look in — and all eight records read `tier: full`, so coverage is blind too.
**The two readings AGREE at a count of exactly 1**, so a fixture at one count
sees nothing and the pair either side is what bites (v3.92, v3.99).

**AND THE TWO OPS ALREADY BUILT FOR THE SHAPE HAD ZERO POOL EMITTERS.**
`perEquipDef` and `perBoost` were anchored on *"gains +X{p}, **WHERE X IS THE
NUMBER OF** …"* and **no record prints that** — measured over 797, the printed
form is *"+N{p} **FOR EACH** …"* on every one. Two carefully-reasoned fire sites
that had never once run: dead rules code that reads like a rule (v4.11). And
v4.20's argument about `piercing` (*"Fender Bender's is +N for EACH equipment"*)
was a comparison drawn against a reader with no card.

**THE DRILL THAT PINNED `perBoost` WROTE THE STALE WORDING OUT BY HAND** —
v3.00's editorial drift in its sharpest form yet: the fixture WAS the old text,
so it stayed green against a wording the database had stopped printing. It is
driven off the real record now, and it **moved** to `test/foreach.test.js`,
because `parser.test.js` takes no database by design — which is exactly why the
claim could only ever be made by typing the text out.

**AN UNKNOWN COUNTABLE REFUSES, and that is the load-bearing half rather than
caution: falling through IS the bug.** A countable the engine cannot count,
read as a flat +N, is the defect itself (v2.29).

**IT IS KEYED BY THE PRINTED SYMBOL, AND `{d}` IS A SEPARATE TABLE.** An op
lands on the resolving attack's POWER; a `{d}` countable moves what a card is
worth at the WALL — `defendValue`'s number, on a card that may never be on the
chain (Big Blue Sky is a Defense Reaction). One flat table would fire a `{d}`
countable as a power pump the day somebody added one. `PER_COUNT["{d}"]` is
pinned EMPTY with that reason (v4.33's `multi` rule); `fx.defSelf.per` carries
it and `effects.defPerCount` counts it.

**THE KEYS ARE THE LEVELLED SPELLING** (v3.71) — `SYNONYMS` rewrites *"you've"*
to *"you have"* and a pip-leading *"gains"/"has"* to *"gets"* before
`classifyClause` sees a word, so a key spelling the printed contraction matches
nothing and looks exactly like a pattern that is simply wrong.

**`parser.chainHits` IS `dracLinks`' SIBLING AND ONE PRINTED WORD SEPARATES
THEM.** A Draconic LINK exists whether or not it connected; this asks about a
**HIT**, so CR 7.5.5 makes `dmg > 0` the test — `linkPayload` pushes an attack's
link UNCONDITIONALLY at `dmg: total`, so a swing blocked to nothing is on the
strip at zero. The strip carries ARCANE entries too (v4.39), which is why the
kind is tested. The asking attack is not yet on it (v3.99), which is what *"have
hit"* says.

**BIG BLUE SKY'S CLAUSE WAS A RECORDED REFUSAL BEING CLAIMED ANYWAY.**
`parser.js` has listed it as deliberately unread since v3.24 while the loose
`defBuff` matcher took it into an op `runOps` only LOGS — so `tier: full`, the
feed said *"+1 defense to the wall"*, and **no number moved on either board**.
It needed no machinery: `defendValue` has been the one reader of what a defender
is worth since v3.23 and `defSide` is already the CONTROLLER, so the pitch zone
is right there (v3.58, v3.73). Blue is **pitch 3**, read off the printed value,
because the colour is not a field.

**AND THE CENSUS v3.99 RAN BY HAND IS STANDING NOW** — the third this project
had run once (v4.42 promoted two others), and in the direction that hand-run
missed: **an op with a fire site and NO emitter**. Both halves pinned (v4.17).

Measured: **8 records' ops move, 7 more gain a `chargeCost`, 0 tiers move**
(392 / 13 / 0 unchanged — v4.18's point, and `pool-deck-complete` intact
because the multiplier was BUILT rather than the clause refused); **my own scan
found a NINTH for-each record** and corrected a pin written from memory (v4.09);
the ladder at three seeds is **byte-identical on eleven of fifteen heroes**,
four inside the band, Dash consistently +1 but with overlapping intervals, so
NOISE by the standing rule (v4.40); **26 sabotages, 26 bite.**

### THE SAME DEFECT ONE READER OVER — THE CHARGE COST (v4.48)

**Sixteen pool records print an additional-cost charge. NINE say *"your HERO'S
soul"* and SEVEN say *"your soul"*, and `fx.chargeCost`'s anchor required the
word "hero" — so the seven read NOTHING.** v3.36's rule verbatim (the database
prints both spellings at once), and **v4.41 had already taught `onChargeSoul`
both and left this reader on one**: v3.53's *a fix for one matcher is not a fix
for the shape*, v4.21's *fix the family*.

**SIX OF THE SEVEN ARE LIVE, `tier: full`, WITH A RIDER THAT COULD NEVER FIRE.**
Beaming Bravado ×3 prints *"if a **YELLOW** card is charged this way, this gets
+1{p}"* and Light the Way ×3 *"when this hits, if a yellow card was charged this
way, this gets **GO AGAIN**"* — both parse, both gated on a charge that never
happened, so the +1 and an ACTION POINT (CR 5.3.5) were unreachable. All six are
**Boltyn's**. Driven: declined → 3 power, a YELLOW → **4**, a RED → 3 with *"the
card charged this way wasn't the right colour"* — and the RED row is the one
that bites, because a colour-blind reader passes the first two perfectly.

**`multi` WAS PINNED EMPTY AT v4.33 AND THIS IS THE DAY IT MOVED.** The widening
brought V of the Vanguard in, the pool's only `multi` record. **The decision is
to offer ONE charge and say so** — weaker than printed, visible (its payload
clause still reads `skip`), recorded as `charged-this-way-count` with a probe
that goes red the day the count is built. Charging more than once silently is
the other direction.

**AND THE OFFER'S FEED LINE NAMED ONE SEAT AND AGREED WITH THE OTHER** — seat 0
is literally named *"You"* (v2.83), so it read *"You may put a card from hand
into **their** hero's soul"* on all 16 records. `game.sp` (v4.22) existed for
exactly this and inflects the NAME rather than replacing it with "your".

**BOLTYN IS BYTE-IDENTICAL ON THE LADDER, AND THAT IS THE POLICY.**
`sparring.act` DECLINES the charge (v4.33's recorded decision), so the six
newly-reachable records are offered and refused — a number about the POLICY
rather than the route (v4.24, v4.29, v4.41).

### THE LAST ONE-BOARD ROUTE, AND A `{t}` NOBODY CHARGED (v4.47)

`judge.legal`'s arena branch read `allyAttack`/`auraAttackOf` and refused
everything else — *"X prints no attack to activate"* — so at the table an
Item or an Aura printing `Action -` / `Instant - <cost>:` **could not be
activated at all**, while the trainer has had the route since v2.35.
**v3.01's shape, and the LAST member of that family**: v3.04's seventeen
dead equipment abilities, v3.39's hero branch, v3.44's ally attack,
v3.84's aura attack, and this.

**MEASURED over the pinned pool: ELEVEN arena records print an activation
line and SEVEN have one `parseHeroPower` reads** — Concealed Object (Lyath
×2), Energy Potion (Dorinthea, Fai), Timesnap Potion (Gravy Bones) and
Gravy Bones' whole treasure economy (Gold, Silver, Copper, Diamond). Four
decked, three tokens with no creator yet. **Both halves are pinned** — the
seven that read and the four that refuse — because pinning the readers
alone cannot see a name leaving the list (v4.29).

**`build.boardPow` IS THE SHARED READER, AND IT IS THE THIRD POWCARD
BUILDER.** The other two comment blocks have named it *by name* since
v3.79 — *"there are three (hero, here, and `boardPow`)"* — while it sat
inside `Battle` as a React closure. So v3.63's rule (add a flag to one
builder, grep the others) was a grep across two files, **one of which no
drill could reach, and it had already cost the cost flags**: `equipPiece`
stamps five and this stamped NONE.

**THREE OF THE FIVE GENERALISE AND TWO WOULD BE WRONG RATHER THAN LATENT.**
`execute` takes the soul cost out of `sd.soul`, the discard out of
`sd.hand` and the named permanent off the board — none of which is a fact
about GEAR — so those three are stamped as guards. `_selfBanish` carries
`_banishGear` and `_flipUp` carries `_flipGear`, and **both `execute` and
`abCostWhy` resolve those uids against `sd.gear`**, so an arena permanent
stamped with either has its ability refused forever or banishes nothing at
all. **Half-building a cost is worse than the honest gap** (v3.23), so
they are left off and a drill fails the day a pool record prints one.

**THE LEGALITIES ARE THE GEAR BRANCH'S, OUT OF THE SAME BODIES** —
`abCostWhy` (v3.99), `activateIfOk`, `abWindow`, `rxTargetWhy` and
`effCost` with the game's half (v3.80). **`abCostWhy`'s call count is a PIN
and went 2 → 3**, so a fourth activation route is a deliberate edit in both
places.

**AND BUILDING THE ROUTE EXPOSED A COST NOBODY CHARGED, ON EITHER BOARD.**

> *"**Instant - {t}:** Target attack gets +1{p}."* — CONCEALED OBJECT,
> Lyath's, ×2

Driven three times on one turn it queued **+1, +2, +3** for free —
unbounded, STRONGER than printed, and `tier: full` throughout because the
clause IS read, so coverage is blind and the one-sided sweep looks the
other way. **v4.46's own defect one zone over, found the same way**: make
the cost legible, then drive it.

**MEASURED: exactly ONE readable arena record prints a `{t}`, and it is the
only one of the seven that does NOT print "destroy this"** — which is why
nothing else limited it; the other six are spent by their own cost.

**THE RECORD IS `spent` ON THE ENTRY, NEVER `weaponUsed`** (v2.46's
Sledge/Scorpio split, one zone in). A tap is a STATE only the controller's
own untap step lifts (CR 4.4.3d) and judge's step (d) already clears it;
`weaponUsed` comes back at every turn boundary for both seats. **The drill
drives a whole turn cycle from BOTH seats**, because that is the only thing
that can tell the two records apart. And it **SAYS SO** — the line names
the permanent, names the seat through `sv`, and names **CR 4.4.3d** rather
than a turn number, because *"until your untap step"* is what a player
plans around.

**`judge.boardAbilityOf` IS `boardAttackOf`'s SIBLING**, so the arena tile
offers it while reading no card text (v3.84's contract) — and without it
the tile v4.45 had just given a handler still had no caller for any of the
seven, which is **v3.50's sentence for the sixth time**. An ability carries
no attack-target, so it sends the bare action; v4.45's own census learned
that exemption as an **allow-list with both halves asserted**.

**THE POLICY DECLINES, AND THAT IS A STATED CHOICE WITH A REASON.**
`sparring.act` never activates one, so the route reads ZERO on the ladder
— v4.24's standing rule, because six of the seven pay with the PERMANENT
and whether a Gold is worth a card is a judgement about card text
`sparring.js` reads none of. v4.38 measured the cost of letting this policy
make a timing judgement it cannot: three heroes went 22 → 4, 15 → 2, 16 →
3. So the zero is about the POLICY (v4.41, v4.33, v4.29) and the route is
DRIVEN instead. **The `tap` counter still learns the third spelling**,
because a counter that cannot see its own event is the defect v4.46
rewrote that block to remove.

**THREE DRILLS WERE GREPPING A RULE THAT MOVED** (v3.22, v3.28, v3.94 —
fourth outing): two grepped `index.html` for `boardPow` and now DRIVE
`build.boardPow`, which is driving the trainer's own reader because the
trainer's `boardPow` **is** it. And **`parseHeroPower` LEFT `keycensus`'s
trainer-only set** — its one caller there was `boardPow`, so the bridge
alias became a global nothing calls (v3.77, v4.11, v4.33) and is deleted.
**A name leaving a census is as deliberate an edit as one arriving**
(v4.12).

**THE POOL IS THE WRONG ORACLE FOR WHAT A BUILDER BUILDS.** The extraction
was measured against the old body over the whole pool and reported **TEN
differences** — every one a hero or an Equipment record, which can never be
a board entry. Restricted to what `boardPow` can be handed
(`destination === "arena"`, non-ally): **7 records, 0 differing.** v4.32's
lesson one builder over, and the first draft asked the wrong set exactly as
that version's did.

Measured: the ledger record is **CLOSED** with its probe turned round
(31 → 32 records, 12 → 13 stated, 7 → 6 open, 12 → 13 closed); **no pool
record's parse or tier moves** (392 / 13 / 0); **the ladder is
BYTE-IDENTICAL at three seeds on both sides**, run rather than reasoned
about (v4.43). **29 sabotages, 29 bite — and FIVE were my own fixtures
first**: two window guards sharing a state where one was unreachable behind
the other (v3.62, v4.34), an ally fixture whose payload `classifyClause`
refuses anyway so the `kind` guard was never the thing refusing, a source
scan that **`if(false && …)` walks straight through** (v4.00, verbatim — so
the scan refuses that shape by name and its reach is STATED), and a revert
anchor `equipPiece` prints identically (v4.36).

### `npm run eight` — READ A GAME, DON'T COUNT IT (v4.46)

```
npm run eight                    # eight entrants, Bo1, 7 ties, ~2 min
node tools/cup8.js --name "X"    # a different draw, reproducibly
node tools/cup8.js --full        # every timeline row beside the call
```

`npm run play` is a LADDER and answers which hero wins most. `npm run cup`
is a sixteen-seat bracket with an earned seeding and escalating formats,
and answers a MATCHUP. This is the shortest tie there is and it exists to
be **READ** — and reading seven games found **four defects, three of them
invisible to every other tool here.**

**BEST OF ONE IS A TEST OF VARIANCE, AND THE REPORT PRINTS THAT.** This
project's own measurement: a 92% favourite loses a single game about once
in twelve, and the chair is worth about 2:1 in a close matchup. So nothing
this instrument produces is evidence about a deck, which is the claim a
bracket most invites and the one it cannot support.

**THE TWO VOICES ARE READERS, NOT AUTHORS** — `test/cup8.test.js`, and it
is a drilled contract because a commentator that narrates reads exactly
like one that reports (v4.27's `failstates.js` counting a keyword named in
a comment, wearing a headset). **Tally** gets ONE timeline row and may say
its feed lines and a life total reachable from the row before; **Ledger**
may add a reason the row carries — the swing, a route it fired, its CR
step. The drills are **synthetic** (v3.73), because every real row's
numbers are consistent with the game and an invented one would be
indistinguishable: a row at 20-20 whose lines carry no digit is what tells
a reader from an author.

**ONE DRIVE LOOP.** `selfplay.play` records a timeline **opt-in** (v3.58)
rather than the caller re-driving the game — a second loop in a tool is the
no-mirror rule broken where nothing watches it (v4.25) — and per-row route
kinds come off the event list's own LENGTH rather than by re-matching the
patterns, for the identical reason.

### A COUNTER THAT MEASURED THE OPPOSITE OF ITS FEATURE (v4.46)

**`tap` read `/tapped|taps/i` and fired 335 times in 15 games. Every single
one was `"(d) <name> untaps."`** — the end-phase step that announces itself
unconditionally every turn, in which **"un-TAPS" contains "taps"**. Not one
was a tap.

v3.81 records a counter that spelled the wrong word and reported ZERO. This
is that defect **with the sign flipped**, in the block where a number means
a FEATURE FIRED (v4.17): not a silence, a confident 335.

**`ally` WAS THE SAME SHAPE — 350 firings, 335 of them `"(a) Allies
recover."`**, plus three for a card NAMED **Rally** the Coast Guard, which
is v2.44's *"Reaction" contains "action"* and v4.25's *"Lightning Fusion"
falls back to "lightning"* — third outing, in an instrument. **95.7%
noise.**

**AND THE ROUTE ITS OWN HEADER NAMED HAD NEVER BEEN MEASURED.** An ally
ATTACK — v3.44's whole build — prints *"\<hero\> **sends** \<Ally\> — N
power on the chain"*, in which the word "ally" does not appear:
`from === "ally"` selects the VERB and nothing else. It fires **15 times in
15 games** and read zero for as long as the counter existed. **Two events
are two records** (v3.40), so `ally` is the deploy and `allyatk` the
attack.

> `ally` 350 → **12** · `allyatk` **0 → 15** · `tap` 335 → **10**

**THE END PHASE ANNOUNCES EVERY STEP BY NAME, INCLUDING THE ONES THAT DO
NOTHING** — deliberately (judge.js: *"a step that announces itself and does
nothing is worse than one that is missing"*). That is right for the FEED
and it means **the feed is full of the words a route counter wants**. Spell
the EVENT, never the word.

### A COST CHARGED IN TOTAL SILENCE (v4.46)

Aimed properly, `tap` had nothing to aim at: **zero** feed lines in 15
games mentioned a tap other than that announcement — while `heroTapped` was
true across **83 states of one Bravo game**. The only line the mechanic
ever produced was the REFUSAL (*"\<name\> is already tapped"*), so a player
learned their hero was tapped **by being refused a play**.

**IN A TRAINING SIM THE FEED IS THE LESSON** (v3.60, v4.24). The tap is not
cosmetic: `heroTapped` is a STATE only the controller's own untap step lifts
(CR 4.4.3d), so it is a cost still being paid on the opponent's turn — and
the board was announcing the UNTAP unconditionally while staying silent
about the half that costs something.

**AND THE ANNOUNCEMENT IS WHAT FOUND THE NEXT ONE, INSIDE A MINUTE.** That
is the whole argument for making a mechanic legible before trusting it.

### `from === "hero"` IS NOT "THE HERO ACTED" (v4.46)

The first driven game printed **"Compass of Sunken Depths — ability: Gravy
Bones taps to pay"**. An *equipment* ability, tapping the hero.

`judge.js`'s own comment calls that route **"THE ABILITY ROUTE (v3.04)"**
and commits every non-weapon equipment ability down it — so the branch
fired for a Compass and then asked whether the **HERO's** printed line
contains `{t}`. **Two different cards, one route name, and the wrong one
answering.**

**MEASURED: 35 of 41 hero taps were an equipment ability tapping the hero
for a cost it never printed.** Three of fifteen heroes print one (Bravo,
Gravy Bones, Lyath — v3.48's count), and `heroTapped` blocks a later `{t}`,
so **Gravy Bones activating a Compass locked himself out of his own hero
ability for the turn.**

**WEAKER THAN PRINTED**, the direction the one-sided sweep is built not to
look in — and the clause was READ throughout, so coverage is blind too.
**`uid === "hpow"` is the discriminator and the powCard's own text cannot
be**: `build.js` strips the cost prefix off the ability, which is exactly
why the line reads the hero record instead.

Driven at the same pairing, seed and chair — the one tie where BOTH heroes
print `{t}`: **turn 37 → 23, 565 actions → 375, life -2 v 1 → -4 v 7**,
same winner. **41 hero taps → 7**, every one genuine. The ladder at three
seeds both sides is NOISE on all three heroes (v4.40), which is the honest
read for a defect that cost a once-per-turn ability only sometimes.

### A PROMPT'S RESULT CALLED THE READER'S OPPONENT "You" (v4.46)

`applyPrompt` built its subject as `side === 0 ? "You" : "The opponent"`,
and every line it puts in `out.msgs` goes **straight into the feed** —
`effects.js` does `r.msgs.forEach(m => { n = L(n, m); })`. **v2.83's rule is
exactly that split**: a `say(...)` reaches a feed BOTH seats read, so it
names the seat; only a `return "reason"` speaks in the second person.

**MEASURED: 55 feed lines over 15 games** opened with a hardcoded seat name
while both seats were named after heroes — half calling the reader's
opponent "You", half calling a named hero "The opponent". **It is v4.15's
own defect one variable over**: that version found 86 *"You soaks"* lines
and built `svName` to fix the VERB, which it did — against a name that was
wrong. **55 → 0.**

**THE FALLBACK IS THE TRAINER'S AND COSTS NOTHING THERE.** `index.html`
names seat 0 literally "You", so those lines are byte-identical; seat 1
stops being called "The opponent" when it has a name, which is v3.46's
direction. `test/promptvoice.test.js` drives **both** (v3.98) — a named
seat must be named AND a seat genuinely called "You" must still read in the
second person, or the fix is a regression wearing a fix's clothes.

**THE DEBT LEDGER COVERS `effects.js` ONLY.** `test/judge.test.js` pins 46
second-person literals there and `prompts.js` was never in it — which is
how six message sites shared one hardcoded subject for as long as they did.

### AND THE HARNESS HAD THE SHAPE IT WAS BUILT TO FIND (v4.46)

`cup8`'s report built its `flagged` set from `v.i` on the judges' rows —
**and those rows carried no `i`**, so the set could never be non-empty:
v4.11's *a guard that cannot express a bug*, in the instrument looking for
exactly that. Findings carry the row index now, **omitted entirely when no
timeline was asked for**, because a field that is always 0 reads as an
answer (v2.83's frozen `mode`). Verified by making the judge speak on
purpose and checking the finding landed on the right row.

**AND A NAME TAKEN FROM A NEIGHBOURING BLOCK THREW FROM INSIDE A REDUCER.**
The tap announcement's first draft used `srcName`, not in scope there —
v4.09 verbatim, caught because it was DRIVEN. One new drill also failed
against a correct engine by checking the wrong half of its own fixture: the
card prefix is `"Bravo — hero power"` and the seat is
`"Bravo, Flattering Showman"`.

**THE BIGGEST SWING IN EVERY GAME LANDS ON A `pass`, AND THAT IS
CR-CORRECT.** Damage lands on ENTERING the damage step (CR 7.5) and the
step is entered by both seats passing over the reaction window, so the
action that spends the life is a pass rather than the attack. The booth says
so once — a reader who is not told reads it as a bug in the log. And
**overkill makes a life display ambiguous**: `[-4, 4].join("-")` renders
`"-4-4"`, which parses as 4 against 4 with a stray sign, so it prints
`a v b`.

### AN ENTRY IS NOT A SPEC, AND THE TABLE SENT THE WRONG ONE (v4.45)

> *"If a player plays, activates, or triggers an attack or attack-layer, the
> player **MUST** declare an attackable object controlled by an opponent as
> the attack-target."* — CR 1.4.5

`judge.reduce` has declared, validated and resolved attack-targets since
v2.45 and `judge.targets` has answered the list for as long. **Nothing ever
asked whether the board a PLAYER uses can say one.**

**TWO SHAPES FOR ONE FACT.** `targets()` answers **ENTRIES** — a card
object carrying `_target` and `_life`, because a rail and a prompt sheet
both render a card frame. An **ACTION** carries a **SPEC**: `"hero"`, or an
ally's UID. The table sent the entry, `targetOf` answered `null`, and
`legal` refused — so the moment the opposing board held **one living ally**
no attack could be played at all. **A hard sev-3 BLOCK, not a wrong
target**: Gravy Bones decks six allies, and deploying one froze his
opponent's whole hand with a refusal and no way forward.

**`judge.targetSpec` IS THE ONE READER** of that conversion, because three
more routes were each getting it wrong in their own way — and a drill pins
that **no `target:` in the table is built any other way**, both spellings
(`playAct` ASSIGNS `a.target =`, `actAct` uses a KEY), which is what the
first draft of that census missed.

**THE WEAPON SWING CANNOT BE GATED ON `isAttack`.** A weapon's type line
carries no "Attack" (v3.43) and CR 1.4.5 names an attack-**LAYER**, which an
activated weapon attack is. Gated that way the swing silently discards the
rail's selection and goes at the hero.

**AND THE ARENA ROW'S ONLY HANDLER WAS THE ZOOM.** `judge.doActivate` has
had the board-attack route since **v3.44** for allies and **v3.84** for
auras, and this row opened the card. Measured over the pinned pool: **10
attacking allies** plus the four ward auras Cosmo turns into weapons, which
is **Enigma's entire engine** — so at the table nothing could attack out of
the arena at all. v3.50's sentence at the UI layer: *a feature with no
caller looks exactly like a feature that works, until you count.* Fifth
place that sentence has landed, and the first where the missing caller is a
tap rather than a policy.

**THE RAIL'S LABEL HAD THE SAME BUG AS THE ACTION.** It read `t.kind`,
which an entry keeps at `t._target.kind` — `undefined`, so **both buttons
read "ally"**, the hero included. The one place a player looks to tell the
choices apart could not, and two Swabbies were two identical buttons; an
ally is NAMED with its life now.

**AND `npm run play` COULD NEVER HAVE FOUND ANY OF IT.**
`sparring.targetFor` answers `kill.uid` or `"hero"` — the CORRECT shape — so
210 games a version cannot reach a defect that needs a human UI on one side.
A real limit of that instrument, recorded the way v4.31 recorded mirrors and
**pinned by a drill** that fails if the policy's shape ever changes. The
ladder is byte-identical here and that is the honest read rather than a
clean bill.

**THE FIFTH DEFECT IS AN ENGINE BUILD, SO IT IS RECORDED RATHER THAN
HALF-WIRED.** `judge.legal`'s arena branch reads `allyAttack`/`auraAttackOf`
and refuses everything else, so an arena permanent's activated **ABILITY**
cannot be activated at the table — measured, **eleven pool records print one
and SEVEN have a line `parseHeroPower` reads**: Concealed Object, Energy
Potion, Timesnap Potion and Gravy Bones' whole treasure economy (Gold,
Silver, Copper, Diamond). The trainer built `boardPow` at v2.35 as UI, so
judge has no branch at all — v3.01's shape, and the last of that family
still standing. `arena-ability-no-table-route` carries it with a driven
probe that goes RED the day the branch arrives (v4.02).

> **BUILT AT v4.47, and the probe went RED the moment the branch landed** —
> which is exactly what an `open` record is for. `build.boardPow` is the
> shared reader and the record is `arena-ability-routed-at-the-table`,
> closed, with the probe turned round. **And building it exposed a cost
> nobody charged on EITHER board**: Concealed Object's printed `{t}`. See
> "THE LAST ONE-BOARD ROUTE, AND A `{t}` NOBODY CHARGED".

### AN ALLOCATOR — THE POOL'S LAST UNBUILT DECK CARD (v4.44)

> *"Distribute up to four +1{p} counters among any number of weapons you
> control. At the beginning of your end phase, remove all +1{p} counters
> from weapons you control."* — GLISTEN, Boltyn's list ×2

**THE ONE `tools/approx.js` RECORD WHOSE BLOCKER WAS NAMED CORRECTLY.**
Every other departure from that standing list corrected the record's own
stated reason by ASKING THE ENGINE — Danger Digits' fiction (v4.38),
Banneret's trigger and delay (v4.41), the Hood's one parser sentence
(v4.43). This one needed exactly what the note said: an **ALLOCATOR**,
where the player spreads N counters over M permanents and every
distribution is legal. **`pick` chooses a SET and a set cannot say "two of
these on that one"** — read as a single target the card concentrates four
counters on one weapon where the printed line permits 2/2.

**THE POOL PROVES THE NUMBER IS READ**: four / three / two across the three
pitches, so no synthetic is needed to tell a read number from a hardcoded
one. Second time the pool has settled that on its own (v3.89's Shred at
-4/-3/-2).

**THE SUBJECT IS A TYPE, AND `pickSubject` HAD NO WORD FOR IT.** The closed
vocabulary knew `sword`, `dagger` and `ally` and not the type above them.
Read off **`ty`, never `tt`** (v2.39) — measured over 796 records the two
readings claim the same 16 today, so it moves nothing and is right the day
`type_text` carries a stray word, which it already does on five database
records.

**AND A BARE "card" SUBJECT REFUSES, IN ALL THREE COUNTER READERS.** An
empty filter over the board AND the gear claims **every permanent its
controller holds** — v3.53's sev-3 (*an unknown key that falls through
admits every card*). `ctrSubject` is the one body all three share, which is
v4.21's rule: **fix the family, not the two members you found.** Measured:
no pool record needs an unrestricted counter target.

### A DELAYED TRIGGER'S SUBJECT IS A SET, NOT THE CARDS IT TOUCHED (v4.44)

Sharpen's wipe (v3.66) marks the PIECE, because the card says *"remove all
+1{p} counters from **it**"*. Glisten names *"weapons you control"*
**evaluated when the trigger fires** — so a weapon equipped afterwards is
inside it and a counter Glisten never placed comes off. Neither reading
can be derived from the other, so `sd.ctrEnd` is a genuinely new record:
symmetry ledger **51 → 52**, `WIRE_V` **9 → 10**.

It **ACCUMULATES** (two printed sentences are two triggers), it fires at
the **controller's own** end phase as step (4a2) — before the generic
sweep, per that function's own specific-readers-first order — and it is
**CONSUMED**. Left standing it wipes every end phase for the rest of the
game: a one-turn drawback turned into a permanent ban on holding a
counter, which is the trap the sharpen stamp's own clear names one step up.

**THE SCOPE AND THE KIND COME OFF THE CARD**, so the step names neither:
`spec.filter` is what `pickSubject` read and `spec.kind` is the closed
`CTR_KINDS` answer (v3.55).

### AN ALLOCATION HAS NO PRICE, SO THE POLICY TAKES IT ALL (v4.44)

v4.24's standing rule is to **DECLINE** a price this policy cannot weigh.
An allocation has none — the card is already paid for — so v4.23's
reprieve governs instead, and **the premise is a DRILL rather than a
sentence**: measured over 797 records, nine cards read a `+1{p}` counter
and **not one spends it as a cost.** The only two that REMOVE any are
idle-wipe schedules (Dawnblade's own and Glisten's), which take them
whether they were placed or not. So placing fewer is strictly dominated —
and `autoAnswer`'s fallthrough, `promptConfirm`, would have placed **NONE**,
leaving the whole route with no caller (v3.50, six outings).

**WHERE THEY GO IS PRINTED NUMBERS AND A TOTAL ORDER.** A counter is spent
by a SWING, so they concentrate on the highest printed power with ties
broken on uid — a ranking that leaves ties unbroken is a desync waiting for
two equal permanents (v2.46). Spreading them instead is a judgement about a
board this policy cannot read.

**AND THE FORCED PATH IS THE ONE BOLTYN FACES**: `defaultPicks` equips him
one weapon, so the spread sits BELOW `ctrPut`'s single-candidate fast path
and no sheet opens in a driven game at all.

### THE PROMPT SHEET IS ONE BODY, AND THE TABLE HAD NONE (v4.44)

Found while adding a SIXTH prompt variant, which would have been
unanswerable there in exactly the same way. **Measured: the word "prompt"
did not appear once in `TableBoard`** — and `judge.legal` freezes the game
for BOTH seats while one is live, refusing every action but the ones that
answer it. So a card that asked its controller a question was a **hard
livelock** on the board this project calls CR-exact. `judge.js`'s own
comment says why that is a missing RULE rather than a missing screen:

> *"several cards defer their whole payload into the answer — `arcaneHit`
> rides the damage out on a soak, a printed 'unless they pay' hangs its
> consequence off a toll."*

**v3.01's SHAPE AT THE SCALE OF A WHOLE INTERACTION LAYER**, and this file
stated the opposite since v2.78: a doc claim is a test with no assertion
(v3.41).

`PromptSheet` is **props-only**, like `ArmorGrid` and `PeekDock` (v2.50) —
the two boards speak different state vocabularies and the sheet needs
neither. It renders for **BOTH** seats, because a table where you cannot
see what your opponent is being asked is a table that has silently
stopped, with its controls inert unless the sheet is yours (which is what
`judge.legal` already enforces — a dead control reads as a broken screen
rather than as a rule, v2.83). The table's answers each travel as an
ACTION, because the sheet lives in the sequenced state.

**AND THE COLLISION GUARD CAUGHT THE FIRST DRAFT.** It declared a local
`seat`, which this file names by name: `priority.js` exports a `seat`
helper meaning *"seat a game"*, so a local one meaning *"which chair is
this client in"* is the same-name-different-meaning trap. Renamed
`viewer`, exactly as v2.25 renamed `tapTwice`'s `act`.

**A SOURCE SCAN CANNOT TELL A LIVE RENDER FROM A DEAD ONE** (v4.00,
verbatim: `if(false && …)` keeps the name intact), so the count drill
refuses that one shape by name and the reach of the scan is STATED. What
carries the real property is the driven census beside it: **every action
`judge.PROMPT_ACTIONS` accepts, the table can send** — v3.35's
`PENDING_KINDS` one field over.

### TWO CENSUSES WERE READING THE DOCUMENTATION (v4.44)

**`test/speccensus.test.js` scanned RAW source, comments included.** That
is v4.27's own defect — `failstates.js` counting a keyword named in a
comment — inside a drill, and within two versions of the drill being
written it cost that file's sharpest claim: `ANSWER_READS` held
**`optional`** on the strength of two comments using the ordinary English
word, and `applyPrompt` reads no such field. **A member that is in the set
for a comment's sake can never LEAVE it**, so v3.53's *consumer that
stopped obeying its spec* was unwatchable for that field.

**MEASURED BOTH WAYS BEFORE CHANGING IT** (v3.33): the file scan and
`buildPrompt`'s are UNCHANGED — all 35 fields are named in CODE, with the
body going 21,830 chars to 5,546 — so both clean results get strictly
stronger and only `applyPrompt`'s set moves, losing exactly the two
comment-only members. **The stripper's control goes THROUGH the census**
(v4.32): the phrase is built by concatenation, because written as a
literal it appears in this file rather than in the one being scanned.

**AND THE ROUTE CENSUS WAS AIMED AT TWO OF THREE NAMING CONVENTIONS.**
`test/tourney.test.js` reads event kinds off `events.push(["…"` and its
pattern was `[A-Z-]+|[a-z]+`, so a **camelCase** counter was invisible to
the whole partition and could have printed nowhere while the census looked
complete — the exact defect v4.17 built it to stop. Widened after measuring
that the unrestricted form finds nothing further, and `ctrWipe` is the name
that exercises it.

**THE ROUTE COUNTER IS THE FAMILY, AND IT IS NAMED FOR IT.** `powctr`
counts the PLACEMENT line, which names the permanent TAKING the counter and
not the source — so it also counts Astral Etchings and Spectral
Manifestations putting them on auras. Calling it `glisten` would have been
a number about one card standing on a line four cards print (v4.25's shape,
one counter over). **48 placements and 29 wipes in 210 games.**

Measured: **exactly 1 record moves, `none` → `full`** (391 → 392 full,
**1 → 0 none** — every deck card in the pool now reads something, so the
ledger record is `closed` and its probe is TURNED ROUND); the ladder move
is **NOISE at three seeds on both sides** (Boltyn 5·7·7 → 5·8·6, identical
mean; twelve heroes byte-identical); **28 sabotages, 28 bite.**

**AND FIVE OF THE FIRST PASS CAME BACK SILENT FOR REASONS THAT WERE ALL
MINE.** Three fixtures could not express their bug (v3.62): the wipe's
subject guard needed a NON-weapon holding a counter, the take-back needed
driving through `reduce` rather than through `prompts.js` (v3.20), and the
accumulation needed **two** weapons, because with one the `ctrPut` fast
path runs and `applyAnswer` is never reached. A fourth was the render
count above. **And the fifth was a pin named from MEMORY**: the
single-target `ctrPut` set is Astral Etchings, Edict of Steel and
**Re-Charge!**, not Uphold Tradition — whose put sits inside a cloaked
instant ability and is read off the powCard. v4.09, verbatim: check your
own fixture by ASKING rather than by remembering.

### THE COST HALF WAS NEVER THE BLOCKER (v4.43)

> *"**Instant** - Destroy this: Shuffle any number of cards from your hand
> into your deck, then draw that many cards."*
> — HOPE MERCHANT'S HOOD, SFA004, in Dash's and Fai's lists

**THE CHEAPEST DIAGNOSTIC IN THIS PROJECT, RUN BACKWARDS.** v3.79's rule is
*a card at `none` whose payload parses is a COST or a TRIGGER*; the sharper
form is to hand the SAME printed line a payload that HAS a reader:

| handed | `parseHeroPower` answers |
|---|---|
| `Instant - Destroy this: Draw a card.` | `{cost:0, sd:true, kind:"instant"}` |
| the Hood's real line | **`null`** |

Identical cost, prefix and window — so the destroy, the instant speed and
the powCard were **every one of them waiting on one sentence**, and
`build.js` built the piece no powCard at all. **v3.47's shape, SIXTH
outing: reading the payload is what creates the route.**

**AND `tools/approx.js` WAS WRONG ABOUT WHY IT WAS THERE.** The record named
the blocker as *"a ZONE MOVE (deck manipulation) — machinery `prompts.js`
does not have"*, and `moveCards` has routed a pick to the deck since the
module was written. **A recorded reason is only as good as the day it was
measured** (v3.69) — the way to check one is to ASK the engine, which is how
all three of that record's departures happened (v4.38, v4.41, this). It is
`unbuilt-one` now, and **Glisten is the one whose blocker was named
correctly**: an ALLOCATOR, a sixth prompt variant that apportions rather
than selects. **BUILT AT v4.44, and the record is `pool-deck-complete`** —
every deck card in the pool reads something, so the probe is turned round
and a card arriving at `none` is a regression.

**IT IS ONE PICK CARRYING A COUPLING, NOT THREE OPS.** *"That many"* names
the cards the player just chose, so the count is the ANSWER's own size;
three ops would need `runOps` to thread *"how many did the last one move"*
between them, which is state no op carries (v3.71, v3.88). `shuffleDraw`
rides on the spec and `applyAnswer` reads `r.picked.length` — what that
field was added for (v3.41).

**THE ORDER IS THE CARD.** `applyPrompt` puts the chosen cards at the FRONT
of the deck, so with the shuffle dropped the controller draws back exactly
what they put down — every zone count correct, the feed saying the cards
went back, the hand unchanged. Drawing before shuffling is the same bug the
other way. **And what went back CAN come out again**: this is a
RE-RANDOMISATION rather than a cycle, which is why the deck is shuffled with
the returned cards IN it, and it is the line-finding the card exists for.
The draw cannot be short, and that falls out rather than being guarded — N
cards were just shuffled in.

**THE POOL'S FIRST MULTI-CARD PICK**, measured: every other `pickPrompt` is
`max: 1`. `maxAll` is the printed *"any number"* and `buildPrompt` resolves
it against the CANDIDATE POOL it has already filtered — never at the queue
site, which would re-derive the same filter, and never in the parse, where
`fxParse`'s `name|pitch` memo freezes a hand size (v3.39, v3.92).
*"Any number"* includes ZERO, so `min: 0` gives the sheet its **Choose
none**, and declining does not even touch the seeded stream (v2.04).
`shuffleDraw` is the **SEVENTH field to prove v2.34's rule**, now with
v4.42's census behind it.

**THE TAIL IS A CLOSED READING, AND THAT DECIDES WHERE THE RULE SITS.** The
shape is matched wide and an unreadable tail REFUSES, which takes the clause
away from the unanchored plain-draw matcher rather than leaving it read
half-way: measured, a *"…then draw TWO cards"* variant reads as a bare
`[["draw",2]]` — the payload with the entire printed cost gone (v3.00,
v3.60). So it sits ABOVE the plain draw rather than beside its `pickPrompt`
family, and **the premise is a drill**: widening that pattern to accept
*"that many"* fails a test instead of silently eating the shuffle.
*"Any number of"* is in the ANCHOR too, because `pickSubject` answers NULL
for the phrase — stripped first it would read *"shuffle A CARD … then draw
that many"* as unbounded, inventing a bound on the one card where the bound
is the decision.

**THE ROUTE COUNTER READS ZERO, AND THAT IS ABOUT THE LOADOUT.** Measured:
the Hood prints **0 defence** and Blade Beckoner Helm prints **1**, so
`defaultPicks` takes the Helm in the head slot of BOTH lists that deck it
and the piece is never worn in a driven game. Which armour to wear is a
deck-building judgement and `defaultPicks` reads no card text by contract,
exactly as `sparring.js` does not (v4.24). A player picks it on the loadout
screen, which is the route the drills seat explicitly — and that premise is
a drill as well, so a `defaultPicks` that starts ranking by text has to
re-measure the recorded reason.

Measured: **exactly 1 record moves, `none` → `full`** (390 → 391 full,
2 → 1 none); **the ladder is byte-identical**, verified by running it on
both sides rather than reasoning about it. **17 sabotages, 16 bite** — and
the two silent ones could not express their bug (v3.62): `applyPick` strips
a same-slot pre-seed, and making `moveCards` APPEND is unobservable behind
the shuffle, which is the property itself. **And the harness hit v4.37's own
lesson a third time** — a revert guard that asserted before writing left one
sabotage in flight, so the next script's "baseline" was taken under it and
read 24/0 like a silent sabotage. Revert first, then report, and re-derive
every count taken while a sabotage was live.

### TWO CENSUSES THIS PROJECT HAD BEEN RUNNING BY HAND (v4.42)

`tools/ledger.js` does it for KEYWORDS and `tools/approx.js` for the RULES
MACHINE. Two more had only ever been run by a person, once each.

**EVERY `fx.*` FIELD THE POOL EMITS HAS A CONSUMER** —
`test/fxcensus.test.js`. `parser.js` writes about sixty fields onto a
parse and nothing asked, as a standing check, whether anything READS each
one: v3.55 at the scale of the whole parse, and the shape behind
`sd.rune` (v3.82), `sd.fatigue` (v4.26), `enterCounters` (v4.23),
`game.costTax` (v4.06) and `fx.chargeCost.multi` (v4.33). **62 emitted,
62 consumed.**

**THE INDIRECTION IS THE INTERESTING HALF.** Seven are named by no
consumer file and are read inside a `parser.js` READER the consumers call
— `playsAsInstant`, `isHandWipe`, `rustedThrough`, `idleCounterWipes`,
`gyFirstGaKw`, `auraAttackOf` — plus `quotedUnread`, read by the AUDIT,
which is that field's whole purpose (v3.41). A census stopping at *"is it
named in effects.js"* reports all seven as orphans, which is v4.00's false
POSITIVE one file over. **So the reader and its CALLERS are pinned as
pairs**: not *"something reads it"* but *"THIS function does, and a
consumer calls THIS function"* — a reader losing its last caller fails
even though the field is still read.

**A SPEC ONLY CARRIES FIELDS `prompts.js` READS** —
`test/speccensus.test.js`, and **this file states that rule in six places
with nothing enforcing it.** It has cost six defects (`arsStamp` v2.34,
`taps` v3.33, `by` v3.28, `faceUp` v3.69, `lateGa` v3.93, `spendCtr`
v4.24) and once at the CONSUMER end, where `moveFoe` was obeyed by nothing
for four versions (v3.53). **Driven over 32 deterministic legs: 35 fields
arrive and `buildPrompt` names every one.** The set is sample-dependent —
16 legs reach 32 — so the drill drives an exact named set, which works
only because the tournament is a pure function of the database and its
seeds (v4.39).

**AND I CORRECTED MY OWN BANKED NOTE.** `fx.auraWeapon` is NOT *"two
records of one fact"*: it is set on Cosmo's own parse while `auraAttackOf`
asks about the EQUIPPED piece — a different card — so the re-derivation is
required. What is true is narrower: the field holds the grant OBJECT and
one site reads its truthiness, which is the faithful reading because a
boolean would be a second encoding. **Check your own fixture by ASKING
rather than by remembering** (v4.09).

**THREE FIXTURES WERE WRONG BEFORE THE ENGINE WAS**, each a named shape:
a scan written inline in a shell string reported **62 of 62 orphaned,
`fx.ops` included**, because `"\\."` reached the regex as a literal
BACKSLASH (v3.81 — a wrong-shape scan fails by finding nothing exactly as
a real gap does); **`H.card("Cosmo")` answers a TRUTHY card with EMPTY
TEXT**, so a bare `assert.ok` passed against a blank; and bounding
`buildPrompt` at `indexOf(...) + 9000` **invented eight findings** against
a 17,519-character body — **v4.05 with the sign flipped, a bound too
NARROW inventing findings exactly as one too wide hides them.**

**9 sabotages, 9 bite.** The silent one named a spec site 32 legs never
reach (crank's own `pay` prompt, v4.24), recorded as a reach limit of the
fixture rather than as a weak drill (v3.62, v4.34) — the honest widening
is more legs, not a looser claim.

> **DISCHARGED AT v4.48, AND NOT BY ADDING LEGS.** That version corrected
> three attacks from a flat +1 to a printed multiplier, so the policy's own
> power arithmetic changed and **the same 32 deterministic legs play a
> different game** — reaching `spendCtr` and `avail`. A sample-dependent
> census moving when the ENGINE moves is the property rather than a fault,
> and the limit closed by the engine moving rather than the claim
> loosening.

### A GRANT THAT WAITS FOR A HIT IS NOT ONE THAT WAITS FOR AN ATTACK (v4.41)

> *"The next time an attack you control hits a **HERO** this turn, deal 4
> arcane damage to them."* — BURN UP // SHOCK, Briar ×2
>
> *"**Solflare** - When this is charged to your soul, the next time you hit
> this turn, gain 1{h}."* — BANNERET OF SALVATION, Boltyn

v3.34 read the first as a `buffQ` entry of zero power carrying a rider and
**wrote the argument down**: such an entry *"already waits rather than being
spent by a card it does not name"*. True of every other member of that
family **because each carries a QUALIFIER**, and false here — the clause
names no card at all, so `q` is `null`, `qualMatches` answers TRUE for
everything **by design** (v3.98), and the entry is spent by the next attack
**DECLARED**:

| | driven |
|---|---|
| swing 1, blocked to nothing | `buffQ 0` — the grant is **GONE** |
| swing 2, hits the hero | `pend.onHit []` — nothing fires |

**WEAKER THAN PRINTED** (the sweep is one-sided) and `tier: full`
throughout (the clause IS consumed) — v4.18's pair of blindnesses. It is
v3.87's standing-versus-single-shot split asked about a different axis: not
how LONG a grant lasts, but **which EVENT spends it**.

**AND THE PRINTED "A HERO" WENT WITH IT**, filed into `pend.onHit` where a
BARE trigger lives, so the 4 arcane fired off a swing at an **ALLY**. Read
off the clause now, never defaulted (v3.69) — and **both cards are named in
the drill**, because asserting the flag on one of them cannot tell a read
gate from a hardcoded one.

**SPENT WHERE IT IS READ** (v4.06), in `linkPayload`; a fully blocked swing
spends nothing (CR 7.5.5); it **accumulates**, because two copies are two
grants; and it expires in step (8) — **COUNTED by `held`** as well as
swept, or it expires only on a turn something else happens to (v4.07).

**`onChargeSoul` IS `boostBanish`'s SHAPE ONE COST OVER** (v3.56): a
schedule that fires on a card its controller never played, out of a zone
nothing else triggers from, at the single site v4.33 built. Held off
`fx.ops` or the 1{h} lands when Banneret is PLAYED (v3.07). **Both wordings
read** — v4.21's own comment quotes *"your HERO'S soul"* and the database
prints *"your soul"* today (v3.00). **Third recorded refusal discharged by
reading its own sentence**: v4.21 named what it waited on as *"the TRIGGER
and the SCHEDULE, not the payload"*, and the drill asserting the refusal
went red the day both arrived (v3.38).

**THE BOUND IS THE PRINTED WORD "hit", AND THAT IS A MEASUREMENT.** Written
to match the delay alone it swallowed a family that has its own reader: the
pool prints SEVEN *"the next time … this turn,"* clauses and **FIVE are
preventions**, so Cloud Cover ×3, Toe the Line and Throw Caution went `full`
→ `none` in one edit — v3.57, a reader that cannot read its own match must
not CONSUME the clause. **And an unknown subject still refuses**, because
anchored to the two printed wordings alone a third fell THROUGH to the
loose matchers and read as an immediate op fired on PLAY.

**THE ROUTE COUNTER READS ZERO, AND THAT IS ABOUT THE POLICY.** Measured
rather than assumed: Burn Up gets 28 feed lines and every one is at INSTANT
speed, where half 0 is refused and only Shock is legal — in the ACTION
phase **both halves are legal and `payAction` tries half 0 first**, but
v4.03 gave the reaction branch priority and v3.80 ranks a non-attack last.
Banneret's charge is **offered 14 times and taken 0**, which is v4.33's
recorded decision. Neither is fixed: which half to play is a TIMING
judgement and v4.24's standing rule is that this policy does not make one
(v4.38 measured three heroes collapsing when it was allowed to). The 0
stays a number that says something true, like v4.29's forced-exit half.

Measured: **exactly 2 records move, 389 → 390 `full`, 3 → 2 `none`**;
symmetry ledger **50 → 51**; `WIRE_V` **8 → 9**. **20 sabotages, 20 bite** —
and the one that came back silent was **my own fixture**, which built both
grants by hand and so drove the FIRE site rather than `runOps` (v3.20).
**The Boltyn scene was wrong before the engine was** too: it read the board
after passing to resolution, and Bolt of Courage is itself an attack, so
its own swing was the *"next time you hit"* (v3.70).

### THE LADDER IS REPRODUCIBLE, NOT REPEATABLE (v4.40)

`npm run play` derives each game's seed from the pairing, so **re-running
it gives the same answer** — and this project has read that determinism as
precision for eighty versions. It is not the same thing.

**MEASURED: TWELVE IDENTICAL LADDERS, DIFFERING ONLY IN SEED, ON AN
ENGINE THAT NEVER CHANGED.** A hero's win count moves by a **median of 6**,
and the observed spread reaches **10**:

| | |
|---|---|
| Lyath | **0 to 8** wins across twelve runs |
| Dorinthea | **19 to 27** |
| Fai | 23 · 13 · 16 on three seeds — and **the 23 is `npm run play`'s own default ladder**, the one every version has quoted |

**SO A VERSION-TO-VERSION COMPARISON IS A CROSS-SEED COMPARISON.** Any
change that alters which actions get proposed reshuffles every draw after
it, which is a reseed wearing a diff. A move smaller than the band cannot
be told apart from that reshuffle — and the band is wider than most of the
moves this file has recorded as findings.

**THE INSTRUMENT ALREADY HAD THE SAMPLES AND THREW THEM AWAY.** `SEEDS`
has been `tourney.js`'s third argument since it was written, and every run
**POOLED** its samples into one figure: five readings of a hero, reported
as their sum, with no dispersion anywhere in the output. It reports
`mean` and `spread` per hero now, and a `NOISE BAND` line under them.

**THE BAND IS PRINTED ONLY WHERE IT WAS MEASURED.** With one sample there
is no dispersion to observe, so that branch quotes the standing figure and
says it came from an unchanged engine — quoting it as though this run had
produced it is a claim wearing an observation's clothes, which is v4.39's
own finding one instrument over. **And it is the spreads' MEDIAN and MAX,
never their mean**: fourteen steady heroes and one that swings by 10 is
exactly this pool's shape, and a mean reports that as ~1.

**WHAT TO DO BEFORE CALLING A BALANCE MOVE REAL.** Run the ladder at
several seeds on BOTH sides of the change and compare the intervals. It is
42 seconds at three seeds, and it settles the question:

```sh
npm run play '' '' 3     # both sides of the change; compare the spreads
```

**DONE FOR v4.38's OWN CLAIM, AND IT SPLIT IN TWO.** That version reported
*"Arakni 20 → 26, Boltyn 4 → 5"* off one sample. Re-measured at three
seeds with the ability caller toggled:

| | without | with | verdict |
|---|---|---|---|
| Arakni | 20 · 22 · 23 (21.7) | 26 · 26 · 27 (26.3) | **intervals do not overlap — REAL** |
| Boltyn | 4 · 7 · 7 (6.0) | 5 · 7 · 7 (6.3) | **they overlap entirely — NOISE** |

One claim confirmed, one retracted, from the same version. **The route
counters are unaffected** — `jab 45` is a feature firing, not a sample of
a distribution, and v4.17's rule already keeps those two kinds of number
in different blocks.

**AND A SINGLE-SAMPLE DELTA IS NOT WORTHLESS, IT IS UNRESOLVED.** The
honest report says which it is. Where this file quotes a move inside the
band off one ladder it now says so, rather than being quietly deleted —
the measurement was real, its resolution was not what it looked like.

### THE JUDGES' WARN BAND HAD NO READER (v4.39)

`invariants.js` produces **two** severities and this project has only ever
read one. `errors()` filters the warnings out, and **every caller in the
repo** — every drill, every scene, `tools/selfplay.js`, and the trainer's
own `setG` funnel — calls `errors()`. So `HP-ABOVE-START`,
`CHAIN-CLOSED-WITH-LINKS` and `DEAD-BUT-RUNNING` have been produced and
consulted by **nobody, ever**: v3.55's *a counter with no reader is a no-op
wearing a number*, at the scale of a whole severity band. **Found by
hiring a fourth judge to read it** (`npm run cup`, below) — the guard rails
had a whole channel nobody was listening on.

**`CHAIN-CLOSED-WITH-LINKS` CITED CR 7.7 AND ASKED THE WRONG "CHAIN".**

| | is |
|---|---|
| `g.chain` | the chain-link **DISPLAY** strip. `effects.js` pushes an entry for anything that dealt damage, **arcane included** (`kind:"arc"`), so a non-attack legitimately adds one with no combat chain open at all |
| `g.chainCards` | the **ZONE**. CLAUDE.md's own *"THE COMBAT CHAIN IS A ZONE"* note put it in the census for exactly this reason, and CR 7.7 is about it |

**MEASURED BOTH READINGS OVER 77,225 STATES** (the full 210-game ladder):
the display strip trips it **336 times and every single link is
`kind:"arc"`** — not one is an attack — while the ZONE trips it **zero**.
So every firing this guard has ever produced was an arcane non-attack
drawing a chip on a UI strip, and the rule it cites was never once in
question. A clean result is worth having PROVED rather than assumed
(v3.97, v4.00), so **both halves are drilled**: a card held on the chain
past a close fires it, an arcane display link does not.

**`HP-ABOVE-START` IS RETIRED AND ITS OWN MESSAGE IS WHY.** It read *"legal
in FaB (there is no life cap), flagged only because most gains in this pool
are capped"* — a guard whose text admits the state it flags is LEGAL,
resting on a premise about the pool nobody had re-measured. Measured:
**3,062 firings in 274 games**, about eleven a game, every one a hero who
had gained life. A guard that fires on a legal state is one people learn to
edit past (v4.26). **The premise is a DRILL now** — a hero above starting
life is legal and the judges say nothing (v4.33's move). `sd.maxHp` stays,
because `report.js` prints it (v3.82's `sd.rune`, the other way round).

**NO WARNING IS WHITELISTED AS "KNOWN NOISE."** A triage census of
known-noisy kinds is the blacklist shape this project rejects — the next
kind added walks into the fallthrough (v3.35, v3.80). The fix is to stop
producing warnings that are lies, so every warning counts toward the
report's verdict and **the band now reads 0 over a whole tournament.**

**AND THE TWO LISTS STAY APART.** `selfplay.play` returns `warns` beside
`viols`, never folded in: a warning and *a rule is broken NOW* must not be
the same number (v3.81, one severity over), and folding them would move the
violation count in every report this project already prints.

### `npm run cup` — SIXTEEN SEATS, ONE TROPHY (v4.39)

```
npm run cup                          # the full event, ~20s
node tools/tournament.js --name "X"  # a different event, reproducibly
```

`tools/tourney.js` runs a **LADDER** — every pairing, counted, ranked by
wins. That answers *which hero wins most* and deliberately answers nothing
about a single meeting. This runs a **BRACKET**: fifteen ties, each one
decisive. Same instrument underneath (`judge.reduce`, `sparring.act` in both
seats, `invariants.check` on every intermediate state), different question.

**THE FIELD IS SIXTEEN AND THE SIXTEENTH IS THE DUMMY.** This project decks
fifteen heroes and there is exactly one other thing a seat may legally hold
(ruling, 2026-08-16). **At twenty life, not the trainer's forty-two** —
`buildVanilla`'s own header calls 42 *"a training prop's number, not a
rule"*, and a competitor on double everybody else's life is not in the same
event. A tournament ruling, **printed in the report** rather than defaulted
quietly, and pinned by a drill.

**THE FORMAT ESCALATES, AND THE REASON IS MEASURED.** Bo3 · Bo5 · Bo5 ·
Bo7. Arakni beats Blaze **74-6 over 80 games** (92%) — and 92% still loses
a best-of-three about once in 180. **The first running produced exactly
that**: Blaze put the top qualifier out 2-0 in the quarters. At Bo5 the
same tie is 3-2 the other way. *A short tie is a test of variance, not of
decks.*

**THERE IS NO COIN.** The chairs alternate and the spare chair in an odd
format is the HIGHER SEED's — what the qualifier bought. Measured, the
chair is worth about **2:1** in a close matchup (Dorinthea beats Arakni 24
times with it and 12 without, over 80 games), so handing a decider that big
to a random draw puts back the variance the long formats exist to remove.
**So the whole event is a pure function of the card database and its own
name** — nothing in it draws from a random stream, and a drill asserts
`chairOf` never reaches for one. The first draft's coin is recorded for its
bug: **`RNG.int(_, 2)` is a COIN and `RNG.roll` is a DIE** (1..sides), so
`roll(_,2).v === 0` is never true and every decider would have seated the
same entrant — a bias that looks exactly like a coin toss from outside, and
that no test which merely CALLS the function can see.

**THE BRACKET IS REPORTED AGAINST THE LADDER.** The qualifier is thirty
games an entrant and a tie is a handful, so any tie won by the entrant who
LOST their qualifier meeting is **named**. A trophy read as a ranking is
the failure mode; naming the disagreement is what stops it. (The first
event's champion won the final 4-1 having lost the qualifier meeting 0-2 —
and the 80-game measurement says the FINAL was right.)

**THE JUDGES RULE ON THE BOARD, NEVER ON A PLAYER.** Nothing a judge
reports can change a result — a violation means the ENGINE is wrong, and a
trophy awarded over a broken board is one this project should not trust.
So the report prints what each judge WATCHED as well as what they found,
and any finding at all puts an asterisk on the winner.

**WHAT IS DRILLED IS THE RULES, NOT THE GAMES.** It is an instrument like
`selfplay.js` and asserts nothing; `test/tournament.test.js` drives the
pure rules it runs on, with synthetic legs. Each is a place a silent
mistake still produces a plausible champion: a bracket that drops a seed
crowns somebody, a coin that only lands one way still seats a decider, and
**a tiebreak that reads a fixed `hp` index reads the opponent's life on
half the legs** — so that drill asserts the LIFE and not the winner, since
both readings name the same entrant.

### A TARGETED JAB FROM A SECOND WEAPON (v4.38)

> *"**Attack Reaction** - Destroy this: Target dagger you control that
> isn't on the active chain link deals 1 damage to the defending hero. If
> damage is dealt this way, the dagger has hit. Destroy the dagger."*
> — DANGER DIGITS, Arakni's Arms piece

`tier: none`, `parseHeroPower` returned null, so `build.js` built **no
powCard** and neither board could offer it — **v3.47's shape, fifth
outing: reading the payload is what creates the route.**

**v3.63 MADE THE HEAD REFUSE ON PURPOSE** and wrote down why: the `dmg`
matcher is unanchored, so read loose this is a bare `[["dmg",1]]` from the
EQUIPMENT with the chosen dagger, the fiction and a printed **DRAWBACK**
all gone. **A recorded refusal is a DEBT** (v3.38) — four drills, a ledger
record and a scene went red the day it was discharged, which is what they
exist for. The **SAR007 printing was fetched and read first** and settled
nothing new; this time reading it paid by AGREEING.

**THREE SENTENCES ABOUT ONE OBJECT**, reaching across the clause split, so
the reader is a WHOLE-CARD one (v3.71's Azalea shape) and *"the dagger"*
is the card the FIRST sentence targeted, never the Arms piece the cost has
already destroyed (v2.33).

**THE WHOLE PRINTED SHAPE, OR NOTHING** (v2.29): the subject goes through
`optFilter` so no vocabulary is invented and a bare *"card"* refuses
(v3.53); **both readers agree**, because a sentence `parseHeroPower`
accepts and the fold then refuses is an ability activated, paying its
destroy, doing nothing (v2.04); the rider sentences must NAME the head's
subject, or *"destroy the top card of your deck"* is claimed by the same
verb; and both contraction spellings read (v3.36 — measured at 1 and 0).

**`jabTargets` IS THE ONE READER** of what may be named — GEAR AND ARENA
(v3.55, v3.33, because `optFilter` also answers for *ally*), a destroyed
piece excluded (v3.54), and the *"isn't on the active chain link"*
exclusion is the **CALLER's uid** because `fxParse` memoizes on
`name|pitch` (v3.20's `notUid`).

**THE PRINTED ORDER IS LOAD-BEARING**: damage, fiction, destroy. Reversed,
`offerPayCost` skips a piece the drawback has already removed and Mark of
the Huntsman's own trigger — the whole point of *"the dagger has hit"* —
never fires. **CR 7.5.5 falls out of the measurement** rather than being
restated: `dmg` routes through `preventDamage` (v4.35), so the printed
*"IF damage is dealt this way"* is answered by the life total.

**AND THE FICTION IS ONE BODY** (`heroHitBy`). Tarantula's drain (v3.77)
and v4.37's destroy-cost offer both lived inline in `linkPayload`, where
the only thing that can hit is the resolving card; the jabbed dagger is
not `pend.card`, so the uid is taken explicitly (v3.48's inversion).

Measured: **exactly 1 record moves, `none` → `full`** (388 → 389 full,
4 → 3 none); the jab fires **31 times in 210 games**.

### THE REACTION WINDOW HAD NO ABILITY CALLER (v4.38)

`sparring.reaction` looked at the HAND and the ARSENAL and nowhere else,
so **every attack-reaction ABILITY in the pool had no caller** — measured,
**nine records**: four Equipment (Prey Spotters, Stalker's Steps, Bolt'n
Boots, Danger Digits) and five heroes (Boltyn and four of Arakni's
Agents). v3.63 built the whole route and gave it a window; nothing here
ever asked for one.

**FIFTH OUTING OF THE SAME SENTENCE** — v3.50's allies, v3.80's
non-attacks, v3.84's aura attacks, v4.03's whole reaction step, and now
the abilities inside it. *A feature with no caller looks exactly like a
feature that works, until you count.*

**THE NARROWING IS THE WHOLE DIFFERENCE BETWEEN BUILDING A ROUTE AND
CHANGING THE GAME.** An INSTANT ability is legal here AND in the action
phase, where `offence` already proposes it last with a stated reason — so
proposing it here as well is a TIMING judgement, which is exactly what
v4.24's standing rule says this policy cannot make. **Measured before
choosing**: unnarrowed, Fai went 22 wins → **4**, Iyslander 15 → **2**,
Blaze 16 → **3**, all three heroes with no attack reaction at all. That is
the policy playing worse, not the engine changing.

**`judge.abWindowOf` IS HOW IT ASKS.** `sparring.js` reads no card text by
contract, so judge answers and there is still ONE reader — v3.84's rule,
built for `boardAttackOf` for the identical reason. Narrowed, only the
heroes that OWN one move: **Arakni 20 → 26, Boltyn 4 → 5**, everyone else
±1.

> **RE-MEASURED AT v4.40 AND IT SPLIT IN TWO.** Those were one sample
> each, and the ladder's own noise band is a median of 6. Driven at three
> seeds with the caller toggled: **Arakni 20·22·23 → 26·26·27, intervals
> disjoint — REAL**; **Boltyn 4·7·7 → 5·7·7, intervals identical —
> NOISE**. The "everyone else ±1" half is inside the band throughout and
> says nothing either way. See "THE LADDER IS REPRODUCIBLE, NOT
> REPEATABLE".

### TWO FEED LINES THAT NAMED THE WRONG THING (v4.38)

- **`"plays at instant speed"`** was printed for anything with no
  action-point cost (CR 8.1.1 charges the point to an ACTION), so all
  three of v3.63's attack-reaction abilities announced the wrong window.
  It names it off `_attackRx` now, the flag both boards already gate on.
- **`"is destroyed — Danger Digits — ability says so"`** — `build.js`
  names an equipment ability *"\<piece\> — ability"*, so the raw name
  gave two dashes and a word the player never saw. The jab strips the
  suffix, as the trainer already does in a refusal.

### "YOU MAY CHOOSE TO DESTROY THIS AND …" (v4.37)

> *"When this hits a hero, **you may choose to destroy this and** mark
> them."* — MARK OF THE HUNTSMAN ×2, Arakni's own gear

v3.93 built the destroy-as-a-cost verb for the two records that print it
across **two clauses** — a cost sentence and an *"If you do"* rider. This
prints the identical cost in **ONE sentence, joined by AND**, so it fell
past that reader and the loose `mark` matcher claimed the whole payload:
the printed **destroy** dropped and the printed **"you may"**
unrefusable. Driven: the dagger hit for 1, marked the opponent, and stayed
in the gear zone with no sheet offered.

**WRONG IN BOTH DIRECTIONS AT ONCE, AND ONLY ONE IS VISIBLE.** Taking the
mark without the destroy is STRONGER than printed; being unable to decline
is WEAKER, which the one-sided sweep is built not to look in (v4.33's
charge, one cost over). The card read `tier: full` throughout, because the
clause WAS consumed — so **2512 drills stayed green with the destroy
deleted.**

**v4.25's SPLIT, ONE JOINER OVER.** `classifyClause("destroy this and mark
them")` answers `[["mark",1]]` — the payload with the drawback gone — so
the destroy is carried, never read. **And v3.60's rule is why it belongs
in the SAME reader: a fixed wording is not a fixed shape.** When you anchor
a rule to stop a loose one stealing a clause, ask which OTHER printed
wordings of that shape the loose rule still reaches. *"choose to"* is an
optional middle (v3.79), measured at 1 long form and 0 short in the pool.

**THE ROUTE IS `offerPayCost`'s `ok` PREDICATE DOING ITS JOB.** `ok` is
the trigger's own extra question, asked per watcher (v3.88): v3.93's two
records are Legs pieces watching an event somewhere else, so theirs ask
about the EVENT — **this one asks whether the watcher is the piece that
HIT.** That is the load-bearing half; without it a second dagger doing
nothing is offered its own destroy off somebody else's hit.

**"A HERO" IS PART OF THE TRIGGER, NOT DECORATION** (v3.45) — a bare
*"when this hits"* fires on a hit at an ALLY, so it stays out of the
closed vocabulary and refuses, with the hero form beside it as the
positive control. **CR 7.5.5 comes free**, because `heroHit` is the gate
both boards already derive: a blocked swing offers nothing and an ally hit
offers nothing. **Three halves, not two.**

**THE SEAT DECLINES, AND THAT IS v4.24's STANDING RULE** — a price this
policy cannot weigh is not no price. `sparring.js` reads no card text, so
it cannot know that marking is Arakni's whole deck, and declining can
never make the seat stronger than printed. Prey Spotters still reaches a
mark.

Measured: **exactly 1 pool record's parse moves and 0 tiers do**; the
route fires **218 in 210 games** (125 Beaten Trackers, 95 Refraction
Bolters, **16 Mark of the Huntsman** — every one of those 16 previously a
free mark); the ladder is byte-identical. **12 sabotages, 12 bite.**

### THE FEED NAMED TWO OF FOUR COST VERBS (v4.37)

`effects.payPolicy` has enumerated all four non-resource prices since
v4.24 — the permanent's tap, the HERO's tap, the destroy and the counter.
**The FEED enumerated two.**

**v4.24 IS THE VERSION THAT NAMED THE RULE AND STOPPED AT ONE MEMBER.** It
gave the counter a decline line on the grounds that *"a cost that is not
resources must not say declined to pay 0"* and left the destroy and the
hero-tap saying exactly that, live on three pool records since v3.93 and
v3.91. **And the ACCEPT line had the same hole**, which only asking both
halves finds (v3.98): tapping your hero for Turn to Mindfire read *"You
paid 0 — the rider resolves."*

`prompts.payVerb` is ONE body for both answers, so a fifth verb cannot be
named on one side and not the other (v4.21). **No possessive is built by
hand** (v4.22): `who` is "You" or "The opponent" and a hand-rolled `'s` on
the first reads *"You's hero"*, so the hero-tap lines name the CARD being
powered — which is what the sheet's own title is about.

### A REVERT-ANCHOR CHECK THAT THROWS BEFORE REVERTING IS WORSE THAN NONE (v4.37)

v4.36 learned to assert a sabotage's revert anchor is **unique**. This is
the other half. The harness asserted **before** writing the revert, so the
first non-unique anchor threw with the sabotage still in place — and the
next eleven sabotages all reported *BITES* against an engine that was
already broken, with the fail counts flattened to a suspiciously uniform 9
and 10. **Revert first, then report the fault**, and re-derive every count
taken while a sabotage was in flight (v4.36, again).

**AN EMPTY STRING IS NEVER A UNIQUE ANCHOR**, which is what made the first
one non-unique: a sabotage written as a DELETION has `""` as its inverse.
Every sabotage is a REPLACEMENT now — an inert but textually unique
substitute — so the uniqueness assertion can mean something.

### "THEY" IS THE HERO THE PREVENTION TARGETED (v4.36)

> *"Prevent the next 4 damage that would be dealt to **target hero** this
> turn by a source of your choice. If **they** have less {h} than each
> other hero, **they** may gain 1{h}."* — OASIS RESPITE ×3

The second sentence has read NOTHING since the card was dealt, in three
decks — and **it cannot be fixed at clause level**, because in
`classifyClause` *"they"* means the **OPPONENT** everywhere else it
appears: *"they discard a card"* is `foeDiscard`, *"they lose N{h}"* is
damage to the foe. Read there, the card pays the player who is AHEAD.

**THE HEAD IS THE DISCRIMINATOR**, so it is a whole-card fold — v2.33's
Bull's Eye Bracers trap for the seventh time, in the shape v4.12's
two-"it"s fold uses one block up. **`lifeLt` already existed and is
already evaluated**, so nothing is invented; what was missing is that the
printed SUBJECT differs from the anchor beside it (*"**you** have less
{h} than an opposing hero"*).

**The amount is READ** though all three printings say 1 (synthetic drill,
v3.32); **the "may" is taken**, because gaining life while BEHIND is
dominated-positive and `lifeLock` fizzles only when you are AHEAD; and
*"each other hero"* is the opponent **because there are two seats**,
stated rather than derived. **Only the RIDER is marked handled** — the
head already reads, and claiming it deletes the prevention.

**WHAT THE HEAD STILL DROPS IS RECORDED, AND NO TOOL HERE CAN SEE IT.**
*"to TARGET hero"* and *"by a SOURCE of your choice"* are both dropped —
stronger than printed — and **all three of `npm run fairness`'s
`RESTRICTION-DROPPED` checks match on the word "attack"**, so the
prevention family is outside the tool's model entirely. **A check was
deliberately NOT added**: with one claimant it would sit red on every
ship, which is exactly how UNFAIR came to read 1 for nineteen versions.
`prevention-target-and-source` carries it with a driven probe.

### A RECORD THAT OUTLIVED ITS OWN ANSWER, BECAUSE ITS PROBE DROVE NOTHING (v4.36)

`aura-ward-prevention-pool` was **answered at v4.34** and was still `open`
a version later. Its probe built a side, put the aura on its board and
asserted `sd.ward === 0` — **a field `makeSide` had just defaulted**, with
nothing run in between — so it passed identically on both sides of the
ruling. A hand-written state answering its own question (v2.80), which is
one of the four shapes v4.02 caught when this ledger was built.

**FIX THE FAMILY** (v4.21): `test/approx.test.js` holds a standing census
that every probe reaches an engine module, a helper that drives one, or a
real source file. Three came back clean once the scan learned `W.`, and a
clean result is worth having PROVED (v3.97, v4.00). **Its control string
is built by CONCATENATION**, because written as a literal it appears in
the very file the scan reads — the drill reported its own control as an
inert probe on the first run.

### A REVERT ANCHOR MUST BE UNIQUE (v4.36)

v4.32 recorded that `git checkout` on an uncommitted drill deletes it, and
the answer was to revert a sabotage with the **inverse edit**. This is the
other half: an inverse edit anchored on `handled.add(ri);` — which **two**
folds contain — put the sabotaged line back at the WRONG site, corrupting
v4.12's fold and silently deleting this version's. Four drills went red in
the full suite while the file passed alone, and `--write-baseline` was run
against the corrupted parser. **Assert the revert anchor is unique, not
merely present**, and re-derive any number taken while a sabotage was in
flight.

### "PREVENT … DAMAGE" MEANS DAMAGE, AND THREE ROUTES NEVER ASKED (v4.35)

**THE POOL DRAWS THE DISTINCTION ITSELF, and the engine had half of it.**
Pyroglyphic Protection prints *"if you would be dealt **arcane** damage"*
and feeds `arcShield`; Cloud Cover, Toe the Line, Radiant Touch and every
printed `Ward N` say **damage** unqualified. `preventDamage` was reached
from the two COMBAT paths only, so a Spectral Shield watched a Runechant's
arcane point go straight through, Boom Grenade's printed 4 landed on a hero
holding a full prevention pool, and Bloodrot Pox's *"it deals 2 damage to
YOU"* was unpreventable.

**IT IS v2.74's OWN SENTENCE ONE PREVENTION FAMILY OVER.** That version
made `arcaneHit` the single place arcane damage lands and wrote down why:
a bare `hp -= total` *"is why arcane ward, Pyroglyphic Protection's shield,
Arcane Barrier and Spellvoid were ALL dead — there was nowhere for a
prevention to stand."* **When a choke point fixes one family, ask which
other family arrives by the same door.**

**FOUR ROUTES NOW, AND THE ORDER IS CHEAPEST-FIRST.** Inside `arcaneHit`
the general prevention sits **after** the two arcane-only pools (which can
be spent on nothing else) and **before** the paid soak sheet, because that
is where a hero spends RESOURCES and nobody should be asked to pay for
damage a mandatory prevention has already stopped. `dmg` and `dmgSelf` get
it too, and so does the trainer's own `resolveStack` — the path the
PLAYER's swing takes, which applied `hp -= total` with nothing in between
while `takeIt` has asked since v3.67 and judge asks on both. **That one is
LATENT and measured**: seat 1 in the trainer is always the vanilla pile, so
its fixture is synthetic (v3.73).

**CR 7.5.5 COMES FREE**, because `creditArc` and `_dmgWay` both sit inside
`arcaneHit`'s `left > 0` branch (v3.28, v3.62) — and that only stays true
while the prevention happens above the branch, which a sabotage checks.

**THE RECURSION IS BOUNDED BY A MEASUREMENT, NOT BY A GUARD.**
`preventDamage` calls `payLeave`, which calls `runOps`, whose `dmg` case
calls `preventDamage`. Each call fixes its own candidate set, so the only
way to spin is a leave payout that deals damage back to the same seat —
and **no record in the pool prints one**. A drill fails the day one does,
rather than a reducer whose contract is that it never hangs, hanging.

**AND THE RECORD WRITTEN ONE VERSION AGO FORCED ITS OWN EDIT.**
`ward-does-not-stop-arcane` was `stated` at v4.34 with a driven probe; the
probe went RED the moment this landed and the record is
`prevention-is-per-damage-type`, `closed`, with the probe turned round.
That is the whole point of the two probe directions (v4.02).

Measured: the `ward` route fires **136 → 155** times in 210 games and the
ladder is unchanged, which is the honest read — the extension is reachable
(a fifth of ward spends are now non-combat damage) and it is not a balance
change. **7 sabotages, 7 bite.**

### THE `Ward N` KEYWORD IS THE PERMANENT, NOT A POOL (v4.34)

> **Ward 1** *(If you would be dealt damage, **destroy this** to prevent 1
> of that damage.)* — SEN037, the Silver Age Spectral Shield this project
> deals, whose reminder text the database omits
>
> *"If your hero would be dealt damage, prevent X of that damage and
> destroy this."* — the-fab-cube `csvs/english/keyword.csv`, `develop`

**TRY THE PRINTING — TWELFTH TIME, and the first where the CARD is sharper
than the keyword file.** Upstream reads the destroy as a rider beside the
prevention; the printing makes it the **price** — *destroy this **to**
prevent*.

`classifyClause` read the keyword as `[["ward", N]]`, the op that fills a
side's prevention POOL when a card RESOLVES — so the number was banked at
**play** and the permanent outlived it. **Stronger than printed three ways
at once**: the aura survived (still a Cosmo weapon, still counted by every
*"auras you control"* clause), its ward outlived it when anything else
destroyed it, and a partial spend wasted nothing.

**AND UNREACHABLE A FOURTH WAY, WHICH IS WHAT DECIDES THE ARCHITECTURE.**
Uphold Tradition prints `Ward 1` on **EQUIPMENT**, and a gear piece is
dealt straight into the gear zone and never resolves — so its op never ran
and Enigma's Arms piece printed a prevention worth zero. A gear piece has
no play moment to bank a pool at, so the ward must be read off the
PERMANENT. `runeCount`'s shape (v2.23): the board is the source of truth
and the number is derived.

**AND THE READER WAS ALREADY THERE.** `parser.wardValue` has read the
printed line since v3.84, built for Cosmo, and already answered for all
eight records — **before building machinery for a shape, check whether the
machinery is the shape you already have** (v3.58, v3.73). What was new is
`wardBearers` (board **AND** gear — a board-only scan loses the one record
that was inert) and the spend.

**IT IS THE EIGHTH ROUTE INTO `payLeave`** (v4.29's one body), and that is
what finally makes Waning Vengeance's printed loop work: **its ward IS its
exit**, and its gated leave trigger mints the Spectral Shield that replaces
it. Board only — *"leaves the ARENA"* is about that zone and a gear piece
was never in it; measured, the one ward-bearing equipment prints no leave
clause and a drill fails the day one does.

**THE CANDIDATE SET IS CAPTURED BEFORE ANY OF IT IS SPENT** — v2.23's
Runechant rule one replacement over. The minted Shield carries Ward 1 of
its own, so a set re-derived each pass lets a token created by one
prevention soak the damage that created it. It also **bounds the loop**,
which a reducer fed by JSON off a wire needs.

**WHICH WARD IS SPENT IS THE CONTROLLER'S IN THE CR**, and it is
`ward-spend-order` in `tools/approx.js` with a probe that goes RED the day
a prompt is built. Reachable rather than theoretical: Enigma decks four
ward auras and equips a fifth. Each key of the order is an argument rather
than a tie-break — the pool first because CR 4.4.3e takes it back either
way, then the smallest permanent that covers what is left, **BOARD before
GEAR** because an equipment also carries a printed defence and an ability.

**`revWard` PRINTED ITS WINDOW AND NEVER CARRIED IT.** Throw Caution to
the Wind writes `.ward` directly rather than through the `ward` op, so
v4.07 built `wardTurn` for exactly this family and never told this writer:
its own feed line said *"this turn"* while the state kept it forever.
**And the premise `wardTurn` rests on is a drill now** — every ward op the
pool emits carries its printed window — so the field is kept rather than
retired and the day one arrives without a window, somebody decides.

**NEITHER FAMILY STOPPED ARCANE DAMAGE** — recorded here with a driven
probe, and **BUILT AT v4.35**, one version later. The probe went RED the
day the gap closed, which is what a `stated` record is for.

**NO TOOL HERE COULD SEE ANY OF IT.** All eight read `tier: full` because
the clause WAS consumed; the sweep is one-sided toward cards stronger than
printed **in the parse** and this was the rules machine; and the equipment
half is WEAKER than printed. Measured both directions: **8 records' ops
move, 0 tiers move**, and on the full ladder exactly one hero moves —
**Enigma 20 wins → 12** — because she is the only one who decks it.
(**ONE SAMPLE**, and the ladder's band is a median of 6 with a max of 10 —
so the direction is consistent with the reasoning and the magnitude is not
resolved. v4.40; re-run at three seeds before quoting the number.)

**AND ONE SABOTAGE WAS SILENT BECAUSE THE DRILL WAS WEAK, NOT THE ENGINE.**
The permanents are guarded a second time by `while(left > 0)`, so a drill
watching only the board passes with the zero-damage early return DELETED —
while the POOL half then logs *"ward soaks 0"* and fires its rider off
damage that never existed. **When a sabotage comes back silent, ask which
half of the guard your fixture reaches** (v3.62). 17 of 17 bite now.

### A "YOU MAY" THAT WAS TAKEN WITHOUT BEING OFFERED (v4.33)

> *"As an additional cost to play this, **YOU MAY** charge your hero's
> soul."* — BOLT OF COURAGE · ENGULFING LIGHT · TAKE FLIGHT, nine records
>
> *"You may elect to **not** pay the additional cost of charge — however
> this would mean you did not charge."*
> — the-fab-cube `csvs/english/keyword.csv`, `develop`

**THE PARSE HAS READ THE "YOU MAY" SINCE CHARGE WAS BUILT**, and `execute`
ignored it: it auto-picked from hand whenever the hand was non-empty,
preferring whatever pitch the card's own rider asked for. **v4.27's
fusion, one cost over** — and this one moves a card between zones, where
fusion only reveals.

**THE BLOCK'S OWN COMMENT SAID WHY, AND IT STOPPED BEING TRUE.** *"The
trainer has no prompt wired for a cost paid before the card's own total is
struck"* — false since **v4.27**, which built exactly that machinery for
fusion. **A recorded reason is only as good as the day it was measured**
(v3.69, v4.26); fourth recorded refusal to come due this cycle.

**IT IS A COST, so being unable to refuse is WEAKER than printed** for its
controller, not stronger — which is why the one-sided fairness sweep is
blind and all nine records read `tier: full`. **Bolt of Courage is the
sharpest**: charged, it gets *"when this hits, draw a card"*, so the
engine spent a card from hand for a CONDITIONAL draw on every copy and a
blocked swing paid it for nothing. In a training sim that is a losing
trade made quietly on the player's behalf — the same reason `selfPayOr`
never pitches for them (v3.09).

**THE ANSWER IS WHICH CARD, NOT YES/NO**, and more so than fusion's: a
revealed card stays in the hand and a charged one is **gone to the soul**.
`parser.chargeOffer` is the ONE reader of what could pay, `PENDING_KINDS`
five → six, and the answer rides as `_chargeUid` beside `_fuseUid`.

**MEASURED: three pool cards, nine records, all Boltyn's, and NO pool
record prints two additional costs of any kind** — so where charge sits in
the cost chain cannot change an outcome today, which is stated rather than
assumed (the same note `maybeFuse` and `doAddPay` carry).

**`multi` IS DELIBERATELY NOT CARRIED.** `fx.chargeCost.multi` reads the
printed *"any number of times"* and nothing consumes it — a field with no
reader is a no-op wearing a name (v3.55). No pool record prints it, and
the drill pins that SET empty so the day one appears somebody decides
rather than it being silently charged once.

**AND `execute`'s RE-DERIVATION IS `hand.find` ALONE.** Fusion's twin also
tests `offer.uids.indexOf(...)` and is right to — `fusionOffer` filters by
TALENT, so its offer is a strict SUBSET of the hand. `chargeOffer`'s is
not: it is every card in hand bar the one being played, and `execute`
removed that one three hundred lines up. The same test here could refuse
nothing the `find` accepts — **sabotaging it open is SILENT**, which makes
it dead code that reads like a rule (v4.11, v3.67). Deleted, and **the
PREMISE it rested on is a drill instead**: move the charge block above the
splice and that drill fails.

**THE POLICY DECLINES, AND THAT IS A STATED CHOICE WITH A NUMBER.**
v4.24's standing rule is to decline a price this policy cannot weigh.
Fusion escaped it because nothing moves zones and its price is provably
zero for a policy holding full state; charge's is not — a card LEAVES THE
HAND, and `takeUpTo` is built on a card in hand being a blocker. What it
buys is card text, which `sparring.js` reads none of. **Measured on his
own slice: taking it wins 4 of 14, declining wins 2** — so the
conservative answer costs Boltyn about two games in fourteen, and that is
a POLICY fact rather than an engine one. The accept path is driven
end-to-end by `test/charge.test.js` and a Boltyn scene, so the payload is
not left with no caller (v3.50).

**AND THE FIXTURES THAT DEPENDED ON THE AUTO-CHARGE HAD TO SAY SO.**
`rxlayer.test.js`'s premise is *"the declared attack charges"* — it takes
the offer explicitly now — and `journey.test.js` declines it and records
that it was ASKED, pinned as a SET, because until v4.33 all three of these
walked through that census with a card silently leaving the hand and
nothing there knew.

### TWO PRECONS WE CANNOT BUILD, AND A PROBE THAT COMES DUE ITSELF (v4.32)

Two new Silver Age precons dropped after v4.30 — **Prism, Advent of
Thrones** (`SAT`) and **Viserai, Between Worlds** (`SBW`). Both lists are
extracted, reconciled and pinned in **`data/newsets.json`** as FETCHED
data: names, print codes, quantities, sections, and **no card text**,
which is the same shape `window.DECKS` already holds for the fifteen.

**NEITHER IS BUILDABLE, AND THE GOLDEN RULE IS WHY.** Card text streams
at runtime from the-fab-cube's `develop`, and that branch carries neither
set — its own `csvs/english/set.csv` lists exactly **15 Silver Age sets**,
the fifteen heroes this project decks, and these two are not among them.
Measured over 4,952 live records: **SAT 0 printings, SBW 0 printings**,
with SAZ/SDO/SEN/SKA as the control that proves the scan alive.

| | names resolve | missing | of its 55 cards |
|---|---|---|---|
| Prism, Advent of Thrones | 22 / 24 | Herald of Hope · Figment of Hope | **10** |
| Viserai, Between Worlds | 13 / 26 | 13, its own HERO record included | **34** |

**AND NO RESOLVING NAME IS PITCH-SHORT**, which is the sharper question: a
deck entry is `name|pitch`, and the three-code cycles in these lists are
one card at three pitches. So the gap is exactly the fifteen absent names
and nothing subtler.

**A RECORDED GAP IS A DEBT (v3.61), AND A NOTE IS NOT A PROBE.** The
offline half is `test/newsets.test.js` — the lists reconcile to 55 against
each section's own claimed count, every row carries a code from its own
set, and the recorded gap agrees with its own rows. The live half is a
fifth drill in **`drift.test.js`**, the one file allowed the wire: it
asserts the DEVIATION, so it goes **RED the day upstream publishes**,
which is the `stated`/`open` direction (v4.02). Both the set identifier
and the blocking NAMES are watched, because an identifier can lag records.

**THE POOL IS THE WRONG ORACLE FOR "IS THIS BUILDABLE", AND THE FIRST
DRAFT ASKED IT ANYWAY.** `data/pool.json` is what the FIFTEEN can reach —
797 records — so almost every card in a sixteenth list is missing from it
and the answer looked like a finding. The measurement is fetched data
taken against the live database; the offline drill checks the record
against the lists. A scan aimed at the wrong data set fails exactly as a
real gap does (v3.81, v4.07).

**AND THE DATE IS ANNOUNCED: 2026-09-18** — *Silver Age: Usurp the Shadow
Throne*, both precons, recorded in `data/newsets.json` under its own
`announced` block with its own source. **A STREET DATE IS A CALENDAR HINT
AND NEVER THE ORACLE**: what decides buildability is whether the-fab-cube's
`develop` carries the sets, which is the golden rule's own question and
which the live probe measures. Re-measured **2026-09-11**, a week out:
every number is UNCHANGED — 15 Silver Age sets in `set.csv`, 4,952
records, **SAT 0 printings, SBW 0**, and all 15 blocking names still
absent. **The three provenances stay apart** and a drill pins that — the
fabrary deck pages the lists came from, the announcement, and the upstream
measurement — because folding a date into the measurement makes a CLAIM
read as an OBSERVATION (v4.25's one-scan-two-consumers, one file over).

**AND THE FILE'S OWN STANDING CLAIM IS A DRILL NOW.** It has said *"NO
CARD TEXT IS RECORDED HERE and none may be"* since v4.32 with nothing
asserting it — a doc claim is a test with no assertion (v3.41), and it is
the claim that matters most here, because a line of rules text recorded
for an UNPUBLISHED set is the golden rule broken at the one point where
nobody could check it against a printing. **The control goes through the
census, not beside it**: the first draft asserted the REGEX could see a
keyword and left the FILTER unproven, so neutering the filter came back
SILENT against a clean file (v4.00, verbatim). And the planted fixture is
**two rows, one reachable by each half of the pattern** — written as one
row carrying a pip AND a verb, dropping either half was silent, which is
v3.26's coincident fixture. 9 sabotages, 9 bite.

**THE SKIP COUNT IS A PIN, NOT A CONSTANT.** It went **4 → 5** here,
deliberately, in CI and in this file — which is the whole point of
asserting it.

**AND `git checkout <file>` ON AN UNCOMMITTED DRILL DELETES IT.** Used to
revert a sabotage mid-pass, it silently took the new drill with it and the
next run reported `pass 4` where it had just reported 5. Revert a sabotage
with the inverse edit, never with the branch.

### UPSTREAM SHIPS A KEYWORD DICTIONARY, AND WE HAD READ ONE ROW (v4.31)

> **Phantasm** *(When this is defended by a **non-Illusionist attack
> action card** with 6 or more {p}, destroy this.)* — SAT001's set
>
> *"When an attack with phantasm is defended by a 6{p}+ non-Illusionist
> attack action card, the attack is destroyed and the combat chain
> closes."* — the-fab-cube `csvs/english/keyword.csv`, `develop`

**THE DATABASE PRINTS NO REMINDER TEXT FOR ANY KEYWORD**, which this file
says in six places — and every one of those places goes on to read a
printed CARD FACE, one at a time, to settle one keyword. Eleventh outing
of *try the printing*, and the first where a second source agreed.

**`csvs/english/keyword.csv` IS A SIBLING OF THE FILE THE GAME ALREADY
FETCHES**, and this project had read exactly one row of it — `retrieve`,
whose description is empty (v3.54), which is presumably why nobody went
back. It carries real definitions for **26 of the ledger's keywords**.
Before booking a keyword question, read it.

**THE POP SITE ASKED FOR THE SIX AND NOTHING ELSE.** `(c.power||0) >= 6`
over the wall, so both printed restrictions were dropped. Measured over
the pinned pool: **90 records carry 6+ power, 74 pop, SIXTEEN are excluded
by name.**

**THE ILLUSIONIST HALF IS LIVE, AND IT IS ENIGMA'S.** Nine of the sixteen
are her own phantasm attacks at every pitch — Enigma Chimera, Phantasmal
Haze, Spectral Rider — so an Enigma who blocked with one **destroyed the
opponent's phantasm attack**, which the keyword forbids by name.

**THE ATTACK-ACTION-CARD HALF IS LATENT, MEASURED RATHER THAN ASSUMED.**
`wall` is the declared NON-EQUIPMENT cards, so the other seven never
arrive: the Sledge and Teklovossen take the gear branch, the three demon
Tokens are never in a hand, and the two 6+-power Ally cards print **no
defence at all**, so `legal` refuses to declare one. Drilled with a
synthetic (v3.73).

**"Illusionist" IS A LITERAL BESIDE THE 6, AND THAT IS THE SAME KIND OF
LITERAL.** A card NAME in the parser breaks the golden rule because the
card is data; a keyword's own printed definition is RULES — the 4 in
crush and the 1 in dominate are already literals here. Read off the
**structured array** (v2.44), never `tt`: a substring scan claims a class
that merely contains the word.

**THE `noop` DESCRIBED THE ENGINE, NOT THE CARD** — *"a single 6+ power
blocker"*, which is what the pop site asked for and not what the keyword
prints. v3.16's rule at the keyword level; it names the printed
restriction now.

**AND NO TOOL HERE COULD SEE IT.** All four cards read `tier: full`
because the keyword line IS consumed, and an attack popped when it should
not be is WEAKER than printed — the direction the one-sided sweep is built
not to look in.

**AND `npm run play` COULD NOT HAVE REACHED IT — `if(a === b) continue`.**
The ladder skips MIRRORS, and only Enigma decks Illusionist cards, so the
one matchup where a phantasm attack meets an Illusionist blocker is the
one matchup 210 games never run (`node tools/tourney.js enigma enigma`
plays **0 games**). Recorded rather than fixed: a mirror's win says
nothing about a hero ladder, and adding fifteen pairings moves every
number in the report. It is a real limit of the instrument — a defect
that needs two of the same class on the table is invisible to it — and
the drills and the scene are what cover this one.

**THE PREDICATE AT THE FIRE SITE IS PINNED RATHER THAN NARROWED.** `hasKw`
claims 14 pool records and `printedKw` 12; the two that disagree are
**Ash** (which GRANTS phantasm) and **Silent Stilettos** (which WATCHES
for it), and neither can ever be the resolving attack. Safe **by
measurement** rather than by rule, so the measurement is a drill.
Narrowing to `printedKw` drops a legitimately granted phantasm — that is
`defCap`'s shape (v3.71) and needs the grant wired first.

### THE REFUSAL v4.29 CAME DUE ON (v4.30)

> *"When this leaves the arena, **if you've pitched a blue card this
> turn**, create a Spectral Shield token."* — WANING VENGEANCE ×3

v3.57 refused it and wrote down TWO reasons. One was a real gap; the
other stopped being true underneath it.

**REASON ONE WAS REAL AND IS BUILT.** The dispatcher had no branch for a
gate riding with a leave payload, so the gate would be DROPPED and the
token minted unconditionally — `COND-BYPASSED`, and the one shape the
fairness sweep cannot see, because its model needs an unconditional TWIN
and a vanished gate leaves none. The entry rides in **`fx.condOnLeave`**
(`condOnHit`'s shape one trigger over, a separate list for v3.45's
reason) and `effects.leavePayout` evaluates it at the exit against a
**CLOSED vocabulary** — an unknown gate answers FALSE, and a drill walks
the pinned pool and fails the day one is emitted that is not named
(v3.96's rule, one trigger over).

**REASON TWO STOPPED BEING TRUE, AND IT WAS THE ONE DOING THE WORK.** It
read *"`fx.onLeave` has exactly ONE caller … so nothing in this engine can
make it leave the arena at all."* `sweepArena` became a second at v3.20
and **v4.29** wired the five exits somebody else can FORCE. **A recorded
reason is only as good as the day it was measured** (v3.69) — and this is
v3.47 one version later: *when you build a mechanic, sweep the refusals
that were waiting on it.*

**THE SIDE IS THE CALLER'S ANSWER.** `pitchBlue1` reads the PITCH ZONE,
not a turn history — the same reading `execute`'s condition loop gives it,
because CR 4.4.3c sends that zone to the deck bottom at end of turn, so
*"this turn"* and *"in the pitch zone"* coincide inside one and two
readers of one gate cannot disagree. A caller that says nothing grants
nothing.

**THE DRILL THAT ASSERTED THE REFUSAL WENT RED THE DAY THE GAP CLOSED**,
which is what a recorded refusal is FOR (v3.38). It is the POSITIVE now,
and it keeps the half v3.57 was protecting: the gate is CARRIED, never
folded into `fx.onLeave`. Driven both ways — the aura leaves either way
and the Shield is minted only when the gate is met, because **the gate is
on the PAYLOAD, not on the exit.**

Measured: 3 records, one card, the pool's only gated leave-trigger.
**386 → 387 full, 15 → 14 part**, floor re-pinned after reading the diff.

### A PRINTED TRIGGER THAT FIRED ON TWO EXITS OF SEVEN (v4.29)

> *"When this leaves the arena, your next attack this turn gets +6{p}."*
> — ACT OF GLORY ×3, and three more decked cards

It fires **however the card leaves**, and it was read in exactly two of
the arena's exits — the suspense counter running out and the card's own
printed clock — **both of which are exits a card SCHEDULES FOR ITSELF.**
Every exit somebody else forced paid nothing. Driven, seat 0 holding Act
of Glory: suspense running out fired it; Condemn to Slaughter destroying
it left the board empty, the graveyard holding it, `ops: []` and
`buffNext: 0`.

**LIVE AND CROSS-SEAT.** Condemn is Viserai's, the four decked cards are
Lyath's and Bravo's, and Condemn's rider (`foeDestroyAura`, v3.20) makes
the OPPONENT destroy one — so the reachable case is a table.

**AND NO TOOL HERE COULD SEE IT.** All four read `tier: full`, because the
clause IS consumed — into `fx.onLeave`, faithfully — and every one is a
payout the controller was OWED, which is the direction the one-sided sweep
is built not to look in. v3.17's rule at the scale of an exit: **the event
is one body, or it is not an event.**

**`leavePayout` IS THAT BODY AND SEVEN ROUTES ASK IT** — the two schedules
plus a board→grave PICK, `destroyFoeToken`, v3.86's named-permanent cost,
an arena permanent's own destroy-this, and v4.25's self-destroying watcher.
**The payout is only `onLeave`, never the schedule's own ops**: `sweepArena`
also pays what is printed AFTER a `selfDestruct`, and is right to, because
that card's clock RAN — a card somebody else destroyed never ran its
schedule, so paying those hands out a payout whose trigger did not fire.

**IT IS THE CONTROLLER'S, NOT THE DESTROYER'S** (v3.46's `allyDeath`
inversion). `payLeave` takes the seat explicitly, borrows it and hands it
straight back.

**THREE ROUTES ARE EXCLUDED BY MEASUREMENT.** The attack-trigger token POP
destroys a token whose own trigger IS the payload (VALUE-DOUBLED
otherwise); `resolveInertia` and `thawFrost` remove tokens printing no such
clause. Measured over 797 records: exactly one token emits a leave clause
(Sigil of Fate) and **nothing in the pool creates it**. The partition is
pinned BOTH SIDES (v4.17) — pinning the payers alone cannot see a name
leaving the list.

**AND v3.57's RECORDED REASON WAS STALE IN ITS FIRST HALF.** It said
`fx.onLeave` has exactly one caller; `sweepArena` became a second at v3.20.
**A recorded reason is only as good as the day it was measured** (v3.69).

**THREE SABOTAGES PROVED NOTHING BECAUSE THE FIXTURE COULD NOT EXPRESS THE
BUG** (v3.62). Inside `applyAnswer` the actor is ALREADY borrowed to
`p.side` twenty lines above the payout, so a sabotage reading the ambient
actor there is a no-op; `destroyFoeToken` is the one route where destroyer
and controller genuinely differ, and that is where the seat drills live.
Two more exits were wired and **undrilled** — one of them `sweepArena`,
which already worked and which the collapse could have broken silently.

**AND THE ROUTE WAS COUNTED** (v3.84): `leave` reads **126 in 210 games**.
It counts EVERY exit deliberately, because the forced half reads ZERO —
measured, Condemn is named 88 times in 24 games and every one is a PITCH
or a BLOCK, since `sparring.act` ranks non-attacks last (v3.80). A counter
narrowed to that half would print a 0 that is about the POLICY, and a
number in that block means a feature FIRED (v4.17).

### THE LEDGER OUTRANKS THE GREP IN BOTH DIRECTIONS (v4.27)

v3.00 made that relation ONE-WAY — a status short of `live` is never
"likely handled" however loud the source is, which is what stopped
suspense being downgraded from a drawback nobody had built. **The reverse
was left to a mention count**, and that is wrong for exactly the keywords
this project builds best.

*"[TALENT] Fusion"* is a **FAMILY**: the parser reads the talent off the
printed line, so the engine says `fusionCost` and **never "ice fusion"** —
naming it would be the golden rule broken at the keyword level. `npm run
sweep` therefore answered ZERO mentions and reported a mechanic firing 44
times per 210 games as *"almost certainly absent."*

**`live` IS AN ASSERTION, NOT A CLAIM.** `test/ledger.test.js` holds every
live entry to being named by the engine — and a generically-built one to
naming the **identifier the engine does carry**, so the exemption is
EARNED rather than a way to silence the check. Measured first: exactly two
keywords move, both that case, and eight cards with them.

**AND THE CONTROL FOR THE OTHER HALF WAS VACUOUS.** Its first draft
guarded on `if(/pending|unreviewed/)` over a keyword that had since gone
`live`, so the assertion never ran and dropping the demote half came back
SILENT. It picks its keyword BY STATUS now and fails if none can express
the bug — v3.98's *ask for the refusal*, in a drill.

### A REPORT THAT READS THE DOCUMENTATION (v4.27)

`failstates.js`'s source scan counted **comments** as well as code, and
the bill came due within the hour: writing v4.27's own `APP_VER` comment
— which names the keyword it is about — took *"ice fusion"* from **0
mentions to 1** and turned a drill that pins the premise red.

A keyword named in a comment is not a keyword the engine CARRIES, which
is the entire question the count exists to answer. **MEASURED BOTH WAYS**
(v3.33): nine keywords cross the threshold of 3 when comments go, seven
are `live` (graded by the ledger regardless), one is `pending` (never
promoted either way), and **exactly one verdict moves** — `cloaked` 9 →
2, which is the honest grade for a `partial` whose display half is
deliberately unbuilt.

**THE TWO v4.27 CHANGES COMPOSE**: the ledger promotes what this project
has CLAIMED, and the grep counts only what the engine SAYS.

**AND THE ANCHOR IS A STATED CHOICE, NOT A DRILLED GUARD.** `//` is
stripped at line start only — `https://` is not a comment and a split
card is literally named *"Burn Up // Shock"* — and measured, no keyword's
count changes either way. Recorded as such rather than pretending a drill
covers it (v3.67, v4.11: a guard that cannot express a bug is dead code
that reads like a rule).

### THERE IS NO DECK-OUT LOSS IN FLESH AND BLOOD (v4.26)

**CR 4.5.3** lists every way a player loses and there are exactly three:
life to zero or no hero at all, an effect that says so, and concede. An
empty deck is not on that list.

`judge.js` deleted the invented fatigue loss at **v2.45** and wrote down
why; **the trainer kept it for four dozen versions** — so the invented
rule lived on the board a PLAYER USES while the CR-exact board had it
right. v3.01's one-board shape with the sign that matters, **because a
trainer TEACHES**.

**THE RECORD'S REASON NEVER REACHED THE THING IT EXCUSED.**
`tools/approx.js` justified leaving it on the grounds that *"seat 1
reshuffles, so this is a decision about SOLO PLAY rather than a rules
fix"* — a fact about the DUMMY, when the rule being broken is **the
PLAYER's** loss condition. **A reason that does not reach the thing it
excuses is not a reason** (v3.69, one record over). When a record
justifies a gap, check the justification is about the same thing as the
gap.

A decked-out solo game still ENDS, because the dummy still swings every
turn — it ends the CR's way. **And the feed says so**, in the same words
judge has used since v2.45. The `open` record's probe went RED the day
the gap closed, which is what a `stated`/`open` record is FOR (v4.02);
the ledger moved open **9 → 8**, closed **8 → 9**.

**AND THE FIELD THAT NAMED IT WAS DEAD.** `sd.fatigue` was in
`SIDE_FIELDS`, in `makeSide` and on the wire, and **read and written by
NOTHING, ever** — `sd.rune`'s shape (v3.82) one invented rule over, and
worse in one way: it was not even the mechanism, which set `game.over`.
Retired; symmetry ledger **51 → 50**, `WIRE_V` **7 → 8**.

### THE WIRE VERSION AND THE PAYLOAD SHAPE ARE PINNED TOGETHER (v4.26)

`WIRE_V`'s own header says *"bump for any change to the payload SHAPE"*
and **nothing held it to that**. Three versions have moved it by hand
(v3.82, v4.23, v4.26) and **a fourth that forgot would be SILENT** —
measured, dropping this version's bump back to 7 failed no drill in the
project.

**WHAT BREAKS IS NOT THE DECODE.** The lists are read by NAME, so a stale
key rides through the diff harmlessly. It is the **FINGERPRINT**: a peer
whose side carries one extra field hashes differently from one whose side
does not, so two honest peers desync on the opening state and
`diffPaths` reports a field neither can do anything about. The handshake
exists to refuse that pair and can only do so if the number moved.

**PIN THE TWO SPELLINGS TOGETHER** (v3.81) — the version, and a DIGEST of
the shape. A shape change with no bump fails, **and so does a bump with
no shape change**, which is the half that keeps the number meaningful. A
reorder of a zone list is correctly SILENT and that is drilled too: a
guard that fires on a non-change is a guard people learn to edit past.

### A MANDATORY WATCHER ON SOMEBODY ELSE'S HIT (v4.25)

> *"When a Mechanologist attack action card you control hits a hero,
> destroy this and deal 4 damage to them."* — BOOM GRENADE ×3

v4.24 made this REFUSE, because `fx.onHit` means *"when THIS hits"* and
is read only from `pend`, which an ITEM never opens — so the clause read
`run`, counted as covered, and did nothing. **A recorded refusal is a
DEBT** and this discharges it; third one this cycle.

**THE SUBJECT GOES THROUGH `attackQual`**, so no qualifier vocabulary is
invented, and **THE ROUTE IS THE QUALIFIER'S JOB**: a weapon carries no
Action on its type line and an ally carries neither, so both are excluded
by the printed restriction rather than by a `from` check the card never
asks for (v3.77, one card over).

**THE PRINTED DESTROY IS SPLIT OFF, NOT READ AS PAYLOAD.**
`classifyClause("destroy this and deal 4 damage to them")` answers
`[["dmg",4]]` — the drawback dropped — so reading the tail whole files a
`full` whose payoff is an **unbounded repeatable 4 damage**. It rides as
`selfDestroy`, exactly as v4.23's `ctrTick` carries its counter removal.

**THE WATCHER IS NOT THE CARD BEING PLAYED** (v3.33, v3.55), so the scan
covers **gear AND arena** — and the gear half is LATENT, measured (the
pool's one record is an Item), so it is drilled with a synthetic or the
sabotage that drops it is silent.

**`false` AND `null` ARE TWO ANSWERS AND ONE `!q` COLLAPSED THEM.**
`attackQual` says `false` for *"a restriction I cannot read"* and `null`
for *"nothing restricts this"* — and `qualMatches` answers TRUE for a
falsy qualifier by design, so a `false` reaching the fire site fires the
watcher off **every attack in the game**. v3.31's and v3.87's rule, a
third time; blast radius after the split, zero records.

**AND A GUARD COPIED FROM A SIBLING INHERITS ITS DEAD HALVES.** `||
pay.ops.some(o => o[0] === "noop")` sat beside the status test here and
in v4.23's `ctrTick`. It cannot express a bug — `classifyClause` answers
`null`, `run` with ops, or `NOOP(why)` — and **that premise is a DRILL**
(`test/agentcost.test.js` drives every distinct pool clause), so it was
deleted from both rather than kept as rules code that reads like a rule
(v4.11, second outing). The LIVE half is `status !== "run"`, and a
`"dominate"` payload is the fixture that reaches it.

Exactly **3 records move**, all Boom Grenade, `part → full`. The route
fires **15 times in 210 games** and has its own `selfplay.js` counter
(v3.84), whose phrase is pinned against the engine's (v3.81).

### ONE SCAN, TWO CONSUMERS — AND UNFAIR IS GENUINELY 0 (v4.25)

**Found by running `npm run sweep` at the END of the ship chain**, where
`UNFAIR` still read 1 and named Boom Grenade's **crank** — a keyword
built and drilled at v4.24, with 15 drills of its own.

`failstates.js` grades a no-op keyword partly on how often the SOURCE
names it. **v3.00 fixed that scan after finding it aimed at `index.html`
— the file the card semantics left at v2.53 — and fixed the ONE consumer
it was looking at.** `tools/sweep.js` kept its own copy, still reading
the trainer alone, and passed that copy back INTO `FS.failStates`:

| | crank mentions | verdict on the same card |
|---|---|---|
| `npm run sweep` | 2 (index.html) | **sev 3 · "it is a DRAWBACK"** |
| `node tools/failstates.js` | 16 (engine) | sev 1 · "the trainer names it (verify)" |

**One grading function, two scans, two verdicts — and the block this file
tells a reader to act on was produced by the wrong one.** v3.35's rule
(when a census exists, grep for every consumer of it) and the no-mirror
rule, in a pair of tools. `FS.sourceMentions` is the one body now.

**AND THE UNION WAS THE WRONG SHAPE, WHICH THE MEASUREMENT DECIDED.**
sweep's counter carries a first-word fallback for a TOKEN NAME (the
trainer calls the Bloodrot Pox token plain *"Bloodrot"*); folded into the
KEYWORD count it moved a card on a lie — *"Lightning Fusion"* falls back
to *"lightning"*, which the engine says 35 times about a class, a talent
and a token. **Measured both ways before choosing** (v3.33): exactly one
card moves and it moves wrong. The fallback is opt-in (v3.58) and the
CLI's report is byte-identical across the extraction.

Three cards move and every one is honest: Boom Grenade **UNFAIR →
verify**, Uphold Tradition's *Cloaked* **WRONG → verify** (built at
v3.99), and the two Briar *Lightning Fusion* cards **verify → WRONG**,
which is right — that keyword is genuinely unbuilt and the strict count
says 0.

### A `noop`'s REASON IS THE PLAYER'S LINE (v4.24)

`runOps` does `L(n, \`${srcName}: ${v}.\`)` for every `noop` op, so the
reason string has **two readers** — the audit, which wants to know the
clause is accounted for, and the PLAYER, who is being taught the game.
Nothing was holding it to the second.

**FOUND BY DRIVING A NEW ONE.** v4.24's first draft of the crank noop
read *"live — v4.24; the offer is made as the permanent enters the arena
(parser.crankCost)"*, and the first driven game printed it into the feed
under the card's name. Censused, TWO more were already there — a version
number plus the name of a training prop retired at v2.71 (dominate ·
intimidate), and a module path (Uphold Tradition).

**IN A TRAINING SIM THE FEED IS THE LESSON**, so a line that reads like a
code comment is the sev-2 category the player TRUSTS. `test/noopvoice.
test.js` is the standing census — v4.21's rule, fix the family rather
than the three you found — and it is a DERIVATION rather than a pin,
because the reasons are prose and pinning the SET makes every reword a
test edit. What is pinned is the fault count at ZERO, with the scan
proved alive against a control string.

**A REWRITE MUST NOT EMPTY THE CLAIM.** A `noop` asserts that something
reads the clause (v3.59), so each rewritten reason still names the moment
or the mechanism — just without naming a file.

### CRANK — AN OPTIONAL SELF-COST PAID IN COUNTERS (v4.24)

> **Crank** *(As this enters the arena, you may remove a steam counter
> from it. If you do, gain an action point.)* — SDA023, fetched and read

**TENTH TIME READING THE PRINTED CARD FIRST HAS PAID.** The printing
names the MOMENT (as it *enters*, not when it is played), the kind, the
amount and the payload; the 2026-07-25 ruling had the shape without the
moment and its *"needs the prompt sheet"* had been false since v2.17.

**IT IS WHAT MAKES v4.23's CLOCK A DECISION** rather than a countdown —
and it is the reverse of the reprieve, where the counter has no other
consumer and declining is strictly dominated. That one is taken without
asking; this one is a real prompt.

**THE COST LEAVES AS DATA — THE FOURTH VERB.** `spendCtr` on the `pay`
spec, beside the tap, the hero tap and the destroy. A spec only carries
fields `buildPrompt` knows about (v2.34, v3.33, v3.91, v3.93).

**AND IT IS OFFERED AFTER `ctrSelf` PUTS THE COUNTER ON**, because the
card prints *"enters the arena WITH a steam counter"* on the line below
the keyword. Both entry points — played from hand, and minted by `runOps`
— go through one body, which is v3.07's *"a token carries its own clock"*
one field over. The token half is LATENT and measured: exactly two pool
tokens print an enters-with-counters clause and neither has a creator.

### AN ON-HIT TRIGGER HAS A SUBJECT (v4.24)

`fx.onHit` means *"when THIS hits"*, and the test for it was a bare
`/\bhits?\b/` over the condition — so any `when …hits…` clause became the
RESOLVING card's own trigger whatever the sentence named. v3.63's *"a
damage clause can name a subject"* one clause up, and v2.33's Bull's Eye
Bracers trap in a trigger instead of a payload.

**MEASURED — the pool prints SEVEN distinct on-hit subjects and FOUR are
third person:** Arakni's dagger drain (v3.77) and Refraction Bolters
(v3.93) are built on their own routes and never reach the matcher,
Nasreth's payload has no reader, and **Boom Grenade's was filed into
`fx.onHitHero`** — a list read only from `pend`, which an ITEM never
opens. The clause read `run`, counted as covered, and did nothing.

**IT REFUSES, AND THE REFUSAL IS THE HONEST REPORT.** The payload reader
also silently drops the printed *"destroy this"*, so claiming the clause
would file a `full` whose payoff is an unbounded repeatable 4 damage.
Exactly 3 records move.

### A PRICE THE POLICY CANNOT WEIGH IS NOT NO PRICE (v4.24)

`payCostSpec` sets `cost: 0` when the price is the PERMANENT ITSELF
(v3.93), and `payPolicy` opened with `cost <= 0 → true` — *"free from the
floating pool, nothing is given up"*. **That claim is false for three of
the four cost verbs the `pay` sheet carries**, so both of v3.93's Legs
pieces were destroyed every time the offer was made.

**THE STANDING POLICY IS TO DECLINE WHAT CANNOT BE WEIGHED** —
`sparring.js` states it twice for boost, with the reason: declining can
never make the seat stronger than printed. It is guarded by SHAPE rather
than by verb, so the next cost verb inherits the answer (v3.43).
**BOOST LEFT THAT RULE AT v5.37**: the seat CAN weigh it, because the
deck's order is hidden and its composition is not (`judge.boostShare`).

### A PERMANENT ON A COUNTER CLOCK (v4.23)

> *"This enters the arena with 3 steam counters. **When this has none,
> destroy it.** Once per turn, when you **boost** a card, remove a steam
> counter from this and gain {r}."* — HYPER DRIVER, `tier: full`

Eleven pool records across four cards print the same three-part machine —
ENTER, TICK, EMPTY — and only one card ran it.

**HYPER DRIVER READ `full` AND DID NEITHER HALF.** Its tick parsed to a
bare `[["res",1]]` — the payload with the trigger, the once-per-turn
limit and the counter removal all eaten by the unanchored *"gains {r}"*
matcher — so the {r} landed **once, on PLAY**, the counters never moved
and a printed three-use engine never expired. **LIVE in Dash's deck.**

**THE `noop` DESCRIBED A SIBLING — v3.16, EXACTLY.** *"When this has
none, destroy it"* was credited to a reader that exists for **Malefic
Incantation only**, as an inline regex over raw text inside `execute`
(v3.58) — and four Hyper Driver records printing the identical sentence
inherited the claim and none of the behaviour.

**AND THAT INLINE READER KEPT A SECOND COUNTER STORAGE.** `b.verse` on
the board ENTRY, beside the `counters` bag every other counter uses.
`CTR_KINDS` gains `verse` — which it may **because** `ctrTick` consumes
it (v3.55's closed vocabulary working, not being widened) — the entry
field is retired, and `WIRE_V` goes **6 → 7** for v3.82's `sd.rune`
reason: a v6 peer ships `verse` and writes nothing into the bag, so a v7
client reads a clock with no counters and the aura sits there forever.

**THE REPRIEVE IS A PRINTED DRAWBACK THAT WAS SKIPPED.** Four records
print *"destroy this UNLESS you remove a \<kind\> counter from it"* and
the clause refused whole, so both grenades were IMMORTAL (sev-3). It
rides as a third element on the `selfDestruct` op — the same relationship
the payout half has with *"…destroy this, THEN X"* one printed word over
— and is read off the card in `sweepArena`, never carried on the entry.

**IT IS TAKEN WITHOUT ASKING, AND THAT IS A MEASUREMENT.** CR 4.2.1 gives
nobody priority in the start phase (v3.09 settled the same question for
Bloodrot Pox at the other end of the turn), and **every card in the pool
that reads a steam counter names its OWN permanent** — so nothing can
spend the counter the reprieve is holding and declining is strictly
dominated.

**`enterCounters` WAS DEAD.** `runOps` stashed it as `_enterCounters` and
**nothing read that field, ever**. One op, one write, no reader; deleted.

**THE ORDER OF TWO TRIGGERS ON ONE BOOST IS A DECISION, SAID OUT LOUD.**
Crankshaft and Big Bertha PUT a steam counter on a Hyper Driver and the
Driver's clock REMOVES one; both fire on one event and CR 4.1.8a gives
the order to the controller, which this project does not model. **v4.23
ticked the clock FIRST and was wrong** (corrected v4.67): its reasoning held
only for a Driver on the board with NO counters, which no game can reach.
At one counter, tick-first destroys the Driver before the put lands, so the
put goes first. See v4.67.

**"WHEN THIS HAS NONE" IS A TRIGGER, NOT A STANDING STATE TEST**, so it
is asked at the removal that could have emptied the bag — which is what
the printed *"when"* says, and what keeps a permanent created with no
counters from evaporating on sight. The teardown is `sweepArena`'s third
`when`, so the graveyard filing, the payout and the `arcShield`
re-derivation are shared rather than written twice. **The inline walk
never filed the spent aura at all** — a card in NO zone, which
`invariants.js` cannot see, because a card in TWO zones is an error and
one in none falls out of the census silently.

**AND THE TICK NEEDED ITS OWN PREFIX GUARD** (v3.59, v3.99, v4.21 — third
time): a triggered line must not be claimed by a loose matcher below,
gate and cost and all.

**TWO SABOTAGES FOUND MY OWN DRILLS FIRST.** Every pool clock removes
exactly ONE counter, so hardcoding the amount is silent against every
real fixture (v3.32, eleventh outing) — a synthetic printing two is what
sees it, in the parse AND in the sweep. And the bare-*"none"* fold's
first draft read the kind off `fx.ops`, which these whole-card scans run
BEFORE the per-clause loop fills (that is what `handled` is for), so the
lookup answered for no card at all.

### OVERPOWER — A THIRD CAP, AND A THIRD COUNTED SET (v4.22)

> *"…this gains **overpower**. (This can't be defended by more than 1
> **action** card.)"* — DYN229, fetched and read

**TRY THE PRINTING — NINTH TIME.** The ledger had it *unreviewed, "needs
CR wording"*, and there was no question to ask.

**THREE SOURCES, THREE COUNTED SETS, AND NONE IS THE OTHERS' DEFAULT.**
dominate counts cards **from hand**, Confidence counts **non-block**
cards (a declared equipment counts), and this counts **action** cards —
which an equipment, a Block card and a Defense Reaction all are not.
v3.64's rule holds: **the counted set is read off the printed word.**
`isActionCard` asks the STRUCTURED ARRAY, because *"Reaction"* contains
*"action"* (v2.44).

**THE GATE WAS THE WHOLE BLOCKER** — `gainKw` has accepted the keyword
since it was written. *"If you control a Spectral Shield"* is the pool's
**only** refusing clause of that shape, so the NAME is read off the line
(v3.21) and answered by `boardEntryNamed` (v3.86). **`seismic` one line
above it is the same question with one card's name written into the
parser** — the golden rule broken at the condition level.

**AND THE RECURSION HANDED ITS INNER CALL THE LOWERCASED TAIL.** v3.53's
lesson one recursion deeper: `classifyClause` matches on the lowercased
clause, so recursing on that capture strips the capitalisation that is
the only thing telling a NAME from a common noun. Measured: exactly three
records move, all Spectral Rider. **And a first probe reported Astral
Etchings refusing too** — its clause is claimed by a RAW whole-card scan
in `fxParse`, never by `classifyClause` (v3.56, the same trap v4.21's own
drill hit one version earlier).

### A SEAT'S POSSESSIVE IS `sv`'s MISSING TWIN (v4.22)

The new gate's feed line needs a possessive, and the second-person debt
ledger caps `effects.js` at 52 literals. **That refusal was right, and
the answer was not to spend the allowance.**

**MEASURED: THIRTY SITES BUILT ONE BY HAND.** Seat 0 is literally named
*"You"* (v2.83), so `${act(n).name}'s` reads **"You's board"** on the
board a player uses — and `${foe(n).name}'s` reads it whenever seat 1 is
the actor, which it has been since v2.71.

**THE GAP WAS ALREADY RECORDED IN THE SOURCE**, above the one site fixed
earlier: *"Three older sites in this file still say it."* **A recorded
gap is a debt** (v3.61), and it came due sideways — through a card change
that was not looking for it.

**`game.sp` INFLECTS THE NAME; IT DOES NOT REPLACE IT WITH "YOUR."**
v3.46 moved deliberately the other way, so both rules hold at once: the
seat is named, and the grammar agrees with the name, because seat 0's
name possesses as *"your"*. **Only the seat-0 case moves** — a hero name
keeps the apostrophe-s the feed has always printed. **A CARD's possessive
is untouched**, because a card's name is never "You" and sweeping it
would widen a fix past the shape it was measured for.

**AND NEITHER INSTRUMENT COULD SEE IT.** `npm run play`'s SECOND-PERSON
counter spells the VERB case (`/\bYou [a-z]+s\b/`) and a possessive is
the same family one part of speech over — v3.81, again. It could not have
reached it regardless: **the harness names both seats after heroes**, so
`act(n).name` is never "You" there. The source census is what sees this
one.

### FIX THE FAMILY, NOT THE TWO MEMBERS YOU FOUND (v4.21)

v3.99 gave `quickstrike` and `rupture` the keyword-prefix guard
`reprise`/`surge`/`high tide` already had, and stopped at the two it had
found. **Censused, the pool prints ten prefixes and two more were still
being eaten** — Static Shock's `Lightning Flow` and Banneret of
Salvation's `Solflare`, both `tier: full`, both parsing to a **bare
unconditional op fired on PLAY** with the trigger and the gate gone.

**WHEN YOU FIX TWO MEMBERS OF A FAMILY, CENSUS THE FAMILY.**
`test/prefix.test.js` is that census: it pins the ten prefixes the pool
prints, and asserts no prefixed line carrying a gate reaches the CARD as
plain `fx.ops`. A new keyword now fails a drill instead of walking into
the same bug.

**STRIP AND RECURSE, NEVER A READER PER KEYWORD.** Both printings were
fetched and read and neither carries reminder text, so the keyword is a
NAME for an ability the card spells out in full — handed the rest of its
own line, `classifyClause` reads Static Shock in full and nothing is
invented. **An unreadable remainder REFUSES** (v2.29) rather than falling
through, which is the whole defect: Banneret drops to `none` and stops
granting 1{h} on play.

**THE BOUNDARY IS MEASURED, NOT CAUTIOUS.** The first draft listed all ten
prefixes and moved **28 parses across twelve cards**, because `crush`'s
reader lives BELOW the catch-all — stripping the prefix took the clause
away from `fx.crush`. **Measuring the blast radius both ways** is what
caught it (v3.33); the count alone read as a big win.

**AND A CENSUS MUST ASK THE FUNCTION THAT HOLDS THE READER** (v3.56).
Its own first draft ran each line through `classifyClause` in isolation
and reported the two Unity cards — whose clause a RAW scan inside
`fxParse` claims first, into `fx.defSelf` (v3.27). **Ask what the CARD
ends up with.**

### A KEYWORD IN THE VOCABULARY THAT NOTHING CONSUMED (v4.20)

`piercing` was in `parser.js`'s `KW_VOCAB_SRC` — so `printedKw` answered
for it and a card could be qualified *"with piercing"* — and **nothing in
the engine read it**. That is the `noop` blind spot one layer up: the
keyword was CARRIED, so every predicate about it worked, and the mechanic
did nothing.

**TRY THE PRINTING — SIXTH TIME IT HAS PAID** (v3.32, v3.54, v3.66, v3.78,
v3.99). The AAZ010 face of Drill Shot prints what the database omits:
*"(If this is defended by an **equipment**, this gets +N{p}.)"* Fetching
one card image and reading it settled a keyword the ledger had marked
*"needs CR wording"*.

**IT IS `perEquipDef`'s FLAT TWIN.** Fender Bender's is +N for EACH
equipment; this is +N if there is at least one. **A drill at 0 and 1
equipment agrees under both readings** — the 2-equipment row is the only
one that tells the ops apart, which is v3.92/v3.99's pair-either-side rule
about a threshold, here about a multiplier.

> **AND THAT COMPARISON WAS DRAWN AGAINST A READER WITH NO CARD (v4.48).**
> `perEquipDef` was anchored on *"where X is the number of equipment
> defending it"* and Fender Bender prints *"for each equipment defending
> it"* — so it had **ZERO pool emitters** and its fire site had never once
> run. The distinction this entry makes is real; the twin it names was not
> reachable. Both read correctly now — see "FOR EACH" IS THE WORDING THE
> DATABASE PRINTS.

**THE READER ALREADY EXISTED** — `equipDefenders` has reached `linkPumps`
from BOTH boards since it was written, and `pend.lateOps` is where
`perEquipDef` already waits for the same fact. Before building machinery
for a shape, check whether the machinery is the shape you already have
(v3.58, v3.73).

**THE CONDITION LOOP RUNS BEFORE `pend` IS BUILT** (v4.04), so a
conditional grant collects in `_condPierce` beside `_condSelf` — **and the
first draft read that collector at the `pend` site, where its sibling is
DELETED forty lines earlier.** Every parse assertion passed while the card
went on doing nothing. v4.09's rule, second outing: **check where the
state you write is cleared.**

**AND THE PRINTED RESTRICTION RIDES ON BOTH OPS.** Puncture's *"target
sword or dagger attack gets +3{p} and piercing 1"* is one sentence naming
one target; a grant with no qualifier matches everything (v3.43), so a
piercing without it pierces with a bow.

### AN ESCALATING LADDER IS N GATES, NOT ONE (v4.19)

> *"When this attacks, if you control **2 or more** Draconic chain links,
> this gets **go again**, **3 or more**, your attacks are Draconic this
> combat chain, **4 or more**, this gets +2{p}."* — ENFLAME THE FIREBRAND

`classifyClause` splits an if/when clause on the FIRST comma and recurses
into the gate, so the head gate read and the loose pump matcher below then
claimed the rest of the sentence — the **LAST** payload on the **FIRST**
gate. The whole parse was `{cond: "drac2", op: ["self", 2]}`.

| at | printed | engine did |
|---|---|---|
| 2 links | go again | **+2{p}** — the FOUR-link payload |
| 3 links | your attacks are Draconic | nothing |
| 4 links | +2{p} | nothing more |

Stronger than printed in the power, weaker in the action point, the middle
rung gone — **and it compounds**, because `dracLinks` feeds Fai's own
discount, every `dracN` gate and Mounting Anger's bound. Fai decks it.

**A SUBSTITUTED PAYLOAD IS THE ONE SHAPE THE SWEEP CANNOT SEE.**
`COND-BYPASSED` needs an unconditional TWIN to compare a gate against; when
the payload is moved onto the wrong gate rather than duplicated there is
nothing to compare. v3.57's lesson, about a threshold instead of an op
dispatcher — and coverage read the card `full` throughout.

**EVERY RUNG GOES BACK THROUGH `classifyClause`.** The continuation carries
only a NUMBER, so each rung is rebuilt as the head's own printed condition
with that number substituted. **`drac3` and `drac4` needed no evaluator** —
the answer reads its threshold off the condition's NAME (v3.88) — so the
ladder invents no gate vocabulary and no payload vocabulary at all.

**AN UNREADABLE RUNG REFUSES THE WHOLE CLAUSE, AND IT MUST REFUSE RATHER
THAN FALL BACK.** Driven against a synthetic whose middle rung has no
reader, simply declining the ladder handed the clause back to the path
that reads it wrong — **the fallback IS the bug**. The clause is marked
UNREADABLE instead: weaker than printed and visible in the audit, which is
the direction v2.29 chose for every unreadable payload.

**`dracChain` IS THE STANDING TWIN OF `dracNext`** (v3.87, one grant over).
*"Your NEXT attack this combat chain is Draconic"* is SPENT by the attack
that takes it — v4.06 built that spend after a standing read made every
later attack Draconic — and *"your ATTACKS are…"* is never spent. Two
printed rules, two records, and `closeChainGrants` expires both for both
seats. Never spent means **that sweep is its only exit**.

**FOUR ROWS, NOT TWO.** A drill at 0 and 4 links agrees under both the
broken reading and the correct one at the extremes; the pair either side
of each printed threshold is what tests anything (v3.92, v3.99), and the
**2-link row is the one that bites**.

### A FIX FOR ONE MATCHER IS NOT A FIX FOR THE SHAPE (v4.18)

> *"Target attack with **stealth** gets +3{p} **and go again**."*
> — STAINS OF THE REDBACK ×3, Arakni's deck, every one `tier: full`

**v3.99 BUILT EXACTLY THIS READER ONE MATCHER OVER** — on the SELF-pump
(*"this gets +1{p} and go again"*) — and measured its five claimants
carefully enough to exclude three of them by name. That census was right
**about that matcher**. The same printed shape on the TARGETED pump was
never asked about, so CR 5.3.5's action point was dropped on all three
printings.

**v3.53's rule inside the family v3.99 had just been working in.** When you
widen a matcher for a printed shape, **grep for the other matchers that
read the same shape** — the sibling is usually twenty lines away.

**NOTHING NEW WAS WIRED.** `effects.attackRx` grants the TARGET's go again
off `fx.ga` + `fx.gaQ` (v3.74) and `fxParse` sets both from a bare
`["ga", n, q]` op — one optional group, one pushed op. **The grant carries
the head's own qualifier**, because one printed sentence names ONE target
and gives it both, and an absent qualifier matches everything (v3.43).

**THE NEAR-MISSES ARE REAL POOL CARDS, WHICH IS RARER THAN THE SYNTHETIC.**
Three records print *"gets +N{p} and \<something\>"* and none prints the
keyword — **Puncture**'s *"and **piercing 1**"* puts a keyword in exactly
the go again's position, and Scar Tissue and Spike with Bloodrot follow
the *"and"* with a quoted ability. Testing for *"and anything"* claims all
three.

**AND THE COVERAGE NUMBER CANNOT MOVE, WHICH IS THE POINT** (v4.12's
lesson, one grant over). The card was already `full`; the sweep is blind
because this is WEAKER than printed. Only reading the printed words next
to each other finds it.

### ASK WHAT THE PARSE GRANTS, NOT WHAT THE FLAG SAYS (v4.18)

The audit's *"text mentions go again but no clause parses it"* flag names
**15 cards**. Driven — walking each whole parse for a `ga` op or a truthy
`ga` field — **fourteen were correct**, the grant carried somewhere
`fx.ga` is not:

| carrier | cards |
|---|---|
| a powCard route (`attackRx`, `instant`) | Bolt'n Boots · Stalker's Steps · Compass of Sunken Depths |
| `arsenalUp` · `payCost` · `optCost` · `millCost` | Swift Shot · Refraction Bolters · Jack Be Quick · Jittery Bones |
| `auraWeapon.gaWithCounters` | Cosmo |
| read as a **CONDITION**, not a grant | Frailty Trap · Lair of the Spider (`defGA`) · Rush of Power (`hasGa`) |

**A FLAG LIST IS A LEAD LIST** (v3.17, v4.00), and this one over-reports in
the safe direction. What separates the real gap from the noise is asking
**whether the parse grants a go again ANYWHERE**, which is a fifteen-line
walk over the whole `fx` object — never reading the flag, and never a
hand-picked list of fields.

**A HAND-PICKED FIELD LIST REPORTED TWO BUILT CARDS AS UNBUILT.** The
first version of that walk checked a dozen field names by hand and omitted
`arsenalUp` and `auraWeapon`, so Swift Shot and Cosmo came back empty and
looked like gaps. **Enumerate every set field; do not name the ones you
expect.** Check your own fixture — and the same pass had `assert.equal(pend.ga,
undefined)` fail against a correct engine, because the field is an explicit
`false`.

### A FAULT IS NOT A ROUTE, AND THE REPORT SAID IT WAS (v4.17)

`npm run play` prints two things a reader is told to act on, and they mean
**opposite** things:

| block | a number there means |
|---|---|
| the SUMMARY LINE | something is **WRONG** |
| ROUTE COVERAGE *(times a feed line matched)* | a **FEATURE FIRED** |

The split between them was a hardcoded list of ONE name, so v4.15's
`SECOND-PERSON` counter landed in the route block. **Driven against a
sabotaged `svName`** — every seat-0 line reading *"You soaks"* — the
report showed **78 faults, three zeroes on the summary line, and the fault
sorted to the TOP of the features-working list.**

**v3.81 WITH THE SIGN FLIPPED.** There a fault counter spelled the wrong
word and reported zero; here it reports a real number in the column that
means the opposite. And **v4.03 fixed the OTHER HALF of exactly this** —
the ROUTE list was made DERIVED after two counters printed nowhere — and
left the exclusion beside it typed.

**THE CENSUS IS ONE SPELLING, BESIDE THE COUNTERS** (`selfplay.FAULTS`),
and the two decisions the report makes about it moved there with it:
`summaryLine` names **every** fault, because those numbers are what this
file tells a reader to read, and `routeNames` excludes every one. Both
were inline in the report and neither was drillable there — **a source
slice rots where a rule moves** (v3.22, v3.28, v3.94) — so
`test/tourney.test.js` DRIVES them with synthetic counts.

**AND THE SPLIT IS PINNED AS A PARTITION, BOTH SIDES.** Pinning the faults
alone cannot see a name **LEAVING** the list, because every drill builds
its fixture FROM `FAULTS` — a shrunken census is one the drills stop
asking about. Pinning the ROUTES too is what makes a removal fail, since
the name has to land somewhere. **Which side a kind belongs on is a
JUDGEMENT and no scan can make it**, so it is a pin rather than a
derivation: moving a name is a deliberate edit, which is the moment
somebody states what the counter means.

**BOTH HALVES ARE ASKED** (v3.98). Every fault is driven PRESENT and
non-empty — a check that only ever sees a fault at ZERO passes vacuously —
and the route half is the positive control, because `routeNames` returning
`[]` satisfies the fault half perfectly and deletes the coverage v4.03
built.

### SWEEP THE SENTENCES THAT STATE A COUNT (v4.17)

**A doc claim is a test with no assertion** (v3.41), and this file carries
two kinds of count: a **historical** one pinned to its version (*"258 →
264 full"*) which is correct as written forever, and a **live** one in the
present tense, which rots. Two of the live ones had:

| said | is |
|---|---|
| `npm test` — *"currently 2264 drills"* | **2305** |
| `data/pool.json` — *"764 records"* | **797**, for seventeen versions |

**THE SECOND IS THE ONE THAT MATTERED**, because that sentence was the
**only place the number lived** and it describes the fixture every other
drill in the suite stands on. So `test/loader.test.js` pins it — with the
**CLAIM**, not the number alone: a pool of 797 records missing one deck
entry is the same number and a broken fixture. It asserts that every card
a match can DEAL resolves out of the pinned file with **no live database
in the process**, and it is deliberately **UNGATED** while every other
drill in that file skips without a cache — because *the suite needs no
network* is exactly the property it states.

**AND THE LESSON LANDED ON ITSELF.** The corrected drill count was first
written **2304** — measured before the last two drills of this very
version existed — and was stale by one before it was committed. **A live
count is only true at the moment it is taken**, which is why the sentence
above now carries the command that reproduces it rather than only the
number.

**AND A SABOTAGE THAT DOES NOT APPLY REPORTS SILENT.** Two of this
version's nine did: one missed on a shell-quoting escape, and the pool-drop
named a card that is not in the pool. **Check that a sabotage APPLIED
before believing a drill is weak** (v3.50, v3.87) — third and fourth time.

### THE SAME MARK, THE OTHER PRINTED WORDING (v4.16)

> *"if this **IS ATTACKING** a marked hero"* — read for versions
> *"when this **ATTACKS** a marked hero"* — GRAPHENE CHELICERA, refused

v3.36's and v3.65's rule: the database prints **both** spellings, and an
anchor that knows one is a card waiting to be found. Here it was the
token v4.15's `equipTok` had just made reachable — the sweep's *"unread
and barely named"* token block goes **3 → 2**.

**`atkHero` IS LOAD-BEARING, NOT DECORATION.** The `marked` evaluator
asks `foe(n).marked` — a state on the opposing **HERO**, not on the
attack-target — so without the flag this grants its go again off a swing
at an **ALLY** whenever the hero happens to be marked, which is what
v3.46 built the flag to stop. And the flag line three hundred lines up
matches a BARE *"a hero"*, so it is set where the qualifier is read.

**THREE HALVES, NOT TWO.** Marked grants it, unmarked does not, and an
ALLY never does — a two-case drill cannot see the third, and the third is
the one the gate exists for.

**AND THE QUALIFIER IS `marked`, NOT "any word in that slot."** No pool
card prints a second one, so widening the anchor is SILENT against every
driven fixture; the near-miss is synthetic (v3.73), because an unread
qualifier read AS the mark grants off a state the card never names.

### EQUIP A TOKEN — A MINT WITH A DIFFERENT ZONE (v4.15)

> *"Equip a Graphene Chelicera token."* — ORB-WEAVER SPINNERET ×3, and
> Arakni's Orb-Weaver Agent

**MEASURED**: four pool records print it, all naming the same token, and
that token is the pool's **only** record typed both Token and Weapon. So
`equipTok` is `token`'s twin one **ZONE** over — the GEAR zone, where
`isWeapon` and `weaponCost` already route a swing, not the board where
every *"auras you control"* count would pick up a dagger. **The
destination is read off the token, never defaulted** (v3.55).

**IT MOVED FIVE RECORDS AND A HERO** — three Spinnerets `part` → `full`,
Arakni's FIFTH Agent (her cost was built at v4.09; the PAYLOAD refused),
and the token became reachable at all. *Reading the payload is what
creates the route* — v3.47, fifth outing.

**AND IT GOES THROUGH `build.equipPiece`, THE ONE BODY.** The gear loop's
per-piece work is EXTRACTED unchanged (it closed over nothing), because a
token minted past it is a different card from the same record dealt at
the start — charged the printed `null` instead of the folded activation
cost.

**A HAND MUST BE FREE, AND A DESTROYED PIECE HOLDS NOTHING.**
`game.handsUsed` is the one reader and the loadout rule asks it too.
v3.54 files a destroyed piece at the end phase, and Mark of the Huntsman
destroys *itself* to mark a hero — the very loop this token's printed
*"when this attacks a MARKED hero"* is built around, so counting a dead
dagger would refuse the equip the cards are designed to enable.

### SIXTEEN FEED LINES NAMED A SEAT AND DISAGREED WITH IT (v4.15)

Driving the new route printed **"You swings"**, and the census behind it
found **"You controls no ally"**, **"You discards Barnacle"**, **"You
takes Snatch from Kayo's graveyard"**. Seat 0 is literally named "You"
(v2.83); **`isSecondPerson` has existed since v3.90 and sixteen lines
never asked it.**

**`prompts.js` HAD THE SAME FAULT IN ITS OWN VOCABULARY**, and that is
the ONE the self-play harness reaches — *"You soaks"*, **86 lines in 210
games**. A module with its own copy of a naming rule is where the drift
shows up in prose.

**ONE BODY, IN `game.js`**, for `typeAbbr`'s stated reason: presentation
that more than one engine module reaches for. `sv` takes the **SIDE,
never the name** — a caller handed the two separately reads one seat's
name and agrees with the other's, which is v3.48's `tapFoeHero`
inversion. And the **BASE form is the argument**, because third person is
derivable from it and the reverse is not ("takes" → "take" has to know
not to strip the "es"); `have` is named rather than stemmed.

**TWO INSTRUMENTS, BECAUSE NEITHER SEES THE OTHER'S HALF.** A source scan
cannot see a line built by concatenation — exactly how `prompts.js`'s
line hid — so `tools/selfplay.js` carries a driven **SECOND-PERSON**
counter. It is its OWN fault rather than folded into `MALFORMED` (v3.81:
a counter that spells the wrong word reports zero, and folding a grammar
fault into a corruption counter hides which a number means).

### AN ACTIVATION COST WITH TWO OBJECTS (v4.14)

> *"Action - Discard an ally, **destroy this**: Draw a card. Go again"*
> — CARRION CROWN

**THE POOL'S ONLY COMPOUND ACTIVATION COST**, measured: four distinct
discard-bearing costs across every record — `Discard this` ×12,
`Discard an Assassin card` ×5 (the Agents, v4.09), `Discard a card` ×3
(a hand ability), and this one. `parseHeroPower` refused the line, so
`build.js` built no powCard — **reading the COST is what creates the
route** (v3.47, fourth outing).

**LIVE, NOT LATENT**: Gravy Bones decks it as GEAR and his deck is built
out of allies.

**ONE OPTIONAL MIDDLE, NOT A SECOND READER** — v3.79's Radiant Touch
from the other end. **The second object is `destroy this` and nothing
else**, because anything wider re-opens the guard below it (v3.86: 38 of
39 say "destroy this"); **and `allowDestroy` still gates it**, because
the HERO builder passes false and a hero destroying "this" destroys the
hero.

**AN ALLY IS A PRINTED TYPE**, read off `tt` beside the aura line and
MEASURED: the type line says "ally" on exactly the eleven records whose
structured array says Ally and on nothing else, so no word boundary is
invented. Exactly one record's parse moved. Both powCard builders already
carried `sd` and `_discardCost`, so the whole build was the parser.

**AND DRIVING IT FOUND TWO FEED DEFECTS THE PARSER COULD NOT.** The v4.09
discard line read *"You discards Barnacle"* — seat 0 is literally called
"You" and `isSecondPerson` has existed since v3.90, **unasked** — and the
refusal read *"costs a ally"*. **When you add a line that names a seat,
ask the helper that already exists**; and when a refusal quotes a printed
word, the article agrees with the word.

### THE GRANT'S CARD IS THE RIDER'S "IT" TOO (v4.13)

> *"The next Lightning or Elemental attack action card you play this turn
> gets +3{p}. **If it's FUSED, it gets go again.**"* — WEAVE LIGHTNING

v4.12's family one atom over, and **the atom cannot live in the qualifier
at all**: `fused` is not a printed field and never can be — it is HOW THE
CARD WAS PLAYED (v3.96), settled at the top of `execute`. `qualMatches`
reads the CARD, so it is answered where the play happens instead.

**LIVE, NOT LATENT.** Briar decks Weave Lightning AND both of the pool's
fusable Lightning attack action cards, so the printed ACTION POINT
(CR 5.3.5) was lost in real games.

**AND IT IS NOT A SECOND GRANT.** The head already waits for the card the
line names, so the rider goes in `buffQ`'s existing RIDER slot — v3.42
built it because a rider *"belongs to the attack that eventually collects
the pump"*. A separate `gaNextQ` entry would be spent by a card the head
never matched, and v4.12's `once` cannot say *"the card that took the
OTHER grant"*.

**A GUARD THAT IS NARROWER THAN THE PRINTED RULE IS WORSE THAN NO GUARD.**
Demanding the head carry a printed restriction was unexpressible against
the pool **and** refused a card the line permits. The other dead guard was
an "already read" test that could never fire, because `classifyClause`
answers NULL for the rider alone — which is the whole reason the fold
exists. **The premise is pinned as a drill**, so a reader arriving for
that phrase fails a test rather than making the fold a second claimant.

**THE REAL CARD CANNOT ALWAYS SEE A WIDENED ANCHOR.** Entwine Lightning
prints *"if THIS WAS fused"* — a different subject, read in full — but it
carries no next-attack grant, so the fold's loop never runs and widening
the anchor to reach it is SILENT. The fixture that bites carries **both
halves**: a head grant and that wording, where a second claim grants one
printed action point to two different cards.

**AND CHECK YOUR OWN FIXTURE — TENTH TIME.** The first drill INVENTED the
Fusion wording as a sentence; the pool prints a **keyword line**
(`**Lightning Fusion**`), so `fx.fusionCost` was never set and `fused` was
false in both halves.

### TWO "IT"S, ONE ANCHOR (v4.12)

> *"Your next attack this turn gets go again. **If it's RED, it gets
> +1{p}.**"* — FLYING HIGH
>
> *"When this attacks, reveal the top card of your deck. **If it's BLUE,
> pitch it.**"* — SALTWATER SWELL

`classifyClause` sees one clause at a time, so it cannot know which "it"
it is holding. It had ONE answer — `/^it is blue$/ -> revBlue`, written
for the reveal — and that anchor claimed Flying High's rider too.
**Measured: `revBlue` had exactly one claimant in the pool and it was the
wrong card.**

**THE BLUE PRINTING READ `tier: full` AND DID NOTHING TWICE OVER**: the
condition asked `n.revealed.pitch === 3` on a card that reveals nothing,
and `["self", 1]` pumped **Flying High itself**, a Generic NON-ATTACK
with no printed power. v2.33's Bull's Eye Bracers trap, sixth outing.

**AND THE COVERAGE NUMBER CANNOT MOVE, WHICH IS THE POINT.** Only the
blue printing is decked — twice — and it was already reported `full`.
Red and yellow are not in the pool at all. So the one printing anybody
plays is the one that claimed to be read; the sweep is blind too, because
all three are WEAKER than printed.

**THE DISCRIMINATOR IS THE HEAD CLAUSE**, so the fold is a whole-card
pre-pass — and it marks **only the rider** handled. The head already
reads as a bare `gaNext`, and re-emitting it would be a second reader of
one clause, which is the defect.

**IT IS A CONDITION, NOT A RESTRICTION** (v3.30, one grant over). A
qualified `buffQ` **waits** for a card it matches (v2.30) — right for
*"your next ARROW attack"* and stronger than printed here, because the
line names YOUR NEXT ATTACK and a red one ends the sentence. The entry is
marked **`once`** and spent either way: opt-in (v3.58), `WIRE_V` 5 → 6.

**A RULE WITH NO EMITTER AND A WRITTEN REASON IT CANNOT WORK IS DEAD.**
`revBlue` is retired: `revColorPitch` exists *because* the conds loop
runs before a declaration-time reveal, so a cond reading `n.revealed`
sees the last card's stale reveal or none (v3.77, v3.82, v4.11).

**A CENSUS THAT ONLY EVER GOES UP IS HALF A CENSUS.** Conditions went
**51 → 50** and qualifier atoms **10 → 11**, and both drills failed —
which is what pinning a SET rather than a direction buys.

**AND TWO SABOTAGES FOUND MY OWN FIXTURES FIRST.** All three printings
print **1**, so a hardcoded amount is silent without a synthetic (v3.32)
— the drill's own comment said so and its first draft asserted `=== 1`
against those three anyway. And a BLUE follow-up matches the qualifier,
so dropping `once` end-to-end needed the **RED** half: *both halves*
means both halves of the ROUTE, not only of the matcher.

### A GRANT'S RIDER CAN NARROW ITS OWN TARGET (v4.11)

> *"Target Assassin attack gets +3{p}. **If it has stealth, it gets go
> again.**"* — REDBACK

v4.10 carried the three Agents' riders onto the powCard and left them
`skip`. **"IT" IS THE ATTACK THE FIRST SENTENCE TARGETED** (v2.33, v3.47,
v3.92, v4.01 — fifth time), so the two are paired in `fxParse` where the
whole card is visible.

**IT IS A NARROWER QUALIFIER, NOT A NEW CONDITION FAMILY.** The head
restricts the target (`selfQ`); the rider restricts it further by a
printed keyword — which is what `qualMatches` answers, since v3.31 made
*"with stealth"* one of its five tail atoms. The payload rides on the
head's qualifier PLUS the keyword: **no new evaluator**, and a target
failing the head could never reach the rider. Sixth member of that family
to invent no vocabulary. **The vocabulary is CLOSED** (v3.55, v3.66) —
measured, four pool records print the shape, three Agents and **Bravo**,
whose `crush` is an ARSENAL grant read elsewhere since v3.73 and is
pinned unmoved.

**THE `gets` IS PART OF THE PAYLOAD'S ANCHOR.** A granted ability arrives
in QUOTES and `quotedText` anchors on a quote IMMEDIATELY after
gets/gains (v3.45), so stripping the verb makes the two Agents whose
rider *is* an ability read nothing. Redback's plain go again works either
way — v3.26's fixture rule, one layer out.

**AND THE SABOTAGE FOUND A DEAD GUARD, NOT A WEAK DRILL.** A
`pay.status !== "run" || !pay.ops.length` test beside the take loop came
back SILENT because **it cannot express a bug**: `classifyClause` answers
only `null`, `run` with at least one op, or `NOOP(why)` — which is
`[["noop", why]]`, so it carries no `ga` and no on-hit op and the loop
refuses it already; `ops.length` is **1** on a noop, so a length test is
silent too (v3.93). Deleted rather than kept as rules code that reads
like a rule (v3.67, v3.77, v4.05).

**THE PREMISE A DELETION RESTS ON IS DRIVEN, NOT STATED.** 686 distinct
pool clauses through `classifyClause` — 389 `run`, 120 `noop`, 177
refused — asserting every answer is one of the two shapes. A doc claim is
a test with no assertion (v3.41); a third answer shape fails a drill the
day it is added.

**AND A NOOP PAYLOAD IS THE HALF A `null` CANNOT REACH** (v3.91, second
time in this family). A refused payload never reaches the take loop, so
the existing fixture said nothing about a clause that IS read and stamps
nothing. **The clause STATUS is deliberately not the observable** — the
if/when handler passes a noop inner through (v2.12), so the clause reads
`noop` whatever the rider does. What must not happen is a GRANT.

### BEFORE YOU MOVE AN OP, ASK WHAT READS IT (v4.06)

v4.02's approximation ledger named four op kinds that COULD move from
resolution to declaration. **Two of them were not waiting on a timing
decision at all**, and asking the cheapest question first is what found
that — v3.69's rule (*when a record says a thing is unbuilt, go and ask
the engine*) pointed at a record that says a thing is BUILT.

**HYPER INFLATION** — *"cards cost {r} more to play this turn"*, three
printings, `tier: full` — wrote `game.costTax` from ONE line, printed
*"Cards cost 1 more for the rest of this turn"*, and **was read by
nothing on either board.** Nothing cleared it either, so had anything
read it the tax would have been permanent. **A counter with no reader is
a no-op wearing a number** (v3.55), and this one shipped with a feed line
asserting the opposite — the sev-2 category the player TRUSTS.

**IT NAMES NO SEAT, SO IT IS GAME STATE.** *"Cards"*, unqualified, bills
both players — which is why it rides in `parser.costCtx` (the game's half
of a cost, v3.96) rather than on a side beside Frostbite's, and why both
boards got it for free: every `effCost` caller already asks (v4.00).

**AND IT IS ADDED AFTER THE FLOOR.** A discount cannot take a cost below
zero; a tax on a free card is still a tax. Folded inside the `Math.max`
the two cancel silently on exactly the cards a tax matters most against
— **and a cost-0 fixture cannot see that**, because `max(0,0)+1` and
`max(0,0+1)` are both 1. The drill discounts BELOW the printed cost,
where the floor has work to do.

### A SINGLE-SHOT GRANT NOTHING SPENT, AND NOTHING CLEARED (v4.06)

> *"When this attacks, your next attack this combat chain is Draconic."*
> — BRAND WITH CINDERCLAW

`dracNext` was a boolean nothing ever **spent**, so one Brand made every
later attack Draconic. v3.87's standing-vs-single-shot split read from
the other end — and it **compounds**, because `parser.dracLinks` counts
Draconic chain links and that number is Fai's discount, the `dracN` gates
and Mounting Anger's banish bound.

**AT THE TABLE NOTHING CLEARED IT EVER**, and the trainer's only clear
was seat 0 in `newTurn` — **wrong board, wrong seat and wrong boundary at
once** for a grant printed *"this combat CHAIN"*. Spent where it is READ
so the two cannot disagree; spent even by an attack already Draconic by
type, because the printed line names that attack either way (`buffQ`'s
rule); expired in `closeChainGrants`, the shared body, for BOTH seats.
The trainer's line is **deleted** rather than left beside the shared one
— a second clear standing is dead rules code (v3.82).

**AND A CARD CANNOT BE ITS OWN VICTIM.** Brand's ops RE-GRANT at
resolution, so a drill that swings Brand into a pre-set grant reads the
field back as true and fails against a correct engine. A synthetic
Draconic attack that prints nothing separates the two facts (v3.73), and
**one swing cannot tell a single-shot grant from a standing one** at all
(v3.26) — both readings mark the first link.

### A COST READ TWO WAYS, SEVEN LINES APART (v4.06)

`effects.js` computed `_costO = P.costCtx(...)`, charged with it, and
seven lines below asked `effCost(card, act(s))` **without** it for
Staunch Response's additional-cost check. **v3.80 verbatim**, and the
exact shape `costCtx` exists to stop: under a Frostbite or the new tax
the affordability test passed on a price the charge did not use. A drill
asserts every `effCost` call in `effects.js` passes the game's half —
**and its own first draft was aimed wrong**, matching `/effCost\([^)]*\)/`,
which stops at the paren inside `act(s)` so every call came back
truncated and the third argument was invisible. A scan aimed at the wrong
SHAPE passes by finding nothing (v2.80, v3.00); the match count and the
nesting are both asserted now.

### HEAVE'S FACE-UP PUT FIRED NO TRIGGER (v4.05)

v3.71 made the face-up walk one body and measured a **third** site that
sets `_faceUp` and fires nothing — `heave` — then recorded it rather than
half-moving it. That was right: Thunder Quake is Guardian, no arrow deck
holds it, so the gap is **latent**. What the note omitted is *why* it
stayed open, and it is structural: **`heave` is module-level in
`effects.js` and `faceUpArsenal` lives inside `makeEffects`**, so the zone
move could not reach the one reader even to ask it.

**THE FIX IS NOT TO MOVE THE READER, IT IS TO EXPOSE IT.**
`faceUpArsenal` joins `makeEffects`' returned object beside `runOps` and
the two **arsenal steps** call it. `heave` stays a zone move and there is
still exactly one walk. Moving the walk out to module level instead would
have needed the actor helpers, the parser and `say` — a second copy in
all but name.

**THE GUARD HAD TO LEARN AN OPT-IN.** `faceUpArsenal` returns early on a
card that is ALREADY face up — correct for every existing caller, because
an arsenal set puts a card face DOWN and the enabler turns it up — and
wrong for this one, since **heave sets `_faceUp` itself because the card
prints it** (v3.32's reading of the printing). `already` is a **fifth
opt-in parameter** (v3.58), so no other call site moves.

**AND THE ZONE IS THE CALLER'S ANSWER** (v3.72): `"hand"`. Defaulted to
`"deck"` a heave fires Back Alley Breakline and pays an action point off
a card that came out of the hand — v3.79's card, one route over.

### A BOUND THAT IS TOO WIDE READS EXACTLY LIKE A DRILL THAT PASSES (v4.05)

The one-body drill was written `assert.equal(count of "function
faceUpArsenal(", 1)`. **It can only ever answer 1** — two functions of
that name in one scope is a JS redeclaration — so it was **dead code
reading like a rule** (v3.67, v3.77) in a test file, and its sabotage came
back SILENT because it could not express the bug (v3.62).

Rewritten to pin that **every `arsenalUp` READ falls inside the one
body**, it was silent a second time: the body was bounded at the next
`\n  function `, whose next match is hundreds of lines away, so it
swallowed `applyAnswer` and a reader planted there passed. Bounded at the
next same-indent declaration **of any kind**, six sabotages bite — the
opt-in removed, each board's call deleted, the zone changed, and a second
reader in either of two places.

**WHEN A ONE-BODY CLAIM IS A COUNT, ASK WHAT THE OTHER COUNT WOULD LOOK
LIKE.** If the language forbids the second copy, the count is not the
property — the READERS are.

### TWO CARDS THAT NEEDED NO NEW MACHINERY (v4.01)

`npm run gaps` reported 26 unfinished, 19 one clause away. One of these
needed a READER and one needed a ROUTE; neither needed a mechanism.

**COMPASS OF SUNKEN DEPTHS** — *"the first card with watery grave you play
from your graveyard each turn gets go again"* read `skip`. **Measured: three
pool records print "the first … each turn"** and the other two are Briar's
and Dorinthea's HERO passives, both built.

**IT IS READ BEFORE THE ATTACK/NON-ATTACK SPLIT**, and that is the whole of
why it works: every watery-grave record in the pool is one of Gravy Bones'
**allies**, and every one is a **non-attack** — so a grant read where `gaNext`
is taken, inside the attacking branch, fires for **none of the cards it
exists for**. v3.53's wrong-branch lesson, about a grant instead of a queue
site.

**THE KEYWORD RIDES IN `fx.gyFirstGa`** off the printed line (v3.21) and the
vocabulary is **CLOSED** (v3.55). Adding `watery grave` to that closed list
is a predicate change, so it was measured: **exactly one record's parse
moved** (v3.33). And the list had **two readers the day it grew one** —
`KW_VOCAB_SRC` is the single spelling now.

**AND A CLAUSE-LEVEL FIELD ONLY EXISTS IF SOMETHING FORWARDS IT.** With
`fxParse` copying nothing across, the clause reported `run`, the card went
`part -> full`, and **nothing was built** — v2.34's `arsStamp` rule about
`fx` rather than a prompt spec.

**HALO OF ILLUMINATION** had **no route at all**: `parseHeroPower` refuses a
line whose payload has no reader, so `build.js` built the piece no powCard
and neither board could offer it — while `moveCards` has routed a pick to the
`soul` since prompts.js was written. **v3.47's shape, third outing: reading
the PAYLOAD is what creates the route.**

**"IT" IS THE CARD THAT WAS PUT** (v2.33, v3.47, v3.92 — fourth time), so the
rider rides on the pick's spec and is asked in `applyAnswer`. `classRider` is
the **fifth field** to prove v2.34's rule. And the CARD's own parse
under-reported it — the put sits inside a `noop`ed activation line there — so
the rider is credited **conditionally on `parseHeroPower` answering**
(v3.63's guard).

**AND A DRILL THAT NAMES A COUNT ROTS WHEN THE COUNT IS THE WORK.**
`gaps.test.js` held the `pick` family to ≥ 5 and both cards LEFT it by being
built. Lowered deliberately, with a second assertion that the family still
names cards — v3.53's hardcoded-card-name rule, one measurement over.

### WHICH PARSER READERS DOES EACH BOARD ASK? (v4.00)

v3.99 hoisted `abCostWhy` after finding judge's GEAR branch asking **none**
of the three activation-cost legalities its HERO branch asks. That was
found by hand. **`test/keycensus.test.js` is the standing version**: every
function `parser.js` exports, against both boards, with the sets PINNED so
a reader crossing the line is a deliberate edit.

**IT FOUND TWO MORE ONE-BOARD RULES.**

| reader | judge | the trainer |
|---|---|---|
| `costCtx` | all nine `effCost` calls | **none** |
| `tapsToActivate` | refuses a tapped hero (v3.48) | **never asked** |

**FAI'S DISCOUNT WAS QUOTED AT FULL PRICE ON THE BOARD A PLAYER USES.**
v3.86 built *"this ability costs {r} less to activate for each Draconic
chain link you control"* and threaded the count into judge. `effCost`'s
third argument is the GAME's half — the chain-link count and whether the
defending hero is marked (Stains of the Redback) — and the trainer passed
it nowhere. **The DISPLAY sites too**, which is the sev-2 category the
player TRUSTS: a number on screen that differs from the number charged.

**AND `effects.execute` TAPS THE HERO ON BOTH BOARDS**, so the tap was
real and only one board refused a second use. Latent today — the trainer's
opponent is 12 vanilla attacks and cannot tap you — and a printed rule on
one board is v3.01's shape whether or not anything reaches it.

**A DESTRUCTURED READER IS STILL ASKED.** judge writes `const
perTurnCleared = PR.perTurnCleared;` and the trainer writes `weaponCost =
DawnParser.weaponCost,`, so a scan for the qualified call alone reports
BOTH boards as not asking. **That is a false POSITIVE**, and it is what
the first draft of this census produced — v3.00 and v3.81 both record a
wrong-shape scan passing by finding nothing; this is the same defect with
the sign flipped, which is why the drill proves the scan alive before
trusting its gaps.

**IT IS A LEAD LIST, NOT A FINDING LIST** (v3.17). Most asymmetries are
legitimate: the trainer renders a UI and judge is a reducer, so `norm`,
`clean` and `instantAbilityReady` belong to one and `defCounts` and
`splitCostsAP` to the other.

### TWO CENSUSES CAME BACK CLEAN, AND ARE PINNED ANYWAY (v4.00)

**A clean result is worth having PROVED rather than assumed** — v3.97's
own argument for `condcensus.test.js`. What makes them worth a file is
that the sets are pinned: *"the scan found nothing"* cannot pass for
*"everything is accounted for"*.

**EVERY FILTER KEY THE POOL EMITS IS OBEYED BY `promptFilter` — DRIVEN
PER KEY**, with a card that must pass and a near-miss that must be
REFUSED. The first version grepped the function and the sabotage came back
SILENT, because `if(false && spec.pitch != null)` keeps the name intact: a
textual scan cannot tell a test from a NEUTERED one. Driving it is what
discriminates (v3.94), and all five neutering sabotages bite now.

**`windowsNow` IS ONE BODY *AND* BOTH DECIDING CALLERS NAME THE HALF AND
THE ZONE.** v3.36 made it one body after a widened window in `playableWhy`
and not `playWindowFor` put Iyslander on `ap: -1`. **One body is necessary
and NOT sufficient**: a dropped argument in one caller reintroduces the
divergence with the shared body perfectly intact, which is v3.24's lesson
verbatim. The drill separates the two DECIDING calls from the one verbatim
FORWARD, because only a call with something of its own to drop can
diverge.

### A KEYWORD PREFIX EATS ITS OWN GATE (v3.99)

`classifyClause` guards the ACTIVATION prefixes — *"Action - <cost>:"*,
*"Instant - …"*, *"Attack Reaction - …"* — precisely so the loose matchers
below cannot claim a line **including its cost** (v3.59). The pool prints
a SECOND family of prefixes with the identical hazard, and only three of
its five members had ever been given the same treatment:

| | |
|---|---|
| reprise · surge · high tide | read here, gate carried |
| **quickstrike · rupture** | claimed by the loose pump matcher, gate and all |

> **Quickstrike** - If this **has go again**, it gets +1{p}. — RUSH OF POWER
> **Rupture** - If this is played as **chain link 4 or higher**, it gets +3{p}. — LAVA BURST

Four records, every one `tier: full`, every one granting its pump
**unconditionally** — STRONGER than printed, the direction that steals
games.

**NO TOOL HERE COULD SEE IT.** Coverage counts the clause consumed, and
`COND-BYPASSED` needs an unconditional TWIN to compare a gate against —
**when the gate DISAPPEARS there is nothing to compare**, which is v3.57's
lesson stated about a prefix instead of an op dispatcher.

**THE GATES ARE SELF-CONTAINED**, so neither keyword's semantics are
invented: both printings were read and neither carries reminder text, so
the keyword is a NAME for an ability the card spells out in full — exactly
how reprise and surge are already treated. **The threshold rides in the
condition's name** (v3.88), and **the anchor is written against the
LEVELLED text** (v3.71) — the card prints *"has go again"* and `SYNONYMS`
rewrites it to *"gets"* before `classifyClause` sees a word, so the
printed spelling matches nothing and looks exactly like a pattern that is
simply wrong.

**BOTH ARE LATE CONDITIONS**, settled in `linkPumps` beside `pumped`.
`hasGa` because `execute`'s main loop is still assembling the local `ga`
— the waiting `gaNext` grant is not taken for another 300 lines — and
`chainLinkGeN` because that is where the power is struck. **The attack's
own link is NOT on the chain yet**: `linkPayload` pushes it, so the attack
is link `chain.length + 1`, and a fixture at 0 links and one at 6 agree
under both readings (v3.92). Only the pair either side of the printed
threshold tests anything.

### "…AND GO AGAIN" IS A SECOND GRANT, AND THE ANCHOR IS THE ADJACENCY (v3.99)

*"This gets +1{p} **and go again**"* was read as the pump alone — so
**Second Strike**, three printings, `tier: full`, lost a printed ACTION
POINT (CR 5.3.5, this file's own *"most valuable keyword in the game to
get wrong"*). WEAKER than printed, so the one-sided sweep is blind too.

**MEASURED BEFORE WIDENING**: five pool clauses match the pump matcher AND
contain the phrase, and only two grant both. Testing for it anywhere hands
three of them a keyword their text does not grant them there — Rush of
Power's is the clause's own CONDITION, Enflame the Firebrand's belongs to
a different threshold, Bait's is a reaction ability that refuses (v3.63).
**No pool card can express the near-miss, so the drills are synthetic**
(v3.73).

**THE DISPATCHER DOES THE REST.** Two ops from one clause means a
conditional emits TWO `fx.conds` entries sharing one condition — the
natural expression of *"if X, A and B"* — and `execute` already has cases
for both. Nothing new was wired.

### A PUMP THAT ARRIVES THROUGH `runOps` (v3.99)

**Jack Be Quick** banishes a Nimblism from the graveyard and its rider
reads *"this gets +1{p} and go again"*. The rider's ops come back from
`applyPrompt` and go straight to `runOps` — **which had no `self` case at
all.** The cost was charged and NOTHING was granted: v2.04's free-ability
bug read from the other end.

**IT LANDS ON THE OPEN LINK**, where `linkPumps` reads `pend.total` after
the wall is declared — never on the DEALT damage, which is v3.71's twelve
weaker-than-printed records. **And it must be MY attack**: `atkMinus` is
the hostile twin one field over, same test, opposite sign.

**FOUND BY A CENSUS**, not by reading a card: every op kind the parser
emits over the pinned pool, against `runOps`' vocabulary. Four were
unhandled; three are dispatched elsewhere by design (`pump` and `wpnAgain`
at the atkTrigger pop site, `payOrLose` at its own). **When you have a
dispatcher, census what reaches it** — v3.96's rule, one dispatcher over.

### CLOAKED WAS FILED UNDER STEALTH'S REASON (v3.99)

`/^(?:stealth|cloaked)$/ -> NOOP("qualifier only")`. **Cloaked is not a
qualifier**; it is a property of the PIECE. v3.16's rule at the keyword
level — *a noop must describe the clause in front of it, never a sibling*
— and this one borrowed its neighbour's, so Uphold Tradition reported
fully scripted with the mechanic doing nothing.

**THE PRINTING SETTLES IT — FIFTH TIME READING THE CARD FIRST HAS PAID**
(v3.32, v3.54, v3.66, v3.78). ENG005 prints *"**Cloaked** (Equip this
face-down.)"* and *"**Instant** - {r}, **turn this face-up**: …"*.

**SO THE FLIP IS HALF THE COST AND THE GUARD NEVER SAW IT.**
`parseHeroPower` refuses a cost containing discard/banish/remove/destroy/
sacrifice/put/reveal/soul/life, and *"turn this face-up"* contains none of
them — so the line fell through, the cost was read off the `{r}` alone,
and the ability minted a +1{p} counter **every turn, forever**, where the
card grants it once. It is the **FOURTH named cost** this reader accepts,
beside v3.39's counter, v3.74's soul banish and v3.86's named permanent —
**named rather than relaxed**, for their reason.

**WHAT FACE-DOWN MEANS IS DELIBERATELY NARROW, AND THAT IS THE RULING**
(v3.48). It gates the one thing the card's own text spends it on. Whether
a face-down piece keeps its printed defence and its Ward is not stated,
and half-building a value change is worse than the honest gap (v3.23).
**ANSWERED AT v4.94** (user, 2026-10-04): a face-down piece's statics and
triggers are OFF until it is flipped; see "A FACE-DOWN PIECE'S ABILITIES
WAIT FOR THE FLIP".

**THE RULING AGREES WITH THE PRINTING** (user, 2026-07-25) — *"INSTANT
ABILITY - ALWAYS ACTIVE"* is this user's shorthand for the instant WINDOW,
which they spell out at length for Spellfire Cloak in the same batch, not
a claim the ability repeats. **The display half ("SHOW CARD BACK ON THE
PLAYERS BOARD") is deferred with the UI pass**, and the ledger says so.

### AN ACTIVATION'S COSTS ARE ONE BODY (v3.99)

Three of the four costs an activated ability can print are paid out of
somewhere the powCard cannot see — the soul, the piece itself, a named
permanent — so each is a LEGALITY, refused before the ability resolves
(v3.11). **All three lived in judge's HERO branch alone.**

The trainer routes a hero's ability and an equipment's through ONE
`tryPlay`, so it asked for both; judge has two branches and only one
asked. **Radiant Touch's soul cost was therefore unrefused at the table**
— `execute`'s own guard makes it inert rather than free (v2.04), and the
seat still spends its once-per-turn allowance on a play the rules forbid.
v3.01's shape; `abCostWhy` is one body both branches call.

**FOUND BY BUILDING A FOURTH COST AND LOOKING FOR WHERE THE OTHERS ARE
REFUSED.** v3.63's rule — *when you add a flag to one powCard builder,
grep for the others* — has a twin one layer out: **when you add a cost,
grep for where the others are REFUSED.**

### `test/condcensus.test.js` — EVERY EMITTED CONDITION IS ANSWERED (v3.97)

v3.96 found three cards refused by a gate nobody had taught, **by hand,
once**. This is the standing version: it walks the pinned pool, collects
every condition the parser ACTUALLY EMITS, and asserts each is answered by
an evaluator. **A new parser rule fails here until somebody says where it
is answered** — the opposite of a new condition walking into a silent
fallback.

**IT FOUND NOTHING OUTSTANDING**, which is worth having proved rather than
assumed. The sets are PINNED, so "the scan found nothing" cannot pass for
"everything is accounted for" (v3.21, v3.47, v2.47), and the other three
small evaluators — `defSelfMet`, the as-instant gate, the activation gate
— get their vocabularies pinned too.

**AND IT CAUGHT THE NEXT CHANGE ONE VERSION LATER.** Aether Icevein and
Polar Cap print *"If this was fused and deals damage to a hero"*, both
parsed the gate perfectly, and both were consulted by NOTHING: a
NON-ATTACK opens no `pend`, and `condOnHit` is read only from
`linkPayload`. **The gate was not unknown — the ROUTE was.** Discharged
with `way:dealtFused` through the late pass (v3.60) and `_dmgWay`
(v3.62); sixth recorded refusal this fortnight.

**ONE COMPOUND NAME, NOT TWO CONDS** — `fx.conds` pairs ONE condition with
ONE op and there is nowhere for an AND to live. **"To a hero" is satisfied
by construction, MEASURED**: both `arcane` call sites pass `1 -
actorOf(n)`, so arcane never reaches an ally here.

**AND THE `isAttack` GUARD IS NOT DECORATION.** On an ATTACK, `fx.conds`
are evaluated at DECLARATION, before the swing has hit anything — a gated
on-hit clause routed there is answered against a hit that has not
happened. No pool card is an attack with a fusion-gated on-hit clause, so
the sabotage is SILENT; the synthetic bites and Entwine Lightning is the
control.

### A SECOND, SMALLER COPY OF A CONDITION VOCABULARY (v3.96)

`fx.condOnHit` is a conditionally GRANTED on-hit ability (v3.10),
re-checked **at the hit** — so it has its OWN evaluator inside
`linkPayload`, a much smaller copy of the vocabulary `execute`'s condition
loop answers. **The parser emits into both and nothing compared them.**

**MEASURED BY ASKING THE PARSER**, not by reading either list: **seven**
conditions reach `condOnHit` across the pool and the evaluator knew
**four**. Goon Beatdown's boo (`auras3`), Goon Tactics' mill (`auras3`)
and Hot on Their Heels' mark (`drac2`) were granted, carried onto the
link, and then refused — **all three reading `tier: full`**, because the
HEAD parses. Coverage counts the clause consumed and the one-sided
fairness sweep only looks for too-STRONG, so nothing here could see it.

**`CONDONHIT_CONDS` IS THE CENSUS**, and a drill fails if the pool emits a
condition it does not name — v3.35's `PENDING_KINDS` fix and v3.91's for
the attack-reaction list, one layer in. **`fused` RIDES ON `pend`**: it is
how the card was PLAYED, which no board state answers at the hit.

**AND WHEN YOU FIND A SECOND EVALUATOR, MEASURE WHAT REACHES IT.** The
list is not the thing to read — the parser is.

### THE GAME'S HALF OF A COST COMES FROM ONE READER (v3.96)

`parser.costCtx` replaces an opts literal built inline at **two** of
judge's nine `effCost` sites and omitted at the other seven. That is
**v3.80's bug waiting to happen again** — a cost read three ways, which
put a seat on `NEGATIVE-RES` — and Stains of the Redback's discount
against a marked defending hero is exactly the second game-level input
that triggers it. A drill asserts every `effCost` call in judge asks it,
and that no site builds the opts by hand.

**BANISH IS NOT DESTROY.** `foeArsBanish` is `foeArsDestroy`'s twin one
verb over, and the verb decides the ZONE: a destroyed card is in the
graveyard where `retrieve` finds it, a banished one is out (v3.79's
`sweepGear` lesson). **`foeDeckDestroy` is two ops, not one with a side
parameter** — whose deck is milled is what the card SAYS.

### A GRANTED ABILITY IN TWO SENTENCES (v3.95)

> *"Your next Pirate ally attack this turn gets **"When this hits a hero,
> <take something>. If you do, create a Gold token."**"*

**v3.45 BUILT THE READER AND RECORDED WHY THESE TWO STILL REFUSED.**
Handed both sentences at once, `classifyClause` reads **one** and drops
the other, INCONSISTENTLY: Loot the Hold gave the discard and lost the
Gold; Loot the Arsenal gave the **GOLD** and lost the destroy it is
printed to pay for — the reward without the cost. Claiming half is worse
than claiming nothing (v2.29). Fifth recorded refusal discharged this
fortnight.

**THE SENTENCES ARE SPLIT AND THE SECOND IS A GATE**, not more ops: an
empty hand discards nothing and an empty arsenal destroys nothing, and the
rider is the whole difference between the card working and a free Gold.

**CHECK FOR THE TRACE BEFORE YOU BUILD ONE** (v3.61). `_discWay` is the
ACTOR's own discard and `_dmgWay` is damage; neither answers *"did we take
a card from the OPPONENT"*, so **`_tookWay` is a second record of a second
fact** — set where the fact becomes TRUE (v3.62), so an empty zone records
nothing without the guard being restated.

**`thisWayMet` IS ITS ONE EVALUATOR**, and the `condOnHit` loop routes
every `way:` cond through it now. **And it is re-checked AT THE HIT**:
*"if you do"* asks about an op that has not run when the attack is
declared (v3.60), which is what `condOnHit` already exists for.

**BOTH SPELLINGS READ.** *"If you do"* and *"if they do"* name the same
event from its two ends — one card destroys, the other makes them
discard. **A THIRD sentence refuses**, because reading only the first two
is the same half-claim one sentence over.

**AND THE SILENT SABOTAGE WAS THE TRACE'S CLEAR**, because the drill built
a SECOND state where a stale trace could not survive — and driving two
attacks cannot see it either, since declaring the second goes through
`execute`, where the clear lives. The honest fixture puts a stale trace on
the state and asks whether `execute` wipes it, and says plainly that the
clear is not behaviourally reachable today.

### CLASH WAS A WHOLE MECHANIC ON ONE BOARD (v3.94)

Seven pool cards print it, **every one reads `tier: full`**, and at the
table not one of them did anything. `index.html` carried **31** mentions
of clash; `judge.js` carried **one**, and it is a **comment** — the
comment recording that clash had fired on the wrong trigger for five
versions. v3.01's shape at the scale of a mechanic, the same family as
phantasm (v3.00) and ephemeral (v3.82).

**COVERAGE DID NOT MOVE A SINGLE CARD, AND THAT IS THE POINT.** Every
clash clause was filed `noop` with a reason naming *"the clash block"* — a
reader that exists in the trainer — so the audit counted the text
accounted for. **The no-op blind spot at its purest**, and v3.16's rule
(a noop must describe the clause in front of it, never a sibling) one
board over.

**THREE PAYOFFS WERE INLINE REGEXES** over `.tx` (v3.58 again) — the token
name, the defence bonus, the revealed card's damage. **The token NAME
keeps its printed capitalisation**, or a lowercased capture puts *"might"*
on the board (v3.33, v3.53).

**AND THE KEYWORD PREDICATE WAS THE WRONG QUESTION.** Measured:
`hasKw(c,"clash")` claims **seven** cards, `printedKw` claims **none**
(the database prints no keyword line for it), and the seventh is
**Unexpected Backhand** — an ordinary Brute attack whose text merely
MENTIONS a clash. Any non-block card may be declared as a defender, so the
trainer ran a clash off a card that prints no such trigger. **The parsed
field is the discriminator** (v2.84's three questions).

**THE DEFENCE BONUS IS A `defMod`, NOT A LOCAL** (v3.89), so both walls
read it through `defendValue` — and it carries the window the card prints:
Stonewall Impasse says *"until end of turn"* where Shred says *"this
combat chain"*, which a local number could not express at all (v3.87).
The field is **opt-in**, so Shred's entries keep the shape five drills
`deepEqual` (v3.58).

**THE REVEALED CARD PAYS OFF FOR WHOEVER WON.** The trainer only looked at
the DEFENDER's, so an attacker who won a clash revealing Unexpected
Backhand dealt nothing. The winner's seat is borrowed so the existing
`dmg` op says it, and handed back — like the defender's seat around the
whole body (v3.46).

**TWO SABOTAGES WERE SILENT BECAUSE NO FIXTURE REACHED THE CASE**: the
gear wall dropped from the scan (fixed by declaring Stonewall Impasse as
EQUIPMENT — the pool's only gear clasher) and `hasKw` restored (fixed by
DECLARING Unexpected Backhand as a defender; asserting what the two
predicates ANSWER cannot tell a right reader from a wrong one).

**AND FOUR SOURCE-SLICE DRILLS WERE REWRITTEN TO DRIVE WHAT THEY
GREPPED.** A source slice rots where a rule moves (v3.22, v3.28) — and a
grep of `index.html` could never have said anything about the board where
the mechanic did not exist.

### A CARD THAT FIRED WITHOUT THE PARSER (v3.93)

> *"…**you may destroy this**. If you do, X"* — BEATEN TRACKERS ·
> REFRACTION BOLTERS

The pool's **only two** records of the shape (measured over 797), both
Legs equipment WATCHING an event somewhere else — and one of them
**already fired**, through an inline regex over raw text in
`afterDiscard`. v3.58's defect exactly, and it is why the card reported
`part` while working: **a tier is a claim about the PARSER**, so a card
read anywhere else is invisible to every coverage tool here. **A tier
that says `part` on a card that works is a LEAD** — second outing.

**AND THE INLINE READER HARDCODED ITS THRESHOLD** — the regex matched
`\d+` and then tested `pow6`, a literal. The fixture that discriminates
prints **6** and is **7** under Kayo: it clears a 6 and misses an 8.
Buckwild prints **7**, is 8 under Kayo, and meets both — the first draft
failed against a correct engine (tenth outing of the read-the-number
rule, and the tenth *check your own fixture*).

**A `noop` RIDER MUST REFUSE TOO.** `classifyClause` answers
`ops:[["noop", …]]` for a keyword it deliberately does nothing about, so
`ops.length` is **1** and a length test alone destroys the piece for
nothing — v2.04's free-ability rule read from the other end. Measured: no
pool record's `optCost`/`payCost` rider is nothing but noops, so only a
synthetic reaches it; and a fixture whose rider `classifyClause` answers
NULL for never reaches the status test, **third** time that has cost a
drill.

**A GRANT THAT ARRIVES AFTER ITS LAYER IS CR 5.3.5's ACTION POINT.**
`linkPayload` settles the layer's point on its LAST line and `openPrompt`
drains at the tail of the CALLER, so a damage-step trigger answered by a
prompt is always too late to "keep" it. Go again is a **GAIN of one
action point**, so the point IS the grant; the link is marked too, or the
chain display disagrees with what happened.

**AND THE QUEUE SITE SAYS THE LAYER HAS SETTLED — THE BOARD IS NEVER
INFERRED.** The first draft guarded on `!s.pend`, which is the
**trainer's** marker: `resolveStack` nulls `pend` before draining and
`judge.js` holds it until `closeChain`. That rule would have worked on
one board and leaked a free action point on the other — **v3.01's shape,
created deliberately rather than found.** `spec.lateGa` is opt-in
(v3.58), set inside `linkPayload` itself.

**THREE WATCHER SCANS ARE ONE BODY NOW** (`offerPayCost`) — gear AND
arena, because Magmatic Carapace is a Chest and both new cards are Legs.
**And three drills that GREPPED those scans were rewritten to DRIVE
them**: a source slice rots where a rule moves (v3.22, v3.28), and the
driven versions say more — the zone drill carries a control that no
watcher means no sheet, and the randomness drill discards the *same*
6-power card by two routes so only the randomness can separate them.

### A BOUND THE PARSE MUST NOT HOLD (v3.92)

> *"…banish an attack action card from your hand **with cost less than the
> number of Draconic chain links you control**."*
> — MOUNTING ANGER · RISING RESENTMENT

**v2.29 REFUSED BOTH BY NAME AND WROTE DOWN WHY**: no printed field
expresses that bound, and a loose read that dropped the limit made **any
attack in hand a legal banish** — sev-3 *illegal play allowed*. The
refusal stopped being right at **v3.86**, when `parser.dracLinks` was
built for **Fai's** discount — and Fai is the hero who decks both cards.
Fourth recorded refusal discharged this fortnight, and the reader was
already in the same deck box.

**THE COUNT IS NOT IN THE PARSE.** `fxParse` memoizes on `name|pitch`, so
a number stored there freezes at whatever the chain was the first time
anything read it (v3.20's `notUid`, v3.39's X). `costLtDrac` says WHICH
count; the **queue site** supplies it. And **every other reader refuses an
unresolved one** — `staticFilter` at `pickSubject`, and `promptFilter`
itself — because an unknown key that falls through **admits every card**,
which is the sev-3 the refusal was protecting against.

**THE ATTACK'S OWN LINK IS ON THE CHAIN** by the time its trigger
resolves, so an opening Draconic swing controls one and *"less than one"*
is cost 0. **A fixture holding only a cost-0 and a cost-3 attack cannot
see that off-by-one** — at one link both readings admit the same single
card, at four links both admit everything — and the sabotage came back
SILENT until a **cost-1** attack was added. Ninth *check your own
fixture*; the scene for the same card asked for a cost-3 banish at a bound
of 2 and threw two lines later.

**"IT" IS THE BANISHED CARD** (v2.29's own second reason, v2.33, v3.47 —
third time), so both riders are **STAMPS** on the card that MOVED rather
than ops, which `runOps` would apply to the SOURCE.

**TWO GRANTS FROM ONE PRINTED SENTENCE EXPIRE BY ONE RECORD.** The pump
carries no turn stamp: the same sentence prints *"and you may play it this
turn"*, `playableFromZone` refuses the card afterwards, and **measured
over 797 records, four read the banish zone and none returns a card from
it to hand.** A second turn record is v3.77's dead guard — and could not
be applied consistently anyway, since the cost half is read by `effCost`,
called from twenty sites and handed no turn.

**AND A CENSUS CAN REPORT A FAMILY EMPTY FOR A REASON ONE LAYER UP.**
v3.53 measured the `hits` trigger as having ZERO pool cards and recorded
the queue site as unwired *for that reason*. Both halves were true: the
trigger had no cards **because the FILTER refused**, so `fx.optCost` was
never set. **When a census reports a family empty, ask what would have to
be true for it to be non-empty.**

### SWEEP THE REFUSALS THAT WERE WAITING — TWO MORE (v3.91)

v3.47's rule again, and neither card needed anything new.

**AGILE ENGAGEMENT** — *"if it is defended by an attack action card"* asks
the wall the identical question Boltyn's clause 1 asks (v3.74), which both
boards already compute. What was missing is that `attackRx` was handed the
wall as a **COUNT** and not as CARDS, which v3.89 fixed for Shred and
nobody went back for. It joins **`RX_CONDS`**, because the generic
condition loop is given no wall and could only ever answer FALSE and then
say so (v3.60). **A drill asserts every name in `RX_CONDS` has a branch in
the dispatcher** — one in the list with none is a gate that is skipped and
then never run.

**TURN TO MINDFIRE** — *"if this deals damage, you may {t} your hero"*
needs `_dmgWay` (v3.62, recorded INSIDE `arcaneHit`'s `left > 0` branch,
so CR 7.5.5's *prevented is not dealt* governs the offer without being
restated) and `heroTapped` (v3.48). Both existed.

**A HERO TAP IS NOT A PERMANENT'S TAP.** `weaponUsed[uid]` is a per-turn
ALLOWANCE lifted at every turn boundary; `heroTapped` is a STATE only the
controller's own untap step lifts (CR 4.4.3d). Writing the wrong one makes
the cost payable again on the opponent's turn. **A hero already tapped is
never offered the sheet** — v3.48's ruling is exactly that narrow.

**AND A GUARD THAT TESTS TWO THINGS NEEDS A FIXTURE THAT REACHES BOTH.**
*"An unreadable payload refuses"* was drilled with text `classifyClause`
returns NULL for, so the `status !== "run"` half was never reached and
deleting it was SILENT. The fixture that bites uses a payload it reads as
a `noop` — a cost with no reward, which is v2.04 inverted. Second time in
two versions.

### A MODAL OPTIONAL COST, AND "THAT CARD" (v3.90)

> *"you may discard a card **OR** destroy the top card of your deck. If
> **that card** has watery grave, …"* — JITTERY BONES · WASHED UP WAVE

**IT IS A MODE, NOT A FILTER.** `fx.optCost` describes ONE cost with a
zone and a filter and cannot say *"either of these two different things"*;
reading it as a plain discard deletes a printed line of play, because
milling is the branch you take when your hand holds nothing with the
keyword.

**"THAT CARD" IS WHICHEVER BRANCH WAS TAKEN**, so the rider rides on the
SPEC and is asked AFTER the cost is paid — a `fx.conds` entry would be
answered FALSE before any op ran (v3.60). **`_costWay` is a SECOND record
of a SECOND fact**: a milled card was never DISCARDED, so `_discWay`
cannot answer it, and a discarded one feeds both.

**A MODAL CAN BE DECLINED** (opt-in, v3.58). A *"you may"* that cannot be
refused is stronger than printed — v2.04's free-ability rule read from the
other end.

### "WHEN THIS DEFENDS" ON GEAR REACHED NEITHER BOARD (v3.90)

Judge built its wall from the **hand** alone and the trainer's site
filtered gear out, so **four pool records** print the trigger on equipment
and **Stonewall Impasse and Washed Up Wave were inert on both boards**.

**THE DECLARED EQUIPMENT IS A SECOND NAMED ARGUMENT, NOT A WIDER `wall`.**
`wall`'s own comment pins it as *"the declared NON-EQUIPMENT cards;
phantasm reads no other kind"* — a CONTRACT — and widening it to serve a
new reader would change what phantasm looks at, silently, for the sake of
a card phantasm has nothing to do with. A drill asserts phantasm's reading
is unchanged.

**AND A `defBuff` PAYLOAD ON THIS ROUTE IS THE PIECE'S**, not the wall's:
`defMod` keyed by uid, the same field Shred moves the other way. That is
why `defDebuff` was renamed and its entry SIGNED — two pool cards move one
named defender's defence in opposite directions, and a field named for one
direction that also carries the other is the same-name-different-meaning
trap `KNOWN_COLLISIONS` polices.

### A PLAYED ATTACK REACTION IS ROUTED BY ITS WINDOW, NOT ITS PAYLOAD (v3.89)

`execute` sent a played attack reaction to `attackRx` only when it carried
an **unconditional pump** (`fx.self`). **Seven of the pool's twenty carry
none**, so at the table they fell through to the plain resolution while
the TRAINER routed every one of them — v3.01's shape, and v3.11's own bug
still live for the cards it did not measure.

**DRIVEN, SAME CARD, SAME STATE:** Ironsong Response (*"Reprise - … target
weapon attack gets +3{p}"*) pumped the swing by **3** on the trainer and
by **NOTHING** at the table, where `execute`'s generic condition loop has
no case for `reprise` — it needs the hand-blocker count, which only that
route is given — and printed *"condition not met"* before dropping the
bonus. **AND judge handed `execute` no wall at all**, so reprise could
never fire there even once the routing was fixed (`judge.declaredWall` is
that answer now).

Both are WEAKER than printed, so the one-sided sweep is blind, and both
cards read `tier: full`, so coverage is blind. **Only driving the same
card at both boards sees either.**

**`_attackRx` IS THE ACTIVATED TWIN AND HAS BEEN ROUTED ON ITS WINDOW
SINCE v3.63** — this is the same correction one route over. And its ops
are held back from `execute`'s own run for v3.63's reason too: driven,
Night's Embrace landed its standing grant TWICE the moment the routing
stopped asking for a pump. The hold-back is a **PREDICATE**, not a result,
because that line runs BEFORE the branch.

**`RX_CONDS` IS ONE LIST WITH TWO READERS** — the skip in `execute` and
the dispatcher in `attackRx` — for `LATE_CONDS`' reason (v3.71): two
copies drift into a condition that is skipped and then never run.

### A DEFENDER SHRUNK FOR THE REST OF THE CHAIN (v3.89)

> *"Target card defending an **Assassin** attack gets -2{d} this combat
> chain."* — SHRED, the pool's only defender debuff

**THE AMOUNT IS READ, AND FOR ONCE THE POOL PROVES IT**: Shred prints
**-4 / -3 / -2** across its three pitches. Eighth outing of that rule and
the first that needed no synthetic.

**`defendValue` IS ALREADY THE ONE READER** of what a defender is worth
(v3.23) and `defSide` is already the card's CONTROLLER, so no caller can
forget to say. **KEYED BY UID**, because the card is TARGETED — a second
defender of the same name keeps its printed value. **FLOORED AT ZERO**: a
defender blocking for a negative would ADD damage no text grants. It
**ACCUMULATES**, and it expires through `closeChainGrants`, the shared
body both boards already call.

**WHICH CARDS DEFEND IS THE CALLER'S ANSWER** (v3.11, v3.24, v3.27), and
the restriction reads on **either side of the word** through
`attackQual` — seventh member of that family to invent no vocabulary.
Without the tail capture the "unreadable restriction refuses" guard is
DEAD CODE that reads like a rule (v3.67, v3.77), and the sabotage for it
comes back silent because the fixture cannot express the bug (v3.62).

**AND EVERY UNIT DRILL WAS GREEN WHILE THE CARD DID NOTHING.** `execute`
threaded the hand-blocker count into `attackRx` and silently dropped the
defender list, so Shred said *"nothing is defending"* in every real game
— while sixteen drills that called `attackRx` DIRECTLY all passed.
v3.20's condemn lesson: **drive the real entry point, or pin nothing.**

### A CROSS-SEAT ZONE MOVE, AND THE TIMING THAT BLOCKED IT (v3.88)

> *"When this attacks, **each hero** puts the top card of **their** deck
> face-down into **their** arsenal. If 2 or more cards are put into
> arsenals **this way**, this gets go again."* — CONCOCT DISORDER

**`execute` EVALUATES CONDITIONS BEFORE IT RUNS OPS** (v3.60), and on an
ATTACK card `fx.ops` ride to RESOLUTION while `runWayConds` fires at
DECLARATION — so the second sentence was answered against an empty record
on every copy, forever. v3.60 names both halves of its own answer
(*"pre-run when the op can safely move; the late pass when it cannot"*)
and left the attack case refusing; **this op can move**, because a zone
move between two decks and two arsenals depends on nothing the attack
does.

**AND IT IS THE CR-CORRECT MOMENT.** *"When this attacks"* fires on
DECLARATION. Riding to `pend.ops` puts it at resolution — the standing
approximation for the **other 14** attack cards printing a bare
when-this-attacks, which are measured and deliberately left alone.

**ONE OP FOR BOTH SEATS, NOT TWO.** The count is ACROSS them, and two ops
cannot thread a total between them — state no op carries.

**IT IS SEAT-ABSOLUTE, NOT ACTOR-RELATIVE** — the one op in `effects.js`
that deliberately loops `sides` rather than going through `act`/`foe`,
because *"each hero"* names both players and the card is not written from
anyone's point of view.

**FACE-DOWN, READ RATHER THAN DEFAULTED** (v3.69): read as face UP it
fires every arrow's put-face-up trigger for BOTH seats. **A full arsenal
or an empty deck puts nothing**, which is the whole of what the condition
asks — without either gate the count is always 2 and the sentence is
decoration.

**THE THRESHOLD TRAVELS IN THE CONDITION'S NAME**, so `thisWayMet` reads
it rather than knowing it. Hardcoding it was SILENT against every driven
drill: the card prints 2 and is the pool's only one of the shape, so a
synthetic printing 3 is what sees it — **sixth** outing of that rule.

**AND A CROSS-SEAT FEED LINE NAMES EACH SEAT** (v2.83) — seat 0's name is
literally *"You"*, so the verb and the possessive come from the name the
line just used, or it reads *"You puts the top card of THEIR deck"*.

### A STANDING ATTACK GRANT IS NOT A SINGLE-SHOT ONE (v3.87)

> *"Your attacks with **stealth** get +1{p} this turn."* — NIGHT'S EMBRACE

`buffQ` grants *"your NEXT attack"* and is **SPENT** by the card it lands
on. This applies to **every** matching attack inside its window and is
never spent. Getting it backwards is wrong in both directions — a standing
grant consumed by the first swing is weaker than printed, a single-shot
one left standing is stronger — which is v3.30's debuff/restriction split,
one grant over.

**THE WINDOW IS READ OFF THE PRINTED WORDS.** *"this turn"* expires in
`beginEndPhase` beside the five single-shot grants; *"this combat chain"*
at the CLOSE step, through `effects.closeChainGrants` — **one shared body
both boards call** (v3.01). Sweeping both in the end phase makes a chain
grant last a whole turn.

**THE QUALIFIER IS `attackQual`'s, ON EITHER SIDE OF THE WORD** — *"your
ARROW attacks"* is a leading class group, *"your attacks WITH STEALTH"* a
tail, one reader for both. Fifth member of the family to invent no
vocabulary. **An unreadable tail refuses the whole clause**: `false` means
*"a restriction I cannot read"*, and `qualMatches` answers TRUE for a
falsy qualifier, so a `false` reaching the side grants to everything.

**IT IS READ IN `linkPumps`, AND NOWHERE ELSE.** The card is an ATTACK
REACTION, so the grant does not exist when the attack is declared — read
only at declaration it cannot pump the swing it was played on, which is
the whole of what it does; read in both places the printed value lands
twice. The play context rides on `pend` from the declaration, because
`from`/`boosted`/*"this is an attack"* are facts no reader of the card can
recover (v3.31, v3.24).

**AND THE WHOLE-TEXT SELF-PUMP FALLBACK HAD NOT BEEN TOLD.** The card
granted its qualified +1 AND a bare unqualified one — driven, a 3-power
stealth attack dealt 5. v2.30's `VALUE-DOUBLED`, and the **third** time a
new op has arrived without `pumpRead` being widened (v3.00's `onLeave`,
v3.72's arsenal grant, this).

### A CHECK IS ONLY AS WIDE AS ITS OP LIST (v3.87)

`npm run fairness` reported **CLEAN** on that doubling, because
`VALUE-DOUBLED` compares a printed *"+N{p}"* against a hardcoded list of
two op kinds. It is a named constant (`PUMP_OPS`) and pinned as a SET now,
the way `wire.test.js`'s `HEADLESS` list is.

**WHEN YOU ADD AN OP THAT CARRIES A PRINTED VALUE, ADD IT TO
`fairness.PUMP_OPS`.** This sentence used to name `parser.pumpRead` as a
second list; v5.02 deleted it with the whole-text fallback, so there is one
list now (a retired function named as a live one, v4.60's shape). v3.12's `MODAL-SUMMED`
lesson restated: the tool's model going stale looks exactly like the card
being right, and the two are indistinguishable in a report.

**AND THE FIRST SABOTAGE SAID IT WAS STILL BLIND.** The edit was a
shell-quoted `python3 -c` whose anchor never matched, so nothing was
sabotaged. **Check that a sabotage APPLIED before believing the tool is
weak** (v3.50) — third time this fortnight.

### A COST CAN DESTROY SOMETHING OTHER THAN ITSELF (v3.86)

> *"**Instant** - {t}, destroy a **Gold** you control: Draw a card, then
> discard a card."* — GRAVY BONES

His deck read in full and his hero read **nothing at all**.
`parseHeroPower` refuses any activation cost containing *"destroy"* unless
it destroys **this**, so `build.js` built him **no powCard** and neither
board could offer the ability.

**AND HIS IS THE POOL'S ONLY COST OF ITS SHAPE.** Measured across all 797
records: 39 print a destroy in an activation cost and **38 of them say
"destroy this"**. That measurement is what makes this a NAMED third shape
— beside v3.39's counter cost and v3.74's soul banish — rather than a
widening of the guard, which is the never-parse-ahead-of-wiring rule.

**THE `{t}` NEEDED NOTHING.** `tapsToActivate` (v3.48) reads the hero's own
printed line for the tap in the cost half and already answered TRUE.
Carrying it a second time on the powCard is two records of one fact.

**THE NAME KEEPS ITS PRINTED CAPITALISATION** (v3.53) — a proper noun is
the only thing separating a token's NAME from a common noun, so matched
lowercased this claims *"destroy a card you control"*. He is the pool's
only card of the shape, so **sabotaging the anchor open is SILENT against
every pool fixture**; a synthetic near-miss sees it (v3.73).

**IT IS PAID ON ACTIVATION**, beside the tap and the soul banish — never
after the effect, the way an equipment's own `destroy this` is. Both
boards refuse it first through ONE reader (`abDestroyBoard` +
`boardEntryNamed`), and the destroyed Gold reaches the **graveyard**,
turn-stamped (v3.54).

**AND A GRAVE-ORDER SABOTAGE AT ONE SITE CANNOT SAY THAT A CHARGE MOVED.**
Written as a swap of the unshift for a push it reported SILENT, because
with an empty graveyard both orders leave the Gold at the same index.
The sabotage that bites MOVES the charge to the late site — v3.62's rule,
second outing.

### A PREGAME ZONE, AND A COST THE CHAIN MOVES (v3.86)

Fai's graveyard PICK has read for versions. He opened with an **empty
graveyard**, so the return had nothing to fetch; and his discount was
dropped, so the ability cost 3 on the turn its whole point is that it
costs 0.

**THE PREGAME HALF IS DASH'S SHAPE, ONE ZONE OVER.** The pool prints
exactly **two** *"you may start the game with"* lines. The card's NAME is
read off the printed line (v3.21) — a synthetic hero naming a different
card proves it, because Fai prints only one. It is **spliced out of the
deck** (or `CARD-IN-TWO-ZONES`) and stamped **`_gy: 0`**, because a card
stamped with the current turn satisfies every *"…put into a graveyard this
turn"* clause on turn one, his own second hero clause included.

**AND `makeSide` SILENTLY DROPPED THE SEED** — it hardcoded `grave: []`
while taking every other zone from its options. Found by DRIVING the
opening, not by reading the field list, because every zone `newMatch`
seeds happened to be one `makeSide` already took.

**THE DISCOUNT IS THE CALLER'S ANSWER.** The combat chain is game state,
not a fact about the side, so `effCost` takes an optional third argument
and a caller that says nothing pays full price (v3.24). **It lands INSIDE
`effCost` rather than at the call sites**, because v3.80's lesson is that
a cost read three ways at three sites is how a seat ends up owing
resources — and a rich seat raises the printed price either way, so the
sabotage that finds a half-threaded discount is a seat holding **exactly**
the discounted amount with an empty hand.

### A BOLD ABILITY NAME IS ANNOTATED, NEVER SUPPRESSED (v3.86)

Briar prints *"**Essence of Earth and Lightning**"* and Iyslander
*"**Essence of Ice**"* on lines of their own. The audit splits hero text
on newlines, so a NAME arrives looking exactly like a sentence and has
reported unread since v3.21 — **recorded in prose so nobody chases it**,
and a doc claim is a test with no assertion (v3.41).

**THE DATABASE NAMES THEM ITSELF**: both appear in the record's own
`card_keywords`. The bold marker cannot be used — `mapDbCard` strips `**`
before anything here sees a record. **The discriminator is
`tools/ledger.js`'s CLOSED VOCABULARY**, because that field also carries
real keywords (Crouching Tiger's entire text is *"Ephemeral"*).

**MEASURED OVER THE WHOLE POOL:** 63 `card_keywords` entries, 59 ledger
keywords, and of the four that are not, only these two are on a HERO.

**IT ANNOTATES; IT DOES NOT SUPPRESS.** The clause stays in the uncovered
count, or a hero printing a real keyword on its own line vanishes from the
report. Over-reporting is the safe direction.

**AND THE PREGAME PLACEMENTS WERE NEVER CENSUSED.** `startItem` has been a
build field since Dash and was never in `PASSIVES`, so the forward census
skipped it — a `HERO_STATICS` row naming a build fact nothing verified.
v3.21's one-sided ledger in the other direction, and adding Fai's
`startGrave` is what made it visible.

### AN AURA THAT IS A WEAPON (v3.84)

> *"During your turn, auras you control with **ward** are weapons with
> base {p} equal to their **ward** and \"Once per Turn Action - {r}:
> Attack\". Your aura attacks with one or more +1{p} counters get go
> again."*

**ENIGMA'S WHOLE ENGINE.** The Spectral Shield token's entire printed text
is *"Ward 1"* — no attack at all — and her hero's clause 1 prices *"your
first Spectral Shield ATTACK each turn"*. Cosmo is what makes that attack
exist.

**THE ROUTE IS `from: "aura"`, `from: "ally"`'s TWIN** (v3.44), so
everything after the seam came free. What is new is that **the grant comes
from a DIFFERENT CARD** — an ally prints its own attack, an aura is handed
one by whatever is equipped — so `parser.auraAttackOf` takes the SIDE, and
*"during your turn"* is the caller's answer **with no default**.

**THE POWER IS THE PRINTED WARD**, and Cosmo's own text is what settles
that reading: *"base {p} equal to their WARD"* is a number the aura
CARRIES, not the side's prevention pool. Spectral Shield prints 1 and
Waxing Specter prints 3, so a hardcoded 1 is right for one and wrong for
the other — fifth time that fixture rule has been needed.

**WHETHER A BOARD AURA'S WARD ALSO FEEDS THE PREVENTION POOL WAS RECORDED
AS OPEN HERE, AND v4.34 ANSWERED IT FROM THE PRINTING** — SEN037 reads
*"destroy this to prevent 1 of that damage"*, so there is no pool at all:
the permanent carries the number and pays for it with itself.

### A GUARD BELONGS TO THE SHAPE — THIRD OUTING (v3.84)

`declareAttack`'s `inPlay` guard was written for weapons (*"a weapon stays
equipped, so it never leaves the gear zone"*), told about allies at v3.44,
and had to be told a **third** time. Measured before it was: **3182
`CARD-IN-TWO-ZONES` violations in 210 self-play games**, the board and the
chain both holding the same aura.

**The shape is "an ACTIVATION route leaves its card where it is"**, and
every new source of attacks belongs there the day it is built. A drill
asserts the guard names every route.

### A ROUTE WITH NO CALLER IS NOT BUILT — THIRD TIME IN ONE CYCLE (v3.84)

`sparring.js` reads no card text by contract, and an aura's power is its
printed WARD rather than a `power` field — so the route existed and
nothing could propose it. v3.50's allies, v3.80's non-attacks, and now
this.

**ASKING JUDGE IS IN CONTRACT.** `judge.boardAttackOf` answers for both
routes and the policy asks judge, which keeps ONE reader (judge asks the
parser) and leaves `sparring.js` free of card text. **Measured: Enigma 3
wins → 24, and the first 210-game run with ZERO stalls.**

**WHEN YOU BUILD A ROUTE, GO AND COUNT HOW OFTEN IT FIRES.** Three times
in one cycle the answer was zero.

### EPHEMERAL WAS READ THREE WAYS ACROSS TWO FILES (v3.82)

| reader | tested |
|---|---|
| the trainer's `gy()` | the **keyword list** |
| judge's `toGrave` | a printed **reminder sentence** |
| judge's `effectsFor` stamp | the same reminder sentence again |

**Measured over all 797 records: ONE card is ephemeral by keyword and NOT
ONE prints the reminder text.** The database carries no reminder text for
any keyword — this file says so in four other places — so both of judge's
readers matched **nothing, ever**, and Crouching Tiger reached the
graveyard at the table while the trainer correctly dropped it. A card the
rules REMOVE FROM THE GAME, handed back to the player, on the board that
is supposed to be the CR-exact one.

v3.01's shape, with the twist that the strict board is the one that had it
wrong and its reader was written against text that has never existed.

**`parser.isEphemeral` is the one reader, and it asks `printedKw`** —
v2.84's three questions. A card that merely MENTIONS ephemeral does not
have it, and removing it from the game would be the golden rule broken at
the keyword level. No pool card tells the two predicates apart, so the
drill uses a **synthetic near-miss** (v3.73's Crash-and-Bash
discriminator, one keyword over).

**WHEN A READER TESTS REMINDER TEXT, GO AND COUNT THE RECORDS THAT PRINT
IT.** Twice now that count has been zero.

### THE DEAD `rune` FIELD, AND TWO DOC CLAIMS THAT WERE BOTH FALSE (v3.82)

This file said from v2.23: *"There is no `sd.rune` field any more — a
drill would fail if one came back."* **Both halves were false.** The field
was still declared in `makeSide`, still shipped down the wire, and **read
by nothing at all for sixty versions** — while `sides.js`'s own comment
two lines above cited `rune` as an example of a field *already retired*,
reasoning from the thing it stood next to.

Dead rules STATE is worse than dead code elsewhere: it reads as a rule
somebody can reach. Retired from `SIDE_FIELDS`, `makeSide` and `wire.js`
(`WIRE_V` → 2, because the payload shape changed), symmetry ledger **47 →
46**, and the promised drill now exists — it holds every derived count
(`rune`, `frost`, `rot`, `fra`) to having no stored twin.

### A SCENE'S FIXTURE MUST NAME ITS CARD (v3.82)

Three of the eight new scenes were wrong before the engine was:

- the Viserai rite scene took *"the first Runeblade non-attack in his
  SHUFFLED deck"* — a different card under a different seed, and it landed
  on **Mauvrion Skies**, whose own text queues a Runechant. **A fixture
  that depends on a shuffle has not named what it is testing.**
- the Iyslander scene omitted **`notYourTurn`**, the clause's own first
  gate and the entire point of the card, and read the grant as dead.
- the Fai scenes asserted two things that had not been measured.

**Check your own fixture — sixth, seventh and eighth time.**

### NAMING THE HERO IS A JUDGEMENT TOO (v3.81)

`sparring.offence` returned `target: "hero"` unconditionally, and the note
above it said choosing was *"a judgement about playing well that this
policy does not make"*. **Naming the hero is a judgement too, just an
invisible one** — and it left the whole ally-combat branch, built across
v3.44, v3.45 and v3.46, with ZERO coverage. Driven: the old target
produces **0 ally deaths in 20 games**, the choice produces **57**.

**THE RULE IS TWO CR FACTS AND TWO PRINTED NUMBERS**, which is what keeps
it inside the no-card-text contract:

| | |
|---|---|
| CR 7.3.2a | an attack on an ally **cannot be blocked** — it always connects, so `power >= life` is a guaranteed kill |
| CR 4.4.3a | ally life **resets** at end of turn, so anything short of a kill is thrown away |

Take an ally when this swing kills it outright AND it prints power of its
own; otherwise the hero, still the answer that is always available. **The
uid is the ENTRY's, not the card's** (v3.50's coincident-fixture trap).

### A COUNTER THAT SPELLS THE WRONG WORD REPORTS ZERO (v3.81)

`tools/selfplay.js` counted ally deaths with `/dies|died/` and the engine
prints *"…takes 6 and **goes down**"*; it counted Gold with `/Gold token/`
and the mint prints *"**Gold created** on your board"*. So `death 0, gold
0` stood for three versions — **the last of them after the route already
worked.**

**A SCAN AIMED AT THE WRONG WORD REPORTS ZERO EXACTLY AS A MISSING
FEATURE DOES.** v3.00 records the same defect with the opposite sign: a
source scan aimed at the wrong FILE *passes* by finding nothing, and this
one *failed* by finding nothing. v3.50's own lesson — *"`death 0, gold 0`
is how the ally gap announced itself"* — was written about this counter,
which makes it the second time the same instrument has been believed.

A drill pins the counter's phrase and the engine's phrase **together**, so
a rewording of either breaks a test rather than silently zeroing a count.
**death 0 → 167 · gold 0 → 24.**

### THE POLICY COULD NOT PLAY A NON-ATTACK (v3.80)

`sparring.offence` filtered its candidates on **`num(x.c, "power") > 0`**,
and a non-attack prints no power — so the policy could not play one from
any zone in any state, and never had. Measured over the fifteen precons,
the share of each deck it could never touch: **Dorinthea 91%, Blaze 88%,
Iyslander 85%**, Enigma 62%, Gravy 55%, Viserai/Arakni/Lyath 52%, Briar
48%, Azalea 45%, Kayo 4%.

**THREE SYMPTOMS NOBODY HAD CONNECTED.** Iyslander and Enigma won ZERO of
210 games and Blaze won 2; every one of the 7 stalls was between two of
those three; and a stalled game was literally **both seats passing forever
with four LEGAL plays in hand**. v3.50's sentence one source over: *a
feature with no caller looks exactly like a feature that works, until you
count.*

**AND THE HARNESS WAS EXERCISING HALF THE ENGINE.** Every arcane, aura,
token mint and pump in the pool rides on a non-attack.

**IT SITS LAST, AND THE ORDER IS A PRINTED-NUMBERS ARGUMENT.** Everything
above it deals damage or spends no card; a non-attack spends a card AND
the action point, and a card in hand can always block. `cost` and `pitch`
are printed numbers and `legal` answers the rest, so the no-card-text
contract is untouched. Stalls **7 → 1**, and every hero wins games.

### AN ACTIVATION READS ITS COST THREE TIMES (v3.80)

| reader | asks |
|---|---|
| `judge.legal` | could this seat **raise** it? (pool + what it can pitch) |
| `judge.doActivate` | must a **payment** open? (pool alone) |
| `effects.execute` | **charge** it |

**Only the third used `effCost`.** Driven: Briar activating Scorpio, Comet
Tail (printed `{t}`, so 0) **under a Frostbite**, which taxes +1. `legal`
said yes against 0, `doActivate` saw `0 > 0` and opened no payment, and
`execute` charged 1 into a seat holding 0 — **`res: -1`**, `NEGATIVE-RES`,
CR 4.4.3e, and the `legal`/`reduce` agreement `fuzz.test.js` exists to
hold.

**v2.80 FOUND THIS ON THE PLAY ROUTE AND LEFT IT WRONG ON ALL THREE
ACTIVATION ROUTES.** Its own words: *"`effCost` is READ TWICE and the reads
are different questions."*

**THE ALLY BRANCH STAYS PRINTED, DELIBERATELY** — `execute` charges
`allyAttack(card).cost` there, not `effCost` (v3.44). **Each read asks
what its own charge site asks**, and a sabotage switching the ally branch
fails two drills.

**IT NEEDED THE POLICY FIX TO BECOME REACHABLE**, because a Frostbite
arrives on a NON-ATTACK. A guard rail is only as good as the states that
reach it — which is the argument for `npm run play` stated from the third
end now.

### `PENDING_KINDS` IS A CENSUS, AND THE POLICY WAS A THIRD BLACKLIST (v3.80)

v3.35 made `judge.PENDING_KINDS` a census because the TABLE's demux was a
blacklist. `sparring.payAction` was the same shape: it branched on `boost`
and fell through to a `paySel` that `legal` REFUSES. Unreachable until
now, and for a precise reason — **`split` and `addPay` are both opened by
non-attack plays**. Measured: 21 refusals in 210 games, every one Burn Up
// Shock. **When a census exists, grep for every consumer of it.**

### THE ONE REMAINING STALL IS A REAL DRAW (v3.80)

`iyslander-boltyn-0` runs to turn 1566 with **both decks empty**, two
cards in each hand, and `Raydn, Duskbane resolves for 0` forever. CR 4.5.3
has no deck-out loss — three ways to lose and no more — so it is a genuine
unwinnable board, not an engine defect. Recorded rather than "fixed" by
inventing a rule.

### A CARD AT `none` WHOSE PAYLOAD PARSES IS A COST OR A TRIGGER (v3.79)

**The cheapest diagnostic in this project, and it moved two cards.** Both
Radiant Touch and Back Alley Breakline read tier `none` while their
payloads — `ward 2` and `ap 1` — parsed perfectly on their own. Only the
COST PREFIX and the TRIGGER refused, and each was waiting on machinery
built two versions earlier and never gone back for.

v3.47's rule, restated from the other end: *when you build a mechanic,
sweep the refusals that were waiting on it* — and the way to find them is
to run every `none` card's payload through `classifyClause` by itself.

**RADIANT TOUCH.** *"Instant - Banish **this and** a card from your soul:
Prevent the next 2 damage…"* — the `ward` pool is v3.67's, the soul cost
v3.74's, and the anchor demanded the soul be the WHOLE cost. One optional
middle: it is the same cost with a second object, not a second reader.
**The self-banish is the drawback and it lands** — a prevention pool you
can raise every turn for one soul card is a different card.

**AND THE EQUIPMENT POWCARD BUILDER HAD NEVER STAMPED A SOUL COST.** v3.74
taught the parser and stamped the HERO builder alone, so an equipment
ability printing the identical cost was built with the cost silently
DROPPED — the free-ability bug v2.04 fixed. **v3.63's rule, second
outing: when you add a flag to one powCard builder, grep for the others.**

**`sweepGear` HAS TWO DESTINATIONS NOW, READ OFF THE MARK.** A destroyed
permanent goes to the graveyard (the 2026-08-29 ruling); a **banished**
one is out of the game, and the two `retrieve` cards fetch gear out of a
GRAVEYARD — so filing a banished piece there hands back a card the text
removed from play. One sweep, because v3.54's index hazard is the same for
both, and it is **marked rather than spliced** for that reason: this is an
Instant, playable during exactly the block whose `blockG` holds indices.

**BACK ALLEY BREAKLINE.** *"…puts this face-up into a zone **from your
deck**, gain 1 action point."* v3.71 built that event for Azalea's cycle.
**A DIFFERENT TRIGGER, NOT A VARIANT OF `arsenalUp`** — that one fires on
any face-up put, so routing it there pays an action point off a put from
the HAND. It fires AFTER the card is face up and after the line that says
so, because the sequence is the lesson (v3.60).

**LATENT, MEASURED, AND READ CORRECTLY ANYWAY.** Azalea's ability is the
pool's only source of the event and the card is in GRAVY BONES' list, so
no deck holds both halves — v3.73's rule. **And the measurement's own
fixture was wrong first**: it spelled *"face up"* where the card prints
*"face-up"*, found nothing, and reported the event unreachable — which
looks exactly like a correct latency result. **Check your own fixture,
sixth time**, and prefer the field the engine sets to a regex over text.

### LYATH — THE LAST UNFAIR ENTRY, AND WHY IT IS SPENT AT THE DEAL (v3.78)

> *"The base {p} and {d} of cards you control are halved, rounded up.
> **(5 becomes 3.)**"*

**THE ONLY UNBUILT DRAWBACK IN THE POOL.** `npm run sweep`'s UNFAIR block
carried exactly one entry from v3.21 to v3.78 and this was it, so he
played **strictly better than printed** for nineteen versions — the
direction that steals games — while the tool reported it every run.

**THE PRINTING SETTLED THE ROUNDING, FOURTH TIME.** `functional_text`
stops at *"rounded up"*; the **SLY001 card face** carries *"(5 becomes
3.)"*, which rules out floor and round-half-even on its own. Clash of
Agility, Thunder Quake, Pick Up the Point, and now this —
`card.printings[].image_url` is in the pool record. **The `ceil` matters
most at the BOTTOM of the range**: a 1-power attack halves to 1, and
floor reads it as a blank.

**IT IS SPENT AT THE DEAL, AND THAT IS THE WHOLE SAFETY ARGUMENT.** The
alternative was a `halve` flag threaded to every site that reads a base
value — the attack declaration, `linkPumps`, `defendValue`, `gearDef`,
the `pumped` condition, phantasm's 6-power popper, every prompt filter,
and every total shown to the player. **Thirty call sites is thirty chances
to leave one out**, and v3.23 already states that half-building a value
change is *worse than the honest gap*. `build.halveCard` runs once, over
the deck and the gear; one place cannot be half-built, and **the display
is right for free**.

- **Non-destructive**, printed value kept on `_printedPow`/`_printedDef`.
- **The stamp is opt-in** (v3.58) — only where the value actually MOVES.
- **Power and def only.** An ally prints power and **life**, and life is
  not {d}: the card names two symbols and neither is health.
- **The gear halves BEFORE any wear**, or `gearDef` halves a `curDef`
  that has already been counted down.
- **The counters are not the base.** `effects.js` folds a +1{p} counter
  into what it calls the swing's base — right there — but this line says
  BASE, so the printed number halves and the counter rides on top.

**A DEAL-TIME PASSIVE CREATES A COUPLING, SO DRILL IT.** A hero who
gained the halving MID-GAME would not re-halve an already-dealt deck.
Arakni is the only hero who changes (v3.76); measured, none of her six
Agents prints it, and a drill fails the day one does.

### A TURN-SCOPED GRANT IS NOT A BOARD STATIC (v3.78)

> *"Defending action cards you control get +1{d} this turn."*

Briar's `defGrant` sits in the arena and `defendValue` finds it by walking
the board. Lyath's is fired by an **activated ability**, applies to cards
nowhere near the board when it fires, and expires with the turn — **a
board walk cannot see it and a grant cannot be re-derived**. It lives on
the side (`defActionBuff`), and `defSide` is already the card's
CONTROLLER, so no caller can forget to say.

**IT IS A WINDOW, NOT A CHARGE.** Every action card he declares this turn
gets it; a grant consumed by the first block is weaker than printed. It
**accumulates** rather than being assigned, or a second source is dropped.

**AND THE SUBJECT IS THE UNION, NEVER THE COMPLEMENT.** `isActionCard` is
*not* `!isNonAtkActionCard`: a Defense Reaction carries no Action at all,
so the complement of one twin sweeps in a whole type the line never names
— v2.44's *"Reaction" contains "action"* one predicate over.

**THE TWO CLAUSES COMPOSE, AND THAT IS THE HERO.** Goon Beatdown prints
3{d}, is dealt at 2, and the boo lifts it back to 3. A drill testing
either half alone never sees that the numbers have to meet.

### ADDING A DUPLICATE BESIDE A DUPLICATE IS THE MOMENT TO LOOK (v3.78)

`isNonAtkActionCard` was written in `effects.js`, **MOVED** to
`parser.js` at v3.31 when `qualMatches` needed it — and a byte-identical
copy stayed behind. Two bodies of one rule is the no-mirror rule broken
inside the engine, and it is the shape that makes a sabotage silent:
change one copy and the other keeps the drill green (v3.41's
`quotedText`). Found only because a THIRD sibling was being added.

**Measured: 21 sabotages, 21 bite, 0 silent. Self-play Lyath 20 wins →
11** — the UNFAIR claim made concrete, and he lands mid-pack rather than
collapsing because the boo rider buys some back.

### TARANTULA — AND A TRANSFORMATION THAT WAS A DOWNGRADE (v3.77)

v3.76 gave Arakni six Agents to become and **every one of their abilities
REFUSED** — five on a `Discard an Assassin card` cost `parseHeroPower`
declines by design, Trap-Door's on a deck search. So the mechanic worked,
announced itself in the feed, swapped the hero's whole ability half, and
made her **strictly worse**: she lost the stealth passive she has and
gained an ability nothing reads.

**That is the no-op blind spot wearing a hero's face**, and it is worse
than an unbuilt card, because the game TELLS the player something
happened.

> *"Whenever a **dagger** you own hits a **hero**, they lose 1{h}."*

**THE EVENT IS ALREADY ON HER BOARD.** Mark of the Huntsman ×2 is in her
own gear and is a real swinging Dagger, so nothing had to be built for the
trigger to be reachable — `linkPayload` is the site, beside
`weaponRefresh`, and `heroHit` has been the caller's answer since v3.45.
*"Lose {h}"* is read as damage, the reading the parser already gives the
printed phrase one rule over.

**THE PRINTED SUBJECT IS AN OBJECT, NOT A ROUTE.** The first draft also
gated on `from === "weapon"`, which the card never says: *"a dagger you
own hits a hero"* is silent about HOW it hit. `pend.card` is the resolving
card on every route, so the type test is the only thing the line actually
restricts. **Measured before dropping it** — the pool prints exactly two
Dagger records and both are Weapons, so nothing moves today; a
Dagger-typed ally or attack card would have been silently refused, which
is v3.65's ally-attack route one card over.

**AND A `total > 0` BESIDE IT WAS DEAD — v3.67, IDENTICALLY.** Both
callers fold it into `heroHit` already (the trainer `total > 0`, judge
`total > 0 && not an ally`), so it could never fire on its own: a second
description of CR 7.5.5 sitting beside the one that governs. Sabotage
found it, as it found `off > 0`. **Dead RULES code is worse than dead code
elsewhere** — it reads as a rule somebody can reach.

Removing it also made the OTHER sabotage expressible: with `total > 0`
gone, dropping `heroHit` fires the drain off a fully blocked swing, so the
existing blocked-swing drill bites where before it could not. **A
redundant guard does not only fail to test anything — it hides the drill
that would.**

**FOUR SILENT SABOTAGES, FOUR BETTER FIXTURES.** Every one is a shape this
file already names, which is the point of running the pass at all:

| sabotage | silent because | seen by |
|---|---|---|
| the magnitude hardcoded to 1 | **she prints 1** | a synthetic Agent printing 3 (v3.32, v3.74) |
| `heroHit` dropped | the trainer wires no ally targeting | `linkPayload` driven directly, both halves (v3.45) |
| the route re-invented | no non-weapon Dagger exists | a synthetic Dagger-typed attack card, with a Sword control |
| the word boundary dropped | nothing real spells one subtype inside another | a *"Daggerfall Sword"* near-miss — v2.44's trap, third outing |

**AND THE FIXTURE WAS WRONG BEFORE THE ENGINE WAS.** The ally drill
expected the dealt damage in the life total; `linkPayload` is handed the
damage **already subtracted** — its own header says so — so what comes
back is the drain alone. Check your own fixture, fifth time.

### ARAKNI — A HERO THAT CHANGES MID-GAME (v3.76)

> *"At the beginning of your end phase, if an opponent is **marked**, you
> become a random **Agent of Chaos**."* — and every Agent prints *"At the
> beginning of your end phase, **return to the brood**."*

**THE DATABASE CANNOT NAME ITS OWN SET.** No `types` entry, no `subtypes`
entry and no `type_text` anywhere in 4,952 live records contains the word
"Agent". A hand-written list is inventing card text at the SET level, so
the set is derived from the two things that ARE printed: the **class** the
sentence names (captured as a STRING, v3.21's rule) and the **Demi-Hero
type**, read off the structured array. Exactly six records — the same six
her own `referenced_cards` lists.

**BECOMING ONE SWAPS THE ABILITY AND NOTHING ELSE**, and that is a
MEASUREMENT rather than a simplification: every Agent prints `health: "*"`
and intellect 4, and Arakni prints intellect 4. `build.heroAbilities` is
that half, extracted so the deal and the swap call one body.

**RETURN RUNS BEFORE BECOME.** Reversed, she becomes an Agent and
immediately returns, and the mechanic is invisible.

**THE PICK IS SEEDED AND THE SET IS SORTED.** "Random" has to be
reproducible: two peers replaying one log pick the same index out of the
same stream, and an unstable order makes them different Agents (v2.26).

**AND READ THE CLASS BEFORE THE SWAP** — the swap overwrites the very
field that named the set, because an Agent carries no `becomeAgent` of its
own. The first draft read it for the feed line afterwards and threw.

### A CLOSURE CANNOT HOLD A THING THAT CHANGES (v3.76)

The trainer read its build ledger out of `built.both`, a `useMemo`
constant — **immutable by construction**. Every rule up to now asked a
build a question whose answer never moved, so nothing noticed; the first
rule that CHANGES a hero could not reach that board at all. The feed would
have announced the transformation while every passive kept answering for
the hero she used to be: v3.01's one-board shape, created deliberately
rather than found.

`builds` is a `GAME_KEY` now — it has always been shared state at the
TABLE, where `judge.newMatch` puts it there — the trainer seeds it with the
construction inputs stripped exactly as judge strips them, and **all three
build helpers take the state**. `bOf` used to close over `g`, which inside
a `setG` reducer is the PREVIOUS state: harmless while the only thing it
read was `_dummy`, and a stale read waiting for the day a build moves.

**WHEN A NEW KIND OF THING BECOMES MUTABLE, GREP FOR WHO HOLDS IT.**

### A DEMI-HERO IS KEPT BY ITS TYPE, LIKE A TOKEN (v3.76)

The six Agents are records no deck lists. `tools/pin-pool.js` keeps them by
type and `index.html`'s loader keeps them by the identical test — one rule,
two readers, because a pool the Node tools can see and the phone cannot is
v3.21's fixture-and-production split. **`DATA_VER` moves with it**: a warm
cache has no Agent to become.

**THEIR ABILITIES STILL REFUSE, AND THAT IS THE POINT OF PUTTING THEM IN
THE POOL.** Five print `Discard an Assassin card` — a cost
`parseHeroPower` declines by design — and Trap-Door's is a deck search. A
transformation into an ability nothing reads is the no-op blind spot if it
ships quietly, and the opposite of it once the audit counts those clauses
every run.

### AZALEA — THE HERO ABILITY *IS* THE DECK (v3.71)

Her deck read **28 of 32 `full`** and her hero read **nothing at all**.
`parseHeroPower` refused the line, so `build.js` built her no powCard and
neither board could offer it — while every arrow in the deck triggers on
being put **face UP** into the arsenal and **Crow's Nest** watches for one
put face-up **from the DECK**, which nothing in the pool could do. Read
the hero ability before the cards (v2.55, Kayo), for the second time.

**THREE SENTENCES, ONE OP.** Two of them reach across the clause split —
*"if you DO"* names the first sentence's put, *"IT"* names the card the
second one moved. Three independent ops would need `runOps` to thread
"did the last one fire" and "which card was it" between them, which is
state no op carries, so the reader is a WHOLE-CARD one in `fxParse`.

**"IF YOU DO" IS LOAD-BEARING.** An empty arsenal puts nothing on the
bottom, so nothing comes off the deck. Read unconditionally it is
strictly better than printed on the one state where the cost cannot be
paid. (With an EMPTY DECK the same card comes straight back, face up —
the literal reading, and right. The first drill written for it expected
the opposite: **check your own fixture**, fourth time.)

**THE FACE-UP WALK IS ONE BODY NOW** (`faceUpArsenal`). It was inline in
`applyAnswer` because a `pick` from hand was the only route that existed;
a second copy is how one board fires Swift Shot's go again and the other
does not. `heave` was a THIRD site that sets `_faceUp` and fired no
trigger — measured (Thunder Quake is Guardian, no arrow deck holds it),
latent, and recorded rather than half-moved. **BUILT AT v4.05**, and the
record is discharged; see the section of that name below.

**`parseHeroPower` ACCEPTS A SECOND NAMED SHAPE**, never a relaxation.
The powCard carries the whole printed line and `execute` re-reads it, so
answering on the first sentence alone costs nothing — the same argument
v2.34 makes for the arsenal PUT, and the same narrowness.

**AND THE GRANTED-KEYWORD VOCABULARY IS CLOSED.** `dominate` is the one
keyword an arsenal stamp can be spent on — `parser.defCap` is its single
reader — so an unknown keyword drops the GRANT and keeps the cycle.
v3.55's rule about counter kinds, one mechanic over.

### THE LATE CONDITIONS ADDED TO A NUMBER NOBODY SPENT (v3.71)

Three printed shapes cannot be answered when the card is played:
`pumped` (*"if this has {p} greater than its base"*), `defLt2any`
(*"defended by fewer than 2 cards"*) and `defLt2` (*"…non-equipment
cards"*). They were evaluated inside **`linkPayload`**, which is handed
the damage **DEALT** and is called *after* both boards have already
subtracted it from life — so a `+N{p}` there moved the crush threshold
and the on-hit gate and **never once touched a hero**.

| card | printed |
|---|---|
| Short Shrift · Wee Wrecking Ball · Walk in My Shoes | +1{p} when pumped |
| **Widowmaker** (Azalea's) | +3{p} against one defender |

Twelve records, every one **WEAKER than printed** — the direction the
one-sided sweep is built not to look in — and all `tier: full`.

**THEY LIVE IN `linkPumps`**, whose whole job is the attack's power
before the wall. The arithmetic is unchanged (`(power + N) - wall`) and
it is the ONLY placement under which `heroHit` can be right: a swing
blocked to nothing that the bonus lifts back over the wall has now hit,
and the old ordering had already decided it had not.

**AND `pumped` ASKED THE WRONG NUMBER** — the dealt damage against the
printed base, so 4 pumped to 6 and met by a wall of 3 was "not pumped".

**AND THE FEED CONTRADICTED ITSELF.** `execute`'s loop had no case for
any of the three, so they fell through to `false` and printed *"condition
not met (pumped)"* four lines before *"pumped above base — +1 power"*.
**`LATE_CONDS` is one list with two readers** — the skip and
`pend.lateConds` — because two copies drift into a condition that is
skipped and then never run.

### AN ANCHOR IS WRITTEN AGAINST THE LEVELLED TEXT (v3.71)

The pool prints **two wordings of `pumped`**: three Guardian attacks say
*"this HAS {p} greater than its base"*, Bolt'n' Shot says *"this CARD'S
{p} IS greater than its base"* — v3.65's rule, and v3.36's.

**AND THE WIDENING DID NOT FIRE**, because `SYNONYMS` rewrites *"this
card's"* to *"this's"* before `classifyClause` sees a word of it. A
pattern spelling the PRINTED form matches nothing and looks exactly like
a pattern that is simply wrong. **That table is the first place to look
when a widening you verified in isolation does nothing.** v3.53 is the
same lesson from the other end, where the lowercasing ate a printed NAME.

Bolt'n' Shot went `none` → `full` on that alternation alone: its rider
(*"and \"When this hits, reload.\""*) had always parsed, and `reload` has
been live since v3.69.

### A GRANTED dominate NEVER REACHED THE TABLE'S WALL (v3.71)

`parser.defCap` merges a held grant with the card's PRINTED keyword and
both walls call it — but `_kwGrant` is resolution-scoped and `judge.js`
calls `defCap` with no `kwGrant` at all. **Pulping** is the pool's only
such card and its restriction was dropped at the table for as long as the
table has resolved card text. v3.01's shape.

Folded onto `pend` at **DECLARATION** — the only moment both facts exist
— and idempotent for a card that prints the keyword, so it adds the
granted case and changes nothing else.

**THE MESSAGE BELONGS TO THE TAKEN GRANT, NOT THE MERGED CAP.** Folded
together, an attack that simply PRINTS dominate announced itself as
*"what that restriction was waiting for"* — a feed line about a grant
that never existed.

### A DRILL THAT DRIVES A REDUCED ENGINE REPORTS ON THE REDUCED ONE (v3.71)

`test/sparring.test.js` built a card map for `buildSideDefault` and never
called `J.setDb` — so **every game it drove ran with no database
registered**, and `effects.js` resolves a token through `getDb()`: Kayo's
Might, every Runechant and every Frostbite silently minted nothing.

It surfaced as the mirror-balance band breaking. Enforcing Pulping's
dominate swung that thinner game **10-2**; with the database registered
the same fix moves it **not at all** (7-5 either way, measured both ways
round). **When a band like that breaks, look at what the fixture is
PLAYING before you widen it** — v3.00's silent-skip lesson wearing a
different hat.

### A ONE-SIDED HERO LEDGER, ONE LAYER IN (v3.71)

`tools/audit.js`'s `analyzeHero` asked `HERO_STATICS` and
`parseHeroPower` — and `parseHeroPower` answers about the ability's FIRST
sentence only. Everything after it is read by `fxParse` over the
powCard's whole printed line (v3.39's `_hEffFull`), so a fully built
ability reported as three unread clauses. v3.21's shape, one layer in.

The line comes from **`build.heroAbilityLine`**, exported for the
purpose: an audit that re-derived it is the no-mirror rule broken between
a tool and the engine. `analyzeHero` is exported too, so
`test/dorinthea.test.js` stops re-deriving the covered-test inline — its
copy already knew nothing about the riders and would have called Azalea
unfinished. **Bravo is the control**: his deck reads 100% and his hero
0%, so the census cannot pass by answering TRUE for everything.

### A STALE `pending` IS LOAD-BEARING, AND THE LEDGER IS DRILLED NOW (v3.70)

`test/ledger.test.js` pins the SET of keywords whose status claims nothing
is built, because `failstates.js` grades severity from that status rather
than from a grep. It found two on its first run, both confirmed by DRIVING
them rather than counting mentions:

| | was | is |
|---|---|---|
| `charge` | `pending` | **live** — `fx.chargeCost` parses, `execute` charges the soul, `hist.charged` records it, four cards read `full` |
| `surge` | `unreviewed` | **partial** — read into a `surgeOverN` condition and evaluated, but the condition is APPROXIMATED as `amp>0` rather than the damage dealt |

`reload` (v3.69) was the same shape. **A mention count is a signal and never
a verdict** — "Seismic Surge" is a token's name, not the keyword — so the
drill pins a SET the way `wire.test.js`'s `HEADLESS` list does, and moving
one is a deliberate edit.

### CI EXISTS (v3.70)

`.github/workflows/ci.yml`. Until now **nothing but a human ran `npm
test`** — the project has zero dependencies and the suite takes 31
seconds, so there was never a cost argument. It runs on a fresh clone with
no card-database cache (verified by moving `tools/.cache` aside), and it
**asserts the skip count** (5 as of v4.32), because v3.00's whole lesson is that a
silent skip is not a pass. It also runs `npm run scenes`, compiles both
`text/babel` blocks, and — after a push to `main` — curls the live URL,
every engine module the page loads (count DERIVED from `index.html`, never
stated) and checks the live `APP_VER` matches the repo. That closes the gap
between "pushed" and "live" which a session cannot check for itself.

### A TOKEN THAT WORKED AND READ NOTHING (v4.04)

`effects.isInertia` was `norm(b.card.name) === "inertia"` — **a card
special-cased by NAME**, which is this file's own golden rule broken, and
exactly **v3.22's Runechant defect one token over**: built by name, while
the parser filed its clause `skip` and the card reported `tier: none`.

**A TIER THAT SAYS `none` ON A CARD THAT WORKS IS A LEAD** (v3.93, third
outing) — and what surfaced it is that `tools/approx.js`'s `unbuilt-three`
probe pins the `none` set **per kind**. Seven tokens in that set genuinely
do nothing; one of them worked. Pinning the sets separately is what made
"one of these is not like the others" visible at all.

**MEASURED BEFORE BUILDING**: Inertia is the pool's ONLY record printing
that payload, and the SCHEDULE half has read since v3.07 across eight
`destroy this, then` records. The payload had no reader, so the clause
refused — v2.29 working as designed.

**HELD OFF `fx.ops`** (v3.56, one schedule over). Left in `ops` the wipe
fires when the token is PLAYED rather than at the end phase (v3.07's
suspense bug), and emitting the `selfDestruct` hands the token to
`sweepArena` as well — destroyed twice, and the wipe moves in the
end-phase order v3.17 made load-bearing.

**THE NAME AND THE TEXT MUST BE ABLE TO DISAGREE**, and no pool card does,
so both fixtures are synthetic (v3.73): a token printing the wipe under an
odd name must fire it, and **a token NAMED Inertia printing `Ward 1` must
not** — that second half is the one that bites, because restoring the name
match passes the first perfectly.

**AND IT NEEDED `fxReset`.** `fxParse` memoizes on `name|pitch`, so
parsing a fake "Inertia" poisons that key for every later reader in the
process — the next drill got the impostor's parse back and reported a leak
that was not there. The documented drill gotcha, inside a drill about a
memo hazard's own family.

**THE LEDGER CAUGHT ITS OWN CHANGE.** The pinned token set went 8 → 7 the
moment the card was built and the drill went red. That is what a
`stated`/`open` record is FOR: closing a gap forces the record to be
updated rather than leaving a stale sentence behind.

### A PROBE THAT CLASSIFIES INSTEAD OF DRIVING (v4.04)

v4.02's `attack-ops-at-resolution` record read `fx.ops`, excluded the
pre-run and the reveal family BY NAME, and pinned **eleven** cards. Driven,
that is wrong: `execute`'s pre-run already runs `draw`/`discardRandom` at
declaration, so three were never late. **17 cards / 9 late / SEVEN
observably late.**

**AND THE RECORD NOW NAMES A REASON PER OP** rather than one blanket
approximation — `buffNext` cannot move because the pre-run happens BEFORE
`pend` is built, so a next-attack grant fired there is taken by THIS
attack; `pickPrompt` opens a sheet the caller has not finished draining;
and `arcane`, `rune`, `costTax` and `dracNext` COULD move, each as its own
version. **A blanket approximation hides which parts of it are actually
hard.**

### A RESOLVED LAYER'S EFFECT HAD NOWHERE TO LAND (v4.03)

`effects.attackRx` records an attack reaction's pump **on the layer it
pushes**, and `linkPumps` sums the reaction layers at the damage step.
That works on the TRAINER, which has no layer-resolution step at all.

**THE TABLE POPS THEM, AND IT IS RIGHT TO.** CR 4.2.2 resolves the top
layer when both seats pass, and `windowClosed` requires an EMPTY stack
before the reaction step can end — so at the table every reaction layer is
gone before `strike` runs, and summing the survivors summed **nothing**.
Driven, same card and same state: Courageous Steelhand prints +3, the feed
said *"on the stack (+3)"*, and the attack dealt its base **3** at the
table against **3+3** in the trainer. 13 distinct pool attack reactions
carry a pump across 33 printings.

**v3.01's SHAPE WITH THE CR-CORRECT BOARD LOSING.** Popping the layer is
what resolving one MEANS; the defect was that the pump lived only in the
thing being destroyed. It rides onto the open link in `resolveLayer` — the
CR-correct moment — and **`effects.rxPumpTotal` is the ONE reader** of
both records. The second reader had the identical defect: `pendPumped`
answered FALSE after a layer resolved, so an ability targeting *"an attack
with {p} greater than its base"* was offered against a link it had already
pumped.

**SEVENTEEN DRILLS CALL `attackRx` DIRECTLY AND ALL PASS** — v3.89's
lesson one layer out. There the sixteen missed a dropped argument; here
the function is entirely correct and the TURN STRUCTURE deletes its record
two priority passes later. **Drive the real entry point, or pin nothing.**

### THE REACTION STEP HAD NO CALLER — FOURTH TIME (v4.03)

`sparring.js` contained the word "reaction" **exactly once, in a
comment**. So 20 attack reactions, 15 defence reactions, the layer
machinery, `pendPumped` and every printed target restriction were driven
**never**, and `npm run play` reported byte-identical results either side
of the fix above.

v3.50's allies, v3.80's non-attacks, v3.84's aura attacks, and now this:
**a feature with no caller looks exactly like a feature that works, until
you count.** The branch is printed numbers and CR facts only — the
cheapest legal reaction, **one per chain link** (structural: nothing of
ours already on the stack, and the link not already carrying a resolved
one), with `legal` deciding the rest. Measured: **reaction 273 / layer
273**, Dorinthea 7 wins → 24, Arakni 1 → 21.

**AND IT MADE TWO BLACKLISTS REACHABLE.** `sparring.payAction` hardcoded
`half: 0` under a comment calling it *"the one answer that is always
available"* — true only while no reaction window was reachable, and Burn
Up // Shock declared there is refused because its **Instant** half is the
legal one. `tools/tourney.js` named its route counters in a hardcoded list
while the counters live in `selfplay.js`, so the two new ones fired
thousands of times and printed nowhere (v3.35's `PENDING_KINDS` in a third
consumer). **A fallback that is "always available" is a claim about the
states that can reach it.**

### NAMING A THING IN THE FEED CAN ZERO A COUNTER (v4.03)

`resolveLayer` printed a bare *"A layer resolves."* because a reaction
layer carries a `label` rather than a `name`. Naming it is worth doing —
in a training sim the sequence is the lesson — and doing so **silently
zeroed `selfplay.js`'s `layer` counter on the next run**, beside a healthy
`reaction 273`. v3.81's rule: the counter spells the engine's own phrase,
so the line keeps the word *layer* and a drill pins the two spellings
against each other.

### `tools/approx.js` — THE APPROXIMATION LEDGER (v4.02)

```
node tools/approx.js         the records, ranked by status
```

`tools/ledger.js` does this for KEYWORDS and it has caught **twelve** stale
records — nine at v3.99, three more in this sweep — every one found by
**asking the engine rather than reading the note**. Nothing did it for the
RULES MACHINE the cards run inside, which has been accumulating stated
approximations since v2.45's CR review.

**CLAUDE.md's "Known approximations" section was that list, in prose, and
SEVEN of its entries had stopped being true.** Six were closed by later
work with the record left standing; one had a conclusion that held while
its stated REASON had gone false. That is v3.41's rule (*when you close a
recorded gap, delete the record*) and v3.69's twin (*when a record says a
thing is unbuilt, go and ask the engine*) costing a seventh, eighth and
ninth entry.

**EVERY RECORD HAS A PROBE, AND THE STATUS SAYS WHICH WAY IT POINTS.**

| status | the probe asserts | goes red when |
|---|---|---|
| `stated` / `open` | **the deviation is still there** | somebody BUILDS it — so closing a gap FORCES the record to be deleted |
| `closed` | **the thing is built** | it regresses |

Pointing a probe the wrong way is the failure mode to watch for: it passes
both before and after the work. The census is asserted in BOTH directions
(v2.47) and the three status counts are pinned, so moving a record is a
deliberate edit.

**EACH RECORD CARRIES THE BOARD IT LIVES ON**, because v3.01's shape — a
rule that exists on one board only — is the recurring defect in exactly
this area. `trainer-fatigue-loss` was the worked example and it is
**CLOSED at v4.26**: judge.js dropped the invented deck-out loss at v2.45
(CR 4.5.3 has three ways to lose and no more) and `index.html` carried it
for four dozen versions after. Its probe asserted the deviation and went
RED the day the gap closed, which is the whole point of the two probe
directions.

**AND THE PROBES MUST DRIVE.** Four of the first draft's probes were
silent under sabotage and every one was a shape this file already names —
a grep for a name that survives in three comments, a fixture reading the
TRAINER's `stack` for a question about the TABLE's turn structure, a
hand-written state answering its own question (v2.80), and a filter over a
field the card does not set, which passes vacuously (v3.98: **ask for the
refusal**).

### A SCAN THAT READS ITS OWN OUTPUT (v4.02)

`tools/crindex.js` scans every `*.md` in the repo root and **writes
`CR-INDEX.md` into that same directory**. So the report was an input to
itself: **123 of the 1123 citations it reported were the tool citing
itself**, and a rule that appeared once could never leave the index,
because the report had written it down.

**FOUND BY SABOTAGE, NOT BY READING IT.** A fake rule injected into
`engine/` to prove the new drill bites was still in the index after the
sabotage was reverted. The honest citation count is **1000**.

That is the no-mirror rule inside a single tool — the same family as a
source guard aimed at the wrong file (v3.00) and a report that rots against
the code it describes (v3.52).

### A GATE THAT COULD NEVER BE GREEN IS A GATE NOBODY RUNS (v4.02)

`node tools/crindex.js --check` demanded **ZERO** unguarded rules. Three of
this project's citations are **SECTION POINTERS** — a whole CR section
named as a whole rather than a rule — and no drill can drive one, so the
gate exited non-zero on every run since v3.17 and **no drill and no CI step
ever called it**. v3.41's doc-claim-with-no-assertion in a green-CI coat.

It pins a SET now, the way `wire.test.js`'s `HEADLESS` list does, and
`test/crindex.test.js` runs it.

**RE-DERIVED AFTER EIGHTY-FIVE VERSIONS THE VERDICTS HAD NOT MOVED** — 63
distinct rules, 50 guarded, 3 UNGUARDED. A clean result is worth having
PROVED rather than assumed (v3.97, v4.00), so the counts AND the members
are pinned: two rules swapping buckets keeps every number intact, which is
v3.98's qualifier census one tool over.

**THE `prose` BUCKET IS WHERE THE UNBUILT RULES LIVE**, and it went 6 → 4
because the approximation ledger's drills reached two of them. A rule cited
only in documentation is one this project has written ABOUT and never
encoded; the layer-step window (CR 7.1.2) was the worked example — it sat
in `drill-only`, pinned by a probe asserting the deviation, until v4.66
BUILT it and moved it to `guarded`.

**AND WRITING THAT DRILL MOVED THE INDEX.** Its first draft spelled two
section pointers in a header comment — prose, in a file the scan classifies
as a DRILL — and both were upgraded from UNGUARDED to guarded on the
strength of a sentence that drives nothing. Same trap `sync.test.js`
documents; same answer: **reword the prose rather than weaken the scan.**

### `npm run gaps` — WHAT ONE READER CLOSES THE MOST CARDS? (v3.52)

```
npm run gaps              # the families, ranked
npm run gaps -- Astral    # the dossier for one card
```

The audit answers *how much of this card is read*; the stack answers
*which RULING is missing*. **Neither answers the question a session opens
with**, and that question turned out to have the most useful answer in the
project: 70 cards unfinished, **52 of them ONE clause away**, clustering
into five families that cut across the hero list.

**FOUR OF THE FIVE FAMILIES ARE MACHINERY THAT WAS BUILT AND NEVER WIRED
TO A READER** — `prompts.js` has had the `pick` variant since v2.17 and no
parser rule emits the spec; `optCost.trigger` has named `hits` and
`defends` "still to wire" for thirty versions. **v3.50's lesson at the
level of a whole phase: a feature with no caller looks exactly like a
feature that works, until you count.** Before building anything, check
whether it already exists.

**SO PHASE C GOES FAMILY-BY-FAMILY, NOT HERO-BY-HERO.** One hero at a time
was right for Kayo, who was the pilot; the remaining work does not sort by
hero. See `WEEK.md`.

**IT IS A REPORT, NOT A CLAIM.** A card lands in the FIRST family it
matches, `unclustered` is an honest answer, and the counts are printed —
so a pattern that rots shows up as a family collapsing rather than as a
clean sweep. The drills pin that the families **partition** the unfinished
set (a family matching twice double-counts; one matching nothing moves its
cards to `unclustered` — either way the sum stops equalling the total,
which is the one check that cannot be satisfied by finding nothing), and
that a **stale read is visible**: it compares its own `appVer` against
`index.html`, because a report older than the code is a confident answer
about a codebase that no longer exists.

### The fairness sweep — is any card STRONGER than printed? (v2.32)

```
npm run fairness          # ranked report; exits non-zero on any finding
npm run fairness --json   # machine-readable
```

**The audit measures COVERAGE. This measures FAITHFULNESS, and they are not
the same question.** Three bugs shipped in one week and the audit reported
**identical tiers before and after every one of them** — every affected card
said `full`. They were read, and read *wrong*:

| ver | what | cards |
|---|---|---|
| 2.30 | a `+N{p}` read by two rules at once — Act of Glory printed +6 and gave **+12** | 34 |
| 2.30 | a type qualifier dropped — an **arrow** buff landing on a sword | 24 |
| 2.31 | go again granted unconditionally against the card's own text | 27 |
| 2.32 | `instead` treated as an ADDITION — Emeritus Scolding dealt **6** where it prints 4 | 3 |

Coverage cannot see any of that, by construction: it counts clauses consumed,
not whether the consumption was faithful.

The sweep is **deliberately one-sided** — it reports only cards that grant
*more* than they print. A card that is too weak is `tools/failstates.js`'s
business and is far less harmful; a card that is quietly too strong steals
games. What it checks:

| code | the shape |
|---|---|
| `COND-BYPASSED` | a condition gates an effect the engine also grants unconditionally, so the gate is decoration |
| `VALUE-DOUBLED` | one printed value applied by two paths |
| `RESTRICTION-DROPPED` | a printed limit (type, cost, "another") that no op carries |
| `KEYWORD-UNGATED` | a keyword indexed in `card_keywords` but only conditionally granted in the text |
| `COST-SKIPPED` | an optional cost's **rider** fires without the cost being paid |

**A clean sweep is only worth having if it would shout when the bugs return**,
so `test/fairness.test.js` pins that it is quiet on the fixed engine, and each
check keeps a real card behind it. Reintroducing the four bugs makes it report
41 / 33 / 22 / 3 findings respectively — verified, not assumed.

**`instead` REPLACES.** `classifyClause` marks a conditional payload containing
"instead", `fx.conds[].instead` carries it, and `execute` suppresses the
unconditional base op of the same kind when that condition fires.

### The stack — what the pool is still waiting on

```
npm run stack                       # ranked list + STACK.md + tools/review.html
npm run stack <slug>                # dossier: every card, verbatim text, unread clauses
npm run stack explain <slug> "..."  # record a ruling -> tools/rulings.json
npm run stack done                  # everything answered so far
npm run stack --html                # regenerate the review station only
```

**`tools/review.html` is the review station** — the card-by-card way to work the
stack. Open it with a double-click (`open tools/review.html`); it is a single
self-contained page with the stack data inlined, so it needs no server and works
offline. One entry per screen: real card art from the printing URLs, verbatim
rules text, the unread clauses called out in red, and a text box for the ruling.
`tools/rulings.json` holds the answers (84 recorded 2026-07-25, including 6 follow-up answers). Each ruling is a
**spec**, not a patch: the ledger row for a ruled mechanic is annotated
`RULED <date> (spec in tools/rulings.json)` so the gap between "understood" and
"built" stays visible. Built out of that batch: tokens, opt, mark, aim counters,
stealth-as-qualifier, and the arsenal / life-race / Draconic-chain-link conditions.
Also built from the late batch: reveal-and-shift (Ravenous Rabble), the d6
intellect swing (Knucklehead), and printed defender limits (Put in Context).
**The prompt UI those were waiting on now exists (v2.17)** — see "Wiring a
ruling to a prompt" below. Fusion reveals, meld, retrieve, reload, graveyard
picks and Look Tuff's pay-or-shrink are no longer blocked on machinery; each is
now a spec object plus whatever parser work its card text needs. Still genuinely
open: Quick Clicks' *"activate this only if you've played a Nimblism this turn"*.

**AND "HOPE MERCHANT'S HOOD — DECK MANIPULATION" WAS ON THAT LIST AND WAS
NOT TRUE (v4.43).** `moveCards` has routed a pick to the deck since
`prompts.js` was written; what was missing was one sentence in the parser.
A recorded reason is only as good as the day it was measured (v3.69) — see
the section of that name below.

**NIMBLISM IS A CARD NAME, NOT A TYPE** — three printings of a Generic
Action — so `hist.playTy` (v3.38) can never answer it however class-aware
it is. It needs a NAME history, the non-attack twin of `hist.atkNames`.
Recorded because the opposite was written down at v3.38 and would have sent
the next reader building the wrong record.

### AN EFFECT CAN BE ARMED AGAINST A SIDE'S NEXT TURN (v3.29)

Five crush riders reach forward and all five refused for want of a
schedule. `nextTurn` on the side is it, and it needed its OWN field for a
precise reason: **`hist` is cleared for the incoming seat at CR 4.4.4**,
which is the exact moment an effect aimed at that seat's turn must still
be there.

| | |
|---|---|
| **armed** | created on my turn, does nothing yet |
| **ready** | turned on at the start of THEIR turn, by `armNextTurn` |
| **spent** | consumed by the FIRST attack / FIRST action |
| **expired** | dropped at the end of that turn, fired or not |

**ARMED IS NOT LIVE.** An entry created during their own turn would fire
immediately — a whole turn early. **SPENT IS NOT OPTIONAL**: both cards
print *"their FIRST"*, and a debuff lasting the whole turn is stronger
than printed.

**`armNextTurn` IS ITS OWN FUNCTION, not a branch in `tickSuspense`** —
that one returns early when nothing is suspended, so piggybacking would
arm nothing on most turns. Both boards call it.

**THE TAX IS SPENT AT THE CHARGE, never at the affordability check.**
`effCost` is read twice and only one of those reads takes resources
(v2.80); marking it spent at the wrong one taxes every card they play or
none.

**A SIDE FIELD IS NOT REAL UNTIL THREE PLACES CARRY IT** — `SIDE_FIELDS`
(or invariants reports SIDES-ASYMMETRIC), `wire.js` (a dropped field is a
desync), and `report.js`'s `seat()`. The symmetry ledger moved 39 → 40,
deliberately: a field arriving is as deliberate an edit as one leaving.

**THREE OF THE FIVE STILL REFUSED** at v3.29 — the two RESTRICTIONS
landed in v3.30 (below), and **ONE still refused**: Walk in My Shoes
halves base {p} and {d} for a turn. Claiming it would have filed a card
`full` that did nothing. **BUILT AT v4.73** — see "A HALVING THAT STARTS
AND ENDS MID-GAME".

### THE FACE OF AN ARSENAL PUT IS THE CALLER'S ANSWER (v3.69)

`applyAnswer` treated **every** `to:"arsenal"` pick as a face-UP put —
right for the three cards that PRINT *"face up"*, whose whole mechanism is
the trigger that fires when they do, and wrong for **reload**, whose
printed reminder text (1HP237 Take Aim) says *"face down"*.

**LIVE, AND IT STOLE REAL VALUE.** Azalea's deck holds Take Aim beside
Swift Shot (**go again**), Entangling Shot (taps their hero), Dry Powder
Shot and Ridge Rider Shot. Reloading one fired its face-up trigger — a
free ACTION POINT off a card that grants none. **And the prompt's own
title said "face-down"**: the feed and the state disagreeing, which is the
sev-2 category the player trusts.

Opt-in (v3.58), so an absent flag gets the printed default. **And
`buildPrompt` had to be told about the field explicitly** or every put
arrives face DOWN — v2.34's `arsStamp` rule, fourth field to prove it.

### A STALE `pending` IS LOAD-BEARING (v3.69)

`reload` was fully built — parser rule, op, `arsEmpty` gate, optional
prompt — and `tools/ledger.js` still called it **pending**. That is the
reverse of the usual failure and just as costly: `failstates.js` grades a
keyword against its STATUS rather than a grep (v3.00), so the tool was
scoring a gap that had been closed for versions.

v3.41's rule has a twin. *When you close a recorded gap, delete the
record* — **and when a record says a thing is unbuilt, go and ask the
engine.** It is the same two-minute check that moved three `npm run gaps`
family labels.

### THE SAME REVEAL, A DIFFERENT POOL (v3.68)

Three pool records print *"X is the pitch value of the card revealed this
way"*. The two Rabbles spend it on the attack's power and have read since
`revPitch` was written; **Throw Caution to the Wind spends it on a
PREVENTION and read `part`** — the reveal resolved and the second sentence
was dropped.

**NO X MACHINERY IS NEEDED** (v3.39, one card over): X is not a free
variable the player picks, it is settled by the card the reveal turns up,
so the reader is the reveal that already ran.

**TWO OPS, NOT ONE.** `revPitch` feeds power, `revWard` feeds the
prevention pool. One op with a destination parameter would let a card's
text decide where a value lands — the thing `revPitch` and
`revColorPitch` already stay apart to avoid.

### PLAIN WARD WAS INERT AT THE TABLE (v3.67)

The op that adds it is SHARED; it was consumed in exactly one place,
`index.html`'s `takeIt`. `judge.js` applies `hp - total` and read `.ward`
**nowhere at all** — five pool cards printing a prevention did nothing
there. v3.01's shape for the fifth time this cycle, and **the ARCANE twin
has been shared since `arcaneHit` was written**, which is what made it
look wired: half the mechanic was already in the right place.

**IT REDUCES WHAT IS DEALT, NOT ONLY WHAT LIFE LOSES.** CR 7.5.5 — if
prevention stops all of it, it is no longer a hit. Subtract ward from life
alone and `pend.dealt`, every on-hit clause, crush and the soul all fire
off damage that never landed. `effects.preventDamage` RETURNS the number,
and that number is what the rest of the resolution uses.

**A `way:` CONDITION CANNOT ANSWER A LATER RESOLUTION.** v3.60's late pass
clears its traces with the resolution that set them — correctly. Toe the
Line's prevention happens on a *later* one, possibly on the opponent's
turn, so its rider WAITS with the pool and fires from inside the shared
body. **When a trigger's event is not this resolution's, it is a schedule,
not a trace.**

**A PREVENTION THAT PREVENTS NOTHING TRIGGERS NOTHING**, and the guard is
the early return — a second `off > 0` beside the rider read as
belt-and-braces and was DEAD, because past that return both numbers are
positive. Sabotage found it. Dead rules code is worse than dead code
elsewhere: a second description of a rule nobody can reach.

**AND A NEGATIVE DRILL NEEDS ITS POSITIVE CONTROL IN THE SAME STATE.** The
rider drill never registered the database, so the mint resolved nothing
whatever the engine did — and the "nothing triggers" twin passed for that
reason rather than for the rule.

### TRY THE PRINTING BEFORE BOOKING A QUESTION — FOURTH TIME (v3.66)

The database carries no reminder text for any keyword. The ruling recorded
2026-07-25 for **Sharpen** was right about the end-of-turn wipe; the
MPW103 printing of Edict of Steel is more precise in the way that matters:

> *"Sharpen target sword you control. (Put a +1{p} counter on it.
> **Remove all +1{p} counters from it** at end of turn.)"*

**All** of them, and only **from it** — a sword sharpened after Glisten
has distributed counters loses those too. Clash of Agility, Thunder Quake,
Pick Up the Point and now this. `card.printings[].image_url` is in the pool
record; fetching and reading one takes a minute.

**IT IS `ctrPut`, NOT NEW MACHINERY.** The kind is `pow`, the candidate
scan already covers gear, and the sheet already exists for two or more.
What the keyword adds is a **WIPE**, and it is a **STAMP rather than a
predicate**: `idleCounterWipes` asks the PIECE's own printed line, and a
sharpened sword's text says nothing about sharpen — the schedule belongs
to the card that sharpened it. **The stamp is cleared with the counters**,
or a one-turn buff becomes a permanent ban on holding one.

**"IT" IS THE SHARPENED SWORD** (v2.33, v3.47 — third time), so the second
sentence folds onto the spec in `fxParse` where the whole card is visible.
**The threshold is the card's own number** — 1 / 2 / 3 across the three
printings — and a drill asserts the printings actually DIFFER, because a
hardcoded 1 passes a test written against the red face alone.

**ONE BODY, TWO LANDING SITES.** The direct path and `applyAnswer`. Dropped
from `ctrStamp`, the wipe and the rider fire on the first and vanish the
moment a second sword is equipped (v2.34). The two new stamp fields are
**opt-in** (v3.58), or every `deepEqual` on the shape breaks.

**A CLOSED SUBTYPE VOCABULARY, MEASURED.** *"Target SWORD you control"* is
read off `tt`, from a closed list — an open "any word before `you control`"
claims every dynamic subject this reader exists to refuse, silently. The
pool's printed subjects of that shape are **sword**, **dagger** and
**ally**; exactly three records changed parse. **Sabotaging the list open
was silent against every other drill in the file**, which is why the
closure has one of its own.

### A FIXED WORDING IS NOT A FIXED SHAPE — AT FAMILY LEVEL (v3.65)

v3.22 built `fx.atkTrigger` for the ONE printed subject it found and never
asked which others the pool gives the same shape. **Three more tokens
print it, read `tier: none`, and did nothing at all** — Blade Dance and
Flurry (*"when you **activate a weapon attack**"*, no play half) and
Eloquence (*"when you play a **non-attack** action card"*).

The trigger carries **`on`, a list of ROUTES read off the printed words**,
in place of the single `weaponToo` boolean. v3.60 states this rule about a
MATCHER; this is the same sentence about a FAMILY.

**THE PAYLOAD'S SUBJECT MUST MATCH THE TRIGGER'S.** *"The attack"* and
*"the card"* name the same object on their own route, and reading either
onto the other is v2.33's and v3.47's wrong-subject shape. An unreadable
payload refuses.

**AN ALLY ATTACK MATCHES NO ROUTE.** `weaponToo || from !== "weapon"`
answers TRUE for `from === "ally"`, so an ally's activated attack popped
every one of these. **Latent, and measured before changing it** — no deck
holds both a minter and an attacking ally — but the route has existed
since v3.44.

**AND THE NON-ATTACK BRANCH HAD NO POP SITE**, so a `nonAtk` trigger could
never fire: v3.53's shape a third time. **When you widen a reader's
subject, ask which BRANCH each new subject resolves in.**

**FLURRY'S PAYLOAD WAS ALREADY BUILT** — it is Dorinthea's `weaponRefresh`,
which lifts the weapon's Once-per-Turn allowance and nothing else, so the
extra swing pays its printed cost and an action point. *"That weapon"* is
literal.

**IT WORKS AND CANNOT YET BE CREATED.** Both minters are `part`; the
token's tier is about the token's own text, and saying so is the honest
report rather than a claim the card is playable.

### HOW MANY CARDS MAY DEFEND — TWO SOURCES, TWO COUNTED SETS (v3.64)

`judge.legal`'s defend branch mentioned dominate **nowhere at all**, so at
the table any number of cards could be declared against a dominate attack.
The trainer's only cap was `dummyDefence`'s `dominating ? 1 : 2` — the
DUMMY'S OWN HEURISTIC about how many cards it chooses to spend. v3.01's
shape, and barely present on the board that had it.

**`parser.defCap` is the one reader, and the TIGHTEST cap wins** — two
restrictions do not cancel:

| | caps | counts |
|---|---|---|
| **dominate** | 1 | cards **from hand** — this project's RECORDED reading. The database prints no reminder text for any keyword, so changing it is a ruling, not an engineering call |
| **Confidence** | 2 | **non-block** cards. Block is a TYPE, so a declared piece of EQUIPMENT counts |

**THE COUNTED SET IS READ OFF THE PRINTED WORD**, never defaulted to the
other's — they genuinely differ, and either default changes what may block.

**A GRANTED KEYWORD IS THE CALLER'S ANSWER.** `hasKwNow` drops a dominate
the text only grants under an `if`; `_kwGrant` is how the clause hands it
over when the gate fires, which is a fact about the resolution that no
reader of the card alone can see.

**THE RULE CAPS THE HEURISTIC, IT DOES NOT REPLACE IT.** `Math.min(2,
cap.n)`, never an assignment — the 2 is TUNED and folding the two numbers
together changes the opponent silently.

**AND THE CHECK SITS BELOW BOTH BRANCHES.** The gear branch used to
`return null` on its own, so a cap that counts EQUIPMENT was bypassed by
the one kind of defender it needed to count. **Withdrawing is always
legal** — the cap limits how many may be DECLARED.

**RESTRUCTURING THAT BRANCH FOUND A RULE WITH NO DRILL IN 1618.**
`gearDef <= 0` was silent under sabotage while its neighbour
`chainBlocked` (CR 7.3.2b) was covered. **When you move a rule, sabotage
the rules you moved past** — a refactor inherits their coverage, or their
lack of it.

### A REFUSAL ASSERTED IN ONE FUNCTION IS NOT A REFUSAL (v3.63)

v3.59 guarded `classifyClause` against the **"Attack Reaction - <cost>:"**
prefix, and this file said the cards therefore had no route: *"`build.js`
builds no powCard, and neither board can offer the ability."* A drill
asserted it. **Both were about the wrong function.**

`parseHeroPower` runs its OWN regex over the raw text, `clean` collapses
the newlines so it cannot anchor on `^`, and **"REACTION" CONTAINS
"ACTION"** — so the match landed on the `action` inside RE-ACTION and
three abilities were BUILT as action-speed and offered in the action
phase:

| card | did |
|---|---|
| Prey Spotters | marked a hero for free, any time |
| Stalker's Steps | granted **go again** — an action point — with no attack to target |
| Danger Digits | dealt 1 damage from nothing, its printed *"Destroy the dagger"* dropped |

Sev-3 *illegal play allowed*, live. v2.44 named this trap and v3.30 hit it
again in `nextTurnBars`; **third outing, and the first found by driving a
claim rather than reading one.** When you write "X refuses, so nothing
reaches Y", go and ask Y.

**NO LOOKBEHIND — THE PAGE SHIPS AS AUTHORED.** The preceding character is
CONSUMED instead (`(?:^|[^a-z])`), which under `/i` excludes upper case
too. That is the point: the `e` of "Reaction" must not qualify.

**AND `boardPow` HAD THE SAME HOLE ONE ROUTE OVER.** It stamps `_instant`
and stamped no window for the new flag, so an arena permanent printing the
prefix would be offered at action speed — the identical sev-3, waiting in a
third place. **When you add a flag to one powCard builder, grep for the
others.**

### AN ACTIVATED ABILITY HAS A WINDOW, AND THE FLAG IS IT (v3.63)

A powCard's `tt` is *"Equipment Ability"* / *"Hero Ability"* / *"Arena
Ability"* and carries **no printed type at all**, so the window cannot be
read off it. `parser.abWindow` is the one reader — `_attackRx` →
attack-reaction, `_instant` → instant, else action — and **four sites ask
it**, two of which were already hand-rolled ternaries kept in step by hand.

- **It costs NO action point.** CR 8.1.1 charges the point to an ACTION,
  and `costsAP`'s own note already said *"a card played in a reaction
  window is not being played as one"* — the reading that makes Den of the
  Spider cost a point as an Action and none as a Defense Reaction. The
  rule was already written down; only the flag was missing.
- **The printed target is a LEGALITY** (v3.11, one route over), refused
  **before** the piece is destroyed. Refusing after costs the player the
  piece for a play the rules never allowed.
- **`effects.attackRx` already did all of it** — target legality, the
  go-again grant onto `pend.card`, riders, modes. The whole build was a
  window and a flag. **Before building machinery for a shape, check
  whether the machinery is the shape you already have** (v3.58, again).
- **Its ops are held back from `execute`'s own run**, or they fire twice:
  `VALUE-DOUBLED` on the fairness sweep's own terms.

### `pend.by` EXISTED ON ONE BOARD (v3.63)

Written by `judge.declareAttack` and by nothing else. Every reader guards
on `by != null`, so on the TRAINER `execute`'s own attack-reaction branch
was **unreachable** — not a missing rule, a missing FIELD, which reads as
wired because the rule is right there.

The actor at declaration IS the declarer. **Measured before changing it:**
both `hostile` tests ask `by !== actorOf(n)`, which was false with `by`
absent and is false now for your own swing, and the dummy's swing opens no
pend at all — so no trainer behaviour moves. v3.01's *ask which board runs
it*, asked of a field instead of a schedule.

### A DERIVED AGGREGATE CANNOT SEE A CHANGE TO ONE OF ITS INPUTS (v3.63)

`fxParse` credits the reaction clause **conditionally on `parseHeroPower`
answering** — the same shape and guard as `handAbility`. Under-reporting a
card that works is v3.21's one-sided ledger; crediting one that does not is
the no-op blind spot, and that guard is the whole difference.

**THE DRILL FOR IT WAS WRITTEN AGAINST `fx.tier` AND WAS SILENT UNDER
SABOTAGE.** All three refusing cards carry ANOTHER unread clause that pins
them at `part` whatever the credit does. Assert on the **clause status** —
the thing the change writes — not on a number several other facts also
determine. Rewriting it that way is what found that **Bait was being
credited**: *"This gets +1{p}"* on a Ranger Token Aura, where on a reaction
route *"this"* is the SOURCE and not the attack. Reading it onto the link
decides what "this" refers to, which is v2.33's Bull's Eye Bracers and
v3.47's Scuttle Toes on an activation line. It refuses.

### A DAMAGE CLAUSE CAN NAME A SUBJECT (v3.63)

Danger Digits prints *"Target dagger you control that isn't on the active
chain link **deals** 1 damage to the defending hero. … **Destroy the
dagger.**"* The `dmg` matcher is unanchored, so it read a bare
`[["dmg",1]]` **from the equipment** — the chosen dagger, the *"has hit"*
fiction and a printed **DRAWBACK**, all gone at once.

**Measured before narrowing it:** exactly two pool records print the
third-person *"deals"*, and Bloodrot Pox's subject is *"it"*, which IS the
resolving card. Everything else is imperative. So a third-person subject
that is not this/it refuses, and nothing else moves.

### THE COMPILE CHECK CAN BE RUN (v3.63)

`html-balance.test.js` proves the brackets balance and v2.27 shipped a page
that was balanced AND broken, so compiling both `text/babel` blocks with
`@babel/standalone` is the stated manual pre-ship step. It stays out of
`npm test` because the project has no dependencies — but it can be
installed into a **scratch directory** and run against `index.html` from
there in about a second, which keeps `npm test` green on a fresh clone and
removes every excuse for skipping it:

```sh
npm install --no-save --prefix "$SCRATCH" @babel/standalone
# then transform each <script type="text/babel"> body with
# {presets:["react"], sourceType:"script"}
```

### AND THE PAGE CAN BE DRIVEN AT PHONE DIMENSIONS (v4.28)

This file has said since v2.36 to **test at phone dimensions, not a tall
desktop window — this class of bug only exists there**, and there has never
been an instrument for it. v4.28 is the bill: the loadout's two fight
options laid out as four columns, the disclosure 51px wide, and every drill
green because **a text pin cannot see a layout**.

The compile check's own trick reaches the whole page. The three CDN script
tags and `DBSRC` are the only things a sandbox cannot fetch, and each is a
one-line substitution into a **scratch copy** — `index.html` itself is never
touched, so what runs is the real page with the real engine:

```sh
npm install --no-save --prefix "$SCRATCH" react@18.2.0 react-dom@18.2.0 \
                                          @babel/standalone playwright
curl -o "$SCRATCH/serve/card.json" "$DBSRC"          # the live database, ~23MB
cp -r engine "$SCRATCH/serve/"                        # UMD modules, as authored
sed -e 's|https://cdnjs[^"]*react.production.min.js|vendor/react.js|' … index.html \
    > "$SCRATCH/serve/index.html"
python3 -m http.server -d "$SCRATCH/serve"
# chromium at /opt/pw-browsers/chromium, viewport 393x852
```

**ASSERT ON BOXES, NEVER ON A SCREENSHOT.** A picture says a layout is
wrong and cannot say why; `getBoundingClientRect` says the note is 51px
wide and the bar overlaps the pane by 29px, which is the difference between
noticing and fixing. The three numbers worth taking are the **overlap**
between a fixed bar and the box above it, the **narrowest child** of a flex
container, and the computed `flex-direction` — v4.28's whole defect is
visible in those three.

**AND MEASURE MORE THAN ONE VIEWPORT.** `--lochrome` comes out 284px at
393x852, 301px at 360x740 and 267px at 820x1180 — a single reading would
have been indistinguishable from the hardcoded number it replaced.

It stays a **pre-ship step**, not a drill, for the compile check's reason:
`npm test` must stay green on a fresh clone with no `npm install` (v3.00),
and this one also wants a 23MB download and a browser. What goes in `test/`
is what a source scan can honestly carry — see `test/phasebar.test.js`,
where the layout rules sit beside the words they make readable.

### A TRACE BELONGS WHERE THE FACT BECOMES TRUE (v3.62)

*"If damage is dealt this way"* is recorded **inside `arcaneHit`, in the
`left > 0` branch** — not at the call site. That is what makes CR 7.5.5's
*prevented is not dealt* govern it **without being restated**: a hit
turned entirely aside records nothing and grants nothing.

`creditArc` leans on the same guard one line up, and v3.28 is the version
that had to MOVE it there after a fully prevented hit was credited from
the call site. **Same rule, same function, second time.**

**`pend` IS BUILT BEFORE THE ON-ATTACK TRIGGER FIRES**, and it carries
its own copy of `ga`. A grant that set only the local is invisible to the
resolution the chain link runs on, so it goes to both — and the drill
asserts on `pend`, because that is what resolves.

**ONE BODY, TWO BRANCHES.** A non-attack's ops run late; an attack's
trigger fires earlier. The difference is expressed as a `grantGa`
callback and nothing else, because two copies of a condition loop is the
drift this file names on nearly every page. Go again is the one op that
cannot simply `runOps` — it is a GAIN (CR 5.3.5) tracked in a local.

### A SABOTAGE THAT CANNOT EXPRESS THE BUG PROVES NOTHING (v3.62)

The sabotage for "the damage trace is recorded even when PREVENTED" was
written by changing `+ left` to `+ 1` — **inside the `left > 0` guard**,
so it altered only the amount and never reached the prevented case at
all. It reported SILENT, which reads exactly like a weak drill.

Re-targeted to move the record onto the `else` branch, it bites. **Second
time this fortnight the HARNESS rather than the drill was at fault** —
check that a sabotage can actually express the bug it is named for, not
merely that it applied.

### CHECK FOR THE TRACE BEFORE YOU BUILD ONE (v3.61)

`_discWay` has recorded *"what this resolution discarded"* since
`discard6way` was written, cleared per resolution at the same point and
for the same stated reason. v3.60 added a private `_thisWay` beside it —
**two records of one fact, the no-mirror rule broken inside a single
file**, and by the very habit that found four other things this
fortnight.

**AND UNIFYING THEM CLOSED A GAP THAT WAS ALREADY WRITTEN DOWN.**
`creditDiscard`'s comment says *"every discard path should call this.
Today that is `discardRandom`… which is a gap rather than a decision."*
`selfDiscard` was not feeding `_discWay` either, so a 6-power card
discarded by one could never satisfy `discard6way`. **A recorded gap is a
debt, and this one came due sideways** — through a refactor that was not
looking for it.

**TWO MECHANISMS, TWO SHAPES, BOTH EARNED.** The pre-existing answer to
"conditions run before ops" is a PRE-RUN: `execute` runs a card's
`draw`/`discardRandom` ahead of the condition loop and filters them out
of the later lists. That works when the fact is a discard. It does not
generalise — an arcane that fires from `fx.onAtkHero` at declaration
cannot be moved earlier without dealing damage before the attack is
declared. **Pre-run when the op can safely move; the late pass when it
cannot.**

### "…THIS WAY" IS THE CARD'S OWN RESOLUTION, AND THE CONDS RUN TOO EARLY (v3.60)

**`execute` evaluates `fx.conds` BEFORE it runs `fx.ops`** — the loop is
at ~1583, the ops at ~2175. So a condition asking *what my own ops just
did* is answered against an empty record: **false on every card,
forever.** That is why `way:`-prefixed conditions are SKIPPED by the main
loop and answered by a **late pass** after the ops have run.

`pend.lateConds` is the precedent on the ATTACK path (`defLt2`,
`pumped`, settled in `linkPumps`); this is its non-attack twin, and
deliberately narrower — an attack's ops ride to resolution, so a this-way
condition on an attack card is a different problem, left refusing.

**MEASURED: 17 pool cards print "…this way", and 8 already read** — each
hand-built with its own condition name (`discard6way`, `chargedPitch`,
the reveal ops). The trace is what lets the rest share one reader.

**`thisWayMet` IS A NAMED FUNCTION SO ITS DEFAULT IS REACHABLE** — the
parser emits only conditions the evaluator knows, so no card fixture can
drive the unknown branch. Same call as `defSelfMet` (v3.26) and
`asInstantMet` (v3.36). Unknown answers FALSE.

**AND THE TRACE IS CLEARED WITH THE RESOLUTION.** It is one card's own
doing; left on the state it is the NEXT card's condition reading a
discard it never made. **A drill that plays ONE card cannot see that.**

### THE SAME UNANCHORED RULE, ONE WORDING OVER (v3.60)

The compound draw-and-discard rules carry a comment about the plain-draw
rule below them stealing the clause and dropping the cost — *"five Kayo
rows drew for free and never paid"*. **There was no rule for the
NON-random wording**, so the identical theft happened to Portside
Exchange and Gravy Bones' hero ability.

**A FIXED WORDING IS NOT A FIXED SHAPE.** When you anchor a rule to stop
a loose one stealing a clause, ask which OTHER printed wordings of the
same shape the loose rule still reaches. This is v3.53's
"a fix for one mechanic is not a fix for the shape", inside a single
matcher.

**AND IT MOVED NO COVERAGE NUMBER.** The clause read `run` throughout —
read, and read wrong — so the audit and the one-sided fairness sweep were
both blind, as they were for v2.30's arrow buff.

### THE FEED IS THE OBSERVABLE WHEN THE STATE IS IDENTICAL (v3.60)

Removing the main loop's `way:` skip changes NO state — the late pass
still fires and the token still lands, so every zone assertion passes.
What differs is that the player is told **"condition not met"** and then
handed the bonus anyway.

In a training sim the sequence IS the lesson, and a feed that contradicts
itself is the sev-2 category the player TRUSTS. **So that one drill
asserts on prose deliberately, and says why in the drill.** It is the
exception that proves the rule, not a licence: everywhere the state can
answer, assert on the state.

### AN ACTIVATION PREFIX MUST BE GUARDED, OR ITS COST IS EATEN (v3.59)

`classifyClause` guards `action` and `instant` prefixes so the generic
matchers below cannot claim a line INCLUDING ITS COST. The pool prints a
third — **"Attack Reaction - <cost>: <effect>"**, on five records — and
it was not guarded.

Prey Spotters' *"Attack Reaction - Destroy this: Mark target opposing
hero"* was claimed whole by the loose `mark` matcher, so the audit
counted the clause read and filed the card **`full`**, which is the no-op
blind spot wearing v3.00's unanchored-match disguise.

> **THE SENTENCE THAT USED TO FOLLOW HERE WAS FALSE, AND IT COST v3.63.**
> It read *"`parseHeroPower` refuses the line, `build.js` therefore builds
> no powCard, and neither board can offer the ability."* `parseHeroPower`
> runs its OWN unanchored regex over the raw text and matched the `action`
> inside **RE-ACTION** — so three of these were BUILT, at action speed,
> and offered in the action phase. A refusal asserted in one function and
> never driven in the other. See "A REFUSAL ASSERTED IN ONE FUNCTION IS
> NOT A REFUSAL"; the route is built now and the prefix is a real window.

**IT REFUSES OUTRIGHT, and the first attempt is why.** Written to defer
to the equipment reader like the two prefixes above it, the guard made
things WORSE: `parseHeroPower`'s PROBE form answers truthily for these
lines, but `build.js` only ever builds a powCard from an `action` or
`instant` line — so a `noop` there names a reader that does not run, and
Stalker's Steps went from `part` straight to `full` while staying
completely inert. **A `noop` is a CLAIM that something reads the clause;
`null` is the claim that nothing does.** Only one of them was true.

**ANCHORED ON THE DASH.** Widowmaker and Wreck Havoc print *"Defense
reactions can't be played to this chain link"* — a RESTRICTION on the
opponent, not an activation — and swallowing it would lose a real printed
rule. Same discipline as `printedKw`'s dash rule (v3.33).

**A DOWNGRADE THAT CORRECTS OVER-REPORTING IS A DECISION.**
`coverage.test.js` failed on two cards, the diff was read card by card,
and only then `--write-baseline`. That flag exists for exactly this;
running it without reading the diff is how a real regression gets pinned
as the new floor.

### AN INLINE READER IS A CARD SPECIAL-CASED BY NAME (v3.58)

Two cards this version were **already firing and still reported unread**,
because a private regex read the clause instead of the parser:

| | was |
|---|---|
| Phantasmal Haze | *"when this is destroyed"* read by a regex over raw text inside the phantasm pop site |
| Mandible Claw | *"this card's attacks get go again"* read by a `from === "weapon"` regex in `execute`, with a `noop` in the parser whose REASON POINTED AT THAT LINE |

The second is the golden rule broken twice over — a card handled by name,
and a `noop` filed for text that has real behaviour — and it cost the two
other pool weapons printing the identical shape, which were simply dead.

**MEASURE THE INLINE REGEX BEFORE REPLACING IT.** The destroy one matched
exactly one pool card, so `fx.onDestroy` is an exact swap rather than a
widening. **A tier that reports `part` on a card that works is a lead**:
something is reading the clause somewhere the ledger cannot see.

**AND NOTHING NEW RAN THE WEAPON STATIC.** `execute`'s condition loop
already treats `ga` and `self` specially, and a weapon swing goes through
`execute` with `attacking` true — so the payload reads as ordinary ops
and the EXISTING gate applies them at the swing. Before building
machinery for a shape, check whether the machinery is the shape you
already have.

**`wpnOnly` RIDES ON THE CLAUSE.** *"This card's ATTACKS get …"* is not
*"this card"*: the same piece can be activated for a non-attack ability
and the bonus must not follow it there. `from` is the route — v3.44's
ally distinction, one card type over.

**A FLAG GOES ON A COND ENTRY ONLY WHEN TRUE.** `instead` and `atkHero`
are always present, so a fourth always-present key changes the SHAPE of
every cond in the pool; five drills that `deepEqual` `fx.conds` went red
on cards printing no weapon static at all. Those drills are right to
compare the whole object — make the new field opt-in instead.

### GO AGAIN IS AN ACTION POINT, AND THAT IS WHAT TO ASSERT ON (v3.58)

A drill for the `wpnOnly` gate asserted that the feed carried no "goes
again" line on the ability route — and passed with **the gate removed**,
because that route prints no such line either way.

Go again is a **GAIN** (CR 5.3.5), so the observable is `ap`: with the
gate gone the met case keeps a point the unmet case spends, and the two
diverge. **Fourth weak drill this cycle and the third caught by asserting
on the log** — assert on hands, life, zones and points, never on prose.

### A GATE CAN VANISH, AND THE SWEEP CANNOT SEE THAT (v3.57)

`fxParse`'s op dispatcher has a branch for a gated ON-HIT (`condOnHit`,
v3.10) and **none for a gated ON-LEAVE**. A conditional leave-payload
therefore lost its condition entirely and fired unconditionally.

**`npm run fairness` REPORTS CLEAN ON IT.** `COND-BYPASSED` looks for a
condition gating an effect the engine ALSO grants unconditionally — it
needs an unconditional TWIN to compare against. A gate that simply
disappears leaves nothing to compare, so the sweep's model does not
reach it. **When a condition is dropped rather than duplicated, no tool
here is looking.**

Found only because building a new CONDITION made an existing clause
readable for the first time. **Measured before acting:** one pool card
prints a gated leave-trigger, so nothing had shipped wrong.

**IT REFUSES RATHER THAN CARRYING THE GATE, and the second reason is the
stronger one:** `fx.onLeave` has exactly ONE caller, `tickSuspense`, and
that card prints no suspense — its Ward is a side-level pool, not
counters on the aura, so nothing in this engine can make it leave the
arena. Reading the clause would file it `full` with a dropped gate on a
trigger that cannot fire. Two ways wrong at once; `part` is the truth.

**When you build a CONDITION, ask what it just made readable.** A new
gate does not only unlock cards — it can expose payload paths that were
never asked to carry one.

### A READER THAT CANNOT READ ITS OWN MATCH MUST NOT CONSUME THE CLAUSE (v3.57)

Written `if(m = c.match(RX)){ if(!KNOWN[m[2]]) return null; … }`, the
enters-with-counters rule matched Malefic Incantation's *"this enters the
arena with 3 VERSE counters"* — a kind it does not know — and returned
null, **killing a clause the existing verse reader further down already
handled.** The card went `full` → `part`.

**Test the vocabulary in the GUARD, not the body:**
`if((m = c.match(RX)) && KNOWN[m[2]])`. Both properties then survive — a
kind nobody owns still refuses at the end of `classifyClause`, and a kind
someone else owns reaches them.

**`coverage.test.js`'s PINNED BASELINE IS WHAT CAUGHT IT.** The pool
total went UP that run; one card moving down was invisible to every
count-based check. That baseline exists for exactly this, and it is the
reason to re-run `npm run audit` rather than trusting a green suite.

### A SCHEDULE THAT FIRES FROM THE DECK (v3.56)

Boost banishes your top card to pay for the card you are playing, so
*"when this is banished from boosting"* fires **on a card its controller
never played**, out of a zone nothing else triggers from. Three pool
records print it; their payload has read since v3.55, and the SCHEDULE
was the whole gap.

**IT IS HELD OFF `fx.ops`.** Crankshaft is an ATTACK card — left in
`ops`, its steam counter lands every time the card is PLAYED, which is
v3.07's suspense bug (a printed delay collected as a bonus). A whole-card
reader sets `fx.boostBanish` and marks the clause handled, exactly as
`atkTrigger` does.

**THE TRIGGER IS THE BANISHED CARD'S, NOT THE PLAYED CARD'S.** Read off
the played card it fires whenever Big Bertha is *boosted with* — the
opposite card. **Crankshaft prints Boost itself**, which is what makes a
drill able to tell them apart: play Crankshaft and let something else pay.
In the straightforward fixture Crankshaft is both halves and the two
readings are indistinguishable — v3.26's rule about a fixture that cannot
tell two halves apart.

**AND THE PAYLOAD GOES BACK THROUGH `classifyClause`**, so it shares every
reader; an unreadable payload refuses the whole trigger.

### A PROBE MUST ASK THE FUNCTION THAT HOLDS THE READER (v3.56)

Two refusal probes were written as `classifyClause(…) === null` for a
reader that lives in **`fxParse`** — a whole-card scan over `clauses`. So
`classifyClause` answers null for those shapes *whatever the reader does*,
and both probes passed against a sabotaged engine that claimed every
`when this is …` trigger and every unreadable payload.

**They were asserting a different function's refusal.** Sabotage is the
only reason anyone found out; they were green, twice, against a broken
engine.

**When you write a refusal probe, ask which function you are actually
testing** — a whole-card reader and a clause reader refuse for different
reasons, and only one of them is the one you built. Drive the whole-card
reader with a synthetic fixture, and give it a unique name: `fxParse`
memoizes on `name|pitch`, so a reused name silently returns the previous
answer.

### A COUNTER KIND WITH NO READER IS A NO-OP WEARING A NUMBER (v3.55)

`ctrPut` is the general form of `aim` — a KIND, an AMOUNT and a TARGET,
all read off the printed line. The safety property is that **the kind
vocabulary is CLOSED** to the four counters something actually consumes:

| kind | consumed by |
|---|---|
| `steam` | a weapon's `needSteam` activation, Plasma Barrel Shot |
| `rust` | `rustedThrough` — the piece shatters at its printed threshold |
| `aim` | the `aim` condition, Drill Shot's piercing |
| `pow` | `powCtr` on a weapon swing, and the idle-counter wipe |

**`+1{p}` IS THE PRINTED SPELLING OF `pow`.** Mapping a printed form onto
a field that already exists is READING; adding a fifth key with no reader
is parsing ahead of wiring. An unrecognised kind refuses, because a
counter nothing consumes is a counter that does nothing, filed `full` —
the no-op blind spot at its purest.

**BOTH NUMBERS COME OFF THE LINE.** Astral Etchings prints three / two /
one across its pitches, so a hardcoded amount is right for one printing
and silently wrong for two. Same rule as `rustDestroy` (v3.17) and
Thunder Quake's heave (v3.32).

**CANDIDATES COME FROM THE BOARD *AND* THE GEAR.** A steam counter goes
on a Hyper Driver, which is an **Item** on the board; rust and +1{p}
counters go on **Equipment**. A scan of either zone alone finds nothing
for half the family — v3.33's Magmatic Carapace, where a board-only scan
missed a Chest piece.

**WITH ONE LEGAL TARGET IT JUST HAPPENS.** A sheet offering a single
forced choice is a tap that teaches nothing.

**AND THE WRAPPER IS WHAT KEEPS IT HONEST.** Crankshaft and Big Bertha
print the same payload behind *"when this is banished from boosting"*,
and no such trigger exists. The when-handler's trigger vocabulary is
CLOSED, so those clauses refuse whole and both cards stay `part`. A
payload that parses with no schedule to fire on is the one shape
`failstates.js` cannot reach (v3.07) — **when you build a payload, check
what its trigger does with an unknown verb.**

### A FAMILY LABEL IS A CLAIM ABOUT MACHINERY (v3.53-v3.55)

`npm run gaps` clusters unfinished cards by what their TEXT says, and
each family carries a `needs:` line saying what one fix would close it.
**Those are two different kinds of statement**, and the second is a claim
a doc makes — which is a test with no assertion (v3.41).

All five were re-measured by asking the PARSER which records actually
carry the field the family names. **Two did not survive:**

| family | said | measured |
|---|---|---|
| *"you may …, if you do"* | the `hits`/`defends` queue sites | **none of the 8 sets `fx.optCost`.** `defends` was wired in v3.33 and `hits` has ZERO pool cards. The 8 need five different COST shapes |
| token on a trigger | wire the trigger | the mint is generic; each card needs its own CONDITION — nine readings, not one lever |

**BEFORE BUILDING A FAMILY, ASK THE PARSER WHICH RECORDS SET THE FIELD.**
It is a two-minute script and it moved two of five. The `needs:` lines in
`tools/gaps.js` now say what is actually left, and its header says why.

**AND A DRILL THAT NAMES A CARD ROTS WHEN YOU FIX THAT CARD.** The
dossier drill hardcoded *Astral Etchings* and failed the moment it was
closed — for the best possible reason, which is still a drill breaking
every time the project does its job. It takes its fixture from the live
report now.

### A DESTROYED PERMANENT GOES TO THE GRAVEYARD (v3.54)

**RULING (user, 2026-08-29): destroyed gear goes to the graveyard**, as
the CR says of any destroyed permanent. Until v3.54 it was flagged
`destroyed:true` and left in the gear zone **forever**.

**THE GAP AND THE CARD THAT WOULD EXPOSE IT WERE HIDING EACH OTHER.**
Measured: the only pool cards that read gear in a graveyard are the two
`retrieve` cards — and `retrieve` was unbuilt. An approximation is
invisible exactly as long as nothing asks, which is why *"nothing depends
on this yet"* is a statement about today and never about the model.

**IT IS A SWEEP, NOT AN INLINE MOVE, AND THAT IS THE WHOLE SAFETY
ARGUMENT.** The two boards hold their wall differently — **the trainer's
`blockG` is INDICES into `gear`, the table's is uids** — so removing an
entry while a wall is declared renumbers the defenders underneath it, and
`gearBlockApply` destroys a battleworn piece during exactly that
resolution. Marking stays where it is, every existing wear and display
read is untouched, and `effects.sweepGear` does the filing at one point
where no wall can be live. **When a change removes something from an
array, ask who is holding an INDEX into it.**

~~**WHEN it happens is a STATED APPROXIMATION** — the CR files immediately,
this files at the beginning of the controller's end phase. The observable
difference is a destroy and a retrieve inside one turn cycle.~~ **CLOSED AT
v4.79.** Arakni's deck IS that turn cycle, so a piece is filed when the
resolution that destroyed it ends, and only a seat whose wall still holds an
index waits. See "A DESTROYED PIECE IS FILED WHEN IT IS DESTROYED".

**THE ORDER INSIDE `beginEndPhase` IS LOAD-BEARING.** It runs after rust
(which sets `destroyed` this turn) and after the idle wipe (which reads
`gear` by uid to find the counters it clears). Specific readers first,
the generic sweep last — the same rule step (2) states for Frostbite.

**AND IT IS TURN-STAMPED.** `_gy` answers the whole *"…this turn"*
family; a new path into the graveyard that forgets it makes those cards
quietly wrong.

### TRY THE PRINTING BEFORE BOOKING A QUESTION — THIRD TIME (v3.54)

The database carries no reminder text for keywords, and upstream's own
`keyword.json` lists **Retrieve with an EMPTY description**. The recorded
ruling gave the price and never named the DESTINATION, which is the one
thing a reader cannot guess. The SAR017 face of Pick Up the Point prints
it in parentheses:

> *"…you may **retrieve** a dagger from your graveyard. (Pay {r} to
> equip it.)"*

So retrieve is a graveyard pick costing {r} into the **GEAR** zone — it
comes back equipped, not to hand. Clash of Agility, Thunder Quake, and
now this: **reading the printed card is the FIRST thing to try, not the
last.** `card.printings[].image_url` is in the pool record already.

**AND THE LOOP IS DESIGNED.** Mark of the Huntsman destroys ITSELF to
mark a hero, which is what puts a dagger in the graveyard for these two
cards to fetch. A keyword whose enabler is another card in the same deck
is a good sign the model underneath it is missing something.

### A FIX FOR ONE MECHANIC IS NOT A FIX FOR THE SHAPE (v3.53)

v3.20 found its only `optCost` queue site inside `if(attacking)` while
every card that needed it was a NON-ATTACK, and wrote that down. **The
arsenal FACE-UP put was sitting in the same branch with the same
problem, and the v3.20 fix did not look for siblings.**

Measured: **three pool cards set `fx.arsenalPut` and all three are
non-attacks** — Call in the Big Guns (a Ranger Action, 3 printings),
Bull's Eye Bracers (Arms equipment), Death Dealer (a Bow). So v2.33 and
v2.34's whole face-up mechanism — `_faceUp`/`_upTurn`, `arsenalUp`, the
Bracers' `arsStamp`, the two-gates ruling behind `arsFree`/`arsEmpty` —
**was unreachable from `execute`**, while this file said in as many words
that all three enablers were live.

**A DOC CLAIM IS A TEST WITH NO ASSERTION** (v3.41), and this is the
second time that sentence has cost something. *"All three enablers are
live"* was written when they were built, not when they were last driven.

**KEPT AS TWO CALL SITES OVER ONE BODY**, following `optCost`'s
precedent: an attack that printed one would work, and the else-branch —
the line that tells the player their arsenal was full — exists once. **A
drill pins the MEASUREMENT**, so an attack printing an arsenal put fails
it and asks for the attacking-branch site to be re-checked, rather than
that site quietly being load-bearing again.

**WHEN YOU FIND A QUEUE SITE IN THE WRONG BRANCH, GREP THE BRANCH.**
The bug is never one mechanic's; it belongs to the branch, and v3.43's
rule — a guard belongs to the SHAPE, not to the version that wrote it —
is the same sentence about guards.

**AND NO TOOL HERE COULD SEE IT.** Coverage reads the two equipment
cards `full`, because their ability line is correctly `noop`; the
fairness sweep is one-sided toward too-STRONG and this is a printed
choice never offered; and the drills proved the READER and proved the
SHEET while nothing asked whether anything opened one — v3.20's
`condemn.test.js` lesson, unlearned.

### A SPEC ONLY CARRIES FIELDS ITS CONSUMER READS — FROM THE OTHER END (v3.53)

v2.34 states this as a rule about the queue site: `arsStamp` had to be
added to `buildPrompt` explicitly or it vanished. **`moveFoe` is the same
rule broken at the CONSUMER.** It has carried `{from, to}` since v3.03
and `applyAnswer` moved **hand → deck top whatever it was told** — right
for Brain Freeze, the only card that existed, and silently a no-op for
the next one.

Pass Over banishes from the opponent's GRAVEYARD. Against that body the
sheet opened, the right card was offered, the feed said it was banished,
and **nothing moved** — a lie in the one place a player cannot check.

**FIX IT WHERE THE LIE IS.** The queue site was already telling the
truth, so the consumer is what changed. And the drill now pins the ZONE
and the DESTINATION rather than the filter alone: **asserting the filter
cannot tell a spec that says where from a spec that is obeyed.**

### THE SUBJECT KEEPS ITS PRINTED CAPITALISATION (v3.53)

`classifyClause` works on the **lowercased** clause. `optFilter`'s
NAMED-CARD branch is anchored on a **proper noun**, because that is the
only thing that separates a name from a common noun — so handed
lowercased text it answers `null`, and Rise from the Ashes refused while
looking exactly like a pattern that had not matched.

So the SHAPE is matched on the levelled clause (the idiom table must
still reach it) and the SUBJECT is recovered from the raw one. **The
pattern is a named constant read by both**, because two spellings of one
pattern is v3.41's `quotedText` written twice, where sabotaging one copy
left the other correct.

v3.33 is the same lowercasing seen from the other end: there it put a
mis-named token on the board; here it silently REFUSES. **When a reader
needs a printed NAME, ask where the case went.**

### A ZONE PICK'S SUBJECT IS NOT A COST'S SUBJECT (v3.53)

`optFilter` refuses a bare *"card"*, and that refusal is correct where it
lives: its callers read the subject of a **COST**, and a cost whose
subject the reader cannot pin is a cost a player could pay wrongly.

A ZONE PICK asks a different question. Pass Over prints *"banish target
CARD from an opposing hero's graveyard"* — the subject genuinely is any
card in that zone, so an empty filter is the FAITHFUL reading rather than
a widened guess. `pickSubject` adds exactly that one phrase and defers
everything else to `optFilter`, so there is still ONE subject reader.

**THE WIDENING IS NOT IN `optFilter`, AND THE BLAST RADIUS WAS MEASURED**
(v3.33's rule): a bare "card" subject appears **19 times across 11 pool
cards**, most of them costs on hero abilities — Boltyn's and Blasmophet's
charges, Nasreth's banish, Azalea's put. Widening `optFilter` would claim
every one of them for readers nobody has wired, which is the
never-parse-ahead-of-wiring rule.

### A QUALIFIED GRANT NEEDS A RIDER FIELD BEFORE IT CAN CARRY ONE (v3.42)

v3.41's `fx.quotedUnread` flag asks "is there a reader", so it cannot see
Avast Ye!'s rider — `quotedOnHit` reads it fine. The bug was one layer
in: `gaNextQ` (the qualified go-again grant, v3.31) had no FIELD to carry
a rider on, so `quotedOnHit` was never even asked at that call site and
the parsed rider had nowhere to go. `buffQ` (v3.10) solved the identical
problem for its own family with `{amt, q, rider}`; `gaNextQ` just never
got the same treatment. Entries are `{q, rider}` now, and `takeGaNext`
returns the whole entry so the caller can join `.rider.onHit` into
`pend.onHit` beside `buffQ`'s own `qRider` — the exact shape, because it
is the exact same question asked of the sibling grant.

**A LOOK-ALIKE CARD IS THE HAZARD, AGAIN.** Mauvrion Skies prints the
identical wrapper ("…gets go again and \"When this hits, create N
Runechant tokens.\"") and its rider was already read, by NAME, into a
dedicated `runeHitNext` counter (v3.10). Reading it a second time through
the new generic path would mint the same runechants twice —
`VALUE-DOUBLED` on the fairness sweep's own terms. The two readers are
mutually exclusive by construction (the generic rider is only attempted
when the runechant-count match fails) and a drill pins Mauvrion Skies'
parsed ops unchanged.

**THE FIXTURE HAS TO PROVE THE READER, NOT THE WIRING.** Real Pirate
allies attack through an activated ability that neither board wires yet
(unbuilt on both boards until v3.44) — so a driven test against the real
card alone would have proved nothing ever fires. The
drill uses a synthetic Pirate-ally-attack fixture, same discipline as
`test/qualifier.test.js`'s own `atkCard`, and resolves the hit all the
way through `resolveStack` to see the Gold token actually land. Testing
the mechanism and testing the ally-combat gap are two different claims;
conflating them would either overclaim the fix or hide that the reader
now works.

> **AND THAT FIXTURE HID A LIVE BUG — see v3.43 below.** The paragraph
> above is true about what the drill *proved* and wrong about what it was
> therefore safe to skip. The fixture was built by adding "Attack" to a
> Pirate ally's type line so `execute` would take the attack branch: the
> fixture shaped to fit the code. The question a real game asks — what
> happens when you DEPLOY one of the six Pirate allies in the same deck —
> was the one it could not ask, and the answer was that the deploy ate the
> grant. **A synthetic fixture proves a reader; only the real card in the
> real deck proves the card.** Drill both.

### A LABEL IS NOT A PLACE FOR AN ENGINEERING MILESTONE (v3.51)

The loadout screen offers both boards and the second button read **"Fight
at the table — one engine"**. *One engine* is the Phase 1 rebuild's merged
`judge.js`/`effects.js` path: true, hard-won, and an answer to a question
no player asked. Reported from a real table as simply confusing.

**AND THE SECOND HALF OF THAT REPORT — "things don't work quite as well" —
WAS ALSO RIGHT.** What differs is the opponent's brain: the trainer swings
the tuned `[3,4,5]` escalation, the table seats `sparring.act`, which
holds a hand and blocks like a person and is UNTUNED. Measured over the
exact build the button makes: **the dummy wins 29 of 45**, nine of fifteen
heroes going 0-3. **That state had been recorded in this file since v2.81
and never once on the SCREEN.** A doc the player cannot read is not a
disclosure — put it on the button.

**MEASURE THE THING THE BUTTON ACTUALLY BUILDS.** The number above is not
`npm run play`'s hero-vs-hero ladder; it is hero-vs-the-vanilla-dummy
through `buildMatch({heroes:[k, null]})`, which is what the tap does. A
neighbouring measurement is not the measurement.

**AND A FALL-THROUGH MUST SAY SO.** The table build's `catch` seated the
player at the OTHER board in silence, so every difference they then
noticed was attributed to the wrong thing — v2.51's *never dress a failure
as a success*, in the one place the two boards are hardest to tell apart.

**"UNTUNED" CONTAINS "TUNED".** The drill asserting the trainer says it is
tuned matched the *other* note and stayed green with the trainer's own
deleted — v2.44's Reaction-contains-action trap, in a drill this time.
Scope a word-match to the region that must contain it.

### BUILD THE DRIVER, THEN THE GUARD RAILS CAN SPEAK (v3.50)

`sparring.js` contained **zero** occurrences of `board`, `arena` or
`ally`, so everything v3.44-v3.48 built had no caller: **0 ally attacks
in 549 opportunities**, 0 hero-ability activations, and v3.46's death and
Gold triggers fired **0 times in 210 games**. Giving the policy an arena
branch was ~15 lines, and the first run with it reported **3761
`CARD-IN-TWO-ZONES` violations**.

**AN ACTIVATION ROUTE LEAVES ITS CARD WHERE IT IS.** An attacking ally was
on the board AND in `chainCards`. `declareAttack` already excluded a
weapon — *"a weapon stays equipped, so it never leaves the gear zone"* —
and v3.44 added a second activation route **without giving that guard its
sibling**. v3.43's rule, a third time: **a guard belongs to the SHAPE, not
to the version that wrote it.** `fileAttack` was checked at v3.44 and
needed no change; `chainCards` is a DIFFERENT list with the same
requirement, and nobody asked it.

**THE INVARIANT JUDGE HAD BEEN RIGHT AND SILENT SINCE v2.21**, because
nothing had ever handed it the state that breaks. A guard rail is only as
good as the states that reach it — which is the argument for `npm run
play` stated from the other end.

**RANK A NEW SOURCE WITH THE OLD ONES, NOT AFTER THEM.** An ally's swing
and a card from hand both cost the turn's one action point, so they
compete for the same thing; "allies last" is a rule the policy has no
business inventing. And **the ENTRY is not the CARD** — power lives on
`.card`, the uid on the entry, and `num(b,"power")` on an entry returns 0
and silently ranks every ally last anyway.

**FOUR OF EIGHT SABOTAGES FOUND A WEAK DRILL, NOT A WEAK ENGINE.** The
worst was a tie-break fixture whose entry uid and card uid were the same
number, so it could not tell `byUid(a,b)` from `byUid(a.c,b.c)` and passed
against both. **A fixture where two things coincide has tested neither** —
v3.26's rule, and it costs a drill every time it is forgotten. Two others
were false negatives in the sabotage HARNESS (bash swallowed the `&&`), so
**check that a sabotage applied before believing the drill is weak.**

### PLAY THE GAME. IT FINDS WHAT NO TOOL HERE CAN (v3.49)

```
npm run play                    # all 15 heroes, 210 games, ~4 minutes
npm run play kayo,gravy '' 3    # a slice, 3 seeds each
```

`tools/selfplay.js` puts `sparring.act` in **both** seats and drives
`judge.reduce`, running `invariants.check` against **every intermediate
state** — a game that finishes clean can still have passed through a
broken board. The first session it ran found a bug that had survived
1488 drills, three sweeps and a coverage audit.

**READ THE TOP THREE NUMBERS: refusals, violations, STALLS.** A refusal is
always a bug in the policy (sparring.js's own contract); a violation is a
broken board; and the **stall count is the cheapest livelock detector this
project has.** 210 games came back with 0 refusals and 0 violations — and
**14 games that ran past turn 1900 without ending**, which is what found
Knucklehead.

**A DEGENERATE GAME IS A BUG REPORT.** Both stalls were real and neither
was visible to any tool here: one an engine bug, one a policy gap.

**IT IS AN INSTRUMENT, NOT A DRILL.** It asserts nothing; it reports.
Anything it proves that should STAY proven belongs in `test/` —
`test/intellect.test.js` is the worked example.

**AND ROUTE COVERAGE IS PART OF THE READING.** The report counts how often
each new route fired. `death 0, gold 0` across 210 games is how the ally
gap announced itself: **a feature with no caller looks exactly like a
feature that works, until you count.** See `PLAYNOTES.md`.

### A SCHEDULE'S SHARED HOME IS DECIDED BY WHAT MUST COME AFTER (v3.49)

Knucklehead prints *"**until end of turn**, your base {i} is the number
rolled"*. `intRoll` stashed the printed value on `intWas`, the trainer read
it back inline, and **judge.js never did** — so at the table the rolled
value was PERMANENT. A roll of 1 crippled the hero for the rest of the
game; a roll of 6 was a permanent +2, the direction that steals games.
v3.01's rule again: **a schedule is written per board, so ask which one
runs it.**

**`beginEndPhase` WAS THE OBVIOUS HOME AND WOULD HAVE BEEN WRONG.** The
rolled value has to govern the **(f) draw** — that is the whole of what the
card does, and `intRoll`'s own feed line says so. `beginEndPhase` runs
*before* (a)-(f), so restoring there hands the draw the printed value and
makes the card do nothing at all. `effects.settleIntellect` is called by
both boards **after** the draw, on the turn-player's own end phase. **When
you move a schedule into a shared body, check what it has to happen
AFTER** — "one body" and "the right moment" are two requirements, and
satisfying only the first is how a fix breaks a card in the other
direction.

**`lastRoll` IS CLEARED WITH IT.** A die left on the state is a later
`intRoll` setting intellect from a roll nobody made this turn.

**NO TOOL COULD SEE IT, AND EACH FOR ITS OWN REASON.** Coverage reads the
clause consumed. The fairness sweep is one-sided and models no schedules —
on a 5 or 6 this genuinely *is* stronger than printed. `failstates.js` has
a *"no schedule to fire on"* category and fills it from **UNREAD** text,
so a schedule that parses and then evaporates is the one case it cannot
reach. And no drill caught it because **the trainer had the restore**, so
anything measuring that board passed.

### A RULING'S NARROWNESS IS THE RULING (v3.48)

**RULING (user, 2026-08-25): a tapped hero "cannot be tapped again to pay
a cost", and "older heroes are often unaffected by being tapped."**

So `heroTapped` gates exactly that and nothing else. A tapped hero keeps
its life, intellect, defence and windows — anything more would be
inventing a rule at the keyword level, which is the golden rule broken one
layer above the card. Measured: **three of fifteen pool heroes** print a
`{t}` cost (Bravo, Gravy Bones, Lyath), so for the other twelve the tap is
a correctly-read **no-op** and the FEED says which. When a ruling tells you
a mechanic mostly does nothing, build the nothing.

**IT IS A DIFFERENT RECORD FROM THE ALLOWANCE** — v2.46's "two limits that
expire differently", one zone further in:

| | is | lifted by |
|---|---|---|
| `weaponUsed["hpow"]` | a per-turn **ALLOWANCE** | every turn boundary, both seats |
| `heroTapped` | the **STATE** | the controller's own untap step (CR 4.4.3d) |

They coincide for a hero using its own ability and **come apart the moment
an OPPONENT taps you**. Drive a whole turn to tell them apart: the
allowance comes back and the tap does not.

**THE BUILD READ MUST BE THE TAPPED SIDE'S.** `tapFoeHero` taps the OTHER
seat, so `bAct` there asks whether the **tapper's** hero has a `{t}`
ability — the wrong hero, and right by accident only in the self branch.
`arcTaken`'s inversion (v3.40) in a feed line; the sabotage that finds it
is Blaze tapping Lyath rather than the reverse.

**AND READING THE PAYLOAD CREATED THE ROUTE, AGAIN** (v3.47's shape, two
versions running). Entangling Shot went `none` → `full` with no wiring:
`parseHeroPower` refuses a line whose payload has no reader, so the
arsenal-up trigger simply appeared. Drop the Anchor's rider left
`quotedUnread` the same way — and is **hero-gated**, because *"when this
hits a hero"* must not fire off a hit on an ally (v3.45). One printed
sentence naming two targets (*"them and all allies they control"*) is
**one op with a flag**, not two clauses; Entangling Shot prints no ally
half and gets none.

**`clean` COLLAPSES THE NEWLINES A SPLIT DEPENDS ON.** `tapsToActivate`
split `clean(tx)` on `/\n+/`, so the whole card arrived as one line and
the `.find` only ever matched a card whose activated ability is its FIRST
printed line. Two live casualties — **Lyath Goldmane** (his ability sits
under the halving static) and **Concealed Object** (under its own destroy
clock) — filed a TAP as a per-turn allowance, so `perTurnCleared` lifted
it at the wrong boundary. `printedKw` and `kwGated` each carry a comment
about this trap; it is worth reading before any new line-wise scan. Split
the RAW text, clean each line.

**A BLANKET FLAG IS A CLAIM THAT CAN STOP BEING TRUE.** The audit flagged
*"tap cost {t} — not enforced"* on every card whose text contains the
symbol, and it was wrong about **14 of 17**: a tap is charged by the
**ROUTE** — an ally's attack (v3.44), a weapon swing (v2.46), an equipment
ability (`tapsToActivate` + `perTurnCleared`), a triggered *"you may {t}
this"* (v3.33), a hero's own (v3.48) — so `noop` is the correct state for
an activation LINE and only a `skip` means nothing enforces it. Three keep
the flag, all one shape: the ability's **payload** has no reader. Flagged
cards 65 → 54.

**AND `tools/ledger.js` IS NOT PROSE.** Its `{t}` and `{u}` entries both
still said *"not parsed"*. `failstates.js` grades a keyword's severity
against its **status** rather than a grep (v3.00), so a stale `pending` is
load-bearing — v3.41's rule, that when you close a recorded gap you delete
the record, applied to the file that gets graded.

### A REFUSAL CAN BE RIGHT FOR YEARS AND THEN STOP BEING (v3.47)

`{u}` was flagged *"not parsed"* for as long as that flag existed, and
refusing it was CORRECT the whole time: until v3.44 allies did not tap, so
untapping one bought nothing and reading it would have been a card doing
nothing dressed as a card that works. `{t}` is now what an ally spends to
attack, so the same words buy a SECOND attack.

**When you build a mechanic, sweep the refusals that were waiting on it.**
A recorded refusal is a debt (v3.38), and the thing that discharges it is
usually somewhere else entirely.

**READING THE PAYLOAD IS WHAT CREATES THE ROUTE.** `parseHeroPower`
refuses a line whose payload has no reader, so `build.js` gave Scuttle
Toes **no `powCard` at all** and neither board could reach it. One reader,
and the v3.04 equipment route picked it up on both boards with no wiring.
That is the shape to expect for any equipment ability: the gap is the
payload, not the plumbing.

**"IT" IS THE CARD ACTED ON, NOT THE SOURCE** — v2.33's Bull's Eye
Bracers trap, in a second card. The source was already destroyed to pay
the cost, so a `selfDestruct` read from the second sentence lands on
nothing and the printed drawback is free. Hold the schedule back in
`fxParse` and let it ride on the op that knows what "it" is.

**A DESTROYED ALLY HAS DIED**, so the arena sweep fires `onDeath` — gated
on `isAlly`, because "dies" is printed about a LIVING object and an aura
on the same clock is destroyed without dying. Reading the trigger off
anything that prints one would be inventing a rule the CR does not have.

**AND A PICK THAT IS A TARGET CHOICE SUPPLIES ITS OWN CANDIDATES.** With
`zone` set and no `to`, `applyPrompt` says "revealed from <zone>" — which
`prompts.js`'s own comment calls a feed line that lies. Cold Snap's freeze
supplies candidates for the same reason, and `G.isAlly` on the board ENTRY
is a better authority than a `tt` filter re-asking the printed type line.

### AN ATTACKS-TRIGGER IS NOT A HIT-TRIGGER (v3.46)

v3.45 gated the on-HIT triggers on `heroHit`. The on-ATTACK ones ask a
**different question**: an attacks-trigger fires when the attack is
DECLARED, whether or not it connects, so a swing blocked to nothing still
attacked a hero. `heroTarget` is its own answer — derived once at the top
of `execute` from the caller's target — and reusing `heroHit` there would
silently make every attacks-trigger conditional on connecting.

**THE WRAPPER WAS BEING EATEN.** `classifyClause` splits an if/when clause
on the first comma and recurses into the inner gate; the subject went with
it. So *"When this attacks a HERO, if you have more {h} than them…"* became
a bare `lifeGt`, and Mocking Blow booed the crowd off an attack on an ally.
`atkHero` is set BEFORE the cond dispatch, because every branch there
`Object.assign`s onto the same object.

**32 POOL CLAUSES PRINT A BARE "when this attacks" AND MUST NOT MOVE** —
a bare trigger fires on any target (v2.12: a trigger is not a gate). Only
the three that name a hero are gated.

**AND JUDGE ALREADY HAD THE TARGET** — it was applying it *after* the
fact, in `declareAttack`. A trigger that asks "am I attacking a hero" has
to be told before it fires. One extra key in `execute`'s opts.

### AN ALLY THAT DIES DOES WHAT IT PRINTS (v3.46)

Oysten, Heart of Gold is the pool's ONLY death trigger, and it was
unreachable until allies could attack (v3.44) and be attacked (v3.45) —
a card whose text became live because two other things were built.

**THE TRIGGER BELONGS TO THE ALLY'S CONTROLLER, NOT TO WHOEVER KILLED
IT.** Inside a combat link the actor is the ATTACKER, so running the
payload as it stands hands the Gold to the player who shot the ally down.
`effects.allyDeath` borrows the controller's seat and **gives it back**;
a body that leaves the actor moved corrupts every rule after it in the
same resolution. Same inversion `arcTaken` documents from the other end.

**AND A BORROWED SEAT MAKES A SECOND-PERSON FEED LINE A LIE.** The token
message read *"created on YOUR board"* — harmless while the actor was
always the player, and actively wrong the moment a token could be minted
under a borrowed one. Name the seat (v2.83's rule, and this is the
occasion that proves why it is a rule).

### MEASURE BEFORE BUILDING A PLANNED JOB — IT MAY BE DEAD CODE (v3.46)

HANDOFF listed "the trainer cannot choose an attack-target" as the next
step for three versions. The trainer's opponent is `DUMMY_DECK` — **12
vanilla attacks, no allies** — and its swing is the `[3,4,5]` fabrication
with no target choice. It can never field an ally against you and never
choose to attack one of yours, so a target picker there is **dead code**,
and its `heroHit: total > 0` is complete rather than an approximation.
**A task that has sat on a list for three versions is worth measuring
before it is worth doing.**

### WHOSE HIT WAS IT? THE ATTACK-TARGET DECIDES (v3.45)

CR 1.4.5 makes an ally an attack-target, and the moment one can be
attacked, *"hits"* and *"hits a **hero**"* stop being the same event.
Nothing was asking. Driven: Infecting Shot's *"When this hits a HERO,
create a Bloodrot Pox token under their control"* fired off a hit on
Barnacle, an ally. **34 records** were doing this — 19 on-hit payloads and
all 15 crush riders.

**THE GATE ALREADY EXISTED AND HAD ONE CONSUMER.** `heroHit` has been the
caller's answer since v3.21 and was read by Briar's Earth latch alone. It
gates four sites now, from one named local. **When you add a caller's
answer, grep for who else should be asking it** — a fact plumbed for one
reader is a fact the next reader will re-derive or ignore.

**TWO LISTS, NEVER A TAG ON THE OP.** An op is a bare array, so a flag on
it sits exactly where another reader expects a parameter. `fx.onHitHero`
mirrors `condOnHit`, which is a separate list for the same reason. The
subject travels with **riders** too — Avast Ye! and Yo Ho Ho! grant
*"when this hits a hero"*, so the grant they hand over is gated as well.

**BOTH HALVES OR THE DRILL PROVES NOTHING.** A gate that refuses
everything passes the ally half perfectly. Drive the same card at the same
board twice, once at the ally and once at the hero — written as two
fixtures first, the seeds picked different cards and the halves were not
comparable.

**AND COUNTING THE BOARD CANNOT SEE IT.** The ally leaves as the token
arrives, so `board.length` is unchanged and a naive check passes on a
broken engine. That is how the first probe missed it; the FEED is what
showed it. Ask for the thing by name.

### THE SPLITTER MUST NOT CUT INSIDE A QUOTE (v3.45)

FaB prints a granted ability in quotes precisely to delimit it, and the
clause splitter broke on `". "` regardless — leaving clause 1 holding an
**unterminated** quote, so `quotedText` found no closing mark and the
payload fell through to the loose matchers. Loot the Hold discarded a card
**on play** (no attack, no ally, no hit) and Loot the Arsenal minted its
**Gold token** with the destroy it is printed to pay for dropped — the
reward without the cost. Both read `tier: part`.

**A TRAILING PERIOD IS NOT A SENTENCE BREAK.** The rule replaced was
`split(/\.\s+/)`, which needs real whitespace after the dot; treating
end-of-string as a break ate the final `.` and an existing drill pinning
an override's exact clause text caught it.

**A GRANT MUST BE READ BEFORE THE LOOSE PAYLOAD MATCHERS.** A grant's
quoted payload is made of payload language *by construction*, so read late
it is stolen by its own rider — the `foeDiscard` matcher took Loot the
Hold. The rider-only reader sits with the WHOLE-CLAUSE patterns, and its
anchor is a quote IMMEDIATELY after gets/gains, which is what "rider-only"
means; a headed grant has its head in the way and keeps its own reader.

**AN UNREADABLE PAYLOAD REFUSES THE WHOLE CLAUSE** — v2.29's rule, applied
to a rider. Half a payload is not a cheap approximation when the half that
reads is the REWARD.

**AND `quotedText` NO LONGER NEEDS THE WORD "and".** A rider-only grant
has no head, so the anchor every other shape leans on is simply absent.
Widened to double quotes only — v3.41's mid-word-apostrophe hazard lives
in the other branch — and measured over the pool first: **22 extractions
identical, 6 newly found, 0 changed.** Measure a matcher change; do not
reason about it.

### AN ALLY IS A PERMANENT THAT ATTACKS (v3.44)

`weaponCost` is not a weapon reader. It is the one reader of **"Action -
<cost>: Attack"**, and every ally in the pool that can attack prints that
grammar exactly — so it had been answering cost, `taps` and `oncePerTurn`
correctly for all eleven **for years, while nothing asked it**. The parser
was never the gap; the ROUTE was, on both boards. `parser.allyAttack` is
the named question, and `parser.isWeapon` stays false for an ally (its
type line says no Weapon) — the two-names-two-questions split, again.

**A FABRICATION IS WORSE THAN A MISSING FEATURE, because it looks
finished.** `judge.legal` had no arena branch and said *"no such
equipment"* — visibly broken. The trainer's `allySwing` took the ally's
printed power straight off the opposing hero's life: no cost, no defend
step, one blanket `spent` for two limits that expire differently, and
Limpit's printed go again dropped. A 7-power Swabbie was **unblockable,
free and repeatable**. Neither sweep can see it — fairness does not model
board activations, and coverage reads every ally `full` because its
ability line is correctly NOOP'd.

**`from` IS THE SEAM, AND EVERYTHING ELSE CAME FREE.** Adding `from:
"ally"` to `execute`'s `attacking` bought the whole combat path: `pend`,
the wall, on-hit text, CR 1.4.5 targeting, the action point charged at
resolution and kept on go again, and every next-attack grant. **`fileAttack`
needed no change** — it files nothing on an activation route, so an ally
stays in the arena exactly as a weapon stays equipped. When a new source
of attacks appears, ask what `from` already buys before writing anything.

**A KEYWORD ON AN ACTIVATED-ABILITY LINE BELONGS TO THE ABILITY.** The
clause splitter breaks on the period, so Limpit's *"…: Attack. Go again"*
arrives as a clause of its own and set `fx.ga` — the CARD's. Driven,
**deploying Limpit kept its action point**. `printedKw` was already the
right discriminator (the keyword is mid-line, not its own paragraph) and
nothing was asking it.

**THE FIX IS ROUTE-AWARE, NOT A BLANKET CHANGE.** Measured first: 15 pool
cards set `fx.ga` without a printed keyword line and **13 are Equipment or
Weapons, never played from hand** — so suppressing it card-wide silently
costs Mark of the Huntsman its swing's go again. A weapon and an ally are
told apart by the ROUTE, not by the card. And on the ally *attack* route
the answer is the attack ability's OWN line, never `fx.ga`: Cutty Shark
prints its go again on a **different** ability, and reading one ability's
text onto another is its own bug.

**THE COST IS THE ABILITY'S, AND `.cost` IS NOT IT.** `build.js` folds a
weapon's activation cost onto its gear entry's `.cost`, which is how
`effCost` charges a swing without `effects.js` knowing what a weapon is —
so the trick does not generalise. An ally's `.cost` is its PLAY cost,
already spent deploying it. Charging both took 5 for a 2-cost attack.
**One charge site** (v2.80), and it asks which route it is on.

**A POWERLESS CARD IS NOT A SWING.** `allyAttack` requires a printed
`power > 0`, because `weaponCost` will happily match a **quoted granted
ability** inside a card's rules text — Cosmo's *"auras you control … are
weapons with \"Once per Turn Action - {r}: Attack\""*. judge's weapon
branch has no such guard and does route Cosmo as a swing; recorded in
HANDOFF.md rather than half-fixed.

### A RETIRED SHAPE TAKES ITS GUARD WITH IT, AND AN ANCHOR IS NOT AN ATOM (v3.43)

Two defects, both introduced by v3.42 in the grant it had just reshaped,
and both are shapes this file already names.

**A GUARD BELONGS TO THE SHAPE, NOT TO THE VERSION THAT WROTE IT.** v3.31
retired the bare ARRAY qualifier and wrote the guard in as many words:
*every field test passes vacuously on one, so a stale caller silently gets
"matches everything".* v3.42 made the identical move one shape later —
`gaNextQ` entries went from a bare qualifier to `{q, rider}` — and left the
guard behind. On a stale entry `x.q` is `undefined`, and `qualMatches`
answers **TRUE** for an absent qualifier *by design*. A pre-v3.42 grant off
a wire or a replay granted go again to every card and spent itself doing
it. **When you retire a shape, go and read the guard the last retirement
wrote, and ask whether it now needs a sibling.**

The guard goes in `takeGaNext`, not in `qualMatches`: *absent means
everything* is CORRECT for the matcher and wrong only for an ENTRY that
must always carry one. Putting it in the matcher would break every
genuinely unqualified caller. A drill pins the premise so the two cannot
drift.

**THE PRINTED WORD A REGEX MATCHES *ON* IS INVISIBLE TO THE QUALIFIER IT
BUILDS.** These readers anchor on "attack"; `attackQual` captures what
surrounds it. So `nonAtk` existed and `atk` did not, and **`qualLabel` was
already saying "a pirate ally attack" out loud while nothing tested it** —
the one namer and the one matcher, disagreeing about the same object. When
a namer asserts something, check the matcher enforces it.

**ONLY THE GRANT WITH TWO TAKERS NEEDED IT.** `gaNextQ` is the one whose
qualifier can meet a non-attack, because v3.31 gave it a non-attack taker
for Mage Master Boots; `buffQ`, `instantNextQ` and `costOff` are
attack-only by WHERE THEY ARE READ. That is why Yo Ho Ho! prints the
identical *"Pirate ally attack"* phrase into `buffQ` and is safe, and it
is a property of the call sites rather than of the cards — **add a second
taker to any of the three and that family needs the atom the same day.**

**AND IT IS THE CALLER'S ANSWER, NEVER DERIVED.** `isAttack` reads the
type line and a **WEAPON's line carries no "Attack"** — `isAttack` is
false for every weapon in the pool — so a derived atom refuses every
weapon swing, which is the whole of Hit and Run. `execute` already decides
it once to pick its branch (`isAttack(card) || from === "weapon"`) and
hands the verdict down beside `from` and `boosted`. A caller that does not
say answers **no**: weaker than printed and visible. The derived version
is a sabotage a drill catches.

### A REFUSAL NOBODY IS TOLD ABOUT IS A LIE (v3.41)

v3.10 built `quotedOnHit` to REFUSE a granted ability it cannot read — the
head still lands, the card is weaker than printed rather than guessed at,
and its note says *"that leaves the gap visible in the audit"*. The first
half was true. The second was not: the clause is still consumed by its
HEAD, so it reports `run` and the card comes out **`tier: full` with a
printed ability doing nothing**. Four pool records, for ten versions.

**NO TOOL COULD SEE IT.** Coverage counts the clause consumed; the fairness
sweep is deliberately one-sided toward too-strong and all four are WEAKER
than printed. The no-op blind spot with a quote around it.

**A REFUSAL IS ONLY HONEST IF SOMETHING REPORTS IT.** `fx.quotedUnread`
carries the unread riders and `tools/audit.js` flags each by name. When you
write "this refuses, so the gap stays visible", go and check that something
actually makes it visible.

**RECORDED, NOT DOWNGRADED.** Marking the clause unread lies the other way
— Display Loyalty's go again really does work and the card reported `none`.
The tier stays accurate about the HEAD and the flag carries the rider.

**"IS THERE A READER" IS ANSWERABLE; "DID IT LAND" IS NOT.** A rider can
ride somewhere other than `fx.onHit` — Mauvrion Skies' Runechants are the
count `runeHitNext` — so a landing-check demotes cards that work, and
enumerating the carriers puts card knowledge in a generic guard. Avast Ye!
is the case this cannot see: its payload READS and is dropped by the
`gaNext` path, which carries a qualifier and no rider. A missing feature,
recorded in HANDOFF.md rather than papered over by a tier.

**AND THE MATCHER WAS WRITTEN TWICE**, so sabotaging one copy left the
other correct and the drill stayed green. `quotedText` is the one body.
Its closing quote is BACKREFERENCED to the opening one — a bare character
class let a mid-word apostrophe close the quote, and the audit printed the
truncation as its finding.

### WHEN YOU CLOSE A RECORDED GAP, DELETE THE RECORD (v3.41)

Three standing claims had gone stale, and each would have cost the next
reader real time:

| claim | truth |
|---|---|
| Cold Snap "IS UNREAD ON PURPOSE", with a list of what it would need | BUILT several versions ago. A long confident note saying a card is deliberately unbuilt, sitting directly above the code that builds it, is worse than no note |
| a `pick` "reports only in `msgs`" | `out.picked` exists and v3.39 relies on it |
| a class-aware turn history "would also unblock Quick Clicks" | **wrong** — *Nimblism* is a card NAME, so `hist.playTy` can never answer it. It needs a NAME history, the twin of `hist.atkNames` |

**A doc claim is a test with no assertion.** Sweep them the way you sweep
the pool: take each sentence that says something is unbuilt, and ask the
code.

### TWO DIRECTIONS OF ONE EVENT ARE TWO RECORDS (v3.40)

`hist.arc` is what the DEALER did (v3.28). *"If you have **been dealt**
arcane damage this turn"* (Arcane Polarity x3) is the mirror question and
could not be asked at all — and reading it as `arcDealt` pays a hero for
burning the opponent rather than for being burned, which is the card
backwards. `hist.arcTaken` is the other record.

**BOTH ARE CREDITED FROM ONE BODY**, so CR 7.5.5's *prevented is not dealt*
governs them together: a hit turned entirely aside credits **neither**
side. That falls out of the existing `if(left > 0)` guard rather than being
restated — which is the whole reason to put the second credit there rather
than at a call site, and is how the first one went wrong in v3.28.

**THE VICTIM IS THE ACTOR ON THE DEFERRED PATH, and only there.** When the
threatened hero holds a barrier the damage rides out on the soak answer,
which is given by the side being HIT — the exact inversion the dealer's
half already documents, read from the other end.

**When a card asks about an event, ask WHOSE event it is.** Dealt/taken,
played/put, created/destroyed: each pair is two records, and the one that
already exists is the tempting wrong answer.

### A COST COUPLED TO THE CHOICE NEEDS NO X MACHINERY (v3.39)

Blaze prints *"Remove **X** energy counters: banish a Wizard non-attack
action card with an effect that deals arcane damage **equal to X**"*, and X
looks like the X-cost family this project refuses (Ice Eternal). It is not.
**The player picks a card and X is that card's own arcane**, so the
coupling lives in the FILTER — offer only what the pool can pay for — and
the price is settled by the choice. Nothing asks for a number.

**THE POOL BOUND IS THE QUEUE SITE'S, NEVER THE PARSE'S.** `fxParse`
memoizes on `name|pitch`, so one parse serves every copy in a match; a
number stored there freezes at whatever the counters were the first time it
was read. Same rule `notUid` follows for `notSelf` (v3.20), and a drill
asserts the parse carries no bound.

**`arcAmount` COUNTS THE UNCONDITIONAL OPS ONLY, because it is the PRICE.**
Emeritus Scolding prints 4 with a conditional 6. Charging 6 for a card that
deals 4 is the wrong direction, and a gated amount is not one the engine
can promise. One copy, in `parser.js` — the filter and the cost both ask.

**A DEAD TAP IS REFUSED BY NAME.** An empty pool means the filter admits
nothing, `buildPrompt` returns null and the sheet skips itself — after
burning the once-per-turn. `legal` asks the SAME filter the queue site will
build, so the two cannot disagree about what is a legal choice.

**AND A COUNTER THE ABILITY SPENDS MUST BE ON SCREEN.** A pool the player
cannot see is a cost they cannot plan around.

### THREE ROUTES A HERO ABILITY DID NOT HAVE (v3.39)

Found while building Blaze, and none of them his:

| | |
|---|---|
| the HERO powCard was **truncated at the first period** | v2.34 made exactly this fix for EQUIPMENT (`_effFull`) and never here, so **Lyath Goldmane's ability lost a whole sentence**. Latent — that clause still has no reader — and now recorded rather than waiting to surprise someone |
| the TABLE had no `"hero"` branch in `doActivate` | an ACTIVATED hero ability was unreachable there. The same one-board shape v3.04 found for 17 equipment abilities |
| the trainer gated ⚡ USE on `mode === "act"` | the ACTION phase only, so an ability printed **Instant** could not be used on the opponent's turn — which for Blaze is half of what it is for (CR 8.1.6) |

**A HERO ABILITY IS FINISHED WHEN IT RUNS ON BOTH BOARDS.** The deck
parsing is a different question, and Blaze's deck was 22 of 23 while his
hero did nothing at all.

**AND `optFilter` LEARNED A CLASS WORD.** "A WIZARD non-attack action card"
— `ty` takes a LIST now so the class and the type are asked together, since
*action* alone offers a Runeblade action and *wizard* alone offers a Wizard
attack. **The whole phrase is tried FIRST**: ordered the other way, "ATTACK
ACTION CARD" splits as class *attack* plus *action card* — a subject the
reader already knows, read as two things it is not. Three existing drills
caught it, which is the whole-phrase rule working on a change to itself.

### A TURN HISTORY THAT KNOWS THE CLASS (v3.38)

`hist.non` counts non-attacks and records no CLASS, so Snapback's *"if you
have played another **Wizard** non-attack action card this turn"* could not
be asked at all. v3.36 REFUSED it rather than reading it as the bare count,
which would have granted the instant-speed window off any non-attack —
stronger than the card's own text. `hist.playTy` is the record that removed
the reason.

**ONE ENTRY PER PLAY, NOT A FLAT SET OF WORDS.** The question pairs a class
with a type — Wizard AND action AND not attack — so a flat set answers TRUE
for a Wizard *attack* plus an unrelated non-attack: **two cards
contributing half the condition each**. That is the whole reason the record
has the shape it has, and the sabotage that flattens it fails a drill.

**THE STRUCTURED ARRAY, lowercased** (v2.44). `tt` calls Den of the Spider
an "Action Defense Reaction"; the array does not.

**RECORDED AFTER THE CARD RESOLVES**, beside `hist.non` and for its reason:
*"another"* must not count the card asking. The speed grant is asked at
LEGALITY time — before the play — so neither reading self-counts.

**A REFUSAL WITH A WRITTEN REASON IS A DEBT, AND IT CAME DUE.** The pin in
`asinstant.test.js` carried the reason in its own assertion text, so when
the reason stopped being true the drill failed and the edit was forced to
be deliberate. That is what a recorded refusal is FOR — the alternative is
a gap nobody revisits. Keep the refusal property alive with a separate
probe when you retire one: the vocabulary stays closed, and a gate with no
reader still leaves the card in its printed window.

### FIVE QUALIFIED SINGLE-SHOT GRANTS, ONE READER (v3.37, v3.64)

> **`defCapNext` JOINED THEM AT v3.64** — Confidence's *"your next attack
> action card this turn can't be defended by more than 2 non-block
> cards"*. Same `attackQual` tail reader, same waits-rather-than-spent
> rule, same expiry; building it invented no vocabulary, which is now the
> fourth time that has been true of this family. Symmetry ledger 44 → 45.

### FOUR QUALIFIED SINGLE-SHOT GRANTS, ONE READER (v3.37)

| field | grants | since |
|---|---|---|
| `buffQ` | power | v2.30 |
| `gaNextQ` | go again | v3.31 |
| `costOff` | cost | v3.32 |
| `instantNextQ` | the **WINDOW** | v3.37 |

All four **wait** for the card the printed line names, all four ask
`qualMatches`, and building the fourth invented no vocabulary — the third
time that has been true of this family. Symmetry ledger 42 → 43.

**TWO SENTENCES ABOUT ONE CARD MUST BE PAIRED.** Stir the Aetherwinds
prints *"your next Wizard non-attack action card … as though it were an
instant"* and then *"if **it** has an arcane damage effect, instead it
deals that much arcane damage plus 1."* They arrive as separate clauses —
the splitter breaks on the period — so they are folded in `fxParse` where
the whole card is visible, the same place and reason `optCost` pairs its
halves.

**UNPAIRED, THE AMP LEAKS ONTO A CARD THE LINE NEVER NAMED.** `amp` is a
bare number on the side meaning "the next arcane, whatever it is". Driven,
Stir's +1 amped **Sigil of Suffering** — a Runeblade *Defense Reaction*,
neither Wizard nor a non-attack action card. RESTRICTION-DROPPED, and the
fairness sweep is blind to it because that check does not model `amp`.
v2.30's arrow-buff-on-a-sword, one op further down.

**AND THE BARE OP IS STILL RIGHT FOR ITS OWN CARD.** Cindering Foresight
prints *"THE NEXT CARD you play this turn with an arcane damage effect"* —
genuinely unqualified. Two cards, one op, two printed scopes; fold only
where a grant is present.

**READ, NEVER SPENT.** `playsAsInstant` consults the held grants on every
dim and every legality check, so consuming there burns the grant on
*looking at your hand*. `takeInstantNext` spends it, once, at the play.
Same read/spend split `effCost` keeps for `costOff` (v3.32).

**SPENT WHATEVER WINDOW IT WAS PLAYED IN** — the card was your "next" one
either way, and the amp is printed about that same card. Holding it back
for a later card is stronger than printed.

**THE TAKE PRECEDES THE OPS**, because `arcane` reads `sd.amp` as it
resolves. Taken after, the grant is spent on the very card its bonus was
printed for and pays nothing.

**AN UNREADABLE TAIL REFUSES THE WHOLE CLAUSE** (v3.31, fourth member).
`attackQual` returning false means "a restriction I cannot read", not
"nothing restricts this"; collapsing them yields a grant qualified only by
`nonAtk`, which frees every non-attack action card at instant speed. **Its
drill uses synthetic text**, because no pool card prints that shape — the
same situation as `asInstantMet`'s unknown-`when`, one layer out.

### A SPEED GRANT IS A WINDOW, AND THE WINDOW PAYS THE COST (v3.36)

**14 pool records print *"as though it were an instant"* and not one was
read**, across three heroes. It is Iyslander's whole identity — both
sentences of Essence of Ice are about acting on the opponent's turn — and
finding it took reading the hero ability before the cards, which is the
Kayo method paying out for the second time.

`playsAsInstant(c, o)` is the ONE reader, pure, with the game's half
supplied by the caller, exactly as `playableFromZone` is. It answers for
TWO printed sources because they are the same question: the CARD's own
line (`fx.asInstant`) and the HERO's standing grant over a zone, which is
a build passive and cannot be read off a card at all.

**WIDENING THE WINDOW IN ONE PLACE PUT HER ON A NEGATIVE ACTION POINT.**

| | decides |
|---|---|
| `playableWhy` | whether the play is LEGAL |
| `playWindowFor` | which window it HAPPENS in — so whether an action point is charged |

Widened in the first and not the second, the play was allowed in the
instant window and then charged as an action: driven, `ap: -1`, which is
`NEGATIVE-AP` (CR 4.4.3e — points are lost, never owed) and is also the
`legal`/`reduce` agreement `fuzz.test.js` exists to hold. **`windowsNow`
is the one body both ask.**

**THE ACTION POINT THEN FOLLOWS FOR FREE.** `costsAP` charges one only in
the `action` window, so a card played through the grant is charged
nothing — the recorded ruling (user, 2026-08-10) rather than a special
case. And it could not be otherwise: a seat holds NO action point during
the opponent's turn (CR 4.4.3e takes it, CR 4.3.2 issues the next at the
start of their own action phase), so **a grant that still charged one
would be a grant nobody could ever use.**

**THE ZONE IS THE CALLER'S ANSWER**, like the wall and the incoming
attack. Her line frees blue non-attack action cards from her ARSENAL; by
the time the reader is asked, the card is just a card. A caller that says
nothing gets `"hand"`, which denies the grant — weaker than printed and
visible. A drill checks every call site names its zone.

**AN INSTANT NEEDS NO GRANT (CR 8.1.6).** The first draft of the
trainer's de-duplication asked about the grant ALONE, and so refused a
blue Instant set in the arsenal — Frost Spike, out of her own deck — with
*"is an attack"*: a lost line of play and a wrong message, out of a change
that was otherwise pure removal of a duplicate. Ask both reasons.

**WHAT REFUSES, AND WHY EACH REFUSAL IS HONEST.** Snapback's *"if you
have played another WIZARD non-attack action card this turn"* needs a
class-aware turn history; `hist` counts non-attacks (`non`) and records
no class. Reading it as the bare count grants the window off ANY
non-attack, which is stronger than the card's own text. An unknown
condition answers **FALSE** in `asInstantMet` (v3.26's rule) — and its
drill asks the function BY NAME, because the parser only emits conditions
the evaluator knows, so no card fixture can reach that default.

### THE DATABASE PRINTS BOTH WORDINGS AT ONCE (v3.36)

v3.00 said upstream expands contractions and moves under you. The sharper
form: **it prints both spellings simultaneously, today.** Ten pool clauses
say *"if it's blue"* and two say *"if it is Draconic"* — so the anchors
had drifted to match whichever they were written against, `/^it'?s blue$/`
on one line and `/^it is draconic$/` three lines below it. Either stops
dead the moment upstream levels the other way.

`it's` → `it is` is a SYNONYMS entry now, and the two anchors spelling the
contraction were retargeted. **Measured over all 788 records before and
after: zero cards moved** — which is the correct result and is also
indistinguishable from a change that never applied, so both wordings were
driven through `classifyClause` to prove the levelling actually fires.

**A RAW-CLAUSE SCAN MUST LEVEL FOR ITSELF.** `defSelf`, `asInstant` and
their neighbours scan `clauses[ci]` RAW with `/i`, not the lowercased text
`classifyClause` works on — so SYNONYMS does not reach them and every
contraction would have to be spelled twice. `asInstantCond` calls
`levelIdiom` itself. That is the drift the table exists to delete.

### SABOTAGE FOUND TWO DEFECTS IN THIS VERSION'S OWN DRILLS (v3.36)

Both are the shapes this file already names, which is the point:

- **a fixture that could not tell two gates apart.** The non-attack gate
  was drilled with Wounded Bull — a RED attack — so the BLUE gate refused
  it and dropping the non-attack gate changed nothing. The drill passed
  against a sabotaged engine. Brothers in Arms is blue AND an attack, out
  of her own deck, so only the half under test can refuse it. v3.31's
  *"pick a fixture that tells the two halves apart"*, cost a second time.
- **a source guard with no word boundary.** `/const playArsenalInstant[\s\S]*?/`
  matched `playArsenalInstantRENAMED` perfectly, so the anchor-moved
  assertion could never fire. **Sabotage the guard, not just the code** —
  and rename the thing it anchors on, which is the sabotage that finds it.

**A COMPILE CHECK SEES WHAT BRACKET BALANCE CANNOT.** `html-balance.test.js`
proves the brackets balance, and v2.27 shipped a page that was balanced
AND broken. Compiling both `text/babel` blocks with `@babel/standalone`
(`presets:["react"], sourceType:"script"`) catches a real syntax slip in
one second. It is a MANUAL pre-ship step, deliberately not a drill: the
project has no dependencies and `npm test` must stay green on a fresh
clone with no `npm install` (v3.00). Run it after any `index.html` edit.

### A PENDING IS ONE FIELD AND FOUR KINDS — WHITELIST IT (v3.35)

The table demuxed `pending` as `kind !== "boost"`, so **every other kind
rendered as a PAYMENT**. Reported from a real table on turn 1: the
split-card declaration opened a pitch sheet reading *"covered ✓"* for a
card costing **0**, and Pitch & play then sent `payConfirm`, which `legal`
refuses. **A screen whose only exit was Cancel.** `addPay` would have done
the same.

`judge.PENDING_KINDS` is the census now, and a kind with no branch in the
demux **or in the action bar** fails a drill. A blacklist is the bug: the
next kind added walks into the same fallback.

### THE DECLARED HALF DECIDES THE WINDOW (v3.35)

`types.playWindows` reads a `//` card's FRONT face — v2.39 made it, so the
whole card would stop reading as an Instant and taking a free action
point. True while the card was played as one lump, and it also meant **the
INSTANT half could never be played at instant speed**, which is a printed
line of play.

| declared | windows |
|---|---|
| nothing yet | the UNION — the card is offered in either |
| half 0 or 1 | that half's only |
| both (meld) | ACTION if either side is one (CR: empty stack, one action point) |

**v2.39's hazard is closed by the DECLARATION, not by pretending.** Burn
Up declared alone has only the action window, so `typeCostsAP` can never
be asked about it in a free one.

**"AFFORDABLE" IS A DIFFERENT QUESTION BEFORE YOU DECLARE.** The check runs
ahead of the choice and asks whether ANY half could be played; meld is
`OR` across the halves, an undeclared card is `AND`. Asking the front face
refuses a seat with no action point a card whose instant half costs none.
The two readings coincide in every state reachable today only because
`speedAllowed` opens the instant window beside the action one — a
coincidence, not a rule, so the site asks the correct reader and a drill
pins it BY NAME (v3.26's call for an unreachable default).

**A SPLIT CARD IS TURNED TO BE READ** — counter-clockwise; `+90deg` is
upside down, checked by rendering both. The frame goes landscape at the
card's real aspect the other way up and the image box is the frame's
dimensions swapped; a drift between the three crops the art.

### A SPLIT CARD IS ONE CARD WITH TWO TEXTBOXES (v3.34)

Two pool records are printed HORIZONTALLY and cut in half, and both print
the rule in reminder text:

> **Meld** *(You may play 1 or both halves of this card. Each costs 0.)*

**ONE card.** One pitch value, one defence value, one card in hand, one
card in the graveyard. What is doubled is the TEXTBOX — the CR is explicit
that a melded split card is a *single card played as a single layer* with
the properties of both sides. Dealing it as two cards would break the
55-card count, the pitch value, the wall and the census at once.

**THE ENGINE RAN BOTH HALVES, ALWAYS, ASKING NOTHING.** Burn Up // Shock
dealt **five arcane on play** and kept its action point, where the top
half is a DELAYED trigger — *"the next time an attack you control hits a
hero this turn"* — whose whole prefix was swallowed. It read `tier: part`,
so no coverage tool looked at it.

| | |
|---|---|
| which cards | `played_horizontally`, the DATABASE's flag. `//` in the type line is a RENDERING, not a fact |
| the halves | told apart by **`tt`** — the only place the boundary survives, because `ty` flattens both faces (v2.39) |
| a half's keywords | its OWN textbox. `card_keywords` lists the whole card's, and Go again is on the top half only (v2.31) |
| the declaration | asked FIRST, before the payment — melding doubles the base cost |
| the default | the LEFT half, **never both**. Defaulting to meld hands a player a textbox they never asked for |
| the action point | the DECLARED half's. Meld costs one if EITHER side is an Action |

**RESOLUTION ORDER FOR A MELD IS A STATED APPROXIMATION** — the CR gives
priority between the two sides; this runs them in printed order as one
layer. Both pool cards' halves are independent, so nothing is observable.

**AND `Meld` IS A `noop` ONLY NOW THAT THE CHOICE EXISTS** — filed earlier
it would have been the no-op blind spot at its purest.

### A COST IS SETTLED BEFORE THE CARD RESOLVES (v3.34)

Staunch Response's *"as an additional cost to play this, you MAY pay
{r}{r}{r}{r}"* cannot be a queued prompt: `openPrompt` drains after the
card has resolved, which is the wall Charge and Fusion still sit behind.
**Boost is the precedent on both boards** — pause, ask, and let the answer
ride to `execute` on the state (`_doBoost`, `_addPaid`, `_half`).

Asked only when there is a real choice (enough for BOTH costs), and the
rider's answer belongs to the PLAY rather than the card, so
`defSelf.when === "addCostPaid"` reads `opts.addPaid`.

### THREE WALLS, ONE READER — AND THE TRAINER HAD NONE (v3.34)

`defendValue` was reached from `resolveStack` alone, which is the wall the
DUMMY raises. **When the player blocked — most of the trainer — every
defensive self-buff built since v3.23 did nothing.** Sigil of Suffering
blocked for 3 on one board and 4 on the other from the same state.

What the trainer genuinely cannot answer stays honestly unmet: the dummy's
swing is the `[3,4,5]` escalation, not a card, so the conditions that ask
about the incoming CARD read false rather than being guessed.

**AND "THIS TURN" NEVER ENDED AT THE TABLE.** Five single-shot grants
(`buffNext`/`buffQ`, `gaNext`/`gaNextQ`, `costOff`) are all printed "this
turn"; the trainer cleared two of five for one seat and judge cleared
none. They expire in `beginEndPhase` now, for BOTH seats.

### A KEYWORD LINE MAY CARRY A RIDER (v3.33)

`printedKw`'s layout rule demanded the keyword be THE WHOLE LINE. The
database writes a **triggered** keyword with its rider attached:

> `Crush - When this deals 4 or more damage to a hero, …`

So `printedKw(c,"crush")` was **FALSE for all twelve crush cards**, and
the same for reprise, high tide, surge and heave — 21 answers wrong.

**THE WIDENING IS THE DASH, NOT A SUBSTRING.** The keyword must still
START the line, so *"when you boost a card"* and *"your attacks with
stealth"* — the references this predicate exists to exclude — are
untouched. Measured across the pool and every keyword before changing it:
21 answers move, all cards that genuinely carry the keyword, **none** for
boost, go again, stealth or dominate. Measure the blast radius of a
predicate change; do not reason about it.

### A REVEAL IS A COST THAT MOVES NOTHING (v3.33)

Crash and Bash reveals a card and the card **stays in the hand** — the
cost is the information. It is the one member of the optional-cost family
with **no destination**, so `to` is OMITTED rather than defaulted; filing
it to the graveyard spends a card the text never spends.

**"WITH <KEYWORD>" IS A PRINTED FIELD** once `printedKw` can answer it,
and the old refusal ("a rules-text qualifier") was honest only while
nothing could. **The keyword list is CLOSED** — widening it to any word
after "with" re-opens the hole the refusal was protecting, because a
dynamic limit would read as a keyword and be dropped.

**A {t} INSIDE A PAY-COST IS PART OF THE COST.** Magmatic Carapace's
*"you may {t} this and pay {r}"* is once per turn on a card that never
prints "Once per Turn" — a tapped permanent does not untap until CR
4.4.3d (v2.42's Scorpio-vs-Sledge). `taps` had to be added to
`buildPrompt` EXPLICITLY: a spec only carries fields it knows about
(v2.34's `arsStamp`), and a dropped one makes the tap free.

**TWO TRIGGERS, EACH OUT OF ONE BODY.** `defends` fires from
`afterDefenders` — where phantasm already lives, already taking the wall
as the CALLER's answer — and is addressed to the **defender**, because
inside a link the actor is the ATTACKER. `playAura` fires in `execute`,
and **the watcher is not the card being played**: every other trigger
there asks the resolving card about itself, while this one asks what is
WATCHING, and Magmatic Carapace is a Chest piece, so a board-only scan
finds nothing.

**AND IT DRAINS ONLY WHAT IT QUEUED.** A blanket `openPrompt` in
`afterDefenders` opened whatever else was waiting, mid-combat, and
stalled three drills at the damage step on cards printing no such
trigger. A prompt is drained by whoever queued it.

### A MINTED TOKEN WORE A LOWERCASED NAME (v3.33)

`classifyClause` works on the LOWERCASED clause and `resolveEntry`
returns the ENTRY's name by design (v2.48) — so every token the parser
minted reached the board as *"seismic surge"*, *"might"*, *"frostbite"*.
**12 token names across a dozen cards**, Kayo's Might and Iyslander's
Frostbite among them, shown to the player. v3.21's shape exactly.

`resolveEntry` answers **`dbName`** now — what the DATABASE calls the
card — and the mint uses it. `name` still means the entry's name, because
a deck list names its own cards.

**AND A HEADING IS NOT A CLAUSE.** `Choose 1;` reported unread on both
modal cards while both modes were built, like Briar's *"Essence of Earth
and Lightning"*. Filed `noop` — honest ONLY because the modes exist and
an unreadable mode is still refused (v3.12).

### THE PRINTED CARD IS THE ORACLE FOR A KEYWORD (v3.32)

Thunder Quake's entire database text is `**Heave 3**` — no reminder text
in any field. **The card has it**, and reading the printing settled the
whole build:

> *(At the beginning of your end phase, if Thunder Quake is in your hand
> and you have an empty arsenal zone, you may pay {r}{r}{r} and put
> Thunder Quake FACE UP into your arsenal. If you do, create 3 Seismic
> Surge tokens.)*

That is more precise than the ruling recorded 2026-07-25, which had heave
**replacing** the arsenal action rather than performing one and knew
nothing of the empty-arsenal gate or the face-up put. **Try the printing
before booking a question** — second time this has paid (Clash of Agility
was the first).

**BOTH NUMBERS ARE THE KEYWORD'S PARAMETER.** The cost and the token count
are each N, and Thunder Quake prints 3 for both — so no pool fixture can
tell a read number from a hardcoded one. Drill it with a synthetic.

**THE GATE IS `arsEmpty`, NOT `arsFree`** (v2.34). They coincide at
capacity 1, which is why the wrong one stays invisible.

**PITCHING FOR IT IS NOT OFFERED.** CR 4.4.3c sends the pitch zone to the
deck bottom two steps later and 4.4.3e fizzles the rest, so pitching here
spends cards for a discount that cannot be banked. What it may spend is
what it is about to lose.

**WHERE THE PLAYER IS ASKED IS A STATED APPROXIMATION.** CR 4.4.1 gives
nobody priority in the end phase, so the only place a choice can be put is
a pause the turn structure already owns — and this effect IS an arsenal
set. Offered at the arsenal step on both boards. The one observable
difference is a hand-sweep (Inertia) firing first, which already precedes
the ORDINARY arsenal set. CR 4.1.8a's trigger ordering is not modelled.

**A `noop` FOR A KEYWORD IS ONLY HONEST ONCE THE KEYWORD IS CARRIED.**
`Heave N` is filed `noop` now and would have been the blind spot exactly
if filed earlier. `tools/ledger.js` is the discriminator: heave is `live`
there, so `failstates.js` grades it against the claim, not a grep.

### THREE QUALIFIED SINGLE-SHOT GRANTS, ONE READER (v3.32)

> **SUPERSEDED BY v3.37 — there are FOUR.** `instantNextQ` joined them;
> see the section of that name above. Kept because the argument below for
> why a grant WAITS, and why `effCost` is pure, is unchanged.

| field | grants | since |
|---|---|---|
| `buffQ` | power | v2.30 |
| `gaNextQ` | go again | v3.31 |
| `costOff` | cost | v3.32 |

All three **wait** for the card the printed line names rather than being
spent by one that does not match, and all three ask `qualMatches`.
Building the third invented no vocabulary — v3.31's tail reader already
handles *"your next Guardian attack action card this turn"*.

**`effCost` IS PURE.** It is read twice and only one read takes resources
(v2.80), so the grant is spent at the **charge**, like the next-turn tax
(v3.29). **"Your NEXT" is one card per grant** — two tokens are two cards,
never {r}{r} off one.

**AND SEISMIC SURGE WAS `none` ON PURPOSE.** `selfDestruct … then X`
refuses when X has no reader, precisely so a schedule cannot be filed
`full` with its payout missing (v3.07). Building the payout is what gave
the token its clock; without one it sat on the board forever inflating
every "auras you control" count.

### THE RESTRICTION CAN COME AFTER THE SUBJECT (v3.31)

> **Target attack action card WITH COST 1 OR LESS gets +3{p}.**

Every reader of that family captured the words BEFORE "attack" and let
`[^.]*` swallow the rest, so **13 pool cards applied to any attack at
all** — Lightning Press pumped a cost-3 attack, driven and confirmed.
**All read `tier: full`**, because the clause WAS consumed; and the
fairness sweep was blind for the same reason the parser was — its
captures stopped at the same word.

Five atoms live in the tail: `action card` (`isAtkActionCard`), `with
stealth` (`printedKw`, per the 2026-07-25 ruling), `with cost N or
less/more`, `with N or less base {p}`, and the two about the PLAY —
`you play from arsenal` and `you boost`.

**A WINDOW IS NOT A RESTRICTION.** *"this turn"* and *"this combat
chain"* say how long a buff waits, never which attack it may land on.

**AN UNREADABLE TAIL REFUSES THE WHOLE CLAUSE.** `attackQual` returns
**`false`**, which is a different answer from `null` ("nothing restricts
this") — collapsing those two is how the bug shipped.

**"NON-ATTACK" CONTAINS "ATTACK."** Mage Master Boots' *"the next
non-attack action card you play this turn gets go again"* handed the
grant to the next ATTACK. That is v2.44's Reaction-contains-action trap
on the most valuable keyword in the game to get wrong. `gaNextQ` is
`gaNext`'s `buffQ`: a qualified grant that does not match is **not
spent**, it waits (v2.30). **One taker, two branches** — an attack
settles on the chain and a non-attack at the action point, so a taker in
the attack branch alone builds half the rule. Ledger 40 → 41.

**ONE SHAPE, ONE MATCHER, ONE NAMER.** The qualifier is an object, not an
array: the atoms have nowhere to live in an array, and an array carrying
extra properties is the same-name-different-meaning trap. `qualMatches`
is the one matcher and **a bare array now matches NOTHING** — every field
test passes vacuously on one, so a stale caller would silently get
"matches everything". It refuses rather than throwing, because `reduce`
is fed by JSON off a wire. `qualLabel` is the one namer; five sites had
hand-rolled `q.map(g=>g.join(" ")).join(" or ")` and every one of them
threw the moment the shape grew a field.

**A CARD PRINTING NO COST SATISFIES NO COST COMPARISON.** Equipment,
Weapons and Blocks carry `cost: null`; reading it as 0 hands every "cost
1 or less" buff to a weapon swing.

**AND A DRILL WAS PASSING BECAUSE OF THE BUG.** `reactions.test.js` used
Stains of the Redback as its *"+3, no qualifier"* fixture; the card
prints *"target attack with stealth"*, so the fixture was valid only
while the restriction was dropped. **When a fix breaks a drill, read the
fixture before reshaping the assertion.**

### A RESTRICTION IS NOT A DEBUFF (v3.30)

The other two crush riders on that schedule, and the difference is easy
to get backwards in a direction that matters:

| | carries | consumed by | printed window |
|---|---|---|---|
| a **debuff** | an amount | the FIRST thing it touches | *"their first attack during their next turn"* |
| a **restriction** | nothing | **nothing — never spent** | *"during their next action phase"* |

A debuff lasting the phase is stronger than printed; a restriction spent
on one play is weaker. **`nextTurnHas` asks by kind; `nextTurnDebuff`
sums.** Asking the summer for a restriction gives 0, and every `>= 0`
around it is a gate that gates nothing.

**CHOKESLAM CAPS, IT NEVER SUBTRACTS.** *"Can't gain {p}"* forbids
GAINING, so an attack already below its printed power (frailty,
Debilitate's own rider) must not be lifted back to it — `Math.min`, not
an assignment.

**TWO SITES, ONE RULE.** The cap is applied at declaration AND in
`linkPumps`, which re-adds every `{k:"rx"}` layer afterwards; a cap
applied once is undone by any attack reaction. Dropping either failed NO
drill until the sabotage pass said so — and the drill that covers the
second reads `linkPumps`'s **returned** total, because the pend it leaves
alone is the declaration measured a second time.

**AND THE CAP GOES LAST** of the declaration-time modifiers. Ahead of
Courage's pop or Debilitate's debuff it caps a number that is not the one
being declared; it happened to give the right answer there, which is
worse than giving the wrong one.

**CRUSH THE WEAK IS A LEGALITY, NOT A MODIFIER.** `parser.nextTurnBars`
is the one reader and both boards ask it before the card leaves the hand
— refusing after it has left costs the player a card for a play the rules
never allowed (v3.11's shape). It reads **`isAtkActionCard`, never
`isAttack`**: the latter tests `tt`, and **"Reaction" contains
"action"**, so an attack REACTION would be barred by a card that never
names one. The threshold and the BASE power are both the card's own
numbers.

### PREVENTED IS NOT DEALT, AND THE CREDIT MOVES WITH IT (v3.28)

**RULING (user, 2026-08-22): Sigil of Suffering's own arcane satisfies its
own condition — "as long as it's not prevented."**

`hist.arc`, the field behind *"if you've dealt arcane damage this turn"*,
was incremented at the CALL SITE before `arcaneHit` ran, so a point turned
entirely aside by a shield, a ward or a barrier still counted as dealt.
It is credited inside `arcaneHit`, where the damage lands, and a fully
prevented hit now credits nothing (CR 7.5.5).

**ONE INSTANCE PER SOURCE, never per point.** Three Runechants are three
threats a hero may answer three times; points and instances coincide only
while a token deals exactly 1.

**THE DEFERRED PATH CREDITS THE DEALER.** When the threatened hero holds a
barrier the damage is not applied — it rides out on the soak answer as
`arcTaken`, and that answer is given by the side being HIT
(`promptConfirm` borrows their seat), so the actor there is the victim.
The dealing seat rides on the spec as `by` and is passed through
`buildPrompt` explicitly — a spec only carries fields it knows about
(`arsStamp`, v2.34).

**SABOTAGE IS THE ONLY REASON THAT HALF EXISTS.** On the immediate path
the dealer IS the actor, so swapping the lookup for `actMut` failed
nothing at all. A drill that cannot tell two things apart has not tested
either.

**AND A SOURCE SLICE ROTS WHERE A RULE MOVES.** Three drills grepped the
pop block for this credit — written when `execute` was unreachable inside
the React component. The credit has now left that block entirely, for the
second time (v3.22, v3.28). They are driven now.

### A SOURCE GUARD CANNOT SEE A WALL THAT STOPPED COUNTING (v3.27)

Unity asks *"does a card from hand defend alongside me"*, so both walls
count their hand defenders BEFORE either loop starts — judge loops gear
first, and a running total reads zero for every piece.

The guard asserted the count is **declared before it is used**. Replacing
either count with a literal `0` still declares it before use, so the guard
passed on a wall that had stopped counting. **Both walls are driven now**,
with a real block: judge's through `reduce`, the trainer's through
`resolveStack`, which judge never calls — a drill on one board says
nothing about the other. The DECLARATION is constructed in both, and that
is legitimate: which cards defend is the caller's answer either way. What
is measured is what the wall makes of them.

**AT-REST vs WALL-TIME is the boundary for this family.** A condition true
only while blocking (Unity, Blade Beckoner, Wax On) has no at-rest number
to display, so building it at the wall alone is complete. A condition true
sitting on the board — Basalt Boots' Seismic Surge token, Mournful
Casket's graveyard — would put a number on screen that disagrees with the
number that blocked. Those wait for a display pass; the split is not
laziness, it is which half of the sev-2 category you land in.

### A DEFENCE CONDITION IS ANSWERED FROM THREE DIFFERENT PLACES (v3.26)

`fx.defSelf` carries a CONDITION, not a flag, and `defSelfMet` answers it:

| `when` | answered from |
|---|---|
| `weaponAttack` | the INCOMING attack — the caller's, nothing else knows |
| `arcDealt` | the defending side's own turn history |
| `atkActionCostLe` | the incoming attack CARD — its type and its cost |

**AN UNKNOWN `when` RETURNS FALSE.** A condition added to the parser and
forgotten in the evaluator leaves the card at its printed value. Weaker
than printed and visible; the other direction grants a buff nobody built.
Its drill asks `defSelfMet` DIRECTLY, because no card fixture can reach
that default — the parser only emits the three known values, so
`if(self && …)` short-circuits and a sabotage changes nothing.

**PICK A FIXTURE THAT TELLS THE TWO HALVES APART.** Testing Wax On's
*"attack action card"* against a WEAPON proves nothing: a weapon carries
neither Action nor Attack, so dropping either half of the test still
excludes it. A **non-attack action card** is the shape that bites.

### A DEFENCE REACTION IS PLAYED, NOT DECLARED — AND IT STILL BLOCKS (v3.25)

**Every defence reaction in the pool blocked for zero at the table** — 15
cards, 39 copies, 11 of 15 heroes. `blockRx` has been a side field since
v2.14 and cleared in judge's `strike` since v2.46, and was never WRITTEN
or READ there. The card resolved its text, reached the graveyard, and the
number printed on it was discarded.

The trainer always summed it (`drx`). **One board had the rule and the
other did not** — v3.17's shape, and the reason that entry says a comment
is not a mechanism. Here the *field* and the *clear* both existed, which
made it look wired.

**DRIVEN BEFORE IT WAS BELIEVED.** Sigil of Suffering prints 3: played
into a 6-power attack it dealt its 1 arcane and the defender still took
6. The OPS were never the broken half, and both are pinned together now
so a later fix cannot trade one for the other.

**No tool could see it.** `journey.test.js` proves a defence reaction is
never DECLARED (CR 8.1.3a) — the other half of the rule — and nothing
asked whether a PLAYED one did anything. Coverage reads them `full`
because the text resolves; the fairness sweep is one-sided toward
too-strong and this is as weak as a card gets.

**The record is `judge.js`'s, the number is `defendValue`'s.** Whether a
card is defending is a question about the combat structure each board
owns (`effects.js` is phase-free on purpose); what it is WORTH is card
semantics. Only the defender's card, only against a live attack, and the
entry clears in `strike` with the rest of the wall — a leftover defends
the next chain link for free, which is v2.46's bug in a third zone.

### THE CONDITION CAN BELONG TO THE ATTACK, NOT THE CARD (v3.24)

The four Blade Beckoner pieces print *"this gets +1{d} while defending a
weapon attack"*, all read `tier: full`, and all four blocked for their
printed number — both walls summed `gearDef(piece)` and nothing else. The
audit number did not move this version; **what changed is that it is
true.**

*"While defending a weapon attack"* cannot be answered from the piece, so
`defendValue` takes it from the CALLER — the same split `heroHit` and the
wall itself keep. **Absent, the buff does not apply**: a caller that
forgets to say what it defends gets the printed value. Weaker than
printed and visible; the other direction is a wall that quietly stops
more than the cards grant.

**The wear stays `gearDef`'s** — it owns Guardwell, Temper, battleworn and
destruction, and re-deriving any of it inside `defendValue` is a second
copy of the wear rules. **A destroyed piece gains nothing**, because
`gearDef` answers 0 and the buff would otherwise lift it back to 1.
Found by DRIVING it.

**AND THE GUARD I HAD JUST WRITTEN LET IT THROUGH.** Removing
`weaponAttack` from judge's gear wall failed NO drill, because v3.23's
guard matched the CALL (`E.defendValue(sd, piece`) and a dropped third
argument still matches perfectly. Every call site is checked for saying
what it defends now, with the DEFINITION excluded from the scan — it
matches the same text and has no arguments. **Sabotage the guard, not
just the code**, and re-sabotage after you widen it.

### A DEFENDER IS WORTH ITS PRINTED NUMBER PLUS WHAT MODIFIES IT (v3.23)

Both walls summed `c.def || 0`, so a card whose defence changes while it
defends blocked for the wrong value **on both boards**. Briar's
Embodiment of Earth — *"non-attack action cards you control get +1{d}
while defending"* — sat on the board doing nothing.

**`effects.defendValue(defSide, card)` is the one body.** The WALL stays
the caller's (the trainer holds defenders on the hand, judge on
`blockH`), because that split is deliberate; what a single card is WORTH
is card semantics and belongs in one place, or the two boards disagree
about a number.

**THE SUBJECT IS READ OFF `ty`.** An attack action card carries Action
AND Attack, so excluding Attack is what makes this *non-attack* action
cards; a Defense Reaction carries no Action at all and is correctly left
out. *"Reaction" contains the substring "action"* — a loose `tt` test
hands a defence reaction a buff its text never granted.

**23 MORE POOL CARDS PRINT A DEFENSIVE SELF-BUFF AND NONE OF THEM IS
APPLIED** — Blade Beckoner ×4, Wax On ×3, Sigil of Suffering ×3, Big Blue
Sky, Basalt Boots, Mournful Casket, the two Unity pieces, Rally, Staunch.
**Most read `tier: full`**: the clause is consumed, so coverage counts it,
and the buff simply never reaches a wall. Every one is WEAKER than
printed, so the one-sided fairness sweep cannot see them either.

They are deliberately **not built yet**. `defendValue` is where they go,
so each is a reader rather than new machinery — but Blade Beckoner is
EQUIPMENT, and equipment defence flows through `gearDef`, which the UI
and the advisor also read. Buffing at the wall alone makes the number on
screen disagree with the number that blocked, which is the sev-2 category
the player TRUSTS. **Half-building it is worse than the honest gap.**

### ONE TRIGGER, FOUR TOKENS, AND A NAME MATCH THAT HID THREE (v3.22)

Four pool tokens print *"when you play an attack action card[ or activate
a weapon attack], destroy this and X"*. **Runechant was built by NAME**
(`isRunechantEntry` plus a hardcoded pop) and the other three — Courage,
Quicken, Briar's Embodiment of Lightning — read `tier: none` and did
nothing. Building one would have left the same bug twice.

`fx.atkTrigger = {weaponToo, ops}` is the one reader; the pop is one site
and dispatches on the parsed payload.

**THE WEAPON HALF IS PART OF THE TRIGGER.** Three say *"or activate a
weapon attack"* and the Embodiment does not. Dropping it makes Briar's
token stronger than printed, so it is carried and checked — driven, the
Embodiment stays on the board through a weapon swing.

**THE POP MOVED BEFORE `pend`**, because two payloads MODIFY THE ATTACK
and after `pend` the total is already in the link and its label.
Runechant's arcane body was **moved, not rewritten** — per-source loop,
`hist.arc` credit, win check all intact.

**THE FIRING SET IS CAPTURED BEFORE THE CARD ACTS**, which is v2.23's rule
generalised. Load-bearing, not theoretical: Viserai's rite mints INSIDE
`execute` before the pop site, so the new token is on the board when the
pop runs and survives only because the set was captured by uid.

**A CACHED CARD FACT IS THE THING TO DELETE.** `bAct(n).runeDmg` is
parsed off the Runechant record by a second regex at build time — v3.07's
`arcShield`/`lifeLock` shape exactly. The pop asks each token's own
printed line instead. Its drill was rewritten to pin the property harder:
seat 1's tokens print THREE and seat 0 holds a decoy printing ONE.

**AND A TOKEN WITH NO TEXT NOW DOES NOTHING** — the golden rule working,
not a regression. Nothing can create one without the real database record
to copy, so this cannot happen outside a fixture.

### A ONE-SIDED LEDGER NEVER ASKS ABOUT WHAT IT OMITS (v3.21)

`tools/audit.js`'s `HERO_STATICS` decides whether a hero clause reports as
recognised; `build.js` decides whether the passive EXISTS. The drill that
compares them walks `HERO_STATICS` and asks the build about each entry —
so **a passive with no ledger entry is never asked about at all.** It is
absent from the census rather than failing it.

That is how Kayo's three clauses reported *"unrecognized by any ability
reader"* for eleven versions AFTER they were built, and Briar's two
repeated it exactly: the ability worked, every drill was green, and the
audit and the sweep both still called the hero unread. **Under-reporting
is the safe direction only while somebody is looking.**

The reverse check exists now — every build passive has a ledger entry —
and it is the same lesson as `journey.test.js`: **when you write a census,
write the other direction too.** A hero ability is finished when the
clause is BUILT *and* the ledger has been told.

**A named ability line is a HEADING, not a clause.** Briar's *"Essence of
Earth and Lightning"* and Iyslander's *"Essence of Ice"* both report
unread and neither is work — the audit splits on newlines and a bold
ability name looks like a sentence. Recorded so nobody chases it.

### BRIAR'S TOKENS ARE HER ENGINE, AND NEITHER SITE NAMES ONE (v3.21)

Both clauses of her hero ability mint a token, so the Embodiments are the
deck rather than decoration — the "find the hero's ONE mechanic first"
exercise answered by her printed text before any code.

**The token's NAME is read off her line and carried on the build**, which
is why `PASSIVE_TYPE` grew a `string`. Storing a boolean would move
"Embodiment of Earth" into `effects.js`, and that is inventing card text
one level up — the same reason `atkPowOffChain` is a number. The mint
sites name no token at all.

**AND IT IS CAPTURED WITH ITS PRINTED CAPITALISATION.** Every other
recogniser reads the lowercased hero text, and `resolveEntry` returns the
ENTRY's name rather than the database record's — so a lowercased capture
rides onto the board and deals the player a card called *"embodiment of
lightning"*. The suite was green; **driving it is what showed it.**

Earth's three gates are each a way to be wrong: an attack **action card**
(a weapon swing is not one), that **deals damage** (CR 7.5.5 — prevented
damage is not a hit), to an opposing **HERO**. That last one is the
CALLER's answer, like the wall: judge routes by CR 1.4.5 attack-target
and the trainer wires no ally targeting, so a body that guessed inside
`linkPayload` would be right on one board and wrong on the other. The
latch sits in the shared body, so both boards have it.

Lightning fires on **exactly the second** non-attack. A `>= 2` test mints
on every one after the first, which is stronger than printed.

### THE FIXTURE AND THE PHONE MUST AGREE ON WHAT A CARD IS (v3.21)

`data/pool.json` is what every tool and every drill reads; the browser
reads the live database. They therefore need the SAME rule for what to
keep, and for tokens they had two:

| | kept a token when |
|---|---|
| `index.html` (the phone) | the record's **TYPE** says Token |
| `tools/pin-pool.js` (the fixture) | a **NAME** it scraped out of card text matched |

The scrape required every word of the name to be capitalised, so Briar's
*"create an Embodiment of Earth token"* captured **`Earth`** — a name no
card has. It added it, matched nothing, and said nothing. **A scan aimed
at the wrong SHAPE passes by finding nothing**, the same family as the
`makeEffects` guard that excluded the only call form anyone writes.

So the phone could mint both of Briar's Embodiments while every Node tool
and all 1204 drills were blind to them — **the fixture and production
reasoning about different pools, each internally consistent.** That is
`mapDbCard`'s drift hazard one layer down, and it is why the fix is not
to widen the regex but to **keep a token by its TYPE, the way the loader
does**: one rule for what a token is, and no way for a name's spelling to
decide whether a card exists. It costs 24 records on 764.

The guard is in `test/loader.test.js` and it is the offline half:
**every token name the pool's own text can create must RESOLVE in the
pool.** It asserts the scan count too, because a scan that stops matching
returns an empty set and an empty set satisfies "all of them resolve"
perfectly. Its live-wire sibling compares against `liveDbPath()`, never
`cardDbPath()` — that returns the POOL when one exists, so the first draft
compared the pool with itself and passed by construction.

### Fail states — how cards go WRONG at the table (v2.21)

```
node tools/failstates.js     # ranked report
npm run sweep                # feeds section 4 of SWEEP.md + tools/sweep.html
```

The audit answers a **coverage** question: how much of this card's text does the
parser read? That is right for building the parser and wrong for judging a game.
A card can be 90% read and still hand a player a win they did not earn.
`tools/failstates.js` asks the judge's question instead — *if this card is played
tonight, what happens that should not?* — and ranks by damage to a game judged at
pro-tour standards, which is a **different order** from "most unread text":

| sev | category | why it ranks there |
|---|---|---|
| 3 | illegal play allowed · drawback skipped · **keyword filed as no-op but is a drawback** | the player wins games they should lose; the sim teaches wrong play |
| 2 | displayed total is wrong · no schedule to fire on | insidious — the player *trusts* the number on screen |
| 1 | ability inert (cost not modelled) · choice never offered · earned value denied | honest and visible; they can see the card did nothing |
| 0 | inert | does nothing, looks like it does nothing |

**"Ability inert" is NOT a free lunch and must not be reported as one.** v2.04
deliberately made unpayable costs inert rather than free, and "If you do, …" is
intentionally unread for the same reason. Those cards are listed because the `pay`
prompt variant now exists to build them, not because they are broken.

#### THE MENTION COUNT IS GRADED AGAINST THE LEDGER, NOT A GREP (v3.00)

`failstates.js` decides how bad a no-op keyword is partly by counting the
keyword's mentions in the source — and it counted them **in `index.html`
alone**, which is a file the card semantics left in **v2.53**. Measured with
the tool's own regex: phantasm **2** mentions there and **11** across the
engine, watery grave 2 and 13, suspense 2 and 11. All three sat under the
≥3 threshold, so **all 16 UNFAIR entries were one scan aimed at the wrong
file**. A source scan aimed at the wrong file *passes* by finding nothing;
this one *failed* by finding nothing, which is the same defect with the
opposite sign.

Repointing it alone would have been worse than leaving it — the count would
then have cleared the whole block, including two keywords nobody built. So:

- **the LEDGER outranks the grep.** `tools/ledger.js` records what this
  project claims to have BUILT. A keyword marked `pending` is never
  "likely handled", however often the source says its name — suspense has
  11 mentions and every one of them is in the parser.
- **a DRAWBACK is held to a higher bar than an upside.** `partial` counts as
  built for meaning and never for a drawback: half a keyword is fine for a
  bonus and is exactly the wrong shape for a penalty. Watery grave was
  recorded `live` when only its upside is — Gravy Bones replays allies out
  of the graveyard and **nothing turns a dead ally face-down**, which is the
  entire reason its ruling exists.

UNFAIR went 16 → 11 when the tool stopped reading the wrong file, and
11 → 0 when the two keywords that actually remained were built (see Phase
B in `FINISH.md`). The four phantasm cards left first, because they were
fixed rather than reclassified. **`npm run sweep` kept reporting 1 until
v4.25**, because it was still passing its OWN copy of that scan into this
grading function — the same defect, in the other consumer.

> **THIS PARAGRAPH SAID "UNFAIR IS 0 AS OF v3.01" FOR NINETEEN VERSIONS
> AND IT WAS NOT (v3.77).** Measured across every commit that touched
> `SWEEP.md`: it read **17** until v3.21 and has read **1** every version
> since. The keyword work really did land; what the sentence missed is
> that the tool's inputs kept moving under it — `analyzeHero` learned to
> read hero riders, and a hero clause is graded like any other text.
>
> The standing entry was **Lyath Goldmane's halving static** — *"the base
> {p} and {d} of cards you control are halved, rounded up"* — a real
> unbuilt DRAWBACK, so he played strictly better than printed. **BUILT AT
> v3.78.**
>
> **AND IT STILL READ 1, FOR FOUR MORE VERSIONS, AND THAT ONE WAS THE
> TOOL (v4.25).** The standing entry became Boom Grenade's **crank** —
> built and drilled at v4.24 with 15 drills of its own — because
> `tools/sweep.js` kept its own copy of the source-mention scan, still
> reading `index.html` alone, and passed it into `FS.failStates`. Two
> scans, one grading function, two verdicts on the same card. **UNFAIR is
> 0 now, for the first time the tool has been able to say so**; see "ONE
> SCAN, TWO CONSUMERS" above.
>
> **A doc claim is a test with no assertion** (v3.41), third time — and
> a REPORT is a test with no assertion too, until somebody checks which
> scan produced it. Sweep the sentences that state a count the way you
> sweep the pool: take each one, and go and re-derive it. *(Re-derived at
> v4.25; the honest way to keep it true is to re-run `npm run sweep`
> rather than to trust this sentence.)*

#### A NOOP CAN CLAIM A WHOLE FAMILY (v3.16)

The blind spot below is about ONE keyword filed wrongly. The worse shape
is a noop **anchored to a prefix**, whose text asserts a payload:

> `/^crush\s*[-—]\s*when this deals \d+ or more damage to a hero/`
> → *"the keyword system forces a card from their hand onto their deck"*

That is Boulder Drop's rider, and it is true of **no other card**. Eleven
more pool cards print a different payload behind the same prefix — a
-1{d} counter, an arsenal destroyed, a discard, a next-turn tax — and the
trigger site pushed a card from hand to deck for all of them. **Not
unbuilt: SUBSTITUTED**, and all twelve read `tier: full`.

**A noop must describe the clause in front of it, never a sibling.** If
the reason names a payload, anchor the pattern to that payload. The
threshold is the card's printed number too — `crush.n`, not a literal 4.

Seven riders are read on their own terms now; the five reaching into the
opponent's NEXT TURN refuse, because no such schedule exists. Coverage
went **315 → 308 full**, which is the number improving.

#### THE NO-OP BLIND SPOT — the most dangerous thing this found

The audit files a clause as `noop` to mean "parsed, and genuinely does nothing on
its own" — correct for stealth, mark and the crowd's boo, where the ruling says so
in as many words. But **a keyword filed as `noop` that actually has rules meaning
is invisible to every coverage tool**, because `noop` counts as accounted for:

```
Spears of Surreality   tier = FULL   kw = [Phantasm, Go again]
Barnacle               tier = FULL   kw = [Watery Grave]
```

Both report as **fully scripted** with their entire mechanic ignored. Phantasm
destroys an attack blocked by a 6+ power card; watery grave turns a dead ally
face-down *specifically so it cannot be replayed infinitely*.

**ALL THREE ARE BUILT AS OF v3.01, and none was a mis-filing.** Phantasm
worked in the trainer and did nothing at the table — the keyword was
carried, on one board, which no coverage tool and no keyword ledger can
express. Watery grave's upside was live and its drawback was not, so six
allies were an infinite loop. Suspense fired its payload on PLAY, so a
printed delay was being paid as a bonus. **A `noop` keyword is still the
place to look first**: the blind spot is real, and it is the only one of
these three shapes a keyword ledger can catch on its own.

The honest test is the ruling's own words: where a ruling says a keyword "does
nothing on its own", `noop` is right; where it describes real behaviour, `noop` is
a mis-filing. **A coverage audit can never surface this. Don't trust `tier: full`
on a card whose keywords are noops.**

### The sweep — the axes the stack never looked at

```
npm run sweep            # ranked summary + SWEEP.md + tools/sweep.html
npm run sweep --html     # regenerate the station only
```

**The card stack is empty as of 2026-07-26** — 119 rulings, 0 open. That does
not mean the pool is understood, because `stack.js` only ever charged *pool
cards*. `tools/sweep.js` covers the three axes it never touched:

1. **Hero abilities** — 13 of 15 heroes have unread ability clauses, **32 in
   total**. The stack never charged a hero, so none of this was ever asked.
2. **Tokens** — of 17, five have unread text and are barely named in the
   trainer (`Confidence`, `Fealty`, `Flurry`, `Graphene Chelicera`, `Courage`).
   Five more are unread but *named* often (`Runechant`, `Frostbite`,
   `Bloodrot Pox`, `Frailty`, `Seismic Surge`).
3. **Ruled but not built** — 147 cards carry a ruling and still do not resolve
   in full (35 read nothing, 112 partial). Understood ≠ built, and that
   distance is invisible in the stack once every card is answered.

**The mention count is a signal, not a verdict.** A high count is *consistent*
with dedicated handling — runechant and frostbite really do have counters — but
it is not proof: "Seismic Surge" appears only inside a refusal message. Only
`zero mentions + unread text` reliably means absent. The tool reports the
number and lets you judge; it must not assert design intent from a grep.

Notes autosave to localStorage and export to **`tools/sweep-notes.json`** —
deliberately a *different file* from `rulings.json`, because a note here is an
engineering observation rather than a rules ruling, and nothing the sweep does
can put the 119 rulings at risk. Its export merges from the whole prior file,
same discipline as the review station.

**The export can no longer lose a ruling.** It used to build the download from
the OPEN entries only — answered slugs aren't in that list, so a re-export dropped
every previously-answered ruling (37 of them, once). The page now embeds the whole
prior file and the export starts from a copy of it. If a partial export ever turns
up again, **merge, don't replace**.

**`tools/followups.json` closes the loop the other way.** When a ruling exists but
building from it hits a specific wall, add the slug there with three fields — what
got built, where it stuck, and the narrow question. That entry comes BACK into the
stack flagged *needs detail*, and the review station shows the question in a red
callout above the cards with the prior ruling underneath, so the narrow thing gets
asked instead of the broad one. Delete the slug once the answer lands. Before adding
one, try to answer it from the data: card **images** carry reminder text that
`functional_text` does not — reading Clash of Agility's printing settled the
clash-comparison question without asking.

**Tokens resolve, they are never asked about.** A token is a card, so all 17 the
pool references are looked up in the database and their own text is printed under
every card that creates one (CLI dossier, `STACK.md` and the review station share
one registry, so they cannot disagree). The token question is therefore not "what
does it do" but "how should the engine carry it".
Answers autosave to `localStorage` and never leave the page until **Export JSON**,
which downloads a drop-in `tools/rulings.json`. `Ctrl`+`Enter` saves and advances.
Regenerate it after any audit — it is a build artifact, not a source file.
`tools/stack.js` reads the audit and charges every unscripted card to the
**mechanic** that blocks it — an unsettled keyword, else a concept probe over
its unread text — so one human ruling unblocks a whole list of cards rather
than one. A mechanic is in the stack precisely because neither the card text
nor the card database defines it: the database carries no reminder text for
any of them, so guessing the semantics would break the golden rule at the
keyword level. Answer one, then teach the parser and re-run the audit.

6b2. **SCENES** (`npm run scenes`) after any card or rules change — it is
   in `npm test` as drills and in CI, but run the REPORT when you want the
   per-hero answer. It is the only tool here that asks whether a reading
   was OBEYED rather than made; see "DOES THE CARD *DO* WHAT IT PRINTS?".
6b3. **ANCHORS** (`npm run anchors`) after any PARSER change — the only
   tool here that asks about the READER rather than the card. A new anchor
   that never fires, or an existing one the pool has started to reach, both
   show up as a move in its pinned set; `test/anchors.test.js` runs it, so
   `npm test` carries the claim and the report is for reading the leads.
6b4. **UNANCHORED** (`npm run unanchored`) after any PARSER change: every
   pool clause that reads `run`, and whether the match that produced it
   covered the sentence. A leftover is a LEAD; `test/unanchored.test.js`
   pins the set by family, with the reason each is accounted for. Ten live
   defects came from this one question (v4.82 to v4.84).
6c. **PLAY IT** (`npm run play`) after any rules change — 210 self-play
   games in about 20 seconds. **A WIN COUNT IS ONE SAMPLE**: the ladder is
   reproducible and not repeatable, and a hero moves by a median of 6 on an
   unchanged engine, so run `npm run play '' '' 3` on BOTH sides before
   calling any balance move real (v4.40).
   Read refusals / violations / **stalls**;
   see "PLAY THE GAME" below. It found a bug 1488 drills had not.
   **`npm run cup`** is the same instrument as a BRACKET with a fourth
   judge on the WARN band — 286 games in about 20 seconds, and it is what
   found v4.39. Use it when you want a decisive answer about a MATCHUP;
   the ladder is still the better evidence about a hero.
   **`npm run eight`** is the third hat: eight entrants, Bo1, seven ties
   printed LINE BY LINE with two derived commentators and all four judges.
   It is evidence about nothing (a Bo1 is a variance test and the report
   says so) and it is the only instrument here that makes a game legible
   enough to read — which is what found v4.46's four defects, three of
   them invisible to every other tool in this list.
Always, regardless of what the tests say:
7. **On a real phone.** Type checking and drills verify the parser is
   correct, not that the feature is fun or legible — validate on-device
   per the roadmap's loop (play → record → extract frames → fix) before
   calling anything shipped.

### Drill gotcha
`fxParse` memoizes on `name|pitch`. Test cards **must have unique `name` fields**
or results silently collide in the cache and produce misleading passes.

### THE DRILLS RUN ON THE REAL CONTEXT (v2.80) — `test/helpers/judged.js`

**A drill file must not build its own effects context.** `effects.js` is
the one copy of the card semantics and `judge.effectsFor` is the one
context a player's cards run in; a hand-rolled `ctx()` literal is the
no-mirror rule broken in the drills instead of in the engine, and it had
already drifted in every direction at once:

| stub | what it meant |
|---|---|
| `dummyDefence`, `built` | dead keys — out of `CTX_KEYS` since v2.73 / v2.77 |
| `mkRune: s => s` | a runechant was never minted |
| `openPrompt: s => s` | a prompt never opened |
| `winCheck: s => s` | nobody ever won |
| `had6ThisTurn: () => false` | a CONSTANT for the condition half of Kayo's deck turns on |
| `bAct` and `bFoe` returning ONE build | no drill could tell the two seats apart |

Use `test/helpers/judged.js`: `state(a, b, o)` builds a judge-shaped game
over `makeSide`'s shape, `runOps`/`execute`/`fx` go through
`judge.withEffects`, and `db()` registers the database with
`judge.setDb`. **The build goes on `g.builds`**, where `bAct` reads it —
a build handed to a context is seat-agnostic by construction and cannot
express "his hero ability, not theirs".

Three files may still hand-roll, because in each the context IS the
subject: `effects.test.js` (must pass an INCOMPLETE one to prove
`makeEffects` refuses it), `merge.test.js` (the clone property),
`mirror.test.js` (Battle's context, not judge's). `test/sync.test.js`
pins that list and fails any other file.

**AN EXPLICIT `undefined` IS DROPPED, not assigned.** `Object.assign`
copies a key whose value is undefined, so one optional field threaded
through a caller (`{hist: o.hist}` where the caller passed nothing)
deletes `freshHist()` and the first `hist.atkNames` read throws from
inside a reducer whose contract is that it never throws.

**Three things this found, none of which a card-level tool can see:**

1. **`effCost` is READ TWICE and the reads are different questions.**
   `execute` charges the cost; `doPlay` asks whether the seat can AFFORD
   it, and only that second read decides whether a payment opens.
   Replacing `doPlay`'s `effCost` with the printed cost left every drill
   in the project green.
2. **Judge's wall had NO drill.** `resolveStack` is the TRAINER's path —
   judge does not call it, because the body was split so each caller
   keeps its own wall and its own CR 1.4.5 routing between `linkPumps`
   and `linkPayload`. All 14 dorinthea drills measured the half of the
   engine the table does not use.
3. **A FABRICATED `pend` IS THE ANSWER, NOT THE QUESTION.** `total` was
   supplied by the fixture, so "an attack blocked to nothing does not
   refresh" was asserted by writing 0 into the link rather than by
   anyone blocking, and "it hit, so go again was granted" was asserted
   about a hit the drill had arranged.

**And the guard's own defect, found by sabotaging it.** It was written
`[^.\w]makeEffects\(` — the idiom borrowed from the bare-name guard
beside it, where excluding a property access is right — which **excluded
every call it existed to catch**, since the only form anyone writes is
`E.makeEffects(…)`. A source guard aimed at the wrong SHAPE passes by
finding nothing, exactly as one aimed at the wrong file does. Same
family as `html-balance.test.js`'s pre-neutralize list and the actor
ledger's prose false-positives: **sabotage the guard, not just the
code.**

---

## Wiring a ruling to a prompt (v2.17)

A quarter of the recorded rulings describe the same shape: *stop, show a side
something, let them choose.* `engine/prompts.js` is that machinery, and it is
**data, not code** — a ruling becomes a spec object, never a new branch per card.
That is the golden rule applied one level up: the parser reads the card's text,
the spec describes the choice, and nobody special-cases a card by name.

**Queue, never open inline.** The action has to finish resolving first:

```js
n.promptQ = [...(n.promptQ||[]), {tag:"pick", src:card.name, zone:"grave",
                                  to:"hand", filter:{type:"attack"}, min:1, max:1}];
```

`openPrompt` drains the queue at the tail of `execute` / `resolveStack`. If a
spec has nothing to ask — empty zone, fewer than two modes — `buildPrompt`
returns `null` and it politely skips itself instead of showing an empty sheet.

### The six variants

| tag | what it asks | spec fields | unlocks |
|---|---|---|---|
| `opt` | reorder the top N of a deck | `n` | opt (already live) |
| `pick` | choose cards from a zone | `zone`, `to`, `filter`, `min`, `max` | retrieve, reload, graveyard picks, fusion reveals, Arcane Twining |
| `pick` + `filters` | choose ONE CARD MATCHING EACH of several printed targets | `filters` (a LIST; the bounds come off its length) | Crown of Dichotomy (v4.59) |
| `modal` | choose one printed mode | `options:[{label,ops}]` | Pummel, meld |
| `modal` + `optional` | …or refuse it — and with **ONE** mode that is a costless *"you may"* | `options` of length 1 | Wreck Havoc (v4.62) |
| `pay` | pay a cost, or decline | `cost`, `avail`, `ops` | Look Tuff, Cold Snap, crank, heave, and the whole "If you do, …" family |
| `reveal` | information both players see | `cards` or `zone`+`n` | Ravenous Rabble, Knucklehead, intimidate's random pick |
| `alloc` | **apportion** N counters over M permanents | `cards`, `n`, `filter`, `ctrStamp` | Glisten (v4.44) |

**`alloc`'s SELECTION IS A MULTISET, and that is the whole difference.**
Every other sheet's `sel` is a set of indices and `promptToggleSel` is its
own inverse; a distribution's second tap on one permanent places a SECOND
counter, so the undo is its own operation (`promptTakeBack`) and — at the
table, where the sheet is sequenced state — its own ACTION. `min` is 0
because *"up to N"* permits zero, so confirming with nothing placed is a
complete ANSWER rather than a decline, and `applyPrompt` returns
`{card, put}` records as DATA: `put` is what LANDED and `spec.n` is the
BUDGET, which is why they are not the same name (`KNOWN_COLLISIONS`' rule,
one object over). A single candidate never reaches it — `ctrPut`'s fast
path places the lot, because a sheet offering one forced choice is a tap
that teaches nothing (v3.55).

`min:0` makes a `pick` optional and adds a **Choose none** button, and
`optional: true` does the same for a `modal` — a printed *"you may A or B"*
that must be refusable. **AND IT LOWERS THE FLOOR TO ONE MODE** (v4.62): two
is right for a MANDATORY modal, because a forced choice among one is a tap
that teaches nothing (v3.55), and exactly wrong for an optional one, where
the alternative is not a second mode but declining — so a costless
*"you may X"* is one mode plus Decline, which is what a `pick` with `min: 0`
over a single candidate already is. **THE FIELD IS NOT THE CONTROL, AND FOR FOUR DOZEN
VERSIONS IT WAS ALL THERE WAS** (v4.61): every layer honoured `optional` and
the shared sheet rendered no button, so the four pool records that print one
were spent every time. When you add a field that makes an answer legal, go
and check the sheet can SEND it — `test/promptctl.test.js` is the standing
census. `to` is the destination zone and accepts `deckTop` / `deckBottom` as
well as the named zones; omit it and the pick is a reveal that moves nothing.

**`target` IS A SEVENTH TAG AND IS NOT IN THAT TABLE** — it is documented
under "Attack targets (CR 1.4.5)" below, because it is the one variant whose
candidates the CALLER supplies and whose choice is MANDATORY.

**AND THERE IS AN EIGHTH — `soak`, WHICH WAS IN NEITHER LIST (v4.54).** The
paid arcane-barrier sheet is a `buildPrompt` branch and an `applyPrompt`
branch, and this section has said "the six variants" throughout, so the count
was a **sentence that stated a count** (v4.17) with nothing re-deriving it —
found while rewriting `ARCHITECTURE.md`, which had quoted it. **When it
arrived is not derivable from this tree**: `git log -S` answers one squashed
import commit for every path in `engine/`, which is worth knowing before
citing a version from history rather than from `CHANGELOG.md`.

It is the one variant whose `avail` is computed at BUILD time rather than
carried from the queue — three Runechants queue three soaks off one attack and
answering the first one PITCHES, so a figure worked out when the spec was
queued is already wrong by the second sheet, and wrong in the direction that
offers a barrier the hero can no longer reach. **Ask the file rather than this
table:**

```sh
grep -o 'spec\.tag === "[a-z]*"' engine/prompts.js | sort -u
```

### Two rules that keep it honest

**Prompts are addressed to a SIDE.** `spec.side` is 0 (you) or 1 (the opponent) —
the same indices `engine/sides.js` and the pregame throw use. Cold Snap's ruling
has the *opponent* choosing whether to pay; intimidate shows the opponent's hand.
The sheet shows an "opponent's call" badge whenever `side !== 0`, which in
multiplayer is the difference between "your call" and "waiting on them".

**The module runs no effects and touches no resources.** `applyPrompt` returns
`{game, msgs, ops, pay}` — the trainer logs `msgs`, feeds `ops` to `runOps` and
charges `pay`. This is what keeps an unpaid optional cost from firing its payload,
which is exactly the bug v2.04 fixed; there is a drill named after it. It is also
what makes the whole thing drillable without a deck.

`avail` on a `pay` spec is what the asked side can actually spend. `openPrompt`
fills it from `s.res` when omitted — a seam that disappears once resources
migrate onto `sides[]` (the counters pass).

### Filters

`filter` reads printed card **fields**, never rules text: `type` (`attack` /
`nonAttack`), `tt` (regex on the type line), `pitch`, `costLe`/`costGe`,
`powerGe`/`powerLe`, `defGe`, `name` (regex). Every key present must match, so
`{pitch:3, type:"attack"}` means "a blue attack".

---

## THE PHASE 1 REBUILD — `engine/judge.js` (v2.42, in progress)

**The plan is three phases: engine → multiplayer → card rulings.** Phase 2
made real progress and was deliberately stopped, because every remaining
multiplayer step is blocked on the same thing: `Battle` is 2,505 lines of
React closures rather than a pure reducer, and it grew 60% while the
roadmap was being written.

### What landed

| module | what | status |
|---|---|---|
| `engine/build.js` | how a seat becomes a hero: `buildSide`, `defaultPicks`, the equipment slot rules, and `buildMatch` (both seats from one spec, v2.49) | **live** — loaded, bridged, in `MODULES` |
| `engine/judge.js` | `reduce(state, action, seat)` — the rules as a pure function, and since v2.77 a CALLER of effects.js | **live, and it resolves card text** |
| `engine/types.js` | what a card IS, off its structured type array | **live**, loaded but deliberately not bridged |
| `engine/lobby.js` | the pre-game negotiation: hero, throw, sideboard (v2.49) | **live** — module-qualified, in `MODULES` |
| `engine/effects.js` | ALL the card semantics, out of `Battle` (v2.53, v2.62). One copy exists. | **live in BOTH** — the trainer and judge.js both call it (v2.77) |
| `engine/sparring.js` | `act(game, seat)` — a seat as a policy | **live** — `local.js` calls it (v2.79) |
| `engine/local.js` | a session with no network: the merged engine, played alone (v2.79) | **live** |

### ONE COMBAT PATH, NOT TWO — the thing this replaces

The trainer resolves the same CR procedure through two unrelated bodies
of code, and this is the single biggest reason a second human cannot sit
down:

```
you attack   tryPlay -> execute -> dummyDefence -> mode:"stack" -> resolveStack
they attack  foeSwing -> mode:"block" -> toggleBlock -> finishBlock -> takeIt
```

One **fabricates** the attack as `[3,4,5][(turn-1)%3]`; the other
**auto-picks** the blocks. A rule fixed in one silently stays broken in
the other — which is exactly how clash came to fire on the wrong trigger
for five versions. In `judge.js` there is one path and the swinging seat
is an argument:

```
declare -> ATTACK -> DEFEND -> REACTION -> DAMAGE -> RESOLUTION -> CLOSE
```

### `engine/types.js` — what a card IS, off its printed type line

The pool prints **138 distinct type lines** over 401 unique cards, and
they are regular: `[classes and talents] <TYPE>… [ - <SUBTYPE>… ]`. Where
a card may be played from, in which window, what it costs and where it
goes afterwards all fall out of the TYPE. **That is the half of Flesh and
Blood that needs no text box**, which is why it lands in Phase 1 and the
effects port does not.

`cardType(c)` returns `{classes, classGroups, types, subtypes, slot,
shape, hands}` and every question is asked of that — one parse, one
answer. The trainer asks type questions from five or six places with
ad-hoc regexes; `rxAllowed` exists precisely because five copies of "may
this be played here" had drifted apart, and the drift showed up as a card
that looked playable and did nothing when tapped.

#### THE STRUCTURED ARRAY IS THE AUTHORITY — `ty`, not `tt`

The database carries the card's types **twice**, and the two disagree on
**5 of its 4,862 records**:

| | |
|---|---|
| `types` (→ `card.ty`) | `["Assassin","Warrior","Defense Reaction","Trap"]` |
| `type_text` (→ `card.tt`) | `"Assassin / Warrior Action Defense Reaction - Trap"` |

**A reaction cannot be an action.** The structured array is right and the
printed line carries a stray word. Reading `tt` made Den of the Spider
and Lair of the Spider — both in the pool — playable in the **action
phase for an action point**: sev-3 "illegal play allowed", and invisible
to every card-level tool, because the card's TEXT parsed perfectly.

**RULING (user, 2026-08-02): where the two fields conflict, the
structured array wins — always.** All five conflicts in the database are
`type_text` errors. The third one, Comet Collision (`type_text` says
`Instant`, array says `Action`), was confirmed the same way: it is a
**Lightning Wizard Action**, an ordinary non-attack action whose Starfall
ability merely checks whether an instant reached the graveyard this turn.
Not in the Silver Age pool, so nothing depended on it — but the policy
does, and it is now settled rather than guessed.

**Class words say who may DECK a card, and how other cards refer to it.
They are not types.** `Assassin / Warrior` is deck legality, not a
statement that the card is two things.

`mapDbCard` and `resolveEntry` now carry `ty`, and **the loader in
`index.html` mirrors both — change all three, and bump `DATA_VER`**
(done: `sage-v11`; a warm `sage-v10` cache has no `ty` on any card).

**The one place the display string knows more: a DOUBLE-FACED card.**
`Arcane Seeds // Life` flattens to `["Runeblade","Action","Earth",
"Instant"]` — only `tt` keeps the `//` boundary. You play the FRONT
face, so a DFC falls back to parsing the front of the string. Reading
the flat array calls two real action cards instants and hands each a
free action point, which is v2.39's bug returning by another door.

**Three more things the pool prints that a naive reader gets wrong:**

1. **`Block` is a type and it has no play.** Test of Might, Test of
   Strength, On the Horizon, Crash and Bash — no printed cost, 4 defence,
   all reading "When this defends, …". They may be pitched or declared as
   defenders, nothing else. Treated as ordinary non-attacks they are free
   0-cost plays that do nothing.
2. **`Reaction` contains the substring `action`.** Any type scan that is
   not word-boundary-anchored and longest-first reads `Warrior Attack
   Reaction` as an Action. Only the fallback string path can hit this —
   one more reason the array is the authority.
3. **An ALLY prints power AND life**, because an ally swings and can be
   swung at. Six in the pool. A "power belongs to attacks and weapons"
   check reports all six as broken.

**And one that looks like a rule and is not: a null cost does NOT mean
unplayable.** Equipment, Weapons and Blocks print no cost, so "no cost
means no play" is tempting and wrong — `Ice Eternal` and `Night's
Embrace` carry `cost: null` because their cost is X or absent from the
record, and refusing them kills two real cards. **Playability is decided
by TYPE, always.**

**Permanents go to the ARENA.** An Aura, an Item or an Ally that resolves
to the graveyard is a card the player paid for and never receives. 12
auras, 5 items and 6 allies are in the pool; `destination()` routes them
and `permanentKind()` names them so `game.js`'s ally helpers agree.

**The census is a partition, and a drill proves it**: the seven card-type
counts sum to **exactly** the 401 unique cards, with no card typed twice
— which is how the "Action Defense Reaction" misread would be caught
again. `attack` (175) is a *subset* of `action` (267) rather than a peer,
so it is deliberately outside the sum.

#### `types.isWeaponType` vs `parser.isWeapon` — pinned, not fixed

`parser.isWeapon` is `/weapon/i.test(tt) && power != null`, so four
weapons that print no power do not answer to it: Death Dealer (Bow),
Plasma Barrel Shot (Gun), Cosmo (Scroll), Crucible of Aetherweave
(Staff). That looks exactly like the bow bug and **it is not the same
thing** — in `build.js` the predicate decides whether a piece is routed
as a swinging weapon or as an activated ability, and the powerless four
need the ability route. Crucible's "Once per Turn Instant - {r}: …" is
reached *only because* `isWeapon` says false; making it type-accurate
would take that ability away to fix nothing.

So two names mean two things, and both are right for their job:

```
types.isWeaponType(c)   is this card's TYPE Weapon
parser.isWeapon(c)      is this a weapon with a printed power
```

`test/types.test.js` pins the split at exactly those four cards. A fifth
means something changed that nobody decided.

> **AND `judge.js` ASKED THE WRONG ONE OF THE TWO, AT BOTH ACTIVATION
> SITES, UNTIL v3.83.** All four came out wrong, in opposite directions:
> Cosmo and Plasma Barrel Shot fell into the SWING branch, where
> `weaponCost` matched the **quoted granted ability inside their own rules
> text** (254 illegal 0-power swings measured in five Enigma games); Death
> Dealer and the Crucible fell there too and were refused *"prints no
> weapon attack"*, so **Azalea's arsenal put and Iyslander's amp were
> unreachable at the table** while working in the trainer.
>
> The trainer gates its swing on `isWeapon` and its ability on `gr.pow`,
> and `build.js` builds the powCard off the same predicate — three readers
> agreeing and judge asking the type. **When a file names two predicates
> to keep two questions apart, grep for every caller of each.** Measured
> after: Iyslander 12 wins → 22, Blaze 17 → 22. Renaming parser's belongs
with the Phase 3 pass over equipment abilities.

**`types.js` is LOADED but NOT bridged** (v2.49), and the second half is
deliberate: its natural names sit beside parser.js's and game.js's, and
two pairs mean different things (`game.isAlly` takes a board *entry*, not
a card). Bridging both sets into one bare namespace is the
same-name-different-meaning trap `KNOWN_COLLISIONS` polices. So it is
reached as `DawnTypes.*` and `judge.js` takes it as a factory argument —
the same treatment `DawnSides` and `DawnPriority` already get.

### Two limits on a weapon swing, and they are different rules

Of the pool's eleven swinging weapons, nine print `Once per Turn`. **Two
do not, and they are not the same case:**

| | printed | why it is limited |
|---|---|---|
| Sledge of Anvilheim | `Action - {r}{r}{r}{r}: Attack` | **it isn't.** Pay four again, swing again. |
| Scorpio, Comet Tail | `Action - {t}: Attack. …` | the **tap** — a tapped permanent does not untap until CR 4.4.3d. |

A blanket "already swung" flag makes the Sledge **weaker** than printed.
Reading only `oncePerTurn` makes Scorpio **stronger** than printed.
`weaponCost` returns both `oncePerTurn` and `taps`; honour both.

Neither sweep can see either: fairness is deliberately one-sided towards
too-strong, and coverage reads both as `full` because the text was read
correctly and then **charged** wrongly — the same shape as v2.39's
instant.

### It restates no priority rule

Every question about who may act comes from `engine/priority.js` —
`canAct`, `speedAllowed`, `canDeclareDefenders`, `passOutcome`,
`advance`, `endTurn`. **There is no `mode` and no `bphase`**, and a drill
fails if either appears in the file. That module is CR-grounded and
counter-intuitive where the CR is: in the defend step the TURN-PLAYER
holds priority (CR 7.3.3) while the DEFENDER declares (CR 7.3.2), which
is why "can I act" and "can I declare defenders" are separate questions.

### Phase and interaction are different things

The trainer's eight `mode` strings conflate them. Here:

- `phase`/`step`/`priority` — the CR machine, owned by `priority.js`
- `pending` — a half-finished **interaction** belonging to ONE seat (a
  payment being assembled). While it is set that seat may only finish or
  abandon it, and the other seat may do nothing. The CR has no "pay
  step", so it is not modelled as a phase.

### Two corrections to `actions.js`'s reference shape

1. **Damage lands on ENTERING the damage step, not on leaving it**
   (CR 7.5). `actions.js` strikes on the way out, which is fine for a
   blank game with nothing hanging off a hit and wrong for a real one:
   the step exists so there is a window in which the hit has *already
   happened*.
2. **THE COMBAT CHAIN IS A ZONE.** A declared attack has left its hand
   and not reached a graveyard. Held in a private `_` field it is in no
   zone at all — and `invariants.js` catches a card in *two* zones while
   a card in *none* falls silently out of the census. `g.chainCards` is
   now censused by `invariants.js`, and a drill duplicates a chain card
   into a graveyard to prove the judge names it. **When you add a zone,
   check the census still sees it.**

### It was HEADLESS on purpose. It is now LOADED — for the table only (v2.49)

`judge.js` models the turn structure, the combat chain and the costs. It
still does **not** model card EFFECTS: `runOps`/`execute`/`resolveStack`
are in the trainer. The original rule was that loading it would put a
second, quieter rules engine on the page beside the real one.

**THAT SPLIT IS CLOSED (v2.77-v2.79).** It was right while it lasted and
the reason it ended is that the customer for "one rules engine" changed:
it used to be the networked table, and it is now every hero of card text
that would otherwise have to be written into whichever engine you point
them at.

```
judge.reduce   the CR turn structure
effects.*      the card semantics          ONE engine, BOTH callers
sparring.act   seat 1 when it is not a person
local.js       the session, when there is no network
```

There are still TWO BOARDS, and that is deliberate:

```
SOLO  play  ->  Battle     (the tuned dummy, and the regression harness)
TABLE play  ->  judge.js   (a person, or sparring.act via local.js)
```

Both now resolve every card effect, through the same `effects.js`. What
`Battle` still owns is the `[3,4,5]` escalation, which is TUNED, and the
drills that prove the semantics are right.

**`Battle` does not retire until the merged path passes the same drills.**
It plays every card effect today and is the only proof the semantics are
right.

Nothing routes between them. The trainer is untouched by v2.49 and keeps
the `[3,4,5]` dummy; the table gets the one thing `Battle` cannot give,
which is a pure reducer two seats can both drive. It is the same
discipline that kept `actions.js` free of card text: **a control-flow bug
must never be confusable with a card being read wrong** — so keep the
split until the effects port makes one copy of the semantics that both
callers share.

`test/wire.test.js`'s `HEADLESS` list is the ledger. It was EMPTY from
v2.79 and is **`["actions"]`** again as of v3.15 — the blank reference
reducer went back off the page once `judge.reduce` had replaced it at both
session sites, because 20K of unreachable rules code on every page load is
the second-quiet-engine hazard this list exists to name. **The module and
its 21 drills stay**; only the script tag went.

Crossing this line in EITHER direction is one edit: onto `HEADLESS` and
out of `test/sync.test.js`'s `MODULES`, or the reverse. `judge`, `types`,
`lobby`, `sparring` and `local` all came off it that way; `actions` is the
first to go back.

### TWO CALLERS, ONE CARD — the shape v3.00 found twice (v3.00)

`effects.js` holds the semantics once and **two turn structures call it**,
and they file a spent attack at two different moments. Both are right for
their own board: the trainer files it to the graveyard **at declaration**,
`judge.js` holds it on the combat chain until the **close step**. Any card
text that touches the attack card itself therefore has to ask *which* zone
holds it, and v3.00 found the mistake in both directions.

**AS A WRITER — `bottomSelf`.** Under Loop ("when this hits, put it on the
bottom of its owner's deck") lifted the card out of the GRAVEYARD only. On
judge's path it found nothing there, pushed a second reference onto the
deck, and left the chain holding the first: `CARD-IN-TWO-ZONES`, and the
duplicate propagated into a graveyard. `soulSelf` had already learned this
and `bottomSelf` had not — the rule existed once and was missed once. It is
**`liftSelf`** now, matched by uid rather than reference, because a card
that has been through a spread is a different object with the same identity
and the census works by uid.

**AS A READER — `afterDefenders`.** Phantasm reads the cards declared
against the attack, and it looked the wall up *itself*, as `{k:"def"}`
entries on `stack` — the TRAINER's representation. judge.js holds
declarations on the defending side's `blockH`, so the lookup found an empty
wall and returned quietly. **Phantasm worked in the trainer and did nothing
at the table for three versions**, while the feed printed the drawback as
though it had applied. The wall is the **caller's** answer now, the same
split `linkPumps`/`linkPayload` already keep.

**So the rule for any new card text that touches the attack card:** ask what
holds it on each board, or hand the answer in from the caller. Never read
one board's representation from inside the shared semantics.

### THE EVENT IS ONE BODY, OR IT IS NOT AN EVENT (v3.17)

v3.01 said a schedule is written per board and told you to ask which one
runs it. That is necessary and it is not sufficient, because **asking is
a thing a person does once**. `beginEndPhase` existed in the trainer and
held Inertia and the arena sweep; three MORE beginning-of-end-phase
events sat OUTSIDE it, inline in `endTurn`, written against `you(n)`.
Seat 0, one board, and the table had none of them:

| event | card | the table |
|---|---|---|
| rust destruction | Talishar, the Lost Prince | swung on past the death it prints, forever |
| the idle counter wipe | Dawnblade | kept the +{p} counters it prints to lose |
| intimidate's return | any intimidate | **a permanent theft** — v2.10's bug, back |

All three fail STRONGER than printed. **`effects.beginEndPhase(game, seat)`
is the whole event now** — pure, seat-relative, six steps in a fixed
order, returning `{game, msgs, ops, fired}`. Both boards call it and
restate nothing, and a drill fails either board for reaching past it to
one step. A comment saying "the order here matches the trainer's" is not
a mechanism; a shared body is.

**THE THRESHOLD IS THE CARD'S NUMBER.** The rust clause was a `noop`
reading *"the end phase already destroys it at 3 counters"* — a reason
naming a payload in one board's inline filter, which is v3.16's shape one
level up. It is `fx.rustDestroy` off the printed line now, read by
`parser.rustedThrough` beside `idleCounterWipes`.

**TWO READERS OF ONE RULE, AND THE ORDER DECIDES WHICH SPEAKS.** Frostbite
prints "at the beginning of your end phase, destroy this", so the token is
minted with `sd:"end"` and `sweepArena` takes it — while `thawFrost` also
takes it. judge thawed first and got the specific line; the trainer swept
first and told the player a token *"is destroyed"* without saying what it
cost. State right, lesson silent. The specific reader goes first.

### `tools/crindex.js` — WHICH CR RULES DOES A DRILL ACTUALLY GUARD? (v3.17)

```
npm run crindex          # ranked report + CR-INDEX.md
node tools/crindex.js --check    # non-zero if a rule regressed to UNGUARDED
```

A rules revision does not arrive as a diff against this source; it arrives
as a renumbered, reworded CR. The cost of absorbing one is exactly *how
many places did we encode a rule where nothing would turn red*. So the
tool indexes every citation across `engine/`, `index.html`, the drills and
the docs, and scores each rule **guarded** / **UNGUARDED** / drill-only /
prose. 63 distinct rules, 866 citations, **50 guarded, 3 UNGUARDED** (all
section pointers). The gloss is HARVESTED from verbatim CR quotes already
in the source — nothing in it is restated from memory.

**AN `UNGUARDED` VERDICT IS A LEAD, NOT A FINDING**, and the first run
proved both directions. `CR 8.1.3` was cited where the rule is `8.1.3a`,
whose behaviour is driven over all fifteen of the pool's defence reactions
— guarded, loosely cited. `CR 4.1.8a` was the opposite, and reading its
two sites is what found v3.17. **Read the site, then ask whether a drill
drives the BEHAVIOUR under this rule's number or a neighbouring one.**

**A RANGE IS A RUN.** `CR 4.3.1-4.3.3` cites three rules; an alternation of
only `,` `/` `&` reads one and drops the far end of every range in the
source silently — a scan undercounting exactly the rules that travel in
company.

### A SCHEDULE IS WRITTEN PER BOARD — ask which one runs it (v3.01)

`effects.js` holds the semantics once. **The schedule a card fires on does
not.** Three of the last five bugs were the same sentence: a rule that
existed on one board only.

| rule | lived in | the table had |
|---|---|---|
| phantasm's pop | `effects.afterDefenders`, called from `index.html` alone | nothing |
| "may I play this from the graveyard" | `playables()` — the trainer's **UI** | nothing, so EVERY graveyard card was playable |
| the arena-departure payload | nowhere — it fired on play instead | nothing |

`effects.tickSuspense` is the shape to copy: **pure**, exported beside
`thawFrost` and `resolveInertia`, and it **returns the payload ops rather
than running them**, because "your next attack this turn gets +N{p}" is
actor-relative and the two boards reach `runOps` differently. The trainer
calls it at the top of its turn; `judge.js` calls it in the START PHASE.

**A ROUTE AND A GATE ARE PER BOARD TOO (v3.04).** The rule is not only
about schedules. `judge.legal` refused every non-weapon piece as "not a
weapon", so **17 equipment abilities across 12 heroes** were dead at the
table; and `activateIfOk` — the reader for every printed "Activate this
only …" — lived inside `Battle`, so no activation restriction was enforced
there at all. Both are now shared, and sharing the gate meant making it
board-agnostic first: two of its six cases asked `s.mode`, which judge
seeds and NEVER WRITES, so a straight port would have answered FALSE in
every step of every table game.

**AND AN UNREAD RESTRICTION MUST REFUSE.** Four of the pool's ten printed
activation conditions were not read — two because the pattern demanded a
word the card does not print (`activate this ABILITY only`, and the
contraction `you've`), two because no pattern existed and the gate was
left `undefined`, which let the ability run unrestricted. An unreadable
condition is filed `{kind:"unreadable"}` and refuses; v2.04 settled the
same question for costs, and inert is honest where free is above rate.

**ALL THREE ARE SHARED AS OF v3.07** — `thawFrost`, `resolveInertia` and
the aura sweep (now `effects.sweepArena`). The last one was not a function
at all, and finishing it turned up two more of the same shape and one
worse:

- **`sd:"end"` ran on NEITHER board.** Concealed Object is an Item whose
  tap pumps an attack and which prints "at the beginning of your end
  phase, destroy this"; never destroyed, step (d) untaps it and it pays
  again every turn forever. That is ABOVE rate, and coverage reads it
  `full` — the clause is read faithfully and the op *is* consumed by
  `runOps`. `failstates.js` has a "no schedule to fire on" category and
  fills it by looking for UNREAD text, so a schedule that parses and then
  evaporates is the one case it cannot reach.
- **A TOKEN CARRIED NO CLOCK.** `execute` stamps `sd` onto a permanent
  played from hand; the token mint skips that path, so 15 of the pool's
  tokens print a destroy schedule and none of them carried it. For a
  token typed `Aura` that also inflates every "auras you control" count.
- **"…destroy this, THEN X" SWALLOWED THE SCHEDULE.** Might parsed to
  `[["buffNext",1]]` — the payload with no destroy — because a generic
  temporal-prefix match ate the first half. Same shape as Stir the
  Aetherwinds at v3.00. The trainer had grown a SECOND sweep that
  re-reads the raw printed line to find these, which is why solo play
  worked and the table had no start-of-turn trigger at all.

**The payload rides AFTER the destroy, in printed order.** That is what
lets one sweep pay a departing card without re-running its on-play
statics: Pyroglyphic Protection reads `[arcShield 3, selfDestruct turn]`
and pays nothing on the way out; Might reads `[selfDestruct turn,
buffNext 1]` and pays. No card is named and no kind is stored.

**AND A TEARDOWN PREDICATE MUST ASK THE CARD, NOT A SECOND REGEX.** Both
of the trainer's were always FALSE. `arcShield` matched *"prevent N
arcane damage that source"*, a wording upstream stopped printing —
v3.00's drift, in a predicate instead of in a card. `lifeLock` scanned
the BOARD for Reaping Blade, which is a Sword and lives in `gear`, so any
aura crumbling on Viserai's turn silently unlocked life-gain while his
sword was still equipped. Both flags are a CACHE of a board fact, so
`sweepArena` re-derives them through `fxParse` over the board AND the
gear — one reader of a printed line, asked.

### "CHOOSE 1;" IS A CHOICE, NOT A SUM (v3.12)

Two pool cards print a modal choice and both modes were ADDED: Pummel
granted +8 where it prints +4, Two Sides to the Blade +6 where it prints
+3. Driven, Sledge of Anvilheim went 6 → **14** instead of 10.

**The fairness sweep could not see it, and that was a tool bug.**
`VALUE-DOUBLED` looks for one printed value applied by two PATHS; a modal
sum prints the value TWICE and consumes both, so there is one path and
nothing to compare. `MODAL-SUMMED` is check 3b and is verified by
sabotage. `RESTRICTION-DROPPED` also had to learn that a modal card parks
its qualifier on `fx.modes[].q` — without that it reported both cards as
unrestricted, which is **the tool's model going stale, not the card going
wrong**, and the two look identical in a report.

**The board picks the mode.** The printed targets are disjoint — a WEAPON
attack and an ATTACK ACTION CARD cannot be the same object — so no prompt
is needed. **Only a mode whose restriction was READ is selectable**:
`attackQual` cannot read "target attack action card with stealth", and
treating that as "matches anything" would let Pummel pump a card it cannot
legally target. Refusing is weaker than printed and honest; v2.04 settled
the same question for costs.

**A targeted grant's rider belongs to the ATTACK.** A reaction never hits
anything itself, so `attackRx` stamps it onto the open link. `quotedOnHit`
is a function DECLARATION for this — the targeted pump rule sits above it
in the file and a `const` arrow is in the temporal dead zone there.

### AN ATTACK REACTION RESOLVES ONTO THE OPEN LINK (v3.11)

`linkPumps` has read `{k:"rx"}` layers off the stack since v2.77 and **only
the trainer ever pushed one.** At the table a reaction was played legally,
paid, and its pump fell through to `buffNext` — landing on the player's
NEXT attack while the current one resolved for its base, with the feed
saying so. 14 pool cards, four heroes, eight of them Dorinthea's.

**The printed target restriction is a LEGALITY, not a modifier.**
`buffNext` asks no qualifier, so Puncture pumped whatever was swinging —
v2.30's shape on the board nobody had checked. It lives in `judge.legal`
now, because refusing after the card has left the hand costs the player a
card for a play the rules never allowed.

`effects.attackRx` is the third shared piece beside `linkPumps` and
`linkPayload`, and **the hand-blocker count is the caller's answer** — the
trainer files defenders as `{k:"def"}` layers, judge on `blockH`, and a
body that reads either is a body the other cannot call. A drill fails if
it ever goes looking.

### A GRANTED ABILITY RIDES ALONGSIDE — READ IT (v3.10)

FaB prints a granted ability in **quotes**, which is what makes it readable
rather than guessable: the quoted text is a clause in its own right and goes
back through `classifyClause`. `quotedOnHit` is the one reader; every shape
that grants an ability shares it.

**A MISSING ALTERNATION DOES NOT DROP A RULE, IT RELOCATES IT.** The anchor
spelled `gains?` and the cards print `gets`, so the quoted text fell past it
into the loose payload matchers, which found the payload inside and returned
it **with no `onHit`**. Bolt of Courage drew a card on PLAY; Hot on Their
Heels marked on play **and lost its go again** — weaker than printed in the
head, stronger in the rider, in one clause. Every affected card read `full`.
CLAUDE.md has said since v2.12 that FaB prints gains/gets/has and every
anchor must accept all three; that is not a style note, it is this bug.

**A GATED RIDER IS `condOnHit`, NEVER `onHit`.** `riderOnHit` is routed by
`fxParse` because that is the only place that can see whether the clause
also carried a condition. Filing a gated rider as a plain on-hit grants it
on every hit regardless of the gate — KEYWORD-UNGATED, which the fairness
sweep exists to catch.

**AND A COUNT IS NOT A FLAG.** Mauvrion Skies prints 3 / 2 / 1 Runechants by
pitch; the reader tested for the bare string "create a runechant" so only
blue matched, into a `boolean`. Red and yellow forged nothing.

An unreadable rider **refuses** and the head still lands — Display Loyalty's
triggers on *attacks* rather than hits, Goon Tactics' payload has no reader.
That leaves the gap visible in the audit instead of behind a guess.

### `perm` AND `destination` ANSWER THE SAME QUESTION (v3.08)

Where a resolved card goes is decided in two places — `parser.fxParse`'s
`fx.perm` (off the printed line) and `types.destination` (off the
structured array) — and **nothing compared them.** They disagreed on
exactly four cards, Arakni's Traps, and `types.js` was right every time:
a **Trap is a SUBTYPE of Defense Reaction**, so it resolves to the
graveyard like any reaction. Read off `tt`, all four resolved into the
ARENA and stayed there for the rest of the game, inflating every
permanent count on the board.

Same ruling as v2.39 — **where `tt` and `ty` conflict the structured
array wins** — one layer further down than anyone had looked. And the
reason it survived is worth keeping: **a card that does nothing is a card
nobody follows.** All four read `tier: none`, so no one ever asked where
they went; building their triggers is what made the zone visible.

**RULING (user, 2026-08-19): a Trap is played from HAND like any other
Defence Reaction** — the subtype carries no zone restriction, and the
database prints no reminder text for it. So v3.08's build is complete
rather than provisional, and nobody needs to re-open it.

The clear is on `fx.dr`, not on the word "trap". The defect is not that
the word was wrong, it is that **a reaction is not a permanent whatever
its subtype says** — a future DR printing "Aura" walks into the identical
bug. `test/traps.test.js` pins the pool-wide agreement, which is the
guard that would have caught it.

**A CONDITION ABOUT THE INCOMING ATTACK IS NOT `pumped`.** `pumped` asks
whether MY attack beat its own base and is settled in `linkPumps` once
the total is struck; `defGA`/`defPumped` ask about the attack being
DEFENDED, at the moment the trap resolves. A `pend` belongs to whoever
declared it, so both test `pend.by !== actorOf(n)` — the same test
`atkMinus` makes. Without it a trap reads its holder's own swing and
marks the wrong hero, and the feed looks perfectly correct.

### THE CR REVIEW (v2.45) — nine bugs, none of them a card

A pass over the turn structure and the priority windows, grounded against
the **published CR** rather than against the code's own memory of it.
Every affected card parsed perfectly; what was wrong was the machine the
cards run inside. **No tool in this project could see eight of the nine**
— the audit measures coverage, the fairness sweep looks for cards
stronger than printed, and neither asks whose hand refills at end of turn.

Read these before touching `judge.js`, because each is a shape that can
come back:

| CR | what was wrong |
|---|---|
| 4.4.3f | **the wrong hero drew.** (e) calls `priority.endTurn`, which does CR 4.4.4's *handoff* as well as 4.4.3e's fizzle — so `n.turnPlayer` at (f) is the INCOMING player. Use the `seat` argument. |
| 4.4.3a | ally life reset **ran only in the log**: `resetAllyLife` returns THE GAME, not `{game,msgs}`, so `out.game` was undefined and the `\|\|` fell back to the unchanged state |
| 4.5.3 | an **invented** deck-out loss. Three ways to lose and no more: life to zero / no hero, an effect says so, concede |
| 4.3.4 | the action phase **never ended** on a mutual pass — `advance` has no transition out of the layer step, so the window closed and nobody could act |
| 7.3.4 etc | **"in succession"** — a play or a declaration did not reset the pass record, so the attacker never got a window to answer a defence reaction |
| 1.4.5 / 7.3.2a | **allies could not be attacked** — they had reached the arena since v2.43 and nothing could touch them |
| 4.4.4 | `hist` cleared for the incoming seat only, so "…this turn" read the wrong turn during the opponent's |
| 8.x | an **unaffordable play was declared legal**, opening a payment whose only exit was cancel — a live-lock for anything that trusts `legal` |

**THE DRILL THAT READS THE LOG CANNOT SEE THE BUG.** Two of these lived
under green drills that asserted on `feed` messages: the end phase really
did print (a) through (f) in the CR's order, and it really did say
"draws to intellect". Assert on **hands, life and zones**, not on prose.

**A DRAW IS NOT COSMETIC.** You refill at the end of *your* turn so you
have cards to block with during *theirs*. Refilling the incoming player
instead means every hero opens their turn with a full grip and blocks
with nothing — block-or-hold stops being a decision, which is the game.

**Attack-targets ride on the ACTION**, not in a prompt:
`{t:"play", uid, from, target}` where `target` is an ally's uid or
`"hero"`. That keeps `reduce` pure and serializable — one action drives a
tap, a replay and a peer. `J.targets(g, defSeat)` is the list to offer.
Omitting it means the hero, always a legal choice (CR 1.4.5a).

> **THE CALLER'S HALF WAS "NOT BUILT" HERE FOR THIRTY-TWO VERSIONS, AND IT
> WAS A HARD BLOCK RATHER THAN AN OMISSION (v4.45).** The table DID offer
> the list — and sent back the ENTRY `targets()` answers rather than the
> SPEC an action carries, so `targetOf` answered `null` and `legal`
> refused. One living opposing ally and no attack was playable at all.
> `judge.targetSpec` is the one reader of that conversion now and four
> routes go through it; see "AN ENTRY IS NOT A SPEC". The TRAINER still
> offers no choice, deliberately and measured — its opponent is 12 vanilla
> attacks with no allies (v3.46).

Still deliberately not modelled, and each is honest rather than hidden:

- ~~**the layer-step window (CR 7.1.2)**~~ **BUILT AT v4.66.** The claim
  here was that the attack step's window is equivalent and "no Phase 1
  rule asks about" the difference. Measured, it was not equivalent: a
  when-this-attacks trigger and a non-attack's damage had ALREADY landed
  by then. See "A PLAY WAITS FOR THE OTHER SEAT". What is still collapsed
  is `instant-speed-plays-resolve-on-play` (stated).
- **the START phase is passed through, not skipped.** `P.endTurn` leaves
  the incoming seat in `phase:"start"` and `endPhaseAfterArsenal` moves
  them on in the same breath, so no state ever RESTS there. That is
  correct rather than a shortcut: CR 4.2.1 gives nobody priority in the
  start phase, so the only thing that can happen in it is a start-of-turn
  trigger, and this reducer models no card effects. It becomes a real
  pause when one exists.
- ~~**allies do not attack.**~~ **BUILT at v3.44.** `parser.allyAttack` is
  the reader, `from: "ally"` is the route, and both boards share it — see
  "AN ALLY IS A PERMANENT THAT ATTACKS". The arena untap (CR 4.4.3d) was
  built ahead of it and is what `{t}` now rests on. Choosing an ally as an
  attack-target is judge's (CR 1.4.5, since v2.45) and is **deliberately
  absent from the trainer**: its opponent is 12 vanilla attacks with no
  allies and a fabricated swing, so there is never a target to choose —
  see "MEASURE BEFORE BUILDING A PLANNED JOB".
- ~~**`index.html` still carries the invented fatigue loss.**~~ **CLOSED
  AT v4.26 (record corrected).** The reason this sentence gave — *"the
  dummy reshuffles rather than decking out, so changing it is a decision
  about solo play"* — is a fact about the DUMMY, and the rule being
  broken (CR 4.5.3) is the PLAYER's loss condition. **A reason that does
  not reach the thing it excuses is not a reason** (v3.69). Both boards
  now draw what the deck holds and say so; `sd.fatigue`, which named the
  rule and implemented none of it, is retired with it.

### `engine/sparring.js` (v2.46) — A SEAT IS A POLICY

`act(game, seat) -> action | null`. The trainer's opponent is not a seat
somebody occupies, it is a **branch inside the rules** — `foeSwing`
fabricates the swing, `dummyDefence` picks the blocks. That is why a
second human has nowhere to sit. Here a seat is just something that
answers *what do you do*, and solo / hotseat / network are the same game
with different things calling `reduce`.

Three properties, all drilled and all proven to bite:

1. **It proposes; the judge disposes.** Every action goes to
   `judge.legal` before it is returned, so **a refusal is always a bug in
   the policy** — which is why `run` records refusals rather than
   swallowing them. The heuristics can then stay simple: the policy never
   restates a rule in order to avoid breaking one.
2. **It reads NO card text.** Ranks on printed numbers (power, pitch,
   defence, cost) and asks `legal` for everything else. A drill fails on
   `require("./parser")`, on `fxParse`/`effCost`/`weaponCost`, and on
   reading `.tx` or `.kw`. Same discipline that kept `actions.js` free of
   card text: **a sparring partner playing badly and a card being read
   wrong must never be confusable.**
3. **Deterministic, and it never touches `game.rng`.** Every ranking is a
   TOTAL order with ties broken on uid — a ranking that leaves ties
   unbroken is a desync waiting for two equal blockers. Consuming the
   seeded stream would shift every later shuffle, so replaying a seed
   would diverge the moment a human took over a seat it used to drive.

**The winner follows the HERO, not the chair** — Kayo beats Dorinthea
from seat 0 and from seat 1. That is the property that says seat 1 is
genuinely occupiable rather than a weaker shape wearing a deck.

**PORTING `dummyDefence` UNCHANGED MADE THE GAME DEGENERATE.** Both seats
blocked **41 of 41 attacks** and one finished a 21-turn game on **full
life**. Not a tuning complaint — a regression run that never deals damage
never exercises the damage step. The cause is that the heuristic was
written for a seat with **no action phase**, where a card in hand had no
use but to block, so spending two on every swing cost nothing. Both seats
have an action phase now. `takeUpTo` is the damage a seat will simply
take rather than spend a card on; **lethal overrides it**, because
nothing in hand is worth more than being alive. Iron stays greedy —
equipment wears rather than leaving, so raising it costs no card.

It was **not an AI opponent** (standing decision 2026-07-25) — **that
decision was REVERSED on 2026-08-14**, and building the seat is now the
active direction; see the roadmap entry below and `HANDOFF-MERGE.md`'s
DECISIONS table ("Build the seat"). What has
not changed is that it is **not a difficulty curve**: the `[3,4,5]`
escalation it replaces was *tuned* and real cards from a real hand are not.
Retuning is a play session, not a drill.

### THE POOL COMES IN FAITHFULLY (v2.48) — `test/loader.test.js`

Everything in this repo reasons about a card **after** two steps:
`mapDbCard` turns a database record into the engine's shape, and
`resolveEntry` turns a deck entry into the card actually played. If
either drops or mistypes a printed value, nothing above can notice — the
card is simply a different card, consistently, and it agrees with itself.

**`mapDbCard` IS THE ONE MIRROR v2.20 COULD NOT DELETE**, and not by
choice: the live copy lives inside `useCardDB`, a React hook, so it
cannot be loaded from `engine/`. "Change both" was a note to a human, and
notes to humans are what the sync guard exists because we stopped
trusting. Drift means the Node tools audit one pool while the phone plays
another, **both internally consistent**.

It is guarded as a **field map** (key → expression), not as text, since
the two blocks sit in different surroundings. The printing loop is
guarded too — drift there is fifteen decks showing four art treatments
side by side, only on the phone. The field list is pinned, so adding one
is a deliberate edit: **that is where the reminder to bump `DATA_VER`
lives.**

`resolveEntry` has silently narrowed the record **twice** — `life` (so
allies were not living objects and could not be attacked) and `ty` (so a
defence reaction was playable on its own turn). Both are now pinned, with
every hero's **printed** life and intellect: Iyslander 18, Blaze 17,
Lyath intellect 5 are named explicitly, because a defaulting bug looks
fine on the other twelve.

**Pitch is the one normalised value** — no printed pitch arrives as 0 —
and that is stated as a rule (*a card resolves to pitch 0 iff it is
Equipment or a Weapon*) rather than excused, so a real action card losing
its pitch cannot hide among the 73.

Checked and clean, no change needed: all **488 deck entries resolve**,
all 15 decks total exactly 55, every card has art, and the live parser's
`tt`-reading agrees with `types.js`'s `ty`-reading on `isAttack`, `isAR`,
`isDR` and `isInstant` across all 401 cards — so the `tt`/`ty` conflict is
a **latent hazard, not a live bug**.

### THE REDUCER IS A PUBLIC SURFACE (v2.48) — `test/fuzz.test.js`

`net.js` asks `legal` twice: once on the guest before sending, once on
the sequencer before committing. That makes `reduce` a surface fed by
**JSON off a wire** — a stale action from before a resync, a guest on an
older build, a crafted packet. Four properties, each a way a real session
dies:

| property | what breaks without it |
|---|---|
| never THROWS | an exception kills the session instead of refusing one move |
| never MUTATES on refusal | a bad packet costs the caller its state |
| `legal` and `reduce` AGREE | a guest sends what the sequencer refuses — the peers diverge |
| a seat cannot use the other's cards | seats are decoration |

**Two of these drills were written wrong first, and sabotage is what
found it.** A drill that accepts *any* refusal passes on a broken engine:
the non-priority seat is refused by "you do not hold priority" long
before ownership or the zone is ever read. Both now **give priority to
the seat under test and assert the REASON**, plus a control that the
seat's own hand is still reachable — without which the drill passes just
as well when nothing can be found at all.

`__proto__`, `constructor` and `toString` are all truthy on any object,
so a zone check that asks "is it there" walks into a function. `legal`
asks `Array.isArray`, and the drill pins the *zone* refusal specifically
rather than settling for a refusal.

### THE JOURNEY CENSUS (v2.47) — `test/journey.test.js`

**All 401 pool cards, every journey their type promises and every one it
forbids, driven through the real reducer.** The user's Phase 1 brief was
"the function of each different card type and their full usability from
pitch to play", and every other drill here asks about one card or one
clause. This asks four questions of all of them, off the printed TYPE:

| journey | count |
|---|---|
| pitched for its printed pitch value | 328 |
| played → **chain** / **arena** / **grave** | 175 / 23 / 91 |
| declared as a defender | 332 |
| **refused**, with a reason naming the card | 112 |

The 112 is a partition and it is pinned: Equipment 58, Weapon 15, Block
4, Attack Reaction 20, Defense Reaction 15. **The 15 weapons reconcile
with "eleven swinging weapons"** — four print no power and are activated
for a non-attack ability instead, which is the pinned
`types.isWeaponType` vs `parser.isWeapon` split counted from the other
end.

**A ONE-SIDED CENSUS IS A COVERAGE TOOL WEARING A JUDGE'S COAT.** Written
asking only "can this card do what its type promises", it reported a
clean **401 out of 401** while a Block card was a free 0-cost play and a
defence reaction could be declared as a defender — both sev-3 *illegal
play allowed*, the direction that steals games. It could not see either,
by construction, because a card doing MORE than its type allows still
does everything its type promises.

That is the same shape as the audit measuring consumption rather than
faithfulness, and as `fairness.js` being deliberately one-sided. **When
you write a census, write the refusals too.** Making a Block playable now
trips three drills instead of none.

It reads **no card text**: every expectation comes from `types.js` and
every answer from `judge.legal`, so a failure here is always the machine
getting a type wrong, never a card being read wrong.

**The counts are asserted, not reported.** A census that quietly stopped
driving anything would otherwise pass by finding nothing.

### Two more rules the CR review missed (v2.46)

**A WALL DEFENDS ONE CHAIN LINK, NOT THE CHAIN.** `chainBlocked` stopped
a spent piece being re-*declared* (CR 7.3.2b), but the declaration itself
stood until the chain **closed** — so `strike` re-read `blockG` on link 2
and counted the same iron again, with nothing declared and nothing paid.
`blockH`/`blockG` now clear in `strike`, where the wall has done its job;
`chainBlocked` is the one that outlives the link.

The pool hides this almost perfectly: **Silver Age equipment is nearly
all battleworn**, so it wears to 0 after one block and the second helping
is worth nothing. It takes a piece that does not wear to see it. Hand
blockers escaped by accident rather than by rule — they leave the hand at
the strike, so the link-2 lookup finds nothing. Two different reasons for
the same clean answer, and only one of them is a rule.

**`endTurn` SKIPPED THE OPPONENT'S LAST WINDOW (CR 4.3.4).** The action
ran the whole end phase on the spot — the turn player deciding, alone,
that the opponent had nothing to say. Invisible in a solo trainer,
because the dummy never had anything to say; with a human in seat 1 it
deletes their last instant window on **every turn of the game**.

`endTurn` is now a **PASS carrying intent** — identical machinery to
`pass`, refused where "end my turn" would be a lie (out of turn,
mid-chain, without priority). Ending a turn takes two actions, which is
what the CR says and what a table does. Drills that sent one `endTurn`
and expected the turn to be over were edited deliberately; `passTurn` in
`judge.test.js` is the shared helper.

**AND `weaponUsed` HELD TWO LIMITS THAT EXPIRE DIFFERENTLY.** A TAP is a
state the permanent is in and only its controller's untap step (CR
4.4.3d) lifts it; `Once per Turn` is a per-turn **allowance** that comes
back for both seats at every turn boundary. `perTurnCleared` unpicks them
by re-reading the piece's printed line rather than storing a kind on the
flag. They coincide for a weapon swing — action speed, so a seat reaches
it only on its own turn — and stop coinciding at the first `Instant -
Once per Turn` equipment ability.

### The remaining order

1. ~~**Port the effects**~~ **DONE (v2.53 + v2.62).** `runOps` (234),
   `execute` (455) and `resolveStack` (122) all live in
   `engine/effects.js`. **There is exactly ONE copy of the card semantics
   in the project.** The first two moved byte-identically by script; the
   third was `() => setG(s=>{…})`, so its BODY moved and the React wrapper
   stayed behind as `() => setG(_EFX.resolveStack)`.

   **WHAT THE TABLE STILL NEEDS IS NOT LOCATION.** `execute` does two jobs
   at once: it applies the card's effect *and* **advances the turn
   structure** — it calls `dummyDefence` inline and sets `mode:"stack"` —
   while `judge.js` drives combat through `phase`/`step`/`chainCards`.
   Separating *what the card does* from *what happens next* is the
   remaining structural job, and the inline `dummyDefence` call is the
   first knot in it.

   Historic note, because the shape matters: the port was safe because the
   live trainer plays every card effect and was therefore the regression
   harness for its own extraction. **Fixes went in their own commits** —
   smuggled into a move, no diff can tell a fix from the move.

   **THE BODIES WERE MOVED, NOT REWRITTEN**, extracted by script and
   verified byte-identical at the commit that moved them. That is the
   whole safety property of this port: the live trainer plays every card
   effect today, so it is the regression harness for its own extraction,
   and a port that CHANGES behaviour is wrong by definition. **Fixes go
   in their own commits** — smuggled into a move, no diff can tell a fix
   from the move, which is the one review a port actually gets.

   `makeEffects(ctx)` takes the trainer closures explicitly and **throws
   on a missing key** rather than letting a moved body capture a browser
   global. `test/effects.test.js` fails if the trainer's context literal
   and the module's `CTX_KEYS` drift apart, and pins the no-mirror rule
   per moved function.

   **When a rules function leaves `index.html`, the LEDGERS have to
   follow it.** `test/actor.test.js` slices bodies by anchor pairs out of
   a source file; two of its anchors left the file in v2.53, and a ledger
   that stops scanning a body **keeps reporting it green** — worse than
   never having scanned it. Anchors now name their source. Three other
   drills pinned a line of `execute` by reading `index.html`; a source
   guard aimed at the wrong file **passes by finding nothing**, so they
   were repointed rather than left to rot.

   **BOTH SEAMS ARE CLOSED.** `execute` stopped calling `dummyDefence`
   in v2.73 (it declares and stops), and the four `built.runeDmg` reads
   became `bAct(n).runeDmg` in v2.77 — which took `built` off the
   context entirely, 18 keys to 17. It was the last key that named a
   SEAT rather than a role, and supplying it would have written a
   seat-0 rules read into judge.js's brand-new caller.
2. ~~**The dummy becomes a policy**~~ **Done in v2.46** —
   `engine/sparring.js`, above. `foeSwing` and `dummyDefence` remain in
   the trainer until step 3 retires them with everything else.
3. ~~**The effects port**~~ **DONE (v2.77-v2.79).** judge.js supplies
   the context and calls `execute` / `linkPumps` / `linkPayload` /
   `applyAnswer`; `local.js` is the session that lets a player alone
   reach it; `sparring.act` sits in seat 1. `resolveStack` split into
   two shared pieces so each caller keeps its own wall and its own
   damage routing between them — that is the piece judge.js could never
   call, because it holds defenders on `blockG`/`blockH` and routes by
   CR 1.4.5 attack-target.
4. **Retire `Battle`'s rules** — the last step. The rule that governs it
   has not moved: **`Battle` is the regression harness and does not
   retire until the merged path passes the same drills.**

   **THE GATE IS PASSED (v2.80).** `test/kayo.test.js`,
   `test/dorinthea.test.js`, `test/frostbite.test.js`,
   `test/arcane.test.js` and `test/paytoll.test.js` all drive
   `judge.reduce` through `test/helpers/judged.js` — see "THE DRILLS RUN
   ON THE REAL CONTEXT" below. That **unblocks** the retirement; it does
   not perform it. What is left is `Battle`'s 97 `mode`/`bphase`
   references, and whatever replaces `setG` must keep the invariant-judge
   funnel or the guard rails go dark.

---

## PHASE 3 — the text boxes, one hero at a time

**Kayo is complete (v2.55–v2.63): every card in his deck and gear is
built.** He was the pilot, and the method is the deliverable as much as the
cards are. See `HANDOFF.md` for the short form and `KAYO-GUIDE.md` for the
field notes.

**FIND THE HERO'S ONE MECHANIC FIRST.** Kayo's entire deck is *"a card with
6 or more {p}"* wearing three sets of words. And **read the hero ability
before the cards**: his clause 2 (*"attack action cards you own get +1{p}
while they are in any zone other than the combat chain"*) was worth **half
the deck** — 22 of 47 cards satisfied his own threshold before it, **45
after**. A hero ability that reads like bookkeeping can be the engine.

**EVERY BUG THIS PHASE FOUND REPORTED TIER `full`.** They were read, and
read wrong. The audit measures consumption, not faithfulness; the fairness
sweep is one-sided; neither asks whose turn it is. The bug classes:

| shape | example |
|---|---|
| a clause **silently dropped** by an unanchored match | "draw a card **then discard a random card**" parsed to `[["draw",1]]` |
| **one event mistaken for another** | "discarded THIS WAY" ≠ "this turn" ≠ "in the graveyard" — and an attack reaches the graveyard AT DECLARATION |
| a **keyword granted off raw text** | `hasKw` gave Pulping dominate every swing from inside its own `if` sentence |
| a **printed escape hatch** that does not exist | Strongest Survive's "unless they reveal…" — byte-identical parse with and without it |
| **parsed perfectly, no schedule to fire on** | Might/Agility/Vigor were inert; seven clash payoffs were decoration |
| **no route at all** | `Instant - Discard this:` on a card in HAND — only gear and arena permanents ever got a `powCard` |

**A TRIGGER IS NOT A GATE.** *"When this attacks, intimidate"* fires every
swing; *"If X, this gets dominate"* may never fire. `if`/`unless` gate; a
bare `when`/`whenever` does not, unless the when-clause carries a nested
`if`. Getting this backwards turns a working card off, which is the
opposite error and just as wrong.

**"YOUR ACTION PHASE" IS NOT `phase === "action"`.** In Flesh and Blood the
combat chain lives inside the TURN PLAYER's action phase, so while you
defend against their swing the phase is still "action" — it is just not
yours. Gate on `turnPlayer === actorOf(n)` as well.

**SABOTAGE EVERY NEW DRILL.** Three drills in one session proved nothing
until they were sabotaged: a fix shipped with **no drill at all**, another
grepped for a variable that survives deleting the gate it lives in, and a
third keyword-matched a log string. **Pin the GATE, not the identifier.**

### The solo mirror (v2.63) — RETIRED in v2.81, BURNED in v2.83

> **RULING (user, 2026-10-18), which SUPERSEDES the one below:**
> *"Yes it is time for the ai to learn to play the heroes - I'm confident
> the cards are suitable :)"* On the new-engine (table) path the local
> opponent may be the Dummy, any of the fifteen heroes, or Random, piloted
> by `sparring.act` and wearing `build.defaultBoard`. The TRAINER still
> faces the vanilla pile only, and the networked lobby is untouched. See v5.35.

~~**RULING (user, 2026-08-16): seat 1 is either a PERSON, who picks their
own hero when they join a table, or the dummy — and a seat the dummy
fills is ALWAYS the vanilla pile.** There is no hero the dummy plays as.~~
*(superseded 2026-10-18)* The solo mirror's picker stays gone and `oppH`
stays banned (a drill still fails on the name): the new choice lives on the
table path as `aiFoe`, reuses `HEROES`, and is not a second roster.

**`foePick`/`foePlay` ARE GONE (v2.83)** — 103 lines that had been
unreachable since v2.81 and still read as live rules. Dead rules code is
worse than dead code elsewhere: it is a second description of a rule that
nobody can reach and everybody can read.

The mechanics they recorded are not lost, because every one of them is
asked of the live path instead — the printed `playIf` gate, the
additional cost, and go-again-as-a-GAIN all belong to `execute`. The
three drills that pinned their internals were replaced the way v2.81
replaced the picker's, with the claim that matters (**none of it is
there**, scanned with comments stripped), except the go again
arithmetic, which was **repointed at `execute`** and is now asked of
`act(n)` rather than `opp(n)`. A rule with no drill is worse than a
drill aimed at a retired copy.

Worth keeping for the shape: the actor stayed 0 for the swing, because
the block path reads `act(s).blockH` and flipping it would ask the
attacker to block its own attack; the actor was borrowed only around
`runOps`; and only unconditional effects fired, because `fx.conds` is
`execute`'s to evaluate and copying that would have been a second copy
of the semantics.

**A SEAT THE DUMMY FILLS IS BUILT BY `build.buildVanilla`** — one copy of
the deal, reachable by a drill, taking the deck list as DATA. It used to
be written out inside `Battle`. `buildMatch` reads a **null hero key** as
the dummy, so the trainer and the local table face the same opponent and
the only thing that differs between them is which engine is driving —
which is what makes them comparable while `Battle` is the harness.

**The table's dummy is UNTUNED and currently wins 11 of 15.** At 20 life
it still wins 8, so it is not the life total: a deck with no rules text
suits a policy that reads no card text, and `sparring.act` plays 30
vanilla attacks better than it plays a real hero's deck. The TRAINER is
unaffected — it runs the tuned `[3,4,5]` escalation. Retuning is a play
session, not a drill.

`window.THROW_MODE = "coin"` is a testing affordance. `rps.js` and the
throw UI are untouched; set it to `"rps"` to restore the throw for launch.

### What must survive the rebuild

Each one cost a real bug. No build step, ever. Never invent card effects.
`you()`/`opp()` read and `youMut()`/`oppMut()` write, rules use
`act()`/`foe()`, builds use `bAct()`; **never write a side field as a
top-level game key**. Store the rng back. `instead` REPLACES, go again is
a **GAIN**, an instant costs **no** action point.

---

## The two-player migration (v2.14 groundwork)

Roadmap item 1 — "make the state symmetric" — now has a shape to migrate *to*
and a bridge to migrate *across*, so it can proceed a function at a time
instead of as one big-bang rewrite.

**`engine/sides.js` — the shape a second human can occupy.**
`makeSide()` defines the 48 fields a player needs in order to *be* a player;
both seats get all of them, so giving the dummy an action phase becomes
filling in blanks rather than inventing plumbing. `makeGame()` wraps
`sides[0]` (you) and `sides[1]` (opponent) with the genuinely shared state.

The migration ledger is **data, not prose**: `P_MAP` maps each flat player
field to its side field, `O_MAP` does the same for the dummy's `d*` stubs,
and `GAME_KEYS` lists what is truly shared. `toSides(flat)` / `fromSides(game)`
round-trip losslessly, which is what lets one function at a time move over
while the rest of `Battle` keeps reading the flat state.

**Two numbers, and they answer different questions.** `symmetryGap()` reports
both and `test/sides.test.js` pins both. Moving either should be a **deliberate
edit to that drill**, the way the coverage baseline works.

**DONE as of v2.18.** Both seats carry all 47 fields, both are built by a single
`makeSide` call, and `flatRemaining` is **0** — nothing a hero owns lives on the
game object any more.

| | fields | native | still flat |
|---|---|---|---|
| player | 47 / 47 | 47 | 0 |
| opponent | 47 / 47 | 47 | 0 |

`P_MAP` and `O_MAP` are now empty. They stay as the ledger's shape: if a flat
per-side field is ever reintroduced it belongs in one of them, and the drills
hold it to that. The dummy's resources, action point, arsenal, pitch, banish,
soul and `hist` sit at their defaults because it pays no costs and takes no
action phase yet — inert-but-present is the point, and it is what lets a second
human occupy slot 1 without a single new field.

### Next-attack buffs: two bugs, one clause (v2.30)

> "Your next **arrow** attack this turn gains **+3{p}**"

That single line was being read wrong twice over, and **the coverage audit
could not see either one** — every affected card reported tier `full`. They
were read, and read *wrong*. Same blind spot as the `noop` keywords above:
**a card can be 100% covered and still hand a player a win they did not earn.**

**1. The qualifier was swallowed — 24 cards.** The pattern used
`[^.+]{0,70}` and emitted a bare `buffNext`, so an *arrow* buff landed on a
sword and a *Runeblade* buff on a Generic. `attackQual` now reads the
qualifier off the printed **type line** and it rides in the op as `op[2]`.

Two shapes that look alike and are not:

| printed | meaning | matcher |
|---|---|---|
| `Brute or Warrior` | **OR** — either type | `[["brute"],["warrior"]]` |
| `Pirate ally` | **AND** — both words | `[["pirate","ally"]]` |

Qualified buffs live on a new side field **`buffQ`** (`{amt, q}` entries)
rather than the bare `buffNext` integer, and **a qualified buff that does not
match is not spent** — it waits for an attack it actually applies to.

**2. The buff was counted TWICE — 34 cards.** `fxParse` has a fallback that
scans the *whole text* of a non-attack for `gains/gets +N{p}` and queues it as
a self-pump. The same "+3{p}" matched there **and** in the `buffNext` rule, and
`execute` added both:

| card | printed | was granting |
|---|---|---|
| Act of Glory | +6 | **+12** |
| Up Sticks and Run · Re-Charge! | +4 | **+8** |
| Lace with Frailty / Bloodrot / Inertia | +3 | **+6** |

The fallback now refuses when a `buffNext` op already read that `+N{p}`. It
still fires for a genuine self-pump with no op — that safety net is drilled,
because deleting it outright would break a different set of cards.

**Both regressions are pinned, and both drills are proven to bite** by
reintroducing the bug and watching them fail.

### The hero BUILD is per-side too (v2.41)

The actor/perspective split (v2.24) fixed this for **zones**. It was still
wrong one layer up: `built.viseraiPassive` meant *the player's* Viserai,
because `built` was seat 0's build captured in closure.

```js
built.both[i]     // the ledger: [seat 0's build, seat 1's build]
bAct(s)           // RULES — the build of whoever is resolving
built.X           // UI ONLY — seat 0, because the UI renders seat 0
```

Five rules sites moved onto `bAct`: `viseraiPassive`, `lyathBoo`,
`iceFrostbite`, `arsenalInstant` (and `wateryGrave`/`HPOW` remain UI-side
in `playables()`). **A passive read as `built.X` inside a rules function
is the bug this fixed** — it fires for the wrong hero the moment seat 1
acts.

There is deliberately **no `bFoe`**. Nothing needs one — a passive fires
for its own hero — and a dead helper beside a live one is how `sides.js`'s
seat-hardcoded `you`/`foe` came to be deleted in v2.24. Add it when a rule
actually asks about the other hero.

`DUMMY_BUILD(deck, gear)` gives the dummy the same shape, with every
passive written out as `false` rather than defaulted — so a passive added
to `buildSide` and forgotten there reads `undefined` at the call site
instead of silently reading as false on a real hero's turn.

**Both seats equip through `defaultPicks`.** Passing `{}` for the
opponent's loadout handed Azalea all *eight* printed pieces where the slot
rules allow ~5 — and since `chainBlocked` only stops a piece re-blocking
the **same** chain, every extra piece was another free block later in the
turn. One set of slot rules governs both seats, or the opponent is
quietly stronger than printed.

**`DUMMY_INT` is gone from `newTurn`** — the refill reads `opp(s).int`
and is still the **only** refill site. When seat 1 gets a real end phase
that draw moves there and becomes turn-1-only for both seats (CR 4.4.3f);
adding it without removing this one draws twice. The **graveyard recycle
stays a dummy affordance**: a real opponent runs its deck down and has
fewer blockers, and does not yet lose for it.

### The arsenal, face up (v2.33–v2.34) — and whose "it" is it?

The trainer's end-of-turn arsenal sets cards **face DOWN**. Azalea's arrows
trigger on **face UP**, which is a different event reached only by an enabler
that says so. All three enablers are live **and, as of v3.53, actually
reachable** — the queue site sat inside `if(attacking)` and every card that
prints an arsenal put is a non-attack, so from v2.33 until v3.53 this
sentence was true about the parser and false about the game (see "A FIX FOR
ONE MECHANIC IS NOT A FIX FOR THE SHAPE"). The face-up card carries
`_faceUp`/`_upTurn` and the payload is **stamped** onto it (`_arsPow`,
`_arsGA`) so "+2{p} this turn" survives until the arrow is actually played.

**Arsenal capacity is modelled, not assumed.** Two wordings, two questions:

| printed | needs |
|---|---|
| "you may put an arrow ... into your arsenal" | a **free slot** — `arsFree(sd) > 0` |
| "**if you have no cards in your arsenal**, you may ..." | **zero** — `arsEmpty(sd)` |

They coincide at the normal capacity of 1, which is exactly why hardcoding 1
would hide the difference until a second slot existed. `arsCap`/`arsFree`/
`arsEmpty` live in `parser.js` beside `runeCount`; storage is still one card
or null, and `arsCap` is read off the side with a default so the seam costs
the migration ledger nothing.

**"IT" IS THE CARD THAT WAS PUT, NOT THE SOURCE.** Bull's Eye Bracers reads
"…into your arsenal. **It** gains +1{p} until end of turn." Both the clause
router and the whole-text self-pump fallback read that as the *equipment's*
own pump, so the bracers gained the power the arrow is printed to get — the
same wrong-subject shape as v2.30's arrow buff landing on a sword, and equally
invisible to the coverage audit, which counts the clause as consumed either
way. It is held back from `fx.self` and re-read as `arsenalPut.stamp`.

**A prompt spec only carries fields `buildPrompt` knows about.** `arsStamp`
had to be added there explicitly; until it was, the Bracers' +1 was silently
dropped. It is deliberately **not** `ops` — `prompts.js` runs no effects, and
returning it as ops would hand it to `runOps`, which applies to the *source*.
When adding a spec field, add it to `buildPrompt` or it vanishes.

**`parseHeroPower` accepts exactly one conditional shape**, the arsenal put.
It is safe because the powCard carries the ability's whole printed line and
`execute` re-reads it with `fxParse`, which does read the gate and the riders.
Do **not** loosen it further: a broad relaxation would raise the tier of cards
nothing wires, which is the "never parse ahead of wiring" rule that has already
cost a real bug. A drill pins that an unrelated conditional ability is still
refused.

**A weapon can carry a non-attack activated ability.** Death Dealer is a Bow
whose ability is a put, so `weaponCost` (which requires `": attack"`) never
claimed it and the `!isWeapon` gate skipped it. The extra door is narrow on
purpose — only an ability the arsenal reader recognises.

### Optional costs — "you may X. If you do, Y" (v2.28)

**24 pool cards are shaped like this and not one was fully read.** The rider
was deliberately skipped because paying nothing and collecting the payload is
the free-ability bug v2.04 fixed. The machinery to ask properly now exists, so
the text is read instead of skipped.

**`engine/prompts.js` — `pick` gained an `ops` rider.** With `min:0` a pick is
an optional cost; `ops` is the payload; `applyPrompt` returns it **only when
cards actually moved**. Decline and the rider does not fire — same rule the
`pay` variant already enforced, and there is a drill named for the v2.04 bug
that is proven to bite.

**`engine/parser.js` — `fx.optCost`.** The two halves arrive as *separate*
clauses (the splitter breaks on the period), so they are paired in `fxParse`
where the whole card is visible, not in `classifyClause` which sees one at a
time. The rider is classified by `classifyClause` itself, so `deal 1 arcane`
/ `draw a card` / `this gets +2{p}` all keep using the one reader.

```js
fx.optCost = {trigger, kind:"banish"|"discard", zone, filter, ops}
```

`optFilter` reads the cost's subject into a prompts.js filter from printed
**fields only** — `an aura` → `{tt:"aura"}`, `a yellow card` → `{pitch:2}`,
`a Nimblism` → `{name:"^Nimblism$"}` (anchored, so it cannot match
"Nimblism Adept"), `with cost 2 or less` → `{costLe:2}`.

**It returns `null` on anything it cannot read honestly, and the card is then
left unclaimed rather than guessed** — the golden rule applied to a cost. A
wrong guess would let a player pay the wrong thing, or pay nothing and collect.

**THE WHOLE SUBJECT PHRASE MUST BE CONSUMED, or it refuses (v2.29).** This is
the difference between reading a card and guessing at it, and getting it wrong
shipped a real bug:

> **Mounting Anger** — "banish an attack action card from your hand **with cost
> less than the number of Draconic chain links you control**"

A loose substring test saw `attack action card`, returned `{type:"attack"}` and
**silently dropped the limit**, so any attack card in hand became a legal
banish — strictly better than printed, the sev-3 "illegal play allowed"
category. Its look-alike Rising Resentment escaped only by accident, because
its *payload* was unreadable rather than its filter.

Three shapes now refuse, each pinned by a drill:

| phrase | why it is refused |
|---|---|
| `with cost less than the number of …` | a **dynamic** limit; no printed field expresses it |
| `another aura` | an **exclusion** — a field filter cannot say "not this one" |
| `a card with crush` | a **rules-text** qualifier; `promptFilter` reads fields only |

**Look-alike cards are the hazard here, not exotic ones.** Mounting Anger and
Rising Resentment share a cost clause verbatim and differ in the rider
(`it gains +1{p}` vs `it costs {r} less`) — and in both, "it" is the *banished*
card, not the attacker, so the existing `self` op is the wrong op for either.
Pinned so a future wiring pass cannot assume they are the same card.

**The printed zone wins, and it is not always at the end.** "an attack action
card **from your hand** with cost 2 or less" puts the zone mid-phrase; an
end-anchored read missed it and silently fell back to the graveyard, banishing
from a zone the text never named. Drilled.

Wired for the **`attacks`** trigger in `execute`, queued via `promptQ` (never
inline — the attack finishes resolving first) and addressed to `actorOf(n)` so
it asks whoever is swinging. `buildPrompt` returns `null` on an empty zone, so
a cost you cannot pay skips itself.

**A COST CAN BE PAID OUT OF THE ARENA (v3.18).** `destroy` joins `banish`
and `discard` as a cost verb, with the board as its zone — you cannot
destroy a card in a hand or a graveyard, and falling back to the graveyard
default would destroy a card the text never named. That makes *"an aura
**you control**"* the one phrase a seat-addressed board zone genuinely
restates, so it is consumed; `another aura`, a dynamic limit and a
rules-text qualifier all still refuse.

### "ANOTHER" IS AN EXCLUSION THE ENGINE CAN CARRY (v3.20)

`optFilter` refused `another <subject>`, which was honest while nothing
could express it. It rides as **`notSelf`** now — a STRUCTURAL fact, not a
printed field — and the discipline around it is the whole of why it is
safe:

- **the uid is NEVER in the parse.** `fxParse` memoizes on `name|pitch`,
  so one parse serves every copy of the card in a match; a uid stored
  there names whichever copy parsed first and excludes that one forever.
  The QUEUE SITE supplies it as `notUid`.
- **a `notSelf` filter with no uid REFUSES EVERY CANDIDATE.** Offering the
  source is stronger than printed; refusing is weaker and visible. Same
  question v2.04 settled for costs.
- **the uid is threaded only when the card prints "another"**, or the
  other optional-cost cards quietly lose their source as a legal choice.

**It is load-bearing on the LEAVE trigger and nowhere else.** By the time
Sigil of Silphidae's leave trigger asks, `sweepArena` has already filed
it into the graveyard it banishes FROM — an Aura among its own legal
choices. Without the exclusion it eats itself for a free arcane damage
every turn. And the exclusion is by **uid, never by name**: a second copy
of the same card is a different object and a legal choice.

**ONE PRINTED CLAUSE, TWO SCHEDULES.** "When this enters or leaves the
arena" is one sentence naming two events, so it maps to one trigger
(`entersLeaves`) that two sites answer to — `execute` when the aura
reaches the arena, `sweepArena` when its own printed clock removes it.
The name is shared; the schedules are per board, as always.

### A QUEUE SITE INSIDE `if(attacking)`, AND NOTHING THAT NEEDS IT ATTACKS (v3.20)

The only `optCost` queue site in `execute` sat inside the attacking
branch — and **every `play`-trigger optional-cost card in the pool is a
NON-ATTACK** (all three Condemn to Slaughter printings). Its printed
*"you may destroy an aura you control"* was never once offered at either
board between v3.18 and v3.20.

**No tool here could see it, and one of them was a drill.** Coverage read
the card `full` because the clause IS consumed — it counts consumption,
never whether anything asks. The fairness sweep is one-sided toward
too-strong. And `condemn.test.js` built the spec **by hand** and handed it
to `buildPrompt`, which measures the sheet rather than whether anything
opens it: **a drill that constructs its own fixture proves the fixture.**
Drive the real entry point, or pin nothing.

The three spec literals this would have created are one `optCostSpec` —
the no-mirror rule applied inside a single file.

**AND A RIDER CAN BE CROSS-SEAT.** Condemn to Slaughter's *"each opponent
destroys an aura permanent they control"* is THEIR choice, so
`foeDestroyAura` opens a prompt addressed to the other seat rather than
picking for them. That works because **`applyAnswer` ends in
`openPrompt`** — a prompt queued from inside a rider's ops opens like any
other. `min:1`, because there is no "you may" in the rider.

**~~Still to wire: the `hits` and `defends` triggers.~~ RETIRED at v3.53,
and it was stale in both halves.** `defends` was wired in v3.33 (the site
is in `afterDefenders`, addressed to the DEFENDER), and **`hits` has zero
pool cards** — measured by asking the parser which records actually set
`fx.optCost`, rather than by reading card text:

```
attacks: Fire that Burns Within · Golden Tipple · Jack Be Quick · Runic Fellingsong
defends: Crash and Bash          play: Condemn to Slaughter
entersLeaves: Sigil of Silphidae hits: (none)
```

So there was one unwired site with no customers, and a note telling the
next reader it was worth eight cards. **WHEN A NOTE SAYS A TRIGGER IS
UNWIRED, ASK WHICH CARDS SET IT** — a trigger with no card is not work,
and v3.41's rule (when you close a recorded gap, delete the record) has a
twin: when a recorded gap turns out to be empty, say so. The eight cards
`npm run gaps` files under this family are NOT `optCost` cards at all;
each needs a different COST shape — *"destroy **this**"*, *"pay
{r}{r}{r}"*, or a modal *"discard a card **or** destroy the top card of
your deck"*. See `WEEK.md`.

**Measured:** 258 → **264 full**, 35 → **33 none**. Runic Fellingsong went
none/part → full; Golden Tipple (×3) and Fire that Burns Within → full.

> **THIS SENTENCE NAMED MOUNTING ANGER TOO, AND IT IS `part` (v3.82).**
> Its trigger is `hits`, and v3.53's own measurement records that **zero
> pool cards** set `fx.optCost` on that trigger — so it never had one to
> gain. A doc claim is a test with no assertion (v3.41), fifth time; the
> way to keep a coverage sentence true is to re-run `npm run audit`, not
> to trust it.

### The priority machine, in SHADOW (v2.27)

Roadmap Phase A step 4 — *the* step that changes **control flow** rather than
field names, so it lands in two moves. This is the first.

`DawnPriority.fromTrainer(t, foeFirst)` derives the machine's state
(`phase`/`step`/`priority`/`passed`/`turnPlayer`/`firstPlayer`/`attacker`) from
the trainer's `mode`/`bphase`/`chainOpen`, and `withPriority` merges exactly
`PRI_FIELDS` into every state that passes through `setG`. **It drives nothing
yet** — `mode`/`bphase` are still the source of truth.

Two reasons that is worth a version on its own:

1. **It turned four dormant guards on.** `BAD-PHASE`, `BAD-STEP`,
   `BAD-PRIORITY` and `PRIORITY-IN-CLOSED-PHASE` all guard with `!= null`,
   and the trainer carried none of those fields — so since v2.21 they had
   **never once fired on a real game**. Now they audit every state change.
2. **It proves the mapping before anything depends on it.** Every bug this
   cycle was found by eye rather than by a red test; this is the change where
   that would have been most expensive.

`fromTrainer` lives in `engine/priority.js`, not the trainer: it is pure, it is
a statement about priority, and inside the React component no drill could reach
it. It builds state by **calling the module's own transitions** rather than
restating them, so there is one description of who holds priority when. It is
passed **no `sides`** — `toPhase` issues an action point when it sees one, and a
derivation must never touch resources.

The mapping, verified in live play:

| trainer | machine | why |
|---|---|---|
| `act`, no chain | action / **layer**, priority you | your open window |
| `act`, chain open | action / **resolution** | CR 7.6.3 — the link resolved, you may play another attack |
| `pay`,`arsenal`,`boostpick` | action / layer | UI sub-modes, still your window |
| `stack` | **reaction**, attacker you, priority you | you attacked → `attack-reaction` |
| `block`+`defend` | **defend**, turnPlayer **1**, priority **1** | CR 7.3 — see below |
| `block`+`react` | **reaction**, attacker 1, priority you | dummy passes, window slides to you |
| game over | **end**, priority `null` | CR 4.4.1 |

**The counter-intuitive one is load-bearing.** In the defend step the
*turn-player* holds priority (CR 7.3) — so while the dummy swings,
`canAct(g,0)` is **false** and `canDeclareDefenders(g,0)` is **true**.
Declaring blockers is a free, simultaneous game-state action (CR 7.3.2), not a
priority action. That pair is the whole reason the two questions are separate.

**The clock is deliberately NOT wired.** `priority.js`'s `turn` counts
player-turns and ticks on every handoff; the trainer's `turn` counts only your
own turns and is read by the escalation table *and* the score. That belongs
with seat 1's action phase, together with `newTurn`/`foeSwing`.

**What is left** is moving the consumers: replace `playRx`'s hand-rolled speed
gates and the hand-dim logic with `speedAllowed`/`canAct`, then retire
`mode`/`bphase`.

### The seeded RNG (v2.26) — `engine/rng.js`

Roadmap Phase A step 2, and its own words: *"Do not skip the seed. It is
thirty lines and it unlocks replay, drills for `Battle`, and lockstep all at
once."* Three payoffs, only one of which is netcode:

1. **Replay** — a game is its seed plus its action log.
2. **Drills** — you cannot assert on a shuffled deck; with a pinned seed you can.
3. **Lockstep** — two peers must deal the same decks from the same seed.

**Every function is pure and returns a NEW rng beside its value.** Nothing in
the module mutates and nothing calls `Math.random`.

```js
const {rng, v} = rngRoll(n.rng, 6);
n.rng = rng;            // ALWAYS store it back
```

Forgetting to store it back means the next draw repeats the last one. `rng.n`
(the draw counter) is what makes that visible — it only goes up, so a stalled
`n` between two states that should differ is the tell. It doubles as a **desync
canary**: two peers at the same action with different `n` have already diverged.

**One seed per match**, stamped in `App` when the match begins and threaded
`Loadout → Pregame → Battle` through `cfg`. The pregame throw runs on a
*derived* sub-stream (`seed + ":rps"`) so the opponent's hand cannot correlate
with the first card of anyone's deck.

Seeded: both opening shuffles, the throw, Knucklehead's d6, intimidate's pick,
the dummy's graveyard recycle. **Deliberately left on `Math.random`:** taunts,
trophy text and the random-hero button — none of them touch game state.

`rng.seed` + `rng.n` ride in the **JUDGE!!** report, so a one-line bug note is
now a reproducible game rather than a screenshot to squint at.

**`DawnGame.shuffle` is gone** (v2.26). An unseeded shuffle sitting beside the
seeded one under a *shorter* name is a trap: someone reaches for it and silently
breaks replay and lockstep with no test able to notice. Same reasoning that
deleted `sides.js`'s `you`/`foe`. Use `rngShuffle(rng, arr)`.

**Known, and left alone:** `addRunechants`'s `mkUid` fallback in
`engine/game.js` still uses `Math.random`, but every real caller and every
drill passes `tokSeq`, so it never fires. Making it deterministic would risk
uid collisions in a path that does not execute.

### ACTOR vs PERSPECTIVE — the seam (v2.24, migration v2.25)

`ROADMAP-MULTIPLAYER.md` Phase A step 1, "the whole ballgame". `you()` means
**seat 0**, not "the player acting", and today those two readings coincide only
because one seat ever acts. Two concepts have to come apart:

| | question | helpers |
|---|---|---|
| **perspective** | whose board does THIS CLIENT render? | `you()` / `opp()` / `youMut()` / `oppMut()` — **UI only** |
| **actor** | whose effect is RESOLVING right now? | `act()` / `foe()` / `actMut()` / `foeMut()` — **rules only** |

```js
const actorOf = s => s.actor||0;
const act    = s => s.sides[actorOf(s)];
const foe    = s => s.sides[1-actorOf(s)];
const actMut = n => actorOf(n)===0 ? youMut(n) : oppMut(n);   // one clone path
const foeMut = n => actorOf(n)===0 ? oppMut(n) : youMut(n);
```

`s.actor` defaults to 0, so **`act(s) === you(s)` today** and every `you`→`act`
swap is behaviour-identical *now* while being correct the moment seat 1 acts.
That is what makes this migratable a function at a time instead of big-bang.
`actor` is in `GAME_KEYS` (shared, not per-side — it *names* a seat).

**The ledger is `test/actor.test.js`**, and it works like `flatRemaining`:
`MIGRATED` functions must contain **no** perspective helper; `PENDING` ones are
pinned so the remaining work is a number, not folklore. Moving a name between
the lists must be a deliberate edit.

The ledger covers **exactly the seven functions the roadmap names** as the rules
core. Keeping that denominator honest matters — a ledger that quietly omits two
makes the remaining work look smaller than it is.

| | |
|---|---|
| MIGRATED (5/7) | `runOps`, `execute`, `resolveStack`, `tryPlay`, `takeIt` |
| PENDING (2/7) | `newTurn`, `foeSwing` |

`newTurn` and `foeSwing` are last on purpose: both are entangled with the
**dummy specifically** rather than a generic opponent (`foeSwing` *is* the
scripted `[3,4,5]` escalation; `newTurn` refills the dummy to `DUMMY_INT` every
turn to stand in for the turn it never takes). Migrate them together with
giving seat 1 a real action phase — that work replaces both behaviours anyway.

Not yet in the ledger, and smaller: `confirmPay`, `allySwing`, `dummyDefence`
also write side state. They are seat-0-only today; fold them in as they come up.

The drill slices function bodies by **anchor pairs, not brace matching** — a
brace counter that is not regex-literal-aware miscounts inside `execute`'s
regexes (the same hazard `html-balance.test.js` documents). `ANCHORS` must stay
in true file order; a drill enforces exactly that.

**A seat index hardcoded in a rules call is the same bug wearing a different
hat.** `popRunechants(n, 0, …)` popped **seat 0's** runechants whoever was
swinging — fixed in v2.25 to `popRunechants(n, actorOf(n), …)`, and a drill now
fails any migrated function that writes `sides[0]` / `sides[1]` literally.

**Watch for local names that shadow the helpers.** `tapTwice`'s third parameter
was called `act`, silently shadowing the global `act()` for that whole closure
— harmless while it is pure UI, a real trap the moment anything in there needs
the acting side. Renamed to `commit` in v2.25. Same-name-different-meaning is
the bug class `test/sync.test.js` pins for the engine; keep it out of the UI too.

**`built.*` is still the PLAYER's hero build** (`built.viseraiPassive`,
`built.runeDmg`, `built.iceFrostbite`, `built.arsenalInstant`), captured in
closure. When seat 1 acts for real, each side needs its own build — that is the
next layer after the helper migration, not part of it.

Two dead engine helpers were **deleted** in v2.24 rather than pinned:
`sides.js` exported a seat-hardcoded `you`/`foe` pair that nothing called.
Introducing the trainer's actor-relative `foe` would have made `foe` a
collision with *different semantics* (engine `sides[1]` vs trainer
`sides[1-actor]`) — the dangerous kind. So `KNOWN_COLLISIONS` **shrank** to
`["endTurn","other"]`. Prefer deleting a dead engine export over adding a name
to that list.

### Cost readers take a SIDE, not the game

`effCost(c, sd)` and `boardRed(c, sd)` are handed **one side**, because the
runechants and the board that discount a card belong to whoever is *playing* it.
Call them `effCost(card, you(s))` — passing the game would silently read side 0
for both players.

This one bit already: `boardRed` was not in the old sync guard's SHARED list and
**drifted silently** during the migration — `index.html` read `sides[0].board`
while `engine/parser.js` read the raw object, and no drill noticed. That whole
failure mode was retired in v2.20; there is only one `boardRed` now.

### The no-mirror rule (v2.20) — replaces the lockstep rule

**There is one copy of every shared function, and it lives in `engine/`.** If you
need to change the parser, the advisor, the prompt machinery or the card resolver,
**edit `engine/*.js` and only that.** `index.html` no longer contains any of it.

Historic note, because the old rule is quoted in several places: until v2.20 each
shared function existed twice — once in `engine/`, once copy-pasted into
`index.html` — and `test/sync.test.js` asserted the two bodies were textually
identical ("edit one side, mirror the other"). **That rule is dead.** It did real
work, but it only covered names someone remembered to list, which is how `makeSide`
and `freshHist` ended up mirrored and unguarded, and it doubled the cost of every
engine change. v2.20 deleted 51 duplicated definitions (−55KB, ~20% of the file).

What replaces it, all enforced by `test/sync.test.js`:

- every `engine/*.js` module is loaded by a `<script src>` tag, `parser.js` first;
- the **bridge** (plain JS, right after the data script) lifts each engine export
  into the bare name the babel blocks call — add a new export there or the trainer
  gets a `ReferenceError` no other drill would catch;
- **no engine export may be re-declared in `index.html`.** A stray
  `const fxParse = …` in the trainer would shadow the module and put us back to two
  copies with nothing watching them. This is the guard that matters.

**Two names collide on purpose** (three until v2.24), and the drill pins them so
a fourth cannot appear unnoticed: the trainer's `endTurn` (a `setG` reducer) vs
`priority.endTurn` (pure seat handoff), and the trainer's `other` (off-pitch
cards in `DeckView`) vs `priority.other` (the other seat). `you` left the list
when `sides.js`'s dead seat-hardcoded `you`/`foe` were deleted. They never meet today because the
trainer calls its own bare and would reach the engine's as `DawnPriority.endTurn`.
**Resolve them by renaming when `priority.js` is wired in** — that wiring replaces
exactly those functions, so a silent bridge there would be a genuine bug.

### The access rule — `you()`/`opp()` read, `youMut()`/`oppMut()` write

**This is a real trap, not a style preference.** The trainer copies state with
`let n = {...s}`, which is *shallow*: `n.sides` and the side objects inside it
are still the very objects React already rendered. Writing `n.sides[0].hp -= 4`
reaches back and corrupts a previous state.

```js
you(s).hand          // read  — always safe
opp(s).gear          // read  — always safe
youMut(n).hp -= 4    // write — clones side 0 into a fresh array first
oppMut(n).hp -= 4    // write — clones side 1
```

The Mut helpers return the fresh side, so
`const o = youMut(n); o.hand = …; o.grave = …` works too. Clone once at the top
of a function and every later write in it is safe — `L()` spreads only the top
level, so it carries the fresh array forward untouched. Calling a Mut twice is
harmless, just a wasted copy.

**A side field written as a top-level KEY is the other half of this bug, and
it is invisible to a read-guard.** `{...s, ward, blockH:[]}` writes to the game
object; the side keeps its old value and the write silently does nothing. Five
shipped that way in v2.18 — `ward`, `hist`, `blockH`, `blockG`, `blockRx` in
`takeIt` (so **stale defenders were never cleared after a block**) and `paySel`
in `tryPlay` (so a new payment inherited the previous pitch selection). Both
were found in v2.19 by reading the code, not by a drill.

There is a drill for it now, and it must stay **brace-aware**: a naive regex
cannot see a key that sits past a nested literal like `pending:{card,from,idx}`,
which is exactly how `paySel` hid. Write to a side only through
`youMut()` / `oppMut()`.

**When migrating more fields, whitelist the holders — never blacklist.** The
holders that carry state are `s`, `n`, `g`, `clashState`, `st`. A blacklist
would rewrite `card.pitch` / `c.pitch` (a card's pitch *value*, not the zone)
and the PARSED `d.deck` / `d.gear` (deck *definitions*). Both are landmines and
both are live in the file today.

Four drills hold this line: two fail if any flat player or opponent zone/life
reference reappears in `index.html`, one checks `NATIVE` against the trainer's
real side literals so the ledger cannot become fiction, and one asserts the two
seats declare the same keys. (`built.deck` / `built.gear` / `built.dDeck` /
`built.dGear` are the deck *builder's* locals and are exempt — not state.)

**A new field cannot escape the migration.** `test/sides.test.js` scans the
top-level keys of Battle's real state literal out of `index.html` and fails if
any one of them is unclassified. Add a field to `Battle`, give it a home in
`P_MAP` / `O_MAP` / `GAME_KEYS`.

**`engine/priority.js` — who may act, right now.**
The trainer never needed this: with one acting side, "your turn" and "your
priority" are the same thing and both are implied by `mode`. They are separate
fields here because in a two-player game the *defending* player holds priority
during the *attacking* player's turn on every link of every chain.

- Phases `start → action → end`; chain steps (CR 7.0.1)
  `layer → attack → defend → reaction → damage → resolution → close`.
  **There is no `link` step** — the CR removed it; the go again check moved
  into the resolution step (CR 7.6.2) and `close` (CR 7.7) is where the chain
  actually closes and nobody holds priority.
- `pass()` slides priority; `allPassed()` reports that everyone passed. It never
  advances on its own, because what "advance" means depends on the step.
- **`allPassed` is not the same question as "the window closed".** Every CR
  step-end rule is a conjunction — "when the stack is empty **and** all players
  pass in succession" (CR 7.3.4, 7.6.4, 4.3.4). Passing on a *populated* stack
  resolves the top layer and hands priority back (CR 4.2.2); it does not end the
  step. `windowClosed(g)` is the conjunction and `passOutcome(g)` names which of
  `hold` / `resolve-layer` / `advance` is happening. A machine that cannot tell
  the last two apart skips a whole reaction window whenever anything is on the
  stack — the defending player never gets asked.
- `speedAllowed(g,i)` names the window (`action` / `attack-reaction` /
  `defense-reaction` / `instant`) — the rule the player's hand-dim logic and
  `playRx` currently enforce by hand, stated once so both sides share it.
- Defenders are declared free and simultaneously, so `canDeclareDefenders` is
  deliberately a *separate* question from `canAct`.
- **EVERY combat step hands priority to the TURN-PLAYER** (CR 7.1.x, 7.2.x,
  7.3.3, 7.4.x, 7.5.x, 7.6.3), never to the attacking player. The module used to
  give it to the attacker in the reaction, damage and resolution steps; those
  coincide while one side ever attacks, so it was invisible — the same shape as
  `act()` vs `you()`. The **attacker** decides only *which kind* of reaction is
  legal (`speedAllowed`'s split), which is a genuinely different question from
  who holds the window.
- **The defend step has a priority window** (CR 7.3.3) and it is instants only.
  `speedAllowed` used to return `[]` there, reasoning that declaring defenders is
  free and simultaneous — true about *declaring* (CR 7.3.2), and not a statement
  that the step has no window. CR 7.3.4 ends the step only when players pass,
  and there is nothing to pass if nobody may act.
- **A closed window opens nothing.** Once `windowClosed` is true, `speedAllowed`
  returns `[]` for everyone, so `canAct` can never contradict it. `fromTrainer`
  is pinned to never derive a closed window, because `playRx` reads
  `speedAllowed` for every reaction.
- **Clock caution:** `turn` here counts player-turns (it ticks on every
  handoff, per the CR) and `round` ticks when seating wraps. The trainer's flat
  `turn` counts only the player's own turns, so it maps to `round`. The
  escalation table and the score both read it — mind this when wiring the
  dummy's action phase.

This module owns *no* zones: it never draws, never moves a card, never reads
card text. Keeping that line clean is what makes it testable without a deck.

**`engine/rps.js` + the pregame — seating is decided, not assigned.**
The winner of the throw **chooses** who goes first; they are not handed the
first turn. Ties are replayed rather than counted. `Pregame` sits between the
loadout and the first draw and passes `first` (0 = you, 1 = opponent) into
`Battle` — the same indices `sides[]` uses, so the screen already speaks the
two-player vocabulary.

---

## The sync layer — two phones, one game (Phase B)

`ROADMAP-MULTIPLAYER.md` Phase B steps 7 and 8, built **headless**: three
modules, 72 drills, and **not one line loaded by `index.html`**. Nothing in
the trainer calls them yet and no UI exists for them. `test/wire.test.js`
holds that as a ledger — every `engine/*.js` file is either in index.html's
script tags or in its `HEADLESS` list, so wiring one up without also adding
it to `test/sync.test.js`'s `MODULES` fails a drill by name.

| module | job |
|---|---|
| `engine/wire.js` | the game as one JSON object, and the fingerprint that proves two phones agree |
| `engine/net.js` | the session: handshake, sequencing, desync detection, resync, reconnect |
| `engine/actions.js` | six **blank** actions — a reference reducer with no cards in it |

### The transport: WebRTC, and why the module names neither

**GitHub Pages serves static files. There is nothing there to terminate a
WebSocket.** A `ws://` transport is not a different library, it is a backend
to build, pay for and keep awake — which is Phase C's job. WebRTC
DataChannel over a CDN-loaded P2P lib (Trystero, PeerJS) gets two phones
talking with a room code and no backend at all. Configure it **reliable and
ordered**: a turn-based game wants correctness, not latency, and `net.js`
treats a sequence gap as a dead channel rather than reassembling.

`net.js` mentions neither. It takes a `send` function and exposes `receive`;
that is the whole transport contract. `loopback()` (in-memory, with `drop`
and `delay` controls) is what the drills run on, and `wsAdapter` is Phase C's
adapter written now so the seam is proven rather than promised. A drill
scans the module — comments stripped — and fails if any transport name
appears in the code.

### Priority is the lock — except in exactly one step

Both peers run the same reducer over the same ordered log from the same
seed, which needs a **total order** on actions. The rules very nearly supply
one for free: only the priority holder may act, so there is normally nothing
to arbitrate.

**Except the defend step.** CR 7.3.2 makes declaring defenders free and
simultaneous, and CR 7.3.3 gives the *turn-player* a priority window in that
same step. So there, and only there, both seats can legally act at the same
instant. That is why one peer is the **sequencer**: it assigns the order and
nothing else. It is deliberately **not** authoritative over outcomes — both
peers run the identical reducer and both verify the result — which is what
keeps Phase C's move to a real server a *relocation of the sequencer* rather
than a client rewrite.

**No client-side prediction.** The guest waits for the commit. Prediction
buys ~100ms on a turn-based game and costs rollback.

**The drill for this has to assert PREVENTION, not recovery**, and it did not
at first. A guest that applies optimistically diverges in the defend race,
gets caught by the hash on the next commit, and is snapped back into line —
so the end states agree and a naive test goes green having proved nothing.
It now pins `desyncs === 0 && resyncs === 0`, and reintroducing the
optimistic apply makes it fail.

### What goes on the wire

Cards are **interned**, not repeated: `[dictIndex, overrides, deletions?]`,
where the overrides are exactly the fields that differ from the dictionary
entry — found by **structural diff**, not by a hardcoded field list. That is
where `uid` lives, and `_gy`, and gear's `curDef`/`destroyed`, and the
arsenal's `_faceUp`/`_arsPow` stamps. **`wire.js` reads no card text at
all**, which is what makes it survive the next parser change: a card that
grows a field ships it automatically.

With a **catalog** (`name|pitch` -> definition, i.e. the loader's own cache)
definitions do not travel and the payload drops by roughly 10x. That is also
the hazard, so it is pinned: `catalogHash` rides in the payload and `decode`
refuses a mismatch. **Two clients on different `DATA_VER` must be refused at
the handshake, not discovered on turn six.**

`decode` also refuses a wrong `WIRE_V`, a bare key with no catalog, and a
payload whose rebuild does not match the sender's fingerprint. Four
refusals, four silent desyncs that cannot happen.

### THE HASH IGNORES THE LOG, AND THAT IS NOT AN OVERSIGHT

`hash` fingerprints the **rules** state. The exclusions are load-bearing:

| excluded | why |
|---|---|
| `log`, `feed` | **the taunts are `Math.random` on purpose.** Two honest peers are *guaranteed* to differ here, so hashing them reports a desync on every single action |
| `inspect`, `boostOn` | per-client UI toggles — one player using inspect mode is not a divergence |
| `img`, `dbImg`, `prs` | art URLs: presentation, and catalog-derived anyway |

Everything else is in, `rng` included — `rng.n` is the desync canary rng.js
already names.

`JSON.stringify` cannot be the fingerprint: it preserves insertion order, so
a peer that rebuilt from a snapshot would hash differently from one that
reached the same game through the reducer, and **every reconnect would look
like a desync**. Keys are sorted and strings are length-prefixed, so no
amount of punctuation in a card's rules text can forge a structural boundary.

### `diffPaths` is the reason a desync is a five-minute fix

The roadmap: *"silent desync is the characteristic failure of lockstep
netcode and it is miserable to debug after the fact."* So when the hash
mismatches, the session keeps the state it no longer trusts, diffs it
against the snapshot that repairs it, and reports **`/sides/1/grave/0/uid`**
rather than two hex strings.

### Repair: cheap first, and `force` beats cheap

A peer that **missed** actions is sent those actions from the sequencer's
journal (~100 bytes). A peer that has **diverged** cannot be: replaying the
same log over the same wrong state reproduces the same wrong answer, and it
is already level on `seq`, so every cheap test concludes it needs nothing.
That was a real infinite repair loop — the diverged peer asked, got a
replay, failed identically, asked again. **`force` is therefore checked
first in the RESYNC handler**, before the journal branch, and a drill bites
if that ordering is undone.

### The blank actions

`pitch · pass · attack · defend · roll · endTurn`, over cards with `tx: ""`
and no keywords. **Not one card from the pool is touched**, and there is a
drill that reads every card in a match and fails on any rules text, plus one
that fails if `actions.js` ever imports the parser. A transport failure and
a card being read wrong must never be confusable.

It is a **real driver of `priority.js`** — every priority decision comes from
calling that module, nothing is restated. It is **not** the game's rules:
damage is `power - defence`, a pitch is free, and there is no cost payment.
When `judge.js` lands (Phase B step 6) it replaces this reducer wholesale;
`net.js` takes `reduce` as a parameter for exactly that reason.

**The close step is not a deadlock, and it was.** CR 7.7.1 gives nobody
priority in the close step, so **no player action can drive it** — a settle
loop that waits for a pass parks the game in a step neither seat can leave.
`priority.js` already says so (`advance` is the one step it lets through
without checking `windowClosed`); the caller has to honour it.

**Every card must land in a zone.** `invariants.js` catches a card in *two*
zones; a card in *none* just falls out of the census and is invisible to it.
So the chain's cards are filed to the graveyard at close, turn-stamped, and
a drill counts cards before and after.

### The table — `engine/room.js` and the Find opponent screen

**Wired and played across two clients over the real public relay.** The
sync layer is no longer headless: all four modules are in index.html's
script tags and in `test/sync.test.js`'s `MODULES`. As of v2.49
`judge.js`, `types.js` and `lobby.js` join them, so `wire.test.js`'s
`HEADLESS` list is **`["sparring"]`** — the policy stays off the page
because nothing calls it, and a thing that proposes actions sitting next
to a trainer with its own dummy is the second-quiet-engine hazard that
list exists to name.

**ONE CHANNEL, TWO PROTOCOLS.** The lobby and `net.js` both name a
message `hello`, so every frame is tagged `{ch:"lobby"|"net", m}` and
demuxed in `TableRoom`. An undemuxed channel hands each module the
other's handshake, and the failure reads as a transport bug rather than a
naming one.

**The net session cannot exist until the lobby readies, and the guest's
HELLO can beat it.** Both peers reach `ready` off the same message, but
one phone's React effect runs first — so `TableRoom` holds net frames in
a queue and `TableBoard` flushes them when it creates the session. Same
fix `room.js` already makes one layer down for its own sink.

`room.js` is **the only file in the engine that knows a network exists.**
It uses **PeerJS**, not Trystero, for one reason: PeerJS ships a UMD build
that loads with a plain `<script src>`, and Trystero is ESM-only, which
would mean `type="module"` and no `file://`. It is loaded **lazily**, on
the first tap of *Find an opponent*, so a `file://` page and the solo
trainer pay nothing for it.

**The table number falls out of PeerJS's model rather than being bolted
on.** A peer may claim a chosen id, so the host claims the table's id and
the guest dials it — which makes "that table is taken" and "nobody is
sitting there" real answers from the relay instead of states we invent.

Two things that are not optional:

- **The peer id is namespaced** (`dawnblade-v1-<CODE>`). The public relay
  is shared with every other PeerJS app in the world; an unqualified "42"
  would collide with a stranger's project and look like our bug.
- **The channel is opened `{reliable:true}`.** PeerJS does not default to
  it, and `net.js` treats a sequence gap as a dead channel rather than
  reassembling — an unordered channel would resync in a loop.

**The table code is the match seed** (`newMatch({seed: code})`), which is
rng.js's own stated goal: both peers derive the same seed from the same
room code without exchanging it.

**The message sink is replaceable and it buffers.** The channel opens
before there is a `net.js` session to feed, because the session needs the
`send` the channel provides — the ordering is unavoidable. Anything
arriving in that gap is held and flushed on `listen`, or the handshake is
dropped and the guest sits on "connecting" with no error to show.

**A third phone is turned away**, before its channel opens. A second guest
would become a second actor whose intents the sequencer would happily
interleave into somebody else's match.

**`mySeat`, never `seat`, in the trainer.** `priority.js` exports a `seat`
helper meaning "seat a game"; a local `seat` meaning "which chair is this
client in" is the same-name-different-meaning trap — `test/sync.test.js`
caught it on the first run of this build, exactly as it caught `tapTwice`'s
`act` in v2.25.

### THE LOBBY — `engine/lobby.js` and the four agreements (v2.49)

Between "two phones have a channel" and "two phones have a game" there
are four things to agree on, and until v2.49 there were none: the screen
connected and dropped straight into `actions.js`'s blank decks.

```
connect -> hero -> throw -> sideboard -> game
```

**IT IS NOT `net.js`, AND THE REASON IS THE WHOLE DESIGN.** `net.js`
needs a sequencer because CR 7.3.2 makes declaring defenders free and
simultaneous, so in the defend step both seats can legally act at the
same instant and somebody must assign an order. **Nothing in a lobby has
that problem.** Every message writes only its own seat's slot, and every
slot is **WRITE-ONCE** — so the reducer is a monotone accumulator: the
writes commute, a replay is refused, and two peers applying the same
messages in different orders land in the same state. No sequencer, no
journal, no sequence number. `test/lobby.test.js` enumerates all 16
interleavings and asserts one outcome rather than trusting the argument.

**Write-once is load-bearing, not fussiness.** Make a hero pick
overwritable and this diverges: seat 0 changes its mind at the same
moment seat 1 confirms, so seat 0 applies the change locally while it is
still choosing and seat 1 refuses it for arriving after the step closed.
Two phones, two heroes, **no error anywhere**. The UI holds the
unconfirmed pick in local state and sends nothing until a seat commits.

**The step is DERIVED (`stepOf`), never stored.** A stored step is a
transition, a transition has an order, and an order is the thing this
module is built not to need.

**The card-data check belongs HERE, before a hero is chosen.** `net.js`
compares builds at its handshake too, but by then both peers have already
dealt two decks from the same spec — and if the databases differ those
decks differ *silently and consistently*, which is the one failure a
state hash cannot describe usefully. A skew faults the lobby, identically
on both phones.

It **reads no card text and resolves no card**, drilled — same discipline
that keeps `actions.js` free of the parser and `sparring.js` free of
`fxParse`. A negotiation bug and a card being read wrong must never be
confusable. The caller builds the decks.

### `build.buildMatch` — two seats, one spec, two phones

Nothing about a card crosses the wire. The lobby ships two hero keys, two
loadouts, a seating call and the table code; each peer runs `build.js`
over its **own** database and arrives at an identical state. Three things
make that deterministic, and each is a real way to break it:

1. **the stream is SEAT-SPECIFIC** (`buildSeed(code, i)`). One stream for
   both seats is reproducible and still wrong — it makes seat 1's deck
   the continuation of seat 0's, so a change to seat 0's cuts reshuffles
   seat 1.
2. **the uid counter is SHARED and threaded in seat order**, so no card
   in the match repeats a uid. A repeat is `CARD-IN-TWO-ZONES` wearing a
   disguise — the census works by uid. The cost is that a cut on one seat
   renumbers the other's; that is invisible to both peers and pinned in
   both directions so neither half can be "fixed" without a decision.
3. **the seats are built in INDEX order, never the local client's.** A
   build order derived from who is hosting produces two different games
   from one spec, visible only as a turn-one hash mismatch. Drilled by
   reading the source for `host`/`mySeat`.

### THE SNAPSHOT HAS TO FIT DOWN THE PIPE (v2.49)

**The bug no drill in this project could see, found by opening two
browsers.** The opening snapshot measured **97KB**; a WebRTC data channel
drops a message that size **with no error at either end**; and the guest
then sat in `handshaking` forever holding a board that looked perfectly
correct — because it had built the same opening itself from the lobby
spec. All 765 drills passed. "Correct but too big to send" is not a shape
any of them ask about.

| what was wrong | cost |
|---|---|
| `newMatch` retained the build's `deck`/`gear` — **construction inputs**, already dealt into `sides`, so the same 43 cards were in the game twice | 62KB of 67KB |
| the session was given no **catalog**, so every card shipped its full definition rather than a bare `name\|pitch` key | the rest |

Worst case over all 225 matchups is now **13.7KB**, and
`test/table.test.js` pins a **16KB budget**. What a build is kept *for*
is the printed passives a rules site reads through `bAct`; those stay,
and a drill asserts they survived the strip.

**A handshake that stalls now says so on screen.** The failure was
invisible precisely because every visible thing was right, so the
session's status is polled onto the board and `window.__dawnTable.report()`
gives status, seq, hash and counters on either phone — the same reasoning
as JUDGE!! in the trainer.

### THE TABLE IS THE TRAINER'S BOARD (v2.50)

The table renders the same three flick screens, armour grid, hero row,
hand rail, two-tap peek and action bar as solo play. That is not polish:
**in a training sim the layout is the lesson**, and a player who learns
on one board and then sits at a debug panel learns the game twice.

**Drawing a seat twice is the no-mirror rule one layer up.** These are
pure, props-only, and BOTH boards render them — the trainer was migrated
onto them in the same pass and verified byte-identical against the
deployed build:

| component | what |
|---|---|
| `ArmorGrid({gear, cell})` | four slots, the empty-slot skeleton and the grid areas; `cell` supplies the occupied tile so each board keeps its own tap |
| `DeckPitchCol({deck, pitch, title, hidden})` | deck back + pitch list; `hidden` shows a pile's SIZE and not its contents |
| `InPlayRow({entries, chips, cell, empty})` | the arena |
| `GravePane({sd, who})` | graveyard / banish / soul |
| `usePeek(resetKey, inspect, onInspect)` | the two-tap peek, with the stale-peek drop. **TABLE ONLY — `Battle` still has its own `peek` state and its own `tapTwice`** |
| `PeekDock({card, verb, onClose})` | the docked preview: the `pointer-events:none` wrapper AND the `--peekbot` measurement that keeps it off the rail |

**THIS TABLE WAS PARTLY FICTION UNTIL v2.52, AND IT COST A BUG.** `PeekDock`
was listed as shared while `Battle` rendered a hand-copied duplicate of its
markup — so the measurement that positions it was added to one board and not
the other, and the table's preview sat on top of its own hand rail. `Battle`
now renders the component. **`usePeek` is still not shared**, and it is written
down as not shared rather than aspired to: `Battle` keeps its own `peek` state
and its own `tapTwice` (which reads `g.inspect` and zooms differently). A row
in this table is a claim about the source; check it before trusting it.

**WHAT IS NOT SHARED IS THE STATE LANGUAGE.** The trainer speaks
`mode`/`bphase`; the table speaks `phase`/`step`/`priority` out of
`priority.js`. Those are the two things the Phase 1 rebuild exists to
separate — sharing a few more lines of JSX by folding them back together
would undo it.

**THE ADVISOR IS AT THE TABLE AS OF v2.83**, and the reason it was not
is worth keeping because the shape recurs. This section used to say it
"would coach card text that does not resolve here" — false since v2.77.
What was actually missing was the **window**:

> `advise` read `g.mode`. **judge.js seeds `mode` into its opening state
> and never writes it again**, so a table game carries `mode:"act"` from
> the first draw to the last point of life. The advisor would therefore
> not FAIL — it would coach, confidently, off a frozen field, in every
> step of every turn. Sev-2, the category the player TRUSTS.

`advisor.advView(g, seat)` derives the window from the CR machine and
asks `priority.js` for `canDeclareDefenders` rather than restating it.
**Both boards pass the window explicitly and `advise` REFUSES without
one** — a fallback to `g.mode` relocates the silent wrongness rather
than removing it. `incoming` comes off `pend.total` for the same reason:
judge never writes `g.incoming` either.

**Local sessions and seat 0 only**, both stated in the source: `advise`
reads its own hand through `you(g)` = `sides[0]`, so deriving the window
for seat 1 would coach the wrong player's hand. Across a network the
seat opposite is a PERSON, and `advCardOut` prices your line against
their gear and hand — turn it on for a person only as a deliberate call.

**A LOCAL WIN SCORES AND PULLS A TROPHY (v2.83).** `WinPanel` stays out
of a *networked* game — "a trophy handed out for beating a person would
quietly devalue the case" — but v2.81 changed who sits opposite: a seat
the dummy fills is always the vanilla pile, so a local win is over the
same punching bag, scored the same way (`turn + wasted`, and `wasted`
has been kept for both seats since `priority.endTurn` fizzled both).

**BOOST IS AT THE TABLE AS OF v2.84** — judge asks the additional cost,
`effects.js` already resolved it, and `parser.printedKw` keeps a card
that only MENTIONS boost from being offered it. What stays trainer-only
is the boost TOGGLE (a UI affordance, not a rule) and the **next-swing
prediction**, which reads the `[3,4,5]` fabrication — a card-playing seat
has no such number, so it is dropped rather than ported.

**A DEAD BUTTON READS AS A BROKEN SCREEN, NOT AS A RULE.** CR 7.3.3 gives
the turn-player priority in the defend step while the defender declares,
so the defender genuinely cannot pass until the attacker has. A greyed
"Done defending" looks like a bug; the bar says *"declare your blockers —
{them} still holds priority"* instead. Same reasoning as naming a refusal
rather than dead-tapping.

**`gearDef` returns 0 for a piece that prints no defence**, so passing it
straight to `CardFrame` paints a blue `0` on every sword. Ask whether the
piece has a printed or current defence at all — `gearBtn` always did.

**`WinPanel` is deliberately NOT reused at the table.** It says "DUMMY
DESTROYED" and pulls a random trophy; a trophy handed out for beating a
person would quietly devalue the case.

### What the table does NOT do yet, and why

**CARD TEXT DOES NOT RESOLVE.** Worth stating plainly because the screen
looks finished:

**CARD TEXT RESOLVES AT THE TABLE AS OF v2.77.** The paragraph that used
to sit here said it did not, and that was true for three versions. The
table now calls `engine/effects.js` — the one copy of the semantics —
through `judge.js`, which supplies the context and adds none of its own.

> **AND THE SENTENCE THAT FOLLOWED — "prompts are answerable there too
> (v2.78)" — WAS FALSE FOR SIXTEEN VERSIONS (v4.44).** `judge.js` has
> carried the four prompt ACTIONS since v2.78 and **the table had no
> sheet**: measured, the word "prompt" did not appear once in
> `TableBoard`. A doc claim is a test with no assertion (v3.41), and this
> one described a whole interaction layer. **A prompt sheet exists on both
> boards now** — see "THE PROMPT SHEET IS ONE BODY" below.

`Battle` is untouched by all of it and remains the regression harness.
Its retirement gate — those five drills passing while driving
`judge.reduce` — **is met as of v2.80**; what still stands between here
and deleting anything is `Battle`'s 97 `mode`/`bphase` references.

`foeSwing`'s `[3,4,5][(turn-1)%3]` escalation still drives the **solo**
dummy. It is untouched here and is retired by step 3 of the remaining
order, together with the rest of `Battle`'s combat closures.

### Known limitation, stated honestly

**Both peers hold full state, including the opponent's hand.** That is
`ROADMAP-MULTIPLAYER.md` fact 4's deliberate Phase B position — the social
contract does the work between friends — and it is not fixable by redaction
here, because a peer that cannot see the state cannot run the reducer.
Hidden information needs Phase C's authoritative server. Do not present the
current layer as cheat-resistant.

---

## Editing conventions

When making many edits in one pass, apply them **resiliently**: record misses to a
list and continue, then write the file and print the misses. Never abort the whole
batch on one bad anchor — that discards all the good edits. (With Claude Code editing
files directly this matters less, but the principle stands for scripted passes.)

---

## The two-tap card interaction (v2.19)

A card in the rail is 80px wide — unreadable on the phone this is played on.
So **every tappable card peeks first and commits second**:

1. first tap → the card renders large above the action bar, with its name and
   a verb telling you exactly what the second tap will do;
2. second tap on the *same* card → commits.

One helper, `tapTwice(card, verb, action)`, serves all of it, and `peekables()`
is the lookup the preview uses — it must span **every zone a tap can originate
in** (hand, arsenal, gear, powCards, board) or the preview silently fails to
render while the tap still arms. The verb is captured at tap time and the peek
is dropped on any `mode` / `bphase` / `turn` change, so it can never go stale.

Verbs in use: *play · pitch · unpitch · defend · react · set in arsenal ·
swing · activate · use the hero power · play from the graveyard · play from
banish · full card*. Peeking is allowed on cards you cannot legally play —
looking is free — the second tap simply does nothing.

**A FULL-WIDTH OVERLAY MUST NOT TAKE POINTER EVENTS (v2.36).** `.peekwrap` is
fixed, full width and mostly empty; with `pointer-events:auto` that empty space
covered the hand rail on a **393x852 phone**, so the second tap hit the
wrapper's dismiss handler instead of the card and **no card in hand could be
played**. It is invisible on a tall window, which is why it survived so long.
The rule is `pointer-events:none` on the wrapper and `auto` on its children.
**And it must sit ABOVE the rail, not over it (v2.37)** — not eating the tap is
not the same as not hiding the cards. `--peekbot` is measured off the live rail;
a hardcoded offset was wrong the moment the layout changed, which is exactly how
this shipped.
**Test at phone dimensions, not a tall desktop window** — this class of bug
only exists there.

**THE MEASUREMENT BELONGS TO `PeekDock`, NOT TO A BOARD (v2.52).** It sat in a
`uE` inside `Battle`, and the table — which renders the same component — never
ran it, so its dock fell back to the CSS's flat `112px`. On the hand screen at
393x852 the rail spans y 628..754 and the right offset is **233px**; at 112px
the preview lands *inside* the rail, and `.peekwrap>*`'s pointer events (v2.36's
own fix) then hand the tap to the wrapper's dismiss handler. The card un-peeks
and nothing happens — reported from a real table as *"pitching from the 3rd/4th
card silently does nothing"*.

**The mirror was the defect.** `Battle` rendered a hand-copied duplicate of the
dock's markup rather than the shared component, which is how the positioning
came to exist in one and not the other with nothing watching. Same rule as the
engine's, one layer up: **one `.peekwrap` in the file, both boards render
`PeekDock`**, and a drill pins both counts.

**It is TRACKED per frame, not sampled once.** The rail is still moving when the
tap that opens the preview lands — measured in that tick the offset came out
146px against a rail that settled at 628. A scroll listener does not cover it
and this was tried: **the rail slid 86px with `scrollTop` unchanged**, moved by
content above it settling. There is no provably complete list of events that
move it, so while the preview is open it re-measures every frame and writes only
on change; a rail that has flicked off screen returns to the flat clearance
rather than being chased off the top of the viewport. (`requestAnimationFrame`
does not run in a hidden tab, so verifying this in a background browser pane
needs a forced frame — a screenshot will do it.)

Two deliberate exceptions: with **inspect** on, one tap opens the full modal
(that is what inspect is for); and the **opponent's** gear opens its card on a
single tap, because it is not actionable and there is nothing to commit to.

An **equipment ability peeks as its `powCard`, not the piece** — the ability's
text is what you are deciding about. Those powCards also inherit the parent
piece's art (`img`/`dbImg`), so the rail shows iron rather than a text
placeholder.

---

## The guard rails (v2.21) — `engine/invariants.js`

**A judge that audits the STATE, not the cards.** Every bug that shipped this
cycle was found by eye or in play, never by a red test — crumbling auras that
came back, defenders never cleared, a pitch selection carried into the next
payment. They share a shape: the state reached a condition the rules of Flesh
and Blood do not permit, and detecting it needed no card text at all. It needed
somebody to look at the board and say *that card is in two places at once*.

```js
DawnInvariants.check(game)   // [{code, severity, msg, where}]
DawnInvariants.errors(game)  // severity "error" only — a rule is broken NOW
DawnInvariants.assertClean(game, "takeIt")   // throws, for drills
```

**It is wired into `setG`**, which is the single funnel every state change in
`Battle` passes through, so every play in a real game is audited. It **never
throws** in the trainer — a violation must not cost a player their game, so it
logs, records to `window.__dawnJudge`, and keeps running. Read the console.

What it enforces, with citations where the CR is the source:

| code | what |
|---|---|
| `CARD-IN-TWO-ZONES` | the crumbling-aura bug, exactly |
| `CARD-DUP-IN-ZONE` | same uid twice in one zone |
| `SIDE-FIELD-ON-GAME` | the v2.18/v2.19 bug class: a per-side field written as a top-level game key, so the side kept its old value |
| `DEFENDER-REUSED-ON-CHAIN` | CR 7.3.2b — a card already defending cannot be re-declared |
| `PRIORITY-IN-CLOSED-PHASE` | CR 4.2.1 / 4.4.1 — no priority in the start or end phase |
| `NEGATIVE-RES` / `NEGATIVE-AP` | CR 4.4.3e — points are lost, never owed |
| `SIDES-ASYMMETRIC` | a second human cannot occupy a seat of a different shape |
| `ZONE-NOT-ARRAY`, `ARSENAL-SHAPE`, `NAN-FIELD`, `BAD-PHASE`/`BAD-STEP` | structural |

Verified against real state, not just fixtures: driven to turn 3 in a live game
it censused 86 actual cards and reported clean, and duplicating one real card
into the graveyard produced the exact `CARD-IN-TWO-ZONES` report. **When adding
a zone or a per-side field, check the census still sees it** — a zone the census
misses is a false negative, which is worse than no guard at all.

---

## Printings — every card wears its Silver Age face (v2.35)

> **A GUARD THAT PINS AN ANOMALY LEGITIMISES IT (v3.13).** `printings.test.js`
> asserted exactly ONE non-Silver-Age card and named it — Enigma Chimera at
> pitch 2, "the single genuine exception". Accurate, and it was a SYMPTOM:
> SEN prints Chimera at red (SEN010) and blue (SEN021) and never at yellow,
> so the card was a **deck-list transcription error** displacing two blue
> copies. The deck still totalled 55, so every count-based check passed.
>
> **Reported by a player checking fabrary — no tool here could find it.**
> (v3.14 gave it partial coverage: `decks.test.js` now diffs every list
> against its hero's own set in both directions — a card at a pitch the set
> never printed, and a set card absent from its deck. Partial because a
> precon legitimately holds shared cards from OTHER Silver Age sets, so it
> can only speak about the hero's own. Still not a substitute for the
> printed product.)
> The audit reads card text, the fairness sweep compares a card to its own
> printing, `decks.test.js` counts to 55; a wrong card of the right count is
> invisible to all three. The only oracle for "is this the RIGHT card" is the
> printed product. The floor is zero exceptions now, and it bites.

`resolveEntry` used to fall back to `pr._first`, which is whatever printing the
card database listed first — arbitrary order, not a choice. An Azalea deck
showed GEM, 1HP, PEN and DDD art side by side.

`cards.js pickPrinting` resolves in this order, and each step earns its place:

1. **an explicit code on the deck entry** — the author's deliberate choice, and
   it wins even when the database has no record of that printing (the
   constructed CDN path is then the answer). This is what keeps the
   **Dawnblade** on `MPW156-MV`. Before the precedence fix it silently reverted
   to SDO002 — the choice overridden without a word.
2. **this hero's own Silver Age set**, read off its printed code (`SAZ001` →
   `SAZ`). 467 of 503 deck entries land here.
3. **any Silver Age set** — shared cards not printed in this hero's precon.
4. **`_first`** — the honest last resort. Exactly one card reaches it: Enigma
   Chimera at pitch 2 has no Silver Age printing at all, and inventing one
   would be inventing a card face that does not exist.

**The Dawnblade is the only Marvel card in the pool, and a drill enforces it.**
`mapDbCard` carries `prs` (one image per set, first printing per set wins since
foiling and art variations share a URL) — and the loader in `index.html`
mirrors it, so **change both**. Bump `DATA_VER` when you do.

## Rules fidelity

This is a rules-accurate sim, judged to pro-tour standards. Combat follows the
Comprehensive Rules: Attack → Defend → Reaction → Damage → Resolution.

### The turn structure, against the CR (v2.35)

Grounded against `rules.fabtcg.com/en/cr/04-game-structure/`. **CR 4.4.3 is an
ORDERED procedure and the order is load-bearing.** The trainer ran `e → c → b
→ f` with two steps missing entirely:

| CR 4.4.3 | step | before v2.35 |
|---|---|---|
| a | all allies' life resets to base | **never happened anywhere** — `resetAllyLife` was exported, bridged, and called by nothing |
| b | turn-player may arsenal | ran *after* (c) |
| c | pitch zones to the bottom of their decks | ran *before* (b) |
| d | turn-player untaps all permanents | folded into the *next* turn's setup |
| e | **ALL players** lose action and resource points | only the turn-player |
| f | turn-player draws to intellect | ✓ |

(d) and (e) are invisible while one seat acts and are **real two-player bugs**
the moment a second seat has a turn between yours: a permanent would stay
tapped through the opponent's turn, and a hero who banks a resource during your
turn would keep it.

Each step is marked `CR 4.4.3<letter> —` in `endTurn`/`afterArsenal` and a
drill asserts they appear **in that order**. Reordering them is a rules change,
so it must be a deliberate edit to that drill.

**The action point is issued at the beginning of the ACTION phase** (CR 4.3.2),
behind a real start phase (CR 4.2) where nobody holds priority (CR 4.2.1).

**The arsenal set is an END-PHASE step, not an action.** `fromTrainer` mapped
`mode:"arsenal"` to the action phase with the player holding priority, which
CR 4.4.1 forbids — and which `PRIORITY-IN-CLOSED-PHASE` could never catch while
the mapping itself said otherwise. A guard cannot fire against a derivation
that disagrees with it.

**Every end-phase step announces itself in the log, including when it does
nothing.** In a training sim the sequence *is* the lesson.

### Activating a card in the arena (v2.35)

Gear has carried a `powCard` for a long time; a permanent on the board never
did, so the board's `onClick` opened the zoom modal for anything that was not
an ally and **Energy Potion** and **Timesnap Potion** (both "Destroy this: …")
were decoration. `boardPow(b)` — **`build.boardPow` since v4.47**, because a
builder inside a React closure is why `judge.legal` had no arena-ability branch
at all — builds one lazily, keyed `"bp"+uid` so it cannot
collide with gear's `"gp"+uid`, and `execute` pays the destroy cost into the
turn-stamped graveyard. **`peekables()` must include it** or the preview
silently fails while the tap still arms.

Allies keep `allySwing`: their attacks are costed (`{r}`, `{t}`) and belong
with the attack-target wiring (CR 1.4.5), which is a bigger job.

### A reaction belongs to the reaction step, and to ONE SEAT in it (v2.40)

| CR | |
|---|---|
| 8.1.2a | an attack reaction "can only be played/activated by a player who **controls the attack** during the Reaction Step of combat" |
| 8.1.3a | a defense reaction "can only be played/activated by a player who **controls a hero as an attack-target** during the Reaction Step" |

**The reaction step is TWO windows, not one.** `engine/priority.js`'s
`speedAllowed` has split them by attacker since v2.27 — that is the *seat* half
of the rule and it was already right. `DawnParser.rxAllowed(card, window)` is
the *card* half, and it did not exist:

```js
rxAllowed(c, "attack-reaction")   // isAR(c) || a scripted instant
rxAllowed(c, "defense-reaction")  // isDR(c) || a scripted instant
```

Three things were wrong before it:

1. **`tryPlay` accepted a reaction in the ACTION phase — 23 pool cards.** It
   only asked whether `fxParse` found something playable and never read the
   printed type. Reduce to Runechant minted a runechant on your own turn; the
   Warrior reprise attack reactions fired with no attack to react to. Sev-3
   *illegal play allowed* — the player wins games they should lose.
2. **The attack window admitted any non-attack with a pump**
   (`!isAttack(c) && fx.self>0`), which let three plain **Action** cards —
   Flying High, Hit and Run, Cutty Shark — into the reaction step.
3. **Five hand-rolled copies of the same test** (`playRx`, `playRxA`,
   `handAct`, `handCell`'s dim, `playables`' arsenal row). **The dim drifting
   from `playRx` is a card that looks playable and does nothing when tapped**,
   which is the failure mode this codebase cares most about. All five now ask
   `rxAllowed`, and `fx.dr` is `isDR`'s answer rather than a second regex.

**The one line in `rxAllowed` that is not a citation** is `fx.ops.length > 0` on
the instant branch: an instant the parser reads nothing from would arm the tap
and then do nothing. That is a trainer decision about dead taps, not a rule, and
it is commented as such.

Refusals **name the window** in both directions rather than dead-tapping, and
`advisor.js` no longer offers a reaction as an action-phase candidate — coaching
a play the game then refuses is worse than not coaching it.

### The action point is an ACTION's cost, not a per-play tax (v2.39)

**An instant costs no action point, and until v2.39 every one of them ate the
turn's action.** Reported from the table. Three CR rules, and the engine now
states them in exactly one place — `DawnParser.costsAP`:

| CR | |
|---|---|
| 8.1.1 | "An action card/activated ability has the additional asset-cost of one action point to play/activate." |
| 8.1.6 | an instant "can be played/activated any time the player has priority" — **no such cost** |
| 5.3.5 | "If the layer has go again, the controlling player **gains** 1 action point." |

Two sites were hand-rolling the answer: `tryPlay` refused *any* play at 0
action points, and `execute` settled every non-attack with `ga ? keep : -1`.
Energy Potion ("Instant - Destroy this: Gain {r}{r}") therefore spent your
action to gain two resources, and Achilles Accelerator ("Instant - Destroy
this: **Gain 1 action point**") netted to zero — the equipment did nothing at
all. 24 instant cards and 26 "Instant - …" abilities are in the pool.

**Coverage cannot see this class of bug and neither can the fairness sweep.**
Every affected card reads tier `full`: the text was read correctly and then
*charged* wrongly. The sweep is deliberately one-sided (stronger-than-printed
only), and this was a card being **weaker** than printed.

The arithmetic is deliberately spelled out rather than folded back into a
ternary, because **go again is a GAIN, not a refund**:

```js
const apCost = costsAP(card) ? 1 : 0;
actMut(n).ap = act(n).ap - apCost + (ga ? 1 : 0);
```

For an action that is spend-then-gain — the familiar "kept", identical
arithmetic to before. For an instant it is a genuine **+1** (CR 5.3.5), which
no `keep`-shaped expression can say.

**THE DOUBLE-FACED TYPE LINE IS WHAT KEPT THE FIX HONEST.** `isInstantT` tested
the whole printed line, and both pool DFCs print *"Runeblade Action // Earth
Instant"* — so `Arcane Seeds // Life` and `Burn Up // Shock` read as instants.
You play the **front** face; the back is reachable only by melding. Exempting
them would have handed two real action cards a free action point: strictly
stronger than printed, which is the direction that steals games. `frontFace`
splits on `//` and `isAR` reads it too, for the same reason. When a helper
answers a question about *the card you are playing*, ask it of the front face.

`advisor.js` no longer returns "End turn — action point spent." the moment the
point is gone; it filters its candidates to what is still legal (instants, plus
the ally swing the trainer models as free and says so in the log).

### Pitching is on demand, never proactive

**Ruling (user, 2026-08-01):** you cannot pitch to bank resources. The pool is
filled only when an activation costs more than you hold — and then you are
given the chance to pitch **or to cancel the activation**. Resources in the
pool are spent first, and whatever is left clears in the end phase (CR 4.4.3e).
`tryPlay` → `mode:"pay"` → `confirmPay`/`cancelPay` is that flow, and every
activation route must go through it: cards, weapon swings, equipment abilities
and now arena abilities.

### Four CR violations fixed in v2.21 — read these before touching `priority.js`

Found by grounding `engine/priority.js` against the actual CR
(`rules.fabtcg.com/en/cr/04-game-structure/` and `/07-combat/`):

1. **No priority in the start or end phase** (CR 4.2.1, 4.4.1). `priority` is
   now legitimately `null` there — that is a real value meaning "nobody may
   act", not "unset". `give()` refuses to grant it in a closed phase, and
   `toPhase("action")` is what hands it over (CR 4.3.3).
2. **The defend step gives priority to the TURN-PLAYER, not the defender**
   (CR 7.3). Counter-intuitive but explicit: declaring defenders *is not
   playing* them (CR 7.3.2) — it is a free, simultaneous game-state action, so
   it is not a priority action at all. That is exactly why
   `canDeclareDefenders` is a separate question from `canAct`.
3. **BOTH players' floating resources fizzle** (CR 4.4.3e: "All players lose
   action/resource points"). Only the turn player's did. Invisible today (the
   dummy never floats a resource) and a **real two-player bug**: a Wizard who
   banks a resource off Spellfire Cloak during *your* turn must lose it at the
   end of *your* turn.
4. **The action point is issued at the beginning of the ACTION phase**
   (CR 4.3.2), not handed out in the end phase. `makeGame` therefore opens with
   neither seat holding one.

The CR's end-phase procedure is a **fixed order** (CR 4.4.3) worth checking
`newTurn` against: ally life resets → arsenal → *all* players' pitch to deck
bottom → untap → *all* players lose points → turn player draws to intellect.

### The first-turn draw (CR 4.4.3f) — fixed in v2.22

> "If it is the first turn of the game, **all other players** draw cards until
> the number of cards in their hand is equal to their hero's intellect."

On turn one **only**, the non-turn player refills too. This is what pays the
second player back for blocking the opening swing, and the opponent-first
opening never did it — so going second cost an extra swing **and** left you
short-handed for your first action phase. That is a large part of why
opponent-first played harder than it should; retune with a play session.

The dummy's side of this is over-generous rather than missing: `newTurn`
refills it to `DUMMY_INT` every turn, which stands in for the turn it never
takes. When it gets a real action phase (roadmap item 3), that refill must move
to the end of *its* turn and this rule becomes turn-1-only for both seats.

---

## Runechants are AURAS, not a counter (v2.23)

The printed token, verbatim:

> **Runechant** — "Runeblade Token - Aura"
> "When you play an attack action card or activate a weapon attack, destroy
> this and deal 1 arcane damage to target opposing hero."

**It is an aura in the arena, and that is load-bearing rather than flavour.**
Seven pool cards ask about auras generically — "if you control 3 or more auras"
(Goon Beatdown, Goon Tactics), "you may destroy an aura you control" (Condemn to
Slaughter ×2), "whenever you play an aura" (Magmatic Carapace), "if you've
played or created an aura this turn" (Runerager Swarm, Shrill of Skullform, Hit
the High Notes). While a runechant was a bare integer on the side, **none of
them could see it**: it could not be counted and it could not be destroyed.

So the **board is the single source of truth** and the count is derived:
`DawnParser.runeCount(sd)` / `auraCount(sd)` read `sd.board`. There is no
`sd.rune` field any more — a drill would fail if one came back. `effCost` reads
the board too, so "costs {r} less for each Runechant" still works.

That they now render the **real token art** on the board instead of the text
chip "Runechant ×2" is a *consequence* of the model being right, not a separate
fix — the board renders its entries with `CardFrame`. `built.runeCard` is the
token built from the database record (never invented), and `runeApprox` still
reports when the token is missing from the pool.

### Two rules fixes that fall out of the printed text

1. **The trigger fires on PLAY.** "When you *play* an attack action card…" — a
   runechant that did not exist at that instant never triggered for it. So one
   created *by* the attack (Viserai's rite on a Runeblade attack, a verse
   counter unwinding, an on-hit forge) **survives to the next swing**.
   `execute` captures `runeAtPlay` before the card does anything and pops only
   that many. This was a known approximation for several versions.
2. **The arcane resolves BEFORE the attack's damage.** A triggered ability goes
   onto the stack *above* the attack that triggered it, so it resolves first —
   before the defend step even. The pop therefore happens at **declaration** in
   `execute`, not in `resolveStack` where it used to land after the attack's own
   damage. Arcane bypasses equipment, so it goes straight past the block wall.

Each token is its own source and there is no "you may" in the text: they all
pop, mandatorily, each dealing its own printed damage.

### Token uids must be namespaced

`tokSeq` counts from 1 and so does the loadout's card numbering, so a raw
counter **collides with a real card**. The first runechant minted took uid 1 and
shared it with a deck card; the invariant judge caught it in live play as
`CARD-IN-TWO-ZONES` — exactly the job it was built for. `addRunechants` now
prefixes the uid itself (`"rune"+seq`) so no call site can repeat it, and there
is a regression drill. The other token sites prefix by hand (`"tok"`, `"chi"`,
`"mk"`); keep that convention.

**FROSTBITE FOLLOWED IT IN v2.74** — same move, same reason, and the same
blindness beforehand: it was an integer `frost` on the side that NOTHING read
(not `effCost`, not effects.js), written by one hardcoded line in `foeTurnIce`,
so Frost Spike's "create a Frostbite token" resolved to nothing at all. It is
`parser.frostCount` off the board now, the tax lives in `effCost`, and the two
expiries — on any play or activation, and at the beginning of the controller's
end phase — are `execute` and `DawnEffects.thawFrost`.

**THEY ARE ALL BOARD AURAS AS OF v3.09.** Bloodrot Pox and Frailty were the
last two counters, and the note that used to sit here — "nothing in the pool
counts them as auras yet" — was the wrong test. Both print `Generic Token -
Aura`; the question is what the CARD says, not what another card asks about
it. Nine pool cards create them across three heroes, and every one says
"under their control", so **the token sits with the hero it hurts.**

Most of what building them took was DELETING the two parser lines that
intercepted them: the generic token rule underneath already routes the side
correctly. The counters were the thing taking the token's place.

Both were also wrong in the direction that steals games, and RULING (user,
2026-08-19) was to build both to print:

| | the counter did | the card prints |
|---|---|---|
| `fra` | a blanket −1 to ANY incoming swing | −1 to attack actions played **from arsenal** and to **weapon** attacks. From hand is untouched |
| `rot` | an unavoidable, **never-expiring** per-turn drain | a ONE-SHOT at your end phase, and you may pay `{r}{r}{r}` to shrug it off |

`fra` was never once SET in a real game — its only source, Frailty Trap, read
`none` until v3.08 — so the storage convention it used was untested rather
than settled, which is why replacing it cost nothing.

**A PAYMENT WITH NO WINDOW TO PAUSE IN RESOLVES INLINE.** CR 4.4.1 gives
nobody priority in the end phase, and `openPrompt` drains at the tail of
`execute`, which the end phase never calls — so a queued prompt there is
**silently** never shown. The first build of Bloodrot did exactly that: the
feed said "it pays out as it goes" and no damage landed. `selfPayOr` pays
from **floating resources only** and never pitches on the player's behalf:
three cards for 2 life is usually a losing trade, and a training sim that
quietly makes it is teaching bad play. Floating resources fizzle at CR
4.4.3e anyway, so spending them costs nothing the player was keeping.

> **SUPERSEDED AT v5.71 — the end phase can ASK.** The paragraph above is the
> v3.09 reasoning and its facts still hold (no priority in the end phase; a queued
> prompt that nothing drains is silently never shown; floating resources fizzle at
> CR 4.4.3e so spending them is free), but "floating only, never pitches" is no
> longer the rule. The wall was plumbing, not the CR: a pay sheet is a choice inside
> a resolving effect, not a priority window, so `judge.doEndTurn` opens the queue
> after the beginning-of-end-phase triggers and HOLDS the phase on `endHold` until
> the last sheet drains (`reduce` resumes at (a)); the trainer's `_endPending` rides
> `openPrompt` as `_wallPending` does, for the player's end phase and the dummy's.
> `selfPayOr` pays floating without asking, ASKS when floating plus pitchable hand
> reaches the cost, and says why when nothing can. The pitch is `autoPitch`'s
> `exact` (spec field `exactPitch`): the advisor's own `advBestPitch` (least waste,
> then least value lost, then fewest cards — what `parser.pitchExcessWhy` demands of
> a hand-picked pitch: take any card back and the cost goes unpaid), because the
> cheapest-first greedy would pitch red, red, blue (five for three) where one blue
> is the price. Pitching
> in the end phase is cheaper than v3.09 assumed — pitched cards go under the deck
> at CR 4.4.3c and (f) draws back up to intellect — so the AI answers with the pay
> sheet's one policy (`payPolicy`), unchanged. Record: `end-phase-unless-floating-only`
> (closed). Drills: `test/endpay.test.js`.

**`selfPayOr` is not `payOr`.** `payOr` is Cold Snap's shape ("target hero
may pay") and bills `1-actorOf(n)`; this bills the actor. Same self/foe
pairing `selfDiscard`/`foeDiscard` keep, and mixing them up hands the bill
to the wrong player behind a plausible-looking prompt.

---

## Attack targets (CR 1.4.5) — wired in `judge.js` (v2.45), at the TABLE (v4.45), trainer NOT (v2.23)

> **`engine/judge.js` declares, validates and resolves attack-targets**
> — see "THE CR REVIEW" above — **and as of v4.45 the table's four attack
> routes all send a SPEC through `judge.targetSpec`** (hand, weapon swing,
> arsenal, arena). The section below describes the original `game.js`
> groundwork and the TRAINER's remaining wiring, which is still
> outstanding: `execute` declares the attack and calls `dummyDefence` in
> one pass, so a target choice has to land before that — and is
> deliberately not worth building there, because that board's opponent
> fields no allies (v3.46).

**With an ally in the arena, declaring an attack is a choice, and it is
mandatory.** CR 1.4.5: "If a player plays, activates, or triggers an attack or
attack-layer, the player **must** declare an attackable object controlled by an
opponent as the attack-target." CR 1.4.5a: attackable = a **living object** —
which is what makes an ally attackable, because an ally has life.

The consequence that matters is in the defend step. CR 7.3.2a: "If the
attack-target is a hero, their controller may declare any number of
non-defense-reaction cards … **Otherwise**, a player may only declare cards for
an attack-target if a rule or effect specifies it."

> **An attack on an ally cannot be blocked.** It always connects, and it kills.

That is what makes it a real decision rather than a worse way to hit the hero.
Allies heal every turn (CR 4.4.3a resets ally life to base in the end phase), so
ally damage is a per-turn race, not attrition.

**Built and drilled** (`test/targets.test.js`, 21 drills):
- `resolveEntry` now carries an ally's **`life`** (the DB's `health`). It used to
  drop it, so allies had no life and *could not be attacked at all*. This is a
  loader schema change — `DATA_VER` went to `sage-v9`.
- `engine/game.js` — `attackTargets(game, defIdx, heroCard)` (hero first, then
  every ally with life > 0), `targetCanBeDefended(t)` (CR 7.3.2a),
  `damageAlly()` (kills to its controller's graveyard, never spills onto the
  hero), `resetAllyLife()` (CR 4.4.3a).
- `engine/prompts.js` — a sixth variant, **`target`**. Candidates are supplied by
  the caller so the module stays data-driven. With one legal target
  `buildPrompt` returns `null` and the sheet skips itself, so an attack into an
  empty arena never shows a prompt. No decline — the choice is mandatory.

**Still to do — the trainer wiring.** `execute` declares the attack and calls
`dummyDefence` in one pass, so the target must be chosen *before* that. Follow
the **boost** precedent: `maybeBoost`/`confirmBoost` already pause before
executing and re-enter `execute`, which is exactly the shape a target choice
needs (`mode:"targetpick"`). Then:
1. if the target is an ally, **skip the defend step entirely** (CR 7.3.2a);
2. route damage in `resolveStack` through `damageAlly` instead of
   `oppMut(n).hp -= total`;
3. call `resetAllyLife` in `newTurn`.

**Honest caveat:** none of this is observable in solo play yet. The dummy's deck
is 30 vanilla attacks and it creates no allies, so the opponent never has one to
target. It is a **multiplayer requirement** (and needed the moment the dummy can
hold an ally). The mirror case — the dummy choosing to attack *your* Gravy Bones
allies — is a strategic decision the dummy is deliberately not built to make.

---

## JUDGE!! — bug reports from the table (v2.22)

A button on the log pane. Every fix this cycle came from playing and noticing,
so the expensive part was never noticing — it was reconstructing the board
afterwards from a screenshot. So the report captures the board:

- both sides' zones as `name#uid` lists, with the graveyard's `_gy` stamps
- every counter and status, `hist`, the chain, stack, pending and prompt
- the whole feed, plus `invariantsNow` and every violation seen this game

The note can therefore be one line ("this looked wrong"). **Copy** or **Save
report** → `dawnblade-bug-<hero>-t<turn>-<ts>.json`. The button also shows
`⚠ N` when the invariant judge has flagged anything, so a broken state is
visible on the phone rather than only in the console.

**Written by `engine/report.js`, and BOTH boards produce one** (v2.51). It
was a closure inside `Battle`, which meant the table could not report at
all — the screen where a bug is hardest to reconstruct, because there are
two boards and the first question is which one is wrong. A table report
carries the seat, the table code and net.js's counters, so *"two peers on
different hashes at the same `seq`"* is a desync stated in one line.

**When adding a zone or a per-side field, add it to `report.js`'s `seat()`
too** — a report that silently omits state is worse than no report.
`test/report.test.js` pins the properties that make one useful: it never
throws (least obvious and most important — a report that dies describing a
broken board fails on exactly the board you needed), the replay key
survives, every zone is named rather than counted, and it serializes.

**THE CLIPBOARD IS A PERMISSION, AND IT IS OFTEN DENIED.**
`navigator.clipboard.writeText` rejects with `NotAllowedError` even on a
real tap in a secure context with the document focused — verified on the
deployed site. The old code had no fallback and dead-ended at *"copy
failed — use Download"*; worse, its `else` branch reported SUCCESS when
the API was absent entirely. `copyText` now tries the async API, falls
back to `execCommand` (which needs no permission), and if both fail says
so in red. **Never dress a failed copy as a success.**

**EVERY GAME CARRIES BOTH STATE VOCABULARIES**, so neither being present
says which engine is driving: `makeGame` seeds `mode`/`bphase` into
judge's state too, and the trainer has carried a derived `phase`/`step`
since v2.27's shadow. `machine.lang` names the authoritative one — without
it a table report showing `bphase:"defend"` sends the reader into the
trainer hunting a bug that is not there.

**AND THE SEEDED HALF IS FROZEN, WHICH IS WORSE THAN ABSENT (v2.83).**
`judge.js` seeds `mode`/`bphase` and then **never writes them again** —
so any consumer that reads `mode` off a judge state gets `"act"` for the
whole game. A field that is missing throws and gets fixed in a minute; a
field that is *present, plausible and never updated* reads as an answer.
The advisor was one line from shipping exactly that. **When you reach for
a state field at the table, check which engine maintains it**, and pass
it in rather than sniffing — `advisor.advView` is the worked example, and
`advise` refuses outright when it is not told.

`g.incoming` is the same trap without the disguise: judge never writes it
at all, and the table's incoming damage is `g.pend.total`.

### A LOG LINE IS READ BY BOTH SEATS; A REFUSAL IS NOT (v2.83)

Found by playing, not by a drill — the dummy's own payment appeared in
the shared feed as *"Brutal Assault costs 2 and **you** hold 0"*.

```
say(...)         -> feed, which BOTH seats read      -> NAME the seat
return "reason"  -> back to whoever attempted it     -> "you" is correct
```

It never mattered while seat 1 paid no costs; it has been wrong since
v2.71 gave that seat a real action phase. In judge.js 11 refusals were
already right and 3 log lines were not. **`engine/effects.js` still has
44 second-person literals** — a real share of them refusals — and that
is a pinned ledger in `test/judge.test.js`, not a clean bill.

**The ledger pins the SOURCE COUNT, not a driven feed's.** The driven
count is emergent (3 on one seed, 4 on the next), and pinning a sample
turns every honest card fix into a red drill.

Also confirmed from the CR and not yet modelled: **simultaneous triggers are
ordered by the first-turn-player** (CR 4.1.8a), and the chain closes
automatically at the resolution step once all pass with no queued attack
(CR 7.6/7.7) — the trainer's deliberate ⛓ button is a UI approximation of that.
"Hit" is defined precisely (CR 7.5.5): if prevention means no damage is dealt,
**it is no longer a hit**, so on-hit effects must not fire.

Key implemented rules:
- Defenders are declared free and simultaneously; printed defense required; zero counts.
- Defense reactions **cannot** be declared as defending cards — instant speed only,
  during the reaction step.
- The combat chain stays open after an attack; non-attack actions require closing it.
- Arcane damage bypasses equipment; only ward/arcane barrier stops it.
- Runechants pop **all at once and mandatorily** on any attack, each a separate source.
- Crush = "deals 4+ damage to a hero"; dominate = defender limited to 1 card from hand.
  **`parser.defCap` is the one reader of that limit as of v3.64**, and it is
  enforced on both boards — `judge.legal` mentioned dominate nowhere at all
  before then. The hand-card reading is RECORDED rather than derived (the
  database prints no reminder text for any keyword), so changing it is a
  ruling. Confidence's *"no more than 2 non-block cards"* is the same reader's
  other source and counts a DIFFERENT set — equipment is not a Block card.
- Tapping is a High Seas cost (the down-arrow symbol) — **not** a generic "weapon used"
  state. Only rotate cards whose text actually uses tap.

---

## The dummy (v2.05) — it holds cards now

`DUMMY_DECK` is a 30-card pile of real Silver-Age-legal **Generic attack actions with
no rules text at all** (Raging Onslaught / Brutal Assault / Critical Strike / Wounding
Blow at pitch 1-3). That choice is deliberate: the dummy blocks with printed defense
and nothing about its cards needs the parser, so none of its behavior is faked. Give
it carded effects only once the engine can actually read them.

- Draws to `DUMMY_INT` (4); refills at the end of its turn in `newTurn`.
- Declares defenders free and simultaneously — equipment first, then cards from hand,
  spending from hand only while the swing still threatens.
- **Now live because of the hand:** dominate (really holds it to one blocker),
  intimidate (really banishes one of its cards), forced discard (`foeDiscard` hits the
  real hand), Crush's hand payload, and `defLt2` ("defended by fewer than 2
  non-equipment cards") which counts actual hand blockers.
- `dBlockedHand` records how many cards from hand met the last attack. **Reprise is
  live from v2.09** — `playRx` had never evaluated conditions at all, so every
  conditional attack reaction was silently doing nothing.
- **Intimidate is a one-turn tax, not a theft** (corrected v2.10): a card is pulled
  from the dummy's hand *at random*, banished face-down, and handed back at the
  beginning of the end phase via `dIntimidated`. The first pass banished it forever.

## Known approximations — state these honestly, never paper over them

> **THIS SECTION IS NOW A LEDGER, NOT PROSE (v4.02).** `tools/approx.js`
> enumerates all of it with a status, a CR rule and the BOARD each
> deviation lives on, and `test/approx.test.js` gives every record a probe
> that drives the engine — a `stated`/`open` record's probe asserts the
> deviation, so it goes RED the day somebody builds it. **The sweep that
> produced it found SEVEN of the entries below had stopped being true.**
> Read the ledger; the notes here are kept for their shape.

- **The dummy has no action phase — TRAINER ONLY, and the record was wrong
  about the table (corrected v4.02).** Seat 1 has had a start phase, an
  action point it spends, a priority window and the shared end phase since
  **v2.71**, and `sparring.act` plays real cards there. On the TRAINER the
  opponent is still the scripted `[3,4,5][(turn-1)%3]` escalation in
  `foeSwing`, so effects that target an opponent's *turn* stay inert on
  that board alone. `tools/approx.js`: `dummy-no-action-phase` (closed) and
  `trainer-priority-machine` (stated).
- **Crumbling auras used to come back (fixed v2.16).** `newTurn` filtered auras
  with `sd==="turn"` off the board, logged them, and moved them to the graveyard
  — and then the return statement rebuilt the board from `s.board`, the *pre-filter*
  copy, restoring the very cards it had just buried. They stayed on the board while
  also sitting in the graveyard. Found while migrating the board onto `sides[0]`;
  the fix is that the rebuild now reads `you(n).board`, the filtered one. Worth
  knowing because the shape of the bug — a later `{...n, field:s.field}` silently
  reverting earlier work on `n` — is easy to reintroduce anywhere in this file.
- ~~**`soul` is the one migrated zone never exercised in live play.**~~
  **CLOSED, and the record stood for eighty versions (v4.02).** The soul is
  driven by drills across six files — Boltyn's soul-banish ability cost
  (v3.74), Gravy Bones, Fai's charge, Halo of Illumination's pick to the
  soul (v4.01), Radiant Touch's cost (v3.79) and Cloaked. It is charged by
  `execute` and an EMPTY one is refused before the ability resolves, on
  both boards (`abSoulCost` / `abCostWhy`).
- **`engine/priority.js` is not wired into `Battle` yet.** The trainer still
  gates windows with `mode` / `bphase` and the player still holds priority by
  construction. The module is the target shape and is drilled on its own; the
  adoption is roadmap item 1, and it should land together with the `sides[]`
  collapse rather than ahead of it.
- **Going second costs an extra swing.** If the opponent wins the throw and
  elects to go first, its opening swing lands before your first action phase.
  That opening deliberately does **not** tick the clock (`_opening` in `takeIt`),
  because score is `turns + wasted` and ticking would silently tax you a point
  and skew the escalation table. The consequence is that the dummy's turn-1
  swing value (3) is used twice. That is honest — going second really does mean
  eating one more attack over the game — but it is untuned: the difficulty
  curve was built around going first, so treat opponent-first as the harder
  mode until a play session says otherwise.
- **The dummy's seating call is a rule, not a bluff**: if it wins the throw it
  always elects to swing first, and the log says so. It is not evaluating the
  matchup, and it should not pretend to.
- The dummy pays no costs, so it never pitches; its hand is spent only on blocks.
- Its graveyard reshuffles when it would deck out — a sparring partner that decked
  out would stop sparring. Logged when it happens.
- **Cards can be minted at runtime.** Crouching Tiger (into the banished zone,
  playable that turn) and Inner Chi (transcend) are real database records, not
  tokens — both are in `NEEDED` so the loader fetches them even though no deck
  lists them. Anything else minted by an effect must be added there too, and
  `DATA_VER` bumped, or a warm cache will not have it.
- **Ephemeral** is enforced through `parser.ceasesToExist`, straight off Crouching
  Tiger's printed reminder text: "if it would be put into a graveyard from anywhere,
  instead it ceases to exist." This note used to call `gy()` "the single path into
  the graveyard", and it never was: v5.16 found five writers that bypassed it. The
  same reader now drops a TOKEN leaving the arena, and `TOKEN-OUT-OF-ARENA` guards
  the state.
- **Clash resolves on DEFENCE** (fixed v2.12). Every clash card in the pool reads
  "When this defends, clash with the attacking hero" — it fires when the card blocks.
  It used to fire when the card was played as an attack, which is simply the wrong
  trigger. It lives in `takeIt` now.
- **Two structural faults in `classifyClause` hid a lot of working machinery**
  (found in the v2.12 deep dive, both guarded by drills):
  1. the `if/when/while` handler ran *before* whole-clause rules, so it split
     "If you control a Hyper Driver, this costs {r} less" and gave up — cost
     reductions, clash payoffs and Reincarnate were all invisible for this reason.
     Whole-clause patterns must be declared ABOVE that handler.
  2. it rejected any clause whose inner half was a `noop`, which killed
     "When this attacks, intimidate." even though intimidate is live. A noop inner
     is already accounted for; pass it through.
  Also: FaB prints "gains +1{p}", "gets +1{p}" AND "has +1{p}" — accept all three.
- **Spent equipment can't re-block the same chain** (`chainBlocked`, v2.11). A piece
  that has already been declared as a defender is unavailable until the chain breaks;
  the list clears in `newTurn`. Before this the dummy could raise the same helm on
  every link of a chain.
- **Cost reductions read the board by name** (`boardRed`): "If you control a Hyper
  Driver, this costs {r} less" is matched off the card's own text, so it works for
  any such card. `effCost` is always called with full game state, which is what makes
  the board visible — keep it that way.
- **The graveyard is turn-stamped.** Every card entering the graveyard gets `_gy`
  set to the current turn (helper `gy(turn, ...cards)` in `Battle`). That single
  characteristic answers the whole "discarded a card with 6 or more {p} this turn"
  family — `discard6`, Mandible Claw's go-again rider, Run Roughshod's play gate —
  and it is per-player data, so it carries straight into multiplayer. If you add a
  new path into the graveyard, stamp it or those cards go quietly wrong.
- **"Play this only if …" is a gate, not an effect** (`fx.playIf`). `tryPlay`
  refuses and names the reason. Bear Hug reads the pitch zone, Run Roughshod the
  stamped graveyard, and a soul variant is parsed but untested.
- **`tools/ledger.js` can be rebuilt from `AUDIT.md`.** A scripted edit truncated it
  once; because the audit prints every keyword with its status and note, AUDIT.md is
  a complete backup. Regenerating from it took one pass — but prefer small, asserted
  edits to that file over regex surgery.
- Clash is honest as of v2.07: both sides reveal a real top card and **power** decides
  it (confirmed from the printed reminder text, not guessed). **A tie counts as no
  winner — CONFIRMED (user, 2026-08-19)**, so this is settled rather than assumed.
- ~~Ally swings are simplified (no action point consumed).~~ **CLOSED AT
  v3.44 (record corrected v4.02).** `allySwing` — which took the ally's
  printed power straight off the opposing hero's life, free and unblockable
  — is gone. An ally attacks through `from: "ally"` in `execute`, which
  charges the ABILITY's own cost, the action point at resolution, and opens
  a real defend step.
- Auto-pitch/auto-discard picks the lowest advisor-valued card rather than prompting.
- **Equipment abilities keep their riders.** `parseHeroPower` stops at the first
  period, which used to orphan the second sentence of an ability — Knucklehead rolled
  its d6 but never set intellect. The powCard now carries the ability's whole printed
  line (cost prefix stripped), so riders resolve with it.
- **Declaration-time ops.** An attack's ops normally wait for `resolveStack`, but a
  reveal that changes *that* attack's power must land before the total is struck, so
  `reveal`/`revPitch` run at declaration and are filtered out of `pend.ops`.
- **Opt** now opens a real prompt sheet (`.psheet`, docked above the action bar so the
  hand stays visible, per the ruling). Effects **queue** prompts via `n.promptQ` and
  `openPrompt` drains the queue at the end of `execute`/`resolveStack` — never inline,
  because the action must finish resolving first. One component, many flows: the other
  six prompt-shaped rulings should reuse it rather than growing their own.
- ~~**"If you do, …" is deliberately unread.**~~ **CLOSED ACROSS
  v3.88–v3.95 (record corrected v4.02).** `thisWayMet` answers a `way:`
  condition after the ops have run (v3.60's late pass), `_costWay` records
  which branch of a modal cost was taken (v3.90), and `_tookWay` records a
  card taken from the opponent (v3.95). **BOTH SPELLINGS read** — *"if you
  do"* and *"if they do"*. The v2.04 property is intact: the rider fires
  only when the cost was actually paid.
- **The "handed to the dummy, therefore idle" note is RETIRED (v2.74).** It was
  true of a prop that paid no costs and took no action phase; seat 1 has had both
  since v2.71, and the log line that said so was deleted along with it. Runechant
  and Frostbite are real board auras; Bloodrot and Frailty keep their dedicated
  counters. ~~**Inertia is still a `noop`**~~ — **BUILT, and the record was stale
  (corrected v4.02).** `effects.resolveInertia` is a hand wipe at the
  beginning of its controller's end phase, exported and called from
  `beginEndPhase`, so BOTH boards run it. The clause is still filed `noop`
  and that is now CORRECT: the noop's reason names the reader (v3.16), and
  the reader exists. ~~**Inertia the TOKEN still reads `tier: none`**~~ — **the lead was
  followed at v4.04 and it was real.** `effects.isInertia` matched the
  token by NAME; `parser.isHandWipe` reads its printed clause now, the
  token reports `full`, and the pinned token set went 8 -> 7.
- ~~**Ice Eternal is the pool's only X-cost card and is deliberately unbuilt.**~~
  **BUILT AT v4.72.** The record's reason was true and hid the sharper defect:
  the printed `XX` carries no number in the database, so `effCost` priced the
  card at ZERO. X is a card field (`cx`), declared before the payment as an
  `xval` pending, and an undeclared X creates nothing. See "A FREE X,
  DECLARED BEFORE THE PAYMENT".
- ~~**`Spellvoid X` (Mask of the Swarming Claw) is refused on its own reason**~~ —
  **READ AT v4.75.** The reason was true and the card answers it: "you CONTROL"
  means the wearer's own links, so X counts them on the wearer's turn and is 0 on
  the opponent's. See "SPELLVOID X — THE CARD ANSWERED ITS OWN REFUSAL". **PLAIN spellvoid and plain arcane barrier are LIVE and the
  keyword ledger said otherwise until v4.02**: both were `inert-dummy` on a
  reason naming a training prop retired at v2.71, while `parser.arcaneSoaks`
  has offered them at the point arcane damage is dealt, from the SHARED
  body, for versions. Measured — 19 pool cards print Arcane Barrier, 19 emit
  an arcane op, 4 of the 15 precons hold one. The NOOP's own reason for
  Mask ("the dummy throws only fists") was stale the same way and is
  corrected.
- ~~A runechant created by *playing* an attack pops on that same swing.~~
  **CLOSED AT v2.23, and the record survived until v4.02.** The firing set
  is captured before the card does anything, so a token the attack itself
  conjured is not among them — the token's own trigger is *"when you PLAY
  an attack action card"*, and one that did not exist at that instant never
  triggered for it. **The variable that comment named — `runeAtPlay` — had
  itself been DEAD since v3.22**, which moved the pop to the general
  `atkTrigAt` site and left the capture behind; deleted at v4.02, found by
  sabotaging it and watching nothing fail.
- The steam-builder is once-per-turn in the model.
- ~~"When this leaves/enters the arena, …" fires its payload when the card
  is *played*.~~ **CLOSED AT v3.07 and v3.20 (record corrected v4.02).**
  `effects.sweepArena` is the schedule and the payload rides AFTER the
  destroy in printed order; `entersLeaves` is one printed clause naming two
  events, answered by two sites. Suspense ticks in `tickSuspense`, which
  both turn structures call.
- Activated abilities whose cost the readers can't model (discard-, banish- or
  soul-cost lines such as `Instant - Discard this: Amp 1`) are deliberately **inert**
  rather than free. Before v2.04 their effects fired on play at no cost.

---

## Roadmap (highest leverage first)

> **➡ `FINISH.md` is the blueprint to done** (written v2.83). It states what
> "finished" means as five measurable conditions, then orders the remaining
> work — **A** retire `Battle` · ~~**B** the UNFAIR fail states~~ **DONE
> at v3.01** · **C** the 13 remaining heroes ·
> **D** the lobby ready gate and the feed's voice · **E** tuning.
> Every number in it was measured, with the command to re-derive it. Read it
> before scoping a cycle; the items below remain accurate and this file
> explains *why* that order.
>
> **v3.00 refreshed those numbers and moved A's argument; v3.01 finished
> B.** A is still a multiplier, but retiring `Battle` retires the TUNED
> `[3,4,5]` escalation with it and the table's dummy wins 11 of 15 — so
> **A sequences with E, not before it**. B is done (0 UNFAIR), so the
> phase a session with no phone should take is now **C, starting with
> Iyslander**. See FINISH.md.

> **See `ROADMAP-MULTIPLAYER.md`** — as of v2.20 the road to online play is
> planned there in full (the actor/perspective split, the seeded RNG, the pure
> reducer, and the three phases: hotseat → P2P friend play → hosted ladder).
> The items below remain accurate; that document sequences them and explains
> *why* this order. **Item 1's remaining step is not just wiring `priority.js`
> — it is that `you()` means `sides[0]`, not "the acting player", at 458 call
> sites.** Read that section before starting any two-player work.

**~~Decision 2026-07-25: no AI opponent.~~ REVERSED 2026-08-14.** The original
note read: *"The goal is real multiplayer — two humans, each piloting a deck. The
dummy stays as the solo trainer and as the proving ground for symmetric state; do
not build a deck-piloting AI."*

**Decision 2026-08-14: build the seat.** The opponent becomes something that
*occupies* seat 1 and answers *what do you do*, instead of a branch inside the
rules (`foePick`/`foePlay`/`foeVanilla`/`dummyDefence`). Real multiplayer is still
the goal; a policy in seat 1 is now **also** a goal rather than a detour.

Both dates are kept because the old note is quoted elsewhere and a reader who
finds only one of them will re-litigate the other. `engine/sparring.js` is already
this shape — `act(game, seat) -> action | null`, 11 drills, and the only module
still in `test/wire.test.js`'s `HEADLESS` list. The decision itself is
recorded in `HANDOFF-MERGE.md`'s DECISIONS table ("Build the seat"); the
merge that followed is that file's subject** — `effects.js` is
phase-free as of v2.73, but still takes ~19 trainer closures.

**Decision 2026-07-26: multiplayer is phased** — serverless friend-vs-friend
(WebRTC room codes, no backend) first, then a hosted backend for the ELO ladder.

1. **Make the state symmetric.** *Groundwork landed in v2.14 — see "The two-player
   migration" above.* `engine/sides.js` defines the shape, `toSides`/`fromSides`
   bridge to it losslessly, `engine/priority.js` holds the turn/priority machine,
   and the drills pin the gap at player 35 / opponent 12 of 47 fields.
   **What is left is the adoption**, and the order that keeps it safe:
   1. ~~The opponent's zones and life.~~ **Done in v2.15** — `hp`, `deck`,
      `hand`, `grave`, `gear`, `board` are native to `sides[1]`, reached via
      `opp()` / `oppMut()`. Verified in play, not just by drills.
   2. ~~The player's zones and life.~~ **Done in v2.16** — 188 reads and 41
      writes moved, `you()` / `youMut()` added, and the dummy gained the
      arsenal, pitch, banish and soul it never had. Both seats now declare an
      identical zone set. Nine of the ten zones were driven in a real game.
   3. ~~The counters.~~ **Done in v2.18** — 234 reads and 59 writes for the
      player, 15/6 for the opponent. `flatRemaining` is 0 and both seats are
      built by one `makeSide` call. The dummy already carries `res`, `ap` and
      `hist`, so its action phase needs no new state.
   4. **Wire `engine/priority.js` into `Battle` — the last step.** Replace the
      `mode`/`bphase` gates with the phase/step machine and real priority
      passing. This is the one that changes control flow rather than field
      names, which is why it went last. Mind the clock: `priority.js` counts
      player-turns in `turn` and rounds in `round`, while the trainer's `turn`
      counts only your own turns and both the escalation table and the score
      read it.
   Do this BEFORE adding more per-side features, or every new one doubles the
   migration.
2. ~~**The prompt sheet is the multiplayer chokepoint.**~~ **Done in v2.17** —
   `engine/prompts.js` has all five variants (`opt`, `pick`, `modal`, `pay`,
   `reveal`), they are addressed to a side, and every one was driven in the real
   UI. See "Wiring a ruling to a prompt". What remains is per-card work: pick
   a ruling, write its spec, teach the parser whatever its text needs.
3. ~~**Give the dummy an action phase.**~~ **DONE in v2.71** — seat 1 has a
   start phase, an action point it spends, a window in which you hold priority,
   and the same shared end phase your turn runs (`endPhaseCF`). The vanilla
   dummy keeps the tuned `[3,4,5]` escalation; a real hero in seat 1 plays
   cards. **The successor is THE NEW DIRECTION (2026-08-14): unify the two
   engines and give seat 1 to a policy** — `engine/sparring.js` is already that
   shape and is the last headless module. See `HANDOFF-MERGE.md`, DECISIONS.
4. **Dash** is mostly online as of v2.11 — Hyper Driver discounts, Out Pace,
   Fender Bender, Overblast, Under Loop. What's left is **crank** (prompt to spend
   the entering steam counter for an action point) and Boom Grenade's on-hit rider,
   which needs a hook that runs before every attack resolves. Then **Bravo**
   (pay-to-dominate, Seismic Surge tokens).
5. **Combo** keyword — unlocks Fai (Ninja) and Dorinthea (Warrior).
6. **Reload / Charge** — brings Azalea and Boltyn online.
7. Remaining hero abilities: Briar, Lyath. Timing-precision pass.

---

## Tone

The advisor and log speak like a sharp, warm coach at the table — concise, evocative,
never patronizing. Keep that voice in any new game text.

## CR READINGS — rules.fabtcg.com, verbatim (rules shipper, 2026-11-06)

From 2026-11-06 the `dawnblade-ai` cloud environment can read the Comprehensive Rules
(https://rules.fabtcg.com/en/cr/, sections 01-game-concepts … 09-additional-rules). A decision still
needs the verbatim quote IN THE REPO (source comment, `tools/approx.js` record, and here).

### R9 — an activated ability's target (ship/rules-qa)
- CR 5.2.2b: "The remainder of the process for activating an activated ability is identical to the
  process for playing a card listed in steps [5.1.3]-[5.1.10], substituting "play" for 'activate`, and
  "card" for "ability.""
- CR 5.1.4a: "If the card has any modal resolution abilities, the player must declare the modes for
  those abilities.[1.7.5] Then, if any resolution abilities generate effects that require a target, the
  player must declare all legal targets for those effects.[1.8.5]"
- CR 1.8.5: "A targeted effect is an effect where the target parameters are declared as the layer, with
  an ability that generates the targeted effect, is put onto the stack."
- CR 1.8.9: "An effect fails if (A) it is a targeted effect and all declared target(s) are no longer
  legal or have ceased to exist, (B) the effect requires additional parameters and there are no legal
  parameters that can be chosen, or (C) if all the events it creates fail to occur."
- CR 5.3.4b: "If an effect fails, any remaining effects continue to be generated.[1.8.9]"
- So: declared on activation; a target gone at resolution fails THAT effect only, the rest of the
  ability still resolves, and nothing refunds the paid cost.

### v6.65 — a held play's price is the price it was played at
- CR 5.1.6: "Calculate Asset-Costs : Fifth, all asset-costs of the proposed card are calculated. [1.13]"
- CR 5.1.7: "Pay Asset-Costs : Sixth, the player pays all asset-costs (if any). [1.14.2]"
- CR 5.1.10: "Play : Ninth and finally, the card is now considered played and the player regains priority."
- So: the price is fixed and paid before anyone may respond. The table's hold (v4.66) charges at resolution
  as an approximation, so `holdPlay` records `price` and `execute` charges it (`_heldPrice`). Lesson: v6.64
  fixed one input (Frostbite) of a price re-read late; the class was every input — look for the class.

### v6.00 — a target is required (RULING user, 2026-11-07)
- Asked whether Preserve Tradition ("Put target action card from your graveyard on the bottom of your
  deck.") can be played with no legal target, the user answered "You're right - target required."
- CR 5.1.4a: "…if any resolution abilities generate effects that require a target, the player must
  declare all legal targets for those effects.[1.8.5]"
- CR 5.1.5: "Fourth, the card is evaluated if it is legal to play before any costs are paid. If a rule
  or effect prevents the card from being played, or the parameters of the proposed card are illegal, the
  card is illegal to play and the game state is reversed to before the card was announced.[1.10.3]"
- So: a card or activation with a targeted effect and no legal target is ILLEGAL to play, even when it
  prints something else beside the target (v5.07's partial reading is closed). One body,
  `effects.playTargetWhy`, both boards. An attack's target is a hero (CR 1.4.5), so attacks never meet it.

### v6.25 — a target is required, asked again (RULING user, 2026-11-13)
- RULING (user, 2026-11-13): a card that requires a target cannot be played when it has no legal
  target. It answers the standing question "Preserve Tradition / Pass Over with NO legal target:
  playable?" (CR 5.1.4a / 5.1.5 do not say outright) the way v6.00 already built it, so no card
  changed for those two. Census of the pool's printed "target": see `test/targetreq.test.js`.
- One gap closed: Scuttle Toes' "{u} target ally you control" was a paid no-op with no ally; it is now
  refused in `effects.playTargetWhy` (`untapAlly`). Left alone: Gate to i'Arathael ("you may play
  target action card with blood debt" — optional, unparsed), hero targets (always exist), attacks
  (CR 1.4.5).

### v6.25 — a KEY can name a card (found by the S1 worker, widened by the sweep)
- `weaponUsed` is keyed by a card's uid, or `ct`/`ally`/`aura`/`gp` + uid; `counters` and `hist.wpnHits` by uid. A
  delta that deleted `weaponUsed.ct100083` after that card went back to its owner's hand told the other seat which
  hidden card it was. `CARRIERS` sweeps card OBJECTS and values; nothing looked at keys, and every leak scanner
  compared a whole key string (`ct100083`) to a bare uid (`100083`), so the key never matched.
- Fix (a), not (b): `view.js` `redactKeyed` drops a seat's view of a key whose card is hidden FROM THAT SEAT. Clearing
  the entry where the card leaves the arena (b) would change rules (the allowance is per turn and survives the card
  returning; effects.js "DELIBERATELY NOT CLEARED"). A mark on a card in the arena stays public. `KEYED_MAPS` is the
  census; `test/view.test.js` fails on a per-side map keyed by a card that it does not list.
- The widened scanners (judgetable.js, referee.test.js, view.test.js) read digit runs inside keys. A whole-pair sweep
  with them found `pending.picked` (a charge's chosen cards, a list of bare uids) leaking on Boltyn's V of the
  Vanguard: `referee.js` `UID_KEY` now includes `picked`. It also reported `tokSeq` equal to a hidden gear uid
  (Enigma, 100110) at the first snapshot: a counter, not a card; the scanners skip that key.
- Lesson: a drill that scans for an id must scan every place an id can be spelled (value, key, key suffix), and a
  sweep over all pairs is the only way to find the spelling a drill's own seeds never reach.

### S-1 — dominate against a played defence reaction (ship/rules-qa)
- CR 8.3.4: "Dominate is a static ability that means "This can't be defended by more than one card from hand.""
- CR 8.3.4b: "If an attack with dominate is currently defended by a card from hand on the activate chain
  link, defense reaction cards cannot be played from hand.[7.4.2c]"
- CR 7.4.2c: "A defense reaction card cannot be played if a rule or effect would prevent the player from
  defending with that card." Example under it: "…if there are two defense reactions on the stack, the
  first one will resolve and become a defending card, but the second one will fail to resolve because
  dominate prevents it from becoming a defending card." (that stack case is not built.)

### S-2 — intimidate on a non-attack (ship/rules-qa)
- CR 8.5.10: "Intimidate is a discrete effect and delayed-triggered effect. To intimidate a player, they
  banish a random card from their hand face-down, and then at the beginning of the end phase, it returns
  it to their hand."
- CR 8.5.10a: "The player is considered to have been intimidated, even if they did not banish a card from
  their hand." CR 8.5.10b: "If a player is not specified, the intimidate is a targeted effect.[1.8.5]"
- Lesson: a keyword that is ALSO printed as an instruction ("Intimidate target hero") needs its body
  outside the keyword's own trigger site, or the instruction has nothing to call.

### S-4 — life loss is not damage (ship/rules-qa)
- CR 8.5.12a: "If a living-card lose {h}, its life total is decreased by the specified amount. If the
  object does not have the life property, then the lose effect fails."
- CR 8.5.12b: "Losing life is not considered as damage being dealt, unless it is the result of a damage
  effect.[8.5.3] Losing life is not considered as a hit, unless it is the result of damage being dealt by
  an attack during the damage step of combat.[7.5.5]"

### RULING-A — Arakni's static is continuous (ship/rules-qa)
- CR 5.4.2: "Static abilities that are functional generate static continuous effects.[6.2.3]"
- CR 6.2.3: "A static-continuous effect is a continuous effect generated by a static ability.
  Static-continuous effects never have a specified duration."
- CR 6.2.3c: "A static-continuous effect only applies to an object while it has the properties described
  by the effect - if the properties of an object change, the static effect may no longer apply to that
  object."
- CR 6.2.3d: "If a static-continuous effect is conditional on being generated,[1.8.4] its condition is
  evaluated at all times. The effect is generated when the condition is met and ceases to exist when the
  condition is not met."
- Contrast, for LAYER effects (a card's resolution): CR 6.2.2d "its condition is evaluated only once, at
  the time the effect would be generated." A hero's or permanent's printed "your attacks … get" is static.

### RULING-B — "may choose to destroy this and …" (ship/rules-qa)
- CR 1.8.3b: "If any of the optional effects cannot be generated due to a rule or effect, cannot resolve
  successfully based on the current game state, or contain an asset-cost which cannot be paid,[1.14.2]
  the effect cannot be generated/applied and the player cannot choose to generate/apply the effect. If the
  optional effects are phrased with "may choose to" then the player may choose to generate the effects
  regardless of their outcome."
- Its example: "Mark of the Huntsman has the text "When this hits a hero, you may choose to destroy this and
  mark them." Even if Mark of the Huntsman cannot be destroyed or the hero is already marked, the player
  may choose to generate the optional effects, in which case Mark of the Huntsman will be destroyed (if
  able) and the hero will be marked (if able)."
- Lesson: v5.17 decided "an unpayable cost is inert" for this card without the CR; the CR's own example
  said otherwise. "May X" and "may choose to X" are different rules.

### HIDDEN HANDS — THE THREE VISIBILITY RULINGS (v6.04)
> RULING (user, 2026-11-07): *"Is the soul public?"* — *"Yes."* *"May an owner look at their own
> face-down intimidated card?"* — *"Yes."* *"Is the order of pitched cards on the deck bottom known to the
> opponent?"* — *"No."*
- `view.SWITCHES` = `{SOUL_PUBLIC: true, OWNER_SEES_INTIMIDATED: true, PITCH_ORDER_PUBLIC: false}`. H1 held
  each at the more hidden reading until asked; HIDDEN-HANDS.md §7 records them as decided.
- Charge's feed line names the charged card untagged, and that is now correct: the card is in a public
  zone. The feed-leak drills' charge carve-out was removed rather than left dormant, so the drill passes
  the line for the right reason (the name is public in the view), not by exemption.
- Lesson: an open visibility question was a SWITCH with a drill that flips it, so the ruling was a
  one-line change plus re-measuring Sharp, which read the soul it could not see before.

## v6.27 — a drill that injects the library can never test the loader (2026-11-14)
- `loadSupabase` took the PROJECT address (`config.url`) for the script address, so no browser ever loaded supabase-js and no push ever
  arrived; every drill, rehearsal and live Node game passed because each handed the transport a ready `lib` (or a fake transport).
  Rule: a path that loads something from the network is drilled by driving the REAL loader with the page's own config and asserting on
  the URL it asks for (`test/servertable.test.js` "page-shaped config", `tools/serverpage.js` row "real loader"). Measurements and
  the fallback poll: `server/PERF-LOG.md`.


## v6.68 — an off-turn cast from the hand spends next turn's pitch (2026-11-22)

- The census said Frost Spike (Iyslander) was legal on the opponent's turn 41 times and cast 0, and off-turn it makes two
  Frostbites instead of one. Casting it whenever legal took her own seat 75 -> 67 of 192 and the other chair 60 -> 57: the
  Spike is blue, and every hand card spent on their turn is a 3-pitch card missing when her own Ice Bolt (cost 3) comes up.
  Blaze, same day, same shape: Cindering Foresight from the hand off-turn 64 -> 48 (red copies only: noise). From the ARSENAL
  (a card there cannot be pitched) the same cast was free: 75 -> 79. Rule: "legal and never made" is a lead, not a verdict;
  an off-turn hand cast must beat the card's pitch, so measure it, and prefer the arsenal or a piece that spends no card.
- A reader that names a TALENT names more than the card you meant: `oppTurnTrigger` first asked only "Ice", so the own-turn
  hold also held Ice Bolt and every Ice non-attack (75 -> 21). Name the kind too (`TY.isInstant`), and read a catastrophe in
  an A/B as a bug in the change before reading it as strategy.

## v6.69–v6.73 — what a day of censuses taught (2026-11-22/23)

- The off-turn lesson held four more times (Blaze energy cast, Viserai BW Runechants, Lyath's defensive boo, 1-point defence
  reactions): off-turn PITCH is closed as a lever. Its positive form is a resource that is not a card: Spellfire Cloak paying
  instead of a pitched card (SPXCLOAK, Iyslander +21, Blaze +24 of 768). Decide by playing the seat's own line out both ways,
  not by the one payment (an amp then an arsenal cast is paid by one blue; a Cloak on the amp saved nothing).
- A lever that "fires but changes nothing" points at a blind reader. Fai's Fealty made cards Draconic and every game came out
  identical, because `keepsActionPoint` could not see a card's own GATED go again. The fix was the reader (SPXCONDGA, Fai +33),
  not the lever (Fealty on top stays noise). Ask what the policy cannot see before tuning what it does.
- A free ability aimed blind is a misplay the census shows directly: Bravo turned a card without crush face-up 33 of 65 times,
  and stored a 7-cost card he could pay for 2 of 85 times. Fixing both (SPXFLIPCRUSH + SPXARSPAY) was +62 of 768. The same
  shape searched across the other 16 heroes did not recur: a sweep that says "no" is a result.
- Blocked damage still has value: it costs the defender hand cards. Ranking arcane by landed damage against an attack's power
  minus the expected block lost clearly (Blaze 136 -> 109, Iyslander 134 -> 116 of 384). Never rank on landed damage alone.
- A rule living on one board is a bug even when that board is "only the trainer": Out Pace's "can't be defended by equipment"
  was read by the trainer alone, so the table let equipment defend it (18 times in 48 Dash games). A sweep of fx FIELDS found
  it; a sweep of trainer LOGIC found the dummy counting only hand cards against Confidence's non-block cap. Sweep both.
- A prediction must equal what the engine does: Mocking Blow was ranked at 1 while the engine resolved it at 4 (its own
  on-attack boo). Drill a reader by comparing its prediction with the chain link's real total, in both gate states.

## v7.17–v7.18 — the phone's real height, the glance, and Table Talk (2026-11-26)

- **Drive at the phone's REAL height.** Safari on a 393-wide iPhone shows ~660 px; the drives ran at 393x852 and 320x568
  for months. v7.15 hid the peek card under 700 px tall (the wheel's top card was magnified) and v7.16 retired the wheel
  but kept the hide, so on the user's phone a tapped card showed its NAME ONLY while every row passed. 393x660 is now a
  drive size (`peekJudge`, `tools/talk.js`). A rule written for a layout must die with the layout: grep for its reason.
- **Never size an image box by its image.** The first Table Talk glimpse sized itself from `<img>` and measured 43 px
  offline (the stand-in is 50x70) while it looked right with real art. Size the box from its container
  (`height:min(100%, …)` + `aspect-ratio`), so the offline drive and the phone agree.
- **A slice drill bounded by two function anchors breaks when code lands between them.** The Table Talk components first
  went just above `function TableBoard(`, inside `pvprecord`'s JudgeRoom→TableBoard slice (8,969 → 29,960). The census
  caught it; the fix was to MOVE the code (after the function it serves), not to repin. Read a moved slice before repinning.
- **What a player may know is written down — use it.** TRP 5.1 sorts game information into Visible, Public, Unverified,
  Assisted (a player may know these) and Historical, Private (they may not); TRP 5.8 lets a player write only life, its
  changes and their source; PPG 3.2's first example of an illegal note is a record of pitched cards. That is the ranked
  screen's specification (docs/TABLE-TALK.md §1): no log, a pad, the public zones looked through where they lie.
- **A layout is not a board.** The new table reuses TableBoard's controls (`askEl` … `overlaysEl`, built once) instead of
  a second board with its own taps — the v2.52 mirror lesson one layer up. With the switch off the classic board renders
  identical DOM; drills that read a cell inline must follow it when it is named (tabletarget, v7.18).

## v7.30 — a control a finger cannot reach passed every drive (2026-11-30)

- **`click()` is not a tap.** The tester: "the back button on menus is not working", "change heroes is not always
  responsive". Every Circuit screen's back arrow and tabs lay under its own view layer (`.cx .vw`, `inset:0`, drawn after
  the header), and the hero hit areas lay under the labels that invite the tap ("Tap to change ›"). The flow drive's
  dead-tap check fired `element.click()`, which dispatches to the element whatever covers it, so all of them PASSED for
  months. A real tap is a point: ask `document.elementFromPoint` where a finger lands (`tools/ui-flow-drive.js` `COVERED`).
  Playwright's `locator.click()` does hit-test (it refuses a covered element), a page-side `el.click()` never does.
- **A label over a button takes no taps.** Words, shades, coins and slabs drawn over a big hit area get
  `pointer-events:none`; a layout box that spans the frame gets it too and gives it back to its children.
- **The pitch zone's ORDER is a decision (CR 4.4.3c "in any order … hidden information").** The engine kept the zone in
  the order pitched and appended it to the deck; the choice now IS the zone's order (judge `pitchOrder`, a free action like
  a concession), and the view gives the foe the zone canonically, the same switch that already hid the deck-bottom block.

## v7.31 — a decision has a moment, and a card that moved zones takes its taps with it (2026-11-30)

- **"Any order" is a choice made AT a step, not a standing right.** v7.30 read CR 4.4.3c's "in any order" and made the
  pitch order a free action at any time. The user: "the pitch reordering needs to happen at the end step and only then".
  The rule sits inside the end-of-turn procedure, where CR 4.4.1 gives nobody priority: the choice exists only as the
  cards go under. Model a printed choice at the step that prints it (`judge.pitchFor`, beside `arsenalFor`), and refuse it
  elsewhere. When a rule says WHEN, the WHEN is part of the rule.
- **A new pause in a procedure every drill walks is a blast radius; make it opt-in per seat.** Twenty-odd drills end a
  turn with "while arsenalFor, skip the arsenal". An unconditional (c) pause would have stopped every one of them. A side
  field (`askPitch`) that only the page sets for its people keeps every existing walk exact and still asks every person.
  A replay recipe must carry the switch (`session.replay().askPitch`), or an old report deals a game it never played.
- **A card that moved on screen took its tap away (J6, the first tester report).** play.html draws a declared hand blocker
  in the WALL, not the hand; the wall only inspected. The judge allowed Rally the Coast Guard's defending instant the whole
  time — `reports.js replay` showed `legal` null in one line. When a tester says a card "should be active", replay first and
  ask the judge: the engine and the screen are two different suspects, and the replay names which.

## v7.32 — a feature the old page had is a feature the new page owes (2026-11-30)

- **"We may have lost the ability to side board" (J7).** v7.27 made play.html the default and parked its loadout as
  "undesigned" (README Q14) behind a read-only Deck button; the classic board's sideboard stayed behind a query nobody
  types. Making a page the default retires every feature it lacks, for the player, on that day. Before a default moves,
  list what the old page lets a player DO (not just see) and give each a home or a ruling.
- **A stored choice is untrusted input.** A saved loadout outlives deck re-pins and can be hand-edited; the deal must never
  trust it. One body (`build.boardFor`) makes any board legal for the deck it is worn with, and the screen holds only boards
  that body returned, so the screen and the deal cannot disagree. Its output must replay to itself: sorting the gear list
  looked harmless and would have dropped a quiver replayed before its bow.


---

# CLAUDE.md AS IT STOOD AT v7.39 (moved here word for word by the 2026-12-05 trim; the slim core keeps every rule, this keeps every word)

## Dawnblade — Flesh and Blood AI Training Sim

A browser game: a Flesh and Blood sparring simulator where the player pilots a real
hero deck, either against an iron-armored training dummy (the trainer) or against an
AI-piloted hero (the table), with an advisor reading the board ("<Hero>'s call" at
the table, "Coach's call" in the trainer).

**Mission (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive gaming environment and judging engine — 100% fan-made, non-profit, for fun and glory, no ads, forever.

**It plays DAWNBLADE, a fan-made sub-format of Silver Age (declared 2026-09-26).**
The pool is the Silver Age precons this project has BUILT, as printed (the fifteen
Chapter 1–3 decks, Viserai, Between Worlds and Prism, Advent of Thrones today), and it does NOT follow Silver
Age's rolling ban list or its seasonal hero bench: a card Silver Age has banned stays
legal here. RULING (user,
2026-11-15): new precons JOIN as they are built (`ROADMAP-NEWDECKS.md`); until a hero
opens, its cards wait in `data/staged.js` (`tools/pin-staged.js`), which the page never loads; only cards a precon list actually prints join (RULING, user, 2026-11-23 — no set-only extras). That is `data/formats.json`, held by
`test/formats.test.js`. **Do not "fix" a banned card out of a deck list.**
Silver Age's own legality is recorded BESIDE the format (`silverAge.banned`), derived
by `tools/silver-age.js` from the pinned pool (rerun it after every re-pin; `benched` is `null`).

**Live at:** https://dawnblade-ai.github.io/dawnblade-ai/ (GitHub Pages)
**Current version:** `grep APP_VER index.html` (a version written here rots in one release)

---

### How this file works — read this first

This is the CORE: what a session must know and must not break. It is loaded into
every session on every step, so **it stays short (budget: under 30 KB)**.

- **The why behind every rule** — one section per version, ~14,000 lines — is in
  **`LESSONS.md`** (this file until 2026-10-31, moved word for word). Search it,
  don't read it: `grep -n -i "<topic>" LESSONS.md`. Older code comments that say
  "CLAUDE.md's …" mean LESSONS.md.
- **Per-release summaries** are at the top of `CHANGELOG.md` (v6.30 on; older in
  `docs/archive/CHANGELOG-to-v6.29.md`, grep it).
- **START HERE: the handoff and the work list** are `QUEUE.md` on the branch
  `findings/queue` — its top section is the current handoff (S-items = engine,
  H-items = AI policy, FEED items = feed text, NEEDS A RULING = questions for the
  user). `git fetch origin findings/queue && git show origin/findings/queue:QUEUE.md`.
  Superseded handoffs and the v1–v4 item lists: `QUEUE-ARCHIVE.md` on the same branch (grep it).
  Experiment patches and probes live in `experiments/` on that branch.
- **THE JUDGE'S INBOX** (v7.26): every JUDGE!! report a tester sends lands in the database. Read it at the start of a
  session: `node tools/reports.js` (list), `show <id>`, `replay <id>` (deals and plays the game again onto the reported
  board), `mark <id> <status> [words]` once triaged. Its header is the manual.
- **The other docs.** Generated (rerun the tool, never hand-edit): `AUDIT.md`,
  `CARD_PROGRESS.md`, `CR-INDEX.md`, `STACK.md`, `SWEEP.md`. Reference:
  `ARCHITECTURE.md`, `UI-GUIDE.md` (any screen work), `POLISH.md` (the user's quality
  bar), `TORCH.md` (FaB rules and lore), `HIDDEN-HANDS.md` (what each seat may see; cited across `engine/`), `DESKTOP-TASKS.md` (jobs the sandbox cannot
  reach). Future plans: `ROADMAP-MULTIPLAYER.md`, `ROADMAP-NEWDECKS.md`, `SUPABASE.md`, `GEMMY.md`.
- **ALPHA (the current chapter, user 2026-12-03 — the first public release):** `docs/ALPHA.md` is the spec (the WHAT and its
  rulings), `SERVER-LEAN.md` the ranked server (the browser runs the game; the server matches, records, replays on dispute);
  the ordered milestones are `ALPHA-TIMELINE.md` on `findings/queue` — cut every handoff from it.
- **CRESCENDO — the release UI (CURRENT FOCUS, user 2026-11-27)** — a new graphical framework (`play.html` + `ui/`,
  Preact + htm, no Babel), designed first by a design team, then built: `docs/crescendo/README.md` is its handoff.
  **It is THE DEFAULT PAGE since v7.27** (Q17): a plain visit to `index.html` goes to play.html; the classic board
  answers only a query (`?ui=classic`, drives' `?title=0`). Never link play.html to a bare `index.html` (it loops).
- **The design mission (Table Talk)** — the reimagined interface, its vision AND its own handoff — is
  `docs/TABLE-TALK.md`, a track apart from QUEUE.md's busy work: work it only when the user asks for it.
  **`docs/archive/`** holds finished plans and old handoffs (`HANDOFF.md`, `WEEK.md`,
  `FINISH.md`, …) — frozen history; code comments that cite them mean that folder.
  Do not start a new root handoff file: update `QUEUE.md`'s HANDOFF section.
- **When a release teaches something:** write it in CHANGELOG.md. Add ONE line
  here only if it is a new rule every session must know. Long-form goes in LESSONS.md.
- **Derive numbers, never state them.** Counts in prose rot; give the command.

---

### The one hard constraint — no build step, ever

No bundler, no ES modules, no framework CLI, no `package.json` build. GitHub Pages
serves the repo as authored, it is played on an iPhone, and it must run from
`file://`. React and Babel come from CDN `<script>` tags.

- **What ships is `index.html` + `engine/*.js`.** Engine modules are plain UMD
  scripts loaded by `<script src>`; `parser.js` loads before its dependents; a small
  plain-JS **bridge** (declares real globals with `var`) lifts engine exports into
  the bare names the babel blocks call.
- `index.html` layout: one `<style>` block · a data `<script>` (`APP_VER`,
  `DATA_VER`, `HEROES`, `DECKS`, CDN paths) · engine script tags + bridge · `script0`
  (`text/babel`: loader, card resolver, UI shell) · `script1a/1b/1c` (`text/babel`, three
  blocks: trainer · server table UI · App + the mount, which stays LAST). Babel stops formatting a
  block over 500,000 chars and page drives crash on the note: `test/html-balance.test.js` caps each at 450,000.
- The babel blocks compile as *scripts*, not modules: top-level `const` becomes a
  global, which is how each block sees the ones before it. Load-bearing — do not "fix" it.
- **The no-mirror rule.** One copy of every shared function, in `engine/`. Never
  re-declare an engine export inside `index.html` (it would silently shadow the
  module). `test/sync.test.js` guards load order, the bridge, and this; it scans raw
  source including comments, so reword prose that reads like a call rather than
  weakening the scan. Known name collisions: `endTurn`, `other`.
- Headless modules (not loaded by the page) are listed in `test/wire.test.js`'s
  `HEADLESS` (`actions`).

### Card data — the golden rule

**Never invent or hardcode card effects.** Card text is the public card database's,
pinned verbatim, and is parsed (`classifyClause`, `fxParse`). If a card does
something new, teach the parser to read its text — never special-case a card by name.

- **The page plays the pinned pool and nothing else** — RULING (user, 2026-11-02),
  "pinned pool only": phones play exactly the text the drills tested, the game survives
  upstream moving or vanishing, and no 22 MB download. `data/pool.js` (raw the-fab-cube
  records, written by `tools/pin-pool.js`, never authored; a `<script src>` because
  file:// refuses fetch) is what the page loads AND every drill reads (`require` it, or
  `readPool()` for a fresh copy). Upstream still moves: each release cycle re-pins on
  purpose (`node tools/audit.js --refresh`, read `test/drift.test.js` — the ONLY drill
  on the live wire — then `node tools/pin-pool.js`; `node tools/pin-crkw.js --check` for `data/crkw.js`, the CR
  keyword definitions the hero sheet opens). `test/poolreach.test.js` proves the
  pool holds every card the page resolves.
- **Read both wordings.** Upstream prints contractions both ways at once. `parser.js`'s
  `SYNONYMS` levels idioms (synonyms only, never a change of meaning) before
  `classifyClause` sees a word — write anchors against the LEVELLED text.
- **`DATA_VER`** keys the table's build id (no card cache since v5.74): bump it whenever
  the loader's schema, card-field handling or the pool's source changes. `mapDbCard` is mirrored in `index.html`'s
  `useCardDB` (a React hook) — change both; `test/loader.test.js` guards the field map.
- **Types:** the structured array (`ty`) beats the type line (`tt`) where they conflict
  (ruling 2026-08-02). "Reaction" contains "action" — never substring-test types.
  `engine/types.js` answers what a card IS.
- **Keywords:** `card_keywords` is an index, not possession. Printed and granted
  keywords stay separate. Three predicates, three questions:
  `hasKw` (appears anywhere), `hasKwNow` (no if/unless gates it), `printedKw` (the card
  CARRIES it as printed rules text — use it for costs like boost).
- **Honest gaps.** An unreadable clause REFUSES (weaker than printed and visible beats
  a guess). A `noop` must describe its own clause and name the reader that makes it
  real. An unanchored match hides an unbuilt clause. An unpayable cost is inert,
  never free.
- `fxParse` memoizes on `name|pitch`: drill cards need unique names, and never store a
  per-game number in a parse.

### Release

- `APP_VER` bumps 0.01 per release (displayed in-game); its comment is ONE sentence.
  The release summary goes at the top of `CHANGELOG.md`.
- Validate (below), then **`git push origin main` — that is the deploy** (Pages serves
  `main`). One worker pushes `main` at a time.
- **After the push, `node tools/livecheck.js`** checks the live page, the function's build and a real two-seat server game (exit 1 on any failure).
- **Verify the push:** every script the page loads exists in the pushed commit, and
  `.nojekyll` is present:
  ```sh
  for f in $(git show origin/main:index.html | grep -oE '<script src="(engine|data)/[a-z0-9]*\.js"' | sed 's/.*src="//;s/"//' | sort -u) .nojekyll; do git cat-file -e origin/main:$f || echo MISSING $f; done
  ```
  CI (`.github/workflows/ci.yml`) runs the suite on a fresh clone and checks the live
  URL after a push. If you cannot reach the live URL, say so.
- **The server table's function must match the page.** After any release that changes `APP_VER`, `DATA_VER` or an engine/data file: `node tools/supabase-deploy.js` (cuts, deploys through the proxy, stamps; `--dry-run` first), commit `DEPLOYED.json`; `node tools/supabase-bundle.js --check` proves it, or the handshake refuses. The access token is never in the repo or in chat.
- **`WIRE_V`** (engine/wire.js) bumps on any payload or prompt shape change, including
  a new top-level game key. A new per-side field goes in `SIDE_FIELDS`, `wire.js` and
  `report.js`'s `seat()`.

### Validation — before every ship

```sh
npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)'   # fail 0; skipped exactly 5
npm run scenes        # does each card DO what it prints (named observations)
npm run fairness      # is any card STRONGER than printed (exits non-zero on a finding)
```
- **Inner loop:** `npm run quick` (`-- <name>` narrows) skips the server-referee family (~60% of the CPU) and
  prints only the summary; it is not the ship gate. Run `npm test` before a release and after any server/wire edit.
- **Skipped must read 5** (the live-wire drills in `drift.test.js`; CI pins it). A drill
  that skipped is not a drill that passed.
- After parser/card-text changes: `npm run audit` (read AUDIT.md; `--write-baseline`
  only after reading the diff), `npm run anchors`, `npm run unanchored`.
- After `index.html` edits: compile both `text/babel` blocks with `@babel/standalone`
  (`presets:["react"], sourceType:"script"`), installed into a scratch dir so the repo
  keeps zero dependencies. Bracket balance alone cannot see a broken page.
- After rules or AI changes: `npm run play '' '' 3` (48 games per hero: 816 at 17 heroes). Read
  POLICY REFUSALS · INVARIANT VIOLATIONS · stalls first — all must be 0 (`draws`, the
  engine ending a dead position, are reported apart and are not a failure). Win counts are
  reproducible, not repeatable: the noise band is a median of ~3 wins and up to ~10, so
  a balance claim needs several seeds on both sides of the change.
- After rules, wire or AI changes: `node tools/chaos.js` (random LEGAL moves mixed into self-play: `legal`/`reduce`
  disagreements, wire replay divergence, view throws, invariants, policy and Sharp refusals; `EPS=0.6` for more). Exit 0 = clean.
- After trainer (`Battle`) changes: `node tools/trainchaos.js` (random taps on the real page through whole trainer games, every hero; page.js deps). Exit 0 = clean.
- UI changes: drive the real page at phone size (393×852) and assert on element boxes,
  not screenshots. `node tools/page.js` does it offline (CDNs and the card DB served
  locally; deps in a scratch dir, see its header) and exports `open()` for drives.
  The page opens on the title screen; `?title=0` skips it (`open()`'s default), and with no
  mode chosen *Battle* opens the opponent step on the Dummy.

### Engine map (`engine/`)

| module | job |
|---|---|
| `parser.js` | card text → effects (`classifyClause`, `fxParse`), costs, keyword predicates, zone/legality readers |
| `types.js` | what a card IS, from its structured type array |
| `game.js` | zone and token helpers, `sv`/`sp` feed voice helpers |
| `sides.js` | the per-seat state shape (`makeSide`, `SIDE_FIELDS`) |
| `priority.js` | phases, combat-chain steps, who holds priority (CR-grounded) |
| `rng.js` | seeded RNG — every draw returns a new rng; store it back |
| `prompts.js` | choices as DATA: `opt pick modal pay reveal target alloc soak` |
| `effects.js` | ALL card semantics (`execute`, `runOps`, `linkPumps`, `linkPayload`, `beginEndPhase`…) — one copy, both boards call it |
| `judge.js` | `reduce(state, action, seat)` / `legal` — the CR turn structure; the table's engine; readers the AI asks |
| `build.js` | how a seat becomes a hero (`buildSide`, `buildMatch`, `buildVanilla`, powCard builders) |
| `view.js` | `view(state, seat)`: the game as one seat may know it; `determinize` (Sharp's root) |
| `sparring.js` | the AI seat policy: `act(game, seat)`, `explain(game, seat)` |
| `advisor.js` | the trainer's Coach's call (`advise`) |
| `invariants.js` | state judge (`check`), wired into every state change and self-play |
| `report.js` | JUDGE!! bug reports, both boards |
| `local.js` `lobby.js` `room.js` `net.js` `wire.js` `hub.js` | play alone / two-phone table (PeerJS), negotiation, sync, serialization; `hub.js` = the judge's table (H3: a third device holds the deck); `local.js` `pace`/`onStep` = the AI seat one action a tick, each heard |
| `announce.js` | Table Talk's announcer: one action + the states either side → what is said (`say`, never naming what the viewer may not see) and the pad's life marks (`marks`) |
| `cards.js` · `actions.js` | card resolver (printings) · blank reference reducer (headless, not on the page) |

**Two boards.** The TABLE (`judge.js`) is the CR-exact engine and seats a person or the
AI. The TRAINER (`Battle` in `index.html`) runs the tuned `[3,4,5]` dummy and is the
regression harness; it does not retire until the merged path passes the same drills.
Both resolve card text through `effects.js`.

### Rules of the code (one line each — history in LESSONS.md)

**State and seats**
- `you()`/`opp()` = seat 0/1, the client's PERSPECTIVE (UI only). `act()`/`foe()` = the
  ACTOR (rules). Write only through `youMut`/`oppMut`/`actMut`/`foeMut` (state is
  shallow-copied). Never write a per-side field as a top-level game key. Builds: `bAct(s)`.
- A seat the dummy fills is always the vanilla pile; a person picks their own hero. An
  AI hero may pilot seat 1 at the table (ruling 2026-10-18).
- When you add a zone or a per-side field, check `invariants.js`'s census sees it. A field
  that copies a card or names one needs a visibility rule in `view.js`'s `CARRIERS`.

**Rules engine**
- A rule, schedule, route or gate that lives on one board does not exist on the other:
  when you find a rule in the trainer, grep `judge.js` for it (and vice versa). Shared
  bodies in `effects.js` are the fix.
- Go again is a GAIN (CR 5.3.5). An instant costs no action point (CR 8.1.6). `instead`
  REPLACES. Pitch only on demand, never to bank (ruling 2026-08-01).
- Prevented damage is not dealt and not a hit (CR 7.5.5); record a trace where the fact
  becomes true. The end phase is CR 4.4.3's fixed order, in `effects.beginEndPhase`.
  There is no deck-out loss (CR 4.5.3); a dead position (nothing changing for 20
  turns, cards left in a deck or not — R8) ends as a DRAW on BOTH boards (ruling R6: one body, `judge.stalemateCheck`, run by `judge.reduce` and by the trainer's `setG`).
- A number the board shows for the link in flight is `judge.linkNow` (the damage step's own `wallTally` + `linkPumps`), a blocker's is `judge.defValueNow` — never `pend.total` or a printed `def` (J30, J24).
- Attack-targets ride on the action as a SPEC (`judge.targetSpec`, CR 1.4.5); an attack
  on an ally cannot be defended (CR 7.3.2a).
- Choices are `prompts.js` specs queued on `promptQ`, addressed to a side. A spec only
  carries fields `buildPrompt` names (`test/speccensus.test.js`); every answer the module
  accepts needs a control on the sheet (`test/promptctl.test.js`). A COST is a `pending`
  settled before the card resolves, never a queued prompt.
- Tokens are real cards on the board (Runechant, Frostbite… are auras); token uids are
  namespaced; a token leaving the arena ceases to exist (`parser.ceasesToExist`).
  Graveyard entries are turn-stamped (`_gy`).
- Rules questions: the `dawnblade-ai` cloud environment can read the CR at
  https://rules.fabtcg.com/en/cr/ (`curl` a section, strip the HTML). A decision still needs the
  VERBATIM quote in the repo (source comment, `tools/approx.js`, LESSONS.md "CR READINGS"); if the
  text does not settle it, record it in `tools/approx.js` and ask the user.
  User rulings are marked `RULING (user, date)`; grep LESSONS.md and the source.

**The AI (`sparring.js`)**
- `act` proposes one action; `judge.legal` disposes. A refusal is always a policy bug.
- It reads NO card text — knowledge comes only through judge readers
  (`keepsActionPoint`, `chargeView`, `arcaneOf`, `grantTakers`, `defendsNow`,
  `abPieceForRes`, …). Deterministic: total orders, uid tie-breaks, never `game.rng`.
- `explain` = `act` plus the reason key at the branch that decided (`CALL_WHY`); it
  powers "<Hero>'s call". Every new decision gets its own key.
- **Sharp** (`act(g, seat, {search:true})`, the AI hero's default) plays candidate actions and
  block sets out through `judge.reduce` from `laMask`'s view: it NEVER sees hidden cards (the
  scramble drill in `test/lookahead.test.js`), its budget is engine STEPS, and Steady/no option is
  the rule policy byte for byte. Phone bound: p95 < 150 ms, worst < 400 ms at 4x CPU throttle.
- A HAND card cast on the opponent's turn is a pitch card missing from your own (v6.68: Iyslander 75->67, Blaze 64->48);
  off-turn casts come from the arsenal, or a census must show the pitch was not needed.
- A policy change ships only when measured: gate it per seat (`SPX`), A/B the hero's
  own seat at 3 seeds (6–12 if unresolved), then the full ladder with every seat on
  (0 refusals / violations / stalls). Record results that do not resolve in QUEUE.md;
  correcting advice the call would show a player can justify a noise-level change.

**Feed and voice**
- The feed is the lesson. A line in the shared feed names the seat (`sv`/`sp`; seat 0 is
  literally named "You"); only a refusal returned to the actor speaks in second person.
  No identifiers, field names or version numbers in player-facing text
  (`noopvoice`, `feedvoice` drills). Keep the advisor's voice: a sharp, warm coach.

**Drills**
- Assert on hands, life, zones, counters and action points — never on feed prose, except
  where the line IS the observable (say so in the drill).
- Use `test/helpers/judged.js` for a real effects context; don't hand-roll one.
- Sabotage every new drill and check the sabotage applied. A fixture where two things
  coincide tests neither; ask for the refusal, not only the match.
- Ask the engine, not the note: a recorded reason is only as good as the day it was
  measured.

### Ledgers and tools

`tools/approx.js` (approximation ledger: stated/open/closed, each with a driven probe) ·
`tools/ledger.js` (keyword status) · `npm run gaps` · `npm run sweep` ·
`npm run crindex` (which CR rules a drill guards) · `npm run cup` / `npm run eight`
(brackets) · `tools/selfplay.js` (the self-play driver every probe builds on) · `tools/chaos.js` (the same, played badly on purpose).

### Editing conventions

When applying many scripted edits in one pass, record misses and continue, then report
them — never abort a whole batch on one bad anchor. Assert a replacement anchor is
unique before writing.

## J39 (v7.46): a press style that moves layout can eat its own tap
`.stage.fl .ib:active{top:2px}` was a harmless nudge for in-flow icon buttons, but the Circuit's Back is `position:absolute;
bottom:…` — on press `top` won, the button leapt to the screen's top, and the release landed on `.frame`: Back did nothing on a
phone. Press feedback is a `transform` (paint only), never `top`/margins. And drives that press with `element.click()` (`tapB`)
skip hit-testing entirely; a button's own journey should press it once with a real pointer down/up at its box.

## M10/M11 (v7.48–v7.49): measure the pilot's mistakes, not only its wins
A win count is the noisiest number this project has (a hero moves ±5 of 192 between seeds); a COUNT of a specific misplay is not.
`tools/matchups.js` counts over-blocks and lethal under-blocks per hero, and each fix was first seen there (Bravo dying at 1 life
holding four blockers; Enigma walling with a hand card and then a defence reaction that stopped the link alone), then A/B'd per seat.
Two traps met on the way: a played card leaves the hand at its PAYMENT (`payConfirm`), not at `play` — a census keyed on the action
that removed it files every play as "other"; and a background A/B reads the engine at each process start, so sabotaging the live tree
while it runs taints a sample — run A/Bs from a `git worktree` snapshot. A tuning constant is measured at two values before shipping:
SPXLETHAL's reach of 2 cost 20 wins over 17 seats, a reach of 1 cost 2 (noise) and kept the fix.

## M11 (v7.50–v7.51): sample the misplay before you tune against it; a "played" figure goes stale
v7.48's flat reach was tuned against a COUNT of lethal under-blocks. v7.50 sampled them instead (`observeGame`'s `onUnder`
hook: power at the defend step vs at the close, every spare card and whether `judge.legal` would have taken it) and the
count split in two: 12 of 34 died holding a payable defence reaction — a plain bug, not a judgement — and the rest to a
pump after the wall. The bug was twofold: `act` closed the reaction branch for BOTH seats once `pend.rxPump` was set (an
attacker's one-pump stop that also silenced the defender), and `rxHold` compared the wall with `pend.total`, the figure
the attack was PLAYED at, which a resolved pump never moves. Any number named "total" on a pending play is the play's,
not the link's: ask `judge.linkNow`. Two traps: `took` (life lost) is capped at the life the defender had, so "could the
spare cards have saved it" must use the real leak (power - wall), or every death reads as savable; and a later A/B's
baseline moves when an earlier fix turns on for the OPPONENTS (Arakni 72 -> 55 against defenders that now answer its
pumps) — compare a gate's off/on in the same run, never across runs. A flat reach cost wins because most foes rarely
hold a pump; reading the foe's deck COMPOSITION (public: hand + deck as one multiset, `judge.foePumpOdds`) put the
larger reach only where it is likely, and it stopped costing.

## M11 (v7.52): ask the reader on the death's own state before you move a threshold
Handoff 16 said "try REACH_ODDS 0.4 / the max pump". Before tuning, `observeGame`'s `onUnder` payload got `atDef` (the
defend-step state) and `judge.foePumpOdds` was asked on each death's own view: 10 of 16 showed share 0 — the foe held
Lightning Press (an instant), Pummel (modal) or Courageous Steelhand (gated), which a reactions-only, no-gate read never
counts. Reading those (SPXPUMPREAD) was the fix; the knobs were not. Once the reader was right, the deaths left sat at
odds 0.06–0.2, and the bolder knob (0.25, max pump) cut the census 16 -> 11 for exactly 0 wins: a lethal under-block
census bottoms out at the foe's long shots, and past that point a lower count is not a better pilot. Two habits: one
snapshot can A/B several candidates when temporary env knobs are read only behind the gate (strip them before shipping),
and `xargs -P4` over (hero, variant) pairs runs 51 tourneys in ~25 min on 4 cores.

## M11 (v7.53): the attacker's half — count what a pump BOUGHT, not whether it was cast
Handoff 17 asked for the attacker's half of v7.50 (Arakni and Dorinthea lost ground once defenders answered pumps). A
census of each attacker pump by outcome (landed because of it / landed anyway / answered by a defence reaction / short
— never past the wall) found 16% short: the policy cast the cheapest legal pump whatever the wall. Holding those
(`judge.pumpShortNow`) is a pure saving and A/B'd +5 over 17 seats. "Answered" (13%) is a card-for-card trade and was
left alone. Two traps: piercing is +N only against a defending EQUIPMENT (reading it always counted Puncture's +1 on
every block and hid 10 shorts), and a gated rider (Out for Blood's reprise) is worth its card only while its gate might
still fire — `effects.gatesOpenNow` = met plus undecidable, never "undecidable = shut". Arcane, measured on the way
(1 seed, all 136 pairs): only 5 heroes ever see a soak sheet (~125 in 272 games) and a barrier stops at most 1 a sheet —
holding blues for Arcane Barrier has too little to win; M11's arcane item is parked on that number.

## M11 (handoff 19, no release): an over-block buys under one damage a card — parked by census
M11's last trick was to over-block (one more spare card) when the foe likely holds a pump. Census first (1 seed, all 136
pairs, 272 games; and 2 seeds at the stricter line): on links fully walled at the defend step, with a legal spare hand
card and `judge.foePumpOdds` (wide) at >= 0.5, the extra card would have been spent 145 times to stop 113 damage
(0.78 a card; 3 of those links killed, which SPXREACH's lethal reach already walls); at odds >= 0.8, 74 cards for 77
damage (1.04 a card). A card blocks ~3, and a denied pump stays in the attacker's hand (SPXPUMPSHORT holds it), so the
trade loses at every line: over-blocking is only worth it where the hit is lethal, which v7.48–v7.52 already cover.
On the way, item 2's first number: Arakni (1 seed, every foe, 348 of its turns) swings a Huntsman dagger on 77 turns
(22%) and casts Scar Tissue ("Target dagger attack gets +3{p}") 13 times in 32 games; of 81 turns it held one, 51
had no dagger swing. The swing is `offence`'s last-resort "spare action", never ranked with the attack reaction that
would pump it — the next lead for why Arakni trails.

## M11 (v7.54): ask WHEN the move was legal, not whether it was at the end
Handoff 19's lead was "Arakni holds Scar Tissue and never swings the dagger; rank the swing with the reaction that pumps
it". The first census asked the wrong moment: at Arakni's END of turn the swing was never legal (194 of 348 ends had no
action point, the rest could not pay or had swung). Asking at every action-phase decision with a point left told the real
story: legal on 287 of 360 turns, taken on 76. Mark of the Huntsman's swing has GO AGAIN, but an unpumped weapon only
entered `offence` as the last-resort spare action, after a hand attack had spent the point, so a free extra attack was
thrown away most turns — the pump-reaction idea was a symptom. `judge.keepsActionPoint(…, "weapon")` (asked as
`effects.execute` asks an activation: `fx.ga`) put it with the go-again attacks: 58 -> 87 of 192 on Arakni's seat. A
"pay only with cards that print no power" variant played the identical games — the cheap answer was already right.
Lesson: before building the clever trick a census suggests, check the plain ranking can even SEE the move.

## M11 (handoff 22): Boltyn's Duty Bound Blitz is the DECK, not the pilot
`node tools/gate-census.js boltyn "Duty Bound Blitz" 1` (32 games, v7.54, Steady) asks per TURN, not per decision.
Boltyn held the card with an action point on 114 turns. The gate ("a yellow card has been put into your soul this turn")
opened on 19, and the card was played on 11. In 58 turns no charge card was in hand at all. In most of the rest the only
yellow card WAS the charger (the census's "yellow" count includes it). In all 8 opened-but-unplayed turns, a charger
WITHOUT go again (Bolt of Courage, Engulfing Light, Light the Way) opened the gate and spent the point. Only Take Flight
(charged: go again), and Beaming Bravado / V of the Vanguard (yellow charged: power over base, so the hero's ability
gives go again) can chain into it, and `judge.gateRaises` already ranks those two. The ceiling for a pilot fix is
about 8 turns in 114, and most of those are unfixable. Verdict: M12 deck evidence, not a policy gate.
Lesson: a "Play this only if" card's idle rate measures the deck's enablers first. Count turns where the gate opened
before you blame the pilot.

## M11 (handoff 23): Viserai BW's Runechant of Lust and Boltyn's charge riders are DECK-shaped — M11 closes
`node tools/card-fate.js viseraibw "Runechant of Lust" 4` (181 copies, v7.54, Steady): 79 played, 85 pitched on its own
turn, never cast off-turn (by design: a hand cast steals your own pitch). The pitch is not a bad pick: `pitchPick` breaks
a pitch tie on LOWEST power, so a 0-power yellow goes first, but at 73 of 96 Lust pitches no other card of pitch 2+ was
left, and the 23 others were mostly Runechant of Sloth, its twin. The deck is resource-starved, not mis-piloted.
Boltyn: Valiant Thrust was legal on 161 action-phase turns with a point; Boltyn had charged on only 14 (played on 6; the
rest went to Duty Bound Blitz). Courageous Steelhand is played 74 of 154 copies. Both need "if you've charged this turn",
and charges are rare (handoff 22's go-again charger shortage) — M12 deck evidence again.
Lesson: three of the last three idle-card leads were the deck. Before an M11-style pilot gate, run the fate census: a
card pitched with no alternative, or a rider whose condition held on under a tenth of its turns, is a deck finding.

## M12 (v7.55): an idle card is not a cut — the four leads all lost to the printed decks
`node tools/board-ab.js <hero> '<cut>' 12` (Steady, 384 games a side, the same seeds; an empty cut measured 0 first):
Gravy minus Limpit/Cutty/Barnacle -51 (minus two of them -18), Kayo minus Wild Ride -15 (and Buckwild -58), Boltyn minus
Duty Bound Blitz red + Valiant Thrust -10 (both Blitzes -23), Prism minus Figment of Hope -154 (and Lay Low -138). Every
candidate lost more seed blocks than it won. MATCHUPS.md's "idle" counts PITCHED copies, and a pitched card is a used
card; Figment of Hope is Prism's win condition even when it sits. Sharp was not run: the rule needs both pilots.
Lesson: idle-rate and fate censuses say why a card is quiet, not what replacing it with nothing costs. A cut needs the
A/B, and the cheaper screen is one copy at a time across the whole list (4 seeds), confirmed at 12 and under Sharp.

## M12 (v7.56): a 4-seed screen's top line is mostly noise — confirm on FRESH seeds, then replicate
`node tools/boards.js --screen <hero>` (4 seeds, 128 games a cut). Blaze's +7/+6 leads went -11/-8 at seeds 4-15; Kayo's
+8 Bare Fangs went -22, Strongest Survive +13 then 0 (seeds 16-27) and -7 Sharp. Azalea was different in kind: its top
three were +10..+12 with blocks 3/0..4/0, and held (+17..+28 at 12 seeds); the PAIR (Memorial Ground 2 + Spire Sniping 2)
beat either alone (+36 Steady) and replicated (+20). Spire Sniping alone lost under Sharp (-5) — a cut can be good only
as part of a pair. Lesson: screen leads under ~+10 of 128 with mixed blocks are noise; confirm on seeds the screen did
not use, replicate on a third range, and test pairs of the survivors, not just singles.

## M12 (v7.57): pooled totals hide a losing replication — veto on any losing run
Handoff 26: `--from` pooled enigma's Big Blue Sky to Steady +23/768 and Sharp +17/768 (blocks 13/9), which passed the old
rule, though its Sharp run on seeds 16-27 was -1 (5/5). Fai's Arcane Polarity (1) gained on all four runs (+22, +20 Steady;
+6, +27 Sharp). Fai's whole screen sat positive (+14..+18 with blocks 4/0) because the default board plays ONCE in a screen:
one unlucky baseline lifts every line, so a uniformly positive screen still needs the fresh-seed step. Also: `--from` used to
rebuild boards only from the logs given, which would have erased azalea's (its logs went with the last container).
Lesson: require every replication to gain, not just the sum; keep earlier boards when a run doesn't measure that hero.

## M12 (v7.58): a uniformly positive screen can reverse whole — Boltyn
Handoff 27: Boltyn's screen had six lines at +6..+10 of 128 (blocks up to 3/0); at seeds 4-15 every one lost (-8 to -19,
two at 0/11 blocks). Same shape as Fai's positive screen (handoff 26), opposite outcome: the screen plays the default board
once, so its baseline is one draw. Briar's two leads (+11, +9) held on all eight runs and their pair beat both singles.
Lesson: never read a screen's magnitude; read only its ranking, and let 12-seed fresh runs under both pilots decide.

## M12 (close-out, handoff 28): the turn-order split — no board earns an order key
`tools/board-ab.js` now prints an ORDER line (wins gained going 1st / 2nd, of 192 each at 12 seeds). The three boards at seeds
4-15 and 16-27, Steady and Sharp (totals reproduce handoffs 25-27 exactly): **Briar** gains in both orders on all four runs
(1st +4..+11, 2nd +6..+15). **Fai** gains going 2nd on all four (+7..+19); going 1st +4, +6, +8 and one -1 (Sharp 4-15).
**Azalea** gains going 1st on all four (+8..+10); going 2nd Steady +26, +12, but Sharp +3 then -7 (pooled -4/384 — the
weakest cell). No order lost on BOTH blocks of a pilot, so no `.1st|.2nd` key: one board per hero, both orders. M12 ✅.
Re-measure Azalea Sharp going 2nd first after any pilot change (it is the cell most likely to flip).

## v7.75 — a one-step instrument cannot see a carried state's drift (M13 S2, 2026-12-09)
The lean spike re-derived each seat's lean copy from the full state at every step, so it read 0 divergences while seven
bugs lived on: a copy that a CARRIED state accumulates (a stale mark riding a sheet's card copy, a carrier resolved back
over a revealed slot, a re-offer counting a hidden card twice) only shows when the copy is never re-derived.
`tools/lean-carry.js` steps each seat's own copy only, through the real wire (sealed, owner-stamped, slim). Rule: a
protocol drill carries the state the protocol carries; a per-step re-derivation is a measuring aid, not the proof.
Also: a PUBLIC move into a hidden zone must leave a known mark (`_kh`/`_kb`), or the other seat's copy cannot follow it.

## v7.76 — an identifier numbered in list order is a name (M13 S3a, 2026-12-09)

Card uids were handed out in deck-LIST order, then the deck was shuffled: anyone who knew the list could read a hidden
card's identity off its uid. Shared seeds hid it (both seats built the same decks). Building each seat's copy WITHOUT the
foe's seed (`tools/lean-carry.js --private`) exposed it, plus three things that silently depended on the shuffle: the
pregame picks (first match in the SHUFFLED deck), and a known-bottom block whose sorted view only matched the owner's
true order because low uids were pitched first. Rule: test a secret by building the observer from a DIFFERENT secret; a
property that holds only because both sides share the secret is luck. Numbering after the shuffle re-deals every seeded
game: re-seed a fixture with a scan that keeps its coverage (`test/explain.test.js` "ex4"), or MAP a recorded script's
uids (same cards, same order) rather than re-recording it.

## v8.14 — a location read as a name (P6, 2026-12-13)

The "played a <NAME> this turn" gate reader (Quick Clicks' Nimblism) also matched Seven Sin Nebula's "played a card FROM A
BANISHED ZONE this turn" and took the place for a name, so the gate asked for a card nobody prints and the sword never swung.
The witness had flagged it for weeks as GEAR NEVER USED and nobody asked why. Rule: a "never used" piece of gear is a question
for `judge.legal`, not a build choice, until a scene shows it can be used. And a scene's settle loop must stop when nothing is
in flight (no `pend`, no stack): passing on an open chain with nothing in flight ends the turn and resets the action points
the scene meant to read.

## S2 round 1 (2026-12-13, at v8.14): a mined feature can be an OUTCOME, not a lever
STRATEGY.md's Azalea "arsenal plays" (d +2.09) was turned into two policies, both A/B'd at 48 seeds (768 games each arm) on
her own seat: SPXARSKEEP (keep the attack the arsenal step would store) 445 -> 446; SPXLOADFIRST (Death Dealer loads an empty
arsenal first) 445 -> 437. The second moved its mechanism hard (loads 51 -> 83 of 84 chances) and the feature not at all
(arsenal plays per turn 0.97 both ways): the feature follows from winning, not the other way round. Rule for S2: before
writing a policy, probe that the mechanism MOVES THE FEATURE (a 5-foe, 30-game census, `observe` in `selfplay.play`); only then
A/B for wins. 48 seeds per arm costs ~2 minutes with `TOURNEY_S0` chunks under `xargs -P4`. The code is on commit bdb6e27.

## PILOT-3 (2026-12-17, at v8.52): a starved turn after a survival block is not a misplay — Viserai, Between Worlds
- **Probe** (the seat's hand at each starved end of turn + its blocks since its last turn; Briar/Dash/Arakni, 3 seeds, both
  seatings, both turn orders): 13 starved turns, mostly a ONE-card hand (Runic Disposition, Otherworldly Sins, Murmuring
  Gloomblade: cost 1-2, pitch 1) after a block of 2-3 cards, several at 1-5 life. Lethal under-blocks (seat 0): Briar's
  Lightning Surge pumped 7 -> 10 into a wall of 9 at 1 life; Arakni's Mark of the Huntsman 2 -> 5 into a wall of 3 at 1-2 life,
  each holding a legal blocker (Malefic Incantation 2, Vexing Gloomblade 3).
- **Measured and left:** `SPXLIVEKEEP=viseraibw` (PILOT-2's gate) `tools/matchups.js viseraibw '' 3`: win 26% -> 26%, starved/g
  0.8 -> 0.7. `SPXREACHMAX` (the reach at the foe's BIGGEST pump, line 0.25, seat-gated): tourney seeds 0-23, 384 games,
  wins 75 -> 72 (41 -> 39, 34 -> 33). Neither is in the code.
- **Why it did not move:** `liveWithout` judges ONE removal; Viserai BW's starving blocks are 2-3 cards, each leaving a live
  hand until the last. And the `starved` counter in `tools/matchups.js` also counts the turn after a block that kept the seat
  alive, so part of a PILOT verdict built on `starved` is the instrument, not the pilot. **How to apply:** before the next
  starved-family fix, split the counter (starved after a non-lethal block vs after a lethal one) and judge the multi-card
  block on the hand it LEAVES.

## PILOT-4 (2026-12-17, at v8.52): the honest starved counter — 22 PILOT verdicts were 19
- **The split** (`tools/matchups.js`): at each link's close, a block is a SURVIVAL block (`savedBy`) when the hand blockers' summed
  live value was all that stood between the link and death (`power - (wall - blockVal) >= hp`). The seat's next starved end of turn
  lands in `starvedSafe` (shown in the hero table and the cell line, never in `errRate`); the flag clears at its own end of turn.
  Drill: `test/matchups.test.js` (Viserai BW vs Dash, seed 7919, first 0: the old counter's one starved turn is now safe; sabotaged:
  no split fails it).
- **Measured** (`node tools/matchups.js '' '' 3 --write`, 816 games, 0/0/0): PILOT 22 -> 19 (DECK 58, VARIANCE 5). Fell away: Azalea
  over Blaze, Dash over Viserai BW, Dorinthea over Lyath, Lyath over Blaze. New: Prism over Bravo (the winner's own starved turns
  were survival blocks, so its error rate fell, not Bravo's rose).
- **What survives is real:** the true starved turn leads the 19: Bravo 12/13/8 starved in its three cells, Iyslander 10, Dash 8, Lyath 7,
  Viserai BW 9; over-blocks lead Viserai (12) and Arakni (12). **How to apply:** PILOT-5 starts from Bravo's starved hands (probe as
  PILOT-3's recipe), and judges a multi-card block on the hand it LEAVES, not one removal at a time (`liveWithout`).

## PILOT-5 (2026-12-19, at v8.54 -> v8.55): Bravo's starved turns are the deck's price, not a tie the policy can break
- **Probe** (`observe` over `S.play`, Bravo vs Enigma/Prism/Briar, 3 seeds, both seats and orders, 36 games): 63 starved ends of
  turn; 30 followed a 2+ card block, 15 a one-card block, 18 no block; gear in 1. The seen family: of two 3-defence blockers the
  tie (`num(a,"power") - num(b,"power")`) spent the BLUE (pitch 3, low power), leaving cost-3/4 reds with pitch-1 fuel.
- **Measured and left (Bravo's seat; tourney seeds 0-47, 768 games; `tools/matchups.js bravo '' 6`):** `SPXKEEPBEST` (equal walls:
  give up the card whose absence keeps the strongest affordable play, `bestWithout`) wins 496 -> 480 (126/125, 120/117, 123/123,
  127/115), matchups 56% -> 56%, starved/g 1.2 -> 1.0, lethal under-blocks 7 -> 1. `SPXLIVEKEEP=blaze,bravo` (PILOT-2's gate; Gemini
  round 3 #3) 246 -> 224 of 384 (starved/g 1.3 -> 0.7: it takes hits to keep fuel and loses the race). `SPXWALLLIVE=lyath,bravo`
  (Gemini #1) 246 -> 245. None is in the code. **How to apply:** the starved counter is not a Bravo misplay signal: fewer starved
  turns cost wins twice. Bravo's next lever is not the block tie; look at Gemini #2 (four gear pieces on turn 1, `ironAt` 4) instead.
- **Shipped (v8.55, Gemini round 3 #4, verified):** `wallNow` passed no state to `wallOf`, so SPXWALLLIVE was off at the reaction
  step. Lyath's seat, tourney seeds 0-23: 85 -> 87. Gemini #5 (flat `LETHAL_REACH`) is the measured v7.48 design, not a bug.

## PILOT-6 (2026-12-19, at v8.55): the turn-1 iron dump is not a misplay; armour first is worth wins
- **Instrument (shipped, tools only):** `tools/matchups.js` now counts GEAR blocks (OVER-BLOCK read hand cards only, so Gemini
  round 3 #2's iron dump was invisible): `gearWorn` (pieces the block wears, via `game.gearBlockApply`), `gearWornSafe` (worn on
  a hit the hand wall alone survived), `gearOver` / `gearOverWorn` (a declared piece could have stayed home). Shown, never scored.
  Bravo vs all, 3 seeds: 4.0 pieces worn a game, 3.8 of them on survivable hits; gear over-blocks 0.5/g. Gemini's count is real.
- **Measured and left (each seat's tourney, 12 seeds = 384 games):** hold iron on a non-lethal hit until it reaches N (an
  experiment in a snapshot, never in the code): Bravo 126 -> 120 (N 6) / 126 (8) / 124 (never); **Kayo 147 -> 141 / 116 / 112.**
  `SPXIRONFIT` (the smallest piece that closes the rest, non-wearing first): a no-op game for game on Bravo, Viserai, Arakni,
  Lyath (biggest-first already spends the 2 before the rest is 1). `SPXIRONLAST` (a hand card that blocks anyway goes first,
  the iron fits what it leaves): seeds 0-11 Bravo 126 -> 127, Viserai 87 -> 89, Arakni 61 -> 61, Lyath 48 -> 45; seeds 12-23 all 17
  seats +6 in sum (Bravo 120 -> 124, Kayo 137 -> 141, Iyslander 98 -> 94), gear over-blocks 0.5 -> 0.3/g: noise. None is in the code.
- **How to apply:** life spent on turn 1 is life all the same; armour first keeps the HAND, which is the next attack. An
  "over-block with iron" counter is a curiosity, not a misplay signal, for single-use (guardwell/temper-1) sets. Do not re-open
  `ironAt` without a new reason; a gear lead worth chasing would be a piece that does NOT wear being held back (none seen).

## PILOT-7 (2026-12-19, at v8.55): Iyslander's starved turns are the deck's price too; Dash's are a different family
- **Probe** (`observe` over `S.play`, Iyslander vs Kayo/Azalea, 3 seeds, both orders, both seats, 24 games): 36 starved ends of
  turn, every one after a 1-3 card block; the starved hand is ALWAYS the generic cost-3 reds (Wounded Bull, Fyendal's Fighting
  Spirit, Look Tuff: pitch 1, defence 2), often two that cannot pay for each other, while the block spent the Wizard spells
  (defence 3: Aether Icevein, Ice Eternal, Polar Cap, Brain Freeze). PILOT-2's Blaze family exactly.
- **Measured and left (Iyslander's seat, tourney seeds 0-23, 384 games; foes on shipped knobs):** `SPXLIVEKEEP=blaze,iyslander`
  197 -> 193 (0-11 99 -> 96, 12-23 98 -> 97); the probe shows it fires (starved 36 -> 29) while wins fall (8 -> 6 of 24). The
  reorder alone (no hit taken; a snapshot edit, never in the code) 197 -> 199 (98, 101): noise. 0 refusals, violations, stalls.
- **Dash vs Kayo** (same probe, 8 games, 0 wins): 22 starved ends, 16 after a THREE-card block; the hand left is one red
  (Rev Up, Hyper Driver, Throttle). Not a dead pair: a lone card after walling Kayo. Not probed further.
- **How to apply:** two decks (Bravo, Iyslander) now say the same: a starved turn bought by keeping the hand's best defence
  is worth it. Do not re-open the block tie for starvation without a NEW signal (a starved turn the seat could have avoided
  at no life cost). The "starved" counter in MATCHUPS.md should read as a DECK fact, not a PILOT misplay (its errRate weight
  is the next thing to question, tools/matchups.js :74, if the PILOT verdicts are re-cut).

## PILOT-8 (2026-12-19, at v8.58 -> v8.59): the lethal under-blocks are two families; the wall now counts what the hit carries
- THE CENSUS (`tools/matchups.js`'s `observeGame(.., onUnder)` over every pairing, Steady, 2 seeds, 1088 games): 66 lethal under-blocks.
  Split by the link's power at the defend step vs at the close: 56 PUMP-AFTER (the power rose after the wall: Dorinthea's Dawnblade +3 or
  +6, Bravo's Sledge +4, Arakni's Marks +3, Briar's Snatch/Second Strike +3) and 10 SAW-THE-POWER (the power never moved; the hit dealt
  MORE than power - wall on its own transition).
- THE 10 were all damage the hit carries: the link's `onHitHero` (Vexing Gloomblade `["arcane",2,"any"]`, Searing Shot `["loseLife",1]`),
  the attacker's hit watcher (Boom Grenade, effects.js `strike`'s `hitWatch` scan; its qualifier is a MECHANOLOGIST attack action), and the
  attacker's `hitNext` grant (Burn Up // Shock's meld half, "the next time an attack you control hits a hero this turn, deal 4 arcane").
  FIX: `judge.hitDmgNow` + SPXHITDMG in `nextBlocker` (`land(x)`: the rider counts only when the hit lands). Census 10 -> 0; A/B +8 wins
  over 17 seats, none down (CHANGELOG v8.59). `condOnHit` is NOT counted (it may not pay).
- GEMINI'S TWO REPROS are both PUMP-AFTER, and both are Lyath/Kayo DEFENDING (Gemini named the seats backwards): Dorinthea's Dawnblade
  vs Lyath under Sharp (8 of 12 Sharp under-blocks in kayo/dorinthea x bravo/lyath, 5 seeds, were Dawnblade); Bravo's pumps vs Kayo.
  One Sharp case walled short at a lethal power that never moved (lyath v dorinthea seed 15839 T16: pd 7, wall 5, hp 2, Tension in the
  Air spare): the SEARCH's wall, not `nextBlocker` (Steady has no such case). Next thread's lead.
- A PROBE TRAP: a census row's `k` is the DEFENDER and `foe` the attacker, and the game's seat order is the grid's (`k0` from the A list);
  `first` = seed - 7919*s (7919 is odd, so `seed % 2` is wrong). Probe both orders.

## PILOT-9 (2026-12-19, at v8.61, no release): the Sharp short wall is a gamble that pays; the two-pump reach almost never fires
- THE CASE (handoff 148): game dorinthea-vs-lyath seed 15839 first=1 (`observeGame("dorinthea","lyath",15839,1,true,..)`; the
  defender is seat 1) T16. Lyath at 2 life walled 4 against Dawnblade's 7, Tension in the Air spare. `laBlockSearch` scored the
  candidates [all four] v 2, [stop at 4] v 4: in its rollout the seat's own Drag Down (-3) took the 7 to 4 and the wall took 0.
  The real foe pumped +3 first (10), Drag Down brought it back to 7, Lyath's hero power made the wall 5, the hit killed. The search
  plays ONE masked deal (`LA.dets` = 1, `SPXLA_K`), and that deal held no pump.
- TRIED, NOT SHIPPED (SPXLA=all, the hero's seat gated, 3 seeds, 48 games a seat, 816 a side):
  (a) THE LETHAL FLOOR (SPXBLOCKFLOOR): where the rules' own wall survives the hit + `foeReach` + `hitDmgNow`, the search picks only
  among sets that do too. Fixes the case; wins 414 -> 400 (9 seats down, 3 up, none up more than 1; Lyath -3, Prism -3).
  (b) the same floor WITHOUT the reach (the power now + the rider): 414 -> 408 (6 down, 1 up). Every way of forbidding the short
  wall costs the plans where the seat's own defence reaction (Drag Down) saves the cards: those win more than the deaths lose.
  0 refusals, violations, stalls in every arm.
- TRIED, NOT SHIPPED (Steady, SPXREACH2, 12 seeds, 3264 games a side): `foeReach` = TWICE the median pump when P(the foe holds 2+
  pumps) >= 0.5 (binomial on `foePumpOdds`'s share and held). 1639 -> 1637: it fires in almost no game (a hand of 2-4 cards rarely
  reads as two pumps). With SPXREACH's 2 (-20), PILOT-8's max pump (0) and this, the pump family has had four cuts; the deaths
  left are long shots.
- GEMINI J66/J67's Steady wall=0 deaths (briar v fai / viserai, s=1/3/4): measured at v8.58, BEFORE PILOT-8. Rush of Power's text
  ("When this hits a hero, deal 1 arcane damage to them") parses as `onHitHero: [["arcane",1]]`, which `judge.hitDmgNow` sums, and
  at v8.61 no Briar lethal under-block appears in any of those seeds, both orders. Closed by v8.59.
- NEXT LEAD IF THIS IS EVER REOPENED: not a floor but a wider look. `SPXLA_K=2` (two masked deals at a block point only) prices
  the gamble instead of banning it; it doubles the block search's cost (phone bound: p95 < 150 ms), so measure `LA.stats` first.

## R11a (2026-12-20, at v8.70 -> v8.71): Briar's tutorial plan — no policy clears the bar
- THE SCREEN: every `subGate`/`seatGate` in engine/sparring.js (53), `SPX<GATE>=none` vs `=briar`, `node tools/tourney.js briar '' 12`
  (seeds 0-11, 192 games an arm, Steady). Shipped baseline 152 of 192. Movers: SPXRXLIVE 148 -> 152, SPXPITCH3 151 -> 155, SPXRXPLAN
  153 -> 156, SPXLIVEKEEP +2, SPXDRLIVE +2; SPXWALLLIVE 152 -> 146, SPXTAKE2 -2, SPXPOLARITY -2; the other 44 tie to the game.
- THE SECOND SAMPLE (`TOURNEY_S0=12`): RXLIVE 150 -> 149, RXPLAN 151 -> 150, PITCH3 149 -> 153. PITCH3 again at seeds 24-35 152 -> 155
  and 36-47 161 -> 157: 613 -> 620 of 768 pooled, one block down. Noise, so Briar stays off `PITCH3_SEATS` and gets no PLANS entry.
- WHY THE BAR IS HARD HERE: Briar's seat already wins ~79% of the field; +5 of 192 is an eighth of her 40 losses. A "+N of the
  losses" bar would be the honest scale for a strong seat (an IDEA, not a ruling). The next policy for her has to be a NEW reader
  (a Briar-specific decision the AI does not make yet: Embodiment/fusion timing, the arcane race), not one of the 53 gates.
- A/B TRAP: a `subGate` set to `briar` turns the fix OFF for the foe too (only the named seat has it), so the "on" arm's absolute count
  can sit far from the shipped baseline (SPXPUT 162/162: Prism without her figment). Compare the two arms, never an arm to the baseline.

## R11b (2026-12-20, at v8.71 -> v8.72): the seat screen on the other four tutorial gaps — Boltyn and Lyath clear the bar
- THE METHOD (R11a's): `node tools/seatscreen.js <hero> 12 4` from a worktree snapshot at v8.71 (53 gates, `SPX<GATE>=none` vs
  `=<hero>`, seeds 0-11, 192 games an arm); a gate at +5 gets `TOURNEY_S0=12`; both halves up, then seeds 24-47 in two more blocks.
- BOLTYN (seat wins ~13%: 24-35 of 192): SPXPITCH3 26 -> 33 (+7); the rest -2..+2. Second sample 40 -> 43, then 34 -> 39, 40 -> 40:
  140 -> 155 of 768, never down. SHIPPED: Boltyn joins `PITCH3_SEATS` (a seatGate: the pitch-up-to-3 knob, Dash's since v8.18) and
  gets PLANS "Pitch up to three cards to pay for one play". The weak seat had room the strong one (Briar, 152/192) did not.
- LYATH (seat ~45/192): SPXEFFPOW 37 -> 46 (+9), SPXRXPUMP +6, SPXWALLLIVE +5 (already on Lyath's seat), SPXBOO +4; SPXTAKE2
  47 -> 32 (-15: Lyath stays off TAKE2_SEATS, as v8.18 found). Second sample: EFFPOW 28 -> 36, RXPUMP -3, WALLLIVE -1. EFFPOW again
  at 24-35 36 -> 48 and 36-47 35 -> 41: 136 -> 171 of 768, every block up. SHIPPED: a PLANS line only (EFFPOW is a subGate,
  already on every seat): "Rank your attacks by the power they have right now". RXPUMP and WALLLIVE: one block each, noise.
- AZALEA (seat ~97/192): SPXPITCH3 98 -> 103 (+5), SPXLETHAL +3, SPXTAKE2 102 -> 91 (-11); second sample PITCH3 106 -> 100. Noise:
  Azalea stays a gap (with Briar). Her next plan needs a NEW reader (an arrow-and-arsenal decision none of the 53 gates makes).
- VISERAI BW (seat ~42/192): SPXRIDER 29 -> 42 (+13); the rest -5..+3. Then 21 -> 35, 29 -> 39, 31 -> 46: 110 -> 162 of 768, every
  block up. SHIPPED: a PLANS line only (SPXRIDER, a subGate, ships on every seat): banish the card that still plays from the
  banished zone. The old gap note (SPXCONDGA 114 -> 112) was measured before the screen tool and on a different baseline.
- THE LESSON: the gates that ship on every seat (subGates) already help some heroes far above the bar; a gap was often a policy
  that ships but was never MEASURED on that seat. Screen every hero before writing a new reader. Remaining gaps: Azalea, Briar.

## R11c (2026-12-20, at v8.72 -> v8.73): Azalea's new reader — the one-shot loader went before the repeatable one
- **Census first, no code** (a probe over `selfplay.play`'s `observe`, Azalea vs every foe, seeds 0-2, both orders, 96 games):
  arrows are played only from the arsenal (CR 8.2.6a, `parser.playZoneWhy`), and she began 472 of 764 turns with an EMPTY
  arsenal (her hand is spent by the end of her turn: 298 of 499 turns end with 0 cards). In ~200 turns that began empty WITH an
  arrow in hand and Death Dealer legal, the first action was Bull's Eye Bracers 76 times ("Use your equipment's ability.
  Nothing better is left to do."): the spare-action fallback walks the gear in uid order. The Bracers destroy themselves; Death
  Dealer ("{r}: ... put an arrow from your hand face-up into your arsenal. If you do, draw a card. Go again") stays and draws,
  and once the Bracers fill the arsenal it has nothing to load. Other leads seen, not built: 596 arrows blocked in 64 games
  (def 3 vs 2 for her non-arrows, so the wall prefers them), and 155 empty-arsenal turns with no arrow in hand at all.
- **The reader:** `judge.abSpendsPiece(g, seat, uid)` (powCard `sd` or `_selfBanish`). **The gate:** SPXKEEPPIECE, a seatGate
  on `["azalea"]`: in the fallback, a piece that stays sorts before one that spends itself. Mechanism: Bracers-first 76 -> 1.
- **Measured** (`tools/seatscreen.js azalea 12 4 SPXKEEPPIECE`, `TOURNEY_S0` 0..84 step 12, from a worktree snapshot):
  seeds 0-47 415 -> 427 (-2, -1, +6, +9), seeds 48-95 394 -> 421 (-3, +21, +1, +8): **809 -> 848 of 1536, +4.9 a block of
  192**, 6 of 8 blocks up. At the bar, not above it. CEO call: shipped with a PLANS line, because the play is right on its
  face (a free card, and a one-shot kept for the turn that needs a second load); the first 24 seeds alone would have read as
  noise, so a borderline gate needs 8 blocks, not 4.
- **Briar** stays the last gap (R11a: no gate clears, her seat wins ~152 of 192). Next lead for Azalea if reopened: the block
  that spends her last arrow while her arsenal is empty (the wall picks def 3 arrows over def 2 pumps).

## R15 (2026-12-20, at v8.77 -> v8.78): Briar's plan came from an ablation, not a new knob
- **Census first** (a scratch probe over `selfplay.play`'s `observe`, Briar vs every foe, seeds 0-1, both orders, 64 games, 545
  of her turns): Embodiment of Lightning made 120 times, used by an attack 119 times; 241 attacks came after exactly one
  non-attack, but only 9 of them with a second non-attack legal (`judge.moves`): the hand, not the policy. Earth made 293 times.
  Her precon costs 0 throughout (every card, Scorpio): 0 payments opened in 118 plays, so the tutorial's pitch tip can never fire.
- **The ablation** (scratch worktree only; the exact patch, in `offenceBase`): `if(first && !(process.env.ABL &&
  g.sides[seat].heroKey === "briar" && !viaWeapon)) return tag(... "keepsAP", ...)`, then `[ABL=1] TOURNEY_S0=0|12 node
  tools/tourney.js briar '' 12`. Briar's wins: 153 -> 50 (seeds 0-11), 149 -> 37 (12-23): 302 -> 87 of 384, 0 refusals/violations/stalls.
- **THE LESSON (R11b's, again, stronger):** a strong seat's plan is a policy it ALREADY plays; switching a gate ON cannot find it,
  switching the shipped policy OFF can. CEO call on the bar (handoff 165 asked): the bar stays "+5 of 192 or more", measured as
  on-minus-off for the hero's seat; a loss-scaled bar was not needed. An ungated policy is measured by a scratch patch (above);
  give it a real `subGate` only when a thread needs to re-measure it often.

## R18 — the look-back (v8.81, 2026-12-20): J141 fixed; J137 and J140 MEASURED, no AI edit

- **J141's lesson:** a state that must survive Back (the Title's hero) is written at the ONE funnel every door passes (`ui/app.js` `sit` -> `rememberHero`), not at each door. J118 (2) patched the F3 grid's `picked`; Single Player's `fight` (a different screen, `ui/select.js`) never got it. Reproduce first: `play` -> `sel-briar` -> `sel-fight` -> `back` x2 -> `train`; the Tutorial's F4 names the mirror hero.
- **J137 (second Embodiment of Lightning):** the print is "When you play an attack action card, destroy this and the attack gets go again." Two tokens both fire on one attack (the census saw `2->0` in ONE `fuse` step) and go again does not stack: the second is wasted as an aura. It occurs in 2 of 80 games (`match("briar", foe, seed, first)`, foes bravo/kayo/viserai/dorinthea, seeds 0-9, both firsts) and comes from the hero's trigger, not a play worth pricing. Census: `SP.play(g, 4000, {observe(before, after, act, seat)})` counting `board` entries named Embodiment of Lightning on seat 0.
- **J140 (Briar's Coach vs her primer):** `SP.explain(g, 0, {search: true})` against `SP.act(g, 0)` on Briar's T1, foes briar/bravo/kayo/viserai x seeds 0-19 (80 states): a go-again non-attack action in hand in 72; the rule policy plays one first in 72 (0 breaks); the search breaks it in 28 (39%): 26 attack first with an attack that has no go again (keys `laKeep` `laHit` `laSafe` `laBoard`), 2 `laHold` end the turn; the two differ in 32. Detection: `T.isAttack`, `P.printedKw(c, "Go again")`, a non-attack with `action` in `c.ty`. The primer's price (R15: 302 -> 87 of 384) was measured on the RULE seat only. Whether the search is right is R19's A/B (`tools/tourney.js briar '' 12`, bar +5 of 192).
- **Re-measuring "live":** `tools/ui-drive.js` `openPage` routes external requests away (offline fixtures), so the live site cannot load in it. Compare the sha1 of the shipped files (`git show HEAD:<f>` against `curl` of the live `<f>`) and drive the local `file://` page; the bytes are the same.

## R19 — Briar's Coach vs her primer (v8.82, 2026-12-20): J140 A/B'd, the search stays, the words name the exception

- **A seat-only A/B can hit a ceiling.** `SPXLA=briar tools/tourney.js briar '' 12` puts only Briar on the search; she won 373 / 372 of 384 (97%) and the bar (+5) could not be met or missed. Re-run with `SPXLA=all` (every seat searching, the foes push back): 333 off / 331 on. Check the base rate before reading a +5 bar.
- **Reading the rules' reason inside the search's turn:** `actSharp` sets a temporary `NOTE = {tags: []}` around `actBase` to learn the a0 key (`keepsAP`), then hands the tags back to an outer `NOTE` (explain). `explain` can also read it directly: `n.tags` holds both the rules' tag and the search's.
- **Two voices, one answer:** when a measured A/B says the search's deviation is no weaker, keep the search and make the words agree (`laOverAP`, a primer line naming the exception) rather than ship an unmeasured gate.

## R20 — Azalea's Coach and Blossom of Spring (v8.83, 2026-12-20): J138 A/B'd, the search stays, the words say "works only once"

- **Census shape (no edit):** `tools/selfplay.js` `match("azalea", foe, seed, 0)`, `SP.act(g, 0, {search: false})` vs `SP.explain(g, 0, {search: true})`, foes azalea/bravo/kayo/viserai x seeds 0-19. A gear activation's uid is in `g.sides[0].gear` (Death Dealer 53, Bull's Eye Bracers 51, Blossom of Spring 49 on that build), not hand/board: a name lookup must read `gear`. The search spent Blossom in 15 of 80, the rules in 0.
- **A weight is not always the lever:** `SPXLA_GW=2` (gear lost costs 2 board points) moved Blossom 15 -> 14: the resource buys damage this turn, so the score was not mis-pricing the piece. The lever was a root-move veto (`SPXKEEPRES`: the search may not spend a `judge.abPieceForRes` piece the rules keep): 15 -> 0.
- **Read both halves, then add seeds:** seeds 0-23 gave +5 of 384 (the bar exactly; one half +5, the other 0). Seeds 24-47 gave -9. 768 games 402 off / 398 on: noise. A bar met only by one half is unresolved, not a win; the CLAUDE.md "6-12 if unresolved" rule applied.
- **Filling a call's words from the search's reason:** `explainNow` keeps the search's key (`laHit`, `laKeep`, `laSafe`, `laBoard`, `laBoardFoe`) and maps it to a clause (`OVERAP_GAIN`) for `laOverAP` and `laSpendRes`; GOCARD is the card of the rules' `keepsAP` tag (`n.tags`). Placeholders are upper-case words the voice drills already accept.

## R21 — the Coach-vs-rules census is a tool (v8.84, 2026-12-20): Prism's "spends some of your equipment" was mostly untrue as a comparison

- **`tools/coachcensus.js [hero|all] [seeds]`** replaces the hand-written R18-R20 script; `all 20` takes ~1 min. Heroes whose foe list includes themselves get 60 states (the hero is also in bravo/kayo/viserai).
- **Read the absolute and the comparative together.** `laBoardSpend` keyed on the line's ABSOLUTE gear lost (`b.spent`), while J147 had made `laBoardFoeSpend` comparative (`b.d.spent`). Probe (a temporary `NOTE.lab = b` in `actSharp`, reverted): Prism T1, 40 `laBoardSpend` calls, `d.spent` > 0 in 5, = 0 in 27, < 0 in 8. A cost every opening pays is not this card's cost: `laBoardEven`.
- **A template with a fill needs a clause for every key that can reach it:** `OVERAP_GAIN` lacked the spend keys, so `laOverAP` said "comes out ahead". `laSpendRes` stays off the spend keys (its sentence already says "spending it").
- **The census's other rows, unacted (no primer broken):** Bravo 14 of 60 and Azalea 10 of 80 "End your turn | laHold" on T1 (the search holds a whole hand the rules would swing); Dorinthea 21 of 80 "Swing Dawnblade | laHit" where the rules burn Blossom of Spring; Dash 43 of 80 all generic (Talishar `laKeep` over Zero to Sixty).

## R22 — the look-back: three short-phone layouts (v8.85, 2026-12-20)

J145/J148/J150 (Gemini and the 375x548 drive) were each a few pixels, and each stayed open for three releases because the drive only asserted "the tip is not under the rail". Lesson: assert the neighbour that was actually hit (`.dk-l .lab` scrollWidth, `tip.top >= bout.bottom + 6`, `rail.bottom <= pill.top`), RED before the fix. At `max-height:600px`: the tip gives back 12 px (padding, heading margin, row margin), the Coach's call label runs inline (`.tut-coach .k` inline; the rail was 97 px, now ends above the pill at 142). The hero preview's label is "Tap a card" (the long form stays in the mockup and `tools/ui-desktop-drive.js`). The tutorial drive flakes on its own at 375x548 (an "arsenal tip never showed" / "log strip never showed" with the CSS UNCHANGED, 3 of 4 runs): the game is not seeded; judge a layout change by its J-lines, not the whole verdict. Gemini round 22 (REGULAR v8.83): J153 stale (v8.84 had it), J154 + J155 real by code, both `explainNow`'s `apTag` branch: it wins ahead of `laSpendRes`, and `apTag[1]` is the RULES' go-again play, which the search may pitch or hold ("Do this before X" with X never played: 15-24% of calls in Gemini's sweep, not replayed here).

## R24 — the Coach's hold on any play (v8.87, 2026-12-20): Azalea's T1, J160, J162

- **What Azalea's hold buys** (8 of 80 T1 states; `n.la.d` printed from `explainNow`): dealt -1..-2, cards +1, spent -2..-3 (the rules' line burns more equipment), board +1..+2. The rules' moves held: Read the Glide Path 3, Death Dealer 3, Scout the Periphery 2.
- **SPXKEEPPLAY A/B** (the search may not answer ANY rule-policy move with "end your turn"; `KEEPPLAY_SEATS = []`): census holds 8 -> 0; `SPXLA=all tools/tourney.js azalea '' 12` seeds 0-23: off 94 + 100 = 194, on 97 + 95 = 192 of 384. Noise: the hold stays, the words name it (`laHoldPlay`, `laHoldPlayEven`; PLAY is "off on <piece>" for an activation).
- **`abIsWeapon` is the TYPE line, not "this attacks".** Death Dealer is a Weapon whose activation only loads the arsenal; `laSwings` used `abIsWeapon` and two states said "Swung now". `judge.abAttacks` asks the swing route `legal` takes (`parser.isWeapon`: a printed power).
- **J160:** `sides.marked` was public and never drawn. A word badge ("MARKED", 11 px, the label minimum) is wider than the 30-40 px portrait and covered it: a 16 px crosshair pip on the portrait's OUTER corner fits every phone. Arakni marks the foe on turn 1 in every seed (a cheap drive state).
- **J162:** the R22 assert `rail.bottom <= pill.top` passed at 0 px. A layout assert wants a margin (here 4 px), and a text box that can grow needs a clamp, or one more line breaks it.
- **The drive needs page deps:** `htm@3.1.1` (play.html's only CDN script) joins the `tools/page.js` DEPS install, or every play.html drive dies on `html` undefined.

## R23 — the Coach's go-again and hold words (v8.86, 2026-12-20): J154, J155, J158

- **The search can say where a card went.** `laSearch` keeps each candidate's end state on the first deal (`best.end`), `actSharp` hands the result to `explain` (`NOTE.la`, `NOTE.a0`), and `laGoneTo(b, seat, uid)` answers held / pitched / played. Replayed J155 before acting: Azalea/Briar T1-3 (10 seeds x 4 foes), 60 `laOverAP` calls: 40 played, 16 held, 4 pitched. Gemini's "15-24%" was low; the claim held.
- **A key built by string concatenation is invisible to the reason census** (`test/explain.test.js` scans the source for `"<key>"`): write each key as a literal.
- **`/GAIN/i` matches "go-again".** Placeholder drills match case-sensitively.
- **J158 A/B:** SPXKEEPSWING (the search may not answer the rules' swing with "end your turn"; `laSwings` = a hand card with power now, or a weapon) took Bravo's T1 holds 14 -> 0, and Bravo's ladder 238 -> 238 of 384 (both halves identical in total, per seed +-1). The held line keeps one card for no less damage (`b.d` {dealt 0, cards +1}): Thunder Quake costs 6, so the swing spends the hand into a block. Words, not a move (`laHoldSwing`). Bravo's primer already has three lines; the call carries it.
- **Census after:** Azalea's T1 `laHold` rows now sit on Read the Glide Path (a non-attack: generic words kept, 8x), not Death Dealer. R24's lead.

## R25 — the Coach names the card it keeps and the board it leaves (v8.88, 2026-12-20): Bravo T1, J159, J165
- **Probe first, then decide A/B vs words.** R24's probe shape (a temporary `console.error` of `n.la.d` after `const hit` in `explainNow`) showed Bravo's laKeep rows: the search swings Sledge (cost: pitch only) where the rules play Thunder Quake, for `b.d` {dealt 0, cards +1}. Bravo's primer (`ui/tips.js`) is all blocks, so no primer conflict -> no A/B, words only. Ask the primer before paying 8 min of tourney.
- **`laGoneTo` "held" lumps hand and arsenal.** 28 of the new `laKeepOver` calls end with the card in the ARSENAL; "keeps X in your hand" would have been false in most. Read the zone off `b.end` when the words name one.
- **The rules' line end is worth keeping (`b.end0`).** A board call can name what its line has in play that the other has not (a multiset diff of board names): Suraya appears in BOTH lines in some Prism states, so naming the search's whole board would have lied.
- **`test/explain.test.js` scans for literal key strings**: build a key by concatenation (`key + "Named"`) and the drill says it has no site. Write each key out.
- **Census, all heroes, generic calls:** 319 -> 181. Next most generic: Blaze 32, Dash 26, Dorinthea 23, Gravy 21 (`node tools/coachcensus.js all 20`).

## R27 — the Coach names the opening it beats (v8.90, 2026-12-21): Blaze T1, J170, J171, J172
- **One sentence shape covered four heroes' rows.** Blaze's 32 generic `laHit` calls (arcane openings over Wounded Bull) had the same cure as Dash's, Dorinthea's and Boltyn's: name the rules' opening (`n.a0`) and the margin (`b.d.dealt`). "Start with this rather than X" is true whether or not the line plays X later, so no `laGoneTo` branch (and no wrong "before" when X is gear that stays in play). Census, all heroes, generic calls: 181 -> 35.
- **Fit-test the words with the LONGEST fills, in a drill.** `laKeepOver` named the card twice; with Fyendal's Fighting Spirit it was 174 characters (4 lines at 375x548). The drill fills each named key with the pool's longest names and asserts <= 160; the second name is now "that card".
- **J172's line:** "played out" is our idiom, gone from every la* reason. Game vocabulary (arsenal, go again, pitch, action point) stays: it is printed on the cards (CEO default).

## R28 — the census reads turns 2 and 3; debuff calls name the debuffs (v8.91, 2026-12-21)
- **`coachcensus.js --turn N` = the hero's own Nth turn = game turn 2N-1.** `g.turn` counts both seats (T2 is the foe's), so "turn 2" in the handoff's sense is `g.turn === 3`. Reached with the rule policy on both seats until seat 0 holds priority in that turn's action phase; games that end first are counted (`ended`), not measured.
- **T2/T3 are already mostly named.** R20-R27's named keys carry the later turns too: the worst generic row was Azalea T2, 14 of 80 (T3: 11). Generic calls by turn, all heroes: `node tools/coachcensus.js all 20 --turn 2` / `--turn 3`.
- **The named-debuff key reuses laBoardNamed's diff** on the FOE's board filtered by `madeBy === seat`. Bull's Eye Bracers (R17's drill state) now reads "Bloodrot Pox and Inertia"; adding a key that only the search reaches also means pinning it in `test/explain.test.js`'s unreached list (the gate's one failure here).
- **Carried:** Gravy T1 `Play Battalion Barque | laKeep` (one deal, seed 18, x3 foes: the rules play Golden Tipple; `laKeepOver`'s fill did not take: check `laGoneTo` for Tipple). Arakni T2 `Activate Blossom of Spring | laSpendRes` 13x (worded; R20's A/B on Azalea was noise; an Arakni A/B is untried).

## R29 — the A/B pair (v8.92, 2026-12-21): one command for a seat-gate test; Arakni's Blossom of Spring is noise
- **`tools/abpair.js <hero> <GATE> [seeds]`** runs R20/R24's four arms (two halves x `<GATE>=none` / `<GATE>=<hero>`, `SPXLA=all`) as parallel children and prints a VERDICT (WIN / UNRESOLVED / NO WIN / INCOMPLETE). On this 4-core sandbox 12 seeds a half took ~9 min wall. `TOURNEY_S0=24` runs the next sample. Run it from a worktree snapshot.
- **SPXKEEPRES on Arakni** (T2 census: 13 of 80 burn Blossom of Spring where the rules swing Mark of the Huntsman): 152 -> 151 of 384, halves -4 / +3. Second hero measured flat after Azalea (R20, 768 games): the resource Blossom buys is spent on damage that turn; the search is not mis-pricing the piece. Don't A/B this gate again on a third hero without a new reason.

## R30 — the look-back (v8.93, 2026-12-21): the clipped Coach reason opens on tap; the Rule-open tip clears the bar

Chromium's `scrollHeight` under `-webkit-line-clamp` equals `clientHeight`: a "is it clipped" test must lift the clamp (inline style) and measure, then restore. A label that adds a line to a card in the rail costs height the pill does not have (first try ran the rail 7 px over it): lay it over the last line. A flat number in a max-height (44) drifts from the token (`--h-bout` 52): use the token. J174 refuted by the existing states4 drill; J175 was real (the Rule-open case was measured for the heading, never for the bar).

## R31 — engine 1 (v8.94, 2026-12-21): a damage number the Coach names must hold on more than one deal

The search scores ONE masked deal (`LA.dets = 1`): its MOVE is fine on that (measured), but a NUMBER read off it is one deal's luck. Before naming a margin in words, replay both lines on a few more deals (`laHitMargins`, deals the search did not score) and name the smallest; if any deal breaks it, say the gain rests on what they hold. Measure words against the truth with `laHitMargins(g, seat, a0, a, 1, 0, g)` (root = the real state; tools and drills only, never the Coach). Dash T1 overclaims 12 of 22 -> 0 of 14.

## V1 — the pile, Fine-tune and the art (v8.99, 2026-12-22): the first step of the visual chapter

- **Read every notice as the person it is told to.** A census of the notices from whole self-play games (every hero, both viewers) found what no screenshot did: the shared feed names the reader ("Gravy Bones looks at the top card of Gravy Bones's deck"), "A CARD" as a label in one play of ten, and one act told twice. `ui/notices.js` `toReader` changes only names, person, a token's own rules text and rule numbers; the log keeps the engine's words.
- **A cost that is still open is not an act yet.** `announce.js` `playedBy` now says nothing while a new `pending` of the actor's waits, for `activate` as for `play`: hero abilities, equipment, weapons, allies and auras all go through a pay sheet, and each was announced at the tap AND at the payment. `used` marks what was already in the arena, so nothing is "played" twice.
- **A card's name can hold a colon** ("Fai plays Art of the Dragon: Fire"): the effect voice read "Fai plays Art of the Dragon" as a source. A source never contains a verb of playing.
- **CR READING (over-pitch, CR 1.14.3b):** "A player may only pitch a card if that card will gain them assets they need to pay an asset-cost or if they are instructed by an effect." The rule is about ORDER: a set of pitched cards is legal when SOME order has every card still needed when it is pitched (for a cost of 3, red then blue is legal, though it makes 4; two blues never are: the first already paid). `parser.pitchExcessWhy` had it right; the page said it wrong (the button asked for more, the useless card looked bright).
- **CR READING (turn structure):** `test/turnwatch.test.js` watches whole games step by step against CR chapter 4 (start, action and end phase). One simplification stands, recorded in `tools/approx.js` (`action-phase-triggers-no-window`, CR 4.3.3): triggers at the start of the action phase resolve without a priority window.
- **Art:** the card host sends no CORS header, so a picture can be fetched only with `new Image()` (+ `decode()`), never read or measured. 6 at a time; a match's own pictures (`warm`) go ahead of the stocked ones. Tokens are found by their printed names in the card TEXT, never from a list.
- **Look at the picture before believing the drill.** The form beat (J197) passed its first drill and left the table dark afterwards, with no art on the card: an end pose needs `keep: true` when its start pose had it, and the Agents' cards come from `judge.agentsNow`, not from a deck list.
- **A counter the engine keeps must be ON the card (J195).** The mat pages drew them, the table did not; stacking then hid the difference between a +1 and a +3 Shield. `ui/model.js` `countersOf` is the one reader, and its words are part of the stacking key.
- **What a finger holds can leave from under it.** A resting finger stops every notice's clock and lifting it starts them again; a fifth notice or an undo takes the
  element away, its `pointerup` never comes, and every later notice would have stayed for good. The removal itself lets go (`x.lift`, ui/notices.js).
- **Four WebKit "failures" that were the drive's (all on v8.98 too).** (1) An animation WebKit runs off the main thread reads as standing still until a frame is drawn, and
  waiting for a frame can take seconds on a busy machine: ask the animation itself (`getAnimations()`, its name, `running`). (2) A synthetic flick the machine held up is a slow drag, which rightly snaps back: time it, and make it again. (3) At pace 0 the computer can open a
  question sheet over the hand before a slow browser taps: answer it first. (4) An announcement can be over before the page has turned: hold the announcer until it has. And print the WHOLE call log of a
  timed-out click: the reason ("... intercepts pointer events") is below the fifth line.
- **A drive waits for the thing, not for a number of ms.** `states` (the refusal chip, 60 ms) and `arena` (a resize, 600 ms) failed on WebKit on the untouched v8.98 too: the page was right, the look was early. Both now poll with a deadline; the assertions are the same.
- **A see-through plate mixes two lines while one slides out from under the other.** Fade the words, never the plate (`ui/announce.css` `an-words`).
- **A long drive is split by screen size:** `UI_VP=393x852 node tools/ui-drive.js --only states`; four processes finish in 90 s where one needed more than 280 s.
- **A class name belongs to one screen (J202, v9.01).** Every sheet is live on every screen. `.last{transform...}` (the table's last play) also laid out the hero grid's `.tile.last`; at rest it looked
  right, because `left:50%; top:50%` on a `position:relative` box cancels the translate, and only the press (`:active{transform:scale}`) moved it. No drive tapped that tile. `test/ui-cssnames.test.js` holds the property; the phones drive now taps the tile marked LAST.
- **A shot of the resting screen cannot show a press bug.** Playwright's "click" resolved with no error while the click landed on the parent: assert what the tap opened, and log `pointerdown`/`click` targets when it opened nothing.
- **`pin-pool.js --only` starts from the PINNED file** and lays the named live records over it; it used to start from the live build, so a new upstream token rode along. Read `git diff data/pool.js` after any pin.

## Full screen (2026-12-22): two roads, and why

- **An iPhone has no Fullscreen API for a page, and an iPad's is no use to a card game.** MDN browser-compat-data (`Element.requestFullscreen`, safari_ios, read 2026-12-22): "Only available on iPad, not on iPhone" and "Shows an overlay
  button which can not be disabled. Swiping down exits fullscreen mode, making it unsuitable for some use cases like games." So Apple touch devices get the Home Screen steps even where the API answers (`ui/fullscreen.js` `state`).
- **A Home Screen app on iOS keeps its own storage.** Nothing carries over by itself: the backup file (ui/identity.js) is the bridge, so the steps offer it before the player leaves the browser.
- **`<link rel="manifest">` on file:// is a WebKit console error** ("Origin null is not allowed"), which fails every WebKit drive. play.html names the manifest as `rel="dawn-later"` (so sw.js and tools/site.js carry it) and the script attaches it on http(s) only.
- **`display: standalone` with `display_override: ["fullscreen", ...]`:** iOS reads the first, Android Chrome the second.
- **A reload leaves full screen, and so does the player.** Only the second may forget the choice: `pagehide` and a hidden page are not the player leaving.
- **A window that is really full refuses `setViewportSize`** (Chromium); resize it with CDP `Emulation.setDeviceMetricsOverride`.

## The hand's words (2026-12-23): a mockup's look, and what it cost

- **The ask was a font; the fix was room.** At 80 px a printed name is 3 px tall, so no font on the card helps. The words need their own height (`--hn` 24 + `--hfoot` 8), and the hand row took 13 to 20 px from the centre.
  Whatever stands between two bars has to be re-measured when one of them grows: the glimpse then rode 4 px (393x660) and 14 px (375x548) up over the banner. No drill saw it, a screenshot did; `ui/layout.js` now fits it and T5 asserts it.
- **Pick a serif by x-height per pixel of WIDTH, not by its name.** Measured over all 377 printed names in an 86 px box: Merriweather 11 px and Noto Serif 87.5 % at 12 px both read well, but Google's file is 49 KB against 15 KB. One cut, one weight, asked for by name (`wdth,wght@87.5,700`).
- **The outline is eight hard `text-shadow`s, not `-webkit-text-stroke`:** an older Chrome ignores `paint-order` on HTML text and paints the stroke OVER the letters.
- **A scroller clips.** Nothing in the hand row can stand above it, so a lifted card's name moves to the plate outside the row instead of being cut.
- **The offline font must be the live font.** `@fontsource/noto-serif` has no condensed cut; `@fontsource-variable/noto-serif` does (one file for every width). `tools/page.js` maps the family to it, or every width a drive measures is wrong.
- **A Range's box is the font's, not the ink's:** a capital starts about 0.3 em below it. Measure that, or a name that is fine reads as cut.
- **`states2` T7 already failed on the released v9.02** (the pill changed in v9.00)**:** the pill joins "Reaction" and "step" with a no-break space and drops "step" beside a GO AGAIN tag. Run the drive's every section after a stage change, not only the one you touched.
- **Words drawn outside a card's box are still the card.** With `pointer-events:none` a tap or a hold on the new name fell through to nothing (0 of 32); a person taps the words. The drive now taps the name itself.
- **EXPLAINED at v9.06 (it was "seen twice"):** `tools/ui-chaos.js` reported "a 400 ms hold on rail-0 did not open the panel" whenever other browsers were busy. The hold always opened: a hold has been 1 s since Alpha M4, the drill gave up 1.97 s after the finger went down,
  and on a loaded machine the panel was painted at 2.3 s. It replayed on v9.05 and v9.06 alike, which is how it was caught. It waits 6 s now.

## The feel (2026-12-23, `ui/feel.css`)

- **A button that shrinks under a finger loses the tap at its rim:** the press starts on it, the release lands beside it, and the browser gives the click to the parent. While pressed it wears a wider unseen `::before`. The drive presses 1.5 px from the edge; without the
  guard the tap is lost.
- **A backdrop blur costs whenever anything BEHIND it moves,** not only while it moves itself. So the rule is not "no blur" but "nothing loops behind one": the title's drift, the threat on the life bar and the coach's ring are held by `.mopen`, and a new `infinite` fails the unit test until it is sorted.
- **The Playwright WebKit on Linux draws no backdrop blur at all** (a bare page with one blurred box shows the same), though `getComputedStyle` says it does. A picture from it proves nothing about an iPhone's blur; tester line 46 asks a real one.
- **"Newly playable" is a memory, not a state.** `.ready` goes off and on several times a turn, as priority passes; an animation hung on the class would flash the hand each time. `freshLit` remembers the turn, and keeps a running pulse on its card through a redraw.
- **A CSS animation replays only on a new node or a new name,** so the number that dropped gets a new `key`. A rise takes the class off and keeps the node, or the next first sight would knock.
- **Read the life numeral at the director's pace.** The number waits for the hit to land, so a drive that plays faster than the beats sees no life lost in 100 moves and calls it a bug.
- **Already failing on the released v9.03, not touched here:** `ui-flow-drive --only boxes` F3 peek at 375x548 and F8 menu (old mockups: the menu has gained rows), and `ui-circuit-drive --only flows` daily-loss (the list predates "Review the game"). Run the same command on the release before calling one of these yours.
- **A box read while a sheet is still springing up is a few pixels off.** Wait for `feel-rise` to end (`--only modes` does), not for a fixed time.
- **Is the menu slow, or is the browser?** The Linux WebKit takes one 100 to 250 ms frame to paint a sheet for the first time, on v9.03 as with the feel, with the blur, the drift and the wash on or off. Measured from the tap: on screen at rest after 227 ms (v9.03) and 331 ms (the 220 ms spring),
  medians of 5, table, 393x660. Compare with the release before blaming the newest effect.

## Gemini's 17-hero plan, checked (2026-12-23, v9.05)

- **A price asked of each piece is not the price of the card.** `soakPolicy`'s card price (QA-A H-4) refused an Arcane Barrier 1 as "a card for a point", piece by piece, so three of them under a hit of 5 were refused three times though one blue
  pays them all. Nobody saw it because no default board wears two barriers: the 272 pairings of default boards play out identically before and after. It lived where the drills never looked, on a SIDEBOARDED board, and it spoke through the Coach:
  Bravo in his four pieces against Blaze was told "Take it" on 17 of 21 arcane hits (6 games); now 2 of 29, both a red or a 1-point hit.
- **So test the boards a player can build, not only the one we deal.** `tools/board-ab.js --gear` wears pieces by name; `tools/boards.js --matchups` measures a plan one foe and one turn order at a time.
- **An outsider's plan is worth reading twice: for what it measured, and for what it assumed.** The line it blamed was the right line and its "simulated" rows were the right size. Its untested "rule" rows were not safe: at 20 seeds the arcane gear it
  proposed cost Arakni 8 games of 40 and Dash 11 of 40 against Iyslander, and Gravy 7 of 40 against Viserai. The API it asked for (a board per foe and order) already existed in `ui/loadout.js` `recommended`; only the gear was missing.
- **`SPX<GATE>=all` used to turn a `subGate` OFF** (it looked for a hero called "all"), while a `seatGate` read it as every seat. Both read it as on now. An old A/B that ran a sub gate with `all` measured "none".
- **A result with no source was said as "resolves"** (J204): the engine writes "+3 Runechants", "Drew 1", "Amp 1" as bare sentences. `announce.js` `OUTCOMES` names those shapes. Before adding one, census the bare lines beside non-attack cards in self-play.

## The hit (2026-12-23, `ui/strike.js`, v9.06)

- **The last blow of every game had been queued, and cleared, since the result screen was built.** It opens with `d.tapThrough()`, which lands everything still waiting with no motion, and the blow was in that queue. No drill saw it, because each asked "does the KO beat play?"
  (the page's own does) and none asked "was the blow on the screen?". `--only hitgame` now counts the milliseconds the lethal number stands in the open.
- **Three beats the motion spec described had never happened:** the attack's lunge (no `attacker` was ever passed), PREVENTED's word (its element was never found), and anything at all for a full block. A role the director cannot resolve is skipped in silence, which is
  right for a page mid-change and hides a beat with nothing in it. When you write a beat, look at a still of it.
- **By the damage step the wall is gone:** the engine files the blockers in the same step that deals the damage, so a drawing of them has to be read off `prev` (`blockH`, `blockG`) and copied. A defence reaction is only a `blockRx` label even in `prev`: four full blocks in the five drill games have no card on the wall, so the shield stands alone.
- **A drill that fast-forwards cannot watch a moment.** At 50 times speed the blow had played before the result screen cleared the queue, so the planted bug passed. The drive now runs fast until the game is over and at real speed from there.
- **Do not freeze a beat by waiting two frames.** The Linux WebKit takes up to 250 ms to paint something for the first time, and by then the number had flown. Slow the clock from the contact hook, then set every animation's `currentTime`.
- **Order beats time:** one MutationObserver on the pictures and the life totals says which came first, whatever the machine is doing. Two frames after a picture is not "after it".
- **An ease-out over a whole clock ends a fade early.** Opacity keyframes with their own offsets want `linear`, or the last quarter of the beat is spent invisible.
- **A drill that fails only beside other work is waiting too short a time for a real thing.** Two did here (the hold above, and `--only feel` counting 5 knocks for 6 drops of life because it read its log 600 ms after the last one). Log the times first, then wait for the event itself, and keep the assertion.
## Nothing changes silently (2026-12-23, `ui/change.js`, v9.07)

- **The drill games had never made a token.** `test/helpers/uigames.js` built its decks from the card database but never registered it with the judge (`J.setDb`, which the page does), so every "creates a Runechant" quietly made nothing and five whole games of UI drills had never seen one. When a harness builds a match by hand, count the common events in it and ask whether the number is believable.
- **"Deck, then graveyard" is not always a mill.** Bare Fangs and Gravy Bones draw and discard inside one step, so the two boards show a card going straight from the deck to the graveyard. Only the feed knows it was a discard. A comparison of two states loses whatever happened between them: ask the feed before naming the event. Film found this, no drill did.
- **A thing that waits to be shown needs a way out that does not depend on what it is waiting for.** An arriving card is hidden until its beat, and a beat can be skipped, cleared or never made. The way out is a CSS animation with a 6 s delay; and the drive holds the row to the engine's board at every rest, not only at the end.
- **A cold art cache looks like a broken page.** In a fresh container `tools/ui-drive.js` fetches pictures one by one, synchronously, and page loads time out. Fill the cache first, in parallel (`probes/warm.js` on `findings/queue`).
- **A new beat has a price in every turn, and the first drill to say so was a mock comparison.** The pictures added 0.86 s to a turn, none of it hurried when the table was behind (feel times are constant by design), and `--only states2` found a hit still on the screen after its 15 s wait. Before adding a beat, sum its planned length over the drill games (`D.plan`), and let anything that is news and not a blow run faster behind a queue.

## The crowded table (2026-12-23, `ui/coach.js`, v9.08)

- **Measure who is under the overlay, not how big it is.** With the Coach on, more than a quarter of the foe's permanents was covered at 100% of your decisions at 375x548 and 390x699, and their hand count at every size. The card had been asked, by three drills in turn, to clear the phase
  pill, the hand and the tip; nobody had asked it to clear the board it was talking about. `--only coach` now plays games and holds the card, call by call, against everything a decision reads.
- **Two overlays with one address.** The Coach and the notices both stood under the bout and neither knew of the other: text printed over text for a month. A drive that opens one of them at a time cannot see it. Look at stills of a real game with everything switched on.
- **A place is a fact about the moment, not about the band.** The middle is empty exactly when a move is asked for the first time; your half is empty when you have nothing in play. `placeOf` asks what is free and answers with a place; one fixed corner would have covered something at every size.
- **Do not clear a flag in an effect.** The open reason was a boolean that an effect set back to false for a new call. On a loaded WebKit that effect ran after the tap that opened it, and shut it. What is open is now the call's own key: a new call is closed because it is another call.
- **"No beat is playing" flickers between two beats.** The director is idle for a moment between a play and its effect. 160 ms of quiet is what makes "the story is told" true once a decision instead of three times.

- **A thing that shrinks by itself must keep its old reach for a moment.** The tall notice (48 to 60 px) steps back to a 24 px line the instant the move is yours,
  which is just when a finger goes to close it: about 1 swipe in 10 in WebKit fell through to the table and turned the page. The slim line now answers where the tall one
  stood for 700 ms (`reach`, ui/notices.js; `.reach:after`, ui/announce.css). Found by the WebKit half of `ui-drive --only tune`, which had been left out of the last gate: run it.
- **A clone has no place before its first keyframe.** Every beat with art waits for the decode (at most 600 ms) after `begin` has made its cards opaque, and `.an-card` stands at 0,0:
  with art 400 ms late, a whole card stood in the top left corner in 118 of 1424 frames of a game (v9.07); 0 now (`ready.veil`, ui/announce-view.js, called by ui/director.js `startRun`).
  One odd line in one drive run ("a notice over the big card [104,0]", passing in every other run) was this: read the numbers in a flake before you rerun it. `probes/corner.js`.
- **The same drive also lied once.** On a loaded machine its press arrived 1160 ms after its look. It measures its own lateness now and aims again. And a page that seems stuck
  half-turned there is WebKit holding an animation at time 0 for a second (`currentTime` 0, `running`), not the pager. Measured alone (`probes/slide.js`): a 220 ms
  page turn settles in 1.0 s there, 1.7 s at worst, on v9.07 and v9.08 alike, so the UI chaos waits 6 s before it says stuck (it said so at 1.5 s: four false findings).

## The match-up look-back (2026-12-24, v9.09)

- **A layer that left the stack is not evidence of who dealt the damage.** `announce.marks` named the one layer that had gone, so an attack becoming the active link was blamed for the Runechants its own play set off ("SCAR FOR A SCAR −2"), 14 of 68 losses in the
  five drill games were wrong and 13 had no name. The feed says it in so many words ("Runechant: 1 arcane damage"); `dealtBy` reads those lines first, and where they do not add up it names nobody. The old drill asked only that A source be named, never that it be the right one: a source is
  now held to the line that dealt it. 34 games, every hero on each side: 448 losses, none unnamed.
- **A default case is where internal names get out.** `panels.labelOf` made a label from the action's own name, so every cost added since v4.85 (discost, soulcost, boardcost, bancost, abtarget, usurp) asked its question in the engine's word. The noop and feed voice drills read the feed and
  the noops, not a button. A drill now walks every kind the options sheet can draw.
- **Two ways to say no are one too many.** `candidates` offered `{uid: null}` and `{yes: false}`; the judge takes both as a decline, and the second was labelled plain "Charge".
- **Ask what a state means before you fix its words.** "ANY BLOCKS?" beside "THEIR PRIORITY" looked stale in 12 of 17 pictures; it is true: each declared blocker hands them priority, they hand it back, and another blocker is legal all the while. The fix was written and taken out again.
- **`:has(.think)` hid the button's words while the chip itself was hidden** (a card held up hides it): an empty button for a second. When one thing stands in for another, both rules need the same condition.
- **A class with no rule.** `lenClass` had given long labels `fit15` since the table was built and no stylesheet had ever heard of it, so the longest names were set in the biggest type. Grep a class the code hands out for the rule that receives it.

## Speed (2026-12-24, v9.10)

- **A grid whose children are size containers lays them all out twice.** `.track` was a grid of three `.pg`, and each mat page is `container-type: size` with everything inside in cq units. A grid item is measured at one size and laid out at another, so every
  layout of the track, however small its cause, restyled both boards: 30 ms at 4x per change, paid by the first frame of a swipe and by every press of the main button. As a flex row of `1 1 0` the pages have one size and the same change costs nothing. Boxes are
  equal to the pixel (`ui-drive --only mat`, 0.00 px). WebKit never had it (about 1 ms per layout before and after): do not claim an iPhone gain from a Chromium trace.
- **A custom property or `inert` set on the stage is a restyle of everything under it.** `--an-bot` changed on the stage as a page turned, and `inert` was put on the pages by the render that starts the slide. A value one element reads belongs on that element;
  `inert` is sealed by the pager when the track is at rest.
- **Sealing late is only safe if resting always happens.** The first cut opened AND sealed at rest. A finger that stopped a slide on its last pixel cancelled the animation and nothing called `done`, so the table stayed `inert` for good: a dead hand, and a
  swipe on it turned the page. All the drives passed; `tools/ui-chaos.js` found it in 1 game of 18, and a replay of the same seed found it 1 time in 2. Now the page that arrives opens at the first frame (`data-on`), only the one left behind waits, and a
  stopped slide always settles. A chaos finding that does not repeat is a race, not noise: read the code it points at.
- **A drill that measures boxes must ask whether the box can be seen.** `tune` failed about 1 run in 6 on "a notice over the big card" for a card held at `visibility: hidden` until its picture decoded.
- **`defer` is the whole of "title first".** Deferred scripts keep page order and run after the parse, so the fourteen files the title reads stay eager and 60 others wait. What breaks is any file that captures a later global at load (`engine/cards.js` took
  `root.DawnParser` once and for all). The screens that need the engine ask `whole()`, which must name one global from the END of each family: a dead file leaves its neighbours alive.
- **`cache: "reload"` in a service worker's install downloads the visit twice.** The page has just fetched all of it. `no-cache` asks the server about each file and gets a 304. (Playwright's `context.route` switches the HTTP cache off: count such bytes through a
  proxy, never with a route in place.)
- **A setting that skips one of two clocks is half a setting.** Speed scaled the pictures and never the foe's flat pause, so at Instant most of a game was waiting for nobody. Same seed, same final position at every speed: the pace is not in the game.
- **Still heavy: the comments.** They are 56% of a first visit (1412 KB gzip, about 620 without them). Serving comment-free twins would be a build step; the user's call. (Taken at v9.11: "The light download", below.)

## The light download (2026-12-24, v9.11)

- **Pages could not be pointed at a built site from here** (the Pages API is refused by the session's proxy), so the light copies are committed. `min/` beside the sources, named by play.html's own tags, needs no setting, no redirect and no second address:
  the service worker, `file://`, the home-screen icon and every old link are untouched. The page's tags ARE the list; there is no other.
- **Keep every line on its line.** Dropping the blank lines too would save next to nothing after gzip, and a phone's error would name a line nobody can open. Renaming variables would save another 40 KB of 1400 and make every report unreadable: not taken.
- **In CSS a comment is not a space.** `.a`, a comment, `.b` is one element; the first cut made it two. No sheet of ours writes that; the drill for the reader found it. In JS a comment that holds a line break IS a line break (`return` then such a comment ends the statement).
- **The one hard question is what a `/` starts**, and it is answered from the token before it; straight after a `}` it is refused, not guessed. acorn's tokens and tree, line numbers included, are equal for all 81 files; `--prove` asks Babel in CI, because a reader that checks itself agrees with itself.
- **A copy that finds its neighbours by a relative path has moved.** The AI worker's `../../data/pool.js` is not in `min/`; the page's fallback to the main thread would have hidden it for good (slower, never wrong). `test/ui-ai-worker.test.js` runs the copy from its own address.

## The end of a game (2026-12-24, v9.12, `ui/result.js`)

- **Ask the picture a stranger's question, with a clock on it.** "Two seconds on the title, five on the result: is this the same game as the table?" found the one screen that failed (black, one gold word, whoever won) in a set where every screen passed its own box drill.
- **A mockup's boxes hold a mockup.** The F7 and C5 comparisons were green while the plate lay on the paper on a short phone, because the mockup did too. A sheet with parts that come and go is asserted by what must NEVER happen (overlap, off the screen, dimmed, a wrong face) at every size, in every ending: `tools/ui-result-drive.js`.
- **`keep: true` outlives the screen.** The director's kept animation stays on its DOM node; Preact gave that node to the next screen, which then stood in the KO's half light and no style said why. Two screens that share a parent and a root tag need a `key` each.
- **"The other one won" is not the opposite of "I won".** The pad wrote a draw as the foe's win. Any reader of `winner` has three answers: 0, 1 and null.
- **A borrowed component brings its own icons.** The plate used `<use href="#...">` from a sprite that only the Circuit's own page mounts: empty rings at the table, perfect in the Circuit's drive. The drive now resolves every `use`.
- **A number the player cannot check is not information.** The Coach's price runs from 0.1 to 500. Over eight games the priced choices had a median near 1 and the top ones 2 to 6: that is four words, and "over" is the fourth, whatever its number.
- **An idiom shape for the voice drill meets card names.** `\bpath\b` flagged Path of Same Ends and Read the Glide Path. A shape that reads player text needs the words around it.
- **Two pointers in one drive.** "A hold did not open the panel" came back twice after its wait was raised to 6 s. The finger is synthetic, but the browser's REAL mouse still rests where the last swipe ended: when a card slides from under it, WebKit sends a trusted `pointerleave`, and the press ends as it should (`live: false`). The chaos drive parks the mouse before every hold, does not count a hold whose card was redrawn first, and prints the press's own state when one fails. A phone has one pointer.

## The playmat (2026-12-24, v9.13, `ui/mat.css` `.cloth`, `tools/ui-mat-drive.js`)

- **Turn the picture by the same number that turns the cards.** One custom property (`--turn`) for both, so the mat and the cards on it cannot disagree about where their owner sits. "As it would be irl" is a fact about seats, not about screens.
- **Ask what the layout covers before you crop.** The first cut centred each face, and the middle row of zones lay on it. The one long strip nothing covers is the far edge between Head and Graveyard; a measured height per hero (`FACE`) puts the face there. The drive computes where all 17 land at every size, so a new hero without a line fails a test instead of losing his face.
- **"Perfectly spaced" is a rule you can state:** on each axis every gap is one number and the end margins are that number too. `space-evenly` says it in one word; the ratios it replaced (1 to 2, capped, then centred) needed a paragraph and gave touching frames on a short phone and dead bands on a tall one.
- **Four viewports are not "every phone".** 360 px wide, the most common Android width, had never been driven: the bout ran off both edges on every page. Widths BETWEEN the design bands are where fixed pixels break; the drive walks 29 sizes on one page by resizing it.
- **A crowded board finds what a tidy one hides.** Every zone full, two counters, the Marked card and the Agents at once showed three labels standing on numbers, all older than this release. Stage the worst board first.
- **A mockup sheet that copies the shipped one is a second copy.** `mockups/mat.css` imports `ui/mat.css` now.

## From the Home Screen icon (2026-12-24, v9.14, `ui/shell.css`, `play.html`)

The user's screenshot of v9.03, opened from the icon on a 390x844 iPhone: the title's badge under the clock, the gear under the battery, and a black strip 47 px tall at the bottom.
- **An absolute layer ignores its parent's padding.** `.stage` padded itself by the safe areas, and every flow screen is a layer at `top:0` in it (`.scr`): the padding box is the containing block, so the padding did nothing. The table is in the flow, so it moved, and what was hung on it by arithmetic (`bottom: var(--h-hub)`) did not: the selected card's name lay 34 px low, on its card. PHONE rule 6 was written, the drive it asked for never was: every drive runs with insets of 0, where all of this is invisible.
- **The fix is the box, not the screens.** The stage is placed at the safe area; `#app` around it is the glass, and clips. A new screen is safe by default and what bleeds opts in (`--out`). Per-screen padding would have been forty edits and a new bug with each new screen.
- **Chromium can wear an iPhone's insets:** CDP `Emulation.setSafeAreaInsetsOverride` sets what `env(safe-area-inset-*)` answers. `UI_SAFE=47,34` in any drive (`tools/ui-drive.js` `openPage`). WebKit has no such switch.
- **iOS opens a `viewport-fit=cover` + `black-translucent` icon one status bar short** (WebKit 301108): innerHeight, visualViewport, 100%, 100dvh are all H minus the top inset, 100vh is right, and NOTHING is painted in the strip, fixed or not, whatever its height. Measured by others on iOS 18.2 (25 launches) and 26.2: a ROOT of `100vh` (html and body) makes iOS grow the page in 0.4 to 0.9 s, with a resize; a child of 100lvh does not. Hence `data-icon` in play.html's head, only where `navigator.standalone` is true (`display-mode` answers `fullscreen` or nothing on some versions). github.com/LivingSparks10/ios-pwa-status-bar-gap. NOT provable here: job aid row 55, and a report's `client.h` against `screen.sh` says whether it grew. If it does not on some iOS, the known way out is `status-bar-style: default`, which costs the art behind the clock and needs the icon added again.
- **A box's own shadow is only as tall as the box.** `box-shadow: 0 -59px` on the 56 px bout left a 3 px light line under the clock: a floor under a tall sheet may be a shadow, a strip over a short bar is a pseudo-element.
- **A media query on height reads the glass, not the stage.** `min-height:800px` gave the hero preview two rows of cards where the stage was 759: size such a thing from `--vh`.
- **`overflow:hidden` still scrolls** when a focus, a `scrollIntoView` or a tap on something off its edge asks for it. Once `#app` was the only box that clips, a tap on a menu row while the sheet was still rising moved the whole screen (10, 74) px and left it there. `overflow:clip` cannot be scrolled; `hidden` stays before it for iOS 15. Found by `ui-drive --only feel`, which compares the menu at rest with the menu of a player without motion; held by `tools/ui-safe-drive.js` (GLASS) and `test/ui-glass.test.js`.

## What the notices say (2026-12-24, v9.15, `ui/notices.js`, `engine/announce.js`)

- **Read the words, not the code that makes them.** Four releases polished how a notice looks. A list of every sentence it says (`node tools/silence.js --said`, 64 self-play games, about 430 shapes) took ten minutes to read and showed fourteen faults no screenshot had: rule notes told as events, engine words, a lost space, a name turned into "you, Black Widow".
- **A headless game needs `J.setDb(DB)`.** Without it no token is made and no hero turns over, silently: the census had 357 shapes instead of 432, and "Inner Chi not found in the database" looked like a finding. `tools/silence.js` never did it.
- **The feed keeps the judge's sentence; the pile keeps the fact.** Reword in `PLAINLY`, never in the engine: the log is where the exact wording is read. A number that matters must survive the rewording (a drill holds "+1" against the rule that drops "+0").
- **A quiet line can uncover an emptier one.** Dropping "that waits on which card is discarded" left "Resolves" in its place. After quieting a line, run the census again.
- **A percentage max-width inside a box that shrinks to its content cuts text that has room beside it.** A row's label takes px.
- **A late board shows what an early one cannot.** Play to turn 9 with `pace=0`, reload to the title and Resume at the real pace: twenty seconds to a crowded table.

## The whole save (2026-12-24, v9.16, `ui/backup.js`)

- **A backup is an allow-list, checked both ways.** The page's stored keys share two prefixes with a server seat and a sign-in, so "everything under dawnblade." would have put a seat's secret in a file people send each other. `KEEPS` names what travels; the same list judges what a file may write.
- **A save feature rots one key at a time.** The first backup (M7b) held all there was to hold that day; sideboards, notes, tutorials, Fine-tune and the autosave came after it and nobody asked the file. A drill now reads every storage key out of `ui/*.js` and fails on one that is neither carried nor named as staying.
- **"The file wins" is a rule per kind, not one rule.** Settings: yes. A note someone typed: join. A count of what was seen: never backwards. A game in progress here: never replaced. A game the record shows finished since: not brought back, or a lost game could be taken again.
- **Merge onto the fuller record.** Recording a backup's games one by one onto a phone with a single game dropped the folded counts (over 2,000 games) and copied the store 2,000 times. The bigger store is the base; the smaller is recorded onto it; nothing older than the base's oldest kept game is, because it may already be in the counts.

## The sound of a match (2026-12-24, v9.17, `ui/audio.js`)

- **A sound can be measured like a box.** An `OfflineAudioContext` handed to the module as its `AudioContext` renders the real graph, compressor included, in well under a second; a Goertzel filter then says which note stands in a window. `tools/ui-sound-drive.js`.
- **A compressor that has just been switched on is not the compressor.** For its first third of a second it holds everything about 12 dB down, in both engines. Measure a second in, or every "one alone" is a fifth of what a player hears.
- **"Never the same twice" is not a random number.** Chance repeats itself, and a drill on it flakes. The golden ratio's fractional steps put neighbours at least 38% of the range apart, always, and replay the same.
- **The wander must be smaller than the meaning.** A hit that wandered 3% could have undone a link's 4% climb. A drill holds the one under the other.
- **A sabotage that changes one of two things proves nothing about it.** "No two touches alike" still passed with the pitch frozen, because the gain differed. Assert each on its own.

## The first five minutes (2026-12-24, v9.18, W3; `ui/learn.js`, `ui/tips.js`, `ui/session.js` `waitWhile`)

- **Film the first game before designing for it.** The plan said "a tip stops the foe's clock" and "a key for the symbols". A camera on a first tutorial game showed two things nobody
  had reported: the Blocking tip lay over the attack to be judged, and it popped up while the notices were still telling what the attack was.
- **A fix that waits makes a new way to be late.** Once tips waited for the notices, a quick player could answer first, and "Blocking" came up over a block already made. So a tip about
  a choice is asked again at the moment it is drawn (`queue.fresh`) and goes back unseen when the moment is gone. The drive that plays one block at once, before the notices end, is what
  found it; a drive that politely waits never would.
- **`canDeclareDefenders` is about the STEP, not about whose move it is.** After your blocks the defend step stays open while the attacker holds priority. At pace 0 no reader ever sees
  that state for long; at a person's pace the tip came up over "Waiting for Kayo". A detector of "your moment" asks `waitingOn` as well.
- **The announcer's hold has a cap (6 s) and the reader's has none.** `holdWhile` protects against a beat queue that never drains, so it must give up. `waitWhile` waits on a person, who
  is allowed to put the phone down. They are two predicates on purpose.
- **A plain word is a claim about a rule.** The 50-odd glosses are ours, not the public text, so three checks hold them: every keyword the pool prints has one, each stands above the rule's
  own sentence on screen, and a number in one must be a number in the rule (`test/ui-learn.test.js`).

## Try it again (2026-12-24, v9.19, W4; `ui/again.js`, `ui/review.js`, `ui/session.js` `apart`)

- **A record is every seat there ever was.** A game kept as its deal and its actions needs nothing more to be sat down in at any choice: cut the list, replay it. The whole step is one slice; the
  work was in everything around it that assumed a session is a game (the save slot, the last heroes, the Field, the tutorial's marks, the Coach).
- **What is not a game must be told so at each door, by name.** `apart` takes the save slot away from the session itself (`save: null`), so no caller can forget; `gameOf` answers null for
  ctx "again". The drill compares the store's bytes before and after a whole second try, not a flag.
- **Compare at the moment the price was taken.** The Coach prices a choice to the end of this turn, or at a block through your own next (`costOf`). Laying the two tries side by side at any other
  moment would show a number nobody promised (`untilOf`).
- **A payment taken back is not a choice.** Playing a card opens a payment first; `payCancel` puts the choice back, but only while THAT card is being paid for.
- **Records must come from the table, not from a loop.** Drills that built a game by asking `waitingOn` and `act` in turn could not be replayed against the live foe: a session asks the foe after every
  action, and the foe may declare its blocks while the attacker still holds priority. Make a record with `openLocal` + `replay()`.
- **A file that loads later is not there when the table is drawn.** The table held `root.DawnUIAgain` from its last render, before the Review had fetched it: "The table could not be dealt". Read a lazy
  module at the moment of the tap.
- **The sheet of an on-demand page can wait too.** `ui/lazy.js` now appends style sheets; the Review's rules left the first visit and paid for the new step.

## The wide window (2026-12-25, v9.20, W5; `ui/wide.css`, `ui/tips.js` `short`, J233)

- **A counter on a hero has no uid.** `counters.hero` is a word, not a card, so every screen that asked "what is on this uid" was silent about Blaze's energy, and the board page asked with a uid that
  never matched. A thing the rules count must be drawn from the key the ENGINE writes (`parser`/`effects` put it there), and the drill sets that key.
- **A cost the player pays out of a purse needs three numbers: held, price, left.** The replay of J233 shows the sheet opened, a card ticked and unticked, and closed. Nothing on it said the price. The printed
  text did, below the fold of a small phone; the plain sentence replaced it.
- **A wide layout is its own sheet with its own door** (`media="(min-width:700px)"` on the link): a phone never applies it, so the phone drives stay the proof that nothing there moved. Two sizes only:
  a column (700 px), and a poster (900 px wide AND 560 high, so never a phone on its side).
- **"Compact" is about height, and a laptop is short.** `data-band=compact` answers at 1280x800, so a small phone's rules land on a computer. A wide rule that must win says `html[data-band]` before it.
- **The table's bands were measured on phones, where wide means tall.** 1366x650 took the 430 px phone's sizes: a 182 px attack in a 126 px middle, the Coach on its power. No drive stood there: the coach game ran at
  1280x800 alone, passed or failed by how far its clock let it get, and had been 3 px off since v9.08. It now also plays 1366x650 and 1024x768. A drive that stops on a timer proves less on a busy machine: lengthen the
  game once when it goes red, before calling the red new.
- **Two sheets, one class name.** `.slab` is the table's slab and the sit-down's; the table's `border-left` showed as a violet sliver on every phone for months. A leftover nobody drew is a computed style
  somebody else wrote: ask `getComputedStyle`, not the file you are in.
- **A tip may be cut, not moved, when there is no room.** W3 left part of the attack under the tip on a 548 px phone because no place was free. Half the words was the answer, with the whole one tap away.
- **A drive that rebuilds `min/` undoes a sabotage made in `min/`.** Break the source.

## Plain words (2026-12-25, v9.21, W6; `test/plainwords.test.js`, `ui/app.js` `holdFlow`)

- **A question is read by the person who knows the least.** The prompt titles grew one card at a time, each written by whoever had just read the rule: "rider", "resolves", "(CR 1.4.5a)", "the card does not say at
  random". Each was true and none was a question a new player could answer. Read them as ONE list: a census of every prompt raised in a run of chaos games is a page long and shows the voice at once.
- **"You don't have to." is the most useful line on an optional sheet.** `MAY` in `effects.js` is that line, once, so forty sheets say it the same way.
- **A price has a verb.** One pay sheet served resources, a destroyed card, a counter and a tapped hero, and drew coins for all four with PAY on the button. The label comes from what the engine will take (`destroyUid`,
  `tapHero`, `spendCtr`), never from the title.
- **Test pins on wording are the price of plain words.** Eleven drills matched the old phrases, and `tools/selfplay.js` COUNTED by them (a counter that finds nothing reports 0 and stays green). Grep `tools/` for a phrase, not only `test/`.
- **A drive that is always red hides a real one.** Flow F3 and F8 were red for twenty handoffs on mockups nobody had redrawn, circuit C6 for four px of a name that wrapped. All three were an hour's work, and the first
  green run is worth more than the pixels.
- **One Escape, and the browser's order decides.** The sheets with an Escape of their own call `preventDefault`; the app's listener looks a tick later, so it never presses twice. "Nearest" is the reader, a scrim, then
  the LAST Back in the page (a sheet lies after the screen it covers).
- **A hit area can grow without moving anything:** `::after` with negative insets, over its neighbours by `z-index`, measured with `elementFromPoint` down the line (`tools/ui-flow-drive.js --only select`).

## The front door (2026-12-25, v9.22; `ui/about.js`, `test/ui-front.test.js`, `tools/ui-front-drive.js`)

- **People share the address bar, not the address.** The card tags stood on `index.html` for a year; that page redirects, so the link a player copies is `play.html`, which had none. Ask what is in the bar after the first
  second, and put the card there too. One drill holds the two pages' tags equal.
- **A page that switches on "is there a query" is broken by the first app that adds one.** Facebook, Reddit and mail tools append `?fbclid=`, `?utm_source=`. `index.html` read any query as "the classic board, please", so
  a stranger from Facebook got the old game. Name the queries you answer; everything else is a plain visit.
- **A preview picture is cut to a square by half the messengers and dropped by some over about 300 KB.** The name and the line stand inside the middle 630 px, JPEG at 93 KB (the PNG was 670), and its address carries `?v=`,
  because messengers keep a picture by its address.
- **The loading line is also the failure notice.** The app removes it as it starts, so a last inline script that still finds it knows the app never came. It was proved by accident the same hour: a duplicate `const` in
  `ui/app.js` stopped the page, and the page said so. That script is written in old JavaScript on purpose: it must be read by the browser that could not read the rest.
- **Ask a stranger where they already are, in the place of a line that says nothing.** "Was anything unclear? Tell us" took the slot of "Run it back?" on the result, so it cost no pixel; a tap alone is a full answer.
- **A 44 px hit area does not need 44 px of layout:** negative margins give the row back (`.cap.ask`).
- **WebKit in this container starts a blurred sheet's slide about 0.4 s late** (`getAnimations()` says running at time 0). The menu does it too: it is the software painter, not the page. Look again until clean, with a limit.

## v9.23: a friend taps a link (2026-12-25)
- **A code needs a place to type it.** play.html showed four letters for a year and had no field for them; only `?join=` ever opened a friend's table. Follow an invitation from the RECEIVER's empty phone, not from the sender's.
- **Sending the link breaks the table it links to.** The host must leave the page to paste it; iOS suspends the page and the rendezvous drops the id. PeerJS 1.5.4 says `error` {network}, then `disconnected`; `peer.reconnect()`
  claims the same id with the same token, and every failed try ends in another `disconnected`, so one timer behind that event is the whole retry. `open` fires again on success: anything hung in the first `open` must not be hung twice.
- **Losing the rendezvous is not losing the friend.** With the data channel open, a PeerJS `network` error is no news; it used to mark the table as dropped.
- **A drive over a fake wire proves the page, not the wire.** `tools/ui-link-drive.js` runs the real PeerJS against `peer` on this machine, two contexts, WebRTC with `iceServers: []`. WebKit in this container has `RTCPeerConnection`
  but its ICE never gathers, so there the two phones cannot meet; the drive asks the engine first and says so in capitals.
- **`history.replaceState` cleans one entry.** The entry beneath, made before a pushState, still carries the old query and brings it back on Back: clean on `popstate` too.
- **"Red under load, green alone" was a real bug.** A notice leaving by its own clock let go of the finger at once while it still showed for 180 ms, so a swipe on it was a swipe on the table and turned the page. Ask the code which press
  could do the wrong thing, then press exactly there: `getAnimations`/class polling made it fail every time, in both engines, in one minute.
- **A default is not a memory.** "LAST" sat on the hero the page had chosen for a person who had never played.

## v9.24: the rules of time (2026-12-25, `engine/clock.js`, `test/clock.test.js`)
- **The rope belongs to the decision, not to the action.** With two free seconds on every logged action, a finger that toggles a card each 1.9 s would never pay for its time. An action that can be taken back (a pitch chosen, a blocker
  declared, a payment opened) leaves the decision open; `seconds` counts from the decision's start, so rounding down happens once and not once a tap.
- **A default that takes a payment back must not walk into it again.** `payCancel` from a sheet's payment puts the ANSWERED sheet back, "pay" still chosen: confirming it opens the same payment for ever. So the default changes the answer to no first.
- **Nobody may light Last Light.** An action that ends a game early on life would be sent by whoever is ahead. The log's own seconds light it, the same on both phones (`judge.lastLight` is called by the fold, and is no action).
- **Both clocks under 30 s must stop at once, not at the end of the step:** otherwise the player who is thinking falls to 0:00 while the other is under 30 s too, and loses the game that Last Light was made to save.
- **006 wrote the draw rule as a check with no name.** `015_clock.sql` finds it by what it says (`pg_get_constraintdef`), because a guessed `results_check1` is a guess.
- **A log that is audited without its seconds knows no Last Light.** `net.js auditLean` replays actions only; B3 must hand it the clock's fold before a clock goes on the wire.

## v9.25: a game survives a phone call (2026-12-25, `ui/friend.js`, `engine/room.js` hold, `test/leanreturn.test.js`)
- **Write before you send.** The host saves a move before its COMMIT leaves, so what the friend has seen, this phone remembers. The reverse order makes a host that is behind its own guest the normal case and not the rare one.
- **The rare one is real all the same:** `localStorage` reaches the disk a moment later, and a killed page can lose its last writes. A restored host therefore plays nothing until its guest has said how far IT is.
- **A step in flight needs a number that survives the page.** Without it a repeat is a second move, and a player who has shown a card by proposing it could reload and choose again.
- **A sleeping phone closes nothing.** Its half of the line still looks open, so "one opponent per table" turned the friend's own new call away. The right caller REPLACES the line; who is right is proved by a secret, not by being first.
- **A heartbeat that starts at the first beat has a hole in front of it.** A phone that slept inside the first 4 s was never missed, because "silence" was only counted once a beat had been heard. The drive that paused the real page (`Debugger.pause`;
  `setWebLifecycleState` does not freeze a page with a live data channel) found it, the fake wire had not. Ask at once.
- **PeerJS:** `destroy()` after a refusal comes AFTER its `error` event, so ask `destroyed` later, behind `disconnected`. The rendezvous sends no OPEN to an id it still knows by the same `token`: do not wait for one. A new page needs the old `token`, else its own id is "taken" for up to 90 s.
- **`onState` runs before the session logs the move.** A save hung on it is one move short, and one hung on the ending writes the slot back after it was cleared.

## v9.26: the second pipe (2026-12-25, `engine/pipe.js`, `test/pipe.test.js`, `tools/ui-link-drive.js --pipe`)

- **Give the second transport the first one's shape.** `pipe.js` answers a constructor with PeerJS's own events, so redial, proof and heartbeat stayed one copy in `room.js`. Everything new in that file is only WHICH door, never what happens behind it.
- **A host's line counts from the friend's first word, not from `open`.** A direct line can open at the moment its caller gives it up; the host would sit down across from nobody. That moved the first word ahead of the session's listener, and `ui/session.js` made its lobby AFTER listening: the hello fell on the floor and the host waited for ever. Make the state first, listen last.
- **The fake wire passed and the page did not, twice.** (1) the lost hello above; (2) a host's page killed without a goodbye took 24 to 32 s to be missed, because the drive's bridge drops what a dying page says. A phone does that too, so a returning host now says "up", and the friend's line ASKS (a replayed "up" costs one question).
- **Moving a line needs one side to look away.** At the deal the guest dials the new channel while the old one still carries the game. The host lets the old line go first, and its goodbye overtook the new line's answer: for a moment that is not a lost line (`leaving` in `room.js`).
- **A public channel's name must be a secret too**, and four letters are not one. The key rides behind the link's #, and anything that prints an address (a report, a log line, a screenshot) prints the key.
- **supabase-js's `channel.send` before the channel has joined falls back to a web request**, one per message and in any order. Say nothing until SUBSCRIBED; the numbering sends it again.
- **`:compact` is not "a short window".** Safari's 390x664 is not in the compact band, and its throw buttons were 4 px from the hero's name. The rule is a height (`max-height: 719px`).

## v9.27: a restore that dropped the campaign (J250, 2026-12-25, `ui/backup.js`, `test/identity.test.js`)

- **`null` meant two things.** To `ui/identity.js` and `ui/backup.js` it is "this phone's storage"; to `ui/circuit.js` only `undefined` is, and null is no storage. `restore(null, ...)` saved four things and quietly not the fifth. Every unit drill handed over a fake storage, so none asked the way the page asks: **call a function in a drill with the page's own arguments.**
- **The drive restored onto the phone it had just backed up**, where the record still stood. A restore is only tested on an empty phone.
- **A success message must read what is there now**, not what the file promised.

## v9.29: the practice clock (B5, 2026-12-26, `ui/rope.js`, `test/rope.test.js`, `tools/ui-rope-drive.js`)

- **A clock needs an answer to "when does a decision begin?"** Not when the engine asks: the page is still telling the last move for up to several seconds. It begins when the story is told, with a cap, because a story that never ends would be a way to stop time.
- **Ticks are not time.** A locked phone runs no interval. Every look adds the whole gap since the last one to whichever account it belongs to (thinking, or covered), so ten minutes locked behind the menu cost nothing and ten minutes locked at an open decision cost one default.
- **One default per absence, never three.** While the page is hidden nothing is played; on waking the open decision is judged once, and the next one starts from now.
- **A drive with a fake clock still has a real one:** CSS animations run on the browser's own time. A plate was "off the screen" three times because it was read while it slid in. Ask `getAnimations()`, do not guess a wait.
- **A tilted paper's lines have boxes 4 px taller than their words.** Two lines that never touch overlap by their boxes; look at the picture before moving the layout.
- **A sabotage that passes can mean the drill never reached the case.** The game lost on time ended on a decision with a single answer, which the Review skips anyway; the drill now asks for a last decision with two.

## v9.30: the big card and the plate (J256 to J259, 2026-12-26, `ui/layout.js` glimpse, `tools/boards.js --add`)

- **Centred is only right when nothing else is there.** The big card of a play covered the plate's words by 28 px on every phone from 390 up, for about 2 s a play, and no drive asked. A probe that samples a whole game every 60 ms and counts overlaps found it at once: 320 to 363 samples before, 2 to 39 after (cards in flight).
- **The pair's place was the answer already:** the card stands where it stood when a pitched card lies beside it, so one place serves both.
- **An outside screen is a list of hypotheses.** Gemini's eight boards came with p values from the seeds that chose them; on 48 fresh seeds per turn order and pilot, two of eight held (Bravo, z 4.3 and 3.1; Kayo, 2.7 and 2.6), one came close (Dorinthea with Nullrune Robe, 2.4 and 2.1) and five were noise. `--from-matchups --add` puts a small run beside the file's slots; without it the run replaces them all.

## v9.31: a clock that only one side can start is a weapon (B4)

The design said a false call "costs the called phone a second" and that "I am here" must not stop the clock. Each sentence is right alone; together they
let a phone call the judge the moment its foe began to think and burn the foe's two minutes inside the foe's own rope, five calls at 24 s each. And a lean
move needs both phones (`rv`), so hanging up on a player who is to move made THEM the silent one. Rules that came out of it: (1) before building a penalty,
play the cheater's best game against it with both players' numbers written down; (2) whoever can start a clock must not gain by starting it early: the called
side's own claim is believed once and bounded, not ignored; (3) "who owes the next word" is not "whose turn it is" in a protocol where a move takes two;
(4) a cap that protects the server must slow, never refuse, or the last use of it is a licence; (5) a verdict without the other side's signature is one
phone's story and must wait as long as an honest sleeper could need.

## v9.32: a clock that two people share (B4b, 2026-12-26, `engine/clock.js` `late`, `ui/pair.js`)

- **A rule about time needs a refusal, not only a count.** Since B3 both phones agreed on every second, and nothing followed from it: a move 400 s late was a legal, signed, rated move. Agreeing on a number is not enforcing it.
- **"The clock did it" is a claim like any other.** A default is a free pass for a move that arrives late, so a cheat marks its own choice as the clock's. The rule is that the entry must BE `judge.defaultFor`, and the whole game decides, because a phone cannot check a choice made from a hand it does not see.
- **Two equal records are not two witnesses when both wrote down the same lie.** The honest phone logs the other's false default faithfully, so the records match and the one-in-ten replay is all that stood there. The phone that found it wrong now says so.
- **A drill that jumps in time can jump over the thing it asks about** (two candles gone in one look). Say in the drill how often it looks.
- **A sabotage anchor is a line of code:** adding a clause to the line broke a drill that had nothing to do with it. Anchor on the clause.
- **The panel that said "Waiting for" covered a game that was still being played.** When a new path (moves through the judge) makes a state playable, look for every screen that still treats it as dead.

## v9.33: count by listening (A1, 2026-12-26, `engine/effects.js` `EAR`, `ui/tally.js`, `test/tally.test.js`)

- **The feed is prose and the state has only totals, so neither can say which card did what.** The count hangs one listener on the places where life moves. It costs a live game one `if`.
- **Books that must balance are the drill.** Sent = through + blocked + prevented + past + ally, for each seat and turn, and each life lost is the pad's. Then every kind of record is dropped in turn and the books must break: that found that a listener nobody checks is a number nobody can trust.
- **A mock's figures counted by a throwaway probe are a second, independent reading.** The shipped count gave the same ones for the same game; the drill keeps the game.
- **Retiring a feature: its readers are somebody else's too.** `ui/review.js` held `dealt`, `cardOf`, the card reader and "what is a choice", which the second try needs. They moved first (`ui/again.js`), with their drills (J86 to J93); then the file went.
- **A drive that reached a part through the retired door keeps the part.** The Coach's card was only ever held against a crowded table by `&coach=1` in a practice match. It is opened from a saved tutorial now, and the first run found it lying on the last act at 390x699.
- **"Pass" is five different answers** (J269). At their attack the reason must speak of the hit: stopped already, the rest taken, nothing able to block, armour kept, no power at all. The drill checks each sentence against that table, not only that a sentence is there.

## v9.37: who gave the bonus (A5, 2026-12-26, `engine/effects.js` `gift`, `ui/tally.js` `ledger`, `ui/sums.js`, `test/gifts.test.js`)

- **The plan said "a wire change"; the replay said no.** A bonus has two moments, given and spent, and both happen inside one replay. Whatever only the past needs to know belongs in the listener, not in the state every phone must carry. Ask of each new field: does the GAME need it, or only the story of it?
- **Let what cannot be named raise an alarm, never fall to the attack.** The first version passed a remainder off as "the card's own", and 1,557 attacks looked clean. Made nameless instead, the same games showed Spectral Shield's counters and Drill Shot's own piercing at once.
- **One sum a game, never a running total.** A total that is added to can be added to twice (a restore, a second tab, a crash between two writes) and nobody can ever tell. A key per game cannot.
- **"None" is not 0, one level up:** a card's gifts over ten games of which four know of gifts are shared over four.
- **A sentence that was true of the old data can be false of the new:** "Its help shows on other cards" was a fair guess while nobody knew. Once the count knows that a card gave nothing, it is a lie. When a number replaces a guess, reread every sentence that stood in for it.
- **A listener put back by the one it was taken from is a loop for whoever wraps it.** The drill that leaves one kind of event out must hand back the same wrapper (`linkNow` mutes the ear and restores it).

## v9.38: an approximation is a promise about the usual case (J284, 2026-12-26, `engine/parser.js` `wardBearers`)

- **"The cheapest goes first" was written when no ward could hold anything.** Prism's shields hold counters, and the tie fell to the uid: the one with three counters died for 1 damage. When a card arrives that puts something ON the thing an approximation ranks, the ranking needs the new key. `tools/approx.js` `ward-spend-order` still stands: the choice is the player's by the rules, and that is the next build.
- **A figure defined in one file and added up in another needs its definition beside the sum.** `sent` holds `past`; Highlights added it again (J283), and its hand-made drill had the same mistake in its fixture. A fixture must be able to come out of the real count.

## v9.39: two real pauses in the middle of damage (J284, 2026-12-26, `engine/judge.js` `strike`, `engine/effects.js` "warded", `test/wardchoice.test.js`)

- **A step that may have to ask is worked out once in silence, then run.** `strike` tries the damage step under `EAR.hush`; if a choice of ward comes up it throws that try away, keeps the link with `wardHold` and asks. Nothing half done is ever on the table, and the listener hears the step once.
- **`EAR.hush` is a flag, not a swapped function.** Taking the listener off and putting it back looped for whoever had wrapped it (the tally's drill): the v9.37 lesson, met again.
- **An old report that shows a missing question cannot be replayed past it once the question exists.** That is the fix showing, not a break: say so when marking it.
- **CHOOSE is a held button:** a drive that clicks it does nothing. `tools/ui-ward-drive.js` holds the mouse for 1.4 s.

## v9.40: a target nobody proposes, and a plate nobody took down (J292, J286 to J290, 2026-12-26)

- **Offering a move is not enough if the score cannot see why it is good.** With every aura offered as a target and still priced at 1, Sharp attacked none in 48 games. When a move is never chosen, look at what it is worth before looking at whether it is proposed. Gemini read that right from the code (J288).
- **A change can be right and win nothing.** Neither strength wins more against Prism with it (CHANGELOG v9.40). It ships because a person at the table sees an opponent that does the thing the card asks for, and because it costs nothing.
- **"Stays until the next one" needs an end.** The plate of the last play had been held against every label at every phone size, with an empty table: the middle was never short in the drive. A permanent on each side takes it from 230 px to 90. When something floats in what is left over, test it where the least is left over; the player's own game is the best fixture there is.


## v9.41: a game that travels as text (A6, 2026-12-27, `ui/send.js`, `test/ui-send.test.js`)

- **Name each field that leaves the phone; never copy an object and take fields out.** The record holds seconds, a clock and whatever is added to it next year. A list of what goes in stays right when the record grows; a list of what stays out does not.
- **What comes in is a stranger's text, even from our own button.** Size first, then the unpacking with a ceiling, then the shape, then the rules. A link nobody checked could have been a bomb, a script or a freeze. Show no word of it: every figure on the page is counted from the moves.
- **`popstate` also fires when only the # changes.** The title's listener that wipes a used `#k=` wiped a fresh `#g=` before the page could read it. Whoever spends a fragment must remember WHICH one it spent.
- **"You" is a seat, not a word.** The same highlights read by a guest said "You won" to somebody who never played. Every sentence of Look back now takes the name of whoever sat there; a page shown to a second reader needs that pass before anything else.
- **A second way into a screen brings the first way's assumptions.** Ending a second try from a KEPT game asked the live game's pad for its end, and there was none: an error page since v9.35. The drives always finished a second try from a fresh game. Walk each exit from each door.

## v9.42: count from what the phone already has (A6, 2026-12-27, `ui/session.js` `story`, `ui/tally.js`, `test/tally-friend.test.js`)

- **The plan was a listener in the live game; the log was already there.** Each phone holds its own first state and the moves both agreed on, because the audit and the way back needed them. Before adding an ear, ask what the last chapter left lying about.
- **Hide by giving less, not by leaving out.** After the end both phones hold the whole game. Counting that and hiding rows would be one forgotten row from a leak; counting the seat's own copy cannot say what it never knew. And because the damage is public, the figures are the same to the last one.
- **The two phones are each other's drill:** the same game counted from both chairs must agree, and so must the whole game. It found in minutes that a card laid face down had been called "spent as a cost".
- **A list of what is missing is not a place.** The view's `unseen` names the cards nobody has placed; a search over "every zone" found them there and took them for shown.

## v9.43: the middle of a wide window, and an aura at the end of the game, and a default in the record (J301, J303, J305, 2026-12-27)

- **`--vw` is set only on a framed page (`?w=&h=`).** A rule that used it in `ui/wide.css` was thrown away as invalid on a real desktop, and with it the whole gutter: everything fell to the left edge. In the page itself use `50vw`; look at the plain page, not only at the frame.
- **A drive that asks "does it fit" does not ask "does it belong together".** Attack and result stood 1148 px apart at 1280 and every check passed. `tools/ui-replay-drive.js` now holds the width of the pair, and that the hand and gear stand in the middle.
- **A default is part of every kept game (J305).** "No board chosen" is stored as null, so a new default would have replayed every old Gravy game in other gloves: running saves, the shelf, links, reports. The record now says `wear: 2`; without it `session.deal` picks as before (`build.defaultPicks(list, old)`). Any later change of a default needs the next number.
- **A list of extras over a default moves when the default does.** Gravy's recommended boards named the Robe and the Toes and leaned on the gloves being there already. Name every piece that was measured.
- **`:first-child` lost to a longer selector.** The gear strip's own left margin (`.handrow .cd.hand.xr.first`) beat the centring rule, but only when the hand was empty: a state no drive visited on a wide window.
- **A price for next turn is wrong when there is no next turn.** An aura is worth 7 because it works again each turn; at 3 life or less that no longer holds (`LA.spLow`). Paired seeds showed it in 320 games per arm, because only the games that change can differ.
- **Two threads were started from one handoff, and both built the same feature.** Before building and before every push, `git fetch origin main findings/queue`: a release you did not make means another thread is at work. Ask it, split the work, and let one thread at a time push main.

## v9.44: the card that attacks, and a middle of 90 px (J281, J315, 2026-12-27)

- **`featured` is the last card that RESOLVED, `pend` is the link in flight.** The table drew `featured` as the attack, so any instant that resolved during an attack took its place until the damage step. Both are set by the same line when an attack is declared, so every drill that stopped there agreed. The page reads `pend.card`; `featured` is only a fallback.
- **The user's phone is the one with a safe area AND permanents on both sides.** 390x844 without the insets has a middle of about 170 px and everything fits; with them and one permanent a side it is 93. Any drive of the middle must set `UI_SAFE` (`tools/ui-middle-drive.js`, `ui-lastact-drive.js`, `ui-safe-drive.js`).
- **What shares a corner shares a box.** The question, the numbers and the pill were three absolute boxes that knew nothing of each other. They stand in one size container now (`.saybox`), so one container query lays out all three.
- **Read a report's picture before its words.** "Overlap" was a wrong card, not a covering one: the plate and the power chip around it were the attack's own.
- **A Preact effect is put away after the page is drawn, not in the tap.** The replay's Pause drew "Play" while its interval lived on: under load one more step was taken. It showed as a WebKit "flake" twice, at two sizes. What a tap must stop, the tap itself stops (`ui/replay.js` `tick`).
- **A drive that plays a whole game to reach a state goes stale when the AI changes.** `ui-drive --only hand` asked for a block with three cards in hand, which its seed no longer deals: it crashed at the end of the game. Check what needs no state first, and ask for the least the check needs.
- **After a layout change run every drive that opens a table, not only the ones that look at the thing.** v9.43 moved the action points on a wide window and the tutorial's line then lay on them; `ui-drive --only coach` says so in one run, and was not among the drives of that release. The list that caught it: t1, hand, hit, change, arena, play, playrx, states, targets, coach, hitgame, learn, lastact, middle, ward, safe, rope, desktop, replay, mat.

## v9.45: a table's rules are one sheet (B6a, 2026-12-27, `engine/house.js`, `ui/house.js`, `test/house.test.js`)

- **One sheet, one spelling, read by one function.** `readRules` answers only a sheet with every key and a known value for each; a second way to say the same table (`head: 0, headTo: 0`) is refused. That is what lets "is this Standard?" be a string comparison, on the phone and on the server, and what makes the ranked refusal one line instead of ten.
- **A rule lives with the thing it changes, and is laid there once.** The life is `build.lifeAt`, asked by the deal, by every replay and by the page that shows it before the game; the time is `clock.of`, written into the clock object when it opens, so `clock.js` reads no constant for a running game. A constant read anywhere else would have been right for every Standard game and wrong for the others.
- **Say it before you ask.** The friend used to choose a hero first and connect afterwards; rules that can forbid that hero turned the order round: connect, read, choose. That moved the weak moment too: the line now stands open while somebody reads, on a phone that may go to sleep. The table had to learn to wait (`room.js` `waits`, a lobby begun again for each friend), and a page that loads again is the SECOND caller while its old line still looks open: ask the old line before turning anybody away.
- **An own message that is refused must not be sent again at once.** `say` stepped the lobby after a refusal too, and the step said the same thing again: a stack overflow the day a hero could be refused. It returns now.
- **A sheet nobody could play is a fault, not a wait.** All heroes forbidden is a legal spelling; the lobby would have waited for ever.
- **What earns nothing is decided in one word (`house`) and read by every count.** The history keeps it; tallies, hero counts, runs, bests and the fold leave it out. Adding a count means asking for it.
- **`read`, `make`, `same`, `changes` are nobody's names in this repo:** the page is one global scope, and a drill refuses a ui file that declares a name an engine file exports. Give an engine export its subject (`readRules`).
- **A drill that fails one time in two on a busy machine may be right.** `leanline`'s "moves missing" did, on the released code too: it closed a page before the other phone held the signature, and a move nobody signed may be taken back (`net.js` `returned`), by design. Read the events of a failing run before calling it load.

## v9.46: two doors, and a list of strangers (B6b, 2026-12-27, `engine/pub.js`, `ui/pub.js`, `test/pub.test.js`)

- **A public list cannot carry a secret, so it carries half of one.** The first drafts put the link's key in the row (then anybody listening reads the game) or asked the server for a table (then it is a function call and a row per table). A public key costs 87 letters and no server.
- **Presence is a list for free, and everything in it is a stranger's word**, the key it stands under included. One reader, strict, before anything is drawn; the page says every word of a row itself except the name.
- **The order of a public list is a target.** Sorted by what a row says, whoever lies best stands on top. It is sorted by when this phone first saw it, which nobody else can say.
- **Say where things stand, not what happened.** The knock is repeated and each one is answered with the state (ringing, yes, busy, no). No counting, no acknowledgements, and a lost, doubled or late word changes nothing.
- **Do not tell the guest yes before your own end stands.** The host's room takes a second to open; a guest who calls earlier meets nobody and reads a failure.
- **What waits needs a place of its own.** A table that stands while its host plays the computer has late words to say (a line, a code, a failure). They used to patch the page, whatever the page was by then. Each table has a number (`s.seat`) and its words go to where that number is, on the page or parked, or nowhere.
- **A sheet that appears by itself must not take the tap that was meant for the card under it.** Its buttons wake after 0.6 s.
- **A new promise finds an old hole:** "your practice game is kept" made a game to resume common, and the title with one had no button for Multiplayer. And a game with no move in it yet had never been saved. Read the screen the promise leads to.
- **Do not look for a short word in sealed text.** The knock's drill asked that "Cy" never cross the channel; base64 spells any two letters now and then, and GitHub's run did. Check the fields by name, and search for a word chance cannot write.

## B7a: the draft, pure (2026-12-27, `engine/draft.js`, `tools/drafts.js`, `test/draft.test.js`)

- **"Never runs dry" is a count, not an argument.** The paper said eight heroes are enough for four bans and six picks. Walking every line took a millisecond and found 72 dead ends; nine has none in 2,280. Where the whole tree fits in a drill, walk it.
- **A shortcut in a drill hides how little it looked at.** "Untouched heroes are alike, one stands for all" was true and left 19 lines; the plain walk is as fast and needs no trust.
- **Two blind choices are a game, and small games have answers.** "The best reply, mixed over the top two" is a guess at `mix`, which is six lines.
- **A new engine module's exports are checked against `ui/` too.** `choose` was already a name in `ui/session.js`; the module's own drills passed and only the full gate said so (`test/ui-sync.test.js`).
  Run `ui-sync`, `sync` and `wire` beside a new module's own file, before the long gate. It is `chooseFor` now.
- **A drill that counts everybody's messages measures the machine.** "Strangers are not answered" counted all traffic and allowed 20; the honest guest's own knocks reached it once under the full gate
  (8 idle, 18 beside twelve busy processes, 0 of them to a stranger in 120 floods). It asks now to whom each word was addressed, and allows none.
- **A switch turned on for everybody turns it on in every drive too.** With the Pub's list open by default, three legs of `ui-flow-drive` threw `tr.hall is not a function`: their stand-in server was older than the list.
  The page itself cannot get there (the list shows only while the server is on). After flipping a default, run the drives that do not name it, not only its own.
- **A fix for the narrowest phone names its width.** J356's rule asked for a low screen alone and shrank the code at 375x548, where it fitted; only the comparison with the mock-up said so.

## v9.54: New Zealand time, and the surest win (2026-12-28, `engine/nz.js`, `test/nz.test.js`, `test/surestwin.test.js`)

- **One clock for the calendar, by a rule and not by the browser's tables.** The daily deal is a seed made of the date: two phones that disagree on the day play two games. `engine/nz.js` computes summer time from the law's own rule and a drill
  holds it hour by hour over fifteen years against the tables Node ships. A weekly hour is the same hour THERE after the clocks change, so the next one is seven days on the wall, not 168 hours.
- **The line a report blames may be dead (J355).** `if(a0Key === "keepsAP") return a0;` reads like the cause; its gate (`KEEPAP_SEATS`) is empty, so it never runs. Ask first how often the thing happens: 1,145 times in 816 Sharp games a
  move on the table ended the game, 62 turns went by without the win, 4 of those games were lost.
- **A wins-per-game A/B cannot see a rule that speaks once in thirty games.** 4 up, 4 down says nothing. Measure AT THE FORK: the old move and the new one on deals the search never saw, 58 against 78 in a hundred (`SPXLA_WIN=0` is the old way).
- **An early way out throws away what was already found.** Over budget the search gave up with a winning line in its hand.
- **A blunder that is one (J358).** Blocking a hit that is already stopped, at one life, looks like waste and wins more than keeping the card does (2 up, 5 down without it).
- **A ref is handed over before the element stands in the page.** `focus()` on it did nothing at all and threw nothing; a microtask later it works. The drive that asked where the focus was saw it, the picture never would.

## v9.53: the Pub opens, and a password (2026-12-27, `engine/pub.js`, `test/pub.test.js`, `tools/ui-pub-drive.js` "password")

- **"Said again on a new line" is said once (J359).** The line stands before the page behind it has its game back, so the one word fell on a table that could not read it yet. A question that waits for a person is repeated until it is answered, and it has a name (`n`), or a no that crosses a repeat brings the sheet back.
- **A password is checked by whoever set it, never by the list.** The row says that there is one. A hash on the row would have let everybody who reads the list guess at it at home; the knock carries it instead, sealed, to one phone.
- **Tie a proof to the pair.** A hash of the word alone, shown to a copied row, would open the real table. With both public keys in its salt it is good for the two phones that made it. What is left (a copied row collects something to guess at) is written down where the promise is, not hidden.
- **A limit that never forgets is a clock (v9.46's `MAX_GUESTS`).** Twelve guests for the life of a table was right for a minute and wrong for an evening: the thirteenth knocked at a door that did not answer. A limit on a crowd needs the rule by which somebody leaves it.
- **Making room makes old words new.** Forgetting a guest would let a recorded knock of theirs ring the bell again: who is forgotten is remembered as done with (`spent`).
- **A switch thrown for everybody takes the drives' way round it with it.** `?pub=0` only forgot a yes; with the list open it did nothing, and six legs of the flow drive would have lost the page they look at. It now closes the list for that visit.

## v9.52: a length is not a deck (2026-12-27, J348)

- **"Has the deck changed?" was asked of its LENGTH.** An end of turn puts n pitched cards under and draws n. Measured over 68 self-played games: 77 of 50,704 offers to take a move back stood on a changed deck, now none that a phone can reach.
- **The report's own fix (compare the uids) would have split the two phones:** a lean table's other deck is blanks named by place (`?0d0`...), the same before and after. 300 comparisons of 300 differed between the phones. The shared rule reads what is public (the pitch zone emptied); the asker's phone adds what only it knows (its deck, card for card). The asker's phone may refuse more than the other, never less.
- Self-play carries no `rv`, so a sweep there shows holes a real table does not have (Azalea's hero power turns up the top card: "A card was shown since"). Check on `test/helpers/twophones.js` before believing either way.

## v9.51: the card on top (2026-12-27, J343 to J346)

- **"It opens" is not "it can be read" (J343).** The drive opened a card out of the open hand, saw `inspect-card` attached and passed; the sheet (82) stood over it (81) in every pile since piles existed. Ask `elementFromPoint` at the corners of what is meant to be on top.
- **"It fits" asked whether the plate is inside the glass, not whether the words are inside the plate.** The first new sentence (J344) wrapped out of it and every check was green; the picture showed it. Measure the text against its own box, and look at each new sentence once.
- J346 was already gone with v9.50 (the friend's page is headed "Your friend's table"). J342 (Sharp's own allies weigh one target): only Gravy has allies, so it is a mirror match alone; left.

## v9.50: the look-back over B1 to B6 (LB, 2026-12-27, `test/ends.test.js`, `tools/ui-ends-drive.js`, docs/MULTIPLAYER.md "How a table ends")

- **Write down every ending, then enact each one.** Five releases each drilled their own ways out. As ONE list (who goes, at which stage, how: Back, the page put away, the battery dead) it showed
  nine cells nobody had filled: a ranked throw that waits for ever, "not open" at a table that is full, a stranger who left called a network fault. The list is the drive's own table, so a new stage is a row.
- **"Closed" and "dead" are two endings.** A page put away says goodbye; a dead battery says nothing, and WebRTC may not say so either. Every drive had used the first. The heartbeat belonged to the kept
  line, which starts at the deal; before it there was only hope.
- **A detector must not need the thing it detects to have spoken first.** The first draft waited for one heartbeat before it began to count silence, so a phone that died at once was never missed.
- **Three booleans asked in five places are one state.** `lost`, `trying` and `stage` were combined differently on each screen, and one combination showed the failure page between two redials. The word is made
  once (`stage`), and a screen asks nothing else about the line.
- **Look at the small phone's whole page, not at the box under test.** The endings were right at 320x568 and the notepad above them printed three lines on top of each other: two players' result has the most
  words under the paper, and the paper takes what is left.
- **A check that passes on the broken page is no check.** J310's first two versions tapped a card that was not ready, so no plate was drawn and nothing overlapped. Sabotage said so in a minute.

- **A rule that covers four of five doors looks like a rule (J341).** Attacks from hand, arsenal, grave and an ally all asked `targetFor`; a weapon was sent out with no target from a dozen places. One pass at the way out
  (`aimWeapon`, beside `aimSpectra`) covers them all. `SPXWPNTGT`, every hero against Gravy, seeds 6-29, Steady: 259 -> 279 of 384, no hero worse;
  Sharp in both seats, seeds 0-7: 99 -> 101 of 128, neutral. Full ladder at one seed: 0 refusals, 0 violations, 0 stalls.

## v9.49: take back a move (B6c, 2026-12-27, `engine/back.js`, `ui/takeback.js`, `test/takeback.test.js`, `tools/ui-round-drive.js` "a move back")

- **Undo by appending, never by cutting.** Two phones hold a signed chain over one log. Cutting the log would unsay what both signed, and a page away for a minute would come back with a longer log than the table. A move back is an ENTRY; the state after it is the snapshot each phone kept. Hash, heads, catch-up, resume and audit were not touched.
- **The one who consents plays the move.** A question and a yes as chat would leave the asker's phone to say "they agreed". The entry's author is the other seat, and the asker's phone takes it only if it asked.
- **A slot that names its fields drops the new one.** `net.js` `kept()` carried `asked`, `ui/friend.js` `keeper` writes field by field, and a yes sent while the asker's page was dead made the game diverge. Only the drill that kills the page saw it.
- **Do not borrow the feed for a sentence about one move.** `announce.say` tells what a step CAME to: a pass read as "HIT". The question names the move itself.
- **A goodbye needs the line it is said on (J334).** `dispose` sent the word and then `line.close()` shut the very connection it was crossing: headless it arrived, on a real page never. `line.release()` first, close 300 ms later. And a table that has failed can still be `awaiting` something: the screen asks the stage first.
- **What is only pushed can be lost for good.** Each phone said its open hand once per change. One word lost while the other page was loading again, and the backs stayed for the rest of the game; only the relay drive saw it, one run in two under load. The one who is MISSING something asks (`{ask: 1}`, a bounded number of times); the one who sent it cannot know.
- **Look at the picture, all of it.** The menu under the new row said the judge had noticed a problem. It had said so at every table between two phones: `SIDES-ASYMMETRIC` compared a phone's own side with the masked one. A view's private fields are no other shape.

## v9.48: another round (B6c, 2026-12-27, `ui/round.js`, `ui/nettable.js`, `ui/openhand.js`, `test/round.test.js`, `tools/ui-round-drive.js`)

- **What outlives a game must not live in the game.** One surface is one game, with its lobby, its seeds and its end. The line, the score and "I want another" belong to a PAIR that hands the line from one surface to the next. The first draft reset the surface in place, and every closure in it still held the last game.
- **Give a round a name both phones made.** Counting rounds ("game 3") cannot tell game 3 from the game 3 that was undone. A name of two fresh numbers, on every frame, can: a late word from another round is not this one's, and a page that comes back without the name says by itself that the round is off.
- **Say where things stand, again** (v9.46's rule): one word with the whole of a phone's standing, sent on every change and on every new line. The game's last move lost, a page loaded again, a cut in the middle of the seating: all heal by the same sentence.
- **Terms are read when a round begins and kept.** Who chooses and which heroes stay were computed from the score, and the score was reset by the same step that began the round.
- **The deck seed is not a hand.** The plan (4.2) said "each phone gives its deck seed at the start" for open hands. A seed is the whole deck in its order, every draw to come. Each phone says its own hand instead, as something only shown: no rule reads it, and the two copies of the game stay as masked as ever.
- **A picture of the other phone's state comes a moment after the state.** Drawn strictly it flickers on every card played. It stays for 1.5 s and only then gives way to backs.
- **A switch the page cannot honour is not a value.** `back` (take back a move) is in the sheet so that the sheet grows once, but its only value is `false` until it is built: a later table that says `true` is refused in words, never played without the rule.
- **A page that swaps its screen for a picker loses what the screen had lived through.** Choosing a hero over the result played the knockout again. The picker lies over it now.
- **A route written for the first lobby also catches the second.** "The lobby went back to waiting, so show the link again" was true only before the first game.

## v9.55: two questions that cross (2026-12-28, `ui/takeback.js`, J368, J369)

- **"One question at a time" is a rule for one phone.** Each phone refused to ask while a question stood, and each ignored a question while its own stood. Asked in the same breath, both waited and said it again every 2.5 s for ever. Whatever two phones may both start needs a rule for the crossing that both can work out alone: the host's stands, the guest's is let be.
- **A word that is cleaned in one place is judged in that place.** The engine cleans a password before it asks whether there is one; the page asked `trim()`. The page asks the engine now.

## v9.56: two phones draft their heroes (B7b, 2026-12-28, `engine/lobby.js`, `ui/nettable.js`, `ui/line.js`, `ui/draft.js`, `test/draft-table.test.js`, `tools/ui-draft-drive.js`)

- **Words that do not commute need a rule for losing one, not a bigger promise.** The lobby kept early words, so any order would do. A draft cannot: it would have to keep a pick made before a ban it depends on. Saying one's own words again, in order, on every new line is enough, and it is provable: what I said after hearing yours can only be missing where yours is known.
- **Write it down before you say it.** A page that dies between "sent" and "kept" comes back asked again, and gives another answer to a question the other phone has already heard answered. The kept copy goes first.
- **A secret for the line can be made from any secret two phones share.** The kept line used the deck commitments, so nothing before the deal could survive a phone call. The two opened throws are known to these two phones only, and they exist minutes earlier.
- **A move of mine is not in my own log until the other phone has it.** A "fix" for a table where one side was dealt and the other not was written, and its sabotage passed every drill: the log it guarded against was empty by design. The fix came out again. Sabotage finds the code that does nothing as well as the drill that does nothing.
- **The one who came back may be the only one who knows it was away.** Saying one's own words again on a new line assumed that both phones see the line go. Over the second pipe a page loaded again in a second, the other never noticed, and the word it had said into the gap was lost for good. The one that comes back says its own words and asks for the other's (`{t: "more"}`). Found by the relay drive, not by a drill: the fake line always told both ends.
- **A drill that hangs is not a drill that passes.** The sabotage runner looked for "not ok" and read a killed run as clean. It asks for "pass" now. And a loop over "whose turn is it" needs a count: two phones that disagree take turns for ever, and one such run ate 7 GB.
- **A board must not move under a finger.** The line that says what just happened is one sentence or two; with room for one the grid jumped 20 px at the moment the other phone went away. It has room for two always.

## v9.57: six reports in one evening (2026-12-28, `laNow` in `engine/sparring.js`, `trail` and `tabKeys` in `ui/menu.js`, `test/winnow.test.js`, `tools/ui-desktop-drive.js`, `tools/ui-result-drive.js`)

- **The search was asked only where an action may start** (J377). Everywhere else, a reaction step above all, the rules spoke alone, and a rule that saves a card does not know that the card wins. `laNow` asks one narrow question there, and only when the foe is at `nowHp` or less: does something that may go now win this turn on more deals than the rules' own move? `SPXLA_NOW=0` is the old way.
- **A report's size may be off while the report is right** (J372). At 320 px the name was clear by 3 px; at 375 px it overlapped by the 14.7 px the report gave. The drive asks every hero's name with a two-digit total at every size now, and it found a cut line at 320 px that nobody had reported.
- **A script tag with `defer` is not there when the page starts.** The keyboard's trail was fastened as the page mounted, and in most runs `ui/menu.js` had not come yet, so nothing listened and nothing complained. Look a late module up at the moment it is needed.
- **A withdrawn question needs its name in the withdrawal** (J375). `{off}` said only which move; a question that arrived after it looked new.

## v9.58: the server hears of a ranked game before its deal (B7c, 2026-12-28, `engine/parley.js`, `ui/parley.js`, `server/referee.js`, `test/leanparley.test.js`)

- **Do not ask the server to listen; make what was said provable.** The paper wanted `commit` split in two and the draft's log signed by heads. Signing each lobby word into its owner's list is smaller: the server's own copy of the lobby is the reducer run over two lists, "whose word is missing" is a reader that existed, and an honest game posts two short words more.
- **A clock that starts at the first ban leaves the coin free.** Whoever loses the flip gets up and tries again. It counts from the moment both sit, and sitting down waits until the page stands before its player.
- **`forEach(f)` hands f three things** (value, index, the list). A third parameter added to `f` later was the list, so it was always true, and every word that was said again stayed unsent. Write the arrow out.
- **"Still connected" can hide a new line.** The kept line moves to a pipe of its own without ever saying it was down, and a word in flight went down with the old one. Every "connected" says one's own words again now, for friends too.
- **A page that comes back must write its slot at once.** The older window lets go only when it sees another page's mark in the store; without one it "left", and leaving is a loss.
- **A test's stand-in for the server needs every fact the real one is handed.** The fake had no hero pool, so every draft word was refused as one the lobby would not take, and the phone waited politely for ever.
- **A phone can be short without being called short.** `data-band` goes by the shape of the glass, so 320 x 568 is not "compact", and screens stacked from fixed heights ended under their own bottom bar. `tools/ui-small-drive.js` measures the last row at six sizes, and found the same two faults at 360 px that were reported at 320.
- **A rehearsal that fails for months stops being read.** Two rows of `tools/supabase-rehearse.js` had failed since before v9.31, then four, and "known" was the note. It was the rehearsal: the live function asks both seats their pitch order (`askPitch`), the rehearsal's own deal did not, so every replay "was refused by the rules". Aligned in one line; it passes whole now, both variants, and rehearses `sit` and `say` too. Deno comes from npm: `npm install deno`, then `DENO=<dir>/node_modules/@deno/linux-x64-glibc/deno`.
- **"The same on both phones" has an edge at a full list.** Five highlights are kept; a reader's own closest call may take the place of the other's fifth (`tools/ui-link-drive.js` `fits`).

## v9.59: five of Gemini's on the draft board and Look back (2026-12-28, J387 to J391)

- **A picture that is redrawn five times a second hides every missing signal.** Before the beat stopped redrawing (J389), whatever moves on the board had to be named (`shows` in `ui/draft.js`): the second, the line, the other window, the judge's sentence, and the draft itself.
- **A fix gets a check that acts it out.** J387 read like two lines in the board; the check in `tools/ui-draft-drive.js` found that a friends' draft never told the old window at all until the next word (`keepDraft` at once, in `ui/nettable.js`).
- **A moment can hold several blows.** Three Runechants land in one step; the first takes the last life. The last hit is the one that met a hero with life left.

## v9.60: less is more (user, 2026-12-28; `ui/story.js`, `ui/paint.js`, `tools/ui-front-drive.js`)

- **RULING (user, 2026-12-28):** "Transition into a less is more efficiency cycle. Remove unnecessary fluff ... Start the app with a tribute to LSS and the history of fab. Lay out our mission simplify the menus ... remove extra text and give the players the ability to discover things ... a few color choices here and there. Remove old relics of the past. Begin to give the app an air of mystery." It replaces the visual chapter.
- **The opening lies OVER the title**, it is no screen of its own: the title loads behind it, `[data-b=title]` is there for every drive, and Back has nothing new to undo. `ui-drive.js` `openPage` marks it seen unless the drive's own `init` says `dawnui.story`; a drive with a context of its own (early, playtest-smoke) marks it itself.
- **A fact about the real world needs a source beside it** (`BEATS[].src`): "founded in 2012" was in the first draft from memory, no page found said so, and it was left out.
- **A color is an attribute, not a value:** `[data-you=tide]{--you:…}` works on `<html>` and on the swatch itself, so no file but `tokens.css` holds a hex. What was `rgba(79,216,164,…)` in seven places is `rgba(var(--you-rgb),…)`.
- **A class named `top` was taken** (`.f1 .top`, the title's top row): the sun's button left the window. Grep the sheet before naming a class (J48 again).
- **A deleted screen has callers** (`ui/tablescreen.js` still sent a failed rematch to `f2`): grep every `screen: "x"` before you cut `x`. No drive reaches a rematch that throws.
- **Run `test/ui-sync.test.js` on every new ui file first:** `open` and `next` are engine exports, and it stops at the first name it meets, so read the file's column-0 names all at once.
- **A thing that moves by itself is measured while it stands:** the drive measured the opening's five moments against its own 4.6 s clock and lost on a busy machine. It now watches it go on once, then asks for reduced motion.
- **A function joined to a string is a script that calls nothing** (`INIT + ";…"`): the tutorial drive "passed" on a page that had never been set up. Write `(${INIT})()`.
- **Four cores hold one test suite and one lane of drives.** At a load of 40 half the drives fail by timeout and none of it is news.
- **Never WRITE localStorage in an init script on a `file://` page** (`tools/ui-drive.js` `openPage`): headless Chromium then loses the page's whole storage at the next reload, 5 to 7 times in 12, on v9.59 as on v9.60; without the write 0 of 24, over http 0 of 24. The drive answers `getItem` instead. The old `rejoin` flake is very likely the same: `tools/ui-flow-drive.js`'s `INIT` writes the last hero that way.
- **A red drive is compared, not explained:** the same drive on the last release, under the same load, a few runs each. The learn drive was as red on v9.59; full screen was not, and that led to the helper.

## v9.61: the chain and the short middle (J397, the user's report; `ui/table.css`, `ui/model.js`, `tools/ui-middle-drive.js`)

- **"Still" means look at the neighbours too.** The first fix cleared "Hit for" in a short middle; run in WebKit, where the middle is taller, the same game showed the chain on the attacking card as soon as "Any blocks?" stood.
- **WebKit does not count `:nth-last-of-type` again for links that were already there** when one is added after them, and a connector that is an `<i>` too is counted as well. What is old is said by the model (`old` on a chain item), never by a selector.
- **Two threads at one table:** the fix lay finished on another branch while v9.60 was gated, and went out one release late. Read the inbox again just before the push, `seen` ones of the last hour too.

## R4a: sorting the drills that lean on the classic board (2026-12-29, `docs/RELICS.md` "The 116")

- **Cut the thing out before you ask who needs it.** A scratch worktree without the Babel blocks named the 116 files in one run; reading for `index.html` would have named 161, and most of those pass without it.
- **A drill that says "both boards" has two halves.** The judge's half stays under a new title; deleting the whole would have lost it.
- **Compare the rule index before and after a purge of drills** (`tools/crindex.js --json`): it showed that no rule lost its drill but one, and that one was guarded without saying its number.

## R4b and v9.65: the last eleven drills move to the live page (2026-12-29, `docs/RELICS.md`)

- **A green drill on the old board hid two faults on the new one.** `zonerule` and `dichotomy` pinned sentences in `index.html`; the live sheet had never had them. A rule with two boards needs its drill on the one people play.
- **A Chi cost (CR 1.14.2) is the one payment that can be covered and still refused** for another reason than paying too much: 39,455 payments opened over the pool, every other refusal was over-pitch. `judge.chiNeed` says how much is still owed in Chi and which cards can pay it; the model dims the rest.
- **A secret is looked for by its value, not by its name.** The report's old check scanned source for the word "key". `test/ui-report.test.js` reads the deck seed, the signing key and the seat keys out of the live tables and searches the finished report for them.
- **`cpio` is not on this machine, and `2>/dev/null` hid that:** a re-measure ran on the old drills. Copy with `cp --parents`, and never silence the tool that sets up a measurement.
- **`rm report-J*.json` in the repo root also matches eight kept reports.** `tools/reports.js show` writes there unless `--out` names a scratch folder: always give it.
- **A chip that never wraps needs a measured width.** The refusal over a hand card was one line centred on its card: fine for "Not now", off both sides for a sentence.
- **Compare two versions by turns, not one after the other.** `ui-learn-drive` (its deal has no seed) failed 4 of 11 on the new version and 0 of 11 on the old in separate lanes; with the two alternating in every lane it was 0 of 12 and 4 of 12. Over all 23 runs each: 4 and 4. The drive is what is loose.
