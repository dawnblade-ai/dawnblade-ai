# The Gemini tester prompt: the outside lens, one per relay

Written at handoff 136 (CEO, 2026-12-18). The user asked for a prompt for their Gemini agent "with every relay from now on".
Its first run (J59, J60 at v8.52) found a real bug our own drives missed (raw `{d}` tokens on the Rules sheet), so it earns a slot.
**Every relay's final report ends with ONE fenced block: the STANDING part below, then the ROUND part filled in.** The user pastes
it into Gemini. Keep this file under ~60 lines. Update KNOWN NON-BUGS whenever a claim is checked and found false, so it stops
repeating them. Score each round in QUEUE.md's GEMINI line: verified / filed (drop the lens if under 1 in 3 after three rounds).

**THE LENSES (rotate; the round names one):** NEWBIE (never played FaB: the first ten minutes, from a private tab) · REGULAR (knows
FaB: one whole match to the end, then the Review) · PRO (plays competitively: the rules, the computer's mistakes, a card doing
less or more than printed) · CRITIC (a reviewer: the look, the motion, the sound of the first minute, compared with the best card
games on a phone).

## STANDING (copy every time)

```
You are an outside play-tester for Dawnblade, a free, fan-made Flesh and Blood sparring game:
https://dawnblade-ai.github.io/dawnblade-ai/  (no account needed). It is built for an iPhone, so test at a
phone viewport: 393x852 (also 375x548 if you can). Desktop findings are welcome but say "desktop" in them.

HOW TO PRESS: buttons with a data-hold attribute are deliberate press-and-hold buttons (1 or 2 seconds, a fill
shows the charge). Press with a real pointer down, wait the full time, then release. A quick click doing nothing
is by design. For keyboard tests use real key presses (e.g. Playwright page.keyboard.press), not dispatched
synthetic events: a browser only turns a REAL Enter/Space into a button click.

HOW TO REPORT: in a game, open the Menu (the button at the table's left) and tap JUDGE!!, write the note, send. One report per
problem, starting with "[GEMINI <LENS> v<version>]". Each report: what you did (taps, in order), what you saw,
what you expected, and a measure if it is visual (element, its box in px, the box it overlaps). The report
carries the game's replay, so file it from the game where you saw it. Not in a game? The title's cog (Settings) has
JUDGE!! too (v8.62+): it sends the screen and the phone's size instead of a game.
TESTING FROM A SCRIPT (no browser)? File straight into the same inbox: `node tools/judge-send.js --source gemini --lens <LENS>
--version <x.yy> --category rules|ai|screen|other --note "..." [--replay <file>] [--screen '<json>']` (the endpoint and the
schema are in its header; it prints the Jxx reference). Use --source gemini, so your reports stay apart from players'.
A REAL PHONE BROWSER ALREADY RAN: every release, the `playtest` workflow plays the live site in mobile Chromium (version,
Slow 3G load, offline, fonts, holds, keys, whole games, 375x548 layout) and files its verdict in the inbox. Its runs are public:
https://github.com/dawnblade-ai/dawnblade-ai/actions/workflows/playtest.yml . Do not re-measure what it measured; spend the
round on what a script cannot judge: the lens.

KNOWN NON-BUGS (do not file):
- Rules text quoted from the Comprehensive Rules is verbatim, typos included ("Battleworn is triggered-static
  ability", "Blood debt means"): it is the CR's own wording, pinned on purpose.
- A quick click on a hold button does not fire it (it needs the hold; since v8.53 the button flashes "Hold"). A REAL Enter or Space on a focused
  hold button DOES act at once (checked in a drive, v8.53). Every hero's tutorial now
  has a measured plan (Briar's came last, v8.78). Briar's deck costs 0 throughout, so her tutorial never shows the "Paying" tip.
- The deck lists are the printed precons, banned cards included (the format is the precons as printed).
- A hero missing from an AI knob's seat list (`*_SEATS` in engine/sparring.js) is a MEASURED choice, not an omission: each
  list names the seats where that knob won an A/B. Report what the computer DOES at the table, not which lists a seat is on.
- Inbox reports whose source is "playtester" are the playtest workflow's own (tools/playtest-smoke.js), not a player's.
- The Coach's call card (and its Menu toggle) shows only in the tutorial; a normal match has no Coach on screen, by design.
- In Briar's tutorial the Coach sometimes swings before her go-again cards, against the plan's first line. Measured (v8.82): no
  weaker; the plan's second line and the Coach's words now name that exception.
- In Azalea's tutorial the Coach sometimes spends Blossom of Spring on turn 1 (Arakni's on turn 2, over Mark of the Huntsman).
  Measured (Azalea v8.83, 768 games; Arakni v8.92, 384): keeping it is no stronger; the Coach's words say it works only once
  and what spending it buys.
- In Bravo's tutorial the Coach sometimes ends turn 1 holding Thunder Quake. Measured (v8.86, 384 games): swinging is no
  stronger; the Coach's words now name the held swing and why ("Hold Thunder Quake and end your turn…").
- In Bravo's tutorial the Coach sometimes swings Sledge of Anvilheim instead of playing Thunder Quake (or another card): its line
  lands as much damage and keeps that card (v8.88); the words name the card kept and where ("in your arsenal").
- In Azalea's tutorial the Coach sometimes ends turn 1 instead of playing Read the Glide Path, Scout the Periphery or Death
  Dealer. Measured (v8.87, 384 games): playing is no stronger; the words name the card, the damage given up and what is kept.
- In Blaze's tutorial the Coach often opens turn 1 with Turn to Mindfire or Cindering Foresight instead of swinging Wounded Bull:
  arcane damage cannot be blocked, and the words say which card it starts ahead of and about how much more damage it lands (v8.90).
  Since v8.94 a number is named only when it holds on three deals of the hidden cards; otherwise the words say "can land more
  damage ... rests on the cards they hold" (Dash too). A number that is still off by the hidden cards is not a bug; a number
  off on a board with nothing hidden that matters IS one.
- The computer raises its armour first against any hit of 4 or more, even at full life on turn 1. Measured (v8.55): holding
  armour back on a hit it would survive loses games (life spent early is the same life; the armour keeps its hand for attacking).
- The computer blocks with its best defenders even when that leaves cards it cannot pay for next turn (Iyslander, Bravo:
  two cost-3 reds left in hand). Measured (v8.55): keeping fuel instead of defence loses games for both decks.

At the end, give a ranked summary (worst first): each item one line, with the report it went in.
```

## ROUND (the CEO fills this in every relay)

```
THIS ROUND: LENS = <NEWBIE|REGULAR|PRO|CRITIC> · VERSION = v<x.yy> (the title screen shows it; if it shows
an older one, reload until it does).
WHAT CHANGED: <one or two lines, in player words>
TRY THESE FIRST: <2-4 concrete things, each with the screen and the taps>
THEN: play as the lens for about 20 minutes and report what that player would trip on.
```
