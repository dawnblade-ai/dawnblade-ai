/* ============================================================
   CHAPTER 6 OF THE CR (6.1–6.6), ASKED OF THE ENGINE (P5b–P5b3, v8.11–v8.13).

   The census (tools/cr-census.js) listed the discrete and continuous
   effect rules, and the staging system that orders continuous effects,
   as cited nowhere. Each test here drives the engine and names the rules
   it drives; the engine names them at the site that does it. What the
   engine does NOT do (the staging system's ordering machinery, which no
   pool card can tell apart from a plain sum) is in tools/approx.js, with
   a probe in test/approx.test.js.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const E = require("../engine/effects.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const real = (nm, uid, p) => ({...H.card(nm, p == null ? 1 : p), uid});
const uidOf = x => x && (x.uid != null ? x.uid : x.card && x.card.uid);

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function table(you, them){
  H.db();
  const g = H.state(Object.assign({name: "You", res: 9, ap: 1}, you), Object.assign({name: "Them"}, them),
                    {actor: 0, turnPlayer: 0, turn: 3, seed: "cr6"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}
/* play the attack and pass until it is the link in flight */
function swing(n, uid){
  n = step(n, {t: "play", uid, from: "hand"}, 0);
  for(let i = 0; i < 20 && !(n.pend && n.pend.card); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    n = step(n, {t: "pass"}, n.priority);
  }
  assert.ok(n.pend && n.pend.card, "the attack never became the link in flight");
  return n;
}

test("discrete effects produce their events one at a time, in order (CR 6.1.1, 6.1.2)", {skip}, () => {
  /* "Draw a card, then discard a card at random" with an empty hand: the draw's event completes before the
     discard is generated, so the discard finds the card just drawn. Generated together, it would find nothing. */
  let g = H.state({deck: [vanilla("x"), vanilla("y")], hand: []}, {}, {actor: 0, turnPlayer: 0, turn: 3});
  g = H.runOps(g, [["draw", 1], ["discardRandom", 1]], "probe");
  assert.deepEqual(g.sides[0].hand.map(uidOf), [], "the discard did not see the drawn card");
  assert.deepEqual(g.sides[0].grave.map(uidOf), ["x"], "the drawn card is the one discarded");
  assert.deepEqual(g.sides[0].deck.map(uidOf), ["y"], "one card drawn, no more");
});

test("a conditional discrete effect reads its condition once, as it is generated (CR 6.1.3)", {skip}, () => {
  /* Arcane Polarity: "Gain 1{h}. If you've been dealt arcane damage this turn, instead gain 4{h}." */
  const run = burnFirst => {
    const c = real("Arcane Polarity", "ap", 1);
    let g = H.state({res: 9, ap: 3, hp: 10, hand: [c]}, {}, {actor: 0, turnPlayer: 0, turn: 3});
    if(burnFirst){ g = H.runOps({...g, actor: 1}, [["arcane", 2]], "their spell"); g = {...g, actor: 0}; }
    const hp0 = g.sides[0].hp;
    g = H.execute(g, c, "hand", 0, {});
    const gained = g.sides[0].hp - hp0;
    /* the condition becomes true AFTER the effect: nothing is generated retroactively */
    const later = H.runOps({...g, actor: 1}, [["arcane", 2]], "their spell");
    return {gained, after: later.sides[0].hp - g.sides[0].hp};
  };
  assert.equal(run(true).gained, 4, "met when generated: the bigger effect");
  const late = run(false);
  assert.equal(late.gained, 1, "not met when generated: the printed one");
  assert.equal(late.after, -2, "arcane taken afterwards changed nothing but the damage itself");
});

test("a layer-continuous effect with no printed duration ends with the turn (CR 6.2.1, 6.2.2, 6.2.2a)", {skip}, () => {
  let g = H.state({}, {}, {actor: 0, turnPlayer: 0, turn: 3});
  g = H.runOps(g, [["buffNext", 3]], "probe");
  g = H.runOps({...g, actor: 1}, [["buffNext", 2]], "their probe");
  g = {...g, actor: 0};
  assert.equal(g.sides[0].buffNext, 3, "the grant was never generated");
  assert.equal(g.sides[1].buffNext, 2, "the off-turn grant was never generated");
  const out = E.beginEndPhase(g, 0).game;
  assert.equal(out.sides[0].buffNext, 0, "an unspent grant outlived its turn");
  assert.equal(out.sides[1].buffNext, 0, "the other seat's grant outlived the turn too");
});

test("an effect on a future object applies to the next one that meets it, once (CR 6.2.4)", {skip}, () => {
  let n = table({ap: 2, hand: [vanilla("a1"), vanilla("a2")]});
  n = H.runOps(n, [["buffNext", 3]], "probe");
  assert.equal(n.sides[0].buffNext, 3);
  n = swing(n, "a1");
  assert.equal(J.linkNow(n).power, 6, "the next attack did not collect the grant");
  assert.equal(n.sides[0].buffNext, 0, "the grant is still waiting after the attack that met it");
});

test("a layer effect's X is fixed when it is generated (CR 6.2.2b)", {skip}, () => {
  /* Throw Caution to the Wind: "The next time you would be dealt damage this turn, prevent X of that damage, where
     X is the pitch value of the card revealed this way." The revealed card leaving the deck top does not move X. */
  const tc = real("Throw Caution to the Wind", "tc", 1);
  let g = H.state({res: 9, hp: 20, hand: [tc], deck: [real("Arcane Polarity", "bl", 3), vanilla("z", {pitch: 1})]}, {},
                  {actor: 0, turnPlayer: 0, turn: 3});
  g = H.execute(g, tc, "hand", 0, {});
  assert.equal((g.sides[0].wardNext || [])[0] && g.sides[0].wardNext[0].n, 3, "X was not the revealed card's pitch");
  g = H.runOps(g, [["draw", 1]], "probe");
  assert.equal(g.sides[0].deck[0].uid, "z", "the revealed card is still on top");
  assert.equal(g.sides[0].wardNext[0].n, 3, "X moved after the effect was generated");
  const hit = H.runOps({...g, actor: 1}, [["dmg", 5]], "their hit");
  assert.equal(g.sides[0].hp - hit.sides[0].hp, 2, "the shield did not prevent the fixed 3");
});

test("a base-value change applies before a value change: halve, then add (CR 6.3.1, 6.3.2, 6.3.3)", {skip}, () => {
  /* Walk in My Shoes' crush halves the BASE {p} of attack action cards (stage 7); a +3 grant modifies the value
     (stage 8). 5 halved is 3, then +3 is 6 — never (5 + 3) halved, which is 4. */
  let n = table({ap: 1, hand: [vanilla("w", {power: 5})]});
  n = H.runOps({...n, actor: 1}, [["foeNextTurn", "halveBase"]], "crush");
  n = {...n, actor: 0};
  assert.equal(n.sides[0].hand[0].power, 3, "the base was not halved, rounded up");
  n = H.runOps(n, [["buffNext", 3]], "probe");
  n = swing(n, "w");
  assert.equal(J.linkNow(n).power, 6, "the grant was added before the halving");
});

/* ---- chapter 6, replacement and prevention (P5b2, v8.12) ---------------------------------------------- */

test("a self-replacement replaces its own card's event, read once as it resolves (CR 6.4.1, 6.4.6, 6.4.7, 6.4.7a, 6.4.7b)", {skip}, () => {
  /* Emeritus Scolding: "Deal 4 arcane damage to target hero. If this was played during an opponent's turn, instead
     deal 6 arcane damage." The replaced event (4) does not occur: the hero loses 6, never 4 + 6. */
  const run = (turnPlayer, pitch) => {
    const c = real("Emeritus Scolding", "es", pitch);
    let g = H.state({res: 9, ap: 3, hand: [c]}, {hp: 20}, {actor: 0, turnPlayer, turn: 3});
    return 20 - H.execute(g, c, "hand", 0, {}).sides[1].hp;
  };
  assert.equal(run(0, 1), 4, "on its own turn: the printed event");
  assert.equal(run(1, 1), 6, "on the opponent's turn: 6 replaces 4 (10 means the replaced event occurred too)");
});

test("each one-event shield meets the event once, after the ones before it, and is gone (CR 6.4.10i, 6.4.2b, 6.4.4, 6.4.5)", {skip}, () => {
  let g = H.state({hp: 20, wardNext: [{n: 2, src: "A", ops: []}, {n: 3, src: "B", ops: []}]}, {},
                  {actor: 1, turnPlayer: 1, turn: 3});
  g = H.runOps(g, [["dmg", 4]], "their hit");
  assert.equal(g.sides[0].hp, 20, "4 met 2 then 3: all of it is prevented");
  assert.deepEqual(g.sides[0].wardNext, [], "a shield outlived the event it applied to");
  g = H.runOps(g, [["dmg", 4]], "their next hit");
  assert.equal(g.sides[0].hp, 16, "the second shield's unused 1 was kept for a later event");
});

test("a shielding pool keeps what it did not spend, and ends at 0 (CR 6.4.10j)", {skip}, () => {
  let g = H.state({hp: 20, ward: 3, wardTurn: 3}, {}, {actor: 1, turnPlayer: 1, turn: 3});
  g = H.runOps(g, [["dmg", 2]], "their hit");
  assert.equal(g.sides[0].hp, 20);
  assert.equal(g.sides[0].ward, 1, "the unspent prevention was not kept");
  g = H.runOps(g, [["dmg", 2]], "their next hit");
  assert.equal(g.sides[0].hp, 19, "the kept 1 did not prevent the next event");
  assert.equal(g.sides[0].ward, 0, "a pool reduced to 0 still stands");
});

test("a prevention exists before the event or replaces nothing (CR 6.4.2, 6.4.2a, 6.4.3, 6.5.5, 6.5.6)", {skip}, () => {
  let g = H.state({hp: 20}, {}, {actor: 1, turnPlayer: 1, turn: 3});
  g = H.runOps(g, [["dmg", 3]], "their hit");
  g = {...g, sides: g.sides.map((s, i) => i ? s : {...s, wardNext: [{n: 3, src: "late", ops: []}]})};
  assert.equal(g.sides[0].hp, 17, "a prevention made after the event replaced it retroactively");
  assert.equal(g.sides[0].wardNext.length, 1, "the late shield was spent on an event it never saw");
  g = H.runOps(g, [["dmg", 3]], "their next hit");
  assert.equal(g.sides[0].hp, 17, "the shield standing when the event came was not applied before it occurred");
});

test("a typed prevention stops only its type; an untyped one stops every type (CR 6.4.10c)", {skip}, () => {
  let g = H.state({hp: 20, awd: 2}, {}, {actor: 1, turnPlayer: 1, turn: 3});
  g = H.runOps(g, [["dmg", 2]], "their hit");
  assert.equal(g.sides[0].hp, 18, "an arcane-only prevention stopped physical damage");
  assert.equal(g.sides[0].awd, 2, "the arcane pool was spent on physical damage");
  g = H.state({hp: 20, ward: 2, wardTurn: 2}, {}, {actor: 1, turnPlayer: 1, turn: 3});
  g = H.runOps(g, [["arcane", 2]], "their spell");
  assert.equal(g.sides[0].hp, 20, "an untyped prevention let arcane damage through");
});

/* ---- TRIGGERED EFFECTS (P5b3, v8.13) ---------------------------------------------------------------------- */
const mk = (nm, p, uid) => Object.assign({}, H.card(nm, p), {uid});

test("a trigger made by the event it would answer does not trigger on it (CR 6.6.5a)", {skip}, () => {
  /* Malefic Incantation answers the attack action card's play with a Runechant. The Runechant prints "When you play
     an attack action card ... destroy this and deal 1 arcane damage": it did not exist when that play happened. */
  H.db();
  let n = H.state({name: "Viserai", res: 9, ap: 9, hand: [mk("Brutal Assault", 1, "a1")],
                   board: [{card: mk("Malefic Incantation", 1, "mi1"), kind: "aura", spent: false, uid: "mi1"}],
                   counters: {mi1: {verse: 3}}, deck: [{uid: "f1", name: "F1"}]},
                  {name: "Them", hp: 20, deck: [{uid: "d2", name: "T"}]},
                  {actor: 0, turnPlayer: 0, seed: "cr66", turn: 3});
  n = {...n, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  assert.equal(n.sides[0].counters.mi1.verse, 2, "the clock ticked for the play");
  assert.equal((n.sides[0].board || []).filter(b => b.card.name === "Runechant").length, 1, "the Runechant was made");
  assert.equal(n.sides[1].hp, 20, "the new Runechant answered the play that made it");
});

test("a delayed trigger waits for its phase, fires once, and is gone (CR 6.6.3, 6.6.3a)", {skip}, () => {
  H.db();
  const scowl = mk("Sadistic Scowl", 1, "sc");
  let g = H.state({res: 9, ap: 1}, {hand: [vanilla("h1"), vanilla("h2")]}, {turn: 3, actor: 0, turnPlayer: 0});
  g = H.execute(g, scowl, "hand");
  assert.equal(g.sides[1].intimidated.length, 1, "the card waits face-down");
  assert.equal(g.sides[1].hand.length, 1);
  g = E.beginEndPhase(g, 0).game;
  assert.equal(g.sides[1].hand.length, 2, "the beginning of the end phase returned it");
  assert.deepEqual(g.sides[1].intimidated, [], "triggered, the effect is spent");
  g = E.beginEndPhase(g, 0).game;
  assert.equal(g.sides[1].hand.length, 2, "a second end phase returns nothing more");
});
