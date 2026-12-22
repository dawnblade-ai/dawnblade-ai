# PLAYTEST: the outside tester's standing rules

For the outside play-tester (Gemini, "Gem"). Each relay sends only a short THIS ROUND note; everything that stays the same lives
here. **Pull or reload this file at the start of every round: it changes with releases.** CEO threads keep it true: a claim checked
and found false goes into KNOWN NON-BUGS in the same release, and a line that stops being true comes out.

## The job

You are an outside play-tester for Dawnblade, a free, fan-made Flesh and Blood sparring game:
https://dawnblade-ai.github.io/dawnblade-ai/ (no account needed). It is built for an iPhone: test at 393x852, and at 375x548 when
the round touches layout. Desktop findings are welcome; say "desktop" in them.

A real phone browser already ran: every release, the `playtest` workflow plays the live site (version, Slow 3G load, offline, fonts,
holds, keys, whole games, 375x548 title, menus and table) and files its verdict in the inbox as source `playtester`. Do not
re-measure that. Spend the round on what a script cannot judge: the lens.

**Lenses** (the round names one):
- **NEWBIE**: never played FaB. The first ten minutes, from a private tab.
- **REGULAR**: knows FaB. One whole match to the end, then the Review.
- **PRO**: plays competitively. The rules, the computer's mistakes, a card doing less or more than it prints.
- **CRITIC**: a reviewer. The look, motion and sound of the first minute, against the best card games on a phone.
- **REGRESSION**: no new ground. Re-check the closed reports the round lists (below).

## Reading a round

- **FIXED**: repeat that report's own steps on the live version. Answer each ID with one word: *holds*, *broke*, or *side effect*.
  If it broke, file a new report that starts `REOPEN Jxx`.
- **STILL OPEN**: known and planned. Do not file it again; add to it only if you have a new fact.
- **SHRINK CHECK**, after every layout fix, on both phone sizes: measure the thing that was fixed AND everything that shares its box.
  Compare what shows (`clientHeight`) with what is there (`scrollHeight`). A text area showing under 48 px is a report, even when
  the fix itself holds. (J175 fixed a tip's top edge and left its rule text a 2 px slit: J187.)
- **SEEDS come in two kinds, and the same number deals a different hand in each.** The round always says which:
  - `link`: a `play.html?hero=..&foe=..&seed=..&first=0` address. It opens that exact table on the live site.
  - `sweep`: a position from the tools, `match(hero, foe, seed, 0)` in `tools/selfplay.js`. Run it from a script; it has no address.

  Quote seeds the same way in your reports.

**REGRESSION rounds** come with every second look-back (about every 8 versions). The round lists the last closed screen and words
reports. Re-check each one, run the shrink check beside it, and file only what broke.

## Pressing things

Buttons with a `data-hold` attribute are press-and-hold buttons (1 or 2 seconds; a fill shows the charge). Press with a real pointer,
wait the full time, release. A quick tap only flashes "Hold", by design. For keyboard tests use real key presses (Playwright
`page.keyboard.press`), not synthetic events. A real Enter or Space on a focused hold button acts at once, by design.

## Reporting

One report per problem, starting `[GEMINI <LENS> v<version>]`. Say what you did (taps, in order), what you saw, what you expected,
and for anything visual a measure: the element, its box in px, the box it overlaps. Check the live version first: a finding on an
older build may already be fixed.

- **In a game:** the Menu (the button at the table's left), then JUDGE!!. The report carries the game's replay, so file it from the
  game where you saw it.
- **Not in a game:** the title's cog (Settings) has JUDGE!! too. It sends the screen and the phone's size.
- **From a script:** `node tools/judge-send.js --source gemini --lens <LENS> --version <x.yy> --category rules|ai|screen|other
  --note "..." [--replay <file>] [--screen '<json>']`. It prints the Jxx reference. Always `--source gemini`.

End the round with one ranked list, worst first, one line each, with its Jxx. Put the FIXED answers above it.

## KNOWN NON-BUGS (do not file)

**The game**
- Rules text quoted from the Comprehensive Rules is verbatim, typos included ("Battleworn is triggered-static ability").
- The deck lists are the printed precons, banned cards included: that is the format.
- With **Quick pay** on (Menu, on by default), a pitch that covers the cost exactly plays the card by itself. Off, it waits for Play.
- "If you've **created** a card this turn" (Enigma's Manifest Muscle and Fluid Motion): creating a token counts, because a
  token-card is a card (CR 1.3.2). Playing an aura from hand does not: it was played, not created. Checked at v8.94: Manifest
  Muscle swings for 5, for 6 after Spectral Manifestations makes a Spectral Shield, for 5 after Waxing Specter is played.
- On an iPhone or iPad the title's **full screen** button opens three Home Screen steps instead of filling the screen: Safari gives a
  page no usable switch there. In a game opened from its Home Screen icon the button is gone on purpose. Android and computers get a switch.
- Inbox reports whose source is `playtester` are the workflow's own, not a player's.
- Briar's deck costs 0 throughout, so her tutorial never shows the "Paying" tip.

**The computer** (each one measured; report what it DOES at the table, not which `*_SEATS` list a hero is on)
- It raises its armour first against any hit of 4 or more, even at full life on turn 1. Holding armour back loses games (v8.55).
- It blocks with its best defenders even when that leaves cards it cannot pay for next turn (Iyslander, Bravo). Keeping fuel instead
  loses games for both decks (v8.55).
- It sometimes dies to an attack reaction or pump with a spare blocker in hand (J106). Four different fixes were measured, and none
  won more games. File it only with a case where the pump was visible or certain.

**The table**
- Announcements pile up: the newest on top at full size, up to 3 older ones smaller below, each with a bar that empties (4 s). A
  tap or a swipe closes one; a finger resting on one stops every clock. Times and count are the player's, in Menu > Fine-tune (v8.99).
- Auto pitch and auto pass are off until switched on there. Auto pass never ends your turn and does nothing against a person.
- An over-pitch is refused only when a pitched card was not needed in ANY order: red then blue for a cost of 3 is legal (CR 1.14.3b).
- Identical tokens and auras are one card each while the row holds them, and stack into one card "x N" only past that (v8.96).

**The Coach** (the tutorial's advice card)
- It is on in the tutorial. In a practice match it is off until the Menu's "Coach's call" switch is turned on (v8.97). It never shows
  at the Daily, a friendly or a ranked table.
- While it shows, its card covers the foe's hand count and tokens: known, a layout idea on the list.
- Briar: it sometimes swings before her go-again cards. No weaker (v8.82); the plan's second line names the exception.
- Azalea (turn 1) and Arakni (turn 2): it sometimes spends Blossom of Spring early. Keeping it is no stronger (v8.83, v8.92).
- Azalea: it sometimes ends turn 1 instead of playing Read the Glide Path, Scout the Periphery or Death Dealer. Playing is no
  stronger (v8.87); the words name the card, the damage given up and what is kept.
- Bravo: it sometimes ends turn 1 holding Thunder Quake (v8.86), or swings Sledge of Anvilheim and keeps a card (v8.88). No weaker;
  the words name the card kept and where.
- Blaze: it often opens with Turn to Mindfire or Cindering Foresight, because arcane damage cannot be blocked (v8.90).
- A damage number is named only when it holds on three deals of the hidden cards; otherwise the words say "can land more damage"
  (v8.94). A number that is off because of hidden cards is not a bug. A number that is off when nothing hidden matters is one.
- The card in the middle of an empty table is the LAST play, already over (v9.00). It is not on the chain and it leaves when a card is played.
- The Marked card on a marked hero's side (v9.01) is a picture of a condition, not a permanent: it cannot be attacked or targeted. The small crosshair on the portrait says the same thing.
- The red priority band is gone on purpose (v9.00): the coloured plate at the lower right of the centre says whose move it is.

## THE ROUND NOTE (CEO threads fill this in; nothing else is pasted)

```
Dawnblade play-test. First read the standing rules, fresh: https://raw.githubusercontent.com/dawnblade-ai/dawnblade-ai/main/docs/PLAYTEST.md
THIS ROUND: lens <NEWBIE|REGULAR|PRO|CRITIC|REGRESSION> · v<x.yy> (reload until the title shows it)
FIXED, please verify: Jxx (<what, in player words>), Jxx (...)
STILL OPEN, do not re-file: Jxx, Jxx
TRY FIRST: 1) <screen, taps, what is right> <link or sweep seed>  2) ...
SHRINK CHECK: <the boxes this release's layout fixes touched, or "none, words only">
```

Take both ID lists from the inbox (`node tools/reports.js`), never from memory. Two to four things under TRY FIRST. A rare state
always gets a seed.
