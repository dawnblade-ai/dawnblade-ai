












(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUITable=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

const P=root.htmPreact||{};
const html=P.html,useState=P.useState,useEffect=P.useEffect,useRef=P.useRef;
const K=root.DawnUICard||{};
const SH=root.DawnUIPanels||{};
const{Arena,ctrChips,arenaFit,markedCard,held}=root.DawnUIArena||(typeof require==="function"?require("./arena.js"):{});
const CO=root.DawnUICoach||{};
const CHAN=root.DawnUIChannel||{};


const MD=root.DawnUIModel||(typeof require==="function"?require("./model.js"):{});
const{model,pillOf,permsOf,firstName,heroName,cap}=MD;
const PGR=root.DawnUIPager||(typeof require==="function"?require("./pager.js"):{});
const{PAGES,HOME,HOME_I,PAN,restX,pagerX,pagerLand,pagerAxis,makePager}=PGR;



const asksMe=m=> !!(m.pay||m.defending||m.arsStep||m.pitchStep||m.prompted||m.sheet);



const W_HAND=[80,112],W_MAT=[44,61];
const RAIL_WHERE={arsenal:"Your arsenal, face down to them",gear:"Your equipment",ability:"Your equipment's ability",hero:"Your hero's ability",grave:"In your graveyard",banish:"Banished"};
const holdMs=()=> root.DawnUITune?root.DawnUITune.get("read"):1000;






const GHOST_MS=700;
let ghost=null;
function ghostEat(e){
const g=ghost;if(!g||e.detail===0)return;
ghost=null;
if(Date.now()- g.at < GHOST_MS&&Math.abs(e.clientX - g.x)< 24&&Math.abs(e.clientY - g.y)< 24){e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();}
}
if(root.document&&root.document.addEventListener)root.document.addEventListener("click",ghostEat,true);

function press(tap,hold){
const of=e=> e.currentTarget.__press;
const unlit=s=>{if(s&&s.el)s.el.classList.remove("holding");};
const end=e=>{const s=of(e);if(s){clearTimeout(s.t);s.live=false;unlit(s);}};
return{
onPointerDown:e=>{const s={x:e.clientX,y:e.clientY,live:true,held:false,t:null,el:hold?e.currentTarget:null};
if(hold){s.t=setTimeout(()=>{unlit(s);if(s.live){s.held=true;hold();}},holdMs());s.el.classList.add("holding");}
e.currentTarget.__press=s;},
onPointerMove:e=>{const s=of(e);if(s&&s.live&&(Math.abs(e.clientX - s.x)> 8||Math.abs(e.clientY - s.y)> 8)){clearTimeout(s.t);s.live=false;unlit(s);}},
onPointerUp:e=>{const s=of(e);if(!s)return;clearTimeout(s.t);unlit(s);const go=s.live&&!s.held;e.currentTarget.__press=null;if(go&&tap){ghost={at:Date.now(),x:e.clientX,y:e.clientY};tap();}},
onPointerCancel:end,onPointerLeave:end,
onContextMenu:e=> e.preventDefault()
};
}





const fineMouse=()=>{try{return !!(root.matchMedia&&root.matchMedia("(hover: hover) and (pointer: fine)").matches);}catch(e){return false;}};
let zoom=null;
function zoomOff(){if(zoom){clearInterval(zoom.t);if(zoom.el.parentNode)zoom.el.parentNode.removeChild(zoom.el);zoom=null;}}
function zoomOn(src){
zoomOff();
const doc=root.document;
if(!src||!doc||!doc.body)return;
const c=src.cloneNode(true),r=src.getBoundingClientRect();
[c].concat([].slice.call(c.querySelectorAll("[data-uid],[data-b],[data-tap],[tabindex]"))).forEach(e=>{["data-uid","data-b","data-tap","tabindex","role","aria-label"].forEach(a=> e.removeAttribute(a));});
c.setAttribute("aria-hidden","true");
c.className=c.className.replace(/\b(ready|refused|pressed|holding|sel|blk)\b/g,"").trim()+ " hzoom";
doc.body.appendChild(c);
const w=c.offsetWidth,h=c.offsetHeight,vw=doc.documentElement.clientWidth;
c.style.left=Math.max(8,Math.min(vw - w - 8,r.left + r.width / 2 - w / 2))+ "px";
c.style.top=Math.max(8,r.top - h - 14)+ "px";
zoom={el:c,t:setInterval(()=>{if(!src.isConnected)zoomOff();},250)};
}
function deskHand(tap,hold){
const p=press(tap,hold);
if(!fineMouse())return p;
const down=p.onPointerDown,leave=p.onPointerLeave;
return Object.assign(p,{
tabIndex:0,role:"button",
onPointerDown:e=>{zoomOff();down(e);},
onPointerEnter:e=>{if(e.pointerType==="mouse")zoomOn(e.currentTarget);},
onPointerLeave:e=>{zoomOff();leave(e);},
onFocus:e=>{if(e.currentTarget.matches&&e.currentTarget.matches(":focus-visible"))zoomOn(e.currentTarget);},
onBlur:zoomOff,
onKeyDown:e=>{
if(e.key==="Enter"||e.key===" "){e.preventDefault();zoomOff();if(tap)tap();}
else if((e.key==="i"||e.key==="I")&&hold){e.preventDefault();zoomOff();hold();}
}
});
}

function Bout(p){
const[a,b]=p.m.bout,medal=p.m.medal,ta=K.useTick(a.life),tb=K.useTick(b.life),hn=p.m.opp.handN,th=K.useTick(hn);
const side=(s,cls,t)=> html`
    <div class=${"side " + cls +(s.prio?" prio":"")} data-b=${"bout-" + cls}>
      <div class=${"por" +(s.turn?" turn":"")} style=${s.art?"background-image:url(" + s.art + ")" +(cls==="opp"?";background-position:50% 14%":""):""}>${p.onPor?html`<i class="porhit" data-tap role="button" data-b=${"por-" + cls} aria-label=${cls==="you"?"Your board":"Their board"} aria-pressed=${p.page===cls} onClick=${p.onPor(cls)}></i>`:null}${s.marked?html`<span class="mk" data-b=${"mark-" + cls} role="img" aria-label="Marked" title="Marked"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 0v5M8 11v5M0 8h5M11 8h5" stroke="currentColor" stroke-width="1.6"/></svg></span>`:null}</div>
      <div class="col"><div class=${"bar" +(s.low?" low":"")}><i class="ghost" style=${"transform:scaleX(" + s.frac.toFixed(3)+ ")"}></i><i class="fill" style=${"transform:scaleX(" + s.frac.toFixed(3)+ ")"}></i>${s.threat?html`<i class="threat" data-b=${"threat-" + cls} style=${(cls==="opp"?"right:":"left:")+(s.threat.at * 100).toFixed(1)+ "%;width:" +(s.threat.w * 100).toFixed(1)+ "%"}></i>`:null}<i class="flash" style="opacity:0"></i></div><div class="nm">${s.name}</div></div>
      ${cls==="opp"?html`<div class="hcnt" data-b="opp-hn" role="img" aria-label=${"Their hand: " + hn +(hn===1?" card":" cards")} title="Cards in their hand"><b key=${th.k} class=${th.cls.trim()}>${hn}</b></div>`:null}
      <div class=${"life" +(s.low?" low":"")} data-b="life"><span key=${t.k} class=${"lnum" + t.cls}>${s.life}</span><div class="pop" data-b="pop" style="opacity:0"></div>${p.m.clk?html`<${root.DawnUIRope.Face} k=${p.m.clk} foe=${cls==="opp"}/>`:null}</div>
    </div>`;
return html`<header class="bout" data-b="bout" data-tap role="button" aria-label="Open the life pad" onClick=${p.onPad}>
    ${side(a,"you",ta)}
    <div class="medal" data-b="medal" style=${medal.mine?"":"transform:rotateY(180deg)"}>
      <div class="mface you"><em></em><b>${medal.n}</b><span>TURN</span></div>
      <div class="mface opp"><em></em><b>${medal.n}</b><span>TURN</span></div></div>
    ${side(b,"opp",tb)}
  </header>`;
}


function Marks(p){
const h=p.h,t=K.useTick(h.coins),cs=h.ctrs||[],e=K.useTick(cs.reduce((a,q)=> a + q.n,0));
return html`${h.ap||h.coins||cs.length?html`<div class="mk">
    ${h.ap?html`<div class="ap" data-b=${p.b} role="img" aria-label=${h.ap +(h.ap > 1?" action points":" action point")}>${Array.from({length:h.ap},()=> html`<svg class="ico"><use href="#i-ap"/></svg>`)}</div>`:null}
    ${h.coins?html`<div key=${"c" + t.k} class=${"coins" + t.cls} data-b=${p.cb} role="img" aria-label=${h.coins +(h.coins > 1?" resources":" resource")}>${Array.from({length:h.coins},()=> html`<span class="coin">1</span>`)}</div>`:null}
    ${cs.length?html`<div key=${"e" + e.k} class=${"hctrs" + e.cls} data-b=${p.eb}>${cs.map(q=> html`<span key=${q.k} class="hctr" role="img" aria-label=${q.n + " " + q.k +(q.n > 1?" counters":" counter")} title=${q.n + " " + q.k +(q.n > 1?" counters":" counter")}><b>${q.n}</b>${q.k}</span>`)}</div>`:null}
  </div>`:null}
`;
}


const coachCard=m=> html`<${CO.Call} call=${m.coach} at=${m.coachAt} log=${m.coachLog} pips=${(m.you.ap||0)+(m.you.coins||0)+ 3 *(m.you.ctrs||[]).length}/>`;
function Stage(p){
const m=p.m,F=K.Face,LA=root.DawnUILastAct;
return html`<section class="centre" data-b="stage">
    <div class="atk anchor" data-anchor="chain" aria-hidden="true"><div class="cd chain" style="transform:none"></div></div>
    <div class="wall anchor long" data-anchor="wall" aria-hidden="true"><div class="cd block" style="transform:none"></div></div>
    ${m.stage.ask?html`<div class="ask" data-b="ask">${m.stage.ask}</div>`:html`<div class=${"pill" +(m.stage.hot?" hot":"")} data-b="pill">${/ step$/.test(m.stage.pill)?html`${m.stage.pill.slice(0,-5)}<span class="stp">\u00a0step</span>`:m.stage.pill}</div>`}
    ${m.links.length?html`<div class="links" data-b="links">${m.links.map((c,i)=> html`<${F} key=${c.uid||i} card=${c} cls="link" place="none" b=${"link-" + i} style=${i?"margin-left:-22px":undefined} on=${p.on.inspect(c,"An earlier link on the chain")}/>`)}</div>`:null}
    ${m.rail?html`<div class="stackrail" data-b="stack"><span class="lab">Stack</span><${F} card=${m.rail.card} cls="block" place="none" tap b="stack-card" on=${p.on.inspect(m.rail.card,"On the stack · played by " + m.rail.who)}/><div class="who">${m.rail.who}<br/>${m.rail.kind}</div></div>`:null}
    ${m.crail?html`<div class=${"crail" +(m.stage.ask?" l":"")+(m.crail.brk?" brk":"")+(m.chain&&m.chain.ga&&m.crail.items.length >=4?" ga":"")} data-b="crail" role="img" aria-label=${m.crail.brk||("Chain of " + m.crail.items.length +(m.crail.note?", " + m.crail.note:""))}><span class="row"><span class="tit">Chain</span>${m.crail.more?html`<span class="cnt">×${m.crail.items.length}</span>`:null}${m.crail.items.slice(-10).map((x,i)=> html`${i?html`<i class="ln"></i>`:null}<i key=${x.n} class=${"lk" +(x.mine?"":" opp")+(x.isNew?" new":"")} data-b=${"crail-" + x.n} title=${x.name}>${x.n}</i>`)}</span>${m.crail.note?html`<span class="nx">${m.crail.note}</span>`:null}</div>`:null}
    ${m.crail&&m.crail.brk?html`<div class="cbrk" data-b="crail-brk">${m.crail.brk}</div>`:null}
    ${m.cue?html`<div class=${"pband" +(m.cue.up?" up":"")+(m.cue.brk?" brk":"")} data-b="pband" key=${"cue" +(m.cue.brk?"x":m.cue.up?"o":"y")} role="status">${m.cue.brk?null:html`<svg class="ch" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8l7 7 7-7"/></svg>`}<b>${m.cue.word}</b>${m.clk?html`<${root.DawnUIRope.Count} k=${m.clk}/>`:null}</div>`:m.clk?html`<${root.DawnUIRope.Count} k=${m.clk} bare/>`:null}
    ${m.last&&LA&&!m.chain&&!m.staged&&!m.rail&&!m.over?html`<${LA.Plate} act=${m.last} me=${m.seat} on=${p.on.last}/>`:null}
    ${m.coachAt==="centre"?coachCard(m):null}
    ${m.staged?html`<div class="atk" data-b="staged"><${F} card=${m.staged.card} cls="chain staged" place="chain" tap b="staged-card" on=${p.on.inspect(m.staged.card,"Being played")}><span class="costring">${m.staged.need}</span><//></div>`:null}
    ${m.chain?html`<div class=${"atk" +(m.chain.mine?" mine":"")+(m.chain.lone?" lone":"")} data-b="attack"><${F} card=${m.chain.card} pow=${m.chain.pow} cls="chain" place="chain" tap b="attack-card" on=${p.on.inspect(m.chain.card,m.where)}/>${m.chain.ga?html`<span class="gatag" data-b="goagain">Go again</span>`:null}${m.chain.onHit?html`<button class="onhit" data-tap data-b="onhit" aria-label="What happens if this hits" onClick=${p.on.onHit}><span>On hit${m.chain.onHit.n > 1?" ×" + m.chain.onHit.n:""}</span></button>`:null}</div>`:null}
    ${m.wall.length?html`<div class=${"wall" +(m.wall.length > 2?" long":"")} data-b="wall" style=${"--wn:" + m.wall.length}>${m.wall.map((c,i)=> html`<${F} key=${c.uid} card=${c} cls=${"block blk" +(m.wallAct&&m.wallAct[c.uid]?" " + m.wallAct[c.uid]:"")} place="block" tap b=${i?"blocker-" + i:"blocker"} on=${p.on.wall(c)}>${c.def !=null?html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${c.def}</span>`:null}<//>`)}</div>`:null}
    ${m.hit&&m.hit.kind==="cost"?html`<div class="hit" data-b="hit"><div class="lab">Cost</div>
      <div class="cost-coins">${Array.from({length:m.hit.need},(_,i)=> i < m.hit.have?html`<span class="coin">1</span>`:html`<span class="coin off"></span>`)}</div>
      <div class=${"paid" +(m.hit.have < m.hit.need?" short":"")}>Paid ${Math.min(m.hit.have,m.hit.need)}/${m.hit.need}</div>
      ${m.hit.tip?html`<div class="tip" data-b="pay-tip">Tap a hand card to pitch it. It pays its top-left number.</div>`:null}</div>`:null}
    ${m.hit&&m.hit.kind==="hit"?html`<div class="hit" data-b="hit"><div class="lab" style=${m.hit.n===0?"visibility:hidden":undefined}>${m.hit.dealt?"Dealt":"Hit for"}</div>${m.hit.n===0?html`<div class="n zero nohit">No hit</div>`:html`<div class="n">${m.hit.n}</div>`}
      ${m.hit.eq?html`<div class="eq" data-b="eq"><span class="p">${m.hit.eq.p}</span>−<span class="d">${m.hit.eq.d}</span></div>`:null}</div>`:null}
  </section>`;
}

function Table(p){
const m=p.m,F=K.Face,B=K.Back,on=p.on,primary=m.primary,pay=m.pay;

const xr=i=> i >=m.hand.length&&(m.xtra||[]).length?10:0;
const handX=i=> "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) + var(--cw-hand) / 2 - " +(m.sl - xr(i))+ "px)";
const at=m.ref&&m.ref.at&&m.ref.at.k==="hand"?m.ref.at.i:null;
const railAll=m.hand.concat(m.xtra||[]);
const selI=m.selUid !=null?railAll.findIndex(x=> x.card.uid===m.selUid):-1;
const left=i=> "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) - " +(m.sl - xr(i))+ "px)";
const plate=(i,inner,l)=> html`<div class=${"peek" +(l?" l":"")} data-b="peek" style=${"left:" +(l?left(i):"min(calc(100% - 66px), max(66px, " + handX(i)+ "))")+ ";bottom:" +(m.targets||m.routes?"calc(var(--h-hub) + var(--h-hand) + 84px)":"calc(var(--h-hub) + var(--ch-hand) + 26px)")}>${inner}</div>`;



const ord=(i,keep,l)=> i < m.hand.length&&m.hand.length > 1?html`<span class=${"ord" +(l?" l":"")}>
      <button class="ordb" data-tap data-b="ord-left" aria-label="Move it left" disabled=${i===0} onClick=${()=> on.order(i,-1,keep)}><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4.5L7.5 12L15 19.5"/></svg></button><button class="ordb" data-tap data-b="ord-right" aria-label="Move it right" disabled=${i===m.hand.length - 1} onClick=${()=> on.order(i,1,keep)}><svg class="chv" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5L16.5 12L9 19.5"/></svg></button></span>`:null;

const tg=m.targets,tgOn=tg&&tg.find(t=> t.on),rt=m.routes;

const rtRows=rt?html`<div class="cap" data-b="route-cap">${rt[0].cap}</div>
      <div class="row" data-b="routes">${rt.map((t,i)=> html`<button key=${t.spec} class=${"tgt" +(t.on?" on":"")} data-tap data-b=${"route-" + i} role="radio" aria-checked=${t.on?"true":"false"} onClick=${()=> on.route(t.spec)}>
        <b>${t.name}</b><small>${t.note}</small></button>`)}</div>`:null;
const chooser=(tg||rt)&&m.page===HOME?html`<div class="tgts" data-b=${tg?"targets":"route-box"} role="radiogroup" aria-label=${tg?"Attack target":"Play or ability"}>
      ${rtRows}${tg?html`<div class="cap" data-b="target-cap">${tg[0]&&tg[0].arc?"Target":"Attack target"}${tgOn&&!tgOn.open&&!tgOn.arc?html`<span class="hint" data-b="target-hint"> · can’t be blocked</span>`:null}</div>
      <div class="row">${tg.map((t,i)=> html`<button key=${t.spec} class=${"tgt" +(t.on?" on":"")+(t.ok?"":" dis")} data-tap data-b=${"target-" + i} role="radio" aria-checked=${t.on?"true":"false"} disabled=${!t.ok} onClick=${()=> on.tgt(t.spec)}>
        <b>${t.name}</b><small>${t.kind==="hero"?"Hero":t.kind==="ally"?"Ally" +(t.life !=null?" · " + t.life + " life":""):"Permanent"}</small></button>`)}</div>`:null}
    </div>`:null;

const MV=root.DawnUIMat;
const matPage=who=> MV&&MV.Mat&&m.mats&&m.mats[who]?html`<${MV.Mat} m=${m.mats[who]} on=${on.mat} page=${m.page}/>`
:html`<section class=${"mat-page " + who} data-b=${"mat-" + who}><div class="mat-ph">${who==="you"?"Your board":"Their board"}</div></section>`;
const slot=(id,inner)=> html`<section class=${"pg pg-" + id} data-b=${"page-" + id} key=${id}>${inner}</section>`;


const duel=html`<div class="duel" aria-hidden="true" data-b="duel">${[1,0].map(i=>{const s=m.bout[i];return s.art?html`<i key=${i} class=${"d " +(i?"o":"y")+(s.turn?" turn":"")} data-b=${"duel-" +(i?"opp":"you")} style=${"background-image:url(" + s.art + ")"}></i>`:null;})}</div>`;
const tablePage=html`<main class="world" data-b="world">${duel}
      <section class=${"half opp" +(m.lit===1 - m.seat?" lit":"")} data-b="opp-half">${m.clk&&m.clk.two?html`<${root.DawnUIRope.Cord} k=${m.clk} foe/><${root.DawnUIPair.Foe} k=${m.clk}/>`:null}
        <div class="mkrow"><${Marks} h=${m.opp} b="opp-ap" cb="opp-coins" eb="opp-hctrs" on=${on}/><div class="hf" data-b="their-hand">${Array.from({length:m.opp.handN},()=> html`<${B} cls="hb"/>`)}</div></div>
        <${Arena} h=${m.opp} who="opp" on=${on} held=${on.held} fit=${on.fit}/>
      </section>
      <${Stage} m=${m} on=${on}/>
      <section class=${"half you" +(m.lit===m.seat?" lit":"")} data-b="you-half">${m.clk?html`<${root.DawnUIRope.Cord} k=${m.clk}/>`:null}
        <${Arena} h=${m.you} who="you" on=${on} point=${m.point} held=${on.held} fit=${on.fit}/>
        <div class="mkrow"><${Marks} h=${m.you} b="ap" cb="coins" eb="you-hctrs" on=${on}/></div>
        ${m.coachAt==="hand"||m.coachAt==="line"?coachCard(m):null}
      </section>
      <section class="tray" data-b="tray"><div class="handrow" data-b="handrow" onScroll=${on.scroll}>
        ${m.hand.map((x,i)=> html`<${F} key=${x.card.uid} card=${x.card} cls=${"hand " + x.state +(at===i?" refused":"")+(m.point===String(x.card.uid)?" coachpt":"")} place="hand" fresh=${m.fresh.has(x.card.uid)} tap b=${"hand-" + i} w=${W_HAND[0]} h=${W_HAND[1]} live=${x.live} on=${on.hand(x.card,i)}>
          ${x.state==="blk"&&x.def !=null?html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>`:null}
          ${x.state==="pitched"?html`<span class="badge pt">Pitched</span>`:null}<//>`)}
        ${(m.xtra||[]).map((x,k)=>{const i=m.hand.length + k;return html`<${F} key=${x.key} card=${x.card} cls=${"hand xr " + x.state +(k===0?" first":"")+(at===i?" refused":"")+(m.point===String(x.card.uid)?" coachpt":"")} place="hand" tag=${x.tag} fresh=${m.fresh.has(x.key)} tap b=${"rail-" + k} w=${W_HAND[0]} h=${W_HAND[1]} def=${x.def} live=${x.live} on=${on.rail(x,i)}>
          ${x.state==="blk"&&x.def !=null?html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>`:null}${ctrChips(x.ctrs,"rail-ctrs-" + k)}<//>`;})}
      </div></section>
    </main>
    <footer class="hub" data-b="hub">
      ${m.insp||m.menu?html`<span style="width:44px;flex:none"></span>`:html`<button class="btn sec sq" data-tap data-b="hub-left" aria-label=${pay?(m.payCancel||"Cancel the play"):"Menu"} onClick=${pay?on.cancel:on.menu}><svg class="ico"><use href=${pay?"#i-x":"#i-menu"}/></svg></button>`}
      ${CHAN.ChannelButton?html`<${CHAN.ChannelButton} cls=${"btn primary" + primary.cls +(primary.prio?" prio":"")+(primary.disabled?" dis":"")} b="primary" label=${primary.label} sub=${primary.sub} disabled=${primary.disabled}
          ms=${primary.hold||0} armKey=${primary.label + "|" +(primary.hold||0)} onFire=${on.primary}/>`
:html`<button class=${"btn primary" + primary.cls +(primary.prio?" prio":"")+(primary.disabled?" dis":"")} data-tap data-b="primary" disabled=${primary.disabled} onClick=${on.primary}>${primary.label}${primary.sub?html`<small class="chsub">${primary.sub}</small>`:null}</button>`}
      ${m.insp||m.menu?html`<span style="width:44px;flex:none"></span>`:html`<button class="btn sec sq" data-tap data-b="hub-right" aria-label="Open the life pad" title="Life pad" onClick=${on.pad}><svg class="ico"><use href="#i-pad"/></svg></button>`}
    </footer>`;
const pages={you:slot("you",matPage("you")),table:slot("table",tablePage),opp:slot("opp",matPage("opp"))};
return html`<div class="stage" data-state=${m.insp?"t10":m.pay?"t3":"t1"} data-page=${m.page}>
    <${Bout} m=${m} onPad=${on.pad} onPor=${on.por} page=${m.page}/>
    <div class="pager" data-b="pager" ref=${on.pgRef}><div class="track" data-b="track">${PAGES.map(id=> pages[id])}</div></div>
    ${chooser}
    ${selI >=0&&!m.ref?plate(selI,html`${ord(selI,false,m.plateL)}<span class=${"name" +(m.plateL?" l":"")}>${railAll[selI].card.name}</span>`,m.plateL):null}
    ${m.ref?(at !=null?plate(at,html`${ord(at,true,false)}<span class="reason">${m.ref.text}</span>`)
:html`<div class="peek" data-b="peek" style="left:50%;bottom:calc(var(--h-hub) + 12px)"><span class="reason">${m.ref.text}</span></div>`):null}
    ${m.note&&!m.ref?html`<div class="qpnote" data-b="quickpay-note" role="status">${m.note}</div>`:null}
    ${m.pile&&SH.Pile?(m.pile.pitch
?html`<${SH.Pile} pitch=${true} title=${m.pile.title} cards=${m.pitchZone} order=${m.pitchCan?on.pitchMove:null} onDone=${m.pile.step?on.pitchDone:null} onInspect=${on.pileInspect} onClose=${m.pile.step?null:on.closePile}/>`
:html`<${SH.Pile} title=${m.pile.title} cards=${m.pile.cards} note=${m.pile.note} mark=${m.pile.mark} onInspect=${on.pileInspect} onClose=${on.closePile}/>`):null}
    ${m.insp?html`<${SH.Inspect} card=${m.insp.card} where=${m.insp.where} onClose=${on.close}/>`:null}
    ${m.menu?html`<${SH.Menu} onClose=${on.close} onNew=${on.newGame}/>`:null}
    ${on.anc&&root.DawnUIAnnounce?html`<${root.DawnUIAnnounce.Announcer} ...${on.anc}/>`:null}
    ${on.prompt&&root.DawnUISheets?html`<${root.DawnUISheets.Sheet} key=${on.prompt.key} prompt=${on.prompt.p} view=${on.prompt.view} onAnswer=${on.answer} director=${on.anc&&on.anc.director} coach=${m.coachAt==="sheet"?coachCard(m):null}/>`:null}
    ${m.sheet?html`<${SH.Options} sheet=${m.sheet} onAct=${on.act} coach=${m.coachAt==="sheet"?coachCard(m):null}/>`:null}
    ${m.clk&&(on.prompt||m.sheet||m.insp||m.pile||m.page !==HOME)?html`<${root.DawnUIRope.Top} k=${m.clk}/>`:null}
    ${m.clk&&m.clk.two?html`<${root.DawnUIPair.Bench} k=${m.clk}/>`:null}
  </div>`;
}


function Live(p){
const s=p.session,J=root.DawnJudge,me=s.seat;
const st=useState(s.state()),state=st[0],setState=st[1];
const us=useState({sel:null,insp:null,ref:null,sl:0,pile:null}),ui=us[0],setUi=us[1];
const pgs=useState(HOME),pgNow=pgs[0],setPg=pgs[1];
useEffect(()=> s.subscribe(setState),[s]);



const bump=(st2=>()=> st2[1](n=> n + 1))(useState(0));
const ref=useRef(null);
if(!ref.current){
const r=ref.current={sl:0,memo:null,medalKey:null,medalTimer:null,restMedal:null,holds:[[],[]],rects:new Map(),held:held(me),last:{act:null,atk:null},lit:{on:new Set()},api:{current:null},buffer:[],hear:null,dir:null,layout:null,sub:null};


const tipKey="dawn.tip.pay",tipN=()=>{try{return +root.localStorage.getItem(tipKey)||0;}catch(e){return 0;}};
r.tipOn=tipN()< 3;
r.tipSeen=()=>{if(r.tipCounted)return;r.tipCounted=true;try{root.localStorage.setItem(tipKey,String(tipN()+ 1));}catch(e){}};
r.dir=p.director||(root.DawnUIApp&&root.DawnUIApp.director&&root.DawnUIApp.director())||null;
if(!r.dir&&root.DawnUIDirector){r.dir=root.DawnUIDirector.create({root:root.document});r.own=true;}
if(root.DawnUIAudio&&root.DawnUIAudio.init)root.DawnUIAudio.init();
if(root.DawnUILayout)r.layout=root.DawnUILayout.create(()=> root.document.querySelector(".stage"),me,r.rects);

r.live={ui:null,paused:false};
r.pager=makePager({root,onPage:(id,how)=>{setPg(id);if(p.onPage)p.onPage(id,how);},
off:()=> !!(r.live.paused||r.live.ui&&(r.live.ui.insp||r.live.ui.menu||r.live.ui.pile)||r.live.sheeted)});

if(p.pager){p.pager.go=(id,how)=> r.pager.go(id,how||"pop");p.pager.g=r.pager.g;}

if(r.layout)r.layout.offscreen=()=> r.pager.g.page !==HOME&&!r.pager.g.moving;
const names=s.names.map(heroName);

r.restMedal=()=>{const md=root.document.querySelector('[data-b="medal"]');if(!md||md.getAnimations().length)return;
md.style.transform=r.medalMine?"":"rotateY(180deg)";md.setAttribute("data-rest",r.medalMine?"you":"opp");};
r.hear=step=>{
const AV=root.DawnUIAnnounce;if(!AV||!r.api.current)return;
const ds=AV.beatsFor(step,me,{names});
if(r.held.hear(ds))bump();
if(ds.length&&r.rest)r.rest.heard();
ds.forEach(d=>{if(d.kind==="hit"||d.kind==="ko"||d.kind==="lifegain")r.holds[d.side].push({from:d.from,d});});
ds.forEach(d=>{if(r.layout)r.layout.extras=(d.extras||[]).length;r.api.current.play([d]);});
if(r.layout)r.layout.extras=0;
};

r.sub=s.onStep(step=>{if(r.api.current)r.hear(step);else r.buffer.push(step);});

if(CO.restOf&&r.dir&&r.dir.idle)r.rest=CO.restOf({idle:r.dir.idle,depth:r.dir.depth,onChange:()=> bump()});

if(s.holdWhile)s.holdWhile(()=> !!(r.dir&&r.dir.depth&&r.dir.depth()> 0));
}
const RT=ref.current;
useEffect(()=>{RT.restMedal();const b=RT.buffer.splice(0);b.forEach(RT.hear);return()=>{if(RT.sub)RT.sub();RT.sub=null;if(RT.rest)RT.rest.dispose();if(s.holdWhile)s.holdWhile(null);if(RT.pager)RT.pager.dispose();if(p.pager)p.pager.go=null;if(RT.own&&RT.dir&&RT.dir.dispose)RT.dir.dispose();};},[s]);


const handSig=state.sides[me].hand.map(c=> c.uid).join(",");
useEffect(()=>{const st0=root.document.querySelector(".stage");if(st0&&root.DawnUILayout)root.DawnUILayout.remember(st0,RT.rects);},[handSig]);


const pointKey=p.point !=null?String(p.point)+ "|" + handSig:"";
useEffect(()=>{if(!pointKey)return;const t=setTimeout(()=>{const el=root.document.querySelector(".cd.coachpt");if(el&&el.scrollIntoView)el.scrollIntoView({inline:"center",block:"nearest",behavior:"smooth"});},120);return()=> clearTimeout(t);},[pointKey]);
useEffect(()=>{if(!ui.ref)return;const t=setTimeout(()=> setUi(u=> u.ref===ui.ref?{...u,ref:null}:u),2400);return()=> clearTimeout(t);},[ui.ref]);
useEffect(()=>{if(!ui.note)return;const t=setTimeout(()=> setUi(u=> u.note===ui.note?{...u,note:null}:u),6000);return()=> clearTimeout(t);},[ui.note]);

useEffect(()=> s.timer?s.timer.onSay(x=> setUi(u=>({...u,note:x.text,...(x.kind==="default"?{sel:null,ref:null}:{})}))):undefined,[s]);


const sayQuickPay=()=>{const F=root.DawnUIFlow;if(!F||!F.store||F.store(F.K_PAY_SAID)==="1"||root.document.querySelector('[data-b="tip"]'))return;
F.store(F.K_PAY_SAID,"1");setUi(u=>({...u,note:"Quick pay played it for you. Turn it off in the Menu."}));};

useEffect(()=>{const el=root.document.querySelector('[data-b="you-arena"]');if(!el)return;
const read=()=>{const f=arenaFit(el);if(f !==null&&f !==RT.fit){RT.fit=f;bump();}};
read();
if(!root.ResizeObserver)return;
const ro=new root.ResizeObserver(read);ro.observe(el);return()=> ro.disconnect();},[s]);
const game=root.DawnGame;
const L=a=> J.legal(state,a,me);



const targetsFor=(a,card)=>{
const T=J.targets(state,1 - me,null);
if(T.length < 2)return null;
const sd=state.sides[me],uid=a.uid;
const swing=a.t==="activate"&&a.from !=="hand"&&a.from !=="hero"&&!/^(gp|hpow)/.test(String(uid))
&&((sd.gear||[]).some(g=> g&&g.uid===uid&&(/weapon/i.test(g.tt||"")||(g.ty||[]).indexOf("Weapon")>=0))||!!J.boardAttackOf(state,me,uid));

const arc=!swing&&a.t==="play"&&!!root.DawnParser.arcAnyTarget&&root.DawnParser.arcAnyTarget(card);
if(!swing&&!arc&&!(a.t==="play"&&root.DawnParser.isAttack(card)))return null;
const T2=arc?T.filter(t=> t._target.kind==="hero"||t._target.kind==="ally"):T;
if(T2.length < 2)return null;
return T2.map(t=>{const kind=t._target.kind;
return{spec:J.targetSpec(t),kind,name:kind==="hero"?heroName(s.names[1 - me]):firstName(t.name),life:t._life !=null?t._life:null,open:kind==="hero",...(arc?{arc:true}:{})};});
};

const faceNamed=(n,i)=>{const h=s.heroCard?s.heroCard(i):null;if(h&&h.name===n)return h;const a=J.agentsNow?J.agentsNow(state,i):null;return(a&&a.agents.find(c=> c.name===n))||null;};
const heroNow=i=>{const f=MD.formOf(state,i);return(f&&faceNamed(f.n,i))||(s.heroCard?s.heroCard(i):null);};
const ctx={
seat:me,holder:J.waitingOn(state),legal:L,ui,tip:RT.tipOn,fit:RT.fit,

quickPay:(()=>{const F=root.DawnUIFlow;try{return !(F&&F.store(F.K_PAY)==="0");}catch(e){return true;}})(),
defending:root.DawnPriority.canDeclareDefenders(state,me),
excess:uid=> MD.excessNow(state,me,uid),
game:{slotOf:game.slotOf,gearDef:game.gearDef},paySum:J.paySum,art:[0,1].map(i=>{const c=MD.formOf(state,i)&&heroNow(i);return(c&&c.img)||s.heroArt(i);}),




link:vw=> vw.pend&&vw.pend.total !=null?J.linkNow(vw):null,
onHit:vw=> J.hitNow?J.hitNow(vw):null,
goesAgain:vw=> !!(J.linkGoesAgain&&vw.pend&&J.linkGoesAgain(vw)),
hitOf:vw=>{const l=vw.pend&&vw.pend.total !=null?J.linkNow(vw):null;return l?l.power:null;},
wallOf:(sd,vw)=>{const l=vw&&vw.pend?J.linkNow(vw):null;return l?l.wall:root.DawnSparring.wallNow(sd);},
defOf:uid=> J.defValueNow(state,me,uid),
markCard:markedCard(),
live:(uid,from)=> J.handNow(state,me,uid,from),
name:i=> i===me?"You":heroName(s.names[i]),

board:uid=> J.boardAttackOf(state,me,uid)?{attack:true,ability:!!J.boardAbilityOf(state,me,"bp" + uid)}
:J.boardAbilityOf(state,me,uid)?{attack:false}:null,
moves:()=> J.moves(state,me),
targets:targetsFor,
heroPow:(()=>{try{

[0,1].forEach(i=>{const hp=J.bOf(state,i).HPOW,hc=hp?heroNow(i):null;
if(hp&&hc&&K.setAbilityArt)K.setAbilityArt(hp.name,hc.img||hc.dbImg);});
const hp=J.bOf(state,me).HPOW;if(!hp)return null;const hc=heroNow(me);
return{...hp,uid:"hpow",img:hp.img||(hc&&hc.img)||null,dbImg:hp.dbImg||(hc&&hc.dbImg)||null};}catch(e){return null;}})()
};


const key=[state,ui.sel,ui.insp,ui.ref,ui.menu,RT.sl,root.DawnUIMat,ui.tgt,ui.order,ui.route,RT.fit];
if(!RT.memo||RT.memo.key.some((x,i)=> x !==key[i])){
const v0=root.DawnView.view(state,me),m0=model(v0,{...ctx,ui:{...ui,sl:RT.sl}});

const coach=!s.networked;
const asked=SH.sheetOf(v0,{seat:me,legal:L,coach});

if(root.DawnUIMat&&root.DawnUIMat.model){
const mctx=who=>({viewer:me,markCard:ctx.markCard,game:{slotOf:game.slotOf,gearDef:game.gearDef},pow:uid=>{const e=J.effPowerNow(state,who,uid,"weapon");return e?e.power:null;},hero:s.heroCard?s.heroCard(who):null,art:ctx.art[who],home:!MD.formOf(state,who),name:ctx.name(who),
brood:(()=>{try{return J.agentsNow?J.agentsNow(state,who):null;}catch(e){return null;}})()});
try{m0.mats={you:root.DawnUIMat.model(v0,me,mctx(me)),opp:root.DawnUIMat.model(v0,1 - me,mctx(1 - me))};}catch(e){m0.mats=null;}
}
m0.sheet=asked||(m0.primary.stuck?SH.stuckSheet(v0,{seat:me,legal:L,coach,moves:J.moves(state,me)}):null);
if(m0.sheet)m0.primary={...m0.primary,disabled:true};
RT.memo={key,v:v0,m:m0};
}
const v=RT.memo.v;

const m={...RT.memo.m,bout:RT.memo.m.bout.map(b=> b),page:pgNow,pile:ui.pile,note:ui.note,last:RT.last.act,clk:s.timer||null};


if(m.pitchStep){const z=v.sides[me].pitch||[],by=new Map(z.map(c=>[String(c.uid),c]));
const ok=ui.porder&&ui.porder.length===z.length&&ui.porder.every(u=> by.has(String(u)));
m.pile={title:"Your pitch",pitch:true,step:true};m.pitchZone=ok?ui.porder.map(u=> by.get(String(u))):z;m.pitchCan=z.length > 1;}
else if(ui.pile&&ui.pile.pitch){m.pitchZone=v.sides[me].pitch||[];m.pitchCan=false;}
RT.medalMine=m.medal.mine;
{const mk=m.medal.n + "/" + m.medal.mine;
if(RT.medalKey !==mk){const first=RT.medalKey==null;RT.medalKey=mk;clearTimeout(RT.medalTimer);
if(!first){const md=root.document.querySelector('[data-b="medal"]');if(md)md.removeAttribute("data-rest");RT.medalTimer=setTimeout(RT.restMedal,1600);}}}
[0,1].forEach(si=>{const h=RT.holds[si][0];if(h){const idx=si===me?0:1,max=v.sides[si].maxHp,frac=Math.max(0,Math.min(1,h.from));m.bout[idx]={...m.bout[idx],frac,life:Math.round(frac * max),low:frac <=0.25};}});


if(!m.pay&&!m.arsStep)K.freshLit(RT.lit,m.medal.n + "/" + m.medal.mine,m.hand.concat(m.xtra||[]).filter(x=> x.state==="ready").map(x=> x.key||x.card.uid));
m.fresh=RT.lit.on;

const refuse=(text,at)=> setUi(u=>({...u,ref:{text,at:at||{k:"stage"}},sel:null}));
const submit=(a,at)=>{if(RT.dir&&RT.dir.skip)RT.dir.skip();const why=a.suggest?(()=>{const x=s.suggest();return x?s.submit(x):"nothing to suggest";})():s.submit(a);
if(why)refuse(why,at);else{if(a.t==="payConfirm")RT.tipSeen();setUi(u=>({...u,sel:null,ref:null}));}return !why;};

const autoKey=m.payAuto&&v.pending?"pay:" + v.pending.card.uid + ":" +(v.sides[me].paySel||[]).join(","):null;
useEffect(()=>{if(!autoKey)return;const t=setTimeout(()=>{if(RT.memo.m&&RT.memo.m.payAuto&&submit({t:"payConfirm"}))sayQuickPay();},450);return()=> clearTimeout(t);},[autoKey]);
const open=(card,where)=> setUi(u=>({...u,insp:{card,where},sel:null,ref:null}));
if(p.pager)p.pager.inspect=open;


const withTarget=(a,card)=>{
if(a.target !=null)return a;
const T=targetsFor(a,card);
return T?{...a,target:T[0].spec}:a;
};

const on={

scroll:e=>{const x=e.currentTarget.scrollLeft;if(Math.abs(RT.sl - x)< 1)return;RT.sl=x;if(m.selUid !=null||ui.ref)bump();},
hand:(card,i)=> deskHand(()=>{
if(m.pay)return submit({t:"paySel",uid:card.uid},{k:"hand",i});
if(m.arsStep){const a={t:"arsenal",uid:card.uid};const why=L(a);
return why?refuse(why,{k:"hand",i}):setUi(u=>({...u,sel:u.sel&&u.sel.uid===card.uid?null:{uid:card.uid,from:"hand"},ref:null}));}
if(m.defending)return submit({t:"defend",uid:card.uid},{k:"hand",i});
if(m.selUid===card.uid)return setUi(u=>({...u,sel:null,ref:null}));
const p0={t:"play",uid:card.uid,from:"hand"},h0={t:"activate",from:"hand",uid:card.uid};
const a=L(withTarget(p0,card))==null||L(h0)!=null?withTarget(p0,card):h0,why=L(a);
if(why)return refuse(why,{k:"hand",i});
setUi(u=>({...u,sel:{uid:card.uid,from:"hand"},ref:null}));
},()=> open(card,m.defending?"In your hand":"In your hand")),


rail:(x,i)=> deskHand(()=>{
if(m.defending)return x.a.t==="defend"?submit(x.a,{k:"hand",i}):refuse(L(x.a)||"Not now",{k:"hand",i});
if(m.selUid===x.card.uid)return setUi(u=>({...u,sel:null,ref:null}));
const why=L(withTarget(x.a,x.card));
if(why)return refuse(why,{k:"hand",i});
setUi(u=>({...u,sel:{uid:x.card.uid,from:x.from},ref:null}));
},()=> open(x.card,x.from==="arsenal"&&x.card&&x.card._faceUp?"Your arsenal, face up":RAIL_WHERE[x.from]||"Yours")),
inspect:(card,where)=> press(()=> open(card,where),null),

last:card=> card&&card.name?press(()=> open(card,"The last play"),()=> open(card,"The last play")):null,


onHit:e=>{if(e&&e.stopPropagation)e.stopPropagation();const oh=m.chain&&m.chain.onHit;if(!oh)return;
if(oh.cards.length&&SH.Pile)setUi(u=>({...u,pile:{title:"If it hits",cards:oh.cards},sel:null,ref:null}));
else setUi(u=>({...u,ref:{text:oh.text||"A granted ability pays out if this hits",at:{k:"stage"}},sel:null}));},

wall:card=> press(()=>{


if(m.defending&&m.mineWall&&m.mineWall[card.uid])return submit({t:"defend",uid:card.uid},{k:"stage"});
const st=m.wallAct&&m.wallAct[card.uid];
if(!st)return open(card,"Blocking");
setUi(u=>({...u,sel:st==="sel"?null:{uid:card.uid,from:"hand"},ref:null}));
},()=> open(card,"Blocking")),

perm:(who,x)=> press(()=>{
if(who==="you"&&x.a&&x.ready){if(m.selUid===x.uid)return setUi(u=>({...u,sel:null,ref:null}));return setUi(u=>({...u,sel:{uid:x.uid,from:"board"},ref:null}));}
open(x.card,who==="you"?"Your arena":"Their arena");
},()=> open(x.card,who==="you"?"Your arena":"Their arena")),

mark:(who,c)=>{const go=()=> open(c,MD.markLine(who==="you"));return press(go,go);},

close:()=> setUi(u=> u.insp?{...u,insp:null,menu:false}:{...u,pile:null,menu:false}),
closePile:()=> setUi(u=>({...u,pile:null})),
pileInspect:(card,where)=> open(card,where||(ui.pile&&ui.pile.title)||"In a pile"),
pgRef:RT.pager.ref,

por:who=> e=>{if(e&&e.stopPropagation)e.stopPropagation();if(ui.insp||ui.menu||ui.pile||RT.live.paused||RT.live.sheeted)return;RT.pager.go(RT.pager.g.page===who?HOME:who,"portrait");},

mat:{inspect:(card,where)=> open(card,where),pile:(title,cards,opt)=>{if(SH.Pile)setUi(u=>({...u,pile:{title,cards,pitch:!!(opt&&opt.pitch),note:(opt&&opt.note)||null,mark:(opt&&opt.mark)||null},sel:null,ref:null}));},go:id=> RT.pager.go(id,"dot")},

order:(i,dir,keep)=>{const z=m.hand.map(x=> x.card.uid),j=i + dir;if(j < 0||j >=z.length)return;
const t=z[i];z[i]=z[j];z[j]=t;
setUi(u=>({...u,order:z,ref:keep&&u.ref?{...u.ref,at:{...u.ref.at,i:j}}:null}));},

pitchMove:(i,dir)=>{const z=(m.pitchZone||[]).map(c=> c.uid),j=i + dir;if(j < 0||j >=z.length)return;
const t=z[i];z[i]=z[j];z[j]=t;setUi(u=>({...u,porder:z,ref:null}));},
pitchDone:()=>{const z=(m.pitchZone||[]).map(c=> c.uid);if(submit({t:"pitchOrder",uids:z}))setUi(u=>({...u,porder:null,pile:null}));},
cancel:()=> submit({t:"payCancel"}),
menu:()=> p.onMenu?p.onMenu():setUi(u=>({...u,menu:!u.menu,sel:null,ref:null})),
pad:()=>{if(p.onPad)p.onPad();},
newGame:()=>{try{root.location.href=root.location.pathname;}catch(e){}},
act:a=> submit(a),

tgt:spec=> setUi(u=>({...u,tgt:{uid:m.selUid,spec},ref:null})),
route:spec=> setUi(u=>({...u,route:{uid:m.selUid,spec},ref:null})),
primary:()=>{
const pr=m.primary;
if(pr.close)return on.close();
if(pr.pitchDone)return on.pitchDone();
if(pr.disabled)return;
if(pr.act)return submit(pr.act);
if(pr.play){

const sel=pr.play,all=m.hand.concat(m.xtra||[]),i=all.findIndex(x=> x.card.uid===sel.uid);
return submit(withTarget(sel.a,sel.card),i >=0?{k:"hand",i}:null);
}
}
};
const release=d=>{const q=RT.holds[d.side];const i=q.findIndex(h=> h.d===d);if(i >=0){q.splice(i,1);bump();}};
const dom=root.document;
on.held=RT.held;on.fit=RT.fit;
on.anc=RT.dir&&root.DawnUIAnnounce&&RT.layout?{
face:faceNamed,
director:RT.dir,viewer:me,view:{names:s.names.map(heroName)},layout:RT.layout,api:RT.api,size:{w:393,h:660},tune:root.DawnUITune,
onHide:(uid,hide)=>{const st0=dom.querySelector(".stage"),e=st0&&st0.querySelector('[data-uid="' + uid + '"]');if(e)e.style.visibility=hide?"hidden":"";},
onTold:(d,n,name)=>{const LA=root.DawnUILastAct,x=LA?LA.fold(RT.last,d,n,name):RT.last;if(x !==RT.last){RT.last=x;bump();}},
onContact:d=>{if(d.kind !=="change")release(d);},
drawn:()=> new Promise(f=> setTimeout(f,32)),
onLand:d=>{
if(d.kind==="change"){RT.held.land(d);bump();}
if(d.kind==="lifegain"||d.kind==="hit"||d.kind==="ko")release(d);


if(d.kind==="turn"){setTimeout(RT.restMedal,0);setTimeout(RT.restMedal,80);}
}
}:null;

const pr=v.prompt&&((v.prompt.side||0)===me||v.prompt.tag==="reveal")?v.prompt:null;

const cardNamed=name=>{
const nm=SH.named(v,me);for(const c of nm.values())if(c.name===name)return c;
const pool=[].concat(v.sides[1 - me].grave||[],v.sides[1 - me].banish||[],(v.sides[1 - me].board||[]).map(b=> b&&(b.card||b)),v.sides[1 - me].gear||[],
(v.stack||[]).map(e=> e&&e.card),v.pend?[v.pend.card]:[],v.featured?[v.featured.card]:[]);
const seen=pool.find(c=> c&&c.name===name&&!c.hidden);
if(seen)return seen;

for(const i of[v.prompt?v.prompt.side||0:me,me,1 - me]){const h=heroNow(i);if(h&&(h.name===name||heroName(h.name)===name))return h;}


const F=root.DawnUIFlow,C=root.DawnCards,db=F&&F.catalog&&F.catalog.db?F.catalog.db():null;
const rec=db&&C?C.resolveEntry(db,{name,p:0,code:null,q:1}):null;
return rec&&rec.resolved&&(rec.ty||[]).includes("Token")?rec:null;
};


{const hu=(v.sides[me].hand||[]).map(c=> String(c.uid));
if(RT.turnHand==null||RT.turnHand.turn !==v.turn)RT.turnHand={turn:v.turn,uids:new Set(hu)};}
const freshCards=(v.sides[me].hand||[]).filter(c=> !RT.turnHand.uids.has(String(c.uid))),fresh=new Set(freshCards.map(c=> String(c.uid)));
on.prompt=pr?{p:pr,key:[pr.src,pr.tag,pr.title].join("|"),view:{seat:me,names:s.names.map(heroName),cardOf:cardNamed,fresh,freshCards}}:null;
on.answer=a=> submit(a);
m.prompted=!!on.prompt;

const told=!RT.rest||RT.rest.now(),n0=m.you.perms.length +(m.you.mark?1:0),band=root.document.documentElement.getAttribute("data-band"),tall=band==="tall";
m.coach=told&&!m.over&&p.coach&&CO.wordsOf?CO.wordsOf(p.coach.call,m.primary.next||m.primary.sub):null;m.coachLog=p.coach&&p.coach.log;
m.coachAt=m.coach?CO.placeOf({sheet:!!(on.prompt||m.sheet),near:m.selUid !=null||!!ui.ref||!!m.targets||!!m.routes||!!ui.note||m.pitchStep,
busy:!!(m.chain||m.staged||m.rail||m.links.length||m.wall.length),roomy:tall&&n0 <=(RT.fit||0) / 2,perms:n0,tip:band==="compact"&&!!(m.hit&&m.hit.tip)}):null;
const back=told&&ctx.holder===me&&!m.over;
useEffect(()=>{const q=RT.api.current&&RT.api.current.pile;if(q&&q.rest)q.rest(back);});

if(root.DawnUITune)root.DawnUITune.useAuto({m,state,seat:me,solo:!s.networked,read:()=> s.state(),submit:a=> s.submit(a),busy:()=> !!(RT.dir&&RT.dir.depth&&RT.dir.depth()> 0)});

m.point=p.point !=null?String(p.point):null;

if(m.point&&!(m.hand||[]).some(x=> String(x.card.uid)===m.point)&&(m.xtra||[]).some(x=> x.from==="ability"&&String(x.card.uid)==="gp" + m.point))m.point="gp" + m.point;

RT.live.ui=ui;RT.live.paused=!!p.paused;RT.live.sheeted=!!(on.prompt||m.sheet||m.pitchStep);



const lid=!!(ui.insp||ui.pile);
useEffect(()=>{if(!lid)return;const k=e=>{if(e.key==="Escape"){e.preventDefault();on.close();}};root.addEventListener("keydown",k);return()=> root.removeEventListener("keydown",k);},[lid]);
const asks=asksMe(m);
useEffect(()=>{
const was=RT.asked;RT.asked=asks;
if(asks&&!was){const g=RT.pager.g;if(g.page !==HOME&&!ui.insp&&!ui.pile){RT.pager.abort();RT.pager.go(HOME,"ask");}}
},[asks]);
return html`<${Table} m=${m} on=${on}/>`;
}

return{model,pillOf,permsOf,press,Table,Live,Bout,Arena,PAGES,HOME,PAN,restX,pagerX,pagerLand,pagerAxis,makePager};
});
