/* ============================================================
   S2 ROUND 2b: TWO KNOBS, SHIPPED ON THE SEATS THAT WON (SPXPITCH3, SPXTAKE2; v8.18).
   `seatCfg` settles a seat's knobs: Dash pitches up to 3 for one play; Iyslander, Bravo, Enigma, Kayo, Dorinthea,
   Blaze and Viserai block any hit above 2 (the measurement is beside `PITCH3_SEATS` in engine/sparring.js).
   Unset = the measured seats, "none" = off, a hero list = those seats; a caller's own knob still wins.
   Sabotaged: PITCH3_SEATS emptied fails the first drill; the caller's-knob guard dropped fails the third; the gate
   left out of `seatCfg` fails the first two.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("child_process");
const path = require("path");
const SP = require("../engine/sparring.js");

const g = (a, b) => ({sides: [{heroKey: a}, {heroKey: b}]});

test("SPXPITCH3: Dash's seat pitches up to 3; a seat off the list keeps 2", () => {
  assert.equal(SP.seatCfg(g("dash", "prism"), 0).maxPitch, 3);
  assert.equal(SP.seatCfg(g("dash", "prism"), 1).maxPitch, SP.DEFAULTS.maxPitch);
  assert.equal(SP.seatCfg(g("kayo", "dash"), 0).maxPitch, SP.DEFAULTS.maxPitch);
});

test("SPXTAKE2: the seven measured seats take 2 at most; Dash, Lyath and Azalea keep the default", () => {
  for(const h of ["iyslander", "bravo", "enigma", "kayo", "dorinthea", "blaze", "viserai"])
    assert.equal(SP.seatCfg(g(h, "dash"), 0).takeUpTo, 2, h);
  for(const h of ["dash", "lyath", "azalea", "prism"])
    assert.equal(SP.seatCfg(g(h, "kayo"), 0).takeUpTo, SP.DEFAULTS.takeUpTo, h);
});

test("a caller's own knob wins over the gate (the probe's knob: arm)", () => {
  assert.equal(SP.seatCfg(g("dash", "kayo"), 0, {maxPitch: 1}).maxPitch, 1);
  assert.equal(SP.seatCfg(g("kayo", "dash"), 0, {takeUpTo: 3}).takeUpTo, 3);
});

test("the env reads the SPX way: none = off, a list = those seats", () => {
  const run = env => execFileSync(process.execPath, ["-e",
    `const S=require(${JSON.stringify(path.join(__dirname, "../engine/sparring.js"))});const c=(a,s)=>S.seatCfg({sides:[{heroKey:a},{heroKey:"x"}]},s);` +
    `console.log([c("dash",0).maxPitch,c("prism",0).maxPitch,c("kayo",0).takeUpTo,c("lyath",0).takeUpTo].join(","))`],
    {env: Object.assign({}, process.env, env)}).toString().trim();
  assert.equal(run({SPXPITCH3: "none", SPXTAKE2: "none"}), [2, 2, 3, 3].join(","));
  assert.equal(run({SPXPITCH3: "prism", SPXTAKE2: "lyath"}), [2, 3, 3, 2].join(","));
  assert.equal(run({SPXPITCH3: "all", SPXTAKE2: "all"}), [3, 3, 2, 2].join(","));
});

/* Driven on a real defend step: a hand of three (no spare card) against a hit of 3 */
const H = require("./helpers/judged.js");
const wall = (uid, def) => ({uid, name: "Wall " + uid, pitch: 3, cost: 0, power: null, def,
  tt: "Generic Action", ty: ["Generic", "Action"], kw: [], tx: ""});
function defend(heroKey, total){
  const st = H.state({name: "Atk", res: 0, ap: 0, hand: [], deck: [wall("a1", 1)]},
    {name: "Def", heroKey, hp: 20, hand: [wall("h1", 3), wall("h2", 3), wall("h3", 3)], deck: [wall("d1", 1)]},
    {actor: 0, turnPlayer: 0, turn: 3});
  return Object.assign({}, st, {phase: "action", step: "defend", attacker: 0, priority: 0, chainOpen: true, passed: [],
    pend: {name: "Pinprick", by: 0, total, target: {kind: "hero", side: 1, uid: null}}});
}

test("SPXTAKE2 on a real defend step: Kayo blocks a 3 with its reason; Lyath takes it", {skip: !H.hasDb() && "no cached card database"}, () => {
  const k = defend("kayo", 3);
  assert.equal(k.sides[1].heroKey, "kayo", "control: the seat is Kayo's");
  const x = SP.explain(k, 1);
  assert.equal(x.action && x.action.t, "defend");
  assert.equal(x.key, "blockTight");
  assert.ok(x.why === SP.CALL_WHY.blockTight && !/\b(uid|takeUpTo|leak)\b/.test(x.why), "the call says why, like a coach");
  assert.deepEqual(x.action, SP.act(k, 1), "explain returns what act proposes");
  assert.equal(H.J.legal(k, x.action, 1), null, "the judge accepts it");
  const l = SP.explain(defend("lyath", 3), 1);
  assert.notEqual(l.action && l.action.t, "defend", "a seat off the list still takes a 3");
  const two = SP.explain(defend("kayo", 2), 1);
  assert.notEqual(two.action && two.action.t, "defend", "Kayo still takes a 2");
});
