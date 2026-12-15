/* Pure game-helper drills: equipment block wear (Blade Break, Battleworn,
   Temper, Guardwell), gear slotting, deck-line parsing, shuffle sanity. */
const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine/game");

test("gearDef — printed, worn, destroyed", () => {
  assert.equal(G.gearDef({def:2}), 2);
  assert.equal(G.gearDef({def:2, curDef:1}), 1);
  assert.equal(G.gearDef({def:2, curDef:0}), 0);
  assert.equal(G.gearDef({def:2, destroyed:true}), 0);
});

test("gearBlockApply — Blade Break destroys after one block (CR 8.3.3)", () => {
  const n = G.gearBlockApply({name:"bb", def:3, kw:["Blade Break"]});
  assert.equal(n.destroyed, true);
});

test("gearBlockApply — Battleworn loses 1 per block, survives at 0 (CR 8.3.2)", () => {
  let n = G.gearBlockApply({name:"bw", def:2, kw:["Battleworn"]});
  assert.equal(n.curDef, 1);
  assert.ok(!n.destroyed);
  n = G.gearBlockApply(n);
  assert.equal(n.curDef, 0);
  assert.ok(!n.destroyed);
});

/* CR 8.3.10 (verbatim): "Temper is a triggered-static ability that means \"When the combat chain closes, if this
   defended, put a -1 {d} counter on it, then destroy it if it has zero {d}.\"" — so a live +1{d} still on the piece
   when the chain closes (Unity's "until end of turn", a Seismic Surge beside Basalt Boots) holds it up (v8.16, P7b;
   the table route is tools/scenes/dorinthea.js's Unity scene). */
test("gearBlockApply — CR 8.3.10: a tempered piece held up by a live +1{d} wears but stays", () => {
  const held = G.gearBlockApply({name:"tp", def:1, kw:["Temper"]}, 1);
  assert.equal(held.curDef, 0);
  assert.ok(!held.destroyed, "worn to 0, but at 1 while the bonus holds");
  assert.ok(G.gearBlockApply({name:"tp", def:1, kw:["Temper"]}, 0).destroyed, "with nothing holding it, it goes");
  assert.ok(G.gearBlockApply({name:"tp", def:1, kw:["Temper"]}).destroyed, "absent means nothing holds it");
});

test("gearBlockApply — Temper loses 1 per block, shatters at 0", () => {
  let n = G.gearBlockApply({name:"tp", def:2, kw:["Temper"]});
  assert.equal(n.curDef, 1);
  assert.ok(!n.destroyed);
  n = G.gearBlockApply(n);
  assert.equal(n.curDef, 0);
  assert.equal(n.destroyed, true);
});

test("gearBlockApply — Guardwell drops to 0 (chain close), stays in play (CR 8.3.34)", () => {
  const n = G.gearBlockApply({name:"gw", def:3, kw:["Guardwell"]});
  assert.equal(n.curDef, 0);
  assert.ok(!n.destroyed);
});

test("gearBlockApply — plain equipment is untouched", () => {
  const n = G.gearBlockApply({name:"plain", def:1, kw:[]});
  assert.equal(G.gearDef(n), 1);
  assert.ok(!n.destroyed);
});

test("slotOf — hand vs armor zones from type text", () => {
  assert.equal(G.slotOf({tt:"Weapon - Sword 2H"}).z, "2h");
  assert.equal(G.slotOf({tt:"Weapon - Pistol 1H"}).z, "1h");
  assert.equal(G.slotOf({tt:"Weapon - Off-Hand"}).z, "off");
  assert.equal(G.slotOf({tt:"Equipment - Quiver"}).z, "qvr");
  assert.equal(G.slotOf({tt:"Equipment - Head"}).z, "head");
  assert.equal(G.slotOf({tt:"Equipment - Chest"}).z, "chest");
  assert.equal(G.slotOf({tt:"Equipment - Arms"}).z, "arms");
  assert.equal(G.slotOf({tt:"Equipment - Legs"}).z, "legs");
  assert.equal(G.slotOf({tt:""}).z, "misc");
});

test("parseDeck — hero, gear, and quantities from the pipe format", () => {
  const d = G.parseDeck("H|Kayo|0|SKA001\nG|Knucklehead|0|\n2|Bare Fangs|1|\n1|Test of Might|0|");
  assert.equal(d.hero.name, "Kayo");
  assert.equal(d.hero.code, "SKA001");
  assert.equal(d.gear.length, 1);
  assert.deepEqual(d.deck.map(e=>e.q), [2,1]);
  assert.equal(d.deck[0].p, 1);
  assert.equal(d.deck[0].code, null);
});

/* G.shuffle was DELETED in v2.26 — the unseeded one was a replay/lockstep
   trap sitting under a shorter name than the seeded one. Its behavioural
   drills moved to test/rng.test.js ("a shuffle actually permutes and loses
   nothing", "nothing mutates its input"). This drill stays as the guard
   that it does not come back. */
test("engine/game.js exports no unseeded shuffle", () => {
  assert.equal(G.shuffle, undefined,
    "an unseeded shuffle beside DawnRNG.shuffle silently breaks replay — use rngShuffle(rng, arr)");
});
