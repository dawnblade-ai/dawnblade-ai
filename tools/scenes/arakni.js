/* ARAKNI — the Assassin, and the three activated ABILITIES that were being
   offered in the wrong window.

   THE SENTENCE THAT USED TO SIT HERE SAID THE HERO ABILITY WAS "STILL
   UNREAD", AND IT HAS BEEN FALSE SINCE v3.75. Both clauses are built —
   the stealth-on-a-marked-hero buff and the Agents of Chaos
   transformation — and `tools/audit.js`'s ledger has carried them since
   v3.76. A doc claim is a test with no assertion (v3.41); what is drilled
   below is the equipment route the deck is built on, plus the standing
   attack grant that v3.87 gave it. */
const B = require("../../engine/build.js");
const P0 = require("../../engine/parser.js");

/* Build a piece's ability the way `build.js` does, so a scene exercises the
   real powCard rather than a hand-written stand-in. */
/* P8 helpers — `gear` and `swing` as tools/scenes/dorinthea.js has them: one swing to the end of its chain link,
   no blockers, and `rx` (a hand card) played once when she holds priority in the reaction step; a refusal is
   KEPT as `err` rather than thrown, because asking for the refusal is half of each reaction's scene. ALREADY
   DRIVEN elsewhere, so only cited here (P8, WITNESS.md): Blade Beckoner Boots (blaze.js, bravo.js), Blossom of
   Spring (blaze.js). */
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const swing = (c, n, A, rx) => {
  const hp0 = n.sides[1].hp;
  n = c.reduce(n, A, 0);
  let done = false, reacted = false, err = null;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const o = c.J.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0);
      n = o.error ? c.answer(n, 0) : o.state;
      continue;
    }
    if(n.step === "defend" && !done){ done = true; continue; }
    if(rx && !reacted && n.step === "reaction" && n.priority === 0){
      reacted = true;
      const o = c.J.reduce(n, {t: "play", uid: rx, from: "hand"}, 0);
      if(o.error) err = o.error; else n = o.state;
      continue;
    }
    if(done && !n.pend && !(n.stack || []).length) break;
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp, err};
};
const cast = (c, n, uid) => {
  n = c.reduce(n, {t: "play", uid, from: "hand"}, 0);
  for(let i = 0; i < 40 && ((n.stack || []).length || n.prompt); i++){
    if(n.prompt){ n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0); continue; }
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return n;
};
/* her table: Mark of the Huntsman worn, a hand, a foe at 20 (unmarked unless `foe` says otherwise) */
const table = (c, hand, foe) => c.acting(c.state(
  {name: "Arakni", res: 9, ap: 1, hand, gear: [gear(c, "Mark of the Huntsman", "mh")], deck: [c.card("Shred", 3, "dk")]},
  Object.assign({name: "Them", hp: 20, hand: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));
const DAGGER = {t: "activate", uid: "mh", from: "gear"};
const AT = {t: "play", uid: "at", from: "hand"};
const pox = n => (n.sides[1].board || []).filter(b => b.card.name === "Bloodrot Pox").length;

function ability(P, piece, uid){
  const pw = P.parseHeroPower(piece.tx || "", true);
  if(!pw) return null;
  const line = (piece.tx || "").split(/\n+/).map(l => P.clean(l))
    .find(l => /^(?:once per turn )?(?:attack reaction|action|instant)\s*[-—]/i.test(l)) || "";
  return {name: piece.name + " — ability", pitch: 0, cost: pw.cost, power: null, def: null,
          tt: "Equipment Ability", kw: pw.ga ? ["Go again"] : [],
          tx: line.replace(/^[^:]*:\s*/, "") || pw.eff, sd: pw.sd,
          _instant: pw.kind === "instant", _attackRx: pw.kind === "attackRx",
          uid: "gp" + uid};
}

module.exports = [

{
  name: "Concoct Disorder moves BOTH arsenals, and pays only for two",
  why: "v3.88 — it read `tier: none`, and it is the pool's only CROSS-SEAT " +
       "zone move. The reason it refused is v3.60's: `execute` evaluates " +
       "conditions BEFORE it runs ops, and on an ATTACK card the ops ride " +
       "all the way to RESOLUTION while the `way:` pass fires at " +
       "DECLARATION — so \"if 2 or more cards are put into arsenals this " +
       "way\" was answered against an empty record on every copy, forever.",
  run(c){
    c.H.db(); c.P.fxReset();
    const cd = c.card("Concoct Disorder", 1, 901);
    const filler = (u, nm) => ({uid: u, name: nm, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], pitch: 1, cost: 0, power: 3, def: 2,
      tx: "", kw: []});
    const play = o => {
      o = o || {};
      const g = c.state(
        {hand: [cd], res: 9, ap: 1, deck: [filler(910, "YouTop"), filler(911, "Y2")],
         arsenal: o.youArs ? filler(920, "YouArs") : null},
        {hp: 20, deck: o.foeDeckEmpty ? [] : [filler(930, "FoeTop"), filler(931, "F2")],
         arsenal: null},
        {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
      const out = c.exec(g, cd, "hand", 0, {});
      const n = out.game || out;
      return {put: n._arsWay, ga: !!(n.pend && n.pend.ga),
              you: (n.sides[0].arsenal || {}).name || null,
              foe: (n.sides[1].arsenal || {}).name || null,
              up: !!((n.sides[0].arsenal || {})._faceUp),
              queued: ((n.pend || {}).ops || []).filter(x => x[0] === "eachArsPut").length,
              bad: require("../../engine/invariants.js").errors(n).length};
    };
    const both = play(), oneFull = play({youArs: true}), decked = play({foeDeckEmpty: true});
    return {
      "cards put when both arsenals are empty": both.put,
      "…and it goes again":                     both.ga,
      "yours came off YOUR deck":               both.you,
      "…and theirs off THEIRS":                 both.foe,
      /* FACE-DOWN, read rather than defaulted (v3.69). Read as face UP it
         fires every arrow's put-face-up trigger for BOTH seats. */
      "the put is face-DOWN":                   both.up,
      /* THE OP RAN AT DECLARATION AND IS NOT QUEUED AGAIN. Without the
         pre-run both seats put twice and the second displaces the first. */
      "it is not queued for resolution too":    both.queued,
      "a full arsenal puts nothing":            oneFull.put,
      "…so the go again is denied":             oneFull.ga,
      "an empty deck puts nothing either":      decked.put,
      "…and that is denied too":                decked.ga,
      "no broken board anywhere":               both.bad + oneFull.bad + decked.bad
    };
  },
  want: {
    "cards put when both arsenals are empty": 2,
    "…and it goes again": true,
    "yours came off YOUR deck": "YouTop",
    "…and theirs off THEIRS": "FoeTop",
    "the put is face-DOWN": false,
    "it is not queued for resolution too": 0,
    "a full arsenal puts nothing": 1,
    "…so the go again is denied": false,
    "an empty deck puts nothing either": 1,
    "…and that is denied too": false,
    "no broken board anywhere": 0
  }
},

{
  name: "Night's Embrace lifts EVERY stealth attack, and only those",
  why: "v3.87 — it read `tier: none`, one of the pool's seven unread " +
       "cards, and the gap was that nothing could say \"every attack of " +
       "this shape, until the window closes\". IT IS NOT `buffQ`: that " +
       "grants \"your NEXT attack\" and is SPENT: a standing grant " +
       "consumed by the first swing is weaker than printed, and a " +
       "single-shot grant left standing is stronger.",
  run(c){
    c.H.db(); c.P.fxReset();
    const ne = c.card("Night’s Embrace", 3, 810);
    const fx = c.P.fxParse(ne);
    const stealthy = c.card("Infect", 1, 811);
    const plain = c.card("Wounding Blow", 1, 812);
    /* declare the attack, then settle its power the way both walls do */
    const swing = (atk, held) => {
      const card = Object.assign({}, atk, {uid: atk.uid});
      const g = c.state({hand: [card], res: 9, ap: 1, atkBuff: held || []},
                        {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
      const ex = c.exec(g, card, "hand", 0, {});
      const n = ex.game || ex;
      const lp = c.J.withEffects(n, (fx2, s) => {
        const r = fx2.linkPumps(s, {defenders: 0, handBlockers: 0});
        return {game: r.game, _t: r.total, _held: (r.game.sides[0].atkBuff || []).length};
      });
      return {declared: n.pend && n.pend.total, struck: lp._t, stillHeld: lp._held};
    };
    const held = [{amt: 1, q: {kw: "stealth"}, until: "turn"}];
    const s1 = swing(stealthy, held), s0 = swing(stealthy, []);
    const p1 = swing(plain, held), p0 = swing(plain, []);
    return {
      "what the card grants":              JSON.stringify(fx.ops),
      "the printed +1 is read ONCE":       fx.self,
      "a stealth attack, no grant":        s0.struck,
      "…with the grant standing":          s1.struck,
      "a plain attack, no grant":          p0.struck,
      "…with the grant standing":          p1.struck,
      /* IT IS NOT SPENT — the whole difference from `buffQ`. */
      "the grant is still there afterwards": s1.stillHeld,
      /* AND THE DECLARATION IS UNTOUCHED: read in both places the printed
         +1 lands twice, which is VALUE-DOUBLED on the sweep's own terms. */
      "the declared total is the bare printed power": s1.declared
    };
  },
  want: {
    "what the card grants": "[[\"atkBuff\",1,{\"kw\":\"stealth\"},\"turn\"]]",
    "the printed +1 is read ONCE": 0,
    "a stealth attack, no grant": 3,
    "…with the grant standing": 4,
    "a plain attack, no grant": 4,
    "…with the grant standing": 4,
    "the grant is still there afterwards": 1,
    "the declared total is the bare printed power": 3
  }
},

{
  name: "an attack reaction is refused in the action phase",
  why: "v3.63 — `parseHeroPower`'s match was unanchored and \"REACTION\" " +
       "contains \"ACTION\", so Prey Spotters, Stalker's Steps and Danger " +
       "Digits were BUILT as action-speed abilities and offered in the action " +
       "phase. Sev-3 illegal-play-allowed, live, in a card reporting `full`.",
  run(c){
    const piece = c.card("Prey Spotters", 0, 70);
    const ab = ability(c.P, piece, 70);
    const gr = Object.assign({}, piece, {uid: 70, pow: true, powCard: ab, gi: 0});
    const g0 = c.state({res: 9, ap: 1, gear: [gr]}, {}, {actor: 0, turnPlayer: 0, turn: 3});
    const inAction = Object.assign({}, g0, {phase: "action", step: "layer",
      priority: 0, passed: [], pend: null});
    const why = c.J.legal(inAction, {t: "activate", uid: 70, from: "gear"}, 0);
    return {
      "it is built for the reaction window": ab ? ab._attackRx : null,
      "the action phase refuses it":         /attack-reaction/.test(String(why))
    };
  },
  want: {"it is built for the reaction window": true, "the action phase refuses it": true}
},

{
  name: "…and its printed target is checked BEFORE the piece is destroyed",
  why: "v3.11's rule one route over. Stalker's Steps targets \"attack with " +
       "stealth\"; refusing after the piece is destroyed to pay for it costs " +
       "the player the piece for a play the rules never allowed.",
  run(c){
    const piece = c.card("Stalker's Steps", 0, 71);
    const ab = ability(c.P, piece, 71);
    const gr = Object.assign({}, piece, {uid: 71, pow: true, powCard: ab, gi: 0});
    const plain = {uid: 72, name: "Plain Swing", tt: "Assassin Action - Attack",
                   ty: ["Assassin", "Action", "Attack"], pitch: 1, cost: 0,
                   power: 4, def: 2, tx: "", kw: []};
    const g0 = c.state({res: 9, ap: 1, gear: [gr]}, {}, {actor: 0, turnPlayer: 0, turn: 3});
    const g = Object.assign({}, g0, {phase: "action", step: "reaction", priority: 0,
      passed: [], attacker: 0, stack: [],
      pend: {card: plain, by: 0, total: 4, ga: false, ops: [], onHit: []}});
    const why = c.J.legal(g, {t: "activate", uid: 71, from: "gear"}, 0);
    return {
      "the fixture prints no stealth": c.P.printedKw(plain, "stealth"),
      "the ability is refused":        /isn't one/.test(String(why)),
      "the piece survives the refusal": g.sides[0].gear[0].destroyed !== true
    };
  },
  want: {"the fixture prints no stealth": false, "the ability is refused": true,
         "the piece survives the refusal": true}
},

{
  name: "…and it resolves onto the open link when the target IS legal",
  why: "the control. A gate that refuses everything passes the two scenes " +
       "above perfectly — and go again is a GAIN, so `pend.ga` is what to " +
       "observe rather than a feed line.",
  run(c){
    const piece = c.card("Stalker's Steps", 0, 73);
    const ab = ability(c.P, piece, 73);
    const pool = require("../../data/pool.js");
    const rec = pool.find(r => c.P.isAttack({tt: r.type_text || "", ty: r.types || [], power: r.power})
      && c.P.printedKw({tx: r.functional_text || "", kw: r.card_keywords || []}, "stealth"));
    const stealthy = c.card(rec.name, rec.pitch, 74);
    const g0 = c.state({res: 9, ap: 1}, {}, {actor: 0, turnPlayer: 0, turn: 3});
    const g = Object.assign({}, g0, {stack: [],
      pend: {card: stealthy, by: 0, total: stealthy.power || 3, ga: false,
             ops: [], onHit: [], onHitHero: [], condOnHit: []}});
    const out = c.exec(g, ab, "hero", 0);
    return {
      "the fixture prints stealth": c.P.printedKw(stealthy, "stealth"),
      "the attack goes again":      !!out.pend.ga
    };
  },
  want: {"the fixture prints stealth": true, "the attack goes again": true}
},

{
  name: "Danger Digits jabs with a SECOND dagger, and destroys only that one",
  why: "v3.63 made it REFUSE and wrote down why — its payload names a " +
       "SUBJECT (\"target dagger you control that isn't on the active chain " +
       "link\") that the unanchored `dmg` matcher dropped along with the " +
       "printed \"Destroy the dagger\". That refusal was the honest report " +
       "and a DEBT (v3.38); v4.38 discharges it with a whole-card reader, " +
       "and the clause-level refusal is kept so the fold stays the ONE " +
       "reader of the line.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    c.H.db(); c.P.fxReset();
    const h = W.HEROES.find(x => x.k === "arakni");
    const bd = B.buildSide(h, G.parseDeck(W.DECKS.arakni), c.H.db(), {},
                           RNG.make("scene-jab"), {n: 0}).b;
    const dd = bd.gear.find(g => /Danger Digits/.test(g.name));
    const daggers = bd.gear.filter(g => /\bdagger\b/i.test(g.tt || ""));
    const gear = [Object.assign({}, dd), ...daggers.map(d => Object.assign({}, d))];
    const atk = {uid: 800, name: "Plain Swing", tt: "Generic Action - Attack",
                 ty: ["Generic", "Action", "Attack"], pitch: 1, cost: 0,
                 power: 4, def: 2, tx: "", kw: []};
    const g = c.state({gear, res: 9, ap: 1, hand: [atk]}, {hp: 20, hand: []},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [bd, {}]});
    /* declare an attack, then react to it with the Arms piece */
    let n = c.H.execute(g, atk, "hand", 0, {});
    n = c.H.execute(n, gear[0].powCard, "hero", 0, {});
    const sheet = n.prompt;
    /* name the FIRST dagger */
    let m = c.J.withEffects(n, (fx, st) =>
      fx.applyAnswer(st, c.PM.promptToggleSel(sheet, 0)));
    m = m.game || m;
    const gz = u => (m.sides[0].gear.find(x => x.uid === u) || {});
    return {
      "the piece builds an ability":        !!gear[0].powCard,
      "the sheet offers both daggers":      (sheet && sheet.cards || []).length,
      "the Arms piece pays with itself":    c.H.filed(m.sides[0], gear[0].uid),
      "the defending hero takes the jab":   20 - m.sides[1].hp,
      "the chosen dagger is destroyed":     c.H.filed(m.sides[0], gear[1].uid),
      "the other dagger is still equipped": gz(gear[2].uid).uid === gear[2].uid && !gz(gear[2].uid).destroyed,
      /* RULING-B (ship/rules-qa) reverses v5.17's lapse: CR 1.8.3b's own
         example — "Mark of the Huntsman will be destroyed (if able) and the
         hero will be marked (if able)." The dagger's offer is still asked
         after the jab destroyed it, and choosing it marks them. */
      "…and its own offer is still asked, and choosing it marks them":
        !!(m.prompt && m.prompt.destroyEffect) && !m.sides[1].marked
        && !!c.H.answerAll(m).sides[1].marked
    };
  },
  want: {
    "the piece builds an ability":        true,
    "the sheet offers both daggers":      2,
    "the Arms piece pays with itself":    true,
    "the defending hero takes the jab":   1,
    "the chosen dagger is destroyed":     true,
    "the other dagger is still equipped": true,
    "…and its own offer is still asked, and choosing it marks them": true
  }
},

{
  name: "a stealth attack on a MARKED hero hits harder and goes again",
  why: "v3.75 — her hero read nothing at all, and stealth+marked is the " +
       "whole deck: 18 pool cards print stealth and Mark of the Huntsman " +
       "destroys itself to put the mark on. Three gates, and `printedKw` " +
       "rather than `hasKw` because seven pool cards NAME stealth without " +
       "carrying it.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "arakni");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.arakni), c.H.db(), {},
                          RNG.make("scene-arakni"), {n: 0}).b;
    const stealthy = b.deck.find(x => c.P.printedKw(x, "stealth") && c.P.isAttack(x));
    const plain    = b.deck.find(x => !c.P.printedKw(x, "stealth") && c.P.isAttack(x));
    const swing = (card, marked, wallDef) => {
      const atk = Object.assign({}, card, {uid: 600});
      const wall = wallDef ? {uid: 610, name: "Wall", tt: "Generic Action", pitch: 1,
                              cost: 1, power: 0, def: wallDef, tx: "", kw: []} : null;
      let g = c.state({hand: [atk], res: 9, ap: 1},
                      {hp: 20, marked: marked ? 1 : 0, hand: wall ? [wall] : []},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      let n = c.exec(g, atk, "hand", 0);
      if(wall) n = Object.assign({}, n, {stack: [...n.stack, {k: "def", uid: 610}]});
      return c.J.withEffects(n, (fx, st) => fx.resolveStack(st));
    };
    const base = stealthy.power || 0;
    return {
      "she has the passive at all":       b.stealthMarkedBuff,
      "stealth into a marked hero":       20 - swing(stealthy, true, 0).sides[1].hp,
      "…and unmarked it is one lower":    20 - swing(stealthy, false, 0).sides[1].hp,
      "a non-stealth attack gets nothing": 20 - swing(plain, true, 0).sides[1].hp === (plain.power || 0),
      "the hit keeps her action point":   swing(stealthy, true, 0).sides[0].ap,
      "…and a full block does not":       swing(stealthy, true, 9).sides[0].ap
    };
  },
  want: {
    "she has the passive at all": 1,
    "stealth into a marked hero": 4,
    "…and unmarked it is one lower": 3,
    "a non-stealth attack gets nothing": true,
    "the hit keeps her action point": 1,
    "…and a full block does not": 0
  }
},

{
  name: "she becomes a random Agent of Chaos, and returns to the brood",
  why: "v3.76 — the craziest ability in the pool, and the database cannot " +
       "name its own set: no type, subtype or type_text in 4,952 records " +
       "contains \"Agent\". The six are derived from the CLASS her sentence " +
       "names and the Demi-Hero type, and becoming one swaps the ABILITY " +
       "and nothing else — every Agent prints life `*` and intellect 4.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const E = require("../../engine/effects.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "arakni");
    const db = c.H.db();
    const b = B.buildSide(h, G.parseDeck(W.DECKS.arakni), db, {},
                          RNG.make("scene-brood"), {n: 0}).b;
    const board = marked => c.state({}, {marked: marked ? 1 : 0},
      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}], seed: "scene-brood"});
    const end = g => E.beginEndPhase(g, 0, db);
    /* one end phase with a mark, and one without */
    const on = end(board(true)).game.builds[0];
    const off = end(board(false)).game.builds[0];
    /* …and five in a row, to show it CYCLES rather than sticking */
    let g = board(true); const seen = [];
    for(let i = 0; i < 5; i++){ g = end(g).game; seen.push(g.builds[0].heroRec.n); }
    return {
      "the Agents she can become":    B.agentsOf(db, "chaos").length,
      "marked: she is someone else":  on.heroRec.n !== "Arakni, Web of Deceit",
      "…and knows the way home":      on._brood.n,
      "unmarked: she stays herself":  off.heroRec.n,
      "five end phases, all Agents":  seen.every(n => n !== "Arakni, Web of Deceit"),
      "…and not the same one twice running": new Set(seen).size > 1,
      "her own passive is gone while she is one": on.stealthMarkedBuff,
      "but her life is untouched":    on.hp
    };
  },
  want: {
    "the Agents she can become": 6,
    "marked: she is someone else": true,
    "…and knows the way home": "Arakni, Web of Deceit",
    "unmarked: she stays herself": "Arakni, Web of Deceit",
    "five end phases, all Agents": true,
    "…and not the same one twice running": true,
    "her own passive is gone while she is one": 0,
    "but her life is untouched": 20
  }
},

{
  name: "…and as the Tarantula her daggers bite",
  why: "v3.77 — the first Agent static the engine can run. Before it, every " +
       "Agent's ability refused, so the transformation cost Arakni her own " +
       "readable stealth passive and gave nothing back: a mechanic that is " +
       "a pure DOWNGRADE, shipped quietly. Mark of the Huntsman x2 is in " +
       "her own gear and is a real swinging Dagger, so the event is on the " +
       "board she plays with. The sword is matched to the dagger's printed " +
       "power so the two swings differ by the drain and nothing else.",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const db = c.H.db();
    const h = W.HEROES.find(x => x.k === "arakni");
    const brood = B.buildSide(h, G.parseDeck(W.DECKS.arakni), db, {},
                              RNG.make("scene-tara"), {n: 0}).b;
    const tara = B.agentsOf(db, "chaos").find(a => /Tarantula/.test(a.n));
    const asTara = Object.assign({}, brood, B.heroAbilities(tara, tara.n),
                                 {_brood: brood.heroRec});
    const dagger = Object.assign({},
      brood.gear.find(g => /\bdagger\b/i.test(g.tt || "")), {uid: 940});
    const sword = {uid: 941, name: "Plain Sword", tt: "Generic Weapon - Sword (1H)",
                   ty: ["Generic", "Weapon", "Sword"], power: dagger.power,
                   cost: null, pitch: 0, def: null, kw: [],
                   tx: "Once per Turn Action - {r}: Attack"};
    /* a swing, all the way through the damage step */
    const swing = (build, piece) => {
      const g = c.state({gear: [piece], res: 9, ap: 1, hand: []},
                        {hp: 20, hand: []},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [build, {}]});
      const n = c.H.execute(g, piece, "weapon", 0, {});
      return 20 - c.J.withEffects(n, (fx, st) => fx.resolveStack(st)).sides[1].hp;
    };
    return {
      "she prints the drain, the brood does not": tara.tx.match(/lose (\d+)\{h\}/)[1],
      "in the brood, the dagger swings for its printed power": swing(brood, dagger),
      "as the Tarantula it takes one more":                    swing(asTara, dagger),
      "a sword of the same power takes none of it":            swing(asTara, sword),
      "and the brood itself never drains":                     brood.daggerDrain
    };
  },
  want: {
    "she prints the drain, the brood does not": "1",
    "in the brood, the dagger swings for its printed power": 1,
    "as the Tarantula it takes one more": 2,
    "a sword of the same power takes none of it": 1,
    "and the brood itself never drains": 0
  }
}
,

{
  name: "Mark of the Huntsman OFFERS its destroy — it no longer marks for free",
  why: "v4.37 — the card prints \"you may choose to destroy this and mark " +
       "them\" and the loose `mark` matcher claimed the whole payload, so " +
       "the mark landed FREE and unrefusable. Wrong in both directions at " +
       "once: taking the mark without paying is stronger than printed, and " +
       "being unable to decline is weaker. It read `tier: full` throughout " +
       "and 2512 drills stayed green with the destroy deleted.",
  run(c){
    c.H.db(); c.P.fxReset();
    const dagger = u => Object.assign({}, c.card("Mark of the Huntsman", 0), {uid: u});
    const swing = () => {
      const g = c.state({gear: [dagger(950)], res: 9, ap: 1, hand: []},
                        {hp: 20, hand: []},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
      const n = c.H.execute(g, g.sides[0].gear[0], "weapon", 0, {});
      return c.J.withEffects(n, (fx, st) => fx.resolveStack(st));
    };
    const answer = (g, choice) => {
      const r = c.J.withEffects(g, (fx, m) => fx.applyAnswer(m, c.PM.promptChoose(m.prompt, choice)));
      return r.game || r;
    };
    const offered = swing();
    const paid = answer(swing(), "pay");
    const kept = answer(swing(), "decline");
    return {
      "the swing alone marks nobody":       offered.sides[1].marked,
      "a sheet is offered instead":         !!offered.prompt && offered.prompt.tag,
      "and its price is the dagger itself": offered.prompt && offered.prompt.destroyUid,
      "paying marks them":                  paid.sides[1].marked,
      "…and pays the printed price":        c.H.filed(paid.sides[0], 950),
      "declining marks nobody":             kept.sides[1].marked,
      "…and keeps the dagger":              !!kept.sides[0].gear[0].destroyed
    };
  },
  want: {
    "the swing alone marks nobody":       false,
    "a sheet is offered instead":         "pay",
    "and its price is the dagger itself": 950,
    "paying marks them":                  true,
    "…and pays the printed price":        true,
    "declining marks nobody":             false,
    "…and keeps the dagger":              false
  }
},

{
  name: "Topsy Turvy sends every deck-top put to the bottom until the turn ends",
  why: "The pool's only replacement effect over a zone move, and it names " +
       "\"a deck\", so it binds both seats. Its line read nothing and the " +
       "piece had no ability at all; building it meant censusing every writer " +
       "that puts a card on top of a deck, because a writer that forgets to " +
       "ask puts the card on top anyway. The first draft of the zone move " +
       "restarted its own else-if chain, and every arsenal put fell through " +
       "to a list write as well — which only driving the real moves found.",
  run(c){
    c.H.db(); c.P.fxReset();
    const tt = c.card("Topsy Turvy", 0, 77); B.equipPiece(tt);
    const deck = pre => [1, 2, 3].map(i => c.card("Raging Onslaught", 1, pre + i));
    const g = Object.assign(c.state({res: 9, ap: 1, gear: [tt], deck: deck("m"),
                                     grave: [c.card("Wounding Blow", 1, "gy1")]},
                                    {deck: deck("t"), hand: [c.card("Brutal Assault", 1, "h1")]},
                                    {turn: 3, actor: 0, turnPlayer: 0}),
      {phase: "action", step: "layer", priority: 0, passed: [], stack: [], chain: []});
    const on = c.reduce(g, {t: "activate", uid: "gp77"}, 0);
    /* THEIR card, forced from hand onto their deck (Boulder Drop's rider). */
    const theirs = c.ops(on, [["foeHandToDeck", 1]], "scene");
    /* MY card, picked from my graveyard onto my deck (Memorial Ground's). */
    /* PICKED BY UID, NEVER BY POSITION (v4.79): the destroyed piece is filed
       at once, so the graveyard holds Topsy Turvy itself in front of gy1. */
    const sheet = c.open(Object.assign({}, on,
      {promptQ: [{tag: "pick", side: 0, src: "scene", zone: "grave", to: "deckTop", min: 1, max: 1}]}));
    const mine = c.answer(sheet, ((sheet.prompt || {}).cards || []).findIndex(x => x.uid === "gy1"));
    const ended = c.E.beginEndPhase(on, 0, c.H.db()).game;
    const last = sd => (sd.deck[sd.deck.length - 1] || {}).uid;
    return {
      "activating it destroys the piece":        c.H.filed(on.sides[0], 77),
      "their forced put lands on the bottom":    last(theirs.sides[1]),
      "…not on top":                             theirs.sides[1].deck[0].uid,
      "my pick lands on the bottom too":         last(mine.sides[0]),
      "the replacement is gone at the end phase": "deckFlip" in ended
    };
  },
  want: {
    "activating it destroys the piece":        true,
    "their forced put lands on the bottom":    "h1",
    "…not on top":                             "t1",
    "my pick lands on the bottom too":         "gy1",
    "the replacement is gone at the end phase": false
  }
},

{
  name: "her go-again lines: the Huntsman's swing, two attacks, and two set-ups that wait for the attack they name",
  why: "P8 — six \"Go again\" lines the witness never saw fire (CR 5.3.5: a GAIN of one action point). Mark of the " +
       "Huntsman swings for {r}{r} and +1 into a MARKED hero (the hit takes the mark off). Orb-Weaver Spinneret's " +
       "+3 waits for a STEALTH attack (Infect, 3) and gives the dagger nothing; Up Sticks and Run's +4 waits for a " +
       "DAGGER attack. The Huntsman's own \"you may destroy this and mark them\" is the scene \"Mark of the " +
       "Huntsman OFFERS its destroy\" above; this driver declines every may.",
  run(c){
    const hunt = m => (r => [r.dmg, r.n.sides[0].ap, r.n.sides[0].res, !!r.n.sides[1].marked])(swing(c, table(c, [], {marked: m}), DAGGER));
    const o = {"the Huntsman, unmarked: [damage, ap, resources left of 9, still marked]": hunt(0),
               "the Huntsman, marked": hunt(1)};
    for(const nm of ["Hyper Inflation", "Pick Up the Point"])
      o[nm + ": [damage, ap]"] = (r => [r.dmg, r.n.sides[0].ap])(swing(c, table(c, [c.card(nm, 1, "at")]), AT));
    for(const nm of ["Orb-Weaver Spinneret", "Up Sticks and Run"]){
      const set = () => cast(c, table(c, [c.card(nm, 1, "ac"), c.card("Infect", 1, "at")]), "ac");
      o[nm + ": [ap after it, then the dagger's damage, then Infect's]"] =
        [set().sides[0].ap, swing(c, set(), DAGGER).dmg, swing(c, set(), AT).dmg];
    }
    /* the cold judge's gap: "Equip a Graphene Chelicera token" — a STEALTH dagger, so the +3 lands on it too */
    const ow = cast(c, table(c, [c.card("Orb-Weaver Spinneret", 1, "ac")]), "ac");
    const ch = ow.sides[0].gear.find(g => g.name === "Graphene Chelicera");
    const cold = c.acting(c.state({name: "Arakni", res: 9, ap: 1, hand: [], gear: [Object.assign({}, ch)], deck: []},
                                  {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
    o["the Chelicera it equips: damage after Spinneret / on a fresh turn"] =
      [swing(c, ow, {t: "activate", uid: ch.uid, from: "gear"}).dmg, swing(c, cold, {t: "activate", uid: ch.uid, from: "gear"}).dmg];
    return o;
  },
  want: {
    "the Huntsman, unmarked: [damage, ap, resources left of 9, still marked]": [1, 1, 7, false],
    "the Huntsman, marked": [2, 1, 7, false],
    "Hyper Inflation: [damage, ap]": [4, 1],
    "Pick Up the Point: [damage, ap]": [3, 1],
    "Orb-Weaver Spinneret: [ap after it, then the dagger's damage, then Infect's]": [1, 1, 6],
    "Up Sticks and Run: [ap after it, then the dagger's damage, then Infect's]": [1, 5, 3],
    "the Chelicera it equips: damage after Spinneret / on a fresh turn": [4, 1]
  }
},

{
  name: "her four reactions land on the attack their text names, and are refused on any other",
  why: "P8 — four attack reactions, each with a printed target, none of them seen firing. Each is played on a " +
       "legal target (the Huntsman is a DAGGER attack; Infect, 3, is an attack ACTION card with STEALTH) and asked " +
       "for on the wrong one. Scar Tissue marks on the hit; Spike with Bloodrot adds a second Pox beside Infect's " +
       "own; Stains of the Redback gives go again and costs {r} less into a marked hero; Two Sides to the Blade's " +
       "modes have disjoint targets, so the board picks the one that fits (parser.js, \"THE BOARD PICKS THE " +
       "MODE\") — the dagger gets +3 alone, Infect +3 and the mark — and an attack that is neither is refused.",
  run(c){
    const R = (rx, p, onDagger, foe, atk) => {
      const r = swing(c, table(c, [c.card(rx, p, "rx")].concat(onDagger ? [] : [c.card(atk || "Infect", 1, "at")]), foe),
                      onDagger ? DAGGER : AT, "rx");
      return r.err ? "refused" : [r.dmg, !!r.n.sides[1].marked, pox(r.n), r.n.sides[0].ap, r.n.sides[0].res];
    };
    return {
      "Scar Tissue on the dagger: [damage, marked, Pox, ap, resources left]": R("Scar Tissue", 1, true),
      "Scar Tissue on Infect":                       R("Scar Tissue", 1, false),
      "Spike with Bloodrot on Infect":               R("Spike with Bloodrot", 0, false),
      "Spike with Bloodrot on the dagger":           R("Spike with Bloodrot", 0, true),
      "Stains of the Redback on Infect":             R("Stains of the Redback", 1, false),
      "Stains of the Redback on Infect, marked":     R("Stains of the Redback", 1, false, {marked: 1}),
      "Stains of the Redback on the dagger":         R("Stains of the Redback", 1, true),
      "Two Sides to the Blade on the dagger":        R("Two Sides to the Blade", 0, true),
      "Two Sides to the Blade on Infect":            R("Two Sides to the Blade", 0, false),
      "Two Sides to the Blade on Hyper Inflation":   R("Two Sides to the Blade", 0, false, null, "Hyper Inflation")
    };
  },
  want: {
    "Scar Tissue on the dagger: [damage, marked, Pox, ap, resources left]": [4, true, 0, 1, 7],
    "Scar Tissue on Infect": "refused",
    "Spike with Bloodrot on Infect": [6, false, 2, 0, 8],
    "Spike with Bloodrot on the dagger": "refused",
    "Stains of the Redback on Infect": [6, false, 1, 1, 8],
    "Stains of the Redback on Infect, marked": [6, false, 1, 1, 9],
    "Stains of the Redback on the dagger": "refused",
    "Two Sides to the Blade on the dagger": [4, false, 0, 1, 6],
    "Two Sides to the Blade on Infect": [6, true, 1, 0, 8],
    "Two Sides to the Blade on Hyper Inflation": "refused"
  }
}

];
