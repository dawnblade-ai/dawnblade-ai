











(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIPanels=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

const P=root.htmPreact||{};
const html=P.html;



const glyphWords=(s,keep)=> root.DawnAnnounce&&root.DawnAnnounce.symWords?root.DawnAnnounce.symWords(s,keep):String(s==null?"":s);
function Glyphs(p){
const parts=glyphWords(p.s,"rd").split(/\{([a-z])\}/i);
return parts.map((t,i)=> i % 2===0?t
:t==="r"?html`<span class="gl-r" aria-label="resource"></span>`
:t==="d"?html`<svg class="gl-d" viewBox="0 0 24 24" aria-label="defense"><use href="#i-shield"/></svg>`
:t.toUpperCase());
}
const plain=s=> glyphWords(s).replace(/\{([a-z])\}/gi,"$1");


function Inspect(p){
const K0=root.DawnUICard||{},c=p.card,tx=String(c.tx||"").split("\n").filter(Boolean);
const pitch=+c.pitch > 0?{1:"red",2:"yellow",3:"blue"}[c.pitch]:"";
const chip=(lab,n,cls)=> n !=null&&n !==""&&!isNaN(+n)?html`<span class=${"chip" +(cls?" " + cls:"")}><small>${lab}</small>${n}</span>`:null;


const fresh=e=>{e.currentTarget.__down=true;};
const shut=e=>{if(e.currentTarget.__down||e.detail===0)p.onClose();};
return html`<div class="inspect" onPointerDown=${fresh} onClick=${shut}>
    <div class="veil" data-b="veil" data-tap></div>
    <div class="insp-wrap">
      <div class="insp-card" data-b="inspect-card" data-tap>${K0.isAbility&&K0.isAbility(c)?html`<${K0.Face} muid="insp" card=${c} cls="insp-ab" place="none" style="border-radius:12px;box-shadow:var(--e4)"/>`
:html`<div class=${c.hz?"cd hz":"cd"} style="border-radius:12px;box-shadow:var(--e4)">${c.img?html`<img alt=${c.name} src=${c.img} decoding="async"/>`:html`<span class="cname">${c.name}</span>`}</div>`}</div>
      <div class="sheet" data-b="sheet">
      <div class="grab"></div>
      <h2>${c.name}</h2>
      <div class="ty">${(c.ty||[]).join(" · ")}</div>
      ${tx.length?html`<div class="tx">${tx.map(l=> /^go again$/i.test(l.trim())
?html`<p><svg class="gaico" viewBox="0 0 24 24"><use href="#i-go"/></svg>Go again</p>`:html`<p><${Glyphs} s=${l}/></p>`)}</div>`:null}
      <div class="rn">${chip("Cost",c.cost)}${chip("Pitch",+c.pitch > 0?c.pitch:null,pitch)}${chip("Power",c.power)}${chip("Defense",c.def)}</div>
      ${p.where?html`<div class="src">${p.where}</div>`:null}
      </div>
    </div>
  </div>`;
}


const PileFoot=p=> html`<div class="pfoot" data-b="pile-foot"><button class="btn sec pclose" data-tap data-b="pile-done" onClick=${p.onClose}>Close</button></div>`;



function Pile(p){
const K=root.DawnUICard||{},cards=p.cards||[];
const tapOf=fn=>{const T=root.DawnUITable;return T&&T.press?T.press(fn,null):{onClick:fn};};

if(p.pitch)return PitchPile(p,K,cards,tapOf);
return html`<div class="pilelayer" data-b="pile">
    <div class="pveil" data-b="pile-veil" data-tap onClick=${p.onClose}></div>
    <div class=${"sheet pile" +(p.onClose?" ft":"")} data-b="pile-sheet">
      <div class="grab"></div>
      <div class="ph"><div><h2 data-b="pile-title">${p.title}</h2><div class="n" data-b="pile-note">${p.whole?p.note:html`${cards.length} ${cards.length===1?"card":"cards"} · ${p.note||"newest first"}`}</div></div>
        <button class="x" data-tap data-b="pile-close" aria-label="Close" onClick=${p.onClose}><svg class="ico"><use href="#i-x"/></svg></button></div>
      ${cards.length?html`<div class="grid" data-b="pile-grid">${cards.map((c,i)=> html`<div data-b=${"pile-card-" + i} class=${p.mark !=null&&c.uid===p.mark?"mk":undefined}>${p.mark !=null&&c.uid===p.mark?html`<span class="mkb" data-b="pile-mark">Now</span>`:null}${c.hidden||c.back
?html`<${K.Back} muid=${"pile" + i} cls="pc" label="Face-down card"/>`
:html`<${K.Face} muid=${c.uid} card=${c} cls="pc" place="none" tap=${true} on=${tapOf(()=> p.onInspect(c,p.title))}/>`}</div>`)}</div>`
:html`<div class="empty">Nothing here.</div>`}
    </div>
    ${p.onClose?html`<${PileFoot} onClose=${p.onClose}/>`:null}
  </div>`;
}

const chev=d=> html`<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d=${d} fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function PitchPile(p,K,cards,tapOf){
const mv=p.order,n=cards.length,step=!!p.onDone;


return html`<div class="pilelayer" data-b="pile">
    <div class="pveil" data-b="pile-veil" data-tap onClick=${step?null:p.onClose}></div>
    <div class=${"sheet pile pitchpile" +(step?" step":p.onClose?" ft":"")} data-b="pile-sheet">
      <div class="grab"></div>
      <div class="ph"><div><h2 data-b="pile-title">${p.title}</h2><div class="n">${step?"Goes under your deck in this order":n > 1?"In the order you pitched them":n +(n===1?" card":" cards")}</div></div>
        ${step?null:html`<button class="x" data-tap data-b="pile-close" aria-label="Close" onClick=${p.onClose}><svg class="ico"><use href="#i-x"/></svg></button>`}</div>
      ${n > 1?html`<p class="po-note" data-b="pitch-note">${step
?"Card 1 goes under first, so it is the one you draw first. Move a card with the arrows. Only you know this order."
:"At the end of the turn you choose the order they go under your deck."}</p>`:null}
      ${n?html`<div class="grid po" data-b="pile-grid">${cards.map((c,i)=> html`<div class="po-cell" data-b=${"pile-card-" + i}>
          <div class="po-card"><${K.Face} muid=${c.uid} card=${c} cls="pc" place="none" tap=${true} on=${tapOf(()=> p.onInspect(c,p.title))}/><span class="po-n">${i + 1}</span></div>
          ${mv?html`<div class="po-mv"><button class="po-b" data-tap data-b=${"pitch-up-" + i} aria-label=${"Move " + c.name + " earlier"} disabled=${i===0} onClick=${()=> mv(i,-1)}>${chev("M15 5l-7 7 7 7")}</button><button class="po-b" data-tap data-b=${"pitch-down-" + i} aria-label=${"Move " + c.name + " later"} disabled=${i===n - 1} onClick=${()=> mv(i,1)}>${chev("M9 5l7 7-7 7")}</button></div>`:null}
        </div>`)}</div>`
:html`<div class="empty">Nothing here.</div>`}
      ${step?html`<div class="po-foot" data-b="pitch-foot">${(()=>{const CB=root.DawnUIChannel&&root.DawnUIChannel.ChannelButton;

return CB?html`<${CB} cls="btn primary po-done" b="pitch-done" label="Done" ms=${1000} armKey="done" onFire=${p.onDone}/>`
:html`<button class="btn primary po-done" data-tap data-b="pitch-done" onClick=${p.onDone}>Done</button>`;})()}</div>`:null}
    </div>
    ${!step&&p.onClose?html`<${PileFoot} onClose=${p.onClose}/>`:null}
  </div>`;
}




function named(v,me){
const sd=v.sides[me],m=new Map();
[sd.hand,sd.gear,sd.board&&sd.board.map(b=> b&&(b.card||b)),sd.grave,sd.banish,sd.soul,sd.arsenal?[sd.arsenal]:[]]
.forEach(z=>(z||[]).forEach(c=>{if(c&&c.uid !=null&&c.name)m.set(String(c.uid),c);}));
(v.chainCards||[]).forEach(e=>{const c=e&&(e.card||e);if(c&&c.uid !=null)m.set(String(c.uid),c);});
return m;
}


function cancelWord(pend){
const pr=pend&&pend.from==="prompt"?pend.prompt:null;
if(!pr)return "Cancel the play";
return pr.tag==="soak"?"Back to the barriers":"Back to the choice";
}

function labelOf(a,nm,pend){
const c=a.uid !=null?nm.get(String(a.uid)):null,n=c?c.name:"";
switch(a.t){
case "play":return "Play " + n;
case "activate":return(c&& /weapon/i.test(c.tt||"")?"Attack with ":"Use ")+(n||(c?c.name:"your hero"));
case "defend":return "Block with " + n;
case "arsenal":return a.uid==null?"No arsenal":"Set " + n + " in arsenal";
case "pass":return "Pass";
case "endTurn":return "End turn";
case "payCancel":return cancelWord(pend);
case "payConfirm":return "Confirm the payment";
case "boost":return a.yes?"Boost it":"Don’t boost";
case "addPay":return a.yes?"Pay the extra cost":"Don’t pay it";


case "charge":return a.uid==null?(pend&&(pend.picked||[]).length?"Done charging":"Don’t charge"):"Charge " + n;
case "fuse":return a.uid==null?"Don’t fuse":"Reveal " + n;
case "bancost":return a.uid==null?"Don’t pay it":"Banish " + n;
case "discost":return "Discard " + n;
case "soulcost":return "Banish " + n;
case "boardcost":case "usurp":return "Destroy " + n;
case "abtarget":return "Aim at " + n;
case "xval":return a.yes===false?"No":"X = " + a.x;
case "split":{const hs=String(pend&&pend.card&&pend.card.name||"").split(" // ");
return a.half==="both"?"Both halves":hs.length===2?"Play " + hs[+a.half]:"Half " +(+a.half + 1);}
default:return(a.t.replace(/([A-Z])/g," $1").toLowerCase().replace(/^./,s=> s.toUpperCase()))+(n?" · " + n:a.uid===null?" · none":"");
}
}


function candidates(kind,v,me){
const nm=named(v,me),uids=[...nm.keys()].map(k=> isNaN(+k)?k:+k);
switch(kind){
case "boost":case "addPay":return[{t:kind,yes:true},{t:kind,yes:false}];
case "xval":return[{t:"xval",yes:false},...Array.from({length:12},(_,x)=>({t:"xval",x}))];
case "split":return[0,1,"both"].map(h=>({t:"split",half:h}));
default:{const t={discost:"discost",soulcost:"soulcost",boardcost:"boardcost",abtarget:"abtarget",usurp:"usurp",
bancost:"bancost",fuse:"fuse",charge:"charge"}[kind];
return t?[...uids.map(uid=>({t,uid})),{t,uid:null}]:[];}
}
}


const ASKS={boost:"Banish the top card of your deck. If it is a Mechanologist card, this goes again.",addPay:"It does more if you pay its extra cost.",charge:"Charge a card from your hand: it goes into your hero’s soul.",
fuse:"Reveal a card from your hand to fuse it. You keep the card.",bancost:"It does more if you banish a card from your graveyard.",discost:"Choose the card you discard to pay for it.",soulcost:"Choose the soul card you banish to pay for it.",
boardcost:"Choose what you destroy to pay for it.",usurp:"Choose the Runechant you destroy.",abtarget:"Choose what it aims at.",xval:"Choose the number for X.",split:"Choose which half you play."};



function sheetOf(v,ctx){
const me=ctx.seat,nm=named(v,me),L=ctx.legal;
const item=(act,label,extra)=>{const why=act.suggest?null:L(act);return{label:label||labelOf(act,nm,v.pending),act,why,on:false,...(extra||{})};};
const coach={label:"Let the coach choose",act:{suggest:true},why:null,coach:true};
const pend=v.pending&&v.pending.seat===me?v.pending:null;
if(pend&&pend.kind !=="pay"){
const items=candidates(pend.kind,v,me).map(a=> item(a)).filter(x=> !x.why);
return{title:"Your call",src:pend.card&&pend.card.name,hint:ASKS[pend.kind]||"",items:ctx.coach===false?items:items.concat([coach])};
}
return null;
}


function stuckSheet(v,ctx){
const nm=named(v,ctx.seat),items=[];
[...ctx.moves,{t:"pass"},{t:"endTurn"},{t:"payCancel"}].forEach(a=>{if(ctx.legal(a)==null)items.push({label:labelOf(a,nm,v.pending),act:a,why:null});});
if(ctx.coach !==false)items.push({label:"Let the coach choose",act:{suggest:true},why:null,coach:true});
return{title:"Your move",src:"",hint:"",items};
}

function Options(p){
const s=p.sheet;
return html`<div class="options" data-b="options">
    <div class="veil" data-b="veil"></div>
    <div class="sheet opts" data-b="sheet" style="bottom:calc(var(--h-hub) + 10px)">
      <div class="grab"></div>
      <h2>${s.title}</h2>
      ${s.src?html`<div class="ty">${s.src}</div>`:null}
      ${s.hint?html`<div class="tx"><p>${s.hint}</p></div>`:null}
      ${p.coach||null}
      <div class="optl">${s.items.map(it=> html`<button class=${"opt" +(it.on?" on":"")+(it.coach?" coach":"")+(it.primary?" go":"")} data-tap
        disabled=${!!it.why} title=${it.why||""} onClick=${()=> p.onAct(it.act)}>${it.label}${it.why?html`<small>${it.why}</small>`:null}</button>`)}</div>
    </div>
  </div>`;
}


function Menu(p){
const A=root.DawnUIAudio,muted=A&&A.muted?A.muted():null;
return html`<div class="options menu" data-b="menu">
    <div class="veil" data-b="veil" data-tap onClick=${p.onClose}></div>
    <div class="sheet opts" data-b="sheet" style="bottom:calc(var(--h-hub) + 10px)">
      <div class="grab"></div>
      <h2>Menu</h2>
      <div class="optl">
        ${A&&A.toggleMute?html`<button class="opt" data-tap onClick=${()=>{A.toggleMute();p.onClose();}}>Sound: ${muted?"off — turn on":"on — turn off"}</button>`:null}
        <button class="opt" data-tap onClick=${p.onNew}>New game</button>
      </div>
    </div>
  </div>`;
}

return{Inspect,Pile,Options,Menu,Glyphs,sheetOf,stuckSheet,labelOf,cancelWord,candidates,named,plain};
});
