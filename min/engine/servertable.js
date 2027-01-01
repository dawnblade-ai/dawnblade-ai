






























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sha256.js"));
else root.DawnServerTable=factory(root.DawnSHA);
})(typeof self!=="undefined"?self:this,function(SHA){


const CODE_CHARS="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LEN=6;
const normalize=c=>String(c==null?"":c).toUpperCase().split("").filter(x=>CODE_CHARS.indexOf(x)>=0).join("").slice(0,CODE_LEN);
const isValid=c=>normalize(c).length===CODE_LEN;



const topicFor=(code,seat,key)=>SHA.seatTopic(code,seat,key);

const clone=v=>JSON.parse(JSON.stringify(v));
const defaultSleep=ms=>new Promise(r=>setTimeout(r,ms));


const fail=(why,detail)=>Object.assign(new Error(detail||why),{why});

const WHY_OF={"no-table":"no-table",full:"full",auth:"auth",wire:"wire","bad-request":"bad-request","seat-owned":"seat-owned",
"ranked-signin":"ranked-signin","ranked-name":"ranked-name",identity:"identity",unavailable:"unavailable"};





const transportErr=e=>Object.assign(new Error("server unreachable"),{transport:true,why:"unavailable",status:e&&e.status,timeout:!!(e&&e.timeout),detail:e&&e.detail});




async function call(T,env,opts){
let r;
try{r=await T.post(env,opts);}catch(e){throw transportErr(e);}
if(!r||typeof r!=="object"||typeof r.ok!=="boolean")throw transportErr();
return r;
}





async function open(o,back){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function"||typeof T.subscribe!=="function")throw fail("unavailable","no transport");
const keep=o.keep||null,code=normalize(o.code);
const kset=v=>{try{if(keep)keep.set("srv."+code,v);}catch(_){}};
if(!isValid(code))throw fail("code","a table code is "+CODE_LEN+" characters");
let rec=null,token=null;
if(back){
try{rec=keep?keep.get("srv."+code,null):null;}catch(_){rec=null;}
if(!rec||(rec.seat!==0&&rec.seat!==1)||typeof rec.key!=="string")throw fail("auth","no seat to claim");
}

else if(o.identity&&typeof o.identity.token==="function"){try{token=await o.identity.token();}catch(_){token=null;}}




const req={op:"join",table:code,...(back?{seat:rec.seat,key:rec.key}:{claim:o.claim||SHA.nonce(),...(typeof token==="string"&&token?{identity:{token}}:{})})};


const sleep=o.sleep||defaultSleep,tune={joinCap:8,joinFailCap:2,base:120,max:2000,...(o.tune||{})};
const pause=n=>sleep(Math.min(tune.max,tune.base*Math.pow(2,n))*(0.5+(o.rand||Math.random)()));
let res=null,fails=0;
for(let k=0;k<=tune.joinCap+tune.joinFailCap;k++){
try{res=await call(T,req);}
catch(e){if((e&&e.status===404)||++fails>tune.joinFailCap)throw e;await pause(fails);continue;}
if(res.ok||res.refused!=="conflict")break;
await pause(k);
}
if(!res.ok){
if(back&&(res.refused==="auth"||res.refused==="no-table"))kset(null);
if(res.refused==="auth"&&res.taken===true)throw fail("taken","refused: auth (taken)");
throw fail(WHY_OF[res.refused]||"unavailable","refused: "+res.refused);
}
let key=rec?rec.key:null;
if(!key)for(const f of res.frames||[])if(f&&f.ch==="judge"&&typeof f.key==="string")key=f.key;
if((res.seat!==0&&res.seat!==1)||!key)throw fail("unavailable","the table dealt no seat");
kset({seat:res.seat,key});
return leanSeat(o,T,code,res.seat,key,{line:res.line,names:res.names,ranked:res.ranked,ratings:res.ratings,result:res.result,...(res.lean===true?leanOf(res):{})});
}















const leanOf=r=>{
const c=r&&r.commits&&typeof r.commits==="object"?r.commits:null,okC=x=>typeof x==="string"&& /^[0-9a-f]{16,128}$/.test(x)?x:null;
return{commits:c&&Array.isArray(c.deckCs)&&c.deckCs.length===2?{seedC:okC(c.seedC),deckCs:c.deckCs.map(okC),pks:[0,1].map(i=>Array.isArray(c.pks)&&typeof c.pks[i]==="string"&&c.pks[i].length===87?c.pks[i]:null),
heroes:[0,1].map(i=>Array.isArray(c.heroes)&&typeof c.heroes[i]==="string"?c.heroes[i]:null)}:null,
recorded:Array.isArray(r&&r.recorded)&&r.recorded.length===2?r.recorded.map(x=>x===true):[false,false],
claimed:Array.isArray(r&&r.claimed)&&r.claimed.length===2?r.claimed.map(x=>x===true):[false,false],
audit:r&&r.audit&&typeof r.audit==="object"?{checked:r.audit.checked===true,failed:Array.isArray(r.audit.failed)?r.audit.failed.filter(x=>x===0||x===1):[]}:null,
disputed:!!(r&&r.disputed===true)};
};
function leanSeat(o,T,code,seat,key,who){
const sleep=o.sleep||defaultSleep,rand=o.rand||Math.random,tune={conflictCap:8,base:120,max:2000,...(o.tune||{})};
let names=[null,null],ranked=false,ratings=[null,null],result=null,lean={commits:null,recorded:[false,false],audit:null,disputed:false};
const read=v=>{
if(!v||typeof v!=="object")return;
if(Array.isArray(v.names)&&v.names.length===2)names=v.names.map(x=>typeof x==="string"&&x.length<=64?x:null);
if(v.ranked===true)ranked=true;
if(Array.isArray(v.ratings)&&v.ratings.length===2)ratings=v.ratings.map(x=>Number.isInteger(x)&&x>=0&&x<100000?x:null);
const got=v.result;
if(!result&&got&&typeof got==="object"&&(got.winner===0||got.winner===1||got.winner===null)&&typeof got.how==="string"&&Array.isArray(got.change)
&&got.change.length===2&&got.change.every(c=>c&&Number.isInteger(c.from)&&Number.isInteger(c.to)))
result={winner:got.winner,how:got.how,turns:Number.isInteger(got.turns)?got.turns:null,change:got.change.map(c=>({from:c.from,to:c.to}))};
if(v.lean===true||v.commits)lean={...lean,...leanOf(v)};
try{if(o.onRank)o.onRank(handle.rank());}catch(_){}
};
const ask=async req=>{
let r=null;
for(let k=0;k<=tune.conflictCap;k++){
r=await call(T,{...req,table:code,seat,key});
if(r.ok||r.refused!=="conflict")break;
await sleep(Math.min(tune.max,tune.base*Math.pow(2,k))*(0.5+rand()));
}
if(r.ok)read(r);
return r;
};
const lineKey=who&&typeof who.line==="string"&& /^[0-9a-f]{32}$/.test(who.line)?who.line:null;
const handle={
code,seat,lean:true,
line:()=>lineKey,
names:()=>names.slice(),
sit:pk=>ask({op:"sit",pk}),say:word=>ask({op:"say",...word}),
commit:(deckC,seedC,pk,heroes,words)=>ask({op:"commit",deckC,pk,heroes,...(seat===0?{seedC}:{}),...(words?{words}:{})}),
call:word=>ask({op:"call",...word}),
onPoke(fn){
let up=false,off=null;
try{off=T.subscribe((o.topic||topicFor)(code,seat,key),p=>{if(p&&Array.isArray(p.frames)&&p.frames.some(f=>f&&f.ch==="court"))fn();},s=>{up=s==="joined";});}catch(_){off=null;}
handle.listening=()=>up;
return()=>{up=false;try{if(off)off();}catch(_){}};
},
listening:()=>false,
submit:(record,check)=>ask({op:"submit",record,...(check?{check:true}:{})}),

claim:(record,turns)=>ask({op:"claim",record,...(Number.isInteger(turns)?{turns}:{})}),
lean:()=>clone(lean),
rank:()=>({ranked,ratings:ratings.slice(),result:result?clone(result):null,disputed:lean.disputed}),
status:()=>"seated",close(){},forget(){}
};
read(who);
return handle;
}









async function me(o,name){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function"||!o.identity||typeof o.identity.token!=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token!=="string"||!token)throw fail("unavailable","no sign-in");
const r=await call(T,{op:"me",identity:{token},...(name!==undefined?{name}:{})});
if(r.ok)return{name:typeof r.name==="string"?r.name:null,
...(Number.isInteger(r.rating)?{rating:r.rating,games:r.games|0,wins:r.wins|0,losses:r.losses|0,draws:r.draws|0}:{})};
if(r.refused==="name-taken")throw fail("name-taken");
if(r.refused==="bad-request"&&r.field==="name")throw Object.assign(fail("name"),{reason:typeof r.reason==="string"?r.reason:"chars"});
if(r.refused==="identity")throw fail("identity");
throw fail("unavailable","refused: "+r.refused);
}
const whoAmI=o=>me(o);
const setName=(o,name)=>me(o,name);








const LADDER_HOW=["life","concession","stalemate","forfeit","clock"];
const isInt=v=>Number.isInteger(v)&&v>=0;
async function ladder(o){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function")throw fail("unavailable","no transport");
let token=null;
if(o.identity&&typeof o.identity.token==="function"){try{token=await o.identity.token();}catch(_){token=null;}}
const r=await call(T,{op:"ladder",...(o.season!=null?{season:o.season}:{}),...(typeof token==="string"&&token&&o.season==null?{identity:{token}}:{})});
if(!r.ok)throw fail("unavailable","refused: "+r.refused);
const bad=()=>fail("unavailable","an answer that is not a ladder");
if(!Array.isArray(r.ladder)||!Array.isArray(r.recent)||!isInt(r.floor)||!isInt(r.cap))throw bad();
const rec=x=>x&&typeof x==="object"&&typeof x.name==="string"&&["rank","rating","games","wins","losses","draws"].every(k=>isInt(x[k]));
if(!r.ladder.every(rec))throw bad();
const rows=r.ladder.map(x=>({rank:x.rank,name:x.name,rating:x.rating,games:x.games,wins:x.wins,losses:x.losses,draws:x.draws}));
const recent=r.recent.filter(x=>x&&Array.isArray(x.names)&&x.names.length===2&&Array.isArray(x.heroes)&&x.heroes.length===2&&x.heroes.every(h=>typeof h==="string")
&&(x.winner===null||x.winner===0||x.winner===1)&&LADDER_HOW.indexOf(x.how)>=0&&isInt(x.at))
.map(x=>({names:x.names.map(n=>typeof n==="string"?n:null),heroes:x.heroes.slice(),winner:x.winner,how:x.how,at:x.at}));
let you=null;
const y=r.you;
if(y&&typeof y==="object"&&["rating","games","wins","losses","draws","toGo"].every(k=>isInt(y[k]))&&typeof y.listed==="boolean")
you={name:typeof y.name==="string"?y.name:null,rating:y.rating,games:y.games,wins:y.wins,losses:y.losses,draws:y.draws,listed:y.listed,rank:y.listed&&isInt(y.rank)?y.rank:null,toGo:y.toGo};

const OUTCOME=["won","lost","drew"];
const mine=Array.isArray(r.mine)&&you?r.mine.filter(x=>x&&typeof x.hero==="string"&&typeof x.foeHero==="string"&&(x.foe===null||typeof x.foe==="string")&&OUTCOME.indexOf(x.result)>=0
&&LADDER_HOW.indexOf(x.how)>=0&&Number.isInteger(x.change)&&isInt(x.at)).slice(0,10).map(x=>({hero:x.hero,foeHero:x.foeHero,foe:x.foe,result:x.result,how:x.how,change:x.change,at:x.at})):null;

const q=r.season,season=q&&isInt(q.n)&&isInt(q.to)&&(q.from===null||isInt(q.from))?{n:q.n,from:q.from,to:q.to}:null;
if(you&&season&&Array.isArray(y.finishes))you.finishes=y.finishes.filter(x=>x&&isInt(x.n)&&isInt(x.rank)&&x.rank>=1&&x.rank<=3).map(x=>({n:x.n,rank:x.rank}));
if(o.season!=null&&(!season||season.n!==o.season))throw bad();
return{floor:r.floor,cap:r.cap,ladder:rows,recent,you,...(mine?{mine}:{}),...(season?{season}:{})};
}










async function recoveryCall(o,req){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function"||!o.identity||typeof o.identity.token!=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token!=="string"||!token)throw fail("unavailable","no sign-in");
const r=await call(T,{...req,identity:{token}});
if(r.ok)return r;
if(r.refused==="recovery"||r.refused==="recovery-limited"||r.refused==="recovery-seated"||r.refused==="identity")throw fail(r.refused);
throw fail("unavailable","refused: "+r.refused);
}
async function recoveryMint(o){
const r=await recoveryCall(o,{op:"recovery-mint"});
if(typeof r.code!=="string"||!r.code)throw fail("unavailable","no code");
return{code:r.code,days:Number(r.days)>0?Number(r.days):null};
}
async function recoveryRedeem(o,code,tables){
const list=(Array.isArray(tables)?tables:[]).map(normalize).filter(isValid).slice(0,6);
const r=await recoveryCall(o,{op:"recovery-redeem",code:String(code==null?"":code),...(list.length?{tables:list}:{})});
return{name:typeof r.name==="string"?r.name:null};
}














function supabaseIdentity(config,keep,o){
config=config||{};o=o||{};
const base=String(config.url||"").replace(/\/+$/,"");
const doFetch=config.fetch||(typeof fetch==="function"?(u,i)=>fetch(u,i):null);
const now=o.now||Date.now,K="who.id";
const kget=()=>{try{return keep?keep.get(K,null):null;}catch(_){return null;}};
const kset=v=>{try{if(keep)keep.set(K,v);}catch(_){}};
const ask=(path,body)=>doFetch(base+path,{method:"POST",headers:{"content-type":"application/json",apikey:config.key},body:JSON.stringify(body)});
async function take(resp){
let j;try{j=await resp.json();}catch(_){return null;}
if(!j||typeof j.access_token!=="string"||!j.access_token||typeof j.refresh_token!=="string"||!j.refresh_token)return null;
const secs=Number(j.expires_in);
kset({a:j.access_token,r:j.refresh_token,exp:now()+(secs>0?secs:3600)*1000});
return j.access_token;
}
async function fresh(){
const rec=kget();
if(rec&&typeof rec.a==="string"&&rec.a&&Number(rec.exp)-120000>now())return rec.a;
if(!doFetch||!base||!config.key)return null;
if(rec&&typeof rec.r==="string"&&rec.r){
let resp;try{resp=await ask("/auth/v1/token?grant_type=refresh_token",{refresh_token:rec.r});}catch(_){return null;}
if(resp&&resp.ok)return take(resp);
if(!resp||(resp.status!==400&&resp.status!==401&&resp.status!==403))return null;
}
let resp;try{resp=await ask("/auth/v1/signup",{});}catch(_){return null;}
if(!resp||!resp.ok)return null;
return take(resp);
}
let flight=null;
return{
token(){if(!flight){flight=fresh().then(v=>{flight=null;return v;},()=>{flight=null;return null;});}return flight;},
known(){const rec=kget();return!!(rec&&typeof rec.r==="string"&&rec.r);}
};
}


function defaultIdentity(config,keep,root_){
const w=root_||(typeof window!=="undefined"?window:null);
if(w&&w.__dawnServerIdentity)return w.__dawnServerIdentity;
if(!config||config.on!==true||config.signIn===false)return null;
return supabaseIdentity(config,keep);
}










async function seek(o,q){
o=o||{};q=q||{};
const T=o.transport;
if(!T||typeof T.post!=="function"||!o.identity||typeof o.identity.token!=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token!=="string"||!token)throw fail("unavailable","no sign-in");
const table=q.table==null?null:normalize(q.table);
if(table!=null&&!isValid(table))throw fail("code","a table code is "+CODE_LEN+" characters");
const r=await call(T,{op:"seek",identity:{token},ranked:true,lean:true,...(q.cancel===true?{cancel:true}:{}),...(table?{table}:{})},{timeoutMs:15000,...(q.leaving?{keepalive:true}:{})});
if(r.ok){
const st=r.state;
if((st==="matched"||st==="waiting"||st==="taken")&&isValid(normalize(r.table)))
return{state:st,table:normalize(r.table),...(st!=="matched"?{beat:Number.isInteger(r.beat)&&r.beat>=2000?r.beat:20000}:{}),
...(st==="waiting"&&Number.isInteger(r.typical)&&r.typical>=5&&r.typical<=86400?{typical:r.typical}:{}),
...(st==="waiting"&&["none","one","few","many"].indexOf(r.looking)>=0?{looking:r.looking}:{})};
if(st==="cancelled"||st==="none")return{state:st};
throw fail("unavailable","an answer that is not a seek");
}
if(r.refused==="table-cap")throw Object.assign(fail("table-cap"),{open:(Array.isArray(r.open)?r.open:[]).map(normalize).filter(isValid).slice(0,10),cap:Number(r.cap)>0?Number(r.cap):null});
if(["identity","ranked-name","ranked-signin"].indexOf(r.refused)>=0)throw fail(r.refused,"the queue refused: "+r.refused);
throw fail("unavailable","the queue refused: "+r.refused);
}
async function looking(o){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function")throw fail("unavailable","no transport");
const r=await call(T,{op:"looking"});
if(!r.ok||!isInt(r.ranked))throw fail("unavailable","refused: "+r.refused);
return{ranked:r.ranked};
}

const sitAt=o=>open(o,false),reclaim=o=>open(o,true);






function doorChoice(keep,search){
let q=null;try{q=new URLSearchParams(search||"").get("server");}catch(_){}
try{
if(q==="1")keep.set("server",true);
else if(q==="0")keep.set("server",false);
const v=keep.get("server",null);
return v===true?true:v===false?false:null;
}catch(_){return q==="1"?true:q==="0"?false:null;}
}

function doorOpen(choice,on){return choice===false?false:(choice===true||on===true);}







const SUPABASE_JS="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.115.0/dist/umd/supabase.js";




let libP=null;

function loadSupabase(o){
o=o||{};
if(o.lib)return Promise.resolve(o.lib);
if(typeof window!=="undefined"&&window.supabase&&window.supabase.createClient)return Promise.resolve(window.supabase);
const doc=o.document||(typeof document!=="undefined"?document:null);
if(!doc)return Promise.reject(transportErr());
if(libP)return libP;
libP=new Promise((resolve,reject)=>{
const el=doc.createElement("script");
el.src=o.libUrl||SUPABASE_JS;el.async=true;
el.onload=()=>(window.supabase&&window.supabase.createClient)?resolve(window.supabase):(libP=null,reject(transportErr()));
el.onerror=()=>{libP=null;reject(transportErr());};
doc.head.appendChild(el);
});
return libP;
}






const REPORT_TIMEOUT_MS=15000;
async function sendReport(o){
o=o||{};
const T=o.transport;
if(!T||typeof T.post!=="function")throw fail("unavailable","no server");
if(!o.report||typeof o.report!=="object")throw fail("bad-request","no report");


const r=await call(T,{op:"report",report:o.report},{timeoutMs:o.timeoutMs>0?o.timeoutMs:REPORT_TIMEOUT_MS});
if(r.ok){
if(typeof r.ref!=="string"||!/^J[0-9]{1,12}$/.test(r.ref))throw fail("unavailable","an answer that is not a reference");
return{ref:r.ref};
}
const why=r.refused==="too-big"||r.refused==="busy"||r.refused==="bad-request"?r.refused:"unavailable";
throw fail(why,"report refused: "+r.refused);
}


















function supabaseTransport(config){
config=config||{};
const base=String(config.url||"").replace(/\/+$/,""),fnName=config.fn||"table";
const doFetch=config.fetch||(typeof fetch==="function"?(u,i)=>fetch(u,i):null);
let client=null;
const getClient=()=>client?Promise.resolve(client):loadSupabase(config).then(lib=>(client=lib.createClient(base,config.key,
{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:20}}})));
return{
async post(env,opts){
if(!doFetch||!base)throw transportErr();

const ms=opts&&opts.timeoutMs>0?opts.timeoutMs:0;
const ac=ms&&typeof AbortController==="function"?new AbortController():null;
let timer=0,timedOut=false;
if(ac)timer=setTimeout(()=>{timedOut=true;ac.abort();},ms);
let resp;
try{
resp=await doFetch(base+"/functions/v1/"+fnName,{method:"POST",headers:{"content-type":"application/json",apikey:config.key},
body:JSON.stringify(env),signal:ac?ac.signal:undefined,...(opts&&opts.keepalive?{keepalive:true}:{})});
}catch(err){
throw transportErr(timedOut?{timeout:true,detail:"no answer in "+Math.round(ms / 1000)+" s"}
:{detail:String(err&&err.message||err).slice(0,80)});
}finally{if(timer&&!resp)clearTimeout(timer);}
if(!resp||!resp.ok){if(timer)clearTimeout(timer);throw transportErr({status:resp&&resp.status,detail:resp?"HTTP "+resp.status:undefined});}

let body;try{body=await resp.json();}catch(_){throw transportErr(timedOut?{timeout:true,detail:"no answer in "+Math.round(ms / 1000)+" s"}:{detail:"an answer that is not JSON"});}
finally{if(timer)clearTimeout(timer);}
return body;
},
subscribe(topic,onPayload,onState){
let ch=null,dead=false,retry=null,told=false;
const attempt=()=>{if(dead)return;getClient().then(c=>{
if(dead)return;
ch=c.channel(topic,{config:{broadcast:{self:false}}});
ch.on("broadcast",{event:"frame"},msg=>{if(!dead)onPayload(msg&&msg.payload);})
.subscribe(s=>{if(dead||!onState)return;if(s==="SUBSCRIBED")onState("joined");else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"||s==="CLOSED")onState("lost");});
}).catch(()=>{if(!dead&&onState&&!told){told=true;onState("lost");}if(!dead)retry=setTimeout(attempt,10000);});
};
attempt();
return()=>{dead=true;if(retry)clearTimeout(retry);try{if(ch&&client)client.removeChannel(ch);}catch(_){}};
},



channel(topic,onPayload,onState){
let own=null,ch=null,up=false,dead=false,retry=null;
const attempt=()=>{loadSupabase(config).then(lib=>{
if(dead)return;
own=lib.createClient(base,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"dawnblade-pipe"}});
ch=own.channel(topic,{config:{broadcast:{self:false}}});
ch.on("broadcast",{event:"frame"},msg=>{if(!dead)onPayload(msg&&msg.payload);})
.subscribe(s=>{if(dead)return;up=s==="SUBSCRIBED";if(up)onState("joined");else if(s==="CHANNEL_ERROR"||s==="TIMED_OUT"||s==="CLOSED")onState("lost");});
}).catch(()=>{if(!dead){onState("lost");retry=setTimeout(attempt,5000);}});};
attempt();
return{
send(payload){if(up&&!dead&&ch)try{const p=ch.send({type:"broadcast",event:"frame",payload});if(p&&p.catch)p.catch(()=>{});}catch(_){}},
close(){dead=true;clearTimeout(retry);try{if(own){Promise.resolve(own.removeAllChannels()).catch(()=>{});if(own.realtime)own.realtime.disconnect();}}catch(_){}}
};
},




hall(topic,onSync,onState){
let own=null,ch=null,up=false,dead=false,retry=null,row=null;const doors=new Set();
const tell=()=>{if(up&&ch)try{Promise.resolve(row?ch.track(row):ch.untrack()).catch(()=>{});}catch(_){}};
const word=(s,e)=>s==="SUBSCRIBED"?"joined": /too.?many|limit|quota|max/i.test(String(e&&e.message||""))?"full":"lost";
const attempt=()=>{loadSupabase(config).then(lib=>{
if(dead)return;
own=lib.createClient(base,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"dawnblade-pub"}});
ch=own.channel(topic,{config:{broadcast:{self:false},presence:{key:""}}});
ch.on("presence",{event:"sync"},()=>{if(!dead&&up)onSync(ch.presenceState());})
.subscribe((s,e)=>{if(dead)return;up=s==="SUBSCRIBED";onState(word(s,e));if(up&&row)tell();});
doors.forEach(d=>d.open());
}).catch(()=>{if(!dead){onState("lost");retry=setTimeout(attempt,5000);}});};
attempt();
return{
track(x){row=x;tell();},untrack(){row=null;tell();},
door(name,onFrame){
let c=null,on=false,shut=false;
const d={open(){if(c||shut||!own)return;c=own.channel(name,{config:{broadcast:{self:false}}});c.on("broadcast",{event:"frame"},m=>{if(!shut)onFrame(m&&m.payload);}).subscribe(s=>{on=s==="SUBSCRIBED";});}};
doors.add(d);d.open();
return{send(p){if(on&&!shut)try{const r=c.send({type:"broadcast",event:"frame",payload:p});if(r&&r.catch)r.catch(()=>{});}catch(_){}},
close(){shut=true;doors.delete(d);try{if(c)Promise.resolve(own.removeChannel(c)).catch(()=>{});}catch(_){}}};
},
close(){dead=true;clearTimeout(retry);try{if(own){Promise.resolve(own.removeAllChannels()).catch(()=>{});if(own.realtime)own.realtime.disconnect();}}catch(_){}}
};
}
};
}



function defaultTransport(config,root_){
const w=root_||(typeof window!=="undefined"?window:null);
if(w&&w.__dawnServerTransport)return w.__dawnServerTransport;


if(!config||config.on!==true)return{post:()=>Promise.reject(transportErr()),subscribe:()=>()=>{}};
return supabaseTransport(config);
}

return{CODE_LEN,SUPABASE_JS,normalize,isValid,topicFor,sitAt,reclaim,seek,looking,doorChoice,doorOpen,
supabaseTransport,loadSupabase,defaultTransport,whoAmI,setName,ladder,recoveryMint,recoveryRedeem,supabaseIdentity,defaultIdentity,sendReport};
});
