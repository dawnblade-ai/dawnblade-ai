









(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIChannel=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

const P=root.htmPreact||{};
const html=P.html,useRef=P.useRef,useEffect=P.useEffect,useState=P.useState;


function scaled(ms){
const G=typeof globalThis !=="undefined"?globalThis:root,v=root.DAWN_CHANNEL !=null?root.DAWN_CHANNEL:G.DAWN_CHANNEL;
const k=v==null?1:+v;
return ms > 0&&k > 0?Math.round(ms * k):0;
}


function cue(){
try{if(root.navigator&&root.navigator.vibrate)root.navigator.vibrate(12);}catch(e){}
try{const A=root.DawnUIAudio,au=A&&(A.cue?A:A.shared);if(au&&au.cue)au.cue("select",{gain:.8});}catch(e){}
}





const SWALLOW_MS=500;
let firedAt=0,liftAt=0;
function lift(){if(firedAt&&!liftAt)liftAt=Date.now();}
function swallow(e){
if(!firedAt||e.detail===0)return;
const now=Date.now(),ours=now - firedAt < 8000&&(!liftAt||now - liftAt < SWALLOW_MS);
firedAt=liftAt=0;
if(ours){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}
}
function armSwallow(){firedAt=Date.now();liftAt=0;}
if(root.document&&root.document.addEventListener){
root.document.addEventListener("click",swallow,true);
["pointerup","pointercancel"].forEach(n=> root.document.addEventListener(n,lift,true));
}



function ChannelButton(p){
const r=useRef({t:0,id:null,el:null,fired:0});
const R=r.current;

const[hint,setHint]=useState(false);
useEffect(()=>()=>{if(R.ht)root.clearTimeout(R.ht);},[]);

const RP=()=> root.DawnUIRope||{press:()=> null,within:(d,f)=> f()};
const stop=()=>{if(R.p){R.p=null;RP().press(0);}if(R.t){root.clearTimeout(R.t);R.t=0;}R.id=null;if(R.el){R.el.classList.remove("charging");R.el.style.removeProperty("--ch-ms");}};
useEffect(()=> stop,[p.armKey]);
useEffect(()=> stop,[]);

const T=root.DawnUITune,ms=scaled(T&&!p.fixed?T.actMs(p.ms||0,p.tone):p.ms||0);
const down=e=>{
if(p.disabled||!ms||(e.button !=null&&e.button > 0))return;
stop();
R.el=e.currentTarget;R.id=e.pointerId;
R.el.style.setProperty("--ch-ms",ms + "ms");

void R.el.offsetWidth;R.el.classList.add("charging");
const fire=p.onFire;R.p=RP().press(ms);
R.t=root.setTimeout(()=>{R.t=0;const el=R.el,d=R.p;stop();R.fired=Date.now();armSwallow();if(el){el.classList.add("fired");root.setTimeout(()=> el.classList.remove("fired"),260);}cue();RP().within(d,fire);},ms);
};
const up=e=>{if(R.id !=null&&e.pointerId===R.id)stop();};
const click=e=>{
if(p.disabled)return;

if(!ms)return p.onFire();

if(e.detail===0&&Date.now()- R.fired > 400)return p.onFire();

if(e.detail > 0&&Date.now()- R.fired > 800){setHint(true);if(R.ht)root.clearTimeout(R.ht);R.ht=root.setTimeout(()=>{R.ht=0;setHint(false);},1100);}
};
const word=typeof p.label==="string"?p.label:"";
const say=p.say?p.say:ms&&word?"Hold to " + word:undefined;
return html`<button class=${p.cls +(ms?" chan":"")} data-tap data-b=${p.b} data-hold=${ms||undefined} title=${say} aria-label=${say} disabled=${p.disabled} aria-disabled=${p.ariaDisabled}
    onPointerDown=${down} onPointerUp=${up} onPointerCancel=${up} onPointerLeave=${up} onClick=${click} onContextMenu=${e=> e.preventDefault()}>
    <i class="chfill" aria-hidden="true"></i><span class=${"chlab" +(p.sub&&!hint?" two":"")}>${hint?"Hold":p.label}${p.sub&&!hint?html`<small class="chsub">${p.sub}</small>`:null}</span></button>`;
}

return{ChannelButton,scaled,cue};
});
