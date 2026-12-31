#!/usr/bin/env node
/* IS THE OTHER MOVE BETTER? Whole games, not one turn (J513, J514, v9.78).
   node tools/worth.js <hero> <foe> <seed> <first> <turn> <seat> "<move>:<card>" [deals=200] [sharp]
   e.g. node tools/worth.js dorinthea fai v972-a-6 0 11 1 "defend:Brand with Cinderclaw" 400
   Plays the `sweep` seed with Sharp in both seats to that turn, stops at the LAST state where the seat could make the move you name and Sharp
   made another, and plays the game out to its end from both, on the same fresh deals of what the seat cannot see (`laMask`'s own body, another
   salt). Prints how often each dies that turn and how often each WINS. A block that lives through the turn and wins fewer games is no save.
   The rest is played by Steady (fast), or by Sharp with the last word `sharp` (about 10 times slower: ask for 60 deals). The first line says
   which, and the last one says whether the deals can tell the two moves apart. Steady and Sharp can disagree (J532): ask Sharp before you file.
   "skip:<card>,<card>" (J543, Gemini) asks another question: is it better to KEEP these pieces this turn? One step does not say it, because the pilot takes the piece again at the next one.
   It stops where Sharp first uses one of them and plays on with the pieces out of the pilot's reach until that turn ends.
   e.g. node tools/worth.js fai iyslander 1 0 1 0 "skip:Pouncing Paws,Tearing Shuko" 400
   A seed of digits is the ladder's own number (`npm run play`, `sweep`): the text "1" deals another game than the number 1. */
const {match, J, SP} = require("./selfplay.js"), V = require("../engine/view.js"), LA = SP.LA;

const pilot = who => LA.seats.splice(0, LA.seats.length, ...(who ? ["all"] : []));
/* the same table with the named pieces out of `seat`'s sight: what the pilot answers here it does at the real one, where they stay */
function without(g, seat, names){ const off = l => (l || []).filter(c => !names.includes(c.name)); return {...g, sides: g.sides.map((d, i) => i === seat ? {...d, gear: off(d.gear), board: off(d.board)} : d)}; }
function step(g, keep){ for(const s of [0, 1]){ const a = SP.act(keep && keep.seat === s && keep.turn === g.turn ? without(g, s, keep.names) : g, s); if(!a) continue; const o = J.reduce(g, a, s); if(!o.error) return o.state; } return null; }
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
/* the first state of that turn where Sharp uses one of the named pieces -> {g, own, keep} or null */
function keeping(g, turn, seat, names){
  pilot(true);
  for(let i = 0; g && !g.over && g.turn <= turn && i < 4000; i++, g = step(g)){ if(g.turn !== turn) continue; const own = SP.act(g, seat), sd = g.sides[seat];
    if(own && own.t === "activate" && [].concat(sd.gear || [], sd.board || []).some(c => c.uid === own.uid && names.includes(c.name))) return {g, own, keep: {seat, turn, names}}; }
  return null;
}
function worth(f, seat, deals, sharp){
  const r = {deals, own: {dies: 0, wins: 0}, other: {dies: 0, wins: 0}}; pilot(sharp);
  for(let k = 0; k < deals; k++){ const m = V.determinize(V.view(f.g, seat), k, "worth");
    for(const w of ["own", "other"]){ const keep = w === "other" ? f.keep : null, o = keep ? {state: m} : J.reduce(m, f[w], seat); if(o.error) continue;
      let n = o.state; for(let i = 0; i < 3000 && !n.over; i++){ const x = step(n, keep); if(!x) break; n = x; if(f.see) f.see(w, n); }
      if(n.over && n.over.winner === seat) r[w].wins++; else if(n.over && n.over.winner != null && n.turn === m.turn) r[w].dies++; } }
  return r;
}
/* the table in one line: who stands where, what is coming in, and who plays the games out (Gemini, J532) */
function head(f, seat, sharp){
  const me = f.g.sides[seat], foe = f.g.sides[1 - seat], hit = f.g.pend && J.linkNow(f.g), hand = sd => sd.hand.length + " in hand" + ([].concat(sd.arsenal || []).length ? " and an arsenal" : "");
  return me.heroKey + " at " + me.hp + " life with " + hand(me) + ", " + foe.heroKey + " at " + foe.hp + " with " + hand(foe) + ", " + f.g.step + " step"
    + (hit ? ", " + hit.power + " coming in" : "") + " · rollouts: " + (sharp ? "sharp" : "steady");
}
/* two shares of the same number of deals: apart by more than twice the noise, or not (the deals are shared, so this is on the careful side) */
function verdict(r, sharp){
  const a = r.own.wins / r.deals, b = r.other.wins / r.deals, noise = 2 * Math.sqrt((a * (1 - a) + b * (1 - b)) / r.deals), gap = Math.round(100 * (b - a));
  if(Math.abs(b - a) <= noise) return "too close to call: " + gap + " points, and " + r.deals + " deals can be " + Math.ceil(100 * noise) + " off";
  return b > a ? "the named move wins more, by " + gap + " points" + (sharp ? ": worth a report" : ": ask again with `sharp` (60 deals) before you file it") : "Sharp's move wins more, by " + -gap + " points";
}
module.exports = {fork, keeping, worth, head, verdict};
if(require.main !== module) return;
const [hero, foe, seed, first, turn, seat, move, deals, sharp] = process.argv.slice(2), cut = String(move || "").indexOf(":");
if(cut < 1){ console.error("usage: see the head of tools/worth.js"); process.exit(2); }
const t = move.slice(0, cut), card = move.slice(cut + 1), g0 = match(hero, foe, /^\d+$/.test(seed) ? +seed : seed, +first), f = t === "skip" ? keeping(g0, +turn, +seat, card.split(",")) : fork(g0, +turn, +seat, t, card);
if(!f){ console.log(t === "skip" ? "Sharp uses none of these pieces on that turn" : "no such fork: on that turn the seat could not make that move, or Sharp made it"); process.exit(1); }
const S = sharp === "sharp"; console.log(head(f, +seat, S));
const r = worth(f, +seat, +(deals || 200), S);
console.log("  Sharp's " + f.own.t + ": dies this turn " + r.own.dies + ", wins the game " + r.own.wins + " of " + r.deals);
console.log("  " + move + ": dies this turn " + r.other.dies + ", wins the game " + r.other.wins + " of " + r.deals);
console.log("  " + verdict(r, S));
