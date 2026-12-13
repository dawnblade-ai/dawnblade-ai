/* GRAVY BONES — the ability that was INERT, and the drawback that is the
   whole reason watery grave's ruling exists.

   "If a blue card has been put into your graveyard this turn, you may
    play cards with watery grave from your graveyard."

   The upside was live long before the drawback: he replays allies out of
   the graveyard, and until v3.01 nothing turned a dead ally face-down, so
   six allies were an infinite loop. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const E = require("../../engine/effects.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");


/* P9 helpers (the P8 recipe). `run` plays or activates one thing for seat 0 and runs the stack, every sheet
   (first answer) and any chain to its end, seat 1 declaring `blocks` at the defend step; `gear` equips a piece
   the way the build does. ALREADY DRIVEN elsewhere, so only cited here (P9, WITNESS.md): Cutty Shark's
   go-again ability (test/allyability.test.js), Back Alley Breakline (azalea.js), Flying High (viserai.js). */
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const run = (c, g, A, blocks) => {
  const hp0 = g.sides[1].hp;
  let n = c.reduce(g, A, 0), done = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const x = c.J.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0);
      n = x.error ? c.answer(n, 0) : x.state;
      continue;
    }
    if(n.step === "defend" && !done){
      for(const u of blocks || []) n = c.reduce(n, {t: "defend", uid: u}, 1);
      done = true; continue;
    }
    if(!n.pend && !(n.stack || []).length && (done || n.step === "layer" || n.step == null)) break;
    const x = c.J.reduce(n, {t: "pass"}, n.priority);
    if(x.error) break;
    n = x.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp};
};
/* his table: `me` over a Gravy with {r} 9 and one action point, a foe at 20 */
const table = (c, me, foe) => c.acting(c.state(
  Object.assign({name: "Gravy Bones", res: 9, ap: 1, hand: [], board: [], deck: [c.card("Saltwater Swell", 1, "dk")]}, me || {}),
  Object.assign({name: "Them", hp: 20, hand: [], board: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));

function built(c, k){
  const W = loadData();
  const h = W.HEROES.find(x => x.k === k);
  return B.buildSide(h, G.parseDeck(W.DECKS[k]), c.H.db(), {},
                     RNG.make("scene-" + k), {n: 0}).b;
}

module.exports = [

{
  name: "the watery-grave cost is a real CHOICE, and it pays only when it lands",
  why: "v3.90 — Jittery Bones read NOTHING and Washed Up Wave read `part`. " +
       "Both print the SAME modal optional cost with different triggers and " +
       "different payloads, so one reader closes both. `fx.optCost` " +
       "describes ONE cost with a zone and a filter and cannot say \"either " +
       "of these two different things\"; reading it as a plain discard " +
       "deletes a printed line of play, because milling is the branch you " +
       "take when your hand holds nothing with the keyword.",
  run(c){
    c.H.db(); c.P.fxReset();
    const jb = c.card("Jittery Bones", 3, 1001);
    const wg = c.card("Barnacle", 0, 1010);
    const plain = c.card("Wounding Blow", 1, 1011);
    const play = (mode, top, hand) => {
      const g = c.state({hand: [jb, ...(hand || [])], res: 9, ap: 1,
                         deck: [top, Object.assign({}, plain, {uid: 1099})]},
                        {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
      const out = c.exec(g, jb, "hand", 0, {});
      let n = c.open(out.game || out) || (out.game || out);
      if(!n.prompt) return {err: "no sheet"};
      n = mode === "decline"
        ? c.reduce(n, {t: "promptDecline"}, n.prompt.side)
        : c.reduce(n, {t: "promptChoose", choice: mode}, n.prompt.side);
      n = c.reduce(n, {t: "promptConfirm"}, 0);
      return {ga: !!(n.pend && n.pend.ga), deck: n.sides[0].deck.length,
              grave: n.sides[0].grave.map(x => x.name).join(","),
              gy: (n.sides[0].grave[0] || {})._gy};
    };
    const milled  = play(1, Object.assign({}, wg, {uid: 1020}));
    const missed  = play(1, Object.assign({}, plain, {uid: 1021}));
    const declined = play("decline", Object.assign({}, wg, {uid: 1022}));
    const fromHand = play(0, Object.assign({}, plain, {uid: 1023}),
                          [Object.assign({}, wg, {uid: 1024})]);
    return {
      "what the card asks for":        JSON.stringify(c.P.fxParse(jb).millCost),
      "mill a watery-grave card":      milled.grave,
      "…and it goes again":            milled.ga,
      /* THE GRANT REACHES THE LINK, not just a local (v3.62) — this sheet
         is answered AFTER the attack is already on the chain. */
      "…turn-stamped in the graveyard": milled.gy,
      "mill an ordinary card":         missed.ga,
      /* DECLINING SPENDS NOTHING. A "you may" that cannot be refused is
         stronger than printed — v2.04's free-ability rule, read from the
         other end. */
      "declining leaves the deck alone": declined.deck,
      "…and grants nothing":            declined.ga,
      /* THE DISCARD BRANCH IS A REAL SECOND MODE: the card in HAND was
         spent and the deck is untouched. */
      "discard from hand instead":      fromHand.grave,
      "…deck untouched":                fromHand.deck,
      "…and it goes again":             fromHand.ga
    };
  },
  want: {
    "what the card asks for": "{\"trigger\":\"attacks\",\"kw\":\"watery grave\",\"ops\":[[\"ga\"]]}",
    "mill a watery-grave card": "Barnacle",
    "…and it goes again": true,
    "…turn-stamped in the graveyard": 3,
    "mill an ordinary card": false,
    "declining leaves the deck alone": 2,
    "…and grants nothing": false,
    "discard from hand instead": "Barnacle",
    "…deck untouched": 2,
    "…and it goes again": true
  }
},

{
  name: "his ability costs a Gold — and the Gold really leaves the board",
  why: "v3.86 — `parseHeroPower` refuses any activation cost containing " +
       "\"destroy\" unless it destroys THIS, so `build.js` built him NO " +
       "powCard at all and neither board could offer the ability. His deck " +
       "read in full while his hero did nothing. Measured across all 797 " +
       "records: 39 print a destroy in an activation cost and 38 of them " +
       "destroy the source — his is the only one that names a card " +
       "somewhere else, which is why the shape is NAMED rather than the " +
       "guard widened.",
  run(c){
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "gravy");
    const hd = W.HEROES.find(x => x.k === "dorinthea");
    const ctr = {n: 0};
    let rng = RNG.make("scene-gravy-cost");
    const b0 = B.buildSideDefault(h, G.parseDeck(W.DECKS.gravy), c.H.db(), rng, ctr);
    rng = b0.rng;
    const b1 = B.buildSideDefault(hd, G.parseDeck(W.DECKS.dorinthea), c.H.db(), rng, ctr);
    const g0 = c.J.newMatch({builds: [b0.b, b1.b], names: [h.n, hd.n],
      heroKeys: ["gravy", "dorinthea"], rng: b1.rng, first: 0, tokSeq: ctr.n});
    const gold = Object.assign({}, c.card("Gold", 0), {uid: "tokGOLD"});
    const withGold = Object.assign({}, g0, {turn: 4, sides: g0.sides.map((s, i) =>
      i === 0 ? Object.assign({}, s, {board: [{uid: "tokGOLD", kind: "item",
                                              spent: false, card: gold}]}) : s)});
    /* WITH NO GOLD IT IS REFUSED, and refused BEFORE he taps — a cost is a
       legality (v3.11), or the player pays for a play the rules never
       allowed. */
    const broke = c.J.legal(g0, {t: "activate", from: "hero", uid: "hpow"}, 0);
    const hand0 = withGold.sides[0].hand.length;
    /* "…then discard a card" is HIS choice since v4.81 — the sheet opens,
       and the scene answers it, which is the route a player takes. */
    const n = c.answer(c.reduce(withGold, {t: "activate", from: "hero", uid: "hpow"}, 0), 0);
    const gv = n.sides[0].grave;
    return {
      "the cost names the card it destroys": c.P.abDestroyBoard(b0.b.HPOW),
      "with no Gold it is refused":          /Gold/.test(String(broke || "")),
      "…and asking does not tap him":        g0.sides[0].heroTapped,
      "the Gold leaves the arena":           (n.sides[0].board || []).length,
      /* A GOLD IS A TOKEN, so it ceases to exist rather than reaching the
         graveyard (v5.16). This used to want it there, turn-stamped. */
      "…and ceases to exist — no Gold is filed": gv.filter(x => x.name === "Gold").length,
      "he drew one and discarded one":       n.sides[0].hand.length - hand0,
      "the {t} is charged":                  n.sides[0].heroTapped,
      /* AN INSTANT COSTS NO ACTION POINT (CR 8.1.6). */
      "action points spent":                 withGold.sides[0].ap - n.sides[0].ap,
      /* THE COST IS PAID FIRST — and with a token Gold nothing is filed to
         order, so `test/gravy.test.js` drives that with a non-token Gold.
         What is filed here is the discard alone. */
      "only the discard reached the graveyard": gv.length - withGold.sides[0].grave.length,
      "the board is clean":                  require("../../engine/invariants.js").errors(n).length
    };
  },
  want: {
    "the cost names the card it destroys": "Gold",
    "with no Gold it is refused": true,
    "…and asking does not tap him": false,
    "the Gold leaves the arena": 0,
    "…and ceases to exist — no Gold is filed": 0,
    "he drew one and discarded one": 0,
    "the {t} is charged": true,
    "action points spent": 0,
    "only the discard reached the graveyard": 1,
    "the board is clean": 0
  }
},

{
  name: "an ally that dies is turned FACE DOWN — it cannot be replayed",
  why: "The blind spot at its purest (v3.00). Watery grave was filed as a " +
       "keyword `noop` while its UPSIDE was live and its DRAWBACK was not, " +
       "so Gravy Bones replayed the same six allies out of his graveyard " +
       "forever. `failstates.js` holds a DRAWBACK to a higher bar than an " +
       "upside for exactly this reason: half a keyword is fine for a bonus " +
       "and is the wrong shape for a penalty.",
  run(c){
    const b = built(c, "gravy");
    const oy = b.deck.find(x => /Oysten/.test(x.name));
    const ally = Object.assign({}, oy, {uid: 980});
    const g = c.state({board: [{uid: 980, kind: "ally", spent: false, life: 1, card: ally}],
                       res: 9, ap: 1, hand: [], grave: []},
                      {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    const out = G.damageAlly(g, 0, 980, 5);
    const n = out.game;
    const corpse = (n.sides[0].grave || []).find(x => x.uid === 980);
    return {
      "it prints watery grave":       /watery grave/i.test(ally.tx || ""),
      "killed, it leaves the board":  (n.sides[0].board || []).length,
      "…and reaches the graveyard":   !!corpse,
      "…FACE DOWN, so it cannot be replayed": !!(corpse && corpse._fd),
      "the feed says so":             (out.msgs || []).some(m => /face-down/i.test(m))
    };
  },
  want: {
    "it prints watery grave": true,
    "killed, it leaves the board": 0,
    "…and reaches the graveyard": true,
    "…FACE DOWN, so it cannot be replayed": true,
    "the feed says so": true
  }
},

{
  name: "…and its death trigger still pays out",
  why: "v3.46 — Oysten's is the pool's ONLY death trigger, and it was " +
       "unreachable until allies could attack (v3.44) and be attacked " +
       "(v3.45). The Gold belongs to the ally's CONTROLLER, not to " +
       "whoever shot it down: inside a combat link the actor is the " +
       "ATTACKER, so `allyDeath` borrows the controller's seat and GIVES " +
       "IT BACK — a body that leaves the actor moved corrupts every rule " +
       "after it in the same resolution.",
  run(c){
    const b = built(c, "gravy");
    const oy = b.deck.find(x => /Oysten/.test(x.name));
    /* the ATTACKER is seat 1; the ally is seat 0's */
    const g = c.state({board: [], res: 9, ap: 1, hand: []}, {hp: 20, board: []},
                      {actor: 1, turnPlayer: 1, turn: 3, builds: [b, b]});
    const out = c.H.fx(g, (fx, n) => ({game: fx.allyDeath(n, oy, 0).game}));
    const n = out.game || out;
    return {
      "the Gold lands on the ally's controller": (n.sides[0].board || [])
        .filter(e => /Gold/.test((e.card || {}).name || "")).length,
      "…and NOT on the attacker who shot it":   (n.sides[1].board || []).length,
      "the actor is handed back":               n.actor
    };
  },
  want: {
    "the Gold lands on the ally's controller": 1,
    "…and NOT on the attacker who shot it": 0,
    "the actor is handed back": 1
  }
},

{
  name: "the two Loot cards grant a TWO-SENTENCE ability, and the second is a gate",
  why: "v3.95 — v3.45 built the rider-only grant reader and recorded why " +
       "these two still refused: handed both sentences at once, " +
       "`classifyClause` reads ONE and drops the other INCONSISTENTLY — " +
       "Loot the Hold gave the discard and lost the Gold, Loot the " +
       "Arsenal gave the GOLD and lost the destroy it is printed to pay " +
       "for, which is the reward without the cost. Claiming half is worse " +
       "than claiming nothing (v2.29). The sentences are split now and " +
       "the second rides as `way:took`, because an empty hand discards " +
       "nothing and an empty arsenal destroys nothing — the rider is the " +
       "whole difference.",
  run(c){
    const P = require("../../engine/parser.js");
    const junk = (nm, uid) => ({name: nm, uid, pitch: 1, cost: 0, power: 3,
      tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: [], gkw: []});
    const play = (nm, foe) => {
      P.fxReset();
      const loot = Object.assign(c.card(nm, 3), {uid: "loot1"});
      const ally = Object.assign(c.card("Swabbie", 2), {uid: "ally1"});
      const g = Object.assign(c.state(
        {name: "Alice", hand: [loot], res: 9, ap: 2,
         board: [{uid: "ally1", kind: "ally", spent: false, card: ally}]},
        Object.assign({name: "Bob", hp: 20}, foe), {turn: 3, turnPlayer: 0}),
        {phase: "action", step: "layer"});
      g.builds = [{}, {}];
      const o1 = c.exec(g, loot, "hand", 0, {});
      const n1 = o1.game || o1;
      const entry = n1.sides[0].board.find(b => b.uid === "ally1");
      const o2 = c.exec(Object.assign({}, n1, {promptQ: [], prompt: null}), entry.card, "ally", 0, {});
      const n2 = o2.game || o2;
      if(!n2.pend) return {gold: -1, played: n1};
      const r = c.J.withEffects(n2, (fx, m) => {
        const x = fx.linkPayload(m, {total: m.pend.total, pumps: 0, heroHit: true});
        return x.game || x;
      });
      const out = r.game || r;
      return {gold: (out.sides[0].board || []).filter(b => b.card.name === "Gold").length,
              foeHand: (out.sides[1].hand || []).length,
              foeArs: out.sides[1].arsenal ? 1 : 0,
              played: n1};
    };
    const holdFull = play("Loot the Hold", {hand: [junk("Junk", "j1")]});
    const holdNone = play("Loot the Hold", {hand: []});
    const arsFull  = play("Loot the Arsenal", {arsenal: junk("Set", "s1")});
    const arsNone  = play("Loot the Arsenal", {arsenal: null});
    return {
      "a hand to take from pays the Gold":       holdFull.gold,
      "…and they really did discard":            holdFull.foeHand,
      "an EMPTY hand pays nothing":              holdNone.gold,
      "an arsenal to take pays the Gold":        arsFull.gold,
      "…and it really was destroyed":            arsFull.foeArs,
      "an EMPTY arsenal pays nothing":           arsNone.gold,
      "and NOTHING fires when the card is played": (holdFull.played.sides[1].hand || []).length
    };
  },
  want: {
    "a hand to take from pays the Gold": 1,
    "…and they really did discard": 0,
    "an EMPTY hand pays nothing": 0,
    "an arsenal to take pays the Gold": 1,
    "…and it really was destroyed": 0,
    "an EMPTY arsenal pays nothing": 0,
    "and NOTHING fires when the card is played": 1
  }
}
,

{
  name: "the Compass hands back an action point, once a turn",
  why: "v4.01 — \"The first card with watery grave you play from your " +
       "graveyard each turn gets go again.\" It read `skip` and did " +
       "NOTHING: three pool records print \"the first … each turn\" and the " +
       "other two are Briar's and Dorinthea's HERO passives, both built. " +
       "All six watery-grave records are HIS ALLIES, so this is an action " +
       "point on the play he makes most — and they are NON-ATTACKS, which " +
       "is why the grant is read before the attack/non-attack split.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const S = require("../../engine/sides.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "gravy");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.gravy), c.H.db(), {},
                          RNG.make("scene-compass"), {n: 0}).b;
    const compass = b.gear.find(g => g.name === "Compass of Sunken Depths");
    const replay = (gear, hist) => {
      const ally = Object.assign({}, c.card("Barnacle", 2), {uid: "al1"});
      let g = c.acting(Object.assign(
        c.state({name: "Gravy", res: 9, ap: 1, gear, grave: [ally],
                 hist: Object.assign({}, S.freshHist(), hist || {})},
                {name: "Bob", hp: 20}, {turn: 3}), {builds: [b, {}]}));
      const out = c.exec(g, ally, "grave", 0);
      const n = out.game || out;
      return {ap: n.sides[0].ap, spent: (n.sides[0].hist.gyFirstKw || []).length};
    };
    const first  = replay([compass], {});
    const second = replay([compass], {gyFirstKw: ["watery grave"]});
    const bare   = replay([], {});
    return {
      "his loadout takes the Compass":             !!compass,
      "the first ally out of the graveyard keeps the point": first.ap,
      "…and the turn records the grant spent":     first.spent,
      "the second pays for itself":                second.ap,
      "and with no Compass equipped, neither does the first": bare.ap
    };
  },
  want: {
    "his loadout takes the Compass": true,
    "the first ally out of the graveyard keeps the point": 1,
    "…and the turn records the grant spent": 1,
    "the second pays for itself": 0,
    "and with no Compass equipped, neither does the first": 0
  }
},

{
  name: "Mournful Casket is worth +1 once an ally has gone to his graveyard THIS turn",
  why: "P9 — \"If an ally has been put into your graveyard this turn, this gets +1{d}.\" The condition was read " +
       "and answered false everywhere (`defCondMet` had no turn to compare the graveyard's stamp with). A real " +
       "Wounded Bull into the casket: no ally, an ally stamped last turn, an ally stamped this turn. Temper: the " +
       "worn piece survives a block for 2 (its +1 holds it up as the chain closes) and for 1 it does not.",
  run(c){
    const block = stamp => {
      const ally = Object.assign(c.card("Barnacle", 1, "al"), stamp == null ? {} : {_gy: stamp});
      let n = table(c, {hand: [c.card("Wounded Bull", 1, "wb")]},
                    {name: "Gravy Bones", gear: [gear(c, "Mournful Casket", "mc")], grave: stamp == null ? [] : [ally]});
      let dv = null;
      n = c.reduce(n, {t: "play", uid: "wb", from: "hand"}, 0);
      for(let i = 0; i < 60 && !n.over; i++){
        if(n.step === "defend" && dv == null){ dv = c.J.defValueNow(n, 1, "mc"); n = c.reduce(n, {t: "defend", uid: "mc"}, 1); continue; }
        if(dv != null && !n.pend && !(n.stack || []).length) break;
        const o = c.J.reduce(n, {t: "pass"}, n.priority);
        if(o.error) break;
        n = o.state;
      }
      return [dv, 20 - n.sides[1].hp, (n.sides[1].gear || []).some(x => x && x.uid === "mc" && !x.destroyed)];
    };
    return {"no ally in the graveyard: [worth, damage, casket still on]": block(null),
            "an ally put there LAST turn": block(2),
            "an ally put there THIS turn": block(3)};
  },
  want: {"no ally in the graveyard: [worth, damage, casket still on]": [1, 6, false],
         "an ally put there LAST turn": [1, 6, false],
         "an ally put there THIS turn": [2, 5, true]}
},

{
  name: "High Tide: Battalion Barque +2 and Swiftwater Sloop's go again, at 2 blue cards in the pitch zone and not at 1",
  why: "P9 — \"High Tide - If there are 2 or more blue cards in your pitch zone, this gets +2{p}\" (Barque) and " +
       "\"...this gets go again\" (Sloop). The pitch zone is set before the play and nothing is pitched to pay " +
       "({r} 9), so the count is exactly the one named.",
  run(c){
    const blue = i => c.card("Saltwater Swell", 3, "pb" + i), red = c.card("Saltwater Swell", 1, "pr");
    const go = (nm, pitch) => {
      const r = run(c, table(c, {hand: [c.card(nm, 1, "x")], pitch}), {t: "play", uid: "x", from: "hand"});
      return [r.dmg, r.n.sides[0].ap];
    };
    return {"Barque, 2 blue: [damage, ap]": go("Battalion Barque", [blue(1), blue(2)]),
            "Barque, 1 blue and a red": go("Battalion Barque", [blue(1), red]),
            "Sloop, 2 blue": go("Swiftwater Sloop", [blue(1), blue(2)]),
            "Sloop, 1 blue and a red": go("Swiftwater Sloop", [blue(1), red])};
  },
  want: {"Barque, 2 blue: [damage, ap]": [9, 0],
         "Barque, 1 blue and a red": [7, 0],
         "Sloop, 2 blue": [6, 1],
         "Sloop, 1 blue and a red": [6, 0]}
},

{
  name: "every \"Go again\" in his deck hands the action point back — eight actions, Limpit's attack, two pieces",
  why: "P9 — WITNESS.md (v7.97) lists these \"Go again\" lines as never fired. Each is played (or activated) " +
       "for real at one action point and the point is read after its chain or stack is done. Limpit's go again " +
       "is its ATTACK's; Carrion Crown discards an ally and draws; Mage Master Boots costs {r}.",
  run(c){
    const out = {};
    for(const nm of ["Golden Tipple", "Saltwater Swell", "Avast Ye!", "Loot the Arsenal", "Loot the Hold",
                     "Murderous Rabble", "Portside Exchange", "Yo Ho Ho!"])
      out[nm + ": action points after"] = run(c, table(c, {hand: [c.card(nm, 1, "x"), c.card("Saltwater Swell", 3, "h2")]}),
                                              {t: "play", uid: "x", from: "hand"}).n.sides[0].ap;
    const lp = c.card("Limpit, Hop-a-long", 1);
    const lim = run(c, table(c, {res: 3, board: [{uid: 60, kind: "ally", card: Object.assign({}, lp, {uid: 60}), life: +lp.life || 1, spent: false}]}),
                    {t: "activate", uid: 60});
    out["Limpit attacks: [ap, damage]"] = [lim.n.sides[0].ap, lim.dmg];
    const cr = run(c, table(c, {res: 3, gear: [gear(c, "Carrion Crown", "cc")], hand: [Object.assign(c.card("Barnacle", 1, "b1"), {_kh: true})]}),
                   {t: "activate", uid: "cc", from: "gear"}).n.sides[0];
    out["Carrion Crown: [ap, hand]"] = [cr.ap, cr.hand.map(x => x.uid).join(",")];
    const mb = run(c, table(c, {res: 3, gear: [gear(c, "Mage Master Boots", "mb")]}), {t: "activate", uid: "mb", from: "gear"}).n.sides[0];
    out["Mage Master Boots: [ap, {r} left]"] = [mb.ap, mb.res];
    return out;
  },
  want: {"Golden Tipple: action points after": 1, "Saltwater Swell: action points after": 1,
         "Avast Ye!: action points after": 1, "Loot the Arsenal: action points after": 1,
         "Loot the Hold: action points after": 1, "Murderous Rabble: action points after": 1,
         "Portside Exchange: action points after": 1, "Yo Ho Ho!: action points after": 1,
         "Limpit attacks: [ap, damage]": [1, 2], "Carrion Crown: [ap, hand]": [1, "dk"],
         "Mage Master Boots: [ap, {r} left]": [1, 2]}
}

];
