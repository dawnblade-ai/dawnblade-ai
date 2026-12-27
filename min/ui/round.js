
























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIRound=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var ID= /^[0-9a-f]{12}$/,HOW= /^[a-z][a-z -]{0,23}$/,SOON=4000;
var newId=function(){var a=new Uint8Array(6),c=root.crypto||(typeof globalThis !=="undefined"&&globalThis.crypto);if(c&&c.getRandomValues)c.getRandomValues(a);else for(var i=0;i < 6;i++)a[i]=Math.floor(Math.random()* 256);
return Array.prototype.map.call(a,function(b){return(b + 256).toString(16).slice(1);}).join("");};

function readWord(m){
if(!m||typeof m !=="object")return null;
if(m.left===true)return{left:true};
if(!Number.isInteger(m.n)||m.n < 1||m.n > 999||typeof m.w !=="boolean"||!(m.w?typeof m.id==="string"&&ID.test(m.id):m.id==null))return null;
var e=m.e==null?null:m.e;
if(e&&!((e.winner===0||e.winner===1||e.winner===null)&&typeof e.how==="string"&&HOW.test(e.how)))return null;
return{n:m.n,w:m.w,id:m.w?m.id:null,e:e?{winner:e.winner,how:e.how}:null};
}

function pairOf(o){
var me=o.seat,foe=1 - me,was=o.saved||null,R=function(){return pair.rules||{};};
var s=was?{n:was.n,won:was.won.slice(),match:was.match.slice(),last:was.last||null,keys:was.keys||null}:{n:1,won:[0,0],match:[0,0],last:null,keys:null};
var key=was&&was.key||null,open=!!(was&&was.open),mine={w:!!key,id:key?key.split(".")[me]:null},theirs={n:0,w:false,id:null};
var gone=false,link=null,face=null,queue=[],undone=false,subs=[],from=null;
var tell=function(){subs.slice().forEach(function(f){f();});};
var send=function(m){try{if(pair.ch)pair.ch.send({ch:"again",m:m});}catch(e){}};
var word=function(){if(s.n > 1)send({n:s.n,w:mine.w,id:mine.id,e:open&&s.last?{winner:s.last.winner,how:s.last.how}:null});};
var decided=function(){return s.match[0]>=2?0:s.match[1]>=2?1:null;};
var inMatch=function(){return R().rounds===3&&!!s.last&&decided()==null;};
var ready=function(){return open&&!gone&&mine.w&&theirs.w&&theirs.n===s.n?(me===0?mine.id + "." + theirs.id:theirs.id + "." + mine.id):null;};
function terms(){
if(!open&&from)return from.terms;
var l=s.last;if(!l)return{chooser:null,held:[null,null]};
var lost=l.winner==null?null:1 - l.winner,r=R(),all=r.next==="same"||inMatch();
return{chooser:r.first==="throw"?(lost==null?l.chooser:lost):null,
held:[0,1].map(function(i){return all&&!(r.next==="loser"&&i===lost)||r.next==="loser"&&i !==lost?l.heroes[i]:null;})};
}
function hear(m0){
var m=readWord(m0);if(!m||gone)return;
if(m.left){if(!open&&!(face&&face.lobby&&face.lobby()))return;gone=true;theirs={n:0,w:false,id:null};if(!open)undo();if(face&&face.left)face.left();return tell();}
if(m.n===s.n + 1&&!open){if(face&&m.e)face.behind(m.e);return;}
if(m.n !==s.n)return;
theirs={n:m.n,w:m.w,id:m.id};
if(!open&&key&&m.id !==key.split(".")[foe])undo();
tell();
}
function undo(){open=true;key=null;if(from)s.match=from.match;from=null;if(face)face.undone();else undone=true;}
var pair={
ch:null,token:null,seat:me,code:o.code,rules:o.rules||null,
on:function(f){subs.push(f);return function(){subs=subs.filter(function(x){return x !==f;});};},
tag:function(){return key;},open:function(){return open;},gone:function(){return gone;},link:function(){return link;},
keys:function(k){if(k&&!s.keys)s.keys=k;return s.keys;},
ready:ready,terms:terms,
ask:function(w){if(!open||gone)return;mine=w?{w:true,id:newId()}:{w:false,id:null};word();tell();},
begin:function(){var k=ready();if(!k)return null;from={terms:terms(),match:s.match.slice()};key=k;open=false;face=null;queue=[];if(decided()!=null)s.match=[0,0];return k;},
finish:function(e){
if(open)return;open=true;key=null;from=null;mine={w:false,id:null};s.n++;
var x=e.winner===0||e.winner===1?e.winner:null;if(x !=null){s.won[x]++;s.match[x]++;}
s.last={winner:x,how:HOW.test(e.how||"")?e.how:"life",heroes:e.heroes.slice(),chooser:e.chooser===0||e.chooser===1?e.chooser:null};
word();tell();
},
set:function(f){face=f;if(link)f.status(link);if(undone){undone=false;return f.undone();}queue.splice(0).forEach(function(x){pair.route(x);});},
drop:function(f){if(face===f)face=null;},
status:function(x){link=x;if(x==="connected")word();if(face)face.status(x);tell();},
route:function(f){
if(!f||typeof f !=="object")return;
if(f.ch==="again")return hear(f.m);
if((f.a||null)===key&&!open){if(face)face.frame(f);else queue.push(f);return;}
if(open&&f.a&&f.a===ready())return queue.push(f);
if(open&&face&&face.old&&(f.a||null)===face.old())face.frame(f);
},
leave:function(early){if(s.n > 1||early)send({left:true});gone=true;},

state:function(){return{n:s.n,won:s.won,match:s.match,last:s.last,keys:s.keys,open:open,key:key};},
info:function(){
var t=terms(),r=R(),own=r.heroes==="own"||(r.heroes==="same"&&me===0);
return{n:s.n,won:[s.won[me],s.won[foe]],match:[s.match[me],s.match[foe]],rounds:r.rounds||1,within:inMatch(),decided:decided()==null?null:decided()===me?0:1,last:s.last,
open:open,mine:mine.w,theirs:theirs.w&&theirs.n===s.n,gone:gone,far:link !=="connected",ready:!!ready(),hero:open&&!gone&&own&&t.held[me]==null,draft:r.heroes==="draft",chooses:t.chooser==null?null:t.chooser===me?0:1};
}
};
return pair;
}


function score(i,name){
var a=i.match[0],b=i.match[1];
if(!i.last)return null;
if(i.rounds===3){
if(i.decided !=null)return(i.decided===0?"You won":name + " won")+ " the match " + Math.max(a,b)+ " to " + Math.min(a,b)+ ".";
if(a===1&&b===1)return "One game each. The next one decides.";
return a===b?"Best of three. Nobody has won a game yet.":(a > b?"You lead":name + " leads")+ " 1 to 0. Two games win the match.";
}
return "Tonight: you " + i.won[0]+ ", " + name + " " + i.won[1]+ ".";
}
function stand(i,name){
if(i.gone)return name + " has left the table.";
if(i.far)return name + "\u2019s phone is away. The table waits for it.";
if(i.theirs&&!i.mine)return name +(i.within?" is ready for the next game.":" wants another round.");
if(i.mine)return "Asking " + name + ".";
return i.chooses==null?null:i.draft?(i.chooses===0?"You have the first call":name + " has the first call")+ " in the next draft.":i.chooses===0?"You choose who starts the next one.":name + " chooses who starts the next one.";
}

function acts(i,name){
return{main:i.gone?"New table":i.mine?"Asking " + name + "\u2026":i.within?"Next game":"Another round",busy:i.mine&&!i.gone,
alt:i.mine&&!i.gone?{id:"unask",label:"Not yet"}:i.hero?{id:"hero",label:"Another hero"}:null};
}

function Between(p){
var html=root.htmPreact.html,i=p.pair.info(),a=acts(i,p.name),T=root.DawnUIFlow.Thumb,st=stand(i,p.name),sc=score(i,p.name);
return html`<div class="scr hs-page" data-b="between"><div class="frame">
    <div class="hdr"><h1><span class="sub">${"Table " + p.pair.code}</span>${"You and " + p.name}</h1></div>
    <div class="hbody">${i.last?html`<div class="rscore" aria-hidden="true" data-b="round-count">${(i.rounds===3?i.match:i.won).map(function(n,k){return html`<div class=${k?"o":"y"}><b>${n}</b><span>${k?p.name:"You"}</span></div>`;})}</div>`:null}
      <p class="hlead" data-b="round-score">${sc}</p>
      ${p.why?html`<p class="hlead" role="alert" data-b="round-why">${p.why}</p>`:null}<p class="hlead" role="status" data-b="round-stand">${st}</p>
      ${a.alt?html`<button class="btn sec" data-tap data-b=${"round-" + a.alt.id} onClick=${a.alt.id==="hero"?p.onHero:function(){p.pair.ask(false);}}>${a.alt.label}</button>`:null}</div>
    <div class="hfoot"><${T} onBack=${p.onLeave}><button class=${"btn" +(a.busy?" dis":"")} disabled=${a.busy} data-tap=${a.busy?undefined:""} data-b="rematch" onClick=${i.gone?p.onNew:function(){p.pair.ask(true);}}>${a.main}</button></${T}></div>
  </div></div>`;
}
return{make:pairOf,readWord:readWord,score:score,stand:stand,acts:acts,Between:Between,SOON:SOON};
});
