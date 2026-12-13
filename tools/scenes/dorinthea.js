/* DORINTHEA — "The first time your weapon attack hits each turn, you may
   attack an additional time with that weapon this turn."

   The most heavily drilled hero in the project (50 drills) and the one
   with no scene, which is the gap this closes: every one of those drills
   asks about a clause or a state, and none of them plays a turn. */
const B = require("../../engine/build.js");
const G = require("../../engine/game.js");
const RNG = require("../../engine/rng.js");
const {loadData} = require("../../test/helpers/extract.js");

/* P7b helpers — the same `gear` and `swing` as tools/scenes/bravo.js: one swing to the end of its chain link,
   `blocks` declared by seat 1 at the defend step, `react` run once when seat 0 holds priority in the reaction
   step. A sheet (Stroke of Foresight's Reprise) is answered with its first option, and a pick with its first card. */
const gear = (c, nm, uid) => {
  const g = Object.assign({}, c.card(nm, 0), {uid});
  c.P.fxReset(); B.equipPiece(g); c.P.fxReset();
  return g;
};
const swing = (c, n, A, blocks, react) => {
  const hp0 = n.sides[1].hp, worth = {};
  n = c.reduce(n, A, 0);
  let done = false, reacted = false;
  for(let i = 0; i < 80 && !n.over; i++){
    if(n.prompt){
      const s = n.prompt.side || 0;
      if(n.prompt.tag === "modal") n = c.reduce(n, {t: "promptChoose", choice: 0}, s);
      const o = c.J.reduce(n, {t: "promptConfirm"}, s);
      n = o.error ? c.answer(n, 0) : o.state;   /* a pick with a choice to make: the first card offered */
      continue;
    }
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
/* a non-attack action, played and resolved */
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
const wall = (uid, d) => ({uid, name: "Drill Wall", tt: "Generic Action", ty: ["Generic", "Action"],
                           tx: "", kw: [], def: d, pitch: 1, cost: 0});
/* Dorinthea's table: the Dawnblade equipped, a hand, a foe at 20 (level on life unless `me` says otherwise) */
const table = (c, hand, foe, me) => c.acting(c.state(
  Object.assign({res: 9, ap: 1, gear: [gear(c, "Dawnblade", "db")], hand, deck: [c.card("Puncture", 1, "dk")]}, me || {}),
  Object.assign({hp: 20, hand: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));
const BLADE = {t: "activate", uid: "db", from: "gear"};
const SCAR = {t: "play", uid: "sc", from: "hand"};
const react = (c, uid) => n => c.reduce(n, {t: "play", uid, from: "hand"}, 0);

function built(c, k){
  const W = loadData();
  const h = W.HEROES.find(x => x.k === k);
  return B.buildSide(h, G.parseDeck(W.DECKS[k]), c.H.db(), {},
                     RNG.make("scene-" + k), {n: 0}).b;
}

module.exports = [

{
  name: "a weapon that HITS is freed for one more swing — and only once",
  why: "v3.45's rule and v2.46's, meeting. The refresh is gated on the hit " +
       "(CR 7.5.5 — prevented is not dealt, so a swing blocked to nothing " +
       "is not a hit) and the allowance is spent by TRIGGERING rather than " +
       "by being used, which is exactly why the Dawnblade is printed to " +
       "reward its SECOND hit each turn and not its third.",
  run(c){
    const b = built(c, "dorinthea");
    const blade = Object.assign({}, b.gear.find(g => /Dawnblade/.test(g.name)), {uid: 950});
    const swing = wall => {
      const g = c.state({gear: [blade], res: 9, ap: 1, hand: []},
                        {hp: 20, hand: wall ? [wall] : []},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
      let n = c.H.execute(g, blade, "weapon", 0, {});
      if(wall) n = Object.assign({}, n, {stack: [...n.stack, {k: "def", uid: wall.uid}]});
      const out = c.J.withEffects(n, (fx, s) => fx.resolveStack(s));
      return {used: Object.keys(out.sides[0].weaponUsed || {}).length,
              again: !!(out.sides[0].hist || {}).wpnAgain,
              dealt: 20 - out.sides[1].hp};
    };
    const hit = swing(null);
    const blocked = swing({uid: 960, name: "Wall", tt: "Generic Action",
                           ty: ["Generic", "Action"], pitch: 1, cost: 1,
                           power: 0, def: 9, tx: "", kw: []});
    return {
      "it hits, and the allowance is lifted": hit.again,
      "…so the weapon is free to swing again": hit.used,
      "a swing blocked to nothing deals":      blocked.dealt,
      "…and frees nothing (CR 7.5.5)":         blocked.again
    };
  },
  want: {
    "it hits, and the allowance is lifted": true,
    "…so the weapon is free to swing again": 0,
    "a swing blocked to nothing deals": 0,
    "…and frees nothing (CR 7.5.5)": false
  }
},

{
  name: "Refraction Bolters buys go again with the iron itself",
  why: "v3.93 — it read `part` and did NOTHING on either board, while its " +
       "sibling Beaten Trackers printed the identical cost and fired " +
       "through an INLINE REGEX in effects.js (v3.58's 'a card handled " +
       "outside the parser is a card special-cased'). And the timing is " +
       "the interesting half: `linkPayload` spends the layer's action " +
       "point on its last line, `openPrompt` drains at the tail of the " +
       "CALLER — so the grant can never be 'kept'. CR 5.3.5 makes go " +
       "again a GAIN of one action point, so the point IS the grant, and " +
       "the queue site says the layer has settled rather than the " +
       "consumer inferring it from board state (the two boards clear " +
       "`pend` at different moments — v3.01's shape).",
  run(c){
    const rb = Object.assign(c.card("Refraction Bolters", 0), {uid: "g9"});
    const blade = {uid: 50, name: "Test Blade", cost: 0, power: 4,
      tt: "Generic Weapon - Sword (1H)", ty: ["Generic", "Weapon"], tx: "", kw: [], gkw: []};
    const swing = total => {
      const g = Object.assign(c.state({gear: [Object.assign({}, rb)], res: 5, ap: 1},
                                      {hp: 20}, {turn: 3, turnPlayer: 0}), {phase: "action"});
      return c.J.withEffects(g, (fx, n) => {
        n = Object.assign({}, n, {chain: [], stack: [],
          pend: {card: blade, from: "weapon", total, ops: [], onHit: [], onHitHero: [],
                 ga: false, by: 0, lateConds: []}});
        const r = fx.linkPayload(n, {total, pumps: 0, heroHit: total > 0});
        return r.game || r;
      });
    };
    const hit = swing(4), blocked = swing(0);
    const open = c.J.openPrompt(hit);
    const pay = g => {
      const out = c.J.withEffects(g, (fx, n) => fx.applyAnswer(n, c.PM.promptChoose(n.prompt, "pay")));
      return out.game || out;
    };
    const no = g => {
      const out = c.J.withEffects(g, (fx, n) => fx.applyAnswer(n, c.PM.promptChoose(n.prompt, "decline")));
      return out.game || out;
    };
    const paid = pay(open), declined = no(open);
    return {
      "a weapon attack that HITS offers the piece": (hit.promptQ || []).length,
      "a swing blocked to nothing offers nothing":  (blocked.promptQ || []).length,
      "the point is already spent when it opens":   hit.sides[0].ap,
      "paying hands the action point back":         paid.sides[0].ap,
      "…and the chain link is marked go again":     paid.chain.map(l => l.ga),
      "…and the iron is destroyed":                 c.H.filed(paid.sides[0], "g9"),
      "nothing leaks onto the next attack":         paid._gaGrant === undefined,
      "declining keeps the iron":                   !!declined.sides[0].gear[0].destroyed,
      "…and the point stays spent":                 declined.sides[0].ap
    };
  },
  want: {
    "a weapon attack that HITS offers the piece": 1,
    "a swing blocked to nothing offers nothing": 0,
    "the point is already spent when it opens": 0,
    "paying hands the action point back": 1,
    "…and the chain link is marked go again": [true],
    "…and the iron is destroyed": true,
    "nothing leaks onto the next attack": true,
    "declining keeps the iron": false,
    "…and the point stays spent": 0
  }
},

{
  name: "Oasis Respite pays her back when she is behind — a line that read nothing",
  why: "\"Prevent the next 4 damage that would be dealt to TARGET HERO " +
       "this turn by a source of your choice. If THEY have less {h} than " +
       "each other hero, THEY may gain 1{h}.\" The second sentence has " +
       "read nothing since the card was dealt, in three decks — hers, " +
       "Enigma's and Lyath's — and it could not be fixed at clause level: " +
       "in `classifyClause` \"they\" means the OPPONENT everywhere else " +
       "(\"they discard a card\", \"they lose N{h}\"), so read there the " +
       "card pays the player who is AHEAD. The head sentence is what says " +
       "who \"they\" is, so it is a whole-card fold — v2.33's Bull's Eye " +
       "Bracers trap, seventh outing (v4.36).",
  run(c){
    const oa = c.card("Oasis Respite", 1, "o1");
    const play = (mine, theirs) => c.exec(
      c.state({hand: [oa], res: 9, ap: 1, hp: mine}, {hp: theirs}, {turn: 4}),
      oa, "hand", 0, {});
    const behind = play(14, 20), ahead = play(20, 14), level = play(17, 17);
    return {
      "behind on life, she gains 1":            behind.sides[0].hp,
      "…and the opponent gains nothing":        behind.sides[1].hp,
      "…and the prevention still lands":        behind.sides[0].ward,
      "…carrying its printed \"this turn\"":     behind.sides[0].wardTurn,
      "ahead on life, nothing happens":         ahead.sides[0].hp,
      "and LEVEL is not behind — the test is strict": level.sides[0].hp
    };
  },
  want: {
    "behind on life, she gains 1": 15,
    "…and the opponent gains nothing": 20,
    "…and the prevention still lands": 4,
    "…carrying its printed \"this turn\"": 4,
    "ahead on life, nothing happens": 20,
    "and LEVEL is not behind — the test is strict": 17
  }
}
,

{
  name: "Wreck Havoc turns their arsenal over, and takes only what it names",
  why: "v4.62 — the pool's LAST `part` deck card. Its clause 2 refused " +
       "entirely, and the diagnostic that found the gap is this project's " +
       "cheapest run from the head end (v3.79, v4.43): hand the same " +
       "trigger a payload that already has a reader and it parses in full, " +
       "hero gate and all. So the trigger and the printed \"you may\" were " +
       "never the blocker and BOTH halves of the payload were. Neither " +
       "needed new machinery — `faceUpArsenal` has turned an arsenal card " +
       "and fired its triggers since v3.71 and `foeArsDestroy` has emptied " +
       "the other seat's arsenal since v3.96 — so what is new is the SEAT " +
       "(the turn is the opponent's, so the actor is borrowed and handed " +
       "back), the printed TYPE filter, and the OFFER, which v4.61 made " +
       "possible by giving the optional modal a Decline control. " +
       "THE ROW THAT BITES IS THE NON-MATCHING CARD: a reader that " +
       "ignored the printed type destroys it too, and the two readings " +
       "agree on every Defense Reaction in the pool (v3.26, v3.98).",
  run(c){
    const dr    = c.card("Sigil of Suffering", 1, 901);
    const other = c.card("Spire Sniping", 2, 902);
    const play = ars => {
      const g = c.state({name: "Dorinthea", res: 9, ap: 9, deck: [{uid: 940, name: "F"}]},
                        {name: "Them", hp: 20, arsenal: ars ? Object.assign({}, ars) : null,
                         deck: [{uid: 941, name: "T"}, {uid: 942, name: "T2"}]},
                        {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
      /* the payload rides on `fx.onHitHero`, so drive `runOps` at the op the
         parse actually emits rather than re-deriving it here */
      const fx = c.P.fxParse(c.card("Wreck Havoc", 3));
      return c.ops(g, fx.onHitHero, "Wreck Havoc");
    };
    /* THE OFFER IS A SHEET, so each row answers it the way a player would. */
    const take = g => g.prompt ? c.reduce(c.reduce(g, {t: "promptChoose", choice: 0}, g.prompt.side),
                                          {t: "promptConfirm"}, g.prompt.side) : g;
    const drOut    = take(c.open(play(dr)));
    const otherOut = take(c.open(play(other)));
    const emptyOut = take(c.open(play(null)));
    return {
      "a defence reaction is destroyed":        drOut.sides[1].arsenal,
      "…into THEIR graveyard, not banished":    drOut.sides[1].grave.map(x => x.name).join(","),
      "anything else is turned up and lives":   otherOut.sides[1].arsenal
                                                  ? otherOut.sides[1].arsenal.name : null,
      "…face up, so both players can see it":   !!(otherOut.sides[1].arsenal || {})._faceUp,
      "…and nothing reaches the graveyard":     otherOut.sides[1].grave.length,
      "an empty arsenal offers nothing at all": !!emptyOut.prompt
    };
  },
  want: {
    "a defence reaction is destroyed": null,
    "…into THEIR graveyard, not banished": "Sigil of Suffering",
    "anything else is turned up and lives": "Spire Sniping",
    "…face up, so both players can see it": true,
    "…and nothing reaches the graveyard": 0,
    "an empty arsenal offers nothing at all": false
  }
}

,

{
  name: "her weapon pumps land on the Dawnblade, and Reprise pays only when they defend from hand",
  why: "P7b — six attack reactions the witness never saw fire. Each is played in the reaction step of a " +
       "Dawnblade swing (base 3), once into an open board and once into a 1{d} card blocked FROM HAND, " +
       "which is what every Reprise asks. Overpower's Reprise is \"instead\": +6 REPLACES the +4, never " +
       "adds to it. Out for Blood's Reprise rides to the NEXT attack, so this link shows only its +3. " +
       "Agile Engagement reads \"Warrior attack\" — the Dawnblade is a Warrior weapon. Run Through gives " +
       "the sword go again (the action point is back). Nip at the Heels: base 3 or less.",
  run(c){
    const go = (nm, pitch, blocked) => {
      const g = table(c, [c.card(nm, pitch, "rx")], {hand: blocked ? [wall("w1", 1)] : []});
      const r = swing(c, g, BLADE, blocked ? ["w1"] : [], react(c, "rx"));
      return [r.dmg, r.n.sides[0].ap];
    };
    const o = {};
    for(const [nm, p] of [["Out for Blood", 1], ["Overpower", 1], ["Overpower", 3], ["Stroke of Foresight", 1],
                          ["Ironsong Response", 1], ["Ironsong Response", 3], ["Agile Engagement", 1],
                          ["Run Through", 2], ["Nip at the Heels", 3]])
      o[nm + " (" + ["", "red", "yellow", "blue"][p] + "): [damage, ap] open / hand-blocked by a 1"] = [go(nm, p, false), go(nm, p, true)];
    return o;
  },
  want: {
    "Out for Blood (red): [damage, ap] open / hand-blocked by a 1":       [[6, 0], [5, 0]],
    "Overpower (red): [damage, ap] open / hand-blocked by a 1":           [[7, 0], [8, 0]],
    "Overpower (blue): [damage, ap] open / hand-blocked by a 1":          [[5, 0], [6, 0]],
    "Stroke of Foresight (red): [damage, ap] open / hand-blocked by a 1": [[6, 0], [5, 0]],
    "Ironsong Response (red): [damage, ap] open / hand-blocked by a 1":   [[3, 0], [5, 0]],
    "Ironsong Response (blue): [damage, ap] open / hand-blocked by a 1":  [[3, 0], [3, 0]],
    "Agile Engagement (red): [damage, ap] open / hand-blocked by a 1":    [[6, 0], [5, 0]],
    "Run Through (yellow): [damage, ap] open / hand-blocked by a 1":      [[3, 1], [2, 1]],
    "Nip at the Heels (blue): [damage, ap] open / hand-blocked by a 1":   [[4, 0], [3, 0]]
  }
},

{
  name: "Stroke of Foresight's Reprise draws, then puts a hand card back on the deck",
  why: "P7b — \"Reprise - … draw a card, then put a card from your hand on the top or bottom of your " +
       "deck.\" She holds a Sharpen Steel; blocked from hand, she draws the Puncture and the sheet puts one " +
       "card back on top. Into an open board there is no Reprise: hand and deck stay as they were.",
  run(c){
    const go = blocked => {
      const g = table(c, [c.card("Stroke of Foresight", 1, "rx"), c.card("Sharpen Steel", 1, "ss")],
                      {hand: blocked ? [wall("w1", 1)] : []});
      const r = swing(c, g, BLADE, blocked ? ["w1"] : [], react(c, "rx")).n.sides[0];
      return {hand: r.hand.map(x => x.uid), deck: r.deck.map(x => x.uid)};
    };
    return {"hand-blocked": go(true), "open": go(false)};
  },
  want: {"hand-blocked": {hand: ["dk"], deck: ["ss"]}, "open": {hand: ["ss"], deck: ["dk"]}}
},

{
  name: "her reactions refuse a target their text does not name",
  why: "P7b — Scar for a Scar is a Generic attack ACTION with base 4: not a Warrior attack (Agile " +
       "Engagement), not a sword (Run Through), not a weapon (Out for Blood), and not 3 or less base " +
       "(Nip at the Heels). Each is refused at the table, and the swing stays 4.",
  run(c){
    const o = {};
    for(const [nm, p] of [["Agile Engagement", 1], ["Run Through", 2], ["Out for Blood", 1], ["Nip at the Heels", 3]]){
      let why = null;
      const g = table(c, [c.card("Scar for a Scar", 1, "sc"), c.card(nm, p, "rx")]);
      const r = swing(c, g, SCAR, [], n => { why = c.J.legal(n, {t: "play", uid: "rx", from: "hand"}, 0); return n; });
      o[nm + ": [refused, damage]"] = [!!why, r.dmg];
    }
    return o;
  },
  want: {
    "Agile Engagement: [refused, damage]": [true, 4],
    "Run Through: [refused, damage]": [true, 4],
    "Out for Blood: [refused, damage]": [true, 4],
    "Nip at the Heels: [refused, damage]": [true, 4]
  }
},

{
  name: "her go-again actions keep the action point, and each grant waits for the attack it names",
  why: "P7b — six \"Go again\" lines: after each resolves she still holds her one action point. Then the " +
       "Dawnblade swings: Lead with Speed and Sharpen Steel add 3; Warrior's Valor adds 3 and the hit " +
       "hands back go again; Hit and Run and Trot Along give the swing go again (base 3, a weapon); " +
       "Goblet's two tokens are made. Then the same grants before Scar for a Scar (base 4, not a weapon, " +
       "level on life): Trot Along and Hit and Run give it nothing.",
  run(c){
    const o = {};
    for(const [nm, p] of [["Lead with Speed", 1], ["Sharpen Steel", 1], ["Warrior's Valor", 1],
                          ["Goblet of Bloodrun Wine", 3], ["Hit and Run", 3], ["Trot Along", 3]]){
      const n = cast(c, table(c, [c.card(nm, p, "ac")]), "ac");
      const r = swing(c, n, BLADE);
      o[nm + ": [ap after it, tokens, blade damage, ap after the swing]"] =
        [n.sides[0].ap, (n.sides[0].board || []).map(x => x.card ? x.card.name : x.name).join(","), r.dmg, r.n.sides[0].ap];
    }
    for(const nm of ["Trot Along", "Hit and Run"]){
      const n = cast(c, table(c, [c.card(nm, 3, "ac"), c.card("Scar for a Scar", 1, "sc")]), "ac");
      o[nm + " then Scar for a Scar: [damage, ap]"] = (r => [r.dmg, r.n.sides[0].ap])(swing(c, n, SCAR));
    }
    return o;
  },
  want: {
    "Lead with Speed: [ap after it, tokens, blade damage, ap after the swing]":         [1, "Agility", 6, 0],
    "Sharpen Steel: [ap after it, tokens, blade damage, ap after the swing]":           [1, "", 6, 0],
    "Warrior's Valor: [ap after it, tokens, blade damage, ap after the swing]":         [1, "", 6, 1],
    "Goblet of Bloodrun Wine: [ap after it, tokens, blade damage, ap after the swing]": [1, "Agility,Vigor", 3, 0],
    "Hit and Run: [ap after it, tokens, blade damage, ap after the swing]":             [1, "", 3, 1],
    "Trot Along: [ap after it, tokens, blade damage, ap after the swing]":              [1, "", 3, 1],
    "Trot Along then Scar for a Scar: [damage, ap]":  [4, 0],
    "Hit and Run then Scar for a Scar: [damage, ap]": [4, 0]
  }
},

{
  name: "Scar for a Scar goes again only when she is behind on life",
  why: "P7b — \"When this is played, if you have less {h} than an opposing hero, it gets go again.\" " +
       "Strict: level is not behind.",
  run(c){
    const go = hp => swing(c, table(c, [c.card("Scar for a Scar", 1, "sc")], {hp: 20}, {hp}), SCAR).n.sides[0].ap;
    return {"at 12 against 20: ap after": go(12), "at 20 against 20": go(20), "at 25 against 20": go(25)};
  },
  want: {"at 12 against 20: ap after": 1, "at 20 against 20": 0, "at 25 against 20": 0}
},

{
  name: "Gauntlets and Helm of Unity: +1 with a hand card, and Temper spares them while it holds",
  why: "P7b — \"Unity - When this defends together with a card from hand, this gets +1{d} until end of " +
       "turn. Temper\". Each piece (1{d}) blocks a Scar for a Scar (4). BUG FOUND HERE (v8.16): Temper " +
       "wore the piece as it blocked and shattered it at 0, but CR 8.3.10 reads \"When the combat chain " +
       "closes, if this defended, put a -1 {d} counter on it, then destroy it if it has zero {d}\" — and " +
       "the Unity +1 lasts until end of turn, so the piece is still at 1 then and stays (worn to 0). " +
       "Alone, it is at 0 and goes. `effects.temperHold` is the one reader (Basalt Boots, Mournful " +
       "Casket and Stonewall Impasse share it).",
  run(c){
    const o = {};
    for(const piece of ["Gauntlets of Unity", "Helm of Unity"]) for(const withHand of [true, false]){
      const g = table(c, [c.card("Scar for a Scar", 1, "sc")], {gear: [gear(c, piece, "pc")], hand: withHand ? [wall("w1", 1)] : []});
      const r = swing(c, g, SCAR, withHand ? ["w1", "pc"] : ["pc"]);
      const left = r.n.sides[1].gear.find(x => x.uid === "pc");
      o[piece + (withHand ? " with a hand card" : " alone") + ": [worth, damage, still equipped]"] = [r.worth.pc, r.dmg, !!left];
    }
    return o;
  },
  want: {
    "Gauntlets of Unity with a hand card: [worth, damage, still equipped]": [2, 1, true],
    "Gauntlets of Unity alone: [worth, damage, still equipped]":            [1, 3, false],
    "Helm of Unity with a hand card: [worth, damage, still equipped]":      [2, 1, true],
    "Helm of Unity alone: [worth, damage, still equipped]":                 [1, 3, false]
  }
},

{
  name: "Springboard Somersault is +2 from arsenal",
  why: "P7b — \"If this was played from arsenal, it gets +2{d}.\" The yellow (2{d}) is played by the " +
       "defender in the reaction step against Scar for a Scar (4): from arsenal it stops all 4, from hand 2.",
  run(c){
    const go = fromArs => {
      const sb = c.card("Springboard Somersault", 2, "sb");
      const g = table(c, [c.card("Scar for a Scar", 1, "sc")], fromArs ? {arsenal: sb} : {hand: [sb]});
      return swing(c, g, SCAR, [], n => {
        for(let i = 0; i < 4 && n.priority !== 1; i++){ const o = c.J.reduce(n, {t: "pass"}, n.priority); if(o.error) break; n = o.state; }
        return c.reduce(n, {t: "play", uid: "sb", from: fromArs ? "arsenal" : "hand"}, 1);
      }).dmg;
    };
    return {"from arsenal: damage": go(true), "from hand": go(false)};
  },
  want: {"from arsenal: damage": 0, "from hand": 2}
},

{
  name: "the Dawnblade earns a +1 counter on its second hit, and keeps it only while it keeps hitting",
  why: "P7b — \"The second time this hits each turn, put a +1{p} counter on it. At the beginning of your " +
       "end phase, if this hasn't hit this turn, remove all +1{p} counters from it.\" Dorinthea's own " +
       "ability frees the blade after the first hit, so with 2 action points she swings twice: one " +
       "counter. Then the end phase: a turn the blade hit keeps it, a turn it did not wipes it.",
  run(c){
    const b = built(c, "dorinthea");
    const g = table(c, [], {hp: 30}, {name: "Dorinthea", ap: 2});
    const one = swing(c, Object.assign({}, g, {builds: [b, {}]}), BLADE);
    const two = swing(c, one.n, BLADE);
    const ctr = n => ((n.sides[0].counters || {}).db || {}).pow || 0;
    const idle = Object.assign({}, two.n, {sides: [Object.assign({}, two.n.sides[0], {hist: {}}), two.n.sides[1]]});
    return {
      "after the first hit":  ctr(one.n),
      "after the second hit": ctr(two.n),
      "end phase, the blade hit this turn": ctr(c.E.beginEndPhase(two.n, 0, c.H.db()).game),
      "end phase, the blade did not hit":   ctr(c.E.beginEndPhase(idle, 0, c.H.db()).game)
    };
  },
  want: {"after the first hit": 0, "after the second hit": 1,
         "end phase, the blade hit this turn": 1, "end phase, the blade did not hit": 0}
},

{
  name: "the cold judge's gaps: Agile's token, the next-attack riders, and Reprise only from hand",
  why: "P7b — the cold judge (Sonnet) found every value right and these lines unasserted. Agile " +
       "Engagement makes an Agility token only when an ATTACK action card defends (a Scar for a Scar, 2{d}, " +
       "against a plain 2). Out for Blood's Reprise rides to her NEXT attack (+1 on a Scar for a Scar); " +
       "open, it does not. Hit and Run's \"if you've attacked with a weapon this turn, your next attack " +
       "gets +1\" (blue) pays after a Dawnblade swing, not before one. Lead with Speed names a Brute or " +
       "Warrior attack, so a Generic Scar gets nothing. Overpower blocked by EQUIPMENT alone: no Reprise, +4.",
  run(c){
    const blade = (hand, foe, me, rx) => swing(c, table(c, hand, foe, Object.assign({ap: 2}, me)), BLADE,
                                               (foe && foe.hand || []).map(x => x.uid).concat(foe && foe.gear ? ["pc"] : []),
                                               rx ? react(c, rx) : null);
    const agile = w => (blade([c.card("Agile Engagement", 1, "rx")], {hand: [w]}, {}, "rx").n.sides[0].board || [])
      .map(x => x.card ? x.card.name : x.name).join(",");
    const ofb = blocked => swing(c, blade([c.card("Out for Blood", 1, "rx"), c.card("Scar for a Scar", 1, "sc")],
                                          {hand: blocked ? [wall("w1", 1)] : []}, {}, "rx").n, SCAR).dmg;
    const hnr = swungFirst => {
      let n = table(c, [c.card("Hit and Run", 3, "ac"), c.card("Scar for a Scar", 1, "sc")], {}, {ap: 2});
      if(swungFirst) n = swing(c, n, BLADE).n;
      return swing(c, cast(c, n, "ac"), SCAR).dmg;
    };
    const lws = swing(c, cast(c, table(c, [c.card("Lead with Speed", 1, "ac"), c.card("Scar for a Scar", 1, "sc")]), "ac"), SCAR).dmg;
    const helm = blade([c.card("Overpower", 1, "rx")], {gear: [gear(c, "Helm of Unity", "pc")]}, {}, "rx").dmg;
    return {
      "Agile Engagement, defended by an attack action: tokens": agile(c.card("Scar for a Scar", 1, "w1")),
      "…defended by a plain card":                               agile(wall("w1", 2)),
      "Out for Blood's Reprise, then Scar for a Scar: damage":   ofb(true),
      "…no Reprise, then Scar for a Scar":                       ofb(false),
      "Hit and Run after a Dawnblade swing, then Scar: damage":  hnr(true),
      "…with no weapon attack first":                            hnr(false),
      "Lead with Speed, then a Generic Scar for a Scar: damage": lws,
      "Overpower blocked by a 1{d} helm alone: damage":          helm
    };
  },
  want: {
    "Agile Engagement, defended by an attack action: tokens": "Agility",
    "…defended by a plain card": "",
    "Out for Blood's Reprise, then Scar for a Scar: damage": 5,
    "…no Reprise, then Scar for a Scar": 4,
    "Hit and Run after a Dawnblade swing, then Scar: damage": 5,
    "…with no weapon attack first": 4,
    "Lead with Speed, then a Generic Scar for a Scar: damage": 4,
    "Overpower blocked by a 1{d} helm alone: damage": 6
  }
}
];
