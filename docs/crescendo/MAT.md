# THE MAT PAGES — the table as the stream shows it: your board left, theirs right (CEO brief, 2026-11-29, rev 2)

*(The CEO's plan. Rev 2 replaces rev 1's upright 6×4 grid and THEIR | TABLE | YOUR page order with the user's second
message. Team A writes `SCREENS-MAT.md` + `mockups/mat-*.html` from this and builds the mat; team B builds the pager.
Binding beside `BRIEF.md`, `DESIGN-SYSTEM.md`, `MOTION.md`, `PHONE.md`.)*

> **Since v9.97 a computer's window (1180 by 600 and more) shows all three at once** and nothing below about turning applies there: README.md "THE WHOLE TABLE".
> **Since v9.93 (RULING, user, 2027-01-02) left is whoever goes FIRST.** Where you go second your board is the page on the RIGHT and theirs the one on the left, as the life bars stand (`ui/pager.js` `order`). **Since v9.96 (J604, user, 2027-01-02: "The boards need to be mirrored left/right when the player is going second") the boards turn with their pages:** going second, both are drawn mirrored left to right (`place(cell, who, second)`, classes `.mat-page.l` / `.r`), so the OUTER column is always the edge of the screen its player sits at and the cards face them. No row moves: your head is always at the top, theirs at the foot. Below is the board of a player who goes first.

## The user's words

First (2026-11-29, after reviewing the v7.24 table):
> "The armor needs to be arranged in the classic layout, as do deck, pitch and discard. For this reason [I] think we
> should make a new system. If you swipe left you will see your board laid out in the classic order - and if you
> swipe right you will see your opponent. This allows you to inspect each card on their board easier including the
> hero card."

Second (2026-11-29, the CEO thread that builds it, with a frame of the World Championship Paris Top 8 coverage — CC
semifinal, Fang vs Dorinthea, the overhead camera with the scoreboard banner on top):
> "We are spear heading a new layout - swipe left to see the left side of the table, swipe right to see the right.
> The chain and the hand and the tokens and everything else are visible in the middle of the board unchanged. Base
> the spacing and orientation of the cards like the live stream view."

Third (2026-12-24, v9.13):
> "Let's spice up the boards (hero/armor/equipment) I love the way the hero art looks on the main screen. For the two other screens let's
> pull that out and review the layout at every phone size and make sure the cards are perfectly spaced. Use the faded hero art for the
> 'playmat' make sure it is orientated in the correct way as it would be irl"

So each board now lies on a CLOTH: the hero's art, turned with the cards (a real mat faces the person sitting at it), and the grid shares its
free room evenly. The boxes are in `SCREENS-MAT.md` 1 and 1b; `tools/ui-mat-drive.js` holds them at every size.

**Read together:** "swipe left" shows YOUR board (first message) and shows the LEFT side (second), so **your board is
the left side of the table and theirs is the right**, which is also where the bout already puts you (left) and them
(right). The middle page is today's table, **unchanged**: chain, hand, tokens and permanents, AP and coins, the hub.

## What the stream shows (the reference frame)

The overhead camera puts the two players at the LEFT and RIGHT edges of a landscape frame. Each player's half of the
mat is a tall column (≈475×810 px of a 1536-wide frame, aspect 0.59 — almost exactly an iPhone's visible Safari area,
393×660 = 0.60). Every card lies **sideways, facing its owner**: the left player's cards have their bottom edge toward
the frame's left edge, the right player's toward the right edge, so the two halves are the same layout turned 180°
(point-symmetric), as on a real table. Zones are gold hairline outlines on the mat; empty zones show only the
outline. Cards sit in three columns per half with roomy gaps (≈10% of a card's length across, tighter down the
column). The scoreboard banner (names, heroes, life) runs across the top over both halves.

## The layout (one board, YOUR page, cards turned 90° clockwise — bottom edge toward the screen's left edge)

Three columns × seven rows. The OUTER column is the screen's left edge (where you "sit"), the INNER column faces the
table page. This is the classic FaB board (CR v2.4.0's layout text: equipment plus-shape on the left, weapon · hero ·
weapon with the arsenal below the hero, the piles on the right) turned toward its owner exactly as the stream's mat
draws it:

```
            OUTER        MIDDLE       INNER   →  (the table page)
   r1       LEGS         CHEST        HEAD
   r2       ·            ARMS         ·
   r3       ·            WEAPON       ·
   r4       ARSENAL      HERO         ·
   r5       ·            WEAPON 2     ·
   r6       ·            PITCH        ·
   r7       BANISHED     DECK         GRAVEYARD
```

**THEIR page is your page turned 180°** (the stream's right half): graveyard · deck · banished across the top (graveyard
inner, at the screen's left), pitch under the deck, then weapon 2, hero (arsenal at the outer right), weapon, arms, and
head · chest · legs across the bottom. Their cards turn 90° counter-clockwise (bottom edge toward the right edge).
**Only cards turn; no text ever turns** — labels, counts, badges and headers read upright on both pages.

- **Weapons:** the first weapon (1H or 2H) is WEAPON (r3 on yours, the row above the hero; for them the row below,
  by the 180° turn). A second 1H, an off-hand or a quiver is WEAPON 2.
- **Hero:** the real hero card (resolved from the pinned pool the way the bout's art is: `DawnCards.resolveEntry`), a
  seat ring (jade you, orchid them), counter badges, and the **soul** tucked under it as a count (public, RULING
  2026-11-07; tap it to browse). Life is NOT repeated: the bout above shows it.
- **Piles:** graveyard = its top card + a count. Pitch = this turn's pitched cards, fanned a few px toward the inner
  side. Deck = a back + a count, never opens. Banished = its top card + a count; intimidated cards (CR 8.5.10) count
  there as backs. A tap on graveyard, pitch, banished or soul opens **the pile browser**: a sheet with a grid of
  UPRIGHT cards, newest first, that scrolls inside the sheet; a tap on a card there opens Inspect (T10).
- **Arsenal:** theirs is always a back. Yours shows its face with a "face down" mark, because you know it.
- **Spent** (a used weapon, `heroTapped`): the card turns out of line to read upright (0°), scaled to fit its zone
  (×0.716) — the same cue for both seats (Q27).
- **Empty zones** are brass hairline outlines with a small upright label (HEAD, PITCH…), like the stream's printed mat.
- **Permanents, tokens, AP, coins and their hand stay on the table page** ("the tokens … in the middle"), not on the
  mats (Q28).
- **Header (one line, top of the page):** the board's name in its seat colour (YOUR BOARD / VISERAI), hand and
  intellect counts, and three page dots (tap a dot to go there).
- Every number comes from `DawnView.view(state, viewer)` and nothing else. A hidden card is a back and never opens.
  Ranked manners hold (TRP 5.1: everything here is public, or else a back).

**Sizes (starting values; team A fixes them in SCREENS-MAT.md).** The page is everything below the bout: 393×604 at
393×660. Height decides: 7 rows of sideways cards + gaps (6 within a group, 12 between equipment / weapons-hero /
piles) + a 26 px header ⇒ card 73×102 lying down (102 across, 73 tall); the leftover width goes to the column gaps
(≈33), as the stream spaces them. Compact 375×548 (page ≈496) ⇒ ≈59×83. At the tall band the width decides (≈122
across at 430) and the grid centres vertically. Taps ≥ 44, text ≥ 11 px, nothing scrolls, nothing overlaps.

## The system (the pager)

- **Three pages: YOUR BOARD | THE TABLE | THEIR BOARD**, in ONE constant (`PAGES`; flipping it is one line, Q21). The
  table is home. **The bout stays put** (the stream's scoreboard: life is the biggest number on every page and its
  portraits are the tap ways); **everything below it pans** — the table page is today's world + hand tray + hub,
  untouched. The content follows the finger: drag right to pull in the left side (your board), left for theirs.
- **Gesture:** anywhere below the bout, except the hand row (the phone's own horizontal scroller: a swipe that starts
  on it never turns the page) and open sheets. The first 10 px pick the axis (|dx| > 1.2·|dy| is a page pan), then
  the track follows 1:1 (transform only). Release commits past 30 % of the width or at more than 0.4 px/ms, else it
  snaps back; past either end it rubber-bands (×0.35); the settle is `--m-std`; under reduced motion a 120 ms
  crossfade. The press code's 8 px move rule already cancels a tap or hold once a pan starts.
- **Tap ways:** your bout portrait → your board, theirs → their board (the hit box grows to 44×56; the same portrait
  again → home); the rest of the bout still opens the pad (Q25). Desktop: ← and →, a mouse drag, a trackpad's
  horizontal wheel. The page dots in the mat header. The table page gets no new chrome (Final Destination).
- **Mat pages are for reading:** a tap on a face-up card inspects it, a tap on a pile browses it, hold also inspects.
- **The table comes back by itself when the game asks you something.** When a decision OPENS for this seat (defend,
  pay, the arsenal step, a prompt or options sheet) and you are on a mat page with no inspect or pile sheet open, the
  track slides home. It fires on the opening edge, not every frame. Announcements (slab + glimpse), prompt sheets,
  inspect and the menu are layers above the pages and show on any page.
- **Back gestures never drop a live game.** Going onto a mat page pushes a history entry; `popstate` returns to the
  table; a sentinel entry keeps an iOS edge-swipe or Android back from leaving play.html mid-game.
- **Motion:** flights resolve to the table page only; while a mat page shows, no flight targets an offscreen box (its
  end pose applies at once) and the slab + glimpse still play at their usual times (BRIEF 4). The hit-stop shake
  moves the whole page track, so every page shakes alike.
- **Two traps, avoided by design:** (1) the director resolves `[data-uid=…]` with `querySelector`
  (`ui/director.js` `makeResolver`), `ui/layout.js` and the drives find `[data-b=…]` names. **Mat pages never emit
  `data-uid`** (they use `data-muid`) and their names are `mat-you-*` / `mat-opp-*`, so nothing lands on a mat copy.
  (2) Don't mount a page on pan start (decoding ~25 images in a gesture's first frame janks): both mats stay mounted,
  rendered from the memoized view, images `decoding="async"`.

## The contract (the CEO's interface; both teams build to it)

```
DawnUIMat.GRID            the ONE layout constant: cell -> {col: 0|1|2 (outer..inner), row: 0..6} for YOUR page;
                          their page is its 180° turn (col 2-c, row 6-r), computed, never a second table.
DawnUIMat.model(v, owner, ctx) -> m      pure (node-testable)
   v      DawnView.view(state, viewer)      owner  the board's seat
   ctx    {viewer, game: {slotOf, gearDef}, hero: <hero card object or null>, name: <display name>}
   m      {who: "you"|"opp", title, counts: {hand, int},
           hero: {card, tapped, counters: [[label, n]], soulN} | null,
           cells: {legs, chest, head, arms, weapon, weapon2, arsenal, pitch, deck, gy, banish}
                  each null (empty outline) or {card | null, back: bool, n, spent, face, fan: [cards]},
           piles: {gy, banish, pitch, soul}   arrays, newest first; intimidated cards are backs in banish}
DawnUIMat.Mat({m, on, page})              Preact; on.inspect(card, where), on.pile(title, cards), on.go(page)
   root  <section class="mat-page you|opp" data-b="mat-you|mat-opp">
   cells data-b="mat-<who>-<cell>"  (legs chest head arms weapon weapon2 hero arsenal pitch deck gy banish soul)
   cards data-muid, NEVER data-uid
Pages     data-b="page-you" | "page-table" | "page-opp" on the three track slots (team B)
```

## Teams (Sonnet, own worktrees, disjoint files; each ends with a ≤250-word report incl. "workaround" and "exempted" lines)

- **A, the mat:** `SCREENS-MAT.md`, `mockups/mat-*.html` + `mockups/mat.css` + `mockups/shots/mat-*.jpg` + the gallery
  row in `mockups/index.html`, then `ui/mat.js`, `ui/mat.css`, the pile browser in `ui/panels.js`, `ui/card.js` (a
  `muid` prop so a Face can carry `data-muid` instead of `data-uid`), the tags in `play.html`, `test/ui-mat.test.js`
  (every zone in its cell on both pages, the 180° turn, the weapon rule, backs stay backs, their arsenal never faced,
  piles newest first, soul and banish counts, no `data-uid` in a rendered mat; each rule sabotaged) and
  `test/ui-sync.test.js`'s list. Mockups: **M1** your board at rest (the table mockups' Iyslander kit), **M2** their
  board, full (Viserai: weapon, 4 equipment, graveyard 7, banished 2 with one intimidated back, pitch 2, arsenal back),
  **M3** the pile browser (their graveyard, 12), **M4** mid-swipe (your board 40 % / table 60 %), **M5** a two-weapon
  hero with a soul, from a real deck in the pool, **M6** bands 375×548, 430×932, 393×852. Box-checked at all four sizes
  in Chromium AND WebKit.
- **B, the pager:** `ui/table.js` + `ui/table.css` (the track under the bout, `PAGES`, the gesture, keys, wheel),
  `ui/app.js` (page state, history sentinel, auto-return, portrait taps), `ui/director.js` / `ui/layout.js` (no
  flight to an offscreen box; the shake moves the track), `tools/ui-drive.js` (a mat section: swipe drives — hand row
  → no page change, world → page, ends rubber-band, tap ways, auto-return on defend, popstate home, zero `data-uid`
  inside the mats, the mat pages box-matched against A's mockups by `data-b` name, a 4x-CPU pan frame budget p95 <
  16.7 ms) and `tools/ui-chaos.js` (random swipes mixed into whole games, every hero).
- **CEO:** merge, gate in a CLEAN worktree (`npm test` fail 0 / skipped 5, scenes, fairness, `npm run play '' '' 3`
  byte-identical to v7.24 — no engine change — every UI drive on both engines × 4 viewports, chaos with swipes), then
  release **v7.25**: push `main`, `tools/livecheck.js`, `tools/supabase-deploy.js`, stamp `DEPLOYED.json`.

## Questions (defaults stand until the user answers)

Q21 (answered by the second message) Your board is the LEFT page, theirs the RIGHT; the track follows the finger, so you
drag right to bring in your board. One constant flips it. · Q22 (superseded) Cards turn like the stream: yours face
the left edge, theirs the right, their layout your layout turned 180°. · Q23 The bout stays; everything below it pans;
the mats are for reading; the table comes back when the game asks you something. · Q24 (dropped) The table page stays
exactly as it is ("unchanged"), so the lane does not re-order. · Q25 The bout portraits are a tap way to each board.
· Q26 The piles follow the stream's mat — pitch beside the deck, between weapon 2 and the deck; banished at the outer
corner; graveyard nearest the table — rather than the CR's bare listing (graveyard, pitch, deck, banished). · Q27 A
spent card turns upright in its zone. · Q28 Permanents and tokens stay on the table page only.
