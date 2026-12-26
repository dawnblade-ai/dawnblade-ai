/* WHAT ONE CHOICE COST, by the search's own numbers (`DawnSparring.costOf`, T5b), held as the AI's own reader. The post-game Review that showed it is
   gone (v9.33, RULING, user, 2026-12-26: no coaching beyond the tutorial); the price stays a measuring instrument, and these are its drills. */
const test = require("node:test");
const assert = require("node:assert");
const R = require("../tools/reports.js");
const env = R.pageEnv();
env.DawnUISession = require("../ui/session.js");
const J = env.DawnJudge, SP = env.DawnSparring;

/* T5b: THE PRICE. A defender declared once the wall already stops the whole attack stops nothing and spends a card: the known-bad
   move. Bravo (seed 1) and Dorinthea (seed 3), the foe first, played by the rules: at each of the first three defend steps where
   the player's hand can over-block, the wall is built (largest defence first) until it stops the whole attack, then one more
   hand card is the waste and passing is the call. The search is a reckoning over masked deals, not an oracle: a block can
   trip something (a defence bonus, a pump answered), so one wall may rate it even; across walls it must cost. */
function wasteBlocks(){
  const out = [];
  for(const [hero, seed] of [["bravo", "1"], ["dorinthea", "3"]]){
    let g = env.DawnUISession.deal({hero, foe: hero, seed, first: 1, askPitch: false, board: null}, env).state, found = 0;
    for(let n = 0; n < 3000 && !g.over && found < 3; n++){
      const s = J.waitingOn(g);
      if(s == null) break;
      if(s === 0 && g.pend && SP.wallOf(g.sides[0]) === 0 && J.moves(g, 0).some(m => m.t === "defend")){
        let h = g, k = 0;
        const hs = h.sides[0].hand.filter(c => (c.def | 0) > 0).sort((a, b) => (b.def | 0) - (a.def | 0) || a.uid - b.uid).map(c => c.uid);
        while(k < hs.length && SP.wallOf(h.sides[0]) < h.pend.total){
          h = J.reduce(h, {t: "defend", uid: hs[k++]}, 0).state;
          while(J.waitingOn(h) === 1) h = J.reduce(h, SP.act(h, 1, {search: false}), 1).state;   /* the attacker passes back */
        }
        if(k < hs.length && J.waitingOn(h) === 0 && SP.wallOf(h.sides[0]) >= h.pend.total){
          const waste = {t: "defend", uid: hs[k]}, stop = {t: "pass"};
          out.push({g: h, waste, stop, c: SP.costOf(h, 0, stop, waste)}); found++;
        }
      }
      g = J.reduce(g, SP.act(g, s, {search: false}), s).state;
    }
  }
  assert.ok(out.length >= 4, "walls to over-block (" + out.length + ")");
  return out;
}
const walls = wasteBlocks();
const worst = walls.reduce((m, w) => (w.c && (!m.c || w.c.gap > m.c.gap)) ? w : m, walls[0]);

test("what a choice cost: a block that stops nothing is priced as a loss across walls, a card's worth or more somewhere", () => {
  for(const w of walls){
    assert.strictEqual(J.legal(w.g, w.waste, 0), null); assert.strictEqual(J.legal(w.g, w.stop, 0), null);
    assert.ok(w.c && w.c.at === "block" && w.c.deals === SP.LA.priceK, "priced at a block: " + JSON.stringify(w.c));
  }
  const mean = walls.reduce((t, w) => t + w.c.gap, 0) / walls.length;
  assert.ok(mean > 0.5, "over-blocking costs on the whole (mean " + mean + " over " + walls.length + ")");
  assert.ok(worst.c.gap >= 1.5, "somewhere it costs a card's worth or more (" + worst.c.gap + ")");
  const {g, waste, stop, c} = worst;
  assert.strictEqual(SP.costOf(g, 0, stop, stop).gap, 0, "one move against itself");
  assert.strictEqual(SP.costOf(g, 0, waste, stop).gap, -c.gap, "the price is a difference, signed");
  assert.strictEqual(SP.costOf(g, 0, stop, {t: "play", uid: 99999}), null, "an illegal move has no price");
  assert.strictEqual(SP.costOf(g, 1, stop, stop), null, "not this seat's decision: no price");
});

test("the price reads only what the player could see: the foe's hand and both decks may be anything", () => {
  const {g, waste, stop, c} = worst;
  const h = JSON.parse(JSON.stringify(g)), f = h.sides[1];
  f.hand = f.hand.map((x, k) => Object.assign({}, f.deck[k] || x, {uid: x.uid}));
  f.deck.reverse(); h.sides[0].deck.reverse();
  assert.deepStrictEqual(SP.costOf(h, 0, stop, waste), c);
});

/* J103 (Gemini, v8.67): `laBoard` told the player the card they play "stays on your board" — said of Bare Fangs, an
   attack. The board term is the LINE's board after the turn, so the words say that and never claim the card stays. */
test("J103: the board reason never claims the played card stays on the board", () => {
  const w = (SP.CALL_WHY || {}).laBoard;
  assert.ok(w, "laBoard has words");
  assert.doesNotMatch(w, /stays on your board/);
  assert.match(w, /board stronger/);
});

/* J269 (Gemini CRITIC v9.32): a pass at their attack said "Nothing you hold is worth playing right now", which is about the wrong thing: the player is
   being asked to block. Every such pass speaks of the hit now, and what it says of the wall and the armour is true of that very table. */
test("J269: a pass while you may block is told in the wall's words, each one true", () => {
  const said = {}, HIT = /^(wall|laTake)/;
  env.HEROES.forEach((h, i) => { for(const search of i % 6 ? [false] : [false, true]){
    let g = env.DawnUISession.deal({hero: h.k, foe: env.HEROES[(i + 3) % env.HEROES.length].k, seed: "p" + i, first: 0, askPitch: false, board: null}, env).state;
    for(let n = 0; n < 1500 && !g.over; n++){
      const s = J.waitingOn(g), may = s === 0 && g.step === "defend" && !J.pendingOf(g) ? J.moves(g, 0).filter(m => m.t === "defend") : [];
      const x = may.length ? SP.explain(g, 0, {search}) : null, a = (x ? x.action : SP.act(g, s)) || {t: "pass"};
      if(x && a.t === "pass"){ said[x.key] = (said[x.key] || 0) + 1; assert.match(x.key, HIT, h.k + ": " + x.why);
        const hit = J.linkNow(g).power, wall = SP.wallOf(g.sides[0], g, 0), gear = may.every(m => g.sides[0].gear.some(e => e.uid === m.uid));
        if(x.key === "wallDone") assert.ok(wall >= hit && hit > 0); if(x.key === "wallRest") assert.ok(wall > 0 && wall < hit && !gear); if(x.key === "wallTake") assert.ok(wall === 0 && hit > 0 && !gear);
        if(x.key === "wallGear") assert.ok(gear && wall < hit); if(x.key === "wallZero") assert.equal(hit, 0); }
      const o = J.reduce(g, a, s); assert.ok(!o.error, o.error); g = o.state; } } });
  for(const k of ["wallDone", "wallRest", "wallTake", "wallGear", "wallZero"]) assert.ok(said[k], "no game of these said " + k + " " + JSON.stringify(said));
});
