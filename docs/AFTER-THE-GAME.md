# AFTER THE GAME: Look back

**Status: A1 (v9.33), A2 (v9.34), A3 and A4 (v9.35), A5 (v9.37) and A6 (a game as a link v9.41, Look back after a friend's game v9.42) are live (section 7b "as built"). The chapter is built.** Mock: `docs/crescendo/mockups/after-1.html` (`?v=stats|cards|highlights|replay`),
every figure in it from one real game. **CEO** marks a default the user may overrule. Section 7 is the build order.

**RULING (user, 2026-12-26):** "post game stuff - replay and highlights and a statistics such as value per card, damage per turn, damage left in
deck, damage blocked etc. I don't love the coaches review, I think we want to back off of the 'coaching' beyond the tutorial and give people the
tools to figure things out on their own."

## 0. The four rules

1. **Facts, never verdicts.** No grade, no score out of ten, no "you should have". Look back never asks the AI anything.
2. **Every number opens the game.** Tap a turn, a card or a highlight and the replay starts there. The number says where to look; the player decides
   what it means.
3. **Both sides, side by side.** 9 a turn means nothing alone. Beside the opponent's 7 it does.
4. **Exact or absent.** The totals must agree with the life pad to the point. What cannot be traced to a card says so.

## 1. What goes, what stays

| today | after | where |
|---|---|---|
| "Review the game" on the result: the Coach's call against yours, three turns, "You matched the Coach on N of your M choices" | **gone, in every mode.** The button becomes **Look back** | `ui/review.js`, `ui/result.js` |
| Menu, "Coach's call" in a practice game | gone (the tutorial keeps it) | `ui/app.js:218` `coachable`; `ui/flow.js:110` "Coach in menu" |
| "Let the coach choose" on a question | only in the tutorial. Nobody can get stuck: the sheet already lists every move the judge allows, as it does at a friend's table | `ui/table.js:383`, `ui/panels.js:183`, `:196` |
| the title's About line "A coach can say what it would do" | reworded | `ui/about.js:18` |
| **Try it again** (v9.19) | **stays and grows**: "Play from here", at any choice you made, not three chosen by the Coach. Without the Coach's verdict; both tries still lie side by side | `ui/again.js` |
| the tutorial's primer, tips and live Coach | stay | |
| the tutorial's Review | gone too (**CEO**): the live Coach has already spoken, and Look back is the habit worth teaching | `docs/TUTORIAL.md` 7 |
| your own note on a matchup, the life pad, your thinking time | stay: they are the player's own | |
| recommended boards on the sideboard | stay (**CEO**): a measured list you may ignore, not a voice in your game | |

The engine keeps `DawnSparring.explain`: the tutorial and the AI's own tests use it. (`costOf`, the price of a choice, went in v9.79: nothing asked it.)

## 2. Stats

Five rows, you and them (**CEO** the choice and the order; the first five were the user's own list):

| row | exactly what is counted |
|---|---|
| **Damage a turn** | life the other hero lost to you, divided by YOUR turns |
| **Sent a turn** | everything you threatened: each attack's power as it resolved, plus arcane and other direct damage; blocked or not |
| **Damage blocked** | what your cards, gear and defense reactions stopped: never more than the attack had |
| **Value per card** | (sent + blocked + life gained) for each card you USED: played, blocked with, pitched or discarded for a cost. A weapon and your gear use no card, but their damage counts: the cards you pitched paid for it |
| **Damage left in deck** | the printed power, and arcane damage, of the cards still in your deck, with how many cards that is |

A tap on a row opens its sentence. Below them:

- **Turn by turn:** one column a turn in the colour of whoever attacked, solid for what got through, pale for what was blocked. A tap watches that turn.
- **"One more turn? Your next hand was":** the next cards of your deck. No advice in it, and the first thing anybody wants to know.
- **More** (folded): cards used and left in hand, pitch spent and wasted, arcane, prevention, life gained, thinking time if the clock was on.

**Cards** is the second tab: every card you used, by total, and what became of its copies. Yours, then theirs.

## 3. What was measured (so nobody promises a number the game cannot give)

56 to 60 self-play games over every hero, three throwaway probes, 2026-12-26:

- **98% of all life lost already has a named card behind it** (`announce.marks`). All of the other 2% that was looked at is Blood debt: a hero's own
  cost, which must never count as the opponent's damage.
- **Power minus blocks equals life lost on 92% of attacks.** Every miss that was read had a reason the feed names: arcane damage landing with the hit
  (Rev Up and a Boom Grenade), a ward, prevention, life loss. So the count must read the feed's lines too, not only the attack.
- **THE TRAP: 23% of the power sent is a bonus** the attack already had when it landed (1379 of 5918), 2% more is added on the chain. Some is the card's own text (boost), some another card's (a Might token,
  a Suspense aura). Credited to the attack, it makes every pump look worthless. The TOTAL per card is right either way; the ranking of single cards is not.
  Since A5 (v9.37) the giver's row says what it gave, in gold beside its value and never added to a total. A game kept before that says "Its help shows on other cards", never 0.
- **Weapon heroes break "damage left in deck":** Dorinthea ends with 4 power in 20 cards and is not out of damage. Her row adds what the weapon
  swings for. Wizards need the arcane reading, or theirs is far too low.
- **Speed:** the count takes about 1 ms and re-dealing a whole game 40 ms (median; 106 at worst) on this machine. No "Reading your game" wait, and no worker.
- **Size:** a whole game against the search AI is about 1 KB packed (15 games: 0.5 to 1.6), 11 KB plain.

## 4. Highlights

Picked by arithmetic, at most five, in the order they happened, from both sides: a great block by the computer is a highlight too.

| pick | shown when |
|---|---|
| **The last hit** | always, unless the game was conceded |
| **Biggest hit** · **Biggest turn** · **Biggest block** | the largest of each, if it stands clear of the second (else it is no highlight) |
| **Closest call** | an attack that would have killed you, and did not |
| **The lead changed** | the last time, if the winner had been behind by 5 or more |
| **Most attacks** | four or more in one turn |

Each is a card's face, a plain sentence and one Watch button, which plays that stretch of the replay and stops. Two picks on the same hit become one.

## 5. Replay

- **It is the real table**, not a new screen: a session that takes its moves from the record instead of from a player, with the same cards, sounds and announcer.
  The record is dealt again by `openLocal`'s own path (`apart: true`, as a second try is). Nobody holds the move; nothing can be saved or recorded.
- **The bar at the bottom** replaces the buttons you play with: turn back, step back, play or pause, step on, turn on. **The life line is the slider.**
- **Their hand** is one switch, off at first: first see what you knew then, then see what was there (**CEO**).
- **Play from here** seats you at that choice with the same cards and the same deck order (`ui/again.js` `cut`). It is lit only at a choice of yours.
- Stepping back is a new deal played forward to that point; 40 ms allows it. Keep the state at the start of each turn, so a phone never re-deals the whole game.
- On a 375x548 phone the two hands shrink before the middle does (checked in the mock).

## 6. Keeping games, and fairness

- **Today a finished game is thrown away** when you leave its result. Keep the last 30 (**CEO**), about 30 KB, on this phone and in the backup file.
- **A new version can change how an old game plays out.** On opening, the replay must reach the same winner, life and turn. If not: "Played on an older
  version: the stats are kept, the replay is not." So each game's stats are saved WITH it, not worked out later.
- **Against the computer everything is open** once the game is over. **Against a person** (later): what was sent, blocked and lost was public and is shown;
  their hand, their deck and their next cards are not. HIDDEN-HANDS.md gets that line when A6 is built.

## 7. The build order (one release each)

**The order (the user left it to the CEO, 2026-12-26):** A1, A2, A3 with A4, then the ranked line (B4c; the ranked clock,
B4b, shipped the same day in v9.32), then A5, A6, then the Pub (`docs/MULTIPLAYER.md` 4.0, B6a on). A1 to A4 share the same new files and touch no wire.
A5 changes the wire, as B4c may, so the two stand together.

| # | step | the player gets | model · effort |
|---|---|---|---|
| **A1** (shipped, v9.33) | **The count** (`ui/tally.js`, pure) and the Stats and Cards tabs. The Review and the Coach leave (section 1); a turn's tap offers "Play from here" until A2 | the numbers, and no more grading | opus · high |
| **A2** (shipped, v9.34) | **The replay** (`ui/replay.js`): the table fed from the record, the bar, the life line as slider, their hand, Play from here | watch any game again | opus · high |
| **A3** (shipped, v9.35) | **Highlights**, and Watch | the five moments worth seeing | opus · medium |
| **A4** (shipped, v9.35) | **Games kept**: the last 30, opened from the Circuit's list of games, their stats saved beside them | last week's loss is still there | opus · medium |
| **A5** (shipped, v9.37, without the wire change) | **Your numbers over many games**: by hero, by matchup, by card, on the hero's page and beside the sideboard. First the engine notes who gave each bonus (a wire change), so a card's worth is right | "which of my cards do the work" | opus · high |
| **A6** | **Share a replay** as a link that carries the game itself (about 1 KB, no server): SHIPPED v9.41. Look back after a friend's game: SHIPPED v9.42 | show somebody that turn | opus · high |

**For A1:** new files join `ui/lazy.js`'s group "review", so a first visit downloads nothing more. `ui/review.js` (23 KB) goes; `dealt`, `cardOf`, `RvCard`,
`RvRead` and `passWords` move, because `ui/again.js` uses them. `ui/app.js` has 1 KB of room and `ui/table.js` 1.3 KB (v9.32). `tools/matchups.js` counts the same
things: it reads `ui/tally.js` afterwards, never a second copy.

**The drill that decides A1:** over self-play games of every hero, for each seat and each turn, `sent = got through + blocked + prevented + past zero`, and the
life lost equals the pad's, to the point. Then a sabotage of each term. The game in the mock is the fixture: Fai against Dash, seed 124.

**Also true in the same release:** `docs/PLAYTEST.md` (the REGULAR lens, stops 9 and 10, the Coach's notes), `docs/TUTORIAL.md` 7, `docs/TESTER-JOB-AID.md`, `CLAUDE.md`.

## 7b. As built (A1, v9.33)

- **The count listens; it never reads the feed.** `engine/effects.js` has one ear, `EAR.fn`, off in every live game. At each place life moves or is kept from moving the
  engine says so (`hear({k: "dmg" | "took" | "lose" | "debt" | "gain" | "stop" | "ally" …})`), and `judge.strike` says what an attack was worth against its wall.
  `ui/tally.js` replays the record with the ear open. No state field, no wire change, no feed prose parsed: a word changed in the feed cannot change a number.
- **`loose` is the count's own alarm:** life that moved with nobody saying so. It is 0 over a game of every hero (`test/tally.test.js`); if it is ever not, the page says that it cannot name some of it.
- **For A2 (the replay):** `tally.count` keeps no states; `again.choices` keeps one per choice. The replay needs the state at every step: `again.dealt` + `judge.reduce`, as both do.
- **The replay (A2, v9.34)** is `ui/replay.js`. `tape(rec)` lays the game out once: a state per turn, and the STOPS: a place just before something is said, or just before a choice
  of yours; passes and payments are run through (about 7 stops a turn). `reel(rec)` is the session `DawnUITable.Live` is given with its `watch` prop: a step on is TOLD (`onStep`, as in a game), a jump
  is silent (`onJump`). No session of `openLocal`'s: there is no policy, no save slot and no record in it to switch off. `eyes(true)` draws the other side as its owner sees it.
  Watching takes about 3 s a stop at the standard speed, 1.5 at quick, 0.6 at instant.
- **A tick may come once more after a pause is asked for** (WebKit draws later): a timer that stops itself clears itself first, then says so.
- **For A3 (highlights):** the replay opens at a turn (`{turn}`, plays it) or stands at a stop (`{stop}`); `tape.stops`, `firstStop`, `lastStop` find them.
- **For A3, the numbers:** each turn has `hits` (name, by, sent, through, blocked, prevented, past), `life`, `seat[2]`, and `at`, the player's first choice of it.
- **Highlights (A3, v9.35)** are `ui/moments.js` `momentsOf(count)`. Each hit of the count now says where it landed (`i`), where it was played (`from`) and the life it was aimed at (`hp`), and
  `line` holds every change of either life. "Stands clear" is: no other as large. Floors: a hit or block of 4, a turn of 6 with two hits, four attacks, a lead of 5 turned round. Two picks on one moment are one card.
- **Games kept (A4, v9.35)** are `ui/shelf.js`, one key a game (`dawnblade.shelf.<the Circuit's id>`, about 11 KB, so 30 are about 330 KB; the 30 KB of section 6 was the moves alone).
  A record packs to about half; the count is kept whole (turns, hits, cards, totals), so an old game keeps its chart, its cards and its highlights, and loses only what needs the rules: the replay and Play from here.
  A game is kept 2.5 s after it ends (the end is told first): one closed sooner has its line but no replay. A full phone drops the oldest kept games and nothing else.
- **Who gave each bonus (A5, v9.37) needed no wire change:** the same ear hears a bonus twice, when it is given (`next` `grant` `mark` `ctr` `curse` `pump` `pierce` `amp` `named`) and when it is spent (the `gave` list
  on `swing`, `atk` and `pop`), and `ui/tally.js` `ledger()` matches the two in the replay. Nothing is kept in the state, so the live game, the wire and old records are untouched. Base power + the card's own text +
  every gift = the power that hit the wall; what does not add up is `unnamed`, the alarm beside `loose` (0 over every hero, `test/gifts.test.js`). A card's gift to itself is its own text. **A new place where power moves must say who
  moved it** (`hear`/`gift` in `engine/effects.js`), or that drill fails.
- **Your numbers (A5, v9.37)** are `ui/sums.js`: one small sum a game (`dawnblade.sum.<the Circuit's id>`, about 2 KB, the last 200), never a running total, so a game counted twice is one key written twice and a restore
  cannot double anything. The shelf writes it with the game; games kept before v9.37 get theirs when the page first opens, marked as not knowing who gave a bonus. Opened from the hero's page (all matchups) and from the
  sideboard (that matchup, or all when there is none). A gift is shared only over the games that know of gifts.
- **A game as a link (A6, v9.41)** is `ui/send.js`: `play.html#g=<code>[.turn.from[.to]]`. The code is one letter for the kind ("1" deflated, "0" plain where a phone cannot pack), base64url, and four characters of check. Measured
  over self-play games: 640 to 1,000 characters, 1 to 7 ms to pack, 33 to 68 ms to read. It stands after the #, so no server is sent it. The payload is written out by name, never copied: heroes, seed, who began, the
  sender's board, moves, how it ended, "steady" and the version. No seconds, no names, nothing of a two-phone game. The spot rides behind the code, so one code serves the game, a highlight and a moment.
- **What comes in is a stranger's text:** measured before it is read, unpacked with a ceiling by our own `inflate` (an older Safari has no DecompressionStream), checked field by field, then played by the rules or not at all.
  Nothing in it is ever shown as words. The end must come out the same (`shelf.sameEnd`), or the page says "another version" and offers no replay.
- **A guest is told names, never "you":** `momentsOf`, `ending`, `Sheet` and the replay's `home` take `me`. A guest's visit keeps nothing (no record, no Circuit, no settings), and Back from the replay or a second try is their page (screen `shared`).
- **Look back after a friend's game (A6, v9.42)** needs no listener in the live game and nothing on the wire: `ui/session.js` `story()` hands over this phone's own first state (`leanCopy`, the foe's hidden cards without names) and the
  moves both phones agreed on, and `tally.count` plays them again. The two phones and the whole game come to the same figures (`test/tally-friend.test.js`, two real phones in `tools/ui-link-drive.js` `after`). On such a copy a
  move's own reveals are laid on before it is read (`judge.unreveal`), and a card that only went from one hidden place to another is not "used". Seat 1's count is turned round (`tally.mine`), so the page always has "you" on the left.
  A game the server ended (ranked, not open) carries the server's word. No replay, no second try, no link, no shelf, no "your numbers": such a game is counted when asked and forgotten with the result.

## 8. Not doing, and why

- **An accuracy score, or a "best move" button.** That is the Coach again with a number on it.
- **Video files.** A link that replays the real game is a thousand times smaller and can be played from.
- **Comparing you with other players.** It needs a server and an opt-in, and ranked is not open.
