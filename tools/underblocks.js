#!/usr/bin/env node
/* tools/underblocks.js — THE LETHAL UNDER-BLOCK CENSUS (M11, v7.50). NOT part of `npm test`.
     node tools/underblocks.js [heroes=boltyn,blaze,lyath,bravo,iyslander,viserai] [seeds=2] [--json out.json]
   Plays each named hero against every other (both turn orders, `matchups.js`'s seeds) and prints one line per hit that
   killed it while it held cards that could have saved it (`observeGame`'s `onUnder` hook): the leak at its defend step
   and at the close (a rise = a pump after the wall), the spare cards `judge.legal` would have taken (a [DR] defence
   reaction at its reaction step), and a tally by cause. ~40 s for the default six. SAVABLE uses the real leak
   (power - wall), never the life lost, which is capped at the life the defender had. */
const M = require("./matchups.js");
const {W} = require("./selfplay.js");
const argv = process.argv.slice(2), ji = argv.indexOf("--json");
const pos = argv.filter((x, i) => !x.startsWith("--") && !(i > 0 && argv[i - 1] === "--json"));
const keys = W.HEROES.map(h => h.k);
const focus = (pos[0] || "boltyn,blaze,lyath,bravo,iyslander,viserai").split(",").filter(Boolean), seeds = +(pos[1] || 2);
focus.forEach(k => { if(!keys.includes(k)){ console.error("unknown hero " + k); process.exit(2); } });
const out = [];
for(const a of focus) for(const b of keys){ if(a === b) continue;
  for(let s = 1; s <= seeds; s++) for(const f of [0, 1]) M.observeGame(a, b, 7919 * s + f, f, false, u => { if(u.k === a) out.push(u); }); }
const tally = {pumpNoDR: 0, pumpDRLeft: 0, noPump: 0};
for(const x of out){
  const late = x.powerAtDef != null && x.power > x.powerAtDef, dr = x.spare.some(s => s.legalRx);
  tally[!late ? "noPump" : dr ? "pumpDRLeft" : "pumpNoDR"]++;
  const sp = x.spare.filter(s => s.legalRx || s.legalDef);
  console.log(`${x.k} vs ${x.foe} seed ${x.seed} t${x.turn} hp ${x.hp}: ${x.card} leak at defend ${x.powerAtDef - x.wall}, at close ${x.power - x.wall}; spare ${sp.map(s => s.name + (s.legalRx ? "[DR]" : "") + "/" + s.def).join(", ") || "none"}`);
}
console.log(`\n${out.length} lethal under-blocks · after a pump, no defence reaction left ${tally.pumpNoDR} · after a pump, a payable defence reaction held ${tally.pumpDRLeft} · no pump ${tally.noPump}`);
if(ji >= 0 && argv[ji + 1]) require("fs").writeFileSync(argv[ji + 1], JSON.stringify(out, null, 1));
