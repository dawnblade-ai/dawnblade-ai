/* ============================================================
   DEAD-BUT-RUNNING (DBR, v8.58): a hero reduced to 0 life is out of the game at once, before anyone gets priority.

   Gemini's rounds 4 and 5 found the table asking a hero at 0 life to declare blockers (fai v arakni seed 4, T19):
   Art of the Dragon: Fire's conditional "when this attacks" damage ran in `execute`'s condition loop, and
   `judge.declareAttack` never asked `winCheck`. Two drills: the site itself, and the funnel every action leaves by
   (`judge.reduce`, CR 1.10.2), which must end a game it finds a dead hero in.
   CR 4.5.3a (verbatim): "A player loses the game if their hero's life total is reduced to zero or they do not control
      a hero."
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const vanilla = (u, o) => Object.assign({uid: u, name: "DBR Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function table(you, them){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 9, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: "dbr"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}
/* a Draconic attack whose printed text is Art of the Dragon: Fire's, under a drill-only name (fxParse memoizes on name) */
const fire = u => vanilla(u, {name: "DBR Dragon Fire " + u, power: 5, cost: 0, tt: "Draconic Ninja Action - Attack",
  ty: ["Draconic", "Ninja", "Action", "Attack"], tx: "When this attacks, if it is Draconic, deal 2 damage to any target."});

test("a conditional 'when this attacks' payload that kills ends the game before the defend step (CR 4.5.3a, 1.10.2a)", {skip}, () => {
  let n = table({hand: [fire("f1")], deck: [vanilla("d0")]}, {hp: 2, hand: [vanilla("h1"), vanilla("h2")], deck: [vanilla("d1")]});
  n = step(n, {t: "play", uid: "f1", from: "hand", target: "hero"}, 0);
  for(let i = 0; i < 20 && !n.over && (n.stack || []).length; i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    n = step(n, {t: "pass"}, n.priority);
  }
  assert.ok(n.sides[1].hp <= 0, "premise: the trigger's 2 damage did not land on 2 life (hp " + n.sides[1].hp + ")");
  assert.ok(n.over, "a hero at 0 life is still in the game (step " + n.step + ", priority " + n.priority + ")");
  assert.equal(n.over.winner, 0);
  assert.equal(n.priority, null, "someone still holds priority after the game ended");
  assert.equal(J.legal(n, {t: "pass"}, 1), "the game is over", "the dead seat may still act");
});

test("the funnel: any action that commits a priority state with a dead hero in it ends the game (CR 1.10.2, 1.10.2a)", {skip}, () => {
  /* a dead hero put there by hand: whatever path forgot to ask, the next priority state asks */
  let n = table({hand: [vanilla("a1")], deck: [vanilla("d0")]}, {hp: 0, deck: [vanilla("d1")]});
  assert.equal(n.over || null, null, "premise: the state starts unfinished");
  /* a bare pass: no damage path, no card resolving — only the funnel can see the dead hero */
  n = step(n, {t: "pass"}, 0);
  assert.ok(n.over, "the funnel left a hero at 0 life in a running game");
  assert.equal(n.over.winner, 0);
  assert.equal(n.priority, null);
});
