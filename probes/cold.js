/* node cold.js <net s3g|f3g|4g|none> <runs> [cpu] [warm] : ROOT; cold load -> loading line, title, then the first game by a direct link */
const pw=require("playwright"),ROOT=(process.env.ROOT||"/home/user/dawnblade-ai")+"/",mk=require("./h2.js");
const [,,net="f3g",runs=5,cpu=4,what="title"]=process.argv;
const N={s3g:[400,2000],f3g:[1600,562],"4g":[9000,85],none:null}[net];
const med=a=>{a=a.filter(x=>x!=null).sort((x,y)=>x-y);return a.length?Math.round(a[a.length>>1]):null;};
(async()=>{const sv=await mk(ROOT),b=await pw.chromium.launch({args:["--ignore-certificate-errors"],proxy:{server:sv.proxy}});
const out=[];for(let i=0;i<+runs;i++){const c=await b.newContext({viewport:{width:393,height:852},deviceScaleFactor:2,isMobile:true,hasTouch:true,ignoreHTTPSErrors:true,serviceWorkers:"block"}),p=await c.newPage();
 const err=[];p.on("pageerror",e=>err.push(String(e)));
 const d=await c.newCDPSession(p);await d.send("Network.enable");if(N)await d.send("Network.emulateNetworkConditions",{offline:false,latency:N[1],downloadThroughput:N[0]*1024/8,uploadThroughput:N[0]*1024/8});await d.send("Emulation.setCPUThrottlingRate",{rate:+cpu});
 await p.addInitScript(()=>{window.DAWN_CHANNEL=0;const M=window.__m={};window.__long=[];try{new PerformanceObserver(l=>l.getEntries().forEach(e=>__long.push([Math.round(e.startTime),Math.round(e.duration)]))).observe({type:"longtask",buffered:true});}catch(e){}
  const look=()=>{const n=performance.now();const fp=performance.getEntriesByName("first-contentful-paint")[0];if(!M.wait&&fp)M.wait=fp.startTime;
   if(!M.title&&document.querySelector('[data-screen="f1"] button'))M.title=n;
   if(!M.engine&&document.readyState!=="loading"&&window.DawnUIMenu&&window.DawnUITable&&window.DawnSparring&&window.DawnJudge&&window.DawnUIBoot)M.engine=n;
   if(!M.table&&document.querySelector(".stage .bout"))M.table=n;
   const im=[...document.querySelectorAll(".handrow img")];if(!M.card&&im.length&&im.some(x=>x.complete&&x.naturalWidth))M.card=n;requestAnimationFrame(look);};requestAnimationFrame(look);});
 const q=what==="table"?"?hero=kayo&foe=dorinthea&seed=7&first=0":"";
 await p.goto("https://dawn.test/play.html"+q,{waitUntil:"commit"});
 await p.waitForFunction(what==="table"?()=>__m.card:()=>__m.title&&__m.engine,null,{timeout:net==="s3g"?70000:25000,polling:50}).catch(async e=>{console.log("TIMEOUT",JSON.stringify(await p.evaluate(()=>({m:__m,scr:document.querySelector(".stage")&&document.querySelector(".stage").dataset.screen,html:document.body.innerText.slice(0,200),n:document.querySelectorAll("script").length,rs:document.readyState}))),err);});await p.waitForTimeout(300);
 const m=await p.evaluate(()=>({...__m,tbt:__long.reduce((a,x)=>a+Math.max(0,x[1]-50),0),worst:Math.max(0,...__long.map(x=>x[1]))}));m.err=err.length;if(err.length)console.log(err[0]);out.push(m);if(process.env.V)console.log(JSON.stringify(m));await c.close();}
 const k=["wait","title","engine","table","card","tbt","worst","err"];console.log(ROOT.split("/").slice(-2)[0].padEnd(12),what,net,"cpu"+cpu,"x"+runs,k.filter(x=>out.some(o=>o[x]!=null)).map(x=>x+" "+med(out.map(o=>o[x]))).join(" · "));
 await b.close();sv.close();process.exit(0);})();
