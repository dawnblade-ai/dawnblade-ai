# SCREENS-HERO — the hero sheet, box for box (CRESCENDO, team HEROSHEET, 2026-11-29)

Binds with `README.md` (Q18: port the classic hero sheet), `DESIGN-SYSTEM.md`, `tokens.css`, `SCREENS-MAT.md`. Mockups: `mockups/hero-1-yours.html` (Iyslander, over your board), `mockups/hero-2-theirs.html` (Viserai, over their board); both are the REAL `DawnUIHero.Sheet` rendered to static HTML from the pinned pool by `mockups/hero-gen.js` (needs `preact`, `preact-render-to-string`, `htm` on `NODE_PATH`), laid over `mat-1` / `mat-2`. `mockups/hero.css` is a byte copy of `ui/hero.css`.

## 0. What it is, and what the classic page had

The classic page's `HeroSheet` (index.html: hero card, class and chapter, the blurb, the hero's printed text, a keyword row whose chips open the Comprehensive Rules definition, LIFE / INTELLECT / DECK / GEAR, the official 55 as a grid grouped by pitch, a coverage bar) is the whole feature. This is the same content, drawn the CRESCENDO way and opened from where a player already looks: **a tap on a hero card on a mat page**. The deck list is printed on the box, so either seat's hero opens (nothing here reads a game state; HIDDEN-HANDS.md). The Dummy has no hero card, so its cell stays an outline and offers nothing.

Everything is read through the classic sheet's helpers, never re-implemented: `DawnGame.parseDeck`, `DawnCards.resolveEntry / resolveHero / deckKeywords / deckTokens / crKeyword` (`ui/hero.js` `model()`; the no-mirror rule holds, nothing moved out of index.html). CR words come from `data/crkw.js` verbatim; the hero's text is the pinned card's, a paragraph per printed line.

## 1. The boxes (393 x 852; every size is a sheet inside the gutters)

A layer of its own in `.stage` (z 95, above the prompt sheets, so no page owns it), `display:contents` wrapper `.hs-layer`, everything under `.herosheet`.

| box (`data-b`) | rule |
|---|---|
| `hs-veil` | from the bout's bottom edge down; `rgba(5,8,10,.82)`; a tap closes. **The bout is never covered** (the pile browser's rule). |
| `hs-sheet` | `left/right var(--gut)`, `top bout + 8`, `bottom 8`, `--mat-3`, `--r-sheet`, `--e4`; flex column; the body scrolls inside it (`overscroll-behavior:contain`), the page never does |
| `hs-head` | 44 high: hero first name (`--t-title`, uppercase, ellipsis) over `CLASS . CHAPTER` (`--t-label`); `hs-close` 44 x 44 disc |
| `hs-top` | the hero card (`hs-hc`, 104 wide, 84 at the compact band; brass ring; a tap reads it) beside a 2 x 2 of stat tiles `hs-life hs-int hs-deck hs-gear` (label `--t-label`, numeral `--t-title`) and, when it adds to the class, the type line |
| blurb, `hs-ability` | the roster's one-line pitch (`--t-body`, `--ink-1`); the hero's printed text on a `--mat-2` well, `HERO ABILITY` over a paragraph per line (`{r}` `{p}` `{d}` drawn as glyphs by `DawnUIPanels.Glyphs`) |
| `hs-kws` | `KEYWORDS THIS DECK MEETS`: chips `Name x n`, 44 high, pill, most copies first; a tap opens `hs-def` under the row (`NAME . COMPREHENSIVE RULES 8.3.x` and the defining sentence, brass hairline), a second tap folds it. Only keywords the CR table names get a chip (a chip that opens nothing is a lie). |
| `hs-sec-tokens` | `TOKENS` (v9.96, J600), right under the hero's own words: one tile for every token the printed text of the hero, the gear and the deck names (`DawnCards.deckTokens`), in the order they are named. No count: a deck holds none. A tap reads it. Dash makes none, so no section. |
| `hs-sec-gear`, `hs-sec-red`, `-yellow`, `-blue`, `-none` | one section per group, header = a 10 px colour square, the label, the copies in it at the right (`--t-stamp`). Weapons and equipment first, then Red, Yellow, Blue; "No pitch" only if a deck has a pitchless card. A 4-column grid, gap 8, of UPRIGHT cards (aspect 1:1.3966), one tile per card and pitch, a `x n` count chip at the bottom-right, sorted by name. |
| `hs-reader` | a tap on a tile (or the hero card) reads it, inside the sheet: the art (<= 260 wide), name, type line, printed text. A tap closes the reader, not the sheet. |

Measured (Chromium and WebKit): at 393 the tile is 81 x 113, at 375 80 x 111, at 320 64 x 89 (the rule is >= 44). Chips and the close are 44 high; the type never exceeds `--t-title` 22 px, so **life stays the largest type** on any screen that also shows one (the bout above it is untouched).

## 2. Opening, closing, keys

Opens from the mat pages' hero cell (`ui/mat.js` `Hero`: `DawnUIHero.show(heroKey)`; the key is `view.sides[seat].heroKey`). With no deck for the key (the Dummy) or no `DawnUIHero`, the cell falls back to Inspect as before. Closes by: the 44 close, a tap on the veil (the gutters and the strip under the bout), Escape. While open it is modal: the arrow keys do not turn the page under it. Opening twice leaves one layer.

## 3. Deviations (all marked)

- **DEV-1 not a Preact child of the table.** It mounts its own root in `.stage`. The table (`ui/table.js`) is not part of this change; this keeps the hero sheet independent of which page (table, mat, later the flow's peek) asks for it.
- **DEV-2 sections by pitch, not by card type.** The classic page groups by pitch; so do deck builders at the table (red / yellow / blue is what you count when you pitch). Weapons and equipment come first because they are what you start with.
- **DEV-3 (v9.96) no coverage bar.** "What the engine plays" counted what our parser reads. Every hero said 55 and 1, and nobody at a table asks.
- **DEV-4 no "Fight" button and no best score.** Those are the classic roster's (`onFight`, `best`); the hero sheet here is a reader. The Circuit's own screens carry records.

## 4. Open questions

1. F3's hero peek (ui/flow.js) could offer "the whole deck" with `DawnUIHero.show(peek)`: one line, in a file this team does not own. It reads the same helpers, so nothing else changes.
2. The classic sheet also lists the gear a build can pick; the CRESCENDO gear loadout (README Q14) is undesigned, so this sheet shows the printed gear only.

## 5. Checks

`test/ui-hero.test.js` (every hero's sections add up to the printed deck, one tile per card and pitch under its own colour, the keywords are `deckKeywords`' with a CR row each, the tokens are the ones the printed words name, the hero's text verbatim; the CSS is scoped, no font larger than the title, load order, the mat opens it, the rendered sheet has no `data-uid`) and `tools/ui-hero-drive.js` (Chromium + WebKit at 393x852, 375x548, 320x568: both seats' heroes open from the mat pages, the veil starts at the bout's bottom edge and the bout never moves, everything inside the viewport, >= 44 taps, scroll inside the body only, a keyword opens and folds its rule, a tile reads and a tap closes only the reader, arrows do not turn the page, Escape / veil / close all close, the Dummy's cell offers nothing). Each rule was sabotaged once.
