















(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUINotices=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var upper=function(s){return String(s==null?"":s).toUpperCase();};


function noticeOf(d,name){
if(!d)return null;
var who=function(seat){return name?name(seat):"";};
if(d.kind==="hit"){
var own=who(d.side)==="YOU";
return{label:who(d.side)+(own?" · TAKE ":" · TAKES ")+ d.dmg,line:d.source?upper(d.source):"DAMAGE",seat:1 - d.side,n:"−" + d.dmg,bad:true,card:null};
}
if(d.kind==="lifegain")return{label:who(d.side)+(who(d.side)==="YOU"?" · GAIN ":" · GAINS ")+ d.n,line:d.line&&d.line.sub?upper(d.line.sub):"LIFE",seat:d.side,n:"+" + d.n,card:null};
if(d.kind==="prevent")return{label:who(d.side),line:"DAMAGE PREVENTED",seat:d.side,card:null};
if(!d.slab||d.kind==="turn")return null;
return{label:d.slab.label||"",line:d.slab.line||"",seat:d.slab.seat,fx:!!d.slab.fx,card:d.src||d.card||null};
}





var NOT_VERBS={as:1,its:1,"this":1,unless:1,across:1,plus:1,always:1};
var ODD={is:"are",has:"have",was:"were",does:"do",goes:"go",isn:"aren",doesn:"don"};
function youForm(v){
if(ODD[v])return ODD[v];if(NOT_VERBS[v]||!/[^s]s$/.test(v))return v;
return /ies$/.test(v)?v.slice(0,-3)+ "y": /(?:sh|ch|x|ss|zz)es$/.test(v)?v.slice(0,-2):v.slice(0,-1);
}


var PLAINLY=[
[/^that bonus REPLACES the printed (\S+) — .*$/,"This bonus counts in place of the $1"],
[/^the condition holds — ([a-z]+) (\d+) REPLACES the printed value$/,"$2 $1 now, not the printed amount"],
[/^a restriction on this chain link — the defending hero cannot play those defense reactions$/,"Some defense reactions can't be played here"],
[/^defen[cs]e restriction — the opponent may not raise equipment against this$/,"Equipment can't defend this"],
[/^that grant's go again needed this to be fused$/,"No go again: it was not fused"],
[/^only \d+ of (\d+) floating, and pitching the hand can't raise the rest — it lands on (.+)$/,function(_,k,w){return "The " + k + " can't be paid — it lands on " + w;}],
[/ carries its rider — it pays out if it connects$/," gains an extra effect if it hits"],
[/ — which for .+? costs? them nothing they were using$/,""],
[/ — untaps in their own untap step$/,""],
[/^go again on an instant — /,"go again — "],
[/^(go again — an action point gained), because .*$/,"$1"],
[/^it happened this way — go again$/,"go again"],
[/ — \+0 power$/," — no bonus"],
[/^(.+? loses? \d+ life) — life loss, not damage, so nothing prevents it$/,"$1 — it can't be prevented"],
[/ is banished out of (.+?) — not the graveyard, so nothing fetches it back$/," is banished from $1"],
[/^(\d+ of that damage is prevented) — the other .*$/,"$1"],
[/^(intimidate — a card is pulled at random from .+? and banished face-down) \((\d+) left\); it comes back at the end phase$/,"$1 until the end phase ($2 left)"],
[/\bdefence\b/g,"defense"]
];
function plainly(c){PLAINLY.forEach(function(r){var i=c.charAt(0).toLowerCase()+ c.slice(1),o=i.replace(r[0],r[1]);if(o !==i)c=o;});return c;}
var quoted=function(s){return String(s).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");};
function toReader(text,me,foe){
var t=String(text||"").replace(/\s*\(CR [^)]*\)/g,"").replace(/( created on .+?'s board) — [^·]+?(?= ·|$)/g,"$1");
var mirror=me&&foe&&me.short===foe.short;
var names=function(x){return[x.full,x.short].filter(function(n,i,a){return n&&a.indexOf(n)===i;}).map(quoted).join("|")+ ")(?!, [A-Z]";};
if(foe&&foe.full&&!mirror)t=t.replace(new RegExp("\\b" + quoted(foe.full),"g"),foe.short);
if(me&&me.full&&!mirror){
t=t.replace(new RegExp("\\b(?:" + names(me)+ ")'s\\b","g"),"your")
.replace(new RegExp("\\b(?:" + names(me)+ ") (?!again\\b)([a-z]+)\\b","g"),function(_,v){return "you " + youForm(v);})
.replace(new RegExp("\\b(?:" + names(me)+ ")\\b(?! \\/\\/| again)","g"),"you");
}

var f=foe&&foe.short&&!mirror?quoted(foe.short):"",own=f?new RegExp("^(" + f + " [a-z].*?)\\b" + f + "'s\\b"):null;
var out=[],n=[];
t.split(" · ").forEach(function(c){
c=plainly(c.trim().replace(/^hero power — /i,"").replace(/^is (?=(?:destroyed|discarded|marked|set|put|returned|banished|prevented)\b)/,"").replace(/([^.])\.$/,"$1"));
if(!c)return;c=c.charAt(0).toUpperCase()+ c.slice(1);
if(own)c=c.replace(own,"$1their");
var i=out.indexOf(c);if(i >=0)n[i]++;else{out.push(c);n.push(1);}
});

var more=out.filter(function(c,i){return !out.some(function(d,j){return j !==i&&d.indexOf(c + " — ")===0;})||(n[i]=0);});

return more.map(function(c){var k=n[out.indexOf(c)];if(c==="Destroyed"&&more.length > 1)c="This card is destroyed";return k > 1?c + " ×" + k:c;}).join(" · ");
}

function headFor(head,hero){
var h=String(head||""),own=hero&&[hero.full,hero.short].some(function(n){return n&&h.toLowerCase().indexOf(n.toLowerCase())===0;});
if(/(?:'s hero ability| — hero power)$/i.test(h)||own&&(h===hero.full||h===hero.short))return "HERO ABILITY";
return upper(h.replace(/ — ability$/i,""));
}






var SHORT=48,LONG=64,CHARS=80,ROW=26,GAP=6,SHRINK=.84;
function roomFor(o){
var rows=Math.min(o.n,o.max)- 1,sh=o.short||SHORT,y0=o.top + o.head + GAP,k0=Math.max(SHRINK,Math.min(1,(o.floor - y0) / o.card)),solo={rows:0,head:o.head,y:Math.min(y0,o.floor - o.card * k0),k:k0};
for(;rows > 0;rows--){
var y=o.top + sh + rows * ROW + GAP,k=Math.min(1,(o.floor - y) / o.card);
if(k >=SHRINK)return{rows:rows,head:sh,y:y,k:k};
}
return solo;
}




var LINE=300,WHOLE=120,REACH=700;
var wide=function(n){return !!n.fx&&String(n.label).length * 7.6 + String(n.line).length * 6.6 > LINE;};
function restRows(avail,head){return Math.max(head?0:1,Math.floor((avail -(head||0)) / ROW));}


var REST=260,SLIP=7,CLOSE=44;
function gesture(dx,dy,ms,kept){
if(!dx)return kept||Math.abs(dy)> 14?null:"close";
return Math.abs(dx)>=CLOSE||(Math.abs(dx)>=18&&Math.abs(dx) / Math.max(1,ms)> .35)?"close":null;
}

function create(o){
var G=typeof globalThis !=="undefined"?globalThis:root;
var el=o.el,doc=o.document,viewer=o.viewer;
var setT=o.setTimer||function(f,ms){return G.setTimeout(f,ms);},clrT=o.clearTimer||function(h){G.clearTimeout(h);};
var now=o.now||function(){return Date.now();};
var live=[],held=false,overRows=null,gone=false,resting=false,avail=1e4,top=null;

function node(n,ms){
var e=doc.createElement("div");e.className="an-n an-slab " +(n.seat===viewer?"you":"opp")+(n.fx?" fx":"")+(isLong(n)?" long":"")+(n.bad?" bad":"");
var b=doc.createElement("div");b.className="an-nb";e.appendChild(b);
if(n.card&&n.card.img){var im=doc.createElement("img");im.className="an-th";im.alt="";im.decoding="async";im.src=n.card.img;b.appendChild(im);}
var t=doc.createElement("div");t.className="an-tx";b.appendChild(t);
var s=doc.createElement("small");s.textContent=n.label;t.appendChild(s);
var w=doc.createElement("b");w.textContent=n.line;e.style.setProperty("--len",String(Math.max(1,n.line.length +(n.n?4:0))));t.appendChild(w);
if(n.n){var f=doc.createElement("em");f.textContent=n.n;b.appendChild(f);}
var xx=doc.createElement("span");xx.className="an-x";xx.setAttribute("aria-hidden","true");xx.textContent="\u00d7";b.appendChild(xx);
e.setAttribute("title","Tap or swipe to close");
var bar=doc.createElement("i");bar.className="an-t";bar.style.animationDuration=ms + "ms";b.appendChild(bar);
return e;
}
var isLong=function(n){return !!n.fx&&n.line.length > CHARS;},shortOf=function(){return live.length&&live[0].long?LONG:SHORT;};

function place(){
var max=o.max(),rows=overRows==null?max - 1:overRows,short=live.length > 1&&(overRows==null||overRows > 0)||resting&&!!live[0]&&String(live[0].words).length <=WHOLE;

if(resting&&overRows==null){if(live[0]&&!live[0].wide)live[0].small=true;
rows=Math.min(rows,live[0]&&live[0].small?restRows(avail)- 1:restRows(avail,shortOf()));}


else if(overRows==null&&rows > 0)rows=Math.max(0,Math.min(rows,Math.floor((avail - shortOf()- 2) / ROW)));
var back=!!(live[0]&&live[0].small),had=back&&top&& / head\b/.test(top.className)?[top.offsetWidth|0,top.offsetHeight|0]:null;
live.forEach(function(x,i){
var e=x.el,show=i <=rows,line=i > 0||back;
e.className=e.className.replace(/ (head|row|short|away|back)\b/g,"")+(line?" row":" head")+(!i&&back?" back":"")+(!line&&short?" short":"")+(show?"":" away");
if(i)e.removeAttribute("data-b");else e.setAttribute("data-b","slab");
e.style.transform="translate3d(0," +(back?i * ROW:i?shortOf()+(i - 1)* ROW + 2:0)+ "px,0)";
});
top=live[0]?live[0].el:null;if(had&&had[1])reach(top,had);
if(o.onChange)o.onChange(live.length);
}


function reach(e,box){e.style.setProperty("--was-w",box[0]+ "px");e.style.setProperty("--was-h",box[1]+ "px");e.classList.add("reach");setT(function(){e.classList.remove("reach");},REACH);}
function hold(on){if(held===!!on)return;held=!!on;el.classList.toggle("held",held);live.forEach(held?halt:run);}
function drop(x,now_){
var i=live.indexOf(x);if(i < 0)return;
live.splice(i,1);clrT(x.t);if(x.lift)x.lift();
var rm=function(){if(x.el.parentNode)x.el.parentNode.removeChild(x.el);};
if(now_)rm();else{x.el.className +=" out";x.el.removeAttribute("data-b");setT(rm,180);}
place();
}


function finger(x){
var e=x.el,at=null,rest=0,kept=false;if(!e.addEventListener)return;
var end=function(){clrT(rest);rest=0;if(kept){kept=false;hold(false);}at=null;e.classList.remove("drag");};
x.lift=end;
e.addEventListener("pointerdown",function(v){if(at||(v.pointerType==="mouse"&&v.button))return;at={x:v.clientX,y:v.clientY,id:v.pointerId,t:now(),dx:0};
try{e.setPointerCapture(v.pointerId);}catch(_){}
rest=setT(function(){if(at&&!at.dx){kept=true;hold(true);}},REST);});
e.addEventListener("pointermove",function(v){if(!at||v.pointerId !==at.id)return;var dx=v.clientX - at.x;if(!at.dx&&Math.abs(dx)< SLIP)return;
at.dx=dx||1;e.classList.add("drag");e.style.translate=Math.round(dx)+ "px 0";e.style.opacity=String(Math.max(.25,1 - Math.abs(dx) / 260));});
e.addEventListener("pointerup",function(v){if(!at||v.pointerId !==at.id)return;var g=gesture(at.dx,v.clientY - at.y,now()- at.t,kept);end();
if(g==="close"){if(e.style.translate){e.style.translate=(parseInt(e.style.translate,10)< 0?"-110%":"110%")+ " 0";}e.style.opacity="0";drop(x);}
else{e.style.translate="";e.style.opacity="";}});
e.addEventListener("pointercancel",function(){end();e.style.translate="";e.style.opacity="";});
}
function due(x){x.t=0;x.left=0;if(x.pinned)return;drop(x);}
function run(x){if(!x.t&&x.left > 0){x.since=now();x.t=setT(function(){due(x);},x.left);}}
function halt(x){if(x.t){clrT(x.t);x.t=0;x.left=Math.max(1,x.left -(now()- x.since));}}
return{

push:function(n,pinned){
if(gone||!el||!n)return{release:function(){}};
var ms=Math.max(400,o.ms()|0),x={el:node(n,ms),long:isLong(n),wide:wide(n),words:n.line,small:false,left:ms,t:0,since:0,pinned:!!pinned};
if(!resting&&o.avail)avail=o.avail();
live.unshift(x);el.appendChild(x.el);
finger(x);
while(live.length > o.max())drop(live[live.length - 1]);
place();if(!held)run(x);
return{release:function(){x.pinned=false;if(!x.t&&x.left <=0)drop(x);}};
},

hold:hold,

rest:function(on){on=!!on;if(resting===on)return;resting=on;if(on)avail=o.avail?o.avail():1e4;place();},
over:function(rows){if(overRows===rows)return;overRows=rows;place();},
clear:function(){live.slice().forEach(function(x){drop(x,true);});},
count:function(){return live.length;},

short:shortOf,
tall:function(){return live.length?live[0].el.offsetHeight||0:0;},
dispose:function(){gone=true;live.slice().forEach(function(x){clrT(x.t);if(x.el.parentNode)x.el.parentNode.removeChild(x.el);});live=[];}
};
}


var P=root.htmPreact||{};
var html=P.html;
function Sample(p){
return html`<div class="an-n an-slab an-sample you head short" data-b="tune-sample" aria-hidden="true"><div class="an-nb"><div class="an-tx"><small>You · example</small><b>${"A notice stays " + p.ms / 1000 + " s"}</b></div>
    <i class="an-t" style=${"animation-duration:" + p.ms + "ms"}></i></div></div>`;
}

return{noticeOf:noticeOf,gesture:gesture,toReader:toReader,headFor:headFor,roomFor:roomFor,restRows:restRows,create:create,Sample:Sample,SHORT:SHORT,LONG:LONG,ROW:ROW,GAP:GAP,SHRINK:SHRINK};
});
