/* VISERAI, BETWEEN WORLDS — Runechants feed the banished zone, and three turn him over.

   "Whenever you create 1 or more Runechants, banish the top card of your
    deck. Then if you've created 3 or more Runechants this turn, traverse."

   P6 (v8.14): every line WITNESS.md saw NEVER FIRE in 578 self-play games
   gets a scene that forces it at the table. Five of the seven were go
   again — a GAIN the witness does not count as an op (it is a flag on the
   parse, CR 5.3.5) — so each is driven here and read off the ACTION POINT
   it keeps. The sixth, Seven Sin Nebula, never fired because the sword
   could never be activated at all: its gate was read as a card NAME. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

const built = c => {
  const W = loadData(), h = W.HEROES.find(x => x.k === "viseraibw");
  return B.buildSide(h, G.parseDeck(W.DECKS.viseraibw), c.H.db(), {}, RNG.make("scene-viseraibw"), {n: 0}).b;
};
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const deck = c => [1, 2, 3, 4, 5, 6].map(i => c.card("Vexing Malice", 1, "dk" + i));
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
const board = (c, me, o) => c.acting(c.state(Object.assign({res: 9, ap: 1, hand: [], deck: deck(c)}, me),
  {hp: 20, hand: []}, Object.assign({actor: 0, turnPlayer: 0, turn: 3}, o || {})));

module.exports = [

{
  name: "Seven Sin Nebula swings once a card was played from a banished zone, and its hit makes a Runechant",
  why: "P6 (v8.14) — \"Activate this only if you've played a card from a banished " +
       "zone this turn.\" The gate reader for \"played a <NAME> this turn\" (Quick " +
       "Clicks' Nimblism) took \"card from a banished zone\" for a NAME, so the sword " +
       "asked for a card so called — none is — and was refused for the whole game: " +
       "the witness's GEAR NEVER USED. The record is `hist.banPlay`, counted where a " +
       "PLAYED card leaves the banished zone. Two action points, so no go again is faked.",
  run(c){
    const sw = gear(c, "Seven Sin Nebula", "sw");
    const g = board(c, {ap: 2, gear: [sw], banish: [c.card("Cullingsong Gloomblade", 1, "gb")]});
    const A = {t: "activate", uid: "sw", from: "gear"};
    const before = c.J.legal(g, A, 0);
    const n = settle(c, c.reduce(g, {t: "play", uid: "gb", from: "banish"}, 0));
    const m = settle(c, c.reduce(n, A, 0));
    return {
      "before any banished play: refused":       /banished zone/.test(String(before || "")),
      "a Gloomblade played from banishment":      n.sides[0].hist.banPlay,
      "then the sword may swing":                 c.J.legal(n, A, 0),
      "the swing costs {r}":                      n.sides[0].res - m.sides[0].res,
      "it hits for its 3":                        n.sides[1].hp - m.sides[1].hp,
      "and the hit creates a Runechant":          c.P.runeCount(m.sides[0])
    };
  },
  want: {
    "before any banished play: refused": true,
    "a Gloomblade played from banishment": 1,
    "then the sword may swing": null,
    "the swing costs {r}": 1,
    "it hits for its 3": 3,
    "and the hit creates a Runechant": 1
  }
},

{
  name: "Blossom of Spring and Runehold Release: destroyed for their payload, and each goes again",
  why: "P6 — \"Action - Destroy this: Gain {r}. Go again\" / \"…Create a Runechant " +
       "token. Go again\". An activated action spends the point and the GO AGAIN " +
       "gives it back (CR 5.3.5); a reader that dropped the gain leaves the seat at 0 " +
       "and ends the turn. With his passive built, the Runechant also banishes the " +
       "top card of his deck.",
  run(c){
    const go = nm => {
      const g = board(c, {res: 0, gear: [gear(c, nm, 41)]}, {builds: [built(c), {}]});
      const s = settle(c, c.reduce(g, {t: "activate", uid: 41, from: "gear"}, 0)).sides[0];
      return {ap: s.ap, res: s.res, runes: c.P.runeCount(s), ban: s.banish.length, gone: c.H.filed(s, 41)};
    };
    const bl = go("Blossom of Spring"), rh = go("Runehold Release");
    return {
      "Blossom: action points kept":   bl.ap,
      "Blossom: {r} gained":           bl.res,
      "Blossom: destroyed":            bl.gone,
      "Runehold: action points kept":  rh.ap,
      "Runehold: Runechants":          rh.runes,
      "Runehold: destroyed":           rh.gone,
      "…and Viserai banishes one card": rh.ban
    };
  },
  want: {
    "Blossom: action points kept": 1, "Blossom: {r} gained": 1, "Blossom: destroyed": true,
    "Runehold: action points kept": 1, "Runehold: Runechants": 1, "Runehold: destroyed": true,
    "…and Viserai banishes one card": 1
  }
},

{
  name: "Malefic Incantation, Otherworldly Sins and Pull from Beyond each go again, with their payloads",
  why: "P6 — three non-attack actions that print \"Go again\". Each is played from " +
       "hand at one action point and must leave the point: the aura with 3 verse " +
       "counters; the Sins' Runechant and its +3 waiting for the next Runeblade or " +
       "Shadow attack; Pull from Beyond's banish (a red top card makes a Gate).",
  run(c){
    const play = (nm, top) => {
      const g = board(c, top ? {deck: [c.card(top, 3, "top")].concat(deck(c))} : {}, {builds: [built(c), {}]});
      const g1 = Object.assign({}, g, {sides: [Object.assign({}, g.sides[0], {hand: [c.card(nm, 1, "x")]}), g.sides[1]]});
      return settle(c, c.reduce(g1, {t: "play", uid: "x", from: "hand"}, 0));
    };
    const mi = play("Malefic Incantation"), os = play("Otherworldly Sins"), pb = play("Pull from Beyond");
    const pblue = play("Pull from Beyond", "Vexing Malice");
    const aura = (mi.sides[0].board || []).find(b => b.card.name === "Malefic Incantation");
    return {
      "Malefic: action points kept":   mi.sides[0].ap,
      "Malefic: verse counters":       aura ? ((mi.sides[0].counters || {})[aura.uid] || {}).verse : null,
      "Sins: action points kept":      os.sides[0].ap,
      "Sins: Runechants":              c.P.runeCount(os.sides[0]),
      "Sins: +3 waits for the next Runeblade/Shadow attack": (os.sides[0].buffQ || []).map(b => b.amt),
      "Pull: action points kept":      pb.sides[0].ap,
      "Pull: the top card is banished": pb.sides[0].banish.length,
      "Pull: a red card makes a Gate": (pb.sides[0].board || []).map(b => b.card.name),
      "Pull: a blue card is banished and makes none": [pblue.sides[0].banish.map(x => x.pitch), (pblue.sides[0].board || []).length]
    };
  },
  want: {
    "Malefic: action points kept": 1, "Malefic: verse counters": 3,
    "Sins: action points kept": 1, "Sins: Runechants": 1,
    "Sins: +3 waits for the next Runeblade/Shadow attack": [3],
    "Pull: action points kept": 1, "Pull: the top card is banished": 1,
    "Pull: a red card makes a Gate": ["Gate to i'Arathael"],
    "Pull: a blue card is banished and makes none": [[3], 0]
  }
},

{
  name: "Bloodfrenzy Gloomblade goes again only if the defending hero was already dealt damage",
  why: "P6 — \"If you've dealt damage to the defending hero this turn, this gets go " +
       "again.\" Played from the banished zone, both ways: a reader that granted it " +
       "always (or never) passes one row of this perfectly.",
  run(c){
    const swing = dealt => {
      const g = board(c, {banish: [c.card("Bloodfrenzy Gloomblade", 1, "bf")]});
      g.sides[0].hist = Object.assign({}, g.sides[0].hist, {heroDmg: dealt});
      return settle(c, c.reduce(g, {t: "play", uid: "bf", from: "banish"}, 0)).sides[0].ap;
    };
    return {"no damage dealt yet: action points": swing(0), "damage dealt earlier: action points": swing(1)};
  },
  want: {"no damage dealt yet: action points": 0, "damage dealt earlier: action points": 1}
},

{
  name: "Olde Leather Boots are worth +2 against the turn's second attack, and Blade Break files them",
  why: "P6 — \"If you've been attacked 2 or more times this turn, this gets +2{d}.\" " +
       "(GEAR NEVER USED: the build wears Nullrune Boots.) Two real attacks; the " +
       "count is the DEFENDER's `hist.attacked`, not the attacker's.",
  run(c){
    const atk = u => ({name: "Drill Swing " + u, tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"],
                       tx: "Go again", kw: ["Go again"], power: 4, def: 2, pitch: 1, cost: 0, uid: u});
    const swing = (n, uid, block) => {
      n = c.reduce(n, {t: "play", uid, from: "hand"}, 0);
      let dv = null, done = false;
      for(let i = 0; i < 60 && !n.over; i++){
        if(n.step === "defend" && !done){
          dv = c.J.defValueNow(n, 1, "ob");
          if(block) n = c.reduce(n, {t: "defend", uid: "ob"}, 1);
          done = true; continue;
        }
        if(done && !n.pend && !(n.stack || []).length) break;
        const o = c.J.reduce(n, {t: "pass"}, n.priority);
        if(o.error) break;
        n = o.state;
      }
      return {n, dv};
    };
    const g = c.acting(c.state({res: 9, ap: 1, hand: [atk("a1"), atk("a2")]},
      {hp: 20, gear: [gear(c, "Olde Leather Boots", "ob")], hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
    const one = swing(g, "a1", false), two = swing(one.n, "a2", true);
    return {
      "first attack: worth":           one.dv,
      "second attack: worth":          two.dv,
      "4 into the 2 lands 2":          one.n.sides[1].hp - two.n.sides[1].hp,
      "Blade Break files them":        c.H.filed(two.n.sides[1], "ob")
    };
  },
  want: {"first attack: worth": 0, "second attack: worth": 2, "4 into the 2 lands 2": 2, "Blade Break files them": true}
},

{
  name: "each Runechant event banishes his top card, and the turn's third Runechant traverses him",
  why: "P6 — his own line, at the table: two real cards make one Runechant each " +
       "(two events, two banishes) and a third event makes the third Runechant of " +
       "the turn, so he turns over to Viserai, Usurper (CR 8.5.60), life carried.",
  run(c){
    let g = board(c, {gear: [gear(c, "Runehold Release", 41)], hand: [c.card("Otherworldly Sins", 1, "os")], hp: 17},
                  {builds: [built(c), {}]});
    g = settle(c, c.reduce(g, {t: "play", uid: "os", from: "hand"}, 0));
    const one = g.sides[0].banish.length;
    g = settle(c, c.reduce(g, {t: "activate", uid: 41, from: "gear"}, 0));
    const two = [g.sides[0].banish.length, g.builds[0].heroRec.n];
    g = c.ops(g, [["rune", 1]], "scene");
    return {
      "after one Runechant: banished":      one,
      "after two: banished, and still":     two,
      "the third: Runechants made this turn": g.sides[0].hist.runes,
      "the third: he traverses to":         g.builds[0].heroRec.n,
      "life carries across":                g.sides[0].hp
    };
  },
  want: {
    "after one Runechant: banished": 1,
    "after two: banished, and still": [2, "Viserai, Between Worlds"],
    "the third: Runechants made this turn": 3,
    "the third: he traverses to": "Viserai, Usurper",
    "life carries across": 17
  }
}

];
