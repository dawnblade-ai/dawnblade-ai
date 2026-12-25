









































































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./wire.js"),require("./referee.js"));
else root.DawnNet=factory(root.DawnWire,root.DawnReferee);
})(typeof self!=="undefined"?self:this,function(W,R){

const PROTO=W.PROTO;



const MSG={
HELLO:"hello",
WELCOME:"welcome",
SNAPSHOT:"snapshot",
INTENT:"intent",
COMMIT:"commit",
NACK:"nack",
RESYNC:"resync",
CATCHUP:"catchup",
REVEAL:"reveal",
PART:"part",
PROPOSE:"propose",
NEED:"need",
ANSWER:"answer",
PING:"ping",
PONG:"pong"
};




const JOURNAL=20;






const CHUNK=12000;

function createSession(o){
o=o||{};
const seat=o.seat !=null?o.seat:0;
const host=!!o.host;
const reduce=o.reduce;
const legal=o.legal||(()=> null);
const catalog=o.catalog||null;
const send=o.send||(()=>{});
const onState=o.onState||(()=>{});
const onEvent=o.onEvent||(()=>{});




const build=o.build||null;




const sealer=typeof o.seal==="function"?o.seal:null;

if(typeof reduce !=="function")throw new Error("net: a reduce(state, action, seat) is required");
if(o.referee)return createRefereeSession(o);
if(o.lean)return createLeanSession(o);

let state=o.state||null;
let seq=0;
let status=host?"ready":"new";
let journal=[];
let inflight=null;
let queued=[];
let nextId=1;
let suspect=null;
const stats={sent:0,recv:0,commits:0,desyncs:0,resyncs:0,nacks:0,
snapshots:0,bytesOut:0,rtt:null};

const out=m=>{stats.sent++;stats.bytesOut +=JSON.stringify(m).length;send(m);};
const evt=(t,d)=> onEvent({t,seat,seq,...(d||{})});

const snapshotMsg=()=>{
const wire=W.encode(state,{catalog});
stats.snapshots++;
return{t:MSG.SNAPSHOT,seq,wire,size:W.sizeOf(wire)};
};




function apply(action,bySeat,source,atSeq){
const r=reduce(state,action,bySeat);
if(r.error)return r.error;
state=r.state;
seq=atSeq !=null?atSeq:seq + 1;
onState(state,{seq,action,seat:bySeat,source,hash:W.hash(state)});
return null;
}


function sequence(action,bySeat,id){
const why=legal(state,action,bySeat);
if(why){stats.nacks++;out({t:MSG.NACK,id,reason:why});evt("refused",{reason:why,action});return why;}
const err=apply(action,bySeat,bySeat===seat?"local":"remote");
if(err){stats.nacks++;out({t:MSG.NACK,id,reason:err});return err;}
const commit={t:MSG.COMMIT,seq,seat:bySeat,action,id,h:W.hash(state)};
journal.push(commit);
if(journal.length > JOURNAL)journal=journal.slice(-JOURNAL);
stats.commits++;
out(commit);
return null;
}





function submit(action){
if(status !=="ready")return "session is " + status;
const why=legal(state,action,seat);
if(why){evt("refused",{reason:why,action,local:true});return why;}
if(sealer)action=sealer(state,action,seat);
if(host)return sequence(action,seat,0);



if(inflight){queued.push(action);return null;}
inflight={id:nextId++,action};
out({t:MSG.INTENT,id:inflight.id,seat,action});
return null;
}

function pump(){
if(host||inflight||!queued.length||status !=="ready")return;
const a=queued.shift();
const why=legal(state,a,seat);
if(why){evt("refused",{reason:why,action:a,local:true});return pump();}
inflight={id:nextId++,action:sealer?sealer(state,a,seat):a};
out({t:MSG.INTENT,id:inflight.id,seat,action:inflight.action});
}








function requestResync(reason,force){
stats.resyncs++;
status="resyncing";
evt("resync-requested",{reason,have:seq,force:!!force});
out({t:MSG.RESYNC,have:seq,seat,force:!!force});
}

function adopt(wire,atSeq){
const before=suspect||state;
state=W.decode(wire,{catalog});
seq=atSeq;
status="ready";
inflight=null;



if(suspect){
const paths=W.diffPaths(suspect,state);
evt("desync-resolved",{paths});
suspect=null;
}
onState(state,{seq,action:null,seat:null,source:"snapshot",hash:W.hash(state)});
pump();
}

function receive(m){
if(!m||typeof m !=="object")return;
stats.recv++;
switch(m.t){

case MSG.HELLO:{
if(!host)return;
const why=vet(m);
if(why){status="refused";out({t:MSG.WELCOME,accepted:false,reason:why});evt("refused-peer",{reason:why});return;}
out({t:MSG.WELCOME,accepted:true,seat:1 - seat,proto:PROTO,wireV:W.WIRE_V,seq});
out(snapshotMsg());
evt("peer-joined",{});
return;
}

case MSG.WELCOME:{
if(!m.accepted){status="refused";evt("refused-by-host",{reason:m.reason});return;}
status="handshaking";
return;
}

case MSG.SNAPSHOT:{
try{adopt(m.wire,m.seq);evt("snapshot-applied",{size:m.size});}


catch(e){status="refused";evt("snapshot-failed",{reason:String(e.message||e)});}
return;
}

case MSG.INTENT:{
if(!host)return;
if(status !=="ready")return;
sequence(m.action,m.seat,m.id);
return;
}

case MSG.COMMIT:{
if(host)return;
if(m.id&&inflight&&inflight.id===m.id)inflight=null;



if(status==="resyncing")return;
if(m.seq <=seq)return;
if(m.seq !==seq + 1){
requestResync("sequence gap: at " + seq + ", received " + m.seq);
return;
}
const err=apply(m.action,m.seat,m.seat===seat?"local":"remote",m.seq);
if(err){



suspect=state;
requestResync("reducer disagreed: " + err,true);
return;
}
const mine=W.hash(state);
if(m.h&&m.h !==mine){
stats.desyncs++;
suspect=state;
evt("desync",{expected:m.h,local:mine,action:m.action});
requestResync("state hash mismatch at seq " + m.seq,true);
return;
}
stats.commits++;
pump();
return;
}

case MSG.NACK:{
stats.nacks++;
if(inflight&&inflight.id===m.id)inflight=null;
evt("nacked",{reason:m.reason});
pump();
return;
}

case MSG.RESYNC:{
if(!host)return;
const from=m.have|0;
const have=journal.length?journal[0].seq:seq + 1;







if(m.force){out(snapshotMsg());evt("snapshot-sent",{from,forced:true});return;}


if(from >=have - 1&&from < seq){
out({t:MSG.CATCHUP,from,commits:journal.filter(c=> c.seq > from)});
evt("catchup-sent",{from,count:seq - from});
}else if(from < seq){
out(snapshotMsg());
evt("snapshot-sent",{from});
}
return;
}

case MSG.CATCHUP:{
if(host)return;
for(const c of m.commits||[]){
if(c.seq <=seq)continue;
if(c.seq !==seq + 1){requestResync("catch-up gap");return;}
const err=apply(c.action,c.seat,"remote",c.seq);
if(err||(c.h&&W.hash(state)!==c.h)){
suspect=state;


stats.resyncs++;status="resyncing";
out({t:MSG.RESYNC,have:seq,seat,force:true});
evt("catchup-failed",{at:c.seq});
return;
}
}
status="ready";
evt("catchup-applied",{to:seq});
pump();
return;
}

case MSG.PING:out({t:MSG.PONG,t0:m.t0});return;
case MSG.PONG:if(m.t0 !=null)stats.rtt=now()- m.t0;return;
}
}



function vet(m){
if(m.proto !==PROTO)return "protocol mismatch: " + m.proto + " vs " + PROTO;
if(m.wireV !==W.WIRE_V)return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
if(build&&m.build&&m.build !==build)
return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
const mine=catalog?W.catalogHash(catalog):null;
if(mine&&m.catalog&&mine !==m.catalog)
return "card data mismatch — one client is on a stale DATA_VER cache";
if(m.seat===seat)return "seat " + seat + " is taken";
return null;
}

const now=()=>(typeof performance !=="undefined"&&performance.now)?performance.now():Date.now();

return{

join(){
if(host)return;
status="handshaking";
out({t:MSG.HELLO,proto:PROTO,wireV:W.WIRE_V,seat,build,
catalog:catalog?W.catalogHash(catalog):null});
},
submit,receive,



tick(){if(status==="ready")out({t:MSG.PING,t0:now()});},
resync(){requestResync("requested by the app");},

state:()=> state,
seq:()=> seq,
seat:()=> seat,
isHost:()=> host,
status:()=> status,
hash:()=>(state?W.hash(state):null),
snapshot:()=> W.encode(state,{catalog}),
stats:()=>({...stats}),


load(s){state=s;seq=0;journal=[];status=host?"ready":status;}
};
}



























function createLeanSession(o){
const seat=o.seat !=null?o.seat:0,host=!!o.host,reduce=o.reduce;
const legal=o.legal||(()=> null),catalog=o.catalog||null,build=o.build||null;
const send=o.send||(()=>{}),onState=o.onState||(()=>{}),onEvent=o.onEvent||(()=>{});
const sealer=typeof o.seal==="function"?o.seal:null;
const stamp=typeof o.stamp==="function"?o.stamp:(()=>[]);
const commonOf=typeof o.common==="function"?o.common:(st=> st);
const pack=o.pack||(a=> a),unpack=o.unpack||(a=> a);
const hashOf=st=> W.hash(commonOf(st));
let start=o.state||null;
let state=start,seq=0,status=host?"ready":"new";
let log=[];
let inflight=null,queued=[],nextId=1;
let proposal=null;
let held=[];
let parts=null,partId=0;
let behind=false;
const save=()=>{if(o.save)try{o.save();}catch(_){}};
const stats={sent:0,recv:0,commits:0,desyncs:0,resyncs:0,nacks:0,proposals:0,answered:0,bytesOut:0,rtt:null};
const out=m=>{const str=JSON.stringify(m);stats.sent++;stats.bytesOut +=str.length;
if(str.length <=CHUNK)return send(m);
const id=++partId,n=Math.ceil(str.length / CHUNK);
for(let i=0;i < n;i++)send({t:MSG.PART,id,i,n,s:str.slice(i * CHUNK,(i + 1)* CHUNK)});};
const evt=(t,d)=> onEvent({t,seat,seq,...(d||{})});
const now=()=>(typeof performance !=="undefined"&&performance.now)?performance.now():Date.now();
const withRv=(a,rv)=>{const b={...a};delete b.rv;return rv&&rv.length?{...b,rv}:b;};

const own=a=>{if(sealer)a=sealer(state,a,seat);const b={...a};delete b.rv;return withRv(b,stamp(state,b,seat));};

function apply(action,bySeat,source,atSeq){
const r=reduce(state,action,bySeat);
if(r.error)return r.error;
state=r.state;seq=atSeq !=null?atSeq:seq + 1;
onState(state,{seq,action,seat:bySeat,source,hash:hashOf(state)});
return null;
}



function sequence(action,bySeat,id){
const err=apply(action,bySeat,bySeat===seat?"local":"remote");
if(err){stats.nacks++;if(bySeat !==seat)out({t:MSG.NACK,id,reason:err});return err;}
const c={t:MSG.COMMIT,seq,seat:bySeat,action:pack(action),id,h:hashOf(state)};
log.push(c);stats.commits++;save();out(c);
return null;
}

function fromGuest(m){
const a=unpack(m.action),ra=Array.isArray(a.rv)?a.rv:[];
sequence(withRv(a,ra.concat(stamp(state,a,m.seat))),m.seat,m.id);
}
function drain(){while(!proposal&&held.length)fromGuest(held.shift());}

function submit(action){
if(status !=="ready")return "session is " + status;
const why=legal(state,action,seat);
if(why){evt("refused",{reason:why,action,local:true});return why;}
if(host){
if(proposal){queued.push(action);return null;}
proposal={id:nextId++,action:own(action)};stats.proposals++;save();
out({t:MSG.PROPOSE,id:proposal.id,seq:seq + 1,seat,action:pack(proposal.action)});
return null;
}
if(inflight){queued.push(action);return null;}
inflight={id:nextId++,action:own(action)};save();
out({t:MSG.INTENT,id:inflight.id,seat,action:pack(inflight.action)});
return null;
}
function pump(){
if((host?proposal:inflight)||!queued.length||status !=="ready")return;
const a=queued.shift();
const why=legal(state,a,seat);
if(why){evt("refused",{reason:why,action:a,local:true});return pump();}
submit(a);
}
function requestResync(reason,force){
stats.resyncs++;status="resyncing";
evt("resync-requested",{reason,have:seq,force:!!force});
out({t:MSG.RESYNC,have:force?0:seq,seat,force:!!force});
}

function take(c){
const err=apply(unpack(c.action),c.seat,c.seat===seat?"local":"remote",c.seq);
if(err)return "reducer disagreed: " + err;
if(c.h&&c.h !==hashOf(state)){stats.desyncs++;return "state hash mismatch at seq " + c.seq;}
log.push(c);stats.commits++;
if(c.seat===seat)nextId=Math.max(nextId,(c.id|0)+ 1);
save();
return null;
}

function bring(have,hh){
const at=have > 0&&have <=seq&&log[have - 1]&&log[have - 1].h===hh?have:0;
if(seq > 0||have > 0)out({t:MSG.CATCHUP,from:at,commits:log.slice(at)});
if(proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq + 1,seat,action:pack(proposal.action)});
}

const past=[];
function restore(k){
for(const c of k.log||[]){
const a=unpack(c.action),prev=state,r=reduce(state,a,c.seat);
if(r.error)throw new Error("move " + c.seq + ": " + r.error);
state=r.state;seq++;
if(c.seq !==seq)throw new Error("move " + c.seq + " is out of order");
if(c.h&&c.h !==hashOf(state))throw new Error("move " + c.seq + " no longer comes out the same");
log.push(c);past.push({seat:c.seat,action:a,prev,next:state});
}
nextId=Math.max(1,k.next|0);
const x=k.out&&k.out.action?{id:k.out.id,action:unpack(k.out.action)}:null;
if(host)proposal=x;else inflight=x;
behind=host;status=host?"waiting":"new";
}
if(o.restore)restore(o.restore);
function receive(m){
if(!m||typeof m !=="object")return;
stats.recv++;
switch(m.t){
case MSG.HELLO:{
if(!host)return;
const why=vet(m);
if(why){out({t:MSG.WELCOME,accepted:false,reason:why});evt("refused-peer",{reason:why});return;}
const have=m.have|0;parts=null;
if(status==="diverged")return;
if(behind){
behind=false;
if(have > seq){status="waiting";out({t:MSG.NEED,have:seq});evt("behind",{have:seq,theirs:have});return;}
}
status="ready";

out({t:MSG.WELCOME,accepted:true,seat:1 - seat,proto:PROTO,wireV:W.WIRE_V,seq,lean:true,h0:start?hashOf(start):null});
bring(have,m.hh);
evt("peer-joined",{});pump();
return;
}

case MSG.NEED:{
if(host)return;
out({t:MSG.CATCHUP,from:m.have|0,commits:log.slice(m.have|0)});
return;
}
case MSG.WELCOME:{
if(!m.accepted){status=m.parted?"diverged":"refused";evt(m.parted?"diverged":"refused-by-host",{reason:m.reason});return;}
if(!m.lean){status="refused";evt("refused-by-host",{reason:"the host is not playing the lean protocol"});return;}
if(m.h0&&start&&m.h0 !==hashOf(start)){status="diverged";evt("start-mismatch",{expected:m.h0,local:hashOf(start)});return;}
status=m.seq > 0||seq > 0?"resyncing":"ready";
evt("joined",{});if(status==="ready")again([]);
return;
}
case MSG.INTENT:{
if(!host||status !=="ready")return;
if(m.seat===seat){out({t:MSG.NACK,id:m.id,reason:"seat " + seat + " is the host's"});return;}

if(m.id&&(log.some(c=> c.seat===m.seat&&c.id===m.id)||held.some(x=> x.id===m.id)))return;
if(proposal){held.push(m);return;}
fromGuest(m);
return;
}
case MSG.PROPOSE:{
if(host||status !=="ready")return;
if(m.seq > seq + 1){requestResync("a proposal from seq " + m.seq + " while at " + seq);return;}
if(m.seq !==seq + 1)return;

const a=unpack(m.action);
stats.answered++;
out({t:MSG.ANSWER,id:m.id,rv:pack({rv:stamp(state,a,m.seat)}).rv||[]});
return;
}
case MSG.ANSWER:{
if(!host||!proposal||proposal.id !==m.id)return;
const p=proposal;proposal=null;
const ra=Array.isArray(p.action.rv)?p.action.rv:[];
const rb=Array.isArray(m.rv)?unpack({rv:m.rv}).rv||[]:[];
sequence(withRv(p.action,ra.concat(rb)),seat,p.id);
drain();pump();
return;
}
case MSG.COMMIT:{
if(host)return;
if(m.id&&inflight&&inflight.id===m.id&&m.seat===seat)inflight=null;
if(status !=="ready")return;
if(m.seq <=seq)return;
if(m.seq !==seq + 1){requestResync("sequence gap: at " + seq + ", received " + m.seq);return;}
const why=take(m);
if(why){evt("desync",{reason:why,action:m.action});requestResync(why,true);return;}
pump();
return;
}
case MSG.NACK:{
stats.nacks++;
if(inflight&&inflight.id===m.id){inflight=null;save();}
evt("nacked",{reason:m.reason});pump();
return;
}
case MSG.RESYNC:{
if(!host)return;
const from=m.force?0:(m.have|0);
out({t:MSG.CATCHUP,from,commits:log.filter(c=> c.seq > from)});
evt("catchup-sent",{from,count:seq - from,forced:!!m.force});
if(proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq + 1,seat,action:pack(proposal.action)});
return;
}
case MSG.CATCHUP:{
if(host){
if(status !=="waiting")return;
for(const c of m.commits||[]){
if(c.seq <=seq)continue;
const why=c.seq !==seq + 1?"catch-up gap":take(c);
if(why){status="diverged";out({t:MSG.WELCOME,accepted:false,parted:true,reason:why});evt("diverged",{at:c.seq,reason:why});return;}
if(proposal&&c.seat===seat&&c.id===proposal.id)proposal=null;
}
save();status="ready";
out({t:MSG.WELCOME,accepted:true,seat:1 - seat,proto:PROTO,wireV:W.WIRE_V,seq,lean:true,h0:start?hashOf(start):null});
bring(seq,log.length?log[seq - 1].h:null);
evt("peer-joined",{});pump();
return;
}
const replay=(m.from|0)===0&&seq > 0;
if(replay){state=start;seq=0;log=[];}
for(const c of m.commits||[]){
if(c.seq <=seq)continue;
const why=c.seq !==seq + 1?"catch-up gap":take(c);
if(why){

if(replay||(m.from|0)===0){status="diverged";evt("diverged",{at:c.seq,reason:why});return;}
requestResync(why,true);return;
}
}
status="ready";
evt("catchup-applied",{to:seq,replay});
if(replay){inflight=null;save();pump();}else again(m.commits||[]);
return;
}
case MSG.PART:{
if(!parts||parts.id !==m.id)parts={id:m.id,n:m.n,got:0,s:new Array(m.n)};
if(parts.s[m.i]==null){parts.s[m.i]=String(m.s);parts.got++;}
if(parts.got===parts.n){
const whole=parts.s.join("");parts=null;
let msg;try{msg=JSON.parse(whole);}catch(_){requestResync("a message arrived broken",true);return;}
stats.recv--;receive(msg);
}
return;
}
case MSG.PING:out({t:MSG.PONG,t0:m.t0,seq:host?seq:undefined});return;

case MSG.PONG:if(m.t0 !=null)stats.rtt=now()- m.t0;
if(!host&&status==="ready"&&m.seq > seq)requestResync("the host is at " + m.seq + ", this phone at " + seq);
return;
}
}

function again(got){
if(inflight&&got.some(c=> c.seat===seat&&c.id===inflight.id)){inflight=null;save();}
if(inflight)out({t:MSG.INTENT,id:inflight.id,seat,action:pack(inflight.action)});
else pump();
}
function vet(m){
if(m.proto !==PROTO)return "protocol mismatch: " + m.proto + " vs " + PROTO;
if(m.wireV !==W.WIRE_V)return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
if(build&&m.build&&m.build !==build)return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
const mine=catalog?W.catalogHash(catalog):null;
if(mine&&m.catalog&&mine !==m.catalog)return "card data mismatch — one client is on a stale DATA_VER cache";
if(m.seat===seat)return "seat " + seat + " is taken";
if(!m.lean)return "the guest is not playing the lean protocol";
return null;
}
return{
join(){if(host||status==="diverged")return;status="handshaking";parts=null;
out({t:MSG.HELLO,proto:PROTO,wireV:W.WIRE_V,seat,build,lean:true,catalog:catalog?W.catalogHash(catalog):null,have:seq,hh:seq?hashOf(state):null});},
submit,receive,


tick(){if(status==="ready"||status==="resyncing")out({t:MSG.PING,t0:now()});
if(host&&proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq + 1,seat,action:pack(proposal.action)});},
resync(){if(!host)requestResync("requested by the app");},
state:()=> state,seq:()=> seq,seat:()=> seat,isHost:()=> host,status:()=> status,
hash:()=>(state?hashOf(state):null),log:()=> log.slice(),stats:()=>({...stats}),lean:true,

pending:()=> !!(host?proposal:inflight)||queued.length > 0,

kept(){const x=host?proposal:inflight;return{log,out:x?{id:x.id,action:pack(x.action)}:null,next:nextId};},
past:()=> past.splice(0),
snapshot(){throw new Error("net: a lean session never snapshots (its copy holds its own hidden cards)");},
load(st){if(seq)throw new Error("net: a lean session loads only before its first step");state=start=st;}
};
}








function refereeHost(o){
const remote=(o.remote||[]).slice();
const legal=o.legal||(()=> null);
const catalog=o.catalog||null;
const build=o.build||null;
const sendTo=o.send||(()=>{});
const onCommit=o.onCommit||(()=>{});
const evt=o.onEvent||(()=>{});

const ref=R.createReferee({state:o.state,reduce:o.reduce,legal,check:o.check||null,catalog,seatView:o.seatView});
if(o.restore)ref.restore(decodeSaved(o.restore,catalog));
const journal={};
for(const s of remote)journal[s]=[];
const stats={sent:0,recv:0,commits:0,desyncs:0,resyncs:0,nacks:0,snapshots:0,bytesOut:0,rtt:null};
const out=(seat,m)=>{stats.sent++;stats.bytesOut +=JSON.stringify(m).length;sendTo(seat,m);};
const now=()=>(typeof performance !=="undefined"&&performance.now)?performance.now():Date.now();
let revealedOut=null;

const snapshotMsg=seat=>{
const snap=ref.snapshot(seat);
stats.snapshots++;
const wire=W.encode(snap.view,{catalog});
return{t:MSG.SNAPSHOT,seq:snap.seq,wire,h:snap.h,size:W.sizeOf(wire)};
};

let partId=0;
const outBig=(seat,m)=>{
const str=JSON.stringify(m);
if(str.length <=CHUNK)return out(seat,m);
const id=++partId,n=Math.ceil(str.length / CHUNK);
for(let i=0;i < n;i++)out(seat,{t:MSG.PART,id,i,n,s:str.slice(i * CHUNK,(i + 1)* CHUNK)});
};


function sequence(action,bySeat,id){
const r=ref.intent(bySeat,action);
if(r.error){stats.nacks++;if(remote.indexOf(bySeat)>=0)out(bySeat,{t:MSG.NACK,id,reason:r.error});evt({t:"refused",seat:bySeat,reason:r.error,action});return r.error;}
for(const s of remote){
const c={t:MSG.COMMIT,id:s===bySeat?id:0,...r.commits[s]};
journal[s].push(c);
if(journal[s].length > JOURNAL)journal[s]=journal[s].slice(-JOURNAL);
out(s,c);
}
stats.commits++;
onCommit(r,bySeat);
return null;
}

function vet(m,chan){
if(m.proto !==PROTO)return "protocol mismatch: " + m.proto + " vs " + PROTO;
if(m.wireV !==W.WIRE_V)return "wire version mismatch: v" + m.wireV + " vs v" + W.WIRE_V;
if(build&&m.build&&m.build !==build)
return "build mismatch: " + m.build + " vs " + build + " — check APP_VER / DATA_VER on both clients";
const mine=catalog?W.catalogHash(catalog):null;
if(mine&&m.catalog&&mine !==m.catalog)return "card data mismatch — one client is on a stale DATA_VER cache";
if(remote.indexOf(m.seat)< 0)return "seat " + m.seat + " is taken";
if(chan !=null&&m.seat !==chan)return "this channel is seat " + chan + "'s";
return null;
}



function receive(m,chan){
if(!m||typeof m !=="object")return;
stats.recv++;
const seat=chan !=null?chan:remote[0];
switch(m.t){
case MSG.HELLO:{
const why=vet(m,chan);
if(why){out(seat,{t:MSG.WELCOME,accepted:false,reason:why});evt({t:"refused-peer",seat,reason:why});return;}
out(seat,{t:MSG.WELCOME,accepted:true,seat:m.seat,proto:PROTO,wireV:W.WIRE_V,seq:ref.seq(),referee:true});
outBig(seat,snapshotMsg(seat));
evt({t:"peer-joined",seat});
if(ref.over()&&revealedOut)outBig(seat,revealedOut);
return;
}
case MSG.INTENT:{



if(m.seat !==seat){stats.nacks++;out(seat,{t:MSG.NACK,id:m.id,reason:"you sit in seat " + seat});return;}
sequence(m.action,seat,m.id);
return;
}
case MSG.RESYNC:{
const from=m.have|0,j=journal[seat],seq=ref.seq();
const have=j.length?j[0].seq:seq + 1;
if(m.force){outBig(seat,snapshotMsg(seat));evt({t:"snapshot-sent",seat,from,forced:true});return;}
if(from >=have - 1&&from < seq){
outBig(seat,{t:MSG.CATCHUP,from,commits:j.filter(c=> c.seq > from)});
evt({t:"catchup-sent",seat,from,count:seq - from});
}else if(from !==seq){outBig(seat,snapshotMsg(seat));evt({t:"snapshot-sent",seat,from});}
return;
}
case MSG.PING:out(seat,{t:MSG.PONG,t0:m.t0});return;
case MSG.PONG:if(m.t0 !=null)stats.rtt=now()- m.t0;return;
}
}

return{
ref,sequence,receive,stats:()=>({...stats}),
ping(seat){out(seat,{t:MSG.PING,t0:now()});},

reveal(extra){
if(!ref.over())return "the game is not over";
revealedOut={t:MSG.REVEAL,seq:ref.seq(),log:ref.log(),over:JSON.parse(JSON.stringify(ref.state().over)),...(extra||{})};
for(const s of remote)outBig(s,revealedOut);
return null;
},
persist:()=> encodeSaved(ref.persist(),catalog)
};
}




function createRefereeSession(o){
const seat=o.seat !=null?o.seat:0;
const host=!!o.host;
const foe=1 - seat;
const legal=o.legal||(()=> null);
const catalog=o.catalog||null;
const send=o.send||(()=>{});
const onState=o.onState||(()=>{});
const onEvent=o.onEvent||(()=>{});
const build=o.build||null;
const sealer=typeof o.seal==="function"?o.seal:null;
const sealed=a=> sealer?sealer(view,a,seat):a;

let view=null,seq=0;
const show=(source,action,bySeat)=> onState(view,{seq,action:action||null,seat:bySeat !=null?bySeat:null,source,hash:W.hash(view)});
const evt=(t,d)=> onEvent({t,seat,seq,...(d||{})});

if(host){


const H=refereeHost({...o,remote:[foe],send:(_s,m)=> send(m),
onEvent:e=>{const{t,...d}=e;evt(t,d);},
onCommit:(r,bySeat)=>{seq=r.seq;view=H.ref.view(seat);show(bySeat===seat?"local":"remote",r.commits[seat].action,bySeat);}});
view=H.ref.view(seat);seq=H.ref.seq();
const submit=action=>{
const why=legal(view,action,seat);
if(why){evt("refused",{reason:why,action,local:true});return why;}
return H.sequence(sealed(action),seat,0);
};
return{
join(){},submit,receive:m=> H.receive(m,null),
tick(){H.ping(foe);},
resync(){},pause(){},
reveal:extra=> H.reveal(extra),
revealed:()=> null,hashes:()=>({}),
state:()=> view,seq:()=> seq,seat:()=> seat,
isHost:()=> true,isReferee:()=> true,status:()=> "ready",
hash:()=>(view?W.hash(view):null),
snapshot:()=> W.encode(view,{catalog}),
stats:H.stats,

persist:H.persist,
log:()=> H.ref.log(),
full:()=> H.ref.state(),
violations:()=> H.ref.violations()
};
}

const mir=R.createMirror({catalog,seat});
let status="new";
let pausedWhy=null;
let inflight=null,queued=[],nextId=1;
let revealed=null;
const hashes={};
const stats={sent:0,recv:0,commits:0,desyncs:0,resyncs:0,nacks:0,snapshots:0,bytesOut:0,rtt:null};
const out=m=>{stats.sent++;stats.bytesOut +=JSON.stringify(m).length;send(m);};
const now=()=>(typeof performance !=="undefined"&&performance.now)?performance.now():Date.now();
let parts=null;

function submit(action){
if(status==="paused")return "the game is paused — " +(pausedWhy||"waiting for the device that holds the deck");
if(status !=="ready")return "session is " + status;
const why=legal(view,action,seat);
if(why){evt("refused",{reason:why,action,local:true});return why;}
if(inflight){queued.push(action);return null;}
inflight={id:nextId++,action:sealed(action)};
out({t:MSG.INTENT,id:inflight.id,seat,action:inflight.action});
return null;
}
function pump(){
if(inflight||!queued.length||status !=="ready")return;
const a=queued.shift();
const why=legal(view,a,seat);
if(why){evt("refused",{reason:why,action:a,local:true});return pump();}
inflight={id:nextId++,action:sealed(a)};
out({t:MSG.INTENT,id:inflight.id,seat,action:inflight.action});
}
function requestResync(reason,force){
stats.resyncs++;status="resyncing";
evt("resync-requested",{reason,have:seq,force:!!force});
out({t:MSG.RESYNC,have:seq,seat,force:!!force});
}

function applyCommit(c){
const why=mir.commit(c);
if(why==="gap"){requestResync("sequence gap: at " + seq + ", received " + c.seq);return false;}
if(why){
stats.desyncs++;
evt("desync",{reason:why,at:c.seq});
requestResync(why + " at seq " + c.seq,true);
return false;
}
seq=mir.seq();view=mir.view();hashes[seq]=c.h;
stats.commits++;
show(c.seat===seat?"local":"remote",c.action,c.seat);
return true;
}

function receive(m){
if(!m||typeof m !=="object")return;
stats.recv++;
switch(m.t){
case MSG.WELCOME:{
if(!m.accepted){status="refused";evt("refused-by-host",{reason:m.reason});return;}
status="handshaking";
return;
}
case MSG.SNAPSHOT:{
try{
const v=W.decode(m.wire,{catalog});
if(mir.load({seq:m.seq,view:v,h:m.h}))throw new Error("the snapshot does not match its fingerprint");
view=mir.view();seq=m.seq;hashes[seq]=m.h;





for(const k of Object.keys(hashes))if(+k > m.seq)delete hashes[k];
status="ready";pausedWhy=null;inflight=null;
evt("snapshot-applied",{size:m.size});
show("snapshot");
pump();
}catch(e){status="refused";evt("snapshot-failed",{reason:String(e.message||e)});}
return;
}
case MSG.COMMIT:{
if(m.id&&inflight&&inflight.id===m.id)inflight=null;
if(status==="resyncing")return;
if(m.seq <=seq)return;
if(applyCommit(m))pump();
return;
}
case MSG.NACK:{
stats.nacks++;
if(inflight&&inflight.id===m.id)inflight=null;
evt("nacked",{reason:m.reason});
pump();
return;
}
case MSG.CATCHUP:{
status="ready";
for(const c of m.commits||[]){
if(c.seq <=seq)continue;
if(!applyCommit(c))return;
}
evt("catchup-applied",{to:seq});
pump();
return;
}
case MSG.PART:{
if(!parts||parts.id !==m.id)parts={id:m.id,n:m.n,got:0,s:new Array(m.n)};
if(parts.s[m.i]==null){parts.s[m.i]=String(m.s);parts.got++;}
if(parts.got===parts.n){
const whole=parts.s.join("");parts=null;
let msg;try{msg=JSON.parse(whole);}catch(_){requestResync("a message arrived broken",true);return;}
stats.recv--;
receive(msg);
}
return;
}
case MSG.REVEAL:{
revealed={seedH:m.seedH,log:m.log||[],over:m.over||null,seq:m.seq};
evt("revealed",{over:m.over});
return;
}
case MSG.PING:out({t:MSG.PONG,t0:m.t0});return;
case MSG.PONG:if(m.t0 !=null)stats.rtt=now()- m.t0;return;
}
}

return{
join(){
status="handshaking";
out({t:MSG.HELLO,proto:PROTO,wireV:W.WIRE_V,seat,build,catalog:catalog?W.catalogHash(catalog):null});
},
submit,receive,
tick(){if(status==="ready")out({t:MSG.PING,t0:now()});},
resync(){requestResync("requested by the app");},


pause(why){status="paused";pausedWhy=why||null;inflight=null;queued=[];evt("paused",{reason:why});},
reveal(){return "the game is not over";},
revealed:()=> revealed,
hashes:()=>({...hashes}),
state:()=> view,
seq:()=> seq,
seat:()=> seat,
isHost:()=> false,
isReferee:()=> true,
status:()=> status,
hash:()=>(view?W.hash(view):null),
snapshot:()=> W.encode(view,{catalog}),
stats:()=>({...stats}),
persist:()=> null,
log:()=> null,
full:()=> null,
violations:()=>[]
};
}















function createJudgeSession(o){
o=o||{};
if(typeof o.reduce !=="function")throw new Error("net: a reduce(state, action, seat) is required");
const onState=o.onState||(()=>{});
const onEvent=o.onEvent||(()=>{});
const send=o.send||(()=>{});
const PUBLIC=-1;
const H=refereeHost({...o,remote:[0,1],send:(s,m)=> send(s,m),
onEvent:e=> onEvent({seq:H?H.ref.seq():0,...e}),
onCommit:(r,bySeat)=>{const last=H.ref.log().slice(-1)[0];
onState(H.ref.view(PUBLIC),{seq:r.seq,seat:bySeat,source:"remote",

action:last?R.redactAction(last.action,H.ref.state(),PUBLIC):null});}});
return{
receive:(seat,m)=> H.receive(m,seat),
tick(){H.ping(0);H.ping(1);},
reveal:extra=> H.reveal(extra),
state:()=> H.ref.view(PUBLIC),
full:()=> H.ref.state(),
seq:()=> H.ref.seq(),
log:()=> H.ref.log(),
over:()=> H.ref.over(),
stats:H.stats,
persist:H.persist,
violations:()=> H.ref.violations(),
isJudge:()=> true
};
}



const encodeSaved=(p,catalog)=>({v:W.WIRE_V,seq:p.seq,log:p.log,wire:W.encode(p.state,{catalog})});
const decodeSaved=(s,catalog)=>{
if(!s||s.v !==W.WIRE_V)throw new Error("net: a saved game from another wire version cannot resume");
return{seq:s.seq,log:s.log||[],state:W.decode(s.wire,{catalog})};
};







function loopback(){
const ends={};
const mk=name=>{
const e={
name,peer:null,session:null,drop:false,delay:false,
held:[],log:[],
send(m){
const wire=JSON.parse(JSON.stringify(m));
e.log.push(wire);
if(e.drop)return;
if(e.delay){e.held.push(wire);return;}
if(e.peer&&e.peer.session)e.peer.session.receive(wire);
},

flush(){
const q=e.held;e.held=[];
for(const m of q)if(e.peer&&e.peer.session)e.peer.session.receive(m);
}
};
return e;
};
ends.a=mk("a");ends.b=mk("b");
ends.a.peer=ends.b;ends.b.peer=ends.a;
return ends;
}

















function wsAdapter(socket){
const open=()=> socket.readyState===1||socket.readyState==null;
const send=m=>{if(open())socket.send(JSON.stringify(m));};
const on=(ev,fn)=>{
if(typeof socket.addEventListener==="function")socket.addEventListener(ev,fn);
else{const prev=socket["on" + ev];socket["on" + ev]=e=>{if(prev)prev(e);fn(e);};}
};
const parse=ev=>{try{const d=ev&&ev.data !==undefined?ev.data:ev;return JSON.parse(typeof d==="string"?d:String(d));}catch(_){return null;}};
return{
send,
attach(session){
on("message",ev=>{const m=parse(ev);if(m)session.receive(m);});
return session;
},
handle(){
let sink=null,backlog=[],status=open()?"connected":"connecting",onClose=null;
on("message",ev=>{const m=parse(ev);if(!m)return;if(sink)sink(m);else backlog.push(m);});
on("open",()=>{status="connected";});
on("close",()=>{if(status !=="closed"){status="closed";if(onClose)onClose();}});
return{
send,
listen(fn){sink=fn||null;if(sink&&backlog.length){const q=backlog;backlog=[];q.forEach(m=> sink(m));}},



first(){
return new Promise(res=>{
if(backlog.length)return res(backlog[0]);
const prev=sink;let done=false;
sink=m=>{backlog.push(m);if(!done){done=true;sink=prev;res(m);}};
});
},
onClose(fn){onClose=fn;},
close(){status="closed";try{socket.close();}catch(_){}},
status:()=> status
};
},
accept(hub){
const link=hub.connect({send,close:()=>{try{socket.close();}catch(_){}}});
on("message",ev=>{const m=parse(ev);if(m)link.receive(m);});
const gone=()=> link.closed();
on("close",gone);on("error",gone);
return link;
}
};
}













function auditLean(o){
const unpack=o.unpack||(a=> a),H=o.hash,lc=o.leanCopy,common=o.common;
const hOf=st=> H(common(lc(st,0)));
let g=o.truth,steps=0;
if(!g||!g.sides)return{ok:false,at:0,seat:null,why:"no match to replay"};
let last=0,chain="";
for(const c of(o.log||[])){
if(!c||c.seq !==last + 1)return{ok:false,at:c?c.seq:last + 1,seat:c?c.seat:null,why:"the log skips from " + last + " to " +(c?c.seq:"?")};
if(g.over)return{ok:false,at:c.seq,seat:c.seat,why:"the log runs past the game's end"};
const r=o.reduce(g,unpack(c.action),c.seat);
if(r.error)return{ok:false,at:c.seq,seat:c.seat,why:"the rules refuse it on the whole game: " + r.error};
g=r.state;steps++;last=c.seq;
if(o.chain)chain=o.chain.fold(chain,hOf(g));
else if(c.h&&c.h !==hOf(g))return{ok:false,at:c.seq,seat:c.seat,why:"the whole game parts from what both copies agreed"};
}
if(o.chain&&chain !==o.chain.want)return{ok:false,at:last,seat:null,why:"the whole game parts from what both copies agreed (the record's chain)"};

if(!g.over)return{ok:false,unfinished:true,at:last,seat:null,why:"the log stops before the game's end"};
if(o.mine){
const lv=o.level||(x=> x),m=o.mine;
if(H(lv(m.state,0))!==H(lv(lc(g,m.seat),0)))return{ok:false,at:last,seat:null,why:"this phone's own copy parts from the whole game"};
}
return{ok:true,steps,truth:g};
}








function auditRecord(rec,d){
const fail=why=>({ok:false,at:0,seat:null,why});
let spec=null;
try{spec=d.L.recordSpec(rec);}catch(e){spec=null;}
if(!spec)return fail("the record does not rebuild a match");
if(d.commits&&(d.commits.seedC !==rec.seedC||!Array.isArray(d.commits.deckCs)||d.commits.deckCs[0]!==rec.deckCs[0]||d.commits.deckCs[1]!==rec.deckCs[1]))
return fail("the record's commitments are not the ones this match made");
if(rec.log.length >(d.maxSteps||20000))return fail("the record's log is longer than any game");
let g;
try{g=d.deal(spec);}catch(e){return fail("the record's match could not be dealt: " +(e&&e.message||e));}
const log=[];
for(let i=0;i < rec.log.length;i++){
const x=rec.log[i];
if(!Array.isArray(x)||!(x[0]===0||x[0]===1)||!x[1]||typeof x[1]!=="object")return{ok:false,at:i + 1,seat:null,why:"the record's log is malformed"};
log.push({seq:i + 1,seat:x[0],action:x[1]});
}
try{
return auditLean({truth:{...g,lean:true},log,reduce:d.reduce,common:d.common,leanCopy:d.leanCopy,hash:d.hash,
chain:{fold:d.L.chainStep,want:rec.chain}});
}catch(e){return fail("the replay could not run: " +(e&&e.message||e));}
}










return{PROTO,MSG,JOURNAL,CHUNK,createSession,createJudgeSession,auditLean,auditRecord,loopback,wsAdapter,encodeSaved,decodeSaved};
});
