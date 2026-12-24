















var ENGINE=[
"../../data/pool.js",
"../../engine/rng.js","../../engine/parser.js","../../engine/game.js","../../engine/types.js","../../engine/rps.js",
"../../engine/sides.js","../../engine/priority.js","../../engine/prompts.js","../../engine/invariants.js","../../engine/cards.js","../../engine/advisor.js",
"../../engine/build.js","../../engine/effects.js","../../engine/view.js","../../engine/judge.js","../../engine/sparring.js"
];
(function(root){
var loaded=false;
function load(cdn){
if(loaded)return;
var light= /\/min\/ui\/worker\//.test(String(root.location&&root.location.pathname));
importScripts.apply(root,ENGINE.map(function(f){return light&&f.indexOf("../../data/")===0?"../" + f:f;}));
if(cdn)root.DawnCards.setCDN(cdn);
var db=root.DawnCards.buildMaps(root.DAWN_POOL.filter(function(c){return c&&c.name;}).map(root.DawnCards.mapDbCard));
root.DawnJudge.setDb(db);
loaded=true;
}
root.onmessage=function(ev){
var m=ev.data||{};
try{
if(m.t==="init"){load(m.cdn);root.postMessage({t:"ready"});}
else if(m.t==="act"){
load();
var a=root.DawnSparring.act(m.state,m.seat,{search:m.search !==false});
root.postMessage({t:"act",id:m.id,action:a==null?null:a});
}
else if(m.t==="explain"){
load();
var e=root.DawnSparring.explain(m.state,m.seat,{search:true});
var cost=m.you&&e.action&&root.DawnSparring.costOf?root.DawnSparring.costOf(m.state,m.seat,e.action,m.you):null;
root.postMessage({t:"explain",id:m.id,call:{action:e.action==null?null:e.action,key:e.key||null,why:e.why||null,line:e.line||null,cost:cost}});
}
}catch(e){
root.postMessage({t:"error",id:m.id,error:String(e&&e.message||e)});
}
};
})(self);
