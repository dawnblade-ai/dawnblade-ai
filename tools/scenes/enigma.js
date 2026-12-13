/* ENIGMA — the hero with NOTHING read, and the two things blocking her.

   "Your first Spectral Shield attack each turn costs {r} less to activate.
    Once per Turn Instant - {c}{c}{c}: Create a Spectral Shield token with
    a +1{p} counter."

   THESE SCENES PIN WHY, so the next session does not re-derive it. Her
   whole engine is Spectral Shields turned into weapons by COSMO, and her
   clause 2 is priced in a symbol that appears on exactly one record in
   the pool — her own — for which the database prints no reminder text. */
const P = require("../../engine/parser.js");

/* P10 (WITNESS.md v7.97, "NEVER FIRED"): these scenes play her cards for real through `c.drive` (runner.js).
   `deskE` is Enigma with {r} 9 and one action point. ALREADY DRIVEN elsewhere, so only cited here: Blade Beckoner
   Boots/Helm (blaze.js, bravo.js), Blossom of Spring (viseraibw.js), Look Tuff (blaze.js, iyslander.js), On the
   Horizon (iyslander.js), Spectral Manifestations (prism.js). */
const deskE = (c, me, foe) => c.acting(c.state(
  Object.assign({name: "Enigma", res: 9, ap: 1, hand: [], board: [], deck: [c.card("Nimblism", 1, "dk")]}, me || {}),
  Object.assign({name: "Them", hp: 20, hand: [], board: []}, foe || {}), {actor: 0, turnPlayer: 0, turn: 3}));

/* ONE BUILD HELPER FOR THE SCENES THAT DRIVE HER ABILITY — five lines
   copied three times is the no-mirror rule broken where nothing watches
   it (v4.25). The seed is the caller's, because a scene that names its
   own seed can say what it holds. */
function enigmaBuild(c, seed){
  const B = require("../../engine/build.js");
  const G = require("../../engine/game.js");
  const RNG = require("../../engine/rng.js");
  const {loadData} = require("../../test/helpers/extract.js");
  const W = loadData();
  const h = W.HEROES.find(x => x.k === "enigma");
  return B.buildSide(h, G.parseDeck(W.DECKS.enigma), c.H.db(), {},
                     RNG.make(seed), {n: 0}).b;
}

module.exports = [

{
  name: "the {c} symbol is CHI, and the card that NAMES it is the card that makes it",
  why: "A RECORDED REFUSAL, DISCHARGED (v3.38). This scene used to assert " +
       "that `{c}` was unruled and that refusing it was honest — and it " +
       "was, on the evidence it looked at: SEN001 shows three blue " +
       "spirals and names them nowhere, so guessing would have been the " +
       "golden rule broken at the keyword level. What it missed is that a " +
       "symbol unnamed on the card that SPENDS it can be named on the " +
       "card that MAKES it. Inner Chi's own printed reminder reads " +
       "\"({c} can pay for {c} and/or {r} costs.)\" and its pitch symbol " +
       "is three Chi — so the relation is ONE-WAY: a Chi pays a Chi cost " +
       "AND a resource cost; a resource point pays only a resource cost. " +
       "Read the other way round her ability is \"pitch any blue card\" " +
       "and the transcend loop her deck is built around is decoration.",
  run(c){
    const pool = require("../../data/pool.js");
    const ic = pool.find(x => x.name === "Inner Chi");
    const her = pool.find(x => x.name === "Enigma" && /Hero/.test(x.type_text || ""));
    const hp = c.P.parseHeroPower(her.functional_text, true);
    /* THE NEAR-MISS IS A CARD IN HER OWN DECK (v4.18's point — rarer and
       better than a synthetic). Six live records have "Chi" in the NAME
       and are not Chi cards, and one of them is decked here. */
    const tenet = c.card("Second Tenet of Chi: Wind", 3, 803);
    return {
      "records in the pool printing {c}":  pool.filter(x => /\{c\}/.test(x.functional_text || "")).length,
      "…and the only one is":              pool.filter(x => /\{c\}/.test(x.functional_text || "")).map(x => x.name).join(","),
      "Inner Chi is typed Chi":            (ic.types || []).indexOf("Chi") >= 0,
      "…and pitches for three of them":    c.P.chiValue(c.card("Inner Chi", 3, 801)),
      "her ability reads its cost now":    hp ? hp.cost : null,
      "…and knows how much must be CHI":   hp ? hp.chi : null,
      "a card merely NAMED for Chi is not one": c.P.chiValue(tenet)
    };
  },
  want: {
    "records in the pool printing {c}": 1,
    "…and the only one is": "Enigma",
    "Inner Chi is typed Chi": true,
    "…and pitches for three of them": 3,
    "her ability reads its cost now": 3,
    "…and knows how much must be CHI": 3,
    "a card merely NAMED for Chi is not one": 0
  }
},

{
  name: "three Chi buys a Spectral Shield WITH its printed counter",
  why: "v3.47's shape, SEVENTH outing: reading the payload is what " +
       "creates the route. The token matcher's tail alternation had no " +
       "` with`, so \"Create a Spectral Shield token WITH a +1{p} " +
       "counter\" matched NOTHING — `classifyClause` answered null, " +
       "`parseHeroPower` refused the whole line and `build.js` built her " +
       "no powCard at all, so neither board could offer the ability. It " +
       "was the LAST unread hero clause in the pool. The machinery was " +
       "already here: `enterWithCounters` has taken an override spec as " +
       "its fifth argument since v4.24 and the mint passed `null` " +
       "(v3.58, v3.73 — check whether the machinery is the shape you " +
       "already have).",
  run(c){
    const b = enigmaBuild(c, "scene-chi");
    const chi = c.card("Inner Chi", 3, 801);
    const g = c.acting(c.state({res: 3, ap: 1, pitch: [chi], hand: [], board: []},
                               {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]}));
    const n = c.exec(g, b.HPOW, "hero", -1);
    const sd = n.sides[0];
    const tok = (sd.board || [])[0];
    return {
      "she has a hero power at all":        !!b.HPOW,
      "…priced in Chi":                     b.HPOW ? b.HPOW._chiCost : null,
      "three Chi are floating":             c.P.chiFloating(g.sides[0]),
      "what lands on the board":            tok ? tok.card.name : null,
      "…carrying its printed counter":      tok ? ((sd.counters || {})[tok.uid] || {}).pow || 0 : null,
      "the pool is spent":                  sd.res
    };
  },
  want: {
    "she has a hero power at all": true,
    "…priced in Chi": 3,
    "three Chi are floating": 3,
    "what lands on the board": "Spectral Shield",
    "…carrying its printed counter": 1,
    "the pool is spent": 0
  }
},

{
  name: "three RESOURCES buy nothing, and the board says so before she pays",
  why: "The half that bites. Read as three ordinary resources her " +
       "ability costs one pitched blue card a turn — STRONGER than " +
       "printed, the direction that steals games, and the direction the " +
       "one-sided fairness sweep is built not to look in. Three " +
       "legalities, at three layers, and only the LAST of them can " +
       "express the third row: `abCostWhy` refuses a seat that cannot " +
       "REACH the Chi, `payConfirm` refuses a pitch selection that covers " +
       "the cost without covering the Chi, and `execute` guards the " +
       "charge because `reduce` is fed by JSON off a wire (v2.04).",
  run(c){
    const b = enigmaBuild(c, "scene-chi2");
    const chi  = c.card("Inner Chi", 3, 801);
    const blue = c.card("Unmovable", 3, 802);
    /* (1) nothing but resources floating — `execute`'s own guard */
    const floated = c.acting(c.state({res: 3, ap: 1, pitch: [blue], hand: [], board: []},
                                     {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]}));
    const ran = c.exec(floated, b.HPOW, "hero", -1);
    /* (2) a blue card in hand worth 3 — refused before the sheet opens */
    const inHand = c.acting(c.state({res: 0, ap: 1, hand: [blue], pitch: [], board: []},
                                    {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]}));
    /* (3) BOTH in hand, and only the blue one selected — the row no other
       layer can see, because the cost IS covered in resources */
    const both = c.acting(c.state({res: 0, ap: 1, hand: [chi, blue], pitch: [], board: []},
                                  {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]}));
    const opened = c.J.reduce(both, {t: "activate", uid: "hpow", from: "hero"}, 0).state;
    const pickBlue = c.J.reduce(opened, {t: "paySel", uid: 802}, 0).state;
    const pickChi  = c.J.reduce(opened, {t: "paySel", uid: 801}, 0).state;
    return {
      "(1) it mints nothing off plain resources": (ran.sides[0].board || []).length,
      "…and the pool is untouched":               ran.sides[0].res,
      "(2) the board refuses it by name":
        /only a Chi pays a Chi cost/.test(String(c.J.legal(inHand, {t: "activate", uid: "hpow", from: "hero"}, 0) || "")),
      "(3) the sheet opens when a Chi is reachable": opened.pending ? opened.pending.need : null,
      "…and pitching the BLUE one is refused":
        /Chi short/.test(String(c.J.legal(pickBlue, {t: "payConfirm"}, 0) || "")),
      "…while pitching the CHI is accepted":       c.J.legal(pickChi, {t: "payConfirm"}, 0)
    };
  },
  want: {
    "(1) it mints nothing off plain resources": 0,
    "…and the pool is untouched": 3,
    "(2) the board refuses it by name": true,
    "(3) the sheet opens when a Chi is reachable": 3,
    "…and pitching the BLUE one is refused": true,
    "…while pitching the CHI is accepted": null
  }
},

{
  name: "her clause 1 is BUILT now — Cosmo is what made a Shield attack exist",
  why: "\"Your first Spectral Shield ATTACK each turn costs {r} less to " +
       "ACTIVATE\" — and the Spectral Shield token's entire printed text " +
       "is \"Ward 1\". It has no attack. Cosmo, Scroll of Ancestral " +
       "Tapestry is what grants one: \"during your turn, auras you control " +
       "with ward are weapons with base {p} equal to their ward and 'Once " +
       "per Turn Action - {r}: Attack'\". Build Cosmo and the clause " +
       "becomes reachable; until then there is no such attack to discount.",
  run(c){
    const pool = require("../../data/pool.js");
    const shield = pool.find(x => x.name === "Spectral Shield");
    const cosmo = pool.find(x => /^Cosmo/.test(x.name || ""));
    const cx = {name: cosmo.name, tt: cosmo.type_text, ty: cosmo.types,
                kw: cosmo.card_keywords, tx: cosmo.functional_text,
                pitch: cosmo.pitch, power: cosmo.power};
    return {
      "the token's whole text":        (shield.functional_text || "").replace(/\*/g, ""),
      "…so it prints no attack":       !/attack/i.test(shield.functional_text || ""),
      "Cosmo grants one":              /are weapons with base/i.test(cosmo.functional_text || ""),
      "…and Cosmo READS now (v3.84)":  P.fxParse(cx).tier,
      "a POWERLESS card is still not a swing itself (v3.44)": P.allyAttack(cx) == null,
      "the Shield's ward is its base {p}":
        P.auraAttackOf({name: shield.name, tt: shield.type_text, ty: shield.types,
                        kw: shield.card_keywords, tx: shield.functional_text},
                       {gear: [cx]}, {yourTurn: true}).power,
      /* HER CLAUSE 1, reachable only now: until Cosmo was built there was
         no such thing as a Spectral Shield attack, so this priced a play
         that could not happen. */
      "her first Shield attack each turn costs {r} less":
        P.auraAttackOf({name: shield.name, tt: shield.type_text, ty: shield.types,
                        kw: shield.card_keywords, tx: shield.functional_text},
                       {gear: [cx], hist: {auraAtkNames: []}},
                       {yourTurn: true, discount: {name: "spectral shield", amt: 1}}).cost,
      "…and the second pays the printed {r}":
        P.auraAttackOf({name: shield.name, tt: shield.type_text, ty: shield.types,
                        kw: shield.card_keywords, tx: shield.functional_text},
                       {gear: [cx], hist: {auraAtkNames: ["Spectral Shield"]}},
                       {yourTurn: true, discount: {name: "spectral shield", amt: 1}}).cost
    };
  },
  want: {
    "the token's whole text": "Ward 1",
    "…so it prints no attack": true,
    "Cosmo grants one": true,
    "…and Cosmo READS now (v3.84)": "full",
    "a POWERLESS card is still not a swing itself (v3.44)": true,
    "the Shield's ward is its base {p}": 1,
    "her first Shield attack each turn costs {r} less": 0,
    "…and the second pays the printed {r}": 1
  }
}
,

{
  name: "Uphold Tradition is a ONE-SHOT, because the flip is the cost",
  why: "v3.99 — its printed cost is \"{r}, turn this face-up\" and " +
       "`parseHeroPower`'s catch-all refuses none of those words, so the " +
       "line fell through, the cost was read off the {r} alone, and the " +
       "ability minted a +1{p} counter EVERY TURN for one resource. " +
       "STRONGER than printed, `tier: full`, and the keyword itself was " +
       "filed under STEALTH's noop reason — v3.16's mis-filing at the " +
       "keyword level. The printing (ENG005) settles it: \"Cloaked (Equip " +
       "this face-down.)\"",
  run(c){
    const B = require("../../engine/build.js");
    const G = require("../../engine/game.js");
    const RNG = require("../../engine/rng.js");
    const {loadData} = require("../../test/helpers/extract.js");
    const W = loadData();
    const h = W.HEROES.find(x => x.k === "enigma");
    const b = B.buildSide(h, G.parseDeck(W.DECKS.enigma), c.H.db(), {},
                          RNG.make("scene-cloak"), {n: 0}).b;
    const ut = b.gear.find(g => g.name === "Uphold Tradition");
    const shield = {uid: "sh1", kind: "aura", spent: false,
      card: {name: "Spectral Shield", uid: "sh1", tt: "Illusionist Token - Aura",
             ty: ["Illusionist", "Token", "Aura"], tx: "**Ward 1**", kw: ["Ward 1"]}};
    const g = c.acting(Object.assign(
      c.state({res: 5, ap: 1, gear: [ut], board: [shield]}, {hp: 20}, {turn: 3}),
      {builds: [{}, {}]}));
    const one = c.exec(g, ut.powCard, "gear", 0);
    const n1 = one.game || one;
    const two = c.exec(n1, ut.powCard, "gear", 0);
    const n2 = two.game || two;
    const ctr = s => ((s.sides[0].counters || {})["sh1"] || {}).pow || 0;
    return {
      "it is equipped face-down":             !!ut._faceDown,
      "…and nothing else in her loadout is":  b.gear.filter(x => x._faceDown).length,
      "the first use puts the printed counter": ctr(n1),
      "…and turns the piece face-up":         !!(n1.sides[0].gear.find(x => x.uid === ut.uid) || {})._faceDown,
      "a second use mints nothing — the cost cannot be paid twice": ctr(n2),
      "and judge refuses it by name rather than dead-tapping":
        String(c.J.legal(Object.assign({}, n1, {priority: 0}),
                         {t: "activate", uid: ut.uid, from: "gear"}, 0) || "")
          .indexOf("already face-up") >= 0
    };
  },
  want: {
    "it is equipped face-down": true,
    "…and nothing else in her loadout is": 1,
    "the first use puts the printed counter": 1,
    "…and turns the piece face-up": false,
    "a second use mints nothing — the cost cannot be paid twice": 1,
    "and judge refuses it by name rather than dead-tapping": true
  }
}
,

{
  name: "her own phantasm attacks do not pop each other",
  why: "The pop site asked `(c.power||0) >= 6` over the wall — the SIX " +
       "with both printed restrictions beside it dropped. SAT001's set " +
       "carries phantasm's reminder in full, and upstream's own " +
       "`keyword.csv` agrees independently: \"defended by a NON-ILLUSIONIST " +
       "ATTACK ACTION CARD with 6 or more {p}\". Enigma is the hero this " +
       "bites: the pool's nine 6+-power Illusionist attack action cards " +
       "are HER OWN phantasm attacks at every pitch, so blocking with one " +
       "destroyed the opponent's, which the keyword forbids by name. " +
       "WEAKER than printed, so the one-sided fairness sweep is blind, " +
       "and all four cards read `tier: full` because the keyword line IS " +
       "consumed. Driving it is the only thing that sees it (v4.31).",
  run(c){
    const pool = require("../../data/pool.js");
    const six = pool.filter(x => (+x.power || 0) >= 6
      && (x.types || []).some(t => /^illusionist$/i.test(String(t))));
    /* Her three, at every pitch, resolved the way the game resolves them. */
    const chim   = c.card("Enigma Chimera", 3, "w1");        /* 6 power, Illusionist */
    const grunt  = {uid: "w2", name: "Six Power", def: 3, power: 6, pitch: 1,
                    tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"]};
    const swing = blk => {
      const atk = c.card("Spears of Surreality", 1, "ph");
      let g = c.acting(c.state({res: 9, ap: 3, hand: [atk]}, {hp: 20, hand: [blk]},
                               {turn: 3}));
      let n = c.reduce(g, {t: "play", uid: "ph", from: "hand"}, 0);
      if(n.pending && n.pending.kind === "boost") n = c.reduce(n, {t: "boost", yes: false}, 0);
      n = c.passTo(n, "defend");
      n = c.reduce(n, {t: "defend", uid: blk.uid}, 1);
      for(let i = 0; i < 16 && n.phase === "action" && n.step !== "layer"; i++){
        let moved = false;
        for(const seat of [0, 1]){
          const out = c.J.reduce(n, {t: "pass"}, seat);
          if(!out.error){ n = out.state; moved = true; break; }
        }
        if(!moved) break;
      }
      return n;
    };
    const vsHers = swing(chim), vsTheirs = swing(grunt);
    return {
      "her 6+-power Illusionist attacks in the pool": six.length,
      "…and they are":  [...new Set(six.map(x => x.name))].sort().join(", "),
      "blocked by one of her own, the attack RESOLVES": vsHers.sides[1].hp < 20,
      "blocked by a Generic six, it is popped":         vsTheirs.sides[1].hp === 20,
      "…and destroyed, once":                           vsTheirs.sides[0].grave.length
    };
  },
  /* 9 -> 18 AT v6.47, read first: Prism opened, and her Heralds (Hope, Judgment, Protection,
     Ravages, Triumph, Victoria, Wartune) are 6+-power Illusionist attack action cards too, so the
     pool's Illusionist sixes are hers AND Prism's now (nine records each). The scene's point is
     unchanged: an Illusionist six cannot pop a phantasm attack. */
  want: {
    "her 6+-power Illusionist attacks in the pool": 18,
    "…and they are": "Enigma Chimera, Herald of Hope, Herald of Judgment, Herald of Protection, Herald of Ravages, Herald of Triumph, Herald of Victoria, Phantasmal Haze, Spectral Rider, Wartune Herald",
    "blocked by one of her own, the attack RESOLVES": true,
    "blocked by a Generic six, it is popped": true,
    "…and destroyed, once": 1
  }
},

{
  name: "her Shields PAY for the damage they prevent, and Waning Vengeance replaces itself",
  why: "SEN037 — the Silver Age Spectral Shield this project deals — " +
       "prints reminder text the database omits: \"Ward 1 (If you would " +
       "be dealt damage, DESTROY THIS to prevent 1 of that damage.)\" The " +
       "parser read the keyword as the op that fills a side's prevention " +
       "POOL when a card resolves, so the number was banked at PLAY and " +
       "the permanent then outlived it — every Shield she ever made stayed " +
       "on the board, still a Cosmo weapon, still counted by every \"auras " +
       "you control\" clause, while its ward went on soaking. Enigma is the " +
       "hero this is about: she decks four ward auras and equips a fifth " +
       "ward on her Arms piece, and she won 9 of her 14-game slice before " +
       "this and 5 after. All eight records read `tier: full` throughout " +
       "(v4.34).",
  run(c){
    const ent = (card, uid) => ({uid, card, sd: null});
    const hit = (g, amt) => c.J.withEffects(g, (fx, s) => {
      const r = fx.preventDamage(s, 0, amt, "The attack");
      return Object.assign({}, r.game, {_dealt: r.dealt});
    });

    /* (a) a Ward 3 aura pays for ONE point and wastes the other two. */
    const spec = c.card("Waxing Specter", 1, "b3");            /* Ward 3 */
    const one  = hit(c.state({board: [ent(spec, "b3")], hp: 20}, {}, {turn: 7}), 1);

    /* (b) the Arms piece prints Ward 1 and is never PLAYED, so its ward
       used to be worth exactly zero. Marked rather than spliced (v3.54). */
    const arms = c.card("Uphold Tradition", 0, "g41");
    const gear = hit(c.state({gear: [Object.assign({}, arms, {uid: 41})], hp: 20}, {}, {turn: 7}), 1);

    /* (c) THE LOOP THE CARD IS DESIGNED AROUND. Waning Vengeance's ward
       IS its exit, and blue is pitch 3. */
    const wv   = c.card("Waning Vengeance", 3, "b9");          /* Ward 1 */
    const blue = c.card("Oasis Respite", 3, "p1");
    const loop = hit(c.state({board: [ent(wv, "b9")], pitch: [blue], hp: 20}, {}, {turn: 4}), 1);
    const dry  = hit(c.state({board: [ent(wv, "b9")], pitch: [],     hp: 20}, {}, {turn: 4}), 1);

    return {
      "a Ward 3 aura prevents one point":        one._dealt,
      "…and is destroyed for it anyway":         one.sides[0].board.length,
      "…reaching the graveyard, turn-stamped":   (one.sides[0].grave[0] || {})._gy,
      "…and nothing is banked in the pool":      one.sides[0].ward,
      "her ARMS piece prevents too, at last":    gear._dealt,
      "…marked rather than spliced, for the wall": gear.sides[0].gear[0].destroyed,
      "Waning Vengeance leaves and pays out":    (loop.sides[0].board[0] || {}).card.name,
      "…and with nothing blue pitched, nothing": dry.sides[0].board.length
    };
  },
  want: {
    "a Ward 3 aura prevents one point": 0,
    "…and is destroyed for it anyway": 0,
    "…reaching the graveyard, turn-stamped": 7,
    "…and nothing is banked in the pool": 0,
    "her ARMS piece prevents too, at last": 0,
    "…marked rather than spliced, for the wall": true,
    "Waning Vengeance leaves and pays out": "Spectral Shield",
    "…and with nothing blue pitched, nothing": 0
  }
},

{
  name: "and her Shields stop ARCANE and direct damage too, because both say \"damage\"",
  why: "The pool draws the distinction ITSELF — Pyroglyphic Protection " +
       "prints \"if you would be dealt ARCANE damage\" and feeds a separate " +
       "shield, while Cloud Cover, Toe the Line, Radiant Touch and every " +
       "printed `Ward N` say damage unqualified. `preventDamage` was " +
       "reached from the two COMBAT paths only, so a Spectral Shield " +
       "watched a Runechant's arcane point go straight through and Boom " +
       "Grenade's printed 4 landed on a hero holding a full prevention " +
       "pool. v2.74's own sentence one prevention family over: that " +
       "version made `arcaneHit` the single place arcane damage lands " +
       "because a bare `hp -= total` \"is why arcane ward, the shield, " +
       "Arcane Barrier and Spellvoid were ALL dead — there was nowhere " +
       "for a prevention to stand\" (v4.35).",
  run(c){
    const spec = c.card("Waxing Specter", 1, "b3");            /* Ward 3 */
    const armed = () => c.state({}, {board: [{uid: "b3", card: spec, sd: null}],
                                     ward: 2, wardTurn: 2, hp: 20}, {turn: 7});
    const arc  = c.ops(armed(), [["arcane", 3]], "a Runechant");
    const over = c.ops(armed(), [["arcane", 9]], "a Runechant");
    const dir  = c.ops(armed(), [["dmg", 3]], "Boom Grenade");
    const mine = c.ops(c.state({board: [{uid: "b3", card: spec, sd: null}],
                                ward: 2, wardTurn: 2, hp: 20}, {}, {turn: 7}),
                       [["dmgSelf", 3]], "Bloodrot Pox");
    return {
      "three arcane, all of it prevented":        arc.sides[1].hp,
      "…the pool paid what it could":             arc.sides[1].ward,
      "…and the aura paid the rest, with itself": arc.sides[1].board.length,
      "…and a fully prevented hit is NOT a hit":  arc._dmgWay || 0,
      "nine arcane still gets four through":      over.sides[1].hp,
      "Boom Grenade's direct 4 asks it now":      dir.sides[1].hp,
      "…and so does damage a card deals to YOU":  mine.sides[0].hp
    };
  },
  want: {
    "three arcane, all of it prevented": 20,
    "…the pool paid what it could": 0,
    "…and the aura paid the rest, with itself": 0,
    "…and a fully prevented hit is NOT a hit": 0,
    "nine arcane still gets four through": 16,
    "Boom Grenade's direct 4 asks it now": 20,
    "…and so does damage a card deals to YOU": 20
  }
}

,

/* ---- v4.48 — BIG BLUE SKY BLOCKED FOR ITS PRINTED NUMBER ------------ */
{
  name: "Big Blue Sky blocks for its printed def PLUS the blues pitched",
  why: "It prints \"+1{d} for each blue card you've pitched this turn\" and " +
       "`parser.js`'s own comment has RECORDED that clause as deliberately " +
       "unread since v3.24 — while the loose `defBuff` matcher nine hundred " +
       "lines up claimed it anyway, into an op `runOps` only LOGS. So the " +
       "card reported `tier: full`, the feed said \"+1 defense to the wall\", " +
       "and NO NUMBER MOVED on either board: the no-op blind spot with a " +
       "feed line asserting the opposite, which is the sev-2 category the " +
       "player TRUSTS. It carries a COUNT where its siblings carry a gate, " +
       "so `defendValue` multiplies rather than asking `defSelfMet` — which " +
       "answers FALSE for a `when` it does not know (v3.26) and would read " +
       "the whole clause as zero.",
  run(c){
    const S = require("../../engine/sides.js");
    const bbs = c.card("Big Blue Sky", 3, 71);
    const at = zone => c.E.defendValue(Object.assign(S.makeSide(), {pitch: zone}), bbs, {});
    const blue = n => Array.from({length: n}, (_, i) => ({name: "B" + i, uid: 800 + i, pitch: 3}));
    return {
      "printed defence":                     bbs.def,
      "blocks for, nothing pitched":         at([]),
      "…with one blue in the pitch zone":    at(blue(1)),
      "…with two":                           at(blue(2)),
      "…with three":                         at(blue(3)),
      "a red and a yellow count for nothing":
        at([{name: "R", uid: 810, pitch: 1}, {name: "Y", uid: 811, pitch: 2},
            {name: "B", uid: 812, pitch: 3}])
    };
  },
  want: {
    "printed defence": 2,
    "blocks for, nothing pitched": 2,
    "…with one blue in the pitch zone": 3,
    "…with two": 4,
    "…with three": 5,
    "a red and a yellow count for nothing": 3
  }
}


,

/* ---- v4.52 — SILENT STILETTOS, HER LEGS PIECE ---------------------- */
{
  name: "a popped phantasm attack offers her Legs piece, and paying destroys it",
  why: "\"Whenever an attacking ally you control dies or an attack action " +
       "card you control is destroyed by phantasm, you may pay {r}{r}{r}. " +
       "If you do, destroy this and gain 1 action point.\" Both clauses " +
       "read `skip` from the day the card was dealt: the TRIGGER was the " +
       "whole blocker, and handing the same printed line a known trigger " +
       "parses it in full (v3.79's diagnostic, run backwards). Building it " +
       "made a SECOND defect reachable that had been latent the whole time " +
       "— `classifyClause(\"destroy this and gain 1 action point\")` answers " +
       "`[[\"ap\",1]]`, the payload with the printed DESTROY dropped, so a " +
       "trigger built without the split hands its controller an unbounded, " +
       "repeatable free action point off a permanent that never leaves " +
       "(v3.72: when you build a SOURCE, ask what it just exposed). It is " +
       "the PHANTASM half that is live — she decks four of the pool's " +
       "phantasm attack records and wears this piece.",
  run(c){
    const C = require("../../engine/cards.js");
    const atk = Object.assign({}, c.card("Spears of Surreality", 1), {uid: "ph"});
    const ss  = Object.assign({}, c.card("Silent Stilettos", 0), {uid: 41});
    /* a 6-power NON-Illusionist attack action card is what pops it */
    const big = {uid: "w1", name: "Six Power", def: 3, power: 6, pitch: 1,
                 tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"]};

    const play = (withPiece) => {
      let g = c.acting(c.state({name: "You", res: 9, ap: 3, hand: [atk],
                                gear: withPiece ? [ss] : []},
                               {name: "Them", hand: [big]},
                               {actor: 0, turnPlayer: 0, seed: "scene-ss"}));
      let n = c.reduce(g, {t: "play", uid: "ph", from: "hand"}, 0);
      if(n.pending && n.pending.kind === "boost") n = c.reduce(n, {t: "boost", yes: false}, 0);
      n = c.passTo(n, "defend");
      n = c.reduce(n, {t: "defend", uid: "w1"}, 1);
      for(let i = 0; i < 16 && n.phase === "action" && n.step !== "layer"; i++){
        let moved = false;
        for(const seat of [0, 1]){
          const out = c.J.reduce(n, {t: "pass"}, seat);
          if(!out.error){ n = out.state; moved = true; break; }
        }
        if(!moved) break;
      }
      return n;
    };

    const offered = play(true);
    const bare    = play(false);
    const pay = (n, choice) => {
      const a = c.J.reduce(n, {t: "promptChoose", choice}, 0);
      return c.J.reduce(a.state, {t: "promptConfirm"}, 0).state;
    };
    const paid = pay(offered, "pay");
    const kept = pay(offered, "decline");
    const piece = n => ((n.sides[0].gear || []).find(x => x && x.uid === 41) || {});

    return {
      "the attack really was popped":            offered.sides[0].grave.filter(x => x.uid === "ph").length,
      "…and the sheet is offered":               !!offered.prompt && offered.prompt.src,
      "…to the seat that CONTROLLED it":         offered.prompt && offered.prompt.side,
      "…for the printed three":                  offered.prompt && offered.prompt.cost,
      "with no piece worn, nothing is offered":  !bare.prompt,
      "paying spends the three":                 offered.sides[0].res - paid.sides[0].res,
      "…gains the printed action point":         paid.sides[0].ap - offered.sides[0].ap,
      "…and the printed DESTROY lands":          c.H.filed(paid.sides[0], 41),
      "declining costs nothing":                 offered.sides[0].res - kept.sides[0].res,
      "…and keeps the piece":                    !piece(kept).destroyed
    };
  },
  want: {
    "the attack really was popped": 1,
    "…and the sheet is offered": "Silent Stilettos",
    "…to the seat that CONTROLLED it": 0,
    "…for the printed three": 3,
    "with no piece worn, nothing is offered": true,
    "paying spends the three": 3,
    "…gains the printed action point": 1,
    "…and the printed DESTROY lands": true,
    "declining costs nothing": 0,
    "…and keeps the piece": true
  }
},

{
  name: "her conditional Mystic attacks: go again or +1 only after a card was created, or after she transcended",
  why: "P10 — \"If you've created a card this turn, this gets go again\" (Fluid Motion), \"…this gets +1{p}\" " +
       "(Manifest Muscle), \"If you've transcended this turn, this gets go again\" (Second Tenet of Chi: Wind). " +
       "Each is played for real at one action point on a fresh turn, after a card was created, and after a " +
       "transcend — and only its own fact pays. Spears of Surreality's plain go again rides along.",
  run(c){
    const out = {};
    const go = (nm, hist) => c.drive(deskE(c, {hand: [c.card(nm, 1, "x")], hist: hist || {}}), {t: "play", uid: "x", from: "hand"});
    for(const [nm, k] of [["Fluid Motion", "ap"], ["Manifest Muscle", "dmg"], ["Second Tenet of Chi: Wind", "ap"]])
      out[nm + " — " + (k === "ap" ? "action points" : "damage") + ": [fresh, made a card, transcended]"] =
        [go(nm)[k], go(nm, {made: 1})[k], go(nm, {trans: 1})[k]];
    out["Spears of Surreality: action points after"] = go("Spears of Surreality").ap;
    out["Manifest Muscle printed power"] = c.card("Manifest Muscle", 1).power;
    return out;
  },
  want: {"Fluid Motion — action points: [fresh, made a card, transcended]": [0, 1, 0],
         "Manifest Muscle — damage: [fresh, made a card, transcended]": [5, 6, 5],
         "Second Tenet of Chi: Wind — action points: [fresh, made a card, transcended]": [0, 0, 1],
         "Spears of Surreality: action points after": 1,
         "Manifest Muscle printed power": 5}
},

{
  name: "Unmovable is +1 from arsenal",
  why: "P10 — \"If this was played from arsenal, it gets +1{d}.\" The blue (5{d}) is played by the defender in the " +
       "reaction step against an 8-power Dry Powder Shot (Call in the Big Guns +3, face up +2): from arsenal 6 " +
       "stops it to 2, from hand 5 lets 3 through.",
  run(c){
    const go = fromArs => {
      const u = c.card("Unmovable", 3, "um");
      const g = deskE(c, {name: "Azalea", hand: [c.card("Call in the Big Guns", 1, "cb"), c.card("Dry Powder Shot", 1, "ar")], arsenal: null},
                      Object.assign({res: 9}, fromArs ? {arsenal: u} : {hand: [u]}));
      const n = c.drive(g, {t: "play", uid: "cb", from: "hand"}).n;
      return c.drive(n, {t: "play", uid: "ar", from: "arsenal"},
                     {react: m => c.reduce(m, {t: "play", uid: "um", from: fromArs ? "arsenal" : "hand"}, 1)}).dmg;
    };
    return {"printed defense (blue)": c.card("Unmovable", 3).def,
            "from arsenal: damage through": go(true), "from hand": go(false)};
  },
  want: {"printed defense (blue)": 5, "from arsenal: damage through": 2, "from hand": 3}
}

];
