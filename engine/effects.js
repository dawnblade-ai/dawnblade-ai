/* ============================================================
   Dawnblade engine — effects.js (Phase 3: the effects port)
   THE CARD SEMANTICS, extracted VERBATIM from index.html so that
   one copy of them exists and both boards can run it.

   Until this module, `runOps`/`execute`/`resolveStack` were
   closures inside `Battle`, which is why SOLO play resolved every
   card effect and TABLE play resolved none: judge.js had no way to
   reach them. That split was deliberate and load-bearing while it
   lasted (a control-flow bug and a card being read wrong must never
   be confusable) and it ends here, the way the v2.20 no-mirror rule
   ended the last one — by there being exactly ONE copy.

   THE BODIES ARE MOVED, NOT REWRITTEN. They were generated out of
   index.html by script and were byte-identical at the commit that
   moved them, because the live trainer is the regression harness for
   this port: it plays every card effect today, so any port that
   CHANGES its behaviour is wrong by definition. Fixes come AFTER,
   as their own commits with their own drills — never smuggled into
   a move, where no diff can distinguish them from the move itself.

   TWO SEAMS ARE KNOWN AND DELIBERATELY LEFT ALONE HERE:

   1. `execute` CALLS `dummyDefence` INLINE. That is the seam the
      roadmap names: in judge.js it must hand control back and let
      the defend step run instead of resolving the block itself. It
      is passed in as context so the trainer keeps working exactly
      as it did; making it a hand-back is the next pass.
   2. `execute` READ `built.runeDmg` at four sites — CLOSED in v2.77.
      Per v2.41 a passive read as `built.X` inside a RULES function
      is a bug: `built` is seat 0’s build, captured for the UI, so it
      fires for the wrong hero the moment seat 1 acts. All four now
      read `bAct(n).runeDmg`, which was already in context beside
      them, and `built` came OFF the context entirely (18 keys → 17).
      That is not tidiness: this module is about to be driven by
      judge.js, and a context key that means "seat 0's build" is a
      seat-0 rules read written into a brand-new caller.

   `makeEffects(ctx)` takes the trainer closures the bodies reach
   for. They are listed explicitly rather than passed as a bag so
   that adding a dependency is a deliberate edit — the same
   discipline the bridge and P_MAP keep one layer up, and
   test/effects.test.js fails if the trainer’s literal drifts.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./parser.js"), require("./cards.js"), require("./rng.js"), require("./game.js"), require("./advisor.js"), require("./prompts.js"), require("./build.js"));
  else root.DawnEffects = factory(root.DawnParser, root.DawnCards, root.DawnRNG, root.DawnGame, root.DawnAdvisor, root.DawnPrompts, root.DawnBuild);
})(typeof self!=="undefined" ? self : this, function(P, C, R, G, A, PR, BD){

/* Engine-side dependencies, taken as factory arguments — the same
   treatment advisor.js, cards.js and prompts.js already get. */
const {arsEmpty, arsFree, classifyClause, clean, costsAP, effCost,
       fxParse, hasKw, printedKw, isAttack, isAR, norm, qualMatches, rxPump, runeCount,
       allyAttack, abilityGa, attackLineGa,
       isFrostbite, frostCount, isFrailty, frailtyCount,
       pow6, zonePow, isAtkActionCard, isDR, phantasmPops, defCap, wardValue, wardBearers, wardDefault, wardAsk} = P;
const {resolveEntry} = C;

/* ---- THE CONDITIONS THAT CANNOT BE ANSWERED AT DECLARATION (v3.71) ----
   Three printed shapes whose answer is settled at the WALL rather than
   when the card is played:

     pumped      "if this has {p} greater than its base"
     defLt2      "…defended by fewer than 2 non-equipment cards"
     defLt2any   "…defended by fewer than 2 cards"

   ONE LIST, TWO READERS. `execute` skips them (so the feed does not
   report them unmet and then grant them anyway) and builds `pend.lateConds`
   from the same names, which `linkPumps` evaluates once the attack's power
   is settled. Written out twice they drift, and the drift is a condition
   that is skipped and then never run — a printed bonus that silently
   vanishes. */
const LATE_CONDS = ["pumped", "defLt2", "defLt2any", "hasGa"];
/* `chainLinkGe4` CARRIES ITS THRESHOLD IN ITS NAME (v3.88), so it cannot be
   a literal in the list — which is exactly why the list has ONE reader
   rather than two `indexOf` tests that would drift (v3.71, v3.89). */
const isLateCond = c => LATE_CONDS.indexOf(c) >= 0 || /^chainLinkGe\d+$/.test(c);
/* THE CONDITIONS ONLY `attackRx` CAN ANSWER (v3.89). Both need the WALL —
   `reprise` asks how many cards from hand met the attack, `charged` rides
   with it on the same route — and `execute`'s generic loop is given
   neither, so it falls through to the default `false` and prints
   "condition not met (reprise)" four lines before the reaction pumps the
   link by 3. That is the sev-2 category the player TRUSTS: the state is
   right and the feed contradicts itself (v3.60).

   ONE LIST, TWO READERS — the skip in `execute` and the dispatcher in
   `attackRx` — for `LATE_CONDS`' own reason: two copies drift into a
   condition that is skipped and then never run. */
const RX_CONDS = ["reprise", "charged", "defAtkAction"];
/* THE SEAT-AND-VERB HELPERS LIVE IN game.js (v4.15) — `prompts.js`
   needs them too, and two copies of a conjugation rule is the no-mirror
   rule broken over the prose the player reads. */
const {popRunechants, gearDef, gearBlockApply, hasExposedZone, isSecondPerson, sv, sp} = G;
/* A FEED LINE FOR ONE SEAT (HIDDEN HANDS H1): tag the line just written as
   readable by `seat` alone (`feedTo`, sides.js GAME_KEYS). Tagged at the
   source, so a referee can filter the feed without reading its prose. */
const toSeat = (n, seat) => ({...n, feedTo: {...(n.feedTo || {}), [(n.feed || []).length - 1]: seat}});
/* A SEAT'S NAME MID-SENTENCE (QA-C FEED-4). Seat 0 is literally "You", so a clause that carries the
   name or an `sv` phrase after a colon or a comma must lower-case the one capital that is not a sentence
   start; a hero's name keeps its own. And `theirs` is the possessive for "their next …" lines. */
const mid = str => { const w = String(str).split(" "); return isSecondPerson(w[0]) ? [w[0].toLowerCase()].concat(w.slice(1)).join(" ") : String(str); };
const theirs = sd => isSecondPerson(sd && sd.name) ? sp(sd) : "their";
const {advValue} = A;
/* prompts.js is a NEW factory argument in v2.74 and the load order already
   allowed it — prompts.js is script tag 1341, effects.js 1353. `arcaneHit`
   asks `buildPrompt` whether a soak is worth offering rather than
   re-deciding it here: buildPrompt already drops options the hero cannot
   afford and returns null when there is nothing to ask, and a second copy
   of that filter is the mirror the no-mirror rule exists to prevent. */
/* `applyPrompt` and `promptReady` joined `buildPrompt` in v2.77, when the
   prompt ANSWER moved here from the trainer: resolving a sheet is one
   shared body now, and both boards call it. */
const {buildPrompt, applyPrompt, promptReady, promptFilter} = PR;
const rngRoll = R.roll, rngInt = R.int, rngShuffle = R.shuffle;

/* WHAT A GRANT'S RIDER DOES, IN THE WORDS THE FEED USES (v4.69). The line
   read ", and it goes again if it hits" for EVERY rider — true of Warrior's
   Valor and false of Yo Ho Ho!'s Gold, the Loot cards' discard and destroy,
   Weave Lightning's fused go again and Release the Tension's bar. In a
   training sim the feed is the lesson (v3.60), so a line that names the
   wrong ability teaches the wrong card. Pure, and it names only what the
   rider carries; anything else is "a granted ability" rather than a guess. */
/* AND WHAT A RIDER'S ON-HIT OPS DO (v5.54, FEED 21). Yo Ho Ho! and the
   Loot cards read ", and a granted ability", which says nothing a player can
   learn from. These are the op kinds the pool's grant riders carry,
   measured; an op not here still falls back to "a granted ability" rather
   than a guess. `RIDER_TOOK` says the "if they do / if you do" tail in the
   third person, because both seats read the line (v2.83). */
const tokenWords = nm => String(nm || "").split(" ").map(w => w ? w[0].toUpperCase() + w.slice(1) : w).join(" ");
const RIDER_OP_WORDS = {
  ga:            () => "it goes again",
  token:         o => "create " + ((o[2] || 1) === 1 ? (/^[aeiou]/i.test(tokenWords(o[1])) ? "an" : "a") : o[2]) + " " + tokenWords(o[1]) + " token"
                    + ((o[2] || 1) === 1 ? "" : "s") + (o[3] === "foe" ? " under their control" : ""),
  foeDiscard:    o => "they discard " + ((o[1] || 1) === 1 ? "a card" : o[1] + " cards"),
  foeArsDestroy: () => "destroy the card in their arsenal",
  tapFoeHero:    o => "tap them" + (o[2] && o[2].allies ? " and all allies they control" : ""),
};
const RIDER_TOOK = {foeDiscard: "if they do", foeArsDestroy: "if one is destroyed"};
/* THE KEYWORDS THIS ATTACK LOSES AND CAN'T GAIN (v6.47): a board static's (`_loseKw`, read at
   the declaration) and a matched one-shot grant's (`buffQ` rider `loseKw`). Rides on `pend`. */
function loseKwOf(fromBoard, matched){
  const out = (fromBoard || []).slice();
  for(const b of (matched || [])) if(b && b.rider && b.rider.loseKw && out.indexOf(b.rider.loseKw) < 0) out.push(b.rider.loseKw);
  return out;
}
/* WHERE THE LINK'S ON-HIT CLAUSES CAME FROM (J37, tester 2026-12-05: "a little indicator if an on-hit effect is active and the
   ability to check what it is"). `pend.hitSrc` names every card that put a "when this hits" clause on the link in flight: the
   attack itself when it prints one, a matched grant (`buffQ` / `gaNextQ`, stamped with its source), an attack reaction's rider, a
   rune grant. Names only (the board resolves the card to show it); first-come order, no repeats. Pure. */
function addHitSrc(list, name){
  const l = list || [];
  return name && l.indexOf(name) < 0 ? l.concat([name]) : l;
}
function hitSrcOf(card, fx, matched, gaSrc){
  let out = [];
  if((fx.onHit || []).length || (fx.onHitHero || []).length || (fx.condOnHit || []).length) out = addHitSrc(out, card && card.name);
  for(const b of (matched || [])) if(b && b.rider && ((b.rider.onHit || []).length || (b.rider.onHitHero || []).length)) out = addHitSrc(out, b.src || (card && card.name));
  if(gaSrc) out = addHitSrc(out, gaSrc);
  return out;
}
function riderWords(r){
  if(!r) return "";
  if(r.noDrx) return r.noDrx === true
    ? ", and no defence reaction can be played to its chain link"
    : ", and no defence reaction can be played from arsenal to its chain link";
  if(r.gaIf === "fused") return ", and it goes again if it was fused";
  if(r.loseKw) return " loses and can't gain " + r.loseKw;
  const hit = [...(r.onHit || []), ...(r.onHitHero || [])];
  const tails = r.condOnHit || [];
  if(hit.length === 1 && hit[0][0] === "ga" && !tails.length)
    return ", and it goes again if it hits";
  const say = o => o && RIDER_OP_WORDS[o[0]] ? RIDER_OP_WORDS[o[0]](o) : null;
  const heads = hit.map(say);
  const took = hit.length === 1 ? RIDER_TOOK[hit[0][0]] : null;
  const after = tails.map(t => t && t.cond === "way:took" && took ? say(t.op) : null);
  if(hit.length && heads.every(Boolean) && after.every(Boolean))
    return ", and if it hits" + ((r.onHitHero || []).length ? " a hero" : "") + ", " + heads.join(" and ")
      + (after.length ? " \u2014 " + took + ", " + after.join(" and ") : "");
  return ", and a granted ability";
}

/* THE CONTEXT. Every name here is a closure the moved bodies call and
   that this module cannot own: the logger, the actor helpers, the card
   database, the uid counters, the hero build and the trainer’s own
   scheduling hooks. `act`/`foe` are PASSED IN rather than redefined
   here on purpose — judge.js exports its own `act`/`foe` with a
   different meaning, and a second definition under the same name is the
   collision KNOWN_COLLISIONS polices. Passing them guarantees the moved
   bodies keep calling exactly the functions they called inside Battle. */
const CTX_KEYS = ["L","act","actMut","actorOf","bAct","bFoe","db","foe","foeMut",
                  "gy","gyDisc","had6ThisTurn","mkRune","openPrompt","tokSeq","typeAbbr","winCheck"];

/* THE LISTENER (A1, v9.33; docs/AFTER-THE-GAME.md): every place a hero's life moves, or a prevention spends itself, says so in one plain
   record while somebody listens (`ui/tally.js`, dealing a finished game again). It is no part of the game: nothing here reads it, no state
   carries it, nothing is sent, and with nobody listening (`EAR.fn` null: every live game and every search) it costs one test.
     {k:"atk", by, to, card, from, power, wall:[{uid|label, n}], blocked, prevented, dealt, ally, gone}   an attack's damage step (judge `strike`)
     {k:"pop", by, to, card, power, wall:[uid]}      an attack destroyed by its defenders before it (judge `afterDefenders`)
     {k:"dmg", type, by, to, src, amount, prevented, dealt}   arcane or plain damage from an effect
     {k:"wait"} then {k:"took", n}      arcane damage the hit player was asked about, and what of it landed
     {k:"ally", by, src, dealt} {k:"lose", by, to, src, n} {k:"debt", to, n} {k:"gain", to, src, n}
     {k:"stop", to, src|null, pool, n} {k:"pool", to, src, pool, n}      who prevented, and what filled a pool
   WHO GAVE EACH BONUS (A5, v9.37). A bonus waits somewhere between the card that gave it and the attack that spends it, so it is said twice:
     as it is given:  {k:"next", to, by, src, n} the next attack's  ·  {k:"grant", by, src, e} an entry of `buffQ`/`atkBuff`, by identity
       {k:"named", to, src} the card a "next <name>" waits for  ·  {k:"mark", uid, src, n} a power stamped on one card  ·  {k:"ctr", uid, src, n}
       {k:"curse", to, src, kind} a crush rider for their next turn  ·  {k:"pump", by, src, n} onto the open attack  ·  {k:"pierce", src, n}
       {k:"amp", to, src, n} {k:"amped", by, src, n} arcane, given and spent
       {k:"paid", src, ops} what one of several permanents that leave together pays: their ops run under one joined name, and `EAR.op`, the op that is
       running, says which of them an event belongs to
     as it is spent:  {k:"swing", by, card, base, total, gave} at the declaration, and `gave` on "atk" and "pop" for what the damage step adds.
       `gave` is a list of {n, and one of: src | own | next | named | e | mark | ctr | curse | pierce | rx | floor}, and base + every n = the power. */
const EAR = {fn: null, op: null, hush: false};   /* `hush`: a damage step worked out once to see whether it must ask (`judge.strike`) is a reading, not an event */
const hear = e => { if(EAR.fn && !EAR.hush) EAR.fn(e); };
/* one line of `gave`; no list (nobody listens) or nothing given is no line */
const gift = (list, n, who) => { if(list && n) list.push(Object.assign({n}, who)); };

function makeEffects(ctx){
  const missing = CTX_KEYS.filter(k => ctx[k] === undefined);
  if(missing.length) throw new Error("effects.js: missing context — " + missing.join(", "));
  const {L, act, actMut, actorOf, bAct, bFoe, db, foe, foeMut,
         gy, gyDisc, had6ThisTurn, mkRune, openPrompt, tokSeq, typeAbbr, winCheck} = ctx;
  /* THE WITNESS'S TAP (v7.95, ALPHA P1). OPTIONAL and test-side: `tools/witness.js` hands a `tap(srcName, op, phase, state)` in the
     context (phase "pre" then "post" around each op, P2) to count which printed ops actually resolved, and from which card. No board passes one, and the tap only
     LISTENS (it is called with copies of nothing and its answer is ignored), so play is unchanged with or without it. */
  const tap = typeof ctx.tap === "function" ? ctx.tap : null;
  /* DOES THIS BOARD ASK WHICH WARD GOES? (J284, v9.39) The table does; the classic board keeps the default order. */
  const asksWard = !!ctx.askWard;

  /* SHUFFLE THE ACTOR'S DECK (both deck-shuffle sites). A shuffle ends every known slot (engine/view.js). A seat with an
     owner-private stream (`side.shuf`, M13 S3c, build.js `withShuf`) shuffles with it, never the joint `g.rng`, so the foe
     cannot follow a slot it knew; on the foe's lean copy the stream is hidden and the order is only forgotten (the slots
     are placeholders there). Otherwise the joint stream, stored back (rng.js's founding discipline). */
  /* SHUFFLE (P5g4). An empty deck is shuffled by doing nothing to it. Driven in test/cr8d.test.js.
     CR 8.5.20 (verbatim): "Shuffle is a discrete effect. To shuffle a zone, put the cards in that zone in a
        sufficiently random order such that no one knows their order."
     CR 8.5.20a (verbatim): "If there are no cards in the zone to shuffle, the zone is still considered shuffled." */
  function shuffleDeck(n){
    const deck = (act(n).deck || []).map(G.unknown), own = act(n).shuf;
    if(own && own.hidden){ actMut(n).deck = deck; return n; }
    const sh = rngShuffle(own || n.rng, deck);
    if(own) actMut(n).shuf = sh.rng; else n.rng = sh.rng;
    actMut(n).deck = sh.arr;
    return n;
  }

  /* WHAT A DISCARD TRIGGERS. Kayo prints: "The first time you discard a
     card with 6 or more {p} during EACH OF YOUR ACTION PHASES, create a
     Might token." Three things in that sentence do work and all three are
     modelled here rather than approximated:

       "the first time"   — a latch, on hist, which resets every turn
       "6 or more {p}"    — pow6, so his own clause 2 applies to it
       "during each of your ACTION PHASES" — RULING (user, 2026-08-08):
                            a discard in the end phase, or on the
                            opponent's turn, makes no Might. So it asks
                            the CR phase, not merely whose turn it is.

     Every discard path should call this. Today that is `discardRandom`;
     an additional-cost discard is the other one and is not wired yet,
     which is a gap rather than a decision. */

  /* ---- A CARD THAT REDIRECTS ITSELF MUST LEAVE EVERY ZONE HOLDING IT --

     Two callers file a spent attack at two different moments, and both
     are right for their own turn structure: the trainer files it to the
     graveyard AT DECLARATION, judge.js holds it on the combat chain
     until the CLOSE step. So when a card's own text sends it somewhere
     else — "put it into your soul", "put it on the bottom of its
     owner's deck" — the zone it has to be lifted OUT of depends on who
     is driving, and lifting it out of only one puts one card in two
     zones. That is `invariants.js`'s loudest error, and ours rather
     than a caught one.

     `soulSelf` learned this and `bottomSelf` did not, which is how Under
     Loop came to sit in a deck and on the combat chain at the same time
     — found by driving a whole Viserai/Dash game, not by reading. The
     rule lives here once now, so the next self-redirecting op inherits
     it instead of rediscovering it. Matching is by UID rather than by
     reference: a card that has been through a spread is a different
     object with the same identity, and the census works by uid. */
  /* A SOUL BANISH GOES TO THE BANISHED ZONE (v5.40). Boltyn's ability and
     Radiant Touch pay "banish a card from your soul" and the card was
     sliced off the soul into NO zone — invisible to invariants.js, which
     catches a card in two zones and not one in none. One body for every
     soul cost, so the next one inherits the destination. Which card is
     the seat's choice when it paid an ACTIVATION's cost (v5.59, `want`:
     the uids it declared, `prompts.soulCostChoice`); otherwise, or for
     whatever the declaration does not cover, the front of the soul, the
     card most recently put there. The one caller with no declaration is
     the `soulSpend` effect op, which no pool card reaches
     (`soul-banish-cost-auto-picked` in tools/approx.js). */
  const banishFromSoul = (n, k, want) => {
    /* RE-DERIVED against the soul, because `reduce` is fed by JSON off a
       wire (v2.04): a declared uid that is not in the soul, or one named
       twice, takes nothing, and the front fills what is left — so the cost
       is always paid in full and never with a card that is not there. */
    const soul = act(n).soul || [];
    const taken = [];
    for(const u of (want || []))
      if(taken.length < k && !taken.some(c => c.uid === u)){
        const c = soul.find(x => x && x.uid === u);
        if(c) taken.push(c);
      }
    for(const c of soul) if(taken.length < k && !taken.includes(c)) taken.push(c);
    actMut(n).soul = soul.filter(c => !taken.includes(c));
    actMut(n).banish = [...taken, ...(act(n).banish || [])];
    return n;
  };
  const liftSelf = (n, pc) => {
    actMut(n).grave = act(n).grave.filter(x => x.uid !== pc.uid);
    n.chainCards = (n.chainCards || []).filter(e => e.card.uid !== pc.uid);
    return n;
  };

  /* ---- THE WATCHERS, IN ONE BODY (v3.93) -----------------------------
     A `payCost` piece is a WATCHER: it sits in the gear zone or the arena
     and pays for something that happens somewhere else. Every other trigger
     in `execute` asks the resolving card about itself; these ask what is
     WATCHING (v3.33's Magmatic Carapace, v3.72's Crow's Nest).

     BOTH ZONES, ALWAYS. Magmatic Carapace is a CHEST piece and both v3.93
     cards are LEGS, so a board-only scan finds nothing for any of them —
     and `sweepArena` had to re-derive its teardown flags over gear for the
     identical reason (v3.07).

     THREE SITES CALL IT and there is one description of the scan, because
     three copies of "who is watching" is where the drift starts — the
     no-mirror rule inside a single file (v3.20's `optCostSpec`).

     `ok` IS THE TRIGGER'S OWN EXTRA QUESTION, asked per watcher, because
     the threshold travels with the trigger rather than being known here
     (v3.88). A trigger that asks nothing more passes nothing. */
  /* INTIMIDATE, ONE BODY (S-2, QA-A). CR 8.5.10 (verbatim, rules.fabtcg.com):
     "Intimidate is a discrete effect and delayed-triggered effect. To
     intimidate a player, they banish a random card from their hand
     face-down, and then at the beginning of the end phase, it returns it to
     their hand." CR 8.5.10a: "The player is considered to have been
     intimidated, even if they did not banish a card from their hand."
     ITS RETURN IS A DELAYED TRIGGER. CR 6.6.3: "A delayed-triggered effect
     is a layer-continuous triggered effect." CR 6.6.3a: "A delayed triggered
     effect always specifies its duration, unless it is conditional on a
     change in phase (end of turn) or step (combat chain closes), in which
     case the effect lasts until it is triggered." So the pile waits for the
     beginning of the end phase, returns once, and is empty after (driven in
     test/cr6.test.js).
     It lived inline in the attack declaration only, so a non-attack action
     that prints "Intimidate target hero" (Sadistic Scowl) read as a noop.
     Both the keyword on an attack and the op `intimidate` call this; the
     end phase (`beginEndPhase` step 5) returns `intimidated`. SEEDED: which
     card goes is hidden information, so it comes off the shared stream.
     Returns {game, note} — the note is the caller's to place. */
  const intimidateFoe = (n0) => {
    let n = n0;
    const _fh = P.handFree(foe(n));
    if(!_fh.length)
      return {game: n, note: `${sv(foe(n), "have")} no card in hand to banish.`};
    const _ip = rngInt(n.rng, _fh.length); n.rng = _ip.rng;
    const lost = _fh[_ip.v];
    foeMut(n).hand = foe(n).hand.filter(c => c !== lost);
    foeMut(n).intimidated = [...(foe(n).intimidated || []), lost];
    return {game: n, note: `a card is pulled at random from ${sp(foe(n))} hand`
      + ` and banished face-down (${foe(n).hand.length} left); it comes back at the end phase.`};
  };

  function offerPayCost(s, trigger, ok, extra){
    let n = s;
    const watchers = [...(act(n).gear||[]), ...((act(n).board||[]).map(b => b && b.card))]
      .filter(P.abilitiesLive)
      .map(w => ({w, px: fxParse(w).payCost}))
      .filter(({w, px}) => px && px.trigger === trigger
                        && !(px.taps && (act(n).weaponUsed||{})[w.uid])
                        /* A DESTROYED PIECE CANNOT PAY AGAIN. It is marked
                           where it is destroyed and filed when the
                           resolution ends (v4.79), so inside that
                           resolution it is still sitting in the zone. */
                        && !w.destroyed
                        && (!ok || ok(px, w)));
    for(const {w, px} of watchers)
      n.promptQ = [...(n.promptQ||[]), Object.assign(payCostSpec(px, w, actorOf(n)), extra||{})];
    return n;
  }

  /* ---- THE COUNTER CLOCK, ONE BODY (v4.23) ---------------------------

     "Once per turn, when you <EVENT>, remove a <kind> counter from this
      [and|. If you do,] <PAYLOAD>."

     Two pool cards print it — Malefic Incantation (verse, on playing an
     attack action card) and Hyper Driver (steam, on boosting) — and only
     one of them ran, through an INLINE REGEX over raw card text a few
     hundred lines down: v3.58's defect, with the extra cost that the
     counters lived on the BOARD ENTRY as `b.verse`, a second storage for
     one card's counters beside the `counters` bag everything else reads.
     `parser.ctrTick` reads the printed line for both, so this is one
     scan, one storage, and no card is named.

     THE WATCHER IS NOT THE CARD BEING PLAYED — `offerPayCost`'s rule one
     trigger over, so the scan is over GEAR AND THE ARENA for its reason
     (v3.33's Magmatic Carapace is a Chest piece).

     AN EMPTY BAG REMOVES NOTHING, AND THEN THE PAYLOAD DOES NOT FIRE.
     Malefic Incantation prints "remove a verse counter from this. IF YOU
     DO, create a Runechant token" — so the Runechant is the reward for a
     removal that actually happened, and running the ops regardless is a
     free token every turn once the clock has run out.

     THE ONCE-PER-TURN LATCH IS THE ALLOWANCE RECORD THIS FILE ALREADY
     HAS, namespaced the way an ability's flag is ("gp"/"bp", v2.71). A
     board permanent is not in the gear list, so `perTurnCleared` treats
     it as an allowance and lifts it at every turn boundary — which is
     what "once per turn" says, and is a DIFFERENT record from a tap
     (v3.91), which only the controller's untap step lifts.
     CR 6.6.1a: "The LIMIT (if any) specifies the trigger limit, which is the
     maximum number of times the effect can be triggered." CR 6.6.5e: "If the
     triggered effect is triggered, but it would exceed the maximum number of
     times specified by the trigger limit (if any), the triggered-layer is not
     created and will not be added to the stack." Driven in test/ctrclock.test.js
     (the once-per-turn latch drill).

     AND "ct" IS DELIBERATELY NOT IN `perTurnCleared`'s PREFIX STRIP. That
     strip exists so an ABILITY's flag can find its gear piece and be held
     back when the piece is tapped; a clock is an allowance whatever it
     sits on, so falling through the piece lookup is the answer that is
     right for both zones rather than an accident of the spelling. */
  function ctrClock(s, event){
    let n = s;
    const watchers = [...(act(n).gear || []), ...((act(n).board || []).map(b => b && b.card))]
      .filter(P.abilitiesLive)
      .map(w => ({w, t: fxParse(w).ctrTick}))
      .filter(({w, t}) => t && t.on === event && !w.destroyed
                       && !(t.once && (act(n).weaponUsed || {})["ct" + w.uid]));
    for(const {w, t} of watchers){
      const bag = (act(n).counters || {})[w.uid] || {};
      const have = bag[t.kind] || 0;
      if(have < t.n) continue;           /* nothing to remove — "if you do" says no */
      const left = have - t.n;
      actMut(n).counters = Object.assign({}, act(n).counters,
        {[w.uid]: Object.assign({}, bag, {[t.kind]: left})});
      if(t.once) actMut(n).weaponUsed = Object.assign({}, act(n).weaponUsed || {}, {["ct" + w.uid]: true});
      n = L(n, `${w.name}: a ${t.kind} counter comes off — ${left} left.`);
      n = runOps(n, t.ops, w.name);
      /* "WHEN THIS HAS NONE, DESTROY IT" IS A TRIGGER, NOT A STANDING
         STATE TEST, so it is asked HERE — at the removal that could have
         emptied the bag — rather than on every board scan. That is what
         the printed "when" says, and it is also what keeps a permanent
         created with no counters at all from evaporating on sight.
         CR 6.6.5c: "A state-based triggered effect triggers if the game state
         did not initially meet the trigger condition, then changes and meets
         the trigger condition." Driven in test/ctrclock.test.js (Hyper Driver
         dies when empty; an empty bag that never changed does not). */
      n = sweepEmpty(n, actorOf(n));
    }
    return n;
  }

  /* ---- A PERMANENT ENTERS THE ARENA WITH ITS COUNTERS (v4.24) --------

     ONE BODY, TWO ENTRY POINTS: a permanent PLAYED from hand and a TOKEN
     minted by `runOps`. v3.07 had to give the mint its own `sd` stamp for
     exactly this reason — "a token carries its own clock" — and the
     counter it enters with is the sibling field that was never given the
     same treatment.

     THE STASH IS THE PLAY SITE'S ANSWER AND THE PARSE IS THE MINT'S. A
     played permanent's `ctrSelf` may be GATED (Waxing Specter prints it
     behind "if you've pitched a blue card this turn"), so only the op
     that actually RAN may write the bag — which is what the stash
     records. A token's own text carries no such gate and there is no op
     to run, so the mint reads the parse, exactly as it reads `sd`.

     AND CRANK IS OFFERED HERE, AFTER THE COUNTER LANDS. The card prints
     "enters the arena WITH a steam counter" on the line below the
     keyword, so a crank asked first is a crank nobody can ever pay. The
     bag is checked for the reason any cost is: an offer the seat cannot
     take is a tap that teaches nothing (v3.39, v3.55).

     IT IS A CHOICE, AND IT IS THE CARD. Bank the action point now and the
     item dies at the next upkeep; keep the counter and buy a turn of
     uptime for the payoff. That is the reverse of v4.23's reprieve, where
     the counter has no other consumer and declining is strictly
     dominated — so that one is taken without asking and this one is not.

     THE COST LEAVES AS DATA on the `pay` spec (`spendCtr`), the fourth
     verb in that family beside the tap, the hero tap and the destroy:
     `prompts.js` runs no effects and touches no state.

     THE TOKEN HALF IS LATENT AND MEASURED. Exactly two pool tokens print
     an enters-with-counters clause — Golden Cog and Zen State — and
     NEITHER has a creator anywhere in the pool, so this fires for no card
     today (v3.84: when you build a route, go and count). It is here
     because leaving it out reported Golden Cog `full` with a crank nobody
     could ever pay, which is the no-op blind spot. */
  function enterWithCounters(s0, card, uid, seat, cs, src){
    let n = s0;
    const spec = cs || enterCtrOf(card);
    const sdOf = () => (n.sides || [])[seat] || {};
    if(spec){
      const cur = (sdOf().counters || {})[uid] || {};
      const sides = (n.sides || []).slice();
      sides[seat] = Object.assign({}, sides[seat], {counters: Object.assign({}, sdOf().counters,
        {[uid]: Object.assign({}, cur, {[spec.kind]: (cur[spec.kind] || 0) + (spec.n || 1)})})});
      n = Object.assign({}, n, {sides});
      if(spec.kind === "pow") hear({k:"ctr", uid, by:actorOf(n), src:(cs && src) || card.name, n:spec.n || 1});
      n = L(n, `${card.name} enters with ${(spec.n||1) > 1 ? spec.n + " " + spec.label + " counters" : "a " + spec.label + " counter"}.`);
    }
    const cr = P.crankCost(card);
    if(cr && ((sdOf().counters || {})[uid] || {})[cr.kind] >= cr.n)
      n.promptQ = [...(n.promptQ || []), {
        tag: "pay", side: seat, src: card.name, cost: 0, avail: 0,
        ops: cr.ops, spendCtr: {uid, kind: cr.kind, n: cr.n},
        title: `Crank ${card.name}?`,
        hint: `Take a ${cr.kind} counter off it and gain an action point. Keep the counter, and it stays a turn longer.`}];
    return n;
  }

  /* The teardown is `sweepArena`'s, deliberately: it files the card to the
     graveyard turn-stamped, runs whatever the departing card pays out, and
     re-derives `arcShield`/`lifeLock` from what is left. A second teardown
     written here would be a second description of leaving the arena. */
  function sweepEmpty(s, seat){
    const sw = sweepArena(s, seat, "empty");
    let n = sw.game;
    for(const m of sw.msgs) n = L(n, m);
    if(sw.ops && sw.ops.length) n = runOps(n, sw.ops, sw.src || sw.fired.join(", "));
    return n;
  }

  /* A GO-AGAIN GRANT THAT ARRIVES AFTER ITS LAYER HAS SETTLED (v3.93).

     `runOps`'s `ga` case records `_gaGrant` and two consumers fold it onto
     a live `pend` — `execute`'s own settle and `linkPayload`'s. Neither can
     see a grant that arrives LATER, and a prompt always does: `openPrompt`
     drains at the tail of the caller, after `linkPayload` has spent the
     action point on its last line.

     WITHOUT THIS THE FLAG SIMPLY SITS ON THE STATE and folds onto the NEXT
     attack — a free action point on a later swing, which is stronger than
     printed and is the direction that steals games.

     THE QUEUE SITE SAYS SO; THE BOARD IS NEVER INFERRED. The first draft
     asked `!s.pend`, which is the TRAINER's marker — `resolveStack` nulls
     `pend` before draining, and `judge.js` holds it until `closeChain`,
     two steps later. So the rule would have worked on one board and
     leaked on the other, which is v3.01's shape created deliberately
     rather than found. `spec.lateGa` is set by the one site that KNOWS it
     fires after the settle, because it is inside `linkPayload` itself.

     CR 5.3.5: "If the layer has go again, the controlling player GAINS 1
     action point." So the point IS the grant, and handing it over is the
     faithful settlement rather than an approximation of one — this file
     says the same thing at v2.39 about an instant, where the arithmetic is
     spelled out for exactly this reason.

     AND THE LINK IS MARKED, because the chain display reads a link's `ga`
     to draw its go-again glyph. A number that is right while the screen
     disagrees is the sev-2 category the player TRUSTS. */
  function settleLateGa(s){
    if(!s._gaGrant) return s;
    let n = {...s}; delete n._gaGrant;
    actMut(n).ap = act(n).ap + 1;
    if(n.chain && n.chain.length)
      n.chain = n.chain.map((l, i) => i === n.chain.length - 1 ? {...l, ga: true} : l);
    /* NAMED (ship/ai-misplays): Refraction Bolters' "if you do, the attack gets go
       again" lands after the hit, and the old line named no source at all. */
    const by = typeof s._gaGrant === "string" && s._gaGrant ? s._gaGrant : "The attack";
    return L(n, `${by}: go again — an action point gained, because it was granted after the attack resolved (CR 5.3.5).`);
  }

  /* ---- "…THIS WAY", ANSWERED WHEN A DEFERRED HIT LANDS (v4.77) -------
     The other half of `holdWayRider` in `execute`. The rider belongs to
     the card that DEALT the damage, and the soak sheet was answered by the
     hero being HIT — so the dealer's seat is borrowed for the payload and
     handed straight back (v3.46's `allyDeath` inversion, one answer over).

     GO AGAIN IS SETTLED WHERE IT CAN STILL BE: on the attack's own `pend`
     when the card is still the live chain link (Path of Same Ends, whose
     trigger fires at declaration), otherwise as the action point itself —
     CR 5.3.5's "gains 1 action point", which is what v3.93's late grant
     already rests on. A non-attack settled its point long before the sheet
     was answered. */
  /* "…X, WHERE X IS THE DAMAGE DEALT BY THIS" (v4.83). The op carries the
     word `dealt` in its amount slot, and the two places that hold the trace
     — the late pass and a settled arcane-barrier sheet — hand the number
     in. One body, so the two cannot count it differently. */
  function dealtX(op, dealt){
    return op && op[1] === "dealt" ? [op[0], Math.max(0, dealt || 0), ...op.slice(2)] : op;
  }
  function settleWayRider(s, R, through){
    if(!R) return s;
    const was = actorOf(s);
    let n = {...s, actor: R.seat};
    const dealt = Math.max(0, through || 0);
    for(const {cond, op} of (R.conds || [])){
      if(!thisWayMet(cond, {dmg: dealt, fused: R.fused})){ n = L(n, wayMissLine(R.card, cond)); continue; }
      if(op[0] === "ga"){
        const pd = n.pend;
        if(pd && pd.card && pd.card.name === R.card && pd.by === R.seat) n = {...n, pend: {...pd, ga: true}};
        else actMut(n).ap = act(n).ap + 1;
        n = L(n, `${R.card}: its damage landed — go again.`);
      }
      else n = runOps(n, [dealtX(op, dealt)], R.card);
    }
    if(R.tapSpec && dealt > 0 && !act(n).heroTapped)
      n = {...n, promptQ: [...(n.promptQ||[]), R.tapSpec]};
    return {...n, actor: was};
  }

  /* ---- A CHOSEN DISCARD (v4.81) ------------------------------------
     A discard that prints no randomness is the DISCARDER's choice. The
     engine used to make it for them — the back of the hand — on both boards,
     so a printed decision was never offered and every card that pays out on
     WHICH card was discarded paid out by accident.

     `queueDiscard` asks. The sheet is addressed to the seat that discards,
     and carries the effect's CONTINUATION: whose card asked (`by`), the ops
     printed after the discard, and whatever "…this way" condition or modal
     cost rider reads it (attached by the caller that knows about them —
     `attachDiscardRider`). `discardChosen` is the one body that puts the
     chosen cards into the graveyard, turn-stamped as a discard (`gyDisc`),
     and runs the shared discard event at the discarder's seat.

     A HAND NO BIGGER THAN THE DISCARD IS NOT A CHOICE, and the ops keep
     their immediate path for it — a sheet with nothing to decide is a tap
     that teaches nothing (v3.55). */
  function queueDiscard(s, seat, want, src, rest, self){
    const who = (s.sides || [])[seat] || {};
    let n = {...s, promptQ: [...(s.promptQ || []), {
      tag: "pick", side: seat, src, zone: "hand", to: "grave", min: want, max: want,
      title: want === 1 ? "Discard a card" : "Discard " + want + " cards",
      hint: want === 1 ? "The choice is yours." : "The choice of cards is yours.",
      discard: {by: actorOf(s), self: !!self, rest: rest || [], conds: [], costRider: null}}]};
    n._discDeferred = (n._discDeferred || 0) + 1;
    /* THE LINE DOES NOT OPEN "<src>:" — that form is the payoff's own, and
       `tools/selfplay.js` counts a crush by it (" — crush:"), so a sheet line
       spelled the same way counted every deferred crush discard twice
       (236 -> 264 on the ladder the first time it ran). The discard itself,
       when it is made, is the event. */
    return L(n, `${sv(who, "choose")} ${want === 1 ? "a card" : want + " cards"} to discard for ${src}.`);
  }
  /* The last queued discard sheet this card asked for, merged with `patch`
     — conditions append, a cost rider replaces. Null when there is none, so
     the caller knows the fact it holds is already true and answers it now. */
  function attachDiscardRider(s, src, by, patch){
    const q = s.promptQ || [];
    for(let i = q.length - 1; i >= 0; i--){
      const sp2 = q[i];
      if(!(sp2 && sp2.tag === "pick" && sp2.discard && sp2.src === src && sp2.discard.by === by)) continue;
      const D = sp2.discard;
      const next = {...D, conds: [...D.conds, ...(patch.conds || [])],
                    costRider: patch.costRider || D.costRider};
      return {...s, promptQ: q.map((x, j) => j === i ? {...x, discard: next} : x)};
    }
    return null;
  }
  function discardChosen(s, seat, cards, src){
    if(!cards || !cards.length) return s;
    const was = actorOf(s);
    let n = {...s, actor: seat};
    const ids = new Set(cards.map(c => c.uid));
    actMut(n).hand = (act(n).hand || []).filter(c => !ids.has(c.uid));
    actMut(n).grave = [...gyDisc(n.turn, ...cards), ...(act(n).grave || []).filter(c => !ids.has(c.uid))];
    n = L(n, `${src}: ${sv(act(n), "discard")} ${cards.map(c => c.name).join(", ")} — ${act(n).hand.length} left in hand.`);
    n = afterDiscard(n, cards, {random: false});
    return {...n, actor: was};
  }
  /* "IF THAT CARD HAS <KEYWORD>, …" — the modal cost rider (v3.90), asked of
     the cards the cost consumed. One body for the two moments it can be
     answered: at the modal's own answer, or at the discard sheet the modal
     opened (v4.81). Go again is left on `_gaGrant` for the caller to fold. */
  function settleCostRider(s, src, cr, took){
    let n = s;
    const hit = took.some(c => P.printedKw(c, cr.kw));
    if(!took.length) return L(n, `${src}: nothing was spent — the bonus does not apply.`);
    if(!hit) return L(n, `${src}: ${took.map(c=>c.name).join(", ")} has no ${cr.kw} — no bonus.`);
    n = L(n, `${src}: ${took.map(c=>c.name).join(", ")} has ${cr.kw} — the bonus is live.`);
    const dbuff = defBuffOf(cr.ops);
    if(dbuff){
      const dsrc = defenderByUid(act(n), cr.uid);
      if(dsrc) n = applyDefMod(n, actorOf(n), dsrc, dbuff, src);
    }
    const rest = (cr.ops || []).filter(o => o[0] !== "defBuff");
    if(rest.length) n = runOps(n, rest, src);
    return n;
  }
  /* THE CONTINUATION, AT THE SEAT WHOSE CARD ASKED (the actor on entry). */
  function settleDiscardRider(s, D, got, src){
    let n = s;
    const trace = D.self ? {disc: got} : {took: got};
    if(D.self) n._costWay = [...got];
    if((D.rest || []).length) n = runOps(n, D.rest, src);
    for(const {cond, op} of (D.conds || [])){
      if(!thisWayMet(cond, trace)){ n = L(n, wayMissLine(src, cond)); continue; }
      if(op[0] === "ga") n._gaGrant = src || true;
      else n = runOps(n, [op], src);
    }
    if(D.costRider) n = settleCostRider(n, src, D.costRider, got);
    if(n._gaGrant){
      /* ON THE LINK WHILE IT HAS NOT DEALT ITS DAMAGE, otherwise the action
         point itself (CR 5.3.5) — `settleLateGa`'s reason. */
      if(n.pend && n.pend.by === actorOf(n) && n.pend.dealt == null){
        n = {...n, pend: {...n.pend, ga: true}}; delete n._gaGrant;
        n = L(n, `${src}: go again.`);
      } else n = settleLateGa(n);
    }
    return n;
  }

  const afterDiscard = (s, taken, opts) => {
    let n = s;
    const b = bAct(n);
    const big = taken.some(c => pow6(c, b));
    const atRandom = !!(opts && opts.random);

    /* BEATEN TRACKERS: "Whenever you discard a RANDOM card with 6 or more
       {p}, you may destroy this. If you do, gain 1 action point."

       Note the word the hero ability does NOT have: this triggers only on a
       RANDOM discard, where clause 3 fires on any discard at all. Reading
       the two as the same event would hand out a free action point every
       time a cost was paid by choice.

       "You may" — RULING (user, 2026-08-08): prompt every time it triggers.
       It is a real decision, an action point against a block.

       IT WAS AN INLINE REGEX OVER RAW TEXT UNTIL v3.93, and that is v3.58's
       defect exactly: a card handled outside the parser is a card
       special-cased, the ledger cannot see it, and the tier reported
       `part` on a card that had worked for versions. **A tier that says
       `part` on a card that works is a lead** — second outing of that
       sentence.

       AND ITS THRESHOLD WAS A LITERAL. The regex matched `\d+` and then
       tested `pow6`, a hardcoded 6 — so a card printing 8 would have
       fired on a 6. Beaten Trackers is the pool's only record of the
       shape, so no pool fixture could tell the two apart (v3.32, tenth
       outing); it is `px.trigN` now, and the reader is the parser's.

       THE POWER IS THE CARD'S IN THE ZONE IT WAS IN — `zonePow` carries
       Kayo's "+1{p} while in any zone other than the combat chain", which
       is worth half his deck (v2.55). */
    if(atRandom)
      n = offerPayCost(n, "discardRandom",
        px => taken.some(c => zonePow(c, b) >= px.trigN));

    if(!b || !b.mightOnFirst6Discard) return n;
    /* "DURING EACH OF **YOUR** ACTION PHASES" — and `phase === "action"` on
       its own does NOT mean that. In Flesh and Blood the combat chain lives
       inside the TURN PLAYER's action phase, so while you are defending
       against their swing the phase is still "action" — it is just not
       yours. Caught in play: paying Rally the Coast Guard's discard cost to
       block on the opponent's turn minted a Might token.
       The turn has to be the actor's own. */
    if(n.turnPlayer != null && n.turnPlayer !== actorOf(n)) return n;
    if(n.phase !== "action") return n;
    if(act(n).hist && act(n).hist.might6) return n;
    if(!big) return n;
    actMut(n).hist = {...act(n).hist, might6:1};
    /* NAMED OFF THE HERO CARD, NOT WRITTEN AS "Kayo" (v5.33): the engine names no hero (golden
       rule), and the seat is inflected through `sv` because both seats read this (QUEUE v3 S3/S4). */
    n = L(n, `${heroAbilityName(n)}: the first card with 6 or more {p} ${mid(sv(act(n), "have"))} discarded this action phase makes a Might token.`);
    return runOps(n, [["token","Might",1,"self"]], "Kayo");
  };

  /* ---- BRIAR'S TWO EMBODIMENTS (v3.21) --------------------------------

     "Essence of Earth and Lightning" is two clauses and both mint a
     token, which is what makes the Embodiments her engine rather than
     decoration.

     NEITHER SITE NAMES A TOKEN. The build carries the name read off the
     hero's own printed line (`build.js`), so these mint whatever she
     prints — the same reason Kayo's clause 2 carries its magnitude rather
     than a flag.

     BOTH LATCH PER TURN, and `hist` is per-turn, so the latch IS the
     counter. Kayo's neighbour above latches per ACTION PHASE because his
     text says so; do not copy one onto the other. */

  /* "The FIRST time an attack action card you control deals damage to an
     opposing hero each turn." Three gates, and each is a way to be wrong:

       - an attack ACTION CARD, so a weapon swing is not one (`from`);
       - DEALS DAMAGE — CR 7.5.5, if prevention means no damage is dealt
         it is not a hit, so a fully blocked attack must not mint;
       - to an opposing HERO, never an ally. WHERE THE DAMAGE LANDED IS
         THE CALLER'S ANSWER (`info.heroHit`), the same split `blkNote`
         and the wall already keep: judge routes by CR 1.4.5 attack-target
         and the trainer has no ally targeting wired, so a body that
         guessed here would be right on one board and wrong on the other. */
  /* ---- A HERO TRIGGER'S SOURCE, NAMED (v5.08) -----------------------
     The HERO CARD's short name — never the seat's, because seat 0 is
     literally "You" (v2.83), and never `sd.hero`, which is the hero KEY:
     Briar's two mints read `act(n).hero.name` off that string, got
     undefined, and their token lines named no source at all, while the line
     above them spelled the hero out as a literal ("— Briar draws up
     Earth"). One body for every hero trigger that mints, so none of them
     writes a hero's name into the engine. */
  const heroAbilityName = n => {
    const b = bAct(n) || {};
    const nm = String((b.HZOOM && b.HZOOM.name) || "The hero").split(",")[0];
    return `${G.spName(nm)} hero ability`;
  };
  /* ---- "WHENEVER YOU CREATE 1 OR MORE RUNECHANTS" (v6.44) ---------------
     Viserai, Between Worlds: "Whenever you create 1 or more Runechants,
     banish the top card of your deck. Then if you've created 3 or more
     Runechants this turn, traverse."

     ONE CALL PER CREATION EVENT, not per token: the line says "1 or more",
     so two Runechants off one effect banish one card. `hist.runes` is the
     per-turn COUNT of Runechants the seat created, the special ones
     included (CR 1.8.8, `parser.isRunechantCard`), and it is kept for
     every hero, because the fact is about the turn and not about who was
     listening: a seat that traverses back mid-turn must still know.

     Every site that creates a Runechant calls this: the `rune` and `token`
     ops, Viserai's rite and the on-hit mint. The banish is the shared
     `banTop` op; an empty deck banishes nothing and the "then if" is still
     asked. */
  /* ---- A CARD WAS PUT INTO A SOUL (v6.47, Prism, Advent of Thrones) ----
     "Whenever a card with Herald in its name is put into your soul during an action phase,
     you may search your deck for a figment, put it into the arena, then shuffle." The build
     carries the named word and the payload (`build.js` `soulNamedTrig`); this names nothing.
     Every writer that adds to the ACTOR's soul calls it after `soulPutNote`: the charge cost,
     a card ascending on its hit ("put it into your soul"), and an answered pick to the soul.
     ONE trigger per card put (the printed "whenever a card"). "During an action phase" is
     `phase === "action"`, ANY player's: unlike Kayo's line, Prism's does not say "your". */
  const soulEntered = (n, cards) => {
    const t = (bAct(n) || {}).soulNamedTrig;
    if(!t || !t.named || !Array.isArray(t.ops) || n.phase !== "action") return n;
    const src = heroAbilityName(n);
    for(const c of cards || []){
      if(!c || !P.qualMatches({named: t.named.toLowerCase()}, c)) continue;
      n = L(n, `${src}: ${c.name} went into the soul during an action phase.`);
      n = runOps(n, t.ops, src);
    }
    return n;
  };
  const runesMade = (n, count) => {
    if(!(count > 0)) return n;
    actMut(n).hist = {...act(n).hist, runes: (act(n).hist.runes || 0) + count};
    const b = bAct(n);
    if(!b || !b.runeBanish) return n;
    const src = heroAbilityName(n);
    n = runOps(n, [["banTop", b.runeBanish]], src);
    if(b.runeTraverse && (act(n).hist.runes || 0) >= b.runeTraverse){
      n = L(n, `${src}: ${act(n).hist.runes} Runechants created this turn.`);
      n = runOps(n, [["traverse"]], src);
    }
    return n;
  };
  /* WHOSE GO AGAIN IT WAS (v5.47, QUEUE FEED 20). The action-point line
     printed "Go again — action point kept." with no source, so a Compass of
     Sunken Depths activation read as a rule firing from nowhere. It names
     the resolving card: a piece's ability without the builder's suffix, and
     a hero's ability the way `heroAbilityName` names a hero trigger. */
  const gaSourceName = card => {
    const nm = String((card && card.name) || "");
    if(/ — hero power$/.test(nm))
      return `${G.spName(nm.replace(/ — hero power$/, "").split(",")[0])} hero ability`;
    return nm.replace(/ — ability$/, "") || "The card";
  };

  const briarEarth = (s, heroHit) => {
    let n = {...s};
    const b = bAct(n);
    if(!b || !b.earthOnFirstHeroDmg) return n;
    if(!heroHit) return n;
    if(n.pend && n.pend.from === "weapon") return n;
    if(n.pend && !isAttack(n.pend.card)) return n;
    if(act(n).hist && act(n).hist.briarEarth) return n;
    actMut(n).hist = {...act(n).hist, briarEarth:1};
    n = L(n, `${heroAbilityName(n)}: the first attack action card to land on a hero this turn.`);
    return runOps(n, [["token", b.earthOnFirstHeroDmg, 1, "self"]], heroAbilityName(n));
  };

  /* CR 6.6.1b: "The ORDINAL (if any) is one or more ordinal numbers that specify which event(s) within the
     given duration will match the trigger condition." CR 6.6.5d: "If the trigger condition is preceded by an
     ordinal relative to a specified duration, the effect will only trigger on that ordinal of time the
     condition would be met." Driven for the Dawnblade's second hit in test/dorinthea.test.js. */
  /* "The SECOND time you play a non-attack action card each turn." Exactly
     the second — not the second and every one after, which is what a
     `>= 2` test would mint. `hist.non` is incremented by `execute` on the
     way past, so this reads the count it has just become. */
  const briarLightning = (s) => {
    let n = {...s};
    const b = bAct(n);
    if(!b || !b.lightningOnSecondNonAtk) return n;
    if((act(n).hist||{}).non !== 2) return n;
    n = L(n, `${heroAbilityName(n)}: the second non-attack action card this turn.`);
    return runOps(n, [["token", b.lightningOnSecondNonAtk, 1, "self"]], heroAbilityName(n));
  };

  /* ---- ONE COPY OF THE ADDITIONAL-COST DISCARD (v2.65) ----------------
     "As an additional cost to play this, discard a random card." The body
     below existed TWICE, verbatim, in `execute`'s attack and non-attack
     branches — and a third caller was needed, which is what surfaced it:
     the solo mirror charged the cost on NEITHER path, so seat
     1 played Savage Feast and simply never discarded. A printed drawback
     skipped is sev-3, and it is the one place the mirror was STRONGER
     than printed.

     It is a pure MOVE — the body is byte-faithful to what was inlined, so
     a diff can tell the extraction from a behaviour change. Everything it
     touches is actor-relative (`act`/`actMut`/`bAct`), so the borrowing
     caller pays it out of the borrowing seat's hand.

     What it deliberately does NOT carry is the conditional PAYOFF that
     follows it in the attack branch (`fx.conds` / discard6): that is
     `execute`'s to evaluate, and the mirror not firing it is the
     documented limit, not an oversight. Paying a cost and declining to
     collect the bonus is the safe direction — weaker than printed, never
     stronger. Returns the discarded cards so the caller can ask its own
     question of them. */
  const payAddCost = (n, card, fx) => {
    /* AT RANDOM WHEN THE CARD SAYS RANDOM. Savage Feast prints "discard a
       RANDOM card"; letting the engine pick the player's lowest-value
       card instead is strictly better than printed, which is the
       direction that steals games. Seeded, so a replay and a peer feed
       the cost the same card. */
    let pool;
    if(fx.addCost.random){
      pool = [];
      let _h = act(n).hand.map((c2,i2)=>({c2,i2}));
      for(let q=0; q<fx.addCost.discard && _h.length; q++){
        const r = rngInt(n.rng, _h.length); n.rng = r.rng;
        pool.push(_h[r.v]); _h = _h.filter((_,j)=>j!==r.v);
      }
    } else {
      pool = act(n).hand.map((c2,i2)=>({c2,i2,v:advValue(c2,n,{runeDmg:bAct(n).runeDmg})})).sort((a,b)=>a.v-b.v).slice(0,fx.addCost.discard);
    }
    const ids = new Set(pool.map(p=>p.i2));
    /* RULING (Reincarnate): a card discarded at random can redirect itself
       to the bottom of the deck instead of the graveyard. */
    const _bottom = pool.filter(p=>fxParse(p.c2).bottomOnDiscard).map(p=>p.c2);
    const _toGrave = pool.filter(p=>!fxParse(p.c2).bottomOnDiscard).map(p=>p.c2);
    /* gyDisc, not gy — this IS a discard, and it is the only way "you've
       discarded a card with 6 or more {p} this turn" can ever see it. */
    actMut(n).grave = [...gyDisc(n.turn, ..._toGrave), ...act(n).grave];
    if(_bottom.length){ actMut(n).deck = [...act(n).deck, ..._bottom];
      n = L(n, `${_bottom.map(c=>c.name).join(", ")} reincarnates — bottom of the deck instead of the graveyard.`); }
    actMut(n).hand = act(n).hand.filter((_,i2)=>!ids.has(i2));
    n._discWay = [...(n._discWay||[]), ...pool.map(p=>p.c2)];
    n = L(n, `Additional cost — discarded ${pool.map(p=>p.c2.name).join(", ")}${fx.addCost.random?" (at random)":" (lowest value)"}.`);
    n = afterDiscard(n, pool.map(p=>p.c2), {random: !!fx.addCost.random});
    return {game:n, discarded: pool.map(p=>p.c2)};
  };

  /* ============================================================
     ARCANE DAMAGE — THE ONE PLACE A HERO TAKES IT (v2.74)

     Before this there was no such place, and the cost was four dead
     mechanics rather than one. Driven against the pre-fix engine, five
     arcane damage through arcane ward 3 AND Pyroglyphic shield 3 dealt
     five: `awd` and `arcShield` were written by the parser, stored on the
     side, rendered as pips — and never once read. Arcane Barrier (21
     pieces of iron across ALL FIFTEEN heroes) and Spellvoid were `noop`
     for want of an event to hang off. Thirty pool cards deal arcane
     damage across six heroes and nothing could stop any of it.

     No coverage tool could see that, and neither could the fairness
     sweep: every affected card reads tier `full` — the text was read
     correctly and then never CHARGED — and the sweep is deliberately
     one-sided towards cards that are too strong, while this was every
     defence being too weak.

     THE ORDER IS FREE-THEN-DRAINING-THEN-PAID, and it is a judgement:
       1. `arcShield` — Pyroglyphic Protection, per SOURCE, does not
          drain. Spending it first costs nothing.
       2. `awd` — arcane ward, one draining pool.
       3. the printed keywords — they cost resources or a permanent, so
          they are offered LAST and only for what is still coming.
     Reversing 1 and 2 would burn a limited pool while a renewable
     prevention sat unused, which is strictly worse for the defender and
     nothing in the rules asks for.

     THE HIT IS DEFERRED WHEN THERE IS SOMETHING TO ASK. Prompts are
     queued and drained after the action resolves — for an ATTACK's
     declaration, at the declaration (v4.80), still ahead of its damage —
     so applying the damage here and asking afterwards would offer the
     prevention AFTER the damage it prevents. The remaining damage therefore rides out on the
     prompt's answer as `arcTaken`. That is also what puts the trigger
     above the damage on the stack, which is where the CR puts it. */
  /* "YOU HAVE DEALT ARCANE DAMAGE THIS TURN" — CREDITED WHERE IT LANDS.

     This used to be added at the CALL SITE, before `arcaneHit` ran, so a
     point of arcane that was entirely turned aside by an arcane shield, a
     ward or a barrier still counted as dealt. CR 7.5.5 says prevented
     damage is not dealt, and the user ruled the same for the card that
     asks (2026-08-22, Sigil of Suffering: its own arcane counts "as long
     as it's not prevented").

     ONE INSTANCE PER SOURCE, not one per point — that is what `runOps`
     has always counted and what three Runechants are: three threats a
     hero may answer three times.

     The DEALER is credited, never the hero being hit. On the deferred
     path that distinction is load-bearing: a soak prompt is answered by
     the THREATENED side, so at `arcTaken` time the actor is the victim. */
  /* AND THE OTHER DIRECTION (v3.40). "If you have BEEN DEALT arcane
     damage this turn" (Arcane Polarity x3) is the mirror question, and
     `hist.arc` cannot answer it: that field is the DEALER's record. Both
     are credited from this one body so the "prevented is not dealt" rule
     above governs them together — a hit turned entirely aside credits
     neither, which is the only reading consistent with CR 7.5.5.

     `victim` is optional because one caller genuinely does not know it:
     nothing else has ever needed the other side of this. */
  const creditArc = (n, dealer, victim) => {
    const sd = dealer === actorOf(n) ? actMut(n) : foeMut(n);
    sd.hist = {...sd.hist, arc: ((sd.hist || {}).arc || 0) + 1};
    if(victim != null){
      const vd = victim === actorOf(n) ? actMut(n) : foeMut(n);
      vd.hist = {...vd.hist, arcTaken: ((vd.hist || {}).arcTaken || 0) + 1};
    }
    return n;
  };
  /* "YOU'VE DEALT DAMAGE TO THE DEFENDING HERO THIS TURN" (v6.43) — the
     dealer's `hist.heroDmg`, credited HERE, where damage lands on a hero,
     for `creditArc`'s reason. CR 6.4.10a (verbatim, rules.fabtcg.com): "If a
     prevention effect is applied to a damage event, for every 1 damage of
     the given type that would be dealt to the shielded object from the
     damage source, the 1 damage is prevented and the remaining prevention
     amount of the effect is reduced by 1. If the prevention amount has been
     reduced to 0, any remaining damage is dealt as normal." So only what
     survives prevention is dealt: every caller passes that number, and a
     zero credits nothing. Damage to
     an ally is never credited (it is not a hero). CR 7.2.3b (verbatim):
     "The controller of the attack-target and their hero become the
     'defending hero' until the active chain link resolves or the combat
     chain closes." With two seats that is always the dealer's opponent, so
     the record is "damage that landed on the opposing hero". */
  const creditHeroDmg = (n, dealer, amount) => {
    if(!((amount | 0) > 0) || dealer == null) return n;
    const sd = dealer === actorOf(n) ? actMut(n) : foeMut(n);
    sd.hist = {...sd.hist, heroDmg: ((sd.hist || {}).heroDmg || 0) + 1, dmg: ((sd.hist || {}).dmg || 0) + 1};
    return n;
  };
  /* "IF YOU'VE DEALT DAMAGE THIS TURN" (v6.60, approx
     `dealt-damage-reads-attacks` closed) — the dealer's `hist.dmg`, every
     damage event that LANDED, on a hero (`creditHeroDmg` counts it too) or
     an ally (here: an attack aimed at an ally, judge's attack-target
     branch). CR 6.4.10a, quoted above: what prevention eats is not dealt,
     so the caller passes what survived and a zero credits nothing. */
  const creditDmg = (n, dealer, amount) => {
    if(!((amount | 0) > 0) || dealer == null) return n;
    const sd = dealer === actorOf(n) ? actMut(n) : foeMut(n);
    sd.hist = {...sd.hist, dmg: ((sd.hist || {}).dmg || 0) + 1};
    return n;
  };
  /* "IF YOU'VE BEEN ATTACKED N OR MORE TIMES THIS TURN" (v6.43) — the
     DEFENDING seat's `hist.attacked`, counted when an attack aimed at its
     hero becomes attacking. CR 1.4.5 (verbatim): "An attack-target is the
     target of an attack that is declared when the attack or attack-layer is
     put onto the stack." CR 7.3.1 (verbatim): "The Defend Step is a game
     state where defending cards may be declared by a hero being attacked."
     An attack whose target is an ALLY attacked the ally, not the hero
     (Spectra's "This can be attacked" is said of the attack-target). */
  const noteAttacked = (n, seat) => {
    const sd = seat === actorOf(n) ? actMut(n) : foeMut(n);
    sd.hist = {...sd.hist, attacked: ((sd.hist || {}).attacked || 0) + 1};
    return n;
  };

  /* PLAIN WARD, AND IT WAS INERT AT THE TABLE (v3.67).

     `ward` is added by a shared op (`runOps`) and was consumed in exactly
     one place: `index.html`'s `takeIt`. `judge.js` applies `hp - total`
     and reads `.ward` nowhere at all — so five pool cards that print a
     prevention did NOTHING there: Cloud Cover, Oasis Respite, Seeker's
     Mitts, Toe the Line and (through its ability) Radiant Touch. v3.01's
     shape for the fifth time this cycle, and the arcane twin has been
     shared since `arcaneHit` was written, which is what made it look
     wired.

     IT REDUCES WHAT IS **DEALT**, NOT ONLY WHAT LIFE LOSES. CR 7.5.5:
     if prevention means no damage is dealt, IT IS NO LONGER A HIT — so a
     caller that subtracts ward from life while passing the unprevented
     number to its on-hit clauses fires every rider off damage that never
     landed. The number this returns is the one the whole resolution must
     use, which is why it returns `dealt` rather than mutating life.

     THE RIDER FIRES WHERE THE PREVENTION HAPPENS, for the same reason
     `hist.arc`'s credit lives inside `arcaneHit` (v3.28): a prevention
     that turns nothing aside must trigger nothing, and putting the test
     at the call site is how that went wrong the first time.

     WHOSE PREVENTION IS IT? The pool is one number, so a side holding two
     wards cannot say which absorbed — and it does not have to: both are
     soaking from the same pool at the same moment, so a rider held while
     ANY of it drains really was prevented "this way". Stated as an
     approximation rather than derived. */
  /* REPLACEMENT BEFORE THE EVENT (CR 6.4.2, 6.4.2a, 6.4.3, 6.5.5, 6.5.6, verbatim): "A replacement effect is
     considered active if an event is about to occur that can be replaced by the effect." / "The condition of
     replacement and any variable values are determined each time a replacement effect could be applied to an
     event." / "A replacement effect must exist before an event occurs to replace it. If a replacement effect is
     generated after an event occurs, it does not retroactively replace that event." / "Prevention: : Fourth, each
     player applies any active prevention effects they control." / "Event: : Fifth, the event occurs." Every
     caller asks this BEFORE life moves and deals only the `dealt` it returns; what the seat holds is read here, at
     the moment, and a shield made after the hit finds nothing to replace. */
  const preventDamage = (n, seat, amount, srcName, o) => {
    let left = Math.max(0, amount | 0);
    /* "CAN'T BE PREVENTED" (v5.26) — the caller's answer, off the attacking
       card's own parse. Nothing below applies, and no shield or ward is
       spent on damage it could not have stopped. */
    /* CR 6.4.10h (verbatim): "If an effect states that a prevention effect cannot prevent the damage of an
       event, the prevention effect still applies to the event but its prevention amount is not reduced." The
       pool and the permanents keep every point; a one-event shield keeps waiting (`unpreventable-spares-
       shields` in tools/approx.js). */
    if(o && o.unpreventable && left > 0)
      return {game: L(n, `${srcName}: its damage can't be prevented.`), dealt: left, prevented: 0};
    /* NOTHING TO PREVENT PREVENTS NOTHING — CR 7.5.5's shape, and the
       property both halves below depend on. A swing already blocked to
       nothing leaves the pool's rider waiting (which is what "the NEXT
       time" prints) and leaves every ward permanent standing. */
    if(left <= 0) return {game: n, dealt: left, prevented: 0};
    const mut = () => seat === actorOf(n) ? actMut(n) : foeMut(n);
    let prevented = 0;
    /* `o.wards` (v9.39): an answer to "which ward goes" picks the hit up here again. The shields and the pool had their
       say before it was asked, so only the permanents are left. */
    if(!(o && o.wards)){

    /* ---- (0) THE ONE-EVENT SHIELDS (v5.06) ----------------------------
       "The next time you would be dealt damage this turn, prevent N of that
       damage" — Cloud Cover, Toe the Line, Throw Caution. THIS is that next
       time, so every shield still waiting applies to it, prevents what it
       can, and is GONE: what a 3 does not need of a 1 is lost with the
       event, not kept for the next hit.

       ORDER IS A STATED DEFAULT (`ward-spend-order`): the CR gives the
       controller the order every prevention applies in. Shields go first,
       in the order they were made, because a shield is used up by this
       event either way; and a shield the earlier ones have left nothing to
       prevent KEEPS WAITING — nothing to prevent prevents nothing, the same
       shape as the early return above (CR 7.5.5).

       ITS RIDER IS ITS OWN. Toe the Line's "if you prevent damage this way"
       fires when THAT shield turned something aside, at the controller's
       seat (borrowed and handed back, v3.46). */
    /* FIXED-PREVENTION (CR 6.4.10i, 6.4.2b, 6.4.4, 6.4.5, verbatim): "A fixed-prevention effect is a prevention
       effect that acts as a one-off effect. ... After a fixed-prevention effect prevents damage, any remaining
       prevention amount is not used to prevent a subsequent damage event." / "If the replacement effect is
       preceded by an ordinal relative to a specified duration, the replacement effect is only active for that
       ordinal of event." / "A replacement effect can replace an event that has been modified by another
       replacement effect, as long as the effect is active for that modified event." / "A replacement effect can
       only replace an event once per original event." Each shield meets the event once, after the shields before
       it have made it smaller, and is gone with it. */
    {
      const shields = (n.sides[seat] || {}).wardNext || [];
      if(shields.length){
        const keep = [], fired = [];
        for(const sh of shields){
          if(left <= 0){ keep.push(sh); continue; }
          const off = Math.min((sh && sh.n) || 0, left);
          left -= off; prevented += off;
          hear({k:"stop", to:seat, src:(sh && sh.src) || null, n:off});
          n = L(n, `${(sh && sh.src) || "A prevention"}: ${off} of that damage is prevented`
                 + (((sh && sh.n) || 0) > off ? ` — the other ${sh.n - off} it could have stopped is lost with this hit.` : "."));
          if(off > 0 && sh.ops && sh.ops.length) fired.push(sh);
        }
        mut().wardNext = keep;
        if(fired.length){
          const prev = actorOf(n);
          n = Object.assign({}, n, {actor: seat});
          for(const sh of fired) n = runOps(n, sh.ops, sh.src || srcName || "prevention");
          n = Object.assign({}, n, {actor: prev});
        }
      }
    }
    if(left <= 0) return {game: n, dealt: 0, prevented};

    /* ---- (1) THE POOL, which is the windowed family ------------------
       "Prevent the next N damage that would be dealt to you THIS TURN" —
       Cloud Cover, Oasis Respite, Toe the Line, Throw Caution, Radiant
       Touch. Measured over the pinned pool: every one of them prints the
       window, and none of them is a permanent.

       IT IS SPENT FIRST, and that is a stated choice rather than a rule:
       CR gives the controller the order, and the pool is the half CR
       4.4.3e takes back at the end of the turn either way, so spending it
       ahead of a permanent gives up strictly less. `tools/approx.js`
       carries the record.

       A second `off > 0` guard around the rider read as belt-and-braces
       and was DEAD: inside this branch both numbers are positive, so
       `off` is always at least 1 (v3.67). */
    /* SHIELDING-PREVENTION (CR 6.4.10j, verbatim): "...After a shielding-prevention effect prevents damage, any
       remaining prevention amount is used to prevent a future damage event. If the prevention amount of a
       shielding-prevention effect is reduced to zero, the effect ceases to exist." The pool keeps what it did not
       spend for the next hit, and a pool spent to 0 is 0. */
    const pool = (n.sides[seat] || {}).ward || 0;
    if(pool > 0){
      const off = Math.min(pool, left);
      left -= off; prevented += off;
      hear({k:"stop", to:seat, src:null, pool:"ward", n:off});
      mut().ward = pool - off;
      /* THE WINDOWED PART CANNOT OUTLIVE THE POOL (v5.28, QUEUE N8): a spent
         Oasis Respite left `wardTurn` standing, so the end phase announced
         an unspent grant that had been used up. */
      mut().wardTurn = Math.min((n.sides[seat] || {}).wardTurn || 0, pool - off);
      n = L(n, `${srcName || "The attack"}: ward soaks ${off}`
             + (pool - off > 0 ? ` (${pool - off} left).` : " and is spent."));
      /* NO RIDER HERE ANY MORE (v5.06): Toe the Line's rider is a one-event
         shield's, fired in step (0) above. */
    }
    }

    /* WARD (P5g2):
       CR 8.3.20 (verbatim): "Ward is a static ability. Ward is written as "Ward N" which means "If you would be dealt
       damage, destroy this to prevent N of that damage."" */
    /* ---- (2) THE PERMANENTS THAT PRINT `Ward N` (v4.34) --------------
       "Ward 1 (If you would be dealt damage, DESTROY THIS to prevent 1 of
       that damage.)" — SEN037's own reminder text, which the database
       omits and which upstream's keyword dictionary agrees with.

       SO THE DESTROY IS THE PRICE, and until now nothing paid it: the
       keyword filled a standing pool when the card RESOLVED and the
       permanent then outlived it, so an Enigma kept every Spectral Shield
       she had ever made — each still a Cosmo weapon, each still counted by
       every "auras you control" clause — while its ward went on soaking.

       IT IS MANDATORY. Neither printed source says "you may", and Arcane
       Barrier one keyword over says it in as many words, so the absence is
       a distinction upstream draws rather than one to read past.

       WHICH ONE IS THE CONTROLLER'S CALL (J284, v9.39; CR 6.5.1, 6.5.2).
       A caller that can wait passes `o.ask`, and gets `ask` back where the
       choice is a real one (`parser.wardAsk`): {left, only}, with the wards
       named so far in `o.picks` already spent. Nobody asked, the default
       goes (`parser.wardDefault`): the smallest ward that alone covers what
       is left, else the largest. `tools/approx.js` carries what is still
       in a fixed order. */
    /* THE CANDIDATE SET BELONGS TO THE MOMENT THE DAMAGE WOULD BE DEALT,
       and it is captured before any of it is spent — v2.23's rule for the
       Runechant pop, one replacement over. Waning Vengeance's own leave
       trigger MINTS A SPECTRAL SHIELD, which carries Ward 1 of its own, so
       a set re-derived each pass would let a token created by one
       prevention soak the very damage that created it. It is also what
       bounds the loop: each pass destroys one member of a fixed set, so a
       reducer fed by JSON off a wire cannot be made to spin.

       THE LIST IS STILL RE-DERIVED INSIDE IT, filtered to that set — a
       payout could destroy another bearer, and spending a permanent that
       has already left would pay its ward twice. */
    const eligible = new Set((o && o.only || wardBearers(n.sides[seat] || {}).map(x => x.uid)).map(String));
    const picks = (o && o.picks || []).map(String);
    const live = () => wardBearers(n.sides[seat] || {}).filter(x => eligible.has(String(x.uid)));
    let bearers = live();
    if(o && o.hold && bearers.length) return {game: n, dealt: left, prevented, ask: {left, only: null}};   /* another hit is still asking (`waitsOnWard`) */
    while(left > 0 && bearers.length){
      const said = picks.length ? picks.shift() : null, named = said != null && bearers.find(x => String(x.uid) === said);
      if(said != null && !named) continue;   /* gone since it was named: the next one named, or the question again */
      if(!named && o && o.ask && wardAsk(n.sides[seat], left, [...eligible]))
        return {game: n, dealt: left, prevented, ask: {left, only: [...eligible]}};
      const pick = named || wardDefault(bearers, left);
      const off = Math.min(pick.ward, left);
      left -= off; prevented += off;
      hear({k:"stop", to:seat, src:pick.card.name, n:off});
      if(pick.where === "board"){
        mut().board = ((n.sides[seat] || {}).board || []).filter(b => b.uid !== pick.uid);
        mut().grave = [...gy(n.turn, pick.card), ...((n.sides[seat] || {}).grave || [])];
      } else {
        /* MARKED, NOT SPLICED (v3.54): a wall may be declared out of the
           gear zone by INDEX on one board and by uid on the other.
           `fileDestroyedGear` files it once the resolution ends, sparing a
           seat whose wall still holds an index (v4.79). */
        mut().gear = ((n.sides[seat] || {}).gear || [])
          .map(x => x && x.uid === pick.uid ? {...x, destroyed: true} : x);
      }
      n = L(n, `${pick.card.name} destroys itself — ward soaks ${off}`
             + (pick.ward > off ? ` of the ${pick.ward} it printed.` : "."));
      /* WHAT A DEPARTING PERMANENT PAYS OUT — the eighth route into the
         one body (v4.29). Waning Vengeance is why it matters: its ward IS
         its exit, and its printed "when this leaves the arena, if you've
         pitched a blue card this turn, create a Spectral Shield token" is
         the loop the card is designed around.

         BOARD ONLY. "Leaves the ARENA" is a statement about that zone, and
         a gear piece was never in it. Measured over the pinned pool: the
         one ward-bearing equipment prints no leave clause, so nothing is
         lost — and `test/ward.test.js` fails the day one does. */
      if(pick.where === "board") n = payLeave(n, pick.card, seat);
      eligible.delete(String(pick.uid));
      bearers = live();
    }

    return {game: n, dealt: left, prevented};
  };

  /* A HIT WAITS FOR THE CHOICE OF WARD (J284, v9.39). The sheet carries the rest of the hit, as the arcane barrier's does
     (`arcaneHit`, below), and the op "warded" picks it up at the hero being hit. `kind`: "arcane", "plain" (Boom Grenade's
     4) or "self" (Bloodrot Pox's 2). A second hit that comes while the first still waits queues behind it (`waitsOnWard`):
     dealt at once it would spend the very wards the first is asking about. */
  const waitsOnWard = (n, seat) => asksWard && [n.prompt, ...(n.promptQ || [])].some(q => q && q.ward && (q.side || 0) === seat)
    && wardBearers(n.sides[seat] || {}).length > 0;
  const wardWait = (n, seat, src, ward, by, o) => {
    const spec = {tag: "pick", side: seat, src, by, ward, wayRider: (o && o.wayRider) || null};
    n.promptQ = o && o.first ? [spec, ...(n.promptQ || [])] : [...(n.promptQ || []), spec];
    return n;
  };
  /* direct damage to a hero, both ways round, once the preventions have had their say */
  const plainLands = (n, seat, w, dealt, by, srcName) => {
    const mut = () => seat === actorOf(n) ? actMut(n) : foeMut(n);
    if(w.kind !== "self")
      n = L(n, dealt > 0 ? `${srcName}: ${dealt} damage.` : `${srcName}: every point of it prevented.`);
    hear({k:"dmg", type:"plain", by, to:seat, src:srcName, amount:w.amount, prevented:w.amount - dealt, dealt});
    if(dealt > 0) mut().hp -= dealt;
    if(w.kind !== "self") return creditHeroDmg(n, by, dealt);
    if(dealt > 0){
      n = L(n, `${srcName}: ${dealt} damage — ${n.sides[seat].name} to ${n.sides[seat].hp}{h}.`);
      return winCheck(n);
    }
    return L(n, `${srcName}: every point of it prevented.`);
  };
  /* the way in for direct damage: prevented, asked about, or landed */
  const plainHit = (n, seat, v, srcName, kind) => {
    const amount = Math.max(0, v || 0), by = actorOf(n), hold = waitsOnWard(n, seat) && amount > 0;
    const pv = preventDamage(n, seat, amount, srcName, {ask: asksWard, picks: [], hold});
    if(pv.ask) return wardWait(pv.game, seat, srcName, {kind, amount, left: pv.ask.left, only: pv.ask.only, stopped: 0}, by);
    return plainLands(pv.game, seat, {kind, amount}, pv.dealt, by, srcName);
  };

  const arcaneHit = (n, seat, amount, srcName) => {
    const mut = () => seat === actorOf(n) ? actMut(n) : foeMut(n);
    const sd  = () => n.sides[seat];
    let left = Math.max(0, amount|0);
    if(left <= 0) return n;

    const shield = sd().arcShield || 0;
    if(shield > 0 && left > 0){
      const off = Math.min(shield, left); left -= off;
      hear({k:"stop", to:seat, src:null, pool:"arcShield", n:off});
      n = L(n, `${srcName}: arcane shield turns ${off} of it aside (it stands against every source).`);
    }
    const pool = sd().awd || 0;
    if(pool > 0 && left > 0){
      const off = Math.min(pool, left); left -= off;
      hear({k:"stop", to:seat, src:null, pool:"awd", n:off});
      mut().awd = pool - off;
      mut().awdTurn = Math.min(sd().awdTurn || 0, pool - off);   /* v5.28, as `wardTurn` */
      n = L(n, `${srcName}: arcane ward soaks ${off}${pool-off>0?` (${pool-off} left)`:" and is spent"}.`);
    }

    /* AND THEN THE GENERAL PREVENTION (v4.35). "Prevent the next N DAMAGE"
       and "if you would be dealt DAMAGE, destroy this to prevent N of it"
       are both printed without qualifying the type, and the pool draws
       that distinction ITSELF: Pyroglyphic Protection says "arcane damage"
       and feeds `arcShield`, while Cloud Cover, Toe the Line, Radiant
       Touch and every `Ward N` say damage and feed this. CR 6.4.10c
       (verbatim): "If the prevention damage type is not specified, the
       prevention applies to any and all damage types. If the prevention
       damage type is specified, the prevention only applies to that type of
       damage." The engine had
       half of it — the qualified half — so a Spectral Shield watched an
       arcane point go straight through.

       IT COMES AFTER THE TWO ARCANE-ONLY POOLS, because those can be spent
       on nothing else, and BEFORE the sheet, because that is where a hero
       pays RESOURCES and nobody should be asked to pay for damage a
       mandatory prevention has already stopped. Both are the same
       cheapest-first argument `ward-spend-order` records, and the CR gives
       the order to the controller. */
    if(left > 0){
      const pv = preventDamage(n, seat, left, srcName, {ask: asksWard, hold: waitsOnWard(n, seat)});
      n = pv.game; left = pv.dealt;
      if(pv.ask){
        n = wardWait(n, seat, srcName, {kind: "arcane", amount: Math.max(0, amount|0), left: pv.ask.left, only: pv.ask.only, stopped: 0}, 1-seat);
        n._dmgDeferred = (n._dmgDeferred || 0) + 1;
        hear({k:"wait", by:1-seat, to:seat, src:srcName, amount:Math.max(0, amount|0), left: pv.ask.left});
        return n;
      }
    }

    /* WHAT THE PRINTED IRON OFFERS. `avail` is what the threatened hero
       can actually reach — floating resources plus what their hand would
       pitch for, because pitching is on demand (RULING, 2026-08-01) and a
       hero being hit on someone else's turn has no other way to find an
       {r}. `buildPrompt` drops anything they cannot afford and returns
       null when there is nothing worth asking, so a hero with no iron
       never sees a sheet. */
    const soaks = P.arcaneSoaks(sd(), {links: P.linksControlled(n, seat)});
    if(left > 0 && soaks.length){
      /* NO `avail` ON THE SPEC — buildPrompt works it out from the live
         state when the sheet is actually raised. Three Runechants queue
         three of these off one attack and answering the first one pitches,
         so a figure frozen here is stale by the second sheet. It is only
         passed to the probe below, which asks "is there anything worth
         asking RIGHT NOW" before committing to defer the damage. */
      /* WHO DEALT IT rides on the spec, because the answer is given by the
         side being hit and `arcTaken` would otherwise credit the victim.
         A spec only carries fields `buildPrompt` knows about (the
         `arsStamp` lesson, v2.34), so it is passed through explicitly. */
      const spec = {tag:"soak", side:seat, src:srcName, amount:left, options:soaks, by:1-seat};
      if(buildPrompt(n, spec)){
        n.promptQ = [...(n.promptQ||[]), spec];
        /* COUNTED, because "…if damage is dealt THIS WAY" cannot be answered
           until the sheet is (v4.77): the late pass hands its conditions to
           this spec rather than judging a hit that has not landed. */
        n._dmgDeferred = (n._dmgDeferred || 0) + 1;
        hear({k:"wait", by:1-seat, to:seat, src:srcName, amount:Math.max(0, amount|0), left});
        return n;                    /* the damage rides out on the answer */
      }
    }
    hear({k:"dmg", type:"arcane", by:1-seat, to:seat, src:srcName, amount:Math.max(0, amount|0), prevented:Math.max(0, amount|0)-left, dealt:left});
    if(left > 0){
      mut().hp -= left;
      n = creditArc(n, 1 - seat, seat);
      n = creditHeroDmg(n, 1 - seat, left);
      /* THE TRACE FOR "…DEALT THIS WAY" (v3.62), recorded where the damage
         actually LANDS — so CR 7.5.5's "prevented is not dealt" governs it
         for free, exactly as `creditArc` above relies on the same guard.
         A hit turned entirely aside records nothing. */
      n._dmgWay = (n._dmgWay || 0) + left;
      n = L(n, `${srcName}: ${left} arcane damage.`);
    } else {
      /* PREVENTED IS NOT DEALT (CR 7.5.5, and RULING user 2026-08-22:
         Sigil of Suffering's own arcane satisfies its own condition "as
         long as it's not prevented"). No credit — see `creditArc`. */
      n = L(n, `${srcName}: every point of it prevented.`);
    }
    return n;
  };

  /* ARCANE DAMAGE TO AN ALLY (J35, tester 2026-12-05: "Frosting couldn't target the ally"). "Deal N arcane damage to any target"
     declares its target as it is played (CR 1.4.5); an ally is a legal one. The ally takes it as an attack aimed at it does (judge's
     `strike`, CR 1.4.5 branch): `game.damageAlly` (its life, its death, Watery Grave's face-down filing), the turn stamp on a new
     graveyard entry, the corpse's own text (`allyDeath`, not attacking), "you've dealt damage" and "you've dealt arcane damage" for
     the dealer. No hero prevention stands in front of it (a hero's ward, arcane barrier and arcane shield guard the hero), and it is
     not damage to a hero (`creditHeroDmg`, the fused "deals damage to a hero" gate: `_dmgWayAlly`). A target gone by resolution is
     an illegal target and the damage does nothing (CR 1.4.5). */
  const arcaneAlly = (n, tg, amount, srcName) => {
    const left = Math.max(0, amount|0);
    const sd = n.sides[tg.side] || {};
    const dying = (sd.board || []).find(b => b && b.uid === tg.uid);
    if(!dying) return L(n, `${srcName}: its target is no longer there — the arcane damage does nothing.`);
    if(left <= 0) return n;
    hear({k:"ally", type:"arcane", by:actorOf(n), to:tg.side, src:srcName, dealt:left});
    const out = G.damageAlly(n, tg.side, tg.uid, left, {ceases: c => P.ceasesToExist(c)});
    n = out.game;
    n = L(n, `${srcName}: ${left} arcane damage to ${dying.card.name}.`);
    (out.msgs || []).forEach(m => { n = L(n, m); });
    n = creditArc(n, actorOf(n), null);
    n = creditDmg(n, actorOf(n), left);
    n._dmgWay = (n._dmgWay || 0) + left;
    n._dmgWayAlly = true;
    if(out.killed){
      n.sides = n.sides.map((x, i) => i !== tg.side ? x : {...x, grave: (x.grave || []).map(c => c._gy == null ? {...c, _gy: n.turn} : c)});
      n = allyDeath(n, dying.card, tg.side, false).game;
    }
    return n;
  };

  /* ---- ONE EXIT, ONE PAYOUT (v4.29) ---------------------------------

     Every route that takes a card off the board and files it to a
     graveyard pays what the card printed about LEAVING. It takes the SEAT
     explicitly and borrows it, because "your next attack this turn gets
     +6{p}" belongs to the aura's CONTROLLER and `destroyFoeToken`
     destroys the other seat's — read from the ambient actor, the payout
     lands on whoever did the destroying, which is v3.46's `allyDeath`
     inversion one trigger over. Handed straight back, or every rule after
     it in the same resolution runs for the wrong hero.

     TWO ROUTES DELIBERATELY DO NOT CALL IT, and both are measured rather
     than assumed. The attack-trigger token POP (v3.22) destroys a token
     whose own trigger IS the payload, so paying `onLeave` as well would
     be `VALUE-DOUBLED` on the sweep's own terms; and `resolveInertia` /
     `thawFrost` remove tokens that print no such clause. Measured over
     797 records: exactly one token emits `onLeave` (Sigil of Fate) and
     NOTHING in the pool creates it, so no token an engine can make
     carries one. `test/leavearena.test.js` pins that partition, both
     sides, so a new removal route has to say which one it is. */
  /* ---- WHAT A DESTROYED PERMANENT PAYS, WHEREVER IT IS DESTROYED (v6.42) --
     "When this is destroyed, X" (`fx.onDestroy`) was read at v3.58 for the
     one card that printed it then — Phantasmal Haze, an attack destroyed by
     phantasm — and paid at that one site. The special Runechants print it
     on a PERMANENT that leaves three other ways: paid for usurp, its own
     attack-play trigger, and its start-of-turn schedule (`sweepArena`, which
     returns the ops for its caller). `fileDestroyed` puts each card where a
     destroyed card goes — its owner's graveyard, turn-stamped through `gy`,
     which drops a token (it ceases to exist) — and `payDestroyed` runs each
     card's own line as its CONTROLLER (`seat`, borrowed and handed back, the
     contract `payLeave` keeps below). The caller has already taken the
     entries off the board. */
  /* CLEARING (P5f): a destroyed card goes to its OWNER's graveyard (`home`), and a token is filed nowhere (`gy` drops
     it).
     CR 3.0.12 (verbatim): "To clear an object, move it from its current zone to its owner's graveyard." */
  const fileDestroyed = (s, entries, seat) => {
    const list = (entries || []).filter(b => b && b.card);
    if(!list.length) return s;
    const sides = s.sides.slice();
    for(const b of list){
      const home = (b.owner != null && b.owner !== seat) ? b.owner : seat;
      const filed = gy(s.turn, b.card).map(c => { const o = {...c}; delete o._owner; return o; });
      if(filed.length) sides[home] = {...sides[home], grave: [...filed, ...(sides[home].grave || [])]};
    }
    return {...s, sides};
  };
  const payDestroyed = (s, cards, seat) => {
    let n = s;
    for(const card of (cards || [])){
      const ops = (card && P.fxParse(card).onDestroy) || [];
      if(!ops.length) continue;
      const was = actorOf(n);
      n = {...n, actor: seat};
      n = L(n, card.name + " is destroyed — and it pays out.");
      n = runOps(n, ops, card.name);
      n = {...n, actor: was};
    }
    return n;
  };
  /* ---- SPECTRA: "WHEN THIS BECOMES THE TARGET OF AN ATTACK, DESTROY THIS" (v6.47) --
     CR 8.3.14b, verbatim: "When an object with Spectra becomes the target of an attack, a
     triggered-layer is put on the stack. When the triggered-layer resolves, the object with
     Spectra is destroyed. If there are not other legal attack-targets, the combat chain
     closes." The permanent on `seat`'s board leaves through `fileDestroyed` /
     `payDestroyed` like every destroyed permanent (its controller's "when this is
     destroyed" pays as that seat). The layer resolves AT ONCE, with no priority window of
     its own: a stated approximation (`tools/approx.js` "spectra-trigger-at-once"). An entry
     already gone (the held play re-entering) is a no-op. */
  const spectraStrike = (s, seat, uid, srcName) => {
    const b = ((s.sides[seat] || {}).board || []).find(x => x && x.uid === uid);
    if(!b || !b.card) return s;
    const sides = s.sides.slice();
    sides[seat] = {...sides[seat], board: (sides[seat].board || []).filter(x => x !== b)};
    let n = L({...s, sides}, `${b.card.name} has spectra — it is destroyed the moment ${srcName} targets it.`);
    n = fileDestroyed(n, [b], seat);
    return payDestroyed(n, [b.card], seat);
  };
  /* ---- AWAKEN (v6.47) — CR 8.5.43, verbatim: "Awaken is a discrete effect. To awaken a
     double-faced card, its back-face becomes its active face." 8.5.43a: "If a card is not a
     double-faced card, its back-face is already active, or its back-face can otherwise not be
     made active, the awaken effect fails." CR 9.1.3: "The properties of a flip-card are defined
     by its active face." So the permanent keeps its uid and its place on the board, and its
     card becomes the back face (`build.flipBackOf`); the front rides along as `_front`, which
     every filer puts back (CR 9.1.3b: off the arena "its front-face is active again").
     THE TYPE LINE IS DERIVED FROM THE STRUCTURED TYPES: upstream prints the FRONT's type line
     on the back record (Suraya's reads "Instant - Figment"), and the structured array wins
     (ruling 2026-08-02). "When this is awakened, …" (`fx.onAwaken`) is paid here. */
  const awaken = (s, seat, uid, srcName) => {
    const b = ((s.sides[seat] || {}).board || []).find(x => x && x.uid === uid);
    if(!b || !b.card || b.card._front) return L(s, `${srcName}: the awaken fails — that card has no face to turn.`);
    const back = BD.flipBackOf(db, b.card.name);
    const rec = back ? resolveEntry(db, {name: back.n, p: 0, code: null, q: 1}) : null;
    if(!rec || !rec.resolved) return L(s, `${srcName}: the awaken fails — ${b.card.name} is not double-faced.`);
    const ty = rec.ty || [];
    const card = Object.assign({}, rec, {uid: b.uid, tt: ty.join(" "), _front: b.card});
    const kind = ty.some(t => /^ally$/i.test(String(t))) ? "ally" : (P.fxParse(card).perm || "permanent");
    const was = actorOf(s);
    let n = {...s, actor: seat};
    actMut(n).board = (act(n).board || []).map(x => x && x.uid === uid
      ? Object.assign({}, x, {card, kind, spent: false, life: undefined}) : x);
    n = L(n, `${srcName}: ${b.card.name} awakens — it is ${card.name} now.`);
    const ops = P.fxParse(card).onAwaken || [];
    if(ops.length) n = runOps(n, ops, card.name);
    return {...n, actor: was};
  };
  const payLeave = (s, card, seat) => {
    const pay = leavePayout(card, (s.sides || [])[seat]);
    if(!pay.length) return s;
    const was = actorOf(s);
    let n = {...s, actor: seat};
    n = L(n, card.name + " leaves the arena — and it pays out.");
    n = runOps(n, pay, card.name);
    return {...n, actor: was};
  };

  /* ---- WHAT A CHARGE CREDITS, WHOEVER PUT THE CARD THERE (v4.64) ------
     One body for the two routes a card is charged: the additional COST
     (v4.33, settled in `execute`) and the EFFECT (Roaring Beam, a pick
     answered in `applyAnswer`). The zone move is each route's own — the
     cost moves the card itself, the pick's is `moveCards` — and everything
     that makes it a CHARGE rather than a card that merely reached the soul
     is here, so the two cannot disagree about it.

     THE FEED NAMES THE CARD (v2.83) — it left a hidden hand for a zone both
     players can read, so the charge is public.

     "WHEN THIS IS CHARGED TO YOUR SOUL" (v4.41) is `boostBanish`'s site one
     cost over (v3.56): the CHARGED card's own trigger. Banneret of
     Salvation is the pool's only record and it is Boltyn's, who decks three
     cards that print the charge — so the card and its enabler are in the
     same box, which is the sign v3.54 names that the loop was designed. IT
     IS THE CHARGED CARD'S TEXT, NOT THE PLAYED CARD'S: read off the card
     being PLAYED it would fire whenever Banneret pays for something else,
     which is the opposite card. IT FIRES PER CHARGED CARD, because two
     cards charged is two triggers. */
  /* CHARGE (P5g4): hand to soul, and only a CHARGE counts as charging: a pick into the soul without the `charge`
     flag ("put a card from your hand into your soul") or a card ascending (`_soulSelf`) never reaches here.
     Driven in test/cr8d.test.js.
     CR 8.5.29 (verbatim): "Charge is a discrete effect. To charge a card, move it from the player's hand to their
        hero's soul."
     CR 8.5.29a (verbatim): "The player that controls the effect is considered to have charged a card, and the
        card put into their soul is considered to be charged."
     CR 8.5.29b (verbatim): "Moving a card to a hero's soul from a rule or effect other than charge is not
        considered charging." */
  const creditCharge = (s, picked) => {
    let n = s;
    actMut(n).hist = {...act(n).hist, charged:(act(n).hist.charged||0)+1};
    n = L(n, `${sv(act(n), "charge")} ${picked.name} into ${sp(act(n))} soul (Charge).`);
    const _cs = fxParse(picked).chargeSoul;
    if(_cs && _cs.length) n = runOps(n, _cs, picked.name);
    return n;
  };
  /* `srcCard` IS OPT-IN (v4.63), and only `execute` passes it: it is the
     card RESOLVING, which is what a "this" in its own payload names. Every
     other caller — a prompt's rider, a leave payout, an attack's ops riding
     to resolution — passes nothing, and an op that needs it refuses with a
     feed line rather than guessing which permanent was meant. */
  const runOps = (s, ops, srcName, srcCard) => {
    let n = {...s};
    /* A CHOSEN DISCARD HALTS THE LIST (v4.81). When the discarder has a real
       choice the discard becomes a sheet, and everything printed AFTER it
       ("…then draw a card") rides on that sheet as its continuation, so it
       cannot run before the card it follows has been chosen. */
    let _halt = false;
    /* ONE OP (v7.97, ALPHA P2): the body of the old loop, so the witness's tap can hear the state before AND after it
       (an early `return` below only ends this op). The tap only listens: it reads `n`, never writes it. */
    const _one = (op, _oi)=>{
      const [k,v] = op;
      /* DRAW (P5g3): the top card, to the hand; past an empty deck it fails, and no one loses. Driven in test/cr8c.test.js.
         CR 8.5.6 (verbatim): "Draw is a discrete effect. To draw a card, move the top card of the deck to the
            player's hand."
         CR 8.5.6b (verbatim): "If a player tries to draw a card when there are no cards in their deck, the draw
            effect fails." */
      if(k==="draw"){ const take=act(n).deck.slice(0,v); actMut(n).hand=[...act(n).hand,...take]; actMut(n).deck=act(n).deck.slice(v); if(take.length) n=L(n,`Drew ${take.length}.`); }
      /* AT RANDOM, AND SEEDED. Two peers and a replay must discard the SAME
         card, so this consumes the seeded stream and stores it back — the
         one rule rng.js states outright. `_discWay` records what this
         resolution discarded, which is what "discarded this way" reads;
         `gyDisc` stamps the graveyard copy so "discarded this TURN" can
         tell a discard from a card that was merely played. */
      /* EVERY HAND TAKE BELOW READS `parser.handFree` (Alpha M6, the sweep of J22/J27): a declared defender is on the
         combat chain (CR 7.3.2d), not in the hand, so no discard, banish, deck-top put or random pull may reach it —
         `invariants.js`'s DECLARED-NOT-IN-HAND names one that does. Cards leave `hand` by identity, never by index. */
      else if(k==="discardRandom"){
        const taken=[];
        for(let i=0;i<Math.max(1,v);i++){
          const h=P.handFree(act(n));
          if(!h.length) break;
          const r=rngInt(n.rng, h.length); n.rng=r.rng;
          const lost=h[r.v];
          taken.push(lost);
          actMut(n).hand = act(n).hand.filter(c=>c!==lost);
        }
        if(!taken.length){ n=L(n,`${srcName}: ${sp(act(n))} hand is empty — nothing to discard.`); return; }
        /* A TRIGGER THAT WORKS OUTSIDE THE ARENA (P5d): Reincarnate's condition can only be met in a hand
           (test/kayo.test.js).
           CR 1.7.4i (verbatim): "A triggered-static ability with a triggered condition where its source's origin is
           outside the arena, or a triggered condition which can typically only be met when its source is outside the
           arena, is functional when that condition is met." */
        /* Reincarnate prints "When this is discarded at random, put it on
           the bottom of its owner's deck" — it IS discarded (so it still
           answers "discarded this way"), it just never lands in the
           graveyard. */
        const bottom=taken.filter(c=>fxParse(c).bottomOnDiscard);
        const toGrave=taken.filter(c=>!fxParse(c).bottomOnDiscard);
        if(toGrave.length) actMut(n).grave=[...gyDisc(n.turn,...toGrave),...act(n).grave];
        if(bottom.length){
          /* named in public on its way down: it lands KNOWN (`_kb`), as a pitched card does (the lean carry
             drill, viserai v kayo: unmarked, the foe's copy never learned it was a 6{p} card) */
          actMut(n).deck=[...act(n).deck,...bottom.map(c=>G.markKnown(c,"_kb"))];
          n=L(n,`${bottom.map(c=>c.name).join(", ")} was discarded at random — it goes to the bottom of the deck instead.`);
        }
        n._discWay=[...(n._discWay||[]),...taken];
        n=L(n,`${srcName}: discarded ${taken.map(c=>c.name+" ("+zonePow(c,bAct(n))+"{p})").join(", ")} at random.`);
        n = afterDiscard(n, taken, {random:true});
      }
      /* "TARGET HERO … UNLESS THEY PAY {r}{r}{r}" (v2.75) — the printed
         escape hatch, offered to the hero who has to live with it.

         Queued, never inline: the card has to finish resolving before
         anybody is asked, the same rule every other prompt here follows.
         Addressed to `1-actorOf(n)` so it is the TARGET's call — that is
         what "target hero may pay" says, and it is why `prompts.js`
         addresses specs to a side at all (Cold Snap's ruling is the
         original example).

         `ops` is empty and `elseOps` carries the payload: paying is what
         AVOIDS the consequence. The payload is actor-relative to the asked
         side, because promptConfirm resolves a sheet at the actor of the
         side it was addressed to. */
      /* THE PLAYER THE EFFECT INSTRUCTS CHOOSES (P5d2): "unless they pay" instructs the other hero, so the sheet is
         theirs (`side: 1-actorOf(n)`), never the caster's. Driven in test/paytoll.test.js.
         CR 1.8.3a (verbatim): "When an optional effect would be generated, or would apply to objects or the game, the
            player instructed by the effect chooses whether or not to generate or apply the effect." */
      /* PAY (P5g4): the asked hero may refuse, and then the payload lands. Driven in test/paytoll.test.js.
         CR 8.5.31 (verbatim): "Pay is a discrete effect. To pay an asset-cost, the player spends assets of the
            specified type and amount."
         CR 8.5.31a (verbatim): "Pay effects are optional and the affected player can refuse to pay the asset-cost." */
      else if(k==="payOr"){
        n.promptQ = [...(n.promptQ||[]), {
          tag:"pay", side:1-actorOf(n), src:srcName, cost:v,
          ops:[], elseOps: op[2] || [],
          title:`Pay ${v} to stop ${srcName}?`,
          hint:"Unless it is paid, the effect printed on the card happens."}];
      }
      /* The mirror of `foeDiscard`, for a payload resolving at the asked
         side's own actor. With a real choice the discarder is ASKED (v4.81,
         below); only a hand no bigger than the discard takes it all here. */
      else if(k==="selfDiscard" && P.handFree(act(n)).length > Math.max(1,v)){
        /* THE DISCARDER CHOOSES (v4.81). "Discard a card" prints no
           randomness, so WHICH card is the player's decision — and for three
           of this op's claimants the choice is the whole card: Portside
           Exchange mints a Gold only if the discard was YELLOW, Jittery
           Bones and Washed Up Wave pay out only if it has WATERY GRAVE, and
           Gravy Bones' own ability is how he gets an ally into the
           graveyard to replay. The engine used to take the back of the
           hand. With nothing to decide (a hand no bigger than the discard)
           the body below still runs at once. */
        n = queueDiscard(n, actorOf(n), Math.max(1,v), srcName, ops.slice(_oi + 1), true);
        _halt = true;
      }
      else if(k==="selfDiscard"){
        const take = P.handFree(act(n)).slice(-Math.max(1,v));
        if(!take.length) n = L(n, `${srcName}: ${sp(act(n))} hand is already empty.`);
        else {
          actMut(n).hand = act(n).hand.filter(c => take.indexOf(c) < 0);
          actMut(n).grave = [...gyDisc(n.turn, ...take), ...act(n).grave];
          /* THE EXISTING TRACE, NOT A SECOND ONE. `_discWay` has recorded
             "what this resolution discarded" since `discard6way` was
             built, and it is cleared per resolution in `execute` for
             exactly the reason this needs. Written first as a private
             `_thisWay`, this was two records of one fact — the no-mirror
             rule broken inside one file, and the very "check whether it
             already exists" lesson this week keeps paying for.

             It also closes a gap the comment on `creditDiscard` names:
             "every discard path should call this. Today that is
             `discardRandom`" — `selfDiscard` was not wired, so a 6+ power
             card discarded by one could never satisfy `discard6way`. */
          n._discWay = [...(n._discWay||[]), ...take];
          /* AND WHAT THE COST CONSUMED (v3.90) — the same cards, a
             different question. "That card" names whichever branch of a
             modal cost was taken, and only one of the two branches is a
             discard. */
          n._costWay = [...(n._costWay||[]), ...take];
          /* THE VERB AGREES WITH THE NAME THE LINE JUST USED (v3.88's
             rule, and this line predates it): seat 0's name is literally
             "You", so an unconditional "discards" reads "You discards".

             THE TEST IS HOISTED OUT OF THE TEMPLATE on purpose — the
             second-person ledger in `judge.test.js` scans string and
             template literals, so a `/^you$/` inside the backticks counts
             as a second-person feed line. Reword rather than weaken the
             scan; same discipline as `html-balance.test.js`'s
             pre-neutralize list. */
          const _dv = isSecondPerson(act(n).name) ? "discard" : "discards";
          n = L(n, `${srcName}: ${act(n).name} ${_dv} ${take.map(c=>c.name).join(", ")} — ${act(n).hand.length} left in hand.`);
          /* AND THE SHARED DISCARD EVENT, which v3.61 left behind (v3.70).
             That version wired this op into `_discWay` and quoted the gap
             it was closing — "every discard path should call this" — while
             `afterDiscard`, the body that mints Kayo's Might, kept its
             three older call sites and not this one. HALF A GAP CLOSED
             READS EXACTLY LIKE A WHOLE ONE.

             `{random:false}` is the whole of the distinction the body
             already draws: Beaten Trackers prints "whenever you discard a
             RANDOM card" and is gated on it, while Kayo's clause 3 fires
             on any discard at all. Reading the two as one event would hand
             out a free action point every time a cost was paid by choice.

             LATENT, AND MEASURED BEFORE WIRING IT: exactly one pool card
             emits `selfDiscard` (Portside Exchange, in Gravy Bones' deck),
             so no hero holds both it and a 6-power discard payoff today.
             The route exists all the same, and the next card that prints a
             non-random discard would have gone quietly uncredited. */
          n = afterDiscard(n, take, {random: false});
        }
      }
      /* ---- THE CRUSH PAYLOADS (v3.16) ---------------------------------
         Each is the printed rider of ONE card, and until now all twelve
         crush cards ran Boulder Drop's. `foeHandToDeck` IS Boulder Drop's,
         moved out of the trigger so the generic path serves it too — one
         reader, no card named at the trigger site. */
      /* ARMED AGAINST THEIR NEXT TURN (v3.29). A crush rider that reaches
         forward has nowhere else to live: `hist` is the natural home for
         a per-turn fact and is CLEARED for the incoming seat at CR 4.4.4,
         which is the exact moment this has to survive.

         `ready:false` — it does nothing until `armNextTurn` turns it on at
         the start of that side's turn. Without that an effect created on
         their turn would fire immediately, which is a turn early. */
      else if(k==="foeNextTurn"){
        foeMut(n).nextTurn = [...(foe(n).nextTurn||[]), {kind:v, amt:op[2]||0, ready:false}]; hear({k:"curse", to:1-actorOf(n), src:srcName, kind:v});
        /* A HALVING IS LIVE THE MOMENT IT IS PUSHED (v4.73) — "UNTIL the
           end of their next turn" includes the rest of this one, so the
           entry schedules only the END. Every other kind waits, armed. */
        if(v === "halveBase"){
          const fs = foeMut(n);
          Object.assign(fs, restampHalving(fs));
          n = L(n, `${srcName}: the base power and defence of ${sp(foe(n))} attack action cards are halved, rounded up, until the end of their next turn.`);
        } else
          n = L(n, `${srcName}: ${sv(foe(n), "feel")} it next turn.`);
      }
      /* "THEY PUT A CARD FROM THEIR HAND ON TOP OF THEIR DECK" IS THEIR CHOICE (Alpha M6, the sweep of J28).
         Boulder Drop's crush prints no randomness, so WHICH card is the victim's decision — this took the back
         of the hand, the approximation the hardcoded trigger carried since v3.16 and said so. A hand holding
         more than one card asks the PUTTING seat with the pick `foeBanish` opens (v7.33), aimed at the top of
         their deck (`moveCards` asks `deckTopTo`, so Topsy Turvy still sends it under, and a hand-to-deck move
         names no card). One card is no choice and keeps the immediate path below. */
      else if(k==="foeHandToDeck" && P.handFree(foe(n)).length > 1){
        n = {...n, promptQ: [...(n.promptQ || []), {
          tag: "pick", side: 1 - actorOf(n), src: srcName, zone: "hand", to: "deckTop", min: 1, max: 1,
          title: "Put a card from hand on top of the deck",
          hint: "The choice is yours. It is the next card drawn."}]};
        n = L(n, `${sv(foe(n), "choose")} a card to put back on top of the deck for ${srcName}.`);
      }
      /* PUT ON TOP (P5g3): on an empty deck it is the top. Driven in test/cr8c.test.js.
         CR 8.5.15 (verbatim): "Put/Return is a discrete effect. To put/return an object into/to a zone, move it from
            its current zone to the specified zone."
         CR 8.5.15a (verbatim): "If a card would be put on top of a deck and there no other cards in the deck, it
            would be considered to be put on top of the deck and not on the bottom. The same applies if a card would
            be put on the bottom of the deck - it is not considered to be put on the top." */
      else if(k==="foeHandToDeck"){
        const _fh = P.handFree(foe(n));
        if(!_fh.length){ n = L(n, `${srcName}: ${sp(foe(n))} hand is empty.`); return; }
        const top = _fh[_fh.length-1];
        foeMut(n).hand = foe(n).hand.filter(c => c !== top);
        /* A DECK-TOP PUT ASKS `deckTopTo` (v4.65) — Topsy Turvy. */
        if(P.deckTopTo(n) === "deckBottom"){
          foeMut(n).deck = [...foe(n).deck, top];
          n = L(n, `${srcName}: a card is forced from ${sp(foe(n))} hand — and nothing may be put on top of a deck this turn, so it goes to the bottom.`);
        } else {
          foeMut(n).deck = [top, ...foe(n).deck];
          /* NOT NAMED (v5.32): nothing reveals it, and both seats read this. */
          n = L(n, `${srcName}: a card is forced from ${sp(foe(n))} hand back on top of their deck.`);
        }
      }
      else if(k==="foeGearDef"){
        /* A -1{d} COUNTER SITS ON THE PIECE, so it travels between turns
           and every later block reads it. `curDef` is the live value the
           block path already uses; a piece at 0 stays in play. */
        const live = (foe(n).gear||[]).filter(g => g && !g.destroyed && (g.curDef != null ? g.curDef : g.def) > 0);
        if(!live.length){ n = L(n, `${srcName}: ${foe(n).name} has no equipment left to weaken.`); return; }
        const worst = live.slice().sort((a,b) => ((b.curDef!=null?b.curDef:b.def)||0) - ((a.curDef!=null?a.curDef:a.def)||0))[0];
        /* A COUNTER MODIFIES, AND ZERO IS THE FLOOR (P5e): the -1{d} counter lands on `curDef`, `def` stays printed,
           and no defense goes below 0. Driven in test/cr2a.test.js.
           CR 2.0.3c (verbatim): "A numeric property cannot have a negative base or modified value. If one or more
              effects would set or reduce the base or modified value of a numeric property to be less than zero,
              instead they set or reduce it to zero."
           CR 2.0.3d (verbatim): "A +1 or -1 property-related counter on an object, modifies the value of the property
              but does not change the base value." */
        foeMut(n).gear = foe(n).gear.map(g => g && g.uid === worst.uid
          ? {...g, curDef: Math.max(0, ((g.curDef!=null?g.curDef:g.def)||0) + v)} : g);
        n = L(n, `${srcName}: ${worst.name} takes a ${v}{d} counter.`);
      }
      /* THE PRINTED SUBJECT, WHERE THE CARD NAMES ONE (v4.62). Wreck Havoc
         destroys "a DEFENSE REACTION in their arsenal" and this op destroys
         whatever is there, so the restriction has to be enforced HERE — the
         parser cannot see which card the arsenal holds at resolution. The key
         comes off `ARS_DESTROY_TYPES`, a closed vocabulary, and a key this
         body does not know REFUSES rather than falling through: `reduce` is
         fed by JSON off a wire (v2.04), and falling through would destroy any
         card at all, which is the unrestricted reading the parser is anchored
         to avoid (v3.53's sev-3, one zone over).

         `isDR` IS THE PRINTED TYPE, off the structured array — "Reaction"
         contains "action" (v2.44), so a `tt` scan claims a Defense Reaction's
         own type line for an Action. And a subject the card does NOT name is
         `op[2] == null`, which keeps every existing caller unrestricted. */
      else if(k==="foeArsDestroy"){
        if(!foe(n).arsenal){ n = L(n, `${srcName}: ${sp(foe(n))} arsenal is empty.`); return; }
        if(op[2] != null){
          const want = {dr: isDR}[op[2]];
          if(!want){ n = L(n, `${srcName}: the printed restriction cannot be read — nothing is destroyed.`); return; }
          if(!want(foe(n).arsenal)){
            n = L(n, `${srcName}: ${foe(n).arsenal.name} is not what the card names — it survives.`);
            return;
          }
        }
        const a = foe(n).arsenal;
        foeMut(n).arsenal = null;
        foeMut(n).grave = [...gy(n.turn, a), ...foe(n).grave];
        /* THE SAME TRACE (v3.95) — Loot the Arsenal prints "destroy a card
           in their arsenal. IF YOU DO, create a Gold token", and an empty
           arsenal destroys nothing. "You do" and "they do" name the same
           event from the two ends of it; the reader accepts both. */
        n._tookWay = [...(n._tookWay||[]), a];
        n = L(n, `${srcName}: ${a.name} is destroyed in ${sp(foe(n))} arsenal.`);
      }
      /* ---- TURNING THE OTHER SEAT'S ARSENAL CARD FACE UP (v4.62) ------
         Wreck Havoc's first half. It needed NO new machinery (v3.58, v3.73):
         `faceUpArsenal` has turned whatever is in the arsenal, fired its
         triggers and written the feed line since v3.71, and v3.72 taught it
         that TURNING IS NOT PUTTING — `from: "arsenal"` is the turn, so a
         put-only trigger sits it out and only Spire Sniping's "put OR TURNED"
         can fire.

         THE ACTOR IS BORROWED, NOT A SEAT PARAMETER, and that is the whole
         reason the body needs no change: it reads `act(n).arsenal`, writes
         through `actMut`, and runs each `arsenalUp` op through `runOps` at
         the AMBIENT actor — and every one of those belongs to the card's
         CONTROLLER rather than to whoever turned it. A seat argument would
         fix the first two and leave the third firing the opponent's trigger
         for the attacker (v3.46's `allyDeath` inversion). Handed straight
         back, or every rule after this in the same resolution runs for the
         wrong hero.

         THE ALREADY-UP CASE SAYS SO. `faceUpArsenal` returns early and
         silently on a card that is already face up — right for its own
         callers, and in a training sim a line of play that quietly does
         nothing is the lesson lost (v3.60, v4.46), so it is named here.
         Azalea's arrows can leave one face up, so this is reachable. */
      else if(k==="foeArsUp"){
        const cur = foe(n).arsenal;
        if(!cur){ n = L(n, `${srcName}: ${sp(foe(n))} arsenal is empty — nothing to turn.`); return; }
        if(cur._faceUp){ n = L(n, `${srcName}: ${cur.name} is already face up in ${sp(foe(n))} arsenal.`); return; }
        const was = actorOf(n);
        n = {...n, actor: 1 - was};
        n = faceUpArsenal(n, [], srcName, "arsenal");
        n = {...n, actor: was};
      }
      /* BANISHING FROM THE OPPONENT'S ARSENAL (v3.96) — the twin of
         `foeArsDestroy` two lines up, and the distinction is REAL: a
         DESTROYED card reaches the graveyard, where the two `retrieve`
         cards and every "from your graveyard" reader can still find it;
         a BANISHED one is out of the game. Filing a banish in the
         graveyard hands back a card the text removed from play, which is
         the same mistake `sweepGear` had to be told about (v3.79).

         IT FEEDS `_tookWay` (v3.95), for its reason: an empty arsenal
         takes nothing, and a rider gated on "if you do" must be able to
         tell. No pool card pairs this op with such a rider today; the
         trace is recorded where the fact becomes true regardless, because
         a trace bolted on later is a trace the next reader re-derives. */
      else if(k==="foeArsBanish"){
        if(!foe(n).arsenal){ n = L(n, `${srcName}: ${sp(foe(n))} arsenal is empty.`); return; }
        const a = foe(n).arsenal;
        foeMut(n).arsenal = null;
        foeMut(n).banish = [a, ...foe(n).banish];
        n._tookWay = [...(n._tookWay||[]), a];
        n = L(n, `${srcName}: ${a.name} is banished out of ${sp(foe(n))} arsenal — not the graveyard, so nothing fetches it back.`);
      }
      /* DESTROYING THE TOP OF THE OPPONENT'S DECK (v3.96) — the foe twin
         of `deckDestroy` (v3.90), and a different op rather than a flag on
         one: whose deck is milled is the whole of what Goon Tactics'
         rider says, and an op that took a side as a parameter would let a
         card's text choose. Same reason `revPitch` and `revColorPitch`
         stay apart. */
      /* DESTROY (P5g3): to the owner's graveyard, filed with `gy`, so it is no discard. Driven in test/cr8c.test.js.
         CR 8.5.4 (verbatim): "Destroy is a discrete effect. To destroy an object, put it into its owner's graveyard."
         CR 8.5.5a (verbatim): "Putting an object into the graveyard because of a rule or effect other than discard is
            not considered discarding that object." */
      else if(k==="foeDeckDestroy"){
        const take = foe(n).deck.slice(0, Math.max(1, v));
        if(!take.length){ n = L(n, `${srcName}: ${foe(n).name} has no deck left to destroy from.`); return; }
        foeMut(n).deck = foe(n).deck.slice(take.length);
        foeMut(n).grave = [...gy(n.turn, ...take), ...foe(n).grave];
        n._tookWay = [...(n._tookWay||[]), ...take];
        n = L(n, `${srcName}: ${take.map(c=>c.name).join(", ")} destroyed off the top of ${sp(foe(n))} deck.`);
      }
      else if(k==="foeArsBottom"){
        if(!foe(n).arsenal){ n = L(n, `${srcName}: ${sp(foe(n))} arsenal is empty.`); return; }
        const a = foe(n).arsenal;
        foeMut(n).arsenal = null;
        foeMut(n).deck = [...foe(n).deck, a];
        /* a face-down arsenal card stays hidden on its way to the deck (HIDDEN-HANDS.md; v8.18, the feed-leak drill
           caught Disable's crush naming it): the twin of the own-arsenal line below */
        n = L(n, `${srcName}: ${a._faceUp ? a.name : "the face-down arsenal card"} goes to the bottom of ${sp(foe(n))} deck.`);
      }
      /* ---- AZALEA'S ARSENAL CYCLE (v3.71) ---------------------------
         "Put a card from your arsenal on the bottom of your deck. If you
         do, put the top card of your deck face-up into your arsenal. If
         it's an arrow, it gets dominate until end of turn."

         ONE OP FOR THREE SENTENCES, because two of them reach across the
         clause split: "if you DO" is conditional on the first actually
         happening, and "IT" is the card the second put. Three independent
         ops would need `runOps` to thread "did the last one fire" and
         "which card was it" between them, which is state no op carries.

         "IF YOU DO" IS LOAD-BEARING. With an empty arsenal nothing is put
         on the bottom, so nothing comes off the deck — the ability does
         NOTHING, and the player is told so rather than handed a free
         face-up card. Reading the second sentence unconditionally would
         make her hero strictly better than printed on the one board state
         where the cost cannot be paid. */
      else if(k==="arsCycle"){
        const grant = v || null;
        const out = act(n).arsenal;
        if(!out){ n = L(n, `${srcName}: the arsenal is empty — nothing to cycle.`); return; }
        actMut(n).arsenal = null;
        actMut(n).deck = [...act(n).deck, out];
        /* THE SEAT IS NAMED BY THE COLON, NOT BY A POSSESSIVE (v2.83's
           rule, and the reason heave's own note gives). `act(n).name` is
           literally "You" on the trainer, so "${act(n).name}'s deck"
           reads "You's deck" there and a hero name at the table — one
           string that is wrong on exactly one of the two boards. Three
           older sites in this file still say it; recorded in HANDOFF.md
           rather than swept in on a card change. */
        /* A FACE-DOWN CARD IS NOT NAMED (v5.32): the feed is read by both
           seats, and only a card turned face up is public (QUEUE v3 S2). */
        n = L(n, `${act(n).name}: ${srcName} — ${out._faceUp ? out.name : "the face-down arsenal card"} goes to the bottom of the deck.`);
        if(!act(n).deck.length){ n = L(n, `${srcName}: the deck is empty — nothing comes back.`); return; }
        const top = act(n).deck[0];
        actMut(n).deck = act(n).deck.slice(1);
        actMut(n).arsenal = top;
        /* THE SHARED BODY (v3.71) — an arrow's own "when this is put
           face-up into your arsenal" trigger fires here exactly as it does
           on a pick from hand, because there is one body and not two. */
        n = faceUpArsenal(n, [], srcName, "deck");
        n = applyArsGrant(n, grant, srcName);
      }
      /* ---- BRAVO'S TURN-UP (v3.72) ----------------------------------
         "Turn a face-down card in your arsenal face-up. If it has crush,
          it gets +2{p} and dominate this turn."

         THE SECOND CONSUMER OF THE FACE-UP MACHINERY, and it needed no
         new machinery at all: `faceUpArsenal` already turns whatever is
         there and fires its triggers, and `applyArsGrant` already stamps
         a conditional bonus onto it. What is new is the EVENT.

         TURNING IS NOT PUTTING, and the pool prints the difference: Spire
         Sniping alone says "put OR TURNED face up", every other arsenal
         trigger says "put". So the source zone is `"arsenal"` and
         `faceUpArsenal` skips a put-only trigger. Measured before it was
         carried: no deck holds both a turn-up and a put-only trigger
         (Bravo is Guardian, the arrows are Ranger), so it is LATENT — but
         it is a printed distinction, and a reader that ignores one is
         reading the card wrong whether or not anything notices today. */
      /* TURN (P5g4): a face-down arsenal card becomes public; one already face-up fails. Driven in test/cr8d.test.js.
         CR 8.5.24 (verbatim): "Turn is a discrete effect. To turn a card face-up or face-down, that card becomes
            public (face-up) or private (face-down) respectively."
         CR 8.5.24a (verbatim): "If the card already has the specified visibility, the turn effect fails." */
      else if(k==="arsTurn"){
        const cur = act(n).arsenal;
        if(!cur){ n = L(n, `${srcName}: the arsenal is empty — nothing to turn.`); return; }
        if(cur._faceUp){ n = L(n, `${srcName}: ${cur.name} is already face up.`); return; }
        n = faceUpArsenal(n, [], srcName, "arsenal");
        n = applyArsGrant(n, v || null, srcName);
      }
      else if(k==="allArsBottom"){
        /* ALL arsenals — the caster's too. Fault Line prints "all cards in
           all arsenals", and reading it as the opponent's alone would make
           it strictly better than printed. */
        let moved = 0;
        for(const i of [0,1]){
          const sd = n.sides[i]; if(!sd || !sd.arsenal) continue;
          const a = sd.arsenal; moved++;
          n = {...n, sides: n.sides.map((x,ix) => ix!==i ? x : {...x, arsenal:null, deck:[...x.deck, a]})};
        }
        n = L(n, moved ? `${srcName}: ${moved} arsenal card${moved>1?"s go":" goes"} to the bottom of the deck.`
                       : `${srcName}: every arsenal is already empty.`);
      }
      else if(k==="destroyFoeToken"){
        const want = norm(String(v||""));
        const hit = (foe(n).board||[]).find(b => b && b.card && norm(b.card.name) === want);
        if(!hit){ n = L(n, `${srcName}: ${sv(foe(n), "control")} no ${v}.`); return; }
        foeMut(n).board = foe(n).board.filter(b => b !== hit);
        foeMut(n).grave = [...gy(n.turn, hit.card), ...foe(n).grave];
        n = L(n, `${srcName}: ${hit.card.name} is destroyed.`);
        n = payLeave(n, hit.card, 1 - actorOf(n));
      }
      else if(k==="foeDiscard" && P.handFree(foe(n)).length > Math.max(1,v)){
        /* "THEY DISCARD A CARD" IS THEIR CHOICE (v4.81) — the sheet is
           addressed to the OPPONENT, and what the card prints after it (Loot
           the Hold's "if they do, create a Gold token") rides on it and runs
           back at this seat. */
        n = queueDiscard(n, 1 - actorOf(n), Math.max(1,v), srcName, ops.slice(_oi + 1), false);
        _halt = true;
      }
      /* DISCARD (P5g3): hand to its owner's graveyard, stamped `_disc`; an empty hand fails. Driven in test/cr8c.test.js.
         CR 8.5.5 (verbatim): "Discard is a discrete effect. To discard a card from a player's hand, put it from the
            player's hand into their graveyard."
         CR 8.5.5b (verbatim): "If a player tries to discard a card when there are no cards in their hand, the discard
            effect fails." */
      else if(k==="foeDiscard"){
        const take = P.handFree(foe(n)).slice(-Math.max(1,v));
        if(!take.length) n = L(n, `${srcName}: ${sp(foe(n))} hand is already empty.`);
        else {
          foeMut(n).hand = foe(n).hand.filter(c => take.indexOf(c) < 0);
          /* A NEW PATH INTO A GRAVEYARD MUST STAMP THE TURN (v4.81 — this
             one never did). `gyDisc` is what answers "…discarded this turn",
             and a card the opponent made you discard is still a card you
             discarded. */
          foeMut(n).grave = [...gyDisc(n.turn, ...take), ...foe(n).grave];
          /* WHAT THIS RESOLUTION TOOK FROM THE OPPONENT (v3.95), beside
             `_discWay` ("what this resolution discarded", which is the
             ACTOR's own) and `_dmgWay`. Loot the Hold prints "they discard
             a card. IF THEY DO, create a Gold token" — an empty hand takes
             nothing, and the rider is the whole difference. Recorded where
             the fact becomes true (v3.62), so an empty zone records
             nothing without the guard being restated. */
          n._tookWay = [...(n._tookWay||[]), ...take];
          n = L(n, `${srcName}: ${sv(foe(n), "discard")} ${take.map(c=>c.name).join(", ")} — ${foe(n).hand.length} left in hand.`);
        }
      }
      /* THE DEFENDER'S ESCAPE HATCH (Strongest Survive). "…unless they
         reveal a card from their hand with {p} greater than the damage
         dealt this way."

         Three things this has to get right:
           - "the damage DEALT" is what actually landed, after blocks
             (`lastDmg`), not the attack's printed power. A 7-power swing
             stopped to 3 is beaten by a 4.
           - the revealed card is read with the DEFENDER'S OWN build, so in
             a Kayo mirror their clause 2 lifts their hand exactly as yours
             lifts yours. That is what `bFoe` is for.
           - RULING (user, 2026-08-08): the dummy reveals whenever it
             legally can, so the card plays at full printed strength
             against you rather than being quietly better than printed.
         Revealing is free and public — nothing leaves their hand. */
      else if(k==="foeDiscardUnlessReveal"){
        const dmg = n.lastDmg || 0;
        const esc = P.handFree(foe(n)).find(c => zonePow(c, bFoe(n)) > dmg);
        if(esc){
          /* the revealed card stays in the hand, KNOWN to both (`_kh`,
             engine/view.js — HIDDEN HANDS: a reveal is public) */
          foeMut(n).hand = foe(n).hand.map(c => c === esc ? G.markKnown(c, "_kh") : c);
          n = L(n, `${srcName}: ${sv(foe(n), "reveal")} ${esc.name} (${zonePow(esc, bFoe(n))}{p}, more than the ${dmg} dealt) — no discard.`);
          return;
        }
        /* "THEY DISCARD A CARD" IS STILL THEIR CHOICE when the escape fails (v7.33, J28's family): the
           text does not say at random, so a hand with more cards than the discard asks gets the sheet
           `foeDiscard` opens (v4.81). A hand of exactly that many has nothing to choose. */
        if(P.handFree(foe(n)).length > Math.max(1,v)){
          n = L(n, `${srcName}: nothing in ${sp(foe(n))} hand beats the ${dmg} dealt.`);
          n = queueDiscard(n, 1 - actorOf(n), Math.max(1,v), srcName, ops.slice(_oi + 1), false);
          _halt = true;
          return;
        }
        const take = P.handFree(foe(n)).slice(-Math.max(1,v));
        if(!take.length){ n = L(n, `${srcName}: ${sp(foe(n))} hand is already empty.`); return; }
        foeMut(n).hand = foe(n).hand.filter(c => take.indexOf(c) < 0);
        foeMut(n).grave = [...gyDisc(n.turn, ...take), ...foe(n).grave];
        n = L(n, `${srcName}: nothing in ${sp(foe(n))} hand beats the ${dmg} dealt — discards ${take.map(c=>c.name).join(", ")}.`);
      }
      /* "THEY BANISH A CARD FROM THEIR HAND" IS THE VICTIM'S CHOICE (v7.33, J28: Mark of the Black Widow
         banished the tester's last card with no sheet). The text does not say at random — no foe-side hand
         banish or discard in the pool does — so a hand holding more than the count asks the BANISHING seat,
         the same shape as `foeDiscard`'s sheet; a hand of exactly that many has nothing to choose. */
      else if(k==="foeBanish" && P.handFree(foe(n)).length > Math.max(1,v)){
        const want = Math.max(1,v);
        n = {...n, promptQ: [...(n.promptQ || []), {
          tag: "pick", side: 1 - actorOf(n), src: srcName, zone: "hand", to: "banish", min: want, max: want,
          title: want === 1 ? "Banish a card from hand" : "Banish " + want + " cards from hand",
          hint: want === 1 ? "The choice is yours." : "The choice of cards is yours."}]};
        n = L(n, `${sv(foe(n), "choose")} ${want === 1 ? "a card" : want + " cards"} to banish for ${srcName}.`);
      }
      /* BANISH (P5g3): into the OWNER's banished zone. Driven in test/cr8c.test.js.
         CR 8.5.1 (verbatim): "Banish is a discrete effect. To banish an object, the instructed player moves the
            object to its owner's banished zone." */
      else if(k==="foeBanish"){
        const take = P.handFree(foe(n)).slice(-Math.max(1,v));
        if(!take.length) n = L(n, `${srcName}: ${sp(foe(n))} hand is already empty.`);
        else {
          foeMut(n).hand = foe(n).hand.filter(c => take.indexOf(c) < 0);
          foeMut(n).banish = [...take, ...foe(n).banish];
          n = L(n, `${srcName}: ${sv(foe(n), "banish")} ${take.map(c=>c.name).join(", ")} — ${foe(n).hand.length} left in hand.`);
        }
      }
      /* GAINING ASSETS (P5d3): an effect that grants resources, life or action points adds to `res`, `hp` or `ap` (go
         again's action point is granted where the attack resolves); an action point is gained only in its player's
         action phase, so the `ap` op below gives none on the other seat's turn or in a start or end phase. Driven in
         test/cr1d.test.js.
         CR 1.13.2a (verbatim): "A player can gain action points during their action phase from the following: at the
            start of their action phase, the ability go again, and effects that grant the player action points."
         CR 1.13.2b (verbatim): "A player cannot gain action points if it is not their action phase. If a player would
            gain an action point from a rule or effect but it is not their action phase, instead they do not gain any
            action points."
         CR 1.13.3a (verbatim): "A player can gain resource points from the following: pitching cards during the
            payment of an asset-cost that requires resource points, and effects that grant the player resource
            points."
         CR 1.13.4a (verbatim): "A player can gain life points from effects that increase the player's hero's life
            total." */
      else if(k==="res"){ actMut(n).res+=v; n=L(n,`+${v} resource.`); }
      /* NO ACTION POINT FOR THE NON-TURN PLAYER (P5g3). Driven in test/cr1d.test.js and test/cr8c.test.js.
         CR 8.5.7b (verbatim): "If a non-turn-player would gain action points, then the gain effect fails." */
      else if(k==="ap"){
        /* ONLY IN ITS PLAYER'S ACTION PHASE (P5d3): a table state names the turn and the phase, so a gain on the
           other seat's turn, or in a start or end phase, is no gain. The trainer's seat 0 only ever gains on its own
           turn. Driven in test/cr1d.test.js. */
        const offPhase = (n.turnPlayer != null && n.actor != null && n.turnPlayer !== n.actor) || n.phase === "start" || n.phase === "end";
        if(offPhase){ n = L(n, `${srcName}: it is not ${sp(act(n))} action phase — no action point.`); return; }
        actMut(n).ap+=v; n=L(n,`+${v} action point${v>1?"s":""} — the turn stretches.`); }
      /* GAIN (P5g3). Driven in test/cr8c.test.js.
         CR 8.5.7 (verbatim): "Gain is a discrete effect. To gain an asset, the player's or object's assets of the
            given type is increased by the specified amount." */
      else if(k==="life"){
        /* RULING (Reaping Blade): if you are the hero ahead, the gain fizzles */
        if(act(n).lifeLock && lifeAhead(act(n), foe(n))){ n = L(n, `${srcName}: ${sv(act(n), "are")} ahead on life — the gain fizzles.`); return; }
        /* LIFE GAINED HAS NO CEILING (P5e): a hero's total may pass its printed life. Driven in test/cr2a.test.js and
           test/cr1d.test.js.
           CR 2.5.3d (verbatim): "A living-card's life total can be greater than its base life." */
        actMut(n).hp+=v; hear({k:"gain", to:actorOf(n), src:srcName, n:v}); n=L(n,`+${v} life.`);
      }
      /* ARCANE DAMAGE GOES THROUGH THE ONE CHOKE POINT (v2.74). It used to
         be `foeMut(n).hp -= total` right here, which is why arcane ward,
         Pyroglyphic Protection's shield, Arcane Barrier and Spellvoid were
         ALL dead: there was nowhere for a prevention to stand. Driven
         before the fix, five arcane through arcane-ward 3 AND shield 3
         dealt five. `arcaneHit` is where every one of them now applies. */
      /* ARCANE IS ITS OWN TYPE (P5g3): an arcane shield or ward never touches physical damage, and a physical hit is no arcane event. Driven in test/cr8c.test.js.
         CR 8.5.3b (verbatim): "There are 3 types of damage: generic, physical, and arcane. Generic damage is damage
            without a specified type - it is referred to as "damage." Physical damage is damage dealt by an object
            using its power value {p} during the damage step of combat - it is referred to as " {p} damage". Arcane
            damage is damage dealt by an effect that specifically deals arcane damage."
         CR 8.5.3f (verbatim): "An effect that modifies or prevents a specific type of damage, other than generic
            damage, cannot modify or prevent another type of damage." */
      else if(k==="arcane"){ const total=v+act(n).amp; if(act(n).amp) hear({k:"amped", by:actorOf(n), src:srcName, n:act(n).amp}); actMut(n).amp=0;
        /* "ANY TARGET" AIMED AT AN ALLY (J35): the play's declared target (`_arcTgt`, set by `execute` from the caller's CR 1.4.5
           target and spent by the first "any target" clause it meets, so no later trigger inherits it) */
        const tg = op[2] === "any" && n._arcTgt && n._arcTgt.kind === "ally" ? n._arcTgt : null;
        if(tg){ n._arcTgt = null; n = arcaneAlly(n, tg, total, srcName); }
        else n=arcaneHit(n, 1-actorOf(n), total, srcName); }
      /* "ARCANE DAMAGE EQUAL TO THE NUMBER OF <TOKENS> THEY CONTROL" (v4.72)
         — Ice Eternal's fused rider. Counted when the op RUNS, which the late
         pass puts after the tokens the card just created, then dealt as an
         ordinary arcane op so every prevention and the amp apply (v4.35). */
      else if(k==="arcaneCount"){
        const who = v && v.side === "self" ? act(n) : foe(n);
        const cnt = (who.board || []).filter(b => b && b.card && b.card.name === (v && v.name)).length;
        if(!cnt){ n = L(n, `${srcName}: ${who.name} controls no ${v && v.name} — no arcane is dealt.`); return; }
        n = L(n, `${srcName}: ${cnt} ${v.name}${cnt === 1 ? "" : "s"} under ${who.name}'s control.`);
        n = runOps(n, [["arcane", cnt]], srcName, srcCard);
      }
      /* The damage that SURVIVED a soak prompt, landing on the hero that
         was asked — the actor at prompt-confirm time is the threatened
         side (promptConfirm borrows `p.side`). That is the whole reason it
         is a separate op from `arcane`, which damages the foe. It is
         already past every prevention, so it never re-enters arcaneHit;
         doing so would offer a second Nullrune for the same hit. */
      else if(k==="arcTaken"){
        hear({k:"took", by:op[3], to:actorOf(n), src:op[2] || srcName, n:Math.max(0, v || 0), stopped:op[4] || 0});
        if(v>0){
          actMut(n).hp -= v;
          /* THE DEALER IS op[3], not the actor. The actor here is the side
             that was ASKED — it borrowed `p.side` at prompt-confirm — so
             crediting `act` would hand the arcane to the hero taking it. */
          /* THE VICTIM IS THE ACTOR HERE, and only here: this answer was
             given by the side being HIT, which borrowed `p.side` at
             prompt-confirm. That is the same inversion the dealer comment
             above describes, read from the other end. */
          if(op[3] != null) n = creditArc(n, op[3], actorOf(n));
          if(op[3] != null) n = creditHeroDmg(n, op[3], v);
          n = L(n, `${op[2]||srcName}: ${v} arcane damage lands on ${act(n).name}.`);
        }
        else n = L(n, `${op[2]||srcName}: all of it soaked — no damage.`);
      }
      /* THE WARD IS CHOSEN (J284, v9.39): it is destroyed for its number and the hit goes on where it stopped, at the hero
         being hit (the actor, as for "arcTaken"). Damage left over asks again while that is still a choice, then goes to
         the arcane barrier if it is arcane, then lands. An attack only writes the name down: `judge.strike` reads it. */
      else if(k==="warded"){
        const w = op[2] || {}, src = op[3] || srcName, by = op[4], rider = op[5] || null, seat = actorOf(n);
        if(w.kind === "strike"){ if(n.pend) n.pend = {...n.pend, wards: [...(n.pend.wards || []), v]}; return; }
        const pv = preventDamage(n, seat, w.left, src, {wards: true, ask: asksWard, only: w.only, picks: v != null ? [v] : []});
        const next = {...w, left: pv.dealt, only: pv.ask ? pv.ask.only : w.only, stopped: (w.stopped || 0) + pv.prevented};
        n = pv.game;
        if(pv.ask){ n = wardWait(n, seat, src, next, by, {first: true, wayRider: rider}); return; }
        if(w.kind !== "arcane"){ n = plainLands(n, seat, w, pv.dealt, by, src); return; }
        const soaks = P.arcaneSoaks(act(n), {links: P.linksControlled(n, seat)});
        const spec = {tag:"soak", side:seat, src, amount:pv.dealt, options:soaks, by, wayRider:rider, stopped:next.stopped};
        if(pv.dealt > 0 && soaks.length && buildPrompt(n, spec)){ n.promptQ = [spec, ...(n.promptQ||[])]; return; }
        n = runOps(n, [["arcTaken", pv.dealt, src, by, next.stopped]], src);
        if(rider) n = settleWayRider(n, rider, pv.dealt);
      }
      else if(k==="buffNext"){
        /* CR 6.2.4 (verbatim): "If a continuous effect would only apply to a future object that is yet to exist,
           it starts to apply to the next object that meets the specification of the effect." "Your next attack"
           waits here, and the attack that meets it collects and spends it. */
        /* A QUALIFIED buff ("your next ARROW attack") is not the same as a
           bare one. op[2] is the qualifier read off the printed type line;
           it rides in buffQ so only a matching attack collects it. Without
           this an arrow buff landed on a sword — 24 pool cards did that. */
        /* op[3] is a GRANTED ABILITY riding with the pump — Warrior's
           Valor's `and "When this hits, it gets go again."` It has to
           travel on the buffQ entry, because it belongs to the attack
           that eventually collects the pump, not to the card that
           handed it over. */
        /* op[4] is `once` (v4.12): the grant is spent by your NEXT attack
           whether or not the qualifier matched, because the printed line
           names that one card and the qualifier is a CONDITION on it
           rather than a restriction on which card the grant waits for.
           OPT-IN, so every existing entry keeps its shape (v3.58). */
        /* A STATIC RIDER (v4.69) NAMES ITS SOURCE ON THE ENTRY. Release the
           Tension's bar lands on another card's link, and the refusal it
           produces there must name the card that granted it — so the name
           is stamped here, where it is known, and opt-in so every other
           entry keeps its shape (v3.58). */
        if(op[2] || op[3]){
          actMut(n).buffQ = [...(act(n).buffQ||[]),
            Object.assign({amt:v, q:op[2]||null, rider:op[3]||null}, op[4] ? {once:true} : {},
                          op[3] && (op[3].noDrx || (op[3].onHit || []).length || (op[3].onHitHero || []).length) && srcName ? {src: srcName} : {})];
          hear({k:"grant", by:actorOf(n), src:srcName, e:act(n).buffQ[act(n).buffQ.length-1]});
          const who = op[2] ? P.qualLabel(op[2], {colour: false}).replace(/^an? /, "") : "attack";
          const hue = P.qualColour(op[2]);
          n=L(n,`Next ${who}${v ? " +" + v : ""}${hue ? " if it is " + hue : ""}${riderWords(op[3])}.`); }
        else { actMut(n).buffNext+=v; hear({k:"next", to:actorOf(n), by:actorOf(n), src:srcName, n:v}); n=L(n,`Next attack +${v}.`); }
      }
      /* ---- THE DELAYED ON-HIT GRANT (v4.41) --------------------------
         "The next time an attack you control hits a hero this turn, deal
          4 arcane damage to them."                  — BURN UP // SHOCK

         IT ACCUMULATES AND IT IS NOT A BOOLEAN. Two copies of Burn Up in
         one turn are two grants, each spent by its own hit — the same
         reason `buffQ` is a list and `gaNext` is not.

         op[1] is the payload and op[2] is the printed HERO GATE, read off
         the clause (v3.69) rather than defaulted: Burn Up says "hits a
         HERO" and Banneret says a bare "you hit". */
      else if(k==="hitNext"){
        const ops = Array.isArray(v) ? v : [];
        if(ops.length){
          actMut(n).hitNext = [...(act(n).hitNext||[]), {ops, heroOnly: !!op[2], src: srcName}];
          n = L(n, `${srcName}: the next time ${mid(sv(act(n), "hit"))}${op[2] ? " a hero" : ""} this turn, it pays off.`);
        }
      }
      /* a keyword this resolution has GRANTED — read beside the printed
         ones, so a gated keyword works when its condition actually fires */
      /* GETS / IS (P5g3): a granted keyword joins the ones already there. Driven in test/cr8c.test.js.
         CR 8.5.9 (verbatim): "Gets/is is a continuous effect, referred to as modify. To modify an object, the object
            gains the specified object properties."
         CR 8.5.9a (verbatim): "If the effect specifies the object gains a property, the object gains that property in
            addition to any existing properties it already has." */
      else if(k==="gainKw"){ n._kwGrant=[...(n._kwGrant||[]), String(v).toLowerCase()];
        n=L(n,`${srcName} gains ${v}.`); }
      /* a named piece of the actor's iron pays with itself */
      else if(k==="destroyGear"){
        const g2 = (act(n).gear||[]).find(x=>x && x.uid===v);
        if(!g2){ n=L(n,`${srcName}: that piece is no longer on the board.`); return; }
        actMut(n).gear = act(n).gear.map(x => x.uid===v ? {...x, destroyed:true} : x);
        n=L(n,`${g2.name} is destroyed — the cost is paid.`);
      }
      /* A QUALIFIED "your next X gets go again" waits for an X (v3.31).
         `gaNext` is a bare boolean spent by whatever comes next, which is
         right for the unqualified wording and strictly stronger than
         printed for the four cards that name a target — go again keeps
         your action point, so it is the most valuable keyword in the game
         to hand to the wrong card. Same split `buffNext` / `buffQ` keep. */
      /* A ONE-SHOT COST REDUCTION, WAITING FOR THE CARD IT NAMES (v3.32).
         Seismic Surge's payout, and the third of the qualified single-shot
         grants — `buffQ` for power, `gaNextQ` for go again, this for cost.
         All three share one qualifier reader and all three WAIT rather
         than being spent by a card the printed line does not name. */
      else if(k==="costOff"){
        actMut(n).costOff = [...(act(n).costOff||[]), {amt:v, q:op[2]||null}];
        /* THE FEED IS READ BY BOTH SEATS, so it names one (v2.83). */
        n=L(n,`${act(n).name}: ${theirs(act(n))} next ${P.qualLabel(op[2]||null).replace(/^an? /,"")} costs ${v} less.`);
      }
      /* A ONE-SHOT SPEED GRANT, WAITING FOR THE CARD IT NAMES (v3.37).
         Stir the Aetherwinds, and the FOURTH of the qualified single-shot
         grants — `buffQ` power, `gaNextQ` go again, `costOff` cost, this
         the WINDOW. All four share one qualifier reader and all four WAIT
         rather than being spent by a card the printed line does not name.

         THE AMP RIDES WITH IT because the card's two sentences are about
         the same card — see the pairing in `fxParse`. Carried on the
         grant rather than added to `sd.amp` here, or it leaks onto the
         next arcane from any card at all, which is what it used to do. */
      else if(k==="instantNext"){
        const iq = op[1] || null;
        if(!iq) return;
        actMut(n).instantNextQ = [...(act(n).instantNextQ||[]), iq];
        hear({k:"grant", by:actorOf(n), src:srcName, e:iq});
        /* THE FEED IS READ BY BOTH SEATS, so it names one (v2.83). */
        n=L(n,`${act(n).name}: ${theirs(act(n))} next ${P.qualLabel(iq.q).replace(/^an? /,"")} may be played at instant speed`
             + (iq.amp ? ` and deals +${iq.amp} arcane.` : "."));
      }
      else if(k==="gaNext"){
        const gq = op[1] || null;
        /* THE RIDER TRAVELS WITH THE QUALIFIER (v3.42), same split
           `buffNext`/`buffQ` keep for their own granted ability (op[3]
           there, since op[1] there is an amount). It waits with the
           grant and is applied only to the attack that actually collects
           the go again — see `takeGaNext` and its call site. */
        const rider = op[2] || null;
        if(gq){ actMut(n).gaNextQ = [...(act(n).gaNextQ||[]), {q: gq, rider, ...(rider && srcName ? {src: srcName} : {})}];
                n=L(n,`${srcName || act(n).name}: ${sp(act(n))} next ${P.qualLabel(gq).replace(/^an? /,"")} this turn will carry go again`
                     +`${riderWords(rider)}.`); }
        /* NAMED, BOTH OF THEM (v5.08): the source, because the line that
           SPENDS the grant cannot say where it came from, and the seat,
           because "Your next attack" is a lie to the other seat reading the
           same feed (v2.83). These were two of the second-person ledger's
           literals. */
        else  { actMut(n).gaNext=true; n=L(n,`${srcName || act(n).name}: ${sp(act(n))} next attack this turn will carry go again.`); }
      }
      /* THE FIFTH QUALIFIED SINGLE-SHOT GRANT (v3.64), and it restricts the
         OPPONENT rather than buffing you: Confidence's "your next attack
         action card this turn can't be defended by more than 2 non-block
         cards". It waits for the card the printed line names — a grant
         that does not match is not spent (v2.30) — and the COUNTED SET
         rides with it, because dominate's cap counts hand cards and this
         one counts non-block cards. Two caps, two sets, one reader in
         `parser.defCap`. */
      else if(k==="defCapNext"){
        const cq = op[2] || null, cnt = op[3] || "hand";
        actMut(n).defCapNext = [...(act(n).defCapNext||[]), {n: op[1], count: cnt, q: cq}];
        /* NAME THE SEAT (v2.83). `say`/`L` writes the SHARED feed, which
           both seats read, so "your next attack" is a lie to one of them
           the moment seat 1 plays a card. The `gaNext` line above is part
           of that ledger's 44-line debt; this one does not join it. */
        n = L(n, `${srcName}: the next ${P.qualLabel(cq).replace(/^an? /,"")} played this turn can't be defended by more than ${op[1]} ${cnt==="nonBlock"?"non-block":"hand"} card${op[1]===1?"":"s"}.`);
      }
      /* A COUNT, NOT A FLAG (v3.10). Mauvrion Skies prints 3 Runechants at
         red, 2 at yellow and 1 at blue; this was a boolean, so it could
         not have carried 3 even when it fired — and it only ever fired on
         the blue copy, because the parser tested for the bare string
         "create a runechant". Viserai's own card, and Runechants are his
         whole engine. */
      else if(k==="runeHitNext"){ const many=Math.max(1,v||1); actMut(n).runeHitNext=many;
        n=L(n,`${srcName}: ${sp(act(n))} next attack — if it hits, ${many>1?`${many} Runechants are`:"a Runechant is"} forged.`); }
      /* CR 8.5.47 (verbatim): "Amp is a continuous effect. To amp N, the next time an event the player controls
            would deal arcane damage this turn, instead it deals that much arcane damage plus N." Spent by the next
            `arcane` op (above), swept by the end of turn. Driven in test/cr8e.test.js. */
      else if(k==="amp"){ actMut(n).amp+=v; hear({k:"amp", to:actorOf(n), src:srcName, n:v}); n=L(n,`Amp ${v} — next arcane +${v}.`); }
      else if(k==="ward" && op[2] && op[2].next){
        /* ONE EVENT, NOT A BUDGET (v5.06). "The next time you would be dealt
           damage this turn, prevent N of that damage" is a shield that the
           next hit uses up, however much of it that hit needed — filed in the
           budget pool it soaked hit after hit until N ran out, so a 3 that
           met a 1 kept 2 for later. Its rider (Toe the Line's "if you
           prevent damage this way") rides on its OWN shield, because "this
           way" names this prevention and no other. */
        actMut(n).wardNext = [...(act(n).wardNext || []),
          {n: v, src: srcName, ops: (op[2].ops || []).slice()}];
        n = L(n, `${srcName}: the next time ${mid(act(n).name)} would be dealt damage this turn, ${v} of it is prevented.`);
      }
      else if(k==="ward"){
        actMut(n).ward+=v;
        hear({k:"pool", to:actorOf(n), src:srcName, pool:"ward", n:v});
        /* THE EXPIRING PORTION IS TRACKED SEPARATELY (v4.07). The pool is
           one number because prevention is spent as one number, but the
           two SOURCES have different windows: a printed "prevent the next
           N damage THIS TURN" is a one-shot the turn takes back, and an
           aura's `Ward N` keyword is a value the permanent carries.

           SINCE v4.34 THE KEYWORD NEVER REACHES THIS OP AT ALL — SEN037's
           printed reminder text spends it by DESTROYING the permanent, so
           `wardBearers` finds them and `preventDamage` pays them. Measured
           over the pinned pool, every ward op that DOES reach here prints
           "this turn", and `test/expiry.test.js` fails the day one does
           not. The field is kept rather than retired because it still
           carries the distinction — a pool with no window would otherwise
           outlive the turn silently (v3.82). */
        if(op[2] && op[2].until === "turn") actMut(n).wardTurn += v;
        n=L(n,`Ward ${v}.`);
        /* NO RIDER ON THE BUDGET (v5.06). The one pool card printing "if you
           prevent damage this way" (Toe the Line) is a one-EVENT shield, and
           its rider rides on that shield (the branch above). Measured: no
           budget-shape prevention prints a rider, and a drill fails the day
           one does rather than the rider being dropped here. */
      }
      else if(k==="awd"){ actMut(n).awd+=v; hear({k:"pool", to:actorOf(n), src:srcName, pool:"awd", n:v});
        if(op[2] && op[2].until === "turn") actMut(n).awdTurn += v;   /* same window, same reason */
        n=L(n,`Arcane ward ${v} — soaks spells, not fists.`); }
      else if(k==="soulSelf"){ n._soulSelf = true; }
      /* NO LINE OF ITS OWN (v5.60): "Go again granted." named no card, and every
         consumer of `_gaGrant` prints its own named line — "<card>: go again —
         action point kept" at the resolution, or the late-grant lines above. */
      /* the grant remembers WHO gave it, so a late settle can name it (feedsource) */
      else if(k==="ga"){ n._gaGrant = srcName || true; }
      else if(k==="defBuff"){ n = L(n, `+${v} defense to the wall.`); }
      /* "-N POWER" ASKS WHETHER THERE IS A HOSTILE ATTACK IN FLIGHT, and
         that is not a phase question (v2.77). It read `mode==="block"`,
         which is the trainer's name for one particular shape of one
         particular board — so in judge.js, where the defending seat is an
         argument rather than a mode string, a defence reaction's whole
         payload would have gone quietly nowhere.

         The two callers hold the incoming attack in different places and
         both are named here rather than translated:

           judge.js   `pend`, whoever declared it — one combat path, so the
                      test is that the link belongs to the OTHER seat
           trainer    `incoming`, a scalar set by `foeVanilla`, because
                      seat 1's swing there never opens a `pend` at all

         The one corner where this differs from the old line: an incoming
         swing of exactly 0 (frailty ≥ the printed power) now logs "nothing
         hostile to shave" instead of "shaved to 0". No state differs —
         shaving 0 leaves 0 either way. */
      else if(k==="atkMinus"){
        const hostile = n.pend && n.pend.by != null && n.pend.by !== actorOf(n);
        if(hostile){
          hear({k:"pump", by:actorOf(n), src:srcName, n:Math.max(0, (n.pend.total||0) - v) - (n.pend.total||0)});
          n.pend = {...n.pend, total: Math.max(0, (n.pend.total||0) - v)};
          n = L(n, `Incoming shaved by ${v} → ${n.pend.total}.`);
        }
        else if((n.incoming||0) > 0){ n.incoming = Math.max(0, n.incoming - v); n = L(n, `Incoming shaved by ${v} → ${n.incoming}.`); }
        else n = L(n, `-${v} power — nothing hostile to shave.`);
      }
      /* ---- A PUMP THAT ARRIVES THROUGH `runOps` (v3.99) --------------
         `self` is normally read at DECLARATION — `execute` folds `fx.self`
         into the total before `pend` exists, and the condition loop has
         its own `_condSelf` case one layer up. Neither of those is
         `runOps`, so a `self` op that reaches HERE was dropped on the
         floor: silently, with the cost already paid.

         JACK BE QUICK is the pool's only record of the shape. Its
         optional cost banishes a Nimblism from the graveyard and the
         rider reads "this gets +1{p} and go again" — and the rider's ops
         come back from `applyPrompt` and go straight to `runOps`. So the
         card charged its cost and granted NOTHING, which is v2.04's
         free-ability bug read from the other end: pay, receive nothing.

         IT LANDS ON THE OPEN LINK, and `linkPumps` reads `pend.total`
         after the wall is declared, so the bonus is on the swing rather
         than on a number nobody spends (v3.71 — the late conditions added
         to the DEALT damage and never touched a hero).

         IT MUST BE MY OWN ATTACK. `atkMinus` is the hostile twin one
         field over and tests the same thing with the opposite sign; a
         pump landing on the opponent's swing would help them. A caller
         with no attack in flight gets a feed line and no bonus — weaker
         than printed and visible (v3.24). */
      else if(k==="self"){
        if(n.pend && n.pend.by != null && n.pend.by === actorOf(n)){
          /* A NEGATIVE `self` IS LOOK TUFF'S DECLINED "UNLESS" (v5.24),
             floored at zero like every other power read here. */
          hear({k:"pump", by:actorOf(n), src:srcName, n:Math.max(0, (n.pend.total||0) + v) - (n.pend.total||0)});
          n.pend = {...n.pend, total: Math.max(0, (n.pend.total||0) + v)};
          n = L(n, `${srcName}: ${v < 0 ? "" : "+"}${v} power to the attack → ${n.pend.total}.`);
        }
        else n = L(n, `${srcName}: ${v < 0 ? "" : "+"}${v} power, but no attack of yours is in flight.`);
      }
      /* ---- PIERCING N (v4.20) ------------------------------------
         The AAZ010 printing of Drill Shot carries the reminder text the
         database omits: "(If this is defended by an EQUIPMENT, this gets
         +N{p}.)" — so it is a conditional pump settled at the WALL, and
         it cannot be applied here: at declaration nobody has blocked yet.

         IT RIDES ON `pend.lateOps`, which is exactly where `perEquipDef`
         already waits for the same fact. `linkPumps` reads both once the
         defenders are declared, from the `equipDefenders` count BOTH
         boards already supply.

         IT MUST BE MY OWN ATTACK, for `self`'s reason one op over —
         `atkMinus` is the hostile twin and a bonus landing on the
         opponent's swing would help them. A caller with no attack in
         flight gets a feed line and no grant: weaker than printed and
         visible (v3.24). */
      else if(k==="piercing"){
        if(n.pend && n.pend.by != null && n.pend.by === actorOf(n)){
          n.pend = {...n.pend, lateOps: [...(n.pend.lateOps||[]), ["piercing", v]]}; hear({k:"pierce", src:srcName, n:v});
          n = L(n, `${srcName}: ${n.pend.card.name} has piercing ${v} — +${v} power if an equipment blocks.`);
        }
        else n = L(n, `${srcName}: piercing ${v}, but ${mid(sv(act(n), "have"))} no attack in flight.`);
      }
      else if(k==="soulSpend"){
        if((act(n).soul||[]).length >= v){ n = banishFromSoul(n, v); n = L(n,`${v} banished from the soul.`); n = runOps(n, op[2]||[], srcName); }
        else n = L(n,`Needs ${v} soul — ${sv(act(n), "have")} ${(act(n).soul||[]).length}.`);
      }
      else if(k==="rune"){ n = mkRune(n, v); n=L(n,`+${v} Runechant${v>1?"s":""} — ${runeCount(act(n))} on the board.`); n = runesMade(n, v); }
      /* RULING: a token is a card. Resolve it through the same reader as
         everything else and stand it up on the correct player's board —
         never describe it, never hardcode what it does. */
      /* ---- EQUIP A TOKEN (v4.15) --------------------------------------
         `token`'s twin one ZONE over. Orb-Weaver Spinneret prints "Equip
         a Graphene Chelicera token", and that token is the pool's only
         record typed both Token and Weapon — so it belongs in the GEAR
         zone, where `isWeapon` and `weaponCost` already route a swing,
         and not on the board where every "auras you control" count would
         pick it up.

         THE DESTINATION IS READ OFF THE TOKEN, NOT DEFAULTED. A token
         that is not equipment refuses rather than landing in a zone
         nothing reads it from — v3.55's closed vocabulary, and v3.07's
         token that carried no clock.

         IT GOES THROUGH `build.equipPiece`, THE ONE BODY (v4.15). A token
         weapon minted past it would be a different card from the same
         record dealt at the start: no folded activation cost, so
         `effCost` would charge the printed `cost` of null.

         AND A HAND MUST BE FREE. `game.handsFree` is the one reader and
         the loadout rule asks the same body, so the two cannot disagree.
         Arakni's default loadout fills both hands with Mark of the
         Huntsman — and that card destroys ITSELF to mark a hero, which
         is what frees the hand AND sets up this token's own printed
         "when this attacks a MARKED hero". The loop is designed (v3.54's
         observation, one card over), so refusing when both hands are
         full is the faithful reading rather than a wall. */
      else if(k==="equipTok"){
        let rec = resolveEntry(db, {name:v, p:0, code:null, q:1});
        if(!rec.resolved){ n = L(n, `${srcName}: no card named "${v}" in the database — nothing equipped.`); return; }
        if(rec.dbName) rec = {...rec, name: rec.dbName};
        /* EQUIP (P5g4c). Driven in test/cr8f.test.js.
           CR 8.5.41 (verbatim): "Equip is a discrete effect. To equip an object, put the object into an equipment or
              weapon zone as a permanent and it becomes equipped to that zone."
           CR 8.5.41a (verbatim): "If no zone is specified, the object may be equipped to any zone determined by its
              subtype." — `slotOf` reads the zone off the subtype; Spinneret names none.
           CR 8.5.41d (verbatim): "If the specified object is a token keyword, create that token, then equip it. If the
              token cannot be created or equipped, the effect fails."
           CR 8.5.41e (verbatim): "If an object cannot be equipped, it does not become a permanent." — so both refusals
              below return BEFORE the token is minted: no token is made, in the gear or anywhere else.
           `G.equipWhy` is CR 8.5.41b's subtypes and 8.5.41c's empty zone, the same answer a retrieve asks. */
        if(!/\b(weapon|equipment)\b/i.test(rec.tt || "")){
          n = L(n, `${srcName}: ${rec.name} is not equipment — there is nowhere to equip it.`);
          return;
        }
        const _why = G.equipWhy(act(n).gear || [], rec);
        if(_why){
          n = L(n, `${act(n).name}: ${_why === "no free hand" ? "no free hand for " + rec.name : rec.name + " cannot be equipped — " + _why} — it stays unequipped.`);
          return;
        }
        const piece = BD.equipPiece({...rec, uid:"tok"+tokSeq(), used:false});
        actMut(n).gear = [...(act(n).gear || []), piece];
        n = L(n, `${rec.name} is equipped${piece.cost != null ? ` — ${piece.cost} to activate` : ""}.`);
      }
      /* CREATE (P5g3): made into the arena under the seat the clause names. Driven in test/cr8c.test.js.
         CR 8.5.2 (verbatim): "Create is a discrete effect. To create a token, produce the specified token and put it
            in the arena."
         CR 8.5.2c (verbatim): "A token enters the arena under the control of the player instructed to create it. If
            the token is created in a zone owned by a player, the token enters that zone under the control of that
            player."
         THE TOKEN DEFINITIONS (P5g5): the token minted is the pinned database record, never the CR's wording. Each
         one a precon makes agrees with its definition (driven in test/cr8g.test.js): CR 8.6.2 Seismic Surge, CR 8.6.3
         Runechant, CR 8.6.8 Spectral Shield, CR 8.6.10 Frostbite, CR 8.6.11
         and CR 8.6.12 the Embodiments (Briar), CR 8.6.16 Gold, CR 8.6.17 Ponder, CR 8.6.19 Bloodrot
         Pox, CR 8.6.20 Frailty, CR 8.6.21 Inertia, CR 8.6.22 Courage, CR 8.6.26 Might, CR 8.6.27 Vigor, CR 8.6.28
         Agility, CR 8.6.30 Graphene Chelicera (equipped, `equipTok`), CR 8.6.31 Fealty, CR 8.6.35 Confidence.
         CR 8.6.3 (verbatim): "A Runechant token is a token with the name "Runechant," the subtype aura, and the
            triggered-static ability "When you play an attack action card or activate a weapon attack, destroy this
            and deal 1 arcane damage to target opposing hero."" The other 20 no pool card makes:
            `tokens-the-pool-never-makes` (tools/approx.js). */
      else if(k==="token"){
        /* CR 1.3.1a (verbatim): "The owner of a card is ... the player instructed to create it or otherwise put it into
           the game." CR 1.3.1b: it has a controller once in the arena, its owner as it enters. So the token goes to the
           seat the clause names, `self` the actor (CR 1.2.1, 1.2.1a, 1.2.1b: an object's owner and controller are its card's). */
        let rec = resolveEntry(db, {name:v, p:0, code:null, q:1});
        if(!rec.resolved){ n = L(n, `${srcName}: no card named "${v}" in the database — token not created.`); return; }
        const side = op[3]==="foe" ? "foe" : "self";
        /* THE PRINTED NAME BEFORE ANY LINE USES IT (v5.08) — the fizzle
           below read "the frostbite has nowhere to land", the lowercased
           capture, because the rename sat after it (v3.33's lesson, one
           line too late). */
        if(rec.dbName) rec = {...rec, name: rec.dbName};
        /* A PLACEMENT INTO AN EXPOSED ARMOUR ZONE CAN FIZZLE, and that is
           the point of it — Frost Spike is WEAKER than a plain create, not
           stronger, because a fully-armoured hero offers it nowhere to
           land. The gate rides in the op as data (`{zone:"exposed"}`) so
           no card is named here. */
        const where = op[4] || null;
        const recip = side==="foe" ? foe(n) : act(n);
        if(where && where.zone==="exposed" && !hasExposedZone(recip)){
          n = L(n, `${srcName}: ${recip.name} has no exposed armour zone — the ${rec.name} has nowhere to land, and fizzles.`);
          return;
        }
        /* A TOKEN CARRIES ITS OWN CLOCK (v3.07). Every permanent played
           from hand gets its `sd` stamp from `execute`, off the same
           `selfDestruct` op; a token skips that path entirely, so 15 of
           the pool's tokens printed a destroy schedule and none of them
           carried it. `sweepArena` works off the stamp, so an unstamped
           token is a permanent that never leaves — which for a token
           typed `Aura` also inflates every "auras you control" count on
           the board. Read from the token's own printed text, so nothing
           here names a token. */
        const _tsd = selfDestructOf(rec);
        /* THE PRINTED NAME, NOT THE CAPTURE (v3.33). The op carries a name
           read out of a lowercased clause, and `resolveEntry` returns the
           ENTRY's name by design — so every token minted from card text
           reached the board as "seismic surge". The database is the
           authority for what a card is called, exactly as it is for
           everything else on it. */
        if(rec.dbName) rec = {...rec, name: rec.dbName};
        /* THE COUNTER IT ENTERS WITH, AND CRANK (v4.24) — `_tsd` above is
           the same lesson one field over: a permanent played from hand
           gets both from `execute`, and a token skipped that path
           entirely. `enterWithCounters` is the one body, and the seat is
           the RECIPIENT's rather than the actor's, because a token can be
           minted under the opponent's control. */
        /* AN "X" QUANTITY IS THE DECLARED X (v4.72) — Ice Eternal's, settled
           by the `xval` pending and riding on the state beside the split
           half. Nothing declared creates NONE: an X nobody paid for is
           inert, never free (v2.04). */
        /* AN UNDEFINED X IS ZERO (P5d3): a mint whose X nobody declared creates none. Driven in
           test/iceeternal.test.js.
           CR 1.12.2a (verbatim): "If an object has a property with the value X, and the value of X undefined, the
              object is still considered to have that property and the value of X is evaluated to be zero." */
        const _q = op[2] === "X" ? (Number.isInteger(n._x) ? n._x : 0) : (op[2] || 1);
        if(!(_q > 0)){ n = L(n, `${srcName}: X is 0 — no ${rec.name} is created.`); return; }
        op = [op[0], op[1], _q].concat(op.slice(3));
        const _tseat = side === "foe" ? 1 - actorOf(n) : actorOf(n), _minted = [];
        for(let i=0;i<(op[2]||1);i++){
          const tok = {...rec, uid:"tok"+tokSeq()};
          /* `madeBy` (ship/sharp-board): a token minted "under their control" (Frostbite,
             Bloodrot Pox, Frailty, Inertia) sits on the opponent's board but is the MAKER's
             doing. Public, a seat index; read only by sparring.js's board term. */
          if(side==="foe") foeMut(n).board = [...(foe(n).board||[]), {card:tok, kind:"token", spent:false, uid:tok.uid, sd:_tsd, madeBy: actorOf(n)}];
          else actMut(n).board = [...act(n).board, {card:tok, kind:"token", spent:false, uid:tok.uid, sd:_tsd}];
          _minted.push(tok);
        }
        actMut(n).hist = {...act(n).hist, made:(act(n).hist.made||0)+1,
          /* WHICH TOKENS, BY NAME (v5.53) — Fealty's clock asks "created a
             Fealty token this turn"; `made` is a count and cannot say. */
          madeNames: [...(act(n).hist.madeNames || []), norm(rec.name)]};
        if(/aura/i.test(rec.tt||"")) actMut(n).hist = {...act(n).hist, aura:(act(n).hist.aura||0)+1};
        /* NAME THE SEAT (v2.83's rule, v3.46's occasion). The feed is read
           by BOTH seats, and this line became actively misleading the
           moment a token could be minted under a borrowed actor: Oysten's
           death trigger creates a Gold for the player who LOST the ally,
           and "your board" read as the attacker's. The trainer names seat
           0 "You", so it still reads "your board" there. */
        /* `sp` for BOTH halves (v5.00): the foe half hand-rolled `'s`, so a
           token the dummy mints under the player's control read "You's
           board" (v4.22). And the first sentence keeps no period of its own
           — a one-sentence token text ends in one, and the line added a
           second ("gets +1{p}.."). */
        const who = sp(side==="foe" ? foe(n) : act(n));
        const _first = clean(rec.tx||"no text").split(". ")[0].replace(/\.\s*$/, "");
        /* AND THE LINE NAMES WHAT MADE IT (v5.08). Read off a Boltyn v
           Iyslander feed: "Frost Spike: … the frostbite has nowhere to
           land, and fizzles." and on the NEXT line "Frostbite created on
           Boltyn's board" — Iyslander's own hero trigger, a different
           source, which the line did not name, so the feed read as
           contradicting itself. Every mint now leads with its source, the
           shape every other `runOps` line already has. */
        const _by = srcName && srcName !== rec.name ? `${srcName}: ` : "";
        n = L(n, `${_by}${rec.name}${(op[2]||1)>1?` ×${op[2]}`:""} created on ${who} board — ${_first}.`);
        /* A RUNECHANT BY ANY NAME (v6.44): the hero's "whenever you create 1 or
           more Runechants" hears this mint as ONE event (`runesMade`). */
        if(P.isRunechantCard(rec)) n = runesMade(n, op[2] || 1);
        /* AFTER THE LINE THAT SAYS IT ARRIVED. In a training sim the
           sequence IS the lesson (v3.60), and a counter announced before
           the token it sits on reads as a counter on something else. */
        /* AND THE CREATOR CAN NAME THEM (v4.54). `enterWithCounters` has
           taken an override spec as its fifth argument since v4.24 and
           every caller passed `null`, so the one printed shape that uses
           it — Enigma's "Create a Spectral Shield token WITH a +1{p}
           counter" — had nothing to hand it. The spec rides in the op
           (`op[4].ctr`) and is `ctrSelf`'s exactly, so the token's own
           printed clause and a creator's stay one reader.

           THE OVERRIDE, NOT AN ADDITION. `enterWithCounters` falls back
           to the TOKEN's own `ctrSelf` when handed nothing, and Waxing
           Specter is the one pool record that prints both shapes on
           different cards — a spec that ADDED would give a token minted
           this way its own counter as well as the creator's. */
        /* "…THEN IF YOU CONTROL NO OTHER ILLUSIONIST AURAS" (v4.83) —
           Spectral Manifestations. Asked AFTER the mint, of the recipient's
           board, leaving out the tokens this op just made: that is what
           "other" says. The class is the printed word, matched against the
           STRUCTURED type array (v2.44), and a permanent counts only if that
           array also says Aura. Not met, the creator's counters are simply
           not placed — the token keeps whatever it prints itself. */
        let _ctr = (where && where.ctr) || null;
        if(_ctr && where.ctrIf && where.ctrIf.noOther){
          const cls = String(where.ctrIf.noOther).toLowerCase(), made = new Set(_minted.map(t => t.uid));
          const others = ((n.sides[_tseat] || {}).board || []).filter(b => b && b.card && !made.has(b.card.uid)
            && (b.card.ty || []).some(t => String(t).toLowerCase() === cls)
            && (b.card.ty || []).some(t => String(t).toLowerCase() === "aura"));
          if(others.length){
            const cw = String(where.ctrIf.noOther);
            n = L(n, `${srcName}: ${others[0].card.name} is another ${cw[0].toUpperCase() + cw.slice(1)} aura — no counters.`);
            _ctr = null;
          }
        }
        for(const tok of _minted) n = enterWithCounters(n, tok, tok.uid, _tseat, _ctr, srcName);
        /* THE "SITS IDLE" NOTE IS GONE (v2.74) and it had to go. It read
           "pays no costs and takes no action phase, so anything that taxes
           those sits idle" — true of the training prop it was written for,
           and false since v2.71 gave seat 1 a real turn with a real action
           point. Left in place it would have told the player their
           Frostbite did nothing on the very version that made it bite. */
      }
      /* OPT (P5g4): the top N, or the whole deck when it holds fewer; an empty deck opens no sheet. Driven in test/cr8d.test.js.
         CR 8.5.22 (verbatim): "Opt is a discrete effect. To opt N, the player looks at the top N cards of their deck,
            then puts any number of those cards on the top or bottom of their deck in any order."
         CR 8.5.22a (verbatim): "If the deck has less than N cards, the player will look at all cards in their deck
            and put them back in any order."
         CR 8.5.22b (verbatim): "If the deck has no cards in it, the opt effect fails." */
      else if(k==="opt"){
        /* RULING: look at the top X, then put them back on top or bottom in
           any order — the player's call, so it queues a prompt. Queued rather
           than opened inline: opt only touches the deck, so it is safe to ask
           after the action finishes resolving. */
        /* WHAT THE CARD PRINTS AFTER THE OPT WAITS FOR IT (v6.40) — Pull from
           Beyond's "Opt 2. Banish the top card of your deck". `fxParse` put
           the banish on this op as `then`; it rides on the sheet as `ops`
           and runs when the sheet is answered, on the deck the player
           arranged. With no deck there is no sheet, so it runs now and
           reports the empty deck itself. */
        const _then = (op[2] && op[2].then) || [];
        if(!act(n).deck.length){
          n = L(n, `${srcName}: deck is empty — nothing to opt.`);
          if(_then.length) n = runOps(n, _then, srcName);
          return;
        }
        /* A NUMBER OR NOTHING (v4.83). "Opt X" whose X is the damage dealt
           arrives as the word `dealt` and is resolved by whoever holds the
           trace (`dealtX`); one that reaches here unresolved opts NONE —
           an X nobody counted is not a 1. */
        if(!(typeof v === "number" && v > 0)){ n = L(n, `${srcName}: nothing to opt.`); return; }
        const looked = Math.min(v, act(n).deck.length);
        n.promptQ = [...(n.promptQ||[]), Object.assign({tag:"opt", side:actorOf(n), n:looked, src:srcName},
          _then.length ? {ops: _then} : {})];
        /* BLAZE, CLAUSE 1 (v3.39) — "Whenever you opt, put energy
           counters on Blaze equal to the number of cards LOOKED AT this
           way."

           THE COUNT IS `looked`, NOT THE PRINTED NUMBER. Opt 3 into a
           two-card deck looks at two and pays two. The `Math.min` was
           already here for the prompt; reading the printed `v` would pay
           above rate on exactly the turns a deck is running out, which is
           when the ability matters most.

           ONE SITE, BOTH BOARDS — this is the only place an opt is
           issued, so the trigger cannot exist on one board only (v3.01).
           It fires at the QUEUE rather than at the answer, a stated
           approximation: the sheet is guaranteed to show, because the
           empty-deck case returned above. */
        if(bAct(n).energyOnOpt){
          const cur = act(n).counters.hero || {};
          actMut(n).counters = {...act(n).counters,
            hero: {...cur, energy: (cur.energy || 0) + looked}};
          n = L(n, `${sv(act(n), "burn")} bright — ${looked} energy counter${looked>1?"s":""} (now ${(cur.energy||0)+looked}).`);
        }
      }
      /* LOOK AND REORDER — Spire Sniping (v3.71). The same sheet, and
         deliberately NOT the same op: nothing may be sent to the bottom,
         and Blaze's "whenever you OPT" trigger must not fire off a card
         that does not opt. `keepTop` is the one difference, and it is
         opt-in (v3.58) so an ordinary opt is untouched.

         WITH ONE CARD THERE IS NO ORDER TO CHOOSE, so `buildPrompt`
         returns null and the sheet skips itself rather than showing a
         forced tap that teaches nothing (v3.55). */
      else if(k==="lookOrder"){
        if(!act(n).deck.length){ n = L(n, `${srcName}: deck is empty — nothing to look at.`); return; }
        const looked = Math.min(v, act(n).deck.length);
        n.promptQ = [...(n.promptQ||[]), {tag:"opt", side:actorOf(n), n:looked, keepTop:true, src:srcName}];
      }
      /* pickPrompt — a GENERIC mandatory-or-optional targeted pick, carrying
         its own zone/to/filter/min/max as data rather than a bespoke op per
         card (see optFilter/pickPrompt in parser.js). Queued, not opened
         inline, same rule as every other prompt: the action finishes
         resolving first. */
      /* ---- REACHING INTO THE OTHER SEAT'S HAND (Brain Freeze) --------
         "put an action card with cost 0 from their hand on top of their
         deck". The CHOICE is the caster's — the card says "put", not
         "they put" — but the cards are in the opponent's hand, and
         `prompts.js` reads ONE side. So the candidates are supplied and
         the move is done here, the pattern v3.03's freeze established.

         An empty candidate list is refused on the line below and queues
         nothing. A SINGLE legal card still opens a one-card sheet: a pick
         refuses only an EMPTY pool (`promptPickAskable`), and nothing here
         takes the lone card on the player's behalf the way `ctrPut`'s fast
         path does (v3.55). Measured at v4.62; this comment said otherwise
         for many versions. */
      /* ONE BODY FOR EVERY CROSS-SEAT PICK. Brain Freeze reaches into their
         HAND and puts a card on their deck; Pass Over reaches into their
         GRAVEYARD and banishes. Same shape — candidates from over there,
         the choice made here, the move performed there — so the zone and
         the destination are DATA on the op rather than two near-identical
         bodies. A sibling written separately is the drift this engine has
         paid for repeatedly (v3.41, v3.50).

         THE ZONE IS READ OFF THE SIDE BY NAME, so a spec naming a zone
         that seat does not have finds nothing and says so, rather than
         throwing inside a reducer whose contract is that it never does. */
      /* ---- A COSTLESS "YOU MAY", OFFERED (v4.62) ----------------------
         "When this hits a hero, YOU MAY turn a card in their arsenal
          face-up, then destroy a defense reaction in their arsenal."

         THE POOL'S OTHER OPTIONAL SHAPES ALL CARRY A PRICE — `optCost` a
         card out of a zone, `payCost` resources, `millCost` a modal choice
         between two of them, `chargeCost` a card to the soul — and the
         machinery is built around the cost being the thing that is offered.
         This one has NO price: both halves are effects on the opponent, so
         what is offered is the payload itself.

         IT IS A ONE-MODE OPTIONAL MODAL, which `buildPrompt` will build
         only because v4.61 gave that sheet a Decline control and v4.62 gave
         it a floor of one. The alternatives were both worse: a `pay` sheet
         with `cost: 0` would have to invent a fifth verb for `payVerb` and
         say "paid 0", and a `pick` over the opponent's arsenal would RENDER
         the card being decided about — which is the whole cost of the
         clause, so the sheet would hand the controller the information for
         free and the decision would stop being one.

         THE MODES' `label` IS THE PRINTED LINE IN PLAIN ENGLISH, supplied
         by the parser, because `applyPrompt` puts it straight into the feed
         ("Mode chosen: …") and in a training sim the feed is the lesson
         (v3.60, v4.24, v4.46). No `payVerb` branch, no new spec field and
         so no `WIRE_V` bump — the modal's shape is unchanged.

         THE POLICY TAKES IT, and that falls out rather than being decided
         here: `judge.autoAnswer` answers a modal with `choice: 0`. v4.24's
         standing rule is to DECLINE a price this policy cannot weigh, and a
         play with no price at all is not that case. */
      else if(k==="mayOffer"){
        const spec = v || {};
        if(!spec.ops || !spec.ops.length){ n = L(n, `${srcName}: nothing to offer.`); return; }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"modal", side:actorOf(n), src:srcName, optional:true,
          options:[{label: spec.label || "Do it", ops: spec.ops}],
          title: spec.title || "Use the extra effect?",
          hint: spec.hint || MAY}];
      }
      /* A MANDATORY CHOICE BETWEEN PRINTED MODES, QUEUED FROM AN EFFECT
         (v4.82) — Stroke of Foresight's "on the top OR bottom of your
         deck". `mayOffer` above is the OPTIONAL one-mode twin; this one has
         no Decline, because the card prints no "you may". Each mode's ops
         run through `applyAnswer` at the chooser's seat, so a mode that
         queues a pick opens it next (v3.20: `applyAnswer` ends in
         `openPrompt`). Fewer than two modes is not a choice (v3.55). */
      else if(k==="modalPrompt"){
        const spec = v || {};
        if(!spec.options || spec.options.length < 2){ n = L(n, `${srcName}: nothing to choose between.`); return; }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"modal", side:actorOf(n), src:srcName, options: spec.options,
          title: spec.title || `${srcName} — choose one`,
          hint: spec.hint || ""}];
      }
      else if(k==="foePick"){
        const spec = v || {};
        const zone = spec.zone || "hand";
        const filt = promptFilter(spec.filter);
        const cands = (zone === "hand" ? P.handFree(foe(n)) : ((foe(n)[zone]) || [])).filter(filt);
        if(!cands.length){ n = L(n, `${srcName}: nothing in ${sp(foe(n))} ${zone === "grave" ? "graveyard" : zone} matches.`); return; }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"pick", side:actorOf(n), src:srcName, cards:cands, min:1, max:1,
          moveFoe:{from:zone, to:spec.to || "deckTop"},
          title: spec.title || `Choose one of ${sp(foe(n))} cards`,
          hint: spec.hint || ""}];
      }
      /* A CONTROL CHANGE (v4.74) — Jack Be Quick. The candidates are THEIR
         living allies, offered as cards, and the move is performed by
         `applyAnswer`'s cross-seat branch — the same split `foePick` keeps,
         because `prompts.js` moves cards within ONE side. */
      /* CR 8.5.54 (verbatim): "Steal is a discrete effect. To steal a card, the player gains control of the object."
         CR 8.5.54a (verbatim): "The player that controls the effect is considered to have stolen." Driven in
         test/cr8e.test.js. CR 8.5.54b (an equipped object) is never printed: the pool's only steal is Jack Be
         Quick's ally (tools/approx.js `steal-equipped-never-printed`). */
      else if(k==="stealAlly"){
        const allies = (foe(n).board || []).filter(b => b && b.card && G.isAlly(b) && G.allyLife(b) > 0);
        if(!allies.length){ n = L(n, `${srcName}: ${sp(foe(n))} side of the arena holds no ally to steal.`); return; }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"pick", side:actorOf(n), src:srcName, cards:allies.map(b => b.card), min:1, max:1,
          moveFoe:{from:"board", to:"steal"},
          title:`${srcName} — steal which of ${sp(foe(n))} allies?`,
          hint:"It is untapped, and yours until the end of this action phase."}];
      }
      else if(k==="pickPrompt"){
        const spec = {tag:"pick", side:actorOf(n), src:srcName, ...v};
        /* A BOUND THAT DEPENDS ON THE GAME IS SUPPLIED AT THE QUEUE SITE
           (v3.39), never baked into the parse — `fxParse` memoizes on
           `name|pitch`, so one parse serves every copy in the match and a
           number stored there would freeze at whatever the counters were
           the first time. Same rule `notUid` follows for `notSelf`.

           Blaze's ability spends the CHOSEN card's arcane in counters, so
           a card he cannot pay for is not a legal choice at all. With no
           counters the filter admits nothing and `buildPrompt` returns
           null, so the sheet politely skips itself. */
        /* RETRIEVE (P5g4c): a card that cannot be equipped now is not offered, so its {r} is never asked for — and
           with none to offer the sheet skips itself. Driven in test/cr8f.test.js. Before P5g4c a dagger came back
           into a third hand (both hands held a weapon: a Graphene Chelicera beside the other Mark).
           CR 8.5.51 (verbatim): "Retrieve is a discrete effect. To retrieve a card, the player may pay {r} to equip
              the card."
           CR 8.5.51a (verbatim): "The card must exist and be able to be equipped for the player to pay {r}. If the
              player cannot equip the card, they cannot choose to pay {r}." — `G.equipWhy`, the token equip's answer. */
        if(v && v.to === "gear" && v.zone === "grave"){
          const gear = act(n).gear || [];
          const no = (act(n).grave || []).filter(c => c && G.equipWhy(gear, c)).map(c => c.uid);
          if(no.length) spec.filter = Object.assign({}, spec.filter,
            {notUids: ((spec.filter && spec.filter.notUids) || []).concat(no)});
        }
        if(v && v.ctrSpend){
          const held = ((act(n).counters.hero||{})[v.ctrSpend]) || 0;
          spec.filter = Object.assign({}, spec.filter, {arcLe: held});
          spec.ctrHeld = held;
        }
        /* AN ACTIVATED ABILITY'S TARGET IS DECLARED, NOT CHOSEN HERE (v5.72).
           CR 1.4.5's moment, for an ability: the door declared it when the
           ability was activated, before anyone could respond, and it rides
           in as `_actTarget` ({uid, name}). The sheet this queues is narrowed
           to that ONE card (`onlyUid`), so the move runs through the same
           answer path as any pick and `openPrompt` confirms it on the spot
           (`promptForcedSel`). If the card is no longer a legal target — it
           left the zone while the ability waited on the stack — nothing is
           left to pick and the ability FIZZLES for it: the cost was paid on
           activation and is not refunded. An X is part of that cost
           (`effCost` priced it off the declared `_x`), so no pick settles
           one. A pick that prints no target (`tgt`) is a choice and is
           still made right here. The declaration is read once: judge strips
           it off the state when the ability has resolved.
           Verbatim (rules.fabtcg.com): CR 5.2.2b activation follows "steps
           [5.1.3]-[5.1.10]"; CR 5.1.4a "the player must declare all legal
           targets for those effects"; CR 1.8.5 the target parameters "are
           declared as the layer ... is put onto the stack"; CR 1.8.9 "An
           effect fails if (A) it is a targeted effect and all declared
           target(s) are no longer legal or have ceased to exist"; CR 5.3.4b
           "If an effect fails, any remaining effects continue to be
           generated." Hence `return` (this op only). */
        if(v && v.tgt && n._actTarget !== undefined){
          const dt = n._actTarget;
          spec.filter = Object.assign({}, spec.filter, {onlyUid: dt ? dt.uid : -1});
          if(v.xOf) spec.filter = Object.assign(spec.filter, {costLe: n._x || 0, costGe: n._x || 0});
          if(!PR.promptPickAskable(PR.promptPickPool(act(n), spec), spec)){
            n = L(n, `${srcName}: ${dt && dt.name ? dt.name : "the declared target"} is no longer a legal target `
                   + "— the ability fizzles for it. What was paid stays paid.");
            return;
          }
        }
        else if(v && v.xOf){
          /* AN X NO DOOR DECLARED prices nothing (v2.04: inert, never free) */
          n = L(n, `${srcName}: X was never declared — nothing is returned.`);
          return;
        }
        delete spec.tgt; delete spec.xOf;
        n.promptQ = [...(n.promptQ||[]), spec];
      }
      /* RELOAD — CR: only legal while the arsenal is EMPTY, and no type
         filter (any card in hand). A real choice, so it queues a `pick`
         prompt like the other optional zone-moves rather than auto-picking
         — nothing about which card to reload is implied by the rest of the
         card's text the way Charge's colour preference was. */
      /* RELOAD (P5g4): optional, only into an EMPTY arsenal (`arsEmpty` reads every arsenal zone), face-down. Driven in test/cr8d.test.js.
         CR 8.5.23 (verbatim): "Reload is an optional discrete effect. To reload a card, if the player's arsenal is
            empty and they choose to do so, move it from the player's hand to their arsenal face-down."
         CR 8.5.23a (verbatim): "If the player has two or more arsenal zones, all of those arsenal zones must be empty
            for the player's arsenal to be considered empty." */
      else if(k==="reload"){
        if(!arsEmpty(act(n))){ n = L(n, `${srcName}: ${sp(act(n))} arsenal isn't empty — Reload needs it clear.`); return; }
        if(!act(n).hand.length){ n = L(n, `${srcName}: ${sp(act(n))} hand is empty — nothing to reload.`); return; }
        n.promptQ = [...(n.promptQ||[]), {tag:"pick", side:actorOf(n), src:srcName,
          zone:"hand", to:"arsenal", min:0, max:1,
          title:"Reload: put a card face down into your arsenal?",
          hint:MAY}];
      }
      /* RULING: the card flips and BECOMES Inner Chi, returning to hand
         instead of the graveyard. Inner Chi is a real database card. */
      /* STASHED, NOT APPLIED (v4.82) — `_selfDestruct`'s shape. Transcend
         is printed LAST on every card that carries it, and it is what the
         card does INSTEAD of going to the graveyard, so the flip happens
         where the card is filed. It used to mint Inner Chi here, and
         `execute`'s condition loop runs before the card's ops (v3.60), so
         the feed said "transcends" before the card was even played — and
         Rising Sun, Setting Moon's "draw a card, then put a card from your
         hand on the bottom of your deck" offered the Chi it had not made
         yet as the card to put back. */
      else if(k==="transcend"){
        const chi = resolveEntry(db, {name:"Inner Chi", p:0, code:null, q:1});
        if(!chi.resolved){ n = L(n, `${srcName}: Inner Chi not found in the database.`); return; }
        n._transcended = true;
      }
      /* RULING (Reaping Blade): the hero ahead on life can't gain any */
      else if(k==="lifeLock"){ actMut(n).lifeLock = true; n = L(n, "Life-gain locked while a hero is ahead on life."); }
      /* RULING (Pyroglyphic Protection): prevents arcane PER SOURCE, unlike
         ward/awd which is one draining pool. Runechants are separate sources. */
      else if(k==="arcShield"){ actMut(n).arcShield = (act(n).arcShield||0)+v; hear({k:"pool", to:actorOf(n), src:srcName, pool:"arcShield", n:v}); n = L(n, `Arcane shield ${act(n).arcShield} — that much off EVERY arcane source, not a pool.`); }
      else if(k==="selfDestruct"){ n._selfDestruct = v; }
      /* "…ENTERS THE ARENA WITH A +1{p} COUNTER" (v3.57). STASHED, NOT
         APPLIED: the card is not on the board yet when this runs, so the
         board-placement site stamps it — the same shape `_selfDestruct`
         has used since v3.07. Applying it here would key the counters map
         by a uid whose permanent never arrives if the play is refused
         further down. */
      else if(k==="ctrSelf"){ n._ctrSelf = v; }
      /* ---- "RETURN THIS TO ITS OWNER'S HAND" (v4.64) -------------------
         Roaring Beam. STASHED, NOT APPLIED — `transcend`'s shape exactly:
         the card has not reached the zone it is leaving when its own ops
         run, so `execute` files it into the HAND instead of the graveyard
         at the one site that files it. Only the resolving card can be
         "this", so a caller that did not name one refuses. */
      else if(k==="returnSelf"){
        if(!srcCard){ n = L(n, `${srcName}: nothing to return.`); return; }
        n._returnSelf = srcCard.uid;
      }
      /* ---- CHARGE, AS AN EFFECT (v4.64) ---------------------------------
         "(Put a card from your hand under your hero.)" — SBL032's reminder
         text. Every other charge in the pool is an additional COST, settled
         before the card resolves (v4.33); this one is MANDATORY and
         happens after, so it is a PICK out of the hand into the soul,
         queued — never inline — so the card has finished resolving and,
         for Roaring Beam, is already back in the hand it may be charged
         from. `charge: true` rides on the spec so `applyAnswer` credits the
         charge through the same body the cost site uses (`creditCharge`):
         `hist.charged` for "if you've charged this turn", and the charged
         card's OWN "when this is charged to your soul" trigger. */
      else if(k==="charge"){
        n.promptQ = [...(n.promptQ||[]), {tag:"pick", side:actorOf(n), src:srcName,
          zone:"hand", to:"soul", min:1, max:1, charge:true,
          title:"Charge your soul",
          hint:"Put a card from your hand under your hero."}];
      }
      /* ---- A COUNTER ON THE PERMANENT THE ABILITY BELONGS TO (v4.63) ----
         Plasma Barrel Shot: "…put a steam counter on it", where "it" is the
         Gun. NOT `ctrSelf`, which stamps a card ENTERING the arena at the
         board-placement site; this piece is already there, so the counter
         lands now, in the one `counters` bag keyed by the piece's uid —
         which is what the swing's `needSteam` cost spends. */
      else if(k==="ctrSrc"){
        const u = P.abSourceUid(act(n), srcCard);
        if(u == null){ n = L(n, `${srcName}: nothing to put a counter on.`); return; }
        const cur = (act(n).counters||{})[u] || {};
        actMut(n).counters = {...(act(n).counters||{}), [u]: {...cur, [v.kind]: (cur[v.kind]||0) + v.n}};
        const _pn = String(srcName||"").replace(/ — ability$/, "");
        n = L(n, `${_pn}: ${v.n === 1 ? "a" : v.n} ${v.label} counter${v.n === 1 ? "" : "s"} on it.`);
      }
      /* RULING (Under Loop): recycles on hit instead of hitting the graveyard;
         the combat chain stays open either way. */
      else if(k==="bottomSelf"){
        const pc = n.pend && n.pend.card;
        if(!pc){ n = L(n, `${srcName}: nothing on the chain to recycle.`); return; }
        n = liftSelf(n, pc);
        actMut(n).deck = [...act(n).deck, pc];
        n = L(n, `${pc.name} loops under — bottom of ${sp(act(n))} deck instead of the graveyard.`);
      }
      /* ---- FREEZE (Cold Snap) --------------------------------------
         RULING 2026-07-25: "if they don't pay the player gets a pop up and
         they can choose the arsenal or an ally - whatever they choose
         cannot be played or activated until the start of your next turn."

         The candidates span TWO zones — the opponent's arsenal and their
         allies — so they are supplied to `prompts.js` rather than read
         from one, the way an attack-target's already are. The choice is
         the FREEZING player's, so the sheet is addressed to the actor.
         An empty list queues nothing; a SINGLE legal choice still opens a
         one-card sheet, because a pick refuses only an empty pool — the
         earlier claim that it skipped itself was never true of a pick.

         WHAT FREEZE STOPS, honestly: a frozen arsenal card cannot be
         played — `parser.playableFromZone` refuses it on both boards. The
         "or activated" half has nothing to bite on yet, because allies do
         not attack (see judge.js's module header); the stamp is on the
         entry and will be read the moment they do. */
      else if(k==="freeze"){
        /* FREEZE (P5g4b). Driven in test/cr8e.test.js and test/freeze.test.js.
           CR 8.5.34 (verbatim): "Freeze is a continuous effect. To freeze an object, that object cannot be played and
              its abilities cannot be activated for the duration of the effect."
           CR 8.5.34a (verbatim): "The player that controls the effect is considered to have frozen an object, and the
              object is considered to be frozen. The object can be unfrozen by an effect." The stamp `_frozenBy`
              records the freezing seat; the start of that seat's next turn unfreezes it.
           CR 8.5.34b (verbatim): "If a freeze effect already applies to an object, a new freeze effect that would
              apply to that object does not fail." So a frozen card stays a candidate here. */
        /* THE ACTOR HERE IS THE DECLINING HERO, not the caster. `payOr`'s
           `elseOps` are actor-relative to the side that was ASKED — that
           is the actor a prompt resolves at, and it is the whole reason
           the else-branch can say "they discard a card" without naming a
           seat. So the objects to freeze are `act`'s ("freeze a card in
           THEIR arsenal", where "their" is the target hero), and the
           CHOICE belongs to the other seat, who played Cold Snap.

           Written the other way round first, it read the caster's own
           board and reported "Iyslander has nothing to freeze". */
        const fs = actorOf(n);                   /* the target hero — theirs is frozen */
        const chooser = 1-fs;                    /* the Cold Snap player chooses */
        const sd = act(n);
        const cands = [];
        if(sd.arsenal) cands.push({...sd.arsenal, _frz:{kind:"arsenal", uid:sd.arsenal.uid}});
        (sd.board||[]).filter(b => b && b.kind==="ally" && b.card)
          .forEach(b => cands.push({...b.card, _frz:{kind:"ally", uid:b.uid}}));
        if(!cands.length){ n = L(n, `${srcName}: ${sd.name} has nothing to freeze — no arsenal, no allies.`); return; }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"pick", side:chooser, src:srcName, cards:cands, min:1, max:1,
          freezeSide: fs,
          title:`Freeze one of ${sp(sd)} objects`,
          hint:`It cannot be played or activated until the start of your next turn.`}];
      }
      /* BANISHED CARDS GO TO THE BANISHED ZONE (v4.82). This used to slice
         the card off their deck and file it NOWHERE — a card in no zone,
         which `invariants.js` cannot see (a card in TWO zones is an error;
         one in none falls out of the census silently, v4.23). The zone is
         public, and Art of Desire's own trigger asks what was banished.

         "WHENEVER THIS BANISHES A RED CARD, …" rides on the op as `op[2]`,
         paired by `fxParse` with the card's own banish (the only thing that
         can make "this" banish anything). It is answered off the banished
         card's printed PITCH, and it is the attacker's: the actor here is
         the seat whose swing hit. */
      /* THE SEAT'S OWN DECK (v6.40) — Pull from Beyond (staged). The same
         move as the one below, one seat over; the zone is public, so the
         card is named. "If it's red, …" rides as `op[2]` and is answered
         off the banished card's printed PITCH, here, where "it" exists. An
         empty deck banishes nothing and so pays nothing. */
      /* TRAVERSE (v6.44) — CR 8.5.60, one body: `traverse` below. `v.from` is
         the face whose ability generated the effect (CR 8.5.60a). */
      else if(k==="traverse"){
        const t = traverse(n, actorOf(n), db, v && v.from);
        n = Object.assign(n, {builds: t.game.builds});
        n = L(n, t.msg);
      }
      /* A BANISH RIDER PAYS FOR WHAT THIS BANISH TOOK (P5g3), `take`, never a card already in the zone. Driven in test/cr8c.test.js.
         CR 8.5.1a (verbatim): "Putting an object into the banished zone because of a rule or effect other than banish
            is not considered banishing that object." */
      else if(k==="banTop"){
        const take = act(n).deck.slice(0,v);
        if(!take.length){ n = L(n, `${srcName}: ${sp(act(n))} deck is empty — nothing is banished.`); return; }
        actMut(n).deck = act(n).deck.slice(take.length);
        actMut(n).banish = [...take, ...(act(n).banish || [])];
        n = L(n, `${srcName}: ${take.map(c=>c.name).join(", ")} banished off the top of ${sp(act(n))} deck (${act(n).deck.length} left).`);
        const rider = op[2];
        if(rider && (rider.ops || []).length){
          take.forEach(c => {
            if((c.pitch || 0) === rider.pitch){
              n = L(n, `${srcName}: ${c.name} is ${rider.word} — it pays out.`);
              n = runOps(n, rider.ops, srcName);
            } else n = L(n, `${srcName}: ${c.name} is not ${rider.word} — nothing more.`);
          });
        }
      }
      else if(k==="foeBanishTop"){
        const take = foe(n).deck.slice(0,v);
        if(!take.length){ n = L(n, `${srcName}: ${sp(foe(n))} deck is empty.`); return; }
        foeMut(n).deck = foe(n).deck.slice(take.length);
        foeMut(n).banish = [...take, ...(foe(n).banish || [])];
        n = L(n, `${srcName}: ${take.map(c=>c.name).join(", ")} banished off the top of ${sp(foe(n))} deck (${foe(n).deck.length} left).`);
        const rider = op[2];
        if(rider && (rider.ops || []).length){
          take.forEach(c => {
            if((c.pitch || 0) === rider.pitch){
              n = L(n, `${srcName}: ${c.name} is ${rider.word} — it pays out.`);
              n = runOps(n, rider.ops, srcName);
            } else n = L(n, `${srcName}: ${c.name} is not ${rider.word} — nothing more.`);
          });
        }
      }
      /* `firstAtkBuff` IS GONE (v4.83). It fired once, when The Suspense is
         Killing Me was PLAYED, for a line that prints "each turn"; the
         static is `fx.firstAtk` now, read at the attack's declaration. */
      /* DIRECT DAMAGE GOES THROUGH THE ONE CHOKE POINT TOO (v4.35) —
         v2.74's sentence one prevention family over. That version made
         `arcaneHit` the single place arcane damage lands, because a bare
         `foeMut(n).hp -= total` right here is why arcane ward, the shield,
         Arcane Barrier and Spellvoid were ALL dead: there was nowhere for
         a prevention to stand. The general prevention had the same hole.
         Boom Grenade's 4, Danger Digits' 1, Arakni's dagger drain and a
         clash payoff all arrive here. */
      /* DEAL (P5g3): the hero loses that much life, and the damage is the source's controller's (`creditHeroDmg`). Driven in test/cr8c.test.js.
         CR 8.5.3 (verbatim): "Deal is a discrete effect. To deal damage to an object, that object loses {h} equal to
            the damage dealt. Only living-cards may be targeted."
         CR 8.5.3a (verbatim): "If an object loses life from being dealt damage, the ability that generated the damage
            effect, the ability's source, and that source's controller, are considered to have dealt that damage. If
            the effect specifies the source of the damage, that source and its controller are considered to have dealt
            that damage instead." */
      else if(k==="dmg"){
        n = plainHit(n, 1 - actorOf(n), v, srcName, "plain");
      }
      /* LIFE LOSS IS NOT DAMAGE (S-4, QA-A). "They lose 1{h}" (Searing Shot,
         Arakni, Tarantula) read as `dmg`, so prevention could eat it and the
         feed said "1 damage". CR 8.5.12a (verbatim, rules.fabtcg.com): "If a
         living-card lose {h}, its life total is decreased by the specified
         amount." CR 8.5.12b: "Losing life is not considered as damage being
         dealt, unless it is the result of a damage effect.[8.5.3] Losing life
         is not considered as a hit…" So: no `preventDamage`, no hit, its own
         verb. The opposing hero, as every "they / target hero" payload here. */
      else if(k==="loseLife"){
        const amt = Math.max(0, v || 0);
        if(amt > 0) foeMut(n).hp -= amt;
        hear({k:"lose", by:actorOf(n), to:1-actorOf(n), src:srcName, n:amt});
        n = L(n, `${srcName}: ${sv(foe(n), "lose")} ${amt} life — life loss, not damage, so nothing prevents it.`);
      }
      /* RULING (Pouncing Paws): mint a real card into the banished zone,
         playable this turn only. Resolved from the database like any card. */
      /* "INTIMIDATE TARGET HERO" ON A NON-ATTACK (S-2) — Sadistic Scowl. The
         target is the opposing hero, as every "target hero" payload here
         reads it (CR 8.5.10b: with no player named it is a targeted effect). */
      else if(k==="intimidate"){
        const _it = intimidateFoe(n); n = _it.game;
        n = L(n, `${srcName}: intimidate — ${_it.note}`);
      }
      /* CREATE A CARD (P5g4c): Pouncing Paws' Crouching Tiger, made in the banished zone. Driven in test/cr8f.test.js.
         CR 8.5.40 (verbatim): "Create is a discrete effect. To create a card in a zone, produce the specified card and
            put it in that zone."
         CR 8.5.40a (verbatim): "The properties of a created card, specified by name (and pitch if any), are defined by
            the properties printed on that card." — the database record, never a hand-written stat line.
         CR 8.5.40b (verbatim): "A card that is created does not exist before being created. The created card does not
            have to be included in a player's card-pool to be created." — a fresh uid; the deck list is never asked.
         CR 8.5.40c (verbatim): "A card is put into the zone as it is created. Effects that trigger from the card
            entering the zone trigger as though the card was created first, then entered the zone. If an effect
            applies to the created card as it is created, it applies to it as it enters the zone." — the play-this-turn
            stamp rides in on the card itself, and `hist.made` (Fluid Motion's "if you've created a card") counts it. */
      else if(k==="mkBanish"){
        const rec = resolveEntry(db, {name:v, p:0, code:null, q:1});
        if(!rec.resolved){ n = L(n, `${srcName}: no card named "${v}" in the database.`); return; }
        const made = {...rec, name: rec.dbName || rec.name, uid:"mk"+tokSeq(), _playTurn:n.turn};
        actMut(n).banish = [made, ...act(n).banish];
        actMut(n).hist = {...act(n).hist, made:(act(n).hist.made||0)+1};
        /* THE DATABASE'S NAME AND THE SEAT'S POSSESSIVE (v5.28, QUEUE N10): the
           parse captures the name lowercased ("crouching tiger"), and a
           hand-rolled "your" is wrong in a feed both seats read (v2.83). */
        n = L(n, `${rec.dbName || rec.name} springs into ${sp(act(n))} banished zone — playable this turn (${clean(rec.tx||"").split("\n")[0]}).`);
      }
      else if(k==="namedBuff"){
        actMut(n).namedBuff = {name:norm(v), amount:op[2]||0}; hear({k:"named", to:actorOf(n), src:srcName});
        n = L(n, `${srcName}: ${sp(act(n))} next ${v} this turn gets +${op[2]||0} power.`);
      }
      /* "EACH OPPONENT DESTROYS AN AURA PERMANENT THEY CONTROL" (v3.18).
         Condemn to Slaughter's rider, and it is THEIR choice which aura
         goes — so this opens a prompt addressed to the other seat rather
         than picking for them. `applyAnswer` ends in `openPrompt`, so a
         prompt queued from inside a rider's ops opens the way any other
         does; without that this would need the caller's help.

         `min:1` because the destruction is MANDATORY once the cost is
         paid — there is no "you may" in the rider. `buildPrompt` returns
         null on an empty zone, so an opponent controlling no aura simply
         skips it, which is the card doing nothing rather than the seat
         declining. The feed says which, because "nothing happened" and
         "they chose not to" are different lessons. */
      /* ---- TAP A HERO (v3.48) ----------------------------------------
         RULING (user, 2026-08-25): a tapped hero "cannot be tapped again
         to pay a cost", and that is the WHOLE consequence — the ruling
         adds that most heroes are otherwise unaffected, so anything more
         would be inventing a rule the card does not print.

         Of the pool's fifteen heroes only three print a `{t}` cost on
         themselves — Bravo, Gravy Bones and Lyath — so for the other
         twelve this is deliberately a no-op that still reads correctly.
         The feed says so, because "nothing happened" and "nothing was
         supposed to happen" are different lessons. */
      else if(k==="tapFoeHero" || k==="tapSelfHero"){
        const side = k==="tapSelfHero" ? actorOf(n) : 1-actorOf(n);
        const mut = side===actorOf(n) ? actMut : foeMut;
        const who = n.sides[side];
        /* THE BUILD OF THE TAPPED SIDE, not the actor's. `tapFoeHero`
           taps the OTHER seat, so `bAct` here would ask whether the
           tapper's hero has a {t} ability — the wrong hero, and right by
           accident only in the `tapSelfHero` branch. */
        const wb = side===actorOf(n) ? bAct(n) : bFoe(n);
        if(who.heroTapped) n = L(n, `${srcName}: ${who.name} is already tapped.`);
        else {
          mut(n).heroTapped = true;
          n = L(n, `${srcName}: ${who.name} taps`
                 + (P.tapsToActivate((wb.heroRec||{}).tx || "")
                    ? ` — their {t} ability is locked until they untap.`
                    : ` — which for ${who.name} costs them nothing they were using.`));
        }
        /* THE ALLY HALF IS WHY THE CARD IS PLAYED. Allies tap to attack
           (v3.44), so tapping theirs stops a swing — where tapping the
           hero mostly does not. One printed sentence, one op. */
        if(op[2] && op[2].allies){
          const board = (n.sides[side].board||[]);
          const live = board.filter(b => b && G.isAlly(b) && !b.spent);
          if(live.length){
            mut(n).board = board.map(b => (b && G.isAlly(b)) ? {...b, spent:true} : b);
            n = L(n, `${srcName}: ${live.length} all${live.length===1?"y is":"ies are"} tapped — they cannot attack this turn.`);
          } else n = L(n, `${srcName}: ${who.name} controls no untapped ally.`);
        }
      }
      /* ---- UNTAP AN ALLY YOU CONTROL (v3.47) ------------------------
         `{t}` is what an ally spends to attack (v3.44), so an untap buys
         a SECOND attack and is the only way an ally swings twice.

         "IT" IS THE ALLY. op[2] carries the schedule the card's second
         sentence prints — "destroy IT at the beginning of the end phase"
         — because the source (Scuttle Toes) was already destroyed to pay
         the cost, so a `selfDestruct` there would land on nothing and the
         drawback would be free. The parser holds it back for exactly
         this, the same way `arsenalPut.stamp` does (v2.33).

         A DEAD TAP IS REFUSED BY NAME (v3.39). With no ally to untap the
         ability does nothing and says so, rather than opening an empty
         sheet after spending the cost. */
      else if(k==="untapAlly"){
        const mine = (act(n).board||[]).filter(b => b && b.card && G.isAlly(b));
        if(!mine.length){ n = L(n, `${sv(act(n), "control")} no ally — nothing to untap.`); }
        else {
          /* CALLER-SUPPLIED CANDIDATES, NOT A ZONE + FILTER. `prompts.js`
             says a zone it was not really read from "is a feed line that
             lies" — with `zone:"board"` and no `to` the sheet reported
             "Swabbie revealed from board", and this is a TARGET choice,
             not a reveal. Cold Snap's freeze supplies candidates for the
             same reason.

             It is also more precise: `G.isAlly` reads the board ENTRY's
             kind, which is the authority, where a `{tt:"ally"}` filter
             re-asks the question of the printed type line. */
          n.promptQ = [...(n.promptQ||[]), {
            tag:"pick", side:actorOf(n), src:srcName,
            cards: mine.map(b => b.card), min:1, max:v||1,
            /* NO `to` — the ally stays in the arena. `untapStamp` is DATA
               the answer applies, the `arsStamp` lesson: a spec only
               carries fields `buildPrompt` knows about. */
            untapStamp: op[2] || {},
            title:`Choose an ally to untap`,
            hint:(op[2]||{}).sd === "end"
              ? `It can attack again, and is destroyed at the beginning of the end phase.`
              : `It can attack again this turn.`}];
        }
      }
      else if(k==="foeDestroyAura"){
        const fs = 1 - actorOf(n);
        const auras = (n.sides[fs].board||[]).filter(b => b && b.card && /aura/i.test(b.card.tt||""));
        if(!auras.length){
          n = L(n, `${sv(foe(n), "control")} no aura — nothing to destroy.`);
        } else {
          n.promptQ = [...(n.promptQ||[]), {
            tag:"pick", side:fs, src:srcName,
            zone:"board", to:"grave", filter:{tt:"aura"}, min:1, max:v||1,
            title:"Destroy an aura you control",
            hint:"Not optional — " + act(n).name + " condemned it."
          }];
        }
      }
      /* the dummy holds a hand now, so showing it is real information */
      else if(k==="foeReveal"){
        /* both players saw the hand: every card in it is KNOWN until the hand
           changes in private (judge.js clearKnown, engine/view.js) */
        if(foe(n).hand.length) foeMut(n).hand = foe(n).hand.map(c => G.markKnown(c, "_kh"));
        n = L(n, foe(n).hand.length
          ? `${sv(foe(n), "show")} a hand: ${foe(n).hand.map(c=>c.name).join(", ")}.`
          : `${sp(foe(n))} hand is empty — nothing to show.`);
      }
      /* LYATH'S CLAUSE 2 RIDER (v3.78). A TURN WINDOW, not a charge — it
         is not spent by the first defender, because "this turn" says
         every action card he declares gets it. It ACCUMULATES rather
         than being assigned: two sources in one turn stack, and an
         assignment would silently drop the second. */
      else if(k==="defActBuff"){
        actMut(n).defActionBuff = (act(n).defActionBuff||0) + v;
        n = L(n, `${act(n).name}: defending action cards get +${v}{d} for the rest of this turn.`);
      }
      /* A STANDING ATTACK GRANT, WITH A WINDOW (v3.87) — Night's Embrace.
         "Your attacks with stealth get +1{p} this turn."

         IT IS NOT `buffQ`. That grants "your NEXT attack" and is SPENT by
         the card it lands on; this applies to EVERY matching attack until
         its window closes and is never spent. A standing grant consumed
         by the first swing is weaker than printed; a single-shot grant
         left standing is stronger — v3.30's debuff/restriction split, one
         grant over.

         IT ACCUMULATES rather than being assigned, or a second source is
         silently dropped (v3.78's rule for the defensive twin).

         `until` IS THE PRINTED WINDOW, read off the card and carried, so
         `beginEndPhase` and the close step each drop only their own. */
      /* EACH HERO PUTS THEIR TOP CARD IN THEIR ARSENAL (v3.88) — Concoct
         Disorder, the pool's only cross-seat zone move.

         IT IS ONE OP FOR BOTH SEATS, not two. "2 or more cards are put
         into arsenals THIS WAY" counts across them, and two ops could not
         answer that without threading a total between them — state no op
         carries. `_arsWay` is the trace, beside `_discWay` and `_dmgWay`
         and cleared with them (v3.61: check for the trace before you
         build one; here there was none).

         IT IS SEAT-ABSOLUTE, NOT ACTOR-RELATIVE. "Each hero" names both
         players, so the loop runs over `sides` rather than through
         `act`/`foe` — the one op in this file that is deliberately not
         written from the actor's point of view, because the card is not.

         AN ARSENAL WITH NO ROOM PUTS NOTHING, and so does an empty deck.
         Both are the reason the count can be 0 or 1 rather than always 2,
         which is the whole of what the condition asks.

         FACE-DOWN, and read rather than defaulted (v3.69): reading this
         as face UP fires every arrow's put-face-up trigger for both
         seats, off an attack that never says so. */
      else if(k==="eachArsPut"){
        let put = 0;
        const sides = n.sides.slice();
        /* A LOG LINE IS READ BY BOTH SEATS, SO IT NAMES THE SEAT (v2.83)
           — and seat 0's name is literally "You", so the verb agrees with
           it the way every other second-person line in this file does. */
        const who = i => ((n.sides||[])[i]||{}).name || "seat " + i;
        const verb = (i, s2, p2) => /^you$/i.test(who(i)) ? s2 : p2;
        const poss = i => /^you$/i.test(who(i)) ? "your" : "their";
        for(let i = 0; i < 2; i++){
          const sd = sides[i] || {};
          if(P.arsFree(sd) <= 0){ n = L(n, `${who(i)}: the arsenal is full — nothing is put.`); continue; }
          if(!(sd.deck || []).length){ n = L(n, `${who(i)}: no deck left to put from.`); continue; }
          const top = sd.deck[0];
          sides[i] = Object.assign({}, sd, {deck: sd.deck.slice(1), arsenal: top});
          put++;
          n = L(n, `${who(i)} ${verb(i, "put", "puts")} the top card of ${poss(i)} deck face-down into ${poss(i)} arsenal.`);
        }
        n = Object.assign({}, n, {sides});
        n._arsWay = (n._arsWay || 0) + put;
      }
      /* DESTROY THE TOP CARD OF YOUR OWN DECK (v3.90) — the mill half of
         the two watery-grave cards' modal cost.

         IT REACHES THE GRAVEYARD, turn-stamped like every other path in
         (v3.54) — a destroyed card is not banished, and `_gy` answers the
         whole "…this turn" family, which for these two heroes is the
         point: Gravy Bones plays watery-grave cards OUT of the graveyard.

         `_costWay` RECORDS WHAT THE COST CONSUMED, which is what "if THAT
         CARD has watery grave" asks. It is a different fact from
         `_discWay` ("what this resolution discarded") — a milled card was
         never discarded — so it is a second record of a second thing
         rather than the duplication v3.61 warns about, and the discard
         branch feeds BOTH. */
      else if(k==="deckDestroy"){
        const take = act(n).deck.slice(0, v);
        if(!take.length){ n = L(n, `${act(n).name}: no deck left to destroy from.`); }
        else {
          actMut(n).deck = act(n).deck.slice(v);
          actMut(n).grave = [...gy(n.turn, ...take), ...act(n).grave];
          n._costWay = [...(n._costWay||[]), ...take];
          n = L(n, `${srcName}: ${take.map(c=>c.name).join(", ")} destroyed off the top of the deck.`);
        }
      }
      else if(k==="markedFoeNext"){
        /* LAY LOW (v6.47): "If the attacking hero is marked, their next attack this turn gets
           -N{p}." Asked as the card resolves; the defence reaction's controller is the actor,
           so the attacking hero is `foe`. Their `buffNext` is spent by their next attack's
           declaration (`execute`) and swept with the turn's grants (`beginEndPhase`). */
        if(foe(n).marked){
          foeMut(n).buffNext = (foe(n).buffNext || 0) + v; hear({k:"next", to:1-actorOf(n), by:actorOf(n), src:srcName, n:v});
          n = L(n, `${srcName}: ${foe(n).name} is marked — their next attack this turn gets ${v}{p}.`);
        } else n = L(n, `${srcName}: ${foe(n).name} is not marked — nothing more.`);
      }
      else if(k==="foeAtkBuff"){
        /* THE OPPONENT'S ATTACKS, WEAKENED (v6.47, Herald of Victoria): "until end of turn,
           attack action cards your opponents control get -N{p} while attacking and
           defending". A standing entry on the OTHER seat's `atkBuff` (swept with "this turn"
           grants by `beginEndPhase`), applied while attacking by `linkPumps` and, because it
           says `def`, to that seat's declared wall where a defender's power is read
           (`afterDefenders`, phantasm). */
        foeMut(n).atkBuff = [...(foe(n).atkBuff || []), {amt: v, q: op[2] || null, until: op[3] || "turn", def: true}];
        hear({k:"grant", by:actorOf(n), src:srcName, e:foe(n).atkBuff[foe(n).atkBuff.length-1]});
        const who = op[2] ? P.qualLabel(op[2]).replace(/^an? /, "") : "attack";
        n = L(n, `${srcName}: ${sp(foe(n))} ${who}s get ${v}{p} while attacking or defending this turn.`);
      }
      else if(k==="atkBuff"){
        /* A MULTIPLIED GRANT IS RESOLVED ONCE, HERE (v4.56). `op[4]` is a
           `PER_COUNT` countable and V of the Vanguard's counts what this
           card's own additional cost just charged — a past event, fixed at
           the moment the grant is made — so the ENTRY stores the resolved
           number and its shape does not move (no `WIRE_V` for this half).
           A countable re-counted at each attack would answer the same on
           every one of them and be a second record of it (v3.61). */
        const mult = op[4] ? powPer(n, op[4]) : 1;
        const amt  = v * mult;
        const who  = op[2] ? P.qualLabel(op[2]).replace(/^an? /, "") : "attack";
        /* AT A COUNT OF ZERO THE CARD GRANTS NOTHING, and it SAYS SO.
           v4.48's whole finding is that the old readers granted a flat +1
           at a count of 0 — a point the card does not print — so pushing a
           `+0{p}` entry here would be that bug wearing an entry, and it is
           also a no-op wearing a number (v3.55). In a training sim the feed
           is the lesson (v3.60): a player who declined the charge has to be
           told that is why the pump did not arrive. */
        if(amt <= 0){
          n = L(n, `${act(n).name}: ${srcName} grants nothing — `
                 + `its bonus counts something there is none of.`);
        } else {
          actMut(n).atkBuff = [...(act(n).atkBuff||[]),
                               {amt, q: op[2] || null, until: op[3] || "turn"}];
          hear({k:"grant", by:actorOf(n), src:srcName, e:act(n).atkBuff[act(n).atkBuff.length-1]});
          n = L(n, `${act(n).name}: every ${who} gets +${amt}{p} `
                 + (op[3] === "chain" ? "for the rest of this combat chain." : "this turn."));
        }
      }
      /* TOPSY TURVY (v4.65) — "until end of turn, if one or more cards
         would be put on top of a deck, instead they're put on the bottom".
         GAME STATE, because "a deck" names no seat; the value is the
         source's NAME so the end-phase sweep can say what ended. Every
         deck-top writer asks `parser.deckTopTo`. */
      else if(k==="deckFlip"){
        n.deckFlip = srcName || "a replacement";
        n = L(n, `${String(srcName||"").replace(/ — ability$/, "")}: until end of turn, a card that would be put on top of a deck is put on the bottom instead.`);
      }
      else if(k==="costTax"){ n.costTax = (n.costTax||0)+v; n = L(n, `Cards cost ${n.costTax} more for the rest of this turn.`); }
      else if(k==="dracNext"){ actMut(n).dracNext = true; n = L(n, `${srcName}: ${sp(act(n))} next attack this chain counts as Draconic.`); }
      /* FEALTY'S GRANT (v5.53) — the next CARD played this turn, spent by
         it in `execute`, swept with the "this turn" grants at the end phase. */
      else if(k==="dracCard"){ actMut(n).dracCard = true;
        n = L(n, `${String(srcName||"").replace(/ — ability$/, "")}: ${sp(act(n))} next card this turn is Draconic.`); }
      /* THE STANDING GRANT (v4.19) — never spent, so it is NOT the field
         above with a different name. `linkPayload` spends `dracNext` and
         deliberately leaves this one alone; `closeChainGrants` expires
         both, because both print "this combat chain". */
      else if(k==="dracChain"){ actMut(n).dracChain = true;
        /* A LOG LINE IS READ BY BOTH SEATS, SO IT NAMES ONE (v2.83, v4.15).
           The `dracNext` line above says "Your" and is part of the pinned
           second-person debt; a new line must not grow it. `sv` takes the
           SIDE, so seat 0 reads "You have" and seat 1 reads "Fai has". */
        n = L(n, `${sv(act(n), "have")} Draconic attacks for the rest of this chain.`); }
      /* CR 8.5.57 (verbatim): "The crowd cheers/boos is a discrete effect. The player that is cheered/booed is
            considered to be cheered/booed." Driven in test/cr8e.test.js. The pool's only cheer is Prime the Crowd's
         "each Revered hero", and no pool hero is Revered, so 8.5.57a (cheered AND booed) never arises:
         tools/approx.js `cheer-never-happens`. */
      else if(k==="boo"){
        actMut(n).hist = {...act(n).hist, booed:(act(n).hist.booed||0)+1};
        /* NAMED, AND TRUE (v5.28, QUEUE N9). It said "the crowd boos you" in
           a feed both seats read, and "your Bravo cards know it" — no pool
           card prints "Bravo". What reads a boo is the turn record. */
        n = L(n, `${sv(act(n), "hear")} the crowd boo — Reviled this turn.`);
        /* LYATH: "Whenever the crowd boos you, create a Might token." Reuses
           the generic "token" op rather than duplicating the board-mint
           logic — a token is a card, resolved once, in one place. */
        if(bAct(n).lyathBoo) n = runOps(n, [["token","Might",1,"self"]], "Lyath");
      }
      else if(k==="mark"){
        /* CR 9.3.1: "Marked is a special condition that a hero may have." CR 9.3.2: "A hero is marked if an
           effect causes them to be marked". CR 9.3.2a: "If an effect would cause a marked hero to become
           marked, they continue to be marked." Driven in test/cr5.test.js. */
        /* CR 8.5.50 (verbatim): "Mark is a discrete effect. To mark a hero, that hero has the marked condition."
           Driven in test/cr8e.test.js. */
        foeMut(n).marked = true;
        n = L(n, `${foe(n).name} is marked — a qualifier ${sp(act(n))} Assassin cards can read.`);
      }
      /* RULING (Ravenous Rabble): both players see the reveal, and the attack
         shifts by the revealed card's PITCH. The card stays on top. */
      /* LOOK AND REVEAL (P5g3): neither moves the card; a look tells the looker alone. Driven in test/cr8c.test.js.
         CR 8.5.11b (verbatim): "If a player looks at a private object, it does not become a public object and it is
            not put into another zone."
         CR 8.5.17 (verbatim): "Reveal is a discrete effect or continuous effect. To reveal a private object, make it
            public, then make it private again."
         CR 8.5.17c (verbatim): "Revealing a private object does not change its position in the deck (if it's in the
            deck) or put it into another zone." */
      else if(k==="reveal"){
        /* WHOSE DECK IS THE OP'S FOURTH ELEMENT (S-item): "foe" is the
           opposing hero's, chosen off "target hero's deck"; absent, the
           actor's own, as every "your deck" reveal and look prints. */
        const owner = op[3] === "foe" ? foe(n) : act(n);
        const top = owner.deck[0];
        if(!top){ n = L(n, `${srcName}: ${op[3] === "foe" ? sp(foe(n)) + " deck" : "deck"} is empty — nothing to ${op[2] === "look" ? "look at" : "reveal"}.`); return; }
        /* A LOOK is not a reveal (HIDDEN HANDS H1): the card is shown to the
           seat that looked and nobody else. `revealed` carries `_to`, and the
           line naming the card is tagged for that seat alone (`feedTo`);
           the shared line says only that a look happened. */
        if(op[2] === "look"){
          /* `_from` names the OPPONENT's deck a look read (S-item): view.js
             shows that top card to the looker while it stays there, and
             judge.clearKnown forgets the look once that deck changes. */
          n.revealed = {...top, _to: actorOf(n), ...(op[3] === "foe" ? {_from: 1 - actorOf(n)} : {})};
          n = L(n, `${srcName}: ${sv(act(n), "look")} at the top card of ${sp(owner)} deck.`);
          n = toSeat(L(n, `${srcName}: the top card is ${top.name} (pitch ${top.pitch}) — it stays there.`), actorOf(n));
          return;
        }
        n.revealed = top;
        /* both players saw it, and it stays on top: a KNOWN TOP (engine/view.js) */
        actMut(n).deck = G.markTop(act(n).deck);
        n = L(n, `${srcName} reveals ${top.name} (pitch ${top.pitch}) off the top — it stays there.`);
      }
      else if(k==="revPitch"){
        const p = n.revealed ? (n.revealed.pitch||0) : 0;
        if(!n.revealed){ n = L(n, `${srcName}: nothing was revealed, so there is no pitch to read.`); return; }
        n._condSelf = (n._condSelf||0) + v*p;
        n = L(n, `${n.revealed.name} is pitch ${p} — this attack ${v<0?"drops":"gains"} ${Math.abs(v*p)}.`);
      }
      /* THE REVEALED PITCH, SPENT ON A PREVENTION (v3.68). Throw Caution
         to the Wind prints the same "X is the pitch value of the card
         revealed this way" the two Rabbles do, and spends it on ward
         rather than on the attack's power. Same reader, different pool —
         and the reveal is what settles X, so nothing is asked for.

         A REVEAL THAT TURNED UP NOTHING GRANTS NOTHING: an empty deck
         leaves `n.revealed` unset, and a ward of 0 is the honest answer
         rather than a default. Same guard `revPitch` keeps one branch up. */
      else if(k==="revWard"){
        /* CR 6.2.2b (verbatim): "If a layer-continuous effect has variable values (such as X), the values of
           those variables are determined when the continuous effect is generated and do not change thereafter."
           X is read off the revealed card once and banked as a number on the shield. */
        if(!n.revealed){ n = L(n, `${srcName}: nothing was revealed, so there is no pitch to prevent with.`); return; }
        const p = n.revealed.pitch || 0;
        if(p <= 0){ n = L(n, `${n.revealed.name} prints no pitch — nothing is prevented.`); return; }
        /* ONE EVENT, NOT A BUDGET (v5.06) — Throw Caution prints "the next
           TIME you would be dealt damage this turn, prevent X of THAT
           damage", the same shape as Cloud Cover, so it is a shield on
           `wardNext` (windowed by the end-phase sweep, v4.34's point). */
        actMut(n).wardNext = [...(act(n).wardNext || []), {n: p, src: srcName, ops: []}];
        n = L(n, `${n.revealed.name} is pitch ${p} — the next time ${mid(act(n).name)} would be dealt damage this turn, ${p} of it is prevented.`);
      }
      /* RULING (Saltwater Swell): reads the SAME n.revealed the reveal op
         just set (both ops run together in declOps), and if it matches,
         moves the actual top-of-deck card into the pitch zone — the reveal
         op itself only looks, it never moves the card. */
      else if(k==="revColorPitch"){
        /* CR 8.5.44 (verbatim): "Pitch is a discrete effect. To pitch a card, put it into it's owner's pitch zone
              and the player gains assets equal to its pitch." Driven in test/cr8e.test.js. CR 8.5.44a (two or more
              cards) is never printed: tools/approx.js `pitch-many-never-printed`. */
        if(!n.revealed){ n = L(n, `${srcName}: nothing was revealed, so there is nothing to pitch.`); return; }
        if(n.revealed.pitch !== v){
          n = L(n, `${n.revealed.name} isn't ${["","red","yellow","blue"][v]} — stays on top of the deck.`);
          return;
        }
        const top = act(n).deck[0];
        if(!top || top.uid !== n.revealed.uid){ n = L(n, `${srcName}: the deck has moved since the reveal — nothing to pitch.`); return; }
        actMut(n).deck = act(n).deck.slice(1);
        actMut(n).pitch = [...act(n).pitch, top];
        actMut(n).res = act(n).res + (top.pitch||0);
        n = L(n, `${top.name} was ${["","red","yellow","blue"][v]} — pitched (+${top.pitch||0} resource).`);
      }
      /* RULING (Knucklehead): a d6 both players see; base intellect becomes
         the roll, and intellect is the end-of-turn draw. */
      /* ROLL (P5g3): one die, a face from one to its size. Driven in test/cr8c.test.js.
         CR 8.5.18 (verbatim): "Roll is a discrete effect. To roll a die, toss a die to produce a sufficiently random
            orientation, and then the value of the uppermost die face is used as the result of the roll."
         CR 8.5.18b (verbatim): "A die used in a roll must have uniquely distinguishable faces, with each face
            representative of a distinct integer value from one up to, and including, the number of faces on the die;
            and an equal likelihood that it will land face up." */
      else if(k==="roll"){
        /* SEEDED: a die both players see must be the SAME die on both
           clients, and a replay must roll it again identically. */
        const _r = rngRoll(n.rng, v); n.rng = _r.rng; n.lastRoll = _r.v;
        n = L(n, `${srcName}: d${v} comes up ${n.lastRoll}.`);
      }
      /* A BASE NUMBER SET (P5g3): Knucklehead's roll becomes the base intellect. Driven in test/cr8c.test.js.
         CR 8.5.8 (verbatim): "Gets is a continuous effect, referred to as modify, and includes all modifications to
            existing numerical properties. To modify an object, the numerical properties of the object are altered by
            the specified amount."
         CR 8.5.8b (verbatim): "If the effect specifies the object has a base numerical property, the object gains
            that property with the specified base value. If the object already has that numeric property, it sets the
            base value of that property." */
      else if(k==="intRoll"){
        if(!n.lastRoll){ n = L(n, `${srcName}: no die has been rolled — nothing to set.`); return; }
        actMut(n).intWas = act(n).intWas==null ? act(n).int : act(n).intWas;
        actMut(n).int = n.lastRoll;
        n = L(n, `Base intellect is ${act(n).int} until end of turn — that many cards at the draw step.`);
      }
      else if(k==="aim"){
        /* WHERE THE COUNTER GOES IS READ OFF THE OP (v3.72). "Put an aim
           counter on IT" names a different object depending on the card
           that printed it, and only a reader that can see the whole card
           knows which — so `fxParse` decides and this op obeys. Crow's Nest
           means the arrow it just watched go into the ARSENAL; absent a
           destination the counter goes on the attack on the chain, which
           is where the op has always put it. */
        const where = op[2] || "chain";
        const tgtCard = where === "arsenal" ? act(n).arsenal
                      : (n.pend && n.pend.card) || null;
        const tgt = tgtCard ? tgtCard.uid : null;
        if(tgt){ const cur=(act(n).counters[tgt]||{}); actMut(n).counters={...act(n).counters,[tgt]:{...cur,aim:(cur.aim||0)+v}}; }
        n = L(n, tgt ? `${tgtCard.name} takes an aim counter.`
                     : `Aim counter fizzles — nothing ${where === "arsenal" ? "in the arsenal" : "on the chain"} to hold it.`);
      }
      /* A TARGETED COUNTER PUT (v3.53) — the general form of `aim`.

         THE CANDIDATES ARE THE ACTOR'S PERMANENTS: board entries and
         equipped gear, which are the two places a counter can sit. Gear
         is where a steam counter goes (a Hyper Driver is equipment) and
         the board is where an aura is, so a scan of either alone finds
         nothing for half the family — the same lesson v3.33 records for
         Magmatic Carapace, where a board-only scan missed a Chest piece.

         A DESTROYED PIECE IS NOT THERE, so it is not a legal target.

         WITH ONE CANDIDATE IT JUST HAPPENS. A sheet offering a single
         forced choice is a tap that teaches nothing; with two or more the
         choice is real and is put to the player. Addressed to the ACTOR,
         because the permanents are theirs. */
      /* ============================================================
         GLISTEN'S SECOND SENTENCE — A DELAYED WIPE ON THE SIDE (v4.44)

         > "At the beginning of your end phase, remove all +1{p} counters
         >  from weapons you control."

         IT IS NOT `wipeEnd`'s STAMP (v3.66). Sharpen prints "remove all
         +1{p} counters FROM IT" and marks the piece it sharpened; this
         names "weapons you control" and is evaluated when the trigger
         FIRES, so a weapon equipped after Glisten resolved loses its
         counters too and one Glisten never touched is not spared. A stamp
         spares both — weaker than printed, and invisible while the one
         deck that holds it wears a single weapon.

         AND GLISTEN IS AN INSTANT, which is what makes the side record
         load-bearing rather than tidy: played on the opponent's turn the
         counters land now and the wipe waits for its controller's NEXT
         end phase. `beginEndPhase(game, seat)` is already per-seat, so
         that costs nothing.

         IT ACCUMULATES rather than being assigned. Two copies resolve two
         delayed triggers, and the SECOND is a provable no-op because the
         first already removed all of them — but "one pending wipe" is not
         what two resolutions create, and a boolean that silently drops
         the second is a claim about idempotence rather than a reading of
         the card. Measured: Boltyn decks two copies, so the list is
         bounded at two in a turn. */
      /* REMOVE COUNTERS (P5g3): every one at once, one event. Driven in test/glisten.test.js.
         CR 8.5.16 (verbatim): "Remove is a discrete effect. To remove a counter from an object, a specified counter
            ceases to exist on the object."
         CR 8.5.16b (verbatim): "If two or more counters are removed, they are removed simultaneously in a single
            event." */
      else if(k==="ctrEnd"){
        const spec = v || {};
        if(!spec.kind) return;
        actMut(n).ctrEnd = [...(act(n).ctrEnd||[]), spec];
        /* NO VERB TO INFLECT AND NO NOUN HARDCODED (v4.22, v4.43): `sp`
           gives "your" for seat 0 and "Boltyn's" for a named hero, and the
           SUBJECT is the card's own printed phrase — with its "you
           control" inflected for the seat (v5.00): the feed is read by
           BOTH seats, so "weapons you control" at Boltyn's end phase read
           as the reader's own weapons (v2.83). */
        n = L(n, `${srcName}: at the beginning of ${sp(act(n))} end phase, every ${spec.label || spec.kind} counter on ${String(spec.subj || "a permanent").replace(/\byou control\b/, sv(act(n), "control").replace(/^You\b/, "you"))} falls away.`);
      }
      /* PUT A COUNTER (P5g3). Driven in test/cr8c.test.js.
         CR 8.5.14 (verbatim): "Put is a discrete effect. To put a counter onto an object, a specified counter begins
            to exist on the object." */
      else if(k==="ctrPut"){
        const spec = v || {};

        const kind = spec.kind, amt = spec.n || 1;
        const label = spec.label || kind;
        const cands = ctrPutCands(act(n), spec);
        const many = amt > 1;
        if(!cands.length){
          n = L(n, `${srcName}: ${sv(act(n), "control")} nothing that can take ${many ? amt + " " + label + " counters" : "a " + label + " counter"}.`);
          return;
        }
        if(cands.length === 1){
          const t = cands[0], cur = act(n).counters[t.uid] || {};
          actMut(n).counters = Object.assign({}, act(n).counters,
            {[t.uid]: Object.assign({}, cur, {[kind]: (cur[kind] || 0) + amt})});
          n = L(n, `${t.name} takes ${many ? amt + " " + label + " counters" : "a " + label + " counter"} — now ${(cur[kind]||0) + amt}.`);
          if(kind === "pow") hear({k:"ctr", uid:t.uid, by:actorOf(n), src:srcName, n:amt});
          n = ctrLanded(n, t, spec, srcName);
          return;
        }
        /* CALLER-SUPPLIED CANDIDATES AND NO `to` — nothing moves, the
           counters land where the permanent already stands. `ctrStamp` is
           DATA the answer applies, which is `untapStamp`'s shape (v3.47)
           and `arsStamp`'s rule (v2.34): a spec only carries fields
           `buildPrompt` knows about. */
        /* AN ALLOCATION IS A DIFFERENT SHEET (v4.44). `pick` chooses one
           permanent to take ALL of them, which is the printed answer for
           Edict of Steel and Astral Etchings and the WRONG one for
           Glisten: "distribute among any number of weapons" is a split,
           and read as a single target it deletes a printed line of play
           (concentrating four on one weapon where the card permits 2/2).

           IT SITS BELOW THE SINGLE-CANDIDATE FAST PATH, so a forced
           distribution never opens a sheet at all — which is the case
           Boltyn actually faces, because he prints one weapon. */
        /* DISTRIBUTE (P5g4). Driven in test/glisten.test.js.
           CR 8.5.30 (verbatim): "Distribute is a discrete effect. To distribute counters, create the counters if they
              do not exist, and divide and put them on a specified set of objects." */
        if(spec.spread){
          n.promptQ = [...(n.promptQ||[]), {
            tag:"alloc", side:actorOf(n), src:srcName,
            cards:cands, n:amt,
            ctrStamp:Object.assign({kind, label},
                                   spec.wipeEnd ? {wipeEnd:true} : {},
                                   spec.then    ? {then:spec.then} : {}),
            title:`Distribute ${amt} ${label} counters`,
            hint:`Tap a permanent to place one — up to ${amt}, and placing fewer is legal.`}];
          return;
        }
        n.promptQ = [...(n.promptQ||[]), {
          tag:"pick", side:actorOf(n), src:srcName,
          cards:cands, min:1, max:1,
          /* A SPEC ONLY CARRIES FIELDS ITS CONSUMER READS (v2.34's
             `arsStamp` rule). Left off here, Sharpen's wipe and its
             Flurry rider would fire on the single-candidate path and
             silently vanish the moment a second sword was equipped.

             AND THE TWO NEW FIELDS ARE OPT-IN (v3.58's rule). Always
             present, they change the SHAPE of every `ctrStamp` in the
             pool, and a drill that `deepEqual`s the whole stamp — which
             it is right to do — goes red on a card printing no sharpen at
             all. */
          ctrStamp:Object.assign({kind, n:amt, label},
                                 spec.wipeEnd ? {wipeEnd:true} : {},
                                 spec.then    ? {then:spec.then} : {}),
          title:`Which card gets the ${label} ${many ? "counters" : "counter"}?`,
          hint:many ? `All ${amt} go on the same card.` : "It goes on one card in play."}];
      }
      /* `rot` AND `fra` ARE GONE (v3.09). Both were side counters standing
         in for a printed `Generic Token - Aura`, and each was read in
         exactly one place inside the trainer — so at the table neither did
         anything. They are real board tokens now, minted by the generic
         `token` op like Runechant and Frostbite before them, and the two
         parser lines that intercepted them were deleted rather than
         rewritten. See parser.js for the full note. */
      else if(k==="dmgSelf"){
        if(v>0){
          /* THE SAME CHOKE POINT, AIMED AT THE ACTOR (v4.35). Bloodrot Pox
             prints "it deals 2 damage to YOU unless you pay", and a
             prevention says damage without asking who dealt it. */
          n = plainHit(n, actorOf(n), v, srcName, "self");
        }
      }
      /* THE ACTING SEAT IS THE ONE BILLED, which is why this is not
         `payOr`. Bloodrot Pox prints "it deals 2 damage to YOU unless YOU
         pay" and fires in its controller's end phase, where `sweepArena`
         hands the payload back with that seat as the actor. `payOr` is
         Cold Snap's shape — "target hero may pay" — and asks
         `1-actorOf(n)`; mixing them up bills the wrong player behind a
         perfectly plausible-looking prompt.

         IT PAYS FLOATING RESOURCES WITHOUT ASKING, AND ASKS BEFORE IT PITCHES
         (v5.71). Two settled things and one that changed:

         1. FLOATING RESOURCES ARE FREE. They fizzle at CR 4.4.3e, so
            spending them costs the player nothing they were keeping — the
            one payment that can be made without asking.

         2. PITCHING IS THE PLAYER'S CALL, ON THE SHARED PAY SHEET. This
            used to say "never pitches" and take the damage, because the end
            phase had no way to put a sheet to anyone (CR 4.4.1 gives nobody
            priority there, and `openPrompt` drains at the tail of
            `execute`, which the end phase never calls — a queued prompt
            was SILENTLY never shown, v3.09). The pause now exists on both
            boards (`judge.doEndTurn`'s `endHold`, the trainer's
            `_endPending`): it queues here exactly like Look Tuff's price
            does (v5.24), the board opens it before (a), and the rest of the
            end phase resumes when it drains. Priority is not what a choice
            inside a resolving effect needs — the sheet is not a window.
            Declining runs the damage (`elseOps`); a seat that cannot reach
            the cost even by pitching takes it WITHOUT being asked, and the
            line says why.

            PITCHING IS ON DEMAND (RULING 2026-08-01): `applyAnswer` pitches
            only what the cost needs (`autoPitch`'s `exact`, the advisor's own
            `advBestPitch` — spec field `exactPitch`), so three resources never
            cost a card the price did not need. Pitched cards sit in
            the pitch zone until CR 4.4.3c sends them under the deck, and
            (f) draws back up to intellect, so the price is which cards the
            seat keeps, not how many.

         So: float 3 and Bloodrot is shrugged off; hold the cards (or any
         card the other seat cannot see) and you are ASKED; hold neither and
         you take it. Every branch says which
         happened. */
      else if(k==="selfPayOr"){
        const sdp = act(n), floating = sdp.res || 0;
        if(floating >= v){
          actMut(n).res = floating - v;
          n = L(n, `${srcName}: ${v} paid — shrugged off by ${act(n).name}.`);
        /* WHETHER THE HAND CAN RAISE IT IS THE OWNER'S (M13 S2, the lean spike's azalea g14 t3): a hand the other
           seat cannot see (`handVeiled`, v7.73's rule) always gets the sheet, and its owner declines what it cannot
           reach (`payPolicy`; `judge.sheetReachWhy` refuses a pay it cannot raise) — the other seat's own reducer
           cannot sum that hand, so it could not tell an unreachable cost from a declined one. */
        } else if(P.handVeiled(sdp) || floating + P.payCeiling(sdp) >= v){
          const dmg = ((op[2] || []).find(o => o[0] === "dmgSelf") || [])[1];
          n.promptQ = [...(n.promptQ||[]), {tag:"pay", side:actorOf(n), src:srcName, cost:v,
            ops:[], elseOps: op[2] || [], exactPitch: true,
            title: dmg ? `Pay ${v}, or take ${dmg} damage?` : `Pay ${v} to stop ${srcName}?`,
            hint: dmg ? `${srcName} deals the damage unless ${v} is paid.` : "Unless it is paid, the effect printed on the card happens."}];
        } else {
          n = L(n, `${srcName}: only ${floating} of ${v} floating, and pitching the hand can't raise the rest — it lands on ${act(n).name}.`);
          n = runOps(n, op[2] || [], srcName);
        }
      }
      /* the feed gets the reason WITHOUT the reader it names (parser.noopFeedText) */
      else if(k==="noop"){ if(!P.noopIsQuiet(v)) n=L(n,`${srcName}: ${P.noopFeedText(v)}.`); }
    };
    /* DISCRETE EFFECTS ARE ATOMIC (CR 6.1.1, 6.1.2, verbatim): "A discrete effect is an effect that changes the
       game state by producing an event. Discrete effects have no duration, and after the completion of their event,
       they have no further influence to the game state." / "Discrete effects are atomic. If two or more discrete
       effects would be generated, they are generated and produce their event one at a time." So each op runs to
       completion on `n` before the next is read: "draw, then discard at random" can discard the drawn card. */
    const _op0 = EAR.op;
    ops.forEach((op, _oi)=>{
      if(_halt) return;
      if(EAR.fn) EAR.op = op;
      if(tap) tap(srcName, op, "pre", n);
      _one(op, _oi);
      if(tap) tap(srcName, op, "post", n);
    });
    EAR.op = _op0;
    return n;
  };
  /* `opts` IS THE CALLER'S HALF OF ONE QUESTION (v2.77): which WINDOW is
     this being played in. The trainer has no windows and passes nothing,
     so its answer is unchanged; judge.js decides the window at doPlay,
     carries it through the payment so it cannot move while the player
     pitches, and hands it here. It reaches exactly one line — the action
     point — and `costsAP` refuses to make anything more expensive with
     it. Nothing else in this body may read `opts`: the moment a card's
     EFFECT depends on the caller, there are two engines again. */
  /* ---- "CONDITION NOT MET (…)" IN THE PLAYER'S WORDS — ONE BODY (v5.08) --
     The feed is read by both seats and it is the lesson, so a gate that
     refuses names what was missing in words, never the engine's name for
     it (v4.97). The words lived inline in `execute`'s condition loop, and
     `linkPayload`'s hit-time evaluator — the second, smaller copy of the
     same vocabulary (v3.96) — kept a SECOND phrase list of its own, which
     drifted twice: Static Shock printed "needed `playedCls:lightning`"
     (its fallback was the identifier), and Light the Way said "needed a
     differently-coloured charge" about a charge that never happened, the
     exact line v4.97 had already corrected here.

     `atHit` adds the two conditions the hit-time evaluator reads
     differently — `pumped` is settled late, and `fused` there means the
     card WAS NOT fused, not that nothing could be revealed. A `way:` gate
     is `wayWhy`'s, at either site. */
  function condWhy(n, cond, chargedWay, atHit, dracCount){
    if(/^way:/.test(String(cond || ""))) return wayWhy(cond);
    if(atHit){
      const h = {pumped:"its {p} isn't above its base", fused:"it wasn't fused",
                 /* asked of the board AT the hit (v5.09), so the past tense
                    is the truth: a mark granted by the same hit lands after */
                 marked:`${foe(n).name} wasn't marked when it hit`}[cond];
      if(h) return h;
    }
    const dracN = /^drac(\d+)$/.test(cond) ? +cond.slice(4) : null;
    /* the caller's count when it has one — the declaration's includes the
       attack being declared (v5.55) */
    const dracLinks = dracCount != null ? dracCount : P.dracLinks(n.chain);
    chargedWay = chargedWay || [];
    return {atk:"no other attack yet", non:"no other non-attack yet",
      pitch6:`no 6+ power card in ${sp(act(n))} pitch zone`, arsenal:"not played from arsenal",
      lifeLt:`${mid(sv(act(n), "are"))} not behind on life`, lifeGt:`${mid(sv(act(n), "are"))} not ahead on life`,
      marked:`${foe(n).name} isn't marked`, foeTurn:`it is ${sp(act(n))} turn, not ${sp(foe(n))}`,
      arcDealt:"no arcane damage dealt yet this turn",
      auraTurn:"no aura played or created this turn",
      madeCard:"nothing created this turn", booed:"no boo from the crowd this turn",
      blue:"no other blue card played this turn", red:"no other red card played this turn",
      transcended:`${mid(sv(act(n), "have"))} not transcended this turn`,
      aim:"no aim counter on it", hasArsenal:`${sp(act(n))} arsenal is empty`,
      seismic:`no Seismic Surge token on ${sp(act(n))} board`,
      suspenseAura:`no aura of Suspense on ${sp(act(n))} board`,
      allyDied:`no ally has hit ${sp(act(n))} graveyard this turn`,
      weaponSwung:`${mid(sv(act(n), "have"))} not attacked with a weapon this turn`,
      dealtDmg:`${mid(sv(act(n), "have"))} not dealt damage this turn`,
      dealtHero:`${mid(sv(act(n), "have"))} not dealt damage to ${foe(n).name} this turn`,
      banPlayed:`${mid(sv(act(n), "have"))} not played a card from the banished zone this turn`,
      banCostPaid:"the additional cost was not paid",
      isDraconic:"this isn't Draconic",
      pitchOverBase:`nothing in ${sp(act(n))} pitch zone beats its base power`,
      charged:"no card charged to the soul this turn",
      /* "Boltyn's hero's soul" read on the ladder (v4.97) — the possessive
         is the HERO's already */
      soulEmpty:`${sp(act(n))} soul already holds a card`,
      /* AND THE ENGINE'S OWN NAME FOR IT reached the feed (v4.97):
         Pulping and Bare Fangs printed "condition not met (discard6way)"
         on every miss, 4 times in 210 games */
      discard6way:"no card with 6 or more {p} was discarded this way",
      arcTakenTurn:`${mid(sv(act(n), "have"))} taken no arcane damage this turn`,
      /* the two reaction gates answer FALSE here only off the reaction
         route (`attackRx` owns them on it), and still read as words */
      reprise:"the defending hero hasn't defended with a card from hand",
      defAtkAction:"it isn't defended by an attack action card",
      fused:"no qualifying card in hand to reveal for Fusion",
      /* NAMED, NOT SECOND-PERSON. These reach `L`, which writes the feed
         BOTH seats read — so the subject is the trap card the message
         already names, never "you". `test/judge.test.js`'s ledger caught
         the first draft of exactly this. */
      defGA:"the attack it defends has no go again",
      defPumped:"the attack it defends isn't pumped above its base"}[cond]
      || (/^auras(\d+)$/.test(cond) ? `fewer than ${cond.slice(5)} auras on ${sp(act(n))} board` : null)
      || (/^pitchCost(\d+)$/.test(cond) ? `no card costing ${cond.slice(9)} or more in ${sp(act(n))} pitch zone` : null)
      || (/^pitchBlue(\d+)$/.test(cond) ? (+cond.match(/\d+/)[0] === 1 ? `no blue card in ${sp(act(n))} pitch zone`
            : `fewer than ${cond.match(/\d+/)[0]} blue cards in ${sp(act(n))} pitch zone`) : null)
      /* NAME THE CONDITION IN THE PLAYER'S WORDS, not the engine's. The
         feed is the lesson in a training sim, and "condition not met
         (playedCls:lightning)" teaches nobody anything. */
      || (/^playedCls:/.test(cond) ? `no ${cond.replace(/^playedCls:/, "").replace(/^[a-z]/, ch => ch.toUpperCase())} card played this turn` : null)
      /* Same rule for the named permanent — the player is told which
         CARD is missing, in the printed capitalisation the clause used,
         not "condition not met (board:spectral shield)". */
      || (/^board:/.test(cond) ? `no ${cond.replace(/^board:/, "").replace(/\b[a-z]/g, ch => ch.toUpperCase())} on ${sp(act(n))} board` : null)
      /* AND A DECLINED CHARGE IS NOT A WRONG COLOUR (v4.97): the policy
         declines every optional charge (v4.33), so Beaming Bravado said
         "wasn't the right colour" 29 times in 210 games about a card that
         was never charged at all */
      || (/^chargedPitch(\d)$/.test(cond) ? (chargedWay.length
            ? `the card charged this way wasn't the right colour` : `nothing was charged this way`) : null)
      /* the counter's PRINTED spelling, never the bag key — "+1{p}" reads
         as `pow` inside the engine and nobody at the table says that. */
      || (/^noCtr:/.test(cond) ? `it already carries a ${P.ctrLabel(cond.slice(6))} counter` : null)
      || (dracN!=null ? `only ${dracLinks} Draconic chain link${dracLinks===1?"":"s"}, needs ${dracN}` : cond);
  }

  /* ---- THE CONDITION READER, ONE BODY (effpower) --------------------------
     `execute`'s condition loop and `effPowerNow` (a judge reader for the AI) ask
     the SAME question here, so the AI's idea of "is this gate open" cannot drift
     from the engine's. It reads `n` and writes nothing. `x` carries the three
     facts the loop settles first: `chargedWay`, `fused`, `dracLinks`. */
  function condMetNow(n, s, card, from, cond, x){
    const {chargedWay, fused, dracLinks} = x;
    const dracN = /^drac(\d+)$/.test(cond) ? +cond.slice(4) : null;
  return cond==="atk" ? act(n).hist.atk>0 : cond==="non" ? act(n).hist.non>0
    /* what THIS resolution discarded, not what the turn did */
    : cond==="discard6way" ? (n._discWay||[]).some(c=>pow6(c, bAct(n)))
    : cond==="pitch6" ? act(n).pitch.some(c=>pow6(c, bAct(n)))
    : cond==="arsenal" ? from==="arsenal"
    /* THE ONE PAIR (v4.51) — Line Crossers makes a tie read as a lead,
       one direction per seat. Never `act(n).hp > foe(n).hp` inline. */
    : cond==="lifeLt" ? lifeBehind(act(n), foe(n))
    : cond==="lifeGt" ? lifeAhead(act(n), foe(n))
    : cond==="marked" ? !!foe(n).marked
    /* "IF IT'S NOT YOUR TURN" IS A QUESTION ABOUT THE TURN, NOT ABOUT
       A COMBAT WINDOW (v2.73). Read as `mode==="block"` this meant
       "they are swinging at me" — which was the only shape the
       opponent's turn had until v2.71 gave them an action phase. The
       moment `mode:"foeturn"` existed this silently answered FALSE
       there, so an Emeritus Scolding played in the new window would
       have taken the ordinary branch. A second copy of a gate the
       trainer had already widened; the trainer's `activateIfOk` is the
       other one, and this is why they must not be two.

       `turnPlayer` rides on every state through `withPriority`
       (v2.27), and the actor is who is resolving — so this is the
       question the CR actually asks. The mode test stays as the
       fallback for a state built without the priority fields, which
       is every drill that hand-rolls one. */
    : cond==="foeTurn" ? foeTurnNow(s)
    : cond==="arcDealt" ? (act(n).hist.arc||0)>0
    /* THE HERO'S OWN SUFFERING, not the opponent's (v3.40). */
    : cond==="arcTakenTurn" ? (act(n).hist.arcTaken||0)>0
    : cond==="auraTurn" ? (act(n).hist.aura||0)>0
    : cond==="madeCard" ? (act(n).hist.made||0)>0
    : cond==="booed" ? (act(n).hist.booed||0)>0
    /* "IF YOU'VE PLAYED A <CLASS> CARD THIS TURN" (v3.58) — Star Fall.
       Answered off `hist.playTy`, the structured type words of every
       card played this turn (v3.38), so the CLASS comes off the card
       rather than from a list here. Lowercased on the way in, which is
       what `playTy` stores.

       IT IS A WIDER QUESTION THAN `blue`/`red` above: those count a
       pitch VALUE and say "another", where this asks about a class and
       does not exclude the card being played. */
    : /^playedCls:/.test(cond) ? ((act(n).hist.playTy||[])
        .some(ty => (ty||[]).indexOf(cond.replace(/^playedCls:/, "")) >= 0))
    : cond==="blue" ? (act(n).hist.blue||0)>0
    : cond==="red" ? (act(n).hist.red||0)>0
    : cond==="transcended" ? (act(n).hist.trans||0)>0
    /* conditions added after the deep dive — all read existing state */
    /* "IF THIS HAS AN AIM COUNTER" — THIS card, by uid (v3.72). It
       asked whether ANY counter bag on the side held an aim counter,
       which is a different question and a strictly more generous one:
       one aimed arrow would have pumped every other arrow in the deck.
       Unreachable until v3.72, because Crow's Nest is the pool's only
       source of aim counters and its trigger had no event to fire on —
       so building the SOURCE is what made the approximation live.
       v3.57's rule, read from the other end: when you build a source,
       ask which conditions it just made reachable. */
    : cond==="aim" ? ((act(n).counters[card.uid]||{}).aim||0) > 0
    /* "IF THIS HAS NO <K> COUNTERS" (v4.63) — Plasma Barrel Shot's steam
       line. "This" is the PIECE the ability belongs to, found back off
       the powCard's `gp`/`bp` uid by `abSourceUid`, which is the same
       reader `ctrSrc` puts the counter with and `abCtrGateFails` refuses
       with — three sites, one answer to "which permanent". A powCard
       whose piece is gone has nothing to ask, and answers FALSE. */
    : /^noCtr:/.test(cond) ? (() => {
        const u = P.abSourceUid(act(n), card);
        return u != null && (((act(n).counters||{})[u]||{})[cond.slice(6)]||0) === 0;
      })()
    : /^auras\d+$/.test(cond) ? (act(n).board||[]).filter(b=>b.kind==="aura").length >= +cond.slice(5)
    : cond==="hasArsenal" ? !!act(n).arsenal
    : cond==="seismic" ? controlsSeismic(act(n))
    /* A NAMED PERMANENT YOU CONTROL (v4.22). The name travels IN the
       condition, read off the printed line (v3.21), so this evaluator
       knows no card — `seismic` one line up is the same question with
       one card's name written into the engine, which is the golden
       rule broken at the condition level.

       `P.boardEntryNamed` is the ONE reader of "the permanent a printed
       line names, on one side's board" (v3.86). Asking it here rather
       than re-deriving the match is what keeps the ability's gate and
       an activation cost's gate from disagreeing about the same
       board. */
    : cond.slice(0,6)==="board:" ? !!P.boardEntryNamed(act(n), cond.slice(6))
    : cond==="suspenseAura" ? controlsAuraOf(act(n), "suspense")
    : /^pitchCost\d+$/.test(cond) ? act(n).pitch.some(c=>(c.cost||0) >= +cond.slice(9))
    : cond==="allyDied" ? (act(n).grave||[]).some(c=>c._gy===n.turn && /\bally\b/i.test(c.tt||""))
    : cond==="weaponSwung" ? Object.keys(act(n).weaponUsed||{}).length>0
    : cond==="dealtDmg" ? (act(n).hist.dmg||0)>0
    /* (v6.43) damage that LANDED on the opposing hero this turn, credited by
       `creditHeroDmg` — not `dealtDmg`'s "an attack was played" */
    : cond==="dealtHero" ? (act(n).hist.heroDmg||0)>0
    : cond==="banPlayed" ? (act(n).hist.banPlay||0)>0
    /* (v6.43) THIS play's optional graveyard banish, paid in `execute`
       before this loop runs (Looking for a Scrap) — never a turn fact */
    : cond==="banCostPaid" ? !!x.banPaid
    : cond==="isDraconic" ? (/draconic/i.test(card.tt||"") || !!card._drac || !!act(n).dracNext || !!act(n).dracChain)
    : cond==="pitchOverBase" ? act(n).pitch.some(c=>(c.power||0) > (card.power||0))
    /* CHARGE (Boltyn): "charged" is a turn-scoped boolean; "chargedPitchN"
       asks about the SPECIFIC card just charged as THIS card's own cost
       (chargedWay is filled above, before this loop runs). */
    : cond==="charged" ? (act(n).hist.charged||0)>0
    /* "IF THERE ARE NO CARDS IN YOUR SOUL" (v4.64) — Roaring Beam. */
    : cond==="soulEmpty" ? (act(n).soul||[]).length === 0
    /* "IF A YELLOW CARD IS CHARGED THIS WAY" asks whether AT LEAST ONE
       was (v4.56) — the article is "a", and with a multi charge the
       answer is a membership test over what the cost paid rather than
       a scalar comparison. At one charge the two readings agree
       exactly, which is why this could be a scalar until now. */
    : /^chargedPitch\d$/.test(cond) ? chargedWay.some(c => c.pitch === +cond.match(/\d+/)[0])
    /* FUSION: `fused` is computed above, before this loop runs. */
    : cond==="fused" ? fused
    : /^atkNamed:/.test(cond) ? (act(n).hist.atkNames||[]).includes(cond.slice(9))
    : /^hit\d+$/.test(cond) ? (n.chain||[]).filter(l=>l.dmg>0).length >= +cond.slice(3)
    /* HIGH TIDE: blue is pitch value 3 throughout this engine. */
    : /^pitchBlue\d+$/.test(cond) ? act(n).pitch.filter(c=>c.pitch===3).length >= +cond.match(/\d+/)[0]
    /* THE FOUR TRAPS ASK ABOUT THE ATTACK COMING AT YOU (v3.08), which
       is a different object from the one every condition above reads.

       `hostileAtk` is the same test `atkMinus` already makes and for
       the same reason: a `pend` belongs to whoever DECLARED it, so the
       only way to know it is aimed at the resolving seat is that the
       seat is not its owner. Without that a trap would read the
       holder's OWN attack and mark the wrong hero.

       NOT `pumped`. That one asks whether MY attack beat its own base
       and is settled in `linkPumps` after the total is struck; these
       are checked the moment the trap resolves, which is when the CR
       checks a trigger condition. A pump landing later in the same
       reaction step does not reach back and turn the trigger on.

       IN THE TRAINER BOTH ARE FALSE, and that is the right answer
       rather than a gap: seat 1 there is always the vanilla pile
       (v2.81), its swing is the `[3,4,5]` scalar on `n.incoming` with
       no card behind it, and a fabricated number has neither go again
       nor a base to beat. At the table, against a person, both are
       live. */
    : cond==="defGA" || cond==="defPumped" ? (() => {
        const hostile = n.pend && n.pend.by != null && n.pend.by !== actorOf(n);
        if(!hostile) return false;
        /* `pendPumped`, the one reader (v4.92). This copy compared the
           link's declared total alone against `card.power`, so it
           missed a pump an attack REACTION had already landed on the
           link (`pend.rxPump`, v4.03) — weaker than printed at the
           table — and read the base of an aura or the Gun as zero. */
        return cond==="defGA" ? !!n.pend.ga : pendPumped(n);
      })()
    : dracN!=null ? dracLinks >= dracN : false;
  }

  /* ---- THE POWER AN ATTACK WOULD HAVE IF PLAYED NOW (effpower) ----------
     `{power, base, bonus, gates}`: the card's base, plus every conditional
     "+N{p}" on itself whose gate `condMetNow` (the loop's own reader) answers TRUE
     from the public board and this seat's own record. A gate that waits on the
     wall (late), on the cost still to be paid (pitch, charge, fused, discard), on
     the opponent's reply, or on a zone the card has left by then is UNDECIDABLE and
     adds nothing: the answer is then the printed power, never a guess. Reads `g`,
     writes nothing. `seat` acts: the state is read as that seat's turn. */
  const EFF_DECIDABLE = (cond, from) =>
    /^(atk|non|lifeLt|lifeGt|marked|foeTurn|arcDealt|arcTakenTurn|auraTurn|madeCard|booed|blue|red|transcended|aim|weaponSwung|dealtDmg|dealtHero|banPlayed|isDraconic|charged|suspenseAura|allyDied|seismic)$/.test(cond)
    || /^(playedCls:|board:|noCtr:|atkNamed:|auras\d+$|hit\d+$|drac\d+$)/.test(cond)
    || (cond === "arsenal") || (cond === "hasArsenal" && from !== "arsenal");
  /* THE CARD'S OWN BOO, WHEN ITS GATE HOLDS NOW (SPXBOOSELF). Mocking Blow: "When this attacks a hero,
     if you have more {h} than them, the crowd boos you. / If you've been booed this turn, this gets
     +N{p}". The boo is an on-attack rider (`boo` op under `conds`), so the attack resolves booed and
     its own "booed" pump applies (driven: ahead on life the link carries 4, behind 1), while a reader
     asked before the attack saw "booed" false. True when a played card (not a weapon or an ally
     swing) prints a `boo` whose gate is DECIDABLE and true now. */
  function selfBooNow(n, card, from){
    if(from === "weapon" || from === "ally") return false;
    const fx = P.splitFx(card, P.isSplit(card) ? 0 : null);
    return (fx.conds || []).some(e => e && e.op && e.op[0] === "boo" && EFF_DECIDABLE(e.cond, from)
      && condMetNow(n, n, card, from, e.cond, {chargedWay: [], fused: false, dracLinks: 0}));
  }
  /* `n` as the attack will see it: booed this turn when its own boo will fire (`opts.selfBoo`) */
  function asBooed(n, seat, card, from, opts){
    if(!opts || !opts.selfBoo || ((act(n).hist || {}).booed || 0) > 0 || !selfBooNow(n, card, from)) return null;
    const sides = n.sides.slice();
    sides[seat] = Object.assign({}, sides[seat], {hist: Object.assign({}, sides[seat].hist || {}, {booed: 1})});
    return Object.assign({}, n, {sides});
  }
  /* POWER IS THE MODIFIED VALUE (P5e2): the base plus every live modifier is the power the damage step deals
     (`linkNow`); a printed number is never read where the power is asked. Driven in test/cr2b.test.js.
     CR 2.9.1 (verbatim): "Power is a numeric property of an object, which represents the power value used in the
        damage step of combat."
     CR 2.9.3 (verbatim): "The power of an object can be modified. The term "power" or the symbol {p} refers to the
        modified power of an object." */
  function effPowerNow(g, seat, card, from, opts){
    if(!card || !card.name) return null;
    let n = Object.assign({}, g, {actor: seat});
    const nb = asBooed(n, seat, card, from, opts); if(nb) n = nb;
    const fx = P.splitFx(card, P.isSplit(card) ? 0 : null);
    const base = basePowOf(card, from, n) || 0;
    const gates = [];
    let bonus = 0;
    (fx.conds || []).forEach(e => {
      if(!e || !e.op || e.op[0] !== "self" || !((+e.op[1]) > 0)) return;
      if(e.wpnOnly && from !== "weapon") return;
      if(!EFF_DECIDABLE(e.cond, from)) return;
      const dracLinks = P.dracLinks(n.chain, actorOf(n)) + (P.dracNow(card, act(n)) ? 1 : 0);
      if(condMetNow(n, n, card, from, e.cond, {chargedWay: [], fused: false, dracLinks})){
        bonus += +e.op[1]; gates.push(e.cond);
      }
    });
    /* USURP'S +2 (v6.43, the handoff's Usurp open item b). The cost site's
       own test, read off the same two readers and with the same exclusion:
       only a card PLAYED pays a play cost (never a weapon or ally swing),
       and only when a Runechant is there to destroy. */
    if(from !== "weapon" && from !== "ally" && P.usurps(card) && P.usurpTarget(act(n))){
      bonus += 2; gates.push("usurp");
    }
    return {power: base + bonus, base, bonus, gates};
  }
  /* EVERY GATED OP OF THIS CARD WHOSE GATE IS TRUE NOW (SPXCONDGA): `effPowerNow`'s loop over the
     same decidable gates (`EFF_DECIDABLE`: a gate settled at the payment, by the way the card was
     played, or by what it does on resolution — "if this hits" — is NOT decidable and never counts),
     for any op rather than the power ones alone, as `[cond, opName]` pairs. An attack counts its own
     chain link, the ruling `dracLinks` carries — RULING (user, 2026-10-31): "Yes, an attack counts
     its own chain link." Writes nothing. */
  function gatesMetNow(g, seat, card, from, opts){
    if(!card || !card.name) return [];
    let n = Object.assign({}, g, {actor: seat});
    const nb = asBooed(n, seat, card, from, opts); if(nb) n = nb;
    const fx = P.splitFx(card, P.isSplit(card) ? 0 : null);
    const out = [];
    (fx.conds || []).forEach(e => {
      if(!e || !e.op || !e.op[0]) return;
      if(e.wpnOnly && from !== "weapon") return;
      if(!EFF_DECIDABLE(e.cond, from)) return;
      const dracLinks = P.dracLinks(n.chain, actorOf(n)) + (P.dracNow(card, act(n)) ? 1 : 0);
      if(condMetNow(n, n, card, from, e.cond, {chargedWay: [], fused: false, dracLinks})) out.push([e.cond, e.op[0]]);
    });
    return out;
  }
  /* THE GATES THAT MIGHT STILL FIRE (SPXPUMPSHORT, v7.53): `gatesMetNow` plus every gate it cannot decide from the
     board, so a reader asking "can this rider still happen?" never takes an undecidable gate for a closed one. */
  function gatesOpenNow(g, seat, card, from){
    if(!card || !card.name) return [];
    const met = gatesMetNow(g, seat, card, from);
    const fx = P.splitFx(card, P.isSplit(card) ? 0 : null);
    (fx.conds || []).forEach(e => {
      if(!e || !e.op || !e.op[0] || (e.wpnOnly && from !== "weapon")) return;
      if(!EFF_DECIDABLE(e.cond, from)) met.push([e.cond, e.op[0]]);
    });
    return met;
  }

  /* ---- THE LIFE A CARD WOULD GAIN IF PLAYED NOW (SPXPOLARITY) ------------
     `effPowerNow`'s sibling, for a card whose whole payout is gaining life:
     `{base, now}` — the printed gain, and the gain with every "instead gain N"
     whose gate `condMetNow` (the loop's own reader) answers TRUE from the board
     and this seat's record (Arcane Polarity: "If you've been dealt arcane damage
     this turn, instead gain 4{h}"). An undecidable gate adds nothing. null for
     any card that does anything else. Reads `g`, writes nothing. */
  function lifeNow(g, seat, card, from){
    if(!card || !card.name) return null;
    const fx = P.fxParse(card);
    const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
    if(!ops.length || !ops.every(o => o[0] === "life" && typeof o[1] === "number") || fx.optCost) return null;
    const conds = fx.conds || [];
    if(!conds.length || !conds.every(e => e && e.instead && e.op && e.op[0] === "life" && typeof e.op[1] === "number")) return null;
    const base = ops.reduce((t, o) => t + o[1], 0);
    const n = Object.assign({}, g, {actor: seat});
    let now = base;
    conds.forEach(e => {
      if(!EFF_DECIDABLE(e.cond, from)) return;
      if(condMetNow(n, n, card, from, e.cond, {chargedWay: [], fused: false, dracLinks: 0})) now = Math.max(now, e.op[1]);
    });
    return {base, now, best: Math.max(base, ...conds.map(e => e.op[1]))};
  }

  /* AN EFFECT AND WHO OWNS IT (P5d2). `execute` is where a resolving card generates its effects: the ops `fxParse`
     read off its text (the card is an object WITH those effects, optional and conditional ones included), run for the
     seat that played it (`from`'s actor) with the card as their source. Every change it makes is an event. Driven in
     test/cr1c.test.js.
     CR 1.8.1 (verbatim): "An effect is generated by an ability or another effect, and can change the game state by
        producing events or applying changes to objects or the game itself. When a layer resolves, a static ability
        becomes functional, a card/ability with an alternative/additional effect-cost is played/activated, or the
        conditions of another effect are met, it may generate one or more discrete and/or continuous effects."
     CR 1.8.1a (verbatim): "The source of an effect is the same as the source of the ability or effect that generated
        it, unless otherwise specified by the effect."
     CR 1.8.1b (verbatim): "The controller of an effect is the same as the controller of the ability or effect that
        generated it unless otherwise specified by the effect."
     CR 1.8.2 (verbatim): "If the abilities of an object directly generate an effect, the object is considered an
        object with that effect. This includes optional and conditional effects."
     CR 1.9.1 (verbatim): "An event is a change in the game state produced by the resolution of a layer, the result of
        an effect, a transition of turn phase or combat step, or an action taken by a player. An event may involve
        physically changing the game state through one or more instructions - it can be modified by replacement
        effects and can trigger triggered effects." */
  const execute = (s,card,from,idx,opts) => {
    /* A DESTROYED PIECE GOES TO THE GRAVEYARD NOW (v4.79) — see
       `fileDestroyedGear`. One wrapper, so no return below can skip it. */
    return fileDestroyedGear(executeInner(s, card, from, idx, opts));
  };
  const executeInner = (s,card,from,idx,opts) => {
    /* WAS THIS ATTACK AIMED AT A HERO? (CR 1.4.5, v3.46) — the caller's
       answer, like the wall and `heroHit`. It is a DIFFERENT question from
       `heroHit`: an attacks-trigger fires when the attack is DECLARED,
       whether or not it goes on to connect, so a swing blocked to nothing
       still attacked a hero. judge knows the target here; the trainer
       wires no ally targeting and can never field one against you, so
       absent means "the hero" — true for it, and the default keeps its
       behaviour identical. */
    const heroTarget = !(opts && opts.target && opts.target.kind && opts.target.kind !== "hero");
    /* AN ATTACK AIMED AT A SPECTRA PERMANENT HAS NO TARGET LEFT (v6.47). Spectra's trigger
       destroyed it when the attack was put on the stack (`spectraStrike`), so at the attack
       step CR 7.2.2c applies, verbatim: "If ... (C) the attack does not have any legal
       attack-targets [1.4.5], instead the attack is cleared from the queue." That is BEFORE
       CR 7.2.3, "the "attack" event occurs and effects that trigger from attacking are
       triggered", so no "when this attacks" line fires; the card's play still happened. */
    const cleared = !!(opts && opts.target && opts.target.kind === "spectra");
    /* WHICH HALF OF A SPLIT CARD IS BEING PLAYED (v3.34). `_half` is the
       declared answer and rides on the state, the same seam `_doBoost`
       and `_addPaid` use — a declaration is settled BEFORE the card
       resolves, so it cannot be a queued prompt.

       DEFAULTING TO HALF 0 IS THE SAFE DIRECTION. A caller that declares
       nothing gets the left half alone, which is always a legal play;
       the alternative default, meld, would hand a player both textboxes
       they never asked for — which is exactly what this engine did until
       now, and it made Burn Up // Shock deal FIVE arcane on play. */
    const _half = P.isSplit(card) ? (s._half != null ? s._half : 0) : null;
    const fx = P.splitFx(card, _half);
    /* A SUPERTYPE GAINED (P5e2): Fealty's grant gives the next card played the Draconic talent. Driven in
       test/fealty.test.js.
       CR 2.11.5 (verbatim): "An object can gain or lose supertypes from rules and/or effects." */
    /* ---- "THE NEXT CARD YOU PLAY THIS TURN IS DRACONIC" (v5.53) -------
       Fealty's grant makes the PLAYED CARD Draconic, so the stamp rides on
       this instance and every reader asks the card: its chain link
       (`drac`), "if it is Draconic", a Draconic qualifier (`qualMatches`)
       and the turn's play record (`hist.playTy`). Only a card PLAYED takes
       it — a weapon swing or an ability is activated, not played (v5.05).
       The grant is SPENT below, beside the condition loop, once every
       refusal above it has had its say; filing strips the stamp
       (`spendPlayGrant`), because a card that changes zones is a new
       object and the effect does not follow it. */
    if(card && P.isCardPlay(from) && act(s).dracCard && !card._drac) card = {...card, _drac: true};
    /* THE RUNECHANT TRIGGER FIRES ON *PLAY* (CR + the printed token):
       "When you play an attack action card or activate a weapon attack,
        destroy this and deal 1 arcane damage to target opposing hero."
       So the runechants that trigger are the ones in the arena at this
       instant — captured BEFORE anything this card does. A runechant the
       card itself conjures (Viserai's rite on a Runeblade attack, a verse
       counter unwinding, an on-hit forge) was not there when the attack
       was played and therefore survives to the next swing. Reading the
       board again at resolution is what made it pop on its own attack. */
    /* THE RUNECHANT COUNT USED TO BE CAPTURED HERE and v3.22 moved the
       pop to the general site below, leaving the capture behind — dead
       for seventy versions, with the two comments that explain the rule
       still naming it. DEAD RULES CODE IS WORSE THAN DEAD CODE ELSEWHERE
       (v3.67, v3.77): it reads as a rule somebody can reach, and this one
       was quoted in CLAUDE.md's own approximations section as the
       mechanism. Found at v4.02 by SABOTAGING it and watching nothing
       fail — the capture below is the live one. */
    /* THE SAME RULE, IN ITS GENERAL FORM (v3.22). Four pool tokens print
       "when you play an attack action card[ or activate a weapon attack],
       destroy this and X" and only Runechant was built — by NAME, through
       `isRunechantEntry`. Courage, Quicken and Briar's Embodiment of
       Lightning read `tier: none` and did nothing.

       THIS IS THE ONE CAPTURE (v4.02 — the runechant-specific one above
       it was dead). The auras that
       trigger are the ones in the arena at this instant, so one the card
       itself conjures was not there when the attack was played and
       survives to the next swing. Captured by ENTRY, and popped later by
       uid, because the board is about to change underneath this. */
    /* USURP IS PAID FIRST (v6.39). CR 8.3.49 (verbatim): "As an additional
       cost to play this, destroy a Runechant if able. If you destroy a
       Runechant in this way, this gets +2 {p}." A COST is paid as the card
       is played, so the Runechant is gone BEFORE the capture below asks
       which auras see an attack played: the usurped one deals no arcane
       damage, and the others still pop. A token that leaves the arena
       ceases to exist. Only a card PLAYED pays a play cost: a weapon or
       ally activation, or one half of a split card, never does. */
    /* WHICH RUNECHANT IS THE PLAYER'S ANSWER (v6.42): `_usurpUid`, asked as
       a pending before the card resolves on both boards (`parser.usurpOffer`)
       and re-derived here — a uid that is not a candidate pays with the
       first one, never with nothing. The destroyed card goes where a
       destroyed card goes (`fileDestroyed`: a token ceases to exist, a
       special Runechant is filed), and what it pays — "when an attack
       usurps this" (`fx.onUsurp`) and "when this is destroyed"
       (`fx.onDestroy`) — is paid BELOW the firing-set capture, so a
       Runechant either line creates was not in the arena when the attack
       was played and does not pop on it (v2.23's rule). */
    let usurped = null, usurpedEntry = null;
    if(from !== "weapon" && from !== "ally" && P.usurps(card)){
      const _ut = P.usurpTarget(act(s), s._usurpUid);
      if(_ut){
        usurped = _ut.card; usurpedEntry = _ut;
        s = {...s};
        actMut(s).board = act(s).board.filter(b => b.uid !== _ut.uid);
        s = fileDestroyed(s, [_ut], actorOf(s));
      }
    }
    if(s._usurpUid !== undefined){ s = {...s}; delete s._usurpUid; }
    /* AN OPTIONAL GRAVEYARD BANISH PAID AS AN ADDITIONAL COST (v6.43) —
       Looking for a Scrap. The answer is `_banCostUid` (a uid, or null for a
       decline), asked before the card resolves on both boards
       (`prompts.banCostChoice`) and re-derived here (`banCostPaid`): a card
       no longer in the graveyard, or one the printed subject excludes, pays
       nothing, and then the rider stays off. Only a card PLAYED pays a play
       cost. `banPaid` is THIS play's fact, handed to the condition loop. */
    let banPaid = false;
    if(fx.banCost && P.isCardPlay(from)){
      const _bc = PR.banCostPaid(card, act(s), s._banCostUid);
      if(_bc){
        s = {...s};
        actMut(s).grave = act(s).grave.filter(c => c.uid !== _bc.uid);
        actMut(s).banish = [_bc, ...(act(s).banish || [])];
        s = L(s, `${act(s).name}: ${_bc.name} is banished from the graveyard — the additional cost is paid.`);
        banPaid = true;
      }
    }
    if(s._banCostUid !== undefined){ s = {...s}; delete s._banCostUid; }
    /* "when an ATTACK usurps this": the printed subject is tested, not
       assumed — every staged usurp card is an attack today. */
    const usurpOps = usurped && isAttack(card) ? (fxParse(usurped).onUsurp || []) : [];
    const atkTrigAt = (act(s).board || [])
      .map(b => ({b, trig: fxParse(b.card).atkTrigger}))
      .filter(x => x.trig);
    /* NO `mode` HERE (v2.73). This used to open with `mode:"act",
       pending:null` — closing the payment sheet and putting the trainer
       back in its action phase, neither of which is anything a CARD does.
       Both moved to `resolvePlay`, the trainer's wrapper, so this module
       states no phase at all and a second caller can bring its own. */
    let n = {...s};
    const exSide = actMut(n);
    /* THE ONE PLACE A COST IS CHARGED (v2.80), and on the ALLY route the
       cost is the ABILITY's, not the card's (v3.44). `build.js` folds a
       weapon's activation cost onto its gear entry's `.cost`, so `effCost`
       charges a swing without this file knowing what a weapon is. An
       ally's `.cost` is its PLAY cost — Swabbie 3 — already spent
       deploying it, while its attack prints {r}{r}. Charging `effCost`
       here as well took 5 for a 2-cost attack, driven, before this line
       existed. */
    /* AN AURA'S ATTACK COSTS WHAT THE GRANT SAYS (v3.84), and it is read
       from the same one place both boards ask — never re-derived, which
       is v3.80's three-cost-readers lesson taken as an instruction rather
       than a warning. Its `.cost` is the card's PLAY cost like an ally's
       and is equally already spent, so `effCost` is as wrong here as it
       is there. */
    const _auraAtk = from === "aura"
      ? P.auraAttackOf(card, act(s), {yourTurn: actorOf(s) === s.turnPlayer,
                                      discount: bAct(s).auraDiscount}) : null;
    const _allyCost = from === "ally" ? ((allyAttack(card) || {}).cost || 0)
                    : _auraAtk ? (_auraAtk.cost || 0) : null;
    /* THE CHAIN IS THE CALLER'S ANSWER (v3.86) — Fai's ability discounts
       itself per Draconic chain link, and the chain is game state. Handed
       in here so the ONE cost reader answers, rather than a fourth site
       subtracting after the fact (v3.80). */
    /* ONE READER FOR THE GAME'S HALF OF A COST (v3.96) — see
       `parser.costCtx`. It used to be built inline here and nowhere else,
       so a SECOND game-level input (Stains of the Redback's discount
       against a marked defending hero) would have had to be threaded by
       hand at four sites, which is v3.80's bug waiting to happen again. */
    const _costO = P.costCtx(s, actorOf(s));
    /* A HELD PLAY PAYS THE PRICE IT WAS PLAYED AT (v6.65) — judge's `holdPlay` read it when the card
       was played and the payment covered it; whatever the window made since does not move it. */
    const _price = (s._heldPrice && s._heldPrice.uid === card.uid) ? s._heldPrice.cost
                 : effCost(card, act(s), _costO);
    /* ---- A CHI COST IS GUARDED BEFORE THE POOL IS TOUCHED (v4.54) -----
       Enigma prints "{c}{c}{c}", and Inner Chi's own reminder text makes
       the relation one-way — "{c} can pay for {c} and/or {r} costs" — so
       the three points this is about to spend must BE Chi.

       ABOVE THE CHARGE, NOT BESIDE THE SOUL BANISH AND THE DISCARD. Those
       two are guarded three hundred lines down, where the pool has
       already been debited; `chiFloating` is `min(res, chi pitched)`, so
       asked there it would read three points short of the truth and
       refuse every payment that had just covered itself. Check where the
       state you read is written (v4.09, v4.20).

       BOTH BOARDS REFUSE IT FIRST (`judge.abCostWhy` and the trainer's
       own `tryPlay`, plus the pitch selection at `payConfirm`), so
       reaching here short means a stale or crafted action off the wire.
       AN UNPAYABLE COST IS INERT, NEVER FREE (v2.04). */
    { const _chi = P.abChiCost(card);
      if(_chi){
        if(P.chiFloating(act(s)) < _chi)
          return L(n, `${card.name} costs ${_chi} Chi and ${act(s).name} `
                    + `${sv(act(s), "hold")} ${P.chiFloating(act(s))} — `
                    + "only a Chi pays a Chi cost. Nothing happens.");
        /* AND IT SAYS SO (v4.46). A cost charged in total silence is one
           the player learns about by being REFUSED — that version found
           `heroTapped` true across 83 states of one game with not a line
           in the feed, and making the mechanic legible is what found the
           next defect inside a minute. In a training sim the feed IS the
           lesson (v3.60), and this is the one price in the game whose
           whole point is WHICH points paid it. */
        n = L(n, `${act(s).name}: ${_chi} Chi spent — a Chi pays for Chi `
               + "and resource costs alike; a resource point pays only its own.");
      } }
    /* A BOARD ATTACK PAYS ITS TAXES TOO (v4.86). It is priced off its own
       printed line, never `effCost`, so the taxes that reach an activated
       ability were never added — and Frostbite, destroyed below by the very
       activation it prints a tax on, went free. `costTaxes` with the route
       named is the one reader; judge's `boardAtkCost` asks the same. */
    exSide.res = act(s).res - (_allyCost != null ? _allyCost + P.costTaxes(card, act(s), _costO, from)
                                                 : _price);
    exSide.paySel = [];
    /* THE OPTIONAL ADDITIONAL COST IS CHARGED HERE, beside the resource
       cost, because that is what "as an additional cost to play this"
       means (v3.34). The ANSWER rides on the state as `_addPaid`, the
       same seam boost uses for `_doBoost` — a cost cannot be a queued
       prompt, which drains after the card has already resolved. */
    /* AND THE SAME READER, SEVEN LINES DOWN (v4.06). This asked `effCost`
       without the game's half while the line above already had `_costO` in
       hand — a cost read twice with different inputs, which is v3.80's bug
       verbatim and the exact shape `costCtx` was built to stop. Under a
       Frostbite or Hyper Inflation's tax the two disagreed, so the
       affordability test passed on a price the charge above did not use. */
    /* CR 5.4.4: "A play-static ability is a static ability that generates effects that apply to the playing of
       its source card." CR 5.4.4d: "Conditional continuous effects of play-static abilities are typically
       written in the format "[EFFECT]. If you do, [CONTINUOUSEFFECT],"" (Looking for a Scrap). Driven in
       test/cr5.test.js. */
    if(n._addPaid && fx.addPay && act(s).res >= _price + fx.addPay.cost){
      exSide.res = exSide.res - fx.addPay.cost;
      n = L(n, `${card.name}: the additional ${fx.addPay.cost} is paid.`);
    } else if(n._addPaid){
      /* AN UNAFFORDABLE ANSWER IS NOT PAID, and must not collect the
         rider — v2.04's rule, and the reason `_addPaid` is re-derived
         below rather than trusted. */
      n = {...n, _addPaid: false};
      n = L(n, `${card.name}: not enough floating for the additional cost — it goes unpaid.`);
    }
    /* THE ONE-SHOT COST TAX IS SPENT HERE, at the CHARGE, never at the
       affordability check — `effCost` is read twice and only this read
       actually takes the resources (v2.80). Cartilage Crush taxes "their
       FIRST action during their next turn", so marking it spent is what
       keeps it from taxing every card they play. */
    /* AND SO IS THE ONE-SHOT DISCOUNT (v3.32), for the same reason and at
       the same moment: `effCost` above has already applied it, and only
       this read takes resources. Spent at the affordability check instead
       it would discount a play the seat then never made. Exactly ONE
       entry is spent — the same one `costOffFor` matched. */
    { const off = (act(s).costOff || []);
      const i = off.findIndex(e => e && P.qualMatches(e.q, card));
      if(i >= 0){
        exSide.costOff = off.slice(0, i).concat(off.slice(i + 1));
        n = L(n, `${card.name} cost ${off[i].amt} less — that grant is spent.`);
      } }
    /* …AND IT IS SPENT ONLY BY WHAT IT TAXED (v4.86). Cartilage Crush
       prints "their first ACTION", so an instant or a reaction neither pays
       it nor spends it; spent by one, the action it was waiting for went
       free. The predicate is `costTaxes`' own. */
    if(P.nextTurnTax(act(s)) > 0 && P.isActionPaid(card, from))
      exSide.nextTurn = (act(s).nextTurn || []).map((e, i, arr) =>
        (e && e.ready && !e.spent && e.kind === "firstActionTax"
         && arr.findIndex(x => x && x.ready && !x.spent && x.kind === "firstActionTax") === i)
          ? {...e, spent: true} : e);
    /* FROSTBITE, THE SECOND HALF OF ITS PRINTED LINE (v2.74):
         "Cards and abilities cost you an additional {r} to play or
          activate. At the beginning of your end phase OR WHEN YOU PLAY A
          CARD OR ACTIVATE AN ABILITY, destroy Frostbite."

       THE ORDER OF THESE TWO LINES IS THE WHOLE RULING. The cost is
       charged on the line above, reading `frostCount` through `effCost`,
       and only then are the tokens destroyed — so the play that destroys
       a Frostbite IS the play that is taxed by it (RULING, user
       2026-08-10). Destroy first and the tax never lands on anything;
       Frostbite would be a permanent that reads as a tax and is free.

       ALL of them go, not one. Each token carries its own copy of that
       trigger and they all fire on the same play (RULING, user
       2026-08-14), which is what makes Ice Eternal's X a burst rather
       than a lasting tax.

       `execute` is the single hook because it is what a card being PLAYED
       and an ability being ACTIVATED both run through — a weapon swing
       and an equipment ability arrive here as their `powCard`. A token
       that leaves the arena ceases to exist, so nothing is filed to a
       graveyard, exactly as `popRunechants` documents. */
    n = frostShatter(n, card.name);
    // move the card out of its zone
    if(from==="hand"){ actMut(n).hand = act(n).hand.filter((_,i)=>i!==idx); }
    if(from==="arsenal"){ actMut(n).arsenal = null; }
    if(from==="grave"){ actMut(n).grave = act(n).grave.filter((_,i)=>i!==idx); }
    if(from==="banish"){ actMut(n).banish = act(n).banish.filter((_,i)=>i!==idx);
      /* "IF YOU'VE PLAYED A CARD FROM YOUR BANISHED ZONE THIS TURN" (v6.43)
         — `hist.banPlay`, recorded where the played card leaves the zone */
      if(P.isCardPlay(from)) actMut(n).hist = {...act(n).hist, banPlay: ((act(n).hist || {}).banPlay || 0) + 1}; }
    if(from==="weapon"||from==="hero"){ actMut(n).weaponUsed = {...act(n).weaponUsed,[card.uid]:true}; }
    /* A HERO THAT PAYS {t} IS TAPPED, and that is a DIFFERENT record from
       the allowance above (v3.48, and v2.46's lesson one zone further in).
       `weaponUsed["hpow"]` says the ability was USED — a per-turn
       allowance that comes back at the turn boundary. `heroTapped` says
       the hero is TAPPED, which only its controller's untap step lifts
       (CR 4.4.3d). They coincide for a hero using its own ability and
       come apart the moment an OPPONENT taps you, which is exactly what
       Entangling Shot and Drop the Anchor do.

       READ THE HERO'S OWN PRINTED LINE, never the powCard's: `build.js`
       strips the cost prefix off the ability when it builds HPOW, so the
       `{t}` this asks about lives in the half that was removed. */
    /* AND IT MUST BE THE HERO'S OWN ABILITY (v4.46). `from === "hero"` is
       not "the hero acted" — `judge.js`'s own comment calls it "THE ABILITY
       ROUTE (v3.04)" and commits EVERY non-weapon equipment ability down
       it, so this branch fired for a Compass of Sunken Depths and then
       asked whether the HERO's printed line contains `{t}`. Two different
       cards, one route name, and the wrong one answering.

       MEASURED: three of fifteen heroes print a tap (Bravo, Gravy Bones,
       Lyath — v3.48's own count), and over three driven games **35 of 41
       hero taps were an equipment ability tapping the hero for a cost it
       never printed.** Gravy Bones activating a Compass locked himself out
       of his own `{t}` ability for the turn, because `heroTapped` is a
       STATE only his untap step lifts (CR 4.4.3d) — so it is WEAKER than
       printed, which is the direction the one-sided fairness sweep is
       built not to look in, and the clause was READ throughout, so no
       coverage tool could see it either.

       `uid === "hpow"` is `build.js`'s own name for the hero powCard, and
       it is the discriminator because the powCard's own text cannot be:
       build strips the cost prefix off the ability, which is exactly why
       the line below reads the hero record instead.

       AND IT WAS INVISIBLE UNTIL THE TAP WAS ANNOUNCED. The feed line
       below is what surfaced it, within a minute of being added — v3.60's
       rule paying out: in a training sim the feed IS the lesson, and a
       cost paid in silence is a cost nobody can check. */
    if(from==="hero" && card.uid === "hpow"
       && P.tapsToActivate(((bAct(n).heroRec)||{}).tx || "")){
      actMut(n).heroTapped = true;
      /* AND IT SAYS SO (v4.46). This charged the tap and printed NOTHING.
         Measured over 15 driven games: `heroTapped` is true across 83
         states of one Bravo game, and the only feed line the whole
         mechanic ever produces is the REFUSAL one screen up ("<name> is
         already tapped") — so a player learns their hero is tapped by
         being refused a play, which is the lesson arriving as a wall.

         IN A TRAINING SIM THE FEED IS THE LESSON (v3.60, v4.24), and the
         tap is not cosmetic: `heroTapped` is a STATE only the controller's
         own untap step lifts (CR 4.4.3d), so it is a cost that is still
         being paid on the opponent's turn. The end phase announces the
         UNTAP unconditionally — judge.js:2715, "(d) <name> untaps." — so
         the board was telling the player about the half that costs
         nothing and staying silent about the half that does.

         THE SEAT IS NAMED AND THE VERB AGREES (v2.83, v4.15): `sv` reads
         the side, so seat 0 called "You" gets "You tap" and a hero gets
         "Bravo taps". And the line names the CR rule rather than a turn,
         because "until your untap step" is the thing a player has to plan
         around and a turn number is not. */
      n = L(n, `${card.name}: ${sv(act(n), "tap")} to pay — `
             + "tapped until their own untap step (CR 4.4.3d).");
    }
    /* ---- AND AN ARENA PERMANENT THAT PAYS {t} IS TAPPED TOO (v4.47) ----
       THE SAME COST, ONE ZONE OVER, AND IT WAS CHARGED ON NEITHER BOARD.
       Concealed Object prints "Instant - {t}: Target attack gets +1{p}" —
       Lyath's, twice — and the trainer's board route marked nothing at
       all, so driven three times on one turn it queued +1, +2, +3 for
       free. STRONGER than printed, unbounded, the direction that steals
       games; and `tier: full` throughout, because the clause IS read, so
       coverage is blind and the one-sided sweep is looking the other way.

       v4.46 FOUND THE HERO'S HALF AND THIS IS THE THIRD ROUTE. That
       version made `uid === "hpow"` the discriminator because `from ===
       "hero"` also carries every non-weapon EQUIPMENT ability; `from ===
       "board"` is its own route and needs no such test, but it does need
       the same reading — the PERMANENT's own printed line, because
       `build.boardPow` strips the cost prefix off the ability exactly as
       the hero builder does.

       THE RECORD IS `spent` ON THE ENTRY, NOT `weaponUsed` (v2.46's
       Sledge/Scorpio split). A tap is a STATE only the controller's own
       untap step lifts (CR 4.4.3d) — `beginEndPhase`'s step (d) already
       clears every `spent` board entry — while `weaponUsed` comes back at
       every turn boundary for both seats. Writing the wrong one makes the
       cost payable again on the opponent's turn.

       BOTH BOARDS REFUSE A TAPPED ONE FIRST (a legality — v3.11), so
       reaching here spent means a stale or crafted action off the wire.
       Charging it anyway is what keeps an unpayable cost inert rather than
       free (v2.04). Measured over the pinned pool: exactly ONE readable
       arena record prints a `{t}` cost, and it is the only one of the
       seven that does NOT print "destroy this". */
    if(from === "board"){
      const _te = act(n).board.find(x => x && ("bp" + x.uid) === card.uid);
      /* J47: an ally's second ability carries its OWN printed line (`_line`) — the `{t}` on Cutty Shark is its attack's cost — and
         "Once per Turn" is the gear's allowance, keyed by the powCard's uid and lifted at the turn boundary */
      if(_te && card._oncePerTurn) actMut(n).weaponUsed = {...(act(n).weaponUsed || {}), [card.uid]: true};
      if(_te && P.tapsToActivate(card._line || _te.card.tx || "")){
        actMut(n).board = act(n).board.map(x => x === _te ? {...x, spent: true} : x);
        n = L(n, `${_te.card.name}: ${sv(act(n), "tap")} it to pay — `
               + "untaps in their own untap step (CR 4.4.3d).");
      }
    }
    /* A SOUL BANISH IS PAID ON ACTIVATION (v3.74), beside the tap and the
       allowance — not after the effect, the way an equipment's destroy
       cost is. Boltyn prints "Attack Reaction - Banish a card from your
       soul: …", and the soul is a real zone with real cards in it.

       BOTH BOARDS REFUSE IT FIRST (`parser.abSoulCost`, a legality —
       v3.11), so reaching here short is a bug rather than a play; it is
       still guarded, because `execute` is fed by `reduce`, which is fed by
       JSON off a wire. */
    let _destroyWant;
    { const _sc = P.abSoulCost(card);
      /* THE DECLARED CARD, IF THERE IS ONE (v5.59) — asked before the
         payment on both boards (`soulCostChoice`) and riding on the state
         as `_soulCostUids`, like `_discCostUid`. Read and cleared before
         anything can return, so it cannot answer the next activation. */
      const _want = n._soulCostUids;
      delete n._soulCostUids;
      /* and the destroy cost's (v6.66), read here for the same reason */
      _destroyWant = n._destroyUid;
      delete n._destroyUid;
      if(_sc){
        /* AN UNPAYABLE COST IS INERT, NEVER FREE (v2.04). Both boards
           refuse it first, so reaching here short means a stale or crafted
           action off the wire — and running the effect anyway would hand
           it out for nothing. */
        if((act(n).soul||[]).length < _sc)
          return L(n, `${card.name} — ${act(n).name}: ${(act(n).soul||[]).length} in the soul, and it costs ${_sc}. Nothing happens.`);
        else {
          const _before = act(n).soul || [];
          n = banishFromSoul(n, _sc, _want);
          const _gone = _before.filter(c => !(act(n).soul || []).includes(c));
          n = L(n, `${act(n).name}: ${_gone.map(c => c.name).join(", ") || _sc} banished from the soul — the cost is paid.`);
        }
      } }
    /* A DISCARD IS PAID ON ACTIVATION TOO (v4.09), beside the soul banish
       and for its reasons. Arakni's Agents print "Attack Reaction -
       Discard an Assassin card: …", and the hand is a real zone with real
       cards in it.

       BOTH BOARDS REFUSE IT FIRST (`parser.abDiscardCost`, a legality —
       v3.11), so reaching here with nothing that matches is a stale or
       crafted action off the wire. AN UNPAYABLE COST IS INERT, NEVER FREE
       (v2.04), which is why it is still guarded.

       THE DISCARD IS TURN-STAMPED into the graveyard like every other
       (v2.23's `_gy`), or every "…put into a graveyard this turn" clause
       goes quietly wrong.

       AND IT IS DELIBERATELY NOT IN `_discWay`. That trace answers "what
       did this resolution DISCARD" for a `…this way` clause — and "this
       way" names the way the EFFECT describes, not the way its cost was
       paid. A cost is not the effect (v2.04 states the same boundary from
       the other side), so crediting it would let a 6-power card spent as
       a PRICE satisfy a clause about what the card DID. No Agent prints
       such a clause, so nothing turns on it today; the reading is what
       matters.

       (The first draft wrote the trace here and it was silently WIPED —
       `execute` clears `_discWay` per resolution some 300 lines below, so
       a credit taken at the charge never survived. Two facts, one bug:
       the ordering was wrong AND the credit should not have been there.)

       AND THE DRAFT BEFORE THAT CALLED A FUNCTION THAT DOES NOT EXIST —
       `creditDiscard`, a name taken from a COMMENT rather than from the
       file, which would have thrown from inside a reducer whose contract
       is that it never throws. Check the function exists before calling
       it, and check where the state you write is cleared. */
    { const _dc = P.abDiscardCost(card);
      if(_dc){
        /* never a declared defender — it is on the chain link (CR 7.3.2d; Alpha M6, chaos's find on Arakni) */
        const _hand = P.handFree(act(n));
        /* THE DECLARED CARD, IF THERE IS ONE (v4.85) — asked before the
           payment on both boards (`discCostChoice`) and riding on the state
           as `_discCostUid`, like `_x`. Re-derived here because `reduce` is
           fed by JSON off a wire (v2.04): a declared uid that is not in the
           hand, or does not pay, falls back to the first card that does,
           which is the answer when there was nothing to choose. */
        const _pass = PR.promptFilter(_dc), _want = n._discCostUid;
        let _i = _want != null ? _hand.findIndex(c => c && c.uid === _want && _pass(c)) : -1;
        if(_i < 0) _i = _hand.findIndex(_pass);
        delete n._discCostUid;
        if(_i < 0)
          return L(n, `${card.name} — ${sv(act(n), "hold")} no ${card._discardSubject||"card"} to discard. Nothing happens.`);
        const _paid = _hand[_i];
        const _sd = actMut(n);
        _sd.hand = (_sd.hand || []).filter(c => c !== _paid);
        _sd.grave = [Object.assign({}, _paid, {_gy: n.turn})].concat(_sd.grave || []);
        /* THE VERB COMES FROM THE NAME THE LINE JUST USED (v2.83, v3.88,
           v3.90) — seat 0 is called "You", so a bare `discards` reads
           "You discards Barnacle". `isSecondPerson` has existed since
           v3.90 and this line, written at v4.09, never asked it. */
        n = L(n, `${act(n).name} ${isSecondPerson(act(n).name) ? "discard" : "discards"} `
               + `${_paid.name} — the cost is paid.`);
      } }
    /* "BANISH THIS AND …" — THE SOURCE IS PART OF THE COST (v3.79).
       Radiant Touch prints "Instant - Banish this and a card from your
       soul", and the piece leaving for good IS the price: a prevention
       pool you can raise every turn for one soul card is a different
       card. Charged AFTER the soul, so an unpayable soul cost returns
       above and the piece is not spent for an ability that never ran.

       IT IS MARKED, NOT SPLICED, and that is v3.54's whole safety
       argument: the trainer's `blockG` holds INDICES into `gear`, so
       removing an entry while a wall is declared renumbers the defenders
       underneath it — and this is an INSTANT, playable during exactly
       that block. `fileDestroyedGear` files it once the resolution ends
       and no wall holds an index into this seat's gear (v4.79), and BANISH
       is its second destination. */
    if(P.abSelfBanish(card)){
      const _bu = card._banishGear;
      actMut(n).gear = act(n).gear.map(x => x.uid === _bu
        ? Object.assign({}, x, {destroyed: true, _banished: true}) : x);
      n = L(n, `${card.name.replace(/ — ability$/, "")} is banished — the rest of the cost is paid.`);
    }
    /* ---- TURNING THE SOURCE FACE-UP IS A COST (v3.99) ---------------
       Uphold Tradition: "Cloaked (Equip this face-down.) / Instant - {r},
       turn this face-up: Put a +1{p} counter on an aura you control with
       ward."

       THE FLIP IS WHAT MAKES IT A ONE-SHOT. Until now the cost guard in
       `parseHeroPower` never saw the phrase — "turn this face-up" contains
       none of the words it refuses — so the resource half was charged, the
       flip was dropped, and the ability minted a +1{p} counter EVERY TURN
       for one resource. Stronger than printed, `tier: full`, and invisible
       to the one-sided fairness sweep.

       BOTH BOARDS REFUSE IT FIRST (`parser.abFlipUp`, a legality — v3.11),
       so reaching here already face-up means a stale or crafted action off
       the wire. It is still guarded, because an unpayable cost is INERT
       and never free (v2.04).

       THE PIECE IS MARKED, NOT MOVED. Nothing leaves a zone, so v3.54's
       index hazard does not arise — but the flag lives on the gear entry
       beside `curDef` and `destroyed`, which is what makes it ship over
       the wire for free: `wire.js` diffs a card structurally and reads no
       card text, so a card that grows a field travels automatically. */
    if(P.abFlipUp(card)){
      const _fu = card._flipGear;
      const _fg = act(n).gear.find(x => x.uid === _fu);
      if(!_fg || !_fg._faceDown)
        return L(n, `${card.name.replace(/ — ability$/, "")} is already face-up — nothing happens.`);
      actMut(n).gear = act(n).gear.map(x => x.uid === _fu
        ? Object.assign({}, x, {_faceDown: false}) : x);
      n = L(n, `${_fg.name} is turned face-up — the rest of the cost is paid.`);
    }
    /* A NAMED BOARD PERMANENT IS A COST (v3.86) — GRAVY BONES.

       "Instant - {t}, destroy a Gold you control: Draw a card, then
       discard a card." Measured across all 797 records, 39 print a
       destroy in an activation cost and **38 of them destroy THIS**; his
       is the only one that names a card somewhere else, which is why
       `parseHeroPower` refused the whole line and his hero ability was
       inert while his deck read 100%.

       PAID ON ACTIVATION, beside the tap and the soul — not after the
       effect, the way an equipment's own `destroy this` is. It is a COST:
       drawing and discarding first and then finding the Gold gone is a
       different card.

       BOTH BOARDS REFUSE IT FIRST (`parser.boardEntryNamed`, a legality —
       v3.11), so reaching here empty means a stale or crafted action off
       the wire. An unpayable cost is INERT, never free (v2.04).

       THE GRAVEYARD IS THE DESTINATION (the 2026-08-29 ruling: a destroyed
       permanent goes to the graveyard) and it goes through `gy` so it is
       TURN-STAMPED like every other path in — a new path that forgets the
       stamp makes the whole "…this turn" family quietly wrong (v3.54).
       Gold prints no pitch, so it is not blue and cannot satisfy his own
       second clause; that falls out of the card rather than being said. */
    { const _dn = P.abDestroyBoard(card);
      if(_dn){
        /* WHICH ONE PAYS is the player's when two different cards could
           (v6.66, `parser.boardCostOffer`, asked before the payment on both
           boards): the answer rode in as `_destroyUid`, read with the soul's. */
        const _de = P.boardEntryNamed(act(n), _dn, _destroyWant);
        if(!_de)
          return L(n, `${card.name} — ${sv(act(n), "control")} no ${_dn}. Nothing happens.`);
        actMut(n).board = act(n).board.filter(x => x !== _de);
        actMut(n).grave = [...gy(n.turn, _de.card), ...act(n).grave];
        n = L(n, `${act(n).name}: ${_de.card.name} is destroyed — the cost is paid.`);
        n = payLeave(n, _de.card, actorOf(n));
        n = payDestroyed(n, [_de.card], actorOf(n));
      } }
    /* ---- AN ALLY ATTACKS FROM THE ARENA (v3.44) ---------------------
       Nothing is spliced out of a zone: the ally is a permanent and it
       stays on the board, exactly as a weapon stays equipped —
       `fileAttack` already files nothing for an activation route, so it
       needs no change.

       THE ATTACK'S COST IS NOT THE CARD'S COST. `build.js` folds a
       weapon's activation cost onto the gear entry's `.cost`, which is
       why `effCost` charges a swing without this file knowing anything
       about weapons. An ALLY's `.cost` is its PLAY cost — Swabbie 3 —
       and that was spent deploying it; the attack costs {r}{r} on top.
       Reading `.cost` here would charge the deploy price a second time,
       so the ability's own printed cost is charged explicitly.

       TWO LIMITS, EXPIRING DIFFERENTLY — the Sledge/Scorpio rule (v2.46)
       applied to allies. `{t}` is a STATE the permanent is in and only
       its controller's untap step lifts it (CR 4.4.3d, already built for
       the arena); `Once per Turn` is a per-turn ALLOWANCE that comes back
       at the turn boundary. Six pool allies tap, four are once-per-turn
       without tapping, and the trainer's old `allySwing` set a blanket
       `spent` for all of them. */
    if(from==="ally"){
      const aa = allyAttack(card);
      if(aa){
        /* the COST is charged at the single site above, never here — see
           the note there. Two charge sites is how this first came out at
           9 -> 4 for a 2-cost attack on a 3-cost ally. */
        if(aa.taps) actMut(n).board = act(n).board.map(b =>
          b && b.uid === card.uid ? {...b, spent: true} : b);
        if(aa.oncePerTurn) actMut(n).weaponUsed =
          {...act(n).weaponUsed, ["ally" + card.uid]: true};
      }
    }
    /* THE AURA'S TWO LIMITS, beside the ally's and for the same reason —
       a tap is a STATE its controller's untap step lifts (CR 4.4.3d) and
       "Once per Turn" is an ALLOWANCE that comes back at the boundary
       (v2.46). The key is namespaced `aura` so it cannot collide with the
       ally's or a weapon's on the same uid. */
    if(from === "aura" && _auraAtk){
      if(_auraAtk.taps) actMut(n).board = act(n).board.map(b =>
        b && b.uid === card.uid ? {...b, spent: true} : b);
      if(_auraAtk.oncePerTurn) actMut(n).weaponUsed =
        {...act(n).weaponUsed, ["aura" + card.uid]: true};
      /* RECORDED AFTER THE COST IS CHARGED, or the swing spends its own
         discount — the same ordering `hist.non` keeps for "another"
         (v3.38). The charge site is 150 lines above, so this is safe
         where it stands; it is stated because moving either would be a
         silent one-resource change to Enigma's first attack every turn. */
      actMut(n).hist = {...act(n).hist,
        auraAtkNames: [...(act(n).hist.auraAtkNames || []), card.name]};
    }
    /* VISERAI'S RITE asks about a card PLAYED (v5.05) — a weapon swing or
       an activated ability plays nothing (`parser.isCardPlay`). The class
       comes off the structured array (v2.39), never `tt`. */
    if(bAct(n).viseraiPassive && P.isCardPlay(from) && (card.ty || []).some(t => /^runeblade$/i.test(String(t)))
       && act(n).hist.non>0){ n = mkRune(n, 1); n=L(n,`Viserai's rite — a non-attack action card already down, so this Runeblade card conjures a Runechant (now ${runeCount(act(n))}).`); n = runesMade(n, 1); }
    const preHP = foe(n).hp;
    /* THE COLOUR COUNTERS USED TO BE INCREMENTED HERE, 460 LINES ABOVE THE
       CONDITION THAT READS THEM, AND EVERY CARD THEREFORE SATISFIED ITS OWN
       GATE (v4.58). See `bumpColour` below the condition loop: all seven
       pool records that ask print "ANOTHER", so the printed word was dropped
       on every one of them. */
    const attacking = isAttack(card) || from==="weapon" || from==="ally" || from==="aura";
    /* THE GO AGAIN ON AN ACTIVATED-ABILITY LINE IS THE ABILITY'S (v3.44).
       Limpit prints "Action - {r}, {t}: Attack. Go again"; the clause
       splitter breaks on the period, so "Go again" arrives as a clause of
       its own and sets `fx.ga` — the CARD's. For a weapon that is exactly
       right and is how Mark of the Huntsman's swing goes again, because a
       weapon is never played. An ALLY is played, and driven before this
       fix DEPLOYING Limpit kept its action point: a free ally out of
       Gravy Bones' own deck.

       On the ALLY ATTACK route the answer is the attack ability's own
       line, never `fx.ga` — Cutty Shark prints go again on its OTHER
       ability ("Once per Turn Action - {r}: Your next ally attack ... Go
       again"), and handing that to the attack would be reading one
       ability's text onto another. */
    const _activation = from==="weapon" || from==="hero" || from==="board" || from==="ally" || from==="aura";
    const _allyAtk = from==="ally" ? allyAttack(card) : null;
    /* COSMO'S SECOND SENTENCE (v3.84): "your aura attacks with ONE OR
       MORE +1{p} counters get go again". The condition is a fact about
       the AURA at the moment it swings, not about the grant, so it is
       asked here rather than folded into `auraAttackOf` — and it is the
       counter COUNT, not the pumped total: an aura pumped by something
       else and carrying no counter gets nothing.

       IT IS THE ONLY GO AGAIN ON THIS ROUTE. The quoted granted ability
       is "Once per Turn Action - {r}: Attack" with no keyword of its own,
       and `fx.ga` read off a Spectral Shield answers about the TOKEN's
       printed line, which says only "Ward 1". */
    const _auraGa = !!(_auraAtk && (_auraAtk.ga || (_auraAtk.gaWithCounters
      && ((act(n).counters[card.uid] || {}).pow || 0) > 0)));   /* Iris's quoted "Go again" (v6.47) */
    let ga = _auraAtk ? _auraGa
           : _allyAtk ? !!_allyAtk.ga
           : (!_activation && abilityGa(card)) ? false
           /* ---- AN ATTACK REACTION'S GO AGAIN IS THE TARGET'S (v3.74) --
              "Target arrow attack with {p} greater than its base GETS GO
              AGAIN" grants it to the ATTACK, and `fx.ga` reads it as the
              ability's own — so activating one handed its controller a
              free ACTION POINT on top of the grant. Three of the pool's
              four attack-reaction abilities print that shape (Bolt'n
              Boots, Stalker's Steps, Boltyn's hero) and NOT ONE of them
              prints a go again of its own; the first two have been live
              since v3.63 built this route.

              STRONGER THAN PRINTED — the direction that steals games —
              and invisible to every tool here, because a powCard is built
              by `build.js` out of a printed line and is not a pool card,
              so neither the audit nor the fairness sweep looks at one
              (v3.73, two versions running).

              THE ABILITY'S OWN go again ARRIVES AS A KEYWORD, put there
              by `build.js` from `parseHeroPower`'s trailing-"Go again"
              read — so reading `kw` here keeps a real one and drops the
              payload's. The ops are already held back for exactly the
              same reason one line down. */
           : card._attackRx ? (card.kw||[]).some(k=>/^go again$/i.test(String(k)))
           /* ---- …AND SO IS A PLAYED ATTACK REACTION CARD'S (v5.12) ------
              v3.74 fixed the ACTIVATED route above and the PLAYED card fell
              through to `fx.ga` below. Run Through ("target sword attack
              gets go again") and Stains of the Redback ("target attack with
              stealth gets +3{p} and go again") put the grant on the TARGET
              through `attackRx`, and the card's own `ga` read the same
              words — so playing one banked its controller an instant's
              action point on top (CR 5.3.5): measured, Arakni's AP went
              1 -> 2 on the play and she made three attacks where the text
              allows two. Stronger than printed, `tier: full`, found by a
              feed read.
              THE CARD'S OWN go again IS A PRINTED KEYWORD LINE, so
              `printedKw` answers it (v2.84). Measured over the pool: six
              attack-reaction records carry `fx.ga`, every one with a target
              qualifier (`gaQ`), and NONE prints a go again of its own. */
           : (isAR(card) && !isAttack(card)) ? printedKw(card, "go again")
           /* ---- A WEAPON'S GO AGAIN IS ITS **ATTACK LINE'S** (v4.49) ----
              The comment above says reading `fx.ga` "for a weapon is
              exactly right", and it was — measured at v3.44, when the ONE
              pool weapon that tells the two apart had no route at all.
              PLASMA BARREL SHOT prints its go again on its STEAM-BUILD
              line, not on its attack line:

                Once per Turn Action - Remove a steam counter from this: Attack
                Action - {r}{r}: If this has no steam counters, put a steam
                                 counter on it. Go again

              The clause splitter breaks on the period, so `Go again`
              arrives as a clause of its own and sets `fx.ga` — the CARD's
              — and driven, the swing kept an ACTION POINT the attack line
              never grants. STRONGER than printed, the direction that
              steals games, and v3.72's rule: building a SOURCE makes a
              defect reachable that was wrong the whole time it could not
              be reached.

              `attackLineGa` IS THE READER AND IT ALREADY EXISTED — built
              for Cutty Shark, who prints two activated abilities where
              only one carries the keyword, which is the identical shape
              (v3.58, v3.73: check whether the machinery is the shape you
              already have). Measured over the pool's thirteen swinging
              weapons, exactly ONE record moves: Mark of the Huntsman's go
              again IS on its attack line and is kept. */
           : from === "weapon" ? attackLineGa(card)
           : fx.ga;
    if(card._arsGA && card._upTurn === n.turn) ga = true;
    /* ---- THE FIRST GRAVEYARD PLAY OF A KEYWORD EACH TURN (v4.01) -----
       COMPASS OF SUNKEN DEPTHS — "The first card with watery grave you
       play from your graveyard each turn gets go again."

       IT IS READ HERE, before the attack/non-attack split, because it is
       a fact about the PLAY rather than about the swing: Gravy Bones
       replays ALLIES out of his graveyard, and every one of them is a
       non-attack. Read inside the attacking branch — where `gaNext` is
       taken — it would fire for none of the cards it exists for.

       THE STATIC IS THE SIDE'S, and `parser.gyFirstGaKw` is its one
       reader, scanning gear AND arena: the watcher is not the card being
       played (v3.33, v3.55, v3.93), and Compass is an Off-Hand.

       "FIRST … EACH TURN" IS `hist`, which CR 4.4.4 clears at the turn
       boundary — so the window needs no other bookkeeping (v3.85). It is
       recorded WHEN THE GRANT IS TAKEN rather than at the play, or the
       second such card gets it too and "first" is decoration.

       `printedKw`, NEVER `hasKw` (v2.84's three questions). A card that
       merely MENTIONS the keyword has not got it, and granting an action
       point off a mention is the most valuable keyword in the game to get
       wrong. */
    /* ---- THE FIRST ATTACK ACTION CARD WITH A KEYWORD EACH TURN (v6.44) ----
       VISERAI, USURPER — "The first attack action card with blood debt you
       play each turn gets go again." The keyword is the hero line's own
       (`firstAtkGaKw`), asked with `printedKw` for Compass's reason above.

       "FIRST … YOU PLAY EACH TURN" IS A FACT ABOUT THE TURN, NOT THE FACE.
       `hist.atkKws` records the printed keywords of EVERY attack action
       card the seat plays, whoever its hero is at the time, so a seat that
       played one as Between Worlds and then traversed does not get the
       grant for its second. A weapon swing or an ability plays no card
       (`parser.isCardPlay`). */
    if(P.isCardPlay(from) && isAttack(card)){
      const _kws = (card.kw || []).map(k => String(k).toLowerCase()).filter(k => P.printedKw(card, k));
      const _fk = bAct(n).firstAtkGaKw;
      if(_fk && _kws.indexOf(_fk) >= 0 && (act(n).hist.atkKws || []).indexOf(_fk) < 0){
        ga = true;
        n = L(n, `${heroAbilityName(n)}: ${card.name} is the first ${_fk} attack action card played this turn — go again.`);
      }
      const _seen = act(n).hist.atkKws || [], _new = _kws.filter(k => _seen.indexOf(k) < 0);
      if(_new.length) actMut(n).hist = {...act(n).hist, atkKws: [..._seen, ..._new]};
    }
    if(from === "grave"){
      const _gk = P.gyFirstGaKw(act(n));
      if(_gk && P.printedKw(card, _gk)
         && !(act(n).hist.gyFirstKw || []).some(k => k === _gk)){
        ga = true;
        actMut(n).hist = {...act(n).hist,
          gyFirstKw: [...(act(n).hist.gyFirstKw || []), _gk]};
        n = L(n, `${P.gyFirstGaSource(act(n)).name}: ${card.name} is the first ${_gk} card out of the graveyard this turn — go again.`);
      }
    }
    /* SPEND A WAITING NEXT-INSTANT GRANT (v3.37) — Stir the Aetherwinds.
       IT IS TAKEN HERE, AHEAD OF THE CARD'S OWN OPS, because the payload
       it carries is an AMP and `arcane` reads `sd.amp` as it resolves
       (see the op above). Taken after, the grant would be spent on the
       very card its bonus was printed for and pay nothing. */
    { const _iq = takeInstantNext(n, card, {from});
      if(_iq && _iq.amp){ actMut(n).amp = act(n).amp + _iq.amp; hear({k:"amp", to:actorOf(n), e:_iq, n:_iq.amp});
        n = L(n, `${card.name} is what that grant was waiting for — +${_iq.amp} arcane.`); }
      else if(_iq) n = L(n, `${card.name} is what that grant was waiting for.`); }
    /* CHARGE (Boltyn) — "As an additional cost to play this, YOU MAY
       charge your hero's soul", and upstream's own keyword definition
       spells the refusal out: "You may elect to not pay the additional
       cost of charge — however this would mean you did not charge."

       IT WAS TAKEN WITHOUT BEING OFFERED UNTIL v4.33. This block
       auto-picked from hand whenever the hand was non-empty, preferring
       whatever pitch the card's own rider asked for. The comment that
       stood here said why — "the trainer has no prompt wired for a cost
       paid before the card's own total is struck" — and that stopped
       being true at v4.27, which built exactly that machinery for
       fusion. A recorded reason is only as good as the day it was
       measured (v3.69, v4.26).

       A COST CANNOT BE A QUEUED PROMPT (v3.34, prompts drain after the
       card has resolved), so the answer rides on the state as
       `_chargeUid` — the seam `_doBoost`, `_addPaid`, `_half` and
       `_fuseUid` already use — and `parser.chargeOffer` is the ONE
       reader of what could pay, so the offer, the legality of the
       answer, and this re-derivation cannot disagree.

       AND IT IS RE-DERIVED HERE RATHER THAN TRUSTED, because `reduce` is
       fed by JSON off a wire (v2.48): a uid naming a card that is not in
       the hand must charge nothing. `null` means declined, or never
       offered — both of which are simply "did not charge". */
    /* ---- WHAT THE CHARGE PUT INTO THE SOUL (v4.56) -------------------
       ONE RECORD, NOT TWO (v3.61). `chargedPitch` was a scalar naming the
       one card charged; the multi charge makes it a list, and rather than
       keep a second list beside it the CARDS are the record and every
       question is asked of them — "was a yellow card charged this way" is
       a pitch test over it, and "for each LIGHT card charged this way" is
       a class test over the same objects.

       IT IS ASSIGNED UNCONDITIONALLY AND IT IS CLEARED HERE, not in the
       per-resolution clear three hundred lines below (v4.09): that block
       runs AFTER this one, so a trace listed there would be wiped between
       the charge and the ops that read it. A trace belongs where the fact
       becomes true (v3.62), and assigning `[]` on every resolution is what
       stops the NEXT card's "…this way" reading a charge it never paid.

       AND THAT IS ALSO WHY IT RIDES ON `pend` (v4.09, MEASURED rather than
       reasoned about). `_chgWay` is per-resolution and an ATTACK's ops ride
       to RESOLUTION, so anything played in the gap reassigns it: driven, a
       defence reaction in the reaction window took V of the Vanguard's
       count from 2 to 0 and the grant announced *"grants nothing"*. The
       same hazard `fused` and the charge colours already ride on `pend` for
       — a DECLARATION-TIME fact the resolution needs — so the record is
       copied there and `chargedRec` is the ONE reader of whichever is live.

       IT IS A PROJECTION, NOT THE CARDS. Nothing asks the charged card
       anything but its PITCH (the colour gate) and its printed CLASS (the
       for-each countable), and `pend` is a GAME_KEY that ships whole and
       uninterned — card objects there are paid for in the opening budget
       (v2.49). `{pitch, ty}` answers both questions and a card object
       answers them the same way, so one shape serves both lifetimes. */
    const chargedWay = [];
    if(fx.chargeCost){
      /* THE RE-DERIVATION IS `hand.find`, AND THAT IS THE WHOLE CHECK.
         Fusion's twin also tests `offer.uids.indexOf(...)` and is right
         to: `fusionOffer` filters by TALENT, so its offer is a strict
         SUBSET of the hand and a forged uid naming an ordinary card in
         hand has to be refused. `chargeOffer`'s offer is not a subset —
         it is every card in hand bar the one being played, and `execute`
         removed that one three hundred lines up — so the same test here
         could refuse nothing the `find` accepts. Measured: sabotaging it
         open is SILENT against every driven fixture, which makes it dead
         code that reads like a rule (v4.11, v3.67). Deleted, and the
         PREMISE it rested on is a drill instead.

         A LIST, NOT A SCALAR (v4.56). "You may charge your soul ANY NUMBER
         OF TIMES" is V of the Vanguard's printed cost, so the answer is a
         list of cards and the single charge is a list of one — a second
         field beside `_chargeUid` would be two records of one fact, and
         the day they disagreed one board would charge what the other
         counted. The re-derivation is per uid and a name that is not in
         the hand charges nothing, which is what makes a REPEATED uid off a
         wire harmless: the first pass removes the card, the second finds
         nothing. */
      for(const cu of (n._chargeUids || [])){
        const picked = act(n).hand.find(c2 => c2 && c2.uid === cu);
        if(!picked) continue;
        chargedWay.push({pitch: picked.pitch, ty: picked.ty || []});
        /* "a yellow card has been put into your soul THIS TURN" is an
           EVENT (v5.40): every writer that adds to a soul records it in
           `hist` through `soulPutNote`; test/playif.test.js censuses them. */
        actMut(n).soul = [picked, ...act(n).soul];
        actMut(n).hist = P.soulPutNote(act(n).hist, [picked]);
        actMut(n).hand = act(n).hand.filter(c2 => c2.uid !== picked.uid);
        n = creditCharge(n, picked);
        n = soulEntered(n, [picked]);
      }
    }
    n._chgWay = chargedWay;
    /* FUSION — "[TALENT] Fusion" means "as an additional cost to play
       this, YOU MAY reveal a [TALENT] card from your hand."

       IT WAS TAKEN WITHOUT BEING PAID UNTIL v4.27. This block scanned the
       hand and set `fused` whenever a qualifying card existed, on the
       stated grounds that "nothing moves zones, so there is no real
       downside" — which is true about the ZONES and false about the
       COST. What a reveal charges is INFORMATION: the opponent is shown
       a card out of a hidden hand. Taking the bonus and naming no card
       is the reward without the cost (v2.04, read from the other end),
       and a "you may" that cannot be refused is stronger than printed
       (v3.90). 16 pool records across six cards, live in Iyslander's and
       Briar's lists.

       THE ANSWER RIDES ON THE STATE as `_fuseUid`, the seam `_doBoost`
       and `_addPaid` already use — a COST is settled before the card
       resolves, and `openPrompt` drains after it has (v3.34). `null`
       means the offer was declined or never made.

       AND IT IS RE-DERIVED HERE RATHER THAN TRUSTED. `reduce` is fed by
       JSON off a wire, so a uid naming a card that is not in the hand,
       or does not carry the talent, must not fuse — the same guard
       `_addPaid` grew at v3.34 for the same reason, three lines down.
       `parser.fusionOffer` is the ONE reader of what could pay, so the
       offer, the legality of the answer and this check cannot disagree. */
    let fused = false;
    if(fx.fusionCost){
      const offer = P.fusionOffer(card, act(n), card.uid);
      const pick  = (offer && n._fuseUid != null && offer.uids.indexOf(n._fuseUid) >= 0)
        ? act(n).hand.find(c2 => c2 && c2.uid === n._fuseUid) : null;
      fused = !!pick;
      /* the revealed card stays in the hand, KNOWN to both (engine/view.js) */
      if(pick) actMut(n).hand = act(n).hand.map(c2 => c2 && c2.uid === pick.uid ? G.markKnown(c2, "_kh") : c2);
      /* THE FEED IS THE REVEAL. A log line is read by BOTH seats (v2.83),
         so naming the card here is what the printed cost actually does —
         and the seat is NAMED rather than second-personed, because the
         line is addressed to the opponent as much as to the player. */
      n = L(n, fused
        ? `${sv(act(n), "reveal")} ${pick.name} from hand — ${card.name} is fused (Fusion).`
        : (offer || P.handVeiled(act(n), card.uid))   /* a hidden hand never says whether it held one (judge.js `maybeFuse`) */
          ? `${card.name}: the ${fx.fusionCost.types.join("/")} reveal was declined — not fused.`
          : `${sv(act(n), "hold")} no ${fx.fusionCost.types.join("/")} card to reveal — ${card.name} is not fused.`);
    }
    // conditional clauses evaluated against this turn's history (before this card)
    /* "INSTEAD" REPLACES. When a conditional payload says "instead" and its
       condition is MET, the unconditional base op of the same kind must NOT
       also fire. Emeritus Scolding printed "deal 2 ... instead deal 4" and
       dealt 6 on the opponent's turn — 50% over, and in a game of margins
       that decides races. Collected here, filtered out of fx.ops below.
       SELF-REPLACEMENT (CR 6.4.1, 6.4.6, 6.4.7, 6.4.7a, 6.4.7b, verbatim in part): "A replacement effect is a type
       of effect that replaces an event with a modified event." / "If an event is replaced with a modified event,
       the event does not occur and the modified event occurs instead." / "A self-replacement effect is a
       replacement effect that applies to a preceding effect generated by either the same ability or a leading
       connected ability." / "A self-replacement effect does not modify any event other than the event created by
       the proceeding effect on its source..." / "The condition of a self-replacement effect is evaluated at the
       time the preceding effect is generated." So the base op of the SAME kind, on this card, is the one dropped;
       the condition is read once, as the card resolves, and nothing else on the board is touched. */
    const insteadKinds = new Set();
    /* "DRAW A CARD THEN DISCARD A RANDOM CARD. If a card with 6 or more {p}
       is discarded THIS WAY, ..." — the discard decides the rider, so it
       must happen BEFORE the conditions are read and before the attack's
       total is struck. Same reasoning as declOps' reveal (which changes the
       power it is about to strike with); this one is earlier still, because
       a CONDITION reads its result rather than an op.
       `_discWay` is cleared per resolution: leaving it to accumulate would
       silently turn "this way" back into "this turn", which is the bug this
       whole distinction exists to fix. The pre-run ops are filtered out of
       both the immediate and the deferred op lists so they cannot fire a
       second time on resolution. */
    n._discWay = [];
    /* AND WHAT IT TOOK FROM THE OPPONENT (v3.95), for `_discWay`'s reason:
       left to accumulate it is the NEXT card's condition reading a
       discard it never caused. */
    n._tookWay = [];
    /* A RETURN-TO-HAND IS THIS CARD'S (v4.64). Left from a resolution
       that never reached the filing site it would send the NEXT card
       home; it is keyed by uid besides, so it could only ever match
       the card that set it. */
    delete n._returnSelf;
    n._kwGrant = [];        // cleared with _discWay, and for the same reason
    /* A KEYWORD THE ARSENAL STAMPED ON THIS CARD (v3.71). Azalea's hero
       ability grants dominate to an ARROW it turns face up, and the grant
       is printed "until end of turn" — so it waits on the card, beside
       `_arsPow` and `_arsGA`, and is spent when the card is played. It
       joins `_kwGrant` rather than being a fourth thing to read: that list
       is already the one answer to "what did this resolution grant", and
       `parser.defCap` is already its reader. `_upTurn` is what makes "this
       turn" mean this turn — an arrow held over to the next turn keeps the
       card and loses the keyword. */
    if(card._upTurn === n.turn && (card._arsKw||[]).length){
      n._kwGrant = [...n._kwGrant, ...card._arsKw.map(x => String(x).toLowerCase())];
      n = L(n, `${card.name} came out of the arsenal with ${card._arsKw.join(" and ")}.`);
    }
    n._dmgWay  = 0;         // and so is the damage trace, for the same reason again
    n._dmgWayAlly = false;  // …and whether any of it landed on an ally (J35: "deals damage to a hero" asks)
    /* J35: an "any target" arcane clause's declared target, when it is an ally (CR 1.4.5); spent by the first such clause */
    n._arcTgt = !(P.isAttack(card)) && opts && opts.target && opts.target.kind === "ally" ? opts.target : null;
    n._dmgDeferred = 0;     // …and how many of this card's hits wait on a soak sheet (v4.77)
    n._discDeferred = 0;    // …and how many of its discards wait on the discarder's choice (v4.81)
    n._arsWay  = 0;         // …and the cross-seat arsenal count (v3.88)
    n._costWay = [];        // …and what an optional cost consumed (v3.90)
    /* IS THIS CARD GOING TO RESOLVE ONTO THE LINK? (v3.89) Two routes
       reach `attackRx` — an ACTIVATED ability (`_attackRx`, v3.63) and a
       PLAYED attack reaction — and both need the answer BEFORE the
       condition loop and the op run below, which is why it is a predicate
       rather than a result. */
    const _rxRoute = !!card._attackRx
      || (isAR(card) && !isAttack(card) && !!n.pend && n.pend.by === actorOf(n));
    const preRan = new Set();
    if(fx.ops.some(o=>o[0]==="discardRandom")){
      const pre = fx.ops.filter(o=>o[0]==="draw"||o[0]==="discardRandom");
      n = runOps(n, pre, card.name);
      pre.forEach(o=>preRan.add(o));
    }
    /* THE CROSS-SEAT ARSENAL PUT IS PRE-RUN TOO (v3.88), and for the
       reason v3.60 states: `execute` evaluates the conditions BEFORE it
       runs the ops, so a condition asking what my own ops just did is
       answered against an empty record. Concoct Disorder's second
       sentence — "if 2 or more cards are put into arsenals THIS WAY" —
       is exactly that shape.

       THE `way:` LATE PASS CANNOT SERVE IT, because on an ATTACK card
       `fx.ops` ride to RESOLUTION (`pend.ops`) while `runWayConds` fires
       at DECLARATION. v3.60 says so in as many words and left the attack
       case refusing; the pre-run is the other half of its own answer —
       "pre-run when the op can safely move; the late pass when it
       cannot" — and this op can, because a zone move between two decks
       and two arsenals depends on nothing the attack does.

       IT ALSO MATCHES THE PRINTED TRIGGER. "WHEN THIS ATTACKS" fires on
       declaration; riding to `pend.ops` would put it at resolution, which
       is the existing approximation for the other 14 attack cards that
       print a bare when-this-attacks. This one is moved because its own
       condition asks about it — the rest are measured and left alone. */
    if(fx.ops.some(o=>o[0]==="eachArsPut")){
      const pre = fx.ops.filter(o=>o[0]==="eachArsPut");
      n = runOps(n, pre, card.name);
      pre.forEach(o=>preRan.add(o));
    }
    /* A STANDING ATTACK GRANT PRINTED ON AN ATTACK IS PRE-RUN TOO, so it
       reaches THAT ATTACK. RULING (user, 2026-10-31): V of the Vanguard's
       "Your attacks this combat chain get +1{p} for each Light card charged
       this way" includes V itself: "Yes."

       An attack's `fx.ops` ride to RESOLUTION (`pend.ops`), and the standing
       grant is READ in `linkPumps` — which has already struck the total by
       the time `linkPayload` runs them — so the grant used to land after V's
       own damage and only the NEXT attack carried it (the stated record
       `attack-grant-misses-own-attack`). Made at declaration it is on the
       side when `linkPumps` asks, which is the ONE reader: V takes it once
       there, and the op is kept out of `pend.ops` below so it cannot be made
       a second time at resolution (the grant would stack on every later
       link twice).

       THE COUNTABLE SURVIVES THE MOVE: `n._chgWay` was set from this very
       play's charge cost above and no `pend` is open at a declaration, so
       `chargedRec` reads the right record. THE GATE IS `attacking`, the
       set whose ops ride `pend.ops`; a non-attack card's ops already run
       when it resolves and an attack REACTION (Night's Embrace) is not one
       of these — its grant is made at its own resolution, before the link's
       `linkPumps`. Measured by pool census (2026-10-31): V is the only ATTACK
       card whose ops carry an `atkBuff`. */
    if(attacking && fx.ops.some(o=>o[0]==="atkBuff")){
      const pre = fx.ops.filter(o=>o[0]==="atkBuff");
      n = runOps(n, pre, card.name);
      pre.forEach(o=>preRan.add(o));
    }
    /* THE COUNTER CLOCK FIRES BEFORE THE CONDITIONS ARE READ (v5.19 moved
       it here from the attack branch, QUEUE N3). Malefic Incantation prints
       "when you PLAY an attack action card, remove a verse counter … create
       a Runechant token": a trigger on the play, which resolves above the
       attack, so its Runechant exists before the attack does anything. Read
       after the loop, Hit the High Notes, Shrill of Skullform and Runerager
       Swarm ("if you've played or created an aura this turn") never saw the
       Runechant the very card they are had just made, and the defender
       blocked an attack two or three short of its printed power.

       IT STAYS BELOW THE FIRING-SET CAPTURE at the top of this function
       (`atkTrigAt`), so a Runechant minted here does not pop on the swing
       that made it — v2.23's rule, and the reason it cannot move higher.
       Measured: Malefic is the only `atkPlay` clock in the pool, and its
       only op mints a Runechant. */
    if(isAtkActionCard(card) && from !== "weapon" && from !== "ally" && from !== "aura")
      n = ctrClock(n, "atkPlay");
    /* THE USURPED RUNECHANT'S PAYOUT (v6.42), below the capture for v2.23's
       reason (see where usurp is paid). Its `ga` belongs to the attack and
       is read at the declaration; the Runechants it creates are made here. */
    if(usurpedEntry){
      const _mk = usurpOps.filter(o => o[0] === "rune");
      if(_mk.length){
        n = L(n, `${usurped.name} was usurped — and it pays out.`);
        n = runOps(n, _mk, usurped.name);
      }
      n = payDestroyed(n, [usurped], actorOf(n));
    }
    if(card._drac && act(n).dracCard){
      actMut(n).dracCard = false;
      n = L(n, `${card.name} is Draconic \u2014 the grant is spent.`);
    }
    /* A NON-ATTACK PLAY IS ANNOUNCED BEFORE IT DOES ANYTHING (FEED-7, QA-C).
       The play line used to be printed in the non-attack branch below, AFTER
       this loop had already run every conditional rider — so Oasis Respite
       read "+1 life." and then "You play Oasis Respite.", and the gain looked
       like the card pitched on the line above. Announced here, the play comes
       first on both boards (one copy of `execute`). An attack's declaration
       line stays in its branch: it prints the total and go again, which are
       only known there. */
    if(!attacking) n = L(n, `${act(n).name} ${/^you$/i.test(act(n).name||"") ? "play" : "plays"} ${card.name}${from==="weapon"||from==="hero"||from==="board" ? " — activated" : ""}.`);
    /* ONE "NOT MET" LINE PER CONDITION (v5.53). Display Loyalty prints two
       payloads behind one gate, and the feed said the same refusal twice. */
    const _notMetSaid = new Set();
    fx.conds.forEach(({cond,op,instead,atkHero,wpnOnly})=>{
      /* "THIS CARD'S ATTACKS GET …" IS ABOUT THE SWING, NOT THE CARD
         (v3.58). Three pool weapons print a conditional static on their
         own attacks; the same piece can also be activated for a non-attack
         ability, and the bonus must not follow it there. `from` is the
         route, exactly as it is for an ally (v3.44). */
      if(wpnOnly && from !== "weapon") return;
      /* AN ENTERS-WITH PAYLOAD BELONGS TO THE CARD ENTERING (v5.28, QUEUE
         item 14 [17]). Waxing Specter's "this enters the arena with a +1{p}
         counter" was asked again every time Cosmo swung it, and printed
         "condition not met" on every swing. A board permanent attacking is
         not being played, so its entry clause is not in question. */
      if(op && op[0] === "ctrSelf" && !P.isCardPlay(from)) return;
      /* A "…THIS WAY" CONDITION CANNOT BE ANSWERED YET (v3.60). This loop
         runs BEFORE `fx.ops`, so the trace it asks about is empty — every
         such condition would read false, on every card, forever. They are
         skipped here and evaluated by the LATE pass below, after the
         card's own ops have actually run. */
      if(/^way:/.test(cond)) return;
      /* AND A REACTION CONDITION BELONGS TO `attackRx` (v3.89). It is the
         only route given the hand-blocker count, so this loop can only
         ever answer `reprise` FALSE — and then print that, four lines
         before the reaction pumps the link. The state is identical either
         way; what differs is that the player is told the condition failed
         and then handed the bonus, which is exactly v3.60's shape. */
      if(_rxRoute && RX_CONDS.indexOf(cond) >= 0) return;
      /* AND NEITHER CAN A LATE CONDITION (v3.71), for the same reason one
         step further out: `pumped` and the two defender counts are settled
         at the WALL, and this loop runs at declaration. They were falling
         through to the default `false` here, so the feed said "condition
         not met (pumped)" and then, four lines later, "pumped above base —
         +1 power". THE FEED CONTRADICTING ITSELF is the sev-2 category the
         player trusts (v3.60), and the state was right the whole time.

         Only on the attacking route: `pend.lateConds` is built from this
         same list on that branch alone, so a non-attack printing one has
         no late pass to reach and keeps its honest refusal here. */
      if(attacking && isLateCond(cond)) return;
      /* "WHEN THIS ATTACKS A HERO, IF …" is a trigger with a subject
         wrapped around a gate (v3.46). Mocking Blow booed the crowd off an
         attack on an ally, which is a hero's reaction to being hit by a
         card that never touched them. */
      if(atkHero && !heroTarget){
        n = L(n, `${card.name} is attacking an ally — its "attacks a hero" trigger does not fire.`);
        return;
      }
      if(cond==="defLt2") return; // resolved after blocks
      /* A RIDER ON AN ADDITIONAL DISCARD IS THE COST SITE'S (v4.91). The cost
         is paid below this loop, so asked here "discarded as that cost" read
         an empty record and the feed said "condition not met" one line
         before the same rider fired — Savage Feast's draw, the feed
         contradicting itself (v3.60). The cost site asks it of the cards the
         cost actually took, and says the one line. */
      if((cond==="discard6" || cond==="discard6way") && fx.addCost && fx.addCost.discard) return;
      if(cond==="discard6"){
        /* RULING: check the graveyard for a 6+ power card added THIS turn */
        if(!had6ThisTurn(n)){ n = L(n, `${card.name}: nothing with 6+ power has hit ${sp(act(n))} graveyard this turn.`); return; }
        if(op[0]==="ga") ga = true;
        else if(op[0]==="self" && attacking) n._condSelf = (n._condSelf||0)+op[1];
        /* PIERCING COLLECTS THE SAME WAY (v4.20). The condition loop runs
           BEFORE `pend` is built (v4.04), so a `piercing` op handed to
           `runOps` here finds no attack in flight and is dropped with a
           feed line — which is how Drill Shot's clause did nothing even
           once the parser read it. `self` has had this collector for
           exactly that reason; this is its twin, and the `pend` builder
           folds it into `lateOps`. */
        else if(op[0]==="piercing" && attacking) n._condPierce = (n._condPierce||0)+op[1];
        else n = runOps(n,[op],card.name);
        n = L(n, `${card.name}: a 6+ power card is already in the graveyard — the bonus is live.`);
        return;
      }
      /* RULINGS 2026-07-25 — the engine already held every one of these
         facts, it just had no condition that asked for them: which zone the
         card came from, the life race, the marked state, and how many links
         of this turn's chain are Draconic (link 1 = the turn's first attack). */
      /* RULING: links come from attacks — "the first attack each turn is chain
         link 1" — so non-attack arcane (kind "arc") and the dummy's swing
         (kind "foe") must not be counted. */
      /* AN ATTACK COUNTS ITS OWN CHAIN LINK (v5.55, RULING 2026-10-31). Its
         entry is pushed when it resolves, so at its declaration the strip
         is one short: the attack being declared is added here when it is
         Draconic (`parser.dracNow`, the same four facts `linkPayload`
         stamps). A non-attack is no link (the ruling of 2026-07-25). */
      const dracLinks = P.dracLinks(n.chain, actorOf(n))
        + (attacking && P.dracNow(card, act(n)) ? 1 : 0);
      /* CR 6.1.3 (verbatim): "If a discrete effect is conditional, its condition is evaluated only once, at the
         time the effect would be generated. If the condition is met, the effect is generated - otherwise, it is
         not." Asked here, once, as the card resolves; nothing re-asks it when the board later changes. */
      const met = condMetNow(n, s, card, from, cond, {chargedWay, fused, dracLinks, banPaid});
      const why = condWhy(n, cond, chargedWay, false, dracLinks);
      if(!met){
        if(!_notMetSaid.has(cond)) n = L(n, `${card.name}: condition not met (${why}).`);
        _notMetSaid.add(cond);
        return; }
      if(instead){ insteadKinds.add(op[0]);
        n = L(n, `${card.name}: the condition holds — ${op[0]} ${op[1]} REPLACES the printed value.`); }
      if(op[0]==="ga") ga = true;
      else if(op[0]==="self" && attacking) n._condSelf = (n._condSelf||0)+op[1];
      else if(op[0]==="piercing" && attacking) n._condPierce = (n._condPierce||0)+op[1];
      else n = runOps(n,[op],card.name,card);
    });
    /* ---- "ANOTHER" MUST NOT COUNT THE CARD ASKING (v4.58) -------------
       Colour is pitch: red 1, yellow 2, blue 3. This used to run 460 lines
       ABOVE the condition loop that reads it, so a red card's own play
       incremented `hist.red` before its own gate was asked and
       `(hist.red||0) > 0` was satisfied BY THE CARD ITSELF.

       MEASURED: SEVEN POOL RECORDS ASK A COLOUR CONDITION AND ALL SEVEN
       PRINT "ANOTHER" — and every one is the colour it asks about, so the
       printed word was dropped on all of them. Blaze Headlong is the
       sharpest: "if you've played another red card this turn, this gets GO
       AGAIN", which is an action point (CR 5.3.5), gained on every play with
       no other red card. The five blue ones are transcend.

       NO TOOL HERE COULD SEE IT. All seven read `tier: full`, because the
       clause IS consumed; and `COND-BYPASSED` needs an unconditional TWIN to
       compare a gate against, so a gate that is PRESENT and always true
       leaves the fairness sweep nothing to compare — v3.57's lesson and
       v4.19's, about a gate that is decoration rather than one that vanished.

       THE ENGINE ALREADY KNEW THE RULE AND APPLIED IT TO ONE COUNTER.
       `hist.non` (the non-attack branch) and `hist.playTy` (v3.38) are both
       recorded AFTER the card resolves and BOTH carry a comment saying
       "ANOTHER must not count the card asking" — and the condition
       evaluator's own comment three lines above the colour rows says these
       "count a pitch VALUE and say 'another'". A recorded reason sitting
       beside the defect it describes (v3.69).

       IT SITS AFTER THE LOOP RATHER THAN BESIDE `hist.non`, because that
       site is inside the NON-ATTACK branch and both cards this fixes are
       ATTACKS — an attack's `fx.ops` ride to resolution and it never reaches
       there. After the loop is reached by every play, so the counter is
       still incremented for the NEXT card either way, which is the half that
       must not regress.

       AND `CONDONHIT_CONDS` DOES NOT LIST `red`/`blue`, so no hit-time
       evaluator can ask this later in the same resolution — measured, so the
       ordering question is only ever about the declaration loop. */
    if(card.pitch===3) actMut(n).hist = {...act(n).hist, blue:(act(n).hist.blue||0)+1};
    if(card.pitch===1) actMut(n).hist = {...act(n).hist, red:(act(n).hist.red||0)+1};
    /* WHICH CARDS WERE PLAYED, BY NAME (v4.89) — `hist.playNames`, the
       record "if you've played a Nimblism this turn" asks. Here for the
       colour counters' reason: this line is reached by every play, attack
       or not. An ACTIVATION is not a play (a weapon swing, an ally's or an
       aura's attack, an ability's powCard), so `isActivation` — the one
       reader of that question, v4.86 — keeps them out. */
    if(!P.isActivation(card, from))
      actMut(n).hist = {...act(n).hist, playNames: [...(act(n).hist.playNames || []), norm(card.name)]};
    /* AND WHICH ARENA PERMANENTS WERE ACTIVATED, BY NAME (v6.44) —
       `hist.actNames`, the record Viserai, Usurper asks ("if you've created
       or ACTIVATED a Gate to i'Arathael this turn"). Creation is
       `madeNames`; this is its twin. Recorded here, where the ability's
       powCard resolves, while the permanent is still on the board (a
       "destroy this" cost removes it further down). */
    else if(from === "board"){
      const _ae = (act(n).board || []).find(x => x && ("bp" + x.uid) === card.uid);
      if(_ae && _ae.card) actMut(n).hist = {...act(n).hist,
        actNames: [...(act(n).hist.actNames || []), norm(_ae.card.name)]};
    }
    /* AND AN ATTACK'S TYPE WORDS (v5.53). `hist.playTy` was written in ONE
       place, after the non-attack branch — and the attack branch returns
       before it — so no attack card ever entered the record. "If you've
       played a Lightning card this turn" (Star Fall, Static Shock) never
       counted Fry, Lightning Surge, Path of Same Ends, Rush of Power or
       Second Strike, and Fealty's clock could not see a Draconic attack.
       Recorded here, after the card's own conditions, for `playNames`'
       reason one line up. A weapon swing is activated, not played. */
    if(attacking && P.isCardPlay(from)){
      const _ty = playTyOf(card);
      if(_ty.length) actMut(n).hist = {...act(n).hist, playTy: [...(act(n).hist.playTy || []), _ty]};
    }
    /* ---- THE LATE "…THIS WAY" PASS, ONE BODY, BOTH BRANCHES (v3.62) --
       `execute` evaluates `fx.conds` BEFORE it runs the card's ops, so a
       condition asking what its own resolution just did reads an empty
       trace — false on every card, forever. These are skipped by the main
       loop and answered here, once the facts exist.

       IT IS ONE BODY BECAUSE THERE ARE TWO BRANCHES. A non-attack's ops
       run at ~2230; an attack's on-attack trigger fires at ~2150 and its
       `pend` was built BEFORE that. Two copies of this loop is the
       drift this file names on nearly every page — so the difference
       between the branches is expressed as the `grantGa` callback and
       nothing else.

       GO AGAIN IS THE ONE OP THAT CANNOT JUST `runOps`. It is a GAIN of
       an action point (CR 5.3.5) that the surrounding code tracks in a
       local, and on the attack path it has already been copied into
       `pend` — so each caller says how to apply it. */
    /* A HIT THAT WAITS ON A SOAK SHEET HAS NOT LANDED YET (v4.77).
       `arcaneHit` defers the damage into the arcane-barrier answer whenever
       the hero being hit could pay for a barrier, so at this point the trace
       reads 0 for a hit that may be about to land in full — and every
       "…if damage is dealt this way" was answered FALSE against a hero
       wearing a barrier, even one who then declined it. Six pool cards in
       three precons (Aether Icevein, Polar Cap, Aether Quickening, Open the
       Flood Gates, Path of Same Ends, Turn to Mindfire), all weaker than
       printed, all `tier: full`. So a condition about DEALT damage is handed
       to the sheet the damage waits on, and `settleWayRider` answers it when
       the sheet is. Every other `way:` fact is already true here. */
    const holdWayRider = (nn, add) => {
      const q = nn.promptQ || [];
      let at = -1;
      for(let i = q.length - 1; i >= 0; i--)
        if(q[i] && (q[i].tag === "soak" || q[i].ward) && q[i].src === card.name && q[i].by === actorOf(nn)){ at = i; break; }
      if(at < 0) return null;
      /* NO "DAMAGE ALREADY LANDED" FIELD, and that is measured: every card
         that reaches here deals exactly ONE arcane instance, so what landed
         before the sheet is always 0 (`test/waydealt.test.js` pins the
         premise). A field that can only read 0 is dead rules code (v4.11). */
      const prev = q[at].wayRider || {card: card.name, seat: actorOf(nn), fused: !!fused, conds: []};
      const rider = {...prev,
                     conds: [...prev.conds, ...(add.conds || [])],
                     tapSpec: add.tapSpec || prev.tapSpec || null};
      return {...nn, promptQ: q.map((sp, i) => i === at ? {...sp, wayRider: rider} : sp)};
    };
    const runWayConds = (nn, grantGa) => {
      const held = [];
      for(const {cond, op} of fx.conds){
        if(!/^way:/.test(cond)) continue;
        if(/^way:dealt/.test(cond) && (nn._dmgDeferred || 0) > 0){ held.push({cond, op}); continue; }
        /* …AND A DISCARD THAT WAITS ON ITS DISCARDER'S CHOICE (v4.81) has not
           happened either: "if a yellow card is discarded this way" is asked
           of the card the sheet names, when it names it. */
        if(/^way:(discardPitch|took)/.test(cond) && (nn._discDeferred || 0) > 0){
          const hd = attachDiscardRider(nn, card.name, actorOf(nn), {conds: [{cond, op}]});
          if(hd){ nn = L(hd, `${card.name}: that waits on which card is discarded.`); continue; }
        }
        if(!thisWayMet(cond, {disc: nn._discWay, dmg: nn._dmgWay, ars: nn._arsWay,
                              took: nn._tookWay, fused, ally: !!nn._dmgWayAlly})){
          nn = L(nn, wayMissLine(card.name, cond));
          continue;
        }
        if(op[0] === "ga"){ grantGa(); nn = L(nn, `${card.name}: it happened this way — go again.`); }
        else nn = runOps(nn, [dealtX(op, nn._dmgWay || 0)], card.name);
      }
      if(held.length){
        const h = holdWayRider(nn, {conds: held});
        if(h) nn = L(h, `${card.name}: whether its damage lands waits on ${(h.promptQ || []).some(q => q && q.ward && q.wayRider) ? "which ward goes" : "the arcane barrier"}.`);
      }
      return nn;
    };

    /* THE ARSENAL FACE-UP PUT, AS ONE BODY CALLED FROM BOTH BRANCHES.

       It used to live inside `if(attacking)` alone — and NOT ONE CARD IN
       THE POOL THAT PRINTS IT IS AN ATTACK. Measured: three distinct
       cards set `fx.arsenalPut`, and all three are non-attacks (Call in
       the Big Guns, a Ranger Action; Bull's Eye Bracers, Arms equipment;
       Death Dealer, a Bow). So the whole v2.33/v2.34 face-up mechanism —
       `_faceUp`/`_upTurn`, `arsenalUp`, the Bracers' `arsStamp` — was
       built, drilled, documented as live, and unreachable from `execute`.

       THIS IS v3.20's BUG, VERBATIM, ONE MECHANIC OVER. Its note says it
       in as many words: "the only queue site was inside `if(attacking)`
       while every card that needed it was a non-attack". A fix written
       for one mechanic is not a fix for the shape, and the shape is what
       recurs — v3.43's rule that a guard belongs to the SHAPE, not to the
       version that wrote it.

       KEPT AS TWO CALL SITES RATHER THAN MOVED, following the `optCost`
       precedent: an attack that printed an arsenal put would work, and
       there is still exactly one body deciding what the put does. The
       else-branch is why this cannot be two copies — it is the line that
       tells the player their arsenal was full, and a second copy of a
       message is a second copy of a rule. */
    const arsPutQueue = (nn) => {
      if(!fx.arsenalPut) return nn;
      if(fx.arsenalPut.needEmpty ? arsEmpty(act(nn)) : arsFree(act(nn)) > 0){
        nn.promptQ = [...(nn.promptQ||[]), {
          tag:"pick", side:actorOf(nn), src:card.name,
          zone:"hand", to:"arsenal", filter:fx.arsenalPut.filter, min:0, max:1,
          ops:fx.arsenalPut.ops, arsStamp:fx.arsenalPut.stamp, faceUp:true,
          title:"Put an arrow face up in your arsenal?",
          hint:MAY + " An effect that needs the arrow face up in the arsenal will work."}];
        return nn;
      }
      return L(nn, fx.arsenalPut.needEmpty
        ? `${card.name}: it needs an empty arsenal — the rest of the card still resolves.`
        : `${card.name}: ${sp(act(n))} arsenal is occupied — the rest of the card still resolves.`);
    };
    if(attacking){
      /* Declaration-time ops. An attack's own ops normally wait for
         resolveStack, but a reveal that changes THIS attack's power has to
         happen before the total is struck — Ravenous Rabble reveals, then
         drops by the revealed card's pitch. Excluded from pend.ops below so
         they cannot fire twice. */
      actMut(n).hist = {...act(n).hist, atkNames:[...(act(n).hist.atkNames||[]), norm(card.name)],
        /* WHAT KIND OF ATTACK, AND WAS IT PLAYED (v6.47): "your first Illusionist attack each
           turn" and "the first Illusionist attack action card you PLAY each turn" ask which
           earlier attacks a qualifier matched. A stub `qualMatches` can read (type line and
           structured types), recorded at the declaration, so the current attack is the last. */
        atkTy:[...(act(n).hist.atkTy||[]), {tt: String(card.tt || "") + (card._drac ? " Draconic" : ""),
          ty: (card.ty || []).slice(), play: P.isCardPlay(from)}]};
      /* THE OTHER SEAT'S HERO HAS BEEN ATTACKED (v6.43) — `noteAttacked`;
         an attack aimed at an ally attacked the ally (CR 1.4.5). */
      if(heroTarget) n = noteAttacked(n, 1 - actorOf(n));
      /* a queued "next <named> card you play gains +N" */
      const gave = EAR.fn ? [] : null; let _named = 0;   /* who gave this attack its power, for a finished game's count (`EAR`) */
      if(act(n).namedBuff && act(n).namedBuff.name === norm(card.name)){
        _named = act(n).namedBuff.amount; gift(gave, _named, {named:true});
        n._condSelf = (n._condSelf||0) + act(n).namedBuff.amount;
        n = L(n, `${card.name} was primed — +${act(n).namedBuff.amount} power.`);
        actMut(n).namedBuff = null;
      }
      const declOps = fx.ops.filter(o=>o[0]==="reveal"||o[0]==="revPitch"||o[0]==="revColorPitch");
      if(declOps.length) n = runOps(n, declOps, card.name);
      /* RULING (Overblast): +1 per boost already made on this combat chain */
      const pb = fx.ops.filter(o=>o[0]==="perBoost").reduce((a2,o)=>a2+o[1],0);
      if(pb){ const add = pb*(n.boostChain||0);
        n._condSelf = (n._condSelf||0)+add;
        n = L(n, `${card.name}: ${n.boostChain||0} boost${(n.boostChain||0)===1?"":"s"} on this chain — +${add} power.`); }
      /* +N PER ATTACK THAT HAS **HIT** THIS COMBAT CHAIN — Salt the Wound
         (v4.48), and it lands here for `perBoost`'s reason: the count is a
         fact about links ALREADY on the chain, so nothing about this
         attack's own resolution can change it. `parser.chainHits` is the
         one reader (`dracLinks`' sibling) and the asking attack is not yet
         on the strip, which is what "have hit" says. */
      const pch = fx.ops.filter(o=>o[0]==="perChainHit").reduce((a2,o)=>a2+o[1],0);
      if(pch){ const _hits = P.chainHits(n.chain), add = pch*_hits;
        n._condSelf = (n._condSelf||0)+add;
        n = L(n, `${card.name}: ${_hits} attack${_hits===1?" has":"s have"} hit this chain — +${add} power.`); }
      /* qualified buffs only apply to an attack the printed restriction
         allows — qualMatches reads printed fields and printed keyword
         lines, never free rules text.

         TWO OF THE ATOMS ARE ABOUT THE PLAY, NOT THE CARD (v3.31), so
         they are handed in from here: Scout the Periphery restricts to an
         attack "you play FROM ARSENAL" and Re-Charge! to one "YOU BOOST",
         and neither is knowable from the card alone. A caller that does
         not say answers no and the buff waits — the same direction
         `defendValue` takes with an absent condition. */
      /* `atk: true` — THIS PLAY IS AN ATTACK, which is the branch we are
         in (`attacking`, above). A qualifier that names one asks the
         CALLER rather than re-deriving it from the card, because a
         weapon's type line carries no "Attack" (v3.43). */
      const qCtx = {from, atk: true, boosted: isBoostPlay(n, card)};
      const qBuff = (act(n).buffQ||[]).filter(b=>qualMatches(b.q, card, qCtx)).reduce((a2,b)=>a2+b.amt,0);

      /* A GRANT THAT DOES NOT MATCH IS NOT SPENT, IT WAITS (v2.30) —
         unless the printed line named YOUR NEXT ATTACK and the qualifier
         is a condition on it (`once`, v4.12). Flying High's red printing
         hands the go again to a red attack and the +1 to nobody; kept,
         it would wait for a blue attack the sentence never named. */
      const qKept = (act(n).buffQ||[]).filter(b=>!b.once && !qualMatches(b.q, card, qCtx));
      /* AND ANY ABILITY THOSE BUFFS GRANTED comes with them. Warrior's
         Valor's `and "When this hits, it gets go again."` belongs to the
         attack that collects the pump, so it is gathered here, from the
         entries that actually matched, and joins this attack's own on-hit
         ops below. A buff that did NOT match keeps its rider and waits. */
      const _qr = (act(n).buffQ||[]).filter(b=>b.rider && qualMatches(b.q, card, qCtx));
      const qRider = _qr.reduce((a2,b)=>a2.concat(b.rider.onHit||[]), []);
      /* AND WHOSE HIT IT ASKS ABOUT COMES WITH IT (v3.45). Yo Ho Ho!
         grants "When this hits a HERO, create a Gold token"; landing that
         on an ally hit is the same bug one grant further out. */
      const qRiderHero = _qr.reduce((a2,b)=>a2.concat(b.rider.onHitHero||[]), []);
      /* AND A GRANTED RIDER MAY CARRY A GATE (v3.95). Loot the Arsenal and
         Loot the Hold each grant a TWO-SENTENCE ability whose second half
         is conditional on the first having taken something — so the grant
         rides as `condOnHit` entries, the shape `fx.condOnHit` already
         uses, and is re-checked at the hit rather than at declaration. */
      const qRiderCond = _qr.reduce((a2,b)=>a2.concat(b.rider.condOnHit||[]), []);
      /* AND A STATIC ONE LANDS ON THE LINK (v4.69). Release the Tension's
         "defense reactions can't be played from arsenal this chain link" is
         about the chain link THIS attack opens, so it rides into `pend` —
         whose lifetime is that link — and `drxBarWhy` reads it there. */
      const qNoDrx = _qr.filter(b=>b.rider.noDrx)
        .map(b=>({from: b.rider.noDrx === true ? null : b.rider.noDrx, src: b.src || null}));
      if(qRider.length) n = L(n, `${card.name} carries a granted ability into the chain.`);
      /* AND A RIDER CAN GRANT GO AGAIN ON A FACT ABOUT THE PLAY (v4.13).
         Weave Lightning's "if it's FUSED, it gets go again" is about the
         card that collects the pump, so it rides on the entry that waits
         for it — and `fused` is not a printed field, it is HOW THE CARD
         WAS PLAYED (v3.96), settled at the top of this function. It is
         read here rather than in `qualMatches` for that reason: the
         matcher reads the CARD, and no reader of the card can answer it.

         GO AGAIN IS A GAIN, NOT A REFUND (CR 5.3.5) — so it sets the same
         `ga` the printed keyword and every other grant set, and the feed
         says which grant paid for it. */
      for(const b of _qr){
        if(b.rider.gaIf !== "fused") continue;
        if(fused){ ga = true; n = L(n, `${card.name} was fused — that grant carries go again.`); }
        else n = L(n, `${card.name}: that grant's go again needed this to be fused.`);
      }
      /* what a face-up arsenal trigger stamped on this card, and only for
         the turn it was stamped — "this turn" is printed on the arrow. */
      const arsPow = (card._arsPow && card._upTurn === n.turn) ? card._arsPow : 0;
      /* AND WHAT A BANISH-RIDER STAMPED ON IT (v3.92) — Mounting Anger's
         "it gets +1{p}", which belongs to the BANISHED card rather than
         to the attack that banished it (v2.29's pin).

         TWO GRANTS FROM ONE PRINTED SENTENCE EXPIRE BY ONE RECORD. The
         arsenal stamp above carries its own `_upTurn` because an arsenal
         card genuinely survives to later turns; this one does not need a
         twin, because the SAME sentence prints "and you may play it this
         turn" and `playableFromZone` refuses the card from banish on any
         other turn. Measured over all 797 records: four read the banish
         zone and not one returns a card from it to hand, so there is no
         route by which the pump could outlive `_playTurn`.

         A second turn record beside it would be v3.77's dead guard — and
         it could not be applied consistently anyway, because the cost
         half of the same rider is read by `effCost`, which is called from
         twenty sites and is handed no turn. One record, both halves. */
      const banPow = card._banPow || 0;
      /* "it gets -N{p} unless you pay {cost}" (Look Tuff) — THE PLAYER'S
         CALL, ON THE SHARED PAY SHEET (v5.24).

         This used to auto-pay out of FLOATING resources and otherwise say
         "can't pay" — while the hand held pitchable cards, so the feed
         stated a falsehood and the player was denied a printed choice
         (pitching is on demand, RULING 2026-08-01). The reason it gave was
         a timing wall that v4.80 removed: a sheet queued when an attack is
         declared opens at the declaration on both boards, so the answer
         lands on THIS swing. Declining runs `elseOps`, the "unless" half
         `buildPrompt` has carried since v2.75, and `self` lands it on the
         open link. Only a seat that cannot reach the cost even by pitching
         takes the penalty without being asked, and the line says why. */
      const payOrLose = fx.ops.find(o=>o[0]==="payOrLose");
      let payPenalty = 0;
      if(payOrLose){
        const [,penAmt,cost] = payOrLose;
        const reach = act(n).res + P.payCeiling(act(n), card);
        if(reach < cost){ payPenalty = -penAmt; n = L(n, `${card.name}: the cost can't be paid, even by pitching — it gets -${penAmt}{p}.`); }
        else n.promptQ = [...(n.promptQ||[]), {tag:"pay", side:actorOf(n), src:card.name, cost,
          ops:[], elseOps:[["self", -penAmt]],
          title:`Pay ${cost}, or lose ${penAmt} power?`,
          hint:`Unless ${cost} is paid, ${card.name} attacks with ${penAmt} less power.`}];
      }
      /* FRAILTY IS NARROW, AND THE SCOPE IS PRINTED ON THE TOKEN (v3.09):
         "Attack action cards you've played FROM ARSENAL and your WEAPON
         attacks get -1{p}." An attack action from hand is untouched.

         The `fra` counter this replaces shaved ANY incoming swing, which
         is a blanket debuff where the card prints two narrow cases —
         stronger than printed, and the direction that steals games. It is
         read off the board here, the same way `frostCount` is read inside
         `effCost`, because the token sits with the hero it weakens. */
      const frail = frailtyCount(act(n));
      const frailPen = (frail && (from==="weapon" || (from==="arsenal" && isAttack(card)))) ? -frail : 0;
      if(frailPen) n = L(n, `Frailty saps ${card.name} by ${-frailPen}{p} — ${from==="weapon"?"a weapon attack":"an attack action from arsenal"}.`);
      /* ---- ARAKNI'S CLAUSE 1 (v3.75) --------------------------------
         "Your attacks with STEALTH that are attacking a MARKED hero get
          +1{p} and \"When this hits, this gets go again.\""

         THREE GATES, ALL SETTLED AT DECLARATION — which is why this is
         not a late condition (v3.71): the mark is already on the opposing
         hero, stealth is a printed fact, and the attack-target is the
         caller's answer, taken at the top of `execute`.

           printedKw   the card CARRIES stealth as printed rules text.
                       Measured: 18 pool cards print it, 7 more only NAME
                       it (Night's Embrace, Stalker's Steps, Stains of
                       the Redback…) and NOTHING in the pool grants it, so
                       `hasKw` would hand the bonus to seven cards that do
                       not have the keyword — v2.84's three questions.
           foe.marked  the mark is on the hero being attacked
           heroTarget  CR 1.4.5 — an attack on an ALLY is not attacking a
                       hero at all, marked or otherwise (v3.46)

         THE RIDER IS AN ON-HIT `ga`, joined into `pend.onHit` beside the
         other granted riders. `runOps`' `ga` sets `_gaGrant` and
         `linkPayload` folds it onto the link, so BOTH boards carry it —
         and it fires only on a hit, which is what "when this hits" says. */
      /* RULING-A, BUILT ON THE CR (ship/rules-qa): THE MARK GATE IS NOT
         SETTLED HERE ANY MORE. Arakni's line is a STATIC ability — CR 5.4.2
         CR 5.4.1: "A static ability is an ability that generates effects without resolving a layer on the
         stack. Static abilities are written as statements."
         "Static abilities that are functional generate static continuous
         effects.[6.2.3]", and CR 6.2.3 "A static-continuous effect is a
         continuous effect generated by a static ability." CR 6.2.3c
         (verbatim, rules.fabtcg.com) says "A static-continuous effect
         only applies to an object while it has the properties described by
         the effect - if the properties of an object change, the static
         effect may no longer apply to that object." CR 6.2.3d: "If a
         static-continuous effect is conditional on being generated,[1.8.4]
         its condition is evaluated at all times." Prey Spotters can mark
         mid-link and Danger Digits' hit can clear the mark (QA-A S-3), so
         "attacking a MARKED hero" is read in `linkPumps`, where the standing
         grants are. Stealth and the hero target are printed / declared facts
         and stay here; `pend._sm` carries the magnitude to that read.
         (Contrast CR 6.2.2d, a LAYER effect's condition: "evaluated only
         once, at the time the effect would be generated" — that is a card
         resolving, not a hero's printed line.) */
      const _sm = bAct(n).stealthMarkedBuff || 0;
      const smBuff = 0, smRider = [];
      const smCand = (_sm && printedKw(card, "stealth") && heroTarget) ? _sm : 0;
      /* "YOUR FIRST ATTACK EACH TURN GETS +1{p}" (v4.83) — a STANDING static
         on a permanent in the arena, read here, at the declaration. `hist.atk`
         counts attacks that have RESOLVED this turn (`linkPayload`), so it is
         0 exactly while this attack is the turn's first. Two copies are two
         grants. Weapon swings and ally attacks are attacks too, and they come
         through this line. */
      let faBuff = 0;
      if((act(n).hist.atk || 0) === 0){
        for(const b of (act(n).board || [])){
          const f = b && b.card ? (P.fxParse(b.card).firstAtk || 0) : 0;
          if(f > 0){ faBuff += f; gift(gave, f, {src:b.card.name}); n = L(n, `${b.card.name}: the first attack this turn gets +${f}{p}.`); }
        }
      }
      /* "THE FIRST <qual> ATTACK ACTION CARD YOU PLAY EACH TURN GETS +N{p}" and "YOUR FIRST
         <qual> ATTACK EACH TURN LOSES AND CAN'T GAIN PHANTASM" (v6.47, Pierce Reality and
         Passing Mirage) — the same board static with a qualifier. `hist.atkTy` holds this
         turn's declared attacks with this one last, so it is the first such attack exactly
         when it matches and nothing earlier did. Read here, at the declaration, from every
         permanent its controller has in the arena; two copies are two grants. */
      const _firstOf = (q, playedOnly) => {
        const seen = (act(n).hist.atkTy || []).filter(e => e && (!playedOnly || e.play));
        return seen.length > 0 && qualMatches(q, card, {...qCtx})
          && seen.filter(e => qualMatches(q, e, {atk: true, from: qCtx.from})).length === 1;
      };
      let fpBuff = 0;
      const _loseKw = [];
      for(const b of (act(n).board || [])){
        if(!b || !b.card) continue;
        const bfx = P.fxParse(b.card);
        for(const g of (bfx.firstPlayBuff || []))
          if(P.isCardPlay(from) && _firstOf(g.q, true)){
            fpBuff += g.n; gift(gave, g.n, {src:b.card.name}); n = L(n, `${b.card.name}: ${card.name} is the first ${P.qualLabel(g.q).replace(/^an? /, "")} played this turn — +${g.n}{p}.`); }
        for(const g of (bfx.firstLoseKw || []))
          if(_firstOf(g.q, false) && _loseKw.indexOf(g.kw) < 0){
            _loseKw.push(g.kw); n = L(n, `${b.card.name}: ${card.name} loses ${g.kw}.`); }
      }
      faBuff += fpBuff;
      const bonus =(fx.self||0)+(n._condSelf||0)+act(n).buffNext+qBuff+arsPow+banPow+payPenalty+frailPen+smBuff+faBuff;
      /* CAPTURED HERE BECAUSE ITS SIBLING IS DELETED BELOW (v4.20).
         `_condPierce` is the condition loop's collector for a piercing
         grant, and `_condSelf` is cleared a few lines down — long before
         `pend` is built. Read at the pend site instead it is always
         undefined, which is exactly how the first draft of this build
         made Drill Shot go on doing nothing while every parse assertion
         passed. */
      const _pierce = n._condPierce || 0;
      /* +1{p} COUNTERS ARE PART OF THE WEAPON'S POWER, not a bonus on the
         swing. They sit on the piece and travel between turns, so a
         counter-bearing blade is simply a bigger weapon — which is what
         makes "base {p}" checks elsewhere read it too. Counters only ever
         land on a permanent, so this is asked of the weapon route alone. */
      /* AN AURA CARRIES ITS COUNTERS THE SAME WAY A WEAPON DOES (v3.84).
         `ctrPut`'s candidate scan has covered the BOARD as well as the
         gear since v3.55, and Enigma's deck is where those counters come
         from — Astral Etchings, Uphold Tradition and Spectral
         Manifestations all put +1{p} on an aura with ward. */
      /* A +1{p} COUNTER MODIFIES POWER (P5d3): the counter's value is added to the attack's power. Driven in
         test/cosmo.test.js.
         CR 1.15.2a (verbatim): "A counter with a numerical value and symbol that corresponds to an object property
            modifies that property of the object it is on. This modification is considered a rule, not an effect, but
            does take place at the same time as continuous effects that modify the object in the same way." */
      const powCtr = (from==="weapon" || from==="aura")
        ? ((act(n).counters[card.uid]||{}).pow||0) : 0;
      /* AN AURA'S BASE {p} IS ITS WARD (v3.84). The card prints no power
         at all — Spectral Shield's whole text is "Ward 1" — so reading
         `card.power` gives 0 and every Spectral Shield swings for
         nothing, which is what a 0-power weapon looked like before v3.83
         routed it away. The number comes from the grant, which read it
         off the aura's own printed keyword line. */
      /* A PRINTED BASE-POWER **DEFINITION** (v4.49). Plasma Barrel Shot
         prints "this card's {p} is equal to 1 plus the number of times
         you've boosted this combat chain" and prints no power at all, so
         `card.power||0` gives 0 and the Gun swung for nothing.

         IT REPLACED AN INLINE REGEX OVER RAW TEXT IN `build.js` that was
         DEAD TWICE OVER: gated on `isWeapon`, which was false for the one
         card that needs it, and spelling "you have boosted" where the card
         prints "you've". So this branch had never once run — dead rules
         code that reads like a rule (v4.11).

         AND THE COUNTERS RIDE ON TOP, which the old branch dropped. A
         +1{p} counter is not the printed base (v3.78's rule at the other
         end: the card says BASE, so the counter goes on top), and the aura
         branch beside this one has always added it. */
      /* THE BASE IS `basePowOf`'s (v4.92) — the one reader every "base
         {p}" question now asks, so the number the swing is struck from and
         the number a `pumped` gate compares against cannot disagree. */
      const base = basePowOf(card, from, n) + powCtr;
      let total = base + bonus;
      gift(gave, (fx.self||0) + (n._condSelf||0) - _named + payPenalty, {own:true}); gift(gave, act(n).buffNext, {next:true}); gift(gave, arsPow + banPow, {mark:card.uid});
      if(gave && qBuff) act(n).buffQ.filter(b=>qualMatches(b.q, card, qCtx)).forEach(b => gift(gave, b.amt, {e:b}));
      gift(gave, frailPen, {src:"Frailty"}); gift(gave, powCtr, {ctr:card.uid});
      if(powCtr) n = L(n, `${card.name} carries +${powCtr}{p} in counters — it swings at ${base}.`);
      /* a qualified buff that did NOT match is not spent — it waits for an
         attack it actually applies to */
      actMut(n).buffNext = 0; actMut(n).buffQ = qKept; delete n._condSelf; delete n._condPierce;
      /* CLEARED TO `false`, NOT DELETED, AND WRITTEN THROUGH `actMut`.
         Both of these broke two standing rules on one line each:

           `delete` removed a field `makeSide` DECLARES, so the two seats
           stopped declaring the same shape — `SIDES-ASYMMETRIC`, which is
           an error-severity invariant and the thing that says a second
           human cannot occupy a seat. It never fired because nothing at
           the table could reach these lines until judge.js learned to
           activate an ability (v3.04); the trainer's own rite path hid it
           because `withPriority`/`setG` rebuild the side anyway.

           And they wrote through `act()`, which READS. The side object is
           the very one React already rendered — `{...s}` is shallow — so
           the write reaches back into a previous state. That is the access
           rule CLAUDE.md spends a section on, in the file that should be
           the last place to break it. */
      /* THE LINE NAMES THE CARD THAT COLLECTED IT (v5.08). It read "The
         rite empowers this swing" — Viserai's flavour — for EVERY waiting
         go again, so Boltyn's attack after Agility was narrated as a rite.
         The grant is a bare boolean and records no source; the feed line
         that MADE it names one (below, in `runOps`), and this names the
         attack that spends it, `takeGaNext`'s own voice. */
      if(act(n).gaNext){ ga = true; actMut(n).gaNext = false; n = L(n, `${card.name} is the attack that grant was waiting for — go again.`); }
      /* AND ANY ABILITY THE GRANT CARRIED comes with it (v3.42) — Avast
         Ye!'s "…gets go again and \"When this hits a hero, create a Gold
         token.\"" `qRider` above gathers the same shape off `buffQ`; this
         is its `gaNextQ` twin, joined into the same `pend.onHit` below so
         neither list has to know the other exists. */
      let gaRider = [], gaRiderHero = [], gaSrc = null;
      { const _gq = takeGaNext(n, card, qCtx);
        if(_gq){ ga = true; n = L(n, `${card.name} is what that grant was waiting for — go again.`);
          if(_gq.rider){
            gaRider = _gq.rider.onHit || [];
            gaRiderHero = _gq.rider.onHitHero || [];
            if(gaRider.length || gaRiderHero.length) gaSrc = _gq.src || null;
            if(gaRider.length || gaRiderHero.length)
              n = L(n, `${card.name} carries a granted ability into the chain.`); } } }
      /* THE DEFENDER CAP RIDES ON `pend` (v3.64), taken here for the same
         reason `takeGaNext` is: the grant names "your NEXT attack", and
         this is the play that either matches it or does not. It goes onto
         the link because the WALL is built from `pend` on both boards, and
         `parser.defCap` is the one reader that combines it with the card's
         own dominate. */
      /* THE CARD'S OWN DOMINATE IS FOLDED IN HERE, NOT LEFT TO THE WALL
         (v3.71). `parser.defCap` merges a held grant with the card's
         printed keyword, and BOTH walls call it — but judge.js calls it
         with no `kwGrant`, and `_kwGrant` is resolution-scoped, so a
         dominate the card was GRANTED rather than printed reached the
         trainer's wall and never the table's. Pulping is the pool's only
         such card ("if a card with 6 or more {p} is discarded this way,
         this gets dominate") and its restriction was silently dropped at
         the table for as long as the table has resolved card text.

         Folding it onto `pend` is idempotent for a card that PRINTS
         dominate — the wall re-reads the same card and takes the tightest
         of two identical caps — so this adds the granted case and changes
         nothing else. Declaration is the only moment both facts exist. */
      /* THE MESSAGE BELONGS TO THE TAKEN GRANT, NOT TO THE MERGED CAP.
         Folded together, an attack that simply PRINTS dominate announced
         itself as "what that restriction was waiting for" — a feed line
         about a grant that never existed, which is the sev-2 category the
         player trusts. Two names, two facts. */
      const _held = takeDefCap(n, card, qCtx);
      if(_held) n = L(n, `${card.name} is what that restriction was waiting for — no more than ${_held.n} ${_held.count==="nonBlock"?"non-block":"hand"} card${_held.n===1?"":"s"} may defend it.`);
      const _cap = defCap(card, _held, {kwGrant: n._kwGrant});
      const runeOnHit = act(n).runeHitNext || 0; if(runeOnHit) actMut(n).runeHitNext = 0;
      /* THE COUNTER CLOCK, ON THE PLAY ROUTE (v4.23). This was an inline
         regex over one card's raw text, ticking a `b.verse` field that no
         other counter in the game uses — so Malefic Incantation worked
         and the four Hyper Driver records printing the identical clock
         did nothing at all. `ctrClock` reads the printed line for both.

         "PLAY AN ATTACK ACTION CARD" IS THE PRINTED SUBJECT, so a weapon
         swing, an ally's activated attack and an aura's granted one are
         all excluded — `isAtkActionCard` answers the card half and `from`
         the route half, the same split `atkTrigAt` makes a few lines
         down (v3.65).

         AND THE DEPARTING CARD REACHES THE GRAVEYARD NOW. The inline walk
         simply did not push a spent aura back onto the board, so the card
         was in NO zone — which `invariants.js` cannot see, because its
         census catches a card in TWO zones and one in none falls out of
         it silently. `sweepArena` files it, turn-stamped. */
      /* (the play clock fired above the condition loop — v5.19) */
      /* PAID AT THE HOLD, AT THE TABLE (v4.91) — `judge.holdPlay` takes the
         discard when the card is played, and the cards ride in here as
         `_addDiscPaid` so the rider below reads them and nothing is paid
         twice. They are NOT credited to `_discWay`: its only reader of a
         discard6 rider is the condition loop above, which has already run —
         a credit here was a sabotage that came back SILENT (v4.11). A
         premise drill holds the one card printing an additional discard to
         having no other reader of it. */
      if(fx.addCost && fx.addCost.discard && (n._addDiscPaid || act(n).hand.length)){
        let _pc;
        if(n._addDiscPaid){ _pc = {game: n, discarded: n._addDiscPaid}; delete n._addDiscPaid; }
        else _pc = payAddCost(n, card, fx);
        n = _pc.game;
        const bigDiscard = _pc.discarded.some(c2=>pow6(c2, bAct(n)));
        fx.conds.filter(x=>x.cond==="discard6"||x.cond==="discard6way").forEach(({op})=>{
          if(bigDiscard){ if(op[0]==="ga") ga=true; else n=runOps(n,[op],card.name); n=L(n,`${card.name}: a 6+ power card was fed to the cost — bonus triggers.`); }
          else n=L(n,`${card.name}: nothing 6+ power discarded — bonus skips.`);
        });
      /* ONLY A CARD THAT PRINTS AN ADDITIONAL DISCARD (v5.28). Bare Fangs'
         "discard a random card" is its EFFECT, answered by the condition
         loop off `_discWay`, so this line printed "bonus skips" over a bonus
         that had just landed (QUEUE item 14 [15]). */
      } else if(fx.addCost && fx.addCost.discard && fx.conds.some(x=>x.cond==="discard6"||x.cond==="discard6way")){
        n=L(n,`${card.name}: no card in hand to discard to the cost — bonus skips.`);
      }
      let declNote = "";
      let boostAfter = null;
      if(isBoostPlay(n, card)){
        const top = act(n).deck[0];
        actMut(n).deck = act(n).deck.slice(1); actMut(n).banish = [...act(n).banish, top];
        n.boostChain = (n.boostChain||0)+1;
        const mech = P.boostPays(top);
        if(mech) ga = true;
        /* THE BOOST LINE AND WHAT IT SETS OFF ARE PRINTED AFTER THE PLAY LINE
           (FEED-7, QA-C): `boostAfter` below. They used to split — the banish
           rode in `declNote` (printed by the caller, after the declaration)
           while Big Bertha's trigger logged here at once, so the feed read
           "Big Bertha: nothing can take a steam counter", then "Dash plays
           Crankshaft", then the banish that caused it. The banish and the go
           again it grants stay HERE (the declaration prints `ga`). */
        boostAfter = {top, line: `Boost: ${top.name} banished${mech?" — Mechanologist, go again!":"."}`};
        /* THE COUNTER CLOCK, ON THE BOOST ROUTE (v4.23). Hyper Driver
           prints "Once per turn, when you BOOST a card, remove a steam
           counter from this and gain {r}" — a WATCHER, so it is asked of
           the actor's own permanents rather than of the card being
           played. It read `tier: full` and its {r} landed once, on PLAY,
           with the trigger and the removal both eaten by a loose matcher;
           the counters therefore never moved and a printed three-use
           engine never expired. It is LIVE in Dash's deck.

           AFTER THE BANISH AND THE CHAIN INCREMENT, because the clause is
           printed about a boost that has HAPPENED — and AFTER the banished
           card's own trigger (v4.67), which is a decision rather than an
           accident. Both fire on one event and CR 4.1.8a gives the ORDER to
           the controller, so one has to be picked and said out loud.

           v4.23 PICKED THE WRONG ONE, AND ITS OWN DRILL IS WHY. It ticked
           first, reasoning that a clock running after Crankshaft would spend
           the counter just placed and destroy the Driver — true of the one
           state its drill built, a Driver ON THE BOARD WITH NO COUNTERS, and
           that state is unreachable: the Driver enters with 3, and every
           steam remover in the pool removes from ITS OWN permanent, so only
           this clock can empty a Driver and the "when this has none" it
           triggers destroys it at once. In every state a game can reach the
           order matters at exactly ONE counter — tick first and the Driver
           empties and is destroyed before the put can land; put first and it
           goes 1 -> 2 -> 1 and survives — and the {r} is identical either
           way. So putting first is the order a controller would choose every
           time (v4.23's reprieve argument, applied correctly), and it is
           what a boost at one counter was costing Dash: the card the deck is
           built around. Measured unreachable on the ladder only because the
           policy declines boost (v4.24). A second Driver would put the put
           behind a sheet that drains after this line; Dash decks ONE, and a
           drill says so.

           AND AN EMPTY BAG DOES NOT SPEND THE ALLOWANCE (`ctrClock`
           continues before the latch), so a tick that found nothing can
           still fire on a later boost the same turn. */
        /* "WHEN THIS IS BANISHED FROM BOOSTING, …" (v3.56) — a trigger that
           fires from the DECK, on a card its controller never played.
           Three pool records print it and their payload has read since
           v3.55; this is the schedule that was missing.

           IT IS THE BANISHED CARD'S TRIGGER, NOT THE PLAYED CARD'S, so it
           is parsed off `top`. Reading it off `card` would fire Big
           Bertha's counter every time Big Bertha was BOOSTED WITH, which
           is the opposite card.

           THE ACTOR IS ALREADY RIGHT: the card came off this seat's deck
           and "a Hyper Driver you control" is this seat's, so no seat is
           borrowed. Run AFTER the banish and the chain increment, because
           the trigger is printed about a boost that has happened. */
        /* (run after the declaration line: `boostAfter`) */
      }
      /* MANDIBLE CLAW'S RIDER IS THE PARSER'S NOW (v3.58). It used to be
         an inline regex here — one card special-cased by name, with the
         two other pool weapons printing the same shape unread, and a
         `noop` in `classifyClause` whose reason pointed at this line.
         `fx.conds` carries it with `wpnOnly`, so the existing gate
         machinery applies it at the swing. */
      if(from==="weapon" && card.addRust){ const cur=(act(n).counters[card.uid]||{}); actMut(n).counters={...act(n).counters,[card.uid]:{...cur,rust:(cur.rust||0)+1}}; declNote += ` Rust counter placed — now ${(cur.rust||0)+1}.`; }
      if(from==="weapon" && card.needSteam){ const cur=(act(n).counters[card.uid]||{}); actMut(n).counters={...act(n).counters,[card.uid]:{...cur,steam:Math.max(0,(cur.steam||0)-1)}}; declNote += ` Steam counter spent.`; }
      /* WHERE A DECLARED ATTACK LIVES IS THE CALLER'S (v2.77) — the same
         split `dummyDefence` went through in v2.73, and for the same
         reason. This used to file the card here, at DECLARATION, which is
         one board's answer to "what happens next" rather than anything
         the card does: the trainer has no combat chain to hold a card, so
         the graveyard was the only zone available to it.

         CR 7.x puts a declared attack ON THE COMBAT CHAIN until the chain
         link resolves. judge.js models that as a real zone (`chainCards`,
         censused by invariants.js) and files at the close step; the
         trainer files immediately and is unchanged to the character.
         `fileAttack` is the ONE copy of where it goes, so neither caller
         gets to invent a destination. */
      /* `from` rides on the pend because "when a WEAPON you control hits" is
         a question only the resolution can ask, and by then the zone the
         attack was declared from is the only thing that distinguishes a
         weapon swing from an attack action card. Inferring it from the card
         at resolution would mean re-deciding a question already answered. */
      /* THEIR FIRST ATTACK THIS TURN IS WEAKER (v3.29) — Debilitate's
         crush rider, armed on the previous turn. Applied before `pend` so
         the declared total and its label agree, and SPENT so it hits the
         first attack only: a debuff that lasted the whole turn would be
         stronger than the card prints. */
      /* USURP'S +2 (v6.39) — "If you destroy a Runechant in this way, this
         gets +2 {p}." A GAIN, not base, so it sits with the declaration's
         other modifiers and under the cap below. */
      if(usurped){
        total += 2; gift(gave, 2, {own:true});
        declNote += ` Usurp — ${sv(act(n), "destroy")} a ${usurped.name} to pay for it, and ${card.name} gets +2 power.`;
        if(usurpOps.some(o => o[0] === "ga")){ ga = true; declNote += ` ${usurped.name} gives it go again.`; }
      }
      {
        const _dbf = P.nextTurnDebuff(act(n), "firstAtkMinus");
        if(_dbf > 0){
          gift(gave, Math.max(0, total - _dbf) - total, {curse:"firstAtkMinus"}); total = Math.max(0, total - _dbf);
          let _done = false;
          actMut(n).nextTurn = (act(n).nextTurn || []).map(e => {
            if(_done || !(e && e.ready && !e.spent && e.kind === "firstAtkMinus")) return e;
            _done = true; return {...e, spent: true};
          });
          declNote += ` The crush still tells — this attack is ${_dbf} weaker.`;
        }
      }

      /* ---- THE ATTACK-PLAY AURAS FIRE HERE (v3.22) -------------------
         Before `pend`, because two of the four payloads MODIFY THE ATTACK
         — Courage's +1{p} and go again — and after `pend` the total is
         already baked into the link and its label. Runechant's arcane
         body is MOVED here rather than rewritten; it kept its own
         per-source loop, its hist credit and its win check, and a port
         that changes behaviour is wrong by definition.

         THE WEAPON HALF IS PART OF THE PRINTED TRIGGER. Runechant,
         Courage and Quicken fire on a weapon swing; the Embodiment fires
         only on an attack action card, so it must not pop for one. */
      if(atkTrigAt.length){
        /* THE ROUTE THE TRIGGER NAMES (v3.65), read off the printed
           subject rather than v3.22's single boolean. `from === "ally"`
           matches NONE of them: an ally's activated attack is neither an
           attack action card nor a weapon attack, and the old test
           (`weaponToo || from !== "weapon"`) answered TRUE for it. */
        const route = from === "weapon" ? "weapon" : from === "ally" ? "ally" : "atk";
        const fire = atkTrigAt.filter(x => (x.trig.on || []).indexOf(route) >= 0);
        if(fire.length){
          const uids = new Set(fire.map(x => x.b.uid));
          /* A token that leaves the arena ceases to exist — it is not a
             real card and never enters a graveyard. A CARD does (v6.42: the
             special Runechants print this trigger with no payload), and its
             own "when this is destroyed" line pays (`payDestroyed`). */
          actMut(n).board = act(n).board.filter(b => !uids.has(b.uid));
          n = fileDestroyed(n, fire.map(x => x.b), actorOf(n));
          n = payDestroyed(n, fire.map(x => x.b.card), actorOf(n));
          let arcCount = 0, arcDmg = 0, arcName = "";
          for(const x of fire){
            for(const op of x.trig.ops){
              if(op[0] === "ga"){ ga = true; declNote += ` ${x.b.card.name} pops — the attack goes again.`; }
              else if(op[0] === "pump"){ total += op[1]; gift(gave, op[1], {src:x.b.card.name}); declNote += ` ${x.b.card.name} pops for +${op[1]} power.`; }
              /* FLURRY — the same mechanic Dorinthea's hero ability is,
                 and it was already built (`weaponRefresh`): lift the
                 weapon's Once-per-Turn allowance and nothing else, so the
                 extra swing walks the ordinary path and pays its printed
                 cost and an action point like any other activation. A free
                 action point here would be strictly stronger than printed.

                 "THAT WEAPON" IS LITERAL — only the piece being activated,
                 which on this route is the card in hand. `card.uid` is the
                 gear entry's own uid, which is what `weaponUsed` is keyed
                 on for a swing. */
              else if(op[0] === "wpnAgain"){
                const wu = {...(act(n).weaponUsed || {})}; delete wu[card.uid];
                actMut(n).weaponUsed = wu;
                { const _m = ` ${x.b.card.name} pops — ${card.name} may swing once more this turn.`; if(!declNote.includes(_m)) declNote += _m; }
              }
              else if(op[0] === "arcane"){ arcCount++; arcDmg += op[1]; arcName = x.b.card.name;
                /* EACH TOKEN IS ITS OWN SOURCE — said here since v2.23, and
                   until v2.74 they were pooled into one `hp -=` because
                   there was nowhere for a prevention to stand. Now there
                   is, and the distinction is worth real life: Pyroglyphic
                   Protection prevents per SOURCE and Arcane Barrier
                   triggers per threat, so three Runechants are three
                   1-point threats a hero may answer three times, not one
                   3-point threat they answer once. Pooling them pushes
                   more damage through than the cards print. */
                n = arcaneHit(n, 1-actorOf(n), op[1], x.b.card.name); }
            }
          }
          if(arcCount){
            /* CREDIT THE HISTORY HERE, as the old hardcoded block did: the
               pop is pure and leaves the bookkeeping to whoever fired it,
               the same way runOps's `arcane` op does. Miss this and "you
               have dealt arcane damage this turn" stays false after
               Viserai's PRIMARY arcane source has just resolved. Each
               token is its own source, so N popped is N instances. */
            /* the credit is `arcaneHit`'s now — it happens only where the
               damage actually lands, so a fully prevented pop counts for
               nothing. `arcCount` still drives the message and hitSeq. */
            n.hitSeq = n.hitSeq + 1; n.lastDmg = arcDmg;
            declNote += ` ${arcCount} ${arcName}${arcCount>1?"s":""} pop for ${arcDmg} arcane`
              + `${runeCount(act(n))?` (${runeCount(act(n))} still on the board)`:""}.`;
            n = winCheck(n);
            if(n.over) return n;
          }
        }
      }
      /* AND THEY CANNOT GAIN {p} AT ALL (v3.30) — Chokeslam. LAST of the
         declaration-time modifiers, because it is a CAP: applied before
         Courage's pop or Debilitate's debuff it would be capping a number
         that is not the one being declared. Applied here AND in
         `linkPumps`, so the label on the chain is the number that
         resolves rather than a pumped one the wall quietly reduces. */
      { const _cap = capNoPump(n, card, total); gift(gave, _cap - total, {curse:"noPump"}); total = _cap; }
      if(gave) hear({k:"swing", by:actorOf(n), card, base:base - powCtr, total, gave});

      /* WHO DECLARED IT (v3.63). `pend.by` was written by `judge.declareAttack`
         and by nothing else, so on the TRAINER it was undefined — and every
         reader of it (`atkMinus`'s hostile test, `defGA`/`defPumped`, and
         `execute`'s own attack-reaction branch) guards on `by != null`, so
         the reaction branch below was simply unreachable on that board. The
         actor at declaration IS the declarer, and judge's own `by: seat`
         comes after the spread and still wins, so this changes nothing at
         the table and makes the trainer's answer exist.

         It changes no trainer behaviour today either, and that was measured
         rather than assumed: both `hostile` tests ask `by !== actorOf(n)`,
         which was FALSE with `by` absent and is FALSE now for your own
         swing — and the dummy's swing is the `[3,4,5]` scalar on
         `n.incoming` with no pend at all. */
      /* THE PLAY CONTEXT RIDES ON `pend` (v3.87). The STANDING attack
         grants are read in `linkPumps`, not here — Night's Embrace is an
         ATTACK REACTION, so the grant it creates does not exist yet when
         the attack is declared, and reading it at declaration alone would
         make the card unable to pump the very swing it was played on.
         `qualMatches` needs the play-site facts a card cannot answer for
         itself (v3.31: which zone it came from, whether it was boosted,
         and that this play IS an attack), so the answer travels with the
         link rather than being re-derived over there — v3.24's rule about
         an argument threaded through two call sites. */
      /* THE ATTACK (CR 1.4.1, 1.4.1a, 1.4.1b): an object on the chain whose owner and controller are those of the card or
         ability that represents it — `by`, the seat that played or activated it. */
      n.pend = {card, from, by: actorOf(n), defCap: _cap || null, total, ga, _qCtx: qCtx, ...(powCtr ? {ctr0: powCtr} : {}), ops:fx.ops.filter(o=>o[0]!=="reveal"&&o[0]!=="revPitch"&&o[0]!=="revColorPitch"&&o[0]!=="payOrLose"&&o[0]!=="perBoost"&&o[0]!=="perChainHit"&&o[0]!=="perEquipDef"&&o[0]!=="piercing"&&!preRan.has(o)), onHit:[...fx.onHit, ...qRider, ...gaRider, ...smRider], onHitHero:[...(fx.onHitHero||[]), ...qRiderHero, ...gaRiderHero], condOnHit:[...(fx.condOnHit||[]), ...qRiderCond], ...(qNoDrx.length ? {noDrx: qNoDrx} : {}), chargedWay, fused, ...(loseKwOf(_loseKw, _qr).length ? {loseKw: loseKwOf(_loseKw, _qr)} : {}), ...(smCand ? {_sm: smCand} : {}), lateConds:fx.conds.filter(x=>isLateCond(x.cond)), lateOps:[...fx.ops.filter(o=>o[0]==="perEquipDef"||o[0]==="piercing"), ...(_pierce ? [["piercing", _pierce]] : [])], runeOnHit, ...(usurped ? {usurped: true} : {}), ...(hitSrcOf(card, fx, _qr, gaSrc).length ? {hitSrc: hitSrcOf(card, fx, _qr, gaSrc)} : {})};
      if(gave) (n.pend.lateOps||[]).forEach(o => { if(o[0] === "piercing") hear({k:"pierce", src:card.name, n:o[1]}); });
      n.stack = [{k:"atk", label:`${card.name} — attack ${total}`}];
      /* ---- "WHEN THIS ATTACKS A HERO, …" FIRES AT DECLARATION (v3.46) --
         An attacks-trigger goes on the stack ABOVE the attack that
         triggered it, so it resolves FIRST — before the defend step. That
         is the same reasoning, and the same site, as the Runechant pop
         directly below; Path of Same Ends' "deal 1 arcane damage to them"
         is exactly the shape that precedent was written for.

         Gated on the ATTACK-TARGET rather than on the hit: the trigger
         fires whether or not the swing connects, but "them" is the hero
         being attacked, and against an ally there is no them. */
      if((fx.onAtkHero||[]).length && !cleared){
        if(heroTarget){
          n = runOps(n, fx.onAtkHero, card.name);
          n = winCheck(n);
          if(n.over) return n;
        } else n = L(n, `${card.name} is attacking an ally — its "attacks a hero" ability does not fire.`);
      }
      /* ---- AND A BARE "WHEN THIS ATTACKS" (CR 7.2, v4.08) -------------
         Same site, same reason, and NO target gate: a bare trigger fires
         on any attack-target, which is the distinction v2.12 named and
         v3.46 built the gated list for. The payload used to ride to
         RESOLUTION in `pend.ops`, so Vexing Malice's 2 arcane landed
         AFTER the swing's own damage and Spellblade Assault's Runechants
         reached the board after the wall had been declared against an
         empty one — both real, both invisible to every tool here, and
         both WEAKER than printed in the way that matters, since the
         defender never had to answer them.

         `parser.DECL_OPS` decides which kinds get here, and its header
         names the reason each of the others stays behind. */
      if((fx.onAtk||[]).length && !cleared){
        n = runOps(n, fx.onAtk, card.name);
        n = winCheck(n);
        if(n.over) return n;
      }
      /* THE ATTACK BRANCH'S LATE PASS (v3.62). Path of Same Ends prints
         "when this attacks a hero, deal 1 arcane damage to them. If damage
         is dealt this way, this gets go again" — so the question can only
         be answered after `onAtkHero` above has actually run.

         `pend` WAS BUILT BEFORE THIS POINT, and it already carries a copy
         of `ga`. Setting the local alone would be a grant the resolution
         never sees, so the grant goes to BOTH — the local for anything
         downstream that still reads it, and `pend.ga`, which is what the
         chain link resolves on. */
      n = runWayConds(n, () => { ga = true; if(n.pend) n.pend = {...n.pend, ga: true}; });
      /* ---- RUNECHANTS POP HERE, AT DECLARATION ------------------------
         The token triggers "when you play an attack action card or activate
         a weapon attack", and a triggered ability goes onto the stack ABOVE
         the attack that triggered it — so it resolves FIRST, before the
         defend step. That is why this is here and not in resolveStack,
         where the arcane damage used to land after the attack's own damage.

         CR 6.6.5a: "A triggered effect must exist during an event or state
         that meets its trigger condition, for it to be triggered. If a
         triggered effect is generated after the event or state occurs, it
         does not retroactively trigger." Driven in test/cr6.test.js.
         `atkTrigAt` is the firing set captured before this card did
         anything, so a runechant this attack conjured is not among them —
         it is popped BY UID, because the board is about to change
         underneath this. Each token destroys itself and deals its own
         damage, and there is no "you may" in the text — all of them,
         mandatorily. */
      /* THE HARDCODED RUNECHANT POP THAT USED TO SIT HERE IS GONE
         (v3.22). It matched the token BY NAME and fired after `pend`,
         which is why the three other tokens printing the identical
         trigger were never built and why a payload that modifies the
         attack had nowhere to land. Its body moved up to the general
         site above, unchanged in what it does. */
      /* intimidate resolves on the attack, before defenders are declared —
         it really does strip a card off the dummy now */
      /* RULING 2026-07-25: intimidate picks a card from the opponent's hand
         at RANDOM, banishes it face-down, and returns it to their hand at the
         beginning of the end phase. It is a tempo tax for one turn, not a
         permanent loss — my first pass banished it forever. */
      /* OPTIONAL COST on attack — "you may banish an aura from your
         graveyard. If you do, deal 1 arcane damage." (v2.28)

         QUEUED, never opened inline: the attack has to finish resolving
         first, and openPrompt drains the queue at the tail of execute.
         `min:0` is what makes it declinable, and prompts.js only returns
         the rider's ops when cards actually moved — decline and the
         payload does not fire, which is the v2.04 rule.

         The prompt is addressed to the ACTOR, so it asks whoever is
         swinging rather than always seat 0. buildPrompt returns null on
         an empty zone, so a cost you cannot pay politely skips itself. */
      /* "You may put an arrow from your hand face-up into your arsenal."
         RULING (user, 2026-07-28): the card's OTHER effects resolve either
         way — only the put is skipped when there is no free slot. Arsenal
         capacity is normally 1 and can be 2 with New Horizon, which is not
         in this pool; ARS_CAP is the seam rather than a hardcoded 1.
         `min:0` keeps it optional, and buildPrompt returns null on an empty
         hand so a put with nothing to put skips itself. */
      n = arsPutQueue(n);
      /* THE `play` TRIGGER JOINS `attacks` (v3.18). Condemn to Slaughter
         prints its optional cost with no trigger prefix at all, so it is
         offered when the card is played. `hits` and `defends` are still
         unwired; the parser names which in `fx.optCost.trigger`, so each
         remaining one is a queue site rather than new machinery. */
      /* THIS SITE IS INSIDE `if(attacking)`, which is the whole of v3.18's
         defect — see the non-attack site below. `entersLeaves` is
         deliberately NOT listed here: a card that enters the arena is a
         permanent, and a permanent never reaches this branch. */
      if(fx.optCost && ((fx.optCost.trigger === "attacks" && !cleared) || fx.optCost.trigger === "play")){
        n.promptQ = [...(n.promptQ||[]), optCostSpec(fx.optCost, card, actorOf(n), false)];
      }
      /* THE MODAL OPTIONAL COST, ON THE ATTACK ROUTE (v3.90) — Jittery
         Bones. Its sibling Washed Up Wave prints the identical cost on
         the `defends` trigger and is queued in `afterDefenders`; one
         reader, two sites, exactly as `optCost` keeps. */
      if(fx.millCost && fx.millCost.trigger === "attacks"){
        n.promptQ = [...(n.promptQ||[]), millCostSpec(fx.millCost, card, actorOf(n))];
      }
      if(hasKw(card,"intimidate") && foe(n).hand.length && !cleared){
        /* SEEDED, one body: `intimidateFoe` (S-2). */
        const _it = intimidateFoe(n); n = _it.game;
        declNote += ` Intimidate — ${_it.note}`;
      }
      /* NAME THE ATTACK YOU JUST DECLARED (v2.63). Reported from play: the
         feed showed the pitch that paid for a card and then the opponent's
         defence, with no line naming the attack itself — so the one thing
         the player actually DID was the one thing the sequence never
         mentioned. In a training sim the sequence is the lesson.
         The printed value is shown alongside whenever the total differs,
         because "6 → 8" is exactly what the player is trying to learn. */
      /* THE PRINTED VALUE OF AN AURA-AS-WEAPON IS ITS WARD (v3.84), not
         the 0 on its type line — Spectral Shield's whole text is "Ward
         1". Reading `card.power` here printed "(printed 0)" beside a
         perfectly correct 1, which is the feed teaching the player that
         something added a point that never did. */
      /* A PRINTED BASE-POWER DEFINITION IS THE SAME SHAPE (v4.49). Plasma
         Barrel Shot prints no power, so `card.power || 0` said "(printed
         0)" beside a perfectly correct 1 — the feed teaching the player
         that something added a point that never did, which is the aura
         case one card over and the reason that comment is here. */
      const _printed = basePowOf(card, from, n);
      /* seat 0 is called "You", so the verb has to agree with it */
      const _s = /^you$/i.test(act(n).name || "") ? "" : "s";
      /* AND AN AURA IS ACTIVATED, NOT PLAYED. It is already on the board;
         "plays" is the verb for a card leaving a hand. */
      n = L(n, `${act(n).name} ${from==="weapon" ? "swing"+_s : from==="ally" ? "send"+_s
                                : from==="aura" ? "turn"+_s : "play"+_s} ${card.name}`
             + (from==="aura" ? " on them — a ward made a weapon," : " —")
             + ` ${total} power on the chain`
             + (total !== _printed ? ` (printed ${_printed})` : "")
             + (ga ? ", and it goes again" : "") + ".");
      /* THE BOOST, AFTER THE PLAY IT WAS PAID FOR (FEED-7): the banish, then
         the banished card's own "when this is banished from boosting"
         trigger, then the Hyper Driver's clock — in that order, which is the
         order the comments above argue (put before tick). */
      if(boostAfter){
        const top = boostAfter.top;
        const bb = (fxParse(top).boostBanish) || [];
        n = L(n, boostAfter.line + (bb.length ? ` ${top.name}'s boost trigger fires.` : ""));
        if(bb.length) n = runOps(n, bb, top.name);
        n = ctrClock(n, "boost");
      }
      /* THE DECLARATION ENDS HERE (v2.73).

         This used to call `dummyDefence` inline and then set `mode:"stack"`
         — so `execute` did two jobs at once: it applied the card's effect
         AND advanced the turn structure. That is the knot the whole Phase 1
         rebuild names, and it is why the table could never call this: the
         trainer's defend step is a dummy picking blocks, and `judge.js`
         drives combat through `phase`/`step`/`chainCards` instead.

         The attack is on the chain and awaiting defenders. WHOSE defenders,
         and how they are chosen, is the caller's business; `_declared`
         carries everything the caller needs to run its own defend step and
         to hand the state back for `afterDefenders`. */
      n._declared = {card, total, declNote};
      return n;
    } else {
      if(fx.addCost && fx.addCost.discard && (n._addDiscPaid || act(n).hand.length)){
        if(n._addDiscPaid) delete n._addDiscPaid;
        else n = payAddCost(n, card, fx).game;
      }
      /* (the non-attack PLAY line is printed before the conditions loop,
         above — FEED-7 — so a card that resolves to nothing visible still
         leaves its trace, and a rider never precedes its card) */
      /* A "DESTROY THIS:" COST IS PAID BEFORE THE EFFECT (v5.28, QUEUE item
         14 [18]). The piece was marked after `runOps`, so it was live during
         its own effect and the feed printed the effect, then "cost paid". */
      if(from==="hero" && card.sd){ actMut(n).gear = act(n).gear.map(x=> ("gp"+x.uid)===card.uid ? {...x,destroyed:true} : x); n = L(n, "The piece shatters — cost paid."); }
      /* AN ACTIVATED ATTACK-REACTION ABILITY RESOLVES ONTO THE OPEN LINK,
         SO ITS OPS ARE NOT RUN HERE (v3.63). `attackRx` runs them itself,
         against the attack the ability names — running them here as well
         would be VALUE-DOUBLED on the fairness sweep's own terms, and
         running them here INSTEAD would fire Prey Spotters' mark with no
         target check and Stalker's Steps' go again onto the card's own
         (nonexistent) attack. One place, and it is the one that knows
         what the link is. */
      /* A PLAYED ATTACK REACTION IS THE SAME CASE (v3.89), and it is a
         PREDICATE rather than a result: this line runs BEFORE the branch
         that calls `attackRx`, so "did it route" has to be answerable
         here. Driven: Night's Embrace landed its standing grant TWICE the
         moment the routing below stopped asking for a pump.

         A REFUSAL INSIDE `attackRx` STILL DROPS THEM, which is what the
         TRAINER does — `playRx` returns on `rx.why` with the card already
         spent — and `judge.legal`'s `rxTargetWhy` refuses an illegal
         target before the card ever leaves the hand, so the only way to
         reach that refusal is a stale action off the wire. */
      n = runOps(n, _rxRoute ? [] : fx.ops.filter(o=>!insteadKinds.has(o[0]) && !preRan.has(o)), card.name, card);
      /* ---- "IF THIS DEALS DAMAGE, YOU MAY {t} YOUR HERO" (v3.91) -----
         Turn to Mindfire, and the offer can only be made once the card's
         own ops have run — `_dmgWay` is set inside `arcaneHit`'s
         `left > 0` branch, so a hit turned entirely aside by a barrier or
         a ward offers nothing at all (CR 7.5.5, without restating it).

         A TAPPED HERO CANNOT PAY IT AGAIN (v3.48's ruling is exactly that
         narrow), so an already-tapped hero is never offered the sheet —
         a choice with no legal answer is a tap that teaches nothing.

         `cost: 0` because the price is the TAP, not resources — the same
         reason a counter cost and a soul banish both read cost 0. */
      if(fx.tapCost && fx.tapCost.when === "dealt" && !act(n).heroTapped){
        const tapSpec = {
          tag: "pay", side: actorOf(n), src: card.name, cost: 0,
          tapHero: true, ops: fx.tapCost.ops,
          title: "Tap " + act(n).name + " for the extra effect?",
          hint: MAY + " Your hero stays tapped until the end of your turn."};
        /* A HIT WAITING ON A BARRIER SHEET OFFERS THE TAP WHEN IT LANDS (v4.77). */
        const h = (n._dmgWay || 0) === 0 && (n._dmgDeferred || 0) > 0 ? holdWayRider(n, {tapSpec}) : null;
        if(h) n = h;
        else if((n._dmgWay || 0) > 0) n.promptQ = [...(n.promptQ||[]), tapSpec];
      }
      /* ---- THE LATE CONDITION PASS (v3.60) ---------------------------
         "…this way" asks what THIS card's own resolution just did, so it
         can only be answered here — after `fx.ops` have run. The main
         condition loop above fires before them and skips these on
         purpose.

         `pend.lateConds` is the precedent on the ATTACK path (`defLt2`,
         `pumped`, settled in `linkPumps`); this is its non-attack twin,
         and it is deliberately the narrower of the two: an attack's ops
         ride to resolution, so a this-way condition on an attack card is
         a different problem and is left refusing rather than half-built.

         AN UNKNOWN `way:` CONDITION ANSWERS FALSE (v3.26's rule), which
         leaves the card at its printed value — weaker than printed and
         visible, where the other direction grants a bonus nobody built. */
      n = runWayConds(n, () => { ga = true; });
      if(n._gaGrant){ ga = true; delete n._gaGrant; }
      /* ELOQUENCE — THE POP SITE'S SIBLING (v3.65). The attack branch has
         had one since v3.22 and this branch had none, so a token whose
         trigger is "when you play a NON-ATTACK action card" could never
         fire. That is v3.53's shape exactly: a site inside `if(attacking)`
         and a card that never attacks.

         `atkTrigAt` is captured at the top of `execute` for both branches
         and for the same reason — the auras that trigger are the ones in
         the arena at this instant, so one this card itself conjures was
         not there when it was played.

         MEASURED: the only payload a `nonAtk` trigger can carry is go
         again. The parser matches the payload's SUBJECT against the
         trigger's, so "the card gets go again" is the one shape that
         parses on this route; a pump or an arcane names "the attack" and
         refuses. A drill pins that measurement, so a token printing
         something else fails it rather than quietly doing nothing here. */
      { const fire = atkTrigAt.filter(x => (x.trig.on || []).indexOf("nonAtk") >= 0);
        if(fire.length && !isAttack(card)){
          const uids = new Set(fire.map(x => x.b.uid));
          /* a token that leaves the arena ceases to exist; a card is filed
             and pays its own destroy line (v6.42, the attack route's rule) */
          actMut(n).board = act(n).board.filter(b => !uids.has(b.uid));
          n = fileDestroyed(n, fire.map(x => x.b), actorOf(n));
          n = payDestroyed(n, fire.map(x => x.b.card), actorOf(n));
          for(const x of fire) for(const op of x.trig.ops){
            if(op[0] === "ga"){ ga = true; n = L(n, `${x.b.card.name} pops — ${card.name} goes again.`); }
          }
        } }
      /* AN ATTACK REACTION PUMPS THE ATTACK IT IS PLAYED ON, NOT THE NEXT
         ONE (v3.11). Falling through to `buffNext` is how the table came to
         hand Dorinthea's whole reaction game to her FOLLOWING swing — and
         to say so in the feed, confidently, while the current attack
         resolved for its base. 14 pool cards across four heroes.

         The pend must be the ACTOR'S OWN (CR 8.1.2a: an attack reaction is
         played by the player who controls the attack), which is the same
         ownership test `atkMinus` and the Traps make. Without a live pend
         there is nothing to react to, so the printed `buffNext` reading
         stays as the honest fallback rather than the card doing nothing. */
      /* THE SAME RESOLUTION, REACHED BY ACTIVATION RATHER THAN BY PLAY
         (v3.63). Six pool records print "Attack Reaction - <cost>:" as an
         ACTIVATED ability, and until now `parseHeroPower`'s unanchored
         match read the `action` inside RE-ACTION and built them as
         action-speed abilities — offered in the action phase, resolving
         with no link to target. Three were live and wrong; the other three
         refuse for their own reasons (see the parser).

         The powCard's `tt` is "Equipment Ability", so `isAR` is FALSE for
         it and the branch above can never claim it — the flag is the
         window, exactly as `_instant` is. And there is no `fx.self` test:
         these grant `mark` and go again rather than a pump, and requiring
         a pump is what makes the branch above an attack-reaction CARD's. */
      /* J108 (v8.71): a reaction `attackRx` resolved has already handed its on-hit rider to the link (or said why
         not), so the "skipped" line below is for a card with no attack to carry it. */
      let _rxRode = false;
      if(card._attackRx){
        if(!(n.pend && n.pend.by === actorOf(n)))
          n = L(n, `${card.name}: no attack of yours to react to.`);
        /* ---- A TARGETED JAB IS NOT A PUMP (v4.38) --------------------
           `attackRx` is entirely about the attack on the chain — target
           legality against `pend.card`, the go-again grant onto it,
           riders and modes. Danger Digits targets a PERMANENT IN YOUR
           OWN GEAR and does not touch the link at all, so routing it
           there would ask `qualMatches` about the wrong object. It is a
           different family, and the parse is the discriminator.

           IT STILL NEEDS THE WINDOW. `_attackRx` is what both boards gate
           on (v3.63), and the printed "defending hero" and "active chain
           link" both presuppose a combat — so the guard above stays. */
        else if(fx.daggerJab){
          const jb = fx.daggerJab;
          const cands = jabTargets(act(n), jb.filter, (n.pend.card || {}).uid);
          if(!cands.length)
            n = L(n, `${card.name}: ${sp(act(n))} board holds no ${jb.sub} off the active chain link.`);
          /* WITH ONE LEGAL TARGET IT JUST HAPPENS (v3.55) — a sheet
             offering a single forced choice is a tap that teaches
             nothing. */
          else if(cands.length === 1) n = jabResolve(n, jb, cands[0], card.name);
          else n.promptQ = [...(n.promptQ || []), {
            tag: "pick", side: actorOf(n), src: card.name, min: 1, max: 1, jab: jb,
            /* THE CANDIDATES ARE THE CALLER'S, like the freeze's and the
               attack-target's: a choice does not always live in one zone,
               and teaching `promptZone` a synthetic third would put a
               rules decision inside a data-driven module. */
            cards: cands.map(x => Object.assign({}, x.card, {_jab: {where: x.where, uid: x.uid}})),
            title: `Which ${jb.sub} strikes?`,
            hint: `It deals ${jb.amt} damage to the defending hero, counts as a hit, and is then destroyed.`}];
        }
        else {
          const rx = attackRx(n, card, {handBlockers: (opts && opts.handBlockers) || 0,
            /* AND WHICH CARDS THEY ARE (v3.89) — Shred targets one of
               them. Threaded from the caller, not re-derived: a body both
               boards call cannot go looking for either seat's wall.

               BOTH ROUTES CARRY IT, and one of them is LATENT: no pool
               equipment or hero ability prints Shred's shape, so
               sabotaging this on the ACTIVATED route comes back silent.
               v3.63's rule about the powCard BUILDERS, said about the
               places that FEED what they built — a drill pins the
               symmetry rather than pretending the route is covered. */
            defenders: (opts && opts.defenders) || []});
          if(rx.why) n = L(n, rx.why);
          else { n = rx.game; _rxRode = true; if(rx.pump) n = L(n, `${card.name} on the stack (+${rx.pump}).`); }
        }
      }
      /* A PLAYED ATTACK REACTION GOES TO `attackRx`, PUMP OR NO PUMP
         (v3.89). This tested `fx.self` — "does it carry an unconditional
         pump" — and SEVEN of the pool's twenty attack reactions carry
         none, so at the table they fell through to the plain resolution
         while the TRAINER routed every one of them here. v3.01's shape,
         and v3.11's own bug still live for the cards it did not measure.

         DRIVEN, both boards, same state: Ironsong Response ("Reprise - …
         target weapon attack gets +3{p}") pumps the swing by 3 on the
         trainer and by NOTHING at the table, where `execute`'s generic
         condition loop has no case for `reprise` — it needs the
         hand-blocker count, which only this route is given — and prints
         "condition not met" before dropping the pump on the floor. The
         player pays a card and a printed +3 vanishes.

         WEAKER THAN PRINTED, so the one-sided fairness sweep is blind,
         and every affected card reads `tier: full` because the clause IS
         consumed. Only driving the same card at both boards sees it.

         THE TEST IS NOW WHAT THE RULE IS: a played attack reaction, in
         the reaction window of an attack this seat controls (CR 8.1.2a).
         `_attackRx` above is the ACTIVATED twin and is already routed on
         its window rather than on its payload (v3.63) — this is the same
         correction one route over. */
      else if(isAR(card) && !isAttack(card) && n.pend && n.pend.by === actorOf(n)){
        const rx = attackRx(n, card, {handBlockers: (opts && opts.handBlockers) || 0,
            /* AND WHICH CARDS THEY ARE (v3.89) — Shred targets one of
               them. Threaded from the caller, not re-derived: a body both
               boards call cannot go looking for either seat's wall.

               BOTH ROUTES CARRY IT, and one of them is LATENT: no pool
               equipment or hero ability prints Shred's shape, so
               sabotaging this on the ACTIVATED route comes back silent.
               v3.63's rule about the powCard BUILDERS, said about the
               places that FEED what they built — a drill pins the
               symmetry rather than pretending the route is covered. */
            defenders: (opts && opts.defenders) || []});
        if(rx.why) n = L(n, rx.why);
        else { n = rx.game; _rxRode = true; n = L(n, `${card.name} on the stack (+${rx.pump}).`); }
      }
      /* A TARGETED PUMP LANDS ON ITS TARGET (v5.03) — never on "your next
         attack", which is a different printed rule (`buffNext`, its own op).
         Every door refuses this play without a legal target first
         (`pumpTargetWhy`); asked again here because `reduce` is fed by JSON
         off a wire (v2.04), and refusing then is inert, never free. */
      else if(fx.self && !isAttack(card)){
        const _tw = pumpTargetWhy(n, card, actorOf(n));
        if(_tw) n = L(n, `${_tw} — nothing to pump.`);
        else n = runOps(n, [["self", fx.self]], card.name);
      }
      n.featured = {card:{name:card.name,img:card.img,dbImg:card.dbImg,pitch:card.pitch,cost:card.cost,power:card.power,def:card.def,tt:card.tt}, chip:(fx.perm?"ENTERS PLAY — ":"RESOLVED — ")+(typeAbbr(card)||"effect").toUpperCase()};
      /* A BOARD PERMANENT PAYING ITS OWN DESTROY COST (v2.35). Energy Potion
         and Timesnap Potion both read "Destroy this: …" and both sat inert on
         the board with no way to activate them at all — the board's onClick
         only ever opened the zoom modal for anything that was not an ally.
         The card goes to the graveyard through gy() so it is turn-stamped
         like every other path in. */
      if(from==="board" && card.sd){
        const ent = act(n).board.find(x=>("bp"+x.uid)===card.uid);
        if(ent){
          actMut(n).board = act(n).board.filter(x=>x!==ent);
          actMut(n).grave = [...gy(n.turn, ent.card), ...act(n).grave];
          n = L(n, `${ent.card.name} is destroyed — cost paid.`);
          n = payLeave(n, ent.card, actorOf(n));
        }
      }
      if(fx.onHit.length && !_rxRode) n = L(n, `${card.name}: on-hit clauses need an attack — skipped.`);
      /* CR 9.1.5: "A transcend-card is a double-faced card that has a front-face and a back-face". CR 9.1.5a:
         "If a transcend-card is outside the game, its front-face is active." CR 9.1.5b: "its front-face is
         active until it transcends and makes its back-face active. Its back-face remains active even if it
         would become a new object." Driven in test/cr5.test.js and test/soulbanish.test.js. */
      /* RULING: a transcended card returns to hand as Inner Chi INSTEAD of
         going to the graveyard.

         THIS USED TO "UNDO THE GRAVE PUSH MADE ABOVE" — AND THE PUSH WAS
         BELOW (v4.64). The filter ran against a graveyard that did not yet
         hold the card, and the push twenty lines further down then filed
         it anyway: driven, A Drop in the Ocean left Inner Chi in the hand
         AND itself in the graveyard. One card, two zones — under two uids,
         so the census could not see it (Inner Chi is minted fresh). Found
         by building the second "instead of the graveyard" on the same
         site, Roaring Beam's return to hand. So both are SKIPS at the push
         now, never an undo of it: `_offGrave` is read where the card is
         filed. */
      /* `!= null` FIRST: a card with no uid would otherwise match an
         unset stash, `undefined === undefined`, and never be filed —
         which is exactly what the first draft did to every uid-less
         fixture in the suite. */
      /* CR 8.5.48 (verbatim): "Transcend is a discrete effect. To transcend, the transcend source is put into its
            owner's hand with its back-face active." CR 8.5.48a (verbatim): "The player that controls the effect is
            considered to have transcended." — `hist.trans`, which Second Tenet of Chi: Wind asks (P5g4c;
            test/cr8f.test.js). */
      const _ret = n._returnSelf != null && n._returnSelf === card.uid;
      const _offGrave = !!n._transcended || _ret;
      if(n._transcended){
        delete n._transcended;
        const chi = resolveEntry(db, {name:"Inner Chi", p:0, code:null, q:1});
        /* THE FLIPPED CARD IS THE SAME CARD (v5.40). Its back face is
           Inner Chi (the database prints Inner Chi as the `_BACK` of each
           transcend printing, v4.54), so it keeps its uid; a fresh one made
           the card vanish under its own identity and reappear under another,
           which the self-play NO-ZONE fault reads as a card lost. A uid-less
           fixture still gets a minted one. */
        const chiUid = card.uid != null ? card.uid : "chi" + tokSeq();
        actMut(n).hand = [...act(n).hand, G.markKnown({...chi, uid: chiUid}, "_kh")];   /* flipped in public: known (`_kh`) */
        actMut(n).hist = {...act(n).hist, trans:(act(n).hist.trans||0)+1};
        n = L(n, `${card.name} transcends — it flips to Inner Chi and returns to ${sp(act(n))} hand.`);
        /* A HAND CHOICE THIS CARD PRINTED BEFORE THE TRANSCEND IS MADE FROM
           THE HAND AS IT STOOD THEN. The sheet opens after the resolution,
           so the Chi is excluded by uid — `notUid`, the filter key v3.20
           built for "another". Scoped to picks out of the HAND that this
           card queued and that carry no exclusion of their own. */
        n.promptQ = (n.promptQ || []).map(q =>
          (q && q.tag === "pick" && q.src === card.name && (q.zone || "hand") === "hand" && !q.cards
             && !(q.filter && q.filter.notUid != null))
            ? {...q, filter: {...(q.filter || {}), notUid: chiUid}} : q);
      }
      if(_ret){
        delete n._returnSelf;
        if(from === "hand" || from === "arsenal"){
          /* in public: both players watched it go back, so the hand holds it KNOWN (`_kh`; the lean carry drill,
             boltyn v briar: Roaring Beam played from a face-down arsenal) */
          actMut(n).hand = [...act(n).hand, G.markKnown(card, "_kh")];
          n = L(n, `${card.name} returns to ${sp(act(n))} hand.`);
        }
      }
      if(fx.perm){
        /* RULING: several auras scrub themselves at the top of your next turn
           (Booze!, Goon Beatdown, Pyroglyphic Protection). Carry the schedule
           on the board entry so newTurn can sweep them. */
        const _sd = n._selfDestruct || null; delete n._selfDestruct;
        /* THE COUNTER IT ENTERS WITH (v3.57), read off the stash the same
           way the destroy schedule is. Gated cards reach here only when
           `execute`'s condition loop actually ran the op, so the printed
           "if you've pitched a blue card this turn" is honoured by the op
           never being queued rather than by a second check here. */
        const _cs = n._ctrSelf || null; delete n._ctrSelf;
        n = enterWithCounters(n, card, card.uid, actorOf(n), _cs);
        /* SUSPENSE ALWAYS ENTERS WITH 2 COUNTERS. RULING 2026-07-25:
           "suspense always comes in with 2 counters - that number is in
           the rules text and is the same for every suspense card". The
           database carries no reminder text for the keyword, which is
           exactly why the ruling exists; `printedKw` and not `hasKw`,
           because two pool cards only ASK whether you control an aura of
           suspense (Full of Bravado, Stand Strong). */
        /* SUSPENSE (P5g2): two counters on entering; the start-of-turn tick and the destroy at none are
           `tickSuspense`'s.
           CR 8.3.42 (verbatim): "Suspense is a static ability and two triggered-static abilities that means "This
           enters the arena with 2 suspense counters," "At the start of your turn, remove a suspense counter from
           this," and "When this has no suspense counters, destroy it."" */
        const _susp = printedKw(card, "suspense") ? 2 : 0;
        /* `verse` LEFT THE BOARD ENTRY AT v4.23. It was a SECOND counter
           storage for one card, filled by a regex over raw text right
           here while every other counter in the game lives in the
           `counters` bag keyed by uid. `ctrSelf` above now fills that bag
           for verse exactly as it does for steam, so there is one storage
           and one reader — the same deletion v3.82 made of `sd.rune`. */
        actMut(n).board=[...act(n).board,{card:P.spendPlayGrant(card),kind:fx.perm,spent:false,uid:card.uid,sd:_sd,susp:_susp}]; if(fx.perm==="aura") actMut(n).hist={...act(n).hist, aura:(act(n).hist.aura||0)+1}; n=L(n,`${card.name} enters play (${fx.perm})${_susp?` with ${_susp} suspense counters — it pays out when it leaves`:""}.`); }
      else if((from==="hand"||from==="arsenal") && !_offGrave) actMut(n).grave=[...gy(n.turn, P.spendPlayGrant(card)),...act(n).grave];
      else if(from==="banish") actMut(n).grave=[...gy(n.turn, P.spendPlayGrant(card)),...act(n).grave]; /* RULING (user, 2026-10-31): a card played from banish goes to the graveyard like any card */
      else if(from==="grave") actMut(n).banish=[P.spendPlayGrant(card),...act(n).banish];
      /* COUNTED ONLY FOR A NON-ATTACK ACTION CARD PLAYED (v5.05), which is
         what both readers print. And Briar's mint asks only when the count
         MOVES: tested on every non-attack, the exact `=== 2` would mint
         again off an instant played after the second action. */
      if(P.isNonAtkActionPlay(card, from, _half)){
        actMut(n).hist = {...act(n).hist, non:act(n).hist.non+1};
        n = briarLightning(n);
      }
      /* THE OPTIONAL COST ON A NON-ATTACK (v3.20), and the reason it is a
         FIX rather than only a new site.

         The only queue site was inside `if(attacking)`. Every `play`
         trigger card in the pool is a NON-ATTACK — all three printings of
         Condemn to Slaughter — so from v3.18 until here its printed "you
         may destroy an aura you control" was never once offered at either
         board. Coverage read the card `full`, and the fairness sweep is
         one-sided toward too-strong, so neither could see it; the drills
         could not either, because they built the spec BY HAND and passed
         it to `buildPrompt` instead of driving `execute`. A drill that
         asserts against its own fixture proves the fixture.

         `entersLeaves` is offered HERE and only when the card actually
         reached the arena: the trigger is "when this ENTERS the arena",
         not "when this is played", so an aura that never got there has
         not entered anything. The LEAVES half is `sweepArena`'s. */
      if(fx.optCost && (fx.optCost.trigger === "play"
          || (fx.optCost.trigger === "entersLeaves" && fx.perm)))
        n.promptQ = [...(n.promptQ||[]), optCostSpec(fx.optCost, card, actorOf(n), false)];
      /* THE ARSENAL PUT ON A NON-ATTACK — the site that was missing, and
         the only one any pool card can actually reach. See `arsPutQueue`
         above for the measurement; this is the sibling call, placed here
         beside v3.20's for the identical reason. */
      n = arsPutQueue(n);
      /* "WHENEVER YOU PLAY AN AURA, …" (v3.33) — Magmatic Carapace.

         THE WATCHER IS NOT THE CARD BEING PLAYED. Every other trigger in
         this block asks the resolving card about itself; this one asks the
         actor's BOARD AND GEAR whether anything is watching for an aura,
         and Magmatic Carapace is a Chest piece, so a scan of the board
         alone would find nothing. Same reason `sweepArena` had to re-derive
         its teardown flags over gear as well (v3.07).

         THE TAP IS PART OF THE COST. `payCost.taps` says so, and a tapped
         permanent does not untap until CR 4.4.3d — which is what makes
         this once per turn on a card that never prints "Once per Turn".
         A piece already spent this turn is not offered. */
      if(fx.perm === "aura")
        n = offerPayCost(n, "playAura");
    }
    /* IYSLANDER, CLAUSE 2 — "Whenever you play an ICE card during an
       opponent's turn, create a Frostbite token under their control."
       One body, three callers: here, and the trainer's two bespoke
       opponent-turn routes, which reach `runOps` directly and never pass
       through `execute` at all. See `foeTurnIce`. */
    n = foeTurnIce(n, card);
    /* THE CLASS-AWARE PLAY RECORD (v3.38). `hist.non` counts non-attacks
       and records no CLASS, so "if you have played another WIZARD
       non-attack action card this turn" could not be asked at all.

       RECORDED AFTER THE CARD RESOLVES, in the same breath as `hist.non`
       above and for the same reason: "ANOTHER" must not count the card
       asking the question. The speed grant is asked at LEGALITY time —
       before the card is played — so there is no self-counting subtlety
       there either way, and this keeps both readings honest.

       THE STRUCTURED ARRAY, lowercased (v2.44). `tt` calls Den of the
       Spider an "Action Defense Reaction"; the array does not. */
    {
      const _ty = playTyOf(card);
      if(_ty.length) actMut(n).hist = {...act(n).hist,
        playTy: [...(act(n).hist.playTy || []), _ty]};
    }
    const delta = preHP - foe(n).hp;
    if(delta>0){ n.chain=[...n.chain,{n:card.name,img:card.img,dbImg:card.dbImg,dmg:delta,ga,drac:/draconic/i.test(card.tt||"")||!!card._drac||!!act(n).dracNext||!!act(n).dracChain,kind:(isAttack(card)||from==="weapon"||from==="ally")?"atk":"arc"}]; n.hitSeq=n.hitSeq+1; n.lastDmg=delta; }
    /* THE ACTION POINT IS AN *ACTION'S* COST (CR 8.1.1 / 8.1.6 / 5.3.5).
       This used to read `ga ? keep : -1`, which charges every non-attack
       that resolves here — and an instant has no such cost, so playing one
       silently ate the turn's action. Energy Potion's "Instant - Destroy
       this: Gain {r}{r}" cost you your action to gain two resources, and
       Achilles Accelerator's "Instant - Destroy this: Gain 1 action point"
       netted to exactly nothing.

       Three rules, spelled out rather than folded into a ternary:
         8.1.1 an action card/ability has the asset-cost of 1 action point;
         8.1.6 an instant has none — it needs only priority;
         5.3.5 go again GAINS 1 action point. That is a gain, not a refund,
               so for an action it is spend-then-gain (the familiar "kept")
               and for an instant it is a genuine +1.
       For every action card this is the identical arithmetic to before. */
    /* THE NON-ATTACK HALF of the same grant. Mage Master Boots prints
       "the next NON-ATTACK action card you play this turn gets go again";
       nothing here ever asked, and the old parser handed it to the next
       attack instead. */
    { const _gq = takeGaNext(n, card, {from});
      if(_gq){ ga = true; n = L(n, `${card.name} is what that grant was waiting for — go again.`);
        /* A RIDER TAKEN HERE HAS NOWHERE TO RIDE: a non-attack settles at
           the action point and never opens a `pend`, so there is no hit
           for an on-hit ability to hang off. Unreachable for today's pool
           — the only rider-carrying grant (Avast Ye!) names an attack, and
           `atk` now enforces that — but a refusal nobody is told about is
           a lie (v3.41), so it says so rather than dropping it quietly. */
        if(_gq.rider && _gq.rider.onHit)
          n = L(n, `${card.name} isn't an attack — the granted on-hit ability has no hit to fire on.`); } }
    /* GO AGAIN ON A NON-ATTACK (P5g2): this line runs after the card's own ops have resolved.
       CR 8.3.5a (verbatim): "If go again is an ability of a non-attack layer on the stack, the controlling player
       gains 1 action point after all other resolution abilities have resolved." */
    const apCost = P.splitCostsAP(card, _half, opts && opts.window) ? 1 : 0;
    actMut(n).ap = act(n).ap - apCost + (ga ? 1 : 0);
    if(ga) n = L(n, `${gaSourceName(card)}: ` + (apCost ? "go again — action point kept." : "go again on an instant — an action point gained (CR 5.3.5)."));
    /* AND THE LINE NAMES THE WINDOW IT WAS ACTUALLY PLAYED IN (v4.38).
       `apCost` is 0 for an instant AND for anything played in a reaction
       window (CR 8.1.1's point is charged to an ACTION), so this said
       "instant speed" about all three of v3.63's attack-reaction
       abilities and about the fourth v4.38 makes reachable. In a training
       sim the feed is the lesson, and a line naming the wrong window is
       the sev-2 category the player TRUSTS (v4.24). `_attackRx` is the
       flag both boards already gate on, so nothing is re-derived. */
    else if(!apCost) n = L(n, `${card.name} plays ${card._attackRx ? "as an attack reaction" : "at instant speed"} — no action point spent.`);
    return openPrompt(winCheck(n));
  };

  /* PITCHING ON DEMAND, TO COVER A COST (moved here v2.77).

     RULING (user, 2026-08-01): you cannot pitch to bank resources. The
     pool is filled only when something costs more than you hold — and
     then you may pay or decline. This is the paying half, and it moved
     out of the trainer because the PROMPT ANSWER reaches for it: a soak
     or a toll charged to a hero on someone else's turn has no other way
     to find an {r}, and a second copy of "which card do I give up" is a
     second engine's worth of judgement about the same decision.

     It spends the CHEAPEST card first, by the advisor's valuation, with
     ties broken on uid so two equal cards cannot desync two peers. It
     returns null rather than a partial payment when the cost cannot be
     reached — the caller must be able to tell "paid" from "could not",
     because forgiving an unaffordable payment hands out the effect free. */
  /* `keepUid` may be a LIST (v4.87): a hand ability keeps the card whose
     ability it is AND the card declared for its discard cost. */
  /* `o.exact` (v5.71) — THE CHEAPEST-FIRST LOOP BELOW STOPS AS SOON AS THE COST IS
     MET, BUT IT CAN STILL PITCH A CARD THE COST DID NOT NEED: with a {r}{r}{r}
     price and a hand of two reds and two blues it pitches red, red, then a blue
     (five for three) where one blue is exactly three. `parser.pitchExcessWhy` is
     the table's own rule for a hand-picked pitch — take any one card back and the
     cost must go unpaid — and a sheet that makes a seat give up three cards for
     what one pays turns a printed escape hatch into a trap. `exact` asks the
     ADVISOR'S OWN CHOOSER, `advBestPitch` (the subset the Coach's call names for a
     hand-picked pitch): the least waste, then the least advisor value lost, then
     the fewest cards. One copy of "which cards do I give up", not a second
     opinion. It is OPT-IN, a spec field (`exactPitch`), so every other pay sheet
     and instant-speed pitch keeps the greedy answer the ladder was measured with. */
  const autoPitch = (s, cost, keepUid, o) => {
    let n = {...s};
    const keep = [].concat(keepUid);
    /* never a declared defender (v5.04): it is on the chain, and pitched
       it would both block and pay — `parser.handFree` is the one reader */
    const spendable = () => P.handFree(act(n)).filter(h=>keep.indexOf(h.uid) < 0);
    const pitchOne = p => {
      actMut(n).res += (p.pitch||0);
      actMut(n).pitch = [...act(n).pitch, p];
      actMut(n).hand = act(n).hand.filter(h=>h.uid!==p.uid);
      n = L(n, `${sv(act(n), "pitch")} ${p.name} at instant speed (+${p.pitch||0}).`);
    };
    /* A SEALED PITCH (M13 S2c part 2): the owner named the cards it pitched
       (`judge.seal`), in order. Each must still be spendable; whatever they
       leave short falls back to the policy below. */
    if(o && Array.isArray(o.only)) for(const u of o.only){
      if(act(n).res >= cost) break;
      const p = spendable().find(h => String(h.uid) === String(u));
      if(!p) continue;
      pitchOne(p);
    }
    if(o && Array.isArray(o.only) && act(n).res >= cost) return n;
    if(o && o.exact && act(n).res < cost){
      const pool = spendable();
      if(pool.length <= 12){
        const set = A.advBestPitch(pool, cost - act(n).res, null,
          h => advValue(h, n, {runeDmg: bAct(n).runeDmg}));
        if(!set) return null;
        for(const i of set.idxs){
          const p = pool[i];
          pitchOne(p);
        }
        return act(n).res < cost ? null : n;
      }
    }
    while(act(n).res < cost && spendable().length){
      const pool = spendable();
      const p = pool.map(h=>({h,v:advValue(h,n,{runeDmg:bAct(n).runeDmg})})).sort((a,b)=>a.v-b.v || a.h.uid-b.h.uid)[0].h;
      pitchOne(p);
    }
    return act(n).res < cost ? null : n;
  };

  /* ANSWERING A PROMPT (moved here v2.77).

     A quarter of the recorded rulings are the same shape — stop, show a
     side something, let them choose — and `prompts.js` is the data for
     it. What was NOT shared was the answering: this body lived inside
     `Battle` as a `setG` reducer, so a table with two seats had no way
     to resolve a sheet at all. Several cards defer their whole payload
     into the answer (`arcaneHit` rides the damage out on a soak, a
     printed "unless they pay" hangs its consequence off a toll), so an
     unanswerable prompt is not a missing UI — it is arcane damage that
     never lands and a printed cost that is never charged.

     It is more than plumbing, which is why it is here rather than
     written twice: it borrows the ACTOR to the addressed side (v2.65 —
     a payout that landed on seat 0 whoever was asked gave the player a
     free action point every game), it pitches for an unaffordable
     payment rather than forgiving it, and it does the arsenal face-up
     stamping, which is a real card rule.

     Pure `s => s'`. The caller decides what the game does next. */
  /* ---- AN ACTIVATED ABILITY ON A CARD IN HAND (v3.05) ----------------

     "Instant - Discard this: Amp 1". Four pool cards across THREE heroes
     print one — Agile Windup (Kayo), Arcane Twining and Photon Splicing
     (Iyslander), Reaper's Call (Arakni) — so it is a rule with a list
     rather than a hero's card.

     The route was built in `Battle` (v2.63) and lived there, which is why
     none of the four could be activated at the table. This is the same
     body, shared, with two deliberate changes:

       * IT ASKS THE WHOLE GATE. The trainer's version tested only
         `activateIf.kind === "defending"`, the one case its own pool card
         needed. Any other printed restriction — including v3.04's
         `unreadable` — slipped through. `activateIfOk` is the reader.
       * THE DEFENCE BUFF LANDS HERE NOW (v4.53). It used to be RETURNED
         for the caller to route, on the stated grounds that "`defBonus`
         in the trainer, and judge.js keeps its wall somewhere else" —
         and the second half stopped being true at v3.89, when
         `applyDefMod` became the one per-defender map BOTH boards read
         through `defendValue`. So judge refused Rally the Coast Guard by
         name for four dozen versions against a map it already had, and
         the trainer kept a SECOND record of the same fact. v3.69: a
         recorded reason is only as good as the day it was measured. */
  /* FROSTBITE SHATTERS WHEN ITS CONTROLLER PLAYS A CARD OR ACTIVATES AN
     ABILITY (v2.74), and it is ONE body (v4.87): `execute` called it
     inline, so an ability that never passes through `execute` — a hand
     ability — left the token standing to tax the next card instead. All of
     them go, not one (RULING, user 2026-08-14). The TAX is charged by the
     caller before this runs, which is the whole ruling of v2.74: the play
     that destroys a Frostbite is the play it taxes. */
  function frostShatter(n, name){
    const froze = frostCount(act(n));
    if(!froze) return n;
    actMut(n).board = act(n).board.filter(b => !isFrostbite(b));
    return L(n, `Frostbite bites — ${name} cost ${froze} more, and ${froze>1?`all ${froze} Frostbites shatter`:`the Frostbite shatters`}.`);
  }
  /* Pays the printed cost, runs what `runOps` can run, and lands the
     defence buff on the card itself. `{game, why}` — `why` is set when
     nothing happened, so a caller can report a refusal rather than
     silently doing nothing. */
  const activateHandAbility = (s, c) => {
    const fx = fxParse(c), ha = fx.handAbility;
    if(!ha) return {game: s, why: c.name + " prints no ability to activate"};
    { const _hw = handAbilityWhy(s, c); if(_hw) return {game: s, why: _hw}; }
    /* AN ABILITY PAYS ITS TAXES (v4.87). The printed cost is a discard,
       so nothing priced this activation and Frostbite — "cards AND
       ABILITIES cost you an additional {r} to activate … when you play a
       card or activate an ability, destroy Frostbite" — neither taxed it
       nor shattered. Both boards raise the resources first (a payment at
       the table, the instant-speed pitch on the trainer), so reaching here
       short is a stale action off the wire: INERT, never free (v2.04). */
    const tax = P.handAbilityTax(c, act(s), P.costCtx(s, actorOf(s)));
    if(act(s).res < tax)
      return {game: s, why: `${c.name}'s ability costs ${tax} to activate and ${act(s).name} ${sv(act(s), "hold")} ${act(s).res}`};
    let n = {...s};
    if(tax){ actMut(n).res = act(n).res - tax; n = frostShatter(n, c.name + "'s ability"); }
    if(ha.oncePerTurn) actMut(n).hist = {...act(n).hist, handAb: {...(act(n).hist.handAb || {}), [c.uid]: 1}};
    const dbuff = defBuffOf(ha.ops);
    const rest  = ha.ops.filter(o => o[0] !== "defBuff");
    let paid = [];
    if(ha.cost === "self"){
      paid = [c];
      actMut(n).hand = act(n).hand.filter(x => x.uid !== c.uid);
      actMut(n).grave = [...gyDisc(n.turn, c), ...act(n).grave];
      n = L(n, `${c.name} is discarded to pay for its own ability.`);
    } else {
      /* "Discard a card" is the player's choice, and since v4.87 both
         boards ASK it (`discCostChoice`, below). The lowest advisor value
         is what remains of the old approximation: the answer when there
         was nothing to choose, or a declared uid that cannot pay. A card
         already declared as a defender is committed and is not available
         to spend. */
      const pool = P.handFree(act(n), c)
        .map(h => ({h, v: advValue(h, n, {runeDmg: bAct(n).runeDmg})}))
        .sort((a, b) => a.v - b.v);
      if(!pool.length) return {game: s, why: c.name + ": nothing spare in hand to discard"};
      /* THE DECLARED CARD, IF THERE IS ONE (v4.87) — asked before the
         activation on both boards, off `discCostChoice`, exactly as an
         equipment's discard cost is (v4.85). Re-derived against the pool
         because `reduce` is fed by JSON off a wire: a uid that cannot pay
         falls back to the old pick. */
      const want = n._discCostUid;
      delete n._discCostUid;
      const pick = ((want != null) && (pool.find(x => x.h.uid === want) || {}).h) || pool[0].h;
      paid = [pick];
      actMut(n).hand = act(n).hand.filter(x => x.uid !== pick.uid);
      actMut(n).grave = [...gyDisc(n.turn, pick), ...act(n).grave];
      n = L(n, `${c.name}: discarded ${pick.name} to activate.`);
    }
    if(rest.length) n = runOps(n, rest, c.name);
    /* the cost was a DISCARD, so everything that watches a discard sees it —
       Kayo's clause 3 among them. Never `random`: this one is chosen. */
    n = afterDiscard(n, paid, {random: false});
    /* AND THE +{d} GOES ON THE CARD, not into a map the caller keeps.
       Rally the Coast Guard is the pool's only record of this shape
       (measured: 3 printings, and no other `handAbility` in 797 emits a
       `defBuff`) and it is reachable only while it is itself defending,
       so the entry is chain-scoped exactly like Shred's. */
    if(dbuff) n = applyDefMod(n, actorOf(n), c, dbuff, c.name + " braces");
    return {game: n, why: null};
  };

  /* ---- A CARD PLAYED AT INSTANT SPEED ON THE TRAINER (v4.95) ----------

     The trainer has four doors that play a card in a window that is not
     its own action phase — a reaction from hand, a reaction from the
     arsenal, Iyslander's arsenal instant, and an instant on the opponent's
     turn — and every one of them was its OWN copy of "play a card": it
     charged the PRINTED cost, refused unless that cost was already
     FLOATING, and resolved the card by calling `runOps` or `attackRx`
     directly. So none of them reached `execute`, which is the one place
     a play is charged and recorded:

       * the price was `c.cost`, never `effCost` — no Frostbite tax, no
         Hyper Inflation, no discount, and a Frostbite the play should
         have shattered stayed on the board to tax the next card;
       * a reaction could not be pitched for. RULING 2026-08-01 is that a
         card is pitched ON DEMAND when a cost exceeds the pool, and the
         table has always done that here — while the trainer said "float
         resources before the window opens", which the same ruling forbids
         (no pitching to bank). CR 4.4.3e empties the pool at every end
         phase, so on the opponent's turn the player holds 0: every
         defence reaction with a cost was unplayable on the board a
         player learns on;
       * nothing a play RECORDS was recorded — `hist.red`/`hist.blue`,
         `playTy`, `playNames`, the non-attack count — so "if you've
         played another red card this turn" never saw a reaction;
       * a played defence reaction's value was read BEFORE its text ran,
         so Sigil of Suffering's own arcane could never satisfy its own
         +1{d} (RULING 2026-08-22), which judge — reading after — honours.

     ONE BODY NOW: price through `effCost`, pitch on demand for exactly
     the shortfall (the card itself is never pitched for itself), resolve
     through `execute`, and only THEN ask what a defence reaction is worth
     — judge's order. `{game, why, dv}`; `why` means nothing moved.

     FUSION AND X ARE DECLARED BY THE DOOR, BEFORE THIS IS CALLED (v5.70).
     The table takes both before the payment, and so does each trainer
     door now (`askInstantDecl` in `Battle`): the answers arrive on the
     state as `_fuseUid` and `_x`, `execute` reads them, and they are
     spent here. No reaction or instant in the pool PRINTS either — what
     reaches them is a card a grant frees to instant speed: Iyslander's
     arsenal window (Aether Icevein, Brain Freeze, Ice Eternal in blue)
     and Stir the Aetherwinds' next Wizard non-attack action (those, and
     the red and yellow Aether Icevein and Polar Cap). */
  const playAtSpeed = (s, c, from, o) => {
    o = o || {};
    const fx = fxParse(c);
    /* AN ATTACK REACTION WITH NO LEGAL TARGET IS REFUSED HERE, BEFORE
       ANYTHING MOVES (v3.11, v4.88). `attackRx` answers the same two
       refusals, but inside `execute` — after the cost is paid and the card
       is filed — so asked only there, a reaction is spent for a log line.
       `rxNoTargetWhy` is the one reader `judge.legal` asks too. */
    if(o.window === "attack-reaction" && isAR(c)){
      if(!s.pend || !s.pend.card) return {game: s, dv: 0, why: c.name + " has no attack to react to"};
      const tw = rxNoTargetWhy(s, c, o.defenders);
      if(tw) return {game: s, dv: 0, why: tw};
    }
    /* A DECLARED DEFENDER IS ON THE CHAIN (v5.04) — judge's play branch
       refuses the same thing in the same words */
    if(from === "hand" && P.isDeclaredDefender(act(s), c.uid))
      return {game: s, dv: 0, why: c.name + " is defending this chain link — it cannot also be played"};
    /* …and an instant's "target attack" in ANY window (v5.03) */
    { const pw = playTargetWhy(s, c, actorOf(s)); if(pw) return {game: s, dv: 0, why: pw}; }
    const cost = effCost(c, act(s), P.costCtx(s, actorOf(s)));
    const extra = (o.addPaid === true && fx.addPay) ? fx.addPay.cost : 0;
    /* A REVEALED CARD IS NOT PITCHED (v5.70) — a fusion's reveal is made
       before this pays, and a pitched card is no longer in the hand the
       bonus re-derives it from. */
    const n0 = act(s).res >= cost + extra ? s
      : autoPitch(s, cost + extra, s._fuseUid != null ? [c.uid, s._fuseUid] : [c.uid]);
    if(!n0) return {game: s, dv: 0,
      why: `${c.name} costs ${cost}${extra ? " and " + extra + " more" : ""} — not enough in hand to pitch for it at instant speed`};
    let n = {...n0, _addPaid: o.addPaid === true};
    const idx = from === "hand" ? act(n).hand.findIndex(h => h.uid === c.uid) : 0;
    if(from === "hand" && idx < 0) return {game: s, dv: 0, why: `${c.name} is no longer in hand`};
    n = execute(n, c, from, idx, {window: o.window,
      handBlockers: o.handBlockers || 0, defenders: o.defenders || []});
    const addPaid = n._addPaid === true;
    /* THE DECLARATIONS ARE SPENT (v5.70) — `_x` and `_fuseUid` ride in from
       the door's sheets and `execute` has read them; left on the state, the
       next X or fusion card would be played at this one's answer unasked. */
    n = {...n}; delete n._addPaid; delete n._x; delete n._fuseUid;
    let dv = 0;
    if(o.window === "defense-reaction" && isDR(c)){
      dv = defendValue(act(n), c, {weaponAttack: !!o.weaponAttack, atkCard: o.atkCard || null, turn: n.turn,
        fromArsenal: from === "arsenal", addPaid, handDefenders: o.handDefenders || 0});
      if(dv > 0) actMut(n).blockRx = [...(act(n).blockRx || []),
        {label: `${c.name}${from === "arsenal" ? " (arsenal)" : ""} — defend ${dv}`, def: dv, from}];
    }
    return {game: n, dv, why: null};
  };

  /* ---- TURNING THE ARSENAL CARD FACE UP (v2.33, one body at v3.71) ----
     THE EVENT IS ONE BODY, OR IT IS NOT AN EVENT (v3.17). This was written
     inline in `applyAnswer`, which was the only site that existed while the
     only way a card reached the arsenal face-up was a `pick` from hand.
     Azalea's hero ability puts one there FROM THE DECK, and a second copy
     of the trigger walk is how one board comes to fire Swift Shot's go
     again and the other does not.

     `_upTurn` is what makes "this turn" mean this turn: the stamps expire
     with the turn if the arrow is never played.

     `stamp` is the SOURCE's own rider — Bull's Eye Bracers prints "It gains
     +1{p} until end of turn", where "it" is the arrow that was just put
     (v2.34). It STACKS with the arrow's own trigger, and the parser holds
     it back from `fx.self` precisely so it lands on the arrow rather than
     on the equipment.

     KNOWN, AND MEASURED RATHER THAN FIXED BLIND: `heave` (v3.32) is a third
     site that sets `_faceUp` and fires no trigger. It is module-level and
     returns `{game,msgs,ops}` rather than threading `n`, and Thunder Quake
     is the pool's only heave card — a Guardian/Brute action with no
     arsenal trigger of its own, in no deck that holds an arrow. Latent,
     recorded in HANDOFF.md rather than half-moved. */
  /* ---- WHAT THE ARSENAL CARD GAINS (v3.72) -------------------------
     One body for two heroes' printed sentences:

       Azalea  "If it's an ARROW, it gets dominate until end of turn."
       Bravo   "If it HAS CRUSH, it gets +2{p} and dominate this turn."

     A STAMP, NOT A REWRITE of the card's keywords, so it expires with
     `_upTurn` if the card is never played (v2.33). `execute` hands the
     keyword to `parser.defCap` at declaration and reads `_arsPow` into
     the attack's total.

     `printedKw` IS THE KEYWORD PREDICATE, not `hasKw`. "If it has crush"
     asks whether the card CARRIES the keyword as printed rules text —
     `hasKw` answers true for a card that merely mentions it, and the
     database writes a triggered keyword with its rider attached, which is
     why `printedKw` learned the dash form at v3.33. */
  function applyArsGrant(n0, grant, srcName){
    let n = n0;
    const cur = act(n).arsenal;
    if(!grant || !cur) return n;
    const what = [grant.pow ? `+${grant.pow}{p}` : null, ...grant.kw]
      .filter(Boolean).join(" and ");
    const met = P.arsGrantMet(cur, grant);
    if(!met){
      const subj = grant.ifKw ? `has no ${grant.ifKw}`
                              : `is no ${grant.ifTt}`;
      return L(n, `${cur.name} ${subj} — no ${what}.`);
    }
    const up = {...cur};
    if(grant.pow){ up._arsPow = (up._arsPow||0) + grant.pow; hear({k:"mark", uid:cur.uid, by:actorOf(n), src:srcName, n:grant.pow}); }
    if(grant.kw.length) up._arsKw = [...(up._arsKw||[]), ...grant.kw];
    actMut(n).arsenal = up;
    return L(n, `${cur.name} ${grant.ifKw ? "has " + grant.ifKw : "is " +
      (/^[aeiou]/i.test(grant.ifTt||"") ? "an" : "a") + " " + grant.ifTt} — it gains ${what} this turn.`);
  }

  /* A FUNCTION DECLARATION, so it is hoisted: `runOps` sits 2,300 lines
     above it in this closure and a `const` arrow would be in the temporal
     dead zone for any reader of the file (v3.12's `quotedOnHit`, same
     reasoning one module over). */
  /* `already` IS AN OPT-IN FOR A CARD THE CALLER HAS JUST TURNED UP
     ITSELF (v4.05). The early return below is an IDEMPOTENCE guard for
     the pick route — call it twice and the trigger must not fire twice —
     and `heave` is the one caller that legitimately arrives with the card
     already up, because it does what the card prints on its own. Opt-in
     (v3.58), so every existing caller is untouched and a missing flag
     fires nothing rather than firing twice. */
  function faceUpArsenal(n0, stamp, srcName, from, already){
    let n = n0;
    const put = act(n).arsenal;
    if(!put || (put._faceUp && !already)) return n;
    const pfx = fxParse(put);
    const up = {...put, _faceUp:true, _upTurn:n.turn};
    /* TURNING IS NOT PUTTING (v3.72). Spire Sniping alone prints "put OR
       TURNED face up"; every other arsenal trigger in the pool says
       "put". `from === "arsenal"` is the turn — Bravo's ability, which is
       the pool's only one — and a put-only trigger sits it out. */
    const turning = from === "arsenal";
    const rode = [];   /* the card's own face-up riders stamped below — the witness hears them as they land (R9) */
    for(const op of (pfx.arsenalUp||[])){
      if(turning && !pfx.arsenalUpTurn){
        n = L(n, `${put.name} was TURNED face up, not put — its trigger reads "put".`);
        break;
      }
      if(op[0] === "self"){ up._arsPow = (up._arsPow||0) + op[1]; hear({k:"mark", uid:put.uid, by:actorOf(n), src:put.name, n:op[1]}); rode.push(op);
        n = L(n, `${put.name} goes face up — +${op[1]} power this turn.`); }
      else if(op[0] === "ga"){ up._arsGA = true; rode.push(op);
        n = L(n, `${put.name} goes face up — it will go again this turn.`); }
      else n = runOps(n, [op], put.name);
    }
    for(const op of (stamp||[])){
      if(op[0] === "self"){ up._arsPow = (up._arsPow||0) + op[1]; hear({k:"mark", uid:put.uid, by:actorOf(n), src:srcName, n:op[1]});
        n = L(n, `${srcName}: ${put.name} also gains +${op[1]} power this turn.`); }
    }
    /* THE WITNESS HEARS THE RIDERS (R9, P12): a stamp is not a `runOps` op, so the tap brackets the one write that
       lands them all ("pre" for each, then "post" in reverse, so each post closes its own pre). Listens only. */
    if(tap) for(const op of rode) tap(put.name, op, "pre", n);
    actMut(n).arsenal = up;
    if(tap) for(const op of rode.slice().reverse()) tap(put.name, op, "post", n);
    if(!(pfx.arsenalUp||[]).length && !(stamp||[]).length)
      n = L(n, `${put.name} set face up in arsenal.`);
    /* FACE-UP FROM THE **DECK** (v3.79) — Back Alley Breakline's own
       trigger, and the second reader of the `from` this body carries. It
       fires only on the deck route, because the printed line says "from
       your deck": on a put out of the HAND it would hand over a free
       action point the card never grants.

       AFTER THE CARD IS FACE UP AND AFTER THE LINE THAT SAYS SO. Run
       above, the feed pays the action point before the player has been
       told the card arrived — and in a training sim the sequence IS the
       lesson (v3.60). Same ordering Tarantula's drain keeps one rule
       over.

       IT IS LATENT AND THAT IS MEASURED, NOT ASSUMED. Azalea's hero
       ability is the only thing in the pool that puts a card face-up
       from a deck, and Back Alley Breakline is in GRAVY BONES' list — so
       no deck holds both halves today. A printed distinction is still
       read correctly whether or not anything notices (v3.73, and v3.72's
       "a trigger with no event" from the other end). */
    if(from === "deck")
      for(const op of (pfx.deckFaceUp||[]))
        n = runOps(n, [op], put.name);
    /* ---- WHAT WAS WATCHING (v3.72) ---------------------------------
       Crow's Nest: "whenever an arrow is put face-up into your arsenal
       FROM YOUR DECK, you may pay {r}."

       THE WATCHER IS NOT THE CARD BEING PUT — it is a Quiver in the gear
       zone, so a scan of the board alone finds nothing. Both zones, the
       same lesson v3.33 records for Magmatic Carapace and v3.55 for the
       counter family.

       THE SOURCE ZONE IS THE CALLER'S ANSWER, and a caller that says
       nothing gets no trigger: `applyAnswer`'s route puts from HAND and
       `heave` from hand too, so a default of "deck" would fire this off
       every reload. Weaker than printed and visible is the safe
       direction (v3.24). */
    if(from === "deck"){
      const watchers = [...(act(n).gear||[]).filter(P.abilitiesLive),
                        ...(act(n).board||[]).map(b => b && b.card).filter(Boolean)];
      for(const w of watchers){
        const wfx = fxParse(w);
        const t = wfx.arsUpDeck;
        if(!t) continue;
        if(t.tt && !new RegExp("\\b" + t.tt + "\\b", "i").test(up.tt || "")) continue;
        /* A COST WITH NOTHING TO PAY IT IS NOT OFFERED. `buildPrompt`
           drops an option the hero cannot afford and returns null when
           there is nothing left to ask, so the sheet skips itself. */
        n.promptQ = [...(n.promptQ||[]), {tag:"pay", side:actorOf(n), src:w.name,
          cost:t.pay, ops:t.ops,
          /* J50 (v7.91): the card the question is ABOUT rides the sheet, so its text can be read before answering */
          about:up,
          title:`Pay ${t.pay} to aim ${up.name}?`}];
      }
    }
    return n;
  }

  const applyAnswer = (s, prompt, ao) => {
    return fileDestroyedGear(applyAnswerInner(s, prompt, ao));     /* v4.79; `ao.pitch`: a sealed pitch (judge.seal) */
  };
  const applyAnswerInner = (s, prompt, ao) => {
    const p = prompt;
    if(!p || !promptReady(p)) return s;
    /* AND A "DESTROY THIS" PRICE WHOSE PIECE IS GONE IS NOT AN ANSWER
       (v5.17). No sheet a board renders reaches this — `buildPrompt` lapses
       it at the drain — but `reduce` is fed by JSON off a wire (v2.04), and
       an accepted price that destroys nothing would resolve the rider free. */
    if(p.tag === "pay" && p.choice === "pay" && PR.promptDestroyGone(s, p)) return s;
    const r = applyPrompt({...s, prompt:null}, p);
    let n = r.game;
    n.prompt = null;
    /* A PAID PRICE IS LOGGED AFTER ITS PITCH (QA-C FEED-7): "paid 1 and tapped X" read before the "Pitched …"
       line that paid it. Every other answer logs here, ahead of its consequences. */
    const _lateMsgs = p.tag === "pay" && p.choice === "pay";
    if(!_lateMsgs) r.msgs.forEach(m => { n = L(n, m); });
    /* A PROMPT IS ADDRESSED TO A SIDE, AND SO IS ITS PAYOUT (v2.65).
       `spec.side` has meant "whose call is this" since v2.17 — Cold Snap's
       ruling has the OPPONENT choosing whether to pay — but this function
       charged seat 0's side directly and ran the ops at the ambient actor, so every
       consequence landed on seat 0 whoever was asked.

       It went live the moment seat 1 played real cards: `afterDiscard`
       queues Beaten Trackers' modal with `side: actorOf(n)`, the solo
       mirror handed the actor back without draining the queue, and the sheet was
       then answered by the PLAYER — who paid nothing, because
       `destroyGear` looked for seat 1's uid in seat 0's gear and skipped
       (its `return` exits one op, not the option), and still collected the
       `["ap",1]`. A free action point every game, and the opponent kept
       the iron it was printed to destroy.

       Borrowing the actor for the whole body is what the solo mirror did
       around `runOps` (burned at v2.83 — `test/actor.test.js` is the ledger
       for what left the file); it also makes the arsenal tail below, which is
       written on `act`/`actMut`, correct for seat 1 rather than only for
       seat 0. Handed back before `winCheck`/`openPrompt`. */
    const pSide = p.side || 0, pWasActor = n.actor || 0;
    n = {...n, actor: pSide};
    /* A CHOSEN DISCARD HAS BEEN CHOSEN (v4.81). `applyPrompt` moved the
       cards; `discardChosen` makes the move a DISCARD (the `gyDisc` stamp and
       the shared discard event, at this — the discarder's — seat), and the
       continuation runs back at the seat whose card asked for it. An
       optional discard COST carries the same marker with nothing to
       continue, so it is stamped and credited the same way. */
    /* AN ANSWERED PICK INTO THE SOUL is the third soul writer (v6.47, `soulEntered`). */
    if(p.tag === "pick" && p.to === "soul" && (r.picked || []).length) n = soulEntered(n, r.picked);
    if(p.tag === "pick" && p.discard && (r.picked || []).length){
      n = discardChosen(n, pSide, r.picked, p.src || "");
      n = {...n, actor: p.discard.by != null ? p.discard.by : pSide};
      n = settleDiscardRider(n, p.discard, r.picked, p.src || "");
      n = {...n, actor: pSide};
    }
    /* PAY IT, OR PITCH FOR IT. `Math.max(0, …)` alone silently FORGIVES an
       unaffordable payment, which was harmless while every `pay` spec was
       built with an `avail` of seat 0's floating resources — you could never select more than
       you held. A `soak` spec's `avail` counts the hand too, because
       pitching is on demand (RULING 2026-08-01) and a hero being hit on
       someone else's turn has no other way to find an {r}. Without the
       pitch here the clamp would hand them the prevention for free, which
       is a keyword strictly better than printed. */
    if(r.pay > 0){
      if(act(n).res < r.pay){ const paid = autoPitch(n, r.pay, null, {exact: !!p.exactPitch, only: ao && ao.pitch}); if(paid) n = paid; }
      const ps = actMut(n); ps.res = Math.max(0, ps.res - r.pay);
    }
    if(_lateMsgs) r.msgs.forEach(m => { n = L(n, m); });
    /* THE TAP IS PAID BEFORE THE RIDER RUNS (v3.33), for the reason
       Frostbite's order is a whole ruling: the permanent that pays is
       tapped by the very activation it pays for. `weaponUsed` is the
       existing per-permanent spent flag and `perTurnCleared` already
       unpicks a TAP (lifted only at the controller's untap step, CR
       4.4.3d) from a per-turn allowance, so nothing new is stored. */
    if(r.tap != null){
      const ps = actMut(n);
      ps.weaponUsed = {...(ps.weaponUsed||{}), [r.tap]: true};
    }
    /* AND A HERO TAP IS THE OTHER RECORD (v3.91). `heroTapped` is a STATE
       only the controller's own untap step lifts (CR 4.4.3d); the line
       above writes a per-turn ALLOWANCE that comes back at every turn
       boundary. They coincide for a hero using its own ability and come
       apart the moment an opponent taps you — v3.48 states this, and
       using the wrong one makes the cost payable again on their turn. */
    if(r.tapHero) actMut(n).heroTapped = true;
    /* AND THE PIECE ITSELF, WHERE THAT IS THE PRICE (v3.93). It is MARKED
       rather than spliced, for `sweepGear`'s reason (v3.54): a wall
       declared as INDICES into `gear` renumbers underneath a removal, and
       Refraction Bolters' trigger fires in the DAMAGE step, with the wall
       still declared. `applyAnswer`'s own tail files it to the graveyard
       (v4.79), sparing only a seat whose wall is still declared. */
    if(r.destroy != null){
      const piece = (act(n).gear||[]).find(x => x && x.uid === r.destroy);
      if(piece){
        actMut(n).gear = act(n).gear.map(x => x.uid === r.destroy ? {...x, destroyed:true} : x);
        n = L(n, `${piece.name} is destroyed — the cost is paid.`);
      }
    }
    /* AND THE FOURTH COST VERB (v4.24) — a counter off the permanent that
       is paying. Charged BEFORE the rider runs, for the tap's reason two
       paragraphs up, and clamped at zero because `reduce` is fed by JSON
       off a wire: a stale answer must cost a bonus, never a negative bag.

       IT DOES NOT ASK `emptyDies` AFTERWARDS. Crank is paid as the
       permanent ENTERS, and no pool record prints both the keyword and
       "when this has none, destroy it" — the grenades die on their own
       printed upkeep instead. A destroy fired here would be inventing a
       clause the card does not have. */
    if(r.spendCtr && r.spendCtr.uid != null){
      const bag = (act(n).counters || {})[r.spendCtr.uid] || {};
      actMut(n).counters = Object.assign({}, act(n).counters,
        {[r.spendCtr.uid]: Object.assign({}, bag,
          {[r.spendCtr.kind]: Math.max(0, (bag[r.spendCtr.kind] || 0) - r.spendCtr.n)})});
    }
    /* ============================================================
       SHUFFLE-AND-REDRAW — HOPE MERCHANT'S HOOD (v4.43)

       > "Shuffle any number of cards from your hand into your deck, then
       >  draw that many cards."

       THE ORDER IS THE CARD. `applyPrompt` has already moved the chosen
       cards out of the hand, and `moveCards`' generic branch puts them at
       the FRONT of the deck — so without the shuffle the controller draws
       back exactly what they just put down, in the same order. That is a
       visible no-op wearing the appearance of a card that worked: the feed
       says the cards went back, the hand size is right, and the hand is
       unchanged. Drawing before shuffling is the same bug spelled the
       other way. Both are sabotages, and both bite.

       AND THE WHOLE POINT IS THAT WHAT WENT BACK CAN COME OUT AGAIN. This
       is not a cycle to fresh cards — it is a RE-RANDOMISATION, which is
       why the deck must be shuffled with the returned cards in it rather
       than shuffled first.

       THE COUNT IS THE ANSWER'S, never a literal (v3.32). `r.picked` is
       the structural record of the choice, which is exactly what it was
       added for (v3.41) — one card back draws one, three draw three.

       THE DRAW GOES THROUGH `runOps`, not through a second hand splice, so
       it shares the one draw body: CR 4.5.3 has no deck-out loss (v4.26)
       and an empty deck draws what is there. It cannot be short anyway —
       N cards were just shuffled IN, so the deck holds at least N.

       THE RNG IS STORED BACK. `rngShuffle` is pure and returns a new
       stream beside the shuffled array (rng.js's founding discipline); a
       dropped store means the NEXT shuffle in the match repeats this one,
       which no single-game drill can see. `rng.n` only ever goes up, so
       the drill asserts on the counter as well as on the order.

       IT IS THE ASKED SIDE'S DECK. The actor is borrowed to `p.side` for
       this whole body (twenty lines up), so `act(n)` is the seat that
       activated the Hood — the same reason the leave payout below reads
       `act(n)` rather than the ambient actor (v3.46's inversion). */
    /* SHUFFLE INTO (P5g4): the cards go in first, then the zone is shuffled, and it is the deck of the seat the
       sheet asked. Driven in test/cr8d.test.js.
       CR 8.5.20b (verbatim): "If the effect specifies to shuffle cards into a zone, put the cards into the zone
          then shuffle that zone."
       CR 8.5.20c (verbatim): "If the effect does not specify what zone to shuffle, the player shuffles their own
          deck." */
    if(p.tag === "pick" && p.shuffleDraw && (r.picked || []).length){
      const back = r.picked.length;
      n = shuffleDeck(n);
      /* NO VERB TO INFLECT, AND THE SEAT IS STILL NAMED (v2.83, v4.22).
         The subject would need `sv` and the possessive `sp`, and the seat
         that shuffles is the seat whose deck it is — "Dash shuffles 3
         cards into Dash's deck" is what naming both gives you, and a
         hand-rolled "'s" on seat 0 reads "You's deck". Stating the count
         and the possessive alone says everything and agrees with either
         seat, and `runOps`' own "Drew N" completes the sequence — which in
         a training sim IS the lesson (v3.60). */
      n = L(n, `${p.src || "Shuffle"}: ${back} card${back === 1 ? "" : "s"} back into ${sp(act(n))} deck — shuffled.`);
      n = runOps(n, [["draw", back]], p.src || "");
    }
    /* AND A DECK SEARCH SHUFFLES FOR HAVING LOOKED (v4.58).

       UNCONDITIONAL ON `r.picked`, WHICH IS THE WHOLE DIFFERENCE FROM
       `shuffleDraw` ABOVE. The sheet showed the controller every matching
       card in DECK ORDER, so the information was taken whether or not a
       card was; `applyPrompt`'s decline path returns before it sets
       `picked`, so keying off the result would let a decline keep the order
       it had just learned. The flag is on the PROMPT, so this asks the
       prompt.

       AND IT DRAWS NOTHING. The found card is already moving to hand
       through `moveCards`, so a draw here is a second card the printed
       line never grants — v2.30's VALUE-DOUBLED, one zone over.

       THE RNG IS STORED BACK (rng.js's founding discipline): `rngShuffle`
       is pure and returns a new stream beside the array, and a dropped
       store makes the NEXT shuffle in the match repeat this one, which no
       single-game drill can see. It is the ASKED side's deck, because the
       actor is borrowed to `p.side` for this whole body.

       THE FEED SAYS SO, and it names the seat rather than a verb: `sp`
       inflects the possessive so seat 0 reads "your deck" and a named hero
       keeps its apostrophe-s (v4.22). In a training sim the sequence IS
       the lesson (v3.60) — the card was named one line up by the pick
       itself, which is what the printed REVEAL is, so this line says only
       what the shuffle did. */
    /* SEARCH (P5g3). Driven in test/decksearch.test.js and test/cr8c.test.js.
       CR 8.5.19 (verbatim): "Search is a discrete effect. To search for a card in a set of zones, the player looks at
          all the cards in those zones and then chooses a card from them." */
    if(p.tag === "pick" && p.shuffleAfter){
      n = shuffleDeck(n);
      n = L(n, `${p.src || "Search"}: ${sp(act(n))} deck is shuffled.`);
    }
    /* A `defBuff` IN AN ANSWERED PAYLOAD IS THE NAMED DEFENDER'S (v4.53).
       `runOps` only LOGS one, so it is lifted out here and landed on the
       card the queue site named — the same split `defBuffOf`'s header
       describes, and the same `applyDefMod` the cost-rider below uses.
       `r.defUid` is present only where a sheet was queued off a wall. */
    let _ops = r.ops || [];
    if(r.defUid != null){
      const db = defBuffOf(_ops);
      if(db){
        const dc = defenderByUid(act(n), r.defUid);
        if(dc) n = applyDefMod(n, actorOf(n), dc, db, p.src || "");
        _ops = _ops.filter(o => o[0] !== "defBuff");
      }
      /* "…and \"When the combat chain closes, destroy this.\"" (v6.47): the named GEAR piece is
         marked; `gearBlockApply` (both boards) destroys it as the block resolves, as Blade Break. */
      if(_ops.some(o => o[0] === "breakAtClose")){
        if((act(n).gear || []).some(x => x && x.uid === r.defUid))
          actMut(n).gear = act(n).gear.map(x => x && x.uid === r.defUid ? {...x, brk: true} : x);
        _ops = _ops.filter(o => o[0] !== "breakAtClose");
      }
    }
    const _dd0 = n._discDeferred || 0;        /* a mode's discard may ask in turn (v4.81) */
    if(_ops.length) n = runOps(n, _ops, p.src || "prompt");
    /* A DEFERRED HIT HAS LANDED — ANSWER WHAT WAITED ON IT (v4.77). */
    if(p.tag === "soak" && p.wayRider){
      const taken = (_ops.find(o => o[0] === "arcTaken") || [])[1] || 0;
      n = settleWayRider(n, p.wayRider, taken);
    }
    /* AND A CARD THAT LEFT THE ARENA PAYS FOR LEAVING IT (v4.29).
       `prompts.js` runs no effects and touches no resources — that is the
       contract that makes it drillable without a deck, and it is right —
       so a board->grave pick splices the entry with a plain filter and
       reports WHICH card moved in `r.picked`. Nothing then asked the
       card what it printed about leaving.

       Driven: Condemn to Slaughter destroying an Act of Glory left the
       board empty, the graveyard holding it, `ops: []` and `buffNext: 0`
       — a printed +6 the controller was promised and did not get.

       IT IS THE CONTROLLER'S PAYOUT, NOT THE DESTROYER'S. "Your next
       attack this turn gets +6{p}" is the AURA's controller's, and
       `foeDestroyAura` addresses its pick to the opposing seat — so the
       seat that owns the payout is `p.side`, which the borrow twenty
       lines up has already made the actor. Read from `act(n)` and the
       Gold lands on whoever condemned it, which is v3.46's borrowed-seat
       inversion one trigger over.

       ONLY WHEN IT LEFT THE BOARD. `p.zone` is where the pick came FROM,
       so a graveyard pick or a hand pick pays nothing, and a card put ON
       to the board is not leaving one. */
    if(p.tag === "pick" && p.zone === "board" && (r.picked||[]).length){
      for(const gone of r.picked) n = payLeave(n, gone, pSide);
    }
    /* A GO-AGAIN GRANT THAT ARRIVES AFTER ITS LAYER (v3.93) — see
       `settleLateGa`. AFTER the ops, because `runOps` is what records the
       grant: written above them it reads a flag nothing has set yet, and
       the drill for it passes on a card that does nothing. Opt-in on the
       SPEC (v3.58), so every other prompt keeps the existing consumers. */
    if(p.lateGa) n = settleLateGa(n);
    /* A GRANT ANSWERED WHILE ITS OWN LINK IS STILL OPEN RIDES THAT LINK
       (Jack Be Quick's "you may banish a Nimblism … this gets +1{p} and go
       again", asked at the declaration and answered in the reaction step).
       Left on the state the flag waits for the next consumer, and the
       next consumer is whatever card is played first — the table's
       instant (Cloud Cover, Lightning Press) took the go again off the
       attack that earned it, 33 times in 84 Briar games. `settleDiscardRider`
       reads the same pend with the same two tests. */
    else if(n._gaGrant && n.pend && n.pend.by === actorOf(n) && n.pend.dealt == null){
      n.pend = {...n.pend, ga: true}; delete n._gaGrant;
      n = L(n, `${p.src || "That answer"}: go again.`);
    }
    /* ARSENAL, FACE UP (v2.33). A card put face UP into the arsenal is a
       different event from the end-of-turn arsenal step, which sets face
       DOWN — Azalea's arrows trigger on the face-up one only. The flag
       rides on the card itself, the way a minted card carries _playTurn,
       so no new side field is needed.

       The arrow's own payload is stamped ONTO the card rather than run
       now: "+2{p} this turn" and "go again this turn" have to survive
       until the arrow is actually played, which may be later the same
       turn. `opt` is a real effect and runs immediately. */
    /* THE FREEZE STAMP. `prompts.js` runs no effects, so it reports WHICH
       object was chosen and this applies it — the same split `arsStamp`
       keeps one paragraph below. The mark records WHOSE freeze it is, so
       the thaw needs no turn arithmetic: it lifts at the start of that
       seat's next turn, which is what the card prints, and the two boards
       count `turn` differently. */
    /* ---- BANISH-FOR-COUNTERS: PAY X, AND STAMP THE CARD (v3.39) -----
       Blaze. `prompts.js` runs no effects and touches no resources, so it
       reports WHICH card was chosen and this pays for it — the same split
       the freeze stamp below keeps.

       X IS THE CHOSEN CARD'S OWN ARCANE, which is why no number was ever
       asked for: the filter at the queue site already refused anything he
       could not afford, so the price is settled by the choice.

       TWO STAMPS, BOTH ALREADY HONOURED. `_playTurn` is Crouching Tiger's
       (playable from banish, this turn only) and `playableFromZone`
       reads it; `_asInstant` is the FIFTH printed source for
       `playsAsInstant`, and it is a stamp rather than a grant because it
       names ONE card instance rather than a qualifier. */
    if(p.tag === "pick" && p.ctrSpend && (r.picked||[]).length){
      const chosen = r.picked[0];
      const cost = P.arcAmount(chosen);
      const ps = actMut(n);
      const cur = ps.counters.hero || {};
      ps.counters = {...ps.counters,
        hero: {...cur, [p.ctrSpend]: Math.max(0, (cur[p.ctrSpend]||0) - cost)}};
      ps.banish = (act(n).banish||[]).map(c => c && c.uid === chosen.uid
        ? {...c, _playTurn: p.playThisTurn ? n.turn : c._playTurn, _asInstant: !!p.playThisTurn}
        : c);
      /* THE FEED IS READ BY BOTH SEATS, so it NAMES one (v2.83) — and it
         is phrased so the verb does not have to agree with the name. */
      n = L(n, `${act(n).name}: ${cost} ${p.ctrSpend} spent — ${chosen.name} is banished`
             + (p.playThisTurn ? ", and may be played this turn at instant speed." : "."));
    }
    /* ---- THE UNTAP LANDS ON THE ALLY THAT WAS CHOSEN (v3.47) --------
       `prompts.js` runs no effects, so it reports WHICH object was picked
       and this applies it — the same split the freeze stamp below and
       `arsStamp` above both keep.

       `spent` is the arena's tap: it is what an ally sets to attack
       (v3.44) and what CR 4.4.3d lifts in the end phase, so clearing it
       here is precisely "untap". The stamp is the card's OWN second
       sentence, riding on the op because "it" names the ally rather than
       the source (v2.33). */
    /* THE COUNTERS LAND ON THE PERMANENT THAT WAS CHOSEN (v3.53), and
       nothing moves — `ctrStamp` is data for the same reason `untapStamp`
       is. The counters map is keyed by uid, which is what lets a board
       entry and a piece of gear share one store. */
    if(p.tag === "pick" && p.ctrStamp && (r.picked||[]).length){
      const st = p.ctrStamp, got = r.picked[0];
      const cur = act(n).counters[got.uid] || {};
      actMut(n).counters = Object.assign({}, act(n).counters,
        {[got.uid]: Object.assign({}, cur, {[st.kind]: (cur[st.kind] || 0) + (st.n || 1)})});
      n = L(n, `${got.name} takes ${(st.n||1) > 1 ? st.n + " " + st.label + " counters" : "a " + st.label + " counter"} — now ${(cur[st.kind]||0) + (st.n||1)}.`);
      if(st.kind === "pow") hear({k:"ctr", uid:got.uid, by:actorOf(n), src:p.src || "", n:st.n || 1});
      n = ctrLanded(n, got, st, p.src || "");
    }
    /* "IF THAT CARD HAS <KEYWORD>, …" (v3.90). The rider is conditional
       on the card the COST consumed, which is knowable only after the
       chosen mode's ops have run — so it is asked HERE rather than
       becoming a `fx.conds` entry that `execute`'s loop would answer
       FALSE before any op ran (v3.60).

       `printedKw`, NEVER `hasKw` (v2.84's three questions): a card that
       merely MENTIONS watery grave does not have it.

       A `defBuff` PAYLOAD IS THE PIECE'S OWN (v3.90). Washed Up Wave is
       equipment that is DEFENDING, and "this gets +2{d}" belongs to that
       piece for the rest of the chain — which is `defMod`, keyed by uid,
       the same field Shred moves the other way. Running it as a generic
       `defBuff` would hand the number to a defence REACTION being played,
       which is a different card entirely. */
    /* THE DISCARD MODE ASKS WHICH CARD (v4.81), and "that card" is the one
       the discarder names — so the rider rides on that sheet and is asked
       when it is answered. Otherwise the cost was paid here, and the rider
       is asked now. */
    const _crDeferred = p.tag === "modal" && p.costRider && p.choice !== "decline"
      && (n._discDeferred || 0) > _dd0
      && attachDiscardRider(n, p.src || "", actorOf(n), {costRider: p.costRider});
    if(_crDeferred) n = _crDeferred;
    else if(p.tag === "modal" && p.costRider && p.choice !== "decline"){
      n = settleCostRider(n, p.src || "", p.costRider, n._costWay || []);
      /* GO AGAIN GOES TO THE LINK AS WELL AS THE LOCAL (v3.62). `pend`
         was built at declaration and carries its own copy of `ga`; a
         grant that set only `_gaGrant` here is invisible to the
         resolution the chain link actually runs on — and this sheet is
         answered AFTER the attack is on the chain. */
      if(n._gaGrant && n.pend){ n.pend = {...n.pend, ga: true}; delete n._gaGrant; }
    }
    /* SHRED'S DEBUFF, WHEN A SHEET WAS OPENED (v3.89). The other landing
       site is `attackRx`'s single-defender path; one body serves both, so
       the two cannot disagree about what the answer did. */
    /* ---- "IF IT'S <CLASS>, …" ON THE CARD THAT WAS PUT (v4.01) -------
       HALO OF ILLUMINATION. "It" is the card the player CHOSE, so the
       question is asked here, where that card is in hand — never as an
       `fx.conds` entry, which `execute` answers about the resolving card
       (v2.33, v3.47, v3.92).

       THE CLASS TEST IS `promptFilter`'s, so a class means the same thing
       in a rider as in a filter — and it reads the STRUCTURED ARRAY,
       which is the authority (v2.39: `tt` calls five records something
       their `ty` denies).

       IT FIRES ONLY WHEN A CARD ACTUALLY MOVED. An empty hand puts
       nothing, and a reward for a cost that was not paid is the
       free-ability bug v2.04 fixed. */
    /* ---- A CHARGE MADE AS AN EFFECT (v4.64) ---------------------------
       The pick moved the card into the soul; `creditCharge` is what makes
       that a CHARGE — the same body the additional-cost route calls, so
       "if you've charged this turn" and Banneret's own trigger read one
       record whichever route put the card there. Only a card that MOVED
       is credited: an empty hand charges nothing and triggers nothing. */
    if(p.tag === "pick" && p.charge && (r.picked||[]).length)
      for(const got of r.picked) n = creditCharge(n, got);
    /* ONE RIDER OR SEVERAL (v6.40). Embrace Ursur prints two — "If it's
       Runeblade, …. If it's Shadow, …" — and both can be true of one
       banished card, so each is asked in printed order. A go-again grant
       goes to the LINK as well (v3.62): this sheet is answered after the
       attack is on the chain, and `pend` carries its own copy. */
    if(p.tag === "pick" && p.classRider && (r.picked||[]).length){
      const got = r.picked[0];
      for(const cr of [].concat(p.classRider)){
        const _cw = cr.cls.charAt(0).toUpperCase() + cr.cls.slice(1);
        if(promptFilter({ty: cr.cls})(got)){
          n = L(n, `${got.name} is ${_cw} — the extra effect happens.`);
          n = runOps(n, cr.ops, p.src || "");
          if(n._gaGrant && n.pend){ n.pend = {...n.pend, ga: true}; delete n._gaGrant; }
        } else {
          n = L(n, `${got.name} is not ${_cw} — no extra effect.`);
        }
      }
    }
    if(p.tag === "pick" && p.defStamp && (r.picked||[]).length){
      const st = p.defStamp;
      n = applyDefMod(n, st.seat, r.picked[0], -st.amt, p.src || "");
    }
    /* THE BANISHED CARD'S OWN STAMP (v3.92). "It gets +1{p} and you may
       play it this turn" is about the card that MOVED, and the card is
       already in the banish zone by the time this runs — so the stamp is
       written onto the copy that is there. */
    if(p.tag === "pick" && p.awaken && (r.picked||[]).length)
      n = awaken(n, actorOf(n), r.picked[0].uid, p.src || "");
    if(p.tag === "pick" && p.banStamp && (r.picked||[]).length){
      const st = p.banStamp, got = r.picked[0];
      if(st.pow) hear({k:"mark", uid:got.uid, by:actorOf(n), src:p.src || "", n:st.pow, only:true});
      /* `_playTurn` IS THE WHOLE WINDOW — see the note beside `banPow` in
         `execute`. `_asInstant` is written FALSE on purpose: Blaze's
         banish (v3.39) prints a speed grant and these two do not, so the
         two lines must not be read onto each other. */
      actMut(n).banish = (act(n).banish||[]).map(c => c.uid === got.uid
        ? Object.assign({}, c,
            st.pow ? {_banPow: st.pow} : {},
            st.costOff ? {_banCostOff: st.costOff} : {},
            st.playThisTurn ? {_playTurn: n.turn, _asInstant: false} : {})
        : c);
      /* THE CARD WAS ALREADY THERE (v6.41) — the Gate to i'Arathael's grant
         has no `to`: it stamps a card where it lies, so "is banished" would
         report a move that did not happen. */
      if(!p.to) n = L(n, `${p.src}: ${got.name} may be played from ${sp(act(n))} banished zone this turn.`);
      else n = L(n, `${p.src}: ${got.name} is banished`
             + (st.pow ? ` with +${st.pow}{p}` : "")
             + (st.costOff ? ` costing ${st.costOff} less` : "")
             + (st.playThisTurn ? ", and may be played this turn." : "."));
    }
    /* A PRINTED REVEAL INTO OR WITHIN A HAND (HIDDEN HANDS): Crash and Bash's
       "you may reveal a card with crush from your hand" (it stays there) and
       Flamecall Awakening's "search your deck for …, reveal it, put it into
       your hand". Both seats saw the card, so in the picker's hand it is
       KNOWN (`_kh`, engine/view.js) until that hand changes in private
       (judge.clearKnown). The picker is the prompt's side, not the actor: a
       defend trigger is answered by the defender. */
    if(p.tag === "pick" && p.reveal && (r.picked||[]).length){
      const ids = new Set(r.picked.map(c => String(c.uid)));
      n = {...n, sides: n.sides.map((sd, i) => i !== p.side ? sd
        : {...sd, hand: (sd.hand || []).map(c => c && ids.has(String(c.uid)) ? G.markKnown(c, "_kh") : c)})};
    }
    if(p.tag === "pick" && p.untapStamp && (r.picked||[]).length){
      const chosen = r.picked[0];
      const st = p.untapStamp || {};
      let found = null;
      actMut(n).board = (act(n).board||[]).map(b => {
        if(!b || b.uid !== chosen.uid) return b;
        found = b;
        return Object.assign({}, b, {spent: false}, st.sd ? {sd: st.sd} : {});
      });
      if(found){
        n = L(n, `${p.src}: ${chosen.name} untaps and can attack again`
               + (st.sd ? " — it is destroyed at the beginning of the end phase." : "."));
      }
    }
    /* ---- THE TARGETED JAB, ONCE THE PLAYER HAS NAMED ITS OBJECT (v4.38)
       The choice IS which permanent, so everything the card does rides on
       the answer. The card handed back is the sheet's own copy — spread,
       with `_jab` stamped on it — so the LIVE object is looked up by uid
       in the zone the spec recorded, or the destroy would mark a
       throwaway and the graveyard would hold a card carrying a private
       field (v3.53: a spec's own fields, READ).

       THE ACTOR IS ALREADY BORROWED to the asked side for this whole
       body, so `act(n)` is the seat that owns the dagger. */
    if(p.tag === "pick" && p.jab && (r.picked || []).length){
      const loc = (r.picked[0] || {})._jab || {};
      const live = loc.where === "board"
        ? ((act(n).board || []).find(b => b && b.uid === loc.uid) || {}).card
        : (act(n).gear || []).find(x => x && x.uid === loc.uid);
      if(live) n = jabResolve(n, p.jab, {where: loc.where, uid: loc.uid, card: live}, p.src);
      else n = L(n, `${p.src}: that ${p.jab.sub} is no longer there.`);
    }
    /* ============================================================
       THE ALLOCATION LANDS (v4.44)

       `prompts.js` runs no effects and touches no state — that is the
       contract that makes it drillable without a deck — so an `alloc`
       answer reports WHICH permanent took HOW MANY and this writes the
       counters. Exactly `ctrStamp`'s existing split (v3.53), one variant
       over.

       THE ACTOR IS ALREADY BORROWED to the asked side for this whole body
       (twenty lines up), so `act(n)` is the seat whose permanents these
       are — the same reason the leave payout below reads `act(n)` rather
       than the ambient actor (v3.46's inversion).

       `ctrLanded` IS THE ONE BODY for what a landed counter triggers —
       sharpen's wipe stamp and its Flurry rider (v3.66) — so a card that
       printed a distribution AND a rider gets both without this site
       knowing either. Called once per permanent that took counters,
       because the stamp belongs to the piece. */
    if(p.tag === "alloc" && (r.alloc || []).length && p.ctrStamp){
      const kind = p.ctrStamp.kind;
      for(const {card, put: got} of r.alloc){
        const cur = act(n).counters[card.uid] || {};
        actMut(n).counters = Object.assign({}, act(n).counters,
          {[card.uid]: Object.assign({}, cur, {[kind]: (cur[kind] || 0) + got})});
        n = L(n, `${card.name} takes ${got} ${p.ctrStamp.label || kind} counter${got === 1 ? "" : "s"} — now ${(cur[kind]||0) + got}.`);
        if(kind === "pow") hear({k:"ctr", uid:card.uid, by:actorOf(n), src:p.src || "", n:got});
        n = ctrLanded(n, card, p.ctrStamp, p.src);
      }
    }
    if(p.tag === "pick" && p.freezeSide != null && (r.picked||[]).length){
      /* The actor is borrowed to the ASKED side for this whole body, and
         the asked side is the freezing player — so the frozen side is
         simply `foe`, and the established Mut helper is the write path. */
      const chosen = r.picked[0], fz = chosen._frz || {}, by = p.side || 0;
      if(fz.kind === "arsenal" && foe(n).arsenal && foe(n).arsenal.uid === fz.uid)
        foeMut(n).arsenal = {...foe(n).arsenal, _frozenBy: by};
      else foeMut(n).board = (foe(n).board||[]).map(b =>
        b && b.uid === fz.uid ? {...b, _frozenBy: by, card: {...b.card, _frozenBy: by}} : b);
      n = L(n, `${chosen.name} is frozen — it cannot be played or activated until the start of ${sp(act(n))} next turn.`);
    }
    /* THE CROSS-SEAT MOVE. `prompts.js` moves cards within ONE side, so a
       pick whose candidates came from the other seat reports the choice
       and this performs it — the same split the freeze stamp above keeps.
       The actor is borrowed to the asked side for this whole body, so the
       hand being reached into is `foe`. */
    /* THE STEAL (v4.74). The entry crosses to the thief's board UNTAPPED
       ("{u} an ally they control, then steal it"), carrying who OWNS it —
       on the entry for the return, and on the card as `_owner` so a stolen
       card that leaves the board anywhere but home is an error the judges
       can see (`STOLEN-CARD-OFF-BOARD`). Its counters travel with it: they
       are the object's, keyed by uid on whichever side holds it.

       A CARD STOLEN BACK GOES HOME rather than being owned by the thief —
       two Jacks on one ally hand it to its owner, not to a third party. */
    if(p.tag === "pick" && p.moveFoe && p.moveFoe.to === "steal" && (r.picked||[]).length){
      const got = r.picked[0];
      const ent = (foe(n).board || []).find(b => b && b.card && b.card.uid === got.uid);
      if(ent && G.isAlly(ent)){
        const me = actorOf(n);
        const owner = ent.owner != null ? ent.owner : 1 - me;
        const card = Object.assign({}, ent.card);
        const moved = Object.assign({}, ent, {spent: false});
        if(owner === me){ delete moved.owner; delete card._owner; }
        else { moved.owner = owner; card._owner = owner; }
        moved.card = card;
        const bag = ((foe(n).counters || {})[ent.uid]);
        const fs = foeMut(n);
        fs.board = (fs.board || []).filter(b => b !== ent);
        if(bag){ fs.counters = Object.assign({}, fs.counters); delete fs.counters[ent.uid]; }
        const ms = actMut(n);
        ms.board = [...(ms.board || []), moved];
        if(bag) ms.counters = Object.assign({}, ms.counters || {}, {[ent.uid]: bag});
        n = L(n, owner === me
          ? `${sv(act(n), "take")} ${card.name} back — it is ${sp(act(n))} own again.`
          : `${sv(act(n), "take")} control of ${card.name}, untapped, until the end of this action phase.`);
      }
    }
    else if(p.tag === "pick" && p.moveFoe && (r.picked||[]).length){
      const got  = r.picked[0];
      /* THE SPEC'S OWN FIELDS, READ. `moveFoe` has carried `{from, to}`
         since v3.03 and this body ignored both, moving hand -> deck top
         whatever it was told — correct for the one card that existed and
         silently a no-op for the next one. Pass Over banishes from their
         GRAVEYARD: against the hardcoded lookup the sheet opened, the
         right card was offered, the feed said it was banished, and
         nothing moved. That is v2.34's `arsStamp` exactly — A SPEC ONLY
         CARRIES FIELDS ITS CONSUMER READS — and the reason to fix it here
         rather than at the queue site is that the queue site was already
         telling the truth. */
      const from = p.moveFoe.from || "hand";
      /* A DECK-TOP PUT ASKS `deckTopTo` (v4.65) — Topsy Turvy's replacement
         sends it to the bottom, and the feed line below says where it went. */
      const _to0 = p.moveFoe.to || "deckTop";
      const to   = _to0 === "deckTop" ? P.deckTopTo(n) : _to0;
      if(((foe(n)[from])||[]).some(x => x.uid === got.uid)){
        const fs = foeMut(n);
        fs[from] = (fs[from]||[]).filter(x => x.uid !== got.uid);
        /* Both players saw WHICH card moved (the chooser named it from a
           revealed zone): put on top it is a KNOWN TOP, on the bottom a
           KNOWN BOTTOM (engine/view.js); anywhere else it carries no mark. */
        if(to === "deckTop")         fs.deck = [G.markKnown(got, "_kt"), ...(fs.deck||[])];
        else if(to === "deckBottom") fs.deck = [...(fs.deck||[]), G.markKnown(got, "_kb")];
        else                         fs[to]  = [G.unknown(got), ...(fs[to]||[])];
        /* NAME THE SEAT (v2.83). This line goes to the shared feed, which
           both seats read, so "their deck" is only right from one chair. */
        const where = to === "deckTop"    ? `on top of ${sp(foe(n))} deck`
                    : to === "deckBottom" ? `on the bottom of ${sp(foe(n))} deck`
                    : to === "banish"     ? `out of the game`
                    : `into ${sp(foe(n))} ${to}`;
        n = L(n, `${sv(act(n), "take")} ${got.name} from ${sp(foe(n))} ${from === "grave" ? "graveyard" : from} — ${where}.`);
      }
    }
    /* THE RE-EQUIP FIXUP (v3.53). A piece retrieved out of the graveyard is
       equipped FRESH: `destroyed` is what put it there, and `curDef` is
       battleworn wear from the life it already had. Both are cleared, or
       the player pays {r} to equip a shield that still blocks for zero.

       `weaponUsed` IS DELIBERATELY NOT CLEARED. It is a per-turn ALLOWANCE
       keyed by uid on the side (v2.46 unpicks it from a TAP for exactly
       this kind of reason), and this engine keeps the piece's uid across
       the trip. Clearing it would hand back a Once-per-Turn swing the seat
       had already spent this turn — stronger than printed. Leaving it is
       weaker than printed and visible, which is the direction v2.04
       settled for costs. */
    if(p.tag === "pick" && p.to === "gear" && p.equipStamp){
      const back = new Set((r.picked || []).map(c => c.uid));
      if(back.size){
        const ps = actMut(n);
        ps.gear = (ps.gear || []).map(gr => back.has(gr.uid)
          ? Object.assign({}, gr, {destroyed: false, curDef: null}) : gr);
        for(const c of (r.picked || []))
          n = L(n, `${c.name} is retrieved and equipped again.`);
      }
    }
    /* THE FACE IS THE CALLER'S ANSWER, NOT THE ZONE'S (v3.69). This branch
       treated EVERY `to:"arsenal"` pick as a FACE-UP put — right for the
       three cards v2.33/v2.34 built, which all print "face up", and wrong
       for RELOAD, whose printed reminder text says the opposite:

         Reload (If you have no cards in your arsenal, you may put a card
         from your hand FACE DOWN into your arsenal.)

       Face-up is a DIFFERENT EVENT (v2.33) — it is the one Azalea's arrows
       trigger on, and her deck holds Take Aim beside four of them. Driven,
       reloading Swift Shot handed her a free go again and reloading
       Entangling Shot tapped the opposing hero, off a card that grants
       neither. The prompt's own title said "face-down" while the code set
       `_faceUp: true`: the feed and the state disagreeing, which is the
       sev-2 category the player TRUSTS.

       OPT-IN (v3.58's rule), so a spec that says nothing gets the printed
       default — face DOWN, which is what an ordinary arsenal set is. */
    if(p.tag === "pick" && p.to === "arsenal" && !p.faceUp && (act(n).arsenal || {})._faceUp !== true){
      const put = act(n).arsenal;
      /* FACE DOWN IS PRIVATE (CR 3.0.4b, HIDDEN HANDS H1): the line both
         seats read does not name the card. Its owner chose it on the sheet
         and sees it in the arsenal. */
      if(put) n = L(n, `${sv(act(n), "set")} a card face down in the arsenal.`);
    }
    if(p.tag === "pick" && p.to === "arsenal" && p.faceUp)
      n = faceUpArsenal(n, p.arsStamp || [], p.src, p.zone || "hand");
    n = {...n, actor: pWasActor};
    return openPrompt(winCheck(n));
  };

  /* WHERE A DECLARED ATTACK GOES WHEN IT IS DONE (v2.77).

     Split out of `execute` so that WHEN it happens belongs to the caller
     and WHERE is still answered once. A card played from hand or the
     arsenal is filed to the graveyard, turn-stamped like every other path
     in; one played from the graveyard or banish is banished, which is the
     printed rule for the cards that reach back into those zones. A weapon
     is neither — it stays equipped and is spent.

     `blueGY` rides here rather than at declaration because it counts
     blue cards IN THE GRAVEYARD, and until this runs the card is not in
     one. */
  /* A PLAYED CARD IS FILED IN ITS OWNER'S ZONES (P5f2): the actor played it from their own hand, arsenal, graveyard or
     banished zone, so their own graveyard or banished zone takes it.
     CR 3.4.2 (verbatim): "A banished zone can only contain its owner's cards."
     CR 3.8.2 (verbatim): "A graveyard zone can only contain its owner's cards." */
  const fileAttack = (s2, card, from) => {
    let n = {...s2};
    if(from==="hand"||from==="arsenal"){
      actMut(n).grave=[...gy(n.turn, P.spendPlayGrant(card)),...act(n).grave];
      if(card.pitch===3) actMut(n).hist = {...act(n).hist, blueGY:(act(n).hist.blueGY||0)+1};
    }
    if(from==="banish") actMut(n).grave=[...gy(n.turn, P.spendPlayGrant(card)),...act(n).grave];
    if(from==="grave") actMut(n).banish=[P.spendPlayGrant(card),...act(n).banish];
    return n;
  };

  /* THE SECOND HALF OF A DECLARATION (v2.73).

     Some card text cannot resolve until the DEFENDERS EXIST — phantasm
     reads the cards declared against the attack — so it is not
     declaration-time text at all, and folding it into `execute` was what
     forced `execute` to run the defend step itself.

     The caller declares defenders however its own turn structure does
     (the trainer's `dummyDefence`, judge.js's DEFEND step) and hands the
     state back here. This resolves what the defenders enabled, and reports
     `_fizzled` when the attack did not survive to the reaction step. It
     never names a phase: what "the attack is gone" MEANS is the caller's,
     and that is the whole point of the split. */
  /* ---- CLASH, IN ONE BODY (v3.94) -----------------------------------
     "When this defends, clash with the attacking hero. The winner creates
      a Might token."

     THE WHOLE MECHANIC LIVED IN `index.html`: 31 mentions there, and ONE
     in `judge.js` which is a COMMENT — the comment recording that clash
     had once fired on the wrong trigger for five versions. Seven pool
     cards print it, every one reads `tier: full`, and at the table not
     one of them did anything. v3.01's shape at the scale of a whole
     mechanic, and the same family as phantasm (v3.00) and ephemeral
     (v3.82): a keyword carried on one board, which no coverage tool and
     no keyword ledger can express.

     THE THREE PAYOFFS WERE INLINE REGEXES over `.tx` — the token name,
     the defence bonus and the revealed card's damage — which is v3.58's
     "an inline reader is a card special-cased", one mechanic over. They
     are `fx.clash` / `fx.clashReveal` now.

     WHICH CARDS DEFEND IS THE CALLER'S ANSWER (v3.11, v3.24, v3.27), as
     it is for phantasm two lines below.

     `fx.clash`, NEVER `hasKw(c, "clash")`. Measured over the pool: the
     keyword predicate claims SEVEN cards and `printedKw` claims none,
     because the database prints no keyword line for it — and the seventh
     is **Unexpected Backhand**, an ordinary Brute attack whose text
     merely MENTIONS a clash. Any non-block card may be declared as a
     defender, so the trainer's keyword filter ran a clash off a card that
     prints no such trigger. v2.84's three questions, answered by reading
     the parsed field instead of any of them.

     THE ACTOR IS THE ATTACKER on this route (`afterDefenders` is called
     with the attacking seat), so the defender's seat is BORROWED and
     handed back — `allyDeath`'s rule (v3.46): a body that leaves the
     actor moved corrupts every rule after it in the same resolution. */
  const resolveClash = (s, defSeat, defenders) => {
    let n = s;
    const cards = (defenders || []).filter(Boolean).filter(c => fxParse(c).clash);
    if(!cards.length) return n;
    const keepActor = actorOf(n);
    n = {...n, actor: defSeat};
    for(const cc of cards){
      const cl = fxParse(cc).clash;
      /* zonePow, NOT printed power: the top of a DECK is a zone other
         than the combat chain, so Kayo's clause 2 reaches it — and each
         card is read with ITS OWN owner's build, which is what `bFoe` is
         for. Reading both with one build applies the revealer's passive
         to the opponent's card. */
      const myTop = act(n).deck[0], foeTop = foe(n).deck[0];
      const mine = myTop ? zonePow(myTop, bAct(n)) : 0;
      const theirs = foeTop ? zonePow(foeTop, bFoe(n)) : 0;
      /* NO POWER IS LESS THAN ZERO (P5g4b). An empty deck and a card with no {p} (a non-attack action, null
         `power`, CR 2.9.2) both read 0 above for the feed, but a 0-power attack revealed against either WINS.
         CR 8.5.45 (verbatim): "Clash is a discrete effect. To clash, the clashing players reveal the top card of
            their respective decks, and then the player that reveals the card with the greatest {p} value wins the
            clash."
         CR 8.5.45a (verbatim): "The {p} values of the revealed cards are compared and the player that revealed the
            card with the greatest {p} value is considered to have won the clash by revealing that card."
         CR 8.5.45b (verbatim): "If a player's revealed card does not have the power property, or they do not reveal
            a card, any other revealed card with the power property is considered to have greater power."
         CR 8.5.45c (verbatim): "If none of the players reveals a card with power greater than all other revealed
            cards, no player is considered to have won the clash."
         CR 8.5.45d (verbatim): "If the heroes specified by the clash do not exist or there are less than two
            clashing heroes, the clash effect fails." Dawnblade seats exactly two heroes, so it never fails.
         Driven in test/cr8e.test.js. */
      const rank = (c, v) => (c && c.power != null) ? v : -1;
      const rMine = rank(myTop, mine), rTheirs = rank(foeTop, theirs);
      const win = rMine > rTheirs, tie = rMine === rTheirs;
      n = L(n, `${cc.name} clashes — ${sv(act(n), "reveal")} `
        + `${myTop ? myTop.name + (rMine < 0 ? " (no power)" : " (" + mine + ")") : "nothing"} vs `
        + `${sp(foe(n))} ${foeTop ? foeTop.name + (rTheirs < 0 ? " (no power)" : " (" + theirs + ")") : "empty deck"} — `
        /* A TIE IS NO WINNER — CONFIRMED (user, 2026-08-19), so it is
           settled rather than assumed. */
        + (tie ? "a tie, no winner." : win ? `${sv(act(n), "win")}.` : `${sv(foe(n), "win")}.`));
      /* both tops were revealed and stay on top: KNOWN TOPS (engine/view.js) */
      if(myTop && act(n).deck[0] === myTop) actMut(n).deck = G.markTop(act(n).deck);
      if(foeTop && foe(n).deck[0] === foeTop) foeMut(n).deck = G.markTop(foe(n).deck);
      if(tie) continue;
      /* THE TOKEN GOES TO THE WINNER, whichever side that is — the card
         says "the winner", not "you". */
      if(cl.token) n = runOps(n, [["token", cl.token, 1, win ? "self" : "foe"]], cc.name);
      /* THE DEFENCE BONUS IS THE DEFENDER'S, and only on a win: "IF YOU
         win, THIS gets +1{d}" names the clashing piece. It rides as a
         `defMod` keyed by uid (v3.89), so both walls read it through
         `defendValue` and neither caller has to be told — and it carries
         the window the card prints. */
      if(cl.defBuff && win)
        n = applyDefMod(n, defSeat, cc, cl.defBuff.amt, cc.name + " braces from the clash",
                        cl.defBuff.until);
      /* AND THE REVEALED CARD MAY PAY OFF (Unexpected Backhand). It is
         the WINNER's revealed card, on either side — the trainer only
         ever looked at the defender's, so an attacker who won a clash
         revealing it dealt nothing. "The OTHER hero" is the loser. */
      const top = win ? myTop : foeTop;
      const rv = top && fxParse(top).clashReveal;
      if(rv){
        /* THE WINNER'S SEAT IS BORROWED so the existing `dmg` op can say
           it — one description of what dealing damage to the other hero
           means, rather than a second inline write beside the one in
           `runOps`. Handed straight back, like the defender's seat above. */
        const wSeat = win ? defSeat : 1 - defSeat;
        const keep2 = actorOf(n);
        n = runOps({...n, actor: wSeat}, [["dmg", rv.dmg]], top.name);
        n = {...n, actor: keep2};
        n = L(n, `${top.name} was the card revealed — it lashes out at `
                 + `${((n.sides || [])[1 - wSeat] || {}).name} for ${rv.dmg}.`);
      }
    }
    return {...n, actor: keepActor};
  };

  /* ---- "WHEN THIS DEFENDS" IS ONE BODY, AND THE TRAINER HAD TWO WALLS
     (v4.57) ------------------------------------------------------------

     This was the tail of `afterDefenders`, which is the ATTACKER's path:
     `execute` declares, the wall is raised against it, and that function
     runs phantasm and then these triggers. The trainer has a SECOND wall —
     when the PLAYER blocks, `takeIt` totals it — and that one reached
     `resolveClash` and a hand-rolled `payCost` scan and nothing else, so
     **Crash and Bash's `optCost` (3 records) and Washed Up Wave's
     `millCost` (1) were never offered on the wall the player raises.**
     v3.01's shape with the boards swapped, recorded as
     `trainer-blocks-wall-no-defends-body` since v4.53.

     IT COULD NOT SIMPLY CALL `afterDefenders`, and that is why the fix is
     an extraction rather than a call. That function opens
     `const card = d ? d.card : (n.pend && n.pend.card); if(!card) return n;`
     — and on the trainer's block path there IS no attacking card, because
     `foeVanilla` fabricates the swing as the `[3,4,5]` escalation. So the
     call would have returned immediately, doing nothing, and looked
     exactly like a fix (v3.50). What needs the card is PHANTASM alone;
     these triggers are about the DEFENDERS.

     THE SEAT IS THE CALLER'S ANSWER, exactly as the wall is. On the
     attacker's path the actor is the attacker, so the defender is
     `1 - actorOf`; on the trainer's block path the player is the defender
     AND the actor. A body that derived it would be right on one wall and
     wrong on the other — `tapFoeHero`'s inversion (v3.48).

     IT DOES NOT DRAIN. `openPrompt` is the caller's, because what happens
     after the sheet differs: the attacker's path goes on to a reaction
     window where nothing is totalled, and the block path has to hold the
     wall open until the answer lands. See `_wallPending` in `index.html`. */
  const defendsTriggers = (s, defSeat, wall, gearWall) => {
    let n = {...s};
    /* CLASH IS A "WHEN THIS DEFENDS" TRIGGER TOO, and it fires here for
       the same reason the others do: this is the moment the wall is
       FINAL. Before the prompts, because a clash creates a token and
       moves a defender's value, and a sheet opened first would resolve
       against a board the clash has not yet changed.

       BOTH KINDS OF DEFENDER, hand and gear — Stonewall Impasse is
       EQUIPMENT, and it is one of the four records v3.90 found that
       neither board could reach. */
    n = resolveClash(n, defSeat, [...(wall || []), ...(gearWall || [])]);
    let queued = 0;
    /* THE DECLARED EQUIPMENT IS A SECOND ARGUMENT, NOT A WIDER `wall`
       (v3.90). The comment above pins `wall` as "the declared
       NON-EQUIPMENT cards; phantasm reads no other kind", and that is a
       CONTRACT — widening it to serve a new reader would change what
       phantasm looks at, silently, for the sake of a card phantasm has
       nothing to do with.

       FOUR POOL RECORDS PRINT "when this defends" ON GEAR — the two
       Unity pieces (answered at the wall by their own reader),
       Stonewall Impasse and Washed Up Wave — and until now NEITHER
       board reached any of them: judge's wall is built from the hand
       alone and the trainer's site filters gear out. A trigger with no
       caller looks exactly like a trigger that works (v3.50). */
    for(const dc of [...(wall || []), ...(gearWall || [])]){
      const dfx = fxParse(dc);
      /* "WHEN THIS ATTACKS OR DEFENDS, IF …" (v4.97) — the defend half,
         gated by the closed vocabulary above and run at the DEFENDER's seat,
         borrowed and handed straight back (v4.62): inside a link the actor
         is the attacker, and a borrowed seat left behind corrupts every
         rule after it in the same resolution. */
      for(const ce of (dfx.conds || [])){
        if(!ce || !ce.alsoDef) continue;
        if(!defendsCondMet(n, defSeat, ce.cond)){
          n = L(n, `${dc.name} defends — condition not met (${DEFENDS_WHY[ce.cond] || ce.cond}).`);
          continue;
        }
        const was = n.actor;
        n = runOps({...n, actor: defSeat}, [ce.op], dc.name);
        n = {...n, actor: was};
      }
      /* THE UNGATED "when this defends, …" PAYLOAD (P8, `fx.onDef`): On the Horizon's look, at the defender's
         seat, borrowed and handed back as above. */
      if((dfx.onDef || []).length){
        const was = n.actor;
        n = runOps({...n, actor: defSeat}, dfx.onDef, dc.name);
        n = {...n, actor: was};
      }
      /* A MODAL OPTIONAL COST (v3.90) — Washed Up Wave. Its sibling
         Jittery Bones prints the identical cost on the `attacks`
         trigger; one reader, two sites, exactly as `optCost` keeps. */
      if(dfx.millCost && dfx.millCost.trigger === "defends"){
        n.promptQ = [...(n.promptQ||[]), millCostSpec(dfx.millCost, dc, defSeat)];
        queued++;
      }
      /* AND THE PAY-COST FAMILY (v4.53) — Brothers in Arms, "when this
         defends, you may pay {r}. If you do, it gets +2{d}", live in
         Kayo's and Gravy Bones' lists at three pitches and scanned by
         `index.html` ALONE since it was built. At the TABLE the sheet
         was never shown and the card blocked for its printed 3 with a
         printed line of play that did not exist there — v3.01's shape,
         and v4.52 recorded it rather than half-building it.

         IT IS NOT `offerPayCost`'s SHAPE and that is why it waited:
         that body scans the GEAR and the ARENA for a WATCHER, and a
         declared defender is in neither — it is a card in the wall,
         which this function already receives. So the scan is here,
         beside the two `defends` families that were already in it.

         THE `defBuff` PAYLOAD RIDES AS `defUid`, because `runOps`
         only LOGS one (`defBuffOf`'s header) and the number has to
         reach what the card is WORTH at the wall, which is
         `defendValue`'s `defMod` (v3.89, v3.90). */
      if(dfx.payCost && dfx.payCost.trigger === "defends"){
        n.promptQ = [...(n.promptQ||[]),
          Object.assign(payCostSpec(dfx.payCost, dc, defSeat), {defUid: dc.uid})];
        queued++;
      }
      const oc = dfx.optCost;
      if(!oc || oc.trigger !== "defends") continue;
      /* CORRUPTED CROWN (v6.40, staged): "you may banish a card from your
         hand. If you do, this gets +1{d}."
         (1) A DECLARED DEFENDER IS NOT IN THE HAND. The table keeps the
         wall's cards in the hand zone until the link closes, so a pick
         that MOVES a card out of that zone must not offer them — paying
         the cost with a card that is also blocking is two uses of one
         card. WHICH cards those are is the caller's answer (`wall`), as
         it is for everything else in this body. A reveal moves nothing
         and keeps its pool.
         (2) "THIS GETS +1{d}" IS THE DEFENDING PIECE'S, so the payload
         rides as `defUid` exactly as the pay-cost family's does: `runOps`
         only logs a `defBuff`, and the number has to reach `defMod`. */
      const _held = (oc.kind !== "reveal" && oc.zone === "hand") ? (wall || []).map(c => c && c.uid).filter(u => u != null) : [];
      n.promptQ = [...(n.promptQ||[]), Object.assign(optCostSpec(oc, dc, defSeat, false),
        _held.length ? {filter: {...(oc.filter || {}), ...(oc.filter && oc.filter.notSelf ? {notUid: dc.uid} : {}), notUids: _held}} : {},
        defBuffOf(oc.ops) ? {defUid: dc.uid} : {})];
      queued++;
    }
    return {game: n, queued};
  };

  const afterDefenders = (s, wall, gearWall) => {
    let n = {...s};
    const d = n._declared;
    delete n._declared;
    /* WHO IS DEFENDING IS THE CALLER'S ANSWER, not this file's — the same
       split `linkPumps`/`linkPayload` already keep. The trainer holds its
       declarations as `{k:"def"}` entries on `stack`; judge.js holds them
       on the defending side's `blockH`. Reading either shape from here
       would be a second description of a wall, and reading only ONE of
       them is how phantasm came to work on one board and silently do
       nothing on the other. `wall` is the declared NON-EQUIPMENT cards;
       phantasm reads no other kind. */
    const card = d ? d.card : (n.pend && n.pend.card);
    if(!card) return n;
    /* "WHEN THIS DEFENDS, …" FIRES HERE, ON BOTH BOARDS (v3.33).

       This is the moment the wall is FINAL and both boards already reach
       it — which is the whole reason the trigger lives here rather than at
       the declaration toggle, where a defender can still be withdrawn.
       The wall is the CALLER's answer, exactly as phantasm's is.

       IT IS ADDRESSED TO THE DEFENDER, not the actor. Inside a link the
       actor is the ATTACKER (judge sets it from `link.by`, and the
       trainer's block path keeps seat 0 for the swing), so billing
       `actorOf(n)` here would offer the attacking hero a choice printed on
       their opponent's blocker — the self/foe pairing `selfPayOr` and
       `payOr` already keep apart. */
    /* THE DEFENDER'S TRIGGERS RESOLVE BEFORE THE POP (v5.10). Phantasm
       ("when this is defended by …") and every "when this defends" fire on
       ONE event, the wall becoming final, and this function used to handle
       the pop and RETURN — so the defender's triggers never ran. Clash of
       Might, Clash of Agility, Clash of Vigor and Brothers in Arms are
       6-power non-Illusionist attack action cards: each IS a popper, so
       each lost its own trigger every time it popped one. Found by
       measuring `simultaneous-trigger-order`: 12 pops in 630 ladder games,
       3 with a defend trigger that silently never resolved.

       FIRST, WITH THE ATTACK STILL ON THE CHAIN. CR 4.1.8a's order is
       unobservable here in either direction for every defend trigger the
       pool prints: the pop reads only the declared wall, which none of them
       changes, and none of them reads the attack except clash — "clash
       with the ATTACKING hero" — which needs no ruling about a hero whose
       attack has already gone if it resolves while the attack is there.
       Their sheets drain at whichever exit this function takes. */
    const _dt = defendsTriggers(n, 1 - actorOf(n), wall, gearWall);
    n = _dt.game;
    /* PHANTASM: a defender destroys this attack outright ("popping" it).
       Because the card is destroyed its go again never resolves and the
       action point is not refunded, so the pend is torn down here rather
       than resolved — which is also what upstream's own keyword
       definition says ("the attack is destroyed and the combat chain
       closes").

       WHICH defender is `parser.phantasmPops`'s answer and nothing
       else's (v4.31). It used to be an inline `(c.power||0) >= 6` here,
       which asked for the six and dropped the two printed restrictions
       beside it — see that function's header for both sources and the
       measurement. A keyword read at its one fire site is the shape this
       file keeps finding wrong; the reader is one body, and the drills
       drive it. */
    /* LOSES AND CAN'T GAIN PHANTASM (v6.47, Passing Mirage, Dream Weavers): this is the
       one site phantasm acts at, so striking it here strikes the printed keyword (loses) and
       any granted one (can't gain) alike. `pend.loseKw` is the link's, built at declaration. */
    const _lost = ((n.pend && n.pend.loseKw) || []).indexOf("phantasm") >= 0;
    /* HAS, NOT NAMES (J58, v8.06): `printedKw`, never `hasKw` — Passing Mirage, swung through Iris
       of Reality, only NAMES the keyword ("loses and can't gain phantasm") and was popped for it.
       CR 8.3.13 (verbatim): "Phantasm is a triggered-static ability that means \"Whenever this is
       defended by a non-Illusionist attack action card with 6 or more {p}, destroy this.\"" — an
       ability the attack HAS.
       Measured over the pool: the readers differ on Ash, Dream Weavers, Passing Mirage and Silent
       Stilettos, each a reference, none an owner. */
    if(printedKw(card,"phantasm") && !_lost){
      /* A DEFENDER'S POWER, AS IT DEFENDS (v6.47): Herald of Triumph's "attack action cards get
         -1{p} while defending this" (`fx.defAtkPow` on the attack) and Herald of Victoria's
         grant on the defending seat (`atkBuff` entries marked `def`). Power is never below 0. */
      const _dAdj = c => {
        if(!isAtkActionCard(c)) return c;
        const own = fxParse(card).defAtkPow || 0;
        const vic = (foe(n).atkBuff || []).filter(b => b && b.def && qualMatches(b.q, c, {})).reduce((a, b) => a + b.amt, 0);
        return (own + vic) ? {...c, power: Math.max(0, (+c.power || 0) + own + vic)} : c;
      };
      const popper = (wall || []).map(_dAdj).find(c => phantasmPops(c));
      if(popper){
        n.pend = null; n.stack = [];
        actMut(n).ap = act(n).ap - 1;
        n = L(n, `${popper.name} has ${popper.power} power — ${card.name} is popped by phantasm and destroyed. No go again, no refund.`);
        /* A PHANTASM CARD MAY PAY OFF ON BEING POPPED, and the trigger is
           `fxParse`'s to read (v3.58). This used to be an inline regex
           over the card's raw text — a second reader for a printed
           clause, which is the cached-card-fact shape v3.22 deletes. It
           fired correctly and the clause still reported UNREAD, so
           Phantasmal Haze sat at `part` with a mechanic that works. */
        const dOps = fxParse(card).onDestroy || [];
        if(dOps.length) n = runOps(n, dOps, card.name);
        /* AND A WATCHER MAY PAY OFF ON SOMEBODY ELSE BEING POPPED (v4.52).
           This is one of the two events Silent Stilettos names — "an
           attack action card you control is destroyed by phantasm" — and
           it is the LIVE half: every pool record a pop can destroy is an
           `Illusionist Action - Attack` and Enigma decks four of them.

           THE PRINTED RESTRICTION IS TESTED, NOT ASSUMED. `isAtkActionCard`
           is true for all four of those records, so it changes no answer
           today and is right the day a permanent or a weapon carries
           phantasm — v4.31 is the version that found this very block
           asking for a card's power and dropping both of the keyword's
           own printed restrictions, so a fire site here reasoning "it can
           only be an attack action card anyway" is the shape that cost.

           THE POPPED CARD'S OWN TRIGGER FIRES FIRST, above. Two triggers
           answer one event and CR 4.1.8a gives the order to the
           controller, which this project does not model (a stated
           approximation); the resolving card's own printed line going
           first is `sweepArena`'s rule — specific reader, then the
           generic watcher (v3.17).

           THE ACTOR IS THE ATTACK'S CONTROLLER, which is what "you
           control" asks: judge enters `afterDefenders` with
           `actor: attackingPlayer` and the trainer is inside the
           attacker's own resolution, so `offerPayCost`'s scan of `act(n)`
           is the right seat on both boards without either being asked. */
        if(isAtkActionCard(card)) n = offerPayCost(n, "allyDiesOrPhantasm");
        n._fizzled = true;
        return openPrompt(winCheck(n));
      }
    }
    /* DRAIN ONLY IF THIS FIRED. A blanket `openPrompt` here opens
       whatever else happened to be waiting in the queue, mid-combat, and
       a live sheet stops the game for both seats — three drills stalled
       at the damage step on cards that print no defends trigger at all.
       A prompt is drained by whoever queued it. */
    if(_dt.queued) n = openPrompt(n);
    return n;
  };

  /* ============================================================
     THE LINK RESOLVES, IN THREE PIECES (v2.77)

     `resolveStack` was one body, and two thirds of it was card semantics
     wrapped around one third that was the trainer's turn structure. That
     is exactly the knot that kept the table from ever resolving a card:
     judge.js holds its defenders on `blockG`/`blockH` and routes damage
     by CR 1.4.5 attack-target, so it could not call a body that reads the
     trainer's `stack` and always hits the hero.

     So the semantics come out as two shared pieces and each caller keeps
     its own middle:

       linkPumps    everything that changes the attack's TOTAL before the
                    wall — reaction pumps on the stack, and the late ops
                    that can only be known once defenders exist
       (the caller) the wall, and where the damage lands
       linkPayload  everything the link DOES once the damage is dealt —
                    its ops, its on-hit clauses, the weapon counters, the
                    hero's extra swing, crush, the soul, the chain entry
                    and the attack's action point

     `resolveStack` is now those three composed, with the trainer's own
     wall in the middle, and its behaviour is unchanged — the drills that
     cover Kayo, Dorinthea, arcane, frostbite and the pay-toll all drive
     it and all still pass. What is NOT allowed is for judge.js to grow a
     second copy of either piece; there is a drill for that.

     Historic note: this body was `() => setG(s=>{…})` in `Battle` and its
     React wrapper was peeled off in v2.62, leaving a pure s => s'.
     ============================================================ */

  /* ---- AN ATTACK REACTION RESOLVES ONTO THE OPEN LINK (v3.11) --------

     `linkPumps` has always read `{k:"rx"}` layers off the stack, and until
     now **only the trainer ever pushed one.** At the table an attack
     reaction was played legally, left the hand, cost its resources — and
     its pump went to `buffNext`, so it landed on the player's NEXT attack
     instead of the one it was printed to pump. The feed said so, in as
     many words: *"+3 power queued for your next attack."*

     That is sev-2, the category the player TRUSTS: nothing failed, nothing
     refused, and the number on screen was simply wrong. **14 pool cards
     across four heroes**, eight of them Dorinthea's — her whole reaction
     game.

     THE HAND-BLOCKER COUNT IS THE CALLER'S ANSWER, exactly as
     `equipDefenders` is for `linkPumps` below. Reprise asks "did they
     block with a card from hand this chain link", and the trainer files
     declared defenders as `{k:"def"}` layers on the stack while judge.js
     holds them on `blockH`. A body that reads one of those representations
     is a body the other board cannot call — which is how phantasm came to
     be inert at the table for three versions (v3.00).

     Returns `{game, pump, why}`. `why` is a refusal the CALLER logs, so a
     printed target restriction reads the same on both boards: "target
     sword attack" cannot be played onto a dagger at all, and that is a
     legality rather than a modifier. */
  /* WHAT HAPPENS WHERE A COUNTER LANDS (v3.66) — ONE BODY, because it has
     TWO call sites: `runOps`'s `ctrPut` when a single candidate needs no
     choice, and `applyAnswer` when a sheet was opened. Written twice they
     drift, and what they carry is Sharpen's whole second sentence.

       `wipeEnd`  the KEYWORD's reminder text — "remove all +1{p} counters
                  FROM IT at end of turn". Stamped on the piece rather
                  than derived, because the SWORD's own text says nothing
                  about it: `idleCounterWipes` asks the PIECE's printed
                  line and so structurally cannot answer for this.
       `then`     "if IT has N or more +1{p} counters, …" — "it" is the
                  sharpened sword, not the resolving card (v2.33, v3.47),
                  and it is counted AFTER the counter lands, which is what
                  makes the red printing's "1 or more" satisfiable at all. */
  const ctrLanded = (nn, t, st, srcName) => {
    let g2 = nn;
    if(st.wipeEnd){
      const mark = e => (e && e.uid === t.uid) ? Object.assign({}, e, {_powEnd: true}) : e;
      actMut(g2).gear  = (act(g2).gear  || []).map(mark);
      actMut(g2).board = (act(g2).board || []).map(mark);
      g2 = L(g2, `${t.name} keeps its +1{p} counters only until the end of the turn.`);
    }
    if(st.then){
      const have = ((act(g2).counters || {})[t.uid] || {}).pow || 0;
      if(have >= st.then.min) g2 = runOps(g2, st.then.ops, srcName || t.name);
      else g2 = L(g2, `${t.name} has ${have} +1{p} counter${have === 1 ? "" : "s"} — ${st.then.min} were needed.`);
    }
    return g2;
  };

  /* ONE BODY FOR THE SHIFT (v3.89), because it lands from two places —
     the direct path when there is a single defender, and `applyAnswer`
     when a sheet was opened. Written twice they drift, which is the rule
     `faceUpArsenal` and `ctrStamp` each carry a comment about. */
  /* `until` IS READ OFF THE PRINTED WORDS (v3.87, v3.94). Shred prints
     "this combat chain" and Stonewall Impasse's clash payoff prints
     "until end of turn" — a turn-scoped bonus filed as chain-scoped is
     weaker than printed the moment a second chain opens the same turn,
     and a chain-scoped one filed as turn-scoped is stronger. Defaulted to
     the chain, which is what every caller before v3.94 meant. */
  const applyDefMod = (s, seat, card, d, src, until) => {
    let n = {...s};
    const sides = n.sides.slice();
    const sd = sides[seat] || {};
    sides[seat] = Object.assign({}, sd,
      /* THE FIELD IS OPT-IN (v3.58's rule): `until` is written only for a
         window that is NOT the default, so an entry keeps the exact shape
         it had before v3.94 and the drills that `deepEqual` it stay
         meaningful. Absent means "this combat chain", which is what every
         caller before v3.94 meant. */
      {defMod: [...(sd.defMod || []), until && until !== "chain"
        ? {uid: card.uid, d, until} : {uid: card.uid, d}]});
    n = Object.assign({}, n, {sides});
    /* THE LINE DOES NOT SAY THE NAME TWICE (v4.53). Shred and Washed Up
       Wave name a DIFFERENT card as the source, so the prefix is the
       whole point there; Brothers in Arms and Rally the Coast Guard raise
       THEMSELVES, and "Brothers in Arms: Brothers in Arms defends for 2
       more" reads like a bug in the log. In a training sim the feed is
       the lesson (v3.60), so the prefix is dropped where it is the same
       card — never the name, which is what the reader is following. */
    const same = !src || String(src).indexOf(String(card.name)) === 0;
    return L(n, (same ? "" : `${src}: `)
              + `${card.name} defends for ${Math.abs(d)} ${d < 0 ? "less" : "more"}`
              + (until === "turn" ? " until end of turn." : " for the rest of this combat chain."));
  };

  const attackRx = (s, c, o) => {
    o = o || {};
    const fx = fxParse(c);
    const pend = s.pend;
    if(!pend || !pend.card) return {game: s, pump: 0, why: c.name + " has no attack to react to."};
    /* A PRINTED TARGET RESTRICTION IS A LEGALITY, NOT A MODIFIER. */
    /* THE QUALIFIER ATOMS THAT ARE NOT PRINTED FIELDS (v3.63). `pumped`
       is a fact about the LINK, so it rides in as an opt the way `from`
       and `boosted` do — an absent one answers NO, which leaves the
       reaction with no legal target rather than a free grant. */
    const qo = {pumped: pendPumped(s), atk: true};
    /* `rxNoTargetWhy` IS THE ONE READER (v4.88), and every door asks it
       BEFORE the card moves; answered here too, because `reduce` is fed by
       JSON off a wire (v2.04) and a crafted play reaches this body. */
    { const why = rxNoTargetWhy(s, c, o.defenders);
      if(why) return {game: s, pump: 0, why: why + "."}; }
    let n = {...s};
    /* A MODAL REACTION: THE BOARD PICKS THE MODE (v3.12). "Choose 1;" was
       being SUMMED — Pummel granted +8 where it prints +4 — and the fix
       is not a prompt: the printed target restrictions are disjoint, so at
       most one mode can ever be legal against what is actually swinging.

       ONLY A MODE WHOSE RESTRICTION WE CAN READ IS SELECTABLE. `attackQual`
       reads the words between "target" and "attack", which covers "target
       dagger attack" and not "target attack action card WITH STEALTH" — so
       the second mode of both pool cards parses no qualifier at all.
       Treating an unreadable restriction as "matches anything" would let
       Pummel pump a card it cannot legally target, which is the direction
       that steals games. Refusing leaves it visibly weaker than printed
       instead, the same call v2.04 made for unpayable costs. */
    /* A MODAL ABILITY (P5d): the mode found here is the card's base ability for the rest of its resolution
       (test/rxtarget.test.js). Modes are not declared as the layer is put on the stack: `modes-read-from-the-target`
       in tools/approx.js.
       CR 1.7.5 (verbatim): "A modal ability is a choice of modes, where each mode is a base ability the source could
       have. A modal ability typically contains the phrase "choose [X] [CONDITIONS?]; [MODES]" where X is a cardinal
       number or a description of the number of modes to choose, CONDITIONS (if any) specifies one or more conditions
       for selecting modes, and MODES is a list of modes that can be selected."
       CR 1.7.5d (verbatim): "Once the modes of a modal ability have been selected, those modes determine the base
       abilities of the source for rules and effects. If no modes for the source have been selected it is considered to
       not have any of those modes as base abilities." */
    let mode = null;
    if(fx.modes && fx.modes.length){
      /* never null past the reader above, which asks the same `find` */
      mode = fx.modes.find(md => md.q && qualMatches(md.q, pend.card, qo)) || null;
      n = L(n, `${c.name}: ${mode.label}.`);
    }
    const eff = mode ? Object.assign({}, fx, {self: mode.self, ops: mode.ops}) : fx;
    /* WHICH PRINTED CONDITIONS ACTUALLY FIRED — the half that needs the
       board. The arithmetic is `parser.rxPump`, which knows that a gated
       bonus may REPLACE the printed one rather than stack with it. */
    const fired = [];
    /* ONE PAYLOAD CAN BE SEVERAL OPS UNDER ONE GATE — Stroke of Foresight's
       reprise draws, then puts a card back (v4.82) — and each op is its own
       `fx.conds` entry. The gate is ONE event, so it is announced once; the
       feed printed "Reprise — 1 card from hand met the attack." twice the
       first time a two-op payload was read. `fired` still records every
       entry, because `rxPump` counts entries rather than gates. */
    const said = new Set(), once = (cond, fn) => { if(!said.has(cond)){ said.add(cond); fn(); } };
    (fx.conds || []).forEach(({cond, op}) => {
      /* ONE LIST, TWO READERS (v3.89) — `execute` skips exactly these and
         this is where they are answered. A condition in the list with no
         branch here is a gate that is skipped and then never run. */
      if(RX_CONDS.indexOf(cond) < 0) return;
      if(cond === "reprise"){
        const fromHand = o.handBlockers || 0;
        if(!fromHand){ once(cond, () => { n = L(n, `${c.name}: reprise needs a card from hand to have met the attack — none did.`); }); return; }
        fired.push(cond);
        once(cond, () => { n = L(n, `Reprise — ${fromHand} card${fromHand > 1 ? "s" : ""} from hand met the attack.`); });
        if(op[0] !== "self") n = runOps(n, [op], c.name);
        return;
      }
      if(cond === "charged"){
        if(!(act(n).hist.charged > 0)){ once(cond, () => { n = L(n, `${c.name}: no charge to the soul this turn.`); }); return; }
        fired.push(cond);
        once(cond, () => { n = L(n, `${c.name}: charged this turn — the bonus is live.`); });
        if(op[0] !== "self") n = runOps(n, [op], c.name);
      }
      /* "IF IT IS DEFENDED BY AN ATTACK ACTION CARD" (v3.91) — Agile
         Engagement. WHICH CARDS DEFEND is the caller's answer (v3.11,
         v3.24, v3.27) and this route was given a COUNT until v3.89 gave
         it the cards; the condition itself is Boltyn's, one route over
         (v3.74), so nothing new was invented.

         A CALLER THAT SAYS NOTHING ANSWERS NO — weaker than printed and
         visible, which is the safe direction. */
      if(cond === "defAtkAction"){
        const hit = (o.defenders || []).some(x => isAtkActionCard(x));
        if(!hit){ once(cond, () => { n = L(n, `${c.name}: no attack action card is defending — no bonus.`); }); return; }
        fired.push(cond);
        once(cond, () => { n = L(n, `${c.name}: an attack action card defends — the bonus is live.`); });
        if(op[0] !== "self") n = runOps(n, [op], c.name);
      }
    });
    const {pump, replaced} = rxPump(eff, fired);
    if(replaced && eff.self) n = L(n, `${c.name}: that bonus REPLACES the printed +${eff.self} — it doesn't stack with it.`);
    /* THE GRANTED ABILITY BELONGS TO THE ATTACK, NOT TO THE REACTION. A
       reaction never hits anything itself, so "target dagger attack gets
       +3{p} and \"When this hits a hero, mark them\"" stamps its rider onto
       the OPEN LINK — where `linkPayload` fires the link's on-hit clauses
       once damage is dealt. Scar Tissue and Spike with Bloodrot print it
       plainly; Pummel and Two Sides print it inside a mode. */
    const rider = mode ? mode.riderOnHit : (fx.onHit && fx.onHit.length ? fx.onHit : null);
    /* AND THE RIDER MAY CARRY ITS OWN, NARROWER RESTRICTION (v4.11).
       Arakni's Agents print "Target Assassin attack gets +3{p}. If IT has
       stealth, it gets <ability>" — the head restricts the target and the
       second sentence restricts it further, so `fx.onHitQ` is `gaQ`'s
       twin one grant over and `qualMatches` is the same matcher.

       WITHOUT THE GATE THE ABILITY IS GRANTED TO EVERY LEGAL TARGET,
       which is a printed RESTRICTION dropped (v2.30's arrow buff on a
       sword) and the direction the fairness sweep exists to catch. */
    const riderOK = !fx.onHitQ || (n.pend && qualMatches(fx.onHitQ, n.pend.card, qo));
    if(rider && rider.length && n.pend && riderOK){
      n.pend = {...n.pend, onHit: [...(n.pend.onHit || []), ...rider], hitSrc: addHitSrc(n.pend.hitSrc, c.name)};
      n = L(n, `${c.name}: ${n.pend.card.name} gains an extra effect if it hits.`);
    } else if(rider && rider.length && n.pend && !riderOK){
      n = L(n, `${c.name}: ${n.pend.card.name} is not ${P.qualLabel(fx.onHitQ)} — the extra effect does not apply.`);
    }
    /* THE HERO-GATED HALF TOO. `onHitHero` is a separate list because an
       ally is an attack-target and "hits a HERO" is not "hits" (v3.45),
       and the same restriction governs it. */
    const riderH = fx.onHitHero && fx.onHitHero.length ? fx.onHitHero : null;
    if(riderH && n.pend && riderOK){
      n.pend = {...n.pend, onHitHero: [...(n.pend.onHitHero || []), ...riderH], hitSrc: addHitSrc(n.pend.hitSrc, c.name)};
      n = L(n, `${c.name}: ${n.pend.card.name} gains an extra effect if it hits a hero.`);
    }
    /* `fx.ga` on an attack reaction is the TARGET's go again unless the
       card PRINTS the keyword for itself (v5.12) — the same discriminator
       `execute` asks for the card's own, so the two cannot both claim one
       printed go again. No pool attack reaction prints its own; the census
       in `test/rxgaowner.test.js` fails the day one does, and a synthetic
       drives this half. */
    if(fx.ga && n.pend && (fx.gaQ || !printedKw(c, "go again"))){
      if(qualMatches(fx.gaQ, n.pend.card, qo)){
        n.pend = {...n.pend, ga: true};
        n = L(n, `${c.name}: ${n.pend.card.name} goes again.`);
      } else {
        const want = P.qualLabel(fx.gaQ);
        n = L(n, `${c.name} grants go again to ${want} — ${n.pend.card.name} isn't one.`);
      }
    }
    /* A "YOUR NEXT ATTACK" OP RUNS AS ITSELF (v5.20) — a grant that waits on
       the side for a LATER attack, never a pump on this one (`rxPump`). */
    n = runOps(n, eff.ops || [], c.name);
    /* ---- A DEFENDER SHRUNK FOR THE REST OF THE CHAIN (v3.89) --------
       Shred: "Target card defending an ASSASSIN attack gets -2{d} this
       combat chain."

       WHICH CARDS DEFEND IS THE CALLER'S ANSWER (v3.11, v3.24, v3.27).
       The two boards hold their declared defenders differently, and a
       body that reads either representation is a body the other board
       cannot call — which is exactly how phantasm came to be inert at the
       table for three versions (v3.00). A caller that says nothing offers
       no target and the card refuses: weaker than printed and visible.

       (The field names are deliberately not written out here: the guard
       in `reactions.test.js` scans this body's RAW SOURCE, comments
       included, so prose naming them reads as a lookup. Reword the prose
       rather than weakening the scan — the same discipline
       `html-balance.test.js`'s pre-neutralize list follows.)

       THE GATE IS ABOUT THE ATTACK, not the defender — `pend.card` must
       be the kind of swing the line names, read through the one matcher.

       THE DEBUFF IS HELD ON THE DEFENDING SIDE, because that is where
       `defendValue` already looks for everything else about a card's
       worth (v3.78) and it is keyed by uid because the card is TARGETED.

       WITH ONE LEGAL TARGET IT JUST HAPPENS (v3.55): a sheet offering a
       single forced choice is a tap that teaches nothing. With two or
       more it opens a real `pick` — caller-supplied candidates, nothing
       moves (`to` omitted), and `defStamp` is DATA the answer applies,
       exactly as `untapStamp` is (v3.47) and for the same reason: this
       module runs no effects, so returning it as ops would hand it to
       `runOps`, which would apply it to the source. */
    if(fx.defDebuff){
      const wall = (o.defenders || []).filter(Boolean);
      const dSeat = 1 - actorOf(n);
      /* THE TWO NO-TARGET CASES ARE REFUSED ABOVE (v5.21) — a non-matching
         attack and an empty wall — by `rxNoTargetWhy`, before the card has
         left the hand. They used to be log lines here, after it had. */
      if(wall.length === 1){
        n = applyDefMod(n, dSeat, wall[0], -fx.defDebuff.amt, c.name);
      } else {
        n.promptQ = [...(n.promptQ||[]), {tag: "pick", src: c.name, side: actorOf(n),
          cards: wall, min: 1, max: 1,
          defStamp: {amt: fx.defDebuff.amt, seat: dSeat},
          title: `Shrink a defender by ${fx.defDebuff.amt}`,
          hint: "It defends for that much less for the rest of this combat chain."}];
      }
    }
    /* THE WITNESS HEARS THE PUMP (R9, P12): the reaction's "+N{p}" is not a `runOps` op (the layer carries it to the
       link, judge.js), so the tap is called here, around the push, as the op the clause parses to. Listens only. */
    const _rxOp = ["self", pump];
    if(tap && pump) tap(c.name, _rxOp, "pre", n);
    if(pump) hear({k:"pump", rx:true, by:actorOf(n), src:c.name, n:pump});
    n.stack = [...(n.stack || []), {k: "rx", label: `${c.name} — +${pump}`, pump}];
    if(tap && pump) tap(c.name, _rxOp, "post", n);
    return {game: n, pump, why: null};
  };

  /* PIECE ONE — the total, before anything is subtracted from it.
     `equipDefenders` is a COUNT the caller supplies, because how a seat
     holds its declared defenders is the caller's business: the trainer
     files them as layers on the stack, judge.js as uid lists on the side. */
  /* CHOKESLAM'S RESTRICTION (v3.30). "Attack action cards they control
     can't gain {p}" — a CAP at the card's printed power, never a
     subtraction: something that made the attack weaker must not be undone
     by a rule that only forbids GAINING. It reads the card being resolved
     rather than the actor's whole hand, because the restriction names
     attack action cards and a weapon swing is not one. */
  const capNoPump = (n, card, total) => {
    if(!card || !isAtkActionCard(card)) return total;
    /* A RESTRICTION IS A FLAG, NOT A SUM — `nextTurnDebuff` adds amounts
       and `noPump` carries none, so asking it here would be a condition
       that is always true. Ask whether one is live instead. */
    if(!P.nextTurnHas(act(n), "noPump")) return total;
    return Math.min(total, card.power || 0);
  };

  /* ---- AN ALLY THAT DIES DOES WHAT IT PRINTS (v3.46) ----------------
     Oysten, Heart of Gold: "When this dies, create a Gold token." One
     pool record prints a death trigger, it is in a real deck, and it only
     became reachable when allies started attacking (v3.44) and being
     attacked (v3.45).

     THE TRIGGER BELONGS TO THE ALLY'S CONTROLLER, NOT TO WHOEVER KILLED
     IT. Inside a combat link the actor is the ATTACKER, so running these
     ops as they stand would hand Oysten's Gold token to the player who
     just shot it down. The seat is borrowed for the payload and restored
     afterwards — the same inversion `arcTaken` documents on the deferred
     soak path (v3.28), where the answer is given by the side being hit.

     Pure, and it takes the side as an argument rather than reading a
     phase: `game.js` owns the zone move and reports the corpse, this owns
     what the card SAYS, and the caller knows whose ally it was. */
  /* A WATCHER MAY BE WAITING ON THE DEATH TOO (v4.52), and it is asked
     BEFORE the corpse's own early return: Silent Stilettos watches for an
     ally dying and does not care what that ally prints, so a scan placed
     below the `onDeath` guard would only ever see allies that happen to
     carry a death trigger of their own.

     "ATTACKING" IS THE CALLER'S ANSWER, NEVER DEFAULTED (v3.69). The card
     says "an ATTACKING ally you control dies", and an ally that dies
     while being attacked is a different event — this function's one live
     caller is handed `link.target`, the ally the attack was aimed AT, so
     it answers false and no offer is made. That is weaker than printed
     and visible; defaulting the other way pays out on every ally death in
     the game, which is the direction that steals games.

     SO THIS HALF IS LATENT, AND THAT IS MEASURED RATHER THAN ASSUMED:
     nothing in the pinned pool can kill an attacking ally, and Silent
     Stilettos is the pool's ONLY record printing the phrase. The route is
     complete and the EVENT is unreachable, which is a fact about the pool
     rather than a gap here — so it is drilled with a synthetic (v3.73).

     THE SEAT IS THE ALLY'S CONTROLLER for the offer exactly as it is for
     the payload: inside a combat link the actor is the ATTACKER, and the
     watcher belongs to the player who lost the ally (v3.46). */
  const allyDeath = (s, card, side, attacking) => {
    const prev = s.actor;
    let n = s;
    if(attacking){
      const borrowed = offerPayCost({...n, actor: side}, "allyDiesOrPhantasm");
      n = {...borrowed, actor: prev};
    }
    const fx = fxParse(card);
    if(!card || !(fx.onDeath || []).length) return {game: n, fired: false};
    n = runOps({...n, actor: side}, fx.onDeath, card.name);
    return {game: {...n, actor: prev}, fired: true};
  };

  /* SPEND A QUALIFIED NEXT-GO-AGAIN, and only on a play that MATCHES.
     One taker, because two branches of `execute` reach it — an attack
     settles on the chain and a non-attack settles at the action point —
     and Mage Master Boots grants it to a NON-attack, so a taker in the
     attack branch alone would have built half the rule. A grant that does
     not match is NOT spent: it waits for the card it names (v2.30).

     ENTRIES ARE `{q, rider}` (v3.42), not a bare qualifier — the same
     shape `buffQ` uses for the same reason: a granted ability can ride
     with the go again (Avast Ye!) and has to travel with the ENTRY that
     matched, not the card that handed it over. The caller reads
     `.rider.onHit` off the return; a grant with no rider returns one with
     `rider: null`, same as it always did for the takers that only checked
     truthiness. */
  /* A BARE QUALIFIER IS THE RETIRED SHAPE, AND IT MATCHES NOTHING (v3.43).
     v3.42 changed these entries from a bare qualifier to `{q, rider}` and
     did not carry over the guard v3.31 wrote for the same move one shape
     earlier. On a stale entry `x.q` is `undefined`, and `qualMatches`
     answers TRUE for an absent qualifier by design ("unqualified buffs hit
     everything") — so a pre-v3.42 entry off a wire or a replay granted go
     again to ANY card, and spent itself doing it. That is the exact
     direction that steals games, on the most valuable keyword in the game
     to get wrong.

     It REFUSES rather than throwing, for `qualMatches`'s own reason:
     `reduce` is fed by JSON off a wire and one stale grant must cost a
     keyword, never a session. */
  /* SPEND A QUALIFIED DEFENDER-CAP GRANT (v3.64) — same shape and same
     rule as `takeGaNext` directly below: a grant whose qualifier does not
     match the attack being declared is NOT spent, it waits. Taken at
     DECLARATION, because that is when the wall is about to be built and
     `pend` is what both boards ask for the cap. */
  const takeDefCap = (n, card, ctx) => {
    const q = act(n).defCapNext || [];
    /* AN ENTRY WITH NO `q` MATCHES NOTHING (v3.98) — and this taker was
       missing that guard, which `takeGaNext` has had since v3.43 and
       whose note this function's own header cites as "same shape and same
       rule". It copied the shape and not the guard, which is v3.43's
       lesson verbatim: **a guard belongs to the SHAPE, not to the version
       that wrote it.**

       `qualMatches` answers TRUE for an ABSENT qualifier BY DESIGN, and
       that is right for the three grants that may legitimately be
       unqualified (`buffQ`, `atkBuff`, `costOff` — an unqualified "your
       next attack gets +3" really does hit everything). It is wrong for
       the three that are qualified BY CONSTRUCTION: every card that
       writes one names a card type, so an entry with no `q` is a stale
       one off a wire or a replay, and honouring it caps EVERY attack's
       wall rather than the one the line names. */
    const i = q.findIndex(x => x && x.q && qualMatches(x.q, card, ctx));
    if(i < 0) return null;
    actMut(n).defCapNext = q.slice(0, i).concat(q.slice(i + 1));
    return q[i];
  };

  const takeGaNext = (n, card, ctx) => {
    const q = act(n).gaNextQ || [];
    const i = q.findIndex(x => x && x.q && qualMatches(x.q, card, ctx));
    if(i < 0) return null;
    actMut(n).gaNextQ = q.slice(0, i).concat(q.slice(i + 1));
    return q[i];
  };

  /* SPEND A QUALIFIED NEXT-INSTANT GRANT, and only on a play that
     MATCHES (v3.37). `playsAsInstant` READS the same list to decide
     whether the window is open; this is the one place that consumes it,
     because the reader is asked on every dim and every legality check
     and a grant burned by looking at your hand is not a grant.

     SPENT WHATEVER WINDOW IT WAS PLAYED IN. The card names "your NEXT
     Wizard non-attack action card this turn" — that card was your next
     one whether or not you exercised the instant-speed permission, and
     the amp rider is printed about the same card. Holding the grant back
     for a later card would be strictly stronger than printed.

     A grant that does not match is NOT spent: it waits (v2.30). */
  const takeInstantNext = (n, card, ctx) => {
    const q = act(n).instantNextQ || [];
    /* THE ENTRY IS `{q, amp}` (v3.98) — the qualifier is what MATCHES and
       the amp is what the grant PAYS, kept apart the way `buffQ`'s
       `{amt, q, rider}` and `gaNextQ`'s `{q, rider}` always have been. A
       stale entry with no `q` matches NOTHING rather than everything,
       which is v3.43's rule: `qualMatches` answers TRUE for an ABSENT
       qualifier by design, so an entry that must always carry one needs
       its guard here, not in the matcher. */
    const i = q.findIndex(x => x && x.q && qualMatches(x.q, card, ctx));
    if(i < 0) return null;
    actMut(n).instantNextQ = q.slice(0, i).concat(q.slice(i + 1));
    return q[i];
  };

  /* IS THIS PLAY A BOOST? (v3.31) One reader, because two sites ask it and
     the answer decides a rule in both: the declaration pays the cost, and
     a "your next attack YOU BOOST this turn" buff only lands on a play
     that actually paid it. `printedKw` is the predicate — a card that
     merely MENTIONS boost is not offered it (v2.84). */
  /* BOOST (P5g2): the cost is paid only with a card on top of the deck; a paid boost is the play `isBoostPlay` names.
     CR 8.3.9 (verbatim): "Boost is an optional additional-cost play-static ability that means "As an additional cost
     to play this, you may banish the top card of your deck. If you do, if it's a Mechanologist card, this gets go
     again.""
     CR 8.3.9a (verbatim): "If a player pays the additional cost to play a card with boost, the player is considered
     to have boosted and the played card is considered to have been boosted, even if the banished card is not a
     Mechanologist card."
     CR 8.3.9b (verbatim): "A player cannot boost if they cannot pay the additional cost of banishing the top card of
     their deck." */
  const isBoostPlay = (n, card) =>
    !!(n._doBoost && printedKw(card, "boost") && act(n).deck.length);

  const linkPumps = (s, info) => {
    let n = {...s};
    /* ONE READER (v4.03) — the layers still waiting AND the ones judge has
       already resolved onto the link. Summing only the survivors dropped
       every attack-reaction pump at the table. */
    const pumps = rxPumpTotal(n);
    /* ---- THE STANDING ATTACK GRANTS (v3.87) --------------------------
       "Your attacks with stealth get +1{p} this turn." — a CONTINUOUS
       effect on the attack's power, not a bonus handed over at
       declaration, so it is read HERE and nowhere else.

       IT HAS TO BE HERE, and Night's Embrace is why: it is an ATTACK
       REACTION, so the grant does not exist yet when the attack is
       declared. Read only at declaration, the card cannot pump the swing
       it was played on — which is the whole of what it does.

       AND ONLY HERE, or the grant is counted twice for an attack declared
       while it was already standing: `VALUE-DOUBLED` on the fairness
       sweep's own terms.

       THE PLAY CONTEXT IS THE LINK'S (v3.31): `from`, `boosted` and "this
       is an attack" are facts about the PLAY that no reader of the card
       can recover, so they travel on `pend` from the declaration.

       IT IS NEVER SPENT — every matching attack inside the window gets it
       (v3.30's debuff/restriction split, one grant over), which is why
       nothing is written back to the side. */
    const gave = (info && info.gave) || null;   /* the caller's list, when a finished game is being counted (`EAR`) */
    const _sq = Object.assign({atk: true}, n.pend._qCtx || {});
    const _sb = (act(n).atkBuff||[]).filter(b => qualMatches(b.q, n.pend.card, _sq));
    const stand = _sb.reduce((a, b) => a + b.amt, 0);
    if(stand) n = L(n, `${n.pend.card.name} carries ${stand > 0 ? "+" : ""}${stand}{p} from a standing grant.`);
    /* ARAKNI'S STEALTH-AT-A-MARKED-HERO, READ CONTINUOUSLY (CR 6.2.3c/d,
       quoted at `execute`'s declaration site): whether the hero being
       attacked is marked is asked NOW, at the damage step, so a mark placed
       or cleared during the reaction step counts. The rider ("When this
       hits, this gets go again") joins `onHit` with it. */
    let smNow = 0;
    if((n.pend._sm || 0) > 0 && foe(n).marked){
      smNow = n.pend._sm;
      n.pend = {...n.pend, onHit: [...(n.pend.onHit || []), ["ga"]], hitSrc: addHitSrc(n.pend.hitSrc, n.pend.card.name)};
      n = L(n, `${n.pend.card.name} strikes from stealth at a marked hero — +${smNow} power, and go again if it lands.`);
    }
    /* THE PROXY FOLLOWS ITS SOURCE (CR 1.4.3a, 1.4.3d, v8.20). A weapon or aura swing is an attack-proxy, and CR 1.4.3d
       (verbatim): "If an effect applies to an attack-source and modifies its properties, the modified properties of the
       object are inherited by the attack-proxy." So a +1{p} counter put on the source AFTER the declaration (Astral
       Etchings at instant speed onto an attacking Spectral Shield) reaches the attack: the counters now, less those
       `pend.ctr0` already struck into `pend.total` at the declaration. A source no longer in the arena lends nothing more. */
    let srcCtr = 0;
    const _uid = n.pend.card.uid, _here = sd => [...(sd.gear || []), ...(sd.board || [])].some(e => e && (e.uid === _uid || (e.card && e.card.uid === _uid)));
    if((n.pend.from === "weapon" || n.pend.from === "aura") && _here(act(n))){
      srcCtr = ((act(n).counters || {})[n.pend.card.uid] || {}).pow || 0;
      srcCtr -= n.pend.ctr0 || 0;
      if(srcCtr) n = L(n, `${n.pend.card.name} carries ${srcCtr > 0 ? "+" : ""}${srcCtr}{p} more in counters since it swung.`);
    }
    /* A STANDING GRANT CAN BE NEGATIVE (v6.47, Herald of Victoria's -1{p}); power floors at 0. */
    const _raw = n.pend.total + pumps + stand + smNow + srcCtr;
    let total = capNoPump(n, n.pend.card, Math.max(0, _raw));
    if(gave){ _sb.forEach(b => gift(gave, b.amt, {e:b})); gift(gave, smNow, {src:act(n).name}); gift(gave, srcCtr, {ctr:_uid});
      gift(gave, Math.max(0, _raw) - _raw, {floor:true}); gift(gave, total - Math.max(0, _raw), {curse:"noPump"}); }
    /* RULING (Fender Bender): +1 per separate equipment the opponent defended
       with — only knowable once defenders are declared, so it lands here. */
    for(const op of (n.pend.lateOps||[])){
      const eq = (info && info.equipDefenders) || 0;
      if(op[0]==="perEquipDef"){
        total += op[1]*eq; gift(gave, op[1]*eq, {own:true});
        n = L(n, `${n.pend.card.name}: ${eq} equipment defending — +${op[1]*eq} power.`);
      }
      /* PIERCING IS THE FLAT TWIN (v4.20): +N if an equipment is
         defending AT ALL, where Fender Bender's is +N for EACH. The
         printed parenthetical says "if this is defended by an
         equipment", so the count is a yes/no here and multiplying by it
         would be a different card. */
      else if(op[0]==="piercing" && eq > 0){
        total += op[1]; gift(gave, op[1], {pierce:true});
        n = L(n, `${n.pend.card.name} pierces the iron — +${op[1]} power.`);
      }
      else if(op[0]==="piercing")
        n = L(n, `${n.pend.card.name} has piercing, but no equipment is defending.`);
    }
    /* ---- THE STRUCK POWER IS RECORDED HERE (v3.71) --------------------
       "If this has {p} greater than its base" is a question about the
       attack's POWER, and this is the moment that number is settled — CR
       7.5 has not happened yet, nothing has been blocked, and `capNoPump`
       has had its say. `linkPayload` receives the DAMAGE DEALT instead, so
       every reader over there was comparing a post-wall number against a
       printed base: Short Shrift, Wee Wrecking Ball and Walk in My Shoes
       were pumped to 6 over a base of 4, met a wall of 3, and were told
       they were "not pumped above base".

       WEAKER THAN PRINTED, so the one-sided fairness sweep is blind to it,
       and all three read `tier: full` — the clause was consumed and then
       asked the wrong number.

       A TRACE BELONGS WHERE THE FACT BECOMES TRUE (v3.62), and it goes on
       `pend` rather than into the info object for the reason v3.24 gives:
       an argument threaded through two call sites is an argument one of
       them will drop, silently and with a passing drill. */
    /* `_struck` IS THE POWER BEFORE THE CARD'S OWN LATE BONUS, stamped
       here rather than after the loop below: `condOnHit`'s `pumped` gate
       asks "was this attack pumped", and a +1 that only fires BECAUSE it
       was pumped must not be the evidence that it was. */
    n.pend = {...n.pend, _struck: total};
    /* ---- THE LATE CONDITIONS (moved here at v3.71) --------------------
       Three printed shapes, and every one of them is a question about the
       attack's POWER that could not be asked at declaration:

         pumped      "if this has {p} greater than its base"   — settled by
                     the line above, once reactions and caps have had their say
         defLt2any   "defended by fewer than 2 CARDS"          — equipment counted
         defLt2      "…fewer than 2 NON-EQUIPMENT cards"       — a different set,
                     and the pool prints both

       The two defender counts are the CALLER's answer, like the wall
       itself: how a seat holds its declarations is each board's business
       and not the card's. A caller that says nothing gets 0, which reads
       as "nothing defended" — the generous direction, so both callers are
       drilled for passing them. */
    const defCount = (info && info.defenders) || 0;
    const handBlk  = (info && info.handBlockers) || 0;
    /* ---- BOLTYN'S CLAUSE 1 (v3.74) ----------------------------------
       "If you've charged this turn, your attacks get +1{p} while defended
        by an attack action card."

       TWO GATES, ANSWERED IN TWO PLACES. "You've charged this turn" is his
       own turn history; "defended by an attack action card" is a fact
       about the WALL, so it belongs here with the other late conditions
       and NOT at declaration, where no defender exists yet.

       WHICH CARDS DEFEND IS THE CALLER'S ANSWER (v3.11, v3.24, v3.27) —
       the trainer holds defenders as `{k:"def"}` stack layers and judge on
       `blockH`/`blockG`, and a body that reads either is a body the other
       cannot call. A caller that says nothing answers NO: weaker than
       printed and visible, which is the safe direction.

       THE MAGNITUDE IS THE HERO'S, read off his printed line by
       `build.js`. `bAct` is the acting seat's build, never `built` — a
       passive read as seat 0's fires for the wrong hero the moment seat 1
       acts (v2.41). */
    const _bd = bAct(n).chargedDefBuff || 0;
    if(_bd && (act(n).hist.charged||0) > 0 && info && info.defAtkAction){
      total += _bd; gift(gave, _bd, {src:act(n).name});
      n = L(n, `${act(n).name}: charged this turn, and an attack action card defends — ${n.pend.card.name} gets +${_bd} power.`);
    }
    (n.pend.lateConds||[]).forEach(({cond,op})=>{
      const pump = (why) => {
        if(op[0]==="ga"){ n.pend={...n.pend, ga:true}; n = L(n, `${n.pend.card.name}: ${why} — go again!`); }
        else if(op[0]==="self"){ total += op[1]; gift(gave, op[1], {own:true}); n = L(n, `${n.pend.card.name}: ${why} — +${op[1]} power.`); }
        else n = runOps(n,[op],n.pend.card.name);
      };
      if(cond==="defLt2any"){
        if(defCount >= 2){ n = L(n, `${n.pend.card.name}: two defenders met it — no bonus.`); return; }
        pump("fewer than 2 defenders"); return;
      }
      /* A CONDITIONAL EFFECT (P5d2): "if this has {p} greater than its base, [EFFECT]" — the condition is asked as
         the link resolves and the effect is generated only when it is met. Driven in test/latecond.test.js.
         CR 1.8.4 (verbatim): "A conditional effect is an effect that is dependent on a condition to be met. A
            conditional effect is typically written in the format "(If / During) [CONDITION], [EFFECT]," where
            CONDITION is the condition that must be met for the EFFECT to be generated/applied. If EFFECT is a list of
            two or more effects, each effect is a conditional effect with the same condition." */
      if(cond==="pumped"){
        const base = attackBase(n);
        /* THE STRUCK POWER, and it is the number this function just
           computed — never the damage dealt, which is what the old site
           compared against a printed base: an attack pumped from 4 to 6
           and met by a wall of 3 was told it was "not pumped above base". */
        if(total <= base){ n = L(n, `${n.pend.card.name}: not pumped above its base ${base} — no bonus.`); return; }
        pump("pumped above base"); return;
      }
      /* ---- QUICKSTRIKE: "IF THIS HAS GO AGAIN" (v3.99) ---------------
         A static gate on the ATTACK, which is what puts it beside
         `pumped` rather than in `execute`'s main condition loop: there
         the local `ga` is still being assembled — the waiting `gaNext`
         grant is not taken until ~300 lines later — so the question would
         be answered against a half-built answer. By the time `pend` is
         built, `pend.ga` is final, and it is the field the chain link
         actually resolves on. */
      if(cond==="hasGa"){
        if(!n.pend.ga){ n = L(n, `${n.pend.card.name}: no go again — no bonus.`); return; }
        pump("it goes again"); return;
      }
      /* ---- RUPTURE: "PLAYED AS CHAIN LINK N OR HIGHER" (v3.99) --------
         THE ATTACK'S OWN LINK IS NOT ON THE CHAIN YET. `linkPayload`
         pushes it (one site, shared by both boards) and `linkPumps` runs
         BEFORE that — so this attack is link `chain.length + 1`, and a
         fixture that cannot tell `>= N` from `>= N-1` has tested neither
         (v3.92). Lava Burst prints 4, so the discriminating states are
         exactly 3 prior links (this is link 4 — the bonus applies) and
         exactly 2 (this is link 3 — it does not).

         THE THRESHOLD IS READ, never known here: it travels in the
         condition's name, so a Rupture card printing a different number
         is read correctly rather than assumed to be 4. */
      { const cm = /^chainLinkGe(\d+)$/.exec(cond);
        if(cm){
          const need = +cm[1], link = (n.chain||[]).length + 1;
          if(link < need){ n = L(n, `${n.pend.card.name}: chain link ${link}, needs ${need} — no bonus.`); return; }
          pump(`chain link ${link}`); return;
        } }
      if(cond==="defLt2"){ // a real count now that both seats block from hand
        if(handBlk >= 2){ n = L(n, `${n.pend.card.name}: two non-equipment cards met it — the bonus is denied.`); return; }
        pump("defended by fewer than 2 non-equipment cards");
      }
    });
    return {game:n, total, pumps};
  };

  /* PIECE TWO — THE PAYLOAD. Everything the link DOES once the damage
     has landed, and not one line about where the damage went: the wall,
     the attack-target and how a seat holds its declared defenders are all
     the caller's, which is why they arrive as three numbers.

       total          what was actually dealt (CR 7.5.5 — a hit is damage
                      DEALT, so `total > 0` is what every on-hit clause,
                      the weapon counters and the hero's extra swing all
                      gate on)
       heroHit        whether that damage reached a HERO (CR 1.4.5)

     THE DEFENDER COUNTS MOVED TO `linkPumps` AT v3.71, with the late
     conditions that were the only thing reading them. They are questions
     about the attack's POWER, and power is settled before the wall — see
     the comment on the loop over there.

     It does not clear `pend` and does not say what phase follows. Both
     callers do that themselves, because that is the half this split
     exists to keep apart. */
  /* ---- "THE DAGGER HAS HIT", WHEREVER THE HIT CAME FROM (v4.38) -----

     A hit on a HERO by a named permanent fires two things that do not
     care HOW it hit, and until now both lived inline in `linkPayload`,
     where the only thing that can hit is the resolving card.

     DANGER DIGITS PRINTS A HIT THAT IS NOT ONE. "Target dagger you
     control … deals 1 damage to the defending hero. If damage is dealt
     this way, THE DAGGER HAS HIT." — a fiction whose entire purpose is
     to fire hit-triggers on a card that never attacked. So the body is
     shared rather than copied: two descriptions of what a dagger hitting
     a hero means is where the drift starts (the no-mirror rule inside a
     single file, v3.20's `optCostSpec`).

     IT TAKES THE UID EXPLICITLY, because the offer below asks whether the
     watcher is the piece that hit and the jabbed dagger is not `pend.card`
     — a body that reached for the resolving card would be right on one
     route and silently wrong on the other (v3.48's `tapFoeHero`). */
  /* ---- A HIT WEARS THE MARK OFF (R1, v5.25) ------------------------
     RULING (user, 2026-10-14): "Marks wear off when the hero is hit by an
     opponent's attack or an effect but otherwise sticks around — I'd say
     even if a hero transforms the mark will stay on!" And on the effect
     half: "the effect would specifically need to remove a mark." No pool
     record prints one (a census drill pins that), so the attack hit is the
     whole of it. CR 7.5.5: only damage actually DEALT is a hit, so the
     callers ask this only after the hit is settled, and a hit on an ally
     never reaches it. The board AT the hit is snapshotted before this runs
     (v5.09), so "when this hits a MARKED hero" still fires, and a "mark
     them" rider resolves after it and leaves the hero marked again. */
  /* CR 9.3.2b: "A marked hero continues to be marked until they are hit by a source controlled by an
     opponent or they cease to exist." CR 9.3.3: "the marked condition of that hero is removed as part of
     the hit event. The removal of the marked condition is not a game state-process or a triggered effect." */
  const wearMark = (s) => {
    /* A COPY, NEVER THE CALLER'S OBJECT: `foeMut` replaces `sides` on the
       object it is handed, and `linkPayload`'s snapshot (`_atHit`) IS that
       object, so clearing in place erases the very mark the snapshot holds. */
    let n = {...s};
    if(!foe(n).marked) return n;
    foeMut(n).marked = false;
    return L(n, `${foe(n).name} is hit, and the mark wears off.`);
  };

  const heroHitBy = (s, card, uid) => {
    let n = s;
    /* ---- ARAKNI, TARANTULA (v3.77) --------------------------------
       "Whenever a DAGGER you own hits a HERO, they lose 1{h}."

       "LOSE {h}" IS READ AS DAMAGE HERE, which is the reading the parser
       already gives the printed phrase one rule over. THE PIECE MUST BE A
       DAGGER, read off its printed type line — she also swings nothing
       else, but a passive that fires on any weapon is wrong the moment
       she equips one. AND THE PRINTED SUBJECT IS AN OBJECT, NOT A ROUTE:
       "a dagger you own hits a hero" says nothing about HOW it hit, which
       is exactly why this body can serve the jab as well. */
    if(bAct(n).daggerDrain && /\bdagger\b/i.test((card.tt) || "")){
      const _dd = bAct(n).daggerDrain;
      /* THE REASON FIRST, THEN THE OP'S OWN LINE. `dmg` reports "1 damage"
         and says nothing about why; announcing after it reads as a second,
         separate hit. In a training sim the sequence IS the lesson. */
      n = L(n, `${card.name} bites — a dagger of ${sp(act(n))}, and ${act(n).name} is the Tarantula.`);
      n = runOps(n, [["dmg", _dd]], card.name);
    }
    /* ---- "WHEN THIS HITS A HERO, YOU MAY … DESTROY THIS AND …" (v4.37)
       `ok` is the trigger's own extra question, asked per watcher (v3.88):
       v3.93's two records are Legs pieces watching an event somewhere
       else, so theirs ask about the EVENT — this one asks whether the
       watcher is the piece that hit. Queued, never opened inline. */
    return offerPayCost(n, "selfHitHero", (px, w) => w.uid === uid);
  };

  /* ---- THE JAB ITSELF, ONE BODY (v4.38) -----------------------------
     Called directly when the printed target is forced (one candidate,
     v3.55: a sheet offering a single choice is a tap that teaches
     nothing) and from `applyAnswer` when the player picked — one body,
     because two copies of a three-sentence card is where the drift
     starts.

     THE PRINTED ORDER IS LOAD-BEARING: damage, then the fiction, then
     the destroy. Reversed, the fiction fires on a card the drawback has
     already removed and `offerPayCost` skips it (it refuses a destroyed
     piece) — so Mark of the Huntsman's own trigger, which is the whole
     point of "the dagger has hit", would never be offered.

     CR 7.5.5 FALLS OUT OF THE MEASUREMENT rather than being restated:
     `dmg` routes through `preventDamage` (v4.35), so a jab turned
     entirely aside moves no life and the printed "IF damage is dealt
     this way" is answered by the difference. */
  const jabResolve = (s, jab, ent, rawSrc) => {
    let n = s;
    const nm = ent.card.name;
    /* THE PIECE'S NAME, NOT THE POWCARD'S. `build.js` names an equipment
       ability "<piece> — ability", so the raw name reads "…is destroyed —
       Danger Digits — ability says so" — two dashes and a word the player
       never saw on a card. The trainer strips the same suffix where it
       names a piece in a refusal. */
    const src = String(rawSrc || "").replace(/ — ability$/, "");
    n = L(n, `${src}: ${nm} lashes out at ${foe(n).name} for ${jab.amt}.`);
    const before = foe(n).hp;
    n = runOps(n, [["dmg", jab.amt]], nm);
    if(before - foe(n).hp > 0){
      n = L(n, `${nm} counts as having HIT — its own on-hit abilities fire, though it never attacked.`);
      n = wearMark(n);                   /* the fiction is a hit (R1) */
      /* THE CARD'S OWN PRINTED WHEN-THIS-HITS-A-HERO PAYLOAD. Measured
         over the pool: both Daggers are Arakni's and NEITHER carries a
         bare one today — Mark of the Huntsman's is behind a destroy cost
         (v4.37) and reaches the player through `heroHitBy` below, and
         Graphene Chelicera prints an attacks-trigger, not a hit one. So
         this line is LATENT and drilled with a synthetic (v3.73); it is
         here because it is the printed reading, and a reader that
         ignores one is reading the card wrong whether or not anything
         notices today (v3.73's ally-attack rule). */
      const _oh = fxParse(ent.card).onHitHero || [];
      if(_oh.length) n = runOps(n, _oh, nm);
      n = heroHitBy(n, ent.card, ent.uid);
    } else {
      n = L(n, `Every point of it was prevented — ${nm} did not hit, so nothing fires (CR 7.5.5).`);
    }
    /* THE PRINTED DRAWBACK, AND IT LANDS. Reading the head without it
       files an unbounded repeatable jab (v4.25's rule, one card over).
       A destroyed gear piece is MARKED here and filed once the resolution
       ends (v4.79); a board permanent leaves the arena now and pays out
       what it printed on the way (v4.29). */
    if(ent.where === "gear"){
      actMut(n).gear = (act(n).gear || [])
        .map(x => x && x.uid === ent.uid ? {...x, destroyed: true} : x);
    } else {
      actMut(n).board = (act(n).board || []).filter(b => b && b.uid !== ent.uid);
      actMut(n).grave = [...gy(n.turn, ent.card), ...act(n).grave];
      n = payLeave(n, ent.card, actorOf(n));
    }
    return L(n, `${nm} is destroyed — ${src} says so.`);
  };

  /* ---- WHAT BECAME OF THE LINK (UX roadmap step 5, v6.48) ----------
     A chain entry carried the attack's TOTAL and nothing about where it
     went, so the board could not flash a link that hit apart from one the
     wall stopped or one a prevention turned aside. Three facts, three
     outcomes, read from numbers both callers already hold:
       power      the attack's power before the wall
       afterWall  what got past the wall, before prevention
       dealt      what was DEALT (CR 7.5.5: prevented damage is not dealt)
     "hit" — something was dealt; "prevented" — the wall let damage
     through and prevention took all of it; "blocked" — the wall stopped
     it all. A 0-power attack nobody blocked is none of these (null). */
  const linkOutcome = (power, afterWall, dealt) =>
    dealt > 0 ? "hit" : afterWall > 0 ? "prevented" : power > 0 ? "blocked" : null;

  const linkPayload = (s, info) => {
    let n = {...s};
    let total = info.total;
    const pumps = info.pumps || 0;
    const blkNote = info.blkNote || "";
    let rd = 0, runeMsg = "";
    /* THE LATE CONDITIONS RAN HERE UNTIL v3.71, AND THEIR PUMPS WENT
       NOWHERE. This function is handed the damage DEALT and both callers
       have already subtracted it from life by the time it is called, so a
       `+N{p}` added to `total` here moved the crush threshold and the
       on-hit gate and never once touched a hero. Four unique pool cards
       print one — Short Shrift, Wee Wrecking Ball, Walk in My Shoes and
       Azalea's own Widowmaker (+3{p} "if defended by fewer than 2 cards")
       — twelve records, every one WEAKER than printed, which is the
       direction the one-sided fairness sweep cannot see, and all reading
       `tier: full` because the clause really was consumed.

       They live in `linkPumps` now, which is the piece whose whole job is
       "what is this attack's power before the wall". The arithmetic is
       unchanged for a bonus that was already reaching life through
       nothing — `(power + N) - wall` — and it is the ONLY placement under
       which `heroHit` can be right: a swing blocked to nothing that the
       bonus lifts back over the wall has now hit, and the old ordering
       had already decided it had not. */
    const pc = n.pend.card;
    /* ---- "YOUR NEXT ATTACK" IS ONE ATTACK (v4.06) --------------------
       Brand with Cinderclaw prints "your NEXT attack this combat chain is
       Draconic" and `dracNext` was a boolean nothing ever spent — so every
       attack after it counted as Draconic, which is v3.87's standing-vs-
       single-shot split read from the other end, and STRONGER than
       printed. It compounds: `parser.dracLinks` counts Draconic links, and
       that number is Fai's discount, the `dracN` gates and Mounting
       Anger's banish bound.

       SPENT WHERE IT IS READ, so the two cannot disagree — and spent even
       when the attack was already Draconic by type, because the printed
       line names that attack either way, exactly as `buffQ` is spent by
       the card its qualifier names. Brand pushes its own link BEFORE its
       ops run, so it never takes its own grant. */
    const _dracGrant = !!act(n).dracNext;
    /* READ BOTH, SPEND ONLY THE SINGLE-SHOT (v4.19). Enflame the
       Firebrand's middle rung prints "your ATTACKS are Draconic this
       combat chain" — a standing grant, so every attack inside the window
       counts and none of them consumes it. Spending it here would be
       v3.87's split read backwards: a standing grant consumed by the
       first swing is WEAKER than printed. */
    const _dracStand = !!act(n).dracChain;
    /* `ty` and `by` (v4.94): what the attack WAS and whose it is, so a
       question about a RESOLVED link can be answered — "if you control a
       Lightning attack" reads the whole chain (`chainAtkOf`). */
    n.chain = [...n.chain, {n:pc.name, img:pc.img, dbImg:pc.dbImg, dmg:total, ga:n.pend.ga, drac:/draconic/i.test(pc.tt||"")||!!pc._drac||_dracGrant||_dracStand, kind:"atk",
                            ty:(pc.ty || []).slice(), by:(n.pend.by != null ? n.pend.by : actorOf(n)),
                            /* `out` (v6.48): what became of it — `linkOutcome`. A caller
                               that hands no `afterWall` (an older path) records none. */
                            out:(info.afterWall == null ? null
                                 : linkOutcome(info.power != null ? info.power : info.afterWall, info.afterWall, total))}];
    /* THE OPEN ATTACK IS ON THE STRIP NOW (v5.55) — `parser.dracLinksNow`
       stops adding it. The table keeps `pend` through the resolution step. */
    n.pend = {...n.pend, linked: true};
    if(_dracGrant){
      actMut(n).dracNext = false;
      n = L(n, `${pc.name} takes the Draconic grant \u2014 it is spent.`);
    }
    if(total+rd>0){ n.hitSeq = n.hitSeq+1; n.lastDmg = total+rd; }
    /* "+1 reactions" read as a count of cards; it is the POWER the reactions
       added (rxPumpTotal), so it says where the +N came from (1.0 polish audit).
       THE NUMBER IS THE DAMAGE, AND SAYS SO (v7.38, tester J31): "resolves for 0
       (+3 from reactions). Wall of 6 … stops 5" read as an attack of 0 power plus 3.
       When a pump or a wall touched it, the struck POWER is named beside the damage
       (`info.power`, `linkPumps`' total, before the wall), so the line adds up. */
    const _pwNote = info.power != null && (pumps || blkNote) ? ` — ${info.power} power${pumps?` (+${pumps} from reactions)`:""}` : "";
    n = L(n, `${pc.name} resolves for ${total} damage${_pwNote}.${blkNote}${runeMsg}`);
    n = runOps(n, n.pend.ops, pc.name);
    /* ---- WHOSE HIT WAS IT? (CR 1.4.5, v3.45) ------------------------
       `heroHit` is the CALLER's answer, exactly as the wall is: judge
       routes an attack at an ally away from the hero entirely and knows
       the target kind, and the trainer wires no ally targeting at all, so
       a guess made here would be right on one board and wrong on the
       other. Absent, it falls back to "any damage is a hero hit", which
       is the trainer's truth today and preserves it exactly.

       19 pool records print "when this hits a HERO" and 13 print a bare
       "when this hits". Driven before this gate existed, Infecting Shot
       created its Bloodrot Pox off a hit on Barnacle — an ALLY. */
    const heroHit = info.heroHit != null ? info.heroHit : (total > 0);
    const _dd0 = n._discDeferred || 0;       /* a discard the on-hit ops defer (v4.81) */
    /* ---- THE BOARD AT THE HIT (v5.09) --------------------------------
       "When this hits a MARKED hero" asks about the hero at the moment of
       the hit, and every trigger the hit sets off is answered off that
       one moment — CR 4.1.8a's order of simultaneous triggers decides
       which RESOLVES first, never which of them EXIST. The gates below
       were read after `pend.onHit` had run, so Two Sides to the Blade's
       granted "mark them" landed first and Mark of the Black Widow's
       banish fired on a hero who was unmarked when it hit: 3 of 630
       ladder games, stronger than printed, found by measuring which
       triggers fire together. A STATE gate is read here; a `way:` gate
       still waits for the ops it asks about (v3.60). */
    const _atHit = n;
    if(heroHit) n = wearMark(n);
    if(total>0) n = runOps(n, n.pend.onHit, pc.name);
    else if(n.pend.onHit.length) n = L(n, "No damage got through — on-hit effects fizzle.");
    const _oh = n.pend.onHitHero || [];
    if(_oh.length){
      if(heroHit) n = runOps(n, _oh, pc.name);
      else if(total>0) n = L(n, `${pc.name} hit an ally — its "when this hits a hero" ability does not fire.`);
      else n = L(n, "No damage got through — on-hit effects fizzle.");
    }
    /* ---- THE DELAYED ON-HIT GRANT COMES DUE (v4.41) -------------------

       "The next time an attack you control hits a hero this turn, …"

       SPENT WHERE IT IS READ, so the two cannot disagree (v4.06's rule,
       written after `dracNext` was a grant nothing ever spent). The three
       halves the printed words decide:

         a hit on a HERO      spends every grant, gated or not
         a hit on an ALLY     spends the BARE grants only — `heroOnly`
                              is the same distinction `onHitHero` keeps
                              one list up, and for the same reason
         fully blocked        spends NOTHING. CR 7.5.5: if no damage is
                              dealt it is not a hit, so "the next time"
                              has not happened yet

       IT FIRES AFTER THE ATTACK'S OWN PAYLOAD, and that is a stated
       choice rather than an accident: CR 4.1.8a gives the order of
       simultaneous triggers to the controller and this project does not
       model that, so the attack's own on-hit — the thing the hit is
       ABOUT — goes first and the waiting grant rides behind it. No pool
       pairing makes the order observable; it would take a lethal delayed
       payload meeting an on-hit that gains life.

       THE ENTRY CARRIES ITS OWN `src`, because `runOps` prints the source
       name into the feed and the card that granted this is not the card
       now swinging — without it Burn Up's 4 arcane is announced under the
       name of whatever attack happened to connect (v4.24: a reason a
       player reads is the player's line). */
    const _hn = act(n).hitNext || [];
    if(_hn.length && total > 0){
      const due  = _hn.filter(e => e && (!e.heroOnly || heroHit));
      const keep = _hn.filter(e => e && (e.heroOnly && !heroHit));
      if(due.length){
        actMut(n).hitNext = keep;
        for(const e of due) n = runOps(n, e.ops || [], e.src || pc.name);
      }
      else if(keep.length)
        n = L(n, `${pc.name} hit an ally — a waiting grant for hitting a hero still waits.`);
    }
    /* ---- "WHEN THIS HITS A HERO, YOU MAY … DESTROY THIS AND …" (v4.37)

       Mark of the Huntsman, and it is `offerPayCost`'s scan with the one
       thing that body was built to allow for: `ok` is THE TRIGGER'S OWN
       EXTRA QUESTION, asked per watcher (v3.88). v3.93's two records are
       Legs pieces watching an event somewhere else, so their `ok` asks
       about the EVENT; this one asks whether the watcher is the piece
       that hit.

       THE OFFER IS THE WHOLE POINT. Read as a plain `onHitHero` payload
       the mark landed FREE and unrefusable — a printed drawback skipped
       and a printed "you may" taken — while the card read `tier: full`,
       because the clause was consumed either way.

       IT IS QUEUED, NEVER OPENED INLINE, like every other prompt: the
       damage step has to finish resolving first and `openPrompt` drains
       at the tail of the caller. The `hits` optional cost eight lines
       down is the same site's precedent (v3.92).

       AND THE PIECE IS NOT DESTROYED HERE. The answer carries
       `destroyUid` and `applyAnswer` marks it — one description of what
       destroying a paying permanent costs, rather than a second beside
       it (v3.93). It moved into `heroHitBy` at v4.38 with the drain. */
    /* ---- THE `hits` OPTIONAL COST (v3.92) ---------------------------
       Mounting Anger and Rising Resentment: "When this HITS, you may
       banish an attack action card from your hand with cost less than the
       number of Draconic chain links you control."

       v3.53 measured this trigger as having ZERO pool cards and recorded
       the site as unwired for that reason — which was true only because
       the FILTER refused (v2.29) and `fx.optCost` was therefore never
       set. Building `dracLinks` for Fai (v3.86) discharged the refusal,
       and these two are the trigger's first customers. A trigger with no
       card is not work; a trigger whose cards were refused elsewhere is.

       IT FIRES ON A HIT OF ANY KIND, not a hero hit: the printed line
       says "when this hits" with no subject, and 13 pool records print
       that bare form (v3.45). `total > 0` is the hit.

       THE DYNAMIC BOUND IS SUPPLIED HERE, never in the parse: `fxParse`
       memoizes on `name|pitch`, so a number stored there freezes at
       whatever the chain was the first time it was read (v3.20, v3.39).
       `costLtDrac` says WHICH count; this says what it is right now. */
    if(total > 0){
      const _oc = fxParse(pc).optCost;
      if(_oc && _oc.trigger === "hits"){
        const spec = optCostSpec(_oc, pc, actorOf(n), false);
        if(spec.filter && spec.filter.costLtDrac){
          const lim = P.dracLinks(n.chain);
          spec.filter = Object.assign({}, spec.filter, {costLe: lim - 1});
          delete spec.filter.costLtDrac;
        }
        n.promptQ = [...(n.promptQ||[]), spec];
      }
    }
    /* BOTH BOARDS GET THIS, because it lives in the shared body rather
       than in either caller's damage step. `heroHit` is the caller's
       answer — see `briarEarth`. */
    n = briarEarth(n, heroHit);
    /* CHARGE'S CONDITIONALLY GRANTED on-hit abilities (see fx.condOnHit in
       parser.js) — re-checked here, at the actual trigger point, rather than
       at declaration, because "if this hits" only fires on a connected
       attack. Reuses the SAME cond names/checks as the declare-time loop in
       execute() so the two can never silently disagree about what "charged"
       means. */
    if(total>0 && n.pend.condOnHit && n.pend.condOnHit.length){
      n.pend.condOnHit.forEach(({cond,op,heroOnly})=>{
        if(heroOnly && !heroHit){
          n = L(n, `${pc.name} hit an ally — its granted "hits a hero" bonus does not fire.`); return; }
        /* `pumped` JOINED THIS VOCABULARY AT v3.71 and it is the reason
           the vocabulary is worth stating out loud: Bolt'n' Shot grants
           "when this hits, RELOAD" behind exactly that gate, and an
           unknown cond answers FALSE (v3.26) — correctly, and silently.
           The number is the STRUCK power, the same one `linkPumps`
           records, never the damage that got past the wall. */
        /* A `way:` GATE IS `thisWayMet`'s (v3.95), never a fourth branch
           here: it is the ONE evaluator for "what did this resolution
           actually do", and two copies drift into a condition that is
           read in one place and answered in the other. The trace is the
           same object the pre-run loop passes, so the two cannot disagree
           about what a `way:` name means.

           IT IS READ AFTER `pend.onHit` HAS RUN — the granted ability's
           own first op is what sets the trace, and this loop sits below
           that call for exactly that reason (v3.60's sequencing). */
        /* A DISCARD THE ON-HIT OPS DEFERRED HAS NOT HAPPENED YET (v4.81) —
           Loot the Hold's "if they do" is asked when they choose. */
        if(/^way:(discardPitch|took)/.test(cond) && (n._discDeferred || 0) > _dd0){
          const hd = attachDiscardRider(n, pc.name, actorOf(n), {conds: [{cond, op}]});
          if(hd){ n = L(hd, `${pc.name}: that waits on which card is discarded.`); return; }
        }
        const h = _atHit;                  /* the board at the hit, above */
        const met = /^way:/.test(cond)
            ? thisWayMet(cond, {disc: n._discWay, dmg: n._dmgWay, ars: n._arsWay, ally: !!n._dmgWayAlly, took: n._tookWay})
          : cond==="charged" ? (act(h).hist.charged||0)>0
          /* A LIST SINCE v4.56, AND RENAMED WITH THE SHAPE — `chargedPitch`
             was a scalar naming the one card charged, and "any number of
             times" makes it a set. Keeping the old name for a new shape is
             the same-name-different-meaning trap `KNOWN_COLLISIONS`
             polices, so the name moved with it. */
          : /^chargedPitch\d$/.test(cond) ? (h.pend.chargedWay||[])
              .some(c => c.pitch === +cond.match(/\d+/)[0])
          : cond==="marked" ? !!foe(h).marked
          : cond==="pumped" ? (h.pend._struck != null ? h.pend._struck : (h.pend.total||0)) > attackBase(h)
          /* THREE CONDITIONS REACHED HERE AND ANSWERED FALSE (v3.96).
             Measured by asking the PARSER which conds the pool actually
             puts into `condOnHit`: SEVEN, and this evaluator knew four.
             Goon Beatdown's boo, Goon Tactics' mill and Hot on Their
             Heels' mark were granted, carried onto the link, and then
             refused by a gate nobody had taught — all three reading
             `tier: full`, because the HEAD parses.

             `CONDONHIT_CONDS` is the census now, and a drill fails if the
             pool ever emits one this list does not name. That is v3.35's
             fix for `PENDING_KINDS` and v3.91's for the attack-reaction
             condition list, applied to
             the second, smaller copy of a condition vocabulary. */
          : /^auras\d+$/.test(cond) ? (act(h).board||[]).filter(b=>b.kind==="aura").length >= +cond.slice(5)
          : /^drac\d+$/.test(cond) ? P.dracLinks(h.chain) >= +cond.slice(4)
          /* FUSED IS A DECLARATION-TIME FACT — how the card was PLAYED,
             which no board state can answer at the hit. It rides on `pend`
             for `chargedPitches`'s reason, and a link built without it
             answers FALSE: weaker than printed and visible (v3.24). */
          : cond==="fused" ? !!h.pend.fused
          /* v4.21 — Static Shock's "Lightning Flow - When this hits a
             hero, IF YOU'VE PLAYED A LIGHTNING CARD THIS TURN, deal 1
             arcane damage to them." The keyword prefix used to eat the
             whole gate AND the trigger, so the arcane fired on PLAY,
             unconditionally. `hist.playTy` is the class-aware turn
             history v3.38 built, and the main condition loop has answered
             `playedCls:` from it since — this is the second, smaller copy
             of that vocabulary being told (v3.96). */
          : /^playedCls:/.test(cond) ? ((act(h).hist.playTy||[])
              .some(ty => (ty||[]).indexOf(cond.replace(/^playedCls:/, "")) >= 0))
          : false;
        if(met) n = runOps(n, [op], pc.name);
        /* AND THE REFUSAL NAMES THE RIGHT CONDITION. The `else` here read
           "needed a differently-coloured charge" for EVERY cond it does not
           know — so an unknown gate reported itself as a charge problem on
           a card with no charge in it, which is the feed lying about a rule
           (v2.83's category, one board over). Its own phrase list then
           drifted from the main loop's twice (v5.08), so it asks `condWhy`,
           the one body, and reads like the main loop's line. */
        else n = L(n, `${pc.name}: the granted on-hit bonus — condition not met (${condWhy(h, cond, h.pend.chargedWay, true)}).`);
      });
    }
    /* CR 6.6.5b: "An event-based triggered effect only triggers if an event that meets the triggered condition
       occurs. If the event is modified before it occurs and no longer meets the triggered condition, the effect
       does not trigger." A hit prevented to 0 is no hit (CR 7.5.5), so the on-hit triggers here ask `total>0`;
       driven in test/jab.test.js (a fully prevented jab). */
    if(n.pend.runeOnHit && total>0){ const many = n.pend.runeOnHit; n = mkRune(n, many); n = runesMade(n, many);
      n = L(n, `${pc.name} connects — ${many>1?`${many} Runechants are`:"a Runechant is"} forged (now ${runeCount(act(n))}), poised for ${sp(act(n))} next swing.`); }
    /* ---- A WEAPON THAT HITS EARNS ITS COUNTERS -----------------------
       "The second time this hits each turn, put a +1{p} counter on it."

       The per-turn hit tally lives on `hist`, keyed by the piece's uid,
       for one reason: CR 4.4.4 already clears `hist` at the turn
       boundary, so "each turn" needs no reset site of its own. Put on
       `counters` beside the rust it would then never be cleared, and the
       blade would reach its second hit once and count every swing after
       that as a second one.

       The counters themselves DO live on `counters[uid].pow`, because
       they persist across turns by ruling — see the end-phase wipe in
       `endTurn`, which is the only thing that removes them. */
    if(total>0 && n.pend.from==="weapon"){
      const hits = ((act(n).hist.wpnHits||{})[pc.uid]||0) + 1;
      actMut(n).hist = {...act(n).hist, wpnHits:{...(act(n).hist.wpnHits||{}), [pc.uid]:hits}};
      const hc = fxParse(pc).hitCounter;
      if(hc && hits === hc.nth){
        const cur = act(n).counters[pc.uid]||{};
        const now = (cur.pow||0) + hc.amt;
        actMut(n).counters = {...act(n).counters, [pc.uid]:{...cur, pow:now}}; hear({k:"ctr", uid:pc.uid, by:actorOf(n), src:pc.name, n:hc.amt});
        n = L(n, `${pc.name} connects again — a +${hc.amt}{p} counter is forged onto it (now +${now}{p}, and it keeps them while it keeps hitting).`);
      }
    }
    /* CR 5.2.3: "If an effect allows an ability to be activated additional times, that activated ability may
       be activated to exceed its LIMIT by the specified amount of times." CR 5.2.3c: "If an effect allows a
       source to attack additional times or a set number of times, it refers to activating an ability on the
       source with the attack ability." Driven in test/dorinthea.test.js. */
    /* ---- A WEAPON THAT HITS MAY SWING AGAIN (Dorinthea) --------------
       "Once per turn Effect - When a weapon you control hits, you may
       attack an additional time with that weapon this turn."

       CR 7.5.5 defines a hit as damage actually DEALT, so `total>0` is
       the whole test: an attack prevented or blocked down to nothing
       never hit, and refreshes nothing.

       The permission is exactly ONE thing — the weapon's own "Once per
       Turn" limit is lifted for one more activation. `weaponUsed[uid]`
       IS that limit in this trainer, so the ability is modelled by
       clearing that one key and nothing else: the extra swing then walks
       the ordinary tryPlay path and pays the printed {r} and an action
       point like any other activation (RULING, user 2026-08-09). Handing
       it a free action point here would make the hero strictly stronger
       than printed, which is the direction that steals games.

       "That weapon" is literal — only the piece that hit is untapped.

       The latch rides on `hist`, which CR 4.4.4 clears at the turn
       boundary, so "Once per turn" needs no separate bookkeeping. It is
       spent by TRIGGERING rather than by being used, so a second hit in
       the same turn does not refresh again — which is exactly why the
       Dawnblade is printed to reward its SECOND hit each turn and not
       its third. */
    /* ---- ARAKNI, TARANTULA (v3.77) ---------------------------------
       "Whenever a DAGGER you own hits a HERO, they lose 1{h}."

       An Agent's own static, and the first thing the transformation
       actually pays out: Mark of the Huntsman x2 is in her gear and is a
       real swinging Dagger, so the event exists on the board she plays
       with. Without a readable Agent static, becoming one was a net
       DOWNGRADE — she lost her stealth passive and gained an ability
       nothing reads.

       "LOSE {h}" IS READ AS DAMAGE HERE, which is the reading the parser
       already gives the printed phrase one rule over ("they lose N{h}" ->
       `dmg`). The CR distinguishes life loss from damage; nothing in this
       pool does yet, and inventing a second model for one Agent would be
       two descriptions of one rule. `runOps`' `dmg` subtracts from the
       DEFENDER and stands in front of no prevention, which is what a life
       loss wants anyway.

       THE PIECE MUST BE A DAGGER, read off its printed type line — she
       also swings nothing else, but a passive that fires on any weapon is
       a passive that is wrong the moment she equips one.

       AND THE PRINTED SUBJECT IS AN OBJECT, NOT A ROUTE. The first draft
       gated on `from === "weapon"` too, and that is a restriction the
       card does not print: "a dagger you own hits a hero" says nothing
       about HOW it hit. `pc` is the resolving card on every route, so the
       type test is well defined for all of them and is the only thing the
       line actually restricts. Measured before dropping it — the pool
       prints exactly two Dagger records and both are Weapons, so nothing
       moves today; a Dagger-typed ally or attack card would have been
       silently refused, which is v3.65's ally-attack route one card over.

       `total > 0` CAME OFF WITH IT, AND THAT ONE WAS DEAD. Both callers
       derive `heroHit` as a conjunction that already includes it (the
       trainer `total > 0`, judge `total > 0 && not an ally`), so the
       extra test could never fire on its own — a second description of
       CR 7.5.5 sitting beside the one that governs. Sabotage found it, as
       it found v3.67's identical `off > 0`: dead RULES code is worse than
       dead code elsewhere, because it reads as a rule somebody can reach. */
    /* v4.38 MOVED THE BODY UP, unchanged, so Danger Digits' printed
       "the dagger has hit" fires the same two things this does. */
    if(heroHit) n = heroHitBy(n, pc, pc.uid);
    /* ---- REFRACTION BOLTERS (v3.93) ---------------------------------
       "When a weapon attack you control HITS, you may destroy this. If
        you do, the attack gets go again."

       THE WATCHER IS A LEGS PIECE, not the swinging weapon, so the scan
       is over gear AND the arena — one body with Magmatic Carapace's and
       Beaten Trackers' (`offerPayCost`).

       "A WEAPON ATTACK YOU CONTROL" IS THE ROUTE, not the card: `from`
       is what `execute` decided when it picked its branch, and the two
       sites either side of this one already ask the same question the
       same way.

       AND THE OFFER CANNOT BE ANSWERED BEFORE THE LAYER SETTLES. A
       prompt is drained by `openPrompt` at the tail of the caller, and
       both callers null `pend` first — so the grant arrives after the
       action point has been spent five lines below. See `settleLateGa`:
       CR 5.3.5 makes go again a GAIN of one action point, so the point
       IS the grant, and the link is marked so the chain display agrees
       with what happened. */
    /* ---- A MANDATORY WATCHER ON SOMEBODY ELSE'S HIT (v4.25) --------
       "When a Mechanologist attack action card you control hits a hero,
        destroy this and deal 4 damage to them."      — BOOM GRENADE ×3

       `offerPayCost`'s scan one trigger over, and mandatory rather than
       an offer — so it runs rather than queueing a sheet. Both zones for
       that function's reason (v3.33): the pool's only printing is an
       ITEM on the board, and a Chest or Legs piece printing the same
       shape would be missed by a board-only scan.

       "YOU CONTROL" IS SATISFIED BY CONSTRUCTION. The scan is over
       `act(n)`, and inside a combat link the actor is the ATTACKER — so
       the opponent's own Boom Grenade is correctly not looking at your
       swing, which is what the printed words say.

       THE ROUTE IS THE QUALIFIER'S JOB, not a second test. `aac` asks
       `isAtkActionCard`, and a weapon carries no Action on its type line
       while an ally carries neither — so a weapon swing and an ally's
       activated attack are excluded by the printed restriction itself
       rather than by a `from` check this clause never asks for (v3.77).

       THE DESTROY IS FIRST, IN PRINTED ORDER, and it is what stops the
       item dealing its damage on every hit for the rest of the game. */
    if(total>0){
      const watchers = [...(act(n).gear || []), ...((act(n).board || []).map(b => b && b.card))]
        .filter(P.abilitiesLive)
        .map(w => ({w, hw: fxParse(w).hitWatch}))
        .filter(({w, hw}) => hw && !w.destroyed
                          && (!hw.heroOnly || heroHit)
                          && P.qualMatches(hw.q, pc, {}));
      for(const {w, hw} of watchers){
        if(hw.selfDestroy){
          const ent = (act(n).board || []).find(b => b && b.uid === w.uid);
          if(ent){
            actMut(n).board = act(n).board.filter(x => x !== ent);
            actMut(n).grave = [...gy(n.turn, ent.card), ...act(n).grave];
            n = payLeave(n, ent.card, actorOf(n));
          } else {
            /* A GEAR PIECE IS MARKED HERE, NOT SPLICED (v3.54): a wall
               declared as INDICES into `gear` renumbers underneath a
               removal, and this fires in the DAMAGE step with the wall
               still declared. It is FILED once the link has resolved and
               the wall is released — `fileDestroyedGear`, at the tail of
               `strike` and `resolveStack` (v4.79). */
            actMut(n).gear = (act(n).gear || []).map(x =>
              x && x.uid === w.uid ? {...x, destroyed: true} : x);
          }
        }
        /* THE LINE NAMES THE EVENT, NOT ONLY THE DESTROY (v3.81, v4.03).
           `tools/selfplay.js` counts how often a route fires by matching
           the feed, and a watcher that prints nothing unless it also
           destroys itself reports ZERO for the half that does not — a
           counter aimed at the wrong words is indistinguishable from a
           route nothing reaches. The destroy is a RIDER on the sentence. */
        n = L(n, `${w.name} goes off — ${pc.name} connected` +
                 (hw.selfDestroy ? ", so it is destroyed." : "."));
        n = runOps(n, hw.ops, w.name);
      }
    }
    if(total>0 && n.pend.from==="weapon")
      n = offerPayCost(n, "weaponHit", null, {lateGa: true});
    if(total>0 && n.pend.from==="weapon" && bAct(n).weaponRefresh && !act(n).hist.wpnAgain){
      actMut(n).hist = {...act(n).hist, wpnAgain:1};
      const wu = {...(act(n).weaponUsed||{})}; delete wu[pc.uid];
      actMut(n).weaponUsed = wu;
      n = L(n, `${pc.name} connects — ${heroAbilityName(n)} frees it for one more swing this turn.`);
    }
    /* CRUSH RUNS THE CARD'S OWN RIDER (v3.16). This site used to run
       Boulder Drop's payload — a card from hand onto their deck — for
       EVERY crush card in the pool, so Buckling Blow's -1{d} counter,
       Wee Wrecking Ball's arsenal destruction and nine others were not
       merely unbuilt but SUBSTITUTED. All twelve reported `tier: full`,
       because the parser filed the whole family behind one noop whose
       text described Boulder Drop and claimed the rest.

       The threshold is the card's own printed number, not a literal 4. */
    { const cr = fxParse(pc).crush;
      /* CRUSH PRINTS "damage to a HERO" on all 15 pool cards, and the
         reader's own anchor requires those words — so an ally hit never
         crushes, however large it is (v3.45). */
      /* CRUSH (P5g2): `total` is the damage this link dealt, not the hit.
         CR 8.4.2 (verbatim): "Crush is a label for a triggered-static ability typically written as "Crush - When this
         deals 4 or more damage, [EFFECTS].""
         CR 8.4.2a (verbatim): "The Crush ability is conditional on an event that deals damage, not just a hit-event." */
      if(cr && total >= cr.n && (!cr.heroOnly || heroHit)) n = runOps(n, cr.ops, pc.name + " — crush");
      else if(cr && total >= cr.n && cr.heroOnly && !heroHit)
        n = L(n, `${pc.name} crushed an ally — crush asks for damage to a hero.`);
      else if(hasKw(pc,"crush") && total >= 4 && !cr)
        n = L(n, `Crush lands, but ${pc.name}'s rider is not built — it needs a schedule for the opponent's next turn.`); }
    /* A CARD THAT ASCENDS MUST LEAVE WHATEVER HOLDS IT. It is in the
       graveyard for a caller that files at declaration and on the combat
       chain for one that files at the close step, and taking it out of
       only one of those puts a card in two zones — invariants.js's
       loudest error, and ours rather than a caught one. */
    if(n._soulSelf){ delete n._soulSelf;
      if(total>0){ n = liftSelf(n, pc);
        actMut(n).soul = [...act(n).soul, pc]; actMut(n).hist = P.soulPutNote(act(n).hist, [pc]);
        n = L(n, `${pc.name} ascends to the soul.`); n = soulEntered(n, [pc]); }
    }
    n.featured = {card:{name:pc.name,img:pc.img,dbImg:pc.dbImg,pitch:0}, chip:`LINK ${n.chain.length} — ${total} DMG`};
    /* ONE GO AGAIN (P5g2): `ga` is a flag, so a grant to an attack that already has it changes nothing.
       CR 8.3.5c (verbatim): "An object cannot have more than one "go again" ability. If an effect would give the "go
       again" ability to an object that already has the "go again" ability, then that part of the effect fails." */
    if(n._gaGrant){ n.pend = {...n.pend, ga:true}; delete n._gaGrant; }
    actMut(n).hist = {...act(n).hist, atk:act(n).hist.atk+1};
    /* GO AGAIN ON THE ACTIVE LINK (P5g2): the attack's point is spent and the go again's gained here, in one sum,
       before the Resolution Step's window opens.
       CR 8.3.5 (verbatim): "Go again is a special resolution ability that means "Gain 1 action point.""
       CR 8.3.5b (verbatim): "If go again is an ability of an attack on the active chain link, the controlling player
       gains 1 action point at the beginning of the Resolution Step of combat." */
    actMut(n).ap = n.pend.ga ? act(n).ap : act(n).ap-1;
    if(n.pend.ga) n = L(n, `${gaSourceName(n.pend.card)}: go again — action point kept.`);
    return {game:n, total};
  };

  const resolveStack = (s) => {
    /* THE ONLY THING THIS BODY NEEDS TO KNOW IS WHETHER THERE IS A LINK
       (v2.77). It used to ask `mode!=="stack"` as well — the trainer's
       name for "the attack is declared and awaiting resolution" — which
       is a statement about the trainer's board, not about the card. The
       trainer's own wrapper asks the same question one line above the
       call, so nothing changes for it; what changes is that a caller
       driving `phase`/`step` is no longer refused by a vocabulary it does
       not speak. */
    if(!s.pend) return s;
    let n = {...s};
    const defLs = n.stack.filter(l=>l.k==="def");
    /* THE DEFENDER COUNTS ARE READ BEFORE THE WALL IS SPENT, and handed to
       `linkPumps` (v3.71): the late conditions ask about the attack's
       POWER, which is settled before anything is subtracted. Counting them
       from the DECLARATIONS rather than from the loop below is also the
       more faithful reading — a card is declared as a defender whether or
       not the loop later finds it. */
    /* A defence reaction the defender PLAYED is a defending card too
       (v5.21), counted by the one reader judge's `strike` asks. Latent on
       this board — the trainer's defender here is the vanilla dummy, which
       plays none — and stated so a seat that does is counted right. */
    const _rxd = P.rxDefenders(foe(n));
    const _pre = linkPumps(n, {equipDefenders: defLs.filter(l=>l.gi!=null).length,
                               defenders: defLs.length + _rxd.all,
                               handBlockers: defLs.filter(l=>l.gi==null).length + _rxd.all,
                               /* WHICH CARDS defend is this board's answer
                                  (v3.74) — the trainer holds them as stack
                                  layers pointing into the defender's hand. */
                               defAtkAction: defLs.some(l => l.gi == null
                                 && isAtkActionCard((foe(n).hand||[]).find(x=>x.uid===l.uid)))});
    n = _pre.game;
    const pumps = _pre.pumps;
    let total = _pre.total;
    let blkNote = "";
    /* non-equipment defenders are what dominate, reprise and "defended by
       fewer than 2" all actually care about — count them for real */
    let handBlockers = 0;
    if(defLs.length){
      /* CR: every defender's printed defence sums, and the total reduces the
         attack once — so report each card's real defence, not a running
         remainder that makes the last blocker look weaker than it is. */
      const parts = [];
      let wall = 0;
      /* HOW MANY CARDS FROM HAND ARE DEFENDING, counted BEFORE the loop.
         CR 7.0.5e: "If two or more cards are put onto a chain link as
         defending cards in the same event, they are considered to defend
         together."
         "Unity — when this defends together with a card from hand" is a
         fact about the whole wall, and a piece read mid-loop would see
         only the defenders declared before it. */
      const handDefenders = defLs.filter(d => d.gi == null).length + _rxd.fromHand; // RULING (user, 2026-10-31): a hand-played defence reaction counts
      for(const dl of defLs){
        if(dl.gi != null){
          const piece = foe(n).gear[dl.gi];
          /* the WEAR is gearDef's; the situational buff is the card's */
          const _gv = defendValue(foe(n), piece,
            {base: gearDef(piece), weaponAttack: n.pend && n.pend.from === "weapon",
             atkCard: n.pend && n.pend.card, turn: n.turn, handDefenders});
          wall += _gv;
          const _hold = temperHold(foe(n), piece, handDefenders, n.turn);
          foeMut(n).gear = foe(n).gear.map((x,ix)=>ix===dl.gi?gearBlockApply(x, _hold):x);
          /* an equipment that has blocked is spent for the rest of this chain */
          foeMut(n).chainBlocked = [...(foe(n).chainBlocked||[]), piece.uid];
          parts.push(`${piece.name} ${_gv}`);
        } else {
          const c = foe(n).hand.find(x=>x.uid===dl.uid);
          if(!c) continue;
          /* the DEFENDING side is the foe of whoever is swinging */
          const _dv = defendValue(foe(n), c,
            {weaponAttack: n.pend && n.pend.from === "weapon", atkCard: n.pend && n.pend.card,
             turn: n.turn, handDefenders});
          wall += _dv;
          foeMut(n).hand = foe(n).hand.filter(x=>x.uid!==dl.uid);
          foeMut(n).grave = [c, ...foe(n).grave];
          handBlockers++;
          parts.push(`${c.name} ${_dv}`);
        }
      }
      const stopped = Math.min(wall, total);
      total = Math.max(0, total - wall);
      blkNote = ` Wall of ${wall} — ${parts.join(", ")} — stops ${stopped}.`;
    }
    /* A DEFENCE REACTION THE DEFENDER PLAYED DEFENDS HERE TOO (v5.21) —
       judge's `strike` has summed `blockRx` since v3.25 and this wall never
       did. Latent, like the count above it; the entries are spent with the
       link, as judge spends them. Subtracting them after the declared wall
       is the same arithmetic: the floor at zero composes. */
    { const _rxl = foe(n).blockRx || [];
      if(_rxl.length){
        const rw = _rxl.reduce((t, l) => t + (l.def || 0), 0);
        const stopped = Math.min(rw, total);
        total = Math.max(0, total - rw);
        blkNote += ` ${_rxl.map(l => l.label || "defence reaction").join(", ")} — stops ${stopped}.`;
        foeMut(n).blockRx = [];
      } }
    foeMut(n).blockedHand = handBlockers;
    /* AND THE PREVENTION IS ASKED HERE TOO (v4.35). This is the TRAINER's
       own combat path — the one the PLAYER's swing takes — and it applied
       `hp -= total` with nothing in between, while `takeIt` (the dummy's
       swing) has asked `preventDamage` since v3.67 and judge's `strike`
       asks it on both. v3.01's shape: a rule that exists on one board and
       one direction only.

       LATENT, AND MEASURED. Seat 1 in the trainer is always the vanilla
       pile (the 2026-08-16 ruling), which holds no ward and no ward
       permanent, so nothing moves today. A printed rule reachable from
       one direction only is still a hole (v3.01), and the number this
       hands on is the one CR 7.5.5 makes every rider read. */
    const _afterWall = total;
    { const _pc = (n.pend && n.pend.card) || {};
      const _pv = preventDamage(n, 1 - actorOf(n), total, _pc.name,
                                {unpreventable: !!(_pc.name && fxParse(_pc).unpreventable)});
      n = _pv.game; total = _pv.dealt; }
    foeMut(n).hp -= total;
    n = creditHeroDmg(n, actorOf(n), total);
    /* Runechants no longer pop here. They trigger on PLAY and resolve above
       the attack on the stack, so they are dealt with at declaration in
       `execute`. `rd` stays 0 so the messages and hitSeq maths below read
       the same shape. */
    const _out = linkPayload(n, {total, pumps, blkNote, afterWall: _afterWall, power: _pre.total,
                               /* the trainer has no ally targeting wired, so a
                                  resolved attack always landed on the hero */
                               heroHit: total > 0});
    n = _out.game;
    n.chainOpen = true;
    /* The link has resolved and the stack is empty. WHERE THAT LEAVES THE
       GAME is the caller's (CR 7.6.3 hands priority back to the
       turn-player); the trainer's wrapper says `mode:"act"`. */
    n.stack = []; n.pend = null;
    /* the wall is released with the stack, so a piece it wore to nothing is
       filed now rather than at the end phase (v4.79) */
    n = fileDestroyedGear(n);
    return openPrompt(winCheck(n));
  };

  /* ---- IYSLANDER, CLAUSE 2 (v3.36) ---------------------------------
     "Whenever you play an ICE card during an opponent's turn, create a
     Frostbite token under their control."

     IT WAS A CLOSURE INSIDE `Battle`, so the table had none of it: an
     Ice card played on the opponent's turn created nothing at all, which
     is half of Iyslander's hero ability missing on the board she is
     meant to be played on. `execute` calls it, and since v4.95 that is the
     ONLY caller: the trainer's two opponent-turn routes reached `runOps`
     directly and called this by hand, and both go through `playAtSpeed`
     (and so `execute`) now. The export went with them — an export
     nothing calls is a global that reads like a rule (v4.47).

     THE TALENT IS READ OFF `ty`, THE STRUCTURED ARRAY (v2.44). The
     trainer asked `/ice/i.test(c.tt)`, which is clean across this pool
     only by accident — nothing stops a future type line carrying "ice"
     inside another word, and that is the "Reaction contains action" trap
     with a different substring. The array names the talent exactly.

     "DURING AN OPPONENT'S TURN" IS `turnPlayer`, which both boards
     genuinely maintain — the trainer derives it through `withPriority`
     and it reads 1 in `block` and `foeturn` alike, verified rather than
     assumed (v2.83: a field that is present, plausible and never updated
     reads as an answer). It is not a phase, so asking it does not make
     `effects.js` phase-aware.

     THE TOKEN IS RESOLVED FROM THE DATABASE, never described here — the
     golden rule at the hero-ability level. That is what makes it
     countable by "3 or more auras", destroyable by "destroy an aura",
     and taxing through `frostCount`. */
  function foeTurnIce(n, card){
    if(!card || !bAct(n).iceFrostbite) return n;
    if(n.turnPlayer == null || n.turnPlayer === actorOf(n)) return n;
    const ty = card.ty || [];
    if(!ty.some(t => /^ice$/i.test(String(t)))) return n;
    /* THE SOURCE IS THE HERO, NAMED (v5.08). It was `${sp(act(n))} winter`
       — flavour, and "your winter" on the trainer — and it never reached
       the feed at all until the token line learned to name its source. */
    return runOps(n, [["token", "Frostbite", 1, "foe", null]], heroAbilityName(n));
  }

  /* ---- A DESTROYED PIECE GOES TO THE GRAVEYARD NOW (v4.79) ---------
     The CR files a destroyed permanent IMMEDIATELY. v3.54 filed destroyed
     gear at the controller's end phase instead, as a SWEEP, because the
     trainer holds its walls as INDICES into `gear` — so removing a piece
     while a wall is declared renumbers the defenders underneath it.

     THAT REASON COVERS WALLS, AND THE DEFECT WAS NOT IN A WALL. Mark of the
     Huntsman destroys ITSELF to mark a hero (v4.37), and Pick Up the Point
     retrieves "a dagger from your graveyard" — both Arakni's, the loop v3.54
     itself called designed. With the Mark sitting in `gear` until the end
     phase, the retrieve found an empty graveyard every turn the loop was
     played in one turn, which is the only way it can be played. The
     attacker's own gear is never in a wall.

     SO THE SWEEP STAYS WHERE AN INDEX IS HELD, and only there: a seat with
     a declared wall (`blockG`, indices on the trainer, uids at the table —
     spared on both, uniformly) or the seat whose gear the trainer's `def`
     stack layers point into (`gi`). Every other destroyed piece is filed by
     the end of the resolution that destroyed it, turn-stamped by
     `sweepGear`, the one body. Run at the tail of the two shared entry
     points — `execute` and `applyAnswer` — so neither board restates it.

     AND AT THE THREE PLACES A WALL IS RELEASED, because a combat step
     destroys gear outside both: a defender worn to nothing by
     `gearBlockApply`, a Ward-bearing piece spent by `preventDamage`. Each
     board releases its own wall — judge's `strike`, the trainer's
     `resolveStack` (the player attacking) and `finishBlock` (the player
     blocking) — so each calls this once the declaration is cleared, and it
     is EXPOSED for that reason. The guards above make it safe to call at
     any moment; the call sites are where it is also USEFUL. */
  function fileDestroyedGear(s){
    if(!s || !s.sides) return s;
    let n = s;
    const giHeld = (n.stack || []).some(l => l && l.k === "def" && l.gi != null);
    const defSeat = n.pend && n.pend.by != null ? 1 - n.pend.by : 1 - actorOf(n);
    for(const seat of [0, 1]){
      const sd = n.sides[seat];
      if(!sd || !(sd.gear || []).some(g => g && g.destroyed)) continue;
      if((sd.blockG || []).length) continue;
      if(giHeld && seat === defSeat) continue;
      const r = sweepGear(n, seat);
      n = r.game;
      r.msgs.forEach(m => { n = L(n, m); });
    }
    return n;
  }

  return {runOps, execute, afterDefenders, defendsTriggers, resolveClash, resolveStack, afterDiscard, payAddCost, fileAttack, allyDeath, creditHeroDmg, creditDmg, noteAttacked,
          linkPumps, linkPayload, linkOutcome, attackRx, preventDamage, autoPitch, applyAnswer,
          activateHandAbility, playAtSpeed, fileDestroyedGear, effPowerNow, gatesMetNow, gatesOpenNow, lifeNow, spectraStrike,
          /* `applyDefMod` IS NO LONGER EXPOSED (v4.57). It was exposed at
             v4.53 for exactly one outside caller — `index.html`'s
             `confirmDefPay`, the trainer's own pause for one of the four
             "when this defends" families — and that reason was the gap
             `trainer-blocks-wall-no-defends-body` recorded. The block wall
             calls `defendsTriggers` now and the +{d} lands through
             `applyAnswer`'s `defUid`, which is the same one body, so the
             export has no caller. A name leaving a surface is as deliberate
             an edit as one arriving (v4.12), and an export nothing calls is
             a global that reads like a rule (v3.77, v4.11, v4.47). */
          /* EXPOSED FOR HEAVE (v4.05). `heave` is module-level — it returns
             `{game,msgs,ops}` rather than threading `n` — so it could not
             reach this closure, and v3.71 recorded it as "a THIRD site that
             sets `_faceUp` and fires no trigger", latent and left alone
             rather than half-moved.

             Exposing the ONE body is what closes it without growing a
             second copy of the trigger reading: both heave call sites hold
             an effects context, so they call this after the put exactly as
             `applyAnswer` does. */
          faceUpArsenal,
          /* EXPOSED FOR ITS CENSUS (v5.08) — `test/feedvoice.test.js` asks it
             for every condition the pool emits, at both of its sites, and a
             phrase is the claim: a census that can only read the feed of a
             driven game misses every gate no game happens to fail. */
          condWhy};
}

/* ---- FROSTBITE'S END-PHASE THAW (v2.74) ------------------------------
   The other half of the token's one printed sentence: "At the beginning
   of your end phase OR when you play a card or activate an ability,
   destroy Frostbite." The play half is inside `execute`; this is the half
   that clears a Frostbite the frozen player never spent anything into, so
   a tax that was never paid cannot follow them into the next turn.

   IT IS A PURE FUNCTION AND THAT IS THE POINT. The trainer's end phase is
   a closure inside `Battle`, so a drill cannot reach it and the only
   available check would be a source scan — and a scan is satisfied by a
   variable that survives deleting the gate it lives in, which is exactly
   how v2.68 shipped a drill that stayed green against `if(false)`. This
   version's first attempt at that drill did the same thing and the
   sabotage pass caught it. So the decision moves somewhere it can be
   DRIVEN, the way `parser.idleCounterWipes` and `parser.rxPump` were
   extracted before it.

   It returns `{game, thawed}` rather than the bare game, deliberately:
   `resetAllyLife` returns THE GAME, and the CR review found a call site
   reading `out.game` off it and silently falling back to the unchanged
   state — the ally reset then ran only in the log. A shape that cannot be
   half-read is worth the extra word.

   A token that leaves the arena ceases to exist, so nothing is filed to a
   graveyard — the same rule `popRunechants` documents. */
/* ---- INERTIA, WHICH WAS NEVER AN ACTION-PHASE TAX (v2.75) ------------
   The noop said "inertia — dummy has no action phase". The census says
   the reason was wrong about the MECHANIC, not just about the prop. The
   printed token, verbatim:

     Inertia — "Generic Token - Aura"
     "At the beginning of your end phase, destroy Inertia, then put all
      cards from your hand and arsenal on the bottom of your deck."

   It is not a tax on anything. It is a HAND WIPE at end of turn, and it
   is the harshest token in the pool — which is why it being inert was
   worth two real cards (Lace with Inertia, Inertia Trap) doing nothing.

   Structurally it is Frostbite's end-phase half with a bigger payload, so
   it lives beside `thawFrost` and is called from the same shared body.
   Same `{game, …}` shape, and for the same reason: `resetAllyLife`
   returns the bare game and a call site read `out.game` off it, so CR
   4.4.3a ran only in the log for several versions.

   The cards go to the BOTTOM of the deck, not the graveyard — so nothing
   is stamped `_gy` and "discarded this turn" riders must not see them. */
/* THE TOKEN IS FOUND BY ITS PRINTED TEXT, NOT BY ITS NAME (v4.03).

   This read `P.norm(b.card.name) === "inertia"` — a card special-cased by
   name, which is the golden rule broken at the top of CLAUDE.md, and
   exactly v3.22's Runechant defect one token over: built by name, while
   the parser filed its clause `skip` and the token reported `tier: none`.

   `parser.isHandWipe` reads the clause instead, so the token reports
   `full` and a second card printing the same wipe would work for free.
   Measured: Inertia is the pool's only such record today. */
const isInertia = b => !!(b && b.card && P.isHandWipe(b.card));
function resolveInertia(game, seat){
  const sides = (game.sides || []).slice();
  const sd = Object.assign({}, sides[seat]);
  const tokens = (sd.board || []).filter(isInertia).length;
  if(!tokens) return {game, tokens: 0, wiped: 0};
  const hand = sd.hand || [];
  const ars = sd.arsenal ? [sd.arsenal] : [];
  sd.board = (sd.board || []).filter(b => !isInertia(b));
  sd.deck = [...(sd.deck || []), ...hand, ...ars];
  sd.hand = [];
  sd.arsenal = null;
  sides[seat] = sd;
  return {game: Object.assign({}, game, {sides}), tokens, wiped: hand.length + ars.length};
}

/* ---- SUSPENSE TICKS AT THE BEGINNING OF THE TURN (v3.00) -------------

   RULING 2026-07-25: "just like the other 'counters' these are often
   represented by dice and 'tick' down at the beginning of the turn.
   unlike steam-powered it is destroyed immediately when it has none. The
   effect activates when the aura is destroyed" — and the follow-up,
   "suspense always comes in with 2 counters".

   So the keyword is a DELAY, and until v3.00 it was a bonus: the payload
   was queued on PLAY, so Act of Glory handed you +6{p} the moment the
   aura landed rather than two turns later. Five pool cards, all Guardian
   auras, all reporting `tier: full` — the keyword parsed to a `noop`,
   and a noop counts as accounted for.

   PURE, AND OUT HERE, for the same reason `thawFrost` and
   `resolveInertia` are: the trainer's turn boundary is a closure inside
   `Battle` and judge.js has its own, so a rule written into either one is
   a rule the other board does not have. That is how phantasm came to work
   on one board only. This returns the payload ops for the CALLER to run,
   rather than running them, because "your next attack this turn gets
   +N{p}" is an actor-relative effect and the two boards reach `runOps`
   differently.

   It returns `{game, fired, msgs, ops}`: `fired` names the auras that
   left, `ops` is what they pay out. */
/* TURN ON WHAT WAS ARMED AGAINST THIS SIDE'S TURN (v3.29).

   Called at the top of a seat's turn by BOTH boards, beside
   `tickSuspense`. It is a separate function rather than a branch inside
   that one because `tickSuspense` returns early when nothing is
   suspended — piggybacking there would arm nothing on most turns, which
   is the quiet half of "a schedule is written per board". */
/* A HALVING THAT STARTS AND ENDS MID-GAME (v4.73) — Walk in My Shoes.

   "Until the end of their next turn, the base {p} and {d} of attack
   action cards they control are halved, rounded up."

   v3.78 halves Lyath's own cards ONCE, AT THE DEAL, and its whole safety
   argument is that the deal is one place: thirty readers of a card's base
   value is thirty chances to miss one. This keeps that argument rather
   than abandoning it. The value lives on the CARD, exactly as the deal
   leaves it, so every reader — the declaration, `defendValue`, the
   `pumped` base, Crush the Weak's threshold, phantasm's popper, the
   sparring policy, the display — sees the halved number without being
   told. What is new is only that it is RE-STAMPED at the two moments the
   window changes: when the crush pushes it, and when their end phase
   drops it.

   THE COUNT IS DERIVED, NEVER BANKED (`runeCount`'s rule, v2.23): the
   number of live halvings is the number of `halveBase` entries on the
   side's own schedule, so two crushes quarter and the first to expire
   leaves one halving standing. Nested ceilings compose — ceil(ceil(p/2)/2)
   is ceil(p/4) — so the order two windows opened in cannot matter, and
   neither can Lyath's own deal-time halving in a mirror: `_unhalvedPow`
   holds the value BEFORE any window, which for a Lyath deck is already
   the dealt half.

   OPT-IN (v3.58): the stamp is written only where a value MOVES and is
   deleted when the last window closes, so a card no window touched keeps
   its exact shape.

   EVERY ZONE THE SIDE HOLDS, and that is the stated approximation
   (`halving-reads-every-zone`): the CR's "cards they control" are the
   ones on the chain or defending, and a card in hand or deck is held
   rather than controlled. Lyath's deal-time static already reads every
   zone the same way (v3.78), and the observable difference is a card
   whose power is read while it sits in a hand or a graveyard. */
const HALVE_ZONES = ["deck","hand","pitch","grave","banish","soul","board","gear"];
/* STAGE 7 BEFORE STAGE 8 (CR 6.3.1, 6.3.2, 6.3.3, verbatim in part): continuous effects on objects "are grouped
   into stages and are applied in ascending stage order"; "Stage 7: Effects that modify or are dependent on the base
   values of numeric properties are applied. * Stage 8: Effects and counters that modify or are dependent on the
   values of numeric properties are applied." A halving is a stage-7 effect, so it is stamped on the card's BASE and
   every +N/-N (stage 8, substages 5 and 6) adds on top: 5 halved is 3, then +3 is 6. The rest of the staging
   machinery is `continuous-effects-summed` in tools/approx.js. */
/* NUMBERS ARE INTEGERS, AND A FRACTION IS ROUNDED AS THE CARD SAYS (P5d3): the pool's one fractional number is a
   halving, and both cards that halve (Lyath Goldmane, Walk in My Shoes) print "rounded up", so `halveN` takes the
   ceiling; a rule that divides without saying (the most X a seat can pay, judge.js's X question) floors toward zero.
   Driven in test/lyath.test.js and test/walkinmyshoes.test.js.
   CR 1.12.1 (verbatim): "Numbers are always integers."
   CR 1.12.1a (verbatim): "If a rule or effect would calculate a fractional number and does not specify to round up or
      down, the number is rounded towards zero." */
function halveN(v, k){
  let x = v;
  for(let i = 0; i < k; i++) x = Math.ceil(x / 2);
  return x;
}
function restampCard(c, k){
  if(!c || !P.isAtkActionCard(c)) return c;
  const pw = c._unhalvedPow != null ? c._unhalvedPow : c.power;
  const df = c._unhalvedDef != null ? c._unhalvedDef : c.def;
  const out = Object.assign({}, c);
  delete out._unhalvedPow; delete out._unhalvedDef;
  if(typeof pw === "number" && pw > 0){
    const h = halveN(pw, k);
    out.power = h;
    if(h !== pw) out._unhalvedPow = pw;
  }
  if(typeof df === "number" && df > 0){
    const h = halveN(df, k);
    out.def = h;
    if(h !== df) out._unhalvedDef = df;
  }
  return out;
}
function restampHalving(sd){
  const k = ((sd && sd.nextTurn) || []).filter(e => e && e.kind === "halveBase").length;
  const out = {};
  for(const z of HALVE_ZONES){
    if(Array.isArray(sd[z])) out[z] = sd[z].map(x =>
      (x && x.card) ? Object.assign({}, x, {card: restampCard(x.card, k)}) : restampCard(x, k));
  }
  if(sd.arsenal) out.arsenal = restampCard(sd.arsenal, k);
  return out;
}

/* HAND BACK EVERY STOLEN PERMANENT (v4.74). An entry carrying `owner` on
   a board that is not its owner's crosses back, with its owner stamps
   stripped and its counters bag moved with it. It keeps its TAP: a stolen
   ally that attacked for the thief comes home tapped, and only its own
   controller's untap step (CR 4.4.3d) lifts that. Pure — both boards call
   it through `beginEndPhase`. */
function returnStolen(game){
  const sides = (game.sides || []).slice();
  const msgs = [];
  let moved = false;
  for(let i = 0; i < sides.length; i++){
    const sd = sides[i] || {};
    const away = (sd.board || []).filter(b => b && b.owner != null && b.owner !== i);
    if(!away.length) continue;
    moved = true;
    const from = Object.assign({}, sd, {board: (sd.board || []).filter(b => away.indexOf(b) < 0)});
    const bags = {};
    if(from.counters){
      from.counters = Object.assign({}, from.counters);
      for(const b of away) if(from.counters[b.uid]){ bags[b.uid] = from.counters[b.uid]; delete from.counters[b.uid]; }
    }
    sides[i] = from;
    for(const b of away){
      const o = b.owner;
      const home = Object.assign({}, sides[o]);
      const card = Object.assign({}, b.card); delete card._owner;
      const ent = Object.assign({}, b, {card}); delete ent.owner;
      home.board = [...(home.board || []), ent];
      if(bags[b.uid]) home.counters = Object.assign({}, home.counters || {}, {[b.uid]: bags[b.uid]});
      sides[o] = home;
      msgs.push(card.name + " returns to " + sp(home) + " control.");
    }
  }
  return moved ? {game: Object.assign({}, game, {sides}), msgs} : {game, msgs};
}

function armNextTurn(game, seat){
  const sides = (game.sides || []).slice();
  const sd = Object.assign({}, sides[seat]);
  const list = sd.nextTurn || [];
  if(!list.some(e => e && !e.ready)) return {game, msgs: []};
  sd.nextTurn = list.map(e => (e && !e.ready) ? {...e, ready: true} : e);
  sides[seat] = sd;
  return {game: Object.assign({}, game, {sides}),
          msgs: [sd.name + " starts the turn under " + sd.nextTurn.filter(e=>e&&e.ready).length
                 + " lingering effect(s)."]};
}

/* ---- WHAT A CARD PAYS FOR LEAVING THE ARENA (v4.29) ----------------

   CR 5.4.6: "A triggered-static ability is a static ability that generates a single triggered effect."
   CR 5.4.6a: "If the source of a triggered-static ability ceases to exist from an event that would trigger
   its effect, and the ability was functional immediately before the event occurs, then the triggered effect
   is triggered." Driven in test/cr5.test.js.

   "When this leaves the arena, X" is a TRIGGER, and it fires however the
   card leaves. It was read in exactly TWO of the arena's exits — the
   suspense counter running out and the card's own printed clock — and
   both of those are exits the card SCHEDULES FOR ITSELF. Every exit
   somebody else forces paid nothing.

   DRIVEN, seat 0 holding Act of Glory (`onLeave: [["buffNext", 6]]`):

     suspense runs out          fired, ops [["buffNext",6]]
     destroyed by Condemn       board 0, grave 1, ops [], buffNext 0

   That is LIVE and CROSS-SEAT. Condemn to Slaughter is Viserai's, the
   four decked cards that print the trigger are Lyath's and Bravo's, and
   its rider (`foeDestroyAura`, v3.20) makes the OPPONENT destroy one —
   so the reachable case is a table, which is what the table is for.

   AND NO TOOL HERE COULD SEE IT. Coverage reads all four `tier: full`,
   because the clause IS consumed — into `fx.onLeave`, faithfully. The
   fairness sweep is one-sided toward too-STRONG and every one of these is
   a payout the controller was PROMISED and did not get. v3.17's rule at
   the scale of an exit: **the event is one body, or it is not an event.**

   THE PAYOUT IS ONLY `onLeave`, NEVER THE SCHEDULE'S OWN OPS.
   `sweepArena` also pays the ops printed AFTER a `selfDestruct` —
   Might's "destroy this, THEN buff" — and it is right to, because that
   card left on its own clock and the clock ran. A card somebody else
   destroyed never ran its schedule, so paying those would hand out a
   payout whose printed trigger did not fire. That is why this is one
   THIN body rather than a shared `sweepArena`. */
/* THE CONDITIONS A LEAVE PAYLOAD MAY CARRY — a CLOSED vocabulary, and
   the census is the drill (v3.96's rule for `condOnHit`, one trigger
   over). A gate the evaluator does not know answers FALSE: weaker than
   printed and visible in the audit, rather than a payload firing off a
   condition nobody wrote an answer for. `test/leavearena.test.js` walks
   the pinned pool and fails the day a card emits one that is not here. */
const CONDONLEAVE_CONDS = ["pitchBlue1"];

function condOnLeaveMet(cond, sd){
  /* THE SIDE IS THE CALLER'S ANSWER, and a caller that says nothing gets
     FALSE (v3.24, v3.36, v3.87). `pitchBlue1` reads the PITCH ZONE rather
     than a turn history, which is the same reading `execute`'s condition
     loop gives it — CR 4.4.3c sends that zone to the deck bottom at the
     end of the turn, so "this turn" and "in the pitch zone" coincide
     inside one, and two readers of one gate cannot disagree. */
  if(!sd) return false;
  if(/^pitchBlue(\d+)$/.test(cond))
    return (sd.pitch || []).filter(c => c && c.pitch === 3).length >= +cond.match(/\d+/)[0];
  return false;
}

function leavePayout(card, sd){
  if(!card) return [];
  const fx = P.fxParse(card);
  const gated = (fx.condOnLeave || [])
    .filter(e => e && condOnLeaveMet(e.cond, sd))
    .map(e => e.op);
  return [...(fx.onLeave || []), ...gated];
}

/* ---- WHAT A PERMANENT ENTERS THE ARENA WITH, OFF ITS OWN TEXT (v5.13) --
   Two printed facts ride on a permanent from the moment it arrives: the
   counters it "enters the arena with" (`ctrSelf`) and the schedule that
   destroys it (`selfDestruct`). A card PLAYED from hand gets both through
   `execute`, a TOKEN through the mint (v3.07, v4.24) — and Dash's pregame
   item through NEITHER: `build.js` placed a bare entry, so a starting
   Hyper Driver had no steam counters (a boost paid no {r}) and a starting
   Boom Grenade had no counter and no clock, so its printed "destroy this
   unless you remove a steam counter" never ran (QUEUE item 2). These two
   readers are the one place each fact is read off a card. */
function selfDestructOf(card){
  return ((P.fxParse(card).ops || []).find(o => o[0] === "selfDestruct") || [])[1] || null;
}
function enterCtrOf(card){
  return ((P.fxParse(card).ops || []).find(o => o[0] === "ctrSelf") || [])[1] || null;
}
/* THE PREGAME PLACEMENT, ONE BODY BOTH BOARDS CALL (judge.newMatch and the
   trainer's opening state). It stamps the schedule and fills the counters
   bag exactly as a played permanent arrives. CRANK IS NOT OFFERED: whether
   a game-start placement "enters the arena" for crank's "as this enters"
   is a ruling this repo cannot source — `start-item-crank-unasked` in
   `tools/approx.js`. Declining is what the seat policy would do anyway
   (v4.24), and asking would invent a decision before turn one. */
function placeStartItem(sd, item){
  if(!item || !item.card) return sd;
  const spec = enterCtrOf(item.card);
  const entry = Object.assign({}, item, {sd: selfDestructOf(item.card)});
  const bag = Object.assign({}, sd.counters || {});
  if(spec) bag[item.uid] = Object.assign({}, bag[item.uid] || {}, {[spec.kind]: spec.n || 1});
  return Object.assign({}, sd, {board: [...(sd.board || []), entry], counters: bag});
}

function tickSuspense(game, seat){
  const sides = (game.sides || []).slice();
  const sd = Object.assign({}, sides[seat]);
  const board = sd.board || [];
  if(!board.some(b => (b.susp || 0) > 0)) return {game, fired: [], msgs: [], ops: [], src: ""};

  const msgs = [], fired = [], ops = [], keep = [], grave = [];
  for(const b of board){
    if(!(b.susp > 0)){ keep.push(b); continue; }
    const left = b.susp - 1;
    if(left > 0){
      keep.push(Object.assign({}, b, {susp: left}));
      msgs.push(b.card.name + " ticks down — " + left + " suspense counter" + (left === 1 ? "" : "s") + " left.");
      continue;
    }
    /* DESTROYED IMMEDIATELY AT ZERO, and the payload fires because it
       left the arena — which is what the printed "when this leaves the
       arena" clause has been waiting for. */
    fired.push(b.card.name);
    grave.push(b.card);
    const pay = leavePayout(b.card, sd);
    if(pay.length) hear({k:"paid", src:b.card.name, ops:pay});
    ops.push(...pay);
    msgs.push(b.card.name + " runs out of suspense and leaves the arena" +
      (pay.length ? " — and it pays out." : "."));
  }
  if(!fired.length && !msgs.length) return {game, fired: [], msgs: [], ops: [], src: ""};
  sd.board = keep;
  /* a token that runs out of suspense ceases to exist (v5.16) */
  const filed = grave.filter(c => !P.ceasesToExist(c));
  if(filed.length) sd.grave = [...filed.map(c => Object.assign({}, c, {_gy: game.turn})), ...(sd.grave || [])];
  sides[seat] = sd;
  return {game: Object.assign({}, game, {sides}), fired, msgs, ops, src: ""};
}

/* ---- THE ARENA HAS A CLOCK, AND IT RUNS ON BOTH BOARDS (v3.07) ------

   Five pool cards print a self-destruct schedule and the parser has read
   all five for a long time. `runOps` stashes the answer as `_selfDestruct`
   and `execute` stamps it onto the board entry as `sd`, so the card is
   already carrying its own expiry the moment it enters the arena.

   Nothing was reading it correctly:

     sd:"turn"   swept in the TRAINER only, inline inside `newTurn`
     sd:"end"    swept on NEITHER board — three versions, no reader

   The "end" half is the worse of the two and it is above rate rather
   than below it. Concealed Object is an Item printing "Instant - {t}:
   Target attack gets +1{p}" and "At the beginning of your end phase,
   destroy this" — the tap is what makes it once, and the destroy is what
   makes it once EVER. Never destroyed, it untaps at CR 4.4.3d and hands
   its controller a free +1{p} every turn for the rest of the game.
   Pyroglyphic Protection is the same shape in the other zone: prevent
   1-3 arcane damage, forever, at the table.

   NO TOOL HERE COULD SEE IT and each one missed it for its own reason.
   Coverage reads both cards `full` — the clause IS read, faithfully, and
   the op IS consumed by `runOps`. The fairness sweep is five checks over
   a card's PARSE and this is a defect in the board's turn boundary.
   `failstates.js` has a "no schedule to fire on" category and files a
   card there by looking for UNREAD text, so a schedule that parses and
   then evaporates is exactly the case it cannot reach.

   The general shape, third time this cycle: A SCHEDULE IS WRITTEN PER
   BOARD. `effects.js` holds the semantics once and the two turn
   structures each write their own clock, so a rule kept in one of them is
   a rule the other does not have. Pure, exported, and it RETURNS the
   payload ops rather than running them — same contract as `tickSuspense`
   beside it, for the same reason: an `onLeave` payload is actor-relative
   and the two boards reach `runOps` differently.

   `when` is the schedule to run, never "everything expiring": "turn" at
   the top of the controller's turn, "end" at the beginning of their end
   phase. Passing the wrong one would sweep a card a whole phase early. */
/* WHAT A DEFENDER IS ACTUALLY WORTH (v3.23).

   Both walls read `c.def || 0` — the PRINTED number — so a card whose
   defence is modified while it defends was blocking for the wrong value
   on both boards. Briar's Embodiment of Earth prints "non-attack action
   cards you control get +1{d} while defending" and did nothing at all.

   ONE BODY, BOTH WALLS. The wall itself stays the caller's — the trainer
   holds defenders on `foe(n).hand`, judge on `sd.blockH`, and that split
   is deliberate — but what a single card is WORTH is card semantics and
   belongs here, or the two boards drift on the number.

   THE SUBJECT IS READ OFF THE STRUCTURED TYPE ARRAY. `ty` is the
   authority and `tt` is a display string the database contradicts on five
   records; "Reaction" also contains the substring "action", so a loose
   `tt` test hands a defence reaction a buff its text never granted. An
   attack action card carries BOTH Action and Attack, so excluding Attack
   is what makes this "non-attack action cards" rather than "action
   cards". A Defense Reaction carries no Action at all and is correctly
   left out — it is not an action card.

   Only the AURA's controller's board is consulted, because the printed
   phrase is "cards YOU control". */
/* BOTH PREDICATES ARE THE PARSER'S, AND THERE IS ONE BODY (v3.78).
   `isNonAtkActionCard` was written here, MOVED to parser.js at v3.31 when
   `qualMatches` also needed it — and a byte-identical copy stayed behind.
   Two bodies of one rule is the no-mirror rule broken inside the engine,
   and it is the shape that makes a sabotage silent: change one copy and
   the other keeps the drill green (v3.41's `quotedText`, exactly).

   Found while adding a THIRD sibling — `isActionCard`, the union of the
   two, for Lyath's "defending action cards". Adding a duplicate beside a
   duplicate is the moment to collapse them. */
const isNonAtkActionCard = P.isNonAtkActionCard;
const isActionCard = P.isActionCard;

/* IS THE SELF-BUFF'S PRINTED CONDITION MET RIGHT NOW?

   Three shapes so far, and each is answered from a different place —
   which is the whole reason this is a function and not a boolean:

     weaponAttack      a property of the INCOMING attack. The caller knows
                       it; nothing on the card or the side does.
     arcDealt          the defending side's own turn history.
     atkActionCostLe   the incoming attack CARD — its type and its cost.

   EVERY ONE DEFAULTS TO FALSE. A caller that does not supply what a
   condition needs gets the printed value, never the buffed one: a
   defender blocking for more than it prints because the caller was
   incomplete is the direction that steals games. */
/* "YOU CONTROL A SEISMIC SURGE TOKEN" — the parser's `seismic` condition,
   asked of one side. ONE reader for both askers: a played card's condition
   (the actor's board) and a defender's own (its controller's, v8.15). */
const controlsSeismic = sd => ((sd && sd.board) || []).some(b => /seismic surge/i.test((b.card && b.card.name) || ""));
/* A DEFENDER'S OWN CONDITIONAL "+N{d}" (P7, v8.15). Basalt Boots print "If
   you control a Seismic Surge token, this gets +1{d}." The parser files it
   as a `conds` entry carrying a `defBuff` op — the shape a PLAYED card's
   conditions take — and `defendValue` read only `defSelf`, so the boots
   blocked for their printed 1 in every game the witness saw. "You" is the
   piece's CONTROLLER, the defending side. An unread condition never fires.
   Mournful Casket's `allyDied` (P9, v8.19) reads the defender's graveyard for
   an ally stamped this turn (`_gy`) — the same scan the played-card condition
   makes — and a side does not hold the turn, so every caller of `defendValue`
   hands it in as `opts.turn`; absent, the casket blocks for its printed value. */
function defCondMet(cond, defSide, opts){
  if(cond === "seismic") return controlsSeismic(defSide);
  if(cond === "allyDied") return opts && opts.turn != null &&
    ((defSide && defSide.grave) || []).some(c => c && c._gy === opts.turn && /\bally\b/i.test(c.tt || ""));
  return false;
}
function defSelfMet(self, defSide, opts){
  if(!self) return false;
  if(self.when === "weaponAttack") return opts.weaponAttack === true;
  if(self.when === "arcDealt")     return (((defSide || {}).hist || {}).arc || 0) > 0;
  /* HOW MANY TIMES THIS SEAT'S HERO HAS BEEN ATTACKED THIS TURN (v6.43) —
     `hist.attacked`, counted by `noteAttacked` when the attack becomes
     attacking, so the attack being defended is already in the count. */
  if(self.when === "attackedN")    return (((defSide || {}).hist || {}).attacked || 0) >= (self.n || 0);
  if(self.when === "atkActionCostLe"){
    const a = opts.atkCard;
    if(!a) return false;
    /* the STRUCTURED array is the authority, and an attack action card
       carries both Action and Attack — a weapon swing carries neither */
    const ty = a.ty || [];
    const isAtkAction = ty.some(t => /^action$/i.test(String(t)))
                     && ty.some(t => /^attack$/i.test(String(t)));
    return isAtkAction && (a.cost || 0) <= self.cost;
  }
  /* a fact about the REST OF THE WALL — the two Unity pieces */
  if(self.when === "withHandDefender") return (opts.handDefenders || 0) > 0;
  /* the ZONE the card was played from — Springboard Somersault. By the
     time the wall asks, the card has left it, so the caller answers. */
  if(self.when === "fromArsenal")      return opts.fromArsenal === true;
  /* WAS THE OPTIONAL ADDITIONAL COST PAID? (v3.34) — Staunch Response.
     The answer belongs to the PLAY: the payment happened before the card
     resolved and nothing on the card records it, so the caller carries it
     the way it carries `fromArsenal`. */
  if(self.when === "addCostPaid")      return opts.addPaid === true;
  return false;                       /* an unread condition never fires */
}

/* WHAT A DEFENDER'S "+N{d} FOR EACH …" ACTUALLY COUNTS (v4.48).
   `parser.DEF_PER` reads WHICH countable off the printed line; this is the
   one place each is counted, and an unknown key answers ZERO — which is
   unreachable by construction, because the parser leaves a clause whose
   countable is not in that table UNREAD. A drill walks the table and fails
   the day a key arrives here with no branch (v3.96's rule: when you have a
   second vocabulary, census what reaches it).

   "BLUE CARD YOU HAVE PITCHED THIS TURN" IS THE PITCH ZONE, not a turn
   history — the same reading `pitchBlue1` takes (v4.30), and for the same
   reason: CR 4.4.3c sends the pitch zone to the bottom of its owner's deck
   at end of turn, so "this turn" and "in the pitch zone" name the same
   cards and two readers of one fact cannot disagree.

   BLUE IS PITCH 3. It is read off the printed pitch value rather than a
   colour word, because the colour is not a field — `{pitch:3}` is what
   `promptFilter` means by blue everywhere else in this engine. */
/* WHAT A `PER_COUNT` COUNTABLE IS WORTH RIGHT NOW (v4.49).
   `parser.PER_COUNT` says WHICH countable a printed line names; this is the
   one place each is counted for a value read at DECLARATION. `perEquipDef`
   is deliberately absent: it is only knowable once defenders are declared,
   so it rides on `pend.lateOps` and is struck in `linkPumps` (v2.11, v4.20)
   — a base power cannot wait for the wall, so a formula naming it would be
   asking a question that has no answer yet. A drill pins that partition.

   AN UNKNOWN KEY ANSWERS ZERO rather than throwing, because `reduce` is fed
   JSON off a wire (v2.48) — and it is unreachable by construction, since the
   parser emits only what `PER_COUNT` names. */
/* WHICH CHARGE RECORD IS LIVE (v4.56). `_chgWay` is the per-resolution
   trace, written where the charge happens; `pend.chargedWay` is the copy
   that survives the declaration-to-resolution gap, because an ATTACK's ops
   ride to resolution and anything played in between reassigns the trace
   (measured: a defence reaction in the window took the count to 0). ONE
   fact at two lifetimes, and this is the one reader that picks — so no
   caller can read the trace where the pend is the live copy. */
function chargedRec(n){
  return (n.pend && n.pend.chargedWay) || n._chgWay || [];
}

function powPer(n, per){
  if(per === "perBoost")     return n.boostChain || 0;
  if(per === "perChainHit")  return P.chainHits(n.chain);
  /* v4.56 — THE ONE COUNTABLE THAT COUNTS A COST. `_chgWay` is the
     per-resolution trace of what this card's own charge cost put into the
     soul (`_discWay`'s family, v3.62), so it answers "charged THIS WAY"
     rather than "charged this turn" — `hist.charged` is the turn-scoped
     record and reading it here would count a charge some other card paid.

     THE CLASS COMES OFF THE STRUCTURED ARRAY (v2.39, v2.44), never `tt`:
     that field carries stray words on five database records and would
     claim any class whose printed line merely contains the word. */
  if(per === "perChargedLight")
    return chargedRec(n).filter(c => (c && c.ty || [])
      .some(t => /^light$/i.test(String(t)))).length;
  return 0;
}

function defPerCount(per, defSide){
  const sd = defSide || {};
  if(per === "bluePitched")
    return ((sd.pitch) || []).filter(c => c && c.pitch === 3).length;
  return 0;
}

/* ---- EVERY CROSS-SEAT LIFE COMPARISON, THROUGH ONE PAIR (v4.51) -------

   Three sites in this file compare the two heroes' life totals, and until
   v4.51 all three did it inline with `act(n).hp > foe(n).hp`:

     `lifeLock`'s gate     Reaping Blade — "a hero ahead on life can't gain {h}"
     `lifeGt`              Mocking Blow
     `lifeLt`              Fyendal's Fighting Spirit · Scar for a Scar ·
                           Wounded Bull · Oasis Respite

   LINE CROSSERS MOVES ALL OF THEM, and it is the reason these are a named
   pair rather than three expressions. Its printed line —

     "If you have the same {h} as a hero, it also counts as you having more
      {h} than them, and them having less {h} than you."

   — makes a TIE read as a lead, and it does so ASYMMETRICALLY. So which
   side holds the piece decides which question it answers, and the two
   readers take their sides in opposite orders on purpose:

     lifeAhead(mine, theirs)   granted by MY OWN grant     ("YOU having more")
     lifeBehind(mine, theirs)  granted by THEIR grant       ("THEM having less")

   Read the other way round, a Line Crossers controller would count as
   BEHIND on a tie — turning on their own Fyendal's Fighting Spirit, which
   the card never says — and their opponent would count as AHEAD, which it
   never says either. The four combinations are drilled.

   THE GRANT IS DERIVED FROM THE PERMANENT, NEVER BANKED. `wardValue`'s
   shape (v4.34) and `runeCount`'s before it: a gear piece is dealt straight
   into the gear zone and never resolves, so there is no play moment to bank
   a side field at, and a banked flag would outlive the piece anyway.

   BOARD *AND* GEAR, and a DESTROYED piece grants nothing (v3.54, v4.34).
   Measured over the pinned pool: exactly ONE record prints the clause and
   it is Equipment, so the board half is LATENT and drilled with a
   synthetic — a board-only scan would find nothing at all, and a gear-only
   scan is a guess about the next card (v3.33, v3.55). */
function tieGrantOf(sd){
  const out = {ahead: false, behind: false};
  const bearers = [...((sd && sd.board) || []), ...((sd && sd.gear) || [])];
  for(const b of bearers){
    if(!b) continue;
    const c = b.card || b;
    if(!c || !P.abilitiesLive(b)) continue;
    let g = null;
    try { g = P.fxParse(c).lifeTie; } catch(e){ g = null; }
    if(!g) continue;
    if(g.ahead)  out.ahead  = true;
    if(g.behind) out.behind = true;
  }
  return out;
}
const lifeAhead  = (mine, theirs) =>
  (mine.hp > theirs.hp) || (mine.hp === theirs.hp && tieGrantOf(mine).ahead);
const lifeBehind = (mine, theirs) =>
  (mine.hp < theirs.hp) || (mine.hp === theirs.hp && tieGrantOf(theirs).behind);

/* ---- THE DEFEND HALF OF "WHEN THIS ATTACKS OR DEFENDS" (v4.97) ---------
   A CLOSED VOCABULARY, like `CONDONHIT_CONDS` (v3.96): the gates the pool
   prints on this clause, answered by the SAME readers the main condition
   loop asks — `lifeBehind` (Line Crossers' one pair, v4.51) and
   `controlsAuraOf` — so the attack half and the defend half of one printed
   sentence cannot disagree. An unknown gate answers FALSE: weaker than
   printed and visible, never a payload fired off a gate nobody read. The
   seat is the DEFENDER's, which on this route is not the actor. */
const DEFENDS_CONDS = ["lifeLt", "suspenseAura"];
function defendsCondMet(g, seat, cond){
  const me = g && g.sides && g.sides[seat], them = g && g.sides && g.sides[1 - seat];
  if(!me || !them) return false;
  if(cond === "lifeLt") return lifeBehind(me, them);
  if(cond === "suspenseAura") return controlsAuraOf(me, "suspense");
  return false;
}
const DEFENDS_WHY = {lifeLt: "its controller isn't behind on life",
                     suspenseAura: "its controller has no aura of Suspense"};

function defendValue(defSide, card, opts){
  opts = opts || {};
  /* THE BASE IS THE CALLER'S WHEN IT KNOWS BETTER. A piece of equipment's
     current defence is `gearDef` — wear, Guardwell and destruction all
     live there — and re-deriving it here would be a second copy of the
     wear rules. A card from hand has no such state and uses its printed
     value. */
  /* A MISSING NUMBER IS ZERO (P5d2): a card that prints no defence defends for 0 plus whatever statics grant, never
     NaN. Driven in test/defstatic.test.js.
     CR 1.8.7 (verbatim): "If an effect refers to the value of a property, it infers the existence of the property as
        well as its value. If an object does not have that property, it does not meet the condition of the existence
        of the property and thus the condition of the value of the property."
     CR 1.8.7a (verbatim): "If an effect requires the value of a numeric property from a specific object without that
        property, then zero is used as the value for the purpose of the effect." */
  let d = opts.base != null ? opts.base
        : ((card && card.def != null) ? card.def : 0);

  /* A STATIC ON THE BOARD, buffing OTHER cards — Briar's Embodiment. */
  for(const b of (defSide && defSide.board) || []){
    if(!b || !b.card) continue;
    const g = P.fxParse(b.card).defGrant;
    if(!g) continue;
    if(g.subject === "nonAttackAction" && !isNonAtkActionCard(card)) continue;
    d += g.amt;
  }

  /* A TURN-SCOPED GRANT HELD ON THE SIDE (v3.78) — Lyath's clause 2.
     The board walk above cannot see this one: it is fired by an ACTIVATED
     ability and applies to cards nowhere near the arena, so it lives on
     the defending side and is read here. `defSide` is already the
     CONTROLLER of the card being valued — "cards YOU control" — so no
     new argument is needed and no caller can forget to say. */
  if(isActionCard(card)) d += (defSide && defSide.defActionBuff) || 0;

  /* AND THE CARD'S OWN, gated on a property of the INCOMING attack (v3.24).
     "This gets +1{d} while defending a weapon attack" is answerable only
     where the attack is known, so the caller hands it in — the same split
     `heroHit` and the wall itself already keep. Absent, the buff does not
     apply: a defender must never block for more than it prints because a
     caller forgot to say what it was defending. */
  const self = card ? P.fxParse(card).defSelf : null;
  /* A DESTROYED PIECE IS NOT THERE, so its static does not apply. `gearDef`
     already answers 0 for one, and without this the buff would lift that
     back to 1 — a piece that has left the arena blocking for a point.
     Found by driving it, not by a drill. */
  if(self && !(card && card.destroyed)){
    /* A MULTIPLIER, NOT A GATE (v4.48). `defSelf.per` carries a COUNT
       where every sibling carries a condition, so `defSelfMet` must not be
       asked: it answers FALSE for a `when` it does not know (v3.26), which
       would read the whole clause as zero. Big Blue Sky is the pool's only
       record — "+1{d} for each blue card you've pitched this turn". */
    if(self.per) d += self.amt * defPerCount(self.per, defSide);
    else if(defSelfMet(self, defSide, opts)) d += self.amt;
  }
  if(card && !card.destroyed)
    for(const k of P.fxParse(card).conds || [])
      if(k && k.op && k.op[0] === "defBuff" && defCondMet(k.cond, defSide, opts)) d += +k.op[1] || 0;

  /* A CHAIN-SCOPED SHIFT ON THIS PARTICULAR DEFENDER (v3.89, signed at
     v3.90). Two pool cards move one named defender's defence for the rest
     of the combat chain and they move it in OPPOSITE directions:

       Shred            "target card defending an Assassin attack gets
                         -2{d} this combat chain"
       Washed Up Wave   "if that card has watery grave, this gets +2{d}"

     SO THE ENTRY IS SIGNED AND THE FIELD IS NOT CALLED A DEBUFF. It was
     `defDebuff` for one version, and a field named for one direction that
     also carries the other is the same-name-different-meaning trap this
     project polices in `KNOWN_COLLISIONS`.

     KEYED BY UID, because both cards TARGET: a second defender of the
     same name is a different object and keeps its printed value.

     `defSide` is already the CONTROLLER of the card being valued, which
     is where the shift is held, so no caller can forget to say — the same
     reason Lyath's grant lives there (v3.78).

     IT ACCUMULATES rather than being assigned, or a second source on the
     same defender is silently dropped. The FLOOR below is what stops a
     negative: a defender blocking for less than nothing would ADD damage
     to the swing, which no printed text grants. */
  for(const e of (defSide && defSide.defMod) || [])
    if(e && card && e.uid === card.uid) d += e.d;

  return Math.max(0, d);
}

/* WHAT HOLDS A TEMPERED PIECE UP AS THE CHAIN CLOSES (v8.16, P7b) — its {d} over its worn base, read by
   `defendValue` with base 0: Unity's "+1{d} until end of turn" (with the link's hand-defender count), a static
   like Basalt Boots' Seismic Surge or Mournful Casket's ally, a turn-scoped `defMod` (Stonewall Impasse's clash).
   Not "while defending a weapon attack": the chain has closed. `game.gearBlockApply`'s second argument; every
   caller that wears a wall passes it (judge `strike`, the trainer's wall, `fileWall`). */
function temperHold(defSide, piece, handDefenders, turn){
  return defendValue(defSide, piece, {base: 0, handDefenders: handDefenders || 0, weaponAttack: false, atkCard: null, turn});
}

/* ONE DESCRIPTION OF THE OPTIONAL-COST OFFER (v3.20).

   The spec was written out at the `execute` queue site, and building the
   LEAVE half of "enters or leaves the arena" would have made a second
   copy, and fixing Condemn a third. Three hand-copied spec literals is
   the no-mirror rule broken inside one file — the shape this project
   deleted 51 times over at v2.20.

   THE UID IS THREADED HERE AND ONLY WHEN THE CARD ASKS FOR IT.
   `fxParse` memoizes on name|pitch, so the parse cannot carry a uid; and
   setting `notUid` unconditionally would quietly exclude the source from
   the cards whose text never prints "another". */
/* THE PAY-COST TWIN OF `optCostSpec` (v3.33). One description of the
   offer, so the two queue sites that raise it cannot drift — the same
   reason v3.20 collapsed three optCost literals into one builder.

   `avail` is deliberately LEFT OUT: `openPrompt` fills it from the asked
   seat's own resources, which is what keeps the sheet honest about who is
   paying. `pay` is what `applyPrompt` returns for the caller to charge —
   this module runs no effects and takes no resources. */
/* ---- WHICH PERMANENTS A TARGETED JAB MAY NAME (v4.38) ---------------

   > "Target DAGGER YOU CONTROL that isn't on the active chain link …"
   >                                              — DANGER DIGITS

   THE ONE READER, so the offer, the legality on both boards and the
   resolution cannot disagree about what is a legal target — the shape
   `fusionOffer`, `chargeOffer` and `wardBearers` all keep.

   BOTH ZONES, ALWAYS (v3.55, v3.33). A dagger is a Weapon and lives in
   the GEAR zone, but the printed subject is read through `optFilter`,
   whose closed list also answers for "ally" — which is a board entry. A
   scan of either zone alone finds nothing for half the family, and
   `sweepArena` had to be told the same thing (v3.07).

   `promptFilter` IS THE MATCHER, never a second `tt` test: the subject
   was read into a prompts.js filter by `optFilter`, and two matchers for
   one subject is where the drift starts (v3.53).

   A DESTROYED PIECE IS NOT A TARGET. It is marked where it is destroyed
   and filed when the resolution ends (v4.79), so inside that resolution it
   is still sitting in the zone.

   AND THE EXCLUSION IS STRUCTURAL, NOT A PRINTED FIELD. "Isn't on the
   active chain link" is the card the attack was declared with, so the
   uid comes from the CALLER — `fxParse` memoizes on `name|pitch` and a
   uid baked into the parse names whichever copy parsed first (v3.20's
   `notUid`). A caller that says nothing excludes nothing, which is the
   faithful reading when there is no chain link at all. */
/* THE PAYMENT COMES OUT OF THAT HAND (azalea-gravy-3), for `arsNoOpWhy` below. Death Dealer's
   {r} is raised by pitching, and a seat holding ONE card, the arrow, could
   only pay by pitching the arrow it was about to put: the question above is
   asked before the payment, so it said yes, and the seat activated it every
   turn for ~650 turns. `cost` is the caller's answer (`effCost` with the
   game's half; a caller that names none asks only the old question). It is
   v4.91's `addCostWhy` one payload over: the fewest arrows a payment can
   spend is "everything else first, highest pitch first", and the put is
   refused only when EVERY payment leaves none. A cost the hand cannot raise
   at all is the cost check's own refusal, so this answers null for it. */
function arsPayEatsWhy(sd, ap, cost, nm){
  if(!(cost > 0)) return null;
  const want = promptFilter(ap.filter || {});
  const held = P.handFree(sd, null);
  const byPitch = (a, b) => ((b && b.pitch) || 0) - ((a && a.pitch) || 0);
  let need = cost - (sd.res || 0);
  if(need <= 0) return null;
  for(const c of held.filter(x => !want(x)).sort(byPitch)){ if(need <= 0) break; need -= (c.pitch || 0); }
  const arrows = held.filter(want).sort(byPitch);
  let spent = 0;
  while(need > 0 && spent < arrows.length){ need -= (arrows[spent].pitch || 0); spent++; }
  if(need > 0 || arrows.length - spent >= 1) return null;
  const noun = (ap.filter && ap.filter.tt) || "card";
  return nm + ": " + sd.name + " would have to pitch the only " + noun + " in hand to pay for it";
}
/* ---- AN ARSENAL ABILITY WITH NOTHING TO DO (v5.00) ----------------------
   v4.59's paid-no-op refusal asked about a PICK, and the three activation
   lines whose whole payload is the ARSENAL never open one: Death Dealer
   ("{r}: If you have no cards in your arsenal, you may put an arrow card from
   your hand face-up into your arsenal. If you do, draw a card"), Bull's Eye
   Bracers (the same put, priced by DESTROYING ITSELF) and Azalea's own
   ability ("0: Put a card from your arsenal on the bottom of your deck. If
   you do, …"). So the seat paid {r}, or shattered the Arms piece, or spent
   Azalea's once-per-turn — and the payload's own gate then did nothing.
   Found by READING self-play feeds: an Azalea game repeated it every turn.

   v2.04's mirror, which v4.49 states in as many words: a PAID cost that
   does nothing is the player losing value for a play the rules should have
   refused. Azalea's costs no resource and its go again refunds the action
   point, so what it spends is the ONCE-PER-TURN — and Call in the Big Guns
   puts an arrow face up later in the same turn, which is exactly when the
   ability would have done something (Fai's refusal at v4.59 counts the
   allowance as a cost for the same reason).

   ONLY A WHOLE PAYLOAD. An ability that also does something else is not a
   no-op, so any other op or a gate refuses nothing here. The questions are
   the SAME the queue site and `arsCycle` ask (`arsEmpty`/`arsFree`, then
   `promptFilter` over the hand), so the refusal and the resolution cannot
   disagree. Module-level beside `jabTargets`, because both boards call it
   and the trainer reaches it as `DawnEffects.arsNoOpWhy`. */
function arsNoOpWhy(sd, ab, cost){
  if(!sd || !ab || typeof ab.name !== "string") return null;
  const fx = P.fxParse(ab);
  if((fx.conds || []).length) return null;
  const ops = fx.ops || [];
  const nm = ab.name.replace(/ — (?:ability|hero power)$/, "");
  const ap = fx.arsenalPut;
  if(ap && !ops.length){
    if(ap.needEmpty ? !arsEmpty(sd) : !(arsFree(sd) > 0))
      return ap.needEmpty
        ? nm + " needs an empty arsenal, and " + sp(sd) + " arsenal holds a card"
        : nm + ": " + sp(sd) + " arsenal is full";
    if(!(sd.hand || []).some(promptFilter(ap.filter || {})))
      return nm + ": " + sp(sd) + " hand holds no " + ((ap.filter && ap.filter.tt) || "card")
           + " to put in the arsenal";
    const _eats = arsPayEatsWhy(sd, ap, cost, nm);
    if(_eats) return _eats;
  }
  if(ops.length === 1 && ops[0][0] === "arsCycle" && !sd.arsenal)
    return nm + ": " + sp(sd) + " arsenal is empty — nothing to cycle";
  /* AND THE TURN (v5.07) — Bravo's "turn a face-down card in your arsenal
     face-up" is the ability's whole payload (its go again only gives back
     the action point it spent), so an empty arsenal, or one already face
     up, pays {r}{r} and the hero's tap for nothing. v5.00 censused the put
     and the cycle and stopped one payload shape short. */
  if(ops.length === 1 && ops[0][0] === "arsTurn" && (!sd.arsenal || sd.arsenal._faceUp))
    return nm + ": " + sp(sd) + " arsenal holds no face-down card to turn";
  return null;
}
function jabTargets(sd, filt, exclUid){
  if(!sd || !filt) return [];
  const ok = promptFilter(filt);
  const out = [];
  for(const gp of (sd.gear || []))
    if(gp && !gp.destroyed && ok(gp) && String(gp.uid) !== String(exclUid))
      out.push({where: "gear", uid: gp.uid, card: gp});
  for(const b of (sd.board || []))
    if(b && b.card && ok(b.card) && String(b.uid) !== String(exclUid))
      out.push({where: "board", uid: b.uid, card: b.card});
  /* A TOTAL ORDER, so two peers replaying one log offer the same list
     (sparring.js's own rule about leaving a tie unbroken). */
  return out.sort((a, b) => String(a.uid) < String(b.uid) ? -1
                          : String(a.uid) > String(b.uid) ? 1 : 0);
}

/* ONE READER OF A `defBuff` PAYLOAD (v4.53).

   `runOps`'s `defBuff` case only LOGS — it says "+N defense to the wall"
   and moves no number, because `runOps` cannot raise ONE named defender.
   So every caller that can receive one has to lift it out before calling
   `runOps`, and there were FOUR hand-rolled copies of that filter:
   `activateHandAbility`, the modal cost-rider in `applyAnswer`, the
   trainer's `confirmDefPay`, and `playRx`'s own reaction total. Four
   copies of a filter is how one of them comes to be written `o[1]`
   instead of summed, or omitted entirely — which is exactly what a
   `defBuff` reaching `runOps` unfiltered looks like: a feed line saying
   the wall went up, and a wall that did not (v4.48's Big Blue Sky).

   IT SUMS RATHER THAN TAKING THE FIRST. Two `defBuff` ops in one payload
   are two printed sentences about the same defender; dropping either is
   weaker than printed. No pool record prints two today — the premise is
   a drill rather than a sentence. */
/* AND ONE READER OF "WHICH DECLARED DEFENDER IS THIS" (v4.53).

   A card that is DEFENDING can be in three zones at once as far as a uid
   is concerned: in the hand (the wall's non-equipment half), in the gear
   zone (a declared piece), or in the arena (Cosmo's weaponised auras, and
   anything else `judge.targets` can put on a wall). The cost-rider site
   scanned GEAR AND BOARD only, which is right for Washed Up Wave — an
   equipment — and narrower than the family it belongs to, exactly the
   shape v3.33 and v3.55 each cost a card.

   THE HAND IS FIRST because that is where the wall's cards live on both
   boards (`blockH` is uids into the hand), and it is the half the old
   scan could not see at all. */
function defenderByUid(sd, uid){
  if(!sd || uid == null) return null;
  return (sd.hand || []).find(x => x && x.uid === uid)
      || (sd.gear || []).find(x => x && x.uid === uid)
      || ((sd.board || []).map(b => b && b.card).find(c => c && c.uid === uid))
      || null;
}

/* the first words of every sheet that may be refused (v9.21): the prompt is addressed to one seat, so "you" is that seat */
const MAY = "You don't have to.";
function defBuffOf(ops){
  return (ops || []).filter(o => o && o[0] === "defBuff")
                    .reduce((a, o) => a + (+o[1] || 0), 0);
}

function payCostSpec(px, card, side){
  /* THE THIRD COST VERB (v3.93) — the price is the piece itself. It is
     still a `pay` sheet, because the shape of the question is identical
     (pay or decline, and the rider resolves only if you pay); what
     changes is what is spent, so the resource cost is 0 and `destroyUid`
     names the permanent. */
  if(px.destroySelf) return Object.assign({
    tag:"pay", side, src:card.name,
    cost:0, ops:px.ops, taps:false, destroyUid:card.uid,
    title:"Destroy " + card.name + "?",
    hint:MAY + " Destroy it and its effect happens; it goes to the graveyard."
  }, px.chooseTo ? {
    /* RULING-B (CR 1.8.3b, quoted at `parser`'s payCost reader): the destroy
       is one of the effects, made "if able" — so a piece already gone never
       lapses the offer, and the rest still resolves. */
    destroyEffect: true,
    hint:MAY + " Its effect happens, and " + card.name + " is destroyed if it is still in play."
  } : {});
  /* A DESTROY CAN RIDE WITH A RESOURCE COST (v4.52) — Silent Stilettos
     prints "you may pay {r}{r}{r}. If you do, DESTROY THIS and gain 1
     action point", so the piece is spent as well as the resources.

     IT REUSES `destroyUid` RATHER THAN A SECOND FIELD, because that is
     already the one description of "this permanent is spent when the
     answer is taken" — `applyAnswer` reads it, and a parallel field
     would be the no-mirror rule broken inside one file (v3.20). Two
     things fall out of that reuse and BOTH are wanted: `applyAnswer`
     destroys the piece only on the accept branch, which is what "if you
     do" says; and `payPolicy`'s `otherPrice` sees a non-resource price
     and DECLINES, which is v4.24's standing rule — a policy with no
     model of board value must not price a Legs piece at zero.

     WHAT DOES NOT FALL OUT IS THE FEED, and `payVerb` is where that is
     fixed: the destroy branch there answered before the cost was ever
     read, so this sheet would have said "destroyed Silent Stilettos" and
     never mentioned the three resources the player actually spent. */
  const alsoDestroys = !!px.selfDestroy;
  return {
    tag:"pay", side, src:card.name,
    cost:px.cost, ops:px.ops,
    taps:!!px.taps, tapUid:px.taps ? card.uid : undefined,
    destroyUid: alsoDestroys ? card.uid : undefined,
    title:"Pay " + px.cost + " for the extra effect?",
    hint: alsoDestroys
      /* THE SHEET NAMES THE WHOLE PRICE. A hint that says only "decline
         and the rider does not resolve" hides half of what accepting
         costs, and in a training sim the sheet is the lesson (v4.24). */
      ? MAY + " Paying also destroys " + card.name + "; it goes to the graveyard."
      : px.taps
      /* SEAT-NEUTRAL ON PURPOSE. A hint CAN be second person (a prompt is
         addressed to one side) but it does not have to be, and the debt
         ledger is a budget rather than a licence. */
      ? MAY + " Paying also taps " + card.name + " until the end of its owner's turn."
      : MAY + " Pay, and the effect printed on the card happens."
  };
}

/* THE MODAL OPTIONAL COST (v3.90) — one description of the offer, for
   `optCostSpec`'s reason (v3.20): the spec written out at each queue site
   is the no-mirror rule broken inside a single file, and there are two
   sites here.

   BOTH BRANCHES CONSUME EXACTLY ONE CARD and the rider asks about THAT
   card, so the keyword and the payload ride on the spec as DATA and
   `applyAnswer` asks — `prompts.js` runs no effects and decides no card
   semantics (v2.34, v3.47). */
function millCostSpec(mc, card, side){
  return {
    tag: "modal", side, src: card.name, optional: true,
    options: [
      {label: "Discard a card", ops: [["selfDiscard", 1]]},
      {label: "Destroy the top card of your deck", ops: [["deckDestroy", 1]]}
    ],
    costRider: {kw: mc.kw, ops: mc.ops, uid: card.uid, trigger: mc.trigger},
    title: "Spend a card for the extra effect?",
    hint: MAY + " The effect happens if the card you spend has " + mc.kw + "."
  };
}

function optCostSpec(oc, card, side, leaving){
  const verb = oc.kind === "banish" ? "Banish" : oc.kind === "destroy" ? "Destroy"
             : oc.kind === "reveal" ? "Reveal" : "Discard";
  /* A REVEAL MOVES NOTHING (v3.33). The card is shown and stays where it
     was — the cost is the information, not the card. `prompts.js` already
     treats a pick with no `to` as a reveal that moves nothing, so the
     field is OMITTED rather than defaulted: sending it to the graveyard
     would spend a card the text never spends. */
  const spec = {
    tag:"pick", side, src:card.name,
    zone:oc.zone,
    filter:(oc.filter && oc.filter.notSelf) ? {...oc.filter, notUid:card.uid} : oc.filter,
    min:0, max:1, ops:oc.ops,
    title:verb + (leaving ? " a card as this one leaves?" : " a card for the extra effect?"),
    hint: oc.kind === "reveal"
      ? MAY + " The card is shown and stays in your hand."
      : MAY + " Do it, and the effect printed on the card happens."
  };
  if(oc.kind !== "reveal") spec.to = (oc.kind === "banish" ? "banish" : "grave");
  /* the card shown is KNOWN to both while it stays in the hand (applyAnswer) */
  else if(oc.zone === "hand") spec.reveal = true;
  /* A DISCARD COST IS STILL A DISCARD (v4.81). `moveCards` files the card
     unstamped, so an optional discard never read as "discarded this turn"
     and never reached the shared discard event. The marker has nothing to
     continue — the rider is `ops`, as it always was. */
  if(oc.kind === "discard") spec.discard = {by: side, self: true, rest: [], conds: [], costRider: null};
  /* "IT" IS THE CARD THAT MOVED (v3.92) — a STAMP the answer applies, not
     ops, for `arsStamp`'s reason (v2.34): this module runs no effects, so
     returning it as ops hands it to `runOps`, which applies it to the
     SOURCE. Opt-in, so every other optional cost keeps its shape. */
  if(oc.banStamp) spec.banStamp = oc.banStamp;
  /* "IF IT'S <CLASS>, …" ABOUT THE CARD THAT MOVED (v6.40) — data the
     answer asks, for the same reason. */
  if(oc.classRiders) spec.classRider = oc.classRiders;
  return spec;
}

/* HEAVE — THE ARSENAL SET THAT PAYS (v3.32).

   Thunder Quake prints, in reminder text on the card and nowhere in the
   database:

     At the beginning of your end phase, if Thunder Quake is in your hand
     and you have an empty arsenal zone, you may pay {r}{r}{r} and put
     Thunder Quake FACE UP into your arsenal. If you do, create 3 Seismic
     Surge tokens.

   ONE BODY, BOTH BOARDS. The gate, the payment, the face-up put and the
   mint are card semantics; WHERE the player is asked is the turn
   structure's business, and both boards already pause at the arsenal step
   (judge's `arsenalFor`, the trainer's `mode:"arsenal"`).

   IT IS OFFERED AT THE ARSENAL STEP, NOT AT THE BEGINNING OF THE END
   PHASE, and that is a deliberate, stated approximation. CR 4.4.1 gives
   nobody priority in the end phase, so the only place a choice can be put
   to a player there is a pause the turn structure already owns — and this
   effect IS an arsenal set: it requires an empty arsenal and it fills the
   arsenal, so the step it lands in is the one it competes with. The one
   observable difference is a hand-sweep (Inertia) firing first, which
   already precedes the ORDINARY arsenal set on both boards, so heave is
   treated no differently from the thing it is. CR 4.1.8a hands the order
   of simultaneous triggers to the turn player and this engine does not
   model that choice; recorded rather than papered over.

   FACE UP IS A DIFFERENT EVENT from the normal face-down set (v2.33), and
   the stamps are the ones the arsenal machinery already reads. */
/* `uid` is optional and NAMES A CARD. Without it the first eligible card
   in hand is offered, which is the whole answer while Thunder Quake is the
   pool's only heave printing — but a hand holding two of them would then
   have the second permanently unreachable, and `heave` checks its uid
   against whatever this returned. A card the player cannot choose is the
   same defect as a dead button. */
/* HEAVE (P5g2): offered in hand at the end phase, only with the resources and an arsenal the card can go into
   face-up.
   CR 8.3.18 (verbatim): "Heave is a hidden triggered ability. Heave is written as "Heave N" which means "While this
   is in your hand, at the beginning of your end phase, you may pay N {r} and put this face-up into your arsenal. If
   you do, create N Seismic Surge tokens.""
   CR 8.3.18a (verbatim): "If a player pays the cost to pay the resource point cost and put the card with Heave
   face-up into their arsenal, the player is considered to have heaved and the card is considered to have been
   heaved."
   CR 8.3.18b (verbatim): "A player cannot heave if they cannot pay the resource point cost or put the card with Heave
   face-up into their arsenal." */
function heaveOffer(game, seat, uid){
  const sd = ((game.sides || [])[seat]) || {};
  if(!P.arsEmpty(sd)) return null;
  for(const c of (sd.hand || [])){
    if(uid != null && c.uid !== uid) continue;
    const h = P.heaveOf(c);
    if(!h) continue;
    /* AFFORDABLE FROM FLOATING RESOURCES. Pitching for it is not offered:
       CR 4.4.3c sends the pitch zone to the bottom of the deck two steps
       later and CR 4.4.3e fizzles what is left, so a seat that pitched
       here would be paying with cards for a discount it cannot bank. The
       resources it CAN spend are ones it is about to lose anyway. */
    if((sd.res || 0) < h.n) continue;
    return {card: c, uid: c.uid, n: h.n};
  }
  return null;
}

/* Pays for it and performs the put. Returns `{game, msgs, ops}` — the ops
   mint the tokens, and the caller runs them, for the reason `sweepArena`
   and `beginEndPhase` already give: an op is actor-relative and the two
   boards reach `runOps` differently. */
function heave(game, seat, uid){
  const offer = heaveOffer(game, seat, uid);
  if(!offer) return {game, msgs: [], ops: []};
  const sides = game.sides.slice();
  const me = Object.assign({}, sides[seat]);
  me.res = (me.res || 0) - offer.n;
  me.hand = (me.hand || []).filter(c => c.uid !== offer.uid);
  /* THE SAME STAMPS THE FACE-UP ARSENAL MACHINERY ALREADY READS (v2.33).
     `_upTurn` is what makes "this turn" mean this turn.

     HEAVE DOES WHAT THE CARD PRINTS, ON ITS OWN (v4.05). A first attempt
     at firing the trigger split this in two — heave putting the card face
     DOWN and the call site turning it up — and that is the wrong contract
     for a module-level function two boards call: a two-call pairing is
     exactly the kind a caller forgets, and this project's whole ledger is
     made of rules that existed on one board. The card goes up here, and
     the TRIGGER is fired by the call site through the one reader, which
     takes `already` for precisely this case. */
  me.arsenal = Object.assign({}, offer.card, {_faceUp: true, _upTurn: game.turn});
  sides[seat] = me;
  const n = Object.assign({}, game, {sides});
  return {
    game: n,
    /* A COLON, NOT A VERB. The feed names the seat (v2.83) and the seat is
       called "You" on one board and "Bravo" on the other, so any inflected
       verb reads wrong for one of them. */
    msgs: [(me.name || ("seat " + seat)) + ": heave — " + offer.n
      + " paid, and " + offer.card.name + " is set FACE UP in the arsenal."],
    /* THE COUNT IS THE KEYWORD'S PARAMETER, not a literal 3. */
    ops: [["token", "Seismic Surge", offer.n, "self"]]
  };
}

/* ---- THREE REASONS A PERMANENT LEAVES THE ARENA (v4.23) -------------

   `when` is "turn" / "end" — the two printed SCHEDULES — or "empty", the
   state trigger "when this has none, destroy it". All three file the card
   the same way, run the same payout and re-derive the same side flags,
   which is the whole reason `emptyDies` is answered here rather than in a
   second teardown next to the tick that empties the bag.

   AND A SCHEDULE CAN BE BOUGHT OFF. Four pool records print "at the start
   of your turn, destroy this UNLESS you remove a <kind> counter from it",
   and the clause refused whole until v4.23 — so the item never died at
   all, which is a printed drawback skipped. The reprieve rides on the
   `selfDestruct` op (`parser.js`), and it is read off the card here for
   the reason `stillGrants` below is: there is one reader of a printed
   line and this asks it, rather than carrying a second copy on the entry.

   IT IS TAKEN WITHOUT ASKING, and that is a MEASUREMENT rather than a
   convenience. CR 4.2.1 gives nobody priority in the start phase, so
   there is no window a prompt could be answered in (v3.09 settled the
   same question for Bloodrot Pox at the other end of the turn) — and
   measured over the pool, every card that reads a steam counter names its
   OWN permanent ("remove a steam counter from THIS"), so nothing can
   spend the counter this reprieve is holding. Declining is strictly
   dominated: the counter has no other consumer and the permanent dies.
   The feed says which counter was spent either way. */
/* ONE ENTRY OF `hist.playTy` (v5.53): the structured type words, lowercased
   (v2.44), plus Draconic when Fealty's grant made the card one — its own
   clock asks "played a Draconic card this turn" of this record. */
function playTyOf(card){
  const ty = ((card && card.ty) || []).map(t => String(t).toLowerCase());
  if(card && card._drac && ty.indexOf("draconic") < 0) ty.push("draconic");
  return ty;
}

function sweepArena(game, seat, when){
  const sides = (game.sides || []).slice();
  const sd = Object.assign({}, sides[seat]);
  const board = sd.board || [];
  const emptyNow = b => {
    const kind = P.fxParse(b.card).emptyDies;
    return !!kind && !((((sd.counters || {})[b.uid]) || {})[kind] > 0);
  };
  const due = b => when === "empty" ? emptyNow(b) : b.sd === when;
  /* THE REPRIEVE IS PAID BEFORE THE LIST IS DRAWN UP, so a spared card is
     never in `dying` and none of the payout machinery below can see it. */
  const counters = Object.assign({}, sd.counters || {});
  const spared = [];
  const hist = sd.hist || {};
  const dying = board.filter(b => {
    if(!due(b)) return false;
    const op = (P.fxParse(b.card).ops || []).find(o => o[0] === "selfDestruct" && o[2]);
    const sp = op && op[2];
    if(!sp) return true;
    /* A TURN-RECORD REPRIEVE (v5.53) — Fealty: "if you haven't created a
       Fealty token or played a Draconic card this turn, destroy this". Any
       one of the printed reasons spares it, and nothing is paid. Asked of
       the CONTROLLER's record, which is still this turn's: the sweep runs
       at the beginning of their own end phase. */
    /* A NAME IN THE CONTEXT OF CREATING IT NAMES THE KIND, NOT THIS OBJECT (P5e2): "if you haven't created a Fealty
       token" asks the turn's record of tokens made by that name (`made: "self"` reads the card's name), never this
       Fealty. Driven in test/fealty.test.js.
       CR 2.12.3b (verbatim): "If the rules text specifies the name and/or moniker of another object in the context of
          creating it, it refers to a hypothetical object with defined properties, including that name. Otherwise, if
          the rules text specifies the name and/or moniker of another object it refers to any existing object with
          that name and/or moniker." */
    if(sp.spare){
      const name = norm(b.card.name);
      const kept = sp.spare.find(a =>
        a.made ? (hist.madeNames || []).indexOf(a.made === "self" ? name : norm(a.made)) >= 0
        : a.playedCls ? (hist.playTy || []).some(ty => (ty || []).indexOf(a.playedCls) >= 0)
        : false);
      if(!kept) return true;
      spared.push({b, why: kept.made ? "a " + b.card.name + " token was created this turn"
                              : "a " + kept.playedCls[0].toUpperCase() + kept.playedCls.slice(1) + " card was played this turn"});
      return false;
    }
    const bag = counters[b.uid] || {};
    if((bag[sp.kind] || 0) < sp.n) return true;
    counters[b.uid] = Object.assign({}, bag, {[sp.kind]: (bag[sp.kind] || 0) - sp.n});
    spared.push({b, sp, left: (bag[sp.kind] || 0) - sp.n});
    return false;
  });
  if(!dying.length && !spared.length) return {game, fired: [], msgs: [], ops: [], src: ""};
  sd.counters = counters;
  const msgs = [], fired = [], ops = [], payers = [];
  for(const {b, sp, left, why} of spared)
    msgs.push(why ? b.card.name + " stays — " + why + "."
                  : b.card.name + " pays a " + sp.kind + " counter and survives — " + left + " left.");
  if(!dying.length){
    sides[seat] = sd;
    return {game: Object.assign({}, game, {sides}), fired, msgs, ops, src: payers.join(", ")};
  }
  const kept = board.filter(b => dying.indexOf(b) < 0);
  for(const b of dying){
    fired.push(b.card.name);
    /* WHAT A DEPARTING CARD PAYS OUT, from two places, and the two are
       different printed sentences rather than two readings of one:

         onLeave           "when this leaves the arena, X" — a trigger
         ops AFTER the     "at the start of your turn, destroy this,
         selfDestruct       THEN X" — the schedule's own payout

       Taking the ops after the destroy rather than all of them is what
       keeps an on-play static out of the payout: Pyroglyphic Protection
       reads `[arcShield 3, selfDestruct turn]`, so its shield is not
       re-granted on the way out, while Might reads `[selfDestruct turn,
       buffNext 1]` and pays. Printed order does the work — no card is
       named here and no kind is stored on the entry.

       `tickSuspense` already pays `onLeave` when a counter runs out; a
       card leaving on its own printed clock has left the arena just as
       much, so it pays here too rather than only under the keyword that
       happened to be built first. */
    const f = P.fxParse(b.card);
    const di = (f.ops || []).findIndex(o => o[0] === "selfDestruct");
    /* AND "WHEN THIS IS DESTROYED, X" (v6.42) — the schedule destroys it,
       so its own destroy line pays (the special Runechants' token). */
    const pay = [...(di >= 0 ? f.ops.slice(di + 1) : []), ...leavePayout(b.card, sd), ...(f.onDestroy || [])];
    /* THE LEAVES HALF of "when this enters or leaves the arena" (v3.20).
       It queues rather than resolves, because the cost is a CHOICE — and
       it goes out as a `pickPrompt` op rather than onto `promptQ`
       directly, because `sweepArena` is pure and returns its payload for
       the caller to run. That is the same contract `tickSuspense` keeps,
       and it is what lets both boards call this one body.

       THE EXCLUSION IS LOAD-BEARING RIGHT HERE. `sd.grave` below already
       holds the departing card by the time these ops run, so a Sigil of
       Silphidae asking for "another aura from your graveyard" is looking
       straight at itself. `notUid` is what stops it eating itself for a
       free point of arcane damage. */
    const oc = f.optCost;
    if(oc && oc.trigger === "entersLeaves")
      pay.push(["pickPrompt", optCostSpec(oc, b.card, seat, true)]);
    /* ---- A DESTROYED ALLY HAS DIED (v3.47) --------------------------
       "Destroy" and "dies" are the same event for a living object: the
       ally is put into the graveyard, so "when this dies" fires. Oysten
       is the pool's only death trigger and this became reachable the
       moment something could stamp an ally with a clock — Scuttle Toes
       untaps one and destroys it at the beginning of the end phase, which
       is exactly this sweep.

       GATED ON `isAlly`, not on the op's presence. "Dies" is printed
       about a LIVING object; an aura or an item on the same clock is
       destroyed but does not die, and reading the trigger off anything
       that happened to print one would be inventing a rule the CR does
       not have. The parser only sets `onDeath` where a card says so, so
       this is belt and braces — and the belt is the one the rules use.

       No seat is borrowed here: the sweep runs in the CONTROLLER's own
       end phase, so the actor is already the right one. */
    if(G.isAlly(b) && (f.onDeath || []).length) pay.push(...f.onDeath);
    ops.push(...pay);
    if(pay.length) hear({k:"paid", src:b.card.name, ops:pay});
    if(pay.length && !payers.includes(b.card.name)) payers.push(b.card.name);
    msgs.push(b.card.name + (when === "turn"
      ? " crumbles at the top of the turn."
      : when === "empty"
      ? " has no counters left — it is destroyed."
      : " is destroyed at the beginning of the end phase.")
      + (pay.length ? " It pays out as it goes." : ""));
  }
  sd.board = kept;
  /* A STOLEN PERMANENT DIES INTO ITS OWNER'S GRAVEYARD (v4.74). Its
     controller's trigger is paid above — CR's "when this dies" belongs to
     whoever controls it — but the card goes home. */
  const away = b => b.owner != null && b.owner !== seat;
  /* AND A TOKEN IS FILED NOWHERE (v5.16): it ceases to exist as it leaves
     the arena. This sweep was the writer behind most of QUEUE item 3's
     graveyards of Might, Vigor and Embodiment of Earth. */
  const filed = dying.filter(b => !P.ceasesToExist(b.card));
  sd.grave = [...filed.filter(b => !away(b)).map(b => Object.assign({}, P.offArenaFace(b.card), {_gy: game.turn})), ...(sd.grave || [])];
  for(const b of filed.filter(away)){
    const c = Object.assign({}, P.offArenaFace(b.card), {_gy: game.turn}); delete c._owner;
    sides[b.owner] = Object.assign({}, sides[b.owner], {grave: [c, ...((sides[b.owner] || {}).grave || [])]});
  }

  /* WHAT THE DEPARTING CARD WAS HOLDING UP GOES WITH IT. `arcShield` and
     `lifeLock` are side fields rather than properties of the card, so
     removing the card does not remove the effect. They are a CACHE of a
     board fact, so the honest move is to re-derive them from whatever is
     still in play rather than to decrement them.

     ASK THE CARD THROUGH `fxParse`, NEVER A SECOND REGEX. Both of the
     hand-rolled tests this inherited from the trainer were always FALSE,
     each for its own reason, and each was invisible because being wrong
     in that direction only ever tore an effect down early:

       arcShield   matched "prevent N arcane damage that source", a
                   wording upstream STOPPED PRINTING. `classifyClause`
                   levels both forms ("...or N of that damage") and this
                   copy was never told — v3.00's drift, in a predicate
                   instead of in a card.
       lifeLock    scanned the BOARD for Reaping Blade, which is a Sword
                   and lives in `gear`. So any aura crumbling at the top
                   of Viserai's turn silently unlocked life-gain while
                   his sword was still equipped.

     A predicate that answers a card question by re-reading the card text
     is the no-mirror rule broken one level down: there is one reader of a
     printed line, and this asks it. */
  const stillGrants = op => {
    const live = [...kept.map(b => b.card),
                  ...(sd.gear || []).filter(P.abilitiesLive)];
    return live.some(c => {
      if(!c) return false;
      const f = P.fxParse(c);
      return [...(f.ops || []), ...((f.conds || []).flatMap(x => x.ops || []))]
        .some(o => o[0] === op);
    });
  };
  if(sd.arcShield && !stillGrants("arcShield")){ sd.arcShield = 0; msgs.push("The arcane shield goes with it."); }
  if(sd.lifeLock && !stillGrants("lifeLock")) sd.lifeLock = false;

  sides[seat] = sd;
  return {game: Object.assign({}, game, {sides}), fired, msgs, ops, src: payers.join(", ")};
}

/* ---- FREEZE LIFTS AT THE START OF THE FREEZING PLAYER'S TURN --------

   "until the start of your next turn", where "your" is whoever played
   Cold Snap. The mark records that seat rather than a turn number, and
   this clears the marks belonging to `seat` wherever they landed — which
   is why no turn arithmetic is involved. That matters: judge.js counts
   `turn` in player-turns and the trainer counts only your own, so a
   stored deadline would mean two different things on the two boards.

   Pure and out here for the same reason `thawFrost` and `tickSuspense`
   are: a schedule written into one board's turn boundary is a schedule
   the other board does not have. */
/* IS IT THE OTHER SEAT'S TURN? One expression, two callers — the `foeTurn`
   condition and the `foeTurn` activation gate ask the identical question,
   and a second copy of it is how `activateIfOk` came to answer with the
   trainer's vocabulary in the first place.

   `turnPlayer`/`actor` is the CR machine's answer and rides on every state
   through `withPriority` (v2.27). The mode test is the fallback for a
   state built without the priority fields — every drill that hand-rolls
   one — and is the ONLY phase read left in this file. */
const foeTurnNow = s => (s && s.turnPlayer != null && s.actor != null)
  ? s.turnPlayer !== s.actor
  : (s && (s.mode === "block" || s.mode === "foeturn"));

/* IS THIS CARD'S HAND ABILITY LIVE RIGHT NOW? (v3.05)

   Module scope, not inside `makeEffects`, because it is a QUESTION and
   `judge.legal` has to be able to ask it — `legal` is pure and holds no
   effects context. Same reasoning that put `activateIfOk` out here.

   It reads the ACTING side off the state, so a caller asking about a
   particular seat passes `{...g, actor: seat}`. */
/* AND IT SAYS WHY (v5.14). `handAbilityWhy` is the body and answers the
   refusal as a sentence; `handAbilityOK` is its negation, so the boolean
   the trainer dims a tile on and the sentence judge refuses with cannot
   disagree (`playZoneWhy` / `playableFromZone`'s shape, v4.91). The
   generic wording stays for the cases that had it; only the wall gets its
   own words, because "can't be activated right now" names nothing. */
function handAbilityWhy(s, c){
  const busy = (c && c.name || "this") + "'s ability can't be activated right now";
  if(!s || !c || s.over) return busy;
  const fx = P.fxParse(c), ha = fx.handAbility;
  if(!ha) return c.name + " prints no ability to activate";
  const sd = (s.sides || [])[s.actor || 0] || {};
  if(ha.oncePerTurn && ((sd.hist || {}).handAb || {})[c.uid]) return busy;
  /* THE WHOLE GATE, not one case of it. The trainer's original asked only
     `activateIf.kind === "defending"` — the one restriction its own pool
     card prints — so any other, including v3.04's `unreadable`, slipped
     straight through. */
  if(fx.activateIf && !activateIfOk(s, fx.activateIf, c))
    return c.name + " can't be activated — " + fx.activateIf.why;
  /* A DECLARED DEFENDER IS ON THE COMBAT CHAIN, NOT IN THE HAND (v5.04,
     v5.14). "Discard THIS" spends the card itself, so a card in the wall
     cannot pay it: the declaration is fixed (CR 7.3.2b), and paying would
     withdraw the block for value — Arcane Twining's amp, Agile Windup's
     Agility, Reaper's Call's mark — with the damage step then skipping
     the card that left. v5.04 censused the hand readers and missed this
     door, because it asks about the card's OWN uid rather than the free
     hand. Rally the Coast Guard's "discard A card" spends a DIFFERENT
     card and is gated "while this is defending", so it stays legal; the
     next test is its own. */
  if(ha.cost === "self" && P.isDeclaredDefender(sd, c.uid))
    return c.name + " is defending this chain link — discarding it would withdraw the block";
  /* a cost you cannot pay is not an option — "discard a card" needs
     another card that is not itself committed to the block */
  if(ha.cost === "card" && !P.handFree(sd, c).length)
    return busy;
  return null;
}
function handAbilityOK(s, c){ return !handAbilityWhy(s, c); }

/* ---- IS THIS PRINTED ACTIVATION GATE SATISFIED? (v3.04) --------------

   `fx.activateIf` is the "Activate this only …" line, and one reader for
   it has existed since v2.71 — inside `Battle`, where `judge.js` could
   not reach it. That is the shape this cycle keeps finding: phantasm's
   pop, the graveyard zone rule, the arena-departure schedule, and now
   every printed activation gate.

   TWO OF THE SIX CASES ASKED `s.mode`, WHICH IS THE TRAINER'S VOCABULARY
   AND A TRAP AT THE TABLE. judge.js seeds `mode` into its opening state
   and never writes it again, so a straight port would answer FALSE for
   `defending` and `foeTurn` in every step of every table game — the
   advisor was one line from shipping exactly that in v2.83. Both are
   asked of the CR machine here, with the mode test kept as the fallback
   for a state built without the priority fields (every drill that
   hand-rolls one).

   `defending` is asked of the CARD, not of the phase: "activate this only
   while THIS CARD is defending" (Rally the Coast Guard). Reading the
   phase alone would let any card in hand answer yes while the hero
   happened to be blocking with something else. */
/* DOES THIS SEAT CONTROL AN ATTACK OF THIS CLASS ON THE COMBAT CHAIN?
   (v4.94.) Two records hold the chain's attacks and both are read:

     the RESOLVED links on `chain`, each stamped at `linkPayload` with the
       attack's structured type array and the seat that declared it — the
       strip used to keep only a name and an image, which is why
       `controlPow` could only ever ask the live attack;
     the OPEN link, `pend`, which is on the chain from its declaration
       (CR 7.2) and joins the strip only when it resolves (v3.99).

   An arcane display entry is not a link (v4.39), so the kind is tested.
   The class is matched against the STRUCTURED array, lowercased (v2.39),
   so a card NAMED for a class claims nothing. A link with no stamp — off
   an older wire — answers no: weaker than printed and visible. */
function chainAtkOf(game, seat, cls){
  const want = P.norm(cls || "");
  if(!want || !game) return false;
  const hasCls = ty => (ty || []).some(t => P.norm(t) === want);
  for(const l of (game.chain || []))
    if(l && l.kind === "atk" && l.by === seat && hasCls(l.ty)) return true;
  const pd = game.pend;
  if(pd && pd.card && (pd.by == null ? (game.actor || 0) : pd.by) === seat && hasCls(pd.card.ty))
    return true;
  return false;
}

function activateIfOk(game, gate, card){
  if(!gate) return true;
  const s = game, i = s.actor || 0, sd = (s.sides || [])[i] || {};
  const k = gate.kind;
  if(k === "atkNamed")   return ((sd.hist || {}).atkNames || []).includes(P.norm(gate.name || ""));
  if(k === "hits")       return (s.chain || []).filter(l => l.dmg > 0).length >= gate.n;
  if(k === "boosted")    return (s.boostChain || 0) > 0;
  /* WHAT YOU CONTROL — the arena and your equipment, PLUS the attack
     currently on the combat chain. RULING (user, 2026-08-08): that last
     part is what makes a chest piece paying you for a big swing reachable
     at all; board+gear alone left Kayo with nothing above 3. Only the LIVE
     attack counts, not resolved links — the chain history keeps a name and
     an image, not the card. */
  if(k === "controlPow") return [...(sd.board || []).map(b => b && b.card), ...(sd.gear || []),
                                 ...(s.pend && s.pend.card && (s.pend.by == null ? i : s.pend.by) === i ? [s.pend.card] : [])]
                                .some(x => x && (x.power || 0) >= gate.n);
  /* ASKED OF THE CARD, NOT THE PHASE. "Activate this only while THIS CARD
     is defending" (Rally the Coast Guard) — so the question is whether it
     is in the declared wall, which both boards keep on the side. Reading
     the phase instead would let a card in hand answer yes while the hero
     happened to be blocking with something else, which is the ability
     escaping the one restriction it prints. */
  if(k === "defending"){
    if(!card) return false;
    const dec = [...(sd.blockH || []), ...(sd.blockG || [])];
    return dec.includes(card.uid) || dec.includes(String(card.uid));
  }
  if(k === "foeTurn") return foeTurnNow(s);
  /* "IF YOU'VE PLAYED A <NAME> THIS TURN" (v4.89). The parser has read
     this since Quick Clicks was dealt and NOTHING here answered it, so it
     fell through to the `return true` below: Quick Clicks (its next attack
     gets GO AGAIN, an action point) and Swiftstrike Bracers (+2{p}) were
     activatable with no Nimblism played, in Azalea's and Briar's lists.
     The record is `hist.playNames`, cleared at the turn boundary (CR
     4.4.4), which is the whole of "this turn". */
  if(k === "playedNamed") return ((sd.hist || {}).playNames || []).includes(P.norm(gate.name || ""));
  /* "IF YOU'VE PLAYED A CARD FROM A BANISHED ZONE THIS TURN" (P6, v8.14) — Seven Sin Nebula:
     `hist.banPlay`, counted where a played card leaves the banished zone. */
  if(k === "banPlayed")  return ((sd.hist || {}).banPlay || 0) > 0;
  /* "IF YOU CONTROL AN AURA OF <KEYWORD>" (v4.89) — Stand Strong; the
     same reader Full of Bravado's printed condition asks. */
  if(k === "auraOf")     return controlsAuraOf(sd, gate.kw);
  /* "IF YOU CONTROL A <CLASS> ATTACK" (v4.94, ruling 2026-10-04): any
     attack of YOURS on the combat chain, resolved links included — Scorpio
     reads a Lightning attack at link 1 from link 3. `chainAtkOf` is the
     one reader. */
  if(k === "ctrlAtkOf")  return chainAtkOf(s, i, gate.cls);
  /* AN UNREAD RESTRICTION REFUSES. `parser.js` files a printed "Activate
     this only …" whose condition it cannot read as `unreadable` rather
     than leaving the gate undefined, and the fallthrough below used to
     wave it through — which is the ability escaping the one limit it
     prints. v2.04 settled the same question for costs: inert, never free. */
  if(k === "unreadable") return false;
  /* …AND SO DOES A KIND NOBODY ANSWERED (v4.89). This was `return true`,
     and `playedNamed` lived in it for as long as the parser emitted it:
     a gate the parser READ and the evaluator never asked is the same
     escape as one nobody read, and harder to see, because the clause
     reports as read. `ACT_IF_KINDS` is the census, and a drill fails the
     day the parser emits a kind with no branch here. */
  return false;
}
const ACT_IF_KINDS = ["atkNamed", "hits", "boosted", "controlPow", "defending", "foeTurn", "ctrlAtkOf",
                      "playedNamed", "banPlayed", "auraOf", "unreadable"];

/* "PLAY THIS ONLY IF …" — ONE EVALUATOR, BOTH BOARDS (v4.90).

   `fx.playIf` is a GATE, not an effect (RULING 2026-07-25), and it was
   answered by a closure inside the trainer's `Battle` and NOWHERE ELSE.
   `judge.legal` never read it, so at the table Bear Hug ×3, Run Roughshod
   and Duty Bound Blitz were playable against their own printed first line
   — sev-3 "illegal play allowed", in Kayo's and Boltyn's lists, and the
   self-play ladder has played them that way since the table existed.
   v3.01's shape, and the trainer's copy also ended `: true`.

   Actor-relative: `game.actor` is whoever is playing, and their build is
   the one `pow6`/`zonePow` reads Kayo's clause 2 off. */
const PLAY_IF_KINDS = ["pitchPow", "discardPow", "soulPitch", "notMarked", "unreadable"];
/* "you've DISCARDED a card with N or more {p} this turn" — a discard, not
   a graveyard census: an attack reaches the graveyard AT DECLARATION, so
   without `_disc` any big attack already played would satisfy it, and one
   would satisfy it for itself. The ONE body: judge's and the trainer's
   effects contexts both hand this to `execute` as `had6ThisTurn`, where
   each used to write its own copy. */
function discardedPowThisTurn(game, n){
  const i = (game && game.actor) || 0;
  const sd = ((game && game.sides) || [])[i] || {}, b = ((game && game.builds) || [])[i] || {};
  return (sd.grave || []).some(c => c && c._gy === game.turn && c._disc && P.zonePow(c, b) >= (n == null ? 6 : n));
}
const had6ThisTurn = game => discardedPowThisTurn(game, 6);
function playIfOk(game, card){
  const pif = card && P.fxParse(card).playIf;
  if(!pif) return true;
  const i = (game && game.actor) || 0;
  const sd = ((game && game.sides) || [])[i] || {}, b = ((game && game.builds) || [])[i] || {};
  if(pif.kind === "pitchPow")   return (sd.pitch || []).some(c => c && P.zonePow(c, b) >= pif.n);
  if(pif.kind === "discardPow") return discardedPowThisTurn(game, pif.n);
  /* "…has been put into your soul THIS TURN" — an EVENT, not the soul's
     contents (v5.40). The trainer's copy asked whether ANY card of the
     colour was in the soul, so one charged on an earlier turn opened the
     gate for the rest of the game; v4.90's turn stamp asked whether one
     put in this turn was STILL there, so banishing it to Boltyn's ability
     shut the gate. `hist.soulPut` is the event, cleared at CR 4.4.4. */
  if(pif.kind === "soulPitch")  return P.soulPutThisTurn(sd, pif.pitch);
  /* Lay Low (v6.47): "If you are marked, you can't play this." */
  if(pif.kind === "notMarked")  return !sd.marked;
  /* `unreadable`, and any kind nobody answered: inert, never free (v2.04,
     v4.89's `activateIfOk` one gate over) */
  return false;
}

/* DO YOU CONTROL AN AURA OF <KEYWORD>? (v4.89) — one reader for both
   printed spellings of the question: a CONDITION ("When this attacks or
   defends, if you control an aura of suspense", Full of Bravado) and an
   ACTIVATION GATE (Stand Strong). The aura must CARRY the keyword, which
   is `printedKw` (v2.84); the old inline test asked `hasKw`, which also
   answers for an aura that merely mentions it. Measured over the pool the
   two agree on every aura that can reach a board, so nothing moves today. */
function controlsAuraOf(sd, kw){
  return ((sd && sd.board) || []).some(b => b && b.kind === "aura" && b.card && P.printedKw(b.card, kw));
}

function thawFreeze(game, seat){
  const sides = (game.sides || []).slice();
  const names = [];
  for(let i = 0; i < sides.length; i++){
    const sd = Object.assign({}, sides[i]);
    let touched = false;
    if(sd.arsenal && sd.arsenal._frozenBy === seat){
      const a = Object.assign({}, sd.arsenal); delete a._frozenBy;
      sd.arsenal = a; names.push(a.name); touched = true;
    }
    if((sd.board || []).some(b => b && b._frozenBy === seat)){
      sd.board = sd.board.map(b => {
        if(!b || b._frozenBy !== seat) return b;
        const e = Object.assign({}, b); delete e._frozenBy;
        if(e.card){ e.card = Object.assign({}, e.card); delete e.card._frozenBy; names.push(e.card.name); }
        return e;
      });
      touched = true;
    }
    if(touched) sides[i] = sd;
  }
  if(!names.length) return {game, thawed: []};
  return {game: Object.assign({}, game, {sides}), thawed: names};
}

/* ---- CR 4.4.2 — THE BEGINNING OF THE END PHASE, FOR ONE SEAT (v3.17) --
   ONE description of the event, called by both boards, seat-relative.

   It was not one description, and that cost three rules. `beginEndPhase`
   existed in the trainer and held Inertia and the arena sweep; three MORE
   beginning-of-end-phase events sat OUTSIDE it, inline in `endTurn`, each
   written against `you(n)` — so they ran for seat 0, on one board, and the
   table had none of them:

     rust destruction     Talishar prints its own death at 3 counters and
                          swung on past it forever
     the idle wipe        Dawnblade keeps the +{p} counters it prints to
                          lose on a turn it never connects
     intimidate's return  a card banished face-down came back at seat 0's
                          end phase or never — at the table, never, which
                          is a permanent theft and is v2.10's bug exactly

   All three fail STRONGER than printed, which is the direction that steals
   games, and all three read `tier: full`: two are consumed by ops and the
   third was a NOOP whose stated reason named the trainer's end phase.

   The ORDER is the one CR 4.1.8a hands to the turn-player and this engine
   does not model that choice — so it is fixed here, in one place, rather
   than agreed twice by two callers who cannot see each other. Inertia
   leads because it is itself an aura and the sweep would otherwise race it
   for the same board entry.

   Returns `{game, msgs, ops, fired}` — the same contract `sweepArena`
   already keeps, and for its reason: an op is actor-relative and the two
   boards reach `runOps` differently, so the caller runs them. */
/* ---- THE ROLLED INTELLECT SETTLES BACK (v3.49) -----------------------

   Knucklehead prints "Roll a 6 sided die. UNTIL END OF TURN, your base
   {i} is the number rolled", and `intRoll` stashes the printed value on
   `intWas`. **Nothing at the table ever read it back.** The trainer
   restored it inline and `judge.js` did not, so a table game kept the
   rolled value FOREVER — a 1 crippled the hero for the rest of the game
   and a 6 was a permanent +2 intellect, which is the direction that
   steals games.

   FOUND BY PLAYING, not by a drill, and nothing here could have seen it:
   coverage reads the clause consumed, the fairness sweep is one-sided and
   models no schedules, and `failstates.js` fills its "no schedule to fire
   on" category from UNREAD text while this text reads perfectly. It
   surfaced as 14 of 210 self-play games running past turn 1900 without
   ending, because a hero on intellect 1 draws one card a turn and can
   never assemble a play.

   IT IS NOT A `beginEndPhase` STEP, and that distinction is the whole of
   getting it right. The rolled value has to govern the (f) DRAW — that is
   what the card is FOR, and the feed says so ("that many cards at the
   draw step"). `beginEndPhase` runs BEFORE (a)-(f), so restoring there
   would hand the draw the printed value and make the card do nothing.
   Restored AFTER the draw, on the turn-player's own end phase, exactly
   where the trainer has always done it.

   `lastRoll` is cleared with it: a die left on the state is a later
   `intRoll` setting intellect from a roll nobody made this turn. */
function settleIntellect(game, seat){
  const sd = (game.sides || [])[seat] || {};
  const n = Object.assign({}, game, {lastRoll: null});
  if(sd.intWas == null) return {game: n, msgs: [], restored: null};
  const sides = n.sides.slice();
  sides[seat] = Object.assign({}, sd, {int: sd.intWas, intWas: null});
  return {game: Object.assign({}, n, {sides}), restored: sd.intWas,
          msgs: [(sd.name || ("seat " + seat)) + "'s intellect settles back to " + sd.intWas + "."]};
}

/* ---- DESTROYED GEAR GOES TO THE GRAVEYARD ------------------------------
   RULING (user, 2026-08-29): a destroyed piece of gear goes to the
   graveyard, as the CR says of any destroyed permanent.

   Until v3.53 it was flagged `destroyed:true` and left in the gear zone
   FOREVER — an approximation that was invisible because nothing in the
   pool read gear in a graveyard. `retrieve` is what made it visible: the
   printed reminder on Pick Up the Point's SAR017 face reads *"(Pay {r} to
   equip it.)"*, so the card pulls a dagger OUT OF THE GRAVEYARD, and
   Mark of the Huntsman destroys ITSELF to mark — which is the whole loop
   the two cards are printed for. Against the old model the graveyard was
   always empty of daggers and the ability could never do anything.

   IT IS A SWEEP, NOT AN INLINE MOVE, AND THAT IS THE WHOLE SAFETY
   ARGUMENT. The trainer's wall holds `blockG` as INDICES into `gear`
   (the table holds uids — the two boards genuinely differ here), so
   removing an entry while a wall is declared renumbers the defenders
   underneath it. `gearBlockApply` destroys a battleworn piece during
   exactly that resolution. Marking in place stays where it is, every
   existing wear and display read is untouched, and the FILING happens at
   one point where no wall can be live.

   WHEN IT HAPPENS STOPPED BEING THE END PHASE AT v4.79. v3.54 stated it as
   an approximation — the CR files a destroyed permanent immediately —
   whose observable difference "needs both a destroy and a retrieve in one
   turn cycle". Arakni's deck is that turn cycle: Mark of the Huntsman
   destroys itself and Pick Up the Point retrieves a dagger. So this body
   is now called by `fileDestroyedGear` at the end of every resolution and
   wherever a combat wall is released, and the end-phase call below is the
   net for the one piece that can still be waiting — gear held by a wall.

   Pure, seat-relative, and returns `{game, msgs, moved}` — the same
   contract `sweepArena` keeps, so both boards get it through
   `beginEndPhase` without either restating it. */
/* WAS IT DONE **THIS WAY**? (v3.60)

   `defSelfMet`'s shape, one condition family over: the cond carries a
   QUESTION and this answers it against the per-resolution trace `execute`
   built while running the card's own ops.

   IT IS A NAMED FUNCTION SO ITS DEFAULT IS REACHABLE. The parser only
   emits conditions this evaluator knows, so no card fixture can drive the
   unknown branch — exactly the situation v3.26 records for `defSelfMet`
   and v3.36 for `asInstantMet`, where a drill has to ask the function
   directly or the sabotage passes silently.

   AN UNKNOWN CONDITION ANSWERS FALSE. A `way:` condition added to the
   parser and forgotten here leaves the card at its printed value —
   weaker than printed and visible. The other direction hands out a bonus
   nobody built. */
/* EVERY CONDITION THE POOL CAN PUT INTO `condOnHit` (v3.96).

   `fx.condOnHit` is a conditionally GRANTED on-hit ability (v3.10), and
   it is re-checked at the hit rather than at declaration — so it has its
   own evaluator, a SECOND and much smaller copy of the vocabulary
   `execute`'s condition loop answers. The parser emits into both, and
   nothing was comparing them: measured across the pool, SEVEN conditions
   reach `condOnHit` and the evaluator knew FOUR. Three cards were granted
   an ability that then refused itself, all reading `tier: full`.

   A DRILL ASSERTS THE POOL EMITS NOTHING OUTSIDE THIS LIST, which is what
   `PENDING_KINDS` (v3.35) and the attack-reaction condition list (v3.91)
   exist for: a census
   catches the next arrival, where a blacklist walks into the same
   fallback. Entries are PATTERNS, because three of the seven carry a
   printed threshold in their name. */
const CONDONHIT_CONDS = [
  /^way:/, /^charged$/, /^chargedPitch\d$/, /^marked$/, /^pumped$/,
  /^auras\d+$/, /^drac\d+$/, /^fused$/,
  /* +playedCls AT v4.21 — Static Shock's gate, which the "Lightning
     Flow -" prefix used to eat along with its trigger. */
  /^playedCls:/
];
const condOnHitKnown = cond => CONDONHIT_CONDS.some(rx => rx.test(String(cond || "")));

/* WHAT A MISSED "…THIS WAY" GATE SAYS, in the player's words (v4.72,
   v4.77). One body for the immediate pass and the deferred one, so the two
   cannot word the same miss differently. */
/* WHAT AN UNMET "…THIS WAY" GATE WAS WAITING FOR, IN WORDS (v5.08) — one
   body for every `way:` name `thisWayMet` answers, asked by the late pass
   (`wayMissLine`) and by both condition evaluators through `condWhy`. A
   `way:` gate granted onto a link (Loot the Hold's "if they do") reached
   the hit-time refusal with no words at all, and that refusal printed the
   identifier. */
function wayWhy(cond){
  const c = String(cond || "");
  let m;
  if(c === "way:took") return "nothing was taken this way — that zone was empty";
  if(c === "way:dealt") return "no damage was dealt this way";
  if(c === "way:fused") return "it wasn't fused";
  if(c === "way:dealtFused") return "it needs to have been fused AND to deal damage";
  if((m = c.match(/^way:dealtOver(\d+)$/))) return `it didn't deal more than ${m[1]} damage`;
  if((m = c.match(/^way:discardPitch(\d+)$/)))
    return `no ${["", "red", "yellow", "blue"][+m[1]] || "pitch-" + m[1]} card was discarded this way`;
  if((m = c.match(/^way:arsPut(\d+)$/))) return `fewer than ${m[1]} cards were put into arsenals this way`;
  return "nothing matching happened this way";
}

function wayMissLine(name, cond){
  if(cond === "way:fused") return `${name} was not fused — its extra effect does not happen.`;
  const om = String(cond||"").match(/^way:dealtOver(\d+)$/);
  if(om) return `${name} didn't deal more than ${om[1]} damage — its surge does not fire.`;
  return `${name}: condition not met (${wayWhy(cond)}).`;
}

/* A CONNECTED ABILITY PAIR (P5d): "if you do" / "this way" is a following ability that reads the leading one's
   events off the resolution's trace; with no event it fails (test/loot.test.js).
   CR 1.7.6 (verbatim): "A connected ability pair is a pair of abilities where the parameters and/or events of one
   connected ability (leading ability) are specifically referred to by the effect(s) of the other connected ability
   (following ability)."
   CR 1.7.6b (verbatim): "If a following ability cannot refer to the parameters and/or events of the leading
   ability, or if there are no parameters and/or events to refer to, the relevant effects of the following ability
   fail." */
function thisWayMet(cond, trace){
  const t = trace || {};
  const pm = String(cond||"").match(/^way:discardPitch(\d+)$/);
  if(pm) return (t.disc||[]).some(c => c && (c.pitch||0) === +pm[1]);
  if(cond === "way:dealt") return (t.dmg||0) > 0;
  /* SURGE (v4.77) — "if this deals MORE THAN N damage". Answered off the
     damage that actually LANDED (the trace is recorded inside `arcaneHit`'s
     `left > 0` branch, after every prevention), never off a prediction. It
     used to read `amp > 0` before the op ran, which is wrong both ways: an
     amp whose damage is then prevented surged anyway, and a hit deferred
     into an arcane-barrier sheet was judged before it landed. */
  const om = String(cond||"").match(/^way:dealtOver(\d+)$/);
  if(om) return (t.dmg||0) > +om[1];
  /* "IF 2 OR MORE CARDS ARE PUT INTO ARSENALS THIS WAY" (v3.88). The
     THRESHOLD is the card's own printed number, carried in the condition
     name — a literal 2 here is right for this printing and silently wrong
     for any other (v3.17, v3.32, v3.55). */
  const am = String(cond||"").match(/^way:arsPut(\d+)$/);
  if(am) return (t.ars||0) >= +am[1];
  /* "IF YOU DO" / "IF THEY DO" INSIDE A GRANTED ABILITY (v3.95) — did the
     ability's own first op actually take something from the opponent? An
     empty hand or an empty arsenal takes nothing, and the rider is the
     whole difference between the two Loot cards and half of each. */
  if(cond === "way:took") return (t.took||[]).length > 0;
  /* "IF THIS WAS FUSED AND DEALS DAMAGE TO A HERO" (v3.97) — Aether
     Icevein and Polar Cap. TWO facts, and only one of them is about what
     the resolution DID: `fused` is how the card was PLAYED.

     IT IS ONE COMPOUND NAME RATHER THAN TWO CONDS because `fx.conds`
     entries pair ONE condition with ONE op — there is nowhere for an AND
     to live — and a card whose second half was dropped would fire off any
     arcane at all, which is stronger than printed.

     "TO A HERO" IS SATISFIED BY CONSTRUCTION, and that is measured rather
     than assumed: both `arcane` call sites pass `1 - actorOf(n)`, the
     opposing SEAT, so arcane in this engine never reaches an ally. If a
     route to one is ever built, this gate needs the target back.
     J35 BUILT THAT ROUTE: an "any target" clause aimed at an ally sets `ally` on the trace (`_dmgWayAlly`), and damage
     to an ally is not damage to a hero. */
  if(cond === "way:dealtFused") return (t.dmg||0) > 0 && !!t.fused && !t.ally;
  /* "THEN IF THIS WAS FUSED" (v4.72) — Ice Eternal. The gate is a fact about
     the PLAY, and it is late only because the printed "then" orders its
     payload after the card's own ops (the Frostbites it counts). */
  if(cond === "way:fused") return !!t.fused;
  /* AN UNKNOWN `way:` ANSWERS FALSE — a condition added to the parser and
     forgotten here leaves the card weaker than printed and visible, which
     is the safe direction (v3.26's rule, and this function is NAMED so
     that default is reachable by a drill: the parser only emits
     conditions the evaluator knows, so no card fixture can drive it). */
  return false;
}

/* A POPPED ATTACK'S WALL STILL CLOSES WITH THE CHAIN (v7.33, J22 + J27). CR 7.7 (the close step): every card on
   the combat chain — the defending cards with it — leaves it; a defending card from hand goes to its owner's
   graveyard, a defending equipment returns and takes its close-of-chain wear. Phantasm destroys the attack and
   the chain closes at once ("the attack is destroyed and the combat chain closes", upstream's keyword text), but
   `strike` — the only place either board filed the wall — never runs, so a declared HAND blocker went back to
   the hand (Savage Feast, J22; Fyendal's Fighting Spirit, J27) and a declared piece wore nothing. One body, both
   boards: judge's `afterDefenders` and the trainer's `afterDeclare` hand it WHICH cards defended (their own
   answer, as for phantasm itself); the caller files any piece this destroys with `fileDestroyedGear`. Pure. */
/* A FORCED HAND PICK ITS OWNER ANSWERS FOR ANOTHER SEAT'S CARD (v4.81 discards, v7.33 J28 banishes, Alpha M6 the
   deck-top put). "They discard / banish / put a card from their hand" prints no randomness, so the sheet is the
   victim's — and a seat nobody sits in (the table's AI, the trainer's dummy) answers it the way the engine took the
   card before it asked: the back of the hand (`prompts.promptDiscardDefault`), so the ladder measures the route and
   not a new policy. A hand-to-deck-top pick is ALSO the shape of a seat's own "put a card from your hand on top of
   your deck" (Stroke of Foresight, played on its own turn), so the deck-top half is the victim's only when it is
   answered by the seat whose turn it is NOT. One predicate, so every seat-1 answer asks the same question. Pure. */
/* AN UNDETERMINED PARAMETER (P5d2): the card a foe's effect takes from a hand is not named by the effect, so the
   player it instructs (the victim) determines it. Driven in test/takecensus.test.js.
   CR 1.8.6 (verbatim): "If the parameters of an effect are undetermined at the time the effect is generated, the
      player instructed by the effect determines the parameters of the effect. If no legal parameters exist, then any
      part of the effect related to those parameters fails." */
function victimPick(p, g){
  if(!p || p.tag !== "pick" || !((p.min || 0) > 0)) return false;
  if(p.discard) return true;
  if(p.zone !== "hand") return false;
  if(p.to === "banish") return true;
  const tp = g && g.turnPlayer != null ? g.turnPlayer : (g && g.actor != null ? g.actor : 0);
  return p.to === "deckTop" && p.side !== tp;
}

function fileWall(game, seat, handUids, gearUids){
  const sd = (game.sides || [])[seat];
  if(!sd) return game;
  const hu = handUids || [], gu = gearUids || [];
  const going = (sd.hand || []).filter(c => c && hu.indexOf(c.uid) >= 0);
  if(!going.length && !gu.length) return game;
  const sides = game.sides.slice();
  sides[seat] = Object.assign({}, sd, {
    hand: (sd.hand || []).filter(c => !(c && hu.indexOf(c.uid) >= 0)),
    gear: (sd.gear || []).map(g => g && gu.indexOf(g.uid) >= 0 ? gearBlockApply(g, temperHold(sd, g, going.length, game.turn)) : g),
    grave: [...going.filter(c => !P.ceasesToExist(c)).map(c => Object.assign({}, P.offArenaFace(c), {_gy: game.turn})),
            ...(sd.grave || [])],
    blockH: [], blockG: []});
  return Object.assign({}, game, {sides});
}

function sweepGear(game, seat){
  const sd = (game.sides || [])[seat] || {};
  const gone = (sd.gear || []).filter(g => g && g.destroyed);
  if(!gone.length) return {game, msgs: [], moved: []};
  const sides = game.sides.slice();
  const me = Object.assign({}, sd);
  me.gear = (sd.gear || []).filter(g => !(g && g.destroyed));
  /* TURN-STAMPED, like every other path into the graveyard. `_gy` is what
     answers the whole "…this turn" family, and a new path that forgets it
     makes those cards quietly wrong (CLAUDE.md says so in as many words).
     Stamped inline because this function is pure — the same thing
     `sweepArena` does, rather than reaching for the trainer's `gy()`. */
  /* TWO DESTINATIONS, READ OFF THE MARK (v3.79). A DESTROYED permanent
     goes to the graveyard (the 2026-08-29 ruling); a BANISHED one goes to
     the banish zone, and they are different zones with different readers
     — the two `retrieve` cards fetch gear out of a GRAVEYARD, so filing a
     banished piece there would hand it back a card the text removed from
     the game. One sweep, because the index hazard v3.54 names is the same
     for both, and one mark says which. */
  /* A TOKEN IN THE GEAR ZONE (an equipped Graphene Chelicera, v4.15) is
     in the arena, so destroying or banishing it makes it cease to exist
     rather than filing it (v5.16).
     CR 8.5.41f (verbatim): "If an equipped object ceases to exist, it is no longer equipped to any zones." — it
     leaves `gear` here and is filed nowhere, so its hand is free again (test/cr8f.test.js). */
  const banished = gone.filter(g => g._banished && !P.ceasesToExist(g, "banish"));
  const destroyed = gone.filter(g => !g._banished && !P.ceasesToExist(g));
  me.grave = [...destroyed.map(g => Object.assign({}, g, {_gy: game.turn})), ...(sd.grave || [])];
  if(banished.length) me.banish = [...banished.map(g => Object.assign({}, g)), ...(sd.banish || [])];
  sides[seat] = me;
  /* THE POSSESSIVE IS `game.sp`, never a hand-rolled `'s` (v4.22): seat 0
     is literally named "You", and the old line read "You's graveyard". */
  const whose = G.sp((game.sides || [])[seat] || {name: "seat " + seat});
  return {
    game: Object.assign({}, game, {sides}),
    msgs: gone.map(g => P.isToken(g)
      ? `${g.name} is ${g._banished ? "banished" : "destroyed"} — a token, it ceases to exist.`
      : g._banished
      ? `${g.name} is banished — it is out of ${whose} game for good.`
      : `${g.name} is destroyed — it goes to ${whose} graveyard.`),
    moved: gone.map(g => g.uid)};
}

/* `db` IS THE CALLER'S ANSWER (v3.76), the way the wall and the
   attack-target already are. This function is module-level and pure, so
   it holds no card database of its own — judge.js registers one with
   `setDb` and the trainer holds the loaded one, and neither is reachable
   from here. A caller that says nothing finds no Agent to become: weaker
   than printed and visible, which is the safe direction (v3.24). */
/* THE CHAIN CLOSES — DROP THE GRANTS THAT PRINT THAT WINDOW (v3.87).

   "Your attacks THIS COMBAT CHAIN get +N{p}" expires when the chain does,
   not with the turn. `beginEndPhase` sweeps the "this turn" entries and
   deliberately leaves these, so this is where they go.

   IT IS A SHARED BODY BECAUSE A SCHEDULE IS WRITTEN PER BOARD (v3.01).
   The trainer closes a chain in `closeChain` and at the turn boundary;
   judge closes it in `closeChain`. Written into one of them, a chain
   grant lasts a whole turn on the other — stronger than printed, which
   is the direction that steals games.

   BOTH SEATS, for `beginEndPhase`'s reason: a grant is not the turn
   player's private property, and a chain belongs to nobody.

   Pure, and it returns the game — no message, because a window closing is
   not an event the player did anything to cause. */
function closeChainGrants(game){
  let n = game;
  for(let i = 0; i < 2; i++){
    const sd = (n.sides || [])[i] || {};
    const keep = (sd.atkBuff || []).filter(b => b.until !== "chain");
    /* SHRED'S DEBUFF IS "THIS COMBAT CHAIN" TOO (v3.89), so it expires
       here rather than growing a schedule of its own — and it is held on
       the DEFENDING side, which is the other seat from the one that
       played the card. Both seats are swept for that reason. */
    /* AND ONLY THE CHAIN-SCOPED ONES (v3.94). `defMod` used to be swept
       whole because Shred was its only writer and prints "this combat
       chain"; Stonewall Impasse's clash payoff prints "until end of turn"
       and is swept in `beginEndPhase` beside the other turn grants. */
    const keepD = (sd.defMod || []).filter(x => x.until === "turn");
    const dropDeb = keepD.length !== (sd.defMod || []).length;
    /* AND THE DRACONIC GRANT (v4.06). Brand with Cinderclaw prints "this
       COMBAT CHAIN", so this is its window — and it had no expiry at the
       table at all, while the trainer cleared it in `newTurn` for SEAT 0
       ONLY. Wrong board, wrong seat and wrong boundary at once: a grant
       that survives the chain it names is stronger than printed, and one
       that survives the GAME compounds through `dracLinks`. */
    /* AND THE STANDING ONE EXPIRES HERE TOO (v4.19), because it prints
       the same window. It is never spent, so this is its ONLY exit — a
       standing Draconic grant that outlives its chain compounds through
       `dracLinks` for the rest of the game. */
    const dropDrac = !!sd.dracNext || !!sd.dracChain;
    if(keep.length === (sd.atkBuff || []).length && !dropDeb && !dropDrac) continue;
    const sides = n.sides.slice();
    sides[i] = Object.assign({}, sd, {atkBuff: keep, defMod: keepD, dracNext: false, dracChain: false});
    n = Object.assign({}, n, {sides});
  }
  return n;
}

function beginEndPhase(game, seat, db){
  let n = game;
  const msgs = [], ops = [], fired = [];
  const nameOf = i => ((n.sides||[])[i]||{}).name || "seat " + i;

  /* (0) WHAT WAS STOLEN GOES HOME (v4.74). Jack Be Quick's steal lasts
     "until the end of this ACTION phase", which ends before the end phase
     begins — so this runs ahead of every beginning-of-end-phase trigger,
     and ahead of step (a)'s ally recovery, which is then the OWNER's. */
  {
    const r = returnStolen(n);
    n = r.game;
    for(const m of r.msgs) msgs.push(m);
  }

  /* (1) INERTIA — destroy the token, then hand and arsenal to the bottom. */
  {
    const r = resolveInertia(n, seat);
    n = r.game;
    if(r.tokens)
      msgs.push("Inertia seizes " + nameOf(seat) + " — "
        + (r.tokens > 1 ? r.tokens + " tokens shatter" : "the token shatters") + ", and "
        + (r.wiped ? r.wiped + " card" + (r.wiped > 1 ? "s" : "") + " from hand and arsenal go to the bottom of the deck"
                   : "there was nothing left to sweep away") + ".");
  }

  /* (2) FROSTBITE THAWS. The play-half of the expiry is in `execute`;
     this clears a Frostbite the frozen seat never spent anything into, so
     the tax cannot follow them into the next turn.

     IT RUNS BEFORE THE SWEEP, AND THE ORDER IS THE POINT. Frostbite's
     printed line IS "at the beginning of your end phase, destroy this",
     so the token is minted with `sd:"end"` and step (5) would take it
     too. Two readers, one rule: the specific one goes first so the feed
     names the token and says what it cost, and the generic sweep is the
     backstop that finds nothing left. Reverse them and the state stays
     right while the lesson goes quiet — which is what the trainer did
     until v3.17, because its sweep ran here and its thaw ran in (c)-(f). */
  {
    const fb = thawFrost(n, seat);
    n = fb.game;
    if(fb.thawed)
      msgs.push("The " + (fb.thawed > 1 ? fb.thawed + " Frostbites" : "Frostbite")
        + " thaw" + (fb.thawed > 1 ? "" : "s") + " unspent at the end of " + G.sp(n.sides[seat] || {name: nameOf(seat)}) + " turn.");
  }

  /* (3) RUST — off each piece's own printed threshold. */
  {
    const sd = (n.sides||[])[seat] || {};
    const out = P.rustedThrough(sd.gear, sd.counters);
    if(out.length){
      const sides = n.sides.slice(), me = Object.assign({}, sides[seat]);
      me.gear = (me.gear||[]).map(gr => out.indexOf(gr.uid) >= 0 ? Object.assign({}, gr, {destroyed:true}) : gr);
      sides[seat] = me; n = Object.assign({}, n, {sides});
      for(const uid of out){
        const gr = (me.gear||[]).find(x => x.uid === uid) || {};
        msgs.push(gr.name + " rusts through — "
          + ((sd.counters||{})[uid]||{}).rust + " rust counters, it shatters.");
      }
    }
  }

  /* (4) THE IDLE WIPE — "if this hasn't hit this turn, remove all +{p}
     counters from it". `hist.wpnHits` is THIS turn's tally and is still
     the current turn's here: the (c)-(f) block is what replaces `hist`,
     and it has not run yet. */
  {
    const sd = (n.sides||[])[seat] || {};
    const out = P.idleCounterWipes(sd.gear, sd.counters, (sd.hist||{}).wpnHits);
    if(out.length){
      const sides = n.sides.slice(), me = Object.assign({}, sides[seat]);
      const ctr = Object.assign({}, me.counters);
      for(const uid of out){
        const gr = (me.gear||[]).find(x => x.uid === uid) || {};
        const lost = (ctr[uid]||{}).pow || 0;
        ctr[uid] = Object.assign({}, ctr[uid], {pow:0});
        msgs.push(gr.name + " never landed a blow this turn — its +" + lost + "{p} in counters falls away.");
      }
      me.counters = ctr; sides[seat] = me; n = Object.assign({}, n, {sides});
    }
  }

  /* (4a) SHARPEN'S COUNTERS FALL AWAY (v3.66). The MPW103 printing of
     Edict of Steel prints it in the keyword's own reminder text —
     "Remove all +1{p} counters FROM IT at end of turn" — so ALL of them
     go, and only from the piece that was sharpened. A sword that already
     carried counters from Glisten loses those too.

     IT IS A STAMP, NOT A PREDICATE, and that is the whole reason it is a
     separate step from the idle wipe directly above. `idleCounterWipes`
     asks the PIECE's own printed line (`wipePowIfIdle`), and a sharpened
     sword's text says nothing about sharpen at all — the schedule belongs
     to the card that sharpened it. Deriving it from the piece would
     answer false forever.

     IT RUNS BESIDE THE IDLE WIPE AND BEFORE THE SWEEP, for the order this
     step already states: specific readers first, the generic filing last. */
  {
    const sd = (n.sides || [])[seat] || {};
    const marked = [...(sd.gear || []), ...(sd.board || [])]
      .filter(e => e && e._powEnd);
    if(marked.length){
      const sides = n.sides.slice(), me = Object.assign({}, sides[seat]);
      const ctr = Object.assign({}, me.counters);
      for(const e of marked){
        const lost = (ctr[e.uid] || {}).pow || 0;
        if(lost) ctr[e.uid] = Object.assign({}, ctr[e.uid], {pow: 0});
        msgs.push((e.name || (e.card && e.card.name) || "a sharpened weapon")
          + " was sharpened this turn — its +" + lost + "{p} in counters falls away.");
      }
      /* THE STAMP IS CLEARED WITH THE COUNTERS. Left on, the piece is
         wiped again every end phase for the rest of the game, which turns
         a one-turn buff into a permanent ban on ever holding a counter —
         the same rule `_discWay` and `lastRoll` follow. */
      const strip = e => (e && e._powEnd) ? Object.assign({}, e, {_powEnd: false}) : e;
      me.gear  = (me.gear  || []).map(strip);
      me.board = (me.board || []).map(strip);
      me.counters = ctr; sides[seat] = me; n = Object.assign({}, n, {sides});
    }
  }

  /* (4a2) GLISTEN'S DELAYED WIPE (v4.44). The card's second sentence —
     "at the beginning of your end phase, remove all +1{p} counters from
     weapons you control" — armed on the SIDE by the `ctrEnd` op.

     IT IS (4a)'s SIBLING WITH A WIDER SCOPE, and the two are separate
     steps for the reason (4a) is separate from (4): sharpen marks the
     PIECE it sharpened ("from IT") and this names a SET evaluated when the
     trigger fires, so a weapon equipped after Glisten resolved is included
     and one Glisten never touched is not spared. Neither can be derived
     from the other.

     THE SCOPE COMES OFF THE CARD, NOT FROM HERE. `spec.filter` is what
     `pickSubject` read from the printed subject and `spec.kind` is the
     closed `CTR_KINDS` answer, so the noun and the counter are the card's
     (v3.55) and this step names neither.

     IT RUNS BEFORE THE GENERIC SWEEP, for the order this function already
     states: specific readers first, the filing last.

     AND THE RECORD IS CONSUMED. Left on the side it wipes every end phase
     for the rest of the game, which is the trap (4a)'s stamp-clear names
     one step up — a one-turn drawback turned into a permanent ban on ever
     holding a counter. */
  {
    const sd = (n.sides || [])[seat] || {};
    const due = sd.ctrEnd || [];
    if(due.length){
      const sides = n.sides.slice(), me = Object.assign({}, sides[seat]);
      const ctr = Object.assign({}, me.counters);
      /* GEAR AND ARENA (v3.55, v3.33) — the same both-zones scan `ctrPut`
         uses to find its candidates, so the wipe cannot reach a permanent
         the put could not. A gear entry IS the card; a board entry wraps
         one. */
      const held = [
        ...((me.gear || []).filter(Boolean).map(g => ({uid: g.uid, name: g.name, card: g}))),
        ...((me.board || []).filter(b => b && b.card).map(b => ({uid: b.uid, name: b.card.name, card: b.card})))
      ];
      for(const spec of due){
        const match = promptFilter(spec.filter);
        for(const h of held){
          if(!match(h.card)) continue;
          const lost = (ctr[h.uid] || {})[spec.kind] || 0;
          if(!lost) continue;
          ctr[h.uid] = Object.assign({}, ctr[h.uid], {[spec.kind]: 0});
          msgs.push(h.name + " loses its " + lost + " " + (spec.label || spec.kind)
            + " counter" + (lost === 1 ? "" : "s") + " — " + (spec.subj || "the permanent")
            + " are wiped at the beginning of this end phase.");
        }
      }
      me.ctrEnd = []; me.counters = ctr;
      sides[seat] = me; n = Object.assign({}, n, {sides});
    }
  }

  /* (4b) THE SHATTERED IRON IS FILED (v3.53). RULING (user, 2026-08-29):
     destroyed gear goes to the graveyard.

     IT RUNS AFTER (3) AND (4) AND THE ORDER IS LOAD-BEARING. Rust sets
     `destroyed` on a piece THIS turn, so filing before it would leave the
     newly-shattered piece in the gear zone for another whole turn; and
     the idle wipe reads `gear` by uid to find the counters it clears, so
     filing before that silently stops it finding a piece that rusted
     through in the same end phase. Specific readers first, the generic
     sweep last — the same rule step (2) states for Frostbite.

     SINCE v4.79 THIS IS NO LONGER WHERE MOST GEAR IS FILED — a piece is
     filed when the resolution that destroyed it ends. This step files what
     the end phase itself destroys (rust, above) and is the net for anything
     a declared wall was still holding. */
  {
    const sg = sweepGear(n, seat);
    n = sg.game;
    for(const m of sg.msgs) msgs.push(m);
    if(sg.moved.length) fired.push("gear");
  }

  /* (5) INTIMIDATE RETURNS. An attack is declared by the turn-player, so
     the only pile that can be holding anything at this seat's end phase is
     the OTHER seat's — but both are swept, because a card stranded
     face-down in a zone nothing empties is a card the census keeps finding
     and the player never gets back. */
  for(const i of [1 - seat, seat]){
    const sd = (n.sides||[])[i] || {};
    const held = sd.intimidated || [];
    if(!held.length) continue;
    const sides = n.sides.slice(), me = Object.assign({}, sides[i]);
    me.hand = [...(me.hand||[]), ...held];
    me.intimidated = [];
    sides[i] = me; n = Object.assign({}, n, {sides});
    msgs.push(G.sv(n.sides[i] || {name: nameOf(i)}, "take") + " back " + held.length + " intimidated card"
      + (held.length > 1 ? "s" : "") + " — the tax expires.");
  }

  /* (6) THE ARENA CLOCK — "at the beginning of your end phase, destroy
     this", and whatever rides after the destroy in printed order. */
  {
    const sw = sweepArena(n, seat, "end");
    n = sw.game;
    for(const m of sw.msgs) msgs.push(m);
    for(const o of sw.ops) ops.push(o);
    for(const f of sw.fired) fired.push(f);
  }

  /* (6a) BLOOD DEBT (v6.38). CR 8.3.11 (verbatim): "While this is in your
     banished zone, at the beginning of your end phase, lose 1 {h}." One
     life per card in the seat's OWN banished zone, each its own trigger.
     LIFE LOSS, NOT DAMAGE (CR 8.5.12b): nothing prevents it, it is not a
     hit, and so it is written to the life total and not sent through a
     damage op. Both callers ask whether the seat is still standing. */
  {
    const sd = (n.sides || [])[seat] || {};
    const debt = P.bloodDebt(sd.banish);
    if(debt.length){
      const sides = n.sides.slice(), me = Object.assign({}, sides[seat]);
      me.hp = (me.hp || 0) - debt.length;
      hear({k:"debt", to:seat, src:"Blood debt", n:debt.length});
      sides[seat] = me; n = Object.assign({}, n, {sides});
      const names = debt.map(c => c.name);
      msgs.push("Blood debt — " + G.sv(me, "lose") + " " + debt.length + " life for "
        + (debt.length > 3 ? debt.length + " cards" : names.join(", "))
        + " in " + G.sp(me) + " banished zone. Life loss, not damage: nothing prevents it.");
      fired.push("blood debt");
    }
  }

  /* (7) WHAT WAS ARMED AGAINST THIS TURN EXPIRES WITH IT (v3.29).
     "Their FIRST attack during their next turn" — if they never attacked,
     the effect is spent all the same. Only entries that were armed for
     THIS turn are dropped; one armed during this turn is aimed at the
     next one and must survive. */
  {
    const sd = (n.sides || [])[seat] || {};
    const live = (sd.nextTurn || []).filter(e => e && e.ready);
    if(live.length){
      const sides = n.sides.slice();
      sides[seat] = Object.assign({}, sd, {nextTurn: (sd.nextTurn||[]).filter(e => e && !e.ready)});
      /* A HALVING ENDS HERE (v4.73), and its cards are re-stamped off
         what is LEFT on the schedule — a second window opened by a later
         crush still holds. */
      const halved = live.some(e => e.kind === "halveBase");
      if(halved) sides[seat] = Object.assign({}, sides[seat], restampHalving(sides[seat]));
      n = Object.assign({}, n, {sides});
      msgs.push(nameOf(seat) + ": " + live.length + " lingering effect(s) expire with the turn.");
      if(halved) msgs.push(nameOf(seat) + ": attack action cards are back to their full base power and defence.");
    }
  }

  /* CR 6.2.1, 6.2.2, 6.2.2a (verbatim): "A continuous effect modifies the state and properties of objects, and/or
     the rules of the game." / "A layer-continuous effect is a continuous effect generated by the resolution of a
     layer." / "...If no duration is explicitly specified by the effect and the effect is not explicitly dependent
     on a condition, the effect ends at the end of the turn it was generated." Step (8) is that end. */
  /* (8) "THIS TURN" ENDS WITH THE TURN (v3.34). Five single-shot grants
     wait for a card that matches, and every one of them is printed "this
     turn":

       buffNext / buffQ   power   (v2.30)
       gaNext  / gaNextQ  go again (v3.31)
       costOff            cost    (v3.32)

     THE TRAINER CLEARED THE FIRST TWO AT CR 4.4.3e AND JUDGE CLEARED
     NOTHING AT ALL, so at the table a next-attack buff survived every
     later turn of the game — permanent where the card prints one turn,
     which is the direction that steals games. A schedule is written per
     board (v3.01) and this one was written on one board; it belongs in
     the shared event, where two callers cannot disagree.

     BOTH SEATS, not just the turn player. CR 4.4.3e loses points for all
     players, and a grant is the same kind of thing: a hero who banks one
     during your turn must not keep it into their own. */
  for(const i of [0, 1]){
    const sd = (n.sides || [])[i] || {};
    /* `buffNext` IS AN AMOUNT, NOT A COUNT (v5.28, QUEUE N8): one +6 grant
       read "6 unspent grants". */
    const held = (sd.buffNext ? 1 : 0) + (sd.buffQ || []).length
               + ((sd.gaNext ? 1 : 0)) + (sd.gaNextQ || []).length + (sd.costOff || []).length
               + (sd.instantNextQ || []).length + (sd.defCapNext || []).length
               /* LYATH'S DEFENCE GRANT IS "THIS TURN" TOO (v3.78) — the
                  same window as its five neighbours, so it expires in
                  the same step rather than growing its own schedule. */
               + (sd.defActionBuff ? 1 : 0)
               /* AND SO ARE THE TURN-SCOPED STANDING ATTACK GRANTS (v3.87)
                  — but only those. An `until: "chain"` entry is dropped at
                  the CLOSE STEP instead, because that is the window its
                  card prints; sweeping both here makes a chain grant last
                  a whole turn, which is stronger than printed. */
               + (sd.atkBuff || []).filter(b => b.until !== "chain").length
               /* AND A TURN-SCOPED DEFENCE MODIFIER (v3.94) — Stonewall
                  Impasse's clash payoff prints "until end of turn", where
                  Shred's prints "this combat chain" and is dropped at the
                  close step. Same split, same reason. */
               + (sd.defMod || []).filter(b => b.until === "turn").length
               /* AND THE THREE v4.07 ADDITIONS. `held` gates the whole
                  step, so a grant swept above but not COUNTED here is a
                  grant that expires only when something else happens to
                  expire on the same turn — which is a sweep that works by
                  coincidence. */
               + (sd.amp ? 1 : 0) + (sd.runeHitNext ? 1 : 0)
               + (sd.wardTurn ? 1 : 0) + (sd.awdTurn ? 1 : 0)
               /* AND THE ONE-EVENT SHIELDS (v5.06) — all print "this turn",
                  and the rider they replaced (`wardRider`) was never swept
                  at all: an unspent Toe the Line rider followed its
                  controller into later turns and fired off a later turn's
                  prevention. COUNTED here as well as cleared below. */
               + (sd.wardNext || []).length
               /* AND THE DELAYED ON-HIT GRANT (v4.41). Both cards that
                  print it say "this turn", and it is the case v4.07's
                  note is about: the bug only shows when the grant is NOT
                  spent, because a grant a hit collects looks correct in
                  every drill that collects it. An unspent one following
                  its controller into the next turn is STRONGER than
                  printed — the direction the one-sided sweep is built not
                  to look in. COUNTED here as well as swept below, or it
                  expires only on a turn something else happens to. */
               + (sd.hitNext || []).length
               /* AND FEALTY'S "THE NEXT CARD YOU PLAY THIS TURN" (v5.53). */
               + (sd.dracCard ? 1 : 0);
    if(!held) continue;
    const sides = n.sides.slice();
    sides[i] = Object.assign({}, sd,
      {buffNext: 0, buffQ: [], gaNext: false, gaNextQ: [], costOff: [], instantNextQ: [], defCapNext: [], defActionBuff: 0,
       /* THREE MORE "THIS TURN" GRANTS THAT NEVER EXPIRED (v4.07).
          `amp` is Absorb in Aether's and Cindering Foresight's "the next
          card you play THIS TURN with an arcane damage effect";
          `runeHitNext` is Mauvrion Skies' "the next Runeblade attack
          action card you play THIS TURN". Both print the window, both are
          spent by the card they name, and neither was ever swept — so an
          unspent one followed its controller into every later turn.
          A grant that outlives its printed window is STRONGER than
          printed, which the one-sided fairness sweep cannot see. */
       amp: 0, runeHitNext: 0, hitNext: [], dracCard: false,
       /* AND ONLY THE WINDOWED PART OF THE PREVENTION POOLS. Sweeping
          `ward` whole would have taken an aura's printed `Ward N` with it
          while the keyword still filled this pool. It no longer does
          (v4.34) — the permanent carries the number and destroys itself to
          spend it — so the two now always move together, and the split is
          kept for the day a prevention arrives with no printed window. */
       ward: Math.max(0, (sd.ward || 0) - (sd.wardTurn || 0)), wardTurn: 0, wardNext: [],
       awd:  Math.max(0, (sd.awd  || 0) - (sd.awdTurn  || 0)), awdTurn: 0,
       atkBuff: (sd.atkBuff || []).filter(b => b.until === "chain"),
       defMod: (sd.defMod || []).filter(b => b.until !== "turn")});
    n = Object.assign({}, n, {sides});
    msgs.push(nameOf(i) + ": " + held + " unspent \u201cthis turn\u201d grant"
      + (held > 1 ? "s expire" : " expires") + " with the turn.");
  }

  /* (8b) AND THE GAME'S OWN "THIS TURN" TAX (v4.06). Hyper Inflation's
     "cards cost {r} more to play this turn" names no seat, so it is not a
     side grant and step (8) above cannot reach it — it lives on the game,
     taxes both players, and had no expiry at all because it had no
     READER at all. Cleared in the TURN PLAYER's end phase, which is the
     turn it was played in: the card is an attack action, so it can only
     ever be set on its controller's own turn. */
  if(n.costTax){
    msgs.push("The inflation subsides \u2014 cards cost their printed price again.");
    n = Object.assign({}, n, {costTax: 0});
  }
  /* (8c) TOPSY TURVY'S WINDOW CLOSES (v4.65). "Until end of turn", and the
     card is an INSTANT, so the turn it ends with is whichever one it was
     made in — this runs at every turn's end phase, both boards, so the
     seat does not matter. The key is DELETED rather than zeroed: absent is
     the default state, so an unused table carries nothing extra.
     CLEARED AT THE BEGINNING OF THE END PHASE rather than at its close, and
     that is MEASURED rather than assumed: no end-phase step puts a card on
     top of a deck (Inertia's wipe and CR 4.4.3c's pitch return both go to
     the BOTTOM), so the two moments cannot be told apart in this pool. It
     sits outside step (8)'s `held` gate on purpose, beside `costTax`, so it
     expires on every turn and not only on one where a side grant does
     (v4.07). */
  if(n.deckFlip){
    msgs.push("The replacement ends \u2014 a card put on top of a deck stays on top again.");
    n = Object.assign({}, n);
    delete n.deckFlip;
  }

  /* (9) THE BROOD — ARAKNI'S AGENTS OF CHAOS (v3.76) ------------------
     Two printed lines, one cycle, and both fire at the beginning of the
     SAME end phase:

       Arakni    "if an opponent is marked, you become a random Agent of
                  Chaos"
       an Agent  "return to the brood"

     SO YOU RETURN FIRST AND BECOME SECOND, which is what makes it a cycle
     rather than a one-way door: an Agent goes home, Arakni's own clause
     fires, and a NEW Agent takes the seat. Reversed, you would become an
     Agent and immediately return, and the mechanic would be invisible.
     CR 4.1.8a's trigger ordering is not modelled here (it is a stated
     approximation, like every other order in this function).

     WHAT CHANGES IS THE ABILITY AND NOTHING ELSE. Every Agent prints
     `health: "*"` and intellect 4, and Arakni prints intellect 4 — so
     life, intellect, deck and gear are untouched, and only the half of
     the build that comes off the printed line is replaced. That half is
     `build.heroAbilities`, called here and at deal time, so the two
     answers cannot drift.

     THE PICK COMES OUT OF THE SEEDED STREAM and the rng is stored back
     (v2.26): two peers replaying one log must become the same Agent, and
     a forgotten store-back repeats the last draw forever.

     THE CR'S WORDS FOR IT (P5g4c; driven in test/cr8f.test.js):
     CR 8.5.25 (verbatim): "Become/Copy is a continuous effect. To become/copy a reference, the object loses all
        existing properties and gets all of the copyable properties of the specified reference."
     CR 8.5.25a (verbatim): "The copyable properties of a card are determined by the printed properties on that card -
        properties that are derived from printed properties (abilities, type, supertypes, subtypes) are not duplicated
        (doubled up) on the object." — `heroAbilities` reads the Agent's PRINTED line, and REPLACES the ability half:
        Arakni's own passive is gone, not doubled up beside the Agent's.
     CR 8.5.25e (verbatim): "If the reference has a copyable property with a value of *, the become/copy effect defines
        the value to be same as the corresponding printed property of the original object, or 0 if the object did not
        have that property." — every Agent prints life "*" and so keeps Arakni's; life total and intellect are untouched.
     CR 8.5.52 (verbatim): "Return to the Brood is a discrete effect. To return to the brood, existing become/copy
        effects that apply to the player's hero cease to exist." — `_brood` restores the home hero's ability half.
     8.5.25b-d are never asked here: tools/approx.js `become-only-the-brood`.

     `_brood` REMEMBERS WHO YOU WERE. It is on the BUILD rather than the
     side, because everything it restores is a build field — and a side
     field would need three more ledgers to carry one string. */
  {
    const b = ((n.builds || [])[seat]) || null;
    if(b && (b.returnToBrood || b.becomeAgent)){
      let cur = b, changed = false;
      if(cur.returnToBrood && cur._brood){
        const home = cur._brood;
        cur = Object.assign({}, cur, BD.heroAbilities(home, home.n), {_brood: null});
        /* A COLON, NOT AN INFLECTED VERB. `nameOf` is literally "You" on
           the trainer and a hero name at the table, so "You returns" reads
           wrong on exactly one of the two boards — heave's own note, and
           the four older sites in this file that still say it (HANDOFF). */
        msgs.push(nameOf(seat) + ": back to the brood — " + (home.n || "themself") + " again.");
        changed = true;
      }
      /* "IF AN OPPONENT IS MARKED" — the gate is on the OTHER seat, and a
         seat that is currently an Agent has no `becomeAgent` of its own,
         so this only ever fires from the brood. */
      /* READ THE CLASS BEFORE THE SWAP, because the swap OVERWRITES the
         very field that named the set: an Agent carries no `becomeAgent`
         of its own, so `cur.becomeAgent` is null the instant the ability
         half is replaced. The first draft read it for the feed line
         afterwards and threw. */
      const _cls = cur.becomeAgent;
      if(_cls && (((n.sides || [])[1 - seat] || {}).marked)){
        const pool = BD.agentsOf(db, _cls);
        if(pool.length){
          const r = R.int(n.rng, pool.length);
          n = Object.assign({}, n, {rng: r.rng});
          const pick = pool[r.v];
          cur = Object.assign({}, cur, BD.heroAbilities(pick, pick.n),
                              {_brood: cur._brood || cur.heroRec});
          msgs.push(nameOf(seat) + ": the web shifts — now " + pick.n
            + ", a random Agent of " + _cls.replace(/^./, c => c.toUpperCase()) + ".");
          changed = true;
          fired.push("agent");
        } else {
          msgs.push(nameOf(seat) + ": no Agent of " + _cls + " to become.");
        }
      }
      if(changed){
        const builds = (n.builds || []).slice();
        builds[seat] = cur;
        n = Object.assign({}, n, {builds});
      }
    }
  }

  /* (10) "AT THE BEGINNING OF EACH END PHASE … YOU MAY TRAVERSE" (v6.44) —
     Viserai, Usurper: "At the beginning of each end phase, if you've created
     or activated a Gate to i'Arathael this turn, you may traverse."

     EACH end phase, so both seats are asked, the turn-player first. The
     two facts are `hist.madeNames` (v5.53) and `hist.actNames`, both still
     standing here: CR 4.4.4 clears `hist` at the turn boundary.

     "YOU MAY" IS A QUESTION, queued for the seat that owns the hero; the
     end phase holds for it (`doEndTurn`, v5.71). Staying is the first
     mode, so a policy that takes the first answer keeps the face it has.
     The traverse names the face that asked (CR 8.5.60a). */
  for(const i of [seat, 1 - seat]){
    const b = ((n.builds || [])[i]) || null;
    if(!b || !b.endTraverse || !b.heroRec) continue;
    const want = norm(b.endTraverse), h = ((n.sides || [])[i] || {}).hist || {};
    if((h.madeNames || []).indexOf(want) < 0 && (h.actNames || []).indexOf(want) < 0) continue;
    const to = b._face || BD.facesOf(db, b.heroRec)[0] || null;
    if(!to) continue;
    n = Object.assign({}, n, {promptQ: [...(n.promptQ || []), {
      tag: "modal", side: i, src: b.heroRec.n,
      options: [{label: "Stay " + b.heroRec.n, ops: []},
                {label: "Turn over to " + to.n, ops: [["traverse", {from: b.heroRec.n}]]}],
      title: "Turn over to " + to.n + "?",
      hint: "Your hero has two sides (the rules call this traverse). You keep your life, your cards and everything in play; only the hero's own text changes."}]});
    fired.push("traverse");
  }

  return {game: n, msgs, ops, fired};
}

/* ---- TRAVERSE (v6.44) ---------------------------------------------------
   CR 8.5.60 (verbatim): "Traverse is a discrete effect. To traverse a
   double-faced card, its non-active face becomes its active face. [9.1]"
   CR 8.5.60a (verbatim): "If the card is not a double-faced card, the
   traverse effect was generated an ability on the non-active face, or the
   non-active face can otherwise not be made active, the traverse effect
   fails."

   WHAT CHANGES IS THE ABILITY HALF OF THE BUILD AND NOTHING ELSE — the
   brood's own rule (step 9 of `beginEndPhase`), and the same body does it:
   `build.heroAbilities` of the other face. Deck, gear, intellect and the
   seat's permanents are untouched; CR 9.1.2c (verbatim): "If an effect
   applies to a double-faced card, it continues to apply to the card even
   if its properties are defined by a different face, as long as it does
   not cease to exist between changing properties."

   LIFE IS CARRIED OVER, and that is a READING (tools/approx.js,
   `traverse-life-carries`). The back face prints life "*", which the CR
   does not define; CR 2.5.3c recalculates a life total "using the new base
   life value" only when there is one. Every Agent of Chaos prints the same
   "*" and the brood keeps its life for the same reason.

   `_face` REMEMBERS THE FACE THE SEAT LEFT, on the build beside `_brood`.
   A back face can be shared by two fronts (a young and an adult hero print
   the same back), so the way home is the record the seat came from, and
   the database is asked only on the first traverse.

   `from` is the face whose ability generated the effect. If that face is
   no longer the active one, the effect fails (8.5.60a). */
function traverse(game, seat, db, from){
  const b = ((game.builds || [])[seat]) || null;
  const who = ((game.sides || [])[seat] || {}).name || "seat " + seat;
  const here = b && b.heroRec;
  if(!here) return {game, ok: false, msg: who + ": no hero card to traverse — the traverse fails."};
  if(from && from !== here.n)
    return {game, ok: false, msg: who + ": " + from + " is no longer the active face — the traverse fails."};
  const to = b._face || BD.facesOf(db, here)[0] || null;
  if(!to) return {game, ok: false, msg: who + ": " + here.n + " has no other face — the traverse fails."};
  const builds = (game.builds || []).slice();
  builds[seat] = Object.assign({}, b, BD.heroAbilities(to, to.n), {_face: here});
  return {game: Object.assign({}, game, {builds}), ok: true,
          msg: who + ": traverse — " + here.n + " turns over, now " + to.n + "."};
}

function thawFrost(game, seat){
  const sides = (game.sides || []).slice();
  const sd = Object.assign({}, sides[seat]);
  const board = (sd.board || []);
  const thawed = board.filter(P.isFrostbite).length;
  if(!thawed) return {game, thawed: 0};
  sd.board = board.filter(b => !P.isFrostbite(b));
  sides[seat] = sd;
  return {game: Object.assign({}, game, {sides}), thawed};
}

/* ---- WHAT A SEAT SPENDS TO STOP ARCANE DAMAGE (v2.74) ----------------
   Seat 1 has to be able to ANSWER a soak, not just be asked: `arcaneHit`
   defers the damage into the answer, so a sheet nobody confirms is an
   arcane hit that never lands.

   PURE, AND OUT HERE, FOR THE SAME REASON `thawFrost` IS. The trainer's
   answer path is a closure inside `Battle`, so the only check available
   there is a source scan — and a scan is satisfied by whatever survives
   deleting the gate, which is how this version's first end-phase drill
   went green against dead code. The policy is a decision, so it belongs
   somewhere a drill can drive it.

   IT IS DELIBERATELY PLAIN, and plain in a specific direction. Porting
   `dummyDefence` into sparring.js unchanged made both seats block 41 of
   41 attacks and finish on full life, because a heuristic written for a
   seat with nothing else to spend cards on spends everything on
   everything. So: never pay MORE resources than the damage is worth —
   Arcane Barrier 2 against 1 damage is printed as a bad deal and taking
   it every time would drain a hero who needs those resources on their own
   turn — except at LETHAL, where nothing they are holding is worth more
   than being alive.

   Spellvoid costs no resources, so it is always taken while damage is
   still coming through. That is not greed: the piece is battleworn iron
   in this pool and destroying it to stop 2 is what it prints.

   Returns INDICES into `live.options`, in the order they were taken, with
   no reliance on `game.rng` — the options are already a total order with
   ties broken on uid, so two peers and a replay decide identically. */
/* IS THE OPEN LINK ALREADY ABOVE ITS PRINTED POWER? (v3.63)

   `linkPumps` asks this at SETTLE time, off its own running total. A
   reaction asks it at REACTION time, when everything applied so far is
   still `{k:"rx"}` layers waiting on the stack — so the two moments need
   the same answer from ONE body, or `judge.legal` and `attackRx` disagree
   about whether Bolt'n Boots has a legal target: the ability is offered,
   the piece is destroyed to pay for it, and then it refuses itself.

   PURE, AND OUT HERE, FOR THE SAME REASON `thawFrost` IS — judge.js asks
   it from `legal`, which holds no effects context, so a copy built inside
   `makeEffects` would be reachable from exactly one of the two callers
   that must agree. */
/* WHAT HAVE REACTIONS CONTRIBUTED TO THE OPEN LINK? (v4.03)

   TWO RECORDS, BECAUSE THE TWO BOARDS RESOLVE A LAYER DIFFERENTLY, and
   reading only one of them was a live two-player bug for as long as the
   table has had a priority machine:

     waiting    `{k:"rx"}` layers still on the stack. The TRAINER never
                pops one — it has no layer-resolution step at all — so
                every reaction it has ever played is still here at the
                damage step, which is why the pump landed there.
     resolved   `pend.rxPump`. judge.js DOES pop them: CR 4.2.2 resolves
                the top layer when both seats pass, and `windowClosed`
                requires an EMPTY stack before the reaction step can end
                — so at the table EVERY rx layer is gone before the damage
                step, and summing the survivors summed nothing.

   MEASURED: 13 distinct pool attack reactions carry a pump across 33
   printings, and all three activated attack-reaction abilities route
   through the same `attackRx`. Driven, same card and same state:
   Courageous Steelhand prints +3, said "on the stack (+3)" in the feed,
   and the attack dealt its base 3 at the table and 3+3 in the trainer.

   THIS IS v3.01's SHAPE WITH THE CR-CORRECT BOARD LOSING. judge is right
   to pop the layer — that is what resolving one MEANS — and the defect is
   that the pump was stored in the layer rather than carried onto the link
   when it resolved. One body, so the two readers cannot disagree again. */
function rxPumpTotal(s){
  const waiting = (s && s.stack || []).filter(x => x.k === "rx")
                    .reduce((a, x) => a + (x.pump || 0), 0);
  const resolved = (s && s.pend && s.pend.rxPump) || 0;
  return waiting + resolved;
}

/* ---- AN ATTACK'S BASE POWER, ONE READER (v4.92) ----------------------

   "Base {p}" is printed on four kinds of attack and only one of them keeps
   it in `card.power`:

   | attack | its base |
   |---|---|
   | an attack action card, an ally, most weapons | the printed power |
   | an aura Cosmo turns into a weapon | its printed WARD — "weapons with base {p} equal to their ward" (v3.84) |
   | Plasma Barrel Shot | its printed DEFINITION, "1 plus the number of times you've boosted this combat chain" (v4.49) |

   FIVE SITES ASKED THE QUESTION AND FOUR WROTE `card.power || 0`: the
   `pumped` qualifier an attack reaction targets with (`pendPumped`), the
   trap's "defends an attack with {p} greater than its base" (`defPumped`),
   the attack's own "if this has {p} greater than its base" (`linkPumps`),
   and the on-hit twin of that gate. Only `execute` knew the other two
   rows, for its own feed line. So against an aura attack or the Gun every
   one of them read a base of ZERO, and the attack was "pumped" whatever
   happened — Arakni's Den of the Spider marked a Dash who had pumped
   nothing. Stronger than printed, and no tool here models it.

   A +1{p} COUNTER IS NOT THE BASE (v3.78, v4.49): it rides on top, and
   `execute` adds it after asking this. Lyath's halving IS the base, because
   it is stamped onto the card at the deal (v3.78) and so is `card.power`. */
function basePowOf(card, from, s){
  if(!card) return null;
  /* THE GRANT NAMES THE BASE (v6.47): Cosmo's is the ward, Iris of Reality's a printed 4.
     `auraAttackOf` is the one reader; an aura attacking is attacking on its controller's
     turn, so the turn gate is answered yes here. */
  if(from === "aura"){
    const sd = s && (s.sides || []).find(x => x && (x.board || []).some(b => b && b.uid === card.uid));
    const aa = sd ? P.auraAttackOf(card, sd, {yourTurn: true}) : null;
    if(aa && aa.power > 0) return aa.power;
    const w = P.wardValue(card); if(w > 0) return w; }
  /* `fxParse` memoizes on `name|pitch` and throws without a name, and this
     is reached from `judge.legal`, whose contract is that it never throws
     (v4.59's `abPickSpec` guard, one reader over): a nameless card off a
     wire has no printed definition to read, so its base is its power. */
  /* A POWER THE CARD DEFINES (P5e2): Plasma Barrel Shot prints X and "This card's {p} is equal to 1 plus the number
     of times you've boosted this combat chain"; the definition is its base, and a count with nothing to count adds 0.
     Driven in test/basepow.test.js.
     CR 2.9.2a (verbatim): "If the power value of a card is represented as a (c) then the card has an ability that
        defines the base power of the card at any point in or out of the game. If the ability requires a number that
        cannot be determined, the power of the card is 0." */
  const pf = card.name ? P.fxParse(card).powFormula : null;
  if(pf) return pf.base + powPer(s, pf.per);
  return card.power || 0;
}
/* the open link's, or null when no card is on it (the trainer's
   fabricated swing has none — its caller answers with the number) */
function attackBase(s){
  const p = s && s.pend;
  return (p && p.card) ? basePowOf(p.card, p.from, s) : null;
}

function pendPumped(s){
  const p = s && s.pend;
  if(!p || !p.card) return false;
  return ((p.total || 0) + rxPumpTotal(s)) > attackBase(s);
}

/* ---- "THIS CAN ONLY DEFEND AN ATTACK WITH N OR LESS BASE {p}" (v4.92) --

   > "This can only defend an attack with 3 or less base {p}."
   >                          — PUT IN CONTEXT ×2, Dorinthea's and Enigma's

   RULING (user, 2026-07-25): "before this defense reaction is able to be
   activated we must check the attack power of the attack it will be
   defending … if it is pressed but the attack is 4 or greater the player
   should get a pop up to quickly explain that they can't play this."

   IT WAS ENFORCED ON NEITHER BOARD. The trainer checked it in
   `toggleBlock` — the DECLARATION door — three lines below an early return
   for every defence reaction, and Put in Context IS a defence reaction
   (CR 8.1.3a: it is played, never declared). So the check could not run,
   and `judge.legal` never had one. The card blocked a 7-power attack for 3
   on both boards. A zero-board rule (v4.61's shape), found by censusing the
   trainer's doors against the table's (v4.91).

   `base` is the CALLER's answer: the table's link carries a card and asks
   `attackBase`; the trainer's dummy swings a fabricated number with no card
   behind it, and that number IS its printed power. A base nobody can state
   REFUSES — a restriction the engine cannot check is never waved through
   (v4.89's rule about an evaluator's default). */
function defLimitWhy(c, base){
  const lim = (c && c.name) ? P.fxParse(c).defLimit : null;
  if(lim == null) return null;
  if(base == null) return c.name + " can only defend an attack with " + lim
                       + " or less base power, and there is no attack to measure";
  return base > lim ? c.name + " can only defend an attack with " + lim
                        + " or less base power — this one's base is " + base : null;
}

/* DOES THIS ATTACK REACTION HAVE A LEGAL TARGET ON THE OPEN LINK? (v4.88)

   A printed target is a LEGALITY, refused before the card leaves the hand
   or the ability's cost is paid (v3.11). Four sites asked it, and each
   asked a different piece of the question:

   | site | asked |
   |---|---|
   | `attackRx` | `selfQ` — then the modes, AFTER the card had moved |
   | `judge.legal`, a card | `selfQ` alone, and without `pumped`/`atk` |
   | `judge.rxTargetWhy`, an ability | `selfQ || gaQ`, with both |
   | the trainer's doors | `selfQ` alone; an ABILITY not at all |

   So Pummel (a MODAL card, its restrictions on `fx.modes`) played into an
   attack neither mode names left the hand at the table, paid 2 and did
   nothing, and Run Through ("target SWORD attack gets go again", on
   `gaQ` alone) was legal against any attack and queued its "next sword
   attack" +3 off a target it never had. Driven, both boards.

   ONE READER, the question judge's ability branch already asked, with
   the modes beside it: a modal card has a legal target when ANY mode it
   can READ matches (an unreadable mode is never selectable — v3.12), a
   single-target card when its qualifier does. `pumped` and `atk` are the
   qualifier atoms that are facts about the link rather than printed
   fields (v3.43, v3.63), so every asker answers them the same way.
   Returns the refusal without a closing mark, as `legal` does; a board
   that speaks in sentences adds its own. */
/* ---- A NON-ATTACK THAT PUMPS "TARGET ATTACK" HAS A TARGET (v5.03) -----
   "Target attack action card with cost 1 or less gets +3{p}" (Lightning
   Press, Briar's) and "Instant - {t}: Target attack gets +1{p}" (Concealed
   Object, Lyath's) are INSTANTS that name an attack. Neither is an attack
   reaction, so `execute` never routed them to `attackRx`: the pump fell to
   a bare `buffNext`, dropping the printed TARGET and its qualifier, and
   landed on the next attack of any kind. Driven off a feed: Briar's Fry
   (the legal target) stayed at 3 while Scorpio, a WEAPON, swung for +3 on
   the next link. Played with no attack at all it still queued the pump —
   a target that could never have been declared.

   ONE READER, asked by every door BEFORE anything moves (v3.11, v4.88):
   judge's play branch and `rxTargetWhy` (all three activation routes), the
   trainer's `tryPlay`, `activateInstant` and `playAtSpeed`.

   THE TARGET IS THE ACTIVE ATTACK, AND IT MUST BE YOURS. The CR lets a
   player target the opponent's attack too; pumping it helps only them, so
   that choice is never offered — weaker than printed in a dominated
   direction, and recorded (`instant-pump-own-attack-only`). `runOps`'
   `self` case, which these now resolve through, asks the same thing
   (v3.99). The qualifier half is `rxNoTargetWhy`, the one reader the
   reaction routes ask. */
function pumpTargetWhy(s, c, seat){
  if(!c || P.isAttack(c) || P.isAR(c) || c._attackRx) return null;
  const fx = P.fxParse(c);
  if(!((fx.self || 0) > 0)) return null;
  const pend = s && s.pend;
  if(!pend || !pend.card || pend.by == null)
    return c.name + " targets an attack you control — none is on the chain";
  /* the attack on the chain is the OTHER seat's: name it, because "none is
     on the chain" would be false about a board the player is looking at */
  if(pend.by !== seat)
    return c.name + " targets an attack you control — " + pend.card.name + " isn't yours";
  return rxNoTargetWhy(s, c);
}

/* ---- WHAT A COUNTER CAN BE PUT ON (v5.07) -------------------------------
   The one candidate reader for `ctrPut` — the board's cards and the gear
   still standing, through the spec's printed filter (v3.55: a counter goes
   on an Item on the board OR on Equipment). `runOps` resolves through it and
   `playTargetWhy` asks it before the card is played, so the two cannot
   disagree about whether "target aura you control" has a target. */
function ctrPutCands(sd, spec){
  const filt = promptFilter((spec || {}).filter);
  return [
    ...(((sd || {}).board || []).map(b => b && b.card).filter(Boolean)),
    ...(((sd || {}).gear || []).filter(g => g && !g.destroyed))
  ].filter(Boolean).filter(filt);
}

/* ---- A PLAYED CARD WITH A PRINTED TARGET NEEDS ONE (v5.07) -------------
   v3.11 made a printed target a LEGALITY for attack reactions, v4.59 for
   an activation's pick, v5.03 for an instant's "target attack" pump. A
   played card's payload was never asked, so six were playable into
   nothing, paid for, and logged that nothing could be found:

     Astral Etchings · Edict of Steel   "…counters on target aura / sword YOU CONTROL"
     Memorial Ground · Preserve Tradition  "put target … from your graveyard"
     Pass Over                          "banish target card from an opposing hero's graveyard"
     A Drop in the Ocean                "target attack gets -1{p}"

   THREE OF THEM ARE WORSE THAN A WASTED CARD. Enigma's Legendary Mystic
   instants print "if you've played another blue card this turn,
   TRANSCEND", so a play into nothing still counted as a blue card played
   and could still transcend — a Chi loop fed by an illegal play.

   ONE READER per op, each the reader its own resolution uses: `ctrPutCands`
   for `ctrPut`, `promptPickPool`/`promptPickAskable` (the predicate the
   sheet refuses on) for a MANDATORY graveyard pick — an optional "you may"
   pick has no target to want. Attacks are left out: their targeted text is
   a trigger's, and a trigger with no target does nothing while the attack
   stays legal.

   v5.07 refused only the TWO that print nothing else (Astral Etchings,
   Memorial Ground); v6.00 refuses all six (a target is required, below). */
function playTargetWhy(s, c, seat){
  if(!c || P.isAttack(c) || c._attackRx) return null;
  const pw = pumpTargetWhy(s, c, seat);
  if(pw) return pw;
  if(typeof c.name !== "string") return null;
  const sd = (s && s.sides && s.sides[seat]) || {};
  const foeSd = (s && s.sides && s.sides[seat === 0 ? 1 : 0]) || {};
  const fx = P.fxParse(c);
  /* A TARGET IS REQUIRED (v6.00). RULING (user, 2026-11-13): a card that
     requires a target cannot be played when it has no legal target
     (re-asked as "NEEDS A RULING: Preserve Tradition / Pass Over with NO
     legal target: playable?"; CR 5.1.4a/5.1.5 do not say outright). It
     confirms the 2026-11-07 ruling below and covers activations too.
     RULING (user, 2026-11-07), asked whether
     Preserve Tradition can be played with no legal target: "You're right -
     target required." CR 5.1.4a "…if any resolution abilities generate
     effects that require a target, the player must declare all legal
     targets for those effects." CR 5.1.5 "…or the parameters of the
     proposed card are illegal, the card is illegal to play…"

     So EVERY targeted op asks, and the v5.07 exemption is gone — a card that
     prints something beside its target (Edict of Steel's go again, the
     Mystic instants' transcend) is refused like one that prints nothing
     else. An untargeted op ("an aura you control", Re-Charge!'s "a") asks
     nothing: there is no parameter to declare. */
  for(const op of (fx.ops || [])){
    const k = op[0], spec = op[1] || {};
    /* A REFUSAL IS READ BY WHOEVER ATTEMPTED IT, so "you" is right here
       (v2.83); the opponent's zone is named through `sp`. */
    if(k === "ctrPut" && spec.target && !ctrPutCands(sd, spec).length)
      return c.name + ": you control nothing it can target";
    if(k === "pickPrompt" && spec.zone === "grave" && (spec.min == null || spec.min >= 1)
       && !PR.promptPickAskable(PR.promptPickPool(sd, spec), spec))
      return c.name + ": nothing in your graveyard can be its target";
    /* Pass Over — the candidates `runOps`' own `foePick` branch reads. Only
       the graveyard form names a CARD as its target; the hand form's target
       is a hero, which always exists. */
    if(k === "foePick" && spec.zone === "grave"
       && !((foeSd.grave || []).filter(promptFilter(spec.filter))).length)
      return c.name + ": nothing in " + sp(foeSd) + " graveyard can be its target";
    /* Scuttle Toes — "{u} target ally you control" (v6.25). An ally is a
       board entry's kind (`G.isAlly`), the same reader the resolution asks;
       with none the activation is illegal, not a paid no-op. */
    if(k === "untapAlly" && !((sd.board || []).filter(b => b && b.card && G.isAlly(b))).length)
      return c.name + ": you control no ally for it to target";
    /* A Drop in the Ocean — "target attack" is any attack on the chain:
       the open link, or the trainer's scripted swing (`incoming`, which
       never opens a `pend`). The parser flags the printed word. */
    if(k === "atkMinus" && op[2] && op[2].target
       && !((s && s.pend && s.pend.card) || ((s && s.incoming) || 0) > 0))
      return c.name + ": no attack is on the chain for it to target";
    /* "TARGET <qual> ATTACK GETS GO AGAIN" AT INSTANT SPEED (v6.47, Luminaris' ability):
       the qualified `ga` op is only ever read off a printed target, so the attack on the
       chain must be one the qualifier names — `rxNoTargetWhy`, the reader the reaction
       window asks. The line does not say "you control", so neither does this. `fxParse`
       lifts a bare qualified `ga` off `ops` into `fx.gaQ`, so it is asked there. */
  }
  if(fx.gaQ && !((fx.self || 0) > 0) && !P.isAR(c)){
    if(!(s && s.pend && s.pend.card)) return c.name + ": no attack is on the chain for it to target";
    const why = rxNoTargetWhy(s, c);
    if(why) return why;
  }
  return null;
}

function rxNoTargetWhy(s, c, defenders){
  if(!c) return null;
  const fx = P.fxParse(c);
  const tgt = s && s.pend && s.pend.card;
  const qo = {pumped: pendPumped(s), atk: true};
  /* A FOURTH HOME FOR A TARGET (v5.21). Shred prints "target card
     defending an Assassin attack", and its restriction rides on
     `fx.defDebuff` — not `modes`, `selfQ` or `gaQ`, the three v4.88 named.
     Its target is a DEFENDER, so it has two halves: the attack must be the
     kind the line names, and something must be defending. The wall is
     fixed before the reaction step opens (CR 7.3 precedes 7.4), so an
     empty one has no legal target. WHICH CARDS DEFEND is the caller's
     answer (v3.89) — `attackRx` picks among exactly that list — and a
     caller that says nothing gets the empty wall: weaker and visible. */
  if(fx.defDebuff){
    const dq = fx.defDebuff.q;
    if(dq && !(tgt && P.qualMatches(dq, tgt, qo)))
      return c.name + " targets a card defending " + P.qualLabel(dq) + " — "
        + (tgt ? tgt.name : "this attack") + " isn't one";
    if(!(defenders || []).filter(Boolean).length)
      return c.name + ": nothing is defending — it has no card to target";
  }
  if(fx.modes && fx.modes.length){
    if(tgt && fx.modes.some(md => md.q && P.qualMatches(md.q, tgt, qo))) return null;
    return c.name + ": no mode of it can target " + (tgt ? tgt.name : "this attack");
  }
  const q = fx.selfQ || fx.gaQ;
  if(!q || (tgt && P.qualMatches(q, tgt, qo))) return null;
  return c.name + " targets " + P.qualLabel(q) + " — " + (tgt ? tgt.name : "this attack") + " isn't one";
}

/* `o.cardPrice` (QA-A H-4, ship/ai-misplays; the AI seat asks for it, gated per
   seat): a barrier paid out of FLOATING resources is priced in resources, as
   before, but one that needs a card PITCHED for it is priced as the card. A hit
   on the other seat's turn pitches a whole card for {r} that the end of the turn
   then wipes, so 37 soaks in 24 games gave a card to stop 1 point. Pitched for,
   it is taken only at lethal or when the card stops CARD_SOAK points or more.
   THE CARD IS WEIGHED, NOT THE PIECE (v9.05, Gemini's finding): asked of each piece
   alone, three Arcane Barrier 1s were refused one by one under a hit of 5 that one
   blue pays them all against, and the Coach told a player wearing them to take it.
   So: what the pieces stop with n cards pitched (dearest pitch first, the way
   `pitchPick` pays), and one more card only while it earns its price. */
const CARD_SOAK = 2;
/* A SHEET'S REACH FOR ITS OWNER: the sheet's own number, or — under the lean
   rules, where the sheet carries none (prompts.js `ownerReach`) — the owner's
   own count from the side it holds whole. */
const reachOf = (live, sd) => live.avail != null ? live.avail
  : ((sd && sd.res) || 0) + ((sd && sd.hand) || []).reduce((a, c) => a + ((c && c.pitch) || 0), 0);
function soakPolicy(live, sd, opt){
  if(!live || !live.options) return [];
  const lethal = ((sd && sd.hp) || 0) - (live.amount || 0) <= 0;
  const within = reach => {
    const sel = [];
    let spent = 0, soaked = 0;
    live.options.forEach((o, i) => {
      if(soaked >= (live.amount || 0)) return;                       /* already covered */
      if(o.kind === "spellvoid"){ sel.push(i); soaked += o.amount || 0; return; }
      if(!lethal && (o.cost || 0) > (live.amount || 0) - soaked) return;  /* a bad deal */
      if(spent + (o.cost || 0) > reach) return;                      /* cannot reach it */
      sel.push(i); spent += o.cost || 0; soaked += o.amount || 0;
    });
    return {sel, stops: Math.min(soaked, live.amount || 0)};
  };
  const all = reachOf(live, sd);
  if(lethal || !(opt && opt.cardPrice)) return within(all).sel;
  let paid = (sd && sd.res) || 0, best = within(Math.min(all, paid)), at = 0;
  ((sd && sd.hand) || []).map(c => (c && c.pitch) || 0).filter(p => p > 0).sort((a, b) => b - a).forEach((p, k) => {
    const more = within(Math.min(all, paid += p));
    if(more.stops - best.stops >= CARD_SOAK * (k + 1 - at)){ best = more; at = k + 1; }
  });
  return best.sel;
}

/* ---- WOULD THIS SEAT PAY TO AVOID WHAT THE CARD PRINTS? (v2.75) ------
   The other half of "target hero may pay". Pure and out here for the same
   reason `soakPolicy` is: the trainer's answer path is a closure inside
   `Battle`, so a source scan is the only check available there, and a scan
   is satisfied by whatever survives deleting the gate.

   It replaces the noop "the dummy pays no costs, so it always declines" —
   which was never a rule, only a fact about a prop that could not pay.

   THE RULE IT FOLLOWS is the same one `soakPolicy` follows and for the same
   reason: do not spend more than the thing is worth. A card is worth about
   a card, so it pays when the cost is within what it can reach AND it is
   not emptying itself to do it — with the usual override that at lethal
   nothing it holds is worth more than being alive. A seat that pays every
   toll every time is the shape that made both seats block 41 of 41
   attacks.

   Returns a boolean; the caller turns it into the prompt's `choice`. */
function payPolicy(live, sd){
  if(!live) return false;
  const cost = live.cost || 0;
  /* ---- A PRICE THIS FUNCTION CANNOT WEIGH IS NOT NO PRICE (v4.24) ----

     `cost` is RESOURCES, and the whole of what is weighed below. The
     `pay` sheet carries three other cost verbs that leave as DATA — the
     tap, the destroy and (v4.24) the counter — and `payCostSpec` sets
     `cost: 0` when the price is the PERMANENT ITSELF. So `cost <= 0 →
     true` was reading "destroy this Legs piece" as free and taking it
     every time it was offered, on both of v3.93's cards.

     THE STANDING POLICY IS TO DECLINE WHAT IS OPTIONAL AND CANNOT BE
     WEIGHED. `sparring.js` states it twice for boost, in as many words,
     and gives the reason: declining can never make the seat stronger than
     printed. A function with no model of board value must not price a
     permanent at zero and call the trade free.

     IT IS THE SHAPE, NOT THE VERB. Any spec carrying a non-resource price
     falls here, so the next cost verb inherits the answer rather than
     rediscovering it (v3.43: a guard belongs to the shape). */
  /* RULING-B: a "may choose to" destroy whose piece is already gone spends
     nothing (CR 1.8.3b), so it is not a price to weigh. */
  const _gone = live.destroyEffect && live.destroyUid != null
    && !((sd && sd.gear) || []).some(x => x && x.uid === live.destroyUid && !x.destroyed);
  const otherPrice = (live.destroyUid != null && !_gone) || !!live.tapHero
                  || !!live.spendCtr || (!!live.taps && live.tapUid != null);
  if(cost <= 0) return !otherPrice;
  if(otherPrice) return false;
  if(cost > reachOf(live, sd)) return false;          /* cannot reach it */
  const res = (sd && sd.res) || 0;
  const hand = ((sd && sd.hand) || []).length;
  /* Free from the floating pool — always worth it, nothing is given up. */
  if(cost <= res) return true;
  /* Otherwise it costs CARDS, so weigh it against what it saves. Paying
     with the last card in hand to avoid discarding a card is a straight
     loss; paying out of a full grip is fine. */
  if(hand <= 1) return false;
  return true;
}

return {EAR, traverse, makeEffects, fileWall, temperHold, victimPick,placeStartItem, jabTargets, arsNoOpWhy, DEFENDS_CONDS, defendsCondMet, CTX_KEYS, ACT_IF_KINDS, controlsAuraOf, PLAY_IF_KINDS, playIfOk, chainAtkOf, had6ThisTurn, defBuffOf, defenderByUid, defPerCount, powPer, tieGrantOf, lifeAhead, lifeBehind, CONDONHIT_CONDS, condOnHitKnown, leavePayout, CONDONLEAVE_CONDS, condOnLeaveMet, defendValue, defSelfMet, armNextTurn, restampHalving, returnStolen, pendPumped, attackBase, basePowOf, defLimitWhy, rxNoTargetWhy, pumpTargetWhy, playTargetWhy, ctrPutCands, rxPumpTotal, thawFrost, thawFreeze, resolveInertia, tickSuspense, sweepArena, sweepGear, thisWayMet, heaveOffer, heave, beginEndPhase, closeChainGrants, settleIntellect,
        activateIfOk, handAbilityOK, handAbilityWhy, soakPolicy, payPolicy};
});
