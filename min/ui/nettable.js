



(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnUINetTable=factory();
})(typeof self!=="undefined"?self:this,function(){

function tableOf(shared){
const{root,openDb,heroCardOf,preloadArt,savedBoard,watched}=shared;















const FRAME={JUDGE:"judge",LOBBY:"lobby",NET:"net"};
const THROWS=["rock","paper","scissors"];



function openNetworked(o0,env){
env=env||root;
const o={...o0};
let L=env.DawnLobby,N=env.DawnNet;
const server= /^server/.test(o.how);




const leanRk=o.how==="lean-join";
let host=o.how==="room-host",srv=null,settle=null;
let ruled=null,parted=false,line=null,told=!o.resume;
let build=o.build||(L?L.buildId(env.APP_VER,env.DATA_VER):null);

async function ready(){
if(!L||!N||!env.DawnRoom){
if(!env.DawnUILazy)throw Object.assign(new Error("this page cannot open a networked table"),{why:"unavailable"});
await env.DawnUILazy.load("net",env);
L=env.DawnLobby;N=env.DawnNet;
}
if(build==null)build=L.buildId(env.APP_VER,env.DATA_VER);
}
const heroes=Object.fromEntries(env.HEROES.map(h=>[h.k,h]));
const decks=Object.fromEntries(env.HEROES.filter(h=>env.DECKS[h.k]).map(h=>[h.k,env.DawnGame.parseDeck(env.DECKS[h.k])]));
const subs=new Set(),steps=new Set(),phs=new Set(),evs=new Set(),events=[];
let ch=null,seat=host?0:o.how==="room-guest"?1:null,lob=null,spec=null,sess=null,db=null;
const heroMemo={};



const lean=!server;

const friends=lean&&!leanRk,ruleOf=k=>lob&&lob.rules?lob.rules[k]:null;


let pair=o.pair||null,tag=null,ownWords=[],handed=false;

let hands=null,early=null;

let sat=false,held=false,dk=null;

let pl=null,pinK=null,front=!(o.manual&&o.manual.show);
const DR=()=>env.DawnDraft,drafts=()=>lean&&ruleOf("heroes")==="draft";

let tb=null;
const BK=()=>ruleOf("back")&&env.DawnBack||null;
const post=(chn,m)=>{if(ch)ch.send({ch:chn,m,...(tag?{a:tag}:{})});};
let deckSeed=null,revealed=false,key=null;




let audit=null,auditT=null,deckShown=false,unpackFn=null,dealt0=null;
const REVEAL_MS=o.revealMs||90000;
let phase="connecting",seedH=null,openK=null,boardK=null,sentSeed=false,reclaimed=o.how==="server-reclaim",lastState=null,dead=false;
const rand=o.rand;
const queue=[];


let linkSt=null,empty=false,lastWord=0;const lks=new Set();
const onSt=x=>{const had=linkSt;linkSt=x;if(x==="connected"){empty=false;lastWord=Date.now();}if(line)line.status(x);

if(x==="full"&&!sess&&!dead)return fault("that table is taken");
if(leanRk&&lob&&!sess&&!dead&&phase!=="fault"&&(x==="closed"||x==="error")&&!(pl&&pl.seated()))return fault("the other player left before the deal");


if(tag||held){if(x==="connected"&&!dead&&!(sess&&sess.log().length)){mine();try{post(FRAME.LOBBY,{t:"more"});}catch(e){}}}
else if(friends&&host&&ch&&!sess&&!dead&&!o.between){if(x==="waiting"&&lob){empty=lob.builds[1]!=null;lob=null;done();setPhase("connecting");}else if(x==="connected"&&had!=="connected")lobby();}if(hands&&x==="connected"&&had!=="connected")hands.tell(true);if(tb&&x==="connected"&&had!=="connected")tb.tell();lks.forEach(fn=>{try{fn(x);}catch(e){}});if(o.onStatus)o.onStatus(x);};

const manual={...(o.manual||{})},awaits=new Set(),rmFns=[];let side=false;
let waiting=null;
const holdFor=x=>{if(waiting===x)return;waiting=x;awaits.forEach(fn=>fn(x));};
const done=()=>{if(waiting!=null){waiting=null;awaits.forEach(fn=>fn(null));}};
const setPhase=p=>{if(phase===p)return;phase=p;phs.forEach(fn=>fn(p));};
const emit=e=>{if(line)line.heard(e);
if(e.t==="judge-parted")parted=true;else if(e.t==="record"&&e.claim)Promise.resolve().then(rule);
events.push(e);evs.forEach(fn=>fn(e));};
let faultWhy=null;
const fault=why=>{if(/^(won|lost) before/.test(faultWhy||""))return;faultWhy=why;emit({t:"fault",reason:why});setPhase("fault");};



const mine=()=>pl?pl.again():ownWords.forEach(m=>{try{post(FRAME.LOBBY,m);}catch(e){}});
const say=m=>{
const r=L.reduce(lob,m);
if(r.error&&!r.error.dup)return emit({t:"refused",reason:r.error.why});
if(!r.error)lob=r.state;lastWord=Date.now();
if(pl){pl.say(m);return step();}
if(friends)ownWords.push(m);
keepDraft();
try{post(FRAME.LOBBY,m);}catch(e){emit({t:"refused",reason:String(e&&e.message||e)});}
step();
};
const keepDraft=()=>{if(held&&(lob.draft||pl)&&!sess&&phase!=="fault")line.draft({lob,said:ownWords,...(pl?{words:pl.saved(),pinK}:{}),seedH,openK,boardK,deckSeed,sentSeed,revealed,dk});};

const signed=m=>{const r=L.reduce(lob,m);if(r.error){emit({t:"refused",reason:r.error.why});return false;}lob=r.state;lastWord=Date.now();keepDraft();step();return true;};

const met=m=>{if(m.t!=="hello"||m.v!==L.LOBBY_V)return "the two phones run different builds. Reload the page on both.";const s=L.reduce(lob,m).state;
return s.fault||(!host&&!L.ranksTo(s.rules)?"The other phone wants to play this ranked game without the clock. Leave and look for another.":null);};
const parley=saved=>env.DawnUIParley.table({env,srv,seat,key,L,P:env.DawnParley,HD:env.DawnHeads,lob:()=>lob,up:line.up,waiting:()=>waiting,dealing:()=>!!sess,wait:!front,saved,tune:o.parley,
post:f=>{if(ch)ch.send({ch:FRAME.LOBBY,...f});},met,hear:signed,keep:()=>keepDraft(),emit,fault:why=>fault(why),
seated(){if(!held&&!sess){held=true;if(!saved)line.early();keepDraft();}step();},
auto(){if(waiting==="throw")surface.throwNow(THROWS[Math.floor((rand?rand():Math.random())*3)%3]);else if(waiting==="seat")surface.callSeating("first");else if(waiting==="board")surface.siding(false);else if(waiting==="draft")surface.draftSay(DR().defaultFor(lob.draft,seat,[o0.hero]),true);},

over(r){if(settle)settle.stop();line.drop();done();fault((r.result&&r.result.winner===seat?"won":"lost")+" before the deal");}});
const hear=m=>{
if(m&&m.t==="more"){if(tag||held)mine();return;}
if(m&&m.t==="hello"&&m.v!==L.LOBBY_V)return fault("the two phones run different builds. Reload the page on both.");
const r=L.reduce(lob,m);
if(r.error&&!r.error.dup)emit({t:"refused",reason:r.error.why});
if(!r.error)lob=r.state;lastWord=Date.now();
if(!r.error)keepDraft();
step();
};

function step(){
if(dead||!lob||seat==null)return;
const st=L.stepOf(lob),me=seat;
if(st==="fault"){fault(lob.fault);return;}
if(sess){endgame();return;}
if(phase==="connecting")setPhase("lobby");
if(pl&&!pl.seated())return;
if(lob.draft&&lob.heroes[me]!=null)o.hero=lob.heroes[me];
if(st==="throw"&&friends&&drafts()&&!host&&manual.sit&&!tag&&!sat&&lob.seals[me]==null){holdFor("sit");return;}
if(st==="draft"){
const d=lob.draft;if(!held){held=true;line.early();keepDraft();}
if(dk&&DR().canOpen(d,me)){const k=dk;dk=null;return say(k);}
if(DR().stepOf(d).k==="open"||DR().waitingOn(d).indexOf(me)<0)return done();
if(manual.draft){holdFor("draft");return;}
surface.draftSay(DR().defaultFor(d,me,[o0.hero]),true);return;
}
if(reclaimed&&st!=="ready")return;
if(st==="hero"&&lob.heroes[me]==null){
if(lean&&!lob.rules)return;
if(friends&&!open().length)return fault("This table's rules allow no hero at all.");
if(friends&&!host&&manual.sit&&!tag){holdFor("sit");return;}
if(friends&&!host&&ruleOf("heroes")==="same"){if(lob.heroes[0]==null)return;o.hero=lob.heroes[0];}
return say(L.hero(me,wearing(o.hero)));
}
if(st==="throw"){
if(lob.seals[me]==null){
if(manual.throw&&ruleOf("first")!=="random"&&!drafts()){holdFor("throw");return;}
const pick=o.throwPick?o.throwPick(lob.round):THROWS[Math.floor((rand?rand():Math.random())*3)%3];
const k=L.throwSeal(me,lob.round,pick,rand);openK=k.open;return say(k.seal);
}
if(openK&&openK.round===lob.round&&L.canOpen(lob,me)){const k=openK;openK=null;return say(k);}
}
if(st==="seat"&&lob.winner===me&&lob.first==null){
if(manual.seat){holdFor("seat");return;}
return say(L.seating(me,o.chooser||"first"));
}
if(st==="board"&&lob.boards[me]==null){



if(lob.boardCs[me]==null){
if(side&&ruleOf("boards")!==false){holdFor("board");return;}
const b=ruleOf("boards")===false?env.DawnBuild.defaultBoard(heroes[o.hero],decks[o.hero],db):env.DawnBuild.boardFor(heroes[o.hero],decks[o.hero],db,savedBoard(env,o.hero));
const k=L.sideboard(me,b.gearIdx,b.cuts||{},rand,b.start);boardK=k.open;return say(k.seal);
}
if(boardK&&L.canOpenBoard(lob,me)){const k=boardK;boardK=null;return say(k);}
}


if(lob.lean&&lob.boards[me]!=null&&lob.deckCs[me]==null&&deckSeed==null){
const k=pinK||L.deckCommitMsg(rand,me,lob.boards[me],key&&key.pk);
if(srv&&!pinK){pinK=k;keepDraft();}
if(srv)return settle.pin(k,()=>{deckSeed=k.deckSeed;say(k.msg);});
deckSeed=k.deckSeed;return say(k.msg);
}

if(srv&&lob.lean&&lob.deckCs[0]!=null&&lob.deckCs[1]!=null&&!settle.verified())return settle.verify(step);

if(lob.seedC&&!sentSeed&&(server?lob.seedGs&&lob.seedGs[me]==null:!host&&lob.seedG==null)
&&!(lob.lean&&(lob.deckCs[0]==null||lob.deckCs[1]==null))){sentSeed=true;return say(L.seedAnswer(rand,me));}

if(lob.lean&&host&&lob.seedG!=null&&lob.seedH==null&&!revealed){revealed=true;return say(L.seedReveal(seedH,me));}
if(st==="ready")begin();
}


function lobby(){
seedH=openK=boardK=deckSeed=dk=null;sentSeed=revealed=sat=held=false;ownWords=[];done();
lob=L.newLobby({code:ch.code,judge:false,lean,pool:Object.keys(decks),...(tag?pair.terms():{})});
if(host){say(L.hello(0,build,lean,o.rules));const sc=L.seedCommitMsg(rand);seedH=sc.seedH;say(sc.msg);}
else say(L.hello(1,build,lean));
}

const open=()=>Object.keys(decks).filter(h=>ruleOf("ban").indexOf(h)<0);
let drawn=false;
function wearing(k){
if(lob.held&&lob.held[seat]!=null)return o.hero=lob.held[seat];
if(drawn||!friends||ruleOf("heroes")!=="random")return k;
const all=open();drawn=true;
return o.hero=all[Math.floor((rand?rand():Math.random())*all.length)%all.length];
}


async function meetLean(){
const c=await line.first();
if(!c)return;
if(dead){try{c.close();}catch(_){}return;}
ch=c;
if(!key)return fault("This browser cannot sign a ranked game. Open Dawnblade in Safari or Chrome and look for another game.");
lob=L.newLobby({code:srv.code,judge:false,lean:true,pool:Object.keys(decks)});pl=parley();

if(host){say(L.hello(0,build,true,o.rules||L.RANKED_RULES));const sc=L.seedCommitMsg(rand);seedH=sc.seedH;say(sc.msg);}
else say(L.hello(1,build,true));
ch.listen(onFrame);
}

function rule(){
const st=sess&&sess.state();if(ruled||!st||st.over||!srv)return;
const k=srv.rank(),r=k.result;if(!r&&!k.disputed)return;
ruled=r?{winner:r.winner,how:r.how}:{winner:null,how:"disputed"};
if(surface.timer)surface.timer.end();
tell();
}

function tell(){const g=surface.state();if(!told||!g||!g.over)return;finished(g.over);setPhase("ended");subs.forEach(fn=>fn(g));}


function finished(over){if(!pair||pair.open()||!over||!lob||handed)return;pair.finish({winner:over.winner,how:over.how,heroes:lob.heroes,chooser:lob.winner});line.between();}
const face={frame:f=>onFrame(f),status:x=>onSt(x),old:()=>tag,lobby:()=>(!!tag||held)&&!sess,

undone(){if(dead||handed)return;done();if(surface.timer)surface.timer.stop();line.between();setPhase("between");},

left(){line.drop();},
behind(e){if(ruled||!sess)return;setTimeout(()=>{const st=sess.state();if(dead||handed||ruled||!st||st.over)return;ruled=e;if(surface.timer)surface.timer.end();told=true;tell();},o.soon||env.DawnUIRound.SOON);}};
const newPair=saved=>{const p=env.DawnUIRound?env.DawnUIRound.make({seat,code:o.code,rules:o.rules||(o.resume&&(o.resume.rules||(o.resume.lob&&o.resume.lob.rules)))||null,saved}):null;if(p&&o.resume)p.token=o.resume.token;return p;};

function hand(more){
handed=true;pair.drop(face);line.release();line.close();if(auditT){clearTimeout(auditT);auditT=null;}if(surface.timer)surface.timer.stop();
return openNetworked({...o,resume:null,onStatus:null,hero:o.hero,rules:lob?lob.rules:o.rules,...more,pair},env);
}

function begin(){
if(lob.lean)return beginLean();
const spec0=host?L.matchSpec(lob,seedH):L.matchSpec(lob);
if(!spec0)return fault("The seed did not open its commitment — leave and open a new table.");
spec=spec0;
let m,g=null;
try{

m=env.DawnBuild.buildMatch(host?spec0:{...spec0,seed:"blind|"+spec0.seedC},{db,heroes,decks});

if(host)g=env.DawnJudge.newMatch({builds:m.builds,names:m.names,heroKeys:m.heroKeys,first:m.first,seed:m.seed,askPitch:[true,true]});
}catch(e){return fault("Could not deal the match: "+(e.message||e));}
preloadArt(env,db,m.builds,m.heroKeys);
const catalog=env.DawnWire.makeCatalog(m.builds.flatMap(b=>[...(b.deck||[]),...(b.gear||[]),...(b.startItem?[b.startItem.card]:[])]));
const names=m.names,heroKeys=m.heroKeys;
sess=N.createSession({
seat,host,referee:true,check:env.DawnInvariants.errors,reduce:env.DawnJudge.reduce,legal:env.DawnJudge.legal,seal:env.DawnJudge.seal,
catalog,build,state:host?g:null,
send:f=>ch&&ch.send({ch:FRAME.NET,m:f}),
onState:(st,info)=>{
if(info&&info.action&&lastState)steps.forEach(fn=>fn({seat:info.seat,action:info.action,prev:lastState,next:st}));
lastState=st;
if(st&&st.over)setPhase("ended");else if(phase==="lobby")setPhase("playing");
subs.forEach(fn=>fn(st));
},
onEvent:e=>emit(e)
});
surface.names=names;surface.heroKeys=heroKeys;
if(ch.setHave)ch.setHave(()=>sess.seq());
queue.splice(0).forEach(f=>sess.receive(f));
if(!host)sess.join();
lastState=sess.state();
setPhase("playing");
subs.forEach(fn=>fn(sess.state()));
}



function endgame(){
if(dead||!lob||!lob.lean||!sess||audit)return;
const st=sess.state();
if(!st||!st.over)return;
finished(st.over);
if(!deckShown&&deckSeed!=null){deckShown=true;return say(L.deckReveal(seat,deckSeed));}
if(lob.deckRs&&lob.deckRs[0]!=null&&lob.deckRs[1]!=null){if(auditT){clearTimeout(auditT);auditT=null;}return decide(runAudit());}
if(!auditT)auditT=setTimeout(()=>{auditT=null;
if(!audit&&!dead){decide({ok:false,forfeit:1-seat,why:"the other phone never opened its deck"});if(settle)settle.claim();}},REVEAL_MS);
}

function decide(r){
let record=null;
try{const st=sess.state();record=r.forfeit==null?L.leanRecord(lob,sess.log(),{match:srv?srv.code:(ch&&ch.code)||null,over:st&&st.over,turns:st&&st.turn}):null;}catch(e){record=null;}
audit=record?{...r,record}:r;emit({t:"audit",...audit});
if(settle&&record)settle.record(record,0,!r.ok);
}
function runAudit(){
try{
const sp=L.matchSpec(lob,{deckSeeds:lob.deckRs});
if(!sp)return{ok:false,at:0,seat:null,why:"the opened decks do not rebuild this match"};
const m=env.DawnBuild.buildMatch(sp,{db,heroes,decks});
const g=env.DawnJudge.newMatch({builds:m.builds,names:m.names,heroKeys:m.heroKeys,first:m.first,seed:m.seed,askPitch:[true,true]});
const V=env.DawnView;
const r=N.auditLean({back:BK(),truth:{...g,lean:true},log:sess.log(),reduce:env.DawnJudge.reduce,common:V.common,leanCopy:V.leanCopy,
hash:env.DawnWire.hash,clock:L.clockOf(lob.rules),level:V.level,unpack:unpackFn,mine:{seat,state:sess.state()}});
if(r.ok)return{ok:true,steps:r.steps};
return{ok:false,at:r.at,seat:r.seat,why:r.why};
}catch(e){return{ok:false,at:0,seat:null,why:"the audit could not run: "+(e.message||e)};}
}

function beginLean(back){
const spec0=L.matchSpec(lob,{seat,deckSeed});
if(!spec0)return fault("This phone's deck did not open its own commitment — leave and open a new table.");
spec=spec0;
let m,g;
try{
m=env.DawnBuild.buildMatch(spec0,{db,heroes,decks});
g=env.DawnJudge.newMatch({builds:m.builds,names:m.names,heroKeys:m.heroKeys,first:m.first,seed:m.seed,askPitch:[true,true]});
}catch(e){return fault("Could not deal the match: "+(e.message||e));}
if(pair&&!o.rules)pair.rules=lob.rules;
preloadArt(env,db,m.builds,m.heroKeys);
const C=env.DawnCards,V=env.DawnView;
const catalog=env.DawnWire.makeCatalog(m.builds.flatMap(b=>[...(b.deck||[]),...(b.gear||[]),...(b.startItem?[b.startItem.card]:[])]));

const pack=a=>a&&a.rv?{...a,rv:a.rv.map(r=>({...r,card:C.slimCard(r.card,db)}))}:a;
const unpack=a=>a&&a.rv?{...a,rv:a.rv.map(r=>({...r,card:C.fatCard(r.card,db)}))}:a;
unpackFn=unpack;dealt0=V.leanCopy(g,seat);
try{sess=N.createSession({
seat,host,lean:true,back:BK(),save:()=>line.save(),restore:back||null,reduce:env.DawnJudge.reduce,legal:env.DawnJudge.legal,seal:env.DawnJudge.seal,
wall:o.wall,rests:friends,stamp:env.DawnJudge.ownReveals,common:V.common,pack,unpack,catalog,build,state:dealt0,clock:L.clockOf(lob.rules),heads:env.DawnHeads?env.DawnHeads.of(lob,seat,key,env):null,
send:f=>post(FRAME.NET,f),
onState:(st,info)=>{
parted=false;
if(info&&info.action&&lastState)steps.forEach(fn=>fn({seat:info.seat,action:info.action,prev:lastState,next:st}));
lastState=st;
if(st&&st.over)setPhase("ended");else if(phase==="lobby")setPhase("playing");
if(hands)hands.tell();
subs.forEach(fn=>fn(st));
if(tb&&info&&info.action)tb.moved(info.seat,info.action);

if(surface.timer)Promise.resolve().then(surface.timer.look);

if(st&&st.over)Promise.resolve().then(endgame);
},
onEvent:e=>emit(e)
});}catch(e){if(back)throw Object.assign(new Error("the kept game no longer replays: "+(e.message||e)),{why:"old-save"});throw e;}
if(pl)pl.halt();
surface.names=m.names;surface.heroKeys=m.heroKeys;
if(ruleOf("open")&&env.DawnUIOpenHand){hands=env.DawnUIOpenHand.make({db,seat,state:()=>surface.view(),up:()=>linkSt==="connected",post:x=>{try{post("open",x);}catch(e){}}});if(early)hands.hear(early);}
if(ch&&ch.setHave)ch.setHave(()=>sess.seq());
if(BK()&&env.DawnUITakeBack)tb=env.DawnUITakeBack.make({sess,seat,rest:line.rest,post:x=>{try{post("back",x);}catch(e){}}});
line.hold();
if(settle)settle.watch();
const ck=L.clockOf(lob.rules);
if(env.DawnUIPair&&(ck.rope||ck.match))surface.timer=env.DawnUIPair.pair({env,sess,seat,resumed:!!back,every:o.every,judge:leanRk?()=>settle&&settle.court():null,parted:()=>parted,away:line.away,
foe:()=>surface.foeName||m.names[1-seat],fault:why=>emit({t:"clock-fault",reason:why})});
queue.splice(0).forEach(f=>sess.receive(f));
if(!host&&!back)sess.join();
lastState=sess.state();
if(hands)hands.tell(true);
setPhase("playing");
subs.forEach(fn=>fn(sess.state()));
}

function onFrame(f){
if(!f||typeof f!=="object"||dead)return;
if(f.ch===FRAME.JUDGE){
if(f.seat!=null&&seat==null){seat=f.seat;surface.seat=seat;lob=L.newLobby({code:f.code||(ch&&ch.code),judge:true});say(L.hello(seat,build));}
return;
}
if(f.ch==="open"){if(hands)hands.hear(f.m);else early=f.m;return;}
if(f.ch==="no"){if(friends&&!host&&!sess&&!tag)fault("your friend is not ready");return;}
if(f.ch==="back"){if(tb)tb.hear(f.m);return;}
if(f.ch===FRAME.LOBBY){if(pl)pl.take(f);else if(lob&&!leanRk)hear(f.m);return;}
if(f.ch===FRAME.NET){if(sess)sess.receive(f.m);else queue.push(f.m);}
}

const surface={
seat:seat==null?0:seat,pick:{get hero(){return o.hero;},how:o.how,mate:o.mate||null},names:[null,null],heroKeys:[o.hero,null],networked:true,server,
takeback:()=>tb,pair:()=>pair,tag:()=>tag,open:()=>hands?hands.now():null,onOpen:fn=>hands?hands.on(fn):()=>{},

next:hero=>{if(!pair||handed||!pair.begin())return null;const n=hand({between:false,...(hero?{hero}:{})});n.up=n.start();n.up.catch(()=>{});return n;},
pause:()=>{const n=hand({between:true});n.up=n.start();n.up.catch(()=>{});return n;},
phase:()=>phase,onPhase:fn=>{phs.add(fn);return()=>phs.delete(fn);},
lobby:()=>lob,code:()=>srv?srv.code:pair?pair.code:ch&&ch.code,

audit:()=>audit,

fault:()=>faultWhy,
channel:()=>srv?{...(ch||{}),code:srv.code,rank:srv.rank,lean:srv.lean}:ch,

link:()=>{try{if(server&&ch&&ch.status)return ch.status();}catch(e){}return linkSt;},
linkWhy:()=>{try{return ch&&ch.closedWhy?ch.closedWhy():null;}catch(e){return null;}},
onLink:fn=>{lks.add(fn);return()=>lks.delete(fn);},

forget:()=>{try{if(line)line.forget();if(ch&&ch.forget)ch.forget();}catch(e){}},


kept:()=>lean&&!!sess,stuck:()=>line?line.stuck():null,away:()=>!!line&&line.gone(),
past:()=>sess&&sess.past?sess.past():[],resumed:!!o.resume,


story:()=>lean&&sess&&dealt0&&surface.state().over?{seat,start:dealt0,over:surface.state().over,actions:(BK()?BK().effective(sess.log()):sess.log()).map(c=>({s:c.seat,a:unpackFn(c.action),...(c.s?{n:c.s}:{})}))}:null,
state:()=>{const st=sess?sess.state():null;return ruled&&st&&!st.over?{...st,over:ruled}:st;},

view:()=>sess&&(lob&&lob.lean&&env.DawnView?env.DawnView.reView(sess.state(),seat):sess.state()),
legal:a=>sess?env.DawnJudge.legal(sess.state(),a,seat):"the game has not begun",
holder:()=>sess&&!ruled?env.DawnJudge.waitingOn(sess.state()):null,
submit:a=>!sess?"the game has not begun":ruled?"the game is over":surface.timer?surface.timer.submit(a):sess.submit(a),
timer:null,
subscribe:fn=>{subs.add(fn);if(sess&&!told){told=true;Promise.resolve().then(tell);}return()=>subs.delete(fn);},
onStep:fn=>{steps.add(fn);return()=>steps.delete(fn);},

ranked:()=>{try{const c=srv||ch;return!!(c&&c.rank&&c.rank().ranked);}catch(e){return false;}},
suggest:()=>null,
events:()=>events.slice(),onEvent:fn=>{evs.add(fn);return()=>evs.delete(fn);},
heroArt:i=>null,

heroCard:i=>{const st=sess&&sess.state(),k=st&&st.sides&&st.sides[i]?st.sides[i].heroKey:null;
if(!k)return null;if(!(k in heroMemo))heroMemo[k]=heroCardOf(env,db,heroes,decks,k);return heroMemo[k];},

rules:()=>lob?lob.rules||null:host?o.rules||null:null,here:()=>!!(lob&&lob.builds[1-seat]!=null),

empty:()=>empty,owed:()=>lob&&!sess&&waiting==null&&(lob.draft||(lob.heroes[0]!=null&&lob.heroes[1]!=null))&&phase!=="fault"?Date.now()-lastWord:0,
sitDown(k){
if(waiting!=="sit")return "not waiting on you";
const how=ruleOf("heroes");
if(how==="draft"){sat=true;done();step();return null;}
if(how==="own"&&!heroes[k])return "no such hero";
if(how==="own"&&ruleOf("ban").indexOf(k)>=0)return "that hero is not allowed at this table";
if(how==="same"&&lob.heroes[0]==null)return "your friend has not chosen yet";
o.hero=how==="same"?lob.heroes[0]:how==="random"?wearing(k):k;
done();say(L.hero(seat,o.hero));return null;
},

draft:()=>lob&&lob.draft||null,
draftSay(x,auto){
const d=lob&&lob.draft;if(!d||sess||DR().waitingOn(d).indexOf(seat)<0)return "not waiting on you";
if(DR().stepOf(d).k==="open"||DR().legal(d,seat).indexOf(x)<0)return "not now";
done();
if(DR().stepOf(d).k==="choice"){const k=DR().chooseFor(seat,x,rand);dk=L.draftWord(k.open);say(L.draftWord(k.seal));return null;}
say(L.draftWord(DR().word(d,seat,x,auto)));return null;
},

show:()=>{front=true;if(pl)pl.show();},table:()=>pl,counts:()=>!!pl&&pl.counts(),other:()=>srv?srv.names()[1-seat]:null,
awaiting:()=>waiting,onAwait:fn=>{awaits.add(fn);return()=>awaits.delete(fn);},
throwNow(pick){
if(waiting!=="throw")return "not waiting on a throw";
if(THROWS.indexOf(pick)<0)return "a throw is rock, paper or scissors";
done();const k=L.throwSeal(seat,lob.round,pick,rand);openK=k.open;say(k.seal);return null;
},

siding(on){side=!!on;if(!side&&waiting==="board"){done();step();}},
callSeating(choice){
if(waiting!=="seat")return "not waiting on the seating call";
if(choice!=="first"&&choice!=="second")return "first or second";
done();say(L.seating(seat,choice));return null;
},
coin:()=>lob?{winner:lob.winner==null?null:lob.winner,first:lob.first==null?null:lob.first,throws:lob.throws?lob.throws.slice():[]}:null,

rematch:()=>ch&&ch.rematch?ch.rematch():null,
onRematch(fn){if(ch&&ch.onRematch)return ch.onRematch(fn);rmFns.push(fn);return()=>{const i=rmFns.indexOf(fn);if(i>=0)rmFns.splice(i,1);};},
askRematch(cancel){return ch&&ch.askRematch?ch.askRematch(cancel):Promise.reject(Object.assign(new Error("no rematch here"),{why:"no-rematch"}));},
async again(){
const r=surface.rematch();
if(!server||!r||!r.table)throw Object.assign(new Error("no rematch table"),{why:"no-rematch"});
surface.dispose();
return openNetworked({...o,how:"server-join",code:r.table},env).start();
},
status:()=>sess?sess.status():phase,
session:()=>sess,

async start(){
await ready();
env.DawnCards.setCDN(env.CDN);
db=openDb(env);
if(lean&&!o.resume&&env.DawnHeads)key=await env.DawnHeads.mint(env);
const common={onStatus:onSt,...(o.transport?{transport:o.transport}:{}),...(o.keep?{keep:o.keep}:{}),...(o.tune?{tune:o.tune}:{}),
...(o.sleep?{sleep:o.sleep}:{}),...(o.rand?{rand:()=>0.5}:{}),...(o.now?{now:o.now}:{}),have:()=>sess?sess.seq():undefined,code:o.code};
const old=why=>Object.assign(new Error(why),{why:"old-save"}),r=o.resume||null;
if(friends){host=pair||r?(seat=pair?pair.seat:r.seat)===0:host;if(seat==null)seat=host?0:1;surface.seat=seat;if(!pair&&(pair=newPair(r&&r.pair)))pair.set(face);}
if(lean)line=env.DawnUILine.lineFor({env,o,L,ranked:leanRk,pair,post,said:()=>tag||held?ownWords:[],asking:()=>!!tb&&tb.open(),at:()=>({ch,lob,seat,host,sess,dead,deckSeed,key,srv,held,shown:deckShown}),again:leanRk?()=>pl&&pl.again():null,words:()=>pl?pl.saved():undefined,onLink:pair?pair.status:onSt,fault,hush:()=>{if(settle)settle.stop();if(surface.timer)surface.timer.stop();}});
if(r&&(r.wire!==env.DawnWire.WIRE_V||(r.lob&&r.lob.v!==L.LOBBY_V)||(r.pre&&(r.pre.lob.v!==L.LOBBY_V||(r.pre.lob.builds[r.seat]||build)!==build))))throw old("the kept game is another version's");
let said=null;
if(leanRk){

if(r)({srv,said}=await line.seat(common));
else srv=await env.DawnServerTable.sitAt({...common,...(o.identity?{identity:o.identity}:{}),...(o.role?{role:o.role}:{}),keep:line.chairs,lean:true});
if(dead)return surface;
seat=srv.seat;surface.seat=seat;host=seat===0;
settle=env.DawnUISettle.line({srv,seat,L,K:env.DawnClock,lob:()=>lob,sess:()=>sess,up:line.up,back:!!r,match:()=>srv.code,
deckSeed:()=>deckSeed,fault,emit,tune:o.judge,words:()=>pl?pl.words():undefined,accuse:()=>pl&&pl.accuse(),dealt:()=>pl?pl.dealt():{ok:true},settled:x=>pl.answer(x)});
}
if(r&&r.pre&&leanRk){

({lob,seedH,openK,boardK,pinK,deckSeed,sentSeed,revealed,dk}=r.pre);key=r.key;held=true;
pl=parley(r.pre.words);pl.show();setPhase("lobby");pl.answer(said);if(phase==="fault")return surface;
pl.resume();keepDraft();
const c=await line.back();if(dead){try{c.close();}catch(_){}return surface;}
ch=c;linkSt=linkSt||"reconnecting";ch.listen(onFrame);line.listen();pl.again();step();
}else if(r&&r.pre){

({lob,said:ownWords,seedH,openK,boardK,deckSeed,sentSeed,revealed,dk}=r.pre);key=r.key||null;tag=pair.tag();held=true;o.rules=r.rules;
keepDraft();
const c=await line.back();if(dead){try{c.close();}catch(_){}return surface;}
ch=pair.ch=c;linkSt=pair.link();setPhase("lobby");c.listen(pair.route);line.listen();step();
}else if(o.between||(r&&!r.lob)){

setPhase("between");if(r)o.rules=r.rules;
if(!pair.ch){const c=await line.back();if(dead){try{c.close();}catch(_){}return surface;}pair.ch=c;}
ch=pair.ch;linkSt=pair.link();if(!r)pair.set(face);else ch.listen(pair.route);line.listen();line.between();
}else if(o.pair){
ch=pair.ch;tag=pair.tag();linkSt=pair.link();lobby();pair.set(face);
}else if(r){

seat=r.seat;surface.seat=seat;host=seat===0;lob=r.lob;deckSeed=r.deckSeed;key=r.key||null;tag=pair?pair.tag():null;ownWords=r.said||[];held=!!lob.draft;
if(leanRk&&r.words)pl=parley(r.words);
beginLean(r.net);
if(phase==="fault")throw old(faultWhy);
if(said&&said.refused!=="not-dealt")settle.heard(said);
const c=await line.back();
if(dead){try{c.close();}catch(_){}return surface;}
ch=c;if(pair){pair.ch=c;c.listen(pair.route);}else ch.listen(onFrame);endgame();
}else if(leanRk){meetLean();
}else if(server){
const ST=env.DawnServerTable,f=o.how==="server-create"?ST.startTable:o.how==="server-reclaim"?ST.reclaim:ST.sitAt;


ch=await f({...common,...(o.identity?{identity:o.identity}:{}),...(o.role?{role:o.role}:{})});
rmFns.splice(0).forEach(fn=>ch.onRematch&&ch.onRematch(fn));
ch.listen(onFrame);
}else{
ch=await line.room(host);
if(dead){try{ch.close();}catch(_){}return surface;}
if(pair)pair.ch=ch;
lobby();
ch.listen(pair?pair.route:onFrame);
}
return surface;
},
dispose(){
if(hands)hands.stop();if(tb)tb.stop();
if(handed||dead){dead=true;return;}
if(pl){if(pl.counts()&&!(line&&line.stuck())){pl.quit();line.drop();}pl.stop();}
dead=true;

if(friends&&host&&!sess&&!tag&&!held&&ch&&surface.here()){const c=ch;try{c.send({ch:"no"});}catch(e){}ch=null;if(line)line.release();setTimeout(()=>{try{c.close();}catch(e){}},300);}

if(pair&&(pair.open()||((tag||held)&&!sess))){const c=pair.ch||ch;pair.leave(held);ch=null;if(line){line.release();line.drop();}if(c)setTimeout(()=>{try{c.close();}catch(e){}},300);}
if(line)line.close();if(auditT){clearTimeout(auditT);auditT=null;}if(settle)settle.stop();if(surface.timer)surface.timer.stop();try{ch&&ch.close();}catch(e){}setPhase("closed");}
};
watched(surface,env);
return surface;
}

return openNetworked;
}
return{make:tableOf};
});
