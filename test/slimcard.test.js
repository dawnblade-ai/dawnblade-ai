/* test/slimcard.test.js — M13 S2: THE SLIM CARD (engine/cards.js `slimCard`/`fatCard`). Every card a step
   turns public (judge.js `reveals`, the `rv` unit) crosses the wire as {uid, name, pitch} plus only what the
   bare pool resolve cannot rebuild; the receiver's `fatCard` must give back the very object, in every hero's
   self-play, and the slim form must be a fraction of the card's size (SERVER-LEAN.md's < 1 KB record). */
const test = require("node:test");
const assert = require("node:assert/strict");
const S = require("../tools/selfplay.js");
const C = require("../engine/cards.js");
const {J, SP, W, DB} = S;
const keys = W.HEROES.map(h => h.k);
let RV_ = null;
const rvs = () => RV_ || (RV_ = keys.flatMap((k, i) => {
  const out = [];
  let g = {...S.match(k, keys[(i + 1) % keys.length], "slim-" + k, 0), lean: true};
  for(let st = 0; st < 3000 && !g.over && out.length < 60; st++){
    let moved = false;
    for(const s of [0, 1]){
      const a = J.seal(g, SP.act(g, s, {search: false}), s); if(!a) continue;
      const r = J.reduce(g, a, s); if(r.error) continue;
      for(const e of (J.reveals(g, a, s).rv || [])) out.push({k, card: e.card});
      g = r.state; moved = true; break;
    }
    if(!moved) break;
  }
  return out;
}));
test("slim card: every hero's revealed cards round-trip exactly through the wire", () => {
  const all = rvs();
  assert.ok(all.length >= 300, "only " + all.length + " revealed cards");
  assert.ok(new Set(all.map(r => r.k)).size >= keys.length - 2, "too few heroes revealed a card");
  for(const {k, card} of all){
    const sl = JSON.parse(JSON.stringify(C.slimCard(card, DB)));
    assert.deepEqual(C.fatCard(sl, DB), card, k + ": " + card.name);
  }
});
test("slim card: a fraction of the full card, and a lie about a field does not survive", () => {
  const all = rvs();
  const full = all.reduce((n, r) => n + JSON.stringify(r.card).length, 0);
  const slim = all.reduce((n, r) => n + JSON.stringify(C.slimCard(r.card, DB)).length, 0);
  assert.ok(slim * 4 < full, "slim " + slim + " vs full " + full);
  /* the slim form names only name and pitch: a different name rebuilds a different card */
  const c = all.find(r => r.card.power != null).card, sl = C.slimCard(c, DB);
  const other = all.find(r => r.card.name !== c.name).card;
  assert.notDeepEqual(C.fatCard({...sl, name: other.name, pitch: other.pitch}, DB), c);
  /* a card the pool cannot resolve still round-trips (everything rides in `x`) */
  const odd = {uid: 999, name: "Not A Card", pitch: 2, power: 3, ty: ["Action"]};
  assert.deepEqual(C.fatCard(JSON.parse(JSON.stringify(C.slimCard(odd, DB))), DB), odd);
});
