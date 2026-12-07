/* GATE CENSUS (handoff 22, M11): a gated card's idle rate, asked PER TURN — was the gate ever open,
   was the card played, and what did the hand hold? Usage: node tools/gate-census.js [hero] [card] [seeds]
   Defaults: boltyn, "Duty Bound Blitz", 1 (32 games, ~1 min). Reads the engine's own readers (`J.playGate`). */
const R=__dirname+"/../";
const {match, play, W, J} = require(R+"tools/selfplay.js");
const PR = require(R+"engine/parser.js");
const HERO=process.argv[2]||"boltyn", CARD=process.argv[3]||"Duty Bound Blitz", SEEDS=+(process.argv[4]||1);
const foes=W.HEROES.map(h=>h.k).filter(k=>k!==HERO);
const T={}; // turnKey -> info
for(const f of foes) for(let s=1;s<=SEEDS;s++) for(const first of [0,1]){
  const g=match(HERO,f,s*7919+foes.indexOf(f),first);
  play(g,4000,{observe(b,n,a,seat){
    if(b.turnPlayer!==0||b.phase!=="action") return;
    const k=f+s+first+":"+b.turn, sd=b.sides[0];
    if(!T[k]){ const dbb=(sd.hand||[]).filter(c=>c&&c.name===CARD); if(!dbb.length||!(sd.ap>0)) return;
      const ch=(sd.hand||[]).filter(c=>c&&c.name!==CARD&&PR.fxParse(c).chargeCost);
      const yel=(sd.hand||[]).filter(c=>c&&+c.pitch===2&&c.name!==CARD);
      T[k]={n:(sd.hand||[]).length,dbb:dbb.length,dbbY:dbb.some(c=>+c.pitch===2),ch:ch.map(c=>c.name.split(" ")[0]+c.pitch),yel:yel.length,ars:!!sd.arsenal,opened:false,played:false,acts:[]};}
    const t=T[k]; if(!t) return;
    if(!t.opened){const d=(n.sides[0].hand||[]).find(c=>c&&c.name===CARD); if(d){const gt=J.playGate(n,0,d.uid); if(gt&&gt.open) t.opened=true;}}
    if(seat===0&&a.t==="play"){const c=[...(sd.hand||[]),sd.arsenal].find(c=>c&&c.uid===a.uid); if(c){t.acts.push(c.name.split(" ")[0]+c.pitch); if(c.name===CARD) t.played=true;}}
    if(seat===0&&a.t==="charge"&&a.uid!=null){const c=(sd.hand||[]).find(c=>c&&c.uid===a.uid); if(c) t.acts.push("chg:"+c.name.split(" ")[0]+c.pitch);}
  }});
}
const v=Object.values(T); const cnt=f=>v.filter(f).length;
console.log("turns",v.length,"opened",cnt(t=>t.opened),"played",cnt(t=>t.played));
console.log("no charger in hand",cnt(t=>!t.ch.length),"| charger, no yellow besides DBB",cnt(t=>t.ch.length&&!t.yel),"| charger+yellow",cnt(t=>t.ch.length&&t.yel),"-> opened",cnt(t=>t.ch.length&&t.yel&&t.opened));
console.log("OPENED NOT PLAYED:");v.filter(t=>t.opened&&!t.played).forEach(t=>console.log(" hand",t.n,"ch",t.ch.join(","),"acts",t.acts.join(" ")));process.exit(0);
v.filter(t=>t.ch.length&&t.yel&&!t.opened).slice(0,14).forEach(t=>console.log(" hand",t.n,"ch",t.ch.join(","),"yel",t.yel,"dbbY",t.dbbY,"acts",t.acts.join(" ")));
