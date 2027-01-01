# SCREENS-REJOIN — back to your table (CRESCENDO, README Q18)

> **Since v9.91 there is one kind of table, and its way back is the one of v9.25 and v9.36 below** (`ui/friend.js` keeps the game, `ui/line.js` calls). The `server-reclaim` of the refereed table
> and its `waiting-rejoin` errors went with it (`docs/REFEREED.md`). Drives: `tools/ui-friends-drive.js`, `ui-link-drive.js`, `ui-ranked-drive.js`; the title's fit: `ui-flow-drive.js --only modes --mode rejoin`.

The classic page lets a player reclaim a seat after a reload and rejoin after a dropped link. play.html did neither: a reload mid-game
ended the game for that phone. This is the same feature in play.html's own words. No engine rule changes: the seat key is the one
`engine/servertable.js` already keeps in the page's store (`dawnblade.srv.<CODE>`), claimed with the session's `server-reclaim`.
Drive: `node tools/ui-flow-drive.js --only modes --mode rejoin` (Chromium and WebKit; 393×660 journey, title fit at 375×548 · 393×660 · 430×932 · 393×852).
Headless drills: `test/ui-rejoin.test.js`. No mockup page: the screens are the F1 title, the F9 waiting layout and the F9 quiet panel, with new words.

**A friend's table since v9.25** (`ui/friend.js`): the same pill on the title and the same F9 screen, over the game this phone kept. The quiet panel says "Waiting for <name>'s phone",
with "Calling" and one button, "Leave for now"; there is no Reconnect, because both phones call by themselves. A tab that was at the table goes straight back; so does the friend's link.

**Rules that bind the build**
1. **Never claim what did not happen.** The seat is "back" only when the table answered and the game arrived (the session's `state()` is the game,
   not just `phase() === "playing"`). Until then the screen says it is reaching the table. A refusal says which refusal.
2. **A silent server is not a lost seat.** "The server did not answer" keeps the seat and offers Try again. Only the referee's own answers
   (no such table, the key is not the chair's, another phone took it) delete the seat, and the screen says so.
3. **A finished game is not offered.** The seat key is deleted when the game ends, and a record older than three days is ignored (the classic's window).
4. **One primary per screen.** PLAY stays the title's primary; "Back to your table" is a secondary pill (SCREENS-FLOW decision 7).
5. **Leaving keeps the seat** ("Leave for now"); giving the seat up is conceding at the table.

## R1 Title with a seat  (393×660)
Where the sub-line "Against an AI hero, drawn by fate" stood (`.cta small`), a secondary pill **Back to your table** (`data-b="back-table"`,
248 × 44, Spline 16 caps, aria-label names the table code). The hero band gives the 27 px back (it is `flex:1`). Shown only when the page can
open a server table AND the store holds a fresh seat; with none the title is byte for byte F1.
| element | box | copy |
|---|---|---|
| PLAY | 73,503,248,56 | unchanged |
| back pill | 73,567,248,44 (regular band) | "Back to your table" |
| three links | 6,586.. | unchanged (the pill ends above them at every band) |

## R2 Back to your table  (F9 layout, `data-b="waiting-rejoin"`)
The F9 horizon: a dawn disc on the blade-light line, a headline, one sentence, three breathing dots while it waits. Back arrow 10,8,44,44.
| state | headline | sentence | buttons |
|---|---|---|---|
| reaching | Back to your table | Reaching table K7QM2X… | Back to the title |
| seated, game not yet here | Seated at table K7QM2X | Waiting for the table to give your game back. If it never starts, go back to the title. | Back to the title |
| server silent | The server did not answer | Your seat at table K7QM2X is kept. Check your connection, then try again. | **Try again** · Back to the title |
| no such table | That table is gone | Table K7QM2X closed while you were away. It is not coming back. | Back to the title |
| not your chair | That seat is not yours now | Table K7QM2X no longer knows this phone's seat. | Back to the title |
| taken | Your seat was taken | Another phone has claimed your seat at table K7QM2X. | Back to the title |
| game over | That game is over | Table K7QM2X finished while you were away. Nothing is waiting for you there. | Back to the title |
Both buttons are 44 + tall (Try again 52), full width inside the 10 px gutters, the stack centres between the back arrow and the buttons. The
dead states dim the disc and drop the dots. Success is not a screen: the table simply mounts, with the same life totals and sequence the table held.

## R3 A dropped link over a live table  (the F9 quiet panel, `data-b="waiting-link"`)
Over the live table, under the bout (the bout is never dimmed), the quiet panel with its own words. The table is paused while it shows.
| link | headline | sentence | buttons |
|---|---|---|---|
| a server table, failing (reconnecting, unavailable) | Your connection dropped | The table is holding your seat. What you do now waits on this phone and goes through the moment the table answers. If it does not come back, leave for now: your table is offered again from the title. | Leave for now (no Reconnect: the channel heals itself, a button that does nothing would lie) |
| a server table, closed | The table closed | The table or this phone's seat at it is gone. Nothing more can be played here. | Back to the title |
| a two-phone room, this phone's link gone (guest) | Connection lost | This phone lost its link to Name's phone. Reconnect to pick the game up where it stands, if their phone is still at the table. | **Reconnect** · Leave the table |
| the same, a dial that failed | Connection lost | Could not reconnect: <the channel's own words>. Try again, or leave the table. | Try again · Leave the table |
| a room, the host's side | Waiting for Name's phone | (unchanged quiet panel: the host's page is the table; it takes the same code again) | Leave the table |
The panel box is the quiet panel's (SCREENS-FLOW F9): x 10, y bout + 70, w 373; every tap 44 + and inside the screen.

## What it does not do
- **A reload of a two-phone room's host or guest page** cannot come back: the room's game lives in the host's page and a room keeps no key. Say so (the title
  offers nothing for a room); the guest's page that merely lost its link can dial again (R3).
- A table still in the lobby when the page went (the throw, the seating call) has lost the throw's opening key with the page: R2 "Seated" says it may not start.
- The judge's third-device table stays on the classic page (README Q18).

## Questions (default applies if unanswered)
Q1 Should "Back to your table" show the opponent's hero and the turn on the pill (a second line)? Default no: the pill never shows what the table has not said yet.
Q2 Rooms: add a saved game for the host (net.js already has `persist`) so a reload at a two-phone table comes back too? Default no, later.
