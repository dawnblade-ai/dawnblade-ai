











(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIBoot=factory(root);
})(typeof self !=="undefined"?self:this,function(root){


function bandOf(w,h){
const hd=h * 393 / w;
return hd < 600?"compact":hd >=760?"tall":"regular";
}


let seen=null;
const viewport=()=> seen;

function start(){
const doc=root.document,r=doc.documentElement,q=new URLSearchParams(root.location.search);
const framed=q.has("w")||q.has("h");
let raf=0;
function set(){
raf=0;
const vv=root.visualViewport;
const w=framed?+(q.get("w")||393):(vv?vv.width:root.innerWidth);
const h=framed?+(q.get("h")||660):(vv?vv.height:root.innerHeight);
seen={w,h,band:bandOf(w,h)};
r.style.setProperty("--gh",h + "px");


r.style.setProperty("--vt",(!framed&&vv?Math.max(0,vv.offsetTop||0):0)+ "px");
if(framed)r.style.setProperty("--vw",w + "px");
r.setAttribute("data-band",bandOf(w,h));
if(framed)r.setAttribute("data-framed","");else r.removeAttribute("data-framed");
}
set();
if(!framed){
const on=()=>{if(!raf)raf=root.requestAnimationFrame(set);};
(root.visualViewport||root).addEventListener("resize",on);
if(root.visualViewport)root.visualViewport.addEventListener("scroll",on);
root.addEventListener("resize",on);
root.addEventListener("orientationchange",on);
root.addEventListener("pageshow",on);


if(root.navigator&&root.navigator.standalone===true)[500,1200,2500].forEach(ms=> root.setTimeout(on,ms));
}


doc.addEventListener("touchstart",function(){},{passive:true});
let held=null;
const release=()=>{if(held){held.classList.remove("pressed");held=null;}};
doc.addEventListener("pointerdown",e=>{
const t=e.target&&e.target.closest?e.target.closest("[data-tap], .btn"):null;
release();
if(t){held=t;t.classList.add("pressed");}
},true);
["pointerup","pointercancel","dragstart","contextmenu"].forEach(n=> doc.addEventListener(n,release,true));
root.addEventListener("blur",release);


root.addEventListener("hashchange",function(){if(/^#g=/.test(root.location.hash))root.location.reload();});

pointerWords(root,doc);
if(root.DawnUIApp&&root.DawnUIApp.mount)root.DawnUIApp.mount(doc.getElementById("app"));

if(doc.readyState==="complete")register(root.location,root.navigator);
else root.addEventListener("load",()=> register(root.location,root.navigator),{once:true});
}




var TAPWORD= /\b([Tt]ap|TAP)(?= (?:a|an|the|it|to|what|any|one|your|on|here|is)\b)/gi;
function clickWord(s){return s.replace(TAPWORD,function(m){return m==="TAP"?"CLICK":m.charAt(0)==="T"?"Click":"click";});}
function pointerWords(root,doc){
var fine=false;
try{fine=!!(root.matchMedia&&root.matchMedia("(hover: hover) and (pointer: fine)").matches);}catch(e){}
if(!fine||!root.MutationObserver||!doc.body)return;
var skip=function(n){var e=n.nodeType===1?n:n.parentNode;return !e||!e.closest||!!e.closest(".rl, script, style, [data-verbatim]");};
var fixText=function(n){var s=n.data;if(!/\btap/i.test(s)||skip(n))return;var t=clickWord(s);if(t !==s)n.data=t;};
var fixAttrs=function(e){["aria-label","title"].forEach(function(a){var s=e.getAttribute&&e.getAttribute(a);if(s&& /\btap/i.test(s)&&!skip(e)){var t=clickWord(s);if(t !==s)e.setAttribute(a,t);}});};
var walk=function(n){
if(n.nodeType===3)return fixText(n);
if(n.nodeType !==1)return;
fixAttrs(n);
var w=doc.createTreeWalker(n,5,null),x;
while((x=w.nextNode())){if(x.nodeType===3)fixText(x);else fixAttrs(x);}
};
var queued=[],raf=0;
var run=function(){raf=0;var q=queued;queued=[];q.forEach(function(n){if(n.isConnected !==false)walk(n);});};
new root.MutationObserver(function(ms){
ms.forEach(function(m){
if(m.type==="characterData")queued.push(m.target);
else if(m.type==="attributes")queued.push(m.target);
else m.addedNodes.forEach(function(n){queued.push(n);});
});
if(!raf)raf=root.requestAnimationFrame?root.requestAnimationFrame(run):root.setTimeout(run,16);
}).observe(doc.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["aria-label","title"]});
walk(doc.body);
}



function swWanted(loc){
if(!loc)return false;
if(loc.protocol==="https:")return true;
return loc.protocol==="http:"&& /^(localhost|127\.0\.0\.1)$/.test(loc.hostname)&& /[?&]sw=1(&|$)/.test(loc.search);
}
function register(loc,nav){
if(!swWanted(loc)||!nav||!nav.serviceWorker)return false;


nav.serviceWorker.register("sw.js").then(reg=> reg.update()).catch(()=>{});
return true;
}

if(typeof document !=="undefined"&&root.document&&!(typeof module==="object"&&module.exports))start();

return{bandOf,start,viewport,swWanted};
});



(function(root){
var d=root.document;if(!d||!d.addEventListener)return;
var down=null;
d.addEventListener("pointerdown",function(e){down=e.isPrimary?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null;},true);
d.addEventListener("pointerup",function(e){
var a=down;down=null;
if(!a||Math.abs(e.clientX - a.x)> 6||Math.abs(e.clientY - a.y)> 6||e.timeStamp - a.t > 350)return;
var t=e.target,felt=t&&t.closest&&t.closest('[data-b="world"]');
if(!felt||t.closest('button,a,input,[data-uid],[data-tap],[data-b="chain"],[role="button"],[role="dialog"]'))return;
var r=d.createElement("i");r.className="touchring";r.setAttribute("aria-hidden","true");
r.style.left=e.clientX + "px";r.style.top=e.clientY + "px";
d.body.appendChild(r);root.setTimeout(function(){r.remove();},600);
},true);
})(typeof window !=="undefined"?window:this);
