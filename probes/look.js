/* node look.js <hero> <foe> <w> <h> <seed> <first> <coach 0|1> [secs]: one game at a real pace, shots of each kind of moment, at phone size with an iPhone's safe areas if UI_SAFE */
const R=process.env.ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const [,,hero,foe,w,h,seed,first,coach,secs="50"]=process.argv;const out=process.env.OUT;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await D.launch(pw,"chromium");const errs=[];const tag=`${w}-${hero}${coach==="1"?"-c":""}`;
const {page:p}=await D.openPage(pw,b,"chromium",[+w,+h],pathToFileURL(D.PLAY).href+`?hero=${hero}&foe=${foe}&seed=${seed}&first=${first}${coach==="1"?"&coach=1":""}`,errs,true);
await p.waitForSelector(".stage .bout",{state:"attached",timeout:20000});
const N=+process.env.TURN||0;if(N){const PL=pathToFileURL(D.PLAY).href;await p.goto(PL+`?hero=${hero}&foe=${foe}&seed=${seed}&first=${first}&pace=0&search=0&loadout=default`);await p.waitForFunction(()=>window.DawnUIApp&&DawnUIApp.session&&DawnUIApp.session()&&DawnUIApp.session().state,null,{timeout:20000});
const t=await p.evaluate(async N=>{const s=DawnUIApp.session(),t0=Date.now();while(!s.state().over&&s.state().turn<N&&Date.now()-t0<20000){if(DawnJudge.waitingOn(s.state())!==0){await new Promise(r=>setTimeout(r,10));continue;}const a=DawnSparring.act(s.state(),0,{search:false});if(!a||s.submit(a))break;}return s.state().turn;},N);
await p.evaluate(c=>{if(c)localStorage.setItem("dawnblade.crescendo.coach","1");},coach==="1");
await p.goto(PL+"?screen=f1"+(coach==="1"?"&coach=1":""));await (await p.waitForSelector('[data-b="resume"]',{state:"attached",timeout:20000})).evaluate(e=>e.click());await p.waitForFunction(()=>window.DawnUIApp&&DawnUIApp.session&&DawnUIApp.session()&&document.querySelector(".stage .bout"),null,{timeout:20000});await p.waitForTimeout(1200);}
await p.evaluate(()=>{const s=DawnUIApp.session();window.__hold=0;window.__t=setInterval(()=>{if(window.__hold)return;try{const st=s.state();if(st.over)return;const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}catch(e){}},900);});
const q=async f=>p.evaluate(f).catch(()=>false);const n={},t0=Date.now();
const shot=async(k,max)=>{n[k]=(n[k]||0)+1;if(n[k]>max)return;await p.screenshot({path:`${out}/${tag}-${k}${n[k]}.png`});};
let boards=0,last="";
while(Date.now()-t0<+secs*1000){
 const s=await q(()=>{const st=DawnUIApp.session().state();const o=e=>+getComputedStyle(e).opacity;return {over:!!st.over,turn:st.turn,mine:st.turnPlayer===0,state:document.querySelector(".stage").dataset.state,wall:document.querySelectorAll('[data-b="wall"] .cd').length,hit:[...document.querySelectorAll(".sk-num")].some(e=>o(e)>.4),pile:document.querySelectorAll(".an-pile .an-n:not(.out):not(.away)").length};});
 if(!s)break;if(s.over)break;const k=s.hit?"hit":s.wall>=2?"wall":s.state==="t3"?"pay":s.pile>=3?"pile":!s.mine?"foe":"rest";
 const key=k+s.turn;if(key!==last){last=key;await shot(k,k==="rest"||k==="foe"?4:3);}
 if(!boards&&s.turn>=(+process.env.TURN||5)&&s.mine&&!s.hit){boards=1;await q(()=>{window.__hold=1;});await p.waitForTimeout(2500);
  for(const [d,name] of [[1,"mine"],[-1,"back"],[-1,"theirs"],[1,"back"]]){await p.mouse.move(+w/2,+h*.45);await p.evaluate(([d,w,h])=>{const el=document.elementFromPoint(w/2,h*.45);const f=(t,x)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,cancelable:true,composed:true,pointerId:7,pointerType:"touch",isPrimary:true,clientX:x,clientY:h*.45}));f("pointerdown",w/2-d*80);return new Promise(r=>{let i=0;const t=setInterval(()=>{i++;f("pointermove",w/2-d*80+d*i*20);if(i>=9){clearInterval(t);f("pointerup",w/2+d*100);r();}},16);});},[d,+w,+h]);await p.waitForTimeout(900);if(name!=="back")await p.screenshot({path:`${out}/${tag}-board-${name}.png`});}
  await q(()=>{window.__hold=0;});}
 await p.waitForTimeout(130);}
/* to the end, fast */
await p.evaluate(()=>{clearInterval(window.__t);const s=DawnUIApp.session();window.__t=setInterval(()=>{try{const st=s.state();if(st.over)return;const a=DawnSparring.act(st,0,{});if(a)s.submit(a);}catch(e){}},60);});
let i=0;while(i++<(+process.env.END||0)&&!await q(()=>!!DawnUIApp.session().state().over))await p.waitForTimeout(250);
if(await q(()=>!!DawnUIApp.session().state().over)){await p.waitForTimeout(1200);await shot("ko",1);await p.waitForTimeout(5000);await shot("end",1);}
console.log(tag,JSON.stringify(n),errs.slice(0,3).join("|"));await b.close();})();
