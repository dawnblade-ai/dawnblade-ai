/* node fan.js <outdir> <wxh,...> <case,...> [engine]: both rows filled by hand; a case = name:count+name:count */
const R=(process.env.ROOT||process.env.R).replace(/\/?$/,"/");const pw=require("playwright");const D=require(R+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const [,,out,sizes,cases,engine="chromium"]=process.argv;fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await D.launch(pw,engine);await Promise.all(sizes.split(",").map(async sz=>{const [w,h]=sz.split("x").map(Number),errs=[];
 const {page:p}=await D.openPage(pw,b,engine,[w,h],pathToFileURL(R+"play.html").href+"?hero=viseraibw&foe=prism&seed=3&first=0&pace=0&search=0&loadout=default",errs,true);
 await p.waitForSelector(".stage .bout",{timeout:20000});await p.waitForTimeout(700);let k=0;
 for(const cs of cases.split(",")){k++;const n=await p.evaluate(cs=>{const db=DawnUIFlow.catalog.db(),mk=(nm,i,s)=>{const c=DawnCards.resolveEntry(db,{name:nm,p:0,code:null,q:1});const u="zz"+s+"-"+nm+"-"+i;return {uid:u,card:{...c,uid:u}};};
   DawnUIApp.session().state().sides.forEach((sd,s)=>{sd.board=[];cs.split("+").forEach(x=>{const [nm,c]=x.split(":");for(let i=0;i<+c;i++)sd.board.push(mk(nm,i,s));});});return DawnUIApp.session().state().sides[0].board.length;},cs);
  const hd=p.locator('[data-b="hand-0"]');await hd.click({force:true}).catch(()=>{});await p.waitForTimeout(250);await hd.click({force:true}).catch(()=>{});await p.waitForTimeout(700);
  await p.screenshot({path:`${out}/${engine[0]}${sz}-${k}.png`});}
 if(errs.length)console.log(sz,errs.slice(0,3));}));await b.close();console.log("ok");})();
