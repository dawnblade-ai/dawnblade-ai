/* ============================================================
   Dawnblade engine — wire.js (Phase B, roadmap step 8)

   THE GAME AS ONE JSON OBJECT — and the fingerprint that proves two
   phones are looking at the same game.

   ROADMAP-MULTIPLAYER.md Phase B has three parts: extract the reducer,
   add a transport, and "hash the state after each action and compare; on
   mismatch, resync from the log. Do not skip this — silent desync is the
   characteristic failure of lockstep netcode and it is miserable to debug
   after the fact." This module is that third part, plus the snapshot
   format the resync needs.

   FOUR JOBS, and they are deliberately separate functions:

     encode(game)        game  -> a plain JSON object, losslessly
     decode(wire)        and back again
     hash(game)          a 64-bit fingerprint of the RULES state
     diffPaths(a, b)     WHERE two states differ, path by path

   The fourth is the one that turns a bad night into a five-minute fix.
   A hash mismatch tells you that you have desynced; it does not tell you
   that seat 1's graveyard has one extra card. `diffPaths` does, and it is
   worth the forty lines precisely because the roadmap is right about how
   miserable this is to debug after the fact.

   ---- THIS MODULE READS NO CARD TEXT ----------------------------------

   Not one line here parses, classifies or interprets a card. A card is an
   opaque bag of fields that gets interned and diffed STRUCTURALLY. That
   is not squeamishness about the golden rule, it is what makes the format
   survive the next parser change: a card that grows a field ships that
   field automatically, and a card the parser has never seen serializes
   exactly as well as one it has.

   ---- WHAT ACTUALLY GOES ON THE WIRE ----------------------------------

   A naive JSON.stringify of a live game is mostly repetition: a 60-card
   deck holds ~25 distinct card definitions, each carrying its rules text,
   its keyword list, its art URLs and its parsed `fx` tree, and each one
   written out in full every time it appears. So cards are INTERNED:

     dict:  [ {k:"Sink Below|3", d:{…the definition…}}, … ]
     zone:  [ [0, {uid:12}], [0, {uid:31}], [4, {uid:7, _gy:3}] ]

   Each card on the wire is `[dictIndex, overrides, deletions?]` where the
   overrides are exactly the fields that differ from the dictionary entry.
   That is where `uid` lives, and `_gy`, and gear's `curDef`/`destroyed`,
   and the arsenal's `_faceUp`/`_arsPow` stamps — every per-instance fact,
   found by diffing rather than by a hardcoded list of field names.

   With a CATALOG (a `name|pitch` -> definition map, which every client
   already has: it is the card cache the loader fills), the definitions do
   not travel at all — the dictionary carries bare keys and both ends
   rehydrate locally. That is the steady-state mode and it is roughly an
   order of magnitude smaller.

   THE CATALOG IS ALSO THE HAZARD, so it is pinned. If two clients hold
   different card data — one warm on `sage-v8`, one on `sage-v9` — then
   bare keys rehydrate into different cards and the game silently diverges
   with nothing to point at. `catalogHash` rides in the payload and
   `decode` refuses a mismatch. A loud refusal at the handshake beats a
   quiet divergence on turn six.

   ---- WHAT THE HASH DELIBERATELY IGNORES ------------------------------

   `hash` fingerprints the RULES state, which is not the same as the whole
   object, and the exclusions are not arbitrary:

     log, feed     THE TAUNTS ARE RANDOM ON PURPOSE. CLAUDE.md keeps
                   taunts, trophy text and the random-hero button on
                   Math.random precisely because they touch no game state.
                   They are therefore guaranteed to differ between two
                   honest peers, and hashing them would report a desync on
                   literally every action.
     inspect,
     boostOn       per-client UI toggles. One player using inspect mode is
                   not a divergence.
     img, dbImg,
     prs           art URLs. Presentation, and catalog-derived anyway.

   Everything else is in, including `rng` — `rng.n` is the draw counter and
   the cheapest desync canary there is, exactly as rng.js says.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnWire = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* Bump WIRE_V for any change to the payload SHAPE. Two clients on
   different wire versions must refuse to play rather than guess, which is
   what `decode` does — same discipline as DATA_VER keying the card cache. */
/* v3.82 — `rune` left SIDE_FIELDS (dead since v2.23 made the count
   derived), so the payload shape changed and this bumps with it. Two
   clients on different versions are refused at the handshake rather than
   discovering it on turn six.
   v3.87 — `atkBuff` JOINED it (Night's Embrace's standing attack grant),
   which is the same kind of shape change in the other direction.
   v3.89 — and `defMod` (Shred's chain-scoped defender debuff).
   v3.98 — `instantNextQ`'s ENTRY shape changed, which is the same kind of
   change one layer in: the field is the same, and an entry written by a
   v4 client (`{...qualifier, amp}`) is read by a v5 one as an entry with
   no qualifier at all. `takeInstantNext` refuses such an entry rather
   than matching everything (v3.43's rule), so the failure is a lost grant
   rather than a stolen game — and refusing at the handshake is better
   still.
   v4.12 — `buffQ`'s ENTRY gained an optional `once` (Flying High), which
   is the same one-layer-in change: the flag says the grant is spent by
   the attack the printed line NAMED whether or not the qualifier matched,
   so a v5 client reading a v6 entry keeps a grant the card ended — it
   would wait for a blue attack the sentence never mentioned, which is
   STRONGER than printed. Refused at the handshake instead.
   v4.23 — the board ENTRY lost `verse`. Malefic Incantation's counters
   were a SECOND storage for one card, filled by a regex at the placement
   site and read by an inline scan; the counter clock reads the printed
   line for every card that prints one and puts the counter in the
   `counters` bag like every other kind. A v6 peer ships `verse` on the
   entry and writes nothing into the bag, so a v7 client reading it sees a
   clock with no counters — the aura would sit there forever, which is the
   direction that steals games. Same retirement, same reason, as v3.82's
   `sd.rune`: refused at the handshake instead.

   7 -> 8 AT v4.26 for the same reason a third time: `sd.fatigue` is
   retired. It was declared in SIDE_FIELDS, shipped here, and read and
   written by NOTHING — dead rules state naming a loss condition CR 4.5.3
   does not have. The field is inert, but the FINGERPRINT is not: a v7
   peer's side carries `fatigue:false` and a v8 peer's does not, so two
   honest peers would hash differently on the opening state and every
   action would read as a desync. Refused at the handshake instead.

   9 -> 10 AT v4.44: `sd.ctrEnd` ARRIVES — Glisten's delayed wipe, "at the
   beginning of your end phase, remove all +1{p} counters from weapons you
   control", armed on the side because the SET it names is evaluated when
   the trigger fires rather than at resolution. Same reason as every bump
   before it: the decode is fine either way (the lists are read by NAME),
   and it is the FINGERPRINT that breaks — a v9 peer's side has no
   `ctrEnd` and a v10 peer's has `[]`, so two honest peers hash
   differently on the opening state and `diffPaths` reports a field
   neither can do anything about.

   8 -> 9 AT v4.41: `sd.hitNext` ARRIVES — the delayed on-hit grant Burn
   Up // Shock and Banneret of Salvation print. A field arriving is as
   deliberate an edit as one leaving (v3.29) and moves the fingerprint the
   same way: a v8 peer's side has no `hitNext` and a v9 peer's has `[]`,
   so two honest peers hash differently on the opening state and every
   action reads as a desync. Refused at the handshake instead.

   10 -> 11 AT v4.56: the charge PENDING gains `picked` and `multi`, and
   `pend.chargedPitch` became `pend.chargedWay`. Both are the one-layer-in
   change v3.98 and v4.12 already bumped for: the digest below covers the
   zone and side-field LISTS and cannot see a shape change inside a value
   those lists ship whole. A v10 client handed a v11 charge pending drops
   `picked` and `multi`, so it re-offers nothing and charges only what the
   last answer named — silently weaker than printed; and a v10 client
   reading a v11 link finds no `chargedPitch`, so every "if a yellow card
   is charged this way" rider answers FALSE. Refused at the handshake.

   11 -> 12 AT v4.59: the live PROMPT gains `filters` (Crown of Dichotomy's
   two printed targets) — and `shuffleAfter`, which v4.58 added to a pick and
   did not bump for. `prompt` is a GAME_KEY that ships WHOLE, so this is
   v4.56's case exactly: the digest covers the zone and side-field LISTS and
   cannot see a shape change inside a value those lists ship uninterned.
   `hash` fingerprints the whole rules state, so the moment such a sheet opens
   a v11 peer and a v12 peer hash differently and `diffPaths` names
   `/prompt/filters` — a field neither of them can do anything about. Refused
   at the handshake instead.

   AND THAT IS WHY v4.58's OMISSION WAS SILENT. This blind spot is named in
   v4.56's paragraph above and nothing enforces it, which is the half of
   v4.26's own finding that is still open: a bump that is forgotten fails no
   drill. Declaring the prompt's field set as a ledger the digest could cover
   is its own piece of work; until then every prompt-shape change is a bump by
   hand, and this line is where it is recorded.

   12 -> 13 AT v4.64: every live PICK prompt gains `charge` (Roaring Beam's
   charge made as an effect — the answer is CREDITED as a charge, not just
   moved into the soul). `buildPrompt` writes it on every pick, `false` when
   unset, so a v12 peer and a v13 peer hash differently the moment ANY pick
   sheet opens. The same case as the bump above, by hand for the same
   reason.

   13 -> 14 AT v4.65: the GAME gains a top-level key, `deckFlip` — Topsy
   Turvy's "until end of turn, a card put on top of a deck goes to the
   bottom instead". It is absent unless the card was activated, so it ships
   as part of the game object and the zone digest cannot see it, which is
   the same blind spot as a prompt field. A v13 peer carries the key through
   and never reads it: every deck-top put lands on TOP there and on the
   BOTTOM here, and the first one desyncs the pair on a field neither can
   act on. (v4.06's `costTax` added a game key of the same kind and did not
   bump; later bumps have since covered it, and this line is where the rule
   is now written down.) */
/* AND AT v4.69 THE HAZARD ABOVE STOPPED BEING THE ONLY GUARD. The blind
   spot is real — a forgotten bump for a shape change inside a whole-shipped
   value still fails no drill — but the handshake now compares the RELEASE
   as well as the card data (`lobby.buildId`), and `decode`'s one caller is
   net.js, on the far side of that handshake. So two peers that could differ
   in a prompt's shape are two releases, and they are refused before a
   snapshot crosses. A forgotten bump is now a missing second guard rather
   than a desync, which is why the prompt-field ledger v4.59 proposed is not
   built: the release comparison covers every shape, including the ones no
   ledger would have listed. Bump by hand anyway — it is cheap, and it is the
   only guard a same-release dev pair has. */
/* 14 -> 15 AT v4.66: `stack` gains a layer KIND — a play held there until
   both seats pass (`{k: "play", card, zone, decl, res, …}`), carrying a whole
   card and its settled declarations. `stack` is a game key that ships whole,
   so the digest cannot see it; a v14 peer holds no such layer and resolves
   every play on the spot, so the two diverge on the first play either seat
   could answer. By hand, for the same reason as the two bumps above. */
/* 15 -> 16 AT v4.69: `pend` gains `noDrx` (a granted "defense reactions
   can't be played from arsenal this chain link", Release the Tension's) and a
   `buffQ` entry gains `src`, the card that granted it. Both are opt-in and
   both sit inside whole-shipped values, so by hand — and, since this same
   version, behind a handshake that already refuses two releases. */
/* 16 -> 17 AT v4.71: a pick prompt may carry `xPay` (Beckoning Haunt's X,
   paid per pip when the pick settles it). Opt-in, inside a whole-shipped
   value — by hand, behind a handshake that already refuses two releases. */
/* 17 -> 18 AT v4.72: `pending` gains a KIND (`xval`, Ice Eternal's X,
   declared before the payment) and the game a declaration, `_x`, which also
   rides in a held play's `decl` (`judge.HELD_DECL`). A v17 peer answers no
   `xval` and plays the card with X unset — so its mint creates NONE where
   ours creates X — and the pair desyncs on the first Ice Eternal. Whole-
   shipped values again: by hand, behind the release handshake. */
/* 18 -> 19 AT v4.77: a soak prompt carries `wayRider` — what waits on a
   deferred arcane hit landing ("if damage is dealt this way", surge, Turn to
   Mindfire's tap), settled when the sheet is answered — and the game a
   resolution trace (`_dmgDeferred`). A v18 peer drops the rider and answers
   those gates FALSE against a barrier-wearer, so the pair desyncs on the
   first one. Whole-shipped values: by hand, behind the release handshake. */
/* 19 -> 20 AT v4.81: a pick prompt carries `discard` — a chosen discard's
   continuation (whose card asked, the ops printed after it, the conditions
   and cost rider that read it) — and the game a trace (`_discDeferred`). A
   v19 peer drops the continuation, so the draw after Portside Exchange's
   discard, and the Gold it pays for a yellow card, never happen on one side
   of the pair. Whole-shipped values: by hand, behind the release handshake. */
/* 20 -> 21 AT v4.82: `foeBanishTop` carries Art of Desire's colour trigger
   as its third element, and it rides to the hit inside `pend.onHitHero`,
   which ships whole; a queued `modal` can now come from an effect
   (`modalPrompt`, Stroke of Foresight's top-or-bottom). A v20 peer holds
   the banish without its trigger and draws nothing on a red card, so the
   pair desyncs on the first hit. Whole-shipped values: by hand. */
/* 21 -> 22 AT v4.92, FOR A CHANGE THAT SHIPPED AT v4.91 WITHOUT IT: a held
   play's `decl` gains `_addDiscPaid` (`judge.HELD_DECL`), because the table
   now pays Savage Feast's random discard when the card is HELD rather than
   as it resolves — so the discard and its draw from the seeded stream move
   to an earlier action. A v21 peer takes them at resolution, and the pair
   desyncs on the first held Savage Feast. v4.69's release handshake already
   refuses a v4.90/v4.91 pair; this header's own rule is that the bump is
   made anyway, because it is the only guard a same-release DEV pair has.
   Found by a second review of v4.91 (v4.72's `_x` is the same shape). */
/* 22 -> 23 AT v4.94: a combat chain entry gains `ty` (the attack's
   structured type) and `by` (its controller), because Scorpio's gate asks
   whether a Lightning attack of yours is anywhere on the chain (the user's
   ruling of 2026-10-04). `chain` ships whole; a v22 peer's entries carry
   neither, so it refuses a swing a v23 peer allows. By hand. */
/* 23 -> 24 AT v5.06: the side field `wardRider` is retired and `wardNext`
   added — "the next time you would be dealt damage, prevent N" is one
   event, a shield carrying its own rider, not a share of the budget pool.
   A v23 peer files the shield as pool and the hashes diverge on the first
   prevention. The shape digest moves with it. */
/* 24 -> 25 AT v5.21: a `blockRx` entry gains `from`, the zone a defence
   reaction was played from, because reprise counts one played from HAND
   as "defended with a card from their hand" and one from the arsenal does
   not. Inside a side field's entries, so the digest holds. By hand. */
/* 25 -> 26 AT v5.31: `pend` gains `power`, the number `strike` subtracted
   the wall from. `pend` is a GAME_KEY that ships whole, so the digest
   cannot see it and a v25 peer hashes the link differently from the
   first damage step on. By hand. */
/* 26 -> 27 AT v5.53: the side field `dracCard` arrives (Fealty's "the next
   card you play this turn is Draconic"), and `hist` gains `madeNames`, the
   tokens created this turn by name, which Fealty's clock reads. A v26 peer
   has neither, and the pair diverges at the first Fealty. The shape digest
   moves with the side field. */
/* 27 -> 28 AT v5.55: `pend` gains `linked`, set when `linkPayload` pushes the
   attack's entry onto the strip, so `parser.dracLinksNow` stops counting the
   open attack a second time through the resolution step. `pend` is a
   GAME_KEY that ships whole, so the digest holds. By hand. */
/* 28 -> 29 AT v5.59: `pending` gains a KIND (`soulcost`, which soul card an
   activation's "Banish a card from your soul" takes, declared before the
   payment) and the game a declaration, `_soulCostUids`, which also rides in a
   held play's `decl` (`judge.HELD_DECL`). A v28 peer answers no `soulcost` and
   banishes the front of the soul where ours banishes the card the seat named,
   so the pair desyncs on the first Boltyn activation with two cards in the
   soul. Whole-shipped values: by hand, behind the release handshake. */
/* 29 -> 30 AT v5.62: a dead position now ENDS (RULING (user, 2026-10-31): a
   match can end in a draw). The game gains a top-level key, `still` (the
   stalemate tracker `judge.stalemateCheck` reads), and `over` can carry
   `{winner: null, how: "stalemate"}`. A v29 peer has no tracker and never
   ends such a game, so the pair would disagree on whether it is over. A
   game key ships inside the game object, which the shape digest does not
   cover: by hand, behind the release handshake. */
/* 30 -> 31 AT v5.67: `still` gains `loop` ({turn, ring, since}), the cycle
   tracker: a dead position that CYCLES (a fresh token under a new serial every
   turn, cards pitched and drawn back) now ends as a draw too. A v30 peer's
   tracker has no `loop` and would never end such a game, and would drop the
   key on its next check. Inside a game key that ships whole: the digest holds. */
/* 31 -> 32 AT v5.71: the game gains a top-level key, `endHold` (the seat whose
   end phase is paused on a trigger's pay sheet; null otherwise). Bloodrot Pox's
   "unless you pay" is now ASKED when pitching could cover it, and the end phase
   waits on the sheet. A v31 peer has no such pause: it would run (a)-(f) over a
   live sheet the other peer is answering, and drop the key on its next copy. A
   game key ships inside the game object, which the shape digest does not cover:
   by hand, behind the release handshake. */
/* 32 -> 33 AT v5.72: `pending` gains a KIND (`abtarget`, the target an
   activated ability declares when it is activated, before the cost) and the
   game a declaration, `_actTarget` ({uid, name}), which rides in a held
   play's `decl` (`judge.HELD_DECL`) and shows on the layer's label. The pick
   a payload queues no longer opens at resolution for such an ability, and
   `xPay` (16 -> 17's field) is gone: X is priced off the declared `_x`. A
   v32 peer answers no `abtarget` and opens the sheet only once the ability
   resolves, so the pair desyncs on the first Beckoning Haunt. Whole-shipped
   values again: by hand, behind the release handshake. */
/* 33 -> 34 AT v6.02 (HIDDEN HANDS H1): a new game key, `feedTo` ({feed index:
   seat}), tags the feed lines only one seat may read (a private look), and a
   look at the top of a deck sets `revealed` with `_to` (the seat that looked).
   Deck cards put on the bottom from the pitch zone carry `_kb` (a known slot).
   Behind the release handshake, by hand. */
/* 34 -> 35 AT HIDDEN HANDS H2: the referee protocol. A guest no longer
   receives the game: SNAPSHOT carries `seatView(state, guest)` (with the
   view-only `unseen`/`unseenGear` lists interned, VIEW_ZONES) and COMMIT is
   per seat — {seq, seat, action (slot handles), d (a delta), h (the view's
   fingerprint)}; REVEAL is new. A v34 guest would run a reducer on a view. */
/* 35 -> 36 AT HIDDEN HANDS H2.4: two more known-slot instance marks, `_kt`
   (a known top) and `_kh` (known in hand), beside `_kb` (game.js KNOWN_MARKS). */
/* 36 -> 37 AT v6.08: a look into the opponent's deck stamps `revealed._from`
   (Scout the Periphery reads target hero's deck), and the look op names whose deck. */
/* 37 -> 38 AT v6.10: the game key `_gaGrant` carries the granting source's name
   (a string) instead of `true`, so the late go-again line can name its source. */
/* 38 -> 39 AT v6.11 (hand reveals): a `pick` prompt carries `reveal` (Crash and
   Bash's reveal cost, Flamecall Awakening's search) and the card picked becomes
   known in hand (`_kh`), as does Strongest Survive's escape card. */
/* 39 -> 40 (ship/sharp-board): a token minted under the opponent's control carries
   `madeBy` (the maker's seat) on its board entry — public; Sharp's board term reads it. */
/* 40 -> 41 AT v6.40: two prompt fields. An `opt` prompt carries `ops` (what the
   card prints after the opt — Pull from Beyond's banish waits for the sheet) and
   a `pick` prompt carries `defUid` (the defender a paid +{d} belongs to — Corrupted
   Crown pays with a card). A `pick` filter may carry `notUids`. */
/* 41 -> 42 AT v6.42: `pending` gains a KIND (`usurp`, which Runechant usurp's
   additional cost destroys), answered by a new action `usurp {uid}`, and the
   answer rides on a held play's `decl` as `_usurpUid` (`judge.HELD_DECL`). A v41
   peer answers no `usurp` and would play the first Runechant unasked. */
/* 42 -> 43 AT v6.43: `pending` gains a KIND (`bancost`, the graveyard card an
   optional additional cost banishes, or a decline), answered by a new action
   `bancost {uid|null}`, and the answer rides on a held play's `decl` as
   `_banCostUid` (`judge.HELD_DECL`). `hist` gains `attacked`, `heroDmg` and
   `banPlay` (per-turn facts, inside a whole-shipped field). A v42 peer answers
   no `bancost` and keeps none of the three counts, so the pair diverges on the
   first attack. Whole-shipped values: by hand, behind the release handshake. */
/* 43 -> 44 AT v6.44: `hist` gains `runes`, `actNames` and `atkKws` (per-turn
   facts, inside a whole-shipped field), a build may carry `_face` (the face a
   double-faced hero left, beside `_brood`), and `runOps` gains `traverse`. A
   v43 peer keeps none of the three facts and cannot turn a hero over, so the
   pair diverges on the third Runechant. By hand, behind the release handshake. */
/* 44 -> 45 AT v6.48: a combat chain entry gains `out` ("hit" / "blocked" /
   "prevented", `effects.linkOutcome`) so the board can show what became of a
   link. `chain` ships whole; a v44 peer's entries carry none, and the hashes
   diverge on the first resolved link. By hand, behind the release handshake. */
/* 45 -> 46 AT v6.60: `hist` gains `dmg` (damage this seat dealt that landed, Second
   Strike's "if you've dealt damage this turn"), inside a whole-shipped field. A v45 peer
   keeps no count and reads the old gate, so the pair diverges on the first Second Strike
   after a blocked swing. By hand, behind the release handshake. */
/* 46 -> 47 AT v6.64: a held play's layer gains `frostAt` (the uids of the Frostbites its
   controller held when it was played; `judge.resolveHeld` sets aside any made while it
   waited). `stack` ships whole; a v46 peer taxes the play with the late Frostbite and the
   resources diverge (to -1) on the first Ice card answering a held play. By hand. */
/* 47 -> 48 AT v6.65: a held play's layer gains `price` (its cost as it was played; `execute` charges
   exactly that at resolution, via `_heldPrice`). A v47 peer re-reads the price at resolution, and the
   resources diverge on the first Runechant made or destroyed while a Rune Flash waits. By hand. */
/* 48 -> 49 AT v6.66: `pending` gains a KIND (`boardcost`, which permanent an activation's destroy
   cost takes — Runebleed Robe with a Runechant token and a Runechant of Lust), answered by a new
   action `boardcost {uid}`, and the answer rides on the game as `_destroyUid` (`judge.HELD_DECL`).
   A v48 peer answers no `boardcost` and destroys the token unasked. By hand. */
/* 49 -> 50 AT v7.09: the game gains a top-level key, `recap` (`judge.recapStep`: each seat's life lost and gained, and
   its biggest single fall, for the end screen). A v49 peer keeps no count and drops the key on its next copy, so its end
   screen and ours would tell different games. A game key ships inside the game object: by hand, behind the handshake. */
/* 50 -> 51 AT v7.30: a new action, `pitchOrder {uids}` (judge: the order a seat's pitch zone goes under its deck, CR 4.4.3c; free,
   any time). A v50 peer refuses it as an unknown action, and the decks' bottoms would differ after the end phase. By hand. */
/* 51 -> 52 AT v7.31: the pitch order moves to the end phase's step (c) and nowhere else (user, 2026-11-30; CR 4.4.3c). A side
   gains `askPitch` (a person's seat is asked) and the game a key, `pitchFor` (the seat being asked), and `pitchOrder` is refused
   outside that moment. A v51 peer would send it at any time and never pause at (c). By hand. */
/* 52 -> 53 AT v7.33: a soak answer a person's seat cannot pay from floating resources waits on the ordinary payment
   (J23): `pending: {kind: "pay"}` gains `from: "prompt"` and carries the answered sheet (`prompt`). A v52 peer would
   auto-pitch inside the answer and never open the payment. By hand. */
/* 53 -> 54 AT v7.41: a non-attack PLAY may carry `target` (J35: arcane "any target" aimed at an ally, so both peers must parse
   "any target" alike), and `pend` gains `hitSrc` (J37: the cards that put a "when this hits" clause on the link). */
/* 54 -> 55 AT v7.63: a `promptConfirm` may carry `cards` (the picked uids, in `sel` order) and `pitch` (the uids its pay
   pitches): the SEALED ANSWER (`judge.seal`, M13 S2c part 2). The referee checks `cards` against the sheet. */
/* 55 -> 56 AT v7.67: the `arsenal` step may carry `slot` (the card's index in its owner's hand) in place of `uid`: the
   owner seals it (`judge.seal`, M13 S2f, P3) so setting a card face down never names it. */
/* 56 -> 57 AT v7.69: any action may carry `rv` (the cards the step turns public, {owner, zone, i, card}): the REVEAL
   MESSAGE (`judge.reveals`, M13 S2e, P5). The referee checks each against its slot; a lean seat steps through them. */
/* 57 -> 58 AT v7.71: the game's builds drop `startGrave` (a dealt card's copy), and a pending's `uids`/`picked` are
   slot placeholder uids to the seat it is not addressed to (M13 S2): the state's shape. */
/* 58 -> 59 AT v7.72: a pick prompt may carry `veiled` (a filtered search of its owner's hidden zone: it opens with no
   match, and to the other seat it holds no `cards`/`min`/`max`), and a `fuse` pending may carry `veiled` with `uids:
   null` to the other seat (M13 S2, handoff 42). A v58 peer would skip an empty search the other opened. */
/* 59 -> 60 AT v7.73: a `discost` pending may carry `veiled` (a hidden hand: it opens with one candidate too), with
   `uids: null` to the other seat (M13 S2). A v59 peer would not open the one-candidate question the other asked. */
/* 60 -> 61 AT v7.74: Bloodrot Pox's "pay or take damage" sheet opens on any hand the other seat cannot see, even one
   that cannot reach the cost (the owner declines), and an `rv` may name a slot of the foe's known-bottom block (a
   `deck` entry whose card is real, not a placeholder: the lean seat swaps it in) (M13 S2). A v60 peer would resolve
   the damage the other asked about. */
/* 62 -> 63 AT v7.91: a `pay` prompt may carry `about` (J50: the card the question is about — Crow's Nest's arrow), shown on the
   sheet. A v62 peer would drop it and ask the question blind. */
/* 63 -> 64: the game gains a top-level key, `lastLight` ({from, ends, cup}, absent until lit), `over` may carry `light`, and a new
   action, `timeout`, ends a game `how: "clock"` (docs/MULTIPLAYER.md, B1). A v63 peer refuses the action and plays on past the last turn. */
/* 64 -> 65: a lean HELLO carries `have` and `hh` (how far this phone's copy is, and its hash there), and a lean host may ask `need`
   (docs/MULTIPLAYER.md, B2). A v64 host would send the whole game again; a v64 guest would not know the question. */
/* 65 -> 66: a lean commit is a clock entry (`s` seconds, `d` played by the clock) and its hash covers the clock; `head`, a signature on the
   game after each move, crosses both ways and rides a restored host's catch-up (docs/MULTIPLAYER.md, B3). A v65 peer parts at the first move. */
/* 66 -> 67: a `pick` prompt may carry `ward` and `wards` (J284: which ward stops the damage; the rest of the hit rides in it), an
   `arcTaken` op a fifth value, and the open link `wardHold` and `wards`. A v66 peer would spend a ward the other was asked about. */
/* 67 -> 68 (v9.77): a build no longer carries `read` and `hasBoost`, the old page's one-line advice on a deck, which nothing had read since that page left. */
const WIRE_V = 68;
const PROTO  = "dawnblade/1";

/* ---- the zone ledger -------------------------------------------------
   Which fields of a side hold cards, and in what shape. Taken straight
   from sides.js's SIDE_FIELDS, and split by container shape because that
   is the only thing the encoder needs to know about them.

   THIS IS A LEDGER, in the same sense as sides.js's P_MAP/GAME_KEYS: a
   zone that is missing here is not an error the encoder can detect — it
   simply ships verbatim, uninterned, and keeps working. So the drill in
   test/wire.test.js checks this list against SIDE_FIELDS and fails if a
   new zone-shaped field appears in neither list. A new zone cannot
   quietly escape the format. */
const CARD_ZONES  = ["deck","hand","pitch","grave","banish","soul","gear"];
const SLOT_ZONES  = ["arsenal"];                 /* one card, or null */
const ENTRY_ZONES = ["board"];                   /* {card, kind, spent, uid} */
/* VIEW-ONLY card lists (HIDDEN HANDS, view.js): a seat's view of a side
   carries the composition multisets. They are not SIDE_FIELDS (a full state
   never has them), so they sit outside the ledger the drills hold against
   sides.js, and are interned like a zone so a guest's snapshot fits a data
   channel. */
const VIEW_ZONES  = ["unseen", "unseenGear"];

/* Side fields that are NOT card containers. Listed so the drill can prove
   every SIDE_FIELD is accounted for one way or the other. */
const NON_CARD_SIDE_FIELDS = [
  "id","name","hero","heroKey","hp","maxHp","int","baseInt","intWas",
  "res","ap","wasted","counters","weaponUsed","heroTapped","buffNext","buffQ","atkBuff","defMod","gaNext","gaNextQ","costOff","instantNextQ","defCapNext","defActionBuff","wardNext","hitNext","ctrEnd",
  "runeHitNext","amp","ward","awd","wardTurn","awdTurn","arcShield",
  "lifeLock","namedBuff","dracNext","dracChain","dracCard","marked","hist",
  "blockH","blockG","blockRx","blockedHand","chainBlocked","intimidated","paySel",
  "nextTurn","askPitch","shuf"
];

/* Per-instance by construction: never part of a dictionary entry. `uid`
   is explicit; everything else is caught by the underscore convention the
   trainer already uses for runtime stamps (_gy, _faceUp, _upTurn, _arsPow,
   _arsGA, _dead, _target, _life). Anything else that differs is found by
   the diff, so this list being short is a feature, not a gap. */
const isInstanceKey = k => k === "uid" || k.charCodeAt(0) === 95 /* _ */;

/* Excluded from the rules fingerprint. See the header for why each. */
const VOLATILE_GAME = ["log","feed","feedTo","inspect","boostOn","_unmapped"];
const VOLATILE_CARD = ["img","dbImg","prs"];
const VOLATILE = new Set([...VOLATILE_GAME, ...VOLATILE_CARD]);

/* ---- canonical form --------------------------------------------------
   One unambiguous string per value, with object keys SORTED so that two
   states built by different code paths — one from makeGame, one decoded
   off the wire — fingerprint identically. JSON.stringify cannot be used
   for this: it preserves insertion order, so `{a:1,b:2}` and `{b:2,a:1}`
   would hash differently and every reconnect would look like a desync.

   Strings are length-prefixed rather than quoted, so no amount of commas
   or braces inside a card's rules text can forge a structural boundary. */
function emitCanon(v, emit, skip){
  if(v === undefined) return emit("u");
  if(v === null)      return emit("z");
  const t = typeof v;
  if(t === "number"){
    if(v !== v)              return emit("#N");        /* NaN — invariants.js watches for these */
    if(v === Infinity)       return emit("#+");
    if(v === -Infinity)      return emit("#-");
    /* -0 and 0 are the same game state; normalize so they cannot differ */
    return emit("#" + (v === 0 ? 0 : v));
  }
  if(t === "boolean")  return emit(v ? "T" : "F");
  if(t === "string")   return emit("s" + v.length + ":" + v);
  /* A function or a symbol in game state is a bug, not a value — say so
     loudly here rather than letting JSON silently drop it and produce two
     peers that agree on a hash and disagree on the game. */
  if(t === "function" || t === "symbol") throw new Error("wire: non-serializable " + t + " in game state");
  if(Array.isArray(v)){
    emit("[");
    for(let i = 0; i < v.length; i++){ if(i) emit(","); emitCanon(v[i], emit, skip); }
    return emit("]");
  }
  const keys = Object.keys(v).filter(k => !skip.has(k) && v[k] !== undefined).sort();
  emit("{");
  for(let i = 0; i < keys.length; i++){
    if(i) emit(";");
    emit("s" + keys[i].length + ":" + keys[i]);
    emit("=");
    emitCanon(v[keys[i]], emit, skip);
  }
  return emit("}");
}

/* The debuggable form. `hash` deliberately does NOT build this — on a
   phone, per action, a full game is a few hundred KB of string and there
   is no reason to materialize it just to fold it down to 16 characters. */
function canon(v, skip){
  const out = [];
  emitCanon(v, s => out.push(s), skip || VOLATILE);
  return out.join("");
}

/* ---- the fingerprint -------------------------------------------------
   Two FNV-1a streams with different offset bases, folded into 16 hex
   characters. 32 bits would already make an accidental agreement about a
   1-in-4-billion event per comparison; 64 makes it not worth thinking
   about, and it costs one extra multiply per character.

   Not cryptographic and not trying to be. This detects DIVERGENCE between
   two cooperating peers, which is a very different threat model from an
   opponent forging a state — and per ROADMAP-MULTIPLAYER.md fact 4, Phase
   B does not have a cheat-proof threat model at all. Phase C's server
   holding authoritative state is the answer to that, not a bigger hash. */
function hash(value, skip){
  let a = 0x811c9dc5, b = 0x01000193;
  const feed = s => {
    for(let i = 0; i < s.length; i++){
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 0x01000193);
      b = Math.imul(b ^ c, 0x85ebca6b);
      b = (b ^ (b >>> 13)) >>> 0;
    }
  };
  emitCanon(value, feed, skip || VOLATILE);
  const hx = n => ((n >>> 0).toString(16).padStart(8, "0"));
  return hx(a) + hx(b);
}

/* ---- where two states differ -----------------------------------------
   The payoff function. Returns up to `limit` paths, deepest-first in
   traversal order, each a slash path into the state:

     sides/1/grave/0/uid          seat 1 buried a different card
     rng/n                        one peer took a draw the other did not
     priority                     the handoff diverged

   That last one matters: a bare hash mismatch after a chain link could be
   any of a hundred things, and this names it in one line. */
function diffPaths(a, b, limit, skip){
  const cap = limit == null ? 24 : limit;
  const sk = skip || VOLATILE;
  const out = [];
  (function walk(x, y, path){
    if(out.length >= cap) return;
    const cx = canon(x, sk), cy = canon(y, sk);
    if(cx === cy) return;
    const bothObj = x && y && typeof x === "object" && typeof y === "object" &&
                    Array.isArray(x) === Array.isArray(y);
    if(!bothObj){ out.push(path || "/"); return; }
    if(Array.isArray(x)){
      const n = Math.max(x.length, y.length);
      /* A length change is the fact worth reporting; without it, shifting
         a deck by one card reports every index as different. */
      if(x.length !== y.length){ out.push(path + "/#length " + x.length + " vs " + y.length); }
      for(let i = 0; i < n && out.length < cap; i++) walk(x[i], y[i], path + "/" + i);
      return;
    }
    const keys = [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => !sk.has(k)).sort();
    for(const k of keys){ if(out.length >= cap) return; walk(x[k], y[k], path + "/" + k); }
  })(a, b, "");
  return out;
}

/* ---- the card dictionary --------------------------------------------- */
/* Cards are identified the way the parser's memo already identifies them
   (`name|pitch`) — not because this module knows what a card is, but
   because that pair is what the loader keys its cache on, so a catalog
   handed in from the trainer is already in this shape. */
const cardKey = c => String((c && c.name) || "") + "|" + ((c && c.pitch) || 0);

/* A catalog is a plain `key -> definition` map. Its hash pins that both
   clients rehydrate bare keys into identical cards. Sorted, so two
   catalogs built by different load orders agree. */
function catalogHash(catalog){
  if(!catalog) return null;
  const keys = Object.keys(catalog).sort();
  return hash(keys.map(k => [k, stripInstance(catalog[k])]));
}

function stripInstance(card){
  const out = {};
  for(const k of Object.keys(card)) if(!isInstanceKey(k)) out[k] = card[k];
  return out;
}

/* Everything about `card` that disagrees with `base`. `set` carries the
   differing values, `del` the keys base has and card does not. Both are
   found structurally — no field is named anywhere in this function, which
   is what lets a card grow a field without touching the format. */
function overrides(card, base){
  const set = {}, del = [];
  let any = false;
  for(const k of Object.keys(card)){
    if(!(k in base) || canon(card[k], VOLATILE) !== canon(base[k], VOLATILE)){ set[k] = card[k]; any = true; }
  }
  for(const k of Object.keys(base)) if(!(k in card)){ del.push(k); any = true; }
  return any ? {set, del} : null;
}

/* ---- encode ----------------------------------------------------------
   Options:
     catalog   key -> definition. Present: the dictionary ships bare keys
               and the payload shrinks by roughly 10x. Absent: definitions
               travel, so a peer with a cold cache can still join.
     log       false drops log/feed from the payload. They are cosmetic
               (see the header) and they are most of a long game's bytes.
               Default true, because lossless round-trip is the contract
               this module is tested against and trimming is the option.

   PER-ENTRY FALLBACK: a card the catalog does not know still ships its
   definition. A token minted at runtime, or a card added to NEEDED since
   the peer last warmed its cache, therefore crosses correctly instead of
   arriving as a hole. */
function encode(game, opts){
  opts = opts || {};
  const catalog = opts.catalog || null;
  const dict = [], index = new Map();

  const encCard = card => {
    if(!card) return card;
    const k = cardKey(card);
    let slot = index.get(k);
    if(!slot){
      /* The base MUST be whatever the decoder will rebuild from, or the
         diff is computed against the wrong thing. With a catalog hit that
         is the catalog entry; otherwise it is this first sighting,
         stripped of its instance fields. */
      const fromCat = catalog && catalog[k];
      const base = fromCat ? stripInstance(fromCat) : stripInstance(card);
      slot = {i: dict.length, base};
      dict.push(fromCat ? {k} : {k, d: base});
      index.set(k, slot);
    }
    const ov = overrides(card, slot.base);
    if(!ov) return [slot.i];
    return ov.del.length ? [slot.i, ov.set, ov.del] : [slot.i, ov.set];
  };

  const out = {...game, sides: (game.sides || []).map(sd => mapZones(sd, encCard))};
  if(opts.log === false){ delete out.log; delete out.feed; delete out.feedTo; }

  return {
    v: WIRE_V, proto: PROTO,
    /* the fingerprint of the state being sent, computed BEFORE the
       zones were rewritten — decode checks its rebuild against it */
    h: hash(game),
    cat: catalog ? catalogHash(catalog) : null,
    dict, game: out
  };
}

/* ---- decode ----------------------------------------------------------
   Refuses rather than guesses, in three places, and each refusal is a
   silent desync that did not happen:

     WIRE-VERSION     the payload shape is from a different build
     WIRE-CATALOG     the peers hold different card data (DATA_VER skew)
     WIRE-SHAPE       not a payload at all: a list that is none, a card that points nowhere (J399)
     WIRE-NO-DEF      a bare key with no catalog to rehydrate it from
     WIRE-HASH        the rebuild does not match what the sender fingerprinted */
function decode(w, opts){
  opts = opts || {};
  if(!w || typeof w !== "object") throw new Error("WIRE-EMPTY: nothing to decode");
  if(w.v !== WIRE_V) throw new Error("WIRE-VERSION: payload v" + w.v + ", this build speaks v" + WIRE_V);
  const catalog = opts.catalog || null;
  if(w.cat != null && catalogHash(catalog) !== w.cat)
    throw new Error("WIRE-CATALOG: peers hold different card data — check DATA_VER on both clients");

  const shape = ok => { if(!ok) throw new Error("WIRE-SHAPE: this payload is damaged"); };
  const listOr = x => x == null || Array.isArray(x), thing = x => !!x && typeof x === "object" && !Array.isArray(x);
  shape(listOr(w.dict) && thing(w.game) && listOr(w.game.sides));
  const bases = (w.dict || []).map(e => {
    shape(thing(e));
    const base = (catalog && catalog[e.k]) ? stripInstance(catalog[e.k]) : e.d;
    if(!base) throw new Error("WIRE-NO-DEF: no definition for " + e.k + " and no catalog to rehydrate it");
    return base;
  });

  const decCard = enc => {
    if(!enc) return enc;
    if(!Array.isArray(enc)) return enc;          /* already a card — decode is idempotent */
    shape(thing(bases[enc[0]]) && listOr(enc[2]));
    const card = {...bases[enc[0]], ...(enc[1] || {})};
    if(enc[2]) for(const k of enc[2]) delete card[k];
    return card;
  };

  const game = {...w.game, sides: (w.game.sides || []).map(sd => mapZones(sd, decCard))};

  /* The integrity check that makes a truncated or tampered payload fail
     loudly. Skipped only when the sender trimmed the log, since the
     fingerprint ignores log/feed anyway — so this stays exact either way. */
  if(w.h != null && hash(game) !== w.h)
    throw new Error("WIRE-HASH: rebuilt state does not match the sender's fingerprint");
  return game;
}

/* One traversal, used by both directions — which is what makes them
   provably symmetric rather than two lists that have to be kept in step. */
function mapZones(side, fn){
  if(!side) return side;
  const out = {...side};
  for(const z of CARD_ZONES)  if(Array.isArray(side[z])) out[z] = side[z].map(fn);
  for(const z of VIEW_ZONES)  if(Array.isArray(side[z])) out[z] = side[z].map(fn);
  for(const z of SLOT_ZONES)  if(side[z]) out[z] = fn(side[z]);
  for(const z of ENTRY_ZONES) if(Array.isArray(side[z]))
    out[z] = side[z].map(e => (e && e.card) ? {...e, card: fn(e.card)} : e);
  return out;
}

/* Build a catalog from any collection of resolved cards — the trainer can
   hand this its card cache directly. Later duplicates lose, so the first
   printing wins, matching cards.js's per-set rule. */
function makeCatalog(cards){
  const out = {};
  for(const c of cards || []){ const k = cardKey(c); if(!(k in out)) out[k] = stripInstance(c); }
  return out;
}

/* Payload size in bytes, for the diagnostics the session layer reports.
   Cheap enough to call per snapshot, which is the only place it is used. */
const sizeOf = w => JSON.stringify(w).length;

return {
  WIRE_V, PROTO,
  CARD_ZONES, SLOT_ZONES, ENTRY_ZONES, VIEW_ZONES, NON_CARD_SIDE_FIELDS,
  VOLATILE_GAME, VOLATILE_CARD, VOLATILE,
  canon, hash, diffPaths,
  cardKey, catalogHash, makeCatalog, stripInstance, overrides,
  encode, decode, mapZones, sizeOf
};
});
