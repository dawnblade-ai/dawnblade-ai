# Dawnblade

[![Dawnblade: play Flesh and Blood against the computer. Free, fan-made, no ads.](icons/share.jpg)](https://dawnblade-ai.github.io/dawnblade-ai/)

**Play now: <https://dawnblade-ai.github.io/dawnblade-ai/>** (phone, tablet or computer; nothing to install, no account)

Dawnblade is a free place to play **Flesh and Blood**, the trading card game, against the computer. Pick a hero, play its real
Silver Age deck card for card, and face an opponent that plays the other decks to win. A coach can tell you the play it would make,
and why.

It is a **public alpha**: it works, it changes often, and some of it will be wrong. It is 100% fan-made and non-profit, with no ads,
forever. Flesh and Blood is Legend Story Studios' game; Dawnblade is not affiliated with or endorsed by Legend Story Studios.

## Your first ten minutes

- **Never played Flesh and Blood?** Tap **Tutorial**. It is a real game against your own mirror, with a short note the first time
  something happens and the coach at your side. **Learn the rules** has a card, a turn and every keyword in plain words.
- **Know the game?** Tap **Single player**, pick your hero, then theirs, and choose who goes first.
- **On the table:** tap a card to pick it up, hold it to read it, and hold the big button to act. Swipe sideways to see each hero's board.
- **After the game:** **Review the game** shows the turns that mattered most and lets you sit back down at one and try it again.
- **The Circuit** keeps your record, today's challenge (the same deal for everyone) and every matchup you have won.

**Keep it like an app.** On an iPhone or iPad: open the link in Safari, tap Share, then **Add to Home Screen**. An app on the Home
Screen has its own storage, so bring your progress with the backup file on the player page. After the first visit the game also opens
with no connection.

**Something wrong, or something unclear?** In a game, open the menu and tap **JUDGE!!**: your note goes with the game itself, so it can
be replayed exactly. After your first games, and on **What is this?**, there is a shorter one: *Was anything unclear?* Every note is read.

## The Dawnblade format

**Dawnblade is a fan-made sub-format of Silver Age.** Its pool is the Silver
Age Chapter 1–3 preconstructed decks exactly as printed, and it does not
follow Silver Age's rolling ban list or its seasonal hero bench. A card Silver
Age has since banned, or a hero it has benched, is still legal here. The
definition lives in [`data/formats.json`](data/formats.json).

This is a fan project. It is not affiliated with or endorsed by Legend Story
Studios. Flesh and Blood and its cards belong to them.

---

# For maintainers

**Start with [`CLAUDE.md`](CLAUDE.md)** — the working manual: the hard
constraints, the card-data rules, release and validation steps, and the engine
map. The current handoff and work list are `QUEUE.md` on the branch
`findings/queue`.

The card text is the public Flesh and Blood card database's, pinned in
`data/pool.js` and read by the parser. No card effect is hardcoded; when a card
does something new, the parser learns to read it. The page loads the pinned pool
and downloads no card database.

## No bundler, and one small build step

Plain UMD scripts in `engine/` and `ui/`. No bundler, no modules, no dependencies, no CLI.
`min/` is the one thing a tool writes for the page: copies of `ui/` and `engine/` without their comments (more than
half the download), made by `node tools/strip.js` and committed, line for line with the sources. Edit the sources, never `min/`;
`test/strip.test.js` fails a stale copy.
The game is `play.html`; `index.html` sends a plain visit there and holds the older board, kept as a test harness
(`?ui=classic`). Libraries come from a CDN at exact versions. GitHub Pages serves the repository root as-is, and the
whole thing runs from `file://` too.

```
git clone git@github.com:dawnblade-ai/dawnblade-ai.git
cd dawnblade-ai
open play.html           # that is the whole setup
```

## The engine

`engine/*.js` is a pure rules engine with no UI and no network in it. It is
where every rule actually lives, and the drills cover it (`npm test` prints the count):

```
npm test          # node --test "test/*.test.js" — no network, run on every change
npm run audit     # how much of each card's printed text the parser reads
npm run fairness  # is any card STRONGER than printed? (coverage is not faithfulness)
npm run sweep     # hero abilities, tokens, and rulings understood but not built
```

The drills are the point. Every bug this project has shipped is written down in
`CHANGELOG.md` next to the drill that now catches it, because the expensive part
was never noticing — it was reconstructing what went wrong afterwards.

## Documentation

| file | what |
|---|---|
| `CLAUDE.md` | the working manual — conventions, traps, and every rule that cost a real bug |
| `CHANGELOG.md` | per-version history, newest first |
| `QUEUE.md` (branch `findings/queue`) | the handoff — current state and what to pick up next |
| `ARCHITECTURE.md` | how the project uses Flesh and Blood materials, and the engine map |
| `LESSONS.md` | the long-form why behind every rule in `CLAUDE.md` |
| `docs/archive/` | finished plans and old handoffs, kept because the history cites them |
| `UI-GUIDE.md` | the UI surface — components, screens, the design system |
| `POLISH.md` | the quality bar the screen is held to |
| `ROADMAP-MULTIPLAYER.md` | the road to online play, and why in this order |

## Status

Two seats play real decks through the turn structure, priority, the combat chain and printed costs of the Comprehensive
Rules, and card text resolves through one shared `engine/effects.js`. Every deck card in the pool now reads something
(`node tools/approx.js`, `pool-deck-complete`).

What is left is written down rather than guessed at: `node tools/approx.js`
lists every stated approximation with a drill behind it, and `QUEUE.md` (branch
`findings/queue`) orders the remaining work. At the table an AI hero plays
Sharp (it searches its own turn) or Steady (the rule policy), the player's pick.

---

**Not affiliated with Legend Story Studios.** Flesh and Blood™ and all set names
are trademarks of Legend Story Studios®. All card names, card text, characters
and artwork are © Legend Story Studios. This is a free, non-commercial fan
project; card images are served from LSS's public CDN and credited to LSS. The
rules engine is entirely original — it implements game procedures, which are not
copyrightable, not card text. See `ARCHITECTURE.md`.
