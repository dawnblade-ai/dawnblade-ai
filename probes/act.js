/* node act.js <case> [runs] [cpu]: ROOT; a finger on a live table. Each case: ms from the touch to the first frame that shows a change, the worst frame gap in the 500 ms after, long tasks. TR=1 prints the main thread's big slices.
   cases: swipe1 (first turn of a page), swipe1opp, swipe2, tap (a playable hand card), tap2 (again), main (the main button) */
const pw=require("playwright"),R=(process.env.ROOT||"/home/user/dawnblade-ai")+"/",D=require(R+"tools/ui-drive.js"),{pathToFileURL}=require("url");
const [,,cases="swipe1",runs=5,cpu=4]=process.argv;const med=a=>{a=a.slice().sort((x,y)=>x-y);return a[a.length>>1];};
(async()=>{const b=await D.launch(pw,"chromium");const res={};for(let i=0;i<+runs;i++){const {page:p,context:c}=await D.openPage(pw,b,"chromium",[393,852],pathToFileURL(R+"play.html").href+(process.env.Q||"?hero=viserai&foe=fai&seed=1062&first=0"),[],true);
await p.waitForSelector(".stage .bout");await p.waitForTimeout(1500);const cdp=await c.newCDPSession(p);
if(process.env.TURN)await p.evaluate(async turn=>{const s=DawnUIApp.session(),T0=performance.now();while(performance.now()-T0<18000){const st=s.state(),d=DawnUIApp.director();if(d.skip)d.skip();if(st.over||(st.turn>=turn&&DawnJudge.waitingOn(st)===0&&(st.sides[0].hand||[]).length>=2))break;if(DawnJudge.waitingOn(st)===0){const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}await new Promise(r=>setTimeout(r,0));}},+process.env.TURN).then(()=>p.waitForTimeout(1500));
await p.evaluate(()=>{window.__fr=[];let l=0;(function f(t){if(l)__fr.push([t,t-l]);l=t;requestAnimationFrame(f);})(performance.now());window.__lt=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__lt.push([e.startTime,e.duration]))).observe({type:"longtask",buffered:true});
 window.__ev=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__ev.push([e.name,e.startTime,e.duration,e.processingEnd-e.processingStart]))).observe({type:"event",durationThreshold:16});});
await cdp.send("Emulation.setCPUThrottlingRate",{rate:+cpu});await p.waitForTimeout(400);
for(const k of cases.split(",")){
 let ev=[];if(process.env.TR&&i===0){cdp.on("Tracing.dataCollected",x=>ev.push(...x.value));await cdp.send("Tracing.start",{categories:"devtools.timeline,disabled-by-default-devtools.timeline,v8.execute",transferMode:"ReportEvents"});}
 const t0=await p.evaluate(()=>performance.now());const T=(type,x,y)=>cdp.send("Input.dispatchTouchEvent",{type,touchPoints:type==="touchEnd"?[]:[{x,y}]});
 if(/^swipe/.test(k)){const d=/opp/.test(k)?-1:1,x0=d>0?70:320,y=300;await T("touchStart",x0,y);for(let q=1;q<=16;q++){await T("touchMove",x0+d*q*15,y);await new Promise(r=>setTimeout(r,12));}await T("touchEnd");}
 else {const pt=await p.evaluate(k=>{const st=DawnUIApp.session().state();window.__at="turn "+st.turn+" hand "+st.sides[0].hand.length+(st.over?" over":"");let e=k==="main"?document.querySelector(".hub .btn.primary"):document.querySelector(".handrow .cd.ready,.handrow .cd.play,.handrow .cd");const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+Math.min(40,r.height/2),e.className,e.innerText.slice(0,40)]},k);if(i===0)console.log(k,await p.evaluate(()=>window.__at));await T("touchStart",pt[0],pt[1]);await new Promise(r=>setTimeout(r,60));await T("touchEnd");}
 await p.waitForTimeout(700);
 if(process.env.TR&&i===0){await new Promise(async r=>{cdp.once("Tracing.tracingComplete",r);await cdp.send("Tracing.end");});const main=ev.filter(e=>e.ph==="X"&&e.dur>4000&&!/RunTask|ThreadController/.test(e.name));const min=Math.min(...ev.filter(e=>e.ts).map(e=>e.ts));main.sort((a,b)=>a.ts-b.ts).slice(0,60).forEach(e=>console.log("  ",((e.ts-min)/1000).toFixed(0).padStart(5),(e.dur/1000).toFixed(1).padStart(6),e.tid,e.name,JSON.stringify(e.args&&(e.args.data||e.args.beginData||{})).slice(0,140)));}
 const r=await p.evaluate(t0=>{const a=__fr.filter(x=>x[0]>=t0);return {worst:Math.max(...a.map(x=>x[1])),slow:a.filter(x=>x[1]>20).length,lt:__lt.filter(x=>x[0]>=t0).reduce((s,x)=>Math.max(s,x[1]),0),ev:Math.max(0,...__ev.filter(x=>x[1]>=t0).map(x=>x[2]))};},t0);
 (res[k]=res[k]||[]).push(r);if(/^tap/.test(k)||k==="main"){}
 if(/^swipe/.test(k)){await p.evaluate(()=>DawnUIApp.pager().go("table","x"));await p.waitForTimeout(500);}}
await c.close();}
for(const k in res)console.log(R.split("/").slice(-2)[0].padEnd(12),k.padEnd(10),"x"+runs,"worst frame",med(res[k].map(x=>x.worst)).toFixed(0),"["+res[k].map(x=>x.worst.toFixed(0)).join(" ")+"]","frames>20ms",med(res[k].map(x=>x.slow)),"longest task",med(res[k].map(x=>x.lt)).toFixed(0),"input-to-paint",med(res[k].map(x=>x.ev)));
await b.close();})();
