const {launch, openPage, PLAY} = require("/home/user/dawnblade-ai/tools/ui-drive.js"); const pw=require("playwright");
(async()=>{ for(const [w,h] of [[375,548],[390,699]]){ const b=await launch(pw,"chromium"); const {page}=await openPage(pw,b,"chromium",[w,h],"file://"+PLAY+"?screen=who",[],false);
 await page.waitForSelector('[data-b="who-export"]'); await page.waitForTimeout(500); await page.screenshot({path:process.env.SP+`/who-${w}.png`});
 await page.evaluate(()=>{const L=localStorage;L.setItem("dawnblade.loadout.kayo",'{"gearIdx":[0],"cuts":{}}');L.setItem("dawnui.speed","quick");L.setItem("dawnblade.guide.kayo.dash",'"x"');});
 await page.click('[data-b="who-export"]'); await page.waitForSelector('[data-b="who-msg"]'); 
 console.log(w,await page.evaluate(()=>{const m=document.querySelector('[data-b="who-msg"]'),r=m.getBoundingClientRect(),f=document.querySelector('.who .foot').getBoundingClientRect(),B=document.querySelector('.who .body');return [m.textContent,r.top|0,r.bottom|0,f.top|0,B.scrollHeight,B.clientHeight]})); await page.screenshot({path:process.env.SP+`/who2-${w}.png`}); await b.close(); } })();
