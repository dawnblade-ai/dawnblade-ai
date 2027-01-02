# MULTIPLAYER: the design (D1 time, D2 modes)

**Status: DESIGN, 2026-12-25, at v9.22. B1 is built (v9.24, engine only), B2 (v9.25) with its second pipe (v9.26); nothing launches** (RULING, user, 2026-12-12: no ranked or
multiplayer launch until they say so). It takes over `docs/ALPHA.md` §2 (the clock) and the "Ranked modes" part of `SERVER-LEAN.md`;
where they differ, this file wins. Every choice marked **CEO** is a default the user may overrule. Section 7 holds the questions.
Mocks: `docs/crescendo/mockups/mp-1-rope.html` (`?v=you|foe|last|away`), `mp-2-tables.html` (`?v=three|empty`), `mp-3-draft.html`, `mp-4-doors.html` (`?v=doors|create|options`).

## 0. The five things this design rests on

1. **The rope is the line you already have.** The seam that lights the side to act becomes cord and burns toward the left. No new space.
2. **A long think is allowed.** Two candles sit behind the rope. Nothing is played for you until both are gone.
3. **The phones keep the time; the server only times silence.** It is asked nothing unless a phone goes quiet, then it runs one clock.
4. **A game must survive a phone call.** Today it does not (section 3). That is built before any mode.
5. **One person online must have a good evening.** Waiting never stops play, and every mode can be practised alone.

## 1. What was measured (rerun before trusting; tools named)

17 self-play games, every hero, the Steady pilot, real lean sessions (`test/helpers/leanplay.js`), 2026-12-25:

| per seat, per game | median | 9 in 10 under | most |
|---|---|---|---|
| steps (each time the game waits on you) | 214 | 335 | 409 |
| of those, steps with something to choose | 103 | 201 | 273 |
| time spent only on HOLDING buttons, at the printed weights | 3.2 min | 5.3 min | 6.3 min |

- **Holds alone would eat a third of a 15 minute clock.** So the clock must never charge them.
- **15 minutes buys 8.7 s per real choice in a median game, 4.5 s in a long one**, on top of the free 2 s below. Nobody has measured a
  person: a finished game keeps no thinking time. B1 starts keeping it, on this phone only, so the numbers can be set from real games.
- **The record** (gzipped): 1063 B median now; 1424 B with thinking times (made-up times, a plausible spread); 1786 B with two keys and
  the two last signatures; worst seen 2465 B. A signature on every move would be about 34 KB, so that is not done.
- **Signing** (WebCrypto ECDSA P-256) costs 1.1 ms in WebKit and 0.06 ms in Chromium on this machine. Checking costs the same.

## 2. D1: TIME

### 2.1 The rope (every online mode; a friends' table may switch it off)

- Each step has an **allowance** that depends only on what BOTH players can see (**CEO**):

| the step | allowance |
|---|---|
| your own turn, nothing on the chain: what do I do with this hand? | **75 s** |
| an attack is coming: do I block? | **45 s** |
| everything else: a reaction, a payment, a question, the arsenal, the pitch order | **30 s** |

- **The first 2 s of every step are free.** They cover the hold, the wire and reading what just happened. In chess this is a delay clock.
- **The rope burns in the last 15 s**, on the deciding side's seam, with the seconds in the "Your move" pill. Before that nothing shows.
- **REPLACED: the "short rope when you have only one legal answer".** The other player sees the rope, so a short one would say "this hand
  holds nothing". The user already ruled that leak out for passes (RULING, 2026-11-15, `judge.moves`). An allowance is a function of public
  state; a drill holds it equal when read from either seat's view.

### 2.2 Candles, then the default

- **Two candles.** When the rope burns out, a candle lights by itself: **45 more seconds** (**CEO**). A candle comes back after three of
  your own turns in which none was lit. This is Arena's shape ([Draftsim](https://draftsim.com/mtg-arena-roping/)), and it answers the user's
  "sometimes there is a lot to consider" (2026-11-15).
- **No candle left: the game plays the step's default for you.** The third default in one game loses it.
- **The defaults** (B1; one reader, a drill per kind):

| the game waits on | the default |
|---|---|
| priority on their turn, or a reaction | pass |
| your own turn, nothing on the chain | end the turn |
| blocks | no more blocks (what is already declared stays) |
| a card half paid for | take it back, then pass |
| an optional question | no |
| a question that must be answered | the first legal answer, in the order the sheet shows it |
| the arsenal; the pitch order | put nothing in; the order as pitched |
| "at random" | stays random |

  A default must move the game ON. Taking a payment back leaves you deciding again, so the default runs until the game waits on somebody
  else or on a new step.

### 2.3 The match clock (ranked and cups)

- **15 minutes each**, counted only while the game waits on you (RULING, user, 2026-12-03). At 0:00 you lose (same ruling).
- It counts whole seconds past the free 2. A step that burns all the way costs its allowance and candles and no more.
- **Where it stands** (**CEO**): under each life total, minutes until the last one, then seconds in red. The turn medal is the colon.
- **Longest possible game:** 2 x 15 min plus the free seconds: 44 min in a median game, 52 in a long one, and Last Light on top. The printed game gives a Blitz
  round 35 ([tournament rules](https://rules.fabtcg.com/en/trp/appendix/), A.3).

### 2.4 Sudden death: LAST LIGHT (**CEO**)

When BOTH clocks are under 30 s they stop. The current turn is finished, then **each player gets two more turns**, every step 15 s, no
candles, defaults not counted. **Higher life wins; level is a draw.** In a cup, which needs a winner, play goes on until one life is higher
(at most four more turns, then the game's shared dice decide). Two turns each, then life, is the printed game's own tiebreak for
elimination rounds: "Players start a new tiebreaker game with 4 turns total (2 turns per player)"
([tournament rules 3.4](https://rules.fabtcg.com/en/trp/03-tournament-logistics/)). We finish the same game instead of starting another.

### 2.5 Who says the time ran out?

- **Your own phone does.** It burns its own rope, lights its own candles, plays its own default and, at 0:00, gives the game up. In an
  honest game nobody else is ever asked.
- **The log carries it.** A log entry is `[seat, action]`; it becomes `[seat, action, seconds]` when the step cost anything beyond the
  free 2, and a default is marked as one. `engine/clock.js` (new, pure, no timers) folds the log into both clocks, candles and defaults.
  Both phones and the replay run that one fold, and it is part of what the phones agree on after every move.
- **When two honest phones disagree** the difference is the wire. The mover's number stands. The other phone keeps its own measure beside
  it, and a gap over 5 s is written in its record as `drift`. Drift never decides a game; it marks a game worth looking at.
- **A phone that lies about its time** cannot be proved a liar: both numbers are one phone's word. What bounds it is the judge's clock,
  because the waiting phone needs no proof to call.

### 2.6 The judge's clock: the server times SILENCE, nothing else

The waiting phone counts too. Ten seconds after the rope and the candles should be gone with no answer, it **calls the judge**. Nobody taps
anything. A dropped link is not a reason to call: both phones redial, and the rope goes on burning meanwhile.

- `call`: the server notes its own time. `here`: the called phone answers with a signed move past the point where the game stood. The
  server checks a signature and a number. No replay.
- **Each player has 2:00 of the judge's time per game, in total** (**CEO**). A false alarm costs the called phone a second. Out of time:
  the game is lost, `how: "forfeit"`. Five calls per seat at most.
- "I am here" alone does not stop it: the answer must move the game. So a phone that is awake but stalling runs out as well.
- **Cost: no call in an honest game; at most 20 in the worst.** A constant, as `SERVER-LEAN.md` asks.
- This replaces the 7:30 wait on lean tables (`FORFEIT_MS`, RULING, user, 2026-11-15). That number protected thinking, and thinking now
  has the rope, the candles and 15 minutes. **It is the user's ruling, so it is question 1.** Until they answer, the build reads one number.

### 2.7 Signatures come first

**Yes: before the rope goes on the wire.** Without them the server cannot judge a game that stopped in the middle (`SERVER-LEAN.md`, "A
silent foe forfeits"), and a rope makes such stops common.

- Each phone makes a key for this one game. The public half goes to the server in `commit`, beside the deck commitment.
- After every move each phone signs the **head**: the move's number, the chain so far, whose decision it is, both clocks. The other phone
  keeps only the NEWEST one. The chain covers everything before it, so one signature proves the whole game up to there.
- **What a replay can then prove:** the order of every move; who the game waited on; that the clocks add up; which phone held the longer
  signed game. **What it can never prove:** that a stated time is true, or why a phone went quiet.

| the game stopped in the middle, and | then |
|---|---|
| one phone answers the server, the other does not | the silent one loses when its 2:00 is gone |
| both answer, their games differ in length | the longer one is the game (its last move needs only its mover's signature); the shorter phone catches up and play goes on |
| both answer but cannot reach each other | play goes on over the second pipe (section 3) |
| both answer and both refuse to move | the one the game waits on runs out |
| a signature does not fit | that record is false: its seat loses |

- `commit` also takes both **heroes** (today a record's heroes are its own word).

### 2.8 A call comes in mid-game

An iPhone suspends a page in the background: timers stop and the link dies. So:

- **The clock is wall time, never ticks.** A step's cost is now minus the moment it began, the larger of `Date.now()` and
  `performance.now()`, so neither a sleeping page nor a changed phone clock hides time.
- **Going away:** the page says so on its way out if it can. The other player reads "Marisol stepped away", and the rope goes on burning.
- **Coming back:** the phone first asks what happened (the other phone, else the server), then works out what burned while it slept: rope,
  candles, at most ONE default. Time beyond that is not charged to the match clock; the judge's clock already counted it.
- **So a call shorter than your rope, your candles and two minutes costs time, not the game.** From a fresh turn that is close to five
  minutes (75 s, two candles, 10 s, 2:00).

### 2.9 Practice clock (single player)

Off by default; a switch in Settings. It runs all of the above against the computer. It is how the user feels the numbers before anyone
else meets them. After the game, the pad says how long you thought and which choice took longest.

## 3. What is missing today, found while designing

1. ✅ v9.25 (B2) and v9.26 (the second pipe). **A two-phone game does not come back once the hosting phone has slept.** Read in the code, not tried on two real phones:
   `ui/session.js` `canRejoin` is the guest's only, by a tap; `engine/room.js` never takes the host's rendezvous id back once that link is
   lost; a reload loses `deckSeed`. A phone call can do it. Live now for friends' tables. **Since v9.23** `room.js` claims a host's id again
   when only the rendezvous is lost (`reclaim`), before the friend arrives and during a game; the dead link between the phones is still B2's. B2 opens by reproducing it.
2. ✅ words only, v9.23 (the cure is B6). **"Play the AI while you wait" stops waiting.** `ui/app.js` `onPlayAI` drops the seek before it seats the computer.
3. ✅ v9.23. **"Share the code" sends four letters, not a link**, though the page already understands `?screen=f9&join=CODE`.
4. **A waiting ranked player calls the server every 20 s** (`SEEK_BEAT`). Small now, but it grows with waiting, not with games.

**The cure for 1 (B2):** the lean game is saved on the phone after every move (its lobby, its own seed, the log) and rebuilt by replay; both
phones redial by themselves; and when the direct link will not form, a **second pipe** carries the same frames over the server's broadcast
channel, phone to phone, with no function call. A game is roughly 3,000 to 5,000 messages there (an estimate). The free plan allows 2 million a month, 200
connections at once and 100 messages a second ([Supabase](https://supabase.com/docs/guides/realtime/limits)).

## 4. D2: THE MODES

### 4.0 Two doors: Ranked and Pub (user, 2026-12-26)

> "Two game modes ranked or pub. Ranked then has draft or tournament. Pub has create or join and create has as many options as we can
> think of including draft and tournament."

This is the shape of the whole screen; what follows below it fills it in. Mock: `crescendo/mockups/mp-4-doors.html` (`?v=doors|create|options`),
and `mp-2-tables.html` is Join.

| door | inside | what it is |
|---|---|---|
| **Ranked** | **Draft** | 4.3, one against one, rated |
| | **Tournament** | 4.5, 4 or 8 players, rated; the button says how many wait |
| **Pub** (never rated) | **Join** | the list of open tables, 4.2 |
| | **Create** | a duel, a draft or a tournament, with the table's own rules, 4.2 |

- **Ranked has no options at all.** Everyone plays the same rules, or the rating means nothing. Every option lives in the Pub.
- **A friend's link is a Pub table that only the link opens.** It keeps its own button on the first screen, because sending a link is the
  shortest way to a game (**CEO**).
- **The two cards of today** ("Two phones, one table" and "Find an opponent") go when this ships.
- **On screen the word is "tournament"**, never "cup". The code and the rest of this file may go on saying cup.
- **A door shows only what works.** Until the draft ships, Ranked holds today's ranked duel and Create has one tile.

**The order is set by one question: what is it like with ONE person online?**

| mode | the player sees first | with one person online | server calls per game | kept on the server |
|---|---|---|---|---|
| **Open tables** (casual) | the tables standing now | your table stands while you play the computer | 0 | nothing |
| **A friend's link** | the friend's name and hero | not affected: you bring the friend | 0 | nothing |
| **Ranked: the draft duel** | your rating, the season, "Find a match" | the search runs on while you play; a practice draft against the computer | 8, as today, whatever the length | the result, two ratings |
| **Cups of 4 and 8** | the chairs, filled and empty | casual: the computer takes empty chairs. Ranked: only on a table night | about 12 (4) or 14 (8) per player for the whole cup | the bracket, then its results |
| **Seasons** | your place and the days left | last season's standings and your own line | 0 extra | one number on each result and rating |

### 4.1 Waiting never stops play (first of all)

Open a table or look for a match, then **play the computer while it stands**. When somebody sits down a bell rings and a sheet asks "Marisol
is here. Sit down?" for 20 s. Yes: the practice game is saved where it is (the autosave already does this). No, or no answer: they are told
at once and your table comes off the list.

### 4.2 Open tables

- **A list, not a queue.** Every mode can stand on it. Filters: All, Duels, Drafts, Cups. A row says who, which mode, and what is switched on.
- **A table is listed while its host is on the page**, by the broadcast channel's presence. No row is stored, no beat is sent, and a phone
  that goes away takes its table with it, so there are no dead tables.
- Everything read off that channel is a stranger's word: a fixed shape, known hero and mode keys only, names as text at 24 characters, at
  most 60 rows, other builds shown as "needs a refresh". The worst a forger gets is a row that does not answer.
- **The table's rules** (user, 2026-12-26: "as many options as we can think of"). Three taps are enough: the game, who can sit down, and one
  of four ready-made sets. Everything else is behind "Change the rules". Your last table is remembered. A row in the list, and the sheet
  you see before you sit down, name every rule that is not Standard: nobody finds out in the middle of a game.

| ready-made set | what it is |
|---|---|
| **Standard** | as ranked plays it: rope, 15 minutes each, sideboards, printed life |
| **Quick** | 10 life, a fast rope |
| **First game** | no clock, open hands |
| **Chaos** | random heroes, no sideboards |

| option | choices | what it needs (read in the code at v9.31) |
|---|---|---|
| Who can sit down | anyone, whoever knows the password (v9.53), by link only | the list itself |
| Heroes | bring your own, both the same, random, from a list | the lobby's hero step |
| Heroes not allowed | any of them | the same step |
| Sideboards | on, off | the lobby's sideboard step |
| Who goes first | winner of the throw picks, host, guest, random | the lobby's seat step |
| Rope | off, slow, normal, fast | the clock carries its own numbers (`clock.of`, B6a) |
| Match clock | off, 10, 15, 25 minutes | the same |
| Starting life | as printed, 10, 30, 40 | `buildSide` returns `hp`; the rule is laid over it before the deal |
| Head start | up to 10 more life for one player | the same |
| New players welcome | on, off | a word on the row |
| Rounds | 1, best of 3 | built in B6c (`ui/round.js`) |
| The next round | any hero, only the loser changes, both keep theirs | the same (the sheet's `next`) |
| Open hands | on, off | each phone says its own hand; never a deck seed, which is the whole deck in its order (`ui/openhand.js`) |
| Take back a move | never, ask the other player | **new work:** both copies go back to the same move |
| Draft: bans each, picks each, mirror | 0 to 3, 1 to 5, on or off | the draft (B7) |
| Tournament: chairs, rounds, empty chairs, third place | 4 or 8, best of 1 or 3, wait or the computer, on or off | the bracket (B10) |
| Who can watch | nobody, anyone with the link | **last:** a third phone on the line, which must never see a hand |

- **One rule sheet, agreed once.** The rules travel in the host's hello, beside the clock's options that are there already, and they are part of
  the record: a replay with the wrong life total is a different game. Only known keys and known values; anything else refuses the table in words.
- **House rules earn nothing** (**CEO**). A friend's game counts for quests today (`ui/circuit.js` `qualifies`). A table with 10 life, a head
  start or open hands would make that a way to farm them, so it goes in your history and counts for nothing else. The clock, the heroes and the
  number of rounds change no rewards.
- **Never rated**, whatever the rules, Standard included.
- **Empty is not a dead end** (mock 2): "No open tables right now", one button that opens yours and starts a game, one that sends a friend the
  link, and the next **table night**: one hour a week when everybody tries to be there. The hour is a line in a file, on New
  Zealand's clock with the phone's own time beside it. A small crowd in one hour is a room; spread over a week it is nobody.
- When the 200 connections are taken the page says the room is full, and that a friend's link still works.

### 4.3 Ranked: the draft duel

- **Ranked is the draft.** The finder that seats the hero you came with retires when this ships.
- **Order** (RULINGS, user, 2026-12-03; the flip: RULING, user, 2027-01-02, below): the flip's winner says who starts the GAME, the other player who starts the DRAFT. Ban, ban, ban, ban, then three picks
  each, taking turns. One mirror pick each. A secret choice of 1 of your 3 in 10 s; no answer means the one you play most. One minute to
  sideboard. One game.
- **Times** (**CEO**): 30 s a ban or pick, the rope in the last 15. Out of time: no ban; or your most played hero still open.
- **It runs between the two phones**, signed like a game. `SERVER-LEAN.md` had the server relay it so that no phone's clock was trusted; the
  judge's clock now covers that, and ten calls become none.
- **Walking out is a loss** (**CEO**): since v9.58 from the moment both have sat down ("B7c as built"), no longer only from the first ban on.
- **The board** (mock 3): the select screen's grid. Theirs orchid, yours jade, bans struck through, ten marks for the order. All 17 fit at
  375x548 with no scroll. Every pick is a hold.
- **Practice draft:** the same board against the computer, then the game. The computer bans and picks from `MATCHUPS.md`'s table. It is also
  how the board is tested.

**The frame of a ranked table (v9.93; RULING, user, 2027-01-02: "That was my idea with the colors and draft order!", J589 and J590).** Three rules, one picture from the flip to the result:
- **One flip, two levers.** The winner chooses who starts the game, the other one who starts the draft; nobody holds both (`engine/draft.js` `PLAY`, `DRAFT`). Until v9.92 the winner took one of the two and the other what was left. Silence is "first" for both (**CEO**). The computer reads `data/matchups.js`'s `first` for the game, and bans second.
- **Color says who, the side says when.** LEFT is whoever goes first, RIGHT goes second, from the moment the flip's winner has spoken: the draft's board, the sit-down in a wide window, both life bars, the board pages, the life pad, the result. It never changes inside a game, only when a new one has the other order. **CEO:** the same everywhere, practice and
  friends too, so that one evening teaches it. Your own board never turns round: only the page it lies on changes its place.
- **Who you are against stands on the board before the first ban:** both names and both ratings as they sat down (`net.rates()`), 1st and 2nd beside them as soon as it is known.
- **Your color and theirs** are this phone's own and go nowhere (`ui/paint.js`, `dawnui.you`, `dawnui.opp`). Two colors too close to tell apart are never offered together (`near`; measured in `test/ui-story.test.js`); picking exactly theirs trades the two. Dawn can only be yours, orchid only theirs (**CEO**).
- Drills: `test/draft.test.js`, `tools/ui-sides-drive.js` (everything one phone shows), `ui-practice-drive` (the board), `ui-ranked-drive --part 1` (two phones, names and ratings).

**B7a as built (2026-12-27).** `engine/draft.js` (its header is the reference), `data/matchups.js` (generated), `tools/drafts.js` (a census), `test/draft.test.js`. Pure, headless, and no page loads it yet. Where it differs from the paper below, the code is right:
- **The two calls of the flip are words of the draft too,** so there are twelve places and not ten: call, call, four bans, six picks. A word is `{t: "draft", k, n, seat, x, auto?}`: `x` is a call, a hero, or null for a ban let go. The state keeps `pool` and `winner` beside the list; who drafts first and who starts the game are read from the two calls (`drafter`, `starter`).
- **A draft needs nine heroes, not eight.** Every way the six picks can go was walked: with eight, 72 lines end with a seat that has nothing left to pick; with nine, none of 2,280 does. `newDraft` answers null below `MIN_POOL`, so a sheet that bars more than eight of the 17 cannot hold a draft (B7b says so in words where the rules are chosen).
- **The secret choice is solved, not guessed.** Three against three, both blind, is a small game of its own: `mix` finds how to choose so that it cannot be punished, and the computer draws from that. The paper's "best answer, mixed over the top two" could have been. A pick is weighed by what that game would be worth with it, against what the foe holds and the strongest it may still take; with one hero in hand that is the paper's "best worst matchup".
- **A ban goes against one of the strongest heroes still open,** the stronger the likelier, so that no two practice evenings are the same.
- **The table's cells are drawn toward the two heroes' own records** (`LEAN`), because a cell is a handful of games.
- **What a thousand computer drafts say about the pool** (`node tools/drafts.js`, on 2,448 games at v9.53): whoever drafts first is worth 49.4 in a hundred, so the order is fair; a game after a draft starts about 5 points from even.
  Kayo, Prism and Briar are banned 99 times in 100, Enigma 59. Enigma, Azalea, Bravo and Iyslander play most of the games; Boltyn, Lyath, Gravy, Arakni and Viserai Between Worlds are never sent. That is how the computer's own hand plays these decks, not what people will do. **For B8:** a practice foe that always bans the same three is dull; let it also draft by taste (a seed that likes some heroes), and measure what that costs it.
- **For B7b:** the lobby says `winner` and `pool`; both phones `reduce` every word; `result` gives heroes and first in one move. A word that comes before its turn is refused and not kept, so a line that is made again has to say again what the other side has not answered (the list's length says which).

**B7b as built (v9.56, 2026-12-27): a friends' table drafts.** `heroes: "draft"` on the sheet; `engine/lobby.js` (step "draft", `LOBBY_V` 9), `ui/nettable.js` (`draft()`, `draftSay`), `ui/line.js` (`early`, `draft`), `ui/friend.js` (`pre` in the slot),
`ui/draft.js` and `ui/draft.css` (the plain board), `test/draft-table.test.js`, `tools/ui-draft-drive.js`. The calls below are **CEO**; the user may overrule any of them.
- **One spelling.** A draft says itself who starts, so its sheet has `first: "throw"`, `rounds: 1` and `next: "any"`; anything else is refused, and `makeRules` tidies it. A best of three with a draft waits: does the second game draft again, or play what is left of the three? "Another round" does draft again,
  and whoever lost the last game has the first call.
- **The order is hello, throw, draft, board.** Nobody sends a hero; the flip is the throw both phones make by themselves (seal, then opening); `heroes` and `first` are set in one move from `result`. A table whose bars leave fewer than nine heroes is a fault in words; the rules page never lets it come to that.
- **The draft's words do not commute, so they are said again.** A word before its turn is refused and not kept. Each phone keeps its own words and says them all again, in order, on every new line. That is enough: what a phone said after hearing the other's word can only be missing where that word is known. A phone that comes back also asks for the other's (`{t: "more"}`), because the other one may never have noticed that it was away.
- **A draft survives what a game survives.** Until now a line that went before the deal ended the table; a draft takes minutes, and a phone call must not cost it. From the flip on the line is kept, with secrets made from the two opened throws (`draftKeys`: only these two phones saw them, and there is no deck yet to make them from),
  and the draft is written to this phone after every word, before the word is sent. A page loaded again comes back to it; the slot stands for an hour.
- **The clock is each page's own** and counts only while the board is in front and the other phone is there: 15 s a call, 30 a ban or a pick, 10 the choice (the ruling); 25, 45, 45, 20 at a slow table, 10, 20, 20, 8 at a fast one, none where the turns have none. At its end the hero that is MARKED is said; with none marked, `defaultFor`. The word
  carries `auto: 1` and the other phone reads "X's time was up". Nobody checks that clock at a friends' table; the ranked draft needs the judge's (B7c).
- **The record of the game does not hold the draft** (`RECORD_V` stays 4). B7c decides what the server is told.

**B7c as built (v9.58, 2026-12-28): a ranked game counts before its first card.** `engine/parley.js` (the rule), `server/referee.js` `opSit` / `opSay`, `ui/parley.js` (the phone's half), `ui/nettable.js`,
`ui/line.js`, `ui/settle.js`. Drills: `test/leanparley.test.js` (the server), `test/leanline.test.js` "before the deal", `tools/ui-ends-drive.js --only ranked` (every way to walk out), `tools/ui-ranked-drive.js
--part 3` (a page loaded again, and more than a minute away). **Open and announced since v9.91** ("Not open to the public" meant UNANNOUNCED until then): the Ranked door stands on the Multiplayer page and works for whoever taps it (`SERVER_TABLE.on` in `data/site.js`).
- **When it counts (CEO, and it overrules "from the first ban on" above):** from the moment BOTH phones have sat down, throw or draft alike. A phone sits (`sit`, its key for this one game) once it has heard the
  other one's hello and its page stands before its player, so a search that waits behind another game costs nobody anything. "From the first ban" left the coin and the calls free: whoever lost the flip could get up
  and look for a better one.
- **Every lobby word is signed into its own list** (`{m, g}`, word 0, word 1, ..., over the table, the chair, the place and the word). The two lists, put through `engine/lobby.js`, ARE the lobby. So the server
  hears nothing while all goes well, and when something goes wrong it knows by itself whose word is missing. `commit` brings both lists along: the heroes and the first player of a ranked game are now what the two
  phones' own words make them, never a phone's claim.
- **The judge's clock is the game's own** (`engine/court.js`), with the same two minutes: what is spent before the deal is gone in the game. The seconds a word has (**CEO**): call 15, ban and
  pick 30, the secret choice 10, a Sideboard that stands open 30 (J530, v9.79). At their end the phone says the word itself. Ten seconds later the other phone calls the judge; whoever owes a word calls nobody; `left` buys a person's own seconds once a word, 45 at
  the most. As in a game, the CALLER's word that the other one spoke costs that one nothing.
- **A Sideboard that stands open holds its own seal** (J530, v9.79; `ui/nettable.js` `siding`). A shut one is sent the moment the seats are known, as before. No word on the wire says so: the phone that has
  sealed and hears nothing says "Waiting for X" from the lobby itself, and the one in the Sideboard reads "X is waiting". Friends have no limit there; at a ranked table the page taps Done at 0.
- **Getting up is said at once** (`quit`), after a question; a page that is closed or dead loses by the silence. A page that is loaded again, or was away, comes back to the same word for an hour (`pre` in the
  ranked slot, written before anything is sent).
- **No line:** the words go by the server and the draft goes on.
- **Two tongues:** two signed words in one place, or another deck shown to the foe than given to the server, loses the game without a replay.
- **A walkover before the heroes are known** is stored with the hero `none`; the page says "no hero yet".
- **`call` and `claim` are heard only once the server holds the words that dealt the game** (`not-dealt`): the first of them brings the words along (`ui/settle.js` `first`).
- **The ranked draft is the one ranked table** since v9.83 ("B9, first half" below). Until then the page asked for it only with a switch.
- `RECORD_V` 4, `LOBBY_V` 9, `WIRE_V` 67 stay (v9.77: 5 and 10, a board may say which card its hero starts with). An honest game costs the server two short words more.

**B9, first half (v9.83, 2026-12-31): Ranked is the draft.** Rulings of 2026-12-03 and 2026-12-26; the rest is **CEO**.
- **One sheet ranks:** `engine/lobby.js` `RANKED_RULES` is `HS.DRAFTED`, and the server asks the same `ranksTo`. A host that offers own heroes, no clock or a best of three is no ranked table (`test/house.test.js`, `test/leanparley.test.js`).
  The coin throw is gone from ranked: the flip makes itself.
- **One tap.** Nobody brings a hero, so the door asks for none. A player without a name is asked for one over the doors; a slow line does not hold the door (after 1.2 s the search opens, and the queue sends a player without a name back).
- **The wait is a draft too:** "Practice draft" against the computer while the search runs, and the bell brings the player to the real one.
- **Away means not seated.** A page that had shown the wait once stayed "in front" for good, so a player who then went to a practice game was seated by their phone, and a missed bell was a lost rated game. `show(on)` now goes both ways, and
  the bell rings because the other phone is THERE (`here()`), not because both have sat. Drills: `test/leanline.test.js` "practice draft", `tools/ui-ranked-drive.js --part 3`, `tools/ui-ends-drive.js --only ranked-bell`.
- **The search goes on by itself (v9.85, J550).** `ui/app.js` "THE SEARCH GOES ON": up to three times (`MORE`), on the page or behind a practice draft. Whoever let a bell ring out, or said "Not now", is out of the queue, so nobody meets them twice. A stopped search turns its match down: the queue forgets it
  at once (`server/referee.js` `seekForget`), and the next one starts at a new table. Drills: `ranked-bell-next`, `-gone-next`, `-four` (two people who meet), `test/serverseek.test.js` (3), and the live check asks it of the real queue.
  Since v9.91 also when the found player's phone never answers (`GONE`): a page that was killed stays in the queue for up to a minute.
- **The search is over when the other phone is there (v9.91).** The phone that had waited went on asking the queue every 20 s. The queue forgets a match after a minute, so at about eighty seconds it was given a new table, and its page let go of the
  game it was in: every ranked game found by the search from v9.85 to v9.90. Now `findOpponent` stops at `here()`, and the server answers "taken" for a table where a game has begun (`seekMine` `begun`), which also saves a page left open since then.
  `test/crowd.test.js` asks it over twenty minutes of the drill's clock; `ui-flow-drive` and `ui-ranked-drive` ask it in the real page, with a queue whose clock runs (theirs stood still).
- **What else a crowd does (v9.91, `test/crowd.test.js`):** thirty people in nine seconds make fifteen games at no more than eight calls each. A page that closes takes its search along (`leave`, sent with `keepalive`). Five searches walked away from no longer
  shut the door for two days (`seekSweep`: a new search closes every table of its player's where no game has begun; five games that BEGAN and never ended still do, and the page says so). A lost heartbeat is tried again for a minute before the search ends.
- **The door says one thing (v9.91):** how many are looking (`{op:"looking"}`, asked every 30 s while the door is on the glass), or with nobody there the hour of table night, on this phone's clock. The wait says "Nobody else is looking right now" when that is so, and since v9.96 how long you have waited (`at.since`, kept over a search begun anew and over a practice draft, whose Back leads to the search again).
- **The refereed table is gone** (v9.91, `docs/REFEREED.md`).

**B8 as built (v9.81, 2026-12-31): the board a draft deserves, and a draft against the computer.** `ui/draft.js` + `ui/draft.css` (one board for a friend, a ranked game and the computer), `ui/solo.js` (the computer's chair and the page around it),
`engine/draft.js` `tasteOf` and `eyes`. Drills: `test/solo.test.js`, `tools/ui-practice-drive.js`, `tools/ui-draft-drive.js`. **CEO** throughout; the user may overrule any of it.
- **No ten marks.** The paper asked for a rail of ten marks for the order. Each side has its two bans and three heroes at the top instead: they ARE the ten marks, the next one to be filled glows in its owner's color, and what was said is seen where it
  went (a hero flies there, a banned one is struck out). So no sentence says whose turn comes next, and the "how it works" line went. The headline comes in anew with each part of the draft (J544: the step from bans to picks was the one that had to be read twice).
- **The flip's four answers stand in two rows,** the draft and the game, because whoever takes one leaves the other row to the other player. What was called wears its owner's color.
- **The choice is a duel:** their three over your three. Yours lights up when it is said, theirs when both are open, and the sit-down brings the two together once.
- **The hero you mark while picking tells its class and life** in the grid's last free cells; nothing else explains a hero there.
- **The computer has a taste** (`TASTE` 30): a small liking or dislike for every hero, drawn anew each evening, on top of the table's numbers. `node tools/drafts.js --taste` has what it costs (about one game in a hundred) and what it buys: without it the
  same three heroes are banned 99 evenings in 100, with it each about 30, and every hero gets played.
- **The computer is a player like another.** Its words go through `reduce`, its secret choice is sealed before yours can be read (and does not hang on yours: a drill), and its eyes go over heroes it really weighed. It breathes 0.7 to 1.3 s a word (v9.82; it was twice that for an hour, and Gemini, J544, found that a word past 1.5 s drags over twelve), at the
  player's own Computer speed; there is no clock for you.
- **The game that comes of it** is an ordinary game against the computer (`ctx.kind` "draft"): the record keeps it. On the result "New draft" is the bright button and "Same three" stands beside it (v9.85, J550): the board opens at the secret choice, both threes and the first player as they were, and the computer chooses anew (a third of its taste, `LAST`).
  The draft's words ride with the game (`ctx.was`, so in the autosave too) and are said again through `reduce`; whatever does not hold is another evening. The old Rematch is one of the nine games of "Same three".
- **Where it lives:** Single player, a button beside Random. A table with a friend drafts by "Hero draft" on Create, since v9.56. On demand (`ui/lazy.js`, group "draft"): the first visit pays nothing.

**B7 on paper (2026-12-27).** Two halves, one release each: (a) `engine/draft.js`, pure, with its drills and a computer that drafts; (b) the lobby and two phones. The board is B8.
- **The state** is one list and two small records: `{first, turn, log: [{seat, k: "ban" | "pick", h, auto?}], choice: [seal, seal], open: [hero, hero]}`. Whose step it is and what may be done are READ from the
  list's length, never stored, as `lobby.stepOf` does. The ten steps are one table: ban ban ban ban, pick pick pick pick pick pick, the seats taking turns from `first`.
- **The words:** `{t: "draft", n, seat, k, h, auto?}`, where `n` is the list's length when it was said. The same `n` again is a duplicate, a later one is refused, so the reducer keeps the lobby's promise:
  a replay changes nothing. `h: null` is a ban let go; a pick is never null.
- **What may be picked:** a hero nobody banned and this seat does not hold. A hero the other seat holds may be picked once a seat (the one mirror). What may be banned: anything open. **With all 17: 4 bans leave 13,
  and six picks never run dry**; a drill asserts it for the smallest pool a rule sheet allows (`ban` on the sheet takes heroes away first), and a sheet that leaves fewer than 8 cannot hold a draft. (Nine: see above.)
- **The flip.** Nobody throws (RULING, user, 2026-12-03: rock, paper, scissors is retired there). The seal and opening the lobby already makes for `first: "random"` name the winner. The winner takes ONE of four
  things: draft first, draft second, start the game, or play second; the other player chooses in the pair that is left. 15 seconds; silence takes "draft first", then "play second" (**CEO**).
- **The secret choice:** sealed like a throw (`SHA.makeCommit` over seat and hero), opened when both seals are in. Then `heroes` and `first` are set in one move, and the lobby goes on at `board` as it does today.
- **Out of time** is said by the phone whose time it was, as in a game: the ordinary word with `auto: 1`. "The one you play most" is only known to that phone, so the other one checks that the pick is legal and no
  more. A phone that says nothing at all is not a default but a silence: 45 s and "X is not answering. You may leave" (v9.50) until the judge can time it.
- **The hole to close in (b).** The server first hears of a game at `commit`, which comes after the sideboards. "Walking out of a draft is a loss from the first ban on" needs it to hear sooner: both phones sign the
  draft's log by the heads of `engine/heads.js` from the first ban, and `commit` splits in two, the keys before the draft and the decks after. The same step gives a ranked throw its missing clock.
- **The computer drafts** from one small table made by `tools/matchups.js` (17 by 17 win rates, about 1 KB, generated, on demand). A ban takes the best open answer to what the foe would like to hold; a pick
  adds the hero with the best WORST matchup against what the foe holds; the secret choice is the best answer to the foe's three, mixed over the top two by the seeded rng so that it cannot be read. No card text.
- **Drills:** every order of the ten words replayed twice lands in one state; a hero banned, held, or a second mirror is refused; no path runs dry; both phones' states are equal from either seat; a
  thousand computer drafts with 0 refusals; a choice opened early, late, or not matching its seal is refused in words.
- **On the rule sheet** a draft is `heroes: "draft"`, a fourth value beside own, same and random, so the Pub's Create gets it for nothing (LOBBY_V and the sheet's version move once).

### 4.4 Seasons

- **A calendar quarter** (**CEO**). Shorter and a small crowd never fills it.
- **Soft reset:** your new rating is halfway between your old one and 1200. Your first game of the season makes the row, so no job runs at
  midnight. The season is worked out from the date in New Zealand (`engine/nz.js`; user, 2026-12-27) at the database's moment.
- **Kept:** every past season's final standings, for reading. A top-three finish is a line on your record for good.
- **One rating** for duels and cups (RULING, user, 2026-12-03). Games played before launch become "Season 0".

**As built (v9.84), AWAKE since 2026-12-31** ("start the 'alpha' season!", the user). The database half is `server/supabase/016_seasons.sql`, run once on the live project; no rating and no result was lost. Season 1 is called "Alpha season" on the page (`ui/circuit-view.js` `seasonName`), every later one by its number.
- **The rule lives in one place, the database.** `season_first()` names the quarter that is Season 1 (2027, January to March). The page is told a season's first and last moment and never works them out.
- **A player's first recorded game of a season** closes their last line (table `standings`), halves the distance to 1200 once however many seasons they were away, and starts the record at nothing. Reading writes nothing.
- **The ladder page:** one line, "Alpha season · 40 days left", with an arrow to the season before ("Season 0 · final") and the rule behind the i. Finishes among the first three stand under your place for good.
- **It was woken in this order:** 1) no ranked table in play (`node tools/dbcensus.js`); 2) run `016_seasons.sql` once, whole, through the Management API (it checks itself and leaves nothing behind); 3) `node tools/livecheck.js`. No release and no
  deploy goes with it. If the launch slips past the end of March, change `season_first()` first.
- **Proof, offline:** `tools/sql-pglite.js` (001 to 016 twice, 40 seasons against `engine/nz.js`), `tools/sql-sab-016.js` (12 sabotages), `tools/supabase-rehearse.js` "seasons", `test/serverladder.test.js` (10), `test/serverladderphone.test.js` (d),
  `tools/ui-circuit-drive.js --only flows --screen season`.

### 4.5 Cups of 4 and 8

- **Rulings (user, 2026-12-03):** single elimination, one game a round; the whole group drafts together with no mirror limit; one ban each,
  may be skipped; first round of picks 2 heroes, last round 1; random order; 30 s a pick; everyone secretly picks 1 of their 3; the whole
  bracket is revealed at once.
- **CEO:** all bans are made at the same time and shown together (one wait of 30 s instead of eight).
- **Ready check, no-show, not enough people:** "The ranked one, as built" below. Casual: the computer takes the empty chairs.
- **Between rounds:** the bracket, live, and a practice game if you want one. Results are pushed to the phones, never polled.
- **How long:** at 15 minutes each a round is at most about 50 minutes and more likely 20 to 25, so an 8 is an evening. Question 3.

**As built, the rules and the solo tournament (B10's first half and half of B11, v9.87).** `engine/cup.js` (its header is the reference), `ui/cupdesk.js` (the desk: who says what and when), `ui/cup.js` + `ui/cup.css` (the start, the draft, the bracket), on demand.
Drills: `test/cup.test.js`, `test/ui-cup.test.js`, `tools/ui-cup-drive.js`. On screen it is a "tournament", never a cup. **CEO** throughout; the user may overrule any of it.
- **One file of rules, three callers:** the page alone with computers (it is its own judge), a friends' table, ranked. A tournament is a list of words (seal, open, pick, end, out) and `reduce` refuses everything else in words. For people the SERVER should keep the list in order: with four or eight phones nobody else can say which word came first.
- **How a game ends:** the judge's word, or two players who agree, or one who says "I lost". A draw is played again with another deal; after three of them a coin decides. A chair whose player has gone is asked nothing and stops nobody.
- **A pool of n + 3 heroes** is needed (every way the bans can fall was counted), so a tournament of eight cannot bar more than six of the 17.
- **Computers want different heroes.** Left alone, seven of eight brought Prism: a hero loses worth in a computer's eyes for every chair that already holds it (`CROWD`). Seven computers bring four to seven different heroes now.
- **The other tables are real games,** played by the computer's quick hand in both seats out of the tournament's own seed, a few milliseconds at a time while you look at the bracket, and worked out again when they are watched. Nothing of them is stored.
- **No result is told before its time.** While you are in it, a round's results come in when your own game is over; once you are out, "Show results" tells the next round, so every table can be watched first. Watching one to its last move tells you that one; leaving it early tells you nothing (J579, `seen` in ui/cupdesk.js), and its life line is drawn as far as you have got (J576; `ui/replay.js` `Line`, `veil`).
- **It waits.** One tournament is kept on the phone, in the middle of a word or of a game; Back asks nothing, End asks once. It is counted when you are out or have won ("Won 1 of 3").
- A deck seed (`seedOf`) is for games a page plays by itself, NEVER for a game between people: the salt is public.

**The server's half, as built (v9.87; awake since v9.88).** `server/cuproom.js` (its header is the reference), behind `{op: "cup"}` of the one function; `test/cuproom.test.js` (each rule sabotaged). **CEO** throughout.
- **No migration.** A room is one row of the table store, "cup-" and its code: it has a version, two people who write at once are both heard (whoever lost the race is tried again on the new row), and it is forgotten after two days.
- **The server keeps the secrets.** A phone tells it its ban and its choice; it seals them, and opens all at once when the last is in. A phone that dies after its word holds nobody up.
- **The clock needs no watchman:** whoever asks after the time finds that the word was said (no ban, a good hero). 30 s a word, or none.
- **The computer sits in every empty chair** when the host presses start, and drafts on the server from `data/matchups.js`.
- **A game between two people is an ordinary friends' table.** Both chairs are told the same `tag` (and nobody else, and never in a push), and who opens it. Next: from the tag both phones make the table's code and the key of its second line, with the sheet {`heroes: "own"`, `first: "host"`} and the hero the draft gave.
- **An end is what the two say:** both agree, or one says "I lost". Where they do not, the host says (`rule`), or has it played again. The host also empties a chair whose player has gone (`put`). A friends' tournament is built on trust, as a friends' table is.
- **A host whose phone died holds nobody up** (v9.88): what only the host may do is anybody's after three minutes of silence (`leads`), and the host's again as soon as they are heard. A host who plays says so once a minute (`ui/friend.js` `cupBeat`).

**The phones' half, as built (v9.88).** Multiplayer, the Pub's door, "Tournament". `ui/cupnet.js` (the desk of a room: the same questions as `ui/cupdesk.js`, answered by the server) and `ui/cuphall.js` (its pages); the draft and the bracket are the solo tournament's own (`ui/cup.js`). `test/cupnet.test.js`, `tools/ui-friends-drive.js`. **CEO** throughout.
- **Four pages:** a name where there is none, 4 or 8, the chairs ("Send your friends the link", `play.html?cup=CODE`), and "Waiting for Ada" at the table. The link names the room and nothing else; whoever has it may sit down until it begins.
- **What a phone keeps** is its chair (`dawnblade.cup.room`: a key, so it is in no backup, no report and no log). A page that is loaded again is back at the same board, and an end that was not heard is said again.
- **My word is on the board at once** and is repeated until the room has heard it. A word that was marked and not said is said when the time is up. The computers' picks are shown one by one, as in the solo tournament.
- **The table:** both press Play. Whoever begins opens it, the other phone calls once it stands, and it is a friends' table like any other: Standard rules, no clock of the judge, a phone call costs nothing. Back leads to the bracket, and "Go on" to the game.
- **Nobody comes:** after three minutes alone at the table "Go through". Somebody vanished in the middle of a game, or against a computer: whoever leads taps that game, "Who goes through?". A gavel stands on every game that may be settled so (v9.89), and on their screen alone.
- **The games between two computers** are told by whichever phone has nothing left to play this round, and can be watched. A game between two people is theirs alone.

**The ranked one, as built (v9.94; the user's yes, 2027-01-02).** Ranked's second button, "Tournament". `server/cuproom.js` "THE RANKED ONE" (the reference), `server/referee.js` `cupTools`; on the phone `ui/cuphall.js` `Gather` and the same desk, board and bracket as above. `test/cuprank.test.js`, `tools/ui-rcup-drive.js`. **CEO** throughout.
- **Nobody's room.** One tournament gathers at a time. A signed-in player with a name taps once and has a chair, the same one from every phone of theirs; the next tournament opens when this one begins. The button says how many wait, and while anybody does nothing else about it is told.
- **Eight chairs, and four are enough.** It begins when the eighth sits down, or three minutes after the fourth. Empty chairs are byes: no computer ever plays for a rating, and a round that is nothing but byes is not drawn.
- **Are you here?** 30 seconds. Whoever does not say so has lost the chair; with four left it begins, with fewer it gathers on. Until then a practice draft, and the bell rings behind it. A phone that was not heard for two and a half minutes has no chair.
- **Every game is a ranked table of its own,** with the clock, the judge and the two heroes the draft gave. The server makes it, keeps its two chairs for those two players, and hands each of them its code. Whoever begins has the first chair, as the bracket says.
- **The judge's word is the result.** No phone says who won, nobody settles a game. The two phones ask the room every 2.5 s after their last move until it has the word; anybody's look brings it in.
- **What moves a rating:** every game that was begun, and nothing else. A bye and a no-show move none. Getting up in the middle of a game loses it.
- **Nobody comes:** two minutes alone at the table, then "Go through". Where neither came for twelve, both are out.
- **Out is free:** whoever was beaten may sit down for the next tournament at once, while this one plays on.

### 4.6 The computer at a casual cup

Its seat runs on its opponent's phone, so that phone could read its hand. Fine for fun, and why no rated game ever has one.

## 5. A save that follows the player (recommendation; do not build before the user says yes)

**Yes, and sooner than the cups.** Safari deletes what a site stored after seven days of use without a visit
([The Register](https://www.theregister.com/2020/03/26/apple_relax_were_not_totally/)); a Home Screen icon counts its own days. A stranger
who plays in Safari and comes back after a holiday may find the campaign gone. That is worse than any missing mode.

- One sealed blob per player, at most 64 KB: today's backup file (`ui/backup.js` `KEEPS`), encrypted ON THE PHONE with a key made from the
  secret id. The server keeps bytes it cannot read.
- Written after a game, at most once in ten minutes; read when a phone with the same identity starts. Two phones: the file's own merge rule.
- Off until the player turns it on, asked once, after the first win: "Keep this safe if your phone forgets?"
- **Needs the user** (question 2): their ruling is that the secret id leaves the phone only with a ranked result. This sends a hash of it,
  as ranked does, but outside ranked.

## 6. The build order

One release per step, each through the full gate. None opens multiplayer to the public.

| # | step | what is there afterwards | model · effort |
|---|---|---|---|
| LB ✅ v9.23 | **The look-back** over v9.19 to v9.22, plus section 3's items 2 and 3 as words and a link | the waiting screen tells the truth; a friend taps a link | opus · medium |
| B1 ✅ v9.24 | **The clock in the engine:** `engine/clock.js`, the default for every kind of step, LAST LIGHT, thinking time kept on this phone | the rules of time, drilled, with no network | opus · high |
| B2 ✅ v9.25 | **A game survives a phone call:** saved lean games, both phones redial | friends' tables stop dying | opus · high |
| B2b ✅ v9.26 | **The second pipe:** the same frames over the server's broadcast channel when the direct link will not form | two phones on networks that cannot reach each other play too | opus · high |
| B3 ✅ v9.28 | **Signed heads and the clock on the wire** (WIRE_V, LOBBY_V, the record) | a game that stopped in the middle can be judged | opus · high |
| B4 ✅ v9.31 | **The judge's clock:** `call`, heroes at `commit`, settling a split | silence has a price; honest games pay nothing | opus · high |
| B4b ✅ v9.32 | **A ranked table plays to the clock:** rope and 15 minutes on for two people (B1's rules, B5's drawing, both seats), what the judge says in words | a timed game between two people is whole | opus · high |
| B4c ✅ v9.36 | **The ranked line:** the redial, the second pipe and the kept game (B2, B2b) at a ranked table too | a ranked game survives a phone call | opus · high |
| B5 ✅ v9.29 | **The rope on the page** and the practice clock | the user can feel it against the computer | opus · medium |
| B6a ✅ v9.45 | **The table's rules:** one rule sheet in the lobby, the clock and the record; life, heroes, sideboards, who starts, rope, match clock (LOBBY_V, RECORD_V, both phones) | a friends' table can play by its own rules | opus · high |
| B6b ✅ v9.46 | **The two doors, and the Pub:** Create, Join, the list, waiting that never stops play. The list is open to everybody since v9.53, with a password as an option | one person online has a good evening | opus · high |
| B6c ✅ v9.49 | **Another round between two phones:** best of 3, winner stays, open hands, take back a move | a table is an evening, not one game | opus · high |
| LB ✅ v9.50 | **The look-back** over B1 to B6 | every way a table can end says what happened and what to press | opus · high |
| B7a ✅ v9.55 | **The draft, pure:** the reducer, a computer that drafts, a census | every order lands in one state | opus · high |
| B7b ✅ v9.56 | **The draft at a friends' table** and in the Pub's Create, on a plain board | twelve words and a secret choice survive a phone call | opus · high |
| B7c ✅ v9.58 | **The server hears of a ranked game before its draft:** the keys first, the decks after; the judge's clock on a word that is owed | walking out of a ranked draft can be judged | opus · high |
| B8 | **The draft board** and the practice draft: SHIPPED v9.81 (4.3 "B8 as built") | playable alone, and between friends | opus · medium |
| B9 | **Seasons** (a migration), and Ranked becomes the draft: the draft SHIPPED v9.83 (4.3 "B9, first half"); seasons BUILT v9.84, AWAKE since 2026-12-31 (4.4 "As built") | the Ranked door is what 4.0 says | opus · high |
| B10 ✅ v9.88 | **Cups:** the bracket reducer (v9.87) and the server's room (v9.88), 4.5 "As built" | | opus · high |
| B11 ✅ v9.94 | **Tournaments on the page**: against the computer v9.87 (Single player); with friends v9.88 (the Pub's door), the computer in empty chairs; ranked v9.94 | the shape is whole | opus · medium |
| B12 ✅ v9.90 | **Every mode on two phones**, both engines and one of each, then the launch list ("The walk", below) | ready for the user's word | opus · medium |

B5 may go before B2 if the user wants to feel the rope sooner: it needs only B1. Section 5 goes after B6 on a yes.

**B1 as built (v9.24), where it says more than section 2** (`engine/clock.js`, its header is the reference; `test/clock.test.js`):
- **A step is a decision.** An action that can be taken back (choosing a pitch, a blocker, opening a payment and cancelling it) keeps the same rope and the same free 2 s. The first payment in a decision leaves at least 30 s.
- **A log entry is `[seat, action, seconds, isDefault]`.** `clock.playEntry` runs one entry through the reducer and the clock; a whole log is folded entry by entry (`test/helpers/foldlog.js`); `playDefault` plays a default to its end; `burn` says candle, default or lost; `look` is what a screen draws.
- **Both under 30 s stops both clocks that very second**, inside a step too, so neither falls to 0:00 there. The decision in progress keeps its rope and candles; 15 s begins with the next one.
- **LAST LIGHT is no action** (a player ahead on life would send it): `playEntry` calls `judge.lastLight` when the seconds say so. A cup game level at the end plays on turn by turn, at most four, then the dice.
- **A clock ending is `{winner, how: "clock"}`**, with `light: true` when Last Light decided it; level is `winner: null`. `timeout` can only lose the game of the seat that sends it.
- **Thinking time** (`ui/think.js`): per kind of decision, how many took under 2, 5, 15, 30, 45, 75 s and longer, in the finished game's record (`games[].think`). B5 shows it on the pad and can set the numbers from it.

**B2 as built (v9.25)** (`test/leanreturn*.test.js`, `test/ui-rejoin.test.js`, `test/room.test.js`; the real thing: `tools/ui-link-drive.js`, "a phone call"):
- **The save** (`ui/friend.js`): one slot, written BEFORE the frame it covers leaves the phone. It holds the lobby, this seat's `deckSeed`, the log, the step still out and its number. No game state: the copy is dealt again and the moves replayed, each against its agreed hash.
- **Whoever is behind catches up** (`net.js` `createLeanSession`): HELLO says how far the guest is (`have`, `hh`) and gets only what is missing. A RESTORED host may be the one behind (a killed page can lose its last writes); it asks (`need`) and takes those moves from the guest once, before it plays. Its own among them need its own signature (B3).
- **The line** (`room.js` `hold`): a heartbeat every 4 s, given up after 13 s of silence, dialled again at 1, 2, then every 4 s. A new line opens only with a secret made from the lobby's two seeds. The host claims its id again with its first `token`.
- **Not covered:** a phone that dies in the LOBBY (the throw, the sideboard) still loses the table; a finished game whose last move never reached the other phone needs the winner's page still open; ranked lean tables keep their old rejoin (they are B4's).

**B2b as built (v9.26)** (`engine/pipe.js`; `test/pipe.test.js`, `test/ui-rejoin.test.js`; the real thing: `tools/ui-link-drive.js --pipe`, and `--live` over the service itself):
- **Shaped like PeerJS**, so `room.js` keeps one copy of who may come back, the redial and the heartbeat. The guest calls direct for 8 s, then over the pipe, then direct once more; a line lost later is tried both ways in turn. The host keeps both doors open while nobody sits across from it, and a line counts only once the friend has spoken on it.
- **The secret.** The link is `?join=CODE#k=<128 bits>`: what follows the # is never sent to a server. The channel's name and the AES-GCM key are both made from it. Once a game is dealt the line moves to a secret made from the lobby's own, so the link's key opens nothing after that and no key is kept in the slot. A line has a random half from each phone: a recording opens nothing.
- **Nothing lost, nothing twice:** frames are numbered and answered; what is said in one breath travels as one message. Measured in the drive: about 135 messages for a lobby, 22 moves and three returns (each counts twice at the service: sent and received), 40 to 80 ms each way.
- **A host that comes back says so** ("up"), so its friend learns of a killed page at once and not from 18 s of silence.
- **Not covered:** a link without its key, and a page without WebCrypto (plain http), have the direct line only. Ranked lean tables do not use the pipe yet (B4's). The service sees sizes and times.

**B3 as built (v9.28)** (`engine/net.js` `createLeanSession`, `engine/heads.js`, `ui/settle.js`; `test/leanclock.test.js`, `test/heads.test.js`; the real thing: `tools/ui-link-drive.js`, "the time"):
- **The clock rides the log.** A commit carries `s` (whole seconds beyond the free 2, left out at 0) and `d: 1` for a default. The mover's phone measures by the wall, from the moment it saw the decision open; a page that was killed remembers when that was. Both copies fold `clock.playEntry`, and the hash they agree on after every move covers the clock.
- **What time does to a game is agreed in the lobby** (`lob.clock` = `{match, rope, cup}`, the host's hello). **All three are off at every table today:** the seconds are counted and agreed, and nothing ends by them until B4 switches them on. The page can draw them since B5.
- **The replay folds the seconds** (`auditLean`, `auditRecord`; `engine/clock.js` is in the server's bundle), so LAST LIGHT and a clock's ending replay. RECORD_V 2: the record holds the clock's options, both keys and entries of `[seat, action, seconds, 1]`. A record of version 1 is refused in words.
- **Drift** (a gap over 5 s between the two phones' measures) is kept beside the game (`sess.proof().drift`) and rides a HALF record only: two full records must be byte-equal. Moves told again after a dropped link are not measured.
- **A key per game** (ECDSA P-256; Ed25519 is not in every browser). The public half crosses with the deck commitment (`lob.pks`), goes to the server in `commit` (`pk`, required there), and stands in the record. The private half lives in the friend's slot.
- **The head** is `{n, c, on, k}`: move number, chain, the seat waited on, and per seat `[match left, used, candles, defaults]`. Each phone signs it after every move (a burst once, at its end), sends `head`, and keeps the other's newest.
- **B2's trust gap is closed.** A restored host takes back its own moves only as far as its own signature vouches; an unsigned one is cut on both phones and play goes on. A host that "forgets" a move it signed is not followed: the friend's phone stops there.
- **A page without WebCrypto** plays a friends' game unsigned, on the old trust; a ranked table refuses it.
- **Not yet enforced, for B4:** nothing refuses a move played after its rope and candles are gone, or a third default that does not end the game; the ranked table does not yet insist on its own clock options; the server stores the keys but checks no signature (`DawnHeads.verify` and `text` need neither private key; `engine/heads.js` joins the bundle in B4).

**B4 as built (v9.31)** (`engine/court.js`, its header is the reference; `server/referee.js` `opCall`, `leanClaim`, `verdict`; `net.js` `stand`, `hear`; `ui/settle.js` `watch`; `test/leanjudge.test.js`, `test/ui-leanranked.test.js`; in Deno: `tools/supabase-rehearse.js`). Where it departs from section 2, **CEO default, user may overrule**:
- **2:00 of silence in the whole game** is one number, `court.js` `T.TOTAL`. Silence on question 1 meant the default.
- **`call` and `here` are one op.** A phone shows its WORD: its signed head, the other's newest signature, the moves the other has not signed for, and its own next step when the other has not taken it. The server checks signatures and the chain, reads a clock, replays nothing. The other seat is poked on its own channel (no contents) and asks.
- **A HOLE IN 2.6, CLOSED: "a false alarm costs the called phone a second" was untrue.** "I am here" alone did not stop the clock, so five calls made the moment a player began to think would have eaten their two minutes inside their own rope. A called phone now says how much of its time is left (165 s at most, once per position, 15 minutes a game) and none of that is charged.
- **A second one: cutting the line won the game.** A lean move needs both phones, so a player whose foe hung up could not move and would have "gone silent". A phone in that spot shows its signed STEP, and then the other owes the answer. `hear` finishes the step with this phone's own reveals, so a game whose line stays cut goes on through the judge (drilled).
- **Five calls a seat, 40 s apart; after that ten minutes apart,** not refused: a cap would have let a phone stall for ever once it was used up.
- **Two stories** (a head that does not fit the other's, or a move the page cannot play): both pages send their half record by themselves, and the server replays both. False: loses. Both true: the longer game, but a move by the shorter phone's seat counts only as far as that phone's signature vouches for it. A game still going has a place where it `stands`, and goes on from there. Two such verdicts a seat.
- **A lone half** waits 2:00 only when the other seat has signed that the game is over, else 2:00 and a whole rope with both candles (4:45): that player may be asleep through the foe's turn, owing nothing.
- **Requests:** none in an honest game (drilled), beyond one silent look when a single decision runs past 90 s; three for a call that is answered.
- **An awake phone says what is left of its rope and candles** (since v9.32, when every ranked table has them; before that always 165 s).
- **Left for B4b (done in v9.32, below) and B4c:** the ranked table insisting on its own clock options; a move played after its rope and candles are gone; a third default that does not end the game; the pipe, the redial and the kept game at a ranked table; words on the screen (`emit({t: "judge"})` says who is timed); the pictures against the clock (B5's question below).

**B4b as built (v9.32)** (`clock.js` `late`, `most`; `net.js` `timed`; `lobby.js` `ranksTo` (the Standard sheet since B6a); `ui/pair.js`; `test/leanrope.test.js`; the real page: `tools/ui-flow-drive.js --only modes --mode "server clock"`). Where it says more than section 2, **CEO default, user may overrule**:
- **The clock is not negotiable.** A ranked host says `{match, rope}` in its hello, a guest leaves a table that says anything else, and the server rates no record and hears no claim without it.
- **What is refused, by both phones as it happens and by the server's replay:** a move played when its free seconds, rope and candles were gone; a third default (only `timeout` is left); a default before the time was gone; a default that is not `judge.defaultFor`. The last is checked on a phone only where the board is public to it (the open action phase) and by the replay everywhere: "the clock did it" must never excuse a choice. Drilled that an honest default is the same on a phone's own copy and on the whole game, in every hero's chair.
- **The pictures run on the player's clock** (B5's question). Measured on v9.31, 52 decisions of three games: the story after a decision opens lasts 25 ms at the median and 3.1 s at the 75th percentile. Two of its seconds are free, and **at 4 s it is cut short** and the table stands ready. Holding the clock for the story would have let a slow phone, or one that says it is slow, stop time.
- **A page that slept** plays its default the moment it wakes and at most one of them; the next decision is whole. At a table with a person defaults are played on a hidden page too: the other player is waiting.
- **A press is in time if the finger went down in time** (J265): a button that is held to act counts to the press. Never more than that button's own time and 0.4 s.
- **What the other sees:** their minutes under their life, and in their last 15 s their cord on THEIR edge of the seam with "Viserai decides 11" beside it.
- **The judge in words** (`Bench`): the line is down (after 2.5 s) · the judge is timing them, with the time (after 3 s, so a mere lag says nothing) · the judge is timing YOU (at once) · the two phones do not agree. It covers no button and stops no finger. No "leave" on it: the Menu's concede is the way out. The old "Waiting for" panel no longer covers a ranked table, because moves go through the judge while the line is cut.
- **The board ends when the judge ends the game,** also on the phone that came back too late: "Your phone was quiet for too long". A game nobody can settle says NO RESULT.
- **A phone whose own replay fails says so with its record** (`check`), and the server then always replays. Both phones write down the same log, so without that word nine in ten games with a false default in them would have been settled unread. Such a game is `disputed`: no rating moves and nobody is named, since both signed that log. Naming the seat that broke the clock is open work.

**B4c as built (v9.36)** (`ui/line.js`, the line of both kinds of two-phone table; `ui/settle.js` `lone`; `net.js` `alone`; `test/leanline.test.js`; two real pages: `tools/ui-ranked-drive.js`). **CEO default, user may overrule**:
- **The line comes back by itself**, direct or over the second pipe, as a friend's does (B2, B2b). Nothing ever covers a ranked table meanwhile: moves go through the judge, and the clock runs.
- **The key of a ranked pair's second pipe comes from the server**: made with the table, handed only to a seat that joins it, used until the game is dealt; after that the two decks' own seal (`lineKeys`). A friend's comes in the link instead.
- **The kept game** has a slot of its own (`…friend.ranked`), beside a friend's. It holds the seat's key at the server too, so a page that comes back claims its chair without signing in. Never in a backup. The title offers it before a friend's: its clock is running. It stands until the SERVER has settled the game, so a page that died on the last move still opens its deck.
- **The chair before the board.** A page that comes back asks the judge first. A game that ended while it was away opens on its result, with the rating's move, and is never dealt as if it went on.
- **Away costs what it would have cost awake:** the rope and candles of the open decision, at most one default, the minutes. The judge's own 2:00 of silence is what loses a game.
- **When a page that came back may play with no line:** its phone may have lost its last moves, and playing one of them again differently would be two signed stories. So it waits 25 s, telling the judge where it stands (which pokes the other phone); at once if the judge is timing that very move. A page whose line merely dropped waits 3 s; one with a line that answers and never lets it move, 10 s, and the third time in one move it stops listening to that line. A page told that moves of its own are missing waits for the line however long that is.
- **With the line down a step is shown to the judge after 3 s**, not 15; the other player's clock still starts at 15.
- **Two builds at one table** (an update landed between a page's two lives) play on through the judge instead of stopping.
- **One game, one window:** a second window takes the game, and the first lets go of the server as well.
- **Known limits:** a page lost before the game is dealt still loses the table. A phone that lost its last writes, with every way to the other phone gone for good, cannot be given its moves back by the judge and loses by silence (neither has been seen).

**B6a as built (v9.45)** (`engine/house.js`, its header is the reference; `ui/house.js`; `test/house.test.js`; two real phones: `tools/ui-link-drive.js`, "the rules"). **CEO default, user may overrule**:
- **The sheet:** `{life, head, headTo, rope, match, boards, first, heroes, ban}`. The host's hello carries it (LOBBY_V 7), the record too (RECORD_V 3); a sheet that is not in the one spelling refuses the table in words. Ranked is the Standard sheet and no other, asked by the lobby's `ranksTo` on both phones and in `server/referee.js`.
- **Four ready-made tables:** Standard · Quick (10 life, fast turns) · First game (no clock, and open hands since B6c) · Chaos (random heroes, no sideboards). A phone's first friends' table is Standard, so it has a clock; the last table opened is remembered.
- **The three ropes:** slow 120 / 75 / 45 s and a 60 s candle, normal 75 / 45 / 30 and 45, fast 40 / 25 / 20 and 20.
- **A friends' clock stands still while a phone is away or its page is hidden** (`net.js` `rest`). There is no judge at a friends' table, and a call from the dentist is not a loss. A player who is awake is timed as in ranked: the third default or an empty match clock loses.
- **The friend's order:** the link connects first, then shows the rules, then asks for a hero. "The same hero" is the host's; "random" is drawn by each phone for itself, from the heroes allowed; "chance" lets the winner of a throw nobody made start.
- **The table waits:** before the deal a friend may leave and come back, or another may come, on the same link. A friend's phone dials again three times by itself.
- **House rules** (life, head start) earn nothing: `g.house` in the history, left out of every count.
- **Not in the sheet yet:** heroes "from a list" (the ban says the same from the other side). Rounds, the next round's heroes and open hands came with B6c. Who can sit down and new players are not rules of the game: they came with B6b and are not in the sheet.

**B6c as built (v9.48)** (`ui/round.js`, `ui/nettable.js`, `ui/openhand.js`, their headers are the reference; `test/round.test.js`; two real pages: `tools/ui-round-drive.js`). **CEO default, user may overrule**:
- **The sheet grew once:** `rounds` (1, 3), `next` ("any", "loser", "same"), `open`, `back`. LOBBY_V 8, RECORD_V 4. `back` reads `true` since v9.49.
- **Another round** needs both to say yes, and either may take it back ("Not yet"). It is played on the line that is there, with new decks, new seeds and new keys. Each game is one line in each phone's history; the match is only said.
- **Who starts.** The tournament rules, 3.3: "If it is not the first game of a match, the Player who lost the previous game of the match is the Player who chooses; or if the previous game ended in a draw, the same Player as the previous game chooses." Here that holds for every further round, a new match too. A table whose own rule says who starts keeps it.
- **Best of three** is two wins; a draw counts for nobody. Inside a match both keep their hero, unless the sheet lets the loser change. Between matches the sheet's `next` rules.
- **Between two games** the table stands an hour. A page loaded again comes back to it with the score; a round only one phone began is no round, and both stand between two games again. Leave tells the other phone, and neither is offered the table again.
- **Open hands** is a house rule (it earns nothing). Each phone says its own hand and arsenal after each change. It is shown and nothing else: no rule reads it, and the copies of the game stay masked. Never the deck seed, which would open every draw to come.
- **Take back a move (v9.49; `engine/back.js`, `ui/takeback.js`, `test/takeback.test.js`)** is a house rule (it earns nothing).
  - *It is itself a move in the log:* `{t: "back", to, at}` puts board and clock where they stood after move `to`. Each phone remembers its own copy of every board, so nothing hidden is sent. The log only grows, so signatures, a page loaded again and the audit of the whole game need nothing new.
  - *Neither can do it alone.* The one who is asked plays it, and the other phone takes it only for a move it asked back (kept over a reload, for the yes may come while its page is gone).
  - *What it is:* the asker's newest own choice, with the price paid for it and all that came after. Asked again, the one before. Not a move the clock made, nor a pass with nothing to play.
  - *What was seen is not unseen:* no move back once a deck has changed (its length, or pitched cards went under it: both phones see that; card for card only on the asker's own, v9.52), the other player has shown a card, chance was asked (the game's seeded stream moved), or the asker looked at the top of their deck. That last one only the asker's phone can know; the rest both phones check.
  - The clock rests while the question stands. The notepad, the log and Look back forget what was taken back; Look back shows the game as it was played in the end.
- **"Not now" is said (v9.49, J334).** A host who shuts the table while a friend is at the door says `{ch: "no"}`; the friend reads that their friend is not ready, and no button dials a table that is gone.
- **Known limits.** A changed page could show a false hand; it can play no card it does not hold. A phone that never got its game's last move believes the other one's word about how it ended (a friend's game, no rating). The line's secrets are the first game's for the whole evening, so each phone always knows the other.

**LB as built (v9.50): the look-back over B1 to B6.** Two phones, walked from the link to the last leave, at 390x664 and 320x568, and every way out taken on purpose (`tools/ui-ends-drive.js`,
two real pages each, `--tell` prints what stood there; `test/ends.test.js`). No new feature. What it found, and what now holds:
- **A phone that dies before the first card is noticed.** The kept line of B2 starts at the deal; before it, a phone whose battery died at the throw held the other one for ever. Now both sides ask
  "still there?" from the first moment, and 30 s without a word is an answer. A page that is put away says goodbye and is noticed at once.
- **A ranked player whose opponent left before the deal** stood at the throw for ever. They read "The other player is gone", that nobody gains or loses anything, and may look again.
- **A third phone at a full table** hears that the table is taken (the host's word on the line, `full`), not that it is not open.
- **The host learns that the friend left**, and that the same link opens the table again. **A page that calls again** says so, instead of showing the failure between two calls.
- **A player who is there but does not throw** has no clock before the deal. After 45 s the other one reads "Not answering. You may leave". (B7c, v9.58, gave a ranked game its limit there: 30 s a throw, and silence before the first card loses.)
- **One word for one thing:** *the connection dropped* (never "the link", which is what a friend taps), *left* (they said so), *away* (their phone is silent, the game is kept), *gone* (ranked, before the deal).

### The walk (B12, v9.90)

Every way in, and the drive that plays it with two real pages over a real line, to the end. **C** two Chromium pages (an Android or a desk), **W** two WebKit pages (iPhones), **M** one of each
(`--engine mixed`, and `mixed2` with the iPhone as the host): the commonest pair of friends there is, and until v9.90 no drive had ever seated it. **Direct** is phone to phone, **pipe** the second way over the
server's channel. WebKit cannot form a direct line in our container, so W and M run over the pipe; Chromium runs both (`--pipe`).

| what two people do | the way in | the drive | who |
|---|---|---|---|
| one game, the printed rules or the host's own | a friend's link | `ui-link-drive` | C W M |
| the rules nobody had played: 30 life and a head start for the host, no clock, fast turns, 10 or 25 minutes, no sideboards, one hero for both, dealt by chance, who starts by rule or chance, the loser changes, nobody changes; and a phone that falls asleep until the clock has lost its game | a friend's link | `ui-walk-drive` | M |
| a hero draft | a friend's link | `ui-draft-drive` | C W M |
| best of three, another round, open hands, a move taken back, a page loaded again between games | a friend's link | `ui-round-drive` | C W M |
| a stranger's table: the knock, the bell, a password, somebody quicker | the Pub's list | `ui-pub-drive` | C W M |
| a ranked draft and its game, signed in, judged and rated; rejoin; a minute away | Ranked, Draft | `ui-ranked-drive` | C M |
| a tournament: two people, two computers, the real room | its own link | `ui-friends-drive` | C W M |
| a tournament of four people: two tables at once, the final between the winners, one champion on four phones | its own link | `ui-friends-drive --part crowd` | C M |
| every way a table can end, 57 of them | all of these | `ui-ends-drive` | C W M |
| a game that was sent | `#g=` | `ui-send-drive` | C W |

**A new value of a rule needs an evening here**: `test/house.test.js` reads the drives and names a value nobody plays.

**The same game on both phones.** Each phone runs the rules itself, so the engine must come out the same in every browser and in every language. `test/samegame.test.js` plays games with every sort done another way
(a comparator that says NaN or contradicts itself is named with its line) and reads the loaded scripts for what an older iPhone cannot parse; `tools/ui-same-drive.js` plays the same seeds in the real browsers, Safari 16.0's own engine among
them where it is installed. What an iPhone may be: **iOS 16.0 and later, played on that engine; iOS 15, by a copy of the page without what it lacks** (`--engine ios15`).

**What no drive can tell:** two real phones on two real networks (job aid 120); a direct line between iPhones; eight people in one tournament (`test/cuproom.test.js` plays eight seats, pages play four); a Pub with a crowd in it.

### The launch list

1. **The Ranked door: open** (RULING, user, 2027-01-01: "launch if you're ready!! It's go time!!"; v9.91). The game says so itself: the door, the link's card, the README. The Alpha season runs until the end of March.
2. **Whom to tell, and where:** the words are in `docs/ALPHA-ANNOUNCE.md`, the posting is the user's. A first evening works best at one hour: Saturday, 7 pm in New Zealand, on the Ranked door and the Pub's list.
3. **Twice with a real friend before that**, one of you on mobile data: a friend's game and a tournament (job aid 68, 120). It is the one thing we cannot do for you.
4. **Room for a crowd:** the free plan holds 200 open pages in the Pub and on second lines at once. Past it, the list says it is full and a friend's link still works on a direct line. New players behind ONE address (a shop's Wi-Fi) can sign in
   30 times an hour; for an evening in a shop raise `rate_limit_anonymous_users` in the Supabase project's sign-in settings first.
5. **On the day after:** the inbox (`node tools/reports.js --status new`), and the players' words in the order they came.

### How a table ends

Each row is a sentence a player reads and the one thing there is to press. The first group's words live in `ended()` of `ui/friend.js`, the Pub's in `ui/pub.js`, the kept game's in `words()` and
`refused()` of `ui/friend.js`, the pair's in `ui/round.js` and `ui/pair.js`. A new ending gets a row here, a line in the drive and a button only if pressing it can help.

| when | what happened | who reads it | the words | to press |
|---|---|---|---|---|
| before the deal, friends | the guest got up, closed the page or fell silent | host | Your friend has left. This table still stands, and the same link opens it | Send the link |
| | the host pressed Back | guest | Your friend is not ready right now. Ask them for a new link | Play the computer |
| | the host's page is gone | guest | Finding your friend again (three calls), then: Could not reach the other phone | Back, then Try again |
| | nobody has the table open | guest | Could not reach the other phone. It may be asleep. If they closed the page, ask for a new link | Try again |
| | the link lost a letter on its way (v9.90) | guest | That link is not whole. Ask your friend to send it again | Play the computer |
| | somebody sits there already | the third phone | That table is taken (once their game runs and no direct line forms: Could not reach the other phone. It may be asleep. If they closed the page, ask for a new link) | Play the computer |
| | two versions of the page | both | Two different versions | Load the page again |
| | the server did not answer | host | The server did not answer. Nothing is lost | Try again |
| | the other one owes a throw for 45 s | who waits | X is not answering. You may leave | Back |
| a hero draft, friends and the Pub | somebody left it (Back asks first) | who stays | X has left the table | New table |
| | the other page was closed, or fell silent | who stays | X's phone is away. The draft waits for it | Back, then Leave |
| | the other one owes a word for 45 s (its own time and 15 s more, where that is longer) | who waits | X is not answering. You may leave | Back, then Leave |
| | this draft is open in a second window | the first window | This draft is open in another window. Go on there | Back |
| before the deal, the Pub | "Not now" | the guest | Not this time | See the tables |
| | nobody answered the knock | the guest | Nobody answered | See the tables |
| | the knock went unanswered | the table's owner | You missed somebody. Your table came off the list | Open it again |
| | a stranger got up | who stays | X has left. They got up before the first card | Open the table again, or See the tables |
| | they said yes and never came | the table's owner | X did not come | Open the table again |
| | the two never met | both | The two phones did not meet. It may be the network of either one | the same two |
| before the deal, ranked: nobody has sat yet | the other one left, or the line broke | who stays | Looking again. The other player left before the first card. Nobody gains or loses anything (three times by itself, v9.85; the fourth time: The other player is gone) | Stop looking (the fourth time: Look again) |
| | the bell was not answered, or "Not now" | who was found | the same words | the same |
| | the other one left while the bell rang | whoever was drafting against the computer | The other player is gone. The search goes on | All right |
| | the bell was not answered | whoever was drafting against the computer | You missed somebody. The search has ended | All right |
| before the deal, ranked: both have sat (B7c) | Back | who presses it | Leave this ranked game? If you leave now you lose it | Leave and lose, or Stay |
| | the other one left, or two minutes of silence | who stays | They left, so you win, with the rating's move | Look again |
| | the judge gave the game away | who was silent | This game is lost, with the rating's move | Look again |
| | the other one's word is late | who waits | The judge is timing X: 1:58 (the coin and the draft's board); the one it times reads the same of itself | nothing |
| | this browser cannot sign | this player | This browser cannot play ranked. Open Dawnblade in Safari or Chrome | Play the computer |
| in a game, friends and the Pub | the other phone is silent | who stays | Waiting for X's phone. The connection dropped. The game is kept on both phones | Leave for now |
| in a game, ranked | the same | who stays | the judge's line over the table (B4, B4c): play goes on, silence costs time | nothing |
| after a game | "Leave" | who stays | X has left the table | New table |
| | the page was closed | who stays | X's phone is away. The table waits | Another round stays asked |
| a tournament with friends (v9.88): its table | the other one is not there | who sits | Waiting for X. They have 2:41 to sit down; then: Nobody came. You may go through without a game | Go through |
| | the two never met | both | The two phones did not meet | See the bracket |
| | "Leave", or a phone that is gone | who stays | X has left the table, or Waiting for X's phone | the bracket: Go on |
| | a player is gone for good | who leads the tournament | Who goes through? Only if one of them is gone for good | one of the two names |
| a tournament with friends: its door | it has begun | who comes late | It has begun. Nobody can sit down any more | New tournament |
| | every chair is taken; it is over | who comes late | Every chair is taken; That tournament is over | New tournament |
| | the server did not answer | anybody | The server did not answer. Check your connection | Try again |
| the seating of a further round | either of the two | who stays | the same two sentences, on the pair's own page, with the score | New table, or Back |

**The states of the page (`ui/app.js`, one value, `stage`).** `K.netStage(surface, error)` answers: `wait` nobody is there yet · `sit` both have a hero, the coin · `play` · `drop` a game stands and
its line does not · `draft` the heroes are being banned and picked (B7b) · `between` two games of one pair · `end` · `fail`. The page adds one word of its own, for a guest whose line went before the deal: `again` while it is still calling (three times,
and only at a table it has sat at), then `fail`. Screens read `stage` and nothing else about the line: until v9.50 five places asked `lost`, `trying` and `stage` in different orders, and one of them
showed the failure between two calls. Beside it stand `s.park` (a table that waits while its player is elsewhere; it has its own `netStage`) and `s.net.tag()` (a further round of a pair).

**B6b as built (v9.46)** (`engine/pub.js` and `ui/pub.js`, their headers are the reference; `servertable.js` `hall`; `flow.js` `Doors`; `app.js` "THE PUB"; `test/pub.test.js`; six real pages: `tools/ui-pub-drive.js`). **CEO default, user may overrule**:
- **The list is open to everybody since v9.53** (RULING, user, 2026-12-27: "Pub list open to all but adding a password should be an option"). One line does it: `window.PUB = {on, night}` in `data/site.js`. Were `on` false again, nobody would join the channel, and the Pub's door would offer "Find a player" (the server's friendly search) and the friend's link; `?pub=0` shows one visit the doors that way (the drives use it), `?pub=1` opens the list on one phone while it is closed for the rest.
- **How two strangers get a private line.** A friend's link carries a secret; a public list cannot. The row says one half of a key (ECDH P-256, made afresh for each table), whoever knocks makes the other half, and both work out the same secret. From it come the second pipe's key, the four letters both phones meet under, and the seal on every word of the knock. Nothing on the list opens anything. Somebody who copies a row under their own name gets a knock they cannot read. What this does not promise: that the player who calls himself Marisol is Marisol. Names on the list are what people type.
- **A row** is `{v, b, k, n, h, r, w, p}`: shape, build, half a key, name, hero, rule sheet, new players welcome, asks for a password. Those keys and no other, or it is not there. Another build is a name and "needs to load the page again". The list keeps the order this phone first saw it in, so nobody can push in front, and a table that stood before a crowd came is not pushed out by it.
- **The knock is said again every 1.5 s** and each one is answered with where things stand, so nothing is lost with a lost word. No answer for 9 s is "Nobody answered". One guest at a time; the next one reads "Somebody was quicker". A table keeps twelve guests in mind; one who left, or has been silent for 7 s, makes room (v9.53: until then the thirteenth guest of an evening was never answered). A script that floods one door closes that table and nothing else.
- **A table with a password (v9.53).** One optional field under "Who can sit down". The list shows such a table with a lock, below the open ones, and never says the word; the guest writes it on the page with the table's rules, and a wrong one comes back to that page with the hero kept. Large letters and spaces do not count (a phone writes the first letter large by itself). **The bell rings only for a guest who knows it.** The word is never sent: the knock carries a slow hash of it (PBKDF2, 150,000 turns) made for these two phones' keys alone, inside the knock's seal. Six wrong words in a minute, from all guests together, and the table takes none until one has grown old. *What it does not promise:* somebody who copies a row under a key of his own can collect such a hash from a player who knocks there and guess at it on his own machine. It is a lock for a game among friends, and the field says never to use a real password. The host reads the word on the standing table, a table opened again keeps it, a new table starts without one, and nothing is stored.
- **The guest chooses a hero before the knock,** so nobody waits for anybody after a yes. The rules read on the list are compared with the table's own when the line stands; if they differ, the table's are shown and asked.
- **The bell** (4.1) rings for three things: a guest from the list (20 s), an opponent found by the search (20 s), a friend on your link (no time limit, they were invited). It lies over any screen and any practice game. Its two buttons wake 0.6 s after it, because a finger may be on its way to a card. "Not now" and no answer both take the table off the list; no answer says so and offers to open it again.
- **One table at a time.** While one stands or a search runs, the title has a button back to it. Opening, joining or picking up another lets it go.
- **The practice game** is kept by the autosave and stands on the title as Resume. With a game to resume the title still has a way to Multiplayer.
- **Two hundred connections** is the free plan's roof for the channel. Past it the list says "The Pub is full" and a standing table says it goes up when there is room. A friend's link does not need the list.
- **Table night** is one hour a week, `night` in the same line (day and hour on a New Zealand clock, `engine/nz.js`; RULING, user, 2026-12-27: "Time zone for everything should be New Zealand to try to please lss"): **Saturday, 7 pm in New Zealand**, with each phone's own time beside it on the empty list. **Since v9.96 the hour is a button** (`DawnUIPub.Hour`): `table-night.ics`, one file for everybody, weekly, on New Zealand's clock with its summer time written in; `test/night.test.js` holds it to `PUB.night`, so a change of the hour changes both. Everything the game puts on a calendar follows the same clock: today's challenge changes at midnight there, and a season (4.4) will. When one of your own games was played is told by your own phone (**CEO**).
- **Gone from the first screen:** "Two phones, one table" and "Find an opponent", and with them the Friendly or Ranked switch. The door is the choice.

**B5 as built (v9.29)** (`ui/rope.js`, its header is the reference; `ui/rope.css`; `test/rope.test.js`; the real page: `tools/ui-rope-drive.js`). Where it says more than section 2, **CEO default, user may overrule**:
- **Off until switched on** (Menu, "Practice clock"); it starts with the next game. Practice matches and the Circuit are timed; the Tutorial, a second try and today's challenge never are, and neither is a table with a person (B4).
- **Rope and 15 minutes run on the player's decisions only.** The computer writes no seconds, so its clock never moves, LAST LIGHT cannot light here, and a timed record replays through the plain reducer as any other does. Only your minutes are shown; at a table with a person both will be.
- **A decision's time begins when the table has told what led to it** (the announcer's queue, 8 s at most), and **stands still behind the menu, the pad and a tip.** Neither can hold at a table with a person: there the story runs on the clock and is cut short at 4 s (B4b).
- **A phone put away** plays nothing while hidden; on the way back what burned is worked out once, so an absence costs one default at most. **Closing the page** gives a fresh rope for the decision that was open (the minutes already spent stay spent): a way out only the player themselves could mind.
- **Where it is drawn:** the cord on the seam and the seconds in the "Your move" pill; a payment has no pill, so the seconds stand on a plate in its place; a sheet, a read card or a side page covers the seam, so a cord with the seconds lies under the life bar. Minutes under your life, seconds in the last one.
- **What it did, it says** ("Out of time, so the clock ended your turn. Twice more and the game is lost."), in the note plate and in the game log. The result sheet's one line: "You thought 3:45. Longest: 2:45, T1 turn." The Review labels a move the clock made "The clock, for you" and never judges it as the player's.
- **`ui/think.js`'s counts stay unseen** in the finished game's record: enough games there will say whether 75, 45 and 30 are right.

**B1 in detail (the plan).** (a) `clock.js`: `allow(publicState) -> "turn"|"block"|"other"`, `step(clock, entry) -> clock`, `burn(clock) -> "candle"|
"default"|"lost"`; all numbers in one table. (b) `judge.defaultFor(g, seat)`: the next ordinary action, so no new move exists to be
abused; the loop in 2.2 around it. (c) `{t: "timeout"}` ends the game `how: "clock"`; LAST LIGHT is one new top-level key. (d) Drills: a
default for every `pending` kind and every prompt kind the speccensus legs reach; `allow` equal from both seats' views; every hero played
with a seat that never answers must end by the third default, 0 refusals and 0 violations; the fold equal on both phones' logs.
**Mind:** a new `how` must be known to `result_record`'s CHECK (006, 007), `recEnd` in the referee, the result screen and the receipts.

## 7. Questions for the user (each has a default, so silence stops nothing)

1. **How long may a phone be silent before it loses?** Your older ruling is 7:30. Default from here: **2 minutes in total**, after the rope
   and the candles, so close to five from a fresh turn.
2. **May a save follow the player through the server, sealed so we cannot read it?** Default: **not built until you say yes.**
3. **Cups: 15 minutes each, or 10?** Default: **15**, your ruling. With 10, a cup of 8 fits in about an hour and a half.
4. **When is table night?** Answered (user, 2026-12-27): **Saturday, 7 in the evening, New Zealand time.**
5. **Rope numbers: 75, 45 and 30 seconds, two candles of 45.** Default: **these**, until your own practice games say otherwise (B5).
