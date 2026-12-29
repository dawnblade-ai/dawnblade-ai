# THE RELICS — how the classic board leaves (PART 12, L3)

Written 2026-12-29 NZ at v9.62. The user (2026-12-28): "Remove old relics of the past." Nothing below is deleted before its step.

`index.html` (791 KB) is the classic board. No player opens it on purpose: a plain visit is sent to `play.html`.
It is still **the source of truth for the release** and **part of the ship gate**, so it cannot simply be removed.

## What still needs it (measured)

| # | who | what it reads |
|---|---|---|
| a | ~~the version and the lists~~ | done at R3: `data/site.js`, one copy, both pages. `tools/strip.js` stamps `sw.js` |
| b | `tools/supabase-bundle.js` `pageScripts` (`test/helpers/isolate.js` borrows it) | the page's `engine/`+`data/` tag list, in order. R5 points it at `play.html` (its tags name `min/`) |
| c | ~~`tools/livecheck.js`~~ | done at R2. Its classic half (the lobby walk, the recorder) now stands in `tools/liveranked.js`, which still plays the classic board and goes with it |
| d | `.github/workflows/ci.yml` | the Babel compile, and its own tags beside `play.html`'s on the live site |
| e | ~~`.github/workflows/playtest.yml`~~ | done at R3: it runs when `data/site.js` changes |
| f | drills | with the babel blocks cut out: **255 tests fail in 116 files** (6027 run) |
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
| R4a | sort the 116 files: (1) guards only the classic board → delete, with the reason; (2) guards a rule read through classic source → retarget onto `judge`/`effects` and see it fail; (3) a census that also scans `index.html` → drop that file from its list | opus · medium | a table of all 116 in this file, the (1) and (3) rows done |
| R4b | the (2) rows | opus · high | cutting the babel blocks fails only drills R5 deletes |
| R5 | `index.html` becomes the small redirect (`tools/site.js` `INDEX`, plus the link card and icons: `test/ui-front.test.js`); the classic tools, `UI-GUIDE.md` and Babel/React go; `CLAUDE.md` is rewritten under 16 KB | opus · high | every old query lands on `play.html`; `?join=` still opens a table |
| R6 | superseded docs (`ROADMAP-MULTIPLAYER.md`, `DESKTOP-TASKS.md`) to `docs/archive/`, pointers fixed | sonnet · medium | no comment or drill names a missing file |

**Left in `data/site.js` for the classic board alone** (R5 takes them out): `THROW_MODE`, `DUMMY_GEAR`, `DUMMY_DECK`, `DUMMY_INT`, `JUDGE_QS`, `TROPHIES`.

**Found at R2, fixed at v9.64:** at a table the server referees, "Shuffle up" lights when the phase says `playing`, and the deal lands a moment
later; a tap in between opened the table on no game ("Cannot read properties of null (reading 'sides')"). The two-second hold hides it from a hand,
and no public door leads to a refereed table today. `tools/serverpage.js` stops at its section 1b, and did before R2: a plain visit goes to
`play.html` since v7.27. It drives only the classic board, so R5 deletes it.

`livecheck` moves first (R2), so R3's release is checked by it. Nothing is deleted from `index.html` until R2, R3 and R4 are done.
