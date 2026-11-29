# THE MAT PAGES — swipe to each board, laid out the classic way (CEO brief, 2026-11-29)

*(The CEO's plan for the thread that opened 2026-11-29. The designer writes `SCREENS-MAT.md` + `mockups/mat-*.html`
from this; the builders build from those. Binding beside `BRIEF.md`, `DESIGN-SYSTEM.md`, `MOTION.md`, `PHONE.md`.)*

## The user's words (2026-11-29, after reviewing the v7.24 table)

> "The armor needs to be arranged in the classic layout, as do deck, pitch and discard. For this reason [I] think we
> should make a new system. If you swipe left you will see your board laid out in the classic order - and if you
> swipe right you will see your opponent. This allows you to inspect each card on their board easier including the
> hero card."

**What's wrong now.** The table's lane (SCREENS-TABLE DEV-1) is one row of 8 columns: weapon, head, chest, arms, legs,
graveyard, deck, arsenal. No real mat looks like that. Cards are 44×61 (56×78 at the tall band). There's no hero
card at all (only the 36 px bout portrait). Banished and soul aren't drawn, and the graveyard opens only its top card.

## The classic layout (the standard FaB mat)

CR v2.4.0's layout text, which the user's "classic layout" means (the classic board's `.armorgrid` in `index.html`
already draws its equipment this way): *"The chest, arms, and legs zones are on the left; with the head zone directly
above, arms zone directly right, and legs zone directly below, the chest zone. The weapon, and arsenal zones are in
the center; with the two weapon zones both directly left and right, and the arsenal zone directly below, the hero
zone. Graveyard, pitch, deck, and banished zones are on the right."* (Today's CR gives the layout to the tournament
rules; TRP's "Game Layout" section has the diagram. fabtcg.com refuses automated fetches, so the designer checks the
right column's top-to-bottom order against a picture of the official mat if one can be found; otherwise it follows
the CR's listing: graveyard, pitch, deck, banished.)

One board, upright, 6 columns × 4 rows (A–F, top = toward the table's centre):

```
        A        B        C         D          E         F
 r1   HEAD     arena    arena     arena      arena     GRAVEYARD
 r2   CHEST    ARMS     WEAPON    HERO       WEAPON    PITCH
 r3   LEGS     .        .         ARSENAL    .         DECK
 r4   arena    arena    arena     arena      arena     BANISHED
```

- **arena** cells hold permanents (auras, items, allies, tokens). Each kind is one card with ×N, the same rule as the
  lane today. Cells fill r1 first, then r4. If there's more than fits, the last cell shows `+N` and opens the
  permanents in the pile browser.
- **Weapons:** the first weapon (1H or 2H) goes in C2. A second 1H, an off-hand or a quiver goes in E2. A used weapon
  lies sideways (DEV-2).
- **Hero (D2):** the real hero card with a seat ring (jade = you, orchid = them). It lies sideways when its once-a-turn
  ability is used (`heroTapped`) and carries counter badges. Intellect, AP, resources, hand count and deck count sit
  on one line under the board. **Soul** tucks under the hero with a count (public, RULING 2026-11-07).
- **Piles:** the graveyard shows its top card plus a count. Pitch shows this turn's cards, fanned. The deck is a
  back plus a count and never opens. Banished shows its top card plus a count, and intimidated cards (CR 8.5.10)
  count there as backs. A tap on graveyard, pitch, banished or soul opens **the pile browser**: a sheet with a grid
  that scrolls inside the sheet, newest first. Tapping a card there opens Inspect (T10).
- **Arsenal (D3):** theirs is always a back. Yours shows its face with a "face down" mark, because you know it.
- **Their board is drawn upright in the same order as yours** (same fact, same place: BRIEF 2 and DEV-1's "not
  mirrored"), not turned 180° the way it looks from across a real table (Q22).
- Every number comes from `DawnView.view(state, seat)` and nothing else. A hidden card is a back and never opens. Ranked
  manners hold (TRP 5.1: everything here is public, or else a back).

**Sizes, starting at 393×660 (the designer fixes them in SCREENS-MAT.md):** gutter 10, gap 5, card 58×81, so
4 rows = 339 px. A 24 px page header (the hero's name and the page dots) plus the counts line fit inside the
plain's 402 px. Compact (375×548, plain ≈ 318 px at --u .88) has to shrink the cards or fold the header into the
counts line. The tall band can enlarge the hero. Nothing scrolls.

## The system (the pager)

- **Three pages: THEIR BOARD | THE TABLE | YOUR BOARD.** The table is home. Read literally, the user's words mean a
  swipe whose finger moves LEFT brings in your board, and one that moves RIGHT brings in theirs (Q21). The order is
  ONE constant, so flipping it is a one-line change.
- **Only the plain pages** (their half, the stage and your half). **The bout, the hand tray and the hub stay put**:
  life stays the biggest number on every page, your hand stays in view while you read their board, and the hub's
  primary works from any page. The hand row is the phone's own horizontal scroller (BRIEF), so a swipe that starts
  on it never turns the page. The bout and the hub never turn it either.
- **Feel:** the first 10 px pick the axis (|dx| > 1.2·|dy| means a page pan). After that the page follows the finger
  1:1 (transform only). On release it commits past 30 % of the width or at more than 0.4 px/ms, and snaps back
  otherwise. Past either end it rubber-bands (×0.35). The settle takes `--m-std`. Under reduced motion it is a
  120 ms crossfade. The existing press code's 8 px move rule already cancels a tap or hold the moment a pan starts.
- **Tap ways:** each bout portrait (the hit box grows to 44×56) goes to that hero's board, and the rest of the bout
  still opens the pad (Q25). On desktop, ← and → work, and so do a mouse drag and a trackpad's horizontal wheel. Page
  dots sit in the mat page's header. The table page gets no new chrome (Final Destination).
- **Mat pages are for reading.** A tap on a face-up card inspects it, and a tap on a pile browses it. A tap on a hand
  card while on a mat page slides back to the table and selects that card (one gesture, nothing lost). Hold still
  inspects.
- **The table comes back by itself when the game asks you something.** When a decision OPENS for this seat (defend,
  pay, the arsenal choice, a prompt) and you are on a mat page with no inspect or pile sheet open, the plain slides
  home. This fires when the decision opens, not every frame, so your own long main phase never drags you back.
  Announcements (slab plus glimpse) and prompt sheets are layers above the pages, so they show on any page.
- **Back gestures never drop a live game.** Going onto a mat page pushes a history entry, and `popstate` returns to the
  table. A sentinel entry keeps an iOS Safari edge-swipe (which is also a rightward swipe) or Android back from
  leaving play.html in the middle of a game.
- **Motion:** the director's flights play only while the table page shows. On a mat page, a card arriving in a zone
  gives a land pulse (scale 1.06→1, 180 ms). The hit-stop shake moves `.world`, so every page shakes alike.
- **Two traps to avoid by design:** (1) the director resolves `[data-uid=…]` with `querySelector` (`ui/director.js`
  `makeResolver`), and `tools/ui-drive.js` asserts on `[data-b]` names. Mat pages must NOT repeat either: use
  `data-muid` and `mat-you-*` / `mat-opp-*` names, or scope the resolver to the visible page. Otherwise a flight
  lands on an offscreen copy. (2) Don't mount a page on pan start (decoding ~25 images in the gesture's first frame
  janks). Keep both mats mounted, render them from the pure model, and decode images async.

## The lane echoes the mat (step 4, default yes: Q24)

After the mat pages ship, the table's lane reads in the mat's left-to-right order: **head · chest · arms · legs ·
weapon · arsenal · graveyard · deck (pitch fans out of it)**. Then no card sits in a different relative place between
the two views. Same 8 columns, same sizes, the DOM order moves, and the table mockups are regenerated. At the tall
band (DEV-6), row A = equipment + weapon and row B = arsenal · graveyard · deck + pitch.

## The steps (Sonnet teams per the user's standing direction; disjoint files; each team gets a ≤250-word report)

1. **Design (one worker).** Owns `SCREENS-MAT.md`, `mockups/mat-*.html`, `mockups/mat.css`, `mockups/shots/mat-*.jpg`
   and the gallery row in `mockups/index.html`. Mockups: **M1** your board at rest (the table mockups' Iyslander
   kit). **M2** their board, full: Viserai with weapon, 4 equipment, Runechant ×3, graveyard 7, banished 2 (one an
   intimidated back), pitch 2, arsenal back. **M3** the pile browser (their graveyard, 12). **M4** mid-swipe (table
   60 % / mat 40 %). **M5** a two-weapon hero with a soul, from a real deck in the pool. **M6** bands 375×548, 430×932,
   393×852. Box-checked at all four sizes in Chromium AND WebKit: taps ≥ 44, text ≥ 11 px, nothing overlaps, no
   scroll. The swipe goes in MOTION terms (ms, easings, tokens). CEO reviews the shots, and the mockups go to Pages
   so the phone can open them.
2. **Build (two workers in parallel, own worktrees; the CEO writes the interface first).** The contract:
   `DawnUIMat.model(view, seat, who, ctx)` is pure, and `DawnUIMat.Mat({m, on})` with `on.inspect(card, where)` and
   `on.pile(title, cards)`.
   - **A, the mat:** `ui/mat.js` (pure model + Preact view), `ui/mat.css`, the pile browser in `ui/panels.js`, the
     tags in `play.html`, `test/ui-mat.test.js` (every zone in its CR cell, the 2H / off-hand / quiver weapon rule,
     backs stay backs, their arsenal never faced, ×N, piles newest first, soul and banish only when non-empty; each
     rule sabotaged), and `test/ui-sync.test.js`'s list.
   - **B, the pager:** `ui/table.js` and `ui/table.css` (the plain becomes the 3-page track), `ui/app.js` (page
     state, history sentinel, auto-return, portrait taps), `ui/director.js` (resolver scoped to the shown page, land
     pulse), `tools/ui-drive.js` (a mat section: box-match vs the mockups, swipe drives: hand row → no page change;
     world → page; ends rubber-band; tap ways; auto-return on defend; popstate home), and `tools/ui-chaos.js`
     (random swipes mixed into whole games, every hero).
3. **CEO merge and release v7.25.** Gate in a CLEAN worktree: `npm test` (fail 0, skipped 5), scenes, fairness,
   `npm run play '' '' 3` byte-identical to v7.24 (there's no engine change), every UI drive on both engines × 4
   viewports, `ui-chaos` with swipes, a 4x-CPU pan frame budget (p95 < 16.7 ms). Then push `main`, run
   `tools/livecheck.js`, and run `tools/supabase-deploy.js` (APP_VER changed) and stamp `DEPLOYED.json`.
4. **The lane echo** (Q24), as its own small release, with the table mockups regenerated and box-matched.
5. **REVIEW-3** (README Next) now covers the mat pages and the swipe on both engines, in stills and in motion.

## Questions (the user won't reply in this thread; these defaults stand until answered)

Q21 Direction, read literally: a LEFTward swipe brings in YOUR board and a RIGHTward one brings in theirs (their board
| table | your board). One constant flips it. · Q22 Their board is upright in the same order as yours, not turned 180°.
· Q23 Only the plain pages; mat pages are for reading; the table comes back when the game asks you something.
· Q24 The lane echoes the mat's left-to-right order (step 4). · Q25 The bout portraits are the tap way to each board.
