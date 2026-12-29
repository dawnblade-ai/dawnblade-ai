


































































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



function outcomeOf(over,mySeat){
if(!over||typeof over !=="object")return null;
if(over.winner===null||over.winner===undefined)return over.how?"d":null;
return over.winner===mySeat?"w":"l";
}

return{createLocal,STEP_LIMIT,outcomeOf};
});
