/* IYSLANDER — "Essence of Ice"

   "If it's not your turn, you may play blue non-attack action cards from
    your arsenal as though they were instants.
    Whenever you play an Ice card during an opponent's turn, create a
    Frostbite token under their control."

   BOTH SENTENCES ARE ABOUT ACTING ON THE OPPONENT'S TURN, which is what
   makes the speed grant her whole identity rather than a rider — and
   14 pool records print "as though it were an instant" and not one was
   read until v3.36. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const P = require("../../engine/parser.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

/* P8 helpers. `drive` plays one action for seat 0 and runs the stack and every sheet to the end, declaring
   `blocks` for seat 1 at the defend step; a pay sheet is answered `pay` (or `decline` when `pay` is false), any
   other sheet with its first answer. ALREADY DRIVEN elsewhere, so only cited here (P8, WITNESS.md): Blade
   Beckoner Boots/Gauntlets/Helm (blaze.js, bravo.js), Nullrune Gloves (kayo.js). */
const drive = (c, g, A, o) => {
  o = o || {};
  const hp0 = g.sides[1].hp;
  let n = c.reduce(g, A, 0), done = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const s = n.prompt.side || 0;
      if(n.prompt.tag === "pay"){
        n = c.reduce(c.reduce(n, {t: "promptChoose", choice: o.pay === false ? "decline" : "pay"}, s), {t: "promptConfirm"}, s);
        continue;
      }
      const x = c.J.reduce(n, {t: "promptConfirm"}, s);
      n = x.error ? c.answer(n, 0) : x.state;
      continue;
    }
    if(n.step === "defend" && !done){
      for(const u of o.blocks || []) n = c.reduce(n, {t: "defend", uid: u}, 1);
      done = true; continue;
    }
    if(!n.pend && !(n.stack || []).length && (done || n.step === "layer" || n.step == null)) break;
    const x = c.J.reduce(n, {t: "pass"}, n.priority);
    if(x.error) break;
    n = x.state;
  }
  return {n, dmg: hp0 - n.sides[1].hp};
};
/* her table: a hand, a foe at 20, one action point unless `me` says otherwise */
const table = (c, hand, me, foe) => c.acting(c.state(
  Object.assign({name: "Iyslander", res: 9, ap: 1, hand, deck: [c.card("Ice Bolt", 3, "dk")]}, me || {}),
  Object.assign({name: "Them", hp: 20, hand: [], board: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));
const PLAY = uid => ({t: "play", uid, from: "hand"});

function built(c, k){
  const W = loadData();
  const h = W.HEROES.find(x => x.k === k);
  return B.buildSide(h, G.parseDeck(W.DECKS[k]), c.H.db(), {},
                     RNG.make("scene-" + k), {n: 0}).b;
}

module.exports = [

{
  name: "a blue non-attack in her ARSENAL plays at instant speed — and only there",
  why: "v3.36 — the grant is a WINDOW, and widening it in one place put " +
       "her on a NEGATIVE action point: `playableWhy` decides whether the " +
       "play is legal and `playWindowFor` decides which window it happens " +
       "in, so a play allowed in the instant window and then charged as " +
       "an action is CR 4.4.3e's \"points are lost, never owed\". The zone " +
       "is the CALLER's answer — her line frees the ARSENAL, and a caller " +
       "that says nothing gets \"hand\", which denies the grant.",
  run(c){
    const b = built(c, "iyslander");
    const blueNon = b.deck.find(x => x.pitch === 3 && !/attack/i.test(x.tt || "")
                                  && /action/i.test(x.tt || ""));
    const red = b.deck.find(x => x.pitch === 1);
    /* "IF IT'S NOT YOUR TURN" IS THE CLAUSE'S FIRST GATE and it is the
       whole point of the card — acting on the opponent's turn. The first
       draft of this scene omitted it and read the grant as dead. */
    const o = {arsenalInstant: b.arsenalInstant, notYourTurn: true};
    return {
      "her passive is built":               b.arsenalInstant,
      "a BLUE non-attack from the arsenal": P.playsAsInstant(blueNon, {...o, zone: "arsenal"}),
      "…the same card from HAND":           P.playsAsInstant(blueNon, {...o, zone: "hand"}),
      "…a RED card from the arsenal":       P.playsAsInstant(red, {...o, zone: "arsenal"}),
      "…and on HER OWN turn, nothing":      P.playsAsInstant(blueNon,
                                              {...o, zone: "arsenal", notYourTurn: false}),
      "a caller that names no zone gets nothing": P.playsAsInstant(blueNon, o)
    };
  },
  want: {
    "her passive is built": true,
    "a BLUE non-attack from the arsenal": true,
    "…the same card from HAND": false,
    "…a RED card from the arsenal": false,
    "…and on HER OWN turn, nothing": false,
    "a caller that names no zone gets nothing": false
  }
},

{
  name: "a Frostbite is an AURA under THEIR control, and it taxes them",
  why: "v2.74 — it was an integer `frost` on the side that NOTHING read, " +
       "written by one hardcoded line, so Frost Spike's \"create a " +
       "Frostbite token\" resolved to nothing at all. It is a board aura " +
       "now, the tax lives in `effCost`, and it shatters when it bites.",
  run(c){
    const b = built(c, "iyslander");
    const g = c.state({res: 9, ap: 1, hand: [], board: []},
                      {hp: 20, board: [], res: 3, hand: []},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    const n = c.H.runOps(g, [["token", "Frostbite", 1, "foe"]], "Frost Spike");
    const foe = n.sides[1];
    const card = {name: "Any Card", cost: 2, pitch: 1, tt: "Generic Action",
                  ty: ["Generic", "Action"], kw: [], tx: "", uid: 1};
    return {
      "it lands on THEIR board":       (foe.board || []).length,
      "…counted off the board":        P.frostCount(foe),
      "there is no stored integer":    foe.frost === undefined,
      "a 2-cost card costs them":      P.effCost(card, foe),
      "…and costs ME nothing extra":   P.effCost(card, n.sides[0])
    };
  },
  want: {
    "it lands on THEIR board": 1,
    "…counted off the board": 1,
    "there is no stored integer": true,
    "a 2-cost card costs them": 3,
    "…and costs ME nothing extra": 2
  }
},

{
  name: "the two Ice Fusion riders fire, and only when both halves are true",
  why: "v3.97 — both cards print \"If this was FUSED and deals damage to a " +
       "hero, …\", both parsed the gate perfectly, and both were consulted " +
       "by NOTHING: `condOnHit` is read at exactly one site, inside " +
       "`linkPayload`, and a NON-ATTACK never opens a `pend`. The gate was " +
       "not unknown — the ROUTE was missing, which v3.96 recorded and this " +
       "version discharged. The machinery was already there: `_dmgWay` " +
       "(v3.62, recorded inside arcaneHit's left>0 branch so CR 7.5.5 " +
       "governs it) and the late `way:` pass (v3.60).",
  run(c){
    const P = require("../../engine/parser.js");
    const ice = uid => ({name: "Ice Junk" + uid, uid, pitch: 3, cost: 0,
      tt: "Elemental Ice Wizard Action", ty: ["Elemental","Ice","Wizard","Action"], tx: "", kw: []});
    const plain = uid => ({name: "Plain" + uid, uid, pitch: 3, cost: 0,
      tt: "Generic Action", ty: ["Generic","Action"], tx: "", kw: []});
    /* v4.27 — THE REVEAL IS NAMED. Fusion's printed "you MAY reveal" is a
       real additional cost now, settled before the card resolves and
       riding on the state as `_fuseUid`; holding an Ice card is no longer
       the same thing as having PAID with it, which is the third row
       below. */
    const play = (nm, extra, reveal) => {
      P.fxReset();
      const card = Object.assign(c.card(nm, 1), {uid: "c1"});
      const g = Object.assign(c.state(
        {name: "Alice", hand: [card, extra], res: 9, ap: 1, board: []},
        {name: "Bob", hp: 20, hand: [plain("j1")], board: []},
        {turn: 3, turnPlayer: 0}), {phase: "action", step: "layer"});
      g.builds = [{}, {}];
      if(reveal != null) g._fuseUid = reveal;
      const o = c.exec(g, card, "hand", 0, {});
      return o.game || o;
    };
    const pcOn = play("Polar Cap", ice("i1"), "i1"), pcOff = play("Polar Cap", plain("p1"));
    const pcNo = play("Polar Cap", ice("i1"));
    const aiOn = play("Aether Icevein", ice("i1"), "i1"), aiOff = play("Aether Icevein", plain("p1"));
    return {
      "fused, Polar Cap creates the token":  (pcOn.sides[1].board || []).map(b => b.card.name),
      "unfused, it creates nothing":         (pcOff.sides[1].board || []).map(b => b.card.name),
      "declined with the card in hand, nothing either": (pcNo.sides[1].board || []).map(b => b.card.name),
      "…and the arcane lands either way":    [pcOn.sides[1].hp, pcOff.sides[1].hp],
      "fused, Aether Icevein asks THEM to pay": !!aiOn.prompt,
      "…and it is addressed to their seat":  aiOn.prompt && aiOn.prompt.side,
      "unfused, nobody is asked":            !!aiOff.prompt
    };
  },
  want: {
    "fused, Polar Cap creates the token": ["Frostbite"],
    "unfused, it creates nothing": [],
    "declined with the card in hand, nothing either": [],
    "…and the arcane lands either way": [16, 16],
    "fused, Aether Icevein asks THEM to pay": true,
    "…and it is addressed to their seat": 1,
    "unfused, nobody is asked": false
  }
},

{
  name: "Ice Eternal asks for X before the payment, and X is what it creates",
  why: "v4.72 — the pool's only X-cost card was REFUSED for seventy " +
       "versions, and the reason recorded was wrong about which half was " +
       "missing: its printed cost is \"XX\" and the database carries no " +
       "number for it, so `effCost` priced it at ZERO — a free card at any " +
       "X. Reading the mint alone would have shipped that. X is declared " +
       "BEFORE the payment (a cost cannot be a queued prompt, v3.34), the " +
       "bound is what the seat could raise, and an undeclared X creates " +
       "nothing — inert, never free (v2.04).",
  run(c){
    const table = () => {
      const ie = Object.assign(c.card("Ice Eternal", 3), {uid: "ie"});
      return Object.assign(c.state({res: 4, ap: 1, hand: [ie]},
                                   {hp: 20, hand: [], board: [], res: 0},
                                   {turn: 3, actor: 0, turnPlayer: 0}),
        {phase: "action", step: "layer", priority: 0, passed: [false, false],
         stack: [], chain: [], chainCards: []});
    };
    const asked = c.reduce(table(), {t: "play", uid: "ie", from: "hand"}, 0);
    const at = x => c.H.drain(c.reduce(asked, {t: "xval", x}, 0));
    const frosts = sd => (sd.board || []).filter(b => /^frostbite$/i.test(b.card.name)).length;
    const two = at(2), none = at(0);
    return {
      "the play is asked for X first":        asked.pending && asked.pending.kind,
      "…bounded by what 4 resources pay":     asked.pending && asked.pending.max,
      "X = 2 makes Frostbites under THEM":    frosts(two.sides[1]),
      "…none under her":                      frosts(two.sides[0]),
      "…and costs XX = 4":                    4 - two.sides[0].res,
      "X = 0 makes none and costs nothing":   [frosts(none.sides[1]), none.sides[0].res],
      "unfused, the arcane rider stays quiet": two.sides[1].hp
    };
  },
  want: {
    "the play is asked for X first": "xval",
    "…bounded by what 4 resources pay": 2,
    "X = 2 makes Frostbites under THEM": 2,
    "…none under her": 0,
    "…and costs XX = 4": 4,
    "X = 0 makes none and costs nothing": [0, 4],
    "unfused, the arcane rider stays quiet": 20
  }
},

{
  name: "her generic attacks: Look Tuff's toll, Wounded Bull's grudge",
  why: "P8 — two lines the witness never saw fire. \"When this attacks, it gets -1{p} unless you pay {r}\" is a " +
       "sheet at the attack, paid or not (8 or 7, and the resource is spent only when paid). \"If you have less " +
       "{h} than an opposing hero, it gets +1{p}\" reads life at the play: behind, level and ahead.",
  run(c){
    const tuff = pay => (r => [r.dmg, r.n.sides[0].res])(drive(c, table(c, [c.card("Look Tuff", 1, "at")]), PLAY("at"), {pay}));
    const bull = me => drive(c, table(c, [c.card("Wounded Bull", 1, "at")], {hp: me}), PLAY("at")).dmg;
    return {"Look Tuff paid: [damage, resources left of 9]": tuff(true),
            "Look Tuff declined: [damage, resources left of 9]": tuff(false),
            "Wounded Bull at 15 / 20 / 25 against 20": [bull(15), bull(20), bull(25)]};
  },
  want: {"Look Tuff paid: [damage, resources left of 9]": [8, 5],
         "Look Tuff declined: [damage, resources left of 9]": [7, 6],
         "Wounded Bull at 15 / 20 / 25 against 20": [8, 7, 7]}
},

{
  name: "On the Horizon looks at the top of her deck when it blocks, and shows it to her alone",
  why: "P8 — \"When this defends, look at the top card of your deck.\" The parser read the look and left it with " +
       "the PLAY-time ops, and On the Horizon is a Block: never played, so the look fired on neither board. It " +
       "rides `fx.onDef` now and `defendsTriggers` runs it at the wall. A look is not a reveal (HIDDEN HANDS H1): " +
       "the card is shown to her seat and stays on top.",
  run(c){
    const plain = {uid: "pa", name: "Plain Swing", tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"],
                   tx: "", kw: [], power: 6, def: 3, pitch: 1, cost: 0};
    const g = c.acting(c.state({name: "Them", res: 9, ap: 1, hand: [plain]},
      {name: "Iyslander", hp: 20, hand: [c.card("On the Horizon", 1, "oh")],
       deck: [c.card("Ice Bolt", 3, "top"), c.card("Frosting", 3, "d2")]}, {actor: 0, turnPlayer: 0, turn: 3}));
    const r = drive(c, g, {t: "play", uid: "pa", from: "hand"}, {blocks: ["oh"]});
    /* THE CONTROL: Drag Down prints the same trigger ("when this defends an attack, the attack gets -3{p}") on a
       DEFENSE REACTION, which is played, so its payload must stay on the play. Played in her reaction step. */
    const dd = c.acting(c.state({name: "Them", res: 9, ap: 1, hand: [Object.assign({}, plain)]},
      {name: "Iyslander", hp: 20, res: 3, hand: [c.card("Drag Down", 1, "dd")], deck: [c.card("Ice Bolt", 3, "top")]},
      {actor: 0, turnPlayer: 0, turn: 3}));
    let n = c.reduce(dd, {t: "play", uid: "pa", from: "hand"}, 0), played = false;
    for(let i = 0; i < 80 && !n.over; i++){
      if(n.prompt){ n = c.answer(n, 0); continue; }
      if(!played && n.step === "reaction" && n.priority === 1){ played = true; n = c.reduce(n, {t: "play", uid: "dd", from: "hand"}, 1); continue; }
      if(played && !n.pend && !(n.stack || []).length) break;
      const o = c.J.reduce(n, {t: "pass"}, n.priority);
      if(o.error) break;
      n = o.state;
    }
    return {"Drag Down played: she takes (6 - 3, against its printed 0)": 20 - n.sides[1].hp,
            "she takes (6 against its 4)": 20 - r.n.sides[1].hp,
            "the card looked at, and the seat it is shown to": r.n.revealed && [r.n.revealed.uid, r.n.revealed._to],
            "her deck, unchanged": r.n.sides[1].deck.map(x => x.uid)};
  },
  want: {"Drag Down played: she takes (6 - 3, against its printed 0)": 3,
         "she takes (6 against its 4)": 2,
         "the card looked at, and the seat it is shown to": ["top", 1],
         "her deck, unchanged": ["top", "d2"]}
},

{
  name: "Cold Snap goes again and draws only from arsenal; Stir the Aetherwinds makes the next spell an instant, +1",
  why: "P8 — Cold Snap's \"Go again\" hands back its action point from either zone, and \"If this was played " +
       "from arsenal, draw a card\" draws only from there. Stir the Aetherwinds has no go again: the next Wizard " +
       "non-attack plays as an instant on NO action point, and \"instead it deals that much arcane damage plus 1\" " +
       "makes Aether Hail's 2 a 3.",
  run(c){
    const snap = from => {
      const cs = c.card("Cold Snap", 3, "ac");
      const g = table(c, from === "hand" ? [cs] : [], from === "hand" ? {} : {arsenal: cs},
                      {arsenal: c.card("Ice Bolt", 3, "x1"), res: 0});
      const n = drive(c, g, {t: "play", uid: "ac", from}, {pay: false}).n;
      return [n.sides[0].ap, n.sides[0].hand.map(x => x.uid).join(",")];
    };
    const hail = stir => {
      let n = table(c, (stir ? [c.card("Stir the Aetherwinds", 3, "st")] : []).concat([c.card("Aether Hail", 3, "ah")]));
      if(stir) n = drive(c, n, PLAY("st")).n;
      const ap = n.sides[0].ap;
      const r = drive(c, n, PLAY("ah"));
      return [ap, r.dmg, r.n.sides[0].ap];
    };
    /* the cold judge's gap: "Target hero may pay {r}. If they don't, freeze a card in their arsenal" */
    const frz = pay => {
      const g = table(c, [c.card("Cold Snap", 3, "ac")], {},
                      {arsenal: c.card("Ice Bolt", 3, "x1"), res: 0, hand: [c.card("Ice Bolt", 3, "hp")]});
      const n = drive(c, g, PLAY("ac"), {pay}).n;
      return [n.sides[1].arsenal._frozenBy != null, n.sides[1].hand.length];
    };
    return {"they decline: [arsenal frozen, their hand]": frz(false),
            "they pay (pitching their one card)": frz(true),
            "Cold Snap from hand: [ap, hand]": snap("hand"),
            "Cold Snap from arsenal: [ap, hand]": snap("arsenal"),
            "Aether Hail alone: [ap before, damage, ap after]": hail(false),
            "Aether Hail after Stir: [ap before, damage, ap after]": hail(true)};
  },
  want: {"they decline: [arsenal frozen, their hand]": [true, 1],
         "they pay (pitching their one card)": [false, 0],
         "Cold Snap from hand: [ap, hand]": [1, ""],
         "Cold Snap from arsenal: [ap, hand]": [1, "dk"],
         "Aether Hail alone: [ap before, damage, ap after]": [1, 2, 0],
         "Aether Hail after Stir: [ap before, damage, ap after]": [0, 3, 0]}
},

{
  name: "Ice Eternal, fused, burns for every Frostbite they control",
  why: "P8 — \"Then if this was fused, deal arcane damage to that hero equal to the number of Frostbites they " +
       "control.\" The v4.72 scene proved the unfused half stays quiet; this is the other half, through the real " +
       "play: X, then the fusion reveal (an Ice card from hand), then the count — taken AFTER the mint, so X = 2 " +
       "on a clean board burns 2, and X = 1 beside a Frostbite already there burns 2 as well.",
  run(c){
    const ice = {name: "Ice Junk", uid: "i1", pitch: 3, cost: 0, tt: "Elemental Ice Wizard Action",
                 ty: ["Elemental", "Ice", "Wizard", "Action"], tx: "", kw: []};
    const go = (x, fuse, board) => {
      let n = c.reduce(table(c, [c.card("Ice Eternal", 0, "ie"), Object.assign({}, ice)], {}, board ? {board} : {}),
                       PLAY("ie"), 0);
      n = c.reduce(c.reduce(n, {t: "xval", x}, 0), {t: "fuse", uid: fuse ? "i1" : null}, 0);
      n = drive(c, n, {t: "pass"}).n;
      return [n.sides[1].board.filter(b => /^frostbite$/i.test(b.card.name)).length, 20 - n.sides[1].hp];
    };
    const fb = Object.assign(c.card("Frostbite", 0), {uid: "fb0"});
    return {"X = 2, fused: [Frostbites, arcane taken]": go(2, true),
            "X = 2, not fused": go(2, false),
            "X = 1, fused, one already there": go(1, true, [{card: fb, kind: "aura", uid: "fb0"}])};
  },
  want: {"X = 2, fused: [Frostbites, arcane taken]": [2, 2],
         "X = 2, not fused": [2, 0],
         "X = 1, fused, one already there": [2, 2]}
}

];
