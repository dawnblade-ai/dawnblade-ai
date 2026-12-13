/* BRIAR — the Elemental Runeblade. Her Embodiments are her engine, and
   Cloud Cover is the pool's plainest prevention, which is why it is the
   card that proves ward reaches the table at all. */
/* P9 helpers (the P8 recipe). `sceneRun` plays one card for seat 0 and runs the stack, every sheet (first
   answer; seat 1 SPENDS its first arcane barrier when `o.soak`) and any chain to its end; `table` is Briar with
   {r} 9 and one action point; `gear` equips a piece the way the build does. ALREADY DRIVEN elsewhere, so only
   cited here (P9, WITNESS.md): Blade Beckoner Boots/Gauntlets/Helm (blaze.js, bravo.js), Blossom of Spring
   (blaze.js), Sigil of Suffering (viserai.js), Scar for a Scar (dorinthea.js); Rush of Power and Second Strike
   (this file). */
const B = require("../../engine/build.js");
const sceneRun = (c, g, A, o) => {
  o = o || {};
  const hp0 = g.sides[1].hp;
  let n = c.reduce(g, A, 0);
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      if(n.prompt.tag === "soak" && o.soak){ n = c.answer(n, 0); continue; }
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
const table = (c, me, foe) => c.acting(c.state(
  Object.assign({name: "Briar", res: 9, ap: 1, hand: [], board: [], deck: [c.card("Fry", 1, "dk")]}, me || {}),
  Object.assign({name: "Them", hp: 20, hand: [], board: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};

module.exports = [

{
  name: "Burn Up's delayed grant waits for a HIT, not for the next attack",
  why: "v4.41 — read as a `buffQ` entry of zero power with a rider (v3.34), " +
       "and with `q: null` such an entry is spent by whatever is DECLARED " +
       "next. Driven: swing 1 blocked to nothing took the grant and lost it, " +
       "so swing 2 connected for its base with `pend.onHit` empty. The card " +
       "read `tier: full` throughout and WEAKER than printed, so the one-" +
       "sided fairness sweep was blind too. Briar decks it twice.",
  run(c){
    const vanilla = uid => ({uid, name: "Probe Swing " + uid,
      tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"],
      tx: "", kw: [], gkw: [], power: 4, pitch: 1, cost: 0, def: 2});
    const burn = c.card("Burn Up // Shock", 1, 70);
    /* THE TOP HALF IS DECLARED. Melding would resolve Shock's own 1 arcane
       too and the life total could not tell the two apart. */
    let g = c.acting(c.state({res: 9, ap: 3, hand: [burn, vanilla(71), vanilla(72)]},
      {hp: 20, hand: [], gear: []}, {actor: 0, turnPlayer: 0, turn: 3, seed: "burnup"}));
    g = Object.assign({}, g, {builds: [{}, {}]});
    g = c.reduce(g, {t: "play", uid: 70, from: "hand"}, 0);
    g = c.reduce(g, {t: "split", half: 0}, 0);
    const armed = (g.sides[0].hitNext || []).length;
    const hpOnPlay = g.sides[1].hp;

    /* SWING ONE IS BLOCKED TO NOTHING — CR 7.5.5, no damage is no hit. */
    g = Object.assign({}, g, {phase: "action", step: "layer", priority: 0,
                              passed: [], stack: [], pend: null});
    g = c.reduce(g, {t: "play", uid: 71, from: "hand"}, 0);
    g = c.passTo(g, "defend");
    const wall = {uid: 73, name: "Iron Wall", tt: "Generic Action - Attack",
                  ty: ["Generic", "Action", "Attack"], tx: "", kw: [], gkw: [],
                  power: 1, pitch: 1, cost: 0, def: 9};
    const sides = g.sides.slice();
    sides[1] = Object.assign({}, sides[1], {hand: [wall]});
    g = Object.assign({}, g, {sides});
    g = c.reduce(g, {t: "defend", uid: 73, from: "hand"}, 1);
    g = c.passTo(g, "resolution");
    const afterMiss = {hp: g.sides[1].hp, kept: (g.sides[0].hitNext || []).length};

    /* SWING TWO CONNECTS — printed, THIS is the hit that pays. */
    g = Object.assign({}, g, {phase: "action", step: "layer", priority: 0,
                              passed: [], stack: [], pend: null, chainOpen: false,
                              chain: [], chainCards: []});
    g = c.reduce(g, {t: "play", uid: 72, from: "hand"}, 0);
    g = c.passTo(g, "resolution");

    return {
      "grants armed by the top half": armed,
      "life lost on PLAY": 20 - hpOnPlay,
      "life lost to the BLOCKED swing": 20 - afterMiss.hp,
      "the grant survives the miss": afterMiss.kept,
      "life left after the swing that HITS": g.sides[1].hp,
      "and the grant is spent": (g.sides[0].hitNext || []).length
    };
  },
  want: {
    "grants armed by the top half": 1,
    "life lost on PLAY": 0,
    "life lost to the BLOCKED swing": 0,
    "the grant survives the miss": 1,
    /* 20 - 4 swing - 4 arcane */
    "life left after the swing that HITS": 12,
    "and the grant is spent": 0
  }
},

{
  name: "ward soaks damage AT THE TABLE",
  why: "v3.67 — `judge.js` applied `hp - total` and read `.ward` nowhere at " +
       "all, so Cloud Cover did nothing there while reading `tier: full`. " +
       "The arcane twin had been shared since `arcaneHit` was written, which " +
       "is what made the plain one look wired.",
  run(c){
    const atk = {uid: 90, name: "Probe Swing", tt: "Generic Action - Attack",
                 ty: ["Generic", "Action", "Attack"], tx: "", kw: [],
                 power: 5, pitch: 1, cost: 0, def: 2};
    const swing = wardPool => {
      let g = c.acting(c.state({res: 9, ap: 1, hand: [atk]},
        {hp: 20, ward: wardPool, hand: [], gear: []},
        {actor: 0, turnPlayer: 0, turn: 3, seed: "ward"}));
      g = Object.assign({}, g, {builds: [{}, {}]});
      g = c.reduce(g, {t: "play", uid: 90, from: "hand"}, 0);
      return c.passTo(g, "resolution");
    };
    const bare = swing(0), warded = swing(3);
    return {
      "life lost with no ward": 20 - bare.sides[1].hp,
      "life lost through ward 3": 20 - warded.sides[1].hp,
      "damage recorded as DEALT": warded.pend ? warded.pend.dealt : null,
      "the pool is spent": warded.sides[1].ward
    };
  },
  want: {
    "life lost with no ward": 5,
    "life lost through ward 3": 2,
    "damage recorded as DEALT": 2,
    "the pool is spent": 0
  }
},

{
  name: "a fully prevented swing is NOT a hit",
  why: "CR 7.5.5 — if prevention means no damage is dealt, it is no longer a " +
       "hit. Subtracting ward from life alone would leave `pend.dealt`, every " +
       "on-hit clause, crush and the soul all firing off damage that never " +
       "landed, which is the half that makes this a rules bug rather than a " +
       "display one.",
  run(c){
    const atk = {uid: 91, name: "Probe Swing", tt: "Generic Action - Attack",
                 ty: ["Generic", "Action", "Attack"], tx: "", kw: [],
                 power: 5, pitch: 1, cost: 0, def: 2};
    let g = c.acting(c.state({res: 9, ap: 1, hand: [atk]},
      {hp: 20, ward: 9, hand: [], gear: []},
      {actor: 0, turnPlayer: 0, turn: 3, seed: "ward2"}));
    g = Object.assign({}, g, {builds: [{}, {}]});
    g = c.reduce(g, {t: "play", uid: 91, from: "hand"}, 0);
    const out = c.passTo(g, "resolution");
    return {
      "life lost": 20 - out.sides[1].hp,
      "damage recorded as DEALT": out.pend ? out.pend.dealt : null
    };
  },
  want: {"life lost": 0, "damage recorded as DEALT": 0}
},

{
  name: "her Embodiment of Lightning pops on an attack action card only",
  why: "v3.22 built one reader for four tokens after Runechant had been " +
       "special-cased BY NAME and the other three read `tier: none`. The " +
       "weapon half is part of the printed trigger: three of the four say " +
       "\"or activate a weapon attack\" and the Embodiment does not, so " +
       "dropping the distinction makes her token stronger than printed.",
  run(c){
    const tok = c.card("Embodiment of Lightning", 0);
    const onBoard = () => ({card: Object.assign({}, tok, {uid: "t1"}), kind: "aura", uid: "t1"});
    const atk = {uid: 92, name: "Probe Swing", tt: "Generic Action - Attack",
                 ty: ["Generic", "Action", "Attack"], tx: "", kw: [],
                 power: 4, pitch: 1, cost: 0, def: 2};
    const wpn = {uid: 93, name: "Probe Weapon", tt: "Warrior Weapon - Sword (2H)",
                 ty: ["Warrior", "Weapon"], tx: "", kw: [], power: 4, pitch: 0, cost: 0};
    const fire = (card, from) => {
      const g = Object.assign({}, c.state({hand: [], board: [onBoard()], res: 9, ap: 1},
        {hp: 20}, {turn: 3}), {builds: [{}, {}]});
      return c.exec(g, card, from, 0);
    };
    const byCard = fire(atk, "hand"), byWeapon = fire(wpn, "weapon");
    return {
      "an attack action card pops it": (byCard.sides[0].board || []).length,
      "…and that attack goes again":   !!(byCard.pend && byCard.pend.ga),
      "a weapon swing leaves it alone": (byWeapon.sides[0].board || []).length,
      "…and that swing does not":      !!(byWeapon.pend && byWeapon.pend.ga)
    };
  },
  want: {
    "an attack action card pops it": 0,
    "…and that attack goes again": true,
    "a weapon swing leaves it alone": 1,
    "…and that swing does not": false
  }
}
,

{
  name: "Rush of Power's quickstrike gate decides the pump",
  why: "v3.99 — \"Quickstrike - If this has go again, it gets +1{p}\" was " +
       "claimed WHOLE by the loose pump matcher, gate and all, so all three " +
       "printings pumped unconditionally. `tier: full`, and STRONGER than " +
       "printed: the fairness sweep's COND-BYPASSED needs an unconditional " +
       "TWIN to compare against, and a gate that simply disappears leaves " +
       "nothing to compare (v3.57).",
  run(c){
    const swing = (gaNext) => {
      const card = c.card("Rush of Power", 1, "rop");
      const g = c.acting(Object.assign(c.state({hand: [card], res: 9, ap: 1, gaNext: !!gaNext},
                                               {hp: 40}, {turn: 3}), {builds: [{}, {}]}));
      const out = c.exec(g, card, "hand", 0);
      const n = out.game || out;
      let total = null;
      c.J.withEffects(n, (fx, m) => { total = fx.linkPumps(m, {equipDefenders: 0, handBlockers: 0, defenders: []}).total; return m; });
      return total;
    };
    const printed = c.card("Rush of Power", 1).power;
    return {
      "its printed power": printed,
      "with no go again it swings for the printed number": swing(false),
      "with go again the printed +1 applies": swing(true),
      "and the two differ, which is the whole of the gate": swing(true) - swing(false)
    };
  },
  want: {
    "its printed power": 3,
    "with no go again it swings for the printed number": 3,
    "with go again the printed +1 applies": 4,
    "and the two differ, which is the whole of the gate": 1
  }
},

{
  name: "Second Strike's printed go again is an action point",
  why: "v3.99 — \"this gets +1{p} and go again\" was read as the pump ALONE, " +
       "so three printings lost a printed ACTION POINT (CR 5.3.5, and this " +
       "project's own \"most valuable keyword in the game to get wrong\"). " +
       "WEAKER than printed, so the one-sided sweep is blind, and `tier: " +
       "full`, so coverage is too.",
  run(c){
    const S = require("../../engine/sides.js");
    const play = (dealt) => {
      const card = c.card("Second Strike", 1, "ss");
      /* v6.60: "dealt damage" is `hist.dmg` (damage that landed), no longer `atk` */
      const hist = Object.assign({}, S.freshHist(), dealt ? {atk: 1, dmg: 1} : {atk: 1});
      const g = c.acting(Object.assign(c.state({hand: [card], res: 9, ap: 1, hist},
                                               {hp: 40}, {turn: 3}), {builds: [{}, {}]}));
      const out = c.exec(g, card, "hand", 0);
      const n = out.game || out;
      const done = c.J.withEffects(n, (fx, m) => {
        const r = fx.linkPayload(m, {total: m.pend.total, pumps: 0, heroHit: true});
        return r.game || r;
      });
      return {ga: !!(n.pend && n.pend.ga), ap: (done.game || done).sides[0].ap};
    };
    const cold = play(false), hot = play(true);
    return {
      "no damage dealt this turn — no go again": cold.ga,
      "…and the action point stays spent":       cold.ap,
      "damage dealt — the printed go again lands": hot.ga,
      "…and CR 5.3.5 hands the action point back": hot.ap
    };
  },
  want: {
    "no damage dealt this turn — no go again": false,
    "…and the action point stays spent": 0,
    "damage dealt — the printed go again lands": true,
    "…and CR 5.3.5 hands the action point back": 1
  }
},

{
  name: "Jack Be Quick's optional cost pays out both halves",
  why: "v3.99 — its rider reads \"this gets +1{p} and go again\", and the " +
       "rider's ops come back from `applyPrompt` and go straight to " +
       "`runOps`, which had NO `self` case. So the Nimblism was banished " +
       "and NOTHING was granted: v2.04's free-ability bug read from the " +
       "other end — pay, receive nothing.",
  run(c){
    const fx = c.P.fxParse(c.card("Jack Be Quick", 1));
    const card = c.card("Jack Be Quick", 1, "jbq");
    const g = c.acting(Object.assign(c.state({hand: [card], res: 9, ap: 1},
                                             {hp: 40}, {turn: 3}), {builds: [{}, {}]}));
    const out = c.exec(g, card, "hand", 0);
    const n = out.game || out;
    const before = n.pend.total;
    const paid = c.ops(n, [["self", 1]], "Jack Be Quick");
    const after = (paid.game || paid);
    return {
      "the rider carries the pump":     fx.optCost.ops.some(o => o[0] === "self"),
      "…and the go again beside it":    fx.optCost.ops.some(o => o[0] === "ga"),
      "the pump reaches the open link": after.pend.total - before,
      "and the cost is a graveyard banish, not a hand one": fx.optCost.zone
    };
  },
  want: {
    "the rider carries the pump": true,
    "…and the go again beside it": true,
    "the pump reaches the open link": 1,
    "and the cost is a graveyard banish, not a hand one": "grave"
  }
},

{
  name: "Jack Be Quick steals an ally for the rest of the action phase, and it goes home tapped",
  why: "v4.74 — the pool's only control change, recorded rather than " +
       "half-built at v4.68 because moving the entry without its OWNER is a " +
       "card that works until it dies and then files into the wrong " +
       "graveyard (v3.23). The steal crosses the ally UNTAPPED with its " +
       "owner stamped on the entry and the card, and step (0) of the end " +
       "phase hands it back — tapped, if it swung for the thief.",
  run(c){
    const jbq = c.card("Jack Be Quick", 1, "jbq"), sw = c.card("Swabbie", 2, "sw");
    let g = Object.assign(c.state({res: 9, ap: 2, hand: [jbq], board: []},
      {hp: 20, res: 0, hand: [], board: [{card: sw, kind: "ally", uid: "sw", spent: true, life: sw.life}]},
      {turn: 3, actor: 0, turnPlayer: 0}),
      {phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []});
    const settle = n => { for(let i = 0; i < 60 && n.priority != null && (n.pend || n.step !== "layer"); i++)
      n = c.reduce(n, {t: "pass"}, n.priority); return n; };
    g = settle(c.H.drain(c.reduce(g, {t: "play", uid: "jbq", from: "hand"}, 0)));
    const took = g.sides[0].board.find(b => b.uid === "sw");
    const hpBefore = g.sides[1].hp;
    g = settle(c.H.drain(c.reduce(g, {t: "activate", uid: "sw", target: "hero"}, 0)));
    const back = c.E.beginEndPhase(g, 0).game;
    const home = back.sides[1].board.find(b => b.uid === "sw");
    return {
      "the ally is on the thief's board":     !!took,
      "…untapped, and owned by the other seat": took ? [took.spent, took.owner] : null,
      "it swings at its owner for its 7":     hpBefore - g.sides[1].hp,
      "the end phase hands it back":          !!home,
      "…tapped, and unstamped":               home ? [home.spent, home.owner === undefined] : null
    };
  },
  want: {
    "the ally is on the thief's board": true,
    "…untapped, and owned by the other seat": [false, 1],
    "it swings at its owner for its 7": 7,
    "the end phase hands it back": true,
    "…tapped, and unstamped": [true, true]
  }
},
{
  name: "every plain \"Go again\" in her deck hands the action point back",
  why: "P9 — WITNESS.md (v7.97) lists eight \"Go again\" lines as never fired, the two Meld cards among them. " +
       "Each is played for real at one action point (an attack's chain run to its end) and the point is read after.",
  run(c){
    const out = {};
    for(const nm of ["Arcane Seeds // Life", "Burn Up // Shock", "Fry", "Sizzle", "Sprout Strength", "Weave Lightning",
                     "Ravenous Rabble", "Nimblism"])
      out[nm + ": action points after"] = sceneRun(c, table(c, {hand: [c.card(nm, 1, "x"), c.card("Fry", 3, "h2")]}),
                                                   {t: "play", uid: "x", from: "hand"}).n.sides[0].ap;
    return out;
  },
  want: {"Arcane Seeds // Life: action points after": 1, "Burn Up // Shock: action points after": 1,
         "Fry: action points after": 1, "Sizzle: action points after": 1, "Sprout Strength: action points after": 1,
         "Weave Lightning: action points after": 1, "Ravenous Rabble: action points after": 1,
         "Nimblism: action points after": 1}
},

{
  name: "go again on a condition: Lightning Surge from arsenal, Entwine Lightning fused, Path of Same Ends when its arcane lands",
  why: "P9 — \"If this was played from arsenal, it gets go again\" (Lightning Surge: arsenal and hand); \"If this " +
       "was fused, it gets go again\" (Entwine Lightning: fused with a Lightning card from hand, and not fused); " +
       "\"When this attacks a hero, deal 1 arcane damage to them. If damage is dealt this way, this gets go again\" " +
       "(Path of Same Ends with no {r} for its instant: the arcane lands, and Nullrune Gloves' barrier soaks it).",
  run(c){
    const surge = from => {
      const ls = c.card("Lightning Surge", 1, "x");
      return sceneRun(c, table(c, from === "hand" ? {hand: [ls]} : {arsenal: ls}), {t: "play", uid: "x", from}).n.sides[0].ap;
    };
    const entwine = fuse => {
      const lt = {name: "Light Junk", uid: "l1", pitch: 3, cost: 0, tt: "Elemental Lightning Action",
                  ty: ["Elemental", "Lightning", "Action"], tx: "", kw: []};
      let n = c.reduce(table(c, {hand: [c.card("Entwine Lightning", 1, "x"), lt]}), {t: "play", uid: "x", from: "hand"}, 0);
      n = c.reduce(n, {t: "fuse", uid: fuse ? "l1" : null}, 0);
      return sceneRun(c, n, {t: "pass"}).n.sides[0].ap;
    };
    const path = soak => {
      const r = sceneRun(c, table(c, {hand: [c.card("Path of Same Ends", 1, "x")], res: 0},
                                  {gear: [gear(c, "Nullrune Gloves", "ng")], hand: [c.card("Fry", 3, "fh")]}),
                         {t: "play", uid: "x", from: "hand"}, {soak});
      return [r.n.sides[0].ap, r.dmg];
    };
    return {"Lightning Surge from arsenal: action points": surge("arsenal"),
            "Lightning Surge from hand": surge("hand"),
            "Entwine Lightning fused: action points": entwine(true),
            "Entwine Lightning not fused": entwine(false),
            "Path of Same Ends, the arcane lands: [ap, damage]": path(false),
            "Path of Same Ends, the barrier soaks it": path(true)};
  },
  want: {"Lightning Surge from arsenal: action points": 1,
         "Lightning Surge from hand": 0,
         "Entwine Lightning fused: action points": 1,
         "Entwine Lightning not fused": 0,
         "Path of Same Ends, the arcane lands: [ap, damage]": [1, 4],
         "Path of Same Ends, the barrier soaks it": [0, 3]}
}

];

