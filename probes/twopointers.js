/* a resting real mouse + a card that moves = a press ended by a trusted event; parked, the same hold opens */
const D=require("/home/user/dawnblade-ai/tools/ui-drive.js"),{pathToFileURL}=require("url");
(async()=>{const pw=require("playwright");for(const eng of ["chromium","webkit"]){const b=await D.launch(pw,eng);for(const park of [false,true]){const er=[];const {page,context}=await D.openPage(pw,b,eng,[393,660],pathToFileURL(D.PLAY).href+"?hero=briar&foe=kayo&seed=6372&first=0&pace=0",er,false);
await page.waitForSelector('[data-b^="hand-"]',{timeout:20000});await page.waitForTimeout(2500);
const box=await page.evaluate(()=>{const e=document.querySelector('[data-b="hand-1"]');const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];});
await page.mouse.move(...box);if(park)await page.mouse.move(1,1);
await page.evaluate(()=>{const e=document.querySelector('[data-b="hand-1"]');window.__e=e;window.__ev=[];["pointerleave","pointermove","pointercancel"].forEach(n=>e.addEventListener(n,x=>window.__ev.push(n+":"+x.isTrusted)));const r=e.getBoundingClientRect();e.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,clientX:r.left+9,clientY:r.top+9,pointerType:"touch",isPrimary:true}));setTimeout(()=>{e.style.translate="0 -300px";},200);});
await page.waitForTimeout(2500);console.log(eng,"parked",park,await page.evaluate(()=>JSON.stringify([!!document.querySelector('[data-b="inspect-card"]'),window.__ev])));await context.close();}await b.close();}})();
