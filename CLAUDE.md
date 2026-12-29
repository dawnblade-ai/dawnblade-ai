# Dawnblade — Flesh and Blood AI Training Sim

A browser game: a Flesh and Blood sparring simulator. The player pilots a real hero deck against an iron-armored
training dummy (the trainer) or an AI-piloted hero (the table), with an advisor reading the board ("<Hero>'s call" /
"Coach's call"). **Mission (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive environment and judging
engine — 100% fan-made, non-profit, no ads, forever.

**Format: DAWNBLADE** (a fan-made Silver Age sub-format, 2026-09-26): the Silver Age precons this project has BUILT, as
printed. It does NOT follow Silver Age's ban list or bench — **do not "fix" a banned card out of a deck list.** New
precons JOIN as they are built (`ROADMAP-NEWDECKS.md`); until then their cards wait in `data/staged.js`
(`tools/pin-staged.js`, never loaded by the page); only cards a precon list prints join (RULING, user, 2026-11-23).
`data/formats.json` holds it (`test/formats.test.js`). Silver Age's own legality sits BESIDE it (`silverAge.banned`, from
`tools/silver-age.js` — rerun after every re-pin).

**Live:** https://dawnblade-ai.github.io/dawnblade-ai/ (GitHub Pages serves `main`). **Version:** `grep APP_VER data/site.js`.

## How the docs work — read this first

This file is the CORE, loaded on every step: **keep it under ~16 KB.** A new rule gets ONE line here; its why goes in
`LESSONS.md` (~14k lines; grep it, never read it: `grep -n -i "<topic>" LESSONS.md`; its tail holds this file's full
v7.39 wording). Release summaries: top of `CHANGELOG.md`.
**Derive numbers, never state them**: give the command.

- **START HERE:** the handoff is `QUEUE.md` on branch `findings/queue` (`git fetch origin findings/queue && git show
  origin/findings/queue:QUEUE.md`); the chapter plan is `ALPHA-TIMELINE.md` beside it — cut every handoff from it.
  Old ones: `QUEUE-ARCHIVE.md` there. Never a new root handoff file.
- **THE JUDGE'S INBOX:** tester reports live in the database. Each session: `node tools/reports.js --status new`;
  `show <id> --out <scratch>` · `replay <id>` · `mark <id> <status> [words]` (its header is the manual). Every release push runs
  `.github/workflows/playtest.yml` (a real phone browser on the live site), which files its verdict as `source playtester`: read it, mark it.
- **THE OUTSIDE TESTER (Gemini):** standing rules and KNOWN NON-BUGS in `docs/PLAYTEST.md`; each relay sends only its ROUND NOTE (fixed and
  open Jxx from the inbox, seeds marked `link` or `sweep`, a shrink check after a layout fix).
- **ALPHA (current chapter, user 2026-12-03, the first public release):** `docs/ALPHA.md` (spec + rulings),
  `SERVER-LEAN.md` (the ranked server). **MULTIPLAYER is designed in `docs/MULTIPLAYER.md`** (time, modes, build order; an allowance reads PUBLIC state only). The Pub is open; ranked is not launched.
- **LESS IS MORE (user, 2026-12-28; the chapter now):** cut before you add. A screen explains nothing it can show; a menu row is its name (what needs a sentence stands in Fine-tune, `ui/tune.js`); let players find things. `ui/story.js` = the opening (every fact needs its `src`), `ui/paint.js` = the player's colors (`--you`, `--mat-*`: never a hard-coded jade or slate). AI and card work only on a player's report.
- **LOOK BACK (RULING, user, 2026-12-26):** the Coach is the tutorial's alone; after a game the player gets facts and tools, never a verdict. `ui/tally.js` counts a record by listening (`effects.EAR`; a new place where life OR POWER moves must `hear(…)` who did it: `test/tally.test.js`, `test/gifts.test.js`); `ui/sums.js` `ui/replay.js` `ui/moments.js` `ui/shelf.js` `ui/send.js` (a game as a link, `#g=`, read as a stranger's text). A friend's game is only counted (`session.story`), never kept, sent or replayed: `docs/AFTER-THE-GAME.md`.
- **THE FRONT DOOR:** both pages carry the same link card (`tools/icon.js`; new picture = new `?v=`); `[UNCLEAR` in the inbox is a stranger's note.
- **TWO PHONES** (`docs/MULTIPLAYER.md` "as built"): a friends' table plays by its host's RULE SHEET (`engine/house.js`, `ui/house.js`; ranked = Standard only), `ui/nettable.js` is one game's surface and `ui/round.js` THE PAIR that outlives it (another round, best of three), `ui/draft.js` the hero draft (v9.56: a phone's own lobby words are said again on every new line, and the other's asked for), `ui/openhand.js` shows open hands (never by a deck seed), `ui/takeback.js` asks for a move back, THE PUB is a list of strangers' words, a password optional and never sent (`engine/pub.js`, `ui/pub.js`), `ui/friend.js` keeps the game, `ui/parley.js` + `engine/parley.js` a RANKED table before its deal (signed words; it counts once both `sit`), `ui/line.js` the line and the way back (a new ending: `docs/MULTIPLAYER.md` "How a table ends"; `ui/app.js` asks `stage` alone), `engine/pipe.js` is the second line, `engine/court.js` + `ui/settle.js` time a silent phone, a RANKED table keeps the clock (`ui/pair.js`). **Never log, store or report** `deckSeed`, the link's `#k=` or a game's signing key.
- **CRESCENDO = the UI that ships:** `play.html` + `ui/` (Preact + htm, no Babel), THE DEFAULT PAGE since v7.27; a
  plain `index.html` visit redirects to it (never link play.html to a bare `index.html` — it loops). The classic board
  answers only a query of its own (`?ui=classic`). Reference: `docs/crescendo/README.md` (file map, drives, UI questions) and its
  `SCREENS-*.md` / `mockups/`. `UI-GUIDE.md` is the CLASSIC board's guide (index.html) — read it only for trainer work.
- Generated (rerun the tool, never hand-edit): `AUDIT.md` `CARD_PROGRESS.md` `CR-INDEX.md` `CR-COVERAGE.md` (`tools/cr-census.js` over `data/cr.js`, `tools/pin-cr.js`) `STACK.md` `SWEEP.md` `WITNESS.md`+`witness.json` (`tools/witness.js`).
  Reference: `ARCHITECTURE.md`, `POLISH.md` (quality bar), `TORCH.md` (rules/lore), `HIDDEN-HANDS.md` (what each seat may
  see), `DESKTOP-TASKS.md`. Plans: `ROADMAP-*.md`, `SUPABASE.md`, `docs/RELICS.md` (the classic board's exit). `docs/TABLE-TALK.md` only when asked.

## The one hard constraint — no bundler, and one build step

**`min/` is GENERATED** (`node tools/strip.js`; RULING, user, 2026-12-24): play.html loads comment-free copies of `ui/`,
`engine/` and `data/site.js`, line for line. Edit the sources, rerun the tool, commit both (`test/strip.test.js`); a new tag names `min/…`.
No bundler, no ES modules, no framework CLI, no dependency. Pages serves the repo, it is played
on an iPhone, and it must run from `file://`. Libraries come from CDN `<script>` tags at exact versions.

- Engine modules are plain UMD scripts (`engine/*.js`) loaded by `<script src>`; `parser.js` first. play.html loads
  `ui/*.js` the same way (`test/ui-sync.test.js` guards its order; split a full file by re-exporting, as `ui/model.js`).
  A new tag is `defer` unless the TITLE reads it (v9.10; `test/ui-early.test.js`, `tools/ui-early-drive.js`).
- **`data/site.js`** = the one copy of `APP_VER`, `DATA_VER`, the switches, `HEROES`, `DECKS`: both pages, the server bundle and every drill
  (`loadData`) read it. After an edit: `node tools/strip.js` (`min/`, and `sw.js`'s stamp).
- `index.html` (classic): one `<style>` · engine tags + a plain-JS **bridge** (`var` globals) · `script0` + `script1a/1b/1c` (`text/babel`; the mount stays
  LAST; each block ≤ 450,000 chars, `test/html-balance.test.js`). Babel blocks compile as *scripts*: top-level `const`
  becomes a global — load-bearing, do not "fix" it.
- **No mirrors:** one copy of every shared function, in `engine/`; never re-declare an engine export in a page
  (`test/sync.test.js` scans raw source incl. comments — reword prose that reads like a call). Known collisions:
  `endTurn`, `other`. Headless modules: `test/wire.test.js`'s `HEADLESS`.

## Card data — the golden rule

**Never invent or hardcode card effects.** Card text is the public database's, pinned verbatim, and parsed
(`classifyClause`, `fxParse`). A new effect = teach the parser to read its text, never special-case a name.

- **Pinned pool only** (RULING, user, 2026-11-02): `data/pool.js` (written by `tools/pin-pool.js`, never authored) is
  what the page loads and every drill reads (`readPool()` for a fresh copy). Re-pin on purpose: `node tools/audit.js
  --refresh`, read `test/drift.test.js` (the only live-wire drill), `node tools/pin-pool.js`; `node tools/pin-crkw.js --check`.
- Upstream prints contractions both ways: `parser.js`'s `SYNONYMS` levels idioms (never meaning) — anchor on LEVELLED text.
- **`DATA_VER`** keys the build id: bump on loader schema, card-field or pool-source change. `mapDbCard` is mirrored in
  `useCardDB` — change both (`test/loader.test.js`).
- Types: the structured array (`ty`) beats the type line; never substring-test ("Reaction" contains "action");
  `engine/types.js` answers what a card IS. Keywords: `hasKw` (anywhere) · `hasKwNow` (no if/unless gate) · `printedKw`
  (printed rules text — use for costs like boost); printed and granted stay separate.
- **Honest gaps:** an unreadable clause REFUSES; a `noop` names its clause and the reader that would make it real; an
  unpayable cost is inert, never free. `fxParse` memoizes on `name|pitch` (unique drill names; no per-game numbers in a parse).

## Release

- `APP_VER` +0.01 per release (`data/site.js`, then `node tools/strip.js`), its comment ONE sentence; summary at the top of `CHANGELOG.md`.
- Validate (below), then **`git push origin <sha>:main` is the deploy** (one worker pushes main at a time). Then
  `node tools/livecheck.js` (exit 1 on any failure), and verify every loaded script + `.nojekyll` is in the commit:
  `for f in $(git show origin/main:play.html | grep -oE '"min/[^"]+' | tr -d '"') $(git show origin/main:index.html | grep -oE '<script src="(engine|data)/[a-z0-9]*\.js"' | sed 's/.*src="//;s/"//' | sort -u) .nojekyll; do git cat-file -e origin/main:$f || echo MISSING $f; done`
- **The server function must match the page** after any `APP_VER`/`DATA_VER`/engine/data change: `node
  tools/supabase-deploy.js --dry-run`, then for real; commit `DEPLOYED.json`; `node tools/supabase-bundle.js --check`.
  The access token is never in the repo or chat (the proxy injects it).
- **`WIRE_V`** (engine/wire.js) bumps on any payload/prompt shape change incl. a new top-level game key. A new per-side
  field goes in `SIDE_FIELDS`, `wire.js` and `report.js`'s `seat()`.

## Validation — before every ship

```sh
npm test 2>&1 | grep -E '^# (tests|pass|fail|skipped)'   # fail 0; skipped EXACTLY 5 (drift.test.js's live drills)
npm run scenes        # each card DOES what it prints
npm run fairness      # no card STRONGER than printed (non-zero exit on a finding)
```
- **Inner loop:** `npm run quick [-- <name>]` (skips the server-referee family; not the ship gate).
- **Cheap gating:** run the gate in a clean `git worktree add --detach <scratch>/gate HEAD`, in the background, output
  to a file; read only summary lines (`grep`/`tail`), never a whole log into context.
- Parser/card-text changes: `npm run audit` (read AUDIT.md; `--write-baseline` only after reading the diff), `npm run
  anchors`, `npm run unanchored`.
- `index.html` edits: compile each `text/babel` block with `@babel/standalone` (`presets:["react"], sourceType:"script"`)
  from a scratch dir (the repo keeps zero dependencies).
- Rules/AI changes: `npm run play '' '' 3` — POLICY REFUSALS · INVARIANT VIOLATIONS · stalls must be 0 (`draws` are
  not failures). Win counts are noisy (median ~3, up to ~10): a balance claim needs several seeds on both sides.
- Rules/wire/AI changes: `node tools/chaos.js` (exit 0 = clean). Trainer changes: `node tools/trainchaos.js`.
- **UI:** drive the real page at phone size (393×852) and assert on element boxes, not screenshots: `tools/ui-drive.js
  --only <section>` (`UI_VP=393x852` = one size, run four in parallel), `tools/ui-{flow,circuit,result}-drive.js` (flow `--only modes --mode "server clock"` = the ranked clock), `ui-mat-drive` (29 phone sizes), `ui-safe-drive` (the icon's insets), `ui-small-drive` (last row, long names), `ui-{link,draft,round,ranked,pub,ends}-drive` (real phones; `--pipe` = no direct line; ranked `--part 1|2|3`), `ui-rope-drive` (the practice clock), `ui-{look,replay,shelf,sums,send}-drive` (Look back), `ui-{ward,lastact,middle}-drive` (middle = an attack in an iPhone's short middle), `ui-chaos` (Chromium +
  WebKit at `/opt/pw-webkit`); `tools/page.js` (classic; `?title=0` skips the title). Deps: see QUEUE.md's handoff.

## Engine map (`engine/`)

| module | job |
|---|---|
| `parser.js` | card text → effects (`classifyClause`, `fxParse`), costs, keyword predicates, zone/legality readers |
| `types.js` · `game.js` · `sides.js` | what a card IS · zone/token helpers, `sv`/`sp` feed voice · per-seat state (`makeSide`, `SIDE_FIELDS`) |
| `priority.js` · `rng.js` · `prompts.js` | phases/chain steps/priority (CR) · seeded RNG (store the returned rng back) · choices as DATA |
| `effects.js` | ALL card semantics (`execute`, `runOps`, `linkPumps`, `beginEndPhase`…) — one copy, both boards |
| `judge.js` | `reduce(state, action, seat)` / `legal` / `moves` — the CR turn structure; the readers the AI and UI ask |
| `build.js` · `view.js` | seat → hero (`buildSide`, `buildMatch`) · `view(state, seat)` what a seat may know; `determinize` |
| `sparring.js` · `advisor.js` | the AI (`act`, `explain`) · the trainer's Coach's call (`advise`) |
| `clock.js` | the rules of time, pure (`ui/rope.js` measures and draws; `late` = what is refused): a DECISION owns the rope; `playEntry`/`foldLog` a log with its seconds, `judge.defaultFor`, LAST LIGHT |
| `invariants.js` · `report.js` | state judge (`check`, on every change) · JUDGE!! reports |
| `house.js` · `draft.js` · `back.js` · `pub.js` · `nz.js` | a table's rules, one strict sheet · the hero draft, pure · a move taken back, as an entry in the log · the list of open tables, the knock · THE CALENDAR: New Zealand time for every day, night and season (RULING, user, 2026-12-27; never `getUTCDate`) |
| `local.js` `lobby.js` `room.js` `pipe.js` `net.js` `heads.js` `parley.js` `court.js` `wire.js` `hub.js` | alone / two phones (PeerJS, or the sealed second pipe) / sync / signatures on the game / on a ranked lobby's words / the judge's clock (server only) / serialization / judge's third device |
| `announce.js` · `cards.js` · `actions.js` | the announcer (`say`, `marks`, never naming the unseen) · card resolver · headless reference reducer |

**Two boards.** The TABLE (`judge.js`, CR-exact) is what play.html plays; the TRAINER (`Battle` in `index.html`, the `[3,4,5]` dummy) is the
classic regression harness. Both resolve card text through `effects.js`.

## Rules of the code (history in LESSONS.md)

**State and seats**
- `you()`/`opp()` = seat 0/1, the client's PERSPECTIVE (UI only); `act()`/`foe()` = the ACTOR (rules). Write only
  through `youMut`/`oppMut`/`actMut`/`foeMut`. Never a per-side field as a top-level game key. Builds: `bAct(s)`.
- The Dummy is gone from play.html (T1, user 2026-12-12); only the classic board keeps it: a dummy seat is always the vanilla pile.
- UI words: a question is asked in plain words (`test/plainwords.test.js`), never a rules number. A sheet (`.sheet.mn`) is a dialog: `role`, a name, `ref=${dlg}` (`ui/menu.js`).
- UI: `.stage` IS the safe area, `#app` the glass; no `env()` outside tokens.css, what bleeds uses `--out` (`docs/crescendo/PHONE.md` 6).
- A new zone or per-side field: `invariants.js`'s census must see it; a field naming a card needs a `view.js` `CARRIERS` rule.

**Rules engine**
- A rule on one board does not exist on the other: grep `judge.js` and the trainer both; the fix is a shared body in `effects.js`.
- Go again is a GAIN (CR 5.3.5). An instant costs no action point (CR 8.1.6). `instead` REPLACES. Pitch only on demand.
- Prevented damage is not dealt and not a hit (CR 7.5.5). End phase = CR 4.4.3's order (`effects.beginEndPhase`). No
  deck-out loss; a dead position (20 unchanged turns) is a DRAW on both boards (`judge.stalemateCheck`).
- Live numbers: the link in flight = `judge.linkNow`, a blocker = `judge.defValueNow`, a hand card = `judge.handNow` —
  never `pend.total`, a printed `def` or printed cost.
- Attack-targets ride the action as a SPEC (`judge.targetSpec`, CR 1.4.5); an attack on an ally cannot be defended.
- Choices are `prompts.js` specs on `promptQ` (fields `buildPrompt` names — `test/speccensus.test.js`; every accepted
  answer has a control — `test/ui-prompts.test.js`; every `judge.moves` entry is reachable — `test/ui-reach.test.js`).
  A COST is a `pending` settled before resolution, never a queued prompt. Damage waits for a choice of ward (`strike`'s `wardHold`, op "warded", v9.39). The victim picks what a foe's effect makes them lose ("at random" stays random).
- Tokens are real cards; token uids namespaced; a token leaving the arena ceases to exist. Graveyard entries are turn-stamped (`_gy`).
- Rules questions: `curl` https://rules.fabtcg.com/en/cr/ (strip HTML). A decision needs the VERBATIM quote in the repo
  (source comment, `tools/approx.js`, LESSONS.md "CR READINGS"); unsettled → `tools/approx.js` + ask the user.
  User rulings are marked `RULING (user, date)`.

**The AI (`sparring.js`)**
- `act` proposes; `judge.legal` disposes — a refusal is a policy bug. It reads NO card text (only judge readers),
  deterministic (uid tie-breaks, never `game.rng`). `explain` = `act` + a `CALL_WHY` key per decision.
- **Sharp** (`{search:true}`) searches through `judge.reduce` from `laMask`'s view: never sees hidden cards; budget in
  engine steps; phone bound p95 < 150 ms, worst < 400 ms at 4x.
- Off-turn casts come from the arsenal (a hand cast steals your own pitch) unless a census shows otherwise.
- A policy change ships only measured: gate per seat (`SPX`), A/B the hero's seat at 3 seeds (6–12 if unresolved),
  then the full ladder (0 refusals/violations/stalls). Unresolved results go in QUEUE.md.

**Feed and voice**
- The feed is the lesson: shared lines name the seat (`sv`/`sp`; seat 0 is "You"); only a refusal to the actor is
  second person. No identifiers, field names or versions in player text (`noopvoice`, `feedvoice`). The coach: sharp, warm.

**Drills**
- Assert on hands, life, zones, counters, action points, element boxes — not feed prose (unless the line IS the observable).
- `test/helpers/judged.js` for a real effects context. Sabotage every new drill and see it fail; ask for the refusal too.
- Ask the engine, not the note: a recorded reason is only as good as the day it was measured.

## Tools and conventions

`tools/weight.js` (what a first visit to play.html downloads; `test/weight.test.js` pins the budget) · `tools/approx.js` (approximation ledger) · `tools/ledger.js` · `npm run gaps|sweep|crindex|cup|eight` ·
`tools/selfplay.js` (self-play driver) · `tools/chaos.js`. Scripted multi-edits: record misses and continue, report them;
assert each anchor is unique before writing.
