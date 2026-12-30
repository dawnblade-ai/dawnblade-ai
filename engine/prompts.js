/* ============================================================
   Dawnblade engine — prompts.js (Phase 2)

   THE THING 26 RULINGS ARE WAITING ON.

   A quarter of the recorded rulings describe the same shape: stop, show
   the player something, let them choose. Until now the trainer had one
   hardcoded flow (`opt`) welded to side 0, so every one of those rulings
   was blocked on the same missing machinery.

   This module is that machinery, as DATA rather than code. A ruling
   becomes a spec object — which side is asked, which zone is drawn from,
   what filters it, how many, where the picks go — and the trainer renders
   and resolves it without a new branch per card. That is the same
   discipline as the golden rule: the parser reads card text, the spec
   describes the choice, and nobody hardcodes a card by name.

   PROMPTS ARE ADDRESSED TO A SIDE. `spec.side` is 0 (you) or 1 (the
   opponent) — the indices engine/sides.js and the pregame throw use. In
   the trainer that is nearly always 0, but the shape is what multiplayer
   needs: Cold Snap's ruling has the OPPONENT choosing whether to pay, and
   intimidate shows the opponent's hand.

   PURITY: this module moves cards between zones and nothing else. It
   never runs a card effect — `applyPrompt` returns the ops it wants run
   and the trainer feeds them to `runOps`, which is where effects live.
   Same for costs: it reports `pay`, it does not reach into resources.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./parser.js"), require("./game.js"));
  else root.DawnPrompts = factory(root.DawnParser, root.DawnGame);
})(typeof self!=="undefined" ? self : this, function(P, GM){

const {isAttack, printedKw, arcAmount} = P;

/* Zones a prompt may draw from. `arsenal` is a single card and `board`
   holds wrappers rather than cards, so both are normalised on read. */
const PROMPT_ZONES = ["hand","deck","grave","banish","soul","pitch","arsenal","board","gear"];

/* WHAT A PLAYER CALLS A ZONE (v4.59). The state keys are field names and
   one of them is not a word anybody says: this module's own default hint
   read "From your grave." on every pick that did not supply its own, and
   `abCostWhy`'s new refusal needed the same noun on both boards. In a
   training sim the feed is the lesson (v3.60, v4.24), and two spellings of
   one noun across two boards is the mirror the no-mirror rule exists to
   stop — so it is ONE reader here, where the zone vocabulary already lives.

   IT IS TOTAL OVER `PROMPT_ZONES` AND THE FALLBACK IS THE KEY. Two keys
   differ, which is why this is not a table of nine rows nobody reads
   (v4.11, v4.50: unclaimed vocabulary is dead code that reads like a rule)
   — and a zone whose key is already the word needs no entry.

   `banish` JOINED AT v4.92, when the play door's zone refusal started
   asking this reader on both boards: the table said "cannot be played from
   your banish", and the trainer spelled the graveyard by hand beside it —
   two spellings of one refusal, which a review of v4.91 caught. */
const ZONE_WORDS = {grave: "graveyard", banish: "banished zone"};
const promptZoneWord = z => ZONE_WORDS[z] || String(z || "");
/* WHERE A PICK SENDS A CARD, IN WORDS (v5.28). `spec.to` is a state key
   too, and the shared pick line printed it raw — "Swift Shot → deckTop
   from grave." One reader, beside the zone word, and the possessive is the
   caller's: the shared feed says "the", a sheet's hint says "your". */
const promptDestWord = (to, pos) => {
  const p = pos || "the";
  if(to === "deckTop") return "the top of " + p + " deck";
  if(to === "deckBottom") return "the bottom of " + p + " deck";
  if(to === "gear") return "play, equipped";
  if(to === "board" || to === "arena") return p + " arena";
  return p + " " + promptZoneWord(to);
};

/* WHAT IS IN ONE ZONE OF ONE SIDE. Split out of `promptZone` (v4.59) so a
   caller holding only a SIDE can ask the same question: `judge.abCostWhy`
   takes `(sd, ab)` and has no game to index, and the alternative was a
   synthetic `{sides:[sd]}` at the call site or a second copy of the three
   zone shapes. `promptZone` is still the one reader — this is its body, the
   way `faceUpArsenal` was exposed rather than duplicated (v4.05). */
function promptSideZone(s, zone){
  if(!s) return [];
  if(zone === "arsenal") return s.arsenal ? [s.arsenal] : [];
  if(zone === "board") return (s.board||[]).map(b=>b && b.card).filter(Boolean);
  /* A DECLARED DEFENDER IS NOT IN THE HAND (Alpha M6, the sweep of J22/J27). CR 7.3.2d, verbatim: "All declared cards
     for an attack-target are put onto the active chain link as a single multi-event as defending cards". Both boards
     keep a declared hand card on `hand` (its uid on `blockH`) only as a representation, so a pick out of the hand
     offered it: Blaze's banish, Prism's soul put and a "put a card from your hand on the bottom" each took a card the
     wall was still counting, and `invariants.js` (DECLARED-NOT-IN-HAND) named all three in chaos. `parser.handFree` is
     the one reader of "the hand without the wall" (v5.04). */
  if(zone === "hand") return P.handFree(s);
  return s[zone] || [];
}
function promptZone(game, side, zone){
  return promptSideZone(game.sides[side], zone);
}

/* Selection filters read printed card FIELDS — type text, pitch, cost,
   power, name. They never interpret rules text; that is the parser's job.
   A filter spec is a plain object and every key present must match, so
   {pitch:3, type:"attack"} means "a blue attack". */
function promptFilter(spec){
  if(!spec) return () => true;
  return c => {
    if(!c) return false;
    /* "ANOTHER" — the printed exclusion `optFilter` reads off the card.
       It is STRUCTURAL rather than a field, so the uid cannot come from
       the parse (`fxParse` memoizes on name|pitch, and one parse serves
       every copy of the card); the QUEUE SITE supplies it as `notUid`.

       A `notSelf` filter that was never given a uid refuses EVERYTHING
       rather than falling through to offer the source itself. Offering it
       is stronger than printed, and Sigil of Silphidae is the case that
       makes this concrete: by the time its LEAVE trigger asks, the Sigil
       is an aura sitting in the very graveyard it banishes from, so a
       dropped exclusion lets it eat itself for a free arcane damage.
       Refusing is weaker than printed and visible; the other direction
       steals games. */
    if(spec.notSelf && spec.notUid == null) return false;
    /* AND A DYNAMIC COST BOUND THAT WAS NEVER RESOLVED (v3.92), for the
       identical reason. `costLtDrac` says "cost less than the number of
       Draconic chain links you control" and the QUEUE SITE turns it into
       a `costLe` against the chain as it stands — because `fxParse`
       memoizes and a number in the parse freezes. A filter that still
       carries the flag was never given the count, and an unknown key that
       simply falls through would admit EVERY card, which is exactly the
       sev-3 the refusal it replaced was protecting against. */
    if(spec.costLtDrac) return false;
    if(spec.notUid != null && c.uid === spec.notUid) return false;
    /* SEVERAL EXCLUSIONS (v6.40) — the cards a wall has declared are in
       the hand zone and are not in the hand. Supplied by the QUEUE SITE,
       like `notUid`: uids never live in a parse. */
    if(spec.notUids && spec.notUids.indexOf(c.uid) >= 0) return false;
    /* THE ONE CARD A DECLARATION NAMED (v5.72) — an activated ability's
       target is declared when it is activated, and when the ability
       resolves the pick it queues is narrowed to exactly that card. A
       target that has left the zone leaves the pool empty, which is how a
       fizzle is read. The QUEUE SITE supplies it, never the parse
       (`fxParse` memoizes on name|pitch: a uid in a parse names whichever
       copy parsed first). */
    if(spec.onlyUid != null && c.uid !== spec.onlyUid) return false;
    if(leanPh(c)) return true;
    if(spec.type === "attack" && !isAttack(c)) return false;
    if(spec.type === "nonAttack" && isAttack(c)) return false;
    if(spec.tt != null && !new RegExp(spec.tt, "i").test(c.tt||"")) return false;
    /* THE STRUCTURED ARRAY IS THE AUTHORITY, and for a TYPE it is the only
       safe reader. `tt` is a display string and the database's two fields
       disagree on five records — it calls Den of the Spider and Lair of
       the Spider "Action Defense Reaction", and BOTH are in this pool. A
       `tt` regex asking "is this an action card" would offer either of
       them as a legal choice; `ty` says Defense Reaction and a reaction is
       not an action. (`\baction\b` also keeps "Reaction" from matching as
       a substring, which is the other half of the same trap.) */
    /* `ty` ACCEPTS A LIST, AND EVERY WORD MUST BE PRESENT (v3.39).
       "A Wizard non-attack ACTION CARD" is two type words at once, and a
       single-word `ty` can only ask one of them — asking "action" alone
       offers a Runeblade action, asking "wizard" alone offers a Wizard
       attack. A string still means one word, so every existing caller is
       untouched. */
    if(spec.ty != null){
      const want = Array.isArray(spec.ty) ? spec.ty : [spec.ty];
      const have = (c.ty||[]).map(t => String(t).toLowerCase());
      if(!want.every(w => have.indexOf(String(w).toLowerCase()) >= 0)) return false;
    }
    if(spec.pitch != null && (c.pitch||0) !== spec.pitch) return false;
    if(spec.costLe != null && (c.cost||0) > spec.costLe) return false;
    if(spec.costGe != null && (c.cost||0) < spec.costGe) return false;
    if(spec.powerGe != null && (c.power||0) < spec.powerGe) return false;
    if(spec.powerLe != null && (c.power||0) > spec.powerLe) return false;
    if(spec.defGe != null && (c.def||0) < spec.defGe) return false;
    /* ---- "AN EFFECT THAT DEALS ARCANE DAMAGE" (v3.39) ---------------
       A PARSED FACT, NOT A PRINTED FIELD, and that is a deliberate
       widening of this reader rather than an accident. Every other key
       here reads a printed value; Blaze's ability asks about what the
       card's TEXT DOES, and `fxParse` is the one thing that can answer
       it. It is honest because the question has an exact answer — the
       card's unconditional arcane op — rather than being a free-text
       match, which is what `optFilter` still refuses.

       AN UNPARSED OR CONDITIONAL ARCANE ANSWERS 0, so such a card is not
       offered. Weaker than printed and visible; offering a card whose
       arcane the engine cannot count would make X wrong, and X is the
       COST. */
    if(spec.arcGe != null || spec.arcLe != null){
      const amt = arcAmount(c);
      if(spec.arcGe != null && amt < spec.arcGe) return false;
      if(spec.arcLe != null && amt > spec.arcLe) return false;
    }
    /* A PRINTED KEYWORD LINE IS A PRINTED FIELD (v3.33). "A card WITH
       CRUSH" was refused as a rules-text qualifier while nothing could
       answer it honestly; `printedKw` can, and it asks the precise
       question — does the card CARRY the keyword as printed rules text,
       not does the word appear somewhere in a sentence. That distinction
       is the whole reason `hasKw` is the wrong predicate here: it is
       deliberately loose, and a card that merely REFERENCES crush would
       otherwise be a legal thing to reveal. Same call v3.31 made for
       stealth in a target qualifier. */
    if(spec.kw != null && !printedKw(c, spec.kw)) return false;
    if(spec.name != null && !new RegExp(spec.name, "i").test(c.name||"")) return false;
    return true;
  };
}

/* THE LEAN POOL (M13 S2c part 3). On a `lean` state (each seat's own copy of
   the table: its own side whole, the foe's hidden cards as placeholders) an
   observer builds the OWNER's sheet, and a filter cannot read a placeholder's
   type, pitch or cost — it has none. So while a lean state is being judged
   (`judge.legal`/`reduce` enter `leanScope`), a placeholder passes every FIELD
   test: the pool is every hidden slot, the sealed confirm's `cards` names the
   real pick (`judge.seal`), and the owner's own `legal`/`sealWhy` checks it on
   the state that can read it. The STRUCTURAL exclusions (`notSelf`, `notUid`,
   `onlyUid`, an unresolved bound) still refuse: they are uids, not fields. A
   full state holds no placeholder and a view outside a lean judgement keeps
   today's answer, so the referee and the AI see no change. */
/* one counter, `parser.js`'s (S2d: `payCeiling` reads it too) */
const leanScope = P.leanScope, leanPh = P.leanPh;

/* ---- TWO TARGETS IN ONE SENTENCE (v4.59) ----------------------------
   > "Put target Runeblade attack action card AND target Runeblade
   >  non-attack action card from your graveyard on top of your deck in
   >  any order." — CROWN OF DICHOTOMY, the pool's ONLY record naming two
   >  targets in one sentence (measured over 797)

   A LIST of filters, and what it asks is a PERFECT MATCHING: every filter
   covered by a DISTINCT card. That is the whole difference between reading
   this card and dropping a printed restriction — folded into ONE filter
   (the union, `max: 2`) the sheet happily accepts TWO attacks, which the
   printed line does not permit. v2.30's arrow buff landing on a sword and
   v3.31's swallowed tail, one prompt variant over, and the direction that
   steals games.

   "EVERY CARD MATCHES SOMETHING" IS THE WRONG TEST AND PASSES THE BUG.
   Two Runeblade attacks each match the attack filter, so a per-card scan
   answers TRUE while the non-attack filter goes uncovered. It is Kuhn's
   augmenting path rather than a pair of loops, so a third target needs no
   second body — and with an empty `filters` it answers TRUE, which is what
   keeps every existing single-`filter` caller on exactly the path it was
   on. */
/* ---- WOULD A PICK HAVE ANYTHING TO ASK? (v4.59) ---------------------
   `buildPrompt` has answered null for an empty candidate pool since this
   module was written, which is how a prompt politely skips itself instead
   of showing an empty sheet. That is right there and WRONG at the
   ACTIVATION: measured, FIVE pool activation lines have a pick as their
   payload, and for three of them the cost is paid and the sheet then skips
   — Fai's three resources and his once-per-turn on an empty graveyard, and
   the Halo and the Hood DESTROYING THEMSELVES on an empty hand. v2.04 made
   an unpayable cost INERT on purpose; v4.49 states the mirror, that a PAID
   cost which does nothing is the player losing value for a play the rules
   should have refused first (v3.11).

   SO THE PREDICATE IS SHARED RATHER THAN RESTATED. `abCostWhy` and the
   trainer both ask the same two questions `buildPrompt` asks, off the same
   pool, so the legality and the sheet cannot disagree about whether there
   is anything to choose — the rule `abDiscardCost` already follows with
   `promptFilter`. Blaze's own by-name refusal (v3.39) stays and is
   STRONGER: it also asks what the energy pool can afford, which is a
   dynamic bound no candidate scan can know.

   THE POOL TAKES A SIDE, not a game, because `abCostWhy` is handed
   `(sd, ab)` and has none — `promptSideZone`'s reason, one layer up. */
function promptPickPool(sd, spec){
  const filters = spec.filters && spec.filters.length ? spec.filters : null;
  const pass = filters ? (c => filters.some(f => promptFilter(f)(c)))
                       : promptFilter(spec.filter);
  return (spec.cards ? spec.cards.filter(Boolean)
                     : promptSideZone(sd, spec.zone || "hand")).filter(pass);
}
function promptPickAskable(pool, spec){
  if(!pool.length) return false;
  const filters = spec.filters && spec.filters.length ? spec.filters : null;
  return !filters || promptMatchSet(pool, filters);
}

/* THE ASSIGNMENT ITSELF, not merely whether one exists (v4.59). One body,
   because `judge.autoAnswer` has to ANSWER the sheet and not only judge an
   answer: its pick branch selected cards until `sel.length >= min`, which on a
   multi-target sheet can be two Runeblade ATTACKS — and then `promptConfirm`
   is refused by `judge.legal`, which is a REFUSAL, and a refusal is always a
   bug in the policy by `sparring.js`'s own contract. Proposed again every
   tick, that is v4.54's livelock exactly.

   LATENT TODAY AND MEASURED: `defaultPicks` never wears the Crown, so no
   driven game opens the sheet — which is why the ladder reports 0 refusals
   either way and why this had to be read rather than counted (v3.50).

   THE ORDER IS THE FILTERS' PRINTED ORDER, which is deterministic and is not
   a judgement about card text (v2.46: a ranking that leaves ties unbroken is
   a desync waiting to happen). */
function promptMatchAssign(cards, filters){
  if(!filters || !filters.length) return [];
  const list = (cards||[]).filter(Boolean);
  const ok = filters.map(f => {
    const t = promptFilter(f);
    const out = [];
    list.forEach((c, i) => { if(t(c)) out.push(i); });
    return out;
  });
  const owner = new Array(list.length).fill(-1);
  const assign = (fi, seen) => {
    for(const ci of ok[fi]){
      if(seen[ci]) continue;
      seen[ci] = true;
      if(owner[ci] < 0 || assign(owner[ci], seen)){ owner[ci] = fi; return true; }
    }
    return false;
  };
  for(let fi = 0; fi < filters.length; fi++)
    if(!assign(fi, new Array(list.length).fill(false))) return null;
  const pick = new Array(filters.length).fill(-1);
  owner.forEach((fi, ci) => { if(fi >= 0) pick[fi] = ci; });
  return pick;
}
/* A FUNCTION DECLARATION, not a const arrow: `promptPickAskable` sits ABOVE
   this in the file and calls it, and this file's own history has a note about
   a `const` arrow in the temporal dead zone (v3.12's `quotedOnHit`). Hoisted,
   the order in the file cannot matter. */
function promptMatchSet(cards, filters){ return !!promptMatchAssign(cards, filters); }

/* Turn a queued spec into a live prompt, or null when there is nothing to
   ask — an empty zone, a cost that cannot be met. Returning null is how a
   prompt politely skips itself instead of showing an empty sheet. */
/* WHAT A SIDE CAN REACH FOR A PAY OR SOAK SHEET: floating resources plus what
   its hand would pitch for (pitching is on demand, RULING 2026-08-01).
   UNDER THE LEAN RULES IT IS THE OWNER'S (M13 S2c, HIDDEN-HANDS.md §8 item 4):
   the sum reads every hidden card in that hand, so a seat holding the foe's
   hand as placeholders cannot compute it. On a `lean` state it is null — the
   sheet opens with every option and the OWNER answers it (it knows its hand);
   the observer applies the answer. `view.js` withholds it from the other
   seat on every state: the number is the foe's hand. */
function ownerReach(game, side, spec){
  if(spec.avail != null) return spec.avail;
  if(game && game.lean) return null;
  const sd = (game.sides || [])[side] || {};
  /* a declared defender is on the chain, not in the hand: it pays for nothing (J490, v9.72; CR 7.3.2d) */
  return (sd.res || 0) + P.payCeiling(sd);
}

/* A VEILED SEARCH (M13 S2, handoff 42 item 1): a FILTERED pick out of the owner's own HIDDEN zone (its deck, or a
   hand holding a card the other seat has not seen) — Prism's "Search your deck?", Golden Tipple's discard, Bull's
   Eye Bracers' arrow. Which cards match, how many, and whether ANY does are the owner's hidden information, so:
   the sheet ALWAYS opens for its owner, even with no match (CR: a search may fail to find; the owner confirms an
   empty sheet), and is never confirmed on the spot (`promptForcedSel`); the other seat sees it veiled
   (view.js `veilPrompt`). Decided only by what both seats know: the deck's size, the hand's known marks (`_kh`),
   a placeholder. A structural filter (uids only) or a caller's pool is not a search. A two-target sheet
   (`filters`) is not veiled: an unsatisfiable one must still skip itself (v4.44's livelock). */
const STRUCT_FILTER = {notUid: 1, notUids: 1, onlyUid: 1};
function promptVeiled(sd, spec){
  if(!spec || spec.tag !== "pick" || spec.cards || (spec.filters && spec.filters.length)) return false;
  if(!spec.filter || !Object.keys(spec.filter).some(k => !STRUCT_FILTER[k] && spec.filter[k] != null)) return false;
  const zone = spec.zone || "hand";
  if(zone === "deck") return (sd.deck || []).length > 0;
  if(zone === "hand") return P.handVeiled(sd);
  return false;
}

function buildPrompt(game, spec){
  const side = spec.side != null ? spec.side : 0;
  const base = {tag:spec.tag, side, src:spec.src||"", cards:[], sel:[], down:[]};
  if(spec.tag === "opt"){
    const n = spec.n || 1;
    const look = promptZone(game, side, "deck").slice(0, n);
    if(!look.length) return null;
    /* A REORDER, NOT AN OPT (v3.71). Spire Sniping prints "look at the top
       2 cards of your deck, then put them back IN ANY ORDER" — nothing may
       go to the bottom, so the toggle means "this one goes second" instead.
       Opt-in (v3.58's rule), so an ordinary opt is untouched, and carried
       explicitly because A SPEC ONLY CARRIES FIELDS THIS FUNCTION KNOWS
       ABOUT (v2.34's `arsStamp`, the fifth field to prove it).

       WITH ONE CARD THERE IS NO ORDER TO CHOOSE. A sheet offering a single
       forced choice is a tap that teaches nothing (v3.55), and unlike opt
       there is no "or the bottom" alternative to make it a real decision. */
    if(spec.keepTop && look.length < 2) return null;
    /* THE DRAW ORDER IS THE PLAYER'S (v5.45). Opt prints "put them back on
       top or bottom IN ANY ORDER", so the kept cards carry an ORDER, a
       permutation of the indices dealt (QUEUE v4 S12). It opens in the
       dealt order, which is what the seat policy keeps, and only
       `promptMove` changes it. */
    /* `ops` (v6.40): what the card prints AFTER the opt, run by
       `applyAnswer`'s caller once the deck is in the chosen order. */
    return {...base, cards:look, n, keepTop: !!spec.keepTop, order: look.map((_,i)=>i), ops: spec.ops || [],
      title: spec.title || (spec.keepTop ? ("Reorder the top " + n) : ("Opt " + n)),
      hint: spec.hint || (spec.keepTop
        ? ("Top " + n + " cards of your deck. Tap a card to put it UNDER the rest. "
           + "◀ ▶ change the order you draw them in.")
        : n === 1 ? "Top card of your deck. Tap it to send it to the bottom."
        : ("Top " + n + " cards of your deck. Tap a card to send it to the bottom. "
           + "◀ ▶ change the order you draw them in."))};
  }
  /* WHICH WARD STOPS THE DAMAGE (J284, v9.39). A pick out of what the hero being hit controls, worked out HERE, because
     the answer to an earlier hit may have spent one since this was queued. `ward` is the rest of the hit ({kind, amount,
     left, only, stopped}, effects.js "warded"); null when there is no choice left, and then `promptLapse` lets the hit go on. */
  if(spec.tag === "pick" && spec.ward){
    const w = spec.ward, list = P.wardAsk(game.sides[side], w.left, w.only);
    if(!list) return null;
    const alone = list.some(x => x.ward >= w.left);
    return {...base, zone: null, cards: list.map(x => ({...x.card, uid: x.uid})), min: 1, max: 1, to: null, optional: false,
      filters: null, ops: [], by: spec.by != null ? spec.by : null, wayRider: spec.wayRider || null,
      wards: list.map(x => ({ward: x.ward, where: x.where, ctr: x.ctr, same: x.same})),
      ward: {...w, only: w.only || P.wardBearers(game.sides[side]).map(x => x.uid)},
      title: w.left + " damage is coming. " + (alone ? "Which one stops it?" : "Which one goes first?"),
      hint: "The one you choose is destroyed."};
  }
  if(spec.tag === "pick"){
    const zone = spec.zone || "hand";
    /* CANDIDATES MAY BE THE CALLER'S, the way `target`'s already are — a
       choice does not always live in one zone. Cold Snap's freeze picks
       from the opponent's ARSENAL and their ALLIES together, which is two
       zones, and teaching `promptZone` a synthetic third would put a rules
       decision inside a module that is meant to stay data-driven. */
    /* THE CANDIDATE POOL IS THE UNION WHEN THE CARD NAMES SEVERAL TARGETS
       (v4.59), because a card that is only ever legal for the second
       target must still be offered. What stops the player taking two of
       the first is `promptReady`'s perfect matching, not this filter.

       AND AN UNSATISFIABLE SHEET IS REFUSED RATHER THAN BUILT. `judge.legal`
       freezes the game for BOTH seats while a prompt is live, so a sheet
       whose Confirm can never light is a hard LIVELOCK — v4.44's finding,
       which is why the table got a sheet at all. Both boards refuse the
       ACTIVATION first, through this same predicate; this is the second line
       of the same defence and it is needed for v2.04's reason, that `reduce`
       is fed by JSON off a wire. */
    const filters = spec.filters && spec.filters.length ? spec.filters : null;
    const pool = promptPickPool(game.sides[side] || {}, spec);
    const veiled = promptVeiled(game.sides[side] || {}, spec);
    if(!veiled){ if(!promptPickAskable(pool, spec)) return null; }
    /* "ANY NUMBER OF CARDS" IS RESOLVED HERE, AGAINST THE POOL THIS
       FUNCTION HAS ALREADY FILTERED (v4.43). Hope Merchant's Hood is the
       pool's first multi-card pick — every other `pickPrompt` in the
       parser is `max: 1` — and its bound is the CANDIDATE COUNT, not a
       number anybody can write down: `fxParse` memoizes on `name|pitch`,
       so a hand size in the parse freezes at whatever the first reader
       saw (v3.39, v3.92), and supplying it at the queue site would be a
       second place that has to re-derive the same filter. The clamp is
       already here; "all of them" is just the clamp with no other bound. */
    /* WITH `filters` THE COUNT IS THE LIST'S LENGTH AND NOTHING ELSE
       (v4.59). "Target X and target Y" names exactly two, so deriving both
       bounds from the list leaves no way for a spec's `min`/`max` to
       disagree with the matching rule that gates Confirm — two records of
       one fact (v3.61), and the record that would drift is the one nobody
       reads. */
    const max = filters ? filters.length
      : Math.min(spec.maxAll ? pool.length : (spec.max != null ? spec.max : 1), pool.length);
    const min = filters ? filters.length
      : Math.max(0, Math.min(spec.min != null ? spec.min : max, max));
    return {...base, zone: spec.cards ? null : zone, cards:pool, min, max,
      to: spec.to || null, optional: min === 0, ...(veiled ? {veiled: true} : {}),
      /* A SPEC ONLY CARRIES FIELDS `buildPrompt` KNOWS ABOUT (v2.34's
         `arsStamp` rule, and this is the NINTH field to prove it, now with
         `test/speccensus.test.js` standing behind it). Dropped here, the
         perfect matching has nothing to match against: `promptReady` falls
         back to `sel.length >= min`, Confirm lights on any two cards, and
         Crown of Dichotomy puts TWO Runeblade attacks back — the printed
         second target silently deleted. */
      filters,
      /* THE "IF YOU DO" RIDER. A pick with `min:0` is an OPTIONAL COST —
         "you may banish an aura from your graveyard. If you do, deal 1
         arcane damage" — and these ops are the "if you do" half. They are
         returned by applyPrompt ONLY when something was actually picked,
         which is the whole rule: decline and the rider must not fire.
         Paying nothing and getting the payload is the free-ability bug
         v2.04 fixed, and there is a drill named for it. */
      ops: spec.ops || [],
      /* THE ARSENAL STAMP is deliberately NOT `ops` (v2.34). Bull's Eye
         Bracers' "It gains +1{p} until end of turn" belongs to the card that
         was PUT, and this module runs no effects — returning it as ops would
         hand it to runOps, which would apply it to the source. It rides on
         the prompt as data so the trainer can stamp the card that moved. */
      arsStamp: spec.arsStamp || null,
      /* THE DEFENDER A PAID +{d} BELONGS TO (v6.40) — the pay sheet has
         carried this since v4.53; Corrupted Crown pays with a CARD, so the
         pick carries it too. Data: the caller routes it. */
      defUid: spec.defUid,
      /* THE SAME LESSON, ONE CARD LATER (v3.47). `untapStamp` is DATA the
         answer applies to the board entry that was chosen — the ally is
         untapped where it stands, so there is no `to` and nothing moves.
         Dropped here it vanishes silently, exactly as `arsStamp` did. */
      untapStamp: spec.untapStamp || null,
      /* A PRINTED REVEAL (HIDDEN HANDS) — data `applyAnswer` reads: the card
         picked is shown to both seats, so in its hand it is KNOWN (`_kh`).
         Dropped here, the reveal happens in the feed and the view hides it. */
      reveal: !!spec.reveal,
      /* A SPEC ONLY CARRIES FIELDS `buildPrompt` KNOWS ABOUT (v2.34,
         v3.53). `defStamp` is Shred's chain-scoped defender debuff — data
         the answer applies to the card that was CHOSEN, on the DEFENDING
         side, and nothing moves. Dropped here it vanishes silently and
         the sheet asks a question with no consequence. */
      defStamp: spec.defStamp || null,
      /* THE COUNTER STAMP (v3.53) — same rule, third time: a spec only
         carries fields THIS function knows about. Dropped here, a targeted
         counter put opens the right sheet, names the right permanent and
         places nothing. */
      ctrStamp: spec.ctrStamp || null,
      /* THE CLASS RIDER (v4.01) — same rule, FIFTH field to prove it.
         Halo of Illumination puts a card into the soul and draws "if it's
         Light"; dropped here, the sheet opens, the right card moves, and
         the printed reward never arrives. It is DATA, not ops: this
         module runs no effects, so `applyAnswer` asks the class and runs
         them (v2.17's whole contract). */
      classRider: spec.classRider || null,
      /* v4.64, Roaring Beam: dropped, the card moves but is never CREDITED
         as a charge. Data, not ops — `applyAnswer` credits it. */
      charge: !!spec.charge,
      /* A SPEC ONLY CARRIES FIELDS THIS FUNCTION KNOWS ABOUT (v2.34's
         `arsStamp` rule, and this is the fourth field to prove it). Left
         off, every arsenal put arrives FACE DOWN — including the three
         cards that print "face up", whose whole mechanism is the trigger
         that fires when they do. */
      faceUp: !!spec.faceUp,
      /* THE COUNTER COST AND ITS STAMP (v3.39), and they are here for the
         reason `arsStamp` is: A PROMPT SPEC ONLY CARRIES FIELDS THIS
         FUNCTION KNOWS ABOUT (v2.34). Dropped, Blaze's ability banishes
         the card for FREE and the banished copy is never marked playable
         — which is exactly what happened the first time it was driven.
         Data, not ops: this module runs no effects and spends no
         resources, so `applyAnswer` pays and stamps. */
      ctrSpend: spec.ctrSpend || null,
      ctrHeld: spec.ctrHeld != null ? spec.ctrHeld : null,
      playThisTurn: !!spec.playThisTurn,
      /* (v5.72: Beckoning Haunt's X is declared with its target at ACTIVATION
         and paid with the cost, so no pick settles an X any more and the
         `xPay` field that did is gone.) */
      /* THE BANISH RIDER'S STAMP (v3.92) — data the answer applies to the
         card that MOVED. A spec only carries fields `buildPrompt` knows
         about (v2.34, v3.33, v3.53), so a field threaded through and
         forgotten here vanishes and the rider does nothing. */
      banStamp: spec.banStamp || null,
      /* AWAKEN (v6.47): the chosen figment flips where it lies (`effects.awaken`). */
      awaken: !!spec.awaken,
      /* WHICH SEAT'S FREEZE THIS IS. Like `arsStamp` it is DATA, not ops:
         this module runs no effects, and the stamp belongs to the object
         that was chosen rather than to the source. `applyAnswer` reads it
         off `out.picked`. */
      freezeSide: spec.freezeSide != null ? spec.freezeSide : null,
      /* A SPEC ONLY CARRIES FIELDS `buildPrompt` KNOWS ABOUT (v2.34,
         v3.53, v4.01) — SIXTH field to prove it. `jab` is Danger Digits'
         whole payload, applied by `applyAnswer` to the permanent that was
         CHOSEN: this module runs no effects, so returning it as `ops`
         would hand it to runOps, which would aim it at the source. */
      jab: spec.jab || null,
      /* A CHOSEN DISCARD (v4.81) — the continuation of the effect that asked
         for it: whose card it is (`by`), the ops printed after the discard,
         and the "…this way" conditions that read it. Data, never ops: this
         module runs no effects, and `applyAnswer` stamps the discard and runs
         the rest at the controller's seat. OPT-IN, so no other pick changes
         shape (v3.58). */
      ...(spec.discard ? {discard: spec.discard} : {}),
      /* A CROSS-SEAT MOVE, and it is DATA for the same reason `arsStamp`
         is: this module moves cards within ONE side, so a pick whose
         candidates came from the other seat reports the choice and the
         caller performs it. Added here explicitly because a spec only
         carries fields `buildPrompt` knows about — `arsStamp` had to be
         added the same way in v2.34, and until it was the Bracers' +1{p}
         was silently dropped. Driving Brain Freeze caught this one the
         same way: the sheet opened, the right card was offered, and
         nothing moved. */
      moveFoe: spec.moveFoe || null,
      /* A PICK THAT COSTS SOMETHING (v3.53). `retrieve` prints its price in
         reminder text — "(Pay {r} to equip it.)" — so the choice and the
         payment are one act. Carried as DATA, like every other field here:
         this module runs no effects and spends no resources, so it reports
         the cost as `out.pay` and `applyAnswer` charges it (pitching if the
         seat is short, which is the recorded ruling for retrieve).

         Declared explicitly because a spec only carries fields THIS
         function knows about — `arsStamp` had to be added the same way in
         v2.34, and until it was the Bracers' +1{p} was silently dropped. */
      cost: spec.cost || 0,
      /* THE RE-EQUIP FIXUP, and it belongs to the card that MOVED rather
         than to the source — the same reason `arsStamp` is data. A piece
         coming back out of the graveyard is equipped fresh: its `destroyed`
         flag and its battleworn `curDef` are cleared by `applyAnswer`. */
      equipStamp: !!spec.equipStamp,
      /* A SPEC ONLY CARRIES FIELDS `buildPrompt` KNOWS ABOUT (v2.34, and
         this is the seventh field to prove it — now with a standing census
         behind it in `test/speccensus.test.js`). `shuffleDraw` is Hope
         Merchant's Hood's whole payload: the deck is shuffled and the
         controller draws AS MANY CARDS AS THEY CHOSE. Dropped here, the
         sheet opens, the right cards go back into the deck, and the
         printed redraw never happens — the player has thrown their hand
         away and destroyed the Hood for nothing.

         It is DATA rather than ops for this module's founding reason: the
         count is not known until the answer, and shuffling needs the
         seeded rng, which `applyAnswer` owns and this module must not
         touch (a shuffle here would consume the replay stream from a
         function whose contract is that it runs no effects). */
      shuffleDraw: !!spec.shuffleDraw,
      /* AND `shuffleAfter` IS ITS SIBLING, NOT A WIDENING OF IT (v4.58).
         Flamecall Awakening searches the DECK — a hidden, ORDERED zone — so
         the printed shuffle is what pays for having looked, and it differs
         from the Hood's on both axes that matter: it draws NOTHING (the
         found card is already on its way to hand) and it fires WHETHER OR
         NOT a card was taken, because the sheet showed the controller their
         matching cards in deck order either way. Folded into `shuffleDraw`
         a search would hand out a free card AND let a decline keep the
         order it had just learned — the eighth field to prove v2.34's rule,
         and dropped here the shuffle simply never happens while the feed
         says the card was found. */
      shuffleAfter: !!spec.shuffleAfter,
      /* "UP TO" IS A LIE FOR A MULTI-TARGET PICK, and this sheet's own
         Confirm is gated on the matching — so the default says what it is
         actually waiting for rather than a bound (v4.59). */
      title: spec.title || (filters ? ("Choose " + filters.length + " cards")
                                    : max === 1 ? "Choose a card" : "Choose up to " + max),
      hint: spec.hint || ("From your " + promptZoneWord(zone) + (spec.to ? " to " + promptDestWord(spec.to, "your") : "") + ".")};
  }
  /* ============================================================
     ALLOC — THE SIXTH VARIANT, AND THE ONE THAT APPORTIONS (v4.44)

     > "Distribute up to four +1{p} counters among any number of weapons
     >  you control."                                          — GLISTEN

     Every other variant here answers a question about a SET or a single
     choice. `pick` chooses which cards, and a set cannot say "two of
     these on that one" — so this was the last pool card at `tier: none`
     and the one whose recorded blocker was named correctly.

     `sel` IS A MULTISET, which is what makes the whole sheet reuse the
     `pick` machinery: an index may appear more than once, `sel.length` is
     how many units are placed, and `max` is the pool. `promptReady` then
     needs no new case at all — "up to" means `min: 0`, so it is ready the
     moment it opens, and Confirm with nothing placed is a printed line of
     play rather than a cancel.

     REMOVAL IS AN UNDO, NOT A SECOND TAP. Tapping a card that already
     holds counters to take one back is modal and unguessable on a phone;
     `promptTakeBack` pops the LAST placement, which is why `sel` is an
     ORDERED array rather than a count per card.

     IT RETURNS NULL ONLY ON AN EMPTY POOL. The single-candidate case is
     deliberately NOT refused here — a forced distribution still has to
     LAND, and the caller (`effects.ctrPut`) places it directly with no
     sheet, which is where that fast path already lived (v3.55: a sheet
     offering one forced choice is a tap that teaches nothing). Refusing
     it here as well would lose the counters, and an unreachable guard is
     dead code that reads like a rule (v4.11). */
  if(spec.tag === "alloc"){
    const zone = spec.zone || null;
    const pool = (spec.cards ? spec.cards.filter(Boolean) : promptZone(game, side, zone || "board"))
      .filter(promptFilter(spec.filter));
    if(!pool.length) return null;
    const n = Math.max(1, spec.n != null ? spec.n : 1);
    return {...base, zone, cards: pool, min: 0, max: n,
      /* A SPEC ONLY CARRIES FIELDS `buildPrompt` KNOWS ABOUT (v2.34, and
         this is the EIGHTH field to prove it). `ctrStamp` is what the
         answer applies to each card that took counters — the kind, and
         sharpen's own wipe/rider if a future card prints both. Dropped
         here, the sheet asks a real question and places nothing. */
      ctrStamp: spec.ctrStamp || null,
      title: spec.title || ("Distribute " + n + " counters"),
      hint: spec.hint || ("Tap a permanent to place one. Up to " + n
            + " — placing fewer is legal, and Take back undoes the last.")};
  }
  if(spec.tag === "modal"){
    const options = (spec.options||[]).filter(Boolean);
    /* A SINGLE MODE IS A REAL QUESTION WHEN IT CAN BE REFUSED (v4.62).
       The floor of two is right for a MANDATORY modal — a forced choice
       among one is a tap that teaches nothing (v3.55) — and exactly wrong
       for an OPTIONAL one, where the printed line is "you may X" and the
       alternative is not a second mode but declining. It is the same
       distinction an optional `pick` already makes: `min: 0` over a single
       candidate opens a sheet, because "Choose none" is the other answer.

       MEASURED BEFORE WIDENING (v3.33): `millCostSpec` is the engine's
       only builder that sets `optional` and it always supplies two modes,
       so no pool record moves — and a mandatory single-mode modal is still
       refused, which is the half that keeps the floor meaning something. */
    if(options.length < (spec.optional ? 1 : 2)) return null;
    /* A MODE CAN BE OPTIONAL (v3.90). "You may discard a card OR destroy
       the top card of your deck" is a CHOICE the player may also refuse,
       and a modal with no way out would make a "you may" mandatory —
       stronger than printed, and the free-ability rule v2.04 fixed read
       from the other end. `optional` is opt-in (v3.58), so every existing
       modal keeps its exact shape. */
    return {...base, options, choice:null,
      optional: !!spec.optional,
      /* DATA THE ANSWER APPLIES, never ops (v2.34, v3.47). The rider is
         conditional on the card the COST consumed, which prompts.js
         cannot know and must not decide — it names the keyword and the
         payload, and `applyAnswer` asks. */
      costRider: spec.costRider || null,
      title: spec.title || "Choose one",
      hint: spec.hint || "Pick one. The other does not happen."};
  }
  if(spec.tag === "pay"){
    /* pay-or-decline.

       `avail` IS COMPUTED FOR THE ADDRESSED SIDE (v2.75), late, the same
       way `soak` does it. It used to be handed in by `openPrompt` as
       `you(s).res` — seat 0's floating resources, whoever the sheet was
       actually addressed to — which was a latent seat-hardcoding bug of
       exactly the kind v2.25 fixed in the rules helpers. It had never
       fired because no card queued a `pay` spec until Winter's Bite.

       It counts the hand too, because pitching is on demand (RULING
       2026-08-01) and a hero asked to pay on someone else's turn has no
       other way to find an {r}. */
    /* A "DESTROY THIS" PRICE WHOSE PIECE IS ALREADY GONE IS NOT A PRICE
       (v5.17). Danger Digits' jab makes Mark of the Huntsman HIT and its
       last printed sentence destroys it, so the dagger's own offer is
       drained after the dagger is in the graveyard. Accepting destroyed
       nothing and the mark landed free (QUEUE item 4): an unpayable cost
       is inert, never free (v2.04). The sheet lapses instead, and both
       drains say why (`promptLapseLine`). */
    if(promptDestroyGone(game, spec)) return null;
    const cost = spec.cost || 0;
    const avail = ownerReach(game, side, spec);
    return {...base, cost, avail,
      ops: spec.ops || [],
      /* THE CARD THE QUESTION IS ABOUT (J50, v7.91), when it is not the asking card — Crow's Nest asks whether to aim
         the arrow it saw; the sheet shows that arrow's face and text. Display only: no answer reads it. */
      about: spec.about || null,
      /* PITCH ONLY WHAT THE COST NEEDS (v5.71) — `effects.autoPitch`'s `exact`: a
         spec only carries fields `buildPrompt` knows about (v2.34), so this is
         declared. Dropped, a Bloodrot Pox payment pitches the cheapest cards one
         after another and can take three where one blue is exactly the price. */
      exactPitch: !!spec.exactPitch,
      /* THE OTHER HALF OF "UNLESS". A `pay` spec used to carry only the
         reward for paying; an "unless they pay" clause needs the
         consequence of NOT paying, or declining silently does nothing and
         the card is strictly weaker than printed in the other direction. */
      elseOps: spec.elseOps || [],
      /* AND THE TAP, WHERE THE COST PRINTS ONE (v3.33). A SPEC ONLY
         CARRIES FIELDS `buildPrompt` KNOWS ABOUT — the `arsStamp` lesson
         (v2.34) — so a field threaded through the spec and forgotten here
         is silently dropped. Without it Magmatic Carapace's {t} is free
         and the ability is repeatable every time an aura is played, which
         is strictly stronger than printed. */
      taps: !!spec.taps, tapUid: spec.tapUid,
      /* A HERO TAP IS A DIFFERENT RECORD FROM A PERMANENT'S (v3.91).
         `tapUid` goes into `weaponUsed`, a per-turn ALLOWANCE lifted at
         every turn boundary; a hero's tap is a STATE only the
         controller's own untap step lifts (CR 4.4.3d, v3.48). A spec only
         carries fields `buildPrompt` knows about (v2.34), so this is
         declared rather than threaded. */
      tapHero: !!spec.tapHero,
      /* AND THE THIRD COST VERB (v3.93) — "you may DESTROY THIS". A spec
         only carries fields `buildPrompt` knows about (v2.34, v3.33,
         v3.91), so this is declared here rather than threaded: dropped,
         the equipment is never spent and the rider is FREE, which is
         precisely the bug v2.04 fixed. */
      destroyUid: spec.destroyUid,
      /* RULING-B (CR 1.8.3b): "may choose to destroy this and …" — the
         destroy is an effect made if able, so a gone piece does not lapse. */
      destroyEffect: !!spec.destroyEffect,
      /* AND THE FOURTH COST VERB (v4.24) — "remove a <kind> counter from
         it", which is what CRANK spends. A spec only carries fields
         `buildPrompt` knows about (v2.34, v3.33, v3.91, v3.93), so this
         is declared here rather than threaded: dropped, the action point
         is granted and the counter stays, which is the v2.04 free-ability
         bug and also leaves the item alive a turn longer than printed.
         It leaves as DATA like the tap and the destruction — this module
         runs no effects and touches no state. */
      spendCtr: spec.spendCtr || null,
      /* AND WHOSE +{d} THE PAYLOAD IS (v4.53). Not a cost — the PAYLOAD's
         subject. `runOps` cannot raise one named defender, so a `defBuff`
         in a sheet's ops has to reach `defendValue`'s per-defender map,
         and the only thing that can say WHICH defender is the queue site
         that saw the wall. A spec only carries fields `buildPrompt` knows
         about (v2.34, v3.33, v3.91, v3.93, v4.24), so this is declared
         here rather than threaded: dropped, Brothers in Arms' +2{d} is
         paid for and logged and no number moves — the shape v4.48 found
         on Big Blue Sky. It leaves as DATA like the tap, the destruction
         and the counter; this module runs no effects and touches no
         state. */
      defUid: spec.defUid,
      /* AND WHETHER THE LAYER THAT QUEUED THIS HAS ALREADY SETTLED ITS
         ACTION POINT (v3.93). A spec only carries fields `buildPrompt`
         knows about (v2.34), and the two boards clear `pend` at different
         moments — so the queue site says it rather than the consumer
         guessing from board state. */
      lateGa: !!spec.lateGa,
      choice:null,
      title: spec.title || ("Pay " + cost + "?"),
      hint: spec.hint || "You don't have to. Pay, and the effect printed on the card happens."};
  }
  /* ---- SOAK — arcane damage, and what the threatened hero may spend to
     stop it (v2.74). The sixth variant, and the first one whose whole
     point is that it is addressed to the side that is NOT acting: the
     attacker plays Ice Bolt, the DEFENDER decides whether their Nullrune
     Hood is worth an {r}.

     `options` are supplied by the caller (parser.arcaneSoaks reads them
     off the printed keywords), so this module still names no card and
     reads no card text.

     IT IS MULTI-SELECT because every instance triggers (RULING, user
     2026-08-14). Two Nullrune pieces are two separate {r}-for-1 offers,
     and a hero may take either, both or neither — the same outcome space
     as the CR's separate triggers on the stack, on one screen instead of
     two sheets, which is a UI choice rather than a rules one.

     A SOAK THE HERO CANNOT AFFORD IS NOT OFFERED. Barriers cost
     resources; `avail` is what they can actually reach. Spellvoid costs
     the permanent and is therefore always affordable. Offering an
     unpayable option is the live-lock v2.45 found in `legal`: a choice
     whose only exit is cancel. */
  if(spec.tag === "soak"){
    const amount = spec.amount || 0;
    /* AVAIL IS COMPUTED HERE, AT BUILD TIME, NOT CARRIED FROM THE QUEUE.
       Three Runechants queue three soaks off one attack, and answering the
       first one PITCHES — so a figure worked out when the spec was queued
       is already wrong by the second sheet, and it is wrong in the
       dangerous direction: it would offer a barrier the hero can no longer
       reach, the payment would fail, and the prevention would fire unpaid.
       That is the v2.04 free-ability bug wearing a new hat. Found by
       playing, not by a drill.

       Floating resources plus what the hand would pitch for, because
       pitching is on demand (RULING 2026-08-01) and a hero being hit on
       someone else's turn has no other way to find an {r}. `openPrompt`
       does the same late binding for the `pay` variant. */
    const avail = ownerReach(game, side, spec);
    if(amount <= 0) return null;
    const options = (spec.options || []).filter(o => o && (o.kind === "spellvoid" || avail == null || (o.cost || 0) <= avail));
    if(!options.length) return null;
    return {...base, amount, avail, options, sel: [], src: spec.src || "",
      /* WHO DEALT IT. Carried explicitly, because a spec only keeps the
         fields this function knows about — and `arcTaken` credits the
         dealer, who is NOT the side answering this sheet. */
      by: spec.by != null ? spec.by : null,
      /* WHAT WAITS ON THIS HIT LANDING (v4.77) — "…if damage is dealt this
         way" on the card that dealt it, settled by `effects.applyAnswer`. */
      wayRider: spec.wayRider || null,
      ...(spec.stopped ? {stopped: spec.stopped} : {}),   /* what wards already took off this hit (J284): told once, not twice */
      title: spec.title || (amount + " arcane incoming"),
      hint: spec.hint || "Cards can't block arcane damage. Tap what you want to spend to prevent some of it, or take it all."};
  }
  if(spec.tag === "reveal"){
    const cards = spec.cards || promptZone(game, side, spec.zone || "deck").slice(0, spec.n || 1);
    return {...base, cards,
      title: spec.title || "Revealed",
      hint: spec.hint || "Both players see this."};
  }
  /* CR 1.4.5 — declaring the attack-target. The candidates are supplied by
     the caller (engine/game.js `attackTargets`), so this stays data-driven
     and never reads the board itself.

     With one legal target there is nothing to ask and this returns null,
     which is how the prompt politely skips itself — an attack into an empty
     arena still auto-targets the hero and never shows a sheet. The choice
     is MANDATORY, so unlike `pick` there is no decline. */
  if(spec.tag === "target"){
    const cards = (spec.cards || []).filter(Boolean);
    if(cards.length < 2) return null;
    return {...base, cards, choice:null,
      title: spec.title || "What do you attack?",
      hint: spec.hint || "Their hero, or an ally with its own life. An attack on an ally can't be blocked."};
  }
  return null;
}

/* THE ORDER AN OPT SHEET WILL WRITE (v5.45). `prompt.order` when it is a
   permutation of the dealt indices, else the dealt order: a sheet built
   before the field existed, or a value off a wire that is not one, reads
   as no reordering at all rather than as a deck missing a card. */
function optOrder(prompt){
  const n = (prompt && prompt.cards || []).length;
  const o = prompt && prompt.order;
  const ok = Array.isArray(o) && o.length === n
    && o.every(x => Number.isInteger(x) && x >= 0 && x < n)
    && new Set(o).size === n;
  return ok ? o.slice() : Array.from({length: n}, (_, i) => i);
}

/* ONE CARD ONE PLACE EARLIER (dir -1) OR LATER (dir +1) in the draw order
   (v5.45, QUEUE v4 S12). Only a KEPT card moves, and it swaps with the
   kept card beside it: a card sent to the bottom has no draw position to
   change, and moving past one would reorder nothing. Anything else (a
   bottom card, an edge, an index or direction the sheet never rendered)
   returns the prompt unchanged, which is how this module refuses
   (v4.61's `promptIndexOK`). */
function promptMove(prompt, i, dir){
  if(!prompt || prompt.tag !== "opt") return prompt;
  /* `promptIndexOK` is the one validator of an index off a wire, so a
     `null` does not read as card 0; the direction is two words only. */
  if(!promptIndexOK(i, prompt.cards)) return prompt;
  const d = dir === 1 || dir === "1" ? 1 : dir === -1 || dir === "-1" ? -1 : 0;
  if(!d) return prompt;
  const k = +i;
  const down = prompt.down || [];
  const order = optOrder(prompt);
  const kept = order.filter(x => !down.includes(x));
  /* a bottom card is not in `kept`, so `at` is -1 and nothing moves */
  const at = kept.indexOf(k), to = at + d;
  if(at < 0 || to < 0 || to >= kept.length) return prompt;
  const a = order.indexOf(kept[at]), b = order.indexOf(kept[to]);
  order[a] = kept[to]; order[b] = kept[at];
  return {...prompt, order};
}

/* Selection, honouring max. `opt` keeps its own bottom/top toggle. */
function promptToggleSel(prompt, i){
  if(!prompt) return prompt;
  /* AN INDEX THE SHEET DOES NOT HOLD IS NO SELECTION (CRESCENDO, 2026-11-27): `i` comes off a wire on a server
     table. alloc and soak below already ignored one; opt and pick took it, so a phantom counted toward pick's
     minimum (Confirm lit with nothing chosen) and opt sent "a card" to the bottom. */
  if((prompt.tag === "opt" || prompt.tag === "pick") && !(Number.isInteger(i) && i >= 0 && prompt.cards && prompt.cards[i]))
    return prompt;
  if(prompt.tag === "opt"){
    const down = prompt.down.includes(i) ? prompt.down.filter(x=>x!==i) : [...prompt.down, i];
    return {...prompt, down};
  }
  if(prompt.tag === "pick"){
    if(prompt.sel.includes(i)) return {...prompt, sel: prompt.sel.filter(x=>x!==i)};
    if(prompt.sel.length >= prompt.max) return prompt;
    return {...prompt, sel: [...prompt.sel, i]};
  }
  /* ALLOC — the same tap, and the difference is that an index may REPEAT
     (v4.44). `sel` is a multiset, so a second tap on the same card places
     a second counter rather than un-choosing the first; taking one back
     is `promptTakeBack`, because a tap that sometimes adds and sometimes
     removes is unguessable. The cap is the printed pool. */
  if(prompt.tag === "alloc"){
    if(prompt.sel.length >= prompt.max) return prompt;
    if(!prompt.cards[i]) return prompt;
    return {...prompt, sel: [...prompt.sel, i]};
  }
  /* SOAK has no `max`: every barrier and spellvoid the hero controls
     triggers, so any subset is legal. What it does have is a BUDGET —
     un-toggling must always work, and toggling on must refuse anything the
     hero cannot afford together with what is already selected. Without
     that check a hero could select three barriers on two resources and the
     trainer would clamp the payment to zero at `Math.max(0, res - pay)`,
     soaking three for free. */
  if(prompt.tag === "soak"){
    if(prompt.sel.includes(i)) return {...prompt, sel: prompt.sel.filter(x=>x!==i)};
    const o = prompt.options[i];
    if(!o) return prompt;
    const spent = prompt.sel.reduce((a, k) => a + ((prompt.options[k] || {}).cost || 0), 0);
    if(prompt.avail != null && spent + (o.cost || 0) > prompt.avail) return prompt;   /* null: the owner's reach (lean) */
    return {...prompt, sel: [...prompt.sel, i]};
  }
  return prompt;
}
/* AN ANSWER THIS FUNCTION ACCEPTS IS AN ANSWER A WIRE CAN SEND (v4.61).

   It passed `choice` straight through for all three variants, unread and
   unchecked, and `judge.reduce`'s `promptChoose` case forwards `a.choice`
   with no validation of its own — so `reduce` is fed by JSON off a wire
   (v2.04) and three answers nothing printed were accepted:

     modal, choice "decline"   a MANDATORY modal declined — the printed
                               cost skipped and the rider not resolved,
                               while `promptDecline` has gated exactly
                               that on `optional` since v3.90
     modal, choice 99          `options[99]` is undefined, so the sheet
                               resolves saying "Mode chosen: undefined"
                               and runs NO ops — a paid-for play that
                               does nothing, v4.49's rule inverted
     target, choice 99         CR 1.4.5 makes the declaration MANDATORY,
                               so an out-of-range index is a swing at no
                               attack-target at all

   THE VOCABULARY IS WHAT IS CHECKED, NOT THE VALUE'S WORTH. A `pay`
   sheet's decline is always legal (it is the printed "unless they pay"
   branch), and whether the seat can afford "pay" is `applyAnswer`'s —
   it pitches on demand (RULING 2026-08-01), so refusing here would
   deny a payment the rules allow. What is refused is a word or an index
   the sheet could never have produced.

   IT REFUSES BY RETURNING THE PROMPT UNCHANGED, never by throwing:
   `judge.legal`'s contract is that it never throws and `reduce`'s that
   it never mutates on refusal (`fuzz.test.js`), and an unanswered sheet
   leaves Confirm dark — which is the state the player is already in. */
function promptChoose(prompt, choice){
  if(!prompt) return prompt;
  if(prompt.tag === "modal"){
    if(choice === "decline") return prompt.optional ? {...prompt, choice} : prompt;
    return promptIndexOK(choice, prompt.options) ? {...prompt, choice: +choice} : prompt;
  }
  if(prompt.tag === "pay")
    return (choice === "pay" || choice === "decline") ? {...prompt, choice} : prompt;
  if(prompt.tag === "target")
    return promptIndexOK(choice, prompt.cards) ? {...prompt, choice: +choice} : prompt;
  return prompt;
}
/* ONE BODY FOR BOTH INDEXED ANSWERS, because a mode and an attack-target
   are the same question about the same shape — a position in a list the
   sheet rendered — and two copies is where one of them stops checking the
   upper bound. `+choice` is compared against the parse so a numeric STRING
   off a wire is accepted (JSON carries both) while `true`, `null` and
   `"1x"` are not. */
function promptIndexOK(choice, list){
  const i = +choice;
  return choice !== null && choice !== "" && typeof choice !== "boolean"
      && Number.isInteger(i) && i >= 0 && i < ((list || []).length);
}
/* DECLINING IS A CHOICE, NOT A CANCEL (moved here v2.77).

   A `pay` sheet's decline is the printed "unless they pay" branch and it
   has a consequence; an optional `pick` declines by choosing nothing, and
   `applyPrompt` returns the rider's ops ONLY when cards actually moved,
   which is the v2.04 free-ability rule. Neither is a way out of the sheet
   — both still confirm.

   It lived as three lines inside `Battle` and both boards need it now, so
   it lives beside the toggles it belongs with. A prompt that cannot be
   declined is returned unchanged rather than forced. */
/* UNDO THE LAST PLACEMENT (v4.44). Only `alloc` has anything to undo —
   every other variant is a set or a single choice, and its own control
   already reverses it. `sel` is ordered for exactly this. */
function promptTakeBack(prompt){
  if(!prompt || prompt.tag !== "alloc" || !prompt.sel.length) return prompt;
  return {...prompt, sel: prompt.sel.slice(0, -1)};
}
function promptDecline(prompt){
  if(!prompt) return prompt;
  if(prompt.tag === "pay") return promptChoose(prompt, "decline");
  if(prompt.tag === "modal" && prompt.optional) return promptChoose(prompt, "decline");
  if(prompt.tag === "pick" && prompt.optional) return {...prompt, sel: []};
  /* "UP TO" INCLUDES ZERO, so clearing is a legal answer rather than a
     cancel — and the rider (if a future card prints one) does NOT fire,
     which is v2.04's rule the `pick` line above already states. */
  if(prompt.tag === "alloc") return {...prompt, sel: []};
  return prompt;
}

/* A SHEET WITH NOTHING TO DECIDE (v4.68) — a MANDATORY pick over exactly
   ONE candidate. v3.55's rule is that a sheet offering one forced choice
   is a tap that teaches nothing, and `buildPrompt` could not apply it:
   answering null there SKIPS the spec, so the card the printed line moves
   would never move. So this answers the sheet instead, and both boards'
   `openPrompt` confirm it on the spot through the one `applyAnswer`.

   MEASURED BEFORE BUILDING: 114 such sheets in 210 driven games, 108 of
   them Fai's hero power over a graveyard holding one Phoenix Flame.

   EXACTLY ONE, NOT "as many as the minimum". Two candidates for two slots
   onto the top of a deck is still a decision — the ORDER is the answer
   (v4.59). An OPTIONAL pick over one card is a real choice too (take it or
   decline), so `min` must be at least one.

   NO `filters` GUARD, AND THAT IS MEASURED RATHER THAN FORGOTTEN. A sheet
   naming two targets cannot reach here with one candidate — `buildPrompt`
   refuses it as unsatisfiable — and one naming ONE target over one card is
   exactly the forced case. The premise is a drill (`forcedpick.test.js`),
   so a guard written here could only be dead rules code (v4.11).
   Returns the selection, or null. */
function promptForcedSel(prompt){
  const p = prompt;
  if(!p || p.tag !== "pick" || p.veiled) return null;
  if(!(p.min >= 1) || !Array.isArray(p.cards) || p.cards.length !== 1) return null;
  return [0];
}

/* A SHEET THAT CANNOT BE ASKED IS NOT A PAYLOAD THAT CANNOT LAND (v4.77).

   `buildPrompt` answering null is how a pointless sheet skips itself, and for
   every variant but one that is exactly right: nothing rides in the answer.
   A SOAK IS THE EXCEPTION. `arcaneHit` DEFERS the arcane damage into the soak
   answer, so the damage is the payload — and the soak's options are bound at
   BUILD time (v2.75), which means a sheet that was worth asking when it was
   queued can be worth nothing by the time it is drained. Three Runechants
   queue three soaks; paying for the first spends the hero's only resource;
   the second and third now offer nothing, `buildPrompt` answers null, the
   drain skips them — and TWO POINTS OF ARCANE DAMAGE NEVER LANDED. Stronger
   than printed for the hero being hit, which is the direction that steals
   games, and `buildPrompt`'s own soak comment names the three-Runechant case
   while guarding the OTHER half of it (an unpayable barrier offered).

   So a lapsed soak resolves as its DEFAULT ANSWER — take it all — through the
   same `applyAnswer` a Confirm reaches, on both boards. Returns that answer,
   or null for a spec that lapses harmlessly. The `pay` variant never builds
   null (an "unless they pay" toll always shows), and measured, no other
   variant carries a payload in its answer. */
/* IS A "DESTROY THIS" PRICE STILL THERE TO PAY? (v5.17) The piece must be a
   live permanent in the payer's GEAR, which is where `applyAnswer` destroys
   it: measured, every pool record whose pay sheet carries `destroyUid` is an
   Equipment or a Weapon (Beaten Trackers, Refraction Bolters, Silent
   Stilettos, Mark of the Huntsman), and `test/destroygone.test.js` pins that
   set, so a board permanent arriving with the price fails a drill rather
   than lapsing every time. */
function promptDestroyGone(game, spec){
  if(!spec || spec.tag !== "pay" || spec.destroyUid == null) return false;
  /* RULING-B: "may choose to" (CR 1.8.3b, quoted at parser's payCost
     reader) — the destroy is not a price, so its absence lapses nothing. */
  if(spec.destroyEffect) return false;
  const sd = ((game && game.sides) || [])[spec.side != null ? spec.side : 0] || {};
  return !(sd.gear || []).some(x => x && x.uid === spec.destroyUid && !x.destroyed);
}
/* …AND THE LINE A LAPSED ONE PRINTS. A sheet that skips itself says
   nothing, and in a training sim the feed is the lesson (v3.60): the player
   should learn the offer existed and why it did not reach them. Both drains
   ask this one body, so the two boards cannot word it differently. */
function promptLapseLine(game, spec){
  if(!promptDestroyGone(game, spec)) return null;
  const nm = String(spec.src || "It").replace(/ — ability$/, "");
  return nm + " is already gone — it can't be destroyed to pay, so its effect does not happen.";
}

function promptLapse(game, spec){
  /* a ward that is no longer a choice (J284): the hit goes on, and what is left of the wards goes in the usual order */
  if(spec && spec.tag === "pick" && spec.ward){
    if(buildPrompt(game, spec)) return null;
    return {tag: "pick", side: spec.side != null ? spec.side : 0, src: spec.src || "", cards: [], sel: [], down: [], min: 0, max: 0,
            by: spec.by != null ? spec.by : null, ward: spec.ward, wayRider: spec.wayRider || null};
  }
  if(!spec || spec.tag !== "soak" || !((spec.amount || 0) > 0)) return null;
  if(buildPrompt(game, spec)) return null;
  const side = spec.side != null ? spec.side : 0;
  return {tag: "soak", side, src: spec.src || "", cards: [], sel: [], down: [],
          amount: spec.amount, avail: 0, options: [],
          by: spec.by != null ? spec.by : null,
          wayRider: spec.wayRider || null, ...(spec.stopped ? {stopped: spec.stopped} : {}),
          title: spec.amount + " arcane incoming", hint: "Nothing left to spend — it lands in full."};
}

/* THE ANSWER A SEAT WITH NOBODY IN IT GIVES TO A CHOSEN DISCARD (v4.81).
   Before v4.81 the engine answered every non-random discard itself, with
   the cards at the BACK of the hand ("so a discard is not silently the
   player's best card"). The choice is the discarder's now, and a policy
   that reads no card text keeps that same answer, so the ladder measures
   the route rather than a new judgement about which card to throw away.
   Both boards' seat-1 answers call this one body. */
function promptDiscardDefault(prompt){
  const n = (prompt && prompt.cards || []).length, want = (prompt && prompt.min) || 0;
  const sel = [];
  for(let i = Math.max(0, n - want); i < n; i++) sel.push(i);
  return sel;
}

/* WHICH CARD AN ACTIVATION'S DISCARD COST SPENDS (v4.85). The Agents of
   Chaos print "Discard an Assassin card:" and Carrion Crown "Discard an
   ally, destroy this:", and `execute` took the FIRST matching card in hand.
   A cost is paid before the ability resolves, so this is not a sheet (a
   queued prompt opens after resolution, v3.34): it is a question asked
   BEFORE the payment, the `xval` pending's shape (v4.72).

   IT ASKS ONLY WHEN THERE IS A CHOICE. Two copies of one card are the same
   card for this purpose, so candidates are one per printed identity
   (name and pitch), and fewer than two is no question (v3.55). The uids
   come back in HAND ORDER, so the first is exactly the card the old
   auto-pick took, which is the answer a seat with nobody in it keeps. */
function discCostChoice(ab, sd, all){
  const f = P.abDiscardCost(ab);
  /* AND A HAND ABILITY'S "Discard a card:" (v4.87) — Rally the Coast
     Guard's, the pool's only one. Any card may pay except the card whose
     ability it is and a card already declared as a defender, the pool
     `activateHandAbility` picks from. "Discard THIS" is no choice. */
  const ha = !f && ab && ab.tx ? P.fxParse(ab).handAbility : null;
  if(!f && !(ha && ha.cost === "card")) return null;
  const pass = f ? promptFilter(f)
                 : (c => P.handFree(sd, ab).indexOf(c) >= 0);
  const seen = new Set(), uids = [];
  /* never a declared defender (CR 7.3.2d — it is on the chain link): `handFree` (Alpha M6, chaos's find, Arakni) */
  for(const c of P.handFree(sd, ab)){
    if(!c || !pass(c)) continue;
    const k = (c.name || "") + "|" + (c.pitch || 0);
    if(seen.has(k)) continue;
    seen.add(k); uids.push(c.uid);
  }
  /* `all` (a VEILED hand, judge.js `askDiscCost`): every candidate, one or none included */
  return all || uids.length >= 2 ? uids : null;
}

/* AN OPTIONAL GRAVEYARD BANISH PAID AS AN ADDITIONAL COST (v6.43) — Looking
   for a Scrap (staged): "As an additional cost to play this, you may banish a
   card with 1{p} from your graveyard." `parser` reads it as `fx.banCost`; this
   is the ONE reader of the question both boards ask before the card resolves
   (judge's `bancost` pending, the trainer's `bancostpick` sheet). "You may":
   ONE candidate is still a question (declining is an answer), so the offer is
   every DIFFERENT card that could pay (name and pitch), in graveyard order,
   and null only when nothing can. `banCostPaid` re-derives the answer at the
   payment: a uid that is no longer a candidate pays nothing. */
function banCostChoice(card, sd){
  const bc = card && card.name ? P.fxParse(card).banCost : null;
  if(!bc) return null;
  const pass = promptFilter(bc.filter);
  const seen = new Set(), uids = [];
  for(const c of ((sd && sd.grave) || [])){
    if(!c || !pass(c)) continue;
    const k = (c.name || "") + "|" + (c.pitch || 0);
    if(seen.has(k)) continue;
    seen.add(k); uids.push(c.uid);
  }
  return uids.length ? uids : null;
}
function banCostPaid(card, sd, uid){
  const bc = card && card.name ? P.fxParse(card).banCost : null;
  if(!bc || uid == null) return null;
  const c = ((sd && sd.grave) || []).find(x => x && x.uid === uid);
  return c && promptFilter(bc.filter)(c) ? c : null;
}

/* WHICH SOUL CARD A SOUL COST BANISHES (v5.59). Boltyn prints "Attack
   Reaction - Banish a card from your soul:" and Radiant Touch "Banish this
   and a card from your soul:", and `execute` banished the FRONT of the soul
   (`soul-banish-cost-auto-picked`). A cost is paid before the ability
   resolves, so this is not a sheet either (v3.34): it is a question asked
   BEFORE the payment, `discCostChoice`'s shape one zone over.

   IT ASKS ONLY WHEN THERE IS A CHOICE. Exactly as many cards as the cost
   needs is nothing to choose, and two copies of one card are the same card
   (name and pitch, v3.55) — the soul is public (ruling R4, 2026-10-31), so
   this is a pick between things everyone can see. The uids come back in
   SOUL ORDER, front first.

   `taken` is what an earlier answer to this same cost has already chosen,
   for a cost that banishes more than one ("banish 2 cards from your soul"
   is a printed shape): it is asked again for the remainder until the cost
   is met or nothing is left to choose between. */
function soulCostChoice(ab, sd, taken){
  const had = taken || [];
  const need = P.abSoulCost(ab) - had.length;
  const pool = ((sd && sd.soul) || []).filter(c => c && had.indexOf(c.uid) < 0);
  if(need < 1 || pool.length <= need) return null;
  const seen = new Set(), uids = [];
  for(const c of pool){
    const k = (c.name || "") + "|" + (c.pitch || 0);
    if(seen.has(k)) continue;
    seen.add(k); uids.push(c.uid);
  }
  return uids.length >= 2 ? uids : null;
}

/* Can this be confirmed as it stands? */
function promptReady(prompt){
  if(!prompt) return false;
  /* A PERFECT MATCHING, WHERE THE CARD NAMED SEVERAL TARGETS (v4.59). The
     count alone is not the rule: two Runeblade attacks are two cards and
     cover ONE of Crown of Dichotomy's two printed targets, so `sel.length`
     lights Confirm on a selection the printed line forbids. Equal counts
     make `promptMatchSet` a perfect matching on both sides.

     AND THE DISABLED CONFIRM IS WHY THE HINT SAYS "one of each". A dead
     control reads as a broken screen rather than as a rule (v2.83), so the
     sheet has to say what it is waiting for. */
  if(prompt.tag === "pick"){
    /* a veiled sheet seen from the other seat: its owner judges the answer on the state that holds the cards */
    if(prompt.veiled && prompt.cards == null) return true;
    if(prompt.filters)
      return prompt.sel.length === prompt.filters.length
          && promptMatchSet(prompt.sel.map(i=>prompt.cards[i]), prompt.filters);
    return prompt.sel.length >= prompt.min;
  }
  if(prompt.tag === "modal") return prompt.choice != null;
  if(prompt.tag === "pay") return prompt.choice != null;
  /* CR 1.4.5 makes declaring a target mandatory — no confirm until chosen. */
  if(prompt.tag === "target") return prompt.choice != null;
  return true;
}

/* Move cards between two zones of one side, immutably. Board and arsenal
   are shaped differently from the list zones, so both ends normalise.
   ONE STEP, ONE STATE (P5f): the card leaves `from` and enters `to` in the one returned state, so no state
   ever holds it in no zone (invariants.js's census fails a card in two); a move whose origin IS its
   destination is no move (a pick filed back into the zone it came from used to jump to the top).
   "Put into the arena" names no zone: it enters the permanent zone (`board`) as a permanent.
   CR 3.0.7 (verbatim): "When an object moves from one zone to another, the object leaving its old zone (origin) and
      the object entering its new zone (destination) is performed simultaneously. At no point is the object not in a
      zone."
   CR 3.0.7b (verbatim): "If the origin and the destination of a move are the same, then no move occurs. If the object
      would go from public to private during the move, it just becomes private instead. If the object would go from
      private to public during the move, it just becomes public instead."
   CR 3.0.5a (verbatim): "The arena is not a zone. If an object would be put into the arena by a rule or effect
      without specifying a zone, it is placed into the permanent zone as a permanent."
   CR 3.1.2 (verbatim): "The arena is not a zone. If an object would be put into the arena by a rule or effect without
      specifying a zone, it is placed into the permanent zone as a permanent." */
function moveCards(game, side, from, to, cards){
  if(to && from === to) return game;
  /* A PUT INTO A FULL ARSENAL FAILS (P5f2): the card stays where it was. It used to overwrite the card already
     there, which then left the game; and a put of several cards moves only as many as there are empty arsenal
     zones (one: the arsenal is a card or null, `parser.arsCap`).
     CR 3.3.2 (verbatim): "An arsenal zone can only contain up to one of its owner's deck-cards."
     CR 3.3.2a (verbatim): "If an effect would put a card into an arsenal zone that is not empty, or into the arsenal
        and there are no empty arsenal zones, that effect fails."
     CR 3.3.3b (verbatim): "If a rule or effect would specify a card to move into a player's arsenal, it is moved into
        one of their empty arsenal zones." */
  if(to === "arsenal"){
    if(P.arsFree(game.sides[side]) <= 0 || !cards.length) return game;
    cards = cards.slice(0, 1);
  }
  const sides = game.sides.slice();
  const s = {...sides[side]};
  const ids = new Set(cards.map(c=>c.uid));
  if(from === "arsenal") s.arsenal = null;
  else if(from === "board") s.board = (s.board||[]).filter(b=>!(b && b.card && ids.has(b.card.uid)));
  else s[from] = (s[from]||[]).filter(c=>!ids.has(c.uid));
  /* A TOKEN THAT LEAVES THE ARENA CEASES TO EXIST, AND AN EPHEMERAL CARD
     BOUND FOR A GRAVEYARD DOES TOO (v5.16): `parser.ceasesToExist` is the
     one reader, asked of the DESTINATION. A board pick filed into the
     graveyard ("destroy an aura you control") used to file the token. */
  if(to){
    const _dest = to === "deckTop" || to === "deckBottom" ? "deck" : to;
    cards = cards.filter(c => !P.ceasesToExist(c, _dest));
  }
  if(to){
    /* A DECK-TOP PUT ASKS `deckTopTo` (v4.65) — Topsy Turvy's replacement
       sends it to the bottom instead, and the pick's own order is kept.
       Resolved ONCE, above the chain, so every branch reads the same
       answer: a second `if` below the chain restarts it, and every
       arsenal and board move then falls through to the list branch too. */
    const _to = to === "deckTop" ? P.deckTopTo(game) : to;
    if(_to === "arsenal") s.arsenal = cards[0] || s.arsenal;
    else if(_to === "board") s.board = [...(s.board||[]), ...cards.map(c=>({card:c, kind:"item", spent:false, uid:c.uid}))];
    /* "PUT IT INTO THE ARENA" (v6.47): a permanent of its own printed kind, read through
       `fxParse(c).perm` (a figment files as "figment"), never stamped "item" (CR 8.2.16b). */
    else if(_to === "arena") s.board = [...(s.board||[]), ...cards.map(c=>({card:c, kind:(P.fxParse(c).perm || "permanent"), spent:false, uid:c.uid}))];
    else if(_to === "deckBottom") s.deck = [...(s.deck||[]), ...cards];
    else if(_to === "deckTop") s.deck = [...cards, ...(s.deck||[])];
    /* a card put into a SOUL is an EVENT (v5.40) — "a yellow card has been
       put into your soul this turn" asks it, and this branch is one of the
       three writers that add to a soul, so it records it through
       `soulPutNote` */
    else { s[_to] = [...cards, ...(s[_to]||[])];
      if(_to === "soul") s.hist = P.soulPutNote(s.hist, cards); }
  }
  sides[side] = s;
  return {...game, sides};
}

/* ---- WHAT THE PRICE IS CALLED, IN ONE PLACE (v4.37) ------------------
   A `pay` sheet carries FOUR cost verbs — resources, the permanent's tap,
   the HERO's tap, the destroy and the counter — and `effects.payPolicy`
   has enumerated all of them since v4.24 (`otherPrice`). The FEED named
   two.

   v4.24 IS THE VERSION THAT NAMED THE RULE and stopped at one member of
   the family: it gave the COUNTER a decline line because "a cost that is
   not resources must not say declined to pay 0", and left the destroy
   and the hero-tap saying exactly that — a number that is not the price,
   which is the sev-2 category the player TRUSTS. Live on three pool
   records (Beaten Trackers, Refraction Bolters, Turn to Mindfire) since
   v3.93 and v3.91 respectively. v4.21's rule: when you fix two members of
   a family, census the family.

   AND THE ACCEPT LINE HAD THE SAME HOLE, which only asking both halves
   finds (v3.98): tapping your hero for Turn to Mindfire read "You paid 0
   — the rider resolves." So one body answers for both, and a fifth verb
   cannot be named on one side and not the other.

   NO POSSESSIVE IS BUILT BY HAND (v4.22). `who` is "You" or "The
   opponent" and a hand-rolled "'s" on the first reads "You's hero", so
   the hero-tap lines name the CARD being powered instead — which is what
   the sheet's own title is about, and needs no inflection at all. */
function payVerb(prompt, took){
  if(prompt.destroyUid != null){
    /* A DESTROY CAN RIDE WITH A RESOURCE COST (v4.52). This branch
       answered before `prompt.cost` was ever read — right while the only
       records were v3.93's, where the destroy IS the whole price and the
       cost is 0, and WRONG the moment a card charges both. Silent
       Stilettos prints "you may pay {r}{r}{r}. If you do, destroy this
       and gain 1 action point", so a line saying only "destroyed Silent
       Stilettos" omits three resources the player actually spent — which
       is the sev-2 category the player TRUSTS, and the same hole v4.37
       found in this very function one verb over.

       THE EXISTING PHRASES ARE EXTENDED, NEVER REPLACED (v3.81).
       `tools/selfplay.js`'s `destroycost` counter matches " destroyed X
       — the effect happens." and "… rather than destroy it.", and a
       reworded line would report ZERO exactly as a missing route does.
       Both spellings still end the same way, and the drill pins the
       counter's regex against what this function emits. */
    const paid = prompt.cost > 0;
    return took ? (paid ? " paid " + prompt.cost + " and" : "") + " destroyed " + prompt.src
                : (paid ? " declined to pay " + prompt.cost + " and kept " + prompt.src + " rather than destroy it"
    /* THE DECLINE LINE NAMES THE PRICE, not just the card. In a training
       sim the feed is the lesson, and "kept X" alone does not say what
       keeping it cost — it also gives the self-play harness a phrase to
       count that cannot collide with the counter verb below (v3.81). */
                        : " kept " + prompt.src + " rather than destroy it");
  }
  if(prompt.spendCtr)
    return took ? " took a " + prompt.spendCtr.kind + " counter off " + prompt.src
                : " kept the " + prompt.spendCtr.kind + " counter on " + prompt.src;
  if(prompt.tapHero)
    return took ? " tapped for " + prompt.src
                : " declined to tap for " + prompt.src;
  return took ? " paid " + prompt.cost + (prompt.taps ? " and tapped " + prompt.src : "")
              : " declined to pay " + prompt.cost;
}

/* Resolve a confirmed prompt.
   Returns {game, msgs, ops, pay} — the trainer logs `msgs`, feeds `ops`
   to runOps and charges `pay`. This module runs no effects and touches no
   resources, which is what keeps it drillable without a deck. */
function applyPrompt(game, prompt){
  const out = {game, msgs:[], ops:[], pay:0};
  if(!prompt) return out;
  const side = prompt.side;
  /* THE SEAT IS NAMED, NEVER ASSUMED (v4.46). This read
     `side === 0 ? "You" : "The opponent"`, and every one of the six lines
     below goes into `out.msgs`, which `effects.js` pushes STRAIGHT INTO THE
     FEED (`r.msgs.forEach(m => { n = L(n, m); })`). v2.83's rule is exactly
     this split — `say(...)` reaches a feed BOTH seats read, so it names the
     seat; only a `return "reason"` speaks in the second person — and these
     are the first kind.

     MEASURED: 55 feed lines over 15 driven games opened with a hardcoded
     seat name while both seats were named after heroes, so half of them
     called the reader's opponent "You" and the other half called a named
     hero "The opponent". It is v4.15's own defect (86 "You soaks" lines in
     210 games) one variable over: that version built `svName` and fixed the
     VERB here, so the agreement was already correct — against a name that
     was wrong.

     THE FALLBACK IS THE TRAINER'S, AND IT COSTS NOTHING THERE. `index.html`
     names seat 0 literally "You" and seat 1 "The Dummy", so seat 0's lines
     are byte-identical and seat 1's stop saying "The opponent" about a seat
     that has a name — which is the same direction v3.46 moved and the rule
     v4.22 restates. `svName` reads the name, so the verb still agrees:
     "You soak", "Kayo soaks", "The Dummy soaks".

     NOT A POSSESSIVE (v4.22). Every site below uses `who` bare; the one
     apostrophe in this family is on a CARD's name, which is never "You". */
  const who = (game.sides && game.sides[side] && game.sides[side].name)
              || (side === 0 ? "You" : "The opponent");
  if(prompt.tag === "opt"){
    /* IN THE ORDER THE PLAYER CHOSE (v5.45). The cards sent to the bottom
       keep the sheet's order too; which of them is lowest is a STATED
       approximation, unobservable because no pool record reads the bottom
       of a deck (the Topsy Turvy note below). */
    const _ord = optOrder(prompt);
    const keep = _ord.filter(i=>!prompt.down.includes(i)).map(i=>prompt.cards[i]);
    const bottom = _ord.filter(i=>prompt.down.includes(i)).map(i=>prompt.cards[i]);
    const sides = game.sides.slice();
    const s = {...sides[side]};
    /* THE ONE LINE THAT SEPARATES A REORDER FROM AN OPT (v3.71): the
       toggled cards go UNDER the kept ones and stay in the top N, rather
       than to the bottom of the deck. */
    /* UNDER TOPSY TURVY NOTHING GOES BACK ON TOP (v4.65). Opt's own
       reminder text says the kept cards are PUT on top, and a reorder puts
       them BACK — both are the event the replacement names — so every card
       looked at goes to the bottom: the kept ones first, then the ones sent
       there anyway. That relative order is a STATED APPROXIMATION — the
       player would choose it — and it is MEASURED as unobservable: no pool
       record reads the bottom of a deck, so the order only surfaces for a
       seat that draws through every card above it. */
    const _flip = P.deckTopTo(game) === "deckBottom";
    const _rest = (s.deck||[]).slice(prompt.cards.length);
    /* A PRIVATE REORDER ENDS A KNOWN TOP (engine/view.js): the opponent saw
       the card on top, not where its owner put it back. */
    for(const arr of [keep, bottom]) for(let j = 0; j < arr.length; j++) arr[j] = GM.unmark(arr[j], "_kt");
    s.deck = _flip ? [..._rest, ...keep, ...bottom]
      : prompt.keepTop
      ? [...keep, ...bottom, ..._rest]
      : [...keep, ..._rest, ...bottom];
    sides[side] = s;
    /* A COUNT, NEVER A NAME (v5.32). A card looked at off the top of a
       deck is seen by its controller alone, and the feed is one list both
       seats read, so naming it hands the opponent the top of the deck
       (QUEUE v3 S2: 214 lines a ladder). How many went where is public. */
    const _nc = k => k + " card" + (k === 1 ? "" : "s");
    const _all = keep.length + bottom.length;
    if(_flip) out.msgs.push((prompt.src ? prompt.src + " — " : "")
      + "nothing may be put on top of a deck this turn, so " + (_all === 1 ? "it goes" : "all " + _all + " go")
      + " to the bottom.");
    else out.msgs.push(prompt.keepTop
      ? ((prompt.src ? prompt.src + " — " : "") + "the top " + _nc(prompt.cards.length)
         + " go" + (prompt.cards.length === 1 ? "es" : "") + " back in a chosen order.")
      : ("Opt — " +
      (keep.length ? _nc(keep.length) + " left on top" : "nothing kept on top") +
      (bottom.length ? ", " + _nc(bottom.length) + " sent to the bottom" : "") + "."));
    out.game = {...game, sides};
    out.ops = prompt.ops || [];
    return out;
  }
  /* the ward is named; the hit it answers leaves as an op, like the soak's (effects.js "warded") */
  if(prompt.tag === "pick" && prompt.ward){
    const c = (prompt.cards || [])[(prompt.sel || [])[0]];
    out.ops = [["warded", c ? c.uid : null, prompt.ward, prompt.src || "", prompt.by, prompt.wayRider || null]];
    return out;
  }
  if(prompt.tag === "pick"){
    /* THE ZONE'S OWN OBJECT, not the sheet's copy (M13 S2, the lean carry drill, gravy v arakni): a sheet opened
       before its card was drawn still carries the deck's stale known-bottom mark (`_kb`), and a foe's lean copy,
       which got the card by its reveal, holds no such copy. */
    const _live = c => { const z = ["hand", "deck", "grave", "banish", "soul", "pitch"].includes(prompt.zone) ? (((game.sides || [])[side] || {})[prompt.zone] || []) : [];
      return (c && c.uid != null && z.find(x => x && String(x.uid) === String(c.uid))) || c; };
    const picked = prompt.sel.map(i=>prompt.cards[i]).filter(Boolean).map(_live);
    /* DECLINED. The cost was not paid, so the "if you do" rider does NOT
       fire — out.ops stays empty. This is the same rule the `pay` variant
       enforces, and the reason an optional cost can be modelled at all
       without re-opening the v2.04 free-ability bug. */
    if(!picked.length){ out.msgs.push(who + " chose nothing."); return out; }
    if(prompt.to) out.game = moveCards(game, side, prompt.zone, prompt.to, picked);
    if(prompt.to === "deckTop" && P.deckTopTo(game) === "deckBottom")
      out.msgs.push("Nothing may be put on top of a deck this turn — " + picked.map(c=>c.name).join(", ")
        + (picked.length === 1 ? " goes" : " go") + " to the bottom instead.");
    /* THE CHOICE, STRUCTURALLY. It used to be reported in `msgs` alone, so
       a caller that needed to know WHICH card was chosen had to parse
       prose — and asserting on log prose is the thing this project has
       been bitten by most. */
    out.picked = picked;
    /* CALLER-SUPPLIED CANDIDATES HAVE NO ZONE, and saying one anyway is a
       feed line that lies: Cold Snap's freeze picks across the opponent's
       arsenal and their allies, and the default zone label read "revealed
       from hand". */
    /* …AND THE DESTINATION IT NAMES IS WHERE THE CARDS WENT (v4.65), not
       where the spec aimed them: under Topsy Turvy a deck-top pick lands on
       the bottom, and a line saying "→ deckTop" beside the one saying
       "to the bottom instead" is the feed contradicting itself. */
    const _dest = prompt.to === "deckTop" ? P.deckTopTo(game) : prompt.to;
    /* A DISCARD SAYS SO ITSELF (v4.81) — `effects.discardChosen` names the
       seat and the card and counts what is left, so a second line here
       would announce the same move twice in two voices. */
    /* IN WORDS, NOT STATE KEYS (v5.28): "Swift Shot → deckTop from grave"
       is a field name read aloud. */
    /* A MOVE BETWEEN TWO HIDDEN ZONES NAMES NO CARD (v5.32). A card put
       from a hand onto a deck, or face down into an arsenal, was never
       revealed unless the card prints a reveal, and the feed is read by
       both seats (QUEUE v3 S2: Rising Sun, Setting Moon, Stroke of
       Foresight). `zone` is where it came FROM, so a graveyard pick, which
       is public, keeps its names. */
    const _hidFrom = prompt.zone === "hand" || prompt.zone === "deck";
    const _hidTo = /^deck/.test(String(_dest || "")) || (_dest === "arsenal" && !prompt.faceUp);
    const _names = (_hidFrom && _hidTo)
      ? (picked.length === 1 ? "A card" : picked.length + " cards")
      : picked.map(c=>c.name).join(", ");
    /* A GRANT ON A CARD WHERE IT LIES (v6.41) — the Gate to i'Arathael names
       a card already in the banished zone, a public zone: nothing is revealed
       and nothing moves, and the caller's stamp says what happened. */
    const _stampOnly = !prompt.to && (!!prompt.banStamp || !!prompt.awaken);
    if(!prompt.discard && !_stampOnly) out.msgs.push(_names +
      (prompt.to ? (picked.length > 1 ? " go" : " goes") +
                   (prompt.zone ? " from the " + promptZoneWord(prompt.zone) : "") +
                   " to " + promptDestWord(_dest)
                 : (prompt.zone ? " revealed from the " + promptZoneWord(prompt.zone) : " chosen")) + ".");
    /* AND WHERE THE ORDER IS THE DECISION, SAY WHAT IT WAS (v4.59). Crown
       of Dichotomy prints "in any order", `promptToggleSel` pushes onto
       `sel` in TAP ORDER and `moveCards`' deckTop branch front-inserts the
       list — so the first card tapped is the first card drawn, and the
       player has just made a choice the shared line above does not report.
       In a training sim the feed is the lesson (v3.60).

       MEASURED: every other `pickPrompt` that puts cards on top of a deck
       is `max: 1`, so this reaches nothing else in the pool today. */
    if(prompt.to === "deckTop" && picked.length > 1 && P.deckTopTo(game) === "deckTop")
      out.msgs.push("On top of the deck: " + picked[0].name + " first, then "
        + picked.slice(1).map(c=>c.name).join(", ") + ".");
    /* PAID. The cards moved, so the rider resolves. */
    out.ops = prompt.ops || [];
    if(prompt.defUid != null) out.defUid = prompt.defUid;
    /* AND THE PRICE IS ONLY CHARGED WHEN SOMETHING WAS ACTUALLY TAKEN.
       The decline path above returns early, so this is unreachable on a
       "choose none" — which is the v2.04 rule the `pay` variant already
       enforces, applied to a pick that carries its own cost. */
    if(prompt.cost) out.pay = prompt.cost;
    return out;
  }
  /* ALLOC — THE ALLOCATION LEAVES AS DATA (v4.44), for this module's
     founding reason: it runs no effects and touches no state, so it
     reports WHICH permanent took HOW MANY and `applyAnswer` writes the
     counters. That is `ctrStamp`'s existing split (v3.53) rather than a
     new one.

     THE COUNTS COME OUT OF THE MULTISET, so the sheet's own tally and the
     placement cannot disagree about a number — one record of one fact.

     THE RECORD'S FIELD IS `put`, NEVER `n`. `spec.n` is the BUDGET the
     printed line grants and this is what LANDED on one permanent; naming
     them alike is the same-name-different-meaning trap `KNOWN_COLLISIONS`
     polices, one object over.

     AND PLACING NOTHING IS AN ANSWER, NOT A DECLINE. "Up to four" permits
     zero, so the early return says so in the feed and returns no ops; the
     `pick` branch above makes the same distinction for a cost that was
     not paid (v2.04). */
  if(prompt.tag === "alloc"){
    const counts = new Map();
    for(const i of prompt.sel) counts.set(i, (counts.get(i) || 0) + 1);
    const placed = [...counts.entries()]
      .map(([i, k]) => ({card: prompt.cards[i], put: k}))
      .filter(x => x.card);
    if(!placed.length){
      out.msgs.push(who + " placed no counters.");
      return out;
    }
    out.alloc = placed;
    out.msgs.push(placed.map(x => x.card.name + " +" + x.put).join(", ")
      + " — " + prompt.sel.length + " of " + prompt.max + " placed.");
    return out;
  }
  if(prompt.tag === "modal"){
    /* DECLINING IS A CHOICE, NOT A CANCEL (v3.90, and v2.77's rule for
       `pay`). An optional modal that was declined runs NOTHING — neither
       the cost nor the rider — which is what "you may" says. */
    if(prompt.choice === "decline"){
      out.msgs.push(who + " declined.");
      return out;
    }
    const opt = prompt.options[prompt.choice];
    out.msgs.push("Mode chosen: " + (opt && opt.label ? opt.label : String(opt)) + ".");
    out.ops = (opt && opt.ops) || [];
    return out;
  }
  if(prompt.tag === "pay"){
    if(prompt.choice !== "pay"){
      /* A COST THAT IS NOT RESOURCES MUST NOT SAY "declined to pay 0"
         (v4.24), and there are FOUR such verbs rather than the two this
         line used to know — see `payVerb`, which is now the one place
         either answer is named. */
      out.msgs.push(who + payVerb(prompt, false) + ".");
      /* "…unless they pay" — declining is what makes the consequence
         happen. These are actor-relative to the ASKED side, because that
         is the actor a prompt resolves at. */
      out.ops = prompt.elseOps || [];
      return out;
    }
    out.pay = prompt.cost;
    out.ops = prompt.ops || [];
    /* The TAP leaves as data, like the payment: this module runs no
       effects and touches no state. The caller marks the permanent spent. */
    if(prompt.taps && prompt.tapUid != null) out.tap = prompt.tapUid;
    if(prompt.tapHero) out.tapHero = true;
    /* THE DESTRUCTION LEAVES AS DATA, like the payment and the tap: this
       module runs no effects and touches no state, so it reports WHICH
       permanent was spent and the caller destroys it (v3.93). */
    if(prompt.destroyUid != null) out.destroy = prompt.destroyUid;
    if(prompt.spendCtr) out.spendCtr = prompt.spendCtr;
    /* AND THE DEFENDER THE +{d} BELONGS TO (v4.53), for the same reason
       and in the same shape: the caller routes it. */
    if(prompt.defUid != null) out.defUid = prompt.defUid;
    /* PAST TENSE, SO THE VERB NEED NOT AGREE WITH THE NAME. `who` is
       "You" or "The opponent" and those take different verb forms — the
       existing "paid" dodges it the same way, and v2.83 is the version
       that had to learn a cross-seat line names one seat. */
    /* AN "UNLESS" PAID HAS NO RIDER — it AVOIDS what declining runs (v5.24).
       Look Tuff, Winter's Bite and every "unless they pay" carry nothing on
       `ops` and the consequence on `elseOps`, so "the rider resolves" said
       the opposite of what happened. */
    const unless = !(prompt.ops || []).length && (prompt.elseOps || []).length > 0;
    out.msgs.push(who + payVerb(prompt, true) + (unless ? " — and avoids the penalty." : " — the effect happens."));
    return out;
  }
  /* SOAK. This module runs no effects and touches no resources, so the
     whole outcome leaves as data: `pay` is charged by the trainer, the
     spellvoid destructions and the surviving damage leave as `ops` and are
     fed to runOps at the ASKED side's actor (promptConfirm borrows it).

     THE DAMAGE RIDES OUT ON `ops`, AND THAT IS THE DESIGN, not a
     shortcut. Prompts are queued and drained after the action resolves, so
     an arcane hit applied at its own site would land BEFORE the hero was
     ever asked — the prevention would arrive after the damage it was meant
     to prevent. Deferring the hit into the answer is what puts the trigger
     above the damage on the stack, which is where the CR puts it.

     `arcTaken` lands on the ACTOR because the actor here is the threatened
     side. That is the whole reason it is a separate op from `arcane`,
     which damages the foe. */
  if(prompt.tag === "soak"){
    const chosen = (prompt.sel || []).map(i => prompt.options[i]).filter(Boolean);
    const prevented = chosen.reduce((a, o) => a + (o.amount || 0), 0);
    const cost = chosen.reduce((a, o) => a + (o.cost || 0), 0);
    /* Prevention is capped by the damage; the PAYMENT is not (RULING:
       Arcane Barrier 2 costs 2 to prevent 1). Charging only what was used
       would make the keyword strictly better than printed. */
    const through = Math.max(0, (prompt.amount || 0) - prevented);
    out.pay = cost;
    out.ops = [...chosen.filter(o => o.kind === "spellvoid").map(o => ["destroyGear", o.uid]),
               ["arcTaken", through, prompt.src || "", prompt.by, prompt.stopped || 0]];
    /* THE VERB AGREES WITH THE SEAT (v4.15). `who` is "You" for seat 0,
       so a bare "soaks" reads "You soaks 1 of 2 arcane" — and this is the
       ONE second-person line the self-play harness reaches, 86 times in
       210 games. `game.svName` is the one body; this module holds a NAME
       rather than a side, which is what that entry point is for. */
    out.msgs.push(chosen.length
      ? GM.svName(who, "soak") + " " + Math.min(prevented, prompt.amount || 0) + " of " + prompt.amount +
        " arcane with " + chosen.map(o => o.name + (o.kind === "spellvoid" ? " (destroyed)" : "")).join(", ") +
        (cost ? " for " + cost + "{r}" : "") + "."
      : GM.svName(who, "take") + " all " + prompt.amount + " arcane rather than spend.");
    return out;
  }
  /* CR 1.4.5 — the declared attack-target. This module moves nothing and
     deals no damage: it reports the choice on `out.target` and the trainer
     routes the attack. Same discipline as `pay` returning `pay` rather than
     spending, which is what keeps the whole module drillable. */
  if(prompt.tag === "target"){
    const t = prompt.cards[prompt.choice];
    if(!t) return out;
    out.target = t._target || {kind:"hero", side: side, uid:null};
    out.msgs.push(out.target.kind === "ally"
      ? "Attack declared at " + t.name + " — an ally cannot be defended (CR 7.3.2a)."
      : "Attack declared at " + (t.name || "the hero") + ".");
    return out;
  }
  if(prompt.tag === "reveal"){
    if(prompt.cards.length) out.msgs.push("Revealed: " + prompt.cards.map(c=>c.name).join(", ") + ".");
    return out;
  }
  return out;
}

return {PROMPT_ZONES, promptZoneWord, promptDestWord, promptZone, promptSideZone, promptFilter, leanScope,
        promptMatchSet, promptMatchAssign,
        promptPickPool, promptPickAskable, promptVeiled, buildPrompt,
        promptToggleSel, promptChoose, promptDecline, promptTakeBack, promptMove, optOrder, promptReady, promptForcedSel, promptLapse, promptDestroyGone, promptLapseLine,
        promptDiscardDefault, discCostChoice, soulCostChoice, banCostChoice, banCostPaid,
        moveCards, applyPrompt};
});
