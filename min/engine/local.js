


































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnLocal=factory();
})(typeof self!=="undefined"?self:this,function(){





const STEP_LIMIT=400;

function createLocal(o){
o=o||{};
const seat=o.seat !=null?o.seat:0;
const other=1 - seat;
const reduce=o.reduce,legal=o.legal;
if(typeof reduce !=="function")throw new Error("local.js: no reduce");

let state=o.state||null;
let seq=0;
let status=state?"ready":"empty";
const stats={sent:0,refused:0,policy:0,policyRefused:0,stalls:0};

const emit=e=>{if(o.onEvent)o.onEvent(e);};
const push=()=>{if(o.onState)o.onState(state);};

const heard=(who,a,prev)=>{if(o.onStep)o.onStep({seat:who,action:a,prev,next:state});};


const paced=!!o.pace;
const later=o.later||((fn,ms)=> setTimeout(fn,ms));
const cancel=o.cancel||(h=> clearTimeout(h));
let tick=null,run=0;
const paceOf=(prev,a,next)=>{
const ms=typeof o.pace==="function"?o.pace(prev,a,next):+o.pace;
return ms > 0?ms:0;
};
const schedule=ms=>{
if(tick !=null)cancel(tick);
tick=later(()=>{tick=null;policyTick();},ms);
};




function policyStep(){
if(!state||state.over)return false;
if(run >=STEP_LIMIT){
stats.stalls++;
emit({t:"stalled",reason:"the other seat took " + STEP_LIMIT + " actions without stopping"});
return false;
}
const a=o.policy(state,other);
if(!a)return false;
const prev=state;
const out=reduce(state,a,other);
if(out.error){



stats.policyRefused++;
emit({t:"policy-refused",action:a,reason:out.error});
return false;
}
state=out.state;seq++;stats.policy++;run++;
heard(other,a,prev);
return{a,prev};
}
function policyTick(){
const did=policyStep();
if(!did)return;
push();
schedule(paceOf(did.prev,did.a,state));
}






function runPolicy(){
if(!o.policy)return;
run=0;
if(paced){schedule(paceOf(null,null,state));return;}
while(policyStep());
}




function submit(a){
if(!state)return "no game";
const why=legal?legal(state,a,seat):null;
if(why){stats.refused++;emit({t:"refused",reason:why});return why;}
const out=reduce(state,a,seat);
if(out.error){stats.refused++;emit({t:"refused",reason:out.error});return out.error;}
const prev=state;
state=out.state;seq++;stats.sent++;
heard(seat,a,prev);

if(paced){push();runPolicy();}
else{runPolicy();push();}
return null;
}





function start(){
if(!state)return;
status="ready";
if(paced){push();runPolicy();}
else{runPolicy();push();}
}

return{
submit,start,
state:()=> state,
seq:()=> seq,
seat:()=> seat,
isHost:()=> true,
status:()=> status,
stats:()=>({...stats}),





hash:()=> o.hash?o.hash(state):null,



busy:()=> tick !=null,
nudge:()=>{if(tick !=null){cancel(tick);tick=null;policyTick();}},
dispose:()=>{if(tick !=null){cancel(tick);tick=null;}},



receive(){},tick(){},resync(){},join(){}
};
}








































const RECORD_KEY="dawnblade.aiRecord";
const LEVELS=["sharp","steady"];
const OUTCOMES=["w","l","d"];
const UNKNOWN_HERO="unknown";
const SEEN_CAP=40;
const count=n=>(Number.isInteger(n)&&n >=0?n:0);



function outcomeOf(over,mySeat){
if(!over||typeof over !=="object")return null;
if(over.winner===null||over.winner===undefined)return over.how?"d":null;
return over.winner===mySeat?"w":"l";
}

const cleanPvp=p=>{
const out={mine:{},foes:{},seen:[]};
if(!p||typeof p !=="object")return out;
for(const side of["mine","foes"]){
const src=p[side];if(!src||typeof src !=="object")continue;
for(const k of Object.keys(src)){
const c=src[k];if(!c||typeof c !=="object"||k===UNKNOWN_HERO)continue;
const n={w:count(c.w),l:count(c.l),d:count(c.d)};
if(n.w + n.l + n.d)out[side][k]=n;
}
}
if(Array.isArray(p.seen))out.seen=p.seen.filter(x=> typeof x==="string"&&x&&x.length <=200).slice(-SEEN_CAP);
return out;
};




function cleanRecord(r){
const out={v:3,foes:{},mine:{},pvp:cleanPvp(r&&r.v===3?r.pvp:null)};
if(!r||typeof r !=="object"||(r.v !==1&&r.v !==2&&r.v !==3)||!r.foes||typeof r.foes !=="object")return out;
for(const k of Object.keys(r.foes)){
const f=r.foes[k];if(!f||typeof f !=="object")continue;
for(const lv of LEVELS){
const c=f[lv];if(!c||typeof c !=="object")continue;
(out.foes[k]=out.foes[k]||{})[lv]={w:count(c.w),l:count(c.l),d:count(c.d)};
}
}
if(r.v===1){
const sum={w:0,l:0,d:0};
for(const k of Object.keys(out.foes))for(const lv of LEVELS){
const c=out.foes[k][lv];if(c){sum.w +=c.w;sum.l +=c.l;sum.d +=c.d;}
}
if(sum.w + sum.l + sum.d)out.mine[UNKNOWN_HERO]=sum;
}else if(r.mine&&typeof r.mine==="object"){
for(const k of Object.keys(r.mine)){
const c=r.mine[k];if(!c||typeof c !=="object")continue;
const n={w:count(c.w),l:count(c.l),d:count(c.d)};
if(n.w + n.l + n.d)out.mine[k]=n;
}
}
return out;
}




function bumpRecord(r,foeKey,level,outcome,myKey){
const out=cleanRecord(r);
if(!foeKey||typeof foeKey !=="string"||!LEVELS.includes(level)||!OUTCOMES.includes(outcome))return out;
const f=out.foes[foeKey]=out.foes[foeKey]||{};
const c=f[level]=f[level]||{w:0,l:0,d:0};
c[outcome]+=1;
const mk=myKey&&typeof myKey==="string"?myKey:UNKNOWN_HERO;
const m=out.mine[mk]=out.mine[mk]||{w:0,l:0,d:0};
m[outcome]+=1;
return out;
}





function bumpPvp(r,foeKey,outcome,myKey,gameId){
const out=cleanRecord(r);
if(!OUTCOMES.includes(outcome)||!foeKey||typeof foeKey !=="string"||foeKey===UNKNOWN_HERO)return out;
if(!myKey||typeof myKey !=="string"||myKey===UNKNOWN_HERO)return out;
if(!gameId||typeof gameId !=="string"||out.pvp.seen.includes(gameId))return out;
const bump=(m,k,o)=>{const c=m[k]=m[k]||{w:0,l:0,d:0};c[o]+=1;};
bump(out.pvp.mine,myKey,outcome);
bump(out.pvp.foes,foeKey,outcome);
out.pvp.seen=out.pvp.seen.concat(gameId).slice(-SEEN_CAP);
return out;
}

function loadRecord(getStorage){
try{
const ls=getStorage&&getStorage();if(!ls)return cleanRecord(null);
const raw=ls.getItem(RECORD_KEY);
return cleanRecord(raw==null?null:JSON.parse(raw));
}catch(e){return cleanRecord(null);}
}

function saveRecord(getStorage,r){
try{
const ls=getStorage&&getStorage();if(!ls)return false;
ls.setItem(RECORD_KEY,JSON.stringify(cleanRecord(r)));
return true;
}catch(e){return false;}
}




function recordResult(getStorage,foeKey,sharp,over,mySeat,myKey){
const o=outcomeOf(over,mySeat);
if(!o||!foeKey)return null;
const r=bumpRecord(loadRecord(getStorage),foeKey,sharp?"sharp":"steady",o,myKey);
saveRecord(getStorage,r);
return r;
}





function recordPvp(getStorage,foeKey,over,mySeat,myKey,gameId){
const o=outcomeOf(over,mySeat);
if(!o)return null;
const before=loadRecord(getStorage);
const after=bumpPvp(before,foeKey,o,myKey,gameId);
if(JSON.stringify(after.pvp)===JSON.stringify(before.pvp))return null;
saveRecord(getStorage,after);
return after;
}

return{createLocal,STEP_LIMIT,
RECORD_KEY,UNKNOWN_HERO,SEEN_CAP,outcomeOf,cleanRecord,bumpRecord,bumpPvp,recordPvp,loadRecord,saveRecord,recordResult};
});
