# THE RELICS — how the classic board leaves (PART 12, L3)

Written 2026-12-29 NZ at v9.62. The user (2026-12-28): "Remove old relics of the past." Nothing below is deleted before its step.

**GONE at v9.66 (R5a).** `index.html` (791 KB) was the classic board; it is a small page now that sends every visit to `play.html`.
What is below is how it left. **SWEPT at v9.67 (R5b).** R6 is what is left.

## What still needs it (measured)

| # | who | what it reads |
|---|---|---|
| a | ~~the version and the lists~~ | done at R3: `data/site.js`, one copy, both pages. `tools/strip.js` stamps `sw.js` |
| b | ~~`tools/supabase-bundle.js` `pageScripts`~~ | done at R5a: it reads `play.html`'s tags, the on-demand ones after. The same 27 engine files; `court.js` before `parley.js`, which takes it |
| c | ~~`tools/livecheck.js`~~ | done at R2. Its classic half (the lobby walk, the recorder) now stands in `tools/liveranked.js`, which still plays the classic board and goes with it |
| d | ~~`.github/workflows/ci.yml`~~ | done at R5a |
| e | ~~`.github/workflows/playtest.yml`~~ | done at R3: it runs when `data/site.js` changes |
| f | drills | with the babel blocks cut out: 255 tests failed in 116 files; after R4a 35 in 15 files; after R4b only the six R5 files ("The 116", below) |
| g | tools | `trainchaos`, `promptsweep --trainer`, `serverpage`, `twophone`, `tapsweep` and other drives that open it |

Re-measure (f): cut every `<script type="text/babel">…</script>` out of `index.html` in a scratch worktree, `npm test`.
A test that fails there is not yet known to be a relic: it may guard a rule the table follows too.

## What would be lost

- The trainer against the Dummy (already gone from `play.html`; RULING, user, 2026-12-12).
- **Table Talk** (`?talk=1`, `docs/TABLE-TALK.md`): only the classic page has it. CEO default, user may overrule: it goes. Git keeps it.
- The `?drill=1` door and the classic lobby screens (`play.html` has its own).
- A second, independent reader of the rules: the trainer has found faults the table had. `engine/actions.js` is not affected.

Kept: every file in `engine/` that `play.html` loads (`advisor.js`, `rps.js`, `view.js` among them), saved games
(both pages use the same `dawnblade.` keys), and old links (R5 forwards them).

## The steps, in order (each is one thread; each ships alone)

| step | what | model | done when |
|---|---|---|---|
| R1 | this paper; `GEMMY.md` to `docs/archive/` | any | ✅ 2026-12-29 |
| R2 | `livecheck` plays its two-phone check on `play.html` | opus · medium | ✅ 2026-12-29: a friend's link and the page's own finder, side by side; with the sockets cut it fails |
| R3 | `ui/flow.js` `seatingNet`: "ready" waits for `s.state()` too (below); then the data script becomes its own file, `data/site.js`, loaded by both pages; `ui/data.js` and its generator go (the `sw.js` stamp stays) | opus · medium | ✅ 2026-12-29, v9.64 |
| R4a | sort the 116 files: (1) guards only the classic board → delete, with the reason; (2) guards a rule the live page follows, read through classic source → R4b; (3) a census that also scans `index.html` → drop that file from its list | opus · medium | ✅ 2026-12-29: the table below; 95 + 4 files of (1), 4 of (3) |
| R4b | the 11 files marked **R4b** below: write the drill against `ui/`, see it fail, then drop the classic half | opus · high | ✅ 2026-12-29, v9.65: cutting the babel blocks fails only the six files marked R5 (18 tests). Two of the eleven rules were not kept on the live page (`dichotomy`, `zonerule`), and are now |
| R5a | `index.html` becomes the small redirect (`tools/site.js` `INDEX`, plus the link card and icons: `test/ui-front.test.js`); the server bundle and CI read `play.html`'s tags | opus · high | ✅ 2026-12-30 NZ, v9.66: `tools/ui-door-drive.js` (every old link, Chromium and WebKit), `tools/ui-link-drive.js` (its friend opens the old address on two sizes) |
| R5b | the classic-only tools, `UI-GUIDE.md` and Babel/React go; `CLAUDE.md` is rewritten under 16 KB | opus · medium | ✅ 2026-12-30 NZ, v9.67: below |
| R6 | superseded docs (`ROADMAP-MULTIPLAYER.md`, `DESKTOP-TASKS.md`) to `docs/archive/`, pointers fixed | sonnet · medium | ✅ 2026-12-30, v9.68: below |

**The recovery sheet** (the classic lobby's "Get a recovery code"): `play.html` gets none now. The code brings back a name and a seat at a refereed table, that is ranked, which is not open; a player's ID and
key are in the backup (`ui/backup.js`). `recoveryMint` and `recoveryRedeem` stay in `engine/servertable.js` for the day ranked opens. CEO default, the user may overrule.

**Left `data/site.js` at v9.67:** `THROW_MODE`, `JUDGE_QS`, `TROPHIES` (no reader) and the Dummy's three lists, which the cup, the audit and some drills still spar with: `test/helpers/dummy.js`.
The coin was the user's ruling (2026-11-07: "Keep the coin flip for now I like the speed of it. Let's plan for the ranked Elo ladder we will use rock paper scissors but for vs ai use coin flip"); `ui/session.js` keeps it.

**Found at R2, fixed at v9.64:** at a table the server referees, "Shuffle up" lights when the phase says `playing`, and the deal lands a moment
later; a tap in between opened the table on no game ("Cannot read properties of null (reading 'sides')"). The two-second hold hides it from a hand,
and no public door leads to a refereed table today. `tools/serverpage.js` stops at its section 1b, and did before R2: a plain visit goes to
`play.html` since v7.27. It drives only the classic board, so R5 deletes it.

`livecheck` moves first (R2), so R3's release is checked by it. Nothing is deleted from `index.html` until R2, R3 and R4 are done.

## The 116 (R4a, 2026-12-29)

What failed with the Babel blocks cut out, and what became of it. "Failed" = tests that failed before R4a.
Sort: **1** guarded the classic board only (deleted, or trimmed to the half that asks the judge) · **2** a live rule read through classic
source (moved to `ui/` at R4b: **✅**) · **3** a census (the file is off its list) · **R5** keeps the page itself whole while it ships, and goes with it.
"Its own judge drills" = the same file still drives that rule through `judge` / `effects`; only the trainer's copy left.

| file | failed | sort | what the classic half guarded | what guards the rule now |
|---|---|---|---|---|
| abdecl | 2 | 1 | the trainer asked an ability's target before the payment | its own judge drills |
| actor | 1 | 3 | — | the ledger holds `engine/effects.js` alone |
| ailevel | 2 | 1 | the classic page's Sharp / Steady picker | the two levels differ: the drill left in the file |
| airecord | 2 | 1 | the classic page's record counts a finished game once | `ui/circuit-play.js` counts now: `test/ui-circuit.test.js` |
| approx | 6 | R5 | six trainer rows of `tools/approx.js` | goes with the page |
| arakni | 2 | 1 | the trainer kept its build ledger on the state | trimmed: the field itself, and `sides` |
| arcane | 2 | 1 | the trainer's two answers to arcane (decline, seat 1's soak) | its own judge drills |
| arena | 3 | 1 | the trainer's start and end phase reached the shared sweep | its own judge drills; `beginEndPhase` in `test/endphase.test.js` |
| arenaability | 3 | 1 | the trainer refused a tapped permanent | its own judge drills |
| arsnoop | 1 | 1 | the trainer's arsenal door asked the same body | trimmed to the judge's door |
| asinstant | 1 | 1 | the trainer's arsenal route asked the shared reader | its own judge drills |
| basepow | 1 | 1 | the trainer's reaction doors refused on the shared limit | its own judge drills |
| boardcost | 1 | 1 | the classic sheet for a board cost | its own judge drills |
| bravo | 1 | 1 | the trainer's wall fired the defends trigger | trimmed to the judge's wall |
| buildid | 2 | 2 | the hello carries the build, and a mismatch is said | ✅ two phones on `ui/nettable.js`, one of them a version apart, in the file |
| charge | 2 | 1 | the trainer offered charge | trimmed to the judge's offer |
| chi | 1 | 1 | the trainer asked the same pair | its own judge drills |
| choosediscard | 1 | 1 | the dummy answered its own discard | `applyAnswer`: its own judge drills |
| clash | 1 | 1 | the trainer's block reached `resolveClash` | trimmed to the shared wall body |
| cloaked | 1 | 1 | the trainer named the refusal | trimmed: the judge names it, `execute` enforces it |
| coachcloak | 1 | 1 | the trainer handed the Coach a reader | the advisor's own drills in the file |
| coachparity | 1 | 1 | the trainer handed the Coach the judge's readers | the advisor's own drills in the file |
| conditionals | 1 | 1 | the trainer's question and the classic buttons | its own judge drills; buttons: `test/ui-prompts.test.js` |
| costcensus | 1 | 1 | the trainer asked the two cost readers | its own judge drills |
| costtax | 1 | 1 | the trainer kept no second clear | its own judge drills |
| costtaxes | 1 | 1 | the trainer priced by one reader | its own judge drills |
| crindex | 4 | 3 | — | the "trainer" group is gone. One rule left the guarded set, 4.3.1, and `test/runechants.test.js` cites it now |
| crkw | 1 | 2 | the pinned keyword text is loaded and shown | ✅ `play.html` loads it, in the file; what is drawn: `test/ui-hero.test.js`, `test/ui-learn.test.js` |
| ctrreset | 1 | 1 | the trainer committed through `stalemateCheck` | trimmed to the judge's own body |
| declsheet | 2 | 1 | the trainer froze while a sheet was live | `judge.legal` freezes both seats: its own judge drills |
| defcap | 2 | 1 | the trainer's cap on its heuristic and hand door | `defCapWhy`: its own judge drills |
| defenddoor | 3 | 1 | the trainer's defend door | its own judge drills; `test/defcap.test.js` |
| defmod | 1 | 1 | the trainer kept no second map | trimmed to the judge |
| defwall | 5 | 1 | the trainer's wall: one body, held, resumed, final | trimmed to the judge's wall |
| destroygone | 1 | 1 | the trainer's drain printed the line | its own judge drills |
| dichotomy | 2 | 1, 2 | the trainer's legality | trimmed to the judge's readers. ✅ **a find:** the sheet ticked both cards and never said the order; `ui/sheets.js` numbers them now |
| discost | 2 | 1 | the trainer's discard question and its way back | its own judge drills |
| dorinthea | 2 | 1 | the trainer's reaction door | trimmed to the one body |
| drx | 2 | 1 | the trainer's two reaction doors | its own judge drills |
| dummydefence (file deleted) | 1 | 1 | the Dummy defended under the cap | `defCapWhy`: `test/defcap.test.js`. The Dummy is not at the table |
| effects | 2 | R5 | the bridge's context keys, no re-declared body | goes with the page |
| efxsurface | 1 | R5 | what the bridge calls | goes with the page |
| endpay | 3 | 1 | the trainer held its end phase on a sheet | its own judge drills |
| endphase | 1 | 1 | the trainer had no end phase of its own | its own judge drills |
| explain | 1 | 1 | the classic page's words for the call | trimmed to `ui/` and the engine |
| feedbatch | 1 | 1 | the trainer's start-phase header | its own judge drills |
| flow | 12 | 1 | the classic page's screens before a game | `ui/flow.js`: `tools/ui-flow-drive.js`; the throw before the sideboard: the drill left in the file |
| forcedpick | 2 | 1 | the trainer confirmed a forced sheet | `promptLapse`: its own judge drills |
| fusion | 1 | 1 | the trainer asked in the same order | trimmed to the judge |
| fxcensus | 1 | 3 | — | reads `ui/hero.js` in place of `index.html` |
| gearfiled | 2 | 1 | the trainer filed gear after the wall | trimmed: the calls are counted without the trainer's |
| glide (file deleted) | 5 | 1 | the classic board's card flight | `ui/` has its own flights: `tools/ui-drive.js` |
| glisten | 2 | 1 | the classic sheet for a number, and the classic wire | `test/ui-prompts.test.js`, `test/ui-reach.test.js` |
| gravy | 1 | 1 | the trainer asked the reader | trimmed to the judge |
| gunroute | 2 | 1 | the classic gear tile's fallback | trimmed to the judge; `test/ui-reach.test.js` |
| handability | 1 | 1 | the trainer kept no copy | its own judge drills |
| handtax | 1 | 1 | the trainer's hand door asked and raised the tax | its own judge drills |
| haunt | 1 | 1 | the trainer's legality asked the bound | trimmed to the judge |
| heave | 2 | 1 | the trainer called the one body | trimmed to the judge |
| html-balance | 7 | R5 | the Babel blocks compile and fit | goes with the page |
| iceeternal | 3 | 1 | the trainer's X question, the classic buttons | trimmed to the card field; buttons: `test/ui-reach.test.js` |
| instantdecl | 1 | 1 | the trainer's instant doors declared before they paid | a cost is a `pending` at the table: `test/soulcost.test.js`, `test/fusion.test.js` |
| instantpump | 1 | 1 | the trainer's doors asked it | trimmed to the judge's doors |
| intellect | 1 | 1 | the trainer called the shared body | trimmed to the judge |
| jab | 1 | 1 | the trainer refused it too | its own judge drills |
| kayo | 6 | 1 | the trainer's dominate, hand ability, discard | trimmed to `effects` and the judge |
| keycensus | 3 | 1 | the trainer's cost calls and tapped hero | the one-copy pins left in the file; its own judge drills |
| loader | 2 | 1 | the classic loader's mirror of `mapDbCard` | trimmed to `engine/cards.js`, the copy the table uses |
| mill | 1 | 1 | the trainer handed in the declared gear | trimmed to the judge |
| mirror | 15 | 1 | the trainer's turn for seat 1, 13 rows | `test/judge.test.js` and `test/turnwatch.test.js` drive both seats' turns |
| nextturn | 2 | 1 | the trainer refused the barred play | trimmed to the judge |
| optorder | 2 | 1 | the classic sheet's arrows | the reader: the drills left; arrows: `ui/sheets.js`, `test/ui-prompts.test.js` |
| overpitch | 1 | 1 | the trainer's payment refused | its own judge drills |
| payorder | 1 | 1 | the trainer's funnel kept the order | its own judge drills |
| paytoll | 2 | 1 | the trainer sent seat 1's pay to the policy | its own judge drills |
| phasebar | 1 | 1 | the classic page's phase words | **rewritten**: no table screen reads the frozen `mode` or `bphase`; seen failing |
| pipwords | 1 | 2 | a pip says what it counts | ✅ every line the pool prints, drawn by both `Glyphs` (`ui/sheets.js`, `ui/panels.js`), in the file |
| playatspeed | 1 | 1 | the trainer's instant doors used one body | its own judge drills |
| playif | 1 | 1 | the trainer asked the shared evaluator | trimmed to both contexts |
| poolreach | 3 | 2 | the page's own loader reaches every pool card | ✅ the page's own `openDb` (`ui/session.js`), heard at a deal, in the file |
| priority | 11 | 1 | the trainer's phases and windows, 10 rows | `priority.js` drills left in the file; the turn: `test/judge.test.js` |
| promptctl | 1 | 2 | every accepted answer has a control | ✅ the pairing: `test/ui-prompts.test.js` drives it. Here: the module and the real card |
| pvprecord | 1 | 1 | the classic page counted a person's game once | the record's own drills in the file; the live page keeps a friend's game with `ui/friend.js` |
| routeap | 1 | 1 | the trainer's action-point gate | its own judge drills |
| runechants | 1 | 1 | the trainer carried the answer | trimmed to the judge |
| rxability | 2 | 1 | the trainer's window for an ability | trimmed to the judge's window |
| rxdefcount | 1 | 1 | the trainer's reaction doors counted blockers | its own judge drills |
| rxtarget | 3 | 1 | the trainer asked it before anything moved | its own judge drills |
| servertable | 5 | 1, 2 | the classic lobby's server switch and door | trimmed to `data/site.js` and the server. ✅ the report is built at two real tables and searched for their secrets: `test/ui-report.test.js`; `setDb`: `test/poolreach.test.js`; the poll: in the file |
| sfx (file deleted) | 3 | 1 | the classic board mounted three sounds | the three outcomes: `test/linkout.test.js` |
| shadow | 1 | R5 | no re-declared engine export in the page | goes with the page |
| sheetdoors (file deleted) | 6 | 1 | a live sheet stopped every trainer door | `judge.legal` freezes both seats: `test/declsheet.test.js` |
| shred | 1 | 1 | the trainer handed in the wall | trimmed to the judge |
| sides | 1 | 2 | every per-side field starts in the opening state | ✅ every state of five real games, in the file |
| slicecensus | 2 | 3 | — | `index.html` off its list; the floor moved with it |
| soulcost | 6 | 1 | the trainer's doors asked the one reader | its own judge drills |
| split | 3 | 1, 2 | the trainer asked what a half is | trimmed to the judge. ✅ `ui/panels.js` `sheetOf` for every pending kind, and the turned card, in the file |
| stalemate | 1 | 2 | a draw is said in words | ✅ `test/ui-announce.test.js`, `test/ui-result.test.js` |
| standing | 1 | 1 | the trainer called the one schedule | trimmed to the judge |
| startitem | 1 | 1 | the trainer placed its items | its own judge drills |
| staunch | 2 | 1 | the trainer read the one reader | trimmed to the judge |
| steamline | 1 | 1 | the trainer refused the paid no-op | its own judge drills |
| swinglimit | 1 | 1 | the trainer asked the one reader | trimmed to the judge |
| sync | 1 | R5 | the same, by raw source | goes with the page |
| tablecopy (file deleted) | 2 | 1 | one stale sentence on the classic lobby | that screen is not on the live page; `test/plainwords.test.js` |
| tablerail | 5 | 1 | the classic table's rail offered every route | `test/ui-reach.test.js`: every `judge.moves` entry is reachable |
| tabletarget | 3 | 1 | the classic table sent a target spec | trimmed to `targetSpec`; `test/ui-reach.test.js` |
| tapdoor (file deleted) | 3 | 1 | a classic tap that returned its handler | a tap that does nothing: `tools/ui-chaos.js` |
| tapped | 1 | 1 | the trainer untapped in the same step | its own judge drills |
| tokenzone | 1 | 1 | the trainer's graveyard funnel | its own judge drills and `invariants.js` |
| trainerdraw (file deleted) | 6 | 1 | the trainer ended a dead position as a draw | `test/stalemate.test.js` |
| walkinmyshoes | 1 | 1 | the trainer armed seat 1's schedule | its own judge drills |
| ward | 2 | 1 | the trainer's three ward pips | trimmed to the shared ward body |
| waydealt | 1 | 1 | the trainer's drain asked `promptLapse` | trimmed to the judge's drain |
| wproute | 1 | 1 | the trainer's weapon route | trimmed to the judge |
| zonerule | 3 | 1, 2 | the trainer's door refused on the zone | its own judge drills. ✅ **a find:** Enigma's Chi cost read "Paid 3/3" over a dead button; `ui/model.js` asks for a Chi now |

The six marked R5, at R5a: `html-balance` and `shadow` are deleted; `efxsurface` asks `ui/` instead (every `Dawn<Module>.<name>` it writes is exported);
`sync` holds `play.html`'s load order; `effects` keeps its engine half; `approx` lost seven trainer rows (the six, and `trainer-attack-target`). One of them,
`cloaked-display`, was a picture the live board never had: it stands as `cloaked-face-drawn`, open (RULING, user, 2026-07-25: a card back).
`.github/workflows/tapsweep-weekly.yml` swept the classic page alone and is deleted.

**What R5b did (v9.67).** Deleted: `liveranked` `serverpage` `twophone` `trainchaos` `promptsweep` `tapsweep` `tapjudge` `judge-drive` `talk` `perf-page`
`perf-practice` `page-audit` `phone/`, all of `page.js` but the offline CDN, and the old record in `engine/local.js` with its two drills (`ui/circuit.js` still
reads what it once wrote, `legacyRead`). `tools/contrast.js` reads `play.html` now: 7 screens, two sizes, all clean. `UI-GUIDE.md`, `docs/TABLE-TALK.md` and
`engine/README.md` stand in `docs/archive/`.

**What R6 did (v9.68).** `ROADMAP-MULTIPLAYER.md`, `DESKTOP-TASKS.md`, `GRAPHICS-PLAN.md`, `UX-ROADMAP.md`, the old per-version notes (`progress/`), a Table Talk
mock and this paper stand in `docs/archive/`; its README says what replaced each. `SUPABASE.md`, `SERVER-LEAN.md`, `PHONE.md` and `FRAMEWORK.md` stay, and say
where they speak of the old page. No comment, drill or live paper names a file that is not there. Comments in `engine/` and `test/` that tell what the old
`index.html` did are history, and stay. L3 is done.

`SWEEP.md` counts a keyword's name in the engine alone now. One row moved: Uphold Tradition's Cloaked. Its rule is carried
(`test/cloaked.test.js`); its picture is not (a face-down piece as a card back), as `tools/ledger.js` says.
