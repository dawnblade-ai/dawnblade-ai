/* BLAZE, FIREMIND — energy counters, and a cost coupled to the choice.

   "Whenever you opt, put energy counters on Blaze equal to the number of
    cards looked at this way.
    Once per Turn Instant - Remove X energy counters from Blaze: Banish a
    Wizard non-attack action card from your hand with an effect that deals
    arcane damage equal to X. You may play it this turn as though it were
    an instant." */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const P = require("../../engine/parser.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

/* answer every sheet with its default and pass until the chain is closed */
const settle = (c, n) => {
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){ n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0); continue; }
    if(n.pending) break;
    if(!n.pend && !(n.stack || []).length) break;
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return n;
};
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};

function built(c, k){
  const W = loadData();
  const h = W.HEROES.find(x => x.k === k);
  return B.buildSide(h, G.parseDeck(W.DECKS[k]), c.H.db(), {},
                     RNG.make("scene-" + k), {n: 0}).b;
}

module.exports = [

{
  name: "X is not a free variable — the CHOSEN card settles it",
  why: "v3.39 — X looks like the X-cost family this project refuses (Ice " +
       "Eternal), and it is not. The player picks a card and X is that " +
       "card's OWN arcane, so the coupling lives in the FILTER and the " +
       "price is settled by the choice; nothing asks for a number. And " +
       "`arcAmount` counts the UNCONDITIONAL ops only, because it IS the " +
       "price: Emeritus Scolding prints 4 with a conditional 6, and " +
       "charging 6 for a card that deals 4 is the wrong direction.",
  run(c){
    const b = built(c, "blaze");
    const pool = require("../../data/pool.js");
    const es = pool.find(x => x.name === "Emeritus Scolding");
    const card = {name: "Emeritus Scolding probe", pitch: es.pitch, tt: es.type_text,
                  ty: es.types, kw: es.card_keywords, tx: es.functional_text};
    return {
      "his energy passive is built": b.energyOnOpt,
      "his ability is built at all": !!b.HPOW,
      "…and it is an INSTANT":       !!(b.HPOW && b.HPOW._instant),
      "it spends counters, not resources": (b.HPOW || {}).cost,
      "Emeritus Scolding's PRICE is its unconditional arcane":
        P.arcAmount(card)
    };
  },
  want: {
    "his energy passive is built": true,
    "his ability is built at all": true,
    "…and it is an INSTANT": true,
    "it spends counters, not resources": 0,
    "Emeritus Scolding's PRICE is its unconditional arcane": 4
  }
},

{
  name: "a REORDER is not an opt, so it feeds him nothing",
  why: "v3.72 — Spire Sniping prints \"look at the top 2 cards of your " +
       "deck, then put them back IN ANY ORDER\". Opt lets you send cards " +
       "to the BOTTOM, so reading it as opt is wrong in both directions " +
       "at once: stronger, because a card could be buried — and it would " +
       "fire THIS hero's \"whenever you OPT\" energy trigger off a card " +
       "that does not opt. A card does not opt because it looks.",
  run(c){
    const pool = require("../../data/pool.js");
    const ss = pool.find(x => x.name === "Spire Sniping");
    const fx = P.fxParse({name: "Spire Sniping probe", pitch: ss.pitch,
                          tt: ss.type_text, ty: ss.types, kw: ss.card_keywords,
                          tx: ss.functional_text});
    const ops = JSON.stringify(fx.arsenalUp || fx.ops || []);
    return {
      "it emits a lookOrder op": /lookOrder/.test(ops),
      "…and never an opt":       !/\["opt"/.test(ops)
    };
  },
  want: {"it emits a lookOrder op": true, "…and never an opt": true}
},

/* ── P6 (v8.14): the lines WITNESS.md saw NEVER FIRE, forced at the table ── */

{
  name: "his ability, driven: Whisper's opt pays 4 energy, Emeritus Scolding is banished and cast as an instant",
  why: "P6 (the cold judge's REWORK: the first scene only INSPECTS the ability) — " +
       "\"Remove X energy counters from Blaze: Banish a Wizard non-attack action card " +
       "from your hand with an effect that deals arcane damage equal to X. You may " +
       "play it this turn as though it were an instant.\" Driven from a real opt: the " +
       "counters are spent, only a card worth X is offered, the banished card is cast " +
       "at 0 action points (an instant costs none, CR 8.1.6) and deals its 4, once per turn.",
  run(c){
    const deck = [1, 2, 3, 4, 5, 6].map(i => c.card("Voltic Bolt", 1, "d" + i));
    const g = c.acting(c.state({res: 9, ap: 1, deck, hand: [c.card("Whisper of the Oracle", 0, "w"),
      c.card("Emeritus Scolding", 1, "es"), c.card("Voltic Bolt", 1, "vb")]},
      {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c, "blaze"), {}]}));
    const n = settle(c, c.reduce(g, {t: "play", uid: "w", from: "hand"}, 0));
    const A = {t: "activate", from: "hero", uid: "hpow"};
    let m = c.reduce(n, A, 0);
    const offered = ((m.prompt || {}).cards || []).map(x => x.name);
    m = c.reduce(m, {t: "promptSel", i: offered.indexOf("Emeritus Scolding")}, 0);
    m = c.H.drain(c.reduce(m, {t: "promptConfirm"}, 0));
    const s = m.sides[0];
    const dry = Object.assign({}, m, {sides: m.sides.map((x, i) => i ? x : Object.assign({}, x, {ap: 0}))});
    const k = settle(c, c.reduce(dry, {t: "play", uid: "es", from: "banish"}, 0));
    return {
      "energy before / after":                 [n.sides[0].counters.hero.energy, s.counters.hero.energy],
      "offered for X = 4":                     offered,
      "banished from hand":                    s.banish.map(x => x.name),
      "a second use this turn: refused":       /spent/.test(String(c.J.legal(m, A, 0) || "")),
      "at 0 action points, a hand card: refused": !!c.J.legal(dry, {t: "play", uid: "vb", from: "hand"}, 0),
      "…the banished card is cast, and deals": 20 - k.sides[1].hp
    };
  },
  want: {
    "energy before / after": [4, 0],
    "offered for X = 4": ["Emeritus Scolding"],
    "banished from hand": ["Emeritus Scolding"],
    "a second use this turn: refused": true,
    "at 0 action points, a hand card: refused": true,
    "…the banished card is cast, and deals": 4
  }
},

{
  name: "Whisper of the Oracle opts 4, goes again, and puts 4 energy counters on Blaze",
  why: "P6 — \"Opt 4 / Go again\". The go again is a GAIN (CR 5.3.5) the witness " +
       "does not count as an op, so it is read off the action point the seat keeps; " +
       "his passive turns the four cards looked at into four energy counters.",
  run(c){
    const deck = [1, 2, 3, 4, 5, 6].map(i => c.card("Voltic Bolt", 1, "d" + i));
    const g = c.acting(c.state({res: 0, ap: 1, hand: [c.card("Whisper of the Oracle", 0, "w")], deck},
      {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c, "blaze"), {}]}));
    const s = settle(c, c.reduce(g, {t: "play", uid: "w", from: "hand"}, 0)).sides[0];
    return {"action points kept": s.ap, "energy counters": ((s.counters || {}).hero || {}).energy,
            "the deck keeps all six": s.deck.length};
  },
  want: {"action points kept": 1, "energy counters": 4, "the deck keeps all six": 6}
},

{
  name: "Aether Quickening surges only when MORE than 4 lands",
  why: "P6 — \"Deal 4 arcane damage to target hero. Surge - If this deals more than " +
       "4 damage, it gets go again.\" The pair either side of the threshold: 4 is " +
       "not more than 4; an amp of 1 makes it 5.",
  run(c){
    const cast = amp => {
      const g = c.acting(c.state({res: 9, ap: 1, amp, hand: [c.card("Aether Quickening", 1, "aq")]},
        {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3}));
      const n = settle(c, c.reduce(g, {t: "play", uid: "aq", from: "hand"}, 0));
      return [20 - n.sides[1].hp, n.sides[0].ap];
    };
    return {"no amp: [dealt, action points]": cast(0), "amp 1: [dealt, action points]": cast(1)};
  },
  want: {"no amp: [dealt, action points]": [4, 0], "amp 1: [dealt, action points]": [5, 1]}
},

{
  name: "Wounded Bull gets +1 only while its controller has less life than the opposing hero",
  why: "P6 — \"When this is played, if you have less {h} than an opposing hero, it " +
       "gets +1{p}.\" Equal life is not less: driven at 20 v 20 and 15 v 20.",
  run(c){
    const swing = hp => {
      const g = c.acting(c.state({res: 9, ap: 1, hp, hand: [c.card("Wounded Bull", 1, "wb")]},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      return 20 - settle(c, c.reduce(g, {t: "play", uid: "wb", from: "hand"}, 0)).sides[1].hp;
    };
    return {"level on life: damage": swing(20), "behind on life: damage": swing(15)};
  },
  want: {"level on life: damage": 7, "behind on life: damage": 8}
},

{
  name: "Look Tuff: pay {r} and it keeps its power; decline and it swings for one less",
  why: "P6 — \"When this attacks, it gets -1{p} unless you pay {r}.\" The witness " +
       "never saw the penalty because the AI always paid. The sheet is the " +
       "controller's (v5.24); both answers are driven to the damage step.",
  run(c){
    const swing = choice => {
      const g = c.acting(c.state({res: 4, ap: 1, hand: [c.card("Look Tuff", 1, "lt")]},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      let n = c.H.drain(c.reduce(g, {t: "play", uid: "lt", from: "hand"}, 0));
      const asked = !!(n.prompt && n.prompt.tag === "pay");
      n = c.reduce(c.reduce(n, {t: "promptChoose", choice}, 0), {t: "promptConfirm"}, 0);
      n = settle(c, n);
      return [asked, 20 - n.sides[1].hp, n.sides[0].res];
    };
    return {"pay: [asked, damage, {r} left]": swing("pay"), "decline: [asked, damage, {r} left]": swing("decline")};
  },
  want: {"pay: [asked, damage, {r} left]": [true, 8, 0], "decline: [asked, damage, {r} left]": [true, 7, 1]}
},

{
  name: "Blade Beckoner Boots and Gauntlets are worth +1 against a weapon attack, and only a weapon attack",
  why: "P6 (and J24) — \"This gets +1{d} while defending a weapon attack.\" A real " +
       "Dawnblade swing and a real Wounded Bull, each blocked by the piece and " +
       "followed to the damage step.",
  run(c){
    const block = (piece, weapon) => {
      const sw = gear(c, "Dawnblade", "sw"), pc = gear(c, piece, "pc");
      let n = c.acting(c.state({res: 9, ap: 1, gear: [sw], hand: [c.card("Wounded Bull", 1, "wb")]},
        {hp: 20, gear: [pc], hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      n = c.reduce(n, weapon ? {t: "activate", uid: "sw", from: "gear"} : {t: "play", uid: "wb", from: "hand"}, 0);
      let dv = null, done = false;
      for(let i = 0; i < 60 && !n.over; i++){
        if(n.step === "defend" && !done){ dv = c.J.defValueNow(n, 1, "pc"); n = c.reduce(n, {t: "defend", uid: "pc"}, 1); done = true; continue; }
        if(done && !n.pend && !(n.stack || []).length) break;
        const o = c.J.reduce(n, {t: "pass"}, n.priority);
        if(o.error) break;
        n = o.state;
      }
      return [dv, 20 - n.sides[1].hp];
    };
    return {
      "Boots v the 3-power sword: [worth, damage]":   block("Blade Beckoner Boots", true),
      "Boots v the 7-power Bull: [worth, damage]":    block("Blade Beckoner Boots", false),
      "Gauntlets v the sword: [worth, damage]":       block("Blade Beckoner Gauntlets", true),
      "Gauntlets v the Bull: [worth, damage]":        block("Blade Beckoner Gauntlets", false)
    };
  },
  want: {
    "Boots v the 3-power sword: [worth, damage]": [2, 1],
    "Boots v the 7-power Bull: [worth, damage]": [1, 6],
    "Gauntlets v the sword: [worth, damage]": [2, 1],
    "Gauntlets v the Bull: [worth, damage]": [1, 6]
  }
}

];
