

















(function(root,factory){
var A=(typeof module==="object"&&module.exports)?require("../engine/announce.js"):root.DawnAnnounce;
if(typeof module==="object"&&module.exports)module.exports=factory(root,A);
else root.DawnUIPad=factory(root,A);
})(typeof self!=="undefined"?self:this,function(root,A){

var MINUS="−",PLUS="+";


function empty(start){return{start:[start[0],start[1]],seats:[[],[]],turn:1};}




function record(pad,step,me){
var ms=A.marks(step);
var turn=step&&step.next?(step.next.turn|0):pad.turn;
if(!ms.length)return turn===pad.turn?pad:Object.assign({},pad,{turn:turn});
var seats=[pad.seats[0].slice(),pad.seats[1].slice()];
ms.forEach(function(m){seats[me===1?1-m.seat:m.seat].push({turn:turn,delta:m.delta,total:m.total,source:m.source||""});});
return{start:pad.start,seats:seats,turn:turn};
}


function signed(n){return n<0?MINUS+Math.abs(n):PLUS+n;}



function columns(pad,names){
return[0,1].map(function(i){
var rows=[],t=pad.start[i];
rows.push({k:"t",v:t});
pad.seats[i].forEach(function(e){
rows.push({k:"a",turn:e.turn,src:e.source,delta:e.delta,text:signed(e.delta)});
rows.push({k:"t",v:e.total});
t=e.total;
});
var last=rows.length-1;
rows.forEach(function(r,j){if(r.k==="t")r.cls=j===last?"cur":"x";});
return{seat:i,name:names&&names[i]||"",cur:t,rows:rows};
});
}



function finals(pad){return[0,1].map(function(i){var s=pad.seats[i];return s.length?s[s.length-1].total:pad.start[i];});}





function lifeLine(pad,turn,beside){
var last=Math.max(1,turn|0,pad.turn|0),end=Math.max(last,beside?beside.turn|0:0),top=1,big=biggestHit(pad),hit=null;
[pad,beside].forEach(function(q){if(q)[0,1].forEach(function(i){top=Math.max(top,q.start[i]);q.seats[i].forEach(function(e){if(e.total>top)top=e.total;});});});
var seats=[0,1].map(function(i){
var es=pad.seats[i],y=function(v){return 1-Math.max(0,v) / top;},was=pad.start[i],pts=[{x:0,y:y(was)}];
es.forEach(function(e,j){
var same=es.filter(function(o){return o.turn===e.turn;}),x=(Math.max(1,e.turn)-1+(same.indexOf(e)+1) / (same.length+1)) / end;
pts.push({x:x,y:y(was)},{x:x,y:y(e.total)});
if(big&&!hit&&big.seat===i&&e.turn===big.turn&&-e.delta===big.amount&&(e.source||"")===big.source)hit={seat:i,x:x,y:(y(was)+y(e.total)) / 2};
was=e.total;
});
pts.push({x:last / end,y:y(was)});
return pts;
});
return{top:top,turns:last,seats:seats,hit:hit};
}


function biggestHit(pad){
var best=null;
[0,1].forEach(function(i){
pad.seats[i].forEach(function(e){
if(e.delta<0&&(!best||-e.delta>best.amount||(-e.delta===best.amount&&e.turn<best.turn)))best={seat:i,turn:e.turn,amount:-e.delta,source:e.source||""};
});
});
return best;
}


function coachLine(pad,names){
var b=biggestHit(pad);
if(!b)return "Nobody lost any life.";
return "Biggest hit: "+b.amount+" on "+(b.seat===0?"you":names[1]||"them")+", T"+b.turn+(b.source?" ("+b.source+")":"")+".";
}



function chips(m,C){
if(!m||m.kind==="none")return[];
if(m.kind==="ranked")return m.ranked&&m.ranked.state==="ok"?[{k:"saved",t:"Saved to your record"}]:[];
var out=[{k:"saved",t:"Saved to your record"}],st=m.store;
if(!st||!C||!st.games)return out;
try{
var t=C.tallies(st).total;
if(t.w+t.l+t.d>0)out.push({k:"rec",t:t.w+"–"+t.l+(t.d?"–"+t.d:"")+" so far"});
var r=C.curRun(st.games);
if(r&&r.kind==="w"&&r.n>=2)out.push({k:"run",t:r.n+" wins in a row"});
}catch(e){}
return out;
}


function lineText(r){return "T"+r.turn+(r.src?" "+r.src:"")+" "+r.text;}


var P=root.htmPreact||{};
var html=P.html,useRef=P.useRef,useEffect=P.useEffect;

function Ring(p){
return html`<svg class="ring" viewBox="0 0 70 62" style=${p&&p.small?"left:-17px;top:-9px;width:52px;height:45px":"left:-26px;top:-12px;width:74px;height:64px"}><path d="M14 44C3 26 20 6 40 6c20 0 31 20 18 38-9 12-32 13-42-2" fill="none" stroke="#B3261E" stroke-width="3.2" stroke-linecap="round"/></svg>`;
}


function LifeLine(p){
var L=lifeLine(p.pad,p.turn,p.beside),G=p.beside?lifeLine(p.beside,0,p.pad):null,fork=G&&p.fork?(p.fork-1) / Math.max(L.turns,G.turns):null,path=function(pts){return pts.map(function(q,i){return(i?"L":"M")+(q.x*1000).toFixed(1)+" "+(q.y*100).toFixed(1);}).join("");};
var f=finals(p.pad),say="Life over the game: you "+p.pad.start[0]+" to "+f[0]+", "+(p.names[1]||"them")+" "+p.pad.start[1]+" to "+f[1]+", in "+L.turns+(L.turns===1?" turn":" turns")+(G?". The first try is drawn dashed behind it":"");
return html`<div class="lline" data-b="life-line" role="img" aria-label=${say}><i class="ax">${L.top}</i><i class="ax z">0</i>
    <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true"><path class="base" d="M0 100H1000"/>${G?html`${fork!=null?html`<path class="fork" d=${"M"+(fork*1000).toFixed(1)+" -6V106"}/>`:null}<path class="them was" d=${path(G.seats[1])}/><path class="you was" d=${path(G.seats[0])}/>`:null}<path class="them" d=${path(L.seats[1])}/><path class="you" d=${path(L.seats[0])}/></svg>
    ${L.hit?html`<i class="big" style=${"left:"+Math.min(97,L.hit.x*100).toFixed(1)+"%;top:"+(L.hit.y*100).toFixed(1)+"%"}></i>`:null}</div>`;
}


function resultLine(o,names){
var foe=(names&&names[1])||"They",w=o.winner,lost=w===0?foe:"You",won=w===0?"You won":w==null?"A draw":foe+" won";
return w==null||o.how!=="clock"&&!/^conce/.test(o.how||"")?won:o.light?won+" at Last Light":lost+(o.how==="clock"?" ran out of time":" conceded");
}


function Paper(p){
var cols=columns(p.pad,p.names),ref=useRef(null);if(p.first===1)cols.reverse();

useEffect(function(){var e=ref.current;if(e)e.scrollTop=p.result?0:e.scrollHeight;},[p.pad,p.result]);
var two=[p.names[0]||"You",p.names[1]||"Them"],heading=(p.first===1?two.reverse():two).join(" vs ");
var sub=p.result?resultLine(p,p.names)+" · turn "+p.turn
:(p.first===0?"You went first":(p.names[1]||"They")+" went first")+" · turn "+p.turn;
return html`<div class=${"paper"+(p.result?" res":"")} data-b="paper" style=${p.style||""}>
    <i class="tape a"></i><i class="tape b"></i>
    <div class="ph"><h3>${heading}</h3><p>${sub}</p></div>
    ${p.onClose?html`<button class="ib pen" aria-label="Close" data-tap data-b="pad-close" onClick=${p.onClose}><svg class="ico"><use href="#i-x"/></svg></button>`:null}
    ${p.result?html`<${LifeLine} pad=${p.pad} names=${p.names} turn=${p.turn} beside=${p.beside} fork=${p.fork}/>`:null}
    <div class=${"cols"+(p.clock?" tm":"")} ref=${ref} data-b="cols">
      ${cols.map(function(c){
return html`<div data-b=${"col-"+c.seat}><h4 class=${p.result?"k"+c.seat+(c.seat&&c.name.length>8?" long":""):""}>${c.seat===0?"You":c.name}${p.result?html`<span class="fin" data-b=${"fin-"+c.seat}>${c.cur}${p.winner===c.seat?html`<${Ring} small=${true}/>`:null}</span>`:null}</h4>
          ${c.rows.map(function(r){
return r.k==="a"
?html`<div class="r a"><em>T${r.turn}</em>${r.src}<b>${r.text}</b></div>`
:html`<div class=${"r t "+r.cls} >${r.v}</div>`;
})}</div>`;
})}
    </div>
    ${p.result?html`<div class=${"sum"+(p.clock?" tm":"")} data-b="res-sum"><p class="sl" data-b="res-line">${coachLine(p.pad,p.names)}</p>${p.clock?html`<p class="sl clk" data-b="res-clock">${p.clock}</p>`:null}
      ${p.chips&&p.chips.length?html`<div class="pchips" data-b="res-chips">${p.chips.map(function(c){return html`<span class=${"pc "+c.k} data-b=${"chip-"+c.k}>${c.k==="saved"?html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`:null}${c.t}</span>`;})}</div>`:null}</div>`:null}
    ${p.result?html`<span class="gg">GG</span>`:null}
  </div>`;
}


function PadSheet(p){
useEffect(function(){var k=function(e){if(e.key!=="Escape"||e.repeat)return;e.preventDefault();p.onClose();};root.addEventListener("keydown",k);return function(){root.removeEventListener("keydown",k);};},[p.onClose]);
return html`<div class="scr f6" data-b="pad"><div class="frame">
    <div class="scrim" data-b="scrim" onClick=${p.onClose}></div>
    <${Paper} pad=${p.pad} names=${p.names} first=${p.first} turn=${p.turn} onClose=${p.onClose} style="top:68px;bottom:14px"/>
  </div></div>`;
}

return{empty:empty,record:record,columns:columns,finals:finals,lifeLine:lifeLine,biggestHit:biggestHit,resultLine:resultLine,coachLine:coachLine,chips:chips,signed:signed,lineText:lineText,Paper:Paper,PadSheet:PadSheet};
});
