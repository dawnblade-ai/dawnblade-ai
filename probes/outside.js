/* node shots.js <outdir> [vp,...] [only,...]  : the screens outside the match, photographed */
const D=require("/home/user/dawnblade-ai/tools/ui-drive.js"),{pathToFileURL}=require("url"),fs=require("fs");
const out=process.argv[2],vps=(process.argv[3]||"393x852,390x699,375x548").split(",").map(s=>s.split("x").map(Number)),only=(process.argv[4]||"").split(",").filter(Boolean);
const want=id=>!only.length||only.includes(id);fs.mkdirSync(out,{recursive:true});
const BACK=()=>{try{localStorage.setItem("dawnblade.crescendo.last",JSON.stringify({hero:"fai",foe:"viserai"}));}catch(e){}};
const PLAY=pathToFileURL(D.PLAY).href;
(async()=>{const pw=require("playwright");const b=await D.launch(pw,"chromium");
const job=async(vp)=>{const tag=vp.join("x");
 const shot=async(id,q,init,steps)=>{if(!want(id))return;const er=[];const {page,context}=await D.openPage(pw,b,"chromium",vp,PLAY+q,er,true,init||BACK);
  try{await page.waitForTimeout(1800);if(steps)await steps(page);await page.waitForTimeout(700);await page.screenshot({path:`${out}/${tag}-${id}.png`});}catch(e){console.log(tag,id,"FAIL",e.message.split("\n")[0]);}
  if(er.length)console.log(tag,id,er.slice(0,3));await context.close();};
 const tap=(p,b)=>p.waitForSelector(`[data-b="${b}"]`,{timeout:15000}).then(()=>p.evaluate(b=>document.querySelector(`[data-b="${b}"]`).click(),b));
 await shot("title-new","",()=>{});await shot("title","");
 await shot("ways","?screen=f2");await shot("select","?screen=sel");await shot("heroes","?screen=f3");await shot("peek","?screen=f3&peek=fai");
 await shot("sit","?screen=f4&hero=fai&foe=viserai&first=0",null,async p=>p.waitForTimeout(2500));
 await shot("side","?screen=f4&hero=fai&foe=viserai&first=0",null,async p=>{await tap(p,"gear");});
 await shot("circuit","?screen=c1");
 /* a real game, seat 0 played by the AI (or badly), then the result */
 const game=async(id,seed,bad,patch)=>{if(!only.length||only.some(x=>x.startsWith(id))){const er=[];const {page,context}=await D.openPage(pw,b,"chromium",vp,PLAY+`?hero=fai&foe=viserai&seed=${seed}&first=0&pace=0&search=0`,er,true,BACK);
  try{await page.waitForSelector(".stage .bout",{timeout:20000});
  if(patch)await page.evaluate(()=>{const o=DawnUIFlow.Result;const f=function(p){return o({...p,winner:null,how:"stalemate"});};DawnUIFlow.Result=f;});
  await page.evaluate(bad=>{let n=0;const t=setInterval(()=>{const s=DawnUIApp.session();const st=s.state();if(st.over)return clearInterval(t);try{let a=null;const pend=DawnJudge.pendingOf(st);if(bad&&!pend&&++n%3===0){const m=DawnJudge.moves(st,0)||[];a=m.find(x=>x.t==="pass")||null;}a=a||DawnSparring.act(st,0,{});if(a)s.submit(a);}catch(e){}},12);},bad);
  for(let k=0;k<360&&!await page.evaluate(()=>!!DawnUIApp.session().state().over);k++)await page.waitForTimeout(150);
  console.log(tag,id,JSON.stringify(await page.evaluate(()=>{const o=DawnUIApp.session().state();return [o.over,o.turn];})));
  await page.waitForSelector('[data-b="continue"]',{timeout:20000});await page.waitForTimeout(2200);await page.screenshot({path:`${out}/${tag}-${id}-ko.png`});
  await tap(page,"continue");await page.waitForTimeout(900);await page.screenshot({path:`${out}/${tag}-${id}-pad.png`});
  if(!patch){await tap(page,"review");await page.waitForSelector('[data-b="review-lead"],[data-b="review-none"],[data-b="review-err"]',{timeout:120000});await page.waitForTimeout(400);await page.screenshot({path:`${out}/${tag}-${id}-review.png`});
   await page.evaluate(()=>{const e=document.querySelector('[data-b="review-body"]');e.scrollTop=e.scrollHeight;});await page.waitForTimeout(300);await page.screenshot({path:`${out}/${tag}-${id}-review2.png`});
   console.log(await page.evaluate(()=>document.querySelector('[data-b="review-body"]').innerText.slice(0,900)));}
  }catch(e){console.log(tag,id,"FAIL",e.message.split("\n")[0]);await page.screenshot({path:`${out}/${tag}-${id}-FAIL.png`}).catch(()=>0);}
  if(er.length)console.log(tag,id,er.slice(0,3));await context.close();}};
 await game("win",process.env.WINSEED||"w1",false);await game("loss","l1",true);await game("draw","w1",true,true);
};
await Promise.all(vps.map(job));await b.close();})();
