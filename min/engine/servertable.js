













































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sha256.js"));
else root.DawnServerTable=factory(root.DawnSHA);
})(typeof self!=="undefined"?self:this,function(SHA){


const CODE_CHARS="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LEN=6;
const normalize=c=> String(c==null?"":c).toUpperCase().split("").filter(x=> CODE_CHARS.indexOf(x)>=0).join("").slice(0,CODE_LEN);
const isValid=c=> normalize(c).length===CODE_LEN;





const topicFor=(code,seat,key)=> SHA.seatTopic(code,seat,key);

const STATUS=["connecting","waiting","seated","reconnecting","unavailable","closed"];
const CH_JUDGE="judge",CH_LOBBY="lobby",CH_NET="net",CH_CLOCK="clock",CH_REMATCH="rematch";
const clone=v=> JSON.parse(JSON.stringify(v));
const defaultSleep=ms=> new Promise(r=> setTimeout(r,ms));


const fail=(why,detail)=> Object.assign(new Error(detail||why),{why});

const WHY_OF={"no-table":"no-table",full:"full",auth:"auth",wire:"wire",exists:"exists","bad-request":"bad-request","seat-owned":"seat-owned","table-cap":"table-cap",
"ranked-signin":"ranked-signin","ranked-name":"ranked-name",unavailable:"unavailable"};





const transportErr=e=> Object.assign(new Error("server unreachable"),{transport:true,why:"unavailable",status:e&&e.status,timeout:!!(e&&e.timeout),detail:e&&e.detail});

function scrubber(){
const secrets=[];
const f=v=>{let s=String(v==null?"":(v.message||v));for(const k of secrets)if(k)s=s.split(k).join("…");return s;};
f.add=k=>{if(k&&secrets.indexOf(k)< 0)secrets.push(k);};
return f;
}



function rankedWire(T,ranked){
if(!ranked||!T||typeof T.post !=="function")return T;
return{post:env=> T.post(env&&env.op==="create"?{...env,ranked:true}:env),subscribe:(a,b,c)=> T.subscribe(a,b,c)};
}




async function call(T,env,opts){
let r;
try{r=await T.post(env,opts);}catch(e){throw transportErr(e);}
if(!r||typeof r !=="object"||typeof r.ok !=="boolean")throw transportErr();
return r;
}







async function open(o){
o=o||{};
const T=rankedWire(o.transport,o.ranked===true),mode=o.mode||"join";
if(!T||typeof T.post !=="function"||typeof T.subscribe !=="function")throw fail("unavailable","no transport");
const keep=o.keep||null;
const kget=k=>{try{return keep?keep.get(k,null):null;}catch(_){return null;}};
const kset=(k,v)=>{try{if(keep)keep.set(k,v);}catch(_){}};
let code=normalize(o.code),rec=null;
const scrub=scrubber();
const say=s=>{try{if(o.onStatus)o.onStatus(s);}catch(_){}};
say("connecting");

const refusal=r=> fail(WHY_OF[r.refused]||"unavailable","refused: " + r.refused);






let token=null;
if(mode !=="resume"&&o.identity&&typeof o.identity.token==="function"){try{token=await o.identity.token();}catch(_){token=null;}}
if(typeof token !=="string"||!token)token=null;
if(token)scrub.add(token);
if(mode==="create"){
let made=null,asToken=token;
for(let i=0;i < 3&&!made;i++){
const r=await call(T,{op:"create",...(asToken?{identity:{token:asToken}}:{})});
if(r.ok&&typeof r.table==="string")made=r.table;
else if(r.refused==="exists"&&r.retry)continue;


else if(r.refused==="identity"&&o.ranked===true)throw fail("identity","refused: identity");
else if(r.refused==="identity"&&asToken){asToken=null;token=null;i--;continue;}

else if(r.refused==="table-cap")throw Object.assign(refusal(r),{open:(Array.isArray(r.open)?r.open:[]).map(normalize).filter(isValid).slice(0,10),cap:Number(r.cap)> 0?Number(r.cap):null});
else throw r.ok?fail("unavailable"):refusal(r);
}
if(!made)throw fail("unavailable","no free table code");
code=made;
}else if(!isValid(code))throw fail("code","a table code is " + CODE_LEN + " characters");
if(mode==="resume"){
rec=kget("srv." + code);
if(!rec||(rec.seat !==0&&rec.seat !==1)||typeof rec.key !=="string")throw fail("auth","no seat to claim");
scrub.add(rec.key);
}






const claim=mode==="resume"?null:(o.claim||SHA.nonce());
let req0=mode==="resume"?{op:"join",table:code,seat:rec.seat,key:rec.key}:{op:"join",table:code,claim,...(token?{identity:{token}}:{})};



const sleep0=o.sleep||defaultSleep,tune0={joinCap:8,joinFailCap:2,base:120,max:2000,...(o.tune||{})};
let res=null,netFails=0;
for(let k=0;k <=tune0.joinCap + tune0.joinFailCap;k++){
try{res=await call(T,req0);}
catch(e){
if(e&&e.status===404)throw e;
if(++netFails > tune0.joinFailCap)throw e;
await sleep0(Math.min(tune0.max,tune0.base * Math.pow(2,netFails))*(0.5 +(o.rand||Math.random)()));
continue;
}


if(!res.ok&&res.refused==="identity"&&req0.identity){req0={op:"join",table:code,claim};token=null;continue;}
if(res.ok||res.refused !=="conflict")break;
await sleep0(Math.min(tune0.max,tune0.base * Math.pow(2,k))*(0.5 +(o.rand||Math.random)()));
}
if(!res.ok){
if(mode==="resume"&&res.refused==="auth")kset("srv." + code,null);
if(res.refused==="auth"&&res.taken===true)throw fail("taken","refused: auth (taken)");
if(mode==="resume"&&res.refused==="no-table")kset("srv." + code,null);
throw refusal(res);
}
if(res.seat !==0&&res.seat !==1)throw fail("unavailable");
let key=rec?rec.key:null;
if(!key)for(const f of res.frames||[])if(f&&f.ch===CH_JUDGE&&typeof f.key==="string")key=f.key;
if(!key)throw fail("unavailable","the table dealt no seat key");
scrub.add(key);


if(o.lean===true)kset("srv." + code,{seat:res.seat,key});
if(o.lean===true)return leanSeat(o,T,code,res.seat,key,{line:res.line,names:res.names,ranked:res.ranked,ratings:res.ratings,result:res.result,...(res.lean===true?leanOf(res):{})});
kset("srv." + code,{seat:res.seat,key,role:mode==="create"?"creator":(rec&&rec.role)||(o.role==="creator"?"creator":"joiner"),at:(o.now||Date.now)()});
return channel(o,T,code,res.seat,key,res.n|0,res.frames||[],scrub,keep,{owned:res.owned===true,names:res.names,ranked:res.ranked,ratings:res.ratings,result:res.result});
}
















const leanOf=r=>{
const c=r&&r.commits&&typeof r.commits==="object"?r.commits:null,okC=x=> typeof x==="string"&& /^[0-9a-f]{16,128}$/.test(x)?x:null;
return{commits:c&&Array.isArray(c.deckCs)&&c.deckCs.length===2?{seedC:okC(c.seedC),deckCs:c.deckCs.map(okC),pks:[0,1].map(i=> Array.isArray(c.pks)&&typeof c.pks[i]==="string"&&c.pks[i].length===87?c.pks[i]:null),
heroes:[0,1].map(i=> Array.isArray(c.heroes)&&typeof c.heroes[i]==="string"?c.heroes[i]:null)}:null,
recorded:Array.isArray(r&&r.recorded)&&r.recorded.length===2?r.recorded.map(x=> x===true):[false,false],
claimed:Array.isArray(r&&r.claimed)&&r.claimed.length===2?r.claimed.map(x=> x===true):[false,false],
audit:r&&r.audit&&typeof r.audit==="object"?{checked:r.audit.checked===true,failed:Array.isArray(r.audit.failed)?r.audit.failed.filter(x=> x===0||x===1):[]}:null,
disputed:!!(r&&r.disputed===true)};
};
function leanSeat(o,T,code,seat,key,who){
const sleep=o.sleep||defaultSleep,rand=o.rand||Math.random,tune={conflictCap:8,base:120,max:2000,...(o.tune||{})};
let names=[null,null],ranked=false,ratings=[null,null],result=null,lean={commits:null,recorded:[false,false],audit:null,disputed:false};
const read=v=>{
if(!v||typeof v !=="object")return;
if(Array.isArray(v.names)&&v.names.length===2)names=v.names.map(x=> typeof x==="string"&&x.length <=64?x:null);
if(v.ranked===true)ranked=true;
if(Array.isArray(v.ratings)&&v.ratings.length===2)ratings=v.ratings.map(x=> Number.isInteger(x)&&x >=0&&x < 100000?x:null);
const got=v.result;
if(!result&&got&&typeof got==="object"&&(got.winner===0||got.winner===1||got.winner===null)&&typeof got.how==="string"&&Array.isArray(got.change)
&&got.change.length===2&&got.change.every(c=> c&&Number.isInteger(c.from)&&Number.isInteger(c.to)))
result={winner:got.winner,how:got.how,turns:Number.isInteger(got.turns)?got.turns:null,change:got.change.map(c=>({from:c.from,to:c.to}))};
if(v.lean===true||v.commits)lean={...lean,...leanOf(v)};
try{if(o.onRank)o.onRank(handle.rank());}catch(_){}
};
const ask=async req=>{
let r=null;
for(let k=0;k <=tune.conflictCap;k++){
r=await call(T,{...req,table:code,seat,key});
if(r.ok||r.refused !=="conflict")break;
await sleep(Math.min(tune.max,tune.base * Math.pow(2,k))*(0.5 + rand()));
}
if(r.ok)read(r);
return r;
};
const lineKey=who&&typeof who.line==="string"&& /^[0-9a-f]{32}$/.test(who.line)?who.line:null;
const handle={
code,seat,lean:true,
line:()=> lineKey,
names:()=> names.slice(),
sit:pk=> ask({op:"sit",pk}),say:word=> ask({op:"say",...word}),
commit:(deckC,seedC,pk,heroes,words)=> ask({op:"commit",deckC,pk,heroes,...(seat===0?{seedC}:{}),...(words?{words}:{})}),
call:word=> ask({op:"call",...word}),
onPoke(fn){
let up=false,off=null;
try{off=T.subscribe((o.topic||topicFor)(code,seat,key),p=>{if(p&&Array.isArray(p.frames)&&p.frames.some(f=> f&&f.ch==="court"))fn();},s=>{up=s==="joined";});}catch(_){off=null;}
handle.listening=()=> up;
return()=>{up=false;try{if(off)off();}catch(_){}};
},
listening:()=> false,
submit:(record,check)=> ask({op:"submit",record,...(check?{check:true}:{})}),

claim:(record,turns)=> ask({op:"claim",record,...(Number.isInteger(turns)?{turns}:{})}),
lean:()=> clone(lean),
rank:()=>({ranked,ratings:ratings.slice(),result:result?clone(result):null,disputed:lean.disputed}),
status:()=> "seated",close(){},forget(){}
};
read(who);
return handle;
}


function channel(o,T,code,seat,key,n0,firstFrames,scrub,keep,who){
const sleep=o.sleep||defaultSleep,rand=o.rand||Math.random;
const timers=o.timers||{setInterval:(f,ms)=> setInterval(f,ms),clearInterval:h=> clearInterval(h)};
const tune={conflictCap:8,joinCap:8,failCap:4,base:120,max:2000,probeMs:5000,pollMs:0,fallbackMs:0,...(o.tune||{})};
const onStatus=o.onStatus||(()=>{});
const topic=(o.topic||topicFor)(code,seat,key);
let n=n0,st="connecting",closed=false,closedWhy=null,sink=null,backlog=[];
let judgeSent=false,peerHeard=false,sawNet=false,lastVer=0,lastIn=(o.now||Date.now)();
let unsub=null,subLost=false,subJoined=false,healing=false,healAgain=false,haveFn=o.have||null;
const outbox=[];let pumping=false;
const events=[];const ev=(t,d)=>{events.push({t,...(d||{})});if(events.length > 200)events.shift();};
const set=s=>{if(st===s||(st==="closed"&&s !=="closed"))return;st=s;try{onStatus(s);}catch(_){}};
const peerSeat=1 - seat;

const owned=!!(who&&who.owned);
let names=[null,null],namesAsked=false,started=false;
const wantNames=!!(o.identity||o.onNames);
const readNames=v=>{if(!Array.isArray(v)||v.length !==2)return;
const nx=v.map(x=> typeof x==="string"&&x.length <=64?x:null);
if(nx[0]===names[0]&&nx[1]===names[1])return;
names=nx;try{if(o.onNames)o.onNames(names.slice());}catch(_){}};
readNames(who&&who.names);



let ranked=false,ratings=[null,null],result=null;
const readClock0=v=> readClock(v);
const readRank=v=>{if(!v||typeof v !=="object"||(v.ranked !==true&&!ranked))return;
if(v.ranked===true)readClock0(v.clock);
let changed=!ranked;ranked=true;
if(Array.isArray(v.ratings)&&v.ratings.length===2){const nr=v.ratings.map(x=> Number.isInteger(x)&&x >=0&&x < 100000?x:null);
if(nr[0]!==ratings[0]||nr[1]!==ratings[1]){ratings=nr;changed=true;}}
const r=v.result;
if(!result&&r&&typeof r==="object"&&(r.winner===0||r.winner===1||r.winner===null)&&typeof r.how==="string"&&Array.isArray(r.change)&&r.change.length===2
&&r.change.every(c=> c&&Number.isInteger(c.from)&&Number.isInteger(c.to))){
result={winner:r.winner,how:r.how,turns:Number.isInteger(r.turns)?r.turns:null,change:r.change.map(c=>({from:c.from,to:c.to}))};changed=true;}
if(changed)try{if(o.onRank)o.onRank({ranked,ratings:ratings.slice(),result:result?clone(result):null});}catch(_){}};



let clk=null;
const readClock=v=>{
let nx=null;
if(v&&typeof v==="object"&&(v.on===0||v.on===1)&&Number.isFinite(v.age)&&v.age >=0&&Number.isFinite(v.limit)&&v.limit > 0)
nx={on:v.on,age:v.age,limit:v.limit,at:(o.now||Date.now)()};
const same=(!nx&&!clk)||(nx&&clk&&nx.on===clk.on&&nx.age===clk.age&&nx.limit===clk.limit);
clk=nx;
if(!same)try{if(o.onClock)o.onClock(handle.clock());}catch(_){}
};
readRank(who);
if(who&&who.ranked===true)readClock(who.clock);


let rm={want:[false,false],table:null};
const rmFns=[];
const readRematch=v=>{
if(!v||typeof v !=="object"||!Array.isArray(v.want)||v.want.length !==2)return;
const table=typeof v.table==="string"&&isValid(v.table)?normalize(v.table):null;
if(rm.table&&!table)return;
const nx={want:table?[true,true]:v.want.map(x=> x===true),table};
if(nx.table===rm.table&&nx.want[0]===rm.want[0]&&nx.want[1]===rm.want[1])return;
rm=nx;
for(const f of rmFns.slice())try{f(handle.rematch());}catch(_){}
};
readRematch(who&&who.rematch);

const deliver=f=>{if(sink)sink(f);else backlog.push(f);};

function ingest(frames){
for(const f0 of frames||[]){
if(!f0||typeof f0 !=="object")continue;
if(f0.ch===CH_JUDGE){

if(f0.taken===true){fatal("taken");return;}
if(judgeSent)continue;
judgeSent=true;
const{key:_k,...rest}=f0;
deliver(clone(rest));continue;
}
if(f0.ch===CH_CLOCK){readClock(f0.m);continue;}
if(f0.ch===CH_REMATCH){readRematch(f0.m);continue;}
if(f0.ch !==CH_LOBBY&&f0.ch !==CH_NET)continue;
if(f0.ch===CH_NET)sawNet=true;
if(!peerHeard&&((f0.ch===CH_LOBBY&&f0.m&&f0.m.seat===peerSeat)||(f0.ch===CH_NET))){peerHeard=true;}
deliver(clone(f0));
}
if(peerHeard&&st==="waiting")set("seated");

if(started&&wantNames&&peerHeard&&!namesAsked&&names[peerSeat]==null){namesAsked=true;Promise.resolve().then(()=>{if(!closed)heal();});}
}
ingest(firstFrames);
started=true;
set(peerHeard?"seated":"waiting");


const pause=k=> sleep(Math.min(tune.max,tune.base * Math.pow(2,k))*(0.5 + rand()));


const fatal=(why)=>{if(closedWhy==null)closedWhy=why;ev("fatal",{why});stop();};


async function post1(item){
let conflicts=0,fails=0,soft=0;
for(;;){
if(closed)return false;
let r;
try{r=await call(T,{op:"frame",table:code,seat,key,n:n + 1,frame:item.frame});}
catch(e){
fails++;ev("post-failed",{fails});
if(fails < tune.failCap){set("reconnecting");await pause(fails);continue;}

set("unavailable");
await sleep(tune.probeMs);
continue;
}
if(st==="reconnecting"||st==="unavailable")set(peerHeard?"seated":"waiting");
fails=0;
if(r.ok){n++;readRank(r);ingest(r.frames);return true;}
if(r.refused==="conflict"){
ev("conflict",{n:conflicts + 1});
if(++conflicts > tune.conflictCap){set("unavailable");await sleep(tune.probeMs);conflicts=0;continue;}
await pause(conflicts);continue;
}
if(r.refused==="stale"){

ev("stale");
const j=await rejoin();
if(j===null)continue;
if(closed)return false;
if(j >=n + 1){n=j;heal();return true;}
n=j;continue;
}
if(r.refused==="auth"||r.refused==="no-table"||r.refused==="wire"){fatal(r.refused==="auth"&&r.taken===true?"taken":r.refused);return false;}

if(r.refused==="bad-request"){ev("bad-frame");return true;}
if(++soft > tune.conflictCap){set("unavailable");await sleep(tune.probeMs);soft=0;continue;}
await pause(soft);
}
}
async function pump(){
if(pumping)return;pumping=true;
try{while(outbox.length&&!closed){const it=outbox[0];const ok=await post1(it);if(!closed||ok)outbox.shift();}}
finally{pumping=false;}
}


async function rejoin(){
let r;
try{r=await call(T,{op:"join",table:code,seat,key});}catch(_){return null;}
if(!r.ok){if(r.refused==="auth"||r.refused==="no-table")fatal(r.refused==="auth"&&r.taken===true?"taken":r.refused);return null;}
readNames(r.names);readRank(r);readRematch(r.rematch);
ingest(r.frames);
return r.n|0;
}


async function heal(){
if(closed)return;
if(healing){healAgain=true;return;}
healing=true;
try{
do{
healAgain=false;
let ok1=false;
if(!sawNet){if(await rejoin()===null)ev("heal-failed");else ok1=true;}
else{
let r=null;
try{r=await call(T,{op:"resync",table:code,seat,key,have:haveFn?haveFn():undefined});}catch(_){r=null;}
if(r&&r.ok){readNames(r.names);readRank(r);readRematch(r.rematch);ingest(r.frames);ok1=true;}
else if(r&&(r.refused==="auth"||r.refused==="no-table"))fatal(r.refused==="auth"&&r.taken===true?"taken":r.refused);
else ev("heal-failed");
}
ev("healed");


if(ok1&&st==="reconnecting")set(peerHeard?"seated":"waiting");
if(ok1&&peerHeard&&st==="waiting")set("seated");
}while(healAgain&&!closed);
}finally{healing=false;}
}









function onPayload(p){
if(closed||!p||typeof p !=="object"||!Number.isInteger(p.ver)||!Array.isArray(p.frames))return;
if(typeof p.mac !=="string"||p.mac !==SHA.frameMac(key,code,seat,p.ver,p.frames)){ev("unsealed",{ver:p.ver});return;}
lastIn=(o.now||Date.now)();
if(p.ver===lastVer){ev("dup",{ver:p.ver});return;}
if(p.ver < lastVer){ev("late",{ver:p.ver});heal();return;}
lastVer=p.ver;
ingest(p.frames);
}
function onSub(state){
if(closed)return;
if(state==="lost"){subLost=true;subJoined=false;ev("sub-lost");set("reconnecting");}
else if(state==="joined"){const was=subLost;subLost=false;subJoined=true;ev("sub-joined",{again:was});if(st==="reconnecting")set(peerHeard?"seated":"waiting");heal();}
}
try{unsub=T.subscribe(topic,onPayload,onSub);}catch(_){unsub=null;set("unavailable");}

heal();




let fb=null;
if(tune.fallbackMs > 0)fb=timers.setInterval(()=>{if(!closed&&!subJoined&&!healing)heal();},tune.fallbackMs);
let poll=null;
if(tune.pollMs > 0)poll=timers.setInterval(()=>{if(!closed&&(o.now||Date.now)()- lastIn >=tune.pollMs)heal();},tune.pollMs);

function stop(){
if(closed)return;
closed=true;
try{if(unsub)unsub();}catch(_){}
if(poll)try{timers.clearInterval(poll);}catch(_){}
if(fb)try{timers.clearInterval(fb);}catch(_){}
set("closed");
try{if(o.onClose)o.onClose(closedWhy);}catch(_){}
}

const handle={
code,seat,srv:true,

send(f){
if(closed||!f||typeof f !=="object"||(f.ch !==CH_LOBBY&&f.ch !==CH_NET))return;
outbox.push({frame:clone(f)});pump();
},
listen(fn){sink=fn||null;if(sink&&backlog.length){const q=backlog;backlog=[];q.forEach(m=> sink(m));}},

first(ms){
return new Promise(res=>{
if(backlog.length)return res(backlog[0]);
const prev=sink;let done=false;
sink=m=>{backlog.push(m);if(!done){done=true;sink=prev;res(m);}};
(o.setTimeout||setTimeout)(()=>{if(!done){done=true;sink=prev;res(null);}},ms||2500);
});
},


close(){
if(!closed&&rm.want[seat]===true&&!rm.table){
try{const p=call(T,{op:"rematch",table:code,seat,key,cancel:true});if(p&&p.catch)p.catch(()=>{});}catch(_){}
}
stop();
},
status:()=> st,

peerHeard:()=> peerHeard,

refresh:()=>{try{const p=heal();if(p&&p.catch)p.catch(()=>{});}catch(_){}},
closedWhy:()=> closedWhy,
names:()=> names.slice(),

rank:()=>({ranked,ratings:ratings.slice(),result:result?clone(result):null}),



async result(tries,gapMs){
const nTry=tries > 0?tries:6,gap=gapMs >=0?gapMs:1000;
for(let i=0;i < nTry;i++){
if(result)return clone(result);
if(closed||!ranked)break;
await heal();
if(result)return clone(result);
if(i + 1 < nTry)await sleep(gap);
}
return result?clone(result):null;
},


clock(){
if(!clk||closed)return null;
const left=Math.max(0,clk.limit - clk.age - Math.max(0,(o.now||Date.now)()- clk.at));
return{on:clk.on,left,limit:clk.limit,mine:clk.on===seat,due:clk.on !==seat&&left===0};
},



async claimWin(){
if(closed)throw fail("no-table");
for(let k=0;k < 5;k++){
const r=await call(T,{op:"claim",table:code,seat,key});
if(r.ok){readRank(r);if(r.result)readRank({result:r.result});ingest(r.frames);readClock(null);return{result:result?clone(result):null};}
if(r.refused==="conflict"||r.retry===true){await pause(k);continue;}
if(r.refused==="claim-early"){if(Number.isFinite(r.left)&&r.left >=0&&clk)clk={...clk,age:Math.max(clk.age,clk.limit - r.left),at:(o.now||Date.now)()};throw Object.assign(fail("claim-early"),{left:Number.isFinite(r.left)?r.left:null});}
if(r.refused==="auth"||r.refused==="no-table")throw fail(r.refused);
if(/^claim-/.test(String(r.refused)))throw fail(r.refused);
throw fail("unavailable","refused: " + r.refused);
}
throw fail("unavailable","the table kept changing");
},





rematch:()=>({want:rm.want.slice(),table:rm.table,mine:rm.want[seat],theirs:rm.want[peerSeat]}),
onRematch(fn){if(typeof fn !=="function")return()=>{};rmFns.push(fn);return()=>{const i=rmFns.indexOf(fn);if(i >=0)rmFns.splice(i,1);};},
async askRematch(cancel){
if(closed)throw fail("no-table");
let tok=null;
if(!cancel&&o.identity&&typeof o.identity.token==="function"){try{tok=await o.identity.token();}catch(_){tok=null;}}
if(typeof tok !=="string"||!tok)tok=null;else scrub.add(tok);
for(let k=0;k < 6;k++){
let r;
try{r=await call(T,{op:"rematch",table:code,seat,key,...(tok?{identity:{token:tok}}:{}),...(cancel?{cancel:true}:{})});}
catch(e){if(k < 2){await pause(k);continue;}throw e;}
if(r.ok){
const st=String(r.state);
if(st==="ready"&&typeof r.table==="string"&&isValid(r.table))readRematch({want:[true,true],table:r.table});
else if(st==="waiting"&&Array.isArray(r.want))readRematch({want:r.want,table:null});
else if(st==="cancelled"||st==="none"){const w=rm.want.slice();w[seat]=false;readRematch({want:w,table:null});}
return{state:st,...(rm.table?{table:rm.table}:{})};
}
if(r.refused==="conflict"||r.retry===true){await pause(k);continue;}
if(r.refused==="table-cap")throw Object.assign(fail("table-cap"),{open:(Array.isArray(r.open)?r.open:[]).map(normalize).filter(isValid).slice(0,10)});
if(r.refused==="rematch-playing"||r.refused==="rematch-alone")throw fail(r.refused);
throw fail(WHY_OF[r.refused]||"unavailable","refused: " + r.refused);
}
throw fail("unavailable","the table kept changing");
},


closeOwn:c=> closeTable({transport:T,identity:o.identity,sleep:o.sleep},c),
owned:()=> owned,
quietFor:()=>(o.now||Date.now)()- lastIn,
setHave(fn){haveFn=fn;},
heal,
forget(){try{if(keep)keep.set("srv." + code,null);}catch(_){}},

counter:()=> n,
pending:()=> outbox.length,
events:()=> events.slice(),
report:()=>({code,seat,status:st,n,pending:outbox.length,peerHeard,lastVer,push:subJoined?"joined":"polling"})
};
void scrub;
return handle;
}









async function me(o,name){
o=o||{};
const T=o.transport;
if(!T||typeof T.post !=="function"||!o.identity||typeof o.identity.token !=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token !=="string"||!token)throw fail("unavailable","no sign-in");
const r=await call(T,{op:"me",identity:{token},...(name !==undefined?{name}:{})});
if(r.ok)return{name:typeof r.name==="string"?r.name:null,
...(Number.isInteger(r.rating)?{rating:r.rating,games:r.games|0,wins:r.wins|0,losses:r.losses|0,draws:r.draws|0}:{})};
if(r.refused==="name-taken")throw fail("name-taken");
if(r.refused==="bad-request"&&r.field==="name")throw Object.assign(fail("name"),{reason:typeof r.reason==="string"?r.reason:"chars"});
if(r.refused==="identity")throw fail("identity");
throw fail("unavailable","refused: " + r.refused);
}
const whoAmI=o=> me(o);
const setName=(o,name)=> me(o,name);








const LADDER_HOW=["life","concession","stalemate","forfeit","clock"];
const isInt=v=> Number.isInteger(v)&&v >=0;
async function ladder(o){
o=o||{};
const T=o.transport;
if(!T||typeof T.post !=="function")throw fail("unavailable","no transport");
let token=null;
if(o.identity&&typeof o.identity.token==="function"){try{token=await o.identity.token();}catch(_){token=null;}}
const r=await call(T,{op:"ladder",...(typeof token==="string"&&token?{identity:{token}}:{})});
if(!r.ok)throw fail("unavailable","refused: " + r.refused);
const bad=()=> fail("unavailable","an answer that is not a ladder");
if(!Array.isArray(r.ladder)||!Array.isArray(r.recent)||!isInt(r.floor)||!isInt(r.cap))throw bad();
const rec=x=> x&&typeof x==="object"&&typeof x.name==="string"&&["rank","rating","games","wins","losses","draws"].every(k=> isInt(x[k]));
if(!r.ladder.every(rec))throw bad();
const rows=r.ladder.map(x=>({rank:x.rank,name:x.name,rating:x.rating,games:x.games,wins:x.wins,losses:x.losses,draws:x.draws}));
const recent=r.recent.filter(x=> x&&Array.isArray(x.names)&&x.names.length===2&&Array.isArray(x.heroes)&&x.heroes.length===2&&x.heroes.every(h=> typeof h==="string")
&&(x.winner===null||x.winner===0||x.winner===1)&&LADDER_HOW.indexOf(x.how)>=0&&isInt(x.at))
.map(x=>({names:x.names.map(n=> typeof n==="string"?n:null),heroes:x.heroes.slice(),winner:x.winner,how:x.how,at:x.at}));
let you=null;
const y=r.you;
if(y&&typeof y==="object"&&["rating","games","wins","losses","draws","toGo"].every(k=> isInt(y[k]))&&typeof y.listed==="boolean")
you={name:typeof y.name==="string"?y.name:null,rating:y.rating,games:y.games,wins:y.wins,losses:y.losses,draws:y.draws,listed:y.listed,rank:y.listed&&isInt(y.rank)?y.rank:null,toGo:y.toGo};

const OUTCOME=["won","lost","drew"];
const mine=Array.isArray(r.mine)&&you?r.mine.filter(x=> x&&typeof x.hero==="string"&&typeof x.foeHero==="string"&&(x.foe===null||typeof x.foe==="string")&&OUTCOME.indexOf(x.result)>=0
&&LADDER_HOW.indexOf(x.how)>=0&&Number.isInteger(x.change)&&isInt(x.at)).slice(0,10).map(x=>({hero:x.hero,foeHero:x.foeHero,foe:x.foe,result:x.result,how:x.how,change:x.change,at:x.at})):null;
return{floor:r.floor,cap:r.cap,ladder:rows,recent,you,...(mine?{mine}:{})};
}










async function recoveryCall(o,req){
o=o||{};
const T=o.transport;
if(!T||typeof T.post !=="function"||!o.identity||typeof o.identity.token !=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token !=="string"||!token)throw fail("unavailable","no sign-in");
const r=await call(T,{...req,identity:{token}});
if(r.ok)return r;
if(r.refused==="recovery"||r.refused==="recovery-limited"||r.refused==="recovery-seated"||r.refused==="identity")throw fail(r.refused);
throw fail("unavailable","refused: " + r.refused);
}
async function recoveryMint(o){
const r=await recoveryCall(o,{op:"recovery-mint"});
if(typeof r.code !=="string"||!r.code)throw fail("unavailable","no code");
return{code:r.code,days:Number(r.days)> 0?Number(r.days):null};
}
async function recoveryRedeem(o,code,tables){
const list=(Array.isArray(tables)?tables:[]).map(normalize).filter(isValid).slice(0,6);
const r=await recoveryCall(o,{op:"recovery-redeem",code:String(code==null?"":code),...(list.length?{tables:list}:{})});
return{name:typeof r.name==="string"?r.name:null};
}














function supabaseIdentity(config,keep,o){
config=config||{};o=o||{};
const base=String(config.url||"").replace(/\/+$/,"");
const doFetch=config.fetch||(typeof fetch==="function"?(u,i)=> fetch(u,i):null);
const now=o.now||Date.now,K="who.id";
const kget=()=>{try{return keep?keep.get(K,null):null;}catch(_){return null;}};
const kset=v=>{try{if(keep)keep.set(K,v);}catch(_){}};
const ask=(path,body)=> doFetch(base + path,{method:"POST",headers:{"content-type":"application/json",apikey:config.key},body:JSON.stringify(body)});
async function take(resp){
let j;try{j=await resp.json();}catch(_){return null;}
if(!j||typeof j.access_token !=="string"||!j.access_token||typeof j.refresh_token !=="string"||!j.refresh_token)return null;
const secs=Number(j.expires_in);
kset({a:j.access_token,r:j.refresh_token,exp:now()+(secs > 0?secs:3600)* 1000});
return j.access_token;
}
async function fresh(){
const rec=kget();
if(rec&&typeof rec.a==="string"&&rec.a&&Number(rec.exp)- 120000 > now())return rec.a;
if(!doFetch||!base||!config.key)return null;
if(rec&&typeof rec.r==="string"&&rec.r){
let resp;try{resp=await ask("/auth/v1/token?grant_type=refresh_token",{refresh_token:rec.r});}catch(_){return null;}
if(resp&&resp.ok)return take(resp);
if(!resp||(resp.status !==400&&resp.status !==401&&resp.status !==403))return null;
}
let resp;try{resp=await ask("/auth/v1/signup",{});}catch(_){return null;}
if(!resp||!resp.ok)return null;
return take(resp);
}
let flight=null;
return{
token(){if(!flight){flight=fresh().then(v=>{flight=null;return v;},()=>{flight=null;return null;});}return flight;},
known(){const rec=kget();return !!(rec&&typeof rec.r==="string"&&rec.r);}
};
}


function defaultIdentity(config,keep,root_){
const w=root_||(typeof window !=="undefined"?window:null);
if(w&&w.__dawnServerIdentity)return w.__dawnServerIdentity;
if(!config||config.on !==true||config.signIn===false)return null;
return supabaseIdentity(config,keep);
}










async function seek(o,q){
o=o||{};q=q||{};
const T=o.transport;
if(!T||typeof T.post !=="function"||!o.identity||typeof o.identity.token !=="function")throw fail("unavailable","no sign-in");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token !=="string"||!token)throw fail("unavailable","no sign-in");
const table=q.table==null?null:normalize(q.table);
if(table !=null&&!isValid(table))throw fail("code","a table code is " + CODE_LEN + " characters");
const r=await call(T,{op:"seek",identity:{token},...(q.ranked===true?{ranked:true}:{}),...(q.ranked===true&&q.lean===true?{lean:true}:{}),...(q.cancel===true?{cancel:true}:{}),...(table?{table}:{})});
if(r.ok){
const st=r.state;
if((st==="matched"||st==="waiting"||st==="taken")&&isValid(normalize(r.table)))
return{state:st,table:normalize(r.table),...(st !=="matched"?{beat:Number.isInteger(r.beat)&&r.beat >=2000?r.beat:20000}:{}),
...(st==="waiting"&&Number.isInteger(r.typical)&&r.typical >=5&&r.typical <=86400?{typical:r.typical}:{}),
...(st==="waiting"&&["none","one","few","many"].indexOf(r.looking)>=0?{looking:r.looking}:{})};
if(st==="cancelled"||st==="none")return{state:st};
throw fail("unavailable","an answer that is not a seek");
}
if(r.refused==="table-cap")throw Object.assign(fail("table-cap"),{open:(Array.isArray(r.open)?r.open:[]).map(normalize).filter(isValid).slice(0,10),cap:Number(r.cap)> 0?Number(r.cap):null});
if(["identity","ranked-name","ranked-signin"].indexOf(r.refused)>=0)throw fail(r.refused,"the queue refused: " + r.refused);
throw fail("unavailable","the queue refused: " + r.refused);
}
async function looking(o){
o=o||{};
const T=o.transport;
if(!T||typeof T.post !=="function")throw fail("unavailable","no transport");
const r=await call(T,{op:"looking"});
if(!r.ok||!isInt(r.friendly)||!isInt(r.ranked))throw fail("unavailable","refused: " + r.refused);
return{friendly:r.friendly,ranked:r.ranked};
}







async function closeTable(o,code){
o=o||{};
const T=o.transport,c=normalize(code);
if(!T||typeof T.post !=="function"||!o.identity||typeof o.identity.token !=="function")throw fail("unavailable","no sign-in");
if(!isValid(c))throw fail("code","a table code is " + CODE_LEN + " characters");
let token=null;try{token=await o.identity.token();}catch(_){token=null;}
if(typeof token !=="string"||!token)throw fail("unavailable","no sign-in");
const sleep=o.sleep||defaultSleep;
for(let k=0;k < 5;k++){
const r=await call(T,{op:"close",table:c,identity:{token}});
if(r.ok)return r.conceded===true?{closed:true,conceded:true,...(r.result&&Array.isArray(r.result.change)?{result:{winner:r.result.winner,how:r.result.how,change:r.result.change.map(c=>({from:c.from,to:c.to}))}}:{})}:{closed:true};
if(r.refused==="identity"||r.refused==="no-table"||r.refused==="not-creator")throw fail(r.refused);
if(r.retry===true){await sleep(120 *(k + 1));continue;}
throw fail("unavailable","refused: " + r.refused);
}
throw fail("unavailable","the table kept changing");
}

const startTable=o=> open({...o,mode:"create"});
const sitAt=o=> open({...o,mode:"join"});
const reclaim=o=> open({...o,mode:"resume"});



function savedSeats(keep,names,now,maxAgeMs){
const out=[];
for(const nm of names||[]){
const m= /^srv\.([A-Z0-9]+)$/.exec(nm);if(!m)continue;
let r=null;try{r=keep.get(nm,null);}catch(_){}
if(!r||typeof r.key !=="string"||(r.seat !==0&&r.seat !==1))continue;
if(now !=null&&maxAgeMs&&now -(r.at||0)> maxAgeMs)continue;
out.push({code:m[1],role:r.role||"joiner",at:r.at||0});
}
return out.sort((a,b)=> b.at - a.at);
}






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
if(typeof window !=="undefined"&&window.supabase&&window.supabase.createClient)return Promise.resolve(window.supabase);
const doc=o.document||(typeof document !=="undefined"?document:null);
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
if(!T||typeof T.post !=="function")throw fail("unavailable","no server");
if(!o.report||typeof o.report !=="object")throw fail("bad-request","no report");


const r=await call(T,{op:"report",report:o.report},{timeoutMs:o.timeoutMs > 0?o.timeoutMs:REPORT_TIMEOUT_MS});
if(r.ok){
if(typeof r.ref !=="string"||!/^J[0-9]{1,12}$/.test(r.ref))throw fail("unavailable","an answer that is not a reference");
return{ref:r.ref};
}
const why=r.refused==="too-big"||r.refused==="busy"||r.refused==="bad-request"?r.refused:"unavailable";
throw fail(why,"report refused: " + r.refused);
}


















function supabaseTransport(config){
config=config||{};
const base=String(config.url||"").replace(/\/+$/,""),fnName=config.fn||"table";
const doFetch=config.fetch||(typeof fetch==="function"?(u,i)=> fetch(u,i):null);
let client=null;
const getClient=()=> client?Promise.resolve(client):loadSupabase(config).then(lib=>(client=lib.createClient(base,config.key,
{auth:{persistSession:false,autoRefreshToken:false},realtime:{params:{eventsPerSecond:20}}})));
return{
async post(env,opts){
if(!doFetch||!base)throw transportErr();

const ms=opts&&opts.timeoutMs > 0?opts.timeoutMs:0;
const ac=ms&&typeof AbortController==="function"?new AbortController():null;
let timer=0,timedOut=false;
if(ac)timer=setTimeout(()=>{timedOut=true;ac.abort();},ms);
let resp;
try{
resp=await doFetch(base + "/functions/v1/" + fnName,{method:"POST",headers:{"content-type":"application/json",apikey:config.key},
body:JSON.stringify(env),signal:ac?ac.signal:undefined});
}catch(err){
throw transportErr(timedOut?{timeout:true,detail:"no answer in " + Math.round(ms / 1000)+ " s"}
:{detail:String(err&&err.message||err).slice(0,80)});
}finally{if(timer&&!resp)clearTimeout(timer);}
if(!resp||!resp.ok){if(timer)clearTimeout(timer);throw transportErr({status:resp&&resp.status,detail:resp?"HTTP " + resp.status:undefined});}

let body;try{body=await resp.json();}catch(_){throw transportErr(timedOut?{timeout:true,detail:"no answer in " + Math.round(ms / 1000)+ " s"}:{detail:"an answer that is not JSON"});}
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
const word=(s,e)=> s==="SUBSCRIBED"?"joined": /too.?many|limit|quota|max/i.test(String(e&&e.message||""))?"full":"lost";
const attempt=()=>{loadSupabase(config).then(lib=>{
if(dead)return;
own=lib.createClient(base,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"dawnblade-pub"}});
ch=own.channel(topic,{config:{broadcast:{self:false},presence:{key:""}}});
ch.on("presence",{event:"sync"},()=>{if(!dead&&up)onSync(ch.presenceState());})
.subscribe((s,e)=>{if(dead)return;up=s==="SUBSCRIBED";onState(word(s,e));if(up&&row)tell();});
doors.forEach(d=> d.open());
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
const w=root_||(typeof window !=="undefined"?window:null);
if(w&&w.__dawnServerTransport)return w.__dawnServerTransport;


if(!config||config.on !==true)return{post:()=> Promise.reject(transportErr()),subscribe:()=>()=>{}};
return supabaseTransport(config);
}

return{TABLE_CODE_CHARS:CODE_CHARS,CODE_LEN,STATUS,SUPABASE_JS,normalize,isValid,topicFor,open,startTable,sitAt,reclaim,savedSeats,seek,looking,doorChoice,doorOpen,
supabaseTransport,loadSupabase,defaultTransport,whoAmI,setName,ladder,recoveryMint,recoveryRedeem,closeTable,supabaseIdentity,defaultIdentity,sendReport};
});
