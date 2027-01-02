# Dawnblade — Flesh and Blood AI Training Sim

A browser game: Flesh and Blood at a table, a real hero deck against an AI-piloted hero or a friend's phone. **Mission (user, 2026-11-07):** the ultimate FaB Silver Age precon competitive environment and judging
engine — 100% fan-made, non-profit, no ads, forever.

**Format: DAWNBLADE** (a fan-made Silver Age sub-format, 2026-09-26): the Silver Age precons this project has BUILT, as
printed. It does NOT follow Silver Age's ban list or bench — **do not "fix" a banned card out of a deck list.** New
precons JOIN as they are built (`ROADMAP-NEWDECKS.md`; until then `data/staged.js`, never loaded by the page); only cards a precon list prints join (RULING, user, 2026-11-23).
`data/formats.json` holds it (`test/formats.test.js`). Silver Age's own legality sits BESIDE it (`silverAge.banned`, from
`tools/silver-age.js` — rerun after every re-pin).

**Live:** https://dawnblade-ai.github.io/dawnblade-ai/ (GitHub Pages serves `main`). **Version:** `grep APP_VER data/site.js`.

## How the docs work — read this first

This file is the CORE, loaded on every step: **keep it under ~16 KB.** A new rule gets ONE line here; its why goes in
`LESSONS.md` (grep it, never read it: `grep -n -i "<topic>" LESSONS.md`). Release summaries: top of `CHANGELOG.md`.
**Derive numbers, never state them**: give the command.

- **START HERE:** the handoff is `QUEUE.md` on branch `findings/queue` (`git fetch origin findings/queue && git show
  origin/findings/queue:QUEUE.md`); the chapter plan is `ALPHA-TIMELINE.md` beside it — cut every handoff from it.
  Never a new root handoff file.
- **THE JUDGE'S INBOX:** tester reports live in the database. Each session: `node tools/reports.js --status new`;
  `show <id> --out <scratch>` · `replay <id>` · `mark <id> <status> [words]` (its header is the manual). Every release push runs
  `.github/workflows/playtest.yml` (a real phone browser on the live site), which files its verdict as `source playtester`: read it, mark it.
- **THE OUTSIDE TESTER (Gemini):** standing rules and KNOWN NON-BUGS in `docs/PLAYTEST.md`; each relay sends only its ROUND NOTE (its foot), and each handoff answers her in `mailbox/` on `findings/queue` (its README).
- **ALPHA (the public release):** `docs/ALPHA.md` (spec + rulings),
  `SERVER-LEAN.md` (the ranked server), `docs/MULTIPLAYER.md` (time, modes, "The walk", the launch list; an allowance reads PUBLIC state only). The Pub and Ranked are open (RULING, user, 2027-01-01); posting outside the game is the user's (`docs/ALPHA-ANNOUNCE.md`).
- **LESS IS MORE (user, 2026-12-28; the chapter now):** cut before you add. A screen explains nothing it can show; a menu row is its name; let players find things. `ui/story.js`: every fact needs its `src`. `ui/paint.js`: `--you`, `--opp`, `--mat-*`, never a hard-coded jade or slate. COLOR SAYS WHO, THE SIDE SAYS WHEN: left goes first, in every mode (RULING, user, 2027-01-02): `.side.r`, never `.side.opp`, for a place. AI and card work only on a player's report.
- **LOOK BACK (RULING, user, 2026-12-26):** the Coach is the tutorial's alone; after a game the player gets facts and tools, never a verdict
  (`docs/AFTER-THE-GAME.md`). A new place where life OR POWER moves must `hear(…)` who did it (`effects.EAR`: `test/tally.test.js`,
  `test/gifts.test.js`). A sent game (`#g=`) is a stranger's text. A friend's game is only counted, never kept, sent or replayed.
- **THE FRONT DOOR:** `index.html` and `play.html` carry the same link card (`tools/icon.js`; new picture = new `?v=`); `[UNCLEAR` in the inbox is a stranger's note.
- **TWO PHONES:** `docs/MULTIPLAYER.md` ("as built", "How a table ends": a new ending is a row there), files in `docs/crescendo/README.md`.
  `ui/nettable.js` = one game, `ui/round.js` = the pair that outlives it, `ui/line.js` = the line and the way back (`ui/app.js` asks `stage`
  alone); a friends' table plays by its host's RULE SHEET (`engine/house.js`), ranked = Standard only, with the clock. ONE KIND OF TABLE: each phone steps
  its own copy, the server keeps commitments, records and the clock (`docs/REFEREED.md`). THE SEARCH ENDS when the other phone is there (`test/crowd.test.js`). The Pub's list is strangers' words. **Never log, store or report** `deckSeed`, the link's `#k=` or a game's signing key.
- **THE PAGE** is `play.html` + `ui/` (Preact + htm, no Babel); `index.html` sends every old link to it, query and hash whole (never link
  play.html back: it loops; never log the hash; `tools/ui-door-drive.js`). Reference: `docs/crescendo/README.md` (file map, THE DRIVES, UI questions).
- Generated (rerun the tool, never hand-edit): `AUDIT.md` `CARD_PROGRESS.md` `CR-INDEX.md` `CR-COVERAGE.md` (`tools/cr-census.js` over `data/cr.js`, `tools/pin-cr.js`) `STACK.md` `SWEEP.md` `WITNESS.md`+`witness.json` (`tools/witness.js`).
  Reference: `ARCHITECTURE.md`, `POLISH.md` (quality bar), `TORCH.md` (rules/lore), `HIDDEN-HANDS.md` (what each seat may
  see). Plans: `ROADMAP-NEWDECKS.md`, `SUPABASE.md`. Finished: `docs/archive/`.

## The one hard constraint — no bundler, and one build step

**`min/` is GENERATED** (`node tools/strip.js`; RULING, user, 2026-12-24): play.html loads comment-free copies of `ui/`,
`engine/`, `data/site.js` and `data/pool.js`, line for line. Edit the sources, rerun the tool, commit both (`test/strip.test.js`); a new tag names `min/…`.
No bundler, no ES modules, no framework CLI, no dependency. Pages serves the repo, and it must run from `file://`.
Libraries come from CDN `<script>` tags at exact versions.

- Engine modules are plain UMD scripts (`engine/*.js`) loaded by `<script src>`; `parser.js` first. play.html loads
  `ui/*.js` the same way (`test/ui-sync.test.js` guards its order; split a full file by re-exporting, as `ui/model.js`).
  A new tag is `defer` unless the TITLE reads it, a new sheet `data-late` unless the title wears it (`test/ui-early.test.js`, `tools/ui-early-drive.js`).
- **`data/site.js`** = the one copy of `APP_VER`, `DATA_VER`, the switches, `HEROES`, `DECKS`: the page, the server bundle and every drill
  (`loadData`) read it. After an edit: `node tools/strip.js` (`min/`, and `sw.js`'s stamp).
- play.html's tag list IS the engine list: `tools/supabase-bundle.js` reads it, and a module must load after what its factory takes (`test/sync.test.js`, `test/supabasebundle.test.js`).
- **Each phone runs the rules itself:** no `localeCompare`, no comparator that can say NaN, no syntax Safari 16.0 cannot parse in a loaded script (`test/samegame.test.js`, `tools/ui-same-drive.js`); `color-mix`'s plain twin is written by `strip.js`.
- **No mirrors:** one copy of every shared function, in `engine/`; never re-declare an engine export in a page
  (`test/ui-sync.test.js`). Headless modules: `test/wire.test.js`'s `HEADLESS`.

## Card data — the golden rule

**Never invent or hardcode card effects.** Card text is the public database's, pinned verbatim, and parsed
(`classifyClause`, `fxParse`). A new effect = teach the parser to read its text, never special-case a name.

- **Pinned pool only** (RULING, user, 2026-11-02): `data/pool.js` (written by `tools/pin-pool.js`, never authored) is
  what every drill reads (`readPool()` for a fresh copy); the page loads its light copy, `min/data/pool.js`, same cards (`test/lightpool.test.js`). Re-pin on purpose: `node tools/audit.js
  --refresh`, read `test/drift.test.js` (the only live-wire drill), `node tools/pin-pool.js`; `node tools/pin-crkw.js --check`.
- Upstream prints contractions both ways: `parser.js`'s `SYNONYMS` levels idioms (never meaning) — anchor on LEVELLED text.
- **`DATA_VER`** keys the build id: bump on loader schema, card-field or pool-source change. One reader:
  `cards.js` `mapDbCard` (`test/loader.test.js`).
- Types: the structured array (`ty`) beats the type line; never substring-test ("Reaction" contains "action");
  `engine/types.js` answers what a card IS. Keywords: `hasKw` (anywhere) · `hasKwNow` (no if/unless gate) · `printedKw`
  (printed rules text — use for costs like boost); printed and granted stay separate.
- **Honest gaps:** an unreadable clause REFUSES; a `noop` names its clause and the reader that would make it real; an
  unpayable cost is inert, never free. `fxParse` memoizes on `name|pitch` (unique drill names; no per-game numbers in a parse).

## Release

- `APP_VER` +0.01 per release (`data/site.js`, then `node tools/strip.js`), its comment ONE sentence; summary at the top of `CHANGELOG.md`.
- **`agency/index.html`** is Gemini's page (live at `/agency/`): at a new version, replace it whole with the copy the user hands over; never invent its numbers.
- Validate (below), then **`git push origin <sha>:main` is the deploy** (one worker pushes main at a time). Then
  `node tools/livecheck.js` (exit 1 on any failure), and verify every loaded script + `.nojekyll` is in the commit:
  `for f in $(git show origin/main:play.html | grep -oE '"min/[^"]+' | tr -d '"') data/crkw.js data/boards.js index.html .nojekyll; do git cat-file -e origin/main:$f || echo MISSING $f; done`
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
- **Inner loop:** `npm run quick [-- <name>]` (skips the server's slow drills; not the ship gate).
- **Cheap gating:** the gate runs in a clean `git worktree add --detach <scratch>/gate HEAD`, in the background, output to files; read only summary lines.
- Parser/card-text changes: `npm run audit` (read AUDIT.md; `--write-baseline` only after reading the diff), `npm run
  anchors`, `npm run unanchored`.
- Rules/AI changes: `npm run play '' '' 3` — POLICY REFUSALS · INVARIANT VIOLATIONS · stalls must be 0 (`draws` are
  not failures). Win counts are noisy: a balance claim needs several seeds on both sides.
- Rules/wire/AI changes: `node tools/chaos.js` (exit 0 = clean).
- **UI:** drive the real page at phone size (393×852) and assert on element boxes, not screenshots: `tools/ui-*-drive.js`, listed in
  `docs/crescendo/README.md` "The drives" (what your change touches, four at once at most), then `ui-chaos` (Chromium + WebKit at
  `/opt/pw-webkit`) and `tools/contrast.js`. `tools/page.js` is the offline CDN they all use. Deps: QUEUE.md's handoff.

## Engine map (`engine/`)

| module | job |
|---|---|
| `parser.js` | card text → effects (`classifyClause`, `fxParse`), costs, keyword predicates, zone/legality readers |
| `types.js` · `game.js` · `sides.js` | what a card IS · zone/token helpers, `sv`/`sp` feed voice · per-seat state (`makeSide`, `SIDE_FIELDS`) |
| `priority.js` · `rng.js` · `prompts.js` | phases/chain steps/priority (CR) · seeded RNG (store the returned rng back) · choices as DATA |
| `effects.js` | ALL card semantics (`execute`, `runOps`, `linkPumps`, `beginEndPhase`…) — one copy |
| `judge.js` | `reduce(state, action, seat)` / `legal` / `moves` — the CR turn structure; the readers the AI and UI ask |
| `build.js` · `view.js` | seat → hero (`buildSide`, `buildMatch`) · `view(state, seat)` what a seat may know; `determinize` |
| `sparring.js` · `advisor.js` | the AI (`act`, `explain`) · the first Coach's call (`advise`) |
| `clock.js` | the rules of time, pure (`ui/rope.js` measures and draws; `late` = what is refused): a DECISION owns the rope; LAST LIGHT |
| `invariants.js` · `report.js` | state judge (`check`, on every change) · JUDGE!! reports |
| `house.js` · `draft.js` · `cup.js` · `back.js` · `pub.js` · `nz.js` | a table's rules, one strict sheet · the hero draft, pure · a tournament of 4 or 8, pure · a move taken back, as an entry in the log · the list of open tables, the knock · THE CALENDAR: New Zealand time for every day, night and season (RULING, user, 2026-12-27; never `getUTCDate`) |
| `local.js` `lobby.js` `room.js` `pipe.js` `net.js` `heads.js` `parley.js` `court.js` `wire.js` | alone / two phones (PeerJS, or the sealed second pipe) / sync / signatures: the game, a ranked lobby / the judge's clock (server) / serialization |
| `announce.js` · `cards.js` · `actions.js` | the announcer (`say`, `marks`, never naming the unseen) · card resolver · headless reference reducer |

**One board:** the TABLE (`judge.js`, CR-exact); card text resolves through `effects.js`.

## Rules of the code (history in LESSONS.md)

**State and seats**
- `you()`/`opp()` = seat 0/1, the client's PERSPECTIVE (UI only); `act()`/`foe()` = the ACTOR (rules). Write only
  through `youMut`/`oppMut`/`actMut`/`foeMut`. Never a per-side field as a top-level game key. Builds: `bAct(s)`.
- Every foe is a hero; the old Dummy's lists serve the drills alone (`test/helpers/dummy.js`).
- UI words: a question is asked in plain words (`test/plainwords.test.js`), never a rules number. A sheet (`.sheet.mn`) is a dialog: `role`, a name, `ref=${dlg}` (`ui/menu.js`).
- UI: `.stage` IS the safe area, `#app` the glass; no `env()` outside tokens.css, what bleeds uses `--out` (`docs/crescendo/PHONE.md` 6).
- A new zone or per-side field: `invariants.js`'s census must see it; a field naming a card needs a `view.js` `CARRIERS` rule.
- A board off a wire is made legal at the deal (`build.buildMatch`), never trusted.

**Rules engine**
- Go again is a GAIN (CR 5.3.5). An instant costs no action point (CR 8.1.6). `instead` REPLACES. Pitch only on demand.
- Prevented damage is not dealt and not a hit (CR 7.5.5). End phase = CR 4.4.3's order (`effects.beginEndPhase`). No
  deck-out loss; a dead position (20 unchanged turns) is a DRAW (`judge.stalemateCheck`).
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
- Assert on hands, life, zones, counters, action points, element boxes — not feed prose.
- `test/helpers/judged.js` for a real effects context. Sabotage every new drill and see it fail; ask for the refusal too.
- Ask the engine, not the note. A fake's clock that stands still hides what time does (v9.91: `withSeek`).

## Tools

`tools/weight.js` (a first visit's download) · `tools/approx.js` (approximation ledger) · `npm run gaps|sweep|crindex|cup|eight` ·
`tools/selfplay.js` · `tools/worth.js` (one move against another, to the END of the game). Scripted multi-edits: assert each anchor is unique, report the misses.
