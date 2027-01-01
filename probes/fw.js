/* Fai's wins over a block of seeds, his own seat: node fw.js <sharp 0|1> <from> <to> <mod> <rest>  (the arm is the environment's) */
const {match,J,SP,W}=require(process.cwd()+"/tools/selfplay.js");const [,,sh,a,b,mod,rest]=process.argv;if(+sh)SP.LA.seats.splice(0,9,"all");
let games=0,wins=0,k=0,bad=0;const t0=Date.now();
for(let s=+a;s<+b;s++)for(const foe of W.HEROES.map(h=>h.k).filter(x=>x!=="fai"))for(const first of [0,1]){ if(k++%(+mod||1)!==(+rest||0))continue;
 let g=match("fai",foe,s,first);games++;for(let i=0;i<4000&&!g.over;i++){let moved=false;for(const seat of [0,1]){const x=SP.act(g,seat);if(!x)continue;const o=J.reduce(g,x,seat);if(o.error){bad++;continue;}g=o.state;moved=true;break;}if(!moved)break;}
 if(g.over&&g.over.winner===0)wins++;}
console.log(JSON.stringify({games,wins,bad,s:((Date.now()-t0)/1000)|0}));
