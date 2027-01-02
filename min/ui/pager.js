




(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIPager=factory(root);
})(typeof self!=="undefined"?self:this,function(root){






const PAGES=["you","table","opp"];
const HOME="table",HOME_I=PAGES.indexOf(HOME),order=second=>second?PAGES.slice().reverse():PAGES;
const PAN={lock:10,ratio:1.2,commit:.3,fling:.4,rubber:.35};

const restX=(i,w)=>(HOME_I-i)*w;

function pagerX(i,dx,w,n){
n=n||PAGES.length;
const hi=restX(0,w),lo=restX(n-1,w);
let t=restX(i,w)+dx;
if(t>hi)t=hi+(t-hi)*PAN.rubber;else if(t<lo)t=lo+(t-lo)*PAN.rubber;
return t;
}

function pagerLand(i,dx,v,w,n){
n=n||PAGES.length;
let dir=0;
if(Math.abs(v)>PAN.fling)dir=v<0?1:-1;
else if(Math.abs(dx)>PAN.commit*w)dir=dx<0?1:-1;
return Math.max(0,Math.min(n-1,i+dir));
}

function pagerAxis(dx,dy){
const ax=Math.abs(dx),ay=Math.abs(dy);
if(Math.max(ax,ay)<PAN.lock)return null;
return ax>PAN.ratio*ay?"x":"y";
}



const WHOLE="(min-width:1180px) and (min-height:600px)";




function makePager(o){
const R=o.root,doc=R.document,PAGES=order(o.second);
const g={i:HOME_I,page:HOME,el:null,tr:null,ptr:null,anim:null,moving:false,swallow:0,wacc:0,wlock:false,wt:0,ms:220,ease:"cubic-bezier(.16,.84,.24,1)",ends:[]};
const reduced=()=>{try{return!!(R.matchMedia&&R.matchMedia("(prefers-reduced-motion: reduce)").matches);}catch(e){return false;}};
const W=()=>(g.el&&g.el.clientWidth)||393;
const mq=(()=>{try{return R.matchMedia?R.matchMedia(WHOLE):null;}catch(e){return null;}})(),whole=()=>!!(mq&&mq.matches),off=()=>whole()||o.off();
const T=x=>"translate3d("+x+"px,0,0)";
const pose=x=>{if(g.tr)g.tr.style.transform=x?T(x):"";};
const nowX=()=>{try{const t=R.getComputedStyle(g.tr).transform;return!t||t==="none"?0:new R.DOMMatrix(t).m41;}catch(e){return restX(g.i,W());}};
const tokenMs=()=>{try{const v=parseFloat(R.getComputedStyle(doc.documentElement).getPropertyValue("--m-std"));if(v>0)g.ms=v;}catch(e){}};



const open=()=>{[].forEach.call((g.tr&&g.tr.children)||[],(e,i)=>{if(i!==g.i&&!whole()){e.removeAttribute("data-on");return;}
e.setAttribute("data-on","");if(e.hasAttribute("inert")){e.removeAttribute("inert");e.removeAttribute("aria-hidden");}});};
const seal=()=>{[].forEach.call((g.tr&&g.tr.children)||[],(e,i)=>{const off=i!==g.i&&!whole();
if(e.hasAttribute("inert")!==off){if(off)e.setAttribute("inert","");else e.removeAttribute("inert");}
if(off)e.setAttribute("aria-hidden","true");else e.removeAttribute("aria-hidden");});};
const done=()=>{g.moving=false;if(g.tr)g.tr.style.willChange="";seal();if(o.onSettle)o.onSettle(g.page);};
const stop=()=>{const a=g.anim;g.anim=null;if(a){try{a.cancel();}catch(e){}}};

function go(id,how){
const i=PAGES.indexOf(id);if(i<0||whole()&&id!==HOME)return;
const w=W(),from=g.tr?nowX():0,to=restX(i,w),changed=g.page!==id;
stop();g.i=i;g.page=id;g.moving=true;open();
if(changed)o.onPage(id,how||"go");
if(!g.tr||Math.abs(from-to)<.5){pose(to);done();return;}
g.tr.style.willChange="transform";
if(!g.tr.animate){pose(to);done();return;}
if(reduced()){
const a1=g.tr.animate([{opacity:1},{opacity:0}],{duration:g.ms / 4,fill:"forwards"});g.anim=a1;
a1.onfinish=()=>{if(g.anim!==a1)return;pose(to);const a2=g.tr.animate([{opacity:0},{opacity:1}],{duration:g.ms / 4});g.anim=a2;try{a1.cancel();}catch(e){}
a2.onfinish=()=>{if(g.anim===a2){g.anim=null;done();}};};
return;
}
pose(to);
const a=g.tr.animate([{transform:T(from)},{transform:T(to)}],{duration:g.ms,easing:g.ease});g.anim=a;
a.onfinish=a.oncancel=()=>{if(g.anim===a){g.anim=null;done();}};
}
const step=(dir,how)=>{const i=Math.max(0,Math.min(PAGES.length-1,g.i+dir));if(i!==g.i)go(PAGES[i],how);};

const down=e=>{
if(off()||(e.pointerType==="mouse"&&e.button!==0)||(e.target.closest&&e.target.closest(".handrow,.rp-line")))return;
let x0=restX(g.i,W());const held=!!g.anim;
if(g.anim){x0=nowX();stop();pose(x0);g.moving=false;}
g.ptr={id:e.pointerId,x:e.clientX,y:e.clientY,axis:null,x0,froze:held||x0!==restX(g.i,W()),s:[[e.timeStamp,e.clientX]]};
};
const move=e=>{
const p=g.ptr;if(!p||e.pointerId!==p.id)return;
if(e.pointerType==="mouse"&&e.buttons===0){up(e);return;}
const dx=e.clientX-p.x,dy=e.clientY-p.y;
if(!p.axis){
const a=pagerAxis(dx,dy);if(!a)return;
if(a==="y"){if(p.froze)go(g.page,"settle");g.ptr=null;return;}
p.axis="x";tokenMs();
try{g.el.setPointerCapture(e.pointerId);}catch(err){}
g.tr.style.willChange="transform";g.moving=true;
}
if(p.axis!=="x")return;
p.s.push([e.timeStamp,e.clientX]);if(p.s.length>12)p.s.shift();
const w=W();
pose(pagerX(g.i,p.x0-restX(g.i,w)+dx,w));
};
const up=e=>{
const p=g.ptr;if(!p||e.pointerId!==p.id)return;
g.ptr=null;
if(p.axis!=="x"){if(p.froze)go(g.page,"settle");return;}
try{g.el.releasePointerCapture(e.pointerId);}catch(err){}
const w=W(),dx=e.clientX-p.x+(p.x0-restX(g.i,w)),t=e.timeStamp,s=p.s.concat([[t,e.clientX]]);


const k=s.findIndex(q=>t-q[0]<=100),old=k>0?s[k-1]:s[0],v=old&&t>old[0]?(e.clientX-old[1]) / (t-old[0]):0;
g.swallow=R.performance.now();
go(PAGES[e.type==="pointercancel"?g.i:pagerLand(g.i,dx,v,w)],"swipe");
};

const click=e=>{if(g.swallow&&R.performance.now()-g.swallow<400){g.swallow=0;e.stopPropagation();e.preventDefault();}};
const wheel=e=>{
if(off())return;
const ax=Math.abs(e.deltaX),ay=Math.abs(e.deltaY);
if(ax<=ay*PAN.ratio||!ax)return;
e.preventDefault();
R.clearTimeout(g.wt);g.wt=R.setTimeout(()=>{g.wacc=0;g.wlock=false;},160);
if(g.wlock)return;
g.wacc+=e.deltaX;
if(Math.abs(g.wacc)>40){g.wlock=true;step(g.wacc>0?1:-1,"wheel");}
};
const key=e=>{
if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||off())return;
const t=e.target,tag=t&&t.tagName;
if(tag==="INPUT"||tag==="TEXTAREA"||tag==="SELECT"||(t&&t.isContentEditable))return;
if(e.key==="ArrowLeft")step(-1,"key");else if(e.key==="ArrowRight")step(1,"key");
};
const resize=()=>{if(g.tr&&!g.moving&&!g.ptr)pose(restX(g.i,W()));};

const turned=()=>{g.ptr=null;stop();g.moving=false;if(g.page!==HOME){g.i=HOME_I;g.page=HOME;o.onPage(HOME,"go");}pose(0);open();done();};
if(mq&&mq.addEventListener)mq.addEventListener("change",turned);


const ON=[["pointerdown",down,{passive:true}],["click",click,true],["wheel",wheel,{passive:false}]];


const scrimDown=e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("an-scrim"))down(e);};
const WIN=[["pointerdown",scrimDown,{passive:true}],["pointermove",move,{passive:true}],["pointerup",up,{passive:true}],["pointercancel",up,{passive:true}]];
function ref(el){
if(el===g.el)return;
if(g.el){ON.forEach(a=>g.el.removeEventListener(a[0],a[1],a[2]));WIN.forEach(a=>R.removeEventListener(a[0],a[1],a[2]));}
g.el=el||null;g.tr=el?el.firstElementChild:null;g.ptr=null;
if(!el)return;
g.tr.style.setProperty("--pg-n",String(PAGES.length));g.tr.style.setProperty("--pg-home",String(HOME_I));
ON.forEach(a=>el.addEventListener(a[0],a[1],a[2]));WIN.forEach(a=>R.addEventListener(a[0],a[1],a[2]));
pose(restX(g.i,W()));open();seal();
}
R.addEventListener("keydown",key);R.addEventListener("resize",resize);
return{g,go,step,ref,whole,dispose(){stop();ref(null);R.removeEventListener("keydown",key);R.removeEventListener("resize",resize);if(mq&&mq.removeEventListener)mq.removeEventListener("change",turned);R.clearTimeout(g.wt);},
abort(){if(g.ptr&&g.ptr.axis==="x")g.swallow=R.performance.now();g.ptr=null;}};
}

return{WHOLE,PAGES,order,HOME,HOME_I,PAN,restX,pagerX,pagerLand,pagerAxis,makePager};
});
