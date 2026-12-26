



























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./parser.js"),require("./game.js"));
else root.DawnPrompts=factory(root.DawnParser,root.DawnGame);
})(typeof self!=="undefined"?self:this,function(P,GM){

const{isAttack,printedKw,arcAmount}=P;



const PROMPT_ZONES=["hand","deck","grave","banish","soul","pitch","arsenal","board","gear"];


















const ZONE_WORDS={grave:"graveyard",banish:"banished zone"};
const promptZoneWord=z=> ZONE_WORDS[z]||String(z||"");




const promptDestWord=(to,pos)=>{
const p=pos||"the";
if(to==="deckTop")return "the top of " + p + " deck";
if(to==="deckBottom")return "the bottom of " + p + " deck";
if(to==="gear")return "play, equipped";
if(to==="board"||to==="arena")return p + " arena";
return p + " " + promptZoneWord(to);
};







function promptSideZone(s,zone){
if(!s)return[];
if(zone==="arsenal")return s.arsenal?[s.arsenal]:[];
if(zone==="board")return(s.board||[]).map(b=>b&&b.card).filter(Boolean);






if(zone==="hand")return P.handFree(s);
return s[zone]||[];
}
function promptZone(game,side,zone){
return promptSideZone(game.sides[side],zone);
}





function promptFilter(spec){
if(!spec)return()=> true;
return c=>{
if(!c)return false;













if(spec.notSelf&&spec.notUid==null)return false;








if(spec.costLtDrac)return false;
if(spec.notUid !=null&&c.uid===spec.notUid)return false;



if(spec.notUids&&spec.notUids.indexOf(c.uid)>=0)return false;







if(spec.onlyUid !=null&&c.uid !==spec.onlyUid)return false;
if(leanPh(c))return true;
if(spec.type==="attack"&&!isAttack(c))return false;
if(spec.type==="nonAttack"&&isAttack(c))return false;
if(spec.tt !=null&&!new RegExp(spec.tt,"i").test(c.tt||""))return false;














if(spec.ty !=null){
const want=Array.isArray(spec.ty)?spec.ty:[spec.ty];
const have=(c.ty||[]).map(t=> String(t).toLowerCase());
if(!want.every(w=> have.indexOf(String(w).toLowerCase())>=0))return false;
}
if(spec.pitch !=null&&(c.pitch||0)!==spec.pitch)return false;
if(spec.costLe !=null&&(c.cost||0)> spec.costLe)return false;
if(spec.costGe !=null&&(c.cost||0)< spec.costGe)return false;
if(spec.powerGe !=null&&(c.power||0)< spec.powerGe)return false;
if(spec.powerLe !=null&&(c.power||0)> spec.powerLe)return false;
if(spec.defGe !=null&&(c.def||0)< spec.defGe)return false;













if(spec.arcGe !=null||spec.arcLe !=null){
const amt=arcAmount(c);
if(spec.arcGe !=null&&amt < spec.arcGe)return false;
if(spec.arcLe !=null&&amt > spec.arcLe)return false;
}









if(spec.kw !=null&&!printedKw(c,spec.kw))return false;
if(spec.name !=null&&!new RegExp(spec.name,"i").test(c.name||""))return false;
return true;
};
}













const leanScope=P.leanScope,leanPh=P.leanPh;












































function promptPickPool(sd,spec){
const filters=spec.filters&&spec.filters.length?spec.filters:null;
const pass=filters?(c=> filters.some(f=> promptFilter(f)(c)))
:promptFilter(spec.filter);
return(spec.cards?spec.cards.filter(Boolean)
:promptSideZone(sd,spec.zone||"hand")).filter(pass);
}
function promptPickAskable(pool,spec){
if(!pool.length)return false;
const filters=spec.filters&&spec.filters.length?spec.filters:null;
return !filters||promptMatchSet(pool,filters);
}
















function promptMatchAssign(cards,filters){
if(!filters||!filters.length)return[];
const list=(cards||[]).filter(Boolean);
const ok=filters.map(f=>{
const t=promptFilter(f);
const out=[];
list.forEach((c,i)=>{if(t(c))out.push(i);});
return out;
});
const owner=new Array(list.length).fill(-1);
const assign=(fi,seen)=>{
for(const ci of ok[fi]){
if(seen[ci])continue;
seen[ci]=true;
if(owner[ci]< 0||assign(owner[ci],seen)){owner[ci]=fi;return true;}
}
return false;
};
for(let fi=0;fi < filters.length;fi++)
if(!assign(fi,new Array(list.length).fill(false)))return null;
const pick=new Array(filters.length).fill(-1);
owner.forEach((fi,ci)=>{if(fi >=0)pick[fi]=ci;});
return pick;
}




function promptMatchSet(cards,filters){return !!promptMatchAssign(cards,filters);}












function ownerReach(game,side,spec){
if(spec.avail !=null)return spec.avail;
if(game&&game.lean)return null;
const sd=(game.sides||[])[side]||{};
return(sd.res||0)+(sd.hand||[]).reduce((a,c)=> a +((c&&c.pitch)||0),0);
}









const STRUCT_FILTER={notUid:1,notUids:1,onlyUid:1};
function promptVeiled(sd,spec){
if(!spec||spec.tag !=="pick"||spec.cards||(spec.filters&&spec.filters.length))return false;
if(!spec.filter||!Object.keys(spec.filter).some(k=> !STRUCT_FILTER[k]&&spec.filter[k]!=null))return false;
const zone=spec.zone||"hand";
if(zone==="deck")return(sd.deck||[]).length > 0;
if(zone==="hand")return P.handVeiled(sd);
return false;
}

function buildPrompt(game,spec){
const side=spec.side !=null?spec.side:0;
const base={tag:spec.tag,side,src:spec.src||"",cards:[],sel:[],down:[]};
if(spec.tag==="opt"){
const n=spec.n||1;
const look=promptZone(game,side,"deck").slice(0,n);
if(!look.length)return null;










if(spec.keepTop&&look.length < 2)return null;







return{...base,cards:look,n,keepTop:!!spec.keepTop,order:look.map((_,i)=>i),ops:spec.ops||[],
title:spec.title||(spec.keepTop?("Reorder the top " + n):("Opt " + n)),
hint:spec.hint||(spec.keepTop
?("Top " + n + " cards of your deck. Tap a card to put it UNDER the rest. "
+ "◀ ▶ change the order you draw them in.")
:n===1?"Top card of your deck. Tap it to send it to the bottom."
:("Top " + n + " cards of your deck. Tap a card to send it to the bottom. "
+ "◀ ▶ change the order you draw them in."))};
}



if(spec.tag==="pick"&&spec.ward){
const w=spec.ward,list=P.wardAsk(game.sides[side],w.left,w.only);
if(!list)return null;
const alone=list.some(x=> x.ward >=w.left);
return{...base,zone:null,cards:list.map(x=>({...x.card,uid:x.uid})),min:1,max:1,to:null,optional:false,
filters:null,ops:[],by:spec.by !=null?spec.by:null,wayRider:spec.wayRider||null,
wards:list.map(x=>({ward:x.ward,where:x.where,ctr:x.ctr,same:x.same})),
ward:{...w,only:w.only||P.wardBearers(game.sides[side]).map(x=> x.uid)},
title:w.left + " damage is coming. " +(alone?"Which one stops it?":"Which one goes first?"),
hint:"The one you choose is destroyed."};
}
if(spec.tag==="pick"){
const zone=spec.zone||"hand";

















const filters=spec.filters&&spec.filters.length?spec.filters:null;
const pool=promptPickPool(game.sides[side]||{},spec);
const veiled=promptVeiled(game.sides[side]||{},spec);
if(!veiled){if(!promptPickAskable(pool,spec))return null;}















const max=filters?filters.length
:Math.min(spec.maxAll?pool.length:(spec.max !=null?spec.max:1),pool.length);
const min=filters?filters.length
:Math.max(0,Math.min(spec.min !=null?spec.min:max,max));
return{...base,zone:spec.cards?null:zone,cards:pool,min,max,
to:spec.to||null,optional:min===0,...(veiled?{veiled:true}:{}),







filters,







ops:spec.ops||[],





arsStamp:spec.arsStamp||null,



defUid:spec.defUid,




untapStamp:spec.untapStamp||null,



reveal:!!spec.reveal,





defStamp:spec.defStamp||null,




ctrStamp:spec.ctrStamp||null,






classRider:spec.classRider||null,


charge:!!spec.charge,





faceUp:!!spec.faceUp,







ctrSpend:spec.ctrSpend||null,
ctrHeld:spec.ctrHeld !=null?spec.ctrHeld:null,
playThisTurn:!!spec.playThisTurn,







banStamp:spec.banStamp||null,

awaken:!!spec.awaken,




freezeSide:spec.freezeSide !=null?spec.freezeSide:null,





jab:spec.jab||null,






...(spec.discard?{discard:spec.discard}:{}),









moveFoe:spec.moveFoe||null,










cost:spec.cost||0,




equipStamp:!!spec.equipStamp,














shuffleDraw:!!spec.shuffleDraw,











shuffleAfter:!!spec.shuffleAfter,



title:spec.title||(filters?("Choose " + filters.length + " cards")
:max===1?"Choose a card":"Choose up to " + max),
hint:spec.hint||("From your " + promptZoneWord(zone)+(spec.to?" to " + promptDestWord(spec.to,"your"):"")+ ".")};
}






























if(spec.tag==="alloc"){
const zone=spec.zone||null;
const pool=(spec.cards?spec.cards.filter(Boolean):promptZone(game,side,zone||"board"))
.filter(promptFilter(spec.filter));
if(!pool.length)return null;
const n=Math.max(1,spec.n !=null?spec.n:1);
return{...base,zone,cards:pool,min:0,max:n,





ctrStamp:spec.ctrStamp||null,
title:spec.title||("Distribute " + n + " counters"),
hint:spec.hint||("Tap a permanent to place one. Up to " + n
+ " — placing fewer is legal, and Take back undoes the last.")};
}
if(spec.tag==="modal"){
const options=(spec.options||[]).filter(Boolean);












if(options.length <(spec.optional?1:2))return null;






return{...base,options,choice:null,
optional:!!spec.optional,




costRider:spec.costRider||null,
title:spec.title||"Choose one",
hint:spec.hint||"Pick one. The other does not happen."};
}
if(spec.tag==="pay"){



















if(promptDestroyGone(game,spec))return null;
const cost=spec.cost||0;
const avail=ownerReach(game,side,spec);
return{...base,cost,avail,
ops:spec.ops||[],


about:spec.about||null,




exactPitch:!!spec.exactPitch,




elseOps:spec.elseOps||[],






taps:!!spec.taps,tapUid:spec.tapUid,






tapHero:!!spec.tapHero,





destroyUid:spec.destroyUid,


destroyEffect:!!spec.destroyEffect,








spendCtr:spec.spendCtr||null,











defUid:spec.defUid,





lateGa:!!spec.lateGa,
choice:null,
title:spec.title||("Pay " + cost + "?"),
hint:spec.hint||"You don't have to. Pay, and the effect printed on the card happens."};
}





















if(spec.tag==="soak"){
const amount=spec.amount||0;













const avail=ownerReach(game,side,spec);
if(amount <=0)return null;
const options=(spec.options||[]).filter(o=> o&&(o.kind==="spellvoid"||avail==null||(o.cost||0)<=avail));
if(!options.length)return null;
return{...base,amount,avail,options,sel:[],src:spec.src||"",



by:spec.by !=null?spec.by:null,


wayRider:spec.wayRider||null,
...(spec.stopped?{stopped:spec.stopped}:{}),
title:spec.title||(amount + " arcane incoming"),
hint:spec.hint||"Cards can't block arcane damage. Tap what you want to spend to prevent some of it, or take it all."};
}
if(spec.tag==="reveal"){
const cards=spec.cards||promptZone(game,side,spec.zone||"deck").slice(0,spec.n||1);
return{...base,cards,
title:spec.title||"Revealed",
hint:spec.hint||"Both players see this."};
}








if(spec.tag==="target"){
const cards=(spec.cards||[]).filter(Boolean);
if(cards.length < 2)return null;
return{...base,cards,choice:null,
title:spec.title||"What do you attack?",
hint:spec.hint||"Their hero, or an ally with its own life. An attack on an ally can't be blocked."};
}
return null;
}





function optOrder(prompt){
const n=(prompt&&prompt.cards||[]).length;
const o=prompt&&prompt.order;
const ok=Array.isArray(o)&&o.length===n
&&o.every(x=> Number.isInteger(x)&&x >=0&&x < n)
&&new Set(o).size===n;
return ok?o.slice():Array.from({length:n},(_,i)=> i);
}








function promptMove(prompt,i,dir){
if(!prompt||prompt.tag !=="opt")return prompt;


if(!promptIndexOK(i,prompt.cards))return prompt;
const d=dir===1||dir==="1"?1:dir===-1||dir==="-1"?-1:0;
if(!d)return prompt;
const k=+i;
const down=prompt.down||[];
const order=optOrder(prompt);
const kept=order.filter(x=> !down.includes(x));

const at=kept.indexOf(k),to=at + d;
if(at < 0||to < 0||to >=kept.length)return prompt;
const a=order.indexOf(kept[at]),b=order.indexOf(kept[to]);
order[a]=kept[to];order[b]=kept[at];
return{...prompt,order};
}


function promptToggleSel(prompt,i){
if(!prompt)return prompt;



if((prompt.tag==="opt"||prompt.tag==="pick")&&!(Number.isInteger(i)&&i >=0&&prompt.cards&&prompt.cards[i]))
return prompt;
if(prompt.tag==="opt"){
const down=prompt.down.includes(i)?prompt.down.filter(x=>x!==i):[...prompt.down,i];
return{...prompt,down};
}
if(prompt.tag==="pick"){
if(prompt.sel.includes(i))return{...prompt,sel:prompt.sel.filter(x=>x!==i)};
if(prompt.sel.length >=prompt.max)return prompt;
return{...prompt,sel:[...prompt.sel,i]};
}





if(prompt.tag==="alloc"){
if(prompt.sel.length >=prompt.max)return prompt;
if(!prompt.cards[i])return prompt;
return{...prompt,sel:[...prompt.sel,i]};
}







if(prompt.tag==="soak"){
if(prompt.sel.includes(i))return{...prompt,sel:prompt.sel.filter(x=>x!==i)};
const o=prompt.options[i];
if(!o)return prompt;
const spent=prompt.sel.reduce((a,k)=> a +((prompt.options[k]||{}).cost||0),0);
if(prompt.avail !=null&&spent +(o.cost||0)> prompt.avail)return prompt;
return{...prompt,sel:[...prompt.sel,i]};
}
return prompt;
}






























function promptChoose(prompt,choice){
if(!prompt)return prompt;
if(prompt.tag==="modal"){
if(choice==="decline")return prompt.optional?{...prompt,choice}:prompt;
return promptIndexOK(choice,prompt.options)?{...prompt,choice:+choice}:prompt;
}
if(prompt.tag==="pay")
return(choice==="pay"||choice==="decline")?{...prompt,choice}:prompt;
if(prompt.tag==="target")
return promptIndexOK(choice,prompt.cards)?{...prompt,choice:+choice}:prompt;
return prompt;
}






function promptIndexOK(choice,list){
const i=+choice;
return choice !==null&&choice !==""&&typeof choice !=="boolean"
&&Number.isInteger(i)&&i >=0&&i <((list||[]).length);
}














function promptTakeBack(prompt){
if(!prompt||prompt.tag !=="alloc"||!prompt.sel.length)return prompt;
return{...prompt,sel:prompt.sel.slice(0,-1)};
}
function promptDecline(prompt){
if(!prompt)return prompt;
if(prompt.tag==="pay")return promptChoose(prompt,"decline");
if(prompt.tag==="modal"&&prompt.optional)return promptChoose(prompt,"decline");
if(prompt.tag==="pick"&&prompt.optional)return{...prompt,sel:[]};



if(prompt.tag==="alloc")return{...prompt,sel:[]};
return prompt;
}






















function promptForcedSel(prompt){
const p=prompt;
if(!p||p.tag !=="pick"||p.veiled)return null;
if(!(p.min >=1)||!Array.isArray(p.cards)||p.cards.length !==1)return null;
return[0];
}




























function promptDestroyGone(game,spec){
if(!spec||spec.tag !=="pay"||spec.destroyUid==null)return false;


if(spec.destroyEffect)return false;
const sd=((game&&game.sides)||[])[spec.side !=null?spec.side:0]||{};
return !(sd.gear||[]).some(x=> x&&x.uid===spec.destroyUid&&!x.destroyed);
}




function promptLapseLine(game,spec){
if(!promptDestroyGone(game,spec))return null;
const nm=String(spec.src||"It").replace(/ — ability$/,"");
return nm + " is already gone — it can't be destroyed to pay, so its effect does not happen.";
}

function promptLapse(game,spec){

if(spec&&spec.tag==="pick"&&spec.ward){
if(buildPrompt(game,spec))return null;
return{tag:"pick",side:spec.side !=null?spec.side:0,src:spec.src||"",cards:[],sel:[],down:[],min:0,max:0,
by:spec.by !=null?spec.by:null,ward:spec.ward,wayRider:spec.wayRider||null};
}
if(!spec||spec.tag !=="soak"||!((spec.amount||0)> 0))return null;
if(buildPrompt(game,spec))return null;
const side=spec.side !=null?spec.side:0;
return{tag:"soak",side,src:spec.src||"",cards:[],sel:[],down:[],
amount:spec.amount,avail:0,options:[],
by:spec.by !=null?spec.by:null,
wayRider:spec.wayRider||null,...(spec.stopped?{stopped:spec.stopped}:{}),
title:spec.amount + " arcane incoming",hint:"Nothing left to spend — it lands in full."};
}








function promptDiscardDefault(prompt){
const n=(prompt&&prompt.cards||[]).length,want=(prompt&&prompt.min)||0;
const sel=[];
for(let i=Math.max(0,n - want);i < n;i++)sel.push(i);
return sel;
}













function discCostChoice(ab,sd,all){
const f=P.abDiscardCost(ab);




const ha=!f&&ab&&ab.tx?P.fxParse(ab).handAbility:null;
if(!f&&!(ha&&ha.cost==="card"))return null;
const pass=f?promptFilter(f)
:(c=> P.handFree(sd,ab).indexOf(c)>=0);
const seen=new Set(),uids=[];

for(const c of P.handFree(sd,ab)){
if(!c||!pass(c))continue;
const k=(c.name||"")+ "|" +(c.pitch||0);
if(seen.has(k))continue;
seen.add(k);uids.push(c.uid);
}

return all||uids.length >=2?uids:null;
}










function banCostChoice(card,sd){
const bc=card&&card.name?P.fxParse(card).banCost:null;
if(!bc)return null;
const pass=promptFilter(bc.filter);
const seen=new Set(),uids=[];
for(const c of((sd&&sd.grave)||[])){
if(!c||!pass(c))continue;
const k=(c.name||"")+ "|" +(c.pitch||0);
if(seen.has(k))continue;
seen.add(k);uids.push(c.uid);
}
return uids.length?uids:null;
}
function banCostPaid(card,sd,uid){
const bc=card&&card.name?P.fxParse(card).banCost:null;
if(!bc||uid==null)return null;
const c=((sd&&sd.grave)||[]).find(x=> x&&x.uid===uid);
return c&&promptFilter(bc.filter)(c)?c:null;
}


















function soulCostChoice(ab,sd,taken){
const had=taken||[];
const need=P.abSoulCost(ab)- had.length;
const pool=((sd&&sd.soul)||[]).filter(c=> c&&had.indexOf(c.uid)< 0);
if(need < 1||pool.length <=need)return null;
const seen=new Set(),uids=[];
for(const c of pool){
const k=(c.name||"")+ "|" +(c.pitch||0);
if(seen.has(k))continue;
seen.add(k);uids.push(c.uid);
}
return uids.length >=2?uids:null;
}


function promptReady(prompt){
if(!prompt)return false;









if(prompt.tag==="pick"){

if(prompt.veiled&&prompt.cards==null)return true;
if(prompt.filters)
return prompt.sel.length===prompt.filters.length
&&promptMatchSet(prompt.sel.map(i=>prompt.cards[i]),prompt.filters);
return prompt.sel.length >=prompt.min;
}
if(prompt.tag==="modal")return prompt.choice !=null;
if(prompt.tag==="pay")return prompt.choice !=null;

if(prompt.tag==="target")return prompt.choice !=null;
return true;
}

















function moveCards(game,side,from,to,cards){
if(to&&from===to)return game;








if(to==="arsenal"){
if(P.arsFree(game.sides[side])<=0||!cards.length)return game;
cards=cards.slice(0,1);
}
const sides=game.sides.slice();
const s={...sides[side]};
const ids=new Set(cards.map(c=>c.uid));
if(from==="arsenal")s.arsenal=null;
else if(from==="board")s.board=(s.board||[]).filter(b=>!(b&&b.card&&ids.has(b.card.uid)));
else s[from]=(s[from]||[]).filter(c=>!ids.has(c.uid));




if(to){
const _dest=to==="deckTop"||to==="deckBottom"?"deck":to;
cards=cards.filter(c=> !P.ceasesToExist(c,_dest));
}
if(to){





const _to=to==="deckTop"?P.deckTopTo(game):to;
if(_to==="arsenal")s.arsenal=cards[0]||s.arsenal;
else if(_to==="board")s.board=[...(s.board||[]),...cards.map(c=>({card:c,kind:"item",spent:false,uid:c.uid}))];


else if(_to==="arena")s.board=[...(s.board||[]),...cards.map(c=>({card:c,kind:(P.fxParse(c).perm||"permanent"),spent:false,uid:c.uid}))];
else if(_to==="deckBottom")s.deck=[...(s.deck||[]),...cards];
else if(_to==="deckTop")s.deck=[...cards,...(s.deck||[])];




else{s[_to]=[...cards,...(s[_to]||[])];
if(_to==="soul")s.hist=P.soulPutNote(s.hist,cards);}
}
sides[side]=s;
return{...game,sides};
}

























function payVerb(prompt,took){
if(prompt.destroyUid !=null){
















const paid=prompt.cost > 0;
return took?(paid?" paid " + prompt.cost + " and":"")+ " destroyed " + prompt.src
:(paid?" declined to pay " + prompt.cost + " and kept " + prompt.src + " rather than destroy it"




:" kept " + prompt.src + " rather than destroy it");
}
if(prompt.spendCtr)
return took?" took a " + prompt.spendCtr.kind + " counter off " + prompt.src
:" kept the " + prompt.spendCtr.kind + " counter on " + prompt.src;
if(prompt.tapHero)
return took?" tapped for " + prompt.src
:" declined to tap for " + prompt.src;
return took?" paid " + prompt.cost +(prompt.taps?" and tapped " + prompt.src:"")
:" declined to pay " + prompt.cost;
}





function applyPrompt(game,prompt){
const out={game,msgs:[],ops:[],pay:0};
if(!prompt)return out;
const side=prompt.side;

























const who=(game.sides&&game.sides[side]&&game.sides[side].name)
||(side===0?"You":"The opponent");
if(prompt.tag==="opt"){




const _ord=optOrder(prompt);
const keep=_ord.filter(i=>!prompt.down.includes(i)).map(i=>prompt.cards[i]);
const bottom=_ord.filter(i=>prompt.down.includes(i)).map(i=>prompt.cards[i]);
const sides=game.sides.slice();
const s={...sides[side]};











const _flip=P.deckTopTo(game)==="deckBottom";
const _rest=(s.deck||[]).slice(prompt.cards.length);


for(const arr of[keep,bottom])for(let j=0;j < arr.length;j++)arr[j]=GM.unmark(arr[j],"_kt");
s.deck=_flip?[..._rest,...keep,...bottom]
:prompt.keepTop
?[...keep,...bottom,..._rest]
:[...keep,..._rest,...bottom];
sides[side]=s;




const _nc=k=> k + " card" +(k===1?"":"s");
const _all=keep.length + bottom.length;
if(_flip)out.msgs.push((prompt.src?prompt.src + " — ":"")
+ "nothing may be put on top of a deck this turn, so " +(_all===1?"it goes":"all " + _all + " go")
+ " to the bottom.");
else out.msgs.push(prompt.keepTop
?((prompt.src?prompt.src + " — ":"")+ "the top " + _nc(prompt.cards.length)
+ " go" +(prompt.cards.length===1?"es":"")+ " back in a chosen order.")
:("Opt — " +
(keep.length?_nc(keep.length)+ " left on top":"nothing kept on top")+
(bottom.length?", " + _nc(bottom.length)+ " sent to the bottom":"")+ "."));
out.game={...game,sides};
out.ops=prompt.ops||[];
return out;
}

if(prompt.tag==="pick"&&prompt.ward){
const c=(prompt.cards||[])[(prompt.sel||[])[0]];
out.ops=[["warded",c?c.uid:null,prompt.ward,prompt.src||"",prompt.by,prompt.wayRider||null]];
return out;
}
if(prompt.tag==="pick"){



const _live=c=>{const z=["hand","deck","grave","banish","soul","pitch"].includes(prompt.zone)?(((game.sides||[])[side]||{})[prompt.zone]||[]):[];
return(c&&c.uid !=null&&z.find(x=> x&&String(x.uid)===String(c.uid)))||c;};
const picked=prompt.sel.map(i=>prompt.cards[i]).filter(Boolean).map(_live);




if(!picked.length){out.msgs.push(who + " chose nothing.");return out;}
if(prompt.to)out.game=moveCards(game,side,prompt.zone,prompt.to,picked);
if(prompt.to==="deckTop"&&P.deckTopTo(game)==="deckBottom")
out.msgs.push("Nothing may be put on top of a deck this turn — " + picked.map(c=>c.name).join(", ")
+(picked.length===1?" goes":" go")+ " to the bottom instead.");




out.picked=picked;








const _dest=prompt.to==="deckTop"?P.deckTopTo(game):prompt.to;











const _hidFrom=prompt.zone==="hand"||prompt.zone==="deck";
const _hidTo= /^deck/.test(String(_dest||""))||(_dest==="arsenal"&&!prompt.faceUp);
const _names=(_hidFrom&&_hidTo)
?(picked.length===1?"A card":picked.length + " cards")
:picked.map(c=>c.name).join(", ");



const _stampOnly=!prompt.to&&(!!prompt.banStamp||!!prompt.awaken);
if(!prompt.discard&&!_stampOnly)out.msgs.push(_names +
(prompt.to?(picked.length > 1?" go":" goes")+
(prompt.zone?" from the " + promptZoneWord(prompt.zone):"")+
" to " + promptDestWord(_dest)
:(prompt.zone?" revealed from the " + promptZoneWord(prompt.zone):" chosen"))+ ".");









if(prompt.to==="deckTop"&&picked.length > 1&&P.deckTopTo(game)==="deckTop")
out.msgs.push("On top of the deck: " + picked[0].name + " first, then "
+ picked.slice(1).map(c=>c.name).join(", ")+ ".");

out.ops=prompt.ops||[];
if(prompt.defUid !=null)out.defUid=prompt.defUid;




if(prompt.cost)out.pay=prompt.cost;
return out;
}


















if(prompt.tag==="alloc"){
const counts=new Map();
for(const i of prompt.sel)counts.set(i,(counts.get(i)||0)+ 1);
const placed=[...counts.entries()]
.map(([i,k])=>({card:prompt.cards[i],put:k}))
.filter(x=> x.card);
if(!placed.length){
out.msgs.push(who + " placed no counters.");
return out;
}
out.alloc=placed;
out.msgs.push(placed.map(x=> x.card.name + " +" + x.put).join(", ")
+ " — " + prompt.sel.length + " of " + prompt.max + " placed.");
return out;
}
if(prompt.tag==="modal"){



if(prompt.choice==="decline"){
out.msgs.push(who + " declined.");
return out;
}
const opt=prompt.options[prompt.choice];
out.msgs.push("Mode chosen: " +(opt&&opt.label?opt.label:String(opt))+ ".");
out.ops=(opt&&opt.ops)||[];
return out;
}
if(prompt.tag==="pay"){
if(prompt.choice !=="pay"){




out.msgs.push(who + payVerb(prompt,false)+ ".");



out.ops=prompt.elseOps||[];
return out;
}
out.pay=prompt.cost;
out.ops=prompt.ops||[];


if(prompt.taps&&prompt.tapUid !=null)out.tap=prompt.tapUid;
if(prompt.tapHero)out.tapHero=true;



if(prompt.destroyUid !=null)out.destroy=prompt.destroyUid;
if(prompt.spendCtr)out.spendCtr=prompt.spendCtr;


if(prompt.defUid !=null)out.defUid=prompt.defUid;








const unless=!(prompt.ops||[]).length&&(prompt.elseOps||[]).length > 0;
out.msgs.push(who + payVerb(prompt,true)+(unless?" — and avoids the penalty.":" — the effect happens."));
return out;
}















if(prompt.tag==="soak"){
const chosen=(prompt.sel||[]).map(i=> prompt.options[i]).filter(Boolean);
const prevented=chosen.reduce((a,o)=> a +(o.amount||0),0);
const cost=chosen.reduce((a,o)=> a +(o.cost||0),0);



const through=Math.max(0,(prompt.amount||0)- prevented);
out.pay=cost;
out.ops=[...chosen.filter(o=> o.kind==="spellvoid").map(o=>["destroyGear",o.uid]),
["arcTaken",through,prompt.src||"",prompt.by,prompt.stopped||0]];





out.msgs.push(chosen.length
?GM.svName(who,"soak")+ " " + Math.min(prevented,prompt.amount||0)+ " of " + prompt.amount +
" arcane with " + chosen.map(o=> o.name +(o.kind==="spellvoid"?" (destroyed)":"")).join(", ")+
(cost?" for " + cost + "{r}":"")+ "."
:GM.svName(who,"take")+ " all " + prompt.amount + " arcane rather than spend.");
return out;
}




if(prompt.tag==="target"){
const t=prompt.cards[prompt.choice];
if(!t)return out;
out.target=t._target||{kind:"hero",side:side,uid:null};
out.msgs.push(out.target.kind==="ally"
?"Attack declared at " + t.name + " — an ally cannot be defended (CR 7.3.2a)."
:"Attack declared at " +(t.name||"the hero")+ ".");
return out;
}
if(prompt.tag==="reveal"){
if(prompt.cards.length)out.msgs.push("Revealed: " + prompt.cards.map(c=>c.name).join(", ")+ ".");
return out;
}
return out;
}

return{PROMPT_ZONES,promptZoneWord,promptDestWord,promptZone,promptSideZone,promptFilter,leanScope,
promptMatchSet,promptMatchAssign,
promptPickPool,promptPickAskable,promptVeiled,buildPrompt,
promptToggleSel,promptChoose,promptDecline,promptTakeBack,promptMove,optOrder,promptReady,promptForcedSel,promptLapse,promptDestroyGone,promptLapseLine,
promptDiscardDefault,discCostChoice,soulCostChoice,banCostChoice,banCostPaid,
moveCards,applyPrompt};
});
