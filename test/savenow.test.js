/* test/savenow.test.js — NOBODY DIES WITH THE SAVE STILL IN HAND, AND A HIT ALREADY IN FLIGHT COUNTS (J424, J425, Gemini, v9.69; engine/sparring.js `lastIron`, `laSave`, `laNow`).
   Measured before it: 12 of 100 deaths on the foe's turn had a legal move that lived, most of them armour worn to 0 that its own text still made worth 1 or 2. */
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tools/selfplay.js"), J = T.J, SP = require("../engine/sparring.js"), GM = require("../engine/game.js"), H = require("./helpers/judged.js");
const LA = SP.LA, O = {search: true};

/* play on under the rules until `ok` */
function road(n, ok, act){
  for(let i = 0; i < 900 && !n.over; i++){ if(ok(n)) return n; let mv = false;
    for(const q of [0, 1]){ const x = (act || SP.actBase)(n, q); if(!x) continue; const r = J.reduce(n, x, q); if(r.error) continue; n = r.state; mv = true; break; } if(!mv) break; }
  return null;
}
const lives = (g, a, seat) => { const o = J.reduce(g, a, seat); assert.ok(!o.error, o.error); const e = road(o.state, n => n.turn !== g.turn); return !!e; };
const side = (g, seat, f) => Object.assign({}, g, {sides: g.sides.map((s, i) => i === seat ? Object.assign({}, s, f(s)) : s)});

/* Dorinthea's weapon swings at a seat in Blade Beckoner armour; its hand is empty and every piece is worn to 0 */
const swung = road(T.match("dorinthea", "azalea", "save-1", 0), n => n.step === "defend" && n.turnPlayer === 0 && n.pend && n.pend.from === "weapon" && J.waitingOn(n) === 1 && !n.prompt && !n.sides[1].blockH.length && !n.sides[1].blockG.length);
const worn = hp => side(swung, 1, s => ({hp, hand: [], arsenal: null, gear: s.gear.map(x => x.def > 0 ? Object.assign({}, x, {curDef: 0}) : x)}));

test("armour worn to 0 that still stops 1 of a weapon's hit goes up when the hit would kill", () => {
  assert.ok(swung, "a weapon attack is reached");
  const hit = J.linkNow(swung).power, g = side(worn(hit), 0, () => ({hand: [], arsenal: null}));
  const piece = g.sides[1].gear.find(x => x.def > 0); assert.ok(piece && GM.gearDef(piece) === 0, "the piece is worn");
  const a = SP.actBase(g, 1);
  assert.equal(a && a.t, "defend"); assert.ok(g.sides[1].gear.some(x => x.uid === a.uid));
  const o = J.reduce(g, a, 1).state; assert.ok(J.linkNow(o).n < hit, "it stops part of the hit");
});
test("a hit that does not kill leaves the worn armour alone", () => {
  const g = worn(J.linkNow(swung).power + 9), a = SP.actBase(g, 1);
  assert.notEqual(a && a.t, "defend");
});
test("a piece that adds nothing is not thrown in", () => {
  const plain = side(worn(1), 1, s => ({gear: s.gear.map(x => Object.assign({}, x, {name: "Plain " + x.uid, dbName: "Plain " + x.uid, tx: "", kw: []}))}));
  const a = SP.actBase(plain, 1); assert.notEqual(a && a.t, "defend");
});

test("Sharp plays the card that keeps it alive where the rules pass; Steady is as it was; a life in no danger is not asked", () => {
    const card = Object.assign({}, H.card("Arcane Polarity", 1), {uid: 9001}), play = {t: "play", uid: 9001, from: "hand"};
  /* the defender down to exactly the leak, that one card in hand, and a foe with nothing left to follow with */
  const set = n => side(side(n, 0, () => ({hand: [], arsenal: null, res: 0, ap: 0, gear: [], board: []})), 1, d => ({hp: J.linkNow(n).n, hand: d.hand.filter(c => d.blockH.includes(c.uid)).concat([card]), arsenal: null}));
  const at = road(T.match("bravo", "viseraibw", "save-2", 0), n => n.step === "reaction" && n.turnPlayer === 0 && J.waitingOn(n) === 1 && !n.prompt && !n.pending && !(n.stack || []).length
    && n.pend.from !== "weapon" && J.linkNow(n).n > 0 && !J.legal(set(n), play, 1) && lives(set(n), play, 1));
  assert.ok(at, "a hit the card outlives is reached");
  const g = set(at), leak = g.sides[1].hp;
  const e = SP.explain(g, 1, O); assert.equal(e.key, "saveNow"); assert.equal(e.action.uid, 9001);
  assert.ok(lives(g, e.action, 1)); assert.deepEqual(SP.act(g, 1, O), e.action, "the same answer twice");
  const w = LA.save; LA.save = 0; try { assert.equal(SP.act(g, 1, O).t, "pass", "as it was"); } finally { LA.save = w; }
  assert.equal(SP.act(g, 1).t, "pass", "Steady");
  const n = LA.stats.save || 0; SP.act(side(g, 1, () => ({hp: leak + 9})), 1, O); assert.equal(LA.stats.save || 0, n, "no danger, no question");
});

test("a pump that ends the game goes when the hit in flight is counted: Dorinthea's Puncture at 6 life (J425)", () => {
  const n = road(T.match("iyslander", "dorinthea", "v964-t4-035", 1), g => { const e = g.turnPlayer === 1 && g.step === "reaction" && g.sides[0].hp > LA.nowHp ? SP.explain(g, 1, O) : null; return e && e.key === "winNow"; }, (g, s) => SP.act(g, s, O));
  assert.ok(n, "the moment is reached");
  const a = SP.act(n, 1, O); LA.nowLink = 0; let old; try { old = SP.act(n, 1, O); } finally { LA.nowLink = 1; }
  assert.equal(old.t, "pass"); assert.equal(a.t, "play");
  const e = road(J.reduce(n, a, 1).state, () => false); assert.ok(e === null);
  let x = J.reduce(n, a, 1).state; for(let i = 0; i < 80 && !x.over && x.turn === n.turn; i++) for(const q of [0, 1]){ const m = SP.actBase(x, q), r = m && J.reduce(x, m, q); if(r && !r.error){ x = r.state; break; } }
  assert.equal(x.over && x.over.winner, 1);
});

test("a blocker that stands is never taken back as a save: these games end", () => {
  for(const [a, b, seed] of [["fai", "arakni", "S0-7-9"], ["boltyn", "dorinthea", "S0-11-6"]]){
    const r = T.play(T.match(a, b, seed, seed === "S0-7-9" ? 0 : 1), 900, {act: (g, s) => { const x = SP.act(g, s, O), d = g.sides[s];
      if(x && x.t === "defend") assert.ok(!d.blockG.includes(x.uid) && !d.blockH.includes(x.uid), "taken back"); return x; }});
    assert.equal(r.verdict, "OVER"); assert.equal(r.errs.length, 0);
  }
});

/* ---- v9.72 (J476 to J482, Gemini) ---- */
const V = require("../engine/view.js");
test("the foe's declared blockers stay up in every deal Sharp imagines, and only the hidden cards move (J479)", () => {
  const seen = n => n.step === "reaction" && n.turnPlayer === 0 && n.pend && !n.prompt && n.sides[1].blockH.length > 0 && n.sides[1].hand.length > n.sides[1].blockH.length;
  const g = road(T.match("bravo", "viserai", "wall-1", 0), seen); assert.ok(g, "a wall of hand cards is reached");
  const at = r => g.sides[1].blockH.map(u => { const i = r.sides[1].hand.findIndex(c => c.uid === u); return i < 0 ? "gone" : i + ":" + r.sides[1].hand[i].name; });
  let gone = 0; const hidden = new Set();
  for(let k = 0; k < 6; k++){ const r = SP.laMask(g, 0, k);
    assert.deepEqual(at(r), at(g), "the wall, slot for slot"); assert.equal(J.linkNow(r).n, J.linkNow(g).n, "and what it stops");
    assert.equal(r.sides[1].hand.length, g.sides[1].hand.length); assert.equal(new Set(r.sides[1].hand.concat(r.sides[1].deck).map(c => c.uid)).size, g.sides[1].hand.length + g.sides[1].deck.length, "no card twice");
    hidden.add(r.sides[1].hand.filter(c => !g.sides[1].blockH.includes(c.uid)).map(c => c.uid).join());
    if(at(V.determinize(V.view(g, 0), k, null, true)).includes("gone")) gone++; }
  assert.ok(hidden.size > 1, "the hidden cards are still guessed"); assert.ok(gone > 0, "the old deal lost the wall: the drill can fail");
});
test("worn armour stops at the piece that keeps the seat alive (J476)", () => {
  const hit = J.linkNow(swung).power; let n = side(worn(hit), 0, () => ({hand: [], arsenal: null})), up = 0;
  const helm = n.sides[1].gear.find(x => /^Blade Beckoner/.test(x.name)); assert.ok(helm, "the armour that is worth 1 against a weapon");
  n = side(n, 1, d => ({gear: d.gear.concat([1, 2].map(i => Object.assign({}, helm, {uid: "spare" + i})))}));   /* two more worn pieces like it */
  for(let i = 0; i < 5; i++){ const a = SP.actBase(n, 1); if(!a || a.t !== "defend") break; n = J.reduce(n, a, 1).state; up++; }
  assert.equal(up, 1, "one piece, not every piece"); assert.ok(J.linkNow(n).n < hit);
});
test("a save is looked for past the first deal: Arakni's block, Gravy's Wave (J480, J481)", () => {
  for(const [a, b, seed, from] of [["arakni", "arakni", "v969-b-027-arakni-arakni", 22], ["arakni", "gravy", "v969-b-031-arakni-gravy", 10]]){
    let old, now; const was = f => { LA.seen = LA.saveMore = 0; try { return f(); } finally { LA.seen = LA.saveMore = 1; } };
    const n = road(T.match(a, b, seed, 1), g => { if(g.turn < from || g.turnPlayer !== 0 || J.waitingOn(g) !== 1 || !g.pend) return false;
      old = was(() => SP.act(g, 1, O)); now = SP.explain(g, 1, O); return old && old.t === "pass" && now.key === "saveNow"; }, (g, s) => was(() => SP.act(g, s, O)));
    assert.ok(n, seed + ": the moment is reached");
    const end = x => road(J.reduce(n, x, 1).state, g => g.turn !== n.turn, (g, s) => SP.act(g, s, O));
    assert.ok(!end(old), "the pass dies"); assert.ok(end(now.action), "the save lives");
  }
});
