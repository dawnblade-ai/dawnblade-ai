# THE TUTORIAL — design (T2, handoff 71, 2026-12-12)

The plan's step T2 (`ALPHA-TIMELINE.md` PART 5). T3 builds it; T4a/b write the primers; T5 builds the review. This file is the
spec those steps are held to. The mock: `docs/crescendo/mockups/tutorial-1-tip.html` (393x852): the primer sheet and a first-time tip.

**What it is.** A real game, your hero against ITS OWN MIRROR, piloted by the AI at Sharp (the campaign's opponent, so a lesson carries
over). Nothing about the rules changes: same deal, same judge, same hidden hands. The tutorial only ADDS: a primer before the first
turn, a tip the first time each mechanic comes up, the Coach's call and the game log open, and a review after the game.
Every hero has one (17 today: whatever `K.catalog.list()` holds).

## 1. How a tutorial game is told apart — `ctx.kind: "tutorial"`

Today it is not: `sit()` gets `kind: "tutorial"` (`ui/app.js` `onTrain`, `picked`), but the session and `ui/circuit-play.js` `gameOf`
record it as an ordinary `ai` game. The design follows the campaign and the daily, which already ride a `ctx` to the table
(`ui/app.js` `fight`: `ctx: {kind: "camp", ...}`):

```js
ctx: {kind: "tutorial", hero: k, tips: true}    // tips: false once the player turns them off (§6)
```

- **Set by** both doors: the title's link (`onTrain`, which passes `ctx: null` today) and F2's Tutorial card (`picked`, `s.kind === "tutorial"`).
  F4 keeps the hero changeable; changing it changes `ctx.hero` and the foe together (always the mirror).
- **Read by** the table (`TableScreen` already takes `ctx`): primer, tips, coach and log defaults (§2–§5).
- **The Field (Circuit) does not count it.** `gameOf(s, over, ctx)`: `ctx.kind === "tutorial"` returns `null` (nothing recorded,
  so no record, no streak, no "best"); the Circuit's hero page shows only "Tutorial played" (a flag, `dawnui.tut.<hero>` = `"1"`),
  which T3 stores at the game's end, win or lose. CEO default, user may overrule: a tutorial win does not count as a win anywhere.
- **Not on the wire.** A tutorial is local only (`modes().local`); `ctx` never enters `engine/` or a payload, so WIRE_V does not move.

## 2. The primer (before the first turn)

A sheet over F4's resting table, after the coin and before the deal is shown (the mock's first frame). Three parts, nothing else:

1. **The hero, in one line**: its name and class, from the card (`heroCard(seat)`), never written by hand.
2. **The plan, three lines**: from T4a/b's validated heuristics. Until a hero has them (honest gaps): the deck's printed plan only,
   the line its precon list prints (`data/formats.json` / the deck's own note); if there is none, the primer says only
   "Your deck and theirs are the same list. Watch what the Coach picks and why."
3. **The mnemonic**: T4's short phrase. Absent until T4 ships; the slot does not render empty.

One button, **Start** (in the thumb zone, the channel like every confirm). The primer shows once per hero (`dawnui.tut.<hero>`);
a repeat tutorial opens on the table, the primer one tap away in the menu ("The plan").
First line of every primer (the IDEAS line): **"Your opponent plays this same deck, and plays it well."**, because the foe is your mirror (v9.20: "It knows your deck" never said who "it" was).

## 3. First-time tips (one per mechanic, the first time it happens)

A **tip** is a small card that rises over the world, above the hand and any ask (never over the bout, the hand, the ask or the hub), the moment the mechanic first comes
up FOR YOU in this game. It names the thing, says it in one or two plain lines, and carries the CR line it rests on (tap "Rule"
to open the quote). It never blocks YOU: every control works under it. The foe waits while one is queued or open (v9.18, `waitWhile`), and a tip comes up when the table's notices are done, or not at all if the choice it is about was already made; a tap anywhere on it (or **Got it**) dismisses it, and the next
tip, if two arrive at once, waits for the next resting moment. At most one tip on screen; at most one per mechanic per game.

**The TIPS table** (T3 builds it as data, `ui/tips.js`, one row per key; P3 pins every CR quote VERBATIM from the pinned CR, this
column names the rule only; every number here is in `CR-INDEX.md`, and "P3 finds" marks a rule not cited in the repo yet). The detector reads ONLY the judge's readers (`judge.moves`/`legal`/`linkNow`/`waitingOn`/the view),
never card text, exactly as the AI does (CLAUDE.md "The AI").

| key | when it fires (the detector) | CR (P3 pins the quote) | the player's line (feed-voice rules) |
|---|---|---|---|
| `card` | (v9.18) your hand holds an attack with a pitch, a cost, a power and a defense: the game's first tip, with that card's picture and its four corners (`ui/learn.js` Corners) | CR 2.8.2 · 2.2.2 · 2.9.2 · 2.3.2 | "Most cards can pay, attack or block. Which one you use it for is the game." |
| `pitch` | the first time a payment is open for you (the table's `t3` pay state; a `paySel` move is legal) | CR 3.14.1 (the pitch zone); P3 finds the resource rule | "Pay by pitching: a card's pitch value is the resources it makes. It goes to your pitch zone, and under your deck at the end of the turn." |
| `ap` | your first action phase with 1 action point and an action card legal (`moves` has a `play` of an action) | P3 finds the action-point rule | "Each of your turns starts with one action point (the gold diamond above your hand). An attack or an action spends it. To play a card: tap it, then hold the big button." |
| `goagain` | the first time a link or card of yours resolves with go again (the view's chain: you gained an action point, CR 5.3.5) | CR 5.3.5 · CR 7.6.2 | "Go again gives you an action point back, so you can attack or act once more." |
| `defend` | the first defend step that waits on you (`waitingOn` = you, a `defend` move legal) | CR 7.3.2 | "Block with cards from your hand or your equipment. Each blocks its defense value. Or take the hit to keep your cards." |
| `reaction` | the first reaction step where a reaction of yours is legal (an attack reaction on your turn, a defense reaction on theirs) | CR 8.1.2a · CR 8.1.3a | "A reaction is played during combat, after blocks. Attack reactions on your attack, defense reactions on theirs." |
| `instant` | the first time an instant is legal for you while you do not hold priority on your own action | CR 8.1.6 | "An instant costs no action point. You can play it whenever you have priority." |
| `arsenal` | your first end of turn with a card in hand and an empty arsenal (the `arsenal` move) | CR 3.0.4b · CR 4.4.3 (end phase) | "Put one card face down in your arsenal. You can play it later, even on their turn." |
| `equip` | a defend step of a LATER turn than the first one shown (v9.20: "Blocking" has just named equipment), with gear that can block | CR 8.1.4b | "Equipment does not come back each turn like your hand, and blocking often uses it up. Hold it for the hit that matters." |
| `hero` | the first time your hero's ability is legal (`activate` of the hero, `t: "hero"`) | the hero's printed text (the pool, verbatim) | "{Hero}'s own ability is ready: {the card's text, quoted}." |
| `intellect` | your first end phase (you draw up to your hero's intellect) | CR 4.4.3 | "At the end of your turn you draw back up to {N}, your hero's intellect." |
| `dominate`/keywords | the first time a keyword of the pool shows on a link aimed at you (`linkNow`'s keywords) | the keyword's CR line | one line per keyword, from the CR's own wording (T3 lists the pool's keywords; a keyword without a line is not tipped) |

Rules for the lines: they speak to the player in the second person (a tip is a coach, not the shared feed), name no identifiers or
field names, quote card text only verbatim, and never claim a strategy (a strategy is a primer line with its A/B, §2).
A tip whose CR quote is not pinned yet does not ship (honest gaps): T3 shows only the tips P3 has pinned.

## 4. The Coach's call, on (with its WHY)

The tutorial turns the coach on for its own games, whatever the stored setting (`K_COACH`, `ui/flow.js`, read by `ui/menu.js`'s
coach toggle): `ctx.kind === "tutorial"` → on, and the call shows its `CALL_WHY` line beside the suggestion. The card stands beside your hand, never over the foe's board, and is silent while a tip shows (v9.08, `ui/coach.js`). The menu's toggle still
works inside the game (the player's last word wins for that game), and the stored setting is untouched for other games.

## 5. The game log, open

The Coach's card has a **Log** button (v9.08): one tap opens the game log. The two folded lines that used to lie over the foe's board said what
the notices and the last act already say, and hid the board they were about (V5). It closes like any sheet. Nothing else about the feed changes: shared lines name the seat (`sv`/`sp`).

## 6. Tips off

- **Per game:** a tip's own **Tips off** link (beside Got it) sets `ctx.tips = false` for this game.
- **Stored:** the menu's Settings get a row, **Tutorial tips**, `dawnui.tips` (`"0"` = off), default on. A repeat tutorial reads it.
- **Seen once, quiet after:** a tip seen and dismissed in a finished tutorial game is marked (`dawnui.tip.<key>` = `"1"`), and is not
  shown again in a LATER tutorial, unless the player resets them ("Show tips again" in the same Settings row).
- The primer is not a tip: "Tips off" does not hide it on a hero's first tutorial.

## 7. The review (T5)

(v9.19, W4) Every turn the Review shows has **Try it again**: the player sits back down at that choice (`ui/again.js`); nothing of it is recorded.

After the result screen's line, a **Review** button (the tutorial's only extra on F7). T5 builds it: the game's own record
(`session.replay()`), the three turns where your play and the Sharp line differed most, said in plain words, with both hands shown
(the game is over, so nothing is hidden; HIDDEN-HANDS.md's rule is about play).

**Built (T5a, v8.35):** `ui/review.js`. A "choice" is a moment the player's seat holds the move, no cost is being paid and more than
one move is legal; it "differs" when the player's move is not the Coach's call (`DawnSparring.explain`, Sharp, asked through the AI
worker). The three turns are the ones with the most differing choices (the earlier on a tie), shown in the order played, each with
its first difference. **T5b (open):** rank by what a choice cost (a value, not a count), and say it in plain words.

## 8. What stays as it is (CEO defaults, user may overrule)

- **The foe's hand stays hidden during play** (ranked rigor, HIDDEN-HANDS.md). The mirror is the lesson: you know their list, not
  their hand.
- **Sharp, not Steady**: the campaign's opponent, so a tutorial's lessons hold in the campaign.
- **Who goes first:** the coin, as every local game (F4). No special seating.
- **Speed:** the player's stored speed; a tip does not slow the announcer.

## 9. T3's build list (from this design)

1. `ctx: {kind: "tutorial", hero, tips}` from both doors (`ui/app.js` `onTrain`, `picked`); `gameOf` returns null for it; the flag `dawnui.tut.<hero>`.
2. The primer sheet (F4 → table), with honest gaps until T4.
3. `ui/tips.js`: the TIPS table as data + a detector that runs on each board push (`session.subscribe`), from the seat-0 view only.
4. The tip card (mock frame 2), the queue (one at a time, at rest), Got it / Tips off / Rule.
5. Coach on and log open by `ctx`.
6. Drives at 393x852, Chromium + WebKit: a tutorial game shows the primer once, at least the `pitch`, `defend` and `arsenal` tips in
   their first moment, no tip twice, no tip with Tips off, and no game on the Field afterwards.
