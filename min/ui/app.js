



















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIApp=factory(root);
})(typeof self !=="undefined"?self:this,function(root){




const EARLY= /^(f1|sel|who|fail|about)$/;
let arrived=!(root.document&&root.document.readyState==="loading");
const onArrive=[];
if(!arrived)root.document.addEventListener("DOMContentLoaded",()=>{arrived=true;onArrive.splice(0).forEach(f=> f());});

const whole=()=> !!(root.DAWN_POOL&&root.DawnJudge&&root.DawnSparring&&root.DawnLocal&&root.DawnUITable&&root.DawnUIAnnounce&&root.DawnUIMenu);

let current=null,director=null,audioOn=false,curPager=null,warmed=null;

function dir(){
if(director)return director;
const D=root.DawnUIDirector;
if(!D)return null;
director=D.create({root:root.document,speed:root.DawnUIFlow.store(root.DawnUIFlow.K_SPEED)||"standard"});
if(root.DawnUITune)root.DawnUITune.apply(director);
return director;
}
function sound(){
if(audioOn||!root.DawnUIAudio)return;
audioOn=true;
try{root.DawnUIAudio.init();}catch(e){}
}


function Dealing(p){
const html=root.htmPreact.html,K=root.DawnUIFlow;
return html`<div class="scr dealing" data-b="dealing"><div class="frame"><p role="status">Shuffling up the decks…</p>
    ${p.onBack?html`<div class="foot"><${K.Thumb} onBack=${p.onBack}/></div>`:null}</div></div>`;
}

function Failed(p){
const html=root.htmPreact.html;
return html`<div class="stage fail" data-state="failed">
    <div class="failbox"><b>The table could not be dealt.</b><p>${p.why}</p><a class="classic" href="play.html">Try again</a></div>
  </div>`;
}


const newSeed=()=> String(Math.floor(Math.random()* 1e9));
function fromQuery(search){
const K=root.DawnUIFlow,q=new URLSearchParams(search||""),cat=K.catalog;
const last=K.readLast()||{},has=k=> !!cat.byKey(k);
const hero=has(q.get("hero"))?q.get("hero"):has(last.hero)?last.hero:cat.list()[0].k;
const foe=has(q.get("foe"))&&q.get("foe")!==hero?q.get("foe"):has(last.foe)&&last.foe !==hero?last.foe:cat.draw(hero);
const urlFirst=q.get("first")==="1"?1:q.get("first")==="0"?0:null;
const base={screen:"f1",hero,foe,kind:"ai",seed:newSeed(),choice:null,urlFirst,mode:"hero",game:0,v:q.get("v")||"phone",
peek:q.get("peek")||null,ctx:null,fixedFoe:null,from:null,sheet:q.get("sheet")||null,query:null,menu:false,rules:false,session:null,pre:null,net:null,netErr:null,typical:null,roomCode:null,pace:q.get("pace"),join:String(q.get("join")||"").trim().toUpperCase()||null,guest:false};
const sc=q.get("screen");
if(/^f[1-4]$|^f9$|^c[1-8]$|^sel$|^who$|^about$/.test(sc||""))return{...base,screen:sc,...(sc==="sel"?{selStep:q.get("step")||"hero"}:{})};

if(/^[A-Z0-9]{4}$/.test(base.join||""))return{...base,screen:"f3",kind:"phones"};
if(q.has("hero")||q.has("foe")||q.has("seed")||sc==="table")
return{...base,screen:"table",query:Object.fromEntries(q.entries()),game:1};
return base;
}


const peerSeam=()=> root.__dawnPeer?{Peer:root.__dawnPeer}:{};
const MANUAL={throw:true,seat:true};


let finder=null;
function stopFinder(){if(finder){try{finder.cancel();}catch(e){}finder=null;}}

const serverDoor=()=>{const ST=root.DawnServerTable;return{transport:ST.defaultTransport(root.SERVER_TABLE,root),identity:ST.defaultIdentity(root.SERVER_TABLE,root.DawnUISession.pageStore(root),root)};};



const SEAT_MAX_AGE=3 * 24 * 3600 * 1000;
function savedSeat(r){
r=r||root;
try{
const ST=r.DawnServerTable,ls=r.localStorage,names=[];
if(!ST||!ST.savedSeats||!ls)return null;
for(let i=0;i < ls.length;i++){const k=ls.key(i);if(/^dawnblade\.srv\.[A-Z0-9]+$/.test(k||""))names.push(k.slice("dawnblade.".length));}
return ST.savedSeats(r.DawnUISession.pageStore(r),names,Date.now(),SEAT_MAX_AGE)[0]||null;
}catch(e){return null;}
}
let rejoinGen=0,linkGone=false;

function rejoinWords(why,code){
if(why==="no-table")return{title:"That table is gone",text:"Table " + code + " closed while you were away. It is not coming back.",dim:true};
if(why==="taken")return{title:"Your seat was taken",text:"Another phone has claimed your seat at table " + code + ".",dim:true};
if(why==="auth")return{title:"That seat is not yours now",text:"Table " + code + " no longer knows this phone's seat.",dim:true};
return{title:"The server did not answer",text:"Your seat at table " + code + " is kept. Check your connection, then try again.",dim:true,again:true};
}

function wear(){
const A=root.DawnUIAudio,get=k=> root.DawnUIFlow.store(k),v=parseFloat(get("dawnui.audio.volume"));
if(A){A.setMuted(get("dawnui.audio.muted")==="1");if(isFinite(v))A.setVolume(v);}
if(director)director.speed(get(root.DawnUIFlow.K_SPEED)||"standard");
if(root.DawnUITune)root.DawnUITune.apply(director);
}

const RANKED_KEY="crescendo.ranked";
const readRanked=()=>{try{return root.DawnUISession.pageStore(root).get(RANKED_KEY,false)===true;}catch(e){return false;}};
const saveRanked=v=>{try{root.DawnUISession.pageStore(root).set(RANKED_KEY,!!v);}catch(e){}};


const leanRanked=()=>{try{return !/[?&]lean=0(&|$)/.test(String(root.location&&root.location.search||""));}catch(e){return true;}};
function startFinder(hero,ranked,hooks){
const ST=root.DawnServerTable,S=root.DawnUISession,door=serverDoor(),lean=!!ranked&&leanRanked();
finder=root.DawnUIFlow.findOpponent({

seek:q=> ST.seek(door,{...q,ranked,...(lean?{lean:true}:{})}),

open:(table,matched)=> S.openNetworked({how:lean?"lean-join":"server-join",code:table,hero,manual:MANUAL,...door,...(lean?peerSeam():{}),keep:S.pageStore(root),...(matched?{}:{role:"creator"}),tune:{pollMs:20000,fallbackMs:2000}},root).start(),
setTimer:(f,ms)=> setTimeout(f,ms),clearTimer:h=> clearTimeout(h)
},hooks);
}






function holdHistory(r,h,pager){
const H=r.history;
if(!H||!H.pushState)return()=>{};
const push=kind=>{try{H.pushState({dawn:kind},"");return true;}catch(e){return false;}};
h.sentinel=push("table");
const pop=()=>{
if(h.skip > 0){h.skip--;return;}
if(h.mat){h.mat=false;if(pager.go)pager.go("table","pop");return;}
if(h.sentinel&&!h.over)push("table");
else h.sentinel=false;
};
r.addEventListener("popstate",pop);
return()=>{
r.removeEventListener("popstate",pop);
const n=(h.sentinel?1:0)+(h.mat?1:0);
h.sentinel=h.mat=false;
if(n&&H.state&&H.state.dawn){try{H.go(-n);}catch(e){}}
};
}

function pageHistory(r,h,id,how){
const H=r.history;
if(!H||!h.sentinel)return;
if(id !=="table"&&!h.mat){try{H.pushState({dawn:"mat"},"");h.mat=true;}catch(e){}}
else if(id==="table"&&h.mat&&how !=="pop"){h.mat=false;h.skip++;try{H.back();}catch(e){h.skip--;}}
}








function holdFlow(r,f){
const H=r.history;
if(!H||!H.pushState)return{sync:()=>{},off:()=>{}};
const flow=sc=> sc !=="table"&&sc !=="f1";
const tok=String(Math.random()).slice(2),ours=st=> !!(st&&st.dawn==="flow"&&st.id===tok);
const sync=()=>{
const sc=f.screen();
if(flow(sc)&&!f.held){try{H.pushState({dawn:"flow",id:tok},"");f.held=true;}catch(e){}}
else if(sc==="f1"&&f.held){f.held=false;f.skip++;try{H.back();}catch(e){f.skip--;}}
};
const pop=e=>{
if(f.skip > 0){f.skip--;return;}
const sc=f.screen();
if(sc==="table"||ours(H.state))return;
if(!f.held)return;
f.held=false;
const d=r.document,b=d&&d.querySelector('.scr [aria-label="Back"]');
if(b&&!b.disabled)b.click();
r.setTimeout(sync,0);
};


const esc=e=>{if(e.key !=="Escape"||e.repeat)return;const d=r.document,on=d.activeElement;
if(on&& /^(INPUT|TEXTAREA)$/.test(on.tagName))return on.blur();
r.setTimeout(()=>{if(e.defaultPrevented||f.screen()==="table")return;
const b=d.querySelector('.scr [data-b="reader"]')||d.querySelector('.scr [data-b="scrim"]')||[...d.querySelectorAll('.scr [aria-label="Back"]')].pop();
if(b&&!b.disabled)b.click();},0);};
r.addEventListener("popstate",pop);r.addEventListener("keydown",esc);
return{sync,off:()=>{r.removeEventListener("popstate",pop);r.removeEventListener("keydown",esc);}};
}


function TableScreen(p){
const P=root.htmPreact,html=P.html,useState=P.useState,useEffect=P.useEffect,useRef=P.useRef;
const K=root.DawnUIFlow,Pad=root.DawnUIPad,A=root.DawnAnnounce;
const made=useState(()=>{try{return{s:p.session||root.DawnUISession.openLocal({query:p.query})};}catch(e){return{err:e};}})[0];
const s=made.s;
const pad=useRef(null),log=useRef([]),conceded=useRef(!!(p.ended&&p.ended.conceded)),aq=useState(null),unclear=aq[0],setUnclear=aq[1];
const tick=useState(0),bump=()=> tick[1](n=> n + 1);
const ov=useState({menu:false,pad:false}),over=ov[0],setOver=ov[1];
const st=useState({over:p.ended?p.ended.over:null,think:false}),live=st[0],setLive=st[1];
const dr=useState(false),dropped=dr[0],setDropped=dr[1];

const lk=useState(null),link=lk[0],setLink=lk[1];
const rc=useState({busy:false,note:null}),reco=rc[0],setReco=rc[1];
const ask=useState(null),asking=ask[0],setAsking=ask[1];
const rk=useState(p.ended?p.ended.saved:null),rec=rk[0],setRec=rk[1],recorded=useRef(!!p.ended),cancelRec=useRef(null);
const ctx=p.ctx||null,CP=root.DawnUICircuitPlay;

const TP=root.DawnUITips,tut=!!(ctx&&ctx.kind==="tutorial"&&TP&&s&&!s.networked);
const tutHero=tut?(s.heroKeys&&s.heroKeys[0])||ctx.hero:null;
const pr=useState(()=> tut&&!(s&&s.resumed)&&!TP.tutored(tutHero)),primer=pr[0],setPrimer=pr[1];
const tq=useRef(null),tmem=useRef({}),tk=useState(null),tipK=tk[0],setTipK=tk[1];
if(tut&&!tq.current)tq.current=TP.queue({off:ctx.tips===false,hero:s.heroCard?s.heroCard(s.seat===1?1:0):null});



const coachable=!!(s&&!s.networked&&!(ctx&&ctx.kind==="daily"));
const cs=useState(()=> tut||K.store(K.K_COACH)==="1"||!!(p.query&&p.query.coach==="1")),coachOn=cs[0],setCoach=cs[1];
const setCoachOn=on=>{setCoach(on);if(!tut)K.store(K.K_COACH,on?"1":"0");};


const tt=useRef(null),covered=useRef(false);
const showTip=now=>{
clearTimeout(tt.current);const h=tq.current.head(),d=dir();
if(h&&s.pick&&s.pick.pace < 0&&(now !==true||(d&&d.depth&&d.depth()> 0))){tt.current=setTimeout(()=> showTip(true),120);return;}
setTipK(x=> !h||x===h||!(s.pick&&s.pick.pace < 0)?h:tq.current.fresh(TP.detect(s.state(),me,{})));
};
const tipsNow=()=>{if(!tut||!tq.current)return;try{tq.current.feed(TP.detect(s.state(),me,tmem.current));}catch(e){}showTip();};

const bt=useRef(null),telling=useRef(false),f1=useRef(null);
const showBoth=told=>{const d=dir();telling.current=true;clearTimeout(bt.current);
if(s.pick.pace < 0&&(!told||(d&&d.depth&&d.depth()> 0))){bt.current=setTimeout(()=> showBoth(true),120);return;}
setBoth(true);};
const timer=useRef(null);
const pager=useRef({}).current,hist=useRef({sentinel:false,mat:false,skip:0,over:false}).current;


const jot=step=>{try{A.say(step,s.seat).forEach(l=>{if(l.k !=="life"&&l.k !=="again")log.current.push({head:l.head,sub:l.sub||""});});}catch(e){}};
const me=s&&s.seat===1?1:0,rel=i=> i==null?null:i===me?0:1;
if(s&&!pad.current){

const was=s.past?s.past():[],g=was.length?was[0].prev:s.state();
pad.current=Pad.empty([g.sides[me].hp,g.sides[1 - me].hp]);
was.forEach(x=>{pad.current=Pad.record(pad.current,x,me);jot(x);});
}


const AG=root.DawnUIAgain,ag=ctx&&ctx.kind==="again"&&AG&&p.again?p.again:null,tr=useRef(null),bo=useState(false),both=bo[0],setBoth=bo[1];
if(ag&&!tr.current)tr.current=AG.track(ag.d);
const at=(r,ended)=> root.DawnUISession.openLocal({query:{...(p.pace !=null?{pace:p.pace}:{}),...(s.pick.search?{}:{search:"0"})},resume:r,apart:true,ended},root);
const seatAt=to=>{try{exit(to());}catch(e){exit({screen:"fail",why:String(e&&e.message||e)});}};
const tryAgain=(home,d)=> seatAt(()=>({screen:"table",session:at(root.DawnUIAgain.cut(home.rec,d.i)),ctx:{kind:"again"},again:{home,d}}));
const goBack=()=> seatAt(()=>{const h=ag.home,line=AG.triedLine(tr.current,ag.d,s.state(),names[1]);
return{screen:"table",session:at(h.rec,true),ctx:h.ctx,ended:{...h,at:ag.d.i,tries:{...h.tries,...(line?{[ag.d.i]:line}:{})}}};});
useEffect(()=>{
if(!s)return;
current=s;curPager=pager;
const off1=s.onStep(step=>{
pad.current=Pad.record(pad.current,step,me);

if(s.save)try{s.save(ctx);}catch(e){}
jot(step);
if(ag)tr.current.step(step);
bump();
});
const off2=s.subscribe(state=>{
clearTimeout(timer.current);
if(!state)return;
if(state.over){

try{if(s.forget)s.forget();}catch(e){}
if(s.save)root.DawnUISession.clearSave(root);
setLive({over:state.over,think:false});
if(tut){try{tq.current.commit();TP.markTutored(tutHero);}catch(e){}setTipK(null);}

if(!recorded.current&&CP&&root.DawnCircuit){
recorded.current=true;
try{const m=CP.finish(s,state.over,ctx,{update:setRec});cancelRec.current=m.cancel||null;setRec(m);}catch(e){}
}
return;
}
setLive(x=> x.think||x.over?{over:null,think:false}:x);
if(ag&&tr.current.see(state))showBoth(false);
tipsNow();

timer.current=setTimeout(()=>{if(!s.state().over&&s.holder()===1 - s.seat)setLive(x=>({...x,think:true}));},600);
});

const off3=s.onPhase?s.onPhase(ph=> setDropped(K.netStage(s)==="drop")):null;
const look=()=>{setDropped(K.netStage(s)==="drop");setLink(s.link?s.link():null);};
const poll=s.networked?setInterval(look,500):null;
if(tut)TP.loadCR(bump);
if(s.waitWhile)s.waitWhile(()=> covered.current||telling.current||!!(tut&&tq.current&&tq.current.head()));
if(!s.networked&&!primer&&!p.ended)s.start();
const unhold=holdHistory(root,hist,pager);
return()=>{unhold();off1();off2();if(off3)off3();if(poll)clearInterval(poll);clearTimeout(timer.current);clearTimeout(tt.current);clearTimeout(bt.current);if(s.waitWhile)s.waitWhile(null);if(cancelRec.current)cancelRec.current();s.dispose();if(current===s){current=null;curPager=null;}};
},[]);
if(!s)return html`<${Failed} why=${String(made.err&&made.err.message||made.err)}/>`;

hist.over=!!live.over;covered.current=!!(over.menu||over.pad);
const heroName=k=> K.catalog.byKey(k)?K.firstName(K.catalog.byKey(k).n):null;
const names=["You",heroName(s.heroKeys[1])||s.names[1]||"They"];
const first=rel(s.state().firstPlayer !=null?s.state().firstPlayer:s.pick&&s.pick.first !=null?s.pick.first:0);
const turn=s.state().turn|0;
const firstOf=()=> f1.current||(f1.current=AG.firstMark(ag.home.rec,AG.untilOf(ag.d)));
const endOf=(o,q)=>({over:o,turn:q.turn,life:Pad.finals(q)});
const shut=()=> setOver({menu:false,pad:false});
const openMenu=()=>{if(!live.over)setOver({menu:true,pad:false});};
const openPad=()=>{if(!live.over)setOver({menu:false,pad:true});};
const concede=()=>{conceded.current=true;shut();s.submit({t:"concede"});};


const railOn=coachable&&!primer&&!live.over&&!over.menu&&!over.pad;
let call=null;

const open=!!(ag&&!tr.current.act&&s.holder()===me);
if(railOn&&coachOn&&!open&&root.DawnSparring&&s.holder()===me){try{call=root.DawnSparring.explain(s.state(),me,{search:true});}catch(e){call=null;}}
const exit=to=>{p.onExit(to);},homeOf=res=>({ctx,rec:(p.ended&&p.ended.rec)||s.replay(),res,over:live.over,conceded:conceded.current,saved:rec,pad:pad.current,tries:(p.ended&&p.ended.tries)||{}});



const srvLive=!!(s.networked&&s.server&&!live.over);
const linkGone=srvLive&&link==="closed";
const linkBad=srvLive&&!linkGone&&(link==="reconnecting"||link==="unavailable");
const canRe=!!(s.networked&&!s.server&&s.canRejoin&&s.canRejoin());
const reconnect=()=>{
setReco({busy:true,note:null});
s.rejoin().then(()=>{s.dropped=false;setDropped(false);setReco({busy:false,note:null});},
e=> setReco({busy:false,note:String((e&&e.message)||e)}));
};

const kind=K.rematchKind(s);
const rematch=()=>{
if(kind==="local"){try{const next=s.rematch();exit({screen:"f4",pre:next,kind:"ai",hero:s.pick.hero,foe:s.pick.foe,ctx:ctx&&(ctx.kind==="camp"||ctx.kind==="tutorial")?ctx:null,fixedFoe:null});}catch(e){exit({screen:"f2"});}return;}
if(kind==="none")return exit({screen:"f2"});
setAsking(true);
const go=()=> s.again().then(next=> exit({screen:"f4",net:next,kind:"online",hero:s.pick.hero}),()=> setAsking(false));
const r=s.rematch&&s.rematch();
if(r&&r.table)return go();
s.onRematch(x=>{if(x&&x.table)go();});
s.askRematch().then(x=>{if(x&&x.state==="ready")go();},()=> setAsking(false));
};
return html`<div class=${"tablewrap" +(over.menu?" mopen":"")} style="display:contents">
    <${root.DawnUITable.Live} session=${s} director=${dir()} onMenu=${openMenu} onPad=${openPad} point=${call&&call.action&&call.action.uid !=null?call.action.uid:null} coach=${railOn&&open?{call:AG.asCall(ag.d)}:call&&!tipK?{call,log:tut?()=> setOver({menu:"log",pad:false}):null}:null} pager=${pager} onPage=${(id,how)=> pageHistory(root,hist,id,how)} paused=${!!(over.menu||over.pad||live.over||dropped||linkBad||linkGone||(tut&&primer)||both)}/>
    <div class="stage fl ov" data-b="overlay"><${K.Sprite}/>
      ${tut&&primer?html`<${TP.Primer} name=${(K.catalog.byKey(tutHero)||{}).n||names[0]} cls=${(K.catalog.byKey(tutHero)||{}).cls||""} plan=${(TP.plan(tutHero)||{}).plan} mn=${(TP.plan(tutHero)||{}).mn} onStart=${()=>{setPrimer(false);s.start();}}/>`:null}
      ${tut&&!primer&&tipK&&!live.over&&!over.menu&&!over.pad?html`<${TP.TipCard} key=${tipK} k=${tipK} hero=${s.heroCard?s.heroCard(me):null} hand=${s.state().sides[me].hand} onDone=${()=>{tq.current.done();showTip(true);}} onOff=${()=>{tq.current.off();setTipK(null);}}/>`:null}
      ${over.menu&&!live.over?html`<${K.Menu} session=${s} director=${dir()} daily=${!!(ctx&&ctx.kind==="daily")} again=${ag?{back:goBack}:null} log=${log.current} view=${over.menu==="log"?"log":null}
        coach=${coachable?{on:coachOn,set:setCoachOn}:null} tips=${tut?{off:()=>{tq.current.off();setTipK(null);}}:null} onClose=${shut} onConcede=${concede}/>`:null}
      ${over.pad&&!live.over?html`<${Pad.PadSheet} pad=${pad.current} names=${names} first=${first} turn=${turn} onClose=${shut}/>`:null}
      ${both&&!live.over?html`<${AG.Both} d=${ag.d} t=${tr.current} foe=${names[1]} first=${firstOf()} onOn=${()=>{telling.current=false;setBoth(false);}} onAgain=${()=> tryAgain(ag.home,ag.d)} onBack=${goBack}/>`:null}
      ${live.think&&!tipK&&!both&&!live.over&&!over.menu&&!over.pad?html`<${K.Thinking} name=${names[1]}/>`:null}
      ${linkGone?html`<${K.Waiting} v="quiet" busy=${false} title="The table closed" text="The table or this phone's seat at it is gone. Nothing more can be played here." leaveLabel="Back to the title" onLeave=${()=> exit({screen:"f1"})}/>`
:linkBad?html`<${K.Waiting} v="quiet" title="Your connection dropped" busyLabel="Reconnecting" text="The table is holding your seat. What you do now waits on this phone and goes through the moment the table answers. If it does not come back, leave for now: your table is offered again from the title." leaveLabel="Leave for now" onLeave=${()=> exit({screen:"f1"})}/>`
:dropped&&!live.over?(canRe
?html`<${K.Waiting} v="quiet" title="Connection lost" busyLabel=${reco.busy?"Reconnecting":"Waiting"} busy=${reco.busy}
              text=${reco.note?"Could not reconnect: " + reco.note + " Try again, or leave the table.":"This phone lost its link to " + names[1]+ "'s phone. Reconnect to pick the game up where it stands, if their phone is still at the table."}
              onRetry=${reconnect} retrying=${reco.busy} retryLabel=${reco.note?"Try again":"Reconnect"} onLeave=${()=> exit({screen:"f1"})}/>`
:html`<${K.Waiting} v="quiet" name=${names[1]} onLeave=${()=> exit({screen:"f1"})}/>`):null}
      ${live.over?html`<${K.Result} key="result" director=${dir()} pad=${pad.current} names=${names} first=${first} turn=${turn} winner=${rel(live.over.winner)} heroes=${s.heroKeys?[s.heroKeys[me],s.heroKeys[1 - me]]:null} how=${live.over.how} conceded=${conceded.current} saved=${rec} back=${!!p.ended} beside=${ag?ag.home.pad:null} fork=${ag?ag.d.turn:null}
        rematchLabel=${kind==="none"?"New table":asking?"Asking " + names[1]+ "…":"Rematch"} rematchBusy=${!!asking}
        extra=${ag?AG.kit({first:endOf(ag.home.over,ag.home.pad),now:endOf(live.over,pad.current),foe:names[1],onAgain:()=> tryAgain(ag.home,ag.d),onBack:goBack,onLeave:()=> exit({screen:"f1"})}):rec&&CP?CP.resultKit({...rec,hooks:{
onLadder:()=> exit({screen:"c4",from:"f1",ctx:null}),onCircuit:()=> exit({screen:"c6",ctx:null}),
onPractice:()=> exit({screen:"f4",mode:"hero",seed:ctx.seed,urlFirst:ctx.first,hero:s.heroKeys[0],foe:s.heroKeys[1],kind:"ai",ctx,pre:null}),
onShare:t=>{try{root.navigator.clipboard.writeText(t);}catch(e){}},
onNext:ctx&&ctx.kind==="camp"?pk=> exit({screen:"f4",mode:"hero",hero:pk.me,foe:pk.foe,kind:"ai",ctx:{kind:"camp",first:!!pk.first,from:ctx&&ctx.from||null},selFirst:!!pk.first,urlFirst:pk.first?0:1,fixedFoe:null,pre:null,seed:newSeed(),choice:null}):null,
onRematch:rematch,onLeave:()=> exit({screen:"f1"})}}):null}
        review=${(tut||kind==="local")&&s.replay&&!ag?{rec:(p.ended&&p.ended.rec)||s.replay(),foe:names[1],...(p.ended?{res:p.ended.res,at:p.ended.at,tries:p.ended.tries}:{}),onTry:(d,res)=> tryAgain(homeOf(res),d)}:null}
        guide=${kind==="local"&&s.heroKeys&&root.DawnUISession?{foe:root.DawnUILoadout?root.DawnUILoadout.foeName(s.heroKeys[1]):s.heroKeys[1],text:root.DawnUISession.guideNote(root,s.heroKeys[0],s.heroKeys[1]),onSave:t=> root.DawnUISession.setGuide(root,s.heroKeys[0],s.heroKeys[1],t)}:null}
        onRematch=${rematch} onNew=${()=> exit({screen:"f3",mode:"foe",ctx:null,fixedFoe:null})} onLeave=${()=> exit({screen:"f1"})} onAsk=${(tut||kind==="local")&&!ag&&!p.ended?done=> setUnclear(()=> done):null}/>`:null}
      ${live.over&&unclear?html`<${K.Menu} session=${s} view="ask" director=${dir()} onTold=${()=>{told();unclear();}} onClose=${()=> setUnclear(null)}/>`:null}
    </div></div>`;
}

function App(){
const P=root.htmPreact,html=P.html,useState=P.useState,useEffect=P.useEffect;
const K=root.DawnUIFlow,cat=K.catalog,D=dir(),S=root.DawnUISession;
const st=useState(()=>({...fromQuery(root.location&&root.location.search),ranked:readRanked(),who:whoNow()})),s=st[0],setS=st[1];
const tk=useState(0),bump=()=> tk[1](n=> n + 1);
const nav=patch=> setS(x=>({...x,...patch}));

const lt=useState(!arrived),late=lt[0],setLate=lt[1];
useEffect(()=>{if(!late)return;const here=()=> setLate(false);if(arrived)here();else onArrive.push(here);},[]);
const later=f=> late?nav({hold:f}):f();
useEffect(()=>{if(!late&&s.hold){const f=s.hold;nav({hold:null});f();}},[late,s.hold]);



const go=(screen,patch)=> nav({screen,from:s.screen==="table"?"f1":s.screen,...(/^(f3|f4)$/.test(screen)?{}:{ctx:null,fixedFoe:null}),multi:false,
...(screen==="c7"?{fieldFrom: /^(sel|c6)$/.test(s.screen)?s.screen:s.fieldFrom||null}:{}),...(patch||{})});
const modes=S.modes(root);
const dropPre=()=>{if(s.pre){try{s.pre.dispose();}catch(e){}}};
const dropNet=()=>{stopFinder();if(s.net){try{s.net.dispose();}catch(e){}}};




const rememberHero=k=>{try{if(k&&cat.byKey(k)){const SS=root.DawnUISession;SS.writeLast({...(SS.readLast()||{}),hero:k});}}catch(e){}};
const sit=patch=>{rememberHero(patch&&patch.hero);return nav({screen:"f4",mode:"hero",seed:newSeed(),choice:null,pre:null,net:null,netErr:null,urlFirst:patch&&patch.ctx&&patch.ctx.kind==="tutorial"?0:null,...(patch||{})});};

const gate=(screen,patch)=> s.who&&!s.who.welcomed?go("who",{after:{screen,patch:patch||null}}):go(screen,patch);
const Sel=root.DawnUISelect,Id=root.DawnUIIdentity;

const single=step=> go("sel",{selStep:step||"hero"});

const fight=pk=> sit({hero:pk.me,foe:pk.foe,kind:"ai",urlFirst:pk.first?0:1,ctx:{kind:"camp",first:!!pk.first,from:pk.from==="c7"||pk.from==="c6"?pk.from:null},selFirst:!!pk.first,peek:null,fixedFoe:null});
const fail=why=> nav({screen:"fail",why});


const tutCtx=k=>({kind:"tutorial",hero:k,tips:root.DawnUITips?root.DawnUITips.tipsOn():true});
const tutorial=()=> later(()=> sit({hero:titleHero(),foe:titleHero(),kind:"tutorial",peek:null,fixedFoe:null,rules:false,ctx:tutCtx(titleHero())}));
const titleHero=()=>{const h=(K.readLast()||{}).hero;return h&&cat.byKey(h)?h:cat.list()[0].k;};

const CCx=root.DawnCircuit,heroKeys=()=> K.catalog.list().map(h=> h.k);
const circ={
go:id=> go(id),back:()=> go(s.from&& /^(c\d|f\d)$/.test(s.from)&&s.from !=="c4"?s.from:"c6"),
toTitle:()=> go("f1"),toWays:()=> go("f2"),toCircuit:()=> go("c6"),
findOpponent:()=> go("f3",{mode:"hero",kind:"online"}),
sitAs:(hero,foe)=> sit({hero,foe:foe||cat.draw(hero),kind:"ai",ctx:null,fixedFoe:null,peek:null}),
replay:g=>{
const dailyNow=g.kind==="daily"&&g.day===CCx.dayOf();
sit({hero:g.me,foe:g.foe,seed:g.seed,urlFirst:g.first?0:1,kind:"ai",peek:null,fixedFoe:null,
ctx:dailyNow?{kind:"daily",day:g.day,seed:g.seed,first:g.first?0:1}:null});
},
daily:()=>{
const d=CCx.dailyDeal(CCx.dayOf(),cat.list());
sit({hero:d.me,foe:d.foe,seed:d.seed,urlFirst:d.first,kind:"ai",peek:null,fixedFoe:null,ctx:{kind:"daily",day:d.day,seed:d.seed,first:d.first}});
},
fight:pk=> fight({...pk,from:s.screen}),toSel:()=> go("sel")
};


useEffect(()=>{
if(!s.net)return;
const offs=[s.net.onPhase(bump),s.net.onAwait(bump)];
const t=setInterval(bump,400);
return()=>{offs.forEach(f=> f());clearInterval(t);};
},[s.net]);

const flowH=P.useRef(null);
if(!flowH.current)flowH.current={held:false,skip:0,screen:()=> "f1",h:null};
flowH.current.screen=()=> s.screen;
useEffect(()=>{const f=flowH.current;f.h=holdFlow(root,f);return()=> f.h.off();},[]);

useEffect(()=>{const T=root.DawnUITune,t=T&&T.get("allArt")?root.setTimeout(T.stockArt,3000):0;return()=> root.clearTimeout(t);},[late]);
useEffect(()=>{if(flowH.current.h)flowH.current.h.sync();});
useEffect(()=>{if(!late&&s.screen==="f9"&&s.join&&!s.net&&!s.netErr){nav({join:null});openRoom(s.hero,"room-guest",s.join);}},[late]);

const spent=()=>{if(!linkGone){linkGone=true;root.addEventListener("popstate",spent);}
try{const l=root.location,q=new URLSearchParams(l.search);if(!q.has("join"))return;q.delete("join");const r=q.toString();
root.history.replaceState(root.history.state,"",l.pathname +(r?"?" + r:"")+ l.hash);}catch(e){}};
const stage=s.net||s.netErr?K.netStage(s.net,s.netErr):null;

const dealt=!!(s.net&&s.net.state&&s.net.state());
useEffect(()=>{
if(s.screen==="f9"&&s.kind==="rejoin"){
if(stage==="play"&&dealt)nav({screen:"table",session:s.net,game:s.game + 1});
if(stage==="end"&&s.net)s.net.forget();
return;
}
if(s.guest&&(stage==="sit"||stage==="play"))spent();
if(s.screen==="f9"&&stage==="sit")nav({screen:"f4",mode:"hero"});
if(s.screen==="f9"&&stage==="play")nav({screen:"f4",mode:"hero"});
},[stage,s.screen,dealt]);

const openRoom=(hero,how,code0)=>{

if(!root.DawnRoom&&root.DawnUILazy){
root.DawnUILazy.load("net",root).then(()=> openRoom(hero,how,code0),e=> nav({screen:"f9",kind:"phones",v:"fail",netErr:e}));
return;
}
try{
const code=code0||root.DawnRoom.makeCode();
const net=S.openNetworked({how,hero,code,manual:MANUAL,...peerSeam(),
onStatus:st=>{if(st==="closed"||st==="error"){net.dropped=true;bump();}}},root);
net.start().then(()=> bump(),e=> nav({netErr:e||new Error("the table could not open")}));
nav({screen:"f9",kind:"phones",v:"phone",net,netErr:null,hero,roomCode:code,guest:how==="room-guest",join:null});
}catch(e){nav({screen:"f9",kind:"phones",v:"fail",netErr:e});}
};
const openServer=(hero,ranked)=>{
nav({screen:"f9",kind:"online",v:"server",net:null,netErr:null,hero,typical:null,nameAsk:null});
try{
startFinder(hero,!!ranked,{onSurface:(net,info)=> nav({net,typical:info.typical}),

onFail:e=>{if(e&&e.why==="ranked-name"){stopFinder();nav({screen:"f3",mode:"hero",kind:"online",netErr:null,nameAsk:hero});}else nav({netErr:e||new Error("the server could not be reached")});}});
}
catch(e){nav({netErr:e});}
};

const startOnline=hero=>{
if(!s.ranked)return openServer(hero,false);
const ST=root.DawnServerTable;
ST.whoAmI(serverDoor()).then(w=> w&&w.name?openServer(hero,true):nav({nameAsk:hero}),()=> openServer(hero,true));
};

const rejoin=r=>{
const gen=++rejoinGen,hero=(K.readLast()||{}).hero,h0=hero&&cat.byKey(hero)?hero:cat.list()[0].k;
nav({screen:"f9",kind:"rejoin",v:"rejoin",net:null,netErr:null,hero:h0,rj:{code:r.code,role:r.role}});
try{
const net=S.openNetworked({how:"server-reclaim",code:r.code,hero:h0,manual:MANUAL,...serverDoor(),keep:S.pageStore(root),role:r.role,tune:{pollMs:20000,fallbackMs:2000}},root);
net.start().then(()=>{if(gen !==rejoinGen){try{net.dispose();}catch(e){}return;}nav({net});},
e=>{if(gen===rejoinGen)nav({netErr:e||new Error("the table could not be reached")});});
}catch(e){nav({netErr:e});}
};
const saveName=name=> root.DawnServerTable.setName(serverDoor(),name).then(()=> openServer(s.nameAsk,true));
const chooseRanked=v=>{saveRanked(v);nav({ranked:v});};

const picked=k=>{
if(s.mode==="foe")return sit({foe:k,kind:"ai",peek:null,...(s.ctx&&s.ctx.kind==="tutorial"?{ctx:null}:{})});
if(s.fixedFoe)return sit({hero:k,foe:s.fixedFoe,kind:"ai",peek:null});
if(s.kind==="phones")return s.join?openRoom(k,"room-guest",s.join):openRoom(k,"room-host");
if(s.kind==="online")return startOnline(k);

const tut=s.kind==="tutorial"||(s.ctx&&s.ctx.kind==="tutorial");
sit({hero:k,foe:tut?k:s.foe===k||!cat.byKey(s.foe)?cat.draw(k):s.foe,peek:null,...(tut?{ctx:tutCtx(k)}:{})});
};

let body;
const waits=late&&(s.hold||s.menu||s.rules||!EARLY.test(s.screen));
if(waits)body=html`<${Dealing} onBack=${s.screen==="table"?null:()=> s.hold||s.menu||s.rules?nav({hold:null,menu:false,rules:false}):go("f1")}/>`;
else if(!late&&!whole()&&!EARLY.test(s.screen))body=html`<${Failed} why="Part of the game did not arrive. Check your connection, then try again."/>`;
else switch(s.screen){
case "table":body=html`<${TableScreen} key=${s.game} query=${s.query} session=${s.session}
      ctx=${s.ctx} again=${s.again} ended=${s.ended} pace=${s.pace} onExit=${to=> nav({session:null,query:null,menu:false,net:null,ctx:null,fixedFoe:null,again:null,ended:null,...(to.screen==="table"?{game:s.game + 1}:{}),...to})}/>`;break;
case "fail":body=html`<div class="scr"><div class="frame"><div class="failbox"><b>The table could not be dealt.</b><p>${s.why}</p><button class="btn" data-tap data-b="back" onClick=${()=> go("f1")}>Back to the title</button></div></div></div>`;break;
case "c1":case "c2":case "c3":case "c4":case "c6":case "c7":case "c8":{
const CV=root.DawnUICircuitView,CP=root.DawnUICircuitPlay,C={c1:CV.C1,c2:CV.C2,c3:CV.C3,c4:CV.C4,c6:CP.C6,c7:CP.C7,c8:CP.C8}[s.screen];
body=html`<${C} key=${s.screen} nav=${circ} from=${s.screen==="c7"?s.fieldFrom||s.from:s.from} sheet=${s.sheet} tab=${s.v==="latest"?"latest":null}/>`;break;
}
case "about":{const A=root.DawnUIAbout,L=root.DawnUILazy;
if(!A){if(!s.aboutBad)L.load("about",root).then(bump,()=> nav({aboutBad:true}));
body=s.aboutBad?html`<div class="scr"><div class="frame"><div class="failbox"><b>This page did not arrive.</b><p>Check your connection, then try again.</p><button class="btn" data-tap data-b="about-retry" onClick=${()=> nav({aboutBad:false})}>Try again</button><button class="btn sec" data-tap data-b="back" aria-label="Back" onClick=${()=> go("f1",{aboutBad:false})}>Back to the title</button></div></div></div>`:html`<${Dealing} onBack=${()=> go("f1")}/>`;break;}
body=html`<${A.About} onBack=${()=> go("f1")} onTutorial=${tutorial} onPlay=${()=> single("hero")} onAsk=${()=> nav({menu:"ask"})} onRules=${()=> nav({rules:true})}/>`;break;}
case "who":body=html`<${Sel.Who} rec=${s.who} first=${!s.who.welcomed} onSave=${n=> nav({who:Id.setName(null,n)})}
        onContinue=${()=>{const w=Id.welcome(null),a=s.after;nav({who:w,after:null});if(a)go(a.screen,a.patch||undefined);else go("f1");}}
        onBack=${()=> go("f1",{after:null})} onExport=${()=> Sel.backup(s.who)}
        onImport=${r=>{const w=root.DawnUIBackup.restore(null,r,root.DawnCircuit);if(root.DawnUICircuitView)root.DawnUICircuitView.reload();wear();nav({who:w,ranked:readRanked()});return w;}}/>`;break;
case "sel":body=html`<${Sel.Select} key=${"sel" +(s.selStep||"")} hero=${s.hero} foe=${s.foe} step=${s.selStep} first=${s.selFirst !==false}
        onBack=${()=> go("f1")} onFight=${fight} onField=${()=> go("c7")}/>`;break;
case "f2":body=html`<${K.Ways} multi=${!!s.multi} modes=${modes} onCircuit=${()=> go("c6")} onBack=${()=> go("f1")} onRules=${()=> nav({rules:true})}
        onTutorial=${()=> go("f3",{mode:"hero",kind:"tutorial"})} onAI=${()=> go("f3",{mode:"hero",kind:"ai"})}
        onPhones=${()=> go("f3",{mode:"hero",kind:"phones"})} onServer=${()=> go("f3",{mode:"hero",kind:"online"})}/>`;break;
case "f3":body=html`<${K.Heroes} key=${s.mode +(s.peek||"")+(s.fixedFoe||"")} fixedFoe=${s.fixedFoe} mode=${s.mode} current=${s.mode==="foe"?s.foe:s.hero} peek=${s.peek}
        online=${s.kind==="online"&&s.mode !=="foe"&&!s.fixedFoe} ranked=${!!s.ranked} onRanked=${chooseRanked}
        join=${s.kind==="phones"&&s.mode !=="foe"?s.join:null}
        onBack=${()=> s.join?(spent(),go("f1",{join:null,kind:"ai"})):go(s.mode==="foe"||s.fixedFoe?(s.mode==="foe"?"f4":"f2"):"f2")} onPick=${picked}/>`;break;
case "f4":{
let seating,shuffle,choose=()=>{},foeKey=s.foe;

if(!s.net&&s.hero&&s.foe&&warmed !==s.hero + "|" + s.foe){warmed=s.hero + "|" + s.foe;S.warmMatch(root,s.hero,s.foe);}
if(s.net){
const lob=s.net.lobby&&s.net.lobby(),fk=lob&&lob.heroes&&lob.heroes[1 - s.net.seat];
foeKey=fk&&cat.byKey(fk)?fk:cat.list()[0].k;
seating=K.seatingNet(s.net,K.firstName((cat.byKey(foeKey)||{}).n));
choose=id=>{const why=s.net.awaiting()==="throw"?s.net.throwNow(id):s.net.callSeating(id);if(!why)bump();};
shuffle=()=> nav({screen:"table",session:s.net,game:s.game + 1});
}else if(s.pre){
seating=s.ctx&&s.ctx.kind==="camp"&&Sel?Sel.campSeating(s.ctx.first,K.firstName((cat.byKey(s.foe)||{}).n)):K.seatingLocal(s.pre.seating||{winner:0,first:0,needsChoice:false},K.firstName((cat.byKey(s.foe)||{}).n));
shuffle=()=> nav({screen:"table",session:s.pre,pre:null,game:s.game + 1});
}else{
const dcall=s.ctx&&s.ctx.kind==="daily"&&root.DawnUICircuitPlay?root.DawnUICircuitPlay.dailySeating(s.urlFirst,K.firstName((cat.byKey(s.foe)||{}).n))
:s.ctx&&s.ctx.kind==="camp"&&Sel?Sel.campSeating(s.ctx.first,K.firstName((cat.byKey(s.foe)||{}).n)):null;
const call=s.urlFirst !=null?{winner:s.urlFirst===0?0:1,first:s.urlFirst,needsChoice:false}:S.coinCall(s.seed,root,s.choice);
seating=dcall||K.seatingLocal(call,K.firstName((cat.byKey(s.foe)||{}).n),s.choice);
choose=id=> nav({choice:id});
shuffle=()=>{
try{

const sess=S.openLocal({query:{hero:s.hero,foe:s.foe,seed:s.seed,...(s.pace !=null?{pace:s.pace}:{})},first:call.first},root);
nav({screen:"table",session:sess,game:s.game + 1});
}catch(e){fail(String(e&&e.message||e));}
};
}
body=html`<${K.SitDown} ctx=${s.ctx} key=${s.hero + foeKey +(s.seed||"")+(seating.text||"")+(seating.choices?"c":"")} hero=${s.hero} foe=${foeKey} seating=${seating} net=${!!s.net} director=${D}
        onBack=${()=>{dropPre();dropNet();go(s.ctx?(s.ctx.kind==="daily"?"c8":s.ctx.kind==="camp"?s.ctx.from||"sel":"f1"):"f1",{pre:null,net:null});}}
        onHero=${()=> s.ctx&&s.ctx.kind==="camp"?go("sel",{selStep:"hero"}):go("f3",{mode:"hero"})} onFoe=${()=> s.ctx&&s.ctx.kind==="camp"?go("sel",{selStep:"foe"}):go("f3",{mode:"foe"})}
        note=${s.net||foeKey==null?"":S.guideNote(root,s.hero,foeKey)} onChoose=${choose} onShuffle=${shuffle} onDeck=${()=> nav({screen:"lo"})}/>`;
break;
}


case "lo":{
const LO=root.DawnUILoadout,foeK=s.foe||null,mine=!!foeK&&!s.net;

const first=s.pre&&s.pre.pick?s.pre.pick.first:s.ctx&&s.ctx.kind==="camp"?(s.ctx.first?0:1)
:s.urlFirst===0||s.urlFirst===1?s.urlFirst:(()=>{try{return S.coinCall(s.seed,root,s.choice).first;}catch(e){return null;}})();
const st=S.pageStore(root);
const done=out=>{

if(mine){Object.keys(out.boards||{}).forEach(t=> st.set(S.MATCH_KEY(s.hero,foeK,+t),out.boards[t]));S.setGuide(root,s.hero,foeK,out.note);}
else if(out.board)st.set(S.LOADOUT_KEY(s.hero),out.board);
if(s.pre&&s.pre.pick){
const old=s.pre,pk=old.pick;
try{const n=S.openLocal({query:{hero:pk.hero,foe:pk.foe,seed:pk.seed,...(s.pace !=null?{pace:s.pace}:{})},first:pk.first},root);
n.seating=old.seating;old.dispose();return nav({screen:"f4",pre:n});}catch(e){}
}
nav({screen:"f4"});
};
const own=t=>{const b=st.get(S.MATCH_KEY(s.hero,foeK,t),null);return b&&Array.isArray(b.gearIdx)?b:S.savedBoard(root,s.hero);};
body=LO?html`<${LO.Loadout} key=${s.hero +(foeK||"")} hero=${s.hero} foe=${mine?foeK:null} first=${first} boards=${mine?[own(0),own(1)]:null}
        board=${mine?null:S.savedBoard(root,s.hero)} note=${mine?S.guideNote(root,s.hero,foeK):""} onBack=${()=> nav({screen:"f4"})} onDone=${done}/>`
:html`<div class="scr"></div>`;
break;
}
case "f9":if(s.kind==="rejoin"){
const code=(s.rj&&s.rj.code)||"",W={title:"Back to your table",text:"Reaching table " + code + "…"};
let w=W,again=null;
if(s.netErr){w=rejoinWords(s.netErr.why,code);if(w.again)again=()=> rejoin({code,role:s.rj&&s.rj.role});}
else if(stage==="end")w={title:"That game is over",text:"Table " + code + " finished while you were away. Nothing is waiting for you there.",dim:true};
else if(stage==="fail"||stage==="drop")w={title:"The table closed",text:"Table " + code + " closed before the game came back.",dim:true};
else if(s.net)w={title:"Seated at table " + code,text:"Waiting for the table to give your game back. If it never starts, go back to the title."};
body=html`<${K.Waiting} v="rejoin" title=${w.title} text=${w.text} dim=${!!w.dim} onAgain=${again}
        onBack=${()=>{rejoinGen++;dropNet();go("f1",{net:null,netErr:null,rj:null,kind:"ai"});}} onLeave=${()=>{rejoinGen++;dropNet();go("f1",{net:null,netErr:null,rj:null,kind:"ai"});}}/>`;
break;
}else{
const v=stage==="fail"||(s.guest&&s.kind==="phones"&&s.net&&s.net.dropped)?"fail":s.kind==="online"||s.v==="server"?"server":s.v==="quiet"||s.v==="fail"?s.v:"phone";
const code=s.roomCode?String(s.roomCode).toUpperCase():s.join?String(s.join).toUpperCase():"K7QM";

const peer=s.kind==="phones"||(!!s.ranked&&leanRanked()&&!!s.net&&s.net.seat !=null);
body=html`<${K.Waiting} v=${v} hero=${s.hero} code=${code} typical=${s.typical} ranked=${!!s.ranked} peer=${peer} guest=${!!s.guest&&s.kind==="phones"} old=${peer&& /different build/.test(String(s.net&&s.net.fault&&s.net.fault()||""))}
        onBack=${()=>{dropNet();s.guest?go("f3",{mode:"hero",kind:"phones",join:s.roomCode,net:null,netErr:null}):go("f2",{net:null,netErr:null});}}
        onAgain=${()=>{if(s.kind==="online"){dropNet();openServer(s.hero,s.ranked);}else if(s.kind==="phones"){dropNet();s.guest?openRoom(s.hero,"room-guest",s.roomCode):openRoom(s.hero,"room-host");}else nav({v:"server",netErr:null});}}
        onLeave=${()=>{dropNet();go("f1",{net:null});}}
        onPlayAI=${()=>{dropNet();sit({foe:cat.draw(s.hero),kind:"ai",net:null});}}/>`;
break;
}
default:{const back=modes.server&&!s.net?savedSeat(root):null;

const saved=back?null:S.readSave(root);
const resume=saved?{hero:saved.rec.hero,foe:saved.rec.foe,go:()=> later(()=>{
try{const sess=S.openLocal({query:s.pace !=null?{pace:s.pace}:{},resume:saved.rec},root);
nav({screen:"table",session:sess,query:null,ctx:saved.ctx||null,hero:saved.rec.hero,foe:saved.rec.foe,game:s.game + 1});}
catch(e){S.clearSave(root);fail("Your saved game could not be picked up again: " + String(e&&e.message||e)+ ". It has been cleared.");}
})}:null;
body=html`<${K.Title} back=${back} resume=${resume} onBack=${()=> back&&later(()=> rejoin(back))} onCircuit=${()=> go("c6")} onTrain=${tutorial} who=${s.who} onWho=${()=> go("who")} onPlay=${()=> single("hero")} onMulti=${()=> gate("f2",{multi:true})} onHero=${()=> single("hero")} onRules=${()=> nav({rules:true})} onAbout=${()=> go("about")}
        onGear=${()=> nav({menu:true})} onFull=${()=> nav({menu:"full"})}/>`;}
}
if(s.screen==="table"&&!waits)return body;
return html`<div class=${"stage fl" +(s.menu?" mopen":"")} data-screen=${s.screen}><${K.Sprite}/>${body}
    ${s.rules&&!waits?html`<${K.Rules} onTutorial=${tutorial} onClose=${()=> nav({rules:false})}/>`:null}
    ${s.nameAsk?html`<${K.NameAsk} initial=${s.who&&s.who.name} onSave=${saveName} onCancel=${()=> nav({nameAsk:null})}/>`:null}
    ${s.menu&&!waits?html`<${K.Menu} variant="title" view=${typeof s.menu==="string"?s.menu:null} screen=${s.screen==="about"?"about":"title"} director=${D} onAbout=${()=> go("about",{menu:false})} onTold=${told} onClose=${()=> nav({menu:false})}/>`:null}</div>`;
}


const told=()=>{if(root.DawnUIResult)root.DawnUIResult.told(root);};


function whoNow(){try{return root.DawnUIIdentity?root.DawnUIIdentity.ensure(null):null;}catch(e){return null;}}

function mount(el){
const P=root.htmPreact,html=P.html;
sound();if(!arrived)onArrive.push(sound);

const wait=el&&el.querySelector?el.querySelector(".boot-wait"):null;
if(wait&&wait.parentNode)wait.parentNode.removeChild(wait);
try{P.render(html`<${App}/>`,el);}
catch(e){P.render(html`<${Failed} why=${String(e&&e.message||e)}/>`,el);}
return current;
}

return{mount,savedSeat,rejoinWords,session:()=> current,pager:()=> curPager,director:dir,fromQuery,holdHistory,holdFlow,pageHistory};
});
