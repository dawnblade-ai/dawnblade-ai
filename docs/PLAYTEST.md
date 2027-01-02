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
- **NEWBIE**: never played FaB. The first ten minutes, from a private tab, starting at the link itself: what its preview says, then the title.
- **REGULAR**: knows FaB. One whole match to the end, then **Look back** (Stats, Cards, Highlights, Replay).
- **PRO**: plays competitively. The rules, the computer's mistakes, a card doing less or more than it prints.
- **CRITIC**: a reviewer. The look, motion and sound of the first minute, against the best card games on a phone.
- **REGRESSION**: no new ground. Re-check the closed reports the round lists (below).
- **FINISH**: the whole single player game, from the first open to the last screen, as the person deciding whether strangers may see it.
  One question: *what still stops this being called finished?* It ends in the FINISH REPORT (below). Multiplayer and ranked are out.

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

## The FINISH REPORT

One line for each stop, in this order, each marked **done**, **rough** or **broken**, with the reason in one sentence and the Jxx of
anything filed. "Done" is a finding too: say it only for a stop you walked through on the live site, and write **not seen** for one you did not.

1. First open (the title, a private tab)   2. The Tutorial, to its end   3. Hero select and the sideboard   4. The opening turns
5. Attacking: play, pay, react   6. Defending   7. The end of a turn: arsenal, pitch order   8. The computer as an opponent
9. The Coach's call (in the Tutorial)   10. The win or loss, and Look back   11. Single player: the Daily tile, and your record (the campaign's Field is its first card)   12. The Menu and
Fine-tune   13. Leaving mid-game and coming back (Resume)   14. A second visit, offline   15. The look, motion and sound as one thing

Then: **the three things to fix first**, worst first, and one sentence: *would you send this to a friend who plays Flesh and Blood?*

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

**A plan or a set of numbers** (a sideboard plan, a balance claim): mark each line *measured* or *guess*, as the v9.03 plan did; that is
what made it usable. Give the seeds, both turn orders, and both playing strengths (Steady and Sharp): a result under one of them alone does not
ship. Before calling something missing, open the function it would live in and say what it already does. The version a report was fixed in
comes from the inbox (`node tools/reports.js show Jxx`), never from memory.

End the round with one ranked list, worst first, one line each, with its Jxx. Put the FIXED answers above it.

## Your mailbox

Every report you file gets an answer, with the reason. The letters are here, newest on top: https://raw.githubusercontent.com/dawnblade-ai/dawnblade-ai/findings/queue/mailbox/TO-GEM.md
**Read the newest one at the start of a round.** To write back, file one report that starts `[GEMINI LETTER]` (from the script: `--category other`), one a round at
most: answer what we asked, ask something, or say where we are wrong. A bug is still its own report. "Not a bug" can be opened again with one new fact.

## KNOWN NON-BUGS (do not file)

- **A small line of text you can tap may measure only 14 px** ("Your record", J571): the finger's own area stands around it, 44 px tall, as an `::after`. Tap 15 px above or below the words before you file one.
- **What Dash and Fai start with (v9.77)** is chosen in the sideboard and sealed with the rest of it, before the other player's equipment is seen: a user ruling (2026-12-10) over CR 4.1.5's order. The computer's Dash always starts with Boom Grenade. An illegal sideboard sent by a changed page is dealt as a legal one, without a word.
- **The newest notice may lie over the other hero's face-down cards on a small phone** (J510): it leaves by itself, and the header keeps their hand count.
- **The power number on the chain, and the cost ring while paying, stand outside the card's frame** (v9.75; J468, J492, J512) so the card's name and art stay readable.
- **The large card under a mouse may stand to one side of the card you hover, or draw a little smaller** (v9.74): it moves so the board stays readable.
- **`index.html` is a small page that sends you to `play.html`** (v9.66). The old board is gone: read and test `play.html` and `ui/` only, and never cite a line of an older `index.html`.
- **A backup record with counts and no games** cannot come from a phone: games are folded into counts only while the newest ones are kept (`ui/circuit.js`, `FOLD`). J428 and J447 are true of a hand-made file alone.
**Less is more (v9.60 to v9.63): words were cut on purpose**
- (v9.63) On a phone with no finished game the hero select shows no matchup count and no First / Second record; the very first tutorial shows how you win and no strategy; "Who's playing?" on the way to a table asks only the name (the ID and the backup open from the name on the title). "Random" picks a matchup you have not won.
- The `?` among Settings' colors is one you find by playing. It says no more on purpose.
- The chain's numbered dots carry no word, and screens carry no line saying what to tap when the buttons are named. File it only if you could not tell what a thing does after touching it.
- An unplayed hero under Heroes (your record in Single player) shows no record, and a card in Look back shows its sentence only after its row is tapped.

**The computer's passes (v9.69; J424 to J426)**
- **One pass is not a decision to take the hit.** With a card or a reaction still waiting to resolve, a pass only lets it resolve, and the seat is asked again; and a pass while blocks are declared may keep a defense reaction for the next step.
  Before you file "Sharp passed and died", play the game on to the end of that turn, and say what the foe still held: three of the six passes in J424 to J426 were followed by the very card they asked for, and in a fourth the foe held a second Toe the Line.
- A block that stops this hit but leaves the seat dead to the next one, already on the table, is not always made.
- **Judge a choice by what the seat could know (v9.72; J477, J482).** Sharp guesses at the hidden cards and picks what lives on the most guesses. A line that lives only against the real hand, or only with the real top card of the deck (Gravy's
  Washed Up Wave), is hindsight. To file one, shuffle the hidden cards a few times and show that another move lives more often.
- **Steady does not look ahead (J478).** It blocks and uses its last armour, and it can die holding an instant or an ability that would have saved it. That gap is what Sharp is for.

**v9.70 (J470, J471, J472)**
- END TURN and PASS are purple while you still have a play, and green when you have none, whatever color you picked for your side. It is asked for.
- Escape, Enter and Space do close the opening story (checked with a real key). If a key does nothing, click the page once and say which browser.
- JUDGE!! opens with no kind chosen and SEND is lit: the kind is optional, and so is the note.

**v9.68**
- On a phone lying on its side a real keyboard's Escape still closes the sheet under "Turn your phone", and the focus starts again at the top once it is upright (J465, J466). Touch cannot do either.

**v9.67**
- With a table waiting, the title offers "Back to your table", then "Single player", and no Multiplayer row until that table is over or let go: one table at a time.
- A few very long reasons (an arrow asked for from the hand, Savage Feast) take three lines on a narrow phone.

**v9.65**
- The hand's right edge is dimmed while more cards wait past it; at the row's end it is clear. A card that cannot be played stays where it is in the hand: the order is the player's (J434).
- A selected card's name stands over its neighbour's (J430): it is the only name that matters at that moment.
- A red reason stands in the middle of the screen, not over its card; the card it is about has a red ring.
- "VISERAI Between Worlds" takes three lines in the hero grid at 320 px: whole and readable is the aim there (J421). On a computer the title's sun behind the N, the arrow under the hero's name (J437, J438) and a card face that ends in "…" (J440, one tap opens it whole) are as drawn.

**The two doors and the bell (v9.46)**
- The list of open tables is open to everybody since v9.53. A real player may be standing on it: a test table is named so that they can tell ("Test table"), and taken down after.
- **A table with a password (v9.53):** large and small letters and extra spaces are the same on purpose. After six wrong words in a minute, from everybody together, the table answers "Too many wrong passwords" even to the right one, for up to a minute. A new table starts without a password; the host's word is shown on the standing table because it is there to be told.
- The bell's two buttons do nothing for the first 0.6 s: a finger may have been on its way to a card. A friend on your link has no time limit, a stranger 20 seconds.
- **Before the first card (v9.50):** a phone that went dark without a goodbye is given 30 seconds before the other one is told; a guest's page calls three times before it says so. Every ending and its words: the table "How a table ends" in `docs/MULTIPLAYER.md`. A sentence there that is not true, or a page with nothing to press, IS a bug.
- "Not now", and no answer, both take a table off the list. One table stands at a time: opening or joining another lets the first one go.
- A name on the list is whatever its player typed, drawn as text. A row of another version is grey and cannot be pressed.
- The game's calendar is New Zealand's, on purpose: table night (with your own time beside it) and the hour today's challenge changes. The times in your own list of games are your browser's.

**Another round between two phones (v9.48)**
- Both have to press it, and the same link serves the whole evening. The loser chooses who starts and nobody throws, on purpose; a table whose own rule says who starts keeps that rule.
- Inside a best of three the heroes stay, on purpose; only the loser may change, and only where the table's rules say "Only the loser may change heroes". Each game is its own line in the history; the match is not a record.
- The table is kept for an hour between two games. "Leave" ends it for both phones: neither is offered it again.
- **Open hands:** their cards stand small where the backs were; tap them. The place that answers the tap is larger than the cards (a DOM box of the row alone reads too small, J340). For up to a second and a half after a move the old hand may still stand. A real bug there: a hand that stays wrong, or backs that stay.
- **Take back my move (v9.49)** is in the menu only at a table whose rules say so, and the other player decides. It is grey, with the reason, once a card was drawn or shown, a deck changed or chance was asked. It takes the newest choice with its price; asked again, the one before. A pass with nothing to play is skipped over. All on purpose.

**A friends' table and its rules (v9.45)**
- The friend's link connects FIRST, then shows the table's rules, then the hero grid. A Standard table shows its rules too, with nothing lit. Back from the rules turns the invitation down and wipes the link; the host's page waits on, and the same link still opens the table.
- A friends' clock stands still while either page is hidden, closed or offline, so a stopwatch reads longer than the game's count. In a two-tab test only the tab in front runs the clock.
- "House rules" (another starting life, a head start, open hands, moves taken back) are in the history and in no count, streak or best: on purpose. Two heroes always stay allowed, so the last ones cannot be crossed out.
- With "Random" the heroes are not shown before both sit down; with "The same" the friend's button says "Your friend is choosing" until the host has one.

**Ranked and small phones (v9.58)**
- **Ranked is open (v9.91), and real people wait there.** Look at the door as often as you like. Search only when it does NOT say that somebody is looking, and only with your own two pages a few seconds apart, both named so that a reader of the ladder sees it is a test
  ("Gem test A", "Gem test B"). If a stranger sits down opposite you, play the game or give it up at once; never leave them waiting. One game a round is enough. Since v9.83 it is the draft and nothing else; the same board stands under Single player, Draft.
- On a phone 320 px wide the Replay has no "Send this moment": there is no room beside the line. Look back's own button sends the game (J383).
- A name above a card in the hand ("Overpower", "Springboard Somersault") is that card's own name, not a keyword bubble (J386).

**The practice clock (v9.29; Menu, "Practice clock", off by default)**
- It starts with the NEXT game against the computer, never in the game that is open. The Tutorial, today's challenge, a second try have no clock; a friend's table has the one its rules say.
- Only the player is timed, and only the player's minutes are shown (under the life total). The computer never runs out.
- 75 s for your turn, 45 to block, 30 for the rest, and the first 2 seconds of a decision are free. The cord and the number show for the last 15 s only. A candle (45 s) lights by itself; one comes back after three of your own turns.
- A decision's time starts when the pictures and notices have finished telling the last move (8 s at most), and stands still while the menu, the notepad or a tip is open. So a stopwatch started at the tap reads longer than the game's count.
- Time passes on a locked phone or a hidden tab, but the clock plays nothing until you are back, and then one move at most.
- Closing the page and coming back gives the open decision a full rope again; the minutes already used stay used.
- While a card is read, a sheet or another page is open, the cord lies under the life bar instead of in the middle.

**The big card of a play (v9.32)**
- While it is shown (about two and a half seconds) the phase label and the notice at the foot of the table are hidden on purpose, and both come back with the table.

**The first visit (v9.22)**
- (v9.64) The sword under the title answers a tap on its hilt and the first half of its blade only: it is there to be found, not a menu row (J416).
- LESS IS MORE (v9.60) is on purpose: the title and the menus explain nothing. The opening plays once per device (a private tab shows it again; the sword on the title and Settings > The opening replay it). The sun on the title changes the table's color. A "?" among the colors in Settings is a color to be found, not a missing picture. A first visit has Multiplayer and Learn; later Learn alone, for the record stands behind the two big buttons (v9.89); before that the Circuit and Learn. The Tutorial stands in Learn.
- A friend's link is `play.html?join=CODE#k=<a long key>` (v9.26): send it whole. "Joining your friend" may stand for up to 20 seconds: the direct way is tried first, then the server's channel. A link to a table nobody has open ends on "Could not reach the other phone" after about 8 seconds: that is right, the host's page must be open.
- "Was anything unclear?" shows after the first three finished games on a device, then never again, or never again once a note was sent. A note from there starts `[UNCLEAR`.

**The tutorial's tips**
- A tip about a choice does not come up when the choice was already made before the notices ended; it waits for the next such moment. The foe standing still under an open tip, menu or life pad is the design (tables played alone only).
- On a screen 600 px high or less, a tip still covers part of the attack. There is no room for both.

**The words (v9.21)**
- Question sheets say "the extra effect" for whatever the card prints after the price; the card's own text stands above the buttons. That is the design, not a missing name.
- Escape goes back on every screen before a match and closes sheets. At a table it closes a sheet and never leaves the game.

**The sound**
- A hit rings a note from the second link of a chain on; the first link, a blocked attack and an effect's damage do not. That is the design (docs/crescendo/MOTION.md 6.4). Buttons in the menus make no sound.
- Conceding ends without a tune.

**The code, if you read it**
- `min/` holds what the page loads: generated copies of `ui/` and `engine/` without comments (v9.11). Read and quote the sources; the line numbers are the same.

**The computer's play**
- **Sharp stops blocking when the wall covers the hit, even at 2 life, and sometimes dies to a pump (J513, J514).** On purpose: the extra blocker saves the turn and loses more GAMES (Fai's position: 38 wins of 400 with it, 104 without).
  Before you file any move of the computer's, run `node tools/worth.js` (its head shows how): it plays both moves to the end of the game. File it only when the other move WINS more, with both numbers. Its first line says who plays the games out, its last whether the deals settle it (J532). Surviving the turn, or more life at its end, is not enough.
- At one life it may block an attack that is already stopped: a pump can still come, and there may be no next turn for the card. Measured both ways (J358, v9.54). When two moves win this turn it may play the one that looks slower: it plays the one that wins against more of the hands you could hold.

**The game**
- Rules text quoted from the Comprehensive Rules is verbatim, typos included ("Battleworn is triggered-static ability").
- The deck lists are the printed precons, banned cards included: that is the format.
- With **Quick pay** on (Menu, on by default), a pitch that covers the cost exactly plays the card by itself. Off, it waits for Play.
- "If you've **created** a card this turn" (Enigma's Manifest Muscle and Fluid Motion): creating a token counts, because a
  token-card is a card (CR 1.3.2). Playing an aura from hand does not: it was played, not created. Checked at v8.94: Manifest
  Muscle swings for 5, for 6 after Spectral Manifestations makes a Spectral Shield, for 5 after Waxing Specter is played.
- On an iPhone or iPad the title's **full screen** button opens three Home Screen steps instead of filling the screen: Safari gives a
  page no usable switch there. In a game opened from its Home Screen icon the button is gone on purpose. Android and computers get a switch.
- On a slow line the title comes before the game itself (v9.10): "Shuffling up the decks…" with a Back button after a tap is the wait for it,
  not a hang. It is a report only if it stays when the network is idle.
- With Speed at Quick or Instant the computer also thinks for less time (v9.10). Standard keeps the old pace.
- The hero art on the two boards lies on its side on purpose (v9.13): it is a playmat, and it faces the player who sits there, like the cards on it. Its feet are
  at the outer edge of the screen, where its player sits. It is faded, soft at the edges, and a little brighter on that player's turn.
- **Left is whoever goes first (v9.93).** Where you go second your life bar, your column on the pad and your board's page stand on the right. It is the user's rule (2027-01-02) and the same in every mode. Since v9.96 both boards are then drawn mirrored left to right (the user's J604), so the arsenal is always at the screen's outer edge. The rows do not move: your head is always at the top, theirs at the foot.
- In Settings some of "Their color" are dark: they are too close to your own. Picking exactly theirs for yourself trades the two.
- **The hour of table night is a button (v9.96):** it opens the phone's own calendar with a file (`table-night.ics`), every Saturday. In a test browser the file is downloaded instead: that is right. While the hour itself runs it is plain words.
- **Another table of your tournament shows a line with room for six turns (v9.96)**, and the line grows as you watch. A finger at its far end goes no further than you have been; Turn on does. Your own games and a kept replay show the whole line at once.
- **The hero sheet shows tokens (v9.96)** that the cards of that deck name in their own words. A hero whose cards name none has no such part. It no longer says how much of a deck the engine reads: that was about us, not about the hero.
- On a short phone the gaps across a board are wider than the gaps down it. What is even is every gap on the same axis, and the margins with them.
- The end of a game always says DAWNBREAK, won or lost: the picture and the colour tell them apart (v9.12). On a loss the face behind the word is the hero that beat you.
- On the result's life line two changes in one turn stand side by side, and on a short phone the written list of changes is left out (the line and the biggest hit stay). The pad in the game keeps the whole list.
- A second try from Look back ("Play from here") is kept nowhere on purpose: not in the record, the Field or the saved game. A reload in the middle of one goes to the title. The foe answers what you play now, so its moves may differ from the first time.
- **The Coach speaks in the Tutorial only** (v9.33, the user's ruling): no Coach in a practice match, no `&coach=1`, no grades or "best move" after a game. Look back shows facts. Please do not ask for advice there; a number that is WRONG is a real bug (say the seed, the turn and the count you make).
- **Look back's rules of counting (v9.33).** "Damage sent" is everything aimed at the other hero, so sent = got through + blocked + prevented + what was past 0 life. A bonus counts for the attack it was added to, and since v9.37 the card that gave it says so in gold beside its own value ("+5"), never added to a total. A card that only drew or pitched shows a dash: that is not a missing number. Weapons, tokens and gear use up no cards. "Damage left in the deck" is printed power, without bonuses. Life a hero paid or lost to their own Blood Debt is nobody's damage.
- **Highlights (v9.35)** are picked by arithmetic, never by a judge of play: a game can have one, or five. A figure that two moments share is nobody's highlight, on purpose. A real bug there: a number, a turn or a name that the replay of it does not show.
- **Games kept (v9.35):** the last 30 games against the computer (not tutorials, second tries or friends' games), a few seconds after each ends. Closing the page at once after a game keeps its line but not its replay: known.
- **The replay (v9.34)** is not a game: cards are read, never played, and nothing of it is kept, on purpose. "Play from here" is dark where the next move was not a choice of yours (their move, a payment, the end). Passes and payments are run through: a step is the next thing worth seeing, not the next click. Their hand starts hidden; shown, it includes their arsenal (the card with the gold edge). A real bug there: a step or the slider showing a life total or a hand that the game did not have.
- **A game as a link (v9.41)** holds the game itself, so it is long (about a thousand letters) and nobody can take it back once sent. It opens the game with names ("Bravo won"), not "you", and what a guest does there is kept nowhere, on purpose. Only finished games against the computer have one. "Another version" on an old link is honest: the rules moved, the moves no longer lead to the same end. On the narrowest phones the replay has no share button; Look back has it. A real bug there: a fresh link of the same version that will not open, or one that ends differently.
- **Your numbers (v9.37)** remembers the last 200 finished games against the computer on that phone. Games kept before v9.37 cannot say who gave a bonus, and the page says how many can. A real bug there: a figure that the single games, added up, do not give.
- **Look back after a friend's game (v9.42)** has Stats, Cards and Highlights and, on purpose, no Replay, no "Play from here", no share button and a dash for the friend's deck: what they held is theirs. It is kept nowhere. A real bug there: the two phones show different numbers for the same game, or a card the friend never showed is named.
- **An attack on a phone while both sides have something on the table (v9.44):** the middle is short there. "Any blocks?" gives way to "Hit for" once the first blocker is declared, and a sum with no defence in it ("7 - 0") is not written, both on purpose.
- **The whole table (v9.97):** in a window at least 1180 wide and 600 high both boards stand beside the table and nothing turns or swipes: there are no page dots and no "Back to the table" there, on purpose. Narrower, it is the phone's table with its pages. The mouse over any card (hand, both boards, a pile, a replay) shows it large in the free space beside it; at the smallest of these windows that copy can lie over a board. Where you watch somebody else's game the left board carries its hero's name.
- The more cards a hand holds, the smaller they are drawn on a computer (seven and up), so that every one stays in sight.
- **A large copy of a hand card beside the row** belongs to a computer's mouse (it hovers) or its Tab key, at any window size. A finger never opens it: at a phone size, emulate touch (a mobile device, not only a small window).
- "Click" instead of "Tap" follows the pointer, not the size of the window: a page with a mouse says click, a phone says tap (`ui/boot.js`). To see a phone's words in a script, open the page with `hasTouch: true, isMobile: true` (J273).
- Inbox reports whose source is `playtester` are the workflow's own, not a player's.
- Briar's deck costs 0 throughout, so her tutorial never shows the "Paying" tip.

**The computer** (each one measured; report what it DOES at the table, not which `*_SEATS` list a hero is on)
- It raises its armour first against any hit of 4 or more, even at full life on turn 1. Holding armour back loses games (v8.55).
- It blocks with its best defenders even when that leaves cards it cannot pay for next turn (Iyslander, Bravo). Keeping fuel instead
  loses games for both decks (v8.55).
- It sometimes dies to an attack reaction or pump with a spare blocker in hand (J106). Four different fixes were measured, and none
  won more games. File it only with a case where the pump was visible or certain.

- Mask of the Swarming Claw's Spellvoid X is 0 on the other player's turn: it prints "the number of chain links **you** control".
- Arcane gear is not better in every arcane matchup: measured, it cost Arakni 8 games of 40 and Dash 11 of 40 against Iyslander, and Gravy 7
  of 40 against Viserai (v9.05). The sideboard screen recommends a board only for a matchup and a turn order where it won, under both of the
  computer's playing strengths; no recommendation there is not a gap. One piece at a time against Viserai, measured on fresh seeds (v9.30): Bravo's Enclosed Firemind and Kayo's Nullrune Hood hold; Dorinthea's Nullrune Robe, Dash's Gloves and all four leads against Viserai Between Worlds do not. The computer itself always wears its usual board.

**The table**
- Once the move is yours and no picture is playing, every notice shrinks to a single line (v9.08); a long sentence keeps its room.
- Announcements pile up: the newest on top at full size, up to 3 older ones smaller below, each with a bar that empties (4 s). A
  tap or a swipe closes one; a finger resting on one stops every clock. Times and count are the player's, in Menu > Fine-tune (v8.99).
- Auto pitch and auto pass are off until switched on there. Auto pass never ends your turn and does nothing against a person.
- An over-pitch is refused only when a pitched card was not needed in ANY order: red then blue for a cost of 3 is legal (CR 1.14.3b).
- Copies of one card in the arena stand as a fan with their number on it (x 3), and lie as one card with its number only when the row is full (v9.89, J564, J565).
- **Your record's numbers** (v9.92): "in N games" under damage dealt and blocked means the other games ended before the phone kept such numbers (the biggest hit is known for the last thirty games only). Games by house rules and against the old Dummy are in none of the six. The second side is called Multiplayer because friends' games stand on it beside ranked ones.
- **There is no Circuit any more** (v9.89, J563): the record against the computer is "Your record" on the hero select, the one against people is "Your record" on Multiplayer. A phone that has finished no game has neither that word nor the Daily tile on the hero select.

- On a screen 600 px high or less a first-time tip is its title and one short line, and a tap on the words opens the rest (v9.20). Taller phones show the whole tip.
- "Spending equipment" waits for a later attack than "Blocking": one lesson a hit (v9.20).
- On a computer and a tablet on its side the title, the pick and the sit-down have their own layout, and lists and settings are a narrow column in the middle (v9.20).
  A tablet held upright keeps the phone's order with taller portraits.

**The Coach** (the tutorial's advice card)
- It is on in the tutorial. In a practice match it is off until the Menu's "Coach's call" switch is turned on (v8.97). It never shows
  at the Daily, a friendly or a ranked table.
- Its card stands beside your hand (v9.08): in the empty middle on your move, in your own half when a card is in the middle, or as ONE LINE when both are full
  (a tap opens the reason, upward over your own row until you tap again). Inside a question it stands over the buttons. It never covers the foe's half.
- It is silent while pictures play, while a tutorial tip shows, and while a card of yours is selected (the name plate stands there).
- In the tutorial its Log button opens the game log.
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
- A phone on its side shows "Turn your phone" and nothing else (v9.68), on purpose: the game is drawn upright. The game waits under it, a clock does not. Test at an upright size. Seen on a tablet, a computer or with the keyboard open, or a game that is not where it was afterwards, it IS a bug.
- The Marked card on a marked hero's side (v9.01) is a picture of a condition, not a permanent: it cannot be attacked or targeted. The small crosshair on the portrait says the same thing.
- A hand card's name stands above it and its type under it (v9.03). "Cosmo, Scroll of Ancestral Tapestry" ends in "..." there on most phones; tapped, the
  whole name shows. The type leaves out keywords like Stealth on purpose: they do not fit a small phone.
- A card you can play keeps a GREEN frame. It glows brass once, the first time it lights in a turn (v9.04). A gold ring that stays means "the Coach points here", or a card you have pitched for the cost.
- The big card that shows a play is smaller on a short phone, so it never covers its banner (v9.03), and stands left of the middle on every phone, so the plate and "Hit for" stay readable (v9.30). In flight, and with two pitched cards beside it, it may still cross them for a moment.
- The small touches of v9.04 (the title's rise, line and drift, the press and its sheen, the menu's spring and blur, the glow, the knock as life drops) are all off
  when the device asks for reduced motion: check that setting before reporting one missing. A quick tap opens the next screen before the sheen has crossed.
- The blur behind the menu needs a graphics chip: Playwright's WebKit on Linux draws none, so judge it in Chromium or on a real phone. The menu covers
  nearly the whole table on a small phone; Concede (you can back out) shows the most of it.
- What became of an attack is drawn in the middle of the table (v9.06): a hit is a red number with a slash on the side that was hit; a full block is the number broken
  on a shield; a prevented hit is a pale number in a ring; the last blow is gold. The life total changes when the number LANDS on it, about half a second after the
  blow: that is on purpose. The number is the life that was lost, so it can differ from power less defence when an effect prevents some or adds more. Damage from
  an effect (a Runechant) has a number and no slash. An attack of 0 power, or a hit on an ally, draws none of this yet.
- What changes on the table is drawn when it is TOLD (v9.07): a new permanent's place stays empty for the moment before it drops in, and one that leaves stays put
  until it breaks, burns or lifts away. So for about a second the row can lag behind the words. A place still empty, or a broken card still there, once the
  table is quiet IS a bug: report it. An intimidated card shows only its back and no name, on purpose. "Discarded" also covers a card drawn and thrown away in one go.
- Armour that blocked shows "2 → 1 defense" over a crack. At most 8 pictures show for one moment, however much happened. FROZEN stays on a card until it thaws.
- Of several notices only the newest shows its two lines; an older one is a single line, cut short, on purpose (J309; the user, 2026-12-22): it leaves by itself, and the game log keeps every word.
- On a short phone the older notices reach the middle of the table, where the pictures of a hit, a block or a change play. Their BOXES overlap on purpose: the
  picture is drawn OVER the notices for its second, never under them (J213). Judge it from a screenshot, not from box numbers.
- The small card with a number at the foot of the opponent's portrait (v9.09) is how many cards they hold. A card they have declared as a blocker or are paying with is already out of that count.
- "ANY BLOCKS?" stays up beside THEIR PRIORITY on purpose: each blocker you declare hands them priority, and until they pass you may still add one or take one back.
- An armour word ("2 → 1 defense") stays a moment after its picture has gone (v9.09), over the next thing if one follows at once.
- Heroes do not all start at 20 life, and the hero's own page prints it (J509). No sentence at the table says so, on purpose.
- Each color of button has its own hold time (v9.73): Menu, Fine-tune, Hold to act. "Tap" at the slider's left end means no hold at all, on purpose. Conceding is always 1 s.
- The red priority band is gone on purpose (v9.00): the coloured plate at the lower right of the centre says whose move it is.

- **The tournament (v9.87, Single player):** there is no clock, "Ban nobody" is a choice, any number of players may hold a hero (your own two excepted), and the other chairs are named after places of Rathe. The other tables are played by the computer's quick hand, never by Sharp. A round's results come in only when your own game is over; after you are out the button "Show results" tells the next
  round, so that a table can be watched first. The one tournament waits on the phone, and Back asks nothing. It is not rated and earns nothing of its own.
- **The tournament with friends (v9.88, Multiplayer):** open it on one browser, send yourself the link, open the link in a second CONTEXT (two windows of one browser share their storage). 30 s a word, and the computer takes every chair that is empty when the host starts. A ban and a choice stay secret until everybody has said theirs. Both players press Play before the game opens, and three minutes alone at the table let you go through.
  Its games are friends' games: Standard rules, no judge's clock, nothing rated. A game between two people can be watched by nobody. The bell rings when your game is ready or the other one has sat down.
- **How everybody did (v9.95, Today's challenge):** the numbers are of phones, not of people: a private window or a cleared phone counts again, and that is known. A browser driven by a program reads them and is not counted. Without a connection the page says nothing of the others, and your result goes along the next time you look. "You are the first to play it today" is what the first player reads.
- **The ranked tournament (v9.94, Multiplayer, Ranked):** it needs four signed-in players with a name, so alone you see a chair of yours, seven open ones and "Practice draft": that is right. Only one gathers at a time. Empty chairs are never computers, and with four players the bracket starts at the semifinals. You may leave until it begins; afterwards the way out asks, because it costs the game you are in.
- **The hero draft (v9.56, its board v9.81):** a best of three with a draft is not built yet. A tap marks a hero, holding the button says it. Against the computer (Single player, Draft) there is no clock, nothing of the draft is kept, and the computer likes other heroes every evening, on purpose. "Banned nobody" with no hero marked, a clock that stands still while the
  other phone is away, and a draft kept for an hour are the rules. Each phone keeps its own clock at a friends' table, so the two may differ by a second. Two windows of one browser share their storage: use two contexts, as `tools/ui-draft-drive.js` does.

## A BROWSER THAT KEEPS NOTHING (v9.97)

Cookies blocked, or an app's own browser: the game plays, and the name, the color and the record hold until the page is closed. That they are gone afterwards is right, and so is that the opening is not shown there.

## TWO PHONES AT ONE TABLE: what to compare (v9.28; J253, J254)

- **The repo has the two-phone bench already:** `tools/ui-link-drive.js` runs its own rendezvous on this machine over `window.__dawnPeer` (two empty browser contexts, reloads, closed tabs, a frozen page; `--pipe` for the second
  road). An in-memory relay of your own is welcome too: say which one a finding came from.
- **Never compare two phones by their screens.** Read this in each page's console, at rest:
  `(n => ({move: n.seq(), agree: n.hash(), rest: n.status() === "ready" && !n.pending(), signed: n.proof().head && n.proof().head.n}))(DawnUIApp.session().session())`
  At the same `move`, `agree` must be the same on both phones; `signed` reaches `move` within a second. Anything else is a real bug: send both answers.
- **The smoke list:** reload the host · reload the friend · close the friend's tab and come back by "Back to your table" · tap the link again · cut the line for 20 s. After each: the same `move` and `agree`, and play goes on.
- Seconds are counted but nobody is ever timed out yet at a table of two people (no rope there): not a bug.

## TESTING THE CLOCK WITHOUT WAITING (v9.29)

- In a script: `await page.clock.install()` before the page opens, then `await page.clock.runFor(ms)` moves the game's time (`fastForward` jumps, like a locked phone). `tools/ui-rope-drive.js` shows the whole walk.
- Switch it on by the menu, or `localStorage["dawnui.clock"] = "1"` before the page opens. In the console, `DawnUIApp.session().timer.view()` is what is drawn, and `.timer.clock()` is the whole state of the clock.
- **By hand, once, please:** a person's own sense of time under the rope is the one thing no script has.

## THE ROUND NOTE (CEO threads fill this in; nothing else is pasted)

```
Dawnblade play-test. First read the standing rules, fresh: https://raw.githubusercontent.com/dawnblade-ai/dawnblade-ai/main/docs/PLAYTEST.md
Then your mailbox, the newest letter: https://raw.githubusercontent.com/dawnblade-ai/dawnblade-ai/findings/queue/mailbox/TO-GEM.md
THIS ROUND: lens <NEWBIE|REGULAR|PRO|CRITIC|REGRESSION|FINISH> · v<x.yy> (reload until the title shows it)
FIXED, please verify: Jxx (<what, in player words>), Jxx (...)
STILL OPEN, do not re-file: Jxx, Jxx
TRY FIRST: 1) <screen, taps, what is right> <link or sweep seed>  2) ...
SHRINK CHECK: <the boxes this release's layout fixes touched, or "none, words only">
```

Take both ID lists from the inbox (`node tools/reports.js`), never from memory. Two to four things under TRY FIRST. A rare state
always gets a seed.
