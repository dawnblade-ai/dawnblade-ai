# SCREENS-MAT — the mat pages, box for box (CRESCENDO, team A, 2026-11-29)

Binds with `MAT.md` (the plan, rev 2), `DESIGN-SYSTEM.md`, `tokens.css`, `SCREENS-TABLE.md`. Mockups: `mockups/mat-1..6*.html`, one sheet `mockups/mat.css`, which imports the shipped `ui/mat.css` (v9.13). Shots: `mockups/shots/mat-*.jpg` (2x). **The mockups are the real `DawnUIMat.Mat` rendered to static HTML from real deals of the pinned pool** (`mockups/mat-gen.js`, needs `preact`, `preact-render-to-string`, `htm` on `NODE_PATH`), so a mockup and the live page cannot drift; the live component was box-matched against them anyway (below).

## 0. What the stream shows, in words (not copied)

The overhead camera: two players at the left and right edges of a landscape frame, each half of the printed mat a tall column (aspect about 0.59, an iPhone's visible Safari area). Every card lies on its side facing its owner; the two halves are point-symmetric. Zones are thin gold hairline outlines, empty ones stay empty outlines. Three columns, roomy gaps across, tighter down. The scoreboard banner runs across the top. We keep exactly that: sideways cards, 3 x 7, brass hairlines, point symmetry, the bout as the banner.

## 1. The page and its boxes (v9.13)

A page is everything under the bout: W x (vh - bout). On it lies the CLOTH, the playmat, `edge` in from every side (and above the home bar); on the cloth a header of 44, then the grid. Container units (`cqw`/`cqh`) read the page itself, so it is exact wherever the pager puts it.

```
edge = 5 (3 at the compact band)      gr = 8 (7 compact), gc = 10: the least gap down, across
mh  = page height - edge - max(edge, safe area)          mw = min( page width - 2 edge , 0.8 mh )     (a wide window keeps the shape of a mat)
cw  = min( (mh - 44 - 8 gr) / 7 , (mw - 4 gc) / 4.1898 )                                               4.1898 = 3 x 1.3966
L   = 1.3966 cw        a cell is L wide x cw tall (the card lying down)
rows, cols   space-evenly: the free room is shared equally, so on each axis every gap is one number and the margin at each end is that number too
```

Measured by `node tools/ui-mat-drive.js` (it prints card, gap down and gap across for 29 sizes; Chromium and WebKit agree). A few:

| size | cell L x cw | gap down | gap across |
|---|---|---|---|
| 320x568 | 79.4 x 56.8 | 8 | 17.9 |
| 360x740 | 103.3 x 74 | 14.5 | 10 |
| 375x548 | 77.8 x 55.7 | 7 | 33.9 |
| 393x660 | 97 x 69.4 | 8 | 23 |
| 393x852 | 114.3 x 81.9 | 21.1 | 10 |
| 440x956 | 130 x 93.1 | 23.8 | 10 |

The card itself is cw x 1.3966 cw, turned 90 degrees about the cell's centre; a spent card is 0.716 x scale, upright, cw tall (fits the cell exactly).

## 1b. The cloth (`.under`: the art `.cart`, the light `.shade`, the stitched `.hem`)

- **The picture** is the one the bout wears (`ctx.art`), in the large printing (546 px across) laid over the small one that is already here. It is a landscape element, mh long and mw high, drawn upright and then turned by `--turn`: 90 degrees on yours, -90 on theirs, the same custom property that turns the cards.
- **The crop** is the card's art window (.84 of its width, .13 to .6 of its height), large enough to cover the mat. **The face** (`FACE`, a share of the card's height, one line per hero) is laid .175 down from the mat's far edge: the middle of the open strip between Head and Graveyard, the one long part of the mat no zone covers.
- **Faded:** opacity .48, .62 on its owner's turn. The shade darkens the header's strip, the foot and the owner's edge; an empty zone is a dark pane with a brass outline.

**Header** (44 high, the dots are 44-pt taps, which is why it is 44 and not MAT.md's 26): left, the board's name (`--t-title` 20/22, uppercase, seat colour jade/orchid, ellipsis past 200) over `HAND n  INT n` (`--t-label` 11, `--ink-2`, numerals `--ink-0`); right, three 44 x 44 dots `you | table | opp` (8 px `--rail` disc; the table's is a rounded square; the current one 10 px in the seat colour with a glow). Names: `mat-<who>-header|title|counts|dots|dot-you|dot-table|dot-opp`.

## 2. The cells

Grid (yours when you go first; theirs is `col 2-c, row 6-r`, computed; going second both take `col 2-c` once more, J604): r1 LEGS CHEST HEAD · r2 . ARMS . · r3 . WEAPON . · r4 ARSENAL HERO . · r5 . WEAPON 2 . · r6 . PITCH . · r7 BANISHED DECK GRAVEYARD (outer .. inner). Every cell is `data-b="mat-<who>-<cell>"` (legs chest head arms weapon weapon2 hero arsenal pitch deck gy banish) plus `mat-<who>-soul`; the root is `mat-you|mat-opp`.

- **Zone outline:** `inset -2px`, 1 px, `rgba(216,162,62,.5)` (brass; .3 when occupied), radius 6, over a dark pane when empty (v9.13). Empty zones show only it and a centred upright label (`--t-label`, brass at .72): HEAD, PITCH...; the hero zone with no card shows the hero's name (`--t-title` 18) over HERO.
- **Card:** the pool's art, `--e1`, edge ring; `decoding="async"`; a card with no art is its real name on its own colour (table.css rule).
- **Stamps** (power / defence, 18 px, 13 px type, upright, in the cell, never in the turned card) sit at the corners the card prints them in: yours power top-left, defence bottom-left; theirs power bottom-right, defence top-right; a spent card at its upright corners. Gear and weapons only.
- **Counts** (`--t-stamp` 14, 22 high chip, `--mat-0` with a rail ring): graveyard, deck, banished, pitch (when > 1); yours at the cell's bottom-right, theirs top-left. A stacked extra piece is a brass hex `x2`.
- **Pitch:** this turn's pitched cards, the newest on top, the older two fanned 9 px each toward the table (yours right, theirs left; into the free cell beside, never over another zone).
- **Deck / graveyard / banished / soul:** a second card edge peeks 3 px under the first. Deck = a back + count, never opens. Banished shows the top real banished card; intimidated cards (CR 8.5.10) count there as backs (`n` includes them).
- **Arsenal:** theirs is always a back, even a face-up one (safe, weaker than printed; open question 3). Yours shows its face with a jade pill "FACE DOWN" standing just above it (11 px mono; v9.13, it used to cover the card's numbers).
- **Hero:** the real card (`ctx.hero`), a 2 px seat-colour ring; counters as brass pills in a column at the edge that faces the table (v9.13), where a sideways card prints no number. With no card, outline + name. Tapped = the spent pose.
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
