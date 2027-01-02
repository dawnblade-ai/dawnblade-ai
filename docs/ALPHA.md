# ALPHA — the cycle spec (user, 2026-12-03)

**Status: the spec as written; the releases that built it are in `CHANGELOG.md`.** The user's notes for the Alpha cycle (written offline on a flight), turned into
a buildable spec. The work ORDER is in `QUEUE.md` (branch `findings/queue`); this file holds the WHAT and the rulings.
Server-side rules for ranked are in `SERVER-LEAN.md`.

> "We are now in the 'Alpha' development phase. The design shows enough promise to commit to. We have simplified and
> streamlined a product that will be digestible." — user, 2026-12-03. **The Alpha is the first release open to the public.**

## The newest rulings: POLISH FIRST (user, 2026-12-12) — they outrank the ranking below

> "I don't want to launch ranked/multiplayer at all yet. Focus on the single player experience. Testing, continued analysis of the
> comprehensive rules, and a push for marginal improvements across the board to the player vs ai experience. Use training the ai as an
> opportunity to validate every line of every card and every relevant section of the CR. Once the game is fully polished only then will we
> prepare to launch multiplayer - seasonal ranked hero draft, ranked 4 person and 8 person tourney modes and casual public lobbies with all
> modes available. Some time solution will be necessary too - I do consider mtg arena's rope mechanic." (user, 2026-12-12)

> "Pub list open to all but adding a password should be an option" (user, 2026-12-27). Done in v9.53: casual tables are public. Ranked is still not launched.

> "Tutorial mode. I want to scrap the 'dummy' from the game entirely. For every hero have a tutorial mode which is a mirror match with a
> ton of extra text and extra features like game log and coaching and even heuristics and pneumonics you are able to create and convey to
> the player based on the most effective strategies you are able to find. Continue to perfect the ai strategy for every matchup and explore
> other deeper level strategies and win conditions to make every game great and prepare new players for the rigor of ranked play." (user, 2026-12-12)

Also 2026-12-12 (user): multiplayer is NOT gated or hidden; the user is the only tester of the single-player version. The plan that carries
these out is `ALPHA-TIMELINE.md` PART 5 (branch `findings/queue`); training the AI is the validation (`tools/witness.js`, `WITNESS.md`).

## The newest ruling: THE VISUAL CHAPTER (user, 2026-12-22) — it orders the work from v8.99 on

> "Don't overthink the ai 'smartness' - steer all our efforts in the visual department. I believe the card functionality and ai competence
> is in the green. The final stage is to continue to improve the visuals. Maximize and minimize and optimize. Add in any settings that the
> player can use to fine tune their experience such as hold time and notification time." (user, 2026-12-22)

> "The action needs to be clearly narrated and easy to follow, when multiple things happen they need to stack down the screen and pile up,
> each with their own timer of how long to disappear." (user, 2026-12-22)

The plan is `ALPHA-TIMELINE.md` PART 8 (branch `findings/queue`). CEO reading: work on the computer's play or on cards now waits for a player's report.

## 0. What matters most this cycle (the user's own ranking)

1. **The announcements: the biggest QoL item.** They let the user check that the right thing happened. Every card effect
   is announced as it happens; beats last a little longer; a beat's hold starts only after its card image has loaded.
2. **Allies can be targeted** (J19): "definitely stood out".
3. **Sideboard upgrades**: the main thing single player and multiplayer share, and a big help for testing.
4. **The channel buttons (§1)**: "will make the game much more satisfying to play and make it feel unique."
5. **Single player quality (§4)**: it is how we test, and so how we ship a better multiplayer alpha.
Everything else the user called "very minor". The user is playing one hero at a time to find the obvious bugs: their
reports keep arriving, and fixing them comes before new features (`node tools/reports.js`).

## 1. Channel buttons — a hold that charges, timed to the decision's weight

A button press is a **channel**: hold it while a charge fills, and it fires when the charge completes. Let go early and
nothing happens. You play in a rhythm instead of tapping fast.

| action | channel | ruling |
|---|---|---|
| **Pass while the judge has a legal non-pass play for you** | **1.5 s** | user (J33, 2026-12-05: "2 s is slightly too long, 1.5 would be better") |
| **Pass with nothing you could play** | **0.5 s** | user |
| **Open a card preview** (hold the card) | **1.0 s**; a tap anywhere closes it | user |
| No blocks, with a legal block available | 1.5 s (same as pass) | user (approved the proposal; J33) |
| **Make a play (incl. an attack) / confirm blocks** | **1.0 s** | user, 2026-12-04 |
| **Confirm a payment** | **1.0 s** | user, 2026-12-04 |
| **Enter a match or the queue** | **2.0 s** | user |
| Other menu buttons, where a misclick costs nothing | a tap, no channel: menus stay fast | user |

- **One reader decides the weight**: "does the judge have a legal non-pass play for this seat" (`judge.legal`), the same
  on both engines. **This replaces the earlier plan** (QUEUE: J9's purple "Break the chain", J26's two-tap red "No
  blocks"). It also fixes J12 (an inspect that flashes and vanishes).
- The charge must be visible (a ring or bar filling, in the button's colour), with a light sound or haptic when it fires.
- **RULING (user, 2026-12-09): it is fine to make players tap through non-decisions** (an empty search sheet, a
  one-candidate discard cost, an unpayable pay sheet's decline): "I want them to feel the actions and mechanics that are
  at play." Do NOT auto-answer them client-side.
- **RULING (user, 2026-12-10): "we shouldn't see our opponent's sideboard choices before the game starts."** Shipped
  v7.78: boards are SEALED (commit, then open once both are sealed), so no seat can answer the other's board. The plain
  host still needs the opened cuts to referee; the lean wiring (M13 S3c) hides the cuts until the end of the game.
- **RULING (user, 2027-01-02): "Yes, show how everybody did in the Daily Challenge!"** (v9.95). One phone sends its first
  finished game of the day once: result, turns, and a number made up for that day. The secret id still leaves the phone
  with a ranked result alone. CEO defaults, the user may overrule: two facts and no list of names (a day can be started
  again in a private window); the phone is believed; the calendar is New Zealand's, and yesterday still counts.
- **WISH (user, 2026-12-09), later:** each player may customize the channel time per button (a settings screen over the
  table above; `ui/channel.js`'s `scaled` already applies one page-wide factor — per-button overrides would sit there).
- Possible clashes: a tap on a hand card SELECTS and a 1 s hold PREVIEWS; the announcer's 150 ms "hold to keep a beat up"
  (`ui/announce-view.js`) must not fight a channel underneath it.

## 2. The ranked clock — 15:15

**Designed in full, with the rope and sudden death: `docs/MULTIPLAYER.md` section 2 (2026-12-25). It wins where the two differ.**

- In RANKED (1v1 and tournament), each player has **exactly 15 minutes**, counting down only while they **hold priority**.
- Drawn **between the two health bars**, reading like a fighting game's clock: **`15:15`** = your minutes : theirs.
  It shows whole minutes until the last minute, then seconds.
- The side that holds priority **flashes redder once per second**.
- Clocks run in the browsers (`SERVER-LEAN.md`): each action carries its time, both peers time each other, and the game
  record carries the times so a dispute replay can check them.
- **At 0:00 the player who ran out first LOSES** (user, 2026-12-03). **If both players are under 30 seconds, a sudden-death
  mechanic is needed** (not designed yet). **Timer specifics are on the back burner** while single player is perfected;
  single player has no clock.

## 3. Menus — thumb first, low friction

- **The opening**: title → **public player ID + display name** → **Single player | Multiplayer** → … The goal is to get
  people through the menus and into the next game fast.
- **Public player ID** = a short code derived from the secret ID (a hash), so the public one can be shown and shared and
  the secret one never is (`SERVER-LEAN.md` identity rules: display name ≤ 24 chars, text-only rendering).
- **Back is never at the top of the screen.** One home for it in the thumb zone, on every screen (the tester found it at
  the top on some). Primary actions sit at the bottom too; J10's pitch-order Done moves to the thumb zone.
  **Defaults (v7.40, M7a — no ruling asked):** Back sits bottom-left in the bottom row beside the primary; where a bottom button
  already goes back (Stop looking, Leave, Cancel) it is that button; a list screen with no bottom row floats Back bottom-left; the
  F3 peek's top X became that Back; the F8 menu sheet keeps its close X (a bottom sheet; the scrim also closes it). Drive:
  `tools/ui-flow-drive.js --only thumb` (bottom 40% at 393x852 and 375x548).
- **Hero select: every portrait on one screen**, no scrolling (it is also the draft board). The pool's 17 heroes in a
  4–5 column grid fit 393x852 at ≥ 44 px per portrait; count the heroes from `data/formats.json`, don't hard-code it.
  **Built (v7.42, M7b — defaults, no ruling asked):** the title shows a WHO chip (name + public ID) on the hero band and two
  buttons, **Single player** (the select) and **Multiplayer** (Ways filtered to two phones + online); "Ways to play" keeps
  every way (the Dummy, the Daily). A raw first visit passes WHO once on its way to either. WHO = the public ID, the name, and
  the backup: ONE file holding the secret key AND the campaign record (a lost record is a lost campaign); a restore MERGES the
  record into the phone's. **Since v9.16 (user, 2026-12-24) the file also holds the sideboards, matchup notes, finished tutorials,
  settings and the game in progress** (`ui/backup.js` `KEEPS`; never a server seat or sign-in). The secret is local until M14 (ranked keeps the server's anonymous sign-in + recovery code). The
  ranked name sheet is prefilled from the local name but still takes the SERVER's 3–16 rule: the database bounds the name
  (002_players.sql CHECK 3–16, 003_names.sql unique fold) — moving it to 24 and dropping uniqueness is M14's migration.
  The SELECT: a vs bar (you | foe; tap a side to re-pick it), 5 columns × the pool's rows sized to the height left (no
  scroll at 375x548), Go first | Go second, the pre-match record (both orders, yours outlined), Back · Random (an unbeaten matchup) · Fight; the record and the count wait for a first game (v9.63).
  Marks: on your-hero pick a bar of that hero's won halves; on the foe pick two halves (first | second), green once won.
  A campaign half counts SHARP AI games (ai, road, daily — the Road's rule); the Dummy, Steady, friendly and ranked do not.
  Fight / Random go to F4 with "You chose" (no coin); F4's Back and its two halves return to the select.

## 4. Single player — the campaign

- **You beat single player by winning EVERY matchup in EVERY turn order.** In single player **you always choose the turn
  order**: no flip.
- **THE FIELD — the progress grid (RULING, user 2026-12-03):** one BIG grid the player scrolls through. The player's heroes run down
  the side, the opponents across the top. Each box is split in two (going first / going second), showing the player's
  record (W–L) in that half, and a half **turns green once a single win is recorded** there. All green = single player
  beaten. Built from the pool (`data/formats.json`), never a hard-coded count. **Mirrors are on the grid** (user, 2026-12-03).
- **Your record before every match** (user, 2026-12-03): the pre-match screen shows your W–L in this matchup, in this turn order
  (and the other turn order beside it).
- **"Start random unbeaten campaign match"** (user, 2026-12-03): one button that picks, at random, a half-box that is not green
  yet (your hero, the foe, the turn order) and starts it. It sits beside the new matchup select.
- **The matchup select = the original Smash Bros-style concept** (user, 2026-12-03): every hero portrait on ONE screen (§3),
  you pick your hero, then the foe, on the same board, with your campaign marks on the portraits.
- **Build on what exists:** the Circuit already has THE ROAD (`docs/crescendo/SCREENS-CIRCUIT.md` C5/P5: a foe clears on the
  first win against it by ANY hero) and Mastery (P4). The grid generalizes the Road to hero x foe x turn order: check that
  the stored game receipts carry `me`, `foe` and who went first so past wins fill the grid, **RULING (user, 2026-12-03): the
  Road RETIRES into THE FIELD** — the grid's name. The Field is the one screen where the player views their stats, fills
  the grid and clears the single player campaign; **later the same format shows their career MULTIPLAYER results** (a
  second Field over ranked receipts), so build it to take any set of game receipts, not campaign games only. The user's 2026-11-27 bar for the look: Melee's character select.
  **Built (v7.43, M7c — defaults, no ruling asked):** the Field is C7 (`ui/circuit-play.js`), doors on the Circuit (its card
  replaces the road's) and the select ("Field n / N ›"). Boxes are 96 px wide so each half is a ≥ 44 px tap; a tapped half +
  FIGHT, or RANDOM (one you have not won), seat a "You chose" match whose Back returns to the Field. The result plate draws `half` / `field`
  beats and offers NEXT UNBEATEN after a campaign game. Old `road` receipts still count; the Road's screen, doors and F4 label
  are gone (the store keeps its marks, undrawn). Not yet: the deck peek on the select (M8 or later).

## 5. The board — small things the tester wants

- **Threatened damage on the health bar** (J14): the part an attack would take shows red BEFORE it lands.
- **Reorder your hand**: left/right arrows above the selected card move it one place.
- **The opponent's hand counts sometimes lag**: find out whether the announcer queue holds back the state the board draws.
- Card corners (J25): pitch top-left, cost top-right.

## 6. Sideboards — presets, recommendations, and a guide

- Saved boards per matchup **and per turn order** (two per matchup), and a recommended board for each (built offline after
  the AI round; QUEUE item 10).
- **A sideboard guide**: notes per matchup, written after each game and shown before each game. The user says tournament
  rules allow bringing one. Shown on the sideboard screen and during the 1 minute ranked sideboard window.
- Sideboarding is on at the Daily (J8 ruling).
- **Built (v7.44, M8 — defaults, no ruling asked):** two boards per matchup, going 1st | going 2nd, behind a toggle on the
  sideboard screen (`ui/loadout.js`), opening on this game's order; keys `board.<hero>.<foe>.<1st|2nd>`, falling back to the
  hero's board, then the default. The guide is ONE note per matchup (both orders), written on the sideboard screen or from the
  result pad's note button, shown on F4 before the game. The recommended slot is drawn empty. Networked tables still send the
  hero's board (the lobby does not know the foe at its board step). Not yet: the guide in the ranked 1-minute window (M15).

## 7. Alpha branding

The first public release gets a strong identity: an **ALPHA** mark on the title and a version badge reading
`ALPHA v7.xx`, used the same way everywhere it appears. **A fan-made, non-profit notice** belongs on the title of any
public build (Flesh and Blood is Legend Story Studios' game; Dawnblade is not affiliated with it).

## 8. The sweep — find this cycle's bugs' cousins

For each kind of bug this cycle found, search the code for its other cases, and add a drill so that kind can't come back:

| this cycle's bug | the sweep |
|---|---|
| J22/J27: chain closes, declared hand blocker stays in hand | every `closeChain` / fizzle path: are chain and blocker cards filed? an `invariants.js` check: after the chain closes, nothing is left on `blockH/blockG` |
| J28: the engine chooses for the foe | every op that takes cards from a seat without a prompt (`slice(-v)`, `[0]` picks): "at random" stays random, otherwise the owner picks |
| J23: auto-pitched payment | every cost path that pitches without the pay sheet when a person holds the seat |
| J24: printed value shown, not the live one | every number the screen shows that has an engine reader (`defendValue`, power, cost) |
| J19: a legal move with no visible control | for each legal action kind, a drill that a visible control reaches it (like `promptctl`, but for actions) |
| J13 / hand lag: the board shows stale state | every place the screen draws from a delayed copy of the state |
| J10 / back at the top: a control out of thumb reach | box drive: every primary or back control inside the bottom thumb zone, on every screen |
| J11/J21: an effect with no announcement | for each feed line kind, is there an announcer beat? (a census like `noopvoice`) |
