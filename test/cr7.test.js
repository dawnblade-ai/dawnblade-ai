/* ============================================================
   CHAPTER 7 OF THE CR, COMBAT, ASKED OF THE ENGINE (P4b, v8.09).

   The census (tools/cr-census.js) listed thirty-seven chapter-7 rules nothing
   cited: most of them definitions the table obeyed without naming. Each test
   here drives a real chain at the table and names the rules it drives; the
   engine names them at the site that does it. One was a bug: an attack whose
   ally target was gone before the damage still recorded a hit (CR 7.5.2b).
   What the engine does NOT do is in tools/approx.js, with a probe in
   test/approx.test.js.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const instant = u => ({uid: u, name: "Probe Instant " + u, pitch: 1, cost: 0, def: null,
  tt: "Generic Instant", ty: ["Generic", "Instant"], tx: "Draw a card.", kw: []});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
/* pass until `until(n)` or the chain closes; returns the states seen */
function walk(n, until){
  const seen = [];
  for(let i = 0; i < 24 && !until(n); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); seen.push(n); continue; }
    if(n.priority == null) break;
    n = step(n, {t: "pass"}, n.priority); seen.push(n);
  }
  return {n, seen};
}
function table(you, them, seed){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 9, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr7"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}

test("the combat chain is a zone: closed at the start, the attack is link N+1 on it and in no side zone, empty once closed (CR 7.0.2, 7.0.3, 7.0.3a, 7.0.3b, 7.0.3f, 7.0.4, 7.2.1, 7.2.2a)", {skip}, () => {
  let n = table({ap: 2, hand: [vanilla("a1"), vanilla("a2")]}, {hand: []});
  assert.equal(!!n.chainOpen, false, "the chain is not closed before the first attack");
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  assert.equal(n.step, "attack");
  assert.equal(n.chainOpen, true, "the attack did not open the chain");
  assert.equal(n.pend.card.uid, "a1", "the attack-card is not the active-attack");
  assert.deepEqual(n.chainCards.map(x => x.card.uid), ["a1"], "the attack-card is not on the combat chain");
  for(const z of ["hand", "grave", "banish", "arsenal"])
    assert.ok(!(n.sides[0][z] || []).concat([]).some(c => c && c.uid === "a1"), "the attack on the chain is also in " + z);
  assert.equal(n.featured.chip, "LINK 1", "the first attack is not chain link 1");
  /* the link stays the active chain link through every step to its resolution */
  let r = walk(n, s => s.step === "resolution");
  assert.ok(r.seen.every(s => s.pend && s.pend.card.uid === "a1"), "the active chain link changed before it resolved");
  n = r.n;
  assert.equal(n.chain.length, 1, "the resolved link is not on the chain");
  n = step(n, {t: "play", uid: "a2", from: "hand"}, 0);
  assert.equal(n.featured.chip, "LINK 2", "the second attack is not chain link N+1");
  assert.deepEqual(n.chainCards.map(x => x.card.uid), ["a1", "a2"], "both attack-cards are not on the chain");
  n = walk(n, s => !s.chainOpen).n;
  assert.equal(n.chainOpen, false);
  assert.deepEqual([n.chain.length, n.chainCards.length], [0, 0], "the closed chain is not empty");
  assert.deepEqual(n.sides[0].grave.map(c => c.uid).sort(), ["a1", "a2"], "the attack-cards did not leave the chain for the graveyard");
});

test("the steps in order and who holds priority: attack, defend, reaction, damage, resolution, close (CR 7.2.5, 7.4.1, 7.5.1, 7.5.3, 7.6.1, 7.7.2a)", {skip}, () => {
  let n = table({hand: [vanilla("a1", {power: 6})]}, {hand: [vanilla("w1")]});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  const trail = [[n.step, n.priority]];
  for(let i = 0; i < 20 && n.chainOpen; i++){
    if(n.step === "defend" && !n.sides[1].blockH.length) n = step(n, {t: "defend", uid: "w1"}, 1);
    n = step(n, {t: "pass"}, n.priority);
    const last = trail[trail.length - 1], now = [n.chainOpen ? n.step : "closed", n.priority];
    if(now[0] !== last[0]) trail.push(now);
  }
  assert.deepEqual(trail, [["attack", 0], ["defend", 0], ["reaction", 0], ["damage", 0], ["resolution", 0], ["closed", 0]],
    "the steps, each opened with the turn-player holding priority, then the action phase");
  assert.equal(n.step, "layer");
  assert.equal(n.phase, "action", "the action phase does not continue after the close");
});

test("the damage: the power over the wall, a hit whose source is the attack; the defending card defends until it leaves the chain (CR 7.5.2, 7.5.2a, 7.0.5, 7.0.5a)", {skip}, () => {
  let n = table({hand: [vanilla("a1", {power: 6})]}, {hand: [vanilla("w1"), vanilla("w2")]});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  n = walk(n, s => s.step === "defend").n;
  n = step(n, {t: "defend", uid: "w1"}, 1);
  n = walk(n, s => s.step === "damage").n;
  assert.equal(n.sides[1].hp, 20 - (6 - 3), "the damage is not the power over the wall");
  assert.deepEqual([n.chain[0].n, n.chain[0].dmg, n.chain[0].out], ["Probe a1", 3, "hit"], "the hit is not the attack's");
  assert.deepEqual(n.sides[1].grave.map(c => c.uid), ["w1"], "the defending card did not leave the chain for the graveyard");
  assert.deepEqual(n.sides[1].hand.map(c => c.uid), ["w2"]);
});

test("an attack-proxy: a weapon swing puts the attack on the chain and its source stays equipped (CR 7.2.2b, 8.3.1a, 8.3.1b)", {skip}, () => {
  const blade = {...H.card("Dawnblade"), uid: "wpn"};
  let n = table({gear: [blade]}, {hand: []});
  n = step(n, {t: "activate", uid: "wpn"}, 0);
  assert.equal(n.step, "attack");
  assert.equal(n.pend.card.uid, "wpn", "the proxy is not the active-attack");
  assert.deepEqual(n.chainCards, [], "the attack-source left its zone for the chain");
  n = walk(n, s => !s.chainOpen).n;
  assert.ok(n.sides[0].gear.some(c => c.uid === "wpn"), "the weapon is not equipped after the chain closed");
  assert.equal(n.sides[1].hp, 20 - blade.power);
});

test("the Layer Step: an attack waits on the stack while a seat can answer, then the Attack Step begins (CR 7.1.1, 7.1.3)", {skip}, () => {
  let n = table({hand: [vanilla("a1", {power: 6})]}, {res: 3, hand: [instant("i1")], deck: [vanilla("d1"), vanilla("d2")]});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  assert.deepEqual([n.step, n.stack.length, n.chainCards.length], ["layer", 1, 0], "the attack did not wait as a layer");
  n = step(n, {t: "pass"}, 0);
  assert.equal(n.priority, 1, "the other seat never got priority over the waiting attack");
  n = step(n, {t: "pass"}, 1);
  assert.deepEqual([n.step, n.stack.length, n.pend.card.uid], ["attack", 0, "a1"], "the empty stack did not begin the Attack Step");
});

test("an attack-target that ceased to exist takes no damage and is no hit (CR 7.5.2b)", {skip}, () => {
  /* the attack is aimed at an ally that is gone by the damage step: killed by a reaction, sacrificed. Sabotage: delete
     the CR 7.5.2b guard in `strike` — the link records a 5-damage hit. */
  const a1 = vanilla("a1", {power: 5});
  let n = table({}, {hand: []});
  n = {...n, step: "reaction", chainOpen: true, priority: 0, chainCards: [{by: 0, card: a1, from: "hand"}],
       pend: {card: a1, name: a1.name, total: 5, by: 0, from: "hand", ops: [], onHit: [],
              target: {kind: "ally", side: 1, uid: "gone"}}};
  n = walk(n, s => s.step === "damage").n;
  assert.equal(n.sides[1].hp, 20, "the hero took the damage aimed at the ally");
  assert.equal(n.chain[0].dmg, 0, "damage was dealt to an attack-target that is gone");
  assert.notEqual(n.chain[0].out, "hit", "the link recorded a hit on nothing");
});

test("no legal attack-target left: the attack is cleared and the chain closes (CR 7.7.2b, 7.7.2d)", {skip}, () => {
  const C = require("../engine/cards.js");
  const ST = C.buildMaps(require("../data/staged.js").filter(c => c && c.name).map(C.mapDbCard));
  const mirage = {...C.resolveEntry(ST, {name: "Passing Mirage", p: 3, code: null, q: 1}), uid: "pm"};
  let n = table({hand: [{...H.card("Spellblade Assault", 1), uid: "sa"}]},
                {hand: [], board: [{card: mirage, kind: "aura", spent: false, uid: "pm"}]});
  n = step(n, {t: "play", uid: "sa", target: "pm"}, 0);
  assert.equal(!!n.chainOpen, false, "the chain did not close");
  assert.deepEqual([n.step, n.phase, n.priority], ["layer", "action", 0], "the action phase does not continue");
  assert.deepEqual(n.sides[0].grave.map(c => c.uid), ["sa"], "the cleared attack is not filed");
  assert.equal(n.sides[1].hp, 20, "a cleared attack dealt damage");
  assert.equal(n.sides[0].ap, 0, "the cleared attack's action point came back");
});

test("the close step empties the stack, the link and the chain (CR 7.7.3)", {skip}, () => {
  let n = table({}, {hand: []});
  n = {...n, step: "close", chainOpen: true, pend: {card: vanilla("a1"), total: 3, by: 0, from: "hand"},
       stack: [{k: "probe", label: "a layer left on the stack"}], chainCards: [{by: 0, card: vanilla("a1"), from: "hand"}]};
  const c = J.closeChain(n);
  assert.deepEqual([c.stack.length, c.pend, c.chainCards.length], [0, null, 0], "the close step left the chain's layers or link");
  assert.deepEqual(c.sides[0].grave.map(x => x.uid), ["a1"], "the chain's card was not filed");
});
