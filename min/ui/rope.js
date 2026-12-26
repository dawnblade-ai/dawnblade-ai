





























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIRope=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var EVERY=250;
var STORY=8000;
var LATE="Too late: your time ran out first.";
var OPTS={match:true,rope:true};


var down=null;
function press(ms){down=ms > 0?{at:Date.now(),ms:ms + 400}:null;return down;}

var held=function(){return down?Math.max(0,Math.min(Date.now()- down.at,down.ms)):0;};
function within(d,fn){var was=down;down=d;try{return fn();}finally{down=was;}}


function on(){var T=root.DawnUITune;return !!(T&&T.get("clock"));}
function set(v){var T=root.DawnUITune;if(T)T.set("clock",!!v);if(v)dress(root);}
function fits(s,ctx){return !!(s&&s.timed&&!s.networked&&!s.resumed&&!(ctx&& /^(tutorial|again|daily)$/.test(ctx.kind||"")));}
function sit(s,ctx){
if(s&&!s.timer&&on()&&fits(s,ctx))s.timed(OPTS);
if(s&&s.timer)dress(root);
return s;
}

var worn=false,wear=[];
function dress(env){
var L=env.DawnUILazy;
if(worn||!L||!L.can("rope",env))return;
L.load("rope",env).then(function(){worn=true;wear.splice(0).forEach(function(f){f();});},function(){});
}


var UNIT=function(n,w){return n + " " + w +(n===1?"":"s");};
function mmss(s){return Math.floor(s / 60)+ ":" + String(s % 60).padStart(2,"0");}

function did(log,g){
var a=log.length?log[log.length - 1][1]:{},back=log.length > 1&&log[0][1].t==="payCancel",sd=(g&&g.sides&&log.length&&g.sides[log[0][0]])||{},t=a.t,w;
if(t==="endTurn")w="ended your turn";
else if(t==="arsenal")w="put nothing in your arsenal";
else if(t==="pitchOrder")w="kept your pitched cards in the order you pitched them";
else if(t==="pass")w=root.DawnClock&&g&&root.DawnClock.allow(g)==="block"?(sd.blockH||[]).length +(sd.blockG||[]).length?"kept the blocks you had chosen":"did not block":"passed";
else if(t==="promptDecline")w="said no";
else w="gave the plainest answer it could";
return back?"took your card back and " + w:w;
}


function keeper(o){
var env=o.env||root,K=env.DawnClock,J=env.DawnJudge,T=K.T,seat=o.seat,opts={match:!!o.clock.match,rope:o.clock.rope !==false};

var P0=env.performance,d0=Date.now(),p0=P0?P0.now():0,top=0;
var now=o.now||function(){return top=Math.max(top,Date.now()- d0,P0?P0.now()- p0:0);};
var clock=K.openClock(o.state,opts),local=null,beat=null,dead=false;
var open=now(),begun=null,cover=0,last=open;
var force=null,entry={},long=null,seen={rope:null,candles:T.CANDLES},subs=[],ears=[],drawn=null,drawnKey="",shown=null;
var mine=function(){return !!(clock.now&&clock.now.seat===seat);};
var hidden=function(){return !!(env.document&&env.document.hidden);};

function play(g,a,who,n,d){
var was=clock.now,used=clock.seats[seat].used,r=K.playEntry(g,clock,d?[who,a,n||0,1]:n?[who,a,n]:[who,a],J.reduce);
if(r.error)return{error:r.error,state:g};
clock=r.clock;entry={n:n||0,d:d?1:0};
if(was&&was.seat===seat&&(!clock.now||clock.now.id !==was.id)){
var tot=was.spent + clock.seats[seat].used - used;
if(tot&&(!long||tot > long.s))long={s:tot,turn:g.turn|0,kind:was.kind};
}
if(!clock.now||!was||clock.now.id !==was.id){open=last=now();begun=null;cover=0;}
return{state:r.state,error:null};
}

function sample(first){
var t=Math.max(last,now()- held()),gap=t - last;last=t;
if(!mine())return;
if(begun==null){if(first&&!(o.held&&o.held())&&!(o.busy&&o.busy()&&t - open < STORY))begun=t;else if(o.held&&o.held())open +=gap;}
else if(o.held&&o.held())cover +=gap;
}
var ms=function(){return begun==null?0:Math.max(0,last - begun - cover);};
var say=function(kind,text){ears.slice().forEach(function(f){f({kind:kind,text:text});});};
var cue=function(name){var A=env.DawnUIAudio;if(!A||A.muted())return;A.cue(name);try{if(env.navigator&&env.navigator.vibrate)env.navigator.vibrate(name==="candle"?[30,60,30]:30);}catch(e){}};

function send(a,n,d){force={n:n,d:d};var why;try{why=local.submit(a);}finally{force=null;}return why;}

function out(v){
var n=K.seconds(clock,ms()),g=local.state(),left=clock.seats[seat].left,i,why=null;
if(v==="lost"){
say("lost",opts.match&&left - n <=0?"Your 15 minutes are gone, so the game is lost.":"Your time ran out a third time, so the game is lost.");
return send({t:"timeout"},n,0);
}
var r=K.playDefault(g,clock,n);
for(i=0;i < r.log.length&&!why;i++)why=send(r.log[i][1],r.log[i][2],1);
if(r.error||why){if(o.fault)o.fault(r.error||why);return why;}
var more=T.DEFAULTS - clock.seats[seat].defaults;
say("default","Out of time, so the clock " + did(r.log,g)+ ". " +(more > 1?"Twice more and the game is lost.":"Once more and the game is lost."));
return null;
}
function look(){
if(dead||!local||hidden())return;
sample(true);
var g=local.state();
if(mine()&&!(g&&g.over)){
var L=K.look(clock,ms()),id=clock.now.id;
if(begun !=null&&!seen.start){seen.start=true;if(!o.resumed)say("start","The clock is on: " + T.ROPE.turn + " seconds for your turn, " + T.ROPE.block + " to block, " + T.ROPE.other + " for the rest.");}
if(L.is==="default"||L.is==="lost")out(L.is);
else{
if(L.candles < seen.candles){cue("candle");say("candle","Out of rope: a candle gives you " + T.CANDLE + " more seconds. " +(L.candles?"You have one more.":"It is your last."));}
else if(L.burning&&!L.candle&&seen.rope !==id)cue("rope");
if(L.burning)seen.rope=id;
}
seen.candles=mine()?K.look(clock,ms()).candles:clock.seats[seat].candles;
}else seen.candles=clock.seats[seat].candles;
draw();
}
function draw(){if(view()!==shown){shown=drawn;subs.slice().forEach(function(f){f();});}}
function view(){
var over=!local||!!(local.state()||{}).over,L=mine()&&!over?K.look(clock,ms()):null,left=L&&L.match?L.match[seat]:clock.seats[seat].left;
var v={mine:!!L,burning:!!(L&&L.burning),n:L?L.left:null,of:L?L.candle?T.CANDLE:L.light?T.LIGHT_ROPE:T.SHOW:null,candle:!!(L&&L.candle),id:L?clock.now.id:null,
candles:L?L.candles:clock.seats[seat].candles,left:opts.match?left:null};
if(!v.burning)v.n=null;
var key=JSON.stringify(v);
if(key !==drawnKey){drawnKey=key;drawn=v;}
return drawn;
}
return{
opts:opts,
replay:function(g,x){return play(g,x.a,x.s,x.n,x.d);},
reduce:function(g,a,who){if(who===seat&&!force)sample();return force&&who===seat?play(g,a,who,force.n,force.d):play(g,a,who,who===seat?K.seconds(clock,ms()):0,0);},
wrote:function(){return entry;},
start:function(l){local=l;open=last=now();begun=null;cover=0;seen.candles=clock.seats[seat].candles;
var set=o.every||function(f,t){return setInterval(f,t);};beat=set(look,EVERY);
if(env.document&&env.document.addEventListener)env.document.addEventListener("visibilitychange",look);},
stop:function(){dead=true;if(beat !=null)(o.every?function(){}:clearInterval)(beat);if(env.document&&env.document.removeEventListener)env.document.removeEventListener("visibilitychange",look);},
submit:function(a){
if(mine()&&a.t !=="concede"){sample();var v=K.burn(clock,ms());if(v==="default"||v==="lost"){out(v);draw();return LATE;}}
var why=local.submit(a);draw();return why;
},
look:look,view:view,clock:function(){return clock;},
on:function(f){subs.push(f);return function(){subs=subs.filter(function(x){return x !==f;});};},
onSay:function(f){ears.push(f);return function(){ears=ears.filter(function(x){return x !==f;});};},
line:function(){
var u=clock.seats[seat].used;if(!u)return null;
return "You thought " + mmss(u)+ "." +(long?" Longest: " + mmss(long.s)+ ", T" + long.turn + " " +(long.kind==="other"?"answer":long.kind)+ ".":"");
}
};
}


var P=root.htmPreact||{};
var html=P.html,useState=P.useState,useEffect=P.useEffect;
function useK(k){
var s=useState(0),hit=function(){s[1](function(n){return n + 1;});};
useEffect(function(){if(!worn)wear.push(hit);return k.on(hit);},[k]);
return worn?k.view():null;
}

function Cord(p){
var v=useK(p.k);if(v&&p.foe)v=v.them;if(!v||!v.burning)return null;
var f=Math.max(0,Math.min(1,v.n / v.of));
return html`<div class=${"rope" +(p.foe?" opp":"")+(v.candle?" wax":"")} key=${v.id +(v.candle?"c" + v.candles:"")} data-b=${p.foe?"rope-foe":"rope"} aria-hidden="true" style=${"--gone:" +((1 - f)* 100).toFixed(1)+ "%"}>
    <i class="ash"></i><i class="cord"></i><i class="run"><i class="flame"><b></b><b></b></i></i></div>`;
}
function Secs(p){
var v=p.v,spent=root.DawnClock.T.CANDLES - v.candles;
return html`<em class=${"rope-n" +(v.n <=5?" hot":"")} data-b="rope-n">${v.n}</em>${spent||v.candle?html`<em class="wicks" data-b="wicks" role="img" aria-label=${UNIT(v.candles,"candle")+ " left"}>${[1,0].map(function(i){return html`<i class=${i < v.candles?"":v.candle&&i===v.candles?"lit":"x"}></i>`;})}</em>`:null}`;
}

function Count(p){
var v=useK(p.k);if(!v||!v.burning)return null;
return p.bare?html`<div class="pband rope-p" data-b="rope-plate" role="timer"><${Secs} v=${v}/></div>`:html`<${Secs} v=${v}/>`;
}

function Face(p){
var v=useK(p.k),who=p.foe?"Their":"Your";if(v&&p.foe)v=v.them;if(!v||v.left==null)return null;
var last=v.left < 60;
return html`<div class=${"rope-m" +(v.mine?" run":"")+(last?" hot":"")} data-b=${p.foe?"rope-clock-foe":"rope-clock"} role="timer" aria-label=${who + " clock: " +(last?UNIT(v.left,"second"):UNIT(Math.ceil(v.left / 60),"minute"))+ " left"}>${last?mmss(v.left):Math.ceil(v.left / 60)+ "m"}</div>`;
}

function Top(p){
var v=useK(p.k);if(!v||!v.burning)return null;
return html`<div class="rope-top" data-b="rope-top"><${Cord} k=${p.k}/><div class="rope-p" role="timer"><${Secs} v=${v}/></div></div>`;
}


return{press:press,within:within,pressed:function(){return down;},held:held,useK:useK,Secs:Secs,UNIT:UNIT,EVERY:EVERY,on:on,set:set,fits:fits,sit:sit,dress:dress,keeper:keeper,did:did,mmss:mmss,LATE:LATE,OPTS:OPTS,STORY:STORY,Cord:Cord,Count:Count,Face:Face,Top:Top};
});
