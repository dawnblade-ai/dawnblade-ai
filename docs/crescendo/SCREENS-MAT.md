# SCREENS-MAT — the mat pages, box for box (CRESCENDO, team A, 2026-11-29)

Binds with `MAT.md` (the plan, rev 2), `DESIGN-SYSTEM.md`, `tokens.css`, `SCREENS-TABLE.md`. Mockups: `mockups/mat-1..6*.html`, one sheet `mockups/mat.css` (`ui/mat.css` is a byte copy of it up to its "mockup furniture" line). Shots: `mockups/shots/mat-*.jpg` (2x). **The mockups are the real `DawnUIMat.Mat` rendered to static HTML from real deals of the pinned pool** (`mockups/mat-gen.js`, needs `preact`, `preact-render-to-string`, `htm` on `NODE_PATH`), so a mockup and the live page cannot drift; the live component was box-matched against them anyway (below).

## 0. What the stream shows, in words (not copied)

The overhead camera: two players at the left and right edges of a landscape frame, each half of the printed mat a tall column (aspect about 0.59, an iPhone's visible Safari area). Every card lies on its side facing its owner; the two halves are point-symmetric. Zones are thin gold hairline outlines, empty ones stay empty outlines. Three columns, roomy gaps across, tighter down. The scoreboard banner runs across the top. We keep exactly that: sideways cards, 3 x 7, brass hairlines, point symmetry, the bout as the banner.

## 1. The page and its boxes

A page is everything under the bout: W x (vh - bout). Header 44, then the grid. Container units (`cqw`/`cqh`) read the page itself, so it is exact wherever the pager puts it.

```
cw  = min( (Hp - 44 - 12 - G) / 7 ,  (Wp - 2 gut - 2 x 16) / 4.1898 )     G = 48 (32 at the compact band); 4.1898 = 3 x 1.3966
L   = 1.3966 cw        a cell is L wide x cw tall (the card lying down)
rows   cw g1 cw g2 cw g1 cw g1 cw g2 cw g1 cw      the free height splits g1 : g2 = 1 : 2, total capped at 82; the grid then centres
cols   3 x L, space-between, gut each side          the free width is the two column gaps
```

Measured (Chromium; WebKit identical to 0.5 px; x, y, w, h; y is page-relative to the stage top):

| size | page | header | cell L x cw | col x (outer, mid, inner) | col gap | row y (r1..r7) | row gaps |
|---|---|---|---|---|---|---|---|
| 375x548 | 0,52,375,496 | 0,52,375,44 | 81.4 x 58.3 | 8, 146.8, 285.6 | 57.4 | 102 164.3 230.6 292.9 355.1 421.4 483.7 | 4 8 4 4 8 4 |
| 393x660 | 0,56,393,604 | 0,56,393,44 | 99.8 x 71.4 | 10, 146.6, 283.3 | 36.8 | 106 183.4 266.9 344.3 421.7 505.1 582.6 | 6 12 6 6 12 6 |
| 430x932 | 0,60,430,872 | 0,60,430,44 | 124.7 x 89.3 | 12, 152.7, 293.3 | 16 | 164.6 264.1 373.9 473.4 572.9 682.7 782.2 | 10.2 20.5 |
| 393x852 | 0,56,393,796 | 0,56,393,44 | 113.7 x 81.4 | 10, 139.7, 269.3 | 16 | 150.1 241.8 343.7 435.3 526.9 628.8 720.5 | 10.3 20.5 |

At the tall bands the grid is centred (50 and 60 px free above and below). The card itself is cw x 1.3966 cw, turned 90 degrees about the cell's centre; a spent card is 0.716 x scale, upright, cw tall (fits the cell exactly).

**Header** (44 high, the dots are 44-pt taps, which is why it is 44 and not MAT.md's 26): left, the board's name (`--t-title` 20/22, uppercase, seat colour jade/orchid, ellipsis past 200) over `HAND n  INT n` (`--t-label` 11, `--ink-2`, numerals `--ink-0`); right, three 44 x 44 dots `you | table | opp` (8 px `--rail` disc; the table's is a rounded square; the current one 10 px in the seat colour with a glow). Names: `mat-<who>-header|title|counts|dots|dot-you|dot-table|dot-opp`.

## 2. The cells

Grid (yours; theirs is `col 2-c, row 6-r`, computed): r1 LEGS CHEST HEAD · r2 . ARMS . · r3 . WEAPON . · r4 ARSENAL HERO . · r5 . WEAPON 2 . · r6 . PITCH . · r7 BANISHED DECK GRAVEYARD (outer .. inner). Every cell is `data-b="mat-<who>-<cell>"` (legs chest head arms weapon weapon2 hero arsenal pitch deck gy banish) plus `mat-<who>-soul`; the root is `mat-you|mat-opp`.

- **Zone outline:** `inset -3px`, 1 px, `rgba(216,162,62,.42)` (brass; .26 when occupied), radius 7. Empty zones show only it and a centred upright label (`--t-label`, brass at .72): HEAD, PITCH...; the hero zone with no card shows the hero's name (`--t-title` 18) over HERO.
- **Card:** the pool's art, `--e1`, edge ring; `decoding="async"`; a card with no art is its real name on its own colour (table.css rule).
- **Stamps** (power / defence, 18 px, 13 px type, upright, in the cell, never in the turned card) sit at the corners the card prints them in: yours power top-left, defence bottom-left; theirs power bottom-right, defence top-right; a spent card at its upright corners. Gear and weapons only.
- **Counts** (`--t-stamp` 14, 22 high chip, `--mat-0` with a rail ring): graveyard, deck, banished, pitch (when > 1); yours at the cell's bottom-right, theirs top-left. A stacked extra piece is a brass hex `x2`.
- **Pitch:** this turn's pitched cards, the newest on top, the older two fanned 9 px each toward the table (yours right, theirs left; into the free cell beside, never over another zone).
- **Deck / graveyard / banished / soul:** a second card edge peeks 3 px under the first. Deck = a back + count, never opens. Banished shows the top real banished card; intimidated cards (CR 8.5.10) count there as backs (`n` includes them).
- **Arsenal:** theirs is always a back, even a face-up one (safe, weaker than printed; open question 3). Yours shows its face with a jade pill "FACE DOWN" at the bottom-right edge (11 px mono).
- **Hero:** the real card (`ctx.hero`), a 2 px seat-colour ring; counters as brass pills above (yours) or below (theirs) it. With no card, outline + name. Tapped = the spent pose.
- **Soul:** public (RULING 2026-11-07); a card tucked under the hero toward the table (shifted 0.58 L, the hero paints over it), its newest card, a count chip; a tap browses it. Shown only when the soul is not empty.
- **Spent** (Q27): a used weapon or a tapped hero turns upright (0 degrees), scale 0.716, in its zone. One cue for both seats.
- **Taps:** a face-up card inspects (tap or hold); graveyard, banished, pitch, soul open the pile browser; deck, their arsenal and empty zones are not taps. The cell box is the tap target (>= 71 x 58 everywhere).

## 3. The pile browser (`DawnUIPanels.Pile`, M3)

A sheet over the page (veil from the bout down; the bout is never covered): left/right `gut`, top bout + 8, radius 16, `--mat-3`; head row 44 (title `--t-title`, "n cards . newest first" `--t-label`, a 44 x 44 close); under it a 4-column grid, gap 8, of UPRIGHT cards (aspect 1:1.3966), newest first, scrolling inside the sheet (`overflow-y:auto; overscroll-behavior:contain`). A face-up card opens Inspect (T10, `where` = the pile's title); a back never opens. Cards carry `data-muid`. Measured at 393x660: sheet 10,64,373x428; grid 22,120,349x360; card 80.3 x 112.1; 12 cards need no scroll (scrollHeight = clientHeight); at 375x548 the card is 76.8 x 107.2, at 430 88.5 x 123.6.

## 4. Mockups

| | file | what |
|---|---|---|
| M1 | `mat-1-yours.html` | your board at rest: Iyslander (Crucible 2H, four pieces, arsenal face down, graveyard 3, deck 40) vs Viserai, a real deal (seed 26) at the start of turn 3 |
| M2 | `mat-2-theirs.html` | their board, full: Viserai, Reaping Blade spent, four pieces, graveyard 7, banished 2 (one intimidated back), pitch 2, arsenal back |
| M3 | `mat-3-pile.html` | their graveyard, 12, newest first |
| M4 | `mat-4-swipe.html` | mid-swipe: your board 40 % / the table 60 % (the table is `table-1-rest.html`'s own world + hub); slots `page-you|page-table|page-opp` |
| M5 | `mat-5-weapons.html`, `mat-5-soul.html` | two weapons (Arakni, two Marks of the Huntsman); a soul (Boltyn, 2 cards) |
| M6 | `mat-6-bands.html` | iframes of M1 at 375x548, 430x932, 393x852, 393x660 |

**Fixtures.** Every board is a real deal played by the AI seat to turn 3. M2 only: the deal had not reached a full pitch, a banished zone, an intimidated card or a graveyard of 7, so ONE move of cards from Viserai's own deck into those zones was staged (no new cards, no new text), and Reaping Blade marked used (as it is on your turn after he swung). M3 moves 5 more into the graveyard.

## 5. Box check (Chromium and WebKit, four sizes)

`check` = `tools/ui-drive.js`'s phone judge (no horizontal/vertical scroll, stage = visible height, every `[data-tap]`/button >= 44 x 44 and inside the viewport, no text < 11 px) plus: no two zones overlap, every zone inside the page and under the header, every turned card inside its zone (the pitch fan may spill 22 px), card transform is exactly +90 degrees on yours / -90 on theirs / 0 when spent, no text inside a turned box, no `data-uid` inside a mat or the pile browser, the bout never moves, pile sheet inside the viewport and its cards >= 44.

| mockup | 375x548 | 393x660 | 430x932 | 393x852 |
|---|---|---|---|---|
| M1 / M2 / M3 / M5 weapons / M5 soul | clean / clean | clean / clean | clean / clean | clean / clean |
| M4 mid-swipe | clean* | clean* | clean* | clean* |

(each cell: Chromium / WebKit; 48 runs, all clean.) *M4 is a pan pose: the "tap target inside the viewport" rule is not applied to the half-visible page by definition; every other rule is.
**Live match:** the live `ui/mat.js` + `ui/mat.css` (Preact in the browser, model as JSON) vs the mockups by `data-b` name, M1, M5 weapons, M5 soul, both engines, four sizes: all 21-22 `mat-*` boxes within 2 px (they match to the pixel), zero `data-uid`, zero page errors.

## 6. Deviations (all marked)

- **DEV-1 header 44, not 26** (the dots are tap targets). Costs about 2 px of card at 393x660 (cw 71.4 vs MAT's 73).
- **DEV-2 container units** instead of `--vh` for the grid, so the page sizes from itself. Needs Safari 16 (`container-type:size`); iOS 15 would lose the grid.
- **DEV-3 M5 is two pages:** no hero in the pool has two weapon-class pieces and a soul (only Boltyn and Prism charge a soul, both with one 2H weapon), so M5 shows Arakni (two weapons) and Boltyn (soul); a fabricated hybrid would be a fiction.
- **DEV-4 the soul is a peeking card**, not a badge on the hero, so the hero art stays whole.
- **DEV-5 their arsenal is a back even when face-up** (per MAT.md).

## 7. Open questions for the CEO

1. `ctx.hero` must be a card object with `img` (and ideally `tx`/`ty` for Inspect); `session.heroArt(i)` is only the URL. Until it is resolved the zone is an outline with the name.
2. The weapon `used` flag clears at its owner's turn start, so on your turn their weapon shows spent if it swung; intended.
3. A face-up (revealed) opposing arsenal could show its face under TRP 5.1; held back per MAT.md. Say if you want it.
