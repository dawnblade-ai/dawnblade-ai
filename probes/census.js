/* node census.js <part> <of> <w> <h> [engine] [secs]: each hero once as you, a different foe, real pace; shots at fixed moments + a look for broken things */
const R=process.env.CENSUS_ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const H="kayo iyslander viserai dash bravo azalea dorinthea fai enigma arakni blaze boltyn briar gravy lyath viseraibw prism".split(" ");
const [,,part,of,w,h,eng="chromium",secs="42"]=process.argv;const out=process.env.SP+"/cen";fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await D.launch(pw,eng);
for(let i=+part;i<H.length;i+=+of){const hero=H[i],foe=H[(i+5)%H.length],errs=[];const {page:p,ctx}=await D.openPage(pw,b,eng,[+w,+h],pathToFileURL(D.PLAY).href+`?hero=${hero}&foe=${foe}&seed=c${i}&first=${i%2}`,errs,true);
 try{await p.waitForSelector(".stage .bout",{timeout:15000});
 await p.evaluate(()=>{const s=DawnUIApp.session();const o=window.__c={bad:{},turns:0,n:0,inv:0};const note=(k,v)=>{const x=o.bad[k]||(o.bad[k]={n:0,v});x.n++;};
  setInterval(()=>{try{const st=s.state();o.turns=st.turn||o.turns;if(st.over)return;const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}catch(e){note("submit "+e.message);}},420);
  const vis=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>4&&r.left<innerWidth-4&&+getComputedStyle(e).opacity>.5;};
  setInterval(()=>{o.n++;
   document.querySelectorAll(".an-pile .an-n.head:not(.out) .an-tx b").forEach(e=>{if(e.scrollHeight>e.clientHeight+3||e.scrollWidth>e.clientWidth+1)note("HEAD cut "+e.textContent,[e.scrollHeight,e.clientHeight,e.scrollWidth,e.clientWidth]);});
   document.querySelectorAll(".stage img").forEach(e=>{if(e.complete&&!e.naturalWidth&&e.src)note("dead picture",e.src.slice(-30));});
   document.querySelectorAll("button").forEach(e=>{if(!vis(e))return;const r=e.getBoundingClientRect();if(r.right>innerWidth+1||r.left<-1){if(!e.closest(".handrow,.tray,.mat,[data-b=track]"))note("button off the side",e.textContent.slice(0,30)+Math.round(r.left)+","+Math.round(r.right));}});
   const T=document.body.innerText;const m=/undefined|NaN|\[object|\{[a-z]\}/.exec(T);if(m)note("raw text",T.slice(Math.max(0,m.index-30),m.index+20));
   if(window.DawnInvariants){try{const st=s.state();if(st!==o.last){o.last=st;o.inv++;(DawnInvariants.check(st)||[]).filter(x=>x.severity==="error").forEach(x=>note("INVARIANT",x.msg||x.id));}}catch(e){}}
  },150);});
 const want={open:()=>true,pay:()=>!!document.querySelector(".stage[data-state=t3]"),wall:()=>document.querySelectorAll('[data-b="wall"] .cd').length>=2,hit:()=>[...document.querySelectorAll(".pop")].some(e=>+getComputedStyle(e).opacity>.4),busy:()=>document.querySelectorAll(".arenahit").length>=4,pile:()=>document.querySelectorAll(".an-pile .an-n:not(.out):not(.away)").length>=3};
 const got=[];const t0=Date.now();await p.waitForTimeout(1500);
 while(Date.now()-t0<+secs*1000){for(const k of Object.keys(want))if(!got.includes(k)&&await p.evaluate("("+want[k].toString()+")()")){got.push(k);await p.screenshot({path:`${out}/${hero}-${w}-${k}.png`});}await p.waitForTimeout(90);}
 const o=await p.evaluate(()=>{const o=window.__c;return {bad:o.bad,n:o.n,inv:o.inv,turns:DawnUIApp.session().state().turn};});
 console.log(hero.padEnd(9),"v",foe.padEnd(9),w+"x"+h,"turn",o.turns,"looks",o.n,"states",o.inv,"shots",got.join(","),Object.keys(o.bad).length||errs.length?"BAD "+JSON.stringify(o.bad)+" "+JSON.stringify(errs.slice(0,2)):"clean");}
 catch(e){console.log(hero,"v",foe,"DRIVE",e.message.split("\n")[0]);}
 await p.close();}
await b.close();})();
