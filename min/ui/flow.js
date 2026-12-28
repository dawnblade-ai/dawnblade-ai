











(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIFlow=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var P=root.htmPreact||{};
var html=P.html,useState=P.useState,useEffect=P.useEffect,useRef=P.useRef;
var PAD=function(){return root.DawnUIPad;};
var CP=function(){return root.DawnUICircuitPlay||null;};

var SPRITE='<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true"><defs><symbol id="fl-i-back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-next" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></symbol><symbol id="fl-i-dots" viewBox="0 0 24 24"><circle cx="5" cy="12" r="2" fill="currentColor"/><circle cx="12" cy="12" r="2" fill="currentColor"/><circle cx="19" cy="12" r="2" fill="currentColor"/></symbol><symbol id="fl-i-pad" viewBox="0 0 24 24"><rect x="5" y="3.5" width="14" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 9h7M8.5 13h7M8.5 17h4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol><symbol id="fl-i-gear" viewBox="0 0 24 24"><path d="M9.2 4.9L9.9 2.2L14.1 2.2L14.8 4.9L15.0 5.0L17.4 3.6L20.4 6.6L19.0 9.0L19.1 9.2L21.8 9.9L21.8 14.1L19.1 14.8L19.0 15.0L20.4 17.4L17.4 20.4L15.0 19.0L14.8 19.1L14.1 21.8L9.9 21.8L9.2 19.1L9.0 19.0L6.6 20.4L3.6 17.4L5.0 15.0L4.9 14.8L2.2 14.1L2.2 9.9L4.9 9.2L5.0 9.0L3.6 6.6L6.6 3.6L9.0 5.0Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="12" r="3.1" fill="none" stroke="currentColor" stroke-width="1.9"/></symbol><symbol id="fl-i-speed" viewBox="0 0 24 24"><path d="M4.5 17a7.5 7.5 0 1115 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M12 17l4.2-5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17" r="1.7" fill="currentColor"/></symbol><symbol id="fl-i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 7v5l3.5 2.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-sound" viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor"/><path d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol><symbol id="fl-i-share" viewBox="0 0 24 24"><path d="M12 15V4M8 7.5L12 4l4 3.5M6 11v8h12v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-full" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-small" viewBox="0 0 24 24"><path d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-addto" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8.500v7M8.500 12h7" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></symbol><symbol id="fl-i-book" viewBox="0 0 24 24"><path d="M4 5.5C7 4.5 9.5 4.8 12 6.5c2.5-1.7 5-2 8-1v13c-3-1-5.5-.7-8 1-2.5-1.7-5-2-8-1z M12 6.5v13" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></symbol><symbol id="fl-i-flag" viewBox="0 0 24 24"><path d="M6 21V4M6 5h11l-2.5 4 2.5 4H6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-judge" viewBox="0 0 24 24"><path d="M12 3.5l9 16H3z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="17" r="1.3" fill="currentColor"/></symbol><symbol id="fl-i-board" viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3.5 12h17" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-log" viewBox="0 0 24 24"><path d="M5 6h14M5 11h14M5 16h9" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></symbol><symbol id="fl-i-coach" viewBox="0 0 24 24"><path d="M12 3.5a6 6 0 00-3.4 10.9c.6.5.9 1.1.9 1.8V17h5v-.8c0-.7.3-1.3.9-1.8A6 6 0 0012 3.5zM9.8 20h4.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-check" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-left" viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6M20 6v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-right" viewBox="0 0 24 24"><path d="M10 6l6 6-6 6M4 6v12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-down" viewBox="0 0 24 24"><path d="M6 11l6 6 6-6M5 20h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-up" viewBox="0 0 24 24"><path d="M6 13l6-6 6 6M5 4h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-shield" viewBox="0 0 24 24"><path d="M12 3l8 3v6c0 5-3.5 8-8 9.5C7.5 20 4 17 4 12V6z" fill="currentColor"/></symbol><symbol id="fl-i-power" viewBox="0 0 24 24"><path d="M5 19l9-9M14 10l5-5.5.5-.5-.5 4.5L14.8 13zM7.6 16.4l-2.2 2.2M4.5 14.8l4.7 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol><symbol id="fl-i-lock" viewBox="0 0 24 24"><rect x="5.5" y="10.5" width="13" height="9.5" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 017 0v2.5" fill="none" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-deck" viewBox="0 0 24 24"><rect x="6" y="3.5" width="12" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 2h8a2 2 0 012 2v13" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".6"/></symbol><symbol id="fl-i-hand" viewBox="0 0 24 24"><rect x="4" y="6" width="10" height="14" rx="1.8" transform="rotate(-12 9 13)" fill="none" stroke="currentColor" stroke-width="2"/><rect x="10" y="5" width="10" height="14" rx="1.8" transform="rotate(10 15 12)" fill="none" stroke="currentColor" stroke-width="2"/></symbol><symbol id="fl-i-heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.4 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z" fill="currentColor"/></symbol><symbol id="fl-m-ai" viewBox="0 0 48 48"><circle cx="24" cy="18" r="8" fill="none" stroke="currentColor" stroke-width="3"/><path d="M9 42c1-9 7-14 15-14s14 5 15 14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M36 6l1.6 3.6L41 11l-3.4 1.4L36 16l-1.6-3.6L31 11l3.4-1.4z" fill="#F2C66E"/><path d="M11 9l1 2.2L14 12l-2 .8L11 15l-1-2.2L8 12l2-.8z" fill="#F2C66E" opacity=".7"/></symbol><symbol id="fl-m-phones" viewBox="0 0 48 48"><rect x="4" y="12" width="17" height="30" rx="4" transform="rotate(-8 12 27)" fill="none" stroke="currentColor" stroke-width="3"/><rect x="27" y="6" width="17" height="30" rx="4" transform="rotate(8 36 21)" fill="none" stroke="currentColor" stroke-width="3"/><path d="M19 27c3-4 7-4 10 0" fill="none" stroke="#F2C66E" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="36" r="1.6" fill="currentColor"/><circle cx="36" cy="30" r="1.6" fill="currentColor"/></symbol><symbol id="fl-m-online" viewBox="0 0 48 48"><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="3"/><path d="M8 24h32M24 8c-7 5-7 27 0 32M24 8c7 5 7 27 0 32" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".75"/><path d="M36 5l3 5 5.4.9-4 3.8 1 5.4-5.4-2.7-5 2.8.9-5.6-4-3.8L33 9.6z" fill="#F2C66E" transform="scale(.62) translate(18 -2)"/></symbol><symbol id="fl-m-circuit" viewBox="0 0 48 48"><path d="M3 38h42" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M14 38L20 24M34 38L28 24M24 38V30" stroke="currentColor" stroke-width="3" stroke-linecap="round" opacity=".8" fill="none"/><path d="M12 38c0-9 5-14 12-14s12 5 12 14" fill="none" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="15" r="6.5" fill="#F2C66E"/><path d="M24 3v3.5M13 8l2.500 2.500M35 8l-2.500 2.500M7 17h3.500M37.500 17H41" stroke="#F2C66E" stroke-width="2.600" stroke-linecap="round"/></symbol></defs></svg>';


function store(k,v){
try{
if(v===undefined)return root.localStorage.getItem(k);
root.localStorage.setItem(k,v);return v;
}catch(e){return v===undefined?null:v;}
}
var K_SPEED="dawnui.speed",K_WAY="dawnui.lastway";

var K_PAY="dawnui.quickpay";
var K_PAY_SAID="dawnui.quickpay.said";
function readLast(){
try{var o=JSON.parse(store(root.DawnUISession?root.DawnUISession.LAST_KEY:"dawnblade.crescendo.last")||"null");return o&&typeof o==="object"?o:null;}catch(e){return null;}
}


var _db=null,_cache={};
function db(){
if(_db)return _db;
var C=root.DawnCards;
C.setCDN(root.CDN);
_db=C.buildMaps((root.DAWN_POOL||[]).filter(function(c){return c&&c.name;}).map(C.mapDbCard));
return _db;
}
var catalog={
list:function(){return root.HEROES||[];},db:db,
byKey:function(k){return catalog.list().filter(function(h){return h.k===k;})[0]||null;},
art:function(k){var h=catalog.byKey(k);return h&&root.DawnCards?(root.DawnCards.setCDN(root.CDN),root.DawnCards.cdnImg(h.code)):null;},

info:function(k){
if(_cache[k])return _cache[k];
var h=catalog.byKey(k),G=root.DawnGame,C=root.DawnCards,d=G.parseDeck(root.DECKS[k]);
var card=C.resolveEntry(db(),d.hero,(h.code||"").slice(0,3)||null);
var seen={},groups=[];
d.deck.forEach(function(e){
var key=e.name + "|" + e.p;
if(!seen[key]){var c=C.resolveEntry(db(),e,null);seen[key]={card:c,n:0,name:e.name,pitch:c&&c.pitch||e.p};groups.push(seen[key]);}
seen[key].n +=e.q||1;
});
groups.sort(function(a,b){return(a.pitch||9)-(b.pitch||9)||(a.name < b.name?-1:1);});
var total=groups.reduce(function(n,g){return n + g.n;},0);
return(_cache[k]={hero:h,card:card,groups:groups,total:total,life:card&&card.life,type:String(card&&card.tt||"").replace(/\s+Hero.*$/,"")});
},

draw:function(not,rnd){
var all=catalog.list().filter(function(h){return h.k !==not;});
return all[Math.floor((rnd==null?Math.random():rnd)* all.length)].k;
}
};
var PITCH={1:"red",2:"yellow",3:"blue"};
var firstName=function(n){return String(n||"").split(/[ ,]/)[0];};

var second=function(n){var m= /, (Between Worlds)$/.exec(n||"");return m?m[1]:null;};
var fullName=function(k){var h=catalog.byKey(k);return !h?String(k||""):firstName(h.n)+(second(h.n)?" " + second(h.n):"");};
var nameOf=function(k){var h=catalog.byKey(k);return h?h.n:k;};


function Sprite(){return html`<div class="fl-sprite" aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden" dangerouslySetInnerHTML=${{__html:SPRITE}}></div>`;}
function Ico(p){return html`<svg class="ico" style=${p.style||""}><use href=${"#fl-i-" + p.n}/></svg>`;}



var NOTICE="Flesh and Blood is Legend Story Studios\u2019 game. Dawnblade is a fan-made, non-profit sparring table \u2014 not affiliated with or endorsed by Legend Story Studios.";
function Alpha(p){
var v=root.APP_VER||"";
return html`<span class="alpha" data-b=${(p&&p.b)||"alpha"} role="img" aria-label=${"Alpha, version " + v}><b>Alpha</b><span class="v">v${v}</span></span>`;
}
function Back(p){return html`<button class=${"ib" +(p.dk?" dk":"")} aria-label="Back" data-tap data-b=${p.b||"back"} style=${p.style||""} onClick=${p.onClick}><${Ico} n="back"/></button>`;}


function Thumb(p){return html`<div class=${"tb" +(p.cls?" " + p.cls:"")} data-b="thumb">${p.onBack?html`<${Back} dk=${p.dk} b=${p.b} onClick=${p.onBack}/>`:null}${p.children}</div>`;}

var pic=function(url){return url?"--art:url(" + url + ");--big:url(" + String(url).replace("/media/cards/normal/","/media/cards/large/")+ ");":"";};
var bg=function(url,extra){return url?"background-image:url(" + url + ")" +(extra?";" + extra:""):"";};
function Sheen(){return html`<i class="sheen" aria-hidden="true"></i>`;}
function Switch(p){return html`<i class=${"sw" +(p.on?" on":"")}></i>`;}







function modeRows(m){
m=m||{};
return[

{id:"tutorial",enabled:!!m.local,lead:true,title:"Tutorial",text:"A mirror match: your hero against itself, the coach at your side.",tag:"Start here · Coach on"},
{id:"ai",enabled:!!m.local,title:"Play an AI hero",text:"A real precon, piloted by the computer.",tag:"Practice"},
{id:"people",enabled:!!(m.room||m.server),title:"Play a person",text:"Ranked, the Pub, or a friend on their own phone.",tag:"Multiplayer"}
];
}



var SEAT_CHOICES=[{id:"first",label:"Go first"},{id:"second",label:"Go second"}];
var THROW_CHOICES=[{id:"rock",label:"Rock"},{id:"paper",label:"Paper"},{id:"scissors",label:"Scissors"}];
function seatingLocal(call,foeName,chosen){
if(call.winner===0&&call.needsChoice)return{label:"The roll",text:"You won the roll",first:null,choices:SEAT_CHOICES,ready:false,coin:true,die:true,won:true};
var f=call.first;
return{label:"The roll",text:f===0?"You go first":(foeName||"They")+ " goes first",first:f,choices:null,ready:true,coin:true,die:true,won:call.winner===0,chosen:chosen||null};
}



var PIPS={1:[[24,24]],2:[[15,15],[33,33]],3:[[15,15],[24,24],[33,33]],4:[[15,15],[33,15],[15,33],[33,33]],
5:[[15,15],[33,15],[24,24],[15,33],[33,33]],6:[[15,14],[33,14],[15,24],[33,24],[15,34],[33,34]]};
function dieRoll(won,n){
var land=won?6:2,faces=[],f=land;
n=n==null?8:n;
for(var i=0;i < n;i++){
f=(f + 2 +(i % 3))% 6 + 1;
while(f===land||f===faces[i - 1])f=f % 6 + 1;
faces.push(f);
}
faces.push(land);
return{faces:faces,land:land};
}



var TUMBLE_AT=800,TUMBLE_MS=640;
function Die(p){
var r=dieRoll(p.won),fs=useState(r.faces[0]),face=fs[0],setFace=fs[1],svg=useRef(null);
useEffect(function(){
var d=p.director,rm=false,ts=[],anim=null;
try{rm=d&&d.reduced?d.reduced():!!(root.matchMedia&&root.matchMedia("(prefers-reduced-motion: reduce)").matches);}catch(e){rm=false;}
if(rm){setFace(r.land);return;}
var step=TUMBLE_MS / r.faces.length;
r.faces.forEach(function(f,i){ts.push(setTimeout(function(){setFace(f);},TUMBLE_AT + Math.round(i * step)));});
try{
if(svg.current&&svg.current.animate)anim=svg.current.animate([
{transform:"translateY(0) rotate(0deg) scale(1)"},{transform:"translateY(-46px) rotate(260deg) scale(1.08)",offset:.35},
{transform:"translateY(0) rotate(540deg) scale(1)",offset:.7},{transform:"translateY(-10px) rotate(650deg) scale(1)",offset:.85},
{transform:"translateY(0) rotate(720deg) scale(1)"}],{duration:TUMBLE_MS,delay:TUMBLE_AT,easing:"cubic-bezier(.2,.7,.3,1)"});
}catch(e){anim=null;}
return function(){ts.forEach(clearTimeout);if(anim)try{anim.cancel();}catch(e){}};
},[p.won]);
return html`<svg ref=${svg} viewBox="0 0 48 48" aria-hidden="true" data-face=${face}><rect x="5" y="5" width="38" height="38" rx="9" fill="#F5F0E4" stroke="#0A0E10" stroke-opacity=".5" stroke-width="2"/><g fill="#0A0E10">${PIPS[face].map(function(c){return html`<circle cx=${c[0]} cy=${c[1]} r="3.4"/>`;})}</g></svg>`;
}
var OWED_MS=45000;
function seatingNet(s,foeName){
var w=s.awaiting?s.awaiting():null,c=s.coin?s.coin():null,me=s.seat;

var tb=s.table?s.table():null,j=tb&&root.DawnUIParley.judged(s,foeName||"them"),n=tb&&w?tb.left():null,sec=n==null?"":" \u00b7 " + n + " s";
if(w==="throw")return{label:(j?j.label:"The throw")+ sec,text:"Throw",first:null,choices:THROW_CHOICES,ready:false,coin:true};

var hr=s.rules?s.rules():null,rule=hr?{host:"The table's rule",guest:"The table's rule",random:"Drawn by chance"}[hr.first]||(hr.heroes==="draft"?"The draft":null):null;

var pr=s.pair&&s.pair(),again=pr&&s.tag()&&c&&c.winner !=null&&!(c.throws&&c.throws[0])?c.winner===me?"Your call":(foeName||"Their")+(foeName?"\u2019s":"")+ " call":null;
if(pr&&(s.tag()||(s.draft&&s.draft()))&&s.link()!=="connected"&&!(c&&c.first !=null))return{label:(foeName||"Your friend")+ "\u2019s phone is away",text:"Waiting\u2026",first:null,choices:null,ready:false,coin:true};
if(again&&c.first==null)return{label:"Who starts",text:again,first:null,choices:w==="seat"?SEAT_CHOICES:null,ready:false,coin:true};
if(again)rule="Game " + pr.info().n;
if(w==="seat")return{label:(j?j.label:"The throw")+ sec,text:"You won the throw",first:null,choices:SEAT_CHOICES,ready:false,coin:true,won:true};
if(c&&c.first !=null)return{label:rule||"The throw",text:c.first===me?"You go first":(foeName||"They")+ " goes first",first:c.first===me?0:1,choices:null,ready:s.phase&&s.phase()==="playing",coin:true};

if(j)return{label:j.label,text:j.text,first:null,choices:null,ready:false,coin:true};
if(!tb&&s.owed&&s.owed()> OWED_MS)return{label:(foeName||"The other player")+ " is not answering",text:"You may leave",first:null,choices:null,ready:false,coin:true};
return{label:rule||"The throw",text:rule?"Drawing…":c&&c.winner !=null&&c.winner !==me?"They choose":"Throwing…",first:null,choices:null,ready:false,coin:true};
}


function netStage(s,err){
if(err)return "fail";
if(!s)return "wait";
var ph=s.phase(),st=s.state&&s.state();

if((s.dropped||(s.away&&s.away()))&&st&&!st.over)return "drop";
if(ph==="fault"||ph==="closed")return st?(st.over?"end":"drop"):"fail";
if(ph==="between")return "between";
if(ph==="connecting")return "wait";
if(ph==="ended")return "end";
if(ph==="playing")return "play";
var lob=s.lobby&&s.lobby();
return lob&&lob.heroes[0]!=null&&lob.heroes[1]!=null?"sit":lob&&lob.draft?"draft":"wait";
}


function rematchKind(s){return !s?"none":!s.networked?"local":s.server?"server":s.pair&&s.pair()?"pair":"none";}


function findOpponent(deps,hooks){
var stopped=false,timer=null,table=null,surface=null;
function loop(beat){
timer=deps.setTimer(function(){
timer=null;
if(stopped)return;
deps.seek({table:table}).then(function(r){
if(stopped)return null;
if(r.state==="waiting"||r.state==="taken")return loop(r.beat);

if(r.state==="matched"&&r.table !==table){
var old=surface;surface=null;table=r.table;
if(old){try{old.dispose();}catch(e){}}
return deps.open(r.table,true).then(function(sf){
surface=sf;
if(stopped){try{sf.dispose();}catch(e){}return;}
hooks.onSurface(sf,{matched:true,typical:null,table:r.table});
});
}
}).then(null,function(e){if(!stopped)hooks.onFail(e);});
},beat);
}
deps.seek({}).then(function(r){
if(stopped)return null;
table=r.table;
return deps.open(r.table,r.state==="matched").then(function(sf){
surface=sf;
if(stopped){try{sf.dispose();}catch(e){}return;}
hooks.onSurface(sf,{matched:r.state==="matched",typical:r.typical||null,table:r.table});
if(r.state !=="matched")loop(r.beat);
});
}).then(null,function(e){if(!stopped)hooks.onFail(e);});
return{

cancel:function(){
stopped=true;if(timer !=null)deps.clearTimer(timer);
try{deps.seek({cancel:true}).then(null,function(){});}catch(e){}
if(surface){try{surface.dispose();}catch(e){}}
},
table:function(){return table;}
};
}




function Title(p){
var last=readLast(),key=last&&catalog.byKey(last.hero)?last.hero:(catalog.list()[0]||{}).k,h=catalog.byKey(key);




var fresh=!last&&!p.resume&&!p.back;
return html`<div class=${"scr f1" +(fresh?" fresh":"")} data-b="title">
    <div class="bg"><div class="sunglow"></div><div class="sun"></div>
      <svg class="rays" viewBox="-210 -210 420 420" aria-hidden="true"><g stroke="#F2C66E" stroke-width="1.2" stroke-linecap="round" opacity=".55"><path d="M0 -96V-196M0 96V196M68 -68L138 -138M-68 -68L-138 -138M68 68L138 138M-68 68L-138 138"/><path d="M37 -89L75 -181M-37 -89L-75 -181M89 -37L181 -75M-89 -37L-181 -75M89 37L181 75M-89 37L-181 75M37 89L75 181M-37 89L-75 181" opacity=".5"/></g><circle r="88" fill="none" stroke="#D8A23E" stroke-opacity=".35" stroke-width="1.2"/></svg></div>
    <div class="frame">
      <div class="top"><${Alpha} b="alpha-title"/><button class="ib" aria-label="Settings" title="Settings" data-tap data-b="gear" onClick=${p.onGear}><${Ico} n="gear"/></button>${root.DawnUIFull?html`<${root.DawnUIFull.Corner} onSteps=${p.onFull}/>`:null}</div>
      <div class="mark"><div class="wm w1">Dawn</div>
        <svg class="blade" viewBox="0 0 393 22" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="bl" x1="0" x2="1"><stop offset="0" stop-color="#CFCABD"/><stop offset=".6" stop-color="#F5F0E4"/><stop offset="1" stop-color="#FFFFFF"/></linearGradient></defs>
          <circle cx="12" cy="11" r="4.5" fill="#D8A23E"/><rect x="14" y="9" width="30" height="4" rx="1.5" fill="#8A6420"/><rect x="42" y="2.5" width="7" height="17" rx="2.5" fill="#F2C66E"/>
          <path d="M49 8H356L386 11L356 14H49Z" fill="url(#bl)"/><path d="M52 11H352" stroke="#0A0E10" stroke-opacity=".28" stroke-width=".9"/><path d="M49 8H356L386 11" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7"/>
          <path d="M386 4.5L387.6 9.4L392.5 11L387.6 12.6L386 17.5L384.4 12.6L379.5 11L384.4 9.4Z" fill="#F2C66E"/></svg>
        <div class="wm w2">Blade</div></div>
      ${fresh?html`<p class="tag" data-b="what"><b>Play the card game Flesh and Blood</b><span>against the computer. Free, nothing to install.</span></p>`:html`<p class="tag">Flesh and Blood practice. Ready-made decks, your hero.</p>`}
      <div class="band">
        <button class="artband hero" aria-label="Change your hero" data-tap data-b="band" onClick=${p.onHero} style=${"top:0;bottom:0;background-size:132% auto;background-position:50% 23%;" + pic(catalog.art(key))+ bg(catalog.art(key))}></button>
        <div class="shade"></div><div class="who"><span class="lab" style="color:var(--ink-1)">Your hero</span><b>${h?firstName(h.n):""}</b></div>
        ${p.who?html`<button class="whochip" data-tap data-b="who-chip" aria-label="Who's playing: your name, your player ID and your backup" onClick=${p.onWho}>${fresh&&!p.who.name?html`<span class="nmx">Have a save?</span>`:html`<span class="nmx">${p.who.name||"Player"}</span><span class="mono">${root.DawnUIIdentity?root.DawnUIIdentity.fmtId(p.who.id):""}</span>`}</button>`:null}
        <span class="chip br" style="position:absolute;right:var(--gut);bottom:8px">Change ›</span>
      </div>
      <div class="cta">${p.resume?html`<button class="btn" data-tap data-b="resume" aria-label=${"Resume your game: " + firstName((catalog.byKey(p.resume.hero)||{}).n||"")+ " against " + firstName((catalog.byKey(p.resume.foe)||{}).n||"")} onClick=${p.resume.go}><${Sheen}/>Resume</button>${p.mine?html`<button class="btn sec back" data-tap data-b="my-table" onClick=${p.onMine}><${Sheen}/>${p.mine}</button>`:html`<button class="btn sec back" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>`}`:fresh?html`<button class="btn" data-tap data-b="lead-tut" aria-label="Start here: the Tutorial, a mirror match with the coach at your side" onClick=${p.onTrain}><${Sheen}/>Tutorial</button><button class="btn sec back" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>`:html`<button class="btn" data-tap data-b="play" onClick=${p.onPlay}><${Sheen}/>Single player</button>${p.back?html`<button class="btn sec back" data-tap data-b="back-table" aria-label=${"Back to your table " + p.back.code} onClick=${p.onBack}><${Sheen}/>Back to your table</button>`:p.mine?html`<button class="btn sec back" data-tap data-b="my-table" onClick=${p.onMine}><${Sheen}/>${p.mine}</button>`:html`<button class="btn sec back" data-tap data-b="multi" onClick=${p.onMulti}><${Sheen}/>Multiplayer</button>`}`}</div>
      <div class="row3">${fresh?html`<button class="link" data-tap data-b="about" onClick=${p.onAbout}><${Sheen}/>What is this?</button>`:html`<button class="link" data-tap data-b="circuit" onClick=${p.onCircuit}><${Sheen}/>The Circuit</button>`}
        ${fresh||(p.resume&&!p.mine)?html`<button class="link" data-tap data-b="multi" onClick=${p.onMulti}><${Sheen}/>Multiplayer</button>`:html`<button class="link" data-tap data-b="train" aria-label="A tutorial: a mirror match, the coach on" onClick=${p.onTrain}><${Sheen}/>Tutorial</button>`}<button class="link" data-tap data-b="rules" onClick=${p.onRules}><${Sheen}/>Learn the rules</button></div>
      <div class="foot" data-b="notice"><span class="nfm">Fan-made · non-profit · no ads, ever</span><small><span class="nfc">Fan-made · not</span><span class="nfr">Not</span> affiliated with Legend Story Studios</small></div>
    </div></div>`;
}




function Ways(p){
var lst=readLast()||{},foe=catalog.byKey(lst.foe)||catalog.list()[2],you=catalog.byKey(lst.hero)||catalog.list()[0];
var rows=modeRows(p.modes),last=store(K_WAY);

var on={};[["tutorial",p.onTutorial],["ai",p.onAI],["people",p.onPeople],["circuit",p.onCircuit]].forEach(function(x){on[x[0]]=function(){store(K_WAY,x[0]);if(x[1])x[1]();};});
var icon={people:"m-phones",circuit:"m-circuit"};
var cards=rows.slice(),cp=CP();
if(cp&&root.DawnCircuit)cards.splice(2,0,Object.assign({enabled:true},cp.WAYS_CARD));
return html`<div class=${"scr f2" +(cards.length > rows.length?" cx":"")} data-b="ways"><div class="frame">
    <div class="hdr" style="height:76px"><h1><span class="sub">${["Zero","One","Two","Three","Four","Five","Six","Seven"][cards.length]||cards.length} way${cards.length===1?"":"s"} to play</span>How do you want to play?</h1></div>
    <div class="modes">
      ${cards.map(function(r){
var pic=r.id==="ai"||r.id==="tutorial"?html`<span class="pic art hero" data-hero=${(r.id==="ai"?foe:you).k} style=${"background-size:300%;background-position:50% 17%;box-shadow:0 0 0 2px var(--" +(r.id==="ai"?"opp":"you")+ ");" + bg(catalog.art((r.id==="ai"?foe:you).k))}></span>`
:html`<span class="pic"><svg><use href=${"#fl-" + icon[r.id]}/></svg></span>`;
return html`<button class=${"mode" +(r.id===last&&r.enabled?" lead":"")} disabled=${!r.enabled} aria-disabled=${r.enabled?"false":"true"} style=${r.enabled?"":"opacity:.5"} data-tap=${r.enabled?"":undefined} data-b=${"mode-" + r.id} onClick=${r.enabled?on[r.id]:null}>
          ${pic}<span style="flex:1;min-width:0"><h3>${r.title}</h3><p>${r.text}</p><span class="tg"><span class="lab" style=${r.id===last&&r.enabled?"color:var(--brass)":""}>${r.enabled?r.tag:"Not at this table yet"}</span></span></span>
          ${r.enabled?html`<${Ico} n="next"/>`:null}</button>`;
})}
    </div>
    <div class="foot"><${Thumb} onBack=${p.onBack}><button class="link" data-tap data-b="rules" onClick=${p.onRules}><${Ico} n="book" style="width:20px;height:20px;margin-right:8px"/>Learn the rules in two minutes</button></${Thumb}></div>
  </div></div>`;
}



function Doors(p){
var m=p.modes||{},n=p.count||0;
var B=function(id,text,small,on,ok){return html`<button class="btn" disabled=${!ok} data-tap data-b=${"door-" + id} onClick=${on}><span>${text}<small>${small}</small></span></button>`;};
return html`<div class="scr doors" data-b="doors"><div class="frame">
    <div class="hdr" style="height:76px"><h1><span class="sub">Playing people</span>Multiplayer</h1></div>
    <div class="dbody">
      <section class="door rk"><h2>Ranked</h2><p>It counts. The same rules for everyone.</p><div class="two">${B("ranked","Duel","One against one",p.onRanked,!!m.server)}</div></section>
      <section class="door pb">${n?html`<span class="fact" data-b="door-count">${n} table${n===1?"":"s"} open</span>`:null}<h2>Pub</h2><p>For fun. ${p.pub?"Your table, your rules.":"It is never rated."}</p>
        <div class="two">${p.pub?[B("join","Join","See the tables",p.onJoin,!!m.room),B("create","Create","Open your own",p.onCreate,!!m.room)]:B("find","Find a player","The next one who looks",p.onFind,!!m.server)}</div></section>
    </div>
    <div class="dfoot"><${Thumb} onBack=${p.onBack}><button class="btn sec" disabled=${!m.room} data-tap data-b="door-link" onClick=${p.onLink}>Send a friend the link</button></${Thumb}></div>
  </div></div>`;
}




function Heroes(p){
var st=useState(p.peek||null),peek=st[0],setPeek=st[1];
var rd=useState(null),card=rd[0],setCard=rd[1];
var en=useState(false),atEnd=en[0],setEnd=en[1];
var heroes=catalog.list(),cur=p.mode==="foe"||p.fixedFoe||readLast()?p.current:null;
var info=peek?catalog.info(peek):null;
var title=p.mode==="foe"?"Choose your opponent":"Choose your hero";
return html`<div class="scr f3" data-b="heroes"><div class="frame">
    <div class="hdr"><h1><span class="sub">${p.sub?p.sub:p.mode==="foe"?"Across the table":p.join?"Your friend is waiting at table " + p.join:"Your side of the table"}</span>${title}</h1>${p.fixedFoe&&catalog.byKey(p.fixedFoe)?html`<span class="chip br" data-b="foe-chip" style="position:absolute;left:253px;top:20px;width:130px;height:28px;justify-content:center">Foe \u00b7 ${firstName(catalog.byKey(p.fixedFoe).n)}</span>`:null}</div>
    ${p.online?html`<div class="fr" data-b="fr"><span class="lab" data-b="fr-note">${p.ranked?"Ranked. Counts toward both ratings. Needs a player name.":"Just for fun. Nothing is recorded."}</span></div>`:null}
    <div class=${"grid sc"} style=${(peek?"pointer-events:none;":"")+(p.online?"top:96px":"")} data-b="grid"
        onScroll=${function(e){var g=e.currentTarget,end=g.scrollTop + g.clientHeight >=g.scrollHeight - 6;if(end !==atEnd)setEnd(end);}}>
      ${heroes.map(function(h){
var two=second(h.n);
var no=!!p.ban&&p.ban.indexOf(h.k)>=0;
return html`<button class=${"tile hero" +(h.k===cur?" last":"")+(no?" no":"")} disabled=${no} aria-label=${h.n +(no?", not allowed at this table":"")} data-tap data-b=${"tile-" + h.k} style=${bg(catalog.art(h.k))} onClick=${function(){setPeek(h.k);}}>
          <span class="tw"><span class="tn">${firstName(h.n)}</span><span class="tc">${two||h.cls||""}</span></span>${CP()?CP().tilePips(h.k):null}${no?html`<span class="lastdot">Not here</span>`:h.k===cur?html`<span class="lastdot">Last</span>`:null}</button>`;
})}<i class="pad"></i>
    </div>
    ${peek?null:html`<div class=${"gfade" +(atEnd?" end":"")} aria-hidden="true" data-b="gfade"><span class="lab">${heroes.filter(function(h){return !(p.ban&&p.ban.indexOf(h.k)>=0);}).length} heroes</span></div>`}
    ${peek?null:html`<${Thumb} cls="gback" dk=${true} onBack=${p.onBack}/>`}
    ${peek?html`<div class="scrim full" data-b="scrim" onClick=${function(){setPeek(null);}}></div>
      <div class="sheet pk" data-b="peek">
        <div class="ban hero" style=${bg(catalog.art(peek))}><i class="bshade"></i>
          <div class="bn"><span class="lab" style="color:var(--ink-1)">${info.type} · Chapter ${info.hero.ch}</span><b class=${second(info.hero.n)?"two":""}>${fullName(peek)}</b>${CP()?CP().peekPips(peek):null}</div></div>
        <p class="bl">${info.hero.blurb||""}</p>
        <div class="stats">${info.life !=null?html`<span class="chip"><${Ico} n="heart" style="width:14px;height:14px;color:var(--damage)"/>Life ${info.life}</span>`:null}
          <span class="chip"><${Ico} n="deck" style="width:14px;height:14px"/>${info.total} cards</span></div>
        <div class="dk-l"><span class="lab">The deck, as printed</span><span class="lab">Tap a card</span></div>
        <div class="dstrip sc" style="overflow-x:auto;overflow-y:hidden;touch-action:pan-x">
          ${info.groups.map(function(g){
return html`<button class=${"dc cd t56 " +(PITCH[g.pitch]||"")} data-tap aria-label=${g.name} onClick=${function(){setCard(g.card);}}>${g.card&&g.card.img?html`<img alt=${g.name} src=${g.card.img}/>`:html`<span style="font:var(--t-label);padding:3px">${g.name}</span>`}<span class="strip"></span><span class="x">×${g.n}</span></button>`;
})}
        </div>
        <div class="sitbar"><${Thumb} dk=${true} b="peek-close" onBack=${function(){setPeek(null);}}><button class="btn" data-tap data-b="sit" onClick=${function(){p.onPick(peek);}}>${second(info.hero.n)?p.mode==="foe"?"Face them":"Sit down":(p.mode==="foe"?"Face ":"Sit down as ")+ firstName(info.hero.n)}</button></${Thumb}></div>
      </div>`:null}
    ${card?html`<div class="scrim full" style="z-index:90" data-b="reader" onClick=${function(){setCard(null);}}></div>
      <div class="reader" data-b="reader-card" style="position:absolute;left:50%;top:84px;transform:translateX(-50%);width:250px;z-index:91" onClick=${function(){setCard(null);}}>
        ${card.img?html`<img alt=${card.name} src=${card.img} style="width:250px;border-radius:12px;box-shadow:var(--e4)"/>`:null}
        <p style="margin-top:10px;font:var(--t-body);color:var(--ink-0);background:rgba(10,14,16,.86);border-radius:12px;padding:10px 12px">${String(card.tx||"").split("\n").filter(Boolean).map(function(t){return html`<span style="display:block">${t}</span>`;})}</p>
      </div>`:null}
  </div></div>`;
}




function SitDown(p){
var me=catalog.info(p.hero),them=catalog.info(p.foe),sg=p.seating||{label:"The coin",text:"You go first",first:0,choices:null,ready:true,coin:true};
var coin=useRef(null),win=useRef(null);
useEffect(function(){
var d=p.director;if(!d||!sg.coin||sg.first==null)return;
d.enqueue({kind:"start",els:{coin:coin.current,win:win.current},pose:{coin:{x:0,y:0,s:1}}});
},[p.hero,p.foe,sg.first,sg.coin]);

var B=root.DawnBuild,life=function(i,chair){return i.life !=null&&p.rules&&B&&B.lifeAt?B.lifeAt(p.rules,chair,i.life):i.life;};
var role=function(i,chair){var l=life(i,chair);return(second(i.hero.n)||String(i.type))+ " · life " +(l==null?"":l);},mine=p.chair||0;
var foeName=firstName(them.hero.n);
var cx=p.ctx||null,fixFoe=!!p.net||!!(cx&&(cx.kind==="daily"||cx.kind==="road"||cx.kind==="tutorial")),fixHero=!!p.net||!!(cx&&cx.kind==="daily"),label=cx&&CP()?CP().sitLabel(cx,p.foe):null;
var coinArt=sg.first===0?catalog.art(p.hero):(sg.first===1?catalog.art(p.foe):null);
return html`<div class=${"scr f4" +(sg.choices?" asks":"")} data-b="sitdown">
    <div class="bg"><div class="half o hero" style=${pic(catalog.art(p.foe))+ bg(catalog.art(p.foe))}></div><div class="half y hero" style=${pic(catalog.art(p.hero))+ bg(catalog.art(p.hero))}></div><div class="tint o"></div><div class="tint y"></div>
      <svg class="seam" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="54" x2="100" y2="46" stroke="#F2C66E" stroke-width="2.4" vector-effect="non-scaling-stroke"/></svg></div>
    <div class="frame">
      ${fixFoe?null:html`<button class="hit" aria-label="Change your opponent" data-tap data-b="hit-opp" style="top:52px;height:calc(46% - 52px)" onClick=${p.onFoe}></button>`}
      ${fixHero?null:html`<button class="hit" aria-label="Change your hero" data-tap data-b="hit-you" style="top:54%;height:calc(46% - 76px)" onClick=${p.onHero}></button>`}
      ${label?html`<span class="lab" data-b="sit-label" style="position:absolute;left:var(--gut);right:var(--gut);top:20px;z-index:6;color:var(--brass-hi)">${label}</span>`:null}
      <div class="nameo" style="pointer-events:none"><span class="lab">${"Them · " +(p.net?"your opponent":p.foe===p.hero?"your mirror":cx&&cx.kind==="camp"?"your pick":"drawn by fate")}</span><b>${foeName}</b><i class="bar3"></i><span class="lab">${role(them,1 - mine)}</span></div>
      ${p.note?html`<div class="gnote" data-b="sit-note"><span class="lab">Your note</span><p>${p.note}</p></div>`:null}
      ${p.net||fixFoe?null:html`<span class="swap" style="right:var(--gut);top:calc(46% - 56px)"><span class="tp">Tap to </span>swap ›</span>`}
      ${sg.coin?(sg.die
?html`<div class="coin die" ref=${coin} data-b="coin" aria-label="The roll"><${Die} won=${!!sg.won} director=${p.director}/></div>`
:html`<div class="coin" ref=${coin} data-b="coin"><div class=${"face hero" +(coinArt?"":" toss")} style=${bg(coinArt)}>${coinArt?"":"?"}</div></div>`):null}
      <div class="slab" ref=${win} data-b="slab"><span class="lab">${sg.label||"Ready"}</span><b>${sg.text}</b></div>
      ${sg.choices?html`<div class="seatpick" data-b="seatpick">${sg.choices.map(function(c){return html`<button class="btn sec" data-tap data-b=${"pick-" + c.id} onClick=${function(){p.onChoose(c.id);}}>${c.label}</button>`;})}</div>`:null}
      <div class="namey" style="pointer-events:none"><span class="lab">You</span><b>${firstName(me.hero.n)}</b><i class="bar3"></i><span class="lab">${role(me,mine)}</span></div>
      ${fixHero?null:html`<span class="swap low" style="right:var(--gut);bottom:84px"><span class="tp">Tap to </span>change ›</span>`}
      <div class="hub"><${Back} dk=${true} onClick=${p.onBack}/>${p.rules&&!p.rules.boards?null:html`<button class="btn sec" data-tap aria-label="Sideboard: your equipment, cuts and notes" data-b="gear" onClick=${p.onDeck}><${Ico} n="deck"/>Deck</button>`}
        ${root.DawnUIChannel?html`<${root.DawnUIChannel.ChannelButton} cls=${"btn" +(sg.ready?"":" dis")} b="shuffle" label="Shuffle up" disabled=${!sg.ready} fixed=${true} ms=${2000} armKey=${String(!!sg.ready)} onFire=${function(){if(sg.ready)p.onShuffle();}}/>`
:html`<button class=${"btn" +(sg.ready?"":" dis")} disabled=${!sg.ready} data-tap=${sg.ready?"":undefined} data-b="shuffle" onClick=${sg.ready?p.onShuffle:null}>Shuffle up</button>`}</div>
    </div></div>`;
}





function Menu(p){return html`<${root.DawnUIMenu.Menu} ...${p}/>`;}
function NameAsk(p){return html`<${root.DawnUIMenu.NameAsk} ...${p}/>`;}




function Result(p){return html`<${root.DawnUIResult.Result} ...${p}/>`;}


function Rules(p){return html`<${root.DawnUILearn.Rules} ...${p}/>`;}








function pageOf(env){var l=env&&env.location;return l&& /^https?:$/.test(l.protocol)?l.origin + l.pathname:"https://dawnblade-ai.github.io/dawnblade-ai/play.html";}
function tableLink(env,code,key){return pageOf(env)+ "?join=" + encodeURIComponent(code)+(key?"#k=" + key:"");}

function share(env,url,text){
var nav=(env&&env.navigator)||{},copy=function(){
if(!nav.clipboard||!nav.clipboard.writeText)return Promise.resolve("shown");
try{return nav.clipboard.writeText(url).then(function(){return "copied";},function(){return "shown";});}catch(e){return Promise.resolve("shown");}
};
if(!nav.share)return copy();

try{return nav.share({title:"Dawnblade",text:text,url:url}).then(function(){return "shared";},function(e){return e&&e.name==="AbortError"?"closed":copy();});}
catch(e){return copy();}
}


var spending=false,spent=null;
function spendLink(env){
if(!spending){spending=true;env.addEventListener("popstate",function(){spendLink(env);});spent=env.location&&env.location.hash;}
try{var l=env.location,q=new URLSearchParams(l.search);if(!q.has("join")&&!(/^#g=/.test(l.hash)&&l.hash===spent))return;q.delete("join");var r=q.toString();
env.history.replaceState(env.history.state,"",l.pathname +(r?"?" + r:"")+ l.hash.replace(/^#[kg]=.*$/,""));}catch(e){}
}
var STAY="Keep Dawnblade open; a bell rings when they arrive.";
function Dots(){return html`<span class="dots"><i></i><i></i><i></i></span>`;}
function Thinking(p){return html`<div class="scr f9 think-wrap" style="pointer-events:none" data-b="thinking"><div class="think" data-b="think">${p.name} is thinking<${Dots}/></div></div>`;}
function Seat(p){return html`<div class="seat"><div class=${"c " +(p.hero?"me hero":"em")} style=${p.hero?bg(catalog.art(p.hero)):""}>${p.hero?"":"?"}</div><span class="lab">${p.label}${p.dots?html`<${Dots}/>`:null}</span></div>`;}
function Waiting(p){
var v=p.v||"phone",me=p.hero||(catalog.list()[0]||{}).k,sd=useState(""),said=sd[0],setSaid=sd[1];
var code=p.code||"K7QM";
var sun=function(dim){return html`<div class=${"sunrise" +(dim?" dim":"")}><div class="halo"></div><div class="disc"></div><div class="horizon"><i></i></div></div>`;};

var tb=function(btn){return html`<${Thumb} dk=${true} onBack=${p.onBack}>${btn}</${Thumb}>`;};
var HU=root.DawnUIHouse,said2=p.rules&&HU?html`<${HU.Brief} rules=${p.rules} seat=${p.guest?1:0}/>`:null;
var seats=function(l){return html`<div class="seats" style="margin-top:12px"><${Seat} hero=${p.blind?null:me} label=${p.blind?"You":"You · " + firstName(nameOf(me))}/><div class="thread"></div><${Seat} label=${l} dots=${true}/></div>`;};
useEffect(function(){if(p.left)setSaid("");},[!!p.left]);
var body=null,end=v==="fail"?p.end||root.DawnUIFriend.ended({}):null;

var solo=v==="quiet"&&!!p.onBack;
var send=function(){var u=tableLink(root,code,p.linkKey);share(root,u,"Sit down at my Dawnblade table.").then(function(r){setSaid(r==="closed"?"":r==="shared"?"Sent. ":r==="copied"?"Link copied. Paste it to your friend. ":u);});};

if(v==="phone"&&p.guest)body=html`<div class="wr" data-b="waiting-guest"><div class="stack">${sun()}<div class="h"><h1>${p.here?"At the table":p.left?"Finding your friend again":"Joining your friend"}</h1><p role="status">${p.here?"Your friend is choosing a hero.":p.left?"Their phone went quiet. This page keeps calling.":"If this takes a while, ask them to open their Dawnblade page."}</p></div>
      <div class="codes">${code.split("").map(function(c){return html`<b>${c}</b>`;})}</div>${said2}${seats(p.here?"Choosing":"Joining")}</div>
      <div class="btns">${tb(null)}</div></div>`;
else if(v==="phone")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-phone"><div class="stack">${sun()}<div class="h"><h1>${p.here?"Your friend is here":p.left?"Your friend has left":"Waiting for your friend"}</h1><p role="status" data-b="share-said" style="overflow-wrap:anywhere;user-select:text;-webkit-user-select:text">${/^http/.test(said)?html`<span data-b="share-url" style="display:block;margin-bottom:8px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${said}</span>`:p.here?"They are reading the rules" +(p.blind?".":" and choosing a hero."):said||(p.left?"This table still stands, and the same link opens it. ":"Send them the link. It opens this table. ")}${p.here?"":STAY}</p></div>
      <div class="codes">${code.split("").map(function(c){return html`<b>${c}</b>`;})}</div>${said2}${seats(p.here?p.blind?"Reading":"Choosing":"Waiting")}</div>
      <div class="btns"><button class="btn" data-tap data-b="share" onClick=${send}><${Ico} n="share" style="width:22px;height:22px"/>Send the link</button>${tb(html`<button class="btn sec" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the computer</button>`)}</div></div>`;
else if(v==="server")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-server"><div class="stack">${sun()}<div class="h"><h1>${p.ranked?"Finding you a ranked table":"Finding you a table"}</h1><p>${p.typical?"The usual wait is about " + p.typical + " seconds.":"Looking for another player."} Play the computer meanwhile: a bell rings when somebody is here.</p></div>${seats("Looking")}</div>
      <div class="btns"><button class="btn" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the computer</button><button class="btn sec" data-tap data-b="stop" onClick=${p.onBack}>Stop looking</button></div></div>`;
else if(v==="fail")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-fail"><div class="stack">${sun(true)}<div class="h"><h1>${end.title}</h1><p>${end.text}</p></div></div>
      <div class="btns">${end.go?html`<button class="btn" data-tap data-b=${end.go.id} onClick=${end.go.id==="reload"?function(){root.location.reload();}:p.onAgain}>${end.go.label}</button>`:null}${tb(html`<button class="btn sec" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the computer</button>`)}</div></div>`;
else if(v==="quiet")body=html`<div class="frame" data-b=${p.title?"waiting-link":"waiting-quiet"}><div class="scrim"></div><div class="panel"><h2>${p.title||"Waiting for " +(p.name||"your friend")+ "'s phone"}</h2><p>${p.text||"Their connection dropped. The table keeps your place and carries on the moment they are back."}</p>
      ${p.busy===false?null:html`<p style="margin-top:12px"><span class="lab" style="color:var(--brass-hi)">${p.busyLabel||"Waiting"}</span><${Dots}/></p>`}
      ${p.onRetry?html`<button class="btn" data-tap data-b="reconnect" disabled=${!!p.retrying} onClick=${p.onRetry}>${p.retrying?"Reconnecting…":p.retryLabel||"Reconnect"}</button>`:null}
      ${solo?tb(html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Leave the table"}</button>`):html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Leave the table"}</button>`}</div></div>`;



else if(v==="rejoin")body=html`<div class="wr" style=${p.onAgain?"--btnh:138px":""} data-b="waiting-rejoin"><div class="stack">${sun(!!p.dim)}<div class="h"><h1>${p.title}</h1><p>${p.text}</p></div>${p.dim?null:html`<p><${Dots}/></p>`}</div>
      <div class="btns">${p.onAgain?html`<button class="btn" data-tap data-b="again" onClick=${p.onAgain}>Try again</button>`:null}<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Back to the title"}</button></div></div>`;
return html`<div class="scr f9" data-b="waiting">${v==="quiet"&&!solo?body:solo?html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div>${body}`:html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div><div class="frame">${body}</div>`}</div>`;
}

return{share:share,pageOf:pageOf,tableLink:tableLink,spendLink:spendLink,Alpha:Alpha,NOTICE:NOTICE,Sprite:Sprite,Thumb:Thumb,Title:Title,Ways:Ways,Doors:Doors,Heroes:Heroes,SitDown:SitDown,Menu:Menu,Result:Result,Rules:Rules,Waiting:Waiting,NameAsk:NameAsk,Thinking:Thinking,modeRows:modeRows,seatingLocal:seatingLocal,seatingNet:seatingNet,dieRoll:dieRoll,netStage:netStage,rematchKind:rematchKind,findOpponent:findOpponent,
catalog:catalog,store:store,Ico:Ico,Switch:Switch,readLast:readLast,firstName:firstName,fullName:fullName,K_SPEED:K_SPEED,K_WAY:K_WAY,K_PAY:K_PAY,K_PAY_SAID:K_PAY_SAID};
});
