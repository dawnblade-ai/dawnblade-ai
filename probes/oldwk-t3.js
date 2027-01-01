/* same page, same size, same seed: old WebKit against today's two engines, box by box */
const L=require("./lib.js"),fs=require("fs");const pw=require("playwright");const O=__dirname+"/shots";
const W=+(process.argv[2]||393),H=+(process.argv[3]||700);
const frame=q=>`<!doctype html><body style="margin:0;background:#300"><iframe id=f style="border:0;width:${W}px;height:${H}px" src="/play.html${q}"></iframe>`;
const SCR={title:["?story=0",null],sel:["?screen=sel",null],table:["?hero=kayo&foe=dorinthea&seed=7&first=0&pace=0",null],
 mid:["?hero=iyslander&foe=viserai&seed=3&first=0&pace=0","mid"],prism:["?hero=prism&foe=enigma&seed=5&first=1&pace=0","mid"],multi:["?story=0","multi"],menu:["?hero=kayo&foe=dorinthea&seed=7&first=0&pace=0","hub-left"]};
const SEEN="for(const k of ['dawnui.story','dawnblade.story'])localStorage.setItem(k,'1');";
const dump=()=>{const o={};for(const e of document.querySelectorAll("[data-b]")){const r=e.getBoundingClientRect(),k=e.getAttribute("data-b");let n=k,i=1;while(o[n])n=k+"#"+(++i);o[n]=[r.left,r.top,r.width,r.height].map(Math.round);}return o;};
const act=(how)=>{ if(how==="mid"){const s=window.DawnUIApp.session();let n=0;while(n<60&&!s.state().over){const g=s.state();if(s.holder&&s.holder()===s.seat){const a=window.DawnSparring.act(g,s.seat,{search:false});if(!a)break;s.submit(a);n++;}else break;}return n;} const e=document.querySelector('[data-b="'+how+'"]');if(e)e.click();return !!e;};
(async()=>{const srv=await L.site((p,b)=>p==="/play.html"?b.replace("<head>","<head>"+L.EARS):b);
 const old=srv.listeners("request")[0];srv.removeAllListeners("request");srv.on("request",(q,r)=>{if(q.url.startsWith("/frame?")){r.writeHead(200,{"content-type":"text/html"});return r.end(frame(decodeURIComponent(q.url.slice(6))));}old(q,r);});
 const base=`http://127.0.0.1:${srv.address().port}/frame`;const out={};
 const X=await L.open(4470+(W%20));
 const inF=(f,...a)=>X.run("const w=document.getElementById('f').contentWindow;return w.eval('('+arguments[0]+')').apply(w,arguments[1])",String(f),a);
 out.old={};
 for(const k in SCR){await X.go(base+SCR[k][0]);await X.wait(2500);if(SCR[k][1]){let c=0;for(let i=0;i<(SCR[k][1]==="mid"?14:1);i++){await inF(act,SCR[k][1]);await X.wait(SCR[k][1]==="mid"?350:900);}}
   out.old[k]=await inF(dump);const e=await inF(()=>window.__errs);if(e.length)console.log("OLD errs",k,e.slice(0,4));await X.shot(O+`/old-${k}-${W}.png`);}
 await X.close();
 for(const eng of ["chromium","webkit"]){const D=require(L.ROOT+"/tools/ui-drive.js");const b=await D.launch(pw,eng);const c=await b.newContext({viewport:{width:1280,height:720}});const p=await c.newPage();out[eng]={};
  for(const k in SCR){await p.goto(base+SCR[k][0]);await p.waitForTimeout(2200);const f=p.frames()[1];if(SCR[k][1])for(let i=0;i<(SCR[k][1]==="mid"?14:1);i++){await f.evaluate(act,SCR[k][1]);await p.waitForTimeout(SCR[k][1]==="mid"?350:900);}out[eng][k]=await f.evaluate(dump);await p.screenshot({path:O+`/${eng}-${k}-${W}.png`});}
  await b.close();}
 srv.close();fs.writeFileSync(O+`/boxes-${W}x${H}.json`,JSON.stringify(out));
 const far=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
 for(const k in SCR){const o=out.old[k],c=out.chromium[k],w=out.webkit[k];const ks=Object.keys(o);const miss=Object.keys(w).filter(x=>!(x in o)),more=ks.filter(x=>!(x in w));
  const d=ks.filter(x=>w[x]&&far(o[x],w[x])>4).map(x=>x+" old "+o[x]+" wk "+w[x]+(c[x]?" cr "+c[x]:""));console.log("==",k,ks.length,"boxes; only new:",miss.slice(0,8).join(" "),"| only old:",more.slice(0,8).join(" "),"| moved",d.length);d.slice(0,14).forEach(x=>console.log("   ",x));}
 process.exit(0);})().catch(e=>{console.error(e);process.exit(1)});
