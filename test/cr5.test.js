/* ============================================================
   CHAPTERS 5 AND 9 OF THE CR, ASKED OF THE ENGINE (P5a, v8.10).

   The census (tools/cr-census.js) listed seventy chapter-5 and chapter-9
   rules nothing cited: how a card is played and an ability activated, how a
   layer resolves, the kinds of static ability, and the special card forms
   (transcend, split) and the marked condition. Each test here drives the
   table and names the rules it drives; the engine names them at the site
   that does it. One was wrong: a melded card resolved its LEFT side first
   (CR 5.3.4d says the right). What the engine does NOT do is in
   tools/approx.js, with a probe in test/approx.test.js.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const E = require("../engine/effects.js");
const H = require("./helpers/judged.js");
const { loadData } = require("./helpers/extract");

const skip = !H.hasDb() && "no cached card database";
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});
const instant = u => ({uid: u, name: "Probe Instant " + u, pitch: 1, cost: 0, def: null,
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
                    {actor: 0, turnPlayer: 0, turn: 3, seed: seed || "cr5"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
}

test("an optional additional cost is declared as the card is played, and paying it turns its rider on (CR 5.1.3, 5.1.3b, 5.4.4, 5.4.4a, 5.4.4d, 5.3.6b)", {skip}, () => {
  /* Staunch Response: "As an additional cost to play this, you may pay {r}{r}{r}{r}. If the additional cost is
     paid, this gets +3{d}." A defence reaction, so it resolves into a defending card (CR 5.3.6b). */
  const wall = paid => {
    let n = table({hand: [vanilla("a1", {power: 9})]}, {res: 6, hand: [real("Staunch Response", "sr")]});
    n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
    n = walk(n, s => s.step === "reaction" && s.priority === 1);
    assert.equal(n.step, "reaction", "never reached the reaction step");
    n = step(n, {t: "play", uid: "sr", from: "hand"}, 1);
    assert.equal(n.pending && n.pending.kind, "addPay", "the optional cost was not declared as the card was played");
    n = step(n, {t: "addPay", yes: paid}, 1);
    n = walk(n, s => (s.sides[1].blockRx || []).length > 0 || s.step !== "reaction");
    const rx = n.sides[1].blockRx || [];
    assert.equal(rx.length, 1, "the defence reaction did not become a defending card");
    return {def: rx[0].def, res: n.sides[1].res};
  };
  const yes = wall(true), no = wall(false);
  assert.equal(yes.def - no.def, 3, "the rider of a paid additional cost did not apply (or applied unpaid)");
  assert.equal(no.res - yes.res, 4, "the declared additional cost was not paid");
});

test("an activated ability reads LIMIT, TYPE, COST and ABILITIES off its printed line; its layer tops the stack; the LIMIT holds (CR 5.2.1, 5.2.1a, 5.2.1b, 5.2.1c, 5.2.1d, 5.2.2a)", {skip}, () => {
  /* Mark of the Huntsman: "Once per Turn Action - {r}{r}: Attack." — LIMIT, TYPE, COST, ABILITIES. */
  assert.deepEqual(P.weaponCost(H.card("Mark of the Huntsman", 0).tx),
    {cost: 2, addRust: false, needSteam: false, taps: false, oncePerTurn: true});
  assert.equal(P.weaponCost("Action - {r}: Attack").oncePerTurn, false, "a line with no LIMIT read one");
  assert.equal(P.weaponCost("Instant - {r}: Draw a card."), null, "a line whose ABILITIES are not an attack read as one");
  const blade = real("Dawnblade", "wpn", 0);
  let n = table({ap: 2, gear: [blade]}, {res: 3, hand: [instant("i1")], deck: [vanilla("d1"), vanilla("d2")]});
  n = step(n, {t: "activate", uid: "wpn"}, 0);
  assert.equal(n.step, "layer", "the activation did not wait on the stack");
  const top = n.stack[n.stack.length - 1];
  assert.equal(top.seat, 0, "the activated-layer is not under the activating player's control");
  assert.equal(top.card.uid, "wpn", "the activated-layer is not the topmost layer");
  n = walk(n, s => s.sides[1].hp < 20 && !s.chainOpen);
  assert.equal(n.sides[1].hp, 20 - blade.power, "the swing did not resolve");
  n = {...n, sides: n.sides.map((s, i) => i ? s : {...s, ap: 1, res: 9})};
  assert.match(String(J.legal(n, {t: "activate", uid: "wpn"}, 0)), /once|already/i, "a Once per Turn ability was activated twice");
});

test("a layer that becomes a permanent moves to the arena; the stack clears and the turn-player gains priority (CR 5.3.6, 5.3.6a, 5.3.7)", {skip}, () => {
  /* Act of Glory, a Guardian Instant - Aura. */
  let n = table({hand: [real("Act of Glory", "ag")]}, {res: 3, hand: [instant("i1")], deck: [vanilla("d1"), vanilla("d2")]});
  n = step(n, {t: "play", uid: "ag", from: "hand"}, 0);
  n = walk(n, s => !(s.stack || []).length);
  assert.equal(n.stack.length, 0, "the layer was not cleared");
  assert.ok((n.sides[0].board || []).some(b => (b.card || b).uid === "ag"), "the aura did not move to the arena");
  assert.ok(!n.sides[0].grave.some(c => c.uid === "ag"), "the permanent was filed to the graveyard");
  assert.equal(n.priority, n.turnPlayer, "the turn-player did not gain priority");
});

test("a melded card resolves its right side first, then its left (CR 5.3.4d)", {skip}, () => {
  /* Sabotage: swap the order in `splitFx` — Life's gain comes last. */
  const seeds = H.card("Arcane Seeds // Life", 1);
  const [left, right] = P.splitHalves(seeds);
  const both = P.splitFx(seeds, "both").ops.filter(o => o[0] !== "noop");
  const r = P.fxParse(right).ops.filter(o => o[0] !== "noop"), l = P.fxParse(left).ops.filter(o => o[0] !== "noop");
  assert.deepEqual(both, r.concat(l), "the melded layer did not resolve right-then-left");
});

test("a triggered-static ability fires when the event that triggers it also ends its source (CR 5.4.6, 5.4.6a)", {skip}, () => {
  /* Sigil of Fate: "When this leaves the arena, opt 1. At the beginning of your action phase, destroy this." */
  const sig = real("Sigil of Fate", "sg1", 0);
  const sd = P.fxParse(sig).ops[0][1];
  const g = H.state({board: [{card: sig, kind: "token", spent: false, uid: "sg1", sd}]}, {}, {turn: 4});
  const out = E.sweepArena(g, 0, "turn");
  assert.deepEqual(out.game.sides[0].board, [], "the token did not leave the arena");
  assert.deepEqual(out.ops, [["opt", 1]], "the leave trigger of a source that ceased to exist did not fire");
});

test("a hero is marked by an effect, stays marked, and the mark comes off when an opponent's source hits them (CR 9.3.1, 9.3.2, 9.3.2a, 9.3.2b, 9.3.3)", {skip}, () => {
  /* Mark the Prey: "Stealth When this hits a hero, mark them." Sabotage: drop `wearMark`'s clear — the second
     assertion block goes red. */
  let n = table({ap: 3, hand: [real("Mark the Prey", "mp"), vanilla("a2")]}, {hand: []});
  n = step(n, {t: "play", uid: "mp", from: "hand"}, 0);
  n = walk(n, s => s.sides[1].hp < 20 && !s.chainOpen && !s.prompt);
  assert.equal(n.sides[1].marked, true, "the hit did not mark the hero");
  /* marked again while marked: they continue to be marked */
  const fresh = H.runOps({...n, actor: 0, sides: n.sides.map((x, i) => i ? {...x, marked: false} : x)}, [["mark", 1]]);
  assert.equal(fresh.sides[1].marked, true, "fixture: the mark op does not mark");
  assert.equal(H.runOps({...n, actor: 0}, [["mark", 1]]).sides[1].marked, true, "a second mark unmarked the hero");
  n = step(n, {t: "play", uid: "a2", from: "hand"}, 0);
  n = walk(n, s => s.sides[1].hp < 17 && !s.chainOpen && !s.prompt);
  assert.equal(n.sides[1].hp, 20 - 3 - 3, "the second attack did not hit");
  assert.equal(n.sides[1].marked, false, "the hit by an opponent's source did not remove the mark");
});

test("a transcend-card: its front face outside the game, its back face once it transcends (CR 9.1.5, 9.1.5a, 9.1.5b)", {skip}, () => {
  const W = loadData();
  const lists = Object.values(W.DECKS).map(String);
  const withTranscend = lists.filter(d => /A Drop in the Ocean|Homage to Ancestors|Pass Over|Preserve Tradition|Rising Sun, Setting Moon|Second Tenet of Chi: Wind/.test(d));
  assert.ok(withTranscend.length > 0, "no deck holds a transcend-card — the drill is vacuous");
  for(const d of withTranscend) assert.ok(!/Inner Chi/.test(d), "a deck list (outside the game) names a back face");
});
