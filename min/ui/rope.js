































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIRope=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var EVERY=250;
var STORY=8000;
var LATE="Too late: your time ran out first.";
var OPTS={match:true,rope:true};
var TOLD=4000;
var CALLED=3000;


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



function face(K,L,id){
return{burning:L.burning,n:L.burning?L.left:null,of:L.candle?K.T.CANDLE:L.light?K.T.LIGHT_ROPE:K.T.SHOW,candle:L.candle,candles:L.candles,id:id};
}
function pair(o){
var env=o.env||root,K=env.DawnClock,J=env.DawnJudge,T=K.T,s=o.sess,seat=o.seat,foe=1 - seat;
var subs=[],ears=[],beat=null,dead=false,drawn=null,drawnKey="",shown=null,began=false,over=false;
var owed=null,ended=false,seen={candles:T.CANDLES,rope:null},long=null,last=null,calledAt=null;
var clock=function(){return s.clock();};
var ms=function(){return Math.max(0,s.ms()- held());};
var say=function(kind,text){ears.slice().forEach(function(f){f({kind:kind,text:text});});};
var cue=function(name){var A=env.DawnUIAudio;if(!A||A.muted())return;A.cue(name);try{if(env.navigator&&env.navigator.vibrate)env.navigator.vibrate(name==="candle"?[30,60,30]:30);}catch(e){}};
var over_=function(){var g=s.state();return !g||!!g.over||over;};

var busy=function(why){return /^session is/.test(why||"");};


function out(v){
var g=s.state(),c=clock(),n=c.now,why,r,more;
if(v==="lost"){
why=s.submit({t:"timeout"});
if(why){if(!busy(why)&&o.fault)o.fault(why);return;}
if(!ended){ended=true;say("lost",c.match&&c.seats[seat].left - K.seconds(c,ms())<=0?"Your 15 minutes are gone, so the game is lost.":"Your time ran out a third time, so the game is lost.");}
return;
}
if(owed !==n.id){
try{r=K.playDefault(g,c,K.seconds(c,ms()));}catch(e){r={log:[]};}
}
var a=J.defaultFor(g,seat);
why=a?s.submit(a,{isDefault:true}):"no default";
if(why){if(!busy(why)&&o.fault)o.fault(why);return;}
if(owed===n.id)return;
owed=n.id;more=T.DEFAULTS - c.seats[seat].defaults -(c.light?0:1);
say("default","Out of time, so the clock " + did(r.log.length?r.log:[[seat,a]],g)+ ". " +(c.light?"":more > 1?"Twice more and the game is lost.":"Once more and the game is lost."));
}
function look(){
if(dead)return;
var c=clock(),n=c&&c.now;
if(n&&!over_()){
if(last&&last.id !==n.id&&last.seat===seat&&last.s&&(!long||last.s > long.s))long=last;
var L=K.look(c,ms());
last={id:n.id,seat:n.seat,s:K.seconds(c,ms())+ n.spent,turn:s.state().turn|0,kind:n.kind};
if(!began){began=true;if(!o.resumed)say("start","This game has a clock: " + T.ROPE.turn + " seconds for a turn, " + T.ROPE.block + " to block, " + T.ROPE.other + " for the rest, and 15 minutes each.");}
if(n.seat===seat&&!s.pending()){
if(L.is==="default"||L.is==="lost")out(L.is);
else if(L.candles < seen.candles){cue("candle");say("candle","Out of rope: a candle gives you " + T.CANDLE + " more seconds. " +(L.candles?"You have one more.":"It is your last."));}
else if(L.burning&&!L.candle&&seen.rope !==n.id)cue("rope");
if(L.burning)seen.rope=n.id;
seen.candles=L.candles;
if(api.cut&&s.ms()>=TOLD)api.cut();
}else if(n.seat !==seat)seen.candles=c.seats[seat].candles;
}
draw();
}
function draw(){if(view()!==shown){shown=drawn;subs.slice().forEach(function(f){f();});}}

function bench(c){
var t=Date.now(),j=o.judge?o.judge():null,far=o.away?o.away():0,on=j&&j.on !=null&&s.seq()<=j.n&&!(j.on===seat&&s.pending())?j.on:null;
if(o.parted&&o.parted())return{k:"parted"};
if(on==null)calledAt=null;else if(calledAt==null)calledAt=t;
if(on !=null&&(on===seat||t - calledAt >=CALLED))return{k:on===seat?"you":"foe",n:Math.max(0,Math.ceil((j.left +(j.grace||0)-(t - j.at)) / 1000))};
return far&&t - far > 2500?{k:"away"}:null;
}
function view(){
var c=clock(),end=over_(),n=!end&&c?c.now:null,L=n?K.look(c,n.seat===seat?ms():s.ms()):null,out_=n&&n.seat===seat&&s.pending();
var base={burning:false,n:null,of:null,candle:false,id:null};
var mine=n&&n.seat===seat&&!out_?face(K,L,n.id):base,them=n&&n.seat===foe?face(K,L,n.id):base;
var left=function(i){return c&&c.match?L?L.match[i]:c.seats[i].left:null;};
var v={mine:mine !==base,burning:mine.burning,n:mine.n,of:mine.of,candle:mine.candle,id:mine.id,candles:mine.candles !=null?mine.candles:c?c.seats[seat].candles:T.CANDLES,left:left(seat),
them:{mine:them !==base,burning:them.burning,n:them.n==null?null:Math.max(0,them.n),of:them.of,candle:them.candle,id:them.id,candles:them.candles !=null?them.candles:c?c.seats[foe].candles:T.CANDLES,left:left(foe)},
light:!!(c&&c.light),judge:end?null:bench(c),foe:o.foe?o.foe():"They"};
var key=JSON.stringify(v);
if(key !==drawnKey){drawnKey=key;drawn=v;}
return drawn;
}
var set=o.every||function(f,t){return setInterval(f,t);};
beat=set(look,EVERY);if(beat&&beat.unref)beat.unref();
if(env.document&&env.document.addEventListener)env.document.addEventListener("visibilitychange",look);
var api={
cut:null,
opts:OPTS,two:true,look:look,view:view,clock:clock,
submit:function(a){
var c=clock(),n=c&&c.now,h=held(),why=s.submit(a,n&&n.seat===seat&&h?{ms:ms(),of:n.id}:undefined);
if(/^out of time/.test(why||"")){look();why=LATE;}
draw();return why;
},
end:function(){over=true;draw();},
stop:function(){dead=true;if(beat !=null&&!o.every)clearInterval(beat);if(env.document&&env.document.removeEventListener)env.document.removeEventListener("visibilitychange",look);},
on:function(f){subs.push(f);return function(){subs=subs.filter(function(x){return x !==f;});};},
onSay:function(f){ears.push(f);return function(){ears=ears.filter(function(x){return x !==f;});};},
line:function(){
var c=clock(),u=c&&c.seats[seat].used;if(!u)return null;
return "You thought " + mmss(u)+ "." +(long&&long.s?" Longest: " + mmss(long.s)+ ", T" + long.turn + " " +(long.kind==="other"?"answer":long.kind)+ ".":"");
}
};
return api;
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


function Foe(p){
var v=useK(p.k),t=v&&v.them;if(!t||!t.burning||v.judge)return null;
return html`<div class="rope-foe" data-b="rope-foe-n" role="timer"><b>${v.foe} decides</b><${Secs} v=${t}/></div>`;
}

function bench(j,foe){
if(j.k==="foe")return{k:"The other phone has gone quiet",h:"The judge is timing " + foe,p:"If they are not back in time, you win this game. Nothing you do is needed.",n:j.n};
if(j.k==="you")return{k:"The judge is timing you",h:"Make a move",p:"Your phone went quiet. When this runs out, the game is lost.",n:j.n};
if(j.k==="parted")return{k:"The two phones do not agree",h:"The judge is playing it again",p:"The server goes through every move of both games. It takes a moment."};
return{k:"The line to " + foe + " is down",h:null,p:"Both phones are calling. The clocks run on, and your moves go through the judge."};
}
function Bench(p){
var v=useK(p.k),j=v&&v.judge;if(!j)return null;
var w=bench(j,v.foe);
return html`<div class=${"bench " + j.k} data-b="bench" role="status"><span class="k">${w.k}</span>${w.h?html`<h2>${w.h}</h2>`:null}<p>${w.p}</p>${w.n !=null?html`<div class="big" role="timer">${mmss(w.n)}</div>`:null}</div>`;
}

return{pair:pair,press:press,within:within,pressed:function(){return down;},bench:bench,TOLD:TOLD,Foe:Foe,Bench:Bench,on:on,set:set,fits:fits,sit:sit,dress:dress,keeper:keeper,did:did,mmss:mmss,LATE:LATE,OPTS:OPTS,STORY:STORY,Cord:Cord,Count:Count,Face:Face,Top:Top};
});
