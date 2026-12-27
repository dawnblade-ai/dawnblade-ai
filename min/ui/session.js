































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root,()=> require("./nettable.js"));
else root.DawnUISession=factory(root);
})(typeof self !=="undefined"?self:this,function(root,netHalf){


const watched=(s,env)=>{const w=env.DawnUIThink?env.DawnUIThink.watch(s,env):null;s.thought=()=> w?w.read():null;};

const LAST_KEY="dawnblade.crescendo.last";



const BUSY_CAP=6000,BUSY_POLL=80;
const aiPace=(prev,a)=> !a?500:a.t==="pass"?110:a.t==="defend"?900:2000;


const PACE_AT={quick:.6,instant:.15};
const paceNow=env=>{let v=null;try{v=env.localStorage.getItem("dawnui.speed");}catch(e){}const x=PACE_AT[v]||1;return(prev,a)=> Math.round(aiPace(prev,a)* x);};


function pageStore(env){
return{
get(k,f){try{const v=env.localStorage.getItem("dawnblade." + k);return v==null?f:JSON.parse(v);}catch(e){return f;}},
set(k,v){try{env.localStorage.setItem("dawnblade." + k,JSON.stringify(v));}catch(e){}}
};
}


function coinCall(seed,env,choice){
env=env||root;
const winner=env.DawnRNG.int(env.DawnRNG.make(env.DawnRNG.seedFrom(String(seed==null?0:seed)+ ":rps")),2).v;
if(winner===1)return{winner,first:1,needsChoice:false};
const first=choice?env.DawnRPS.rpsSeat(0,choice):null;
return{winner,first,needsChoice:first==null};
}

function parseQuery(search){
const q={};
try{new URLSearchParams(search||"").forEach((v,k)=>{q[k]=v;});}catch(e){}
return q;
}


function readLast(){
try{const o=JSON.parse(root.localStorage.getItem(LAST_KEY)||"null");return o&&typeof o==="object"?o:null;}
catch(e){return null;}
}
function writeLast(o){
try{root.localStorage.setItem(LAST_KEY,JSON.stringify(o));return true;}catch(e){return false;}
}






const SAVE_KEY="dawnblade.crescendo.save",SAVE_V=1;
function readSave(env){
env=env||root;
try{
const o=JSON.parse(env.localStorage.getItem(SAVE_KEY)||"null");
return o&&o.v===SAVE_V&&o.rec&&o.rec.hero&&o.rec.foe&&o.rec.seed !=null&&Array.isArray(o.rec.actions)?o:null;
}catch(e){return null;}
}
function writeSave(env,o){try{(env||root).localStorage.setItem(SAVE_KEY,JSON.stringify(o));return true;}catch(e){return false;}}
function clearSave(env){try{(env||root).localStorage.removeItem(SAVE_KEY);return true;}catch(e){return false;}}


function choose(q,heroes,last){
const has=k=> heroes.some(h=> h.k===k);
const hasFoe=has;
const dflt=[heroes[0].k,(heroes[1]||heroes[0]).k];
const pick=(want,fallback)=> has(want)?want:fallback;
const hero=pick(q.hero,pick(last&&last.hero,dflt[0]));
const foe=hasFoe(q.foe)?q.foe:hasFoe(last&&last.foe)?last.foe:dflt[1];
const seed=q.seed !=null&&q.seed !==""?String(q.seed):String(Math.floor(Math.random()* 1e9));
const first=q.first==="1"?1:0;
const pace=q.pace !=null&&q.pace !==""&&!isNaN(+q.pace)?Math.max(0,+q.pace):-1;

return{hero,foe,seed,first,pace,search:q.search !=="0",askPitch:q.pitch !=="0"};
}


function openDb(env){
const pool=env.DAWN_POOL;
if(!Array.isArray(pool))throw new Error("the card pool did not load");
const db=env.DawnCards.buildMaps(pool.filter(c=> c&&c.name).map(env.DawnCards.mapDbCard));
env.DawnJudge.setDb(db);
return db;
}


function heroCardOf(env,db,heroes,decks,k){
const h=k&&heroes[k],d=k&&decks[k];
return h&&d&&db?env.DawnCards.resolveEntry(db,d.hero,(h.code||"").slice(0,3)||null)||null:null;
}





function preloadArt(env,db,builds,keys){return env&&env.DawnUIArt?env.DawnUIArt.warm(env,db,builds.concat((keys||[]).map(k=> listOf(env,db,k))),null):0;}

function listOf(env,db,k){
const h=(env.HEROES||[]).find(x=> x.k===k),d=h&&env.DECKS[k]?env.DawnGame.parseDeck(env.DECKS[k]):null;if(!d)return null;
const sa=(h.code||"").slice(0,3)||null,R=e=> env.DawnCards.resolveEntry(db,e,sa);
return{deck:Object.keys(d).filter(z=> z !=="gear"&&Array.isArray(d[z])).flatMap(z=> d[z].map(R)),gear:d.gear.map(R).concat([R(d.hero)])};
}
let artDb=null;
const dbForArt=env=>{if(!artDb){env.DawnCards.setCDN(env.CDN);artDb=openDb(env);}return artDb;};

function warmMatch(env,hero,foe){try{const A=env.DawnUIArt,db=A&&dbForArt(env);return A?A.warm(env,db,[listOf(env,db,hero),listOf(env,db,foe)],null):0;}catch(e){return 0;}}

function allArt(env){try{const A=env.DawnUIArt,db=dbForArt(env);return A.urlsOf(db,env.HEROES.map(h=> listOf(env,db,h.k)),null);}catch(e){return[];}}

function deal(pick,env){
env=env||root;
env.DawnCards.setCDN(env.CDN);
const db=openDb(env);
const heroes=Object.fromEntries(env.HEROES.map(h=>[h.k,h]));
const decks=Object.fromEntries(env.HEROES.filter(h=> env.DECKS[h.k]).map(h=>[h.k,env.DawnGame.parseDeck(env.DECKS[h.k])]));
const board=pick.board?env.DawnBuild.boardFor(heroes[pick.hero],decks[pick.hero],db,pick.board):null;

const own=k=> env.DawnBuild.defaultBoard(heroes[k],decks[k],db,pick.wear !==2);
const m=env.DawnBuild.buildMatch({
heroes:[pick.hero,pick.foe],
boards:[board||own(pick.hero),own(pick.foe)],
first:pick.first,seed:pick.seed
},{db,heroes,decks});
preloadArt(env,db,m.builds,m.heroKeys);

const state=env.DawnJudge.newMatch({builds:m.builds,names:m.names,heroKeys:m.heroKeys,first:m.first,seed:m.seed,
askPitch:pick.askPitch?[true,false]:null});

const card=[pick.hero,pick.foe].map(k=> heroCardOf(env,db,heroes,decks,k));
const art=card.map(r=> r&&r.img?r.img:null);
return{state,names:m.names,heroKeys:m.heroKeys,art,card,board};
}



const LOADOUT_KEY=k=> "loadout." + k;


const MATCH_KEY=(k,foe,first)=> "board." + k + "." + foe + "." +(first===1?"2nd":"1st");
const okBoard=b=> b&&typeof b==="object"&&Array.isArray(b.gearIdx)?b:null;
function savedBoard(env,k,foe,first){
const st=pageStore(env);
const m=foe !=null&&(first===0||first===1)?okBoard(st.get(MATCH_KEY(k,foe,first),null)):null;
return m||okBoard(st.get(LOADOUT_KEY(k),null));
}


const GUIDE_KEY=(k,foe)=> "guide." + k + "." + foe;
const GUIDE_MAX=600;
function guideNote(env,k,foe){const v=pageStore(env).get(GUIDE_KEY(k,foe),"");return typeof v==="string"?v:"";}
function setGuide(env,k,foe,text){pageStore(env).set(GUIDE_KEY(k,foe),String(text||"").slice(0,GUIDE_MAX));}







const WAIT_MS=5000;
function makeBrain(env,pick,getState){
const W=env.Worker;
if(!pick.search||typeof W !=="function")return null;
let w=null;
try{w=new W(env.DawnUILazy?env.DawnUILazy.worker(env):"ui/worker/ai.js");}catch(e){return null;}
let broken=false,id=0,flight=null,queued=null,cur=null;
const waiters=new Set();
const fail=()=>{broken=true;flight=queued=cur=null;try{w.terminate();}catch(e){}[...waiters].forEach(x=> x.go());};
const post=j=>{flight=j;w.postMessage({t:"act",id:j.id,state:j.state,seat:j.seat,search:true});};
w.onmessage=ev=>{
const m=ev.data||{};
if(m.t==="ready")return;
if(m.t==="error"&&m.id==null){fail();return;}
if(!flight||m.id !==flight.id)return;
const j=flight;flight=null;
if(m.t==="act"){j.done=true;j.action=m.action;}else j.failed=true;
if(queued){const q=queued;queued=null;try{post(q);}catch(e){fail();}}
[...waiters].forEach(x=>{if(x.j===j)x.go();});
};
w.onerror=fail;w.onmessageerror=fail;
try{w.postMessage({t:"init",cdn:env.CDN});}catch(e){fail();return null;}
return{

request(st,seat){
if(broken||!st||st.over)return;
if(cur&&cur.state===st&&cur.seat===seat)return;
const j=cur={id:++id,state:st,seat,done:false,failed:false,action:null};
try{if(flight)queued=j;else post(j);}catch(e){fail();}
},

policy(st,seat,think){
if(cur&&cur.state===st&&cur.seat===seat&&cur.done)return cur.action;
return think(st,seat);
},
later(fn,ms){
const h={t:null,x:null};
h.t=setTimeout(()=>{
h.t=null;
const st=getState(),j=cur;
if(broken||!j||j.state !==st||j.done||j.failed){fn();return;}
const x=h.x={j,to:null,go:()=>{if(h.x===x){h.x=null;clearTimeout(x.to);waiters.delete(x);fn();}}};
x.to=setTimeout(x.go,WAIT_MS);waiters.add(x);
},ms);
return h;
},
cancel(h){if(!h)return;clearTimeout(h.t);if(h.x){clearTimeout(h.x.to);waiters.delete(h.x);h.x=null;}},
dispose(){broken=true;waiters.forEach(x=> clearTimeout(x.to));waiters.clear();try{w.terminate();}catch(e){}}
};
}




let half=null;
function openNetworked(o,env){
env=env||root;
const T=env.DawnUINetTable||root.DawnUINetTable||(netHalf&&netHalf());
if(!T)throw Object.assign(new Error("this page cannot open a networked table"),{why:"unavailable"});
if(!half||half.of !==T)half={of:T,open:T.make({root,openDb,heroCardOf,preloadArt,savedBoard,watched})};
return half.open(o,env);
}


function modes(env){
env=env||root;
const has=n=> !!env[n];

const net=(has("DawnLobby")&&has("DawnNet"))||!!(env.DawnUILazy&&env.DawnUILazy.can("net",env));
return{
local:has("DawnLocal")&&has("DawnSparring"),

server:has("DawnServerTable")&&net&&!!env.SERVER_TABLE&&
env.DawnServerTable.doorOpen(env.DawnServerTable.doorChoice(pageStore(env),env.location&&env.location.search),env.SERVER_TABLE.on),
room:(has("DawnRoom")||!!(env.DawnUILazy&&env.DawnUILazy.can("net",env)))&&net
};
}


const entryOf=(s,a,t)=>({s,a,...(t&&t.n?{n:t.n}:{}),...(t&&t.d?{d:1}:{})});


function openLocal(opts,env){
env=env||root;
const q0=opts&&opts.query?opts.query:parseQuery(env.location&&env.location.search);

const res=opts&&opts.resume&&opts.resume.hero?opts.resume:null;
const pick=choose(res?{...q0,hero:res.hero,foe:res.foe,seed:String(res.seed),first:res.first===1?"1":"0"}:q0,env.HEROES,readLast());


const apart=!!(res&&opts.apart),past=[];
if(res&&(pick.hero !==res.hero||pick.foe !==res.foe))throw new Error("the saved game's heroes are not on this page");
if(res)pick.askPitch=res.askPitch===true;
else if(opts&&(opts.first===0||opts.first===1))pick.first=opts.first;


pick.board=res?res.board||null:q0.loadout==="default"?null:savedBoard(env,pick.hero,pick.foe,pick.first);
pick.wear=res?res.wear:2;
const dealt=deal(pick,env);
if(!apart)writeLast({hero:pick.hero,foe:pick.foe});
const subs=new Set(),steps=new Set(),evs=new Set(),events=[];

const actions=[];


let timer=null,busy=null,held=null,local=null;
const time=clock=>{timer=env.DawnUIRope.keeper({env,seat:0,state:dealt.state,clock,resumed:!!res,held:()=> !!(held&&held()),busy:()=> !!(busy&&busy()),
fault:why=>{const e={t:"clock-fault",reason:String(why)};events.push(e);evs.forEach(fn=> fn(e));}});};
if(res&&res.clock&&!apart&&env.DawnUIRope)time(res.clock);
if(res){
let g=dealt.state;
for(let i=0;i < res.actions.length;i++){
const x=res.actions[i],out=timer?timer.replay(g,x):env.DawnJudge.reduce(g,x.a,x.s);
if(out.error)throw new Error("the saved game could not be replayed (move " +(i + 1)+ ": " + out.error + ")");
past.push({seat:x.s,action:x.a,prev:g,next:out.state});
g=out.state;actions.push(entryOf(x.s,x.a,x));
}
if(g.over&&!(apart&&opts.ended))throw new Error("the saved game is already over");
dealt.state=g;
}
const think=(st,i)=> env.DawnSparring.act(st,i,{search:pick.search});
const seat=0;

const brain=pick.pace !==0?makeBrain(env,pick,()=> local&&local.state()):null;





const timers=brain?{later:(fn,ms)=> brain.later(fn,ms),cancel:h=> brain.cancel(h)}:{later:(fn,ms)=> setTimeout(fn,ms),cancel:h=> clearTimeout(h)};
const gated=pick.pace < 0?{
later(fn,ms){
const h={in:null,w:null,dead:false};
h.in=timers.later(()=>{
h.in=null;let t0=Date.now();
const check=()=>{h.w=null;if(h.dead)return;if(held&&held()){t0=Date.now();h.w=setTimeout(check,BUSY_POLL);return;}if(busy&&Date.now()- t0 < BUSY_CAP&&busy()){h.w=setTimeout(check,BUSY_POLL);return;}fn();};
check();
},ms);
return h;
},
cancel(h){if(!h)return;h.dead=true;if(h.in !=null)timers.cancel(h.in);if(h.w !=null)clearTimeout(h.w);}
}:brain?timers:null;
local=env.DawnLocal.createLocal({
seat,
state:dealt.state,
reduce:(g,a,who)=> timer?timer.reduce(g,a,who):env.DawnJudge.reduce(g,a,who),
legal:env.DawnJudge.legal,
policy:brain?(st,i)=> brain.policy(st,i,think):think,
...(gated?{later:gated.later,cancel:gated.cancel}:{}),
...(pick.pace < 0?{pace:(prev,a)=> paceNow(env)(prev,a)}:pick.pace > 0?{pace:pick.pace}:{}),
onStep:e=>{actions.push(entryOf(e.seat,e.action,timer&&timer.wrote()));if(brain)brain.request(e.next,1 - seat);steps.forEach(fn=> fn(e));},
onEvent:e=>{events.push(e);evs.forEach(fn=> fn(e));},
onState:st=> subs.forEach(fn=> fn(st))
});
const surface={
seat,pick,
names:dealt.names,heroKeys:dealt.heroKeys,
state:()=> local.state(),
view:()=> env.DawnView.view(local.state(),seat),
legal:a=> env.DawnJudge.legal(local.state(),a,seat),
holder:()=> env.DawnJudge.waitingOn(local.state()),
submit:a=> timer?timer.submit(a):local.submit(a),

timed:apart?null:clock=>{if(!timer&&!actions.length&&env.DawnUIRope)time(clock);return surface.timer=timer;},timer,
subscribe:fn=>{subs.add(fn);return()=> subs.delete(fn);},
onStep:fn=>{steps.add(fn);return()=> steps.delete(fn);},

suggest:()=> env.DawnSparring.act(local.state(),seat,{search:true}),

events:()=> events.slice(),

replay:()=>({hero:pick.hero,foe:pick.foe,seed:pick.seed,first:pick.first,askPitch:!!pick.askPitch,board:dealt.board||null,...(pick.wear===2?{wear:2}:null),...(timer?{clock:{...timer.opts}}:res&&res.clock?{clock:res.clock}:{}),actions:actions.map(x=> entryOf(x.s,x.a,x))}),
onEvent:fn=>{evs.add(fn);return()=> evs.delete(fn);},

resumed:!!res,

past:()=> past.splice(0),
save:apart?null:ctx=>{const g=local.state();if(!g||g.over)return clearSave(env);return writeSave(env,{v:SAVE_V,at:Date.now(),ver:env.APP_VER||null,ctx:ctx||null,rec:surface.replay()});},
heroArt:i=> dealt.art[i],
heroCard:i=> dealt.card[i]||null,

rematch(o2){
o2=o2||{};
const seed=o2.seed !=null?String(o2.seed):String(Math.floor(Math.random()* 1e9));
const call=coinCall(seed,env,o2.choice||"first");
const base=opts&&opts.query?opts.query:parseQuery(env.location&&env.location.search);
const first=o2.first===0||o2.first===1?o2.first:call.first;
surface.dispose();
const next=openLocal({query:{...base,hero:pick.hero,foe:pick.foe,seed,...(q0.loadout?{loadout:q0.loadout}:{})},first},env);
next.seating=call;
return next;
},

holdWhile:fn=>{busy=typeof fn==="function"?fn:null;},
waitWhile:fn=>{held=typeof fn==="function"?fn:null;},
start:()=>{if(brain)brain.request(local.state(),1 - seat);if(timer)timer.start(local);local.start();},
dispose:()=>{if(timer)timer.stop();if(brain)brain.dispose();local.dispose();},
local
};
watched(surface,env);
return surface;
}

return{warmMatch,allArt,listOf,openLocal,openNetworked,SAVE_KEY,readSave,writeSave,clearSave,readLast,writeLast,modes,coinCall,pageStore,makeBrain,choose,parseQuery,deal,aiPace,paceNow,LAST_KEY,LOADOUT_KEY,MATCH_KEY,savedBoard,GUIDE_KEY,GUIDE_MAX,guideNote,setGuide,preloadArt};
});
