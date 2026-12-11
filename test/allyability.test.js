/* ============================================================
   J47 (tester 2026-12-11, v7.89) — AN ALLY'S SECOND ABILITY HAD NO ROUTE.
   Cutty Shark, Quick Clip prints TWO activated abilities:
     "Action - {r}, {t}: Attack"
     "Once per Turn Action - {r}: Your next ally attack this turn gets +1{p}. Go again"
   and `judge.moves` listed ONE `activate` for it — the attack. The parser
   read the second line all along (`buffNext` gated to allies); what was
   missing was the ROUTE, Plasma Barrel Shot's v4.63 shape one zone over:
   `build.boardPow` answered null for every ally, and a bare uid could only
   ever name the attack. Now the ability is its own move, named by its
   powCard's uid ("bp"+uid) as the gear's is ("gp"+uid).
   Measured over the pinned pool: Cutty Shark is the ONLY ally with two
   activation lines (Plasma Barrel Shot is the only weapon, Bait the only
   token).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const H = require("./helpers/judged.js");
const J = H.J;
const skip = H.hasDb() ? false : "no card database";

function arena(entries, o){
  const g = H.state(Object.assign({res: 0, board: entries}, o || {}), {hp: 20});
  const n = {...g, phase: "action", step: "layer", priority: 0, turnPlayer: 0, actor: 0};
  n.sides[0] = {...n.sides[0], ap: 1};
  return n;
}
const shark = (uid, spent) => {
  const c = H.card("Cutty Shark, Quick Clip", 2);
  return {uid, kind: "ally", card: {...c, uid}, life: +c.life || 1, spent: !!spent};
};
const acts = (g, seat) => J.moves(g, seat || 0).filter(a => a.t === "activate" && a.from == null).map(a => String(a.uid));

test("J47: Cutty Shark's second ability is a move of its own, beside its attack", {skip}, () => {
  H.db();
  const g = arena([shark(50)], {res: 3});
  assert.deepStrictEqual(acts(g).sort(), ["50", "bp50"], "the attack (bare uid) AND the ability (bp+uid)");
  assert.equal(J.legal(g, {t: "activate", uid: 50}, 0), null, "the attack is legal");
  assert.equal(J.legal(g, {t: "activate", uid: "bp50"}, 0), null, "and so is the ability");
  /* AN ALLY THAT PRINTS ONLY ITS ATTACK HAS ONE MOVE — the control */
  const lp = H.card("Limpit, Hop-a-long", 0);
  const g2 = arena([{uid: 60, kind: "ally", card: {...lp, uid: 60}, life: +lp.life || 1, spent: false}], {res: 3});
  assert.deepStrictEqual(acts(g2), ["60"], "Limpit prints one activation line: one move");
});

test("J47: the ability costs {r}, goes again, is once per turn, and the next ally attack gets +1{p}", {skip}, () => {
  H.db();
  const g = arena([shark(50)], {res: 3});
  const r = J.reduce(g, {t: "activate", uid: "bp50"}, 0);
  assert.equal(r.error, undefined, "activated");
  let n = H.drain(r.state);
  const s0 = n.sides[0];
  assert.equal(s0.res, 2, "it cost its printed {r}");
  assert.equal(s0.ap, 1, "Go again: the action point is kept");
  assert.equal(s0.board[0].spent, false, "it does not tap — the {t} is its ATTACK's cost");
  assert.match(String(J.legal(n, {t: "activate", uid: "bp50"}, 0)), /spent this turn/, "Once per Turn: a second is refused");
  /* the payload lands on the ally's own attack */
  const before = J.linkNow((() => { const x = J.reduce(arena([shark(50)], {res: 3}), {t: "activate", uid: 50}, 0); return x.state; })()).power;
  const atk = J.reduce(n, {t: "activate", uid: 50}, 0);
  assert.equal(atk.error, undefined, "the ally still attacks");
  assert.equal(J.linkNow(atk.state).power, before + 1, "its next ally attack this turn gets +1{p}");
  /* and the allowance comes back at the turn boundary */
  assert.deepStrictEqual(require("../engine/parser.js").perTurnCleared(s0), {}, "lifted at the turn boundary");
});

test("J47: a TAPPED Cutty Shark can still use its ability (only the attack prints {t})", {skip}, () => {
  H.db();
  const g = arena([shark(51, true)], {res: 3});
  assert.match(String(J.legal(g, {t: "activate", uid: 51}, 0)), /tapped/, "the attack is refused: it is tapped");
  assert.equal(J.legal(g, {t: "activate", uid: "bp51"}, 0), null, "the ability is not — its cost is {r} alone");
  assert.deepStrictEqual(acts(g), ["bp51"], "so the ability is the one move left");
});

test("J47: the table offers both routes on the arena card (the route chooser)", {skip}, () => {
  H.db();
  const prev = process.env.NOTEST; process.env.NOTEST = "1";
  const R = require("./ui-reach.test.js");
  if(prev === undefined) delete process.env.NOTEST; else process.env.NOTEST = prev;
  const MD = require("../ui/model.js"), VW = require("../engine/view.js");
  const g = arena([shark(50)], {res: 3});
  const got = R.reachable(g, MD.model).map(a => String(a.uid));
  for(const u of acts(g)) assert.ok(got.indexOf(u) >= 0, "move " + u + " has a control: " + JSON.stringify(got));
  const m = MD.model(VW.view(g, 0), {...R.ctxOf(g), ui: {sel: {uid: 50, from: "board"}}});
  assert.deepStrictEqual((m.routes || []).map(r => r.name + (r.on ? "*" : "")), ["Attack*", "Its ability"], "the attack first");
  /* SABOTAGE: a table that offers no route chooser on the arena loses the ability */
  const noR = (v, ctx) => ({...MD.model(v, {...ctx, ui: {...ctx.ui, route: null}}), routes: null});
  assert.ok(R.reachable(g, noR).map(a => String(a.uid)).indexOf("bp50") < 0, "without the chooser the ability is unreachable");
});
