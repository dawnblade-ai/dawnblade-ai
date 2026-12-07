/* CARD FATE CENSUS (handoff 23, M11 close): where every copy of one card went once drawn, and whether it was ever
   LEGAL to play first (own turn / the foe's). Usage: node tools/card-fate.js [hero] [card] [seeds]
   Fates read off the transition that took the copy out of hand: "played", "pitch(payConfirm)" (pitched for a cost),
   "grave(pass) theirs" (a block resolved), "arsenal", "held" (still in hand at the end). The second list is what the
   seat PLAYED instead while an unplayed copy sat legal on its own turn. Defaults: viseraibw, "Runechant of Lust", 1. */
const R=__dirname+"/../";
const {match, play, W, J} = require(R+"tools/selfplay.js");
const HERO=process.argv[2]||"viseraibw", CARD=process.argv[3]||"Runechant of Lust", SEEDS=+(process.argv[4]||1);
const foes=W.HEROES.map(h=>h.k).filter(k=>k!==HERO);
const fate={}, U={}; // uid -> {legalOwn,legalOff,fate}
const inst={};
for(const f of foes) for(let s=1;s<=SEEDS;s++) for(const first of [0,1]){
  const g=match(HERO,f,s*7919+foes.indexOf(f),first); const gk=f+s+first;
  const end=play(g,4000,{observe(b,n,a,seat){
    const sd=b.sides[0];
    for(const c of (sd.hand||[])) if(c&&c.name===CARD){ const k=gk+c.uid; const u=U[k]||(U[k]={own:0,off:0,fate:null,insteadOwn:{}});
      if(!u.fate && J.legal(b,{t:"play",uid:c.uid,from:"hand"},0)===null){ if(b.turnPlayer===0) u.own++; else u.off++;
        if(seat===0&&b.turnPlayer===0&&b.phase==="action"&&a.t==="play"&&a.uid!==c.uid){const x=(sd.hand||[]).concat(sd.arsenal||[]).find(z=>z&&z.uid===a.uid); const nm=x?x.name:"?"; u.insteadOwn[nm]=(u.insteadOwn[nm]||0)+1;} } }
    if(seat!==0) return;
    const ids=[].concat(a.uid!=null?[a.uid]:[],a.uids||[],a.pitch||[],a.pay||[]);
    for(const c of (sd.hand||[])) if(c&&c.name===CARD){const u=U[gk+c.uid]; if(u.fate) continue;
      const inHand=x=>(x.sides[0].hand||[]).some(z=>z&&z.uid===c.uid);
      if(!inHand(n)){ const z=["pitch","grave","arsenal","board","deck","banish"].find(z=>{const v=n.sides[0][z];return Array.isArray(v)?v.some(q=>q&&q.uid===c.uid):(v&&v.uid===c.uid)});
        u.fate=(a.t==="play"&&a.uid===c.uid)?"played":(a.t==="defend"&&a.uid===c.uid)?"blocked":(z||"?")+"("+a.t+")"; u.turnMine=b.turnPlayer===0; }}
  }});
}
const v=Object.values(U); const c=f=>v.filter(f).length;
const F={}; v.forEach(u=>{const k=(u.fate||"held")+(u.fate?(u.turnMine?" mine":" theirs"):"");F[k]=(F[k]||0)+1});
console.log("copies",v.length,"legal ever",c(u=>u.own+u.off>0),"legal on own turn",c(u=>u.own>0),"legal off turn",c(u=>u.off>0));
console.log("fates",F);
const I={}; v.filter(u=>u.fate!=="played").forEach(u=>Object.entries(u.insteadOwn).forEach(([k,n])=>I[k]=(I[k]||0)+n));
console.log("own-turn plays made instead while it sat legal (unplayed copies):",Object.entries(I).sort((a,b)=>b[1]-a[1]).slice(0,12));
