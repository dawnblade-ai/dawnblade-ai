











































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./parser.js"),require("./cards.js"),require("./rng.js"),require("./game.js"),require("./advisor.js"),require("./prompts.js"),require("./build.js"));
else root.DawnEffects=factory(root.DawnParser,root.DawnCards,root.DawnRNG,root.DawnGame,root.DawnAdvisor,root.DawnPrompts,root.DawnBuild);
})(typeof self!=="undefined"?self:this,function(P,C,R,G,A,PR,BD){



const{arsEmpty,arsFree,classifyClause,clean,costsAP,effCost,
fxParse,hasKw,printedKw,isAttack,isAR,norm,qualMatches,rxPump,runeCount,
allyAttack,abilityGa,attackLineGa,
isFrostbite,frostCount,isFrailty,frailtyCount,
pow6,zonePow,isAtkActionCard,isDR,phantasmPops,defCap,wardValue,wardBearers,wardDefault,wardAsk}=P;
const{resolveEntry}=C;















const LATE_CONDS=["pumped","defLt2","defLt2any","hasGa"];



const isLateCond=c=> LATE_CONDS.indexOf(c)>=0|| /^chainLinkGe\d+$/.test(c);











const RX_CONDS=["reprise","charged","defAtkAction"];



const{popRunechants,gearDef,gearBlockApply,hasExposedZone,isSecondPerson,sv,sp}=G;



const toSeat=(n,seat)=>({...n,feedTo:{...(n.feedTo||{}),[(n.feed||[]).length - 1]:seat}});



const mid=str=>{const w=String(str).split(" ");return isSecondPerson(w[0])?[w[0].toLowerCase()].concat(w.slice(1)).join(" "):String(str);};
const theirs=sd=> isSecondPerson(sd&&sd.name)?sp(sd):"their";
const{advValue}=A;









const{buildPrompt,applyPrompt,promptReady,promptFilter}=PR;
const rngRoll=R.roll,rngInt=R.int,rngShuffle=R.shuffle;














const tokenWords=nm=> String(nm||"").split(" ").map(w=> w?w[0].toUpperCase()+ w.slice(1):w).join(" ");
const RIDER_OP_WORDS={
ga:()=> "it goes again",
token:o=> "create " +((o[2]||1)===1?(/^[aeiou]/i.test(tokenWords(o[1]))?"an":"a"):o[2])+ " " + tokenWords(o[1])+ " token"
+((o[2]||1)===1?"":"s")+(o[3]==="foe"?" under their control":""),
foeDiscard:o=> "they discard " +((o[1]||1)===1?"a card":o[1]+ " cards"),
foeArsDestroy:()=> "destroy the card in their arsenal",
tapFoeHero:o=> "tap them" +(o[2]&&o[2].allies?" and all allies they control":""),
};
const RIDER_TOOK={foeDiscard:"if they do",foeArsDestroy:"if one is destroyed"};


function loseKwOf(fromBoard,matched){
const out=(fromBoard||[]).slice();
for(const b of(matched||[]))if(b&&b.rider&&b.rider.loseKw&&out.indexOf(b.rider.loseKw)< 0)out.push(b.rider.loseKw);
return out;
}




function addHitSrc(list,name){
const l=list||[];
return name&&l.indexOf(name)< 0?l.concat([name]):l;
}
function hitSrcOf(card,fx,matched,gaSrc){
let out=[];
if((fx.onHit||[]).length||(fx.onHitHero||[]).length||(fx.condOnHit||[]).length)out=addHitSrc(out,card&&card.name);
for(const b of(matched||[]))if(b&&b.rider&&((b.rider.onHit||[]).length||(b.rider.onHitHero||[]).length))out=addHitSrc(out,b.src||(card&&card.name));
if(gaSrc)out=addHitSrc(out,gaSrc);
return out;
}
function riderWords(r){
if(!r)return "";
if(r.noDrx)return r.noDrx===true
?", and no defence reaction can be played to its chain link"
:", and no defence reaction can be played from arsenal to its chain link";
if(r.gaIf==="fused")return ", and it goes again if it was fused";
if(r.loseKw)return " loses and can't gain " + r.loseKw;
const hit=[...(r.onHit||[]),...(r.onHitHero||[])];
const tails=r.condOnHit||[];
if(hit.length===1&&hit[0][0]==="ga"&&!tails.length)
return ", and it goes again if it hits";
const say=o=> o&&RIDER_OP_WORDS[o[0]]?RIDER_OP_WORDS[o[0]](o):null;
const heads=hit.map(say);
const took=hit.length===1?RIDER_TOOK[hit[0][0]]:null;
const after=tails.map(t=> t&&t.cond==="way:took"&&took?say(t.op):null);
if(hit.length&&heads.every(Boolean)&&after.every(Boolean))
return ", and if it hits" +((r.onHitHero||[]).length?" a hero":"")+ ", " + heads.join(" and ")
+(after.length?" \u2014 " + took + ", " + after.join(" and "):"");
return ", and a granted ability";
}









const CTX_KEYS=["L","act","actMut","actorOf","bAct","bFoe","db","foe","foeMut",
"gy","gyDisc","had6ThisTurn","mkRune","openPrompt","tokSeq","typeAbbr","winCheck"];



















const EAR={fn:null,op:null,hush:false};
const hear=e=>{if(EAR.fn&&!EAR.hush)EAR.fn(e);};

const gift=(list,n,who)=>{if(list&&n)list.push(Object.assign({n},who));};

function makeEffects(ctx){
const missing=CTX_KEYS.filter(k=> ctx[k]===undefined);
if(missing.length)throw new Error("effects.js: missing context — " + missing.join(", "));
const{L,act,actMut,actorOf,bAct,bFoe,db,foe,foeMut,
gy,gyDisc,had6ThisTurn,mkRune,openPrompt,tokSeq,typeAbbr,winCheck}=ctx;



const tap=typeof ctx.tap==="function"?ctx.tap:null;

const asksWard=!!ctx.askWard;









function shuffleDeck(n){
const deck=(act(n).deck||[]).map(G.unknown),own=act(n).shuf;
if(own&&own.hidden){actMut(n).deck=deck;return n;}
const sh=rngShuffle(own||n.rng,deck);
if(own)actMut(n).shuf=sh.rng;else n.rng=sh.rng;
actMut(n).deck=sh.arr;
return n;
}















































const banishFromSoul=(n,k,want)=>{




const soul=act(n).soul||[];
const taken=[];
for(const u of(want||[]))
if(taken.length < k&&!taken.some(c=> c.uid===u)){
const c=soul.find(x=> x&&x.uid===u);
if(c)taken.push(c);
}
for(const c of soul)if(taken.length < k&&!taken.includes(c))taken.push(c);
actMut(n).soul=soul.filter(c=> !taken.includes(c));
actMut(n).banish=[...taken,...(act(n).banish||[])];
return n;
};
const liftSelf=(n,pc)=>{
actMut(n).grave=act(n).grave.filter(x=> x.uid !==pc.uid);
n.chainCards=(n.chainCards||[]).filter(e=> e.card.uid !==pc.uid);
return n;
};






































const intimidateFoe=(n0)=>{
let n=n0;
const _fh=P.handFree(foe(n));
if(!_fh.length)
return{game:n,note:`${sv(foe(n),"have")} no card in hand to banish.`};
const _ip=rngInt(n.rng,_fh.length);n.rng=_ip.rng;
const lost=_fh[_ip.v];
foeMut(n).hand=foe(n).hand.filter(c=> c !==lost);
foeMut(n).intimidated=[...(foe(n).intimidated||[]),lost];
return{game:n,note:`a card is pulled at random from ${sp(foe(n))} hand`
+ ` and banished face-down (${foe(n).hand.length} left); it comes back at the end phase.`};
};

function offerPayCost(s,trigger,ok,extra){
let n=s;
const watchers=[...(act(n).gear||[]),...((act(n).board||[]).map(b=> b&&b.card))]
.filter(P.abilitiesLive)
.map(w=>({w,px:fxParse(w).payCost}))
.filter(({w,px})=> px&&px.trigger===trigger
&&!(px.taps&&(act(n).weaponUsed||{})[w.uid])




&&!w.destroyed
&&(!ok||ok(px,w)));
for(const{w,px}of watchers)
n.promptQ=[...(n.promptQ||[]),Object.assign(payCostSpec(px,w,actorOf(n)),extra||{})];
return n;
}











































function ctrClock(s,event){
let n=s;
const watchers=[...(act(n).gear||[]),...((act(n).board||[]).map(b=> b&&b.card))]
.filter(P.abilitiesLive)
.map(w=>({w,t:fxParse(w).ctrTick}))
.filter(({w,t})=> t&&t.on===event&&!w.destroyed
&&!(t.once&&(act(n).weaponUsed||{})["ct" + w.uid]));
for(const{w,t}of watchers){
const bag=(act(n).counters||{})[w.uid]||{};
const have=bag[t.kind]||0;
if(have < t.n)continue;
const left=have - t.n;
actMut(n).counters=Object.assign({},act(n).counters,
{[w.uid]:Object.assign({},bag,{[t.kind]:left})});
if(t.once)actMut(n).weaponUsed=Object.assign({},act(n).weaponUsed||{},{["ct" + w.uid]:true});
n=L(n,`${w.name}: a ${t.kind} counter comes off — ${left} left.`);
n=runOps(n,t.ops,w.name);









n=sweepEmpty(n,actorOf(n));
}
return n;
}






































function enterWithCounters(s0,card,uid,seat,cs,src){
let n=s0;
const spec=cs||enterCtrOf(card);
const sdOf=()=>(n.sides||[])[seat]||{};
if(spec){
const cur=(sdOf().counters||{})[uid]||{};
const sides=(n.sides||[]).slice();
sides[seat]=Object.assign({},sides[seat],{counters:Object.assign({},sdOf().counters,
{[uid]:Object.assign({},cur,{[spec.kind]:(cur[spec.kind]||0)+(spec.n||1)})})});
n=Object.assign({},n,{sides});
if(spec.kind==="pow")hear({k:"ctr",uid,by:actorOf(n),src:(cs&&src)||card.name,n:spec.n||1});
n=L(n,`${card.name} enters with ${(spec.n||1)> 1?spec.n + " " + spec.label + " counters":"a " + spec.label + " counter"}.`);
}
const cr=P.crankCost(card);
if(cr&&((sdOf().counters||{})[uid]||{})[cr.kind]>=cr.n)
n.promptQ=[...(n.promptQ||[]),{
tag:"pay",side:seat,src:card.name,cost:0,avail:0,
ops:cr.ops,spendCtr:{uid,kind:cr.kind,n:cr.n},
title:`Crank ${card.name}?`,
hint:`Take a ${cr.kind} counter off it and gain an action point. Keep the counter, and it stays a turn longer.`}];
return n;
}





function sweepEmpty(s,seat){
const sw=sweepArena(s,seat,"empty");
let n=sw.game;
for(const m of sw.msgs)n=L(n,m);
if(sw.ops&&sw.ops.length)n=runOps(n,sw.ops,sw.src||sw.fired.join(", "));
return n;
}






























function settleLateGa(s){
if(!s._gaGrant)return s;
let n={...s};delete n._gaGrant;
actMut(n).ap=act(n).ap + 1;
if(n.chain&&n.chain.length)
n.chain=n.chain.map((l,i)=> i===n.chain.length - 1?{...l,ga:true}:l);


const by=typeof s._gaGrant==="string"&&s._gaGrant?s._gaGrant:"The attack";
return L(n,`${by}: go again — an action point gained, because it was granted after the attack resolved (CR 5.3.5).`);
}

















function dealtX(op,dealt){
return op&&op[1]==="dealt"?[op[0],Math.max(0,dealt||0),...op.slice(2)]:op;
}
function settleWayRider(s,R,through){
if(!R)return s;
const was=actorOf(s);
let n={...s,actor:R.seat};
const dealt=Math.max(0,through||0);
for(const{cond,op}of(R.conds||[])){
if(!thisWayMet(cond,{dmg:dealt,fused:R.fused})){n=L(n,wayMissLine(R.card,cond));continue;}
if(op[0]==="ga"){
const pd=n.pend;
if(pd&&pd.card&&pd.card.name===R.card&&pd.by===R.seat)n={...n,pend:{...pd,ga:true}};
else actMut(n).ap=act(n).ap + 1;
n=L(n,`${R.card}: its damage landed — go again.`);
}
else n=runOps(n,[dealtX(op,dealt)],R.card);
}
if(R.tapSpec&&dealt > 0&&!act(n).heroTapped)
n={...n,promptQ:[...(n.promptQ||[]),R.tapSpec]};
return{...n,actor:was};
}


















function queueDiscard(s,seat,want,src,rest,self){
const who=(s.sides||[])[seat]||{};
let n={...s,promptQ:[...(s.promptQ||[]),{
tag:"pick",side:seat,src,zone:"hand",to:"grave",min:want,max:want,
title:want===1?"Discard a card":"Discard " + want + " cards",
hint:want===1?"The choice is yours.":"The choice of cards is yours.",
discard:{by:actorOf(s),self:!!self,rest:rest||[],conds:[],costRider:null}}]};
n._discDeferred=(n._discDeferred||0)+ 1;





return L(n,`${sv(who,"choose")} ${want===1?"a card":want + " cards"} to discard for ${src}.`);
}



function attachDiscardRider(s,src,by,patch){
const q=s.promptQ||[];
for(let i=q.length - 1;i >=0;i--){
const sp2=q[i];
if(!(sp2&&sp2.tag==="pick"&&sp2.discard&&sp2.src===src&&sp2.discard.by===by))continue;
const D=sp2.discard;
const next={...D,conds:[...D.conds,...(patch.conds||[])],
costRider:patch.costRider||D.costRider};
return{...s,promptQ:q.map((x,j)=> j===i?{...x,discard:next}:x)};
}
return null;
}
function discardChosen(s,seat,cards,src){
if(!cards||!cards.length)return s;
const was=actorOf(s);
let n={...s,actor:seat};
const ids=new Set(cards.map(c=> c.uid));
actMut(n).hand=(act(n).hand||[]).filter(c=> !ids.has(c.uid));
actMut(n).grave=[...gyDisc(n.turn,...cards),...(act(n).grave||[]).filter(c=> !ids.has(c.uid))];
n=L(n,`${src}: ${sv(act(n),"discard")} ${cards.map(c=> c.name).join(", ")} — ${act(n).hand.length} left in hand.`);
n=afterDiscard(n,cards,{random:false});
return{...n,actor:was};
}




function settleCostRider(s,src,cr,took){
let n=s;
const hit=took.some(c=> P.printedKw(c,cr.kw));
if(!took.length)return L(n,`${src}: nothing was spent — the bonus does not apply.`);
if(!hit)return L(n,`${src}: ${took.map(c=>c.name).join(", ")} has no ${cr.kw} — no bonus.`);
n=L(n,`${src}: ${took.map(c=>c.name).join(", ")} has ${cr.kw} — the bonus is live.`);
const dbuff=defBuffOf(cr.ops);
if(dbuff){
const dsrc=defenderByUid(act(n),cr.uid);
if(dsrc)n=applyDefMod(n,actorOf(n),dsrc,dbuff,src);
}
const rest=(cr.ops||[]).filter(o=> o[0]!=="defBuff");
if(rest.length)n=runOps(n,rest,src);
return n;
}

function settleDiscardRider(s,D,got,src){
let n=s;
const trace=D.self?{disc:got}:{took:got};
if(D.self)n._costWay=[...got];
if((D.rest||[]).length)n=runOps(n,D.rest,src);
for(const{cond,op}of(D.conds||[])){
if(!thisWayMet(cond,trace)){n=L(n,wayMissLine(src,cond));continue;}
if(op[0]==="ga")n._gaGrant=src||true;
else n=runOps(n,[op],src);
}
if(D.costRider)n=settleCostRider(n,src,D.costRider,got);
if(n._gaGrant){


if(n.pend&&n.pend.by===actorOf(n)&&n.pend.dealt==null){
n={...n,pend:{...n.pend,ga:true}};delete n._gaGrant;
n=L(n,`${src}: go again.`);
}else n=settleLateGa(n);
}
return n;
}

const afterDiscard=(s,taken,opts)=>{
let n=s;
const b=bAct(n);
const big=taken.some(c=> pow6(c,b));
const atRandom=!!(opts&&opts.random);




























if(atRandom)
n=offerPayCost(n,"discardRandom",
px=> taken.some(c=> zonePow(c,b)>=px.trigN));

if(!b||!b.mightOnFirst6Discard)return n;







if(n.turnPlayer !=null&&n.turnPlayer !==actorOf(n))return n;
if(n.phase !=="action")return n;
if(act(n).hist&&act(n).hist.might6)return n;
if(!big)return n;
actMut(n).hist={...act(n).hist,might6:1};


n=L(n,`${heroAbilityName(n)}: the first card with 6 or more {p} ${mid(sv(act(n),"have"))} discarded this action phase makes a Might token.`);
return runOps(n,[["token","Might",1,"self"]],"Kayo");
};



































const heroAbilityName=n=>{
const b=bAct(n)||{};
const nm=String((b.HZOOM&&b.HZOOM.name)||"The hero").split(",")[0];
return `${G.spName(nm)} hero ability`;
};
























const soulEntered=(n,cards)=>{
const t=(bAct(n)||{}).soulNamedTrig;
if(!t||!t.named||!Array.isArray(t.ops)||n.phase !=="action")return n;
const src=heroAbilityName(n);
for(const c of cards||[]){
if(!c||!P.qualMatches({named:t.named.toLowerCase()},c))continue;
n=L(n,`${src}: ${c.name} went into the soul during an action phase.`);
n=runOps(n,t.ops,src);
}
return n;
};
const runesMade=(n,count)=>{
if(!(count > 0))return n;
actMut(n).hist={...act(n).hist,runes:(act(n).hist.runes||0)+ count};
const b=bAct(n);
if(!b||!b.runeBanish)return n;
const src=heroAbilityName(n);
n=runOps(n,[["banTop",b.runeBanish]],src);
if(b.runeTraverse&&(act(n).hist.runes||0)>=b.runeTraverse){
n=L(n,`${src}: ${act(n).hist.runes} Runechants created this turn.`);
n=runOps(n,[["traverse"]],src);
}
return n;
};





const gaSourceName=card=>{
const nm=String((card&&card.name)||"");
if(/ — hero power$/.test(nm))
return `${G.spName(nm.replace(/ — hero power$/,"").split(",")[0])} hero ability`;
return nm.replace(/ — ability$/,"")||"The card";
};

const briarEarth=(s,heroHit)=>{
let n={...s};
const b=bAct(n);
if(!b||!b.earthOnFirstHeroDmg)return n;
if(!heroHit)return n;
if(n.pend&&n.pend.from==="weapon")return n;
if(n.pend&&!isAttack(n.pend.card))return n;
if(act(n).hist&&act(n).hist.briarEarth)return n;
actMut(n).hist={...act(n).hist,briarEarth:1};
n=L(n,`${heroAbilityName(n)}: the first attack action card to land on a hero this turn.`);
return runOps(n,[["token",b.earthOnFirstHeroDmg,1,"self"]],heroAbilityName(n));
};









const briarLightning=(s)=>{
let n={...s};
const b=bAct(n);
if(!b||!b.lightningOnSecondNonAtk)return n;
if((act(n).hist||{}).non !==2)return n;
n=L(n,`${heroAbilityName(n)}: the second non-attack action card this turn.`);
return runOps(n,[["token",b.lightningOnSecondNonAtk,1,"self"]],heroAbilityName(n));
};






















const payAddCost=(n,card,fx)=>{





let pool;
if(fx.addCost.random){
pool=[];
let _h=act(n).hand.map((c2,i2)=>({c2,i2}));
for(let q=0;q<fx.addCost.discard&&_h.length;q++){
const r=rngInt(n.rng,_h.length);n.rng=r.rng;
pool.push(_h[r.v]);_h=_h.filter((_,j)=>j!==r.v);
}
}else{
pool=act(n).hand.map((c2,i2)=>({c2,i2,v:advValue(c2,n,{runeDmg:bAct(n).runeDmg})})).sort((a,b)=>a.v-b.v).slice(0,fx.addCost.discard);
}
const ids=new Set(pool.map(p=>p.i2));


const _bottom=pool.filter(p=>fxParse(p.c2).bottomOnDiscard).map(p=>p.c2);
const _toGrave=pool.filter(p=>!fxParse(p.c2).bottomOnDiscard).map(p=>p.c2);


actMut(n).grave=[...gyDisc(n.turn,..._toGrave),...act(n).grave];
if(_bottom.length){actMut(n).deck=[...act(n).deck,..._bottom];
n=L(n,`${_bottom.map(c=>c.name).join(", ")} reincarnates — bottom of the deck instead of the graveyard.`);}
actMut(n).hand=act(n).hand.filter((_,i2)=>!ids.has(i2));
n._discWay=[...(n._discWay||[]),...pool.map(p=>p.c2)];
n=L(n,`Additional cost — discarded ${pool.map(p=>p.c2.name).join(", ")}${fx.addCost.random?" (at random)":" (lowest value)"}.`);
n=afterDiscard(n,pool.map(p=>p.c2),{random:!!fx.addCost.random});
return{game:n,discarded:pool.map(p=>p.c2)};
};





























































const creditArc=(n,dealer,victim)=>{
const sd=dealer===actorOf(n)?actMut(n):foeMut(n);
sd.hist={...sd.hist,arc:((sd.hist||{}).arc||0)+ 1};
if(victim !=null){
const vd=victim===actorOf(n)?actMut(n):foeMut(n);
vd.hist={...vd.hist,arcTaken:((vd.hist||{}).arcTaken||0)+ 1};
}
return n;
};















const creditHeroDmg=(n,dealer,amount)=>{
if(!((amount|0)> 0)||dealer==null)return n;
const sd=dealer===actorOf(n)?actMut(n):foeMut(n);
sd.hist={...sd.hist,heroDmg:((sd.hist||{}).heroDmg||0)+ 1,dmg:((sd.hist||{}).dmg||0)+ 1};
return n;
};






const creditDmg=(n,dealer,amount)=>{
if(!((amount|0)> 0)||dealer==null)return n;
const sd=dealer===actorOf(n)?actMut(n):foeMut(n);
sd.hist={...sd.hist,dmg:((sd.hist||{}).dmg||0)+ 1};
return n;
};








const noteAttacked=(n,seat)=>{
const sd=seat===actorOf(n)?actMut(n):foeMut(n);
sd.hist={...sd.hist,attacked:((sd.hist||{}).attacked||0)+ 1};
return n;
};





































const preventDamage=(n,seat,amount,srcName,o)=>{
let left=Math.max(0,amount|0);







if(o&&o.unpreventable&&left > 0)
return{game:L(n,`${srcName}: its damage can't be prevented.`),dealt:left,prevented:0};




if(left <=0)return{game:n,dealt:left,prevented:0};
const mut=()=> seat===actorOf(n)?actMut(n):foeMut(n);
let prevented=0;


if(!(o&&o.wards)){


























{
const shields=(n.sides[seat]||{}).wardNext||[];
if(shields.length){
const keep=[],fired=[];
for(const sh of shields){
if(left <=0){keep.push(sh);continue;}
const off=Math.min((sh&&sh.n)||0,left);
left -=off;prevented +=off;
hear({k:"stop",to:seat,src:(sh&&sh.src)||null,n:off});
n=L(n,`${(sh&&sh.src)||"A prevention"}: ${off} of that damage is prevented`
+(((sh&&sh.n)||0)> off?` — the other ${sh.n - off} it could have stopped is lost with this hit.`:"."));
if(off > 0&&sh.ops&&sh.ops.length)fired.push(sh);
}
mut().wardNext=keep;
if(fired.length){
const prev=actorOf(n);
n=Object.assign({},n,{actor:seat});
for(const sh of fired)n=runOps(n,sh.ops,sh.src||srcName||"prevention");
n=Object.assign({},n,{actor:prev});
}
}
}
if(left <=0)return{game:n,dealt:0,prevented};




















const pool=(n.sides[seat]||{}).ward||0;
if(pool > 0){
const off=Math.min(pool,left);
left -=off;prevented +=off;
hear({k:"stop",to:seat,src:null,pool:"ward",n:off});
mut().ward=pool - off;



mut().wardTurn=Math.min((n.sides[seat]||{}).wardTurn||0,pool - off);
n=L(n,`${srcName||"The attack"}: ward soaks ${off}`
+(pool - off > 0?` (${pool - off} left).`:" and is spent."));


}
}






































const eligible=new Set((o&&o.only||wardBearers(n.sides[seat]||{}).map(x=> x.uid)).map(String));
const picks=(o&&o.picks||[]).map(String);
const live=()=> wardBearers(n.sides[seat]||{}).filter(x=> eligible.has(String(x.uid)));
let bearers=live();
if(o&&o.hold&&bearers.length)return{game:n,dealt:left,prevented,ask:{left,only:null}};
while(left > 0&&bearers.length){
const said=picks.length?picks.shift():null,named=said !=null&&bearers.find(x=> String(x.uid)===said);
if(said !=null&&!named)continue;
if(!named&&o&&o.ask&&wardAsk(n.sides[seat],left,[...eligible]))
return{game:n,dealt:left,prevented,ask:{left,only:[...eligible]}};
const pick=named||wardDefault(bearers,left);
const off=Math.min(pick.ward,left);
left -=off;prevented +=off;
hear({k:"stop",to:seat,src:pick.card.name,n:off});
if(pick.where==="board"){
mut().board=((n.sides[seat]||{}).board||[]).filter(b=> b.uid !==pick.uid);
mut().grave=[...gy(n.turn,pick.card),...((n.sides[seat]||{}).grave||[])];
}else{




mut().gear=((n.sides[seat]||{}).gear||[])
.map(x=> x&&x.uid===pick.uid?{...x,destroyed:true}:x);
}
n=L(n,`${pick.card.name} destroys itself — ward soaks ${off}`
+(pick.ward > off?` of the ${pick.ward} it printed.`:"."));










if(pick.where==="board")n=payLeave(n,pick.card,seat);
eligible.delete(String(pick.uid));
bearers=live();
}

return{game:n,dealt:left,prevented};
};





const waitsOnWard=(n,seat)=> asksWard&&[n.prompt,...(n.promptQ||[])].some(q=> q&&q.ward&&(q.side||0)===seat)
&&wardBearers(n.sides[seat]||{}).length > 0;
const wardWait=(n,seat,src,ward,by,o)=>{
const spec={tag:"pick",side:seat,src,by,ward,wayRider:(o&&o.wayRider)||null};
n.promptQ=o&&o.first?[spec,...(n.promptQ||[])]:[...(n.promptQ||[]),spec];
return n;
};

const plainLands=(n,seat,w,dealt,by,srcName)=>{
const mut=()=> seat===actorOf(n)?actMut(n):foeMut(n);
if(w.kind !=="self")
n=L(n,dealt > 0?`${srcName}: ${dealt} damage.`:`${srcName}: every point of it prevented.`);
hear({k:"dmg",type:"plain",by,to:seat,src:srcName,amount:w.amount,prevented:w.amount - dealt,dealt});
if(dealt > 0)mut().hp -=dealt;
if(w.kind !=="self")return creditHeroDmg(n,by,dealt);
if(dealt > 0){
n=L(n,`${srcName}: ${dealt} damage — ${n.sides[seat].name} to ${n.sides[seat].hp}{h}.`);
return winCheck(n);
}
return L(n,`${srcName}: every point of it prevented.`);
};

const plainHit=(n,seat,v,srcName,kind)=>{
const amount=Math.max(0,v||0),by=actorOf(n),hold=waitsOnWard(n,seat)&&amount > 0;
const pv=preventDamage(n,seat,amount,srcName,{ask:asksWard,picks:[],hold});
if(pv.ask)return wardWait(pv.game,seat,srcName,{kind,amount,left:pv.ask.left,only:pv.ask.only,stopped:0},by);
return plainLands(pv.game,seat,{kind,amount},pv.dealt,by,srcName);
};

const arcaneHit=(n,seat,amount,srcName)=>{
const mut=()=> seat===actorOf(n)?actMut(n):foeMut(n);
const sd=()=> n.sides[seat];
let left=Math.max(0,amount|0);
if(left <=0)return n;

const shield=sd().arcShield||0;
if(shield > 0&&left > 0){
const off=Math.min(shield,left);left -=off;
hear({k:"stop",to:seat,src:null,pool:"arcShield",n:off});
n=L(n,`${srcName}: arcane shield turns ${off} of it aside (it stands against every source).`);
}
const pool=sd().awd||0;
if(pool > 0&&left > 0){
const off=Math.min(pool,left);left -=off;
hear({k:"stop",to:seat,src:null,pool:"awd",n:off});
mut().awd=pool - off;
mut().awdTurn=Math.min(sd().awdTurn||0,pool - off);
n=L(n,`${srcName}: arcane ward soaks ${off}${pool-off>0?` (${pool-off} left)`:" and is spent"}.`);
}




















if(left > 0){
const pv=preventDamage(n,seat,left,srcName,{ask:asksWard,hold:waitsOnWard(n,seat)});
n=pv.game;left=pv.dealt;
if(pv.ask){
n=wardWait(n,seat,srcName,{kind:"arcane",amount:Math.max(0,amount|0),left:pv.ask.left,only:pv.ask.only,stopped:0},1-seat);
n._dmgDeferred=(n._dmgDeferred||0)+ 1;
hear({k:"wait",by:1-seat,to:seat,src:srcName,amount:Math.max(0,amount|0),left:pv.ask.left});
return n;
}
}








const soaks=P.arcaneSoaks(sd(),{links:P.linksControlled(n,seat)});
if(left > 0&&soaks.length){










const spec={tag:"soak",side:seat,src:srcName,amount:left,options:soaks,by:1-seat};
if(buildPrompt(n,spec)){
n.promptQ=[...(n.promptQ||[]),spec];



n._dmgDeferred=(n._dmgDeferred||0)+ 1;
hear({k:"wait",by:1-seat,to:seat,src:srcName,amount:Math.max(0,amount|0),left});
return n;
}
}
hear({k:"dmg",type:"arcane",by:1-seat,to:seat,src:srcName,amount:Math.max(0,amount|0),prevented:Math.max(0,amount|0)-left,dealt:left});
if(left > 0){
mut().hp -=left;
n=creditArc(n,1 - seat,seat);
n=creditHeroDmg(n,1 - seat,left);




n._dmgWay=(n._dmgWay||0)+ left;
n=L(n,`${srcName}: ${left} arcane damage.`);
}else{



n=L(n,`${srcName}: every point of it prevented.`);
}
return n;
};








const arcaneAlly=(n,tg,amount,srcName)=>{
const left=Math.max(0,amount|0);
const sd=n.sides[tg.side]||{};
const dying=(sd.board||[]).find(b=> b&&b.uid===tg.uid);
if(!dying)return L(n,`${srcName}: its target is no longer there — the arcane damage does nothing.`);
if(left <=0)return n;
hear({k:"ally",type:"arcane",by:actorOf(n),to:tg.side,src:srcName,dealt:left});
const out=G.damageAlly(n,tg.side,tg.uid,left,{ceases:c=> P.ceasesToExist(c)});
n=out.game;
n=L(n,`${srcName}: ${left} arcane damage to ${dying.card.name}.`);
(out.msgs||[]).forEach(m=>{n=L(n,m);});
n=creditArc(n,actorOf(n),null);
n=creditDmg(n,actorOf(n),left);
n._dmgWay=(n._dmgWay||0)+ left;
n._dmgWayAlly=true;
if(out.killed){
n.sides=n.sides.map((x,i)=> i !==tg.side?x:{...x,grave:(x.grave||[]).map(c=> c._gy==null?{...c,_gy:n.turn}:c)});
n=allyDeath(n,dying.card,tg.side,false).game;
}
return n;
};




































const fileDestroyed=(s,entries,seat)=>{
const list=(entries||[]).filter(b=> b&&b.card);
if(!list.length)return s;
const sides=s.sides.slice();
for(const b of list){
const home=(b.owner !=null&&b.owner !==seat)?b.owner:seat;
const filed=gy(s.turn,b.card).map(c=>{const o={...c};delete o._owner;return o;});
if(filed.length)sides[home]={...sides[home],grave:[...filed,...(sides[home].grave||[])]};
}
return{...s,sides};
};
const payDestroyed=(s,cards,seat)=>{
let n=s;
for(const card of(cards||[])){
const ops=(card&&P.fxParse(card).onDestroy)||[];
if(!ops.length)continue;
const was=actorOf(n);
n={...n,actor:seat};
n=L(n,card.name + " is destroyed — and it pays out.");
n=runOps(n,ops,card.name);
n={...n,actor:was};
}
return n;
};









const spectraStrike=(s,seat,uid,srcName)=>{
const b=((s.sides[seat]||{}).board||[]).find(x=> x&&x.uid===uid);
if(!b||!b.card)return s;
const sides=s.sides.slice();
sides[seat]={...sides[seat],board:(sides[seat].board||[]).filter(x=> x !==b)};
let n=L({...s,sides},`${b.card.name} has spectra — it is destroyed the moment ${srcName} targets it.`);
n=fileDestroyed(n,[b],seat);
return payDestroyed(n,[b.card],seat);
};










const awaken=(s,seat,uid,srcName)=>{
const b=((s.sides[seat]||{}).board||[]).find(x=> x&&x.uid===uid);
if(!b||!b.card||b.card._front)return L(s,`${srcName}: the awaken fails — that card has no face to turn.`);
const back=BD.flipBackOf(db,b.card.name);
const rec=back?resolveEntry(db,{name:back.n,p:0,code:null,q:1}):null;
if(!rec||!rec.resolved)return L(s,`${srcName}: the awaken fails — ${b.card.name} is not double-faced.`);
const ty=rec.ty||[];
const card=Object.assign({},rec,{uid:b.uid,tt:ty.join(" "),_front:b.card});
const kind=ty.some(t=> /^ally$/i.test(String(t)))?"ally":(P.fxParse(card).perm||"permanent");
const was=actorOf(s);
let n={...s,actor:seat};
actMut(n).board=(act(n).board||[]).map(x=> x&&x.uid===uid
?Object.assign({},x,{card,kind,spent:false,life:undefined}):x);
n=L(n,`${srcName}: ${b.card.name} awakens — it is ${card.name} now.`);
const ops=P.fxParse(card).onAwaken||[];
if(ops.length)n=runOps(n,ops,card.name);
return{...n,actor:was};
};
const payLeave=(s,card,seat)=>{
const pay=leavePayout(card,(s.sides||[])[seat]);
if(!pay.length)return s;
const was=actorOf(s);
let n={...s,actor:seat};
n=L(n,card.name + " leaves the arena — and it pays out.");
n=runOps(n,pay,card.name);
return{...n,actor:was};
};






























const creditCharge=(s,picked)=>{
let n=s;
actMut(n).hist={...act(n).hist,charged:(act(n).hist.charged||0)+1};
n=L(n,`${sv(act(n),"charge")} ${picked.name} into ${sp(act(n))} soul (Charge).`);
const _cs=fxParse(picked).chargeSoul;
if(_cs&&_cs.length)n=runOps(n,_cs,picked.name);
return n;
};





const runOps=(s,ops,srcName,srcCard)=>{
let n={...s};




let _halt=false;


const _one=(op,_oi)=>{
const[k,v]=op;





if(k==="draw"){const take=act(n).deck.slice(0,v);actMut(n).hand=[...act(n).hand,...take];actMut(n).deck=act(n).deck.slice(v);if(take.length)n=L(n,`Drew ${take.length}.`);}









else if(k==="discardRandom"){
const taken=[];
for(let i=0;i<Math.max(1,v);i++){
const h=P.handFree(act(n));
if(!h.length)break;
const r=rngInt(n.rng,h.length);n.rng=r.rng;
const lost=h[r.v];
taken.push(lost);
actMut(n).hand=act(n).hand.filter(c=>c!==lost);
}
if(!taken.length){n=L(n,`${srcName}: ${sp(act(n))} hand is empty — nothing to discard.`);return;}









const bottom=taken.filter(c=>fxParse(c).bottomOnDiscard);
const toGrave=taken.filter(c=>!fxParse(c).bottomOnDiscard);
if(toGrave.length)actMut(n).grave=[...gyDisc(n.turn,...toGrave),...act(n).grave];
if(bottom.length){


actMut(n).deck=[...act(n).deck,...bottom.map(c=>G.markKnown(c,"_kb"))];
n=L(n,`${bottom.map(c=>c.name).join(", ")} was discarded at random — it goes to the bottom of the deck instead.`);
}
n._discWay=[...(n._discWay||[]),...taken];
n=L(n,`${srcName}: discarded ${taken.map(c=>c.name+" ("+zonePow(c,bAct(n))+"{p})").join(", ")} at random.`);
n=afterDiscard(n,taken,{random:true});
}






















else if(k==="payOr"){
n.promptQ=[...(n.promptQ||[]),{
tag:"pay",side:1-actorOf(n),src:srcName,cost:v,
ops:[],elseOps:op[2]||[],
title:`Pay ${v} to stop ${srcName}?`,
hint:"Unless it is paid, the effect printed on the card happens."}];
}



else if(k==="selfDiscard"&&P.handFree(act(n)).length > Math.max(1,v)){









n=queueDiscard(n,actorOf(n),Math.max(1,v),srcName,ops.slice(_oi + 1),true);
_halt=true;
}
else if(k==="selfDiscard"){
const take=P.handFree(act(n)).slice(-Math.max(1,v));
if(!take.length)n=L(n,`${srcName}: ${sp(act(n))} hand is already empty.`);
else{
actMut(n).hand=act(n).hand.filter(c=> take.indexOf(c)< 0);
actMut(n).grave=[...gyDisc(n.turn,...take),...act(n).grave];












n._discWay=[...(n._discWay||[]),...take];




n._costWay=[...(n._costWay||[]),...take];










const _dv=isSecondPerson(act(n).name)?"discard":"discards";
n=L(n,`${srcName}: ${act(n).name} ${_dv} ${take.map(c=>c.name).join(", ")} — ${act(n).hand.length} left in hand.`);


















n=afterDiscard(n,take,{random:false});
}
}













else if(k==="foeNextTurn"){
foeMut(n).nextTurn=[...(foe(n).nextTurn||[]),{kind:v,amt:op[2]||0,ready:false}];hear({k:"curse",to:1-actorOf(n),src:srcName,kind:v});



if(v==="halveBase"){
const fs=foeMut(n);
Object.assign(fs,restampHalving(fs));
n=L(n,`${srcName}: the base power and defence of ${sp(foe(n))} attack action cards are halved, rounded up, until the end of their next turn.`);
}else
n=L(n,`${srcName}: ${sv(foe(n),"feel")} it next turn.`);
}






else if(k==="foeHandToDeck"&&P.handFree(foe(n)).length > 1){
n={...n,promptQ:[...(n.promptQ||[]),{
tag:"pick",side:1 - actorOf(n),src:srcName,zone:"hand",to:"deckTop",min:1,max:1,
title:"Put a card from hand on top of the deck",
hint:"The choice is yours. It is the next card drawn."}]};
n=L(n,`${sv(foe(n),"choose")} a card to put back on top of the deck for ${srcName}.`);
}






else if(k==="foeHandToDeck"){
const _fh=P.handFree(foe(n));
if(!_fh.length){n=L(n,`${srcName}: ${sp(foe(n))} hand is empty.`);return;}
const top=_fh[_fh.length-1];
foeMut(n).hand=foe(n).hand.filter(c=> c !==top);

if(P.deckTopTo(n)==="deckBottom"){
foeMut(n).deck=[...foe(n).deck,top];
n=L(n,`${srcName}: a card is forced from ${sp(foe(n))} hand — and nothing may be put on top of a deck this turn, so it goes to the bottom.`);
}else{
foeMut(n).deck=[top,...foe(n).deck];

n=L(n,`${srcName}: a card is forced from ${sp(foe(n))} hand back on top of their deck.`);
}
}
else if(k==="foeGearDef"){



const live=(foe(n).gear||[]).filter(g=> g&&!g.destroyed&&(g.curDef !=null?g.curDef:g.def)> 0);
if(!live.length){n=L(n,`${srcName}: ${foe(n).name} has no equipment left to weaken.`);return;}
const worst=live.slice().sort((a,b)=>((b.curDef!=null?b.curDef:b.def)||0)-((a.curDef!=null?a.curDef:a.def)||0))[0];







foeMut(n).gear=foe(n).gear.map(g=> g&&g.uid===worst.uid
?{...g,curDef:Math.max(0,((g.curDef!=null?g.curDef:g.def)||0)+ v)}:g);
n=L(n,`${srcName}: ${worst.name} takes a ${v}{d} counter.`);
}














else if(k==="foeArsDestroy"){
if(!foe(n).arsenal){n=L(n,`${srcName}: ${sp(foe(n))} arsenal is empty.`);return;}
if(op[2]!=null){
const want={dr:isDR}[op[2]];
if(!want){n=L(n,`${srcName}: the printed restriction cannot be read — nothing is destroyed.`);return;}
if(!want(foe(n).arsenal)){
n=L(n,`${srcName}: ${foe(n).arsenal.name} is not what the card names — it survives.`);
return;
}
}
const a=foe(n).arsenal;
foeMut(n).arsenal=null;
foeMut(n).grave=[...gy(n.turn,a),...foe(n).grave];




n._tookWay=[...(n._tookWay||[]),a];
n=L(n,`${srcName}: ${a.name} is destroyed in ${sp(foe(n))} arsenal.`);
}























else if(k==="foeArsUp"){
const cur=foe(n).arsenal;
if(!cur){n=L(n,`${srcName}: ${sp(foe(n))} arsenal is empty — nothing to turn.`);return;}
if(cur._faceUp){n=L(n,`${srcName}: ${cur.name} is already face up in ${sp(foe(n))} arsenal.`);return;}
const was=actorOf(n);
n={...n,actor:1 - was};
n=faceUpArsenal(n,[],srcName,"arsenal");
n={...n,actor:was};
}













else if(k==="foeArsBanish"){
if(!foe(n).arsenal){n=L(n,`${srcName}: ${sp(foe(n))} arsenal is empty.`);return;}
const a=foe(n).arsenal;
foeMut(n).arsenal=null;
foeMut(n).banish=[a,...foe(n).banish];
n._tookWay=[...(n._tookWay||[]),a];
n=L(n,`${srcName}: ${a.name} is banished out of ${sp(foe(n))} arsenal — not the graveyard, so nothing fetches it back.`);
}










else if(k==="foeDeckDestroy"){
const take=foe(n).deck.slice(0,Math.max(1,v));
if(!take.length){n=L(n,`${srcName}: ${foe(n).name} has no deck left to destroy from.`);return;}
foeMut(n).deck=foe(n).deck.slice(take.length);
foeMut(n).grave=[...gy(n.turn,...take),...foe(n).grave];
n._tookWay=[...(n._tookWay||[]),...take];
n=L(n,`${srcName}: ${take.map(c=>c.name).join(", ")} destroyed off the top of ${sp(foe(n))} deck.`);
}
else if(k==="foeArsBottom"){
if(!foe(n).arsenal){n=L(n,`${srcName}: ${sp(foe(n))} arsenal is empty.`);return;}
const a=foe(n).arsenal;
foeMut(n).arsenal=null;
foeMut(n).deck=[...foe(n).deck,a];


n=L(n,`${srcName}: ${a._faceUp?a.name:"the face-down arsenal card"} goes to the bottom of ${sp(foe(n))} deck.`);
}

















else if(k==="arsCycle"){
const grant=v||null;
const out=act(n).arsenal;
if(!out){n=L(n,`${srcName}: the arsenal is empty — nothing to cycle.`);return;}
actMut(n).arsenal=null;
actMut(n).deck=[...act(n).deck,out];









n=L(n,`${act(n).name}: ${srcName} — ${out._faceUp?out.name:"the face-down arsenal card"} goes to the bottom of the deck.`);
if(!act(n).deck.length){n=L(n,`${srcName}: the deck is empty — nothing comes back.`);return;}
const top=act(n).deck[0];
actMut(n).deck=act(n).deck.slice(1);
actMut(n).arsenal=top;



n=faceUpArsenal(n,[],srcName,"deck");
n=applyArsGrant(n,grant,srcName);
}





















else if(k==="arsTurn"){
const cur=act(n).arsenal;
if(!cur){n=L(n,`${srcName}: the arsenal is empty — nothing to turn.`);return;}
if(cur._faceUp){n=L(n,`${srcName}: ${cur.name} is already face up.`);return;}
n=faceUpArsenal(n,[],srcName,"arsenal");
n=applyArsGrant(n,v||null,srcName);
}
else if(k==="allArsBottom"){



let moved=0;
for(const i of[0,1]){
const sd=n.sides[i];if(!sd||!sd.arsenal)continue;
const a=sd.arsenal;moved++;
n={...n,sides:n.sides.map((x,ix)=> ix!==i?x:{...x,arsenal:null,deck:[...x.deck,a]})};
}
n=L(n,moved?`${srcName}: ${moved} arsenal card${moved>1?"s go":" goes"} to the bottom of the deck.`
:`${srcName}: every arsenal is already empty.`);
}
else if(k==="destroyFoeToken"){
const want=norm(String(v||""));
const hit=(foe(n).board||[]).find(b=> b&&b.card&&norm(b.card.name)===want);
if(!hit){n=L(n,`${srcName}: ${sv(foe(n),"control")} no ${v}.`);return;}
foeMut(n).board=foe(n).board.filter(b=> b !==hit);
foeMut(n).grave=[...gy(n.turn,hit.card),...foe(n).grave];
n=L(n,`${srcName}: ${hit.card.name} is destroyed.`);
n=payLeave(n,hit.card,1 - actorOf(n));
}
else if(k==="foeDiscard"&&P.handFree(foe(n)).length > Math.max(1,v)){




n=queueDiscard(n,1 - actorOf(n),Math.max(1,v),srcName,ops.slice(_oi + 1),false);
_halt=true;
}





else if(k==="foeDiscard"){
const take=P.handFree(foe(n)).slice(-Math.max(1,v));
if(!take.length)n=L(n,`${srcName}: ${sp(foe(n))} hand is already empty.`);
else{
foeMut(n).hand=foe(n).hand.filter(c=> take.indexOf(c)< 0);




foeMut(n).grave=[...gyDisc(n.turn,...take),...foe(n).grave];







n._tookWay=[...(n._tookWay||[]),...take];
n=L(n,`${srcName}: ${sv(foe(n),"discard")} ${take.map(c=>c.name).join(", ")} — ${foe(n).hand.length} left in hand.`);
}
}















else if(k==="foeDiscardUnlessReveal"){
const dmg=n.lastDmg||0;
const esc=P.handFree(foe(n)).find(c=> zonePow(c,bFoe(n))> dmg);
if(esc){


foeMut(n).hand=foe(n).hand.map(c=> c===esc?G.markKnown(c,"_kh"):c);
n=L(n,`${srcName}: ${sv(foe(n),"reveal")} ${esc.name} (${zonePow(esc,bFoe(n))}{p}, more than the ${dmg} dealt) — no discard.`);
return;
}



if(P.handFree(foe(n)).length > Math.max(1,v)){
n=L(n,`${srcName}: nothing in ${sp(foe(n))} hand beats the ${dmg} dealt.`);
n=queueDiscard(n,1 - actorOf(n),Math.max(1,v),srcName,ops.slice(_oi + 1),false);
_halt=true;
return;
}
const take=P.handFree(foe(n)).slice(-Math.max(1,v));
if(!take.length){n=L(n,`${srcName}: ${sp(foe(n))} hand is already empty.`);return;}
foeMut(n).hand=foe(n).hand.filter(c=> take.indexOf(c)< 0);
foeMut(n).grave=[...gyDisc(n.turn,...take),...foe(n).grave];
n=L(n,`${srcName}: nothing in ${sp(foe(n))} hand beats the ${dmg} dealt — discards ${take.map(c=>c.name).join(", ")}.`);
}




else if(k==="foeBanish"&&P.handFree(foe(n)).length > Math.max(1,v)){
const want=Math.max(1,v);
n={...n,promptQ:[...(n.promptQ||[]),{
tag:"pick",side:1 - actorOf(n),src:srcName,zone:"hand",to:"banish",min:want,max:want,
title:want===1?"Banish a card from hand":"Banish " + want + " cards from hand",
hint:want===1?"The choice is yours.":"The choice of cards is yours."}]};
n=L(n,`${sv(foe(n),"choose")} ${want===1?"a card":want + " cards"} to banish for ${srcName}.`);
}



else if(k==="foeBanish"){
const take=P.handFree(foe(n)).slice(-Math.max(1,v));
if(!take.length)n=L(n,`${srcName}: ${sp(foe(n))} hand is already empty.`);
else{
foeMut(n).hand=foe(n).hand.filter(c=> take.indexOf(c)< 0);
foeMut(n).banish=[...take,...foe(n).banish];
n=L(n,`${srcName}: ${sv(foe(n),"banish")} ${take.map(c=>c.name).join(", ")} — ${foe(n).hand.length} left in hand.`);
}
}














else if(k==="res"){actMut(n).res+=v;n=L(n,`+${v} resource.`);}


else if(k==="ap"){



const offPhase=(n.turnPlayer !=null&&n.actor !=null&&n.turnPlayer !==n.actor)||n.phase==="start"||n.phase==="end";
if(offPhase){n=L(n,`${srcName}: it is not ${sp(act(n))} action phase — no action point.`);return;}
actMut(n).ap+=v;n=L(n,`+${v} action point${v>1?"s":""} — the turn stretches.`);}



else if(k==="life"){

if(act(n).lifeLock&&lifeAhead(act(n),foe(n))){n=L(n,`${srcName}: ${sv(act(n),"are")} ahead on life — the gain fizzles.`);return;}



actMut(n).hp+=v;hear({k:"gain",to:actorOf(n),src:srcName,n:v});n=L(n,`+${v} life.`);
}













else if(k==="arcane"){const total=v+act(n).amp;if(act(n).amp)hear({k:"amped",by:actorOf(n),src:srcName,n:act(n).amp});actMut(n).amp=0;


const tg=op[2]==="any"&&n._arcTgt&&n._arcTgt.kind==="ally"?n._arcTgt:null;
if(tg){n._arcTgt=null;n=arcaneAlly(n,tg,total,srcName);}
else n=arcaneHit(n,1-actorOf(n),total,srcName);}




else if(k==="arcaneCount"){
const who=v&&v.side==="self"?act(n):foe(n);
const cnt=(who.board||[]).filter(b=> b&&b.card&&b.card.name===(v&&v.name)).length;
if(!cnt){n=L(n,`${srcName}: ${who.name} controls no ${v&&v.name} — no arcane is dealt.`);return;}
n=L(n,`${srcName}: ${cnt} ${v.name}${cnt===1?"":"s"} under ${who.name}'s control.`);
n=runOps(n,[["arcane",cnt]],srcName,srcCard);
}






else if(k==="arcTaken"){
hear({k:"took",by:op[3],to:actorOf(n),src:op[2]||srcName,n:Math.max(0,v||0),stopped:op[4]||0});
if(v>0){
actMut(n).hp -=v;







if(op[3]!=null)n=creditArc(n,op[3],actorOf(n));
if(op[3]!=null)n=creditHeroDmg(n,op[3],v);
n=L(n,`${op[2]||srcName}: ${v} arcane damage lands on ${act(n).name}.`);
}
else n=L(n,`${op[2]||srcName}: all of it soaked — no damage.`);
}



else if(k==="warded"){
const w=op[2]||{},src=op[3]||srcName,by=op[4],rider=op[5]||null,seat=actorOf(n);
if(w.kind==="strike"){if(n.pend)n.pend={...n.pend,wards:[...(n.pend.wards||[]),v]};return;}
const pv=preventDamage(n,seat,w.left,src,{wards:true,ask:asksWard,only:w.only,picks:v !=null?[v]:[]});
const next={...w,left:pv.dealt,only:pv.ask?pv.ask.only:w.only,stopped:(w.stopped||0)+ pv.prevented};
n=pv.game;
if(pv.ask){n=wardWait(n,seat,src,next,by,{first:true,wayRider:rider});return;}
if(w.kind !=="arcane"){n=plainLands(n,seat,w,pv.dealt,by,src);return;}
const soaks=P.arcaneSoaks(act(n),{links:P.linksControlled(n,seat)});
const spec={tag:"soak",side:seat,src,amount:pv.dealt,options:soaks,by,wayRider:rider,stopped:next.stopped};
if(pv.dealt > 0&&soaks.length&&buildPrompt(n,spec)){n.promptQ=[spec,...(n.promptQ||[])];return;}
n=runOps(n,[["arcTaken",pv.dealt,src,by,next.stopped]],src);
if(rider)n=settleWayRider(n,rider,pv.dealt);
}
else if(k==="buffNext"){






















if(op[2]||op[3]){
actMut(n).buffQ=[...(act(n).buffQ||[]),
Object.assign({amt:v,q:op[2]||null,rider:op[3]||null},op[4]?{once:true}:{},
op[3]&&(op[3].noDrx||(op[3].onHit||[]).length||(op[3].onHitHero||[]).length)&&srcName?{src:srcName}:{})];
hear({k:"grant",by:actorOf(n),src:srcName,e:act(n).buffQ[act(n).buffQ.length-1]});
const who=op[2]?P.qualLabel(op[2],{colour:false}).replace(/^an? /,""):"attack";
const hue=P.qualColour(op[2]);
n=L(n,`Next ${who}${v?" +" + v:""}${hue?" if it is " + hue:""}${riderWords(op[3])}.`);}
else{actMut(n).buffNext+=v;hear({k:"next",to:actorOf(n),by:actorOf(n),src:srcName,n:v});n=L(n,`Next attack +${v}.`);}
}











else if(k==="hitNext"){
const ops=Array.isArray(v)?v:[];
if(ops.length){
actMut(n).hitNext=[...(act(n).hitNext||[]),{ops,heroOnly:!!op[2],src:srcName}];
n=L(n,`${srcName}: the next time ${mid(sv(act(n),"hit"))}${op[2]?" a hero":""} this turn, it pays off.`);
}
}







else if(k==="gainKw"){n._kwGrant=[...(n._kwGrant||[]),String(v).toLowerCase()];
n=L(n,`${srcName} gains ${v}.`);}

else if(k==="destroyGear"){
const g2=(act(n).gear||[]).find(x=>x&&x.uid===v);
if(!g2){n=L(n,`${srcName}: that piece is no longer on the board.`);return;}
actMut(n).gear=act(n).gear.map(x=> x.uid===v?{...x,destroyed:true}:x);
n=L(n,`${g2.name} is destroyed — the cost is paid.`);
}











else if(k==="costOff"){
actMut(n).costOff=[...(act(n).costOff||[]),{amt:v,q:op[2]||null}];

n=L(n,`${act(n).name}: ${theirs(act(n))} next ${P.qualLabel(op[2]||null).replace(/^an? /,"")} costs ${v} less.`);
}










else if(k==="instantNext"){
const iq=op[1]||null;
if(!iq)return;
actMut(n).instantNextQ=[...(act(n).instantNextQ||[]),iq];
hear({k:"grant",by:actorOf(n),src:srcName,e:iq});

n=L(n,`${act(n).name}: ${theirs(act(n))} next ${P.qualLabel(iq.q).replace(/^an? /,"")} may be played at instant speed`
+(iq.amp?` and deals +${iq.amp} arcane.`:"."));
}
else if(k==="gaNext"){
const gq=op[1]||null;





const rider=op[2]||null;
if(gq){actMut(n).gaNextQ=[...(act(n).gaNextQ||[]),{q:gq,rider,...(rider&&srcName?{src:srcName}:{})}];
n=L(n,`${srcName||act(n).name}: ${sp(act(n))} next ${P.qualLabel(gq).replace(/^an? /,"")} this turn will carry go again`
+`${riderWords(rider)}.`);}





else{actMut(n).gaNext=true;n=L(n,`${srcName||act(n).name}: ${sp(act(n))} next attack this turn will carry go again.`);}
}








else if(k==="defCapNext"){
const cq=op[2]||null,cnt=op[3]||"hand";
actMut(n).defCapNext=[...(act(n).defCapNext||[]),{n:op[1],count:cnt,q:cq}];




n=L(n,`${srcName}: the next ${P.qualLabel(cq).replace(/^an? /,"")} played this turn can't be defended by more than ${op[1]} ${cnt==="nonBlock"?"non-block":"hand"} card${op[1]===1?"":"s"}.`);
}






else if(k==="runeHitNext"){const many=Math.max(1,v||1);actMut(n).runeHitNext=many;
n=L(n,`${srcName}: ${sp(act(n))} next attack — if it hits, ${many>1?`${many} Runechants are`:"a Runechant is"} forged.`);}



else if(k==="amp"){actMut(n).amp+=v;hear({k:"amp",to:actorOf(n),src:srcName,n:v});n=L(n,`Amp ${v} — next arcane +${v}.`);}
else if(k==="ward"&&op[2]&&op[2].next){







actMut(n).wardNext=[...(act(n).wardNext||[]),
{n:v,src:srcName,ops:(op[2].ops||[]).slice()}];
n=L(n,`${srcName}: the next time ${mid(act(n).name)} would be dealt damage this turn, ${v} of it is prevented.`);
}
else if(k==="ward"){
actMut(n).ward+=v;
hear({k:"pool",to:actorOf(n),src:srcName,pool:"ward",n:v});














if(op[2]&&op[2].until==="turn")actMut(n).wardTurn +=v;
n=L(n,`Ward ${v}.`);





}
else if(k==="awd"){actMut(n).awd+=v;hear({k:"pool",to:actorOf(n),src:srcName,pool:"awd",n:v});
if(op[2]&&op[2].until==="turn")actMut(n).awdTurn +=v;
n=L(n,`Arcane ward ${v} — soaks spells, not fists.`);}
else if(k==="soulSelf"){n._soulSelf=true;}




else if(k==="ga"){n._gaGrant=srcName||true;}
else if(k==="defBuff"){n=L(n,`+${v} defense to the wall.`);}



















else if(k==="atkMinus"){
const hostile=n.pend&&n.pend.by !=null&&n.pend.by !==actorOf(n);
if(hostile){
hear({k:"pump",by:actorOf(n),src:srcName,n:Math.max(0,(n.pend.total||0)- v)-(n.pend.total||0)});
n.pend={...n.pend,total:Math.max(0,(n.pend.total||0)- v)};
n=L(n,`Incoming shaved by ${v} → ${n.pend.total}.`);
}
else if((n.incoming||0)> 0){n.incoming=Math.max(0,n.incoming - v);n=L(n,`Incoming shaved by ${v} → ${n.incoming}.`);}
else n=L(n,`-${v} power — nothing hostile to shave.`);
}
























else if(k==="self"){
if(n.pend&&n.pend.by !=null&&n.pend.by===actorOf(n)){


hear({k:"pump",by:actorOf(n),src:srcName,n:Math.max(0,(n.pend.total||0)+ v)-(n.pend.total||0)});
n.pend={...n.pend,total:Math.max(0,(n.pend.total||0)+ v)};
n=L(n,`${srcName}: ${v < 0?"":"+"}${v} power to the attack → ${n.pend.total}.`);
}
else n=L(n,`${srcName}: ${v < 0?"":"+"}${v} power, but no attack of yours is in flight.`);
}
















else if(k==="piercing"){
if(n.pend&&n.pend.by !=null&&n.pend.by===actorOf(n)){
n.pend={...n.pend,lateOps:[...(n.pend.lateOps||[]),["piercing",v]]};hear({k:"pierce",src:srcName,n:v});
n=L(n,`${srcName}: ${n.pend.card.name} has piercing ${v} — +${v} power if an equipment blocks.`);
}
else n=L(n,`${srcName}: piercing ${v}, but ${mid(sv(act(n),"have"))} no attack in flight.`);
}
else if(k==="soulSpend"){
if((act(n).soul||[]).length >=v){n=banishFromSoul(n,v);n=L(n,`${v} banished from the soul.`);n=runOps(n,op[2]||[],srcName);}
else n=L(n,`Needs ${v} soul — ${sv(act(n),"have")} ${(act(n).soul||[]).length}.`);
}
else if(k==="rune"){n=mkRune(n,v);n=L(n,`+${v} Runechant${v>1?"s":""} — ${runeCount(act(n))} on the board.`);n=runesMade(n,v);}





























else if(k==="equipTok"){
let rec=resolveEntry(db,{name:v,p:0,code:null,q:1});
if(!rec.resolved){n=L(n,`${srcName}: no card named "${v}" in the database — nothing equipped.`);return;}
if(rec.dbName)rec={...rec,name:rec.dbName};










if(!/\b(weapon|equipment)\b/i.test(rec.tt||"")){
n=L(n,`${srcName}: ${rec.name} is not equipment — there is nowhere to equip it.`);
return;
}
const _why=G.equipWhy(act(n).gear||[],rec);
if(_why){
n=L(n,`${act(n).name}: ${_why==="no free hand"?"no free hand for " + rec.name:rec.name + " cannot be equipped — " + _why} — it stays unequipped.`);
return;
}
const piece=BD.equipPiece({...rec,uid:"tok"+tokSeq(),used:false});
actMut(n).gear=[...(act(n).gear||[]),piece];
n=L(n,`${rec.name} is equipped${piece.cost !=null?` — ${piece.cost} to activate`:""}.`);
}
















else if(k==="token"){



let rec=resolveEntry(db,{name:v,p:0,code:null,q:1});
if(!rec.resolved){n=L(n,`${srcName}: no card named "${v}" in the database — token not created.`);return;}
const side=op[3]==="foe"?"foe":"self";




if(rec.dbName)rec={...rec,name:rec.dbName};





const where=op[4]||null;
const recip=side==="foe"?foe(n):act(n);
if(where&&where.zone==="exposed"&&!hasExposedZone(recip)){
n=L(n,`${srcName}: ${recip.name} has no exposed armour zone — the ${rec.name} has nowhere to land, and fizzles.`);
return;
}









const _tsd=selfDestructOf(rec);






if(rec.dbName)rec={...rec,name:rec.dbName};














const _q=op[2]==="X"?(Number.isInteger(n._x)?n._x:0):(op[2]||1);
if(!(_q > 0)){n=L(n,`${srcName}: X is 0 — no ${rec.name} is created.`);return;}
op=[op[0],op[1],_q].concat(op.slice(3));
const _tseat=side==="foe"?1 - actorOf(n):actorOf(n),_minted=[];
for(let i=0;i<(op[2]||1);i++){
const tok={...rec,uid:"tok"+tokSeq()};



if(side==="foe")foeMut(n).board=[...(foe(n).board||[]),{card:tok,kind:"token",spent:false,uid:tok.uid,sd:_tsd,madeBy:actorOf(n)}];
else actMut(n).board=[...act(n).board,{card:tok,kind:"token",spent:false,uid:tok.uid,sd:_tsd}];
_minted.push(tok);
}
actMut(n).hist={...act(n).hist,made:(act(n).hist.made||0)+1,


madeNames:[...(act(n).hist.madeNames||[]),norm(rec.name)]};
if(/aura/i.test(rec.tt||""))actMut(n).hist={...act(n).hist,aura:(act(n).hist.aura||0)+1};











const who=sp(side==="foe"?foe(n):act(n));
const _first=clean(rec.tx||"no text").split(". ")[0].replace(/\.\s*$/,"");







const _by=srcName&&srcName !==rec.name?`${srcName}: `:"";
n=L(n,`${_by}${rec.name}${(op[2]||1)>1?` ×${op[2]}`:""} created on ${who} board — ${_first}.`);


if(P.isRunechantCard(rec))n=runesMade(n,op[2]||1);























let _ctr=(where&&where.ctr)||null;
if(_ctr&&where.ctrIf&&where.ctrIf.noOther){
const cls=String(where.ctrIf.noOther).toLowerCase(),made=new Set(_minted.map(t=> t.uid));
const others=((n.sides[_tseat]||{}).board||[]).filter(b=> b&&b.card&&!made.has(b.card.uid)
&&(b.card.ty||[]).some(t=> String(t).toLowerCase()===cls)
&&(b.card.ty||[]).some(t=> String(t).toLowerCase()==="aura"));
if(others.length){
const cw=String(where.ctrIf.noOther);
n=L(n,`${srcName}: ${others[0].card.name} is another ${cw[0].toUpperCase()+ cw.slice(1)} aura — no counters.`);
_ctr=null;
}
}
for(const tok of _minted)n=enterWithCounters(n,tok,tok.uid,_tseat,_ctr,srcName);






}






else if(k==="opt"){










const _then=(op[2]&&op[2].then)||[];
if(!act(n).deck.length){
n=L(n,`${srcName}: deck is empty — nothing to opt.`);
if(_then.length)n=runOps(n,_then,srcName);
return;
}




if(!(typeof v==="number"&&v > 0)){n=L(n,`${srcName}: nothing to opt.`);return;}
const looked=Math.min(v,act(n).deck.length);
n.promptQ=[...(n.promptQ||[]),Object.assign({tag:"opt",side:actorOf(n),n:looked,src:srcName},
_then.length?{ops:_then}:{})];















if(bAct(n).energyOnOpt){
const cur=act(n).counters.hero||{};
actMut(n).counters={...act(n).counters,
hero:{...cur,energy:(cur.energy||0)+ looked}};
n=L(n,`${sv(act(n),"burn")} bright — ${looked} energy counter${looked>1?"s":""} (now ${(cur.energy||0)+looked}).`);
}
}









else if(k==="lookOrder"){
if(!act(n).deck.length){n=L(n,`${srcName}: deck is empty — nothing to look at.`);return;}
const looked=Math.min(v,act(n).deck.length);
n.promptQ=[...(n.promptQ||[]),{tag:"opt",side:actorOf(n),n:looked,keepTop:true,src:srcName}];
}



























































else if(k==="mayOffer"){
const spec=v||{};
if(!spec.ops||!spec.ops.length){n=L(n,`${srcName}: nothing to offer.`);return;}
n.promptQ=[...(n.promptQ||[]),{
tag:"modal",side:actorOf(n),src:srcName,optional:true,
options:[{label:spec.label||"Do it",ops:spec.ops}],
title:spec.title||"Use the extra effect?",
hint:spec.hint||MAY}];
}







else if(k==="modalPrompt"){
const spec=v||{};
if(!spec.options||spec.options.length < 2){n=L(n,`${srcName}: nothing to choose between.`);return;}
n.promptQ=[...(n.promptQ||[]),{
tag:"modal",side:actorOf(n),src:srcName,options:spec.options,
title:spec.title||`${srcName} — choose one`,
hint:spec.hint||""}];
}
else if(k==="foePick"){
const spec=v||{};
const zone=spec.zone||"hand";
const filt=promptFilter(spec.filter);
const cands=(zone==="hand"?P.handFree(foe(n)):((foe(n)[zone])||[])).filter(filt);
if(!cands.length){n=L(n,`${srcName}: nothing in ${sp(foe(n))} ${zone==="grave"?"graveyard":zone} matches.`);return;}
n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:actorOf(n),src:srcName,cards:cands,min:1,max:1,
moveFoe:{from:zone,to:spec.to||"deckTop"},
title:spec.title||`Choose one of ${sp(foe(n))} cards`,
hint:spec.hint||""}];
}








else if(k==="stealAlly"){
const allies=(foe(n).board||[]).filter(b=> b&&b.card&&G.isAlly(b)&&G.allyLife(b)> 0);
if(!allies.length){n=L(n,`${srcName}: ${sp(foe(n))} side of the arena holds no ally to steal.`);return;}
n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:actorOf(n),src:srcName,cards:allies.map(b=> b.card),min:1,max:1,
moveFoe:{from:"board",to:"steal"},
title:`${srcName} — steal which of ${sp(foe(n))} allies?`,
hint:"It is untapped, and yours until the end of this action phase."}];
}
else if(k==="pickPrompt"){
const spec={tag:"pick",side:actorOf(n),src:srcName,...v};

















if(v&&v.to==="gear"&&v.zone==="grave"){
const gear=act(n).gear||[];
const no=(act(n).grave||[]).filter(c=> c&&G.equipWhy(gear,c)).map(c=> c.uid);
if(no.length)spec.filter=Object.assign({},spec.filter,
{notUids:((spec.filter&&spec.filter.notUids)||[]).concat(no)});
}
if(v&&v.ctrSpend){
const held=((act(n).counters.hero||{})[v.ctrSpend])||0;
spec.filter=Object.assign({},spec.filter,{arcLe:held});
spec.ctrHeld=held;
}






















if(v&&v.tgt&&n._actTarget !==undefined){
const dt=n._actTarget;
spec.filter=Object.assign({},spec.filter,{onlyUid:dt?dt.uid:-1});
if(v.xOf)spec.filter=Object.assign(spec.filter,{costLe:n._x||0,costGe:n._x||0});
if(!PR.promptPickAskable(PR.promptPickPool(act(n),spec),spec)){
n=L(n,`${srcName}: ${dt&&dt.name?dt.name:"the declared target"} is no longer a legal target `
+ "— the ability fizzles for it. What was paid stays paid.");
return;
}
}
else if(v&&v.xOf){

n=L(n,`${srcName}: X was never declared — nothing is returned.`);
return;
}
delete spec.tgt;delete spec.xOf;
n.promptQ=[...(n.promptQ||[]),spec];
}










else if(k==="reload"){
if(!arsEmpty(act(n))){n=L(n,`${srcName}: ${sp(act(n))} arsenal isn't empty — Reload needs it clear.`);return;}
if(!act(n).hand.length){n=L(n,`${srcName}: ${sp(act(n))} hand is empty — nothing to reload.`);return;}
n.promptQ=[...(n.promptQ||[]),{tag:"pick",side:actorOf(n),src:srcName,
zone:"hand",to:"arsenal",min:0,max:1,
title:"Reload: put a card face down into your arsenal?",
hint:MAY}];
}











else if(k==="transcend"){
const chi=resolveEntry(db,{name:"Inner Chi",p:0,code:null,q:1});
if(!chi.resolved){n=L(n,`${srcName}: Inner Chi not found in the database.`);return;}
n._transcended=true;
}

else if(k==="lifeLock"){actMut(n).lifeLock=true;n=L(n,"Life-gain locked while a hero is ahead on life.");}


else if(k==="arcShield"){actMut(n).arcShield=(act(n).arcShield||0)+v;hear({k:"pool",to:actorOf(n),src:srcName,pool:"arcShield",n:v});n=L(n,`Arcane shield ${act(n).arcShield} — that much off EVERY arcane source, not a pool.`);}
else if(k==="selfDestruct"){n._selfDestruct=v;}






else if(k==="ctrSelf"){n._ctrSelf=v;}






else if(k==="returnSelf"){
if(!srcCard){n=L(n,`${srcName}: nothing to return.`);return;}
n._returnSelf=srcCard.uid;
}











else if(k==="charge"){
n.promptQ=[...(n.promptQ||[]),{tag:"pick",side:actorOf(n),src:srcName,
zone:"hand",to:"soul",min:1,max:1,charge:true,
title:"Charge your soul",
hint:"Put a card from your hand under your hero."}];
}






else if(k==="ctrSrc"){
const u=P.abSourceUid(act(n),srcCard);
if(u==null){n=L(n,`${srcName}: nothing to put a counter on.`);return;}
const cur=(act(n).counters||{})[u]||{};
actMut(n).counters={...(act(n).counters||{}),[u]:{...cur,[v.kind]:(cur[v.kind]||0)+ v.n}};
const _pn=String(srcName||"").replace(/ — ability$/,"");
n=L(n,`${_pn}: ${v.n===1?"a":v.n} ${v.label} counter${v.n===1?"":"s"} on it.`);
}


else if(k==="bottomSelf"){
const pc=n.pend&&n.pend.card;
if(!pc){n=L(n,`${srcName}: nothing on the chain to recycle.`);return;}
n=liftSelf(n,pc);
actMut(n).deck=[...act(n).deck,pc];
n=L(n,`${pc.name} loops under — bottom of ${sp(act(n))} deck instead of the graveyard.`);
}


















else if(k==="freeze"){


















const fs=actorOf(n);
const chooser=1-fs;
const sd=act(n);
const cands=[];
if(sd.arsenal)cands.push({...sd.arsenal,_frz:{kind:"arsenal",uid:sd.arsenal.uid}});
(sd.board||[]).filter(b=> b&&b.kind==="ally"&&b.card)
.forEach(b=> cands.push({...b.card,_frz:{kind:"ally",uid:b.uid}}));
if(!cands.length){n=L(n,`${srcName}: ${sd.name} has nothing to freeze — no arsenal, no allies.`);return;}
n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:chooser,src:srcName,cards:cands,min:1,max:1,
freezeSide:fs,
title:`Freeze one of ${sp(sd)} objects`,
hint:`It cannot be played or activated until the start of your next turn.`}];
}


















else if(k==="traverse"){
const t=traverse(n,actorOf(n),db,v&&v.from);
n=Object.assign(n,{builds:t.game.builds});
n=L(n,t.msg);
}



else if(k==="banTop"){
const take=act(n).deck.slice(0,v);
if(!take.length){n=L(n,`${srcName}: ${sp(act(n))} deck is empty — nothing is banished.`);return;}
actMut(n).deck=act(n).deck.slice(take.length);
actMut(n).banish=[...take,...(act(n).banish||[])];
n=L(n,`${srcName}: ${take.map(c=>c.name).join(", ")} banished off the top of ${sp(act(n))} deck (${act(n).deck.length} left).`);
const rider=op[2];
if(rider&&(rider.ops||[]).length){
take.forEach(c=>{
if((c.pitch||0)===rider.pitch){
n=L(n,`${srcName}: ${c.name} is ${rider.word} — it pays out.`);
n=runOps(n,rider.ops,srcName);
}else n=L(n,`${srcName}: ${c.name} is not ${rider.word} — nothing more.`);
});
}
}
else if(k==="foeBanishTop"){
const take=foe(n).deck.slice(0,v);
if(!take.length){n=L(n,`${srcName}: ${sp(foe(n))} deck is empty.`);return;}
foeMut(n).deck=foe(n).deck.slice(take.length);
foeMut(n).banish=[...take,...(foe(n).banish||[])];
n=L(n,`${srcName}: ${take.map(c=>c.name).join(", ")} banished off the top of ${sp(foe(n))} deck (${foe(n).deck.length} left).`);
const rider=op[2];
if(rider&&(rider.ops||[]).length){
take.forEach(c=>{
if((c.pitch||0)===rider.pitch){
n=L(n,`${srcName}: ${c.name} is ${rider.word} — it pays out.`);
n=runOps(n,rider.ops,srcName);
}else n=L(n,`${srcName}: ${c.name} is not ${rider.word} — nothing more.`);
});
}
}


















else if(k==="dmg"){
n=plainHit(n,1 - actorOf(n),v,srcName,"plain");
}








else if(k==="loseLife"){
const amt=Math.max(0,v||0);
if(amt > 0)foeMut(n).hp -=amt;
hear({k:"lose",by:actorOf(n),to:1-actorOf(n),src:srcName,n:amt});
n=L(n,`${srcName}: ${sv(foe(n),"lose")} ${amt} life — life loss, not damage, so nothing prevents it.`);
}





else if(k==="intimidate"){
const _it=intimidateFoe(n);n=_it.game;
n=L(n,`${srcName}: intimidate — ${_it.note}`);
}











else if(k==="mkBanish"){
const rec=resolveEntry(db,{name:v,p:0,code:null,q:1});
if(!rec.resolved){n=L(n,`${srcName}: no card named "${v}" in the database.`);return;}
const made={...rec,name:rec.dbName||rec.name,uid:"mk"+tokSeq(),_playTurn:n.turn};
actMut(n).banish=[made,...act(n).banish];
actMut(n).hist={...act(n).hist,made:(act(n).hist.made||0)+1};



n=L(n,`${rec.dbName||rec.name} springs into ${sp(act(n))} banished zone — playable this turn (${clean(rec.tx||"").split("\n")[0]}).`);
}
else if(k==="namedBuff"){
actMut(n).namedBuff={name:norm(v),amount:op[2]||0};hear({k:"named",to:actorOf(n),src:srcName});
n=L(n,`${srcName}: ${sp(act(n))} next ${v} this turn gets +${op[2]||0} power.`);
}
























else if(k==="tapFoeHero"||k==="tapSelfHero"){
const side=k==="tapSelfHero"?actorOf(n):1-actorOf(n);
const mut=side===actorOf(n)?actMut:foeMut;
const who=n.sides[side];




const wb=side===actorOf(n)?bAct(n):bFoe(n);
if(who.heroTapped)n=L(n,`${srcName}: ${who.name} is already tapped.`);
else{
mut(n).heroTapped=true;
n=L(n,`${srcName}: ${who.name} taps`
+(P.tapsToActivate((wb.heroRec||{}).tx||"")
?` — their {t} ability is locked until they untap.`
:` — which for ${who.name} costs them nothing they were using.`));
}



if(op[2]&&op[2].allies){
const board=(n.sides[side].board||[]);
const live=board.filter(b=> b&&G.isAlly(b)&&!b.spent);
if(live.length){
mut(n).board=board.map(b=>(b&&G.isAlly(b))?{...b,spent:true}:b);
n=L(n,`${srcName}: ${live.length} all${live.length===1?"y is":"ies are"} tapped — they cannot attack this turn.`);
}else n=L(n,`${srcName}: ${who.name} controls no untapped ally.`);
}
}














else if(k==="untapAlly"){
const mine=(act(n).board||[]).filter(b=> b&&b.card&&G.isAlly(b));
if(!mine.length){n=L(n,`${sv(act(n),"control")} no ally — nothing to untap.`);}
else{










n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:actorOf(n),src:srcName,
cards:mine.map(b=> b.card),min:1,max:v||1,



untapStamp:op[2]||{},
title:`Choose an ally to untap`,
hint:(op[2]||{}).sd==="end"
?`It can attack again, and is destroyed at the beginning of the end phase.`
:`It can attack again this turn.`}];
}
}
else if(k==="foeDestroyAura"){
const fs=1 - actorOf(n);
const auras=(n.sides[fs].board||[]).filter(b=> b&&b.card&& /aura/i.test(b.card.tt||""));
if(!auras.length){
n=L(n,`${sv(foe(n),"control")} no aura — nothing to destroy.`);
}else{
n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:fs,src:srcName,
zone:"board",to:"grave",filter:{tt:"aura"},min:1,max:v||1,
title:"Destroy an aura you control",
hint:"Not optional — " + act(n).name + " condemned it."
}];
}
}

else if(k==="foeReveal"){


if(foe(n).hand.length)foeMut(n).hand=foe(n).hand.map(c=> G.markKnown(c,"_kh"));
n=L(n,foe(n).hand.length
?`${sv(foe(n),"show")} a hand: ${foe(n).hand.map(c=>c.name).join(", ")}.`
:`${sp(foe(n))} hand is empty — nothing to show.`);
}





else if(k==="defActBuff"){
actMut(n).defActionBuff=(act(n).defActionBuff||0)+ v;
n=L(n,`${act(n).name}: defending action cards get +${v}{d} for the rest of this turn.`);
}





































else if(k==="eachArsPut"){
let put=0;
const sides=n.sides.slice();



const who=i=>((n.sides||[])[i]||{}).name||"seat " + i;
const verb=(i,s2,p2)=> /^you$/i.test(who(i))?s2:p2;
const poss=i=> /^you$/i.test(who(i))?"your":"their";
for(let i=0;i < 2;i++){
const sd=sides[i]||{};
if(P.arsFree(sd)<=0){n=L(n,`${who(i)}: the arsenal is full — nothing is put.`);continue;}
if(!(sd.deck||[]).length){n=L(n,`${who(i)}: no deck left to put from.`);continue;}
const top=sd.deck[0];
sides[i]=Object.assign({},sd,{deck:sd.deck.slice(1),arsenal:top});
put++;
n=L(n,`${who(i)} ${verb(i,"put","puts")} the top card of ${poss(i)} deck face-down into ${poss(i)} arsenal.`);
}
n=Object.assign({},n,{sides});
n._arsWay=(n._arsWay||0)+ put;
}














else if(k==="deckDestroy"){
const take=act(n).deck.slice(0,v);
if(!take.length){n=L(n,`${act(n).name}: no deck left to destroy from.`);}
else{
actMut(n).deck=act(n).deck.slice(v);
actMut(n).grave=[...gy(n.turn,...take),...act(n).grave];
n._costWay=[...(n._costWay||[]),...take];
n=L(n,`${srcName}: ${take.map(c=>c.name).join(", ")} destroyed off the top of the deck.`);
}
}
else if(k==="markedFoeNext"){




if(foe(n).marked){
foeMut(n).buffNext=(foe(n).buffNext||0)+ v;hear({k:"next",to:1-actorOf(n),by:actorOf(n),src:srcName,n:v});
n=L(n,`${srcName}: ${foe(n).name} is marked — their next attack this turn gets ${v}{p}.`);
}else n=L(n,`${srcName}: ${foe(n).name} is not marked — nothing more.`);
}
else if(k==="foeAtkBuff"){






foeMut(n).atkBuff=[...(foe(n).atkBuff||[]),{amt:v,q:op[2]||null,until:op[3]||"turn",def:true}];
hear({k:"grant",by:actorOf(n),src:srcName,e:foe(n).atkBuff[foe(n).atkBuff.length-1]});
const who=op[2]?P.qualLabel(op[2]).replace(/^an? /,""):"attack";
n=L(n,`${srcName}: ${sp(foe(n))} ${who}s get ${v}{p} while attacking or defending this turn.`);
}
else if(k==="atkBuff"){







const mult=op[4]?powPer(n,op[4]):1;
const amt=v * mult;
const who=op[2]?P.qualLabel(op[2]).replace(/^an? /,""):"attack";







if(amt <=0){
n=L(n,`${act(n).name}: ${srcName} grants nothing — `
+ `its bonus counts something there is none of.`);
}else{
actMut(n).atkBuff=[...(act(n).atkBuff||[]),
{amt,q:op[2]||null,until:op[3]||"turn"}];
hear({k:"grant",by:actorOf(n),src:srcName,e:act(n).atkBuff[act(n).atkBuff.length-1]});
n=L(n,`${act(n).name}: every ${who} gets +${amt}{p} `
+(op[3]==="chain"?"for the rest of this combat chain.":"this turn."));
}
}





else if(k==="deckFlip"){
n.deckFlip=srcName||"a replacement";
n=L(n,`${String(srcName||"").replace(/ — ability$/,"")}: until end of turn, a card that would be put on top of a deck is put on the bottom instead.`);
}
else if(k==="costTax"){n.costTax=(n.costTax||0)+v;n=L(n,`Cards cost ${n.costTax} more for the rest of this turn.`);}
else if(k==="dracNext"){actMut(n).dracNext=true;n=L(n,`${srcName}: ${sp(act(n))} next attack this chain counts as Draconic.`);}


else if(k==="dracCard"){actMut(n).dracCard=true;
n=L(n,`${String(srcName||"").replace(/ — ability$/,"")}: ${sp(act(n))} next card this turn is Draconic.`);}




else if(k==="dracChain"){actMut(n).dracChain=true;




n=L(n,`${sv(act(n),"have")} Draconic attacks for the rest of this chain.`);}




else if(k==="boo"){
actMut(n).hist={...act(n).hist,booed:(act(n).hist.booed||0)+1};



n=L(n,`${sv(act(n),"hear")} the crowd boo — Reviled this turn.`);



if(bAct(n).lyathBoo)n=runOps(n,[["token","Might",1,"self"]],"Lyath");
}
else if(k==="mark"){





foeMut(n).marked=true;
n=L(n,`${foe(n).name} is marked — a qualifier ${sp(act(n))} Assassin cards can read.`);
}









else if(k==="reveal"){



const owner=op[3]==="foe"?foe(n):act(n);
const top=owner.deck[0];
if(!top){n=L(n,`${srcName}: ${op[3]==="foe"?sp(foe(n))+ " deck":"deck"} is empty — nothing to ${op[2]==="look"?"look at":"reveal"}.`);return;}




if(op[2]==="look"){



n.revealed={...top,_to:actorOf(n),...(op[3]==="foe"?{_from:1 - actorOf(n)}:{})};
n=L(n,`${srcName}: ${sv(act(n),"look")} at the top card of ${sp(owner)} deck.`);
n=toSeat(L(n,`${srcName}: the top card is ${top.name} (pitch ${top.pitch}) — it stays there.`),actorOf(n));
return;
}
n.revealed=top;

actMut(n).deck=G.markTop(act(n).deck);
n=L(n,`${srcName} reveals ${top.name} (pitch ${top.pitch}) off the top — it stays there.`);
}
else if(k==="revPitch"){
const p=n.revealed?(n.revealed.pitch||0):0;
if(!n.revealed){n=L(n,`${srcName}: nothing was revealed, so there is no pitch to read.`);return;}
n._condSelf=(n._condSelf||0)+ v*p;
n=L(n,`${n.revealed.name} is pitch ${p} — this attack ${v<0?"drops":"gains"} ${Math.abs(v*p)}.`);
}









else if(k==="revWard"){



if(!n.revealed){n=L(n,`${srcName}: nothing was revealed, so there is no pitch to prevent with.`);return;}
const p=n.revealed.pitch||0;
if(p <=0){n=L(n,`${n.revealed.name} prints no pitch — nothing is prevented.`);return;}




actMut(n).wardNext=[...(act(n).wardNext||[]),{n:p,src:srcName,ops:[]}];
n=L(n,`${n.revealed.name} is pitch ${p} — the next time ${mid(act(n).name)} would be dealt damage this turn, ${p} of it is prevented.`);
}




else if(k==="revColorPitch"){



if(!n.revealed){n=L(n,`${srcName}: nothing was revealed, so there is nothing to pitch.`);return;}
if(n.revealed.pitch !==v){
n=L(n,`${n.revealed.name} isn't ${["","red","yellow","blue"][v]} — stays on top of the deck.`);
return;
}
const top=act(n).deck[0];
if(!top||top.uid !==n.revealed.uid){n=L(n,`${srcName}: the deck has moved since the reveal — nothing to pitch.`);return;}
actMut(n).deck=act(n).deck.slice(1);
actMut(n).pitch=[...act(n).pitch,top];
actMut(n).res=act(n).res +(top.pitch||0);
n=L(n,`${top.name} was ${["","red","yellow","blue"][v]} — pitched (+${top.pitch||0} resource).`);
}








else if(k==="roll"){


const _r=rngRoll(n.rng,v);n.rng=_r.rng;n.lastRoll=_r.v;
n=L(n,`${srcName}: d${v} comes up ${n.lastRoll}.`);
}







else if(k==="intRoll"){
if(!n.lastRoll){n=L(n,`${srcName}: no die has been rolled — nothing to set.`);return;}
actMut(n).intWas=act(n).intWas==null?act(n).int:act(n).intWas;
actMut(n).int=n.lastRoll;
n=L(n,`Base intellect is ${act(n).int} until end of turn — that many cards at the draw step.`);
}
else if(k==="aim"){







const where=op[2]||"chain";
const tgtCard=where==="arsenal"?act(n).arsenal
:(n.pend&&n.pend.card)||null;
const tgt=tgtCard?tgtCard.uid:null;
if(tgt){const cur=(act(n).counters[tgt]||{});actMut(n).counters={...act(n).counters,[tgt]:{...cur,aim:(cur.aim||0)+v}};}
n=L(n,tgt?`${tgtCard.name} takes an aim counter.`
:`Aim counter fizzles — nothing ${where==="arsenal"?"in the arsenal":"on the chain"} to hold it.`);
}















































else if(k==="ctrEnd"){
const spec=v||{};
if(!spec.kind)return;
actMut(n).ctrEnd=[...(act(n).ctrEnd||[]),spec];






n=L(n,`${srcName}: at the beginning of ${sp(act(n))} end phase, every ${spec.label||spec.kind} counter on ${String(spec.subj||"a permanent").replace(/\byou control\b/,sv(act(n),"control").replace(/^You\b/,"you"))} falls away.`);
}



else if(k==="ctrPut"){
const spec=v||{};

const kind=spec.kind,amt=spec.n||1;
const label=spec.label||kind;
const cands=ctrPutCands(act(n),spec);
const many=amt > 1;
if(!cands.length){
n=L(n,`${srcName}: ${sv(act(n),"control")} nothing that can take ${many?amt + " " + label + " counters":"a " + label + " counter"}.`);
return;
}
if(cands.length===1){
const t=cands[0],cur=act(n).counters[t.uid]||{};
actMut(n).counters=Object.assign({},act(n).counters,
{[t.uid]:Object.assign({},cur,{[kind]:(cur[kind]||0)+ amt})});
n=L(n,`${t.name} takes ${many?amt + " " + label + " counters":"a " + label + " counter"} — now ${(cur[kind]||0)+ amt}.`);
if(kind==="pow")hear({k:"ctr",uid:t.uid,by:actorOf(n),src:srcName,n:amt});
n=ctrLanded(n,t,spec,srcName);
return;
}


















if(spec.spread){
n.promptQ=[...(n.promptQ||[]),{
tag:"alloc",side:actorOf(n),src:srcName,
cards:cands,n:amt,
ctrStamp:Object.assign({kind,label},
spec.wipeEnd?{wipeEnd:true}:{},
spec.then?{then:spec.then}:{}),
title:`Distribute ${amt} ${label} counters`,
hint:`Tap a permanent to place one — up to ${amt}, and placing fewer is legal.`}];
return;
}
n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:actorOf(n),src:srcName,
cards:cands,min:1,max:1,










ctrStamp:Object.assign({kind,n:amt,label},
spec.wipeEnd?{wipeEnd:true}:{},
spec.then?{then:spec.then}:{}),
title:`Which card gets the ${label} ${many?"counters":"counter"}?`,
hint:many?`All ${amt} go on the same card.`:"It goes on one card in play."}];
}







else if(k==="dmgSelf"){
if(v>0){



n=plainHit(n,actorOf(n),v,srcName,"self");
}
}










































else if(k==="selfPayOr"){
const sdp=act(n),floating=sdp.res||0;
if(floating >=v){
actMut(n).res=floating - v;
n=L(n,`${srcName}: ${v} paid — shrugged off by ${act(n).name}.`);




}else if(P.handVeiled(sdp)||floating + P.payCeiling(sdp)>=v){
const dmg=((op[2]||[]).find(o=> o[0]==="dmgSelf")||[])[1];
n.promptQ=[...(n.promptQ||[]),{tag:"pay",side:actorOf(n),src:srcName,cost:v,
ops:[],elseOps:op[2]||[],exactPitch:true,
title:dmg?`Pay ${v}, or take ${dmg} damage?`:`Pay ${v} to stop ${srcName}?`,
hint:dmg?`${srcName} deals the damage unless ${v} is paid.`:"Unless it is paid, the effect printed on the card happens."}];
}else{
n=L(n,`${srcName}: only ${floating} of ${v} floating, and pitching the hand can't raise the rest — it lands on ${act(n).name}.`);
n=runOps(n,op[2]||[],srcName);
}
}

else if(k==="noop"){if(!P.noopIsQuiet(v))n=L(n,`${srcName}: ${P.noopFeedText(v)}.`);}
};





const _op0=EAR.op;
ops.forEach((op,_oi)=>{
if(_halt)return;
if(EAR.fn)EAR.op=op;
if(tap)tap(srcName,op,"pre",n);
_one(op,_oi);
if(tap)tap(srcName,op,"post",n);
});
EAR.op=_op0;
return n;
};























function condWhy(n,cond,chargedWay,atHit,dracCount){
if(/^way:/.test(String(cond||"")))return wayWhy(cond);
if(atHit){
const h={pumped:"its {p} isn't above its base",fused:"it wasn't fused",


marked:`${foe(n).name} wasn't marked when it hit`}[cond];
if(h)return h;
}
const dracN= /^drac(\d+)$/.test(cond)?+cond.slice(4):null;


const dracLinks=dracCount !=null?dracCount:P.dracLinks(n.chain);
chargedWay=chargedWay||[];
return{atk:"no other attack yet",non:"no other non-attack yet",
pitch6:`no 6+ power card in ${sp(act(n))} pitch zone`,arsenal:"not played from arsenal",
lifeLt:`${mid(sv(act(n),"are"))} not behind on life`,lifeGt:`${mid(sv(act(n),"are"))} not ahead on life`,
marked:`${foe(n).name} isn't marked`,foeTurn:`it is ${sp(act(n))} turn, not ${sp(foe(n))}`,
arcDealt:"no arcane damage dealt yet this turn",
auraTurn:"no aura played or created this turn",
madeCard:"nothing created this turn",booed:"no boo from the crowd this turn",
blue:"no other blue card played this turn",red:"no other red card played this turn",
transcended:`${mid(sv(act(n),"have"))} not transcended this turn`,
aim:"no aim counter on it",hasArsenal:`${sp(act(n))} arsenal is empty`,
seismic:`no Seismic Surge token on ${sp(act(n))} board`,
suspenseAura:`no aura of Suspense on ${sp(act(n))} board`,
allyDied:`no ally has hit ${sp(act(n))} graveyard this turn`,
weaponSwung:`${mid(sv(act(n),"have"))} not attacked with a weapon this turn`,
dealtDmg:`${mid(sv(act(n),"have"))} not dealt damage this turn`,
dealtHero:`${mid(sv(act(n),"have"))} not dealt damage to ${foe(n).name} this turn`,
banPlayed:`${mid(sv(act(n),"have"))} not played a card from the banished zone this turn`,
banCostPaid:"the additional cost was not paid",
isDraconic:"this isn't Draconic",
pitchOverBase:`nothing in ${sp(act(n))} pitch zone beats its base power`,
charged:"no card charged to the soul this turn",


soulEmpty:`${sp(act(n))} soul already holds a card`,



discard6way:"no card with 6 or more {p} was discarded this way",
arcTakenTurn:`${mid(sv(act(n),"have"))} taken no arcane damage this turn`,


reprise:"the defending hero hasn't defended with a card from hand",
defAtkAction:"it isn't defended by an attack action card",
fused:"no qualifying card in hand to reveal for Fusion",




defGA:"the attack it defends has no go again",
defPumped:"the attack it defends isn't pumped above its base"}[cond]
||(/^auras(\d+)$/.test(cond)?`fewer than ${cond.slice(5)} auras on ${sp(act(n))} board`:null)
||(/^pitchCost(\d+)$/.test(cond)?`no card costing ${cond.slice(9)} or more in ${sp(act(n))} pitch zone`:null)
||(/^pitchBlue(\d+)$/.test(cond)?(+cond.match(/\d+/)[0]===1?`no blue card in ${sp(act(n))} pitch zone`
:`fewer than ${cond.match(/\d+/)[0]} blue cards in ${sp(act(n))} pitch zone`):null)



||(/^playedCls:/.test(cond)?`no ${cond.replace(/^playedCls:/,"").replace(/^[a-z]/,ch=> ch.toUpperCase())} card played this turn`:null)



||(/^board:/.test(cond)?`no ${cond.replace(/^board:/,"").replace(/\b[a-z]/g,ch=> ch.toUpperCase())} on ${sp(act(n))} board`:null)




||(/^chargedPitch(\d)$/.test(cond)?(chargedWay.length
?`the card charged this way wasn't the right colour`:`nothing was charged this way`):null)


||(/^noCtr:/.test(cond)?`it already carries a ${P.ctrLabel(cond.slice(6))} counter`:null)
||(dracN!=null?`only ${dracLinks} Draconic chain link${dracLinks===1?"":"s"}, needs ${dracN}`:cond);
}






function condMetNow(n,s,card,from,cond,x){
const{chargedWay,fused,dracLinks}=x;
const dracN= /^drac(\d+)$/.test(cond)?+cond.slice(4):null;
return cond==="atk"?act(n).hist.atk>0:cond==="non"?act(n).hist.non>0

:cond==="discard6way"?(n._discWay||[]).some(c=>pow6(c,bAct(n)))
:cond==="pitch6"?act(n).pitch.some(c=>pow6(c,bAct(n)))
:cond==="arsenal"?from==="arsenal"


:cond==="lifeLt"?lifeBehind(act(n),foe(n))
:cond==="lifeGt"?lifeAhead(act(n),foe(n))
:cond==="marked"?!!foe(n).marked















:cond==="foeTurn"?foeTurnNow(s)
:cond==="arcDealt"?(act(n).hist.arc||0)>0

:cond==="arcTakenTurn"?(act(n).hist.arcTaken||0)>0
:cond==="auraTurn"?(act(n).hist.aura||0)>0
:cond==="madeCard"?(act(n).hist.made||0)>0
:cond==="booed"?(act(n).hist.booed||0)>0









: /^playedCls:/.test(cond)?((act(n).hist.playTy||[])
.some(ty=>(ty||[]).indexOf(cond.replace(/^playedCls:/,""))>=0))
:cond==="blue"?(act(n).hist.blue||0)>0
:cond==="red"?(act(n).hist.red||0)>0
:cond==="transcended"?(act(n).hist.trans||0)>0










:cond==="aim"?((act(n).counters[card.uid]||{}).aim||0)> 0






: /^noCtr:/.test(cond)?(()=>{
const u=P.abSourceUid(act(n),card);
return u !=null&&(((act(n).counters||{})[u]||{})[cond.slice(6)]||0)===0;
})()
: /^auras\d+$/.test(cond)?(act(n).board||[]).filter(b=>b.kind==="aura").length >=+cond.slice(5)
:cond==="hasArsenal"?!!act(n).arsenal
:cond==="seismic"?controlsSeismic(act(n))











:cond.slice(0,6)==="board:"?!!P.boardEntryNamed(act(n),cond.slice(6))
:cond==="suspenseAura"?controlsAuraOf(act(n),"suspense")
: /^pitchCost\d+$/.test(cond)?act(n).pitch.some(c=>(c.cost||0)>=+cond.slice(9))
:cond==="allyDied"?(act(n).grave||[]).some(c=>c._gy===n.turn&& /\bally\b/i.test(c.tt||""))
:cond==="weaponSwung"?Object.keys(act(n).weaponUsed||{}).length>0
:cond==="dealtDmg"?(act(n).hist.dmg||0)>0


:cond==="dealtHero"?(act(n).hist.heroDmg||0)>0
:cond==="banPlayed"?(act(n).hist.banPlay||0)>0


:cond==="banCostPaid"?!!x.banPaid
:cond==="isDraconic"?(/draconic/i.test(card.tt||"")||!!card._drac||!!act(n).dracNext||!!act(n).dracChain)
:cond==="pitchOverBase"?act(n).pitch.some(c=>(c.power||0)>(card.power||0))



:cond==="charged"?(act(n).hist.charged||0)>0

:cond==="soulEmpty"?(act(n).soul||[]).length===0





: /^chargedPitch\d$/.test(cond)?chargedWay.some(c=> c.pitch===+cond.match(/\d+/)[0])

:cond==="fused"?fused
: /^atkNamed:/.test(cond)?(act(n).hist.atkNames||[]).includes(cond.slice(9))
: /^hit\d+$/.test(cond)?(n.chain||[]).filter(l=>l.dmg>0).length >=+cond.slice(3)

: /^pitchBlue\d+$/.test(cond)?act(n).pitch.filter(c=>c.pitch===3).length >=+cond.match(/\d+/)[0]





















:cond==="defGA"||cond==="defPumped"?(()=>{
const hostile=n.pend&&n.pend.by !=null&&n.pend.by !==actorOf(n);
if(!hostile)return false;





return cond==="defGA"?!!n.pend.ga:pendPumped(n);
})()
:dracN!=null?dracLinks >=dracN:false;
}









const EFF_DECIDABLE=(cond,from)=>
/^(atk|non|lifeLt|lifeGt|marked|foeTurn|arcDealt|arcTakenTurn|auraTurn|madeCard|booed|blue|red|transcended|aim|weaponSwung|dealtDmg|dealtHero|banPlayed|isDraconic|charged|suspenseAura|allyDied|seismic)$/.test(cond)
|| /^(playedCls:|board:|noCtr:|atkNamed:|auras\d+$|hit\d+$|drac\d+$)/.test(cond)
||(cond==="arsenal")||(cond==="hasArsenal"&&from !=="arsenal");






function selfBooNow(n,card,from){
if(from==="weapon"||from==="ally")return false;
const fx=P.splitFx(card,P.isSplit(card)?0:null);
return(fx.conds||[]).some(e=> e&&e.op&&e.op[0]==="boo"&&EFF_DECIDABLE(e.cond,from)
&&condMetNow(n,n,card,from,e.cond,{chargedWay:[],fused:false,dracLinks:0}));
}

function asBooed(n,seat,card,from,opts){
if(!opts||!opts.selfBoo||((act(n).hist||{}).booed||0)> 0||!selfBooNow(n,card,from))return null;
const sides=n.sides.slice();
sides[seat]=Object.assign({},sides[seat],{hist:Object.assign({},sides[seat].hist||{},{booed:1})});
return Object.assign({},n,{sides});
}






function effPowerNow(g,seat,card,from,opts){
if(!card||!card.name)return null;
let n=Object.assign({},g,{actor:seat});
const nb=asBooed(n,seat,card,from,opts);if(nb)n=nb;
const fx=P.splitFx(card,P.isSplit(card)?0:null);
const base=basePowOf(card,from,n)||0;
const gates=[];
let bonus=0;
(fx.conds||[]).forEach(e=>{
if(!e||!e.op||e.op[0]!=="self"||!((+e.op[1])> 0))return;
if(e.wpnOnly&&from !=="weapon")return;
if(!EFF_DECIDABLE(e.cond,from))return;
const dracLinks=P.dracLinks(n.chain,actorOf(n))+(P.dracNow(card,act(n))?1:0);
if(condMetNow(n,n,card,from,e.cond,{chargedWay:[],fused:false,dracLinks})){
bonus +=+e.op[1];gates.push(e.cond);
}
});




if(from !=="weapon"&&from !=="ally"&&P.usurps(card)&&P.usurpTarget(act(n))){
bonus +=2;gates.push("usurp");
}
return{power:base + bonus,base,bonus,gates};
}






function gatesMetNow(g,seat,card,from,opts){
if(!card||!card.name)return[];
let n=Object.assign({},g,{actor:seat});
const nb=asBooed(n,seat,card,from,opts);if(nb)n=nb;
const fx=P.splitFx(card,P.isSplit(card)?0:null);
const out=[];
(fx.conds||[]).forEach(e=>{
if(!e||!e.op||!e.op[0])return;
if(e.wpnOnly&&from !=="weapon")return;
if(!EFF_DECIDABLE(e.cond,from))return;
const dracLinks=P.dracLinks(n.chain,actorOf(n))+(P.dracNow(card,act(n))?1:0);
if(condMetNow(n,n,card,from,e.cond,{chargedWay:[],fused:false,dracLinks}))out.push([e.cond,e.op[0]]);
});
return out;
}


function gatesOpenNow(g,seat,card,from){
if(!card||!card.name)return[];
const met=gatesMetNow(g,seat,card,from);
const fx=P.splitFx(card,P.isSplit(card)?0:null);
(fx.conds||[]).forEach(e=>{
if(!e||!e.op||!e.op[0]||(e.wpnOnly&&from !=="weapon"))return;
if(!EFF_DECIDABLE(e.cond,from))met.push([e.cond,e.op[0]]);
});
return met;
}








function lifeNow(g,seat,card,from){
if(!card||!card.name)return null;
const fx=P.fxParse(card);
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
if(!ops.length||!ops.every(o=> o[0]==="life"&&typeof o[1]==="number")||fx.optCost)return null;
const conds=fx.conds||[];
if(!conds.length||!conds.every(e=> e&&e.instead&&e.op&&e.op[0]==="life"&&typeof e.op[1]==="number"))return null;
const base=ops.reduce((t,o)=> t + o[1],0);
const n=Object.assign({},g,{actor:seat});
let now=base;
conds.forEach(e=>{
if(!EFF_DECIDABLE(e.cond,from))return;
if(condMetNow(n,n,card,from,e.cond,{chargedWay:[],fused:false,dracLinks:0}))now=Math.max(now,e.op[1]);
});
return{base,now,best:Math.max(base,...conds.map(e=> e.op[1]))};
}



















const execute=(s,card,from,idx,opts)=>{


return fileDestroyedGear(executeInner(s,card,from,idx,opts));
};
const executeInner=(s,card,from,idx,opts)=>{








const heroTarget=!(opts&&opts.target&&opts.target.kind&&opts.target.kind !=="hero");






const cleared=!!(opts&&opts.target&&opts.target.kind==="spectra");










const _half=P.isSplit(card)?(s._half !=null?s._half:0):null;
const fx=P.splitFx(card,_half);













if(card&&P.isCardPlay(from)&&act(s).dracCard&&!card._drac)card={...card,_drac:true};















































let usurped=null,usurpedEntry=null;
if(from !=="weapon"&&from !=="ally"&&P.usurps(card)){
const _ut=P.usurpTarget(act(s),s._usurpUid);
if(_ut){
usurped=_ut.card;usurpedEntry=_ut;
s={...s};
actMut(s).board=act(s).board.filter(b=> b.uid !==_ut.uid);
s=fileDestroyed(s,[_ut],actorOf(s));
}
}
if(s._usurpUid !==undefined){s={...s};delete s._usurpUid;}







let banPaid=false;
if(fx.banCost&&P.isCardPlay(from)){
const _bc=PR.banCostPaid(card,act(s),s._banCostUid);
if(_bc){
s={...s};
actMut(s).grave=act(s).grave.filter(c=> c.uid !==_bc.uid);
actMut(s).banish=[_bc,...(act(s).banish||[])];
s=L(s,`${act(s).name}: ${_bc.name} is banished from the graveyard — the additional cost is paid.`);
banPaid=true;
}
}
if(s._banCostUid !==undefined){s={...s};delete s._banCostUid;}


const usurpOps=usurped&&isAttack(card)?(fxParse(usurped).onUsurp||[]):[];
const atkTrigAt=(act(s).board||[])
.map(b=>({b,trig:fxParse(b.card).atkTrigger}))
.filter(x=> x.trig);





let n={...s};
const exSide=actMut(n);














const _auraAtk=from==="aura"
?P.auraAttackOf(card,act(s),{yourTurn:actorOf(s)===s.turnPlayer,
discount:bAct(s).auraDiscount}):null;
const _allyCost=from==="ally"?((allyAttack(card)||{}).cost||0)
:_auraAtk?(_auraAtk.cost||0):null;









const _costO=P.costCtx(s,actorOf(s));


const _price=(s._heldPrice&&s._heldPrice.uid===card.uid)?s._heldPrice.cost
:effCost(card,act(s),_costO);
















{const _chi=P.abChiCost(card);
if(_chi){
if(P.chiFloating(act(s))< _chi)
return L(n,`${card.name} costs ${_chi} Chi and ${act(s).name} `
+ `${sv(act(s),"hold")} ${P.chiFloating(act(s))} — `
+ "only a Chi pays a Chi cost. Nothing happens.");







n=L(n,`${act(s).name}: ${_chi} Chi spent — a Chi pays for Chi `
+ "and resource costs alike; a resource point pays only its own.");
}}





exSide.res=act(s).res -(_allyCost !=null?_allyCost + P.costTaxes(card,act(s),_costO,from)
:_price);
exSide.paySel=[];















if(n._addPaid&&fx.addPay&&act(s).res >=_price + fx.addPay.cost){
exSide.res=exSide.res - fx.addPay.cost;
n=L(n,`${card.name}: the additional ${fx.addPay.cost} is paid.`);
}else if(n._addPaid){



n={...n,_addPaid:false};
n=L(n,`${card.name}: not enough floating for the additional cost — it goes unpaid.`);
}










{const off=(act(s).costOff||[]);
const i=off.findIndex(e=> e&&P.qualMatches(e.q,card));
if(i >=0){
exSide.costOff=off.slice(0,i).concat(off.slice(i + 1));
n=L(n,`${card.name} cost ${off[i].amt} less — that grant is spent.`);
}}




if(P.nextTurnTax(act(s))> 0&&P.isActionPaid(card,from))
exSide.nextTurn=(act(s).nextTurn||[]).map((e,i,arr)=>
(e&&e.ready&&!e.spent&&e.kind==="firstActionTax"
&&arr.findIndex(x=> x&&x.ready&&!x.spent&&x.kind==="firstActionTax")===i)
?{...e,spent:true}:e);






















n=frostShatter(n,card.name);

if(from==="hand"){actMut(n).hand=act(n).hand.filter((_,i)=>i!==idx);}
if(from==="arsenal"){actMut(n).arsenal=null;}
if(from==="grave"){actMut(n).grave=act(n).grave.filter((_,i)=>i!==idx);}
if(from==="banish"){actMut(n).banish=act(n).banish.filter((_,i)=>i!==idx);


if(P.isCardPlay(from))actMut(n).hist={...act(n).hist,banPlay:((act(n).hist||{}).banPlay||0)+ 1};}
if(from==="weapon"||from==="hero"){actMut(n).weaponUsed={...act(n).weaponUsed,[card.uid]:true};}






































if(from==="hero"&&card.uid==="hpow"
&&P.tapsToActivate(((bAct(n).heroRec)||{}).tx||"")){
actMut(n).heroTapped=true;




















n=L(n,`${card.name}: ${sv(act(n),"tap")} to pay — `
+ "tapped until their own untap step (CR 4.4.3d).");
}






























if(from==="board"){
const _te=act(n).board.find(x=> x&&("bp" + x.uid)===card.uid);


if(_te&&card._oncePerTurn)actMut(n).weaponUsed={...(act(n).weaponUsed||{}),[card.uid]:true};
if(_te&&P.tapsToActivate(card._line||_te.card.tx||"")){
actMut(n).board=act(n).board.map(x=> x===_te?{...x,spent:true}:x);
n=L(n,`${_te.card.name}: ${sv(act(n),"tap")} it to pay — `
+ "untaps in their own untap step (CR 4.4.3d).");
}
}









let _destroyWant;
{const _sc=P.abSoulCost(card);




const _want=n._soulCostUids;
delete n._soulCostUids;

_destroyWant=n._destroyUid;
delete n._destroyUid;
if(_sc){




if((act(n).soul||[]).length < _sc)
return L(n,`${card.name} — ${act(n).name}: ${(act(n).soul||[]).length} in the soul, and it costs ${_sc}. Nothing happens.`);
else{
const _before=act(n).soul||[];
n=banishFromSoul(n,_sc,_want);
const _gone=_before.filter(c=> !(act(n).soul||[]).includes(c));
n=L(n,`${act(n).name}: ${_gone.map(c=> c.name).join(", ")||_sc} banished from the soul — the cost is paid.`);
}
}}

































{const _dc=P.abDiscardCost(card);
if(_dc){

const _hand=P.handFree(act(n));






const _pass=PR.promptFilter(_dc),_want=n._discCostUid;
let _i=_want !=null?_hand.findIndex(c=> c&&c.uid===_want&&_pass(c)):-1;
if(_i < 0)_i=_hand.findIndex(_pass);
delete n._discCostUid;
if(_i < 0)
return L(n,`${card.name} — ${sv(act(n),"hold")} no ${card._discardSubject||"card"} to discard. Nothing happens.`);
const _paid=_hand[_i];
const _sd=actMut(n);
_sd.hand=(_sd.hand||[]).filter(c=> c !==_paid);
_sd.grave=[Object.assign({},_paid,{_gy:n.turn})].concat(_sd.grave||[]);




n=L(n,`${act(n).name} ${isSecondPerson(act(n).name)?"discard":"discards"} `
+ `${_paid.name} — the cost is paid.`);
}}














if(P.abSelfBanish(card)){
const _bu=card._banishGear;
actMut(n).gear=act(n).gear.map(x=> x.uid===_bu
?Object.assign({},x,{destroyed:true,_banished:true}):x);
n=L(n,`${card.name.replace(/ — ability$/,"")} is banished — the rest of the cost is paid.`);
}






















if(P.abFlipUp(card)){
const _fu=card._flipGear;
const _fg=act(n).gear.find(x=> x.uid===_fu);
if(!_fg||!_fg._faceDown)
return L(n,`${card.name.replace(/ — ability$/,"")} is already face-up — nothing happens.`);
actMut(n).gear=act(n).gear.map(x=> x.uid===_fu
?Object.assign({},x,{_faceDown:false}):x);
n=L(n,`${_fg.name} is turned face-up — the rest of the cost is paid.`);
}
























{const _dn=P.abDestroyBoard(card);
if(_dn){



const _de=P.boardEntryNamed(act(n),_dn,_destroyWant);
if(!_de)
return L(n,`${card.name} — ${sv(act(n),"control")} no ${_dn}. Nothing happens.`);
actMut(n).board=act(n).board.filter(x=> x !==_de);
actMut(n).grave=[...gy(n.turn,_de.card),...act(n).grave];
n=L(n,`${act(n).name}: ${_de.card.name} is destroyed — the cost is paid.`);
n=payLeave(n,_de.card,actorOf(n));
n=payDestroyed(n,[_de.card],actorOf(n));
}}





















if(from==="ally"){
const aa=allyAttack(card);
if(aa){



if(aa.taps)actMut(n).board=act(n).board.map(b=>
b&&b.uid===card.uid?{...b,spent:true}:b);
if(aa.oncePerTurn)actMut(n).weaponUsed=
{...act(n).weaponUsed,["ally" + card.uid]:true};
}
}





if(from==="aura"&&_auraAtk){
if(_auraAtk.taps)actMut(n).board=act(n).board.map(b=>
b&&b.uid===card.uid?{...b,spent:true}:b);
if(_auraAtk.oncePerTurn)actMut(n).weaponUsed=
{...act(n).weaponUsed,["aura" + card.uid]:true};





actMut(n).hist={...act(n).hist,
auraAtkNames:[...(act(n).hist.auraAtkNames||[]),card.name]};
}



if(bAct(n).viseraiPassive&&P.isCardPlay(from)&&(card.ty||[]).some(t=> /^runeblade$/i.test(String(t)))
&&act(n).hist.non>0){n=mkRune(n,1);n=L(n,`Viserai's rite — a non-attack action card already down, so this Runeblade card conjures a Runechant (now ${runeCount(act(n))}).`);n=runesMade(n,1);}
const preHP=foe(n).hp;





const attacking=isAttack(card)||from==="weapon"||from==="ally"||from==="aura";














const _activation=from==="weapon"||from==="hero"||from==="board"||from==="ally"||from==="aura";
const _allyAtk=from==="ally"?allyAttack(card):null;











const _auraGa=!!(_auraAtk&&(_auraAtk.ga||(_auraAtk.gaWithCounters
&&((act(n).counters[card.uid]||{}).pow||0)> 0)));
let ga=_auraAtk?_auraGa
:_allyAtk?!!_allyAtk.ga
:(!_activation&&abilityGa(card))?false





















:card._attackRx?(card.kw||[]).some(k=>/^go again$/i.test(String(k)))















:(isAR(card)&&!isAttack(card))?printedKw(card,"go again")


























:from==="weapon"?attackLineGa(card)
:fx.ga;
if(card._arsGA&&card._upTurn===n.turn)ga=true;


































if(P.isCardPlay(from)&&isAttack(card)){
const _kws=(card.kw||[]).map(k=> String(k).toLowerCase()).filter(k=> P.printedKw(card,k));
const _fk=bAct(n).firstAtkGaKw;
if(_fk&&_kws.indexOf(_fk)>=0&&(act(n).hist.atkKws||[]).indexOf(_fk)< 0){
ga=true;
n=L(n,`${heroAbilityName(n)}: ${card.name} is the first ${_fk} attack action card played this turn — go again.`);
}
const _seen=act(n).hist.atkKws||[],_new=_kws.filter(k=> _seen.indexOf(k)< 0);
if(_new.length)actMut(n).hist={...act(n).hist,atkKws:[..._seen,..._new]};
}
if(from==="grave"){
const _gk=P.gyFirstGaKw(act(n));
if(_gk&&P.printedKw(card,_gk)
&&!(act(n).hist.gyFirstKw||[]).some(k=> k===_gk)){
ga=true;
actMut(n).hist={...act(n).hist,
gyFirstKw:[...(act(n).hist.gyFirstKw||[]),_gk]};
n=L(n,`${P.gyFirstGaSource(act(n)).name}: ${card.name} is the first ${_gk} card out of the graveyard this turn — go again.`);
}
}





{const _iq=takeInstantNext(n,card,{from});
if(_iq&&_iq.amp){actMut(n).amp=act(n).amp + _iq.amp;hear({k:"amp",to:actorOf(n),e:_iq,n:_iq.amp});
n=L(n,`${card.name} is what that grant was waiting for — +${_iq.amp} arcane.`);}
else if(_iq)n=L(n,`${card.name} is what that grant was waiting for.`);}























































const chargedWay=[];
if(fx.chargeCost){





















for(const cu of(n._chargeUids||[])){
const picked=act(n).hand.find(c2=> c2&&c2.uid===cu);
if(!picked)continue;
chargedWay.push({pitch:picked.pitch,ty:picked.ty||[]});



actMut(n).soul=[picked,...act(n).soul];
actMut(n).hist=P.soulPutNote(act(n).hist,[picked]);
actMut(n).hand=act(n).hand.filter(c2=> c2.uid !==picked.uid);
n=creditCharge(n,picked);
n=soulEntered(n,[picked]);
}
}
n._chgWay=chargedWay;

























let fused=false;
if(fx.fusionCost){
const offer=P.fusionOffer(card,act(n),card.uid);
const pick=(offer&&n._fuseUid !=null&&offer.uids.indexOf(n._fuseUid)>=0)
?act(n).hand.find(c2=> c2&&c2.uid===n._fuseUid):null;
fused=!!pick;

if(pick)actMut(n).hand=act(n).hand.map(c2=> c2&&c2.uid===pick.uid?G.markKnown(c2,"_kh"):c2);




n=L(n,fused
?`${sv(act(n),"reveal")} ${pick.name} from hand — ${card.name} is fused (Fusion).`
:(offer||P.handVeiled(act(n),card.uid))
?`${card.name}: the ${fx.fusionCost.types.join("/")} reveal was declined — not fused.`
:`${sv(act(n),"hold")} no ${fx.fusionCost.types.join("/")} card to reveal — ${card.name} is not fused.`);
}














const insteadKinds=new Set();











n._discWay=[];



n._tookWay=[];




delete n._returnSelf;
n._kwGrant=[];









if(card._upTurn===n.turn&&(card._arsKw||[]).length){
n._kwGrant=[...n._kwGrant,...card._arsKw.map(x=> String(x).toLowerCase())];
n=L(n,`${card.name} came out of the arsenal with ${card._arsKw.join(" and ")}.`);
}
n._dmgWay=0;
n._dmgWayAlly=false;

n._arcTgt=!(P.isAttack(card))&&opts&&opts.target&&opts.target.kind==="ally"?opts.target:null;
n._dmgDeferred=0;
n._discDeferred=0;
n._arsWay=0;
n._costWay=[];





const _rxRoute=!!card._attackRx
||(isAR(card)&&!isAttack(card)&&!!n.pend&&n.pend.by===actorOf(n));
const preRan=new Set();
if(fx.ops.some(o=>o[0]==="discardRandom")){
const pre=fx.ops.filter(o=>o[0]==="draw"||o[0]==="discardRandom");
n=runOps(n,pre,card.name);
pre.forEach(o=>preRan.add(o));
}




















if(fx.ops.some(o=>o[0]==="eachArsPut")){
const pre=fx.ops.filter(o=>o[0]==="eachArsPut");
n=runOps(n,pre,card.name);
pre.forEach(o=>preRan.add(o));
}























if(attacking&&fx.ops.some(o=>o[0]==="atkBuff")){
const pre=fx.ops.filter(o=>o[0]==="atkBuff");
n=runOps(n,pre,card.name);
pre.forEach(o=>preRan.add(o));
}















if(isAtkActionCard(card)&&from !=="weapon"&&from !=="ally"&&from !=="aura")
n=ctrClock(n,"atkPlay");



if(usurpedEntry){
const _mk=usurpOps.filter(o=> o[0]==="rune");
if(_mk.length){
n=L(n,`${usurped.name} was usurped — and it pays out.`);
n=runOps(n,_mk,usurped.name);
}
n=payDestroyed(n,[usurped],actorOf(n));
}
if(card._drac&&act(n).dracCard){
actMut(n).dracCard=false;
n=L(n,`${card.name} is Draconic \u2014 the grant is spent.`);
}








if(!attacking)n=L(n,`${act(n).name} ${/^you$/i.test(act(n).name||"")?"play":"plays"} ${card.name}${from==="weapon"||from==="hero"||from==="board"?" — activated":""}.`);


const _notMetSaid=new Set();
fx.conds.forEach(({cond,op,instead,atkHero,wpnOnly})=>{





if(wpnOnly&&from !=="weapon")return;





if(op&&op[0]==="ctrSelf"&&!P.isCardPlay(from))return;





if(/^way:/.test(cond))return;






if(_rxRoute&&RX_CONDS.indexOf(cond)>=0)return;











if(attacking&&isLateCond(cond))return;




if(atkHero&&!heroTarget){
n=L(n,`${card.name} is attacking an ally — its "attacks a hero" trigger does not fire.`);
return;
}
if(cond==="defLt2")return;






if((cond==="discard6"||cond==="discard6way")&&fx.addCost&&fx.addCost.discard)return;
if(cond==="discard6"){

if(!had6ThisTurn(n)){n=L(n,`${card.name}: nothing with 6+ power has hit ${sp(act(n))} graveyard this turn.`);return;}
if(op[0]==="ga")ga=true;
else if(op[0]==="self"&&attacking)n._condSelf=(n._condSelf||0)+op[1];







else if(op[0]==="piercing"&&attacking)n._condPierce=(n._condPierce||0)+op[1];
else n=runOps(n,[op],card.name);
n=L(n,`${card.name}: a 6+ power card is already in the graveyard — the bonus is live.`);
return;
}












const dracLinks=P.dracLinks(n.chain,actorOf(n))
+(attacking&&P.dracNow(card,act(n))?1:0);



const met=condMetNow(n,s,card,from,cond,{chargedWay,fused,dracLinks,banPaid});
const why=condWhy(n,cond,chargedWay,false,dracLinks);
if(!met){
if(!_notMetSaid.has(cond))n=L(n,`${card.name}: condition not met (${why}).`);
_notMetSaid.add(cond);
return;}
if(instead){insteadKinds.add(op[0]);
n=L(n,`${card.name}: the condition holds — ${op[0]} ${op[1]} REPLACES the printed value.`);}
if(op[0]==="ga")ga=true;
else if(op[0]==="self"&&attacking)n._condSelf=(n._condSelf||0)+op[1];
else if(op[0]==="piercing"&&attacking)n._condPierce=(n._condPierce||0)+op[1];
else n=runOps(n,[op],card.name,card);
});





































if(card.pitch===3)actMut(n).hist={...act(n).hist,blue:(act(n).hist.blue||0)+1};
if(card.pitch===1)actMut(n).hist={...act(n).hist,red:(act(n).hist.red||0)+1};






if(!P.isActivation(card,from))
actMut(n).hist={...act(n).hist,playNames:[...(act(n).hist.playNames||[]),norm(card.name)]};






else if(from==="board"){
const _ae=(act(n).board||[]).find(x=> x&&("bp" + x.uid)===card.uid);
if(_ae&&_ae.card)actMut(n).hist={...act(n).hist,
actNames:[...(act(n).hist.actNames||[]),norm(_ae.card.name)]};
}








if(attacking&&P.isCardPlay(from)){
const _ty=playTyOf(card);
if(_ty.length)actMut(n).hist={...act(n).hist,playTy:[...(act(n).hist.playTy||[]),_ty]};
}




























const holdWayRider=(nn,add)=>{
const q=nn.promptQ||[];
let at=-1;
for(let i=q.length - 1;i >=0;i--)
if(q[i]&&(q[i].tag==="soak"||q[i].ward)&&q[i].src===card.name&&q[i].by===actorOf(nn)){at=i;break;}
if(at < 0)return null;




const prev=q[at].wayRider||{card:card.name,seat:actorOf(nn),fused:!!fused,conds:[]};
const rider={...prev,
conds:[...prev.conds,...(add.conds||[])],
tapSpec:add.tapSpec||prev.tapSpec||null};
return{...nn,promptQ:q.map((sp,i)=> i===at?{...sp,wayRider:rider}:sp)};
};
const runWayConds=(nn,grantGa)=>{
const held=[];
for(const{cond,op}of fx.conds){
if(!/^way:/.test(cond))continue;
if(/^way:dealt/.test(cond)&&(nn._dmgDeferred||0)> 0){held.push({cond,op});continue;}



if(/^way:(discardPitch|took)/.test(cond)&&(nn._discDeferred||0)> 0){
const hd=attachDiscardRider(nn,card.name,actorOf(nn),{conds:[{cond,op}]});
if(hd){nn=L(hd,`${card.name}: that waits on which card is discarded.`);continue;}
}
if(!thisWayMet(cond,{disc:nn._discWay,dmg:nn._dmgWay,ars:nn._arsWay,
took:nn._tookWay,fused,ally:!!nn._dmgWayAlly})){
nn=L(nn,wayMissLine(card.name,cond));
continue;
}
if(op[0]==="ga"){grantGa();nn=L(nn,`${card.name}: it happened this way — go again.`);}
else nn=runOps(nn,[dealtX(op,nn._dmgWay||0)],card.name);
}
if(held.length){
const h=holdWayRider(nn,{conds:held});
if(h)nn=L(h,`${card.name}: whether its damage lands waits on ${(h.promptQ||[]).some(q=> q&&q.ward&&q.wayRider)?"which ward goes":"the arcane barrier"}.`);
}
return nn;
};
























const arsPutQueue=(nn)=>{
if(!fx.arsenalPut)return nn;
if(fx.arsenalPut.needEmpty?arsEmpty(act(nn)):arsFree(act(nn))> 0){
nn.promptQ=[...(nn.promptQ||[]),{
tag:"pick",side:actorOf(nn),src:card.name,
zone:"hand",to:"arsenal",filter:fx.arsenalPut.filter,min:0,max:1,
ops:fx.arsenalPut.ops,arsStamp:fx.arsenalPut.stamp,faceUp:true,
title:"Put an arrow face up in your arsenal?",
hint:MAY + " An effect that needs the arrow face up in the arsenal will work."}];
return nn;
}
return L(nn,fx.arsenalPut.needEmpty
?`${card.name}: it needs an empty arsenal — the rest of the card still resolves.`
:`${card.name}: ${sp(act(n))} arsenal is occupied — the rest of the card still resolves.`);
};
if(attacking){





actMut(n).hist={...act(n).hist,atkNames:[...(act(n).hist.atkNames||[]),norm(card.name)],




atkTy:[...(act(n).hist.atkTy||[]),{tt:String(card.tt||"")+(card._drac?" Draconic":""),
ty:(card.ty||[]).slice(),play:P.isCardPlay(from)}]};


if(heroTarget)n=noteAttacked(n,1 - actorOf(n));

const gave=EAR.fn?[]:null;let _named=0;
if(act(n).namedBuff&&act(n).namedBuff.name===norm(card.name)){
_named=act(n).namedBuff.amount;gift(gave,_named,{named:true});
n._condSelf=(n._condSelf||0)+ act(n).namedBuff.amount;
n=L(n,`${card.name} was primed — +${act(n).namedBuff.amount} power.`);
actMut(n).namedBuff=null;
}
const declOps=fx.ops.filter(o=>o[0]==="reveal"||o[0]==="revPitch"||o[0]==="revColorPitch");
if(declOps.length)n=runOps(n,declOps,card.name);

const pb=fx.ops.filter(o=>o[0]==="perBoost").reduce((a2,o)=>a2+o[1],0);
if(pb){const add=pb*(n.boostChain||0);
n._condSelf=(n._condSelf||0)+add;
n=L(n,`${card.name}: ${n.boostChain||0} boost${(n.boostChain||0)===1?"":"s"} on this chain — +${add} power.`);}






const pch=fx.ops.filter(o=>o[0]==="perChainHit").reduce((a2,o)=>a2+o[1],0);
if(pch){const _hits=P.chainHits(n.chain),add=pch*_hits;
n._condSelf=(n._condSelf||0)+add;
n=L(n,`${card.name}: ${_hits} attack${_hits===1?" has":"s have"} hit this chain — +${add} power.`);}














const qCtx={from,atk:true,boosted:isBoostPlay(n,card)};
const qBuff=(act(n).buffQ||[]).filter(b=>qualMatches(b.q,card,qCtx)).reduce((a2,b)=>a2+b.amt,0);






const qKept=(act(n).buffQ||[]).filter(b=>!b.once&&!qualMatches(b.q,card,qCtx));





const _qr=(act(n).buffQ||[]).filter(b=>b.rider&&qualMatches(b.q,card,qCtx));
const qRider=_qr.reduce((a2,b)=>a2.concat(b.rider.onHit||[]),[]);



const qRiderHero=_qr.reduce((a2,b)=>a2.concat(b.rider.onHitHero||[]),[]);





const qRiderCond=_qr.reduce((a2,b)=>a2.concat(b.rider.condOnHit||[]),[]);




const qNoDrx=_qr.filter(b=>b.rider.noDrx)
.map(b=>({from:b.rider.noDrx===true?null:b.rider.noDrx,src:b.src||null}));
if(qRider.length)n=L(n,`${card.name} carries a granted ability into the chain.`);











for(const b of _qr){
if(b.rider.gaIf !=="fused")continue;
if(fused){ga=true;n=L(n,`${card.name} was fused — that grant carries go again.`);}
else n=L(n,`${card.name}: that grant's go again needed this to be fused.`);
}


const arsPow=(card._arsPow&&card._upTurn===n.turn)?card._arsPow:0;

















const banPow=card._banPow||0;













const payOrLose=fx.ops.find(o=>o[0]==="payOrLose");
let payPenalty=0;
if(payOrLose){
const[,penAmt,cost]=payOrLose;
const reach=act(n).res + P.payCeiling(act(n),card);
if(reach < cost){payPenalty=-penAmt;n=L(n,`${card.name}: the cost can't be paid, even by pitching — it gets -${penAmt}{p}.`);}
else n.promptQ=[...(n.promptQ||[]),{tag:"pay",side:actorOf(n),src:card.name,cost,
ops:[],elseOps:[["self",-penAmt]],
title:`Pay ${cost}, or lose ${penAmt} power?`,
hint:`Unless ${cost} is paid, ${card.name} attacks with ${penAmt} less power.`}];
}









const frail=frailtyCount(act(n));
const frailPen=(frail&&(from==="weapon"||(from==="arsenal"&&isAttack(card))))?-frail:0;
if(frailPen)n=L(n,`Frailty saps ${card.name} by ${-frailPen}{p} — ${from==="weapon"?"a weapon attack":"an attack action from arsenal"}.`);











































const _sm=bAct(n).stealthMarkedBuff||0;
const smBuff=0,smRider=[];
const smCand=(_sm&&printedKw(card,"stealth")&&heroTarget)?_sm:0;






let faBuff=0;
if((act(n).hist.atk||0)===0){
for(const b of(act(n).board||[])){
const f=b&&b.card?(P.fxParse(b.card).firstAtk||0):0;
if(f > 0){faBuff +=f;gift(gave,f,{src:b.card.name});n=L(n,`${b.card.name}: the first attack this turn gets +${f}{p}.`);}
}
}






const _firstOf=(q,playedOnly)=>{
const seen=(act(n).hist.atkTy||[]).filter(e=> e&&(!playedOnly||e.play));
return seen.length > 0&&qualMatches(q,card,{...qCtx})
&&seen.filter(e=> qualMatches(q,e,{atk:true,from:qCtx.from})).length===1;
};
let fpBuff=0;
const _loseKw=[];
for(const b of(act(n).board||[])){
if(!b||!b.card)continue;
const bfx=P.fxParse(b.card);
for(const g of(bfx.firstPlayBuff||[]))
if(P.isCardPlay(from)&&_firstOf(g.q,true)){
fpBuff +=g.n;gift(gave,g.n,{src:b.card.name});n=L(n,`${b.card.name}: ${card.name} is the first ${P.qualLabel(g.q).replace(/^an? /,"")} played this turn — +${g.n}{p}.`);}
for(const g of(bfx.firstLoseKw||[]))
if(_firstOf(g.q,false)&&_loseKw.indexOf(g.kw)< 0){
_loseKw.push(g.kw);n=L(n,`${b.card.name}: ${card.name} loses ${g.kw}.`);}
}
faBuff +=fpBuff;
const bonus=(fx.self||0)+(n._condSelf||0)+act(n).buffNext+qBuff+arsPow+banPow+payPenalty+frailPen+smBuff+faBuff;







const _pierce=n._condPierce||0;















const powCtr=(from==="weapon"||from==="aura")
?((act(n).counters[card.uid]||{}).pow||0):0;
























const base=basePowOf(card,from,n)+ powCtr;
let total=base + bonus;
gift(gave,(fx.self||0)+(n._condSelf||0)- _named + payPenalty,{own:true});gift(gave,act(n).buffNext,{next:true});gift(gave,arsPow + banPow,{mark:card.uid});
if(gave&&qBuff)act(n).buffQ.filter(b=>qualMatches(b.q,card,qCtx)).forEach(b=> gift(gave,b.amt,{e:b}));
gift(gave,frailPen,{src:"Frailty"});gift(gave,powCtr,{ctr:card.uid});
if(powCtr)n=L(n,`${card.name} carries +${powCtr}{p} in counters — it swings at ${base}.`);


actMut(n).buffNext=0;actMut(n).buffQ=qKept;delete n._condSelf;delete n._condPierce;






















if(act(n).gaNext){ga=true;actMut(n).gaNext=false;n=L(n,`${card.name} is the attack that grant was waiting for — go again.`);}





let gaRider=[],gaRiderHero=[],gaSrc=null;
{const _gq=takeGaNext(n,card,qCtx);
if(_gq){ga=true;n=L(n,`${card.name} is what that grant was waiting for — go again.`);
if(_gq.rider){
gaRider=_gq.rider.onHit||[];
gaRiderHero=_gq.rider.onHitHero||[];
if(gaRider.length||gaRiderHero.length)gaSrc=_gq.src||null;
if(gaRider.length||gaRiderHero.length)
n=L(n,`${card.name} carries a granted ability into the chain.`);}}}

























const _held=takeDefCap(n,card,qCtx);
if(_held)n=L(n,`${card.name} is what that restriction was waiting for — no more than ${_held.n} ${_held.count==="nonBlock"?"non-block":"hand"} card${_held.n===1?"":"s"} may defend it.`);
const _cap=defCap(card,_held,{kwGrant:n._kwGrant});
const runeOnHit=act(n).runeHitNext||0;if(runeOnHit)actMut(n).runeHitNext=0;


























if(fx.addCost&&fx.addCost.discard&&(n._addDiscPaid||act(n).hand.length)){
let _pc;
if(n._addDiscPaid){_pc={game:n,discarded:n._addDiscPaid};delete n._addDiscPaid;}
else _pc=payAddCost(n,card,fx);
n=_pc.game;
const bigDiscard=_pc.discarded.some(c2=>pow6(c2,bAct(n)));
fx.conds.filter(x=>x.cond==="discard6"||x.cond==="discard6way").forEach(({op})=>{
if(bigDiscard){if(op[0]==="ga")ga=true;else n=runOps(n,[op],card.name);n=L(n,`${card.name}: a 6+ power card was fed to the cost — bonus triggers.`);}
else n=L(n,`${card.name}: nothing 6+ power discarded — bonus skips.`);
});




}else if(fx.addCost&&fx.addCost.discard&&fx.conds.some(x=>x.cond==="discard6"||x.cond==="discard6way")){
n=L(n,`${card.name}: no card in hand to discard to the cost — bonus skips.`);
}
let declNote="";
let boostAfter=null;
if(isBoostPlay(n,card)){
const top=act(n).deck[0];
actMut(n).deck=act(n).deck.slice(1);actMut(n).banish=[...act(n).banish,top];
n.boostChain=(n.boostChain||0)+1;
const mech=P.boostPays(top);
if(mech)ga=true;







boostAfter={top,line:`Boost: ${top.name} banished${mech?" — Mechanologist, go again!":"."}`};




















































}






if(from==="weapon"&&card.addRust){const cur=(act(n).counters[card.uid]||{});actMut(n).counters={...act(n).counters,[card.uid]:{...cur,rust:(cur.rust||0)+1}};declNote +=` Rust counter placed — now ${(cur.rust||0)+1}.`;}
if(from==="weapon"&&card.needSteam){const cur=(act(n).counters[card.uid]||{});actMut(n).counters={...act(n).counters,[card.uid]:{...cur,steam:Math.max(0,(cur.steam||0)-1)}};declNote +=` Steam counter spent.`;}


























if(usurped){
total +=2;gift(gave,2,{own:true});
declNote +=` Usurp — ${sv(act(n),"destroy")} a ${usurped.name} to pay for it, and ${card.name} gets +2 power.`;
if(usurpOps.some(o=> o[0]==="ga")){ga=true;declNote +=` ${usurped.name} gives it go again.`;}
}
{
const _dbf=P.nextTurnDebuff(act(n),"firstAtkMinus");
if(_dbf > 0){
gift(gave,Math.max(0,total - _dbf)- total,{curse:"firstAtkMinus"});total=Math.max(0,total - _dbf);
let _done=false;
actMut(n).nextTurn=(act(n).nextTurn||[]).map(e=>{
if(_done||!(e&&e.ready&&!e.spent&&e.kind==="firstAtkMinus"))return e;
_done=true;return{...e,spent:true};
});
declNote +=` The crush still tells — this attack is ${_dbf} weaker.`;
}
}












if(atkTrigAt.length){





const route=from==="weapon"?"weapon":from==="ally"?"ally":"atk";
const fire=atkTrigAt.filter(x=>(x.trig.on||[]).indexOf(route)>=0);
if(fire.length){
const uids=new Set(fire.map(x=> x.b.uid));




actMut(n).board=act(n).board.filter(b=> !uids.has(b.uid));
n=fileDestroyed(n,fire.map(x=> x.b),actorOf(n));
n=payDestroyed(n,fire.map(x=> x.b.card),actorOf(n));
let arcCount=0,arcDmg=0,arcName="";
for(const x of fire){
for(const op of x.trig.ops){
if(op[0]==="ga"){ga=true;declNote +=` ${x.b.card.name} pops — the attack goes again.`;}
else if(op[0]==="pump"){total +=op[1];gift(gave,op[1],{src:x.b.card.name});declNote +=` ${x.b.card.name} pops for +${op[1]} power.`;}











else if(op[0]==="wpnAgain"){
const wu={...(act(n).weaponUsed||{})};delete wu[card.uid];
actMut(n).weaponUsed=wu;
{const _m=` ${x.b.card.name} pops — ${card.name} may swing once more this turn.`;if(!declNote.includes(_m))declNote +=_m;}
}
else if(op[0]==="arcane"){arcCount++;arcDmg +=op[1];arcName=x.b.card.name;









n=arcaneHit(n,1-actorOf(n),op[1],x.b.card.name);}
}
}
if(arcCount){









n.hitSeq=n.hitSeq + 1;n.lastDmg=arcDmg;
declNote +=` ${arcCount} ${arcName}${arcCount>1?"s":""} pop for ${arcDmg} arcane`
+ `${runeCount(act(n))?` (${runeCount(act(n))} still on the board)`:""}.`;
n=winCheck(n);
if(n.over)return n;
}
}
}






{const _cap=capNoPump(n,card,total);gift(gave,_cap - total,{curse:"noPump"});total=_cap;}
if(gave)hear({k:"swing",by:actorOf(n),card,base:base - powCtr,total,gave});



























n.pend={card,from,by:actorOf(n),defCap:_cap||null,total,ga,_qCtx:qCtx,...(powCtr?{ctr0:powCtr}:{}),ops:fx.ops.filter(o=>o[0]!=="reveal"&&o[0]!=="revPitch"&&o[0]!=="revColorPitch"&&o[0]!=="payOrLose"&&o[0]!=="perBoost"&&o[0]!=="perChainHit"&&o[0]!=="perEquipDef"&&o[0]!=="piercing"&&!preRan.has(o)),onHit:[...fx.onHit,...qRider,...gaRider,...smRider],onHitHero:[...(fx.onHitHero||[]),...qRiderHero,...gaRiderHero],condOnHit:[...(fx.condOnHit||[]),...qRiderCond],...(qNoDrx.length?{noDrx:qNoDrx}:{}),chargedWay,fused,...(loseKwOf(_loseKw,_qr).length?{loseKw:loseKwOf(_loseKw,_qr)}:{}),...(smCand?{_sm:smCand}:{}),lateConds:fx.conds.filter(x=>isLateCond(x.cond)),lateOps:[...fx.ops.filter(o=>o[0]==="perEquipDef"||o[0]==="piercing"),...(_pierce?[["piercing",_pierce]]:[])],runeOnHit,...(usurped?{usurped:true}:{}),...(hitSrcOf(card,fx,_qr,gaSrc).length?{hitSrc:hitSrcOf(card,fx,_qr,gaSrc)}:{})};
if(gave)(n.pend.lateOps||[]).forEach(o=>{if(o[0]==="piercing")hear({k:"pierce",src:card.name,n:o[1]});});
n.stack=[{k:"atk",label:`${card.name} — attack ${total}`}];










if((fx.onAtkHero||[]).length&&!cleared){
if(heroTarget){
n=runOps(n,fx.onAtkHero,card.name);
n=winCheck(n);
if(n.over)return n;
}else n=L(n,`${card.name} is attacking an ally — its "attacks a hero" ability does not fire.`);
}













if((fx.onAtk||[]).length&&!cleared){
n=runOps(n,fx.onAtk,card.name);
n=winCheck(n);
if(n.over)return n;
}










n=runWayConds(n,()=>{ga=true;if(n.pend)n.pend={...n.pend,ga:true};});
















































n=arsPutQueue(n);









if(fx.optCost&&((fx.optCost.trigger==="attacks"&&!cleared)||fx.optCost.trigger==="play")){
n.promptQ=[...(n.promptQ||[]),optCostSpec(fx.optCost,card,actorOf(n),false)];
}




if(fx.millCost&&fx.millCost.trigger==="attacks"){
n.promptQ=[...(n.promptQ||[]),millCostSpec(fx.millCost,card,actorOf(n))];
}
if(hasKw(card,"intimidate")&&foe(n).hand.length&&!cleared){

const _it=intimidateFoe(n);n=_it.game;
declNote +=` Intimidate — ${_it.note}`;
}

















const _printed=basePowOf(card,from,n);

const _s= /^you$/i.test(act(n).name||"")?"":"s";


n=L(n,`${act(n).name} ${from==="weapon"?"swing"+_s:from==="ally"?"send"+_s
:from==="aura"?"turn"+_s:"play"+_s} ${card.name}`
+(from==="aura"?" on them — a ward made a weapon,":" —")
+ ` ${total} power on the chain`
+(total !==_printed?` (printed ${_printed})`:"")
+(ga?", and it goes again":"")+ ".");




if(boostAfter){
const top=boostAfter.top;
const bb=(fxParse(top).boostBanish)||[];
n=L(n,boostAfter.line +(bb.length?` ${top.name}'s boost trigger fires.`:""));
if(bb.length)n=runOps(n,bb,top.name);
n=ctrClock(n,"boost");
}













n._declared={card,total,declNote};
return n;
}else{
if(fx.addCost&&fx.addCost.discard&&(n._addDiscPaid||act(n).hand.length)){
if(n._addDiscPaid)delete n._addDiscPaid;
else n=payAddCost(n,card,fx).game;
}






if(from==="hero"&&card.sd){actMut(n).gear=act(n).gear.map(x=>("gp"+x.uid)===card.uid?{...x,destroyed:true}:x);n=L(n,"The piece shatters — cost paid.");}



















n=runOps(n,_rxRoute?[]:fx.ops.filter(o=>!insteadKinds.has(o[0])&&!preRan.has(o)),card.name,card);












if(fx.tapCost&&fx.tapCost.when==="dealt"&&!act(n).heroTapped){
const tapSpec={
tag:"pay",side:actorOf(n),src:card.name,cost:0,
tapHero:true,ops:fx.tapCost.ops,
title:"Tap " + act(n).name + " for the extra effect?",
hint:MAY + " Your hero stays tapped until the end of your turn."};

const h=(n._dmgWay||0)===0&&(n._dmgDeferred||0)> 0?holdWayRider(n,{tapSpec}):null;
if(h)n=h;
else if((n._dmgWay||0)> 0)n.promptQ=[...(n.promptQ||[]),tapSpec];
}















n=runWayConds(n,()=>{ga=true;});
if(n._gaGrant){ga=true;delete n._gaGrant;}

















{const fire=atkTrigAt.filter(x=>(x.trig.on||[]).indexOf("nonAtk")>=0);
if(fire.length&&!isAttack(card)){
const uids=new Set(fire.map(x=> x.b.uid));


actMut(n).board=act(n).board.filter(b=> !uids.has(b.uid));
n=fileDestroyed(n,fire.map(x=> x.b),actorOf(n));
n=payDestroyed(n,fire.map(x=> x.b.card),actorOf(n));
for(const x of fire)for(const op of x.trig.ops){
if(op[0]==="ga"){ga=true;n=L(n,`${x.b.card.name} pops — ${card.name} goes again.`);}
}
}}


























let _rxRode=false;
if(card._attackRx){
if(!(n.pend&&n.pend.by===actorOf(n)))
n=L(n,`${card.name}: no attack of yours to react to.`);











else if(fx.daggerJab){
const jb=fx.daggerJab;
const cands=jabTargets(act(n),jb.filter,(n.pend.card||{}).uid);
if(!cands.length)
n=L(n,`${card.name}: ${sp(act(n))} board holds no ${jb.sub} off the active chain link.`);



else if(cands.length===1)n=jabResolve(n,jb,cands[0],card.name);
else n.promptQ=[...(n.promptQ||[]),{
tag:"pick",side:actorOf(n),src:card.name,min:1,max:1,jab:jb,




cards:cands.map(x=> Object.assign({},x.card,{_jab:{where:x.where,uid:x.uid}})),
title:`Which ${jb.sub} strikes?`,
hint:`It deals ${jb.amt} damage to the defending hero, counts as a hit, and is then destroyed.`}];
}
else{
const rx=attackRx(n,card,{handBlockers:(opts&&opts.handBlockers)||0,










defenders:(opts&&opts.defenders)||[]});
if(rx.why)n=L(n,rx.why);
else{n=rx.game;_rxRode=true;if(rx.pump)n=L(n,`${card.name} on the stack (+${rx.pump}).`);}
}
}
























else if(isAR(card)&&!isAttack(card)&&n.pend&&n.pend.by===actorOf(n)){
const rx=attackRx(n,card,{handBlockers:(opts&&opts.handBlockers)||0,










defenders:(opts&&opts.defenders)||[]});
if(rx.why)n=L(n,rx.why);
else{n=rx.game;_rxRode=true;n=L(n,`${card.name} on the stack (+${rx.pump}).`);}
}





else if(fx.self&&!isAttack(card)){
const _tw=pumpTargetWhy(n,card,actorOf(n));
if(_tw)n=L(n,`${_tw} — nothing to pump.`);
else n=runOps(n,[["self",fx.self]],card.name);
}
n.featured={card:{name:card.name,img:card.img,dbImg:card.dbImg,pitch:card.pitch,cost:card.cost,power:card.power,def:card.def,tt:card.tt},chip:(fx.perm?"ENTERS PLAY — ":"RESOLVED — ")+(typeAbbr(card)||"effect").toUpperCase()};






if(from==="board"&&card.sd){
const ent=act(n).board.find(x=>("bp"+x.uid)===card.uid);
if(ent){
actMut(n).board=act(n).board.filter(x=>x!==ent);
actMut(n).grave=[...gy(n.turn,ent.card),...act(n).grave];
n=L(n,`${ent.card.name} is destroyed — cost paid.`);
n=payLeave(n,ent.card,actorOf(n));
}
}
if(fx.onHit.length&&!_rxRode)n=L(n,`${card.name}: on-hit clauses need an attack — skipped.`);

























const _ret=n._returnSelf !=null&&n._returnSelf===card.uid;
const _offGrave=!!n._transcended||_ret;
if(n._transcended){
delete n._transcended;
const chi=resolveEntry(db,{name:"Inner Chi",p:0,code:null,q:1});






const chiUid=card.uid !=null?card.uid:"chi" + tokSeq();
actMut(n).hand=[...act(n).hand,G.markKnown({...chi,uid:chiUid},"_kh")];
actMut(n).hist={...act(n).hist,trans:(act(n).hist.trans||0)+1};
n=L(n,`${card.name} transcends — it flips to Inner Chi and returns to ${sp(act(n))} hand.`);





n.promptQ=(n.promptQ||[]).map(q=>
(q&&q.tag==="pick"&&q.src===card.name&&(q.zone||"hand")==="hand"&&!q.cards
&&!(q.filter&&q.filter.notUid !=null))
?{...q,filter:{...(q.filter||{}),notUid:chiUid}}:q);
}
if(_ret){
delete n._returnSelf;
if(from==="hand"||from==="arsenal"){


actMut(n).hand=[...act(n).hand,G.markKnown(card,"_kh")];
n=L(n,`${card.name} returns to ${sp(act(n))} hand.`);
}
}
if(fx.perm){



const _sd=n._selfDestruct||null;delete n._selfDestruct;





const _cs=n._ctrSelf||null;delete n._ctrSelf;
n=enterWithCounters(n,card,card.uid,actorOf(n),_cs);












const _susp=printedKw(card,"suspense")?2:0;






actMut(n).board=[...act(n).board,{card:P.spendPlayGrant(card),kind:fx.perm,spent:false,uid:card.uid,sd:_sd,susp:_susp}];if(fx.perm==="aura")actMut(n).hist={...act(n).hist,aura:(act(n).hist.aura||0)+1};n=L(n,`${card.name} enters play (${fx.perm})${_susp?` with ${_susp} suspense counters — it pays out when it leaves`:""}.`);}
else if((from==="hand"||from==="arsenal")&&!_offGrave)actMut(n).grave=[...gy(n.turn,P.spendPlayGrant(card)),...act(n).grave];
else if(from==="banish")actMut(n).grave=[...gy(n.turn,P.spendPlayGrant(card)),...act(n).grave];
else if(from==="grave")actMut(n).banish=[P.spendPlayGrant(card),...act(n).banish];




if(P.isNonAtkActionPlay(card,from,_half)){
actMut(n).hist={...act(n).hist,non:act(n).hist.non+1};
n=briarLightning(n);
}

















if(fx.optCost&&(fx.optCost.trigger==="play"
||(fx.optCost.trigger==="entersLeaves"&&fx.perm)))
n.promptQ=[...(n.promptQ||[]),optCostSpec(fx.optCost,card,actorOf(n),false)];




n=arsPutQueue(n);













if(fx.perm==="aura")
n=offerPayCost(n,"playAura");
}





n=foeTurnIce(n,card);












{
const _ty=playTyOf(card);
if(_ty.length)actMut(n).hist={...act(n).hist,
playTy:[...(act(n).hist.playTy||[]),_ty]};
}
const delta=preHP - foe(n).hp;
if(delta>0){n.chain=[...n.chain,{n:card.name,img:card.img,dbImg:card.dbImg,dmg:delta,ga,drac:/draconic/i.test(card.tt||"")||!!card._drac||!!act(n).dracNext||!!act(n).dracChain,kind:(isAttack(card)||from==="weapon"||from==="ally")?"atk":"arc"}];n.hitSeq=n.hitSeq+1;n.lastDmg=delta;}



















{const _gq=takeGaNext(n,card,{from});
if(_gq){ga=true;n=L(n,`${card.name} is what that grant was waiting for — go again.`);






if(_gq.rider&&_gq.rider.onHit)
n=L(n,`${card.name} isn't an attack — the granted on-hit ability has no hit to fire on.`);}}



const apCost=P.splitCostsAP(card,_half,opts&&opts.window)?1:0;
actMut(n).ap=act(n).ap - apCost +(ga?1:0);
if(ga)n=L(n,`${gaSourceName(card)}: ` +(apCost?"go again — action point kept.":"go again on an instant — an action point gained (CR 5.3.5)."));








else if(!apCost)n=L(n,`${card.name} plays ${card._attackRx?"as an attack reaction":"at instant speed"} — no action point spent.`);
return openPrompt(winCheck(n));
};






























const autoPitch=(s,cost,keepUid,o)=>{
let n={...s};
const keep=[].concat(keepUid);


const spendable=()=> P.handFree(act(n)).filter(h=>keep.indexOf(h.uid)< 0);
const pitchOne=p=>{
actMut(n).res +=(p.pitch||0);
actMut(n).pitch=[...act(n).pitch,p];
actMut(n).hand=act(n).hand.filter(h=>h.uid!==p.uid);
n=L(n,`${sv(act(n),"pitch")} ${p.name} at instant speed (+${p.pitch||0}).`);
};



if(o&&Array.isArray(o.only))for(const u of o.only){
if(act(n).res >=cost)break;
const p=spendable().find(h=> String(h.uid)===String(u));
if(!p)continue;
pitchOne(p);
}
if(o&&Array.isArray(o.only)&&act(n).res >=cost)return n;
if(o&&o.exact&&act(n).res < cost){
const pool=spendable();
if(pool.length <=12){
const set=A.advBestPitch(pool,cost - act(n).res,null,
h=> advValue(h,n,{runeDmg:bAct(n).runeDmg}));
if(!set)return null;
for(const i of set.idxs){
const p=pool[i];
pitchOne(p);
}
return act(n).res < cost?null:n;
}
}
while(act(n).res < cost&&spendable().length){
const pool=spendable();
const p=pool.map(h=>({h,v:advValue(h,n,{runeDmg:bAct(n).runeDmg})})).sort((a,b)=>a.v-b.v||a.h.uid-b.h.uid)[0].h;
pitchOne(p);
}
return act(n).res < cost?null:n;
};




















































function frostShatter(n,name){
const froze=frostCount(act(n));
if(!froze)return n;
actMut(n).board=act(n).board.filter(b=> !isFrostbite(b));
return L(n,`Frostbite bites — ${name} cost ${froze} more, and ${froze>1?`all ${froze} Frostbites shatter`:`the Frostbite shatters`}.`);
}




const activateHandAbility=(s,c)=>{
const fx=fxParse(c),ha=fx.handAbility;
if(!ha)return{game:s,why:c.name + " prints no ability to activate"};
{const _hw=handAbilityWhy(s,c);if(_hw)return{game:s,why:_hw};}







const tax=P.handAbilityTax(c,act(s),P.costCtx(s,actorOf(s)));
if(act(s).res < tax)
return{game:s,why:`${c.name}'s ability costs ${tax} to activate and ${act(s).name} ${sv(act(s),"hold")} ${act(s).res}`};
let n={...s};
if(tax){actMut(n).res=act(n).res - tax;n=frostShatter(n,c.name + "'s ability");}
if(ha.oncePerTurn)actMut(n).hist={...act(n).hist,handAb:{...(act(n).hist.handAb||{}),[c.uid]:1}};
const dbuff=defBuffOf(ha.ops);
const rest=ha.ops.filter(o=> o[0]!=="defBuff");
let paid=[];
if(ha.cost==="self"){
paid=[c];
actMut(n).hand=act(n).hand.filter(x=> x.uid !==c.uid);
actMut(n).grave=[...gyDisc(n.turn,c),...act(n).grave];
n=L(n,`${c.name} is discarded to pay for its own ability.`);
}else{






const pool=P.handFree(act(n),c)
.map(h=>({h,v:advValue(h,n,{runeDmg:bAct(n).runeDmg})}))
.sort((a,b)=> a.v - b.v);
if(!pool.length)return{game:s,why:c.name + ": nothing spare in hand to discard"};





const want=n._discCostUid;
delete n._discCostUid;
const pick=((want !=null)&&(pool.find(x=> x.h.uid===want)||{}).h)||pool[0].h;
paid=[pick];
actMut(n).hand=act(n).hand.filter(x=> x.uid !==pick.uid);
actMut(n).grave=[...gyDisc(n.turn,pick),...act(n).grave];
n=L(n,`${c.name}: discarded ${pick.name} to activate.`);
}
if(rest.length)n=runOps(n,rest,c.name);


n=afterDiscard(n,paid,{random:false});





if(dbuff)n=applyDefMod(n,actorOf(n),c,dbuff,c.name + " braces");
return{game:n,why:null};
};












































const playAtSpeed=(s,c,from,o)=>{
o=o||{};
const fx=fxParse(c);





if(o.window==="attack-reaction"&&isAR(c)){
if(!s.pend||!s.pend.card)return{game:s,dv:0,why:c.name + " has no attack to react to"};
const tw=rxNoTargetWhy(s,c,o.defenders);
if(tw)return{game:s,dv:0,why:tw};
}


if(from==="hand"&&P.isDeclaredDefender(act(s),c.uid))
return{game:s,dv:0,why:c.name + " is defending this chain link — it cannot also be played"};

{const pw=playTargetWhy(s,c,actorOf(s));if(pw)return{game:s,dv:0,why:pw};}
const cost=effCost(c,act(s),P.costCtx(s,actorOf(s)));
const extra=(o.addPaid===true&&fx.addPay)?fx.addPay.cost:0;



const n0=act(s).res >=cost + extra?s
:autoPitch(s,cost + extra,s._fuseUid !=null?[c.uid,s._fuseUid]:[c.uid]);
if(!n0)return{game:s,dv:0,
why:`${c.name} costs ${cost}${extra?" and " + extra + " more":""} — not enough in hand to pitch for it at instant speed`};
let n={...n0,_addPaid:o.addPaid===true};
const idx=from==="hand"?act(n).hand.findIndex(h=> h.uid===c.uid):0;
if(from==="hand"&&idx < 0)return{game:s,dv:0,why:`${c.name} is no longer in hand`};
n=execute(n,c,from,idx,{window:o.window,
handBlockers:o.handBlockers||0,defenders:o.defenders||[]});
const addPaid=n._addPaid===true;



n={...n};delete n._addPaid;delete n._x;delete n._fuseUid;
let dv=0;
if(o.window==="defense-reaction"&&isDR(c)){
dv=defendValue(act(n),c,{weaponAttack:!!o.weaponAttack,atkCard:o.atkCard||null,turn:n.turn,
fromArsenal:from==="arsenal",addPaid,handDefenders:o.handDefenders||0});
if(dv > 0)actMut(n).blockRx=[...(act(n).blockRx||[]),
{label:`${c.name}${from==="arsenal"?" (arsenal)":""} — defend ${dv}`,def:dv,from}];
}
return{game:n,dv,why:null};
};








































function applyArsGrant(n0,grant,srcName){
let n=n0;
const cur=act(n).arsenal;
if(!grant||!cur)return n;
const what=[grant.pow?`+${grant.pow}{p}`:null,...grant.kw]
.filter(Boolean).join(" and ");
const met=P.arsGrantMet(cur,grant);
if(!met){
const subj=grant.ifKw?`has no ${grant.ifKw}`
:`is no ${grant.ifTt}`;
return L(n,`${cur.name} ${subj} — no ${what}.`);
}
const up={...cur};
if(grant.pow){up._arsPow=(up._arsPow||0)+ grant.pow;hear({k:"mark",uid:cur.uid,by:actorOf(n),src:srcName,n:grant.pow});}
if(grant.kw.length)up._arsKw=[...(up._arsKw||[]),...grant.kw];
actMut(n).arsenal=up;
return L(n,`${cur.name} ${grant.ifKw?"has " + grant.ifKw:"is " +
(/^[aeiou]/i.test(grant.ifTt||"")?"an":"a")+ " " + grant.ifTt} — it gains ${what} this turn.`);
}












function faceUpArsenal(n0,stamp,srcName,from,already){
let n=n0;
const put=act(n).arsenal;
if(!put||(put._faceUp&&!already))return n;
const pfx=fxParse(put);
const up={...put,_faceUp:true,_upTurn:n.turn};




const turning=from==="arsenal";
const rode=[];
for(const op of(pfx.arsenalUp||[])){
if(turning&&!pfx.arsenalUpTurn){
n=L(n,`${put.name} was TURNED face up, not put — its trigger reads "put".`);
break;
}
if(op[0]==="self"){up._arsPow=(up._arsPow||0)+ op[1];hear({k:"mark",uid:put.uid,by:actorOf(n),src:put.name,n:op[1]});rode.push(op);
n=L(n,`${put.name} goes face up — +${op[1]} power this turn.`);}
else if(op[0]==="ga"){up._arsGA=true;rode.push(op);
n=L(n,`${put.name} goes face up — it will go again this turn.`);}
else n=runOps(n,[op],put.name);
}
for(const op of(stamp||[])){
if(op[0]==="self"){up._arsPow=(up._arsPow||0)+ op[1];hear({k:"mark",uid:put.uid,by:actorOf(n),src:srcName,n:op[1]});
n=L(n,`${srcName}: ${put.name} also gains +${op[1]} power this turn.`);}
}


if(tap)for(const op of rode)tap(put.name,op,"pre",n);
actMut(n).arsenal=up;
if(tap)for(const op of rode.slice().reverse())tap(put.name,op,"post",n);
if(!(pfx.arsenalUp||[]).length&&!(stamp||[]).length)
n=L(n,`${put.name} set face up in arsenal.`);


















if(from==="deck")
for(const op of(pfx.deckFaceUp||[]))
n=runOps(n,[op],put.name);














if(from==="deck"){
const watchers=[...(act(n).gear||[]).filter(P.abilitiesLive),
...(act(n).board||[]).map(b=> b&&b.card).filter(Boolean)];
for(const w of watchers){
const wfx=fxParse(w);
const t=wfx.arsUpDeck;
if(!t)continue;
if(t.tt&&!new RegExp("\\b" + t.tt + "\\b","i").test(up.tt||""))continue;



n.promptQ=[...(n.promptQ||[]),{tag:"pay",side:actorOf(n),src:w.name,
cost:t.pay,ops:t.ops,

about:up,
title:`Pay ${t.pay} to aim ${up.name}?`}];
}
}
return n;
}

const applyAnswer=(s,prompt,ao)=>{
return fileDestroyedGear(applyAnswerInner(s,prompt,ao));
};
const applyAnswerInner=(s,prompt,ao)=>{
const p=prompt;
if(!p||!promptReady(p))return s;




if(p.tag==="pay"&&p.choice==="pay"&&PR.promptDestroyGone(s,p))return s;
const r=applyPrompt({...s,prompt:null},p);
let n=r.game;
n.prompt=null;


const _lateMsgs=p.tag==="pay"&&p.choice==="pay";
if(!_lateMsgs)r.msgs.forEach(m=>{n=L(n,m);});




















const pSide=p.side||0,pWasActor=n.actor||0;
n={...n,actor:pSide};







if(p.tag==="pick"&&p.to==="soul"&&(r.picked||[]).length)n=soulEntered(n,r.picked);
if(p.tag==="pick"&&p.discard&&(r.picked||[]).length){
n=discardChosen(n,pSide,r.picked,p.src||"");
n={...n,actor:p.discard.by !=null?p.discard.by:pSide};
n=settleDiscardRider(n,p.discard,r.picked,p.src||"");
n={...n,actor:pSide};
}








if(r.pay > 0){
if(act(n).res < r.pay){const paid=autoPitch(n,r.pay,null,{exact:!!p.exactPitch,only:ao&&ao.pitch});if(paid)n=paid;}
const ps=actMut(n);ps.res=Math.max(0,ps.res - r.pay);
}
if(_lateMsgs)r.msgs.forEach(m=>{n=L(n,m);});






if(r.tap !=null){
const ps=actMut(n);
ps.weaponUsed={...(ps.weaponUsed||{}),[r.tap]:true};
}






if(r.tapHero)actMut(n).heroTapped=true;






if(r.destroy !=null){
const piece=(act(n).gear||[]).find(x=> x&&x.uid===r.destroy);
if(piece){
actMut(n).gear=act(n).gear.map(x=> x.uid===r.destroy?{...x,destroyed:true}:x);
n=L(n,`${piece.name} is destroyed — the cost is paid.`);
}
}










if(r.spendCtr&&r.spendCtr.uid !=null){
const bag=(act(n).counters||{})[r.spendCtr.uid]||{};
actMut(n).counters=Object.assign({},act(n).counters,
{[r.spendCtr.uid]:Object.assign({},bag,
{[r.spendCtr.kind]:Math.max(0,(bag[r.spendCtr.kind]||0)- r.spendCtr.n)})});
}













































if(p.tag==="pick"&&p.shuffleDraw&&(r.picked||[]).length){
const back=r.picked.length;
n=shuffleDeck(n);








n=L(n,`${p.src||"Shuffle"}: ${back} card${back===1?"":"s"} back into ${sp(act(n))} deck — shuffled.`);
n=runOps(n,[["draw",back]],p.src||"");
}





























if(p.tag==="pick"&&p.shuffleAfter){
n=shuffleDeck(n);
n=L(n,`${p.src||"Search"}: ${sp(act(n))} deck is shuffled.`);
}





let _ops=r.ops||[];
if(r.defUid !=null){
const db=defBuffOf(_ops);
if(db){
const dc=defenderByUid(act(n),r.defUid);
if(dc)n=applyDefMod(n,actorOf(n),dc,db,p.src||"");
_ops=_ops.filter(o=> o[0]!=="defBuff");
}


if(_ops.some(o=> o[0]==="breakAtClose")){
if((act(n).gear||[]).some(x=> x&&x.uid===r.defUid))
actMut(n).gear=act(n).gear.map(x=> x&&x.uid===r.defUid?{...x,brk:true}:x);
_ops=_ops.filter(o=> o[0]!=="breakAtClose");
}
}
const _dd0=n._discDeferred||0;
if(_ops.length)n=runOps(n,_ops,p.src||"prompt");

if(p.tag==="soak"&&p.wayRider){
const taken=(_ops.find(o=> o[0]==="arcTaken")||[])[1]||0;
n=settleWayRider(n,p.wayRider,taken);
}






















if(p.tag==="pick"&&p.zone==="board"&&(r.picked||[]).length){
for(const gone of r.picked)n=payLeave(n,gone,pSide);
}





if(p.lateGa)n=settleLateGa(n);








else if(n._gaGrant&&n.pend&&n.pend.by===actorOf(n)&&n.pend.dealt==null){
n.pend={...n.pend,ga:true};delete n._gaGrant;
n=L(n,`${p.src||"That answer"}: go again.`);
}






























if(p.tag==="pick"&&p.ctrSpend&&(r.picked||[]).length){
const chosen=r.picked[0];
const cost=P.arcAmount(chosen);
const ps=actMut(n);
const cur=ps.counters.hero||{};
ps.counters={...ps.counters,
hero:{...cur,[p.ctrSpend]:Math.max(0,(cur[p.ctrSpend]||0)- cost)}};
ps.banish=(act(n).banish||[]).map(c=> c&&c.uid===chosen.uid
?{...c,_playTurn:p.playThisTurn?n.turn:c._playTurn,_asInstant:!!p.playThisTurn}
:c);


n=L(n,`${act(n).name}: ${cost} ${p.ctrSpend} spent — ${chosen.name} is banished`
+(p.playThisTurn?", and may be played this turn at instant speed.":"."));
}














if(p.tag==="pick"&&p.ctrStamp&&(r.picked||[]).length){
const st=p.ctrStamp,got=r.picked[0];
const cur=act(n).counters[got.uid]||{};
actMut(n).counters=Object.assign({},act(n).counters,
{[got.uid]:Object.assign({},cur,{[st.kind]:(cur[st.kind]||0)+(st.n||1)})});
n=L(n,`${got.name} takes ${(st.n||1)> 1?st.n + " " + st.label + " counters":"a " + st.label + " counter"} — now ${(cur[st.kind]||0)+(st.n||1)}.`);
if(st.kind==="pow")hear({k:"ctr",uid:got.uid,by:actorOf(n),src:p.src||"",n:st.n||1});
n=ctrLanded(n,got,st,p.src||"");
}



















const _crDeferred=p.tag==="modal"&&p.costRider&&p.choice !=="decline"
&&(n._discDeferred||0)> _dd0
&&attachDiscardRider(n,p.src||"",actorOf(n),{costRider:p.costRider});
if(_crDeferred)n=_crDeferred;
else if(p.tag==="modal"&&p.costRider&&p.choice !=="decline"){
n=settleCostRider(n,p.src||"",p.costRider,n._costWay||[]);





if(n._gaGrant&&n.pend){n.pend={...n.pend,ga:true};delete n._gaGrant;}
}























if(p.tag==="pick"&&p.charge&&(r.picked||[]).length)
for(const got of r.picked)n=creditCharge(n,got);





if(p.tag==="pick"&&p.classRider&&(r.picked||[]).length){
const got=r.picked[0];
for(const cr of[].concat(p.classRider)){
const _cw=cr.cls.charAt(0).toUpperCase()+ cr.cls.slice(1);
if(promptFilter({ty:cr.cls})(got)){
n=L(n,`${got.name} is ${_cw} — the extra effect happens.`);
n=runOps(n,cr.ops,p.src||"");
if(n._gaGrant&&n.pend){n.pend={...n.pend,ga:true};delete n._gaGrant;}
}else{
n=L(n,`${got.name} is not ${_cw} — no extra effect.`);
}
}
}
if(p.tag==="pick"&&p.defStamp&&(r.picked||[]).length){
const st=p.defStamp;
n=applyDefMod(n,st.seat,r.picked[0],-st.amt,p.src||"");
}




if(p.tag==="pick"&&p.awaken&&(r.picked||[]).length)
n=awaken(n,actorOf(n),r.picked[0].uid,p.src||"");
if(p.tag==="pick"&&p.banStamp&&(r.picked||[]).length){
const st=p.banStamp,got=r.picked[0];
if(st.pow)hear({k:"mark",uid:got.uid,by:actorOf(n),src:p.src||"",n:st.pow,only:true});




actMut(n).banish=(act(n).banish||[]).map(c=> c.uid===got.uid
?Object.assign({},c,
st.pow?{_banPow:st.pow}:{},
st.costOff?{_banCostOff:st.costOff}:{},
st.playThisTurn?{_playTurn:n.turn,_asInstant:false}:{})
:c);



if(!p.to)n=L(n,`${p.src}: ${got.name} may be played from ${sp(act(n))} banished zone this turn.`);
else n=L(n,`${p.src}: ${got.name} is banished`
+(st.pow?` with +${st.pow}{p}`:"")
+(st.costOff?` costing ${st.costOff} less`:"")
+(st.playThisTurn?", and may be played this turn.":"."));
}







if(p.tag==="pick"&&p.reveal&&(r.picked||[]).length){
const ids=new Set(r.picked.map(c=> String(c.uid)));
n={...n,sides:n.sides.map((sd,i)=> i !==p.side?sd
:{...sd,hand:(sd.hand||[]).map(c=> c&&ids.has(String(c.uid))?G.markKnown(c,"_kh"):c)})};
}
if(p.tag==="pick"&&p.untapStamp&&(r.picked||[]).length){
const chosen=r.picked[0];
const st=p.untapStamp||{};
let found=null;
actMut(n).board=(act(n).board||[]).map(b=>{
if(!b||b.uid !==chosen.uid)return b;
found=b;
return Object.assign({},b,{spent:false},st.sd?{sd:st.sd}:{});
});
if(found){
n=L(n,`${p.src}: ${chosen.name} untaps and can attack again`
+(st.sd?" — it is destroyed at the beginning of the end phase.":"."));
}
}










if(p.tag==="pick"&&p.jab&&(r.picked||[]).length){
const loc=(r.picked[0]||{})._jab||{};
const live=loc.where==="board"
?((act(n).board||[]).find(b=> b&&b.uid===loc.uid)||{}).card
:(act(n).gear||[]).find(x=> x&&x.uid===loc.uid);
if(live)n=jabResolve(n,p.jab,{where:loc.where,uid:loc.uid,card:live},p.src);
else n=L(n,`${p.src}: that ${p.jab.sub} is no longer there.`);
}



















if(p.tag==="alloc"&&(r.alloc||[]).length&&p.ctrStamp){
const kind=p.ctrStamp.kind;
for(const{card,put:got}of r.alloc){
const cur=act(n).counters[card.uid]||{};
actMut(n).counters=Object.assign({},act(n).counters,
{[card.uid]:Object.assign({},cur,{[kind]:(cur[kind]||0)+ got})});
n=L(n,`${card.name} takes ${got} ${p.ctrStamp.label||kind} counter${got===1?"":"s"} — now ${(cur[kind]||0)+ got}.`);
if(kind==="pow")hear({k:"ctr",uid:card.uid,by:actorOf(n),src:p.src||"",n:got});
n=ctrLanded(n,card,p.ctrStamp,p.src);
}
}
if(p.tag==="pick"&&p.freezeSide !=null&&(r.picked||[]).length){



const chosen=r.picked[0],fz=chosen._frz||{},by=p.side||0;
if(fz.kind==="arsenal"&&foe(n).arsenal&&foe(n).arsenal.uid===fz.uid)
foeMut(n).arsenal={...foe(n).arsenal,_frozenBy:by};
else foeMut(n).board=(foe(n).board||[]).map(b=>
b&&b.uid===fz.uid?{...b,_frozenBy:by,card:{...b.card,_frozenBy:by}}:b);
n=L(n,`${chosen.name} is frozen — it cannot be played or activated until the start of ${sp(act(n))} next turn.`);
}














if(p.tag==="pick"&&p.moveFoe&&p.moveFoe.to==="steal"&&(r.picked||[]).length){
const got=r.picked[0];
const ent=(foe(n).board||[]).find(b=> b&&b.card&&b.card.uid===got.uid);
if(ent&&G.isAlly(ent)){
const me=actorOf(n);
const owner=ent.owner !=null?ent.owner:1 - me;
const card=Object.assign({},ent.card);
const moved=Object.assign({},ent,{spent:false});
if(owner===me){delete moved.owner;delete card._owner;}
else{moved.owner=owner;card._owner=owner;}
moved.card=card;
const bag=((foe(n).counters||{})[ent.uid]);
const fs=foeMut(n);
fs.board=(fs.board||[]).filter(b=> b !==ent);
if(bag){fs.counters=Object.assign({},fs.counters);delete fs.counters[ent.uid];}
const ms=actMut(n);
ms.board=[...(ms.board||[]),moved];
if(bag)ms.counters=Object.assign({},ms.counters||{},{[ent.uid]:bag});
n=L(n,owner===me
?`${sv(act(n),"take")} ${card.name} back — it is ${sp(act(n))} own again.`
:`${sv(act(n),"take")} control of ${card.name}, untapped, until the end of this action phase.`);
}
}
else if(p.tag==="pick"&&p.moveFoe&&(r.picked||[]).length){
const got=r.picked[0];










const from=p.moveFoe.from||"hand";


const _to0=p.moveFoe.to||"deckTop";
const to=_to0==="deckTop"?P.deckTopTo(n):_to0;
if(((foe(n)[from])||[]).some(x=> x.uid===got.uid)){
const fs=foeMut(n);
fs[from]=(fs[from]||[]).filter(x=> x.uid !==got.uid);



if(to==="deckTop")fs.deck=[G.markKnown(got,"_kt"),...(fs.deck||[])];
else if(to==="deckBottom")fs.deck=[...(fs.deck||[]),G.markKnown(got,"_kb")];
else fs[to]=[G.unknown(got),...(fs[to]||[])];


const where=to==="deckTop"?`on top of ${sp(foe(n))} deck`
:to==="deckBottom"?`on the bottom of ${sp(foe(n))} deck`
:to==="banish"?`out of the game`
:`into ${sp(foe(n))} ${to}`;
n=L(n,`${sv(act(n),"take")} ${got.name} from ${sp(foe(n))} ${from==="grave"?"graveyard":from} — ${where}.`);
}
}












if(p.tag==="pick"&&p.to==="gear"&&p.equipStamp){
const back=new Set((r.picked||[]).map(c=> c.uid));
if(back.size){
const ps=actMut(n);
ps.gear=(ps.gear||[]).map(gr=> back.has(gr.uid)
?Object.assign({},gr,{destroyed:false,curDef:null}):gr);
for(const c of(r.picked||[]))
n=L(n,`${c.name} is retrieved and equipped again.`);
}
}


















if(p.tag==="pick"&&p.to==="arsenal"&&!p.faceUp&&(act(n).arsenal||{})._faceUp !==true){
const put=act(n).arsenal;



if(put)n=L(n,`${sv(act(n),"set")} a card face down in the arsenal.`);
}
if(p.tag==="pick"&&p.to==="arsenal"&&p.faceUp)
n=faceUpArsenal(n,p.arsStamp||[],p.src,p.zone||"hand");
n={...n,actor:pWasActor};
return openPrompt(winCheck(n));
};

















const fileAttack=(s2,card,from)=>{
let n={...s2};
if(from==="hand"||from==="arsenal"){
actMut(n).grave=[...gy(n.turn,P.spendPlayGrant(card)),...act(n).grave];
if(card.pitch===3)actMut(n).hist={...act(n).hist,blueGY:(act(n).hist.blueGY||0)+1};
}
if(from==="banish")actMut(n).grave=[...gy(n.turn,P.spendPlayGrant(card)),...act(n).grave];
if(from==="grave")actMut(n).banish=[P.spendPlayGrant(card),...act(n).banish];
return n;
};
















































const resolveClash=(s,defSeat,defenders)=>{
let n=s;
const cards=(defenders||[]).filter(Boolean).filter(c=> fxParse(c).clash);
if(!cards.length)return n;
const keepActor=actorOf(n);
n={...n,actor:defSeat};
for(const cc of cards){
const cl=fxParse(cc).clash;





const myTop=act(n).deck[0],foeTop=foe(n).deck[0];
const mine=myTop?zonePow(myTop,bAct(n)):0;
const theirs=foeTop?zonePow(foeTop,bFoe(n)):0;














const rank=(c,v)=>(c&&c.power !=null)?v:-1;
const rMine=rank(myTop,mine),rTheirs=rank(foeTop,theirs);
const win=rMine > rTheirs,tie=rMine===rTheirs;
n=L(n,`${cc.name} clashes — ${sv(act(n),"reveal")} `
+ `${myTop?myTop.name +(rMine < 0?" (no power)":" (" + mine + ")"):"nothing"} vs `
+ `${sp(foe(n))} ${foeTop?foeTop.name +(rTheirs < 0?" (no power)":" (" + theirs + ")"):"empty deck"} — `


+(tie?"a tie, no winner.":win?`${sv(act(n),"win")}.`:`${sv(foe(n),"win")}.`));

if(myTop&&act(n).deck[0]===myTop)actMut(n).deck=G.markTop(act(n).deck);
if(foeTop&&foe(n).deck[0]===foeTop)foeMut(n).deck=G.markTop(foe(n).deck);
if(tie)continue;


if(cl.token)n=runOps(n,[["token",cl.token,1,win?"self":"foe"]],cc.name);





if(cl.defBuff&&win)
n=applyDefMod(n,defSeat,cc,cl.defBuff.amt,cc.name + " braces from the clash",
cl.defBuff.until);




const top=win?myTop:foeTop;
const rv=top&&fxParse(top).clashReveal;
if(rv){




const wSeat=win?defSeat:1 - defSeat;
const keep2=actorOf(n);
n=runOps({...n,actor:wSeat},[["dmg",rv.dmg]],top.name);
n={...n,actor:keep2};
n=L(n,`${top.name} was the card revealed — it lashes out at `
+ `${((n.sides||[])[1 - wSeat]||{}).name} for ${rv.dmg}.`);
}
}
return{...n,actor:keepActor};
};

































const defendsTriggers=(s,defSeat,wall,gearWall)=>{
let n={...s};









n=resolveClash(n,defSeat,[...(wall||[]),...(gearWall||[])]);
let queued=0;













for(const dc of[...(wall||[]),...(gearWall||[])]){
const dfx=fxParse(dc);





for(const ce of(dfx.conds||[])){
if(!ce||!ce.alsoDef)continue;
if(!defendsCondMet(n,defSeat,ce.cond)){
n=L(n,`${dc.name} defends — condition not met (${DEFENDS_WHY[ce.cond]||ce.cond}).`);
continue;
}
const was=n.actor;
n=runOps({...n,actor:defSeat},[ce.op],dc.name);
n={...n,actor:was};
}


if((dfx.onDef||[]).length){
const was=n.actor;
n=runOps({...n,actor:defSeat},dfx.onDef,dc.name);
n={...n,actor:was};
}



if(dfx.millCost&&dfx.millCost.trigger==="defends"){
n.promptQ=[...(n.promptQ||[]),millCostSpec(dfx.millCost,dc,defSeat)];
queued++;
}


















if(dfx.payCost&&dfx.payCost.trigger==="defends"){
n.promptQ=[...(n.promptQ||[]),
Object.assign(payCostSpec(dfx.payCost,dc,defSeat),{defUid:dc.uid})];
queued++;
}
const oc=dfx.optCost;
if(!oc||oc.trigger !=="defends")continue;












const _held=(oc.kind !=="reveal"&&oc.zone==="hand")?(wall||[]).map(c=> c&&c.uid).filter(u=> u !=null):[];
n.promptQ=[...(n.promptQ||[]),Object.assign(optCostSpec(oc,dc,defSeat,false),
_held.length?{filter:{...(oc.filter||{}),...(oc.filter&&oc.filter.notSelf?{notUid:dc.uid}:{}),notUids:_held}}:{},
defBuffOf(oc.ops)?{defUid:dc.uid}:{})];
queued++;
}
return{game:n,queued};
};

const afterDefenders=(s,wall,gearWall)=>{
let n={...s};
const d=n._declared;
delete n._declared;








const card=d?d.card:(n.pend&&n.pend.card);
if(!card)return n;






























const _dt=defendsTriggers(n,1 - actorOf(n),wall,gearWall);
n=_dt.game;

















const _lost=((n.pend&&n.pend.loseKw)||[]).indexOf("phantasm")>=0;







if(printedKw(card,"phantasm")&&!_lost){



const _dAdj=c=>{
if(!isAtkActionCard(c))return c;
const own=fxParse(card).defAtkPow||0;
const vic=(foe(n).atkBuff||[]).filter(b=> b&&b.def&&qualMatches(b.q,c,{})).reduce((a,b)=> a + b.amt,0);
return(own + vic)?{...c,power:Math.max(0,(+c.power||0)+ own + vic)}:c;
};
const popper=(wall||[]).map(_dAdj).find(c=> phantasmPops(c));
if(popper){
n.pend=null;n.stack=[];
actMut(n).ap=act(n).ap - 1;
n=L(n,`${popper.name} has ${popper.power} power — ${card.name} is popped by phantasm and destroyed. No go again, no refund.`);






const dOps=fxParse(card).onDestroy||[];
if(dOps.length)n=runOps(n,dOps,card.name);


























if(isAtkActionCard(card))n=offerPayCost(n,"allyDiesOrPhantasm");
n._fizzled=true;
return openPrompt(winCheck(n));
}
}





if(_dt.queued)n=openPrompt(n);
return n;
};









































































const ctrLanded=(nn,t,st,srcName)=>{
let g2=nn;
if(st.wipeEnd){
const mark=e=>(e&&e.uid===t.uid)?Object.assign({},e,{_powEnd:true}):e;
actMut(g2).gear=(act(g2).gear||[]).map(mark);
actMut(g2).board=(act(g2).board||[]).map(mark);
g2=L(g2,`${t.name} keeps its +1{p} counters only until the end of the turn.`);
}
if(st.then){
const have=((act(g2).counters||{})[t.uid]||{}).pow||0;
if(have >=st.then.min)g2=runOps(g2,st.then.ops,srcName||t.name);
else g2=L(g2,`${t.name} has ${have} +1{p} counter${have===1?"":"s"} — ${st.then.min} were needed.`);
}
return g2;
};











const applyDefMod=(s,seat,card,d,src,until)=>{
let n={...s};
const sides=n.sides.slice();
const sd=sides[seat]||{};
sides[seat]=Object.assign({},sd,





{defMod:[...(sd.defMod||[]),until&&until !=="chain"
?{uid:card.uid,d,until}:{uid:card.uid,d}]});
n=Object.assign({},n,{sides});







const same=!src||String(src).indexOf(String(card.name))===0;
return L(n,(same?"":`${src}: `)
+ `${card.name} defends for ${Math.abs(d)} ${d < 0?"less":"more"}`
+(until==="turn"?" until end of turn.":" for the rest of this combat chain."));
};

const attackRx=(s,c,o)=>{
o=o||{};
const fx=fxParse(c);
const pend=s.pend;
if(!pend||!pend.card)return{game:s,pump:0,why:c.name + " has no attack to react to."};





const qo={pumped:pendPumped(s),atk:true};



{const why=rxNoTargetWhy(s,c,o.defenders);
if(why)return{game:s,pump:0,why:why + "."};}
let n={...s};























let mode=null;
if(fx.modes&&fx.modes.length){

mode=fx.modes.find(md=> md.q&&qualMatches(md.q,pend.card,qo))||null;
n=L(n,`${c.name}: ${mode.label}.`);
}
const eff=mode?Object.assign({},fx,{self:mode.self,ops:mode.ops}):fx;



const fired=[];






const said=new Set(),once=(cond,fn)=>{if(!said.has(cond)){said.add(cond);fn();}};
(fx.conds||[]).forEach(({cond,op})=>{



if(RX_CONDS.indexOf(cond)< 0)return;
if(cond==="reprise"){
const fromHand=o.handBlockers||0;
if(!fromHand){once(cond,()=>{n=L(n,`${c.name}: reprise needs a card from hand to have met the attack — none did.`);});return;}
fired.push(cond);
once(cond,()=>{n=L(n,`Reprise — ${fromHand} card${fromHand > 1?"s":""} from hand met the attack.`);});
if(op[0]!=="self")n=runOps(n,[op],c.name);
return;
}
if(cond==="charged"){
if(!(act(n).hist.charged > 0)){once(cond,()=>{n=L(n,`${c.name}: no charge to the soul this turn.`);});return;}
fired.push(cond);
once(cond,()=>{n=L(n,`${c.name}: charged this turn — the bonus is live.`);});
if(op[0]!=="self")n=runOps(n,[op],c.name);
}








if(cond==="defAtkAction"){
const hit=(o.defenders||[]).some(x=> isAtkActionCard(x));
if(!hit){once(cond,()=>{n=L(n,`${c.name}: no attack action card is defending — no bonus.`);});return;}
fired.push(cond);
once(cond,()=>{n=L(n,`${c.name}: an attack action card defends — the bonus is live.`);});
if(op[0]!=="self")n=runOps(n,[op],c.name);
}
});
const{pump,replaced}=rxPump(eff,fired);
if(replaced&&eff.self)n=L(n,`${c.name}: that bonus REPLACES the printed +${eff.self} — it doesn't stack with it.`);






const rider=mode?mode.riderOnHit:(fx.onHit&&fx.onHit.length?fx.onHit:null);









const riderOK=!fx.onHitQ||(n.pend&&qualMatches(fx.onHitQ,n.pend.card,qo));
if(rider&&rider.length&&n.pend&&riderOK){
n.pend={...n.pend,onHit:[...(n.pend.onHit||[]),...rider],hitSrc:addHitSrc(n.pend.hitSrc,c.name)};
n=L(n,`${c.name}: ${n.pend.card.name} gains an extra effect if it hits.`);
}else if(rider&&rider.length&&n.pend&&!riderOK){
n=L(n,`${c.name}: ${n.pend.card.name} is not ${P.qualLabel(fx.onHitQ)} — the extra effect does not apply.`);
}



const riderH=fx.onHitHero&&fx.onHitHero.length?fx.onHitHero:null;
if(riderH&&n.pend&&riderOK){
n.pend={...n.pend,onHitHero:[...(n.pend.onHitHero||[]),...riderH],hitSrc:addHitSrc(n.pend.hitSrc,c.name)};
n=L(n,`${c.name}: ${n.pend.card.name} gains an extra effect if it hits a hero.`);
}






if(fx.ga&&n.pend&&(fx.gaQ||!printedKw(c,"go again"))){
if(qualMatches(fx.gaQ,n.pend.card,qo)){
n.pend={...n.pend,ga:true};
n=L(n,`${c.name}: ${n.pend.card.name} goes again.`);
}else{
const want=P.qualLabel(fx.gaQ);
n=L(n,`${c.name} grants go again to ${want} — ${n.pend.card.name} isn't one.`);
}
}


n=runOps(n,eff.ops||[],c.name);































if(fx.defDebuff){
const wall=(o.defenders||[]).filter(Boolean);
const dSeat=1 - actorOf(n);



if(wall.length===1){
n=applyDefMod(n,dSeat,wall[0],-fx.defDebuff.amt,c.name);
}else{
n.promptQ=[...(n.promptQ||[]),{tag:"pick",src:c.name,side:actorOf(n),
cards:wall,min:1,max:1,
defStamp:{amt:fx.defDebuff.amt,seat:dSeat},
title:`Shrink a defender by ${fx.defDebuff.amt}`,
hint:"It defends for that much less for the rest of this combat chain."}];
}
}


const _rxOp=["self",pump];
if(tap&&pump)tap(c.name,_rxOp,"pre",n);
if(pump)hear({k:"pump",rx:true,by:actorOf(n),src:c.name,n:pump});
n.stack=[...(n.stack||[]),{k:"rx",label:`${c.name} — +${pump}`,pump}];
if(tap&&pump)tap(c.name,_rxOp,"post",n);
return{game:n,pump,why:null};
};











const capNoPump=(n,card,total)=>{
if(!card||!isAtkActionCard(card))return total;



if(!P.nextTurnHas(act(n),"noPump"))return total;
return Math.min(total,card.power||0);
};








































const allyDeath=(s,card,side,attacking)=>{
const prev=s.actor;
let n=s;
if(attacking){
const borrowed=offerPayCost({...n,actor:side},"allyDiesOrPhantasm");
n={...borrowed,actor:prev};
}
const fx=fxParse(card);
if(!card||!(fx.onDeath||[]).length)return{game:n,fired:false};
n=runOps({...n,actor:side},fx.onDeath,card.name);
return{game:{...n,actor:prev},fired:true};
};

































const takeDefCap=(n,card,ctx)=>{
const q=act(n).defCapNext||[];















const i=q.findIndex(x=> x&&x.q&&qualMatches(x.q,card,ctx));
if(i < 0)return null;
actMut(n).defCapNext=q.slice(0,i).concat(q.slice(i + 1));
return q[i];
};

const takeGaNext=(n,card,ctx)=>{
const q=act(n).gaNextQ||[];
const i=q.findIndex(x=> x&&x.q&&qualMatches(x.q,card,ctx));
if(i < 0)return null;
actMut(n).gaNextQ=q.slice(0,i).concat(q.slice(i + 1));
return q[i];
};














const takeInstantNext=(n,card,ctx)=>{
const q=act(n).instantNextQ||[];







const i=q.findIndex(x=> x&&x.q&&qualMatches(x.q,card,ctx));
if(i < 0)return null;
actMut(n).instantNextQ=q.slice(0,i).concat(q.slice(i + 1));
return q[i];
};















const isBoostPlay=(n,card)=>
!!(n._doBoost&&printedKw(card,"boost")&&act(n).deck.length);

const linkPumps=(s,info)=>{
let n={...s};



const pumps=rxPumpTotal(n);





















const gave=(info&&info.gave)||null;
const _sq=Object.assign({atk:true},n.pend._qCtx||{});
const _sb=(act(n).atkBuff||[]).filter(b=> qualMatches(b.q,n.pend.card,_sq));
const stand=_sb.reduce((a,b)=> a + b.amt,0);
if(stand)n=L(n,`${n.pend.card.name} carries ${stand > 0?"+":""}${stand}{p} from a standing grant.`);





let smNow=0;
if((n.pend._sm||0)> 0&&foe(n).marked){
smNow=n.pend._sm;
n.pend={...n.pend,onHit:[...(n.pend.onHit||[]),["ga"]],hitSrc:addHitSrc(n.pend.hitSrc,n.pend.card.name)};
n=L(n,`${n.pend.card.name} strikes from stealth at a marked hero — +${smNow} power, and go again if it lands.`);
}





let srcCtr=0;
const _uid=n.pend.card.uid,_here=sd=>[...(sd.gear||[]),...(sd.board||[])].some(e=> e&&(e.uid===_uid||(e.card&&e.card.uid===_uid)));
if((n.pend.from==="weapon"||n.pend.from==="aura")&&_here(act(n))){
srcCtr=((act(n).counters||{})[n.pend.card.uid]||{}).pow||0;
srcCtr -=n.pend.ctr0||0;
if(srcCtr)n=L(n,`${n.pend.card.name} carries ${srcCtr > 0?"+":""}${srcCtr}{p} more in counters since it swung.`);
}

const _raw=n.pend.total + pumps + stand + smNow + srcCtr;
let total=capNoPump(n,n.pend.card,Math.max(0,_raw));
if(gave){_sb.forEach(b=> gift(gave,b.amt,{e:b}));gift(gave,smNow,{src:act(n).name});gift(gave,srcCtr,{ctr:_uid});
gift(gave,Math.max(0,_raw)- _raw,{floor:true});gift(gave,total - Math.max(0,_raw),{curse:"noPump"});}


for(const op of(n.pend.lateOps||[])){
const eq=(info&&info.equipDefenders)||0;
if(op[0]==="perEquipDef"){
total +=op[1]*eq;gift(gave,op[1]*eq,{own:true});
n=L(n,`${n.pend.card.name}: ${eq} equipment defending — +${op[1]*eq} power.`);
}





else if(op[0]==="piercing"&&eq > 0){
total +=op[1];gift(gave,op[1],{pierce:true});
n=L(n,`${n.pend.card.name} pierces the iron — +${op[1]} power.`);
}
else if(op[0]==="piercing")
n=L(n,`${n.pend.card.name} has piercing, but no equipment is defending.`);
}






















n.pend={...n.pend,_struck:total};















const defCount=(info&&info.defenders)||0;
const handBlk=(info&&info.handBlockers)||0;



















const _bd=bAct(n).chargedDefBuff||0;
if(_bd&&(act(n).hist.charged||0)> 0&&info&&info.defAtkAction){
total +=_bd;gift(gave,_bd,{src:act(n).name});
n=L(n,`${act(n).name}: charged this turn, and an attack action card defends — ${n.pend.card.name} gets +${_bd} power.`);
}
(n.pend.lateConds||[]).forEach(({cond,op})=>{
const pump=(why)=>{
if(op[0]==="ga"){n.pend={...n.pend,ga:true};n=L(n,`${n.pend.card.name}: ${why} — go again!`);}
else if(op[0]==="self"){total +=op[1];gift(gave,op[1],{own:true});n=L(n,`${n.pend.card.name}: ${why} — +${op[1]} power.`);}
else n=runOps(n,[op],n.pend.card.name);
};
if(cond==="defLt2any"){
if(defCount >=2){n=L(n,`${n.pend.card.name}: two defenders met it — no bonus.`);return;}
pump("fewer than 2 defenders");return;
}






if(cond==="pumped"){
const base=attackBase(n);




if(total <=base){n=L(n,`${n.pend.card.name}: not pumped above its base ${base} — no bonus.`);return;}
pump("pumped above base");return;
}








if(cond==="hasGa"){
if(!n.pend.ga){n=L(n,`${n.pend.card.name}: no go again — no bonus.`);return;}
pump("it goes again");return;
}












{const cm= /^chainLinkGe(\d+)$/.exec(cond);
if(cm){
const need=+cm[1],link=(n.chain||[]).length + 1;
if(link < need){n=L(n,`${n.pend.card.name}: chain link ${link}, needs ${need} — no bonus.`);return;}
pump(`chain link ${link}`);return;
}}
if(cond==="defLt2"){
if(handBlk >=2){n=L(n,`${n.pend.card.name}: two non-equipment cards met it — the bonus is denied.`);return;}
pump("defended by fewer than 2 non-equipment cards");
}
});
return{game:n,total,pumps};
};




















































const wearMark=(s)=>{



let n={...s};
if(!foe(n).marked)return n;
foeMut(n).marked=false;
return L(n,`${foe(n).name} is hit, and the mark wears off.`);
};

const heroHitBy=(s,card,uid)=>{
let n=s;










if(bAct(n).daggerDrain&& /\bdagger\b/i.test((card.tt)||"")){
const _dd=bAct(n).daggerDrain;



n=L(n,`${card.name} bites — a dagger of ${sp(act(n))}, and ${act(n).name} is the Tarantula.`);
n=runOps(n,[["dmg",_dd]],card.name);
}





return offerPayCost(n,"selfHitHero",(px,w)=> w.uid===uid);
};


















const jabResolve=(s,jab,ent,rawSrc)=>{
let n=s;
const nm=ent.card.name;





const src=String(rawSrc||"").replace(/ — ability$/,"");
n=L(n,`${src}: ${nm} lashes out at ${foe(n).name} for ${jab.amt}.`);
const before=foe(n).hp;
n=runOps(n,[["dmg",jab.amt]],nm);
if(before - foe(n).hp > 0){
n=L(n,`${nm} counts as having HIT — its own on-hit abilities fire, though it never attacked.`);
n=wearMark(n);









const _oh=fxParse(ent.card).onHitHero||[];
if(_oh.length)n=runOps(n,_oh,nm);
n=heroHitBy(n,ent.card,ent.uid);
}else{
n=L(n,`Every point of it was prevented — ${nm} did not hit, so nothing fires (CR 7.5.5).`);
}





if(ent.where==="gear"){
actMut(n).gear=(act(n).gear||[])
.map(x=> x&&x.uid===ent.uid?{...x,destroyed:true}:x);
}else{
actMut(n).board=(act(n).board||[]).filter(b=> b&&b.uid !==ent.uid);
actMut(n).grave=[...gy(n.turn,ent.card),...act(n).grave];
n=payLeave(n,ent.card,actorOf(n));
}
return L(n,`${nm} is destroyed — ${src} says so.`);
};












const linkOutcome=(power,afterWall,dealt)=>
dealt > 0?"hit":afterWall > 0?"prevented":power > 0?"blocked":null;

const linkPayload=(s,info)=>{
let n={...s};
let total=info.total;
const pumps=info.pumps||0;
const blkNote=info.blkNote||"";
let rd=0,runeMsg="";


















const pc=n.pend.card;














const _dracGrant=!!act(n).dracNext;






const _dracStand=!!act(n).dracChain;



n.chain=[...n.chain,{n:pc.name,img:pc.img,dbImg:pc.dbImg,dmg:total,ga:n.pend.ga,drac:/draconic/i.test(pc.tt||"")||!!pc._drac||_dracGrant||_dracStand,kind:"atk",
ty:(pc.ty||[]).slice(),by:(n.pend.by !=null?n.pend.by:actorOf(n)),


out:(info.afterWall==null?null
:linkOutcome(info.power !=null?info.power:info.afterWall,info.afterWall,total))}];


n.pend={...n.pend,linked:true};
if(_dracGrant){
actMut(n).dracNext=false;
n=L(n,`${pc.name} takes the Draconic grant \u2014 it is spent.`);
}
if(total+rd>0){n.hitSeq=n.hitSeq+1;n.lastDmg=total+rd;}






const _pwNote=info.power !=null&&(pumps||blkNote)?` — ${info.power} power${pumps?` (+${pumps} from reactions)`:""}`:"";
n=L(n,`${pc.name} resolves for ${total} damage${_pwNote}.${blkNote}${runeMsg}`);
n=runOps(n,n.pend.ops,pc.name);











const heroHit=info.heroHit !=null?info.heroHit:(total > 0);
const _dd0=n._discDeferred||0;











const _atHit=n;
if(heroHit)n=wearMark(n);
if(total>0)n=runOps(n,n.pend.onHit,pc.name);
else if(n.pend.onHit.length)n=L(n,"No damage got through — on-hit effects fizzle.");
const _oh=n.pend.onHitHero||[];
if(_oh.length){
if(heroHit)n=runOps(n,_oh,pc.name);
else if(total>0)n=L(n,`${pc.name} hit an ally — its "when this hits a hero" ability does not fire.`);
else n=L(n,"No damage got through — on-hit effects fizzle.");
}





























const _hn=act(n).hitNext||[];
if(_hn.length&&total > 0){
const due=_hn.filter(e=> e&&(!e.heroOnly||heroHit));
const keep=_hn.filter(e=> e&&(e.heroOnly&&!heroHit));
if(due.length){
actMut(n).hitNext=keep;
for(const e of due)n=runOps(n,e.ops||[],e.src||pc.name);
}
else if(keep.length)
n=L(n,`${pc.name} hit an ally — a waiting grant for hitting a hero still waits.`);
}











































if(total > 0){
const _oc=fxParse(pc).optCost;
if(_oc&&_oc.trigger==="hits"){
const spec=optCostSpec(_oc,pc,actorOf(n),false);
if(spec.filter&&spec.filter.costLtDrac){
const lim=P.dracLinks(n.chain);
spec.filter=Object.assign({},spec.filter,{costLe:lim - 1});
delete spec.filter.costLtDrac;
}
n.promptQ=[...(n.promptQ||[]),spec];
}
}



n=briarEarth(n,heroHit);






if(total>0&&n.pend.condOnHit&&n.pend.condOnHit.length){
n.pend.condOnHit.forEach(({cond,op,heroOnly})=>{
if(heroOnly&&!heroHit){
n=L(n,`${pc.name} hit an ally — its granted "hits a hero" bonus does not fire.`);return;}


















if(/^way:(discardPitch|took)/.test(cond)&&(n._discDeferred||0)> _dd0){
const hd=attachDiscardRider(n,pc.name,actorOf(n),{conds:[{cond,op}]});
if(hd){n=L(hd,`${pc.name}: that waits on which card is discarded.`);return;}
}
const h=_atHit;
const met= /^way:/.test(cond)
?thisWayMet(cond,{disc:n._discWay,dmg:n._dmgWay,ars:n._arsWay,ally:!!n._dmgWayAlly,took:n._tookWay})
:cond==="charged"?(act(h).hist.charged||0)>0





: /^chargedPitch\d$/.test(cond)?(h.pend.chargedWay||[])
.some(c=> c.pitch===+cond.match(/\d+/)[0])
:cond==="marked"?!!foe(h).marked
:cond==="pumped"?(h.pend._struck !=null?h.pend._struck:(h.pend.total||0))> attackBase(h)













: /^auras\d+$/.test(cond)?(act(h).board||[]).filter(b=>b.kind==="aura").length >=+cond.slice(5)
: /^drac\d+$/.test(cond)?P.dracLinks(h.chain)>=+cond.slice(4)




:cond==="fused"?!!h.pend.fused








: /^playedCls:/.test(cond)?((act(h).hist.playTy||[])
.some(ty=>(ty||[]).indexOf(cond.replace(/^playedCls:/,""))>=0))
:false;
if(met)n=runOps(n,[op],pc.name);







else n=L(n,`${pc.name}: the granted on-hit bonus — condition not met (${condWhy(h,cond,h.pend.chargedWay,true)}).`);
});
}




if(n.pend.runeOnHit&&total>0){const many=n.pend.runeOnHit;n=mkRune(n,many);n=runesMade(n,many);
n=L(n,`${pc.name} connects — ${many>1?`${many} Runechants are`:"a Runechant is"} forged (now ${runeCount(act(n))}), poised for ${sp(act(n))} next swing.`);}













if(total>0&&n.pend.from==="weapon"){
const hits=((act(n).hist.wpnHits||{})[pc.uid]||0)+ 1;
actMut(n).hist={...act(n).hist,wpnHits:{...(act(n).hist.wpnHits||{}),[pc.uid]:hits}};
const hc=fxParse(pc).hitCounter;
if(hc&&hits===hc.nth){
const cur=act(n).counters[pc.uid]||{};
const now=(cur.pow||0)+ hc.amt;
actMut(n).counters={...act(n).counters,[pc.uid]:{...cur,pow:now}};hear({k:"ctr",uid:pc.uid,by:actorOf(n),src:pc.name,n:hc.amt});
n=L(n,`${pc.name} connects again — a +${hc.amt}{p} counter is forged onto it (now +${now}{p}, and it keeps them while it keeps hitting).`);
}
}






































































if(heroHit)n=heroHitBy(n,pc,pc.uid);











































if(total>0){
const watchers=[...(act(n).gear||[]),...((act(n).board||[]).map(b=> b&&b.card))]
.filter(P.abilitiesLive)
.map(w=>({w,hw:fxParse(w).hitWatch}))
.filter(({w,hw})=> hw&&!w.destroyed
&&(!hw.heroOnly||heroHit)
&&P.qualMatches(hw.q,pc,{}));
for(const{w,hw}of watchers){
if(hw.selfDestroy){
const ent=(act(n).board||[]).find(b=> b&&b.uid===w.uid);
if(ent){
actMut(n).board=act(n).board.filter(x=> x !==ent);
actMut(n).grave=[...gy(n.turn,ent.card),...act(n).grave];
n=payLeave(n,ent.card,actorOf(n));
}else{






actMut(n).gear=(act(n).gear||[]).map(x=>
x&&x.uid===w.uid?{...x,destroyed:true}:x);
}
}






n=L(n,`${w.name} goes off — ${pc.name} connected` +
(hw.selfDestroy?", so it is destroyed.":"."));
n=runOps(n,hw.ops,w.name);
}
}
if(total>0&&n.pend.from==="weapon")
n=offerPayCost(n,"weaponHit",null,{lateGa:true});
if(total>0&&n.pend.from==="weapon"&&bAct(n).weaponRefresh&&!act(n).hist.wpnAgain){
actMut(n).hist={...act(n).hist,wpnAgain:1};
const wu={...(act(n).weaponUsed||{})};delete wu[pc.uid];
actMut(n).weaponUsed=wu;
n=L(n,`${pc.name} connects — ${heroAbilityName(n)} frees it for one more swing this turn.`);
}









{const cr=fxParse(pc).crush;







if(cr&&total >=cr.n&&(!cr.heroOnly||heroHit))n=runOps(n,cr.ops,pc.name + " — crush");
else if(cr&&total >=cr.n&&cr.heroOnly&&!heroHit)
n=L(n,`${pc.name} crushed an ally — crush asks for damage to a hero.`);
else if(hasKw(pc,"crush")&&total >=4&&!cr)
n=L(n,`Crush lands, but ${pc.name}'s rider is not built — it needs a schedule for the opponent's next turn.`);}





if(n._soulSelf){delete n._soulSelf;
if(total>0){n=liftSelf(n,pc);
actMut(n).soul=[...act(n).soul,pc];actMut(n).hist=P.soulPutNote(act(n).hist,[pc]);
n=L(n,`${pc.name} ascends to the soul.`);n=soulEntered(n,[pc]);}
}
n.featured={card:{name:pc.name,img:pc.img,dbImg:pc.dbImg,pitch:0},chip:`LINK ${n.chain.length} — ${total} DMG`};



if(n._gaGrant){n.pend={...n.pend,ga:true};delete n._gaGrant;}
actMut(n).hist={...act(n).hist,atk:act(n).hist.atk+1};





actMut(n).ap=n.pend.ga?act(n).ap:act(n).ap-1;
if(n.pend.ga)n=L(n,`${gaSourceName(n.pend.card)}: go again — action point kept.`);
return{game:n,total};
};

const resolveStack=(s)=>{








if(!s.pend)return s;
let n={...s};
const defLs=n.stack.filter(l=>l.k==="def");










const _rxd=P.rxDefenders(foe(n));
const _pre=linkPumps(n,{equipDefenders:defLs.filter(l=>l.gi!=null).length,
defenders:defLs.length + _rxd.all,
handBlockers:defLs.filter(l=>l.gi==null).length + _rxd.all,



defAtkAction:defLs.some(l=> l.gi==null
&&isAtkActionCard((foe(n).hand||[]).find(x=>x.uid===l.uid)))});
n=_pre.game;
const pumps=_pre.pumps;
let total=_pre.total;
let blkNote="";


let handBlockers=0;
if(defLs.length){



const parts=[];
let wall=0;







const handDefenders=defLs.filter(d=> d.gi==null).length + _rxd.fromHand;
for(const dl of defLs){
if(dl.gi !=null){
const piece=foe(n).gear[dl.gi];

const _gv=defendValue(foe(n),piece,
{base:gearDef(piece),weaponAttack:n.pend&&n.pend.from==="weapon",
atkCard:n.pend&&n.pend.card,turn:n.turn,handDefenders});
wall +=_gv;
const _hold=temperHold(foe(n),piece,handDefenders,n.turn);
foeMut(n).gear=foe(n).gear.map((x,ix)=>ix===dl.gi?gearBlockApply(x,_hold):x);

foeMut(n).chainBlocked=[...(foe(n).chainBlocked||[]),piece.uid];
parts.push(`${piece.name} ${_gv}`);
}else{
const c=foe(n).hand.find(x=>x.uid===dl.uid);
if(!c)continue;

const _dv=defendValue(foe(n),c,
{weaponAttack:n.pend&&n.pend.from==="weapon",atkCard:n.pend&&n.pend.card,
turn:n.turn,handDefenders});
wall +=_dv;
foeMut(n).hand=foe(n).hand.filter(x=>x.uid!==dl.uid);
foeMut(n).grave=[c,...foe(n).grave];
handBlockers++;
parts.push(`${c.name} ${_dv}`);
}
}
const stopped=Math.min(wall,total);
total=Math.max(0,total - wall);
blkNote=` Wall of ${wall} — ${parts.join(", ")} — stops ${stopped}.`;
}





{const _rxl=foe(n).blockRx||[];
if(_rxl.length){
const rw=_rxl.reduce((t,l)=> t +(l.def||0),0);
const stopped=Math.min(rw,total);
total=Math.max(0,total - rw);
blkNote +=` ${_rxl.map(l=> l.label||"defence reaction").join(", ")} — stops ${stopped}.`;
foeMut(n).blockRx=[];
}}
foeMut(n).blockedHand=handBlockers;












const _afterWall=total;
{const _pc=(n.pend&&n.pend.card)||{};
const _pv=preventDamage(n,1 - actorOf(n),total,_pc.name,
{unpreventable:!!(_pc.name&&fxParse(_pc).unpreventable)});
n=_pv.game;total=_pv.dealt;}
foeMut(n).hp -=total;
n=creditHeroDmg(n,actorOf(n),total);




const _out=linkPayload(n,{total,pumps,blkNote,afterWall:_afterWall,power:_pre.total,


heroHit:total > 0});
n=_out.game;
n.chainOpen=true;



n.stack=[];n.pend=null;


n=fileDestroyedGear(n);
return openPrompt(winCheck(n));
};































function foeTurnIce(n,card){
if(!card||!bAct(n).iceFrostbite)return n;
if(n.turnPlayer==null||n.turnPlayer===actorOf(n))return n;
const ty=card.ty||[];
if(!ty.some(t=> /^ice$/i.test(String(t))))return n;



return runOps(n,[["token","Frostbite",1,"foe",null]],heroAbilityName(n));
}































function fileDestroyedGear(s){
if(!s||!s.sides)return s;
let n=s;
const giHeld=(n.stack||[]).some(l=> l&&l.k==="def"&&l.gi !=null);
const defSeat=n.pend&&n.pend.by !=null?1 - n.pend.by:1 - actorOf(n);
for(const seat of[0,1]){
const sd=n.sides[seat];
if(!sd||!(sd.gear||[]).some(g=> g&&g.destroyed))continue;
if((sd.blockG||[]).length)continue;
if(giHeld&&seat===defSeat)continue;
const r=sweepGear(n,seat);
n=r.game;
r.msgs.forEach(m=>{n=L(n,m);});
}
return n;
}

return{runOps,execute,afterDefenders,defendsTriggers,resolveClash,resolveStack,afterDiscard,payAddCost,fileAttack,allyDeath,creditHeroDmg,creditDmg,noteAttacked,
linkPumps,linkPayload,linkOutcome,attackRx,preventDamage,autoPitch,applyAnswer,
activateHandAbility,playAtSpeed,fileDestroyedGear,effPowerNow,gatesMetNow,gatesOpenNow,lifeNow,spectraStrike,




















faceUpArsenal,




condWhy};
}

























































const isInertia=b=> !!(b&&b.card&&P.isHandWipe(b.card));
function resolveInertia(game,seat){
const sides=(game.sides||[]).slice();
const sd=Object.assign({},sides[seat]);
const tokens=(sd.board||[]).filter(isInertia).length;
if(!tokens)return{game,tokens:0,wiped:0};
const hand=sd.hand||[];
const ars=sd.arsenal?[sd.arsenal]:[];
sd.board=(sd.board||[]).filter(b=> !isInertia(b));
sd.deck=[...(sd.deck||[]),...hand,...ars];
sd.hand=[];
sd.arsenal=null;
sides[seat]=sd;
return{game:Object.assign({},game,{sides}),tokens,wiped:hand.length + ars.length};
}




































































const HALVE_ZONES=["deck","hand","pitch","grave","banish","soul","board","gear"];













function halveN(v,k){
let x=v;
for(let i=0;i < k;i++)x=Math.ceil(x / 2);
return x;
}
function restampCard(c,k){
if(!c||!P.isAtkActionCard(c))return c;
const pw=c._unhalvedPow !=null?c._unhalvedPow:c.power;
const df=c._unhalvedDef !=null?c._unhalvedDef:c.def;
const out=Object.assign({},c);
delete out._unhalvedPow;delete out._unhalvedDef;
if(typeof pw==="number"&&pw > 0){
const h=halveN(pw,k);
out.power=h;
if(h !==pw)out._unhalvedPow=pw;
}
if(typeof df==="number"&&df > 0){
const h=halveN(df,k);
out.def=h;
if(h !==df)out._unhalvedDef=df;
}
return out;
}
function restampHalving(sd){
const k=((sd&&sd.nextTurn)||[]).filter(e=> e&&e.kind==="halveBase").length;
const out={};
for(const z of HALVE_ZONES){
if(Array.isArray(sd[z]))out[z]=sd[z].map(x=>
(x&&x.card)?Object.assign({},x,{card:restampCard(x.card,k)}):restampCard(x,k));
}
if(sd.arsenal)out.arsenal=restampCard(sd.arsenal,k);
return out;
}







function returnStolen(game){
const sides=(game.sides||[]).slice();
const msgs=[];
let moved=false;
for(let i=0;i < sides.length;i++){
const sd=sides[i]||{};
const away=(sd.board||[]).filter(b=> b&&b.owner !=null&&b.owner !==i);
if(!away.length)continue;
moved=true;
const from=Object.assign({},sd,{board:(sd.board||[]).filter(b=> away.indexOf(b)< 0)});
const bags={};
if(from.counters){
from.counters=Object.assign({},from.counters);
for(const b of away)if(from.counters[b.uid]){bags[b.uid]=from.counters[b.uid];delete from.counters[b.uid];}
}
sides[i]=from;
for(const b of away){
const o=b.owner;
const home=Object.assign({},sides[o]);
const card=Object.assign({},b.card);delete card._owner;
const ent=Object.assign({},b,{card});delete ent.owner;
home.board=[...(home.board||[]),ent];
if(bags[b.uid])home.counters=Object.assign({},home.counters||{},{[b.uid]:bags[b.uid]});
sides[o]=home;
msgs.push(card.name + " returns to " + sp(home)+ " control.");
}
}
return moved?{game:Object.assign({},game,{sides}),msgs}:{game,msgs};
}

function armNextTurn(game,seat){
const sides=(game.sides||[]).slice();
const sd=Object.assign({},sides[seat]);
const list=sd.nextTurn||[];
if(!list.some(e=> e&&!e.ready))return{game,msgs:[]};
sd.nextTurn=list.map(e=>(e&&!e.ready)?{...e,ready:true}:e);
sides[seat]=sd;
return{game:Object.assign({},game,{sides}),
msgs:[sd.name + " starts the turn under " + sd.nextTurn.filter(e=>e&&e.ready).length
+ " lingering effect(s)."]};
}











































const CONDONLEAVE_CONDS=["pitchBlue1"];

function condOnLeaveMet(cond,sd){






if(!sd)return false;
if(/^pitchBlue(\d+)$/.test(cond))
return(sd.pitch||[]).filter(c=> c&&c.pitch===3).length >=+cond.match(/\d+/)[0];
return false;
}

function leavePayout(card,sd){
if(!card)return[];
const fx=P.fxParse(card);
const gated=(fx.condOnLeave||[])
.filter(e=> e&&condOnLeaveMet(e.cond,sd))
.map(e=> e.op);
return[...(fx.onLeave||[]),...gated];
}











function selfDestructOf(card){
return((P.fxParse(card).ops||[]).find(o=> o[0]==="selfDestruct")||[])[1]||null;
}
function enterCtrOf(card){
return((P.fxParse(card).ops||[]).find(o=> o[0]==="ctrSelf")||[])[1]||null;
}







function placeStartItem(sd,item){
if(!item||!item.card)return sd;
const spec=enterCtrOf(item.card);
const entry=Object.assign({},item,{sd:selfDestructOf(item.card)});
const bag=Object.assign({},sd.counters||{});
if(spec)bag[item.uid]=Object.assign({},bag[item.uid]||{},{[spec.kind]:spec.n||1});
return Object.assign({},sd,{board:[...(sd.board||[]),entry],counters:bag});
}

function tickSuspense(game,seat){
const sides=(game.sides||[]).slice();
const sd=Object.assign({},sides[seat]);
const board=sd.board||[];
if(!board.some(b=>(b.susp||0)> 0))return{game,fired:[],msgs:[],ops:[],src:""};

const msgs=[],fired=[],ops=[],keep=[],grave=[];
for(const b of board){
if(!(b.susp > 0)){keep.push(b);continue;}
const left=b.susp - 1;
if(left > 0){
keep.push(Object.assign({},b,{susp:left}));
msgs.push(b.card.name + " ticks down — " + left + " suspense counter" +(left===1?"":"s")+ " left.");
continue;
}



fired.push(b.card.name);
grave.push(b.card);
const pay=leavePayout(b.card,sd);
if(pay.length)hear({k:"paid",src:b.card.name,ops:pay});
ops.push(...pay);
msgs.push(b.card.name + " runs out of suspense and leaves the arena" +
(pay.length?" — and it pays out.":"."));
}
if(!fired.length&&!msgs.length)return{game,fired:[],msgs:[],ops:[],src:""};
sd.board=keep;

const filed=grave.filter(c=> !P.ceasesToExist(c));
if(filed.length)sd.grave=[...filed.map(c=> Object.assign({},c,{_gy:game.turn})),...(sd.grave||[])];
sides[seat]=sd;
return{game:Object.assign({},game,{sides}),fired,msgs,ops,src:""};
}










































































const isNonAtkActionCard=P.isNonAtkActionCard;
const isActionCard=P.isActionCard;


















const controlsSeismic=sd=>((sd&&sd.board)||[]).some(b=> /seismic surge/i.test((b.card&&b.card.name)||""));










function defCondMet(cond,defSide,opts){
if(cond==="seismic")return controlsSeismic(defSide);
if(cond==="allyDied")return opts&&opts.turn !=null&&
((defSide&&defSide.grave)||[]).some(c=> c&&c._gy===opts.turn&& /\bally\b/i.test(c.tt||""));
return false;
}
function defSelfMet(self,defSide,opts){
if(!self)return false;
if(self.when==="weaponAttack")return opts.weaponAttack===true;
if(self.when==="arcDealt")return(((defSide||{}).hist||{}).arc||0)> 0;



if(self.when==="attackedN")return(((defSide||{}).hist||{}).attacked||0)>=(self.n||0);
if(self.when==="atkActionCostLe"){
const a=opts.atkCard;
if(!a)return false;


const ty=a.ty||[];
const isAtkAction=ty.some(t=> /^action$/i.test(String(t)))
&&ty.some(t=> /^attack$/i.test(String(t)));
return isAtkAction&&(a.cost||0)<=self.cost;
}

if(self.when==="withHandDefender")return(opts.handDefenders||0)> 0;


if(self.when==="fromArsenal")return opts.fromArsenal===true;




if(self.when==="addCostPaid")return opts.addPaid===true;
return false;
}




































function chargedRec(n){
return(n.pend&&n.pend.chargedWay)||n._chgWay||[];
}

function powPer(n,per){
if(per==="perBoost")return n.boostChain||0;
if(per==="perChainHit")return P.chainHits(n.chain);









if(per==="perChargedLight")
return chargedRec(n).filter(c=>(c&&c.ty||[])
.some(t=> /^light$/i.test(String(t)))).length;
return 0;
}

function defPerCount(per,defSide){
const sd=defSide||{};
if(per==="bluePitched")
return((sd.pitch)||[]).filter(c=> c&&c.pitch===3).length;
return 0;
}







































function tieGrantOf(sd){
const out={ahead:false,behind:false};
const bearers=[...((sd&&sd.board)||[]),...((sd&&sd.gear)||[])];
for(const b of bearers){
if(!b)continue;
const c=b.card||b;
if(!c||!P.abilitiesLive(b))continue;
let g=null;
try{g=P.fxParse(c).lifeTie;}catch(e){g=null;}
if(!g)continue;
if(g.ahead)out.ahead=true;
if(g.behind)out.behind=true;
}
return out;
}
const lifeAhead=(mine,theirs)=>
(mine.hp > theirs.hp)||(mine.hp===theirs.hp&&tieGrantOf(mine).ahead);
const lifeBehind=(mine,theirs)=>
(mine.hp < theirs.hp)||(mine.hp===theirs.hp&&tieGrantOf(theirs).behind);









const DEFENDS_CONDS=["lifeLt","suspenseAura"];
function defendsCondMet(g,seat,cond){
const me=g&&g.sides&&g.sides[seat],them=g&&g.sides&&g.sides[1 - seat];
if(!me||!them)return false;
if(cond==="lifeLt")return lifeBehind(me,them);
if(cond==="suspenseAura")return controlsAuraOf(me,"suspense");
return false;
}
const DEFENDS_WHY={lifeLt:"its controller isn't behind on life",
suspenseAura:"its controller has no aura of Suspense"};

function defendValue(defSide,card,opts){
opts=opts||{};












let d=opts.base !=null?opts.base
:((card&&card.def !=null)?card.def:0);


for(const b of(defSide&&defSide.board)||[]){
if(!b||!b.card)continue;
const g=P.fxParse(b.card).defGrant;
if(!g)continue;
if(g.subject==="nonAttackAction"&&!isNonAtkActionCard(card))continue;
d +=g.amt;
}







if(isActionCard(card))d +=(defSide&&defSide.defActionBuff)||0;







const self=card?P.fxParse(card).defSelf:null;




if(self&&!(card&&card.destroyed)){





if(self.per)d +=self.amt * defPerCount(self.per,defSide);
else if(defSelfMet(self,defSide,opts))d +=self.amt;
}
if(card&&!card.destroyed)
for(const k of P.fxParse(card).conds||[])
if(k&&k.op&&k.op[0]==="defBuff"&&defCondMet(k.cond,defSide,opts))d +=+k.op[1]||0;

























for(const e of(defSide&&defSide.defMod)||[])
if(e&&card&&e.uid===card.uid)d +=e.d;

return Math.max(0,d);
}






function temperHold(defSide,piece,handDefenders,turn){
return defendValue(defSide,piece,{base:0,handDefenders:handDefenders||0,weaponAttack:false,atkCard:null,turn});
}




























































function arsPayEatsWhy(sd,ap,cost,nm){
if(!(cost > 0))return null;
const want=promptFilter(ap.filter||{});
const held=P.handFree(sd,null);
const byPitch=(a,b)=>((b&&b.pitch)||0)-((a&&a.pitch)||0);
let need=cost -(sd.res||0);
if(need <=0)return null;
for(const c of held.filter(x=> !want(x)).sort(byPitch)){if(need <=0)break;need -=(c.pitch||0);}
const arrows=held.filter(want).sort(byPitch);
let spent=0;
while(need > 0&&spent < arrows.length){need -=(arrows[spent].pitch||0);spent++;}
if(need > 0||arrows.length - spent >=1)return null;
const noun=(ap.filter&&ap.filter.tt)||"card";
return nm + ": " + sd.name + " would have to pitch the only " + noun + " in hand to pay for it";
}

























function arsNoOpWhy(sd,ab,cost){
if(!sd||!ab||typeof ab.name !=="string")return null;
const fx=P.fxParse(ab);
if((fx.conds||[]).length)return null;
const ops=fx.ops||[];
const nm=ab.name.replace(/ — (?:ability|hero power)$/,"");
const ap=fx.arsenalPut;
if(ap&&!ops.length){
if(ap.needEmpty?!arsEmpty(sd):!(arsFree(sd)> 0))
return ap.needEmpty
?nm + " needs an empty arsenal, and " + sp(sd)+ " arsenal holds a card"
:nm + ": " + sp(sd)+ " arsenal is full";
if(!(sd.hand||[]).some(promptFilter(ap.filter||{})))
return nm + ": " + sp(sd)+ " hand holds no " +((ap.filter&&ap.filter.tt)||"card")
+ " to put in the arsenal";
const _eats=arsPayEatsWhy(sd,ap,cost,nm);
if(_eats)return _eats;
}
if(ops.length===1&&ops[0][0]==="arsCycle"&&!sd.arsenal)
return nm + ": " + sp(sd)+ " arsenal is empty — nothing to cycle";





if(ops.length===1&&ops[0][0]==="arsTurn"&&(!sd.arsenal||sd.arsenal._faceUp))
return nm + ": " + sp(sd)+ " arsenal holds no face-down card to turn";
return null;
}
function jabTargets(sd,filt,exclUid){
if(!sd||!filt)return[];
const ok=promptFilter(filt);
const out=[];
for(const gp of(sd.gear||[]))
if(gp&&!gp.destroyed&&ok(gp)&&String(gp.uid)!==String(exclUid))
out.push({where:"gear",uid:gp.uid,card:gp});
for(const b of(sd.board||[]))
if(b&&b.card&&ok(b.card)&&String(b.uid)!==String(exclUid))
out.push({where:"board",uid:b.uid,card:b.card});


return out.sort((a,b)=> String(a.uid)< String(b.uid)?-1
:String(a.uid)> String(b.uid)?1:0);
}































function defenderByUid(sd,uid){
if(!sd||uid==null)return null;
return(sd.hand||[]).find(x=> x&&x.uid===uid)
||(sd.gear||[]).find(x=> x&&x.uid===uid)
||((sd.board||[]).map(b=> b&&b.card).find(c=> c&&c.uid===uid))
||null;
}


const MAY="You don't have to.";
function defBuffOf(ops){
return(ops||[]).filter(o=> o&&o[0]==="defBuff")
.reduce((a,o)=> a +(+o[1]||0),0);
}

function payCostSpec(px,card,side){





if(px.destroySelf)return Object.assign({
tag:"pay",side,src:card.name,
cost:0,ops:px.ops,taps:false,destroyUid:card.uid,
title:"Destroy " + card.name + "?",
hint:MAY + " Destroy it and its effect happens; it goes to the graveyard."
},px.chooseTo?{



destroyEffect:true,
hint:MAY + " Its effect happens, and " + card.name + " is destroyed if it is still in play."
}:{});


















const alsoDestroys=!!px.selfDestroy;
return{
tag:"pay",side,src:card.name,
cost:px.cost,ops:px.ops,
taps:!!px.taps,tapUid:px.taps?card.uid:undefined,
destroyUid:alsoDestroys?card.uid:undefined,
title:"Pay " + px.cost + " for the extra effect?",
hint:alsoDestroys



?MAY + " Paying also destroys " + card.name + "; it goes to the graveyard."
:px.taps



?MAY + " Paying also taps " + card.name + " until the end of its owner's turn."
:MAY + " Pay, and the effect printed on the card happens."
};
}










function millCostSpec(mc,card,side){
return{
tag:"modal",side,src:card.name,optional:true,
options:[
{label:"Discard a card",ops:[["selfDiscard",1]]},
{label:"Destroy the top card of your deck",ops:[["deckDestroy",1]]}
],
costRider:{kw:mc.kw,ops:mc.ops,uid:card.uid,trigger:mc.trigger},
title:"Spend a card for the extra effect?",
hint:MAY + " The effect happens if the card you spend has " + mc.kw + "."
};
}

function optCostSpec(oc,card,side,leaving){
const verb=oc.kind==="banish"?"Banish":oc.kind==="destroy"?"Destroy"
:oc.kind==="reveal"?"Reveal":"Discard";





const spec={
tag:"pick",side,src:card.name,
zone:oc.zone,
filter:(oc.filter&&oc.filter.notSelf)?{...oc.filter,notUid:card.uid}:oc.filter,
min:0,max:1,ops:oc.ops,
title:verb +(leaving?" a card as this one leaves?":" a card for the extra effect?"),
hint:oc.kind==="reveal"
?MAY + " The card is shown and stays in your hand."
:MAY + " Do it, and the effect printed on the card happens."
};
if(oc.kind !=="reveal")spec.to=(oc.kind==="banish"?"banish":"grave");

else if(oc.zone==="hand")spec.reveal=true;




if(oc.kind==="discard")spec.discard={by:side,self:true,rest:[],conds:[],costRider:null};




if(oc.banStamp)spec.banStamp=oc.banStamp;


if(oc.classRiders)spec.classRider=oc.classRiders;
return spec;
}














































function heaveOffer(game,seat,uid){
const sd=((game.sides||[])[seat])||{};
if(!P.arsEmpty(sd))return null;
for(const c of(sd.hand||[])){
if(uid !=null&&c.uid !==uid)continue;
const h=P.heaveOf(c);
if(!h)continue;





if((sd.res||0)< h.n)continue;
return{card:c,uid:c.uid,n:h.n};
}
return null;
}





function heave(game,seat,uid){
const offer=heaveOffer(game,seat,uid);
if(!offer)return{game,msgs:[],ops:[]};
const sides=game.sides.slice();
const me=Object.assign({},sides[seat]);
me.res=(me.res||0)- offer.n;
me.hand=(me.hand||[]).filter(c=> c.uid !==offer.uid);











me.arsenal=Object.assign({},offer.card,{_faceUp:true,_upTurn:game.turn});
sides[seat]=me;
const n=Object.assign({},game,{sides});
return{
game:n,



msgs:[(me.name||("seat " + seat))+ ": heave — " + offer.n
+ " paid, and " + offer.card.name + " is set FACE UP in the arsenal."],

ops:[["token","Seismic Surge",offer.n,"self"]]
};
}





























function playTyOf(card){
const ty=((card&&card.ty)||[]).map(t=> String(t).toLowerCase());
if(card&&card._drac&&ty.indexOf("draconic")< 0)ty.push("draconic");
return ty;
}

function sweepArena(game,seat,when){
const sides=(game.sides||[]).slice();
const sd=Object.assign({},sides[seat]);
const board=sd.board||[];
const emptyNow=b=>{
const kind=P.fxParse(b.card).emptyDies;
return !!kind&&!((((sd.counters||{})[b.uid])||{})[kind]> 0);
};
const due=b=> when==="empty"?emptyNow(b):b.sd===when;


const counters=Object.assign({},sd.counters||{});
const spared=[];
const hist=sd.hist||{};
const dying=board.filter(b=>{
if(!due(b))return false;
const op=(P.fxParse(b.card).ops||[]).find(o=> o[0]==="selfDestruct"&&o[2]);
const sp=op&&op[2];
if(!sp)return true;












if(sp.spare){
const name=norm(b.card.name);
const kept=sp.spare.find(a=>
a.made?(hist.madeNames||[]).indexOf(a.made==="self"?name:norm(a.made))>=0
:a.playedCls?(hist.playTy||[]).some(ty=>(ty||[]).indexOf(a.playedCls)>=0)
:false);
if(!kept)return true;
spared.push({b,why:kept.made?"a " + b.card.name + " token was created this turn"
:"a " + kept.playedCls[0].toUpperCase()+ kept.playedCls.slice(1)+ " card was played this turn"});
return false;
}
const bag=counters[b.uid]||{};
if((bag[sp.kind]||0)< sp.n)return true;
counters[b.uid]=Object.assign({},bag,{[sp.kind]:(bag[sp.kind]||0)- sp.n});
spared.push({b,sp,left:(bag[sp.kind]||0)- sp.n});
return false;
});
if(!dying.length&&!spared.length)return{game,fired:[],msgs:[],ops:[],src:""};
sd.counters=counters;
const msgs=[],fired=[],ops=[],payers=[];
for(const{b,sp,left,why}of spared)
msgs.push(why?b.card.name + " stays — " + why + "."
:b.card.name + " pays a " + sp.kind + " counter and survives — " + left + " left.");
if(!dying.length){
sides[seat]=sd;
return{game:Object.assign({},game,{sides}),fired,msgs,ops,src:payers.join(", ")};
}
const kept=board.filter(b=> dying.indexOf(b)< 0);
for(const b of dying){
fired.push(b.card.name);


















const f=P.fxParse(b.card);
const di=(f.ops||[]).findIndex(o=> o[0]==="selfDestruct");


const pay=[...(di >=0?f.ops.slice(di + 1):[]),...leavePayout(b.card,sd),...(f.onDestroy||[])];












const oc=f.optCost;
if(oc&&oc.trigger==="entersLeaves")
pay.push(["pickPrompt",optCostSpec(oc,b.card,seat,true)]);

















if(G.isAlly(b)&&(f.onDeath||[]).length)pay.push(...f.onDeath);
ops.push(...pay);
if(pay.length)hear({k:"paid",src:b.card.name,ops:pay});
if(pay.length&&!payers.includes(b.card.name))payers.push(b.card.name);
msgs.push(b.card.name +(when==="turn"
?" crumbles at the top of the turn."
:when==="empty"
?" has no counters left — it is destroyed."
:" is destroyed at the beginning of the end phase.")
+(pay.length?" It pays out as it goes.":""));
}
sd.board=kept;



const away=b=> b.owner !=null&&b.owner !==seat;



const filed=dying.filter(b=> !P.ceasesToExist(b.card));
sd.grave=[...filed.filter(b=> !away(b)).map(b=> Object.assign({},P.offArenaFace(b.card),{_gy:game.turn})),...(sd.grave||[])];
for(const b of filed.filter(away)){
const c=Object.assign({},P.offArenaFace(b.card),{_gy:game.turn});delete c._owner;
sides[b.owner]=Object.assign({},sides[b.owner],{grave:[c,...((sides[b.owner]||{}).grave||[])]});
}

























const stillGrants=op=>{
const live=[...kept.map(b=> b.card),
...(sd.gear||[]).filter(P.abilitiesLive)];
return live.some(c=>{
if(!c)return false;
const f=P.fxParse(c);
return[...(f.ops||[]),...((f.conds||[]).flatMap(x=> x.ops||[]))]
.some(o=> o[0]===op);
});
};
if(sd.arcShield&&!stillGrants("arcShield")){sd.arcShield=0;msgs.push("The arcane shield goes with it.");}
if(sd.lifeLock&&!stillGrants("lifeLock"))sd.lifeLock=false;

sides[seat]=sd;
return{game:Object.assign({},game,{sides}),fired,msgs,ops,src:payers.join(", ")};
}






















const foeTurnNow=s=>(s&&s.turnPlayer !=null&&s.actor !=null)
?s.turnPlayer !==s.actor
:(s&&(s.mode==="block"||s.mode==="foeturn"));















function handAbilityWhy(s,c){
const busy=(c&&c.name||"this")+ "'s ability can't be activated right now";
if(!s||!c||s.over)return busy;
const fx=P.fxParse(c),ha=fx.handAbility;
if(!ha)return c.name + " prints no ability to activate";
const sd=(s.sides||[])[s.actor||0]||{};
if(ha.oncePerTurn&&((sd.hist||{}).handAb||{})[c.uid])return busy;




if(fx.activateIf&&!activateIfOk(s,fx.activateIf,c))
return c.name + " can't be activated — " + fx.activateIf.why;










if(ha.cost==="self"&&P.isDeclaredDefender(sd,c.uid))
return c.name + " is defending this chain link — discarding it would withdraw the block";


if(ha.cost==="card"&&!P.handFree(sd,c).length)
return busy;
return null;
}
function handAbilityOK(s,c){return !handAbilityWhy(s,c);}




































function chainAtkOf(game,seat,cls){
const want=P.norm(cls||"");
if(!want||!game)return false;
const hasCls=ty=>(ty||[]).some(t=> P.norm(t)===want);
for(const l of(game.chain||[]))
if(l&&l.kind==="atk"&&l.by===seat&&hasCls(l.ty))return true;
const pd=game.pend;
if(pd&&pd.card&&(pd.by==null?(game.actor||0):pd.by)===seat&&hasCls(pd.card.ty))
return true;
return false;
}

function activateIfOk(game,gate,card){
if(!gate)return true;
const s=game,i=s.actor||0,sd=(s.sides||[])[i]||{};
const k=gate.kind;
if(k==="atkNamed")return((sd.hist||{}).atkNames||[]).includes(P.norm(gate.name||""));
if(k==="hits")return(s.chain||[]).filter(l=> l.dmg > 0).length >=gate.n;
if(k==="boosted")return(s.boostChain||0)> 0;






if(k==="controlPow")return[...(sd.board||[]).map(b=> b&&b.card),...(sd.gear||[]),
...(s.pend&&s.pend.card&&(s.pend.by==null?i:s.pend.by)===i?[s.pend.card]:[])]
.some(x=> x&&(x.power||0)>=gate.n);






if(k==="defending"){
if(!card)return false;
const dec=[...(sd.blockH||[]),...(sd.blockG||[])];
return dec.includes(card.uid)||dec.includes(String(card.uid));
}
if(k==="foeTurn")return foeTurnNow(s);







if(k==="playedNamed")return((sd.hist||{}).playNames||[]).includes(P.norm(gate.name||""));


if(k==="banPlayed")return((sd.hist||{}).banPlay||0)> 0;


if(k==="auraOf")return controlsAuraOf(sd,gate.kw);




if(k==="ctrlAtkOf")return chainAtkOf(s,i,gate.cls);





if(k==="unreadable")return false;






return false;
}
const ACT_IF_KINDS=["atkNamed","hits","boosted","controlPow","defending","foeTurn","ctrlAtkOf",
"playedNamed","banPlayed","auraOf","unreadable"];













const PLAY_IF_KINDS=["pitchPow","discardPow","soulPitch","notMarked","unreadable"];






function discardedPowThisTurn(game,n){
const i=(game&&game.actor)||0;
const sd=((game&&game.sides)||[])[i]||{},b=((game&&game.builds)||[])[i]||{};
return(sd.grave||[]).some(c=> c&&c._gy===game.turn&&c._disc&&P.zonePow(c,b)>=(n==null?6:n));
}
const had6ThisTurn=game=> discardedPowThisTurn(game,6);
function playIfOk(game,card){
const pif=card&&P.fxParse(card).playIf;
if(!pif)return true;
const i=(game&&game.actor)||0;
const sd=((game&&game.sides)||[])[i]||{},b=((game&&game.builds)||[])[i]||{};
if(pif.kind==="pitchPow")return(sd.pitch||[]).some(c=> c&&P.zonePow(c,b)>=pif.n);
if(pif.kind==="discardPow")return discardedPowThisTurn(game,pif.n);






if(pif.kind==="soulPitch")return P.soulPutThisTurn(sd,pif.pitch);

if(pif.kind==="notMarked")return !sd.marked;


return false;
}








function controlsAuraOf(sd,kw){
return((sd&&sd.board)||[]).some(b=> b&&b.kind==="aura"&&b.card&&P.printedKw(b.card,kw));
}

function thawFreeze(game,seat){
const sides=(game.sides||[]).slice();
const names=[];
for(let i=0;i < sides.length;i++){
const sd=Object.assign({},sides[i]);
let touched=false;
if(sd.arsenal&&sd.arsenal._frozenBy===seat){
const a=Object.assign({},sd.arsenal);delete a._frozenBy;
sd.arsenal=a;names.push(a.name);touched=true;
}
if((sd.board||[]).some(b=> b&&b._frozenBy===seat)){
sd.board=sd.board.map(b=>{
if(!b||b._frozenBy !==seat)return b;
const e=Object.assign({},b);delete e._frozenBy;
if(e.card){e.card=Object.assign({},e.card);delete e.card._frozenBy;names.push(e.card.name);}
return e;
});
touched=true;
}
if(touched)sides[i]=sd;
}
if(!names.length)return{game,thawed:[]};
return{game:Object.assign({},game,{sides}),thawed:names};
}



























































function settleIntellect(game,seat){
const sd=(game.sides||[])[seat]||{};
const n=Object.assign({},game,{lastRoll:null});
if(sd.intWas==null)return{game:n,msgs:[],restored:null};
const sides=n.sides.slice();
sides[seat]=Object.assign({},sd,{int:sd.intWas,intWas:null});
return{game:Object.assign({},n,{sides}),restored:sd.intWas,
msgs:[(sd.name||("seat " + seat))+ "'s intellect settles back to " + sd.intWas + "."]};
}



































































const CONDONHIT_CONDS=[
/^way:/, /^charged$/, /^chargedPitch\d$/, /^marked$/, /^pumped$/,
/^auras\d+$/, /^drac\d+$/, /^fused$/,


/^playedCls:/
];
const condOnHitKnown=cond=> CONDONHIT_CONDS.some(rx=> rx.test(String(cond||"")));










function wayWhy(cond){
const c=String(cond||"");
let m;
if(c==="way:took")return "nothing was taken this way — that zone was empty";
if(c==="way:dealt")return "no damage was dealt this way";
if(c==="way:fused")return "it wasn't fused";
if(c==="way:dealtFused")return "it needs to have been fused AND to deal damage";
if((m=c.match(/^way:dealtOver(\d+)$/)))return `it didn't deal more than ${m[1]} damage`;
if((m=c.match(/^way:discardPitch(\d+)$/)))
return `no ${["","red","yellow","blue"][+m[1]]||"pitch-" + m[1]} card was discarded this way`;
if((m=c.match(/^way:arsPut(\d+)$/)))return `fewer than ${m[1]} cards were put into arsenals this way`;
return "nothing matching happened this way";
}

function wayMissLine(name,cond){
if(cond==="way:fused")return `${name} was not fused — its extra effect does not happen.`;
const om=String(cond||"").match(/^way:dealtOver(\d+)$/);
if(om)return `${name} didn't deal more than ${om[1]} damage — its surge does not fire.`;
return `${name}: condition not met (${wayWhy(cond)}).`;
}









function thisWayMet(cond,trace){
const t=trace||{};
const pm=String(cond||"").match(/^way:discardPitch(\d+)$/);
if(pm)return(t.disc||[]).some(c=> c&&(c.pitch||0)===+pm[1]);
if(cond==="way:dealt")return(t.dmg||0)> 0;






const om=String(cond||"").match(/^way:dealtOver(\d+)$/);
if(om)return(t.dmg||0)> +om[1];




const am=String(cond||"").match(/^way:arsPut(\d+)$/);
if(am)return(t.ars||0)>=+am[1];




if(cond==="way:took")return(t.took||[]).length > 0;















if(cond==="way:dealtFused")return(t.dmg||0)> 0&&!!t.fused&&!t.ally;



if(cond==="way:fused")return !!t.fused;





return false;
}





















function victimPick(p,g){
if(!p||p.tag !=="pick"||!((p.min||0)> 0))return false;
if(p.discard)return true;
if(p.zone !=="hand")return false;
if(p.to==="banish")return true;
const tp=g&&g.turnPlayer !=null?g.turnPlayer:(g&&g.actor !=null?g.actor:0);
return p.to==="deckTop"&&p.side !==tp;
}

function fileWall(game,seat,handUids,gearUids){
const sd=(game.sides||[])[seat];
if(!sd)return game;
const hu=handUids||[],gu=gearUids||[];
const going=(sd.hand||[]).filter(c=> c&&hu.indexOf(c.uid)>=0);
if(!going.length&&!gu.length)return game;
const sides=game.sides.slice();
sides[seat]=Object.assign({},sd,{
hand:(sd.hand||[]).filter(c=> !(c&&hu.indexOf(c.uid)>=0)),
gear:(sd.gear||[]).map(g=> g&&gu.indexOf(g.uid)>=0?gearBlockApply(g,temperHold(sd,g,going.length,game.turn)):g),
grave:[...going.filter(c=> !P.ceasesToExist(c)).map(c=> Object.assign({},P.offArenaFace(c),{_gy:game.turn})),
...(sd.grave||[])],
blockH:[],blockG:[]});
return Object.assign({},game,{sides});
}

function sweepGear(game,seat){
const sd=(game.sides||[])[seat]||{};
const gone=(sd.gear||[]).filter(g=> g&&g.destroyed);
if(!gone.length)return{game,msgs:[],moved:[]};
const sides=game.sides.slice();
const me=Object.assign({},sd);
me.gear=(sd.gear||[]).filter(g=> !(g&&g.destroyed));

















const banished=gone.filter(g=> g._banished&&!P.ceasesToExist(g,"banish"));
const destroyed=gone.filter(g=> !g._banished&&!P.ceasesToExist(g));
me.grave=[...destroyed.map(g=> Object.assign({},g,{_gy:game.turn})),...(sd.grave||[])];
if(banished.length)me.banish=[...banished.map(g=> Object.assign({},g)),...(sd.banish||[])];
sides[seat]=me;


const whose=G.sp((game.sides||[])[seat]||{name:"seat " + seat});
return{
game:Object.assign({},game,{sides}),
msgs:gone.map(g=> P.isToken(g)
?`${g.name} is ${g._banished?"banished":"destroyed"} — a token, it ceases to exist.`
:g._banished
?`${g.name} is banished — it is out of ${whose} game for good.`
:`${g.name} is destroyed — it goes to ${whose} graveyard.`),
moved:gone.map(g=> g.uid)};
}
























function closeChainGrants(game){
let n=game;
for(let i=0;i < 2;i++){
const sd=(n.sides||[])[i]||{};
const keep=(sd.atkBuff||[]).filter(b=> b.until !=="chain");








const keepD=(sd.defMod||[]).filter(x=> x.until==="turn");
const dropDeb=keepD.length !==(sd.defMod||[]).length;










const dropDrac=!!sd.dracNext||!!sd.dracChain;
if(keep.length===(sd.atkBuff||[]).length&&!dropDeb&&!dropDrac)continue;
const sides=n.sides.slice();
sides[i]=Object.assign({},sd,{atkBuff:keep,defMod:keepD,dracNext:false,dracChain:false});
n=Object.assign({},n,{sides});
}
return n;
}

function beginEndPhase(game,seat,db){
let n=game;
const msgs=[],ops=[],fired=[];
const nameOf=i=>((n.sides||[])[i]||{}).name||"seat " + i;





{
const r=returnStolen(n);
n=r.game;
for(const m of r.msgs)msgs.push(m);
}


{
const r=resolveInertia(n,seat);
n=r.game;
if(r.tokens)
msgs.push("Inertia seizes " + nameOf(seat)+ " — "
+(r.tokens > 1?r.tokens + " tokens shatter":"the token shatters")+ ", and "
+(r.wiped?r.wiped + " card" +(r.wiped > 1?"s":"")+ " from hand and arsenal go to the bottom of the deck"
:"there was nothing left to sweep away")+ ".");
}













{
const fb=thawFrost(n,seat);
n=fb.game;
if(fb.thawed)
msgs.push("The " +(fb.thawed > 1?fb.thawed + " Frostbites":"Frostbite")
+ " thaw" +(fb.thawed > 1?"":"s")+ " unspent at the end of " + G.sp(n.sides[seat]||{name:nameOf(seat)})+ " turn.");
}


{
const sd=(n.sides||[])[seat]||{};
const out=P.rustedThrough(sd.gear,sd.counters);
if(out.length){
const sides=n.sides.slice(),me=Object.assign({},sides[seat]);
me.gear=(me.gear||[]).map(gr=> out.indexOf(gr.uid)>=0?Object.assign({},gr,{destroyed:true}):gr);
sides[seat]=me;n=Object.assign({},n,{sides});
for(const uid of out){
const gr=(me.gear||[]).find(x=> x.uid===uid)||{};
msgs.push(gr.name + " rusts through — "
+((sd.counters||{})[uid]||{}).rust + " rust counters, it shatters.");
}
}
}





{
const sd=(n.sides||[])[seat]||{};
const out=P.idleCounterWipes(sd.gear,sd.counters,(sd.hist||{}).wpnHits);
if(out.length){
const sides=n.sides.slice(),me=Object.assign({},sides[seat]);
const ctr=Object.assign({},me.counters);
for(const uid of out){
const gr=(me.gear||[]).find(x=> x.uid===uid)||{};
const lost=(ctr[uid]||{}).pow||0;
ctr[uid]=Object.assign({},ctr[uid],{pow:0});
msgs.push(gr.name + " never landed a blow this turn — its +" + lost + "{p} in counters falls away.");
}
me.counters=ctr;sides[seat]=me;n=Object.assign({},n,{sides});
}
}
















{
const sd=(n.sides||[])[seat]||{};
const marked=[...(sd.gear||[]),...(sd.board||[])]
.filter(e=> e&&e._powEnd);
if(marked.length){
const sides=n.sides.slice(),me=Object.assign({},sides[seat]);
const ctr=Object.assign({},me.counters);
for(const e of marked){
const lost=(ctr[e.uid]||{}).pow||0;
if(lost)ctr[e.uid]=Object.assign({},ctr[e.uid],{pow:0});
msgs.push((e.name||(e.card&&e.card.name)||"a sharpened weapon")
+ " was sharpened this turn — its +" + lost + "{p} in counters falls away.");
}




const strip=e=>(e&&e._powEnd)?Object.assign({},e,{_powEnd:false}):e;
me.gear=(me.gear||[]).map(strip);
me.board=(me.board||[]).map(strip);
me.counters=ctr;sides[seat]=me;n=Object.assign({},n,{sides});
}
}
























{
const sd=(n.sides||[])[seat]||{};
const due=sd.ctrEnd||[];
if(due.length){
const sides=n.sides.slice(),me=Object.assign({},sides[seat]);
const ctr=Object.assign({},me.counters);




const held=[
...((me.gear||[]).filter(Boolean).map(g=>({uid:g.uid,name:g.name,card:g}))),
...((me.board||[]).filter(b=> b&&b.card).map(b=>({uid:b.uid,name:b.card.name,card:b.card})))
];
for(const spec of due){
const match=promptFilter(spec.filter);
for(const h of held){
if(!match(h.card))continue;
const lost=(ctr[h.uid]||{})[spec.kind]||0;
if(!lost)continue;
ctr[h.uid]=Object.assign({},ctr[h.uid],{[spec.kind]:0});
msgs.push(h.name + " loses its " + lost + " " +(spec.label||spec.kind)
+ " counter" +(lost===1?"":"s")+ " — " +(spec.subj||"the permanent")
+ " are wiped at the beginning of this end phase.");
}
}
me.ctrEnd=[];me.counters=ctr;
sides[seat]=me;n=Object.assign({},n,{sides});
}
}
















{
const sg=sweepGear(n,seat);
n=sg.game;
for(const m of sg.msgs)msgs.push(m);
if(sg.moved.length)fired.push("gear");
}






for(const i of[1 - seat,seat]){
const sd=(n.sides||[])[i]||{};
const held=sd.intimidated||[];
if(!held.length)continue;
const sides=n.sides.slice(),me=Object.assign({},sides[i]);
me.hand=[...(me.hand||[]),...held];
me.intimidated=[];
sides[i]=me;n=Object.assign({},n,{sides});
msgs.push(G.sv(n.sides[i]||{name:nameOf(i)},"take")+ " back " + held.length + " intimidated card"
+(held.length > 1?"s":"")+ " — the tax expires.");
}



{
const sw=sweepArena(n,seat,"end");
n=sw.game;
for(const m of sw.msgs)msgs.push(m);
for(const o of sw.ops)ops.push(o);
for(const f of sw.fired)fired.push(f);
}







{
const sd=(n.sides||[])[seat]||{};
const debt=P.bloodDebt(sd.banish);
if(debt.length){
const sides=n.sides.slice(),me=Object.assign({},sides[seat]);
me.hp=(me.hp||0)- debt.length;
hear({k:"debt",to:seat,src:"Blood debt",n:debt.length});
sides[seat]=me;n=Object.assign({},n,{sides});
const names=debt.map(c=> c.name);
msgs.push("Blood debt — " + G.sv(me,"lose")+ " " + debt.length + " life for "
+(debt.length > 3?debt.length + " cards":names.join(", "))
+ " in " + G.sp(me)+ " banished zone. Life loss, not damage: nothing prevents it.");
fired.push("blood debt");
}
}






{
const sd=(n.sides||[])[seat]||{};
const live=(sd.nextTurn||[]).filter(e=> e&&e.ready);
if(live.length){
const sides=n.sides.slice();
sides[seat]=Object.assign({},sd,{nextTurn:(sd.nextTurn||[]).filter(e=> e&&!e.ready)});



const halved=live.some(e=> e.kind==="halveBase");
if(halved)sides[seat]=Object.assign({},sides[seat],restampHalving(sides[seat]));
n=Object.assign({},n,{sides});
msgs.push(nameOf(seat)+ ": " + live.length + " lingering effect(s) expire with the turn.");
if(halved)msgs.push(nameOf(seat)+ ": attack action cards are back to their full base power and defence.");
}
}























for(const i of[0,1]){
const sd=(n.sides||[])[i]||{};


const held=(sd.buffNext?1:0)+(sd.buffQ||[]).length
+((sd.gaNext?1:0))+(sd.gaNextQ||[]).length +(sd.costOff||[]).length
+(sd.instantNextQ||[]).length +(sd.defCapNext||[]).length



+(sd.defActionBuff?1:0)





+(sd.atkBuff||[]).filter(b=> b.until !=="chain").length




+(sd.defMod||[]).filter(b=> b.until==="turn").length





+(sd.amp?1:0)+(sd.runeHitNext?1:0)
+(sd.wardTurn?1:0)+(sd.awdTurn?1:0)





+(sd.wardNext||[]).length









+(sd.hitNext||[]).length

+(sd.dracCard?1:0);
if(!held)continue;
const sides=n.sides.slice();
sides[i]=Object.assign({},sd,
{buffNext:0,buffQ:[],gaNext:false,gaNextQ:[],costOff:[],instantNextQ:[],defCapNext:[],defActionBuff:0,









amp:0,runeHitNext:0,hitNext:[],dracCard:false,






ward:Math.max(0,(sd.ward||0)-(sd.wardTurn||0)),wardTurn:0,wardNext:[],
awd:Math.max(0,(sd.awd||0)-(sd.awdTurn||0)),awdTurn:0,
atkBuff:(sd.atkBuff||[]).filter(b=> b.until==="chain"),
defMod:(sd.defMod||[]).filter(b=> b.until !=="turn")});
n=Object.assign({},n,{sides});
msgs.push(nameOf(i)+ ": " + held + " unspent \u201cthis turn\u201d grant"
+(held > 1?"s expire":" expires")+ " with the turn.");
}








if(n.costTax){
msgs.push("The inflation subsides \u2014 cards cost their printed price again.");
n=Object.assign({},n,{costTax:0});
}












if(n.deckFlip){
msgs.push("The replacement ends \u2014 a card put on top of a deck stays on top again.");
n=Object.assign({},n);
delete n.deckFlip;
}












































{
const b=((n.builds||[])[seat])||null;
if(b&&(b.returnToBrood||b.becomeAgent)){
let cur=b,changed=false;
if(cur.returnToBrood&&cur._brood){
const home=cur._brood;
cur=Object.assign({},cur,BD.heroAbilities(home,home.n),{_brood:null});




msgs.push(nameOf(seat)+ ": back to the brood — " +(home.n||"themself")+ " again.");
changed=true;
}








const _cls=cur.becomeAgent;
if(_cls&&(((n.sides||[])[1 - seat]||{}).marked)){
const pool=BD.agentsOf(db,_cls);
if(pool.length){
const r=R.int(n.rng,pool.length);
n=Object.assign({},n,{rng:r.rng});
const pick=pool[r.v];
cur=Object.assign({},cur,BD.heroAbilities(pick,pick.n),
{_brood:cur._brood||cur.heroRec});
msgs.push(nameOf(seat)+ ": the web shifts — now " + pick.n
+ ", a random Agent of " + _cls.replace(/^./,c=> c.toUpperCase())+ ".");
changed=true;
fired.push("agent");
}else{
msgs.push(nameOf(seat)+ ": no Agent of " + _cls + " to become.");
}
}
if(changed){
const builds=(n.builds||[]).slice();
builds[seat]=cur;
n=Object.assign({},n,{builds});
}
}
}













for(const i of[seat,1 - seat]){
const b=((n.builds||[])[i])||null;
if(!b||!b.endTraverse||!b.heroRec)continue;
const want=norm(b.endTraverse),h=((n.sides||[])[i]||{}).hist||{};
if((h.madeNames||[]).indexOf(want)< 0&&(h.actNames||[]).indexOf(want)< 0)continue;
const to=b._face||BD.facesOf(db,b.heroRec)[0]||null;
if(!to)continue;
n=Object.assign({},n,{promptQ:[...(n.promptQ||[]),{
tag:"modal",side:i,src:b.heroRec.n,
options:[{label:"Stay " + b.heroRec.n,ops:[]},
{label:"Turn over to " + to.n,ops:[["traverse",{from:b.heroRec.n}]]}],
title:"Turn over to " + to.n + "?",
hint:"Your hero has two sides (the rules call this traverse). You keep your life, your cards and everything in play; only the hero's own text changes."}]});
fired.push("traverse");
}

return{game:n,msgs,ops,fired};
}






























function traverse(game,seat,db,from){
const b=((game.builds||[])[seat])||null;
const who=((game.sides||[])[seat]||{}).name||"seat " + seat;
const here=b&&b.heroRec;
if(!here)return{game,ok:false,msg:who + ": no hero card to traverse — the traverse fails."};
if(from&&from !==here.n)
return{game,ok:false,msg:who + ": " + from + " is no longer the active face — the traverse fails."};
const to=b._face||BD.facesOf(db,here)[0]||null;
if(!to)return{game,ok:false,msg:who + ": " + here.n + " has no other face — the traverse fails."};
const builds=(game.builds||[]).slice();
builds[seat]=Object.assign({},b,BD.heroAbilities(to,to.n),{_face:here});
return{game:Object.assign({},game,{builds}),ok:true,
msg:who + ": traverse — " + here.n + " turns over, now " + to.n + "."};
}

function thawFrost(game,seat){
const sides=(game.sides||[]).slice();
const sd=Object.assign({},sides[seat]);
const board=(sd.board||[]);
const thawed=board.filter(P.isFrostbite).length;
if(!thawed)return{game,thawed:0};
sd.board=board.filter(b=> !P.isFrostbite(b));
sides[seat]=sd;
return{game:Object.assign({},game,{sides}),thawed};
}





































































function rxPumpTotal(s){
const waiting=(s&&s.stack||[]).filter(x=> x.k==="rx")
.reduce((a,x)=> a +(x.pump||0),0);
const resolved=(s&&s.pend&&s.pend.rxPump)||0;
return waiting + resolved;
}

























function basePowOf(card,from,s){
if(!card)return null;



if(from==="aura"){
const sd=s&&(s.sides||[]).find(x=> x&&(x.board||[]).some(b=> b&&b.uid===card.uid));
const aa=sd?P.auraAttackOf(card,sd,{yourTurn:true}):null;
if(aa&&aa.power > 0)return aa.power;
const w=P.wardValue(card);if(w > 0)return w;}










const pf=card.name?P.fxParse(card).powFormula:null;
if(pf)return pf.base + powPer(s,pf.per);
return card.power||0;
}


function attackBase(s){
const p=s&&s.pend;
return(p&&p.card)?basePowOf(p.card,p.from,s):null;
}

function pendPumped(s){
const p=s&&s.pend;
if(!p||!p.card)return false;
return((p.total||0)+ rxPumpTotal(s))> attackBase(s);
}
























function defLimitWhy(c,base){
const lim=(c&&c.name)?P.fxParse(c).defLimit:null;
if(lim==null)return null;
if(base==null)return c.name + " can only defend an attack with " + lim
+ " or less base power, and there is no attack to measure";
return base > lim?c.name + " can only defend an attack with " + lim
+ " or less base power — this one's base is " + base:null;
}


















































function pumpTargetWhy(s,c,seat){
if(!c||P.isAttack(c)||P.isAR(c)||c._attackRx)return null;
const fx=P.fxParse(c);
if(!((fx.self||0)> 0))return null;
const pend=s&&s.pend;
if(!pend||!pend.card||pend.by==null)
return c.name + " targets an attack you control — none is on the chain";


if(pend.by !==seat)
return c.name + " targets an attack you control — " + pend.card.name + " isn't yours";
return rxNoTargetWhy(s,c);
}







function ctrPutCands(sd,spec){
const filt=promptFilter((spec||{}).filter);
return[
...(((sd||{}).board||[]).map(b=> b&&b.card).filter(Boolean)),
...(((sd||{}).gear||[]).filter(g=> g&&!g.destroyed))
].filter(Boolean).filter(filt);
}


























function playTargetWhy(s,c,seat){
if(!c||P.isAttack(c)||c._attackRx)return null;
const pw=pumpTargetWhy(s,c,seat);
if(pw)return pw;
if(typeof c.name !=="string")return null;
const sd=(s&&s.sides&&s.sides[seat])||{};
const foeSd=(s&&s.sides&&s.sides[seat===0?1:0])||{};
const fx=P.fxParse(c);

















for(const op of(fx.ops||[])){
const k=op[0],spec=op[1]||{};


if(k==="ctrPut"&&spec.target&&!ctrPutCands(sd,spec).length)
return c.name + ": you control nothing it can target";
if(k==="pickPrompt"&&spec.zone==="grave"&&(spec.min==null||spec.min >=1)
&&!PR.promptPickAskable(PR.promptPickPool(sd,spec),spec))
return c.name + ": nothing in your graveyard can be its target";



if(k==="foePick"&&spec.zone==="grave"
&&!((foeSd.grave||[]).filter(promptFilter(spec.filter))).length)
return c.name + ": nothing in " + sp(foeSd)+ " graveyard can be its target";



if(k==="untapAlly"&&!((sd.board||[]).filter(b=> b&&b.card&&G.isAlly(b))).length)
return c.name + ": you control no ally for it to target";



if(k==="atkMinus"&&op[2]&&op[2].target
&&!((s&&s.pend&&s.pend.card)||((s&&s.incoming)||0)> 0))
return c.name + ": no attack is on the chain for it to target";





}
if(fx.gaQ&&!((fx.self||0)> 0)&&!P.isAR(c)){
if(!(s&&s.pend&&s.pend.card))return c.name + ": no attack is on the chain for it to target";
const why=rxNoTargetWhy(s,c);
if(why)return why;
}
return null;
}

function rxNoTargetWhy(s,c,defenders){
if(!c)return null;
const fx=P.fxParse(c);
const tgt=s&&s.pend&&s.pend.card;
const qo={pumped:pendPumped(s),atk:true};









if(fx.defDebuff){
const dq=fx.defDebuff.q;
if(dq&&!(tgt&&P.qualMatches(dq,tgt,qo)))
return c.name + " targets a card defending " + P.qualLabel(dq)+ " — "
+(tgt?tgt.name:"this attack")+ " isn't one";
if(!(defenders||[]).filter(Boolean).length)
return c.name + ": nothing is defending — it has no card to target";
}
if(fx.modes&&fx.modes.length){
if(tgt&&fx.modes.some(md=> md.q&&P.qualMatches(md.q,tgt,qo)))return null;
return c.name + ": no mode of it can target " +(tgt?tgt.name:"this attack");
}
const q=fx.selfQ||fx.gaQ;
if(!q||(tgt&&P.qualMatches(q,tgt,qo)))return null;
return c.name + " targets " + P.qualLabel(q)+ " — " +(tgt?tgt.name:"this attack")+ " isn't one";
}












const CARD_SOAK=2;



const reachOf=(live,sd)=> live.avail !=null?live.avail
:((sd&&sd.res)||0)+((sd&&sd.hand)||[]).reduce((a,c)=> a +((c&&c.pitch)||0),0);
function soakPolicy(live,sd,opt){
if(!live||!live.options)return[];
const lethal=((sd&&sd.hp)||0)-(live.amount||0)<=0;
const within=reach=>{
const sel=[];
let spent=0,soaked=0;
live.options.forEach((o,i)=>{
if(soaked >=(live.amount||0))return;
if(o.kind==="spellvoid"){sel.push(i);soaked +=o.amount||0;return;}
if(!lethal&&(o.cost||0)>(live.amount||0)- soaked)return;
if(spent +(o.cost||0)> reach)return;
sel.push(i);spent +=o.cost||0;soaked +=o.amount||0;
});
return{sel,stops:Math.min(soaked,live.amount||0)};
};
const all=reachOf(live,sd);
if(lethal||!(opt&&opt.cardPrice))return within(all).sel;
let paid=(sd&&sd.res)||0,best=within(Math.min(all,paid)),at=0;
((sd&&sd.hand)||[]).map(c=>(c&&c.pitch)||0).filter(p=> p > 0).sort((a,b)=> b - a).forEach((p,k)=>{
const more=within(Math.min(all,paid +=p));
if(more.stops - best.stops >=CARD_SOAK *(k + 1 - at)){best=more;at=k + 1;}
});
return best.sel;
}



















function payPolicy(live,sd){
if(!live)return false;
const cost=live.cost||0;




















const _gone=live.destroyEffect&&live.destroyUid !=null
&&!((sd&&sd.gear)||[]).some(x=> x&&x.uid===live.destroyUid&&!x.destroyed);
const otherPrice=(live.destroyUid !=null&&!_gone)||!!live.tapHero
||!!live.spendCtr||(!!live.taps&&live.tapUid !=null);
if(cost <=0)return !otherPrice;
if(otherPrice)return false;
if(cost > reachOf(live,sd))return false;
const res=(sd&&sd.res)||0;
const hand=((sd&&sd.hand)||[]).length;

if(cost <=res)return true;



if(hand <=1)return false;
return true;
}

return{EAR,traverse,makeEffects,fileWall,temperHold,victimPick,placeStartItem,jabTargets,arsNoOpWhy,DEFENDS_CONDS,defendsCondMet,CTX_KEYS,ACT_IF_KINDS,controlsAuraOf,PLAY_IF_KINDS,playIfOk,chainAtkOf,had6ThisTurn,defBuffOf,defenderByUid,defPerCount,powPer,tieGrantOf,lifeAhead,lifeBehind,CONDONHIT_CONDS,condOnHitKnown,leavePayout,CONDONLEAVE_CONDS,condOnLeaveMet,defendValue,defSelfMet,armNextTurn,restampHalving,returnStolen,pendPumped,attackBase,basePowOf,defLimitWhy,rxNoTargetWhy,pumpTargetWhy,playTargetWhy,ctrPutCands,rxPumpTotal,thawFrost,thawFreeze,resolveInertia,tickSuspense,sweepArena,sweepGear,thisWayMet,heaveOffer,heave,beginEndPhase,closeChainGrants,settleIntellect,
activateIfOk,handAbilityOK,handAbilityWhy,soakPolicy,payPolicy};
});
