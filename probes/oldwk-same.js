/* same.js <engine> <locale> <seeds> <slice i/n>: the same self-play games in a browser; prints one digest a game */
const L=require("./lib.js"),pw=require("playwright");const [,,eng,loc,seeds,slice]=process.argv;const [si,sn]=(slice||"0/1").split("/").map(Number);
const game=(a,b,seed,eps)=>{const W=window,{state}=W.DawnUISession.deal({hero:a,foe:b,seed,first:0,wear:2},W);let g=state,n=0,h=5381,dump=[];const mix=s=>{for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;};mix(W.DawnWire.hash(g));
  let r=W.DawnRNG.make(seed+"chaos");
  for(let i=0;i<(eps?120:4000)&&!g.over;i++){let m=false;for(const s of[0,1]){let act=null;
      const x=W.DawnRNG.next(r);r=x.rng;if(eps&&x.v<eps){const ms=W.DawnJudge.moves(g,s);if(ms.length){const y=W.DawnRNG.next(r);r=y.rng;act=ms[Math.floor(y.v*ms.length)];}}
      if(!act)act=W.DawnSparring.act(g,s);if(!act)continue;const o=W.DawnJudge.reduce(g,act,s);if(o.error)continue;g=o.state;n++;m=true;const k=W.DawnWire.hash(g);mix(JSON.stringify(act)+k);dump.push(k);}if(!m)break;}
  return a+" "+b+" "+seed+" "+n+" "+(g.over?1:0)+" "+h.toString(16);};
(async()=>{const srv=await L.site();const url=`http://127.0.0.1:${srv.address().port}/play.html?story=0`;let run,close;
 if(eng==="old"){const X=await L.open(4480+si);await X.go(url);await X.until(()=>!!(window.DawnUISession&&window.DawnSparring&&window.DAWN_POOL&&window.DawnWire),20000);run=(f,...a)=>X.run(f,...a);close=()=>X.close();}
 else{const D=require(L.ROOT+"/tools/ui-drive.js");const b=await D.launch(pw,eng);const c=await b.newContext({locale:loc});const p=await c.newPage();await p.goto(url);await p.waitForFunction(()=>!!(window.DawnUISession&&window.DawnSparring&&window.DAWN_POOL&&window.DawnWire));console.error(await p.evaluate(()=>navigator.language+" "+["ch","cz","h","i","y","aa","z"].sort((a,b)=>a.localeCompare(b)).join()+" "+["a-2","a1","a_3"].sort((a,b)=>a.localeCompare(b)).join()));run=(f,...a)=>p.evaluate(([f,a])=>(0,eval)("("+f+")")(...a),[String(f),a]);close=()=>b.close();}
 const hs=await run(()=>window.HEROES.map(h=>h.k));let i=0;
 for(let s=1;s<=+seeds;s++)for(let x=0;x<hs.length;x++){const y=(x+s*5+3)%hs.length;if((i++)%sn!==si)continue;console.log(await run(game,hs[x],hs[y],"same"+s,s%2?0:0.2));}
 await close();srv.close();process.exit(0);})().catch(e=>{console.error(e.message);process.exit(1)});
