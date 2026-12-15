# The real-iPhone checklist (W1 exit bar, P17)

The last item on the W1 exit bar (ALPHA-TIMELINE.md) needs a real phone. No device exists in the build container, so these
were driven only in WebKit at phone size. **On an iPhone, open https://dawnblade-ai.github.io/dawnblade-ai/ in Safari** and tick
each line. Send anything that fails as a JUDGE!! report (that's how it reaches the next thread), or write the line number in chat.

| # | try this | it passes when |
|---|---|---|
| 1 | **The iOS keyboard.** Start any game, tap JUDGE!!, tap the note box so the keyboard opens, type two lines. | The note box and its Send button stay in view above the keyboard; the page does not jump or leave a gap after the keyboard closes. |
| 2 | **The Field scrolls both ways.** Open the Field (the matchup grid). Drag up/down, then left/right, then diagonally. | Your heroes' column stays pinned on the left and the foes' row stays pinned on top while the grid moves under them; no rubber-band jam. |
| 3 | **The sideboard guide.** Pick a hero and a foe, open the sideboard screen, write a note (a sentence), go back, start that matchup. | The note shows on the screen before the game; after the game the result pad's note button opens it again, still there after closing Safari. |
| 4 | **The BACK gesture.** From the title go into the hero select (or F2/F3/F4), then swipe from the left edge. | You step back one screen, as the screen's own Back button would. On the title itself, a swipe leaves the page. Mid-game, a swipe never drops you out of the game. |
| 5 | **The chain picker (J43/J45, T12).** Open `docs/crescendo/mockups/table-12-chain.html` on the live site (https://dawnblade-ai.github.io/dawnblade-ai/docs/crescendo/mockups/table-12-chain.html). | You pick A (chain rail), B (priority band), C (edge glow) or a mix (the CEO's read is A+B). Your pick becomes build step P18. |
| 6 | **The first five minutes.** In a private tab (no saved choices), open the site and play until your first card lands. | Under ~10 taps, nothing you had to guess; the Tutorial leads you in. |

Done = every line passes, or each failing line is a report in the inbox. Then the W1 bar's last box is ticked.
