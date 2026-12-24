/* what makes one layout dear: toggle will-change on the track, force a layout, then again with parts of the page taken out */
const pw=require("playwright"),R=(process.env.ROOT||"/home/user/dawnblade-ai")+"/",D=require(R+"tools/ui-drive.js"),{pathToFileURL}=require("url");
(async()=>{const b=await D.launch(pw,process.env.ENG||"chromium");const {page:p,context:c}=await D.openPage(pw,b,process.env.ENG||"chromium",[393,852],pathToFileURL(R+"play.html").href+"?hero=viserai&foe=fai&seed=1062&first=0",[],true);
await p.waitForSelector(".stage .bout");await p.waitForTimeout(2500);if(!process.env.ENG){const cdp=await c.newCDPSession(p);await cdp.send("Emulation.setCPUThrottlingRate",{rate:4});}
const r=await p.evaluate(()=>{const tr=document.querySelector(".track"),out=[];const cost=(f)=>{const a=[];for(let i=0;i<14;i++){f(i);const t=performance.now();document.querySelector(".pager").clientWidth;a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[7].toFixed(1);};
 const T=i=>{tr.style.willChange=i%2?"transform":"";};out.push(["track wc, all",cost(T)]);
 const hub=document.querySelector(".hub");const H=i=>{const x=document.createElement("i");x.textContent=i;hub.appendChild(x);if(hub.__x)hub.__x.remove();hub.__x=x;};out.push(["a word in the hub",cost(H)]);
 const st=document.querySelector(".stage");const kids=[["track kids",...tr.children],["stage kids",...st.children]];
 const name=e=>(e.className&&e.className.baseVal===undefined?e.className:e.tagName)+"/"+e.querySelectorAll("*").length;
 const probe=(e,l)=>{const d=e.style.display;e.style.display="none";e.offsetWidth;const v=cost(T);e.style.display=d;e.offsetWidth;out.push([l+" without "+name(e),v]);};
 [...tr.children].forEach(e=>probe(e,"page"));const tab=tr.querySelector(".mat-page")?[...tr.children].find(e=>!/mat-page/.test(e.className)):tr.children[1];
 [...tab.children].forEach(e=>probe(e," table"));[...st.children].forEach(e=>{if(!e.contains(tr))probe(e," stage");});
 const w=tab.children.length===1?tab.children[0]:null;if(w)[...w.children].forEach(e=>probe(e,"  world"));
 return out;});r.forEach(x=>console.log(x[1].padStart(6),x[0]));await b.close();})();
