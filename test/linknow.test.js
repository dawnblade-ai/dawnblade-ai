/* test/linknow.test.js — THE BOARD'S FORECAST IS THE DAMAGE STEP'S OWN NUMBER (v7.38, testers J30 J24)
 *
 * J30 (boltyn): "V of the Vanguard should buff itself." It does — RULING (user, 2026-10-31), test/vanguardself.test.js —
 * and the damage step dealt 3 + the Light cards charged. But the board's "hit for" read `pend.total` plus the reaction
 * pumps, the power AS THE PLAY CHANGED IT, and every standing grant (`atkBuff`) is struck only in `linkPumps` at the
 * damage step: the tester watched a 3 and was hit for 5.
 *
 * J24 (kayo): "Blade Beckoner equips don't seem to get the +1 vs a weapon attack." The wall did (`strike` asks
 * `E.defendValue` with `weaponAttack`); the board badged the PRINTED / worn figure (`game.gearDef`).
 *
 * `judge.linkNow` runs the damage step's own pieces (`wallTally` + `linkPumps`) on a copy; `judge.defValueNow` asks
 * `defendValue` for one card against the open link. These drills drive the real reducer and ask both readers for
 * the number the damage then lands — on hands, life and zones, never the feed.
 */
const test = require("node:test");
const assert = require("node:assert");

const H = require("./helpers/judged.js");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const E = require("../engine/effects.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");

const gate = t => H.hasDb() ? t : { skip: true };
const ent = (maps, nm, p, uid) => ({...C.resolveEntry(maps, {name: nm, p, code: null, q: 1}), uid});
const HP = 40;

const seat = (maps, foeHand) => {
  P.fxReset();
  const hand = [ent(maps, "V of the Vanguard", 2, 1), ent(maps, "Bolt of Courage", 1, 2),
                ent(maps, "Take Flight", 1, 3), ent(maps, "Brutal Assault", 1, 4)];
  const g = H.state({name: "Boltyn", res: 20, ap: 4, hand},
                    {name: "Them", res: 9, hp: HP, hand: foeHand || []},
                    {turn: 3, actor: 0, turnPlayer: 0, seed: "linknow"});
  return {...g, phase: "action", step: "layer", priority: 0, passed: []};
};
const declare = (g, picks) => {
  let out = J.reduce(g, {t: "play", uid: 1, from: "hand"}, 0);
  assert.ok(!out.error, "V was refused: " + out.error);
  let s = out.state;
  while(s.pending && s.pending.kind === "charge"){
    const nx = picks.shift();
    out = J.reduce(s, nx == null ? {t: "charge"} : {t: "charge", uid: nx}, 0);
    assert.ok(!out.error, "a charge answer was refused: " + out.error);
    s = out.state;
  }
  return s;
};
/* pass until the step named, answering nothing else; `onDefend` declares in the defend step */
const until = (s, step, onDefend) => {
  for(let i = 0; i < 60 && s.pend && s.step !== step; i++){
    if(s.step === "defend" && onDefend && !s._declared){ s = {...onDefend(s), _declared: true}; continue; }
    const r = J.reduce(s, {t: "pass"}, s.priority);
    assert.ok(!r.error, "a pass was refused: " + r.error);
    s = r.state;
  }
  assert.equal(s.step, step, "the drive never reached the " + step + " step");
  return s;
};
const oldForecast = s => s.pend.total + E.rxPumpTotal(s);

test(gate("J30: V of the Vanguard's forecast carries its own standing grant — the number the damage step deals"), () => {
  const maps = H.db();
  for(const [label, picks, bonus] of [["no charge", [null], 0], ["one Light", [2, null], 1], ["two Light", [2, 3, null], 2]]){
    const s = declare(seat(maps), picks.slice());
    const ln = J.linkNow(s);
    assert.ok(ln, label + ": an open link has a forecast");
    assert.equal(ln.power, 3 + bonus, label + ": the forecast power");
    /* THE FIXTURE DISCRIMINATES: the reader the board used (the play's figure + the reaction pumps) said 3 */
    if(bonus) assert.notEqual(oldForecast(s), ln.power, label + ": the old reader would have hidden the grant");
    const r = until(s, "resolution");
    assert.equal(HP - r.sides[1].hp, ln.n, label + ": and the damage step dealt exactly the forecast");
  }
});

test(gate("J30: a declared wall is subtracted the way the damage step subtracts it, and the forecast is pure"), () => {
  const maps = H.db();
  const blocker = ent(maps, "Brutal Assault", 2, 50);
  const s0 = declare(seat(maps, [blocker]), [2, 3, null]);
  let seen = null;
  const r = until(s0, "resolution", d => {
    const out = J.reduce(d, {t: "defend", uid: 50}, 1);
    assert.ok(!out.error, "the block was refused: " + out.error);
    const ln = J.linkNow(out.state);
    seen = ln;
    /* PURE: asking leaves the state as it was (the feed lines `linkPumps` says are dropped with the copy) */
    const before = JSON.stringify(out.state);
    J.linkNow(out.state);
    assert.equal(JSON.stringify(out.state), before, "linkNow wrote to the state it read");
    return out.state;
  });
  assert.ok(seen, "the defend step was reached");
  assert.equal(seen.wall, blocker.def, "the wall is the declared card's defence");
  assert.equal(seen.vals[50], blocker.def, "and the card's own value is reported");
  assert.equal(seen.n, Math.max(0, 5 - blocker.def), "5 power into the wall");
  assert.equal(HP - r.sides[1].hp, seen.n, "and the damage step dealt the forecast");
});

test(gate("J24: Blade Beckoner is worth +1{d} against a weapon attack — on the badge, declared or not"), () => {
  const maps = H.db();
  P.fxReset();
  const helm = ent(maps, "Blade Beckoner Helm", 0, 70);
  assert.ok(P.fxParse(helm).defSelf, "the fixture's helm reads its clause");
  const g = H.state({name: "Atk", hand: []}, {name: "Def", hp: HP, gear: [helm]}, {turn: 3, actor: 0, turnPlayer: 0});
  const worn = G.gearDef(helm);
  const weapon = {...g, phase: "action", step: "defend", pend: {card: {name: "A Sword", power: 3, ty: ["Weapon"]}, total: 3, from: "weapon"}};
  const action = {...weapon, pend: {...weapon.pend, from: "hand", card: {name: "A Punch", power: 3, ty: ["Action", "Attack"]}}};
  assert.equal(J.defValueNow(weapon, 1, 70), worn + 1, "against a weapon attack");
  assert.equal(J.defValueNow(action, 1, 70), worn, "against an action attack: the worn figure");
  assert.equal(J.defValueNow({...g, pend: null}, 1, 70), worn, "no open link: the worn figure");
  /* declared, the forecast's wall and per-card value say the same */
  const declared = {...weapon, sides: weapon.sides.map((sd, i) => i === 1 ? {...sd, blockG: [70]} : sd)};
  const ln = J.linkNow(declared);
  assert.equal(ln.vals[70], worn + 1, "the declared helm's value in the forecast");
  assert.equal(ln.wall, worn + 1, "and the wall");
});

/* PILOT-5 (Gemini round 3): the policy's REACTION-STEP wall (`wallNow`) reads the live defence on an SPXWALLLIVE seat, as the
   defend step's `wallOf` does; called bare it read the printed figure and the seat cast a defence reaction it did not need. */
test(gate("the policy's reaction-step wall counts Blade Beckoner's +1{d} on a live-wall seat (Lyath), printed elsewhere"), () => {
  const maps = H.db();
  P.fxReset();
  const S = require("../engine/sparring.js");
  const helm = ent(maps, "Blade Beckoner Helm", 0, 70), worn = G.gearDef(helm);
  const g = H.state({name: "Atk", hand: []}, {name: "Def", hp: HP, gear: [helm]}, {turn: 3, actor: 1, turnPlayer: 0});
  const at = k => ({...g, phase: "action", step: "reaction", pend: {card: {name: "A Sword", power: 3, ty: ["Weapon"]}, total: 3, from: "weapon"},
    sides: g.sides.map((sd, i) => i === 1 ? {...sd, heroKey: k, blockG: [70], blockRx: []} : sd)});
  const lyath = at("lyath"), kayo = at("kayo");
  assert.equal(S.wallNow(lyath.sides[1], lyath, 1), worn + 1, "Lyath's reaction-step wall: the helm's live value");
  assert.equal(S.wallNow(kayo.sides[1], kayo, 1), worn, "a seat off the gate: the printed figure, as before");
  assert.equal(S.wallNow(lyath.sides[1]), worn, "and the stateless call (the board's fallback) reads the printed figure");
});

/* M6's J24 row, found this thread: the stage's attack card stamped its PRINTED power beside the forecast. The table model carries
   `chain.pow` = `linkNow.power`, and ui/card.js stamps it at place "chain". */
test(gate("the stage's attack stamp is the damage step's power (V of the Vanguard: 5, not its printed 3)"), () => {
  const maps = H.db();
  const s = declare(seat(maps), [2, 3, null]);
  global.htmPreact = global.htmPreact || {};
  const T = require("../ui/table.js"), K = require("../ui/card.js");
  const v = require("../engine/view.js").view(s, 0);
  const m = T.model(v, {seat: 0, holder: J.waitingOn(s), legal: a => J.legal(s, a, 0), ui: {}, defending: false,
    game: {slotOf: G.slotOf, gearDef: G.gearDef}, paySum: J.paySum, art: [null, null], name: i => i ? "Them" : "You",
    link: vw => J.linkNow(vw), hitOf: () => null, wallOf: () => 0, moves: () => J.moves(s, 0)});
  assert.ok(m.chain, "V is the link in flight");
  assert.equal(m.chain.pow, 5, "the model's stamp is the forecast power");
  assert.notEqual(m.chain.card.power, m.chain.pow, "the fixture discriminates: the printed power differs");
  assert.match(require("fs").readFileSync(require("path").join(__dirname, "..", "ui", "card.js"), "utf8"), /pow != null \? pow : c\.power/,
    "card.js stamps the passed power at place chain");
});

/* J52 (tester 2026-12-11, v7.91): "Add a tag on attacks that have go again" — the link in flight that goes again (`judge.linkGoesAgain`)
   wears a GO AGAIN tag; one that does not, none. */
test(gate("J52: the link in flight that goes again carries `chain.ga`; one that does not, none"), () => {
  const maps = H.db();
  const s0 = declare(seat(maps), [2, 3, null]);
  global.htmPreact = global.htmPreact || {};
  const T = require("../ui/table.js");
  const mod = s => T.model(require("../engine/view.js").view(s, 0), {seat: 0, holder: J.waitingOn(s), legal: a => J.legal(s, a, 0), ui: {},
    defending: false, game: {slotOf: G.slotOf, gearDef: G.gearDef}, paySum: J.paySum, art: [null, null], name: i => i ? "Them" : "You",
    link: vw => J.linkNow(vw), goesAgain: vw => J.linkGoesAgain(vw), hitOf: () => null, wallOf: () => 0, moves: () => J.moves(s, 0)});
  const yes = mod({...s0, pend: {...s0.pend, ga: true}}), no = mod({...s0, pend: {...s0.pend, ga: false}, _gaGrant: false});
  assert.ok(yes.chain && yes.chain.ga === true, "go again: tagged");
  assert.ok(no.chain && !no.chain.ga, "no go again: no tag");
  assert.match(require("fs").readFileSync(require("path").join(__dirname, "..", "ui", "table.js"), "utf8"), /goesAgain: vw => !!\(J\.linkGoesAgain/,
    "the table asks the judge's reader");
});
