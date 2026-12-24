












































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./lobby.js"),require("./net.js"),require("./sha256.js"));
else root.DawnHub=factory(root.DawnLobby,root.DawnNet,root.DawnSHA);
})(typeof self!=="undefined"?self:this,function(L,N,SHA){




const CH={LOBBY:"lobby",NET:"net",JUDGE:"judge"};



function createHub(o){
o=o||{};
if(typeof o.deal !=="function")throw new Error("hub: a deal(spec) is required");
const onChange=o.onChange||(()=>{});
const onEvent=o.onEvent||(()=>{});
const conns=[null,null];


const keys=(o.resume&&o.resume.keys)?o.resume.keys.slice():[null,null];
const loose=new Set();
let lob=L.newLobby({code:o.code||null,judge:true});
const lobLog=[];
let seedH=null,spec=null,sess=null,revealed=false;
const netQ=[];
const evt=(t,d)=> onEvent({t,...(d||{})});
const changed=()=> onChange(info());

const sendSeat=(seat,f)=>{const c=conns[seat];if(c)try{c.send(f);}catch(_){}};


function sayLobby(m){
const r=L.reduce(lob,m);
if(r.error&&!r.error.dup)evt("lobby-refused",{seat:m.seat,reason:r.error.why});
if(r.error)return;
lob=r.state;lobLog.push(m);
for(const s of[0,1])sendSeat(s,{ch:CH.LOBBY,m});
maybeDeal();
}

function startSession(state,catalog,restore){
sess=N.createJudgeSession({
state,catalog,restore:restore||null,
reduce:o.reduce,legal:o.legal,check:o.check||null,build:o.build||null,
seatView:o.seatView,
send:(seat,m)=> sendSeat(seat,{ch:CH.NET,m}),
onState:()=>{if(sess&&sess.over()&&!revealed){revealed=true;sess.reveal({seedH});evt("revealed",{});}changed();},
onEvent:e=>{evt("net",e);changed();}
});
const q=netQ.splice(0);
for(const[seat,m]of q)sess.receive(seat,m);
}

function maybeDeal(){
if(sess||L.stepOf(lob)!=="ready")return;
spec=L.matchSpec(lob,seedH);
if(!spec){evt("fault",{reason:"the judge's seed did not open its own commitment"});return;}
let d;
try{d=o.deal(spec);}catch(e){evt("fault",{reason:"could not deal the match: " +(e.message||e)});return;}
startSession(d.state,d.catalog);
evt("dealt",{});
changed();
}


function bind(c,seat){
loose.delete(c);
for(const s of[0,1])if(conns[s]===c)conns[s]=null;
conns[seat]=c;
c.seat=seat;
const fresh=keys[seat]==null;
if(fresh)keys[seat]=SHA.nonce(o.rand);
c.fresh=fresh;
try{c.send({ch:CH.JUDGE,seat,judge:true,code:o.code||null,key:fresh?keys[seat]:undefined});}catch(_){}
for(const m of lobLog)try{c.send({ch:CH.LOBBY,m});}catch(_){}
evt("seated",{seat});
changed();
}

const unsat=()=>[0,1].filter(s=> !conns[s]&&keys[s]==null);

function connect(conn){
const c={send:f=> conn.send(f),close:()=>{try{conn.close&&conn.close();}catch(_){}},seat:null,live:true};
loose.add(c);
const f0=unsat();


if(!f0.length){try{c.send({ch:CH.JUDGE,full:true});}catch(_){}evt("full",{});}
else bind(c,f0[0]);
return{
receive(f){
if(!c.live||!f||typeof f !=="object")return;
if(f.ch===CH.JUDGE){


const want=f.claim;
if((want===0||want===1)&&c.seat !==want){
const no=why=>{try{c.send({ch:CH.JUDGE,refused:why});}catch(_){}evt("claim-refused",{seat:want,reason:why});};
if(keys[want]==null||f.key !==keys[want])return no("that seat's key does not match");
if(conns[want])return no("seat " + want + " is taken");

if(c.seat !=null&&conns[c.seat]===c){conns[c.seat]=null;if(c.fresh)keys[c.seat]=null;}
bind(c,want);
}
return;
}
if(c.seat==null)return;
if(f.ch===CH.LOBBY){
const m=f.m;


if(!m||m.seat !==c.seat){evt("forged",{seat:c.seat,claimed:m&&m.seat});return;}
const r=L.reduce(lob,m);
if(r.error){if(!r.error.dup)evt("lobby-refused",{seat:c.seat,reason:r.error.why});return;}
lob=r.state;lobLog.push(m);
sendSeat(1 - c.seat,{ch:CH.LOBBY,m});
maybeDeal();
changed();
return;
}
if(f.ch===CH.NET){
if(sess)sess.receive(c.seat,f.m);else netQ.push([c.seat,f.m]);
}
},

closed(){
if(!c.live)return;
c.live=false;loose.delete(c);
if(c.seat !=null&&conns[c.seat]===c){conns[c.seat]=null;evt("left",{seat:c.seat});}
changed();
},
seat:()=> c.seat
};
}

function info(){
return{step:L.stepOf(lob),lobby:lob,seats:[!!conns[0],!!conns[1]],dealt:!!sess,
seq:sess?sess.seq():0,over:sess?(sess.full().over||null):null,
fault:lob.fault||null};
}


if(o.resume&&!o.resume.spec){




seedH=o.resume.seedH;
for(const m of(o.resume.lobLog||[])){
const r=L.reduce(lob,m);
if(!r.error){lob=r.state;lobLog.push(m);}
}
}else if(o.resume){
seedH=o.resume.seedH;spec=o.resume.spec;

for(const m of(o.resume.lobLog||[])){
const r=L.reduce(lob,m);
if(!r.error){lob=r.state;lobLog.push(m);}
}
const d=o.deal({...spec,seed:SHA.seedOf(seedH,spec.seedG)});
startSession(d.state,d.catalog,o.resume.saved);
}else{
sayLobby(L.hello(L.JUDGE,o.build||null));
const sc=L.seedCommitMsg(o.rand,L.JUDGE);
seedH=sc.seedH;
sayLobby(sc.msg);
}

return{
connect,info,
lobby:()=> lob,
session:()=> sess,
spec:()=> spec,


persist:()=> sess&&spec?{judge:true,spec,seedH,keys:keys.slice(),saved:sess.persist()}:null,



persistTable(){
if(sess&&spec)return{judge:true,spec,seedH,keys:keys.slice(),saved:sess.persist(),lobLog:lobLog.slice()};
return{judge:true,spec:null,seedH,keys:keys.slice(),lobLog:lobLog.slice()};
},
tick(){if(sess)sess.tick();},


seedH:()=>(sess&&sess.over()?seedH:null)
};
}

return{CH,createHub};
});
