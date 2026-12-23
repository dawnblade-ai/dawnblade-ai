/* node film.js <hero> <foe> <seed> <w> <h> [eng] [kinds] [max] [K]: a real game played by the engine for both seats; every wanted beat is slowed K times and shot as a strip */
const R=process.env.ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const [,,hero,foe,seed,w,h,eng="chromium",kinds="hit,deflect,prevent,lethal,ko",max="8",K="8"]=process.argv;const tag=process.env.TAG||"a";const out=process.env.SP+"/shots/"+tag;fs.mkdirSync(out,{recursive:true});
const INIT=`(()=>{window.__K=.02;const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)*window.__K,...a);const an=Element.prototype.animate;
Element.prototype.animate=function(k,o){const q=window.__K;if(o&&typeof o==="object")o={...o,duration:o.duration*q,delay:(o.delay||0)*q};return an.call(this,k,o);};
${process.env.RM?"const mm=window.matchMedia;window.matchMedia=q=>/reduced-motion: reduce/.test(q)?{matches:true,addListener(){},addEventListener(){},removeEventListener(){}}:mm.call(window,q);":""}
})()`;
(async()=>{const b=await D.launch(pw,eng);const errs=[];const {page:p}=await D.openPage(pw,b,eng,[+w,+h],pathToFileURL(R+"play.html").href+`?hero=${hero}&foe=${foe}&seed=${seed}&first=${process.env.FIRST||0}`,errs,true,INIT);
if(process.env.RM)await p.emulateMedia({reducedMotion:"reduce"});
await p.waitForSelector(".stage .bout",{timeout:30000});
await p.evaluate(([kinds,K])=>{const d=DawnUIApp.director(),q=d.enqueue;window.__b=null;window.__log=[];const W=new Set(kinds.split(","));
 d.enqueue=function(b){if(W.has(b.kind)){const bg=b.begin,cm=b.commit;b.begin=function(x){window.__K=K;window.__b={kind:b.kind,dmg:b.dmg,side:b.side,t:performance.now()};if(bg)return bg.call(b,x);};b.commit=function(x){window.__K=.02;window.__b=null;if(cm)return cm.call(b,x);};}return q.call(d,b);};
 setInterval(()=>{if(window.__K>1)document.getAnimations().forEach(a=>{if((a instanceof CSSAnimation||a instanceof CSSTransition)&&a.playbackRate===1)a.playbackRate=1/window.__K;});},16);},[kinds,+K]);
const strips=[];let cur=null,t0=Date.now(),lim=+(process.env.LIM||70)*1000;
while(Date.now()-t0<lim){const r=await p.evaluate(()=>{const s=DawnUIApp.session(),st=s&&s.state();return {b:window.__b?{...window.__b,el:(performance.now()-window.__b.t)/window.__K}:null,hold:st?DawnJudge.waitingOn(st):null,over:st&&st.over,live:!!DawnUIApp.director().depth()};});
 if(r.b){const id=r.b.t;if(!cur||cur.id!==id){cur={id,kind:r.b.kind,dmg:r.b.dmg,side:r.b.side,f:[]};strips.push(cur);}
  const fn=`${out}/s${strips.length}-${cur.f.length}.png`;await p.screenshot({path:fn});cur.f.push([Math.round(r.b.el),fn]);continue;}
 if(cur&&strips.length>=+max)break;cur=null;
 if(r.over)break;
 if(!r.live&&r.hold===0)await p.evaluate(()=>{const s=DawnUIApp.session(),a=DawnSparring.act(s.state(),0,{});if(a)s.submit(a);});
 await p.waitForTimeout(r.live?40:20);}
fs.writeFileSync(`${out}/strips.json`,JSON.stringify(strips));
console.log(hero,foe,seed,w,eng,strips.map(s=>`${s.kind}${s.dmg!=null?":"+s.dmg:""}@${s.side}x${s.f.length}`).join(" "),errs.slice(0,3));
/* the contact sheet */
const N=+(process.env.COLS||8);const c=await b.newContext({viewport:{width:N*200+20,height:800},deviceScaleFactor:1});const g=await c.newPage();
const pick=f=>{if(f.length<=N)return f;const o=[];for(let i=0;i<N;i++)o.push(f[Math.round(i*(f.length-1)/(N-1))]);return o;};
await g.setContent(`<body style="margin:6px;background:#222;color:#fff;font:12px sans-serif">${strips.map((s,i)=>`<div>${i+1} ${s.kind} ${s.dmg??""} side ${s.side}</div><div style="display:flex;gap:4px;margin-bottom:8px">${pick(s.f).map(([t,f])=>`<div><img style="width:192px;height:${process.env.CROP||Math.round(192*h/w)}px;object-fit:cover;object-position:top" src="data:image/png;base64,${fs.readFileSync(f).toString("base64")}"><div>${t}</div></div>`).join("")}</div>`).join("")}</body>`);
await g.screenshot({path:`${out}/sheet.png`,fullPage:true});await b.close();})();
