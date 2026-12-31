/* test/surestwin.test.js — SHARP PLAYS THE SUREST WIN (SPXWIN; J355 and J357, Gemini, v9.51): of the lines that win on the first deal of what it cannot see,
   the one that wins on the most deals (engine/sparring.js `laSurest`). */
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tools/selfplay.js"), J = T.J, SP = require("../engine/sparring.js");
const LA = SP.LA, O = {search: true};

function reach(a, b, seed, first, steps){
  let n = T.match(a, b, seed, first), st = 0; const was = LA.win; LA.win = 0;   /* the road there is played as before v9.54, so it is one road for ever */
  try { while(st < steps && !n.over){ let mv = false; for(const q of [0, 1]){ const x = SP.act(n, q, O); if(!x) continue; const r = J.reduce(n, x, q); if(r.error) continue; n = r.state; st++; mv = true; break; } if(!mv) break; } }
  finally { LA.win = was; }
  return n;
}
/* on how many of `deals` deals does this move win this turn, the rest played by the rules? */
function winsOn(g, seat, a, deals){
  let w = 0;
  for(let k = 0; k < deals; k++){ const root = SP.laMask(g, seat, k), o = J.reduce(root, a, seat); assert.ok(!o.error);
    let n = o.state; for(let i = 0; i < 400 && !n.over && n.turn === root.turn; i++){ let mv = false; for(const q of [0, 1]){ const x = SP.actBase(n, q); if(!x) continue; const r = J.reduce(n, x, q); if(r.error) continue; n = r.state; mv = true; break; } if(!mv) break; }
    if(n.over && n.over.winner === seat) w++; }
  return w;
}
/* Fai against Dash (match seed "wq-fai-dash-20", 185 moves) as v9.82 played it: move for move, so that no later lesson of Fai's moves the position (J413 did) */
const g = require("./helpers/roads.js").walk("surest"), seat = 1, was = LA.win, deals = LA.dets + was;
const ask = v => { LA.win = v; try { return SP.act(g, seat, O); } finally { LA.win = was; } };

test("two lines win on the first deal: the one that wins on more deals is played", () => {
  assert.ok(!g.over && was > 0, "the position is reached and the rule is on");
  const before = ask(0), now = ask(was);
  assert.notDeepEqual(now, before, "the position is one where the rule speaks");
  assert.equal(winsOn(g, seat, before, 1), 1); assert.equal(winsOn(g, seat, now, 1), 1, "both win on the deal it used to stop at");
  assert.ok(winsOn(g, seat, now, deals) > winsOn(g, seat, before, deals), winsOn(g, seat, now, deals) + " of " + deals + " against " + winsOn(g, seat, before, deals));
});
test("the same position always gets the same answer, and the answer is legal", () => {
  const a = ask(was); assert.deepEqual(ask(was), a); assert.equal(J.legal(g, a, seat), null);
});
test("out of budget with a win already found: the win is played, not the rules' own move", () => {
  const h = reach("dash", "briar", "wo-dash-briar-30", 0, 234), b = LA.budgetOwn, base = SP.actBase(h, 0);
  try {
    LA.budgetOwn = 50; LA.win = 0; assert.deepEqual(SP.act(h, 0, O), base, "it used to give up here");
    LA.win = was; const a = SP.act(h, 0, O); assert.equal(J.legal(h, a, 0), null); assert.equal(winsOn(h, 0, a, 1), 1); assert.equal(winsOn(h, 0, base, 1), 0);
  } finally { LA.budgetOwn = b; LA.win = was; }
});
