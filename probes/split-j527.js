const {launch,openPage,PLAY}=require(process.cwd()+"/tools/ui-drive.js"),pw=require("playwright");const rep=JSON.parse(require("fs").readFileSync(process.env.SP+"/rep/report-J527.json"));
(async()=>{const r=rep.replay,b=await launch(pw,"chromium"),e=[];const q=`hero=${r.hero||"blaze"}&foe=${r.foe||"briar"}&seed=${r.seed}&first=${r.first}&pace=0`;const {page}=await openPage(pw,b,"chromium",[390,844],"file://"+PLAY+"?"+q,e,false);
await page.waitForFunction(()=>window.DawnUIApp&&DawnUIApp.session&&DawnUIApp.session()&&DawnUIApp.session().state,null,{timeout:30000});
console.log(q,JSON.stringify(r.actions));
for(const x of r.actions.filter(x=>x.s===0)){await page.waitForFunction(()=>DawnJudge.waitingOn(DawnUIApp.session().state())===0,null,{timeout:8000}).catch(()=>{});console.log(JSON.stringify(x.a),await page.evaluate(a=>JSON.stringify(DawnUIApp.session().submit(a)),x.a));await page.waitForTimeout(500);}
await page.waitForTimeout(700);await page.screenshot({path:process.env.SP+"/j527.png"});
console.log(await page.evaluate(()=>[...document.querySelectorAll("*")].filter(x=>/shock/i.test((x.getAttribute("aria-label")||"")+(x.getAttribute("data-name")||""))).map(x=>{const b=x.getBoundingClientRect();return x.className+" "+(x.dataset.b||"")+" "+[b.x,b.y,b.width,b.height].map(Math.round)}).join("\n")));await b.close();})();
