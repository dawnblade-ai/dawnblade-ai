/* node coachcen.js <part> <of> <w> <h> [n=3]: every hero once with the Coach on: the first n calls, each shot once it is up; cut or covered words */
const R=process.env.CENSUS_ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const H="kayo iyslander viserai dash bravo azalea dorinthea fai enigma arakni blaze boltyn briar gravy lyath viseraibw prism".split(" ");
const [,,part,of,w,h,n="3"]=process.argv;const out=process.env.SP+"/coach";fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await D.launch(pw,"chromium");
for(let i=+part;i<H.length;i+=+of){const hero=H[i],foe=H[(i+7)%H.length],errs=[];const {page:p}=await D.openPage(pw,b,"chromium",[+w,+h],pathToFileURL(D.PLAY).href+`?hero=${hero}&foe=${foe}&seed=k${i}&first=0&coach=1`,errs,true);
 try{await p.waitForSelector(".stage .bout",{timeout:15000});const t0=Date.now();let k=0,last="";const say=[];
 while(k<+n&&Date.now()-t0<24000){await p.waitForTimeout(160);
  const x=await p.evaluate(()=>{const c=[...document.querySelectorAll(".coach,.ccall,[data-b=coach]")].find(e=>{const r=e.getBoundingClientRect();return r.width>20&&getComputedStyle(e).visibility!=="hidden";});if(!c)return null;const r=c.getBoundingClientRect();
   const bad=[];c.querySelectorAll("*").forEach(e=>{if(e.children.length===0&&e.textContent.trim()&&(e.scrollWidth>e.clientWidth+1&&e.clientWidth>0))bad.push("cut "+e.className);});
   if(r.left<0||r.right>innerWidth)bad.push("off");return {t:c.innerText.replace(/\s+/g," ").slice(0,160),c:c.className,r:[r.left,r.top,r.width,r.height].map(Math.round),bad};});
  if(x&&x.t!==last){last=x.t;await p.waitForTimeout(450);await p.screenshot({path:`${out}/${hero}-${w}-${k++}.png`});say.push(x);
   await p.evaluate(()=>{const s=DawnUIApp.session(),st=s.state();if(DawnJudge.waitingOn(st)===0){const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}});}
  else if(!x||Date.now()-t0>9000)await p.evaluate(()=>{const s=DawnUIApp.session(),st=s.state();window.__k=(window.__k||0)+1;if(window.__k%12===0&&!st.over&&DawnJudge.waitingOn(st)===0){const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}});}
 console.log(hero.padEnd(9),w,say.map(x=>`[${x.c} ${x.r}] ${x.t}${x.bad.length?" BAD "+x.bad:""}`).join("\n             "),errs.slice(0,1).join());}catch(e){console.log(hero,"DRIVE",e.message.split("\n")[0]);}
 await p.close();}
await b.close();})();
