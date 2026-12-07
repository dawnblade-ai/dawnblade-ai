/* ============================================================
   A SWING THAT KEEPS THE ACTION POINT RANKS WITH THE ATTACKS THAT DO (SPXDAGGER, M11, handoff 20).
   Arakni's Mark of the Huntsman prints "Once per Turn Action - {r}{r}: Attack. Go again", and an unpumped weapon
   only ever swung as `offence`'s last-resort spare action — after a hand attack had spent the point. Census (1 seed,
   every foe): the swing was legal on 287 of 360 Arakni turns and taken on 76. `judge.keepsActionPoint(g, seat, uid,
   "weapon")` asks the swing's go again the way `effects.execute` does; the swing then ranks first (`swingKeepsAP`).
   Sabotaged: `gaSwings` left out of `pick0` fails the first drill (the hand attack goes first); the reader's
   "weapon" route dropped fails the reader drill.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";
let seq = 0;
const atk = uid => ({uid, name: "Haymaker " + (++seq), pitch: 1, cost: 0, power: 4, def: 3,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], kw: [], tx: ""});
const blue = uid => ({uid, name: "Blue " + uid, pitch: 3, cost: 0, power: null, def: 3,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
function turn(weapon){
  return Object.assign(H.state({name: "Atk", res: 0, ap: 1, hand: [atk("h1"), blue("b1")], gear: [weapon], deck: [blue("d0")]},
    {name: "Def", hp: 20, hand: [], deck: [blue("d1")]}, {actor: 0, turnPlayer: 0, turn: 3}),
    {phase: "action", step: "layer", priority: 0, passed: []});
}

test("SPXDAGGER: the reader sees the swing's go again, and only a weapon's", {skip}, () => {
  const w = Object.assign(H.card("Mark of the Huntsman", 0), {uid: "w1"});
  const g = turn(w);
  assert.equal(J.keepsActionPoint(g, 0, "w1", "weapon"), true);
  assert.equal(J.keepsActionPoint(g, 0, "h1", "weapon"), false, "a hand card is not a weapon");
  const d = Object.assign(H.card("Dawnblade", 0), {uid: "w2"});
  assert.equal(J.keepsActionPoint(turn(d), 0, "w2", "weapon"), false, "Dawnblade's swing prints no go again");
});

test("SPXDAGGER: the go-again swing goes before the hand attack, with its reason", {skip}, () => {
  const w = Object.assign(H.card("Mark of the Huntsman", 0), {uid: "w1"});
  const e = SP.explain(turn(w), 0);
  assert.deepEqual(e.action && {t: e.action.t, uid: e.action.uid}, {t: "activate", uid: "w1"});
  assert.equal(e.key, "swingKeepsAP");
  assert.ok(e.why && !/\b(uid|kap|gaSwing)\b/.test(e.why), "the reason reads like a coach");
});

test("SPXDAGGER: a swing with no go again still waits behind the hand attack", {skip}, () => {
  const d = Object.assign(H.card("Dawnblade", 0), {uid: "w2"});
  const e = SP.explain(turn(d), 0);
  assert.deepEqual(e.action && {t: e.action.t, uid: e.action.uid}, {t: "play", uid: "h1"});
});
