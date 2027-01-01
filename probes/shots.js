/* node shots.js <outdir> <wxh,...> <screen,...> [engine] [store: full|none]: the front pages as a player with a record sees them */
const R=process.env.ROOT||process.env.R+"/";const pw=require("playwright");const D=require(R.replace(/\/?$/,"/")+"tools/ui-drive.js");const {pathToFileURL}=require("url");const fs=require("fs");
const [,,out,sizes,screens,engine="chromium",kind="full"]=process.argv;fs.mkdirSync(out,{recursive:true});
const STORE=()=>{ if(localStorage.getItem("dawnblade.circuit")) return; const H=["iyslander","viserai","viseraibw","prism","dash","bravo","fai","kayo"],g=[],now=Date.now();
  for(let i=0;i<26;i++){ g.push({id:"s."+i,at:now-(26-i)*7e6,kind:i%6===5?"friend":i%9===8?"ranked":"ai",me:H[i%3===0?2:i%8],foe:H[(i*3+1)%8],level:i%6===5||i%9===8?null:"sharp",result:i%3?"w":"l",how:"life",turns:9+i%5,life:[6+i%4,0],first:i%2,seed:"s"+i,...(i%9===8?{rating:{from:1200+i,to:1212+i}}:{})}); }
  const days={}; const day=n=>new Intl.DateTimeFormat("en-CA",{timeZone:"Pacific/Auckland"}).format(new Date(now-n*864e5)); for(const n of [1,2,3]) days[day(n)]={r:n===3?"l":"w",turns:9+n,life:5};
  localStorage.setItem("dawnblade.circuit",JSON.stringify({v:1,device:"d_probe",created:1,games:g,marks:{beat:{iyslander:["viserai","prism"]},road:{},days,best:{fastWin:null,closeWin:null,run:3,peak:null},streak:{best:2},summit:null},folded:{},foldCells:{},sync:{at:null}}));
  localStorage.setItem("dawnblade.crescendo.last",JSON.stringify({hero:"viseraibw",foe:"prism"})); };
(async()=>{const b=await D.launch(pw,engine);
 for(const sz of sizes.split(",")){const [w,h]=sz.split("x").map(x=>parseInt(x,10));const errs=[];
  const {page:p,context}=await D.openPage(pw,b,engine,[w,h].concat(/d$/.test(sz)?["desktop"]:[]),pathToFileURL(R.replace(/\/?$/,"/")+"play.html").href+"?screen=f1",errs,true,kind==="full"?STORE:undefined);
  for(const s of screens.split(",")){ const [scr,...qs]=s.split("+"),q=qs.join("&");
   await p.goto(pathToFileURL(R.replace(/\/?$/,"/")+"play.html").href+"?screen="+scr+(q?"&"+q:""));await p.waitForSelector("#app .scr",{timeout:20000}).catch(()=>{});await p.waitForTimeout(1600);
   await p.screenshot({path:`${out}/${sz}-${scr}${q.replace(/\W/g,"_")}.png`});}
  if(errs.length)console.log(sz,errs.slice(0,4).join("\n"));await context.close();}
 await b.close();console.log("done");})();
