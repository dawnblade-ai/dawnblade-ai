/* test/winnow.test.js — SHARP PLAYS THE CARD THAT ENDS THE GAME WHEN IT IS NOT ITS TURN TO ACT (SPXNOW; J377, Gemini, v9.55; engine/sparring.js `laNow`): Briar's wall
   stands, the foe has little life left, and a Sigil of Suffering in her hand deals the last of it. The rules alone hold every defence reaction once the wall is enough. */
const test = require("node:test");
const assert = require("node:assert/strict");
const T = require("../tools/selfplay.js"), J = T.J, SP = require("../engine/sparring.js");
const LA = SP.LA, O = {search: true}, was = LA.nowHp;

function reach(steps){
  let n = T.match("briar", "viserai", "r73x-briar-viserai-2", 0), st = 0; LA.nowHp = LA.seen = LA.saveMore = 0;   /* the road there is played as before v9.57 (and v9.72) */
  try { while(st < steps && !n.over){ let mv = false; for(const q of [0, 1]){ const x = SP.act(n, q, O); if(!x) continue; const r = J.reduce(n, x, q); if(r.error) continue; n = r.state; st++; mv = true; break; } if(!mv) break; } }
  finally { LA.nowHp = was; LA.seen = LA.saveMore = 1; }
  return n;
}
/* the first moment on the reported game's road where the rule speaks */
let g = null, at = 0; for(at = 280; at < 310; at++){ const n = reach(at); if(!n.over && SP.explain(n, 0, O) && SP.explain(n, 0, O).key === "winNow"){ g = n; break; } }

test("a defence reaction that ends the game is played, not held behind a wall that is enough", () => {
  assert.ok(g && was > 0, "the position is reached and the rule is on");
  assert.ok(g.sides[1].hp <= was && g.sides[1].hp > 0);
  const a = SP.act(g, 0, O); assert.equal(J.legal(g, a, 0), null);
  LA.nowHp = 0; let old; try { old = SP.act(g, 0, O); } finally { LA.nowHp = was; }
  assert.notDeepEqual(a, old, "the rules alone do something else");
  const o = J.reduce(g, a, 0); assert.ok(!o.error);
  let n = o.state; for(let i = 0; i < 60 && !n.over && n.turn === g.turn; i++){ let mv = false; for(const q of [0, 1]){ const x = SP.actBase(n, q); if(!x) continue; const r = J.reduce(n, x, q); if(r.error) continue; n = r.state; mv = true; break; } if(!mv) break; }
  assert.equal(n.over && n.over.winner, 0, "and it is over this turn");
});
test("the same position always gets the same answer; Steady, and a foe with more life, are not asked", () => {
  assert.deepEqual(SP.act(g, 0, O), SP.act(g, 0, O));
  assert.notEqual((SP.explain(g, 0) || {}).key, "winNow");
  const n = LA.stats.now || 0, h = Object.assign({}, g, {sides: g.sides.map((s, i) => i ? Object.assign({}, s, {hp: was + 1}) : s)}); SP.act(h, 0, O); assert.equal(LA.stats.now || 0, n, "more life: no line is played out");
});
