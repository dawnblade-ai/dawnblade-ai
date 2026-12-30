/* ============================================================
   ARCANE DAMAGE — the one place a hero takes it. (v2.74)

   Before this version there was no such place, and the cost was FOUR dead
   mechanics rather than one. Driven against the pre-fix engine, five
   arcane damage through arcane ward 3 AND Pyroglyphic shield 3 dealt
   five: `awd` and `arcShield` were written by the parser, stored on the
   side, rendered as pips on the hero row — and never once read. Arcane
   Barrier (21 pieces of iron across ALL FIFTEEN heroes) and Spellvoid
   were filed `noop` with the reason "stops arcane damage — the dummy
   throws only fists", another fact about the training prop that expired
   in v2.71. Thirty pool cards deal arcane damage across six heroes and
   nothing could stop any of it.

   NO TOOL IN THIS PROJECT COULD SEE THAT. Every affected card reads tier
   `full` — the text was read correctly and then never charged — and the
   fairness sweep is deliberately one-sided towards cards that are too
   STRONG, while this was every defence being too weak.

   RULINGS (user, 2026-08-14):
     Arcane Barrier N — triggers when a hero is THREATENED with arcane
       damage. Its controller is prompted to pay N; if they do, N is
       subtracted. The payment is the FULL N even when that exceeds the
       damage (Arcane Barrier 2 costs 2 to prevent 1). The piece survives.
       EVERY instance triggers.
     Spellvoid N — same trigger, but the cost is the permanent: destroy it
       and subtract N. No resources.

   ASSERTIONS ARE ON LIFE, RESOURCES AND ZONES. Never on log prose.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const P = require("../engine/parser.js");
const C = require("../engine/cards.js");
const GM = require("../engine/game.js");
const PR = require("../engine/prompts.js");
const E = require("../engine/effects.js");
const H = require("./helpers/judged.js");
const J = H.J;
const { loadData } = require("./helpers/extract.js");

const skip = !H.hasDb() && "no cached card database";
const DB = () => H.db();
const gear = (nm, uid) => ({...H.card(nm, 0), uid});
const game = (a, b) => H.state(a, b, {seed: "arc"});

/* Five arcane at seat 1, and whatever prompt that leaves queued. */
const bolt = (defender, amount) =>
  H.runOps(game({}, defender), [["arcane", amount == null ? 5 : amount]], "Ice Bolt");

/* …and the ANSWER, through the reducer's own prompt actions (v2.80).
   This used to hand-roll the loop — buildPrompt, toggle, applyPrompt,
   charge the pay, re-run the ops at the asked side — which is a third
   copy of a flow judge.js and the trainer already have, and the copy
   most likely to be forgiving: it charged `r.pay` itself, so a reducer
   that never charged would have looked identical here. */
function answer(n, pickIdx){
  let g = J.openPrompt(n);
  assert.ok(g.prompt, "nothing was queued to answer");
  const side = g.prompt.side;
  const send = a => {
    const out = J.reduce(g, a, side);
    assert.equal(out.error, null, a.t + " was refused: " + out.error);
    g = out.state;
  };
  const live = g.prompt;
  pickIdx.forEach(i => send({t: "promptSel", i}));
  const chosen = g.prompt;
  send({t: "promptConfirm"});
  return {game: g, live, chosen};
}

/* ---- THE DEAD MECHANICS, NOW ALIVE ------------------------------------ */

test("arcane ward is a POOL, and it drains", {skip}, () => {
  const out = bolt({awd: 3});
  assert.equal(out.sides[1].hp, 18, "5 arcane, 3 warded — before v2.74 this dealt the full 5");
  assert.equal(out.sides[1].awd, 0, "the pool is spent");
  const big = bolt({awd: 9});
  assert.equal(big.sides[1].hp, 20, "nothing gets through");
  assert.equal(big.sides[1].awd, 4, "and only what was needed is spent");
});

test("Pyroglyphic's shield is PER SOURCE, and does not drain", {skip}, () => {
  const out = bolt({arcShield: 3});
  assert.equal(out.sides[1].hp, 18);
  assert.equal(out.sides[1].arcShield, 3,
    "it stands against EVERY source — draining it would make it one pool, which is the " +
    "distinction its own ruling turns on");
});

test("the free shield is spent BEFORE the draining pool", {skip}, () => {
  const out = bolt({arcShield: 3, awd: 3});
  assert.equal(out.sides[1].hp, 20, "3 shielded, the remaining 2 warded");
  assert.equal(out.sides[1].awd, 1,
    "only 2 of the ward is spent. Reversing the order would burn a limited pool while a " +
    "renewable prevention sat unused — strictly worse for the defender, and nothing asks for it");
  assert.equal(out.sides[1].arcShield, 3);
});

/* ---- READING THE TWO KEYWORDS ----------------------------------------- */

test("Arcane Barrier and Spellvoid are read off REAL cards, with their numbers", {skip}, () => {
  const hood = gear("Nullrune Hood", "g1");
  assert.deepEqual(hood.kw, ["Arcane Barrier 1"], "fixture drifted");
  assert.equal(P.arcaneBarrier(hood), 1);
  assert.equal(P.spellvoid(hood), 0, "it has no spellvoid — the two keywords are distinct");

  const wellies = gear("Aetherstorm Wellingtons", "g2");
  assert.equal(P.arcaneBarrier(wellies), 2, "the NUMBER is read, not assumed to be 1");

  const halo = gear("Halo of Illumination", "g3");
  assert.equal(P.spellvoid(halo), 2);
  assert.equal(P.arcaneBarrier(halo), 0);
});

test("an X amount is never a PRINTED number — it is the game's answer, or nothing", {skip}, () => {
  /* REFUSED UNTIL v4.75, and this drill said so. X is "the number of chain
     links you control": a live count the CALLER supplies (`links`), never a
     number read off the keyword — so `spellvoid` still answers null for it,
     and a caller that says nothing is offered the barrier alone. */
  const mask = gear("Mask of the Swarming Claw", "g4");
  assert.deepEqual(mask.kw, ["Arcane Barrier 1", "Spellvoid X"], "fixture drifted");
  assert.equal(P.spellvoid(mask), null, "X was read as a printed number");
  assert.equal(P.arcaneBarrier(mask), 1, "and it keeps the barrier it prints");
  assert.deepEqual(P.arcaneSoaks({gear: [mask]}).map(s => s.kind), ["barrier"],
    "a caller that names no link count was offered a Spellvoid");
  assert.deepEqual(P.arcaneSoaks({gear: [mask]}, {links: 2}).map(s => s.kind + " " + s.amount),
    ["spellvoid 2", "barrier 1"], "the game's count was not offered");
});

test("a DESTROYED piece protects nothing", {skip}, () => {
  const dead = {...gear("Nullrune Hood", "g1"), destroyed: true};
  assert.deepEqual(P.arcaneSoaks({gear: [dead]}), [],
    "equipment WEARS rather than leaving, so a spent piece still sits in sd.gear");
  const out = bolt({gear: [dead], res: 3});
  assert.equal(out.sides[1].hp, 15, "and the damage lands in full");
  assert.equal((out.promptQ || []).length, 0, "with nothing to ask");
});

/* ---- THE DEFERRAL ----------------------------------------------------- */

test("a soak DEFERS the damage — it does not land and then get refunded", {skip}, () => {
  const out = bolt({gear: [gear("Nullrune Hood", "g1")], res: 3});
  assert.equal(out.sides[1].hp, 20,
    "prompts are drained AFTER the action resolves, so damage applied at its own site " +
    "would arrive before the hero was ever asked — the prevention would come after the " +
    "damage it prevents");
  assert.equal(out.promptQ.length, 1);
  assert.equal(out.promptQ[0].tag, "soak");
  assert.equal(out.promptQ[0].side, 1, "addressed to the THREATENED hero, not the attacker");
  assert.equal(out.promptQ[0].amount, 5);
});

test("declining takes the full hit", {skip}, () => {
  const {game: g} = answer(bolt({gear: [gear("Nullrune Hood", "g1")], res: 3}), []);
  assert.equal(g.sides[1].hp, 15, "all 5");
  assert.equal(g.sides[1].res, 3, "and nothing is spent");
  assert.equal(g.sides[1].gear.filter(x => !x.destroyed).length, 1, "nor is any iron given up");
  assert.equal(g.prompt, null, "and the sheet is gone — a soak answered is not a soak pending");
});

test("paying an Arcane Barrier prevents its number and charges its cost (CR 8.3.8)", {skip}, () => {
  const {game: g} = answer(bolt({gear: [gear("Nullrune Hood", "g1")], res: 3}), [0]);
  assert.equal(g.sides[1].hp, 16, "5 arcane, 1 prevented");
  assert.equal(g.sides[1].res, 2, "1 resource spent");
  assert.equal(g.sides[1].gear.filter(x => !x.destroyed).length, 1,
    "the piece SURVIVES — that is what separates a barrier from a spellvoid");
});

test("EVERY instance triggers — two pieces are two separate offers", {skip}, () => {
  const n = bolt({gear: [gear("Nullrune Hood", "g1"), gear("Nullrune Robe", "g2")], res: 3});
  assert.equal(n.promptQ[0].options.length, 2, "both are offered");
  const {game: g} = answer(n, [0, 1]);
  assert.equal(g.sides[1].hp, 17, "2 prevented");
  assert.equal(g.sides[1].res, 1, "2 paid");
});

test("Spellvoid destroys the permanent and costs no resources", {skip}, () => {
  const n = bolt({gear: [gear("Halo of Illumination", "gh")], res: 0});
  assert.equal(n.promptQ[0].options[0].cost, 0,
    "always affordable — the cost is the iron, not an {r}");
  const {game: g} = answer(n, [0]);
  assert.equal(g.sides[1].hp, 17, "2 prevented");
  assert.equal(g.sides[1].res, 0);
  /* The piece is DESTROYED, asserted on the gear rather than on the op
     that was going to destroy it — an op in a returned list is an
     intention, and this file's whole subject is the gap between a
     prevention being decided and it being applied. */
  assert.equal(g.sides[1].gear.filter(x => !x.destroyed).length, 0);
  /* AND IT LEAVES THE ZONE (v4.79). Until then a destroyed piece sat in the
     gear zone flagged until its controller's end phase; it is filed to the
     graveyard the moment it is destroyed now, as the CR files any destroyed
     permanent. */
  assert.ok(H.filed(g.sides[1], "gh"), "and it is filed to the graveyard, turn-stamped");
});

test("a barrier costs its FULL number even to prevent less", {skip}, () => {
  /* RULING: "Arcane Barrier 2 would cost 2 to prevent 1." Charging only
     what was used would make the keyword strictly better than printed. */
  const n = bolt({gear: [gear("Aetherstorm Wellingtons", "g1")], res: 4}, 1);
  const {game: g} = answer(n, [0]);
  assert.equal(g.sides[1].hp, 20, "the 1 damage is fully prevented");
  assert.equal(g.sides[1].res, 2, "and 2 was paid for it, not 1");
});

test("a hero cannot select more barriers than they can reach", {skip}, () => {
  const n = bolt({gear: [gear("Nullrune Hood", "g1"), gear("Nullrune Robe", "g2"),
                         gear("Nullrune Boots", "g3")], res: 1});
  let live = PR.buildPrompt(n, n.promptQ[0]);
  assert.equal(live.options.length, 3, "all three trigger");
  assert.equal(live.avail, 1);
  live = [0, 1, 2].reduce((p, i) => PR.promptToggleSel(p, i), live);
  assert.equal(live.sel.length, 1,
    "without a budget check the trainer's Math.max(0, res - pay) would clamp the payment " +
    "to zero and soak three for free");
});

test("pitching is on demand — a hand counts toward what a hero can reach", {skip}, () => {
  const n = bolt({gear: [gear("Nullrune Hood", "g1")], res: 0,
                  hand: [{uid: "h1", name: "blue thing", pitch: 3}]});
  assert.equal(n.promptQ.length, 1,
    "a hero hit on someone else's turn has no other way to find an {r} (RULING 2026-08-01)");
  /* Read off the BUILT sheet, not the queued spec: the spec deliberately
     carries no `avail`, because a figure frozen at queue time is stale by
     the second of three Runechant soaks. See the drill below. */
  assert.equal(PR.buildPrompt(n, n.promptQ[0]).avail, 3);
  const bare = bolt({gear: [gear("Nullrune Hood", "g1")], res: 0});
  assert.equal((bare.promptQ || []).length, 0, "with nothing to reach, nothing is asked");
  assert.equal(bare.sides[1].hp, 15, "and the damage lands rather than hanging");
});

test("no soakable iron means no sheet AND no lost damage", {skip}, () => {
  const out = bolt({gear: [gear("Ironrot Helm", "g1")], res: 5});
  assert.equal((out.promptQ || []).length, 0, "Ironrot prints neither keyword");
  assert.equal(out.sides[1].hp, 15,
    "the hit must land immediately — a deferral with no prompt to drain it is damage that " +
    "never arrives");
});

/* ---- EACH RUNECHANT IS ITS OWN SOURCE --------------------------------- */

test("three Runechants are three separate threats, not one pooled hit", {skip}, () => {
  /* SWUNG FOR REAL. The runechants pop at DECLARATION — the triggered
     ability goes on the stack above the attack that triggered it, so the
     arcane resolves before the attack's own damage and before the defend
     step. That ordering is a property of the play path, so a drill that
     calls `execute` straight cannot see it. */
  const tokRune = i => ({card: {...H.card("Runechant", 0), uid: "r" + i},
                         kind: "aura", spent: false, uid: "r" + i});
  /* THE ATTACK MUST DO NOTHING OF ITS OWN (v4.08). This drill used
     Vexing Malice, and once its bare "when this attacks" started firing
     at DECLARATION — where the printed trigger says it fires — the card
     opened a FOURTH soak sheet of its own and the count moved. A fixture
     whose card does two things has tested neither (v3.26); a vanilla
     attack leaves only the runechants to measure. */
  const atk = {...H.card("Brutal Assault", 3), uid: "a1"};
  assert.deepEqual(P.fxParse(atk).onAtk || [], [], "fixture: the probe attack has a trigger of its own");
  let g = H.state({res: 9, hand: [atk], board: [tokRune(1), tokRune(2), tokRune(3)]},
                  {gear: [gear("Nullrune Hood", "g1")], res: 9},
                  {actor: 0, turnPlayer: 0, seed: "arc"});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  const out = J.reduce(g, {t: "play", uid: "a1", from: "hand"}, 0);
  assert.equal(out.error, null, "the swing was refused: " + out.error);
  const n = out.state;

  assert.equal(P.runeCount(n.sides[0]), 0, "all three pop");
  /* THE FIRST IS ALREADY BEING ASKED (v4.80). A sheet queued by the
     declaration opens at the declaration, so one soak is live and two wait
     behind it. Until v4.80 all three sat in the queue until the damage step,
     which this drill could not see because it only counted the queue. */
  assert.equal(n.prompt && n.prompt.tag, "soak", "the first soak is asked in the attack step");
  const soaks = [n.prompt, ...(n.promptQ || [])].filter(p => p && p.tag === "soak");
  assert.equal(soaks.length, 3,
    "Pyroglyphic prevents per SOURCE and Arcane Barrier triggers per threat, so three " +
    "Runechants are three 1-point threats a hero may answer three times. Pooling them " +
    "would push more damage through than the cards print.");
  assert.deepEqual(soaks.map(p => p.amount), [1, 1, 1]);
  assert.deepEqual(soaks.map(p => p.side), [1, 1, 1], "and every one is the DEFENDER's call");
  assert.equal(n.step, "attack", "the attack is on the chain, not resolved — the arcane went first");
});

test("the queued arcane is not left hanging — it reaches the hero", {skip}, () => {
  /* A DEFERRAL WITH NOBODY TO DRAIN IT IS DAMAGE THAT NEVER ARRIVES, and
     three sheets queued at declaration are three chances to lose it. The
     drill above proves they were offered; this one plays the link out and
     proves they were paid for or taken. */
  const tokRune = i => ({card: {...H.card("Runechant", 0), uid: "r" + i},
                         kind: "aura", spent: false, uid: "r" + i});
  const atk = {...H.card("Brutal Assault", 3), uid: "a1"};   /* vanilla — see above (v4.08) */
  let g = H.state({res: 9, hand: [atk], board: [tokRune(1), tokRune(2), tokRune(3)]},
                  {gear: [], res: 0}, {actor: 0, turnPlayer: 0, seed: "arc"});
  g = {...g, phase: "action", step: "layer", priority: 0, passed: []};
  let n = J.reduce(g, {t: "play", uid: "a1", from: "hand"}, 0).state;
  assert.equal(n.sides[1].hp, 17,
    "no iron and no resources, so there is nothing to ask and all three land at once — " +
    "the un-soakable path applies immediately rather than queueing a sheet nobody can answer");
  assert.equal((n.promptQ || []).filter(p => p.tag === "soak").length, 0);
});

/* ---- SEAT 1 CAN ANSWER ------------------------------------------------ */

test("seat 1's soak policy spends spellvoid free, and never overpays", {skip}, () => {
  const opts = [
    {uid: "a", name: "Halo", kind: "spellvoid", amount: 2, cost: 0},
    {uid: "b", name: "Hood", kind: "barrier", amount: 1, cost: 1}
  ];
  const sel = E.soakPolicy({amount: 5, avail: 9, options: opts}, {hp: 20});
  assert.deepEqual(sel, [0, 1], "both are worth taking against 5 incoming");

  /* A barrier that costs more than the damage is worth is declined... */
  const dear = [{uid: "c", name: "Wellies", kind: "barrier", amount: 2, cost: 2}];
  assert.deepEqual(E.soakPolicy({amount: 1, avail: 9, options: dear}, {hp: 20}), [],
    "2 resources to stop 1 damage is a bad deal, and a seat that takes every deal drains " +
    "itself — the same lesson that made both seats block 41 of 41 attacks");
  /* …unless it is lethal, where nothing in hand is worth more than living. */
  assert.deepEqual(E.soakPolicy({amount: 1, avail: 9, options: dear}, {hp: 1}), [0],
    "at lethal it pays whatever it takes");
});

test("seat 1's policy stops once the damage is covered, and respects its budget", {skip}, () => {
  const three = [
    {uid: "a", name: "A", kind: "barrier", amount: 1, cost: 1},
    {uid: "b", name: "B", kind: "barrier", amount: 1, cost: 1},
    {uid: "c", name: "C", kind: "barrier", amount: 1, cost: 1}
  ];
  assert.deepEqual(E.soakPolicy({amount: 2, avail: 9, options: three}, {hp: 20}), [0, 1],
    "two is enough for 2 damage — the third would be paid for nothing");
  assert.deepEqual(E.soakPolicy({amount: 3, avail: 1, options: three}, {hp: 20}), [0],
    "and it never spends what it cannot reach");

  /* THE "ALREADY COVERED" GUARD NEEDS ITS OWN CASE, and finding that out
     is what the sabotage pass is for: deleting the guard broke nothing
     above, because for BARRIERS the bad-deal check happens to catch the
     same thing. Spellvoid skips that check entirely — it costs no
     resources — so only this shape holds the guard. Destroying a second
     piece of iron to prevent damage that is already fully prevented is
     pure loss, and it is the shape that makes a seat spend everything on
     everything. */
  const twoVoids = [
    {uid: "a", name: "Halo", kind: "spellvoid", amount: 2, cost: 0},
    {uid: "b", name: "Ebon", kind: "spellvoid", amount: 2, cost: 0}
  ];
  assert.deepEqual(E.soakPolicy({amount: 2, avail: 9, options: twoVoids}, {hp: 20}), [0],
    "the first covers all 2 — the second would destroy a piece of iron for nothing");
  assert.deepEqual(E.soakPolicy({amount: 4, avail: 9, options: twoVoids}, {hp: 20}), [0, 1],
    "and it does take both when both are needed, so the drill cannot pass by refusing everything");

  /* At LETHAL the bad-deal check is skipped, so the guard is the only
     thing stopping it emptying the whole rack. */
  const dearPair = [
    {uid: "a", name: "W1", kind: "barrier", amount: 3, cost: 3},
    {uid: "b", name: "W2", kind: "barrier", amount: 3, cost: 3}
  ];
  assert.deepEqual(E.soakPolicy({amount: 3, avail: 9, options: dearPair}, {hp: 1}), [0],
    "one is enough even when it is dying — the second is 3 resources for nothing");
});

test("the policy is DETERMINISTIC and touches no rng", {skip}, () => {
  const opts = [{uid: "b", name: "B", kind: "barrier", amount: 1, cost: 1},
                {uid: "a", name: "A", kind: "barrier", amount: 1, cost: 1}];
  const a = E.soakPolicy({amount: 9, avail: 9, options: opts}, {hp: 20});
  const b = E.soakPolicy({amount: 9, avail: 9, options: opts}, {hp: 20});
  assert.deepEqual(a, b, "two peers and a replay must decide identically");
  const src = fs.readFileSync(path.join(__dirname, "..", "engine", "effects.js"), "utf8");
  const body = src.match(/function soakPolicy\(live, sd, opt\)\{[\s\S]*?\n\}/);
  assert.ok(body, "soakPolicy moved — re-anchor this drill");
  assert.ok(!/rng/i.test(body[0]),
    "consuming the seeded stream would shift every later shuffle, so a replay would diverge");
});

test("arcaneSoaks is a TOTAL order — ties broken on uid", {skip}, () => {
  const a = P.arcaneSoaks({gear: [gear("Nullrune Robe", "zz"), gear("Nullrune Hood", "aa")]});
  assert.deepEqual(a.map(s => s.uid), ["aa", "zz"],
    "an unordered list of two equal pieces is a desync waiting to happen");
});

/* ---- THE CENSUS, PINNED ----------------------------------------------- */

test("every one of the 15 heroes has arcane defence available", {skip}, () => {
  const W = loadData();
  const missing = [];
  for(const h of W.HEROES){
    const d = GM.parseDeck(W.DECKS[h.k]);
    const any = d.gear.some(e => {
      const c = C.resolveEntry(DB(), e, null);
      return P.arcaneBarrier(c) || P.spellvoid(c);
    });
    if(!any) missing.push(h.k);
  }
  assert.deepEqual(missing, [],
    "this is why it is a rule and not a card: 21 unique pieces, and no hero in the pool " +
    "is without one. It was a noop for all of them.");
});

/* ---- FOUND BY PLAYING, NOT BY A DRILL --------------------------------- */

test("avail is computed when the SHEET IS RAISED, not when the spec is queued", {skip}, () => {
  /* Three Runechants queue three soaks off ONE attack. Answering the first
     one pitches, so an `avail` frozen at queue time is already wrong by
     the second sheet — and wrong in the dangerous direction: it offers a
     barrier the hero can no longer reach, the payment fails, and the
     prevention fires unpaid. That is the v2.04 free-ability bug again. */
  /* Drive the REAL queue — an earlier version of this drill built its own
     spec and so proved only that the fixture was well-formed. */
  const n = bolt({gear: [gear("Nullrune Hood", "g1")], res: 0,
                  hand: [{uid: "h1", name: "blue", pitch: 3}]}, 1);
  const spec = n.promptQ[0];
  assert.equal(spec.avail, undefined,
    "the spec arcaneHit queues must NOT carry a frozen figure");
  assert.equal(PR.buildPrompt(n, spec).avail, 3, "read off the live hand instead");

  /* now the hand is gone — the very next sheet must see that */
  const spent = {...n, sides: [n.sides[0], {...n.sides[1], hand: []}]};
  assert.equal(PR.buildPrompt(spent, spec), null,
    "with nothing left to pitch there is nothing to ask, so the damage lands instead of " +
    "offering a barrier that cannot be paid for");
});

test("a soak the hero cannot pay for is not offered at all", {skip}, () => {
  const n = bolt({gear: [gear("Aetherstorm Wellingtons", "g1")], res: 1});
  assert.equal((n.promptQ || []).length, 0,
    "Arcane Barrier 2 on 1 reachable resource is not a choice, it is a dead sheet whose " +
    "only exit is decline");
  assert.equal(n.sides[1].hp, 15, "and the damage lands rather than hanging on a prompt");
});


/* ---- THE BARRIER'S PITCH IS THE PAYER'S (v7.33, J23) -------------------
   "Nullrune activation did not give me the choice of what is pitched": a soak answer the seat could not pay from
   floating resources was paid inside `applyAnswer` by `autoPitch`, which chose the card. At a person's seat
   (`askPitch`) the answer now waits on the ordinary payment, the same sheet as a card's cost. Sabotage: make
   `judge.soakOwed` return null — the confirm auto-pitches, no payment opens. */
test("a person's barrier opens the pay sheet, and pitches the card THEY chose (J23)", {skip}, () => {
  const hand = [{uid: "b1", name: "Blue Probe", pitch: 3, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""},
                {uid: "r1", name: "Red Probe", pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
  const n = bolt({gear: [gear("Nullrune Hood", "g1")], res: 0, hand, askPitch: true}, 1);
  let g = J.openPrompt(n);
  assert.ok(g.prompt && g.prompt.tag === "soak", "the barrier sheet opens");
  g = J.reduce(g, {t: "promptSel", i: 0}, 1).state;
  const c = J.reduce(g, {t: "promptConfirm"}, 1);
  assert.equal(c.error, null, "the confirm was refused: " + c.error);
  g = c.state;
  assert.ok(g.pending && g.pending.kind === "pay" && g.pending.seat === 1, "the payment is the payer's to make");
  assert.deepEqual(g.sides[1].hand.map(x => x.uid), ["b1", "r1"], "nothing was pitched for them");
  assert.equal(g.sides[1].hp, 20, "and the damage still waits on the answer");
  assert.ok(J.legal(g, {t: "pass"}, 0), "nothing else moves while the payment is open");
  g = J.reduce(g, {t: "paySel", uid: "r1"}, 1).state;
  const pc = J.reduce(g, {t: "payConfirm"}, 1);
  assert.equal(pc.error, null, "the payment was refused: " + pc.error);
  g = pc.state;
  assert.deepEqual(g.sides[1].pitch.map(x => x.uid), ["r1"], "the card THEY chose is pitched");
  assert.deepEqual(g.sides[1].hand.map(x => x.uid), ["b1"], "the other stays in hand");
  assert.equal(g.sides[1].hp, 20, "the barrier prevented the point");
  assert.ok(!g.pending && !g.prompt, "nothing is left open");
});

test("a cancelled barrier payment puts the sheet back, and taking none lands the damage (J23)", {skip}, () => {
  const hand = [{uid: "r2", name: "Red Probe Two", pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
  let g = J.openPrompt(bolt({gear: [gear("Nullrune Hood", "g1")], res: 0, hand, askPitch: true}, 1));
  g = J.reduce(g, {t: "promptSel", i: 0}, 1).state;
  g = J.reduce(g, {t: "promptConfirm"}, 1).state;
  /* the hub's cancel says what it undoes: the barrier choice, not "the play" (P16a) */
  assert.equal(require("../ui/panels.js").cancelWord(g.pending), "Back to the barriers");
  g = J.reduce(g, {t: "payCancel"}, 1).state;
  assert.ok(g.prompt && g.prompt.tag === "soak" && !g.pending, "the sheet is back");
  g = J.reduce(g, {t: "promptSel", i: 0}, 1).state;   /* untoggle */
  g = J.reduce(g, {t: "promptConfirm"}, 1).state;
  assert.equal(g.sides[1].hp, 19, "no barrier: the point lands");
  assert.deepEqual(g.sides[1].hand.map(x => x.uid), ["r2"], "and nothing was pitched");
});

test("a seat nobody holds (no askPitch) keeps the auto-pitch — the ladder does not move (J23's control)", {skip}, () => {
  const hand = [{uid: "r3", name: "Red Probe Three", pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
  const {game: g} = answer(bolt({gear: [gear("Nullrune Hood", "g1")], res: 0, hand}, 1), [0]);
  assert.ok(!g.pending, "no payment opens");
  assert.deepEqual(g.sides[1].pitch.map(x => x.uid), ["r3"], "the engine pitched, as before");
  assert.equal(g.sides[1].hp, 20);
});

/* ---- THE PAY SHEET'S PITCH IS THE PAYER'S TOO (Alpha M6, the J23 row) ---------------
   J23's cousin: a `pay` sheet ("you may pay {r}", "unless they pay {r}") counts the hand in its `avail`, and
   `applyAnswer` auto-pitched whatever floating resources did not cover — the engine chose a person's cards.
   At an `askPitch` seat Pay now opens the same payment as a card's cost. Sabotage: drop the `pay` branch of
   `judge.soakOwed` — the confirm auto-pitches and no payment opens. */
const tollDeck = () => [{uid: "pd", name: "Toll Deck Probe", pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
const payQ = (sd) => ({...game({}, {deck: tollDeck(), ...sd}), promptQ: [{tag: "pay", side: 1, src: "Probe Toll", cost: 2, ops: [["draw", 1]]}]});
test("a person's Pay opens the pay sheet and pitches the card THEY chose (M6, J23 row)", {skip}, () => {
  const hand = [{uid: "pb", name: "Blue Toll Probe", pitch: 3, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""},
                {uid: "pr", name: "Red Toll Probe", pitch: 1, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""},
                {uid: "py", name: "Yellow Toll Probe", pitch: 2, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
  let g = J.openPrompt(payQ({res: 0, hand, askPitch: true}));
  assert.ok(g.prompt && g.prompt.tag === "pay" && g.prompt.side === 1, "the pay sheet opens for seat 1");
  const deck0 = g.sides[1].deck.length;
  g = J.reduce(g, {t: "promptChoose", choice: "pay"}, 1).state;
  const c = J.reduce(g, {t: "promptConfirm"}, 1);
  assert.equal(c.error, null, "the confirm was refused: " + c.error);
  g = c.state;
  assert.ok(g.pending && g.pending.kind === "pay" && g.pending.seat === 1 && g.pending.need === 2, "the payment is the payer's to make");
  assert.deepEqual(g.sides[1].hand.map(x => x.uid), ["pb", "pr", "py"], "nothing was pitched for them");
  g = J.reduce(g, {t: "paySel", uid: "py"}, 1).state;
  const pc = J.reduce(g, {t: "payConfirm"}, 1);
  assert.equal(pc.error, null, "the payment was refused: " + pc.error);
  g = pc.state;
  assert.deepEqual(g.sides[1].pitch.map(x => x.uid), ["py"], "the card THEY chose is pitched (the engine's cheapest-first would differ)");
  assert.equal(g.sides[1].deck.length, deck0 - 1, "and the paid rider resolved");
  assert.equal(g.sides[1].res || 0, 0, "the 2 were spent");
  assert.ok(!g.pending && !g.prompt, "nothing is left open");
});
test("a cancelled Pay puts the sheet back; Decline pitches nothing; no askPitch keeps the auto-pitch (M6, J23 row)", {skip}, () => {
  const hand = () => [{uid: "q1", name: "Blue Toll Probe Two", pitch: 3, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""}];
  let g = J.openPrompt(payQ({res: 0, hand: hand(), askPitch: true}));
  g = J.reduce(g, {t: "promptChoose", choice: "pay"}, 1).state;
  g = J.reduce(g, {t: "promptConfirm"}, 1).state;
  assert.equal(require("../ui/panels.js").cancelWord(g.pending), "Back to the choice");
  g = J.reduce(g, {t: "payCancel"}, 1).state;
  assert.ok(g.prompt && g.prompt.tag === "pay" && !g.pending, "the sheet is back");
  g = J.reduce(g, {t: "promptChoose", choice: "decline"}, 1).state;
  g = J.reduce(g, {t: "promptConfirm"}, 1).state;
  assert.ok(!g.pending && !g.prompt, "declined: nothing open");
  assert.deepEqual(g.sides[1].hand.map(x => x.uid), ["q1"], "and nothing was pitched");
  /* the control: a seat nobody holds is paid for by the engine, as before */
  let a = J.openPrompt(payQ({res: 0, hand: hand()}));
  a = J.reduce(a, {t: "promptChoose", choice: "pay"}, 1).state;
  a = J.reduce(a, {t: "promptConfirm"}, 1).state;
  assert.ok(!a.pending, "no payment opens without askPitch");
  assert.deepEqual(a.sides[1].pitch.map(x => x.uid), ["q1"], "the engine pitched");
  /* and a person who can cover it from floating resources is not asked */
  let b = J.openPrompt(payQ({res: 2, hand: hand(), askPitch: true}));
  b = J.reduce(b, {t: "promptChoose", choice: "pay"}, 1).state;
  b = J.reduce(b, {t: "promptConfirm"}, 1).state;
  assert.ok(!b.pending && (b.sides[1].res || 0) === 0 && !(b.sides[1].pitch || []).length, "paid from the pool, nothing pitched");
  assert.deepEqual(b.sides[1].hand.map(x => x.uid), ["q1", "pd"], "and the rider drew");
});

/* ---- A DECLARED DEFENDER PAYS FOR NOTHING (J490, Gemini, v9.72) ---------------
   "When this defends, you may pay {r}. If you do, it gets +2{d}" (Brothers in Arms): the offer's reach summed the whole hand, the blockers on the chain with it. A person
   was told they could pay, opened a payment no card could make, and came back to the same question; a computer seat that nobody asks for its pitch got the +2{d} for
   nothing (7 of 123 paid offers in 272 games), and one that is asked went round for ever. CR 7.3.2d. */
test("an offer is not paid with cards that are already defending: no free price, no loop (J490)", {skip}, () => {
  const c = (uid, pitch) => ({uid, name: "Defending Payer " + uid, pitch, cost: 0, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""});
  for(const askPitch of [false, true]){
    let g = J.openPrompt(payQ({res: 0, hand: [c("d1", 3), c("d2", 3)], blockH: ["d1", "d2"], askPitch}));
    assert.equal(g.prompt.avail, 0, "nothing to pay with");
    assert.match(String(J.legal(g, {t: "promptChoose", choice: "pay"}, 1)), /cannot reach/);
    const deck0 = g.sides[1].deck.length; let n = 0;
    while(g.prompt || g.pending){ assert.ok(n++ < 6, "it goes round"); const r = J.reduce(g, require("../engine/sparring.js").act(g, 1), 1); assert.equal(r.error, null); g = r.state; }
    assert.equal(g.sides[1].deck.length, deck0, "the reward was not given away");
    assert.equal(J.openPrompt(payQ({res: 0, hand: [c("d1", 3), c("f1", 3)], blockH: ["d1"], askPitch})).prompt.avail, 3, "a free card still pays");
  }
});
