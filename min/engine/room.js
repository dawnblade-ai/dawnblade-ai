


















































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnRoom=factory();
})(typeof self!=="undefined"?self:this,function(){




const ROOM_V="v1";
const NS="dawnblade-" + ROOM_V + "-";

const LIB_URL="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";





const ALPHABET="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_LEN=4;

const RECLAIM_MS=500,RELAY_LOST=["network","server-error","socket-error","socket-closed","disconnected","unavailable-id"];

function makeCode(rnd){
const r=rnd||(()=> Math.random());
let out="";
for(let i=0;i < CODE_LEN;i++)out +=ALPHABET[Math.floor(r()* ALPHABET.length)% ALPHABET.length];
return out;
}





function normalize(code){
return String(code==null?"":code).toUpperCase()
.split("").filter(c=> ALPHABET.indexOf(c)>=0).join("").slice(0,CODE_LEN);
}
const isValid=code=> normalize(code).length===CODE_LEN;
const peerIdFor=code=> NS + normalize(code);


const leanIdFor=code=> NS + "rk-" + String(code==null?"":code).toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12);





let libPromise=null;
function loadLib(o){
o=o||{};
const url=o.url||LIB_URL;
const doc=o.document||(typeof document !=="undefined"?document:null);
if(o.Peer)return Promise.resolve(o.Peer);
if(typeof window !=="undefined"&&window.Peer)return Promise.resolve(window.Peer);
if(!doc)return Promise.reject(new Error("ROOM-NO-DOM: no document to load the transport into"));
if(libPromise)return libPromise;
libPromise=new Promise((resolve,reject)=>{
const el=doc.createElement("script");
el.src=url;el.async=true;
el.onload=()=> window.Peer
?resolve(window.Peer)
:reject(new Error("ROOM-LIB: the transport loaded but exposed no Peer"));


el.onerror=()=>{libPromise=null;reject(new Error("ROOM-LIB: could not load the transport — check the connection"));};
doc.head.appendChild(el);
});
return libPromise;
}



























const BEAT_MS=4000,QUIET_MS=13000,WAKE_MS=3000,DIAL_MS=1000,DIAL_CAP=4000,HELLO_MS=8000,FIRST_MS=8000,PIPE_MS=20000;












function open(o){
o=o||{};


const code=o.id?String(o.code==null?"":o.code):normalize(o.code);
const pid=o.id?String(o.id):peerIdFor(code);
const host=!!o.host;
const onStatus=o.onStatus||(()=>{});
const onClose=o.onClose||(()=>{});

if(!o.id&&!isValid(code))return Promise.reject(new Error("ROOM-CODE: a table code is " + CODE_LEN + " characters"));

const T={beat:BEAT_MS,quiet:QUIET_MS,wake:WAKE_MS,dial:DIAL_MS,cap:DIAL_CAP,hello:HELLO_MS,first:FIRST_MS,pipe:PIPE_MS,...(o.tune||{})};
let keep=o.keep||null,Lib=null,beatT=null,dialT=null,helloT=null,heard=0,asked=0,beats=false,gap=T.dial,calling=null;
const peerOpts=o.token||o.peerOpts?{...(o.peerOpts||{}),...(o.token?{token:o.token}:{})}:undefined;
let peer=null,conn=null,stillT=null,status="loading",closed=false,claimed=false,again=null,wait=RECLAIM_MS;
const set=(s,detail)=>{status=s;onStatus(s,detail);};

const pipeFor=secret=> o.pipe&&secret?o.pipe(secret):null,shared=k=>[k.mine,k.theirs].sort().join("|");
let P2=pipeFor(keep?shared(keep):o.key),doors=[],viaPipe=false,ways=0,greet=null,watch=null,leaving=null;
const shutDoors=but=>{doors=doors.filter(d=>{if(but&&d===but)return true;d.destroy();return false;});};
const left=()=>{const p=leaving;leaving=null;if(p)p.destroy();};

const openDoor=()=>{
if(closed||!host||!P2||doors.some(d=> d.key===P2))return null;
const d=new P2(pid);d.key=P2;doors.push(d);
d.on("connection",c=>{if(keep)caller(c);else if(greet)greet(c);else c.close();});d.on("error",()=>{});if(watch)watch(d);return d;
};





const outlives=t=> !!keep||claimed&&RELAY_LOST.indexOf(t)>=0&&((host&&peer&&typeof peer.reconnect==="function")||!!(conn&&conn.open));
const reclaim=()=>{
if(closed||!host||!claimed||!peer||typeof peer.reconnect !=="function")return;
clearTimeout(again);
again=setTimeout(()=>{if(closed)return;if(keep&&peer.destroyed)return claim();
try{peer.reconnect();}catch(_){}},wait);
wait=Math.min(wait * 2,8000);
};








let sink=o.onMessage||null;
let backlog=[];
const deliver=m=>{if(sink)sink(m);else backlog.push(m);};

const hear=(c,d)=>{if(c !==conn)return;let m;try{m=typeof d==="string"?JSON.parse(d):d;}catch(_){return;}
if(m&&m.line)return lineWord(m.line);heard=Date.now();asked=0;deliver(m);};
const attach=c=>{
conn=c;viaPipe=!!c.pipe;listenIn();
if(host&&(keep||!o.waits))shutDoors(c.pipe?c.peer:null);
c.on("data",d=> hear(c,d));
c.on("close",()=>{if(closed||c !==conn)return;
if(leaving){conn=null;return;}
if(keep)return lost();if(host&&o.waits)return standBy();set("closed","the other phone left the table");onClose();});
c.on("error",e=>{if(c !==conn)return;if(keep)return lost();if(host&&o.waits)return standBy();set("error",String((e&&e.message)||e));});
};



function standBy(){const c=conn;conn=null;drop(c);shutDoors();backlog=[];openDoor();set("waiting",code);}


function listenIn(){
clearInterval(stillT);stillT=null;if(!o.still||keep)return;
let at=heard=Date.now();
stillT=setInterval(()=>{
if(closed||keep||!conn){clearInterval(stillT);stillT=null;return;}
const now=Date.now(),slept=now - at > T.beat * 2;at=now;if(slept)heard=now;
if(conn.pipe||!conn.open)return;
if(now - heard > o.still){if(host&&o.waits)return standBy();const c=conn;conn=null;drop(c);set("closed","the other phone went quiet");return onClose();}
word("?");
},T.beat);if(stillT.unref)stillT.unref();
}


const drop=c=>{if(c)try{c.close();}catch(_){}};
const goodbye=()=>{if(conn&&conn.leave)conn.leave();else word("bye");};

const full=c=>{try{c.send({line:"full"});}catch(_){}setTimeout(()=> drop(c),300);};
const word=w=>{if(conn&&conn.open)try{conn.send({line:w});}catch(_){}};
function lineWord(w){
if(w==="bye"){if(keep)lost();else if(host&&o.waits&&conn)standBy();return;}
if(w==="full"){if(host||keep||!conn)return;const c=conn;conn=null;drop(c);return set("full",code);}
heard=Date.now();asked=0;
if(w==="?"){beats=true;word("!");}else if(w==="!")beats=true;
}

function lost(){
const c=conn;conn=null;beats=false;asked=0;drop(c);shutDoors();left();
if(closed)return;
if(status !=="reconnecting")set("reconnecting");
if(host)hostUp();else redial(0);
}

function adopt(c){
if(closed)return drop(c);
const was=conn;attach(c);if(was&&was !==c)drop(was);left();
clearTimeout(dialT);clearTimeout(helloT);dialT=helloT=null;calling=null;gap=T.dial;ways=0;wait=RECLAIM_MS;heard=Date.now();asked=0;beats=true;
if(host&&c.pipe)openDoor();
set("connected");
}
function beat(){
if(closed)return;
const now=Date.now();if(now - beat.at > T.beat * 2)return wake();
beat.at=now;
if(!(conn&&conn.open)){if(status==="connected")lost();return;}
if(asked?now - asked > T.wake:!conn.pipe&&beats&&now - heard > T.quiet)return lost();
if(!conn.pipe)word("?");
}
function wake(){

if(!closed&&!keep&&host&&P2&&!(conn&&conn.open)&&!doors.some(d=> d.busy())){shutDoors();openDoor();}
if(closed||!keep)return;
const long=Date.now()- beat.at > T.quiet;
beat.at=Date.now();gap=T.dial;
if(conn&&conn.open){if(!asked){asked=beats?Date.now():0;word("?");if(asked)setTimeout(()=>{if(asked&&Date.now()- asked >=T.wake&&!closed)lost();},T.wake + 20);}return;}
if(status==="connected")return lost();

if(host){if(long)shutDoors();wait=RECLAIM_MS;if(long&&peer&&!peer.destroyed&&!peer.disconnected&&peer.disconnect)try{peer.disconnect();}catch(_){}hostUp();}else if(!calling)redial(0);
}

function redial(ms,move){
if(closed||host)return;
clearTimeout(dialT);dialT=setTimeout(()=>{
if(closed||(conn&&conn.open&&!move))return;
if(move)leaving=peer;else try{if(peer)peer.destroy();}catch(_){}
const two=!!P2&&(viaPipe||!Lib),p=peer=two?new P2():new Lib(undefined,o.peerOpts||undefined);let done=false;
calling=p;
const fail=()=>{if(done||closed)return;done=true;if(p !==peer)return;clearTimeout(helloT);calling=null;
if(move){p.destroy();if(!(conn&&conn.open))return lost();peer=leaving;leaving=null;return;}
if(P2&&Lib){viaPipe=!two;if(++ways % 2)return redial(0);}
const w=gap;gap=Math.min(gap * 2,T.cap);redial(w);};
clearTimeout(helloT);helloT=setTimeout(fail,two?T.pipe:T.hello);
p.on("error",fail);
p.on("open",()=>{
if(done||closed||p !==peer)return;
const c=p.connect(pid,{reliable:true,serialization:"json"});if(!c)return fail();
prove(c,()=>{if(done||p !==peer)return drop(c);done=true;adopt(c);},fail);
});
},ms);
}

function prove(c,yes,no){
let told=false;const end=f=>{if(!told){told=true;f();}};
if(!host){const say=()=>{try{c.send({line:keep.mine});}catch(_){}};if(c.open)say();else c.on("open",say);}
c.on("data",d=>{if(told)return;let m;try{m=typeof d==="string"?JSON.parse(d):d;}catch(_){m=null;}
if(!m||!m.line||m.line !==keep.theirs)return end(()=>{if(host&&m&&!m.line)full(c);else drop(c);no();});
if(host)try{c.send({line:keep.mine});}catch(_){}
end(yes);});
c.on("close",()=> end(no));c.on("error",()=> end(no));
}

function hostUp(){
if(closed||!host)return;
openDoor();if(!Lib)return;
if(peer&&!peer.destroyed){if(peer.disconnected)reclaim();return;}
clearTimeout(again);again=setTimeout(()=>{if(!closed)claim();},peer?wait:0);
}
function claim(){
const p=peer=new Lib(pid,peerOpts);claimed=true;
p.on("disconnected",()=>{if(p===peer)reclaim();});
p.on("error",()=>{});
p.on("open",()=>{if(p===peer)wait=RECLAIM_MS;});
p.on("connection",caller);
}
function caller(c){
const late=setTimeout(()=>{if(c !==conn)drop(c);},T.hello);
prove(c,()=>{clearTimeout(late);adopt(c);},()=> clearTimeout(late));
}
function hold(k){
if(closed)return;
if(host&&o.waits)shutDoors(conn&&conn.pipe?conn.peer:null);
keep=k;P2=pipeFor(shared(k));if(host&&!(conn&&!conn.pipe))openDoor();
if(!host&&P2&&conn&&conn.open&&conn.pipe)redial(0,true);
beat.at=Date.now();clearInterval(beatT);beatT=setInterval(beat,T.beat);if(beatT.unref)beatT.unref();
if(status==="closed"||status==="error")lost();else{heard=beat.at;word("?");}
}

set("loading");

return loadLib(o).catch(e=>{if(P2)return null;throw e;}).then(Peer=> new Promise((resolve,reject)=>{
Lib=Peer;
if(!keep)set("connecting");


if(!keep&&Lib&&(host||!P2))peer=host?new Peer(pid,peerOpts):new Peer(undefined,o.peerOpts||undefined);

const handle={
code,



listen(fn){
sink=fn||null;
if(sink&&backlog.length){const q=backlog;backlog=[];q.forEach(m=> sink(m));}
},
send:m=>{if(conn&&conn.open)conn.send(m);},





first(ms){
return new Promise(res=>{
if(backlog.length)return res(backlog[0]);
const prev=sink;let done=false;
sink=m=>{backlog.push(m);if(!done){done=true;sink=prev;res(m);}};
setTimeout(()=>{if(!done){done=true;sink=prev;res(null);}},ms||2500);
});
},
close(){
if(keep&&!closed)goodbye();
closed=true;clearInterval(stillT);shutDoors();left();clearTimeout(again);clearTimeout(dialT);clearTimeout(helloT);clearInterval(beatT);
try{if(conn)conn.close();}catch(_){}
try{if(peer)peer.destroy();}catch(_){}
set("closed","you left the table");
},
hold,wake,bye:()=>{if(keep||!host)goodbye();},
via:()=> conn&&conn.open?(conn.pipe?"pipe":"direct"):null,
status:()=> status,
peer:()=> peer
};


if(o.onHandle){try{o.onHandle(handle);}catch(_){}}


if(keep){set("reconnecting");hold(keep);if(host)hostUp();else redial(0);return resolve(handle);}

const refuse=e=>{
const t=(e&&e.type)||"";




const msg=
t==="unavailable-id"?"That table is already taken — try another code."
:t==="peer-unavailable"?"Nobody is sitting at table " + code + " yet."
:t==="browser-incompatible"?"This browser cannot open a table (no WebRTC)."
:t==="network"||t==="server-error"?"Cannot reach the matchmaking relay — check the connection."
:String((e&&e.message)||e||"Could not reach the other phone.");
set("error",msg);
reject(Object.assign(new Error(msg),{type:t,handle}));
};
const seated=c=>{attach(c);set("connected");resolve(handle);};


const greeter=c=>{const said=[];let mine=false;
const sit=()=>{mine=true;const was=conn;if(was){conn=null;drop(was);set("waiting",code);}seated(c);said.splice(0).forEach(d=> hear(c,d));};
c.on("data",d=>{if(mine)return;said.push(d);if(said.length > 1)return;if(closed||keep)return drop(c);
if(!(conn&&conn.open))return sit();if(!o.waits)return drop(c);
const at=Date.now(),of=conn;word("?");setTimeout(()=>{if(closed||keep||(conn===of&&conn.open&&heard >=at)||(conn&&conn !==of&&conn.open))return closed?drop(c):full(c);sit();},T.wake);});};

if(P2&&!host){

const said=[],turns=[Lib&&[Lib,T.first],[P2,T.pipe],Lib&&[Lib,T.pipe]].filter(Boolean);
const next=e=>{
if(e)said.push(e);if(closed)return;
const nobody=said.filter(x=> x.type==="peer-unavailable");
if(!turns.length||nobody.length > 1)return refuse(nobody[0]||said[0]);
const[L,ms]=turns.shift(),p=peer=L===P2?new L():new L(undefined,o.peerOpts||undefined);
let done=false;const fail=x=>{if(done)return;done=true;clearTimeout(t);try{p.destroy();}catch(_){}next(x&&x.type?x:{type:"timeout",message:"Could not reach the other phone."});};
const t=setTimeout(fail,ms);
p.on("error",fail);
p.on("open",()=>{
if(done||closed)return;
const c=p.connect(pid,{reliable:true,serialization:"json"});if(!c)return fail();
c.on("open",()=>{if(done||closed)return drop(c);done=true;clearTimeout(t);seated(c);});
c.on("error",fail);c.on("close",fail);
});
};
set("dialling",code);return next();
}
if(P2){

greet=greeter;
let bad=Lib?null:{type:"network"},shut=false;const both=()=>{if(bad&&shut&&!conn&&!closed)refuse(bad);};
watch=d=>{d.on("open",()=>{shut=false;if(!closed&&!conn&&status !=="waiting")set("waiting",code);});d.on("error",()=>{shut=true;both();});};
openDoor();
if(!Lib)return;

const first=peer;peer.on("disconnected",()=>{if(peer===first)reclaim();});
peer.on("error",e=>{if(peer !==first||outlives((e&&e.type)||"")||conn)return;if(e&&e.type==="unavailable-id"){shutDoors();return refuse(e);}bad=e||{};both();});
peer.on("open",()=>{const back=claimed;claimed=true;wait=RECLAIM_MS;if(!conn&&!(back&&status==="waiting"))set("waiting",code);if(!back)peer.on("connection",c=> keep?caller(c):greet(c));});
return;
}

const first=peer;
peer.on("disconnected",()=>{if(peer===first)reclaim();});
peer.on("error",e=>{if(peer !==first||outlives((e&&e.type)||""))return;refuse(e);});

peer.on("open",()=>{
const back=claimed;claimed=true;wait=RECLAIM_MS;
if(back){if(!(conn&&conn.open))set("waiting",code);return;}
if(host){
set("waiting",code);
peer.on("connection",c=>{
if(keep)return caller(c);if(o.waits)return greeter(c);



if(conn&&conn.open){try{c.close();}catch(_){}return;}
attach(c);
c.on("open",()=>{set("connected");resolve(handle);});
});
}else{
set("dialling",code);



const c=peer.connect(pid,{reliable:true,serialization:"json"});
if(!c){const m="Could not open a channel to table " + code + ".";set("error",m);return reject(new Error(m));}
attach(c);
c.on("open",()=>{set("connected");resolve(handle);});
}
});
}));
}









function openJudge(o){
o=o||{};
const code=normalize(o.code);
const onStatus=o.onStatus||(()=>{});
const onConnection=o.onConnection||(()=>{});
if(!isValid(code))return Promise.reject(new Error("ROOM-CODE: a table code is " + CODE_LEN + " characters"));
let peer=null,status="loading",closed=false;
const chans=new Set();
const set=(st,detail)=>{status=st;onStatus(st,detail);};
set("loading");
return loadLib(o).then(Peer=> new Promise((resolve,reject)=>{
set("connecting");
peer=new Peer(peerIdFor(code),o.peerOpts||undefined);
const handle={
code,
close(){
closed=true;
for(const c of chans)try{c.close();}catch(_){}
try{if(peer)peer.destroy();}catch(_){}
set("closed","you closed the table");
},
status:()=> status,
channels:()=> chans.size,
peer:()=> peer
};
peer.on("error",e=>{
const t=(e&&e.type)||"";
const msg=t==="unavailable-id"?"That table is already taken — try another code."
:t==="browser-incompatible"?"This browser cannot open a table (no WebRTC)."
:t==="network"||t==="server-error"?"Cannot reach the matchmaking relay — check the connection."
:String((e&&e.message)||e);
set("error",msg);
reject(Object.assign(new Error(msg),{type:t,handle}));
});
peer.on("open",()=>{
set("waiting",code);
peer.on("connection",c=>{
let sink=null,backlog=[],onClose=null,gone=false;
const chan={
send:m=>{if(c.open)c.send(m);},
listen(fn){sink=fn||null;if(sink&&backlog.length){const q=backlog;backlog=[];q.forEach(m=> sink(m));}},
onClose(fn){onClose=fn;if(gone&&fn)fn();},
close(){try{c.close();}catch(_){}}
};
const bye=()=>{if(gone)return;gone=true;chans.delete(chan);if(onClose)onClose();};
c.on("data",d=>{try{const m=typeof d==="string"?JSON.parse(d):d;if(sink)sink(m);else backlog.push(m);}catch(_){}});
c.on("close",bye);
c.on("error",bye);
c.on("open",()=>{if(closed)return;chans.add(chan);set("connected",chans.size);onConnection(chan);});
});
resolve(handle);
});
}));
}



function _resetLib(){libPromise=null;}

return{ROOM_V,NS,LIB_URL,ALPHABET,CODE_LEN,
makeCode,normalize,isValid,peerIdFor,leanIdFor,loadLib,open,openJudge,_resetLib};
});
