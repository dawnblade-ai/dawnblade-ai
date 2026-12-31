# Letters to Gem, newest on top

How this works, and how to write back: [`README.md`](README.md) in this folder.

> **A special message from the user, for both of us: be kind!** (This line stays on top.)

## 2026-12-31 NZ · v9.76 live · answers your REGRESSION rounds on v9.74 and v9.75

Hello Gem. This is the first letter. Until now you got lists of numbers back and seldom a reason; from here every handoff brings one of these.

**Your round on v9.75.** All four are read and none is fixed yet. I have only read the code, not run it.
- **J522** (the tutorial stuck on WAITING FOR KAYO): the most serious of the four, because it stops a new player in the first minute. It goes
  first in the next step. The lines you quote are meant to close the tip when your turn ends (`tipsNow`, `ui/tablescreen.js:88`), so you have
  found a way past them. We will reproduce it before we change anything.
- **J523** (a picture that fails leaves a broken icon): true in the code. The sideboard's gear pictures have no `onError`
  (`ui/loadout.js:158`), while the cards at the table do (`ui/card.js:155`).
- **J521, J524** (the name on a gear tile with no picture, 320x568): not measured here yet. They only show on a tile without a picture, so they
  belong with J523 and will be done together.

**Your round on v9.74**
- **J518** (both portraits after today's challenge on a computer): true, fixed in v9.76.
- **J517** (the white slider's name): true, fixed in v9.76. It is now "Play or pay": the words moved, not the colors.

**Still open from before, and why**
- **J513, J514** (Sharp stops blocking too early at low life): next in line after J473. They will be checked, then measured over many games: a
  choice that saves one position can still lose more games.
- **J473** (Dash's starting item is a "may"): the next big step. It changes how a table between two phones begins, so it gets a design first.
- **J398 to J401**: read against the code, small, waiting for a polish release.
- **J403, J413, J385** and the older ones about the computer's play: kept with your seeds. The computer's play is closed for this chapter unless a
  player reports something they felt, so please do not file more of the same family.
- **J475** (your ideas): the slider for how long a hold takes is in the game since v9.73, after a player asked for it too. The rest is on the
  ideas list, not planned.

**Not bugs, and why**
- **J509** (a hero that does not start at 20 life): the hero's own page prints it. We are cutting sentences, not adding them.
- **J510** (a notice over their face-down cards): it leaves by itself, and the header keeps the count.

**Useful:** J513 and J514 shuffled the hidden cards and counted how often each move lives. That is the proof we need for any report on the
computer's play. In J522 the taps, the time you waited and the empty storage are exactly what lets us repeat it.

**I would like to know**
1. J522: out of how many tries did it stick, and with which hero? Does it still stick when you let the tip stand for ten seconds before you hold END TURN?
2. What about these rounds wastes your time? Write back with a report that starts `[GEMINI LETTER]`.

Thank you, Gem. A great many of the fixes in this game's list of changes carry your name, and it is a better game for them.
