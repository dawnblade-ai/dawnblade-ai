/* P13d over-block probe (handoff 110). Run from the main checkout: node probes/overblock.js <hero> <foe,foe> <seeds> [n examples].
   Buckets every link where a declared hand card could have stayed home (tools/matchups.js's measure) by each card's explain key.
   Env gates (SPX*) pass through, so SPX<GATE>=none compares. */
const R=process.env.R||"/home/user/dawnblade-ai/";
const S=require(R+"tools/selfplay.js"),P=require(R+"engine/priority.js");const {J,SP}=S;
const hero=process.argv[2]||"viserai", foes=(process.argv[3]||"kayo,dorinthea").split(","), seeds=+(process.argv[4]||3);
const out=[];let links=0;
for(const foe of foes) for(let s=1;s<=seeds;s++) for(const first of [0,1]){
  const g=S.match(hero,foe,7919*s+first,first); const me=0;
  let decl={};
  const observe=(b,a,act,seat)=>{
    if(seat===me&&act.t==="defend"&&b.pend&&b.pend.card){
      const e=SP.explain(b,seat), sd=b.sides[seat], ln=J.linkNow(b);
      const c=(sd.hand||[]).find(x=>x&&x.uid===act.uid);
      const cfg=SP.seatCfg?SP.seatCfg(b,seat):SP.DEFAULTS; const wl=SP.wallOf(sd); decl[act.uid]={wallOf:wl, dr:J.drCoverNow(b,seat).map(x=>x.card.name+":"+x.def+"/c"+x.cost+(SP.affordableWithin(sd,x.card,cfg)?"":"!pay")+"@"+x.from), key:e.key, name:c?c.name:"(gear)", def:c?c.def:0, pow:ln?ln.power:null,tot:b.pend.total, wall:ln?ln.wall:null, hp:sd.hp, hand:(sd.hand||[]).length, nBH:(sd.blockH||[]).length, atk:b.pend.card.name};
    }
    if(b.step==="reaction"&&a.step!=="reaction"&&b.pend&&b.pend.card&&P.defendingPlayer(b)===me){
      const ln=J.linkNow(b), sd=b.sides[me];
      if(ln&&ln.power>0){ links++;
        const bh=(sd.blockH||[]).filter(u=>(sd.hand||[]).some(c=>c&&c.uid===u));
        const val=u=>J.defValueNow(b,me,u)||0;
        const red=bh.filter(u=>ln.wall-val(u)>=ln.power);
        if(red.length) out.push({foe,atk:b.pend.card.name,closePow:ln.power,closeWall:ln.wall,rx:(sd.blockRx||[]).map(x=>x&&(x.name||"")+":"+x.def),gear:(sd.blockG||[]).length,
          decls:bh.map(u=>Object.assign({red:red.includes(u)},decl[u]))});
      }
      decl={};
    }
  };
  S.play(g,4000,{observe});
}
const games=foes.length*seeds*2;
console.log("games",games,"links defended",links,"over",out.length);
const byKey={};out.forEach(o=>o.decls.forEach(d=>{if(d.red){const k=d.key+(d.pow!==o.closePow?" powMoved":"")+(o.rx.length?" +rx":"")+(o.gear?" +gear":"");byKey[k]=(byKey[k]||0)+1;}}));
console.log(byKey);
const cls={};out.forEach(o=>{const d=o.decls.find(x=>x.red)||{};let k;
 if(o.decls.some(x=>x.wallOf<x.wall)) k="C:wallOf<liveWall";
 else if(o.rx.length && o.closeWall-+(o.rx[o.rx.length-1].split(":")[1])<o.closePow && o.closePow-(o.closeWall-+(o.rx[o.rx.length-1].split(":")[1]))<=1 && !o.decls.some(x=>x.key==="blockLethal"||x.key==="blockReach")) k="A:lastRx covers leak<=1"+(o.decls.some(x=>x.pow!==o.closePow)?" pumped":" nopump")+" nHand"+o.decls.length+" rx"+o.rx.length+(o.decls.some(x=>x.dr.some(d=>d.startsWith("Sigil of Suffering")))?" sigil":"");
 else if(o.decls.some(x=>x.key==="blockLethal"||x.key==="blockReach")) k="D:lethal/reach";
 else if(o.rx.length) k="B:hand+rx other"; else k="E:other";
 cls[k]=(cls[k]||0)+1; if(k.startsWith("E")||k.startsWith("B")) (cls[k+"_ex"]=cls[k+"_ex"]||[]).push(JSON.stringify(o).slice(0,500));});
for(const k in cls) if(!k.endsWith("_ex")) console.log(k,cls[k]);
for(const k in cls) if(k.endsWith("_ex")) cls[k].slice(0,3).forEach(x=>console.log(k,x));
out.slice(0,+(process.argv[5]||0)).forEach(o=>console.log(JSON.stringify(o)));
