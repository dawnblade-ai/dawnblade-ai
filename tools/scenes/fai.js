/* FAI — "You may start the game with a Phoenix Flame in your graveyard."

   BOTH of his clauses landed at v3.86 and neither was the ability's
   payload: the graveyard PICK has read for versions. What refused was
   everything around it — he opened with an empty graveyard, so the return
   had nothing to fetch until he had drawn and spent a Phoenix Flame, and
   the discount was simply dropped, so the ability cost 3 on the turn its
   whole point is that it costs 0.

   The rest pin EPHEMERAL, which his deck is the only user of — and which
   was being read three different ways across two files, two of them
   against reminder text the database has never carried. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const P = require("../../engine/parser.js");
const S = require("../../engine/sides.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

/* P9 helpers (the P8 recipe). `sceneRun` plays or activates one thing for seat 0 and runs the stack, every
   sheet (first answer) and any chain to its end; `table` is Fai with {r} 9 and one action point; `gear` equips
   a piece the way the build does; `atLinks` executes an attack as the (k+1)th link behind k Draconic ones.
   ALREADY DRIVEN elsewhere, so only cited here (P9, WITNESS.md): Blade Beckoner Helm and Hot on Their Heels'
   mark (bravo.js), Scar for a Scar and Nip at the Heels (dorinthea.js); Lava Burst, Enflame the Firebrand,
   Salt the Wound, Mounting Anger's and Rising Resentment's riders (this file). */
const sceneRun = (c, g, A) => {
  const hp0 = g.sides[1].hp;
  let n = c.reduce(g, A, 0);
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const x = c.J.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0);
      n = x.error ? c.answer(n, 0) : x.state;
      continue;
    }
    if(!n.pend && !(n.stack || []).length && (n.step === "layer" || n.step == null)) break;
    const x = c.J.reduce(n, {t: "pass"}, n.priority);
    if(x.error) break;
    n = x.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp};
};
const table = (c, me) => c.acting(c.state(
  Object.assign({name: "Fai", res: 9, ap: 1, hand: [], board: [], deck: [c.card("Phoenix Flame", 1, "dk")]}, me || {}),
  {name: "Them", hp: 20, hand: [], board: []}, {actor: 0, turnPlayer: 0, turn: 3}));
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const dlink = () => ({n: "x", kind: "atk", drac: true});
const atLinks = (c, nm, k, me) => {
  const g = c.H.state(Object.assign({res: 9, ap: 1}, me || {}), {}, {turn: 3, actor: 0, turnPlayer: 0});
  const atk = Object.assign({}, c.H.card(nm, 1), {uid: 70});
  const out = c.J.withEffects(Object.assign({}, g, {stack: [], chain: Array.from({length: k}, dlink)}),
                              (fx, st) => fx.execute(st, atk, "hand", 0));
  return {ga: !!out.pend.ga, pump: out.pend.total - atk.power,
          board: (out.sides[0].board || []).map(b => b.card.name).join(",")};
};

module.exports = [

{
  name: "he opens with a Phoenix Flame ALREADY in the graveyard",
  why: "v3.86 — the pool prints exactly TWO \"you may start the game " +
       "with\" lines and this is the second; Dash's puts an ITEM in the " +
       "ARENA and nobody had built the graveyard twin. Without it his own " +
       "ability has nothing to fetch on turn one, which is the whole of " +
       "what the hero does.",
  run(c){
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "fai");
    const ctr = {n: 0};
    let rng = RNG.make("scene-fai");
    const b0 = B.buildSideDefault(h, G.parseDeck(W.DECKS.fai), c.H.db(), rng, ctr);
    rng = b0.rng;
    const hd = W.HEROES.find(x => x.k === "dorinthea");
    const b1 = B.buildSideDefault(hd, G.parseDeck(W.DECKS.dorinthea), c.H.db(), rng, ctr);
    const g = c.J.newMatch({builds: [b0.b, b1.b], names: [h.n, hd.n],
      heroKeys: ["fai", "dorinthea"], rng: b1.rng, first: 0, tokSeq: ctr.n});
    const seen = new Set(); let dup = 0;
    ["deck", "hand", "pitch", "grave", "banish", "soul"].forEach(z =>
      (g.sides[0][z] || []).forEach(x => { if(seen.has(x.uid)) dup++; seen.add(x.uid); }));
    return {
      "cards in his graveyard at the deal": (g.sides[0].grave || []).length,
      "…and it is the card his line NAMES": (g.sides[0].grave[0] || {}).name,
      "stamped as NOT put there this turn": (g.sides[0].grave[0] || {})._gy,
      "the opponent gets nothing":          (g.sides[1].grave || []).length,
      /* SPLICED OUT OF THE DECK. A card in the graveyard AND in the deck
         is CARD-IN-TWO-ZONES, which the census works by uid to catch. */
      "no card is in two zones":            dup,
      "the board is clean":                 require("../../engine/invariants.js").errors(g).length
    };
  },
  want: {
    "cards in his graveyard at the deal": 1,
    "…and it is the card his line NAMES": "Phoenix Flame",
    "stamped as NOT put there this turn": 0,
    "the opponent gets nothing": 0,
    "no card is in two zones": 0,
    "the board is clean": 0
  }
},

{
  name: "the ability costs 3, then 1, then nothing — per Draconic chain link",
  why: "v3.86 — the rider was dropped entirely, so the ability charged its " +
       "printed {r}{r}{r} on the turn its whole point is that a Draconic " +
       "chain has made it free. And it is charged through `judge.reduce` " +
       "rather than read: `effCost` is asked three DIFFERENT questions on " +
       "one activation (v3.80 — could the seat raise it, must a payment " +
       "open, charge it), and a discount threaded into one of the three " +
       "is what put a seat on negative resources.",
  run(c){
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "fai");
    const hd = W.HEROES.find(x => x.k === "dorinthea");
    const spend = links => {
      const ctr = {n: 0};
      let rng = RNG.make("scene-fai-cost");
      const b0 = B.buildSideDefault(h, G.parseDeck(W.DECKS.fai), c.H.db(), rng, ctr);
      rng = b0.rng;
      const b1 = B.buildSideDefault(hd, G.parseDeck(W.DECKS.dorinthea), c.H.db(), rng, ctr);
      const g0 = c.J.newMatch({builds: [b0.b, b1.b], names: [h.n, hd.n],
        heroKeys: ["fai", "dorinthea"], rng: b1.rng, first: 0, tokSeq: ctr.n});
      const chain = [];
      for(let i = 0; i < links; i++) chain.push({n: "L" + i, dmg: 1, drac: true, kind: "atk"});
      const g = Object.assign({}, g0, {chain,
        sides: g0.sides.map((s, i) => i === 0 ? Object.assign({}, s, {res: 9}) : s)});
      const n = c.reduce(g, {t: "activate", from: "hero", uid: "hpow"}, 0);
      return {spent: 9 - n.sides[0].res, bad: require("../../engine/invariants.js").errors(n).length};
    };
    const a = spend(0), b = spend(1), d = spend(3);
    return {
      "printed pips on his ability":  B.buildSideDefault(h, G.parseDeck(W.DECKS.fai),
                                        c.H.db(), RNG.make("x"), {n: 0}).b.HPOW.cost,
      "resources spent with no chain": a.spent,
      "…with one Draconic link":       b.spent,
      "…with three":                   d.spent,
      "and nobody ever owes any":      a.bad + b.bad + d.bad
    };
  },
  want: {
    "printed pips on his ability": 3,
    "resources spent with no chain": 3,
    "…with one Draconic link": 2,
    "…with three": 0,
    "and nobody ever owes any": 0
  }
},

{
  name: "EPHEMERAL is read off the printed KEYWORD, not off reminder text",
  why: "v3.82 — the trainer tested the keyword list and judge tested the " +
       "printed reminder sentence, and measured across all 797 records " +
       "ONE card is ephemeral by keyword and NOT ONE prints the reminder " +
       "text. The database carries no reminder text for any keyword — " +
       "this project says so in four places — so judge's reader matched " +
       "nothing, ever, on BOTH of its graveyard paths.",
  run(c){
    const pool = require("../../data/pool.js");
    const EPH = /if it would be put into a graveyard from anywhere, instead it ceases to exist/i;
    const ct = pool.find(x => /Crouching Tiger/.test(x.name || ""));
    const card = {name: ct.name, tt: ct.type_text, ty: ct.types,
                  kw: ct.card_keywords, tx: ct.functional_text, pitch: ct.pitch};
    const plain = {name: "Plain", tt: "Generic Action", ty: ["Generic", "Action"],
                   kw: ["Go again"], tx: "**Go again**", pitch: 1};
    return {
      "its whole printed text":            JSON.stringify(ct.functional_text),
      "records ephemeral by KEYWORD":      pool.filter(x =>
        (x.card_keywords || []).some(k => /ephemeral/i.test(k))).length,
      "records printing the REMINDER text": pool.filter(x =>
        EPH.test(x.functional_text || "")).length,
      "the one reader says yes":           P.isEphemeral(card),
      "…and no to everything else":        P.isEphemeral(plain),
      /* `printedKw`, NEVER `hasKw` (v2.84's three questions). The two
         agree on every card in the pool — Crouching Tiger carries the
         keyword AND lists it — so only a synthetic near-miss can tell
         them apart, which is v3.73's Crash-and-Bash discriminator one
         keyword over. A card that MENTIONS ephemeral in a sentence does
         not have it, and removing it from the game would be the golden
         rule broken at the keyword level. */
      "a card that only MENTIONS it is not ephemeral":
        P.isEphemeral({name: "Ephemeral Namer", tt: "Generic Action",
                       ty: ["Generic", "Action"], kw: [], pitch: 1,
                       tx: "Banish a card with ephemeral from your graveyard."}),
      "…and hasKw would have said otherwise":
        P.hasKw({name: "Ephemeral Namer 2", tt: "Generic Action",
                 ty: ["Generic", "Action"], kw: [], pitch: 1,
                 tx: "Banish a card with ephemeral from your graveyard."}, "ephemeral")
    };
  },
  want: {
    "its whole printed text": "\"**Ephemeral**\\n\\n**Go again**\"",
    "records ephemeral by KEYWORD": 1,
    "records printing the REMINDER text": 0,
    "the one reader says yes": true,
    "…and no to everything else": false,
    "a card that only MENTIONS it is not ephemeral": false,
    "…and hasKw would have said otherwise": true
  }
},

{
  name: "…and BOTH boards drop it now — the table used to keep it",
  why: "v3.01's shape, on the board that is supposed to be the CR-exact " +
       "one: Crouching Tiger reached the graveyard at the table while the " +
       "trainer correctly dropped it, so a card the rules REMOVE FROM THE " +
       "GAME was handed back to the player. Judge had TWO graveyard paths " +
       "and both carried the dead regex.",
  run(c){
    const pool = require("../../data/pool.js");
    const ct = pool.find(x => /Crouching Tiger/.test(x.name || ""));
    const card = {name: ct.name, uid: 990, pitch: ct.pitch, cost: ct.cost,
                  power: ct.power, def: ct.defense, tt: ct.type_text,
                  ty: ct.types, kw: ct.card_keywords, tx: ct.functional_text};
    const plain = {name: "Plain Card", uid: 991, pitch: 1, cost: 1, power: 3,
                   def: 2, tt: "Generic Action - Attack",
                   ty: ["Generic", "Action", "Attack"], kw: [], tx: ""};
    /* the shared body both boards hand to the card semantics */
    const g = c.state({hand: [card, plain], res: 9, ap: 1}, {hp: 20},
                      {actor: 0, turnPlayer: 0, turn: 3});
    const out = c.H.fx(g, (fx, n) => ({game: fx.runOps(n,
      [["selfDiscard", 2]], "scene")}));
    const grave = ((out.game || out).sides[0].grave || []).map(x => x.name);
    const src = require("fs").readFileSync(__dirname + "/../../engine/judge.js", "utf8");
    return {
      "the ordinary card reaches the graveyard": grave.indexOf("Plain Card") >= 0,
      "…and the ephemeral one does not":         grave.indexOf("Crouching Tiger") < 0,
      "judge holds no reminder-text regex any more":
        !/if it would be put into a graveyard from anywhere/.test(src),
      /* v5.16: the one reader is `ceasesToExist`, which asks
         `isEphemeral` for a graveyard and `isToken` everywhere — so judge
         names it rather than the ephemeral half alone. */
      "both of its paths ask the one reader":
        (src.match(/PR\.ceasesToExist\(c\)\)/g) || []).length,
      /* AND THE TRAINER MUST NOT KEEP ITS OWN. It held the keyword-list
         test inline, which is the no-mirror rule broken across the two
         boards — the shape that let the two answers drift in the first
         place. */
      "the trainer holds no private copy either":
        !/kw\|\|\[\]\)\.some\(k=>\/ephemeral/i.test(
          require("fs").readFileSync(__dirname + "/../../index.html", "utf8"))
    };
  },
  want: {
    "the ordinary card reaches the graveyard": true,
    "…and the ephemeral one does not": true,
    "judge holds no reminder-text regex any more": true,
    "both of its paths ask the one reader": 2,
    "the trainer holds no private copy either": true
  }
},

{
  name: "Mounting Anger's banish is priced by the chain, and the +1 lands on the CARD",
  why: "v3.92 — v2.29 REFUSED both this and Rising Resentment because " +
       "\"with cost less than the number of Draconic chain links you " +
       "control\" is a dynamic bound no printed field expresses, and a " +
       "loose read that dropped the limit made ANY attack in hand a legal " +
       "banish (sev-3, illegal play allowed). The refusal stopped being " +
       "right at v3.86, when `dracLinks` was built for Fai's OWN " +
       "discount — the reader was already in the same deck box. And 'it' " +
       "is the BANISHED card, not the attacker: read as ops the +1{p} " +
       "pumps the attack that just hit (v2.33's Bull's Eye Bracers trap).",
  run(c){
    const hand = [
      {uid: 901, name: "Cheap Swing", cost: 0, pitch: 1, power: 3,
       tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: [], gkw: []},
      {uid: 902, name: "Edge Swing", cost: 1, pitch: 1, power: 4,
       tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: [], gkw: []},
      {uid: 903, name: "Dear Swing", cost: 3, pitch: 1, power: 7,
       tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: [], gkw: []},
      {uid: 904, name: "Not An Attack", cost: 0, pitch: 1,
       tt: "Generic Action", ty: ["Generic","Action"], tx: "", kw: [], gkw: []}
    ];
    const real = c.card("Mounting Anger", 1, 900);
    /* A REAL SWING THAT CONNECTS, so `linkPayload` runs its own trigger.
       Building the sheet by hand would measure the SHEET and say nothing
       about whether anything opens one (v3.20). */
    const drac = () => ({n: "x", kind: "atk", drac: true});
    const swing = links => {
      const g0 = c.state({hand: hand.slice(), banish: [], res: 9}, {hp: 20}, {turn: 3});
      return c.J.withEffects(g0, (fx, n) => {
        n = Object.assign({}, n, {chain: links.slice(),
          pend: {card: real, total: 4, ops: [], onHit: [], onHitHero: [],
                 ga: false, by: 0, lateConds: []}});
        const r = fx.linkPayload(n, {total: 4, pumps: 0, heroHit: true});
        return r.game || r;
      });
    };
    const offered = g => {
      const q = (g.promptQ || [])[0];
      const built = q && c.PM.buildPrompt(g, q);
      return built ? built.cards.map(x => x.name) : null;
    };
    /* THE ATTACK'S OWN LINK IS ON THE CHAIN by the time its trigger
       resolves, so a seeded chain of N gives N+1 and the bound is
       "cost < N+1". Written with two seeded links this scene asked for
       the cost-3 card at a bound of 2, selected nothing, and threw two
       lines later — check your own fixture, ninth time. */
    const one = swing([]), four = swing([drac(), drac(), drac()]);
    /* PAY IT, through the real selection route. */
    const built = c.PM.buildPrompt(four, four.promptQ[0]);
    const idx = built.cards.findIndex(x => x.name === "Dear Swing");
    const paid = c.J.withEffects(
      Object.assign({}, four, {promptQ: [], prompt: c.PM.promptToggleSel(built, idx)}),
      (fx, n) => fx.applyAnswer(n, n.prompt));
    const g2 = paid.game || paid;
    const got = (g2.sides[0].banish || [])[0] || {};
    /* AND SPEND IT — a stamp nothing spends is the no-op blind spot
       wearing a number. Printed 7, so the swing must strike for 8. */
    const played = c.exec(Object.assign({}, g2, {pend: null, chain: [], promptQ: [], prompt: null}),
                          got, "banish", 0, {});
    const g3 = played.game || played;
    return {
      "one Draconic link — only the cost-0 attack": offered(one),
      "four links — the cost-1 and cost-3 come in":  offered(four),
      "a non-attack is never offered":              (offered(four) || []).indexOf("Not An Attack"),
      "the chosen card really left the hand":       g2.sides[0].hand.some(x => x.uid === 903),
      "…and is in the banish zone":                 got.name,
      "the +1{p} rides on the card that MOVED":     got._banPow,
      "the ATTACKER was not pumped":                real._banPow == null,
      "it may be played this turn":                 c.P.playableFromZone(got, "banish", {turn: g2.turn}),
      "and the swing strikes for printed 7 plus 1": g3.pend && g3.pend.total
    };
  },
  want: {
    "one Draconic link — only the cost-0 attack": ["Cheap Swing"],
    "four links — the cost-1 and cost-3 come in": ["Cheap Swing", "Edge Swing", "Dear Swing"],
    "a non-attack is never offered": -1,
    "the chosen card really left the hand": false,
    "…and is in the banish zone": "Dear Swing",
    "the +1{p} rides on the card that MOVED": 1,
    "the ATTACKER was not pumped": true,
    "it may be played this turn": true,
    "and the swing strikes for printed 7 plus 1": 8
  }
},

{
  name: "Rising Resentment's rider is a DISCOUNT, and it reaches effCost",
  why: "v3.92 — the two cards share every word but the rider, which is " +
       "exactly the look-alike hazard v2.29 pinned them for. A discount " +
       "read as a pump (or either read onto the other) is a card doing " +
       "something its text never says. It rides on the CARD rather than " +
       "on the side, because the printed line names one specific card; " +
       "`costOff` is the side-level qualified grant and would land on " +
       "whatever matched next.",
  run(c){
    const hand = [{uid: 911, name: "Dear Swing", cost: 3, pitch: 1, power: 7,
      tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: [], gkw: []}];
    const real = c.card("Rising Resentment", 1, 910);
    const g0 = c.state({hand: hand.slice(), banish: [], res: 0}, {hp: 20}, {turn: 3});
    const hit = c.J.withEffects(g0, (fx, n) => {
      n = Object.assign({}, n, {chain: [{n:"x",kind:"atk",drac:true},{n:"y",kind:"atk",drac:true},{n:"z",kind:"atk",drac:true}],
        pend: {card: real, total: 4, ops: [], onHit: [], onHitHero: [], ga: false, by: 0, lateConds: []}});
      const r = fx.linkPayload(n, {total: 4, pumps: 0, heroHit: true});
      return r.game || r;
    });
    const built = c.PM.buildPrompt(hit, hit.promptQ[0]);
    const paid = c.J.withEffects(
      Object.assign({}, hit, {promptQ: [], prompt: c.PM.promptToggleSel(built, 0)}),
      (fx, n) => fx.applyAnswer(n, n.prompt));
    const g2 = paid.game || paid;
    const got = (g2.sides[0].banish || [])[0] || {};
    return {
      "the rider is a cost reduction, not a pump": got._banCostOff,
      "nothing pumped the card's power":           got._banPow == null,
      "a printed 3 now costs":                     c.P.effCost(got, g2.sides[0]),
      "and it may be played this turn":            c.P.playableFromZone(got, "banish", {turn: g2.turn})
    };
  },
  want: {
    "the rider is a cost reduction, not a pump": 1,
    "nothing pumped the card's power": true,
    "a printed 3 now costs": 2,
    "and it may be played this turn": true
  }
}
,

{
  name: "Lava Burst's rupture threshold is a chain-link count",
  why: "v3.99 — \"Rupture - If this is played as chain link 4 or higher, it " +
       "gets +3{p}\" was claimed whole by the loose pump matcher, so it " +
       "granted +3 on chain link ONE. STRONGER than printed and `tier: " +
       "full`; the fairness sweep cannot see a gate that disappears rather " +
       "than being duplicated (v3.57). The off-by-one is the whole test " +
       "(v3.92): `linkPayload` pushes this attack's own link and " +
       "`linkPumps` runs BEFORE it, so the attack is link chain.length + 1, " +
       "and a fixture at 0 links and one at 6 agree under both readings.",
  run(c){
    const at = (prior) => {
      const card = c.card("Lava Burst", 1, "lb");
      const chain = [];
      for(let i = 0; i < prior; i++) chain.push({n: "L" + i, kind: "atk"});
      const g = Object.assign(c.acting(Object.assign(
        c.state({hand: [card], res: 9, ap: 1}, {hp: 40}, {turn: 3}), {builds: [{}, {}]})),
        {chain});
      const out = c.exec(g, card, "hand", 0);
      const n = out.game || out;
      let total = null;
      c.J.withEffects(n, (fx, m) => { total = fx.linkPumps(m, {equipDefenders: 0, handBlockers: 0, defenders: []}).total; return m; });
      return total;
    };
    return {
      "its printed power":                    c.card("Lava Burst", 1).power,
      "as chain link 1 it is just that":      at(0),
      "as chain link 3 — one short":          at(2),
      "as chain link 4 the printed +3 lands": at(3),
      "as chain link 5 it still applies":     at(4)
    };
  },
  want: {
    "its printed power": 2,
    "as chain link 1 it is just that": 2,
    "as chain link 3 — one short": 2,
    "as chain link 4 the printed +3 lands": 5,
    "as chain link 5 it still applies": 5
  }
}
,

{
  name: "his hero-ability discount is quoted the same on both boards",
  why: "v3.99 — v3.86 built \"this ability costs {r} less to activate for " +
       "each Draconic chain link you control\" and threaded the count into " +
       "judge's nine `effCost` calls. The TRAINER threaded it into NONE, so " +
       "the ability was quoted at FULL price on the board a player actually " +
       "uses — on the turn whose whole point is that it costs 0. v3.01's " +
       "shape, found by censusing which parser readers each board asks.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "fai");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.fai), c.H.db(), {},
                          RNG.make("scene-faicost"), {n: 0}).b;
    const ab = b.HPOW;
    const side = c.H.side({name: "Fai", res: 9}, 0);
    const at = links => {
      const chain = [];
      for(let i = 0; i < links; i++) chain.push({n: "d" + i, kind: "atk", drac: true});
      const g = {chain, sides: [side, c.H.side({name: "Bob"}, 1)], actor: 0};
      return c.P.effCost(ab, side, c.P.costCtx(g, 0));
    };
    return {
      "the ability carries a per-link discount": !!ab._dracDiscount,
      "with no Draconic links it costs":         at(0),
      "with one link":                           at(1),
      "with three links it is free":             at(3),
      "and a caller that says nothing pays full price": c.P.effCost(ab, side)
    };
  },
  want: {
    "the ability carries a per-link discount": true,
    "with no Draconic links it costs": 3,
    "with one link": 2,
    "with three links it is free": 0,
    "and a caller that says nothing pays full price": 3
  }
},

{
  name: "Enflame the Firebrand pays out RUNG BY RUNG, at its own thresholds",
  why: "v4.19 — the pool's only escalating ladder. `classifyClause` splits " +
       "an if/when clause on the FIRST comma, so the head gate was read and " +
       "the loose pump matcher below then claimed the rest of the sentence, " +
       "finding the LAST payload and attaching it to the FIRST gate: the " +
       "whole parse was one entry, {drac2, [\"self\",2]}. Wrong in both " +
       "directions at once on a card in Fai's own deck — +2{p} arrived at " +
       "TWO links where the card grants it at four, the go again it prints " +
       "at two was never granted, and the middle rung was dropped. The " +
       "clause was consumed, so coverage read it `tier: full`, and " +
       "COND-BYPASSED needs an unconditional TWIN to compare a gate " +
       "against, so a payload SUBSTITUTED onto the wrong gate leaves the " +
       "fairness sweep nothing to see. Only DRIVING each threshold does. " +
       "v5.55: the attack counts its OWN link (ruling 2026-10-31), so N links " +
       "is N-1 before it plus Enflame itself.",
  run(c){
    const link = () => ({n: "x", kind: "atk", drac: true});
    const at = k => {
      const g = c.H.state({res: 9, ap: 1}, {}, {turn: 3, actor: 0, turnPlayer: 0});
      const atk = {...c.H.card("Enflame the Firebrand", 1), uid: 70};
      const out = c.J.withEffects(
        {...g, stack: [], chain: Array.from({length: k}, link)},
        (fx, st) => fx.execute(st, atk, "hand", 0));
      return {ga: out.pend.ga, stand: !!out.sides[0].dracChain,
              pump: out.pend.total - atk.power};
    };
    /* `at(k)` is k links BEFORE it; Enflame is the next one. */
    const a = at(0), b = at(1), d = at(2), e = at(3);
    return {
      "1 link, itself — go again":            a.ga,
      "1 link, itself — power over base":     a.pump,
      "2 links with itself — go again":       b.ga,
      "2 links with itself — power over base": b.pump,
      "2 links with itself — attacks Draconic": b.stand,
      "3 links with itself — attacks Draconic": d.stand,
      "3 links with itself — power over base": d.pump,
      "4 links with itself — power over base": e.pump,
      "4 links with itself — go again":       e.ga
    };
  },
  want: {
    "1 link, itself — go again": false,
    "1 link, itself — power over base": 0,
    /* THE ROW R5 MOVED: Enflame as the SECOND Draconic link goes again. */
    "2 links with itself — go again": true,
    /* THE ROW THAT BITES. The old engine gave +2 HERE and no go again. */
    "2 links with itself — power over base": 0,
    "2 links with itself — attacks Draconic": false,
    "3 links with itself — attacks Draconic": true,
    "3 links with itself — power over base": 0,
    "4 links with itself — power over base": 2,
    "4 links with itself — go again": true
  }
},

/* ---- v4.48 — SALT THE WOUND COUNTS HITS, NOT LINKS ------------------ */
{
  name: "Salt the Wound counts attacks that HIT, not chain links",
  why: "It prints \"+1{p} for each attack that has hit this combat chain\" " +
       "and read as a FLAT +1 — the loose `this gets +N{p}` matcher dropping " +
       "everything after the pip, `tier: full` throughout. `parser.chainHits` " +
       "is `dracLinks`' sibling and ONE PRINTED WORD separates them: a " +
       "Draconic LINK exists whether or not it connected, so that reader " +
       "asks nothing about damage, while this asks about a HIT. CR 7.5.5 — " +
       "if prevention means no damage is dealt it is no longer a hit — and " +
       "`linkPayload` pushes an attack's link UNCONDITIONALLY at `dmg: total`, " +
       "so a swing blocked to nothing is on the strip at zero. The strip also " +
       "carries ARCANE entries (v4.39), which is why the kind is tested too.",
  run(c){
    const lk = (kind, dmg) => ({n: "x", dmg, kind});
    const swing = chain => {
      c.P.fxReset();
      const atk = c.card("Salt the Wound", 2, 63);
      const g = Object.assign(c.acting(c.state({res: 9, ap: 1}, {},
                                {turn: 3, actor: 0, turnPlayer: 0})), {chain});
      const out = c.exec(g, atk, "hand", 0);
      return c.J.withEffects(out, (fx, s) => fx.linkPumps(s, {})).total;
    };
    return {
      "printed power":                            c.card("Salt the Wound", 2).power,
      "opening the chain, nothing has hit":        swing([]),
      "…after one attack connected":               swing([lk("atk", 3)]),
      "…after two":                                swing([lk("atk", 3), lk("atk", 2)]),
      "a swing BLOCKED to nothing has not hit":    swing([lk("atk", 0)]),
      "an arcane link is not an attack":           swing([lk("arc", 1)]),
      "one of three counts":                       swing([lk("atk", 3), lk("atk", 0), lk("arc", 2)])
    };
  },
  want: {
    "printed power": 2,
    "opening the chain, nothing has hit": 2,
    "…after one attack connected": 3,
    "…after two": 4,
    "a swing BLOCKED to nothing has not hit": 2,
    "an arcane link is not an attack": 2,
    "one of three counts": 3
  }
},
{
  name: "every plain \"Go again\" in her deck hands the action point back",
  why: "P9 — WITNESS.md (v7.97) lists nine \"Go again\" lines as never fired. Each card is played for real at " +
       "one action point (an attack's chain run to its end) and the point is read afterwards.",
  run(c){
    const out = {};
    for(const nm of ["Brand with Cinderclaw", "Fire Tenet: Strike First", "Fire that Burns Within", "Flamecall Awakening",
                     "Mounting Anger", "Phoenix Flame", "Rise from the Ashes", "Rising Resentment", "Ronin Renegade"])
      out[nm + ": action points after"] = sceneRun(c, table(c, {hand: [c.card(nm, 1, "x"), c.card("Phoenix Flame", 3, "h2")]}),
                                                   {t: "play", uid: "x", from: "hand"}).n.sides[0].ap;
    return out;
  },
  want: {"Brand with Cinderclaw: action points after": 1, "Fire Tenet: Strike First: action points after": 1,
         "Fire that Burns Within: action points after": 1, "Flamecall Awakening: action points after": 1,
         "Mounting Anger: action points after": 1, "Phoenix Flame: action points after": 1,
         "Rise from the Ashes: action points after": 1, "Rising Resentment: action points after": 1,
         "Ronin Renegade: action points after": 1}
},

{
  name: "\"If you control 2 or more Draconic chain links\" — paid at two links (itself and one before), not at one",
  why: "P9 — five cards print the same gate with different payloads: Phoenix Flame +1{p}, Display Loyalty go again " +
       "and a Fealty token as it attacks, Hot on Their Heels and Cinderskin Devotion go again, Searing Emberblade's " +
       "attacks go again (activated for real behind the links). The attack counts its OWN link (ruling 2026-10-31). " +
       "Dragon Power's \"if it is Draconic\" is the other question: +3 only once her attacks are Draconic.",
  run(c){
    const out = {};
    for(const nm of ["Phoenix Flame", "Display Loyalty", "Hot on Their Heels", "Cinderskin Devotion"])
      for(const k of [0, 1]){
        const r = atLinks(c, nm, k);
        out[nm + ", " + (k + 1) + " link(s): [go again, +power, board]"] = [r.ga, r.pump, r.board];
      }
    for(const k of [0, 1]){
      const g = table(c, {gear: [gear(c, "Searing Emberblade", "sb")]});
      const n = c.reduce(Object.assign({}, g, {chain: Array.from({length: k}, dlink)}), {t: "activate", uid: "sb", from: "gear"}, 0);
      out["Searing Emberblade, " + (k + 1) + " link(s): go again"] = !!(n.pend && n.pend.ga);
    }
    out["Dragon Power, not Draconic: +power"] = atLinks(c, "Dragon Power", 0).pump;
    out["Dragon Power, her attacks Draconic: +power"] = atLinks(c, "Dragon Power", 0, {dracChain: true}).pump;
    return out;
  },
  want: {"Phoenix Flame, 1 link(s): [go again, +power, board]": [true, 0, ""],
         "Phoenix Flame, 2 link(s): [go again, +power, board]": [true, 1, ""],
         "Display Loyalty, 1 link(s): [go again, +power, board]": [false, 0, ""],
         "Display Loyalty, 2 link(s): [go again, +power, board]": [true, 0, "Fealty"],
         "Hot on Their Heels, 1 link(s): [go again, +power, board]": [false, 0, ""],
         "Hot on Their Heels, 2 link(s): [go again, +power, board]": [true, 0, ""],
         "Cinderskin Devotion, 1 link(s): [go again, +power, board]": [false, 0, ""],
         "Cinderskin Devotion, 2 link(s): [go again, +power, board]": [true, 0, ""],
         "Searing Emberblade, 1 link(s): go again": false,
         "Searing Emberblade, 2 link(s): go again": true,
         "Dragon Power, not Draconic: +power": 0,
         "Dragon Power, her attacks Draconic: +power": 3}
},

{
  name: "Blaze Headlong goes again after ANOTHER red card, and not after a blue one or alone",
  why: "P9 — \"If you've played another red card this turn, this gets go again.\" Played for real after a red " +
       "Phoenix Flame (which goes again itself), after a blue Brand with Cinderclaw, and as the turn's first card.",
  run(c){
    const after = first => {
      let n = table(c, {hand: (first ? [first] : []).concat([c.card("Blaze Headlong", 1, "bh")])});
      if(first) n = sceneRun(c, n, {t: "play", uid: first.uid, from: "hand"}).n;
      return sceneRun(c, n, {t: "play", uid: "bh", from: "hand"}).n.sides[0].ap;
    };
    return {"after a red Phoenix Flame: action points": after(c.card("Phoenix Flame", 1, "f1")),
            "after a blue Brand with Cinderclaw": after(c.card("Brand with Cinderclaw", 3, "f1")),
            "as the first card": after(null)};
  },
  want: {"after a red Phoenix Flame: action points": 1,
         "after a blue Brand with Cinderclaw": 0,
         "as the first card": 0}
}

];

