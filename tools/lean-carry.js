/* tools/lean-carry.js — M13 S2's CLOSING DRILL (QUEUE handoff 45, NEXT 2): each seat CARRIES its own lean state.

   lean-spike.js re-derives each seat's lean state from the full one at every step, so it measures one step at a
   time. Here each seat starts from its lean state once and from then on steps ONLY its own copy, through the
   actions as they would cross the wire: sealed by the actor, the cards each owner turns public stamped by that
   owner from its own lean copy (`judge.ownReveals`: the actor's part, then the other seat's answer), and every
   revealed card shipped SLIM (cards.js `slimCard`/`fatCard`) — no other card identity crosses. The full state
   (the referee) steps beside them as the truth. After every step, for each seat:
     wire.hash(level(carried copy)) === wire.hash(level(lean(full, seat)))
   (`level`: a placeholder's positional uid is not information.) A self-play that never parts closes S2.
       node tools/lean-carry.js [games=15] [seed=carry] [--v] [--private]      exit 1 on any divergence or refusal */
const S  = require("./selfplay.js");
const V  = require("../engine/view.js");
const Wr = require("../engine/wire.js");
const C  = require("../engine/cards.js");
const {J, SP, W, DB} = S;

const SKIP = new Set(["log", "feed", "inspect", "boostOn", "_unmapped", "img", "dbImg", "prs", "still", "viewSeat", "unseen", "unseenGear", "_unordered"]);
function level(v, d){
  if(v == null || typeof v !== "object" || d > 12) return v;
  if(V.isPh(v)) return (v._faceDown ? "?FD" : "?") + (v._frozenBy != null ? "F" + v._frozenBy : "");
  if(Array.isArray(v)) return v.map(x => level(x, d + 1));
  const o = {}; for(const k of Object.keys(v)) if(!SKIP.has(k)) o[k] = level(v[k], d + 1); return o;
}
function lean(g, s){
  const v = V.view(g, s), sides = v.sides.slice();
  sides[s] = g.sides[s];
  return {...v, sides, rng: g.rng, lean: true};
}
/* the wire: JSON both ways, every revealed card slim on the way out and fat on the way in */
const ship = a => { const w = JSON.parse(JSON.stringify(a.rv ? {...a, rv: a.rv.map(r => ({...r, card: C.slimCard(r.card, DB)}))} : a));
  if(w.rv) w.rv = w.rv.map(r => ({...r, card: C.fatCard(r.card, DB)})); return w; };

/* `o.private` (M13 S3): each seat's deck is shuffled by its OWN seed, and each seat's carried copy is built
   knowing only its own — the foe's seed is a stranger's. Any trace of the foe's private seed in a public field
   then parts the copies at the first check (step 0, before any action). */
function carry(k0, k1, seed, first, o){
  o = o || {};
  const P = o.private ? [seed + ":p0", seed + ":p1"] : null;
  let g = {...S.match(k0, k1, seed, first, null, P), lean: true};
  const L = P ? [0, 1].map(s => lean({...S.match(k0, k1, seed, first, null, P.map((x, i) => i === s ? x : "stranger" + i)), lean: true}, s))
              : [lean(g, 0), lean(g, 1)];
  const out = {steps: 0, div: null, bytes: 0, rvBytes: 0};
  for(const v of [0, 1]){
    const A = level(L[v], 0), B = level(lean(g, v), 0);
    if(Wr.hash(A) !== Wr.hash(B)){ out.div = {turn: g.turn, seat: v, actor: -1, t: "deal", paths: Wr.diffPaths(A, B, 6, SKIP)}; return out; }
  }
  for(let k = 0; k < (o.max || 3000) && !g.over; k++){
    let moved = false;
    for(const s of [0, 1]){
      const a0 = J.seal(g, SP.act(g, s, {search: false}), s);
      if(!a0) continue;
      const b0 = {...a0}; delete b0.rv;
      const ra = J.ownReveals(L[s], b0, s), a1 = ra.length ? {...b0, rv: ra} : b0;
      const rb = J.ownReveals(L[1 - s], ship(a1), s), own = ra.concat(rb);
      const a = own.length ? {...b0, rv: own} : b0;
      const r = J.reduce(g, a, s);
      if(r.error) continue;
      const n = r.state, w = ship(a);
      out.bytes += JSON.stringify(w).length; out.rvBytes += a.rv ? JSON.stringify(a.rv.map(x => ({...x, card: C.slimCard(x.card, DB)}))).length : 0;
      for(const v of [0, 1]){
        const x = J.reduce(L[v], w, s);
        if(x.error){ out.div = {turn: g.turn, seat: v, actor: s, t: a.t, why: "REFUSED " + x.error}; return out; }
        L[v] = x.state;
        const A = level(L[v], 0), B = level(lean(n, v), 0);
        if(Wr.hash(A) !== Wr.hash(B)){
          out.div = {turn: g.turn, seat: v, actor: s, t: a.t, paths: Wr.diffPaths(A, B, 6, SKIP), A: o.dump ? L[v] : null, B: o.dump ? lean(n, v) : null, act: a};
          return out;
        }
      }
      if(o.onStep) o.onStep(L, n, a, lean);
      g = n; out.steps++; moved = true; break;
    }
    if(!moved) break;
  }
  out.over = !!g.over;
  return out;
}
module.exports = {carry, level, lean, ship};

if(require.main === module){
  const N = +(process.argv[2] || 15), SEED = process.argv[3] || "carry", VB = process.argv.includes("--v"), PRIV = process.argv.includes("--private");
  const heroes = W.HEROES.filter(h => W.DECKS[h.k]).map(h => h.k);
  let games = 0, steps = 0, bad = 0, bytes = 0, rvBytes = 0;
  for(let i = 0; i < N; i++){
    const k0 = heroes[i % heroes.length], k1 = heroes[(i * 7 + 3) % heroes.length] === k0 ? heroes[(i + 1) % heroes.length] : heroes[(i * 7 + 3) % heroes.length];
    const r = carry(k0, k1, SEED + i, i % 2, {private: PRIV});
    games++; steps += r.steps; bytes += r.bytes; rvBytes += r.rvBytes;
    if(r.div){ bad++; console.log(`DIVERGE g${i} ${k0} v ${k1}: t${r.div.turn} seat ${r.div.seat} (actor ${r.div.actor}, ${r.div.t}) ${r.div.why || (r.div.paths || []).join(" ")}`); }
    else if(VB) console.log(`ok g${i} ${k0} v ${k1}: ${r.steps} steps${r.over ? "" : " (not over)"}`);
  }
  console.log(`games ${games}  steps ${steps}  diverged ${bad}  wire ${(bytes / Math.max(1, steps)).toFixed(0)} B/step (rv ${(rvBytes / Math.max(1, steps)).toFixed(1)} B/step)`);
  process.exit(bad ? 1 : 0);
}
