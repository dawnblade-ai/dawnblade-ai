#!/usr/bin/env node
/* ============================================================
   tools/board-ab.js — M12: A BOARD, MEASURED. One hero vs the field (every other hero, both turn orders, `seeds` per order),
   played twice on the SAME seeds: once on the default board, once on a candidate cut list. A cut ships into `data/boards.js`
   only when it wins here, under Steady AND Sharp, by a margin several seed blocks hold (QUEUE.md's A/B recipe).

     node tools/board-ab.js <hero> '<cut json>' [seeds] [--sharp] [--foes a,b] [--s0 N] [--part off|on] [--gear '["Piece", ...]']
       cut json: [["Card name", pitch, copies], ...]   (engine/build.js `namedCuts`; the 40-card floor still holds)
     e.g. node tools/board-ab.js gravy '[["Limpit, Hop-a-long",1,2]]' 12
       gear: pieces worn over the default board by name (engine/build.js `namedGear`)
     With --matchup and ONE foe it prints one MATCHUP json line instead: each turn order's wins off and on, and the paired games
     won and lost by the board. That is what tools/boards.js --matchups reads.

   Prints one line per variant: wins / games, and the per-seed-block wins, so the spread is in front of the reader.
   ============================================================ */
const {match, play, W} = require("./selfplay.js");
const S = require("./selfplay.js");
const G = require("../engine/game.js"), B = require("../engine/build.js");

const pos = process.argv.slice(2).filter(a => !a.startsWith("--")), flags = process.argv.slice(2);
const flag = k => { const i = flags.indexOf(k); return i >= 0 ? flags[i + 1] : null; };
const hero = pos[0], cut = JSON.parse(pos[1] || "[]"), seeds = +(pos[2] || 12), sharp = flags.includes("--sharp");
const s0 = +(flag("--s0") || 0);
const h = W.HEROES.find(x => x.k === hero);
if(!h) { console.error("no hero " + hero); process.exit(2); }
const d = G.parseDeck(W.DECKS[hero]);
const cuts = B.namedCuts(d, cut);
const named = Object.keys(cuts).reduce((a, i) => a + cuts[i], 0);
if(named !== cut.reduce((a, x) => a + (+x[2] || 0), 0)) { console.error("a cut names a card this list does not hold: " + JSON.stringify(cut) + " -> " + JSON.stringify(cuts)); process.exit(2); }
const gear = JSON.parse(flag("--gear") || "[]"), gearIdx = B.namedGear(h, d, S.DB, gear);
if(gear.some(n => !gearIdx.some(i => d.gear[i].name === n))) { console.error("a piece this hero cannot wear with the rest: " + JSON.stringify(gear) + " -> " + gearIdx.map(i => d.gear[i].name).join(", ")); process.exit(2); }
const board = {gearIdx, cuts};
const foes = flag("--foes") ? flag("--foes").split(",") : W.HEROES.map(x => x.k).filter(k => k !== hero);
const opts = sharp ? {act: (n, st) => S.SP.act(n, st, {search: true})} : undefined;

function run(b){
  let w = 0, n = 0; const blocks = [], ord = [0, 0], games = [[], []];
  for(let s = s0; s < s0 + seeds; s++){
    let bw = 0;
    for(const f of foes) for(const first of [0, 1]){
      const r = play(match(hero, f, `${hero}-${f}-${s}-${first}`, first, [b, null]), 4000, opts);
      const won = !!(r.game.over && r.game.over.winner === 0); games[first].push(won);
      n++; if(won){ w++; bw++; ord[first]++; }
    }
    blocks.push(bw);
  }
  return {w, n, blocks, ord, games};
}
/* --part off|on (tools/boards.js --screen): play ONE side only and print a PART line, so a screen plays the default board once
   and each candidate once, in parallel jobs, and diffs them itself. */
const part = flag("--part");
if(part){
  const r = run(part === "off" ? null : board);
  console.log(`PART ${hero} ${sharp ? "sharp" : "steady"} ${part} ${r.w} ${r.n} ${r.blocks.join(",")} ${JSON.stringify(cut)}`);
  process.exit(0);
}
const off = run(null), on = run(board);
if(flags.includes("--matchup")){
  if(foes.length !== 1) { console.error("--matchup takes one foe"); process.exit(2); }
  console.log("MATCHUP " + JSON.stringify({hero, foe: foes[0], pilot: sharp ? "sharp" : "steady", s0, seeds, gear, cut,
    ord: [0, 1].map(t => ({n: on.games[t].length, off: off.ord[t], on: on.ord[t], up: on.games[t].filter((x, i) => x && !off.games[t][i]).length, dn: on.games[t].filter((x, i) => !x && off.games[t][i]).length}))}));
  process.exit(0);
}
const line = (lab, r) => `${lab.padEnd(4)} ${String(r.w).padStart(4)} / ${r.n}  (${(100 * r.w / r.n).toFixed(1)}%)  per seed: ${r.blocks.join(" ")}`;
console.log(`${hero} ${sharp ? "Sharp" : "Steady"} seeds ${s0}-${s0 + seeds - 1} cut ${JSON.stringify(cut)}`);
console.log(line("off", off));
console.log(line("on", on));
/* the turn-order split (handoff 27): `first` 0 = the hero goes first. A board ships per foe-agnostic order only if both gain. */
console.log(`ORDER ${hero} ${sharp ? "sharp" : "steady"} 1st ${on.ord[0] - off.ord[0]} 2nd ${on.ord[1] - off.ord[1]} of ${on.n / 2} each  (off ${off.ord.join("/")}, on ${on.ord.join("/")})`);
console.log(`DELTA ${hero} ${sharp ? "sharp" : "steady"} ${on.w - off.w} of ${on.n}  (seed blocks won/lost/tied: ${on.blocks.filter((x, i) => x > off.blocks[i]).length}/${on.blocks.filter((x, i) => x < off.blocks[i]).length}/${on.blocks.filter((x, i) => x === off.blocks[i]).length})`);
