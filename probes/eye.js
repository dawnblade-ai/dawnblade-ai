/* does the round mark touch a name? every hero in every tile, at every size */
const pw=require("playwright");const D=require(process.env.R+"/tools/ui-drive.js");const {pathToFileURL}=require("url");
(async()=>{const b=await D.launch(pw,"chromium");
for(const vp of (process.env.VP?JSON.parse(process.env.VP):[[320,568],[360,640],[375,548],[390,699],[393,852],[430,932],[1366,650]])){
const {page:p,context}=await D.openPage(pw,b,"chromium",vp,pathToFileURL(process.env.R+"/play.html").href+"?screen=sel",[],vp[0]<900,()=>{});
await p.waitForFunction(()=>window.DawnUILazy&&window.DawnUITableScreen,null,{timeout:20000});
for(const n of [4,8]){
const r=await p.evaluate(async n=>{ await DawnUILazy.load("net",window);await DawnUILazy.load("cup",window);
 const H=HEROES.map(h=>h.k),order=[...Array(n).keys()],h=htmPreact,host=document.querySelector("#app .stage")||document.querySelector("#app");host.innerHTML="";const el=document.createElement("div");el.style.cssText="position:absolute;inset:0";host.appendChild(el);const out=[];
 for(let k=0;k<17;k++){const s={id:"x",n,pool:H,out:Array(n).fill(null),bans:{c:Array(n).fill("a"),o:order.map(()=>({x:null}))},order,picks:[],choice:{c:Array(n).fill("a"),o:order.map(i=>({x:H[(i+k)%H.length]}))},tree:order,salt:"s",games:Array.from({length:n-1},()=>({n:0,says:[],win:null,how:null}))};
 const d={me:0,n,solo:false,state:()=>s,name:i=>"Savage Lands",match:()=>null,due:()=>[],ahead(){},watches:i=>i!==1,record:()=>null};
 h.render(h.html`<${DawnUICup.Tree} key=${k} desk=${d} near=${{1:[2,2]}} saved=${null} onBack=${()=>{}} onNew=${()=>{}} onPlay=${()=>{}} onWatch=${()=>Promise.resolve(true)} onRule=${()=>{}}/>`,el);
 await new Promise(r=>setTimeout(r,60));for(const a of document.getAnimations())try{a.finish()}catch(e){}
 for(const e of el.querySelectorAll(".cu-eye")){const c=e.getBoundingClientRect();for(const t of e.parentElement.querySelectorAll("b,small")){const g=document.createRange();g.selectNodeContents(t);const q=g.getBoundingClientRect(),w=t.getBoundingClientRect(),R=Math.min(q.right,w.right),x=Math.min(c.right,R)-Math.max(c.left,q.left),y=Math.min(c.bottom,q.bottom)-Math.max(c.top,q.top);
  if(x>0&&y>0)out.push(t.tagName+" "+t.textContent+" "+x.toFixed(0)+"x"+y.toFixed(0)+" of "+c.width);}}}
 return out;},n);console.log(vp.join("x"),n,r.length,[...new Set(r)].slice(0,4).join(" | "));}
await context.close();}
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
