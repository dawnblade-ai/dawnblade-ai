/* ============================================================
   Dawnblade engine — judge.js (Phase 1)

   THE RULES, AS A PURE FUNCTION.  `reduce(state, action, seat) -> state`

   ---- WHY THIS EXISTS -------------------------------------------------

   The trainer holds the entire rules core as closures inside a 2,505-line
   React component, mutating through 25 `setG` calls. Nothing in it is
   reachable by a drill, which is not an accident of style — it is the
   shape of the code, and it is why every bug this project has had was
   found by eye or in play rather than by a red test.

   It is also why there is no second player. Not for want of network
   plumbing: `engine/net.js`, `wire.js` and `room.js` are built, drilled
   and wired, and two phones already play a real game of CR turn structure
   at each other over a public relay. What they play is `actions.js`'s
   blank decks, because `net.js` needs a `reduce(state, action)` to drive
   and there was none. This is that function.

   ---- ONE COMBAT PATH, NOT TWO ----------------------------------------

   The single biggest thing this replaces. The trainer resolves the same
   CR procedure through two unrelated bodies of code:

     you attack   tryPlay -> execute -> dummyDefence -> mode:"stack" -> resolveStack
     they attack  foeVanilla -> mode:"block" -> toggleBlock -> finishBlock -> takeIt

   One of them fabricates the attack as `[3,4,5][(turn-1)%3]`; the other
   auto-picks the blocks. Neither can serve a second human, and a rule
   fixed in one silently stays broken in the other — which is exactly how
   clash came to fire on the wrong trigger for five versions.

   Here there is one path, and which seat is attacking is an argument:

     declare -> ATTACK -> DEFEND -> REACTION -> DAMAGE -> RESOLUTION -> CLOSE

   ---- IT RESTATES NO PRIORITY RULE ------------------------------------

   Every question about who may act right now is asked of
   `engine/priority.js`: `speedAllowed`, `canDeclareDefenders`,
   `passOutcome`, `advance`, `endTurn`. There is no `mode`, no `bphase`
   and no second opinion. If priority.js is right, this is right.

   That module is CR-grounded and counter-intuitive in the places the CR
   is: in the defend step the TURN-PLAYER holds priority (CR 7.3.3) while
   the DEFENDER declares defenders (CR 7.3.2), which is why "can I act"
   and "can I declare defenders" are two different questions here.

   ---- WHAT IS AND IS NOT MODELLED YET ---------------------------------

   Modelled: the CR turn structure (4.2-4.4), the combat chain (7.x),
   resource payment on demand, defenders from hand and equipment, printed
   power against printed defence, go again as a GAIN (CR 5.3.5), instants
   costing no action point (CR 8.1.6), the arsenal step, attack-targets
   (CR 1.4.5), and the ordered end phase (CR 4.4.3a-f).

   AND, SINCE v2.77: card EFFECTS. This file calls `engine/effects.js` —
   the ONE copy of the card semantics — and adds none of its own. See "THE
   CARD SEMANTICS" below for the seventeen things that module asks a
   caller for and where each of them comes from.

   The split that came before it was deliberate and load-bearing while it
   lasted: getting the orchestration right was the part that did not
   exist, the card semantics already worked, and building the skeleton
   first meant a control-flow bug could never be confused for a card being
   read wrong. That is the same discipline that keeps `actions.js` free of
   card text so a transport failure cannot masquerade as a parser failure,
   and it is why `sparring.js` still reads no card text at all.

   WHAT REPLACES IT AS THE GUARD RAIL: this file contributes no semantics.
   A drill fails if it grows a `fxParse`/`classifyClause` call of its own,
   because the moment there are two readings of a card there are two
   engines again.

   ---- PURITY ----------------------------------------------------------

   `reduce` never mutates its input and never calls `Math.random`. Writes
   go through `sides.js`'s `withSide`, which clones the seat it touches —
   the seat-agnostic form of the trainer's `youMut`/`oppMut` rule, and the
   reason a returned state can never reach back and corrupt the one React
   already rendered.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports)
    module.exports = factory(require("./priority.js"), require("./sides.js"), require("./rng.js"),
                             require("./parser.js"), require("./game.js"), require("./types.js"),
                             require("./effects.js"), require("./cards.js"), require("./prompts.js"),
                             require("./build.js"), require("./view.js"));
  else root.DawnJudge = factory(root.DawnPriority, root.DawnSides, root.DawnRNG,
                                root.DawnParser, root.DawnGame, root.DawnTypes,
                                root.DawnEffects, root.DawnCards, root.DawnPrompts,
                                root.DawnBuild, root.DawnView);
/* `build.js` IS THE TENTH FACTORY ARGUMENT (v4.47) — for `boardPow`, its
   third powCard builder, which the arena-ability branch below asks. It
   loads at tag 12 and this file at tag 17, and `build.js` depends only on
   parser / cards / game / rng, so the edge is acyclic; the builder is
   there rather than here because the other two live there and v3.63's
   rule (grep the other builders when you add a flag) is then a grep in
   one file. */
})(typeof self!=="undefined" ? self : this, function(P, S, RNG, PR, GM, TY, E, C, PM, BD, VW){

const {effCost, fxParse} = PR;
const {gearDef, gearBlockApply} = GM;

/* EVERY TYPE QUESTION GOES TO types.js. The trainer asks them with a
   scatter of ad-hoc regexes that have drifted from each other before —
   five hand-rolled copies of "may this be
   played here" disagreed in v2.40, and the drift showed up as a card that looked
   playable and did nothing when tapped. One parse, one answer.

   `_instant` is not a printed type: it is how build.js marks a powCard
   carrying an equipment's "Instant - …" ability, so it is asked
   separately rather than smuggled into the type line.

   There is deliberately no `instantSpeed` helper beside these. One was
   defined here and never called, which is the shape that gets reached
   for later by somebody who wanted `playWindowFor` —
   the same reasoning that deleted `DawnGame.shuffle` in v2.26 rather
   than leaving a shorter name next to the right one. */
const isAttack = c => TY.isAttack(c);

const abWindow = ab => PR.abWindow(ab);

/* A PRINTED TARGET RESTRICTION IS A LEGALITY, NOT A MODIFIER (v3.11) —
   and an ACTIVATED reaction has one just as a reaction CARD does. Stalker's
   Steps targets "attack with stealth"; activating it into a swing that has
   none costs the player the piece for a play the rules never allowed, which
   is the worst kind of dead tap. `effects.pendPumped` is the one reader of
   "already above its printed power", so this check and `attackRx`'s own
   cannot disagree and offer an ability that then refuses itself. */
/* ---- AN ACTIVATION'S COSTS ARE ONE BODY (v3.99) ---------------------
   Three of the four costs an activated ability can print are paid out of
   somewhere the powCard cannot see — the soul, the piece itself, a named
   permanent on the board — so each is a LEGALITY, refused before the
   ability resolves rather than after (v3.11: refusing afterwards costs
   the player the price for a play the rules never allowed).

   ALL THREE LIVED IN THE HERO BRANCH ALONE. The trainer routes both a
   hero's ability and an equipment's through ONE `tryPlay`, so it asked
   them for both; this file has two branches and only one of them asked.
   So at the table:

     Radiant Touch    Equipment, "Instant - Banish this and a card from
                      your soul" — `legal` said yes with an EMPTY soul
     Uphold Tradition Equipment, the flip cost (v3.99)

   `execute` guards each, so nothing was granted free (v2.04) — but an
   ability that is offered, accepted and then does nothing is the sev-1
   category wearing a legal move's clothes, and the seat spends its
   once-per-turn allowance for it. v3.01's shape: a rule that exists on
   one board.

   ONE BODY, BOTH BRANCHES, and the same three readers the trainer asks —
   a cost read in one place and re-derived in another is two descriptions
   of one price (v3.79, v3.86). */
function abCostWhy(sd, ab, ctx){
  /* CR 5.1.8: "Seventh, all effect-costs of the proposed cards are calculated." CR 5.1.8a: "If any
     effect-cost cannot be paid, based on the order declared by the player, the card is illegal to play".
     CR 5.1.9: "Eighth, the player pays all effect-costs." An activation obeys these steps (CR 5.2.2b); an
     unpayable effect-cost is refused here, before anything moves. Driven in test/cr5.test.js. */
  const _sc = PR.abSoulCost(ab);
  if(_sc && (sd.soul || []).length < _sc)
    return ab.name + " costs " + _sc + " from the soul, and " + GM.sv(sd, "hold")
         + " " + (sd.soul || []).length;
  if(PR.abFlipUp(ab)){
    const _fg = (sd.gear || []).find(x => x.uid === ab._flipGear);
    if(!_fg || !_fg._faceDown)
      return ab.name + " costs turning it face-up, and it is already face-up";
  }
  const _dn = PR.abDestroyBoard(ab);
  if(_dn && !PR.boardEntryNamed(sd, _dn))
    return ab.name + " costs a " + _dn + ", and " + sd.name + " controls none";
  /* AND A CHI COST IS A RESTRICTION ON WHICH POINTS MAY PAY (v4.54).
     Enigma prints "Once per Turn Instant - {c}{c}{c}", and Inner Chi's own
     reminder text says the relation is one-way: "{c} can pay for {c}
     and/or {r} costs". So a resource point cannot pay this and the
     ordinary `res + payCeiling` test cannot express it.

     THE CEILING, NOT THE FLOATING POOL. The recorded ruling is that a
     player cannot pitch to bank resources — the pool is filled only when
     a cost demands it (v2.35's flow) — so refusing unless the Chi is
     ALREADY floating makes a {c} cost unpayable by construction rather
     than merely hard. `chiCeiling` is `payCeiling`'s twin and asks what
     this seat could reach; `payConfirm` then asks what they actually
     selected, and `execute` guards the charge (v2.04), because `reduce`
     is fed by JSON off a wire. */
  const _ch = PR.abChiCost(ab);
  if(_ch && PR.chiCeiling(sd, null) < _ch)
    return ab.name + " costs " + _ch + " Chi, and " + sd.name + " can reach "
         + PR.chiCeiling(sd, null) + " — only a Chi pays a Chi cost";
  /* AND A DISCARD FROM HAND (v4.09) — Arakni's Agents print "Attack
     Reaction - Discard an Assassin card: …". Refusing AFTER the ability
     resolves would spend the seat's once-per-turn allowance on a play the
     rules never allowed (v3.11), which is the shape every cost above is
     here for. `promptFilter` is the same matcher the CHARGE will use, so
     the two cannot disagree about what pays. */
  /* AN EFFECT-COST (P5d3): a discard cost is an effect the seat must be able to generate: with no card in hand that
     can pay it, the activation is refused before it starts. Driven in test/carrion.test.js.
     CR 1.14.4 (verbatim): "An effect-cost is a cost that requires payment in the form of generating one or more
        effects. To pay an effect-cost, the player must be able to successfully generate and resolve the specified
        costs."
     CR 1.14.4b (verbatim): "Before the effect-cost is paid, if any of the effects cannot be generated due to a rule
        or effect, or the effects cannot resolve successfully based on the current game state, the cost cannot be paid
        and the game state is reversed to before the cost is paid. If the effect-cost is mandatory and part of another
        action, the entire action is reversed.." */
  const _dc = PR.abDiscardCost(ab);
  if(_dc && !PR.handFree(sd).some(PM.promptFilter(_dc)))   /* a declared defender cannot pay (CR 7.3.2d, Alpha M6) */
  {
    /* THE ARTICLE AGREES WITH THE SUBJECT, and the subject is a printed
       word the parser captured — "an ally", not "a ally" (v4.14). Third
       copy of this test in the engine, and the cheapest place to get it
       right is where the word is known. */
    const _sub = ab._discardSubject || "card";
    return ab.name + " costs " + (/^[aeiou]/i.test(_sub) ? "an " : "a ") + _sub
         + " discarded, and " + GM.sv(sd, "hold") + " none";
  }
  /* ---- A PAID COST THAT RESOLVES TO NOTHING (v4.49, re-read v4.63) ---
     Plasma Barrel Shot's steam-build ability prints "Action - {r}{r}: IF
     THIS HAS NO STEAM COUNTERS, put a steam counter on it" — so activating
     it with a counter already on the piece charged {r}{r} AND the action
     point for a log line.

     v2.04 SETTLED THE OPPOSITE CASE AND THIS IS ITS MIRROR. An UNPAYABLE
     cost is deliberately INERT rather than free; a PAID cost that does
     nothing is the player losing value for a play the rules should have
     refused before they paid. Every cost above this is here for exactly
     that reason (v3.11), and `fuzz.test.js` holds the property it rests
     on: `legal` and `reduce` must agree.

     IT ASKS THE PARSE NOW, NOT A STAMP. Until v4.63 this read `_buildSteam`
     and `_steamFor` off a powCard `equipPiece` wrote BY HAND, because the
     printed line had no reader; `parser.abCtrGateFails` reads the same
     `fx.conds` `execute`'s condition loop resolves, so the refusal and the
     resolution cannot disagree about when the printed gate is met. */
  { const _g = PR.abCtrGateFails(sd, ab);
    if(_g) return ab.name.replace(/ — ability$/, "")
         + " already carries a " + _g + " counter — its ability does nothing while it does"; }
  /* …AND AN ARSENAL ABILITY WITH NOTHING TO PUT OR CYCLE (v5.00) —
     `effects.arsNoOpWhy`, the one body the trainer's door asks too. */
  { const _an = E.arsNoOpWhy(sd, ab, PR.effCost(ab, sd, ctx)); if(_an) return _an; }
  /* ---- AND A PICK WITH NOTHING TO CHOOSE (v4.59) ---------------------
     `buildPrompt` answers null on an empty candidate pool — a prompt
     politely declining to show nothing — and that is right THERE and wrong
     at the activation, because by then the cost is paid. MEASURED: five
     pool activation lines open a pick, and three of them were spending for
     a log line — Fai's {r}{r}{r} and his once-per-turn on an empty
     graveyard, Halo of Illumination and Hope Merchant's Hood DESTROYING
     THEMSELVES on an empty hand, and Crown of Dichotomy (v4.59's own) on a
     graveyard that cannot supply BOTH its printed targets.

     That is the paragraph above's rule rather than a new one: an unpayable
     cost is INERT (v2.04) and a PAID cost that does nothing is the player
     losing value for a play the rules should have refused (v3.11, v4.49).

     THE LEGALITY ASKS EXACTLY WHAT THE SHEET WILL ASK — the same pool
     function and the same predicate `buildPrompt` refuses on, so the two
     cannot disagree about whether there is anything to choose; the rule
     `abDiscardCost`'s row above already follows with `promptFilter`. And
     Blaze's own by-name refusal (v3.39) stays, because it asks the SHARPER
     question: what the energy pool can afford, which no candidate scan
     knows. */
  /* …WITH ITS X BOUND (v4.71). Beckoning Haunt's X is the chosen aura's
     cost, so an aura the seat cannot pay for is not a choice at all —
     `abPickBound` is the one reader, and `ctx` is the game's half of the
     fixed cost (v3.96) its callers already hold. */
  const _pk = PR.abPickBound(sd, ab, ctx);
  if(_pk && !PM.promptPickAskable(PM.promptPickPool(sd, _pk), _pk)){
    const _zw = PM.promptZoneWord(_pk.zone || "hand");
    if(_pk.xOf && PM.promptPickAskable(PM.promptPickPool(sd, PR.abPickSpec(ab)), PR.abPickSpec(ab)))
      return ab.name + ": nothing in " + GM.sp(sd) + " " + _zw
           + " has a cost X that " + sd.name + " can pay " + (ab._xPips || 0) + " times";
    return _pk.filters
      ? ab.name + " needs BOTH its targets, and " + GM.sp(sd) + " " + _zw
        + " cannot supply them"
      : ab.name + " has nothing to choose in " + GM.sp(sd) + " " + _zw;
  }
  return null;
}
function rxTargetWhy(g, sd, ab, want, seat){
  /* OUTSIDE THE REACTION WINDOW AN ABILITY CAN STILL NAME AN ATTACK
     (v5.03) — Concealed Object's "Instant - {t}: Target attack gets
     +1{p}". `effects.pumpTargetWhy` is the one reader, and it answers
     null for anything that is not such a pump. */
  /* AND EVERY OTHER PRINTED TARGET (v6.00, a target is required — CR
     5.2.2b sends an activation through 5.1.4a's declaration):
     `effects.playTargetWhy` asks the pump reader first, then the rest. */
  if(want !== "attack-reaction") return E.playTargetWhy(g, ab, seat);
  /* A TARGETED JAB NAMES A PERMANENT IN YOUR OWN GEAR (v4.38), not the
     attack on the chain — so it is a different target question from the
     qualifier below, asked of a different object. It is still a LEGALITY:
     refusing AFTER the ability resolves costs the player the Arms piece
     for a play the rules never allowed (v3.11, v3.63).

     `jabTargets` IS THE ONE READER, so the offer, this refusal and the
     resolution cannot disagree about what is a legal target. */
  { const jb = PR.fxParse(ab).daggerJab;
    if(jb && !E.jabTargets(sd, jb.filter, (g.pend && g.pend.card || {}).uid).length)
      return ab.name + " targets a " + jb.sub + " off the active chain link, and "
           + sd.name + " controls none"; }
  /* the qualifier half is `effects.rxNoTargetWhy`, the ONE reader the
     card route and both of the trainer's doors ask too (v4.88) */
  return E.rxNoTargetWhy(g, ab, declaredWall(g, P.other(seat)).defenders);
}

/* Every action a seat can take. Serializable by construction: a uid, a
   zone name, an index — never a card object and never a closure. That is
   what lets the same action drive a local tap, a replay and a peer. */
const ACTIONS = [
  "play",        /* {uid, from}  play a card from a zone                  */
  "activate",    /* {uid}        swing a weapon from the gear zone        */
  "paySel",      /* {uid}        toggle a card into the pitch selection   */
  "payConfirm",  /*              commit the payment and resolve the play  */
  "payCancel",   /*              abandon it; nothing has been spent yet   */
  "boost",       /* {yes}        pay boost's additional cost, or decline  */
  "fuse",        /* {uid|null}   reveal that card for Fusion, or decline  */
  "charge",      /* {uid|null}   put that card into your soul, or decline   */
  "addPay",      /* {yes}        pay an optional additional cost, or decline */
  "split",       /* {half}       declare which half of a split card is played */
  "xval",        /* {x}          declare X for a card whose cost prints X (v4.72) */
  "discost",     /* {uid}        which card an activation's discard cost spends (v4.85) */
  "soulcost",    /* {uid}        which soul card an activation's soul banish takes (v5.59) */
  "boardcost",   /* {uid}        which permanent an activation's destroy cost takes (v6.66) */
  "abtarget",    /* {uid}        the target an activated ability declares, before the cost (v5.72) */
  "usurp",       /* {uid}        which Runechant usurp's additional cost destroys (v6.42) */
  "bancost",     /* {uid|null}   which graveyard card an optional banish cost takes; null declines (v6.43) */
  "defend",      /* {uid}        toggle a defender (hand card or gear)    */
  "pass",        /*              pass priority — CR 4.2.2                 */
  "arsenal",     /* {uid|slot|null} end-phase step (b); null leaves it empty; `slot` = sealed (S2f) */
  "endTurn",     /*              a PASS carrying the turn-player's intent */
  "concede",
  "timeout",     /*              this seat's own time is gone: it loses, `how: "clock"` (engine/clock.js; a seat says it only of itself) */
  "pitchOrder",  /* {uids}       the order your pitch zone goes under your deck: end-phase step (c), when asked (`pitchFor`) */
  /* A PROMPT IS ADDRESSED TO A SIDE, and until v2.77 nothing here could
     answer one. That is not a missing screen: several cards defer their
     whole payload into the answer — `arcaneHit` rides the damage out on
     a soak, a printed "unless they pay" hangs its consequence off a toll
     — so an unanswerable sheet is arcane damage that never lands and a
     printed cost that is never charged. */
  "promptSel",    /* {i}          toggle a card / an option on the sheet  */
  "promptChoose", /* {choice}     pick a printed mode, pay or decline     */
  "promptConfirm",/*              resolve it                             */
  "promptDecline",/*              the declining half of an OPTIONAL sheet */
  /* AN UNDO, AND IT IS AN ACTION BECAUSE THE SHEET IS SHARED STATE
     (v4.44). An `alloc` selection is a MULTISET — tapping a permanent
     twice puts two counters on it — so `promptSel` cannot be its own
     inverse the way it is for a `pick`. At the table the sheet lives in
     the sequenced state, so the undo has to travel as an action or one
     peer's board disagrees with the other's about what has been placed.
     `alloc` only: every other tag toggles. */
  "promptTakeBack",
  "promptMove"    /* {i, dir}     an opt card one draw earlier (-1) or later (+1) (v5.45) */
];

/* EVERY KIND `pending` CAN HOLD (v3.35). One field, four kinds — and a UI
   that demuxes it by BLACKLIST renders an unknown kind as whatever the
   fallback branch happens to be. The table read `kind !== "boost"` and
   treated everything else as a PAYMENT, so the split-card declaration
   opened a pitch sheet that read "covered \u2713" for a card costing 0,
   and Pitch & play then sent `payConfirm`, which `legal` refuses. A screen
   with no exit but Cancel, reported from a real table on turn 1.

   Exported so a board can be held to covering all of them rather than to
   remembering — the next kind added walks into the same fallback. */
const PENDING_KINDS = ["pay", "boost", "addPay", "split", "fuse", "charge", "xval", "discost", "soulcost", "boardcost", "abtarget", "usurp", "bancost"];
const PROMPT_ACTIONS = ["promptSel", "promptChoose", "promptConfirm", "promptDecline",
                        "promptTakeBack", "promptMove"];

/* ---- reading and writing ---------------------------------------------
   `act`/`foe` are ACTOR-relative and are what rules code uses. There is
   deliberately no `you`/`opp` in this file: those mean seat 0, which is a
   question about whose screen this is, and no rule has ever wanted it. */
const actorOf = g => g.actor != null ? g.actor : g.turnPlayer;
const act = g => g.sides[actorOf(g)];
const foe = g => g.sides[P.other(actorOf(g))];
const at  = (g, i) => g.sides[i];
const put = (g, i, o) => S.withSide(g, i, o);

/* The hero BUILD of whoever is resolving (v2.41's `bAct`, moved here).
   A passive read off a captured seat-0 build fires for the wrong hero the
   moment seat 1 acts — that is the bug this shape exists to prevent. */
const bAct = g => (g.builds || [])[actorOf(g)] || {};
const bOf  = (g, i) => (g.builds || [])[i] || {};

const LOG_KEEP = 40;
const say = (g, msg) => msg == null ? g : ({...g,
  log:  [msg, ...(g.log || [])].slice(0, LOG_KEEP),
  feed: [...(g.feed || []), msg]});

/* -1 for anything that is not an array, so a caller that reaches for a
   non-list zone gets a refusal rather than a TypeError. `arsenal` holds
   ONE card or null, not a list, and `legal` threw on `from:"arsenal"`
   until this was defensive — a legality check that throws is worse than
   one that says no, because the reducer's contract is that an illegal
   action leaves the state untouched and never crashes the caller. */
const find = (zone, uid) => Array.isArray(zone) ? zone.findIndex(c => c && c.uid === uid) : -1;

/* A uid that cannot collide with a dealt card. `tokSeq` counts from 1 and
   so does the loadout's card numbering, so a raw counter shares a uid with
   a real card — which the invariant judge caught in live play as
   CARD-IN-TWO-ZONES. Every minted uid is prefixed at the source. */
function mint(g, tag){
  const n = (g.tokSeq || 0) + 1;
  return {g: {...g, tokSeq: n}, uid: tag + n};
}

/* THE SINGLE PATH INTO A GRAVEYARD, and it stamps the turn.
   `_gy` is what answers the whole "discarded a card with 6 or more {p}
   this turn" family. A new path that forgets it makes those cards quietly
   wrong, so there is exactly one. Ephemeral cards cease to exist instead
   (Crouching Tiger's printed reminder text). */
/* EPHEMERAL IS `parser.isEphemeral`, AND IT USED TO BE A REGEX HERE
   (v3.82). This file tested the printed REMINDER SENTENCE — "if it would
   be put into a graveyard from anywhere, instead it ceases to exist" —
   and the database carries no reminder text for any keyword, so the test
   matched NOTHING across all 797 records. Crouching Tiger reached the
   graveyard at the table while the trainer correctly dropped it: a rule
   that exists on one board (v3.01), and the board it was missing from is
   the CR-exact one. One reader now, asked by both. */
const toGrave = (g, i, cards) => put(g, i, s => ({...s,
  grave: [...cards.filter(c => !PR.ceasesToExist(c)).map(c => ({...PR.offArenaFace(c), _gy: g.turn})),
          ...(s.grave || [])]}));

/* ============================================================
   THE CARD SEMANTICS (v2.77) — judge.js becomes a CALLER

   Until now this file modelled the turn structure, the combat chain and
   the costs, and resolved no card text at all. `effects.js` held all of
   it and only the trainer could reach it, which is why solo play resolved
   every effect and table play resolved none.

   THE SPLIT WAS DELIBERATE AND IT IS OVER. It was right while it lasted:
   a control-flow bug and a card being read wrong must never be
   confusable, and keeping the two engines apart is what made every fix
   this year attributable. What ended it is that the customer changed —
   it used to be the networked table, and it is now every hero of card
   text that would otherwise have to be written into whichever engine you
   happen to point them at.

   THIS FILE ADDS NO CARD SEMANTICS. Not one. It supplies the seventeen
   things `effects.js` asks a caller for, and every one of them is either
   a name this file already exported or a two-line adapter over one:

     act foe actorOf bAct        already here, and already actor-relative
     bFoe                        bOf(g, other)
     L                           say
     gy gyDisc                   the turn stamp, through the ONE ephemeral
                                 test this file already owns
     actMut foeMut               the trainer's mutable idiom, safe here
                                 because it clones `sides` and the side
                                 ITSELF — pinned in test/merge.test.js
     had6ThisTurn                one pure line over the stamped graveyard
     mkRune winCheck typeAbbr    adapters
     tokSeq                      a per-call counter, see below
     openPrompt db               the two genuinely new things

   THE UID COUNTER IS THE ONE THING THAT DOES NOT FIT A PURE REDUCER.
   `effects.js` asks for `tokSeq()` — a bare call that hands back the next
   number — because in the trainer it is a React ref. Here the counter
   lives ON the state as `g.tokSeq`, so the context is built FRESH for
   each reduce, closed over a cell seeded from the state, and the cell is
   written back when the call returns. Nothing outlives the call, so
   `reduce` stays pure and a replay of the same log mints the same uids.

   THE DATABASE IS NOT STATE. `db` is a lookup table, identical on both
   peers — the lobby faults on a card-data skew before a hero is even
   chosen — so it is registered once with `setDb` rather than carried on
   the game object, where it would be dead weight to every rule and 62KB
   on a wire that drops large messages without an error. With no db
   registered, token creation refuses in a log line rather than throwing,
   which is the same graceful answer effects.js already gives.
   ============================================================ */

let _db = null;
/* Registered once by whoever loaded the cards. Returns the db so a caller
   can assert it took. */
function setDb(db){ _db = db || null; return _db; }
/* AN UNREGISTERED DATABASE MUST REFUSE, NOT THROW. `resolveEntry` reads
   `db.byName` unguarded — correct, because the trainer always has a real
   one — so handing it a bare `{}` is a TypeError from inside a reducer
   whose contract (test/fuzz.test.js) is that it never throws and never
   mutates on refusal. An empty BUILT db answers "no such card" instead,
   which is the graceful answer effects.js already knows how to log. */
let _empty = null;
const getDb = () => _db || (_empty || (_empty = C.buildMaps([])));

/* THE TRAINER'S MUTABLE IDIOM, and it is safe here for a specific reason
   rather than by luck: it clones `n.sides` AND `n.sides[i]` before handing
   back something writable, so a caller that passes `{...g}` and takes the
   result never has anything it still holds written through. That is what
   `Battle` has always relied on via `setG`, and test/merge.test.js drives
   it — including the nested `hist` object — because the whole merge rests
   on it and it has to keep being true as effects.js grows. */
const mutAt = (n, i) => { n.sides = n.sides.slice(); n.sides[i] = {...n.sides[i]}; return n.sides[i]; };

/* The runechant token, read out of the database. NEVER invented: it is a
   printed card with printed text, and the whole reason runechants are
   board auras rather than an integer is that seven pool cards ask about
   auras generically. */
const RUNE_ENTRY = {name: "Runechant", p: 0, code: null, q: 1};
function runeCard(){
  const rec = C.resolveEntry(getDb(), RUNE_ENTRY);
  return (rec && rec.resolved) ? rec : null;
}

/* ---- prompts: queue, then drain ---------------------------------------
   Effects QUEUE a spec on `promptQ` and never open one inline, because
   the action has to finish resolving first. This drains the head into a
   live sheet. `buildPrompt` returns null when there is nothing to ask —
   an empty zone, fewer than two modes, a cost nobody can pay — so a
   prompt that has become pointless skips itself rather than showing an
   empty sheet and stalling a seat that cannot answer it.

   The sheet is addressed to a SIDE (`spec.side`), which at a table is the
   difference between "your call" and "waiting on them". */
function openPrompt(g){
  const q = g.promptQ || [];
  if(!q.length) return q === g.promptQ && !g.prompt ? g : {...g, prompt: null, promptQ: []};
  const [p, ...rest] = q;
  const live = PM.buildPrompt(g, p);
  if(!live){
    /* A LAPSED SOAK STILL LANDS ITS DAMAGE (v4.77) — `prompts.promptLapse`. */
    const lapse = PM.promptLapse(g, p);
    if(lapse) return withEffects({...g, promptQ: rest}, (fx, s) => fx.applyAnswer(s, lapse));
    /* A LAPSED PRICE SAYS WHY (v5.17) — `prompts.promptLapseLine`. */
    { const why = PM.promptLapseLine(g, p); if(why) g = say(g, why); }
    return openPrompt({...g, promptQ: rest});
  }
  /* NOTHING TO DECIDE (v4.68) — one mandatory candidate is confirmed on the
     spot, through the same `applyAnswer` a Confirm tap reaches, which then
     drains the rest of the queue. See `prompts.promptForcedSel`. */
  const forced = PM.promptForcedSel(live);
  if(forced) return withEffects({...g, promptQ: rest}, (fx, s) => fx.applyAnswer(s, {...live, sel: forced}));
  /* A VEILED SEARCH on a lean state of the seat it is not addressed to: the sheet the referee's view shows that
     seat (prompts.js `promptVeiled`, view.js `veilPrompt`); the owner's sealed confirm names the pick (`unseal`). */
  if(live.veiled && VW && g.lean && g.viewSeat != null && g.viewSeat !== (live.side || 0))
    return {...g, promptQ: rest, prompt: VW.veilPrompt(live)};
  return {...g, promptQ: rest, prompt: live};
}

/* THE ANSWER A SEAT WITH NOBODY IN IT WOULD GIVE (v2.77).

   A live sheet stops the game for both seats, which is correct — whatever
   queued it is mid-resolution — and it means every seat must be able to
   answer. At a table both are people. In a local session, in a regression
   run and in `sparring.run`, one or both are not.

   IT IS NOT CALLED FROM `reduce`, ever. Answering on a player's behalf is
   the caller's decision, not the rules', and a policy quietly answering a
   modal nobody knew was there is the kind of thing that only surfaces in
   a game weeks later. The session asks for it; the reducer never does.

   The two answers that carry real money are DELEGATED to the pure
   policies in effects.js, because they are the same decision the trainer
   already makes for seat 1 and a second copy of "is this worth paying
   for" is a second opinion about the same card:

     soak   `soakPolicy` — do not spend more resources than the damage is
            worth, unless it is lethal, in which case nothing you hold is
            worth more than being alive
     pay    `payPolicy`  — the same brake, plus: never pitch your LAST
            card to avoid discarding a card

   The rest are structural and text-free: decline what is optional, take
   the minimum where a minimum is printed, and leave an `opt` in the order
   it came. A policy that always took the maximum would be inventing
   value it cannot read. */
/* A FREE OPTIONAL PICK (QUEUE v4 H12). Answers the class of the pick or null.
   Free means: nothing paid, nothing filtered, nothing discarded, no "all of
   them", and the pool is the seat's own zone. Dead zones to hand or banish
   ("dead"), a reveal ("rev") and hand to arsenal ("ars") are free; a hand
   to banish or graveyard, a board or gear zone, or a caller-supplied pool
   is not, and stays declined. */
const freePick = p => {
  if(!p || p.filters || (p.cost || 0) > 0 || p.discard || p.maxAll || p.zone == null) return null;
  if(["grave", "deck", "banish"].indexOf(p.zone) >= 0 && (p.to === "hand" || p.to === "banish")) return "dead";
  if(p.zone === "hand" && p.to == null) return "rev";
  if(p.zone === "hand" && p.to === "arsenal") return "ars";
  /* A SEARCH INTO THE ARENA (v6.54, SPXPUT): Prism's "you may search your deck for a
     figment, put it into the arena, then shuffle" costs nothing and takes a card that
     was waiting in the deck onto the board. Declined 157 times in 272 games. */
  if(p.zone === "deck" && p.to === "arena") return "put";
  return null;
};
/* AN OPTIONAL DISCARD THAT DRAWS IT BACK (v6.55, SPXCYCLE). Golden Tipple: "you may
   discard a yellow card. If you do, draw a card and create a Gold token." The structural
   answer declined all 49 in a census of 272 games, which turned down a Gold (Gravy's hero
   ability spends them) for a hand of the same size. Answers the index of the card to
   discard, or -1: only the seat's own one-card self-discard from hand whose rider (`ops`,
   data `optCostSpec` carries) draws at least one card, and the lowest-power card the sheet
   admits (uid breaks ties), so the attack it gives up is the smallest. */
const cyclePick = (g, seat) => {
  const p = g && g.prompt;
  if(!p || p.tag !== "pick" || (p.side || 0) !== seat || p.zone !== "hand" || p.to !== "grave") return -1;
  if(!p.discard || !p.discard.self || (p.max || 0) !== 1 || p.filters || (p.cost || 0) > 0 || (p.sel || []).length) return -1;
  const draws = (p.ops || []).reduce((a, op) => a + (op && op[0] === "draw" ? (+op[1] || 0) : 0), 0);
  const cs = p.cards || [];
  if(draws < 1 || !cs.length) return -1;
  let best = 0;
  for(let i = 1; i < cs.length; i++){
    const a = cs[i], c = cs[best];
    const pa = (a && a.power) || 0, pc = (c && c.power) || 0;
    if(pa < pc || (pa === pc && String(a.uid) < String(c.uid))) best = i;
  }
  return best;
};
/* A BANISH THAT KEEPS THE CARD (v6.59, SPXRIDER). Embrace Ursur: "you may banish a card
   from your hand. If it's Runeblade, create a Runechant token. If it's Shadow, this gets go
   again." The structural answer declined all 15 in a 32-game census, even holding a
   Gloomblade, which prints "you may play this from your banished zone": banishing one
   loses no card and buys a Runechant and the go again to play it from there. Answers the
   index of the card to banish, or -1: only the seat's own free hand-to-banish pick with
   class riders (`classRider`, the data `buildPrompt` carries), and only a card that may be
   played from the banished zone (`fxParse.fromBan`) and fires at least one rider. Most
   riders first, then the cheapest (the go again is spent on it), then uid. A card that
   would be gone for good is never offered up for a rider. */
const riderPick = (g, seat) => {
  const p = g && g.prompt;
  if(!p || p.tag !== "pick" || (p.side || 0) !== seat || p.zone !== "hand" || p.to !== "banish") return -1;
  if(!p.classRider || (p.max || 0) < 1 || p.filters || (p.cost || 0) > 0 || p.discard || (p.sel || []).length) return -1;
  const rs = [].concat(p.classRider), cs = p.cards || [];
  let best = -1, bn = 0;
  for(let i = 0; i < cs.length; i++){
    const c = cs[i];
    if(!c || !PR.fxParse(c).fromBan) continue;
    const n = rs.filter(r => r && r.cls && PM.promptFilter({ty: r.cls})(c)).length;
    if(n < 1) continue;
    if(best < 0) { best = i; bn = n; continue; }
    const b = cs[best], ca = c.cost || 0, cb = b.cost || 0;
    if(n > bn || (n === bn && (ca < cb || (ca === cb && String(c.uid) < String(b.uid))))){ best = i; bn = n; }
  }
  return best;
};
/* AND THE ATTACK THAT ASKS FOR IT LEADS (v6.59, SPXRIDER). Holding Embrace Ursur and a
   Gloomblade, the policy swung the Gloomblade first and the turn ended on it: led with
   Embrace Ursur instead, the Gloomblade is banished for its Shadow rider's go again and a
   Runechant, then played from the banished zone. True when the card at `uid` prints a
   hand-banish offer whose rider grants go again (`fx.optCost.classRiders`), another card
   in hand would fire that rider and still plays from the banished zone (`fromBan`), and
   floating resources plus the rest of the hand's pitch pay for both. */
const riderLead = (g, seat, uid, from) => {
  const sd = at(g, seat);
  if(!sd || (from !== "hand" && from !== "arsenal")) return false;
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
    : (sd.hand || []).find(x => x && x.uid === uid);
  const oc = c && PR.fxParse(c).optCost;
  if(!oc || oc.kind !== "banish" || oc.zone !== "hand" || !oc.classRiders) return false;
  const gaCls = [].concat(oc.classRiders).filter(r => r && r.cls && (r.ops || []).some(op => op && op[0] === "ga")).map(r => r.cls);
  if(!gaCls.length) return false;
  const hand = (sd.hand || []).filter(x => x && x.uid !== uid);
  return hand.some(b => {
    if(!PR.fxParse(b).fromBan || !gaCls.some(k => PM.promptFilter({ty: k})(b))) return false;
    const pitch = hand.reduce((a, x) => a + (x.uid === b.uid ? 0 : (+x.pitch || 0)), 0);
    return effCost(c, sd, PR.costCtx(g, seat)) + effCost(b, sd, PR.costCtx(g, seat)) <= (sd.res || 0) + pitch;
  });
};
/* A SHEET WITH NO REACH ON IT (prompts.js `ownerReach`, the lean rules): the
   sheet kept every option, so the confirm is where an answer its owner cannot
   pay is refused — the pay step's clamp would forgive it (an unpayable cost
   is inert, never free). Counted from the answering side as this state holds
   it; a hand holding placeholders (an observer's lean state) is the owner's
   claim, checked by the end-of-game replay (M13 S4). */
function sheetReachWhy(g, p){
  const need = p.tag === "soak" ? (p.sel || []).reduce((a, i) => a + (((p.options || [])[i] || {}).cost || 0), 0)
    : p.tag === "pay" && p.choice === "pay" ? (p.cost || 0) : 0;
  if(need <= 0) return null;
  const sd = at(g, p.side || 0), hand = sd.hand || [];
  if(hand.some(c => c && /^\?/.test(String(c.uid)))) return null;
  const reach = (sd.res || 0) + payCeiling(sd, null);   /* never a declared defender (J490) */
  return reach >= need ? null : sd.name + " cannot reach " + need + " (only " + reach + " from pool and hand)";
}
/* THE SEALED ANSWER (M13 S2c part 2). A sheet that picks out of a hidden
   zone (a hand, a deck, a face-down arsenal) is answered by INDEX, and on the
   other seat's lean state that index lands on a placeholder: it cannot move
   the real card, and a pay's pitch is chosen by the owner's policy out of a
   hand the other seat cannot read. So the OWNER seals its confirm: `cards`
   names the picked uids (in `sel` order) and `pitch` the cards the pay
   pitches, in order. The reducer checks `cards` against the sheet (a full
   state refuses a mismatch; a lean state puts the named card where its
   placeholder sat) and pitches exactly `pitch`. Built on the OWNER's state,
   deterministic; any other action passes through unchanged. */
const sealable = (g, a, seat) => !!(a && a.t === "promptConfirm" && g && g.prompt && (g.prompt.side || 0) === seat);
/* THE ARSENAL'S SLOT HANDLE (M13 S2f, P3). Setting a card face down must not
   name it: the owner's client rewrites `{uid}` to `{slot}`, the card's index
   in its own hand. The other seat's hand holds placeholders AT THE SAME
   INDICES (view.js masks in place), so the slot moves the right placeholder
   face down and tells it nothing. A heave turns its card face up: unchanged. */
const arsSlot = (g, a, seat) => {
  if(!a || a.t !== "arsenal" || a.heave || a.uid == null || !g) return null;
  const i = find(at(g, seat).hand || [], a.uid);
  return i < 0 ? null : {t: "arsenal", slot: i};
};
const arsUid = (g, a, seat) => a.slot == null ? a.uid : (((at(g, seat).hand || [])[a.slot]) || {}).uid;
function seal(g, a, seat){
  const ars = arsSlot(g, a, seat);
  if(ars) return ars;
  if(!sealable(g, a, seat)) return a;
  const p = g.prompt, out = {...a};
  delete out.cards; delete out.pitch;
  const picked = (p.sel || []).map(i => (p.cards || [])[i]).filter(Boolean);
  /* a pick this client sees only as a placeholder (its own deck, face down)
     is not sealed: the referee's full state names it, a lean one keeps the slot */
  if(Array.isArray(p.cards) && picked.length && !picked.some(c => /^\?/.test(String(c.uid)))) out.cards = picked.map(c => c.uid);
  const r = reduce(g, out, seat);
  if(!r.error){
    const before = new Set((at(g, seat).pitch || []).map(c => String(c.uid)));
    const fresh = (at(r.state, seat).pitch || []).filter(c => c && !before.has(String(c.uid))
      && (at(g, seat).hand || []).some(h => h && String(h.uid) === String(c.uid)));
    if(fresh.length) out.pitch = fresh.map(c => c.uid);
  }
  return out;
}
/* A sealed confirm's `cards` against the sheet: null when it matches (or a
   lean state's placeholder stands at the slot), else the refusal. */
function sealWhy(g, a){
  const p = g.prompt;
  if(a.pitch != null && (!Array.isArray(a.pitch) || a.pitch.some(u => u == null || typeof u === "object"))) return "the sealed pitch is not a list of cards";
  if(a.cards == null) return null;
  /* a veiled sheet seen from the other seat holds no cards to check against: its owner checked the answer */
  if(g.lean && p.veiled && p.cards == null) return Array.isArray(a.cards) && a.cards.every(u => u != null && typeof u !== "object") ? null : "the sealed answer is not a list of cards";
  const sel = p.sel || [];
  if(!Array.isArray(a.cards) || a.cards.length !== sel.length) return "the sealed answer names " + (Array.isArray(a.cards) ? a.cards.length : 0) + " cards for " + sel.length + " picks";
  for(let k = 0; k < sel.length; k++){
    const c = (p.cards || [])[sel[k]];
    if(!c) return "the sealed answer names a card the sheet does not hold";
    if(String(c.uid) === String(a.cards[k])) continue;
    if(g.lean && c.hidden === true && /^\?/.test(String(c.uid))) continue;
    return "the sealed answer names a card the sheet does not hold";
  }
  return null;
}
/* On a lean state, the named card replaces its placeholder in the sheet (it
   was revealed into its zone when the action arrived). */
function unseal(g, a){
  const p0 = g.prompt;
  /* A VEILED SHEET (no cards on this seat's copy) becomes the sheet of exactly the sealed pick: the named card where
     the reveal put it, else a placeholder of the searched zone standing for it (placeholders are interchangeable).
     No sealed pick = nothing taken. */
  if(g.lean && p0 && p0.veiled && p0.cards == null){
    const sd = at(g, p0.side || 0), zone = p0.zone || "hand", used = new Set(), cards = [];
    for(const u of (Array.isArray(a.cards) ? a.cards : [])){
      const pool = (sd[zone] || []).filter(c => c && !used.has(String(c.uid)));
      const c = pool.find(x => String(x.uid) === String(u)) || pool.find(x => x.hidden === true && /^\?/.test(String(x.uid)));
      if(c){ used.add(String(c.uid)); cards.push(c); }
    }
    return {...g, prompt: {...p0, cards, sel: cards.map((_, i) => i), min: 0, max: cards.length, optional: true}};
  }
  if(!g.lean || !Array.isArray(a.cards)) return g;
  const p = g.prompt, sd = at(g, p.side || 0), cards = (p.cards || []).slice();
  const find = u => ["hand", "deck", "pitch", "grave", "banish", "soul"].reduce((f, z) => f || (sd[z] || []).find(c => c && String(c.uid) === String(u)), null)
    || (sd.arsenal && String(sd.arsenal.uid) === String(u) ? sd.arsenal : null);
  let hit = false;
  (p.sel || []).forEach((i, k) => { const c = cards[i]; if(c && c.hidden === true && String(c.uid) !== String(a.cards[k])){ const r = find(a.cards[k]); if(r){ cards[i] = r; hit = true; } } });
  /* A PICK STILL A CARRIER (view.js `phCarrier`, "?0x": the sheet shows the foe's hidden cards, not their slots) and
     not revealed (Take Aim's Reload: a hand card set face down): a placeholder of the sheet's zone stands for it,
     placeholders being interchangeable — else the step moves a card the zone does not hold (the lean carry drill,
     azalea v viserai). */
  const used = new Set(cards.map(c => c && String(c.uid)));
  (p.sel || []).forEach(i => { const c = cards[i]; if(!c || c.hidden !== true || !/^\?\dx$/.test(String(c.uid)) || !p.zone) return;
    const r = (p.zone === "arsenal" ? [sd.arsenal] : (sd[p.zone] || [])).find(x => x && x.hidden === true && /^\?/.test(String(x.uid)) && !used.has(String(x.uid)));
    if(r){ used.add(String(r.uid)); cards[i] = r; hit = true; } });
  return hit ? {...g, prompt: {...p, cards}} : g;
}
/* THE REVEAL MESSAGE (M13 S2e, P5; view.js `revealsOf`). The cards a step turns
   public ride the action as `rv` ({owner, zone, i, card}, slots as they were
   before it). Stamped where every hidden card is whole (the referee; in the
   two-phone protocol, each card's owner sends its own); deterministic. A full
   state checks each entry against the real card at its slot (`revealWhy`); a
   lean state puts the foe's cards where their placeholders sit (`unreveal`)
   and then steps through them as the referee does. */
function reveals(g, a, seat){
  if(!a || !VW || !g || g.viewSeat != null) return a;
  const out = {...a}; delete out.rv;
  const r = reduce(g, out, seat);
  if(r.error) return a;
  const rv = VW.revealsOf(g, r.state);
  if(rv.length) out.rv = rv;
  return out;
}
/* EACH OWNER ITS OWN CARDS (M13 S2e part 2): on a LEAN state (`viewSeat` = the owner, its own side whole) the
   owner steps `a` (the foe's `rv` already on it, unrevealed first) and names only its OWN cards the step turns
   public. The actor stamps its part when it sends; the other seat answers with its part (a clash, a foe-deck
   banish: the round trip) before the actor steps. `rv` is then the two parts together. */
function ownReveals(g, a, seat){
  if(!a || !VW || !g || g.viewSeat == null) return [];
  /* before the re-view: a private look the step gives the FOE (`revealed._to`, Scout the Periphery) is masked
     from the owner's own view, but it is the owner who must send that card */
  const u = unreveal(g, a), r = PM.leanScope(() => reduceBody(u, a, seat));
  return r.error ? [] : VW.revealsOf(g, r.state, g.viewSeat);
}
function revealWhy(g, a){
  if(a.rv == null) return null;
  if(!Array.isArray(a.rv)) return "the reveal is not a list of cards";
  for(const r of a.rv){
    if(!r || (r.owner !== 0 && r.owner !== 1) || !r.card || r.card.uid == null) return "the reveal names no card";
    if(g.viewSeat != null) continue;   /* a lean seat cannot check its foe's slots: the S4 replay does */
    const sd = at(g, r.owner), c = r.zone === "arsenal" ? sd.arsenal : (sd[r.zone] || [])[r.i];
    if(!c || String(c.uid) !== String(r.card.uid)) return "the reveal names a card that is not at its slot";
  }
  return null;
}
function unreveal(g, a){
  if(!a || g.viewSeat == null || !VW) return g;
  let n = g;
  for(const r of (Array.isArray(a.rv) ? a.rv : [])) if(r && r.owner !== g.viewSeat && r.card){
    const sd = at(n, r.owner), c = r.zone === "arsenal" ? sd.arsenal : (sd[r.zone] || [])[r.i];
    if(c && VW.isPh(c)) n = VW.reveal(n, r);
    /* a slot of the foe's known-bottom block (its set shown, its order sorted: view.js `revealsOf`): the named card
       is in this deck somewhere, so the two swap and the set stays whole */
    else if(c && r.zone === "deck" && String(c.uid) !== String(r.card.uid)){
      const d = (sd.deck || []).slice(), k = d.findIndex(x => x && String(x.uid) === String(r.card.uid));
      if(k >= 0){ d[k] = c; d[r.i] = r.card; const sides = n.sides.slice(); sides[r.owner] = {...sd, deck: d}; n = {...n, sides}; }
    }
  }
  /* A FOE'S OPT (M13 S2, the lean carry drill, arakni v viseraibw: Pull from Beyond's opt, then a banish off the
     top): its sheet shows this seat carriers, but its cards ARE the deck's top slots, so the sheet takes those slots
     (a revealed one included); resolved from carriers, it would put them back over the card the reveal named. */
  const op = n.prompt;
  if(op && op.tag === "opt" && op.side !== g.viewSeat && Array.isArray(op.cards) && op.cards.some(c => c && /^\?\dx$/.test(String(c.uid)))){
    const dk = (at(n, op.side).deck || []);
    if(dk.length >= op.cards.length) n = {...n, prompt: {...op, cards: op.cards.map((c, i) => c && /^\?\dx$/.test(String(c.uid)) ? dk[i] : c)}};
  }
    /* a foe's pending lists its hidden candidates as carriers (view.js): the answer's card, now revealed, takes one */
  const p = n.pending, car = p && p.seat !== g.viewSeat ? "?" + p.seat + "x" : null;
  if(car && a.uid != null){
    for(const f of ["uids", "picked"]){
      const l = p[f];
      if(!Array.isArray(l) || l.some(u => String(u) === String(a.uid))) continue;
      const k = l.findIndex(u => String(u) === car);
      if(k >= 0){ n = {...n, pending: {...n.pending, [f]: l.map((u, j) => j === k ? a.uid : u)}}; break; }
    }
  }
  return n;
}
function autoAnswer(g, o){
  const p = g && g.prompt;
  if(!p) return null;
  const sd = at(g, p.side || 0);
  if(p.tag === "soak"){
    /* `o.cardPrice`: the seat policy's per-seat ask (ship/ai-misplays), see `soakPolicy` */
    const want = E.soakPolicy(p, sd, o && o.cardPrice ? {cardPrice: true} : null);
    for(let i = 0; i < (p.options || []).length; i++)
      if(want.indexOf(i) >= 0 && (p.sel || []).indexOf(i) < 0) return {t: "promptSel", i};
    return {t: "promptConfirm"};
  }
  if(p.tag === "pay")
    return p.choice == null
      ? {t: "promptChoose", choice: E.payPolicy(p, sd) ? "pay" : "decline"}
      : {t: "promptConfirm"};
  if(p.tag === "modal")  return p.choice == null ? {t: "promptChoose", choice: 0} : {t: "promptConfirm"};
  /* CR 1.4.5 makes a target mandatory, so there is no declining it. */
  if(p.tag === "target") return p.choice == null ? {t: "promptChoose", choice: 0} : {t: "promptConfirm"};
  if(p.tag === "pick"){
    /* A MULTI-TARGET SHEET'S ANSWER IS AN ASSIGNMENT, NOT A COUNT (v4.59).
       Taking the first `min` cards can cover ONE of two printed targets twice
       — two Runeblade attacks for Crown of Dichotomy — and `legal` then
       refuses the confirm. A refusal is always a bug in the policy
       (`sparring.js`'s own contract), and proposed again every tick it is
       v4.54's livelock. `promptMatchAssign` is the same body `promptReady`
       gates Confirm on, so the answer and the test cannot disagree.

       `want` cannot be null here: `buildPrompt` refuses to build an
       unsatisfiable sheet, which is drilled — so this asks for it rather than
       inventing a fallback for a state that cannot exist. */
    /* A CHOSEN DISCARD (v4.81) is answered the way the engine used to make
       it — the back of the hand — by the one body both boards' seat-1
       answers share, so the ladder measures the route and not a new policy. */
    /* AND A CHOSEN HAND BANISH (v7.33, J28: `foeBanish` now asks) the same way — the back of the hand, the
       card the engine took before it asked — and Boulder Drop's deck-top put (Alpha M6): `effects.victimPick`. */
    if(E.victimPick(p, g)){
      const want = PM.promptDiscardDefault(p);
      for(const i of want) if((p.sel || []).indexOf(i) < 0) return {t: "promptSel", i};
      return {t: "promptConfirm"};
    }
    if(p.filters){
      const want = PM.promptMatchAssign(p.cards || [], p.filters);
      if(want) for(const ci of want)
        if((p.sel || []).indexOf(ci) < 0) return {t: "promptSel", i: ci};
    } else if((p.sel || []).length < (p.min || 0)){
      for(let i = 0; i < (p.cards || []).length; i++)
        if((p.sel || []).indexOf(i) < 0) return {t: "promptSel", i};
    } else if(!(p.sel || []).length){
      const k = freePick(p), cs = p.cards || [];
      if(k && cs.length){
        let best = 0;
        for(let i = 1; i < cs.length; i++){
          const a = cs[i], c = cs[best];
          const pa = a.power || 0, pc = c.power || 0;
          if(pa > pc || (pa === pc && String(a.uid) < String(c.uid))) best = i;
        }
        return {t: "promptSel", i: best};
      }
    }
    return {t: "promptConfirm"};
  }
  /* AN ALLOCATION IS TAKEN IN FULL, AND THAT IS A MEASUREMENT (v4.44).
     v4.24's standing rule is to DECLINE a price this policy cannot weigh,
     and an allocation has NO price: the card is already paid for and
     nothing in the pool spends the counter. Measured over 797 records —
     nine cards read a `+1{p}` counter and not one spends it as a cost;
     the only two that REMOVE any are idle-wipe schedules (Dawnblade's own
     and Glisten's second sentence), which take them whether they were
     placed or not. So placing fewer is strictly dominated, which is
     v4.23's reprieve read one counter over — and the fallthrough below
     would have placed NONE, leaving the whole route with no caller
     (v3.50, five outings).

     WHERE THEY GO IS PRINTED NUMBERS AND A TOTAL ORDER. A counter is
     spent by a SWING, so they concentrate on the highest printed power —
     the weapon this policy would attack with first — and ties break on
     uid, because a ranking that leaves ties unbroken is a desync waiting
     for two equal permanents (v2.46). Spreading them instead is a
     judgement about a board this policy cannot read. */
  if(p.tag === "alloc"){
    const sel = p.sel || [], cards = p.cards || [];
    if(sel.length >= (p.max || 0) || !cards.length) return {t: "promptConfirm"};
    let best = 0;
    for(let i = 1; i < cards.length; i++){
      const a = cards[i], c = cards[best];
      const pa = a.power || 0, pc = c.power || 0;
      if(pa > pc || (pa === pc && (a.uid || 0) < (c.uid || 0))) best = i;
    }
    return {t: "promptSel", i: best};
  }
  return {t: "promptConfirm"};
}

/* THE CONTEXT, BUILT FRESH PER CALL. `cell` is the uid counter; the
   caller writes it back. Nothing here reads a card's text: every entry is
   an accessor, a stamp or an adapter. */
function effectsFor(g){
  const cell = {n: g.tokSeq || 0};
  return {fx: E.makeEffects(buildCtx(() => cell)), cell};
}
/* THE CONTEXT, BUILT ONCE PER DATABASE (engine perf). `makeEffects` closes
   ~9,000 lines of card semantics, and building it on every call was the
   biggest steady cost of the AI's search and the UI's readers. Nothing in the
   context depends on the state except the uid counter, so the shared `fx`
   reads the CURRENT cell through `_curCell`, and `withFx` is the one place
   that points it at a fresh cell and puts the previous one back (try/finally),
   so a nested call can never leak its counter into the outer call. */
let _curCell = null, _fxMemo = null;
function sharedFx(){
  const db = getDb();
  if(!_fxMemo || _fxMemo.db !== db) _fxMemo = {db, fx: E.makeEffects(buildCtx(() => _curCell))};
  return _fxMemo.fx;
}
function withFx(g, body){
  const fx = sharedFx(), prev = _curCell, cell = {n: g.tokSeq || 0};
  _curCell = cell;
  try { return body(fx, cell); }
  finally { _curCell = prev; }
}
function buildCtx(cellOf){
  /* THE SECOND DEAD READER (v3.82). This is the `gy` the card semantics
     are handed, and it carried its own copy of the same reminder-text
     regex — so BOTH of judge's graveyard paths dropped nothing. Three
     descriptions of one rule across two files, two of them matching
     nothing on any of the 797 records. */
  const stamp = (turn, cards, disc) => cards
    .filter(c => c && !PR.ceasesToExist(c))   /* ephemeral AND tokens (v5.16) */
    .map(PR.offArenaFace)                          /* an awakened figment files as the figment (v6.47) */
    .map(c => disc ? {...c, _gy: turn, _disc: true} : {...c, _gy: turn});
  const ctx = {
    L: say,
    act, foe, actorOf, bAct,
    bFoe: g2 => bOf(g2, P.other(actorOf(g2))),
    actMut: n => mutAt(n, actorOf(n)),
    foeMut: n => mutAt(n, P.other(actorOf(n))),
    db: getDb(),
    gy:     (turn, ...cards) => stamp(turn, cards, false),
    gyDisc: (turn, ...cards) => stamp(turn, cards, true),
    /* "you've DISCARDED a card with 6 or more {p} this turn" — a discard,
       not a graveyard census. An attack reaches the graveyard AT
       DECLARATION, so without `_disc` any 6-power attack already played
       satisfies the condition, and one satisfies it for itself. */
    had6ThisTurn: E.had6ThisTurn,   /* one body, both contexts (v4.90) */
    mkRune: (g2, count) => {
      if(!(count > 0)) return g2;
      const tok = runeCard();
      if(!tok) return say(g2, "Runechant: the token is not in the card database — none created.");
      let n = GM.addRunechants(g2, actorOf(g2), count, tok, () => ++cellOf().n);
      const h = mutAt(n, actorOf(n));
      /* "played or CREATED an aura this turn" reads both of these. */
      h.hist = {...h.hist, made: (h.hist.made || 0) + count, aura: (h.hist.aura || 0) + count};
      return n;
    },
    openPrompt,
    askWard: true,   /* which ward goes is asked at the table (J284, effects.js `wardWait`) */
    tokSeq: () => ++cellOf().n,
    typeAbbr: GM.typeAbbr,
    winCheck: g2 => winCheck(g2)
  };
  return ctx;
}

/* Run a body of card semantics and put the uid counter back on the state.
   Every call into effects.js goes through here, so the counter cannot be
   dropped by one caller and kept by another. */
function withEffects(g, body){
  return withFx(g, (fx, cell) => settleOut(g, cell, body(fx, {...g})));
}
function settleOut(g, cell, out){
  if(out == null) return g;
  const back = s => s.tokSeq === cell.n ? s : {...s, tokSeq: cell.n};
  /* Some pieces report a number alongside the state (`linkPumps` returns
     the attack's total, `linkPayload` the total it actually dealt), so the
     shape is `{game, …}` rather than a bare state. Carry it through. */
  return out.game ? {...out, game: back(out.game)} : back(out);
}

/* ---- the match --------------------------------------------------------
   Two heroes, two builds, one seeded stream. No seat is privileged and
   there is no branch for "the opponent": seat 0 and seat 1 are the same
   construction with different arguments, which is the whole contract. */
/* THE START-OF-GAME PROCEDURE, in its order. CR 4.1.1: "Players do not get priority during the
   start-of-game procedure" — `P.seat` (via makeGame) opens with priority null, and only `toPhase(.., "action")` below
   grants it. CR 4.1.2: each hero is placed face up (`hero`, `hp`, `int` from the build). CR 4.1.3: the first-turn-player
   is chosen before this runs (the throw, rps.js / lobby.js) and arrives as `first`. CR 4.1.6: the build's `deck` is the
   seat's deck. CR 4.1.2a / 4.1.6b / 4.1.8c: a hero's meta-static start (Dash's item into the arena, Fai's Phoenix Flame
   into the graveyard; build.js reads both off the printed line) is placed face up here, out of the deck. CR 4.1.10:
   "each player draws cards up to their hero's intellect and the first turn-player begins their Start Phase" — `hand`
   is the top `int` cards. No pool card prints a start-of-the-game trigger (tools/approx.js records it). */
function newMatch(o){
  o = o || {};
  const builds = o.builds || [];
  const first = o.first != null ? o.first : 0;

  const sides = [0, 1].map(i => {
    const b = builds[i] || {};
    const int = b.int != null ? b.int : 4;
    /* DASH'S PREGAME ITEM ENTERS LIKE ANY PERMANENT (v5.13) — its counters
       and its clock, off its own text. `placeStartItem` is the one body. */
    return E.placeStartItem(S.makeSide({
      id: i,
      name: (o.names && o.names[i]) || ("Seat " + i),
      /* asked to order its pitch at the end phase's (c) (CR 4.4.3c): the page sets it for a person's seat */
      askPitch: !!(o.askPitch && o.askPitch[i]),
      /* THE HERO STARTS IN ITS HERO ZONE (P5f3): one card, held by name (the build's `HZOOM` is the card), its soul
         the seat's `soul` list beside it, empty at the start.
         CR 3.11.2 (verbatim): "A hero zone can only contain one card, with the type hero, and zero or more cards in the
            hero's soul."
         CR 3.11.4 (verbatim): "A player must start the game with their hero card in their hero zone."
         CR 3.11.5 (verbatim): "A hero's soul refers to the collection of sub-objects under the hero card." */
      /* THE HERO STARTS IN ITS ZONE (P5g1). Driven in test/cr8a.test.js.
         CR 8.1.5a (verbatim): "A player starts the game with their hero card as a permanent in their hero zone." */
      hero: b.HZOOM ? b.HZOOM.name : null,
      heroKey: (o.heroKeys && o.heroKeys[i]) || null,
      hp: b.hp != null ? b.hp : 20, maxHp: b.hp != null ? b.hp : 20,
      int, baseInt: int,
      deck: (b.deck || []).slice(int),
      hand: (b.deck || []).slice(0, int),
      gear: b.gear || [],
      board: [],
      /* FAI'S PREGAME GRAVEYARD START (v3.86), beside Dash's arena one.
         `build.js` splices the card out of the deck and stamps `_gy: 0`,
         so it is here rather than being re-derived: one place decides
         which card, both boards place it. */
      grave: b.startGrave ? [b.startGrave] : [],
      shuf: b.shuf || null
    }), b.startItem);
  });

  /* THE BUILD'S `deck` AND `gear` ARE CONSTRUCTION INPUTS, NOT STATE.
     They have just been dealt into `sides[i]`, so retaining them puts
     the same 43 cards in the game object TWICE — dead to every rule
     (nothing reads a build's deck; `bAct` exists for the passives) and
     ruinous on a wire: they were 62KB of a 67KB opening snapshot, which
     a WebRTC data channel drops without an error. The guest then sat in
     `handshaking` forever holding a board that looked perfectly correct,
     because it had built the same opening itself.

     What a build is kept FOR is the printed passives a rules site reads
     through `bAct` — Viserai's rite, Gravy Bones's watery grave — plus
     the hero records the effects port will want. Those are small. */
  /* AND THE HERO RECORD'S PER-SET ART MAP (`prs`, v6.47) is a construction input too: `cards.pickArt`
     reads it while the build is made (HZOOM's art) and no rule reads it after. It was 400–600 bytes per
     seat, and a new passive (Prism's) took the worst opening (Iyslander v Blaze) 13 bytes over the
     data-channel budget. `pr` stays: `build.facesOf` reads it at a traverse. */
  /* AND `pr` KEEPS ONLY WHAT IS READ (v6.49): `facesOf` asks which print codes the hero has and
     whether each one's image is a back face (`isBackImg`), and `heroAbilities` reads `_first` for
     HZOOM's art when an Agent goes home to its brood. Every other URL (~90 bytes a code, 400–500 a
     seat) shrinks to "" or a "_BACK" marker the same reader answers identically. */
  const slimPr = pr => Object.fromEntries(Object.keys(pr).map(k =>
    [k, k === "_first" ? pr[k] : BD.isBackImg(pr[k]) ? "_BACK.webp" : ""]));
  /* `startGrave` is a COPY of a dealt card, read only above: nulled in the game (M13 S2, lean spike) — it can
     follow its card back into a hidden hand, so a view would hide it, then show it again once played, a toggle a
     lean seat cannot reproduce */
  const rulesBuild = b => { const {deck, gear, startGrave, shuf, ...rest} = b || {};   /* `shuf` is the seat's private stream (M13 S3c): dealt into its side, never a game key both seats see */
    rest.startGrave = null;   /* the key stays (build.js PASSIVES census); its card does not */
    if(rest.heroRec && rest.heroRec.prs){ const {prs, ...hr} = rest.heroRec; rest.heroRec = hr; }
    if(rest.heroRec && rest.heroRec.pr) rest.heroRec = {...rest.heroRec, pr: slimPr(rest.heroRec.pr)};
    return rest; };

  let g = S.makeGame({sides, firstPlayer: first, rng: o.rng, seed: o.seed});
  g = {...g, builds: builds.map(rulesBuild), tokSeq: o.tokSeq || 0, actor: first};
  g = say(g, at(g, first).name + " takes the first turn.");
  /* CR 4.3.2 — the action point is issued on ENTERING the action phase,
     and toPhase is the only place that ever happens. */
  return P.toPhase(g, "action");
}

/* ---- the interaction states -------------------------------------------
   The trainer carries eight `mode` strings that conflate two unrelated
   things: which CR phase/step the game is in, and which half-finished
   interaction the acting seat is inside. Those come apart here.

   `phase`/`step`/`priority` are the CR machine and belong to priority.js.
   `pending` is an interaction — a payment being assembled, a boost being
   offered — and it belongs to ONE seat. While it is set, that seat may
   only finish or abandon it, and the other seat may do nothing at all.
   The CR has no "pay step"; this is a UI affordance and is modelled as
   one, which is why it is not a phase. */
const pendingOf = g => g.pending || null;
const blockedBy = (g, seat) => {
  const p = pendingOf(g);
  if(!p) return null;
  return p.seat === seat ? null : at(g, p.seat).name + " is mid-decision";
};

/* ---- WHO THE GAME IS WAITING ON (S5.2: the hosted table's forfeit clock reads it) -----------------------------------
   One reader, READ-ONLY, over the full game: the seat whose decision is pending right now, or null when the game waits on nobody. The order is
   the order `legal` refuses in: a pending cost or question (`pending.seat`: a card is mid-play), then a live sheet (`prompt.side`, a sheet
   stops the game for both seats and only its side may answer), then the end-phase arsenal choice (`arsenalFor`), then PRIORITY (`priority.holder`).
   NOBODY: the game is over; or priority is null with no pending question, sheet or arsenal choice (the start and end phases and the close step,
   where the engine walks on by itself, CR 7.7.1). BOTH never happens here: the one moment both seats may act, declaring defenders (CR 7.3.2),
   is not a priority action, and the turn-player, who holds priority in the defend step (CR 7.3.3), is the one the engine waits on (it may pass
   once the defender has declared, and the defender's own priority follows). This asks no card text and writes nothing. */
const waitingOn = g => {
  if(!g || g.over) return null;
  const p = pendingOf(g);
  if(p && (p.seat === 0 || p.seat === 1)) return p.seat;
  if(g.prompt){ const s = g.prompt.side || 0; return s === 1 ? 1 : 0; }
  if(g.phase === "end" && (g.arsenalFor === 0 || g.arsenalFor === 1)) return g.arsenalFor;
  if(g.phase === "end" && (g.pitchFor === 0 || g.pitchFor === 1)) return g.pitchFor;
  const h = P.holder(g);
  return h === 0 || h === 1 ? h : null;
};

/* ---- WHAT THE GAME DOES FOR A SEAT WHOSE TIME IS GONE (docs/MULTIPLAYER.md 2.2, step B1) -----------------------------
   One ORDINARY action, the plainest one there is, for whatever the game waits on `seat` for; null when it waits on somebody
   else. It is no policy: it reads no card, weighs nothing and uses nothing the seat holds. A price is never paid, an optional
   question is "no", a question that must be answered takes the first legal answer in the order the sheet shows it, the pitch
   order is the order pitched, and a turn is simply ended. Asked again on the state it makes, it always comes to an end
   (engine/clock.js `playDefault`; test/clock.test.js drives it through every hero's games). */
const PENDING_NO = {
  pay: () => [{t: "payCancel"}],          abtarget: () => [{t: "payCancel"}],
  boost: () => [{t: "boost", yes: false}], addPay: () => [{t: "addPay", yes: false}],
  fuse: () => [{t: "fuse", uid: null}],    charge: () => [{t: "charge", uid: null}],
  bancost: () => [{t: "bancost", uid: null}],
  split: () => [0, 1, "both"].map(half => ({t: "split", half})),
  xval: () => [{t: "xval", x: 0}],
  discost: p => (p.uids || []).map(uid => ({t: "discost", uid})),
  soulcost: p => (p.uids || []).map(uid => ({t: "soulcost", uid})),
  boardcost: p => (p.uids || []).map(uid => ({t: "boardcost", uid})),
  usurp: p => (p.uids || []).map(uid => ({t: "usurp", uid}))
};
function promptNo(p){
  const sel = p.sel || [], done = {t: "promptConfirm"};
  if(p.tag === "pay") return p.choice === "decline" ? done : {t: "promptChoose", choice: "decline"};
  if(p.tag === "modal" || p.tag === "target"){
    const want = p.tag === "modal" && p.optional ? "decline" : p.choice == null ? 0 : p.choice;
    return p.choice === want ? done : {t: "promptChoose", choice: want};
  }
  /* a barrier chosen and not yet paid for is a payment: taken back like any other */
  if(p.tag === "soak") return sel.length ? {t: "promptSel", i: sel[0]} : done;
  if(p.tag === "alloc") return sel.length ? {t: "promptDecline"} : done;
  if(p.tag === "pick"){
    const cards = p.cards || [], min = p.min || 0;
    const want = p.filters ? PM.promptMatchAssign(cards, p.filters) || [] : null;
    const extra = want ? sel.find(i => want.indexOf(i) < 0) : sel.length > min ? sel[sel.length - 1] : undefined;
    if(extra !== undefined) return {t: "promptSel", i: extra};
    const need = want ? want.find(i => sel.indexOf(i) < 0) : sel.length < min ? cards.findIndex((c, i) => sel.indexOf(i) < 0) : undefined;
    return need !== undefined && need >= 0 ? {t: "promptSel", i: need} : done;
  }
  return done;   /* an opt, a reveal: the cards as they lie */
}
function defaultFor(g, seat){
  if(waitingOn(g) !== seat || seat == null) return null;
  const first = list => list.find(a => legal(g, a, seat) === null) || null;
  const p = pendingOf(g);
  if(p) return first((PENDING_NO[p.kind] || (() => []))(p));
  if(g.prompt) return first([promptNo(g.prompt)]);
  if(g.phase === "end" && g.arsenalFor === seat) return first([{t: "arsenal", uid: null}]);
  if(g.phase === "end" && g.pitchFor === seat) return first([{t: "pitchOrder", uids: (at(g, seat).pitch || []).map(c => c.uid)}]);
  return first([{t: "endTurn"}, {t: "pass"}]);
}

/* ---- legality ---------------------------------------------------------
   Null when legal, else the reason. Two properties earn it its own
   function: a guest calls it before sending so an illegal tap never
   leaves the phone, and the sequencer calls it again before committing so
   a stale or buggy guest cannot push a bad action into the shared log.
   One predicate, both ends.

   It never restates a priority rule. Everything about who may act comes
   from priority.js; this asks only the zone and cost questions that
   module deliberately owns nothing about. */
/* A REFUSAL THAT HIDES THE WAY OUT IS HALF A LESSON (J38, v7.45). Dorinthea's
   hero ability freed Dawnblade for a second swing, the seat had an action
   point, no card in hand and no resource — and Blossom of Spring still on
   the board ("Action - Destroy this: Gain {r}. Go again"). "You cannot raise
   it" was true of that instant and read as "the swing is gone". This names
   another piece of your own whose ability, legal now, reads a resource gain
   (its parsed `res` op — the card's text, never its name). */
function raiseHint(g, sd, seat, piece){
  if(g && g._raiseHint) return "";
  const outs = [];
  for(const x of (sd.gear || [])){
    if(!x || x === piece || x.destroyed || !x.powCard) continue;
    const ops = (PR.fxParse(x.powCard).ops || []);
    if(!ops.some(o => o && o[0] === "res" && o[1] > 0)) continue;
    const why = legal({...g, _raiseHint: true}, {t: "activate", uid: "gp" + x.uid}, seat);
    if(!why) outs.push(x.name);
  }
  return outs.length ? " yet — " + outs.join(" or ") + " can gain a resource first" : "";
}

/* a lean state is judged inside the lean pool (`prompts.js leanScope`) */
function legal(g, a, seat){ return g && g.lean ? PM.leanScope(() => legalBody(g, a, seat)) : legalBody(g, a, seat); }
function legalBody(g, a, seat){
  if(!g || !a) return "no action";
  if(g.over) return "the game is over";   /* CR 4.5.1: "A game ends immediately" */
  if(seat !== 0 && seat !== 1) return "no such seat";
  if(ACTIONS.indexOf(a.t) < 0) return "unknown action: " + a.t;
  if(a.t === "concede" || a.t === "timeout") return null;
  { const w = revealWhy(g, a); if(w) return w; }
  /* THE PITCH ORDER IS CHOSEN AT THE END PHASE'S STEP (c), AND ONLY THEN (user, 2026-11-30: "the pitch reordering needs to happen at
     the end step and only then - check the rules to verify"; v7.30 let it be rewritten at any moment, which the CR does not give).
     CR 4.4.3c, verbatim: "Each player puts all cards in their pitch zone (if any) on the bottom of their deck in any order.
     [8.5.15] The order cards are put on the bottom of the deck this way is hidden information." The order is a choice made AS the
     cards go under, inside the end-of-turn procedure, where CR 4.4.1 gives nobody priority. So the engine ASKS at (c) — a seat whose
     side carries `askPitch` (a person's seat) and whose zone holds two or more cards that are not all alike — and waits on that
     seat alone (`pitchFor`, beside `arsenalFor`); every other seat's zone goes under in the order it was pitched. The answer names
     the order; nothing else is legal while it is awaited. engine/view.js hides the order from the other seat (PITCH_ORDER_PUBLIC). */
  if(a.t === "pitchOrder"){
    if(g.phase !== "end" || g.pitchFor !== seat) return "the pitch zone is put in order at the end of the turn, when it goes under the deck";
    const pz = at(g, seat).pitch || [], u = a.uids;
    if(!Array.isArray(u) || u.length !== pz.length) return "name every card in your pitch zone once";
    const key = xs => xs.map(String).sort().join("|");
    if(key(u) !== key(pz.map(c => c && c.uid))) return "name every card in your pitch zone once";
    return null;
  }
  if(g.phase === "end" && (g.pitchFor === 0 || g.pitchFor === 1))
    return g.pitchFor === seat ? "put your pitch zone in order first" : at(g, g.pitchFor).name + " is putting their pitch zone in order";

  const busy = blockedBy(g, seat);
  if(busy) return busy;

  /* A LIVE SHEET STOPS THE GAME UNTIL IT IS ANSWERED, and it stops it for
     BOTH seats. The asked seat may only answer; the other may do nothing,
     because whatever is waiting on the answer is mid-resolution. This is
     the same shape as `pending`, and for the same reason: letting play
     continue around it is how a deferred payload gets abandoned. */
  if(g.prompt){
    if(PROMPT_ACTIONS.indexOf(a.t) < 0)
      return at(g, g.prompt.side || 0).name + " is answering " + (g.prompt.src || "a prompt");
    if(seat !== (g.prompt.side || 0)) return "that sheet is not addressed to you";
    if(a.t === "promptConfirm" && !PM.promptReady(g.prompt))
      return "the sheet is not answered yet";
    /* every sheet, not only a lean one (M13 S2): a veiled hand gets the pay sheet even when it cannot reach the
       cost (effects.js `selfPayOr`), and a "pay" it cannot raise must not dodge the penalty for free */
    if(a.t === "promptConfirm"){ const w = sheetReachWhy(g, g.prompt); if(w) return w; }
    /* and refused where it is CHOSEN: a sheet that cannot be confirmed must not take the answer (chaos, v7.74) */
    if(a.t === "promptChoose" && g.prompt.tag === "pay" && a.choice === "pay"){ const w = sheetReachWhy(g, {...g.prompt, choice: "pay"}); if(w) return w; }
    if(a.t === "promptConfirm") return sealWhy(g, a);
    return null;
  }
  if(PROMPT_ACTIONS.indexOf(a.t) >= 0) return "there is no sheet to answer";

  const p = pendingOf(g);

  /* Inside a payment nothing else is legal, including for the seat that
     opened it. Letting a second play start mid-payment is how a pitch
     selection came to be inherited by the next payment (v2.19). */
  if(p && p.kind === "pay"){
    if(["paySel", "payConfirm", "payCancel"].indexOf(a.t) < 0)
      return "finish paying for " + p.card.name + " first";
    if(a.t === "paySel"){
      if(find(at(g, seat).hand, a.uid) < 0) return "card is not in hand";
      if(a.uid === p.card.uid) return "a card cannot pitch for itself";
      /* …nor a card declared as a defender (v5.04): it is on the chain,
         and pitched it would both block and pay. */
      if(PR.isDeclaredDefender(at(g, seat), a.uid))
        return at(g, seat).hand[find(at(g, seat).hand, a.uid)].name + " is defending — it cannot be pitched";
      /* …nor the card already declared for a discard cost (v4.87): pitched,
         the cost it was named for has nothing left to spend. */
      if(g._discCostUid != null && a.uid === g._discCostUid) return "that card is already spent on the discard";
      return null;
    }
    /* AN ASSET-COST IS PAID IN FULL OR NOT AT ALL (P5d3): the payment confirms only when what is floating plus what
       is pitched reaches the cost, and a Chi cost only when the Chi part does; short, it is refused, and `payCancel`
       returns the play to where it began. Driven in test/cr1d.test.js and test/chi.test.js.
       CR 1.14.1 (verbatim): "A cost is the requirement of payment from a player incurred by playing a card,
          activating an ability, or resolving/applying an effect. A cost requires the payment of assets (asset-costs)
          and/or the successful resolution of effects (effect-costs)."
       CR 1.14.2 (verbatim): "An asset-cost is a cost that requires the payment of one or more assets. To pay an
          asset-cost as a player, the player must have or gain assets of the appropriate type equal to, or greater
          than, the cost to be paid; then those the asset-cost amounts are subtracted from the player's assets and the
          cost is considered paid."
       CR 1.14.2b (verbatim): "If a player does not have enough assets and does not gain any additional assets to pay
          an asset-cost, the cost cannot be paid and the game state is reversed to before the cost is paid. If the
          asset-cost is mandatory and part of another action, the entire action is reversed.."
       CR 1.14.2c (verbatim): "To pay a chi point cost, the player must use chi points. If they have fewer chi points
          than required, the player may pitch cards one at a time until they have enough chi points to pay the cost."
       CR 1.14.2d (verbatim): "To pay a resource point cost, the player must use resource points and chi points. If
          they have fewer resource points and chi points than required, the player may pitch cards one at a time until
          they have enough resource points and chi points to pay the cost, then the cost is paid. The player must use
          all of their chi points before using any of their resource points to pay a resource point cost." */
    if(a.t === "payConfirm"){
      const have = at(g, seat).res + paySum(at(g, seat));
      if(have < p.need) return "still " + (p.need - have) + " short";
      /* AND A CHI COST ASKS A SECOND QUESTION OF THE SAME SELECTION
         (v4.54): not only how MUCH was pitched but how much of it is Chi.
         RE-DERIVED off the card rather than carried on `pending`, so the
         wire shape does not move and the offer, the legality and the
         charge cannot disagree (v4.27's fusion re-derivation). */
      const _ch = PR.abChiCost(p.card);
      if(_ch){
        const sd = at(g, seat);
        const _sel = (sd.paySel || []).map(u => (sd.hand || []).find(x => x.uid === u)).filter(Boolean);
        const _hv = PR.chiFloating(sd) + PR.chiSum(_sel);
        if(_hv < _ch) return "still " + (_ch - _hv) + " Chi short — only a Chi pays a Chi cost";
      }
      /* AND A PITCH THAT SPENDS THE CARDS AN ADDITIONAL DISCARD NEEDS IS
         REFUSED (v4.91). `legal` asked whether SOME payment leaves enough
         behind; this asks whether THIS one does, so Savage Feast cannot be
         paid for with the last card in hand and then discard nothing. The
         played card is still in hand while it is paid for, so it is not
         counted among the cards left. */
      { const ac = PR.fxParse(p.card).addCost;
        if(ac && ac.discard){
          const sd = at(g, seat), sel = sd.paySel || [];
          const left = (sd.hand || []).filter(x => x.uid !== p.card.uid && sel.indexOf(x.uid) < 0).length;
          if(left < ac.discard)
            return "that pitch leaves " + (left || "no") + " card" + (left === 1 ? "" : "s")
                 + " for " + p.card.name + "'s additional discard of " + ac.discard;
        } }
      /* AND NO CARD IS PITCHED PAST THE COST (v4.93) — the ruling's "you
         cannot pitch to bank resources", applied to how MUCH a payment may
         take as well as WHEN one opens. `parser.pitchExcessWhy` is the one
         reader and the trainer's `confirmPay` asks it too. */
      { const sd = at(g, seat);
        const _sel = (sd.paySel || []).map(u => (sd.hand || []).find(x => x.uid === u)).filter(Boolean);
        const ex = PR.pitchExcessWhy(sd, _sel, p.need, PR.abChiCost(p.card));
        if(ex) return ex; }
      return null;
    }
    return null;
  }
  /* THE BOOST QUESTION STOPS THE GAME THE SAME WAY A PAYMENT DOES, and for
     the same reason: an additional cost is part of playing the card, so
     the card is mid-play until it is answered. There is no cancel — the
     play is already committed by this point, and "no" is a complete
     answer to "you may". */
  if(p && p.kind === "split"){
    if(a.t !== "split") return "declare which half of " + p.card.name + " first";
    if([0, 1, "both"].indexOf(a.half) < 0) return "that is not a half of this card";
    if(a.half === "both" && !PR.hasKw(p.card, "meld"))
      return p.card.name + " has no meld — one half or the other";
    /* AND THE DECLARED HALF MUST FIT THE WINDOW IT IS BEING PLAYED IN.
       An Action half cannot be declared during a reaction window just
       because the card was offered there for its Instant half — the
       offer is the UNION, the declaration is one of them. */
    { const hs = PR.splitHalves(p.card) || [];
      const w = cardWindows(p.card, a.half);
      if(!P.speedAllowed(g, seat).some(x => w.indexOf(x) >= 0)){
        const nm = a.half === "both" ? "melding " + p.card.name
                 : (hs[a.half] || {}).name || "that half";
        return nm + " is an " + w.join("/") + " — not legal in this window";
      } }
    return null;
  }
  if(a.t === "split") return "nothing is asking which half";
  /* X IS AN INTEGER THE SEAT CAN PAY FOR (v4.72). The bound is carried on
     the pending — computed when the question was asked, off the same
     ceiling a payment would reach — so a wire answer past it is refused
     rather than opening a payment nobody can finish. */
  /* X IS DEFINED HERE (P5d3): a card whose cost prints X carries it undefined until the seat declares it, and the
     declaration is a whole number from 0 to what the seat can pay. Driven in test/iceeternal.test.js.
     CR 1.12.1b (verbatim): "If a rule or effect requires a player to choose a number, the number selected must be a
        non-negative integer - zero and above. If it requires the player to choose "up to" a number, the number
        selected must be between zero and the specified number, inclusive."
     CR 1.12.2 (verbatim): "The letter X is used to represent a value that starts undefined and is defined later by a
        rule or effect." */
  if(p && p.kind === "xval"){
    if(a.t !== "xval") return "declare X for " + p.card.name + " first";
    /* a null bound: a lean seat's copy of its FOE's question (view.js withholds the owner's reach); the owner
       checked it, the S4 replay checks it again */
    if(!Number.isInteger(a.x) || a.x < 0 || (p.max != null && a.x > p.max))
      return "X must be a whole number from 0 to " + p.max;
    return null;
  }
  if(a.t === "xval") return "nothing is asking for X";
  /* WHICH CARD THE DISCARD COST SPENDS (v4.85). The candidates ride on the
     pending, taken off `discCostChoice` when the question was asked, so a
     wire answer naming anything else is refused rather than paying with a
     card the cost cannot spend. */
  if(p && p.kind === "discost"){
    if(a.t !== "discost") return "choose which card " + p.card.name + " discards first";
    if(p.uids == null && g.lean) return a.uid != null && typeof a.uid !== "object" ? null : "that card is not one the cost can spend";
    if((p.uids || []).indexOf(a.uid) < 0) return "that card is not one the cost can spend";
    return null;
  }
  if(a.t === "discost") return "nothing is asking which card to discard";
  /* WHICH SOUL CARD THE SOUL COST BANISHES (v5.59). The candidates ride on
     the pending, taken off `soulCostChoice` when the question was asked, so
     a wire answer naming a card that is not in the soul, or one already
     chosen for this cost, is refused rather than banished. */
  if(p && p.kind === "soulcost"){
    if(a.t !== "soulcost") return "choose which soul card " + p.card.name + " banishes first";
    if((p.uids || []).indexOf(a.uid) < 0) return "that card is not one the cost can banish";
    return null;
  }
  if(a.t === "soulcost") return "nothing is asking which soul card to banish";
  /* WHICH PERMANENT A DESTROY COST TAKES (v6.66) — the candidates ride on the
     pending, off `parser.boardCostOffer` when the question was asked. A cost,
     not a "you may": no decline. */
  if(p && p.kind === "boardcost"){
    if(a.t !== "boardcost") return "choose which " + (p.name || "permanent") + " " + p.card.name + " destroys first";
    if((p.uids || []).indexOf(a.uid) < 0) return "that is not a " + (p.name || "permanent") + " the cost can destroy";
    return null;
  }
  if(a.t === "boardcost") return "nothing is asking which permanent to destroy";
  /* WHICH RUNECHANT USURP DESTROYS (v6.42). The candidates ride on the
     pending, off `parser.usurpOffer` when the question was asked. "If able"
     is not "you may" (CR 8.3.49), so there is no decline: a null or a uid
     off the offer is refused. */
  if(p && p.kind === "usurp"){
    if(a.t !== "usurp") return "choose which Runechant " + p.card.name + " usurps first";
    if((p.uids || []).indexOf(a.uid) < 0) return "that is not a Runechant the cost can destroy";
    return null;
  }
  if(a.t === "usurp") return "nothing is asking which Runechant to usurp";
  /* AN OPTIONAL GRAVEYARD BANISH COST (v6.43). "You may": null declines; a
     uid must be one the offer named when the question was asked. */
  if(p && p.kind === "bancost"){
    if(a.t !== "bancost") return "answer the additional cost for " + p.card.name + " first";
    if(a.uid != null && (p.uids || []).indexOf(a.uid) < 0) return "that card can't pay the additional cost";
    return null;
  }
  if(a.t === "bancost") return "nothing is asking for an additional cost";
  /* THE TARGET AN ACTIVATED ABILITY DECLARES (v5.72). The candidates ride on
     the pending, taken off the same pool the activation's legality asked, so
     a wire answer naming anything else is refused rather than declared. A
     declaration may be WITHDRAWN while nothing has been paid: `payCancel`. */
  if(p && p.kind === "abtarget"){
    if(a.t === "payCancel") return null;
    if(a.t !== "abtarget") return "declare the target of " + String(p.card.name).replace(/ — (?:ability|hero power)$/, "") + " first";
    if((p.uids || []).indexOf(a.uid) < 0) return "that is not a legal target for " + String(p.card.name).replace(/ — (?:ability|hero power)$/, "");
    return null;
  }
  if(a.t === "abtarget") return "nothing is asking for a target";
  if(p && p.kind === "addPay"){
    /* NO SEAT TEST HERE. A `pending` belongs to ONE seat and the general
       gate above this block already refuses the other with "Opponent is
       mid-decision" — a second test would be a gate that gates nothing,
       which is the shape this project keeps finding (v3.30's
       `nextTurnDebuff >= 0`). Verified by asking as the wrong seat. */
    if(a.t !== "addPay") return "answer the additional cost for " + p.card.name + " first";
    return null;
  }
  if(a.t === "addPay") return "nothing is asking for an additional cost";
  if(p && p.kind === "boost"){
    if(a.t !== "boost") return "answer boost for " + p.card.name + " first";
    return null;
  }
  if(a.t === "boost") return "nothing to boost";
  if(p && p.kind === "fuse"){
    if(a.t !== "fuse") return "answer the fusion reveal for " + p.card.name + " first";
    /* NULL IS THE DECLINE and is always legal — the printed line says
       "YOU MAY". A uid that is not on the offer is REFUSED rather than
       silently treated as a decline, because `legal` and `reduce` must
       agree about what a seat may send (fuzz.test.js), and a guest that
       sends a card it cannot reveal should be told so. */
    if(a.uid != null && (p.uids == null ? !g.lean : p.uids.indexOf(a.uid) < 0))
      return "that card cannot be revealed for " + p.types.join("/") + " fusion";
    return null;
  }
  if(a.t === "fuse") return "nothing is asking for a fusion reveal";
  if(p && p.kind === "charge"){
    if(a.t !== "charge") return "answer the charge for " + p.card.name + " first";
    /* NULL IS THE DECLINE and is always legal — upstream's own keyword
       definition says so in as many words: "You may elect to not pay the
       additional cost of charge." A uid that is not on the offer is
       REFUSED rather than silently declined, because `legal` and
       `reduce` must agree about what a seat may send (fuzz.test.js). */
    if(a.uid != null && (p.uids || []).indexOf(a.uid) < 0)
      return "that card is not in hand to charge";
    return null;
  }
  if(a.t === "charge") return "nothing is asking for a charge";

  if(["paySel", "payConfirm", "payCancel"].indexOf(a.t) >= 0) return "nothing to pay for";

  /* CR 7.3.2 — declaring defenders is a free, simultaneous game-state
     action, NOT a priority action. It is the one thing a seat may do
     while the other holds priority, and therefore the one moment both
     seats can legally act at once. That is why net.js needs a sequencer. */
  /* A DEFENDING CARD'S OWN TEXT DOES NOTHING (P5d): a defending action card is not resolved, so its resolution
     abilities never run; only a defending trigger ("when this defends", `effects.js`'s defend payloads) and the
     defense statics the wall reads answer. Driven in test/cr1b.test.js.
     CR 1.7.4a (verbatim): "An ability of a non-permanent defending card is non-functional unless the ability is an
     activated ability that specifies it can be activated when the card is defending, a triggered ability with a
     trigger condition that includes the card defending, or a static ability that is stated as an exception." */
  if(a.t === "defend"){
    if(!P.canDeclareDefenders(g, seat)) return "not your defend step";
    /* CR 7.3.2a — only a HERO attack-target may have cards declared for
       it: "the hero being attacked may declare any number of
       non-defense-reaction cards … Otherwise, a player may only declare
       cards for an attack-target if a rule or effect specifies it."
       Nothing in this pool specifies it, so an attack on an ally cannot
       be blocked — which is the whole reason targeting one is a decision
       rather than a worse way to hit the hero. */
    /* AN ATTACK ON AN ALLY (P5g1): no defender here, and no defense reaction (priority.js `speedAllowed`). Driven in
       test/cr8a.test.js.
       CR 8.2.8d (verbatim): "If an ally is the target of an attack, the controlling player and their hero are
          considered a defending hero for that chain link, but the player cannot declare defending cards during the
          defend step of combat, or play or activate defense reaction cards or abilities during the reaction step of
          combat." */
    if(!GM.targetCanBeDefended(g.pend && g.pend.target))
      return "an attack on an ally cannot be blocked (CR 7.3.2a)";
    const sd = at(g, seat);
    const gi = find(sd.gear, a.uid);
    const ci = gi >= 0 ? -1 : find(sd.hand, a.uid);
    if(gi < 0 && ci < 0) return "card is not in hand or gear";
    /* AN EQUIPMENT PERMANENT DEFENDS (P5g1): a piece in a gear zone is declared like a card from hand. Driven in
       test/cr8a.test.js.
       CR 8.1.4b (verbatim): "An equipment permanent may be declared as a defending card during the Defend Step of
          combat." */
    const c = gi >= 0 ? sd.gear[gi] : sd.hand[ci];
    if(gi >= 0){
      /* CR 7.3.2b (A): 0 is a value, a blank is not (`game.gearDeclareWhy`, v6.45) */
      { const gw = GM.gearDeclareWhy(c); if(gw) return gw; }
      /* CR 7.3.2b — a piece already spent on THIS chain cannot block
         again. It clears when the chain breaks, not when the turn ends. */
      if((sd.chainBlocked || []).indexOf(a.uid) >= 0) return c.name + " already blocked this chain";
      /* CR 1.0.1a (verbatim): "If an effect directly contradicts a rule contained in this document, the effect supersedes
         that rule." (CR 1.0.1: the rules apply to every game.)
         CR 1.0.2 — "This can't be defended by equipment" is a restriction, and it beats
         7.3.2a's allowance above. `parser.noEquipDefendWhy` is the one body; the trainer's
         dummy asks the same. */
      { const nw = PR.noEquipDefendWhy(g.pend && g.pend.card); if(nw) return nw; }
    } else {
      if(c.def == null) return c.name + " prints no defence";
      /* CR 8.1.3a — a defence reaction "can only be played/activated by a
         player who controls a hero as an attack-target during the Reaction
         Step", so it is never DECLARED as a defending card. Cite the
         SUBRULE: `tools/crindex.js` scores each rule by whether a drill
         cites it too, and the drill that drives this over all fifteen of
         the pool's defence reactions is filed under 8.1.3a. */
      if(PR.isDR(c)) return c.name + " is a defence reaction — play it in the reaction step";
    }

    /* THE DEFENDER CAP (v3.64), and it was enforced on NEITHER board here.
       `dummyDefence` capped the dummy's own PICK at `dominating ? 1 : 2`
       — a heuristic about how many cards it chooses to spend — and this
       branch mentioned dominate nowhere at all, so at the table any number
       of cards could be declared against a dominate attack. v3.01's shape:
       a rule that exists on one board.

       `sparring.act` reads no card text by contract, so it cannot know
       about dominate and relies on `legal` to refuse — which makes this
       the right place rather than a policy fix.

       IT SITS BELOW BOTH BRANCHES ON PURPOSE. The gear branch used to
       `return null` on its own, so a cap that counts EQUIPMENT —
       Confidence's "non-block cards", and equipment is not a Block card —
       was bypassed entirely by the one kind of defender it needed to
       count. `defCounts` decides which declarations count against which
       cap; the check must see them all.

       WITHDRAWING IS ALWAYS LEGAL: the cap limits how many may be
       DECLARED, so a toggle that REMOVES a defender can never breach it.
       Without this the defender is locked into their first choice, which
       is a dead tap wearing a rule. */
    const already = gi >= 0 ? (sd.blockG || []) : (sd.blockH || []);
    /* ONE BODY SINCE v4.96 (`parser.defCapWhy`), which the trainer's
       defend door asks too. The wall is this board's answer: uids. */
    if(already.indexOf(a.uid) < 0){
      const declared = (sd.blockH || []).map(u => ({card: sd.hand.find(x => x.uid === u), gear: false}))
        .concat((sd.blockG || []).map(u => ({card: sd.gear.find(x => x.uid === u), gear: true})));
      const why = PR.defCapWhy(g.pend, declared, c, gi >= 0);
      if(why) return why;
    }
    return null;
  }

  if(a.t === "arsenal"){
    if(g.phase !== "end" || g.arsenalFor !== seat) return "not your arsenal step";
    /* HEAVE IS A THIRD CHOICE AT THIS STEP (v3.32), not a fourth action:
       it requires an empty arsenal and it FILLS the arsenal, so it is the
       thing this step is for. `effects.heaveOffer` is the one gate — the
       reducer restates neither the cost nor the empty-arsenal rule. */
    if(a.heave){
      const off = E.heaveOffer(g, seat, a.uid);
      if(!off) return a.uid != null ? "that card cannot be heaved right now"
                                    : "nothing in hand can be heaved right now";
      return null;
    }
    if(a.slot != null){
      if(a.uid != null) return "the arsenal step names a slot or a card, not both";
      return Number.isInteger(a.slot) && a.slot >= 0 && a.slot < (at(g, seat).hand || []).length ? null : "no card in that hand slot";
    }
    if(a.uid == null) return null;
    return find(at(g, seat).hand, a.uid) < 0 ? "card is not in hand" : null;
  }

  /* THE TURN PLAYER CANNOT END THE TURN OVER THE OPPONENT'S HEAD.
     CR 4.3.4 ends the action phase "when the stack is empty, the combat
     chain is closed, and both players pass priority in succession" — the
     opponent's last window is part of the rule, not a courtesy.

     So `endTurn` is not a separate transition; it is a PASS that carries
     the turn-player's intent, and it needs priority like any other pass.
     It stays a distinct action because a UI button and a replay log both
     read better for it, and because it is refused in exactly the places
     "end my turn" is not what the player means — mid-chain, or when it is
     not their turn. */
  if(a.t === "endTurn"){
    if(seat !== g.turnPlayer) return "not your turn";
    if(g.phase !== "action") return "not in the action phase";
    if(g.chainOpen) return "the combat chain is still open";
    /* A CARD WAITING ON THE STACK (v4.66) is the same objection one zone
       over: CR 4.3.4 ends the phase only "when the stack is EMPTY", so
       ending the turn over a card that has not resolved would throw the
       card away. Passing is what lets it resolve. */
    if((g.stack || []).length) return "a card is still on the stack — pass to let it resolve";
    if(!P.hasPriority(g, seat)) return "you do not hold priority";
    return null;
  }

  if(!P.hasPriority(g, seat)) return "you do not hold priority";
  if(a.t === "pass") return null;

  if(a.t === "play"){
    const sd = at(g, seat);
    const zone = a.from || "hand";
    /* THE ARSENAL IS ONE CARD, NOT A LIST — check it before reaching for
       an index, or the list path runs against an object. */
    let c;
    if(zone === "arsenal"){
      if(!sd.arsenal || sd.arsenal.uid !== a.uid) return "nothing of yours in the arsenal";
      c = sd.arsenal;
    } else {
      if(!Array.isArray(sd[zone])) return "there is no " + zone + " to play from";
      const i = find(sd[zone], a.uid);
      if(i < 0) return "card is not in your " + zone;
      c = sd[zone][i];
      /* A DECLARED DEFENDER IS ON THE CHAIN (v5.04), so it is not played
         from hand: declared and then played, an Instant blocked and also
         resolved. `blockH` holds it on the hand only as a representation. */
      if(zone === "hand" && PR.isDeclaredDefender(sd, a.uid))
        return c.name + " is defending this chain link — it cannot also be played";
    }
    /* WHICH ZONES A CARD MAY BE PLAYED FROM (v3.00). This asked only
       whether the card was THERE, so every card in a graveyard was
       playable at the table — driven, a vanilla Brutal Assault went from
       the graveyard onto the combat chain with `legal` returning null.
       The rule existed, in `playables()`, which is the trainer's UI and
       somewhere this reducer cannot reach; `parser.playableFromZone` is
       the one copy now. The game's half of the question — whose hero
       grants watery grave, and whether a blue card has hit the graveyard
       this turn — is supplied here, because the parser is pure. */
    /* …AND IT SAYS WHY (v4.91), out of the same reader the trainer's
       `tryPlay` asks — which is how an arrow came to be refused there and
       played here: the trainer's refusal was its own line, and this board
       never had it. */
    { const _zw = PR.playZoneWhy(c, zone, {wateryGrave: !!bOf(g, seat).wateryGrave,
                                         blueGY: (sd.hist || {}).blueGY || 0, grave: sd.grave, turn: g.turn});
      if(_zw) return c.name + " cannot be played from your " + PM.promptZoneWord(zone) + " — " + _zw; }
    const win = P.speedAllowed(g, seat);
    if(!win.length) return "no window is open for you";
    return playableWhy(g, seat, c, win, zone) || targetWhy(g, seat, c, a.target);
  }

  if(a.t === "activate"){
    const sd = at(g, seat);
    /* AN ATTACK-PROXY'S TARGET IS DECLARED, AND IT MUST BE THERE (P5g2). `doActivate` reads `a.target` only for a
       weapon or an ally swing, and an id that names no attackable target used to fall through to the hero: a swing
       the player never declared. CR 8.3.1c (verbatim): "To add an attack-proxy onto the stack, a legal attackable
       target must be declared as the target of the attack." Driven in test/cr8b.test.js. */
    if(a.target != null && !targetOf(g, seat, a.target)) return "no such attack-target";
    /* ---- AN ACTIVATED ABILITY ON A CARD IN HAND (v3.05) --------------
       "Instant - Discard this: Amp 1" — four pool cards across three
       heroes print one, and the route was built in `Battle` (v2.63), so
       none of the four could be activated here. `handAbilityWhy` is the
       shared question and `activateHandAbility` the shared body. */
    /* AN ACTIVATED ABILITY OF A PRIVATE CARD (P5d). The rule: an ability works from a public card in the arena; a hand
       ability is the exception, because its cost ("Discard this") can only be paid from the hand. The layer it makes
       resolves after its source has left (test/handability.test.js).
       CR 1.7.4 (verbatim): "An activated ability can only be activated when it is functional. A resolution or static
       ability only generates its effects when it is functional. An ability is functional when its source is public and
       in the arena; otherwise, it is non-functional, with the following exceptions:"
       CR 1.7.4b (verbatim): "An activated ability is functional if its cost can only be paid, or it explicitly
       specifies it can be activated, when the source is private or outside the arena, and the source meets that
       condition."
       CR 1.7.1a (verbatim): "The source of an ability is the card or token that has that ability. The source of an
       ability of an activated-layer or triggered-layer is the same as the source of the ability that created that
       layer. Activated-layers and triggered-layers exist independently of their source - if the source of an
       activated-layer or triggered-layer ceases to exist, it does not prevent the resolution of that layer." */
    if(a.from === "hand"){
      const hi = find(sd.hand, a.uid);
      if(hi < 0) return "card is not in your hand";
      const c = sd.hand[hi];
      const ha = PR.fxParse(c).handAbility;
      if(!ha) return c.name + " prints no ability to activate";
      /* THE PRINTED RULE IS ASKED FIRST. Ordered the other way, a player
         who simply is not defending was told about a missing board
         feature instead of the restriction their card prints — a refusal
         that names the wrong thing teaches the wrong lesson. */
      { const _hw = E.handAbilityWhy({...g, actor: seat}, c); if(_hw) return _hw; }
      /* THE +{d} REFUSAL IS GONE (v4.53), AND IT WAS STALE. It read
         "a +{d} needs a per-defender bonus map: the trainer keeps one
         (`defBonus`) and this board does not" — true when it was written
         and false since v3.89, when `applyDefMod` became the one such map
         and `defendValue` began reading it on BOTH boards. So Rally the
         Coast Guard was refused BY NAME at the table against machinery
         that was already there, while the trainer kept a second record of
         the same fact. `activateHandAbility` lands the buff itself now,
         so neither caller routes anything and there is nothing here to
         refuse. v3.69: a recorded reason is only as good as the day it
         was measured. */
      const want = ha.kind === "instant" ? "instant" : "action";
      if(P.speedAllowed(g, seat).indexOf(want) < 0)
        return "no " + want + "-speed window for " + c.name;
      /* CR 8.1.6 — an instant costs no action point. */
      if(want !== "instant" && !(sd.ap > 0)) return "no action point left";
      /* AND ITS TAXES (v4.87): Frostbite prints "abilities cost you an
         additional {r} to activate", and the printed cost is a discard, so
         the tax is the whole of what must be raised. The card itself cannot
         pitch for its own ability. */
      const _hat = PR.handAbilityTax(c, sd, PR.costCtx(g, seat));
      /* A "Discard a card" cost KEEPS one card back from the pitch: the
         cheapest one that could be discarded, or the payment spends the
         card the cost needs and the activation resolves to nothing. */
      const _keep = ha.cost === "card"
        ? Math.min(...PR.handFree(sd, c).map(h => h.pitch || 0).concat([Infinity]))
        : 0;
      if(_hat && _hat > sd.res + payCeiling(sd, c) - (isFinite(_keep) ? _keep : 0))
        return c.name + "'s ability costs " + _hat + " to activate and you cannot raise it";
      return null;
    }
    /* ---- THE HERO'S OWN ACTIVATED ABILITY (v3.39) -------------------
       Same shape as the equipment route below, and the same gap: the
       trainer offers `built.HPOW` behind a `weaponUsed["hpow"]` guard and
       this board had no route at all, so a hero ability that is an
       ACTIVATED one could not be used at the table. Blaze's is the pool's
       only such hero today, which is why nothing noticed.

       The uid is the literal "hpow" that `build.js` stamps — namespaced
       the way "gp"+uid and "bp"+uid are, so it cannot collide with a
       card's uid. */
    if(a.from === "hero" || a.uid === "hpow"){
      const ab = bOf(g, seat).HPOW;
      if(!ab) return "your hero prints no activated ability";
      if((sd.weaponUsed||{})["hpow"]) return ab.name + " is spent for this turn";
      /* ---- A TAPPED HERO CANNOT PAY A {t} COST AGAIN (v3.48) ---------
         RULING (user, 2026-08-25): "Tapping a hero doesn't mean much on
         its own — when tapped it mainly means it cannot be tapped again
         to pay a cost." That is the WHOLE consequence, and the narrowness
         is the point: nothing else about the hero changes, so inventing a
         defence or speed penalty here would be the golden rule broken at
         the keyword level.

         It is a DIFFERENT question from `weaponUsed["hpow"]`, which
         records that the ability was USED — a per-turn allowance cleared
         at the turn boundary. A tap is a STATE only the controller's
         untap step lifts (CR 4.4.3d). The two coincide for a hero's own
         ability and come apart the moment an OPPONENT taps you, which is
         exactly what Entangling Shot and Drop the Anchor do. */
      /* READ THE HERO'S OWN PRINTED LINE, not the powCard's. `build.js`
         strips the cost prefix off the ability when it builds HPOW, so
         `tapsToActivate(HPOW.tx)` is false for every hero — the `{t}` it
         asks about lives in the half that was removed. */
      if(sd.heroTapped && PR.tapsToActivate((bOf(g, seat).heroRec || {}).tx || ""))
        return sd.name + " is tapped — that ability costs {t}, and a tapped hero cannot pay it again";
      /* THE SOUL BANISH (v3.74), THE FLIP (v3.99) AND THE NAMED BOARD
         PERMANENT (v3.86) — one body, because the GEAR branch below has
         to ask exactly the same three and asked none of them. */
      { const why = abCostWhy(sd, ab, PR.costCtx(g, seat)); if(why) return why; }
      /* CR 5.2.1e: "If the activated ability has an activation condition and that condition is not met,
         the ability cannot be activated." The gear branch below asks the same gate. Driven in
         test/actgate.test.js. */
      const gate = PR.fxParse(ab).activateIf;
      if(gate && !E.activateIfOk({...g, actor: seat}, gate, ab))
        return ab.name + " can't be activated — " + gate.why;
      const want = abWindow(ab);
      if(P.speedAllowed(g, seat).indexOf(want) < 0)
        return "no " + want + "-speed window for " + ab.name;
      /* CR 8.1.1 / 8.1.6 — an ACTIVATED ability costs an action point; an
         instant does not. Blaze's is an Instant, so it costs none. */
      if(want === "action" && !(sd.ap > 0)) return "no action point left";
      { const why = rxTargetWhy(g, sd, ab, want, seat); if(why) return why; }
      /* THE AFFORDABILITY CHECK MUST ASK WHAT `execute` CHARGES (v3.80).
         This read the PRINTED cost while `execute` charges `effCost`, and
         the two are different numbers the moment anything modifies one:
         Frostbite taxes +1, a runechant discounts, `costOff` and
         `boardRed` both move it. Driven — Briar activating Scorpio, Comet
         Tail (printed {t}, so cost 0) under a Frostbite: `legal` said yes
         against 0, `execute` charged 1, and the seat went to **-1
         resources**. `NEGATIVE-RES`, CR 4.4.3e — points are lost, never
         owed — and it is also the `legal`/`reduce` agreement
         `fuzz.test.js` exists to hold.

         v2.80 names this exactly: `effCost` is read twice and the two
         reads are different questions. It was found there on the PLAY
         route and left wrong on all three activation routes. */
      { const _ec = effCost(ab, sd, PR.costCtx(g, seat));
        if(_ec > sd.res + abPayCeiling(sd, ab))
          return ab.name + " costs " + _ec + " to activate and you cannot raise it"; }
      /* A COUNTER-SPENDING ABILITY WITH NOTHING IT CAN AFFORD IS A DEAD
         TAP (v3.39). Blaze's spends the chosen card's own arcane, so with
         an empty pool the filter admits nothing, `buildPrompt` returns
         null and the sheet politely skips itself — having already burned
         the once-per-turn. Refusing by NAME is the difference between a
         rule and a broken screen: never arm a tap that does nothing.

         Asked of the SAME filter the queue site will build, so the two
         cannot disagree about which cards are legal choices. */
      {
        const pk = (PR.fxParse(ab).ops || []).find(op => op[0] === "pickPrompt" && op[1] && op[1].ctrSpend);
        if(pk){
          const held = ((sd.counters || {}).hero || {})[pk[1].ctrSpend] || 0;
          const f = PM.promptFilter(Object.assign({}, pk[1].filter, {arcLe: held}));
          if(!(sd[pk[1].zone || "hand"] || []).some(f))
            return ab.name + ": no card in hand costs " + held + " or less " + pk[1].ctrSpend;
        }
      }
      return null;
    }
    /* ---- AN ALLY ATTACKS FROM THE ARENA (v3.44) ---------------------
       The third time this exact shape has turned up: a route that exists
       on one board only because `Battle` built it as UI (v3.04's 17 dead
       equipment abilities, v3.36's hero ability). There was no arena
       branch here at all, so `find(sd.gear, uid)` missed and every ally
       attack at the table was refused with "no such equipment".

       The trainer had one, and it was a FABRICATION in the same family as
       `foeVanilla`'s [3,4,5]: `allySwing` took the printed power straight
       off the hero's life, charging no cost, ignoring `{t}` versus `Once
       per Turn`, dropping the printed go again, and never opening a
       defend step — an unblockable 7 from Swabbie, every turn, for free.

       `parser.allyAttack` is the reader and it is `weaponCost`'s body,
       because an ally prints a weapon's grammar exactly. */
    /* WHICH OF THE PERMANENT'S ROUTES DID THE ACTION NAME? (J47, v7.89)
       The gear branch's v4.49 rule one zone over: an action naming
       `"bp"+uid` is the ABILITY (the powCard's own uid, `build.boardPow`),
       one naming the bare uid is the ATTACK — or, on a permanent that prints
       no attack, still the ability (the default every caller relies on).
       Cutty Shark prints both, and the bare uid alone could only ever name
       its attack. */
    const _bpUid = typeof a.uid === "string" && /^bp/.test(a.uid);
    const bi = (sd.board || []).findIndex(b => b && (_bpUid ? ("bp" + b.uid) === a.uid : b.uid === a.uid));
    if(bi >= 0){
      const b = sd.board[bi];
      /* AN AURA THAT IS A WEAPON (v3.84) — Cosmo's static. It is asked
         AFTER the ally reader and never instead of it: an ally prints its
         own attack, an aura is handed one by whatever is equipped, and a
         card that is both would be an ally first. One reader, shared with
         `doActivate` and `execute`. */
      /* AN ATTACKING ALLY (P5g1): its controller is the attacking seat (`declareAttack`'s `attacker`). Driven in
         test/cr8a.test.js.
         CR 8.2.8c (verbatim): "If an ally is attacking, the controlling player and their hero are considered an
            attacking hero for that chain link." */
      const aa = _bpUid ? null : PR.allyAttack(b.card)
        || PR.auraAttackOf(b.card, sd, {yourTurn: seat === g.turnPlayer,
                                        discount: bOf(g, seat).auraDiscount});
      /* ---- AN ARENA PERMANENT'S ACTIVATED ABILITY (v4.47) -------------
         The last member of v3.01's family. This branch refused everything
         that was not an attack — "prints no attack to activate" — and a
         refusal that names the wrong thing teaches the wrong lesson
         (v3.84, three lines down). An arena permanent's ABILITY is not an
         attack, and it had no route here at all: measured over the pinned
         pool, ELEVEN records print one and SEVEN have a line
         `parseHeroPower` reads — Concealed Object, Energy Potion,
         Timesnap Potion and Gravy Bones' whole treasure economy (Gold,
         Silver, Copper, Diamond), which is four decked records across
         four heroes plus three tokens with no creator yet.

         IT IS ASKED AFTER BOTH ATTACK READERS and never instead of them,
         because `build.boardPow` answers null for an ally and Cosmo's
         grant is a fact about the EQUIPPED piece rather than the aura.

         THE LEGALITIES ARE THE GEAR BRANCH'S, out of the same bodies —
         `abCostWhy` (v3.99), `activateIfOk`, `abWindow`, `rxTargetWhy`
         and `effCost` with the game's half (v3.80). Nothing is restated:
         a cost refused in one place and re-derived in another is two
         descriptions of one price. */
      if(!aa){
        const ab = BD.boardPow(b);
        if(!ab) return b.card.name + " prints no attack or ability to activate";
        /* A TAP IS THE ARENA'S RECORD, NOT AN ALLOWANCE (v2.46's
           Sledge/Scorpio split, and the ally branch's own rule four lines
           down). `b.spent` is lifted only by the controller's own untap
           step (CR 4.4.3d); `weaponUsed` comes back at every turn
           boundary. Measured: exactly ONE readable arena record prints a
           `{t}` cost — Concealed Object, Lyath's, twice — and it is the
           only one of the seven that does NOT print "destroy this", so
           the other six are single-use because the permanent is gone.

           READ THE PERMANENT'S OWN PRINTED LINE, never the powCard's:
           `boardPow` strips the cost prefix, so the `{t}` lives in the
           half that was removed — the same reason the hero's tap reads
           `heroRec.tx` (v3.48, v4.46). */
        /* `_line` IS THE ABILITY'S OWN PRINTED LINE when the permanent
           prints two (J47): Cutty Shark's `{t}` is its ATTACK's cost, and
           read off the whole card it refused the ability on a tapped ally. */
        if(PR.tapsToActivate(ab._line || b.card.tx || "") && b.spent)
          return b.card.name + " is tapped until your end phase";
        /* "ONCE PER TURN" IS AN ALLOWANCE (`weaponUsed`, keyed by the
           powCard's uid as the gear's is), stamped by `execute` (J47). */
        if(ab._oncePerTurn && (sd.weaponUsed || {})[ab.uid])
          return b.card.name + "'s ability is spent this turn";
        { const why = abCostWhy(sd, ab, PR.costCtx(g, seat)); if(why) return why; }
        const bgate = PR.fxParse(ab).activateIf;
        if(bgate && !E.activateIfOk({...g, actor: seat}, bgate, b))
          return b.card.name + " can't be activated — " + bgate.why;
        const bwant = abWindow(ab);
        if(P.speedAllowed(g, seat).indexOf(bwant) < 0)
          return "no " + bwant + "-speed window for " + b.card.name;
        if(bwant === "action" && !(sd.ap > 0)) return "no action point left";
        { const why = rxTargetWhy(g, sd, ab, bwant, seat); if(why) return why; }
        { const _ec = effCost(ab, sd, PR.costCtx(g, seat));
          if(_ec > sd.res + abPayCeiling(sd, ab))
            return b.card.name + " costs " + _ec + " to activate and you cannot raise it"; }
        return null;
      }
      /* THE ROUTE NAMES ITSELF IN EVERY REFUSAL BELOW (v3.84). It used to
         say "an ally cannot attack here" for an aura — a refusal that
         names the wrong thing teaches the wrong lesson, which is the same
         reason `legal`'s hand-ability branch asks the printed rule first. */
      const _route = PR.allyAttack(b.card) ? "an ally" : "an aura";
      /* A TAP AND AN ALLOWANCE EXPIRE DIFFERENTLY — the Sledge/Scorpio
         rule (v2.46). `spent` is the arena's tap and is lifted at CR
         4.4.3d; `Once per Turn` comes back at the turn boundary. */
      if(aa.taps && b.spent) return b.card.name + " is tapped until your end phase";
      if(aa.oncePerTurn && (sd.weaponUsed || {})[(_route === "an ally" ? "ally" : "aura") + a.uid])
        return b.card.name + " has already attacked this turn";
      /* AN AURA HAS NO LIFE, and `allyLife` answers null for one — so the
         living-object test is the ALLY's and is asked only of an ally.
         CR 1.4.5a makes an ally attackable because it has life; an aura
         is a permanent that has been granted an attack, which is a
         different fact about a different object. */
      if(_route === "an ally" && !(GM.allyLife(b) > 0))
        return b.card.name + " is not on the battlefield";
      const win = P.speedAllowed(g, seat);
      if(win.indexOf("action") < 0) return "no action-speed window — " + _route + " cannot attack here";
      if(PR.routeCostsAP(b.card, _route === "an ally" ? "ally" : "aura") && !(sd.ap > 0))
        return "no action point left";
      /* WITH ITS TAXES (v4.86) — an ally's or an aura's attack is an
         activated ability, which Frostbite and a first-action tax reach;
         `boardAtkCost` is the one reader all three sites ask. */
      const _abc = boardAtkCost(g, seat, b.card, aa, _route === "an ally" ? "ally" : "aura");
      if(_abc > sd.res + payCeiling(sd, null))
        return b.card.name + " costs " + _abc + " to attack and you cannot raise it";
      return null;
    }
    /* ---- WHICH OF THE PIECE'S ROUTES DID THE ACTION NAME? (v4.49) -----
       A piece can print BOTH a weapon attack and an activated ability, and
       until now this branch chose by ELIMINATION — `isWeapon` false meant
       the ability. That was right for 32 of the pool's 33 ability-bearing
       pieces and wrong for the one that has both: PLASMA BARREL SHOT
       prints "Once per Turn Action - Remove a steam counter from this:
       Attack" AND "Action - {r}{r}: … put a steam counter on it", so
       whichever branch it landed in the OTHER button was unreachable.

       THE DISCRIMINATOR ALREADY EXISTED. `equipPiece` keys the powCard
       `"gp"+uid` and this file's own comment says `execute` "finds the
       piece back off the powCard's uid" — so an action naming `gp41` is
       the ABILITY and one naming `41` is the SWING, and nothing new is
       invented. The TRAINER has always said which by passing the powCard
       itself (`tryPlay(gr.powCard, "hero", i)`); at the table the action
       carries only a uid, so the uid is where it has to be said.

       A BARE UID STILL MEANS THE ABILITY when the piece prints no attack,
       or every one of those 32 routes would need its caller changed —
       elimination stays the DEFAULT and is now only a default. */
    /* MATCHED THE WAY `execute` MATCHES IT — `("gp"+x.uid) === card.uid`,
       never by slicing the prefix off: a real uid is a NUMBER and the
       powCard's is the string concatenation, so `"gp41".slice(2)` is "41"
       and finds nothing. Driven, not reasoned about: the first draft of
       this line refused with "no such equipment". */
    const _abUid = typeof a.uid === "string" && /^gp/.test(a.uid);
    const gi = _abUid ? (sd.gear || []).findIndex(x => x && ("gp" + x.uid) === a.uid)
                      : find(sd.gear, a.uid);
    if(gi < 0) return "no such equipment";
    const piece = sd.gear[gi];
    if(piece.destroyed) return piece.name + " is destroyed";
    /* ---- AN ACTIVATED ABILITY IS NOT A WEAPON SWING (v3.04) ----------
       This refused every non-weapon piece outright, so **17 non-weapon
       equipment abilities across 12 heroes were dead at the table** —
       Spellfire Cloak, Knucklehead, Bull's Eye Bracers, Pouncing Paws,
       every one of them. Measured, not guessed: `legal` answered
       "Spellfire Cloak is equipment, not a weapon".

       It is the shape this cycle keeps finding — a route that exists on
       one board only, because `Battle` built it as UI. The trainer's own
       path is `tryPlay(gr.powCard, "hero", i)`, so this is the same call
       with the same powCard, and `execute` marks the once-per-turn flag
       (`weaponUsed["gp"+uid]`) for both. */
    /* WHICH ROUTE IS THIS PIECE ON? `parser.isWeapon`, NOT
       `types.isWeaponType` (v3.83). CLAUDE.md pins the split in as many
       words — `isWeaponType` asks whether the card's TYPE is Weapon, and
       `isWeapon` asks whether it is a weapon WITH A PRINTED POWER, which
       is the question "does this thing swing". This file asked the type
       one, and four pool records are Weapon-typed with no printed power:

         Cosmo, Scroll of Ancestral Tapestry   Plasma Barrel Shot
         Death Dealer (Bow)                    Crucible of Aetherweave

       They came out wrong in BOTH directions. Cosmo and Plasma Barrel
       Shot fell into the swing branch, where `weaponCost` happily matched
       the QUOTED granted ability inside their rules text — measured, 254
       illegal 0-power swings in five Enigma games. Death Dealer and the
       Crucible fell there too, where `weaponCost` found nothing and the
       branch refused them "prints no weapon attack" — so Azalea's arsenal
       put and Iyslander's amp were UNREACHABLE at the table.

       The trainer has always asked `isWeapon` here, and `build.js` builds
       the powCard off the same predicate. v3.01's shape: a rule that
       exists on one board. */
    if(_abUid || !PR.isWeapon(piece)){
      if(!piece.pow || !piece.powCard) return piece.name + " prints no activated ability";
      const ab = piece.powCard;
      /* Matching the trainer, deliberately: an ability is available once
         per turn. Most of these are "Destroy this:" and spend themselves;
         the rest print `Once per Turn`. Widening it here would be a NEW
         rules claim on the board that is not the regression harness. */
      if((sd.weaponUsed || {})[ab.uid]) return piece.name + "'s ability is spent this turn";
      /* THE COSTS PAID OUT OF SOMEWHERE THE POWCARD CANNOT SEE (v3.99).
         This branch asked NONE of them until now — see `abCostWhy`. */
      { const why = abCostWhy(sd, ab, PR.costCtx(g, seat)); if(why) return why; }
      const gate = PR.fxParse(ab).activateIf;
      if(gate && !E.activateIfOk({...g, actor: seat}, gate, piece))
        return piece.name + " can't be activated — " + gate.why;
      const want = abWindow(ab);
      if(P.speedAllowed(g, seat).indexOf(want) < 0)
        return "no " + want + "-speed window for " + piece.name;
      /* CR 8.1.1 / 8.1.6 — an ACTIVATED ability costs an action point; an
         instant does not, and neither does one activated in a REACTION
         window: "a card played in a reaction window is not being played as
         one", which is `costsAP`'s own note and the reason Den of the
         Spider costs a point as an Action and none as a Defense Reaction. */
      if(want === "action" && !(sd.ap > 0)) return "no action point left";
      { const why = rxTargetWhy(g, sd, ab, want, seat); if(why) return why; }
      /* THE AFFORDABILITY CHECK MUST ASK WHAT `execute` CHARGES (v3.80).
         This read the PRINTED cost while `execute` charges `effCost`, and
         the two are different numbers the moment anything modifies one:
         Frostbite taxes +1, a runechant discounts, `costOff` and
         `boardRed` both move it. Driven — Briar activating Scorpio, Comet
         Tail (printed {t}, so cost 0) under a Frostbite: `legal` said yes
         against 0, `execute` charged 1, and the seat went to **-1
         resources**. `NEGATIVE-RES`, CR 4.4.3e — points are lost, never
         owed — and it is also the `legal`/`reduce` agreement
         `fuzz.test.js` exists to hold.

         v2.80 names this exactly: `effCost` is read twice and the two
         reads are different questions. It was found there on the PLAY
         route and left wrong on all three activation routes. */
      { const _ec = effCost(ab, sd, PR.costCtx(g, seat));
        if(_ec > sd.res + abPayCeiling(sd, ab))
          return piece.name + " costs " + _ec + " to activate and you cannot raise it" + raiseHint(g, sd, seat, piece); }
      return null;
    }
    const wc = PR.weaponCost(piece.tx || "");
    if(!wc) return piece.name + " prints no weapon attack";
    /* A SWING'S PRINTED GATE IS ASKED HERE TOO (v4.89). Scorpio, Comet
       Tail prints "Action - {t}: Attack. Activate this only if you control
       a Lightning attack." The trainer's `tryPlay` has asked
       `activateIfOk` of every activation it routes, the swing included;
       this branch asked nothing, so at the table the swing ignored its
       restriction while the trainer refused it — v3.01's shape, on
       Briar's weapon. The condition was a ruling the user owned
       (`scorpio-lightning-attack`), ANSWERED AT v4.94: a Lightning attack
       anywhere on the combat chain, read by `effects.chainAtkOf`. */
    { const wg = PR.fxParse(piece).activateIf;
      if(wg && !E.activateIfOk({...g, actor: seat}, wg, piece))
        return piece.name + " can't be activated — " + wg.why; }
    /* TWO SEPARATE LIMITS, and honouring only one gets a card wrong in a
       different direction each time (see parser.js weaponCost):

         `oncePerTurn`  printed on nine of the eleven swinging weapons
         `taps` ({t})   Scorpio, Comet Tail — a tapped permanent does not
                        untap until CR 4.4.3d in the end phase

       Sledge of Anvilheim has neither and is genuinely repeatable. */
    { const _sw = PR.swingSpentWhy(sd, piece); if(_sw) return _sw; }
    /* ---- A STEAM COUNTER IS A THIRD LIMIT ON A SWING (v4.49) ----------
       `weaponCost` has answered `needSteam` off the printed cost ("Once
       per Turn Action - REMOVE A STEAM COUNTER FROM THIS: Attack") since
       it was written, and the TRAINER has refused a swing without one
       since v2.35 — `index.html`'s "needs a steam counter to fire". This
       branch asked NOTHING about it, so at the table the swing was free
       and REPEATABLE: sev-3 *illegal play allowed*, the direction that
       steals games. v3.01's shape, one limit over from the two above it.

       IT WAS UNREACHABLE UNTIL THIS VERSION, which is why it went unseen:
       Plasma Barrel Shot is the pool's only `needSteam` record and
       `isWeapon` refused it (its power is DERIVED, so it prints none), so
       neither board could route the swing at all. v3.72's rule — building
       a source makes a defect reachable that was wrong the whole time it
       could not be reached. `execute` spends the counter on BOTH boards
       and always has, so the state was right and only the legality was
       missing: the seat could swing from an empty bag and go to -1. */
    if(piece.needSteam && !(((sd.counters || {})[piece.uid] || {}).steam > 0))
      return piece.name + " needs a steam counter to fire — build steam first";
    const win = P.speedAllowed(g, seat);
    if(win.indexOf("action") < 0) return "no action-speed window — a weapon cannot swing here";
    if(!(sd.ap > 0)) return "no action point left";
    /* Same rule as a card: an activation the seat cannot fund is not
       legal, and offering it opens a payment with no way out but cancel. */
    /* THE AFFORDABILITY CHECK MUST ASK WHAT `execute` CHARGES (v3.80).
     This read the PRINTED cost while `execute` charges `effCost`, and
     the two are different numbers the moment anything modifies one:
     Frostbite taxes +1, a runechant discounts, `costOff` and
     `boardRed` both move it. Driven — Briar activating Scorpio, Comet
     Tail (printed {t}, so cost 0) under a Frostbite: `legal` said yes
     against 0, `execute` charged 1, and the seat went to **-1
     resources**. `NEGATIVE-RES`, CR 4.4.3e — points are lost, never
     owed — and it is also the `legal`/`reduce` agreement
     `fuzz.test.js` exists to hold.

     v2.80 names this exactly: `effCost` is read twice and the two
     reads are different questions. It was found there on the PLAY
     route and left wrong on all three activation routes. */
    { const _ec = effCost(piece, sd, PR.costCtx(g, seat));
      if(_ec > sd.res + payCeiling(sd, null))
        return piece.name + " costs " + _ec + " to swing and you cannot raise it" + raiseHint(g, sd, seat, piece); }
    return null;
  }
  return "unhandled action: " + a.t;
}

/* Is this card legal in this window, and can this seat afford it?
   Split out because the hand-dim logic needs the same answer — a card
   that looks playable and does nothing when tapped is the failure mode
   this codebase cares most about, and it is caused by a second copy of
   this test drifting from the first. There is one copy. */
function playableWhy(g, seat, c, win, zone){
  win = win || P.speedAllowed(g, seat);
  const sd = at(g, seat);

  /* SOME CARDS HAVE NO PLAY AT ALL, and it is a property of their TYPE.
     Equipment is worn, a weapon is activated from the gear zone, and a
     Block card (Test of Might, Test of Strength, On the Horizon, Crash
     and Bash) may only be pitched or declared as a defender. All of them
     print no cost, so a cost-based test would let every one through as a
     free 0-cost play that does nothing. */
  const noPlay = TY.noPlayReason(c);
  if(noPlay && !c._instant) return c.name + ": " + noPlay;

  /* A RESTRICTION ARMED AGAINST THIS PHASE (v3.30). Refused BEFORE the
     card leaves the hand — a play the rules never allowed must not cost
     the player the card. */
  const barred = PR.nextTurnBars(sd, c, zone);
  if(barred) return c.name + ": " + barred;

  /* "PLAY THIS ONLY IF …" (v4.90). This board never asked it: Bear Hug,
     Run Roughshod and Duty Bound Blitz were legal here against their own
     printed first line, while the trainer refused them. `effects.playIfOk`
     is the one evaluator and both boards ask it, with the seat as actor. */
  if(!E.playIfOk({...g, actor: seat}, c))
    return c.name + " can't be played — " + PR.fxParse(c).playIf.why;

  /* WHICH WINDOW IS THIS CARD BEING PLAYED IN?
     A card can print TWO types — `Assassin / Warrior Action Defense
     Reaction - Trap` is both — so this is an intersection, not a match.
     Den of the Spider is legal in the action phase AND in the defence
     window, and a reader that picks one type and stops refuses it half
     the time. */
  /* A SPEED GRANT WIDENS THE WINDOW (v3.36), and `windowsNow` is the one
     body that says so — see its comment for why widening it here alone
     put Iyslander on a negative action point. The ACTION POINT then
     follows for free: `costsAP` charges one only in the `action` window,
     so a card played through the grant is charged nothing, which is the
     recorded ruling (CR 8.1.6) rather than a special case bolted on.

     THE ZONE IS THE CALLER'S ANSWER, like the wall and the incoming
     attack: Iyslander's grant is over her ARSENAL specifically, and by
     the time this is asked the card is just a card. A caller that says
     nothing gets "hand", which denies her grant — weaker than printed and
     visible, where the other direction frees a card from a zone the hero
     never named. A drill checks every call site names its zone. */
  const mine = windowsNow(g, seat, c, g._half, zone);
  const open = win.filter(w => mine.indexOf(w) >= 0);

  if(!open.length){
    /* Name the window in BOTH directions rather than dead-tapping: a
       refusal a player cannot read is indistinguishable from a bug. */
    const here = win.indexOf("action") >= 0 ? "the action phase"
               : win.indexOf("attack-reaction") >= 0 ? "the attack-reaction window"
               : win.indexOf("defense-reaction") >= 0 ? "the defence-reaction window"
               : "an instant-speed window";
    if(mine.length === 1 && mine[0] === "action")
      return c.name + " is an action — it cannot be played during " + here;
    if(mine.indexOf("attack-reaction") >= 0)
      return c.name + " is an attack reaction — it belongs to the reaction step, not " + here;
    if(mine.indexOf("defense-reaction") >= 0)
      return c.name + " is a defence reaction — it belongs to the reaction step, not " + here;
    return c.name + " cannot be played in " + here;
  }

  /* CR 8.1.1 / 8.1.6 — an ACTION card costs an action point to play; an
     instant and a reaction do not. For a dual-typed card the cost
     depends on WHICH window it is being played in, which is why the
     window is an argument: Den of the Spider costs an action point in
     the action phase and none as a defence reaction. If any open window
     is free, the play is affordable. */
  const free = open.some(w => !PR.splitCostsAP(c, g._half, w));
  if(!free && !(sd.ap > 0)) return "no action point left";

  /* A PRINTED TARGET RESTRICTION IS A LEGALITY, NOT A MODIFIER (v3.11).
     "Target sword or dagger attack gets +3{p}" cannot be PLAYED at all
     when the attack on the chain is neither — the card has no legal
     target. The trainer has refused it since v2.69; at the table the
     reaction was resolving, the refusal was a log line, and the card had
     already left the hand and paid. A player losing a card to a play the
     rules never allowed is the worst kind of dead tap.

     Only the attack window: `pend` is the attack being reacted to, and a
     DEFENCE reaction answers a swing that does not live there. */
  /* THE ONE READER, AND IT ASKS THE WHOLE QUESTION (v4.88). This asked
     `selfQ` alone, so a MODAL card — Pummel, whose restrictions ride on
     `fx.modes` — and a go-again-only target — Run Through, on `gaQ` —
     were legal against any attack: Pummel left the hand, paid 2 and did
     nothing, and Run Through queued its "next sword attack" +3 off a
     target it never had. It also asked without `pumped`/`atk`, the link
     facts `attackRx` and the ability branch answer, so the three could
     disagree about one card. `effects.rxNoTargetWhy` is all of them. */
  if(open.indexOf("attack-reaction") >= 0 && PR.isAR(c)){
    const why = E.rxNoTargetWhy(g, c, declaredWall(g, P.other(seat)).defenders);
    if(why) return why;
  }
  /* …AND AN INSTANT THAT PUMPS "TARGET ATTACK" NEEDS ONE IN EVERY WINDOW
     (v5.03) — Lightning Press played with no attack of yours on the chain
     queued its +3 for whatever attacked next. */
  { const pw = E.playTargetWhy(g, c, seat); if(pw) return pw; }

  /* AND THE LINK ITSELF CAN CLOSE THE DEFENCE WINDOW (v4.60).

     "Defense reactions can't be played to this chain link" — Widowmaker
     and Wreck Havoc, nine records with the family and six with these two,
     live in Azalea's and Dorinthea's lists. The clause was filed `noop`
     with a reason that stopped being true at v4.03, when this board got a
     reaction step and `sparring.act` got a caller for it, and NOTHING on
     either board read it: the restriction had no reader at all.

     `PR.drxBarWhy` is the one body, here and at the trainer's two doors,
     and it answers off the OPEN LINK — "this chain link" is `pend`'s own
     lifetime, replaced at every declaration and cleared at the close, so
     there is nothing to bank and nothing to sweep.

     REFUSED BEFORE THE CARD LEAVES THE HAND, like `nextTurnBars` above
     and v3.11's printed target restriction: a defence reaction refused
     after it has resolved is a player losing a card to a play the rules
     never allowed. `sparring.act` filters every proposal through this
     function, so the policy inherits the rule and cannot propose a
     refusal (its own contract). */
  if(open.indexOf("defense-reaction") >= 0){
    const barred = PR.drxBarWhy(g.pend, c, zone);
    if(barred) return barred;
    /* AND THE DEFENDER CAP COUNTS A PLAYED ONE (S-1): `parser.defCapRxWhy`,
       the one body both boards' doors ask — CR 8.3.4b, quoted there. */
    { const dsd = at(g, seat);
      const decl = (dsd.blockH || []).map(u => ({card: (dsd.hand || []).find(x => x.uid === u), gear: false}))
        .concat((dsd.blockG || []).map(u => ({card: (dsd.gear || []).find(x => x.uid === u), gear: true})));
      const capWhy = PR.defCapRxWhy(g.pend, decl, PR.rxDefenders(dsd), c, zone);
      if(capWhy) return capWhy; }
    /* AND THE CARD CAN NAME WHICH ATTACKS IT MAY DEFEND (v4.92) — Put in
       Context's "3 or less base {p}", enforced on neither board until now.
       `effects.defLimitWhy` is the one body, the open link's base is
       `effects.attackBase`'s, and the trainer's two doors ask the same. */
    const lim = E.defLimitWhy(c, E.attackBase(g));
    if(lim) return lim;
  }

  /* A PLAY YOU CANNOT PAY FOR IS NOT A LEGAL PLAY. Resources come from
     the pool plus whatever the rest of the hand can pitch, so `payCeiling`
     is the most this seat could possibly raise.

     Leaving it out is not harmless: `legal` said yes, `doPlay` opened a
     payment that could never be completed, and the only move left was to
     cancel back into the identical state — a live-lock for any driver
     that trusts `legal` (which is the contract), and a dead tap for a
     human, which is the failure mode this codebase cares most about. */
  const cost = effCost(c, sd, PR.costCtx(g, seat));
  if(cost > sd.res + payCeiling(sd, c))
    return c.name + " costs " + cost + " and you cannot raise it";

  /* AND AN ADDITIONAL COST IS A COST (v4.91). Savage Feast's "discard a
     random card" was asked by the trainer and by nothing here, so with an
     empty hand it swung at the table for nothing and `execute` logged the
     cost away. `parser.addCostWhy` is the one reader, and it counts the
     cards the resource payment must spend too. */
  { const _ac = PR.addCostWhy(sd, c, cost);
    if(_ac) return c.name + " can't be played — " + _ac; }

  return null;
}

/* ---- attack-targets (CR 1.4.5) ----------------------------------------
   "If a player plays, activates, or triggers an attack … the player MUST
   declare an attackable object controlled by an opponent as the
   attack-target", and CR 1.4.5a makes an ally attackable because an ally
   is a living object — it has life.

   The target rides on the ACTION (`{t:"play", uid, target}`), not in a
   prompt, so the reducer stays pure and serializable: the same action
   drives a tap, a replay and a peer. `targets()` is the list a UI or a
   policy offers; omitting `target` falls back to the hero, which is
   always a legal choice. Making the CHOICE mandatory is the caller's
   half — offering it — and is noted in the module header.

   With no ally in the arena there is exactly one target and nothing to
   ask, which is why solo play against the dummy never sees this. */
/* SPECTRA MAKES A PERMANENT ATTACKABLE (CR 1.4.5a, 8.3.14a) — the one
   predicate `targets` and `targetOf` both hand to game.js, which reads no
   card text: the printed keyword (`printedKw`). */
const ATTACKABLE = {attackable: c => PR.printedKw(c, "spectra")};
const targets = (g, defIdx, heroCard) => GM.attackTargets(g, defIdx, heroCard, ATTACKABLE);
/* The uids of the Spectra permanents on `side`'s board, for the policy, which reads no card text (J286, v9.40). */
const spectraOf = (g, side) => targets(g, side, null).filter(t => t._target.kind === "spectra").map(t => t._target.uid);

/* WHAT CAN THIS BOARD ENTRY ATTACK FOR, IF ANYTHING? (v3.84)

   The same question `legal`'s arena branch asks, exposed so a POLICY can
   rank on it. `sparring.js` reads no card text by contract — it may not
   call the parser at all — so an aura's power, which is its printed WARD
   rather than a `power` field, was unreachable to it: the route existed
   and nothing could propose it, which is v3.50's finding for the third
   time this cycle.

   Asking JUDGE is in contract (the policy already asks `legal`,
   `pendingOf`, `paySum` and `autoAnswer`), and it keeps one reader:
   judge asks the parser, the policy asks judge. */
/* WHAT A BOARD ATTACK COSTS, TAXES AND ALL (v4.86). The attack prints its
   own cost (never the card's PLAY cost, v3.44), and it is an activated
   ability, so the taxes that reach an ability reach it: `parser.costTaxes`
   with the route named, because `effCost` cannot tell an ally's attack
   from the ally being played. ONE reader for `legal`, `doActivate` and the
   policy's view, or the three disagree (v3.80). */
function boardAtkCost(g, seat, card, aa, route){
  return ((aa && aa.cost) || 0) + PR.costTaxes(card, at(g, seat), PR.costCtx(g, seat), route);
}
const boardAttackOf = (g, seat, uid) => {
  const sd = at(g, seat);
  const b = (sd.board || []).find(x => x && x.uid === uid);
  if(!b) return null;
  const ally = PR.allyAttack(b.card);
  if(ally) return {cost: boardAtkCost(g, seat, b.card, ally, "ally"), power: +b.card.power || 0, kind: "ally"};
  const aura = PR.auraAttackOf(b.card, sd, {yourTurn: seat === g.turnPlayer,
                                            discount: bOf(g, seat).auraDiscount});
  return aura ? {cost: boardAtkCost(g, seat, b.card, aura, "aura"), power: aura.power || 0, kind: "aura"} : null;
};
/* ---- AND WHAT CAN IT DO THAT IS NOT AN ATTACK? (v4.47) ---------------

   `boardAttackOf`'s sibling, for the same reason and with the same
   contract: the arena row at the table and `sparring.js` must both be
   able to ask what a permanent offers WITHOUT reading card text, so judge
   asks `build.boardPow` and there is still ONE reader of the printed
   line.

   IT ANSWERS THE POWCARD ITSELF rather than a summary, because the caller
   needs the name to show and `legal`/`doActivate` re-derive it from the
   same body — a second shape for one fact is what v4.45 spent a version
   on. `null` where there is no ability, which is the answer a caller can
   act on without knowing why.

   ASKED AFTER `boardAttackOf`, never instead: `boardPow` answers null for
   an ally, but an AURA that Cosmo has turned into a weapon can also print
   an ability, and the attack is the route the pool's four ward auras are
   decked for. */
const boardAbilityOf = (g, seat, uid) => {
  const b = (at(g, seat).board || []).find(x => x && (x.uid === uid || ("bp" + x.uid) === uid));
  return b ? BD.boardPow(b) : null;
};
/* ---- WHICH WINDOW AN ACTIVATED ABILITY IS PRINTED IN (v4.38) --------

   `parser.abWindow` is the one reader (v3.63) and `sparring.js` may not
   call it: that file reads NO card text by contract, so a policy bug and
   a card being read wrong can never be confusable. **ASKING JUDGE IS IN
   CONTRACT** — v3.84's rule, built for `boardAttackOf` for exactly this
   reason: judge asks the parser, so there is still ONE reader.

   IT ANSWERS FOR BOTH ROUTES an ability can take — a gear piece's
   powCard and the hero's own — and `null` where there is no ability at
   all, which is the answer a caller can act on without knowing which. */
const abWindowOf = (g, seat, uid) => {
  const sd = at(g, seat);
  if(uid === "hpow" || uid === "hero"){
    const hp = bOf(g, seat).HPOW;
    return hp ? abWindow(hp) : null;
  }
  const gr = (sd.gear || []).find(x => x && x.uid === uid);
  return gr && gr.powCard ? abWindow(gr.powCard) : null;
};
/* HOW MUCH WALL WOULD THIS ABILITY ADD TO THE BLOCK DECLARED NOW? (v6.51, SPXBOO)
   Lyath's boo prints "Defending action cards you control get +1{d} this turn"
   (`defActBuff`): worth the amount times the action cards this seat has declared
   as defenders, and nothing on his own turn, where nothing of his defends. For
   `sparring.js`, which reads no card text. 0 for an ability with no such op, for
   one the side already has standing (a second boo is tapped anyway), and while
   this seat is not the one defending. */
const defActGainNow = (g, seat, uid) => {
  const sd = at(g, seat);
  if(!g.pend || g.pend.by == null || g.pend.by === seat) return 0;
  const ab = (uid === "hpow" || uid === "hero") ? bOf(g, seat).HPOW
           : ((sd.gear || []).find(x => x && x.uid === uid) || {}).powCard;
  if(!ab) return 0;
  const v = (PR.fxParse(ab).ops || []).filter(o => o[0] === "defActBuff").reduce((t, o) => t + (+o[1] || 0), 0);
  if(!v) return 0;
  const n = (sd.blockH || []).map(u => (sd.hand || []).find(c => c && c.uid === u))
    .filter(c => c && PR.isActionCard(c)).length;
  return v * n;
};
/* DOES THIS CARD HELP THE LINK BEING DEFENDED? (QUEUE v4 H8) For `sparring.js`,
   which reads no card text: a defence reaction, or a card whose payload
   prevents damage. Every other card held in hand while the seat defends is
   kept for its own turn, where it can pay for and pump an attack. */
const DEFENDS_OPS = ["ward", "revWard", "arcShield", "awd"];
const defendsNow = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : (sd.hand || []).find(x => x && x.uid === uid);
  if(!c) return false;
  const fx = PR.fxParse(c);
  return !!fx.dr || (fx.ops || []).some(o => DEFENDS_OPS.indexOf(o[0]) >= 0);
};
/* THE DEFENCE REACTIONS THIS SEAT COULD STILL ADD TO THE OPEN LINK'S WALL (v7.48, M11, SPXRXPLAN). For `sparring.js`, which
   reads no card text: every defence reaction in hand (not already declared) or arsenal that no "no defence reactions"
   restriction on the link bars from that zone (`PR.drxBarred`), with its printed defence and cost. Whether the seat can pay
   is the policy's question; whether it is legal NOW is `legal`'s, at the reaction step. Empty with no open link. */
function drCoverNow(g, seat){
  const sd = at(g, seat), link = g && g.pend;
  if(!sd || !link || !link.card) return [];
  const bh = sd.blockH || [];
  return [...(sd.hand || []).filter(c => c && bh.indexOf(c.uid) < 0).map(c => ({c, from: "hand"})),
          ...(sd.arsenal ? [{c: sd.arsenal, from: "arsenal"}] : [])]
    .filter(x => PR.isDR(x.c) && !PR.drxBarred(link, x.from))
    .map(x => ({uid: x.c.uid, from: x.from, def: +x.c.def || 0, defPlan: drDefPlan(g, sd, x.c, x.from), cut: drCut(x.c), cost: +x.c.cost || 0, card: x.c}));
}
/* THE DEFENCE A DEFENCE REACTION WILL ADD IF CAST NOW (P13d, SPXDRLIVE) — `drCoverNow`'s `defPlan`. A FORECAST for the
   policy, never the wall (the wall is `wallTally`'s, counted when the card has resolved). `E.defendValue` with what the
   card's own resolution makes true before its defence is counted: Sigil of Suffering prints 3 and "Deal 1 arcane damage
   to the attacking hero. If you've dealt arcane damage this turn, this gets +1{d}." — its unconditional `arcane` op
   satisfies its own `arcDealt` gate, so it plans as 4. P13d's census (Viserai, 2 seeds, 15 foes): of 33 over-blocks, 17
   declared a hand card beside a Sigil the planner read at 3. Only that one self-satisfied gate is assumed; a prevented
   arcane leaves it at 3, which the reaction step then meets like any other leak. */
/* THE POWER A DEFENCE REACTION TAKES OFF THE ATTACK IT DEFENDS (P13e, SPXDRCUT) — `drCoverNow`'s `cut`. Drag Down
   prints 0{d} and "When this defends an attack, the attack gets -3{p}." (`["atkMinus",3]`, a top-level op: it resolves
   with the card, and `effects.js` shaves the hostile link's total). A wall of 2 against 6 with it is a leak of 1, not 4.
   Only the unconditional shape counts: a top-level `atkMinus` with no rider (a "target attack" carries `{target:true}`
   and may name another link). P13e's census (Lyath, 12 games): a hand card declared beside a Drag Down the planner
   read at 0 made both redundant. */
function drCut(c){
  return (PR.fxParse(c).ops || []).reduce((n, o) => n + (o && o[0] === "atkMinus" && o.length === 2 && (+o[1] || 0) > 0 ? +o[1] : 0), 0);
}
function drDefPlan(g, sd, c, from){
  const fx = PR.fxParse(c), link = g.pend || {};
  const selfArc = !!(fx.defSelf && fx.defSelf.when === "arcDealt") && (fx.ops || []).some(o => o && o[0] === "arcane" && (+o[1] || 0) > 0);
  const side = selfArc ? {...sd, hist: {...(sd.hist || {}), arc: Math.max(1, ((sd.hist || {}).arc || 0))}} : sd;
  const bh = sd.blockH || [];
  return E.defendValue(side, c, {weaponAttack: link.from === "weapon", atkCard: link.card, turn: g.turn, fromArsenal: from === "arsenal",
    handDefenders: bh.filter(u => (sd.hand || []).some(x => x && x.uid === u)).length + PR.rxDefenders(sd).fromHand});
}
/* IS THIS CARD WORTH CASTING INTO THE REACTION WINDOW OF THIS SEAT'S OWN ATTACK? (SPXRXPUMP)
   `defendsNow`'s twin for the attacking side. For `sparring.js`, which reads no card text: an
   attack reaction (played into the reaction step to affect the attack); a card whose
   payload is the attack's own power (`self`, a mode's or an `if`'s) or a rider on its hit
   (`hitNext`); or a permanent (an aura, an item), which the arena keeps whenever it lands — Lyath's
   Suspense auras are worth their place on his own turn (holding them measured 133 -> 95 of 384).
   Every other card (a prevention, a life gain, a draw, a graveyard pick) does nothing for this
   swing, and is kept for a window where it does: the opponent's turn, or its best "instead". */
/* HOW LIKELY IS THE FOE TO HOLD A PUMP, AND HOW BIG? (SPXREACH, v7.51, M11's under-block census)
   For `sparring.js`, which reads no card text. The ORDER and the split of a seat's hidden cards are hidden;
   their COMPOSITION is not: the decklist minus every public card, which is the foe's hand, deck and arsenal
   taken as ONE multiset (`view.js`'s O.unseen). This never says which of them are in the hand. It answers
   `held` (how many cards the foe holds: hand + arsenal), `share` (the part of that multiset that is an attack
   reaction printing an unconditional +N{p}, `parser.rxPump` with no gate fired) and `pumps` (those N, sorted).
   v7.50's census: 23 of 25 lethal under-blocks left followed a pump of +2 to +4 after the wall was declared.
   ASK IT ON THE SEAT'S VIEW (`view.view(g, seat)`; sparring.js does): a placeholder (uid "?…") has no text, and the
   cards behind the placeholders are the view's `unseen` multiset, so the real state and the view answer alike —
   the POLICY ON THE VIEW drill holds the AI to that. On a real state (no `unseen`) every card is read as it lies. */
/* WIDE (SPXPUMPREAD, v7.52, the census after v7.51): of the 16 lethal under-blocks left, 10 followed a pump this
   read could not see — an INSTANT that pumps (Lightning Press: "Target attack action card with cost 1 or less gets
   +3{p}"), a MODAL reaction (Pummel: "Choose 1; - … gets +4{p}"), a GATED one (Courageous Steelhand: "If you've
   charged this turn, target attack gets +3{p}"). With `wide` a card's pump is the most it can print: every gate
   fired (`rxPump` with all its conds named), its biggest mode, and instants count beside reactions. */
function cardPump(c, wide){
  const fx = PR.fxParse(c);
  if(!wide) return TY.isAR(c) ? PR.rxPump(fx, []).pump : 0;
  if(!TY.isAR(c) && !TY.isInstant(c)) return 0;
  const all = (fx.conds || []).map(k => k && k.cond).filter(Boolean);
  return Math.max(PR.rxPump(fx, all).pump, PR.rxPump(fx, []).pump, ...(fx.modes || []).map(m => (m && +m.self) || 0));
}
function foePumpOdds(g, seat, wide){
  const f = at(g, 1 - seat) || {};
  const real = c => c && String(c.uid).charAt(0) !== "?";
  const pool = [...(f.hand || []), ...(f.deck || []), ...(f.arsenal ? [f.arsenal] : [])].filter(real).concat(f.unseen || []);
  const pumps = pool.map(c => cardPump(c, wide)).filter(n => n > 0).sort((x, y) => x - y);
  return {held: (f.hand || []).length + (f.arsenal ? 1 : 0), share: pool.length ? pumps.length / pool.length : 0, pumps};
}
const PUMP_OPS = ["hitNext"];
const pumpsNow = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : (sd.hand || []).find(x => x && x.uid === uid);
  if(!c) return false;
  if(TY.isAR(c) || TY.isPermanent(c)) return true;
  const fx = PR.fxParse(c);
  return (+fx.self || 0) > 0
    || (fx.modes || []).some(m => m && (+m.self || 0) > 0)
    || (fx.conds || []).some(k => k && k.op && k.op[0] === "self")
    || (fx.ops || []).some(o => o && PUMP_OPS.indexOf(o[0]) >= 0);
};
/* CAN THIS PUMP NOT LAND, AND DOES IT DO NOTHING ELSE? (SPXPUMPSHORT, v7.53, M11's attacker census) For `sparring.js`,
   which reads no card text. Of 406 pumps Arakni and Dorinthea cast into their own reaction step (2 seeds, every foe), 67
   left the hit at 0: Out for Blood (+3) into a wall 3 above the attack, Shred's -2{d} under a wall 2 above it. True when
   the card is BARE — its whole payload is the link's power (`self`, a mode's `self`, a gate's `self`, piercing) or a
   defending card's -N{d} (`defDebuff`, at most the biggest defending card) — and even the most it could add leaves
   the live power (`linkNow`) at or under the wall. A go again, a draw, a token, a lasting buff (`buffNext`,
   `atkBuff`), a permanent: not bare, never short — unless it sits behind a gate that is decidably shut now
   (`effects.gatesOpenNow`) (each is worth its card on a link that does not hit). An on-hit rider
   is worth nothing to a link that cannot hit. False with no link, or with a card it cannot find. */
const SHORT_OPS = ["noop", "piercing"];
const pumpShortNow = (g, seat, uid, from) => {
  const sd = at(g, seat), ln = linkNow(g);
  if(!sd || !ln) return false;
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : (sd.hand || []).find(x => x && x.uid === uid);
  if(!c || TY.isPermanent(c)) return false;
  const fx = PR.fxParse(c);
  if(fx.ga || fx.gaQ) return false;
  if((fx.ops || []).some(o => !o || SHORT_OPS.indexOf(o[0]) < 0)) return false;
  /* a rider behind a gate counts only while its gate might still fire (Out for Blood's reprise +1 to the next attack) */
  const open = (fx.conds || []).some(k => k && k.op && k.op[0] !== "self")
    ? withFx(g, f => f.gatesOpenNow(g, seat, c, from)).map(x => x[0]) : [];
  if((fx.conds || []).some(k => !k || !k.op || (k.op[0] !== "self" && open.indexOf(k.cond) >= 0))) return false;
  if((fx.modes || []).some(m => !m || (m.ops || []).length || m.ga)) return false;
  /* piercing adds only against a defending equipment (the printing: "If this is defended by an equipment, this gets +N{p}", LESSONS v4.20) */
  const dsd = at(g, 1 - seat) || {};
  const pierce = (dsd.blockG || []).length ? (fx.ops || []).filter(o => o[0] === "piercing").reduce((n, o) => n + (+o[1] || 0), 0) : 0;
  const deb = fx.defDebuff ? Math.min(+fx.defDebuff.amt || 0, Math.max(0, ...Object.values(ln.vals || {}).map(v => +v || 0))) : 0;
  const reach = Math.max(+fx.self || 0, ...(fx.modes || []).map(m => +m.self || 0))
    + (fx.conds || []).filter(k => k.op[0] === "self").reduce((n, k) => n + (+k.op[1] || 0), 0) + pierce + deb;
  if(reach <= 0) return false;
  return ln.power + reach <= ln.wall;
};
/* IS THIS ARSENAL CARD AN INSTANT ONLY BY A GRANT, AND CASTABLE NOW? (SPXOPPARS, v6.64) For
   `sparring.js`, which reads no card text. Iyslander: "If it's not your turn, you may play blue
   non-attack action cards from your arsenal as though they were instants." A card that is neither
   an instant nor a reaction by type, that `legal` lets its seat play on the OPPONENT's turn, is one
   such a grant made castable; the
   policy casts it at the first window it holds outside a defence. False on the seat's own turn. */
const grantedInstant = (g, seat) => {
  const c = at(g, seat).arsenal;
  if(!c || g.turnPlayer === seat || TY.isInstant(c) || TY.isAR(c) || TY.isDR(c)) return null;
  return legal(g, {t: "play", uid: c.uid, from: "arsenal"}, seat) == null ? c.uid : null;
};
/* A CARD WHOSE PLAY FIRES ONE OF ITS SEAT'S OWN TRIGGERS ONLY ON THE OPPONENT'S TURN (SPXOPPICE,
   v6.68). For `sparring.js`, which reads no card text. Iyslander: "Whenever you play an Ice card
   during an opponent's turn, create a Frostbite token under their control" — `build.js` reads the
   clause into `iceFrostbite`, and `effects.foeTurnIce` is its one body; this asks the same two facts
   (the seat carries the clause, the card's structured types name the Ice talent), so the policy and
   the rule cannot disagree — and only of an INSTANT by type (a first cut that named every Ice card
   and held them on her own turn, Ice Bolt included, took her own seat 75 -> 21 of 192). An arsenal
   card a grant makes an instant is SPXOPPARS's (`grantedInstant`). Answers whatever the turn. */
const oppTurnTrigger = (g, seat, uid, from) => {
  if(!bOf(g, seat).iceFrostbite) return false;
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
                               : (sd.hand || []).find(x => x && x.uid === uid);
  return !!c && TY.isInstant(c) && (c.ty || []).some(t => /^ice$/i.test(String(t)));
};
/* AND THE ARSENAL CARD TO CAST NOW, or null: the arsenal card, if `oppTurnTrigger` names it and
   `legal` lets this seat play it on the opponent's turn. ARSENAL ONLY: a hand card is also a pitch
   card for the seat's own turn, and casting it there measured worse (sparring.js, SPXOPPICE). Null
   on the seat's own turn. */
const oppTurnTriggerPlay = (g, seat) => {
  const c = at(g, seat).arsenal;
  if(!c || g.turnPlayer === seat || !oppTurnTrigger(g, seat, c.uid, "arsenal")) return null;
  return legal(g, {t: "play", uid: c.uid, from: "arsenal"}, seat) == null ? {uid: c.uid, from: "arsenal"} : null;
};
/* A PIECE THAT SPENDS ITSELF FOR A TOKEN OF ITS OWN, WITH GO AGAIN (SPXTOKENPIECE). For
   `sparring.js`, which reads no card text: an equipment ability that costs no resource,
   destroys or banishes the piece, has go again, and pays out only tokens for its controller
   (Runehold Release: "Destroy this: Create a Runechant token. Go again"). The go again gives
   the action point back, so it is free of the turn, and the token stays until it is used.
   `maxDef` bounds the piece's printed defence (the block it gives up); `legal` answers the rest. */
const TOKEN_PIECE_OP = o => o && (o[0] === "rune" || (o[0] === "token" && o[3] === "self"));
const tokenPiece = (g, seat, uid, maxDef) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  const pc = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  if(!pc || !(pc.sd || pc._selfBanish) || (+pc.cost || 0) > 0) return false;
  if((+piece.def || 0) > (maxDef || 0)) return false;
  const fx = PR.fxParse(pc);
  if(!fx.ga || (fx.conds || []).length || fx.optCost) return false;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  return ops.length > 0 && ops.every(TOKEN_PIECE_OP) && legal(g, {t: "activate", uid}, seat) == null;
};
/* THE RESOURCE OPS OF A PIECE THAT SPENDS ITSELF FOR NOTHING ELSE, or null.
   One reader for the two questions below, so they cannot disagree. */
const abResOps = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  const pc = piece && piece.powCard;
  if(!pc || !(pc.sd || pc._selfBanish)) return null;
  const ops = (PR.fxParse(pc).ops || []).filter(o => o[0] !== "noop");
  return ops.length > 0 && ops.every(o => o[0] === "res") ? ops : null;
};
/* DOES THIS EQUIPMENT ABILITY'S COST SPEND THE PIECE ITSELF? (R11c, SPXKEEPPIECE) Its cost destroys or banishes
   it (Bull's Eye Bracers' "Destroy this: ..."), so it is gone after one use; Death Dealer's "{r}: ..." stays. For
   `sparring.js`, which reads no card text: a piece that stays is spent first while both are legal. */
const abSpendsPiece = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  const pc = piece && piece.powCard;
  return !!(pc && (pc.sd || pc._selfBanish));
};
/* IS THIS GEAR PIECE A WEAPON ON ITS CARD? (J127) The structured type array answers; for `sparring.js`, which reads no card text,
   so the Coach can say "weapon" for Death Dealer's bow (printed power-less, `isWeapon` false) and "equipment" for armour. */
const abIsWeapon = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  return !!(piece && (piece.ty || []).indexOf("Weapon") >= 0);
};
/* DOES THIS EQUIPMENT ABILITY SPEND THE PIECE FOR RESOURCES ALONE? (QUEUE v4
   H11) Its cost destroys or banishes the piece, and every op it pays out is a
   resource gain. For `sparring.js`, which reads no card text. */
const abPieceForRes = (g, seat, uid) => !!abResOps(g, seat, uid);
/* DOES ACTIVATING THIS PIECE ATTACK? (R24) The swing route `legal` takes (a weapon WITH a printed power, `parser.isWeapon`),
   not the type line: Death Dealer is a Weapon whose activation loads the arsenal and attacks with nothing. For `sparring.js`,
   so the Coach does not call that a swing. */
const abAttacks = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  return !!(piece && PR.isWeapon(piece));
};
/* HOW MANY RESOURCES DOES THAT PIECE PAY OUT? (azalea-gravy-3) `abPieceForRes`
   says a piece is only a resource; this says how big. For `sparring.js`, which
   reads no card text and has to know whether the payout is what makes a card
   it holds affordable. 0 for any piece that is not resource-only, and for a
   payout that is not a plain number (it asks no guess of the parse). */
const abPieceResGain = (g, seat, uid) =>
  (abResOps(g, seat, uid) || []).reduce((t, o) => t + (typeof o[1] === "number" && o[1] > 0 ? o[1] : 0), 0);
/* WHICH PIECE PAYS THIS OWED AMOUNT, AND ONLY ITSELF? (SPXCLOAK; the Coach's `ctx.cloakFor`)
   One reader for `sparring.js`'s cloakFirst (which reads no card text) and for the trainer's
   Coach (advisor.js, which cannot require this module). The seat's gear in uid order, skipping
   `except` (the card being played), a weapon or anything that defends, the first piece that is
   only a resource payout (`abPieceResGain`) covering `owe` and may be activated now (`legal`).
   null when none does. A piece that blocks or swings is never offered. `{uid, name, gain}`. */
const cloakFor = (g, seat, owe, except) => {
  if(!(owe > 0)) return null;
  const sd = at(g, seat);
  const byU = (a, b) => (String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0);
  for(const x of (sd.gear || []).slice().sort(byU)){
    if(!x || x.uid === except || x.power != null || (+x.def || 0) > 0) continue;
    const gain = abPieceResGain(g, seat, x.uid);
    let ok = false;
    try { ok = gain >= owe && !legal(g, {t: "activate", uid: x.uid}, seat); } catch(e){ ok = false; }
    if(ok) return {uid: x.uid, name: x.name, gain};
  }
  return null;
};
/* ---- DOES THIS CARD KEEP THE TURN'S ACTION POINT? (v5.36) -----------

   `abWindowOf`'s sibling, for the same reason: `sparring.js` reads NO card
   text by contract, so it asks judge and there is still ONE reader. The
   answer is the card's own UNCONDITIONAL printed go again, `fx.ga`, which
   is the fact `execute` grants (v2.31's layout rule keeps a go again the
   text only grants under an `if` out of it). Conditional go again and
   instants are deliberately not widened in: neither was measured. A card
   the seat does not hold in that zone answers false.

   ONE READER FOR EVERY PLAY THE POLICY RANKS (v5.38, QUEUE v4 H4). It
   answers for an ATTACK too, and for an attacking BOARD entry
   (`from === "board"`), with the sources `execute` collects at the play:

     the card's own unconditional go again, EXCEPT where it sits on an
       activated ability's line (`abilityGa`): an ally's "Action - …:
       Attack. Go again" is its ATTACK's, and `execute` grants the DEPLOY
       nothing. Read as the card's, Limpit, Hop-a-long and Cutty Shark in
       hand answered TRUE and the deploy spent the point;
     a board ALLY's attack line (`allyAttack(...).ga`), and an AURA
       attack's Cosmo rider (one or more +1{p} counters);
     a face-up arsenal stamp (`_arsGA`) for this turn;
     a waiting grant: bare `gaNext` for an attack, and a `gaNextQ` entry
       `qualMatches` admits with the context `execute` passes — `atk` on
       an attack, so Mage Master Boots' non-attack grant still answers for
       a non-attack.

   One reader rather than a sibling (v3.61: two records of one fact). */
/* CAN THIS HAND CARD EVER LEAVE THE ARSENAL? (QUEUE v4 H13) A Block or a
   resource card has no play, and in the arsenal it cannot be pitched or
   declared as a defender either, so storing one there kills the card and
   the slot. `types.isPlayable` answers, so `sparring.js` reads no card text. */
const arsenalUsable = (g, seat, uid) => {
  const c = (at(g, seat).hand || []).find(x => x && x.uid === uid);
  return !!c && TY.isPlayable(c);
};
/* COULD THIS HAND CARD BE PAID FOR FROM THE ARSENAL NEXT TURN? (SPXARSPAY) For `sparring.js`,
   which reads no card text. The arsenal step stored the hand's biggest printed attack whatever its
   cost, and the policy's own affordability rule (pay within `maxPitch` pitched cards) then refused
   to play it: Bravo's Macho Grande (cost 7, Dominate) was stored 20 times in 96 games, played from
   the arsenal 2 of 85 times it was legal, and sat there at the start of 205 of 1171 turns. The same
   rule asked of next turn's hand: the cards the seat keeps (the hand without this one) plus a draw
   up to its intellect, each draw counted at the mean pitch of its own deck (its list is its own
   knowledge; no order is read); the `maxPitch` biggest pitches must cover the printed cost.
   False for a card the seat does not hold in hand. */
const arsenalPayable = (g, seat, uid, maxPitch) => {
  const sd = at(g, seat), c = (sd.hand || []).find(x => x && x.uid === uid);
  if(!c) return false;
  const need = +c.cost || 0;
  if(need <= 0) return true;
  const keep = (sd.hand || []).filter(x => x && x.uid !== uid);
  const deck = (sd.deck || []).filter(Boolean);
  const mean = deck.length ? deck.reduce((t, x) => t + (+x.pitch || 0), 0) / deck.length : 0;
  const draws = Math.max(0, Math.min(deck.length, (+sd.int || 0) - keep.length));
  const pitches = keep.map(x => +x.pitch || 0).concat(Array(draws).fill(mean)).sort((a, b) => b - a);
  return pitches.slice(0, Math.max(0, maxPitch | 0)).reduce((t, x) => t + x, 0) >= need;
};
const arsenalAttack = (g, seat, uid) => {
  const c = (at(g, seat).hand || []).find(x => x && x.uid === uid);
  return !!c && TY.isAttack(c);
};
/* THE POWER A HAND CARD WOULD SWING FOR FROM THE ARSENAL (v6.62, SPXARSPOW). The arsenal
   step stored the hand's biggest PRINTED attack, and Power Play ("If this was played from
   arsenal, it gets +5{p}") was never once stored or played from there in a Lyath census (legal
   36 times on his turns, played 0). The base the engine plays (`effects.basePowOf`, which
   halves Lyath's) plus every self-pump gated on "played from arsenal" (`cond: arsenal`, the
   gate `execute` reads). Other gates are left out: they are facts of a turn that has not
   started. Null for a card the seat does not hold in hand. */
const arsenalPower = (g, seat, uid) => {
  const c = (at(g, seat).hand || []).find(x => x && x.uid === uid);
  if(!c || !c.name) return null;
  const base = E.basePowOf(c, "arsenal", g) || 0;
  const pump = (PR.fxParse(c).conds || []).filter(e => e && e.cond === "arsenal" && !e.instead && e.op && e.op[0] === "self")
    .reduce((t, e) => t + (+e.op[1] || 0), 0);
  return base + pump;
};
/* THE PLAY GATE A HELD CARD WAITS ON (H23). `fx.playIf` is the card's "Play this only if ..."
   line and `effects.playIfOk` answers it; this is the reader for `sparring.js`, which reads no
   card text. null for a card with no gate (or one the seat does not hold in hand/arsenal);
   otherwise {kind, pitch, open}: the gate's kind, the colour it asks for (a soul put), and
   whether it is open NOW. */
const playGate = (g, seat, uid) => {
  const sd = at(g, seat);
  const c = (sd.hand || []).find(x => x && x.uid === uid) || (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null);
  const pif = c && c.name ? PR.fxParse(c).playIf : null;
  return pif ? {kind: pif.kind, pitch: pif.pitch == null ? null : pif.pitch, open: E.playIfOk({...g, actor: seat}, c)} : null;
};
/* WHICH COLOUR WOULD OPEN A GATE THE SEAT IS HOLDING? (H23) The colour of the first closed
   soul-put gate among the hand and arsenal, or null. */
const gateColourWanted = (g, seat) => {
  const sd = at(g, seat);
  const held = [...(sd.hand || []), ...(sd.arsenal ? [sd.arsenal] : [])]
    .filter(c => c && c.name).sort((a, b) => String(a.uid) < String(b.uid) ? -1 : 1);
  for(const c of held){
    const v = playGate(g, seat, c.uid);
    if(v && v.kind === "soulPitch" && !v.open) return v.pitch;
  }
  return null;
};
/* DOES THE COLOUR THAT OPENS THE GATE ALSO RAISE THIS ATTACK? (H23) True for a held attack
   that prints an additional-cost charge and a "+N{p}" that turns on a card of that colour
   charged: charged with it, the attack's power passes its base, so the hero's ability can give
   it go again and the gated card can follow. */
const gateRaises = (g, seat, uid, from) => {
  const want = gateColourWanted(g, seat);
  if(want == null) return false;
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : (sd.hand || []).find(x => x && x.uid === uid);
  if(!c || !c.name) return false;
  const fx = PR.fxParse(c);
  return !!fx.chargeCost && (fx.conds || []).some(e => e && e.cond === "chargedPitch" + want && e.op && e.op[0] === "self" && (+e.op[1] || 0) > 0);
};
/* THE CARD A PAYMENT MUST NOT PITCH, SO THE CHARGE CAN OPEN THE GATE (H23). `card` is the play
   being paid for. When it prints a charge cost and the seat holds a closed soul-put gate,
   the uid of the hand card of that colour to keep back for the charge, else null. */
const gateReserve = (g, seat, card) => {
  if(!card || !card.name || !PR.fxParse(card).chargeCost) return null;
  const want = gateColourWanted(g, seat);
  if(want == null) return null;
  const sd = at(g, seat);
  const c = (sd.hand || []).filter(h => h && h.uid !== card.uid && (+h.pitch || 0) === want
      && !playGate(g, seat, h.uid) && (sd.paySel || []).indexOf(h.uid) < 0)
    .sort((a, b) => String(a.uid) < String(b.uid) ? -1 : 1)[0];
  if(!c) return null;
  /* the gated card to play afterwards: an arsenal one cannot be pitched anyway, so it is the
     one kept and the hand's copies are free to pay; otherwise the first held by uid */
  const inArs = sd.arsenal && sd.arsenal.name && playGate(g, seat, sd.arsenal.uid);
  const gated = inArs ? [] : (sd.hand || []).filter(h => h && h.name && playGate(g, seat, h.uid))
    .sort((a, b) => String(a.uid) < String(b.uid) ? -1 : 1).slice(0, 1).map(h => h.uid);
  return [c.uid, ...gated];
};
/* WHICH PITCH DOES THE CARD BEING CHARGED FOR ASK FOR? (QUEUE v4 H14) */
const chargePitchWanted = (g) => {
  const p = g && g.pending;
  if(!p || p.kind !== "charge" || !p.card) return null;
  /* THE COLOUR RIDES ON THE ON-HIT CONDITION TOO: Light the Way's "When this hits, if a yellow card
     was charged this way" is `condOnHit`, not `conds` (QUEUE v5.52). */
  const fx = PR.fxParse(p.card);
  const hit = [...(fx.conds || []), ...(fx.condOnHit || [])]
    .map(e => e && /^chargedPitch(\d)$/.exec(e.cond)).find(Boolean);
  return hit ? +hit[1] : null;
};
/* AN AMP-ONLY ABILITY AND WHAT COULD TAKE IT (QUEUE v4 H18). Crucible of
   Aetherweave's whole payout is "the next card you play this turn with an
   arcane damage effect … plus 1", so activated with no arcane card to follow
   it is a card pitched for nothing. null when the piece's payout is not amp
   alone; otherwise its effective cost and the arcane cards in hand/arsenal. */
const abAmpTakers = (g, seat, uid) => {
  const sd = at(g, seat);
  const piece = (sd.gear || []).find(x => x && x.uid === uid);
  const pc = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  if(!pc) return null;
  const ops = (PR.fxParse(pc).ops || []).filter(o => o && o[0] !== "noop");
  if(!ops.length || !ops.every(o => o[0] === "amp")) return null;
  const takers = [];
  (sd.hand || []).forEach(c => { if(c && arcaneOf(g, seat, c.uid, "hand") > 0) takers.push({uid: c.uid, from: "hand", cost: c.cost}); });
  if(sd.arsenal && arcaneOf(g, seat, sd.arsenal.uid, "arsenal") > 0) takers.push({uid: sd.arsenal.uid, from: "arsenal", cost: sd.arsenal.cost});
  return {cost: effCost(pc, sd, PR.costCtx(g, seat)), takers};
};
/* ---- WHICH ARENA ABILITY IS A NET GAIN RIGHT NOW? (QUEUE H20) ------

   `boardAbilityOf`'s sibling for `sparring.js`, which reads no card text.
   An arena permanent's ability was never proposed (v4.47's
   `arena-ability-policy-declines`): a price the policy cannot weigh is
   declined. This is the weighing, done where card text may be read, and it
   answers only for a payload whose worth is a NUMBER the seat can spend in
   the window it is asking about:

     pump   "Target attack gets +1{p}" on the chain link the seat itself is
            attacking with. The tap is the whole cost; `legal` has already
            refused it on the opponent's attack (`pumpTargetWhy`).
     draw   a draw paid out of the resources ALREADY FLOATING, with go again
            to keep the action point. Never a card pitched for it.
     res    resources, when `o.next` is a play that costs more than the pool
            holds and the gain covers the difference: the card it would have
            pitched stays in hand.
     ap     action points, when the seat holds two plays that each need one
            and cannot keep it, and can pay for both.

   `null` otherwise; `{uid, kind}` for the first (by uid) that qualifies.
   `o.next` is the action the policy is about to take; `o.kinds` narrows the
   answer; `o.maxPitch` is the policy's own cap on cards pitched for one
   play. Everything it asks is `legal`'s, so a refusal here is a policy bug. */
const arenaUseful = (g, seat, o) => {
  o = o || {};
  const sd = at(g, seat);
  const want = k => !o.kinds || o.kinds.indexOf(k) >= 0;
  const maxPitch = o.maxPitch || 2;
  const zoneCard = x => !x ? null : x.from === "arsenal" ? ((sd.arsenal && sd.arsenal.uid === x.uid) ? sd.arsenal : null)
    : (sd.hand || []).find(c => c && c.uid === x.uid) || null;
  const pitchOf = skip => (sd.hand || []).filter(c => c && skip.indexOf(c.uid) < 0 && (+c.pitch || 0) > 0)
    .map(c => +c.pitch).sort((a, b) => b - a).slice(0, maxPitch).reduce((a, b) => a + b, 0);
  const ents = (sd.board || []).filter(b => b && b.uid != null).slice()
    .sort((a, b) => String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0);
  for(const b of ents){
    if(boardAttackOf(g, seat, b.uid)) continue;
    const ab = BD.boardPow(b);
    if(!ab || legal(g, {t: "activate", uid: b.uid}, seat) != null) continue;
    const fx = PR.fxParse(ab);
    const ops = (fx.ops || []).filter(x => x && x[0] !== "noop");
    const gain = k => ops.reduce((n, x) => n + (x[0] === k ? (+x[1] || 0) : 0), 0);
    const cost = effCost(ab, sd, PR.costCtx(g, seat));
    if(!ops.length){
      if(want("pump") && (fx.self || 0) > 0) return {uid: b.uid, kind: "pump"};
      continue;
    }
    if(ops.every(x => x[0] === "draw")){
      if(want("draw") && fx.ga && (sd.deck || []).length && cost <= (sd.res || 0)) return {uid: b.uid, kind: "draw"};
      continue;
    }
    if(ops.every(x => x[0] === "res")){
      const nx = o.next && o.next.t === "play" ? zoneCard(o.next) : null;
      if(want("res") && nx){
        const c = effCost(nx, sd, PR.costCtx(g, seat));
        if(c > (sd.res || 0) && c <= (sd.res || 0) + gain("res") - cost) return {uid: b.uid, kind: "res"};
      }
      continue;
    }
    if(ops.every(x => x[0] === "ap")){
      if(want("ap") && o.next && o.next.t === "play" && (sd.ap || 0) === 1){
        const plays = [];
        [...(sd.hand || []), ...(sd.arsenal ? [sd.arsenal] : [])].forEach(c => {
          const from = (sd.arsenal && c.uid === sd.arsenal.uid) ? "arsenal" : "hand";
          if(c && !keepsActionPoint(g, seat, c.uid, from) && legal(g, {t: "play", uid: c.uid, from}, seat) == null)
            plays.push(c);
        });
        plays.sort((a, c) => effCost(a, sd, PR.costCtx(g, seat)) - effCost(c, sd, PR.costCtx(g, seat)));
        if(plays.length >= 2){
          const need = effCost(plays[0], sd, PR.costCtx(g, seat)) + effCost(plays[1], sd, PR.costCtx(g, seat)) + cost;
          if(need <= (sd.res || 0) + pitchOf([plays[0].uid, plays[1].uid])) return {uid: b.uid, kind: "ap"};
        }
      }
      continue;
    }
  }
  return null;
};
/* ---- AN ALLY PUMP WITH GO AGAIN GOES BEFORE THE ALLY ATTACK IT RAISES (P12a, SPXALLYPUMP) ----
   `arenaUseful`'s sibling for one shape it skips: an arena permanent that prints an attack AND a
   second ability ("bp"+uid, `build.boardPow`). Cutty Shark, Quick Clip: "Once per Turn Action -
   {r}: Your next ally attack this turn gets +1{p}. Go again". It was never activated (WITNESS.md,
   111 attacks, 0 uses): `arenaUseful` passes over any permanent `boardAttackOf` answers.
   For `sparring.js`, which reads no card text. `next` is the action the policy is about to take;
   when it is an ALLY attack (a bare board uid `boardAttackOf` calls "ally"), the answer is
   `{uid: "bp"+uid, cost, amt}` for the first board ability (by uid) that `legal` allows now, whose
   go again keeps the action point, whose whole payout is `buffNext` that the attacking ally
   matches, and whose cost plus the attack's fits in the pool and up to `o.maxPitch` hand cards
   (the attack's own card is on the board, so every hand card may pay). Null otherwise. */
const allyPumpFirst = (g, seat, next, o) => {
  if(!next || next.t !== "activate" || next.from != null || typeof next.uid === "string") return null;
  const sd = at(g, seat);
  const atk = boardAttackOf(g, seat, next.uid);
  const ally = (sd.board || []).find(x => x && x.uid === next.uid);
  if(!atk || atk.kind !== "ally" || !ally) return null;
  const maxPitch = (o && o.maxPitch) || 2;
  const ents = (sd.board || []).filter(b => b && b.uid != null).slice()
    .sort((a, b) => String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0);
  for(const b of ents){
    const ab = BD.boardPow(b);
    if(!ab || ab.uid !== "bp" + b.uid || legal(g, {t: "activate", uid: ab.uid}, seat) != null) continue;
    const fx = PR.fxParse(ab);
    const ops = (fx.ops || []).filter(x => x && x[0] !== "noop");
    if(!fx.ga || !ops.length || !ops.every(x => x[0] === "buffNext" && (+x[1] || 0) > 0
        && PR.qualMatches(x[2] || null, ally.card, {from: "ally", atk: true}))) continue;
    const cost = effCost(ab, sd, PR.costCtx(g, seat));
    const need = cost + (+atk.cost || 0) - (sd.res || 0);
    const got = (sd.hand || []).filter(c => c && (+c.pitch || 0) > 0).map(c => +c.pitch)
      .sort((a, c) => c - a).slice(0, maxPitch).reduce((a, c) => a + c, 0);
    if(need > got) continue;
    return {uid: ab.uid, cost, amt: ops.reduce((n, x) => n + (+x[1] || 0), 0)};
  }
  return null;
};
/* ---- IS THIS SHEET A TRAVERSE, AND WHICH MODE IS WHICH? (v6.46) ----------
   For `sparring.js`, which reads no card text: the end phase's "you may
   traverse" sheet (`effects.beginEndPhase` step 10) is a modal whose one
   mode runs a `traverse` op. Null for any other sheet. */
const traverseOffer = (g, seat) => {
  const p = g && g.prompt;
  if(!p || p.tag !== "modal" || p.choice != null || (p.side || 0) !== seat) return null;
  const opts = p.options || [];
  const go = opts.findIndex(o => (o && o.ops || []).some(op => op && op[0] === "traverse"));
  if(go < 0 || opts.length !== 2) return null;
  return {go, stay: 1 - go};
};
const keepsActionPoint = (g, seat, uid, from) => {
  const sd = at(g, seat);
  let c = null, route = from, atk = false;
  if(from === "board"){
    const b = (sd.board || []).find(x => x && x.uid === uid);
    const ba = b && boardAttackOf(g, seat, uid);
    if(!ba) return false;
    c = b.card; route = ba.kind; atk = true;
    if(ba.kind === "ally"){
      if(PR.allyAttack(c).ga) return true;
    } else {
      const aa = PR.auraAttackOf(c, sd, {yourTurn: seat === g.turnPlayer,
                                         discount: bOf(g, seat).auraDiscount});
      if(aa && aa.ga) return true;                        /* Iris's quoted "Go again" (v6.47) */
      if(aa && aa.gaWithCounters && (((sd.counters || {})[uid] || {}).pow || 0) > 0) return true;
    }
  } else if(from === "weapon"){
    /* A WEAPON'S SWING (SPXDAGGER, M11): asked the way `effects.execute` asks an activation, whose go
       again is the card's `fx.ga` — Mark of the Huntsman's "Attack. Go again" (see `allyAttack`'s note
       in parser.js). No sparring caller passed "weapon" before, so every other route reads as it did. */
    c = (sd.gear || []).find(x => x && x.uid === uid && x.power != null) || null;
    if(!c) return false;
    if(PR.fxParse(c).ga === true) return true;
    atk = true;
  } else {
    c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
      : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
    /* A PLAY FROM THE BANISHED ZONE ANSWERS THE HERO'S GRANT AND NOTHING ELSE
       (v6.44). This reader has never looked in the banished zone, and reading
       a banished card's own go again here would move every hero who plays
       from banish (a policy change, to be measured). The Usurper's grant is
       asked because most blood debt attacks are played from there, and no
       dealt hero prints it. */
    if(from === "banish"){
      const bc = (sd.banish || []).find(x => x && x.uid === uid), fk = bOf(g, seat).firstAtkGaKw;
      return !!(bc && fk && TY.isAttack(bc) && PR.printedKw(bc, fk) && ((sd.hist || {}).atkKws || []).indexOf(fk) < 0);
    }
    if(!c) return false;
    if(!PR.abilityGa(c) && PR.fxParse(c).ga === true) return true;
    atk = TY.isAttack(c);
    if(atk && c._arsGA && c._upTurn === g.turn) return true;
    /* THE HERO'S FIRST-ATTACK GRANT (v6.44) — Viserai, Usurper's "the first
       attack action card with blood debt you play each turn gets go again",
       asked the way `effects.execute` asks it. */
    { const fk = bOf(g, seat).firstAtkGaKw;
      if(atk && fk && PR.printedKw(c, fk) && ((sd.hist || {}).atkKws || []).indexOf(fk) < 0) return true; }
  }
  if(atk && sd.gaNext) return true;
  const qc = atk ? {from: route, atk: true} : {from: route};
  return (sd.gaNextQ || []).some(x => x && x.q && PR.qualMatches(x.q, c, qc));
};
/* ---- DOES THIS CARD'S OWN CONDITIONAL GO AGAIN HOLD NOW? (SPXCONDGA) ----
   `keepsActionPoint`'s sibling, for `sparring.js`, which reads no card text. That reader answers
   printed go again, a face-up arsenal stamp, the hero's first-attack grant and waiting grants, but
   never a card's OWN gated go again: Cinderskin Devotion / Hot on Their Heels / Enflame the
   Firebrand / Display Loyalty ("If you control 2 or more Draconic chain links, this gets go
   again"), Scar for a Scar ("If you have less {h} than an opposing hero"), and 13 heroes' worth
   more. True when a `ga` gate of the card the seat holds in `from` ("hand" / "arsenal") is true
   NOW by `effects.gatesMetNow` — the engine's own gate loop, decidable gates only, the attack's
   own Draconic link counted. Kept apart from `keepsActionPoint` so that reader's judge-side
   callers (`arenaUseful`, `chargeMore`) are unchanged; `sparring.js` asks both behind SPXCONDGA. */
const condGaNow = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c) return false;
  return withFx(g, fx => fx.gatesMetNow(g, seat, c, from)).some(x => x[1] === "ga");
};
/* ---- WHICH ATTACKS COULD TAKE THIS GRANT NOW? (v5.38, QUEUE v4 H4) ----

   `keepsActionPoint`'s sibling, for `sparring.js`, which reads no card
   text. A non-attack whose WHOLE payload is next-attack grants — `buffNext`
   / `gaNext` ops, no condition, no optional cost — does nothing unless an
   attack its printed qualifier admits follows it: Avast Ye! played with
   only a non-Pirate attack in hand is a card spent for a log line.

   `null` for anything that is not such a pure grant (this reader only
   speaks about a grant). Otherwise the attacks LEGAL RIGHT NOW the
   qualifier admits — from hand or arsenal (never the grant itself), an
   attacking board entry, a weapon swing — as `{uid, from, cost}` with the
   printed cost, so the caller asks its own affordability question.
   Matched through `qualMatches`, the matcher `execute` spends a grant with. */
const GRANT_Q = {buffNext: 2, gaNext: 1};
/* THE QUALIFIERS OF A PURE GRANT, or null for a card that is not one. A boo is a rider, not a
   second payload (H29): Villainous Pose and Prime the Crowd are "your next attack gets +N" with
   the crowd booing beside it, and they were played with no attack to take the +N because the
   boo made them read as something else. Anything else printed on the card still disqualifies it. */
/* AN OPTIONAL PICK THE SEAT CANNOT USE IS NOT A SECOND PAYLOAD (H-DAGGER residue, `o.idlePick`).
   Up Sticks and Run prints "you may retrieve a dagger from your graveyard" (an optional pick,
   {r} to equip) beside "your next dagger attack this turn gets +4". With nothing in the
   graveyard to pick, or a pick with a price (the seat's own answer declines every priced
   pick), the retrieve does not happen, so
   the card is a pure grant and waits for a swing it can pay for. Measured: 19 of 39 grants
   were lost, every one with the dagger's {r}{r} out of reach after Up Sticks. */
const idlePick = (op, c, sd) => {
  if(!op || op[0] !== "pickPrompt" || !op[1] || op[1].min !== 0) return false;
  if(!(PM.promptPickPool(sd || {}, op[1]) || []).length) return true;
  /* A PRICED optional pick is one this seat's own answer declines (`autoAnswer`: H12 takes
     only free picks, and every priced pick keeps its refusal), so it never happens either. */
  if((op[1].cost || 0) > 0) return true;
  const left = ((sd && sd.res) || 0) - (+c.cost || 0)
    + ((sd && sd.hand) || []).reduce((t, h) => t + (h && h.uid !== c.uid ? (+h.pitch || 0) : 0), 0);
  return (op[1].cost || 0) > left;
};
const grantQs = (c, sd, o) => {
  const fx = PR.fxParse(c);
  const ops = (fx.ops || []).filter(x => x && x[0] !== "noop" && !(o && o.idlePick && idlePick(x, c, sd)));
  if(!ops.length || (fx.conds || []).length || fx.optCost) return null;
  if(!ops.every(o => GRANT_Q[o[0]] != null || o[0] === "boo")) return null;
  const grants = ops.filter(o => GRANT_Q[o[0]] != null);
  return grants.length ? grants.map(o => o[GRANT_Q[o[0]]] || null) : null;
};
const grantTakers = (g, seat, uid, from, o) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c) return null;
  const qs = grantQs(c, sd, o);
  if(!qs) return null;
  const takes = (card, route) => qs.some(q => !q || PR.qualMatches(q, card, {from: route, atk: true}));
  const out = [];
  const cards = (sd.hand || []).map(h => ({h, f: "hand"}))
    .concat(sd.arsenal ? [{h: sd.arsenal, f: "arsenal"}] : []);
  for(const {h, f} of cards)
    if(h && h.uid !== uid && TY.isAttack(h) && takes(h, f)
       && legal(g, {t: "play", uid: h.uid, from: f, target: "hero"}, seat) == null)
      out.push({uid: h.uid, from: f, cost: +h.cost || 0});
  for(const b of sd.board || []){
    const ba = b && boardAttackOf(g, seat, b.uid);
    if(ba && takes(b.card, ba.kind)
       && legal(g, {t: "activate", uid: b.uid, target: "hero"}, seat) == null)
      out.push({uid: b.uid, from: "board", cost: ba.cost || 0});
  }
  for(const w of sd.gear || [])
    if(w && PR.isWeapon(w) && takes(w, "weapon")
       && legal(g, {t: "activate", uid: w.uid}, seat) == null)
      out.push({uid: w.uid, from: "weapon", cost: +w.cost || 0});
  return out;
};
/* ---- WOULD THIS LAND NOTHING RIGHT NOW? (QA-B H-3/H-4/H-5, ship/ai-misplays) ----
   For `sparring.js`, which reads no card text. A card in hand or arsenal, or a
   piece of gear's activated ability, whose EVERY op would resolve into nothing
   on the board as it stands — the play or the activation is a card (or a
   resource and a piece) spent for a feed line:

     ctrPut   "Put a +1{p} counter on an aura you control with ward" with no
              such aura (Uphold Tradition) — `effects.ctrPutCands`, the reader
              the op itself resolves through.
     token    a Frostbite "in an exposed head, chest, arms or legs zone" of a
              hero with none exposed (Frost Spike) — `game.hasExposedZone`, the
              gate the op itself asks.
     gaNext   "the next NON-ATTACK action card you play this turn gets go
              again" with no other non-attack action card the seat can play
              from any zone `legal` admits (Mage Master Boots, Gravy's watery
              grave included).

   Anything else — a condition, an op this list does not know — is not
   "nothing", so the answer is false: the reader only speaks where it can
   prove the payout empty, and the policy otherwise plays as it did. */
const LANDS_ZONES = ["hand", "arsenal", "grave", "banish"];
/* A TAKER COUNTS ONLY IF THE SEAT WOULD PLAY IT (gravy-kayo-1, v6.10's open item).
   Loot the Arsenal is a non-attack action card, legal and free, and its whole text
   is a grant for "your next Pirate ALLY attack": with no ally attack to take that,
   the grant-wait rule (`grantTakers`, v5.38) holds it to the end of the turn — so
   Mage Master Boots was destroyed for a go again that card was never going to use.
   A pure grant with no taker, or a card that would itself land nothing, is no taker. */
const takerPlays = (g, seat, uid, z) => {
  if(z === "hand" || z === "arsenal"){
    const t = grantTakers(g, seat, uid, z);
    if(t && !t.length) return false;
    /* one level deep: two cards that each grant a non-attack go again would
       otherwise ask each other forever; at depth the taker is taken at its word */
    if(TAKER_DEPTH < 1){
      TAKER_DEPTH++;
      try { if(landsNothing(g, seat, uid, z)) return false; } finally { TAKER_DEPTH--; }
    }
  }
  return true;
};
let TAKER_DEPTH = 0;
const nonAtkPlayable = (g, seat, except) => {
  const sd = at(g, seat);
  for(const z of LANDS_ZONES){
    const cs = z === "arsenal" ? (sd.arsenal ? [sd.arsenal] : []) : (sd[z] || []);
    for(const c of cs)
      if(c && c.uid != null && c.uid !== except && TY.isAction(c) && !TY.isAttack(c)
         && legal(g, {t: "play", uid: c.uid, from: z}, seat) == null
         && takerPlays(g, seat, c.uid, z)) return true;
  }
  return false;
};
/* THE NON-ATTACK ACTION CARDS THE SEAT WOULD PLAY NOW (SPXBOOTS), for `sparring.js`:
   every card `nonAtkPlayable` would count, as `{uid, from}` — legal now, an action
   that is not an attack, and a taker the seat would play (`takerPlays`). */
const nonAtkHeld = (g, seat) => {
  const sd = at(g, seat), out = [];
  for(const z of LANDS_ZONES){
    const cs = z === "arsenal" ? (sd.arsenal ? [sd.arsenal] : []) : (sd[z] || []);
    for(const c of cs)
      if(c && c.uid != null && TY.isAction(c) && !TY.isAttack(c)
         && legal(g, {t: "play", uid: c.uid, from: z}, seat) == null
         && takerPlays(g, seat, c.uid, z)) out.push({uid: c.uid, from: z});
  }
  return out;
};
const opLandsNothing = (g, seat, op, except) => {
  const k = op && op[0], spec = (op && op[1]) || {};
  if(k === "ctrPut") return !E.ctrPutCands(at(g, seat), spec).length;
  if(k === "token"){
    const where = op[4] || null;
    if(!where || where.zone !== "exposed") return false;
    return !GM.hasExposedZone(at(g, op[3] === "foe" ? 1 - seat : seat));
  }
  if(k === "gaNext") return !!(spec && spec.nonAtk) && !nonAtkPlayable(g, seat, except);
  /* A CARD MADE TO BE PLAYED THIS TURN, OR PRIMED FOR IT, THAT NOTHING CAN PLAY (J413, Gemini, v9.83). With the last action point gone
     Fai still broke Pouncing Paws for a Crouching Tiger and Tearing Shuko for its +2{p}: 45 times each in 102 games, and not once was a
     Tiger played after it (with a point left: 57 of 57). Asked of `legal`, on a copy with the made card where its op puts it. */
  if(k === "mkBanish" || k === "namedBuff") return !namedPlayable(g, seat, op[1], k === "mkBanish");
  return false;
};
const namedPlayable = (g, seat, name, made) => {
  const is = x => PR.norm(x.name) === PR.norm(name);
  if(made){
    const rec = C.resolveEntry(getDb(), {name, p: 0, code: null, q: 1}); if(!rec || !rec.resolved) return false;
    const card = {...rec, name: rec.dbName || rec.name, uid: "ask-made", _playTurn: g.turn};
    g = {...g, sides: g.sides.map((s, i) => i === seat ? {...s, banish: [card, ...(s.banish || [])]} : s)};
    return legal(g, {t: "play", uid: card.uid, from: "banish", target: "hero"}, seat) == null;
  }
  const sd = at(g, seat);
  return LANDS_ZONES.some(z => (z === "arsenal" ? [sd.arsenal] : sd[z] || []).some(c => c && c.uid != null && is(c) && legal(g, {t: "play", uid: c.uid, from: z, target: "hero"}, seat) == null));
};
const landsNothing = (g, seat, uid, from) => {
  const sd = at(g, seat);
  let c = null;
  if(from === "gear"){
    const piece = (sd.gear || []).find(x => x && x.uid === uid);
    c = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  } else if(from === "arsenal") c = sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null;
  else if(from === "hand") c = (sd.hand || []).find(x => x && x.uid === uid) || null;
  if(!c) return false;
  const fx = PR.fxParse(c);
  if((fx.conds || []).length || fx.optCost) return false;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  return ops.length > 0 && ops.every(o => opLandsNothing(g, seat, o, uid));
};
/* ---- WHO COULD TAKE AN INSTANT-SPEED GRANT? (SPXSTIRIDLE) ----
   For `sparring.js`, which reads no card text. A card whose WHOLE payload is "you may play
   your next <qualifier> card this turn as though it were an instant" (`instantNext` ops, no
   condition, no optional cost: Stir the Aetherwinds) lands nothing unless a card the
   qualifier admits follows it. null for anything that is not such a pure grant; otherwise
   how many OTHER cards the seat holds that the qualifier admits, by zone: `{hand, arsenal}`,
   matched through `qualMatches`, the matcher `takeInstantNext` spends the grant with.
   Measured: Iyslander cast Stir from her arsenal on the opponent's turn 16 times in 96
   games, pitched hand cards for its {r}{r} every time, and followed it with nothing. */
const instantNextTakers = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c) return null;
  const fx = PR.fxParse(c);
  if((fx.conds || []).length || fx.optCost) return null;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  if(!ops.length || !ops.every(o => o[0] === "instantNext" && o[1] && o[1].q)) return null;
  const takes = (card, f) => ops.some(o => PR.qualMatches(o[1].q, card, {from: f}));
  return {hand: (sd.hand || []).filter(h => h && h.uid !== uid && takes(h, "hand")).length,
          arsenal: sd.arsenal && sd.arsenal.uid !== uid && takes(sd.arsenal, "arsenal") ? 1 : 0};
};
/* ---- A DRAW PAID WITH A DISCARD THE SEAT GETS BACK (SPXCROWN) ----
   For `sparring.js`, which reads no card text. A gear piece whose ability is a
   go-again draw, costs no resource, and is paid by discarding a card from hand
   (Carrion Crown: "Discard an ally, destroy this: Draw a card. Go again") is a
   free card when EVERY card the discard could take is still playable from the
   graveyard once it lands there (Gravy Bones' watery grave): the discard is not
   a loss and the draw is a gain. Asked of `legal` on a copy of the state with the
   card moved, so the seat is never told a card comes back that the judge would
   refuse. False otherwise, and for a piece `legal` will not activate now. */
const discardDrawPiece = (g, seat, uid) => {
  const sd = at(g, seat);
  const piece = (sd.gear || []).find(x => x && x.uid === uid);
  const pc = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  if(!pc || !(sd.deck || []).length) return false;
  const fx = PR.fxParse(pc);
  if(!fx.ga || (fx.conds || []).length || fx.optCost || (+pc.cost || 0) > 0) return false;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  if(!ops.length || !ops.every(o => o[0] === "draw")) return false;
  const dc = PR.abDiscardCost(pc);
  if(!dc || legal(g, {t: "activate", uid}, seat) != null) return false;
  const cands = (sd.hand || []).filter(c => c && PM.promptFilter(dc)(c));
  if(!cands.length) return false;
  return cands.every(c => {
    const moved = Object.assign({}, sd, {hand: sd.hand.filter(x => x !== c),
      grave: [...(sd.grave || []), Object.assign({}, c, {_gy: g.turn})]});
    const rich = Object.assign({}, g, {sides: g.sides.map((s, i) => i === seat ? moved : s)});
    return legal(rich, {t: "play", uid: c.uid, from: "grave"}, seat) == null;
  });
};
/* ---- A PIECE WHOSE WHOLE PAYOUT IS A NON-ATTACK GO AGAIN (SPXBOOTS) ----
   For `sparring.js`, which reads no card text. True for a gear piece (not a
   weapon) whose activated ability does nothing but grant "the next non-attack
   action card you play this turn gets go again" (Mage Master Boots). Whether a
   card would take it is `landsNothing`'s question, and whether a held card now
   keeps the action point because of it is `keepsActionPoint`'s. */
const gaNextPiece = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  const pc = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  if(!pc) return false;
  const fx = PR.fxParse(pc);
  if((fx.conds || []).length || fx.optCost || (fx.onHit || []).length || fx.self) return false;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  return ops.length > 0 && ops.every(o => o[0] === "gaNext" && o[1] && o[1].nonAtk);
};
/* ---- A CARD THAT PUMPS A WEAPON THE SEAT HAS YET TO SWING (SPXGLISTEN) ----
   For `sparring.js`, which reads no card text. A card in hand or arsenal whose
   whole payout is +1{p} counters put on weapons the seat controls (`ctrPut`
   kind "pow" filtered to weapons, beside the `ctrEnd` wipe that comes with it):
   Glisten, "Distribute up to four +1{p} counters among any number of weapons you
   control". Answers `{n, weapon}` — the counters it puts and the uid of a weapon
   it reaches (`effects.ctrPutCands`, the reader the op resolves through) that
   `legal` lets the seat swing right now — or null. Anything else on the card
   (a condition, an optional cost, another op) is not this shape: null. */
const weaponPumpOf = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
    : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) || null : null;
  if(!c) return null;
  const fx = PR.fxParse(c);
  if((fx.conds || []).length || fx.optCost || fx.self || (fx.onHit || []).length) return null;
  const ops = (fx.ops || []).filter(o => o && o[0] !== "noop");
  const puts = ops.filter(o => o[0] === "ctrPut");
  if(!puts.length || !ops.every(o => o[0] === "ctrPut" || o[0] === "ctrEnd")) return null;
  let n = 0, weapon = null;
  for(const o of puts){
    const spec = o[1] || {};
    if(spec.kind !== "pow" || !spec.filter || spec.filter.ty !== "weapon") return null;
    n += +spec.n || 0;
    const w = E.ctrPutCands(sd, spec).filter(x => PR.isWeapon(x) && x.uid != null)
      .sort((a, b) => String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0)
      .find(x => legal(g, {t: "activate", uid: x.uid}, seat) == null);
    if(w && weapon == null) weapon = w.uid;
  }
  return n > 0 && weapon != null ? {n, weapon} : null;
};
/* ---- DOES THE ATTACK ON THE CHAIN ALREADY GO AGAIN? (QA-A H-5, ship/ai-misplays) ----
   For `sparring.js`, which reads no card text. True when the open link has go
   again now (`pend.ga`: its own printed keyword, a face-up arsenal grant such as
   Swift Shot's, a grant already taken) or is certain to get it when it resolves:
   a late "if this card's {p} is greater than its base, it gets go again"
   (Bolt'n' Shot) on a link already pumped above its base (`effects.pendPumped`,
   the reader the resolution's own check agrees with). */
const linkGoesAgain = g => {
  const p = g && g.pend;
  if(!p || !p.card) return false;
  if(p.ga || g._gaGrant) return true;
  return (p.lateConds || []).some(x => x && x.cond === "pumped" && x.op && x.op[0] === "ga") && E.pendPumped(g);
};
/* AN ABILITY WHOSE WHOLE PAYOUT IS THAT LINK'S GO AGAIN, GIVEN TO A LINK THAT HAS IT
   (Bolt'n Boots: "{r}, destroy this: Target arrow attack with {p} greater than its base
   gets go again"). Its cost buys nothing: the piece and the resource are spent for a
   go again the attack already carries. False for any piece whose payout is anything else. */
const gaAbilityRedundant = (g, seat, uid) => {
  const piece = (at(g, seat).gear || []).find(x => x && x.uid === uid);
  const pc = piece && !PR.isWeapon(piece) ? piece.powCard : null;
  if(!pc) return false;
  const fx = PR.fxParse(pc);
  const more = (fx.ops || []).some(o => o && o[0] !== "noop") || (fx.onHit || []).length
    || (fx.onHitHero || []).length || (fx.conds || []).length || fx.self;
  return !!fx.ga && !more && linkGoesAgain(g);
};
/* ---- A PAID GO AGAIN THE SEAT WOULD SPEND (QA-A H-3, ship/ai-misplays) ----
   For `sparring.js`, which reads no card text. True when the open sheet is a
   `pay` whose WHOLE payout is go again (`ops` all `ga`) for the seat's own open
   attack, the attack does not already go again (`linkGoesAgain`), no resource is
   asked, and the action point it keeps buys something: an attack card in hand or
   arsenal the seat could pay for, or a weapon not yet swung this turn (Dorinthea's
   "attack an additional time with that weapon" clears that very limit on a hit).
   Refraction Bolters: "When a weapon attack you control hits, you may destroy
   this. If you do, the attack gets go again" — declined 16 of 16 times by the
   price rule, which cannot weigh a piece against a second swing. */
const apBuys = (g, seat, except) => {
  const sd = at(g, seat), hand = sd.hand || [];
  const pitch = skip => hand.reduce((t, c) => t + (c && c.uid !== skip ? (+c.pitch || 0) : 0), 0);
  const pays = c => (+c.cost || 0) <= (sd.res || 0) + pitch(c.uid);
  const cards = hand.concat(sd.arsenal ? [sd.arsenal] : []);
  if(cards.some(c => c && TY.isAttack(c) && pays(c))) return true;
  return (sd.gear || []).some(w => w && w.uid !== except && PR.isWeapon(w) && w.power != null
    && !(sd.weaponUsed || {})[w.uid] && pays(w));
};
const payBuysGoAgain = (g, seat) => {
  const p = g && g.prompt;
  if(!p || p.tag !== "pay" || (p.side || 0) !== seat || (p.cost || 0) > 0) return false;
  const ops = (p.ops || []).filter(o => o && o[0] !== "noop");
  if(!ops.length || !ops.every(o => o[0] === "ga")) return false;
  if(!g.pend || g.pend.by !== seat || linkGoesAgain(g)) return false;
  return apBuys(g, seat, p.destroyUid);
};
/* ---- WHOSE DECK TO LOOK AT (Scout the Periphery, ship/ai-misplays) ----
   For `sparring.js`, which reads no card text. The open sheet is a modal whose
   every mode is one private look at the top card of a deck: `["reveal",1,"look"]`
   (the seat's own) or `["reveal",1,"look","foe"]` (the opponent's), which is how
   "look at the top card of target hero's deck" parses. A look is worth only the
   information it adds, so the answer is the deck whose top card the seat does NOT
   already know: a known top (`_kt`, a reveal both seats saw) or a look of its own
   still standing on that card (`revealed._to`). Neither or both known: the
   opponent's deck, where the policy can least infer what is coming. Answers
   `{i, own}` (the mode, and whether it is the seat's own deck); null when the
   sheet is anything else. */
const lookChoice = (g, seat) => {
  const p = g && g.prompt;
  if(!p || p.tag !== "modal" || (p.side || 0) !== seat || !Array.isArray(p.options)) return null;
  const whose = p.options.map(o => {
    const ops = ((o && o.ops) || []).filter(x => x && x[0] !== "noop");
    if(ops.length !== 1 || ops[0][0] !== "reveal" || ops[0][2] !== "look") return null;
    return ops[0][3] === "foe" ? 1 - seat : seat;
  });
  if(whose.some(w => w == null)) return null;
  const r = g.revealed;
  const knows = owner => {
    const top = ((at(g, owner) || {}).deck || [])[0];
    if(!top) return true;                                       /* nothing to learn from an empty deck */
    if(top._kt) return true;
    return !!(r && r._to === seat && String(r.uid) === String(top.uid)
              && (owner === seat ? r._from == null : r._from === owner));
  };
  const foe = 1 - seat;
  const want = knows(foe) && !knows(seat) ? seat : foe;
  const i = whose.indexOf(want);
  return i >= 0 ? {i, own: want === seat} : null;
};
/* ---- WEAPON SWINGS A PENDING GRANT WOULD PUMP (H-DAGGER, trainer QA census) ----
   For `sparring.js`, which reads no card text. A "your next <qualifier> attack this
   turn gets +N" already taken (`buffQ`, or an unqualified `buffNext`) is spent by the
   next attack it admits, matched with `qualMatches` — the matcher `execute` spends it
   with. The policy ranked hand attacks on printed power and swung a weapon only after,
   so Arakni played Up Sticks and Run ("your next dagger attack this turn gets +4") and
   then led with Mark the Prey (3) over the 1-power dagger that would have swung for 5:
   34 of 38 such grants expired (rule policy, 28 games). Answers each weapon the seat can
   legally swing now that a pending grant admits, as `{uid, power, bonus}`: its printed
   power plus +1{p} counters, plus the grant. */
/* ONLY A GRANT NO HAND ATTACK COULD TAKE (v6.19 regression, Lyath). A pending grant that a
   hand or arsenal attack would take just as well — Lyath's Might token's unqualified "your next
   attack this turn gets +1{p}" — gives the weapon no edge over them: counting it on the weapon
   alone put Titan's Fist ({r}{r}{r}, pitched for) ahead of the hand attacks that would have
   carried the same +1, and Lyath fell from 8.00 to 3.00 wins of 28 (own seat, rule policy). A
   grant the qualifier keeps to weapons and daggers (Up Sticks and Run, Warrior's Valor) still
   counts. With no attack in hand or arsenal the weapon is the only taker, so nothing changes. */
const grantedSwings = (g, seat) => {
  const sd = at(g, seat) || {};
  const q = sd.buffQ || [], bn = sd.buffNext || 0;
  if(!q.length && !bn) return [];
  const handAtks = (sd.hand || []).map(c => ({c, f: "hand"}))
    .concat(sd.arsenal ? [{c: sd.arsenal, f: "arsenal"}] : [])
    .filter(x => x.c && TY.isAttack(x.c) && (+x.c.power || 0) > 0);
  const exclusive = e => !handAtks.some(x => !e.q || PR.qualMatches(e.q, x.c, {from: x.f, atk: true}));
  return (sd.gear || []).filter(w => w && PR.isWeapon(w) && w.power != null
      && legal(g, {t: "activate", uid: w.uid}, seat) == null)
    .map(w => {
      const bonus = (bn && !handAtks.length ? bn : 0)
        + q.filter(e => e && (!e.q || PR.qualMatches(e.q, w, {from: "weapon", atk: true})) && exclusive(e))
        .reduce((t, e) => t + (e.amt || 0), 0);
      const ctr = ((sd.counters || {})[w.uid] || {}).pow || 0;
      return bonus > 0 ? {uid: w.uid, power: (+w.power || 0) + ctr + bonus, bonus} : null;
    }).filter(Boolean);
};
/* THE HAND ATTACKS A GRANT BEING PAID FOR STILL HAS TO TAKE (H29). While its payment is open the
   card is lifted onto `pending`, where `grantTakers` cannot find it and `legal` refuses every
   play, so this answers for the card itself and asks no legality: `{uid, cost, power}` of each
   hand attack its qualifier admits, or null when the card is not a pure grant. An arsenal card
   or a weapon cannot be pitched, so neither needs keeping. `sparring.js` keeps the best one
   out of the pitch. */
const grantReserve = (g, seat, card) => {
  const qs = card && card.name ? grantQs(card) : null;
  if(!qs) return null;
  return (at(g, seat).hand || []).filter(h => h && h.uid !== card.uid && TY.isAttack(h)
      && qs.some(q => !q || PR.qualMatches(q, h, {from: "hand", atk: true})))
    .map(h => ({uid: h.uid, cost: +h.cost || 0, power: +h.power || 0}));
};
/* ---- A CARD THAT MARKS FROM THE HAND, AND THE ATTACK THAT CASHES IT (H26) ----

   Reaper's Call prints "Instant - Discard this: Mark target opposing hero",
   and nothing in `sparring.js` ever activated a hand ability: the card was
   only ever swung as a 1-3 power attack, so Arakni's mark engine (+1{p} and
   go again on a stealth attack at a marked hero, the riders that read "hits
   a marked hero") ran on whatever marks Mark the Prey and the daggers
   happened to leave. An instant costs no action point (CR 8.1.6), so the
   discard is free of the turn's one point and can come before the swing.

   `markFirst` answers the uid of a hand card whose ability marks, when the
   opposing hero is NOT yet marked and a DIFFERENT attack the seat could
   play now (so it has the action point for it) would cash the mark: a stealth attack
   when the hero reads marked-and-stealth (`stealthMarkedBuff`), or an attack
   whose on-hit text is gated on a marked hero (`condOnHit`). Null otherwise:
   a mark with nothing to spend it on is a card for nothing, and a hit wears
   the mark off again (`effects.wearMark`), so it is asked again after one.
   For `sparring.js`, which reads no card text. */
const markFirst = (g, seat) => {
  const sd = at(g, seat);
  if(at(g, P.other(seat)).marked) return null;
  const buff = (bOf(g, seat).stealthMarkedBuff || 0) > 0;
  const cashes = c => TY.isAttack(c)
    && ((buff && PR.printedKw(c, "stealth"))
        || (PR.fxParse(c).condOnHit || []).some(e => e && e.cond === "marked"));
  const marker = (sd.hand || []).filter(c => {
    const ha = c && PR.fxParse(c).handAbility;
    return ha && (ha.ops || []).some(o => o && o[0] === "mark");
  }).sort((a, b) => String(a.uid) < String(b.uid) ? -1 : 1)
    .find(c => legal(g, {t: "activate", from: "hand", uid: c.uid}, seat) == null);
  if(!marker) return null;
  const src = (sd.hand || []).map(c => ({c, f: "hand"})).concat(sd.arsenal ? [{c: sd.arsenal, f: "arsenal"}] : []);
  const taker = src.find(x => x.c && x.c.uid !== marker.uid && cashes(x.c)
    && legal(g, {t: "play", uid: x.c.uid, from: x.f, target: "hero"}, seat) == null);
  return taker ? {uid: marker.uid, takers: [taker.c.uid]} : null;
};
/* ---- HOW MUCH OF THIS SEAT'S DECK WOULD A BOOST PAY OFF? (v5.37) ------

   `keepsActionPoint`'s sibling, for `sparring.js`, which reads no card text.
   The ORDER of a deck is hidden and its COMPOSITION is not: a player knows
   the decklist minus every card seen, which is the remaining deck as a
   multiset. So this is the share of `deck` (never the hand, never the top
   card) that `parser.boostPays` answers yes for. An empty deck answers 0. */
const boostShare = (g, seat) => {
  const deck = (at(g, seat).deck || []);
  if(!deck.length) return 0;
  return deck.filter(c => PR.boostPays(c)).length / deck.length;
};
/* ---- HOW MUCH ARCANE DAMAGE DOES THIS CARD PRINT? (v5.39) --------------

   `keepsActionPoint`'s sibling, for `sparring.js`, which reads no card text
   (QUEUE v4 H5). `parser.arcAmount` is the one reader: the card's
   UNCONDITIONAL arcane ops (the same number Blaze's ability charges as its
   price), so a gated "instead deal 6" is not counted and an X is not
   guessed. A card the seat does not hold in that zone answers 0. */
const arcaneOf = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" || from === "banish" ? (sd[from] || []).find(x => x && x.uid === uid) : null;
  return c ? PR.arcAmount(c) : 0;
};
/* ---- WHAT CAN THE HERO'S COUNTER-SPENDING PICK TAKE? (v6.53, SPXENERGY) ----
   Blaze's "Remove X energy counters: banish a Wizard non-attack ... deals
   arcane damage equal to X. You may play it this turn as though it were an
   instant." `sparring.js` reads no card text, so this answers for it: null
   when the hero's ability is not a counter-spending pick; otherwise every
   card the pick would admit NOW (the SAME filter `legal` and the queue site
   build, bounded by the counters held), with its arcane and printed cost.
   Measured before: the ability was activated 93 times in 32 games and the
   sheet declined every time ("optional"), so ~10 energy sat unspent a game. */
const ctrPickTakers = (g, seat) => {
  const sd = at(g, seat), ab = bOf(g, seat).HPOW;
  if(!ab) return null;
  const pk = (PR.fxParse(ab).ops || []).find(op => op[0] === "pickPrompt" && op[1] && op[1].ctrSpend);
  if(!pk) return null;
  const held = ((sd.counters || {}).hero || {})[pk[1].ctrSpend] || 0;
  const f = PM.promptFilter(Object.assign({}, pk[1].filter, {arcLe: held}));
  return (sd[pk[1].zone || "hand"] || []).filter(c => c && f(c))
    .map(c => ({uid: c.uid, card: c, arc: PR.arcAmount(c), cost: c.cost || 0}));
};
/* ---- DOES TURNING THE ARSENAL CARD FACE-UP PAY? (SPXFLIPCRUSH) ----
   For `sparring.js`, which reads no card text. Bravo's hero ability: "Turn a face-down card in
   your arsenal face-up. If it has crush, it gets +2{p} and dominate this turn. Go again" — one
   `arsTurn` op whose rider carries its qualifier (`{ifKw: "crush", pow, kw}`). null when the
   ability (the hero's for "hpow"/"hero", else a gear piece's) is not an arsenal turn with a
   rider; otherwise `{pays, cost, uid}`: `pays` is true only for a FACE-DOWN arsenal card the
   rider applies to (`parser.arsGrantMet`, the body `effects.applyArsGrant` grants with), `cost`
   the ability's printed resource cost, `uid` the arsenal card's. Census (96 games): 65 uses, 33
   on a card without crush ({r}{r} for nothing), 32 on crush, with a crush card face-down at
   the start of 422 of 1171 turns. */
const arsTurnPays = (g, seat, uid) => {
  const sd = at(g, seat);
  const ab = (uid === "hpow" || uid === "hero") ? bOf(g, seat).HPOW
           : ((sd.gear || []).find(x => x && x.uid === uid) || {}).powCard;
  if(!ab) return null;
  const op = (PR.fxParse(ab).ops || []).find(o => o && o[0] === "arsTurn");
  if(!op || !op[1]) return null;
  const c = sd.arsenal;
  return {pays: !!c && !c._faceUp && PR.arsGrantMet(c, op[1]), cost: +ab.cost || 0, uid: c ? c.uid : null};
};
/* ---- WHAT DOES A CHARGE DO FOR THIS PLAY? (v5.41, QUEUE v4 H6) -------
   `keepsActionPoint`'s sibling, for `sparring.js`, which reads no card
   text. Boltyn's deck turns on "if you've charged this turn" (`charged`,
   off `hist.charged`, which CR 4.4.4 clears). For a card the seat holds in
   `from` ("hand" / "arsenal") or a weapon it has equipped ("weapon"):
     charged  has the seat charged its soul this turn;
     offers   the card prints an additional-cost charge (`fx.chargeCost`);
     gaIf     its go again is gated on having charged ({cond:"charged",
              op:["ga"]} in `fx.conds`);
     base     its printed base power (`effects.basePowOf`);
     power    base, plus +1{p} counters on a weapon, plus every "+N{p}"
              gated on having charged — counted only once the seat HAS.
   null for anything the seat does not hold there. */
const chargeView = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "weapon" ? (sd.gear || []).find(x => x && x.uid === uid && PR.isWeapon(x))
          : from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c || !c.name) return null;
  const fx = PR.fxParse(c);
  const charged = (((sd.hist || {}).charged) || 0) > 0;
  const conds = (fx.conds || []).filter(e => e && e.cond === "charged" && e.op);
  const base = E.basePowOf(c, from === "weapon" ? "weapon" : from, g) || 0;
  const ctr = from === "weapon" ? (((sd.counters || {})[uid] || {}).pow || 0) : 0;
  const pump = charged ? conds.filter(e => e.op[0] === "self").reduce((t, e) => t + (+e.op[1] || 0), 0) : 0;
  return {charged, offers: !!fx.chargeCost, gaIf: conds.some(e => e.op[0] === "ga"),
          base, power: base + ctr + pump};
};
/* ---- WHAT POWER WOULD THIS ATTACK HAVE IF PLAYED NOW? (effpower) ----
   `chargeView`'s sibling, for `sparring.js`, which reads no card text. A hand or arsenal
   attack ("hand" / "arsenal") or a weapon ("weapon") the seat holds, answered by
   `effects.effPowerNow`: `{power, base, bonus, gates}` - the base plus each conditional
   self-pump whose gate is already TRUE (the very reader `execute` runs). A gate that waits
   on the wall, the payment or hidden cards adds nothing, so the answer is never more than
   what is known. Writes nothing; null for a card the seat does not hold there. */
const effPowerNow = (g, seat, uid, from, opts) => {
  const sd = at(g, seat);
  const c = from === "weapon" ? (sd.gear || []).find(x => x && x.uid === uid && PR.isWeapon(x))
          : from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c || !c.name) return null;
  return withFx(g, fx => fx.effPowerNow(g, seat, c, from, opts));
};
/* ---- WHAT A HELD CARD COSTS AND SWINGS FOR NOW (Alpha M6, the J24 row: "printed vs live") ----
   The screen stamped a hand card's PRINTED cost and power, while the payment asks `effCost` (discounts,
   Frostbite's tax, the game's taxes: the very price `doPlay` charges) and the attack swings for
   `effPowerNow` (Lyath's halved base, a self-pump whose gate is already true). `{cost, power}` for a
   card the seat holds in hand or arsenal, each null where the card prints none; null for a card it does
   not hold. Writes nothing. The owner's own reader: a hidden card is never asked. */
const handNow = (g, seat, uid, from) => {
  const sd = at(g, seat), ars = from === "arsenal";
  const c = ars ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null) : (sd.hand || []).find(x => x && x.uid === uid);
  if(!c || !c.name || c.hidden) return null;
  const num = n => n != null && n !== "" && !isNaN(+n);
  const ep = num(c.power) ? effPowerNow(g, seat, uid, ars ? "arsenal" : "hand") : null;
  return {cost: num(c.cost) ? effCost(c, sd, PR.costCtx(g, seat)) : null, power: ep ? ep.power : null};
};
/* ---- A LIFE GAIN THAT IS BIGGER LATER (SPXPOLARITY) ----
   For `sparring.js`, which reads no card text: `effects.lifeNow` for a card in
   hand or arsenal — `{base, now, best}`, the printed gain, the gain if played
   now, and the most an "instead" can make it — or null. */
const lifeGainOf = (g, seat, uid, from) => {
  const sd = at(g, seat);
  const c = from === "arsenal" ? (sd.arsenal && sd.arsenal.uid === uid ? sd.arsenal : null)
          : from === "hand" ? (sd.hand || []).find(x => x && x.uid === uid) : null;
  if(!c || !c.name) return null;
  return withFx(g, fx => fx.lifeNow(g, seat, c, from));
};
/* ---- ANOTHER CHARGE, AND WHAT IT BUYS AND LEAVES (v5.67, QUEUE v4 H24) ----
   V of the Vanguard prints "you may charge your soul ANY NUMBER OF TIMES" and
   "+1{p} for each Light card charged this way". The sheet has offered the
   repeated charge since v4.56; the AI answered "enough" after the first,
   which left the printed cost weaker than printed for that policy alone.
   `sparring.js` reads no card text, so this answers its questions for the
   charge sheet that is open for `seat`; null when none is, when the offer is
   not a repeating one, or when nothing the card prints is paid per Light card.
     per     the +{p} each Light card charged this way adds (the printed pips of
             the card's own `perChargedLight` payoff, off the parse);
     lights  uids of the Light cards in hand that could be charged and still
             leave the seat its next play, in no particular order;
     spare   how many cards of any class the seat could part with the same way;
     follow  an action point is left after this card, so there IS a next play.
   THE NEXT PLAY IS KEPT. The resource cost is settled BEFORE the charge opens
   (a pay sheet comes first), so the hand is what is left and the pool, less this
   card's own cost, is what the next play can spend. When an
   action point survives this card, the best action the seat can still afford
   with what it holds, and the cards that would pay for it, stay out of
   `lights` and `spare`: a charge that starved the follow-up would cost more
   than the pip it buys. With no action point left nothing follows, and every
   card not already chosen is spare. A card is "afforded" off the printed cost
   against the pool and the pitch of the hand that would pay, two of them. */
const chargeMore = (g, seat) => {
  const p = g && g.pending;
  if(!p || p.kind !== "charge" || !p.multi || !p.card || p.seat !== seat) return null;
  const sd = at(g, seat);
  const per = (PR.fxParse(p.card).ops || []).reduce((t, o) =>
    t + (Array.isArray(o) && o[o.length - 1] === "perChargedLight" && +o[1] > 0 ? +o[1] : 0), 0);
  if(!per) return null;
  const taken = new Set([p.card.uid, ...(p.picked || [])]);
  const rest = PR.handFree(sd, p.card).filter(c => c && !taken.has(c.uid));
  const light = c => (c.ty || []).some(t => /^light$/i.test(String(t)));
  const byU = (a, b) => String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0;
  const follow = (sd.ap || 0) - 1 + (keepsActionPoint(g, seat, p.card.uid, p.from) ? 1 : 0) > 0;
  let hold = [];
  if(follow){
    /* the pool is read BEFORE this card's own cost comes out of it (`execute` takes it after the
       charge), so what the next play can spend is what is left over */
    const pool0 = Math.max(0, (sd.res || 0) - effCost(p.card, sd, PR.costCtx(g, seat)));
    const nextOf = c => {
      const need = effCost(c, sd, PR.costCtx(g, seat)) - pool0;
      if(need <= 0) return [c];
      const pool = rest.filter(h => h.uid !== c.uid && (+h.pitch || 0) > 0)
        .sort((a, b) => (b.pitch - a.pitch) || ((light(a) ? 1 : 0) - (light(b) ? 1 : 0)) || byU(a, b));
      const pay = []; let got = 0;
      for(const h of pool){ if(got >= need || pay.length >= 2) break; pay.push(h); got += h.pitch; }
      return got >= need ? [c, ...pay] : null;
    };
    const plays = rest.filter(c => (TY.isAction(c) || TY.isAttack(c)) && !TY.isAR(c) && !TY.isDR(c))
      .map(c => ({c, set: nextOf(c)})).filter(x => x.set)
      .sort((a, b) => (+b.c.power || 0) - (+a.c.power || 0) || byU(a.c, b.c));
    if(plays.length) hold = plays[0].set.map(c => c.uid);
  }
  const free = rest.filter(c => hold.indexOf(c.uid) < 0);
  return {per, follow, spare: free.length, lights: free.filter(light).sort(byU).map(c => c.uid)};
};
const targetOf = (g, seat, spec) => {
  const def = P.other(seat);
  if(spec == null || spec === "hero") return {kind: "hero", side: def, uid: null};
  const list = GM.attackTargets(g, def, null, ATTACKABLE);
  const hit = list.find(t => t._target.kind !== "hero" && t._target.uid === spec);
  return hit ? hit._target : null;
};
/* THE ONE READER THAT TURNS A DISPLAY ENTRY INTO AN ACTION'S TARGET
   (v4.45).

   `targets()` answers ENTRIES — a card object carrying `_target` and
   `_life`, because the prompt sheet and the table's rail both render a
   card frame. An ACTION carries a SPEC: `"hero"`, or an ally's UID. Those
   are two shapes for one fact, and the table passed the first where the
   reducer wanted the second — so `targetOf` answered null and `legal`
   refused **every attack** with "no such attack-target" the moment the
   opposing board held one living ally.

   A HARD BLOCK, not a wrong target: the tap produced a refusal and there
   was no way to proceed. And `sparring.act` is why 210 games a version
   never saw it — `targetFor` returns `kill.uid` or `"hero"`, the correct
   shape, so the policy-versus-policy ladder cannot reach the defect at
   all (v4.31's mirror limit, one field over).

   So the conversion is a FUNCTION rather than an expression at each call
   site: one reader, asked by every UI that offers the choice, and a drill
   pins that no board hands `reduce` a raw entry. */
const targetSpec = t => (t && t._target && t._target.kind !== "hero" && t._target.uid != null)
  ? t._target.uid : "hero";

function targetWhy(g, seat, c, spec){
  if(spec == null) return null;
  /* J35: a non-attack's target is read only when it prints "arcane damage to any target" (`parser.arcAnyTarget`): the opposing
     hero or one of their allies (CR 1.4.5); anything else (a Spectra permanent, a uid not in play) is refused */
  if(!isAttack(c)){
    if(!PR.arcAnyTarget(c)) return null;
    const t = targetOf(g, seat, spec);
    return t && (t.kind === "hero" || t.kind === "ally") ? null : "no such target";
  }
  return targetOf(g, seat, spec) ? null : "no such attack-target";
}

/* What the hand could pitch beyond the pool. A card never pitches for
   itself (`legal` refuses that too), and the arsenal is face down — only
   the hand pitches. The body is `parser.payCeiling` (v4.95): the trainer's
   instant-speed doors ask the same question now. */
const payCeiling = PR.payCeiling;   /* one reader, both boards (v4.95) */
/* A DISCARD COST AND A PITCH CANNOT SPEND THE SAME CARD (v7.95, the witness's first stall). An activation that
   prints "Discard an Assassin card:" discards before its payment opens, so the card it discards is no longer in hand to
   pitch. Asking `payCeiling` over the whole hand counted it twice: Sharp's Arakni, holding one Assassin card under a
   Frostbite (+1), was told yes, discarded it, met a payment of 1 with nothing left, cancelled, and asked again — 4,000
   steps (`node tools/witness.js arakni iyslander`, seed 8199). The best ceiling over the cards that could pay the discard. */
function abPayCeiling(sd, ab){
  const dc = PR.abDiscardCost(ab);
  if(!dc) return payCeiling(sd, null);
  const can = PR.handFree(sd).filter(PM.promptFilter(dc));
  return can.length ? Math.max(...can.map(c => payCeiling(sd, c))) : payCeiling(sd, null);
}

/* What the selected pitch is worth. */
/* A PITCHED CARD IS WORTH ITS PITCH (P5e2): the selected cards gain their pitch values, and a card with no pitch
   gains nothing. Driven in test/cr1d.test.js.
   CR 2.8.1 (verbatim): "Pitch is a property of a card, which represents the assets a player gains when they pitch the
      card. The pitch value of the card is the total number of assets gained when pitched and it determines the
      object's uniqueness (along with the name property)." */
const paySum = sd => (sd.paySel || []).reduce((t, uid) => {
  const c = (sd.hand || []).find(x => x.uid === uid);
  return t + ((c && c.pitch) || 0);
}, 0);

/* ---- HOW MUCH MORE CHI THE OPEN PAYMENT NEEDS (v4.54) ----------------
   `sparring.js` reads NO CARD TEXT by contract — a drill fails it for
   requiring the parser at all — so judge answers, exactly as
   `boardAttackOf` does for an aura's attack (v3.84) and `abWindowOf` for
   a reaction ability (v4.38). One reader, and the policy asks it.

   IT IS NOT OPTIONAL POLITENESS. `payAction` confirms the moment the
   RESOURCE need is covered, and `pitchPick` ranks on printed pitch — so a
   seat holding an Inner Chi and an ordinary blue card of the same pitch
   would pick either, cover the 3, and be REFUSED at `payConfirm`. A
   refusal is always a bug in that file (its own contract), and this is
   v3.80's and v4.03's shape a third time: a fallback that is "always
   available" is a claim about the states that can reach it.

   THE UIDS RIDE WITH THE ANSWER, the way v4.27's fusion offer supplies
   the cards that could pay — so the policy picks from a list judge built
   rather than testing a card itself. SORTED, because a ranking that
   leaves ties unbroken is a desync waiting for two equal Chi (v2.46). */
/* ---- AND THE PAYMENT SHEET HAS TO OPEN FOR IT (v4.54) ---------------
   AN ACTIVATION READS ITS COST THREE TIMES (v3.80) and a Chi cost has a
   fourth question of its own: `legal` asks whether this seat could RAISE
   the Chi, `execute` asks whether it is floating when the charge lands,
   and THIS asks whether a payment must open at all.

   ASKED ONLY OF THE RESOURCES, IT LIVELOCKS — and the ladder is what
   found it, not a drill. A seat holding three ordinary resources and an
   unpitched Inner Chi passed `legal` (the ceiling counts the hand), then
   `acost > sd.res` was FALSE so no sheet opened, then `execute` refused
   for want of floating Chi — and `sparring.act`, offered a legal action
   that changes nothing, proposed it again every tick. One game in 630 sat
   at turn 8 for 4,000 steps. It is the `legal`/`reduce` agreement
   `fuzz.test.js` exists to hold, and v3.80's own sentence one reader
   further on: each read must ask what its own charge site asks. */
const chiShort = (sd, ab) => Math.max(0, PR.abChiCost(ab) - PR.chiFloating(sd));

function chiNeed(g, seat){
  const p = pendingOf(g);
  const sd = at(g, seat);
  const none = {short: 0, uids: []};
  if(!p || p.kind !== "pay" || p.seat !== seat || !p.card) return none;
  const want = PR.abChiCost(p.card);
  if(!want) return none;
  const sel = (sd.paySel || []).map(u => (sd.hand || []).find(x => x.uid === u)).filter(Boolean);
  const have = PR.chiFloating(sd) + PR.chiSum(sel);
  return {short: Math.max(0, want - have),
          /* A CARD NEVER PITCHES FOR ITSELF — `legal` refuses that
             (`paySel`), so a policy handed the card it is paying for would
             propose a refusal. `payCeiling`'s own exclusion, one list
             over. Today `p.card` is always a powCard and never in hand, so
             this costs nothing and is right the day a CARD prints {c}. */
          uids: PR.handFree(sd, p.card)
                  .filter(c => PR.chiValue(c) > 0)
                  .map(c => c.uid)
                  .sort((a, b) => String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)};
}

/* ---- driving the machine ----------------------------------------------
   priority.js owns no zones by design, so every step's zone work happens
   here. `settle` runs after any priority change: it asks the machine
   whether the window has closed and, if so, advances one step and applies
   what that step implies.

   It loops because one pass can cascade, and it terminates because
   `advance` hands priority back to the turn-player, reopening a window. */
function settle(g){
  for(let guard = 0; guard < 24; guard++){
    if(g.over) return g;

    /* CR 7.7.1 — nobody holds priority in the close step, so NO PLAYER
       ACTION CAN DRIVE IT. A settle loop that waits for a pass here parks
       the game in a step neither seat can leave. priority.js lets this
       one step through without checking `windowClosed`; this is the
       caller honouring that. */
    if(g.step === "close"){
      const nx = P.advance(g);
      if(nx === g) return g;
      g = closeChain(nx);
      continue;
    }

    /* CR 4.3.4 — "when the stack is empty, the combat chain is closed,
       and both players pass priority in succession, the action phase ends
       and the game proceeds to the End Phase."

       Nothing else can move here. `advance` has no transition out of the
       layer step — that step is left to `declareAttack` — so without this
       a mutual pass left the game in a closed window that no seat could
       act in: `speedAllowed` correctly returned [] for both, the
       turn-player was refused with "you do not hold priority", and the
       only way out was an explicit endTurn the CR does not require. */
    if(P.actionPhaseEnds(g)) return doEndTurn(g, g.turnPlayer);

    const out = P.passOutcome(g);

    /* CR 4.2.2 / 7.7.4 — everyone passed with a layer still on the stack.
       THE STEP DOES NOT END: the top layer resolves and the turn-player
       gets priority back. Treating this as "advance" skips a whole
       reaction window, so the defending player is never asked. */
    if(out === "resolve-layer"){
      g = resolveLayer(g);
      continue;
    }
    if(out !== "advance") return g;

    const before = g.step;
    const next = P.advance(g);
    if(next === g) return g;
    g = next;

    /* DAMAGE IS DEALT ON ENTERING THE STEP, NOT ON LEAVING IT.
       CR 7.5: the damage step begins, the attack deals its damage, and
       THEN players get priority — which is what makes a window exist in
       which "when this hits" has already happened. `actions.js` strikes
       on the way out, which is fine for a blank game with nothing hanging
       off a hit and wrong for a real one. */
    /* CARD TEXT THAT NEEDS THE DEFENDERS TO EXIST (CR 7.3 -> 7.4).
       Phantasm reads the cards declared against the attack, so it is not
       declaration-time text at all — the trainer has run it at exactly
       this moment since v2.73 and this board never ran it at all, because
       `afterDefenders` was only ever called from `index.html`. Driven, a
       6-power blocker met Spears of Surreality and the attack resolved
       for 2 anyway while the feed explained the drawback. Sev-3, on the
       board the merge is making the default. */
    if(g.step === "reaction" && before === "defend") g = afterDefenders(g);
    if(g.step === "damage" && before !== "damage") g = strike(g);
    if(g.step === "resolution" && before !== "resolution") g = resolveLink(g);
  }
  return g;
}

/* A layer resolves off the top of the stack. Stage A has no card effects,
   so a layer is a reaction's printed contribution and resolving it is the
   pop plus the handoff; the effects port gives it a payload. */
/* THE TOP LAYER IS THE LAST ONE (P5f3): it resolves and leaves, and the layers under it keep their order.
   CR 3.15.5 (verbatim): "The top layer of the stack is layer N, with the highest value of N."
   CR 3.15.6 (verbatim): "When a layer N is removed from the stack by a rule or effect, any layer M where M>N becomes
      layer M-1." */
function resolveLayer(g){
  const top = g.stack[g.stack.length - 1];
  /* A HELD PLAY (v4.66) resolves by running the card, which hands out its
     own priority — `commitPlay` resets it for a non-attack and
     `declareAttack` opens the attack step for an attack. */
  if(top && top.k === "play") return resolveHeld(g);
  let n = P.reset({...g, stack: g.stack.slice(0, -1)});

  /* A RESOLVED LAYER'S EFFECT HAS TO LAND SOMEWHERE (v4.03), and until now
     it did not. `effects.attackRx` records an attack reaction's pump ON
     THE LAYER, and `linkPumps` sums the reaction layers at the damage
     step — which works on the TRAINER, where nothing ever pops one, and
     was silently zero here: CR 4.2.2 resolves the top layer when both
     seats pass, and the reaction step cannot end until the stack is
     EMPTY, so every reaction layer is gone before `strike` runs.

     (THE LAYER SHAPE IS DELIBERATELY NOT SPELLED OUT IN THIS COMMENT.
     `dorinthea.test.js` guards that this file never GROWS a reaction
     layer of its own, by scanning for the literal — and prose that reads
     like the call trips it. Reword the prose rather than weaken the scan,
     which is the same discipline `sync.test.js` documents.)

     Driven, same card and same state: Courageous Steelhand prints +3, the
     feed said "on the stack (+3)", and the attack dealt its base 3 at the
     table against 3+3 in the trainer. 13 distinct pool attack reactions
     carry a pump across 33 printings, and the three activated
     attack-reaction abilities take the same route.

     v3.01's shape with the CR-CORRECT BOARD LOSING: popping the layer is
     exactly what resolving one MEANS, and the defect was that the pump
     lived only in the thing being destroyed. It rides onto the open link
     here, at the moment the layer resolves — which is also the CR-correct
     moment for the effect to happen — and `effects.rxPumpTotal` is the
     ONE reader of both records, so `linkPumps` and `pendPumped` cannot
     disagree about how much a link has been pumped. */
  if(top && top.k === "rx" && top.pump && n.pend)
    n = {...n, pend: {...n.pend, rxPump: (n.pend.rxPump || 0) + top.pump}};

  /* THE LINE NAMES THE LAYER AND STILL SAYS "layer" (v4.03). It read
     `top.name || "A layer"`, and a reaction layer carries a `label`
     rather than a name, so every one of them printed the bare "A layer
     resolves." — true, and in a training sim the SEQUENCE is the lesson,
     so which layer just resolved is worth saying.

     BOTH HALVES MATTER: naming it alone (the first draft here) silently
     broke `tools/selfplay.js`'s route counter, which spells the engine's
     own phrase — v3.81's rule, and it reported `layer 0` beside
     `reaction 273` on the very next run. The word survives, so the
     counter and the feed cannot drift apart. */
  const who = (top && (top.name || top.label)) ? (top.name || top.label) + " — the layer" : "A layer";
  return say(n, who + " resolves.");
}

/* ---- the damage step (CR 7.5) -----------------------------------------
   One body, whichever seat is swinging. The defending side is whoever
   priority.js says it is, its wall is whatever it declared, and the
   damage lands on it. There is no second copy of this for the other
   direction, which is the entire point. */
/* ---- the defend step has closed (CR 7.3.4 -> 7.4) ----------------------
   `effects.js` owns WHAT the text does; this owns WHO is defending and
   what "the attack is gone" means here. The wall is the defending seat's
   declared hand cards — phantasm reads no other kind, and equipment is
   held on `blockG` precisely because it is a different thing.

   A popped attack is DESTROYED, so it must leave the chain and land in a
   zone: `closeChain` is already the one place that files chain cards
   through `fileAttack`, so the link is closed here rather than given a
   second, quieter description of where a spent card goes. */
function afterDefenders(g){
  const link = g.pend;
  if(!link) return g;
  const def = P.defendingPlayer(g), sd = at(g, def);
  const wall = (sd.blockH || []).map(uid => (sd.hand || []).find(c => c.uid === uid)).filter(Boolean);
  /* THE DECLARED EQUIPMENT, SEPARATELY (v3.90). `wall` is pinned as the
     non-equipment cards because phantasm reads no other kind; four pool
     records print "when this defends" on GEAR and neither board reached
     any of them. */
  const gearWall = (sd.blockG || []).map(uid => (sd.gear || []).find(c => c.uid === uid)).filter(Boolean);
  const out = withEffects({...g, actor: P.attackingPlayer(g)},
    (fx, s) => fx.afterDefenders(s, wall, gearWall));
  /* CR 7.0.5, 7.0.5a: the declared cards are the link's defending cards, and the "defend" event fires its
     triggers here (`fx.afterDefenders`). CR 7.2.2d (verbatim): "Until the damage step of combat, if the active-attack
     ceases to exist with no explicit replacement, and there is another attack in the queue, the Attack Step begins
     again with that attack as game state action. Otherwise, if there are no more attacks in the queue, the Close Step
     begins as a game state action." One attack is queued at a time, so a popped attack closes the chain. */
  if(!out._fizzled) return out;
  if(E.EAR.fn){ const gave = [], power = (linkNow(g, gave) || {}).power || 0;
    E.EAR.fn({k: "pop", by: link.by != null ? link.by : P.attackingPlayer(g), to: def, card: link.card, power, gave, wall: wall.map(c => c.uid)}); }
  let n = {...out}; delete n._fizzled;
  /* THE WALL CLOSES WITH THE CHAIN (v7.33, J22 + J27): `strike` will not run for a popped attack, and
     `closeChain` only clears the declarations, so the declared hand cards are filed and the declared
     equipment worn here — `E.fileWall`, the one body both boards call. */
  n = E.fileWall(n, def, wall.map(c => c.uid), gearWall.map(c => c.uid));
  n = closeChain(P.reset(n));
  return withEffects(n, (fx, st) => fx.fileDestroyedGear(st));
}

/* THE WALL, COUNTED (v7.38, J24 + J13) — what each declared defender is worth against THIS link (`E.defendValue`:
   battleworn, "+1{d} vs a weapon attack", Unity) and the sum. `strike` spends it; `linkNow` reports it to the board,
   so the figure a player reads before the damage is the figure the damage step uses — one body. */
function wallTally(sd, link, turn){
  /* CR 7.3.2 — every declared defender's printed defence sums, and the
     total reduces the attack once. Report each card's real contribution
     rather than a running remainder, which makes the last blocker look
     weaker than it is. */
  const parts = [], vals = {}, holds = {};
  let wall = 0, handBlockers = 0;
  const spentGear = [], spentHand = [];


  /* HOW MANY CARDS FROM HAND ARE DEFENDING, counted before either loop —
     the gear loop runs first, so a piece reading a running total would
     always see zero. Unity asks about the whole wall. */
  const handDefenders = (sd.blockH || [])
    .filter(u => (sd.hand || []).some(c => c.uid === u)).length
    + PR.rxDefenders(sd).fromHand; // RULING (user, 2026-10-31): a hand-played defence reaction counts for Unity
  for(const uid of (sd.blockG || [])){
    const gi = find(sd.gear, uid);
    if(gi < 0) continue;
    const piece = sd.gear[gi];
    /* the WEAR is gearDef's; the situational buff is the card's, and what
       it is defending is this file's answer — the same split as `heroHit`. */
    const gv = E.defendValue(sd, piece,
      {base: gearDef(piece), weaponAttack: link.from === "weapon", atkCard: link.card,
       turn, handDefenders});
    wall += gv; vals[uid] = gv; holds[uid] = E.temperHold(sd, piece, handDefenders, turn);
    parts.push(piece.name + " " + gv);
    spentGear.push(uid);
  }
  for(const uid of (sd.blockH || [])){
    const c = (sd.hand || []).find(x => x.uid === uid);
    if(!c) continue;
    /* WHAT THE CARD IS WORTH IS CARD SEMANTICS, and lives in effects.js so
       both boards read the same number. The WALL stays this file's — judge
       holds its defenders on `blockH` and the trainer on the hand — which
       is the split `linkPumps`/`linkPayload` already keep. */
    const dv = E.defendValue(sd, c,
      {weaponAttack: link.from === "weapon", atkCard: link.card, turn, handDefenders});
    wall += dv; vals[uid] = dv;
    handBlockers++;
    parts.push(c.name + " " + dv);
    spentHand.push(c);
  }
  /* A DEFENCE REACTION IS NOT DECLARED, IT IS PLAYED — and its printed
     defence still has to reach the wall (v3.25).

     `blockRx` has been on the side since v2.14, cleared here since v2.46,
     and NEVER WRITTEN OR READ in this file: so every defence reaction in
     the pool resolved its text at the table, went to the graveyard, and
     stopped exactly nothing. Driven before it was believed — Sigil of
     Suffering prints 3 defence, dealt its 1 arcane, and the defender took
     the full 6.

     The trainer has always summed it (`drx` in its own wall). One board
     had the rule and the other did not, which is v3.17's shape and the
     reason that entry says a comment is not a mechanism. */
  for(const l of (sd.blockRx || [])){
    wall += l.def || 0;
    parts.push(l.label || "defence reaction");
  }
  /* …AND IT IS COUNTED AS A DEFENDER (v5.21). The wall above has added a
     played defence reaction's defence since v3.25, and the COUNTS below
     never saw it: Pulping's "fewer than 2 non-equipment cards" scored a DR
     plus one declared card as one. Every played DR is a non-equipment
     defending card; `parser.rxDefenders` is the one reader. */
  const rxDef = PR.rxDefenders(sd);
  return {parts, vals, wall, handBlockers, spentGear, spentHand, rxDef, holds};
}

/* THE LINK AS THE DAMAGE STEP WILL SEE IT, NOW (v7.38, tester J30 + J24 + J31) — `{power, wall, vals, n}`.

   The board's "hit for" read `pend.total` plus the reaction pumps: the power AS THE PLAY CHANGED IT. Every standing grant
   (`atkBuff`: V of the Vanguard's "your attacks this combat chain get +1{p} for each Light card charged this way",
   Night's Embrace), the marked-hero stealth bonus, piercing and the late conditions are struck only in `linkPumps`, at
   the damage step — so V swung for 5 while the board said 3 (J30). And the wall read the PRINTED defence, never
   `defendValue` (Blade Beckoner's "+1{d} vs a weapon attack", J24).

   THIS ASKS THE DAMAGE STEP'S OWN PIECES, on a copy: `wallTally` (the body `strike` spends) and `effects.linkPumps`
   with the same defender counts `strike` hands it. Nothing is written back; the feed lines `linkPumps` says are
   dropped with the copy. Pure and deterministic, so the AI may read it too (it reads `pend.total` today, H-item). */
function linkNow(g, gave){
  const link = g && g.pend;
  if(!link || !link.card) return null;
  const atk = P.attackingPlayer(g), def = P.defendingPlayer(g), sd = at(g, def);
  if(!sd) return null;
  const n = {...g, actor: link.by != null ? link.by : atk};
  const t = wallTally(sd, link, g.turn);
  let power = link.total || 0;
  const ear = E.EAR.fn; E.EAR.fn = null;   /* a reading is not an event: nothing it works out is said to whoever counts the game */
  try {
    const pre = withEffects(n, (fx, s) => fx.linkPumps(s, {gave, equipDefenders: t.spentGear.length,
      defenders: t.spentGear.length + t.handBlockers + t.rxDef.all, handBlockers: t.handBlockers + t.rxDef.all,
      defAtkAction: t.spentHand.some(c => PR.isAtkActionCard(c))}));
    if(pre && pre.total != null) power = pre.total;
  } catch(e){ /* a reader never throws into a render: the play's own figure stands */ }
  finally { E.EAR.fn = ear; }
  return {power, wall: t.wall, vals: t.vals, n: Math.max(0, power - t.wall)};
}

/* ARAKNI'S BROOD NOW (J55): a hero that prints "you become a random Agent of <class>" — the class word `build.becomeAgent` reads off
   the printed line — and the Agents it may become, by `build.agentsOf` over the pool (sorted by name, the transformation's own
   order), with the one this seat IS now (`_brood` keeps the home record while it is an Agent; null at home). Null for any hero
   with no brood. The builds are public (both heroes are on the table), so a seat's view answers it; the mat asks it, never card text. */
function agentsNow(g, seat){
  const b = bOf(g, seat), home = b._brood ? BD.heroAbilities(b._brood, b._brood.n) : b, cls = home && home.becomeAgent;
  if(!cls) return null;
  const agents = BD.agentsOf(getDb(), cls).map(c => (C.resolveEntry(getDb(), {name: c.n, p: 0, code: null, q: 1}) || null)).filter(Boolean);
  return {cls, agents, now: b._brood && b.heroRec ? b.heroRec.n : null};
}
/* THE TWO SIDES OF A HERO (J557, CR 9.1.1): the face a seat sat down with first, then the other, and the one that is up now. Null for a
   hero printed on one side. A traverse (`effects.traverse`) keeps the face it left as `_face`; before the first one the pool names it. */
function facesNow(g, seat){
  const b = bOf(g, seat), here = b.heroRec, other = b._face || (here ? BD.facesOf(getDb(), here)[0] : null);
  if(!other) return null;
  const home = ((g.sides || [])[seat] || {}).name, two = other.n === home ? [other, here] : [here, other];
  const cards = two.map(c => C.resolveEntry(getDb(), {name: c.n, p: 0, code: null, q: 1}) || null).filter(Boolean);
  return cards.length === 2 ? {cards, now: here.n} : null;
}

/* THE LINK'S KEYWORDS NOW (T3b, docs/TUTORIAL.md §3): which of `names` the attack in flight has at this moment, by the parser's
   keyword predicate (`hasKwNow`: printed, and not gated behind an if/unless) or by what the link itself carries from a grant
   taken at declaration: a one-card cap on `pend.defCap` (`hand` = dominate, `action` = overpower, `parser.defCap`'s counted sets)
   and a piercing late op. A keyword the link lost (`pend.loseKw`) is not had. Empty with no open link or once its damage is dealt.
   Reads `pend` only, which `view.js` makes public, so a seat's view answers it; the tutorial's tips ask it, never card text. */
function linkKwsNow(g, names){
  const p = g && g.pend;
  if(!p || !p.card || p.dealt != null || !Array.isArray(names)) return [];
  const cap = p.defCap && p.defCap.n === 1 ? (p.defCap.count || "hand") : null, lost = Array.isArray(p.loseKw) ? p.loseKw.map(x => String(x).toLowerCase()) : [];
  const carried = {dominate: cap === "hand", overpower: cap === "action", piercing: (p.lateOps || []).some(o => o && o[0] === "piercing")};
  return names.filter(k => { if(lost.indexOf(k) >= 0) return false; try { return !!carried[k] || PR.hasKwNow(p.card, k); } catch(e){ return false; } });
}

/* THE LINK'S LIVE ON-HIT CLAUSES (J37, tester 2026-12-05: "a little indicator if an on-hit effect is active and the ability to check what
   it is"). The link in flight carries every "when this hits" clause it will pay out (`pend.onHit` / `onHitHero` / `condOnHit`, a rune
   grant's `runeOnHit`) and the cards that put them there (`pend.hitSrc`, stamped by effects.js `hitSrcOf` / `addHitSrc`). Null with no
   open link, once its damage is dealt, or with nothing on it. `from`: card names; `more`: a clause no named card accounts for (an
   unstamped grant), which the board says as "a granted ability". Reads `pend` only, which `view.js` makes public, so a seat's view
   answers it. */
function hitNow(g){
  const p = g && g.pend;
  if(!p || !p.card || p.dealt != null) return null;
  const n = (p.onHit || []).length + (p.onHitHero || []).length + (p.condOnHit || []).length + (p.runeOnHit ? 1 : 0);
  if(!n) return null;
  const from = (p.hitSrc || []).filter(x => typeof x === "string" && x);
  return {from, more: !!p.runeOnHit || !from.length};
}

/* THE DAMAGE THE HIT CARRIES PAST ITS OWN (R5 PILOT-8, SPXHITDMG): what a hit on the defending hero deals on top of the combat
   damage, read the way the damage step pays it. The link's own unconditional "when this hits" damage (`pend.onHit` /
   `onHitHero`: `["arcane", n]`, `["dmg", n]`, `["loseLife", n]`: Vexing Gloomblade's 2 arcane, Searing Shot's life), the attacker's
   waiting "the next time an attack you control hits" grants (`hitNext`: Burn Up // Shock's 4) and its hit watchers (`fxParse(..).hitWatch`,
   the scan `strike` runs over the ATTACKER's gear and board: Boom Grenade's 4), each matched to the attack by its own qualifier.
   Conditional riders (`condOnHit`) are not counted: they may not pay. An upper bound (a barrier may soak arcane), so the wall
   errs toward living. The census (Steady, 1088 games, v8.58): 10 of 66 lethal under-blocks died to this, the wall having read
   only power. Reads `pend` and the attacker's board, both public, so a seat's view answers it. 0 with no open link. */
function hitDmgNow(g){
  const p = g && g.pend;
  if(!p || !p.card || p.dealt != null) return 0;
  const sum = ops => (ops || []).reduce((t, o) => t + (Array.isArray(o) && (o[0] === "arcane" || o[0] === "dmg" || o[0] === "loseLife") && typeof o[1] === "number" && o[1] > 0 ? o[1] : 0), 0);
  let n = sum(p.onHit) + sum(p.onHitHero);
  const a = at(g, P.attackingPlayer(g));
  if(a){
    for(const e of a.hitNext || []) if(e) n += sum(e.ops);
    for(const w of [...(a.gear || []), ...((a.board || []).map(b => b && b.card))]){
      if(!w || w.destroyed || !PR.abilitiesLive(w)) continue;
      let hw = null; try { hw = PR.fxParse(w).hitWatch; } catch(e){ hw = null; }
      if(hw && PR.qualMatches(hw.q, p.card, {})) n += sum(hw.ops);
    }
  }
  return n;
}

/* WHAT ONE CARD WOULD DEFEND FOR AGAINST THE OPEN LINK (v7.38, tester J24) — the number the board badges on a blocker
   before and after it is declared. `strike`'s own reading (`E.defendValue` with the link's weapon-ness, the attacking
   card and the hand-defender count, the piece's worn defence as its base), asked for a card that may not be declared
   yet: an undeclared hand card is counted among the hand defenders it would join (Unity). No open link, the printed /
   worn figure. */
/* THE MODIFIED DEFENSE (P5e): what a defender contributes is its printed defense as changed by counters and effects
   (`curDef`, `defendValue`); the printed `def` is never written. Driven in test/cr2a.test.js.
   CR 2.0.3 (verbatim): "A numeric property is a property that has a numeric value. The value of some numeric
      properties can be modified by effects and/or counters to produce a modified value."
   CR 2.0.3a (verbatim): "An effect that modifies the value of a numeric property does not modify the base value of
      that property unless otherwise specified by the effect."
   CR 2.3.1 (verbatim): "Defense is a numeric property of an object, which represents the value contributed to the
      total sum of defense used in the damage step of combat."
   CR 2.3.3 (verbatim): "The defense of an object can be modified. The term "defense" or the symbol {d} refers to the
      modified defense of an object." */
function defValueNow(g, seat, uid){
  const sd = at(g, seat) || {}, link = g && g.pend;
  const gi = (sd.gear || []).findIndex(x => x && x.uid === uid), piece = gi >= 0 ? sd.gear[gi] : null;
  const c = piece || (sd.hand || []).find(x => x && x.uid === uid);
  if(!c) return null;
  if(!link) return piece ? gearDef(piece) : (c.def != null ? c.def : null);
  const bh = sd.blockH || [];
  const handDefenders = bh.filter(u => (sd.hand || []).some(x => x.uid === u)).length
    + (!piece && bh.indexOf(uid) < 0 ? 1 : 0) + PR.rxDefenders(sd).fromHand;
  return E.defendValue(sd, c, {...(piece ? {base: gearDef(piece)} : {}), weaponAttack: link.from === "weapon", atkCard: link.card, turn: g.turn, handDefenders});
}

/* WHICH WARD STOPS THE ATTACK (J284, a player, v9.39: "Should I have been able to select my spectral shield with counters to
   survive and the other one to prevent the damage?"). CR 6.5.1 gives the order to the player whose wards they are. The
   damage step is worked out once in silence, up to the wards; where the choice is a real one that working is thrown away
   and the step WAITS (`pend.wardHold`) with its damage undealt: nothing worn, nobody hit. The answer writes the ward on
   the link (`pend.wards`, effects.js "warded"), `reduce` strikes again, and what is left may ask again. */
function strike(g){
  const link = g.pend;
  if(!link) return g;
  if(PR.wardBearers(at(g, P.defendingPlayer(g))).length > 1){
    let held = null; E.EAR.hush = true;
    try { held = strikeNow(g, true); } finally { E.EAR.hush = false; }
    if(held) return {...g, pend: {...link, wardHold: true}, prompt: held};
  }
  return strikeNow(g, false);
}
/* `asking`: stop at the wards and answer the sheet they need, or null */
function strikeNow(g, asking){
  const link = g.pend;
  const atk = P.attackingPlayer(g), def = P.defendingPlayer(g);
  let n = g;
  const sd = at(n, def);

  /* THE ACTOR IS THE ATTACKER for everything the link does. Every
     `act`/`foe` inside the shared pieces reads it, and a link resolving
     under the wrong actor pops the wrong hero's runechants and credits
     the wrong hero's history. */
  n = {...n, actor: link.by != null ? link.by : atk};
  const {parts, vals, wall, handBlockers, spentGear, spentHand, rxDef, holds} = wallTally(sd, link, n.turn);

  /* Equipment WEARS rather than leaving; a card GOES to the graveyard.

     AND THE DECLARATION IS SPENT WITH IT. A wall defends ONE chain link
     (CR 7.3.2 — defenders are declared in the defend step of the link
     they defend), so `blockH`/`blockG` are cleared here, at the moment
     the wall has done its job. `chainBlocked` is the one that outlives
     the link: CR 7.3.2b keeps a spent piece out of every LATER link of
     the same chain, and it clears when the chain breaks.

     Clearing only at the close step, as this used to, let a declaration
     stand for the rest of the chain: `strike` re-read `blockG` on link 2
     and added the same piece's defence again, with nothing declared and
     nothing paid. The pool hides it almost perfectly — Silver Age
     equipment is nearly all battleworn, so it wears to 0 defence after
     one block and the second helping is worth nothing. A piece that does
     NOT wear blocks every link of the chain for free.

     Hand blockers escaped by accident rather than by rule: they leave the
     hand here, so the lookup on link 2 finds nothing. Cards being gone is
     not the same as the declaration being over, and only one of those
     survives a card that defends from somewhere other than hand. */
  n = put(n, def, s => ({...s,
    gear: (s.gear || []).map(x => spentGear.indexOf(x.uid) >= 0 ? gearBlockApply(x, holds[x.uid]) : x),
    chainBlocked: [...(s.chainBlocked || []), ...spentGear],
    hand: (s.hand || []).filter(c => spentHand.indexOf(c) < 0),
    blockH: [], blockG: [], blockRx: [],
    blockedHand: handBlockers}));
  if(spentHand.length) n = toGrave(n, def, spentHand);

  /* PIECE ONE OF THE SHARED RESOLUTION — every pump that lands before the
     wall is subtracted: reaction layers on the stack, and the printed ops
     that could only be known once defenders existed ("+1 for each
     equipment that defended"). It is asked for the equipment COUNT rather
     than reading the defenders itself, because how a seat holds its
     declarations is this file's business and not the card's. */
  const gave = E.EAR.fn ? [] : null;
  const pre = withEffects(n, (fx, s) => fx.linkPumps(s, {gave, equipDefenders: spentGear.length,
    defenders: spentGear.length + handBlockers + rxDef.all,
    /* NON-EQUIPMENT defenders, which is what `defLt2` asks — a played
       defence reaction is one wherever it was played from (v5.21). */
    handBlockers: handBlockers + rxDef.all,
    /* WHICH CARDS defend is this file's answer (v3.74), like the wall
       above it: this board holds them on `blockH`, the trainer as stack
       layers, and Boltyn's clause 1 asks whether an ATTACK ACTION CARD is
       among them. */
    defAtkAction: spentHand.some(c => PR.isAtkActionCard(c))}));
  n = pre.game;

  let total = Math.max(0, (pre.total || 0) - wall);
  /* CR 7.5.2, 7.5.2a: the power over the public wall is the damage, a hit-event generated by the game whose source
     is the attack. */
  /* THE ATTACK-TARGET IS GONE (P4b). CR 7.5.2b, verbatim: "If the attack-target has ceased to exist or is illegal when
     the damage is calculated, no damage is dealt, and the event is not generated." An ally attacked and then destroyed
     or sacrificed before the damage step used to take the attack's damage nowhere and still record a HIT, so every
     on-hit clause, crush and hit counter fired off damage that landed on nothing. Now the link deals 0. */
  if(link.target && link.target.kind === "ally"
     && !((at(n, link.target.side) || {}).board || []).some(b => b && b.uid === link.target.uid)) total = 0;

  /* WARD WAS INERT AT THIS BOARD (v3.67). `runOps` adds it — shared — and
     it was consumed only in `index.html`'s `takeIt`; this file read
     `.ward` nowhere at all, so five pool cards that print a prevention did
     nothing here. v3.01's shape: a rule written for one board.

     IT REDUCES `total` ITSELF, before anything downstream sees it. CR
     7.5.5 — if prevention means no damage is dealt, IT IS NO LONGER A
     HIT — so subtracting ward from life alone would leave `pend.dealt`,
     every on-hit clause, crush and the soul all firing off damage that
     never landed. `effects.preventDamage` is the one body both boards
     call, and what it returns IS the number the rest of the resolution
     uses.

     IT SITS BEFORE THE CR 1.4.5 ROUTING, because an attack on an ALLY is
     damage dealt to the ally's controller's board and their hero's ward
     does not stand in front of it — so the prevention is applied to the
     hero branch only. */
  const afterWall = total;   /* `effects.linkOutcome` reads it (v6.48) */
  if(!(link.target && link.target.kind === "ally")){
    const pv = withEffects(n, (fx, st) =>
      fx.preventDamage(st, def, total, (link.card || {}).name,
        {unpreventable: !!(link.card && link.card.name && PR.fxParse(link.card).unpreventable), ask: asking, picks: link.wards}));
    if(asking) return pv.ask ? PM.buildPrompt(pv.game, {tag: "pick", side: def, src: (link.card || {}).name, by: P.other(def),
      ward: {kind: "strike", amount: afterWall, left: pv.ask.left, only: pv.ask.only, stopped: 0}}) : null;
    n = pv.game;
    total = pv.dealt;
  }
  if(asking) return null;

  /* what this attack came to, said once to whoever is counting a finished game (`effects.EAR`); nothing here reads it */
  if(E.EAR.fn) E.EAR.fn({k: "atk", by: link.by != null ? link.by : atk, to: def, card: link.card, from: link.from || null, power: pre.total || 0, gave,
    wall: [...spentGear, ...spentHand.map(c => c.uid)].map(u => ({uid: u, n: vals[u] || 0})).concat((sd.blockRx || []).map(l => ({label: l.label || "", n: l.def || 0}))),
    blocked: Math.min(wall, pre.total || 0), prevented: afterWall - total, dealt: total, ally: !!(link.target && link.target.kind === "ally"),
    gone: afterWall < Math.max(0, (pre.total || 0) - wall)});

  /* CR 1.4.5 — THE ATTACK-TARGET DECIDES WHERE THE DAMAGE LANDS. An
     attack on an ally never touches the hero: CR 7.3.2a lets no cards be
     declared for it, so it always connects, and it kills. That is what
     makes fielding an ally a real decision rather than a free body. */
  if(link.target && link.target.kind === "ally"){
    /* the entry is captured BEFORE the damage, because `damageAlly`
       reports the corpse by NAME and the death trigger needs the card. */
    const dying = ((at(n, link.target.side).board) || [])
      .find(b => b && b.uid === link.target.uid);
    const out = GM.damageAlly(n, link.target.side, link.target.uid, total, {ceases: c => PR.ceasesToExist(c)});
    n = out.game;
    /* "if you've dealt damage this turn" (v6.60): damage to an ally is dealt too */
    if(total > 0) n = withEffects(n, (fx, st) => fx.creditDmg(st, P.other(def), total));
    (out.msgs || []).forEach(m => { n = say(n, m); });
    /* A NEW PATH INTO A GRAVEYARD MUST STAMP THE TURN. `damageAlly` files
       the dead ally itself rather than going through `toGrave`, so `_gy`
       arrives unset — and `_gy` is the single characteristic that answers
       the whole "…a card put into a graveyard this turn" family. An
       unstamped card does not go wrong loudly; it goes wrong quietly. */
    if(out.killed) n = put(n, link.target.side, s => ({...s,
      grave: (s.grave || []).map(c => c._gy == null ? {...c, _gy: n.turn} : c)}));
    /* AND THE CORPSE DOES WHAT IT PRINTS (v3.46). `effects.allyDeath` is
       the one body and it borrows the CONTROLLER's seat for the payload —
       the actor here is the attacker, and Oysten's Gold belongs to the
       player who lost the ally, not the one who shot it. */
    if(out.killed && dying){
      /* AND THIS ALLY WAS NOT ATTACKING (v4.52). `dying` is `link.target`
         — the ally the attack was aimed AT — so the fourth argument is
         the explicit `false` that Silent Stilettos' "an ATTACKING ally
         you control dies" asks for. Stated rather than left to default,
         because a caller that says nothing and a caller that has measured
         its answer read identically at the call site (v3.69). */
      const dth = withEffects(n, (fx, st) => fx.allyDeath(st, dying.card, link.target.side, false).game);
      n = dth;
    }
  } else {
    n = put(n, def, s => ({...s, hp: s.hp - total}));
    /* "DEALT DAMAGE TO THE DEFENDING HERO THIS TURN" (v6.43) — credited where
       the damage lands, after prevention (`effects.creditHeroDmg`, one body) */
    if(total > 0) n = withEffects(n, (fx, st) => fx.creditHeroDmg(st, P.other(def), total));
  }

  /* THE POST-PUMP LINK, NOT THE ONE CAPTURED BEFORE IT (v5.18). `link` is
     `pend` as it stood when the wall was totalled, and `linkPumps` writes
     onto `n.pend` afterwards: the late conditions' go again (Pulping's
     "defended by fewer than 2 non-equipment cards", Bolt'n' Shot's
     "pumped") and the struck total `_struck`. Rebuilt from `link` alone,
     both were thrown away, so the printed action point never arrived at
     this board while the trainer, which keeps `n.pend`, granted it (QUEUE
     item 5). `link` stays underneath, so nothing the link carried is lost
     if a later writer replaced `pend`. */
  /* `power` IS THE NUMBER THE WALL WAS SUBTRACTED FROM (v5.31): what
     `linkPumps` returned, reactions and late conditions included. Neither
     `total` (declared) nor `_struck` (stamped before the late bonuses) is
     it, so a reader doing `power - wall -> dealt` asks this field. */
  n = {...n, pend: {...link, ...(n.pend || {}), power: pre.total || 0, dealt: total, wall, handBlockers}};

  /* PIECE TWO — the payload. Everything the link DOES now that its damage
     has landed: its own ops, its on-hit clauses, the weapon's earned
     counters, the hero ability that frees a blade for one more swing,
     crush, the soul, the chain entry, and CR 5.3.5's action point.

     THE CHAIN ENTRY IS PUSHED IN THERE, NOT HERE. This used to push one
     at declaration and patch its damage in afterwards — one more thing
     that had to agree with the trainer's copy and had nothing keeping it
     honest. The link in flight is `pend` and `featured`, which is what
     both boards render; the chain is the record of what resolved.

     `blkNote` is passed rather than rebuilt: the wall is this file's, but
     what the log SAYS about it should read the same on both boards. */
  /* THE WALL IS NAMED WHEN ANYTHING WAS DECLARED, NOT WHEN IT ADDS UP TO
     SOMETHING (v5.34). Gated on `wall`, a block of two worn pieces said
     nothing at all, so the player could not tell a block that stopped 0
     from no block (QUEUE v3 S6). The trainer's wall already asks whether
     anything defends. */
  const blkNote = parts.length
    ? ` Wall of ${wall} — ${parts.join(", ")} — stops ${Math.min(wall, pre.total || 0)}.`
    : "";
  /* WHERE THE DAMAGE LANDED IS THIS FILE'S ANSWER, like the wall above it.
     CR 1.4.5 routes an attack at an ally away from the hero entirely, and
     a shared body cannot know that — the trainer wires no ally targeting
     at all, so a guess made inside `linkPayload` would be right on one
     board and wrong on this one. Briar's Earth reads it. */
  const heroHit = total > 0 && !(link.target && link.target.kind === "ally");
  const paid = withEffects(n, (fx, s) => fx.linkPayload(s, {
    total, pumps: pre.pumps, blkNote, heroHit, afterWall, power: pre.total || 0}));
  n = paid.game;

  /* CR 7.5.5 — if prevention means no damage is dealt it is NOT a hit, so
     nothing that keys off a hit may fire. The log must not claim one. */
  if(total > 0){ n = {...n, hitSeq: (n.hitSeq || 0) + 1, lastDmg: total}; }

  /* THE WALL IS RELEASED ABOVE, so a piece this link destroyed — worn to
     nothing by `gearBlockApply`, or a Ward spent by `preventDamage` — is
     filed now, as the CR files any destroyed permanent (v4.79). */
  n = withEffects(n, (fx, st) => fx.fileDestroyedGear(st));

  return openPrompt(winCheck(n, atk));
}

/* ---- the resolution step (CR 7.6) -------------------------------------
   Go again pays out at the RESOLUTION, and CR 5.3.5 is precise about what
   it is: "the controlling player GAINS 1 action point." Not a refund and
   not a skipped cost.

   THIS FILE NO LONGER PAYS IT (v2.77). `linkPayload` does, in the one
   copy of the arithmetic — `ap = ga ? ap : ap - 1`, which for an attack
   is spend-then-gain and reads as the familiar "kept". Paying it here as
   well handed the attacker TWO points for one go again, which is the
   direction that steals games and which no coverage tool can see. The
   step still exists because the CR has one and both seats get a priority
   window in it. */
function resolveLink(g){
  return g;
}

/* ---- the close step (CR 7.7) ------------------------------------------
   EVERY CARD MUST LAND IN A ZONE. `invariants.js` catches a card in TWO
   zones; a card in NONE falls out of the census and is invisible to it.
   So the chain's cards are filed, turn-stamped, and the declarations
   cleared for both seats. */
/* THE WALL AS IT STANDS RIGHT NOW — for a card being played into the
   reaction window (v3.89).

   `strike` builds this again when it resolves the link, and it has to:
   there it is spending the wall, here it is only reporting it. What must
   NOT happen is a shared body reaching for either representation — the
   trainer holds declared defenders as `{k:"def"}` stack layers and this
   file on `blockH`/`blockG`, so WHICH CARDS DEFEND is the caller's
   answer (v3.11, v3.24, v3.27) and this is that answer.

   IT NEEDED A CALLER BEFORE IT WAS WORTH ANYTHING. Until v3.89 `doPlay`
   handed `execute` no wall at all, so `attackRx` saw `handBlockers: 0`
   and REPRISE could never fire at the table — Ironsong Response and
   Courageous Steelhand were inert here while working in the trainer. */
function declaredWall(g, defSeat){
  const sd = at(g, defSeat) || {};
  const hand = (sd.blockH || [])
    .map(u => (sd.hand || []).find(c => c.uid === u)).filter(Boolean);
  const gear = (sd.blockG || [])
    .map(u => (sd.gear || []).find(c => c.uid === u)).filter(Boolean);
  /* A DEFENCE REACTION ALREADY PLAYED FROM HAND THIS LINK HAS DEFENDED
     WITH A CARD FROM HAND (v5.21) — reprise's own words. One played AFTER
     the reaction asking is not counted, because it is not there yet: the
     timing is as played. */
  return {handBlockers: hand.length + PR.rxDefenders(sd).fromHand, defenders: [...gear, ...hand]};
}

function closeChain(g){
  let n = g;
  const spent = n.chainCards || [];
  /* WHERE each one goes is `effects.fileAttack`'s answer, not this file's
     — a card played from the graveyard is BANISHED rather than filed, and
     a second opinion about that is a second engine. The actor is borrowed
     around the call because effects.js is actor-relative by construction;
     it is restored below, since closing a chain does not make anyone the
     acting player. */
  const keepActor = n.actor;
  for(const {by, card, from} of spent){
    n = withEffects({...n, actor: by}, (fx, s) => fx.fileAttack(s, card, from || "hand"));
  }
  if(spent.length) n = {...n, actor: keepActor};
  /* A DECLARATION STILL STANDING IS A DEFENDING CARD THE CLOSE STEP FILES (Alpha M6, the sweep of J22/J27). CR 7.7.6,
     verbatim: "all remaining objects on the combat chain are cleared"; CR 7.7.5: "equipped permanents return to their
     respective equipped zones". `strike` files the wall when the damage step runs; an attack that ceases to exist before
     it (CR 7.7.2c: "If, before damage is calculated during the Damage Step, the active-attack ceases to exist and there
     are no more attacks in the queue, the Close Step begins as a game state action" — the phantasm pop, J22/J27) never
     gets there, and this used to CLEAR the declarations and leave the declared hand cards in the hand. The one body
     `afterDefenders` already calls, `E.fileWall`, is called here for whatever is left, so the next path that closes a
     chain early cannot repeat it; with nothing declared it is a no-op (a chaos probe at EPS 0.5 saw no path reach it today: latent). */
  let filedAny = false;
  for(let i = 0; i < 2; i++){
    const sd = at(n, i) || {};
    if((sd.blockH || []).length || (sd.blockG || []).length){
      n = E.fileWall(n, i, sd.blockH || [], sd.blockG || []);
      filedAny = true;
    }
    n = put(n, i, s => ({...s, blockH: [], blockG: [], blockRx: [], chainBlocked: []}));
  }
  if(filedAny) n = withEffects(n, (fx, st) => fx.fileDestroyedGear(st));
  /* AND A GRANT THAT PRINTS "THIS COMBAT CHAIN" EXPIRES WITH IT (v3.87).
     One shared body, because a schedule written on one board is the bug
     this project keeps paying for (v3.01) — `beginEndPhase` sweeps the
     "this turn" grants and deliberately leaves these. */
  n = E.closeChainGrants(n);
  /* CR 7.7.3 (verbatim): "First, the \"combat chain closes\" event occurs and effects that trigger from the combat
     chain closing are triggered. All attacks, attack-layers, and reactions are cleared from the stack and queue."
     Ironhide Gauntlet's quoted destroy rides `closeChainGrants` above; the stack and the link are emptied here. */
  return {...n, pend: null, stack: [], chainCards: []};
}

/* A LIFE TOTAL IS NEVER NEGATIVE (v7.24). CR 2.5.3e, verbatim: "A living-card cannot have a negative life total. If
   the life total is calculated to be less than zero, instead it is considered zero." The damage sites subtract freely
   (`hp -= total`), so a hero hit for 4 on 3 life was left at -1 and both phones showed "-1" on the bout and the pad
   (REVIEW-2 #3). The floor is applied HERE, where the game-state action of CR 2.5.3f / 4.5.3a ends the game, so the
   state a phone keeps reads 0; while the game runs, a total at or below zero never outlives this check.
   OPEN (QUEUE.md, "a simultaneous KO"): seat 0 is still checked first here; the rules call that a draw, and a draw
   that is not a stalemate is refused by the referee, the server's result_record and the clients' validators alike. */
/* CR 4.0.1 / 4.5.1 — the game ends the moment a player wins: `over` is set here and `legalBody` refuses every action
   after it. CR 4.5.2a: two seats, so the one left standing has seen "all of their opponents" lose. */
/* THE FIRST GAME-STATE ACTION (P5d2): a hero at 0 life has died, and the game ends before anyone is given priority
   again (`priority: null`). Driven in test/cr1c.test.js.
   CR 1.10.2 (verbatim): "When the game transitions to a new priority state, the following game state actions are
      performed first:"
   CR 1.10.2a (verbatim): "First, if one or more heroes have died, their player loses the game (or the game ends in a
      draw)." */
const winCheck = (g, by) => {
  for(let i = 0; i < 2; i++){
    if(at(g, i).hp <= 0){
      const down = at(g, i).hp < 0 ? put(g, i, s => ({...s, hp: 0})) : g;
      return say({...down, over: {winner: P.other(i), how: "life"}, priority: null},
        at(g, i).name + " is down. " + at(g, P.other(i)).name + " takes it.");
    }
  }
  return g;
};

/* ---- A GAME THAT CANNOT MOVE ANY MORE IS A DRAW ------------------------
   CR 4.5.3 has no deck-out loss, so a game whose decks are both empty and
   whose seats can no longer pay for anything held never ends: each seat
   passes the turn and nothing changes, forever. Measured on the self-play
   ladder, never in the baseline and once in 630 games the day the AI began
   blocking chip hits with spare cards (held policy H21) - the game ran to
   the harness's step limit and read as a policy loop.

   RULING (user, 2026-10-31): "A match can certainly end in a draw - in the
   future we may need a sudden death mechanic, there is one in place for
   tournaments already." So it ends as a DRAW, and nothing else is invented:
   no sudden death (tools/approx.js records it as a stated future item).

   THE DETECTION IS PRECISE, and each half is required. Both decks are empty,
   AND nothing a seat can win with moved for STALEMATE_TURNS turns: each
   seat's life and every zone's cards by uid (`stillSig`), compared after
   EVERY action rather than at turn boundaries, so a card that leaves a zone
   and returns inside a turn is movement, not quiet. A deck with a card in it
   is never a draw: the next draw is a way out.

   RULING (user, 2026-11-02): asked "Should 'nothing at all changes for 20
   turns' end the game as a draw even when a deck still has cards?" the user
   answered "Yes, draw". So the empty-decks precondition is GONE (v5.75):
   `blaze-enigma-46` had Enigma holding a full hand (= intellect) she never
   plays, so she never drew from the 8 cards left in her deck, and Blaze had
   nothing; 1 life each, nothing changing from turn 35. The deck needs no
   special case: `stillSig` lists the deck's cards in order and `loopSig` as a
   set, so a deck still being drawn from (or pitched into) is a changed
   position every turn and restarts the window by itself. Where the paragraphs
   below say "with both decks empty" or "a deck with a card in it starts the
   window again", read them with this ruling: the deck is part of the census,
   not a gate on it.

   WHY 20. `turn` counts each seat's turn, so 20 is ten turns of EACH seat. With
   no deck and no draw, nothing a seat holds becomes payable without a change
   `stillSig` sees, so a dead position repeats exactly every turn. On the
   v5.60 ladder (630 games) the longest unchanged stretch any game came back
   from was one turn; with the AI blocking spare cards, two. Twenty is ten
   times that and a dead position reaches it in about forty actions.
   The tracker rides in `g.still` ({sig, since, loop}), a game key.

   A POSITION THAT CYCLES IS DEAD TOO (v5.67). The test above sees only a
   position that does not move at all. Lyath's hero ability pays two cards for
   a Might token each turn: the two cards go to the (empty) deck's bottom and
   come straight back, and a FRESH token takes the old one's place, so a
   position that repeats exactly still shows a new uid in `stillSig` every
   turn. Neither seat could ever win; `lyath-boltyn-24` ran to the harness's
   step limit (1 life against 5, both decks empty, 350 turns of it). So a second
   tracker, `still.loop`, looks ONCE A TURN, at the first state of the turn,
   at `loopSig`: the same census with each piece's identity taken as what it
   IS (a token by its NAME, since its uid is a serial; a zone as a SET, since the
   cards come back in another order), plus the counters on each piece. A turn
   whose position is one of the last `LOOP_RING` turns' positions, with both
   decks empty, is a repeat; a position the ring has not seen, or a deck with a
   card in it, starts the window again. The draw is the same twenty turns.
   WHY THIS IS NARROW. It asks the same thing as the first test (did anything
   a seat can win with change?) at the one place a cycle closes. Life is in the
   position, so a single point of damage or life is new. A seat building a
   board - a second Runechant, a Might token it did not have, a card in an
   arsenal - is a position the ring has not seen. What it cannot see is a
   change in a place the census does not read (a card's text is never
   consulted), and that is the first test's own blind spot, not a new one. A
   cycle longer than `LOOP_RING` turns is not seen either (a stated limit).

   WHY NOT "DECKS EMPTY AND NO LIFE CHANGE FOR M TURNS". That is not sound as a
   rule: with the decks empty a seat can still BUILD toward a win with life
   untouched (a Runechant a turn, a counter a turn), and a stretch like that
   is exactly what the ring sees as new. Measured, the simple rule would also
   have little room: over 10,080 self-play games (the 210 ordered hero pairs,
   seeds 0-47) 756 life moves came with both decks empty, and the longest
   life-neutral stretch (both decks empty throughout) that a life move
   followed was 8 turns. The longest stretch THIS tracker sat idle before a life
   move was 1 turn (the exact tracker's: 2). Twenty is twenty times that.
   Of the 41 draws, 40 were the first test's too; the one only this makes is
   `lyath-boltyn-24` (decks empty from turn 28, its last new position at turn
   30, drawn at turn 50).

   THE TRAINER CALLS THIS BODY TOO (2026-11-01). `Battle`'s `setG` is the
   trainer's `reduce`: every state it commits passes through `stalemateCheck`
   first, so the tracker, the window and the draw are this one copy and the
   trainer keeps no census of its own. */
const STALEMATE_TURNS = 20;
const LOOP_RING = 8;
const STILL_ZONES = ["deck", "hand", "pitch", "grave", "banish", "soul", "board", "gear"];
const _uidListRaw = z => (z || []).map(e => (e && e.uid != null) ? e.uid : (e && e.card ? e.card.uid : "?")).join(".");
/* A ZONE ARRAY IS NEVER MUTATED IN PLACE once it sits in a committed state (the
   state is shallow-copied and zones are rebuilt), and most zones are the SAME
   array from one state to the next, so the signature is memoized on the array
   itself (engine perf: this ran over every zone on every committed state). */
const _uidMemo = new WeakMap();
const _uidList = z => {
  if(!z) return "";
  let v = _uidMemo.get(z);
  if(v === undefined){ v = _uidListRaw(z); _uidMemo.set(z, v); }
  return v;
};
/* RULING (user, 2026-12-08): "20 unchanged turn plan sounds good to me!" — asked (M13 S2, HIDDEN-HANDS.md §8) whether the
   dead-position draw may be computed from PUBLIC facts only, so a lean seat (which holds the foe's hidden cards as
   placeholders) reaches the same verdict as the referee: hidden zones count by SIZE on both boards and for both seats. A
   hand that swaps cards without changing size reads "unchanged"; so does a deck. HIDDEN here is what no OTHER seat may
   tie to its slot, the same for every observer: the hand, the deck, the banished face down (`intimidated`), a face-down
   arsenal card, face-down gear. The pitch zone's ORDER is private too, so `stillSig` reads it as a set. The soul is
   public (RULING 2026-11-07). Neither tracker ever reads a hidden card (lean-spike: `_loopId` was 387 reads). */
const HIDDEN_ZONES = new Set(["deck", "hand", "intimidated"]);
const _faceDownAt = (z, c) => !!c && ((z === "arsenal" && !c._faceUp) || (z === "gear" && c._faceDown));
const _pubUids = z => _uidList((z || []).filter(c => !_faceDownAt("gear", c))) + "#" + (z || []).filter(c => _faceDownAt("gear", c)).length;
function stillSig(g){
  return (g.sides || []).map(sd =>
    sd.hp + "|" + STILL_ZONES.map(z => HIDDEN_ZONES.has(z) ? "n" + (sd[z] || []).length
      : z === "pitch" ? (sd.pitch || []).map(e => String(e && e.uid)).sort().join(".")
      : z === "gear" ? _pubUids(sd.gear) : _uidList(sd[z])).join("/") + "|"
    + (!sd.arsenal ? "-" : _faceDownAt("arsenal", sd.arsenal) ? "#" : (sd.arsenal.uid != null ? sd.arsenal.uid : "-")) + "|" + (sd.intimidated || []).length
  ).join("||");
}
/* A piece's identity in the LOOP census: a token by its name (the serial in
   its uid is minted fresh every time one is made), anything else by uid. */
const _loopId = e => {
  const c = e && e.card ? e.card : e;
  if(!c) return "?";
  if(PR.isToken(c)) return "~" + c.name;
  return String(e.uid != null ? e.uid : (c.uid != null ? c.uid : "?"));
};
const _loopSet = z => (z || []).map(_loopId).sort().join(".");
/* a zone's public face in the LOOP census: a hidden zone by its size, face-down gear by its count (see stillSig's RULING) */
const _loopZone = (sd, z) => HIDDEN_ZONES.has(z) ? "n" + (sd[z] || []).length
  : z === "gear" ? _loopSet((sd.gear || []).filter(c => !_faceDownAt("gear", c))) + "#" + (sd.gear || []).filter(c => _faceDownAt("gear", c)).length
  : _loopSet(sd[z]);
function loopSig(g){
  return (g.sides || []).map(sd => {
    const names = {};
    for(const z of STILL_ZONES) for(const e of (sd[z] || [])){
      if(!e || e.uid == null) continue;
      /* a hidden piece is named only by its uid (never its card); its counters still show (they are public) */
      if(HIDDEN_ZONES.has(z) || _faceDownAt(z, e)){ names[e.uid] = "#"; continue; }
      const c = e.card ? e.card : e;
      if(c && c.uid != null) names[c.uid] = _loopId(e);
    }
    const ctr = Object.keys(sd.counters || {}).map(u => {
      const bag = sd.counters[u] || {};
      const held = Object.keys(bag).filter(k => bag[k]).sort().map(k => k + bag[k]).join(",");
      return held ? (names[u] || u) + "{" + held + "}" : "";
    }).filter(Boolean).sort().join(";");
    return sd.hp + "|" + STILL_ZONES.map(z => _loopZone(sd, z)).join("/") + "|"
      + (!sd.arsenal ? "-" : _faceDownAt("arsenal", sd.arsenal) ? "#" : _loopId(sd.arsenal)) + "|" + (sd.intimidated || []).length + "|" + ctr;
  }).join("||");
}
const LIGHT_DRAW = "Last Light ends with both heroes level: a draw.";
const DRAW_LINE = "Draw \u2014 nothing can change any more, so neither hero can win.";
/* THE RECAP'S COUNT (v7.09): what the end screen tells about the game, kept from STATE, never from the feed. Life only:
   `hp` is each seat's life at the last look, `lost`/`gain` add up every fall and rise since the first look (a fall past
   zero counts down to zero), and `big` is the most life one seat lost in one committed state, with the turn it fell on —
   one swing, or a whole resolution of the chain where several pieces land at once. Life lost is ANY loss, damage or
   not (the screen says "life lost", not "damage"). Runs in `stalemateCheck` because both boards pass every committed
   state through it; before `over`, so the blow that ends the game is counted. */
function recapStep(g){
  const sides = g.sides || [];
  if(sides.length !== 2) return g;
  const hp = sides.map(sd => Math.max(0, +sd.hp || 0)), was = g.recap;
  if(!was || !Array.isArray(was.hp)) return {...g, recap: {hp, lost: [0, 0], gain: [0, 0], big: [null, null]}};
  if(hp[0] === was.hp[0] && hp[1] === was.hp[1]) return g;
  const lost = was.lost.slice(), gain = was.gain.slice(), big = was.big.slice();
  hp.forEach((h, i) => { const d = was.hp[i] - h;
    if(d > 0){ lost[i] += d; if(!big[i] || d > big[i].amt) big[i] = {amt: d, turn: g.turn}; }
    else if(d < 0) gain[i] -= d; });
  return {...g, recap: {hp, lost, gain, big}};
}
function stalemateCheck(g){
  /* CR 3.0.9 / 1.15.3 — a card that left the arena took its counters with
     it. `game.js resetLeavers` is the one body; it runs here because this
     is the one function both boards pass every committed state through. */
  g = GM.resetLeavers(g);
  g = recapStep(g);
  if(g.over) return g;
  const was = g.still || {}, sig = stillSig(g);
  let still = was.sig === sig ? was : {...was, sig, since: g.turn};
  /* the cycle tracker: one look per turn, at the first state the turn has */
  const lp = was.loop;
  if(!lp || lp.turn !== g.turn){
    const ps = loopSig(g), ring = lp ? lp.ring : [];
    still = {...still, loop: {turn: g.turn, ring: [ps].concat(ring).slice(0, LOOP_RING),
                              since: (lp && ring.includes(ps)) ? lp.since : g.turn}};
  }
  /* CR 4.5.4d (stalemate: nothing a seat can win with moves, `still.since`) and CR 4.5.4e (deadlock: the same
     positions cycling, the `loop` ring) both end as a draw. */
  const idle = Math.max(g.turn - still.since, g.turn - still.loop.since);
  if(idle >= STALEMATE_TURNS)
    return say({...g, still, over: {winner: null, how: "stalemate"}, priority: null}, DRAW_LINE);
  return still === g.still ? g : {...g, still};
}
/* ---- LAST LIGHT (docs/MULTIPLAYER.md 2.4; user, 2026-12-03, sudden death; the shape is a CEO default) ----------------
   Both clocks are nearly out. The turn being played is finished, then each player gets two more, then higher life wins and
   level is a draw. Two turns each, then life, is the printed game's own tiebreak for elimination rounds (Tournament Rules
   3.4, "4 turns total (2 turns per player)"). A cup needs a winner: level there, play goes on until a turn ends with one
   life higher, at most four more, then the game's shared dice.
   `g.lastLight` = {from, ends, cup}: the turn it was lit on, and the last turn that will be played. NO ACTION LIGHTS IT, so
   no seat can: engine/clock.js calls this when the log's own seconds say so, and every phone and the replay fold one log. */
const LIGHT_TURNS = 4;
function lastLight(g, o){
  if(!g || g.over || g.lastLight) return g;
  return say({...g, lastLight: {from: g.turn, ends: g.turn + LIGHT_TURNS, cup: !!(o && o.cup)}},
    "LAST LIGHT: this turn is finished, then each player has two more. Higher life wins.");
}
/* asked once a turn, at its very end (CR 4.4.4), before the next one opens: `g.turn` is already the next turn's number */
function lightOut(g){
  const l = g.lastLight;
  if(!l || g.over || g.turn <= l.ends) return g;
  const [a, b] = g.sides.map(sd => sd.hp);
  let n = g, winner = a > b ? 0 : b > a ? 1 : null;
  if(winner == null && l.cup){
    if(l.ends < l.from + 2 * LIGHT_TURNS) return say({...g, lastLight: {...l, ends: g.turn}}, "Level on life: one more turn.");
    const d = RNG.int(g.rng, 2);
    n = say({...g, rng: d.rng}, "Level on life to the last. The dice decide."); winner = d.v;
  }
  return say({...n, over: {winner, how: "clock", light: true}, priority: null},
    winner == null ? LIGHT_DRAW : GM.sv(at(n, winner), "win") + " at Last Light, " + Math.max(a, b) + " life to " + Math.min(a, b) + ".");
}
/* ---- the reducer ------------------------------------------------------ */
/* A LEAN SEAT RE-VIEWS AFTER EVERY STEP (M13 S2g): the reducer cannot forget a card both players saw once its
   mark goes stale (clearKnown), so a lean state (`lean` + `viewSeat`, the seat's own side whole) is re-masked the
   way the referee's view would mask it (view.js `reView`). The full-state referee has no `viewSeat` and is untouched. */
function reduce(g, a, seat){
  if(!(g && g.lean)) return reduceBody(g, a, seat);
  g = unreveal(g, a);
  const r = PM.leanScope(() => reduceBody(g, a, seat));
  return !r.error && r.state && r.state.viewSeat != null && VW ? {...r, state: VW.reView(r.state, r.state.viewSeat)} : r;
}
function reduceBody(g, a, seat){
  /* AN ILLEGAL ACTION NEVER STARTS (P5d2). Every action is asked of `legal` before anything moves, and a refusal
     hands back the very state it was given: nothing is undone because nothing was done, so no trigger and no
     replacement can see it, and there is never a state that cannot be reversed. A play started and not finished (its
     payment open) is abandoned with `payCancel` (`doPayCancel`), before anything was spent. Each accepted action moves
     the game to its next state. Driven in test/cr1c.test.js.
     CR 1.10.1 (verbatim): "A game state is a moment in the game. The game transitions between states when an event
        occurs. A priority state is a game state where a player would typically receive priority."
     CR 1.10.3 (verbatim): "If a player makes an illegal action, or starts to make an action that becomes illegal to
        complete, the game state is reversed to the legal state before that action started."
     CR 1.10.3a (verbatim): "Triggered effects do not trigger as a result of the action being reversed."
     CR 1.10.3b (verbatim): "Replacement effects cannot replace any event as a result of the action being reversed."
     CR 1.10.3c (verbatim): "If the game state cannot be reversed, as much as possible about the state is reversed and
        the game continues as though it were the last legal state before the reversal." */
  const why = legal(g, a, seat);
  if(why) return {state: g, error: why};
  /* what the step turned over has been read (`unreveal`, `revealWhy`): the rules never see it. A cost keeps its action on the board (`pending.act`), and a record drops `rv` (v9.91) */
  if(a.rv != null){ const {rv, ...plain} = a; a = plain; }
  /* THE ACTOR IS WHOEVER IS ACTING. The trainer had to thread this by
     hand and a hardcoded seat index was a recurring bug (popRunechants
     popped seat 0's runechants whoever swung). Set once, here. */
  let n = {...g, actor: seat};

  switch(a.t){
    case "concede":
      /* CR 4.5.3c: a concession is a loss */
      n = {...n, over: {winner: P.other(seat), how: "concession"}, priority: null};
      n = say(n, at(n, seat).name + " concedes.");
      break;
    /* a rule of ours, not the printed game's: like a concession, it can only ever cost the seat that sends it */
    case "timeout":
      n = {...n, over: {winner: P.other(seat), how: "clock"}, priority: null};
      n = say(n, GM.sv(at(n, seat), "run") + " out of time.");
      break;

    /* the zone in the named order, every card as it was; then (c) asks the next seat or carries on */
    case "pitchOrder": {
      const pz = at(g, seat).pitch, by = new Map(pz.map(c => [String(c.uid), c]));
      n = put(n, seat, s => ({...s, pitch: a.uids.map(u => by.get(String(u)))}));
      n = say(n, "(c) " + GM.sv(at(n, seat), "put") + " the pitch zone in order.");
      const tp = g.turnPlayer;
      n = endPhasePitch({...n, pitchFor: null, actor: tp}, tp, seat === tp ? 1 : 2);
      break;
    }

    /* The sheet is data (prompts.js) and the answer is one shared body
       (effects.js's `applyAnswer`). This file supplies neither — it
       decides only WHO may answer and WHEN, which is the same division
       the rest of the merge keeps. */
    case "promptSel":    n = {...n, prompt: PM.promptToggleSel(n.prompt, a.i)}; break;
    case "promptChoose": n = {...n, prompt: PM.promptChoose(n.prompt, a.choice)}; break;
    case "promptDecline":n = {...n, prompt: PM.promptDecline(n.prompt)}; break;
    case "promptTakeBack":n = {...n, prompt: PM.promptTakeBack(n.prompt)}; break;
    case "promptMove":   n = {...n, prompt: PM.promptMove(n.prompt, a.i, a.dir)}; break;
    case "promptConfirm": {
      const owed = soakOwed(n, seat);
      if(owed){ n = owed; break; }
      n = unseal(n, a);
      n = withEffects(n, (fx, s2) => fx.applyAnswer(s2, s2.prompt, a.pitch != null ? {pitch: a.pitch} : null));
      break;
    }

    case "play":      n = doPlay(n, a, seat); break;
    case "activate":  n = doActivate(n, a, seat); break;
    case "paySel":    n = doPaySel(n, a, seat); break;
    case "payConfirm":n = doPayConfirm(n, seat); break;
    case "payCancel": n = doPayCancel(n, seat); break;
    case "split":     n = doSplit(n, a, seat); break;
    case "xval":      n = doXval(n, a, seat); break;
    case "discost":   n = doDiscCost(n, a, seat); break;
    case "soulcost":  n = doSoulCost(n, a, seat); break;
    case "boardcost": n = doBoardCost(n, a, seat); break;
    case "abtarget":  n = doAbTarget(n, a, seat); break;
    case "usurp":     n = doUsurp(n, a, seat); break;
    case "bancost":   n = doBanCost(n, a, seat); break;
    case "addPay":    n = doAddPay(n, a, seat); break;
    case "boost":     n = doBoost(n, a, seat); break;
    case "fuse":      n = doFuse(n, a, seat); break;
    case "charge":    n = doCharge(n, a, seat); break;
    case "defend":    n = doDefend(n, a, seat); break;
    case "arsenal":   n = doArsenal(n, a, seat); break;
    case "pass":      n = settle(P.pass(n)); break;
    /* Identical machinery to `pass`, deliberately. If the opponent has
       already passed this succession the phase ends here (CR 4.3.4, via
       `settle`); if they have not, priority slides to them and they get
       the instant window the CR owes them. The only difference is that
       the log says what the player meant. */
    case "endTurn":
      n = say(n, at(n, seat).name + " passes the turn.");
      n = settle(P.pass(n));
      break;
  }
  /* THE DAMAGE STEP WAS WAITING FOR A WARD (J284) — see `strike`. */
  if(n.pend && n.pend.wardHold && !n.prompt && !n.over) n = settle(strike({...n, pend: {...n.pend, wardHold: false}, actor: seat}));
  /* THE END PHASE WAS HOLDING FOR THAT SHEET (v5.71) — see `doEndTurn`. */
  if(n.endHold != null && !n.prompt && !n.over) n = resumeEnd(n);
  /* THE GAME-STATE ACTION AT EVERY PRIORITY STATE (DBR, v8.58): the paths that deal damage each ask `winCheck`, and
     one that forgot (`declareAttack`, above) let a dead hero keep playing. So the one funnel every action leaves by
     asks too, whenever the state it commits hands someone priority. Not while a sheet is open: that is a resolution
     still running, not a new priority state.
     CR 1.10.2 (verbatim): "When the game transitions to a new priority state, the following game state actions are
        performed first:"
     CR 1.10.2a (verbatim): "First, if one or more heroes have died, their player loses the game (or the game ends in
        a draw)." */
  if(!n.over && n.priority != null && !n.prompt) n = winCheck(n);
  return {state: stalemateCheck(clearKnown(n, g)), error: null};
}

/* KNOWN-SLOT MARKS (game.js KNOWN_MARKS; engine/view.js trusts them) say
   what BOTH players saw of a card in a private zone, and each goes stale.
   Run once per action on the state the action produced (`g`), against the
   state before it (`prev`). Allocates only when a stale mark is found.

   `_kb` (a known BOTTOM: the pitch zone put there at the end phase) holds
   only for the unbroken block at the very bottom. It is cleared when the
   card is drawn or put in the arsenal (put back on the bottom from there it
   would show a card the opponent never saw), or when something was put
   UNDER the block in private (the view would read the wrong cards as known
   if those left again). When a block card leaves it for a hidden place
   (a draw that reached the block), the whole block is cleared: its order
   is hidden, so the remaining set would name the card that left.

   `_kt` (a known TOP: a public reveal of the top, a clash, Brain Freeze's
   hand-to-top) holds only for the unbroken block at the very top. A card
   put above it in private breaks the block (cleared below the break); a
   private reorder clears it at the reorder (prompts.js, opt). DRAWN, it
   becomes `_kh`: a draw takes the top, and both players saw the top.

   `_kh` (known in HAND: a hand reveal, a fusion reveal, a known top drawn)
   holds while the hand changes only in public. When ANY card of a hand goes
   to a hidden place (the deck, a face-down arsenal, intimidate's face-down
   banish) without a public mark of its own, the opponent no longer knows
   which cards remain, so every `_kh` in that hand is cleared; and a `_kh`
   card anywhere but a hand loses the mark. */
function clearKnown(g, prev){
  let out = g;
  (g.sides || []).forEach((sd, i) => {
    const deck = sd.deck || [], hand = sd.hand || [];
    const anyMark = c => c && (c._kb || c._kt || c._kh);
    /* the PITCH ZONE too (lean carry g21, bravo v lyath): a `_kh` card pitched kept its mark, went under the deck and was
       drawn in ONE end-phase action, so it came back face up at a slot that told the foe the hidden pitch order */
    const hasMark = anyMark(sd.arsenal) || hand.some(anyMark) || deck.some(anyMark) || (sd.intimidated || []).some(anyMark) || (sd.pitch || []).some(anyMark);
    if(!hasMark) return;
    let kb = 0; while(kb < deck.length && deck[deck.length - 1 - kb] && deck[deck.length - 1 - kb]._kb) kb++;
    let kt = 0; while(kt < deck.length - kb && deck[kt] && deck[kt]._kt) kt++;
    /* did a hand card go somewhere hidden, unmarked, by this action? */
    let privateOut = false;
    const was = prev && prev.sides && prev.sides[i];
    if(was){
      const now = new Set(hand.map(c => c && String(c.uid)));
      const hiddenNow = new Map();
      deck.forEach(c => c && hiddenNow.set(String(c.uid), c));
      if(sd.arsenal && !sd.arsenal._faceUp) hiddenNow.set(String(sd.arsenal.uid), sd.arsenal);
      (sd.intimidated || []).forEach(c => c && hiddenNow.set(String(c.uid), c));
      for(const c of (was.hand || [])){
        if(!c || now.has(String(c.uid))) continue;
        const went = hiddenNow.get(String(c.uid));
        if(went && !went._kt && !went._kb){ privateOut = true; break; }
      }
    }
    if((sd.intimidated || []).length) privateOut = privateOut || hand.some(c => c && c._kh);
    /* the KNOWN BOTTOM's set is public, its ORDER is not (CR 4.4.3c): when a card leaves the block for a hidden
       place (drawn, put face down in the arsenal, ...) the opponent cannot say which one, so the block's remaining
       set would name it. The whole block goes unknown (view.js deals it as placeholders over `unseen`). */
    let kbBroken = false;
    if(was && kb){
      const pdk = was.deck || []; let pk = 0;
      while(pk < pdk.length && pdk[pdk.length - 1 - pk] && pdk[pdk.length - 1 - pk]._kb) pk++;
      const nowKb = new Set(deck.slice(deck.length - kb).map(c => String(c.uid)));
      const hidNow = new Set(hand.filter(c => c && !c._kh).map(c => String(c.uid)));
      if(sd.arsenal && !sd.arsenal._faceUp) hidNow.add(String(sd.arsenal.uid));
      (sd.intimidated || []).forEach(c => c && hidNow.add(String(c.uid)));
      deck.slice(0, deck.length - kb).forEach(c => c && hidNow.add(String(c.uid)));
      /* THE PITCH ZONE JOINS THE BLOCK IN THE SAME ACTION as the next turn's draw (the end phase, then the draw):
         a card of the old pitch zone now hidden outside the block was drawn out of it, unseen which (M13 S3, the lean
         carry drill with private seeds, gravy v arakni — the old uid order had matched the canonical sort by luck). */
      kbBroken = pdk.slice(pdk.length - pk).concat(was.pitch || []).some(c => c && !nowKb.has(String(c.uid)) && hidNow.has(String(c.uid)));
    }
    /* a known top in the hand came by a DRAW only if the deck simply lost its
       top cards (a search, then a shuffle, does not look like that, and the
       opponent did not see which card it took) */
    let drewTop = new Set();
    if(was && hand.some(c => c && c._kt)){
      const pd = (was.deck || []).map(c => c && String(c.uid)), nd0 = deck.map(c => c && String(c.uid));
      /* the old deck minus its top m cards still leads the new one (cards put
         on the BOTTOM in the same action, the end phase's pitch, are fine) */
      const m = nd0.length ? pd.indexOf(nd0[0]) : pd.length;
      const old = new Set(pd);
      if(m > 0 && pd.slice(m).join(",") === nd0.slice(0, pd.length - m).join(",")
         && nd0.slice(pd.length - m).every(u => !old.has(u))) drewTop = new Set(pd.slice(0, m));
    }
    let ch = false;
    const fixHand = c => {
      if(!c) return c;
      let x = c;
      if(x._kb) x = GM.unmark(x, "_kb");
      if(x._kt) x = drewTop.has(String(x.uid)) ? GM.markKnown(x, "_kh") : GM.unmark(x, "_kt");
      if(x._kh && privateOut) x = GM.unmark(x, "_kh");
      if(x !== c) ch = true;
      return x;
    };
    const fixDeck = (c, j) => {
      if(!c) return c;
      let x = c;
      if(x._kh) x = GM.unmark(x, "_kh");
      if(x._kb && (kbBroken || j < deck.length - kb)) x = GM.unmark(x, "_kb");
      if(x._kt && j >= kt) x = GM.unmark(x, "_kt");
      if(x !== c) ch = true;
      return x;
    };
    const fixElse = c => { const x = GM.unknown(c); if(x !== c) ch = true; return x; };
    const nh = hand.map(fixHand), nd = deck.map(fixDeck);
    const na = sd.arsenal ? fixElse(sd.arsenal) : sd.arsenal;
    const ni = (sd.intimidated || []).map(fixElse), np = sd.pitch ? sd.pitch.map(fixElse) : sd.pitch;
    if(!ch) return;
    out = put(out, i, s => ({...s, hand: nh, deck: nd, arsenal: na, intimidated: ni, pitch: np}));
  });
  /* A LOOK INTO THE OPPONENT'S DECK (`revealed._from`, S-item) holds only
     while that deck is unchanged but for cards put UNDER it: the old order
     must still lead the new one. A draw, a shuffle or a card put on top makes
     it stale, and view.js would otherwise show the looker a top card they
     never saw there. Dropped, not re-derived: the safe side. */
  const lk = out.revealed;
  if(lk && lk._from != null && prev && prev.sides && out.sides && out.sides[lk._from]){
    const ids = sd => ((sd && sd.deck) || []).map(c => c && String(c.uid));
    const was = ids(prev.sides[lk._from]), now = ids(out.sides[lk._from]);
    if(was.some((u, j) => now[j] !== u)) out = {...out, revealed: null};
  }
  /* A PUBLIC REVEAL GONE HIDDEN (M13 S2, lean spike): both seats saw the card, but once it sits unmarked in a
     hidden place (a hand without `_kh`, the deck off its known blocks, a face-down arsenal, intimidated) the
     reveal is stale, and keeping it would let the other seat follow that copy (view.js would have to mask it,
     and an observer's own reducer could not tell when it turns public again). Dropped, like a stale look. */
  const pr = out.revealed;
  if(pr && pr._to == null && pr.uid != null && out.sides){
    const u = String(pr.uid);
    const hid = out.sides.some(sd => sd && (
      (sd.hand || []).some(c => c && String(c.uid) === u && !c._kh)
      || (sd.deck || []).some(c => c && String(c.uid) === u && !c._kt && !c._kb)
      || (sd.arsenal && !sd.arsenal._faceUp && String(sd.arsenal.uid) === u)
      || (sd.intimidated || []).some(c => c && String(c.uid) === u)));
    if(hid) out = {...out, revealed: null};
  }
  return out;
}

/* ---- play ------------------------------------------------------------- */
function doPlay(g, a, seat){
  const zone = a.from || "hand";
  /* WHICH HALF? — the FIRST thing declared about a split card (v3.34).

     It comes before the payment on purpose: melding costs twice the base
     resource cost, so a player cannot be asked to pitch before they have
     said what they are paying for. Both pool split cards are base 0, so
     nothing observable rides on the order today — which is exactly why
     getting it right now costs nothing and getting it wrong later would
     cost a rewrite. */
  /* CR 5.1.3: "Second, the player declares the method in which the card is being played and the parameters
     for any costs to play the card." CR 9.2.3: "When a split-card is put onto the stack, the player that puts
     it there chooses one of its two sides." Driven in test/cr5.test.js. */
  {
    const sd0 = at(g, seat);
    const c0 = zone === "arsenal" ? sd0.arsenal : (sd0[zone] || [])[find(sd0[zone] || [], a.uid)];
    if(c0 && PR.isSplit(c0) && a.half === undefined && g._half == null){
      const hs = PR.splitHalves(c0) || [];
      return say({...g, pending: {kind: "split", seat, card: c0, from: zone,
                                  target: a.target, halves: hs.map(h => h.name)}},
        c0.name + " is a split card — " + at(g, seat).name + " declares "
        + hs.map(h => h.name).join(" or ")
        + (PR.hasKw(c0, "meld") ? ", or melds both." : "."));
    }
  }
  /* CR 5.1.3a: "If the card has a variable cost that includes X, the player must declare the value of X."
     (Its free-play half has no card in the pool: tools/approx.js `no-alternative-costs`.) */
  /* HOW MUCH IS X? (v4.72) — declared before the payment for the reason
     the split half is: the price depends on it, so a player cannot be asked
     to pitch before they have said what they are paying for. Ice Eternal
     prints "XX", and its whole effect is X Frostbites.

     THE BOUND IS WHAT THE SEAT COULD RAISE — the floating pool plus every
     pitch value in hand but this card's own, less the price at X = 0 (a
     tax still applies) — divided by the X count. It rides on the pending
     so the answer is checked against the bound the question was asked
     with. X = 0 is always offered: the card is legal to play for nothing. */
  {
    const sdx = at(g, seat);
    const cx0 = zone === "arsenal" ? sdx.arsenal : (sdx[zone] || [])[find(sdx[zone] || [], a.uid)];
    if(cx0 && cx0.cx && g._x == null){
      const base = effCost(cx0, sdx, PR.costCtx(g, seat));
      /* ROUNDED TOWARD ZERO (P5d3): the most X a seat can pay is its reach divided by the X count, a fraction the
         rule does not round, so it is floored (3 floating pays XX up to X = 1). Driven in test/iceeternal.test.js.
         CR 1.12.1a (verbatim): "If a rule or effect would calculate a fractional number and does not specify to round
            up or down, the number is rounded towards zero." */
      const max = Math.max(0, Math.floor(((sdx.res || 0) + payCeiling(sdx, cx0) - base) / cx0.cx));
      return say({...g, pending: {kind: "xval", seat, card: cx0, from: zone,
                                  target: a.target, max, per: cx0.cx}},
        cx0.name + " costs X " + cx0.cx + " times — " + sdx.name + " declares X.");
    }
  }
  /* CR 5.1.4b: "If the card is an attack, the player must declare the target(s) of the attack." */
  /* CR 1.4.5 — the attack-target, resolved now and carried through the
     payment, exactly like `window`: the board must not be allowed to
     change under a choice already made while the player pitches. */
  const target = targetOf(g, seat, a.target);
  const sd = at(g, seat);
  const card = zone === "arsenal" ? sd.arsenal : sd[zone][find(sd[zone], a.uid)];
  const cost = effCost(card, sd, PR.costCtx(g, seat));
  /* WHICH WINDOW this card is being played in, decided now and carried
     through the payment. It matters for a dual-typed card: Den of the
     Spider costs an action point as an Action and none as a Defense
     Reaction, and the answer must not change while the player pitches. */
  const window = playWindowFor(g, seat, card, g._half, zone);

  /* PITCHING IS ON DEMAND, NEVER PROACTIVE (ruling, 2026-08-01): you
     cannot pitch to bank resources. The pool is filled only when a cost
     exceeds what you hold, and then you may pitch OR cancel. */
  /* A COST OF 0 IS STILL A COST (P5d3): a payment opens only when the cost is more than the pool holds, so a cost of
     0 (or one reduced to 0) is paid with nothing pitched and the card is played. Driven in test/cr1d.test.js.
     CR 1.14.5 (verbatim): "A cost that is represented by "0," or a cost in which all asset-costs are reduced to zero
        and there are no effect-costs, is still considered a cost which is paid by acknowledging the zero cost." */
  if(cost > sd.res){
    /* A LOG LINE IS READ BY BOTH SEATS, SO IT NAMES THE SEAT (v2.83). This
       said "you hold 0" for whichever side was paying, so the dummy's own
       payment appeared in the feed addressed to the player — read from a
       real table as though the game were demanding a pitch nobody had been
       asked for. A REFUSAL is different and stays second person: it is
       returned to the caller who attempted the action, and never enters
       the shared feed. */
    return say({...g, pending: {kind: "pay", seat, card, from: zone, need: cost, window, target}},
      card.name + " costs " + cost + " and " + GM.sv(sd, "hold") + " " + sd.res + " — pitch, or cancel.");
  }
  /* THE RESOURCE COST IS SETTLED FIRST, THEN THE ADDITIONAL ONE. Both are
     costs and the CR pays them as a set, so the order they are ASKED in
     cannot change the outcome — declining a boost refunds nothing and
     costs nothing. It matches the trainer's order deliberately, so a
     player who learns one board is not surprised by the other. */
  return maybeUsurp(g, card, zone, seat, window, target);
}

/* The window a card is actually being played in: the intersection of
   what priority.js has open and what the card's types allow. When a
   dual-typed card fits both, prefer the FREE one — a player who could
   have played it as a reaction should not be charged an action point for
   the engine's choice of label. */
/* WHICH WINDOWS A CARD MAY BE PLAYED IN, split cards included (v3.35).

   `types.playWindows` reads the FRONT face of a `//` card, which v2.39
   made it do so the whole card would stop reading as an Instant and
   collecting a free action point. That was right while the card was
   played as one lump — and it also meant the INSTANT half could never be
   played at instant speed at all, which is a printed line of play.

   The declaration is what makes both true at once:

     no half declared   the UNION, so the card is offered in either window
     half 0 or 1        that half's windows, and nothing else
     both (meld)        ACTION if either side is one — CR: a melded card
                        with an Action side is played on an empty stack
                        and costs an action point even though the other
                        side is an Instant

   v2.39's hazard is closed by the declaration rather than by pretending
   the card is not an instant: Burn Up declared alone can only ever be
   played in the action window, so its price cannot be asked about
   in a free one. */
function cardWindows(card, half){
  if(!PR.isSplit(card)) return TY.playWindows(card);
  const hs = PR.splitHalves(card) || [];
  if(!hs.length) return TY.playWindows(card);
  if(half === 0 || half === 1) return TY.playWindows(hs[half]);
  const union = [...new Set([].concat(...hs.map(h => TY.playWindows(h))))];
  if(half === "both") return union.indexOf("action") >= 0 ? ["action"] : union;
  return union;
}

/* ---- THE WINDOWS THIS CARD MAY BE PLAYED IN, RIGHT NOW (v3.36) ------
   `cardWindows` answers from the card's TYPE. A speed grant — "you may
   play this as though it were an instant" — adds one the type does not
   carry, and it depends on the GAME (whose turn it is, the board, the
   zone), so it cannot live in the type reader.

   IT IS ONE BODY BECAUSE TWO CALLERS ASK IT AND THEY MUST NOT DISAGREE.
   `playableWhy` decides whether the play is legal; `playWindowFor`
   decides which window it happens in, and therefore whether an action
   point is charged. Widened in the first and not the second, the play was
   ALLOWED in the instant window and then CHARGED as an action: driven,
   Iyslander went to `ap: -1`, which is `NEGATIVE-AP` — CR 4.4.3e, points
   are lost and never owed. That is also the `legal`/`reduce` agreement
   `fuzz.test.js` exists to hold. */
function windowsNow(g, seat, card, half, zone){
  if(card && card._attackRx) return ["attack-reaction"];
  if(card && card._instant) return ["instant"];
  const base = cardWindows(card, half);
  if(base.indexOf("instant") >= 0) return base;
  const grant = PR.playsAsInstant(card, {
    notYourTurn:    g.turnPlayer !== seat,
    board:          at(g, seat).board,
    zone:           zone || "hand",
    arsenalInstant: !!bOf(g, seat).arsenalInstant,
    /* A GRANT THE SIDE IS ALREADY HOLDING (v3.37) — Stir the
       Aetherwinds. Read here, never spent: `effects.takeInstantNext`
       consumes it when the card is actually played. */
    grants:         at(g, seat).instantNextQ || [],
    /* THE TURN HISTORY (v3.38) — Snapback asks whether another Wizard
       non-attack action card has been played this turn, which only the
       game can answer. */
    hist:           at(g, seat).hist || {}
  });
  return grant ? base.concat(["instant"]) : base;
}

function playWindowFor(g, seat, card, half, zone){
  if(card && card._attackRx) return "attack-reaction";
  if(card && card._instant) return "instant";
  const mine = windowsNow(g, seat, card, half, zone);
  const open = P.speedAllowed(g, seat).filter(w => mine.indexOf(w) >= 0);
  if(!open.length) return null;
  return open.find(w => !PR.splitCostsAP(card, half, w)) || open[0];
}

/* A WEAPON SWING IS AN ATTACK THAT COMES FROM THE GEAR ZONE.
   Same payment, same chain link, same combat steps — the only differences
   are that the piece stays equipped rather than moving zones, and that it
   may be spent for the turn. Dorinthea's whole deck is built around this;
   without it half the pool cannot play its game at all. */
function doActivate(g, a, seat){
  const sd = at(g, seat);
  if(a.from === "hand"){
    const c = sd.hand[find(sd.hand, a.uid)];
    /* WHICH CARD RALLY'S "Discard a card:" SPENDS (v4.87), the same
       question an equipment's discard cost asks (v4.85), and then a
       PAYMENT when a tax is owed — the pending re-enters here through
       `doPayConfirm`, as the discard answer re-enters through
       `doDiscCost`, so both questions are asked of one route. */
    { const q = askDiscCost(g, seat, c, a); if(q) return q; }
    const _hat = PR.handAbilityTax(c, sd, PR.costCtx(g, seat));
    if(_hat > sd.res)
      return say({...g, pending: {kind: "pay", seat, card: c, from: "handAbility", need: _hat, target: null}},
        c.name + "'s ability costs " + _hat + " to activate and " + GM.sv(sd, "hold") + " " + sd.res
        + " — pitch, or cancel.");
    const out = withEffects({...g, actor: seat}, (fx, s) => {
      const r = fx.activateHandAbility(s, c);
      return r.why ? say(s, r.why + ".") : r.game;
    });
    return settle(out);
  }
  /* THE HERO'S OWN ABILITY (v3.39) — same commit path as an equipment
     ability, and the per-turn flag is stamped by `execute` off the
     powCard's uid ("hpow") exactly as it is for "gp"+uid. */
  if(a.from === "hero" || a.uid === "hpow"){
    /* AND SO MUST THE PAYMENT DECISION (v3.80). `effCost` is read THREE
       times on an activation — `legal` asks whether the seat could raise
       it, this asks whether a payment must open, and `execute` charges it
       — and only the third used the effective number. So under a
       Frostbite (+1 on a {t} weapon) the printed cost was 0, no payment
       opened, and `execute` charged 1 into a seat holding 0: NEGATIVE-RES,
       CR 4.4.3e. v2.80 found this on the PLAY route and left it wrong on
       every activation route.

       THE ALLY BRANCH STAYS PRINTED, deliberately: `execute` charges
       `allyAttack(card).cost` there and not `effCost` (v3.44 — an ally's
       `.cost` is its PLAY cost, already spent deploying it), so asking
       `effCost` here would disagree with the charge in the other
       direction. Each read asks what its own charge site asks. */
    const ab = bOf(g, seat).HPOW;
    { const q = askDiscCost(g, seat, ab, a) || askSoulCost(g, seat, ab, a) || askBoardCost(g, seat, ab, a) || askAbTarget(g, seat, ab, a); if(q) return q; }
    const acost = effCost(ab, sd, PR.costCtx(g, seat));
    if(acost > sd.res || chiShort(sd, ab) > 0)   /* v4.54 — see `chiShort` */
      return say({...g, pending: {kind: "pay", seat, card: ab, from: "hero", need: acost, target: null}},
        ab.name + " costs " + acost + " and " + GM.sv(sd, "hold") + " " + sd.res + " — pitch, or cancel.");
    return commitPlay(g, ab, "hero", seat, null, null);
  }
  /* THE ARENA (v3.44) — an ally's attack is an activated ability, so it
     takes the same commit path a weapon swing does. `commitPlay` sets the
     actor, calls `execute`, and `execute` declares the attack; the ally
     is a permanent so nothing is spliced out of a zone and `fileAttack`
     already files nothing for an activation route. */
  {
    const _bpUid = typeof a.uid === "string" && /^bp/.test(a.uid);   /* J47: `legal`'s discriminator */
    const bi = (sd.board || []).findIndex(b => b && (_bpUid ? ("bp" + b.uid) === a.uid : b.uid === a.uid));
    if(bi >= 0){
      const b = sd.board[bi];
      /* THE ROUTE DECIDES THE COST AND THE POWER (v3.84), and it is the
         same question `legal` asked one function up: an ally prints its
         own attack, an aura is handed one by whatever is equipped.
         `commitPlay` carries the route through to `execute`, which reads
         the grant back from the one shared reader rather than being told
         a number — so no two of the three can disagree (v3.80). */
      const _ally = _bpUid ? null : PR.allyAttack(b.card);
      const _aura = (_ally || _bpUid) ? null
        : PR.auraAttackOf(b.card, sd, {yourTurn: seat === g.turnPlayer,
                                       discount: bOf(g, seat).auraDiscount});
      /* ---- AN ARENA PERMANENT'S ACTIVATED ABILITY (v4.47) -------------
         `legal` has asked for it one function up; this is where it
         commits. It is the ABILITY ROUTE's shape one zone over — the
         powCard is the card that resolves, `effCost` is what is charged
         (v3.80: the affordability read must ask what the charge asks), and
         `execute` finds the permanent back off `"bp"+uid` for its destroy
         cost exactly as the gear branch's `"gp"+uid` does.

         `from: "board"` IS THE ROUTE and it is NOT "hero". `execute`
         already has a `from === "board"` case (v2.35) that files the
         destroyed permanent to the turn-stamped graveyard and pays its
         leave trigger; committing down the "hero" route instead would
         shatter a GEAR piece that is not there and tap the hero for a cost
         the permanent never printed — which is v4.46's defect, and the
         reason that version made `uid === "hpow"` the discriminator. */
      if(!_ally && !_aura){
        const ab = BD.boardPow(b);
        { const q = askDiscCost(g, seat, ab, a) || askSoulCost(g, seat, ab, a) || askBoardCost(g, seat, ab, a) || askAbTarget(g, seat, ab, a); if(q) return q; }
        const bcost = effCost(ab, sd, PR.costCtx(g, seat));
        if(bcost > sd.res || chiShort(sd, ab) > 0)   /* v4.54 — see `chiShort` */
          return say({...g, pending: {kind: "pay", seat, card: ab, from: "board",
                                      need: bcost, target: null}},
            ab.name + " costs " + bcost + " and " + GM.sv(sd, "hold") + " " + sd.res
            + " — pitch, or cancel.");
        return commitPlay(g, ab, "board", seat, null, null);
      }
      const aa = _ally || _aura || {cost: 0};
      const route = _ally ? "ally" : _aura ? "aura" : "ally";
      const target = targetOf(g, seat, a.target);
      const _abc = boardAtkCost(g, seat, b.card, aa, route);   /* v4.86 */
      if(_abc > sd.res)
        return say({...g, pending: {kind: "pay", seat, card: b.card, from: route, need: _abc, target}},
          b.card.name + " costs " + _abc + " to attack and " + GM.sv(sd, "hold")
          + " " + sd.res + " — pitch, or cancel.");
      return commitPlay(g, b.card, route, seat, null, target);
    }
  }
  /* THE SAME ROUTE CONVERSION `legal` MAKES (v4.49) — a `gp`-prefixed uid
     names the piece's ABILITY, a bare one its swing, and a bare uid on a
     piece with no attack still means the ability. Two readers of one
     spelling is where the drift starts, so it is the same two lines. */
  const _abUid = typeof a.uid === "string" && /^gp/.test(a.uid);
  const piece = sd.gear[_abUid
    ? (sd.gear || []).findIndex(x => x && ("gp" + x.uid) === a.uid)
    : find(sd.gear, a.uid)];
  /* THE ABILITY ROUTE (v3.04). `execute` finds the piece back off the
     powCard's uid ("gp"+uid) for a destroy-cost, so no index is needed —
     the "hero" zone is not a list and nothing splices it. */
  /* THE SAME SPLIT, AND THE SAME ROUTE (v3.83) — see `legal`. */
  if(_abUid || !PR.isWeapon(piece)){
    const ab = piece.powCard;
    { const q = askDiscCost(g, seat, ab, a) || askSoulCost(g, seat, ab, a) || askBoardCost(g, seat, ab, a) || askAbTarget(g, seat, ab, a); if(q) return q; }
    const acost = effCost(ab, sd, PR.costCtx(g, seat));   /* v3.80 — see doActivate's hero branch */
    if(acost > sd.res || chiShort(sd, ab) > 0)   /* v4.54 — see `chiShort` */
      return say({...g, pending: {kind: "pay", seat, card: ab, from: "hero", need: acost, target: null}},
        ab.name + " costs " + acost + " and " + GM.sv(sd, "hold") + " " + sd.res + " — pitch, or cancel.");
    return commitPlay(g, ab, "hero", seat, null, null);
  }
  const wc = PR.weaponCost(piece.tx || "");
  /* THE SWING'S EFFECTIVE COST (v3.80). `build.js` folds the activation
     cost onto the gear entry's `.cost`, which is the field `effCost`
     reads and `execute` charges — so asking `wc.cost` here is asking a
     number nothing else uses the moment a tax or a discount applies. */
  const cost = effCost(piece, sd, PR.costCtx(g, seat));
  const target = targetOf(g, seat, a.target);
  if(cost > sd.res){
    return say({...g, pending: {kind: "pay", seat, card: piece, from: "weapon", need: cost, target}},
      piece.name + " costs " + cost + " to swing and " + GM.sv(sd, "hold") + " " + sd.res + " — pitch, or cancel.");
  }
  return commitPlay(g, piece, "weapon", seat, null, target);
}

/* AN ARCANE BARRIER'S PRICE IS PITCHED BY ITS PAYER (v7.33, J23). A soak answer whose barriers cost more than the
   seat's floating resources was paid inside `applyAnswer` by `autoPitch` — the engine chose the cards (the tester's
   Nullrune Gloves pitched Bare Fangs). At a seat a PERSON holds (`askPitch`, the page's flag for a person's seat; the AI,
   self-play and drills leave it off and keep the auto-pitch, so the ladder does not move) the answer waits on the
   ordinary payment instead: `pending: {kind: "pay", from: "prompt", prompt}`, the same pay sheet as a card's cost, its
   card the first barrier chosen. `payConfirm` pitches and applies the answer (now affordable, so nothing is
   auto-pitched); `payCancel` puts the sheet back. Null when the answer needs no pitch. */
/* AND ITS COUSIN, THE PAY SHEET (Alpha M6, the J23 row). "You may pay {r}: …" / "unless they pay {r}" counts the hand
   in its `avail` (pitching is on demand) and `applyAnswer` auto-pitched the difference too, so a person answering
   Pay had the engine choose their cards. Same rule, same payment: `pay` answered "pay" at an `askPitch` seat that
   cannot cover the cost from floating resources waits on the pay sheet, its card the source the sheet names. */
function soakOwed(g, seat){
  const pr = g.prompt, sd = at(g, seat);
  if(!pr || !sd || !sd.askPitch) return null;
  if(pr.tag === "pay"){
    const cost = pr.choice === "pay" ? (pr.cost || 0) : 0;
    if(cost <= (sd.res || 0)) return null;
    const zs = s => [...(s.gear || []), ...(s.board || []).map(b => b && b.card), ...(s.hand || []), ...(s.grave || []), s.arsenal];
    const src = [g.pend && g.pend.card, ...(g.chainCards || []).map(e => (e && e.card) || e), ...zs(at(g, seat)), ...zs(at(g, 1 - seat))]
      .find(c => c && c.name && c.name === pr.src) || {uid: "pay:" + (pr.src || "?"), name: pr.src || "the payment"};
    return say({...g, prompt: null, pending: {kind: "pay", seat, card: src, from: "prompt", need: cost, prompt: pr, target: null}},
      GM.sv(sd, "pitch") + " " + cost + "{r} for " + (pr.src || "the payment") + ".");
  }
  if(pr.tag !== "soak") return null;
  const chosen = (pr.sel || []).map(i => (pr.options || [])[i]).filter(Boolean);
  const cost = chosen.reduce((a, o) => a + (o.cost || 0), 0);
  if(cost <= (sd.res || 0)) return null;
  const first = chosen.find(o => (o.cost || 0) > 0) || chosen[0];
  const piece = [...(sd.gear || []), ...(sd.board || []).map(b => b && b.card)]
    .find(c => c && first && c.uid === first.uid) || {uid: "soak:" + (first ? first.uid : "?"), name: first ? first.name : "Arcane Barrier"};
  return say({...g, prompt: null, pending: {kind: "pay", seat, card: piece, from: "prompt", need: cost, prompt: pr, target: null}},
    GM.sv(sd, "pitch") + " for " + chosen.map(o => o.name).join(", ") + " — " + cost + "{r} to prevent the arcane.");
}

function doPaySel(g, a, seat){
  const sel = (at(g, seat).paySel || []);
  const next = sel.indexOf(a.uid) >= 0 ? sel.filter(u => u !== a.uid) : [...sel, a.uid];
  return put(g, seat, s => ({...s, paySel: next}));
}

function doPayCancel(g, seat){
  /* Nothing has been spent — the selection is abandoned, not refunded.
     Clearing paySel here is what stops the next payment inheriting it,
     which shipped in v2.18 because the field was written as a top-level
     game key and the side kept its old value. */
  let n = put(g, seat, s => ({...s, paySel: []}));
  /* AND THE DECLARATIONS GO WITH IT (v4.72). A split card's half and an X
     card's X are settled BEFORE the payment and ride on the state; left
     there after a cancel, the next play of that card skips its question
     and uses the old answer. Latent for the half (both split cards cost 0,
     so no payment ever opens for them) and REACHABLE for X, whose whole
     cost is 2X. Nothing has been spent, so nothing is kept. */
  const was = g.pending;
  n = {...n, pending: null};
  /* A SOAK'S PAYMENT CANCELLED PUTS ITS SHEET BACK (v7.33): the damage still waits on an answer. */
  if(was && was.from === "prompt" && was.prompt) return say({...n, prompt: was.prompt}, "Payment cancelled — choose again.");
  for(const k of HELD_DECL) delete n[k];
  return say(n, "Payment cancelled.");
}

/* PITCHING (P5d3): each selected card moves from the hand to the pitch zone and its pitch value is gained as
   resources. Driven in test/cr1d.test.js.
   CR 1.14.3 (verbatim): "To pitch a card as a player, the player moves the card from their hand to the pitch zone and
      gains assets. The pitch property of a card determines what type and how many assets a player gains when the card
      is pitched." */
function doPayConfirm(g, seat){
  const p = g.pending;
  const sd = at(g, seat);
  const sel = sd.paySel || [];
  const pitched = sel.map(u => sd.hand.find(c => c.uid === u)).filter(Boolean);
  const gained = pitched.reduce((t, c) => t + (c.pitch || 0), 0);

  let n = put(g, seat, s => ({...s,
    hand: s.hand.filter(c => sel.indexOf(c.uid) < 0),
    pitch: [...(s.pitch || []), ...pitched],
    res: (s.res || 0) + gained,
    paySel: []}));
  n = say(n, "Pitched " + pitched.map(c => c.name).join(" and ") + " for " + gained + ".");
  n = {...n, pending: null};
  /* A SOAK'S PRICE WAS THE PAYMENT (v7.33, `soakOwed`): the answer is applied now, affordable. */
  if(p.from === "prompt" && p.prompt) return withEffects(n, (fx, s2) => fx.applyAnswer(s2, p.prompt));
  /* A HAND ABILITY'S TAX WAS THE PAYMENT (v4.87): it goes back through the
     activation, which finds the resources raised and resolves. Never
     through `maybeCharge`, which would PLAY the card the ability is on. */
  if(p.from === "handAbility") return doActivate(n, {t: "activate", uid: p.card.uid, from: "hand"}, seat);
  /* A weapon swing never boosts (boost is printed on attack ACTIONS), but
     this asks rather than assuming — `boostable` reads the keyword, and a
     predicate that reads the card cannot be wrong about a card. */
  return maybeUsurp(n, p.card, p.from, seat, p.window, p.target);
}

/* THE CARD RESOLVES, AND ITS TEXT RESOLVES WITH IT (v2.77).

   This used to be the whole of "play a card" here: move it, charge it,
   file it, and its rules text did nothing. `effects.js`'s `execute` is
   the same body with the semantics attached, it is the ONE copy of them,
   and it has been the proven one since long before this file existed —
   solo play runs every card in the pool through it.

   So this delegates, and keeps only the three things `execute` cannot
   know because they are the caller's:

     the WINDOW      which speed this card is being played at, decided at
                     doPlay and carried through the payment so it cannot
                     move while the player pitches. It reaches exactly one
                     line inside execute (the action point) and can only
                     ever make it cheaper.
     the TARGET      CR 1.4.5. The trainer has no attack-targets at all.
     WHAT HAPPENS    execute declares the attack and STOPS (v2.73). Whether
     NEXT            that means a defend step or an action phase is this
                     file's, and that split is the door this merge walks
                     through.

   NOTE WHAT IS NO LONGER HERE. The zone move, the cost, the colour
   history, the action-point arithmetic, go again, arena placement and the
   graveyard filing were all restated here and are all gone — every one of
   them was a second answer to a question effects.js already answers, and
   a second answer is a second engine. The frostbite tax now lands on a
   weapon swing too, which this file's `weaponCost` read silently missed:
   `effCost` is the reader that knows about the tax, and it is the one
   execute uses. */
/* ---- BOOST (v2.84) ----------------------------------------------------
   Printed reminder text, off the card itself, because the database
   carries none for keywords and guessing one would break the golden rule
   at the keyword level:

     Boost (As an additional cost to play this, YOU MAY banish the top
     card of your deck. If it's a Mechanologist card, this gains go again.)

   Three things in that sentence do work, and all three are already true
   of `effects.js`, which is why nothing here resolves anything: it is an
   ADDITIONAL COST (so it is settled at play time, beside the resource
   cost), it is OPTIONAL ("you may"), and the go again rides on the
   banished card's TYPE rather than on the attack's.

   So the only thing missing at the table was the question. 19 pool cards
   print the keyword and every one of them is Dash's. */
const boostable = (card, sd) => !!card && PR.printedKw(card, "boost")
  && !!sd && (sd.deck || []).length > 0;

/* The answer rides to `execute` on the state, because that is the field
   effects.js reads (`n._doBoost`). IT IS STRIPPED AGAIN BELOW: the
   trainer sets it on every play path and so never noticed that nothing
   clears it, which is luck rather than design — a sticky `true` would
   boost the next attack that happened to print the keyword without ever
   asking. A reducer whose state carries a spent answer is one refactor
   away from that being live. */
function commitPlayBoosted(g, card, zone, seat, window, target, doBoost, addPaid){
  const out = commitPlay({...g, _doBoost: !!doBoost, _addPaid: !!addPaid},
                         card, zone, seat, window, target);
  if(out && (out._doBoost !== undefined || out._addPaid !== undefined
          || out._half !== undefined || out._fuseUid !== undefined
          || out._chargeUids !== undefined || out._x !== undefined
          || out._usurpUid !== undefined || out._banCostUid !== undefined)){
    const n = {...out}; delete n._doBoost; delete n._addPaid; delete n._half;
    delete n._fuseUid; delete n._chargeUids; delete n._x; delete n._usurpUid; delete n._banCostUid; return n;
  }
  return out;
}

/* FUSION — AN OPTIONAL REVEAL, AND THE COST IS INFORMATION (v4.27).

   Boost's exact shape, one cost over: a COST is settled at play time so
   it cannot be a queued prompt, `pending` holds the half-finished
   interaction, and the answer rides to `execute` on the state. What is
   different is that the answer is not yes/no — the printed line says
   reveal A card, and WHICH card is the decision, because the price is
   the information the opponent gets. The ruling recorded 2026-07-25 says
   exactly that: show the qualifying cards, they choose one, the opponent
   is shown it.

   ASKED ONLY WHEN THERE IS A REAL CHOICE — `parser.fusionOffer` returns
   null on a hand that cannot pay, and the play then goes straight
   through unfused, the same rule `buildPrompt` follows for an empty spec
   and the reason an empty deck never shows a boost sheet.

   IT SITS AHEAD OF THE OTHER TWO, and the ordering is stated rather than
   assumed (`doAddPay` says the same about boost): measured over the
   pool, no record prints Fusion alongside boost or an additional
   resource cost — Fusion is Iyslander's and Briar's, boost is Dash's —
   so the order cannot change an outcome today. */
/* CHARGE — "As an additional cost to play this, YOU MAY charge your
   hero's soul", and upstream's keyword definition spells the refusal out:
   "You may elect to not pay the additional cost of charge — however this
   would mean you did not charge."

   FUSION'S SHAPE ONE COST OVER, and more so. A COST is settled at play
   time so it cannot be a queued prompt (v3.34), `pending` holds the
   half-finished interaction, and the answer rides to `execute` on the
   state. What is different from boost is that the answer is not yes/no —
   a revealed card stays in the hand and a CHARGED one is gone to the
   soul, so WHICH card leaves is the whole decision.

   ASKED ONLY WHEN THERE IS A REAL CHOICE — `parser.chargeOffer` returns
   null on an empty hand and the play goes straight through uncharged,
   the same rule `buildPrompt` follows for an empty spec.

   IT SITS AHEAD OF THE OTHER THREE, and the ordering is stated rather
   than assumed (`maybeFuse` and `doAddPay` carry the same note):
   measured over the pool, NO record prints two additional costs of any
   kind — charge is Boltyn's, fusion is Iyslander's and Briar's, boost is
   Dash's — so the order cannot change an outcome today. */
/* ---- "ANY NUMBER OF TIMES" IS A REPEATED OFFER (v4.56) --------------
   V of the Vanguard prints "you may charge your soul ANY NUMBER OF TIMES",
   and `fx.chargeCost.multi` has read those words since charge was built
   with NOTHING consuming them — a field with no reader is a no-op wearing
   a name (v3.55), and the consequence was that the pool's one multi record
   was offered a single charge. Weaker than printed, which is the direction
   the one-sided fairness sweep is built not to look in.

   THE OFFER SHRINKS RATHER THAN THE HAND, because nothing has left it yet:
   a charge is settled in `execute`, three hundred lines after the last
   answer, so a re-offer that asked the hand alone would offer the same
   card again. What has been chosen rides on the PENDING as `picked` and
   `chargeOffer` excludes it — one reader of the cost, one answer.

   A DECLINE ENDS THE CHARGING, it does not skip one round. That is
   upstream's own wording — "you may elect to NOT pay the additional cost
   of charge" — and it is also the only reading under which the sheet
   terminates on a hand the player refuses to spend. */
/* USURP — WHICH RUNECHANT PAYS (v6.42). CR 8.3.49 (verbatim): "Usurp is a
   play-static ability that means 'As an additional cost to play this,
   destroy a Runechant if able. If you destroy a Runechant in this way, this
   gets +2 {p}.'" A Runechant of Lust or Sloth counts as one (CR 1.8.8, at
   `parser.isRunechant`), so with two DIFFERENT cards that could pay, which
   one is destroyed is the player's: Fusion's shape, with no decline ("if
   able"). Asked only then (`parser.usurpOffer`, one uid per different
   card): a board of plain Runechant tokens asks nothing, as before. The
   answer rides to `execute` on the state as `_usurpUid` (a `HELD_DECL`),
   which re-derives it. Asked first of the additional costs; no pool or
   staged record prints usurp beside charge, fusion, boost or a resource
   additional cost, so the order changes no outcome (stated, as
   `maybeCharge` states its own). */
function maybeUsurp(g, card, zone, seat, window, target){
  const offer = g._usurpUid === undefined ? PR.usurpOffer(card, at(g, seat)) : null;
  if(!offer) return maybeBanCost(g, card, zone, seat, window, target);
  return say({...g, pending: {kind: "usurp", seat, card, from: zone, window, target, uids: offer.uids}},
    card.name + " has usurp — " + at(g, seat).name + " chooses which Runechant to destroy.");
}
function doUsurp(g, a, seat){
  const p = g.pending;
  const uid = (p.uids || []).indexOf(a.uid) >= 0 ? a.uid : (p.uids || [])[0];
  return maybeBanCost({...g, pending: null, _usurpUid: uid}, p.card, p.from, seat, p.window, p.target);
}
/* AN OPTIONAL GRAVEYARD BANISH PAID AS AN ADDITIONAL COST (v6.43) — Looking
   for a Scrap (staged). A COST, so a pending settled before the card resolves
   (`addPay`'s shape, Staunch Response), asked off `PM.banCostChoice`, the one
   reader both boards ask: every different card that could pay, and "you may"
   makes one candidate a question too. The answer (a uid, or null for a
   decline) rides to `execute` as `_banCostUid` (a `HELD_DECL`), which
   re-derives it. Asked after usurp and before charge: no pool or staged card
   prints it beside another additional cost, so the order changes no outcome
   (stated, as `maybeUsurp` states its own). Only a card PLAYED pays it. */
function maybeBanCost(g, card, zone, seat, window, target){
  const uids = g._banCostUid === undefined && PR.isCardPlay(zone) ? PM.banCostChoice(card, at(g, seat)) : null;
  if(!uids) return maybeCharge(g, card, zone, seat, window, target);
  return say({...g, pending: {kind: "bancost", seat, card, from: zone, window, target, uids}},
    card.name + " has an additional cost — " + at(g, seat).name + " may banish a card from the graveyard.");
}
function doBanCost(g, a, seat){
  const p = g.pending;
  const uid = a.uid != null && (p.uids || []).indexOf(a.uid) >= 0 ? a.uid : null;
  return maybeCharge({...g, pending: null, _banCostUid: uid}, p.card, p.from, seat, p.window, p.target);
}
/* THE AI'S ANSWER, through a reader (sparring reads no card text). What a
   graveyard card is worth BANISHED, to its owner: a card that may be played
   from the banished zone is worth having there (+1), and a card that bills
   its owner from there (blood debt, CR 8.3.11) costs a life a turn (-1).
   The best candidate pays when it is worth at least nothing, since the paid
   rider is printed as a gain; otherwise it declines. Ties break on uid. */
function banCostWorth(g, seat, uid){
  const c = ((at(g, seat) || {}).grave || []).find(x => x && x.uid === uid);
  if(!c) return -99;
  return (PR.fxParse(c).fromBan ? 1 : 0) - (PR.printedKw(c, "blood debt") ? 1 : 0);
}
function banCostAnswer(g){
  const p = pendingOf(g);
  if(!p || p.kind !== "bancost") return null;
  const by = (x, y) => banCostWorth(g, p.seat, y) - banCostWorth(g, p.seat, x)
                    || (String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0);
  const best = [...(p.uids || [])].sort(by)[0];
  return best != null && banCostWorth(g, p.seat, best) >= 0 ? best : null;
}
/* THE AI'S ANSWER, through a reader (sparring reads no card text): what each
   candidate is worth destroyed, off `usurpWorth`, highest first, then uid. */
function usurpWorth(g, seat, uid, noUsurp){
  const b = ((at(g, seat) || {}).board || []).find(x => x && x.uid === uid);
  if(!b) return -99;
  const fx = PR.fxParse(b.card);
  const made = ops => (ops || []).filter(o => o[0] === "rune").reduce((t, o) => t + (+o[1] || 0), 0);
  /* what destroying it now pays (its usurp line and its destroy line), what
     it would have dealt on this attack had it stayed (its pop), and go again */
  const lost = ((fx.atkTrigger && fx.atkTrigger.ops) || []).filter(o => o[0] === "arcane").reduce((t, o) => t + (+o[1] || 0), 0);
  if(noUsurp) return made(fx.onDestroy) - lost;   /* a destroy cost (v6.66): no usurp line */
  const ga = (fx.onUsurp || []).some(o => o[0] === "ga") ? 1 : 0;
  return made(fx.onUsurp) + made(fx.onDestroy) + ga - lost;
}
function usurpAnswer(g){
  const p = pendingOf(g);
  if(!p || p.kind !== "usurp") return null;
  const by = (x, y) => usurpWorth(g, p.seat, y) - usurpWorth(g, p.seat, x)
                    || (String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0);
  return [...(p.uids || [])].sort(by)[0] || null;
}

function maybeCharge(g, card, zone, seat, window, target, picked){
  const got = picked || [];
  let offer = PR.chargeOffer(card, at(g, seat), card && card.uid, got);
  /* A LEAN COPY OF THE FOE'S CHARGE (M13 S2, the lean carry drill, boltyn v fai): a picked card this seat cannot
     see is one of the hand's placeholders, but its uid is not theirs (they are positional), so the re-offer would
     still count it. Each such pick takes one placeholder out of the offer: the owner's own copy asked its hand. */
  if(offer && g.lean && g.viewSeat != null && g.viewSeat !== seat){
    const hand = at(g, seat).hand || [], held = new Set(hand.map(c => c && String(c.uid)));
    let k = got.filter(u => !held.has(String(u))).length;
    const uids = offer.uids.filter(u => !(k > 0 && /^\?/.test(String(u)) && k--));
    offer = uids.length ? {...offer, uids} : null;
  }
  /* THE ANSWER RIDES OUT ON EVERY EXIT, including the one where the offer
     runs dry mid-charge (a hand emptied by charging it). Set only on the
     way past, so a play with no charge carries no field at all. */
  const nx = got.length ? {...g, _chargeUids: got} : g;
  if(!offer) return maybeFuse(nx, card, zone, seat, window, target);
  return say({...nx, pending: {kind: "charge", seat, card, from: zone, window, target,
                              uids: offer.uids, picked: got, multi: offer.multi}},
    /* THE POSSESSIVE IS `sp`'s, NEVER HAND-BUILT (v4.22, v4.48). Seat 0 is
       literally named "You" (v2.83), so a hardcoded "their" here read
       "You may put a card from hand into THEIR hero's soul" — the line
       naming one seat and agreeing with the other, on every one of the
       pool's 16 charge records. `sp` inflects the NAME rather than
       replacing it with "your", so a hero name keeps its apostrophe-s. */
    got.length
      ? card.name + " charges again — " + at(g, seat).name
        + " may put ANOTHER card from hand into " + GM.sp(at(g, seat)) + " soul ("
        + got.length + " so far)."
      : card.name + " has charge — " + at(g, seat).name
        + " may put a card from hand into " + GM.sp(at(g, seat)) + " soul.");
}

function doCharge(g, a, seat){
  const p = g.pending;
  const n = {...g, pending: null};
  /* A uid that is not on the offer DECLINES rather than throwing — this
     is a reducer fed by JSON off a wire (v2.48), and `execute`
     re-derives the answer anyway. `legal` refuses it first. */
  const uid = (a.uid != null && (p.uids || []).indexOf(a.uid) >= 0) ? a.uid : null;
  const got = uid == null ? (p.picked || []) : [...(p.picked || []), uid];
  /* ONLY A REAL PICK RE-OPENS IT. A decline with `multi` set must not ask
     again or the sheet never terminates — and `maybeCharge` is what
     re-opens it, so the offer, the exclusion and the message all come from
     the one body rather than being restated here. */
  if(uid != null && p.multi)
    return maybeCharge(n, p.card, p.from, seat, p.window, p.target, got);
  return maybeFuse(got.length ? {...n, _chargeUids: got} : n,
                   p.card, p.from, seat, p.window, p.target);
}

function maybeFuse(g, card, zone, seat, window, target){
  let offer = PR.fusionOffer(card, at(g, seat), card && card.uid);
  /* A VEILED OFFER (M13 S2, handoff 42): whether a hidden hand holds a card of the talent is its owner's secret, so
     the offer opens either way (an empty one is declined) and the other seat holds no list (view.js; `uids: null`
     on its lean copy, where the owner's answer is taken as sent: the owner's own state judged it). */
  const fc = card && PR.fxParse(card).fusionCost, veiled = !!fc && PR.handVeiled(at(g, seat), card.uid);
  if(!offer && veiled) offer = {types: fc.types, uids: []};
  if(!offer) return maybeAddPay(g, card, zone, seat, window, target);
  const blind = veiled && g.lean && g.viewSeat != null && g.viewSeat !== seat;
  return say({...g, pending: {kind: "fuse", seat, card, from: zone, window, target,
                              types: offer.types, uids: blind ? null : offer.uids, ...(veiled ? {veiled: true} : {})}},
    card.name + " has " + offer.types.join("/") + " fusion — " + at(g, seat).name
    + " may reveal " + (/^[aeiou]/i.test(offer.types[0] || "") ? "an " : "a ")
    + offer.types.join("/") + " card from hand.");
}

function doFuse(g, a, seat){
  const p = g.pending;
  const n = {...g, pending: null};
  /* A uid that is not on the offer DECLINES rather than throwing — this
     is a reducer fed by JSON off a wire (v2.48), and `execute`
     re-derives the answer anyway, so a bad packet costs a bonus and
     never a session. `legal` refuses it first. */
  const uid = (a.uid != null && (p.uids == null ? !!g.lean : p.uids.indexOf(a.uid) >= 0)) ? a.uid : null;
  return maybeAddPay(uid == null ? n : {...n, _fuseUid: uid},
                     p.card, p.from, seat, p.window, p.target);
}

/* AN OPTIONAL RESOURCE ADDITIONAL COST — Staunch Response (v3.34).

   Boost's exact shape and for the same reason: a COST is settled at play
   time, so it cannot be a queued prompt (those drain after the card has
   resolved). `pending` holds the half-finished interaction and the answer
   rides to `execute` on the state.

   Asked only when there is a real choice — enough floating to pay BOTH
   the printed cost and the addition. Otherwise it plays straight through
   unpaid, the same rule `buildPrompt` follows for an empty spec, and the
   rider simply does not fire. */
const addPayable = (g, card, sd, seat) => {
  const ap = PR.fxParse(card).addPay;
  /* THE GAME'S HALF OF THE COST ARRIVES FROM ONE READER (v3.96) — this
     used to price the card with `effCost(card, sd)` alone, which is a
     THIRD reading of a cost the other two sites already agree on. */
  return !!ap && !!sd && (sd.res || 0) >= effCost(card, sd, PR.costCtx(g, seat)) + ap.cost;
};

function maybeAddPay(g, card, zone, seat, window, target){
  if(!addPayable(g, card, at(g, seat), seat))
    return maybeBoost(g, card, zone, seat, window, target);
  const ap = PR.fxParse(card).addPay;
  return say({...g, pending: {kind: "addPay", seat, card, from: zone, window, target, cost: ap.cost}},
    card.name + " has an additional cost — " + at(g, seat).name
    + " may pay " + ap.cost + " more.");
}

/* The declaration rides to `execute` on the state, like boost's and the
   additional cost's — a split card is played as ONE card, so nothing about
   the zone, the uid, the pitch value or the graveyard changes. What the
   answer decides is which textbox resolves and what it costs. */
function doSplit(g, a, seat){
  const p = g.pending;
  const half = (a.half === "both" || a.half === 1) ? a.half : 0;
  const n = {...g, pending: null, _half: half};
  return doPlay(n, {t: "play", uid: p.card.uid, from: p.from, target: p.target, half}, seat);
}

/* X rides to `execute` on the state, like the split half — `effCost`
   reads it through `costCtx` and the token op reads it for the quantity. */
/* AN ACTIVATION'S DISCARD COST ASKS WHICH CARD (v4.85) — `xval`'s shape,
   on the activation route. Asked before the payment decision, because the
   cost is paid when the ability resolves and a queued sheet opens after
   that (v3.34). Only with a real choice (`discCostChoice`: two different
   cards that could pay), and only once: the answer rides on the STATE as
   `_discCostUid`, so re-entering `doActivate` finds it and goes on. */
function askDiscCost(g, seat, ab, a){
  if(g._discCostUid != null) return null;
  /* A VEILED HAND (M13 S2, the fusion offer's rule): which cards could pay is its owner's secret, so the question
     opens whenever the cost is a discard, one candidate included, and the other seat's lean copy holds no list
     (`uids: null`; the owner's own state judged the answer, the end-of-game replay checks it). */
  const veiled = PR.handVeiled(at(g, seat), ab && ab.uid);
  const uids = PM.discCostChoice(ab, at(g, seat), veiled);
  if(!uids) return null;
  const blind = veiled && g.lean && g.viewSeat != null && g.viewSeat !== seat;
  return say({...g, pending: {kind: "discost", seat, card: ab, act: {...a}, uids: blind ? null : uids, ...(veiled ? {veiled: true} : {})}},
    ab.name + " costs a discard — which " + (ab._discardSubject || "card") + "?");
}
/* AN ACTIVATION'S SOUL BANISH ASKS WHICH CARD (v5.59) — `askDiscCost`'s
   shape, one zone over, asked straight after it on the same three routes
   (hero, arena, equipment) and for the same reason: the cost is paid when
   the ability resolves and a queued sheet opens after that (v3.34). Only
   with a real choice (`soulCostChoice`), and only once per activation: the
   answers ride on the STATE as `_soulCostUids`, so re-entering `doActivate`
   finds them and goes on. `picked` is what a cost that banishes several
   cards has already been told; the question is asked again for the rest. */
function askSoulCost(g, seat, ab, a, picked){
  if(g._soulCostUids != null) return null;
  const uids = PM.soulCostChoice(ab, at(g, seat), picked);
  if(!uids) return null;
  return say({...g, pending: {kind: "soulcost", seat, card: ab, act: {...a}, uids, picked: picked || []}},
    String(ab.name).replace(/ — (?:ability|hero power)$/, "") + " costs a card from the soul — which one?");
}
function doSoulCost(g, a, seat){
  const p = g.pending;
  const picked = [...(p.picked || []), a.uid];
  const n0 = {...g, pending: null};
  const more = askSoulCost(n0, seat, p.card, p.act, picked);
  if(more) return more;
  const names = picked.map(u => ((at(g, seat).soul || []).find(x => x && x.uid === u) || {}).name || "that card");
  const n = say({...n0, _soulCostUids: picked},
    at(g, seat).name + " will banish " + names.join(" and ") + " from the soul to pay for "
    + String(p.card.name).replace(/ — (?:ability|hero power)$/, "") + ".");
  return doActivate(n, p.act, seat);
}
/* AN ACTIVATION'S DESTROY COST ASKS WHICH PERMANENT (v6.66) — `askSoulCost`'s
   shape, one zone over, asked straight after it on the same three routes.
   Runebleed Robe: "Destroy this and a Runechant you control". A Runechant of
   Lust or Sloth counts as one (CR 1.8.8, verbatim at `parser.boardCostOffer`),
   so with a token AND a special Runechant in the arena which one pays is the
   player's — the question usurp asks (v6.42) for a play. Only with a real
   choice (`boardCostOffer`: two DIFFERENT cards), and only once per
   activation: the answer rides on the STATE as `_destroyUid` (a `HELD_DECL`),
   so re-entering `doActivate` finds it and goes on; `execute` reads it. */
function askBoardCost(g, seat, ab, a){
  if(g._destroyUid !== undefined) return null;
  const offer = PR.boardCostOffer(ab, at(g, seat));
  if(!offer) return null;
  const name = offer.name;
  return say({...g, pending: {kind: "boardcost", seat, card: ab, act: {...a}, uids: offer.uids, name}},
    String(ab.name).replace(/ — (?:ability|hero power)$/, "") + " costs a " + name + " — which one?");
}
function doBoardCost(g, a, seat){
  const p = g.pending;
  const b = ((at(g, seat).board) || []).find(x => x && x.uid === a.uid);
  const n = say({...g, pending: null, _destroyUid: a.uid},
    at(g, seat).name + " will destroy " + (b ? b.card.name : "that permanent") + " to pay for "
    + String(p.card.name).replace(/ — (?:ability|hero power)$/, "") + ".");
  return doActivate(n, p.act, seat);
}
/* THE POLICY'S ANSWER (v6.66), through a reader: what each candidate is worth
   destroyed, off `usurpWorth` without the usurp line (an activation usurps
   nothing), highest first, then uid. */
function boardCostAnswer(g){
  const p = pendingOf(g);
  if(!p || p.kind !== "boardcost") return null;
  const by = (x, y) => usurpWorth(g, p.seat, y, true) - usurpWorth(g, p.seat, x, true)
                    || (String(x) < String(y) ? -1 : String(x) > String(y) ? 1 : 0);
  return [...(p.uids || [])].sort(by)[0] || null;
}
/* WHAT THE POLICY ANSWERS TO THAT QUESTION, as a uid (v5.59). `sparring.js`
   reads no card text, so the order lives here, where judge already answers
   the policy's other readers (`chargePitchWanted`, `chiNeed`).

   NOTHING A POOL CARD READS CHANGES WITH THE ANSWER: "put into your soul
   this turn" is an EVENT recorded when the card went in (v5.40), the soul
   counts by number, and a banished soul card is never played. So the order
   has only to be TOTAL and the same on every replay — lowest printed pitch
   first, the card worth least as a resource and the charge policy's own
   order (v3.80), then uid — which keeps the highest-pitched cards in the
   soul for the day a card reads its contents. */
function soulCostAnswer(g){
  const p = pendingOf(g);
  if(!p || p.kind !== "soulcost") return null;
  const soul = at(g, p.seat).soul || [];
  const c = (p.uids || []).map(u => soul.find(x => x && x.uid === u)).filter(Boolean)
    .sort((x, y) => (+x.pitch || 0) - (+y.pitch || 0)
                 || (String(x.uid) < String(y.uid) ? -1 : String(x.uid) > String(y.uid) ? 1 : 0))[0];
  return c ? c.uid : (p.uids || [])[0];
}
/* AN ACTIVATED ABILITY'S TARGET IS DECLARED WHEN IT IS ACTIVATED (v5.72).
   CR 1.4.5's moment, for an ability: before the cost is paid and before
   anyone may respond. Until v5.72 the pick the payload queues opened when
   the ability RESOLVED (`activation-choices-at-resolution`, now `activation-target-declared`), so since v4.66
   the other seat answered an Action-speed activation without knowing its
   target and the controller chose after seeing the answer.

   `askDiscCost`'s shape: asked before the payment decision, because the
   declaration fixes the price (an X cost is the target's cost), and only
   once per activation — the answer rides on the STATE as `_actTarget`
   ({uid, name}, and `_x` when the pick settles an X), so re-entering
   `doActivate` finds it and goes on, and `HELD_DECL` carries both onto the
   stack layer. The pool is the one the legality asked (`abPickBound`, X
   bound included), so no refused target can be offered. Exactly ONE
   candidate is not a question (v3.55): it is declared on the spot, and the
   feed says so. Only a printed TARGET declares (`abTargetSpec`); a pick
   that prints none is a choice and stays with the resolution. */
const abName = ab => String(ab.name).replace(/ — (?:ability|hero power)$/, "");
function abTargetPool(g, seat, ab){
  const sd = at(g, seat);
  const spec = PR.abPickBound(sd, ab, PR.costCtx(g, seat));
  return spec ? PM.promptPickPool(sd, spec) : [];
}
function declareAbTarget(g, seat, ab, card){
  const x = PR.abTargetSpec(ab).xOf === "cost" ? (card.cost || 0) : null;
  return say({...g, _actTarget: {uid: card.uid, name: card.name}, ...(x != null ? {_x: x} : {})},
    GM.sv(at(g, seat), "declare") + " " + card.name + " as the target of " + abName(ab)
    + (x != null ? " — X is " + x + "." : "."));
}
function askAbTarget(g, seat, ab, a){
  if(g._actTarget !== undefined) return null;
  if(!PR.abTargetSpec(ab)) return null;
  const pool = abTargetPool(g, seat, ab);
  if(pool.length === 1) return doActivate(declareAbTarget(g, seat, ab, pool[0]), a, seat);
  if(!pool.length) return doActivate({...g, _actTarget: null}, a, seat);   /* `legal` refused this; a wire state may not have */
  return say({...g, pending: {kind: "abtarget", seat, card: ab, act: {...a}, uids: pool.map(c => c.uid)}},
    GM.sv(at(g, seat), "activate") + " " + abName(ab) + " — choose its target.");
}
function doAbTarget(g, a, seat){
  const p = g.pending;
  const card = abTargetPool(g, seat, p.card).find(c => c.uid === a.uid);
  const n = {...g, pending: null};
  return doActivate(declareAbTarget(n, seat, p.card, card), p.act, seat);
}
/* WHAT THE POLICY DECLARES, as a uid (v5.72). Judge answers the policy's
   readers, so `sparring.js` reads no card text: the highest printed power,
   then the lowest uid — the order the pick sheet's `autoAnswer` used when
   this choice was made at the resolution, so the ladder measures the route
   and not a new judgement about which aura to take back. Total and
   deterministic. */
function abTargetAnswer(g){
  const p = pendingOf(g);
  if(!p || p.kind !== "abtarget") return null;
  const cs = abTargetPool(g, p.seat, p.card).filter(c => (p.uids || []).indexOf(c.uid) >= 0);
  let best = null;
  for(const c of cs)
    if(!best || (c.power || 0) > (best.power || 0)
             || ((c.power || 0) === (best.power || 0) && String(c.uid) < String(best.uid))) best = c;
  return best ? best.uid : (p.uids || [])[0];
}
function doDiscCost(g, a, seat){
  const p = g.pending;
  const c = (at(g, seat).hand || []).find(x => x && x.uid === a.uid);
  const n = say({...g, pending: null, _discCostUid: a.uid},
    at(g, seat).name + " will discard " + (c ? c.name : "that card") + " to pay for " + p.card.name + ".");
  return doActivate(n, p.act, seat);
}

function doXval(g, a, seat){
  const p = g.pending;
  const n = say({...g, pending: null, _x: a.x}, at(g, seat).name + " declares X = " + a.x + ".");
  /* The answer rides on the STATE (`_x`), never on the action — so a play
     arriving off a wire with an `x` of its own is still asked. */
  return doPlay(n, {t: "play", uid: p.card.uid, from: p.from, target: p.target}, seat);
}

function doAddPay(g, a, seat){
  /* CR 5.1.3b: "If the card has additional costs that are optional, the player must declare all additional
     costs that will be paid." CR 5.4.4a: "An additional-cost ability is optional if the COST of the ability
     uses the term "may" and must be declared when playing a card." Driven in test/cr5.test.js. */
  const p = g.pending;
  const n = {...g, pending: null};
  /* The boost question, if the card also asks one, comes after — two
     additional costs on one card would both be settled before `execute`.
     No pool card prints both; the ordering is stated rather than assumed. */
  if(!a.yes) return maybeBoost(n, p.card, p.from, seat, p.window, p.target);
  return commitPlayBoosted({...n, _addPaid: true}, p.card, p.from, seat, p.window, p.target,
    false, true);
}

/* Ask, or don't. Returns the pending when there is a real choice to make,
   and otherwise plays straight through — the same rule `buildPrompt`
   follows for an empty spec, and the reason an empty deck never shows a
   sheet that can only be answered one way. */
function maybeBoost(g, card, zone, seat, window, target){
  if(!boostable(card, at(g, seat)))
    return commitPlayBoosted(g, card, zone, seat, window, target, false);
  return say({...g, pending: {kind: "boost", seat, card, from: zone, window, target}},
    card.name + " has boost — " + at(g, seat).name
    + " may banish the top card of the deck as an additional cost.");
}

function doBoost(g, a, seat){
  const p = g.pending;
  const n = {...g, pending: null};
  return commitPlayBoosted(n, p.card, p.from, seat, p.window, p.target, !!a.yes);
}

/* ---- A CARD PLAYED AT ACTION SPEED RESTS ON THE STACK (v4.66) ----------
   CR 7.1.2 puts an attack on the stack as a layer before it becomes a
   chain link, and CR 4.2.2 resolves a layer only when both seats have
   passed on it — so at a real table the opponent always gets a window
   between a card being PLAYED and it RESOLVING. This board resolved every
   play on the spot, which the approximation ledger recorded as a
   distinction "no card in this pool asks about".

   MEASURED, THAT WAS FALSE. Over 210 driven games, 319 plays dealt damage
   inside the action that played them, and 12 of those landed on a seat
   holding an instant prevention it never had a window to play: Oasis
   Respite against Photon Splicing and Emeritus Scolding, Toe the Line
   against Arcane Twining, Oasis Respite against Viserai's Runechants and
   Briar's Path of Same Ends — whose go again is gated on that very damage.

   THE WHOLE `execute` IS DEFERRED, NOT SPLIT. It interleaves every cost
   with the resolution across two thousand lines of shared locals, and a
   play/resolve split through the middle of that is a rewrite with no
   drill able to say it changed nothing. So the play is HELD: its settled
   declarations (`HELD_DECL`) ride on the layer, a card from a zone leaves
   that zone for the stack, and the seat's floating resources are locked
   on the layer — which is what stops them being spent twice in the
   window. When both seats pass, `resolveHeld` puts it all back and calls
   this function again, which then runs `execute` exactly as before.

   WHEN NOBODY CAN RESPOND, IT RESOLVES AT ONCE, and that is not an
   approximation: a seat with no legal action can only pass, so the one
   outcome of the window is the one this produces. It is also what keeps
   the change invisible to every game in which neither seat holds an
   instant-speed answer. */
/* X STAYS DEFINED WITH ITS CARD (P5d3): a declared X rides on the card's layer (`decl._x`) while the card waits on
   the stack, and is spent when it resolves and the card leaves for the graveyard, where it is a new object (CR
   3.0.9). Driven in test/cr1d.test.js.
   CR 1.12.2b (verbatim): "If an object has a property with the value X, and the value of X is defined, it remains
      defined until the object ceases to exist." */
const HELD_DECL = ["_half", "_doBoost", "_addPaid", "_fuseUid", "_chargeUids", "_x", "_discCostUid", "_addDiscPaid", "_soulCostUids", "_actTarget", "_usurpUid", "_banCostUid", "_destroyUid"];
const HELD_LIFT = {hand: 1, arsenal: 1, grave: 1, banish: 1};
/* WHICH PLAYS WAIT: everything at ACTION speed. A card played in the
   action window, a weapon swing, an ally's or an aura's attack, and an
   activated ability printed `Action -`. An instant or a reaction resolves
   on the spot, and that IS a stated approximation — a response to a
   response — because the window those are played in stays open after
   them anyway (`P.reset` hands priority straight back). */
const heldSpeed = (card, zone, window) =>
  window === "action" ||
  (window == null && (zone === "weapon" || zone === "ally" || zone === "aura" ||
    ((zone === "hero" || zone === "board") && PR.abWindow(card) === "action")));

function holdPlay(g, card, zone, seat, window, target){
  /* CR 5.2.2a: "Announce the activated ability to be activated. The activated-layer is created in the stack
     zone under that player's control and becomes the topmost layer of the stack." A played card takes the
     same road (CR 5.1.2). Driven in test/cr5.test.js. */
  const sd = at(g, seat);
  const lifted = !!HELD_LIFT[zone];
  const decl = {};
  let n = {...g};
  /* CAPTURED, AND CLEARED HERE (v4.85). A PLAY reaches here through
     `commitPlayBoosted`, which strips these off whatever it returns; an
     ACTIVATION calls `commitPlay` directly and strips nothing, so a
     declaration it carries (`_discCostUid`) sat on the state while the
     ability waited, for any other resolution in the window to spend. The
     layer carries it now, so the state lets it go. */
  for(const k of HELD_DECL) if(n[k] !== undefined) decl[k] = n[k];
  for(const k of HELD_DECL) delete n[k];
  n = put(n, seat, s => {
    const o = {...s, res: 0};
    if(lifted){
      if(zone === "arsenal") o.arsenal = null;
      else o[zone] = (s[zone] || []).filter(c => !(c && c.uid === card.uid));
    }
    return o;
  });
  /* AN ADDITIONAL DISCARD IS PAID WHEN THE CARD IS PLAYED (v4.91), and a
     held play has been played. `execute` takes Savage Feast's random
     discard as it RESOLVES, so with the play waiting here its controller
     could answer their own card — Agile Windup discards itself for a token
     — empty the hand, and let it resolve with nothing left to take: the
     cost skipped and the card collected, through the window v4.66 opened.
     Found by an adversarial review of v4.91 (two of four reviewers,
     independently), after every drill and the ladder were green.

     So the cost is paid HERE, after the card has left the hand (it cannot
     be its own discard) and before anyone may respond, out of the one body
     `execute` uses (`payAddCost`, seeded). The discarded cards ride on the
     layer as a declaration, and `execute` hands them to the cost site's
     rider instead of paying again. They are deliberately NOT credited to
     `_discWay` — the rider reads the cards the cost took, and the one
     condition-loop reader of that trace has already run (effects.js says
     why, beside the read). This comment said the opposite until a second
     review of v4.91 found three comments disagreeing about one fact
     (v4.09: a comment is the most convincing source of a mechanism that
     does not exist). */
  if(lifted){
    const afx = card && card.name ? PR.fxParse(card) : null;
    if(afx && afx.addCost && afx.addCost.discard){
      const r = withEffects({...n, actor: seat}, (fx, s) => fx.payAddCost(s, card, afx));
      n = r.game;
      decl._addDiscPaid = r.discarded;
    }
  }
  const shown = String(card.name || "").replace(/ — (?:ability|hero power)$/, "");
  /* THE DECLARED TARGET IS ON THE LAYER'S FACE (v5.72): the other seat
     answers knowing what the ability is aimed at. */
  const aimed = decl._actTarget && decl._actTarget.name ? " → " + decl._actTarget.name : "";
  /* THE FROSTBITES THIS PLAY MEETS ARE THE ONES THERE NOW (v6.64). Frostbite: "Cards and abilities
     cost you an additional {r} to play or activate" and "When you play a card or activate an ability,
     destroy this." Both happen as the card is PLAYED, which is this moment; `execute` charges and
     shatters as the layer resolves (the hold is the approximation), so `resolveHeld` sets aside any
     Frostbite made while this waited (Iyslander's instant-speed Ice card answering it): it neither
     taxes a card that has already been paid for (a player cannot owe resources) nor is destroyed by
     it, and stays to tax the next card. */
  const frostAt = (sd.board || []).filter(PR.isFrostbite).map(b => b.uid);
  /* …AND SO IS EVERY OTHER PART OF ITS PRICE (v6.65). The cost is what the card cost WHEN IT WAS
     PLAYED. CR 5.1.6: "Calculate Asset-Costs : Fifth, all asset-costs of the proposed card are
     calculated." CR 5.1.7: "Pay Asset-Costs : Sixth, the player pays all asset-costs (if any)." Both
     before CR 5.1.10's "the card is now considered played"; `execute` reading it again at resolution
     let anything made in the window move a paid price. Driven: Rune Flash ("This costs {r} less to
     play for each Runechant you control") waiting with one Runechant, a second made at instant speed
     (Runic Disposition, Arcane Seeds), resolved a resource cheaper — a refund no invariant sees; a
     Runechant destroyed in the window (Runebleed Robe) charged it again. The price is read here, off
     the state the payment just covered, and `execute` charges exactly it (`_heldPrice`). */
  const price = PR.effCost(card, sd, PR.costCtx(g, seat));
  /* A LAYER (chapter 1, section 6; P5d). Every layer the table makes is this one: a card-layer (the card itself) or
     an activated-layer (the card whose ability was activated, or its "— ability" stand-in), owned and controlled by `seat`, the
     player who played or activated it. It exists only here on the stack; `resolveHeld` takes it off as it resolves.
     Triggered effects make no layer (`triggers-resolve-in-place` in tools/approx.js). Driven in
     test/cr1b.test.js.
     CR 1.6.1 (verbatim): "A layer is an object on the stack that is yet to be resolved. Card-layers,
     activated-layers, and triggered-layers are layers."
     CR 1.6.1a (verbatim): "The owner of a card-layer is the player who owns the card. The owner of an
     activated-layer is the player who activated the activated ability. The owner of a triggered-layer is the player
     who controlled the source of the triggered effect when the triggered-layer was created, or player who owned the
     source if there was no controller."
     CR 1.6.1b (verbatim): "The controller of a layer is the player that put it on the stack."
     CR 1.6.2 (verbatim): "There are 3 categories of layers: card-, activated-, and triggered-layers."
     CR 1.6.2a (verbatim): "A card-layer is a layer represented by a card on the stack."
     CR 1.6.2b (verbatim): "An activated-layer is a layer created by an activated ability. An activated-layer is
     created on the stack, and then can only exist on the stack."
     CR 1.7.1b (verbatim): "The controller of an activated-layer is the player who activated its source. The
     controller of a triggered-layer is the player who controlled its source when it triggered - if the source has no
     controller, the controller of the triggered-layer is player who owns the source." */
  const layer = {k: "play", label: shown + aimed + " (on the stack)", seat, card, zone, window,
                 target: target || null, decl, res: sd.res || 0, lifted, frostAt, price};
  /* A LAYER GOES ON TOP (P5f3): the stack is an ordered list, the new layer appended after the N already there.
     CR 3.15.3 (verbatim): "The stack contains an ordered collection of layers."
     CR 3.15.4 (verbatim): "When a layer is added onto the stack, it becomes layer N+1 where N is the number of
        existing layers on the stack." */
  n = {...n, stack: [...(n.stack || []), layer],
           featured: {card, chip: "ON THE STACK"}};
  /* THE PLAYER WHO PLAYED IT HOLDS PRIORITY AGAIN (P5d2): the card is on the stack and its player regains priority.
     Driven in test/cr1c.test.js.
     CR 1.11.5 (verbatim): "If the active player plays a card or activates an ability, they regain priority after the
        card has been played or the ability has been activated. If the active player passes, they lose priority until
        they receive it again from a rule. No player has priority while playing a card, activating an ability,
        resolving a layer, during a game process, and/or during game state actions." */
  n = P.give(n, seat);
  /* UNDER THE LEAN PROTOCOL (M13 S2b, HIDDEN-HANDS.md §8 item 1) the window ALWAYS opens: "can the foe
     respond" reads the foe's hidden hand, which a lean seat does not hold. Each seat answers for itself
     (`canRespond` on its own side, which it holds whole) and sends its own pass, so both seats' reducers
     take the same step from public facts. The full-state referee keeps the auto-resolve. */
  if(!n.lean && !someoneCanRespond(n)) return resolveHeld(n);
  return say(n, shown + " is on the stack — either seat may answer at instant speed before it resolves.");
}

/* CAN EITHER SEAT DO ANYTHING BUT PASS? Asked of `legal` itself, so the
   window opens exactly when a legal answer exists and never on a guess.
   Each seat is asked as though it held priority, because the question is
   whether its turn in the window could be anything but a pass. */
function someoneCanRespond(g){
  return canRespond(g, 0) || canRespond(g, 1);
}
/* ONE SEAT'S HALF of the question, asked of its own side only: the lean client's auto-pass (S2b). */
function canRespond(g, s){
  const h = {...g, priority: s, passed: [false, false]};
  const sd = at(h, s);
  const cands = [];
  for(const z of ["hand", "grave", "banish"])
    for(const c of (sd[z] || [])) if(c && c.uid != null) cands.push({t: "play", uid: c.uid, from: z});
  if(sd.arsenal) cands.push({t: "play", uid: sd.arsenal.uid, from: "arsenal"});
  for(const x of (sd.gear || [])) if(x){
    cands.push({t: "activate", uid: x.uid});
    if(x.pow) cands.push({t: "activate", uid: "gp" + x.uid});
  }
  for(const b of (sd.board || [])) if(b && b.uid != null){
    cands.push({t: "activate", uid: b.uid});
    if(b.kind === "ally" && PR.allyAttack(b.card) && BD.boardPow(b)) cands.push({t: "activate", uid: "bp" + b.uid});   /* J47 */
  }
  cands.push({t: "activate", from: "hero", uid: "hpow"});
  for(const c of (sd.hand || [])) if(c && c.uid != null) cands.push({t: "activate", from: "hand", uid: c.uid});
  for(const a of cands){
    let why;
    try { why = legal(h, a, s); } catch(e){ why = "threw"; }
    if(why == null) return true;
  }
  return false;
}

/* THE HELD PLAY RESOLVES: the card goes back where `execute` expects to
   splice it from, the locked resources come back to pay for it, and the
   declarations ride in on the state exactly as they did when it was
   played. `_resolvingHeld` stops `commitPlay` holding it a second time. */
/* CR 7.1.1, 7.1.3: an attack held here is the Layer Step (the attack unresolved as a layer, no attack queued); when
   the stack empties the held attack resolves into the Attack Step (`P.declareAttack`). */
/* A RESOLUTION ABILITY WORKS AS ITS LAYER RESOLVES (P5d): `commitPlay` below runs the card's ops now, never while
   it waits (test/cr1b.test.js).
   CR 1.7.4c (verbatim): "A resolution ability is functional when its source object resolves as a layer on the
   stack, otherwise, it is non-functional." */
function resolveHeld(g){
  const L = g.stack[g.stack.length - 1];
  let n = {...g, stack: g.stack.slice(0, -1)};
  let parked = null;
  n = put(n, L.seat, s => {
    const o = {...s, res: (s.res || 0) + (L.res || 0)};
    if(L.lifted){
      if(L.zone === "arsenal"){ parked = s.arsenal || null; o.arsenal = L.card; }
      else o[L.zone] = [...(s[L.zone] || []), L.card];
    }
    return o;
  });
  /* Frostbites made while the play waited sit out its resolution (see `holdPlay`). */
  let lateFrost = [];
  if(L.frostAt) n = put(n, L.seat, s => {
    lateFrost = (s.board || []).filter(b => PR.isFrostbite(b) && L.frostAt.indexOf(b.uid) < 0);
    return lateFrost.length ? {...s, board: (s.board || []).filter(b => lateFrost.indexOf(b) < 0)} : s;
  });
  n = {...n, ...L.decl, _resolvingHeld: true};
  if(L.price != null && L.card && L.card.uid != null) n._heldPrice = {uid: L.card.uid, cost: L.price};
  let out = commitPlay(n, L.card, L.zone, L.seat, L.window, L.target);
  if(lateFrost.length) out = put(out, L.seat, s => ({...s, board: [...(s.board || []), ...lateFrost]}));
  out = {...out};
  delete out._resolvingHeld;
  delete out._heldPrice;
  for(const k of HELD_DECL) delete out[k];
  /* A CARD PUT INTO THE ARSENAL WHILE THIS WAITED is put back. Only an
     instant-speed answer could have done that, and `execute` empties the
     arsenal when a card is played from it — so without this the answer's
     card would silently leave the game. */
  if(parked && !at(out, L.seat).arsenal) out = put(out, L.seat, s => ({...s, arsenal: parked}));
  return out;
}

function commitPlay(g, card, zone, seat, window, target){
  /* SPECTRA'S TRIGGER (CR 8.3.14b) fires when the attack BECOMES THE TARGET's attacker,
     which is when the attack is put on the stack: here, before the hold. `spectraStrike`
     is the one body (a no-op when the held play re-enters and the permanent is gone).
     Only an attack has an attack-target: a non-attack's `target` is never read. */
  if(target && target.kind === "spectra"
     && (isAttack(card) || zone === "weapon" || zone === "ally" || zone === "aura"))
    g = withEffects({...g, actor: seat}, (fx, s) => fx.spectraStrike(s, target.side, target.uid, card.name));
  if(!g._resolvingHeld && heldSpeed(card, zone, window))
    return holdPlay(g, card, zone, seat, window, target);
  /* A WEAPON SWING IS AN ATTACK even though a weapon's printed type line
     says Weapon, not Attack. The trainer says the same thing as
     `isAttack(card) || from==="weapon"`. */
  const fromWeapon = zone === "weapon";
  const sd = at(g, seat);
  /* execute takes an INDEX, because that is how a zone is spliced. The
     arsenal holds one card and is emptied by name rather than by index. */
  const idx = zone === "arsenal" ? 0 : find(sd[zone] || [], card.uid);

  /* THE ACTOR IS SET BEFORE THE CARD RUNS, not after. Every `act`/`foe`
     inside effects.js reads it, and a hardcoded seat in a rules call is
     the bug class v2.25 named (popRunechants popped seat 0's runechants
     whoever was swinging). */
  /* THE TARGET RIDES INTO `execute` TOO (v3.46). It was already known
     here and applied AFTER the fact in `declareAttack`; a trigger that
     asks "am I attacking a hero" has to be told before it fires, at
     declaration. `heroHit` answers the other question, later. */
  /* THE WALL IS THE CALLER'S ANSWER (v3.89). A played attack reaction
     resolves through `effects.attackRx`, which asks how many cards from
     hand met the attack (reprise) and which cards are defending (Shred) —
     and neither is knowable inside a body both boards call. Handing it
     nothing is what left reprise dead at this board. */
  const _wall = declaredWall(g, P.other(seat));
  let n = withEffects({...g, actor: seat},
    (fx, s) => fx.execute(s, card, zone, idx,
      {window, target, handBlockers: _wall.handBlockers, defenders: _wall.defenders}));

  /* AN ABILITY'S DECLARED TARGET (and the X it settled) IS SPENT BY ITS
     RESOLUTION (v5.72) — an instant-speed activation never rides a layer, so
     nothing else would clear it. A card play's `_x` is stripped by
     `commitPlayBoosted`; an activation's is stripped here. */
  if(zone === "hero" || zone === "board"){ delete n._actTarget; delete n._x; delete n._destroyUid; }
  /* J35: an "any target" clause's declared ally is spent by this resolution, whether or not a clause took it */
  delete n._arcTgt; delete n._dmgWayAlly;
  if(n._declared){
    const d = n._declared; delete n._declared;
    return declareAttack(n, card, seat, zone, target, d);
  }

  /* THE DEFENCE REACTION'S PRINTED NUMBER (v3.25). Its TEXT already ran —
     `execute` is the one copy of the semantics and it resolved the card.
     What never happened is the half that makes it a DEFENCE: the number
     on the card reaching the wall.

     Recorded here rather than inside `execute`, because "is this card
     defending" is a question about the combat this file owns: the trainer
     answers it from its own `mode`/`bphase`, and effects.js is phase-free
     on purpose. `defendValue` supplies the number so a conditional buff
     lands the same way it does for a declared defender.

     Only for the DEFENDER, and only against a live attack — a defence
     reaction its own controller somehow played on their own swing defends
     nothing (CR 8.1.3a: the player must control a hero as an
     attack-target). */
  /* CR 5.3.6b: "A card-layer with the type defense reaction becomes a defending card active chain link."
     Driven in test/cr5.test.js. */
  if(PR.isDR(card) && n.pend){
    const atkSeat = n.pend.by != null ? n.pend.by : n.turnPlayer;
    if(seat !== atkSeat){
      const dsd = at(n, seat);
      const dv = E.defendValue(dsd, card,
        {weaponAttack: n.pend.from === "weapon", atkCard: n.pend.card, turn: n.turn,
         /* the zone it was PLAYED from — Springboard Somersault */
         fromArsenal: zone === "arsenal",
         /* and whether the optional additional cost was paid — Staunch
            Response. `_addPaid` is stripped from the state on the way out
            of `commitPlayBoosted`, so this is the only moment it can be
            read (v3.34). */
         addPaid: g._addPaid === true});
      if(dv > 0){
        n = put(n, seat, s => ({...s,
          blockRx: [...(s.blockRx || []), {label: card.name + " " + dv, def: dv, from: zone}]}));
        /* THE CARD'S WHOLE VALUE, NOT A BONUS (v5.28, QUEUE N11): "+3
           defence" read as an increase over something when 3 is what the
           card blocks for. Name the printed number only when it moved. */
        const pd = card.def || 0;
        n = say(n, card.name + " joins the wall at instant speed — it defends for " + dv +
                   (dv !== pd ? " (printed " + pd + ")" : "") + ".");
      }
    }
  }

  /* SOMETHING HAPPENED, SO NOBODY HAS PASSED IN SUCCESSION ANY MORE.
     Every step-end rule in the CR is worded "when the stack is empty and
     all players pass IN SUCCESSION" (CR 7.3.4, 7.4.3, 7.5.4, 7.6.4,
     4.3.4), and a card resolving in between breaks that succession. The
     turn-player then gains priority, which is what CR 4.2.2 / 7.7.4
     describe for a resolved layer.

     Without it the pass record survived the play, and the shape that
     produced is not subtle: the attacker passes in the reaction step, the
     defender answers with a defence reaction, and one further pass from
     the defender ends the step — so the attacker never gets a window to
     respond to the card that was just played at them.

     `reset` is a no-op in a closed phase (`give` refuses priority there),
     so it cannot hand out a window the phase does not have.

     CR 5.3.6: "Fifth, if a rule or effect would cause the layer to leave the stack, it does so." CR 5.3.6a:
     "A card-layer that becomes a permanent is moved to the arena." CR 5.3.7: "Sixth and finally, if the
     layer is still on the stack, it is cleared, then the turn-player gains priority." Driven in
     test/cr5.test.js.

     WHERE THE CARD WENT IS ALREADY DECIDED. `execute` placed a permanent
     in the arena off `fx.perm`, filed a spent card to the graveyard
     through the same turn-stamping `gy` every other path uses, and banished
     one played from the graveyard. Restating any of that here is a second
     answer to a question the card semantics already answered. */
  return P.reset(n);
}

function declareAttack(g, card, seat, fromZone, target, declared){
  const fromWeapon = fromZone === "weapon";
  /* AN ACTIVATION ROUTE LEAVES ITS CARD WHERE IT IS (v3.50). A weapon
     stays equipped and an ALLY stays in the arena — v3.44 says so in as
     many words — so neither is "in" the combat chain as an object. The
     rule below was written for weapons and v3.44 added a second route
     without giving it the sibling guard, which is v3.43's lesson exactly:
     a guard belongs to the SHAPE, not to the version that wrote it.

     Driven, an attacking ally was on the board AND in `chainCards` —
     `CARD-IN-TWO-ZONES`, the census's loudest error. It was invisible
     until v3.50 gave the sparring policy an arena branch, because until
     then nothing in a self-play game ever attacked with an ally. */
  /* AND A THIRD ROUTE AT v3.84 — an AURA granted an attack by Cosmo. It
     stays in the arena exactly as an ally does and a weapon does, so the
     guard needs its third sibling. Measured before it had one: 3182
     `CARD-IN-TWO-ZONES` violations in 210 self-play games, the board and
     the chain both holding the same Waning Vengeance.

     v3.43's rule, third outing: A GUARD BELONGS TO THE SHAPE, NOT TO THE
     VERSION THAT WROTE IT. This line was written for weapons, v3.44 added
     the ally and had to be told, and v3.84 added the aura and had to be
     told again. The shape is "an ACTIVATION route leaves its card where
     it is" — every new source of attacks belongs here the day it is
     built. */
  /* CR 1.4.3 (verbatim): "An attack-proxy is a non-card object with the attack ability that represents the attack of
     another object (attack-source)." CR 1.4.3b: the source is what the proxy represents; CR 1.2.4: a card is the
     source of its abilities (the activated-layer, CR 1.2.2g, holds the weapon as `card`). The link (`pend.card`) names
     the source and carries its power (CR 1.4.3a); a pump to the attack lands on `pend`, never on the source (CR 1.4.3e),
     and a counter on the source reaches the attack (CR 1.4.3d, `effects.linkPumps`). test/cr1.test.js drives it.
     CR 7.2.2b (verbatim): "If the attack is an attack-proxy, the attack and its attack-source move onto the combat
     chain as the chain link. The attack-proxy is the active-attack and the attack-source becomes attacking." A weapon,
     ally or aura swing is a proxy: its source stays where both boards hold it, never on `chainCards`. */
  /* ATTACK, THE KEYWORD (P5g2): a weapon's or an ally's printed attack is an attack-proxy; it needs a legal target
     (`targetSpec`), opens the chain, and joins it as a link with its source still in the arena.
     CR 8.3.1 (verbatim): "Attack is a static ability. A layer with the attack ability is an attack-proxy."
     CR 8.3.1a (verbatim): "When an attack-proxy resolves on the stack, it and its source move onto the combat chain
     as a chain link."
     CR 8.3.1b (verbatim): "If attack-proxy is added to the stack, the combat chain opens (if it is closed) and the
     Layer Step of combat begins."
     CR 8.3.1c (verbatim): "To add an attack-proxy onto the stack, a legal attackable target must be declared as the
     target of the attack." */
  const inPlay = fromWeapon || fromZone === "ally" || fromZone === "aura";
  const tgt = target || {kind: "hero", side: P.other(seat), uid: null};
  /* THE SPECTRA PERMANENT IS GONE, AND WITH IT THE ONLY ATTACK-TARGET (v6.47). CR 7.2.2c:
     "...(C) the attack does not have any legal attack-targets [1.4.5], instead the attack
     is cleared from the queue. If there is another attack in the queue, the Attack Step
     begins again with that attack, otherwise the Close Step begins." This engine queues
     one attack, so the combat chain closes (CR 8.3.14b: "If there are not other legal
     attack-targets, the combat chain closes"). The card never became a chain link: no
     defend step, no damage, no go again (the action point stays spent). A played card is
     filed where a spent attack goes (`closeChain` → `fileAttack`); an activated source
     stays where it is. Earlier links close with the chain, and the action phase continues
     (CR 7.7.7). */
  /* CR 7.7.2b, 7.7.2d: no legal attack-target and no attack in the queue, so the Close Step begins; an effect that
     closes the chain begins it as a game state action. */
  if(tgt.kind === "spectra"){
    const inArena = fromWeapon || fromZone === "ally" || fromZone === "aura";
    let c = say({...g, pend: null, stack: [], featured: null,
                 chainCards: inArena ? (g.chainCards || []) : [...(g.chainCards || []), {by: seat, card, from: fromZone}]},
      card.name + " has no attack-target left — the attack is cleared and the combat chain closes.");
    /* THE ACTION POINT: this engine charges an attack's point when its link resolves
       (`effects.linkPayload`, "go again — kept" or spent), and a cleared attack never
       resolves a link, so it is spent here, as the phantasm pop spends it. */
    c = put(c, seat, s => ({...s, ap: Math.max(0, (s.ap || 0) - 1)}));
    c = closeChain(c);
    return openPrompt(settle(P.breakChain({...c, step: "close"})));
  }
  /* THE TOTAL COMES FROM THE CARD, NOT FROM ITS PRINTED POWER (v2.77).
     `execute` has already applied every pump the card and the board
     printed — the hero's own clause, a queued "+N to your next attack", a
     qualified buff that matched, a boost. Reading `card.power` here would
     throw all of that away and strike for the printed number, which is
     the same shape as a card being read correctly and then CHARGED
     wrongly: invisible to coverage, invisible to fairness, and it makes
     every buff in the game do nothing. */
  const link = g.pend || {};
  const total = declared ? declared.total : (card.power || 0);
  const ga = link.ga != null ? link.ga : fxParse(card).ga;
  let n = {...g,
    /* NO CHAIN ENTRY HERE (v2.77). `linkPayload` pushes it when the link
       RESOLVES, in the one copy both boards share — pushing a placeholder
       here and patching its damage in at the strike was a second copy of
       the entry's shape with nothing keeping the two honest. The attack in
       flight is `pend` plus `featured`, which is what the board renders. */
    /* MERGE, NEVER REPLACE. `execute` built this link: its ops, its
       on-hit clauses, its late conditions, which zone it was declared
       from. What this file adds is the three things the card cannot know
       — who swung it, what it is called in a log line, and CR 1.4.5's
       attack-target. Overwriting the object would silently delete the
       card's entire payload and leave a number. */
    pend: {...link, name: card.name, card, by: seat, total, ga, target: tgt},
    /* execute leaves an `{k:"atk"}` label layer behind for the trainer's
       stack pane. Here the attack is on the CHAIN, and a layer sitting on
       the stack would tell priority.js a reaction is waiting to resolve. */
    stack: [],
    /* CR 7.0.2 (verbatim): "The combat chain is a zone that is open during combat and closed otherwise. It comprises
       chain links when it is open, and is empty when it is closed." CR 7.0.3, 7.0.3a, 7.0.3b, 7.0.4, 7.2.1, 7.2.2a: the
       attack-card moves onto the chain as link N+1 (the chip below counts `chain`, the N links already resolved), it is
       the active-attack (`pend`) and becomes attacking, and it stays the active chain link until it resolves or the
       chain closes. CR 7.0.3f: "Cards on a chain link are considered to be on the combat chain", in no side zone. */
    /* THE COMBAT CHAIN IS A ZONE, and `chainCards` is it — for the cards
       that are genuinely in no other one.

       A card mid-chain is in no side zone at all, which `invariants.js`
       cannot see: it catches a card in TWO zones, and a card in NONE just
       falls out of the census. But `execute` files an attack played from
       hand or arsenal to the graveyard AT DECLARATION, which is the model
       the whole `_gy` family is built on — so filing it here as well
       would put one card in two zones, which is the census's loudest
       error and would be OUR bug rather than a caught one.

       Equipment is NOT filed here: a weapon stays equipped and is spent,
       so it never leaves the gear zone. `from` rides along because WHERE
       the card goes at the close step depends on where it came from, and
       `effects.fileAttack` is the one thing that knows. */
    chainCards: inPlay ? (g.chainCards || [])
                       : [...(g.chainCards || []), {by: seat, card, from: fromZone}],
    featured: {card, chip: "LINK " + ((g.chain || []).length + 1)}};
  n = P.declareAttack(n, seat);
  /* THE VERB AGREES WITH THE SEAT (v4.15). Seat 0 is literally named "You"
     (v2.83), so this read "You SWINGS Plasma Barrel Shot for 3" — and
     `game.sv` has existed since v4.15 for exactly this, taking the SIDE
     rather than the name so a caller cannot read one seat's name and agree
     with the other's. The BASE form is the argument, because third person
     is derivable from it and the reverse is not. */
  /* ONE DECLARATION LINE (v5.34). `execute` has already printed it —
     "<seat> plays/swings/sends/turns <card> — N power on the chain",
     with the printed power and go again beside it — and `total` here IS
     that line's number (`_declared.total`). A second "attacks with X for
     N" printed every attack twice at the table (QUEUE v3 S5). */
  if(declared && declared.declNote && declared.declNote.trim()) n = say(n, declared.declNote.trim());
  /* A SHEET QUEUED BY THE DECLARATION IS ASKED AT THE DECLARATION (v4.80).
     CR 7.2 puts a "when this attacks" trigger on the stack above the attack,
     so it resolves in the attack step, before anyone declares a defender.
     `execute`'s attack branch returns before its own `openPrompt` (it stops
     at `_declared`, v2.73), and nothing here drained the queue either, so
     every such sheet waited for `strike` and was answered AFTER the damage
     it could change: Jack Be Quick's printed +1{p} landed on a link that
     had already dealt its damage, its go again leaked onto the NEXT card
     (v3.93's leak), and Pick Up the Point's dagger arrived too late to be
     jabbed on this link, which is the reason v4.78 moved it. v4.78's drill
     drained the queue by hand, so it proved the consumer and not the step.

     `settle` first, so the sheet opens on a canonical state; while it is
     live `legal` freezes both seats except its answer, and `applyAnswer`
     drains the rest of the queue behind it. */
  /* DEAD-BUT-RUNNING (DBR, v8.58): a conditional "when this attacks" payload (Art of the Dragon: Fire's "if it is
     Draconic, deal 2 damage to any target") is run by `execute`'s condition loop, which leaves the life check to its
     caller, and this caller never asked: a hero at 0 was asked to block the very link that killed it (Gemini r4/r5;
     fai v arakni seed 4, T19). The game ends HERE, before the attack step gives anyone priority.
     CR 4.5.3a (verbatim, rules.fabtcg.com): "A player loses the game if their hero's life total is reduced to zero or
        they do not control a hero." */
  n = winCheck(n);
  if(n.over) return n;
  return openPrompt(settle(n));
}

/* ---- defenders (CR 7.3.2) ---------------------------------------------
   Free and simultaneous, and a toggle rather than a commit: a seat may
   change its mind until the step ends, which it does when both pass. */
function doDefend(g, a, seat){
  const sd = at(g, seat);
  const isGear = find(sd.gear, a.uid) >= 0;
  const key = isGear ? "blockG" : "blockH";
  const cur = sd[key] || [];
  const on = cur.indexOf(a.uid) < 0;
  const name = (isGear ? sd.gear.find(x => x.uid === a.uid) : sd.hand.find(x => x.uid === a.uid)).name;
  let n = put(g, seat, s => ({...s,
    [key]: on ? [...cur, a.uid] : cur.filter(u => u !== a.uid)}));
  n = say(n, at(n, seat).name + (on ? " declares " : " withdraws ") + name + ".");
  /* The wall just changed, so an earlier pass no longer stands (CR 7.3.4
     — "all players pass IN SUCCESSION"). In the CR the declaration
     happens at the start of the step and the priority window opens after
     it (CR 7.3.2 then 7.3.3); here it is a toggle the defender may work
     at, so the window is reopened each time the set of defenders moves.
     Otherwise a turn-player who passed early never sees the final block
     they are about to be measured against. */
  return P.reset(n);
}

/* ---- the arsenal step (CR 4.4.3b) -------------------------------------
   An END-PHASE step, not an action. The trainer mapped it to the action
   phase with the player holding priority, which CR 4.4.1 forbids — and
   which PRIORITY-IN-CLOSED-PHASE could never catch, because a guard
   cannot fire against a derivation that disagrees with it. */
function doArsenal(g, a, seat){
  let n = g;
  if(a.heave){
    const h = E.heave(n, seat, a.uid);
    n = h.game;
    for(const m of h.msgs) n = say(n, m);
    /* HEAVE IS THE THIRD SITE THAT PUTS A CARD FACE UP (v4.05), and until
       now it was the only one that fired no trigger — v3.71 measured that
       and recorded it rather than half-moving the reader. `heave` is
       module-level so it cannot reach `faceUpArsenal` itself; the call
       site holds an effects context and makes it, exactly as
       `applyAnswer` does for a pick.

       THE ZONE IS `"hand"`, because that is where heave takes the card
       from — its printed reminder text says so, and a default of `"deck"`
       would fire Back Alley Breakline's from-the-deck trigger off it
       (v3.72's rule: the source zone is the caller's answer).

       LATENT, AND MEASURED: Thunder Quake is the pool's only heave card
       and it is a Guardian/Brute action, so no deck holds it beside an
       arrow. A printed distinction is read whether or not anything
       reaches it today (v3.73). */
    n = withEffects({...n, actor: seat},
      (fx, s2) => fx.faceUpArsenal(s2, [], "Heave", "hand", true));
    if(h.ops.length)
      n = withEffects({...n, actor: seat}, (fx, s2) => fx.runOps(s2, h.ops, "Heave"));
    return endPhaseAfterArsenal({...n, arsenalFor: null}, seat);
  }
  const uid = arsUid(n, a, seat);   /* S2f: a sealed step names the hand SLOT */
  if(uid != null){
    const c = at(n, seat).hand.find(x => x.uid === uid);
    n = put(n, seat, s => ({...s, hand: s.hand.filter(x => x.uid !== uid), arsenal: c}));
    /* THE SEAT, NOT THE CARD (v5.32). The feed is one list both seats
       read, and a face-down arsenal card is hidden from the opponent; the
       trainer's dummy line has always said "sets a card" (QUEUE v3 S2). */
    n = say(n, "(b) " + GM.sv(at(n, seat), "set") + " a card face down in the arsenal.");
  } else {
    n = say(n, "(b) Arsenal left empty — nothing set.");
  }
  return endPhaseAfterArsenal({...n, arsenalFor: null}, seat);
}

/* ---- the end phase, in the CR's ORDER (CR 4.4.3) ----------------------
   An ORDERED procedure, and the order is load-bearing. The trainer ran
   `e -> c -> b -> f` with (a) and (d) missing entirely; (d) and (e) are
   invisible while one seat acts and are real two-player bugs the moment a
   second seat has a turn between yours — a permanent would stay tapped
   through the opponent's turn, and a hero who banks a resource during
   your turn would keep it.

   Split at (b) because the arsenal set is a CHOICE: the turn-player is
   asked, and the rest of the procedure runs when they answer. */
/* THE SHEET THAT HELD THE END PHASE HAS DRAINED — carry on at (a). Called by
   `reduce` after every answer; a state with no `endHold` never reaches it. */
function resumeEnd(g){
  const seat = g.endHold;
  return endPhaseAfterBegin({...g, endHold: null}, seat);
}
function doEndTurn(g, seat){
  let n = say({...g}, "— End phase —");
  n = P.toPhase(n, "end");

  /* CR 4.4.2 — THE BEGINNING OF THE END PHASE, BEFORE (a).

     `E.beginEndPhase` is the whole event, pure and seat-relative, and it
     is ONE description for both boards. It has to be: v3.07 landed three
     of these schedules here and the trainer still held three more inline
     in `endTurn` against `you(n)` — rust, the idle counter wipe and
     intimidate's return — so the table ran none of them until v3.17.

     It is genuinely earlier than (a)-(f) rather than a convenient slot:
     Inertia wipes the hand and arsenal, so it has to land before (b)
     invites this seat to arsenal a card that is about to be swept into
     the deck anyway. Same final state either way, which is exactly why
     putting it in the wrong place would never have been noticed.

     CR 4.1.8a orders simultaneous triggers by the turn-player and this
     reducer does not model that choice. CR 6.6.6b: "If two or more
     triggered-layers would have been created, the turn-player selects a
     player, then each player in clockwise order adds all pending
     triggered-layers they control onto the stack in an order they choose,
     starting with the selected player." (`simultaneous-trigger-order`) The order therefore lives in the
     shared body, where two callers cannot drift out of agreement about
     it — which is what "the same order on both boards" used to mean and
     could not enforce. */
  {
    const be = E.beginEndPhase(n, seat, getDb());
    n = be.game;
    for(const m of be.msgs) n = say(n, m);
    if(be.ops.length)
      n = withEffects({...n, actor: seat}, (fx, s2) => fx.runOps(s2, be.ops, be.src || be.fired.join(", ")));
    /* A BEGINNING-OF-END-PHASE TRIGGER CAN END THE GAME (v6.38): blood debt
       is life loss (CR 8.3.11), and a hero at 0 has lost before (a). */
    n = winCheck(n);
    if(n.over) return n;
  }

  /* A TRIGGER THAT ASKS HOLDS THE END PHASE (v5.71). Bloodrot Pox's "…unless
     you pay {r}{r}{r}" queues the shared pay sheet, and until now nothing in
     this procedure drained a queue — `openPrompt` runs at the tail of
     `execute`, which the end phase never calls — so the question could not
     be put and the payment was floating-only. A sheet is not a priority
     window (CR 4.4.1 still gives nobody priority here: `priority` stays
     null, and only the seat the sheet is addressed to may answer). The
     marker is the turn's own seat, and `reduce` resumes at (a) when the
     last sheet drains (`resumeEnd`). A sheet that skips itself, or is
     answered on the spot, never pauses anything. */
  if((n.promptQ || []).length){
    n = openPrompt(n);
    if(n.prompt) return {...n, endHold: seat};
  }
  return endPhaseAfterBegin(n, seat);
}

/* THE REST OF THE BEGINNING OF THE END PHASE'S PROCEDURE, (a) onward. Split
   from `doEndTurn` at the beat a trigger's question may hold it, the same
   way `endPhaseAfterArsenal` is split at the arsenal set. */
function endPhaseAfterBegin(g, seat){
  let n = g;

  /* (a) all allies' life resets to base.

     `resetAllyLife` returns THE GAME, not `{game, msgs}`. This read
     `out.game`, got undefined, fell back to the unchanged state through
     the `||` and threw the reset away — while still logging "(a) Allies
     recover." every turn. A wounded ally never healed and the drill that
     checks the end phase runs a-f in order could not tell, because it
     reads the LOG. A step that announces itself and does nothing is worse
     than one that is missing. */
  for(let i = 0; i < 2; i++) n = GM.resetAllyLife(n, i);
  n = say(n, "(a) Allies recover.");

  /* (b) the turn-player may arsenal. Ask, then continue in doArsenal. */
  const hand = at(n, seat).hand;
  if(!at(n, seat).arsenal && hand.length && PR.arsFree(at(n, seat)) > 0)
    return say({...n, arsenalFor: seat}, "(b) " + at(n, seat).name + " may set a card in the arsenal, or skip.");
  return endPhaseAfterArsenal(say(n, "(b) No arsenal set."), seat);
}

/* (c) ASKS FIRST: the turn-player, then the other seat (CR 4.4.3c "each player … in any order"). `k` is how far down that list
   the asking has got: 0 the turn-player, 1 the other seat, 2 nobody left. A seat is asked only when the order is a real choice:
   its side carries `askPitch` (the page sets it for a person's seat; the AI, self-play and drills leave it off, and their zone
   goes under in the order it was pitched) and its zone holds two or more cards that are not all the same card. */
const pitchChoice = (g, i) => {
  const sd = at(g, i), pz = sd.pitch || [];
  return !!sd.askPitch && pz.length > 1 && new Set(pz.map(c => c ? c.name + "|" + (c.pitch || 0) : "")).size > 1;
};
function endPhaseAfterArsenal(g, seat){ return endPhasePitch(g, seat, 0); }
function endPhasePitch(g, seat, k){
  const order = [seat, P.other(seat)];
  for(; k < 2; k++) if(pitchChoice(g, order[k])) return {...g, pitchFor: order[k]};
  return endPhaseAfterPitch(g, seat);
}
function endPhaseAfterPitch(g, seat){
  let n = g;

  /* (c) ALL players put their pitch zones on the bottom of their decks. */
  for(let i = 0; i < 2; i++){
    const pz = at(n, i).pitch || [];
    /* KNOWN SLOTS (HIDDEN HANDS H1): both players saw these cards, so the
       block they form at the bottom stays face-up to both in engine/view.js.
       `_kb` marks it; a shuffle clears it (effects.js) and so does leaving
       the deck for a private zone (`clearKnown`, in `reduce`). */
    if(pz.length) n = put(n, i, s => ({...s, deck: [...s.deck, ...pz.map(c => c ? {...GM.unknown(c), _kb: true} : c)], pitch: []}));
  }
  n = say(n, "(c) Pitch zones go to the bottom of their decks.");

  /* (d) the turn-player untaps ALL permanents THEY control. Folding this
     into the NEXT turn's setup is invisible with one acting seat and
     wrong with two: a permanent would stay tapped through the opponent's
     whole turn.

     "All permanents" is the whole arena, not just the gear zone. An ally
     that taps to swing is a permanent in the arena, and it untaps here
     like anything else; leaving `spent` set would retire it after one
     use. This was written before allies could attack and said so —
     allies DO tap to attack as of v3.44, so the step this comment
     described as "complete rather than a bug being fixed" is now load
     bearing, and Scuttle Toes' untap (v3.47) is the only other lift.

     THE HERO UNTAPS TOO (v3.48). RULING (user, 2026-08-25): a tapped hero
     "cannot be tapped again to pay a cost", and this is the step that
     lifts it — the turn-player's own, so a hero tapped by an opponent
     stays tapped through the rest of that turn and no longer. */
  n = put(n, seat, s => ({...s,
    weaponUsed: {}, heroTapped: false,
    board: (s.board || []).map(b => b.spent ? {...b, spent: false} : b)}));
  n = say(n, "(d) " + GM.sv(at(n, seat), "untap") + ".");

  /* (e) ALL players lose action and resource points (CR 4.4.3e). Only the
     turn-player's fizzled before — a Wizard who banks a resource off
     Spellfire Cloak during your turn must lose it at the end of it.
     priority.js's endTurn does both seats and passes the seat. */
  const wasted = at(n, seat).res;
  n = P.endTurn(n);
  if(wasted) n = say(n, "(e) " + wasted + " floating resource(s) fizzle.");
  else n = say(n, "(e) Points clear.");

  /* (f) the turn-player draws to intellect — and on the FIRST turn of the
     game, so does everyone else (CR 4.4.3f). That is what pays the second
     player back for blocking the opening swing.

     `seat`, NOT `n.turnPlayer`. (e) above calls priority.js's `endTurn`,
     which performs CR 4.4.4's handoff as well as 4.4.3e's fizzle, so by
     this line `n.turnPlayer` is already the INCOMING player. Reading it
     here refilled the wrong hero every turn after the first, and turn one
     hid it because both seats draw there anyway.

     It is not a cosmetic mix-up: you refill at the end of YOUR turn so
     that you have cards to block with during THEIRS. Drawing for the
     incoming player instead means every hero walks into the opponent's
     turn with whatever blocking they had left and then starts their own
     turn with a full grip — which inverts the block-or-hold decision the
     whole game is built on. */
  const first = g.turn === 1;
  const seats = first ? [seat, P.other(seat)] : [seat];
  for(const i of seats) n = drawTo(n, i);
  n = say(n, "(f) " + (seats.length > 1 ? seats.map(i => at(n, i).name).join(" and ") + " draw" : GM.sv(at(n, seats[0]), "draw")) + " to intellect."
    + (first && seats.length > 1 ? " (CR 4.4.3f — first turn only.)" : ""));

  /* THE ROLLED INTELLECT SETTLES BACK, AFTER THE DRAW IT GOVERNED (v3.49).
     Knucklehead's "until end of turn" was stashed on `intWas` by
     `effects.intRoll` and read back by the TRAINER alone, so a table game
     kept the rolled value for the rest of the game. A schedule is written
     per board (v3.01) and this one was written on one board.

     AFTER the draw, never before: the rolled value is what (f) draws to,
     which is the whole of what the card does. */
  {
    const si = E.settleIntellect(n, seat);
    n = si.game;
    for(const m of si.msgs) n = say(n, m);
  }

  /* CR 4.4.4 — "effects that last until end of turn end". `hist` is the
     per-turn ledger ("attacks played", "blues pitched"), so BOTH seats'
     clear, not only the incoming one: a card asking "have you pitched a
     blue this turn" during the opponent's turn must not read yours.

     A PER-TURN ALLOWANCE ENDS WITH THE TURN, and it is a different rule
     from untapping. `Once per Turn` means once during each turn, so it
     comes back for BOTH seats at every turn boundary; a TAP is a state
     the permanent is in, and it only lifts when its controller untaps at
     (d) above. `weaponUsed` records both, which is why they are unpicked
     here rather than cleared together.

     They coincide for a weapon swing, because a swing is action speed and
     a seat only reaches its own action phase on its own turn — which is
     exactly the kind of coincidence this project has been bitten by
     before. It stops coinciding the moment an "Instant - Once per Turn"
     equipment ability is activated on the opponent's turn: cleared with
     the tap, that ability would be spent until the end of the user's NEXT
     turn, having been used once across two. */
  for(let i = 0; i < 2; i++) n = put(n, i, s => ({...s,
    hist: S.freshHist(), weaponUsed: perTurnCleared(s)}));

  /* THE START PHASE IS PASSED THROUGH, NOT SKIPPED. `P.endTurn` leaves
     the incoming seat in `phase:"start"` and this line moves them on in
     the same breath, so no state ever RESTS there — which is the correct
     behaviour rather than a shortcut. CR 4.2.1 gives nobody priority in
     the start phase, so the only thing that can happen in it is a
     start-of-turn triggered effect going on the stack, and this reducer
     models no card effects at all. It becomes a real pause the moment one
     of them exists, and that is Phase 3's problem, not a missing step.

     ONE OF THEM EXISTS NOW (v3.00): suspense ticks at the beginning of
     the turn and pays out when the last counter goes. It still does not
     need a pause — nothing may respond to it, because CR 4.2.1 gives
     nobody priority here — so it resolves in the same breath. The rule is
     `effects.tickSuspense`, the same pure function the trainer calls; a
     schedule written into one board's turn boundary is a schedule the
     other board does not have, which is how phantasm came to be inert
     here for three versions. */
  n = lightOut(n);
  if(n.over) return n;
  /* THE HEADER FIRST (v5.28, QUEUE item 14 [16]). The start-phase lines
     below printed ABOVE it, so a thaw or a suspense payout read as the
     previous turn's end phase. */
  n = say(n, "— " + at(n, n.turnPlayer).name + "'s turn " + n.turn + " —");
  {
    const inc = n.turnPlayer;
    /* FREEZE LIFTS AT THE START OF THE FREEZING PLAYER'S TURN (Cold Snap),
       which is this moment for `inc`. Same shared-schedule rule as the
       suspense tick below it. */
    const fz = E.thawFreeze(n, inc);
    if(fz.thawed.length){ n = say(fz.game, fz.thawed.join(", ") + " thaws — free to be played again."); }
    /* WHAT WAS ARMED AGAINST THIS TURN TURNS ON (v3.29), beside the
       suspense tick — a separate call because tickSuspense returns early
       when nothing is suspended. */
    { const aw = E.armNextTurn(n, inc); n = aw.game;
      for(const m of aw.msgs) n = say(n, m); }
    const sp = E.tickSuspense(n, inc);
    if(sp.msgs.length){
      n = sp.game;
      for(const m of sp.msgs) n = say(n, m);
      /* the payload is the LEAVING controller's, so it resolves with that
         seat as the actor — `buffNext` is written to `act(n)`. */
      if(sp.ops.length)
        n = withEffects({...n, actor: inc}, (fx, s2) => fx.runOps(s2, sp.ops, sp.src || sp.fired.join(", ")));
    }
    /* "AT THE BEGINNING OF YOUR ACTION PHASE, DESTROY THIS" (v3.07). The
       trainer swept these inline inside `newTurn`, so the table kept them
       forever: Pyroglyphic Protection prevented 1-3 arcane damage every
       turn for the rest of the game. Same shared-schedule rule as the two
       above, and the same actor reasoning for the payload. */
    const sw = E.sweepArena(n, inc, "turn");
    if(sw.msgs.length){
      n = sw.game;
      for(const m of sw.msgs) n = say(n, m);
      if(sw.ops.length)
        n = withEffects({...n, actor: inc}, (fx, s2) => fx.runOps(s2, sw.ops, sw.src || sw.fired.join(", ")));
    }
  }

  return P.toPhase(n, "action");                   /* CR 4.2.3: the start phase ends; CR 4.3.2 issues the AP */
}

/* TWO LIMITS LIVE IN `weaponUsed` AND THEY EXPIRE DIFFERENTLY.
   Drop every entry whose limit is a per-turn ALLOWANCE, and keep every
   entry that records a TAPPED permanent — the tap lifts at CR 4.4.3d,
   for the controller only, and a permanent that is both tapped and
   once-per-turn is still tapped.

   Reading the limit off the piece's own printed text rather than storing
   a kind on the flag is what keeps this from drifting: `weaponCost` is
   already the one reader of that line, and it answers both questions. */
/* `perTurnCleared` moved to parser.js in v2.71 — the trainer needed the
   same answer and a second copy is the no-mirror rule broken in slow
   motion. It reads a printed line, which is parser.js's job. */
const perTurnCleared = PR.perTurnCleared;

/* Draw to intellect, taking whatever the deck still holds.

   THERE IS NO DECK-OUT LOSS IN FLESH AND BLOOD. CR 4.5.3 lists every way
   a player loses and there are exactly three: their hero's life is
   reduced to zero or they control no hero (4.5.3a), an effect says they
   lose (4.5.3b), or they concede (4.5.3c). An empty deck is not on that
   list, and a draw that cannot be filled simply draws what it can.

   This used to end the game by "fatigue" — an invented loss condition,
   and the direction that matters: it hands a win to someone who did not
   earn it while their opponent is still alive and still holding cards.
   A hero who runs their deck out keeps playing, keeps blocking with what
   is in hand, and loses only when their life reaches 0 like anyone. */
/* INTELLECT IS THE DRAW (P5e): the hand fills to the seat's intellect as it is now (`sd.int`, which Knucklehead's
   roll may have set). Driven in test/cr2a.test.js.
   CR 2.4.1 (verbatim): "Intellect is a numeric property of a hero card, which represents the number of cards the
      controlling player draws up to at the end of their turn."
   CR 2.4.3 (verbatim): "The intellect of an object can be modified. The term "intellect" or the symbol {i} refers to
      the modified intellect of an object." */
function drawTo(g, i){
  const sd = at(g, i);
  const need = Math.max(0, (sd.int || 0) - sd.hand.length);
  if(!need) return g;
  const drawn = sd.deck.slice(0, need);
  let n = put(g, i, s => ({...s, hand: [...s.hand, ...drawn], deck: s.deck.slice(drawn.length)}));
  if(drawn.length < need)
    n = say(n, GM.sv(at(n, i), "draw") + " " + drawn.length + " of " + need
              + " — the deck is empty. (CR 4.5.3: that is not a loss.)");
  return n;
}

/* EVERYTHING A SEAT COULD START NOW, other than passing: each card it could
   play, each ability it could activate, each defender it could declare.
   `legal` decides every entry, so this list and the reducer cannot disagree.
   RULING (user, 2026-11-15): the page never passes FOR a player who has
   nothing to do (the speed of that pass would tell the opponent the hand
   holds no instant); the player's own Pass button shows it instead, and
   this is the reader that button asks. An attack's target is left off: an
   omitted target reads as the hero (`targetOf`), which is enough to know
   the attack can be declared. */
function moves(g, seat){
  if(!g || g.over || (seat !== 0 && seat !== 1)) return [];
  const sd = g.sides[seat], out = [];
  const add = a => { if(legal(g, a, seat) === null) out.push(a); };
  /* the end phase's (c), when this seat is asked: the order as pitched, and its reverse (CR 4.4.3c) */
  if(g.phase === "end" && g.pitchFor === seat){ const u = (sd.pitch || []).map(c => c.uid);
    add({t: "pitchOrder", uids: u}); add({t: "pitchOrder", uids: u.slice().reverse()}); return out; }
  (sd.hand || []).forEach(c => { if(!c) return;
    add({t: "play", uid: c.uid, from: "hand"});
    add({t: "activate", from: "hand", uid: c.uid});
    add({t: "defend", uid: c.uid}); });
  /* THE ARSENAL IS A PLACE TO PLAY FROM (P5f2):
     CR 3.3.4 (verbatim): "Cards in an arsenal zone may be played." */
  if(sd.arsenal) add({t: "play", uid: sd.arsenal.uid, from: "arsenal"});
  ["banish", "grave"].forEach(z => (sd[z] || []).forEach(c => c && add({t: "play", uid: c.uid, from: z})));
  (sd.gear || []).forEach(c => { if(!c) return;
    /* J32: a bare uid on a piece that prints no weapon attack IS its ability (`legal`'s default), the same move as "gp"+uid: list it once */
    if(PR.isWeapon(c) || !(c.pow && c.powCard)) add({t: "activate", uid: c.uid});
    add({t: "activate", uid: "gp" + c.uid});
    add({t: "defend", uid: c.uid}); });
  (sd.board || []).forEach(b => { if(!b) return; add({t: "activate", uid: b.uid});
    /* J47: an ally's SECOND (non-attack) ability is its own move, named by the powCard's uid — the gear's "gp"+uid one zone over */
    if(b.kind === "ally" && PR.allyAttack(b.card) && BD.boardPow(b)) add({t: "activate", uid: "bp" + b.uid}); });   /* (with no attack, the bare uid IS the ability) */
  add({t: "activate", from: "hero", uid: "hpow"});
  return out;
}

return {seal, reveals, ownReveals, unreveal, canRespond, STALEMATE_TURNS, LOOP_RING, STILL_ZONES, stillSig, loopSig, recapStep, stalemateCheck, clearKnown, ACTIONS, newMatch, legal, moves, reduce, settle, strike, closeChain,
        playableWhy, drawTo, winCheck, linkNow, linkKwsNow, agentsNow, facesNow, hitNow, hitDmgNow, defValueNow, abTargetAnswer, targets, spectraOf, targetOf, targetSpec, boardAttackOf, boardAbilityOf, abWindowOf, defActGainNow, keepsActionPoint, traverseOffer, freePick, cyclePick, riderPick, riderLead, arsenalAttack, arsenalUsable, arsenalPayable, arsenalPower, playGate, gateColourWanted, gateReserve, gateRaises, chargePitchWanted, soulCostAnswer, boardCostAnswer, usurpAnswer, usurpWorth, banCostAnswer, banCostWorth, abAmpTakers, abIsWeapon, abAttacks, ctrPickTakers, condGaNow, arsTurnPays, cloakFor, markFirst, arenaUseful, allyPumpFirst, defendsNow, drCoverNow, foePumpOdds, DEFENDS_OPS, pumpsNow, pumpShortNow, grantedInstant, oppTurnTrigger, oppTurnTriggerPlay, tokenPiece, grantReserve, abPieceForRes, abSpendsPiece, abPieceResGain, boostShare, grantTakers, grantedSwings, landsNothing, instantNextTakers, weaponPumpOf, gaNextPiece, nonAtkHeld, discardDrawPiece, lifeGainOf, linkGoesAgain, gaAbilityRedundant, payBuysGoAgain, lookChoice, arcaneOf, chargeView, effPowerNow, handNow, chargeMore,
        actorOf, act, foe, at, put, bAct, bOf, say, toGrave, mint, paySum, chiNeed, pendingOf, waitingOn, defaultFor, lastLight,
        handFree: PR.handFree,
        /* the card semantics seam (v2.77) */
        setDb, effectsFor, withEffects, openPrompt, autoAnswer,
        PENDING_KINDS, PROMPT_ACTIONS};
});
