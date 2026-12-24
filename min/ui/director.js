



































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIDirector=factory(root);
})(typeof self !=="undefined"?self:this,function(root){
"use strict";

var STRIKE=root.DawnUIStrike||(typeof require==="function"?require("./strike.js"):null);

var CHANGE=root.DawnUIChange||(typeof require==="function"?require("./change.js"):null);



var TOKEN_CSS={
press:"--m-press",fast:"--m-fast",std:"--m-std",emph:"--m-emph",slam:"--m-slam",
glimpseOwn:"--m-glimpse-own",holdAnnounce:"--m-hold-announce",
ghostDelay:"--m-ghost-delay",ghostDrain:"--m-ghost-drain",
hitstopLight:"--m-hitstop-light",hitstopMid:"--m-hitstop-mid",
hitstopHeavy:"--m-hitstop-heavy",hitstopKo:"--m-hitstop-ko"
};
var EASE_CSS={out:"--m-ease-out","in":"--m-ease-in",inout:"--m-ease-inout",slam:"--m-ease-slam"};
var FALLBACK={
press:70,fast:120,std:220,emph:380,slam:260,glimpseOwn:750,holdAnnounce:1900,
ghostDelay:420,ghostDrain:380,hitstopLight:50,hitstopMid:90,hitstopHeavy:150,hitstopKo:260
};
var FALLBACK_EASE={
out:"cubic-bezier(.16,.84,.24,1)","in":"cubic-bezier(.55,0,.85,.35)",
inout:"cubic-bezier(.45,0,.2,1)",slam:"cubic-bezier(.3,1.45,.5,1)"
};

function parseMs(s){
s=String(s==null?"":s).trim();
var v=parseFloat(s);
if(!isFinite(v))return NaN;
return /ms$/.test(s)?v: /s$/.test(s)?v * 1000:v;
}
function readTokens(el){
var T={},E={},k;
for(k in FALLBACK)T[k]=FALLBACK[k];
for(k in FALLBACK_EASE)E[k]=FALLBACK_EASE[k];
try{
var g=typeof globalThis !=="undefined"?globalThis:{};
var node=el||(g.document&&g.document.documentElement);
if(node&&g.getComputedStyle){
var cs=g.getComputedStyle(node);
for(k in TOKEN_CSS){var v=parseMs(cs.getPropertyValue(TOKEN_CSS[k]));if(isFinite(v))T[k]=v;}
for(k in EASE_CSS){var e=String(cs.getPropertyValue(EASE_CSS[k])||"").trim();if(e)E[k]=e;}
}
}catch(err){}
return{T:T,E:E};
}






var LINGER=1200;
var SPEEDS={
standard:{d:1,floor:LINGER,banner:LINGER,hold:function(T,k){return k==="own"?T.glimpseOwn:T.holdAnnounce;}},
quick:{d:.6,floor:0,banner:500,hold:function(T,k){return k==="own"?250:700;}},
instant:{d:0,floor:0,banner:300,hold:function(T,k){return k==="own"?0:400;}}
};
function speedOf(x){
if(typeof x==="string"&&SPEEDS[x])return SPEEDS[x];
if(typeof x==="number"&&x >=0&&isFinite(x))
return{d:x,floor:LINGER * x,banner:LINGER * x,hold:function(T,k){return(k==="own"?T.glimpseOwn:T.holdAnnounce)* x;}};
return SPEEDS.standard;
}

var RESULT_HOLD=1180,RESULT_LOCK=600;

var READY_CAP=600;
var STAGGER=40,GAP_AFTER_SKIP=40,WILL_CAP=12,ACCEL_AT=3;

function rnd(x){return Math.round(x * 1000) / 1000;}
function r2(x){return +(+x).toFixed(2);}


function makeCtx(o){
var T=o.T,sc=o.sp.d *(o.accel?.6:1),cap=o.cap||T.fast;
var c={
T:T,E:o.E,rm:!!o.rm,skipping:!!o.skipping,accel:!!o.accel,
el:o.el||function(){return null;},measure:o.measure||function(){return null;},


d:function(ms){if(c.rm)return 0;var v=ms * sc;return rnd(c.skipping?Math.min(v,cap):v);},

f:function(ms){if(c.rm)return 0;return rnd(c.skipping?Math.min(ms,cap):ms);},

hs:function(ms){return(c.rm||c.skipping)?0:ms;},

fade:function(){return rnd(c.skipping?Math.min(T.fast,cap):T.fast);},
hold:function(kind){
if(kind==="result")return RESULT_HOLD;
if(c.skipping)return 0;
var k=o.accel?.5:1;

if(o.linger !=null&&(kind==="announce"||kind==="reaction"||kind==="look"))
return rnd(Math.max(Math.min(LINGER,o.linger),o.linger *(kind==="look"?1.6:kind==="reaction"?.6:1)* k));
if(kind==="own")return rnd(o.sp.hold(T,"own")* k);
var fl=o.sp.floor||0;
if(kind==="announce")return rnd(Math.max(fl,o.sp.hold(T,"announce")* k));
if(kind==="reaction")return rnd(Math.max(fl,o.sp.hold(T,"announce")* .6 * k));


if(kind==="look")return rnd(Math.max(fl,o.sp.hold(T,"announce")* 1.6 * k));
if(kind==="banner")return rnd(o.sp.banner||0);
if(kind==="reactionOwn")return rnd(T.glimpseOwn?300 * o.sp.hold(T,"own") / T.glimpseOwn * k:0);
return 0;
},
holdMs:function(ms){
if(c.skipping)return 0;
return rnd(T.glimpseOwn?ms * o.sp.hold(T,"own") / T.glimpseOwn *(o.accel?.5:1):0);
}
};
return c;
}


function tf(p){
if(!p)return "none";
return "translate3d(" + r2(p.x||0)+ "px," + r2(p.y||0)+ "px,0) scale(" + r2(p.s==null?1:p.s)+ ")" +
(p.r?" rotate(" + r2(p.r)+ "deg)":"");
}
function scaled(p,k){return p&&{x:p.x,y:p.y,s:(p.s==null?1:p.s)* k,r:p.r};}
function moved(p,dx,dy){return p&&{x:p.x + dx,y:p.y + dy,s:p.s,r:p.r};}
function lifted(p){return p&&{x:p.x,y:p.y - 22,s:(p.s==null?1:p.s)* 1.06,r:p.r};}
function it(role,at,dur,kf,ease,o){
var x={role:role,at:rnd(at),dur:rnd(dur),kf:kf,ease:ease||"linear"};
if(o)for(var k in o)x[k]=o[k];
return x;
}
function cue(at,name,o){var x={at:rnd(at),name:name};if(o)for(var k in o)x[k]=o[k];return x;}
function ph(name,items,cues,o){
items=items.filter(Boolean);cues=cues||[];
var len=0,i;
for(i=0;i < items.length;i++)len=Math.max(len,items[i].at + items[i].dur);
for(i=0;i < cues.length;i++)len=Math.max(len,cues[i].at);
var p={name:name,items:items,cues:cues,len:rnd(len)};
if(o)for(var k in o)p[k]=o[k];
return p;
}
function holdPhase(name,ms,lock){return{name:name,items:[],cues:[],len:rnd(ms),hold:true,lock:lock||0};}
function pulseKf(peak){return[{transform:"scale(1)"},{transform:"scale(" + peak + ")",offset:.4},{transform:"scale(1)"}];}
function fadeKf(a,b){return[{opacity:a},{opacity:b}];}


function shakeSpec(dmg){
return{amp:Math.min(2.5 + 1.5 * dmg,13),dur:Math.min(160 + 28 * dmg,420),rot:dmg >=6?1.1:0};
}
function shakeKeyframes(spec){
var n=Math.max(2,Math.round(spec.dur / 16.7)),kf=[],i;
for(i=0;i <=n;i++){
var p=i / n,fall=Math.pow(1 - p,2),ph_=i * 2.1;
kf.push({
transform:"translate3d(" + r2(Math.sin(ph_)* spec.amp * fall)+ "px," + r2(Math.cos(ph_ * 1.3)* spec.amp * .6 * fall)+ "px,0) rotate(" +
(+(Math.sin(ph_ * .8)* spec.rot * fall).toFixed(3))+ "deg)",
offset:p
});
}
return kf;
}
var KO_SHAKE={amp:12,dur:420,rot:1.1};

function hitstopFor(T,dmg){return dmg >=7?T.hitstopHeavy:dmg >=3?T.hitstopMid:T.hitstopLight;}
function hitCue(dmg){return dmg >=7?"hit7":dmg >=3?"hit3":"hit1";}



function flipDelta(f,l){
if(!f||!l||!l.w||!l.h)return null;
var dx=(f.x + f.w / 2)-(l.x + l.w / 2),dy=(f.y + f.h / 2)-(l.y + l.h / 2),sx=f.w / l.w,sy=f.h / l.h;
if(Math.abs(dx)< .5&&Math.abs(dy)< .5&&Math.abs(sx - 1)< .001&&Math.abs(sy - 1)< .001)return null;
return{dx:dx,dy:dy,sx:sx,sy:sy};
}


function flyIn(items,role,from,glim,at,c){
var T=c.T,E=c.E,lf=lifted(from),a=c.d(T.press),fl=c.d(T.std + 40),st=c.d(80);
items.push(it(role,at,a,[{transform:tf(from)},{transform:tf(lf)}],E.out));
items.push(it(role,at + a,fl,[{transform:tf(lf)},{transform:tf(scaled(glim,1.04))}],E.out));
items.push(it(role,at + a + fl,st,[{transform:tf(scaled(glim,1.04))},{transform:tf(glim)}],E.out));
return at + a + fl;
}


function strikePhase(b,c){
var P=b.pose||{},items=[];
if(!c.rm&&P.home&&P.hit&&b.lunge !==false){
var vx=P.hit.x - P.home.x,vy=P.hit.y - P.home.y,m=Math.sqrt(vx * vx + vy * vy)||1;
var back={x:P.home.x - vx / m * 8,y:P.home.y - vy / m * 8,s:P.home.s,r:P.home.r};
var w=c.d(c.T.fast),l=c.d(90);
items.push(it("attacker",0,w,[{transform:tf(P.home)},{transform:tf(back)}],c.E.out));
items.push(it("attacker",w,l,[{transform:tf(back)},{transform:tf(P.hit)}],c.E["in"]));
}
return ph("strike",items,[]);
}





var KINDS={};


KINDS.select={lane:"now",hooks:[],phases:[function(b,c){
var P=b.pose||{},lf=P.lift||lifted(P.rest),items=[];
items.push(it("card",0,c.d(c.T.press),[{transform:tf(P.rest)},{transform:tf(lf)}],c.E.out,{keep:true}));
if(!c.rm)items.push(it("chips",0,c.d(c.T.fast),fadeKf(0,1),c.E.out,{keep:true}));
else items.push(it("chips",0,0,fadeKf(0,1),"linear",{keep:true}));
return ph("lift",items,[cue(0,"select")]);
}]};
KINDS.deselect={lane:"now",hooks:[],phases:[function(b,c){
var P=b.pose||{},lf=P.lift||lifted(P.rest);
return ph("settle",[
it("card",0,c.d(c.T.fast),[{transform:tf(lf)},{transform:tf(P.rest)}],c.E.out,{keep:true}),
it("chips",0,c.d(c.T.fast),fadeKf(1,0),c.E.out,{keep:true})],[]);
}]};
KINDS.refuse={lane:"now",hooks:[],phases:[function(b,c){
var P=b.pose||{},rest=P.rest||{x:0,y:0,s:1},xs=[0,4,-4,4,0],kf=[];
xs.forEach(function(x,i){kf.push({transform:tf(moved(rest,x,0)),offset:i / (xs.length - 1)});});
return ph("nudge",[it("card",0,c.rm?0:140,kf,"linear")],[cue(0,"tap")]);
}]};
KINDS.fade={lane:"now",hooks:[],phases:[function(b,c){
var from=b["in"]?0:1,to=b["in"]?1:0;
return ph("fade",[it("target",0,c.rm?0:c.f(c.T.fast),fadeKf(from,to),"linear",{keep:true})],[]);
}]};



KINDS.rise={lane:"now",hooks:["commit"],phases:[function(b,c){
return ph("rise",[
it("sheet",0,c.d(c.T.emph),[{transform:"translate3d(0,100%,0)"},{transform:"translate3d(0,0,0)"}],c.E.out,{keep:true}),
it("scrim",0,c.d(c.T.fast),fadeKf(0,1),"linear",{keep:true})],[]);
}]};
KINDS.drop={lane:"now",hooks:["commit"],phases:[function(b,c){
return ph("drop",[
it("sheet",0,c.d(c.T.std),[{transform:"translate3d(0,0,0)"},{transform:"translate3d(0,100%,0)"}],c.E["in"],{keep:true}),
it("scrim",0,c.d(c.T.fast),fadeKf(1,0),"linear",{keep:true})],[]);
}]};


KINDS.play={lane:"q",hooks:["commit"],phases:[
function(b,c){
var P=b.pose||{},items=[],cues=[],end=flyIn(items,"card",P.from,P.glimpse,0,c);
(b.extras||[]).forEach(function(x,i){flyIn(items,"x" + i,x.from,x.glimpse,c.d(STAGGER)*(i + 1),c);});
if(b.reveal)items.push(it("back",0,0,fadeKf(1,0),"linear",{keep:true}));
cues.push(cue(end,"slap"));
return ph("fly",items,cues);
},
function(b,c){return holdPhase("hold",c.hold(b.hold||"own"));},
function(b,c){
var P=b.pose||{},T=c.T,E=c.E,sd=c.d(T.std),items=[],slot=P.slot;
if(b.attack&&slot)slot={x:slot.x,y:slot.y,s:slot.s,r:b.tilt==null?1.5:b.tilt};
items.push(it("card",0,sd,[{transform:tf(P.glimpse)},{transform:tf(slot)}],E.inout));
(b.extras||[]).forEach(function(x,i){items.push(it("x" + i,0,sd,[{transform:tf(x.glimpse)},{transform:tf(x.to)}],E.inout));});
(b.slides||[]).forEach(function(s){items.push(it(s.role,0,sd,[{transform:tf(s.from)},{transform:tf(s.to)}],E.inout));});
if(b.attack&&!c.rm)items.push(it("badge",0,sd,[{transform:"scale(1)"},{transform:"scale(1.25)",offset:.5},{transform:"scale(1)"}],E.out));
return ph("land",items,[]);
}]};


KINDS.reaction={lane:"q",hooks:["commit"],phases:[
function(b,c){
var P=b.pose||{},g=scaled(P.glimpse,.7),fl=c.d(c.T.std);
return ph("fly",[it("card",0,fl,[{transform:tf(P.from)},{transform:tf(g)}],c.E.out)],[cue(fl,"slap",{gain:.7})]);
},
function(b,c){return holdPhase("hold",c.hold("reactionOwn"));},
function(b,c){
var P=b.pose||{},sd=c.d(c.T.std),items=[it("card",0,sd,[{transform:tf(scaled(P.glimpse,.7))},{transform:tf(P.slot)}],c.E.inout)];
if(!c.rm)items.push(it("number",0,sd,pulseKf(1.25),c.E.out));
return ph("land",items,[]);
}]};


function slabSide(b){return b.side==="right"?1:-1;}
KINDS.announce={lane:"q",hooks:["commit"],phases:[
function(b,c){
var P=b.pose||{},T=c.T,E=c.E,s=slabSide(b),items=[],cues=[],g=P.glimpse;
var gl=scaled(g,1.04);
if(c.rm){
var fd=c.fade();
items.push(it("slab",0,fd,fadeKf(0,1),"linear"));
items.push(it("card",0,fd,[{transform:tf(g),opacity:0},{transform:tf(g),opacity:1}],"linear"));
if(b.reveal !==false)items.push(it("back",0,0,fadeKf(1,0),"linear",{keep:true}));
(b.extras||[]).forEach(function(x,i){items.push(it("x" + i,0,fd,[{transform:tf(x.glimpse),opacity:0},{transform:tf(x.glimpse),opacity:1}],"linear"));});
items.push(it("scrim",0,fd,fadeKf(0,1),"linear"));
cues.push(cue(0,"thud"),cue(fd,"slap",b.reaction?{gain:.7}:null));
return ph("enter",items,cues);
}
var sl=c.d(T.slam),at=c.d(60),fl=c.d(T.emph);
items.push(it("slab",0,sl,[
{transform:"translate3d(" +(100 * s)+ "%,0,0)",opacity:1},{transform:"translate3d(" +(-10 * s)+ "px,0,0)",opacity:1,offset:.7},
{transform:"translate3d(0,0,0)",opacity:1}],E.out));
items.push(it("card",at,fl,[{transform:tf(P.back||g),opacity:0},{transform:tf(gl),opacity:1,offset:.8},{transform:tf(g),opacity:1}],E.out));
if(b.reveal !==false)items.push(it("back",at,0,fadeKf(1,0),"linear",{keep:true}));
(b.extras||[]).forEach(function(x,i){
items.push(it("x" + i,at + c.d(STAGGER)*(i + 1),fl,[{transform:tf(x.from||P.back||x.glimpse),opacity:0},{transform:tf(x.glimpse),opacity:1}],E.out));
});
items.push(it("scrim",0,c.d(T.fast),fadeKf(0,1),"linear"));
cues.push(cue(0,"thud"),cue(at + fl,"slap",b.reaction?{gain:.7}:null));
return ph("enter",items,cues);
},
function(b,c){return holdPhase("hold",c.hold(b.reaction?"reaction":b.look?"look":"announce"));},
function(b,c){
var P=b.pose||{},T=c.T,E=c.E,s=slabSide(b),items=[];
if(c.rm){
var fd=c.fade();
items.push(it("slab",0,fd,fadeKf(1,0),"linear"));
items.push(it("card",0,fd,fadeKf(1,0),"linear"));
(b.extras||[]).forEach(function(x,i){items.push(it("x" + i,0,fd,fadeKf(1,0),"linear"));});
items.push(it("scrim",0,fd,fadeKf(1,0),"linear"));
return ph("leave",items,[]);
}
items.push(it("slab",0,c.d(T.fast + 40),[{transform:"translate3d(0,0,0)",opacity:1},{transform:"translate3d(" +(-s * 100)+ "%,0,0)",opacity:0}],E["in"]));
items.push(it("scrim",0,c.d(T.fast),fadeKf(1,0),"linear"));

items.push(b.fadeOut?it("card",0,c.d(T.fast),[{transform:tf(P.glimpse),opacity:1},{transform:tf(P.glimpse),opacity:0}],"linear")
:it("card",0,c.d(T.std),[{transform:tf(P.glimpse),opacity:1},{transform:tf(P.dest),opacity:1}],E.inout));
(b.extras||[]).forEach(function(x,i){items.push(it("x" + i,0,c.d(T.std),[{transform:tf(x.glimpse),opacity:1},{transform:tf(x.to),opacity:1}],E.inout));});
return ph("leave",items,[]);
}]};


KINDS.pitch={lane:"q",hooks:["commit"],phases:[function(b,c){
var T=c.T,E=c.E,items=[],cues=[],cards=b.cards||[];
cards.forEach(function(x,i){
var role="p" + i,st=c.d(STAGGER)* i,lf=lifted(x.from),a=c.d(T.press),fl=c.d(T.std - 10),land=st + a + fl;
items.push(it(role,st,a,[{transform:tf(x.from)},{transform:tf(lf)}],E.out));
items.push(it(role,st + a,fl,[{transform:tf(lf)},{transform:tf(x.pile)}],E.out));
items.push(it(role,land,c.d(T.std),[{transform:tf(scaled(x.pile,1.06))},{transform:tf(x.pile)}],E.out));
cues.push(cue(land,"pitch"));
if(!c.rm)items.push(it(["pip" + i,"pip"],land,c.d(T.std),pulseKf(1.7),E.slam));
});
return ph("pitch",items,cues);
}]};


KINDS.block={lane:"q",hooks:["commit"],phases:[function(b,c){
var T=c.T,E=c.E,items=[],cues=[],bl=b.blockers||[],first=0;
bl.forEach(function(x,i){
var role="b" + i,st=c.d(STAGGER)* i,lf=lifted(x.from),a=c.d(T.press),fl=c.d(T.std),land=st + a + fl;
if(i===0)first=land;
items.push(it(role,st,a,[{transform:tf(x.from)},{transform:tf(lf)}],E.out));
items.push(it(role,st + a,fl,[{transform:tf(lf)},{transform:tf(x.to)}],E.out));
if(!c.rm)items.push(it("n" + i,land,c.d(T.std),pulseKf(1.25),E.out));
});
if(bl.length)cues.push(cue(first,"block"));
if(!c.rm)items.push(it("total",first,c.d(T.std),pulseKf(1.25),E.out));
return ph("block",items,cues);
}]};


KINDS.goagain={lane:"q",hooks:["commit"],phases:[function(b,c){
var T=c.T,E=c.E,P=b.pose||{},items=[],sd=c.d(T.std);
if(P.card)items.push(it("card",0,c.d(T.fast),[{transform:tf(P.card)},{transform:tf(moved(P.card,0,-6))}],E.out,{keep:true}));
if(c.rm)items.push(it("chip",0,c.fade(),fadeKf(0,1),"linear",{keep:true}));
else{
items.push(it("chip",0,sd,[{transform:"translate3d(-14px,0,0) scale(.8)",opacity:0},{transform:"translate3d(0,0,0) scale(1.08)",opacity:1,offset:.5},
{transform:"translate3d(0,0,0) scale(1)",opacity:1}],E.slam,{keep:true}));
items.push(it("ring",0,c.d(T.emph),[{transform:"scale(1)",opacity:.9},{transform:"scale(3.2)",opacity:0}],E.out));
items.push(it("pip",c.d(T.emph),sd,pulseKf(1.8),E.slam));
}
return ph("goagain",items,[cue(0,"goagain")]);
}]};


KINDS.draw={lane:"q",hooks:["commit"],phases:[function(b,c){
var T=c.T,E=c.E,items=[],cues=[],step=c.d(b.step||90);
(b.cards||[]).forEach(function(x,i){
var role="c" + i,at=step * i;
items.push(it(role,at,c.d(T.std),[{transform:tf(x.from)},{transform:tf(x.to)}],E.out));
if(x.flip&&!c.rm)items.push(it("f" + i,at + c.d(160),c.d(140),[{transform:"rotateY(180deg)"},{transform:"rotateY(0deg)"}],E.out));
else if(x.flip)items.push(it("f" + i,at,0,[{transform:"rotateY(0deg)"},{transform:"rotateY(0deg)"}],"linear"));
cues.push(cue(at,"draw",{gain:Math.pow(10,-6 * i / 20)}));
});
return ph("deal",items,cues);
}]};


KINDS.arsenal={lane:"q",hooks:["commit"],phases:[function(b,c){
var P=b.pose||{},T=c.T,fl=c.d(T.std);
return ph("set",[
it("card",0,fl,[{transform:tf(P.from)},{transform:tf(P.to)}],c.E.out),
it("card",fl,c.d(80),[{transform:tf(P.to)},{transform:tf(moved(P.to,0,4)),offset:.5},{transform:tf(P.to)}],c.E.out)],
[cue(fl,"slap")]);
}]};


KINDS.chainResolve={lane:"q",hooks:["commit"],phases:[function(b,c){
var T=c.T,E=c.E,items=[],cues=[],links=b.links||[],t0=c.d(T.fast),last=t0;
if(!c.rm)items.push(it("overlay",0,c.d(T.fast),[{opacity:0},{opacity:.5,offset:.5},{opacity:0}],"linear"));
links.forEach(function(x,i){
var at=t0 + c.d(STAGGER)* i,sd=c.d(T.std);
items.push(it("l" + i,at,sd,[{transform:tf(x.from)},{transform:tf(x.to)}],E.inout));
if(!c.rm)items.push(it("gy",at + sd,c.d(T.fast),[{transform:"scale(1.06)"},{transform:"scale(1)"}],E.out));
last=Math.max(last,at + sd);
});
(b.slides||[]).forEach(function(s){items.push(it(s.role,last,c.d(T.std),[{transform:tf(s.from)},{transform:tf(s.to)}],E.inout));});
if(!c.rm)items.push(it("dim",last,c.d(T.fast),[{opacity:1},{opacity:.6,offset:.5},{opacity:1}],"linear"));
return ph("resolve",items,cues);
}]};


KINDS.turn={lane:"q",hooks:["commit"],phases:[function(b,c){



var T=c.T,E=c.E,items=[],a=b.faces?(b.flip||[0,180]):[0,360],mid=(a[0]+ a[1]) / 2,hump=b.hump==null?1.9:b.hump;
var rest="rotateY(" + a[1]+ "deg) scale(1)";
items.push(it("medal",0,c.d(T.emph + 120),c.rm?[{transform:rest},{transform:rest}]:
[{transform:"rotateY(" + a[0]+ "deg) scale(1)"},{transform:"rotateY(" + mid + "deg) scale(" + hump + ")",offset:.5},{transform:rest}],E.inout,{keep:true}));

var s=slabSide(b),bIn=c.rm?0:c.d(342),bRest=c.skipping?0:c.hold("banner"),bOut=c.rm?0:c.d(270),bLen=bIn + bRest + bOut;
if(bLen > 0){
var o1=r2(bIn / bLen),o2=r2((bIn + bRest) / bLen);
items.push(it("banner",0,rnd(bLen),c.rm?[{opacity:1,offset:0},{opacity:1,offset:o2},{opacity:0,offset:1}]:
[{transform:"translate3d(" +(100 * s)+ "%,0,0)",opacity:1,offset:0},{transform:"translate3d(0,0,0)",opacity:1,offset:o1},
{transform:"translate3d(0,0,0)",opacity:1,offset:o2},{transform:"translate3d(" +(-100 * s)+ "%,0,0)",opacity:0,offset:1}],E.inout));
}
items.push(it("glow",c.d(700),c.d(T.fast),fadeKf(0,.6),"linear",{keep:true}));
return ph("turn",items,[cue(0,"turn")]);
}]};


KINDS.start={lane:"q",hooks:["commit"],skipCap:300,phases:[
function(b,c){
var T=c.T,E=c.E,P=b.pose||{},items=[],cues=[],rm=c.rm;
items.push(it("mat",0,c.d(T.std),fadeKf(0,1),E.out,{keep:true}));
[["heroA","barA",120],["heroB","barB",200]].forEach(function(h){
var x=P[h[0]]||{};
items.push(it(h[0],c.d(h[2]),c.d(T.emph),[{transform:tf(x.from)},{transform:tf(x.to)}],E.out,{keep:true}));
items.push(it(h[1],c.d(h[2]+ 40),c.d(T.std),[{transform:"scaleX(0)"},{transform:"scaleX(1)"}],E.out,{keep:true}));
cues.push(cue(c.d(h[2]),"slap"));
});
var cp=P.coin||{x:0,y:0,s:1},up=moved(cp,0,-120),t0=c.d(800),spin=c.d(600);
items.push(it("coin",t0,spin,[
{transform:tf(cp)+ " rotateX(0deg)",opacity:0,easing:E.out},
{transform:tf(moved(cp,0,-60))+ " rotateX(270deg)",opacity:1,offset:.01,easing:E.out},
{transform:tf(up)+ " rotateX(540deg)",opacity:1,offset:.5,easing:E["in"]},
{transform:tf(cp)+ " rotateX(1080deg)",opacity:1}],"linear",{keep:true}));
items.push(it("coin",t0 + spin,c.d(100),[{transform:tf(scaled(cp,1.15))+ " rotateX(1080deg)"},{transform:tf(cp)+ " rotateX(1080deg)"}],E.out,{keep:true}));
cues.push(cue(t0 + spin,"coin"),cue(t0 + spin,"slap"));
var w0=c.d(1500);
items.push(it("win",w0,rm?c.fade():c.d(T.slam),rm?fadeKf(0,1):[
{transform:"translate3d(-100%,0,0)",opacity:1},{transform:"translate3d(10px,0,0)",opacity:1,offset:.7},{transform:"translate3d(0,0,0)",opacity:1}],E.out));
if(P.medal)items.push(it("medal",w0,c.d(T.emph),[{transform:"rotateY(" + P.medal[0]+ "deg) scale(1)"},{transform:"rotateY(" + P.medal[1]+ "deg) scale(1.14)",offset:.5},
{transform:"rotateY(" + P.medal[1]+ "deg) scale(1)"}],E.inout,{keep:true}));

return ph("open",items,cues,{len:rnd(w0 +(rm?c.fade():c.d(T.slam)))});
},
function(b,c){return holdPhase("hold",c.holdMs(380));},
function(b,c){
return ph("leave",[it("win",0,c.rm?c.fade():c.d(c.T.fast + 40),c.rm?fadeKf(1,0):[{transform:"translate3d(0,0,0)",opacity:1},{transform:"translate3d(100%,0,0)",opacity:0}],c.E["in"])],[]);
}]};



var KO_DIM=.58;




KINDS.ko={lane:"q",hooks:["contact","commit"],phases:[strikePhase,
function(b,c){
var T=c.T,E=c.E,P=b.pose||{},items=[],cues=b.after?[]:[cue(0,"hit7",{gain:1})];
if(c.rm){
items.push(it("flash",0,c.fade(),fadeKf(.9,0),"linear"));
items.push(it("dim",0,0,fadeKf(0,KO_DIM),"linear",{keep:true}));
items.push(it("sky",0,0,fadeKf(0,1),"linear",{keep:true}));
items.push(it("result",0,0,fadeKf(0,1),"linear",{keep:true}));
if(P.loser)items.push(it("loser",0,0,[{transform:tf(moved(P.loser,0,90)),opacity:0},{transform:tf(moved(P.loser,0,90)),opacity:0}],"linear",{keep:true}));
cues.push(cue(120,b.end||"ko"));
return ph("contact",items,cues,{hook:"contact"});
}
var hs=b.after?0:c.hs(T.hitstopKo);
items.push(it("flash",0,c.f(140),fadeKf(.9,0),E.out));
if(!b.after)items.push(it("world",hs,c.f(KO_SHAKE.dur),shakeKeyframes(KO_SHAKE),"linear"));
if(b.from !=null&&b.to !=null)
items.push(it("ghost",hs,c.d(T.ghostDrain),[{transform:"scaleX(" + r2(b.from)+ ")"},{transform:"scaleX(" + r2(b.to)+ ")"}],E.inout,{keep:true}));
if(P.loser)items.push(it("loser",hs,c.d(520),[{transform:tf(P.loser),opacity:1},{transform:tf({x:P.loser.x,y:P.loser.y + 90,s:P.loser.s,r:6}),opacity:0}],E["in"],{keep:true}));
items.push(it("dim",hs,c.d(T.emph + 120),fadeKf(0,KO_DIM),E.out,{keep:true}));
items.push(it("sky",hs + c.d(120),c.d(640),fadeKf(0,1),E.out,{keep:true}));
cues.push(cue(hs,b.end||"ko"));
items.push(it("sweep",hs + c.d(220),c.d(520),[{transform:"scaleX(0)",opacity:1},{transform:"scaleX(1)",opacity:1,offset:.6},{transform:"scaleX(1)",opacity:0}],E.out));
items.push(it("result",hs + c.d(440),c.d(T.slam + 60),[{transform:"scale(1.6)",opacity:0},{transform:"scale(.96)",opacity:1,offset:.6},{transform:"scale(1)",opacity:1}],E.slam,{keep:true}));
return ph("contact",items,cues,{hook:"contact"});
},
function(b,c){return holdPhase("result",c.hold("result"),RESULT_LOCK);}]};


KINDS.tell={lane:"q",hooks:["commit"],phases:[function(b,c){return holdPhase("tell",c.skipping?0:c.d(260));}]};



var FORM_DIM=.84,FORM_W=236;
KINDS.form={lane:"q",hooks:["commit"],phases:[
function(b,c){
var T=c.T,E=c.E,g=(b.pose||{}).glimpse,items=[],keep={keep:true};

var turn=function(p,x){return tf(p)+ " translateX(" + FORM_W / 2 + "px) scaleX(" + x + ") translateX(" +(-FORM_W / 2)+ "px)";};
if(c.rm){
var fd=c.fade();
items.push(it("dim",0,fd,fadeKf(0,FORM_DIM),"linear",keep),it("now",0,fd,[{transform:tf(g),opacity:0},{transform:tf(g),opacity:1}],"linear",keep),it("title",0,fd,fadeKf(0,1),"linear",keep));
return ph("turn",items,[cue(0,"turn")]);
}
var a=c.d(T.emph),w=c.d(260),h1=c.d(190),h2=c.d(300),t1=a + w,t2=t1 + h1;
items.push(it("dim",0,a,fadeKf(0,FORM_DIM),E.out,keep));
items.push(it("was",0,a,[{transform:tf(scaled(g,.82)),opacity:0},{transform:tf(g),opacity:1}],E.out,keep));
items.push(it("was",t1,h1,[{transform:turn(g,1),opacity:1},{transform:turn(scaled(g,1.05),.02),opacity:1}],E["in"],keep));
items.push(it("was",t2,0,[{opacity:0},{opacity:0}],"linear",keep));
items.push(it("now",t2,h2,[{transform:turn(scaled(g,1.05),.02),opacity:1},{transform:turn(scaled(g,1.08),1),opacity:1,offset:.6},{transform:turn(g,1),opacity:1}],E.out,keep));
items.push(it("sweep",t2 - c.d(60),c.d(520),[{transform:"scaleX(0)",opacity:1},{transform:"scaleX(1)",opacity:1,offset:.5},{transform:"scaleX(1)",opacity:0}],E.out));
items.push(it("title",t2 + c.d(120),c.d(T.slam + 60),[{transform:"scale(1.5)",opacity:0},{transform:"scale(.97)",opacity:1,offset:.6},{transform:"scale(1)",opacity:1}],E.slam,keep));
return ph("turn",items,[cue(0,"turn"),cue(t2,"thud"),cue(t2 + c.d(120),"slap")]);
},
function(b,c){return holdPhase("hold",c.hold("look"));},
function(b,c){
var f=c.rm?c.fade():c.d(c.T.std),g=(b.pose||{}).glimpse;
return ph("leave",[it("dim",0,f,fadeKf(FORM_DIM,0),"linear",{keep:true}),it("title",0,f,fadeKf(1,0),"linear",{keep:true}),
it("now",0,f,[{transform:tf(g),opacity:1},{transform:tf(c.rm?g:scaled(g,.9)),opacity:0}],"linear")],[]);
}]};


KINDS.sheet={lane:"q",hooks:["commit"],phases:[function(b,c){
return ph("rise",[it("sheet",0,c.d(c.T.emph),[{transform:"translate3d(0,100%,0)"},{transform:"translate3d(0,0,0)"}],c.E.out,{keep:true})],[]);
}]};



KINDS.move={lane:"q",hooks:["mutate","commit"],phases:[function(b,c){
var uids=b.uids||[],first=uids.map(function(u){return c.measure(c.el("uid:" + u));}),items=[];
if(b.mutate)b.mutate(b);
uids.forEach(function(u,i){
var dl=flipDelta(first[i],c.measure(c.el("uid:" + u)));
if(!dl)return;
items.push(it("uid:" + u,c.d(STAGGER)* i,c.d(b.dur||c.T.std),[
{transform:"translate3d(" + r2(dl.dx)+ "px," + r2(dl.dy)+ "px,0) scale(" + r2(dl.sx)+ "," + r2(dl.sy)+ ")"},
{transform:"translate3d(0,0,0) scale(1,1)"}],c.E.inout));
});
return ph("flip",items,[]);
}]};

[STRIKE,CHANGE].forEach(function(M){if(M)Object.assign(KINDS,M.kinds({it:it,ph:ph,cue:cue,fadeKf:fadeKf,shakeSpec:shakeSpec,shakeKeyframes:shakeKeyframes,hitstopFor:hitstopFor,hitCue:hitCue,KO_SHAKE:KO_SHAKE}));});
var KIND_NAMES=Object.keys(KINDS);


function plan(beat,o){
o=o||{};
var def=KINDS[beat.kind];
if(!def)throw new Error("unknown beat kind: " + beat.kind);
var tk=o.tokens||{T:FALLBACK,E:FALLBACK_EASE};
var c=makeCtx({T:tk.T,E:tk.E,rm:o.rm,sp:speedOf(o.speed),linger:o.linger,accel:o.accel,skipping:o.skipping,cap:o.cap,el:o.el,measure:o.measure});
return def.phases.map(function(f){return f(beat,c);});
}
function total(phases){return rnd(phases.reduce(function(n,p){return n + p.len;},0));}




function domAnimate(el,kf,o){
try{
return el.animate(kf,{duration:Math.max(o.duration,.01),delay:o.delay||0,easing:o.easing||"linear",fill:"both"});
}catch(e){return null;}
}
function defaultWill(el,on){try{el.style.willChange=on?"transform, opacity":"";}catch(e){}}
function defaultMeasure(el){
if(!el||!el.getBoundingClientRect)return null;
var r=el.getBoundingClientRect();
return{x:r.left,y:r.top,w:r.width,h:r.height};
}


function table(rootEl,sel){
var e=rootEl.querySelector(sel);
if(!e||!e.closest||!e.closest('[data-b="page-you"], [data-b="page-opp"]'))return e;
var all=rootEl.querySelectorAll?rootEl.querySelectorAll(sel):[];
for(var i=0;i < all.length;i++)if(!all[i].closest('[data-b="page-you"], [data-b="page-opp"]'))return all[i];
return null;
}

function makeResolver(rootEl){
function one(role,beat){
var e=beat.els&&beat.els[role];
if(e&&typeof e==="object")return e;
var sel=typeof e==="string"?e:role;
if(!rootEl||typeof sel !=="string")return null;
try{
if(sel.indexOf("uid:")===0)return table(rootEl,'[data-uid="' + sel.slice(4).replace(/"/g,'\\"')+ '"]');
if(typeof e==="string")return rootEl.querySelector(e);
}catch(err){}
return null;
}
return function(role,beat){
if(Array.isArray(role)){for(var i=0;i < role.length;i++){var f=one(role[i],beat);if(f)return f;}return null;}
return one(role,beat);
};
}

function create(opts){
opts=opts||{};
var G=typeof globalThis !=="undefined"?globalThis:{};
var tk=opts.tokens||readTokens(opts.root),T=tk.T,E=tk.E;
var now=opts.now||function(){return(G.performance&&G.performance.now)?G.performance.now():Date.now();};
var setT=opts.setTimer||function(f,ms){return setTimeout(f,ms);};
var clrT=opts.clearTimer||function(h){clearTimeout(h);};
var animate=opts.animate||domAnimate;
var resolveRole=opts.resolve||makeResolver(opts.root);
var measure=opts.measure||defaultMeasure;
var will=opts.will||defaultWill;
var vibrate=opts.vibrate===undefined?(G.navigator&&G.navigator.vibrate?function(p){try{G.navigator.vibrate(p);}catch(e){}}:null):opts.vibrate;
var rmOpt=opts.reduceMotion,rmSet=null;
if(rmOpt===undefined){try{rmOpt=G.matchMedia?function(){return G.matchMedia("(prefers-reduced-motion: reduce)").matches;}:false;}catch(e){rmOpt=false;}}
var sp=speedOf(opts.speed),spArg=opts.speed,linger=opts.linger==null?null:+opts.linger;

var queue=[],cur=null,runs=[],kickTimer=null,accel=false,flushing=false,spare=null,disposed=false,idleWaiters=[],seq=0,willLive=0;

function rm(){return rmSet !=null?rmSet:!!(typeof rmOpt==="function"?rmOpt():rmOpt);}
function audio(){return opts.audio||G.DawnUIAudio||null;}
function safe(fn,self,arg){if(typeof fn==="function"){try{return fn.call(self,arg);}catch(e){if(opts.onError){try{opts.onError(e);}catch(e2){}}}}}
function emit(type,beat){safe(opts.onEvent,null,{type:type,beat:beat});}


function warm(beat){
if(beat._warm||!beat.els)return;
beat._warm=[];
for(var k in beat.els){
var e=beat.els[k];
if(e&&typeof e==="object"&&willLive < WILL_CAP&&beat._warm.indexOf(e)< 0){will(e,true);beat._warm.push(e);willLive++;}
}
}
function cool(beat){
if(!beat._warm)return;
beat._warm.forEach(function(e){will(e,false);willLive--;});
beat._warm=null;
}

function checkIdle(){
if(cur||queue.length||kickTimer !=null||runs.length)return;
var w=idleWaiters;idleWaiters=[];
w.forEach(function(f){f();});
emit("idle",null);
}
function kick(ms){
if(disposed||cur||kickTimer !=null)return;
if(!queue.length&&!flushing){checkIdle();return;}
kickTimer=setT(function(){kickTimer=null;startNext();},ms||0);
}

function instant(beat){
var def=KINDS[beat.kind];
emit("beatstart",beat);
safe(beat.begin,beat,beat);
(def.hooks||[]).forEach(function(h){safe(beat[h],beat,beat);});
emit("beatend",beat);
}

function startNext(){
if(cur||disposed)return;
if(flushing){
while(queue.length&&!(spare&&queue[0].kind===spare))instant(queue.shift());
flushing=false;accel=false;
if(!queue.length){checkIdle();return;}
}
var b=queue.shift();
if(!b){checkIdle();return;}
var depth=queue.length + 1;
if(depth > ACCEL_AT)accel=true;else if(depth <=1)accel=false;
startRun(b,"q",accel);
if(queue[0])warm(queue[0]);
}

function startRun(beat,lane,acc){
var run={beat:beat,def:KINDS[beat.kind],lane:lane,idx:0,anims:[],cueTimers:[],skipping:false,held:false,waitRelease:false,ended:false,
phase:null,phaseStart:0,phaseEnd:0,phaseTimer:null,accel:!!acc,wasSkipped:false,readyTimer:null};
runs.push(run);
if(lane==="q")cur=run;
emit("beatstart",beat);
warm(beat);
safe(beat.begin,beat,beat);
var veil=beat.ready&&beat.ready.veil,go=function(){if(run.go){run.go=null;clrT(run.readyTimer);if(veil)veil(false);next(run);}};
if(beat.ready&&typeof beat.ready.then==="function"){
run.go=go;if(veil)veil(true);
run.readyTimer=setT(go,READY_CAP);
beat.ready.then(go,go);
}else next(run);
return run;
}

function ctxFor(run){
return makeCtx({T:T,E:E,rm:rm(),sp:sp,linger:linger,accel:run.accel,skipping:run.skipping,cap:run.def.skipCap||T.fast,
el:function(role){return resolveRole(role,run.beat);},measure:measure});
}

function next(run){
if(run.ended||disposed)return;
if(run.idx >=run.def.phases.length){finish(run);return;}
var c=ctxFor(run),ph_=run.def.phases[run.idx++](run.beat,c);
run.phase=ph_;run.phaseStart=now();run.cueTimers=[];
if(ph_.hook){
safe(run.beat[ph_.hook],run.beat,run.beat);
if(ph_.hook==="contact"&&vibrate&&!c.rm){
var dmg=run.beat.dmg||(run.beat.kind==="ko"||run.beat.kind==="lethal"?7:1);
if(run.beat.kind !=="prevent"&&run.beat.kind !=="lifegain"&&!run.beat.after)vibrate(dmg >=7?[40]:dmg >=3?[20]:[10]);
}
}
ph_.items.forEach(function(item){
var el=resolveRole(item.role,run.beat);
if(!el)return;
var a=animate(el,item.kf,{duration:item.dur,delay:item.at,easing:item.ease,fill:"both"});
if(a)run.anims.push({a:a,el:el,keep:!!item.keep,end:endPose(item.kf)});
});
ph_.cues.forEach(function(q){
if(q.at <=0)playCue(q);
else run.cueTimers.push(setT(function(){playCue(q);},q.at));
});
if(ph_.len <=0){next(run);return;}
run.phaseEnd=run.phaseStart + ph_.len;
run.phaseTimer=setT(function(){phaseDone(run);},ph_.len);
}
function phaseDone(run){
if(run.ended)return;
run.phaseTimer=null;
if(run.phase.hold&&run.held){run.waitRelease=true;return;}
next(run);
}
function playCue(q){
var a=audio();
if(!a||!a.cue)return;
try{a.cue(q.name,{gain:q.gain,pitch:q.pitch,link:q.link,dark:q.dark});}catch(e){}
}





function endPose(kf){
var o={},i,f;
for(i=kf.length - 1;i >=0;i--){
f=kf[i];
if(o.transform===undefined&&"transform" in f)o.transform=f.transform;
if(o.opacity===undefined&&"opacity" in f)o.opacity=f.opacity;
}
return o;
}
function dropAnims(run){
var caps=[];
run.anims.forEach(function(x){
if(!x.keep)return;
if(x.el&&x.el.style)caps.push({el:x.el,pose:x.end});
else{try{if(x.a.commitStyles)x.a.commitStyles();}catch(e){}}
});
run.anims.forEach(function(x){try{x.a.cancel();}catch(e){}});
caps.forEach(function(c){
try{
if(c.pose.transform !==undefined)c.el.style.transform=c.pose.transform;
if(c.pose.opacity !==undefined)c.el.style.opacity=c.pose.opacity;
}catch(e){}
});
run.anims=[];
}
function finish(run){
if(run.ended)return;
run.ended=true;
clrT(run.phaseTimer);clrT(run.readyTimer);
run.cueTimers.forEach(clrT);
dropAnims(run);
cool(run.beat);
safe(run.beat.commit,run.beat,run.beat);
var i=runs.indexOf(run);if(i >=0)runs.splice(i,1);
emit("beatend",run.beat);
if(run.lane==="q"){cur=null;kick(run.wasSkipped?GAP_AFTER_SKIP:0);}
else checkIdle();
}

function skipRun(run){
if(!run||run.ended)return false;
var ph_=run.phase;
if(run.go){run.go();}
if(ph_&&ph_.hold){
if(ph_.lock&&now()- run.phaseStart < ph_.lock)return false;
run.skipping=run.wasSkipped=true;run.held=false;run.waitRelease=false;
clrT(run.phaseTimer);run.phaseTimer=null;
next(run);
return true;
}
run.skipping=run.wasSkipped=true;run.held=false;
run.cueTimers.forEach(clrT);run.cueTimers=[];
var cap=run.def.skipCap||T.fast,rem=run.phaseEnd - now();
if(rem > cap){
clrT(run.phaseTimer);
run.phaseEnd=now()+ cap;
run.phaseTimer=setT(function(){phaseDone(run);},cap);
var rate=rem / cap;
run.anims.forEach(function(x){try{x.a.updatePlaybackRate(rate);}catch(e){}});
}
return true;
}




function joinHooks(a,b,def){
(def.hooks||[]).forEach(function(h){var fa=a[h],fb=b[h];if(typeof fb !=="function")return;
a[h]=function(x){if(typeof fa==="function")fa.call(a,x);fb.call(b,x);};});
return a;
}
var api={

enqueue:function(beat){
if(disposed||!beat||!KINDS[beat.kind]){if(opts.onError)safe(opts.onError,null,new Error("unknown beat kind: " +(beat&&beat.kind)));return null;}
var def=KINDS[beat.kind];
beat.id=beat.id||++seq;
if(def.lane==="now"){startRun(beat,"now",false);return beat;}
if(def.merge){
var tail=queue[queue.length - 1];
if(tail&&tail.kind===beat.kind&&def.merge(tail,beat))return joinHooks(tail,beat,def);
if(cur&&cur.beat.kind===beat.kind&&cur.idx <=1&&def.merge(cur.beat,beat))return joinHooks(cur.beat,beat,def);
}
queue.push(beat);
if(queue.length===1&&cur)warm(beat);
kick(0);
return beat;
},

skip:function(){return skipRun(cur);},


tapThrough:function(keep){
var did=false;spare=keep||null;
runs.slice().forEach(function(r){if(r.lane==="now"){dropAnims(r);finish(r);did=true;}});
if(cur&&!(spare&&cur.beat.kind===spare)){skipRun(cur);did=true;}
if(queue.length){flushing=true;did=true;if(!cur){if(kickTimer !=null){clrT(kickTimer);kickTimer=null;}startNext();}}
return did;
},

hold:function(on){
if(!cur)return false;
cur.held=!!on;
emit("hold",cur.beat);
if(!on&&cur.waitRelease){cur.waitRelease=false;next(cur);}
return true;
},
idle:function(){
if(!cur&&!queue.length&&kickTimer==null&&!runs.length)return Promise.resolve();
return new Promise(function(res){idleWaiters.push(res);});
},
speed:function(x){if(x !==undefined){sp=speedOf(x);spArg=x;}return spArg===undefined?"standard":spArg;},

linger:function(ms){if(ms !==undefined)linger=ms==null?null:+ms;return linger;},
reduce:function(v){rmSet=v==null?null:!!v;return rm();},

reduced:function(){return rm();},

warm:function(beat){warm(beat);},
depth:function(){return queue.length +(cur?1:0);},
running:function(){return cur?cur.beat.kind:null;},
next:function(){return queue.length?queue[0].kind:null;},
tokens:function(){return{T:T,E:E};},
dispose:function(){
disposed=true;
runs.slice().forEach(function(r){r.ended=true;clrT(r.phaseTimer);clrT(r.readyTimer);r.cueTimers.forEach(clrT);dropAnims(r);cool(r.beat);});
runs=[];queue=[];cur=null;
if(kickTimer !=null){clrT(kickTimer);kickTimer=null;}
var w=idleWaiters;idleWaiters=[];w.forEach(function(f){f();});
}
};
return api;
}

return{
create:create,plan:plan,total:total,makeCtx:makeCtx,makeResolver:makeResolver,readTokens:readTokens,flipDelta:flipDelta,
shakeSpec:shakeSpec,shakeKeyframes:shakeKeyframes,hitstopFor:hitstopFor,hitCue:hitCue,
kinds:KIND_NAMES,lanes:function(k){return KINDS[k]&&KINDS[k].lane;},
FALLBACK:FALLBACK,FALLBACK_EASE:FALLBACK_EASE,TOKEN_CSS:TOKEN_CSS,EASE_CSS:EASE_CSS,SPEEDS:SPEEDS,
RESULT_HOLD:RESULT_HOLD,RESULT_LOCK:RESULT_LOCK,STAGGER:STAGGER
};
});
