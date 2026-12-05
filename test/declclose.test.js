/* ============================================================
   A DECLARATION DOES NOT OUTLIVE ITS CHAIN (Alpha M6 — the sweep of J22/J27)

   J22/J27 (fixed v7.33): a phantasm pop closed the chain and the declared HAND blocker went back to the hand. `strike`
   was the only place the wall was filed, and an attack that ceases to exist before the damage step (CR 7.7.2c) never
   reaches it; `closeChain` CLEARED the declarations and moved nothing. The sweep asked every chain-ends path the same
   question, and wired the answer into `invariants.js` so the kind cannot come back quietly:

     DECLARATION-AFTER-CLOSE  no chain open and no link in flight, yet a seat still declares (blockH/blockG/blockRx)
     DECLARED-NOT-IN-HAND     a uid on `blockH` names no card in that seat's hand: a declared defender was moved while
                              it was defending. CR 7.3.2d puts declared cards ONTO the chain; the hand is only where
                              both boards keep them. Chaos found it at once — Blaze's banish, Prism's soul put and a
                              "put a card from your hand on the bottom" each picked a card the wall still counted
                              (`prompts.promptSideZone` now reads the hand through `parser.handFree`), and every
                              no-choice hand take (`foeDiscard`, `foeBanish`, `discardRandom`, intimidate, …) as well.

   And `closeChain` files whatever is still declared (CR 7.7.6) through `effects.fileWall`, the body the pop uses.
   Drills assert on zones and the declarations, never on feed prose.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const S = require("../engine/sides.js");
const G = require("../engine/game.js");
const INV = require("../engine/invariants.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const codes = st => INV.errors(st).map(v => v.code);
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const helm = u => ({uid: u, name: "Probe Helm " + u, def: 2, tt: "Generic Equipment - Head",
  ty: ["Generic", "Equipment", "Head"], kw: ["Battleworn"]});

/* A bare two-seat game, quiet: no chain open, no link, the open action mode — what every table state between chains is. */
function quiet(){
  const g = S.makeGame();
  g.sides = [S.makeSide({id: 0, name: "You", hand: [vanilla("a1")]}),
             S.makeSide({id: 1, name: "Them", hand: [vanilla("b1"), vanilla("b2")], gear: [helm("bg")]})];
  return g;
}

/* ---- 1. THE CHECK, ON STATES BUILT TO BREAK IT (the sabotage) ------------- */

test("DECLARATION-AFTER-CLOSE names a hand declaration left standing after the chain closed (J22's state)", () => {
  const g = quiet();
  assert.deepEqual(codes(g), [], "fixture: the quiet state is clean");
  g.sides[1].blockH = ["b1"];   /* exactly what `closeChain` used to leave if it had not cleared, and what J22 hid */
  assert.ok(codes(g).includes("DECLARATION-AFTER-CLOSE"), "got: " + codes(g).join(", "));
});

test("…and a declared piece, and a played defence reaction's record, the same way", () => {
  const gg = quiet(); gg.sides[1].blockG = ["bg"];
  assert.ok(codes(gg).includes("DECLARATION-AFTER-CLOSE"), "blockG: " + codes(gg).join(", "));
  const gr = quiet(); gr.sides[0].blockRx = [{label: "Probe DR 3", def: 3, from: "hand"}];
  assert.ok(codes(gr).includes("DECLARATION-AFTER-CLOSE"), "blockRx: " + codes(gr).join(", "));
});

test("controls: the same declaration is legal while a chain is open, a link is in flight, or the trainer is blocking", () => {
  const open = quiet(); open.sides[1].blockH = ["b1"]; open.chainOpen = true;
  assert.deepEqual(codes(open), [], "an open chain may hold a wall");
  const flight = quiet(); flight.sides[1].blockH = ["b1"]; flight.pend = {card: vanilla("x"), total: 3};
  assert.deepEqual(codes(flight), [], "a link in flight may hold a wall");
  const trainer = quiet(); trainer.sides[0].blockH = ["a1"]; trainer.mode = "block";
  assert.deepEqual(codes(trainer), [], "the trainer's dummy swing opens no chain: the player blocks in mode block");
});

test("DECLARED-NOT-IN-HAND names a declared hand defender that left the hand; one still in hand is clean", () => {
  const g = quiet(); g.chainOpen = true;
  g.sides[1].blockH = ["b1"];
  assert.deepEqual(codes(g), [], "control: declared and still in hand");
  g.sides[1].hand = [g.sides[1].hand[1]];
  g.sides[1].banish = [vanilla("b1")];   /* moved while defending — what Blaze's banish did in chaos */
  assert.ok(codes(g).includes("DECLARED-NOT-IN-HAND"), "got: " + codes(g).join(", "));
});

/* ---- 2. THE CLOSE STEP FILES WHAT IS STILL DECLARED (CR 7.7.6) ------------ */

test("closeChain files a declaration still standing: the hand card to the graveyard, the piece worn (CR 7.7.5/7.7.6)", {skip}, () => {
  H.db();
  /* A chain whose attack ceased to exist before the damage step (CR 7.7.2c): the wall is declared and `strike` never
     runs. Sabotage: restore the plain clear in `closeChain` — b1 stays in the hand and the helm is unworn. */
  let g = H.state({name: "You"}, {name: "Them", hand: [vanilla("b1"), vanilla("b2")], gear: [helm("bg")],
                                  blockH: ["b1"], blockG: ["bg"]}, {actor: 0, turnPlayer: 0, turn: 4});
  g = Object.assign(g, {phase: "action", step: "close", chainOpen: true, pend: null, chainCards: []});
  const n = J.closeChain(g);
  assert.deepEqual(n.sides[1].hand.map(c => c.uid), ["b2"], "the declared card does not stay in the hand");
  assert.deepEqual(n.sides[1].grave.map(c => c.uid), ["b1"], "it is in the graveyard, once");
  assert.equal(n.sides[1].grave[0]._gy, 4, "turn-stamped");
  assert.equal(G.gearDef(n.sides[1].gear.find(x => x.uid === "bg")), 1, "the battleworn piece takes its wear (2 -> 1)");
  assert.deepEqual([n.sides[1].blockH, n.sides[1].blockG], [[], []], "the declarations are spent");
  assert.deepEqual(INV.errors({...n, chainOpen: false}), [], "and the closed state is clean");
});

test("closeChain with nothing declared moves nothing (the control)", {skip}, () => {
  H.db();
  let g = H.state({name: "You"}, {name: "Them", hand: [vanilla("b1")], gear: [helm("bg")]}, {actor: 0, turnPlayer: 0});
  g = Object.assign(g, {phase: "action", step: "close", chainOpen: true, pend: null, chainCards: []});
  const n = J.closeChain(g);
  assert.deepEqual(n.sides[1].hand.map(c => c.uid), ["b1"]);
  assert.equal(G.gearDef(n.sides[1].gear[0]), 2, "an undeclared piece is not worn");
});

/* ---- 3. A WHOLE CHAIN AT THE TABLE, EVERY STATE CHECKED ------------------ */

test("DRIVEN: attack, declare a hand card and a piece, close — every state clean, the wall filed once", {skip}, () => {
  H.db();
  let g = H.state({name: "You", res: 9, ap: 1, hand: [vanilla("atk", {power: 6})]},
                  {name: "Them", hand: [vanilla("w1"), vanilla("w2")], gear: [helm("wg")]},
                  {actor: 0, turnPlayer: 0, seed: "declclose"});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  const seen = [];
  const step = (st, a, seat) => {
    const out = J.reduce(st, a, seat);
    assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
    seen.push(...codes(out.state));
    return out.state;
  };
  let n = step(g, {t: "play", uid: "atk", from: "hand"}, 0);
  for(let i = 0; i < 8 && n.step !== "defend"; i++)
    n = step(n, {t: "pass"}, n.priority);
  assert.equal(n.step, "defend", "the drill has to REACH the defend step");
  n = step(n, {t: "defend", uid: "w1"}, 1);
  n = step(n, {t: "defend", uid: "wg"}, 1);
  for(let i = 0; i < 16 && (n.chainOpen || n.pend); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    if(n.priority == null) break;
    n = step(n, {t: "pass"}, n.priority);
  }
  assert.ok(!n.chainOpen && !n.pend, "the chain closed");
  assert.deepEqual(seen, [], "no state on the way violated an invariant");
  assert.deepEqual(n.sides[1].grave.map(c => c.uid), ["w1"], "the declared hand card is filed, once");
  assert.deepEqual(n.sides[1].hand.map(c => c.uid), ["w2"], "the undeclared one stays");
  assert.equal(n.sides[1].hp, 20 - (6 - 3 - 2), "the wall stopped 5 of 6");
  assert.deepEqual([n.sides[1].blockH, n.sides[1].blockG], [[], []]);
});

/* ---- 4. A DECLARED DEFENDER IS NOT IN THE HAND FOR ANY HAND EFFECT (CR 7.3.2d) ---- */

/* The defending seat mid-chain: w1 declared, two more cards in hand. */
function walled(o){
  const g = H.state({name: "You", hand: [vanilla("a1")]},
                    Object.assign({name: "Them", hand: [vanilla("w1"), vanilla("h1"), vanilla("h2")], blockH: ["w1"]}, o || {}),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: (o && o.seed) || "walled"});
  return Object.assign(g, {phase: "action", step: "reaction", chainOpen: true, priority: 0, passed: [],
                           pend: {card: vanilla("atk"), total: 3, by: 0, from: "hand"}});
}

test("a hand pick does not offer a declared defender (Blaze's banish, Prism's soul put — chaos's finds)", {skip}, () => {
  H.db();
  let n = J.openPrompt(H.runOps(walled(), [["foeDiscard", 1]], "Probe Loot"));
  assert.ok(n.prompt && n.prompt.side === 1, "the victim's discard sheet opens");
  assert.deepEqual(n.prompt.cards.map(c => c.uid), ["h1", "h2"], "the declared w1 is on the chain, not offered");
  n = J.openPrompt(H.runOps({...walled(), actor: 1}, [["pickPrompt", {zone: "hand", to: "banish", min: 1, max: 1}]], "Probe Banish"));
  assert.deepEqual(n.prompt.cards.map(c => c.uid), ["h1", "h2"], "nor by a seat's own pick from hand");
});

test("a no-choice hand take never takes a declared defender: discard, banish, deck-top put, random, intimidate", {skip}, () => {
  H.db();
  /* one free card besides the wall: no choice, so the immediate path runs — and must take h1, not w1 */
  /* the wall LAST in hand, where the old `hand.slice(-v)` would reach it first */
  const one = () => walled({hand: [vanilla("h1"), vanilla("w1")]});
  for(const op of [["foeDiscard", 1], ["foeBanish", 1], ["foeHandToDeck", 1]]){
    const n = H.runOps(one(), [op], "Probe " + op[0]);
    assert.ok(!n.promptQ.length, op[0] + ": one free card is no choice");
    assert.deepEqual(n.sides[1].hand.map(c => c.uid), ["w1"], op[0] + " took the declared defender");
    assert.deepEqual(codes(n), [], op[0] + ": clean");
  }
  for(let s = 0; s < 12; s++){
    const r = H.runOps({...walled({seed: "dr" + s}), actor: 1}, [["discardRandom", 1]], "Probe Random");
    assert.equal(r.sides[1].hand.length, 2, "fixture: the random discard took a card");
    assert.ok(r.sides[1].hand.some(c => c.uid === "w1"), "a random discard picked the declared defender (seed " + s + ")");
    const t = H.runOps(walled({seed: "in" + s}), [["intimidate", 1]], "Probe Scowl");
    assert.equal(t.sides[1].hand.length, 2, "fixture: intimidate pulled a card");
    assert.ok(t.sides[1].hand.some(c => c.uid === "w1"), "intimidate pulled the declared defender (seed " + s + ")");
  }
});

test("an activation's discard cost neither offers nor spends a declared defender (chaos's find: Arakni's hero power)", {skip}, () => {
  H.db();
  const PM = require("../engine/prompts.js");
  const C = require("../engine/cards.js");
  const P = require("../engine/parser.js");
  /* Carrion Crown, "Discard an ally, destroy this: Draw a card" — the board test/discost.test.js drives */
  const cc = C.resolveEntry(H.db(), {name: "Carrion Crown", p: 0, code: null, q: 1});
  const pw = P.parseHeroPower(cc.tx, true);
  const ally = (u, nm) => Object.assign({}, C.resolveEntry(H.db(), {name: nm, p: 2, code: null, q: 1}), {uid: u});
  const pc = {name: "Carrion Crown — ability", pitch: 0, cost: 0, power: null, def: null, tt: "Equipment Ability",
    kw: ["Go again"], gkw: [], tx: "Draw a card. Go again", sd: true, _discardCost: pw.discardCost.filter,
    _discardSubject: pw.discardCost.subject, uid: "gp901"};
  const hand = [ally(500, "Barnacle"), ally(502, "Swabbie")];
  assert.deepEqual(PM.discCostChoice(pc, {hand, blockH: []}), [500, 502], "control: two allies are a choice");
  assert.equal(PM.discCostChoice(pc, {hand, blockH: [502]}), null, "Swabbie is declared: one ally left, no choice");
  /* and the payment itself: only the declared ally could pay, so it is refused rather than spent off the wall */
  let g = H.state({name: "You", res: 9, ap: 1, gear: [Object.assign({}, cc, {uid: 901, pow: pw, powCard: pc})],
                   hand: [ally(502, "Swabbie"), vanilla("x1")], blockH: [502], deck: [vanilla("d1")]},
                  {name: "Them"}, {actor: 0, turnPlayer: 0, turn: 3});
  g = Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: []});
  assert.match(String(J.legal(g, {t: "activate", uid: 901, from: "gear"}, 0)), /costs an ally/,
    "the declared ally cannot pay, so the activation is refused");
  const free = Object.assign({}, g, {sides: [Object.assign({}, g.sides[0], {blockH: []}), g.sides[1]]});
  assert.equal(J.legal(free, {t: "activate", uid: 901, from: "gear"}, 0), null, "control: undeclared, it pays");
});
