/* KAYO — the reference. He is the one hero built end to end (v2.55-v2.63),
   so his scenes are here to prove the INSTRUMENT catches a working mechanic
   as readily as a broken one. A suite that only ever describes bugs is a
   suite nobody trusts to say a hero works.

   His whole deck is one idea wearing three sets of words: "a card with 6 or
   more {p}". And his hero ability is why — clause 2 gives attack action
   cards +1{p} outside the combat chain, which moved his own threshold from
   22 of 47 cards to 45. Read the hero ability before the cards. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

const built = c => {
  const W = loadData(), h = W.HEROES.find(x => x.k === "kayo");
  return B.buildSide(h, G.parseDeck(W.DECKS.kayo), c.H.db(), {}, RNG.make("scene-kayo"), {n: 0}).b;
};
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
/* P7: one swing to the end of its chain link. `blocks` are the defender's
   uids, declared at the defend step; returns the state and the damage. */
const swing = (c, n, A, blocks) => {
  const hp0 = n.sides[1].hp;
  n = c.reduce(n, A, 0);
  let done = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){ n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0); continue; }
    if(n.step === "defend" && !done){
      for(const u of blocks || []) n = c.reduce(n, {t: "defend", uid: u}, 1);
      done = true; continue;
    }
    if(done && !n.pend && !(n.stack || []).length) break;
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp};
};
/* a vanilla card for a deck top or a defender, its power named */
const vanilla = (uid, power) => ({uid, name: "Drill Card " + uid, tt: "Generic Action - Attack",
  ty: ["Generic", "Action", "Attack"], tx: "", kw: [], power, def: 3, pitch: 1, cost: 0});

module.exports = [

{
  name: "his hero ability lifts attack cards OFF the chain, not on it",
  why: "the zone exclusion is what makes this a THRESHOLD rule rather than a " +
       "damage buff — the card counts as 6-power in hand, in the pitch zone " +
       "and in the graveyard, and reverts the moment it is the attack. " +
       "Reading it as a flat buff would hand him +1 damage on every swing.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const RNG = require("../../engine/rng.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "kayo");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.kayo), c.H.db(), {}, RNG.make("scene"), {n: 0}).b;
    /* a five-power attack action card is a SIX for every "6 or more" reader */
    const five = b.deck.find(x => c.P.isAttack(x) && (x.power || 0) === 5);
    /* THE ZONE IS THE CALLER'S ANSWER, not a field on the card. `pow6`
       takes the BUILD, and a site asking about a card that is currently
       the attack passes null — which is what makes this a threshold rule
       rather than a damage buff. (The first draft of this scene invented a
       `{zone}` argument the function does not take, and failed for that
       rather than for the engine.) */
    return {
      "the passive is read off his printed line": b.atkPowOffChain,
      "a 5-power attack counts as 6 off the chain": five ? c.P.pow6(five, b) : null,
      "…and as 5 once it IS the attack":           five ? c.P.pow6(five, null) : null
    };
  },
  want: {
    "the passive is read off his printed line": 1,
    "a 5-power attack counts as 6 off the chain": true,
    "…and as 5 once it IS the attack": false
  }
},

{
  name: "discarding a 6-power card mints Might, once per action phase",
  why: "his clause 3 is a per-ACTION-PHASE latch, not a per-turn one — a " +
       "discard in the end phase or on the opponent's turn does not make " +
       "Might (RULING, user 2026-08-08). A `>= 1` reading would mint on " +
       "every discard after the first, which is stronger than printed.",
  run(c){
    const big = {uid: 100, name: "Heavy Swing", tt: "Brute Action - Attack",
                 ty: ["Brute", "Action", "Attack"], tx: "", kw: [],
                 power: 6, pitch: 1, cost: 0, def: 2};
    const g = Object.assign({}, c.state({hand: [big, {...big, uid: 101}], res: 9, ap: 1,
      board: [], deck: [{uid: "d1", name: "T"}]}, {}, {actor: 0, turnPlayer: 0, turn: 3}),
      {builds: [{mightOnFirst6Discard: true}, {}], phase: "action"});
    /* TWO CARDS IN HAND IS A CHOICE (v4.81), so each discard opens the
       discarder's sheet and the scene answers it — the route a player takes. */
    const once  = c.answer(c.open(c.ops(g, [["selfDiscard", 1]], "probe")), 0);
    const twice = c.ops(once, [["selfDiscard", 1]], "probe");
    const mights = s => (s.sides[0].board || []).filter(b => /might/i.test(b.card.name)).length;
    return {"one Might after the first discard": mights(once),
            "still one after the second":        mights(twice)};
  },
  want: {"one Might after the first discard": 1, "still one after the second": 1}
},

{
  name: "Beaten Trackers reads its own threshold, and only a RANDOM discard",
  why: "v3.93 — it FIRED for versions and still reported `part`, because " +
       "an inline regex in effects.js read it rather than the parser " +
       "(v3.58). **A tier that says `part` on a card that works is a " +
       "lead.** The regex matched `\\d+` and then tested `pow6`, a " +
       "hardcoded 6 — so a piece printing 8 would have fired on a 6, and " +
       "no pool fixture can see that because Beaten Trackers is the only " +
       "record of the shape (v3.32, tenth outing). Its sibling Refraction " +
       "Bolters prints the identical cost and was completely dead.",
  run(c){
    /* PRINTED 6, EFFECTIVE 7 under Kayo's clause 2 — the one power that
       clears a threshold of 6 and misses one of 8. Buckwild prints 7 and
       would meet both. */
    const six = () => ({uid: 11, name: "SYN-six", pitch: 1, power: 6, cost: 0,
      tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: [], gkw: []});
    const real = c.card("Beaten Trackers", 0);
    const eight = Object.assign({}, real, {name: "SYN-Trackers-8", uid: "gx",
      tx: (real.tx || "").replace("6 or more", "8 or more")});
    const at = (piece, ops) => {
      const g = Object.assign(c.state({hand: [six()], gear: [piece], res: 5, ap: 1},
                                      {hp: 20}, {turn: 3, turnPlayer: 0}), {phase: "action"});
      g.builds = [{atkPowOffChain: 1}, {}];
      const out = c.ops(g, ops, "scene");
      return out.game || out;
    };
    const rnd = at(Object.assign(c.card("Beaten Trackers", 0), {uid: "g1"}), [["discardRandom", 1]]);
    const chosen = at(Object.assign(c.card("Beaten Trackers", 0), {uid: "g1"}), [["selfDiscard", 1]]);
    const high = at(eight, [["discardRandom", 1]]);
    const sheet = rnd.promptQ && rnd.promptQ[0] && c.PM.buildPrompt(rnd, rnd.promptQ[0]);
    const paid = (o => o.game || o)(c.J.withEffects(
      Object.assign({}, rnd, {promptQ: [], prompt: c.PM.promptChoose(sheet, "pay")}),
      (fx, n) => fx.applyAnswer(n, n.prompt)));
    const no = (o => o.game || o)(c.J.withEffects(
      Object.assign({}, rnd, {promptQ: [], prompt: c.PM.promptChoose(sheet, "decline")}),
      (fx, n) => fx.applyAnswer(n, n.prompt)));
    return {
      "a RANDOM discard of a 6+ offers the piece": (rnd.promptQ || []).length,
      "a discard BY CHOICE is a different event":  (chosen.promptQ || []).length,
      "7 effective misses a printed threshold of 8": (high.promptQ || []).length,
      "the price is the piece, not resources":     sheet && sheet.cost,
      "…and the sheet names which piece":          sheet && sheet.destroyUid,
      "paying gains the printed action point":     paid.sides[0].ap,
      "…and spends the iron":                      !!sheet && c.H.filed(paid.sides[0], sheet.destroyUid),
      "declining gains nothing":                   no.sides[0].ap,
      "…and keeps the iron (v2.04)":               !!no.sides[0].gear[0].destroyed
    };
  },
  want: {
    "a RANDOM discard of a 6+ offers the piece": 1,
    "a discard BY CHOICE is a different event": 0,
    "7 effective misses a printed threshold of 8": 0,
    "the price is the piece, not resources": 0,
    "…and the sheet names which piece": "g1",
    "paying gains the printed action point": 2,
    "…and spends the iron": true,
    "declining gains nothing": 1,
    "…and keeps the iron (v2.04)": false
  }
},

{
  name: "clash resolves at the table, and it did not exist there at all",
  why: "v3.94 — SEVEN pool cards print clash, every one reads `tier: full`, " +
       "and the whole mechanic lived in index.html: 31 mentions there, ONE " +
       "in judge.js and it is a COMMENT. v3.01's shape at the scale of a " +
       "mechanic, and the same family as phantasm (v3.00) and ephemeral " +
       "(v3.82). Every clash clause was filed `noop` with a reason naming " +
       "\"the clash block\" — a reader in the trainer — which is the no-op " +
       "blind spot at its purest. Four of these cards are Kayo's.",
  run(c){
    const top = (nm, power) => ({name: nm, uid: nm, pitch: 1, cost: 0, power,
      tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: []});
    const cm = Object.assign(c.card("Clash of Might", 1), {uid: "cm1"});
    const ub = Object.assign(c.card("Unexpected Backhand", 3), {uid: "ub1"});
    const run = (defenders, mine, theirs) => {
      const g = c.state({name: "Alice", deck: [top("mine", mine)]},
                        {name: "Bob", deck: [top("theirs", theirs)]},
                        {turn: 3, actor: 0});
      g.builds = [{}, {}];
      const out = c.J.withEffects(g, (fx, n) => fx.resolveClash(n, 0, defenders));
      const o = out.game || out;
      return {me: (o.sides[0].board || []).map(b => b.card.name),
              foe: (o.sides[1].board || []).map(b => b.card.name),
              hp0: o.sides[0].hp, hp1: o.sides[1].hp, actor: o.actor};
    };
    const won = run([cm], 6, 3), lost = run([cm], 3, 6), tied = run([cm], 4, 4);
    /* THE CARD THAT ONLY MENTIONS A CLASH. `hasKw` claims it — its whole
       text is a REVEAL payoff — and any non-block card may be declared as
       a defender, so the trainer ran a clash off it. */
    const mention = run([ub], 9, 1);
    /* …and as the REVEALED card on a win it really does pay off */
    const revealed = run([cm], 9, 1);
    const rv = (() => {
      const g = c.state({name: "Alice", deck: [Object.assign({}, ub, {uid: "ubDeck"})]},
                        {name: "Bob", deck: [top("t", 1)]}, {turn: 3, actor: 0});
      g.builds = [{}, {}];
      const o = c.J.withEffects(g, (fx, n) => fx.resolveClash(n, 0, [cm]));
      return (o.game || o).sides[1].hp;
    })();
    return {
      "winning the clash creates the token":      won.me,
      "…and the opponent gets nothing":           won.foe,
      "LOSING hands the token to the winner":     lost.foe,
      "a tie creates nothing at all":             [tied.me.length, tied.foe.length],
      "a card that only MENTIONS clash runs none": [mention.me.length, mention.foe.length],
      "…and deals nobody anything":               [mention.hp0, mention.hp1],
      "the revealed card lashes out on a win":    rv,
      "the borrowed seat is handed back":         revealed.actor
    };
  },
  want: {
    "winning the clash creates the token": ["Might"],
    "…and the opponent gets nothing": [],
    "LOSING hands the token to the winner": ["Might"],
    "a tie creates nothing at all": [0, 0],
    "a card that only MENTIONS clash runs none": [0, 0],
    "…and deals nobody anything": [20, 20],
    "the revealed card lashes out on a win": 19,
    "the borrowed seat is handed back": 0
  }
},

{
  name: "Brothers in Arms is offered at the wall, and paying raises THAT card",
  why: "v4.52 recorded this as a one-board rule: the sheet was scanned off " +
       "the declared wall by `index.html` ALONE, so at the TABLE the card " +
       "blocked for its printed 3 with a printed line of play that did not " +
       "exist. It read `tier: full` throughout — the clause IS consumed — and " +
       "a defender worth LESS than printed is the direction the one-sided " +
       "fairness sweep is built not to look in. Driving the card is the only " +
       "thing that sees either.",
  run(c){
    const bia = c.card("Brothers in Arms", 1, 9101);
    const atk = c.card("Raging Onslaught", 1, 9102);
    const g0 = c.state({res: 9, ap: 1},
      {hp: 20, res: 5, hand: [bia], blockH: [9101], deck: [{uid: 9110, name: "F"}]},
      {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
    const g = Object.assign({}, g0, {
      pend: {card: atk, by: 0, total: atk.power, ga: false, ops: [], onHit: [],
             _qCtx: {from: "hand", atk: true}},
      stack: [{k: "atk", label: "x"}]});
    let n = c.J.withEffects(g, (fx, s) => ({game: fx.afterDefenders(s, [bia], [])})).game;
    const asked = !!n.prompt, side = n.prompt ? n.prompt.side : null;
    const printed = c.E.defendValue(n.sides[1], bia, {});
    n = c.reduce(n, {t: "promptChoose", choice: "pay"}, 1);
    n = c.reduce(n, {t: "promptConfirm"}, 1);
    /* AND A SECOND DEFENDER IS NOT RAISED. The entry is keyed by uid, so a
       wall-wide number would be the v3.89 defect one direction over. */
    const mate = c.card("Brothers in Arms", 1, 9103);
    return {
      "the sheet opens off the declared wall": asked,
      "and it is addressed to the DEFENDER": side,
      "the printed cost is charged": n.sides[1].res,
      "the +{d} reaches what the card is WORTH": c.E.defendValue(n.sides[1], bia, {}) - printed,
      "as a per-card entry, not a wall number": (n.sides[1].defMod || []).length,
      /* ITS PRINTED DEFENCE IS 2, and writing 3 here from memory is what
         made this scene fail before the engine did — check your own
         fixture by ASKING rather than by remembering (v4.09). */
      "a different card keeps its printed value": c.E.defendValue(n.sides[1], mate, {})
    };
  },
  want: {
    "the sheet opens off the declared wall": true,
    "and it is addressed to the DEFENDER": 1,
    "the printed cost is charged": 4,
    "the +{d} reaches what the card is WORTH": 2,
    "as a per-card entry, not a wall number": 1,
    "a different card keeps its printed value": 2
  }
},

{
  name: "Rally the Coast Guard braces from HAND, and the number lands",
  why: "judge refused this BY NAME for four dozen versions — \"needs a " +
       "per-defender bonus this board does not keep yet\" — against " +
       "`applyDefMod`, which has been exactly that map since v3.89 and which " +
       "`defendValue` reads on both boards. A recorded reason is only as good " +
       "as the day it was measured (v3.69), and the trainer meanwhile kept a " +
       "SECOND record of the same fact in a game key called `defBonus`.",
  run(c){
    const rally = c.card("Rally the Coast Guard", 3, 9201);
    const g = c.state({name: "You", res: 9, ap: 3,
                       hand: [rally, {uid: 9202, name: "Spare", pitch: 1}],
                       deck: [{uid: 9203, name: "F"}], blockH: [9201]},
                      {name: "Them", deck: [{uid: 9204, name: "F2"}]},
                      {actor: 0, turnPlayer: 0, seed: "rally"});
    const printed = c.E.defendValue(g.sides[0], rally, {});
    const n = c.J.withEffects(g, (fx, s) => fx.activateHandAbility(s, rally).game);
    const ent = (n.sides[0].defMod || []).filter(e => e.uid === 9201);
    return {
      "the brace lands on the card": c.E.defendValue(n.sides[0], rally, {}) - printed,
      "one entry, on the card that braced": ent.length,
      "read off the printed line": ent.length ? ent[0].d : null,
      /* NO WINDOW ON THE ENTRY MEANS THE CHAIN, which is what the card
         prints — nothing says "this turn" (v3.94's `until` split). */
      "chain-scoped, which is what it prints": ent.length ? ent[0].until : "MISSING"
    };
  },
  want: {
    "the brace lands on the card": 3,
    "one entry, on the card that braced": 1,
    "read off the printed line": 3,
    "chain-scoped, which is what it prints": undefined
  }
},
{
  name: "Bare Fangs and Wild Ride draw, discard at random, and pay out only on a 6",
  why: "P7 — \"When this attacks, draw a card, then discard a random card. If a " +
       "card with 6 or more {p} is discarded this way, this gets +2{p} / go again / " +
       "dominate.\" An empty hand makes the random discard the drawn card, so the " +
       "deck's top decides each branch. The witness never saw a 6 land.",
  run(c){
    const go = (nm, top) => {
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card(nm, 1, "k1")], deck: [vanilla("top", top)]},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
      const r = swing(c, g, {t: "play", uid: "k1", from: "hand"});
      return [r.dmg, r.n.sides[0].ap, r.n.sides[0].grave.map(x => x.uid).includes("top")];
    };
    return {
      "Bare Fangs, a 6 discarded: [damage, action points, discarded]": go("Bare Fangs", 6),
      "Bare Fangs, a 2 discarded":                                    go("Bare Fangs", 2),
      "Wild Ride, a 6 discarded":                                     go("Wild Ride", 6),
      "Wild Ride, a 2 discarded":                                     go("Wild Ride", 2)
    };
  },
  want: {
    "Bare Fangs, a 6 discarded: [damage, action points, discarded]": [8, 0, true],
    "Bare Fangs, a 2 discarded": [6, 0, true],
    "Wild Ride, a 6 discarded": [6, 1, true],
    "Wild Ride, a 2 discarded": [6, 0, true]
  }
},

{
  name: "Pulping goes again against one blocker, not against two",
  why: "P7 — \"If this is defended by fewer than 2 non-equipment cards, it gets go " +
       "again.\" Unblocked, one hand card, two hand cards; and a piece of equipment " +
       "beside one card does not make two.",
  run(c){
    const go = blocks => {
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Pulping", 1, "pu")], deck: [vanilla("top", 2)]},
        {hp: 20, hand: [vanilla("b1", 1), vanilla("b2", 1)], gear: [gear(c, "Beaten Trackers", "bt")]},
        {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
      return swing(c, g, {t: "play", uid: "pu", from: "hand"}, blocks).n.sides[0].ap;
    };
    return {
      "unblocked: action points":            go([]),
      "one card: action points":             go(["b1"]),
      "one card and a boot: action points":  go(["b1", "bt"]),
      "two cards: action points":            go(["b1", "b2"])
    };
  },
  want: {
    "unblocked: action points": 1,
    "one card: action points": 1,
    "one card and a boot: action points": 1,
    "two cards: action points": 0
  }
},

{
  name: "Buckwild and Rough Up read the pitch zone for a 6",
  why: "P7 — \"If there is a card with 6 or more {p} in your pitch zone, this gets " +
       "go again / +1{p}.\" A 6 already pitched, against a 2.",
  run(c){
    const go = (nm, pitched) => {
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card(nm, 1, "k1")], pitch: [vanilla("pz", pitched)]},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
      const r = swing(c, g, {t: "play", uid: "k1", from: "hand"});
      return [r.dmg, r.n.sides[0].ap];
    };
    return {
      "Buckwild, a 6 pitched: [damage, action points]": go("Buckwild", 6),
      "Buckwild, a 2 pitched":                         go("Buckwild", 2),
      "Buckwild, a 5 pitched (his ability makes it 6)": go("Buckwild", 5),
      "Rough Up, a 6 pitched":                         go("Rough Up", 6),
      "Rough Up, a 2 pitched":                         go("Rough Up", 2)
    };
  },
  want: {
    "Buckwild, a 6 pitched: [damage, action points]": [7, 1],
    "Buckwild, a 2 pitched": [7, 0],
    "Buckwild, a 5 pitched (his ability makes it 6)": [7, 1],
    "Rough Up, a 6 pitched": [7, 0],
    "Rough Up, a 2 pitched": [6, 0]
  }
},

{
  name: "Mandible Claw goes again once a 6 was discarded this turn",
  why: "P7 — \"If you've discarded a card with 6 or more {p} this turn, this card's " +
       "attacks get go again.\" Bare Fangs discards the 6 for real, then the Claw " +
       "swings; a turn with no such discard keeps no action point.",
  run(c){
    const go = top => {
      const g = c.acting(c.state({res: 9, ap: 2, hand: [c.card("Bare Fangs", 1, "bf")], deck: [vanilla("top", top)],
        gear: [gear(c, "Mandible Claw", "mc")]}, {hp: 30, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
      const a = swing(c, g, {t: "play", uid: "bf", from: "hand"}).n;
      const b = swing(c, a, {t: "activate", uid: "mc", from: "gear"});
      return [b.dmg, b.n.sides[0].ap];
    };
    return {"after a 6 discarded: [Claw damage, action points]": go(6), "after a 2 discarded": go(2)};
  },
  want: {"after a 6 discarded: [Claw damage, action points]": [3, 1], "after a 2 discarded": [3, 0]}
},

{
  name: "Knucklehead is destroyed for a d6, which becomes his base intellect",
  why: "P7 — \"Action - Destroy this: Roll a 6 sided die. Until end of turn, your " +
       "base {i} is the number rolled.\" The witness never saw the AI wear it out. " +
       "The roll is the game's own die (seeded), so the scene asks only its range.",
  run(c){
    const g = c.acting(c.state({res: 0, ap: 1, int: 4, baseInt: 4, gear: [gear(c, "Knucklehead", "kh")], hand: []},
      {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, seed: "knuckle"}));
    /* the ability resolves on activation: no chain link, so no swing() */
    const n = c.reduce(g, {t: "activate", uid: "kh", from: "gear"}, 0), s = n.sides[0];
    return {
      "destroyed": c.H.filed(s, "kh"),
      "intellect is a d6": s.int >= 1 && s.int <= 6,
      "…and it is the die that was rolled": s.int === n.lastRoll,
      "the printed 4 is parked": s.intWas,
      "an action point spent": s.ap
    };
  },
  want: {"destroyed": true, "intellect is a d6": true, "…and it is the die that was rolled": true, "the printed 4 is parked": 4, "an action point spent": 0}
},
{
  name: "Nullrune Gloves: Arcane Barrier 1 is offered against arcane damage, and paying prevents 1",
  why: "P7 — GEAR NEVER USED (the build wears other arms). \"Arcane Barrier 1\": " +
       "the sheet goes to the threatened hero, {r} buys 1 prevented, declining takes " +
       "it all, and the gloves survive either way (a barrier is not a spellvoid).",
  run(c){
    const go = pay => {
      let n = c.open(c.ops(c.state({}, {hp: 20, res: 3, gear: [gear(c, "Nullrune Gloves", "ng")]}, {seed: "ng"}),
        [["arcane", 4]], "Drill Bolt"));
      const asked = n.prompt ? n.prompt.side : null;
      n = c.answer(n, pay ? 0 : null);
      return [asked, n.sides[1].hp, n.sides[1].res, c.H.filed(n.sides[1], "ng")];
    };
    return {"pay: [asked, life, {r}, gloves gone]": go(true), "decline": go(false)};
  },
  want: {"pay: [asked, life, {r}, gloves gone]": [1, 17, 2, false], "decline": [1, 16, 3, false]}
},
{
  name: "Pulping gets dominate when the random discard is a 6",
  why: "P7 (cold judge) — \"If a card with 6 or more {p} is discarded this way, this " +
       "gets dominate.\" Dominate holds the wall to one card from hand: the second " +
       "hand card is refused after a drawn 6, and allowed after a drawn 2.",
  run(c){
    const go = top => {
      let n = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Pulping", 1, "pu")], deck: [vanilla("top", top)]},
        {hp: 20, hand: [vanilla("b1", 1), vanilla("b2", 1)]}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
      n = c.reduce(n, {t: "play", uid: "pu", from: "hand"}, 0);
      for(let i = 0; i < 40 && n.step !== "defend"; i++){
        if(n.prompt){ n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0); continue; }
        const o = c.J.reduce(n, {t: "pass"}, n.priority); if(o.error) break; n = o.state;
      }
      n = c.reduce(n, {t: "defend", uid: "b1"}, 1);
      return !!c.J.legal(n, {t: "defend", uid: "b2"}, 1);
    };
    return {"a 6 discarded: second hand card refused": go(6), "a 2 discarded": go(2)};
  },
  want: {"a 6 discarded: second hand card refused": true, "a 2 discarded": false}
},
];
