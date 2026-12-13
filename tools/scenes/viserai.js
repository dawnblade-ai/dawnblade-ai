/* VISERAI — "Whenever you play a Runeblade card, if you've played another
   non-attack action card this turn, create a Runechant token."

   A GATE, not a bare trigger (v2.12): the Runeblade card alone mints
   nothing, and the "another" is what makes the rite a two-card turn. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const P = require("../../engine/parser.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

/* P8 helpers — the same `swing` and `cast` as tools/scenes/dorinthea.js: one swing to the end of its chain
   link (`blocks` declared by seat 1 at the defend step), and a non-attack action played and resolved.
   ALREADY DRIVEN elsewhere, so only cited here (P8, WITNESS.md): Blade Beckoner Boots/Helm (blaze.js,
   bravo.js), Blossom of Spring (blaze.js), Malefic Incantation's aura (viseraibw.js), Trot Along (dorinthea.js). */
const swing = (c, n, A, blocks) => {
  const hp0 = n.sides[1].hp;
  n = c.reduce(n, A, 0);
  let done = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){ n = c.answer(n, 0); continue; }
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
/* his table: a hand, a foe at 20, one action point unless `me` says otherwise */
const table = (c, hand, me) => c.acting(c.state(
  Object.assign({name: "Viserai", res: 9, ap: 1, hand, deck: [c.card("Read the Runes", 1, "dk")]}, me || {}),
  {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
const AT = {t: "play", uid: "at", from: "hand"};
const board = n => (n.sides[0].board || []).map(x => x.card ? x.card.name : x.name).join(",");

function built(c, k){
  const W = loadData();
  const h = W.HEROES.find(x => x.k === k);
  return B.buildSide(h, G.parseDeck(W.DECKS[k]), c.H.db(), {},
                     RNG.make("scene-" + k), {n: 0}).b;
}

module.exports = [

{
  name: "the rite needs TWO cards — a Runeblade card alone mints nothing",
  why: "v2.12 — a trigger is not a gate. \"Whenever you play a Runeblade " +
       "card, IF you've played another non-attack action card this turn\" " +
       "is a bare `when` carrying a nested `if`, and reading it as the " +
       "trigger alone mints a Runechant off every Runeblade card he plays.",
  run(c){
    const b = built(c, "viserai");
    /* NAMED, NOT SEARCHED. The first draft took "the first Runeblade
       non-attack in his shuffled deck", which is a different card under a
       different seed — and it landed on Mauvrion Skies, whose OWN text
       queues a Runechant grant, so the scene measured that card instead
       of the rite. A fixture that depends on a shuffle has not named what
       it is testing. Condemn to Slaughter is a Runeblade Action whose
       text says nothing about Runechants. */
    const rb = b.deck.find(x => x.name === "Condemn to Slaughter");
    const play = nonBefore => {
      const hist = Object.assign({atk: 0, non: nonBefore, arc: 0, aura: 0, made: 0,
                                 booed: 0, blue: 0, red: 0, trans: 0, blueGY: 0,
                                 atkNames: []}, {});
      const g = c.state({hand: [], res: 9, ap: 1, board: [], hist},
                        {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      const n = c.H.execute(g, Object.assign({}, rb, {uid: 970}), "hand", 0, {});
      return P.runeCount(n.sides[0]);
    };
    return {
      "his passive is built":                    b.viseraiPassive,
      "the card he plays is a Runeblade non-attack": /runeblade/i.test(rb.tt || ""),
      "…and it mints nothing of its own":        !/runechant/i.test(rb.tx || ""),
      "played first this turn — no rite":        play(0),
      "…after another non-attack — a Runechant": play(1)
    };
  },
  want: {
    "his passive is built": true,
    "the card he plays is a Runeblade non-attack": true,
    "…and it mints nothing of its own": true,
    "played first this turn — no rite": 0,
    "…after another non-attack — a Runechant": 1
  }
},

{
  name: "a Runechant is an AURA on the board, not a counter",
  why: "v2.23 — the printed token is \"Runeblade Token - Aura\", and seven " +
       "pool cards ask about auras generically. While it was an integer on " +
       "the side none of them could see it: it could not be counted and it " +
       "could not be destroyed. `runeCount` derives from the board, and " +
       "there is no `sd.rune` field for a drill to find.",
  run(c){
    const b = built(c, "viserai");
    const g = c.state({hand: [], res: 9, ap: 1, board: []}, {hp: 20},
                      {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
    const n = c.H.runOps(g, [["token", "Runechant", 2, "self"]], "scene");
    const sd = n.sides[0];
    return {
      "two minted, and they are on the BOARD": (sd.board || []).length,
      "…counted off the board":                P.runeCount(sd),
      "…and they count as AURAS":              P.auraCount(sd),
      "there is no integer field for them":    sd.rune === undefined,
      "each is a real card with the token's own text":
        (sd.board || []).every(e => e.card && /arcane/i.test(e.card.tx || ""))
    };
  },
  want: {
    "two minted, and they are on the BOARD": 2,
    "…counted off the board": 2,
    "…and they count as AURAS": 2,
    "there is no integer field for them": true,
    "each is a real card with the token's own text": true
  }
},

{
  name: "the Robe spends a Runechant — the second half of its printed cost",
  why: "v4.55 — \"Instant - Destroy this AND A RUNECHANT YOU CONTROL: " +
       "Prevent the next 1 arcane damage…\" parsed BYTE-IDENTICALLY to a " +
       "control printing only \"Destroy this:\". The second half of the " +
       "cost was silently dropped, so the ability shattered the piece and " +
       "left the Runechant on the board — and in the hero whose engine IS " +
       "Runechants, each one kept is a point of arcane damage on the next " +
       "swing the card had already charged for. `tier: full` throughout, " +
       "and the one-sided sweep models a payload read too generously, " +
       "never a COST that was skipped. Found by censusing the cost atoms.",
  run(c){
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "viserai");
    const hk = W.HEROES.find(x => x.k === "kayo");
    const ctr = {n: 0};
    let rng = RNG.make("scene-robe");
    /* SEATED EXPLICITLY. `defaultPicks` ranks a chest by printed defence
       and takes Beckoning Haunt (2) over the Robe (0), so a driven game
       never wears it — v4.43's Hood, v4.49's Gun, v4.52's Stilettos. A
       player picks it on the loadout screen, which is this route. */
    const b0 = B.buildSide(h, G.parseDeck(W.DECKS.viserai), c.H.db(),
      {chest: "Runebleed Robe"}, rng, ctr); rng = b0.rng;
    const b1 = B.buildSideDefault(hk, G.parseDeck(W.DECKS.kayo), c.H.db(), rng, ctr);
    const g0 = c.J.newMatch({builds: [b0.b, b1.b], names: [h.n, hk.n],
      heroKeys: ["viserai", "kayo"], rng: b1.rng, first: 0, tokSeq: ctr.n});
    const robe = (g0.sides[0].gear || []).find(x => /Runebleed/.test(x.name));
    const rune = Object.assign({}, c.card("Runechant", 0), {uid: "runeSC"});
    const withRune = Object.assign({}, g0, {turn: 4, sides: g0.sides.map((s, i) =>
      i === 0 ? Object.assign({}, s, {res: 0, board: [{uid: "runeSC", kind: "aura",
                                       spent: false, card: rune}]}) : s)});
    /* WITH NO RUNECHANT IT IS REFUSED, and refused BEFORE the piece
       shatters — a cost is a legality (v3.11). */
    const broke = c.J.legal(g0, {t: "activate", uid: robe && robe.uid}, 0);
    const n = c.reduce(withRune, {t: "activate", uid: robe.uid}, 0);
    const sd = n.sides[0];
    return {
      "the cost names the permanent it spends": c.P.abDestroyBoard(robe && robe.powCard),
      "…and still destroys the piece itself":   !!(robe && robe.powCard && robe.powCard.sd),
      "with no Runechant it is refused":        /Runechant/.test(String(broke || "")),
      "…and the piece survives that refusal":   (g0.sides[0].gear || [])
                                                 .some(x => x.destroyed),
      "the Runechant leaves the arena":         (sd.board || []).length,
      /* A RUNECHANT IS A TOKEN, so it ceases to exist rather than reaching
         the graveyard (v5.16). This used to want it there, turn-stamped. */
      "…and ceases to exist — none is filed":  sd.grave.filter(x => x.name === "Runechant").length,
      "none survives to pop on the next swing": P.runeCount(sd),
      "the printed prevention lands":           sd.awd,
      "…carrying its printed window":           sd.awdTurn,
      "and the piece shatters too":             c.H.filed(sd, robe.uid),
      /* AN INSTANT COSTS NO ACTION POINT (CR 8.1.6). */
      "action points spent":                    withRune.sides[0].ap - sd.ap,
      "the board is clean":                     require("../../engine/invariants.js").errors(n).length
    };
  },
  want: {
    "the cost names the permanent it spends": "Runechant",
    "…and still destroys the piece itself": true,
    "with no Runechant it is refused": true,
    "…and the piece survives that refusal": false,
    "the Runechant leaves the arena": 0,
    "…and ceases to exist — none is filed": 0,
    "none survives to pop on the next swing": 0,
    "the printed prevention lands": 1,
    "…carrying its printed window": 1,
    "and the piece shatters too": true,
    "action points spent": 0,
    "the board is clean": 0
  }
},

{
  name: "the Crown puts BOTH targets back, in the order the player taps them",
  why: "v4.59 — \"Put target Runeblade attack action card AND target Runeblade " +
       "non-attack action card from your graveyard on top of your deck in any " +
       "order.\" `RX_GY_DECK`'s single-target reader could not have it (a greedy " +
       "capture swallowed \"and target …\"), so `parseHeroPower` refused the line " +
       "and `build.equipPiece` built the piece NO powCard — inert on both boards. " +
       "And one filter cannot say \"one of each\": read as the union it accepts " +
       "TWO attacks, deleting the printed second target.",
  run(c){
    const gr = Object.assign({}, c.card("Crown of Dichotomy", 0), {uid: 41});
    c.P.fxReset(); B.equipPiece(gr); c.P.fxReset();
    const atk = Object.assign({}, c.card("Arcanic Shockwave", 1), {uid: 701});
    const non = Object.assign({}, c.card("Malefic Incantation", 1), {uid: 702});
    const board = grave => c.acting(c.state(
      {gear: [gr], hand: [], grave: grave, deck: [Object.assign({}, c.card("Wounding Blow", 1), {uid: 600})],
       res: 9, ap: 1}, {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3}));
    /* THE ORDER IS THE DECISION, so it is driven BOTH WAYS. A reader that
       always put the attack on top would pass one of these rows perfectly. */
    const run = first => {
      let n = c.reduce(board([atk, non]), {t: "activate", uid: 41, from: "gear"}, 0);
      const at = nm => n.prompt.cards.findIndex(x => x.name === nm);
      const other = first === atk.name ? non.name : atk.name;
      n = c.reduce(n, {t: "promptSel", i: at(first)}, 0);
      n = c.reduce(n, {t: "promptSel", i: at(other)}, 0);
      return c.reduce(n, {t: "promptConfirm"}, 0);
    };
    const a = run(atk.name), b = run(non.name);
    /* AND THE PIECE CANNOT BE SPENT FOR NOTHING. With only one of the two
       types in the graveyard the sheet would skip itself, so the activation
       is refused BEFORE the destroy — v2.04's mirror (v3.11, v4.49). */
    const half = board([atk]);
    return {
      "the piece has an ability at all":      !!gr.powCard,
      "deck top, attack tapped first":        a.sides[0].deck.map(x => x.name).slice(0, 2).join(" then "),
      "deck top, non-attack tapped first":    b.sides[0].deck.map(x => x.name).slice(0, 2).join(" then "),
      /* the Crown itself is filed there too the moment its cost destroys
         it (v4.79), so the targets are counted apart from it */
      "targets left in the graveyard":        a.sides[0].grave.filter(x => x.uid !== 41).length,
      "the Crown is destroyed by its cost":   c.H.filed(a.sides[0], 41),
      "resources left of 9":                  a.sides[0].res,
      "one type only — refused":              String(c.J.legal(half, {t: "activate", uid: 41, from: "gear"}, 0) || "ALLOWED")
                                                .replace(/^.*needs BOTH/, "needs BOTH")
    };
  },
  want: {
    "the piece has an ability at all": true,
    "deck top, attack tapped first": "Arcanic Shockwave then Malefic Incantation",
    "deck top, non-attack tapped first": "Malefic Incantation then Arcanic Shockwave",
    "targets left in the graveyard": 0,
    "the Crown is destroyed by its cost": true,
    "resources left of 9": 8,
    "one type only — refused": "needs BOTH its targets, and your graveyard cannot supply them"
  }
},

{
  name: "his go-again actions keep the action point, and each rider waits for the attack it names",
  why: "P8 — six \"Go again\" lines the witness never saw fire, because the census reads the clause and not the " +
       "point (CR 5.3.5: go again is a GAIN of one). Each is played on one action point and must hand it back, and " +
       "each rider must land on the attack it names: Condemn's +3 on the next Runeblade attack, Mauvrion's go " +
       "again and three Runechants on a hit, Flying High's +1 only on a BLUE attack. Shrill of Skullform is the " +
       "Runeblade attack (4 red, 2 blue); no aura is in play, so its own +3 stays off.",
  run(c){
    const o = {};
    for(const [nm, p] of [["Condemn to Slaughter", 1], ["Mauvrion Skies", 1], ["Flying High", 3],
                          ["Sigil of Silphidae", 0], ["Malefic Incantation", 1]])
      o[nm + ": ap after it"] = cast(c, table(c, [c.card(nm, p, "ac")]), "ac").sides[0].ap;
    for(const [nm, p] of [["Condemn to Slaughter", 1], ["Mauvrion Skies", 1], ["Flying High", 3]])
      for(const sp of [1, 3]){
        const r = swing(c, cast(c, table(c, [c.card(nm, p, "ac"), c.card("Shrill of Skullform", sp, "at")]), "ac"), AT);
        o[nm + " then Shrill (" + (sp === 1 ? "red" : "blue") + "): [damage, ap, board]"] = [r.dmg, r.n.sides[0].ap, board(r.n)];
      }
    const rf = swing(c, table(c, [c.card("Rune Flash", 1, "at")]), AT);
    o["Rune Flash: [damage, ap, resources left of 9]"] = [rf.dmg, rf.n.sides[0].ap, rf.n.sides[0].res];
    const mi = cast(c, table(c, [c.card("Malefic Incantation", 1, "ac"), c.card("Shrill of Skullform", 3, "at")]), "ac");
    const verse = n => ((n.sides[0].counters || {}).ac || {}).verse;
    o["Malefic Incantation: verse counters, then after one attack [verse, board]"] =
      [verse(mi), (r => [verse(r.n), board(r.n)])(swing(c, mi, AT))];
    return o;
  },
  want: {
    "Condemn to Slaughter: ap after it": 1,
    "Mauvrion Skies: ap after it": 1,
    "Flying High: ap after it": 1,
    "Sigil of Silphidae: ap after it": 1,
    "Malefic Incantation: ap after it": 1,
    "Condemn to Slaughter then Shrill (red): [damage, ap, board]": [7, 0, ""],
    "Condemn to Slaughter then Shrill (blue): [damage, ap, board]": [5, 0, ""],
    "Mauvrion Skies then Shrill (red): [damage, ap, board]": [4, 1, "Runechant,Runechant,Runechant"],
    "Mauvrion Skies then Shrill (blue): [damage, ap, board]": [2, 1, "Runechant,Runechant,Runechant"],
    "Flying High then Shrill (red): [damage, ap, board]": [4, 1, ""],
    "Flying High then Shrill (blue): [damage, ap, board]": [3, 1, ""],
    "Rune Flash: [damage, ap, resources left of 9]": [4, 1, 6],
    "Malefic Incantation: verse counters, then after one attack [verse, board]": [3, [2, "Malefic Incantation,Runechant"]]
  }
},

{
  name: "the aura trio pays off only once an aura has been played this turn",
  why: "P8 — \"If you've played or created an aura this turn\" gates three of his attacks: Hit the High Notes " +
       "+2, Runerager Swarm go again, Shrill of Skullform +3. Each swings twice from two action points, once cold " +
       "and once after Sigil of Silphidae (an aura with its own go again, so both lines start the swing on the " +
       "same point). The gate is the turn's history, not the board: the Sigil is still there either way.",
  run(c){
    const o = {};
    for(const nm of ["Hit the High Notes", "Runerager Swarm", "Shrill of Skullform"])
      o[nm + " (red): [damage, ap] cold / after an aura"] = [false, true].map(aura => {
        let n = table(c, [c.card(nm, 1, "at"), c.card("Sigil of Silphidae", 0, "au")], {ap: 2});
        if(aura) n = cast(c, n, "au");
        const r = swing(c, n, AT);
        return [r.dmg, r.n.sides[0].ap];
      });
    return o;
  },
  want: {
    "Hit the High Notes (red): [damage, ap] cold / after an aura":  [[4, 1], [6, 1]],
    "Runerager Swarm (red): [damage, ap] cold / after an aura":     [[3, 1], [3, 2]],
    "Shrill of Skullform (red): [damage, ap] cold / after an aura": [[4, 1], [7, 1]]
  }
},

{
  name: "Sigil of Suffering burns the attacker, then stands taller for it",
  why: "P8 — \"Deal 1 arcane damage to the attacking hero. If you've dealt arcane damage this turn, this gets " +
       "+1{d}.\" On HIS opponent's turn: the Sigil resolves as a defense reaction, its arcane lands, and the 3 it " +
       "prints is a 4 against a 6, so he takes 2 and they take 1. Played as a plain block it can't be — it is a " +
       "defense reaction, and the judge refuses it at the defend step.",
  run(c){
    const plain = {uid: "pa", name: "Plain Swing", tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"],
                   tx: "", kw: [], power: 6, def: 3, pitch: 1, cost: 0};
    const start = () => c.reduce(c.acting(c.state({name: "Them", res: 9, ap: 1, hand: [plain]},
      {name: "Viserai", hp: 20, res: 5, hand: [c.card("Sigil of Suffering", 0, "ss")]},
      {actor: 0, turnPlayer: 0, turn: 3})), {t: "play", uid: "pa", from: "hand"}, 0);
    let n = start(), played = false;
    for(let i = 0; i < 80 && !n.over; i++){
      if(n.prompt){ n = c.answer(n, 0); continue; }
      if(!played && n.step === "reaction" && n.priority === 1){ played = true; n = c.reduce(n, {t: "play", uid: "ss", from: "hand"}, 1); continue; }
      if(played && !n.pend && !(n.stack || []).length) break;
      const o = c.J.reduce(n, {t: "pass"}, n.priority);
      if(o.error) break;
      n = o.state;
    }
    let blk = start();
    for(let i = 0; i < 20 && blk.step !== "defend"; i++) blk = c.J.reduce(blk, {t: "pass"}, blk.priority).state;
    return {"played in the reaction step: [his life, theirs]": [n.sides[1].hp, n.sides[0].hp],
            "declared as a blocker": !!c.J.reduce(blk, {t: "defend", uid: "ss"}, 1).error};
  },
  want: {"played in the reaction step: [his life, theirs]": [18, 19], "declared as a blocker": true}
}

];
