










(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUITips=factory(root);
})(typeof self !=="undefined"?self:this,function(root){



var TIPS=[

{key:"card",title:"Reading a card",cr:["2.8.2","2.2.2","2.9.2","2.3.2"],
line:"Most cards can pay, attack or block. Which one you use it for is the game."},
{key:"ap",title:"Action points",cr:["4.3.2","1.13.2"],
short:"You get one each turn: the gold diamond. An attack spends it.",
line:"Each of your turns starts with one action point (the gold diamond above your hand). An attack or an action spends it. To play a card: tap it, then hold the big button. To read a card, hold it."},
{key:"pitch",title:"Paying: pitch a card",cr:["1.14.3","4.4.3c"],
short:"Tap a card in your hand. Its top-left number pays the cost.",
line:"Pay by pitching: a card's pitch value (the 1, 2 or 3 in its top-left corner) is the resources it makes. It goes to your pitch zone, and under your deck at the end of the turn."},
{key:"goagain",title:"Go again",cr:["7.6.2","1.13.2a"],
short:"You get an action point back. Attack or act again.",
line:"Go again gives you an action point back, so you can attack or act once more."},
{key:"defend",title:"Blocking",cr:["7.3.2a"],
short:"Tap cards or equipment to block. Or take the hit.",
line:"Block with cards from your hand or your equipment. Each blocks its defense value. Or take the hit to keep your cards."},
{key:"equip",title:"Spending equipment",cr:["8.1.4b"],
short:"Blocking often uses it up. Save it for a big hit.",
line:"Equipment does not come back each turn like your hand, and blocking often uses it up. Hold it for the hit that matters."},
{key:"reaction",title:"Reactions",cr:["8.1.2a","8.1.3a"],
short:"Played after blocks: attack ones on yours, defense on theirs.",
line:"A reaction is played during combat, after blocks. Attack reactions on your attack, defense reactions on theirs."},
{key:"instant",title:"Instants",cr:["8.1.6a"],
short:"It costs no action point. Play it on either turn.",
line:"An instant costs no action point. You can play it on either turn, whenever the game is waiting on you."},
{key:"arsenal",title:"Your arsenal",cr:["4.4.3b","3.3.4"],
short:"Save one card face down. You can play it later.",
line:"Put one card face down in your arsenal. You can play it later, even on their turn."},
{key:"intellect",title:"Drawing back up",cr:["4.4.3f"],
short:"Your turn ends: you draw back up to your hero's intellect, usually 4.",
line:"At the end of your turn you draw until you hold as many cards as your hero's intellect: 4 for most heroes."},

{key:"hero",title:"Your hero's ability",cr:[],hero:true,
short:"It is ready. Look in the row with your cards.",
line:"Your hero's own ability is ready to use. Rule shows its text, as printed."},


{key:"kw.dominate",kw:"dominate",title:"Dominate",cr:["8.3.4"],
short:"Only one card from your hand can block this.",
line:"This attack has dominate: you can block it with at most one card from your hand."},
{key:"kw.overpower",kw:"overpower",title:"Overpower",cr:["8.3.22"],
short:"Only one action card can block this.",
line:"This attack has overpower: you can block it with at most one action card."},
{key:"kw.piercing",kw:"piercing",title:"Piercing",cr:["8.3.23"],
short:"Blocking it with equipment gives it more power.",
line:"This attack has piercing: if you block it with equipment, it gets more power."},
{key:"kw.phantasm",kw:"phantasm",title:"Phantasm",cr:["8.3.13"],
short:"Block it with a big attack card to destroy it.",
line:"This attack has phantasm: if you block it with a non-Illusionist attack action card with 6 or more power, it is destroyed."}
];
var KWS=TIPS.filter(function(t){return t.kw;}).map(function(t){return t.kw;});
var BY={};TIPS.forEach(function(t){BY[t.key]=t;});


var crRows=null;
function crTable(){
if(crRows)return crRows;
var C=root.DAWN_CR||null;
if(!C&&typeof require==="function"){try{C=require("../data/cr.js");}catch(e){C=null;}}
if(!C||!C.rows)return null;
crRows={};C.rows.forEach(function(r){crRows[r.r]=r;});
return crRows;
}

function quote(n){var t=crTable(),r=t&&t[n];return r&&!r.h?r.t:null;}

function heroText(card){return card&&typeof card.tx==="string"&&card.tx.trim()?card.tx:null;}

function quotes(key,o){
var t=BY[key];if(!t)return null;
if(t.hero){var h=o&&o.hero,x=heroText(h);return x?[{n:h.name||h.n,t:x,card:true}]:null;}
var q=t.cr.map(function(n){return{n:n,t:quote(n)};});
return q.every(function(x){return !!x.t;})?q:null;
}

function shipping(o){return TIPS.filter(function(t){return !!quotes(t.key,o);}).map(function(t){return t.key;});}

var loading=null;
function loadCR(fn){
if(crTable())return fn&&fn();
var d=root.document;if(!d)return;
if(!loading){loading=[];var s=d.createElement("script");s.src="data/cr.js";
s.onload=function(){var l=loading;loading=null;l.forEach(function(f){try{f();}catch(e){}});};
s.onerror=function(){loading=null;};
d.head.appendChild(s);}
if(fn)loading.push(fn);
}


var CORNERS=[
{k:"pitch",cls:"pitch",at:"Top left",t:"Pitch",s:"Pitched, it pays this much."},
{k:"cost",cls:"cost",at:"Top right",t:"Cost",s:"What you pay to play it."},
{k:"power",cls:"pow",at:"Bottom left",t:"Power",s:"The damage it deals."},
{k:"def",cls:"def",at:"Bottom right",t:"Defense",s:"The damage it blocks."}
];
function teaches(c){return !!c&&!c.hidden&&CORNERS.every(function(x){var v=c[x.k];return v !=null&&v !==""&&!isNaN(+v);})&&+c.pitch > 0&&+c.power > 0&&+c.def > 0;}
function sample(cards){var ok=(cards||[]).filter(teaches);return ok.filter(function(c){return +c.cost > 0;})[0]||ok[0]||null;}





function detect(g,seat,mem,env){
env=env||root;mem=mem||{};
var J=env.DawnJudge,PRI=env.DawnPriority,T=env.DawnTypes,out=[];
if(!g||g.over||!J)return out;
var sd=g.sides&&g.sides[seat];if(!sd)return out;
var mine=g.turnPlayer===seat,holder=J.waitingOn?J.waitingOn(g):g.priority;
var pend=g.pending&&g.pending.seat===seat?g.pending:null;
var mv=holder===seat?J.moves(g,seat):[];
var cardOf=function(uid){var z=[sd.hand||[],sd.arsenal?[sd.arsenal]:[]];for(var i=0;i < z.length;i++){var c=z[i].find(function(x){return x&&x.uid===uid;});if(c)return c;}return null;};
var plays=mv.filter(function(a){return a.t==="play";}).map(function(a){return cardOf(a.uid);}).filter(Boolean);

if(sample(sd.hand))out.push("card");

if(mine&&g.phase==="action"&&(sd.ap|0)===1&&!pend&&T&&plays.some(function(c){return T.isAction(c);}))out.push("ap");

if(pend&&pend.kind==="pay")out.push("pitch");

if(mine&&g.step==="resolution"&&g.attacker===seat&&J.linkGoesAgain&&J.linkGoesAgain(g))out.push("goagain");

if(holder===seat&&PRI&&PRI.canDeclareDefenders&&PRI.canDeclareDefenders(g,seat)){
out.push("defend");
var gear={};(sd.gear||[]).forEach(function(c){if(c)gear[c.uid]=1;});

if(mem.def==null)mem.def=g.turn;
if(mem.def !==g.turn&&mv.some(function(a){return a.t==="defend"&&gear[a.uid];}))out.push("equip");
}

if(T&&g.step==="reaction"&&plays.some(function(c){return T.isAR(c)||T.isDR(c);}))out.push("reaction");
if(T&&!(mine&&g.phase==="action"&&g.step !=="reaction"&&!(g.chain&&g.chain.length))&&plays.some(function(c){return T.isInstant(c);}))out.push("instant");

if(g.phase==="end"&&g.arsenalFor===seat&&(sd.hand||[]).length)out.push("arsenal");

if(mv.some(function(a){return a.t==="activate"&&(a.from==="hero"||a.uid==="hpow");}))out.push("hero");

if(!mine&&J.linkKwsNow&&g.pend&&g.pend.card)J.linkKwsNow(g,KWS).forEach(function(k){out.push("kw." + k);});

if(mem.tp===seat&&g.turnPlayer !=null&&g.turnPlayer !==seat&&mem.turn !=null)out.push("intellect");
mem.turn=g.turn;mem.tp=g.turnPlayer;
return out;
}


var K_TIPS="dawnui.tips",K_TIP=function(k){return "dawnui.tip." + k;},K_TUT=function(h){return "dawnui.tut." + h;};
function store(st){
if(st)return st;
try{var ls=root.localStorage;return{get:function(k){return ls.getItem(k);},set:function(k,v){ls.setItem(k,v);}};}
catch(e){var m={};return{get:function(k){return k in m?m[k]:null;},set:function(k,v){m[k]=String(v);}};}
}

function tipsOn(st){return store(st).get(K_TIPS)!=="0";}
function setTipsOn(on,st){store(st).set(K_TIPS,on?"1":"0");}

function resetSeen(st){var s=store(st);TIPS.forEach(function(t){s.set(K_TIP(t.key),"0");});}
function seenBefore(key,st){return store(st).get(K_TIP(key))==="1";}

function tutored(hero,st){return store(st).get(K_TUT(hero))==="1";}
function markTutored(hero,st){store(st).set(K_TUT(hero),"1");}

var CHOICE={ap:1,pitch:1,defend:1,equip:1,reaction:1,instant:1,arsenal:1};KWS.forEach(function(k){CHOICE["kw." + k]=1;});

function queue(opts){
opts=opts||{};
var st=store(opts.store),shown={},q=[],seen=[],off=!tipsOn(st)||opts.off;
var ok=null;
return{
feed:function(keys){
if(off)return;
if(!ok){if(!crTable())return;ok={};shipping({hero:opts.hero}).forEach(function(k){ok[k]=1;});}
(keys||[]).forEach(function(k){if(ok[k]&&!shown[k]&&!seenBefore(k,st)){shown[k]=1;q.push(k);}});
},
head:function(){return off?null:q[0]||null;},


fresh:function(now){while(q.length&&CHOICE[q[0]]&&(now||[]).indexOf(q[0])< 0)delete shown[q.shift()];return off?null:q[0]||null;},
done:function(){var k=q.shift();if(k)seen.push(k);return k||null;},
off:function(){off=true;q=[];},
isOff:function(){return off;},

commit:function(){seen.forEach(function(k){st.set(K_TIP(k),"1");});return seen.slice();},
shown:function(){return Object.keys(shown);}
};
}


function tip(key,o){var t=BY[key],q=quotes(key,o);return t&&q?{key:key,title:t.title,line:t.line,short:t.short||null,rules:q}:null;}




var GOAL="Two heroes fight. Bring theirs to 0 life and you win.";
function firstEver(st){return !seenBefore("card",st);}
var PRIMER_LEAD="Your opponent plays this same deck, and plays it well.";
var PRIMER_GAP="Your deck and theirs are the same list. Watch what the Coach picks and why.";






var PLANS={
azalea:{plan:[


"With an empty arsenal, load your arrow with Death Dealer, which draws you a card and stays, and save Bull's Eye Bracers, which are gone after one use."],
mn:"Load with the bow, save the bracers."},
arakni:{plan:[

"Attack with your dagger, Mark of the Huntsman, before the attack in your hand. It has go again, which gives your action point back, so you get both attacks.",

"When your blocks already stop the hit, keep your defense reaction for a later attack that gets through."],
mn:"Dagger first, hand after."},
blaze:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand.",

"Between two cards that block equally well, block with the one you'd miss least next turn."],
mn:"Small hits are cheap. Empty hands are not."},
boltyn:{plan:[

"Pitch up to three cards to pay for one play: a big attack paid in full now beats two small ones."],
mn:"Pay in full, hit hard."},
briar:{plan:[



"Play your non-attack cards that go again before your attack: they keep your action point, and your second one in a turn makes Embodiment of Lightning, which gives the attack go again.",



"Now and then the Coach swings first instead: it plays each opening out to the end of your turn, and some turns the go-again card is worth more later."],
mn:"Go-again cards first, then swing."},
bravo:{plan:[

"Between two cards that block equally well, block with the one you'd miss least next turn: a hand that still pays is your next hit.",

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand."],
mn:"Block with what you can spare."},
dash:{plan:[


"Pitch up to three cards to pay for one play: your cards pitch cheap, and your attacks want everything at once."],
mn:"Pitch deep, swing big."},
dorinthea:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"When your blocks already stop the hit, keep your defense reaction for a later attack that gets through."],
mn:"Take the small ones. Save the reaction."},
enigma:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"Size up a hit by its power after their reactions, not the number it started at, and block that real number.",

"If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand."],
mn:"Read the real number, then answer it."},
fai:{plan:[

"Count a card's go again when its condition already holds: with two Draconic links on the chain, the swing that follows keeps your action point."],
mn:"Two links in, go again."},
gravy:{plan:[

"Look in your graveyard before you pass: a blue card filed there this turn can play again.",

"Spend Mage Master Boots on the ally, so it keeps your action point, and swing after.",

"Draw with Carrion Crown first when the ally you discard plays again from the graveyard: the discard is free."],
mn:"Graveyard first, boots on the ally."},
iyslander:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand.",

"Between two cards that block equally well, block with the one you'd miss least next turn."],
mn:"Take the small ones, keep a hand that pays."},
kayo:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger."],
mn:"Small hits are cheap."},
lyath:{plan:[


"Rank your attacks by the power they have right now: a bonus whose condition you already meet counts, the printed number is only where it starts."],
mn:"Count what it hits for now."},
prism:{plan:[

"When a Herald attack lets you search your deck for a figment (a special instant card), take it: Prism wakes it into Suraya, an ally with Ward, so damage aimed at her is cut down."],
mn:"Take the figment."},
viserai:{plan:[

"A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",

"Size up a hit by its power after their reactions, not the number it started at, and block that real number."],
mn:"Read the real number, take the small ones."},
viseraibw:{plan:[


"When an attack lets you banish a card from your hand for its bonus, banish one you can still play from the banished zone: you keep the card and get the bonus."],
mn:"Banish what still plays."}

};

function plan(hero){var p=PLANS[hero];return p?{plan:p.plan.slice(),mn:p.mn}:null;}



function Primer(p){
var html=(root.htmPreact||{}).html;
return html`<div class="tut-veil" data-b="tut-veil"></div>
    <div class="tut-primer" data-b="primer" role="dialog" aria-modal="true" aria-label="The plan">
      <h2>${p.name}</h2>${p.cls?html`<div class="cls">${p.cls}</div>`:null}
      <p class="mirror" data-b="primer-lead">${p.goal?GOAL:PRIMER_LEAD}</p>
      ${p.goal?html`<p class="plan" data-b="primer-mirror">${PRIMER_LEAD}</p>`:p.plan&&p.plan.length?html`<ul class="plan" data-b="primer-plan">${p.plan.map(function(l){return html`<li>${l}</li>`;})}</ul>`
:html`<p class="plan" data-b="primer-plan">${PRIMER_GAP}</p>`}
      ${p.mn&&!p.goal?html`<p class="tut-mn" data-b="primer-mn">${p.mn}</p>`:null}
    </div>
    <button class="btn tut-start" data-tap data-b="primer-start" onClick=${p.onStart}>Start</button>`;
}

function TipCard(p){
var P=root.htmPreact||{},html=P.html,st=P.useState(false),open=st[0],setOpen=st[1],fu=P.useState(false),t=tip(p.k,{hero:p.hero});
if(!t)return null;
var L=root.DawnUILearn,card=p.k==="card"&&L?sample(p.hand):null;
if(t.short&&!fu[0]&&!open&&root.matchMedia&&root.matchMedia("(max-height:600px)").matches)
return html`<div class="tut-tip slim" data-b="tip" data-tip=${t.key} role="status" data-tap onClick=${function(){fu[1](true);}}>
      <div class="tx"><h3>${t.title}<span class="more" data-b="tip-more">more</span></h3><p data-b="tip-line">${t.short}</p></div>
      <button class="got" data-tap data-b="tip-got" onClick=${function(e){e.stopPropagation();p.onDone();}}>Got it</button></div>`;
return html`<div class=${"tut-tip" +(open?" ruled":"")+(card?" wide":"")} data-b="tip" data-tip=${t.key} role="status" onClick=${p.onDone}>
    <div class="k">First time</div><h3>${t.title}</h3>${card?html`<${L.Corners} card=${card}/>`:null}<p data-b="tip-line">${t.line}</p>
    ${open?html`<div class="rules" data-b="tip-rules">${t.rules.map(function(r){return html`<div class="rule" data-b="tip-rule">${r.card?r.n:"CR " + r.n}: ${r.t}</div>`;})}</div>`:null}
    <div class="row">
      <button class="ln" data-tap data-b="tip-rule-open" onClick=${function(e){e.stopPropagation();setOpen(!open);}}>${open?"Hide rule":"Rule"}</button>
      <button class="ln" data-tap data-b="tip-off" onClick=${function(e){e.stopPropagation();p.onOff();}}>Tips off</button>
      <button class="got" data-tap data-b="tip-got" onClick=${function(e){e.stopPropagation();p.onDone();}}>Got it</button>
    </div></div>`;
}

return{CORNERS:CORNERS,teaches:teaches,sample:sample,Primer:Primer,TipCard:TipCard,TIPS:TIPS,quote:quote,quotes:quotes,shipping:shipping,KWS:KWS,loadCR:loadCR,detect:detect,queue:queue,tip:tip,
tipsOn:tipsOn,setTipsOn:setTipsOn,resetSeen:resetSeen,tutored:tutored,markTutored:markTutored,K_TIPS:K_TIPS,
GOAL:GOAL,firstEver:firstEver,PRIMER_LEAD:PRIMER_LEAD,PRIMER_GAP:PRIMER_GAP,PLANS:PLANS,plan:plan};
});
