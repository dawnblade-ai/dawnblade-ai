# CRESCENDO — the release UI (reference: what was designed and built, and the standing UI questions)

*(A reference, not a handoff: the plan is ALPHA-TIMELINE.md on `findings/queue`. The old "Next" list and the session log moved to `docs/archive/CRESCENDO-LOG.md`, 2026-12-05.)*

**What this is.** The user's "last hurrah" (2026-11-27): a NEW graphical framework for the release version, designed
first in great detail by a design team, then built by a development team, "sparing no expense". Read `BRIEF.md`
first (the user's words, the Melee bar, the phone truth, the constraints). It supersedes the LOOK of the classic
board and of Table Talk; it keeps Table Talk's vision (`docs/archive/TABLE-TALK.md` §0–§10). The user said: walk step by
step, keep the CEO's context lean, use teams of Sonnet workers (one for design, one for development).

## The design (done in session 1 — the "should")

| file | what it fixes | owner |
|---|---|---|
| `BRIEF.md` | the mission, binding for every worker | CEO |
| `DESIGN-SYSTEM.md` + `tokens.css` | the visual language in px at 393×660: mood ("armory after closing, one lamp left on"), slate felt, jade (you) / orchid (them), type, THE CARD OBJECT at every size/state, the bout, icons, buttons, band heights at 375/393/430 | art director |
| `MOTION.md` | every event's choreography in ms, the `--m-*` tokens (merged into tokens.css), hit-stop, pace and fairness, WebAudio sound recipes | motion director |
| `SCREENS-TABLE.md` + `mockups/table-*.html` | every table state, element boxes, taps, manners | table designer |
| `SCREENS-FLOW.md` + `mockups/flow-*.html` + `mockups/index.html` | title → how to play → hero → sit down → prompt sheets → pad → result → menu; the gallery | flow designer |
| `MAT.md` (CEO, 2026-11-29, rev 2) → `SCREENS-MAT.md` + `mockups/mat-*.html` (team A) | the user's swipe system as the WC stream shows a table: YOUR board is the left page, THEIRS the right, the table (unchanged) in the middle; each board in the classic FaB layout turned toward its owner, cards lying sideways; hero card and piles inspectable | CEO → team A |
| `mockups/style-tile.html`, `mockups/motion-lab.html` | the language and the motion, live | design team |
| `../AFTER-THE-GAME.md` + `mockups/after-1.html` | after a game, design only: stats, cards, highlights and the replay, with one real game's numbers (`?v=stats`, `cards`, `highlights`, `replay`) |
| `../MULTIPLAYER.md` + `mockups/mp-1-rope.html` `mp-2-tables.html` `mp-3-draft.html` `mp-4-doors.html` (`mp.css`) | multiplayer, design only: the burning rope on the live v9.22 table (`?v=you\|foe\|last\|away`), open tables (`?v=three\|empty`), the draft board, the two doors Ranked and Pub (`?v=doors\|create\|options`) | CEO, 2026-12-25; the doors: user, 2026-12-26 |
| `mockups/stage.js` | the phone contract in miniature: one `--vh` from visualViewport, `data-band`, a phone frame on desktop (`?w=375&h=548`) | CEO |
| `mockups/shots/*.jpg` | (deleted in the S1 repo diet; regenerate with `tools/ui-drive.js` if a shot is wanted) | - |

**On the phone:** `https://dawnblade-ai.github.io/dawnblade-ai/docs/crescendo/mockups/` (the gallery) and
`…/docs/crescendo/probe.html` (shows the phone's REAL viewport, safe areas, fonts, fps, tap latency — ask the user
for a screenshot of it; it calibrates everything).

## The foundation (development scout, session 1) — `FRAMEWORK.md`, `PHONE.md`

Why the phone fights back (evidence in FRAMEWORK.md §1): every drive ran Chromium at 393×852 while Safari shows
≈393×660, and nothing has ever run on WebKit; heights trust `100vh` + JS measurements; **in-browser Babel compiles
≈610k chars on every load: first paint 3.9 s at 1x and 17.5 s at 4x CPU throttle; precompiled it is 0.24 s / 0.75 s**
(Babel ≈ 93% of load); no unit system, 107 rules at ≤ 11 px; touch left to browser defaults.

**CEO decisions (session 1):**
1. **The new shell is a second page, `play.html` + `ui/*.js`, Preact 10 + `htm` tagged templates — no Babel at
   all** (FRAMEWORK.md §4). It reads the engine only through namespaced exports (view, legal, prompts, announce,
   local, servertable) — nothing new in `engine/`, so sync/wire drills are untouched; a new `test/ui-sync.test.js`
   guards play.html's load order and the no-mirror rule. play.html IS the only page since v9.66 (index.html sends every old link to it).
2. **Layout:** FRAMEWORK.md §4.3 — one unit `--u = min(100vw/393, var(--vh)/620)` so DESIGN-SYSTEM's px at 393 map
   1:1 (the SE then scales to ≈0.88, matching the art director's SE values); `--vh` from visualViewport in ONE place;
   the stage is fixed, never scrolls, pads the safe areas once; bands compact/regular/tall change only what the
   design says. Tap targets `max(44px, …)`, type `max(11px, …)`.
3. **Motion:** one director (`ui/director.js`) owns every Web Animation; transform/opacity only; MOTION.md's tokens.
4. Libraries from CDN at an exact version (today's rule) UNLESS the user rules to vendor (Q below).

## Built (sessions 2–3) — `play.html` + `ui/`, live since v7.21, THE DEFAULT PAGE since v7.27

| file | job |
|---|---|
| `min/` | v9.11: what the page really loads: every `ui/` and `engine/` file without its comments, line for line, written by `node tools/strip.js` (a new tag names `min/ui/x.js`; every drive refreshes it; `test/strip.test.js` fails a stale one) |
| `ui/boot.js` · `data/site.js` | the stage, `--vh`, bands · the version, the switches, the heroes and the deck lists (after an edit: `node tools/strip.js`) |
| `ui/session.js` · `ui/worker/ai.js` | ONE adapter `{state, legal, submit, onStep}`: local AI, the Dummy (`?foe=dummy`), server table, two phones (`openNetworked`), rematch, the roll/throw seam, `modes()` · Sharp's search in a Worker (main-thread fallback wherever one is refused, e.g. Chrome file://) |
| `ui/table.*` `layout.js` `card.js` `pad.js` | the table T1–T10 (two-faced medallion, HIT FOR / NO HIT from the engine's `pend.total` + `rxPumpTotal` − `sparring.wallNow`) |
| `ui/director.js` `audio.js` · `sheets.*` `panels.js` · `announce-view.*` | every animation (MOTION beats, exact end poses) and WebAudio · prompt sheets (F5), inspect, menu · the announcer's slab + glimpse |
| `ui/circuit.js` · `circuit-view.js` `circuit-play.js` `circuit.css` | THE RECORD (v7.22, `SCREENS-CIRCUIT.md`; "the Circuit" until v9.89): the local store and rules P1–P10 (`test/ui-circuit.test.js`) · C1–C4 record/heroes/games/ladder, in two sides (`side`: "solo" behind the hero select, "people" behind the doors; J563; one switch between them since v9.92, and six numbers a side: each game's `num` is written a moment after its end by `shelve`, or later out of the shelf by `ui/sums.js` `fill`) · C5 plate, C7 the Field, C8 daily (a tile on the hero select). C6, the page that led to them, is gone |
| `ui/mat.*` · the pager in `ui/table.js` | THE MAT PAGES (v7.25, `MAT.md` rev 2, `SCREENS-MAT.md`): YOUR BOARD \| THE TABLE \| THEIR BOARD under a fixed bout; each board the stream's 3×7 half, cards sideways; the hero and every pile inspectable (`Pile` in `panels.js`); every mat rule scoped under `.mat-page` / `.pilelayer` (the menu shares `.mn .mh .mb`). Since v9.13 each board lies on its hero's PLAYMAT (`Cloth`, `FACE`; `SCREENS-MAT.md` 1b) |
| `ui/story.js` · `ui/paint.js` | (v9.60) THE OPENING over the title, once per device · THE PLAYER'S COLORS: `data-you`, `data-opp` (v9.93: theirs, never one too close to yours), `data-sky` on `<html>`, drawn by `ui/tokens.css`; `cross` = two things trading places. F2 and the title's mock comparison are gone: `tools/ui-front-drive.js` holds the front screens |
| `ui/flow.*` `app.js` | F1–F9 and the router: every table the session can seat is lit; THE ROLL (die) locally, THE THROW networked; Learn the rules (CR keyword rows from `data/crkw.js`) |
| `ui/line.js` | THE LINE BETWEEN TWO PHONES (B4c, v9.36; out of `ui/session.js`): first contact, the redial, the kept game and the chair at the server claimed back, for a friends' table and a ranked one; loads with the "net" group. Two real pages: `tools/ui-ranked-drive.js` |
| `ui/takeback.js` | A MOVE ASKED BACK (v9.49): the menu's row, the question on the other phone, what is said after. The rule is `engine/back.js`. On demand (group `net`). `test/takeback.test.js` |
| `ui/nettable.js` · `ui/round.js` · `ui/openhand.js` | A TABLE WITH A PERSON (v9.48, out of `ui/session.js`): one game's surface, lobby to audit · THE PAIR that outlives it: another round, the score, who chooses, the page between two games · both hands open. On demand (group `net`). `test/round.test.js`; two real pages: `tools/ui-round-drive.js`. |
| `ui/friend.js` | A GAME WITH A PERSON COMES BACK (B2, v9.25): the two slots that keep it, a friend's and a ranked one (they hold secrets, so never in the backup file), the doors of a two-phone table, the panel over a table whose friend is away, and what `engine/pipe.js` needs from the page (v9.26: the link's key, the channel) |
| `ui/settle.js` | WHAT A LEAN RANKED SEAT TELLS THE SERVER (out of `ui/session.js` at v9.28): its commitment and key before the foe sees them, the check of the foe's, the record, the claim when the other phone goes silent, the judge's clock, and when a page that came back may play on without the line; loads with the "net" group |
| `ui/think.js` | HOW LONG A PERSON THINKS (B1, v9.24): counts a player's decisions by kind and length on the engine's own clock (`engine/clock.js`), kept in the finished game's record; shows and sends nothing (`test/ui-think.test.js`) |
| `ui/look.js` · `look.css` · `ui/tally.js` | LOOK BACK (A1, v9.33), on demand (`ui/lazy.js`, group `review`): `tally.count(rec, env)` plays the record again and listens (`effects.EAR`), so every point of damage has a card, a seat and a turn; `look.Sheet` is the page (Stats, Turn by turn, Cards), `STATS` its five rows with their sentences, `chartOf` / `grouped` / `rowWords` / `hitWords` pure. After a game between two phones the count runs on this phone's own copy (`session.story`, `tally.mine`; v9.42, `test/tally-friend.test.js`). Facts, never verdicts. Drill `test/tally.test.js`, `test/ui-look.test.js`; drive `tools/ui-look-drive.js` |
| `ui/again.js` | PLAY FROM HERE (W4, v9.19), Look back's way into a turn: `choices` / `choiceOf` the player's own choices in a record, `cut` a record at one, `track` the second try, `firstMark` / `Both` lay the two side by side, `kit` is its result. ctx `{kind: "again"}` is never a recorded game; the session is `apart` (ui/session.js). Drive: `tools/ui-again-drive.js` |
| `ui/replay.js` · `replay.css` | THE REPLAY (A2, v9.34), on demand (group `review`): `tape` the record laid out (turns, stops, both life lines), `reel` the session the table is given, `eyes` their hand open or shut, `Screen` the table with the bar in its hub (`ui/table.js` `watch`). Nobody holds the move; nothing is kept. Drives: `test/ui-replay.test.js`, `tools/ui-replay-drive.js` |
| `ui/moments.js` | HIGHLIGHTS (A3, v9.35), on demand (group `review`): `momentsOf(count, foe)` picks at most five by arithmetic, `List` is Look back's tab. Drive: `test/ui-moments.test.js` |
| `ui/shelf.js` | GAMES KEPT (A4, v9.35), on demand (group `review`): `keep` / `open` / `ids`, the record and its count packed; `Page` is Look back opened from the Circuit's list (screen `look`). Drives: `test/ui-shelf.test.js`, `tools/ui-shelf-drive.js` |
| `ui/send.js` · `send.css` | A GAME AS A LINK (A6, v9.41), on demand (group `review`): `pack` / `link` / `read` (a stranger's text: measured, checked, played or refused), `useSend` + `Button` for Look back, a highlight and the replay, `Page` what the link opens (screen `shared`; `#g=` is found by `ui/friend.js` `gameOf`). Drives: `test/ui-send.test.js`, `tools/ui-send-drive.js` |
| `ui/sums.js` | YOUR NUMBERS OVER MANY GAMES (A5, v9.37), on demand (group `review`): one small sum a finished game (`keep`, `adopt`), `gather` adds any of them up, `Page` is opened by `Numbers` (`ui/circuit-view.js`) from a hero's page and from the sideboard. Drives: `test/ui-sums.test.js`, `tools/ui-sums-drive.js` |
| `ui/notices.js` | THE PILE (v8.99): every announcement is a notice under the bout, the newest on top at full size, older ones pushed down small, each with its own countdown bar; `toReader` says the engine's shared sentence to the person reading ("your deck"); `Sample` is the live preview in Settings |
| `ui/coach.js` | THE COACH BESIDE YOUR HAND (v9.08): `placeOf` picks the room nothing else uses (never the foe's half), `restOf` is "the story is told" (the Coach speaks and the pile steps back only then), `Call` is the card; styles in `ui/announce.css` (`.ccall`) |
| `ui/lastact.js` | THE TABLE AT REST (v9.00): the last act stays in the empty centre (who, what, what came of it) until the next one or the next turn (J292, v9.40; in a middle under 138 px it is one low row between the two labels: `.lastbox`, `tools/ui-lastact-drive.js`; an attack there is laid out by `.saybox`, v9.44, `tools/ui-middle-drive.js`); `fold` is pure over the notices, so it says nothing a notice did not. Beside it, `m.cue` (ui/model.js) is the ONE plate that says whose move it is, and that half of the table is lit |
| `ui/rope.js` · `rope.css` | THE PRACTICE CLOCK (B5, v9.29): measures a player's time against the computer, plays the clock's default when it is gone, and draws the cord, the seconds, the candles and the minutes; the switch is `clock` in `ui/tune.js`. The sheet comes on demand (group `rope`). `test/rope.test.js`, `tools/ui-rope-drive.js` (the page with a clock the test moves; `--vp`, `--engine`, `--shots`) |
| `ui/draft.js` · `draft.css` | THE DRAFT BOARD (B7b, B8 v9.81), on demand: two bans and three heroes a side are the ten places of the order and the next one glows; a tap marks, a hold says it; its own clock at a friends' table, the judge's at a ranked one, none alone. `engine/draft.js` holds the rules. `test/draft-table.test.js`; the pages: `tools/ui-draft-drive.js` |
| `ui/solo.js` | A DRAFT AGAINST THE COMPUTER (B8, v9.81), on demand (group `draft`): `chair` = the computer's side of the table (breath, eyes, a taste for the evening, a choice sealed before yours), `Page` = the board over it. `test/solo.test.js`; the page: `tools/ui-practice-drive.js` |
| `ui/cup.js` · `cup.css` | A TOURNAMENT AGAINST THE COMPUTER (v9.87), on demand (group `cup`): the start (4 or 8), the draft of a whole room, the bracket with every other table to watch. `test/ui-cup.test.js`, `ui-cup-drive` |
| `ui/cupdesk.js` | its desk, no page: says the computers' words at their pace, plays the other tables out of the seed, keeps the one tournament of this phone, tells a result when it may be known; `engine/cup.js` holds the rules, `server/cuproom.js` the room for people |
| `ui/cuphall.js` · `ui/cupnet.js` | A TOURNAMENT WITH FRIENDS (B11, v9.88), on demand (groups `net` and `cup`): the name, the chairs and their link, the wait at the table, who goes through · its desk, no page: the same questions as `ui/cupdesk.js`, answered by the room on the server. The game itself is a friends' table (`cupTable` in `ui/app.js`, `cupOf`/`cupEnd`/`cupBeat` in `ui/friend.js`), at the RANKED tournament (v9.94, `Gather`) a ranked one. `test/cupnet.test.js`, `test/cuprank.test.js`, `ui-friends-drive`, `ui-rcup-drive` |
| `ui/parley.js` | A RANKED TABLE BEFORE ITS DEAL (B7c, v9.58), on demand with the two-phone modules: signs every lobby word, sits down, calls the judge when a word does not come, brings the words to the server; `judged` = what the coin and the draft's board say about it, `Leave` = "Leave this ranked game?". `engine/parley.js` is the rule. `test/leanparley.test.js`, `tools/ui-ends-drive.js --only ranked` |
| `ui/house.js` · `ui/pub.js` | a table's rules, chosen and read (B6a) · the list of open tables, the knock, the table that stands and THE BELL (B6b); both on demand with the two-phone modules. `test/house.test.js`, `test/pub.test.js`; the pages: `tools/ui-link-drive.js`, `tools/ui-pub-drive.js` |
| `ui/pair.js` | THE CLOCK AT A RANKED TABLE (B4b, v9.32), on demand with the two-phone modules: plays this seat's default when its time is gone, shows both players' clocks, and says in words whom the judge is timing (`Bench`). Shares `rope.js` and `rope.css`. `test/leanrope.test.js`; the page: `tools/ui-flow-drive.js --only modes --mode "server clock"` (`FLOW_VP=375x548`) |
| `ui/tune.js` | FINE-TUNE (v8.99), the Menu/Settings page: notice time, how many at once, big-card time, the hold to act, the hold to read, auto pitch, auto pass (only against the computer, never the end of your turn), all card art. One place knows each key, its choices and its default |
| `ui/art.js` | every picture of the match (both decks, gear, heroes, back faces, the tokens and Agents their text can make) fetched and decoded before the first turn, 6 at a time; `stock` = the whole format, for "All card art" |
| `ui/fullscreen.js` · `app.webmanifest` | THE WHOLE SCREEN: the title's corner button and the Menu's row. Android and desktop get a real switch (the Fullscreen API, kept, taken back by the first tap of the next visit); an iPhone or iPad gets the three Home Screen steps and a backup, because Safari has no such switch for a page. `state()` says which. Drive: `ui-drive.js --only full`, and the install in `sw-drive.js` |
| `ui/identity.js` · `ui/backup.js` | WHO THE PLAYER IS (the secret id, the public id, the name) · THE SAVE: one file with the id, the record and every stored key `KEEPS` lists (sideboards, notes, tutorials, settings, the game in progress), and how a restore joins it to what this phone holds (v9.16). A new stored key is named in `KEEPS` or in `test/identity.test.js` as staying behind. |
| `ui/strike.js` · `strike.css` | FOLLOW THE NUMBER (V3, v9.06): what became of an attack: hit, full block, prevented, lethal. `kinds` = the director's pure planners for those beats, `beat` = their pictures on the announcer's layer; MOTION.md 3.9, 3.9b, 3.10, 3.18a; `tools/ui-drive.js --only hit` and `--only hitgame` |
| `ui/change.js` · `change.css` | NOTHING CHANGES SILENTLY (V4, v9.07): the board before a step against the board after it, one picture per difference (`changes` is pure, `tellOf` adds the words, `beat` draws); also life gained and the ice on frozen cards; MOTION.md 3.20; `tools/ui-drive.js --only change` |
| `ui/arena.js` | the row of permanents (split from table.js at v9.07) and `held`: the slots that wait for their beat and the cards that keep their place until theirs |
| `ui/feel.css` | THE FEEL (user, 2026-12-23): the small touches (home's arrival and drift, the press detent and sheen, the menu's spring and blur, the pulse on a newly playable card, the knock as life drops), one file behind one reduced-motion gate; rules and times in `MOTION.md` 3.19 |
| `ui/result.js` · `result.css` | THE END OF A GAME (V8, v9.12): the KO frame with its sky (`skyFaces`: who stands behind the word), the result sheet (one column that shares the height out) and the way to Look back; split from flow.js, re-exported by it. The paper and its life line (`lifeLine`, pure) are `ui/pad.js` |
| `ui/wide.css` | THE WIDE WINDOW (W5, v9.20): the title, pick, sit-down, sheets and Circuit on a computer and a tablet; the link's own `media` keeps it off phones. What a short wide window needs of the table is at its foot; the rest of the table's rules stay in `table.css`/`tokens.css`. Drive: `tools/ui-desktop-drive.js` |
| THE WHOLE TABLE (v9.97) | a window of 1180 by 600 and more: both boards stand beside the table, all the time, left is who goes first. One line, `ui/pager.js` `WHOLE`, is the sheet's own (`ui/wide.css`, its foot: `--side`, `--ww`); `pager.whole()` says it to the rest: nothing is `inert`, nothing turns, flights land on the boards (`ui/layout.js` `cell`), a mouse reads a card where it lies (`ui/card.js` `hovered`), a full hand shrinks (`--hc`). `test/ui-whole.test.js`, `tools/ui-whole-drive.js` |
| `ui/card.js` (foot) | the desktop hover card: where it stands so it hides nothing (`zoomPlace`); `test/ui-zoom.test.js`, `tools/ui-desktop-drive.js` |
| `ui/wait.js` · `wait.css` | F9 the wait: a friend, a stranger, a phone that is gone, a seat claimed back; split from flow.js at v9.96 (the title does not wait for it), re-exported by it |
| `ui/menu.js` | F8 the menu (JUDGE!!, concede, the game log) + the ranked name sheet; split from flow.js at v7.40, re-exported by it |

**Drives** (deps: `PAGE_DEPS=<scratch>/pagedeps NODE_PATH=/opt/node-tools/node_modules`, see each header; WebKit at
`/opt/pw-webkit`, installed by the environment's setup script): `tools/ui-drive.js` (table box-match vs the mockups,
both engines × 4 viewports, play drives, 4x-CPU frames; `--art --shots DIR`), `tools/ui-flow-drive.js`,
`tools/ui-mat-drive.js` (both boards, every zone full, at 29 screen sizes: even gaps, nothing on a number, the mat turned to its owner and mirrored when you go second, every hero's face in the open; WebKit in four `--part`s, `--first 0` then `--first 1`), `tools/ui-result-drive.js` (every ending at five sizes, both engines; `--vp WxH`), `tools/ui-circuit-drive.js` (C1–C9 and the daily/road flows, both engines), `tools/ui-chaos.js` (random taps through whole games, every hero; `--coach 1` makes the player win), `tools/ui-early-drive.js` (every way in while the engine is still arriving, `--engine chromium|webkit`). Drills: `test/ui-*.test.js`.
The design review with real art (20 items, most fixed) was a scratch file; its open items are in QUEUE.md's OPEN ITEMS.

## Questions for the user — answered or defaults standing (the open set is also in QUEUE.md)

Q1 Seat colours jade (you) / orchid (them) — default yes. Q2 Menu and pad live in the hub, not the bout — default yes.
Q3 A bone-white primary button (replaces purple/green) — default yes. Q4 Sound on at half volume by default, or off
until turned on — default on at 0.5. Q5 The result word: "DAWNBREAK" with a blade-of-light sweep — default yes.
Q6 Vendor the 13 KB Preact+htm file and self-host fonts (works offline/file://; amends CLAUDE.md's CDN rule) —
default no (CDN pinned). Q7 Allow the two Playwright download hosts for WebKit drives — asked at the next start.
Q8 Add to Home Screen: decision C (no standalone mode) holds for the classic `index.html` only. play.html opens without browser bars from its
icon; the icon keeps its own saves, so the steps (`ui/fullscreen.js`) offer the backup first (user, 2026-12-22).
Q9 Mat cards 44×61 (8 equal columns per half: weapon, 4 gear, graveyard, deck, arsenal — the design system's 56×78
cannot fit 8 zones), or drop weapon/equipment as full-lane cards — default 44×61. Q10 Inspect a hand card by a
400 ms hold (not a tappable name-plate) — default the hold.
Q11 The KO word split DAWN / BREAK by the blade of dawn (flow designer; MOTION.md has it on one line) — default the
split. Q12 PLAY on the title goes straight to sit-down with the last choices (not always through "how to play") —
default straight.
Q13 (session 2) F4's first player: "THE ROLL" with a die locally (FaB rolls a die; engine/rps.js), "THE THROW" at networked
tables (the lobby's protocol) — default as built. Q14 F4's GEAR (loadout, undesigned) shows a live "Deck" button until a
loadout is designed — default yes. **ANSWERED by tester report J7 (2026-11-30): v7.32 builds it** — the Deck button opens the
sideboard (`ui/loadout.js`: equipment and cuts, saved per hero, worn at every table but the Daily).
Q15 (session 3) SCREENS-CIRCUIT.md Q1–Q20 stand at their defaults (the name "The Circuit"; the road's tiers ARMORY /
SKIRMISH / THE CALLING / THE SUMMIT adapt LSS event names; the daily's day is New Zealand's (`engine/nz.js`, user, 2026-12-27); a streak, informational only; an open
road; only wins over the full-strength AI count). Q16 The coach is absent at friendly AND ranked tables (F8) — applied.
Q17 (session 4) Make play.html the default page. **ANSWERED (user, 2026-11-29): yes, and "remove all the artifacts of the past" — DONE in v7.27**: a plain visit opens play.html, play.html no longer links to the classic board (reachable only by `index.html?ui=classic`).
Q18 For each classic-only feature (the judge's third-device table, rejoin after a drop, Trophies, the Judge's quiz, the
full hero sheet, a general rename): port it to play.html or leave it on the classic board. Default: rejoin and the hero sheet first. **Rejoin and the hero sheet PORTED in v7.26.**
Q19 A form strip on the ladder (C4) needs the server to send each listed player's last results. Default: not yet.
Q20 The win-run chip counts what the Circuit's best run counts (no Dummy games, no practice daily tries). Applied.
Q21–Q28 (sessions 5–6, the mat pages; full text in `MAT.md` rev 2): your board is the LEFT page, theirs the RIGHT
(answered by the user's second message; one constant flips it) · cards turn like the stream, theirs your layout
turned 180° · the bout stays, everything below pans, mats are for reading, the table comes back when the game asks ·
the table page stays unchanged (the lane echo is dropped) · the bout portraits are the tap way · the piles follow the
stream's mat (pitch beside the deck) · a spent card turns upright · permanents and tokens stay on the table page.
All applied in v7.25.

## The drives (`tools/`, a real browser on the real page; each header is its manual)

| drive | what it holds |
|---|---|
| `ui-drive.js --only <section>` | the table, section by section (`UI_VP=393x852` = one size; all of it takes over half an hour: split it) |
| `ui-flow-drive.js` | every screen before and after a game (`--only boxes\|modes\|…`; `--only modes --mode "server clock"` = the ranked clock, `--mode rejoin` = the title with Back to your table) |
| `ui-circuit-drive` `ui-result-drive` | The Circuit · the KO and the result sheet |
| `ui-mat-drive` `ui-safe-drive` `ui-desktop-drive` `ui-whole-drive` | 29 phone sizes · the icon's insets · a wide window · the three boards of one |
| `ui-sideways-drive` | a phone held sideways is asked to turn, and nothing else is; the game is as it was after |
| `ui-small-drive` | the last row, the long names, the portrait's ring, the red reason, at 320 px and up |
| `ui-split-drive` | a split card lies on its side everywhere but in a hand, and lands where it lies (J527) |
| `ui-start-drive` | the sideboard's card the hero starts with, and its tiles when no picture loads |
| `ui-practice-drive` | a draft against the computer, from Single player to the dealt game, the board measured at every word |
| `ui-cup-drive` | a tournament from Single player's door to its last result: every word of the draft measured, left and gone on with, a table watched, lost to the end, won (393x852), its pace, less motion |
| `ui-friends-drive` | a tournament with friends: two real phones and two computers around the real room, from the door to the champion, `--part gone` when somebody vanishes, `--part crowd` four people and no computer, `--pipe` with no direct line |
| `ui-link-drive` `ui-draft-drive` `ui-round-drive` `ui-ranked-drive` `ui-pub-drive` `ui-ends-drive` | two real phones (`--pipe` = no direct line; ranked `--part 1\|2\|3`; `--engine mixed` = an Android and an iPhone, `mixed2` = the iPhone hosts) |
| `ui-walk-drive` | the walk: the table's rules no other drive plays, each game played out (`--only asleep` = a phone nobody touches, until the clock has lost its game) |
| `ui-same-drive` | the same game in every browser, seed by seed; `OLD_WEBKIT` = Safari 16.0's engine too |
| any one-phone drive with `--engine ios15` | the page as an iPhone on iOS 15 reads it: no `color-mix`, no container units (`ui-mat-drive`, `ui-result-drive`, `ui-small-drive` are the three to run) |
| `ui-rope-drive` `ui-learn-drive` `ui-front-drive` `ui-hero-drive` | the practice clock · the tutorial · the opening and the title · the hero sheet |
| `ui-guest-drive` | a stranger in an app's own browser that keeps nothing (play.html's head gives it a store for the visit) |
| `ui-look-drive` `ui-replay-drive` `ui-shelf-drive` `ui-sums-drive` `ui-send-drive` `ui-again-drive` | Look back |
| `ui-rcup-drive` | the ranked tournament (v9.94): four phones from the door to the champion with a practice draft and the bell between, two ranked tables at once; `--part absent` the nameless, the sleeper, the no-show, getting up in the middle |
| `ui-sides-drive` | color says who, the side says when (v9.93): the pick, face to face, the table, the boards, the pad, the result, and the two colors |
| `ui-hour-drive` | the hour of table night wherever it stands (door, Pub, room, search), the hour itself, the waiting clock, and the way back out of a practice draft (v9.96) |
| `ui-leave-drive` | every kind of question left in the middle (hidden, Back, the page opened anew, half an answer given) and found as it was (J583); a question that comes while a pile lies open (`--only pile`) |
| `ui-ward-drive` `ui-lastact-drive` `ui-middle-drive` | a choice of ward · the last act at rest · an attack in an iPhone's short middle |
| `ui-early-drive` `ui-door-drive` `ui-autosave-drive` `ui-sound-drive` `sw-drive` | the first load · the old links · the saved game · sound · the service worker |
| `ui-chaos.js` · `contrast.js` | random taps through whole games · every text's contrast and size |
