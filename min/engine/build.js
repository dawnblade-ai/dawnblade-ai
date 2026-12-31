


































(function(root,factory){
if(typeof module==="object"&&module.exports)
module.exports=factory(require("./parser.js"),require("./cards.js"),
require("./game.js"),require("./rng.js"));
else root.DawnBuild=factory(root.DawnParser,root.DawnCards,root.DawnGame,root.DawnRNG);
})(typeof self!=="undefined"?self:this,function(PR,CD,GM,RNG){

const{clean,isWeapon,weaponCost,isAttack,fxParse,hasKw,parseHeroPower,isCloaked,ARS_PUT}=PR;
const{resolveEntry,resolveHero,cdnImg}=CD;
const{slotOf,HANDS,handsUsed}=GM;




const ARMOR_Z=["head","chest","arms","legs"];
const HAND_Z=["1h","2h","off","qvr"];



const gearSlots=cards=>(cards||[]).map((c,i)=>({i,c,s:slotOf(c)}));




























function applyPick(list,sel,i){
const item=idx=> list.find(x=>x.i===idx);
if(sel.includes(i)){
let out=sel.filter(x=>x!==i);


if(item(i).s.z==="2h")out=out.filter(x=>item(x).s.z!=="qvr");
return out;
}
const s=item(i).s;
let out=sel.slice();
if(ARMOR_Z.includes(s.z)||s.z==="misc"){
if(ARMOR_Z.includes(s.z))out=out.filter(x=>item(x).s.z!==s.z);
const armorN=out.filter(x=>ARMOR_Z.includes(item(x).s.z)||item(x).s.z==="misc").length;
if(armorN>=4)return sel;
return[...out,i];
}
if(s.z==="qvr"){
out=out.filter(x=>item(x).s.z!=="qvr");
if(!out.some(x=>item(x).s.z==="2h"))return sel;
return[...out,i];
}
if(s.z==="2h"){
out=out.filter(x=>!["1h","off"].includes(item(x).s.z));
return[...out,i];
}
out=out.filter(x=>item(x).s.z!=="2h"&&item(x).s.z!=="qvr");
if(s.z==="off")out=out.filter(x=>item(x).s.z!=="off");
let hands=out.filter(x=>["1h","off"].includes(item(x).s.z));
hands.sort((a,b)=>(item(a).s.z==="off"?0:1)-(item(b).s.z==="off"?0:1));


while(handsUsed(hands.map(x=>item(x).c))+ s.h > HANDS){out=out.filter(x=>x!==hands[0]);hands=hands.slice(1);}
return[...out,i];
}























const onlyBarrier=c=> /^arcane barrier \d+$/i.test(String((c&&c.tx)||"").trim());
function defaultPicks(list,old){
let sel=[];
ARMOR_Z.forEach(z=>{
const best=list.filter(x=>x.s.z===z).sort((a,b)=>(b.c.def||0)-(a.c.def||0)||(old?0:onlyBarrier(a.c)-onlyBarrier(b.c)))[0];
if(best)sel=applyPick(list,sel,best.i);
});
const twoH=list.filter(x=>x.s.z==="2h").sort((a,b)=>(b.c.power||0)-(a.c.power||0))[0];
if(twoH){
sel=applyPick(list,sel,twoH.i);
const q=list.find(x=>x.s.z==="qvr");if(q)sel=applyPick(list,sel,q.i);
}else{
list.filter(x=>x.s.z==="1h").sort((a,b)=>(b.c.power||0)-(a.c.power||0)).slice(0,2).forEach(x=>{sel=applyPick(list,sel,x.i);});
const off=list.filter(x=>x.s.z==="off").sort((a,b)=>(b.c.def||0)-(a.c.def||0))[0];
if(off)sel=applyPick(list,sel,off.i);
}
return sel;
}




































function agentsOf(db,cls){
if(!db||db.status !=="ready"||!cls)return[];
const want=String(cls).toLowerCase();
const out=[];
for(const k of Object.keys(db.byName||{}))
for(const c of(db.byName[k]||[])){
const ty=(c.ty||[]).map(t=> String(t).toLowerCase());
if(ty.indexOf("demi-hero")< 0)continue;
if(ty.indexOf(want)< 0)continue;
if(out.some(x=> x.n===c.n))continue;
out.push(c);
}
return out.sort((a,b)=> String(a.n).localeCompare(String(b.n)));
}





























function heroAbilities(heroRec,displayName,code){
heroRec=heroRec||{};



const _htx=clean(heroRec.tx||"").toLowerCase();
const arsenalInstant= /play blue[^.]*non-attack[^.]*action cards from your arsenal as though/.test(_htx);
const iceFrostbite= /ice card during an opponent.{0,4}turn.{0,4}create a frostbite/.test(_htx);
const viseraiPassive= /whenever you play a runeblade card, if you.{0,15}played another.{0,8}non-attack.{0,8}action card this turn, create a runechant/.test(_htx);





const energyOnOpt= /whenever you opt, put energy counters on [a-z, ]+ equal to the number of cards looked at this way/.test(_htx);



const wateryGrave= /if a blue card has been put into your graveyard this turn, you may play cards with watery grave from your graveyard/.test(_htx);

const lyathBoo= /whenever the crowd boos you, create a might token/.test(_htx);





















const _htxRaw=clean(heroRec.tx||"");
const _earth=_htxRaw.match(
/the first time an attack action card you control deals damage to an opposing hero each turn, create an? ([A-Za-z][A-Za-z' -]*?) token/i);
const earthOnFirstHeroDmg=_earth?_earth[1].trim():"";
const _light=_htxRaw.match(
/the second time you play a non-attack action card each turn, create an? ([A-Za-z][A-Za-z' -]*?) token/i);
const lightningOnSecondNonAtk=_light?_light[1].trim():"";






const _offChain=_htx.match(/attack action cards you own get \+(\d+)\{p\} while they are in any zone other than the combat chain/);
const atkPowOffChain=_offChain?+_offChain[1]:0;




const mightOnFirst6Discard= /the first time you discard a card with 6 or more \{p\} during each of your action phases, create a might token/.test(_htx);























const weaponRefresh= /(?:when a weapon you control hits|the first time your weapon attack hits each turn), you may attack an additional time with that weapon this turn/.test(_htx);












const _boltyn=_htx.match(
/if you'?(?:ve| have) charged this turn, your attacks get \+(\d+)\{p\} while defended by an attack action card/);
const chargedDefBuff=_boltyn?+_boltyn[1]:0;















const _arakni=_htx.match(
/your attacks with stealth that are attacking a marked hero get \+(\d+)\{p\}/);
const stealthMarkedBuff=_arakni?+_arakni[1]:0;






















const _agent=_htx.match(
/at the beginning of your end phase, if an opponent is marked, you become a random agent of ([a-z]+)/);



const becomeAgent=_agent?_agent[1]:"";
const returnToBrood= /at the beginning of your end phase, return to the brood/.test(_htx);





















const _rb=_htx.match(/whenever you create 1 or more runechants, banish the top card of your deck/);
const runeBanish=_rb?1:0;
const _rt=_htx.match(/then if you(?:'ve| have) created (\d+) or more runechants this turn, traverse/);
const runeTraverse=_rb&&_rt?+_rt[1]:0;
const _fk=_htx.match(/the first attack action card with ([a-z][a-z ]*?) you play each turn gets go again/);
const firstAtkGaKw=_fk?_fk[1].trim():"";
const _et=_htxRaw.match(
/at the beginning of each end phase, if you(?:'ve| have) created or activated an? ([A-Za-z][A-Za-z' -]*?) this turn, you may traverse/i);
const endTraverse=_et?_et[1].trim():"";






const _sn=_htxRaw.match(
/whenever a card with ([A-Za-z][A-Za-z'-]*) in its name is put into your soul during an action phase, ([^.]+)/i);
const _snc=_sn?PR.classifyClause(_sn[2]):null;
const soulNamedTrig=_snc&&_snc.status==="run"?{named:_sn[1],ops:_snc.ops}:null;











const _tara=_htx.match(
/whenever a dagger you own hits a hero, they lose (\d+)\s*\{h\}/);
const daggerDrain=_tara?+_tara[1]:0;












const halveBase=
/the base \{p\} and \{d\} of cards you control are halved/.test(_htx);











const _fad=_htx.match(
/your first (.+?) attack each turn costs ((?:\{r\})+) less to activate/);
const auraDiscount=_fad
?{name:_fad[1].trim(),amt:(_fad[2].match(/\{r\}/g)||[]).length}
:null;
const _dr=_htx.match(
/this ability costs ((?:\{r\})+) less to activate for each draconic chain link you control/);
const _dracRed=_dr?(_dr[1].match(/\{r\}/g)||[]).length:0;
const heroPow=heroRec.tx?parseHeroPower(heroRec.tx):null;








const _hEffFull=heroAbilityLine(heroRec,heroPow);




















const _isAgent= /demi-hero/i.test(String((heroRec&&heroRec.tt)||""));
const _nm=_isAgent?String(displayName||heroRec.n||"Hero")
:String(displayName||heroRec.n||"Hero").split(",")[0];








const HZOOM={name:displayName||heroRec.n||"Hero",pitch:0,cost:null,
power:null,def:null,tt:heroRec.tt||"Hero",kw:[],tx:heroRec.tx||"",
img:code?cdnImg(code):null,
dbImg:heroRec.pr?heroRec.pr._first:null};
const HPOW=heroPow?Object.assign({name:_nm+" — hero power",pitch:0,cost:heroPow.cost,power:null,def:null,
tt:"Hero Ability",kw:heroPow.ga?["Go again"]:[],tx:_hEffFull,_instant:heroPow.kind==="instant",
_attackRx:heroPow.kind==="attackRx",img:null,dbImg:null,uid:"hpow"},
heroPow.soul?{_soulCost:heroPow.soul}:{},






heroPow.discardCost?{_discardCost:heroPow.discardCost.filter,
_discardSubject:heroPow.discardCost.subject}:{},
heroPow.selfBanish?{_selfBanish:true}:{},





heroPow.destroyBoard?{_destroyBoard:heroPow.destroyBoard}:{},
heroPow.flipUp?{_flipUp:true}:{},








heroPow.chi?{_chiCost:heroPow.chi}:{},





heroPow.x?{_xPips:heroPow.x}:{},






_dracRed?{_dracDiscount:_dracRed}:{}):null;
return{heroRec,heroPow,HPOW,HZOOM,
arsenalInstant,iceFrostbite,viseraiPassive,wateryGrave,lyathBoo,energyOnOpt,
earthOnFirstHeroDmg,lightningOnSecondNonAtk,
atkPowOffChain,mightOnFirst6Discard,weaponRefresh,chargedDefBuff,stealthMarkedBuff,
becomeAgent,returnToBrood,daggerDrain,halveBase,auraDiscount,
runeBanish,runeTraverse,firstAtkGaKw,endTraverse,soulNamedTrig};
}


























const isBackImg=url=> /_BACK\.[a-z0-9]+$/i.test(String(url||""));






const FLIP_SUBTYPE= /^(?:figment|invocation|construct)$/i;
function flipBackOf(db,name){
if(!db||db.status !=="ready"||!name)return null;
const all=[];
for(const k of Object.keys(db.byName||{}))for(const c of(db.byName[k]||[]))all.push(c);
const front=all.find(c=> c.n===name&&c.pr&&(c.ty||[]).some(t=> FLIP_SUBTYPE.test(String(t))));
if(!front)return null;
const codes=Object.keys(front.pr).filter(id=> id !=="_first"&&!isBackImg(front.pr[id]));
const backs=[];
for(const c of all){
if(c===front||!c.pr||backs.some(x=> x.n===c.n))continue;
if(codes.some(id=> Object.prototype.hasOwnProperty.call(c.pr,id)&&isBackImg(c.pr[id])))backs.push(c);
}
return backs.length===1?backs[0]:null;
}
function facesOf(db,heroRec){
if(!db||db.status !=="ready"||!heroRec||!heroRec.pr)return[];
const isHero=c=>(c.ty||[]).some(t=> /^hero$/i.test(String(t)));
if(!isHero(heroRec))return[];
const codes=Object.keys(heroRec.pr).filter(k=> k !=="_first");
const out=[];
for(const k of Object.keys(db.byName||{}))
for(const c of(db.byName[k]||[])){
if(c.n===heroRec.n||!isHero(c)||!c.pr)continue;
if(!codes.some(id=> Object.prototype.hasOwnProperty.call(c.pr,id)
&&isBackImg(c.pr[id])!==isBackImg(heroRec.pr[id])))continue;
if(out.some(x=> x.n===c.n))continue;
out.push(c);
}
return out.sort((a,b)=> String(a.n).localeCompare(String(b.n)));
}

































function heroAbilityLine(heroRec,heroPow){
const line=((heroRec&&heroRec.tx)||"").split(/\n+/).map(l=> clean(l))
.find(l=> /^(?:once per turn )?(?:action|instant|attack reaction|defense reaction)\s*[-—]/i.test(l))||"";
return line.replace(/^[^:]*:\s*/,"")||(heroPow?heroPow.eff:"");
}



































function halveCard(c,on){
if(!on||!c)return c;
const out={...c};
if(typeof c.power==="number"&&c.power > 0){
const h=Math.ceil(c.power / 2);
if(h !==c.power){out._printedPow=c.power;out.power=h;}
}
if(typeof c.def==="number"&&c.def > 0){
const h=Math.ceil(c.def / 2);
if(h !==c.def){out._printedDef=c.def;out.def=h;}
}
return out;
}












































const _abLineRe= /^(?:once per turn )?(?:attack reaction|action|instant)\s*[-\u2014]/i;
function allyAbilityLine(tx){
return String(tx||"").split(/\n+/).map(l=> clean(l))
.find(l=> _abLineRe.test(l)&&!/:\s*attack\b/i.test(l))||null;
}
function boardPow(b){
if(!b||!b.card||!b.card.tx)return null;
const _line=b.kind==="ally"?allyAbilityLine(b.card.tx):null;
if(b.kind==="ally"&&!_line)return null;
const pw=parseHeroPower(_line||b.card.tx,true);
if(!pw)return null;




return Object.assign({name:b.card.name + " — ability",pitch:0,cost:pw.cost,
power:null,def:null,tt:"Arena Ability",kw:pw.ga?["Go again"]:[],
tx:pw.eff,sd:pw.sd,








_instant:pw.kind==="instant",_attackRx:pw.kind==="attackRx",
img:b.card.img,dbImg:b.card.dbImg,_gearArt:true,uid:"bp" + b.uid},
_line?{_line,_oncePerTurn: /^once per turn\b/i.test(_line)}:{},
























pw.soul?{_soulCost:pw.soul}:{},
pw.discardCost?{_discardCost:pw.discardCost.filter,
_discardSubject:pw.discardCost.subject}:{},
pw.destroyBoard?{_destroyBoard:pw.destroyBoard}:{},








pw.chi?{_chiCost:pw.chi}:{},
pw.x?{_xPips:pw.x}:{});
}













function equipPiece(gr){















if(isCloaked(gr))gr._faceDown=true;
if(isWeapon(gr)&&gr.tx){const wc=weaponCost(gr.tx);
if(wc){if(gr.cost==null)gr.cost=wc.cost;gr.addRust=wc.addRust;gr.needSteam=wc.needSteam;}



















}








const _lines=(gr.tx||"").split(/\n+/).map(l=>clean(l));
const _isAb=l=> /^(?:once per turn )?(?:attack reaction|action|instant)\s*[-—]/i.test(l);
const _wLine=isWeapon(gr)&&gr.tx
?(_lines.find(l=> _isAb(l)&&!/:\s*attack\b/i.test(l))||null):null;







const _armed=isWeapon(gr)&&gr.tx&&ARS_PUT.test(gr.tx);
if((!isWeapon(gr)||_armed||_wLine)&&gr.tx){const pw=parseHeroPower(_wLine||gr.tx,true);
if(pw){gr.pow=pw;





const _abLine=_wLine||_lines.find(_isAb)||"";
const _effFull=_abLine.replace(/^[^:]*:\s*/,"")||pw.eff;
















gr.powCard=Object.assign({name:gr.name+" — ability",pitch:0,cost:pw.cost,power:null,def:null,
tt:"Equipment Ability",kw:pw.ga?["Go again"]:[],tx:_effFull,sd:pw.sd,_instant:pw.kind==="instant",_attackRx:pw.kind==="attackRx",img:gr.img,dbImg:gr.dbImg,_gearArt:true,uid:"gp"+gr.uid},
pw.soul?{_soulCost:pw.soul}:{},
pw.discardCost?{_discardCost:pw.discardCost.filter,
_discardSubject:pw.discardCost.subject}:{},
pw.selfBanish?{_selfBanish:true,_banishGear:gr.uid}:{},













pw.destroyBoard?{_destroyBoard:pw.destroyBoard}:{},





pw.flipUp?{_flipUp:true,_flipGear:gr.uid}:{},








pw.chi?{_chiCost:pw.chi}:{},
pw.x?{_xPips:pw.x}:{});}}



return gr;
}











function startOf(h,d,db,b){
const saSet=(h.code||"").slice(0,3)||null,tx=clean((resolveHero(db,d.hero)||{}).tx||"").toLowerCase();
const item= /start the game with a mechanologist item with cost 2 or less/.test(tx),sg=tx.match(/you may start the game with an? (.+?) in your graveyard/);
if(!item&&!sg)return null;
const all=d.deck.map((e,i)=> i).filter(i=>{const c=resolveEntry(db,d.deck[i],saSet)||{};
return item? /\bmechanologist\b/i.test(c.tt||"")&& /\bitem\b/i.test(c.tt||"")&&(c.cost||0)<=2:String(c.name||"").toLowerCase()===sg[1].trim();});
const cuts=(b&&b.cuts)||{},picks=all.filter(i=> d.deck[i].q >(cuts[i]||0)),want=b?b.start:undefined;
return{zone:item?"arena":"grave",all,picks,ei:want===-1||!picks.length?-1:picks.indexOf(want)>=0?want:picks[0]};
}









function buildSide(h,d,db,opts,rng,ctr){
const o=opts||{};
const heroRec=resolveHero(db,d.hero)||{};


const _ab=heroAbilities(heroRec,d.hero.name,d.hero.code);
const heroPow=_ab.heroPow,HPOW=_ab.HPOW;
const cuts=o.cuts||{};




const saSet=(h.code||"").slice(0,3)||null;
const _flat=d.deck.flatMap((e,ei)=>{
const q=Math.max(0,e.q -(cuts[ei]||0));
if(!q)return[];
const c=halveCard(resolveEntry(db,e,saSet),_ab.halveBase);
return Array.from({length:q},()=>({...c}));
});








let _si=null,_sgc=null;
const _st=startOf(h,d,db,o);
if(_st&&_st.ei >=0){
const at=d.deck.slice(0,_st.ei).reduce((n,e,i)=> n + Math.max(0,e.q -(cuts[i]||0)),0),c=_flat.splice(at,1)[0];
if(_st.zone==="arena")_si=c;else _sgc=c;
}
const _pd=RNG.shuffle(rng,_flat);
rng=_pd.rng;









const deck=_pd.arr.map(c=>({...c,uid:++ctr.n}));
if(_si)_si={..._si,uid:++ctr.n};
if(_sgc)_sgc={..._sgc,uid:++ctr.n};




const gearAll=d.gear.map((e,gi)=>Object.assign(
halveCard(resolveEntry(db,e,saSet),_ab.halveBase),{gi,uid:++ctr.n,used:false}));













const gear=o.gearIdx?gearAll.filter(x=>o.gearIdx.includes(x.gi)):gearAll;
gear.forEach(equipPiece);
const _atk=deck.filter(isAttack);
const _ga=deck.filter(c=>fxParse(c).ga).length;
const _arc=deck.filter(c=>fxParse(c).ops.concat(fxParse(c).onHit).some(o2=>o2[0]==="arcane")).length;
const _blue=deck.filter(c=>c.pitch===3).length;
const _perm=deck.filter(c=>fxParse(c).perm).length;
const _avg=_atk.length?_atk.reduce((a,c)=>a+(c.power||0),0)/_atk.length:0;



const _n=(n,one,many)=> n + " " +(n===1?one:many);
const read=String(d.hero.name||"Your hero").split(",")[0]+"'s read: "+_n(_atk.length,"attack","attacks")+" avg "+_avg.toFixed(1)+" power, "+_ga+" go-again, "+_blue+" blue fuel"
+(_arc?", "+_arc+" arcane":"")+(_perm?", "+_n(_perm,"permanent","permanents"):"")+". "+(function(){
const cnt=k=> deck.filter(c=>hasKw(c,k)).length;
const soulN=deck.filter(c=>/into your (?:hero'?s? )?soul/i.test(c.tx||"")).length;
const m=[["boost",cnt("boost")],["clash",cnt("clash")],["soul",soulN],["rune",deck.filter(c=>/runechant/i.test(c.tx||"")).length],["arcane",_arc],["ally",deck.filter(c=>fxParse(c).perm==="ally").length]].sort((a,b)=>b[1]-a[1])[0];
const T={boost:"Line: boost everything — each banish digs the deck and chains go again.",
clash:"Line: bank blues, clash with fat tops, cash wins into free tempo.",
soul:"Line: land hits to charge the soul, then spend it to break through.",
rune:"Line: stack runechants on non-attacks, pop them all on one clean swing.",
arcane:"Line: amp first, spell second — arcane ignores the iron.",
ally:"Line: crew up early — every ally is free damage each turn after."};
return(m&&m[1]>=4)?T[m[0]]:"Line: chain go again into your heaviest hit; block with threes.";
})()+(heroPow?" Hero power online — "+heroPow.label+".":"");
const hasBoost=deck.some(c=>hasKw(c,"boost"));
let startItem=null,startGrave=null;
if(_si)startItem={card:_si,kind:"item",spent:false,uid:_si.uid};


















if(_sgc)startGrave=Object.assign({},_sgc,{_gy:0});
return{b:Object.assign({deck,gear,hasBoost,read,startItem,startGrave,
hp:heroRec.hp!=null?heroRec.hp:20,int:heroRec.int!=null?heroRec.int:4},_ab),rng};
}




function buildSideDefault(h,d,db,rng,ctr){
return buildSide(h,d,db,defaultBoard(h,d,db),rng,ctr);
}






function defaultBoard(h,d,db,old){
const saSet=(h.code||"").slice(0,3)||null;
const slots=gearSlots(d.gear.map(e=> resolveEntry(db,e,saSet)));
return{gearIdx:defaultPicks(slots,old)};
}










const DECK_FLOOR=40;
function boardFor(h,d,db,b){
const saSet=(h.code||"").slice(0,3)||null;
const list=gearSlots(d.gear.map(e=> resolveEntry(db,e,saSet)));
if(!b||typeof b !=="object"||!Array.isArray(b.gearIdx))return{gearIdx:defaultPicks(list),cuts:{}};


const ids=b.gearIdx.map(Number).filter(i=> Number.isInteger(i)&&list.some(y=> y.i===i));
const isQ=i=> list.find(y=> y.i===i).s.z==="qvr";
let sel=[];
for(const i of ids.filter(i=> !isQ(i)).concat(ids.filter(isQ)))if(sel.indexOf(i)< 0)sel=applyPick(list,sel,i);
let size=d.deck.reduce((a,e)=> a + e.q,0);
const cuts={},raw=b.cuts&&typeof b.cuts==="object"?b.cuts:{};
Object.keys(raw).filter(k=> /^\d+$/.test(k)&&d.deck[+k]).sort((x,y)=> x - y).forEach(k=>{
const take=Math.min(d.deck[+k].q,Math.max(0,Math.floor(Number(raw[k])||0)),size - DECK_FLOOR);
if(take > 0){cuts[k]=take;size -=take;}
});

const st=b.start===undefined?null:startOf(h,d,db,{cuts,start:b.start});
return{gearIdx:sel,cuts,...(st&&st.ei===b.start&&st.all[0]!==b.start?{start:b.start}:{})};
}




function namedCuts(d,cut){
const out={};
(Array.isArray(cut)?cut:[]).forEach(x=>{
if(!Array.isArray(x))return;
const i=d.deck.findIndex(e=> e.name===x[0]&&(x[1]==null||!e.p||e.p===x[1]));
if(i >=0)out[i]=(out[i]||0)+ Math.max(0,Math.floor(Number(x[2])||0));
});
return out;
}



function namedGear(h,d,db,names){
const list=gearSlots(d.gear.map(e=> resolveEntry(db,e,(h.code||"").slice(0,3)||null)));
let sel=defaultPicks(list);
(Array.isArray(names)?names:[]).forEach(n=>{
const x=list.find(y=> y.c&&y.c.name===n&&sel.indexOf(y.i)< 0);
if(x)sel=applyPick(list,sel,x.i);
});
return sel;
}




























const buildSeed=(code,i)=> String(code==null?0:code)+ ":build:" + i;

























function buildVanilla(list,gearNames,db,rng,ctr,o){
o=o||{};
const gear=(gearNames||[]).map(nm=> Object.assign(
resolveEntry(db,{name:nm,p:0,code:null,q:1}),{uid:++ctr.n,used:false}));
const flat=(list||[]).reduce((acc,e)=>{
const[nm,p,q]=e;
for(let i=0;i <(q||1);i++)
acc.push(resolveEntry(db,{name:nm,p,code:null,q:1}));
return acc;
},[]).filter(c=> c.resolved);
const sh=RNG.shuffle(rng,flat);
const b={
deck:sh.arr.map(c=> Object.assign(c,{uid:++ctr.n})),gear,hasBoost:false,read:"",heroPow:null,HPOW:null,
HZOOM:null,heroRec:{},
hp:o.hp !=null?o.hp:42,
int:o.int !=null?o.int:4,
_dummy:true
};






for(const p of PASSIVES)
b[p]=PASSIVE_TYPE[p]==="number"?0
:PASSIVE_TYPE[p]==="string"?""
:PASSIVE_TYPE[p]==="object"?null:false;
return{b,rng:sh.rng};
}


















function withShuf(b,seed,stranger){
if(seed !=null&&seed !==false)b.shuf=RNG.make(RNG.seedFrom(String(seed)+ ":shuffle"));
else if(stranger)b.shuf={seed:0,s:0,n:0,hidden:true};
return b;
}



const lifeAt=(rules,i,printed)=>((rules&&rules.life)||printed)+(rules&&rules.head&&rules.headTo===i?rules.head:0);

function buildMatch(spec,o){
o=o||{};
const ctr={n:o.ctr0||0};
const builds=[0,1].map(i=>{
const key=spec.heroes[i];




const own=spec.seeds&&spec.seeds[i]!=null;
const stranger=!!(spec.seeds&&spec.seeds.some(x=> x !=null));
const rng=RNG.make(RNG.seedFrom(own?String(spec.seeds[i])+ ":deck":buildSeed(spec.seed,i)));
if(key==null){
const v=o.vanilla;
if(!v)throw new Error("buildMatch: seat " + i + " is the dummy and no vanilla pile was given");
return withShuf(buildVanilla(v.deck,v.gear,o.db,rng,ctr,v).b,own&&spec.seeds[i],!own&&stranger);
}
const h=o.heroes[key],d=o.decks[key];
if(!h)throw new Error("buildMatch: no hero entry for " + key);
if(!d)throw new Error("buildMatch: no deck for " + key);



const sent=spec.boards[i]||{};
const b=buildSide(h,d,o.db,spec.rules&&spec.rules.boards===false?defaultBoard(h,d,o.db):Array.isArray(sent.gearIdx)?boardFor(h,d,o.db,sent):sent,rng,ctr).b;
return withShuf(spec.rules?{...b,hp:lifeAt(spec.rules,i,b.hp)}:b,own&&spec.seeds[i],!own&&stranger);
});
return{builds,first:spec.first,seed:spec.seed,
heroKeys:spec.heroes.slice(),
names:spec.heroes.map(k=> k==null
?((o.vanilla&&o.vanilla.name)||"The Dummy")
:((o.heroes[k]&&o.heroes[k].n)||k)),
tokSeq:0,uidHigh:ctr.n};
}







const PASSIVES=["arsenalInstant","iceFrostbite","viseraiPassive","wateryGrave","lyathBoo",
"atkPowOffChain","mightOnFirst6Discard","weaponRefresh",
"earthOnFirstHeroDmg","lightningOnSecondNonAtk","energyOnOpt",
"chargedDefBuff","stealthMarkedBuff","becomeAgent","returnToBrood",
"daggerDrain","halveBase","auraDiscount",
"runeBanish","runeTraverse","firstAtkGaKw","endTraverse","soulNamedTrig",






"startItem","startGrave"];








const PASSIVE_TYPE={
arsenalInstant:"boolean",iceFrostbite:"boolean",viseraiPassive:"boolean",
wateryGrave:"boolean",lyathBoo:"boolean",mightOnFirst6Discard:"boolean",
energyOnOpt:"boolean",
weaponRefresh:"boolean",atkPowOffChain:"number",


chargedDefBuff:"number",stealthMarkedBuff:"number",




becomeAgent:"string",returnToBrood:"boolean",daggerDrain:"number",
halveBase:"boolean",



auraDiscount:"object",


runeBanish:"number",runeTraverse:"number",firstAtkGaKw:"string",endTraverse:"string",

soulNamedTrig:"object",






earthOnFirstHeroDmg:"string",lightningOnSecondNonAtk:"string",



startItem:"object",startGrave:"object"
};

return{ARMOR_Z,HAND_Z,gearSlots,applyPick,defaultPicks,equipPiece,boardPow,
buildSide,buildSideDefault,
halveCard,
buildSeed,buildMatch,lifeAt,buildVanilla,defaultBoard,boardFor,startOf,namedCuts,namedGear,DECK_FLOOR,heroAbilityLine,heroAbilities,facesOf,flipBackOf,isBackImg,
agentsOf,PASSIVES,PASSIVE_TYPE};
});
