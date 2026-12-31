/* ============================================================
   Dawnblade engine — build.js (Phase 1)

   HOW A SEAT BECOMES A HERO.

   Everything here used to live in index.html: `buildSide` at 1847, the
   equipment slot rules at 4527. Both are RULES — `buildSide` reads a
   hero's printed passives off its own text, resolves every printing, and
   deals the opening deck from the seeded stream; `defaultPicks` decides
   how many pieces of iron a hero may legally wear. Neither had a drill,
   because inside the trainer no drill could reach them.

   That cost a real bug in v2.41. The opponent was equipped by passing
   `{}` for its loadout, which handed Azalea all EIGHT printed pieces
   where the slot rules allow about five — and since `chainBlocked` only
   stops a piece re-blocking the SAME chain, every extra piece was another
   free block later in the turn. Every card was read correctly; the
   QUANTITY was illegal, which is a question neither `npm run audit` nor
   `npm run fairness` asks. Only opening the game and reading the dealt
   state found it.

   One set of slot rules, in one file, reachable by a drill, applied to
   both seats. That is the whole point of moving it.

   ---- SYMMETRY IS THE CONTRACT ----------------------------------------

   `buildSide` takes a hero and returns a build. It has no idea which seat
   it is filling and there is no seat argument. Seat 0 and seat 1 are the
   same call with different arguments, which is what makes a second human
   — or a second hero — cost nothing at all.

   PURITY: the only randomness is the `rng` handed in, and the shuffled
   stream is returned beside the build so the caller can thread it on
   (rng.js's rule: store it back, or the next draw repeats).
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports)
    module.exports = factory(require("./parser.js"), require("./cards.js"),
                             require("./game.js"), require("./rng.js"));
  else root.DawnBuild = factory(root.DawnParser, root.DawnCards, root.DawnGame, root.DawnRNG);
})(typeof self!=="undefined" ? self : this, function(PR, CD, GM, RNG){

const {clean, isWeapon, weaponCost, isAttack, fxParse, hasKw, parseHeroPower, isCloaked, ARS_PUT} = PR;
const {resolveEntry, resolveHero, cdnImg} = CD;
const {slotOf, HANDS, handsUsed} = GM;

/* ---- the equipment slots (official zones) -----------------------------
   Four armour slots and two hands. A quiver is free but needs a bow in
   those hands to hang arrows on. */
const ARMOR_Z = ["head","chest","arms","legs"];
const HAND_Z  = ["1h","2h","off","qvr"];

/* `list` is [{i, c, s}] — an index, the resolved card, and its slot.
   `gearSlots` builds it so no caller has to remember the shape. */
const gearSlots = cards => (cards||[]).map((c,i)=>({i, c, s:slotOf(c)}));

/* Toggle piece `i` in `sel`, evicting whatever it displaces. This is the
   legality of a loadout expressed as a transition rather than a checker,
   which is what lets the loadout screen and the auto-equipper share it. */
/* CR 4.1.4 / 4.1.4a — "A player may select up to one arena-card for each of their arms, chest, head, legs, and weapon
   zones": a second piece for an armour slot evicts the first, and the hands hold what `handsUsed` allows. */
/* ONE PIECE PER ARMOUR ZONE (P5f2): the eviction below.
   CR 3.2.2 (verbatim): "An arms zone can only contain up to one object which is equipped to that zone."
   CR 3.5.2 (verbatim): "A chest zone can only contain up to one object which is equipped to that zone."
   CR 3.10.2 (verbatim): "A head zone can only contain up to one object which is equipped to that zone."
   CR 3.12.2 (verbatim): "A legs zone can only contain up to one object which is equipped to that zone."
   CR 3.16.2 (verbatim): "A weapon zone can only contain up to one object which is equipped to that zone." (the two
      zones are the two hands below: a third piece evicts one) */
/* THE WEAPON ZONES (P5g1): two hands; a two-hander takes both, a third one-hander is refused, one off-hand, one
   quiver. The quiver hangs only beside a two-hander (tools/approx.js `bow-read-from-the-loadout`). Driven in
   test/cr8a.test.js.
   CR 8.2.1b (verbatim): "A one-hander permanent must be equipped to a player's weapon zone. A one-hander cannot be
      equipped if the player does not have an empty weapon zone."
   CR 8.2.2b (verbatim): "A two-hander permanent must be equipped to two of a player's weapon zones. A two-hander
      cannot be equipped if the player does not have two empty weapon zones."
   CR 8.2.2c (verbatim): "A two-hander occupies either of the two weapon zones it is equipped to, but not both."
   CR 8.2.10a (verbatim): "An off-hand permanent must be equipped to a player's weapon zone. An off-hand cannot be
      equipped if the player does not have an empty weapon zone."
   CR 8.2.10b (verbatim): "A player cannot equip more than one off-hand."
   CR 8.2.15a (verbatim): "A quiver permanent must be equipped to a player's weapon zone. A quiver may be equipped to,
      and occupy, a weapon zone that a two-hander bow is already equipped to but does not occupy; otherwise, a quiver
      cannot be equipped if the player does not have an empty weapon zone."
   CR 8.2.15b (verbatim): "A player cannot equip more than one quiver." */
function applyPick(list, sel, i){
  const item = idx => list.find(x=>x.i===idx);
  if(sel.includes(i)){
    let out = sel.filter(x=>x!==i);
    /* dropping the two-hander drops the quiver with it — a quiver with no
       bow to hang on is not a legal board */
    if(item(i).s.z==="2h") out = out.filter(x=>item(x).s.z!=="qvr");
    return out;
  }
  const s = item(i).s;
  let out = sel.slice();
  if(ARMOR_Z.includes(s.z) || s.z==="misc"){
    if(ARMOR_Z.includes(s.z)) out = out.filter(x=>item(x).s.z!==s.z);
    const armorN = out.filter(x=>ARMOR_Z.includes(item(x).s.z)||item(x).s.z==="misc").length;
    if(armorN>=4) return sel;
    return [...out,i];
  }
  if(s.z==="qvr"){
    out = out.filter(x=>item(x).s.z!=="qvr");
    if(!out.some(x=>item(x).s.z==="2h")) return sel;
    return [...out,i];
  }
  if(s.z==="2h"){
    out = out.filter(x=>!["1h","off"].includes(item(x).s.z));
    return [...out,i];
  }
  out = out.filter(x=>item(x).s.z!=="2h" && item(x).s.z!=="qvr");
  if(s.z==="off") out = out.filter(x=>item(x).s.z!=="off");
  let hands = out.filter(x=>["1h","off"].includes(item(x).s.z));
  hands.sort((a,b)=>(item(a).s.z==="off"?0:1)-(item(b).s.z==="off"?0:1));
  /* ONE SPELLING OF WHAT A HAND COSTS (v4.15) — `game.handsUsed` is the
     one body, so this rule and the runtime equip cannot drift about it. */
  while(handsUsed(hands.map(x=>item(x).c)) + s.h > HANDS){ out = out.filter(x=>x!==hands[0]); hands = hands.slice(1); }
  return [...out,i];
}

/* A sensible legal loadout: the best armour in each slot, then the best
   weapon configuration the hands allow.

   ---- A BOW PRINTS NO POWER, AND THAT USED TO DISQUALIFY IT ------------

   This gated the two-hander on `twoH.c.power != null`. Azalea's Death
   Dealer is a `Ranger Weapon - Bow (2H)` with `power: null`, so she
   defaulted to NO WEAPON AND NO QUIVER — for the player's own loadout as
   much as the opponent's. The check was never doing any work: `slotOf`
   only returns `z:"2h"` for a printed `2H` type line, so anything in that
   list is already a two-handed weapon. It is gone.

   The sort is unchanged and still correct with bows in it: `power||0`
   ranks a printed sword above a powerless bow when a hero owns both, and
   picks the bow when it is the only two-hander on offer.

   ---- A PIECE THAT IS ONLY ARCANE BARRIER GOES ON LAST (J305, a player, v9.43) ----

   "Somehow ended up with nullrune gloves here": Gravy, against a sword. His own Washed Up Wave and the Nullrune Gloves both
   print 0 defence, and the tie went to whichever the list named first. A piece whose whole text is Arcane Barrier does
   nothing against most of the field, so at EQUAL defence any other piece is worn before it. Over all 17 lists that moves this one slot.
   `old` is the rule as it was: a game kept, sent or reported before v9.43 is laid out again with the gear it was played in. */
const onlyBarrier = c => /^arcane barrier \d+$/i.test(String((c && c.tx) || "").trim());
function defaultPicks(list, old){
  let sel = [];
  ARMOR_Z.forEach(z=>{
    const best = list.filter(x=>x.s.z===z).sort((a,b)=>(b.c.def||0)-(a.c.def||0) || (old ? 0 : onlyBarrier(a.c)-onlyBarrier(b.c)))[0];
    if(best) sel = applyPick(list, sel, best.i);
  });
  const twoH = list.filter(x=>x.s.z==="2h").sort((a,b)=>(b.c.power||0)-(a.c.power||0))[0];
  if(twoH){
    sel = applyPick(list, sel, twoH.i);
    const q = list.find(x=>x.s.z==="qvr"); if(q) sel = applyPick(list, sel, q.i);
  } else {
    list.filter(x=>x.s.z==="1h").sort((a,b)=>(b.c.power||0)-(a.c.power||0)).slice(0,2).forEach(x=>{ sel = applyPick(list, sel, x.i); });
    const off = list.filter(x=>x.s.z==="off").sort((a,b)=>(b.c.def||0)-(a.c.def||0))[0];
    if(off) sel = applyPick(list, sel, off.i);
  }
  return sel;
}

/* ---- THE AGENTS OF CHAOS (v3.76) ------------------------------------
   "You become a random Agent of CHAOS." The set is derived from two
   printed things and a list nobody wrote down:

     the CLASS   named by the sentence itself, and carried on the build
                 as `becomeAgent` rather than hardcoded here
     Demi-Hero   the printed TYPE, read off the STRUCTURED ARRAY, which
                 is this project's stated authority over `tt` (v2.44)

   THE DATABASE CANNOT NAME "AGENT OF CHAOS" — no type, no subtype and no
   `type_text` in 4,952 records contains the word "Agent" — so a hand-list
   would be inventing card text at the SET level. Measured over the whole
   live database: exactly six Demi-Heroes carry Chaos, and they are
   exactly the six Arakni's own `referenced_cards` names.

   SORTED BY NAME, because "random" must be reproducible: the caller picks
   an index out of the seeded stream, and an unstable order would make two
   peers replaying one log become different Agents (v2.26). */
/* TRAITS (P5e2): the six Agents print the trait "Agent of Chaos" (the CR spells the phrase "Agents of Chaos"). A
   mapped card carries no trait field, so the group is read by its type and talent; tools/approx.js's
   `agents-read-by-type-not-trait` holds the two equal. Driven in test/cr2b.test.js.
   CR 2.13.1 (verbatim): "Trait is a property of an object, which represents one of its object identities."
   CR 2.13.2 (verbatim): "The printed traits of a card are typically located at the top of the card, under the card
      name. The printed traits define the traits of a card."
   CR 2.13.3 (verbatim): "Traits are non-functional keywords or phrases and do not add additional rules to an object."
   CR 2.13.3a (verbatim): "The trait keywords and phrases are Agents of Chaos." */
/* THE DEMI-HERO (P5g1): read from the database, never a card-pool card; becoming one swaps the hero's ability half
   (tools/approx.js `demi-heroes-by-becoming`).
   CR 8.1.11 (verbatim): "A demi-hero card is an arena-card."
   CR 8.1.11a (verbatim): "A demi-hero card is distinct from a hero-card. It is included as part of a player's
      card-pool and it cannot be used in place of a player's hero at the start of the game."
   CR 8.1.11b (verbatim): "If a demi-hero becomes a permanent in the arena and the controlling player does not control
      a hero, the demi-hero is considered to be that player's hero and has the hero type for the purposes of rules and
      effects for the rest of the game. Otherwise, if the player already controls a hero, the demi-hero is cleared
      from the arena." */
function agentsOf(db, cls){
  if(!db || db.status !== "ready" || !cls) return [];
  const want = String(cls).toLowerCase();
  const out = [];
  for(const k of Object.keys(db.byName || {}))
    for(const c of (db.byName[k] || [])){
      const ty = (c.ty || []).map(t => String(t).toLowerCase());
      if(ty.indexOf("demi-hero") < 0) continue;
      if(ty.indexOf(want) < 0) continue;
      if(out.some(x => x.n === c.n)) continue;
      out.push(c);
    }
  return out.sort((a, b) => String(a.n).localeCompare(String(b.n)));
}

/* ---- THE HALF OF A BUILD THAT COMES OFF THE HERO'S PRINTED LINE ------
   Extracted at v3.76 because a hero can now CHANGE mid-game: Arakni
   prints "you become a random Agent of Chaos", and an Agent is a
   Demi-Hero with its own ability, its own passives and its own powCard.

   Everything else about the build — the deck, the gear, the life, the
   intellect — survives the change untouched, which is what the printed
   cards say: every Agent carries `health: "*"` and `intelligence: 4`, and
   Arakni prints intellect 4, so becoming one swaps the ABILITY and
   nothing else.

   A LIFE OF * (P5d3): every Agent prints life `*`, and the effect that makes Arakni one defines it: the hero's life
   total carries over (`traverse-life-carries` records the same reading for a back face). Driven in
   test/arakni.test.js.
   CR 1.12.3 (verbatim): "The asterisk symbol (*) is used to represent a value that is defined by a meta-static
      ability or continuous effect."
   CR 1.12.3a (verbatim): "If * is undefined, the object is still considered to have that property and the value of *
      is evaluated to be zero."
   CR 1.12.3b (verbatim): "If meta-static ability can be used to define the value of *, then it is evaluated according
      to the ability. Otherwise, if an effect defines the value of *, it is evaluated according to the effect."

   ONE BODY, TWO CALLERS. `buildSide` calls it once at deal time and the
   transformation calls it again on the swap — a second copy of the
   passive readers is the no-mirror rule broken in the one place where the
   two answers would be about different heroes.

   `startItem` is deliberately NOT here: it mutates the deck, so it is a
   deal-time thing and an Agent cannot bring one. */
function heroAbilities(heroRec, displayName, code){
  heroRec = heroRec || {};
  /* THE HERO PASSIVES ARE PER-SIDE, and that is the point of this whole
     function. Read off THIS hero's printed text, so seat 1's Viserai
     conjures seat 1's runechants. */
  const _htx = clean(heroRec.tx||"").toLowerCase();
  const arsenalInstant = /play blue[^.]*non-attack[^.]*action cards from your arsenal as though/.test(_htx);
  const iceFrostbite = /ice card during an opponent.{0,4}turn.{0,4}create a frostbite/.test(_htx);
  const viseraiPassive = /whenever you play a runeblade card, if you.{0,15}played another.{0,8}non-attack.{0,8}action card this turn, create a runechant/.test(_htx);
  /* BLAZE, CLAUSE 1 (v3.39) — "Whenever you opt, put energy counters on
     Blaze equal to the number of cards looked at this way." A boolean:
     the COUNT is the number the opt itself looked at, which only the opt
     site knows. Clause 2 is his activated ability and is read by
     `parseHeroPower` off the same printed text. */
  const energyOnOpt = /whenever you opt, put energy counters on [a-z, ]+ equal to the number of cards looked at this way/.test(_htx);
  /* RULING 2026-07-25: "gravy bones' hero ability allows you to play watery
     grave cards" — and his printed text names the condition exactly:
     a blue card must have hit your graveyard this turn. */
  const wateryGrave = /if a blue card has been put into your graveyard this turn, you may play cards with watery grave from your graveyard/.test(_htx);
  /* LYATH: "Whenever the crowd boos you, create a Might token." */
  const lyathBoo = /whenever the crowd boos you, create a might token/.test(_htx);
  /* BRIAR — "Essence of Earth and Lightning", and both clauses mint a
     token, which is what makes the Embodiments her deck's engine rather
     than decoration.

     THE TOKEN'S NAME IS READ OFF THE TEXT, not stored as a boolean and
     named again at the mint site. Kayo's clause 2 set the precedent for
     reading a clause's own MAGNITUDE ("get +1{p}") rather than hardcoding
     it; a token's name is the same kind of fact, and writing "Embodiment
     of Earth" into `effects.js` would be inventing card text one level up.
     The mint site therefore names no token at all — it mints whatever the
     hero's printed line says.

     Both are per-TURN latches ("each turn"), unlike Kayo's, which is per
     ACTION PHASE and says so. Do not copy one onto the other.

     THE NAME IS CAPTURED WITH ITS PRINTED CAPITALISATION, off the raw
     text rather than the lowercased copy every other recogniser here
     reads. `resolveEntry` returns the ENTRY's name, not the database
     record's, so a lowercased capture rides all the way onto the board
     and the player is dealt a card called "embodiment of lightning".
     Driving it is what showed that; the whole suite was green. */
  const _htxRaw = clean(heroRec.tx || "");
  const _earth = _htxRaw.match(
    /the first time an attack action card you control deals damage to an opposing hero each turn, create an? ([A-Za-z][A-Za-z' -]*?) token/i);
  const earthOnFirstHeroDmg = _earth ? _earth[1].trim() : "";
  const _light = _htxRaw.match(
    /the second time you play a non-attack action card each turn, create an? ([A-Za-z][A-Za-z' -]*?) token/i);
  const lightningOnSecondNonAtk = _light ? _light[1].trim() : "";
  /* KAYO: "Attack action cards you own get +1{p} while they are in any zone
     other than the combat chain." Read the NUMBER off the text rather than
     hardcoding 1 — the clause names its own value, and inventing it here
     would be inventing card text. The combat-chain exclusion is what makes
     this a THRESHOLD rule and not a damage buff: see parser.zonePow, which
     is the only thing that consumes it. */
  const _offChain = _htx.match(/attack action cards you own get \+(\d+)\{p\} while they are in any zone other than the combat chain/);
  const atkPowOffChain = _offChain ? +_offChain[1] : 0;
  /* KAYO clause 3: "The first time you discard a card with 6 or more {p}
     during each of your action phases, create a Might token." A per-action-
     phase latch, not a per-turn one — RULING (user, 2026-08-08): a discard
     in the end phase or on the opponent's turn does NOT make Might. */
  const mightOnFirst6Discard = /the first time you discard a card with 6 or more \{p\} during each of your action phases, create a might token/.test(_htx);
  /* DORINTHEA: "Once per turn Effect - When a weapon you control hits, you
     may attack an additional time with that weapon this turn."

     This is her deck's engine the way Kayo's clause 2 was his: nearly every
     card in it either pumps a WEAPON attack or pays off a Reprise, and both
     want the blade swinging more than once.

     RULING (user, 2026-08-09): the ability waives the weapon's own "Once per
     Turn" limit and NOTHING ELSE. The additional activation is an ordinary
     action — it pays the weapon's printed {r} again and it spends an action
     point again. That is why the deck is dense with go again (Sharpen Steel,
     Warrior's Valor ×3, Hit and Run, Trot Along, Goblet of Bloodrun Wine):
     without one, the second swing has no action to spend.

     "That weapon" is literal — only the piece that hit is refreshed, so a
     hero holding two weapons does not get a free swing with the other. */
  /* TWO PRINTINGS, ONE ABILITY. Upstream rewrote this between v2.84 and
     v3.00 — "Once per turn Effect - When a weapon you control hits, …"
     became "The first time your weapon attack hits each turn, …" — moving
     the once-per-turn limit out of the prefix and into the sentence. The
     ENGINE already latched it on `hist.wpnAgain`, so the behaviour was
     right and only the reader was stale; a player on a warm localStorage
     cache is still holding the old wording, so both are read. */
  const weaponRefresh = /(?:when a weapon you control hits|the first time your weapon attack hits each turn), you may attack an additional time with that weapon this turn/.test(_htx);
  /* BOLTYN: "If you've charged this turn, your attacks get +1{p} while
     defended by an attack action card."

     HIS ONE MECHANIC IS THE SOUL, and this is the clause that pays for
     charging it. Two gates and they are answered in two different places:
     "you've charged this turn" is his own turn history, and "while
     defended by an attack action card" is a fact about the WALL, so it
     can only be settled once defenders are declared — `linkPumps`, beside
     the other late conditions (v3.71).

     THE NUMBER COMES OFF THE LINE, like Kayo's. A hardcoded 1 is right
     for this printing and silently wrong for the next one. */
  const _boltyn = _htx.match(
    /if you'?(?:ve| have) charged this turn, your attacks get \+(\d+)\{p\} while defended by an attack action card/);
  const chargedDefBuff = _boltyn ? +_boltyn[1] : 0;
  /* ARAKNI, WEB OF DECEIT: "Your attacks with stealth that are attacking
     a marked hero get +1{p} and \"When this hits, this gets go again.\""

     TWO GATES AND A RIDER, all settled at DECLARATION: whether the card
     PRINTS stealth, and whether the hero being attacked is marked. Neither
     is a wall-time question, so this is not a late condition — the mark is
     already on the opposing hero and stealth is a printed fact.

     `printedKw` IS THE PREDICATE, per the 2026-07-25 ruling and the atom
     `attackQual` already uses for "with stealth". Measured: 18 pool cards
     print it, 7 more only NAME it, and NOTHING in the pool grants it — so
     the loose reading would hand the bonus to seven cards that do not have
     the keyword at all.

     THE NUMBER COMES OFF THE LINE, like Kayo's and Boltyn's. */
  const _arakni = _htx.match(
    /your attacks with stealth that are attacking a marked hero get \+(\d+)\{p\}/);
  const stealthMarkedBuff = _arakni ? +_arakni[1] : 0;
  /* ---- ARAKNI CLAUSE 2 — THE AGENTS OF CHAOS (v3.76) ----------------
     "At the beginning of your end phase, if an opponent is marked, you
      become a random Agent of Chaos."
     …and every Agent prints "At the beginning of your end phase, return
     to the brood."

     THE CLASS COMES OFF THE PRINTED LINE. "Agent of CHAOS" names the
     class, and the six Agents are the pool's `Chaos … Demi-Hero`
     records — measured over the whole 4,952-record database: exactly
     six, and no other Demi-Hero carries Chaos.

     THE DATABASE CANNOT NAME "AGENT OF CHAOS" AS A TYPE. No `types`
     entry, no `subtypes` entry and no `type_text` anywhere contains the
     word "Agent". So the set is derived from the two things that ARE
     printed — the class the sentence names, and the Demi-Hero type —
     rather than from a list somebody wrote down, which is the same rule
     `pin-pool.js` follows for tokens.

     `becomeAgent` is the CLASS WORD, not a boolean, for the reason
     Briar's token name is a string (v3.21): storing `true` would move
     "Chaos" into `effects.js`, which is inventing card text one level
     up. */
  const _agent = _htx.match(
    /at the beginning of your end phase, if an opponent is marked, you become a random agent of ([a-z]+)/);
  /* THE EMPTY STRING, NOT NULL, for absent — `typeof null` is "object"
     and the ledger says this passive answers a string. Briar's two token
     names take the same shape for the same reason. */
  const becomeAgent = _agent ? _agent[1] : "";
  const returnToBrood = /at the beginning of your end phase, return to the brood/.test(_htx);
  /* VISERAI, BETWEEN WORLDS AND HIS OTHER FACE (v6.44) — the double-faced
     hero. Four facts, each read off the printed line of the face that
     prints it (data/staged.js, verbatim):

       front  "Whenever you create 1 or more Runechants, banish the top card
               of your deck. Then if you've created 3 or more Runechants
               this turn, traverse."
       back   "The first attack action card with blood debt you play each
               turn gets go again."
              "At the beginning of each end phase, if you've created or
               activated a Gate to i'Arathael this turn, you may traverse."

     `runeBanish` is the NUMBER of cards banished (the printed line says
     "the top card": 1), `runeTraverse` the printed threshold, both numbers
     for Kayo's reason. `firstAtkGaKw` is the KEYWORD the line names and
     `endTraverse` the NAME it names, strings for Briar's (v3.21): a boolean
     would move "blood debt" and the token's name into effects.js. The name
     is captured with its printed capitalisation, off the raw text.

     THE TRAVERSE ITSELF is `effects.traverse`, which swaps this half of
     the build for the other face's, the way the brood does. */
  const _rb = _htx.match(/whenever you create 1 or more runechants, banish the top card of your deck/);
  const runeBanish = _rb ? 1 : 0;
  const _rt = _htx.match(/then if you(?:'ve| have) created (\d+) or more runechants this turn, traverse/);
  const runeTraverse = _rb && _rt ? +_rt[1] : 0;
  const _fk = _htx.match(/the first attack action card with ([a-z][a-z ]*?) you play each turn gets go again/);
  const firstAtkGaKw = _fk ? _fk[1].trim() : "";
  const _et = _htxRaw.match(
    /at the beginning of each end phase, if you(?:'ve| have) created or activated an? ([A-Za-z][A-Za-z' -]*?) this turn, you may traverse/i);
  const endTraverse = _et ? _et[1].trim() : "";
  /* PRISM, ADVENT OF THRONES (v6.47): "Whenever a card with Herald in its name is put into
     your soul during an action phase, you may search your deck for a figment, put it into
     the arena, then shuffle." An OBJECT for `auraDiscount`'s reason: the line names a WORD
     of a card name and a payload. The payload is read ONCE here through `classifyClause`
     (one reader per payload); a payload it cannot read leaves the passive off (null), the
     honest gap. `effects.soulEntered` is its one consumer, at every soul writer. */
  const _sn = _htxRaw.match(
    /whenever a card with ([A-Za-z][A-Za-z'-]*) in its name is put into your soul during an action phase, ([^.]+)/i);
  const _snc = _sn ? PR.classifyClause(_sn[2]) : null;
  const soulNamedTrig = _snc && _snc.status === "run" ? {named: _sn[1], ops: _snc.ops} : null;
  /* ARAKNI, TARANTULA — one of the two Agents whose STATIC is readable:
     "Whenever a dagger you own hits a hero, they lose 1{h}."

     REACHABLE THE DAY IT IS BUILT. Mark of the Huntsman x2 is in Arakni's
     own gear and is a real swinging Dagger (power 1, "Once per Turn Action
     - {r}{r}: Attack"), and the Graphene Chelicera is a Token Weapon -
     Dagger — so the event exists on the board she plays with.

     WITHOUT IT, BECOMING AN AGENT IS A NET DOWNGRADE: she loses her own
     stealth passive and gains an ability nothing reads, which is faithful
     to what is built and is not what the cards do. */
  const _tara = _htx.match(
    /whenever a dagger you own hits a hero, they lose (\d+)\s*\{h\}/);
  const daggerDrain = _tara ? +_tara[1] : 0;
  /* LYATH GOLDMANE — THE BASE IS HALVED (v3.78) ---------------------
     "The base {p} and {d} of cards you control are halved, rounded up."

     THE ONLY UNFAIR ENTRY IN THE PROJECT since v3.21, and the only one
     that is a DRAWBACK: unbuilt, he plays strictly better than printed,
     which is the direction that steals games.

     THE PRINTING SETTLES THE ROUNDING and the database drops it. SLY001
     carries reminder text `functional_text` does not — *"(5 becomes 3.)"*
     — so it is `Math.ceil`, not floor and not round-half-even. Fourth
     time reading the card face has answered a question outright (Clash of
     Agility, Thunder Quake, Pick Up the Point). */
  const halveBase =
    /the base \{p\} and \{d\} of cards you control are halved/.test(_htx);
  /* ENIGMA'S CLAUSE 1 (v3.84) — "Your first Spectral Shield attack each
     turn costs {r} less to activate."

     REACHABLE ONLY NOW. Until Cosmo was built there was no such thing as
     a Spectral Shield attack, so this priced a play that could not
     happen — the whole reason her hero read 0 of 2.

     THE CARD NAME IS CAPTURED AS A STRING (v3.21's rule), because the
     printed line NAMES it: storing a boolean would move "Spectral Shield"
     into `parser.js`, which is inventing card text one level up. The
     AMOUNT is counted off the printed pips for the same reason. */
  const _fad = _htx.match(
    /your first (.+?) attack each turn costs ((?:\{r\})+) less to activate/);
  const auraDiscount = _fad
    ? {name: _fad[1].trim(), amt: (_fad[2].match(/\{r\}/g) || []).length}
    : null;
  const _dr = _htx.match(
    /this ability costs ((?:\{r\})+) less to activate for each draconic chain link you control/);
  const _dracRed = _dr ? (_dr[1].match(/\{r\}/g) || []).length : 0;
  const heroPow = heroRec.tx ? parseHeroPower(heroRec.tx) : null;
  /* THE HERO POWCARD CARRIES THE WHOLE ABILITY LINE (v3.39), which is the
     fix v2.34 made for EQUIPMENT and never made here: `parseHeroPower`
     stops at the first period, so a hero ability with a second sentence
     lost it.

     THE SOUL COST RIDES ON IT (v3.74), the way `sd` does for an equipment
     ability — `heroAbilityLine` strips the cost prefix, so a cost not
     carried here is a cost nothing can charge. OPT-IN (v3.58). */
  const _hEffFull = heroAbilityLine(heroRec, heroPow);
  /* THE POWCARD'S NAME IS ITS MEMO KEY (v4.10). `fxParse` memoizes on
     `name|pitch`, so two powCards sharing a name share a PARSE — the
     drill gotcha CLAUDE.md has documented since v2.20, as a production
     defect rather than a test one.

     The comma-split is right for the fifteen playable heroes, where the
     part BEFORE the comma is the identity ("Kayo, Armed and Dangerous").
     It is exactly wrong for Arakni's Agents, where the part AFTER it is:
     four of them build an ability under the name "Arakni — hero power",
     so whichever parsed first decided the TARGET QUALIFIER for all four.
     Driven: become Tarantula (target DAGGER), then become Black Widow,
     and her ability still targets daggers.

     LATENT UNTIL v4.09 BUILT THE COST. With every Agent ability refusing
     there was no powCard to collide — which is v3.72's rule, that
     building a SOURCE can make a defect reachable that was wrong the
     whole time it could not be reached.

     A DEMI-HERO KEEPS ITS WHOLE NAME, so the shortest name used is the
     shortest one that is UNIQUE among the heroes a match can hold. */
  const _isAgent = /demi-hero/i.test(String((heroRec && heroRec.tt) || ""));
  const _nm = _isAgent ? String(displayName || heroRec.n || "Hero")
                       : String(displayName || heroRec.n || "Hero").split(",")[0];
  /* THE CARD THE HERO ROW SHOWS. It is part of the ability half because a
     hero who has BECOME an Agent must show the Agent — its name, its type
     line and its printed text — or the mechanic is invisible and the
     zoomed card contradicts the ability the engine is running (v3.60's
     sev-2 category, where the feed and the state disagree).

     `code` is the DECK's printed code and an Agent has none, so the art
     falls back to the record's own first printing. */
  const HZOOM = {name: displayName || heroRec.n || "Hero", pitch:0, cost:null,
    power:null, def:null, tt:heroRec.tt||"Hero", kw:[], tx:heroRec.tx||"",
    img: code ? cdnImg(code) : null,
    dbImg: heroRec.pr ? heroRec.pr._first : null};
  const HPOW = heroPow ? Object.assign({name:_nm+" — hero power", pitch:0, cost:heroPow.cost, power:null, def:null,
    tt:"Hero Ability", kw:heroPow.ga?["Go again"]:[], tx:_hEffFull, _instant:heroPow.kind==="instant",
    _attackRx:heroPow.kind==="attackRx", img:null, dbImg:null, uid:"hpow"},
    heroPow.soul ? {_soulCost: heroPow.soul} : {},
    /* ARAKNI'S AGENTS — "Discard an Assassin card" (v4.09). Carried the
       way the soul cost is, and for the same reason: `heroAbilityLine`
       strips the cost prefix, so a cost not stamped here is a cost the
       ability is never charged (v3.79's equipment builder, one cost
       over). v3.63's rule — when you add a flag to one powCard builder,
       grep for the others — and the equipment builder gets it too. */
    heroPow.discardCost ? {_discardCost: heroPow.discardCost.filter,
                           _discardSubject: heroPow.discardCost.subject} : {},
    heroPow.selfBanish ? {_selfBanish: true} : {},
    /* GRAVY BONES — "{t}, destroy a Gold you control" (v3.86). The named
       permanent rides on the powCard the way the soul cost does, because
       `heroAbilityLine` strips the cost prefix: a cost not carried here is
       a cost nothing can charge, which is the free-ability bug v2.04
       fixed. OPT-IN (v3.58). */
    heroPow.destroyBoard ? {_destroyBoard: heroPow.destroyBoard} : {},
    heroPow.flipUp ? {_flipUp: true} : {},
    /* ENIGMA — "{c}{c}{c}" (v4.54). A Chi cost is the resource cost PLUS
       a restriction on which points may pay it, and `heroAbilityLine`
       strips the cost prefix, so a cost not carried here is a
       restriction nothing can enforce — the free-ability shape v2.04
       fixed, one symbol over. ZONE-AGNOSTIC like the soul cost and the
       discard: `parser.chiFloating` reads the side's pitch zone and
       hand, nothing about gear or the arena, so all three builders
       stamp it. v3.63's rule, FIFTH outing. */
    heroPow.chi ? {_chiCost: heroPow.chi} : {},
    /* AN X COST'S PIPS (v4.71) — Beckoning Haunt's "{x}{x}". The fixed part
       is `cost`; the X part is paid when the pick settles X, so the count
       rides here or nothing charges it. ZONE-AGNOSTIC (X is paid out of
       resources), so all three builders stamp it — v3.63's rule, SIXTH
       outing. */
    heroPow.x ? {_xPips: heroPow.x} : {},
    /* FAI — "this ability costs {r} less to activate for each DRACONIC
       CHAIN LINK you control" (v3.86). A DYNAMIC reduction: it depends on
       the chain, which is game state rather than a fact about the side,
       so `effCost` takes the count from the caller and this stamp says
       how much each link is worth. Read off the printed pips, never
       hardcoded (v3.21). */
    _dracRed ? {_dracDiscount: _dracRed} : {}) : null;
  return {heroRec, heroPow, HPOW, HZOOM,
    arsenalInstant, iceFrostbite, viseraiPassive, wateryGrave, lyathBoo, energyOnOpt,
    earthOnFirstHeroDmg, lightningOnSecondNonAtk,
    atkPowOffChain, mightOnFirst6Discard, weaponRefresh, chargedDefBuff, stealthMarkedBuff,
    becomeAgent, returnToBrood, daggerDrain, halveBase, auraDiscount,
    runeBanish, runeTraverse, firstAtkGaKw, endTraverse, soulNamedTrig};
}

/* ---- THE OTHER FACE OF A DOUBLE-FACED HERO (v6.44) ----------------------
   CR 9.1.1 (verbatim): "A double-faced card is a card with two sets of
   properties - each set printed as a separate face on the card." CR 9.1.2:
   "Each face of a double-faced card has its own set of printed properties."

   THE PINNED RECORDS HAVE NO FIELD THAT LINKS THE FACES. Each face is its
   own record. Upstream prints `double_sided_card_info` on SOME printings
   (not on the Silver Age precon's own, SBW001), and the pool keeps only a
   printing's code, set and image. What every printing of a double-faced
   card does carry is: both faces under ONE print code, and the back face's
   image named `_BACK`. So the other face of a hero is the other HERO record
   that shares one of its print codes where exactly one of the two images is
   the back — derived from what is printed, the way `agentsOf` derives the
   brood, never from a list of names.

   THE BACK MARK IS NOT DECORATION. Measured over the whole upstream
   database (5,218 records at the staged commit): four print codes are
   shared by two hero records, and one of them, a promo code, is two
   unrelated heroes with two front images. A shared code alone would have
   made them each other's faces.

   A record with no such partner is not double-faced, and a traverse on it
   fails (CR 8.5.60a). Several partners (a back shared by a young and an
   adult front) are returned in name order; `effects.traverse` prefers the
   face the seat came from, which the build remembers. */
const isBackImg = url => /_BACK\.[a-z0-9]+$/i.test(String(url || ""));
/* THE BACK FACE OF A FLIP-CARD (v6.47). CR 9.1.3: "A flip-card is a double-faced card that
   has a front-face and a back-face, with one of the following printed subtypes on its
   front-face: figment, invocation, or construct." Found the way `facesOf` finds a hero's:
   the one other record sharing a print code where that record's image is the `_BACK` and
   this one's is not. `name` is the front's printed name; null when it is not a flip-card's
   front or when the partner is not exactly one record (CR 8.5.43a: the awaken fails). */
const FLIP_SUBTYPE = /^(?:figment|invocation|construct)$/i;
function flipBackOf(db, name){
  if(!db || db.status !== "ready" || !name) return null;
  const all = [];
  for(const k of Object.keys(db.byName || {})) for(const c of (db.byName[k] || [])) all.push(c);
  const front = all.find(c => c.n === name && c.pr && (c.ty || []).some(t => FLIP_SUBTYPE.test(String(t))));
  if(!front) return null;
  const codes = Object.keys(front.pr).filter(id => id !== "_first" && !isBackImg(front.pr[id]));
  const backs = [];
  for(const c of all){
    if(c === front || !c.pr || backs.some(x => x.n === c.n)) continue;
    if(codes.some(id => Object.prototype.hasOwnProperty.call(c.pr, id) && isBackImg(c.pr[id]))) backs.push(c);
  }
  return backs.length === 1 ? backs[0] : null;
}
function facesOf(db, heroRec){
  if(!db || db.status !== "ready" || !heroRec || !heroRec.pr) return [];
  const isHero = c => (c.ty || []).some(t => /^hero$/i.test(String(t)));
  if(!isHero(heroRec)) return [];
  const codes = Object.keys(heroRec.pr).filter(k => k !== "_first");
  const out = [];
  for(const k of Object.keys(db.byName || {}))
    for(const c of (db.byName[k] || [])){
      if(c.n === heroRec.n || !isHero(c) || !c.pr) continue;
      if(!codes.some(id => Object.prototype.hasOwnProperty.call(c.pr, id)
                           && isBackImg(c.pr[id]) !== isBackImg(heroRec.pr[id]))) continue;
      if(out.some(x => x.n === c.n)) continue;
      out.push(c);
    }
  return out.sort((a, b) => String(a.n).localeCompare(String(b.n)));
}

/* ---- the build --------------------------------------------------------
   `h` is the hero entry (name, key, printed code), `d` is its parsed deck
   definition, `db` the card database, `opts` the loadout choices, `rng`
   the seeded stream and `ctr` the shared uid counter.

   `d` is a PARAMETER rather than a lookup because that is the difference
   between a pure function and one that reads the trainer's module scope.
   Two seats, two decks, one function. */
/* THE PRINTED ABILITY LINE, COST PREFIX STRIPPED — the powCard's `tx`.
   Exported (v3.71) because `tools/audit.js` has to ask the SAME question
   when it decides whether a hero clause is read: `parseHeroPower` answers
   about the FIRST sentence only, and everything after it is read by
   `fxParse` over this line. An audit that re-derived the line would be the
   no-mirror rule broken between a tool and the engine — and one that did
   not ask at all reports a built ability as unread, which is v3.21's
   one-sided ledger exactly. */
/* THE HERO'S WHOLE PRINTED ABILITY LINE (v3.39, v3.71) — everything
   after the cost prefix, because `parseHeroPower` answers about the FIRST
   sentence only and `fxParse` re-reads the rest off the powCard.

   IT KNEW TWO OF THE THREE ACTIVATION PREFIXES (v4.09). `attack reaction`
   was missing, so for the four Agents of Chaos this found NO line at all
   and fell back to `heroPow.eff` — which is truncated at the first
   period, exactly the v3.39 defect it exists to fix. The rider that was
   dropped is the whole second half of each Agent:

     "…gets +3{p}. If it has stealth, it gets \"When this hits a hero,
      they banish a card from their hand.\""

   v3.63's rule one reader over: when a route learns a third window, grep
   for the readers that ENUMERATE windows. `classifyClause` (v3.59) and
   `parseHeroPower` (v3.63) each had to be told; this is the third. */
function heroAbilityLine(heroRec, heroPow){
  const line = ((heroRec && heroRec.tx) || "").split(/\n+/).map(l => clean(l))
    .find(l => /^(?:once per turn )?(?:action|instant|attack reaction|defense reaction)\s*[-—]/i.test(l)) || "";
  return line.replace(/^[^:]*:\s*/, "") || (heroPow ? heroPow.eff : "");
}

/* HALVE A CARD'S PRINTED BASE — Lyath Goldmane (v3.78) -----------------

   "The base {p} and {d} of cards you control are halved, rounded up.
    (5 becomes 3.)"

   IT IS SPENT AT THE DEAL, AND THAT IS THE WHOLE SAFETY ARGUMENT. The
   alternative was a `halve` flag threaded to every site that reads a base
   value — the attack declaration, `linkPumps`, `defendValue`, `gearDef`,
   the `pumped` condition, phantasm's 6-power popper, every prompt filter,
   and every total the player is shown. CLAUDE.md has said since v3.23
   that half-building a defensive value change is WORSE than the honest
   gap, because the number on screen then disagrees with the number that
   fought. Thirty threaded call sites is thirty chances to leave one out;
   the deal is one place and cannot be half-built.

   SO THE DISPLAY IS RIGHT FOR FREE, which is the point: a player looking
   at Lyath's hand sees the numbers his cards actually fight with.

   NON-DESTRUCTIVE. A new object, and the printed value is kept on
   `_printedPow`/`_printedDef` so a later display pass can show both. The
   stamp is OPT-IN (v3.58) — written only where the value actually MOVES,
   or every `deepEqual` on a card shape breaks for the fourteen heroes
   this does nothing to.

   `power` AND `def` ONLY. An ally prints power and LIFE, and life is not
   {d} — the card names two symbols and neither is health. (Measured: his
   list holds no allies, so this is latent, and a reader that halved life
   would be reading a third value the card never mentions.)

   THE COUNTERS ARE NOT PART OF THE BASE. `effects.js` folds a +1{p}
   counter into what it calls the swing's "base", and that is right there
   — a counter-bearing blade is a bigger weapon — but this line says
   BASE, which is the printed number before any modifier. So the printed
   value halves and the counter is added on top, unhalved. */
function halveCard(c, on){
  if(!on || !c) return c;
  const out = {...c};
  if(typeof c.power === "number" && c.power > 0){
    const h = Math.ceil(c.power / 2);
    if(h !== c.power){ out._printedPow = c.power; out.power = h; }
  }
  if(typeof c.def === "number" && c.def > 0){
    const h = Math.ceil(c.def / 2);
    if(h !== c.def){ out._printedDef = c.def; out.def = h; }
  }
  return out;
}

/* ---- THE ACTIVATED ABILITY OF A PERMANENT IN THE ARENA (v2.35, here at
   v4.47) -----------------------------------------------------------------

   THE THIRD POWCARD BUILDER, AND THE ONLY ONE THAT LIVED IN A BOARD.
   `equipPiece` above and `buildSide`'s HPOW are the other two, and both
   their comment blocks have named this one by name since v3.79 — "there
   are three (hero, here, and `boardPow`)" — while it sat inside `Battle`
   as a React closure. So v3.63's rule (when you add a flag to one powCard
   builder, grep for the others) was a grep across two files, one of which
   no drill could reach, and it had already cost the flags below.

   MOVING IT IS WHAT GIVES THE TABLE THE ROUTE. `judge.legal`'s arena
   branch read `allyAttack`/`auraAttackOf` and refused everything else
   with "prints no attack to activate", so an arena permanent's ABILITY
   could not be activated at the table at all — v3.01's shape, and the
   last of the family (v3.04's seventeen equipment abilities, v3.39's hero
   branch, v3.44's ally, v3.84's aura). Measured over the pinned pool: 11
   records print one and SEVEN have a line `parseHeroPower` reads —
   Concealed Object, Energy Potion, Timesnap Potion, and Gravy Bones'
   whole treasure economy (Gold, Silver, Copper, Diamond).

   LAZY, NOT STAMPED. A gear piece is equipped once at the deal, so its
   powCard rides on the entry; a board entry arrives whenever a card
   resolves or a token is minted, so building it on demand is what keeps
   every board write from having to carry one. Keyed `"bp"+uid` so it
   cannot collide with gear's `"gp"+uid` (v2.71's namespacing).

   AN ALLY IS NOT ONE OF THESE. Its attack is an activated ability read by
   `parser.allyAttack` and routed through the ATTACK path (v3.44), so this
   answers null for one and both boards try the ally route first — unless
   the ally prints a SECOND, non-attack line (J47, below). */
/* AN ALLY THAT ALSO PRINTS A NON-ATTACK ABILITY (J47, v7.89). Cutty Shark
   prints "Action - {r}, {t}: Attack" AND "Once per Turn Action - {r}: Your
   next ally attack this turn gets +1{p}. Go again", and answering null for
   every ally left the second line with no route at all — the tester's
   report, and Plasma Barrel Shot's v4.63 shape one zone over. Measured over
   the pinned pool: Cutty Shark is the ONLY ally with two activation lines.
   The ability's OWN line is the one handed over (`equipPiece`'s `_wLine`
   rule: the activation line whose payload is not a bare Attack), so an ally
   with one line still answers null and keeps its attack route alone.
   `_line` carries that printed line, because its `{t}` and its "Once per
   Turn" are facts about THIS ability and not the attack beside it — the
   tap is the attack's cost, never this one's. */
const _abLineRe = /^(?:once per turn )?(?:attack reaction|action|instant)\s*[-\u2014]/i;
function allyAbilityLine(tx){
  return String(tx || "").split(/\n+/).map(l => clean(l))
    .find(l => _abLineRe.test(l) && !/:\s*attack\b/i.test(l)) || null;
}
function boardPow(b){
  if(!b || !b.card || !b.card.tx) return null;
  const _line = b.kind === "ally" ? allyAbilityLine(b.card.tx) : null;
  if(b.kind === "ally" && !_line) return null;
  const pw = parseHeroPower(_line || b.card.tx, true);
  if(!pw) return null;
  /* AN ABILITY IS NOT AN OBJECT, BUT IT HAS A COST AND A TYPE (P5e): the powCard carries the cost and the window
     (`kind`) the parser read. Driven in test/cr2a.test.js.
     CR 2.0.1a (verbatim): "An ability is a property, not an object. However, activated abilities have the object
        properties cost and type, for the purposes of rules and effects." */
  return Object.assign({name: b.card.name + " — ability", pitch: 0, cost: pw.cost,
    power: null, def: null, tt: "Arena Ability", kw: pw.ga ? ["Go again"] : [],
    tx: pw.eff, sd: pw.sd,
    /* THE WINDOW FLAG BELONGS ON EVERY ROUTE THAT BUILDS A POWCARD
       (v3.63). Left off, an arena permanent printing an "Attack Reaction
       - …" ability is built with no window at all and is therefore
       offered at ACTION speed — the sev-3 the anchor fix removed from
       `build.js`, waiting in a third place. Bait is the pool's only such
       record and nothing can create it, so this is a guard rather than a
       fix; `fxParse` credits the clause as read, and a credit with no
       route is the no-op blind spot. */
    _instant: pw.kind === "instant", _attackRx: pw.kind === "attackRx",
    img: b.card.img, dbImg: b.card.dbImg, _gearArt: true, uid: "bp" + b.uid},
    _line ? {_line, _oncePerTurn: /^once per turn\b/i.test(_line)} : {},
    /* ---- THE COSTS THAT GENERALISE, AND THE TWO THAT DO NOT ----------
       v3.63's rule, SIXTH outing, and the first time answering it needed
       a measurement in both directions rather than a copy. `equipPiece`
       stamps five cost flags and this builder stamped NONE of them, so a
       cost read by the parser was charged on the gear route and free on
       this one.

       THREE OF THE FIVE ARE ZONE-AGNOSTIC. `execute` charges the soul
       cost out of `sd.soul`, the discard out of `sd.hand` and the named
       permanent off the board — none of which is a fact about GEAR — and
       `judge.abCostWhy` refuses each before the ability resolves (v3.11),
       out of the one body both branches call. So they are stamped, and
       they are GUARDS: measured over the pinned pool, no arena record
       prints any of the three.

       AND TWO OF THEM WOULD BE WRONG RATHER THAN LATENT. `_selfBanish`
       carries `_banishGear` and `_flipUp` carries `_flipGear`, and both
       `execute` and `abCostWhy` resolve those uids against `sd.gear` — so
       an arena permanent stamped with either has its ability refused
       forever (the flip, which can never find a face-down piece) or
       banishes nothing at all (the self-banish, whose entry is on the
       board). Half-building a cost is worse than the honest gap (v3.23),
       so they are left off and `test/arenaability.test.js` fails the day
       a pool record prints one. */
    pw.soul ? {_soulCost: pw.soul} : {},
    pw.discardCost ? {_discardCost: pw.discardCost.filter,
                      _discardSubject: pw.discardCost.subject} : {},
    pw.destroyBoard ? {_destroyBoard: pw.destroyBoard} : {},
    /* ENIGMA — "{c}{c}{c}" (v4.54). A Chi cost is the resource cost PLUS
       a restriction on which points may pay it, and `heroAbilityLine`
       strips the cost prefix, so a cost not carried here is a
       restriction nothing can enforce — the free-ability shape v2.04
       fixed, one symbol over. ZONE-AGNOSTIC like the soul cost and the
       discard: `parser.chiFloating` reads the side's pitch zone and
       hand, nothing about gear or the arena, so all three builders
       stamp it. v3.63's rule, FIFTH outing. */
    pw.chi ? {_chiCost: pw.chi} : {},
    pw.x ? {_xPips: pw.x} : {});      /* v4.71, see the hero builder */
}

/* ---- WHAT MAKES A RESOLVED RECORD AN EQUIPPED PIECE (v4.15) --------
   Extracted from `buildSide`'s gear loop, unchanged, because there is now
   a SECOND caller: Orb-Weaver Spinneret prints "Equip a Graphene
   Chelicera token", and a token weapon that skipped this body would be a
   different card from the same record dealt at the start — no folded
   activation cost, no `_faceDown`, no steam button, no arsenal-put
   ability. That is the no-mirror rule in the one place a token and a real
   piece are hardest to tell apart.

   It closes over nothing from `buildSide` — checked before moving it, and
   the reason the extraction is mechanical rather than a rewrite (v2.53's
   rule about a port: the bodies are MOVED, not rewritten). */
function equipPiece(gr){
    /* ---- CLOAKED: "EQUIP THIS FACE-DOWN" (v3.99) --------------------
       Read off the card's own PRINTED reminder line (ENG005) rather than
       guessed, and stamped at the DEAL, where a piece becomes equipped —
       the one moment the property is about. `printedKw` is the question
       (v2.84's three): a card that merely mentioned the keyword must not
       be equipped face-down, which would be a rule invented at the
       keyword level.

       WHAT FACE-DOWN MEANS HERE IS DELIBERATELY NARROW, and that is the
       ruling rather than a shortcut (v3.48). It gates the ONE thing the
       card's own text spends it on — "turn this face-up" — and nothing
       else. Whether a face-down piece keeps its printed defence and its
       Ward 1 is not stated on the card, the database prints no CR text
       for it, and half-building a value change is worse than the honest
       gap (v3.23). Recorded in HANDOFF.md as the open half. */
    if(isCloaked(gr)) gr._faceDown = true;
    if(isWeapon(gr) && gr.tx){ const wc=weaponCost(gr.tx);
      if(wc){ if(gr.cost==null) gr.cost=wc.cost; gr.addRust=wc.addRust; gr.needSteam=wc.needSteam; }
      /* -_powBoost v4.49: AN INLINE REGEX OVER RAW TEXT IS A CARD
         SPECIAL-CASED BY ITS OWN WORDS (v3.58), and this one was DEAD TWICE
         OVER — it sat inside `if(isWeapon(gr))`, which was false for the one
         card that needs it, and it spelled "you have boosted" where the card
         prints "you've". `SYNONYMS` never reaches a raw scan (v3.36), so the
         contraction alone would have been enough. `fx.powFormula` reads it
         off the LEVELLED clause now and `effects.js` strikes the base from
         it, with the +1{p} counters riding on top the way the aura branch
         beside it always has. */
      /* THE HAND-WRITTEN STEAM POWCARD IS GONE (v4.63). It stood here for
         fourteen versions — "Action - {r}{r}: Put a steam counter on this.
         Go again.", cost 2, `_buildSteam`, `_steamFor` — because nothing
         could read the printed line, which is v3.58's inline-reader shape
         (a card special-cased by its own words) and was recorded as
         `steam-build-powcard-handwritten`. The printed text it paraphrased
         also DROPPED THE GATE ("If this has no steam counters"), which
         `effects.js` then re-imposed by reading the stamp — two records of
         one printed condition. The line is read now, through the ordinary
         ability builder below. */
    }
    /* A WEAPON THAT SWINGS AND ALSO PRINTS A NON-ATTACK ABILITY (v4.63).
       Measured over the pinned pool: Plasma Barrel Shot is the ONLY weapon
       with two activation lines — its swing ("…: Attack") and its steam
       line — so `parseHeroPower` handed the WHOLE text answers for the
       swing, which it (rightly) refuses. The ability's own line is handed
       over instead, and it is chosen as the one activation line whose
       payload is NOT a bare Attack, so a weapon carrying one line builds
       exactly what it built before. */
    const _lines = (gr.tx||"").split(/\n+/).map(l=>clean(l));
    const _isAb = l => /^(?:once per turn )?(?:attack reaction|action|instant)\s*[-—]/i.test(l);
    const _wLine = isWeapon(gr) && gr.tx
      ? (_lines.find(l => _isAb(l) && !/:\s*attack\b/i.test(l)) || null) : null;
    /* A WEAPON CAN CARRY A NON-ATTACK ACTIVATED ABILITY (v2.34). Death
       Dealer is a Bow whose printed ability puts an arrow face up into your
       arsenal — it is not a weapon attack, so `weaponCost` (which requires
       ": attack") never claimed it and the `!isWeapon` gate below skipped
       it, leaving the ability inert. The extra door is deliberately narrow:
       only an ability the arsenal reader actually recognises, so no other
       weapon quietly grows a second button nothing is wired to run. */
    const _armed = isWeapon(gr) && gr.tx && ARS_PUT.test(gr.tx);
    if((!isWeapon(gr) || _armed || _wLine) && gr.tx){ const pw=parseHeroPower(_wLine || gr.tx, true);
    if(pw){ gr.pow=pw;
    /* The ability's WHOLE printed line, not just its first sentence.
       Knucklehead reads "Action - Destroy this: Roll a 6-sided die. Until
       end of turn, your base {i} is the number rolled." — parseHeroPower
       stops at the period, which orphaned the rider so it never fired.
       Strip the cost prefix off the line and keep the rest. */
    const _abLine = _wLine || _lines.find(_isAb) || "";
    const _effFull = _abLine.replace(/^[^:]*:\s*/, "") || pw.eff;
    /* `_attackRx` IS THE WINDOW, and it is the third flag of its kind
       beside `_instant` and `sd`. It is not a printed type — the powCard's
       `tt` is "Equipment Ability" — so judge.js and the trainer ask it
       separately rather than reading it off a type line that does not
       carry it, exactly as they do for `_instant`. */
    /* THE SOUL COST IS STAMPED HERE TOO (v3.79), and until now it was NOT.
       v3.74 taught `parseHeroPower` the soul banish for BOLTYN's hero and
       stamped `_soulCost` on the HERO powCard alone — so an EQUIPMENT
       ability printing the same cost was built with the cost silently
       dropped, which is the free-ability bug v2.04 fixed. Radiant Touch
       is the card: "Instant - Banish this and a card from your soul".

       v3.63 states the rule in as many words — when you add a flag to one
       powCard builder, grep for the others. There are three (hero, here,
       and `boardPow`), and this is the second time that sentence has been
       needed. */
    gr.powCard=Object.assign({name:gr.name+" — ability",pitch:0,cost:pw.cost,power:null,def:null,
      tt:"Equipment Ability",kw:pw.ga?["Go again"]:[],tx:_effFull,sd:pw.sd,_instant:pw.kind==="instant",_attackRx:pw.kind==="attackRx",img:gr.img,dbImg:gr.dbImg,_gearArt:true,uid:"gp"+gr.uid},
      pw.soul ? {_soulCost: pw.soul} : {},
      pw.discardCost ? {_discardCost: pw.discardCost.filter,
                        _discardSubject: pw.discardCost.subject} : {},   /* v4.09, v3.63's rule */
      pw.selfBanish ? {_selfBanish: true, _banishGear: gr.uid} : {},
      /* v3.63's rule, THIRD outing: when you add a flag to one powCard
         builder, grep for the others — and it was stamped here as a
         LATENT GUARD, on the measurement that "no pool EQUIPMENT prints
         this cost today; all 38 non-hero destroy costs say destroy this".

         **THAT MEASUREMENT MOVED AT v4.55 AND THE GUARD IS WHY THE FIX
         WAS ONE PARSER LINE.** Runebleed Robe prints "Destroy this AND A
         RUNECHANT YOU CONTROL" and `parseHeroPower` dropped the second
         half — so the stamp had been waiting here, correct, for the card
         that arrived. A guard placed for a shape rather than for the
         version that found it (v3.43) is what makes the next card cheap;
         `execute` reads the flag off the powCard without caring which
         builder stamped it. LIVE now, in Viserai's chest. */
      pw.destroyBoard ? {_destroyBoard: pw.destroyBoard} : {},
      /* v3.63's rule, FOURTH outing: when you add a flag to one powCard
         builder, grep for the others. Uphold Tradition is the pool's only
         record — an EQUIPMENT — so the hero builder and `boardPow` are
         given it as a guard rather than a fix, exactly as `_attackRx` was
         (v3.63) and `_destroyBoard` (v3.86). */
      pw.flipUp ? {_flipUp: true, _flipGear: gr.uid} : {},
      /* ENIGMA — "{c}{c}{c}" (v4.54). A Chi cost is the resource cost PLUS
         a restriction on which points may pay it, and `heroAbilityLine`
         strips the cost prefix, so a cost not carried here is a
         restriction nothing can enforce — the free-ability shape v2.04
         fixed, one symbol over. ZONE-AGNOSTIC like the soul cost and the
         discard: `parser.chiFloating` reads the side's pitch zone and
         hand, nothing about gear or the arena, so all three builders
         stamp it. v3.63's rule, FIFTH outing. */
      pw.chi ? {_chiCost: pw.chi} : {},
      pw.x ? {_xPips: pw.x} : {}); } }   /* v4.71 — Beckoning Haunt's own builder */
  /* IT MUTATES AND RETURNS. The loadout loop discards the value and the
     runtime equip needs it, which is the whole reason this body left the
     `forEach` — a second copy that only returned would drift. */
  return gr;
}

/* THE CARD A HERO MAY START THE GAME WITH (J473, v9.77). Dash: "You may start the game with a Mechanologist item with cost 2 or less in the
   arena." Fai: "You may start the game with a Phoenix Flame in your graveyard." Read off the printed line, naming no hero and no card.
   CR 4.1.6b (verbatim, its first sentence): "If a meta-static ability effect allows the player to start the game with one or more cards in a
      zone other than their deck, these cards are selected from their deck and placed face-down in their respective zones or in the single
      face-down pile next to the hero."
   THE CHOICE RIDES THE BOARD, as `start`: a deck entry's index, or -1 for "no card" (the "may"). No `start`, or one this deck no longer holds,
   is the first entry the line allows: what every seat wore before, so a kept game and the computer's seat are unchanged. It is sealed with the
   equipment and the cuts, in one step: CR 4.1.5 shows the equipment first, and that part gives way to the RULING (user, 2026-12-10: "we
   shouldn't see our opponent's sideboard choices before the game starts").
   -> null, or {zone: "arena" | "grave", all: [every entry the line allows], picks: [those the cuts leave], ei: the one that starts, or -1} */
function startOf(h, d, db, b){
  const saSet = (h.code||"").slice(0,3) || null, tx = clean((resolveHero(db, d.hero) || {}).tx || "").toLowerCase();
  const item = /start the game with a mechanologist item with cost 2 or less/.test(tx), sg = tx.match(/you may start the game with an? (.+?) in your graveyard/);
  if(!item && !sg) return null;
  const all = d.deck.map((e, i) => i).filter(i => { const c = resolveEntry(db, d.deck[i], saSet) || {};
    return item ? /\bmechanologist\b/i.test(c.tt||"") && /\bitem\b/i.test(c.tt||"") && (c.cost||0) <= 2 : String(c.name||"").toLowerCase() === sg[1].trim(); });
  const cuts = (b && b.cuts) || {}, picks = all.filter(i => d.deck[i].q > (cuts[i]||0)), want = b ? b.start : undefined;
  return {zone: item ? "arena" : "grave", all, picks, ei: want === -1 || !picks.length ? -1 : picks.indexOf(want) >= 0 ? want : picks[0]};
}

/* A SEAT IS A PLAYER PLAYING AS THEIR HERO (CR 1.1.1, 1.1.1a, 1.1.2, 1.1.2a, 1.1.2b): a build holds the hero, the
   card-pool, the life total and the tokens it can make; the game holds the play-space and the random source. Card text's
   "you" is the seat that controls the object. THE CARD-POOL (CR 1.1.3, 1.1.3b) is not checked here: Dawnblade's decks
   are printed precons, and test/cr1.test.js holds every list to "a card's supertypes are a subset of the hero's" (a
   hybrid by either set, an Essence widening the hero's). */
/* SUPERTYPES DECIDE THE CARD-POOL (P5e2), which a build does not check (above). Driven in test/cr1.test.js.
   CR 2.11.1 (verbatim): "Supertypes are a collection of supertype keywords. The supertypes of a card determine
      whether a card can be included in a player's card-pool." */
function buildSide(h, d, db, opts, rng, ctr){
  const o = opts || {};
  const heroRec = resolveHero(db, d.hero) || {};
  /* ONE BODY FOR THE ABILITY HALF (v3.76) — see `heroAbilities`. It is
     read here at deal time and again whenever the hero CHANGES. */
  const _ab = heroAbilities(heroRec, d.hero.name, d.hero.code);
  const heroPow = _ab.heroPow, HPOW = _ab.HPOW;
  const cuts = o.cuts||{};
  /* THIS HERO'S SILVER AGE SET, read off its own printed code (SAZ001 ->
     SAZ). Passed to every resolveEntry so a card wears the face it has in
     this deck's own precon rather than whatever printing the database
     happened to list first. See cards.js `pickPrinting`. */
  const saSet = (h.code||"").slice(0,3) || null;
  const _flat = d.deck.flatMap((e,ei)=>{
    const q = Math.max(0, e.q - (cuts[ei]||0));
    if(!q) return [];
    const c = halveCard(resolveEntry(db,e,saSet), _ab.halveBase);
    return Array.from({length:q},()=>({...c}));
  });
  /* THE PREGAME PLACEMENTS ARE TAKEN BEFORE THE SHUFFLE (M13 S3, v7.76).
     They were the first match in the SHUFFLED deck: under a private deck
     seed that made Dash's item (a random one of his eligible items) and the
     uid of Fai's Phoenix Flame a function of the seed the foe never sees —
     the lean carry drill parted the two copies at the deal. Taken from the
     LIST, in list order, they are deterministic (`startOf`: the board's
     choice, else the list's first), and spliced out before the shuffle
     so the deck holds them once. Numbered after the deck. */
  let _si = null, _sgc = null;
  const _st = startOf(h, d, db, o);
  if(_st && _st.ei >= 0){
    const at = d.deck.slice(0, _st.ei).reduce((n, e, i) => n + Math.max(0, e.q - (cuts[i]||0)), 0), c = _flat.splice(at, 1)[0];   /* its first copy */
    if(_st.zone === "arena") _si = c; else _sgc = c;
  }
  const _pd = RNG.shuffle(rng, _flat);
  rng = _pd.rng;
  /* THE UID IS GIVEN AFTER THE SHUFFLE (M13 S3, v7.76): a uid numbered in
     deck-list order NAMES its card to anyone who knows the list, so an
     action that names a hidden uid (a sealed pick going back to the deck)
     would tell the foe what it was. Numbered in dealt order, a uid says only
     where the card sat when the game began, which the private seed hides. */
  /* THE STARTING DECK STARTS IN THE DECK ZONE (P5f2): shuffled, face down, an ordered list with its top first.
     CR 3.7.6 (verbatim): "A player's starting deck starts the game in their deck zone."
     CR 3.7.5 (verbatim): "Objects in the deck zone are placed face down in an ordered uniform pile."
     CR 3.7.2 (verbatim): "A deck zone can only contain its owner's deck-cards." */
  const deck = _pd.arr.map(c => ({...c, uid: ++ctr.n}));
  if(_si) _si = {..._si, uid: ++ctr.n};
  if(_sgc) _sgc = {..._sgc, uid: ++ctr.n};
  /* THE GEAR IS HALVED AT THE SAME MOMENT, and it must be BEFORE the
     weapon-cost loop below and before any wear: `gearDef` reads `curDef`
     when one is set, so halving after a piece had been worn would halve
     the WORN value rather than the base. Halve first, wear from there. */
  const gearAll = d.gear.map((e,gi)=>Object.assign(
    halveCard(resolveEntry(db,e,saSet), _ab.halveBase), {gi,uid:++ctr.n,used:false}));
  /* THE LOADOUT IS EQUIPPED AT THE START OF THE GAME (P5f2): the pieces the seat picked, each to its own zone.
     CR 3.2.3 (verbatim): "A player may equip an arms card to their arms zone at the start of the game."
     CR 3.5.3 (verbatim): "A player may equip a chest card to their chest zone at the start of the game."
     CR 3.10.3 (verbatim): "A player may equip a head card to their head zone at the start of the game."
     CR 3.12.3 (verbatim): "A player may equip a legs card to their legs zone at the start of the game."
     CR 3.16.3 (verbatim): "A player may equip a weapon card or an off-hand card to their weapon zone at the start of
        the game." */
  /* EQUIPMENT AND WEAPONS ARE ARENA-CARDS (P5g1): equipped from the card-pool here, never dealt into the deck. Driven
     in test/cr8a.test.js.
     CR 8.1.4a (verbatim): "As an arena-card, a player may equip an equipment card from their card-pool during the
        start-of-game procedure to its respective zone."
     CR 8.1.9a (verbatim): "As an arena-card, a player may equip a weapon card from their card-pool during the
        start-of-game procedure to its respective zone." */
  const gear = o.gearIdx ? gearAll.filter(x=>o.gearIdx.includes(x.gi)) : gearAll;
  gear.forEach(equipPiece);
  const _atk = deck.filter(isAttack);
  const _ga = deck.filter(c=>fxParse(c).ga).length;
  const _arc = deck.filter(c=>fxParse(c).ops.concat(fxParse(c).onHit).some(o2=>o2[0]==="arcane")).length;
  const _blue = deck.filter(c=>c.pitch===3).length;
  const _perm = deck.filter(c=>fxParse(c).perm).length;
  const _avg = _atk.length ? _atk.reduce((a,c)=>a+(c.power||0),0)/_atk.length : 0;
  /* THE READ IS THE HERO'S OWN (v5.47): it names the hero whose deck it
     reads, by the part of the name before the comma. */
  /* ONE IS SINGULAR (1.0 polish audit): Iyslander's read said "1 permanents". */
  const _n = (n, one, many) => n + " " + (n === 1 ? one : many);
  const read = String(d.hero.name||"Your hero").split(",")[0]+"'s read: "+_n(_atk.length, "attack", "attacks")+" avg "+_avg.toFixed(1)+" power, "+_ga+" go-again, "+_blue+" blue fuel"
    +(_arc?", "+_arc+" arcane":"")+(_perm?", "+_n(_perm, "permanent", "permanents"):"")+". "+(function(){
      const cnt = k => deck.filter(c=>hasKw(c,k)).length;
      const soulN = deck.filter(c=>/into your (?:hero'?s? )?soul/i.test(c.tx||"")).length;
      const m = [["boost",cnt("boost")],["clash",cnt("clash")],["soul",soulN],["rune",deck.filter(c=>/runechant/i.test(c.tx||"")).length],["arcane",_arc],["ally",deck.filter(c=>fxParse(c).perm==="ally").length]].sort((a,b)=>b[1]-a[1])[0];
      const T = {boost:"Line: boost everything — each banish digs the deck and chains go again.",
        clash:"Line: bank blues, clash with fat tops, cash wins into free tempo.",
        soul:"Line: land hits to charge the soul, then spend it to break through.",
        rune:"Line: stack runechants on non-attacks, pop them all on one clean swing.",
        arcane:"Line: amp first, spell second — arcane ignores the iron.",
        ally:"Line: crew up early — every ally is free damage each turn after."};
      return (m && m[1]>=4) ? T[m[0]] : "Line: chain go again into your heaviest hit; block with threes.";
    })()+(heroPow?" Hero power online — "+heroPow.label+".":"");
  const hasBoost = deck.some(c=>hasKw(c,"boost"));
  let startItem = null, startGrave = null;
  if(_si) startItem = {card:_si, kind:"item", spent:false, uid:_si.uid};
  /* FAI — "You may start the game with a Phoenix Flame in your graveyard."
     (v3.86)

     DASH'S SHAPE, ONE ZONE OVER, and the second pregame passive in the
     pool. His is an ITEM into the ARENA; this is a NAMED card into the
     GRAVEYARD, which is where his whole engine reads from — his ability
     returns a Phoenix Flame from there to hand, so without this he has to
     draw and spend one before the ability does anything at all.

     THE NAME IS READ OFF THE PRINTED LINE (v3.21's rule; `startOf`), not hardcoded:
     a second hero printing the same shape for a different card gets the
     right card, and this file names none.

     IT IS SPLICED OUT OF THE DECK. A card in the graveyard AND in the
     deck is `CARD-IN-TWO-ZONES`, which the invariant judge exists for —
     the same reason Dash's item is spliced. And it is TURN-STAMPED with
     0: `_gy` answers the whole "…put into a graveyard this turn" family,
     and a card that was there before turn 1 must not satisfy it. */
  if(_sgc) startGrave = Object.assign({}, _sgc, {_gy: 0});   /* taken from the list above, before the shuffle */
  return {b:Object.assign({deck,gear,hasBoost,read,startItem,startGrave,
    hp:heroRec.hp!=null?heroRec.hp:20, int:heroRec.int!=null?heroRec.int:4}, _ab), rng};
}

/* Equip a hero to a legal default loadout and build it. The two seats
   differ only in their arguments — there is deliberately no seat index
   here, and no branch for "the opponent". */
function buildSideDefault(h, d, db, rng, ctr){
  return buildSide(h, d, db, defaultBoard(h, d, db), rng, ctr);
}

/* THE LOADOUT AN AI SEAT WEARS (v5.35). The same legal default the
   self-play ladder equips, as a `boards[i]` entry for `buildMatch`. One
   body, because a board of `{}` is NOT a default: `buildSide` reads a
   missing `gearIdx` as EVERY printed piece, which is v2.41's eight-gear
   bug (Azalea in all eight pieces where the slot rules allow about five). */
function defaultBoard(h, d, db, old){
  const saSet = (h.code||"").slice(0,3) || null;
  const slots = gearSlots(d.gear.map(e => resolveEntry(db, e, saSet)));
  return {gearIdx: defaultPicks(slots, old)};
}

/* A SAVED OR SENT BOARD, MADE LEGAL (v7.32; tester report J7, "we may have lost the ability to side board"). play.html wore the
   default board for the person at every table; it now wears the one the player chose (the sideboard screen, `ui/loadout.js`), kept
   per hero in the page's storage — the classic board's own key — so it may be stale (a deck list re-pinned) or hand-edited. This
   is the one body that turns any such object into a legal board for THIS deck, never trusting it:
     gear  every index replayed through `applyPick` in order (the printed slot rules: four armour, two hands, a quiver only under a
           bow), so an index the deck does not hold, a repeat or an illegal pair cannot survive;
     cuts  whole copies of a deck entry this list holds, never more than it prints, and never below the 40-card floor;
     start the card the hero may start the game with (`startOf`), kept only when it is a choice: not what an untouched board starts with.
   No board (null) is the default board. */
const DECK_FLOOR = 40;
function boardFor(h, d, db, b){
  const saSet = (h.code||"").slice(0,3) || null;
  const list = gearSlots(d.gear.map(e => resolveEntry(db, e, saSet)));
  if(!b || typeof b !== "object" || !Array.isArray(b.gearIdx)) return {gearIdx: defaultPicks(list), cuts: {}};
  /* QUIVERS LAST: engine/lobby.js sorts a sent board's indices, and a quiver listed before its bow would be refused (Azalea's
     Crow's Nest sits before Death Dealer in her list) */
  const ids = b.gearIdx.map(Number).filter(i => Number.isInteger(i) && list.some(y => y.i === i));
  const isQ = i => list.find(y => y.i === i).s.z === "qvr";
  let sel = [];
  for(const i of ids.filter(i => !isQ(i)).concat(ids.filter(isQ))) if(sel.indexOf(i) < 0) sel = applyPick(list, sel, i);
  let size = d.deck.reduce((a, e) => a + e.q, 0);
  const cuts = {}, raw = b.cuts && typeof b.cuts === "object" ? b.cuts : {};
  Object.keys(raw).filter(k => /^\d+$/.test(k) && d.deck[+k]).sort((x, y) => x - y).forEach(k => {
    const take = Math.min(d.deck[+k].q, Math.max(0, Math.floor(Number(raw[k]) || 0)), size - DECK_FLOOR);
    if(take > 0){ cuts[k] = take; size -= take; }
  });
  /* in the order applied (quivers last), so the result replays to itself */
  const st = b.start === undefined ? null : startOf(h, d, db, {cuts, start: b.start});
  return {gearIdx: sel, cuts, ...(st && st.ei === b.start && st.all[0] !== b.start ? {start: b.start} : {})};
}

/* A CUT LIST BY NAME (M12): the recommended boards (`data/boards.js`, generated by tools/boards.js) name the copies they cut as
   [name, pitch, copies] (pitch null, or a list entry with no printed variant (`p` 0), matches by name) — an entry index would rot on a re-pin — and this turns them into `boardFor`'s `cuts` for THIS list. A
   name the list does not hold is dropped, never guessed; `boardFor` still caps copies and the 40-card floor. */
function namedCuts(d, cut){
  const out = {};
  (Array.isArray(cut) ? cut : []).forEach(x => {
    if(!Array.isArray(x)) return;
    const i = d.deck.findIndex(e => e.name === x[0] && (x[1] == null || !e.p || e.p === x[1]));
    if(i >= 0) out[i] = (out[i] || 0) + Math.max(0, Math.floor(Number(x[2]) || 0));
  });
  return out;
}

/* GEAR BY NAME (v9.05): the pieces a recommended board wears in place of the default ones, as `gearIdx`. Each name goes on over
   the default board through `applyPick`, so it evicts what the slot rules say it does. A name the list does not hold is dropped. */
function namedGear(h, d, db, names){
  const list = gearSlots(d.gear.map(e => resolveEntry(db, e, (h.code || "").slice(0, 3) || null)));
  let sel = defaultPicks(list);
  (Array.isArray(names) ? names : []).forEach(n => {
    const x = list.find(y => y.c && y.c.name === n && sel.indexOf(y.i) < 0);
    if(x) sel = applyPick(list, sel, x.i);
  });
  return sel;
}

/* ---- BOTH SEATS, FROM A SPEC AND A SEED (Phase 2) ---------------------

   The lobby agrees on four small values — two hero keys, two loadouts, a
   seating call and the table code. This is what turns them into two real
   hero decks, and the property that matters is that it does so
   IDENTICALLY ON BOTH PHONES. Nothing about a card crosses the wire: each
   peer runs this over its own card database and arrives at the same
   state, which is rng.js's own stated goal ("both peers derive the same
   seed from the same room code without exchanging it") applied to the
   whole opening rather than to one shuffle.

   Three things make it deterministic, and each is a real way to break it:

   1. THE STREAM IS SEAT-SPECIFIC. One stream for both seats deals seat 1
      the continuation of seat 0's shuffle — reproducible, but it means a
      change to seat 0's cuts silently reshuffles seat 1's deck.
   2. THE UID COUNTER IS SHARED AND THREADED IN SEAT ORDER, so no card in
      the match repeats a uid. `invariants.js` reports a repeat as
      CARD-IN-TWO-ZONES, which is how the runechant collision was caught
      in live play — the same hazard, one layer up.
   3. THE SEATS ARE BUILT IN INDEX ORDER, always. `map` over [0,1] rather
      than over anything derived from who is hosting: a build order that
      depends on the local seat produces two different games from one
      spec, and it would only show up as a hash mismatch on turn one.

   It has no idea which seat this client occupies, and it must not: that
   is `buildSide`'s contract kept one level up. */
const buildSeed = (code, i) => String(code == null ? 0 : code) + ":build:" + i;

/* ---- THE PUNCHING BAG -------------------------------------------------
   A SEAT THE DUMMY FILLS IS ALWAYS VANILLA (ruling, user, 2026-08-16).
   Seat 1 is either a person, who picks their own hero, or the dummy —
   and the dummy is a pile of Generic attack actions with no rules text,
   there for seat 0 to practise against. There is no third thing, and in
   particular there is no hero the dummy "plays as": that choice existed,
   was never load-bearing, and every branch it created had to be carried
   by the trainer, the loadout, the pregame and the table.

   THE DECK LIST IS DATA AND IS PASSED IN, exactly as `buildSide` takes
   `d` rather than looking it up. It lives in data/site.js
   beside the hero decks; hardcoding thirty card names in the engine
   would make the pool two things instead of one, and a drill could then
   only check the copy it was told about.

   `hp` and `int` are the caller's too. They are the trainer's tuning,
   not a rule — 42 life is a training prop's number, and the engine has
   no opinion about how long a practice session should last.

   EVERY PASSIVE IS WRITTEN OUT AS FALSE rather than defaulted, which is
   the discipline `DUMMY_BUILD` has held since v2.41: a passive added to
   `buildSide` and forgotten here reads `undefined` at the call site
   instead of quietly reading as false on a real hero's turn. The drill
   over `PASSIVES` holds this build to the same list. */
function buildVanilla(list, gearNames, db, rng, ctr, o){
  o = o || {};
  const gear = (gearNames || []).map(nm => Object.assign(
    resolveEntry(db, {name: nm, p: 0, code: null, q: 1}), {uid: ++ctr.n, used: false}));
  const flat = (list || []).reduce((acc, e) => {
    const [nm, p, q] = e;
    for(let i = 0; i < (q || 1); i++)
      acc.push(resolveEntry(db, {name: nm, p, code: null, q: 1}));
    return acc;
  }, []).filter(c => c.resolved);
  const sh = RNG.shuffle(rng, flat);
  const b = {
    deck: sh.arr.map(c => Object.assign(c, {uid: ++ctr.n})),   /* numbered after the shuffle, as buildSide */ gear, hasBoost: false, read: "", heroPow: null, HPOW: null,
    HZOOM: null, heroRec: {},
    hp: o.hp != null ? o.hp : 42,
    int: o.int != null ? o.int : 4,
    _dummy: true
  };
  /* EVERY PASSIVE IS WRITTEN OUT IN ITS DECLARED TYPE (v2.41's rule), so
     a passive added to `buildSide` and forgotten here reads `undefined`
     at the call site instead of silently reading as false on a real
     hero's turn. `object` joined the list at v3.84 and answers `null`,
     for the same reason `string` answers "" — the empty value of the
     type, never a boolean standing in for it. */
  for(const p of PASSIVES)
    b[p] = PASSIVE_TYPE[p] === "number" ? 0
         : PASSIVE_TYPE[p] === "string" ? ""
         : PASSIVE_TYPE[p] === "object" ? null : false;
  return {b, rng: sh.rng};
}

/* `spec` is the lobby's matchSpec; `o` supplies the data the engine has
   no opinion about — the hero entries, the parsed decks and the card
   database, all passed in for the same reason `buildSide` takes `d` as a
   parameter rather than looking it up.

   A seat whose hero key is `null` is the DUMMY, and is built vanilla off
   `o.vanilla` ({deck, gear, hp, int}). Its stream, its place in the uid
   threading and its build order are identical to a hero's — the seat is
   filled differently, it is not a different KIND of seat, which is what
   keeps `judge.reduce` unable to tell them apart. */
/* THE OWNER-PRIVATE SHUFFLE STREAM (M13 S3c, v7.80). A seat with its own deck seed also shuffles its deck MID-GAME
   with its own stream (`side.shuf`), never the joint `g.rng`: with the joint stream the foe could compute the
   permutation and follow every slot it knew (a revealed top, a known bottom) through the shuffle. The foe's view holds
   `view.RNG_HIDDEN` there, and its copy only forgets the order (every slot already a placeholder). The stream is
   revealed with the deck seed at the game's end (S4), so the audit replays it exactly. Without a private seed the
   joint stream shuffles, as before. A seat's OWN copy of a private table (`seeds: [mine, null]`, lobby.js `matchSpec`)
   holds the foe's stream as hidden, exactly as the foe's view of the full game shows it. */
function withShuf(b, seed, stranger){
  if(seed != null && seed !== false) b.shuf = RNG.make(RNG.seedFrom(String(seed) + ":shuffle"));
  else if(stranger) b.shuf = {seed: 0, s: 0, n: 0, hidden: true};   /* view.js's RNG_HIDDEN: the foe's private stream, unknown here */
  return b;
}

/* THE TABLE'S LIFE (B6a, engine/house.js): what seat i starts at when its hero prints `printed`. The one place that lays the rule, asked by the deal
   below (both phones, their replay and the server's) and by the screen that says it before the game. */
const lifeAt = (rules, i, printed) => ((rules && rules.life) || printed) + (rules && rules.head && rules.headTo === i ? rules.head : 0);

function buildMatch(spec, o){
  o = o || {};
  const ctr = {n: o.ctr0 || 0};
  const builds = [0, 1].map(i => {
    const key = spec.heroes[i];
    /* PRIVATE DECK SEEDS (M13 S3, v7.76): `spec.seeds[i]`, when given, is
       seat i's OWN seed — it shuffles that seat's deck and nothing else,
       and the foe never needs it to play (only to audit, at the reveal).
       Without it the table seed deals both, as before. */
    const own = spec.seeds && spec.seeds[i] != null;
    const stranger = !!(spec.seeds && spec.seeds.some(x => x != null));
    const rng = RNG.make(RNG.seedFrom(own ? String(spec.seeds[i]) + ":deck" : buildSeed(spec.seed, i)));
    if(key == null){
      const v = o.vanilla;
      if(!v) throw new Error("buildMatch: seat " + i + " is the dummy and no vanilla pile was given");
      return withShuf(buildVanilla(v.deck, v.gear, o.db, rng, ctr, v).b, own && spec.seeds[i], !own && stranger);
    }
    const h = o.heroes[key], d = o.decks[key];
    if(!h) throw new Error("buildMatch: no hero entry for " + key);
    if(!d) throw new Error("buildMatch: no deck for " + key);
    /* a table without sideboards deals the default, whatever board a phone sent. EVERY OTHER BOARD IS MADE LEGAL HERE (v9.77): the other
       phone's comes off a wire, and until now only the page that sent it had checked it (eight pieces worn, or a deck cut under 40, was dealt).
       Both phones, their replay and the server's all deal through this line, so all of them deal the same legal board. */
    const sent = spec.boards[i] || {};
    const b = buildSide(h, d, o.db, spec.rules && spec.rules.boards === false ? defaultBoard(h, d, o.db) : Array.isArray(sent.gearIdx) ? boardFor(h, d, o.db, sent) : sent, rng, ctr).b;
    return withShuf(spec.rules ? {...b, hp: lifeAt(spec.rules, i, b.hp)} : b, own && spec.seeds[i], !own && stranger);
  });
  return {builds, first: spec.first, seed: spec.seed,
          heroKeys: spec.heroes.slice(),
          names: spec.heroes.map(k => k == null
            ? ((o.vanilla && o.vanilla.name) || "The Dummy")
            : ((o.heroes[k] && o.heroes[k].n) || k)),
          tokSeq: 0, uidHigh: ctr.n};
}

/* The passives a build is expected to answer for. A rules site reads
   these through `bAct` — the build of whoever is RESOLVING — never off a
   captured seat-0 build, which is the bug v2.41 fixed. Listed here so a
   drill can assert every build answers all of them: a passive added to
   `buildSide` and forgotten elsewhere then fails loudly instead of
   reading as a silent `false` on a real hero's turn. */
const PASSIVES = ["arsenalInstant","iceFrostbite","viseraiPassive","wateryGrave","lyathBoo",
                  "atkPowOffChain","mightOnFirst6Discard","weaponRefresh",
                  "earthOnFirstHeroDmg","lightningOnSecondNonAtk","energyOnOpt",
                  "chargedDefBuff","stealthMarkedBuff","becomeAgent","returnToBrood",
                  "daggerDrain","halveBase","auraDiscount",
                  "runeBanish","runeTraverse","firstAtkGaKw","endTraverse","soulNamedTrig",
                  /* THE TWO PREGAME PLACEMENTS (v3.86). `startItem` has
                     been a build field since Dash and was never in this
                     list, so the census SKIPPED it — a HERO_STATICS row
                     naming a build fact nothing verified, which is v3.21's
                     one-sided ledger in the other direction. Adding Fai's
                     `startGrave` is what made that visible. */
                  "startItem","startGrave"];

/* NOT EVERY PASSIVE IS A YES/NO. Most are — a hero either has Watery Grave
   or does not — but Kayo's clause 2 names its own MAGNITUDE ("get +1{p}"),
   and storing that as `true` would mean hardcoding the 1 somewhere else,
   which is inventing card text one level up. So the ledger records the
   TYPE each passive answers in, and a drill holds every build to it: a
   hero that answers `undefined` still fails, which is the property the
   original boolean check was actually protecting. */
const PASSIVE_TYPE = {
  arsenalInstant: "boolean", iceFrostbite: "boolean", viseraiPassive: "boolean",
  wateryGrave: "boolean", lyathBoo: "boolean", mightOnFirst6Discard: "boolean",
  energyOnOpt: "boolean",
  weaponRefresh: "boolean", atkPowOffChain: "number",
  /* A NUMBER for Kayo's reason: Boltyn's clause names its own magnitude
     ("+1{p}"), and storing `true` would hardcode the 1 in `effects.js`. */
  chargedDefBuff: "number", stealthMarkedBuff: "number",
  /* A STRING for Briar's reason (v3.21): the printed line NAMES the class
     ("Agent of CHAOS"), so the passive carries that word and `effects.js`
     names nothing. `returnToBrood` is a plain flag — the Agent's line
     names no set at all, it just goes home. */
  becomeAgent: "string", returnToBrood: "boolean", daggerDrain: "number",
  halveBase: "boolean",
  /* AN OBJECT, because the printed line names BOTH a card and an amount
     — "your first SPECTRAL SHIELD attack costs {r} less". Two passives
     would be two readings of one sentence. */
  auraDiscount: "object",
  /* THE DOUBLE-FACED HERO (v6.44): two printed numbers, a printed keyword
     and a printed token name. */
  runeBanish: "number", runeTraverse: "number", firstAtkGaKw: "string", endTraverse: "string",
  /* Prism (v6.47): the named word and the payload's ops, or null. */
  soulNamedTrig: "object",
  /* A STRING, and deliberately (v3.21). Briar's two clauses each NAME the
     token they create, so the passive carries that name and the mint site
     names nothing. A boolean here would move "Embodiment of Earth" into
     `effects.js`, which is inventing card text one level up — the same
     reason `atkPowOffChain` is a number rather than a flag. Widening the
     ledger's allowed types was a deliberate edit to `build.test.js`. */
  earthOnFirstHeroDmg: "string", lightningOnSecondNonAtk: "string",
  /* AN OBJECT each: the pregame placements are a CARD (or a board entry),
     which is the thing the printed line names. Dash's goes to the arena,
     Fai's to the graveyard. */
  startItem: "object", startGrave: "object"
};

return {ARMOR_Z, HAND_Z, gearSlots, applyPick, defaultPicks, equipPiece, boardPow,
  buildSide, buildSideDefault,
  halveCard,
        buildSeed, buildMatch, lifeAt, buildVanilla, defaultBoard, boardFor, startOf, namedCuts, namedGear, DECK_FLOOR, heroAbilityLine, heroAbilities, facesOf, flipBackOf, isBackImg,
        agentsOf, PASSIVES, PASSIVE_TYPE};
});
