































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./wire.js"),require("./clock.js"));
else root.DawnNet=factory(root.DawnWire,root.DawnClock);
})(typeof self!=="undefined"?self:this,function(W,K){

const PROTO=W.PROTO;



const MSG={
HELLO:"hello",
WELCOME:"welcome",
INTENT:"intent",
COMMIT:"commit",
NACK:"nack",
RESYNC:"resync",
CATCHUP:"catchup",
PART:"part",
PROPOSE:"propose",
NEED:"need",
ANSWER:"answer",
HEAD:"head",
PING:"ping",
PONG:"pong"
};





const CHUNK=12000;

const LONGEST=86400,DRIFT=5;
const secsOf=s=>Number.isInteger(s)&&s>0?Math.min(s,LONGEST):0;
const entryOf=c=>c.d?[c.seat,c.action,secsOf(c.s),1]:[c.seat,c.action,secsOf(c.s)];


const timed=(g,k,e,reduce,whole)=>{const why=K.late(k,e,g,whole);return why?{error:"out of time: "+why}:K.playEntry(g,k,e,reduce);};

const agreed=(common,g,clock)=>W.hash({g:common(g),k:clock});
function createSession(o){
const seat=o.seat!=null?o.seat:0,host=!!o.host,reduce=o.reduce;
const legal=o.legal||(()=>null),catalog=o.catalog||null,build=o.build||null;
const send=o.send||(()=>{}),onState=o.onState||(()=>{}),onEvent=o.onEvent||(()=>{});
const sealer=typeof o.seal==="function"?o.seal:null;
const stamp=typeof o.stamp==="function"?o.stamp:(()=>[]);
const commonOf=typeof o.common==="function"?o.common:(st=>st);
const pack=o.pack||(a=>a),unpack=o.unpack||(a=>a);
const copts=o.clock||{},H=o.heads||null,dealt=st=>st?K.openClock(st,copts):null;
const BK=o.back||null,isBack=a=>!!BK&&BK.isBack(a);
let start=o.state||null;
let line=null;const asked={};
let state=start,clock=dealt(start),seq=0,status=host?"ready":"new";
let hm=null;
const hashOf=()=>(hm&&hm.g===state&&hm.k===clock?hm:(hm={g:state,k:clock,h:agreed(commonOf,state,clock)})).h,h0=()=>start?agreed(commonOf,start,dealt(start)):null;

const wall=o.wall||null,stamp0=()=>wall?{d:wall(),p:null}:{d:Date.now(),p:now()};

let rested=null;
const since=b=>rested!=null&&b===began?rested:Math.max(0,(wall?wall():Date.now())-b.d,b.p==null?0:now()-b.p);
const ago=ms=>wall?{d:wall()-ms,p:null}:{d:Date.now()-ms,p:now()-ms};
function rest(on){
if(!!on===(rested!=null))return;
if(on){rested=began?since(began):0;fair=false;}else{if(began)began=ago(rested);rested=null;}
}
let began=null,fair=true;
let telling=false;
const drift=[];

let trail=[{c:""}],theirs=null,signed=0,signing=false;
let log=[];
let inflight=null,queued=[],nextId=1;
let proposal=null;
let held=[];
let parts=null,partId=0;
let behind=false,needAt=null;
let deaf=null;
const save=()=>{if(o.save)try{o.save();}catch(_){}};
const stats={sent:0,recv:0,commits:0,desyncs:0,resyncs:0,nacks:0,proposals:0,answered:0,bytesOut:0,rtt:null};
const out=m=>{const str=JSON.stringify(m);stats.sent++;stats.bytesOut+=str.length;
if(str.length<=CHUNK)return send(m);
const id=++partId,n=Math.ceil(str.length / CHUNK);
for(let i=0;i<n;i++)send({t:MSG.PART,id,i,n,s:str.slice(i*CHUNK,(i+1)*CHUNK)});};
const evt=(t,d)=>onEvent({t,seat,seq,...(d||{})});
function now(){return(typeof performance!=="undefined"&&performance.now)?performance.now():Date.now();}
const withRv=(a,rv)=>{const b={...a};delete b.rv;return rv&&rv.length?{...b,rv}:b;};

const partOf=(a,s)=>isBack(a)?[]:stamp(state,a,s);
const own=a=>{if(isBack(a))return{t:a.t,to:a.to,at:a.at};if(sealer)a=sealer(state,a,seat);const b={...a};delete b.rv;return withRv(b,stamp(state,b,seat));};


const spentBy=ms=>clock&&clock.now&&clock.now.seat===seat&&began?secsOf(K.seconds(clock,ms)):0;
const tapped=()=>began?since(began):0;

function advance(c){
let r;
if(isBack(c.action)){const why=BK.mayBack(line,c.seat,c.action);if(why)return "a move cannot be taken back: "+why;r=BK.at(line,c.action.to);}
else r=timed(state,clock,entryOf(c),reduce);
if(r.error)return r.error;
const id=isBack(c.action)?null:clock.now&&clock.now.id;
state=r.state;clock=r.clock;seq++;
if(BK){line=BK.entry(line,{...c,seq},state,clock);}
if(!began||!clock.now||clock.now.id!==id){began=stamp0();fair=rested==null;if(rested!=null)rested=0;}
if(H)trail[seq]={c:H.chain(trail[seq-1].c,hashOf()),on:clock.now?clock.now.seat:null,
k:clock.seats.map(x=>[x.left,x.used,x.candles,x.defaults])};
return null;
}
function rewind(){state=start;clock=dealt(start);seq=0;log=[];trail=[{c:""}];if(BK&&start)line=BK.newLine(state,clock);}
if(start){began=stamp0();if(BK)line=BK.newLine(state,clock);}
function apply(c,source){

if(isBack(c.action)&&c.seat!==seat&&!asked[c.action.to+"|"+c.action.at])return "nobody here asked for a move back";
if(!isBack(c.action)&&c.seat!==seat&&fair&&!telling&&source==="remote"&&clock.now&&clock.now.seat===c.seat&&began){
const saw=secsOf(K.seconds(clock,since(began))),said=secsOf(c.s);
if(Math.abs(saw-said)>DRIFT&&drift.length<200)drift.push({seq:seq+1,said,saw});
}
const err=advance(c);
if(err)return err;
onState(state,{seq,action:c.action,seat:c.seat,source,hash:hashOf()});
return null;
}

function sign(again){
if(again)signed=0;
if(!H||signing||!seq||signed===seq||status==="diverged")return;
const n=seq,c=trail[n].c;signing=true;
H.sign(H.text({n,...trail[n]})).then(g=>{signing=false;signed=n;
if(trail[n]&&trail[n].c===c)out({t:MSG.HEAD,n,g});sign();},()=>{signing=false;});
}
function hearHead(m){
if(!H||!(m.n>0)||m.n>seq||(theirs&&m.n<=theirs.n)||typeof m.g!=="string"||m.g.length>128)return;
const hd={n:m.n,...trail[m.n]};
H.verify(H.text(hd),m.g).then(ok=>{
if(!ok)return evt("bad-head",{at:m.n});
if(!theirs||m.n>theirs.n)theirs={...hd,g:m.g};
});
}

function chainAt(commits,from,n){
let c=trail[from]?trail[from].c:null;
for(const x of commits)if(c!=null&&x.seq>from&&x.seq<=n)c=x.seq===++from?H.chain(c,x.h):null;
return from===n?c:null;
}



function sequence(action,bySeat,id,s,d){
const time={...(secsOf(s)?{s:secsOf(s)}:{}),...(d?{d:1}:{})};
const err=apply({seat:bySeat,action,...time},bySeat===seat?"local":"remote");
if(err){stats.nacks++;if(bySeat!==seat)out({t:MSG.NACK,id,reason:err});return err;}
const c={t:MSG.COMMIT,seq,seat:bySeat,action:pack(action),id,...time,h:hashOf()};
log.push(c);stats.commits++;save();out(c);sign();
return null;
}

function fromGuest(m){
const a=unpack(m.action),ra=Array.isArray(a.rv)?a.rv:[];
sequence(withRv(a,ra.concat(partOf(a,m.seat))),m.seat,m.id,m.s,m.d);
}
function drain(){while(!proposal&&held.length)fromGuest(held.shift());}



const intent=()=>({t:MSG.INTENT,id:inflight.id,seat,action:pack(inflight.action),...(inflight.s?{s:inflight.s}:{}),...(inflight.d?{d:1}:{})});
function submit(action,t){
if(status!=="ready")return "session is "+status;
const back=isBack(action),why=back?BK.mayBack(line,seat,action):legal(state,action,seat);
if(why){evt("refused",{reason:why,action,local:true});return why;}
const id=clock.now&&clock.now.id;
if(back&&(host?proposal:inflight))return "a move is on its way";
if(host?proposal:inflight){queued.push({action,id,ms:t&&t.ms!=null&&t.of===id?t.ms:tapped(),d:!!(t&&t.isDefault)});return null;}

const s=back?0:spentBy(t&&t.ms!=null?(t.of===id?t.ms:0):tapped()),d=t&&t.isDefault?1:0;
const gone=back?null:K.late(clock,d?[seat,action,s,1]:[seat,action,s],state);
if(gone){evt("late",{reason:gone,action,isDefault:!!d});return "out of time: "+gone;}
const step={id:nextId++,action:own(action),s,d};
if(host){
proposal=step;stats.proposals++;save();
out({t:MSG.PROPOSE,id:step.id,seq:seq+1,seat,action:pack(step.action)});
return null;
}
inflight=step;save();
out(intent());
return null;
}
function pump(){
if((host?proposal:inflight)||!queued.length||status!=="ready")return;
const q=queued.shift();
if(submit(q.action,{isDefault:q.d,ms:q.ms,of:q.id}))return pump();
}
function requestResync(reason,force){
stats.resyncs++;status="resyncing";
evt("resync-requested",{reason,have:seq,force:!!force});
out({t:MSG.RESYNC,have:force?0:seq,seat,force:!!force});
}

function take(c){
const err=apply({...c,action:unpack(c.action)},c.seat===seat?"local":"remote");
if(err)return "reducer disagreed: "+err;
if(c.h&&c.h!==hashOf()){stats.desyncs++;return "state hash mismatch at seq "+c.seq;}
log.push(c);stats.commits++;
if(c.seat===seat)nextId=Math.max(nextId,(c.id|0)+1);
save();
return null;
}

function bring(have,hh){
const at=have>0&&have<=seq&&log[have-1]&&log[have-1].h===hh?have:0;
if(seq>0||have>0)out({t:MSG.CATCHUP,from:at,commits:log.slice(at)});
if(proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq+1,seat,action:pack(proposal.action)});
}

const past=[];
function restore(k){
if(BK)(k.asked||[]).forEach(x=>{asked[x]=1;});
for(const c of k.log||[]){
const a=unpack(c.action),prev=state,err=advance({...c,action:a});
if(err)throw new Error("move "+c.seq+": "+err);
if(c.seq!==seq)throw new Error("move "+c.seq+" is out of order");
if(c.h&&c.h!==hashOf())throw new Error("move "+c.seq+" no longer comes out the same");
log.push(c);past.push({seat:c.seat,action:a,prev,next:state});
}
nextId=Math.max(1,k.next|0);fair=false;

if(k.began&&clock.now&&clock.now.id===k.began.id&&k.began.at>0)began=o.rests?ago(k.began.ms>0?k.began.ms:0):{d:k.began.at,p:null};
if(o.rests)rest(true);
if(H&&k.head&&trail[k.head.n]&&trail[k.head.n].c===k.head.c)theirs=k.head;
const x=k.out&&k.out.action?{id:k.out.id,action:unpack(k.out.action),s:secsOf(k.out.s),d:k.out.d?1:0}:null;
if(host)proposal=x;else inflight=x;
behind=host;status=host?"waiting":"new";
}
if(o.restore)restore(o.restore);





const headAt=n=>n?{n,...trail[n]}:{n:0,c:"",...(k=>({on:k.now?k.now.seat:null,k:k.seats.map(x=>[x.left,x.used,x.candles,x.defaults])}))(dealt(start))};
const bare=c=>({seq:c.seq,seat:c.seat,action:c.action,id:c.id,...(c.s?{s:c.s}:{}),...(c.d?{d:1}:{}),h:c.h});
async function stand(){
if(!H||!start||status==="diverged")return null;
const n=seq,at=headAt(n),known=theirs,x=host?proposal:inflight,moves=log.slice(known?known.n:0).map(bare);
const step=x&&at.on===seat?{id:x.id,action:pack(x.action),s:x.s||0,d:x.d?1:0}:null;
const g=await H.sign(H.text(at)),sg=step?await H.sign(H.stepText(at,step)):null;
if(seq!==n||(host?proposal:inflight)!==x)return stand();
return{at:{...at,g},known,moves,step:step?{...step,g:sg}:null};
}

const mine=c=>{const x=host?proposal:inflight,plain=a=>{const b={...a};delete b.rv;return JSON.stringify(b);};
return!!x&&x.id===c.id&&plain(pack(x.action))===plain(c.action);};



const alone=shut=>{if(!H||status==="ready"||status==="diverged"||status==="reading")return false;status="ready";if(shut)deaf=seq;evt("alone",{shut:!!shut});pump();return true;};

function hear(p){
if(status==="diverged")return "this game has parted";
const was=seq;telling=true;
try{
for(const c of p.moves||[]){
if(c.seq<=seq){if(log[c.seq-1].h!==c.h)return "the two games part at move "+c.seq;continue;}
if(c.seq!==seq+1)return "moves are missing before "+c.seq;
if(c.seat===seat&&!mine(c))return "a move this phone never made";
const why=take({...c,t:MSG.COMMIT});
if(why)return why;
if(c.seat===seat){if(host)proposal=null;else inflight=null;save();}
}
}finally{telling=false;if(seq!==was)fair=false;}
if(p.at.n===seq&&(headAt(seq).c!==p.at.c||headAt(seq).on!==p.at.on))return "the two games part at move "+seq;
if(p.at.n>seq)return "moves are missing after "+seq;
if(!theirs||p.at.n>theirs.n)theirs=p.at;
const x=p.step;
if(x&&p.at.n===seq&&p.at.on===1-seat){
const a=unpack(x.action),rv=Array.isArray(a.rv)?a.rv:[];
const whole=withRv(a,rv.concat(stamp(state,a,1-seat)));
if(host){const err=sequence(whole,1-seat,x.id,x.s,x.d);if(err)return "its step is refused: "+err;}
else{
const time={...(secsOf(x.s)?{s:secsOf(x.s)}:{}),...(x.d?{d:1}:{})};
fair=false;
const err=apply({seat:1-seat,action:whole,...time},"remote");
if(err)return "its step is refused: "+err;
log.push({t:MSG.COMMIT,seq,seat:1-seat,action:pack(whole),id:x.id,...time,h:hashOf()});stats.commits++;save();
}
}
if(host)drain();
if(seq!==was){sign();pump();}
return null;
}
function receive(m){
if(!m||typeof m!=="object"||deaf===seq)return;
stats.recv++;
switch(m.t){
case MSG.HELLO:{
if(!host)return;
const why=vet(m);
if(why){out({t:MSG.WELCOME,accepted:false,reason:why});evt("refused-peer",{reason:why});return;}
const have=m.have|0;parts=null;fair=false;
if(status==="diverged")return;

if(H&&have>seq&&!behind&&needAt!==seq)behind=true;
if(behind){
if(have<=seq)behind=false;
else{needAt=seq;status="waiting";out({t:MSG.NEED,have:seq});evt("behind",{have:seq,theirs:have});return;}
}
status="ready";

out({t:MSG.WELCOME,accepted:true,seat:1-seat,proto:PROTO,wireV:W.WIRE_V,seq,lean:true,h0:h0()});
bring(have,m.hh);
evt("peer-joined",{});sign(true);pump();
return;
}

case MSG.NEED:{
if(host)return;
out({t:MSG.CATCHUP,from:m.have|0,commits:log.slice(m.have|0),...(theirs?{head:theirs}:{})});
return;
}
case MSG.WELCOME:{
if(!m.accepted){status=m.parted?"diverged":"refused";evt(m.parted?"diverged":"refused-by-host",{reason:m.reason});return;}
if(!m.lean){status="refused";evt("refused-by-host",{reason:"the host is not playing the lean protocol"});return;}
if(m.h0&&start&&m.h0!==h0()){status="diverged";evt("start-mismatch",{expected:m.h0,local:h0()});return;}
status=m.seq>0||seq>0?"resyncing":"ready";
evt("joined",{});if(status==="ready"){sign(true);again([]);}
return;
}
case MSG.INTENT:{
if(!host||status!=="ready")return;
if(m.seat===seat){out({t:MSG.NACK,id:m.id,reason:"seat "+seat+" is the host's"});return;}

if(m.id&&(log.some(c=>c.seat===m.seat&&c.id===m.id)||held.some(x=>x.id===m.id)))return;
if(proposal){held.push(m);return;}
fromGuest(m);
return;
}
case MSG.PROPOSE:{
if(host||status!=="ready")return;
if(m.seq>seq+1){requestResync("a proposal from seq "+m.seq+" while at "+seq);return;}

if(m.seq===seq&&seq&&log[seq-1].id===m.id&&log[seq-1].seat===m.seat)
return out({t:MSG.ANSWER,id:m.id,rv:(log[seq-1].action.rv||[]).slice(((m.action||{}).rv||[]).length)});
if(m.seq!==seq+1)return;

const a=unpack(m.action);
stats.answered++;
out({t:MSG.ANSWER,id:m.id,rv:pack({rv:partOf(a,m.seat)}).rv||[]});
return;
}
case MSG.ANSWER:{
if(!host||!proposal||proposal.id!==m.id)return;
const p=proposal;proposal=null;
const ra=Array.isArray(p.action.rv)?p.action.rv:[];
const rb=Array.isArray(m.rv)?unpack({rv:m.rv}).rv||[]:[];
sequence(withRv(p.action,ra.concat(rb)),seat,p.id,p.s,p.d);
drain();pump();
return;
}
case MSG.COMMIT:{
if(host)return;
if(m.id&&inflight&&inflight.id===m.id&&m.seat===seat)inflight=null;
if(status!=="ready")return;
if(m.seq<=seq)return;
if(m.seq!==seq+1){requestResync("sequence gap: at "+seq+", received "+m.seq);return;}
const why=take(m);
if(why){evt("desync",{reason:why,action:m.action});requestResync(why,true);return;}
sign();pump();
return;
}
case MSG.HEAD:hearHead(m);return;
case MSG.NACK:{
stats.nacks++;
if(inflight&&inflight.id===m.id){inflight=null;save();}
evt("nacked",{reason:m.reason});pump();
return;
}
case MSG.RESYNC:{
if(!host)return;
const from=m.force?0:(m.have|0);
out({t:MSG.CATCHUP,from,commits:log.filter(c=>c.seq>from)});
evt("catchup-sent",{from,count:seq-from,forced:!!m.force});
if(proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq+1,seat,action:pack(proposal.action)});
sign(true);
return;
}
case MSG.CATCHUP:{
if(host){
if(status!=="waiting")return;
status="reading";
const cs=Array.isArray(m.commits)?m.commits:[],hd=m.head;
if(!H)return returned(cs,Infinity);
if(!hd||!(hd.n>seq)||chainAt(cs,seq,hd.n)!==hd.c)return returned(cs,seq);
H.own(H.text(hd),hd.g).then(ok=>{if(status==="reading")returned(cs,ok?hd.n:seq);});
return;
}
if(status==="diverged")return;
const replay=(m.from|0)===0&&seq>0;

if(replay&&theirs&&chainAt(m.commits||[],0,theirs.n)!==theirs.c){
status="diverged";evt("diverged",{at:theirs.n,reason:"the other phone no longer has a move it had signed"});return;}
const was={id:clock.now&&clock.now.id,began,rested};
if(replay)rewind();
telling=true;
for(const c of m.commits||[]){
if(c.seq<=seq)continue;
const why=c.seq!==seq+1?"catch-up gap":take(c);
if(why){

telling=false;
if(replay||(m.from|0)===0){status="diverged";evt("diverged",{at:c.seq,reason:why});return;}
requestResync(why,true);return;
}
}
status="ready";telling=fair=false;
if(replay&&clock.now&&clock.now.id===was.id){began=was.began;if(rested!=null)rested=was.rested;}
evt("catchup-applied",{to:seq,replay});sign(true);
if(replay){inflight=null;save();pump();}else again(m.commits||[]);
return;
}
case MSG.PART:{
if(!parts||parts.id!==m.id)parts={id:m.id,n:m.n,got:0,s:new Array(m.n)};
if(parts.s[m.i]==null){parts.s[m.i]=String(m.s);parts.got++;}
if(parts.got===parts.n){
const whole=parts.s.join("");parts=null;
let msg;try{msg=JSON.parse(whole);}catch(_){requestResync("a message arrived broken",true);return;}
stats.recv--;receive(msg);
}
return;
}
case MSG.PING:out({t:MSG.PONG,t0:m.t0,seq:host?seq:undefined});return;

case MSG.PONG:if(m.t0!=null)stats.rtt=now()-m.t0;
if(!host&&status==="ready"&&m.seq>seq)requestResync("the host is at "+m.seq+", this phone at "+seq);
return;
}
}

function again(got){
if(inflight&&got.some(c=>c.seat===seat&&c.id===inflight.id)){inflight=null;save();}
if(inflight)out(intent());
else pump();
}



function returned(cs,lim){
let cut=false;telling=true;
for(const c of cs){
if(c.seq<=seq)continue;
if(c.seat===seat&&c.seq>lim&&!mine(c)){cut=true;break;}
const why=c.seq!==seq+1?"catch-up gap":take(c);
if(why){status="diverged";out({t:MSG.WELCOME,accepted:false,parted:true,reason:why});evt("diverged",{at:c.seq,reason:why});return;}
if(proposal&&c.seat===seat&&c.id===proposal.id)proposal=null;
}
telling=behind=false;
if(cut)for(const c of cs)if(c.seat===seat)nextId=Math.max(nextId,(c.id|0)+1);
save();status="ready";fair=false;
out({t:MSG.WELCOME,accepted:true,seat:1-seat,proto:PROTO,wireV:W.WIRE_V,seq,lean:true,h0:h0()});
if(cut){evt("cut-back",{to:seq,theirs:cs[cs.length-1].seq});out({t:MSG.CATCHUP,from:0,commits:log.slice()});}
bring(seq,log.length?log[seq-1].h:null);
evt("peer-joined",{});sign(true);pump();
}
function vet(m){
if(m.proto!==PROTO)return "protocol mismatch: "+m.proto+" vs "+PROTO;
if(m.wireV!==W.WIRE_V)return "wire version mismatch: v"+m.wireV+" vs v"+W.WIRE_V;
if(build&&m.build&&m.build!==build)return "build mismatch: "+m.build+" vs "+build+" — check APP_VER / DATA_VER on both clients";
const mine=catalog?W.catalogHash(catalog):null;
if(mine&&m.catalog&&mine!==m.catalog)return "card data mismatch — one client is on a stale DATA_VER cache";
if(m.seat===seat)return "seat "+seat+" is taken";
if(!m.lean)return "the guest is not playing the lean protocol";
return null;
}
return{
join(){if(host||status==="diverged")return;status="handshaking";parts=null;fair=false;
out({t:MSG.HELLO,proto:PROTO,wireV:W.WIRE_V,seat,build,lean:true,catalog:catalog?W.catalogHash(catalog):null,have:seq,hh:seq?hashOf():null});},
submit,receive,


tick(){if(status==="ready"||status==="resyncing")out({t:MSG.PING,t0:now()});
if(host&&proposal)out({t:MSG.PROPOSE,id:proposal.id,seq:seq+1,seat,action:pack(proposal.action)});},
resync(){if(!host)requestResync("requested by the app");},
state:()=>state,seq:()=>seq,seat:()=>seat,isHost:()=>host,status:()=>status,
hash:()=>(state?hashOf():null),log:()=>log.slice(),stats:()=>({...stats}),lean:true,

clock:()=>clock,ms:tapped,

proof:()=>({head:theirs,drift:drift.slice()}),stand,hear,alone,rest,

back:()=>BK&&line?BK.find(line,seat):null,line:()=>line,wish:x=>{asked[x.to+"|"+x.at]=1;save();},

pending:()=>!!(host?proposal:inflight)||queued.length>0,

kept(){const x=host?proposal:inflight;return{log,out:x?{id:x.id,action:pack(x.action),s:x.s,d:x.d}:null,next:nextId,
began:clock&&clock.now&&began?{id:clock.now.id,at:Math.round((wall?wall():Date.now())-since(began)),...(o.rests?{ms:Math.round(since(began))}:{})}:null,head:theirs,...(BK?{asked:Object.keys(asked)}:{})};},
past:()=>past.splice(0),
snapshot(){throw new Error("net: a lean session never snapshots (its copy holds its own hidden cards)");},
load(st){if(seq)throw new Error("net: a lean session loads only before its first step");start=st;rewind();began=stamp0();}
};
}














function auditLean(o){
const unpack=o.unpack||(a=>a),H=o.hash,lc=o.leanCopy,common=o.common;
let g=o.truth,steps=0,k=null;
const hOf=()=>agreed(common,lc(g,0),k);
if(!g||!g.sides)return{ok:false,at:0,seat:null,why:"no match to replay"};
k=K.openClock(g,o.clock||{});
const BK=o.back||null;let L=BK?BK.newLine(g,k):null;
let last=0,chain="";

const trail=[{c:"",on:k.now?k.now.seat:null}];
for(const c of(o.log||[])){
if(!c||c.seq!==last+1)return{ok:false,at:c?c.seq:last+1,seat:c?c.seat:null,why:"the log skips from "+last+" to "+(c?c.seq:"?")};
if(g.over)return{ok:false,at:c.seq,seat:c.seat,why:"the log runs past the game's end"};
const a=unpack(c.action),no=BK&&BK.isBack(a)?BK.mayBack(L,c.seat,a):null;
const r=no?{error:no}:BK&&BK.isBack(a)?BK.at(L,a.to):timed(g,k,entryOf({...c,action:a}),o.reduce,true);
if(r.error)return{ok:false,at:c.seq,seat:c.seat,why:"the rules refuse it on the whole game: "+r.error};
g=r.state;k=r.clock;steps++;last=c.seq;if(BK)L=BK.entry(L,{...c,action:a},g,k);
if(o.chain){chain=o.chain.fold(chain,hOf());trail.push({c:chain,on:k.now?k.now.seat:null});}
else if(c.h&&c.h!==hOf())return{ok:false,at:c.seq,seat:c.seat,why:"the whole game parts from what both copies agreed"};
}
if(o.chain&&chain!==o.chain.want)return{ok:false,at:last,seat:null,why:"the whole game parts from what both copies agreed (the record's chain)"};

if(!g.over)return{ok:false,unfinished:true,at:last,seat:null,why:"the log stops before the game's end",trail};
if(o.mine){
const lv=o.level||(x=>x),m=o.mine;
if(H(lv(m.state,0))!==H(lv(lc(g,m.seat),0)))return{ok:false,at:last,seat:null,why:"this phone's own copy parts from the whole game"};
}
return{ok:true,steps,truth:g,trail};
}








function auditRecord(rec,d){
const fail=why=>({ok:false,at:0,seat:null,why});
let spec=null;
if(rec&&rec.rec!==d.L.RECORD_V)return fail("the record was written by another version of the game");
try{spec=d.L.recordSpec(rec);}catch(e){spec=null;}
if(!spec)return fail("the record does not rebuild a match");
if(d.commits&&(d.commits.seedC!==rec.seedC||!Array.isArray(d.commits.deckCs)||d.commits.deckCs[0]!==rec.deckCs[0]||d.commits.deckCs[1]!==rec.deckCs[1]))
return fail("the record's commitments are not the ones this match made");
if(d.commits&&Array.isArray(d.commits.pks)&&JSON.stringify(d.commits.pks)!==JSON.stringify(rec.pks))return fail("the record's keys are not the ones this match was played with");
if(rec.log.length>(d.maxSteps||20000))return fail("the record's log is longer than any game");
let g;
try{g=d.deal(spec);}catch(e){return fail("the record's match could not be dealt: "+(e&&e.message||e));}
const log=[];
for(let i=0;i<rec.log.length;i++){
const x=rec.log[i];
if(!Array.isArray(x)||!(x[0]===0||x[0]===1)||!x[1]||typeof x[1]!=="object"||x.length>4||
(x.length>2&&!(Number.isInteger(x[2])&&x[2]>=(x.length>3?0:1)&&x[2]<=LONGEST))||(x.length>3&&x[3]!==1))return{ok:false,at:i+1,seat:null,why:"the record's log is malformed"};
log.push({seq:i+1,seat:x[0],action:x[1],s:x[2],d:x[3]});
}
try{
return auditLean({truth:{...g,lean:true},log,reduce:d.reduce,common:d.common,leanCopy:d.leanCopy,hash:d.hash,clock:d.L.clockOf(spec.rules),back:d.back&&spec.rules&&spec.rules.back?d.back:null,
chain:{fold:d.L.chainStep,want:rec.chain}});
}catch(e){return fail("the replay could not run: "+(e&&e.message||e));}
}

return{PROTO,MSG,CHUNK,createSession,auditLean,auditRecord};
});
