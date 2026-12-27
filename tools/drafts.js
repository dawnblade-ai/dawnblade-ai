#!/usr/bin/env node
/* tools/drafts.js — A THOUSAND DRAFTS BY THE COMPUTER (B7a): who is banned, held and sent to play, and what a chair is worth by the computer's own table
   (data/matchups.js). A fact about the pool and about engine/draft.js `draftAct`, never advice to a player.
     node tools/drafts.js [n] [pool: a,b,c...]     exit 1 if a word was refused */
"use strict";
const D = require("../engine/draft.js"), R = require("../engine/rng.js"), T = require("../data/matchups.js");
/* one draft -> {s, refused}: both chairs by `draftAct` */
function play(seed, winner, pool){
  let s = D.newDraft({pool, winner}), rng = R.make(seed), refused = 0; const put = m => { const r = D.reduce(s, m); if(r.error) refused++; s = r.state; };
  while(!refused && s.log.length < D.WORDS.length){ const seat = D.waitingOn(s)[0], a = D.draftAct(s, seat, T, rng); rng = a.rng; put(D.word(s, seat, a.x)); }
  const c = refused ? [] : [0, 1].map(seat => { const a = D.draftAct(s, seat, T, rng); rng = a.rng; return D.chooseFor(seat, a.x); }); c.forEach(x => put(x.seal)); c.forEach(x => put(x.open));
  return {s, refused};
}
module.exports = {play};
if(require.main !== module) return;
const n = +(process.argv[2] || 1000), pool = process.argv[3] ? process.argv[3].split(",") : T.heroes.slice(), at = {}, W = (a, b) => T.w[T.heroes.indexOf(a)][T.heroes.indexOf(b)]; let refused = 0, first = 0, spread = 0; const mirrored = [0, 0];
if(!D.newDraft({pool, winner: 0})){ console.error("a draft needs " + D.MIN_POOL + " heroes"); process.exit(2); }
pool.forEach(h => { at[h] = {ban: 0, held: 0, sent: 0}; });
for(let i = 0; i < n; i++){ const g = play(i + 1, i % 2, pool); refused += g.refused; if(g.refused) continue; const r = D.result(g.s), d = D.drafter(g.s), w = W(r.heroes[d], r.heroes[1 - d]);
  D.banned(g.s).forEach(h => at[h].ban++); [0, 1].forEach(k => { D.holds(g.s, k).forEach(h => at[h].held++); at[r.heroes[k]].sent++; mirrored[k === d ? 0 : 1] += D.mirrors(g.s, k); }); first += w; spread += Math.abs(w - 50); }
const pc = x => String(Math.round(100 * x / n)).padStart(5) + "%";
console.log(n + " drafts, " + pool.length + " heroes, " + refused + " refused. By the table (" + T.games + " games, v" + T.ver + ") whoever drafts first is worth " + (first / n).toFixed(1) + " in a hundred, and a game starts " + (spread / n).toFixed(1) + " away from even.\nA mirror is picked in" + pc(mirrored[0]) + " (first) and" + pc(mirrored[1]) + " (second) of them.\n");
console.log("hero".padEnd(12) + "banned  held  sent   (a share of the drafts; held and sent count both chairs)"); pool.sort((a, b) => at[b].ban + at[b].held - at[a].ban - at[a].held).forEach(h => console.log(h.padEnd(12) + pc(at[h].ban) + pc(at[h].held) + pc(at[h].sent)));
process.exit(refused ? 1 : 0);
