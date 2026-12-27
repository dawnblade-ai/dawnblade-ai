/* ============================================================
   Dawnblade engine — invariants.js

   THE GUARD RAILS. A judge that audits the game state itself.

   Every bug that shipped this cycle was found by eye or in play, never
   by a red test: auras that crumbled and came back, defenders that were
   never cleared, a pitch selection that carried into the next payment.
   They share a shape — the state ended up in a condition the rules of
   Flesh and Blood do not permit — and none of them needed a card to
   detect. They needed somebody to LOOK at the board and say "that card
   is in two places at once".

   That is what this module does. `check(game)` is pure, reads no card
   text, runs in microseconds, and returns a list of violations. Wire it
   in after every state transition and a whole class of bug becomes
   impossible to ship quietly.

   Two rules from the Comprehensive Rules are enforced here directly:
     CR 7.3.2b — a card already defending on a chain link cannot be
                 declared as a defending card again.
     CR 4.4.3e — action points and resource points are lost by ALL
                 players in the end phase (checked as "never negative").

   The rest are structural: a card exists in exactly one zone, a
   per-side field is never written onto the game object, both seats
   declare the same shape. Structural does not mean unimportant — the
   crumbling-aura bug WAS "this card is in two zones", and it shipped.

   Severity:
     "error" — the state is illegal; a rule is being broken right now.
     "warn"  — legal but almost certainly a mistake.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory(require("./sides.js"), require("./priority.js"), require("./parser.js"), require("./game.js"), require("./types.js"));
  else root.DawnInvariants = factory(root.DawnSides, root.DawnPriority, root.DawnParser, root.DawnGame, root.DawnTypes);
})(typeof self!=="undefined" ? self : this, function(S, P, PR, GM, TY){

/* THE CR'S FIFTEEN ZONES, AND WHERE EACH LIVES IN THE STATE (P5f). Per seat: `sides[i].<field>`; the shared
   three are the top-level `stack` and `chainCards` and each seat's `board` (its share of the one permanent
   zone, split by controller). Four armour zones and the weapon zones all live in `gear`, told apart by
   `game.slotOf`; the hero zone is `hero` (the card) with its soul beside it. `arena` marks CR 3.0.5's list.
   CR 3.0.1 (verbatim): "A zone is a collection of objects. There are 15 types of zones: arms, arsenal, banished,
      chest, combat chain, deck, graveyard, hand, head, hero, legs, permanent, pitch, stack, and weapon."
   CR 3.0.2 (verbatim): "Each player has their own arms, arsenal, banished, chest, deck, graveyard, hand, head, hero,
      legs, and pitch zones; and has two weapon zones. The stack zone, permanent zone, and combat chain zone are
      shared by all players."
   CR 3.0.5 (verbatim): "The arena is a collection of all the arms, chest, combat chain, head, hero, legs, permanent,
      and weapon zones."
   CR 3.0.5b (verbatim): "The arsenal, banished, deck, graveyard, hand, pitch, and stack zones are not part of the
      arena." */
/* EACH ZONE'S OWN DEFINITION (P5f2): public or private (`pub`; `view.js` hides a private zone's cards from the other
   seat), in the arena or out, owned by a player or shared. Each zone's TERM is its key here: "graveyard" is the
   graveyard zone.
   CR 3.2.1 (verbatim): "An arms zone is a public equipment zone in the arena, owned by a player."
   CR 3.3.1 (verbatim): "An arsenal zone is a private zone outside the arena, owned by a player."
   CR 3.4.1 (verbatim): "A banished zone is a public zone outside the arena, owned by a player."
   CR 3.5.1 (verbatim): "A chest zone is a public equipment zone in the arena, owned by a player."
   CR 3.6.1 (verbatim): "The combat chain zone is a public zone in the arena. There is only one combat chain zone,
      shared by all players, and it does not have an owner."
   CR 3.7.1 (verbatim): "A deck zone is a private zone outside the arena, owned by a player."
   CR 3.8.1 (verbatim): "A graveyard zone is a public zone outside the arena, owned by a player."
   CR 3.9.1 (verbatim): "A hand zone is a private zone outside the arena, owned by a player."
   CR 3.6.3 (verbatim): "The term "combat chain" refers to the combat chain zone."
   CR 3.7.3 (verbatim): "The term "deck" refers to the deck zone."
   CR 3.8.3 (verbatim): "The term "graveyard" refers to the graveyard zone."
   CR 3.9.3 (verbatim): "The term "hand" refers to the hand zone."
   THE REST OF THE FIFTEEN (P5f3): the head, legs and weapon zones are `gear` (one piece each, told apart by
   `game.slotOf`), the hero zone is `hero` with its soul (`soul`) beside it, the permanent zone the seats' `board`
   lists, the stack the top-level `stack`.
   CR 3.10.1 (verbatim): "A head zone is a public equipment zone in the arena, owned by a player."
   CR 3.11.1 (verbatim): "A hero zone is a public zone in the arena, owned by a player."
   CR 3.12.1 (verbatim): "A legs zone is a public equipment zone in the arena, owned by a player."
   CR 3.13.1 (verbatim): "The permanent zone is a public zone in the arena. There is only one permanent zone, shared
      by all players, and it does not have an owner."
   CR 3.15.1 (verbatim): "The stack zone is a public zone outside the arena. There is only one stack zone, shared by
      all players, and it does not have an owner."
   CR 3.16.1 (verbatim): "A weapon zone is a public zone in the arena, owned by a player."
   CR 3.11.3 (verbatim): "The term "hero" refers to the card with the type hero in the hero zone."
   CR 3.15.2 (verbatim): "The term "stack" refers to the stack zone." */
const CR_ZONES = {
  arms:     {field: "gear",       owned: true,  arena: true, pub: true},
  arsenal:  {field: "arsenal",    owned: true,  arena: false, pub: false},
  banished: {field: "banish",     owned: true,  arena: false, pub: true},
  chest:    {field: "gear",       owned: true,  arena: true, pub: true},
  "combat chain": {field: "chainCards", owned: false, arena: true, pub: true},
  deck:     {field: "deck",       owned: true,  arena: false, pub: false},
  graveyard:{field: "grave",      owned: true,  arena: false, pub: true},
  hand:     {field: "hand",       owned: true,  arena: false, pub: false},
  head:     {field: "gear",       owned: true,  arena: true, pub: true},
  hero:     {field: "hero",       owned: true,  arena: true, pub: true},
  legs:     {field: "gear",       owned: true,  arena: true, pub: true},
  permanent:{field: "board",      owned: false, arena: true, pub: true},
  pitch:    {field: "pitch",      owned: true,  arena: false, pub: true},
  stack:    {field: "stack",      owned: false, arena: false, pub: true},
  weapon:   {field: "gear",       owned: true,  arena: true, pub: true}
};

/* Zones that hold an ARRAY of cards. `arsenal` is deliberately absent:
   it holds a single card or null, which is its own check below. */
const LIST_ZONES = ["deck","hand","pitch","grave","banish","soul","board","gear"];

/* A board entry wraps a card ({card, kind, spent, uid}); gear entries and
   the rest are cards directly. Pull the uid either way. */
function uidOf(entry){
  if(entry == null) return null;
  if(typeof entry !== "object") return null;
  if(entry.uid != null) return entry.uid;
  if(entry.card && entry.card.uid != null) return entry.card.uid;
  return null;
}
function nameOf(entry){
  if(entry == null) return "(null)";
  return (entry.name) || (entry.card && entry.card.name) || "(unnamed)";
}

/* Every (uid, zone, name) the state holds, for one side. */
function census(side, si){
  const out = [];
  for(const z of LIST_ZONES){
    const list = side[z];
    if(!Array.isArray(list)) continue;
    list.forEach((entry, i) => {
      const uid = uidOf(entry);
      if(uid != null) out.push({uid, zone: "sides[" + si + "]." + z, idx: i, name: nameOf(entry)});
    });
  }
  if(side.arsenal){
    const uid = uidOf(side.arsenal);
    if(uid != null) out.push({uid, zone: "sides[" + si + "].arsenal", idx: 0, name: nameOf(side.arsenal)});
  }
  return out;
}

function check(game){
  const V = [];
  const err  = (code, msg, where) => V.push({code, severity:"error", msg, where: where||""});
  const warn = (code, msg, where) => V.push({code, severity:"warn",  msg, where: where||""});

  if(!game || typeof game !== "object"){ err("NO-GAME", "game state is not an object"); return V; }

  /* ---- shape: two seats, same keys ---------------------------------- */
  if(!Array.isArray(game.sides)){ err("NO-SIDES", "game.sides is not an array"); return V; }
  if(game.sides.length !== 2) err("SIDE-COUNT", "expected exactly 2 sides, found " + game.sides.length);
  const sides = game.sides.filter(Boolean);
  if(sides.length !== game.sides.length){ err("NULL-SIDE", "a side is null/undefined"); return V; }

  if(sides.length === 2){
    const k0 = Object.keys(sides[0]).sort(), k1 = Object.keys(sides[1]).sort();
    /* what one phone knows of its own side alone (view.js), on a view: not a side of another shape */
    const mine = game.viewSeat != null ? ["_unordered", "unseen", "unseenGear"] : [];
    const only = (a, b) => a.filter(x => b.indexOf(x) < 0 && mine.indexOf(x) < 0);
    const l = only(k0, k1), r = only(k1, k0);
    if(l.length || r.length)
      err("SIDES-ASYMMETRIC",
          "the two seats do not declare the same fields — a second human cannot occupy a seat that is a different shape" +
          (l.length ? "; only on side 0: " + l.join(", ") : "") +
          (r.length ? "; only on side 1: " + r.join(", ") : ""));
    /* every field makeSide promises must actually be there */
    for(let i = 0; i < 2; i++){
      const missing = S.SIDE_FIELDS.filter(f => !(f in sides[i]));
      if(missing.length) err("SIDE-MISSING-FIELDS", "sides[" + i + "] is missing: " + missing.join(", "));
    }
  }

  /* ---- THE v2.18/v2.19 BUG CLASS -----------------------------------
     `{...s, ward, blockH:[]}` writes a per-side field onto the GAME
     object. The side keeps its old value and the write silently does
     nothing. Five shipped that way and were found by reading the code.
     SIDE_FIELDS and GAME_KEYS share no names, so any per-side field
     sitting at the top level is unambiguously this mistake. */
  for(const f of S.SIDE_FIELDS){
    if(Object.prototype.hasOwnProperty.call(game, f))
      err("SIDE-FIELD-ON-GAME",
          "`" + f + "` is a per-side field but is set on the game object — the write went to the wrong place " +
          "and the side kept its old value. Use youMut()/oppMut().", f);
  }

  /* ---- zone shapes -------------------------------------------------- */
  sides.forEach((sd, si) => {
    for(const z of LIST_ZONES){
      if(!Array.isArray(sd[z]))
        err("ZONE-NOT-ARRAY", "sides[" + si + "]." + z + " should be an array, got " + typeof sd[z], z);
    }
    if(sd.arsenal !== null && sd.arsenal !== undefined && typeof sd.arsenal !== "object")
      err("ARSENAL-SHAPE", "sides[" + si + "].arsenal holds a single card or null, got " + typeof sd.arsenal);
    if(Array.isArray(sd.arsenal))
      err("ARSENAL-SHAPE", "sides[" + si + "].arsenal is an array — it holds ONE card or null");
  });

  /* ---- a token is in the arena, or it does not exist (v5.16) ---------
     A token that leaves the arena ceases to exist, and `parser.
     ceasesToExist` is the one reader every graveyard funnel asks. QUEUE
     item 3 found five writers that never asked: twelve Might tokens in one
     graveyard, and Pass Over offering one as a banish. A census of every
     writer is a list somebody forgets to extend, so the state is asked
     instead, the way a stolen card off a board is (v4.74). The arena is
     the board and the gear; every other zone, the arsenal and the combat
     chain included, is an error. Guarded on `PR` so a caller loading this
     module without the parser keeps every other check. */
  if(PR && PR.isToken) sides.forEach((sd, si) => {
    const out = [];
    for(const z of LIST_ZONES){
      if(PR.ARENA_ZONES.indexOf(z) >= 0 || !Array.isArray(sd[z])) continue;
      for(const c of sd[z]) if(PR.isToken(c)) out.push([z, c]);
    }
    if(sd.arsenal && PR.isToken(sd.arsenal)) out.push(["arsenal", sd.arsenal]);
    for(const [z, c] of out)
      err("TOKEN-OUT-OF-ARENA", "\"" + nameOf(c) + "\" is a token in sides[" + si + "]." + z +
          " — a token that leaves the arena ceases to exist", String(uidOf(c)));
  });
  /* ---- an awakened face does not leave the arena (CR 9.1.3b, v6.47) ----
     A flip-card off the arena has its FRONT active: the back face (`_front` carried) in
     any zone but the board is a filer that forgot `parser.offArenaFace`. */
  sides.forEach((sd, si) => {
    for(const z of LIST_ZONES){
      if(z === "board" || !Array.isArray(sd[z])) continue;
      for(const c of sd[z]) if(c && c._front)
        err("BACK-FACE-OFF-ARENA", "\"" + nameOf(c) + "\" is an awakened face in sides[" + si + "]." + z +
            " — off the arena a flip-card's front face is active", String(uidOf(c)));
    }
    if(sd.arsenal && sd.arsenal._front)
      err("BACK-FACE-OFF-ARENA", "\"" + nameOf(sd.arsenal) + "\" is an awakened face in sides[" + si + "].arsenal", String(uidOf(sd.arsenal)));
  });
  (game.chainCards || []).forEach(entry => {
    const c = entry && (entry.card || entry);
    if(PR && PR.isToken && PR.isToken(c))
      err("TOKEN-OUT-OF-ARENA", "\"" + nameOf(c) + "\" is a token on the combat chain — an activation leaves its card where it is",
          String(uidOf(c)));
  });

  /* ---- counters do not outlive their card (CR 3.0.9, 1.15.3) ---------
     A card that enters the hand, deck, pitch, graveyard, banished zone or
     soul is a new object, and the counters on its old existence ceased to
     exist with it. `game.js resetLeavers` drops such a bag on every state
     both boards commit; a bag found here is a state that bypassed it. */
  if(GM && GM.resetUids){
    const gone = GM.resetUids(game);
    sides.forEach((sd, si) => {
      for(const k of Object.keys(sd.counters || {}))
        if(gone.has(String(k)))
          err("COUNTERS-OUTLIVE-CARD", "sides[" + si + "].counters holds a bag for " + k +
              ", a card now outside the arena — it became a new object and its counters ceased to exist", String(k));
    });
  }

  /* ---- a card in the arsenal carries no counters from the arena -------
     The arsenal is the one reset zone `resetLeavers` does not sweep (a counter can be put
     on a face-up card already there), which is safe only while no card moves a permanent
     from the arena into an arsenal (`parser.arsenalPutSource`, test/arsenalsrc.test.js).
     The only counter the pool puts on an arsenal card is Crow's Nest's aim counter, so a
     bag holding any other kind on the arsenal card came in with it: the day a route
     appears, this names it. */
  sides.forEach((sd, si) => {
    const a = sd.arsenal, bag = a && a.uid != null && (sd.counters || {})[a.uid];
    if(!bag) return;
    const odd = Object.keys(bag).filter(k => k !== "aim" && bag[k]);
    if(odd.length)
      err("COUNTERS-INTO-ARSENAL", "sides[" + si + "].arsenal (" + nameOf(a) + ") carries " + odd.join(", ") +
          " counters — a card that enters the arsenal is a new object (CR 3.0.9)", String(a.uid));
  });

  /* ---- a stolen card is on a board, or it has gone home (v4.74) ------
     Jack Be Quick moves an ally to the thief's board and stamps the card
     with its OWNER. Every exit from a board must file it into the owner's
     zones and strip the stamp; a stamp found anywhere but a board is a site
     that filed it into the THIEF's graveyard — the defect the steal was
     recorded rather than half-built for, caught here rather than trusted
     to a census of every exit. And a board entry naming its own side as
     owner is a steal that never went anywhere. */
  sides.forEach((sd, si) => {
    for(const z of LIST_ZONES){
      if(z === "board" || !Array.isArray(sd[z])) continue;
      for(const c of sd[z]) if(c && c._owner != null)
        err("STOLEN-CARD-OFF-BOARD", "\"" + nameOf(c) + "\" still carries its owner (seat " + c._owner +
            ") in sides[" + si + "]." + z + " — it left the board without going home", String(uidOf(c)));
    }
    if(sd.arsenal && sd.arsenal._owner != null)
      err("STOLEN-CARD-OFF-BOARD", "\"" + nameOf(sd.arsenal) + "\" still carries its owner in sides[" + si + "].arsenal",
          String(uidOf(sd.arsenal)));
    for(const b of (Array.isArray(sd.board) ? sd.board : []))
      if(b && b.owner != null && (b.owner === si || !b.card || b.card._owner !== b.owner))
        err("STOLEN-ENTRY-SHAPE", "a board entry in sides[" + si + "] names owner " + b.owner +
            " — an owner stamp is only ever the OTHER seat, on the entry and its card alike", String(b.uid));
  });

  /* ---- a card exists in exactly one zone ----------------------------
     This is the crumbling-aura bug (v2.16): auras were filtered off the
     board into the graveyard, then the board was rebuilt from the
     PRE-filter copy, so they sat in both zones at once. Nothing caught
     it for a whole version. */
  const all = sides.flatMap((sd, si) => census(sd, si));
  /* THE COMBAT CHAIN IS A ZONE TOO. An attack that has been declared has
     left its owner's hand and has not reached a graveyard — it is held on
     the chain until the close step (CR 7.7). Without this it is in NO
     zone, and a card in no zone is invisible to a census that only knows
     how to catch a card in two. `chainCards` is judge.js's name for it;
     a state that does not carry one simply contributes nothing here. */
  (game.chainCards || []).forEach((entry, i) => {
    const card = entry && (entry.card || entry);
    const uid = uidOf(card);
    if(uid != null) all.push({uid, zone: "chain", idx: i, name: nameOf(card)});
  });
  /* AND SO IS THE STACK (v4.66). A card played at action speed now rests
     there as a layer at the table, having left its hand, arsenal,
     graveyard or banished zone — so it is in no side zone either. Only a
     LIFTED card counts: an activation leaves its piece where it is, and
     counting that piece here as well would report every held swing as a
     card in two zones. */
  (game.stack || []).forEach((l, i) => {
    if(!(l && l.k === "play" && l.lifted)) return;
    const uid = uidOf(l.card);
    if(uid != null) all.push({uid, zone: "stack", idx: i, name: nameOf(l.card)});
  });
  const byUid = new Map();
  for(const rec of all){
    if(!byUid.has(rec.uid)) byUid.set(rec.uid, []);
    byUid.get(rec.uid).push(rec);
  }
  for(const [uid, recs] of byUid){
    if(recs.length < 2) continue;
    const zones = recs.map(r => r.zone);
    const uniq = [...new Set(zones)];
    if(uniq.length > 1)
      err("CARD-IN-TWO-ZONES",
          "\"" + recs[0].name + "\" (uid " + uid + ") is in " + uniq.length + " zones at once: " + uniq.join(" + "),
          String(uid));
    else
      err("CARD-DUP-IN-ZONE",
          "\"" + recs[0].name + "\" (uid " + uid + ") appears " + recs.length + " times in " + uniq[0],
          String(uid));
  }

  /* ---- numbers ------------------------------------------------------ */
  const NUMS = ["hp","maxHp","int","res","ap","wasted","amp","ward","awd","rune",
                "arcShield","buffNext","blockedHand"];
  sides.forEach((sd, si) => {
    for(const f of NUMS){
      const v = sd[f];
      if(v === undefined || v === null) continue;
      if(typeof v !== "number" || Number.isNaN(v))
        err("NAN-FIELD", "sides[" + si + "]." + f + " is not a number (" + String(v) + ")", f);
    }
    /* CR 4.4.3e — resource and action points are lost, never owed. */
    if(sd.res < 0) err("NEGATIVE-RES", "sides[" + si + "].res is " + sd.res + " — a player cannot owe resources", "res");
    if(sd.ap  < 0) err("NEGATIVE-AP",  "sides[" + si + "].ap is " + sd.ap + " — a player cannot owe action points", "ap");
    /* `HP-ABOVE-START` WAS RETIRED AT v4.39, AND ITS OWN MESSAGE IS WHY.
       It read "legal in FaB (there is no life cap), flagged only because
       most gains in this pool are capped" — a guard whose text admits the
       state it flags is LEGAL, resting on a premise about the pool that
       nobody had re-measured. Measured: **3,062 firings in 274 games**,
       about eleven a game, every one of them a hero who had gained life.
       A guard that fires on a legal state is one people learn to edit
       past (v4.26), and this one was worse than that — the whole WARN
       band has no reader (see `errors()` below), so it was noise nobody
       could even hear. The premise is a DRILL now, in
       `test/invariants.test.js`: a hero above starting life is legal and
       produces nothing. v4.33's move — keep the claim, delete the thing
       that only looked like one.

       `sd.maxHp` is NOT retired with it: `report.js` prints it, so the
       field still has a reader (v3.82's `sd.rune`, the other way round). */
  });

  /* ---- the clock and the machine ------------------------------------ */
  if(game.phase != null && P.PHASES.indexOf(game.phase) < 0)
    err("BAD-PHASE", "phase \"" + game.phase + "\" is not one of " + P.PHASES.join("/"), "phase");
  if(game.step != null && P.STEPS.indexOf(game.step) < 0)
    err("BAD-STEP", "step \"" + game.step + "\" is not one of " + P.STEPS.join("/"), "step");
  /* CR 4.2.1 / 4.4.1 — players do not get priority during the start or
     end phase, so nobody should be holding it there. */
  if((game.phase === "start" || game.phase === "end") && game.priority != null)
    err("PRIORITY-IN-CLOSED-PHASE",
        "someone holds priority during the " + game.phase + " phase — CR 4.2.1/4.4.1 say players do not get priority there",
        "priority");
  /* CR 7.7.1 — "Players do not get priority during the Close Step." The
     phase check above cannot see this: the close step happens inside the
     ACTION phase, which is wide open. */
  if(game.step === "close" && game.priority != null)
    err("PRIORITY-IN-CLOSE-STEP",
        "someone holds priority during the close step — CR 7.7.1 says players do not get priority there",
        "priority");
  if(game.priority != null && game.priority !== 0 && game.priority !== 1)
    err("BAD-PRIORITY", "priority is " + game.priority + " — must be seat 0 or 1", "priority");
  if(game.turnPlayer != null && game.turnPlayer !== 0 && game.turnPlayer !== 1)
    err("BAD-TURN-PLAYER", "turnPlayer is " + game.turnPlayer + " — must be seat 0 or 1", "turnPlayer");

  /* ---- the combat chain --------------------------------------------
     CR 7.3.2b: a card already defending on a chain link cannot be
     declared as a defending card again. The trainer tracks this for
     equipment (chainBlocked) because non-equipment defenders leave for
     the graveyard; this checks the whole chain regardless. */
  if(Array.isArray(game.chain)){
    const seen = new Map();
    game.chain.forEach((link, li) => {
      const defs = (link && (link.defs || link.defenders)) || [];
      (Array.isArray(defs) ? defs : []).forEach(d => {
        const uid = uidOf(d);
        if(uid == null) return;
        if(seen.has(uid))
          err("DEFENDER-REUSED-ON-CHAIN",
              "\"" + nameOf(d) + "\" is declared as a defending card on chain links " +
              seen.get(uid) + " and " + (li + 1) + " — CR 7.3.2b forbids re-declaring a card already defending",
              String(uid));
        else seen.set(uid, li + 1);
      });
    });
    /* CR 7.7 — WHICH "CHAIN"? `g.chain` and `g.chainCards` are two
       different things wearing one word, and this guard read the wrong
       one for as long as it existed.

         `g.chain`       the chain-link DISPLAY strip. `effects.js` pushes
                         an entry for anything that dealt damage, arcane
                         included (`kind:"arc"`, line ~4216), so a non-
                         attack arcane card legitimately adds one with no
                         combat chain open at all.
         `g.chainCards`  the ZONE. A declared attack has left its hand and
                         not reached a graveyard; CLAUDE.md's own "THE
                         COMBAT CHAIN IS A ZONE" note put it in the census
                         for exactly that reason, and CR 7.7 is about it.

       MEASURED BOTH READINGS OVER 77,225 STATES (the full 210-game
       ladder): the display strip trips this **336 times and every single
       link is `kind:"arc"`** — not one is an attack — while the ZONE
       trips it **zero**. So every firing this guard has ever produced was
       an arcane non-attack drawing a chip on a UI strip, and the rule it
       cites was never once in question.

       A clean result is worth having PROVED rather than assumed (v3.97,
       v4.00), and both halves are drilled: a card held on the chain past
       a close fires it, an arcane display link does not. Found by hiring
       a judge to read the WARN band in `tools/tournament.js` — nothing
       in this project had ever read it. */
    /* CR 3.6.2: the chain holds cards (an attack-proxy rides as the card it stands for) — nothing else. */
    for(const e of (game.chainCards || []))
      if(!e || !e.card || e.card.uid == null || !e.card.name)
        warn("CHAIN-NON-CARD", "the combat chain holds an entry that is not a card", "chainCards");
    if(!game.chainOpen && (game.chainCards || []).length)
      warn("CHAIN-CLOSED-WITH-LINKS",
           "the chain is closed but " + game.chainCards.length + " card(s) are still on it — "
           + "the chain zone should empty when the chain closes (CR 7.7)",
           "chainCards");
  }

  /* ---- the permanent zone holds permanents, a pitch zone its owner's deck-cards (P5f3) ----
     0 hits over 34 driven games (every hero, both seeds) when they were added: a warn, the CHAIN-NON-CARD way.
     CR 3.13.2 (verbatim): "The permanent zone can only contain permanents."
     CR 3.14.2 (verbatim): "A pitch zone can only contain its owner's deck-cards." */
  sides.forEach((sd, si) => {
    for(const e of (sd.board || []))
      if(e && e.card && TY && !TY.isPermanent(e.card))
        warn("BOARD-NON-PERMANENT", (e.card.name || "a card") + " sits in the permanent zone but is no permanent", "sides[" + si + "].board");
    for(const c of (sd.pitch || []))
      if(c && (c.token || (c._owner != null && c._owner !== si)))
        warn("PITCH-NOT-OWNED", (c.name || "a card") + " is in seat " + si + "'s pitch zone but is not its deck-card", "sides[" + si + "].pitch");
  });

  /* ---- a declaration does not outlive its chain (Alpha M6, the sweep of J22/J27) ----
     CR 7.7 (the close step): every card on the combat chain leaves it, the defending cards with it — a card that
     defended from hand goes to its owner's graveyard, a defending equipment returns and takes its wear. The table
     holds a declared hand defender on `blockH` (a uid; the card itself stays in `hand` until the damage step files
     it) and a declared piece on `blockG`; a played defence reaction on `blockRx`. So once no chain is open and no
     link is in flight, a declaration still standing is a card the close step never filed: J22/J27 shipped exactly
     that way (a phantasm pop closed the chain and the declared hand blocker went back to the hand) and nothing
     looked. `closeChain` clears the declarations for both seats, so this names the path that closed a chain
     WITHOUT it. The trainer is a different shape (the dummy's swing never opens a chain: the player blocks in
     `mode: "block"` and its own sheets), so the closed-chain half reads only a state in the open action mode,
     which is every table state and the trainer's quiet one. */
  const chainClosed = !game.chainOpen && !game.pend && (game.mode == null || game.mode === "act");
  sides.forEach((sd, si) => {
    const left = ["blockH", "blockG", "blockRx"].filter(f => Array.isArray(sd[f]) && sd[f].length);
    if(chainClosed && left.length)
      err("DECLARATION-AFTER-CLOSE",
          "sides[" + si + "] still declares " + left.map(f => f + " (" + sd[f].length + ")").join(", ") +
          " with no combat chain open — the close step files every defending card (CR 7.7)", left.join(","));
    /* AND A DECLARED HAND DEFENDER IS IN THE HAND. Declared, it is a defending card on the chain (CR 7.3): no
       hand effect may take it (a discard, a banish, a pitch), and a uid on `blockH` naming no card in hand is
       a defender some writer moved without withdrawing it — the wall then counts a card that is not there. */
    for(const u of (Array.isArray(sd.blockH) ? sd.blockH : []))
      if(!(Array.isArray(sd.hand) && sd.hand.some(c => c && c.uid === u)))
        err("DECLARED-NOT-IN-HAND",
            "sides[" + si + "].blockH declares uid " + u + ", which is not in that seat's hand — a declared " +
            "defender left the hand while it was defending (CR 7.3)", String(u));
  });

  /* ---- prompts ------------------------------------------------------ */
  if(game.prompt){
    const ps = game.prompt.side;
    if(ps !== 0 && ps !== 1)
      err("PROMPT-BAD-SIDE", "the open prompt is addressed to side " + ps + " — must be 0 or 1", "prompt.side");
  }
  if(game.promptQ && !Array.isArray(game.promptQ))
    err("PROMPTQ-SHAPE", "promptQ must be an array", "promptQ");

  /* ---- the game is over, or it is not ------------------------------- */
  sides.forEach((sd, si) => {
    if(sd.hp <= 0 && !game.over)
      warn("DEAD-BUT-RUNNING", "sides[" + si + "] is at " + sd.hp + " life but the game is not marked over", "hp");
  });

  return V;
}

/* Errors only — the set that means "a rule is being broken right now". */
const errors = game => check(game).filter(v => v.severity === "error");
const clean  = game => errors(game).length === 0;

function describe(violations){
  if(!violations.length) return "state is clean";
  return violations.map(v =>
    (v.severity === "error" ? "✗ " : "! ") + v.code + " — " + v.msg).join("\n");
}

/* For drills and for the trainer's dev guard: throw with a readable
   report rather than returning a list nobody looks at. */
function assertClean(game, label){
  const bad = errors(game);
  if(bad.length) throw new Error("invariant violation" + (label ? " after " + label : "") + ":\n" + describe(bad));
  return game;
}

return {CR_ZONES, LIST_ZONES, census, check, errors, clean, describe, assertClean};
});
