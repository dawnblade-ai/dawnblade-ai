/* ============================================================
   CHAPTER 1 OF THE CR, PART 2b (sections 8 to 11), ASKED OF THE ENGINE (P5d2).

   Effects (section 8), events (9), game state (10) and priority (11): who an
   effect acts for, the player who regains priority after a play, an illegal
   action that never starts, and the death check before priority. Each test
   drives the table and names the rules it drives; the engine names them at
   the site that does it. Others are drilled where their card already is
   (paytoll, latecond, defstatic, takecensus, costtax, priority). What the
   pool never asks is in tools/approx.js (`events-the-pool-never-splits`,
   `effect-forms-the-pool-lacks`, `state-actions-asked-where-they-happen`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const POOL = require("../data/pool.js").filter(c => c && c.name);
const byName = (n, p) => POOL.find(c => c.name === n && !(c.types || []).includes("Token") && (p == null || !c.pitch || +c.pitch === +p))
  || POOL.find(c => c.name === n);
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const drawInstant = u => ({uid: u, name: "Probe Instant " + u, pitch: 1, cost: 0, def: null,
  tt: "Generic Instant", ty: ["Generic", "Instant"], tx: "Draw a card.", kw: []});
const real = (nm, uid, p) => ({...H.card(nm, p == null ? 1 : p), uid});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function walk(n, until){
  for(let i = 0; i < 40 && !until(n); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    if(n.priority == null) break;
    n = step(n, {t: "pass"}, n.priority);
  }
  return n;
}
function table(you, them, seed){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 9, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr1c"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}
const drawAct = u => vanilla(u, {power: null, def: null, tt: "Generic Action", ty: ["Generic", "Action"], tx: "Draw a card."});

test("an effect acts for the player who controls its source: a resolving draw is its controller's event (CR 1.8.1, 1.8.1a, 1.8.1b, 1.8.2, 1.9.1)", {skip}, () => {
  const card = drawAct("x1");
  assert.ok((P.fxParse(card).ops || []).length, "the card is not an object with its effect");
  /* seat 1 plays it on seat 1's turn, so "you" is not a hardcoded seat 0 */
  let n = table({res: 3, hand: [drawInstant("i0")], deck: [vanilla("d0")]}, {res: 9, ap: 1, hand: [card], deck: [vanilla("d1")]});
  n = {...n, actor: 1, turnPlayer: 1, priority: 1};
  n = step(n, {t: "play", uid: "x1", from: "hand"}, 1);
  assert.equal(n.stack.length, 1, "premise: the action waits on the stack");
  n = walk(n, s => !(s.stack || []).length);
  assert.equal(n.sides[1].deck.length, 0, "the controller did not draw");
  assert.ok(n.sides[1].hand.some(c => c.uid === "d1"), "the drawn card is not in the controller's hand");
  assert.equal(n.sides[0].deck.length, 1, "the other seat drew for an effect it does not control");
});

test("priority: the player who plays a card regains it; passes hand it across; both passing resolves the top layer and the turn-player gains it (CR 1.11.2, 1.11.3, 1.11.4, 1.11.4a, 1.11.5)", {skip}, () => {
  let n = table({hand: [drawAct("x1")], deck: [vanilla("d0")]}, {res: 3, hand: [drawInstant("i1")], deck: [vanilla("d1")]});
  n = step(n, {t: "play", uid: "x1", from: "hand"}, 0);
  assert.equal(n.stack.length, 1, "premise: the action waits on the stack");
  assert.equal(n.priority, 0, "the player who played it did not regain priority");
  assert.ok(J.legal(n, {t: "pass"}, 1), "the inactive player could pass");
  n = step(n, {t: "pass"}, 0);
  assert.equal(n.priority, 1, "a pass did not hand priority to the next player");
  assert.equal(n.stack.length, 1, "one pass resolved the layer");
  n = step(n, {t: "pass"}, 1);
  assert.equal((n.stack || []).length, 0, "both passing did not resolve the top layer");
  assert.equal(n.sides[0].deck.length, 0, "the layer did not resolve");
  assert.equal(n.priority, n.turnPlayer, "the turn-player did not gain priority after the layer resolved");
});

test("an illegal action never starts: the refusal hands back the same state, and an unfinished play is abandoned with nothing spent (CR 1.10.1, 1.10.3, 1.10.3a, 1.10.3b, 1.10.3c)", {skip}, () => {
  const n = table({hand: [vanilla("a1")], deck: [vanilla("d0")]}, {res: 3, hand: [drawInstant("i1")]});
  for(const [a, seat] of [[{t: "play", uid: "nope", from: "hand"}, 0], [{t: "pass"}, 1], [{t: "play", uid: "i1", from: "hand"}, 1]]){
    const out = J.reduce(n, a, seat);
    assert.ok(out.error, JSON.stringify(a) + " by seat " + seat + " was accepted");
    assert.equal(out.state, n, "a refused action changed the state");
  }
  /* a play whose cost is not yet paid: abandoned, the card and the pitch card are where they were */
  let p = table({res: 0, hand: [vanilla("c2", {cost: 2}), vanilla("p3", {pitch: 3})]}, {});
  p = step(p, {t: "play", uid: "c2", from: "hand"}, 0);
  assert.ok(p.pending, "premise: the play waits on its payment");
  p = step(p, {t: "payCancel"}, 0);
  assert.equal(p.pending, null, "the unfinished play is still open");
  assert.deepEqual(p.sides[0].hand.map(c => c.uid).sort(), ["c2", "p3"], "the abandoned play did not return to the legal state before it");
  assert.equal(p.sides[0].res, 0, "the abandoned play spent a resource");
  assert.equal((p.stack || []).length, 0, "the abandoned play reached the stack");
});

test("the death check comes before priority: a hero at 0 life loses, and nobody is given priority again (CR 1.10.2, 1.10.2a)", {skip}, () => {
  let n = table({hand: [vanilla("a1", {power: 5})]}, {hp: 3});
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  n = walk(n, s => s.over);
  assert.ok(n.over, "the game did not end at 0 life");
  assert.equal(n.over.winner, 0, "the wrong player lost");
  assert.equal(n.priority, null, "a player was given priority after a hero died");
  assert.ok(J.legal(n, {t: "pass"}, 0), "an action was legal after the game ended");
});
