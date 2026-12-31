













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
importScripts.apply(root,ENGINE);
if(cdn)root.DawnCards.setCDN(cdn);
root.DawnJudge.setDb(root.DawnCards.poolDb(root.DAWN_POOL));
loaded=true;
}
root.onmessage=function(ev){
var m=ev.data||{};
try{
if(m.t==="init"){load(m.cdn);root.postMessage({t:"ready"});}
else if(m.t==="act"){
load();
var a=root.DawnSparring.act(m.state,m.seat,{search:m.search!==false});
root.postMessage({t:"act",id:m.id,action:a==null?null:a});
}
}catch(e){
root.postMessage({t:"error",id:m.id,error:String(e&&e.message||e)});
}
};
})(self);
