# The refereed table: does it still earn its place?

A paper for the user, 2027-01-01 (NZ), v9.83. **Nothing is cut yet.** The question stands at the foot.

## What it is

The game knows two kinds of table for two phones.

- **The lean table** (every friend's game, every open table in the Pub, every ranked game). Each phone deals its own cards and plays the rules
  itself; no phone ever holds the other's hidden cards. The server only joins the two and, in a ranked game, checks the finished record.
- **The refereed table** (the older one). One machine, the server, holds both decks and plays every move for both phones.

The lean table took over ranked in v7.92, and friends and the Pub play on it too. The draft (v9.81 to v9.83) knows no other.

## Who still uses it

| who | how we know |
|---|---|
| **No player** | the only way in is `?lean=0`, typed by hand; no button leads there |
| **Our own check after a release** (`tools/livecheck.js`) | 80 of the 82 tables on the live server in the last two days are its own: 16 runs, five tables each |
| two single tables | made on 2026-12-30, nobody's name on them; whose they were is not known |
| ranked games recorded by it | none: the live server holds **0 results and 0 ratings** |

## What it costs

| where | how much |
|---|---|
| the page | `engine/referee.js` (10.5 KB as sent, only when two phones play) and its half of `engine/net.js` (about 460 of 1,414 lines), the lower half of `begin()` in `ui/nettable.js` |
| the server | `engine/hub.js`, and in `server/referee.js` the requests `frame` and `resync`, the stored deck and the referee's clock |
| **our own time** | nine files of drills, 168 drills, **341 of the suite's 1,173 seconds: 29%**, on every release |

## What must stay

Sign-in, names, "Find an opponent", the cap of five tables, the clock's forfeits, ratings, the ladder, JUDGE!! and the check of a lean record. 80 of the
168 drills ask these things, but ask them AT a refereed table. They have to move to a lean table before anything goes, or we lose them unseen.

## The order, if it goes

1. **Move the drills.** Every drill about sign-in, names, the cap, forfeits and ratings is asked at a lean table. Nothing is deleted yet; the two sets must agree.
   **Done in v9.89** (`test/leanstays.test.js`, `test/leanphone.test.js`, on `test/helpers/leantable.js`): who may sit, the way back on a new phone, the cap, closing, one result, forging, leaks; the phone's own half
   (its words for a refusal, a lost answer, names and ratings, the result on both phones, `taken`); the ladder's recent results; a recovery code and a chair. Forfeits and the clock were asked there already (`serverlean`,
   `leanjudge`, `leanclock`, `leanparley`, `ui-leanranked`), and so was the queue (`serverseek` 12).
   **The two sets did not agree at once:** closing a ranked game that had begun cost the game at a refereed table and nothing at a lean one, so this step has paid for itself.
   **Crossed off, not moved: the ranked rematch** (`serverrematch`). No page asks for one: after a ranked game comes a new draft, and friends have their own (`ui/round.js`). A hand-made request still opens one, as a REFEREED table. It goes with step 4.
2. **Our own check** plays its server game on a lean table. **Half done in v9.89:** `tools/livecheck.js` `rankedLight` asks its questions at a lean table (refused, accepted, seated, the line, nothing to record, closed).
   **A whole game cannot follow it there:** every lean game is a ranked one, and a game played on the live server stands on the season's ladder with our probe's name. So the whole game stays with `tools/supabase-rehearse.js`, which
   plays one under Deno before every deploy, and the live "server pair" (the friendly finder behind `?pub=0`, a door no player sees) is simply dropped with step 3, its name, recovery code and queue checks moved to two phones that only sign in.
3. **The page** loses `?lean=0`, `engine/referee.js` and the referee's half of `net.js`.
4. **The server** loses `frame`, `resync` and `hub.js`: last, because a page somebody left open must still get an answer.

Each step is a release of its own, and each can be the last one.

## For and against

- **For:** a third of the waiting before every release, one kind of table to think about, a smaller server, less for a phone to load.
- **Against:** the refereed table is the only one where a cheating phone cannot even try (the server holds the cards). The lean one finds a cheat at the
  END of the game, from the record. For a free game between friends that has been enough; a tournament with prizes would be another matter.
- **My advice:** do steps 1 and 2 now (they lose nothing and show what the rest is worth), then decide on 3 and 4.
