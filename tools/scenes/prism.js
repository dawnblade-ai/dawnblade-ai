/* PRISM, ADVENT OF THRONES — Heralds into the soul, figments into the arena, and an archangel awake.

   "Whenever a card with Herald in its name is put into your soul during an
    action phase, you may search your deck for a figment, put it into the
    arena, then shuffle.
    Once per Turn Instant - {r}{r}, banish a card from Prism's soul: Awaken
    target figment you control."

   P6 (v8.14): every line WITNESS.md saw NEVER FIRE gets a scene that forces
   it at the table. Three of the four were go again (a GAIN, CR 5.3.5, that
   the witness does not count as an op), read here off the action point;
   the fourth, Blade Beckoner Boots, is driven in blaze.js (the same piece).
   Blossom of Spring is driven in viseraibw.js. Iris of Reality — GEAR NEVER
   USED, because the build wears Luminaris — is driven here. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

const built = c => {
  const W = loadData(), h = W.HEROES.find(x => x.k === "prism");
  return B.buildSide(h, G.parseDeck(W.DECKS.prism), c.H.db(), {}, RNG.make("scene-prism"), {n: 0}).b;
};
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
/* answer every sheet (with `pick` when it returns an index) and pass until nothing is in flight */
const settle = (c, n, pick) => {
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const ix = pick ? pick(n.prompt) : -1;
      if(ix >= 0) n = c.reduce(n, {t: "promptSel", i: ix}, n.prompt.side || 0);
      n = c.reduce(n, {t: "promptConfirm"}, n.prompt.side || 0);
      continue;
    }
    if(n.pending) break;
    if(!n.pend && !(n.stack || []).length) break;
    const o = c.J.reduce(n, {t: "pass"}, n.priority);
    if(o.error) break;
    n = o.state;
  }
  return n;
};

module.exports = [

{
  name: "Spectral Manifestations goes again; its Shield takes three +1 counters only when it is the lone Illusionist aura",
  why: "P6 — \"Create a Spectral Shield token, then if you control no other " +
       "Illusionist auras, put three +1{p} counters on it. / Go again\". Both " +
       "branches of the condition, and the action point the go again keeps.",
  run(c){
    const cast = other => {
      const board = other ? [{uid: "ph", kind: "aura", spent: false, card: c.card("Spectral Shield", 0, "ph")}] : [];
      const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Spectral Manifestations", 1, "sm")], board},
        {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
      const s = settle(c, c.reduce(g, {t: "play", uid: "sm", from: "hand"}, 0)).sides[0];
      const sh = (s.board || []).find(b => b.uid !== "ph" && /Spectral Shield/.test(b.card.name));
      return [s.ap, ((s.counters || {})[sh && sh.uid] || {}).pow || 0];
    };
    return {"alone: [action points, +1 counters]": cast(false), "beside another: [action points, +1 counters]": cast(true)};
  },
  want: {"alone: [action points, +1 counters]": [1, 3], "beside another: [action points, +1 counters]": [1, 0]}
},

{
  name: "Iris of Reality: the Shield swings for 4 base plus its counters at {r}{r}{r}, goes again, once per turn",
  why: "P6 — \"During your action phase, Illusionist auras you control are weapons " +
       "with 4 base {p} and 'Once per Turn Action - {r}{r}{r}: Attack. Go again'\". " +
       "The witness never saw it worn (the build picks Luminaris). Driven from a " +
       "real Spectral Manifestations: 4 base + three +1 counters = 7.",
  run(c){
    const iris = Object.assign({}, c.card("Iris of Reality", 0), {uid: "iris1"});
    const g = c.acting(c.state({res: 9, ap: 1, hand: [c.card("Spectral Manifestations", 1, "sm")], gear: [iris]},
      {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
    const n = settle(c, c.reduce(g, {t: "play", uid: "sm", from: "hand"}, 0));
    const sh = (n.sides[0].board || []).find(b => /Spectral Shield/.test(b.card.name));
    const A = {t: "activate", uid: sh && sh.uid};
    const bare = c.state({board: n.sides[0].board, counters: n.sides[0].counters, res: 9, ap: 1}, {hp: 20},
                         {actor: 0, turnPlayer: 0, turn: 3});
    const m = settle(c, c.reduce(n, A, 0));
    return {
      "without Iris: refused":         !!c.J.legal(c.acting(bare), A, 0),
      "the swing costs {r}{r}{r}":     n.sides[0].res - m.sides[0].res,
      "it deals 4 + 3":                20 - m.sides[1].hp,
      "action points kept":            m.sides[0].ap,
      "a second swing this turn: refused": /already attacked/.test(String(c.J.legal(m, A, 0) || ""))
    };
  },
  want: {
    "without Iris: refused": true,
    "the swing costs {r}{r}{r}": 3,
    "it deals 4 + 3": 7,
    "action points kept": 1,
    "a second swing this turn: refused": true
  }
},

{
  name: "Dream Weavers is destroyed for its rider and goes again",
  why: "P6 — \"Action - Destroy this: The next Illusionist attack action card you " +
       "play this turn loses and can't gain phantasm. Go again\". The rider's " +
       "block is driven in test/phantasmlose.test.js; this scene holds the go " +
       "again the witness never counted.",
  run(c){
    const g = c.acting(c.state({res: 0, ap: 1, gear: [gear(c, "Dream Weavers", "dw")], hand: []},
      {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3}));
    const s = settle(c, c.reduce(g, {t: "activate", uid: "dw", from: "gear"}, 0)).sides[0];
    return {"action points kept": s.ap, "destroyed": c.H.filed(s, "dw")};
  },
  want: {"action points kept": 1, "destroyed": true}
},

{
  name: "a Herald that hits goes into her soul, the search puts a figment into the arena, and she awakens it",
  why: "P6 — both of her lines at the table, in order. Wartune Herald hits and " +
       "goes to the soul during the action phase; the optional search offers only " +
       "the figment; then {r}{r} and the soul card awaken Figment of Hope into " +
       "Suraya (its \"gain 1{h}\" pays), once per turn.",
  run(c){
    const deck = [c.card("Herald of Hope", 1, "d1"), c.card("Figment of Hope", 2, "f9"), c.card("Herald of Hope", 1, "d2")];
    const g = c.acting(c.state({res: 9, ap: 1, hp: 15, hand: [c.card("Wartune Herald", 1, "w1")], deck, soul: []},
      {hp: 20, hand: []}, {actor: 0, turnPlayer: 0, turn: 3, builds: [built(c), {}]}));
    let offered = null;
    let n = settle(c, c.reduce(g, {t: "play", uid: "w1", from: "hand"}, 0), p => {
      if(p.zone !== "deck" || p.to !== "arena") return -1;
      offered = (p.cards || []).map(x => x.uid);
      return offered.indexOf("f9");
    });
    const soul = n.sides[0].soul.map(x => x.name), fig = (n.sides[0].board || []).map(b => b.kind);
    n = Object.assign({}, n, {sides: n.sides.map((s, i) => i ? s : Object.assign({}, s, {res: 2}))});
    const A = {t: "activate", from: "hero", uid: "hpow"};
    const m = settle(c, c.reduce(n, A, 0));
    const me = m.sides[0], b = (me.board || []).find(x => x.uid === "f9");
    const again = Object.assign({}, m, {sides: m.sides.map((s, i) => i ? s :
      Object.assign({}, s, {res: 2, soul: [c.card("Herald of Hope", 1, "s2")]}))});
    return {
      "the Herald reaches the soul":           soul,
      "the search offers only the figment":    offered,
      "the figment is in the arena":           fig,
      "awakened into":                         b && b.card.name,
      "…as an ally with 4 power":              b && [b.kind, b.card.power],
      "{r}{r} paid, the soul card banished":   [me.res, me.soul.length, me.banish.map(x => x.name)],
      "Suraya's \"gain 1{h}\" pays":           me.hp,
      "a second awakening this turn: refused": /spent/.test(String(c.J.legal(again, A, 0) || ""))
    };
  },
  want: {
    "the Herald reaches the soul": ["Wartune Herald"],
    "the search offers only the figment": ["f9"],
    "the figment is in the arena": ["figment"],
    "awakened into": "Suraya, Archangel of Endless Hope",
    "…as an ally with 4 power": ["ally", 4],
    "{r}{r} paid, the soul card banished": [0, 0, ["Wartune Herald"]],
    "Suraya's \"gain 1{h}\" pays": 16,
    "a second awakening this turn: refused": true
  }
}

];
