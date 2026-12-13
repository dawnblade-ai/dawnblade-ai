/* BRAVO — the Guardian. His deck read 100% and his hero ability read 0%,
   which was the sharpest illustration in the pool of why deck coverage was
   never the binding constraint. His hero landed at v3.72 and needed no new
   machinery: Azalea's v3.71 arsenal build already turns a card face up,
   fires its triggers and stamps a conditional bonus onto it.

   The rest of these drill the rule his deck leans on: how many cards may be
   declared against an attack. */
const B = require("../../engine/build.js");

const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
/* P7: one swing to the end of its chain link. `blocks` are the defender's
   uids, declared at the defend step; `react` runs once when the attacker
   holds priority in the reaction step. Returns the state, the damage and
   what each blocker was worth when declared. */
const swing = (c, n, A, blocks, react) => {
  const hp0 = n.sides[1].hp, worth = {};
  n = c.reduce(n, A, 0);
  let done = false, reacted = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){ n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0); continue; }
    if(n.step === "defend" && !done){
      for(const u of blocks || []){ worth[u] = c.J.defValueNow(n, 1, u); n = c.reduce(n, {t: "defend", uid: u}, 1); }
      done = true; continue;
    }
    if(react && !reacted && n.step === "reaction" && n.priority === 0){ reacted = true; n = react(n); continue; }
    if(done && !n.pend && !(n.stack || []).length) break;
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp, worth};
};
const surge = (c, uid) => ({card: c.card("Seismic Surge", 0, uid), kind: "token", spent: false, uid});

module.exports = [

{
  name: "dominate holds the wall to one card from hand",
  why: "v3.64 — `judge.legal`'s defend branch mentioned dominate NOWHERE AT " +
       "ALL, so at the table any number of cards could be declared against " +
       "it. The trainer's only cap was the dummy's own tuned heuristic. " +
       "Macho Grande reads `tier: full`, so no coverage tool could see it.",
  run(c){
    const atk = c.card("Macho Grande", 3, 60);
    const blk = uid => ({uid, name: "Blocker " + uid, tt: "Guardian Action",
                         pitch: 1, cost: 1, power: 2, def: 3, tx: "", kw: []});
    const g0 = c.state({res: 9, ap: 1}, {hand: [blk(61), blk(62)], gear: []},
                       {actor: 0, turnPlayer: 0, turn: 3});
    const g = Object.assign({}, g0, {phase: "action", step: "defend", priority: 0,
      passed: [], attacker: 0, stack: [],
      pend: {card: atk, by: 0, target: {kind: "hero"}, total: atk.power || 6,
             ga: false, ops: [], onHit: []}});
    const first = c.reduce(g, {t: "defend", uid: 61}, 1);
    const why = c.J.legal(first, {t: "defend", uid: 62}, 1);
    return {
      "the printed keyword is active": c.P.hasKwNow(atk, "dominate"),
      "one blocker is legal":  c.J.legal(g, {t: "defend", uid: 61}, 1),
      "a second is refused":   /more than 1/.test(String(why)),
      "withdrawing stays legal": c.J.legal(first, {t: "defend", uid: 61}, 1)
    };
  },
  want: {
    "the printed keyword is active": true,
    "one blocker is legal": null,
    "a second is refused": true,
    "withdrawing stays legal": null
  }
},

{
  name: "a plain attack still takes two blockers",
  why: "the control. Without it the scene above passes just as well against " +
       "a judge that refused every second defender in the game.",
  run(c){
    const atk = {uid: 63, name: "Plain Swing", tt: "Guardian Action - Attack",
                 ty: ["Guardian", "Action", "Attack"], pitch: 1, cost: 0,
                 power: 6, def: 2, tx: "", kw: []};
    const blk = uid => ({uid, name: "Blocker " + uid, tt: "Guardian Action",
                         pitch: 1, cost: 1, power: 2, def: 3, tx: "", kw: []});
    const g0 = c.state({res: 9, ap: 1}, {hand: [blk(64), blk(65)], gear: []},
                       {actor: 0, turnPlayer: 0, turn: 3});
    const g = Object.assign({}, g0, {phase: "action", step: "defend", priority: 0,
      passed: [], attacker: 0, stack: [],
      pend: {card: atk, by: 0, target: {kind: "hero"}, total: 6,
             ga: false, ops: [], onHit: []}});
    const first = c.reduce(g, {t: "defend", uid: 64}, 1);
    const both = c.reduce(first, {t: "defend", uid: 65}, 1);
    return {
      "a second blocker is legal": c.J.legal(first, {t: "defend", uid: 65}, 1),
      "the wall really holds two": (both.sides[1].blockH || []).length,
      "the attack carries no cap": (both.pend || {}).defCap || null
    };
  },
  want: {"a second blocker is legal": null, "the wall really holds two": 2,
         "the attack carries no cap": null}
},

{
  name: "Confidence caps the wall at two NON-BLOCK cards, and equipment counts",
  why: "v3.64 — Full of Bravado reads `tier: full` in lyath's deck and its " +
       "entire payoff is this token, which read `none` and did nothing. " +
       "Block is a TYPE, so a declared piece of equipment is a non-block card.",
  run(c){
    const atk = {uid: 66, name: "Plain Swing", tt: "Guardian Action - Attack",
                 ty: ["Guardian", "Action", "Attack"], pitch: 1, cost: 0,
                 power: 6, def: 2, tx: "", kw: []};
    const blk = c.card("Test of Might", 1, 67);
    const iron = {uid: 68, name: "Iron", tt: "Guardian Equipment - Chest", def: 2, gi: 0};
    const hand = {uid: 69, name: "Hand Card", tt: "Guardian Action",
                  pitch: 1, cost: 1, power: 2, def: 3, tx: "", kw: []};
    const g0 = c.state({res: 9, ap: 1}, {hand: [hand, blk], gear: [iron]},
                       {actor: 0, turnPlayer: 0, turn: 3});
    const g = Object.assign({}, g0, {phase: "action", step: "defend", priority: 0,
      passed: [], attacker: 0, stack: [],
      pend: {card: atk, by: 0, target: {kind: "hero"}, total: 6, ga: false,
             ops: [], onHit: [], defCap: {n: 1, count: "nonBlock", q: null}}});
    /* the gear fills the cap … */
    const after = c.reduce(g, {t: "defend", uid: 68}, 1);
    return {
      "the fixture really is a Block card": /block/i.test(blk.tt || ""),
      "equipment fills the cap":  /more than 1 non-block/.test(String(c.J.legal(after, {t: "defend", uid: 69}, 1))),
      "a Block card is still declarable": c.J.legal(after, {t: "defend", uid: 67}, 1)
    };
  },
  want: {
    "the fixture really is a Block card": true,
    "equipment fills the cap": true,
    "a Block card is still declarable": null
  }
},

{
  name: "his hero ability turns a face-down card up and rewards CRUSH",
  why: "v3.72 — his deck read 100% and his hero read 0%: `parseHeroPower` " +
       "refused \"turn a face-down card in your arsenal face-up\", so " +
       "`build.js` built him no powCard and neither board could offer it. " +
       "The bonus is gated on the card CARRYING crush, not mentioning it.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "bravo");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.bravo), c.H.db(), {},
                          RNG.make("scene-bravo"), {n: 0}).b;
    const crush = b.deck.find(x => c.P.printedKw(x, "crush"));
    const turn = card => {
      const g = c.state({arsenal: Object.assign({}, card, {uid: 810}), deck: [],
                         res: 9, ap: 1, hand: []}, {},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      return c.exec(g, b.HPOW, "hero", -1);
    };
    const up = turn(crush);
    /* THE STAMPS ARE ONLY REAL IF THEY ARE SPENT. `pend.total` and
       `pend.defCap` are what the chain and both walls are built from. */
    const armed = Object.assign({}, up,
      {sides: up.sides.map((s, i) => i ? s : {...s, ap: 1, res: 9})});
    const swing = c.exec(armed, up.sides[0].arsenal, "arsenal", -1);
    /* Crash and Bash is the one pool card that MENTIONS crush and does not
       carry it — the fixture that tells `printedKw` from `hasKw`. */
    const bait = turn(c.card("Crash and Bash", 1)).sides[0].arsenal;
    return {
      "he has a hero power at all":     !!b.HPOW,
      "the card is turned face up":     up.sides[0].arsenal._faceUp === true,
      "a crush card gains +2 power":    up.sides[0].arsenal._arsPow,
      "…and dominate":                  up.sides[0].arsenal._arsKw,
      "it swings for base + 2":         swing.pend.total - (crush.power || 0),
      "…and the wall is held to one":   swing.pend.defCap,
      "he paid and tapped":             [up.sides[0].res, up.sides[0].heroTapped],
      "a card that only MENTIONS crush gains nothing": bait._arsPow
    };
  },
  want: {
    "he has a hero power at all": true,
    "the card is turned face up": true,
    "a crush card gains +2 power": 2,
    "…and dominate": ["dominate"],
    "it swings for base + 2": 2,
    "…and the wall is held to one": {n: 1, count: "hand"},
    "he paid and tapped": [7, true],
    "a card that only MENTIONS crush gains nothing": undefined
  }
},

{
  name: "a granted on-hit ability was refused by a gate nobody had taught",
  why: "v3.96 — `condOnHit` is a conditionally GRANTED on-hit ability " +
       "(v3.10) re-checked at the HIT, so it has its OWN evaluator, a much " +
       "smaller copy of the vocabulary `execute`'s condition loop answers. " +
       "Nothing compared them. Measured by asking the PARSER: SEVEN " +
       "conditions reach `condOnHit` across the pool and the evaluator " +
       "knew FOUR — so Goon Beatdown's boo, Goon Tactics' mill and Hot on " +
       "Their Heels' mark were granted, carried onto the link, and then " +
       "refused. All three read `tier: full`, because the HEAD parses.",
  run(c){
    const P = require("../../engine/parser.js");
    const junk = (nm, uid) => ({name: nm, uid, pitch: 1, cost: 0, power: 3,
      tt: "Generic Action - Attack", ty: ["Generic","Action","Attack"], tx: "", kw: []});
    const aura = i => ({uid: "au" + i, kind: "aura", spent: false,
      card: {name: "A" + i, uid: "au" + i, tt: "Generic Token - Aura",
             ty: ["Generic","Token","Aura"], tx: "", kw: []}});
    const hit = (nm, pitch, o) => {
      P.fxReset();
      const card = Object.assign(c.card(nm, pitch), {uid: "atk1"});
      const board = []; for(let i = 0; i < (o.auras || 0); i++) board.push(aura(i));
      const chain = []; for(let i = 0; i < (o.drac || 0); i++) chain.push({n: "d" + i, kind: "atk", drac: true});
      const g = Object.assign(c.state(
        {name: "Alice", hand: [card], res: 9, ap: 1, board},
        {name: "Bob", hp: 20, deck: [junk("Top", "t1"), junk("Next", "t2")]},
        {turn: 3, turnPlayer: 0}), {phase: "action", step: "layer", chain});
      g.builds = [{}, {}];
      const o1 = c.exec(g, card, "hand", 0, {});
      const n1 = o1.game || o1;
      if(!n1.pend) return {};
      const r = c.J.withEffects(n1, (fx, m) => {
        const x = fx.linkPayload(m, {total: m.pend.total, pumps: 0, heroHit: true});
        return x.game || x;
      });
      const out = r.game || r;
      return {boo: (out.sides[0].hist || {}).booed || 0,
              marked: !!out.sides[1].marked,
              deck: (out.sides[1].deck || []).length,
              gy: (out.sides[1].grave || []).map(x => x.name)};
    };
    return {
      "Goon Beatdown boos at three auras":   hit("Goon Beatdown", 3, {auras: 3}).boo,
      "…and not at one":                     hit("Goon Beatdown", 3, {auras: 1}).boo,
      "Goon Tactics mills THEIR deck":        hit("Goon Tactics", 3, {auras: 3}).gy,
      "…and not below the threshold":         hit("Goon Tactics", 3, {auras: 1}).gy,
      "Hot on Their Heels marks at 2 links":  hit("Hot on Their Heels", 1, {drac: 2}).marked,
      "…and not at none":                     hit("Hot on Their Heels", 1, {drac: 0}).marked
    };
  },
  want: {
    "Goon Beatdown boos at three auras": 1,
    "…and not at one": 0,
    "Goon Tactics mills THEIR deck": ["Top"],
    "…and not below the threshold": [],
    "Hot on Their Heels marks at 2 links": true,
    "…and not at none": false
  }
},

{
  name: "every crush rider lands at the table on a real 4-or-more hit, each on the zone it names",
  why: "P7 — nine \"Crush - When this deals 4 or more damage to a hero, …\" lines " +
       "the witness never saw fire. Each card is played from hand, unblocked, into " +
       "a foe holding a hand card, an arsenal card, a helm and a Seismic Surge. The " +
       "payloads are drilled headless in test/crush.test.js; this is the table route.",
  run(c){
    const hit = nm => {
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card(nm, 1, "cr")], arsenal: c.card("Raging Onslaught", 3, "ma")},
        {hp: 20, hand: [c.card("Raging Onslaught", 1, "fh")], arsenal: c.card("Raging Onslaught", 2, "fa"),
         gear: [gear(c, "Blade Beckoner Helm", "fg")], board: [surge(c, "st")], deck: [c.card("Raging Onslaught", 3, "fd")]},
        {actor: 0, turnPlayer: 0, turn: 3}));
      const r = swing(c, g, {t: "play", uid: "cr", from: "hand"});
      const s = r.n.sides[1], mine = r.n.sides[0];
      const out = [];
      if(!s.hand.length) out.push("hand card to deck top: " + s.deck[0].uid);
      if(s.gear[0].curDef != null && s.gear[0].curDef < s.gear[0].def) out.push("helm -1{d}");
      if(!s.arsenal) out.push("arsenal to deck bottom: " + s.deck[s.deck.length - 1].uid);
      if(!mine.arsenal) out.push("MY arsenal gone too");
      if(!(s.board || []).length) out.push("Surge destroyed");
      for(const t of s.nextTurn || []) out.push("next turn: " + t.kind + " " + t.amt);
      return out;
    };
    const o = {};
    for(const nm of ["Boulder Drop", "Buckling Blow", "Cartilage Crush", "Chokeslam", "Debilitate",
                     "Fault Line", "Crush the Weak", "Disable", "Flatten the Field"]) o[nm] = hit(nm);
    return o;
  },
  want: {
    "Boulder Drop": ["hand card to deck top: fh"],
    "Buckling Blow": ["helm -1{d}"],
    "Cartilage Crush": ["next turn: firstActionTax 1"],
    "Chokeslam": ["next turn: noPump 0"],
    "Debilitate": ["next turn: firstAtkMinus 2"],
    "Fault Line": ["arsenal to deck bottom: fa", "MY arsenal gone too"],
    "Crush the Weak": ["next turn: noSmallAtk 3"],
    "Disable": ["arsenal to deck bottom: fa"],
    "Flatten the Field": ["Surge destroyed"]
  }
},

{
  name: "a crush hit of 3 runs no rider, and a hit of exactly 4 does",
  why: "P7 — the threshold is printed (4 or more), and the hit is the event: a " +
       "Boulder Drop blocked down to 3 leaves the hand alone.",
  run(c){
    const blk = {uid: "b1", name: "Drill Wall", tt: "Generic Action", ty: ["Generic", "Action"], tx: "", kw: [], def: 4, pitch: 1, cost: 0};
    const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Boulder Drop", 1, "cr")]},
      {hp: 20, hand: [blk, c.card("Raging Onslaught", 1, "fh")], deck: [c.card("Raging Onslaught", 3, "fd")]},
      {actor: 0, turnPlayer: 0, turn: 3}));
    const r = swing(c, g, {t: "play", uid: "cr", from: "hand"}, ["b1"]);
    /* and exactly 4 does: the same swing into a 3 */
    const g4 = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Boulder Drop", 1, "cr")]},
      {hp: 20, hand: [Object.assign({}, blk, {def: 3}), c.card("Raging Onslaught", 1, "fh")], deck: [c.card("Raging Onslaught", 3, "fd")]},
      {actor: 0, turnPlayer: 0, turn: 3}));
    const r4 = swing(c, g4, {t: "play", uid: "cr", from: "hand"}, ["b1"]);
    return {"damage": r.dmg, "their hand": r.n.sides[1].hand.map(x => x.uid),
            "exactly 4: [damage, their deck top]": [r4.dmg, r4.n.sides[1].deck[0].uid]};
  },
  want: {"damage": 3, "their hand": ["fh"], "exactly 4: [damage, their deck top]": [4, "fh"]}
},

{
  name: "Fault Line is +1 with a card in his arsenal",
  why: "P7 — \"If you have a card in your arsenal, this gets +1{p}.\" Blocked by " +
       "a 4, so the crush (and its arsenal sweep) does not muddy the count.",
  run(c){
    const go = ars => {
      const blk = {uid: "b1", name: "Drill Wall", tt: "Generic Action", ty: ["Generic", "Action"], tx: "", kw: [], def: 4, pitch: 1, cost: 0};
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Fault Line", 1, "fl")], arsenal: ars ? c.card("Raging Onslaught", 3, "ma") : null},
        {hp: 20, hand: [blk]}, {actor: 0, turnPlayer: 0, turn: 3}));
      return swing(c, g, {t: "play", uid: "fl", from: "hand"}, ["b1"]).dmg;
    };
    return {"with an arsenal card: damage through a 4": go(true), "with none": go(false)};
  },
  want: {"with an arsenal card: damage through a 4": 4, "with none": 3}
},

{
  name: "Titan's Fist is +1 with a cost-3 card in the pitch zone, and Pummel's hammer mode adds 4",
  why: "P7 — \"If there is a card with cost 3 or more in your pitch zone, this gets " +
       "+1{p}.\" and Pummel's \"Target club or hammer weapon attack gets +4{p}\". " +
       "The hammer swings at {r}{r}{r}; Pummel is played in the reaction step.",
  run(c){
    const go = (cost, pummel) => {
      const pz = Object.assign(c.card("Raging Onslaught", 3, "pz"), {cost});
      const g = c.acting(c.state({res: 9, ap: 1, pitch: [pz], gear: [gear(c, "Titan's Fist", "tf")],
        hand: pummel ? [c.card("Pummel", 1, "pm")] : []}, {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      return swing(c, g, {t: "activate", uid: "tf", from: "gear"}, [],
        pummel ? n => c.reduce(n, {t: "play", uid: "pm", from: "hand"}, 0) : null).dmg;
    };
    return {"a cost-3 card pitched: damage": go(3, false), "a cost-2 card pitched": go(2, false),
            "a cost-2 card pitched, then Pummel": go(2, true)};
  },
  want: {"a cost-3 card pitched: damage": 4, "a cost-2 card pitched": 3, "a cost-2 card pitched, then Pummel": 7}
},

{
  name: "Pummel's attack-card mode: +4 and a discard on the hit, only on a cost-2-or-more card",
  why: "P7 — \"Target attack action card with cost 2 or more gets +4{p} and 'When " +
       "this hits a hero, they discard a card.'\" On Zealous Belting (cost 2, the boundary) it lands; " +
       "on a cost-1 attack there is no legal target.",
  run(c){
    const go = atk => {
      const g = c.acting(c.state({res: 9, ap: 1, hand: [atk, c.card("Pummel", 1, "pm")]},
        {hp: 30, hand: [c.card("Raging Onslaught", 1, "fh")], deck: [c.card("Raging Onslaught", 3, "fd")]},
        {actor: 0, turnPlayer: 0, turn: 3}));
      let refused = null;
      const r = swing(c, g, {t: "play", uid: atk.uid, from: "hand"}, [], n => {
        refused = !!c.J.legal(n, {t: "play", uid: "pm", from: "hand"}, 0);
        return refused ? n : c.reduce(n, {t: "play", uid: "pm", from: "hand"}, 0);
      });
      return [refused, r.dmg, r.n.sides[1].grave.map(x => x.uid)];
    };
    const cheap = {uid: "ch", name: "Drill Jab", tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"],
                   tx: "", kw: [], power: 3, def: 2, pitch: 1, cost: 1};
    /* Zealous Belting (cost 2, no crush) — the boundary, and no second on-hit to race the discard */
    return {"on a cost-2 attack: [refused, damage, their graveyard]": go(c.card("Zealous Belting", 1, "zb")),
            "on a cost-1 attack": go(cheap)};
  },
  want: {"on a cost-2 attack: [refused, damage, their graveyard]": [false, 9, ["fh"]],
         "on a cost-1 attack": [true, 3, []]}
},

{
  name: "Zealous Belting goes again when a bigger card sits in the pitch zone",
  why: "P7 — \"If there is a card in your pitch zone with {p} greater than this " +
       "card's base {p}, this gets go again.\" Its base is 5: a 6 pitched, then a 5.",
  run(c){
    const go = pw => {
      const pz = Object.assign(c.card("Raging Onslaught", 3, "pz"), {power: pw});
      const g = c.acting(c.state({res: 9, ap: 1, pitch: [pz], hand: [c.card("Zealous Belting", 1, "zb")]},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      return swing(c, g, {t: "play", uid: "zb", from: "hand"}).n.sides[0].ap;
    };
    return {"a 6 pitched: action points": go(6), "a 5 pitched": go(5)};
  },
  want: {"a 6 pitched: action points": 1, "a 5 pitched": 0}
},

{
  name: "Basalt Boots are +1 with a Seismic Surge; Blade Beckoner Helm is +1 against a weapon",
  why: "P7 — \"If you control a Seismic Surge token, this gets +1{d}.\" and \"This " +
       "gets +1{d} while defending a weapon attack.\" Each piece blocks a real swing; " +
       "its worth is read at the declaration (judge.defValueNow).",
  run(c){
    const go = (piece, board, weapon) => {
      const g = c.acting(c.state({res: 9, ap: 1, gear: [gear(c, "Titan's Fist", "tf")], hand: [c.card("Boulder Drop", 1, "bd")]},
        {hp: 20, hand: [], board, gear: [gear(c, piece, "pc")]}, {actor: 0, turnPlayer: 0, turn: 3}));
      return swing(c, g, weapon ? {t: "activate", uid: "tf", from: "gear"} : {t: "play", uid: "bd", from: "hand"}, ["pc"]).worth.pc;
    };
    return {
      "Boots with a Surge":       go("Basalt Boots", [surge(c, "st")], false),
      "Boots with none":          go("Basalt Boots", [], false),
      "Helm v the hammer":        go("Blade Beckoner Helm", [], true),
      "Helm v Boulder Drop":      go("Blade Beckoner Helm", [], false)
    };
  },
  want: {"Boots with a Surge": 2, "Boots with none": 1, "Helm v the hammer": 2, "Helm v Boulder Drop": 1}
},
];
