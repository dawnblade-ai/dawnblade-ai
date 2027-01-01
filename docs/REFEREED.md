# The refereed table: gone in v9.91

The game knew two kinds of table for two phones. **RULING (user, 2027-01-01): "Scrap the old table"**, on the paper that stood here since v9.83.

- **The table that stayed** (every friend's game, every open table in the Pub, every ranked game; "lean" in the code). Each phone deals its own cards and plays the
  rules itself; no phone ever holds the other's hidden cards. The server joins the two, keeps their commitments, times a silent phone and checks the record.
- **The refereed table** (the older one). One machine, the server, held both decks and played every move for both phones. No player had used it since v7.92:
  the only way in was typed by hand. It had recorded 0 results.

## What went, in four steps

1. **The drills moved first** (v9.89): who may sit, the way back on a new phone, the cap, closing, one result, forging, leaks, the phone's words, the ladder, a recovery code. They now ask at the table people
   play at: `test/leanstays`, `leanphone`, `serverseat`, `servertable`, `serverseek`, `serverrecover`, `net`. **It paid for itself:** closing a ranked game that had begun cost the game at the old table and nothing at the new one.
2. **Our own check after a release** (`tools/livecheck.js`) signs two phones in and plays no ranked game: every one stands on the season's ladder. A whole one is played by `tools/supabase-rehearse.js`, through the function itself, before every deploy.
   The check looks first and leaves the live queue alone when a player stands in it.
3. **The page** lost `?lean=0`, `engine/referee.js` and the referee's half of `engine/net.js`, `engine/lobby.js` and `engine/servertable.js`.
4. **The server** lost `frame`, `resync`, `rematch`, `looking`'s second number and `engine/hub.js`. A page somebody left open since v9.90 can still find, play and finish a ranked game; if it asks for the old table it is refused in a word it can say
   (`test/leanstays.test.js` 8).

Together about 10,000 lines. What is still there from that time, and may go the next time somebody is near it: `engine/wire.js`'s `encode` / `decode` (no board crosses the wire now), and the `hub` inside a stored row, which
holds nothing but the two seats' keys.

## What was given up

The refereed table was the only one where a cheating phone could not even TRY: the server held the cards. At the table that stayed a cheat is found at the end of the game, from the record. For a free game that has been enough.
A tournament with prizes would be another matter: the design is in `HIDDEN-HANDS.md` and in git at v9.90.
