/* node slide.js [eng] [pace] : how long a page turn takes to settle in a live game (ROOT = the tree). Run ALONE. */
const R=process.env.ROOT+"/",pw=require("playwright"),D=require(R+"tools/ui-drive.js"),{pathToFileURL}=require("url");const [,,eng="webkit",pace="0"]=process.argv;
(async()=>{const b=await D.launch(pw,eng);const {page:p}=await D.openPage(pw,b,eng,[393,852],pathToFileURL(R+"play.html").href+"?hero=viserai&foe=fai&seed=1062&first=0"+(pace==="0"?"&pace=0":""),[],false);await p.waitForSelector(".stage .bout");
const r=await p.evaluate(async()=>{const g=DawnUIApp.pager(),w=ms=>new Promise(f=>setTimeout(f,ms)),out=[];let i=0;
setInterval(()=>{try{const s=DawnUIApp.session(),st=s.state();if(st.over)return;const x=DawnSparring.act(st,0,{});if(x)s.submit(x);}catch(e){}},700);
for(let k=0;k<22;k++){const t=performance.now();g.go(["you","table","opp","table"][i++%4],"x");while(g.g.moving&&performance.now()-t<4000)await w(10);out.push(Math.round(performance.now()-t));await w(300);}return out;});
r.sort((a,b)=>a-b);console.log(R.split("/").slice(-2)[0],eng,pace,"median",r[11],"worst",r.slice(-5).join(" "));await b.close();})();
