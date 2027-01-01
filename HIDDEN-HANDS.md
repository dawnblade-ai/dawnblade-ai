# HIDDEN HANDS — design for the two-phone table

> **What is played today** is `SERVER-LEAN.md`: each phone steps its own copy and never holds the other's cards. The referee designed and built here (H2, H3: `engine/referee.js`,
> `engine/hub.js`, `tools/serverrun.js`) left the game in v9.91 (`docs/REFEREED.md`; git v9.90 has it). What each seat may SEE (§2, `engine/view.js`, `test/blind`, `test/reveals`) still rules.

Written 2026-11-07 on `research/hidden-hands` from `main` at v5.99.
RULING (user, 2026-11-07): *"Hidden hands is a must."* A ranked Elo ladder depends on it.

**Recommendation in one line:** build **one referee module** that holds the
full state and sends each seat `view(state, seat)` plus reveals. It runs **on
the host phone for casual play now**, and **in a neutral place (a third device
or a free-tier server) for ranked later**. It is the same code in both stages.
Do not build peer-to-peer mental poker unless trustless serverless play becomes
a requirement. The reasons are in §3 and the measurements in §5.

Every number below comes from a command. Rerun it and don't trust the prose:

```sh
node tools/hidden-census.js [--cards]     # §2: the parser's census of the pool
node tools/hidden-spike.js 30 hh2 [--ex]  # §5: self-play, every step judged from each seat's view
HHRNG=real node tools/hidden-spike.js 30 hh2   # same run, with the seed given back (isolates randomness)
node --test test/view.test.js             # the view drills (sabotaged: identity view fails 4/4)
```

---

## 1. Threat model

**The attacker** is the other player, holding their own phone with devtools,
a modified copy of the page (it is open source), and full control of
everything their phone sends. They cannot read the other phone's memory.

### Today (v5.99): `peers-hold-full-state`

Both phones run `judge.reduce` in lockstep over the same action log from the
same seed (`engine/net.js` header). So **each phone holds everything**:

| leak | where |
|---|---|
| the opponent's hand and face-down arsenal | `game.sides[o].hand`, `.arsenal` |
| **both decks' full order** | `sides[*].deck` |
| **every future draw, shuffle and random pick** | `game.rng`: the seed IS the future. Even with the decks redacted, a phone holding the seed can replay the shuffle |
| which card a uid is | uids are counted in **public decklist order** (`build.js`), so a uid alone names the card |
| the first-player throw | `lobby.js` THROW is sent seat to seat in the clear: a modified client can wait for the other throw and then answer it |
| private looks | `game.revealed` (Compass of Sunken Depths, Scout the Periphery) is ONE game-level field both seats read |

### What a phone must never learn
1. The opponent's **hand**, **face-down arsenal**, face-down banished cards
   (intimidate, CR 8.5.10), and face-down equipment.
2. **Either deck's order, its own included.** A player knows their deck's
   *composition* (the decklist minus every card they have seen), never its order.
3. **Any random outcome before it happens**: shuffles, random discards,
   intimidate's pick, die rolls, Arakni's random Agent. This means no phone may
   hold the seed of a stream that will decide one.
4. The opponent's throw before committing its own.

### What a phone may learn, and when
CR 3.0.4a: *"The arms, banished, chest, combat chain, graveyard, head, hero,
legs, permanent, pitch, stack, and weapon zones are public zones."*
CR 3.0.4b: *"The arsenal, deck, and hand zones are private zones."*
CR 3.0.4c: *"A public zone may contain a private object, if the object is made
private while in that zone, or if the object is moved into that zone as a
private object."* CR 3.0.4d covers the reverse: public objects in a private zone.

- **Always:** every public zone; every zone's **size** (hand count, deck count,
  arsenal occupied or not); both decklists (precons, public by format).
- **When a card is played, pitched, or declared as a defender:** that card. It
  moves to a public zone.
- **When an effect reveals:** the revealed cards, for as long as the reveal lasts.
  Examples: clash, fusion, Brain Freeze's "reveals their hand", boost's banish
  from the top, Strongest Survive's optional reveal.
- **Its own private looks:** the top N of its own deck under opt or Compass,
  and its own deck while searching it (Flamecall Awakening). The other phone
  learns only the count.
- **Known positions in a private zone.** If a card went to the bottom of a deck
  from a public zone (the pitch zone at end of turn, Preserve Tradition), both
  players know it is there. If a card went from a hand to the top of a deck
  where the other player saw it (Brain Freeze), they know it too. *The spike's
  view does not model known positions yet. See §4.1.*

---

## 2. Census: what touches hidden information

Asked of the **parser** (`fxParse` over every card in the 15 pinned precons:
op heads plus `hasKw`), and cross-checked against the printed text. Counts are
**printings** (name|pitch); 390 printings in the pool, gear and heroes included.

| class (parser op heads) | printings | examples |
|---|---|---|
| DRAW (`draw`) | 21 | plus the rules: opening hand, end-phase draw to intellect |
| LOOK/REORDER own top (`opt`, `lookOrder`) + kw **opt** | 11 / 12 | Blaze's Oracle, Cindering Foresight, Azalea's Spire Sniping |
| REVEAL from hand/deck (`reveal`, `revPitch`, `revColorPitch`, `revWard`, `foeReveal`, `foeDiscardUnlessReveal`) | 16 | Brain Freeze, Strongest Survive, Ravenous Rabble, Saltwater Swell |
| **RANDOM pick from a hand** (`discardRandom`, `intimidate`) + kw **intimidate** | 6 (2 kw) | Kayo's Pulping, Bare Fangs, Wild Ride; Lyath's Sadistic Scowl, Smash Instinct |
| Opponent discards (victim chooses) (`foeDiscard`) | 3 | Pummel, Loot the Hold, Short Shrift |
| Chooser picks from a revealed hand (`foePick`) | 2 | Brain Freeze (Pass Over is a graveyard target: a parser false positive) |
| Hand → deck (hidden destination) (`foeHandToDeck`, `bottomSelf`) | 3 | Boulder Drop, Under Loop |
| Hand → face-down arsenal (`reload`, `eachArsPut`) + kw **reload** | 3 | Take Aim, Bolt'n' Shot, Concoct Disorder |
| Face-down arsenal leaves or flips (`foeArs*`, `allArsBottom`) | 7 | Disable, Fault Line, Wreck Havoc, Loot the Arsenal |
| Top of a deck leaves face-up (`foeBanish*`, `foeDeckDestroy`) + kw **boost** | 5 + 20 | Arakni's Marks, Art of Desire, Goon Tactics; all of Dash's boost |
| Both deck tops revealed: kw **clash** | 8 | Kayo's Clash of Might/Agility/Vigor, Test of Might |
| Hand → soul: kw **charge** | 12 | Boltyn's deck (the soul is public: RULING 2026-11-07, §7) |
| Die roll (`intRoll`) | 1 | Knucklehead |
| **Text only** (the parser has no op head for them) | 9 | Flamecall Awakening (the pool's ONLY **search + shuffle**), Reincarnate and Beaten Trackers (react to a *random* discard), Savage Feast (random discard as a cost), Compass of Sunken Depths (look at top), Preserve Tradition and Rising Sun, Setting Moon (to the bottom of a deck), heroes Azalea (arsenal → bottom, top → face-up arsenal), Bravo (flip a face-down arsenal card), Arakni (becomes a *random* Agent of Chaos) |

**Total: 117 printings (87 distinct card names) touch hidden information or a
random/secret choice**, on top of the rules every game uses. Grouped into
**protocol cases**, the things a protocol must carry:

| # | protocol case | carried by | difficulty |
|---|---|---|---|
| P1 | **Own draw**: a private deal to its owner only | rules, 21 cards | easy for a referee; the core of mental poker |
| P2 | **Play / pitch / defend** from hand or face-down arsenal: the actor reveals | every turn | easy (the action carries the card) |
| P3 | **Commit without reveal**: hand → face-down arsenal, hand → top/bottom of deck, pitch → bottom of deck in a chosen order | rules + 6 cards | medium: the action must NOT name the card (a slot handle, not a uid) |
| P4 | **Private look and reorder of own top N** (opt, Compass, Spire Sniping) | 13+ | medium: reveal to the owner only, then commit a new order |
| P5 | **Public reveal from a deck top** (clash: BOTH decks, boost, Marks, Goon Tactics, Azalea) | 35+ | medium: reveal to both, mid-resolution |
| P6 | **Reveal from hand** (fusion, Brain Freeze, Strongest Survive: the victim's own choice) | 16+ | easy as data; the victim chooses, so it is a prompt to the hidden side |
| P7 | **Random pick from a hidden hand** (discard at random, intimidate → face-down banish) | 9 | **HARD** for P2P: joint randomness over cards one side cannot see |
| P8 | **Victim-chosen discard / chooser picks from a revealed hand** | 5 | easy (a prompt addressed to the hidden side) |
| P9 | **Search own deck + shuffle** (Flamecall Awakening) | 1 | **HARD** for P2P: the whole deck is opened to its owner, then a fresh joint shuffle |
| P10 | **Face-down arsenal or equipment flips or leaves** | 7 + gear | easy (reveal on flip or leave) |
| P11 | **Randomness over public things**: opening shuffle, die roll, random Agent, the throw | 4 | easy with a committed joint seed |
| P12 | **Known positions in a private zone** (pitched cards at the bottom, Brain Freeze's top) | rules | medium: the view must carry "known" slots |
| P13 | **Validating an action whose legality reads a hidden hand** (affordability before the pitch, "your hand holds an arrow") | engine | **HARD** for anyone who is not the authority (§5: 2.2% of steps) |

---

## 3. Options

### (a) P2P commit-reveal ("mental poker")
Each deck is encrypted with **both** players' commutative keys (SRA over
BigInt, which Safari supports) and shuffled by both. A draw means the opponent
releases its decryption share for one card to the owner. At game end both keys
are revealed and the whole game replays through `judge.reduce` on full
information as an **audit**.

- *Why not plain "each phone shuffles its own deck and commits hashes":* the
  owner would then know its own deck order (a cheat, §1.2), and could stack it.
  Mixing in an opponent seed after the commit stops the stacking but still lets
  the owner compute the order. Hiding the owner's own order needs two-key
  encryption or a third party.
- **P7 (random pick from a hidden hand):** a joint coin flip (both commit a
  seed hash, then both reveal) picks a **slot index**. The owner reveals that
  slot's card, and the opponent can verify it only at the audit.
- **P13 cannot be checked live.** The opponent cannot know an action was
  affordable until the pitch is revealed, and some actions not even then
  ("my hand holds an arrow"). Validation becomes **trust now, audit later**.
- **Engine cost: the biggest of the three.** Each phone runs the reducer on a
  *partial* state. Any resolution that needs a hidden card (a draw mid-effect,
  clash, boost, a random discard) must **suspend**, run a network round trip,
  and resume. The spike measured that need at 5.8% of seat-steps, in the middle
  of `effects.js` resolutions. All 13 protocol cases need their own message
  shapes plus an audit replayer.
- **Cost:** XL (estimate 8–12 sessions), and the highest rules risk. **Benefit:**
  trustless and serverless. **Cheating is detected only after the game.**

### (b) Host-authoritative
The host phone runs `judge.reduce` on the full state and sends the guest
`view(state, guest)` plus reveals. The guest sends intents only.

- The guest's devtools see nothing hidden. **The host sees everything,** and
  could alter outcomes undetected unless the log is audited.
- Fix the seed (P11) with a commit-reveal: the host commits `H(seedH)`, the
  guest replies `seedG`, the host reveals, and `seed = H(seedH‖seedG)`. The
  host can then no longer bias the shuffle, and a post-game log plus seed lets
  the guest replay and verify every outcome. Peeking cannot be fixed this way.
- Engine cost: small. `view`, a per-seat feed, and reveals on the commit.
  `judge.reduce` is unchanged because it always runs on full state. P13
  disappears because the authority validates.
- **Acceptable for casual play** if labelled honestly ("the host's phone holds
  the deck"). It is a strict improvement on today, where both phones see all.
  **Not acceptable for ranked.**

### (c) Neutral referee
Option (b) with the host role on a device neither player controls: a third
phone (a friend or a store judge), or a server. The engine is dependency-free
UMD and already runs under Node in `npm test`.

- Candidates: **Cloudflare Workers + Durable Objects** (one stateful object per
  room, WebSocket-native, free tier) or **Supabase Edge Function + Postgres +
  Realtime** (per-move state load and store; SUPABASE.md's Deno compatibility is
  *unproven*: "ought to" is the first thing to prove).
- The referee is also the **ranked result authority**: it alone writes the Elo
  result, runs the throw, holds disconnect and forfeit clocks, and publishes the
  end-of-game log for audit and replays.
- Cost: the server proof plus operations. The free tier fits casual-scale
  ranked play, but no paid service may ever be *required*: if the server
  disappears, casual play (b) still works.

### Verdict

| | casual (now) | ranked (later) | engine cost | trust |
|---|---|---|---|---|
| (a) mental poker | yes | yes, with audit-after | XL | none needed; cheats caught after the game |
| (b) host referee | **yes** | no | S–M | trust the host |
| (c) neutral referee | optional (third phone) | **yes** | (b) + M | trust the referee |

**(b) and (c) are one design in two stages.** Write the authority once as
`engine/referee.js` (`createReferee({seed, builds}) → {intent(seat, action) →
{commits per seat}}`) and choose where it runs: inside the host phone (casual),
a third tab or phone (tournament), or a server (ranked). `net.js` already
anticipated this: *"keeps Phase C's move to a real server a RELOCATION of the
sequencer rather than a rewrite"*. The difference is that the sequencer becomes
an authority and the follower stops running the reducer on full state.

---

## 4. Engine changes

### 4.1 `view(state, seat)`: `engine/view.js` (built in H1, v6.02)

**Status at v6.02:** on the page (sparring.js calls it). Items 1–4 below are
built and drilled in `test/view.test.js`: the census is `CARRIERS` in
view.js; the own deck is its composition (`_unordered`), the foe gets
`unseen`; the known slot built is the pitch-zone bottom block (`_kb`);
`laMask` is `determinize(view)`. **H2.4 built the rest** as two more marks
(game.js `KNOWN_MARKS`, cleared when stale by `judge.clearKnown`, drilled in
`test/known.test.js`): `_kt`, a known top (a public reveal of the top, a clash,
Brain Freeze's hand-to-top; a private reorder or a card put above it ends it;
drawn, it becomes known in hand), and `_kh`, known in hand (a hand reveal, a
fusion reveal, a known top drawn; any card of that hand going somewhere hidden
ends it for the whole hand). The three §7
questions are switches in view.js (`SWITCHES`), set by the user's ruling of
2026-11-07 (§7).
The text below is the spike's design, kept as written.

Redacts, for seat S: the foe's hand, face-down arsenal, intimidated cards and
face-down gear; **both decks** (count kept); and **`game.rng`**. A placeholder
has no text and a **positional** uid (`?<seat><zone><i>`), because a real uid
is a decklist index (§1). The spike found that the view must also **show**
cards that judge.js keeps in the hand after they went public:

- **`blockH`**: declared defenders stay in the hand until damage (`judge.js`
  ~2577). The combat chain is public (CR 3.0.4a).
- **`paySel`**: a card picked to pitch. The pitch zone is public, and today the
  selection crosses the wire one card at a time.
- **`pending`**: the card being played and paid for is still in the hand.

To do before it ships:
1. **A card-carrier census, like `invariants.js`'s.** Several game fields copy
   card objects: `revealed`, `featured.card`, `pend.card`, `chainCards`,
   `_discWay`, `prompt`/`promptQ` option lists, `intimidated`, `hist.*Names`.
   Each needs a visibility rule. The drill is the scramble: the
   `test/lookahead.test.js` drill, generalized. Swap hidden cards and
   `view` must not change, over self-play positions for all 15 heroes.
2. **Composition, not just counts.** The rule policy legitimately weighs its
   deck's *composition* (`judge.boostShare`, sparring.js v5.37). The spike's
   view erased it, and Dash's boost call flipped in 22 of 13,231 decisions. Keep
   the own deck as a canonically sorted multiset flagged `_unordered`, and give
   the foe an `unseen` multiset (decklist minus public cards).
3. **Known slots** (P12): pitched-to-bottom and revealed-then-replaced cards
   stay face-up-to-both inside the placeholder list.
4. **One body with `laMask`.** `laMask(g, seat, k)` should become
   `determinize(view(g, seat), k)`. It already pools exactly the foe's hand,
   deck and face-down arsenal, and reseeds. The scramble drill then proves both.

### 4.2 Legal actions from a seat's own view
Measured (§5): `judge.legal(view(g, s), a, s)` accepted **every one** of 13,231
actor actions, and the rule policy run on its own view chose the same action
**99.8%** of the time (all 22 misses come from item 2 above). So **a phone can
propose from its view alone**: the AI seat and the "<Hero>'s call" advisor too.
**Validation stays with the authority.** The observer's view cannot validate
2.2% of steps (P13: affordability before the pitch, and a hero power that needs
a hand card).

### 4.3 Reveals on the wire (`WIRE_V` 33 → 34)
- `INTENT` stays `{action}`, but an action that moves a hidden card to a hidden
  place (P3: arsenal, hand → deck) names a **slot handle**, not a uid. The spike
  saw 156 `arsenal` intents that would have told the opponent which card went
  face-down.
- `COMMIT` becomes **per seat**: `{seq, seat, action (redacted for the
  receiver), reveals: [{owner, zone, i, card}], h: hash(view(state, receiver))}`.
  `view.reveal(v, r)` is the unit, and it is in the spike.
- `SNAPSHOT` becomes `view(state, receiver)`. The journal keeps per-seat
  redacted commits.
- The feed: today's feed lines name cards inside `effects.js`. Lines need a
  `to` (`"all"` or a seat) **at the source**. Filtering afterwards misses
  paraphrases. The spike's leak scan found 163 reader-line pairs naming a card
  hidden from the reader. The sample checked was legitimate reveals (clash,
  fusion, "shows a hand"), which is exactly why reveal lines must be marked as
  reveals, not guessed.
- `revealed` becomes `{to, cards, until}`. Compass's "look at the top card of
  your deck" currently shows on both phones.
- Pure-JS SHA-256 in `engine/` for commitments (seed, throw). `wire.hash` is a
  desync canary, not a commitment. Avoid `crypto.subtle`, which needs a secure
  context, and file:// on iOS is not a safe bet.

### 4.4 Invariants, draws and JUDGE!! when no phone has the full state
- `invariants.check` runs **at the referee** on full state. Each phone runs a
  *view census* (zone sizes sum to the deck size, no duplicate visible uid).
- `judge.stalemateCheck`'s `still` hashes the state. It must hash only what both
  seats see (or run only at the referee), or two views disagree on a draw.
- **JUDGE!! reports** carry the reporter's view plus the action log. At game
  end the referee publishes the seed and the full log, so `judge.reduce`
  **replays the whole game on full information**. A report filed during the
  game is completed after it, and stays as reproducible as today's.

### 4.5 Resync and reconnect
The referee holds the truth, so a reconnecting phone gets
`SNAPSHOT(view(state, seat))`. Cheap catch-up replays that seat's redacted
commits. **New in the casual stage:** if the host phone drops, the game
pauses. The guest cannot take over without the hidden state, which is the
whole point. The host persists the state locally so a backgrounded host
resumes. State this honestly in the UI.

---

## 5. Spike result

`engine/view.js` (headless; `test/wire.test.js` HEADLESS is the flag) and
`tools/hidden-spike.js`: 30 self-play games across the hero grid, **13,231
actions**. Each step was judged from **both** seats' views, giving 26,462
seat-steps. For each step: reduce `view(before, seat)`, plus the reveals the
action itself names, then compare to `view(after, seat)`.

| measurement | result |
|---|---|
| actor's action **legal on its own view** | **13,231 / 13,231** (0 refusals) |
| rule policy on own view picks the **same action** | 13,209 (99.8%). 22 misses, all Dash's boost (composition, §4.1 item 2) |
| step computable from the view alone (no reveal) | **24,351 (92.0%)** |
| step needs an **action-carried reveal** (the action names the card) | play from hand 755 · defend 724 · pitch pick 618 · play from arsenal 131 · charge 11 · face-down gear 10 · fuse 4 · pick from a deck 20 |
| action names a hidden card that must **stay hidden** (P3) | `arsenal` 156: needs a slot handle |
| step needs a **resolution reveal** | **1,536 (5.8%)**: own draws ≈ 646; prompts listing hidden options ≈ 140; engine carry fields copying hidden cards (`_discWay`, `featured.card`, `pend.card`, `chainCards`) ≈ 250; private looks in `revealed` 40; token outcomes behind a deck-top reveal (clash) ≈ 64; boost 26; the rest scattered |
| step **refused** when replayed on the observer's view (P13) | **575 (2.2%)**: affordability before the pitch 560 · Blaze/Enigma/Arakni hero-power costs 13 · Azalea's "hand holds an arrow" 5 |
| seed withheld vs returned (`HHRNG=real`) | 1,536 → 1,519: randomness itself is rare; hidden *cards* are the work |

**What this proves:** with `view` plus reveals, every seat can *propose* from
its own view, and 92% of steps need nothing more. **The hard protocol cases are
exactly the steps a non-authority cannot compute:**

1. **Mid-resolution reveals** (draws, clash, boost, random discards, deck-top
   banishes). Easy for a referee, which emits them as reveals. Each one is a
   suspend-and-resume network round trip for P2P.
2. **Validation that reads a hidden hand** (2.2%). Only an authority, or an
   after-game audit, can check it.
3. **Card carriers** in engine fields and prompts. A redaction problem, solved by
   the census in §4.1, not by protocol.

That is the measured case for the referee design.

---

## 6. Phased plan

| release | scope | estimate | proving drills |
|---|---|---|---|
| **H1 · the view, for real** (engine only, no UI) · **built v6.02** | `engine/view.js` on the page; card-carrier census; composition and known slots; `laMask = determinize(view)`; per-seat `revealed`; feed `to` tags at the source | **M** · 2 sessions | the scramble drill over self-play for 15 heroes; policy-on-view equals policy (0 misses); spike as a drill: 0 legal refusals on the actor's view; feed-leak drill: no line names a card hidden from its reader unless the line is a reveal |
| **H2 · Hidden hands, casual** (**first shippable**) | `engine/referee.js` run by the host; guest gets views plus per-seat commits; WIRE_V 35 (H1 took 34); the feed filtered by `feedTo`; slot handles for P3; desync canary on view hashes; seed and **throw** commit-reveal (pure-JS SHA-256); post-game seed and log reveal with a "verify this game" replay; honest UI line "host holds the deck" | **L** · 3–4 sessions | loopback drill: over a full game for all 15 heroes the guest's memory holds **no hidden uid or name**; guest view after every commit equals `view(hostState, guest)`; reconnect and host-drop pause drills; throw commit drill (a late throw is refused) |
| **H3 · Neutral referee** | the same `referee.js` in a third browser (judge mode for a store table) and proven server-side (Durable Object or Edge Function) behind `net.wsAdapter` | **M–L** · 2–3 sessions | the server suite runs `test/` referee drills under Deno or Workers unchanged; a two-phone loopback through the referee; both players' phones are blind |

**H3 increment 1 (judge mode in the browser), built on `ship/h3-referee`.** `engine/hub.js`
is the judge's table, transport-free: it binds channels to seats (each seat's phone is dealt
a secret KEY; a returning phone reclaims its seat with it, a stranger with the code is seated
nowhere), relays the write-once lobby, says hello as lobby seat 2 and commits to the seed
(lobby.js judge mode, LOBBY_V 3: BOTH players answer, `seed = H(judge's half | g0 g1)`), deals
with the caller's `deal(spec)`, and runs `net.createJudgeSession` — `refereeHost` with BOTH
seats remote, the body H2's host now shares. Both phones are plain referee guests. The judge's
own screen shows the public view (`seatView(state, -1)`). (A browser's own judge table, room.js `openJudge`, was
never given a door and left at v9.80; the hub runs on the server.) Drills: `test/judgetable.test.js` over `test/helpers/judgetable.js` (all 15 heroes
in eight judged games; each phone's view equals the referee's view of that seat after every
commit; no frame names a uid hidden from its phone; player drop, judge drop, judge resumed from
an older save; both phones verify). `test/blind.test.js` holds what each phone may see.

**H3 increment 2 (the referee server-side), built on `ship/h3-referee-2`.** `net.wsAdapter(sock)`
now carries the judged table: `handle()` is a phone's table on a WebSocket (room.js's handle
shape, so TableRoom/TableBoard need nothing new), `accept(hub)` is the server's end. The proof
needs no account or provider: `tools/serverrun.js` runs the referee drills (`referee`,
`hostref`, `judgetable`, `wsreferee`, `sha256`, `lobby` — the same files `npm test` runs)
UNCHANGED under Deno (`deno test --unstable-detect-cjs`; Deno is Supabase Edge's runtime), and
plays eight judged games (all 15 heroes) with the judge inside a Workers-shaped isolate
(`test/helpers/isolate.js`: web globals only, no window/document/require/process/Buffer; the
page's own scripts; a Durable-Object-shaped `TableObject`). `test/wsreferee.test.js` (in the
suite) proves the isolate's judge plays the SAME game, action for action and fingerprint for
fingerprint, as the in-process judge, and that an evicted-and-rehydrated table resumes.
**Not done (needs the user's decision):** deploying anywhere. A real deployment needs an
account (Cloudflare Workers + Durable Objects, or Supabase Edge Functions), a WebSocket URL
the page can dial, and a "Join a server table" path in TableScreen.
| **H4 · Ranked** | accounts (SUPABASE.md steps 1–2), the referee writes results and Elo, throw at the referee, forfeit clocks, published game logs and replays | **L** · 3–4 sessions | result-authority drills (a client cannot write a result); disconnect forfeit; Elo math drills |
| H5 · (optional) trustless P2P | mental poker plus audit, only if serverless ranked becomes a requirement | XL · 8–12 | not recommended now |

**What the first shippable increment (H2) gives players:** on a casual
two-phone game the **guest cannot see the host's hand, deck or future draws,
even with devtools**. **Neither phone can predict draws from the seed**, and
**neither can stack the first-player throw**. After the game, either player can
verify every shuffle and random pick from the revealed seed. Today both phones
can see everything. The host still could, and the game says so.

---

## 7. Visibility rules questions (DECIDED)

**RULING (user, 2026-11-07)**, each asked and answered verbatim. Each is one
switch in `engine/view.js` (`SWITCHES`); drilled in `test/view.test.js`.

1. *"Is the soul public?"* — **"Yes."** `SOUL_PUBLIC: true`. Both seats see the
   cards in a hero's soul, so **charge** (12 printings, Boltyn) shows the charged
   card, and its feed line naming it is fine. CR 3.0.4a lists the *hero* zone as
   public; the zones chapter says *"A hero's soul refers to the collection of
   sub-objects under the hero card."*
2. *"May an owner look at their own face-down intimidated card?"* — **"Yes."**
   `OWNER_SEES_INTIMIDATED: true`. The owner's view shows its own intimidated
   cards; the opponent's view does not (CR 8.5.10, CR 3.0.4c).
3. *"Is the order of pitched cards on the deck bottom known to the opponent?"* —
   **"No."** `PITCH_ORDER_PUBLIC: false`. The known bottom block (CR 4.4.3's end
   phase) is a set to the opponent, in canonical order; its owner knows the order.
4. *After the game, what does Look back show of the other player?* (CEO default, 2026-12-27, v9.42; the user may overrule.) What happened on the
   table: damage, blocks, and every card that was played, pitched, spent or lost, by name. Never what was still in their hand, their
   arsenal or their deck, though both phones hold the opened decks by then for the audit. It holds by construction: the page is given the seat's own
   `leanCopy` and the agreed log (`ui/session.js` `story`), never the audit's whole game. Drill: `test/tally-friend.test.js`.

---

## 8. Lean spike (M13 S1, 2026-12-08, v7.58)

`tools/lean-spike.js` (`node tools/lean-spike.js 30 lean --ex`, ~80 s). Each seat runs `judge.reduce` on its LEAN
state: its own side whole (it shuffled its own deck), the foe's hidden cards as `view.js` placeholders, the real
rng standing in for the joint seed, and only the foe cards an action names revealed. Every foe placeholder is a
tracing Proxy: a read of any field but its uid is charged to the first `judge|effects|prompts|priority.js` frame.
30 games, 12,618 steps, 25,236 seat-steps:

| result | seat-steps |
|---|---|
| OK (no read, no difference) | 21,556 (85.4%) |
| READ a hidden card but the result matched | 2,003 (7.9%) |
| DIVERGED from lean(after) | 1,173 (4.6%) |
| REFUSED on the lean state (482 of 504 = affordability before the pitch, P13) | 504 (2.0%) |

**The ranked list for S2** (seat-steps behind a divergence; lines from `--ex`):
1. **The auto-pass reads the foe's hand** (`judge.js someoneCanRespond` :5284, called at :5276, runs `legal` → `playableWhy`
   :1342 :1361 :1785 over every card a seat could respond with; `effects.js` :4791). After a pay or a pass the
   engine resolves at once when no seat can respond, and "can the foe respond" reads the foe's hidden hand. ~390.
   (Probed: the pending card itself IS public in the view, CR 3.0.4d.) Fix: the owner decides its own auto-pass and
   sends it as a pass; the lean reducer never asks whether the FOE could respond.
2. **The dead-position detector** (`judge.js _loopId` :3999 and its caller :4009, `judge.stalemateCheck`) names
   every card in every zone, hidden ones included. ~400. Fix: hash a hidden zone by count (and placeholder),
   never by name.
3. **Affordability before the pitch (P13)**: 482 observer refusals (hero powers, weapons, cards). Fix: the
   observer cannot check it; the actor's pitch picks carry the cards, and the legality check moves to the
   end-of-game audit (or `legal` trusts a foe's pay as a promise the replay verifies).
4. **Owner-side prompts built from a hidden zone** (`prompts.js` :643 `.pitch`, `effects.js` :6540 :6837): the foe's
   prompt lists its own hidden cards. ~150. Fix: the prompt is the OWNER's (built on the owner's client); the
   observer receives only the answer.
5. **Freeze on a face-down arsenal** (`effects.js thawFreeze` :11075 `_frozenBy`): a public marker that the
   placeholder drops. ~110. Fix: `view.js` keeps public markers (`_frozenBy`) on a placeholder.
6. **Mid-resolution deck reveals** (`effects.js executeInner` :7325 :7654, `resolveClash`, `clearKnown` :4241,
   `stamp` :766): clash, boost, deck-top banish, draws into known slots. ~150. Fix: a resolution reveal from the
   owner (a protocol round trip; P5).
7. **Hand-holds-X checks** (Azalea's arrow, Blaze's and Arakni's hero powers, Carrion Crown): 21 refusals. Same
   as 3: the actor's choice carries the card; the audit checks it.
8. **No read, still differs** (no engine frame): the foe's pitch order (45, P12), a foe's draw/deck move (37), a
   foe's hand change (17), `revealed` (13), Boltyn's charge (`_chgWay`, 8), `builds/*/startGrave` (12).
9. **`arsenal` names its card**: the action carries a uid that must stay hidden (P3). The spike reveals it, so it
   shows only as `sides/FOE/arsenal`. Fix: a slot handle.
   **S2f DONE (v7.67):** the owner seals `{t:"arsenal", slot}` (`judge.seal`; WIRE_V 56). The 10 `sides/FOE/arsenal`
   left were a KNOWN hand card (`_kh`) set face down: the lean seat kept it, `view.js` hides it (clearKnown drops the
   mark). **The re-view finding** (`node tools/lean-spike.js 30 lean --lean --review`): if the lean client re-views its
   state after every step, DIVERGED 759 → 312 (arsenal 10 → 0, deck 328 → 50, pitch 58 → 0, hand 47 → 0). To make it real,
   `view.js` must accept a LEAN state (today `view` returns a state with `viewSeat` untouched, and a re-view would push
   placeholders into `unseen`): a `reView(lean, seat)` that keeps placeholders and `unseen` honest = S2g.
   **S2g DONE (v7.68):** `view.reView(lean, seat)` (a real card in a now-hidden slot → placeholder + `unseen`; a
   placeholder keeps standing for its card, renamed to its slot; own side and joint rng kept); `judge.reduce` applies it
   after every lean step. `node tools/lean-spike.js 30 lean --lean` (no flag needed now): DIVERGED 312, OK 98.3%, REFUSED
   0. Top readers left (`--ex`): `effects.js (anon)` 61 (:1886 `zonePow` in a discard-deferred pass; :1474 fxParse),
   `executeInner` 54 (:4791 `.ty`; :5650 `boostPays` — a boost's deck-top banish), `resolveClash` 34 (:7664), `judge.js
   (anon)` 24 + `stamp` 23 (:849–850 a token/face test on a foe card), `clearKnown` 23 (:4361 `._from`), `faceUpArsenal` 8
   — mostly the reveals of item e (P5).
   No-read: `sides/FOE/deck` 50, `prompt` 40, `pending` 18, `_chgWay` 17.
   **S2e DONE (v7.69, the reveal message):** `view.revealsOf` + `judge.reveals` stamp `rv` (the cards a step turns public,
   at their slots); the referee checks them (`revealWhy`), a lean seat steps through them (`unreveal`). WIRE_V 57. Spike:
   DIVERGED 312 → 141, OK 99.0%, REFUSED 0; readers left: `clearKnown` 4, `maybeFuse` 7, `discCostChoice` 2, `executeInner` 2.
   No-read left: `sides/FOE/deck` 52, `prompt` 41, `pending` 18, `startGrave` 11. Not yet wired into net.js (like the seal
   was until S2c part 4); `rv` carries whole card objects (S5's < 1 KB record wants `{uid, name, pitch}` resolved by cards.js).
   **S2e part 2 DONE (v7.70, each owner its own cards):** `judge.ownReveals(lean, a, seat)` = the reveals of that seat's
   OWN cards, from its lean state (`view.revealsOf(before, after, owner)`), computed BEFORE the re-view (a private look
   given to the foe, `revealed._to`, is masked from the owner's own view). The actor stamps its part as it sends; the
   other seat answers with its part; together = the referee's `rv` in all 13,290 spike steps (`--own`). The answer was
   needed in 141 steps (1.1%): THE PROTOCOL QUESTION for net.js is how the actor knows to wait — either every action
   is acked with the other seat's part (empty mostly; the S4 hash ack can carry it), or the actor detects a step that
   turns a foe placeholder's slot public and waits only then. Recommended: the ack (one shape, no detector to get wrong).
   **v7.72–v7.73 (the veil):** a filtered search, the fusion offer and an activation's discard cost on a hidden hand
   ALWAYS open for the owner (`veiled`; the other seat holds no list); a stale public reveal is dropped
   (`judge.clearKnown`). `--lean --own`: DIVERGED 58 → 9 → 3 (singles: a mid-resolution shuffle + deck reveal = S3;
   `_discWay`; one end-phase recap). Next: slim `rv` to `{uid,name,pitch}`, then the S2 hash drill.
   **v7.74 (zero):** both singles had one root each. (1) A card leaving the foe's KNOWN BOTTOM block publicly (its set
   shown sorted, its order hidden) is an `rv` at its slot (`view.revealsOf`; `judge.unreveal` swaps it in) — Blaze's
   `_discWay` and Enigma's deck reveal. (2) Bloodrot Pox's pay sheet opens on any veiled hand (`effects.js selfPayOr`);
   the owner declines what it cannot reach; `judge.sheetReachWhy` now guards every sheet. `--lean --own`: DIVERGED 0.
   **v7.75 (S2 CLOSED): the CARRY drill** (`node tools/lean-carry.js 30 <seed>`, exit 1 on any divergence): each seat
   steps only its OWN lean copy through the wire (sealed, owner-stamped `rv`, slim cards); per step `wire.hash` of the
   levelled copy = the referee's view. 60-seed spike at v7.74: 2 diverged; the carry drill found 7 roots it could not
   (CHANGELOG v7.75). After: 90 games, 38,945 steps, 0 divergences, ~120 B per action on the wire.

Reads that matched today (7.9%) are the same paths at a time the answer happened not to matter: S2 fixes them too.

**S2b (v7.60):** `lean` on the state opens every held play's window; each seat sends its own pass (`judge.canRespond`).
`node tools/lean-spike.js 30 lean --lean`: OK 89.8% · read-matched 4.9% · DIVERGED 3.4% · REFUSED 1.9% (13,290 steps:
the extra passes). Item 1's reads 388 → 35 (`playableWhy` :1923 `.pitch`, P13 = item 3). Top now: `judge.js (anon)` 401
and `_loopId` 387 (item 2, the ruling), `prompts.js` 108 (item 4).

**S2 draw (v7.61, RULING user 2026-12-08 "20 unchanged turn plan sounds good to me!"):** both dead-position trackers
(`stillSig`, `loopSig`) read hidden zones (hand, deck, intimidated, a face-down arsenal or gear card) by SIZE only, and the
pitch zone as a set, on both boards. Same spike: OK 92.3% · read-matched 2.4% · DIVERGED 3.4% · REFUSED 1.9%; item 2's
reads (`_loopId` 387 + `judge.js (anon)` 401) → `judge.js (anon)` 29. Top now: `prompts.js` 108 (item 4, slice c),
`effects.js` 94 + `executeInner` 58, `resolveClash` 34 (P5). Drill: `test/lean.test.js` (both seats' lean states read the
referee's signatures).

**S2c part 1 (v7.62):** a pay/soak sheet's reach (`avail`) is the owner's: null on a `lean` state (`prompts.js ownerReach`),
the soak keeps every option, the owner's policy counts its own (`effects.reachOf`), `judge.sheetReachWhy` refuses a confirm it
cannot reach; `view.js` withholds `avail` from the other seat on every state (it was the foe's hand pitch total). Spike:
DIVERGED 907 → 875, `prompts.js` 108 → 75. The 75 left + `autoPitch` + `faceUpArsenal` are owner PICKS out of a hidden hand
(part 2, the sealed answer: the confirm carries the picked/pitched uids; a lean prompt holds slot handles, not copies).

**S2c part 2 (v7.63, the sealed answer):** `judge.seal(g, a, seat)` (the sheet's owner, deterministic) stamps a
`promptConfirm` with `cards` (picked uids, `sel` order) and `pitch` (the uids its pay pitches). The referee refuses a
`cards` the sheet does not hold (`sealWhy`); a lean state swaps the revealed card in for its placeholder (`unseal`);
`autoPitch` pitches exactly `pitch` (`only`). WIRE_V 55. Spike (now sealing): DIVERGED 875 → 834, `prompts.js` 75 → 32,
`faceUpArsenal` 18 → 8. Left in `prompts.js`: the POOL FILTER (`:139 isAttack`, `:141 .tt`) — a lean observer builds the
owner's sheet and filters placeholders by type (part 3: on a lean state a placeholder passes every filter; the sealed
`cards` names the real pick and the owner's `legal` checks it). `faceUpArsenal` `:6850 :6874` reads the card it turns up
(a reveal, item 6/P5). Not yet wired: the networked clients do not seal their sends (room/hub send `SP.act`'s raw action).

**S2c part 3 (v7.64, the lean pool):** while a `lean` state is judged (`judge.legal`/`reduce` enter `prompts.leanScope`), a
placeholder passes every FIELD test of `promptFilter` (the structural uid exclusions still refuse); the sealed `cards` names the
real pick. Spike: `prompts.js` 32 → 4, hand-gated refusals ("holds no arrow", "nothing to choose") 22 → 0, REFUSED 504 → 488,
DIVERGED 834 → 848 (steps that refused now reach later readers). Top now: `effects.js (anon)` 80, `executeInner` 60,
`resolveClash` 34 (P5), `playableWhy` 34 + 486 P13 refusals (item d). Not yet wired: the networked sends are not sealed.

**S2c part 4 (v7.65, the seal on the wire):** `net.js` sessions take `seal` (`judge.seal`) and apply it in every submit path —
on the sender's own state/view, where its side is whole — so confirms reach the referee and the log sealed (play.html and the
classic table pass it). A pick seen only as a placeholder (own face-down deck) stays unsealed. Drill: `test/hostref.test.js`
THE SEAL ON THE WIRE (Prism v Lyath, both seats seal; the game agrees, leaks nothing, ends as unsealed). S2c is DONE; next d–f.

**S2d (v7.66, P13 trusted):** inside the lean scope (now `parser.js leanScope`, one counter) a hand placeholder counts
`PITCH_CEIL` (3, the pool's highest pitch) wherever a hand is summed: `payCeiling`, `chiValue`, `addCostWhy` (`parser.pitchOf`).
The observer trusts the foe's cost claim; the actor's own state still refuses an unpayable play; the S4 replay audits it.
Spike: REFUSED 488 → 0 · read-matched 636 → 113 · DIVERGED 848 → 841 · OK 96.4%. Top now: `effects.js (anon)` 79,
`executeInner` 54, `resolveClash` 34 (slice e, P5), `judge.js clearKnown` 24 + `stamp` 23 (draws into known slots, e).

**S3a (v7.76, private deck seeds, engine side):** `build.buildMatch` takes `spec.seeds` (each seat's own deck seed; the shared
stream is the table seed alone). A deck's uids are numbered AFTER its shuffle: in list order a uid NAMED its card, so any
action naming a hidden uid (a sealed pick going back to the deck) told the foe what it was; now a uid names only an opening
position. The pregame placements (Dash's item, Fai's Phoenix Flame) come from the list, before the shuffle. `tools/lean-carry.js
--private` builds each seat's copy from its own seed only (the foe's is a stranger's): 30 games, 0 divergences, after
`view.js` stopped masking a pending's `picked` (the actor's own sent answers) and `judge.clearKnown` broke the known bottom
when the pitch goes under and the next draw takes from it in one action. Drill: `test/privateseed.test.js`. Open: mid-game
shuffles still use the SHARED stream (S3c/S4 decide an owner-private one).

**S3c part 1 (v7.80, the owner-private shuffle stream):** a seat with a private deck seed shuffles its deck MID-GAME with its
own stream, `side.shuf` (build.js `withShuf`: `seedFrom(seed + ":shuffle")`), never the joint `g.rng` — with the joint stream the
foe computed the permutation and followed any slot it knew (a revealed top, a known bottom). The foe's view holds `RNG_HIDDEN`
there; a seat's own copy of a private table (`seeds: [mine, null]`) holds the stranger's stream hidden; on that copy a shuffle
only forgets the order (`effects.shuffleDeck`). The stream is NOT kept in the game's `builds` (judge `rulesBuild`). S4 reveals
the deck seed, which replays the stream exactly. Without private seeds the joint stream shuffles, as before. A sealed `cards`
uid of a card going to a hidden place still names a uid: since v7.76 a uid names only an opening deck position, so this is
acceptable. Drill: `test/decksearch.test.js` §5. lean-carry `--private` on seeds `carry`/`s3c` diverges 1/2 games (the same on
v7.79 — pre-existing: a foe hand slot after a pass, Viserai's `_discWay`).

**Open hands (v9.48, B6c).** A friends' table may play with both hands open. Nothing above changes: the lean copies stay masked, `view`
and `determinize` never see the word, and no deck seed is said before the end. Each phone says the names in its own hand and arsenal
(`ui/openhand.js`), and the other only draws them. Drill: `test/round.test.js`, "open hands".
