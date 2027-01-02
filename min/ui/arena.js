









(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIArena=factory(root);
})(typeof self!=="undefined"?self:this,function(root){

const P=root.htmPreact||{},html=P.html,useState=P.useState,useEffect=P.useEffect,useRef=P.useRef;
const K=root.DawnUICard||{},W_MAT=[44,61];

function held(me){
let gone=[],coming=[];
const who=seat=>seat===me?"you":"opp";
return{
hear(ds){
let n=0;
ds.forEach(d=>{if(d.kind==="change")d.items.forEach(x=>{
if(x.k==="leave"&&x.card){
gone.push({d,who:who(x.seat),uid:x.uid,card:x.card,to:x.to,slot:x.slot});n++;

coming=coming.filter(c=>String(c.uid)!==String(x.uid));}
else if(x.k==="arrive"){coming.push({d,uid:x.uid});n++;}});});
return n>0;
},
land(d){gone=gone.filter(g=>g.d!==d);coming=coming.filter(c=>c.d!==d);},
gone:w=>gone.filter(g=>g.who===w).sort((a,b)=>a.slot-b.slot),
waits:uids=>coming.length>0&&uids.every(u=>coming.some(c=>String(c.uid)===String(u)))
};
}


let markRec=null;
function markedCard(){
if(markRec)return markRec;
const F=root.DawnUIFlow,C=root.DawnCards,db=F&&F.catalog&&F.catalog.db?F.catalog.db():null;
const rec=db&&C?C.resolveEntry(db,{name:"Marked",p:0,code:null,q:1}):null;
return rec&&rec.resolved?(markRec=rec):null;
}


const arenaRows=el=>root.getComputedStyle(el).flexWrap==="nowrap"?1:2;
function arenaFit(el){
if(!el||!el.clientWidth)return null;
const cs=root.getComputedStyle(el),px=v=>parseFloat(v)||0;
const w=el.clientWidth-px(cs.paddingLeft)-px(cs.paddingRight),cw=px(cs.getPropertyValue("--cw-mat")),gap=px(cs.columnGap);
return cw>0?arenaRows(el)*Math.floor((w+gap) / (cw+gap)):null;
}







function Bout(p){
const[a,b]=p.m.bout,medal=p.m.medal,sw=!!p.m.second,ta=K.useTick(a.life),tb=K.useTick(b.life),hn=p.m.opp.handN,th=K.useTick(hn);
const side=(s,cls,t)=>{const r=(cls==="opp")!==sw;return html`
    <div class=${"side "+cls+(r?" r":"")+(s.prio?" prio":"")} data-b=${"bout-"+cls}>
      <div class=${"por"+(s.turn?" turn":"")} style=${s.art?"background-image:url("+s.art+")"+(cls==="opp"?";background-position:50% 14%":""):""}>${p.onPor?html`<i class="porhit" data-tap role="button" data-b=${"por-"+cls} aria-label=${cls==="you"?"Your board":"Their board"} aria-pressed=${p.page===cls} onClick=${p.onPor(cls)}></i>`:null}${s.marked?html`<span class="mk" data-b=${"mark-"+cls} role="img" aria-label="Marked" title="Marked"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 0v5M8 11v5M0 8h5M11 8h5" stroke="currentColor" stroke-width="1.6"/></svg></span>`:null}</div>
      <div class="col"><div class=${"bar"+(s.low?" low":"")}><i class="ghost" style=${"transform:scaleX("+s.frac.toFixed(3)+")"}></i><i class="fill" style=${"transform:scaleX("+s.frac.toFixed(3)+")"}></i>${s.threat?html`<i class="threat" data-b=${"threat-"+cls} style=${(r?"right:":"left:")+(s.threat.at*100).toFixed(1)+"%;width:"+(s.threat.w*100).toFixed(1)+"%"}></i>`:null}<i class="flash" style="opacity:0"></i></div><div class="nm">${s.name}</div></div>
      ${cls==="opp"?html`<div class="hcnt" data-b="opp-hn" role="img" aria-label=${"Their hand: "+hn+(hn===1?" card":" cards")} title="Cards in their hand"><b key=${th.k} class=${th.cls.trim()}>${hn}</b></div>`:null}
      <div class=${"life"+(s.low?" low":"")} data-b="life"><span key=${t.k} class=${"lnum"+t.cls}>${s.life}</span><div class="pop" data-b="pop" style="opacity:0"></div>${p.m.clk?html`<${root.DawnUIRope.Face} k=${p.m.clk} foe=${cls==="opp"}/>`:null}</div>
    </div>`;};
return html`<header class=${"bout"+(sw?" rev":"")} data-b="bout" data-tap role="button" aria-label="Open the life pad" onClick=${p.onPad}>
    ${sw?side(b,"opp",tb):side(a,"you",ta)}
    <div class="medal" data-b="medal" style=${medal.mine?"":"transform:rotateY(180deg)"}>
      <div class="mface you"><em></em><b>${medal.n}</b><span>TURN</span></div>
      <div class="mface opp"><em></em><b>${medal.n}</b><span>TURN</span></div></div>
    ${sw?side(a,"you",ta):side(b,"opp",tb)}
  </header>`;
}


function Marks(p){
const h=p.h,t=K.useTick(h.coins),cs=h.ctrs||[],e=K.useTick(cs.reduce((a,q)=>a+q.n,0));
return html`${h.ap||h.coins||cs.length?html`<div class="mk">
    ${h.ap?html`<div class="ap" data-b=${p.b} role="img" aria-label=${h.ap+(h.ap>1?" action points":" action point")}>${Array.from({length:h.ap},()=>html`<svg class="ico"><use href="#i-ap"/></svg>`)}</div>`:null}
    ${h.coins?html`<div key=${"c"+t.k} class=${"coins"+t.cls} data-b=${p.cb} role="img" aria-label=${h.coins+(h.coins>1?" resources":" resource")}>${Array.from({length:h.coins},()=>html`<span class="coin">1</span>`)}</div>`:null}
    ${cs.length?html`<div key=${"e"+e.k} class=${"hctrs"+e.cls} data-b=${p.eb}>${cs.map(q=>html`<span key=${q.k} class="hctr" role="img" aria-label=${q.n+" "+q.k+(q.n>1?" counters":" counter")} title=${q.n+" "+q.k+(q.n>1?" counters":" counter")}><b>${q.n}</b>${q.k}</span>`)}</div>`:null}
  </div>`:null}
`;
}




const MARK_OUT=320;
function MarkCard(p){
const r=useRef({card:null,t:0}).current,[,tick]=useState(0),F=K.Face,out=!p.card&&!!r.card;
if(p.card)r.card=p.card;
useEffect(()=>{if(!out)return;const t=setTimeout(()=>{r.card=null;tick(n=>n+1);},MARK_OUT);return()=>clearTimeout(t);},[out]);
const c=p.card||r.card;
return c?html`<div class=${"arenahit markhit"+(out?" out":"")} data-tap data-b=${out?undefined:p.who+"-mark"}>
    <${F} card=${c} muid=${p.who+"-mark"} cls="mat" place="mat" w=${W_MAT[0]} h=${W_MAT[1]} b=${p.who+"-mark-card"} on=${p.on.mark(p.who,c)}/></div>`:null;
}

const ctrChips=(cs,b)=>(cs||[]).length?html`<span class="pctrs" data-b=${b}>${cs.map(q=>html`<span key=${q.k} class=${"pctr"+(q.k==="pow"?" pow":"")} aria-label=${q.k==="pow"?q.n+" +1 power counter"+(q.n>1?"s":""):q.t}>${q.t}</span>`)}</span>`:null;


function groupsOf(perms,gone){
const gs=[],by={};
perms.forEach((x,i)=>{const k=x.k||String(x.uid);if(!by[k])gs.push(by[k]={k,xs:[],gone:[]});by[k].xs.push({...x,i});});
(gone||[]).forEach(g=>{
const own=gs.find(q=>q.xs.length&&!q.xs[0].ally&&g.card&&q.xs[0].card.name===g.card.name);
if(own)return own.gone.push(g);
const at=gs.findIndex(q=>q.xs.length&&q.xs[0].at>=g.slot);gs.splice(at<0?gs.length:at,0,{k:"gone-"+g.uid,xs:[],gone:[g]});});
return gs;
}
const tilt=f=>f?"--r:"+((f[0]-(f[1]-1) / 2)*Math.min(3,12 / (f[1]-1))).toFixed(2)+"deg":"";
function Arena(p){
const{h,who,on}=p,F=K.Face,H=p.held,us=x=>x.uids||[x.uid];

const gs=groupsOf(h.perms,H?H.gone(who):[]),M=root.DawnUIModel,thin=h.perms.some(x=>x.thin),step=M?M.STRIP[thin?1:0]:0;

const over=h.full||!!M&&p.fit!=null&&M.rowsFor([...(h.mark?[1]:[]),...gs.map(g=>1+(g.xs.length+g.gone.length-1)*step)],p.fit / (p.rows||1))>(p.rows||1);
return html`<div class="arena" data-b=${who+"-arena"}>
    <${MarkCard} card=${h.mark} who=${who} on=${on}/>
    ${gs.map(g=>{const n=g.xs.reduce((a,x)=>a+x.n,0);return html`<div class=${"fan"+(thin?" thin":"")+(over&&!g.xs.length?" off":"")} key=${g.k}>
      ${g.gone.map(o=>html`<div class=${"arenahit gone"+(over?" thin":"")+(g.xs.length?"":" top")} key=${"gone-"+o.uid} data-gone=${o.uid} aria-hidden="true">
        ${["a","b"].map(s=>html`<div class=${"half-"+s} key=${s}><${F} card=${o.card} cls="mat" place="mat" muid=${"gone-"+o.uid} w=${W_MAT[0]} h=${W_MAT[1]}/></div>`)}<i class=${"pfx "+(o.to==="banish"?"burn":"")}></i></div>`)}
      ${g.xs.map((x,j)=>html`<div class=${"arenahit"+(H&&H.waits(us(x))?" coming":"")+(j===g.xs.length-1?" top":"")} style=${tilt(x.fan)} key=${x.uid} data-perm=${us(x).join(" ")} data-tap data-b=${who+"-perm-"+x.i}>
      <${F} card=${x.card} cls=${"mat"+(x.ready?" ready":"")+(x.sel?" sel":"")+(x.spent?" spent":"")+(p.point!=null&&who==="you"&&String(x.card.uid)===p.point?" coachpt":"")} place="mat" w=${W_MAT[0]} h=${W_MAT[1]} b=${who+"-perm-card-"+x.i} on=${on.perm(who,x)}>
        ${x.life!=null?html`<span class="badge alife" aria-label=${x.life+" life"}>${x.life}</span>`:null}
        ${ctrChips(x.ctrs,who+"-ctrs-"+x.i)}<//><i class="pfx"></i></div>`)}
      ${n>1?html`<span class="badge xn" role="img" aria-label=${n+" in play"}>×${n}</span>`:null}</div>`;})}
    <div class="anchor zones" data-anchor=${who+"-zones"} aria-hidden="true"></div>
  </div>`;
}

return{Arena,Bout,Marks,ctrChips,MarkCard,held,arenaFit,arenaRows,markedCard,groupsOf};
});
