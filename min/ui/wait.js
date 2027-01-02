




(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIWait=factory(root);
})(typeof self!=="undefined"?self:this,function(root){

var P=root.htmPreact||{},html=P.html,useState=P.useState,useEffect=P.useEffect;
var F=function(){return root.DawnUIFlow||{};};
function Ico(p){return F().Ico(p);}
function Thumb(p){return F().Thumb(p);}
function Dots(){return F().Dots();}
var pic=function(k){var u=F().catalog.art(k);return u?"background-image:url("+u+")":"";};


var STAY="Keep Dawnblade open; a bell rings when they arrive.";
function Seat(p){return html`<div class="seat"><div class=${"c "+(p.hero?"me hero":p.me?"em mine":"em")} style=${p.hero?pic(p.hero):""}>${p.hero?"":"?"}</div><span class="lab">${p.label}${p.dots?html`<${Dots}/>`:null}</span></div>`;}

function Waited(p){
var t=useState(0),n=Math.max(0,Math.floor((Date.now()-p.since) / 1000));
useEffect(function(){var i=setInterval(function(){t[1](function(x){return x+1;});},1000);return function(){clearInterval(i);};},[]);
return html`<span class="lab waited" data-b="waited" role="timer" aria-live="off">Waiting ${Math.floor(n / 60)}:${n%60<10?"0":""}${n%60}</span>`;
}
function Waiting(p){
var v=p.v||"phone",me=p.hero||(F().catalog.list()[0]||{}).k,sd=useState(""),said=sd[0],setSaid=sd[1];
var code=p.code||"K7QM";
var sun=function(dim){return html`<div class=${"sunrise"+(dim?" dim":"")}><div class="halo"></div><div class="disc"></div><div class="horizon"><i></i></div></div>`;};

var tb=function(btn){return html`<${Thumb} dk=${true} onBack=${p.onBack}>${btn}</${Thumb}>`;};
var HU=root.DawnUIHouse,said2=p.rules&&HU?html`<${HU.Brief} rules=${p.rules} seat=${p.guest?1:0}/>`:null;
var seats=function(l){return html`<div class="seats" style="margin-top:12px"><${Seat} me=${true} hero=${p.blind?null:me} label=${p.blind?"You":"You · "+F().firstName((F().catalog.byKey(me)||{}).n||me)}/><div class="thread"></div><${Seat} label=${l} dots=${true}/></div>`;};
useEffect(function(){if(p.left)setSaid("");},[!!p.left]);
var body=null,end=v==="fail"?p.end||root.DawnUIFriend.ended({}):null;

var solo=v==="quiet"&&!!p.onBack;
var send=function(){var u=F().tableLink(root,code,p.linkKey);F().share(root,u,"Sit down at my Dawnblade table.").then(function(r){setSaid(r==="closed"?"":r==="shared"?"Sent. ":r==="copied"?"Link copied. Paste it to your friend. ":u);});};

if(v==="phone"&&p.guest)body=html`<div class="wr" data-b="waiting-guest"><div class="stack">${sun()}<div class="h"><h1>${p.here?"At the table":p.left?"Finding your friend again":"Joining your friend"}</h1><p role="status">${p.here?"Your friend is choosing a hero.":p.left?"Their phone went quiet. This page keeps calling.":"If this takes a while, ask them to open their Dawnblade page."}</p></div>
      ${said2}${seats(p.here?"Choosing":"Joining")}</div>
      <div class="btns">${tb(null)}</div></div>`;
else if(v==="phone")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-phone"><div class="stack">${sun()}<div class="h"><h1>${p.here?"Your friend is here":p.left?"Your friend has left":"Waiting for your friend"}</h1><p role="status" data-b="share-said" style="overflow-wrap:anywhere;user-select:text;-webkit-user-select:text">${/^http/.test(said)?html`<span data-b="share-url" style="display:block;margin-bottom:8px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${said}</span>`:p.here?"They are reading the rules"+(p.blind?".":" and choosing a hero."):said||(p.left?"This table still stands, and the same link opens it. ":"Send them the link. It opens this table. ")}${p.here?"":STAY}</p></div>
      ${said2}${seats(p.here?p.blind?"Reading":"Choosing":"Waiting")}</div>
      <div class="btns"><button class="btn" data-tap data-b="share" onClick=${send}><${Ico} n="share" style="width:22px;height:22px"/>Send the link</button>${tb(html`<button class="btn sec" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the computer</button>`)}</div></div>`;
else if(v==="server")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-server"><div class="stack">${sun()}<div class="h">${p.since?html`<${Waited} since=${p.since}/>`:null}<h1>${p.more?"Looking again":p.ranked?"Finding you a ranked table":"Finding you a table"}</h1><p role="status">${p.more?"The other player left before the first card. Nobody gains or loses anything.":p.alone?"Nobody else is looking right now.":p.typical?"The usual wait is about "+p.typical+" seconds.":"Looking for another player."} ${p.ranked?"Draft against":"Play"} the computer meanwhile: a bell rings when somebody is here.</p></div>${p.alone&&!p.more&&root.DawnUIPub?html`<${root.DawnUIPub.Hour} cls="hourlink"/>`:null}${seats("Looking")}</div>
      <div class="btns"><button class="btn" data-tap data-b="play-ai" onClick=${p.onPlayAI}>${p.ranked?"Practice draft":"Play the computer"}</button><button class="btn sec" data-tap data-b="stop" onClick=${p.onBack}>Stop looking</button></div></div>`;
else if(v==="fail")body=html`<div class="wr" style="--btnh:138px" data-b="waiting-fail"><div class="stack">${sun(true)}<div class="h"><h1>${end.title}</h1><p>${end.text}</p></div></div>
      <div class="btns">${end.go?html`<button class="btn" data-tap data-b=${end.go.id} onClick=${end.go.id==="reload"?function(){root.location.reload();}:p.onAgain}>${end.go.label}</button>`:null}${tb(html`<button class="btn sec" data-tap data-b="play-ai" onClick=${p.onPlayAI}>Play the computer</button>`)}</div></div>`;
else if(v==="quiet")body=html`<div class="frame" data-b=${p.title?"waiting-link":"waiting-quiet"}><div class="scrim"></div><div class="panel"><h2>${p.title||"Waiting for "+(p.name||"your friend")+"'s phone"}</h2><p>${p.text||"Their connection dropped. The table keeps your place and carries on the moment they are back."}</p>
      ${p.busy===false?null:html`<p style="margin-top:12px"><span class="lab" style="color:var(--brass-hi)">${p.busyLabel||"Waiting"}</span><${Dots}/></p>`}
      ${p.onRetry?html`<button class="btn" data-tap data-b="reconnect" disabled=${!!p.retrying} onClick=${p.onRetry}>${p.retrying?"Reconnecting…":p.retryLabel||"Reconnect"}</button>`:null}
      ${solo?tb(html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Leave the table"}</button>`):html`<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Leave the table"}</button>`}</div></div>`;



else if(v==="rejoin")body=html`<div class="wr" style=${p.onAgain?"--btnh:138px":""} data-b="waiting-rejoin"><div class="stack">${sun(!!p.dim)}<div class="h"><h1>${p.title}</h1><p>${p.text}</p></div>${p.dim?null:html`<p><${Dots}/></p>`}</div>
      <div class="btns">${p.onAgain?html`<button class="btn" data-tap data-b="again" onClick=${p.onAgain}>Try again</button>`:null}<button class="btn sec" data-tap data-b="leave" onClick=${p.onLeave}>${p.leaveLabel||"Back to the title"}</button></div></div>`;
return html`<div class="scr f9" data-b="waiting">${v==="quiet"&&!solo?body:solo?html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div>${body}`:html`<div class="bg" style="position:absolute;inset:0;background:var(--mat-bg)"></div><div class="frame">${body}</div>`}</div>`;
}

return{Waiting:Waiting,Waited:Waited};
});
