/* node perfgame.js [w h hero foe seed secs]: a real game at real speed; frame times only while a V4 picture runs (.cg, .sk, a slot that goes or comes) */
const R=process.env.ROOT||"/home/user/dawnblade-ai/",pw=require("playwright"),D=require(R+"tools/ui-drive.js"),{pathToFileURL}=require("url");
const [,,w=393,h=852,a="viserai",f="enigma",s=3,secs=45]=process.argv;
(async()=>{const b=await D.launch(pw,"chromium"),{page:p}=await D.openPage(pw,b,"chromium",[+w,+h],pathToFileURL(R+"play.html").href+`?hero=${a}&foe=${f}&seed=${s}&first=0`,[],true);
await p.waitForSelector(".stage .bout",{timeout:30000});
await p.evaluate(()=>{window.__f=[];window.__o=[];let l=performance.now();const t=()=>{const n=performance.now(),q=document.querySelector(".cg,.sk,.arenahit.gone,.arenahit.coming");(q?window.__f:window.__o).push(n-l);l=n;requestAnimationFrame(t)};requestAnimationFrame(t);
setInterval(()=>{const st=DawnUIApp.session().state();if(st.over||DawnUIApp.director().depth())return;const m=DawnJudge.waitingOn(st)===0&&DawnSparring.act(st,0,{});if(m)DawnUIApp.session().submit(m);},120)});
await p.waitForTimeout(secs*1000);const r=await p.evaluate(()=>[["change",__f],["rest",__o]].map(([k,v])=>{v=v.slice(3).sort((x,y)=>x-y);const q=z=>v[Math.floor(v.length*z)].toFixed(1);return `${k}: ${v.length} frames p50 ${q(.5)} p95 ${q(.95)} p99 ${q(.99)} max ${q(.9999)}`}));console.log(r.join("\n"));await b.close();})()
