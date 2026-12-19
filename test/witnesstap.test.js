/* ============================================================
   THE WITNESS HEARS WHAT `runOps` NEVER RUNS (R9, P12's leftover tap)

   Two printed effects land outside `runOps`, so the witness's tap never heard them and WITNESS.md read their clauses
   NEVER FIRED however often self-play cast them:
   1. an ATTACK REACTION's "+N{p}" — `attackRx` pushes a reaction layer carrying the pump (judge.js moves it onto the
      link when the layer resolves), so it is heard there as the op its clause parses to, `["self", N]`;
   2. a FACE-UP ARSENAL rider ("when this is put face-up into your arsenal, it gets go again / +N{p} this turn") — a
      stamp on the card (`_arsGA`, `_arsPow`) in `faceUpArsenal`, heard around the one write that lands it.
   The oracle (tools/oracle.js) reads both without a false contradiction: `ga` accepts the arsenal stamp, `self` is
   counted, not checked (Look Tuff's "self" rides through `runOps` with no branch of its own).
   Sabotaged once each: the `attackRx` tap line removed fails drill 1; the arsenal tap removed fails drill 3; the
   oracle's arsenal clause removed fails drill 3 with "ga: no go-again grant recorded".
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const E = require("../engine/effects.js");
const O = require("../tools/oracle.js");

/* the tap goes in before judge.js builds its (memoized) effects context: this file runs in its own process */
let heard = [], orc = O.make();
const _make = E.makeEffects;
E.makeEffects = ctx => _make({...ctx, tap: (src, op, phase, g) => {
  if(phase === "pre") heard.push([src, op[0], op[1]]);
  orc.tap(src, op, phase, g);
}});
const reset = () => { heard = []; orc = O.make(); };

const B = require("../engine/build.js");
const G = require("../engine/game.js");
const RNG = require("../engine/rng.js");
const H = require("./helpers/judged.js");
const J = H.J;
const {loadData} = require("./helpers/extract.js");
const skip = !H.hasDb() && "no cached card database";

const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
/* the attacker (seat 0) at its own reaction step, holding priority, the link at `total` (test/pumpshort.test.js's board) */
function rx(total, atkHand){
  const g = H.state({name: "Atk", res: 3, ap: 0, hand: atkHand, deck: [wall("a1", 1)]},
    {name: "Def", hp: 20, hand: [wall("b1", 1)], deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  const sides = g.sides.slice(); sides[1] = Object.assign({}, sides[1], {blockH: ["b1"]});
  return Object.assign({}, g, {sides, phase: "action", step: "reaction", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Haymaker", by: 0, total, card: {uid: "atk", name: "Haymaker", power: total, tt: "Generic Action - Attack",
      ty: ["Generic", "Action", "Attack"], kw: [], tx: ""}, target: {kind: "hero", side: 1, uid: null}}});
}

test("WITNESS TAP: a played attack reaction's pump is heard as its clause's op, from its card", {skip}, () => {
  H.db(); reset();
  const nip = Object.assign({}, H.card("Nip at the Heels", 1), {uid: "p1"});
  const r = J.reduce(rx(3, [nip]), {t: "play", uid: "p1", from: "hand"}, 0);
  assert.ok(r.ok !== false && !r.why, "the reaction is legal: " + (r.why || ""));
  const layer = (r.state.stack || []).find(x => x.k === "rx");
  assert.equal(layer && layer.pump, 1, "the control: the +1 layer is on the stack");
  assert.deepEqual(heard.filter(h => h[1] === "self"), [["Nip at the Heels", "self", 1]]);
  assert.deepEqual(orc.found, [], orc.found.map(f => f.why).join("; "));
});

test("WITNESS TAP: a reaction refused (no legal target) is heard as nothing", {skip}, () => {
  H.db(); reset();
  /* base 4 is not "3 or less base {p}" — the reaction has no target, so no pump may be credited */
  const nip = Object.assign({}, H.card("Nip at the Heels", 1), {uid: "p1"});
  const g = rx(4, [nip]);
  const r = J.reduce(g, {t: "play", uid: "p1", from: "hand"}, 0);
  assert.ok(!(r.state.stack || []).some(x => x.k === "rx" && x.pump), "the control: no pump layer");
  assert.deepEqual(heard.filter(h => h[1] === "self"), []);
});

let _b = null;
function build(){
  if(_b) return _b;
  const W = loadData(), h = W.HEROES.find(x => x.k === "azalea");
  return (_b = B.buildSide(h, G.parseDeck(W.DECKS.azalea), H.db(), {}, RNG.make("witnesstap"), {n: 0}).b);
}
/* Azalea's ability cycles the arsenal and puts the deck's top card face up (test/arscycle.test.js's board) */
function faceUp(topName){
  const b = build();
  const g = H.state({arsenal: Object.assign({}, H.card("Take Aim", 1), {uid: 900}),
    deck: [Object.assign({}, H.card(topName, 1), {uid: 901}), Object.assign({}, H.card("Nimblism", 1), {uid: 902})],
    res: 9, ap: 1, hand: []}, {}, {actor: 0, turnPlayer: 0, turn: 3, builds: [b, {}]});
  return H.execute(g, b.HPOW, "hero", -1, {});
}

test("WITNESS TAP: a face-up arsenal rider is heard — go again (Swift Shot) and +2 (Dry Powder Shot)", {skip}, () => {
  reset();
  const n = faceUp("Swift Shot");
  assert.equal(n.sides[0].arsenal._arsGA, true, "the control: the stamp landed");
  assert.deepEqual(heard.filter(h => h[0] === "Swift Shot"), [["Swift Shot", "ga", undefined]]);
  assert.equal(orc.checked.ga, 1, "the oracle checked it");
  assert.deepEqual(orc.found, [], orc.found.map(f => f.why).join("; "));
  reset();
  const m = faceUp("Dry Powder Shot");
  assert.equal(m.sides[0].arsenal._arsPow, 2);
  assert.deepEqual(heard.filter(h => h[0] === "Dry Powder Shot"), [["Dry Powder Shot", "self", 2]]);
  assert.deepEqual(orc.found, []);
});

test("WITNESS TAP: the oracle still catches a go again that landed nowhere", () => {
  reset();
  const a = {_gaGrant: false, actor: 0, sides: [{arsenal: {name: "X", _arsGA: false}}, {}]};
  orc.tap("X", ["ga"], "pre", a);
  orc.tap("X", ["ga"], "post", a);
  assert.equal(orc.found.length, 1);
  assert.match(orc.found[0].why, /no go-again grant/);
});
