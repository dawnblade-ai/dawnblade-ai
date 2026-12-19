/* ============================================================
   CHAPTER 2 OF THE CR, PART 1 (sections 0 to 7), ASKED OF THE ENGINE (P5e).

   Object properties: what a property is and where it comes from (the
   database record), numeric values against their base, color, cost,
   defense, intellect, life, metatypes and names. Each test drives the
   reader the table asks and names the rules it drives; the engine names
   them at the site that does it. The Oysten death drill is in
   test/allies.test.js. What the pool never asks is in tools/approx.js
   (`color-read-from-pitch`, `property-change-words`,
   `metatypes-and-monikers-outside-the-table`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const G = require("../engine/game.js");
const S = require("../engine/sides.js");
const C = require("../engine/cards.js");
const H = require("./helpers/judged.js");
const X = require("./helpers/extract.js");

const skip = !H.hasDb() && "no cached card database";
const POOL = require("../data/pool.js").filter(c => c && c.name);
const real = POOL.filter(c => !(c.types || []).includes("Token"));
const probe = o => Object.assign({uid: "p", name: "Probe", pitch: 1, cost: 2, power: 3, def: 3,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});

test("a card's properties are its database record: the true text, printed values as base values, no value where none is printed, 0 a value, XX two undefined values added (CR 2.0.1, 2.0.2, 2.0.5, 2.2.1, 2.2.2, 2.2.2a, 2.4.2, 2.5.2, 2.7.2, 2.7.4)", () => {
  const hero = real.find(c => c.types.includes("Hero") && /^\d+$/.test(String(c.health)) && /^\d+$/.test(String(c.intelligence)));
  const h = C.mapDbCard(hero);
  assert.equal(h.n, hero.name, "the name is not the record's");
  assert.equal(h.hp, +hero.health, "the printed life is not the base life");
  assert.equal(h.int, +hero.intelligence, "the printed intellect is not the base intellect");
  assert.equal(h.c, null, "a hero prints no cost but carries one");
  const gear = real.find(c => c.types.includes("Equipment") && c.cost === "");
  assert.equal(C.mapDbCard(gear).c, null, gear.name + " prints no cost but carries one");
  const zero = real.find(c => String(c.cost) === "0");
  assert.equal(C.mapDbCard(zero).c, 0, zero.name + "'s printed 0 is not a cost of 0");
  const atk = real.find(c => /^\d+$/.test(String(c.cost)) && +c.cost > 0 && /^\d+$/.test(String(c.power)) && /^\d+$/.test(String(c.defense)));
  const a = C.mapDbCard(atk);
  assert.deepEqual([a.c, a.pw, a.d, a.p], [+atk.cost, +atk.power, +atk.defense, +atk.pitch], atk.name + "'s printed numbers moved");
  assert.equal(a.tx, require("../engine/cards.js").plainText(atk), "the rules text is not the record's");
  const ice = real.find(c => c.name === "Ice Eternal");
  assert.equal(ice.cost, "XX", "Ice Eternal's printed cost moved");
  assert.equal(C.mapDbCard(ice).cx, 2, "XX is not two undefined values");
});

test("a card's identity is its name and its pitch (CR 2.7.1)", () => {
  const byName = {};
  real.forEach(c => (byName[c.name] = byName[c.name] || new Set()).add(String(c.pitch)));
  const nm = Object.keys(byName).find(n => byName[n].has("1") && byName[n].has("3"));
  const maps = C.buildMaps(real.filter(c => c.name === nm).map(C.mapDbCard));
  const keys = Object.keys(maps.byNP);
  assert.ok(keys.length >= 2, nm + ": two pitches of one name are one card");
  assert.notEqual(maps.byNP[keys[0]], maps.byNP[keys[1]], nm + ": the two pitches share a record");
});

test("color: a red, yellow or blue card is read off its printed pitch (CR 2.1.1, 2.1.2)", () => {
  assert.equal(P.qualMatches({pitch: 3}, probe({pitch: 3})), true, "a blue card is not blue");
  assert.equal(P.qualMatches({pitch: 3}, probe({pitch: 1})), false, "a red card read as blue");
  assert.equal(P.qualMatches({pitch: 1}, probe({pitch: null, tt: "Generic Equipment - Head", ty: ["Generic", "Equipment"]})), false,
    "a card with no color strip read as red");
});

test("cost: a discount is applied while the card is played and never changes its cost; a card that names a cost reads the printed one (CR 2.2.4, 2.2.4a, 2.2.4b)", () => {
  const sd = S.makeSide({id: 0});
  const c = probe({cost: 2, _banCostOff: 1});
  assert.equal(P.effCost(c, sd, {}), 1, "the discount was not applied to the play");
  assert.equal(c.cost, 2, "the discount wrote the cost property");
  assert.equal(P.qualMatches({costLe: 1}, c), false, "'cost 1 or less' read the discounted cost");
  assert.equal(P.qualMatches({costLe: 2}, c), true, "'cost 2 or less' did not read the printed cost");
  assert.equal(P.qualMatches({costLe: 2}, probe({cost: null, tt: "Generic Equipment - Head", ty: ["Generic", "Equipment"]})), false,
    "a card with no cost property satisfied a cost comparison");
});

test("an activated ability carries a cost and a type: its {r} symbols are its cost, and Prism's soul is her own (CR 2.0.1a, 2.2.3, 2.2.5, 2.7.3, 2.7.3b)", {skip}, () => {
  H.db();
  const prism = real.find(c => c.name === "Prism, Advent of Thrones");
  const line = require("../engine/cards.js").plainText(prism).split("\n").find(l => /Prism's soul/.test(l));
  assert.ok(line, "Prism's soul line moved");
  const pw = P.parseHeroPower(line, true);
  assert.equal(pw.cost, 2, "{r}{r} is not a cost of 2");
  assert.equal(pw.kind, "instant", "the ability's type was not read");
  assert.equal(pw.soul, 1, "'Prism's soul' is not read as the hero's soul");
  const one = P.parseHeroPower("Action - {r}: Gain 1{h}.", true);
  assert.deepEqual([one.cost, one.kind], [1, "action"], "{r} is not a cost of 1, or the type was not read");
});

test("defense: the modified value is what a defender contributes, a -1{d} counter leaves the base alone, and no value goes below zero (CR 2.0.3, 2.0.3a, 2.0.3c, 2.0.3d, 2.3.1, 2.3.3)", {skip}, () => {
  H.db();
  const helm = {uid: "h1", name: "Probe Helm", pitch: null, cost: null, power: null, def: 2,
    tt: "Generic Equipment - Head", ty: ["Generic", "Equipment"], tx: "", kw: []};
  let g = H.state({name: "You"}, {name: "Them", gear: [helm]}, {actor: 0, turnPlayer: 0, seed: "cr2a"});
  g = H.runOps(g, [["foeGearDef", -1]], "Probe");
  const p = g.sides[1].gear.find(x => x.uid === "h1");
  assert.equal(p.curDef, 1, "the -1{d} counter did not modify the defense");
  assert.equal(p.def, 2, "the counter changed the base defense");
  assert.equal(J.defValueNow(g, 1, "h1"), 1, "the defense a defender gives is not the modified value");
  g = H.runOps(g, [["foeGearDef", -3]], "Probe");
  assert.equal(g.sides[1].gear.find(x => x.uid === "h1").curDef, 0, "a defense went below zero");
  assert.equal(J.defValueNow(g, 1, "h1"), 0, "a defender gives a negative defense");
});

test("intellect: the end-of-turn draw fills the hand to the modified intellect (CR 2.4.1, 2.4.3)", {skip}, () => {
  H.db();
  const deck = Array.from({length: 8}, (_, i) => probe({uid: "d" + i, name: "Probe " + i}));
  let g = H.state({name: "You", int: 4, hand: [probe({uid: "x"})], deck}, {name: "Them"}, {seed: "cr2a-int"});
  assert.equal(J.drawTo(g, 0).sides[0].hand.length, 4, "the hand did not fill to intellect");
  g = H.runOps({...g, sides: [{...g.sides[0], hand: []}, g.sides[1]]}, [["roll", 6], ["intRoll"]], "Probe");
  const int = g.sides[0].int;
  assert.equal(int, g.lastRoll, "the rolled intellect did not take");
  assert.equal(J.drawTo(g, 0).sides[0].hand.length, int, "the draw read the printed intellect, not the modified one");
});

test("life: an ally with life is a living-card; damage lowers its life total, not its base; a hero gains life past its base, once (CR 2.5.1, 2.5.1a, 2.5.3a, 2.5.3b, 2.5.3d)", {skip}, () => {
  H.db();
  const ally = {uid: "a1", kind: "ally", card: {uid: "a1", name: "Probe Ally", life: 3, power: 2, tt: "Generic Action - Ally", ty: ["Generic", "Action", "Ally"], tx: "", kw: []}};
  const aura = {uid: "u1", kind: "aura", card: {uid: "u1", name: "Probe Aura", tt: "Generic Action - Aura", ty: ["Generic", "Action", "Aura"], tx: "", kw: []}};
  assert.equal(G.isAttackable(ally), true, "an ally with life is not a living-card");
  assert.equal(G.isAttackable(aura), false, "a permanent with no life is a living-card");
  let g = H.state({name: "You", hp: 20}, {name: "Them", board: [ally]}, {seed: "cr2a-life"});
  const hit = G.damageAlly(g, 1, "a1", 1, {});
  const b = (hit.game || hit).sides[1].board.find(x => x.uid === "a1");
  assert.equal(G.allyLife(b), 2, "damage did not lower the life total");
  assert.equal(G.allyBaseLife(b), 3, "damage changed the base life");
  g = H.runOps(g, [["life", 3]], "Probe");
  assert.equal(g.sides[0].hp, 23, "life gained did not raise the total past the base");
  g = H.runOps(g, [["res", 1]], "Probe");
  assert.equal(g.sides[0].hp, 23, "life gained was applied again");
});

test("'with <word> in its name' matches a whole word, in any case (CR 2.7.5)", () => {
  assert.equal(P.qualMatches({named: "shark"}, probe({name: "Cutty Shark, Quick Clip"})), true, "a whole word did not match");
  assert.equal(P.qualMatches({named: "shark"}, probe({name: "CUTTY SHARK"})), true, "the match is case-sensitive");
  assert.equal(P.qualMatches({named: "shark"}, probe({name: "Sharkbite"})), false, "part of a word matched");
});

test("a Specialization card sits only in the deck of the hero whose moniker it names (CR 2.6.6, 2.7.3)", {skip}, () => {
  const W = X.loadData();
  let seen = 0;
  for(const h of W.HEROES){
    const d = G.parseDeck(W.DECKS[h.k]);
    const moniker = d.hero.name.split(",")[0].trim().split(/\s+/);
    for(const e of [...d.deck, ...d.gear]){
      const c = real.find(x => x.name === e.name);
      const m = c && require("../engine/cards.js").plainText(c).match(/(?:^|\n)(?:Legendary )?([A-Z][a-z]+) Specialization/);
      if(!m) continue;
      seen++;
      assert.ok(moniker.includes(m[1]), h.k + ": " + c.name + " names " + m[1] + ", not " + d.hero.name);
    }
  }
  assert.ok(seen > 0, "no deck holds a Specialization card");
});
