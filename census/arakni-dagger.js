const R=process.env.REPO||"/home/user/dawnblade-ai/";const S=require(R+"tools/selfplay.js");const keys=S.W.HEROES.map(h=>h.k);
const t={turns:0,dagSwing:0,stPlayed:0,stHeldTurns:0,stHeldNoSwing:0,stHeldNoSwingRes:0,pitchedST:0, acts:{}};
for(const b of keys){ if(b==="arakni") continue; for(const f of [0,1]){ const g=S.match("arakni",b,7919+f,f);
  let cur=null;
  const observe=(bf,af,act,seat)=>{
    if(bf.turn!==(cur&&cur.turn)){ if(cur&&cur.mine){ t.turns++; if(cur.st){ t.stHeldTurns++; if(!cur.sw){ t.stHeldNoSwing++; if(cur.res>=2) t.stHeldNoSwingRes++; } } }
      const sd=bf.sides[0]; cur={turn:bf.turn,mine:bf.turnPlayer===0,sw:false,st:(sd.hand||[]).some(c=>c&&c.name==="Scar Tissue"),res:(sd.hand||[]).reduce((x,c)=>x+(c?c.pitch||0:0),0)-((sd.hand||[]).find(c=>c&&c.name==="Scar Tissue")?1:0)}; }
    if(seat!==0) return;
    const sd=bf.sides[0];
    if(act.t==="activate"||act.t==="attack"){ const gx=(sd.gear||[]).find(x=>x&&x.uid===act.uid); if(gx&&/Dagger/.test(gx.tt)){ t.dagSwing++; cur.sw=true; } }
    if(act.t==="play"){ const c=(sd.hand||[]).concat(sd.arsenal?[sd.arsenal]:[]).find(x=>x&&x.uid===act.uid); if(c&&c.name==="Scar Tissue") t.stPlayed++; }
    t.acts[act.t]=(t.acts[act.t]||0)+1;
  };
  S.play(g,4000,{observe}); } }
console.log(JSON.stringify(t));
