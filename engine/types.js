/* ============================================================
   Dawnblade engine — types.js (Phase 1)

   WHAT A CARD *IS*, READ OFF ITS PRINTED TYPE LINE.

   The pool prints 138 distinct type lines across 405 cards. They look
   irregular and are not: every one of them is

       [classes and talents] <TYPE>… [ - <SUBTYPE>… ]

   and the rules that matter — where a card may be played from, in which
   window, what it costs, and where it goes afterwards — fall out of the
   TYPE, not out of the card's text. That is the whole point of this
   module: it is the half of Flesh and Blood that needs no text box.

   ---- WHY IT IS ITS OWN FILE -------------------------------------------

   The trainer asks type questions with a scatter of ad-hoc regexes —
   `isAttack`, `isAR`, `isDR`, `isInstantT`, `slotOf`, `isWeapon` — each
   reading the same printed string a slightly different way. That is
   survivable while the questions are few and it is exactly how a card
   ends up legal in one place and illegal in another. `rxAllowed` exists
   because FIVE hand-rolled copies of "may this be played here" had
   drifted apart, and the drift showed up as a card that looked playable
   and did nothing when tapped.

   So the line is parsed ONCE, into a structure, and every question is
   asked of that.

   ---- THREE THINGS THE POOL PRINTS THAT A NAIVE READER GETS WRONG -------

   1. **A card can have TWO types.** `Assassin / Warrior Action Defense
      Reaction - Trap` (Den of the Spider, Lair of the Spider) is an
      Action *and* a Defense Reaction — playable in the action phase for
      an action point, or in the defence window for none. A reader that
      matches one type and stops refuses the card half the time.

   2. **`Block` is a type, and it has no play.** Four cards — Test of
      Might, Test of Strength, On the Horizon, Crash and Bash. They print
      no cost, print 4 defence, and every one of them reads "When this
      defends, …". They may be pitched or declared as defenders. Treating
      them as ordinary non-attack actions makes them free 0-cost plays
      that do nothing.

   3. **`Reaction` contains the substring `action`.** Any type scan that
      is not word-boundary-anchored and longest-first reads `Warrior
      Attack Reaction` as an Action.

   ---- AND ONE THAT LOOKS LIKE A RULE AND IS NOT ------------------------

   **A null cost does NOT mean unplayable.** Equipment, Weapons and
   Blocks print no cost, so it is tempting to make "no printed cost" the
   test for "cannot be played". Two real cards break it: `Ice Eternal`
   (Elemental Wizard Action) and `Night's Embrace` (Assassin Attack
   Reaction) both carry `cost: null` in the database because their cost
   is X or simply absent from the record. Refusing them would kill two
   playable cards to save writing down a type list.

   Playability is decided by TYPE. Always.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnTypes = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* The CR card types the pool prints. Ordered LONGEST-FIRST because the
   scan is greedy and "Reaction" contains "action": matching `\bAction\b`
   before `\bAttack Reaction\b` turns every reaction into an action. */
/* WHAT A CARD IS (CR 1.2.1, 1.2.2, 1.2.2a, 1.2.2b, 1.2.2e, 1.2.2f, 1.3.1, 1.3.2, 1.3.2a, 1.3.2b, 1.3.2c, 1.3.2d): an object whose identities are its name, traits,
   types and subtypes (CR 1.2.2c: "except for the subtype attack" — an attack-card is "an attack" only on the stack or
   the chain, CR 1.2.2d, 1.4.2, 1.4.2a, which is judge's `pend`, not this reader). Its category follows its type: Hero a
   hero-card, Token a token-card (never in the card-pool), CR 1.3.2c's list a deck-card, the rest arena-cards
   (test/cr1.test.js checks every deck against it). */
/* THE TYPE KEYWORDS (P5e2): read off the type box (the structured array first), after the supertypes and before the
   long dash; a card has zero or more. Demi-Hero is a type (the six Agents), so it is scanned before Hero, which it
   contains. No pool card prints Companion or Mentor. Driven in test/cr2b.test.js.
   CR 2.15.1 (verbatim): "Types are a collection of type keywords. The types of a card determine whether the card is a
      hero-, token-, deck-, or arena-card, and how a deck-card may be played."
   CR 2.15.2 (verbatim): "An object can have zero or more types."
   CR 2.15.3 (verbatim): "The type of a card is determined by its type box. The type is printed after the card's
      supertypes, and before a long dash and subtypes (if any)."
   CR 2.15.6 (verbatim): "Types are functional keywords and add additional rules to an object."
   CR 2.15.6a (verbatim): "The type keywords are Action, Attack Reaction, Block, Companion, Defense Reaction,
      Demi-Hero, Equipment, Hero, Instant, Macro, Mentor, Resource, Token, and Weapon." */
const CARD_TYPES = [
  "Attack Reaction", "Defense Reaction",
  "Action", "Instant", "Equipment", "Weapon", "Block",
  "Demi-Hero", "Hero", "Token", "Resource", "Macro"
];

/* Subtypes that change what a card DOES rather than what it is. The
   three permanent ones are the reason this module exists at all: an
   Aura, an Item and an Ally do not go to a graveyard when they resolve,
   they go to the arena, and nothing in the trainer's type helpers can
   say so. */
/* "Figment" (v6.47, CR 8.2.16 Figment; CR 8.2.16a, 8.2.16b): "When a figment resolves as a layer on the stack, it enters
   the arena. When a figment enters the arena, it becomes a permanent, except when it is added
   as a defending card to a chain link." */
/* THE SUBTYPE KEYWORDS (P5e2): read after the long dash, zero or more. The functional ones the pool prints are each
   read: (1H) and (2H) as `hands`, Off-Hand and Quiver as `slot`, Arrow, Attack and the permanents below; Ash is
   printed by one token no card makes. A non-functional one (Dagger, Sword, Trap and the rest) adds no rule: it is a
   word other cards name. Driven in test/cr2b.test.js.
   CR 2.10.1 (verbatim): "Subtypes are a collection of subtype keywords. The functional subtypes of a card determine
      what additional rules apply to the card."
   CR 2.10.2 (verbatim): "An object can have zero or more subtypes."
   CR 2.10.3 (verbatim): "The subtypes of a card are determined by its type box. Subtypes (if any) are printed after a
      long dash after the card's type."
   CR 2.10.6 (verbatim): "Subtypes are either functional or non-functional keywords. Functional subtypes add
      additional rules to an object. Non-functional subtypes do not add additional rules to an object."
   CR 2.10.6a (verbatim): "The functional subtype keywords are (1H), (2H), Affliction, Ally, Arrow, Ash, Attack, Aura,
      Construct, Figment, Invocation, Item, Landmark, Off-Hand, and Quiver."
   CR 2.10.6b (verbatim): "The non-functional subtypes keywords are Angel, Arms, Axe, Base, Book, Bow, Brush, Cannon,
      Chest, Chi, Claw, Club, Cog, Dagger, Demon, Dragon, Evo, Fiddle, Flail, Gem, Gun, Hammer, Head, Legs, Log, Lute,
      Mercenary, Orb, Pistol, Pit-Fighter, Polearm, Rock, Scepter, Scroll, Scythe, Shuriken, Song, Staff, Sword, Trap,
      Wrench, Young, and Zombie." */
/* THE KEYWORD KINDS (P5g1): a type box is read as type and subtype keywords off the structured array, and a
   non-functional subtype such as Trap adds no rule (the same card without it plays in the same windows). Driven in
   test/cr8a.test.js.
   CR 8.0.1 (verbatim): "A keyword is a reserved term or phrase that serves as a descriptive element for rules and/or
      effects to reference or has some rules meaning."
   CR 8.0.2 (verbatim): "A type keyword is a keyword used by a card's text box to describe the type of an object."
   CR 8.0.3 (verbatim): "A subtype keyword is a keyword used by a card's text box to describe the subtype of an
      object."
   CR 8.2.7 prints its keyword with no rules text of its own. */
const PERMANENT_SUBTYPES = ["Aura", "Item", "Ally", "Landmark", "Figment"];
const SUBTYPES = ["Attack", "Arrow", "Trap"].concat(PERMANENT_SUBTYPES);

/* Equipment slots, as the type line spells them, mapped to the zone
   names game.js's `slotOf` already uses so the two cannot disagree. */
const SLOT_WORDS = {
  "head": "head", "chest": "chest", "arms": "arms", "legs": "legs",
  "off-hand": "off", "offhand": "off", "quiver": "qvr"
};

const clean = s => String(s == null ? "" : s).replace(/\s+/g, " ").trim();

/* A DOUBLE-FACED CARD'S TYPE LINE CARRIES BOTH FACES — "Runeblade Action
   // Earth Instant". You play the FRONT face; the back is reachable only
   by melding. Reading the whole line called `Arcane Seeds // Life` and
   `Burn Up // Shock` instants, which would have handed two real action
   cards a free action point (v2.39). Every type question is asked of the
   front face, here and in parser.js. */
const frontFace = line => clean(line).split("//")[0];

/* ---- the parse --------------------------------------------------------
   Returns a structure, never a boolean. Callers ask it questions.

   THE STRUCTURED ARRAY WINS. `card.ty` is the database's own `types`
   field — a clean list like ["Assassin","Warrior","Defense Reaction",
   "Trap"] — and `card.tt` is `type_text`, a string for humans to read.
   They disagree on 5 of 4,862 database records, and reading the string
   got a live rule wrong:

     Den of the Spider  tt: "Assassin / Warrior Action Defense Reaction - Trap"
                        ty: ["Assassin","Warrior","Defense Reaction","Trap"]

   A REACTION CANNOT BE AN ACTION. The stray word in the printed line
   made a defence reaction playable in the action phase for an action
   point — sev-3 "illegal play allowed", and invisible to every
   card-level tool because the card's TEXT was read perfectly. The class
   words ("Assassin / Warrior") say who may DECK the card, not what it is.

   Parsing `tt` is kept only as the fallback for a record with no `ty`:
   a warm cache from before DATA_VER sage-v11, or a hand-built fixture. */
/* MEMO (speed, decision-identical): the parse reads only a card's `tt` and `ty`, so it is
   cached per card object and re-used while both are the same values. Sharp's rollouts ask
   the same few hundred card objects the same question thousands of times. */
const TYPE_MEMO = typeof WeakMap === "function" ? new WeakMap() : null;
function cardType(c){
  if(TYPE_MEMO && c && typeof c === "object"){
    const m = TYPE_MEMO.get(c);
    if(m && m.tt === c.tt && m.ty === c.ty && m.tyN === (Array.isArray(c.ty) ? c.ty.length : -1)) return m.res;
    const res = cardTypeRaw(c);
    TYPE_MEMO.set(c, {tt: c.tt, ty: c.ty, tyN: Array.isArray(c.ty) ? c.ty.length : -1, res});
    return res;
  }
  return cardTypeRaw(c);
}
function cardTypeRaw(c){
  const obj  = typeof c === "object" && c ? c : null;
  const raw  = typeof c === "string" ? c : (obj && obj.tt) || "";
  const line = frontFace(raw);
  const dash = line.split(/\s+[-—]\s+/);
  const left = dash[0] || "";
  const right = dash.slice(1).join(" ");

  /* A DOUBLE-FACED CARD FLATTENS ITS FACES IN THE ARRAY, and that is the
     one place the display string knows more than the structured field:

       Arcane Seeds // Life   tt ["Runeblade Action" // "Earth Instant"]
                              ty ["Runeblade","Action","Earth","Instant"]

     Only the string keeps the "//" boundary. You play the FRONT face —
     the back is reachable only by melding — so reading the flat array
     would call two real action cards instants and hand each of them a
     free action point (the v2.39 bug, exactly). Eleven DFCs are in the
     database and two are in the pool. For those, parse the front face. */
  const dfc = raw.indexOf("//") >= 0;
  const arr = (!dfc && obj && Array.isArray(obj.ty) && obj.ty.length) ? obj.ty.map(String) : null;

  const has  = w => arr.some(a => a.toLowerCase() === w.toLowerCase());
  const hasS = w => new RegExp("\\b" + w.replace(/[-\s]/g, "[-\\s]") + "\\b", "i");

  /* TYPES and SUBTYPES. From the array when there is one; otherwise
     greedily and longest-first off the display string, which is what
     makes "Reaction" stop being read as "Action". */
  const types = [], subtypes = [];
  let scan = left;
  for(const t of CARD_TYPES){
    if(arr ? has(t) : hasS(t).test(scan)){ types.push(t); if(!arr) scan = scan.replace(hasS(t), " "); }
  }
  for(const s of SUBTYPES) if(arr ? has(s) : hasS(s).test(right)) subtypes.push(s);

  /* SLOT, SHAPE and HANDS. The array carries all three as plain entries
     ("Warrior","Weapon","Sword","2H"); the string carries them after the
     dash. Hands come from the 1H/2H marker either way — NOT from a shape
     list, which varies by set and would mis-slot the first new shape a
     future set prints. */
  let slot = null;
  if(arr){
    for(const k of Object.keys(SLOT_WORDS)) if(has(k)){ slot = SLOT_WORDS[k]; break; }
  } else {
    const key = clean(right).toLowerCase().replace(/\s*\(.*$/, "");
    if(SLOT_WORDS[key]) slot = SLOT_WORDS[key];
  }

  const hm = arr ? (arr.find(a => /^\dH$/i.test(a)) || "").match(/(\d)/)
                 : right.match(/\((\d)H\)/i);
  let hands = hm ? +hm[1] : 0;
  if(types.indexOf("Weapon") >= 0 && !hm) hands = 1;   /* an unmarked weapon is one-handed */
  if(slot === "off") hands = 1;
  if(slot === "qvr") hands = 0;
  if(types.indexOf("Weapon") >= 0 && !slot) slot = hands === 2 ? "2h" : "1h";

  /* CLASSES AND TALENTS — whatever is left once every word the rules use
     has been accounted for. "Assassin / Warrior" says who may DECK the
     card and how other cards refer to it; it says nothing about what the
     card IS, which is the mistake that started this. */
  /* THE SUPERTYPES STAND BEFORE THE TYPE (P5e2), zero or more. `classes` keeps the word Generic because card text can
     name it, but Generic is no supertype: the card-pool check gives it none (test/cr1.test.js). Driven in
     test/cr2b.test.js.
     CR 2.11.2 (verbatim): "An object can have zero or more supertypes."
     CR 2.11.3 (verbatim): "The supertypes of a card are determined by its type box. Supertypes are printed before the
        card's type (if any)."
     CR 2.14.1a (verbatim): "If the SUPERTYPES of a type box is "Generic," the card has no supertypes." */
  const known = new Set(CARD_TYPES.concat(SUBTYPES, Object.keys(SLOT_WORDS)).map(x => x.toLowerCase()));
  const isMeta = w => known.has(String(w).toLowerCase()) || /^\dH$/i.test(w);

  /* The weapon SHAPE and the hero CLASS are both plain words in the array
     ("Warrior","Weapon","Sword","2H") and nothing in the array tells them
     apart. The display string does: the shape is printed after the dash,
     the classes before it. So the shape is read off the string in both
     paths and the matching array entry is then excluded from the classes.
     No shape LIST is involved, which is what stops the first new shape a
     future set prints from being filed as a hero class. */
  const shapeWord = types.indexOf("Weapon") >= 0
    ? (clean(right.replace(/\(.*$/, "")) || null)
    : null;
  const isShape = w => shapeWord != null && String(w).toLowerCase() === shapeWord.toLowerCase();

  const classGroups = clean(left).split("/").map(x => clean(x)).filter(Boolean)
    .map(x => x.split(" ").filter(w => w && !isMeta(w) && !isShape(w)));
  const classes = arr
    ? arr.filter(a => !isMeta(a) && !isShape(a))
    : [...new Set([].concat(...classGroups))];

  return {line, classes, classGroups, types, subtypes, slot, shape: shapeWord, hands};
}

/* ---- the questions ----------------------------------------------------
   Every one of these takes a card or a parsed type, so a caller never has
   to remember which. */
const T = x => (x && x.types) ? x : cardType(x);
const hasType    = (c, t) => T(c).types.indexOf(t) >= 0;
const hasSubtype = (c, s) => T(c).subtypes.indexOf(s) >= 0;

const isAction   = c => hasType(c, "Action");
const isInstant  = c => hasType(c, "Instant");
const isAR       = c => hasType(c, "Attack Reaction");
const isDR       = c => hasType(c, "Defense Reaction");
const isEquipment= c => hasType(c, "Equipment");
const isWeaponType = c => hasType(c, "Weapon");
const isBlock    = c => hasType(c, "Block");
const isAttack   = c => hasSubtype(c, "Attack");
const isPermanent= c => T(c).subtypes.some(s => PERMANENT_SUBTYPES.indexOf(s) >= 0);
const isAllyCard   = c => hasSubtype(c, "Ally");
const isAura     = c => hasSubtype(c, "Aura");
const isItem     = c => hasSubtype(c, "Item");

/* ---- what a card can DO ----------------------------------------------
   THE THREE THINGS THAT ARE TRUE OF EVERY CARD IN HAND, whatever it is:

     it can be PITCHED for its printed pitch value (CR: a card played as
       a resource) — every card in the pool prints one;
     it can be DECLARED AS A DEFENDER if it prints defence and is not a
       defence reaction (CR 7.3.2, CR 8.1.3a);
     it can be DISCARDED.

   Everything below is about the fourth thing — being PLAYED — which is
   the only one that depends on what the card is. */

/* Equipment is EQUIPPED, not played: it starts in the gear zone and
   never leaves it. A Weapon is equipped too, and ACTIVATED from there. A
   Block has no play at all — it may only be pitched or defended with.
   Everything else has a play. */
/* THE TYPES WITH NO PLAY (P5g1): equipment and weapons are equipped, a hero starts in its zone, a token is made, and
   a resource or block card is only pitched (or, a block, declared). Driven in test/cr8a.test.js.
   CR 8.1.4 (verbatim): "An equipment card (without any other types) is an arena-card."
   CR 8.1.5 (verbatim): "A hero card is a hero-card."
   CR 8.1.7 (verbatim): "A resource card is a deck-card."
   CR 8.1.7a (verbatim): "A resource card cannot be played."
   CR 8.1.8 (verbatim): "A token card is a token-card."
   CR 8.1.9 (verbatim): "A weapon card is an arena-card."
   CR 8.1.12 (verbatim): "A block card is a deck-card."
   CR 8.1.12a (verbatim): "A block card cannot be played." */
const NO_PLAY = ["Equipment", "Weapon", "Block", "Hero", "Token"];
const isPlayable = c => {
  const t = T(c);
  if(!t.types.length) return false;
  if(t.types.every(x => NO_PLAY.indexOf(x) >= 0)) return false;
  /* AND A TYPE WITH NO PLAY *WINDOW* HAS NO PLAY EITHER, whatever else
     it is. `Inner Chi` is a `Mystic Resource - Chi`: no printed cost, no
     rules text, a pitch value of 3, and no entry in `playWindows` — the
     only thing a player can do with it is pitch it. It reported playable
     here while `playWindows` returned [], so it was refused two steps
     later with "cannot be played in the action phase", which reads like
     a timing problem rather than what it is.

     Deciding this from the window table instead of lengthening NO_PLAY is
     what stops the two from disagreeing — a type added to one list and
     forgotten in the other is precisely the drift this module exists to
     end, and it is how `rxAllowed`'s five hand-rolled copies got out of
     step with each other. */
  return playWindows(t).length > 0;
};

/* Why a type has no play, in words a player can act on. Returning the
   reason rather than a bare false is what stops a dead tap: the UI can
   say "equipment is worn, not played" instead of silently doing nothing. */
function noPlayReason(c){
  const t = T(c);
  if(isPlayable(t)) return null;
  if(t.types.includes("Weapon")) return "a weapon is equipped and activated, not played";
  if(t.types.includes("Equipment")) return "equipment is worn, not played";
  if(t.types.includes("Block")) return "a block card can only be pitched or declared as a defender";
  if(!t.types.length) return "no printed card type";
  /* No play window at all — a Resource card is the pool's one example. */
  if(!playWindows(t).length) return "a " + t.types[0].toLowerCase() + " card can only be pitched";
  return t.types[0] + " cards are not played from hand";
}

/* WHICH WINDOWS THIS CARD MAY BE PLAYED IN, as priority.js names them.
   A card with TWO types gets BOTH windows, which is the whole reason
   this returns a list — Den of the Spider is an `Action Defense
   Reaction` and is legal in the action phase AND in the defence window. */
function playWindows(c){
  const t = T(c);
  const w = [];
  if(t.types.includes("Action")) w.push("action");
  if(t.types.includes("Instant")) w.push("instant");
  if(t.types.includes("Attack Reaction")) w.push("attack-reaction");
  if(t.types.includes("Defense Reaction")) w.push("defense-reaction");
  return w;
}

/* CR 8.1.1 / 8.1.6 — an ACTION card costs an action point to play; an
   instant and a reaction do not. A dual-typed card costs one only when
   it is being played AS an action, which is why the window is an
   argument rather than a property of the card. */
function typeCostsAP(c, window){
  const t = T(c);
  if(window && window !== "action") return false;
  if(t.types.includes("Action")) return true;
  /* an equipment ability carrying "Instant - …" is marked by the builder */
  return false;
}

/* WHERE IT GOES WHEN IT RESOLVES.

     an ATTACK goes onto the combat chain and is filed at the close step
     an AURA / ITEM / ALLY stays on the board as a permanent
     everything else goes to its controller's graveyard

   Getting this wrong is not subtle: a permanent that resolves to the
   graveyard is a card the player paid for and never receives. */
/* CR 1.3.3: a deck-card "become[s a] permanent ... when [it is] put into the arena (but not the combat chain)" with a
   permanent subtype; CR 1.3.3b: it enters untapped. CR 1.3.3 also names Affliction, Ash, Construct, Invocation and
   Landmark; the pool prints none but Ash, a token no card makes (`attack-forms-the-pool-lacks`). */
/* WHERE A RESOLVING CARD GOES (P5g1): an attack to the chain, a permanent to the arena, anything else is cleared to
   the graveyard. A card added as a defender is filed by the chain's close, never here, so it does not become a
   permanent. Driven in test/cr8a.test.js.
   CR 8.1.2b (verbatim): "When an attack reaction card resolves as a layer on the stack, it is cleared."
   CR 8.2.3a (verbatim): "An attack card is considered an attack when on the stack or when it is on the combat chain
      as an attacking card."
   CR 8.2.4a (verbatim): "When an aura resolves as a layer on the stack, it enters the arena."
   CR 8.2.4b (verbatim): "When an aura enters the arena, it becomes a permanent, except when it is added as a
      defending card to a chain link."
   CR 8.2.5a (verbatim): "When an item resolves as a layer on the stack, it enters the arena."
   CR 8.2.5b (verbatim): "When an item enters the arena, it becomes a permanent, except when it is added as a
      defending card to a chain link." */
function destination(c){
  const t = T(c);
  if(isAttack(t)) return "chain";
  if(isPermanent(t)) return "arena";
  return "grave";
}

/* The board entry kind, for a permanent. game.js's ally helpers key off
   `kind === "ally"`, so the names have to agree. */
function permanentKind(c){
  const t = T(c);
  if(isAllyCard(t)) return "ally";
  if(isAura(t)) return "aura";
  if(isItem(t)) return "item";
  if(hasSubtype(t, "Figment")) return "figment";
  return "permanent";
}

return {CARD_TYPES, SUBTYPES, PERMANENT_SUBTYPES, SLOT_WORDS, NO_PLAY,
        cardType, frontFace, hasType, hasSubtype,
        isAction, isInstant, isAR, isDR, isEquipment, isWeaponType, isBlock,
        isAttack, isPermanent, isAllyCard, isAura, isItem,
        isPlayable, noPlayReason, playWindows, typeCostsAP, destination, permanentKind};
});
