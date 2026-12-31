#!/usr/bin/env node
/* IS THE OTHER MOVE BETTER? Whole games, not one turn (J513, J514, v9.78).
   node tools/worth.js <hero> <foe> <seed> <first> <turn> <seat> "<move>:<card>" [deals=200] [sharp]
   e.g. node tools/worth.js dorinthea fai v972-a-6 0 11 1 "defend:Brand with Cinderclaw" 400
   Plays the `sweep` seed with Sharp in both seats to that turn, stops at the LAST state where the seat could make the move you name and Sharp
   made another, and plays the game out to its end from both, on the same fresh deals of what the seat cannot see (`laMask`'s own body, another
   salt). Prints how often each dies that turn and how often each WINS. A block that lives through the turn and wins fewer games is no save.
   The rest is played by Steady (fast), or by Sharp with the last word `sharp` (about 10 times slower: ask for 60 deals). */
const {match, J, SP} = require("./selfplay.js"), V = require("../engine/view.js"), LA = SP.LA;

const pilot = who => LA.seats.splice(0, LA.seats.length, ...(who ? ["all"] : []));
function step(g){ for(const s of [0, 1]){ const a = SP.act(g, s); if(!a) continue; const o = J.reduce(g, a, s); if(!o.error) return o.state; } return null; }
/* the last state of that turn where the named move was open to the seat and Sharp made another -> {g, own, other} or null */
function fork(g, turn, seat, t, card){
  let hit = null; pilot(true);
  for(let i = 0; g && !g.over && g.turn <= turn && i < 4000; i++, g = step(g)){
    if(g.turn !== turn) continue;
    const own = SP.act(g, seat), sd = g.sides[seat], up = (sd.blockH || []).concat(sd.blockG || []);
    const named = u => [].concat(sd.hand, sd.arsenal || [], sd.gear || [], sd.board || []).some(c => c && c.uid === u && c.name === card);
    const other = own && J.moves(g, seat).find(m => m.t === t && named(m.uid) && !(t === "defend" && up.includes(m.uid)));
    if(other && !(own.t === other.t && own.uid === other.uid)) hit = {g, own, other};
  }
  return hit;
}
function worth(f, seat, deals, sharp){
  const r = {deals, own: {dies: 0, wins: 0}, other: {dies: 0, wins: 0}}; pilot(sharp);
  for(let k = 0; k < deals; k++){ const m = V.determinize(V.view(f.g, seat), k, "worth");
    for(const w of ["own", "other"]){ const o = J.reduce(m, f[w], seat); if(o.error) continue;
      let n = o.state; for(let i = 0; i < 3000 && !n.over; i++){ const x = step(n); if(!x) break; n = x; }
      if(n.over && n.over.winner === seat) r[w].wins++; else if(n.over && n.over.winner != null && n.turn === m.turn) r[w].dies++; } }
  return r;
}
module.exports = {fork, worth};
if(require.main !== module) return;
const [hero, foe, seed, first, turn, seat, move, deals, sharp] = process.argv.slice(2), cut = String(move || "").indexOf(":");
if(cut < 1){ console.error("usage: see the head of tools/worth.js"); process.exit(2); }
const f = fork(match(hero, foe, seed, +first), +turn, +seat, move.slice(0, cut), move.slice(cut + 1));
if(!f){ console.log("no such fork: on that turn the seat could not make that move, or Sharp made it"); process.exit(1); }
const me = f.g.sides[+seat], r = worth(f, +seat, +(deals || 200), sharp === "sharp");
console.log(me.heroKey + " at " + me.hp + " life, foe at " + f.g.sides[1 - seat].hp + ", " + f.g.step + " step");
console.log("  Sharp's " + f.own.t + ": dies this turn " + r.own.dies + ", wins the game " + r.own.wins + " of " + r.deals);
console.log("  " + move + ": dies this turn " + r.other.dies + ", wins the game " + r.other.wins + " of " + r.deals);
