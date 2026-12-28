





















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnUILine=factory();
})(typeof self !=="undefined"?self:this,function(){

const nap=ms=> new Promise(r=> setTimeout(r,ms));
function lineFor(x){
const{env,o,L,ranked}=x,F=env.DawnUIFriend||null,own=Math.random().toString(36).slice(2);

const second=typeof o.line==="function"?o.line():o.line||null;
const STILL=o.stillMs||30000;
const T={tries:12,dial:2500,reach:8,...(o.dialTries?{tries:o.dialTries}:{}),...(o.dialMs?{dial:o.dialMs}:{})};
let token=o.resume?o.resume.token:x.pair?x.pair.token:null,link=null,since=o.resume?Date.now():0,stuck=null,odd=0,offs=[],keep=null,over=false,pend=null;
let chair=o.resume?o.resume.srv||null:null;
const chairs={get:()=> chair,set:(k,v)=>{chair=v;}};
const pending=h=>{pend=h;if(x.at().dead){try{h.close();}catch(_){}}};


function opts(extra){
const srv=x.at().srv,tune=ranked?o.lineTune:o.tune,pipe=second&&second.pipe?second:null;
return{...(srv?{code:srv.code,id:env.DawnRoom.leanIdFor(srv.code)}:{code:o.code}),...(o.Peer?{Peer:o.Peer}:{}),...(tune?{tune}:{}),
...(pipe?{pipe:pipe.pipe,key:srv?srv.line():pipe.key}:{}),still:STILL,...extra,onHandle:pending};
}
const front=()=>{if(pend&&pend.wake&&!x.at().ch)pend.wake();};
const mint=()=>{token=L.newToken();if(x.pair)x.pair.token=token;if(F&&second)offs.push(F.onShow(env,front));return{token};};
const room=host=>{if(!host&&env.addEventListener){const hide=()=>{if(pend&&pend.bye&&!x.at().sess)pend.bye();};env.addEventListener("pagehide",hide);offs.push(()=> env.removeEventListener("pagehide",hide));}
return env.DawnRoom.open(opts({host,...(host?{...mint(),waits:true}:{}),onStatus:x.onLink}));};
async function first(){
const{host}=x.at(),extra=host?mint():{};
for(let i=0;;i++){
let up=false;
try{return await env.DawnRoom.open(opts({host,...extra,onStatus:s=>{if(s==="connected")up=true;if(up||(s !=="closed"&&s !=="error"))x.onLink(s);}}));}
catch(e){
try{if(e&&e.handle)e.handle.close();}catch(_){}
if(x.at().dead)return null;
if(!host&&e&&e.type==="peer-unavailable"&&i + 1 < T.tries){await nap(T.dial);if(x.at().dead)return null;continue;}
x.fault((e&&e.message)||"Could not reach the other phone.");return null;
}
}
}

const secrets=()=>{const{lob,seat,srv}=x.at();if(srv&&srv.line()&&env.DawnParley)return env.DawnParley.lineKeys(srv.line(),seat);
return x.pair?x.pair.keys()||x.pair.keys(L.lineKeys(lob,seat)):L.lineKeys(lob,seat);};
const back=()=> env.DawnRoom.open(opts({host:x.at().host,token,keep:secrets(),onStatus:x.onLink}));

async function seat(common){
for(let i=0;;i++){
try{const srv=await env.DawnServerTable.reclaim({...common,keep:chairs,lean:true});return{srv,said:await(o.resume.pre?srv.say({have:[0,1].map(i=> o.resume.pre.words[i===o.resume.seat?"own":"his"].length)}):srv.call({have:o.resume.net.log.length}))};}
catch(e){if(x.at().dead||(e&&e.why&&e.why !=="unavailable")||i + 1 >=T.reach)throw e;await nap(T.dial);}
}
}


function save(){
const{sess}=x.at();if(!keep||!sess||stuck==="elsewhere")return;
const g=sess.state();if(x.pair&&((g&&g.over)||x.pair.open()))return;
if(over||(!ranked&&g&&g.over))F.clear(env,ranked);else keep(sess.kept());
}
function done(){if(!ranked||over)return;over=true;if(keep&&stuck !=="elsewhere")F.clear(env,true);}
const head=()=>({code:ranked?x.at().srv.code:o.code,seat:x.at().seat,hero:o.hero,mate:o.mate||null,wire:env.DawnWire.WIRE_V,token,own});
function between(){const{lob}=x.at();if(F&&x.pair&&stuck !=="elsewhere")F.between(env,{...head(),rules:lob?lob.rules:o.rules,pair:x.pair.state()});}
function early(){const{ch,lob,seat}=x.at();if(ranked){if(ch&&ch.hold)ch.hold(secrets());return listen();}if(!x.pair.keys())x.pair.keys(L.draftKeys(lob,seat));else if(x.pair.tag())return listen();if(ch&&ch.hold)ch.hold(x.pair.keys());listen();}
const draft=pre=>{const{lob,key}=x.at();if(F&&stuck !=="elsewhere")F.early(env,{...head(),rules:lob.rules,key,...(ranked?{srv:chair}:{pair:x.pair.state()}),pre});};
const drop=()=>{if(F&&stuck !=="elsewhere")F.clear(env,ranked);};
let heldOn=false;
function hold(){
const{ch,lob,seat,deckSeed,key}=x.at(),had=x.pair?x.pair.keys():x.at().held,k=secrets();
if(F)keep=F.keeper(env,{...head(),deckSeed,key,lob:{...lob,deckRs:lob.deckRs?[null,null]:lob.deckRs},...(ranked?{srv:chair,words:x.words()}:{}),...(x.pair?{pair:x.pair.state(),said:x.said()}:{})});
save();
if(ch&&ch.hold&&!had)ch.hold(k);
listen();
}
function listen(){
if(heldOn)return;heldOn=true;
if(!ranked&&env.document&&env.document.addEventListener){env.document.addEventListener("visibilitychange",rest);offs.push(()=> env.document.removeEventListener("visibilitychange",rest));}
rest();
if(!env.addEventListener)return;
const on=(t,k,fn)=>{t.addEventListener(k,fn);offs.push(()=> t.removeEventListener(k,fn));},now=()=> x.at().ch,wake=()=>{const c=now();if(c&&c.wake)c.wake();};
on(env,"pagehide",()=>{const c=now();if(c&&c.bye)c.bye();});on(env,"pageshow",wake);on(env,"online",wake);
if(!F)return;
offs.push(F.onShow(env,wake));

on(env,"storage",e=>{if(e.key !==F.keyOf(ranked)||!e.newValue||x.at().dead)return;const s=F.kept(env,ranked);if(s&&s.code===(ranked?x.at().srv.code:o.code)&&s.own !==own){stuck="elsewhere";if(x.hush)x.hush();try{now().close();}catch(_){}}});
}



const rest=()=>{const{sess}=x.at();if(!ranked&&sess&&sess.rest)sess.rest(link !=="connected"||!!(x.asking&&x.asking())||!!(env.document&&env.document.hidden));};


function status(s){
link=s;since=s==="connected"?0:since||Date.now();rest();
const{ch,sess,dead,host,seat,deckSeed,shown}=x.at();
if(!sess||dead||s !=="connected")return;
odd=0;

if(!host)sess.join();
if(shown)try{if(x.again)x.again();else x.post("lobby",L.deckReveal(seat,deckSeed));}catch(e){}
}
function heard(e){
if(e.t==="refused-by-host"||e.t==="refused-peer"){if(ranked)odd=odd||Date.now();else stuck="old";}
else if(e.t==="joined"||e.t==="peer-joined"){odd=0;if(stuck==="old")stuck=null;}
else if(!ranked&&(e.t==="diverged"||e.t==="start-mismatch"))stuck="parted";
else if(e.t==="record"&&(e.state==="settled"||e.state==="disputed"||(e.state==="refused"&&!e.claim)))done();
}

const away=()=> odd||since;
return{first,room,back,seat,chairs,hold,save,done,status,heard,away,up:()=> link==="connected"&&!odd,stuck:()=> stuck,

gone:()=> !!(x.at().sess&&(stuck||(!ranked&&since&&Date.now()- since > 1500))),
rest,early,draft,between,drop,listen,release:()=>{pend=null;},
forget:()=>{if(F&&keep&&!x.pair&&stuck !=="elsewhere"&&(!ranked||over))F.clear(env,ranked);},
close:()=>{offs.splice(0).forEach(f=> f());if(pend&&pend !==x.at().ch)try{pend.close();}catch(e){}}};
}
return{lineFor};
});
