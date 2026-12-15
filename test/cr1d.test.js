/* ============================================================
   CHAPTER 1 OF THE CR, PART 2c (sections 12 to 15), ASKED OF THE ENGINE (P5d3).

   Numbers (section 12), assets (13), costs (14) and counters (15): the
   symbols the parser reads, the four assets and when an action point may be
   gained, a payment that is short, exact or past its need, a cost of 0, and
   how long a declared X lives. Each test drives the table and names the
   rules it drives; the engine names them at the site that does it. Others
   are drilled where their card already is (iceeternal, lyath, walkinmyshoes,
   arakni, chi, cosmo, carrion). What the pool never asks is in
   tools/approx.js (`values-the-pool-never-names`, `costs-the-pool-never-mixes`,
   `counters-never-diametric`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const drawAct = (u, o) => vanilla(u, Object.assign({power: null, def: null, tt: "Generic Action", ty: ["Generic", "Action"], tx: "Draw a card."}, o || {}));
const drawInstant = u => ({uid: u, name: "Probe Instant " + u, pitch: 1, cost: 0, def: null,
  tt: "Generic Instant", ty: ["Generic", "Instant"], tx: "Draw a card.", kw: []});
const holds = {res: 3, hand: [drawInstant("i1")]};   /* the other seat could answer, so a played card waits on the stack */
const synth = tx => ({uid: "s", name: "Symbol probe " + tx, pitch: 1, cost: 0, power: 3, def: 3,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx, kw: []});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function table(you, them, seed){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 0, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr1d"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}

test("the symbols are read as the values they represent (CR 1.12.4, 1.12.4a, 1.12.4b, 1.12.4c, 1.12.4d, 1.12.4e, 1.12.4f, 1.12.4g, 1.12.4h)", {skip}, () => {
  H.db();
  assert.equal(P.fxParse(synth("This gets +2{p}.")).self, 2, "{p} is not read as power");
  assert.deepEqual(P.fxParse(synth("Target defending card gets +2{d}.")).ops, [["defBuff", 2]], "{d} is not read as defense");
  assert.deepEqual(P.fxParse(synth("Gain 2{h}.")).ops, [["life", 2]], "{h} is not read as life");
  assert.deepEqual(P.fxParse(synth("Gain 2{r}.")).ops, [["res", 2]], "{r} is not read as a resource");
  assert.ok(P.fxParse(H.card("Knucklehead", 0) || H.card("Knucklehead", 1)).ops.some(o => o[0] === "intRoll"), "{i} is not read as intellect");
  assert.ok(P.tapsToActivate("Instant - {t}: Gain 1{h}."), "{t} is not read as the tap effect");
  assert.deepEqual(P.fxParse(H.card("Jack Be Quick", 1) || H.card("Jack Be Quick", 2) || H.card("Jack Be Quick", 3)).onHitHero,
    [["stealAlly", 1]], "{u} an ally, then steal it, is not read");
  assert.equal(P.ctrLabel("pow"), "+1{p}", "a +1{p} counter is not the power counter");
});

test("assets: an action point, a resource and life are gained by their effects; an action point only in its player's action phase (CR 1.13.1, 1.13.2, 1.13.2a, 1.13.2b, 1.13.3, 1.13.3a, 1.13.4, 1.13.4a, 8.5.7, 8.5.7b)", {skip}, () => {
  const g = table({ap: 1, res: 0, hp: 20}, {ap: 0, res: 0, hp: 20});
  const n = H.runOps(g, [["ap", 2], ["res", 2], ["life", 3]], "Probe");
  assert.equal(n.sides[0].ap, 3, "an action point was not gained in the action phase");
  assert.equal(n.sides[0].res, 2, "a resource point was not gained");
  assert.equal(n.sides[0].hp, 23, "a life point was not gained");
  /* the other seat's turn: no action point, the rest still lands */
  const off = H.runOps({...g, turnPlayer: 1}, [["ap", 2], ["res", 1]], "Probe");
  assert.equal(off.sides[0].ap, 1, "an action point was gained off its player's action phase");
  assert.equal(off.sides[0].res, 1, "the resource was lost with the action point");
  /* its own turn, but the end phase */
  assert.equal(H.runOps({...g, phase: "end"}, [["ap", 1]], "Probe").sides[0].ap, 1, "an action point was gained in the end phase");
});

test("a payment: short is refused, a pitched card moves to the pitch zone and gains its assets, a card the cost does not need is refused (CR 1.14.1, 2.8.1, 1.14.2, 1.14.2b, 1.14.2d, 1.14.3, 1.14.3a, 1.14.3b)", {skip}, () => {
  const hand = [drawAct("c2", {cost: 2}), vanilla("b1", {pitch: 3}), vanilla("b2", {pitch: 3}), vanilla("z0", {pitch: 0})];
  let n = table({res: 0, hand, deck: [vanilla("d0")]}, {});
  n = step(n, {t: "play", uid: "c2", from: "hand"}, 0);
  assert.equal(n.pending && n.pending.kind, "pay", "premise: a cost above the pool opens a payment");
  assert.match(String(J.legal(n, {t: "payConfirm"}, 0)), /short/, "an unpaid cost was accepted");
  const z = step(n, {t: "paySel", uid: "z0"}, 0);
  assert.match(String(J.legal(z, {t: "payConfirm"}, 0)), /short/, "a card with no pitch value paid");
  let x = step(step(n, {t: "paySel", uid: "b1"}, 0), {t: "paySel", uid: "b2"}, 0);
  assert.match(String(J.legal(x, {t: "payConfirm"}, 0)), /more than the cost needs/, "a card the cost does not need was pitched");
  n = step(step(n, {t: "paySel", uid: "b1"}, 0), {t: "payConfirm"}, 0);
  const sd = n.sides[0];
  assert.ok(sd.pitch.some(c => c.uid === "b1") && !sd.hand.some(c => c.uid === "b1"), "the pitched card did not move from hand to the pitch zone");
  assert.equal(sd.res, 1, "the pitch did not gain 3 and pay 2");
});

test("a Chi pays a resource cost in place of a resource point (CR 1.13.5, 1.13.5a, 1.13.5b, 1.14.2d)", {skip}, () => {
  H.db();
  const chi = {...H.card("Inner Chi", 3), uid: "ch"};
  let n = table({res: 0, hand: [drawAct("c1", {cost: 1}), chi], deck: [vanilla("d0")]}, {});
  n = step(n, {t: "play", uid: "c1", from: "hand"}, 0);
  n = step(step(n, {t: "paySel", uid: "ch"}, 0), {t: "payConfirm"}, 0);
  assert.equal(n.pending, null, "the Chi did not pay the resource cost");
  assert.equal(n.sides[0].res, 2, "the Chi did not gain its pitch value");
});

test("a cost of 0 is still paid: the card is played with no payment opened (CR 1.14.5)", {skip}, () => {
  let n = table({res: 0, hand: [drawAct("c0", {cost: 0})], deck: [vanilla("d0")]}, holds);
  n = step(n, {t: "play", uid: "c0", from: "hand"}, 0);
  assert.equal(n.pending || null, null, "a cost of 0 opened a payment");
  assert.equal(n.stack.length, 1, "the card was not played");
});

test("a declared X stays defined while the card is on the stack, and is gone once it resolves (CR 1.12.2, 1.12.2b)", {skip}, () => {
  H.db();
  const ie = {...H.card("Ice Eternal", 3), uid: "ie"};
  let n = table({res: 4, hand: [ie]}, holds);
  n = step(n, {t: "play", uid: "ie", from: "hand"}, 0);
  assert.equal(n.pending && n.pending.kind, "xval", "premise: X is asked");
  n = step(n, {t: "xval", x: 1}, 0);
  assert.equal(n.stack.length, 1, "premise: Ice Eternal waits on the stack");
  assert.equal(n.stack[0].decl._x, 1, "X was not defined on the card once declared");
  n = step(n, {t: "pass"}, 0);
  assert.equal(n.stack[0].decl._x, 1, "X lost its value while the card was still on the stack");
  n = step(n, {t: "pass"}, 1);
  assert.equal((n.stack || []).length, 0, "premise: both passing resolved it");
  assert.equal(n.sides[1].board.filter(b => /^frostbite$/i.test(b.card.name)).length, 1, "X = 1 did not create one Frostbite");
  assert.equal(n._x, undefined, "X outlived the card it was declared for");
});
