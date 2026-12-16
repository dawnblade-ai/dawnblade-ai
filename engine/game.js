/* ============================================================
   Dawnblade engine — game.js (Phase 1 extraction)
   Pure game-state helpers extracted verbatim from index.html:
   deck parsing, equipment block wear, gear slotting, shuffle.

   Phase 2 grows this into the two-player state machine
   (turns, chain, stack, priority). The trainer's runOps /
   execute / resolveStack still live inside index.html's
   Battle component — they come here when the dummy gets a hand.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnGame = factory();
})(typeof self!=="undefined" ? self : this, function(){

/* The unseeded `shuffle` lived here until v2.26. DELETED, not kept:
   every game-affecting shuffle now goes through DawnRNG.shuffle(rng, arr),
   and an unseeded one sitting beside it under a SHORTER name is a trap —
   someone reaches for it and silently breaks replay and lockstep with no
   test able to notice. Same reasoning that deleted sides.js's you/foe in
   v2.24: prefer removing a misusable helper over documenting it. */

/* CR 4.1.6a — "Arena-cards cannot be included in a player's deck": a list's `G` lines (weapons, equipment) are the
   arena-cards and go to `gear`; only its counted lines become the deck. */
/* THE HERO IS READ APART (P5g1): the list's hero line is the hero, not a card-pool card. Driven in test/cr8a.test.js.
   CR 8.1.5b (verbatim): "A hero card is separate from, and cannot be included in a player's, card-pool." */
function parseDeck(raw){
  const gear=[], deck=[]; let hero=null;
  raw.trim().split("\n").forEach(line=>{
    const [a,name,p,code] = line.split("|");
    const e = {name:name.trim(), p:parseInt(p,10)||0, code:(code||"").trim()||null};
    if(a==="H") hero=e; else if(a==="G") gear.push(e); else { e.q=parseInt(a,10)||1; deck.push(e); }
  });
  return {hero,gear,deck};
}

const gearDef = gr => gr.destroyed ? 0 : (gr.curDef!=null ? gr.curDef : (gr.def||0));
/* ---- MAY THIS PIECE BE DECLARED AS A DEFENDER? (v6.45) -------------------
   CR 7.3.2b (verbatim): "A card cannot be declared if (A) it does not have
   the defense property (0 is a value), (B) it is already a defending card on
   a chain link, or (C) it would make the current set of declared cards
   illegal to become defending." CR 2.3.2 (verbatim): "If a card does not
   have a printed defense, it does not have the defense property (0 is a
   valid printed defense)."
   RULING (user, 2026-11-16): "0 defense can be declared as a blocker (blank
   cannot)".

   Until v6.45 both boards refused any piece whose defence was 0, printed or
   worn down, so no 0{d} piece could ever defend. This answers (A) only: a
   piece that prints a defence may be declared at any value, a piece that
   prints none (a weapon, a blank equipment) may not, and a destroyed piece
   is not there. (B) and (C) are the callers'. Null means it may; otherwise
   the reason, in words a player reads. One body, both boards. */
const gearDeclareWhy = gr => !gr ? "that piece is not there"
  : gr.destroyed ? gr.name + " is destroyed"
  : (gr.def == null && gr.curDef == null) ? gr.name + " prints no defence"
  : null;
/* `hold` (v8.16): the piece's live {d} bonus when the chain closes (`effects.temperHold`). CR 8.3.10 (verbatim):
   "Temper is a triggered-static ability that means \"When the combat chain closes, if this defended, put a -1 {d}
   counter on it, then destroy it if it has zero {d}.\"" A Gauntlets of Unity that defended with a hand card holds
   +1{d} until end of turn, so it survives at 0 worn + 1. Absent, nothing holds it up (the pre-v8.16 reading). */
/* THE WEAR KEYWORDS (P5g2), applied here when the chain closes to each piece that defended:
   CR 8.3.2 (verbatim): "Battleworn is triggered-static ability that means "When the combat chain closes, if this
   defended, put a -1 {d} counter on it.""
   CR 8.3.3 (verbatim): "Blade Break is a triggered-static ability that means "When the combat chain closes, if this
   defended, destroy it.""
   CR 8.3.34 (verbatim): "Guardwell is a static ability that means "When the combat chain closes, if this defended,
   put -1 {d} counters on it equal to its {d}."" */
function gearBlockApply(gr, hold){
  const kws = (gr.kw||[]).map(k=>String(k).toLowerCase());
  const d = gearDef(gr); const n = {...gr};
  /* `brk`: a defend-cost rider ("When the combat chain closes, destroy this", Ironhide Gauntlet,
     v6.47) granted the piece Blade Break's meaning for this block. */
  if(gr.brk || kws.some(k=>k.includes("blade break"))) n.destroyed = true;
  else if(kws.some(k=>k.includes("guardwell"))){ n.curDef = 0; }
  else if(kws.some(k=>k.includes("temper"))){ n.curDef = Math.max(0,d-1); if(n.curDef + Math.max(0, +hold || 0) <= 0) n.destroyed = true; }
  else if(kws.some(k=>k.includes("battleworn"))){ n.curDef = Math.max(0,d-1); }
  return n;
}

/* A PIECE GOES TO THE ZONE ITS SUBTYPE NAMES (P5f2): "Equipment - Arms" is the arms zone, "Equipment - Chest" the
   chest.
   CR 3.2.2a (verbatim): "An object can only be equipped to an arms zone if it has subtype arms."
   CR 3.5.2a (verbatim): "An object can only be equipped to a chest zone if it has subtype chest."
   AND THE REST (P5f3): head and legs the same way; a weapon, an off-hand or a quiver to the weapon zones, a 2H
   piece costing both (`h: 2`, the two zones `handsUsed` counts).
   CR 3.10.2a (verbatim): "An object can only be equipped to a head zone if it has subtype head."
   CR 3.12.2a (verbatim): "An object can only be equipped to a legs zone if it has subtype legs."
   CR 3.16.2a (verbatim): "An object can only be equipped to a weapon zone if it has the type weapon or the subtype
      off-hand or quiver. An object with the subtype 2H must be equipped to two weapon zones." */
/* (1H) AND (2H) (P5g1): a one-hander costs one hand, a two-hander two, and each is one piece in one zone. Driven in
   test/cr8a.test.js.
   CR 8.2.1a (verbatim): "A (1H) object considered to be a one-hander."
   CR 8.2.2a (verbatim): "A (2H) object considered to be a two-hander." */
function slotOf(c){
  const t = ((c&&c.tt)||"").toLowerCase();
  if(/off[\s-]?hand/.test(t)) return {z:"off",h:1,lab:"off"};
  if(/\bquiver\b/.test(t)) return {z:"qvr",h:0,lab:"quiver"};
  if(/\b2h\b/.test(t)) return {z:"2h",h:2,lab:"2h"};
  if(/\b1h\b/.test(t)) return {z:"1h",h:1,lab:"1h"};
  if(/\bhead\b/.test(t)) return {z:"head",h:0,lab:"head"};
  if(/\bchest\b/.test(t)) return {z:"chest",h:0,lab:"chest"};
  if(/\barms\b/.test(t)) return {z:"arms",h:0,lab:"arms"};
  if(/\blegs\b/.test(t)) return {z:"legs",h:0,lab:"legs"};
  if(/weapon/.test(t) || (c&&c.power!=null)) return {z:"1h",h:1,lab:"1h?"};
  return {z:"misc",h:0,lab:"gear"};
}

/* HOW MANY HANDS A GEAR ZONE IS USING, and the cap (v4.15). `slotOf` is
   right above and says what one PIECE costs; this is the only place that
   adds them up, so the loadout rule in `build.js` and the runtime equip
   in `effects.js` cannot disagree about whether a hand is free.

   A DESTROYED PIECE HOLDS NOTHING. It is filed into the graveyard when the
   resolution that destroyed it ends (v4.79), so inside that resolution —
   or while a declared wall holds it — it is still in the array; and Mark
   of the Huntsman destroys ITSELF to mark a hero, which is exactly the
   card that frees Arakni's hand for a Graphene Chelicera. Counting a
   destroyed dagger would refuse the equip the loop is designed around. */
const HANDS = 2;
const handsUsed = cards => (cards || [])
  .filter(c => c && !c.destroyed)
  .reduce((a, c) => a + slotOf(c).h, 0);
const handsFree = cards => HANDS - handsUsed(cards);

/* CAN THIS BE EQUIPPED NOW? (P5g4c) — the one answer for every runtime equip: a token an effect equips, and a card a
   retrieve brings back. null = yes; otherwise the reason, in player words.
   CR 8.5.41b (verbatim): "An object can only be equipped if it has one of the following subtypes: 1H, 2H, Arms,
      Chest, Heads, Legs, Off-Hand, or Quiver."
   CR 8.5.41c (verbatim): "An object can only be equipped to a zone if the zone is empty and it is not already
      equipped to a zone of the same type. If a rule or effect requires an object to be equipped to two or more
      zones, all of those zones must be empty."
   A two-hander is the "two or more zones": it needs both hands free. The weapon zones are the hands (`handsFree`); an
   armour piece needs its own zone empty. A destroyed piece holds no zone (it is filed by the end of its resolution). */
const EQUIP_SUBTYPES = /\b(1h|2h|arms|chest|head|heads|legs|off-hand|quiver)\b/i;
function equipWhy(gear, c){
  const t = (c && c.tt) || "";
  if(!EQUIP_SUBTYPES.test(t) && !((c && c.ty) || []).some(w => EQUIP_SUBTYPES.test(String(w))))
    return "it has no subtype that can be equipped";
  const sl = slotOf(c), live = (gear || []).filter(g => g && !g.destroyed);
  if(sl.h > 0) return sl.h > handsFree(live) ? "no free hand" : null;
  return live.some(g => slotOf(g).z === sl.z) ? "its " + sl.lab + " zone is taken" : null;
}

/* A SEAT AND ITS VERB, AGREEING (v4.15). Seat 0 is literally named
   "You" (v2.83), so a feed line that NAMES the seat and then uses a
   third-person verb reads "You controls no ally". `isSecondPerson` was
   written in effects.js at v3.90 and the sixteen lines that name a seat
   never asked it; `prompts.js` had the same fault in its own vocabulary
   ("You soaks"), which is the ONE the self-play harness reaches — 86
   lines in 210 games.

   IT LIVES HERE FOR `typeAbbr`'s STATED REASON, one comment down:
   presentation that more than one engine module reaches for. Two copies
   of a conjugation rule is the no-mirror rule broken over prose, and
   prose is what the player reads.

   THE BASE FORM IS THE ARGUMENT AND THE THIRD PERSON IS DERIVED. That
   direction is regular in English ("banish" -> "banishes", "take" ->
   "takes") and the other is not — "takes" -> "take" has to know not to
   strip the "es". `have` is the one irregular the feed uses, and it is
   NAMED rather than stemmed.

   `sv` TAKES THE SIDE, NEVER THE NAME. A caller handed the two
   separately can read one seat's name and agree with the other's, which
   is v3.48's `tapFoeHero` inversion and exactly the shape a feed line
   invites. `svName` is for the one caller that genuinely holds a name
   and no side — `prompts.js`, which builds "You" / "The opponent" from
   the seat index and has no side object to hand over. */
const isSecondPerson = nm => /^you$/i.test(String(nm || ""));
const thirdPerson = base => base === "have" ? "has" : base === "are" ? "is"
  : /(?:s|sh|ch|x|z)$/.test(base) ? base + "es" : base + "s";
const svName = (nm, base) =>
  String(nm || "") + " " + (isSecondPerson(nm) ? base : thirdPerson(base));
const sv = (sd, base) => svName((sd && sd.name) || "", base);

/* THE SAME AGREEMENT, ONE PART OF SPEECH OVER (v4.22). `sv` inflects the
   VERB after a seat's name; this inflects the seat's name into a
   POSSESSIVE, and thirty sites in `effects.js` were building one by hand
   as `${act(n).name}'s` — which reads **"You's board"** on the board a
   player actually uses, because seat 0 is literally named "You" (v2.83).

   `effects.js` ALREADY RECORDED THE GAP, in as many words, above the one
   site that had been fixed: *"`act(n).name` is literally 'You' on the
   trainer, so `${act(n).name}'s deck` reads 'You's deck' there and a hero
   name at the table — one string that is wrong on exactly one of the two
   boards. Three older sites in this file still say it."* A recorded gap
   is a debt (v3.61), and it came due the moment a new feed line needed a
   possessive and the second-person ledger refused to grow.

   IT NAMES THE SEAT, IT DOES NOT REPLACE IT WITH "YOUR". v3.46 moved
   deliberately the other way — a token line reading *"created on YOUR
   board"* is a lie the moment a borrowed seat mints one — so the answer
   is not to say "your" but to inflect the NAME, and seat 0's name simply
   happens to possess as "your". Both rules are satisfied at once.

   AND ONLY THE SEAT-0 CASE MOVES. A hero name keeps the apostrophe-s the
   feed has always printed, "Gravy Bones's" included: choosing the bare
   apostrophe for a name ending in s is a style judgement about English,
   not a defect, and making it here would change 25 lines for no rule.

   `spName` is the twin `svName` is — for a caller that holds a name and
   no side. */
const spName = nm => isSecondPerson(nm) ? "your" : String(nm || "") + "'s";
const sp = sd => spName((sd && sd.name) || "");

/* THE ONE-WORD NAME FOR WHAT A CARD IS, for a chip on a card frame.
   Presentation, not a rule — no rules site asks this, and `types.js` is
   the authority on what a card IS. It lives here rather than in the
   trainer because effects.js reaches for it when it features a resolved
   card, and effects.js is about to have a second caller: a display label
   defined once in `index.html` would have to be defined again in
   judge.js, and two spellings of the same chip is the mirror the v2.20
   rule exists to prevent. `slotOf` is right above it, which is the other
   reason this is its home. */
function typeAbbr(c){
  const t = ((c && c.tt) || "").toLowerCase();
  if(/attack reaction/.test(t)) return "React";
  if(/defense reaction/.test(t)) return "D-React";
  if(/\binstant\b/.test(t)) return "Instant";
  if(/\bally\b/.test(t)) return "Ally";
  if(/\bitem\b/.test(t)) return "Item";
  if(/\baura\b/.test(t)) return "Aura";
  if(/\btrap\b/.test(t)) return "Trap";
  if(/\bhero\b/.test(t)) return "Hero";
  if(/weapon|off[\s-]?hand|\b[12]h\b/.test(t)) return slotOf(c).lab.toUpperCase();
  if(/attack/.test(t) && /action/.test(t)) return "Attack";
  if(/equipment/.test(t)) return "Block";
  if(/action/.test(t)) return "Non-attack";
  return "";
}

/* ---- THE FOUR ARMOUR ZONES, AND WHICH OF THEM ARE EXPOSED (v2.74) ----
   "Create a Frostbite token in an exposed head, chest, arms, or legs
   zone" (Frost Spike). An EXPOSED zone is an armour zone with nothing
   live in it — never equipped, or equipped with a piece that has since
   been destroyed. RULING (user, 2026-08-14): with no exposed zone the
   card simply fizzles, and that placement is what makes Frost Spike
   WEAKER than an ordinary create rather than stronger.

   `ARMOR_SLOTS` lives here rather than in index.html because the rule
   and the picture must agree about what the four zones are: it was a
   hand-copied const beside `ArmorGrid`, and a second copy of a list the
   rules now read is the mirror the v2.20 no-mirror rule exists to
   delete. The trainer reaches this one through the bridge.

   A DESTROYED PIECE STILL OCCUPIES ITS SLOT IN `sd.gear` — equipment
   wears rather than leaving — so the `destroyed` flag has to be read
   here or a hero who has lost every piece would still report a full set
   of armour and Frost Spike would fizzle against an undefended hero,
   which is the exact opposite of the card. */
const ARMOR_SLOTS = ["head","chest","arms","legs"];
const gearLive = p => !!p && !p.destroyed;
/* AN EMPTY ZONE (P5f): an armour zone with no live piece equipped is exposed, and it is still there.
   CR 3.0.1a (verbatim): "A zone is considered empty when it does not contain any objects and has no permanents
      equipped to it. An equipment zone is exposed if it is empty. A zone does not cease to exist if it is empty." */
const exposedZones = sd =>
  ARMOR_SLOTS.filter(z => !((sd && sd.gear) || []).some(p => gearLive(p) && slotOf(p).z === z));
const hasExposedZone = sd => exposedZones(sd).length > 0;

/* ============================================================
   ATTACK TARGETS (CR 1.4.5)

   "An attack-target is the target of an attack that is declared when the
   attack or attack-layer is put onto the stack. If a player plays,
   activates, or triggers an attack or attack-layer, the player MUST
   declare an attackable object controlled by an opponent as the
   attack-target."   — CR 1.4.5

   "An object is attackable if it is a living object, or if it is made
   attackable by an effect."   — CR 1.4.5a

   A hero is a living object. So is an ally, because an ally has a LIFE
   property — which is why `resolveEntry` had to start carrying it. With
   an ally in the arena there are two or more legal targets and the choice
   is the attacking player's, made at declaration, and it is mandatory.

   The consequence that matters most is in the DEFEND step:

   "If the attack-target is a hero, their controller may declare any
   number of non-defense-reaction cards ... Otherwise, a player may only
   declare cards for an attack-target if a rule or effect specifies it."
                                                          — CR 7.3.2a

   **An attack on an ally cannot be blocked.** No equipment, no cards from
   hand. That is what makes attacking an ally a real decision rather than
   a worse version of hitting the hero: it always connects, and it kills.

   Allies heal every turn — CR 4.4.3a resets ally life to base in the end
   phase — so ally damage is a per-turn race, not permanent attrition.
   ============================================================ */

/* A board entry is {card, kind, spent, uid}. An ally is a living object
   only if it actually has a life value; without one it is not attackable
   and the target prompt must not offer it. */
/* A LIVING-CARD (P5e): an ally with a printed life is one, a permanent without is not. Driven in test/cr2a.test.js.
   CR 2.5.1 (verbatim): "Life is a numeric property of an object, which represents the starting life total of that
      object."
   CR 2.5.1a (verbatim): "A permanent with the life property is a living-card." */
const isAlly = b => !!(b && b.kind === "ally" && b.card);
const allyBaseLife = b => (b && b.card && b.card.life != null) ? b.card.life : null;
const allyLife = b => {
  if(!b) return null;
  if(b.life != null) return b.life;          /* current, once damaged */
  return allyBaseLife(b);
};
const isAttackable = b => isAlly(b) && allyLife(b) != null && allyLife(b) > 0;

/* Every legal attack-target the given side controls, hero first.
   `heroCard` is display-only (the prompt sheet renders a card frame), so
   this stays a pure query and never reaches for trainer internals.

   SPECTRA (CR 8.3.14, v6.47 Prism reader 5), verbatim: "Spectra is a
   static ability and a triggered-static ability that respectively mean
   "This can be attacked." and "When this becomes the target of an attack,
   destroy this."" 8.3.14a: "An object with Spectra can be the target of an
   attack, even if it is not a living-card." That is CR 1.4.5a's "or if it
   is made attackable by an effect". This module reads no card text, so the
   caller hands the predicate in (`opts.attackable`; judge passes
   `parser.printedKw(card, "spectra")`). A caller that says nothing offers
   no such target, which is the trainer: its dummy is the vanilla pile and
   always swings at the hero. A Spectra permanent is its own kind,
   "spectra", whatever else it is, because the destroy trigger is what
   targeting it means (`effects.spectraStrike`). */
function attackTargets(game, defIdx, heroCard, opts){
  const sd = game && game.sides && game.sides[defIdx];
  if(!sd) return [];
  const spectra = (opts && typeof opts.attackable === "function") ? opts.attackable : null;
  const hero = Object.assign({}, heroCard || {name: sd.name || "Hero", tt: "Hero", tx: ""}, {
    _target: {kind: "hero", side: defIdx, uid: null},
    _life: sd.hp
  });
  const isSpectra = b => !!(spectra && b && b.card && !b._dead && spectra(b.card));
  const allies = (sd.board || []).filter(b => isAttackable(b) && !isSpectra(b)).map(b =>
    Object.assign({}, b.card, {
      _target: {kind: "ally", side: defIdx, uid: b.uid},
      _life: allyLife(b)
    }));
  const made = (sd.board || []).filter(isSpectra).map(b =>
    Object.assign({}, b.card, {_target: {kind: "spectra", side: defIdx, uid: b.uid}}));
  return [hero, ...allies, ...made];
}

/* CR 7.3.2a — only a hero target may be defended with cards. */
const targetCanBeDefended = t => !t || t.kind === "hero";

/* Apply damage to one attack-target. Returns {game, msgs, killed}.
   Hero damage is the caller's business (it interacts with ward, arcane
   barrier and the score); this owns the ALLY case, which is the one the
   trainer had no path for at all. */
/* `opts.ceases(card)` is the CALLER's answer to "does this corpse cease to
   exist rather than reach a graveyard" (v5.16) — a token ally does. This
   module reads no card types, so the one reader (`parser.ceasesToExist`)
   is handed in rather than written a second time here. A caller that says
   nothing files every corpse, and `invariants.js` names a token found in a
   graveyard, so a forgotten argument is caught rather than trusted. */
function damageAlly(game, side, uid, amount, opts){
  const msgs = [];
  const sides = game.sides.slice();
  const sd = Object.assign({}, sides[side]);
  let killed = null;
  sd.board = (sd.board || []).map(b => {
    if(b.uid !== uid) return b;
    const before = allyLife(b);
    /* LIFE IS RECORDED, NOT RECOMPUTED (P5e): damage lowers `b.life` once; the card's base life is untouched. Driven
       in test/cr2a.test.js.
       CR 2.5.3a (verbatim): "A living-card's life total is equal to the living-card's base life, plus life gained and
          minus life lost, as recorded by the players of the game."
       CR 2.5.3b (verbatim): "Life gained and life lost are not continuous effects - they are discrete effects that
          apply once, and they permanently modify the life total." */
    const after = before - amount;
    if(after <= 0){ killed = b; return Object.assign({}, b, {life: 0, _dead: true}); }
    return Object.assign({}, b, {life: after});
  });
  /* AN ALLY'S DAMAGE IS ITS OWN (P5g1): the hero's life is not touched, and an ally that ceases to exist has died.
     Driven in test/cr8a.test.js.
     CR 8.2.8a (verbatim): "If an ally permanent ceases to exist, it is considered to have died."
     CR 8.2.8e (verbatim): "If an ally is dealt damage, the controlling player and their hero are not considered to
        have been dealt damage." */
  if(killed){
    /* CEASING TO EXIST IS DYING (P5e): a killed ally leaves the arena, and its "when this dies" fires (Oysten).
       Driven in test/allies.test.js.
       CR 2.5.3g (verbatim): "If a living-card ceases to exist, it is considered to have died." */
    /* AN ALLY THAT DIES GOES FACE-DOWN. RULING 2026-07-25, verbatim:
       "Because gravy can often play allies from the grave - they must be
       turned face down when they die so they can not be used infinitely.
       allow the player to check their own faced down cards but not their
       opponents."

       This is the DRAWBACK half of watery grave, and it is the whole
       reason the keyword is a keyword rather than a bonus: without it the
       six Pirate allies are an infinite loop, and every tool here reported
       them `tier: full` because the keyword parsed to a noop. The stamp is
       read by `parser.playableFromZone`, which is the one place that
       decides whether a graveyard card can be played.

       It is stamped on EVERY ally that dies, which is what the ruling
       says; the consequence only bites the cards that could be replayed. */
    /* WATERY GRAVE (P5g2): the `_fd` stamp below turns it face-down; RULING 2026-07-25 stamps every ally that dies,
       which is the same for the cards that print it.
       CR 8.3.41 (verbatim): "Watery Grave is a triggered-static ability that means "When this is put into your
       graveyard from the arena, turn it face-down."" */
    const wg = (killed.card.kw || []).some(k => String(k).toLowerCase() === "watery grave");
    msgs.push(killed.card.name + " takes " + amount + " and goes down" +
      (wg ? " — face-down in the graveyard, so it will not be replayed." : "."));
    sd.board = sd.board.filter(b => !b._dead);
    /* A STOLEN ALLY DIES INTO ITS OWNER'S GRAVEYARD (v4.74) — control
       changed, ownership did not. Filed to the thief's, it is a card that
       works until it dies and then lands in the wrong graveyard, which is
       v3.23's worst case and the reason the steal waited to be built. */
    const dead = Object.assign({}, killed.card._front || killed.card, {_fd: true});   /* CR 9.1.3b (v6.47): the front face is filed */
    if(opts && opts.ceases && opts.ceases(killed.card)){ /* a token: filed nowhere */ }
    else if(killed.owner != null && killed.owner !== side && sides[killed.owner]){
      delete dead._owner;
      sides[killed.owner] = Object.assign({}, sides[killed.owner],
        {grave: [dead, ...(sides[killed.owner].grave || [])]});
    } else
      sd.grave = [dead, ...(sd.grave || [])];
  } else {
    const now = (sd.board.find(b => b.uid === uid) || {});
    msgs.push("Ally takes " + amount + (now.life != null ? " — " + now.life + " life left." : "."));
  }
  sides[side] = sd;
  return {game: Object.assign({}, game, {sides}), msgs, killed: killed ? killed.card.name : null};
}

/* CR 4.4.3a — "Allies' life totals reset to base" in the end phase. */
/* THE END PHASE HEALS AN ALLY (P5g1): judge.js `endPhaseAfterBegin` (a). Driven in test/cr8a.test.js.
   CR 8.2.8b (verbatim): "During the End Phase, an ally's life total is reset to its base life." */
function resetAllyLife(game, side){
  const sides = game.sides.slice();
  const sd = Object.assign({}, sides[side]);
  sd.board = (sd.board || []).map(b => isAlly(b) && b.life != null
    ? Object.assign({}, b, {life: allyBaseLife(b)}) : b);
  sides[side] = sd;
  return Object.assign({}, game, {sides});
}

/* ============================================================
   RUNECHANTS (the printed token, verbatim)

     Runechant — "Runeblade Token - Aura"
     "When you play an attack action card or activate a weapon attack,
      destroy this and deal 1 arcane damage to target opposing hero."

   Three things that text settles, and which the old integer counter got
   wrong or could not express at all:

   1. It is an AURA in the arena. It must be countable ("3 or more auras")
      and destroyable ("destroy an aura you control"). See parser.js
      `runeCount` / `auraCount` for why that is not cosmetic.

   2. Each runechant is its OWN source: each destroys itself and deals 1.
      They all trigger, and the trigger is not optional — there is no
      "you may". So they pop all at once and mandatorily.

   3. The trigger is "when you PLAY an attack action card". A runechant
      that did not exist at the moment the attack was played never
      triggered for it — so one created BY that attack (Viserai's rite
      firing on a Runeblade attack, or an on-hit forge) survives to the
      next swing. `popRunechants` therefore takes the count captured at
      play time rather than reading the board again at resolution.

   Being a triggered ability, the arcane damage resolves BEFORE the attack
   it triggered off: the trigger goes onto the stack above the attack.
   That is why the trainer pops at declaration, not at resolution.
   ============================================================ */
const isRunechantEntry = b => !!(b && b.card && String(b.card.name||"").toLowerCase() === "runechant");

/* Mint `n` runechant auras onto a side's board. `template` is the real
   token record from the card database (never invented — the golden rule),
   and `mkUid` issues the uids the loadout never handed out. */
function addRunechants(game, side, n, template, mkUid){
  if(!(n > 0) || !template) return game;
  const sides = game.sides.slice();
  const sd = Object.assign({}, sides[side]);
  const made = [];
  for(let i = 0; i < n; i++){
    /* NAMESPACE THE UID HERE, not at the call site. A sequence counter and
       the loadout's card numbering both start at 1, so a raw number collides
       with a real card: the first runechant minted took uid 1 and shared it
       with a deck card, and the invariant judge caught it in live play as
       CARD-IN-TWO-ZONES. Prefixing in the engine means no caller can repeat
       that — tokens get their own uid space by construction. */
    const seq = mkUid ? mkUid() : (i + "-" + Math.random().toString(36).slice(2));
    const uid = String(seq).indexOf("rune") === 0 ? String(seq) : "rune" + seq;
    made.push({card: Object.assign({}, template, {uid}), kind: "aura", spent: false, uid});
  }
  sd.board = [...(sd.board || []), ...made];
  sides[side] = sd;
  return Object.assign({}, game, {sides});
}

/* Destroy up to `limit` runechants and report the arcane damage they deal.
   `limit` is the count captured when the attack was PLAYED (see note 3):
   pass it and a runechant forged by this very attack correctly survives. */
/* CR 1.3.3a (verbatim): "If a permanent leaves the arena, it is no longer considered a permanent." A popped Runechant
   is a token, so it ceases to exist rather than being filed. */
function popRunechants(game, side, limit, dmgEach){
  const sd = game.sides[side];
  const board = (sd && sd.board) || [];
  const cap = limit == null ? board.filter(isRunechantEntry).length : Math.max(0, limit);
  if(!cap) return {game, popped: 0, damage: 0, cards: []};
  const sides = game.sides.slice();
  const s2 = Object.assign({}, sd);
  const popped = [];
  s2.board = board.filter(b => {
    if(popped.length < cap && isRunechantEntry(b)){ popped.push(b.card); return false; }
    return true;
  });
  /* A token that leaves the arena ceases to exist — it is not a real card
     and never enters a graveyard, so nothing is stamped or filed here. */
  sides[side] = s2;
  return {game: Object.assign({}, game, {sides}),
          popped: popped.length,
          damage: popped.length * (dmgEach == null ? 1 : dmgEach),
          cards: popped};
}

/* THE PRINTED PIPS, IN WORDS, FOR THE SCREEN (1.0 polish audit). Card text
   carries its icons as tokens — `+1{p}`, `{r}`, `{d}` — and the engine is
   right to keep them in the feed verbatim (v4.98: "drawing it as an icon is
   presentation"). The screen showed them raw: "discarded Bare Fangs (7{p})".
   This splits a line into parts, `[text, pip]`, where `pip` names the icon a
   word stands for (null for plain text), so each board draws the same words.

   A stat pip (power, defense, life, intellect) is a NOUN: "+1{p}" reads
   "+1 power", "6 or more {p}" reads "6 or more power". A resource or chi pip
   is a COUNT: "{r}{r}" is "2 resources", "costs {r} less" is "1 resource
   less". An icon this table does not know stays as printed — a raw token is
   visible, a guessed word is not. Pure; the feed itself is never rewritten. */
const PIP_WORD = {p: "power", d: "defense", h: "life", i: "intellect",
                  r: "resource", c: "chi", t: "tap", u: "untap"};
const PIP_COUNT = {r: "resources", c: "chi"};
function pipParts(line){
  const s = String(line == null ? "" : line), out = [];
  const re = /(\d+)?((\{([a-z])\})\3*)/g;
  let at = 0, m;
  const text = t => { if(!t) return; const last = out[out.length - 1];
    if(last && last[1] === null) last[0] += t; else out.push([t, null]); };
  while((m = re.exec(s))){
    const k = m[4], word = PIP_WORD[k];
    if(!word){ continue; }
    text(s.slice(at, m.index));
    const run = m[2].length / 3, num = m[1];
    if(PIP_COUNT[k]){
      const n = num ? Number(num) * run : run;
      out.push([n + " " + (n === 1 ? word : PIP_COUNT[k]), k]);
    } else {
      if(num) text(num + " ");
      out.push([Array(run).fill(word).join(" "), k]);
    }
    at = m.index + m[0].length;
  }
  text(s.slice(at));
  return out;
}
const pipWords = line => pipParts(line).map(x => x[0]).join("");

/* KNOWN-SLOT MARKS (HIDDEN HANDS, engine/view.js): what BOTH players saw of a
   card sitting in a private zone. `_kb` it went to the bottom of the deck
   (judge.js endPhaseAfterArsenal); `_kt` it is on top of the deck (a public
   reveal of the top, a clash, Brain Freeze's hand-to-top); `_kh` it is in its
   owner's hand (a hand reveal, a fusion reveal, a known top card drawn).
   judge.js `clearKnown` drops a mark the moment it goes stale. */
const KNOWN_MARKS = ["_kb", "_kt", "_kh"];
/* The card with no known-slot mark at all (a shuffle ends every one). */
const unknown = c => (c && (c._kb || c._kt || c._kh)) ? (({_kb, _kt, _kh, ...rest}) => rest)(c) : c;
/* The card without ONE mark. */
const unmark = (c, k) => (c && c[k]) ? (({[k]: _drop, ...rest}) => rest)(c) : c;
/* The card with ONE mark and none of the others (a card is known in one place). */
const markKnown = (c, k) => c ? {...unknown(c), [k]: true} : c;
/* The deck with its top card marked a known top. No card moves, so it is not
   a put on top (test/topsy.test.js's census of deck-top writers). */
const markTop = deck => (deck || []).map((c, j) => j === 0 ? markKnown(c, "_kt") : c);

/* ============================================================
   COUNTERS DO NOT OUTLIVE THEIR CARD (S-item, 2026-11-07)

   The CR, verbatim (rules.fabtcg.com/en/cr/, 2026-11-07):

     3.0.9 "If an object enters a zone that is not in the arena and is
     not the stack zone, or a public object becomes private while it is
     not in the arena, it resets - its previous existence ceases to exist
     and it becomes a new object with no relation to its previous
     existence."

     1.15.3 "When an object ceases to exist, the counters on that object
     cease to exist."

     3.1.1a "The arsenal, banished, deck, graveyard, hand, pitch, and
     stack zones are not part of the arena."

   COUNTERS (P5d3): a counter is a marker on a public object, kept by kind and count (steam, rust, aim, verse, +1{p}),
   never an object of its own. Driven in test/chi.test.js.
   CR 1.15.1 (verbatim): "A counter is a physical marker placed on any public object. A counter is not an object and
      does not have properties. The identity of a counter is defined by its name, or its numerical value and symbol.
      Counters with the same name, or value and symbol, are functionally identical and interchangeable."
   CR 1.15.2 (verbatim): "When a counter is on an object, it modifies its properties and/or interacts with effects."

   Counters live in ONE bag per side, `sd.counters`, keyed by the card's
   uid — and a uid survives every zone move, so a Malefic Incantation
   bounced to hand kept its verse counters in the bag and re-entered on
   top of them (its "enters with" put ADDS to whatever the bag holds).
   Every exit route is a writer somebody would have to remember, so this
   is a STATE RULE instead, the way a token out of the arena is (v5.16):
   any bag keyed by a card that now sits in a zone that resets it is
   dropped. Both boards run it where they commit a state
   (`judge.stalemateCheck`, which the table's `reduce` and the trainer's
   `setG` both call), and `invariants.js` names a bag that slipped past.

   THE ARSENAL IS DELIBERATELY NOT SWEPT. It resets a card that ENTERS it,
   but a counter can then be put on a face-up card already there (Crow's
   Nest's aim counter on the arrow it watched go in), and a state sweep
   cannot tell a counter put before the entry from one put after. No
   card in the pinned pool moves a permanent from the arena into an
   arsenal — `parser.arsenalPutSource` reads every clause and
   test/arsenalsrc.test.js fails the day one does, and `invariants.js`
   names a non-aim counter bag on an arsenal card (COUNTERS-INTO-ARSENAL).
   The stack and the combat chain keep counters by 3.0.9's own words.
   Pure; reads no card types. */
const RESET_ZONES = ["deck", "hand", "pitch", "grave", "banish", "soul"];
function resetUids(game){
  const out = new Set();
  for(const sd of ((game && game.sides) || [])){
    if(!sd) continue;
    for(const z of RESET_ZONES)
      for(const c of (Array.isArray(sd[z]) ? sd[z] : []))
        if(c && c.uid != null) out.add(String(c.uid));
  }
  return out;
}
function resetLeavers(game){
  if(!game || !Array.isArray(game.sides)) return game;
  let gone = null, sides = null;
  game.sides.forEach((sd, si) => {
    const bag = sd && sd.counters;
    if(!bag) return;
    const keys = Object.keys(bag);
    if(!keys.length) return;
    gone = gone || resetUids(game);
    const stale = keys.filter(k => gone.has(String(k)));
    if(!stale.length) return;
    const nb = Object.assign({}, bag);
    for(const k of stale) delete nb[k];
    sides = sides || game.sides.slice();
    sides[si] = Object.assign({}, sd, {counters: nb});
  });
  return sides ? Object.assign({}, game, {sides}) : game;
}

return {parseDeck, gearDef, gearDeclareWhy, gearBlockApply, slotOf, HANDS, handsUsed, handsFree, equipWhy,
  isSecondPerson, thirdPerson, svName, sv, spName, sp, typeAbbr, pipParts, pipWords,
        ARMOR_SLOTS, exposedZones, hasExposedZone,
        isAlly, allyBaseLife, allyLife, isAttackable,
        attackTargets, targetCanBeDefended, damageAlly, resetAllyLife,
        isRunechantEntry, addRunechants, popRunechants, RESET_ZONES, resetUids, resetLeavers, unknown, unmark, markKnown, markTop, KNOWN_MARKS};
});
