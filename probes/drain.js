/* node drain.js hero foe seed first: play to the first reaction step at pace 0, then log every beat's kind and length until the queue is empty */
const R=process.env.ROOT||"/home/user/dawnblade-ai/",pw=require("playwright"),D=require(R+"tools/ui-drive.js"),{pathToFileURL}=require("url");
const [,,a="iyslander",f="viserai",s=3,fi=1]=process.argv;
(async()=>{const b=await D.launch(pw,"chromium"),{page:p}=await D.openPage(pw,b,"chromium",[393,852],pathToFileURL(R+"play.html").href+`?hero=${a}&foe=${f}&seed=${s}&first=${fi}&pace=0`,[],true);
await p.waitForSelector(".stage .bout",{timeout:30000});
const r=await p.evaluate(async()=>{const d=DawnUIApp.director(),log=[],q=d.enqueue;let t0=performance.now(),last=null;d.enqueue=x=>{const g=x.begin;x.begin=function(c){const n=performance.now();if(last)log.push([last[0],Math.round(n-last[1])]);last=[x.kind,n];if(g)return g.call(x,c);};return q.call(d,x);};
for(let i=0;i<400;i++){const ss=DawnUIApp.session(),st=ss.state();if(st.over||st.step==="reaction"&&st.pend&&st.turn>3)break;const m=DawnJudge.waitingOn(st)===0&&DawnSparring.act(st,0,{});if(m)ss.submit(m);await new Promise(r=>setTimeout(r,0));}
const dep=d.depth(),t1=performance.now();await d.idle();const n=performance.now();if(last)log.push([last[0],Math.round(n-last[1])]);const by={};log.forEach(([k,v])=>{by[k]=by[k]||[0,0];by[k][0]++;by[k][1]+=v;});return {turn:DawnUIApp.session().state().turn,dep,drain:Math.round(n-t1),by};});
console.log(process.env.ROOT?"base":"new ",JSON.stringify(r));await b.close();})()
