/* node rest.js <hero> <foe> <seed> <w> <h> [eng]  (env SP, UI_ART_CACHE, PAGE_DEPS, NODE_PATH): the table at rest, V2: shots of the last act + overlap checks, 50 s */
const R=process.env.ROOT||"/home/user/dawnblade-ai/";const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");
const [,,hero,foe,seed,w,h,eng="chromium"]=process.argv;const out=process.env.SP+"/cen";
(async()=>{const b=await D.launch(pw,eng);const errs=[],bad={};const {page:p}=await D.openPage(pw,b,eng,[+w,+h],pathToFileURL(R+"play.html").href+`?hero=${hero}&foe=${foe}&seed=${seed}&first=1`,errs,true);
await p.waitForSelector(".stage .bout",{timeout:20000});let n=0,f=0,last="",seen=0,t0=Date.now();
while(Date.now()-t0<50000&&n<6){const r=await p.evaluate(()=>{const s=DawnUIApp.session(),st=s.state(),q=x=>[...document.querySelectorAll(x)],bx=e=>e.getBoundingClientRect(),hit=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
 const L=q('[data-b="last"]')[0],C=bx(q('.centre')[0]),B=[];const cue=q('[data-b="pband"]')[0];
 if(L){const l=bx(L);if(l.top<C.top-1||l.bottom>C.bottom+1)B.push("last leaves the centre");q('.arenahit,[data-b="pill"],[data-b="pband"]').forEach(e=>{if(hit(l,bx(e)))B.push("last over "+e.dataset.b)});if(q('[data-b="attack"],[data-b="staged"]').length)B.push("last with a card on the stage");q('.last small,.last b,.last .lr').forEach(e=>{if(e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+3)B.push("cut: "+e.textContent)});}
 const g=q('.gatag')[0],pi=q('[data-b="pill"]')[0];if(g&&pi&&hit(bx(g),bx(pi)))B.push("tag on pill");
 if(cue){const c=bx(cue);if(c.top<C.top||c.bottom>C.bottom)B.push("cue out");q('.hit .n,.hit .eq,.arenahit,.onhit span').forEach(e=>{if(hit(c,bx(e)))B.push("cue over "+e.className)});q('.wall:not(.anchor) .cd,[data-b="attack-card"]').forEach(e=>{const x=bx(e);if(hit(c,x)&&Math.min(c.right,x.right)-Math.max(c.left,x.left)>12)B.push("cue under a card "+Math.round(Math.min(c.right,x.right)-Math.max(c.left,x.left))+"px "+cue.textContent)});}
 const idle=!q(".an-scrim.live").length,hold=DawnJudge.waitingOn(st);
 return {B,idle,hold,over:st.over,txt:L?L.innerText.replace(/\n/g," | "):"",res:!!q('.last .lr').length,up:!!q('.pband.up').length};});
 r.B.forEach(x=>bad[x]=(bad[x]||0)+1);if(r.over)break;if(r.txt)seen++;
 if(r.up&&!f&&r.txt){f=1;await p.screenshot({path:`${out}/act-${hero}-${w}-foe.png`});}
 if(r.idle&&r.hold===0){if(r.txt&&r.txt!==last){last=r.txt;await p.screenshot({path:`${out}/act-${hero}-${w}-${n++}.png`});console.log(hero,r.txt);}}
 if(r.hold===0)await p.evaluate(()=>{const s=DawnUIApp.session(),a=DawnSparring.act(s.state(),0,{});if(a)s.submit(a);});
 await p.waitForTimeout(150);}
console.log(hero,w,eng,"plates",n,"looks",seen,"BAD",JSON.stringify(bad),errs.slice(0,2));await b.close();})();
