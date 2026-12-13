/* BOLTYN — the soul, the sword, and a chain that spans three versions.
   His hero ability is still unread (FINISH.md P1); what is drilled here is
   the Sharpen -> Flurry -> extra-swing chain his deck is built around, and
   the prevention his Instant grants. */
/* P11 (WITNESS.md v7.97, "NEVER FIRED"): played for real through `c.drive` (runner.js), which now settles a charge
   cost from `o.charge`. `deskB` is Boltyn with {r} 9, one action point and an empty arsenal; `gearB` equips a piece the
   way the build does. ALREADY DRIVEN elsewhere, so only cited here: Gauntlets and Helm of Unity, Springboard
   Somersault (dorinthea.js). */
const deskB = (c, me, foe) => c.acting(c.state(
  Object.assign({name: "Boltyn", res: 9, ap: 1, hand: [], board: [], arsenal: null,
                 deck: [c.card("Nimblism", 1, "dk"), c.card("Nimblism", 1, "dk2")]}, me || {}),
  Object.assign({name: "Them", hp: 20, hand: [], board: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));
const gearB = (c, nm, uid) => {
  const B = require("../../engine/build.js");
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const PLAYB = (uid, from) => ({t: "play", uid, from: from || "hand"});

module.exports = [

{
  name: "Glisten splits its counters, and the end phase takes them back",
  why: "THE LAST DECK CARD IN THE POOL AT `tier: none` (v4.44), and the one " +
       "`tools/approx.js` record whose blocker was named correctly: an " +
       "ALLOCATOR. `pick` chooses a SET and a set cannot say \"two of these " +
       "on that one\", so read as a single target the card concentrates all " +
       "four on one weapon and a printed line of play is gone. The second " +
       "sentence is the half no parse assertion can see: it names \"weapons " +
       "you control\" evaluated WHEN THE TRIGGER FIRES, so a weapon equipped " +
       "afterwards is inside it — which is why the record lives on the SIDE " +
       "rather than being stamped on the cards the distribution touched.",
  run(c){
    const gl = Object.assign({}, c.card("Glisten", 1), {uid: 70});
    /* TWO WEAPONS, or the sheet never opens: with one candidate `ctrPut`
       takes its fast path and the whole allocator is untouched — the trap
       this scene's own drill walked into first (v3.62). Raydn is Boltyn's
       own printed weapon; Scorpio is in his gear list too. */
    const raydn = Object.assign({}, c.card("Raydn, Duskbane", 0), {uid: 71});
    const scorp = Object.assign({}, c.card("Scorpio, Comet Tail", 0), {uid: 72});
    let g = c.acting(c.state({res: 9, ap: 3, hand: [gl], gear: [raydn, scorp]},
      {hp: 20, hand: [], gear: []}, {actor: 0, turnPlayer: 0, turn: 3, seed: "glist"}));
    g = Object.assign({}, g, {builds: [{}, {}]});
    g = c.reduce(g, {t: "play", uid: 70, from: "hand"}, 0);
    const asked  = g.prompt ? g.prompt.cards.length : 0;
    const budget = g.prompt ? g.prompt.max : 0;
    /* A SPLIT, not a pile — two on each, which is the thing a `pick` cannot
       express at all. */
    for(const i of [0, 0, 1, 1]) g = c.reduce(g, {t: "promptSel", i}, 0);
    g = c.reduce(g, {t: "promptConfirm"}, 0);
    const ctr = g.sides[0].counters || {};
    const on = u => (ctr[u] || {}).pow || 0;
    const armed = (g.sides[0].ctrEnd || []).length;
    const E = require(require("path").join(__dirname, "..", "..", "engine", "effects.js"));
    const foe  = E.beginEndPhase(g, 1).game;
    const mine = E.beginEndPhase(g, 0).game;
    const after = u => ((mine.sides[0].counters || {})[u] || {}).pow || 0;
    return {
      "weapons offered the counters": asked,
      "the printed budget": budget,
      "counters on the first weapon": on(71),
      "counters on the second": on(72),
      "the wipe is armed": armed,
      "the OPPONENT's end phase leaves them": ((foe.sides[0].counters||{})[71]||{}).pow || 0,
      "after your own end phase": after(71) + after(72),
      "and the trigger is spent": (mine.sides[0].ctrEnd || []).length
    };
  },
  want: {
    "weapons offered the counters": 2,
    "the printed budget": 4,
    /* THE SPLIT IS THE CARD. Both at 2 is the answer a `pick` can never
       give; concentrating four on one is what the single-target reader
       would have done. */
    "counters on the first weapon": 2,
    "counters on the second": 2,
    "the wipe is armed": 1,
    "the OPPONENT's end phase leaves them": 2,
    "after your own end phase": 0,
    /* CONSUMED — left standing it wipes every end phase for the rest of
       the game, a one-turn drawback turned permanent (v3.66's stamp-clear
       one step up). */
    "and the trigger is spent": 0
  }
},

{
  name: "charging Banneret arms its delayed grant, and the next hit pays it",
  why: "v4.21 refused this card's line and RECORDED what it was waiting on — " +
       "\"the TRIGGER and the SCHEDULE, not the payload\". A recorded refusal " +
       "is a debt (v3.38) and v4.41 discharges it: `onChargeSoul` is " +
       "`boostBanish`'s shape one cost over (v3.56) and `hitNext` is the " +
       "delay. Before that the card read `tier: none` and did nothing at all; " +
       "before v4.21 it granted the 1{h} unconditionally ON PLAY.",
  run(c){
    const bann = c.card("Banneret of Salvation", 2, 80);
    const bolt = c.card("Bolt of Courage", 1, 81);
    /* Bolt of Courage prints "as an additional cost to play this, you MAY
       charge your hero's soul" — so the charge is a real OFFER (v4.33) and
       the scene has to ANSWER it rather than assuming it was taken.

       AND BOLT IS ITSELF AN ATTACK, which is what makes this fixture the
       whole route in one play: it charges Banneret as its own cost, and
       its own swing is then the "next time you hit". The first draft of
       this scene passed to resolution BEFORE reading the state and then
       reported the payout as "life gained at the moment of charging" —
       check your own fixture (v3.70), and read the board at the moment
       you mean to. */
    let g = c.acting(c.state({res: 9, ap: 3, hp: 18, hand: [bolt, bann]},
      {hp: 20, hand: [], gear: []}, {actor: 0, turnPlayer: 0, turn: 3, seed: "bann"}));
    g = Object.assign({}, g, {builds: [{}, {}]});
    g = c.reduce(g, {t: "play", uid: 81, from: "hand"}, 0);
    const offered = !!(g.pending && g.pending.kind === "charge");
    if(offered) g = c.reduce(g, {t: "charge", uid: 80}, 0);
    const inSoul  = g.sides[0].soul.some(x => x && x.uid === 80);
    const armed   = (g.sides[0].hitNext || []).length;
    const hpArmed = g.sides[0].hp;

    /* THE HIT. Banneret prints a BARE "the next time you hit" — no hero
       gate — so the connecting swing is what pays it. */
    g = c.passTo(g, "resolution");

    return {
      "the charge was OFFERED": offered ? 1 : 0,
      "Banneret reached the soul": inSoul ? 1 : 0,
      "delayed grants armed": armed,
      "life gained at the moment of charging": hpArmed - 18,
      "life gained when the swing HITS": g.sides[0].hp - hpArmed,
      "and the grant is spent": (g.sides[0].hitNext || []).length
    };
  },
  want: {
    "the charge was OFFERED": 1,
    "Banneret reached the soul": 1,
    "delayed grants armed": 1,
    /* NOTHING on the charge itself — that is v3.07's suspense bug, and
       exactly what this card did before v4.21 refused the line. */
    "life gained at the moment of charging": 0,
    "life gained when the swing HITS": 1,
    "and the grant is spent": 0
  }
},

{
  name: "Edict sharpens a sword, and the Flurry token lands",
  why: "v3.66 — Sharpen had a recorded ruling and no reader. The MPW103 " +
       "PRINTING carries the reminder text the database omits, and its " +
       "threshold differs by pitch (1/2/3), so a hardcoded number is right " +
       "for one printing and silently wrong for two.",
  run(c){
    const sword = {uid: 80, name: "Probe Sword", tt: "Warrior Weapon - Sword (2H)",
                   ty: ["Warrior", "Weapon"], kw: [], tx: "", power: 4, def: null,
                   pitch: 0, cost: 0, gi: 0};
    const edict = c.card("Edict of Steel", 1, 81);
    let g = c.acting(c.state({name: "Boltyn", hand: [edict], gear: [sword],
      board: [], counters: {}, res: 9, ap: 3, deck: [{uid: "d1", name: "T"}]},
      {name: "Them", deck: [{uid: "d2", name: "T2"}]},
      {actor: 0, turnPlayer: 0, turn: 4}));
    g = c.reduce(g, {t: "play", uid: 81, from: "hand"}, 0);
    return {
      "the sword takes a +1 power counter": (g.sides[0].counters[80] || {}).pow,
      "a Flurry token is on the board": (g.sides[0].board || []).some(b => /flurry/i.test(b.card.name)),
      "the counters are marked to expire": (g.sides[0].gear || []).some(x => x._powEnd === true)
    };
  },
  want: {
    "the sword takes a +1 power counter": 1,
    "a Flurry token is on the board": true,
    "the counters are marked to expire": true
  }
},

{
  name: "the blue Edict prints a threshold of 3, and one counter is not enough",
  why: "the printings genuinely differ. A scene written against the red face " +
       "alone passes with a hardcoded 1 — which is the whole reason to read " +
       "the number off the printed line.",
  run(c){
    const sword = {uid: 82, name: "Probe Sword", tt: "Warrior Weapon - Sword (2H)",
                   ty: ["Warrior", "Weapon"], kw: [], tx: "", power: 4, def: null,
                   pitch: 0, cost: 0, gi: 0};
    const edict = c.card("Edict of Steel", 3, 83);
    let g = c.acting(c.state({name: "Boltyn", hand: [edict], gear: [sword],
      board: [], counters: {}, res: 9, ap: 3, deck: [{uid: "d1", name: "T"}]},
      {name: "Them", deck: [{uid: "d2", name: "T2"}]},
      {actor: 0, turnPlayer: 0, turn: 4}));
    g = c.reduce(g, {t: "play", uid: 83, from: "hand"}, 0);
    return {
      "the counter still lands": (g.sides[0].counters[82] || {}).pow,
      "no token at 1 of 3":      (g.sides[0].board || []).some(b => /flurry/i.test(b.card.name))
    };
  },
  want: {"the counter still lands": 1, "no token at 1 of 3": false}
},

{
  name: "Flurry frees THAT weapon for one more swing",
  why: "v3.65 — the token's trigger names a route the reader could not " +
       "express, so Flurry read `tier: none` and did nothing. Its payload " +
       "turned out to be a mechanic already built: Dorinthea's " +
       "`weaponRefresh`, which lifts the once-per-turn allowance and nothing " +
       "else, so the extra swing still pays its printed cost.",
  run(c){
    const wpn = {uid: 84, name: "Probe Weapon", tt: "Warrior Weapon - Sword (2H)",
                 ty: ["Warrior", "Weapon"], tx: "", kw: [], power: 4, pitch: 0, cost: 0};
    const tok = c.card("Flurry", 0);
    const g = c.state({hand: [], board: [{card: Object.assign({}, tok, {uid: "t1"}),
                                          kind: "aura", uid: "t1"}],
                       res: 9, ap: 1, weaponUsed: {84: true, 85: true}},
                      {hp: 20}, {turn: 3});
    const out = c.exec(Object.assign({}, g, {builds: [{}, {}]}), wpn, "weapon", 0);
    return {
      "the token pops":              (out.sides[0].board || []).length,
      "the swung weapon is freed":   out.sides[0].weaponUsed[84],
      "the OTHER weapon stays spent": out.sides[0].weaponUsed[85]
    };
  },
  want: {"the token pops": 0, "the swung weapon is freed": undefined,
         "the OTHER weapon stays spent": true}
},

{
  name: "Toe the Line prevents damage, and the prevention mints the token",
  why: "v3.67 — plain ward was consumed in ONE place, `index.html`'s " +
       "`takeIt`. judge.js read `.ward` nowhere at all, so five pool cards " +
       "printing a prevention did nothing at the table. The rider cannot be " +
       "a `way:` condition: the prevention happens on a LATER resolution. " +
       "AND v5.06: \"the next time you would be dealt damage\" is ONE " +
       "event — a shield on `wardNext` carrying its own rider — not the " +
       "budget pool, which it used to soak hit after hit.",
  run(c){
    let g = c.state({res: 9, ap: 1}, {}, {actor: 0, turn: 3});
    g = c.ops(g, [["ward", 2, {until: "turn", next: true, ops: [["token", "flurry", 1, "self"]]}]], "Toe the Line");
    const held = (g.sides[0].wardNext || []).length;
    const out = c.J.withEffects(g, (fx, s) => fx.preventDamage(s, 0, 5, "a swing"));
    return {
      "the rider waits on its shield":  held,
      "the budget pool is untouched":   g.sides[0].ward || 0,
      "damage that gets through":       out.dealt,
      "damage prevented":               out.prevented,
      "a Flurry token is minted": (out.game.sides[0].board || []).some(b => /flurry/i.test(b.card.name)),
      "the shield is spent":            (out.game.sides[0].wardNext || []).length
    };
  },
  want: {"the rider waits on its shield": 1, "the budget pool is untouched": 0, "damage that gets through": 3,
         "damage prevented": 2, "a Flurry token is minted": true, "the shield is spent": 0}
},

{
  name: "a prevention that prevents nothing triggers nothing",
  why: "CR 7.5.5's shape. A swing blocked to nothing means the hero would " +
       "be dealt nothing, so the shield and its rider must still be waiting " +
       "— and this runs in the same state as the scene above, whose token " +
       "actually lands, or a negative observation passes by finding nothing. " +
       "Rewritten at v5.06: it read `wardRider`, which nothing writes any " +
       "more, and would have stayed green while measuring the fixture.",
  run(c){
    const g = c.state({wardNext: [{n: 2, src: "Toe the Line", ops: [["token", "flurry", 1, "self"]]}]},
                      {}, {actor: 0, turn: 3});
    const out = c.J.withEffects(g, (fx, s) => fx.preventDamage(s, 0, 0, "a swing"));
    return {
      "damage that gets through":  out.dealt,
      "a token was minted": (out.game.sides[0].board || []).some(b => /flurry/i.test(b.card.name)),
      "the shield still waits":    (out.game.sides[0].wardNext || []).length
    };
  },
  want: {"damage that gets through": 0, "a token was minted": false, "the shield still waits": 1}
},

{
  name: "his hero ability, both clauses — the soul pays and the buff lands",
  why: "v3.74 — his deck's five soul cards and both hero clauses are one " +
       "mechanic, and the hero read NOTHING: clause 1 had no passive and " +
       "clause 2 was refused on its cost (\"a soul banish nothing builds\", " +
       "recorded in a drill's own assertion text since v3.63).",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "boltyn");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.boltyn), c.H.db(), {},
                          RNG.make("scene-boltyn"), {n: 0}).b;
    /* CLAUSE 1 — two gates, both settled at the WALL. */
    const atkDef = {uid: 610, name: "Attack Blocker", tt: "Generic Action - Attack",
                    ty: ["Generic", "Action", "Attack"], pitch: 1, cost: 1,
                    power: 2, def: 3, tx: "", kw: []};
    const swing = charged => {
      const atk = c.card("Brutal Assault", 1, 600);
      const g = c.state({hand: [atk], res: 9, ap: 1}, {hand: [atkDef], hp: 20},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      if(charged) g.sides[0].hist = {...g.sides[0].hist, charged: 1};
      let n = c.exec(g, atk, "hand", 0);
      n = Object.assign({}, n, {stack: [...n.stack, {k: "def", uid: 610}]});
      return 20 - c.J.withEffects(n, (fx, st) => fx.resolveStack(st)).sides[1].hp;
    };
    /* CLAUSE 2 — the soul as a cost, and the action point it must NOT gain. */
    const atk = c.card("Brutal Assault", 1, 601);
    const soul = [{uid: 700, name: "Soul", tt: "Light Action", pitch: 1, tx: "", kw: []}];
    const g = c.state({hand: [atk], res: 9, ap: 1, soul, buffNext: 2}, {hp: 20},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    const before = c.exec(g, atk, "hand", 0);
    const after = c.exec(before, b.HPOW, "hero", 0);
    return {
      "he has a hero power at all":        !!b.HPOW,
      "it is an attack reaction":          c.P.abWindow(b.HPOW),
      "charged, an attack card defends":   swing(true),
      "…and uncharged it is one lower":   swing(false),
      "the soul pays for it":              after.sides[0].soul.length,
      "the attack goes again":             after.pend.ga,
      "and he gains NO action point":      after.sides[0].ap - before.sides[0].ap
    };
  },
  want: {
    "he has a hero power at all": true,
    "it is an attack reaction": "attack-reaction",
    "charged, an attack card defends": 4,
    "…and uncharged it is one lower": 3,
    "the soul pays for it": 0,
    "the attack goes again": true,
    "and he gains NO action point": 0
  }
}
,

{
  name: "Radiant Touch banishes itself, and the prevention lands",
  why: "v3.79 — it read tier `none` and BOTH halves already existed: the " +
       "`ward 2` payload since v3.67, the soul cost since v3.74. All that " +
       "refused was the cost prefix, because the anchor demanded the soul " +
       "be the WHOLE cost and the card prints \"banish THIS AND a card " +
       "from your soul\". The self-banish is the drawback and it has to " +
       "land: a prevention pool you can raise every turn for one soul " +
       "card is a different card.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const E = require("../../engine/effects.js");
    const RNG = require("../../engine/rng.js");
    const P = require("../../engine/parser.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const db = c.H.db();
    const h = W.HEROES.find(x => x.k === "boltyn");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.boltyn), db, {},
                          RNG.make("scene-rt"), {n: 0}).b;
    const rt = b.gear.find(g => /Radiant Touch/.test(g.name));
    const soul = {name: "Soul Card", uid: 700, pitch: 1, tt: "Generic Action",
                  ty: ["Generic", "Action"], kw: [], tx: ""};
    const fire = souls => {
      const g = c.state({gear: [rt], res: 9, ap: 1, hand: [], soul: souls},
                        {hp: 20, hand: []},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      const n = c.H.execute(g, rt.powCard, "hero", 0, {});
      return {n, end: E.beginEndPhase(n, 0, db).game};
    };
    const paid = fire([soul]);
    const broke = fire([]);
    return {
      "the cost it reads":            P.abSoulCost(rt.powCard) + " soul, self-banish "
                                       + P.abSelfBanish(rt.powCard),
      "prevention raised":            paid.n.sides[0].ward,
      "soul spent":                   paid.n.sides[0].soul.length,
      "the piece leaves the gear zone": !paid.end.sides[0].gear.some(x => x.uid === rt.uid),
      "…to BANISH, not the graveyard": (paid.end.sides[0].banish || [])
                                         .some(x => x.uid === rt.uid),
      "with an EMPTY soul it is inert": broke.n.sides[0].ward || 0,
      "…and the piece is NOT spent":  broke.n.sides[0].gear.some(x => x.uid === rt.uid)
    };
  },
  want: {
    "the cost it reads": "1 soul, self-banish true",
    "prevention raised": 2,
    "soul spent": 0,
    "the piece leaves the gear zone": true,
    "…to BANISH, not the graveyard": true,
    "with an EMPTY soul it is inert": 0,
    "…and the piece is NOT spent": true
  }
}
,

{
  name: "the Halo puts a card in the soul, and draws only for Light",
  why: "v4.01 — the ability had NO ROUTE: `parseHeroPower` refuses a line " +
       "whose payload has no reader, so build.js built the piece no " +
       "powCard and neither board could offer it. `moveCards` has routed " +
       "a pick to the soul since prompts.js was written — v3.47's shape, " +
       "third outing: reading the PAYLOAD is what creates the route. And " +
       "\"it\" is the card that was PUT, never the equipment (v2.33, " +
       "v3.47, v3.92 — fourth time), so the rider rides on the pick.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "boltyn");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.boltyn), c.H.db(), {},
                          RNG.make("scene-halo"), {n: 0}).b;
    const halo = b.gear.find(g => g.name === "Halo of Illumination");
    const put = (cls) => {
      const card = {name: cls + " Card", uid: "h1", pitch: 1, cost: 0,
        tt: cls + " Action", ty: [cls, "Action"], tx: "", kw: [], gkw: []};
      const top = {name: "Drawn", uid: "h2", pitch: 1, cost: 0, tt: "Generic Action",
                   ty: ["Generic", "Action"], tx: "", kw: [], gkw: []};
      let g = c.acting(Object.assign(
        c.state({name: "Boltyn", res: 9, ap: 1, hand: [card], deck: [top], soul: []},
                {name: "Bob", hp: 20}, {turn: 3}), {builds: [b, {}]}));
      g = c.ops(g, [["pickPrompt", {zone: "hand", to: "soul", min: 1, max: 1,
                                    classRider: {cls: "light", ops: [["draw", 1]]}}]],
                "Halo of Illumination");
      g = c.open(g.game || g);
      g = c.answer(g, 0);
      return {soul: g.sides[0].soul.length, hand: g.sides[0].hand.map(x => x.name).join(",")};
    };
    const light = put("Light"), plain = put("Generic");
    return {
      "the ability is built at all":        !!(halo && halo.powCard),
      "a Light card reaches the soul":      light.soul,
      "…and the rider draws":               light.hand,
      "a non-Light card reaches it too":    plain.soul,
      "…and draws nothing — only the DRAW is gated": plain.hand
    };
  },
  want: {
    "the ability is built at all": true,
    "a Light card reaches the soul": 1,
    "…and the rider draws": "Drawn",
    "a non-Light card reaches it too": 1,
    "…and draws nothing — only the DRAW is gated": ""
  }
}
,

{
  name: "charge is OFFERED now, and declining charges nothing",
  why: "\"As an additional cost to play this, YOU MAY charge your hero's " +
       "soul\" — and `execute` used to auto-pick from hand whenever the hand " +
       "was non-empty, so the printed choice was never offered and a card " +
       "left the hand on the engine's judgement. Upstream's own keyword.csv " +
       "spells the refusal out: \"You may elect to not pay the additional " +
       "cost of charge - however this would mean you did not charge.\" The " +
       "block's stated reason - \"the trainer has no prompt wired for a cost " +
       "paid before the card's own total is struck\" - stopped being true at " +
       "v4.27, which built exactly that for fusion. Bolt of Courage is the " +
       "sharpest: charged, it gets \"when this hits, draw a card\", so a " +
       "blocked swing paid a card for nothing. It is a COST, so being unable " +
       "to refuse is WEAKER than printed - the one-sided sweep is blind, and " +
       "all nine records read `tier: full` throughout (v4.33).",
  run(c){
    const swing = answer => {
      const atk   = c.card("Bolt of Courage", 1, "ch");
      const spare = c.card("Bolt of Courage", 3, "sp");
      let g = c.acting(c.state({name: "Boltyn", hand: [atk, spare], res: 9, ap: 3},
                               {name: "Them", hp: 20}, {turn: 3}));
      let n = c.reduce(g, {t: "play", uid: "ch", from: "hand"}, 0);
      const asked = !!(n.pending && n.pending.kind === "charge");
      if(asked) n = c.reduce(n, {t: "charge", uid: answer}, 0);
      for(let i = 0; i < 4 && n.pending; i++){
        const k = n.pending.kind;
        n = c.reduce(n, k === "boost" || k === "addPay" ? {t: k, yes: false}
                      : k === "fuse" ? {t: "fuse", uid: null}
                      : {t: "payConfirm"}, n.pending.seat);
      }
      return {asked, n};
    };
    const took = swing("sp"), declined = swing(null);
    return {
      "the offer is made at all":              took.asked,
      "taking it puts the CHOSEN card in the soul": took.n.sides[0].soul.map(x => x.uid).join(","),
      "…and hist.charged records it":          took.n.sides[0].hist.charged,
      "declining leaves the soul empty":       declined.n.sides[0].soul.length,
      "…and the card is still in hand":        declined.n.sides[0].hand.map(x => x.uid).join(","),
      "…and nothing was charged":              !declined.n.sides[0].hist.charged
    };
  },
  want: {
    "the offer is made at all": true,
    "taking it puts the CHOSEN card in the soul": "sp",
    "…and hist.charged records it": 1,
    "declining leaves the soul empty": 0,
    "…and the card is still in hand": "sp",
    "…and nothing was charged": true
  }
}


,

/* ------------------------------------------------------------------ *
 * V OF THE VANGUARD — a grant whose multiplier counts its OWN COST   *
 * ------------------------------------------------------------------ */
{
  name: "V of the Vanguard pumps the chain by the Light cards it charged",
  why: "Its clause read NOTHING and `tools/approx.js` named the wrong blocker "  +
       "(`charged-this-way-count`): it said the STANDING grant had no reader, "  +
       "and that reader has existed since v3.87 — whose own comment names this " +
       "card. What refused was the printed WORD ORDER, four words apart from "   +
       "Night's Embrace (v3.36: the database prints both spellings at once). "   +
       "The COUNT half was real — `fx.chargeCost.multi` read \"any number of "  +
       "times\" with no consumer, so the offer asked ONCE. Re-sabotage by "     +
       "moving the window to the end of the anchor, by dropping the for-each "   +
       "tail, or by not re-opening the offer after a pick.",
  run(c){
    const atk = c.card("V of the Vanguard", 2, "vov");
    const l1  = c.card("Bolt of Courage", 1, "l1");
    const l2  = c.card("Take Flight", 1, "l2");
    const gen = c.card("Brutal Assault", 1, "gn");
    /* charge the two LIGHT cards and leave the Generic one in hand — the row
       that separates a CLASS test from a bare count of charges. */
    let g = c.acting(c.state({name: "Boltyn", hand: [atk, l1, l2, gen], res: 9, ap: 3},
                             {name: "Them", hp: 20}, {turn: 3}));
    let n = c.reduce(g, {t: "play", uid: "vov", from: "hand"}, 0);
    const offers = [];
    for(let i = 0; i < 8 && n.pending && n.pending.kind === "charge"; i++){
      offers.push((n.pending.uids || []).join("|"));
      const pick = offers.length <= 2 ? n.pending.uids[0] : null;
      n = c.reduce(n, pick == null ? {t: "charge"} : {t: "charge", uid: pick}, 0);
    }
    for(let i = 0; i < 4 && n.pending; i++){
      const k = n.pending.kind;
      n = c.reduce(n, k === "boost" || k === "addPay" ? {t: k, yes: false}
                    : k === "fuse" ? {t: "fuse", uid: null}
                    : {t: "payConfirm"}, n.pending.seat);
    }
    /* PASS TO THE RESOLUTION STEP AND STOP THERE. One pass further the chain
       CLOSES and `closeChainGrants` correctly takes a "this combat chain"
       grant, so a drive to `!pend` reads an empty board and reports the
       feature missing (v4.41's own scene defect). */
    for(let i = 0; i < 40 && n.pend && n.step !== "resolution"; i++){
      const who = n.priority;
      if(who == null) break;
      n = c.reduce(n, {t: "pass"}, who);
    }
    const sd = n.sides[0];
    return {
      "the offer re-opens, shrinking each round": offers.join(" / "),
      "both Light cards reached the soul":        sd.soul.map(x => x.uid).sort().join(","),
      "the Generic card stayed in hand":          sd.hand.map(x => x.uid).join(","),
      "each charge was counted":                 sd.hist.charged,
      "the chain is still open at resolution":    n.step,
      "the grant is the printed pip TIMES the Light count": sd.atkBuff.map(b => b.amt).join(","),
      "…with the printed window":                sd.atkBuff.map(b => b.until).join(","),
      /* RULING (user, 2026-10-31): V's grant includes V itself. Printed 3. */
      "V itself deals its 3 plus the Light count": 20 - n.sides[1].hp
    };
  },
  want: {
    "the offer re-opens, shrinking each round": "l1|l2|gn / l2|gn / gn",
    "both Light cards reached the soul": "l1,l2",
    "the Generic card stayed in hand": "gn",
    "each charge was counted": 2,
    "the chain is still open at resolution": "resolution",
    "the grant is the printed pip TIMES the Light count": "2",
    "…with the printed window": "chain",
    "V itself deals its 3 plus the Light count": 5
  }
}
,

/* ---- v4.64 — ROARING BEAM: RETURN IT, THEN CHARGE -------------------- */
{
  name: "Roaring Beam comes home into an empty soul, and then charges it",
  why: "Its second clause read NOTHING — the soul gate, the return and the " +
       "charge each refused, and it is the pool's only record of all three. " +
       "The SBL032 printing is what says charge as an EFFECT means \"put a " +
       "card from your hand under your hero\" — mandatory, and after the " +
       "return, so the card just returned may be the one charged. And a " +
       "charge made this way is a CHARGE: Boltyn's own \"if you've charged " +
       "this turn\" must see it. Building it on the filing site found that a " +
       "transcended card was filed to the graveyard as well as flipped.",
  run(c){
    const atk = c.card("Raging Onslaught", 1, "atk1");
    const drive = soul => {
      c.P.fxReset();
      const rb = c.card("Roaring Beam", 2, "rb1");
      const g = Object.assign(c.state({res: 9, ap: 1, hand: [rb, c.card("Wounding Blow", 1, "w1")],
                                       soul: soul ? [c.card("Raging Onslaught", 2, "s1")] : []},
                                      {}, {turn: 3, actor: 0, turnPlayer: 0}),
        {phase: "action", step: "reaction", priority: 0, passed: [], stack: [], chain: [],
         pend: {card: atk, total: 5, by: 0, from: "hand"}});
      return c.exec(g, rb, "hand", 0, {});
    };
    const empty = drive(false), full = drive(true);
    const cand = (empty.prompt && empty.prompt.cards || []).map(x => x.uid).sort().join(",");
    const idx = (empty.prompt && empty.prompt.cards || []).findIndex(x => x.uid === "rb1");
    const after = c.answer(empty, idx);
    const has = (zone, g) => (g.sides[0][zone] || []).some(x => x.uid === "rb1");
    return {
      "empty soul: it is back in the hand":        has("hand", empty),
      "…and not in the graveyard as well":         has("grave", empty),
      "…and the charge offers it":                 cand,
      "charging it puts it under the hero":        has("soul", after),
      "…counted as a charge":                      after.sides[0].hist.charged,
      "a soul that holds a card: filed as usual":  has("grave", full),
      "…with nothing to charge":                   !!(full.prompt && full.prompt.charge),
      "the Courage token lands either way":
        [empty, full].every(g => g.sides[0].board.some(b => /courage/i.test(b.card.name)))
    };
  },
  want: {
    "empty soul: it is back in the hand": true,
    "…and not in the graveyard as well": false,
    "…and the charge offers it": "rb1,w1",
    "charging it puts it under the hero": true,
    "…counted as a charge": 1,
    "a soul that holds a card: filed as usual": true,
    "…with nothing to charge": false,
    "the Courage token lands either way": true
  }
}
,
{
  name: "\"if you've charged this turn\": Raydn and Valiant Thrust +3, Courageous Steelhand +3 to an attack",
  why: "P11 — Raydn, Duskbane (0) and Valiant Thrust (4): \"If you've charged this turn, this gets +3{p}.\" " +
       "Courageous Steelhand: \"If you've charged this turn, target attack gets +3{p}.\" — driven onto a plain " +
       "6-power Brutal Assault, which reads no charge of its own. Each swung unblocked with and without a charge " +
       "on the turn's record.",
  run(c){
    const H = ch => ({hist: {charged: ch}});
    const raydn = ch => c.drive(deskB(c, Object.assign({gear: [gearB(c, "Raydn, Duskbane", "rd")]}, H(ch))),
                                {t: "activate", uid: "rd", from: "gear"}).dmg;
    const valiant = ch => c.drive(deskB(c, Object.assign({hand: [c.card("Valiant Thrust", 1, "vt")]}, H(ch))), PLAYB("vt")).dmg;
    const steel = ch => {
      let n = c.reduce(deskB(c, Object.assign({hand: [c.card("Brutal Assault", 1, "ba"), c.card("Courageous Steelhand", 1, "st")]}, H(ch))),
                       PLAYB("ba"), 0);
      return c.drive(c.passTo(n, "reaction"), PLAYB("st")).dmg;
    };
    return {"Raydn: [no charge, charged]": [raydn(0), raydn(1)],
            "Valiant Thrust: [no charge, charged]": [valiant(0), valiant(1)],
            "Brutal Assault + Steelhand: [no charge, charged]": [steel(0), steel(1)]};
  },
  want: {"Raydn: [no charge, charged]": [0, 3],
         "Valiant Thrust: [no charge, charged]": [4, 7],
         "Brutal Assault + Steelhand: [no charge, charged]": [6, 9]}
},

{
  name: "Take Flight goes again only when it charges, and the yellow it charges lets Duty Bound Blitz in",
  why: "P11 — Take Flight: \"you may charge your hero's soul. If you've charged this turn, this gets go again.\" " +
       "Duty Bound Blitz: \"Play this only if a yellow card has been put into your soul this turn. Go again\". " +
       "Charging a yellow Bolt of Courage pays Take Flight's go again and opens the Blitz; declining ends the turn.",
  run(c){
    const hand = () => [c.card("Take Flight", 1, "tf"), c.card("Bolt of Courage", 2, "y"),
                        c.card("Duty Bound Blitz", 1, "db"), c.card("Nimblism", 3, "f")];
    const tf = c.drive(deskB(c, {hand: hand()}), PLAYB("tf"), {charge: ["y"]});
    const db = c.drive(tf.n, PLAYB("db"));
    const no = c.drive(deskB(c, {hand: hand()}), PLAYB("tf"));
    return {"charged: [action points, damage, soul]": [tf.ap, tf.dmg, tf.n.sides[0].soul.map(x => x.name).join(",")],
            "…then Duty Bound Blitz: [action points, damage]": [db.ap, db.dmg],
            "declined: [action points, damage]": [no.ap, no.dmg]};
  },
  want: {"charged: [action points, damage, soul]": [1, 4, "Bolt of Courage"],
         "…then Duty Bound Blitz: [action points, damage]": [1, 5],
         "declined: [action points, damage]": [0, 4]}
},

{
  name: "Beaming Bravado is +1 only when the card it charges is yellow",
  why: "P11 — \"you may charge your soul. If a yellow card is charged this way, this gets +1{p}.\" A 3-power " +
       "Beaming Bravado charging a yellow Bolt of Courage, a red one, and nothing.",
  run(c){
    const go = (pitch, charge) => {
      const r = c.drive(deskB(c, {hand: [c.card("Beaming Bravado", 1, "bb"), c.card("Bolt of Courage", pitch, "y")]}),
                        PLAYB("bb"), {charge});
      return [r.dmg, r.n.sides[0].soul.length];
    };
    return {"charging a yellow: [damage, soul]": go(2, ["y"]), "charging a red": go(1, ["y"]), "charging nothing": go(2, [])};
  },
  want: {"charging a yellow: [damage, soul]": [4, 1], "charging a red": [3, 1], "charging nothing": [3, 0]}
},

{
  name: "every plain \"Go again\" in his deck hands the action point back",
  why: "P11 — Flat Trackers (\"Destroy this: Create an Agility token. Go again\"), Garland of Spring (\"Destroy " +
       "this: Gain {r}. Go again\", from 0{r}) and Edict of Steel (Sharpen, with Raydn to target) at one action point.",
  run(c){
    const ft = c.drive(deskB(c, {gear: [gearB(c, "Flat Trackers", "ft")]}), {t: "activate", uid: "ft", from: "gear"});
    const gs = c.drive(deskB(c, {res: 0, gear: [gearB(c, "Garland of Spring", "gs")]}), {t: "activate", uid: "gs", from: "gear"});
    const ed = c.drive(deskB(c, {gear: [gearB(c, "Raydn, Duskbane", "rd")], hand: [c.card("Edict of Steel", 1, "x")]}), PLAYB("x"));
    return {"Flat Trackers: [action points, board, still worn]": [ft.ap, ft.n.sides[0].board.map(b => b.card.name).join(","), ft.n.sides[0].gear.length],
            "Garland of Spring: [action points, resources, still worn]": [gs.ap, gs.n.sides[0].res, gs.n.sides[0].gear.length],
            "Edict of Steel: [action points, Raydn's +1 counters]": [ed.ap, (ed.n.sides[0].counters.rd || {}).pow]};
  },
  want: {"Flat Trackers: [action points, board, still worn]": [1, "Agility", 0],
         "Garland of Spring: [action points, resources, still worn]": [1, 1, 0],
         "Edict of Steel: [action points, Raydn's +1 counters]": [1, 1]}
}

];
