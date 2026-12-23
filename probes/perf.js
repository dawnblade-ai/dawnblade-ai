/* node stage.js <w> <h> [eng] [cases] : one live table with an attack on the chain; each outcome is told to it by hand, slowed K times, shot at the named moments. env TAG RM SPEED */
const R=process.env.ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const [,,w,h,eng="chromium",cs="h1o,h4o,h9o,h5y,bl,pr,kor,koy,fx2"]=process.argv;const tag=process.env.TAG||"st";const out=process.env.SP+"/shots/"+tag;fs.mkdirSync(out,{recursive:true});const K=+(process.env.K||7);
const INIT=`(()=>{window.__K=.02;const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)*window.__K,...a);const an=Element.prototype.animate;Element.prototype.animate=function(k,o){const q=window.__K;if(o&&typeof o==="object")o={...o,duration:o.duration*q,delay:(o.delay||0)*q};return an.call(this,k,o);};${process.env.SPEED?`localStorage.setItem("dawnui.speed","${process.env.SPEED}");`:""}})()`;
const T={h:[120,262,360,520,640,760],b:[150,240,330,480,640,820],p:[190,300,450,600,760,880],k:[190,260,420,560,760,960]};
(async()=>{const b=await D.launch(pw,eng);const errs=[];const {page:p}=await D.openPage(pw,b,eng,[+w,+h],pathToFileURL(R+"play.html").href+`?hero=${process.env.HERO||"kayo"}&foe=${process.env.FOE||"dorinthea"}&seed=${process.env.SEED||7}&first=0`,errs,true,INIT);
if(process.env.RM)await p.emulateMedia({reducedMotion:"reduce"});
await p.waitForSelector(".stage .bout",{timeout:30000});const t0=Date.now();let ok=false;
while(Date.now()-t0<25000){ok=await p.evaluate(()=>{const s=DawnUIApp.session(),st=s.state(),q=st.pend&&!DawnUIApp.director().depth()&&(((st.sides[0].blockH||[]).length+(st.sides[0].blockG||[]).length)||((st.sides[1].blockH||[]).length+(st.sides[1].blockG||[]).length));
 if(q&&document.querySelectorAll('.wall:not(.anchor) .cd').length)return true;if(DawnJudge.waitingOn(st)===0&&!DawnUIApp.director().depth()){const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}return false;});if(ok)break;await p.waitForTimeout(60);}
if(!ok){console.log("no wall",errs);process.exit(1);}
await p.waitForTimeout(600);
await p.evaluate(()=>{const s=DawnUIApp.session(),st=s.state(),d=DawnUIApp.director();window.__wall=[];
 document.querySelectorAll('.wall:not(.anchor) .cd').forEach(e=>e.style.visibility="hidden");
 const def=(st.sides[0].blockH||[]).length+(st.sides[0].blockG||[]).length?0:1,sd=st.sides[def];const wall=(sd.hand||[]).filter(c=>(sd.blockH||[]).includes(c.uid)).concat((sd.gear||[]).filter(c=>(sd.blockG||[]).includes(c.uid)));
 const L=document.querySelector(".an-layer"),ly=DawnUILayout.create(()=>document.querySelector(".stage"),0,new Map());
 ly.offscreen=()=>{const g=DawnUIApp.pager&&DawnUIApp.pager()&&DawnUIApp.pager().g;return !!g&&g.page!=='table'&&!g.moving;};
 const mk=()=>DawnUIAnnounce.createAnnouncer({director:d,viewer:0,view:{names:["Kayo","Dorinthea"]},layer:L,layout:ly,size:{w:innerWidth,h:L.clientHeight},onLand(){window.__K=.02;window.__b=null;window.__done=1;}});
 const q=d.enqueue;d.enqueue=b=>{const g=b.begin;b.begin=function(x){window.__b=performance.now();if(g)return g.call(b,x);};return q.call(d,b);};
 window.__go=(c,K)=>{window.__done=0;window.__K=K;const base={attacker:st.pend.card,wall,power:7,stopped:3,source:st.pend.card.name,line:{sub:st.pend.card.name}};let x;const m=/^h(\d+)([oy])/.exec(c);
  if(m)x={kind:"hit",side:m[2]==="o"?1:0,dmg:+m[1],from:.9,to:.6,...base};else if(c==="bl")x={kind:"tell",seat:def,...base,stopped:8,slab:{label:"NO DAMAGE",line:"BLOCKED",seat:def}};
  else if(c==="pr")x={kind:"prevent",side:1,...base,power:4};else if(c==="kor")x={kind:"ko",side:1,winner:0,dmg:9,from:.4,to:0,...base};else if(c==="koy")x={kind:"ko",side:0,winner:1,dmg:4,from:.2,to:0,...base};else x={kind:"hit",side:1,dmg:2,from:.9,to:.8,source:"Runechant"};
  mk().play([x]);};});
if(process.env.PG){await p.evaluate(()=>{window.__K=.02;});await p.evaluate(x=>DawnUIApp.pager().go(x,"dot"),process.env.PG);await p.waitForTimeout(700);console.log("page",await p.evaluate(()=>[document.querySelector(".stage").getAttribute("data-page"),JSON.stringify(Object.keys(DawnUIApp.pager().g)),DawnUIApp.pager().g.page].join(" ")));}
const cdp=await p.context().newCDPSession(p);await cdp.send("Emulation.setCPUThrottlingRate",{rate:+(process.env.CPU||4)});
for(const c of cs.split(",")){const all=[];for(let n=0;n<4;n++){await p.evaluate(()=>new Promise(f=>setTimeout(f,300/__K)));
 all.push(await p.evaluate(async c=>{const raf=()=>new Promise(f=>requestAnimationFrame(f));await raf();await raf();const t=[];let on=1;(async()=>{let l=await raf();while(on){const x=await raf();t.push(x-l);l=x;}})();const d0=performance.now();__go(c,1);while(!window.__done&&performance.now()-d0<4000)await raf();on=0;return {t,ms:performance.now()-d0};},c));}
 const t=all.slice(1).flatMap(x=>x.t).sort((x,y)=>x-y);const q=f=>Math.round(t[Math.floor(t.length*f)]*10)/10;console.log(c,"frames",t.length,"p50",q(.5),"p95",q(.95),"p99",q(.99),"max",Math.round(t[t.length-1]),"over 20ms",t.filter(x=>x>20).length,"beat ms",all.map(x=>Math.round(x.ms)).join("/"));}
await b.close();})();