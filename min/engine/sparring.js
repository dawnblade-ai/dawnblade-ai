




























































(function(root,factory){
if(typeof module==="object"&&module.exports)
module.exports=factory(require("./judge.js"),require("./priority.js"),require("./game.js"),require("./rng.js"),require("./view.js"));
else root.DawnSparring=factory(root.DawnJudge,root.DawnPriority,root.DawnGame,root.DawnRNG,root.DawnView);
})(typeof self!=="undefined"?self:this,function(J,P,GM,RNG,V){




const DEFAULTS={



ironAt:4,



handBlockers:2,
















takeUpTo:3,



maxPitch:2
};
const cfg=o=> Object.assign({},DEFAULTS,o||{});




const seatCfg=(g,seat,o)=>{
const c=cfg(o);
if(!(o&&o.maxPitch !=null)&&pitch3On(g,seat))c.maxPitch=3;
if(!(o&&o.takeUpTo !=null)&&take2On(g,seat))c.takeUpTo=2;
return c;
};



const num=(c,k)=>(c&&c[k]!=null)?c[k]:0;



const byUid=(a,b)=> String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0;

const legal=(g,a,seat)=> J.legal(g,a,seat)==null;


const kap=(g,seat,uid,from)=> J.keepsActionPoint(g,seat,uid,from)
||(condGaOn(g,seat)&&(from==="hand"||from==="arsenal")&&J.condGaNow(g,seat,uid,from));


const affordsBoth=(sd,abCost,t,o)=>{
const need=abCost + num(t,"cost")-(sd.res||0);
if(need <=0)return true;
const pool=(sd.hand||[]).filter(c=> c&&c.uid !==t.uid&&num(c,"pitch")> 0).map(c=> num(c,"pitch")).sort((a,b)=> b - a);
let got=0;for(let i=0;i < pool.length&&i < o.maxPitch;i++){got +=pool[i];if(got >=need)return true;}
return false;
};







let NOTE=null;
const tag=(k,a)=>{if(NOTE&&a)NOTE.tags.push([k,a]);return a;};





const SPXFIX=(typeof process !=="undefined"&&process.env&&process.env.SPXFIX)||"";
const fixOn=(g,seat)=>{
if(!SPXFIX)return true;
if(SPXFIX==="none")return false;
const sd=g&&g.sides&&g.sides[seat];
return !!(sd&&SPXFIX.split(",").indexOf(sd.heroKey)>=0);
};

































const subGate=k=>{
const v=(typeof process !=="undefined"&&process.env&&process.env[k])||"";
return(g,seat)=>{
if(!fixOn(g,seat))return false;
if(!v||v==="all")return true;
if(v==="none")return false;
const sd=g&&g.sides&&g.sides[seat];
return !!(sd&&v.split(",").indexOf(sd.heroKey)>=0);
};
};


const seatGate=(k,seats)=>{
const v=(typeof process !=="undefined"&&process.env&&process.env[k])||"";
return(g,seat)=>{
if(!fixOn(g,seat)||v==="none")return false;
if(v==="all")return true;
const sd=g&&g.sides&&g.sides[seat];
return !!(sd&&(v?v.split(","):seats).indexOf(sd.heroKey)>=0);
};
};









const PITCH3_SEATS=["dash","boltyn"];



const WALLLIVE_SEATS=["lyath"];






const LIVEKEEP_SEATS=["blaze"];





const KEEPPIECE_SEATS=["azalea"];




const LAGEAR_SEATS=["azalea"];





const KEEPAP_SEATS=[];





const KEEPRES_SEATS=[];




const KEEPSWING_SEATS=[];




const KEEPPLAY_SEATS=[];
const TAKE2_SEATS=["iyslander","bravo","enigma","kayo","dorinthea","blaze","viserai"];
const soakOn=subGate("SPXSOAK"),lookOn=subGate("SPXLOOK"),payOn=subGate("SPXPAY"),idleOn=subGate("SPXIDLE"),
fitOn=subGate("SPXRXFIT"),swingOn=subGate("SPXGRANTSWING"),grantPayOn=subGate("SPXGRANTPAY"),
wpnFirstOn=subGate("SPXWPNFIRST"),tgtOn=subGate("SPXLATGT"),boardOn=subGate("SPXLABOARD"),effPowOn=subGate("SPXEFFPOW"),
graveOn=subGate("SPXGRAVE"),booOn=subGate("SPXBOO"),energyOn=subGate("SPXENERGY"),putOn=subGate("SPXPUT"),
cycleOn=subGate("SPXCYCLE"),pieceOn=subGate("SPXPIECE"),glistenOn=subGate("SPXGLISTEN"),bootsOn=subGate("SPXBOOTS"),crownOn=subGate("SPXCROWN"),polarityOn=subGate("SPXPOLARITY"),rxPumpOn=subGate("SPXRXPUMP"),tokenPieceOn=subGate("SPXTOKENPIECE"),riderOn=subGate("SPXRIDER"),banFirstOn=subGate("SPXBANFIRST"),arsPowOn=subGate("SPXARSPOW"),oppArsOn=subGate("SPXOPPARS"),oppAmpOn=subGate("SPXOPPAMP"),oppIceOn=subGate("SPXOPPICE"),stirIdleOn=subGate("SPXSTIRIDLE"),cloakOn=subGate("SPXCLOAK"),flipOn=subGate("SPXFLIPCRUSH"),arsPayOn=subGate("SPXARSPAY"),condGaOn=subGate("SPXCONDGA"),booSelfOn=subGate("SPXBOOSELF"),blockCapOn=subGate("SPXBLOCKCAP"),lethalOn=subGate("SPXLETHAL"),saveOn=subGate("SPXSAVE"),rxPlanOn=subGate("SPXRXPLAN"),rxLiveOn=subGate("SPXRXLIVE"),reachOn=subGate("SPXREACH"),hitDmgOn=subGate("SPXHITDMG"),pumpReadOn=subGate("SPXPUMPREAD"),pumpShortOn=subGate("SPXPUMPSHORT"),daggerOn=subGate("SPXDAGGER"),allyPumpOn=subGate("SPXALLYPUMP"),starveOn=subGate("SPXSTARVE"),drLiveOn=subGate("SPXDRLIVE"),drCutOn=subGate("SPXDRCUT"),drRestOn=subGate("SPXDRREST"),pitch3On=seatGate("SPXPITCH3",PITCH3_SEATS),take2On=seatGate("SPXTAKE2",TAKE2_SEATS),wallLiveOn=seatGate("SPXWALLLIVE",WALLLIVE_SEATS),liveKeepOn=seatGate("SPXLIVEKEEP",LIVEKEEP_SEATS),keepPieceOn=seatGate("SPXKEEPPIECE",KEEPPIECE_SEATS),laGearOn=seatGate("SPXLAGEAR",LAGEAR_SEATS),keepApOn=seatGate("SPXKEEPAP",KEEPAP_SEATS),keepResOn=seatGate("SPXKEEPRES",KEEPRES_SEATS),keepSwingOn=seatGate("SPXKEEPSWING",KEEPSWING_SEATS),keepPlayOn=seatGate("SPXKEEPPLAY",KEEPPLAY_SEATS);



const TOKEN_DEF=1;





const traverseOn=(g,seat)=>{
const v=(typeof process !=="undefined"&&process.env&&process.env.SPXTRAV)||"";
const sd=g&&g.sides&&g.sides[seat];
return !!(v&&v !=="none"&&sd&&v.split(",").indexOf(sd.heroKey)>=0);
};


const idleOK=(g,seat,uid,from)=>{
if(!idleOn(g,seat)||!J.landsNothing(g,seat,uid,from))return true;
if(NOTE)NOTE.idle=true;
return false;
};








function pitchPick(sd,self,o,keep,need){
const sel=sd.paySel||[];


if(keep&&keep.length){
const rest=J.handFree(sd,self).filter(c=> sel.indexOf(c.uid)< 0&&num(c,"pitch")> 0&&keep.indexOf(c.uid)< 0);
const got=rest.map(c=> num(c,"pitch")).sort((a,b)=> b - a).slice(0,(o&&o.maxPitch)||2).reduce((a,b)=> a + b,0);
if(rest.length&&got >=(need==null?1:need))
return rest.sort((a,b)=> num(b,"pitch")- num(a,"pitch")||num(a,"power")- num(b,"power")||byUid(a,b))[0];
}



return J.handFree(sd,self)
.filter(c=> sel.indexOf(c.uid)< 0&&num(c,"pitch")> 0)
.sort((a,b)=> num(b,"pitch")- num(a,"pitch")||num(a,"power")- num(b,"power")||byUid(a,b))[0]||null;
}

const BOOST_SHARE=1/2;
function payAction(g,seat,p,o){
const sd=g.sides[seat];














if(p.kind==="boost"){const yes=J.boostShare(g,seat)>=BOOST_SHARE;return tag(yes?"boostYes":"boostNo",{t:"boost",yes});}
























if(p.kind==="fuse")
return tag("fuse",{t:"fuse",uid:[...(p.uids||[])].sort((a,b)=> byUid({uid:a},{uid:b}))[0]||null});







































if(p.kind==="charge"){








if((p.picked||[]).length){
const m=J.chargeMore(g,seat);
const more=m&&(g.sides[seat].hand||[]).filter(h=> m.lights.indexOf(h.uid)>=0)
.sort((a,b)=> num(a,"def")- num(b,"def")||num(a,"pitch")- num(b,"pitch")||byUid(a,b))[0];
return more?tag("chargeMore",{t:"charge",uid:more.uid}):tag("chargeDone",{t:"charge",uid:null});
}
const sd=g.sides[seat];
const wantC=J.chargePitchWanted(g);
const wantG=wantC==null?J.gateColourWanted(g,seat):null;
const want=wantC !=null?wantC:wantG;
const hit=h=> num(h,"pitch")===want&&!(wantG !=null&&J.playGate(g,seat,h.uid));
const c=(sd.hand||[]).filter(h=>(p.uids||[]).indexOf(h.uid)>=0)
.sort((a,b)=>(want !=null?((hit(a)?0:1)-(hit(b)?0:1)):0)
||num(a,"pitch")- num(b,"pitch")||byUid(a,b))[0];
return tag(!c?"chargeNone":want !=null&&hit(c)?(wantG !=null?"gateColour":"chargeColour"):"charge",
{t:"charge",uid:c?c.uid:null});
}































if(p.kind==="split"){
for(const half of[0,1])
if(legal(g,{t:"split",half},seat))return tag("split",{t:"split",half});


}





if(p.kind==="addPay")return{t:"addPay",yes:false};







if(p.kind==="xval")return tag("xvalMax",{t:"xval",x:p.max||0});





if(p.kind==="discost")return tag("discost",{t:"discost",uid:(p.uids||[])[0]});



if(p.kind==="soulcost")return tag("soulcost",{t:"soulcost",uid:J.soulCostAnswer(g)});



if(p.kind==="usurp")return tag("usurp",{t:"usurp",uid:J.usurpAnswer(g)});



if(p.kind==="boardcost")return tag("boardcost",{t:"boardcost",uid:J.boardCostAnswer(g)});





if(p.kind==="bancost"){
const uid=J.banCostAnswer(g);
return uid !=null?tag("bancost",{t:"bancost",uid}):tag("bancostNo",{t:"bancost",uid:null});
}



if(p.kind==="abtarget")return tag("abtarget",{t:"abtarget",uid:J.abTargetAnswer(g)});














const chi=J.chiNeed(g,seat);
if(chi.short > 0){
const u=chi.uids.find(x=>(sd.paySel||[]).indexOf(x)< 0);
if(u !=null)return tag("pitchChi",{t:"paySel",uid:u});
}
if(p.need - sd.res - J.paySum(sd)<=0&&chi.short <=0){




if(J.legal(g,{t:"payConfirm"},seat)!==null){
const sel=sd.paySel||[];
const back=sel.find(u=> p.need - sd.res - J.paySum({...sd,paySel:sel.filter(x=> x !==u)})<=0);
if(back !=null)return tag("payBack",{t:"paySel",uid:back});
}
return tag("payConfirm",{t:"payConfirm"});
}
const gate=J.gateReserve(g,seat,p.card);
const owe=p.need - sd.res - J.paySum(sd);





const gr=gate?null:J.grantReserve(g,seat,p.card);
const held=gr&&gr.filter(k=>(sd.paySel||[]).indexOf(k.uid)< 0&&jointly(sd,p.card,k,o,owe))
.sort((a,b)=> b.power - a.power||a.cost - b.cost||byUid(a,b))[0];
const keep=gate||(held?[held.uid]:null);





const pz=g._discCostUid !=null?{...sd,paySel:[...(sd.paySel||[]),g._discCostUid]}:sd;
const c=pitchPick(pz,p.card,o,keep,owe);

if(c&&keep){const plain=pitchPick(pz,p.card,o);if(plain&&plain.uid !==c.uid)return tag(gate?"gateKeep":"grantKeep",{t:"paySel",uid:c.uid});}




return c?tag("pitch",{t:"paySel",uid:c.uid}):tag("payCancel",{t:"payCancel"});
}







function wallOf(sd,g,seat){




const live=g&&wallLiveOn(g,seat);
const val=(u,base)=>{if(!live)return base;const v=J.defValueNow(g,seat,u);return v==null?base:v;};
return(sd.blockG||[]).reduce((t,u)=>{
const piece=(sd.gear||[]).find(x=> x&&x.uid===u);
return t +(piece?val(u,GM.gearDef(piece)):0);
},0)
+(sd.blockH||[]).reduce((t,u)=>{
const c=(sd.hand||[]).find(x=> x&&x.uid===u);
return t +(c?val(u,num(c,"def")):0);
},0);
}








const wallNow=(sd,g,seat)=> wallOf(sd,g,seat)+(sd.blockRx||[]).reduce((t,l)=> t +((l&&l.def)||0),0);












const LETHAL_REACH=1;












const REACH_ODDS=0.5;

const VIEWS=typeof WeakMap !=="undefined"?new WeakMap():null;
function seatView(g,seat){
if(g.viewSeat===seat)return g;
const m=VIEWS&&VIEWS.get(g),hit=m&&m[seat];
if(hit)return hit;
const v=V.view(g,seat);
if(VIEWS){const n=m||{};n[seat]=v;if(!m)VIEWS.set(g,n);}
return v;
}
function foeReach(g,seat){
const f=g.sides[1 - seat]||{};
const flat=((f.hand||[]).length||f.arsenal)?LETHAL_REACH:0;
if(!flat||!reachOn(g,seat))return flat;
const o=J.foePumpOdds(seatView(g,seat),seat,pumpReadOn(g,seat));
if(!o.pumps.length||1 - Math.pow(1 - o.share,o.held)< REACH_ODDS)return flat;
return Math.max(flat,o.pumps[Math.floor((o.pumps.length - 1) / 2)]);
}



const drCover=(g,seat,x)=>(drLiveOn(g,seat)?Math.max(x.def,x.defPlan||0):x.def)+(drCutOn(g,seat)?(x.cut||0):0);



function lastIron(g,seat){
const all=n=>((n.sides[seat].blockG||[]).concat(n.sides[seat].blockH||[])).reduce((t,u)=> t +(J.defValueNow(n,seat,u)||0),0),was=all(g);
return(g.sides[seat].gear||[]).filter(x=> x&&(g.sides[seat].blockG||[]).indexOf(x.uid)< 0&&legal(g,{t:"defend",uid:x.uid},seat))
.map(x=>{const o=J.reduce(g,{t:"defend",uid:x.uid},seat);return{x,add:o.error?0:all(o.state)- was};})
.filter(e=> e.add > 0).sort((a,b)=> b.add - a.add||byUid(a.x,b.x)).map(e=> e.x.uid)[0];
}
function nextBlocker(g,seat,o){
const sd=g.sides[seat];
const on=lethalOn(g,seat);

const live=on?J.linkNow(g):null;
const incoming=Math.max((g.pend&&g.pend.total)||0,live?live.power:0);
const wall=wallOf(sd,g,seat);



const rides=on&&hitDmgOn(g,seat)?J.hitDmgNow(g):0;
const land=x=> x > 0?x + rides:x;

const threat=on&&land(incoming - wall + foeReach(g,seat))>=sd.hp?foeReach(g,seat):0;



if(wall >=incoming + threat)return null;






if(incoming >=o.ironAt){
const piece=(sd.gear||[]).slice()
.filter(x=> x&&(sd.blockG||[]).indexOf(x.uid)< 0&&GM.gearDef(x)> 0)
.sort((a,b)=> GM.gearDef(b)- GM.gearDef(a)||byUid(a,b))
.find(x=> legal(g,{t:"defend",uid:x.uid},seat));
if(piece)return tag("blockGear",{t:"defend",uid:piece.uid});
}






const leak=incoming - wall;
const lethal=land(leak + threat)>=sd.hp;




















const spare=J.handFree(sd).length > o.maxPitch + 1;
if(!lethal&&leak <=o.takeUpTo&&!spare)return null;





if(!lethal&&(sd.blockH||[]).length >=o.handBlockers)return null;








const free=J.handFree(sd),keepsLive=starveOn(g,seat)
?new Map(free.map(c=>[c.uid,liveWithout(free,c.uid,o)?0:1])):null;




const liveFirst=!!keepsLive&&!lethal&&liveKeepOn(g,seat);
const card=free
.filter(c=> num(c,"def")> 0)
.sort((a,b)=>(liveFirst?keepsLive.get(a.uid)- keepsLive.get(b.uid):0)||num(b,"def")- num(a,"def")||(keepsLive?keepsLive.get(a.uid)- keepsLive.get(b.uid):0)||num(a,"power")- num(b,"power")||byUid(a,b))
.find(c=> legal(g,{t:"defend",uid:c.uid},seat));


if(card&&liveFirst&&keepsLive.get(card.uid)===1&&liveWithout(free,null,o)){
if(NOTE)NOTE.liveKeep=true;
return null;
}












if(card&&!lethal&&rxPlanOn(g,seat)&&num(card,"def")< leak
&&J.drCoverNow(g,seat).some(x=> drCover(g,seat,x)>=leak&&affordableWithin(sd,x.card,o))){
if(NOTE)NOTE.rxPlan=true;
return null;
}







if(card&&!lethal&&drRestOn(g,seat)){
const best=J.drCoverNow(g,seat).filter(x=> affordableWithin(sd,x.card,o)).reduce((m,x)=> Math.max(m,drCover(g,seat,x)),0);
const rest=leak - best;
if(best > 0&&rest > 0&&rest <=o.takeUpTo&&num(card,"def")< rest){
if(NOTE)NOTE.rxPlan=true;
return null;
}
}
if(card&&!lethal&&leak <=o.takeUpTo&&num(card,"def")< leak)return null;





if(!card&&land(leak)>=sd.hp&&land(J.linkNow(g).n||0)>=sd.hp&&(!IN_SEARCH||SAVING)&&saveOn(g,seat)){const piece=lastIron(g,seat);if(piece)return tag("blockGear",{t:"defend",uid:piece});}
return card?tag(lethal?(land(leak)>=sd.hp?"blockLethal":"blockReach"):leak <=o.takeUpTo?"blockSpare":leak <=DEFAULTS.takeUpTo?"blockTight":"blockHand",{t:"defend",uid:card.uid}):null;
}














function targetFor(g,seat,atkCard){
const foe=g.sides[1 - seat]||{};
const pw=num(atkCard,"power");
const kill=(foe.board||[])
.filter(b=> b&&GM.isAlly(b))
.filter(b=>{
const life=b.life !=null?b.life:num(b.card,"life");



return life > 0&&pw >=life&&num(b.card,"power")> 0;
})

.sort((a,b)=> num(b.card,"power")- num(a.card,"power")||byUid(a,b))[0];
return kill?kill.uid:"hero";
}









const spectraOn=subGate("SPXSPECTRA");
const spectraFoe=(g,seat)=> spectraOn(g,seat)?J.spectraOf(g,1 - seat).slice().sort((a,b)=> +a - +b||(String(a)< String(b)?-1:1)):[];
const SPOP=3;
const atSpectra=(g,seat,a)=> !!(a&&(a.t==="play"||a.t==="activate")&&a.target&&a.target !=="hero"&&J.spectraOf(g,1 - seat).indexOf(a.target)>=0);
function aimSpectra(g,seat,a){
if(!a||(a.t !=="play"&&a.t !=="activate")||(a.target&&a.target !=="hero"))return a;
const sp=spectraFoe(g,seat);
if(!sp.length)return a;
const sd=g.sides[seat],bd=a.t==="activate"&&!a.from?J.boardAttackOf(g,seat,a.uid):null;
const wp=a.t==="activate"&&!bd?(sd.gear||[]).find(x=> x&&x.uid===a.uid&&num(x,"power")> 0):null;
const c=a.t==="play"?cardIn(sd,a.uid):wp,from=a.t==="play"?a.from:bd?"board":"weapon";
if(!bd&&!(c&&num(c,"power")> 0))return a;
const e=bd?null:J.effPowerNow(g,seat,a.uid,from);
const pw=bd?bd.power:Math.max(num(c,"power"),(e&&e.power)||0);
if(!(pw > 0)||pw > SPOP||g.sides[1 - seat].hp <=pw||J.keepsActionPoint(g,seat,a.uid,from))return a;
const b=Object.assign({},a,{target:sp[0]});
return legal(g,b,seat)?tag("auraPop",b):a;
}




const wpnTgtOn=subGate("SPXWPNTGT");
const foeAllies=(g,seat)=>((g.sides[1 - seat]||{}).board||[]).filter(b=> b&&GM.isAlly(b));
function aimWeapon(g,seat,a){
if(!a||a.t !=="activate"||a.from||a.target||!wpnTgtOn(g,seat)||!foeAllies(g,seat).length)return a;
const w=(g.sides[seat].gear||[]).find(x=> x&&x.uid===a.uid&&num(x,"power")> 0),t=w?targetFor(g,seat,w):"hero";
if(t==="hero"||g.sides[1 - seat].hp <=num(w,"power"))return a;
const b=Object.assign({},a,{target:t});
return legal(g,b,seat)?tag("allyTake",b):a;
}






function reaction(g,seat){
const sd=g.sides[seat];
const from=[];
(sd.hand||[]).forEach(c=> from.push({c,from:"hand"}));
if(sd.arsenal)from.push({c:sd.arsenal,from:"arsenal"});





const defending=g.pend&&g.pend.by !=null&&g.pend.by !==seat;
let short=false;





if(!defending){
const u=J.arenaUseful(g,seat,{kinds:["pump"]});
if(u&&legal(g,{t:"activate",uid:u.uid},seat))return tag("arenaPump",{t:"activate",uid:u.uid});
}
const legalRx=from
.filter(x=> !defending||J.defendsNow(g,seat,x.c.uid,x.from))

.filter(x=> defending||!rxPumpOn(g,seat)||J.pumpsNow(g,seat,x.c.uid,x.from))

.filter(x=> idleOK(g,seat,x.c.uid,x.from))
.filter(x=> legal(g,{t:"play",uid:x.c.uid,from:x.from},seat))




.filter(x=> defending||!pumpShortOn(g,seat)||!(J.pumpShortNow(g,seat,x.c.uid,x.from)&&(short=true)))
.sort((a,b)=> num(a.c,"cost")- num(b.c,"cost")||byUid(a.c,b.c));
const pick=legalRx[0];


























const incoming=Math.max((g.pend&&g.pend.total)||0,
defending&&rxLiveOn(g,seat)?((J.linkNow(g)||{}).power||0):0);
if(pick&&defending&&wallNow(sd,g,seat)>=incoming)
return tag("rxHold",{t:"pass"});












const booLeak=defending&&booOn(g,seat)?incoming - wallNow(sd,g,seat):0;
const booGain=booLeak > 0?J.defActGainNow(g,seat,"hpow"):0;
const boo=booGain > 0&&legal(g,{t:"activate",from:"hero",uid:"hpow"},seat)?{t:"activate",from:"hero",uid:"hpow"}:null;
if(boo&&(!pick||booGain >=booLeak))return tag("rxBoo",boo);
if(pick&&defending&&fitOn(g,seat)){
const leak=incoming - wallNow(sd,g,seat);
const cov=drCutOn(g,seat)?new Map(J.drCoverNow(g,seat).map(x=>[x.uid,drCover(g,seat,x)])):null;
const covOf=x=> cov&&cov.has(x.c.uid)?cov.get(x.c.uid):num(x.c,"def");
const fit=legalRx.filter(x=> covOf(x)>=leak)
.sort((a,b)=> num(a.c,"cost")- num(b.c,"cost")||covOf(a)- covOf(b)||byUid(a.c,b.c))[0];
if(fit&&fit !==pick)return tag("rxFit",{t:"play",uid:fit.c.uid,from:fit.from});
}
if(pick)return tag(defending?"rxDefend":"rxAttack",{t:"play",uid:pick.c.uid,from:pick.from});






































const rxAb=w=> w==="attack-reaction"||w==="defense-reaction";
let gaHeld=false;
const ab=(sd.gear||[]).slice().sort(byUid).map(x=> x.uid)
.concat(["hpow"])
.filter(uid=> rxAb(J.abWindowOf(g,seat,uid)))




.filter(uid=>{if(uid==="hpow"||!idleOn(g,seat)||!J.gaAbilityRedundant(g,seat,uid))return true;
gaHeld=true;return false;})
.map(uid=> uid==="hpow"?{t:"activate",from:"hero",uid}:{t:"activate",uid})
.find(a=> legal(g,a,seat));
if(ab)return tag("rxAbility",ab);




if(gaHeld&&!legal(g,{t:"endTurn"},seat))return tag("rxGaHeld",{t:"pass"});

if(short&&!legal(g,{t:"endTurn"},seat))return tag("rxShort",{t:"pass"});
return null;
}












const ARENA_KEY={pump:"arenaPump",draw:"arenaDraw",res:"arenaRes",ap:"arenaAP"};





const gravePlays=(g,seat)=> !graveOn(g,seat)?[]:(g.sides[seat].grave||[]).filter(c=> c&&c.uid !=null
&&legal(g,{t:"play",uid:c.uid,from:"grave"},seat)).slice().sort(byUid);
const banishPlays=(g,seat)=>(g.sides[seat].banish||[]).filter(c=> c&&c.uid !=null
&&legal(g,{t:"play",uid:c.uid,from:"banish"},seat)).slice().sort(byUid);




const weaponSwings=sd=>(sd.gear||[]).filter(x=> x&&x.power !=null).slice().sort(byUid)
.map(x=>({t:"activate",uid:x.uid}));
function offence(g,seat,o){





const m=J.markFirst(g,seat);
if(m)return tag("markFirst",{t:"activate",from:"hand",uid:m.uid});








if(flipOn(g,seat)&&legal(g,{t:"activate",from:"hero",uid:"hpow"},seat)){
const ft=J.arsTurnPays(g,seat,"hpow"),sd=g.sides[seat];
if(ft&&ft.pays&&sd.arsenal&&num(sd.arsenal,"power")> 0&&legal(g,{t:"play",uid:ft.uid,from:"arsenal"},seat)
&&affordsBoth(sd,ft.cost,sd.arsenal,o))
return tag("flipFirst",{t:"activate",from:"hero",uid:"hpow"});
}
const a=offenceBase(g,seat,o);





if(allyPumpOn(g,seat)){
const ap=J.allyPumpFirst(g,seat,a,o);
if(ap&&legal(g,{t:"activate",uid:ap.uid},seat))return tag("allyPump",{t:"activate",uid:ap.uid});
}





if(crownOn(g,seat)){
const cp=(g.sides[seat].gear||[]).slice().sort(byUid).find(x=> x&&J.discardDrawPiece(g,seat,x.uid));
if(cp)return tag("discardDraw",{t:"activate",uid:cp.uid});
}






if(tokenPieceOn(g,seat)){
const tp=(g.sides[seat].gear||[]).slice().sort(byUid).find(x=> x&&J.tokenPiece(g,seat,x.uid,TOKEN_DEF));
if(tp)return tag("tokenPiece",{t:"activate",uid:tp.uid});
}
const bt=bootsLine(g,seat,a,o);
if(bt)return bt;
const wp=weaponPumpFirst(g,seat,o);
if(wp)return tag("weaponPump",wp);
const pr=pieceRes(g,seat,a);
if(pr)return tag("pieceRes",{t:"activate",uid:pr});



const spoken=!!a&&a.t==="activate"&&J.abPieceResGain(g,seat,a.uid)> 0;
const u=J.arenaUseful(g,seat,{maxPitch:o.maxPitch,next:a,kinds:spoken?["res","ap"]:["draw","res","ap"]});
const x=u&&{t:"activate",uid:u.uid};
return x&&legal(g,x,seat)?tag(ARENA_KEY[u.kind],x):a;
}



















function nonAtkHeld(g,seat){
const sd=g.sides[seat];
return J.nonAtkHeld(g,seat).map(x=>({c:cardIn(sd,x.uid),from:x.from}))
.filter(x=> x.c&&idleOK(g,seat,x.c.uid,x.from))
.sort((x,y)=> num(x.c,"cost")- num(y.c,"cost")||byUid(x.c,y.c));
}
function bootsLine(g,seat,a,o){
if(!bootsOn(g,seat))return null;
const sd=g.sides[seat];
const held=nonAtkHeld(g,seat);
if(!held.length)return null;

const keep=held.find(x=> kap(g,seat,x.c.uid,x.from)&&affordableWithin(sd,x.c,o));
if(keep&&((sd.gaNextQ||[]).length))return tag("gaNextTaker",{t:"play",uid:keep.c.uid,from:keep.from});

if(!a||!(a.t==="play"||a.t==="activate")||a.from==="hero")return null;
let atkCard=null;
if(a.t==="play"){
const zs=a.from==="arsenal"?(sd.arsenal?[sd.arsenal]:[]):(sd[a.from]||[]);
atkCard=zs.find(c=> c&&c.uid===a.uid)||null;
if(!atkCard||num(atkCard,"power")<=0)return null;
}else{
const w=(sd.gear||[]).find(x=> x&&x.uid===a.uid);
const b=(sd.board||[]).find(x=> x&&x.uid===a.uid);
if(w){if(w.power==null)return null;atkCard=w;}
else if(b&&J.boardAttackOf(g,seat,a.uid))atkCard={uid:b.uid,cost:0};
else return null;
}
const piece=(sd.gear||[]).slice().sort(byUid).find(x=> x&&J.gaNextPiece(g,seat,x.uid)
&&legal(g,{t:"activate",uid:x.uid},seat));
if(!piece)return null;
const pcost=num(piece.powCard,"cost");
const t=held.find(x=> !kap(g,seat,x.c.uid,x.from)&&x.c.uid !==atkCard.uid);
if(!t)return null;
const need=pcost + num(t.c,"cost")+ num(atkCard,"cost")-(sd.res||0);
const pool=(sd.hand||[]).filter(c=> c&&c.uid !==t.c.uid&&c.uid !==atkCard.uid&&num(c,"pitch")> 0)
.map(c=> num(c,"pitch")).sort((x,y)=> y - x);
let got=0;
for(let i=0;i < pool.length&&i < o.maxPitch + 1&&got < need;i++)got +=pool[i];
return got >=need?tag("gaNextPiece",{t:"activate",uid:piece.uid}):null;
}







function weaponPumpFirst(g,seat,o){
if(!glistenOn(g,seat))return null;
const sd=g.sides[seat];
const from=(sd.hand||[]).filter(Boolean).map(c=>({c,from:"hand"}))
.concat(sd.arsenal?[{c:sd.arsenal,from:"arsenal"}]:[]);
for(const x of from.slice().sort((p,q)=> byUid(p.c,q.c))){
const v=J.weaponPumpOf(g,seat,x.c.uid,x.from);
if(!v)continue;
const w=(sd.gear||[]).find(y=> y&&y.uid===v.weapon);
if(!w||num(w,"cost")> 0)continue;
if(!affordableWithin(sd,x.c,o))continue;
const act={t:"play",uid:x.c.uid,from:x.from};
if(legal(g,act,seat))return act;
}
return null;
}
function pieceRes(g,seat,a){
if(!a||!pieceOn(g,seat))return null;
const sd=g.sides[seat];
let card=null;
if(a.t==="play"){
const zs=a.from==="arsenal"?(sd.arsenal?[sd.arsenal]:[]):(sd[a.from]||[]);
card=zs.find(c=> c&&c.uid===a.uid)||null;
}else if(a.t==="activate"&&a.from==null){
const w=(sd.gear||[]).find(x=> x&&x.uid===a.uid);
card=w&&w.power !=null?w:null;
}
if(!card)return null;
const need=num(card,"cost")-(sd.res||0);
if(need <=0)return null;
const p=(sd.gear||[]).slice().sort(byUid)
.filter(x=> x&&x.uid !==card.uid&&x.power==null&&num(x,"def")<=0)
.find(x=> J.abPieceResGain(g,seat,x.uid)>=need&&legal(g,{t:"activate",uid:x.uid},seat));
return p?p.uid:null;
}
function offenceBase(g,seat,o){
const sd=g.sides[seat];








const grantOK=x=>{
const gp=grantPayOn(g,seat);
const t=J.grantTakers(g,seat,x.uid,x.from,gp?{idlePick:true}:null);
if(!t)return true;

const viaPick=gp&&!J.grantTakers(g,seat,x.uid,x.from);




const ok=t.some(k=> jointly(sd,x.c,k,o,null));
if(!ok&&viaPick&&NOTE)NOTE.grantHold=true;
return ok;
};
const from=[];
(sd.hand||[]).forEach(c=> from.push({c,from:"hand"}));
if(sd.arsenal)from.push({c:sd.arsenal,from:"arsenal"});






banishPlays(g,seat).forEach(c=> from.push({c,from:"banish"}));
gravePlays(g,seat).forEach(c=> from.push({c,from:"grave"}));



















































const allies=(sd.board||[])
.map(b=> b&&({b,at:J.boardAttackOf(g,seat,b.uid)}))
.filter(x=> x&&x.at)
.map(x=>({c:Object.assign({},x.b.card,{power:x.at.power,cost:x.at.cost}),
uid:x.b.uid,ally:true}));








const haveAtk=from.some(x=> x.c&&num(x.c,"power")> 0)||allies.length > 0;

let waiting=false;





const viaWeapon=!haveAtk&&wpnFirstOn(g,seat)&&weaponSwings(sd).some(a=> legal(g,a,seat));
if(haveAtk||viaWeapon){
const cands=from
.map(x=>({c:x.c,uid:x.c&&x.c.uid,from:x.from}))
.filter(x=> x.c&&num(x.c,"power")<=0&&kap(g,seat,x.uid,x.from))
.filter(x=>{if(!viaWeapon)return true;
const t=J.grantTakers(g,seat,x.uid,x.from,grantPayOn(g,seat)?{idlePick:true}:null);
return !!t&&t.some(k=> k.from==="weapon");});
const first=cands
.filter(x=> grantOK(x))
.filter(x=> idleOK(g,seat,x.uid,x.from))
.filter(x=> affordableWithin(sd,x.c,o))
.sort((a,b)=> num(a.c,"cost")- num(b.c,"cost")
||num(a.c,"pitch")- num(b.c,"pitch")||byUid(a,b))
.find(x=> legal(g,{t:"play",uid:x.uid,from:x.from},seat));
if(first)return tag(viaWeapon?"grantBeforeSwing":"keepsAP",{t:"play",uid:first.uid,from:first.from});
waiting=cands.some(x=> !grantOK(x)&&affordableWithin(sd,x.c,o)
&&legal(g,{t:"play",uid:x.uid,from:x.from},seat));
}



















const cv=x=> !x.ally?J.chargeView(g,seat,x.uid,x.from):null;
const rankC=x=>{
if(x.kap)return 0;
if(x.granted)return 3;
if(x.weapon)return 2;
const v=x.cv;
if(!v)return 3;
if(v.charged)return v.gaIf?0:3;
return v.offers&&chargeRoom(sd,x.c,o)?(v.gaIf||x.gr?1:2):3;
};
const pumped=(sd.gear||[]).slice().sort(byUid)
.map(w=>({w,v:J.chargeView(g,seat,w.uid,"weapon")}))
.filter(x=> x.v&&x.v.charged&&x.v.power > x.v.base)
.map(x=>({c:Object.assign({},x.w,{power:x.v.power}),uid:x.w.uid,weapon:true,kap:0}));



if(glistenOn(g,seat)){
const ctrPow=uid=>(((sd.counters||{})[uid]||{}).pow||0);
pumped.forEach(x=>{x.c=Object.assign({},x.c,{power:num(x.c,"power")+ ctrPow(x.uid)});});
(sd.gear||[]).slice().sort(byUid)
.filter(w=> w&&w.power !=null&&ctrPow(w.uid)> 0&&!pumped.some(p=> p.uid===w.uid)
&&!(sd.weaponUsed||{})[w.uid])
.forEach(w=> pumped.push({c:Object.assign({},w,{power:num(w,"power")+ ctrPow(w.uid)}),uid:w.uid,weapon:true,kap:0}));
}




const granted=swingOn(g,seat)?J.grantedSwings(g,seat)
.filter(x=> !pumped.some(p=> p.uid===x.uid))
.map(x=>{const w=(sd.gear||[]).find(z=> z&&z.uid===x.uid);
return w&&affordableWithin(sd,w,o)?{c:Object.assign({},w,{power:x.power}),uid:x.uid,weapon:true,granted:true,kap:0}:null;})
.filter(Boolean):[];







const gaSwings=daggerOn(g,seat)?weaponSwings(sd)
.filter(w=> !pumped.some(p=> p.uid===w.uid)&&!granted.some(p=> p.uid===w.uid))
.filter(w=> kap(g,seat,w.uid,"weapon")&&affordableWithin(sd,w,o))
.map(w=>({c:w,uid:w.uid,weapon:true,gaSwing:true,kap:1})):[];
const pick0=from
.map(x=>({c:x.c,uid:x.c&&x.c.uid,from:x.from}))
.concat(allies)
.filter(x=> x.c&&num(x.c,"power")> 0)
.filter(x=> x.ally||affordableWithin(sd,x.c,o))
.map(x=> Object.assign(x,{kap:kap(g,seat,x.uid,x.ally?"board":x.from)?1:0}))


.map(x=> Object.assign(x,{rl:!x.ally&&!x.kap&&riderOn(g,seat)&&J.riderLead(g,seat,x.uid,x.from)?1:0}))
.map(x=> Object.assign(x,{kap:x.kap||x.rl}))
.map(x=> Object.assign(x,{cv:cv(x)}))
.map(x=> Object.assign(x,{gr:!x.ally&&J.gateRaises(g,seat,x.uid,x.from)}))
.concat(pumped).concat(granted).concat(gaSwings);





const effOf=x=> x.ep !=null?x.ep:num(x.c,"power");




const zr=x=>(x.from==="banish"&&banFirstOn(g,seat))?0:1;
const order=useEp=> pick0.slice()
.sort((a,b)=>(rankC(a)- rankC(b))||(b.kap - a.kap)
||(useEp?effOf(b)- effOf(a):num(b.c,"power")- num(a.c,"power"))
||num(a.c,"cost")- num(b.c,"cost")||(zr(a)- zr(b))||byUid(a,b))
.find(x=> legal(g,x.weapon?{t:"activate",uid:x.uid}
:x.ally?{t:"activate",uid:x.uid,target:targetFor(g,seat,x.c)}
:{t:"play",uid:x.uid,from:x.from,
target:targetFor(g,seat,x.c)},seat));
if(effPowOn(g,seat))pick0.forEach(x=>{if(!x.ally&&!x.weapon){
const e=J.effPowerNow(g,seat,x.uid,x.from,booSelfOn(g,seat)?{selfBoo:true}:null);if(e&&e.bonus > 0)x.ep=e.power;}});
const pick=order(pick0.some(x=> x.ep !=null));
const epMoved=pick0.some(x=> x.ep !=null)&&!!pick&&(order(false)||{}).uid !==pick.uid;








const pickWhy=x=> x.granted?"grantSwing":x.gaSwing?"swingKeepsAP":x.weapon?"pumpedWeapon"
:x.rl?"riderFirst"
:x.kap?"atkKeepsAP"
:rankC(x)< 3&&x.cv&&!x.cv.charged?(x.gr&&!x.cv.gaIf?"gateFirst":"chargeFirst")
:x.ally?(targetFor(g,seat,x.c)!=="hero"?"allyTake":"allyIn"):epMoved?"effPower":waiting?"grantWait":"biggestAttack";
if(pick&&pick.weapon)return tag(pickWhy(pick),{t:"activate",uid:pick.uid});
if(pick)return tag(pickWhy(pick),pick.ally
?{t:"activate",uid:pick.uid,target:targetFor(g,seat,pick.c)}
:{t:"play",uid:pick.uid,from:pick.from,target:targetFor(g,seat,pick.c)});














const unlockOf=gain=>{
const rich=Object.assign({},g,{sides:g.sides.map((s,i)=> i===seat
?Object.assign({},s,{res:(s.res||0)+ gain}):s)});
const opens=a=> !legal(g,a,seat)&&legal(rich,a,seat);
if(from
.map(x=>({c:x.c,uid:x.c&&x.c.uid,from:x.from}))
.concat(allies)
.filter(x=> x.c&&num(x.c,"power")> 0)
.map(x=> x.ally?{t:"activate",uid:x.uid,target:targetFor(g,seat,x.c)}
:{t:"play",uid:x.uid,from:x.from,target:targetFor(g,seat,x.c)})
.some(opens))return "resUnlock";

return weaponSwings(sd).some(opens)?"resUnlockWeapon":null;
};
const unlock=(sd.gear||[]).slice().sort(byUid)
.map(w=>({w,gain:J.abPieceResGain(g,seat,w.uid)}))
.filter(x=> x.gain > 0&&legal(g,{t:"activate",uid:x.w.uid},seat))
.map(x=> Object.assign(x,{why:unlockOf(x.gain)}))
.find(x=> x.why);
if(unlock)return tag(unlock.why,{t:"activate",uid:unlock.w.uid});












const w=(sd.gear||[]).slice().sort(byUid)

.sort((x,y)=> keepPieceOn(g,seat)?(J.abSpendsPiece(g,seat,x.uid)?1:0)-(J.abSpendsPiece(g,seat,y.uid)?1:0):0)
.filter(x=> !J.abPieceForRes(g,seat,x.uid))




.filter(x=> idleOK(g,seat,x.uid,"gear"))


.filter(x=>{const v=J.abAmpTakers(g,seat,x.uid);
return !v||v.takers.some(t=> affordsBoth(sd,v.cost,t,o));})
.find(x=> legal(g,{t:"activate",uid:x.uid},seat));


const wpnStays=!!w&&J.abIsWeapon(g,seat,w.uid)&&!J.abSpendsPiece(g,seat,w.uid);
if(w)return tag(w.power !=null?"weapon":J.abAmpTakers(g,seat,w.uid)?"gearAmp":wpnStays?"weaponAbility":"gearAbility",{t:"activate",uid:w.uid});










if(legal(g,{t:"activate",from:"hero",uid:"hpow"},seat)){
const ctr=energyOn(g,seat)?J.ctrPickTakers(g,seat):null;

const ft=flipOn(g,seat)?J.arsTurnPays(g,seat,"hpow"):null;
if(!ctr&&!(ft&&!ft.pays))return tag("heroAbility",{t:"activate",from:"hero",uid:"hpow"});
if(energyPick(g,seat,o))return tag("energyBanish",{t:"activate",from:"hero",uid:"hpow"});
}





































const nonAtk=from
.map(x=>({c:x.c,uid:x.c&&x.c.uid,from:x.from}))
.filter(x=> x.c&&num(x.c,"power")<=0)
.filter(x=> grantOK(x))



.filter(x=> idleOK(g,seat,x.uid,x.from))
.filter(x=> affordableWithin(sd,x.c,o))







.map(x=> Object.assign(x,{arc:J.arcaneOf(g,seat,x.uid,x.from)}))


.sort((a,b)=>(energyOn(g,seat)?(b.from==="banish")-(a.from==="banish"):0)
||(b.arc - a.arc)||num(a.c,"cost")- num(b.c,"cost")
||num(a.c,"pitch")- num(b.c,"pitch")||byUid(a,b))
.find(x=> legal(g,{t:"play",uid:x.uid,from:x.from},seat));
if(nonAtk)return tag(nonAtk.arc > 0?"arcaneFirst":"nonAttack",{t:"play",uid:nonAtk.uid,from:nonAtk.from});

return null;
}













function chargeRoom(sd,card,o){
const need=num(card,"cost")-(sd.res||0);
const rest=(sd.hand||[]).filter(c=> c&&c.uid !==card.uid);
if(need <=0)return rest.length >=1;
const pool=rest.filter(c=> num(c,"pitch")> 0).map(c=> num(c,"pitch")).sort((a,b)=> b - a);
let got=0,k=0;
while(k < pool.length&&k < o.maxPitch&&got < need){got +=pool[k];k++;}
return got >=need&&rest.length - k >=1;
}





function jointly(sd,gcard,k,o,owe){
const need=(owe !=null?owe:num(gcard,"cost")-(sd.res||0))+(k.cost||0);
if(need <=0)return true;
const sel=sd.paySel||[];
const pool=(sd.hand||[])
.filter(c=> c&&c.uid !==gcard.uid&&c.uid !==k.uid&&sel.indexOf(c.uid)< 0&&num(c,"pitch")> 0)
.map(c=> num(c,"pitch")).sort((a,b)=> b - a);
let got=0;
for(let i=0;i < pool.length&&i < o.maxPitch;i++){got +=pool[i];if(got >=need)return true;}
return false;
}



function liveWithout(hand,uid,o){
const kept=hand.filter(c=> c&&c.uid !==uid);
return kept.some(x=>{
if(x.cost==null||x.cost==="")return false;
const need=num(x,"cost");
if(need <=0)return true;
const pool=kept.filter(c=> c.uid !==x.uid).map(c=> num(c,"pitch")).sort((a,b)=> b - a).slice(0,o.maxPitch);
return pool.reduce((t,v)=> t + v,0)>=need;
});
}
function affordableWithin(sd,card,o){
const need=num(card,"cost")-(sd.res||0);
if(need <=0)return true;
const pool=(sd.hand||[])
.filter(c=> c&&c.uid !==card.uid&&num(c,"pitch")> 0)
.map(c=> num(c,"pitch"))
.sort((a,b)=> b - a);
let got=0;
for(let i=0;i < pool.length&&i < o.maxPitch;i++){
got +=pool[i];
if(got >=need)return true;
}
return false;
}




function energyPick(g,seat,o){
const sd=g.sides[seat];
return(J.ctrPickTakers(g,seat)||[])
.filter(t=> affordableWithin(sd,t.card,o))
.sort((a,b)=>(b.arc - a.arc)||(a.cost - b.cost)||byUid(a,b))[0]||null;
}






function actBase(g,seat,o){return aimSpectra(g,seat,aimWeapon(g,seat,actRule(g,seat,o)));}
function actRule(g,seat,o){
o=seatCfg(g,seat,o);
if(!g||g.over||(seat !==0&&seat !==1))return null;
















if(g.prompt){
if((g.prompt.side||0)!==seat)return null;





if(g.prompt.tag==="pay"&&g.prompt.choice==null&&(g.prompt.side||0)===seat
&&payOn(g,seat)&&J.payBuysGoAgain(g,seat))
return tag("payGoAgain",{t:"promptChoose",choice:"pay"});


if(g.prompt.tag==="modal"&&g.prompt.choice==null&&(g.prompt.side||0)===seat&&lookOn(g,seat)){
const lc=J.lookChoice(g,seat);
if(lc)return tag(lc.own?"lookOwn":"lookFoe",{t:"promptChoose",choice:lc.i});
}



{const tv=J.traverseOffer(g,seat);
if(tv)return traverseOn(g,seat)?tag("traverseBack",{t:"promptChoose",choice:tv.go})
:tag("traverseStay",{t:"promptChoose",choice:tv.stay});}






if(g.prompt.tag==="pick"&&g.prompt.ctrSpend&&energyOn(g,seat)){
const pick=energyPick(g,seat,cfg(o));
const i=pick?(g.prompt.cards||[]).findIndex(c=> c&&c.uid===pick.uid):-1;
if(i >=0){
if((g.prompt.sel||[]).indexOf(i)< 0)return tag("energyPick",{t:"promptSel",i});
return tag("energyPick",{t:"promptConfirm"});
}
}



if(g.prompt.tag==="pick"&&(g.prompt.side||0)===seat&&cycleOn(g,seat)){
const ci=J.cyclePick(g,seat);
if(ci >=0)return tag("cyclePick",{t:"promptSel",i:ci});
}



if(g.prompt.tag==="pick"&&(g.prompt.side||0)===seat&&riderOn(g,seat)){
const ri=J.riderPick(g,seat);
if(ri >=0)return tag("riderPick",{t:"promptSel",i:ri});
}

if(g.prompt.tag==="pick"&&J.freePick(g.prompt)==="put"&&!putOn(g,seat)&&!(g.prompt.sel||[]).length)
return tag("declineOptional",{t:"promptConfirm"});


const ans=J.autoAnswer(g,g.prompt.tag==="soak"&&soakOn(g,seat)?{cardPrice:true}:null),pt=g.prompt.tag;
const k=!ans?null
:pt==="opt"?"optKeep"
:pt==="soak"?(soakOn(g,seat)&&!(g.prompt.sel||[]).length&&JSON.stringify(ans)!==JSON.stringify(J.autoAnswer(g))?"soakCard":"soak")
:pt==="pay"?((ans.choice||g.prompt.choice)==="decline"?(g.prompt.destroyUid !=null?"payNoPiece":"payNo"):"payYes")
:pt==="modal"||pt==="target"?"firstOption"
:pt==="alloc"?"allocAll"
:pt==="pick"?(ans.t==="promptSel"?(J.freePick(g.prompt)?"pickFree":"pickMin"):(g.prompt.sel||[]).length?"pickDone":"declineOptional")
:"answer";
return tag(k,ans);
}



const p=J.pendingOf(g);
if(p)return p.seat===seat?payAction(g,seat,p,o):null;





if(g.arsenalFor===seat){

const pw=arsPowOn(g,seat)?(c=>{const v=J.arsenalPower(g,seat,c.uid);return v==null?num(c,"power"):v;}):(c=> num(c,"power"));
const best=(g.sides[seat].hand||[]).slice()
.filter(c=> J.arsenalUsable(g,seat,c.uid))


.filter(c=> !arsPayOn(g,seat)||J.arsenalPayable(g,seat,c.uid,cfg(o).maxPitch))
.sort((a,b)=> pw(b)- pw(a)||byUid(a,b))[0];
return tag(!best?"arsenalSkip":J.arsenalAttack(g,seat,best.uid)?"arsenalBest":"arsenalOther",{t:"arsenal",uid:best?best.uid:null});
}




if(g.phase==="end"&&g.pitchFor===seat)
return tag("pitchKeep",{t:"pitchOrder",uids:(g.sides[seat].pitch||[]).map(c=> c.uid)});






if(P.canDeclareDefenders(g,seat)&&!(o.wallSet&&o.wallSet===linkOf(g))){
const d=nextBlocker(g,seat,o);
if(d)return d;
}

if(!P.hasPriority(g,seat))return null;

const speeds=P.speedAllowed(g,seat);

if(speeds.indexOf("action")>=0){
const a=offence(g,seat,o);
if(a)return a;
}





































if(polarityOn(g,seat)&&speeds.indexOf("instant")>=0&&!(g.stack||[]).length){
const sd=g.sides[seat];
const lc=(sd.hand||[]).filter(Boolean).map(c=>({c,from:"hand"}))
.concat(sd.arsenal?[{c:sd.arsenal,from:"arsenal"}]:[]).sort((x,y)=> byUid(x.c,y.c))
.find(x=>{const v=J.lifeGainOf(g,seat,x.c.uid,x.from);
return v&&v.now > v.base&&v.now >=v.best&&legal(g,{t:"play",uid:x.c.uid,from:x.from},seat);});
if(lc)return tag("lifeAtBest",{t:"play",uid:lc.c.uid,from:lc.from});
}










if(oppArsOn(g,seat)&&g.turnPlayer !==seat&&!g.pend&&!(g.stack||[]).some(l=> l&&l.seat===seat)){
const u=J.grantedInstant(g,seat);





const ig=u !=null&&stirIdleOn(g,seat)?J.instantNextTakers(g,seat,u,"arsenal"):null;
if(u !=null&&!(ig&&!ig.arsenal)&&!J.defendsNow(g,seat,u,"arsenal")&&idleOK(g,seat,u,"arsenal")){





if(oppAmpOn(g,seat)){
const sd=g.sides[seat];
const amp=(sd.gear||[]).slice().sort(byUid).find(w=>{
const v=J.abAmpTakers(g,seat,w.uid);
return v&&v.takers.some(t=> t.uid===u&&t.from==="arsenal")
&&affordsBoth(sd,v.cost,sd.arsenal,o)&&legal(g,{t:"activate",uid:w.uid},seat);
});
if(amp)return tag("oppArsAmp",{t:"activate",uid:amp.uid});
}
return tag("oppArs",{t:"play",uid:u,from:"arsenal"});
}
}











if(oppIceOn(g,seat)&&g.turnPlayer !==seat&&!g.pend&&!(g.stack||[]).some(l=> l&&l.seat===seat)){
const ic=J.oppTurnTriggerPlay(g,seat);
if(ic&&!J.defendsNow(g,seat,ic.uid,ic.from))return tag("oppIce",{t:"play",uid:ic.uid,from:ic.from});
}
const rxWindow=speeds.some(w=> w==="attack-reaction"||w==="defense-reaction");




const pumpedStop=!!g.pend&&!!g.pend.rxPump&&!(rxLiveOn(g,seat)&&g.pend.by !=null&&g.pend.by !==seat);
if(rxWindow&&g.pend&&!(g.stack||[]).length&&!pumpedStop){
const r=reaction(g,seat);
if(r)return r;
}





if(legal(g,{t:"endTurn"},seat))return tag("endTurn",{t:"endTurn"});
return tag("pass",{t:"pass"});
}








































const envOf=k=>(typeof process !=="undefined"&&process.env&&process.env[k])||"";
const LA={
seats:envOf("SPXLA")?envOf("SPXLA").split(","):[],
horizon:envOf("SPXLA_H")||"own",
mu:envOf("SPXLA_MU")!==""?+envOf("SPXLA_MU"):1.5,
margin:envOf("SPXLA_M")!==""?+envOf("SPXLA_M"):0.5,
dets:envOf("SPXLA_K")!==""?+envOf("SPXLA_K"):1,
verify:envOf("SPXLA_V")!==""?+envOf("SPXLA_V"):4,
blocks:envOf("SPXLA_BLK")!==""?+envOf("SPXLA_BLK"):1,
bMu:envOf("SPXLA_BMU")!==""?+envOf("SPXLA_BMU"):2,
bH:envOf("SPXLA_BH")||"own",
blockN:envOf("SPXLA_BN")!==""?+envOf("SPXLA_BN"):4,
bW:envOf("SPXLA_BW")!==""?+envOf("SPXLA_BW"):1,
hitDeals:envOf("SPXLA_HD")!==""?+envOf("SPXLA_HD"):2,
spW:envOf("SPXLA_SPW")!==""?+envOf("SPXLA_SPW"):7,
spLow:envOf("SPXLA_SPL")!==""?+envOf("SPXLA_SPL"):3,
gW:envOf("SPXLA_GW")!==""?+envOf("SPXLA_GW"):1,
stepCap:400,
budget:envOf("SPXLA_B")!==""?+envOf("SPXLA_B"):300,





win:envOf("SPXLA_WIN")!==""?+envOf("SPXLA_WIN"):3,
nowHp:envOf("SPXLA_NOW")!==""?+envOf("SPXLA_NOW"):4,
winN:4,
nowLink:envOf("SPXLA_NOWLINK")!==""?+envOf("SPXLA_NOWLINK"):1,
save:envOf("SPXLA_SAVE")!==""?+envOf("SPXLA_SAVE"):1,
seen:envOf("SPXLA_SEEN")!==""?+envOf("SPXLA_SEEN"):1,
saveMore:envOf("SPXLA_SAVEMORE")!==""?+envOf("SPXLA_SAVEMORE"):1,
budgetOwn:envOf("SPXLA_BO")!==""?+envOf("SPXLA_BO"):600,



priceK:envOf("SPXLA_PK")!==""?+envOf("SPXLA_PK"):2,
stats:{decisions:0,searched:0,overruled:0,steps:0,ms:0,maxSteps:0,over:0,hist:{}}
};
let IN_SEARCH=false;
const laGated=(g,seat,o)=>{if(o&&o.search !=null)return !!o.search;
const sd=g&&g.sides&&g.sides[seat];return !!(sd&&(LA.seats.indexOf("all")>=0||LA.seats.indexOf(sd.heroKey)>=0));};
const laPoint=(g,seat)=> !g.prompt&&!J.pendingOf(g)&&g.arsenalFor !==seat&&!g.pend
&&!(g.stack||[]).length&&P.hasPriority(g,seat)&&P.speedAllowed(g,seat).indexOf("action")>=0;




function laMask(g,seat,k,salt){
return V.determinize(V.view(g,seat),k,salt,!LA.seen);
}



function laCands(g,seat,a0){
const sd=g.sides[seat],out=[],seen=new Set();
const keyOf=a=>{
const c=a.uid !=null&&a.uid !=="hpow"?cardIn(sd,a.uid):null;
return a.t + "|" +(a.from||"")+ "|" +(c&&(a.t==="play")?c.name + "/" + num(c,"pitch"):a.uid)+ "|" +(a.target||"");
};


const idle=a=>(a.t==="play"&&(a.from==="hand"||a.from==="arsenal")&&!idleOK(g,seat,a.uid,a.from))
||(a.t==="activate"&&a.from==null&&(sd.gear||[]).some(x=> x&&x.uid===a.uid)&&!idleOK(g,seat,a.uid,"gear"));
const add=a=>{if(!legal(g,a,seat)||idle(a))return;const k=keyOf(a);if(seen.has(k))return;seen.add(k);out.push(a);};
if(a0)add(a0);
const atk=c=> num(c,"power")> 0?{target:targetFor(g,seat,c)}:{};







const sp=spectraFoe(g,seat);
const alts=(c,from)=>{if(!tgtOn(g,seat)||!(num(c,"power")> 0))return;
const foe=g.sides[1 - seat]||{};
["hero"].concat((foe.board||[]).filter(b=> b&&GM.isAlly(b)).map(b=> b.uid),sp).forEach(t=> add({t:"play",uid:c.uid,from,target:t}));};
(sd.hand||[]).forEach(c=> c&&add({t:"play",uid:c.uid,from:"hand",...atk(c)}));
if(sd.arsenal)add({t:"play",uid:sd.arsenal.uid,from:"arsenal",...atk(sd.arsenal)});
(sd.hand||[]).forEach(c=> c&&alts(c,"hand"));
if(sd.arsenal)alts(sd.arsenal,"arsenal");
banishPlays(g,seat).forEach(c=> add({t:"play",uid:c.uid,from:"banish",...atk(c)}));
gravePlays(g,seat).forEach(c=> add({t:"play",uid:c.uid,from:"grave",...atk(c)}));
if(sp.length){banishPlays(g,seat).forEach(c=> alts(c,"banish"));gravePlays(g,seat).forEach(c=> alts(c,"grave"));}
(sd.gear||[]).forEach(c=>{if(!c)return;add({t:"activate",uid:c.uid});if(!(num(c,"power")> 0))return;
if(wpnTgtOn(g,seat))foeAllies(g,seat).forEach(b=> add({t:"activate",uid:c.uid,target:b.uid}));
sp.forEach(t=> add({t:"activate",uid:c.uid,target:t}));});
(sd.board||[]).forEach(b=>{if(!b)return;const at=J.boardAttackOf(g,seat,b.uid);
add(at?{t:"activate",uid:b.uid,target:targetFor(g,seat,Object.assign({},b.card,{power:at.power}))}:{t:"activate",uid:b.uid});
if(at)sp.forEach(t=> add({t:"activate",uid:b.uid,target:t}));});
add({t:"activate",from:"hero",uid:"hpow"});
add({t:"endTurn"});
return out;
}

const held=sd=>(sd.hand||[]).length +(sd.arsenal?1:0);


const gearLost=(s0,s1)=>{const now=new Set((s1.gear||[]).map(c=> c&&c.uid));return(s0.gear||[]).filter(c=> c&&!now.has(c.uid)).length;};











const permVal=b=> PRICED&&PRICED.has(b.uid)?AURA_W:GM.isAlly(b)?Math.max(1,num(b.card,"power")+ num(b.card,"def") / 2):1;

const madeVal=(other,self)=> other?(other.board||[]).reduce((t,b)=>(b&&b.card&&b.madeBy !=null&&b.madeBy===self)?t + permVal(b):t,0):0;
function boardVal(sd,other,self){
const mine=(sd.board||[]).reduce((t,b)=>(!b||!b.card||(b.madeBy !=null&&b.madeBy !==self&&self !=null))?t:t + permVal(b),0);
return mine + madeVal(other,self);
}






let PRICED=null,AURA_W=7;
function laEval(n,seat,root,mu){
const sp=spectraOn(root,seat)?J.spectraOf(root,1 - seat).concat(J.spectraOf(n,1 - seat)):[];
PRICED=sp.length?new Set(sp):null;
const me=n.sides[seat],op=n.sides[1 - seat],m0=root.sides[seat],o0=root.sides[1 - seat];
AURA_W=o0.hp <=LA.spLow?1:LA.spW;
if(n.over)return{v:n.over.winner===seat?1000:n.over.winner==null?0:-1000,dealt:0,taken:0,cards:0,board:0,made:0,spent:0,over:true};
const dealt=(o0.hp - op.hp),taken=(m0.hp - me.hp),cards=held(me)- held(op);
const board=(boardOn(root,seat)?(boardVal(me,op,seat)- boardVal(m0,o0,seat))-(boardVal(op,me,1 - seat)- boardVal(o0,m0,1 - seat)):0)
+(laGearOn(root,seat)?LA.gW *(gearLost(o0,op)- gearLost(m0,me)):0);


const made=(madeVal(op,seat)- madeVal(o0,seat))-(madeVal(me,1 - seat)- madeVal(m0,1 - seat));
return{v:dealt - taken +(mu !=null?mu:LA.mu)* cards + LA.bW * board,dealt,taken,cards,board,made,spent:gearLost(m0,me)};
}
function laRollout(n,seat,root,spent,until,skip,cap){
const stop=root.turn +(LA.horizon==="own"?1:2);
const end=until||(x=> x.turn >=stop);
let steps=0;
while(steps < LA.stepCap&&!n.over&&!end(n)&&spent + steps <(cap !=null?cap:LA.budget)){
let moved=false;
for(const s of[0,1]){
const a=actBase(n,s,skip&&skip(n,s));
if(!a)continue;
const out=J.reduce(n,a,s);
if(out.error)continue;
n=out.state;steps++;moved=true;break;
}
if(!moved)break;
}
return{n,steps,done:!!n.over||end(n)};
}






function laLucky(root,n,seat){
if(JSON.stringify(n.rng)!==JSON.stringify(root.rng))return true;
const me=n.sides[seat],kept=new Set((me.deck||[]).concat(me.hand||[]).map(c=> c&&c.uid));
return(root.sides[seat].deck||[]).some(c=> c&&!kept.has(c.uid));
}






function laSurest(g,seat,cands,wins,spent){
const cap=LA.budgetOwn,ask=wins.slice().sort((a,b)=>(b.i===0)-(a.i===0)||a.steps - b.steps||a.i - b.i).slice(0,LA.winN);
const got=ask.map(()=> 1);
for(let k=LA.dets;ask.length > 1&&k < LA.dets + LA.win;k++){
const root=laMask(g,seat,k),round=[];
for(const w of ask){
const out=J.reduce(root,cands[w.i],seat);
if(out.error){round.push(0);continue;}
const r=laRollout(out.state,seat,root,spent,null,null,cap);spent +=r.steps + 1;
if(!r.done)break;
round.push(r.n.over&&r.n.over.winner===seat?1:0);
}
if(round.length < ask.length)break;
round.forEach((x,i)=> got[i]+=x);
}
let b=0;for(let i=1;i < ask.length;i++)if(got[i]> got[b])b=i;
return{i:ask[b].i,spent};
}

const inFlight=(g,seat)=> g.pend&&g.turnPlayer===seat&&GM.targetCanBeDefended(g.pend.target)?Math.max(0,J.linkNow(g).n||0):0;




function laNow(g,seat,a0){
const foe=g.sides[1 - seat];if(!(LA.nowHp > 0)||!foe||foe.hp -(LA.nowLink?inFlight(g,seat):0)> LA.nowHp||g.prompt||J.pendingOf(g)||!P.hasPriority(g,seat))return null;
const keep=NOTE;NOTE=null;IN_SEARCH=true;let spent=0;
try{
const cands=[a0].concat(laCands(g,seat,null).filter(a=> a.t !=="endTurn"&&a.t !=="pass"&&!(a.t===a0.t&&a.uid===a0.uid)));
if(cands.length < 2)return null;
const got=cands.map(()=> 0);
for(let k=0;k < LA.dets + LA.win;k++){
const root=laMask(g,seat,k,"now"),round=[];
for(const a of cands){
const out=J.reduce(root,a,seat);if(out.error){round.push(0);continue;}
const r=laRollout(out.state,seat,root,spent,x=> x.turn > root.turn,null,LA.budgetOwn);spent +=r.steps + 1;
if(!r.done)break;
round.push(r.n.over&&r.n.over.winner===seat?1:0);
}
if(round.length < cands.length)break;
round.forEach((x,i)=> got[i]+=x);
if(k===0&&!got.some((x,i)=> i&&x > got[0]))return null;
}
let b=0;for(let i=1;i < cands.length;i++)if(got[i]> got[b])b=i;
return b?cands[b]:null;
}finally{IN_SEARCH=false;NOTE=keep;LA.stats.steps +=spent;LA.stats.now=(LA.stats.now||0)+ 1;}
}





let SAVING=false;
function laSave(g,seat,a0){
const sd=g.sides[seat];if(!LA.save||g.turnPlayer===seat||g.prompt||J.pendingOf(g)||(sd.hp > LA.nowHp&&inFlight(g,1 - seat)< sd.hp))return null;
const up=(sd.blockG||[]).concat(sd.blockH||[]);
const cands=J.moves(g,seat).filter(a=> a.t !=="pass"&&!(a.t==="defend"&&up.indexOf(a.uid)>=0)&&!(a.t===a0.t&&a.uid===a0.uid));if(!cands.length)return null;
const keep=NOTE;NOTE=null;IN_SEARCH=SAVING=true;let spent=0;
const line=(root,a)=>{const out=J.reduce(root,a,seat);if(out.error)return{lives:false,v:-1000};
const r=laRollout(out.state,seat,root,spent,x=> x.turn > root.turn,null,LA.budgetOwn);spent +=r.steps + 1;
return r.done?{lives:!(r.n.over&&r.n.over.winner !==seat),v:laEval(r.n,seat,root).v}:null;};
try{




const roots=[],mine=[],at=k=> roots[k]||(roots[k]=laMask(g,seat,k,"save")),more=LA.saveMore?LA.win:0,sure=inFlight(g,1 - seat)>=sd.hp;
const ownAt=k=>{if(mine[k]===undefined)mine[k]=line(at(k),a0);return mine[k];};
let live=[],on=-1,own=0;
for(let k=0;k <=more&&!live.length;k++){
const r=ownAt(k);if(!r||(r.lives&&!k&&!(sure&&more)))return null;
if(r.lives)continue;
for(const a of cands){const x=line(at(k),a);if(!x)break;if(x.lives)live.push({a,got:1,v:x.v});}
on=k;
}
if(!live.length)return null;
for(let k=0;k <=LA.win;k++){
if(k===on)continue;
const o=ownAt(k),round=o?live.map(x=> line(at(k),x.a)):[null];if(round.some(r=> !r))break;
if(o.lives)own++;
live.forEach((x,i)=>{if(round[i].lives){x.got++;x.v +=round[i].v;}});
}
live.sort((x,y)=> y.got - x.got||y.v - x.v);
return live[0].got > own?live[0].a:null;
}finally{IN_SEARCH=SAVING=false;NOTE=keep;LA.stats.steps +=spent;LA.stats.save=(LA.stats.save||0)+ 1;}
}
function laSearch(g,seat,a0){
LA.stats.decisions++;
const t0=Date.now(),keep=NOTE;NOTE=null;IN_SEARCH=true;
let best=null,spent=0,cands=[];
try{
cands=laCands(g,seat,a0);
if(cands.length < 2)return null;
LA.stats.searched++;
const tot=cands.map(()=>({v:0,dealt:0,taken:0,cards:0,board:0,made:0,spent:0})),luck=cands.map(()=> false);
const wins=[];
const ends=[];
for(let k=0;k < LA.dets;k++){
const root=laMask(g,seat,k);
for(let i=0;i < cands.length;i++){
const out=J.reduce(root,cands[i],seat);
if(out.error){tot[i].v=-Infinity;continue;}
const r=laRollout(out.state,seat,root,spent,null,null,LA.budgetOwn);spent +=r.steps + 1;
if(!r.done){LA.stats.over++;if(wins.length)break;return null;}
if(k===0&&r.n.over&&r.n.over.winner===seat&&LA.win)wins.push({i,steps:r.steps});
if(laLucky(root,r.n,seat))luck[i]=true;
if(k===0)ends[i]=r.n;
const e=laEval(r.n,seat,root);
["v","dealt","taken","cards","board","made","spent"].forEach(f=> tot[i][f]+=e[f]);
}
}
if(wins.length){const w=laSurest(g,seat,cands,wins,spent);spent=w.spent;
if(w.i===0)return null;
const d={};["dealt","taken","cards","board","made","spent"].forEach(f=> d[f]=tot[w.i][f]- tot[0][f]);
best={a:cands[w.i],d,spent:tot[w.i].spent,end:ends[w.i],end0:ends[0],win:true};
return best;}
let bi=0;
for(let i=1;i < cands.length;i++)if(tot[i].v > tot[bi].v +(bi===0?LA.margin:0))bi=i;
if(bi===0)return null;










let dn=LA.dets;
for(let k=LA.dets;luck[bi]&&!luck[0]&&k < LA.verify;k++){
const root=laMask(g,seat,k);
for(const i of[0,bi]){
const out=J.reduce(root,cands[i],seat);
if(out.error){tot[i].v=-Infinity;continue;}
const r=laRollout(out.state,seat,root,spent,null,null,LA.budgetOwn);spent +=r.steps + 1;
if(!r.done){LA.stats.over++;return null;}
const e=laEval(r.n,seat,root);
["v","dealt","taken","cards","board","made","spent"].forEach(f=> tot[i][f]+=e[f]);
}
dn++;
}
if(dn > LA.dets&&!(tot[bi].v > tot[0].v + LA.margin * dn)){LA.stats.unverified=(LA.stats.unverified||0)+ 1;return null;}
best={a:cands[bi],d:["dealt","taken","cards","board","made","spent"].reduce((m,f)=>(m[f]=(tot[bi][f]- tot[0][f]) / dn,m),{}),spent:tot[bi].spent / dn,
end:ends[bi],end0:ends[0]};
return best;
}finally{
IN_SEARCH=false;NOTE=keep;
LA.stats.steps +=spent;LA.stats.maxSteps=Math.max(LA.stats.maxSteps,spent);LA.stats.ms +=Date.now()- t0;
if(cands.length >=2){const b=Math.floor(spent / 10)* 10;LA.stats.hist[b]=(LA.stats.hist[b]||0)+ 1;}
if(best)LA.stats.overruled++;
}
}




function laHitMargins(g,seat,a0,a,deals,k0,root){
const out=[],keep=IN_SEARCH;IN_SEARCH=true;
try{
for(let k=0;k < deals;k++){
const r0=root||laMask(g,seat,(k0||0)+ k),d=[];
for(const c of[a0,a]){
const s1=J.reduce(r0,c,seat);
if(s1.error)return null;
const r=laRollout(s1.state,seat,r0,0,null,null,LA.budgetOwn);
if(!r.done)return null;
d.push(laEval(r.n,seat,r0).dealt);
}
out.push(d[1]- d[0]);
if(root)break;
}
}finally{IN_SEARCH=keep;}
return out;
}


function laWhy(b){
const{dealt,taken,cards,board}=b.d;
if(b.a.t==="endTurn")return "laHold";
const terms=[["laHit",dealt],["laSafe",-taken],["laKeep",LA.mu * cards],["laBoard",LA.bW *(board||0)]].sort((x,y)=> y[1]- x[1]);


if(terms[0][0]==="laBoard"){


if((b.d.made||0)> 0&&b.d.made >=board)return(b.d.spent||0)> 0?"laBoardFoeSpend":"laBoardFoe";



if((b.spent||0)> 0)return(b.d.spent||0)> 0?"laBoardSpend":"laBoardEven";
}
return terms[0][0];
}




























const linkOf=g=>[g.turn,(g.chain||[]).length,g.pend&&g.pend.card?g.pend.card.uid:"-"].join("/");
const laBlockPoint=(g,seat)=> !g.prompt&&!J.pendingOf(g)&&P.canDeclareDefenders(g,seat)
&&!!g.pend&&GM.targetCanBeDefended(g.pend.target);
const wallKey=(sd,uids)=> uids.map(u=>{const gr=(sd.gear||[]).find(x=> x&&x.uid===u);
if(gr)return "g" + u;const c=(sd.hand||[]).find(x=> x&&x.uid===u);
return "h" +(c?c.name + "/" + num(c,"pitch")+ "/" + num(c,"def"):u);}).sort().join("+");
function laBlockSets(g,seat,o){
const sd=g.sides[seat],incoming=(g.pend&&g.pend.total)||0,wall0=wallOf(sd);


let n=g;const a0=[];
for(let i=0;i < 12;i++){const d=nextBlocker(n,seat,seatCfg(g,seat,o));if(!d)break;
const out=J.reduce(n,d,seat);if(out.error)break;n=out.state;a0.push(d.uid);}
const avail=(sd.gear||[]).filter(x=> x&&(sd.blockG||[]).indexOf(x.uid)< 0&&GM.gearDef(x)> 0)
.map(x=>({uid:x.uid,gear:true,def:GM.gearDef(x)}))
.concat(J.handFree(sd).filter(c=> num(c,"def")> 0).map(c=>({uid:c.uid,gear:false,def:num(c,"def")})))
.filter(x=> legal(g,{t:"defend",uid:x.uid},seat))
.sort((a,b)=>(b.gear - a.gear)||byUid(a,b));
const sets=[];
const walk=(i,cur)=>{
if(cur.length){
const tot=wall0 + cur.reduce((t,x)=> t + x.def,0);
if(cur.every(x=> tot - x.def < incoming)){
const stop=Math.min(incoming,tot)- Math.min(incoming,wall0);
sets.push({uids:cur.map(x=> x.uid),s:stop -(LA.bMu !=null?LA.bMu:LA.mu)* cur.filter(x=> !x.gear).length - 0.5 * cur.filter(x=> x.gear).length});
}
}
if(cur.length >=3)return;
for(let j=i;j < avail.length;j++)walk(j + 1,cur.concat([avail[j]]));
};
walk(0,[]);
sets.sort((a,b)=> b.s - a.s);
const out=[],seen=new Set();
const add=uids=>{const k=wallKey(sd,uids);if(seen.has(k))return;seen.add(k);out.push(uids);};
add(a0);add([]);



const keepN=blockCapOn(g,seat)?Math.min(LA.blockN,2):LA.blockN;
for(const x of sets){if(out.length >=2 + keepN)break;add(x.uids);}
return out;
}

function wallOrder(sd,uids){
const isG=u=>(sd.gear||[]).some(x=> x&&x.uid===u);
return uids.slice().sort((a,b)=>(isG(b)- isG(a))||(String(a)< String(b)?-1:String(a)> String(b)?1:0));
}
function laBlockSearch(g,seat,o){
LA.stats.decisions++;
const t0=Date.now(),keep=NOTE;NOTE=null;IN_SEARCH=true;
let best=null,spent=0,cands=[];
try{
cands=laBlockSets(g,seat,o);
if(cands.length < 2)return null;
LA.stats.searched++;LA.stats.bSearched=(LA.stats.bSearched||0)+ 1;
const link=linkOf(g),sd=g.sides[seat];
const tot=cands.map(()=>({v:0,dealt:0,taken:0,cards:0,board:0}));
for(let k=0;k < LA.dets;k++){
const root=laMask(g,seat,k,"blk" + link);
const until=LA.bH==="own"?(x=> x.turn >=root.turn + 2):(x=> x.turn > root.turn&&laPoint(x,seat));
const fixed={wallSet:link},skip=(x,s)=> s===seat?fixed:undefined;
for(let i=0;i < cands.length;i++){
let n=root,bad=false;
for(const u of wallOrder(sd,cands[i])){const out=J.reduce(n,{t:"defend",uid:u},seat);
if(out.error){bad=true;break;}n=out.state;spent++;}
if(bad){tot[i].v=-Infinity;continue;}
const r=laRollout(n,seat,root,spent,until,skip);spent +=r.steps;
if(!r.done){LA.stats.over++;return null;}
const e=laEval(r.n,seat,root,LA.bMu);
["v","dealt","taken","cards","board"].forEach(f=> tot[i][f]+=e[f]);
}
}
let bi=0;
for(let i=1;i < cands.length;i++)if(tot[i].v > tot[bi].v +(bi===0?LA.margin:0))bi=i;
if(bi===0)return null;
const next=wallOrder(sd,cands[bi])[0];
best={a:next==null?null:{t:"defend",uid:next},why:next==null?"laTake":"laBlock"};
return best;
}finally{
IN_SEARCH=false;NOTE=keep;
LA.stats.steps +=spent;LA.stats.maxSteps=Math.max(LA.stats.maxSteps,spent);LA.stats.ms +=Date.now()- t0;
if(cands.length >=2){const b=Math.floor(spent / 10)* 10;LA.stats.hist[b]=(LA.stats.hist[b]||0)+ 1;}
if(best){LA.stats.overruled++;LA.stats.bOverruled=(LA.stats.bOverruled||0)+ 1;}
}
}










function costOf(g,seat,a,b){
if(!g||g.over||!a||!b||!legal(g,a,seat)||!legal(g,b,seat))return null;
const blk=LA.blocks&&laBlockPoint(g,seat);
if(!blk&&!laPoint(g,seat))return null;
const keep=NOTE,was=IN_SEARCH;NOTE=null;IN_SEARCH=true;
try{
const cap=blk?Math.max(LA.budget,LA.budgetOwn):LA.budgetOwn,F=["v","dealt","taken","cards","board","made","spent"];
const sum={},nd=Math.max(1,LA.priceK);
F.forEach(f=> sum[f]=0);
let over=false;
for(let k=0;k < nd;k++){
const root=blk?laMask(g,seat,k,"blk" + linkOf(g)):laMask(g,seat,k);
const until=!blk?null:LA.bH==="own"?(x=> x.turn >=root.turn + 2):(x=> x.turn > root.turn&&laPoint(x,seat));
const score=m=>{const out=J.reduce(root,m,seat);if(out.error)return null;
const r=laRollout(out.state,seat,root,0,until,null,cap);
return r.done?laEval(r.n,seat,root,blk?LA.bMu:null):null;};
const ea=score(a),eb=score(b);
if(!ea||!eb)return null;


if(ea.over&&ea.v > 0)over="win";
else if(eb.over&&eb.v < 0&&over !=="win")over="survive";
F.forEach(f=> sum[f]+=(ea[f]||0)-(eb[f]||0));
}
const d=["dealt","taken","cards","board"].reduce((m,f)=>(m[f]=sum[f] / nd,m),{});


d.made=boardOn(g,seat)?sum.made / nd:0;
d.spent=laGearOn(g,seat)&&LA.gW?sum.spent / nd:0;
return{gap:sum.v / nd,d,at:blk?"block":"own",over,deals:nd};
}finally{IN_SEARCH=was;NOTE=keep;}
}












function cloakFirst(g,seat,a){
if(CLOAK_ROLL||IN_SEARCH||!a||!g||g.over||g.turnPlayer===seat||g.pending||g.prompt||!cloakOn(g,seat))return a;
if(a.t !=="play"&&a.t !=="activate")return a;
if(!(g.sides[seat].gear||[]).some(x=> x&&x.uid !==a.uid&&x.power==null&&num(x,"def")<=0))return a;
let owe=0;
try{
const out=J.reduce(g,a,seat);
const p=!out.error&&out.state.pending;
if(!p||p.kind !=="pay"||p.seat !==seat)return a;
const s2=out.state.sides[seat];
owe=p.need -(s2.res||0)- J.paySum(s2);
}catch(e){return a;}
if(owe <=0)return a;
const pc=J.cloakFor(g,seat,owe,a.uid);
if(!pc)return a;







return pitchedOnLine(g,seat,pc.uid)< pitchedOnLine(g,seat,null)?tag("cloakPay",{t:"activate",uid:pc.uid}):a;
}
let CLOAK_ROLL=false;
function pitchedOnLine(g,seat,piece){
const keep=NOTE;NOTE=null;CLOAK_ROLL=true;
try{
let n=g;
if(piece !=null){const o=J.reduce(n,{t:"activate",uid:piece},seat);if(o.error)return 99;n=o.state;}
const p0=(n.sides[seat].pitch||[]).length,turn=n.turn;
for(let i=0;i < 40&&!n.over&&n.turn===turn;i++){
const w=J.waitingOn(n);
let x=null,s=seat;
if(w===seat){x=act(n,seat);if(!x)break;
if(!n.pending&&!n.prompt&&x.t !=="play"&&x.t !=="activate")break;}
else if(w===1 - seat&&!n.pending&&!n.prompt){s=w;x={t:"pass"};}
else break;
const o=J.reduce(n,x,s);if(o.error)break;n=o.state;
}
return(n.sides[seat].pitch||[]).length - p0;
}catch(e){return 99;}
finally{CLOAK_ROLL=false;NOTE=keep;}
}
function act(g,seat,o){
const a=cloakFirst(g,seat,actSharp(g,seat,o));
if(!a||IN_SEARCH||CLOAK_ROLL||!g||g.over||!laGated(g,seat,o))return a;
const s=laSave(g,seat,a);
if(!s||!legal(g,s,seat))return a;
if(NOTE){NOTE.stop=null;NOTE.la=null;}
return tag("saveNow",s);
}
function actSharp(g,seat,o){
const outer=NOTE,probe=!IN_SEARCH&&g&&!g.over&&keepApOn(g,seat);
if(probe)NOTE={tags:[]};
const a0=actBase(g,seat,o);
let a0Key=null;
if(probe){const t=NOTE.tags.find(x=> x[1]===a0);a0Key=t?t[0]:null;
if(outer)outer.tags.push(...NOTE.tags);NOTE=outer;}
if(IN_SEARCH||!g||g.over||!laGated(g,seat,o))return a0;
if(LA.blocks&&laBlockPoint(g,seat)){
const b=laBlockSearch(g,seat,o);
if(!b)return a0;

if(!b.a){if(NOTE)NOTE.stop=b.why;return actBase(g,seat,Object.assign({},o,{wallSet:linkOf(g)}));}
return legal(g,b.a,seat)?tag(b.why,b.a):a0;
}
if(!a0)return a0;
if(!laPoint(g,seat)){const w=laNow(g,seat,a0);return w&&legal(g,w,seat)?tag("winNow",w):a0;}
if(a0Key==="keepsAP")return a0;
const b=laSearch(g,seat,a0);
if(!b||!legal(g,b.a,seat))return a0;

if(keepResOn(g,seat)&&b.a.t==="activate"&&b.a.from==null&&J.abPieceForRes(g,seat,b.a.uid)
&&!(a0.t==="activate"&&a0.from==null&&J.abPieceForRes(g,seat,a0.uid)))return a0;

if(keepSwingOn(g,seat)&&b.a.t==="endTurn"&&laSwings(g,seat,a0))return a0;

if(keepPlayOn(g,seat)&&b.a.t==="endTurn"&&a0.t !=="endTurn")return a0;
if(NOTE){NOTE.la=b;NOTE.a0=a0;}
return tag(atSpectra(g,seat,b.a)?"auraPop":laWhy(b),b.a);
}











function run(g,o){
o=o||{};
const seats=o.seats||[0,1];
const limit=o.limit||4000;
const conf=cfg(o.policy);
let n=g,steps=0;
const errs=[],trace=[];
for(let i=0;i < limit&&!n.over;i++){
let moved=false;
for(const s of seats){
const a=act(n,s,conf);
if(!a)continue;
const out=J.reduce(n,a,s);
if(out.error){errs.push({action:a,seat:s,why:out.error});continue;}
n=out.state;steps++;moved=true;
if(o.trace)trace.push({t:a.t,seat:s,turn:n.turn,phase:n.phase,step:n.step});
break;
}
if(!moved)break;
}
return{game:n,steps,errs,trace};
}






const CALL_WHY={
winNow:"Play it now. It can end the game this turn.",
saveNow:"Do this now. Without it you may not live through this turn.",
pitch:"Pitch your highest-pitch card, to cover the cost in as few cards as possible.",
pitchChi:"Pitch the Chi card. Only Chi pays this part of the cost.",
payCancel:"Cancel. Your hand cannot cover this cost.",
payConfirm:"That covers the cost.",
payBack:"Take a card back. It is pitched only while the cost is unpaid, and this one is past it.",
boostYes:"Boost: most of what is left in your deck pays it off.",
boostNo:"Don't boost: too little of what is left in your deck pays it off.",
fuse:"Fuse it. Revealing the card costs you nothing.",
charge:"Charge your lowest-pitch card. It is worth the least as a resource.",
chargeColour:"Charge a COLOUR card. This card pays off for COLOUR.",
gateColour:"Charge a COLOUR card. A card in your hand only plays once a COLOUR card has gone into your soul this turn.",
gateKeep:"Pitch a different card. The card you are waiting to play, and the colour you need to charge, stay in your hand.",
grantKeep:"Pitch a different card. The attack this card pumps stays in your hand.",
gateFirst:"Lead with the attack your charge pumps. Pumped, it can take go again, and the card you are holding plays after it.",
chargeNone:"Don't charge. There is no card worth giving up.",
chargeMore:"Charge another Light card. It is not needed for what comes next, and every Light card charged adds power to your attacks this chain.",
chargeDone:"That is enough charging.",
split:"Play the half you can play right now.",
addPayNo:"Skip the extra cost. It isn't worth the cards.",
xvalMax:"Make X as big as you can pay for.",
discost:"Discard this card to pay the cost.",
abtarget:"Aim it at the best card it can reach. The target is named now, before the other seat can answer.",
soulcost:"Banish the soul card worth least as a resource. What counts is how many are in the soul, not which.",
boardcost:"Spend the Runechant that pays you back when it goes. A plain one keeps its damage for your next swing.",
usurp:"Usurp the Runechant that pays you back. A plain one would have dealt its damage on this swing.",
bancost:"Pay the extra cost from your graveyard. The card you play is printed stronger when it is paid.",
bancostNo:"Keep your graveyard. Every card that could pay would cost you life from the banished zone.",
arsenalBest:"Keep your biggest attack face down. It is the card you most want to lead with next turn.",
arsenalOther:"Keep it face down. It can be played from there.",
arsenalSkip:"Keep your hand. Nothing in it can be played from the arsenal.",
pitchKeep:"Leave them in the order you pitched them. They go under your deck, and the deck is long.",
blockGear:"Block with armour first. Equipment wears down instead of leaving your hand.",
blockLethal:"Block with everything. This hit would kill you.",
wallRxPlan:"Keep your hand. The defence reaction you hold stops this hit by itself.",
wallLiveKeep:"Take this hit. Any block now leaves a hand that cannot pay for a card on your turn.",
blockReach:"Block it all. You are low enough that one pump from their hand makes this hit lethal.",
blockHand:"Block with your best defender. This hit is too big to take.",
blockTight:"Block it. Even a small hit adds up for this hero, so it takes 2 at most.",
blockSpare:"Block with a spare card. Your next turn cannot spend a hand this big, so the extra card stops this whole hit for free.",
rxShort:"Hold the pump. Even with it the hit can't get past their blocks, so the card waits for an attack it can land.",
rxHold:"Hold it. Your blocks already stop this whole hit, so the card stays in your hand.",
rxDefend:"Play it now. It protects you from this attack.",
rxFit:"Play this one. It stops everything your blocks leave on its own, so no second card is needed.",
rxAttack:"React with your cheapest card to pump this attack.",
rxAbility:"Use the ability. It is printed for this window.",
rxBoo:"Use your hero ability now. Your defending action cards get stronger, and that stops damage this hit would deal.",
rxGaHeld:"Keep the piece. This attack already goes again, so its ability would buy nothing.",
keepsAP:"Play it before you attack. It keeps your action point.",
grantBeforeSwing:"Play it before you swing. It keeps your action point, and your weapon's swing takes what it gives.",
markFirst:"Discard it to mark them before you attack. It costs no action point, and your stealth attack on a marked hero hits harder and goes again if it lands.",
atkKeepsAP:"Lead with the attack that goes again. It keeps your action point.",
chargeFirst:"Swing the attack that lets you charge first. Your other cards are waiting on a charge.",
pumpedWeapon:"Swing the weapon. The charge pumped it.",
swingKeepsAP:"Swing the weapon first. It has go again, so you keep your action point for a card.",
grantSwing:"Swing the weapon. The card you just played pumps its next attack, so it hits harder than anything in your hand.",
auraPop:"Attack the aura. It is destroyed as soon as it is attacked, whatever the attack's power, and nobody can block it.",
allyTake:"Attack the ally. This swing kills it, and an attack on an ally can't be blocked.",
allyIn:"Send your ally in.",
biggestAttack:"Swing the biggest attack you can afford.",
effPower:"Swing the attack that hits hardest right now. Its bonus is already live, so it is bigger than the number printed on it.",
grantWait:"Swing the biggest attack you can afford, without the card that would pump it. Its cost can't be paid beside the attack's, so it stays in your hand.",
grantHold:"Keep the card that pumps your next attack. You can't pay for the attack it would pump this turn, and nothing else it does is within reach, so it waits.",
weapon:"Swing your weapon. It costs no card.",
resUnlock:"Spend the piece for its resource. It pays for an attack you are holding.",
lifeAtBest:"Gain the life now. The arcane damage you took this turn makes it the bigger gain.",
oppArsAmp:"Amp first: your arsenal card is about to go on their turn, and this adds 1 to its arcane damage.",
cloakPay:"Spend the piece first. It pays this cost, so the card you would have pitched stays in your hand for your own turn.",
oppIce:"Cast it from your arsenal now, on their turn: your hero adds a Frostbite of its own, so they pay for two plays instead of one.",
oppArs:"Cast your arsenal card now, on their turn: your hero lets it go at instant speed, so it lands early and your arsenal refills at the end of your turn.",
discardDraw:"Discard the ally for the draw. It still plays from your graveyard, so the card is free.",
gaNextTaker:"Play the card the go again is waiting for first. The attack still has its action point after.",
gaNextPiece:"Spend the piece for go again on the card you play next, so it does not end the turn before your attack.",
weaponPump:"Pump the weapon before it swings. The counters ride on this turn's swing.",
allyPump:"Pump the ally attack first. The ability has go again, so the attack still has its action point.",
tokenPiece:"Spend the piece for its token first. It has go again, so the action point is still yours to attack with.",
pieceRes:"Spend the piece for its resource first. It pays for this play, so the card you would pitch stays in hand.",
resUnlockWeapon:"Spend the piece for its resource. It pays for a swing of your weapon.",
gearAbility:"Use your equipment's ability. Nothing better is left to do.",
weaponAbility:"Use your weapon's ability. The weapon stays in play, and no other play is worth the action point.",
gearAmp:"Use your equipment's ability. You can pay for an arcane card to take its extra damage.",
heroAbility:"Use your hero's ability. Nothing better is left for the action point.",
flipFirst:"Turn your arsenal card face-up first. Your hero's bonus applies to it, so the attack you make with it hits harder.",
arenaPump:"Tap it. Your attack gets the extra damage for free.",
arenaDraw:"Cash it in. It draws a card for resources you already have floating, and it keeps your action point.",
arenaRes:"Break it open first. Its resources pay for what you are about to play, so no card has to be pitched.",
arenaAP:"Use it first. You hold more plays than action points, and it pays for itself.",
arcaneFirst:"Play your biggest arcane first.",
nonAttack:"Play the cheapest card you have left.",
optKeep:"Leave them on top in this order.",
soak:"Pay to soak only what the damage is worth.",
soakCard:"Take it. Soaking this would mean pitching a whole card to stop less than it is worth.",
payYes:"Pay it.",
payNo:"Don't pay. It isn't worth the cards.",
payNoPiece:"Don't pay. Keeping the piece is worth more than what destroying it buys.",
payGoAgain:"Destroy it. The attack goes again, and you have another attack to spend the action point on.",
firstOption:"Take the first option.",
traverseStay:"Stay on this face. Its first blood debt attack each turn keeps the action point.",
traverseBack:"Turn back over. Every Runechant you make digs a card into the banished zone again.",
lookFoe:"Look at their deck. You can't already know their next card, and now you will.",
lookOwn:"Look at your own deck. You already know their top card, so yours is the one worth seeing.",
allocAll:"Place every counter on your strongest piece.",
pickMin:"Choose this one.",
pickFree:"Take it. It costs you nothing.",
pickDone:"That is enough.",
declineOptional:"Decline. It is optional, and not worth it here.",
cyclePick:"Discard it to draw a fresh card. Same hand size, and a Gold on top.",
riderFirst:"Lead with the attack that can banish a card for go again. The card you banish still plays from your banished zone, so you get both swings.",
riderPick:"Banish it. It still plays from your banished zone, so it costs you no card, and the rider is free.",
energyPick:"Banish your biggest arcane you can still pay for. It plays as an instant this turn.",
energyBanish:"Spend your energy. A spell cast as an instant leaves your action point free.",
answer:"Answer it and play on.",
endTurn:"End your turn. Nothing worth doing is left.",
endTurnKeep:"End your turn. What you could still play is worth more held back than spent now.",
endTurnIdle:"End your turn. What you could still play or use would land nothing right now, so it stays where it is.",
laHit:"Start with this. Of every way to open, it lands the most damage by the end of your turn, after their blocks.",




laHitOver:"Start with this rather than PLAY. By the end of your turn this way lands about DMG more damage, after their blocks.",
laHitMore:"Start with this rather than PLAY. This way can land more damage by the end of your turn, but that rests on the cards they hold.",
laBoard:"Play this now. By the end of the turn it leaves your board stronger, and that is worth more than holding the card.",
laBoardFoe:"Play this now. By the end of the turn it leaves more of your debuffs on their hero, and that is worth more than holding the card.",
laBoardFoeSpend:"Play this now. It spends some of your equipment, but the debuffs it leaves on their hero are worth more by the end of the turn.",


laBoardFoeNamed:"Play this now. It ends the turn with DEBUFF on their hero, which the other way does not; that beats holding the card.",
laBoardFoeSpendNamed:"Play this now. It spends some equipment, but ends the turn with DEBUFF on their hero, which the other way does not.",



laBoardNamed:"Play this now. It ends the turn with BOARD in play, which the other way does not, and that is worth more than holding the card.",


laBoardEvenNamed:"Play this now. It ends the turn with BOARD in play, which the other way does not, and spends no more of your equipment.",
laBoardSpendNamed:"Play this now. It spends some of your equipment, but ends the turn with BOARD in play, which the other way does not.",
laBoardEven:"Play this now. It leaves more on the board by the end of the turn, and spends no more of your equipment than the other way.",
laBoardSpend:"Play this now. It spends some of your equipment, but what it puts on the board is worth more by the end of the turn.",
laSafe:"Start with this. Of every way to open, it costs you the least life by the end of your turn.",






laSpendRes:"Spend it now for RES toward this turn's costs. It works only once, but this way GAIN by the end of your turn.",
laOverAP:"Do this before GOCARD. Go-again cards usually come first, but this order GAIN by the end of your turn.",


laOverAPHeld:"Do this instead of leading with GOCARD. Go-again cards usually come first, but this way GAIN by the end of your turn.",


laOverAPRes:"Spend it now for RES, before GOCARD. It works only once and go-again cards usually go first, but this order GAIN by turn's end.",
laOverAPResHeld:"Spend it now for RES instead of leading with GOCARD. It works only once and go-again cards usually go first, but this way GAIN by turn's end.",
laKeep:"Start with this. By the end of your turn it keeps more cards in hand for their swing back.",





laKeepOver:"Do this instead of playing PLAY: it lands HOW keeps that card in your ZONE for their turn and your next.",
laKeepFirst:"Do this before PLAY. By the end of your turn this order keeps more cards in your hand for their swing back.",
laHold:"Stop here and keep the rest. Every card you could still play costs you more than it earns.",


laHoldPlay:"Hold PLAY and end your turn. Playing it adds only about DMG more damage; holding keeps KEPT ready for their turn.",
laHoldPlayEven:"Hold PLAY and end your turn. Playing it adds no extra damage over ending now; holding keeps KEPT ready for their turn.",
laHoldSwing:"Hold SWING and end your turn. Swung now, it costs you more cards than it costs them to block, and your hand is worth more as blocks on their turn.",
laBlock:"Block with this. Of every way to block, it leaves you best off over their turn and yours.",
laTake:"Take the rest of this hit. Over their turn and yours, the cards you keep are worth more than the life they would save.",

wallDone:"That is enough. Your blocks already stop this whole hit.",
wallTake:"Take this hit. A card you block with is one card less for your own turn.",
wallRest:"Take the rest of this hit. Another card in the way is one card less for your own turn.",
wallGear:"Take this hit. Armour wears down when it blocks, so keep it for a bigger one.",
wallNone:"Nothing you have left can block this hit.",
wallZero:"This attack has no power, so there is nothing to stop.",
pass:"Nothing you hold is worth playing right now."
};
const BY_TYPE={addPay:"addPayNo"};
function cardIn(sd,uid){
if(uid==null)return null;
const zones=[sd.hand||[],sd.arsenal?[sd.arsenal]:[],sd.gear||[],
(sd.board||[]).map(b=> b&&Object.assign({},b.card,{uid:b.uid})),
sd.grave||[],sd.banish||[],sd.soul||[]];
for(const z of zones)for(const c of z)if(c&&c.uid===uid)return c;
return null;
}
const nm=c=>(c&&c.name)||"it";
const short=n=> String(n||"").split(",")[0];

function lineOf(g,seat,a){
if(!a)return null;
const sd=g.sides[seat],c=cardIn(sd,a.uid),p=g.prompt;
const FROM={arsenal:" from your arsenal",grave:" from your graveyard",banish:" from your banished zone"};
switch(a.t){
case "play":{
const tg=a.target&&a.target !=="hero"?cardIn(g.sides[1 - seat],a.target):null;
return "Play " + nm(c)+(FROM[a.from]||"")+(tg?" at " + nm(tg):"");
}
case "activate":{
if(a.uid==="hpow")return "Use " + short(sd.name)+ "'s ability";
const b=(sd.board||[]).find(x=> x&&x.uid===a.uid);
if(b&&!J.boardAttackOf(g,seat,a.uid))return "Use " + nm(b.card);

const bp=!b&& /^bp/.test(String(a.uid))?(sd.board||[]).find(x=> x&&("bp" + x.uid)===a.uid):null;
if(bp)return "Use " + nm(bp.card)+ "'s ability";
if(b){const tg=a.target&&a.target !=="hero"?cardIn(g.sides[1 - seat],a.target):null;
return "Attack with " + nm(b.card)+(tg?" at " + nm(tg):"");}
const gp=String(a.uid).indexOf("gp")===0?cardIn(sd,Number(String(a.uid).slice(2)))||cardIn(sd,String(a.uid).slice(2)):null;
if(gp)return "Activate " + nm(gp);
if(a.from==="hand")return "Use " + nm(c)+ "'s ability from your hand";
const at=a.target&&a.target !=="hero"?cardIn(g.sides[1 - seat],a.target):null;
return(c&&c.power !=null?"Swing ":"Activate ")+ nm(c)+(at?" at " + nm(at):"");
}
case "defend":return "Block with " + nm(c);
case "arsenal":return a.uid !=null?"Put " + nm(c)+ " face down in your arsenal":"Leave your arsenal empty";
case "pitchOrder":return "Put your pitch under your deck in this order";
case "paySel":return "Pitch " + nm(c);
case "payConfirm":return "Pay";
case "payCancel":return "Cancel the payment";
case "boost":return a.yes?"Boost it":"Don't boost";
case "fuse":return a.uid !=null?"Reveal " + nm(c)+ " to fuse it":"Don't fuse";
case "charge":return a.uid !=null?"Charge " + nm(c)+ " into your soul":"Don't charge";
case "split":{
const pc=(J.pendingOf(g)||{}).card,halves=String((pc&&pc.name)||"").split(" // ");
if(a.half==="both")return "Meld both halves" +(pc?" of " + pc.name:"");
const h=halves[a.half===1?1:0];
return h&&halves.length===2?"Play " + h:"Play the " +(a.half===1?"second":"first")+ " half";
}
case "addPay":return a.yes?"Pay the extra cost":"Don't pay the extra cost";
case "xval":return "Make X " + a.x;
case "discost":return "Discard " + nm(c)+ " for the cost";
case "soulcost":return "Banish " + nm(c)+ " from the soul for the cost";
case "usurp":return "Usurp " + nm(c);
case "boardcost":return "Destroy " + nm(c)+ " for the cost";
case "bancost":return a.uid==null?"Don't pay the extra cost":"Banish " + nm(c)+ " for the cost";
case "abtarget":return "Aim it at " + nm(c);
case "promptSel":{const x=p&&((p.cards||[])[a.i]||(p.options||[])[a.i]);
return "Choose " +((x&&(x.name||x.label))||"it");}
case "promptChoose":return a.choice==="decline"?"Decline"
:a.choice==="pay"?"Pay":"Choose " +(((p&&p.options||[])[a.choice]||{}).label||"the first option");
case "promptConfirm":return p&&p.tag==="opt"?"Keep them in this order"
:p&&p.tag==="pay"?(p.choice==="decline"?"Don't pay":"Pay")
:p&&p.tag==="pick"&&!(p.sel||[]).length?"Choose none":"Confirm";
case "promptDecline":return "Decline";
case "endTurn":return "End your turn";
case "pass":return "Pass";
}
return a.t;
}








const EXPLAINED=typeof WeakMap==="function"?new WeakMap():null;
const explainKey=(seat,o)=>(o&&Object.keys(o).some(k=> k !=="search"))?null
:[seat,o&&o.search !=null?!!o.search:"-",LA.seats.join(","),LA.horizon,LA.budget,LA.budgetOwn,LA.mu,LA.margin,LA.dets,LA.stepCap,
LA.blocks,LA.blockN,LA.bMu,LA.bH].join("|");
function explain(g,seat,o){
const key=EXPLAINED&&g&&typeof g==="object"?explainKey(seat,o):null;
const memo=key&&EXPLAINED.get(g);
if(memo&&memo.has(key))return memo.get(key);
const e=explainNow(g,seat,o);
if(key){const m=memo||new Map();m.set(key,e);if(!memo)EXPLAINED.set(g,m);}
return e;
}

function laSwings(g,seat,a){
if(!a)return false;
if(a.t==="activate")return a.from==null&&J.abAttacks(g,seat,a.uid);
if(a.t !=="play")return false;
const e=J.effPowerNow(g,seat,a.uid,a.from);
return !!(e&&e.power > 0);
}


function laGoneTo(b,seat,uid){
const n=b&&b.end,sd=n&&n.sides&&n.sides[seat];
if(!sd||uid==null)return null;
const has=z=>[].concat(sd[z]||[]).some(c=> c&&c.uid===uid);
return has("hand")||has("arsenal")?"held":has("deck")||has("pitch")?"pitched":"played";
}

const OVERAP_GAIN={laHit:"lands more damage",laKeep:"keeps more cards in your hand",laSafe:"costs you less life",
laBoard:"leaves you a stronger board",laBoardEven:"leaves more on the board",laBoardFoe:"leaves more of your debuffs on their hero",

laBoardSpend:"spends more of your equipment to leave more on the board",
laBoardFoeSpend:"spends more of your equipment to leave more of your debuffs on their hero"};

function resWords(g,seat,uid){const n=J.abPieceResGain(g,seat,uid);return n > 0?n +(n===1?" resource":" resources"):"resources";}



function forAction(why,a){
if(!why||!a||a.t==="play")return why;
return why.replace(/^Play this now\./,"Do this now.").replace("holding the card","holding back");
}


function atWall(g,seat){
if(g.step !=="defend"||g.turnPlayer===seat||!g.sides[seat])return null;
const hit=(J.linkNow(g)||{}).power||(g.pend&&g.pend.total)||0,wall=wallNow(g.sides[seat],g,seat);
if(hit <=0)return "wallZero";
if(wall >=hit)return "wallDone";
const may=(J.moves(g,seat)||[]).filter(m=> m&&m.t==="defend"),worn=x=>(g.sides[seat].gear||[]).some(e=> e&&e.uid===x.uid);
return !may.length?"wallNone":may.every(worn)?"wallGear":wall > 0?"wallRest":"wallTake";
}
function explainNow(g,seat,o){
NOTE={tags:[]};
let a=null,n=null;
try{a=act(g,seat,o);}finally{n=NOTE;NOTE=null;}


const hit=a&&n.tags.find(t=> t[1]===a);

let key=n.stop||(a?((hit&&hit[0])||BY_TYPE[a.t]||null):null);


if(key==="endTurn"&&laCands(g,seat,null).some(x=> x.t !=="endTurn"))key="endTurnKeep";

if((key==="endTurn"||key==="endTurnKeep")&&n.idle)key="endTurnIdle";

if((key==="endTurn"||key==="endTurnKeep"||key==="grantWait")&&n.grantHold)key="grantHold";



const apTag=key&& /^la(Hit|Keep|Safe|Board)/.test(key)&&n.tags.find(t=> t[0]==="keepsAP"&&t[1]!==a);
let fill=null;
if(apTag){const ac=apTag[1]&&cardIn(g.sides[seat],apTag[1].uid);
const res=a&&a.t==="activate"&&a.from==null&&J.abPieceForRes(g,seat,a.uid);
const held=ac&& /^(held|pitched)$/.test(laGoneTo(n.la,seat,apTag[1].uid)||"");
fill={GOCARD:ac?nm(ac):"your go-again card",GAIN:OVERAP_GAIN[key]||"comes out ahead",RES:res?resWords(g,seat,a.uid):""};
key=res?(held?"laOverAPResHeld":"laOverAPRes"):(held?"laOverAPHeld":"laOverAP");}
else if(key&&OVERAP_GAIN[key]&&!/Spend$/.test(key)&&a&&a.t==="activate"&&a.from==null&&J.abPieceForRes(g,seat,a.uid)){
fill={GAIN:OVERAP_GAIN[key],RES:resWords(g,seat,a.uid)};key="laSpendRes";}


if(key==="laHold"&&n.la&&n.la.d&&n.la.d.cards > 0&&(n.la.d.dealt||0)>=0&&laSwings(g,seat,n.a0)){
const sc=cardIn(g.sides[seat],n.a0.uid);
fill={SWING:sc?nm(sc):"your attack"};key="laHoldSwing";}




else if(key==="laHold"&&n.la&&n.la.d&&n.a0&&n.a0.t !=="endTurn"){
const d=n.la.d,card=d.cards >=0.5,gear=(d.spent||0)<=-0.5,dmg=Math.round(-(d.dealt||0));
const pc=cardIn(g.sides[seat],n.a0.uid);
if((card||gear)&&pc){
fill={PLAY:(n.a0.t==="activate"?"off on ":"")+ nm(pc),DMG:String(dmg),KEPT:card&&gear?"a card in your hand and your equipment":card?"a card in your hand":"your equipment"};
key=dmg >=1?"laHoldPlay":"laHoldPlayEven";}}


if(key==="laKeep"&&n.la&&n.la.d&&n.a0&&n.a0.t==="play"&&a&&a.uid !==n.a0.uid){
const pc=cardIn(g.sides[seat],n.a0.uid),gone=laGoneTo(n.la,seat,n.a0.uid),dl=n.la.d.dealt||0;
if(pc&&gone==="held"){
const sd=n.la.end&&n.la.end.sides&&n.la.end.sides[seat];
const inArs=sd&&[].concat(sd.arsenal||[]).some(c=> c&&c.uid===n.a0.uid);
fill={PLAY:nm(pc),ZONE:inArs?"arsenal":"hand",
HOW:dl >=0.5?"more damage and":dl > -0.5?"as much damage and":"about " + Math.round(-dl)+ " less damage but"};
key="laKeepOver";}
else if(pc&&gone==="played"){fill={PLAY:nm(pc)};key="laKeepFirst";}}





if(!fill&&key==="laHit"&&n.la&&n.la.d&&n.a0&&n.a0.t !=="endTurn"&&a&&a.uid !==n.a0.uid&&(n.la.d.dealt||0)>=0.5){
const pc=cardIn(g.sides[seat],n.a0.uid);
if(pc){
const more=laHitMargins(g,seat,n.a0,a,LA.hitDeals,LA.dets),all=more&&[n.la.d.dealt].concat(more);
if(all&&all.every(x=> x >=0.5)){fill={PLAY:nm(pc),DMG:String(Math.max(1,Math.round(Math.min.apply(null,all))))};key="laHitOver";}
else{fill={PLAY:nm(pc)};key="laHitMore";}}}


if(!fill&& /^laBoard(|Even|Spend)$/.test(key||"")&&n.la&&n.la.end&&n.la.end0){
const names=e=>((e.sides&&e.sides[seat]&&e.sides[seat].board)||[]).map(b=> b&&b.card&&b.card.name).filter(Boolean);
const left=names(n.la.end0),extra=[];
for(const x of names(n.la.end)){const i=left.indexOf(x);if(i >=0)left.splice(i,1);else if(extra.indexOf(x)< 0)extra.push(x);}
if(extra.length){fill={BOARD:extra.length===1?extra[0]:extra.length===2?extra.join(" and "):extra[0]+ ", " + extra[1]+ " and more"};
key=key==="laBoard"?"laBoardNamed":key==="laBoardEven"?"laBoardEvenNamed":"laBoardSpendNamed";}}


if(!fill&& /^laBoardFoe(|Spend)$/.test(key||"")&&n.la&&n.la.end&&n.la.end0){
const foe=1 - seat,names=e=>((e.sides&&e.sides[foe]&&e.sides[foe].board)||[])
.filter(b=> b&&b.card&&b.madeBy===seat).map(b=> b.card.name).filter(Boolean);
const left=names(n.la.end0),extra=[];
for(const x of names(n.la.end)){const i=left.indexOf(x);if(i >=0)left.splice(i,1);else if(extra.indexOf(x)< 0)extra.push(x);}
if(extra.length){fill={DEBUFF:extra.length===1?extra[0]:extra.length===2?extra.join(" and "):extra[0]+ ", " + extra[1]+ " and more"};
key=key==="laBoardFoe"?"laBoardFoeNamed":"laBoardFoeSpendNamed";}}

if(!a||a.t==="pass"){if(n.rxPlan)key="wallRxPlan";}

if(!a||a.t==="pass"){if(n.liveKeep)key="wallLiveKeep";}
if(key==="pass")key=atWall(g,seat)||key;
if(fill)return{action:a,key,why:forAction(CALL_WHY[key],a).replace(/GOCARD|GAIN|SWING|PLAY|DMG|KEPT|HOW|ZONE|BOARD|DEBUFF|RES/g,w=> fill[w]),line:lineOf(g,seat,a)};
return{action:a,key,why:key?(CALL_WHY[key]?(key==="chargeColour"||key==="gateColour"?CALL_WHY[key].replace(/COLOUR/g,["","red","yellow","blue"][key==="gateColour"?J.gateColourWanted(g,seat):J.chargePitchWanted(g)]||"matching"):forAction(CALL_WHY[key],a)):null):null,line:key !=="laTake"?lineOf(g,seat,a):(wallOf(g.sides[seat])> 0?"Don't block any more":"Don't block")};
}

return{DEFAULTS,seatCfg,act,actBase,LA,laMask,laCands,laEval,laWhy,laHitMargins,boardVal,explain,moveLine:lineOf,costOf,CALL_WHY,run,pitchPick,nextBlocker,offence,wallOf,wallNow,affordableWithin};
});
