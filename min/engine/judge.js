


















































































(function(root,factory){
if(typeof module==="object"&&module.exports)
module.exports=factory(require("./priority.js"),require("./sides.js"),require("./rng.js"),
require("./parser.js"),require("./game.js"),require("./types.js"),
require("./effects.js"),require("./cards.js"),require("./prompts.js"),
require("./build.js"),require("./view.js"));
else root.DawnJudge=factory(root.DawnPriority,root.DawnSides,root.DawnRNG,
root.DawnParser,root.DawnGame,root.DawnTypes,
root.DawnEffects,root.DawnCards,root.DawnPrompts,
root.DawnBuild,root.DawnView);







})(typeof self!=="undefined"?self:this,function(P,S,RNG,PR,GM,TY,E,C,PM,BD,VW){

const{effCost,fxParse}=PR;
const{gearDef,gearBlockApply}=GM;
















const isAttack=c=> TY.isAttack(c);

const abWindow=ab=> PR.abWindow(ab);

































function abCostWhy(sd,ab,ctx){




const _sc=PR.abSoulCost(ab);
if(_sc&&(sd.soul||[]).length < _sc)
return ab.name + " costs " + _sc + " from the soul, and " + GM.sv(sd,"hold")
+ " " +(sd.soul||[]).length;
if(PR.abFlipUp(ab)){
const _fg=(sd.gear||[]).find(x=> x.uid===ab._flipGear);
if(!_fg||!_fg._faceDown)
return ab.name + " costs turning it face-up, and it is already face-up";
}
const _dn=PR.abDestroyBoard(ab);
if(_dn&&!PR.boardEntryNamed(sd,_dn))
return ab.name + " costs a " + _dn + ", and " + sd.name + " controls none";














const _ch=PR.abChiCost(ab);
if(_ch&&PR.chiCeiling(sd,null)< _ch)
return ab.name + " costs " + _ch + " Chi, and " + sd.name + " can reach "
+ PR.chiCeiling(sd,null)+ " — only a Chi pays a Chi cost";















const _dc=PR.abDiscardCost(ab);
if(_dc&&!PR.handFree(sd).some(PM.promptFilter(_dc)))
{




const _sub=ab._discardSubject||"card";
return ab.name + " costs " +(/^[aeiou]/i.test(_sub)?"an ":"a ")+ _sub
+ " discarded, and " + GM.sv(sd,"hold")+ " none";
}


















{const _g=PR.abCtrGateFails(sd,ab);
if(_g)return ab.name.replace(/ — ability$/,"")
+ " already carries a " + _g + " counter — its ability does nothing while it does";}


{const _an=E.arsNoOpWhy(sd,ab,PR.effCost(ab,sd,ctx));if(_an)return _an;}

























const _pk=PR.abPickBound(sd,ab,ctx);
if(_pk&&!PM.promptPickAskable(PM.promptPickPool(sd,_pk),_pk)){
const _zw=PM.promptZoneWord(_pk.zone||"hand");
if(_pk.xOf&&PM.promptPickAskable(PM.promptPickPool(sd,PR.abPickSpec(ab)),PR.abPickSpec(ab)))
return ab.name + ": nothing in " + GM.sp(sd)+ " " + _zw
+ " has a cost X that " + sd.name + " can pay " +(ab._xPips||0)+ " times";
return _pk.filters
?ab.name + " needs BOTH its targets, and " + GM.sp(sd)+ " " + _zw
+ " cannot supply them"
:ab.name + " has nothing to choose in " + GM.sp(sd)+ " " + _zw;
}
return null;
}
function rxTargetWhy(g,sd,ab,want,seat){







if(want !=="attack-reaction")return E.playTargetWhy(g,ab,seat);








{const jb=PR.fxParse(ab).daggerJab;
if(jb&&!E.jabTargets(sd,jb.filter,(g.pend&&g.pend.card||{}).uid).length)
return ab.name + " targets a " + jb.sub + " off the active chain link, and "
+ sd.name + " controls none";}


return E.rxNoTargetWhy(g,ab,declaredWall(g,P.other(seat)).defenders);
}




const ACTIONS=[
"play",
"activate",
"paySel",
"payConfirm",
"payCancel",
"boost",
"fuse",
"charge",
"addPay",
"split",
"xval",
"discost",
"soulcost",
"boardcost",
"abtarget",
"usurp",
"bancost",
"defend",
"pass",
"arsenal",
"endTurn",
"concede",
"timeout",
"pitchOrder",






"promptSel",
"promptChoose",
"promptConfirm",
"promptDecline",







"promptTakeBack",
"promptMove"
];











const PENDING_KINDS=["pay","boost","addPay","split","fuse","charge","xval","discost","soulcost","boardcost","abtarget","usurp","bancost"];
const PROMPT_ACTIONS=["promptSel","promptChoose","promptConfirm","promptDecline",
"promptTakeBack","promptMove"];





const actorOf=g=> g.actor !=null?g.actor:g.turnPlayer;
const act=g=> g.sides[actorOf(g)];
const foe=g=> g.sides[P.other(actorOf(g))];
const at=(g,i)=> g.sides[i];
const put=(g,i,o)=> S.withSide(g,i,o);




const bAct=g=>(g.builds||[])[actorOf(g)]||{};
const bOf=(g,i)=>(g.builds||[])[i]||{};

const LOG_KEEP=40;
const say=(g,msg)=> msg==null?g:({...g,
log:[msg,...(g.log||[])].slice(0,LOG_KEEP),
feed:[...(g.feed||[]),msg]});







const find=(zone,uid)=> Array.isArray(zone)?zone.findIndex(c=> c&&c.uid===uid):-1;





function mint(g,tag){
const n=(g.tokSeq||0)+ 1;
return{g:{...g,tokSeq:n},uid:tag + n};
}














const toGrave=(g,i,cards)=> put(g,i,s=>({...s,
grave:[...cards.filter(c=> !PR.ceasesToExist(c)).map(c=>({...PR.offArenaFace(c),_gy:g.turn})),
...(s.grave||[])]}));



















































let _db=null;


function setDb(db){_db=db||null;return _db;}






let _empty=null;
const getDb=()=> _db||(_empty||(_empty=C.buildMaps([])));








const mutAt=(n,i)=>{n.sides=n.sides.slice();n.sides[i]={...n.sides[i]};return n.sides[i];};





const RUNE_ENTRY={name:"Runechant",p:0,code:null,q:1};
function runeCard(){
const rec=C.resolveEntry(getDb(),RUNE_ENTRY);
return(rec&&rec.resolved)?rec:null;
}











function openPrompt(g){
const q=g.promptQ||[];
if(!q.length)return q===g.promptQ&&!g.prompt?g:{...g,prompt:null,promptQ:[]};
const[p,...rest]=q;
const live=PM.buildPrompt(g,p);
if(!live){

const lapse=PM.promptLapse(g,p);
if(lapse)return withEffects({...g,promptQ:rest},(fx,s)=> fx.applyAnswer(s,lapse));

{const why=PM.promptLapseLine(g,p);if(why)g=say(g,why);}
return openPrompt({...g,promptQ:rest});
}



const forced=PM.promptForcedSel(live);
if(forced)return withEffects({...g,promptQ:rest},(fx,s)=> fx.applyAnswer(s,{...live,sel:forced}));


if(live.veiled&&VW&&g.lean&&g.viewSeat !=null&&g.viewSeat !==(live.side||0))
return{...g,promptQ:rest,prompt:VW.veilPrompt(live)};
return{...g,promptQ:rest,prompt:live};
}


































const freePick=p=>{
if(!p||p.filters||(p.cost||0)> 0||p.discard||p.maxAll||p.zone==null)return null;
if(["grave","deck","banish"].indexOf(p.zone)>=0&&(p.to==="hand"||p.to==="banish"))return "dead";
if(p.zone==="hand"&&p.to==null)return "rev";
if(p.zone==="hand"&&p.to==="arsenal")return "ars";



if(p.zone==="deck"&&p.to==="arena")return "put";
return null;
};







const cyclePick=(g,seat)=>{
const p=g&&g.prompt;
if(!p||p.tag !=="pick"||(p.side||0)!==seat||p.zone !=="hand"||p.to !=="grave")return -1;
if(!p.discard||!p.discard.self||(p.max||0)!==1||p.filters||(p.cost||0)> 0||(p.sel||[]).length)return -1;
const draws=(p.ops||[]).reduce((a,op)=> a +(op&&op[0]==="draw"?(+op[1]||0):0),0);
const cs=p.cards||[];
if(draws < 1||!cs.length)return -1;
let best=0;
for(let i=1;i < cs.length;i++){
const a=cs[i],c=cs[best];
const pa=(a&&a.power)||0,pc=(c&&c.power)||0;
if(pa < pc||(pa===pc&&String(a.uid)< String(c.uid)))best=i;
}
return best;
};










const riderPick=(g,seat)=>{
const p=g&&g.prompt;
if(!p||p.tag !=="pick"||(p.side||0)!==seat||p.zone !=="hand"||p.to !=="banish")return -1;
if(!p.classRider||(p.max||0)< 1||p.filters||(p.cost||0)> 0||p.discard||(p.sel||[]).length)return -1;
const rs=[].concat(p.classRider),cs=p.cards||[];
let best=-1,bn=0;
for(let i=0;i < cs.length;i++){
const c=cs[i];
if(!c||!PR.fxParse(c).fromBan)continue;
const n=rs.filter(r=> r&&r.cls&&PM.promptFilter({ty:r.cls})(c)).length;
if(n < 1)continue;
if(best < 0){best=i;bn=n;continue;}
const b=cs[best],ca=c.cost||0,cb=b.cost||0;
if(n > bn||(n===bn&&(ca < cb||(ca===cb&&String(c.uid)< String(b.uid))))){best=i;bn=n;}
}
return best;
};







const riderLead=(g,seat,uid,from)=>{
const sd=at(g,seat);
if(!sd||(from !=="hand"&&from !=="arsenal"))return false;
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
const oc=c&&PR.fxParse(c).optCost;
if(!oc||oc.kind !=="banish"||oc.zone !=="hand"||!oc.classRiders)return false;
const gaCls=[].concat(oc.classRiders).filter(r=> r&&r.cls&&(r.ops||[]).some(op=> op&&op[0]==="ga")).map(r=> r.cls);
if(!gaCls.length)return false;
const hand=(sd.hand||[]).filter(x=> x&&x.uid !==uid);
return hand.some(b=>{
if(!PR.fxParse(b).fromBan||!gaCls.some(k=> PM.promptFilter({ty:k})(b)))return false;
const pitch=hand.reduce((a,x)=> a +(x.uid===b.uid?0:(+x.pitch||0)),0);
return effCost(c,sd,PR.costCtx(g,seat))+ effCost(b,sd,PR.costCtx(g,seat))<=(sd.res||0)+ pitch;
});
};






function sheetReachWhy(g,p){
const need=p.tag==="soak"?(p.sel||[]).reduce((a,i)=> a +(((p.options||[])[i]||{}).cost||0),0)
:p.tag==="pay"&&p.choice==="pay"?(p.cost||0):0;
if(need <=0)return null;
const sd=at(g,p.side||0),hand=sd.hand||[];
if(hand.some(c=> c&& /^\?/.test(String(c.uid))))return null;
const reach=(sd.res||0)+ hand.reduce((a,c)=> a +((c&&c.pitch)||0),0);
return reach >=need?null:sd.name + " cannot reach " + need + " (only " + reach + " from pool and hand)";
}










const sealable=(g,a,seat)=> !!(a&&a.t==="promptConfirm"&&g&&g.prompt&&(g.prompt.side||0)===seat);





const arsSlot=(g,a,seat)=>{
if(!a||a.t !=="arsenal"||a.heave||a.uid==null||!g)return null;
const i=find(at(g,seat).hand||[],a.uid);
return i < 0?null:{t:"arsenal",slot:i};
};
const arsUid=(g,a,seat)=> a.slot==null?a.uid:(((at(g,seat).hand||[])[a.slot])||{}).uid;
function seal(g,a,seat){
const ars=arsSlot(g,a,seat);
if(ars)return ars;
if(!sealable(g,a,seat))return a;
const p=g.prompt,out={...a};
delete out.cards;delete out.pitch;
const picked=(p.sel||[]).map(i=>(p.cards||[])[i]).filter(Boolean);


if(Array.isArray(p.cards)&&picked.length&&!picked.some(c=> /^\?/.test(String(c.uid))))out.cards=picked.map(c=> c.uid);
const r=reduce(g,out,seat);
if(!r.error){
const before=new Set((at(g,seat).pitch||[]).map(c=> String(c.uid)));
const fresh=(at(r.state,seat).pitch||[]).filter(c=> c&&!before.has(String(c.uid))
&&(at(g,seat).hand||[]).some(h=> h&&String(h.uid)===String(c.uid)));
if(fresh.length)out.pitch=fresh.map(c=> c.uid);
}
return out;
}


function sealWhy(g,a){
const p=g.prompt;
if(a.pitch !=null&&(!Array.isArray(a.pitch)||a.pitch.some(u=> u==null||typeof u==="object")))return "the sealed pitch is not a list of cards";
if(a.cards==null)return null;

if(g.lean&&p.veiled&&p.cards==null)return Array.isArray(a.cards)&&a.cards.every(u=> u !=null&&typeof u !=="object")?null:"the sealed answer is not a list of cards";
const sel=p.sel||[];
if(!Array.isArray(a.cards)||a.cards.length !==sel.length)return "the sealed answer names " +(Array.isArray(a.cards)?a.cards.length:0)+ " cards for " + sel.length + " picks";
for(let k=0;k < sel.length;k++){
const c=(p.cards||[])[sel[k]];
if(!c)return "the sealed answer names a card the sheet does not hold";
if(String(c.uid)===String(a.cards[k]))continue;
if(g.lean&&c.hidden===true&& /^\?/.test(String(c.uid)))continue;
return "the sealed answer names a card the sheet does not hold";
}
return null;
}


function unseal(g,a){
const p0=g.prompt;



if(g.lean&&p0&&p0.veiled&&p0.cards==null){
const sd=at(g,p0.side||0),zone=p0.zone||"hand",used=new Set(),cards=[];
for(const u of(Array.isArray(a.cards)?a.cards:[])){
const pool=(sd[zone]||[]).filter(c=> c&&!used.has(String(c.uid)));
const c=pool.find(x=> String(x.uid)===String(u))||pool.find(x=> x.hidden===true&& /^\?/.test(String(x.uid)));
if(c){used.add(String(c.uid));cards.push(c);}
}
return{...g,prompt:{...p0,cards,sel:cards.map((_,i)=> i),min:0,max:cards.length,optional:true}};
}
if(!g.lean||!Array.isArray(a.cards))return g;
const p=g.prompt,sd=at(g,p.side||0),cards=(p.cards||[]).slice();
const find=u=>["hand","deck","pitch","grave","banish","soul"].reduce((f,z)=> f||(sd[z]||[]).find(c=> c&&String(c.uid)===String(u)),null)
||(sd.arsenal&&String(sd.arsenal.uid)===String(u)?sd.arsenal:null);
let hit=false;
(p.sel||[]).forEach((i,k)=>{const c=cards[i];if(c&&c.hidden===true&&String(c.uid)!==String(a.cards[k])){const r=find(a.cards[k]);if(r){cards[i]=r;hit=true;}}});




const used=new Set(cards.map(c=> c&&String(c.uid)));
(p.sel||[]).forEach(i=>{const c=cards[i];if(!c||c.hidden !==true||!/^\?\dx$/.test(String(c.uid))||!p.zone)return;
const r=(p.zone==="arsenal"?[sd.arsenal]:(sd[p.zone]||[])).find(x=> x&&x.hidden===true&& /^\?/.test(String(x.uid))&&!used.has(String(x.uid)));
if(r){used.add(String(r.uid));cards[i]=r;hit=true;}});
return hit?{...g,prompt:{...p,cards}}:g;
}







function reveals(g,a,seat){
if(!a||!VW||!g||g.viewSeat !=null)return a;
const out={...a};delete out.rv;
const r=reduce(g,out,seat);
if(r.error)return a;
const rv=VW.revealsOf(g,r.state);
if(rv.length)out.rv=rv;
return out;
}




function ownReveals(g,a,seat){
if(!a||!VW||!g||g.viewSeat==null)return[];


const u=unreveal(g,a),r=PM.leanScope(()=> reduceBody(u,a,seat));
return r.error?[]:VW.revealsOf(g,r.state,g.viewSeat);
}
function revealWhy(g,a){
if(a.rv==null)return null;
if(!Array.isArray(a.rv))return "the reveal is not a list of cards";
for(const r of a.rv){
if(!r||(r.owner !==0&&r.owner !==1)||!r.card||r.card.uid==null)return "the reveal names no card";
if(g.viewSeat !=null)continue;
const sd=at(g,r.owner),c=r.zone==="arsenal"?sd.arsenal:(sd[r.zone]||[])[r.i];
if(!c||String(c.uid)!==String(r.card.uid))return "the reveal names a card that is not at its slot";
}
return null;
}
function unreveal(g,a){
if(!a||g.viewSeat==null||!VW)return g;
let n=g;
for(const r of(Array.isArray(a.rv)?a.rv:[]))if(r&&r.owner !==g.viewSeat&&r.card){
const sd=at(n,r.owner),c=r.zone==="arsenal"?sd.arsenal:(sd[r.zone]||[])[r.i];
if(c&&VW.isPh(c))n=VW.reveal(n,r);


else if(c&&r.zone==="deck"&&String(c.uid)!==String(r.card.uid)){
const d=(sd.deck||[]).slice(),k=d.findIndex(x=> x&&String(x.uid)===String(r.card.uid));
if(k >=0){d[k]=c;d[r.i]=r.card;const sides=n.sides.slice();sides[r.owner]={...sd,deck:d};n={...n,sides};}
}
}



const op=n.prompt;
if(op&&op.tag==="opt"&&op.side !==g.viewSeat&&Array.isArray(op.cards)&&op.cards.some(c=> c&& /^\?\dx$/.test(String(c.uid)))){
const dk=(at(n,op.side).deck||[]);
if(dk.length >=op.cards.length)n={...n,prompt:{...op,cards:op.cards.map((c,i)=> c&& /^\?\dx$/.test(String(c.uid))?dk[i]:c)}};
}

const p=n.pending,car=p&&p.seat !==g.viewSeat?"?" + p.seat + "x":null;
if(car&&a.uid !=null){
for(const f of["uids","picked"]){
const l=p[f];
if(!Array.isArray(l)||l.some(u=> String(u)===String(a.uid)))continue;
const k=l.findIndex(u=> String(u)===car);
if(k >=0){n={...n,pending:{...n.pending,[f]:l.map((u,j)=> j===k?a.uid:u)}};break;}
}
}
return n;
}
function autoAnswer(g,o){
const p=g&&g.prompt;
if(!p)return null;
const sd=at(g,p.side||0);
if(p.tag==="soak"){

const want=E.soakPolicy(p,sd,o&&o.cardPrice?{cardPrice:true}:null);
for(let i=0;i <(p.options||[]).length;i++)
if(want.indexOf(i)>=0&&(p.sel||[]).indexOf(i)< 0)return{t:"promptSel",i};
return{t:"promptConfirm"};
}
if(p.tag==="pay")
return p.choice==null
?{t:"promptChoose",choice:E.payPolicy(p,sd)?"pay":"decline"}
:{t:"promptConfirm"};
if(p.tag==="modal")return p.choice==null?{t:"promptChoose",choice:0}:{t:"promptConfirm"};

if(p.tag==="target")return p.choice==null?{t:"promptChoose",choice:0}:{t:"promptConfirm"};
if(p.tag==="pick"){
















if(E.victimPick(p,g)){
const want=PM.promptDiscardDefault(p);
for(const i of want)if((p.sel||[]).indexOf(i)< 0)return{t:"promptSel",i};
return{t:"promptConfirm"};
}
if(p.filters){
const want=PM.promptMatchAssign(p.cards||[],p.filters);
if(want)for(const ci of want)
if((p.sel||[]).indexOf(ci)< 0)return{t:"promptSel",i:ci};
}else if((p.sel||[]).length <(p.min||0)){
for(let i=0;i <(p.cards||[]).length;i++)
if((p.sel||[]).indexOf(i)< 0)return{t:"promptSel",i};
}else if(!(p.sel||[]).length){
const k=freePick(p),cs=p.cards||[];
if(k&&cs.length){
let best=0;
for(let i=1;i < cs.length;i++){
const a=cs[i],c=cs[best];
const pa=a.power||0,pc=c.power||0;
if(pa > pc||(pa===pc&&String(a.uid)< String(c.uid)))best=i;
}
return{t:"promptSel",i:best};
}
}
return{t:"promptConfirm"};
}


















if(p.tag==="alloc"){
const sel=p.sel||[],cards=p.cards||[];
if(sel.length >=(p.max||0)||!cards.length)return{t:"promptConfirm"};
let best=0;
for(let i=1;i < cards.length;i++){
const a=cards[i],c=cards[best];
const pa=a.power||0,pc=c.power||0;
if(pa > pc||(pa===pc&&(a.uid||0)<(c.uid||0)))best=i;
}
return{t:"promptSel",i:best};
}
return{t:"promptConfirm"};
}




function effectsFor(g){
const cell={n:g.tokSeq||0};
return{fx:E.makeEffects(buildCtx(()=> cell)),cell};
}







let _curCell=null,_fxMemo=null;
function sharedFx(){
const db=getDb();
if(!_fxMemo||_fxMemo.db !==db)_fxMemo={db,fx:E.makeEffects(buildCtx(()=> _curCell))};
return _fxMemo.fx;
}
function withFx(g,body){
const fx=sharedFx(),prev=_curCell,cell={n:g.tokSeq||0};
_curCell=cell;
try{return body(fx,cell);}
finally{_curCell=prev;}
}
function buildCtx(cellOf){





const stamp=(turn,cards,disc)=> cards
.filter(c=> c&&!PR.ceasesToExist(c))
.map(PR.offArenaFace)
.map(c=> disc?{...c,_gy:turn,_disc:true}:{...c,_gy:turn});
const ctx={
L:say,
act,foe,actorOf,bAct,
bFoe:g2=> bOf(g2,P.other(actorOf(g2))),
actMut:n=> mutAt(n,actorOf(n)),
foeMut:n=> mutAt(n,P.other(actorOf(n))),
db:getDb(),
gy:(turn,...cards)=> stamp(turn,cards,false),
gyDisc:(turn,...cards)=> stamp(turn,cards,true),




had6ThisTurn:E.had6ThisTurn,
mkRune:(g2,count)=>{
if(!(count > 0))return g2;
const tok=runeCard();
if(!tok)return say(g2,"Runechant: the token is not in the card database — none created.");
let n=GM.addRunechants(g2,actorOf(g2),count,tok,()=> ++cellOf().n);
const h=mutAt(n,actorOf(n));

h.hist={...h.hist,made:(h.hist.made||0)+ count,aura:(h.hist.aura||0)+ count};
return n;
},
openPrompt,
askWard:true,
tokSeq:()=> ++cellOf().n,
typeAbbr:GM.typeAbbr,
winCheck:g2=> winCheck(g2)
};
return ctx;
}




function withEffects(g,body){
return withFx(g,(fx,cell)=> settleOut(g,cell,body(fx,{...g})));
}
function settleOut(g,cell,out){
if(out==null)return g;
const back=s=> s.tokSeq===cell.n?s:{...s,tokSeq:cell.n};



return out.game?{...out,game:back(out.game)}:back(out);
}













function newMatch(o){
o=o||{};
const builds=o.builds||[];
const first=o.first !=null?o.first:0;

const sides=[0,1].map(i=>{
const b=builds[i]||{};
const int=b.int !=null?b.int:4;


return E.placeStartItem(S.makeSide({
id:i,
name:(o.names&&o.names[i])||("Seat " + i),

askPitch:!!(o.askPitch&&o.askPitch[i]),








hero:b.HZOOM?b.HZOOM.name:null,
heroKey:(o.heroKeys&&o.heroKeys[i])||null,
hp:b.hp !=null?b.hp:20,maxHp:b.hp !=null?b.hp:20,
int,baseInt:int,
deck:(b.deck||[]).slice(int),
hand:(b.deck||[]).slice(0,int),
gear:b.gear||[],
board:[],




grave:b.startGrave?[b.startGrave]:[],
shuf:b.shuf||null
}),b.startItem);
});





















const slimPr=pr=> Object.fromEntries(Object.keys(pr).map(k=>
[k,k==="_first"?pr[k]:BD.isBackImg(pr[k])?"_BACK.webp":""]));



const rulesBuild=b=>{const{deck,gear,startGrave,shuf,...rest}=b||{};
rest.startGrave=null;
if(rest.heroRec&&rest.heroRec.prs){const{prs,...hr}=rest.heroRec;rest.heroRec=hr;}
if(rest.heroRec&&rest.heroRec.pr)rest.heroRec={...rest.heroRec,pr:slimPr(rest.heroRec.pr)};
return rest;};

let g=S.makeGame({sides,firstPlayer:first,rng:o.rng,seed:o.seed});
g={...g,builds:builds.map(rulesBuild),tokSeq:o.tokSeq||0,actor:first};
g=say(g,at(g,first).name + " takes the first turn.");


return P.toPhase(g,"action");
}












const pendingOf=g=> g.pending||null;
const blockedBy=(g,seat)=>{
const p=pendingOf(g);
if(!p)return null;
return p.seat===seat?null:at(g,p.seat).name + " is mid-decision";
};









const waitingOn=g=>{
if(!g||g.over)return null;
const p=pendingOf(g);
if(p&&(p.seat===0||p.seat===1))return p.seat;
if(g.prompt){const s=g.prompt.side||0;return s===1?1:0;}
if(g.phase==="end"&&(g.arsenalFor===0||g.arsenalFor===1))return g.arsenalFor;
if(g.phase==="end"&&(g.pitchFor===0||g.pitchFor===1))return g.pitchFor;
const h=P.holder(g);
return h===0||h===1?h:null;
};







const PENDING_NO={
pay:()=>[{t:"payCancel"}],abtarget:()=>[{t:"payCancel"}],
boost:()=>[{t:"boost",yes:false}],addPay:()=>[{t:"addPay",yes:false}],
fuse:()=>[{t:"fuse",uid:null}],charge:()=>[{t:"charge",uid:null}],
bancost:()=>[{t:"bancost",uid:null}],
split:()=>[0,1,"both"].map(half=>({t:"split",half})),
xval:()=>[{t:"xval",x:0}],
discost:p=>(p.uids||[]).map(uid=>({t:"discost",uid})),
soulcost:p=>(p.uids||[]).map(uid=>({t:"soulcost",uid})),
boardcost:p=>(p.uids||[]).map(uid=>({t:"boardcost",uid})),
usurp:p=>(p.uids||[]).map(uid=>({t:"usurp",uid}))
};
function promptNo(p){
const sel=p.sel||[],done={t:"promptConfirm"};
if(p.tag==="pay")return p.choice==="decline"?done:{t:"promptChoose",choice:"decline"};
if(p.tag==="modal"||p.tag==="target"){
const want=p.tag==="modal"&&p.optional?"decline":p.choice==null?0:p.choice;
return p.choice===want?done:{t:"promptChoose",choice:want};
}

if(p.tag==="soak")return sel.length?{t:"promptSel",i:sel[0]}:done;
if(p.tag==="alloc")return sel.length?{t:"promptDecline"}:done;
if(p.tag==="pick"){
const cards=p.cards||[],min=p.min||0;
const want=p.filters?PM.promptMatchAssign(cards,p.filters)||[]:null;
const extra=want?sel.find(i=> want.indexOf(i)< 0):sel.length > min?sel[sel.length - 1]:undefined;
if(extra !==undefined)return{t:"promptSel",i:extra};
const need=want?want.find(i=> sel.indexOf(i)< 0):sel.length < min?cards.findIndex((c,i)=> sel.indexOf(i)< 0):undefined;
return need !==undefined&&need >=0?{t:"promptSel",i:need}:done;
}
return done;
}
function defaultFor(g,seat){
if(waitingOn(g)!==seat||seat==null)return null;
const first=list=> list.find(a=> legal(g,a,seat)===null)||null;
const p=pendingOf(g);
if(p)return first((PENDING_NO[p.kind]||(()=>[]))(p));
if(g.prompt)return first([promptNo(g.prompt)]);
if(g.phase==="end"&&g.arsenalFor===seat)return first([{t:"arsenal",uid:null}]);
if(g.phase==="end"&&g.pitchFor===seat)return first([{t:"pitchOrder",uids:(at(g,seat).pitch||[]).map(c=> c.uid)}]);
return first([{t:"endTurn"},{t:"pass"}]);
}


















function raiseHint(g,sd,seat,piece){
if(g&&g._raiseHint)return "";
const outs=[];
for(const x of(sd.gear||[])){
if(!x||x===piece||x.destroyed||!x.powCard)continue;
const ops=(PR.fxParse(x.powCard).ops||[]);
if(!ops.some(o=> o&&o[0]==="res"&&o[1]> 0))continue;
const why=legal({...g,_raiseHint:true},{t:"activate",uid:"gp" + x.uid},seat);
if(!why)outs.push(x.name);
}
return outs.length?" yet — " + outs.join(" or ")+ " can gain a resource first":"";
}


function legal(g,a,seat){return g&&g.lean?PM.leanScope(()=> legalBody(g,a,seat)):legalBody(g,a,seat);}
function legalBody(g,a,seat){
if(!g||!a)return "no action";
if(g.over)return "the game is over";
if(seat !==0&&seat !==1)return "no such seat";
if(ACTIONS.indexOf(a.t)< 0)return "unknown action: " + a.t;
if(a.t==="concede"||a.t==="timeout")return null;
{const w=revealWhy(g,a);if(w)return w;}








if(a.t==="pitchOrder"){
if(g.phase !=="end"||g.pitchFor !==seat)return "the pitch zone is put in order at the end of the turn, when it goes under the deck";
const pz=at(g,seat).pitch||[],u=a.uids;
if(!Array.isArray(u)||u.length !==pz.length)return "name every card in your pitch zone once";
const key=xs=> xs.map(String).sort().join("|");
if(key(u)!==key(pz.map(c=> c&&c.uid)))return "name every card in your pitch zone once";
return null;
}
if(g.phase==="end"&&(g.pitchFor===0||g.pitchFor===1))
return g.pitchFor===seat?"put your pitch zone in order first":at(g,g.pitchFor).name + " is putting their pitch zone in order";

const busy=blockedBy(g,seat);
if(busy)return busy;






if(g.prompt){
if(PROMPT_ACTIONS.indexOf(a.t)< 0)
return at(g,g.prompt.side||0).name + " is answering " +(g.prompt.src||"a prompt");
if(seat !==(g.prompt.side||0))return "that sheet is not addressed to you";
if(a.t==="promptConfirm"&&!PM.promptReady(g.prompt))
return "the sheet is not answered yet";


if(a.t==="promptConfirm"){const w=sheetReachWhy(g,g.prompt);if(w)return w;}

if(a.t==="promptChoose"&&g.prompt.tag==="pay"&&a.choice==="pay"){const w=sheetReachWhy(g,{...g.prompt,choice:"pay"});if(w)return w;}
if(a.t==="promptConfirm")return sealWhy(g,a);
return null;
}
if(PROMPT_ACTIONS.indexOf(a.t)>=0)return "there is no sheet to answer";

const p=pendingOf(g);




if(p&&p.kind==="pay"){
if(["paySel","payConfirm","payCancel"].indexOf(a.t)< 0)
return "finish paying for " + p.card.name + " first";
if(a.t==="paySel"){
if(find(at(g,seat).hand,a.uid)< 0)return "card is not in hand";
if(a.uid===p.card.uid)return "a card cannot pitch for itself";


if(PR.isDeclaredDefender(at(g,seat),a.uid))
return at(g,seat).hand[find(at(g,seat).hand,a.uid)].name + " is defending — it cannot be pitched";


if(g._discCostUid !=null&&a.uid===g._discCostUid)return "that card is already spent on the discard";
return null;
}



















if(a.t==="payConfirm"){
const have=at(g,seat).res + paySum(at(g,seat));
if(have < p.need)return "still " +(p.need - have)+ " short";





const _ch=PR.abChiCost(p.card);
if(_ch){
const sd=at(g,seat);
const _sel=(sd.paySel||[]).map(u=>(sd.hand||[]).find(x=> x.uid===u)).filter(Boolean);
const _hv=PR.chiFloating(sd)+ PR.chiSum(_sel);
if(_hv < _ch)return "still " +(_ch - _hv)+ " Chi short — only a Chi pays a Chi cost";
}






{const ac=PR.fxParse(p.card).addCost;
if(ac&&ac.discard){
const sd=at(g,seat),sel=sd.paySel||[];
const left=(sd.hand||[]).filter(x=> x.uid !==p.card.uid&&sel.indexOf(x.uid)< 0).length;
if(left < ac.discard)
return "that pitch leaves " +(left||"no")+ " card" +(left===1?"":"s")
+ " for " + p.card.name + "'s additional discard of " + ac.discard;
}}




{const sd=at(g,seat);
const _sel=(sd.paySel||[]).map(u=>(sd.hand||[]).find(x=> x.uid===u)).filter(Boolean);
const ex=PR.pitchExcessWhy(sd,_sel,p.need,PR.abChiCost(p.card));
if(ex)return ex;}
return null;
}
return null;
}





if(p&&p.kind==="split"){
if(a.t !=="split")return "declare which half of " + p.card.name + " first";
if([0,1,"both"].indexOf(a.half)< 0)return "that is not a half of this card";
if(a.half==="both"&&!PR.hasKw(p.card,"meld"))
return p.card.name + " has no meld — one half or the other";




{const hs=PR.splitHalves(p.card)||[];
const w=cardWindows(p.card,a.half);
if(!P.speedAllowed(g,seat).some(x=> w.indexOf(x)>=0)){
const nm=a.half==="both"?"melding " + p.card.name
:(hs[a.half]||{}).name||"that half";
return nm + " is an " + w.join("/")+ " — not legal in this window";
}}
return null;
}
if(a.t==="split")return "nothing is asking which half";











if(p&&p.kind==="xval"){
if(a.t !=="xval")return "declare X for " + p.card.name + " first";


if(!Number.isInteger(a.x)||a.x < 0||(p.max !=null&&a.x > p.max))
return "X must be a whole number from 0 to " + p.max;
return null;
}
if(a.t==="xval")return "nothing is asking for X";




if(p&&p.kind==="discost"){
if(a.t !=="discost")return "choose which card " + p.card.name + " discards first";
if(p.uids==null&&g.lean)return a.uid !=null&&typeof a.uid !=="object"?null:"that card is not one the cost can spend";
if((p.uids||[]).indexOf(a.uid)< 0)return "that card is not one the cost can spend";
return null;
}
if(a.t==="discost")return "nothing is asking which card to discard";




if(p&&p.kind==="soulcost"){
if(a.t !=="soulcost")return "choose which soul card " + p.card.name + " banishes first";
if((p.uids||[]).indexOf(a.uid)< 0)return "that card is not one the cost can banish";
return null;
}
if(a.t==="soulcost")return "nothing is asking which soul card to banish";



if(p&&p.kind==="boardcost"){
if(a.t !=="boardcost")return "choose which " +(p.name||"permanent")+ " " + p.card.name + " destroys first";
if((p.uids||[]).indexOf(a.uid)< 0)return "that is not a " +(p.name||"permanent")+ " the cost can destroy";
return null;
}
if(a.t==="boardcost")return "nothing is asking which permanent to destroy";




if(p&&p.kind==="usurp"){
if(a.t !=="usurp")return "choose which Runechant " + p.card.name + " usurps first";
if((p.uids||[]).indexOf(a.uid)< 0)return "that is not a Runechant the cost can destroy";
return null;
}
if(a.t==="usurp")return "nothing is asking which Runechant to usurp";


if(p&&p.kind==="bancost"){
if(a.t !=="bancost")return "answer the additional cost for " + p.card.name + " first";
if(a.uid !=null&&(p.uids||[]).indexOf(a.uid)< 0)return "that card can't pay the additional cost";
return null;
}
if(a.t==="bancost")return "nothing is asking for an additional cost";




if(p&&p.kind==="abtarget"){
if(a.t==="payCancel")return null;
if(a.t !=="abtarget")return "declare the target of " + String(p.card.name).replace(/ — (?:ability|hero power)$/,"")+ " first";
if((p.uids||[]).indexOf(a.uid)< 0)return "that is not a legal target for " + String(p.card.name).replace(/ — (?:ability|hero power)$/,"");
return null;
}
if(a.t==="abtarget")return "nothing is asking for a target";
if(p&&p.kind==="addPay"){





if(a.t !=="addPay")return "answer the additional cost for " + p.card.name + " first";
return null;
}
if(a.t==="addPay")return "nothing is asking for an additional cost";
if(p&&p.kind==="boost"){
if(a.t !=="boost")return "answer boost for " + p.card.name + " first";
return null;
}
if(a.t==="boost")return "nothing to boost";
if(p&&p.kind==="fuse"){
if(a.t !=="fuse")return "answer the fusion reveal for " + p.card.name + " first";





if(a.uid !=null&&(p.uids==null?!g.lean:p.uids.indexOf(a.uid)< 0))
return "that card cannot be revealed for " + p.types.join("/")+ " fusion";
return null;
}
if(a.t==="fuse")return "nothing is asking for a fusion reveal";
if(p&&p.kind==="charge"){
if(a.t !=="charge")return "answer the charge for " + p.card.name + " first";





if(a.uid !=null&&(p.uids||[]).indexOf(a.uid)< 0)
return "that card is not in hand to charge";
return null;
}
if(a.t==="charge")return "nothing is asking for a charge";

if(["paySel","payConfirm","payCancel"].indexOf(a.t)>=0)return "nothing to pay for";











if(a.t==="defend"){
if(!P.canDeclareDefenders(g,seat))return "not your defend step";













if(!GM.targetCanBeDefended(g.pend&&g.pend.target))
return "an attack on an ally cannot be blocked (CR 7.3.2a)";
const sd=at(g,seat);
const gi=find(sd.gear,a.uid);
const ci=gi >=0?-1:find(sd.hand,a.uid);
if(gi < 0&&ci < 0)return "card is not in hand or gear";




const c=gi >=0?sd.gear[gi]:sd.hand[ci];
if(gi >=0){

{const gw=GM.gearDeclareWhy(c);if(gw)return gw;}


if((sd.chainBlocked||[]).indexOf(a.uid)>=0)return c.name + " already blocked this chain";





{const nw=PR.noEquipDefendWhy(g.pend&&g.pend.card);if(nw)return nw;}
}else{
if(c.def==null)return c.name + " prints no defence";






if(PR.isDR(c))return c.name + " is a defence reaction — play it in the reaction step";
}























const already=gi >=0?(sd.blockG||[]):(sd.blockH||[]);


if(already.indexOf(a.uid)< 0){
const declared=(sd.blockH||[]).map(u=>({card:sd.hand.find(x=> x.uid===u),gear:false}))
.concat((sd.blockG||[]).map(u=>({card:sd.gear.find(x=> x.uid===u),gear:true})));
const why=PR.defCapWhy(g.pend,declared,c,gi >=0);
if(why)return why;
}
return null;
}

if(a.t==="arsenal"){
if(g.phase !=="end"||g.arsenalFor !==seat)return "not your arsenal step";




if(a.heave){
const off=E.heaveOffer(g,seat,a.uid);
if(!off)return a.uid !=null?"that card cannot be heaved right now"
:"nothing in hand can be heaved right now";
return null;
}
if(a.slot !=null){
if(a.uid !=null)return "the arsenal step names a slot or a card, not both";
return Number.isInteger(a.slot)&&a.slot >=0&&a.slot <(at(g,seat).hand||[]).length?null:"no card in that hand slot";
}
if(a.uid==null)return null;
return find(at(g,seat).hand,a.uid)< 0?"card is not in hand":null;
}












if(a.t==="endTurn"){
if(seat !==g.turnPlayer)return "not your turn";
if(g.phase !=="action")return "not in the action phase";
if(g.chainOpen)return "the combat chain is still open";




if((g.stack||[]).length)return "a card is still on the stack — pass to let it resolve";
if(!P.hasPriority(g,seat))return "you do not hold priority";
return null;
}

if(!P.hasPriority(g,seat))return "you do not hold priority";
if(a.t==="pass")return null;

if(a.t==="play"){
const sd=at(g,seat);
const zone=a.from||"hand";


let c;
if(zone==="arsenal"){
if(!sd.arsenal||sd.arsenal.uid !==a.uid)return "nothing of yours in the arsenal";
c=sd.arsenal;
}else{
if(!Array.isArray(sd[zone]))return "there is no " + zone + " to play from";
const i=find(sd[zone],a.uid);
if(i < 0)return "card is not in your " + zone;
c=sd[zone][i];



if(zone==="hand"&&PR.isDeclaredDefender(sd,a.uid))
return c.name + " is defending this chain link — it cannot also be played";
}













{const _zw=PR.playZoneWhy(c,zone,{wateryGrave:!!bOf(g,seat).wateryGrave,
blueGY:(sd.hist||{}).blueGY||0,grave:sd.grave,turn:g.turn});
if(_zw)return c.name + " cannot be played from your " + PM.promptZoneWord(zone)+ " — " + _zw;}
const win=P.speedAllowed(g,seat);
if(!win.length)return "no window is open for you";
return playableWhy(g,seat,c,win,zone)||targetWhy(g,seat,c,a.target);
}

if(a.t==="activate"){
const sd=at(g,seat);




if(a.target !=null&&!targetOf(g,seat,a.target))return "no such attack-target";


















if(a.from==="hand"){
const hi=find(sd.hand,a.uid);
if(hi < 0)return "card is not in your hand";
const c=sd.hand[hi];
const ha=PR.fxParse(c).handAbility;
if(!ha)return c.name + " prints no ability to activate";




{const _hw=E.handAbilityWhy({...g,actor:seat},c);if(_hw)return _hw;}











const want=ha.kind==="instant"?"instant":"action";
if(P.speedAllowed(g,seat).indexOf(want)< 0)
return "no " + want + "-speed window for " + c.name;

if(want !=="instant"&&!(sd.ap > 0))return "no action point left";




const _hat=PR.handAbilityTax(c,sd,PR.costCtx(g,seat));



const _keep=ha.cost==="card"
?Math.min(...PR.handFree(sd,c).map(h=> h.pitch||0).concat([Infinity]))
:0;
if(_hat&&_hat > sd.res + payCeiling(sd,c)-(isFinite(_keep)?_keep:0))
return c.name + "'s ability costs " + _hat + " to activate and you cannot raise it";
return null;
}










if(a.from==="hero"||a.uid==="hpow"){
const ab=bOf(g,seat).HPOW;
if(!ab)return "your hero prints no activated ability";
if((sd.weaponUsed||{})["hpow"])return ab.name + " is spent for this turn";


















if(sd.heroTapped&&PR.tapsToActivate((bOf(g,seat).heroRec||{}).tx||""))
return sd.name + " is tapped — that ability costs {t}, and a tapped hero cannot pay it again";



{const why=abCostWhy(sd,ab,PR.costCtx(g,seat));if(why)return why;}



const gate=PR.fxParse(ab).activateIf;
if(gate&&!E.activateIfOk({...g,actor:seat},gate,ab))
return ab.name + " can't be activated — " + gate.why;
const want=abWindow(ab);
if(P.speedAllowed(g,seat).indexOf(want)< 0)
return "no " + want + "-speed window for " + ab.name;


if(want==="action"&&!(sd.ap > 0))return "no action point left";
{const why=rxTargetWhy(g,sd,ab,want,seat);if(why)return why;}














{const _ec=effCost(ab,sd,PR.costCtx(g,seat));
if(_ec > sd.res + abPayCeiling(sd,ab))
return ab.name + " costs " + _ec + " to activate and you cannot raise it";}










{
const pk=(PR.fxParse(ab).ops||[]).find(op=> op[0]==="pickPrompt"&&op[1]&&op[1].ctrSpend);
if(pk){
const held=((sd.counters||{}).hero||{})[pk[1].ctrSpend]||0;
const f=PM.promptFilter(Object.assign({},pk[1].filter,{arcLe:held}));
if(!(sd[pk[1].zone||"hand"]||[]).some(f))
return ab.name + ": no card in hand costs " + held + " or less " + pk[1].ctrSpend;
}
}
return null;
}






















const _bpUid=typeof a.uid==="string"&& /^bp/.test(a.uid);
const bi=(sd.board||[]).findIndex(b=> b&&(_bpUid?("bp" + b.uid)===a.uid:b.uid===a.uid));
if(bi >=0){
const b=sd.board[bi];









const aa=_bpUid?null:PR.allyAttack(b.card)
||PR.auraAttackOf(b.card,sd,{yourTurn:seat===g.turnPlayer,
discount:bOf(g,seat).auraDiscount});





















if(!aa){
const ab=BD.boardPow(b);
if(!ab)return b.card.name + " prints no attack or ability to activate";
















if(PR.tapsToActivate(ab._line||b.card.tx||"")&&b.spent)
return b.card.name + " is tapped until your end phase";


if(ab._oncePerTurn&&(sd.weaponUsed||{})[ab.uid])
return b.card.name + "'s ability is spent this turn";
{const why=abCostWhy(sd,ab,PR.costCtx(g,seat));if(why)return why;}
const bgate=PR.fxParse(ab).activateIf;
if(bgate&&!E.activateIfOk({...g,actor:seat},bgate,b))
return b.card.name + " can't be activated — " + bgate.why;
const bwant=abWindow(ab);
if(P.speedAllowed(g,seat).indexOf(bwant)< 0)
return "no " + bwant + "-speed window for " + b.card.name;
if(bwant==="action"&&!(sd.ap > 0))return "no action point left";
{const why=rxTargetWhy(g,sd,ab,bwant,seat);if(why)return why;}
{const _ec=effCost(ab,sd,PR.costCtx(g,seat));
if(_ec > sd.res + abPayCeiling(sd,ab))
return b.card.name + " costs " + _ec + " to activate and you cannot raise it";}
return null;
}




const _route=PR.allyAttack(b.card)?"an ally":"an aura";



if(aa.taps&&b.spent)return b.card.name + " is tapped until your end phase";
if(aa.oncePerTurn&&(sd.weaponUsed||{})[(_route==="an ally"?"ally":"aura")+ a.uid])
return b.card.name + " has already attacked this turn";





if(_route==="an ally"&&!(GM.allyLife(b)> 0))
return b.card.name + " is not on the battlefield";
const win=P.speedAllowed(g,seat);
if(win.indexOf("action")< 0)return "no action-speed window — " + _route + " cannot attack here";
if(PR.routeCostsAP(b.card,_route==="an ally"?"ally":"aura")&&!(sd.ap > 0))
return "no action point left";



const _abc=boardAtkCost(g,seat,b.card,aa,_route==="an ally"?"ally":"aura");
if(_abc > sd.res + payCeiling(sd,null))
return b.card.name + " costs " + _abc + " to attack and you cannot raise it";
return null;
}

























const _abUid=typeof a.uid==="string"&& /^gp/.test(a.uid);
const gi=_abUid?(sd.gear||[]).findIndex(x=> x&&("gp" + x.uid)===a.uid)
:find(sd.gear,a.uid);
if(gi < 0)return "no such equipment";
const piece=sd.gear[gi];
if(piece.destroyed)return piece.name + " is destroyed";

































if(_abUid||!PR.isWeapon(piece)){
if(!piece.pow||!piece.powCard)return piece.name + " prints no activated ability";
const ab=piece.powCard;




if((sd.weaponUsed||{})[ab.uid])return piece.name + "'s ability is spent this turn";


{const why=abCostWhy(sd,ab,PR.costCtx(g,seat));if(why)return why;}
const gate=PR.fxParse(ab).activateIf;
if(gate&&!E.activateIfOk({...g,actor:seat},gate,piece))
return piece.name + " can't be activated — " + gate.why;
const want=abWindow(ab);
if(P.speedAllowed(g,seat).indexOf(want)< 0)
return "no " + want + "-speed window for " + piece.name;





if(want==="action"&&!(sd.ap > 0))return "no action point left";
{const why=rxTargetWhy(g,sd,ab,want,seat);if(why)return why;}














{const _ec=effCost(ab,sd,PR.costCtx(g,seat));
if(_ec > sd.res + abPayCeiling(sd,ab))
return piece.name + " costs " + _ec + " to activate and you cannot raise it" + raiseHint(g,sd,seat,piece);}
return null;
}
const wc=PR.weaponCost(piece.tx||"");
if(!wc)return piece.name + " prints no weapon attack";









{const wg=PR.fxParse(piece).activateIf;
if(wg&&!E.activateIfOk({...g,actor:seat},wg,piece))
return piece.name + " can't be activated — " + wg.why;}








{const _sw=PR.swingSpentWhy(sd,piece);if(_sw)return _sw;}

















if(piece.needSteam&&!(((sd.counters||{})[piece.uid]||{}).steam > 0))
return piece.name + " needs a steam counter to fire — build steam first";
const win=P.speedAllowed(g,seat);
if(win.indexOf("action")< 0)return "no action-speed window — a weapon cannot swing here";
if(!(sd.ap > 0))return "no action point left";
















{const _ec=effCost(piece,sd,PR.costCtx(g,seat));
if(_ec > sd.res + payCeiling(sd,null))
return piece.name + " costs " + _ec + " to swing and you cannot raise it" + raiseHint(g,sd,seat,piece);}
return null;
}
return "unhandled action: " + a.t;
}






function playableWhy(g,seat,c,win,zone){
win=win||P.speedAllowed(g,seat);
const sd=at(g,seat);







const noPlay=TY.noPlayReason(c);
if(noPlay&&!c._instant)return c.name + ": " + noPlay;




const barred=PR.nextTurnBars(sd,c,zone);
if(barred)return c.name + ": " + barred;





if(!E.playIfOk({...g,actor:seat},c))
return c.name + " can't be played — " + PR.fxParse(c).playIf.why;




















const mine=windowsNow(g,seat,c,g._half,zone);
const open=win.filter(w=> mine.indexOf(w)>=0);

if(!open.length){


const here=win.indexOf("action")>=0?"the action phase"
:win.indexOf("attack-reaction")>=0?"the attack-reaction window"
:win.indexOf("defense-reaction")>=0?"the defence-reaction window"
:"an instant-speed window";
if(mine.length===1&&mine[0]==="action")
return c.name + " is an action — it cannot be played during " + here;
if(mine.indexOf("attack-reaction")>=0)
return c.name + " is an attack reaction — it belongs to the reaction step, not " + here;
if(mine.indexOf("defense-reaction")>=0)
return c.name + " is a defence reaction — it belongs to the reaction step, not " + here;
return c.name + " cannot be played in " + here;
}







const free=open.some(w=> !PR.splitCostsAP(c,g._half,w));
if(!free&&!(sd.ap > 0))return "no action point left";



















if(open.indexOf("attack-reaction")>=0&&PR.isAR(c)){
const why=E.rxNoTargetWhy(g,c,declaredWall(g,P.other(seat)).defenders);
if(why)return why;
}



{const pw=E.playTargetWhy(g,c,seat);if(pw)return pw;}





















if(open.indexOf("defense-reaction")>=0){
const barred=PR.drxBarWhy(g.pend,c,zone);
if(barred)return barred;


{const dsd=at(g,seat);
const decl=(dsd.blockH||[]).map(u=>({card:(dsd.hand||[]).find(x=> x.uid===u),gear:false}))
.concat((dsd.blockG||[]).map(u=>({card:(dsd.gear||[]).find(x=> x.uid===u),gear:true})));
const capWhy=PR.defCapRxWhy(g.pend,decl,PR.rxDefenders(dsd),c,zone);
if(capWhy)return capWhy;}




const lim=E.defLimitWhy(c,E.attackBase(g));
if(lim)return lim;
}










const cost=effCost(c,sd,PR.costCtx(g,seat));
if(cost > sd.res + payCeiling(sd,c))
return c.name + " costs " + cost + " and you cannot raise it";






{const _ac=PR.addCostWhy(sd,c,cost);
if(_ac)return c.name + " can't be played — " + _ac;}

return null;
}



















const ATTACKABLE={attackable:c=> PR.printedKw(c,"spectra")};
const targets=(g,defIdx,heroCard)=> GM.attackTargets(g,defIdx,heroCard,ATTACKABLE);

const spectraOf=(g,side)=> targets(g,side,null).filter(t=> t._target.kind==="spectra").map(t=> t._target.uid);



















function boardAtkCost(g,seat,card,aa,route){
return((aa&&aa.cost)||0)+ PR.costTaxes(card,at(g,seat),PR.costCtx(g,seat),route);
}
const boardAttackOf=(g,seat,uid)=>{
const sd=at(g,seat);
const b=(sd.board||[]).find(x=> x&&x.uid===uid);
if(!b)return null;
const ally=PR.allyAttack(b.card);
if(ally)return{cost:boardAtkCost(g,seat,b.card,ally,"ally"),power:+b.card.power||0,kind:"ally"};
const aura=PR.auraAttackOf(b.card,sd,{yourTurn:seat===g.turnPlayer,
discount:bOf(g,seat).auraDiscount});
return aura?{cost:boardAtkCost(g,seat,b.card,aura,"aura"),power:aura.power||0,kind:"aura"}:null;
};


















const boardAbilityOf=(g,seat,uid)=>{
const b=(at(g,seat).board||[]).find(x=> x&&(x.uid===uid||("bp" + x.uid)===uid));
return b?BD.boardPow(b):null;
};











const abWindowOf=(g,seat,uid)=>{
const sd=at(g,seat);
if(uid==="hpow"||uid==="hero"){
const hp=bOf(g,seat).HPOW;
return hp?abWindow(hp):null;
}
const gr=(sd.gear||[]).find(x=> x&&x.uid===uid);
return gr&&gr.powCard?abWindow(gr.powCard):null;
};







const defActGainNow=(g,seat,uid)=>{
const sd=at(g,seat);
if(!g.pend||g.pend.by==null||g.pend.by===seat)return 0;
const ab=(uid==="hpow"||uid==="hero")?bOf(g,seat).HPOW
:((sd.gear||[]).find(x=> x&&x.uid===uid)||{}).powCard;
if(!ab)return 0;
const v=(PR.fxParse(ab).ops||[]).filter(o=> o[0]==="defActBuff").reduce((t,o)=> t +(+o[1]||0),0);
if(!v)return 0;
const n=(sd.blockH||[]).map(u=>(sd.hand||[]).find(c=> c&&c.uid===u))
.filter(c=> c&&PR.isActionCard(c)).length;
return v * n;
};




const DEFENDS_OPS=["ward","revWard","arcShield","awd"];
const defendsNow=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c)return false;
const fx=PR.fxParse(c);
return !!fx.dr||(fx.ops||[]).some(o=> DEFENDS_OPS.indexOf(o[0])>=0);
};




function drCoverNow(g,seat){
const sd=at(g,seat),link=g&&g.pend;
if(!sd||!link||!link.card)return[];
const bh=sd.blockH||[];
return[...(sd.hand||[]).filter(c=> c&&bh.indexOf(c.uid)< 0).map(c=>({c,from:"hand"})),
...(sd.arsenal?[{c:sd.arsenal,from:"arsenal"}]:[])]
.filter(x=> PR.isDR(x.c)&&!PR.drxBarred(link,x.from))
.map(x=>({uid:x.c.uid,from:x.from,def:+x.c.def||0,defPlan:drDefPlan(g,sd,x.c,x.from),cut:drCut(x.c),cost:+x.c.cost||0,card:x.c}));
}













function drCut(c){
return(PR.fxParse(c).ops||[]).reduce((n,o)=> n +(o&&o[0]==="atkMinus"&&o.length===2&&(+o[1]||0)> 0?+o[1]:0),0);
}
function drDefPlan(g,sd,c,from){
const fx=PR.fxParse(c),link=g.pend||{};
const selfArc=!!(fx.defSelf&&fx.defSelf.when==="arcDealt")&&(fx.ops||[]).some(o=> o&&o[0]==="arcane"&&(+o[1]||0)> 0);
const side=selfArc?{...sd,hist:{...(sd.hist||{}),arc:Math.max(1,((sd.hist||{}).arc||0))}}:sd;
const bh=sd.blockH||[];
return E.defendValue(side,c,{weaponAttack:link.from==="weapon",atkCard:link.card,turn:g.turn,fromArsenal:from==="arsenal",
handDefenders:bh.filter(u=>(sd.hand||[]).some(x=> x&&x.uid===u)).length + PR.rxDefenders(sd).fromHand});
}























function cardPump(c,wide){
const fx=PR.fxParse(c);
if(!wide)return TY.isAR(c)?PR.rxPump(fx,[]).pump:0;
if(!TY.isAR(c)&&!TY.isInstant(c))return 0;
const all=(fx.conds||[]).map(k=> k&&k.cond).filter(Boolean);
return Math.max(PR.rxPump(fx,all).pump,PR.rxPump(fx,[]).pump,...(fx.modes||[]).map(m=>(m&&+m.self)||0));
}
function foePumpOdds(g,seat,wide){
const f=at(g,1 - seat)||{};
const real=c=> c&&String(c.uid).charAt(0)!=="?";
const pool=[...(f.hand||[]),...(f.deck||[]),...(f.arsenal?[f.arsenal]:[])].filter(real).concat(f.unseen||[]);
const pumps=pool.map(c=> cardPump(c,wide)).filter(n=> n > 0).sort((x,y)=> x - y);
return{held:(f.hand||[]).length +(f.arsenal?1:0),share:pool.length?pumps.length / pool.length:0,pumps};
}
const PUMP_OPS=["hitNext"];
const pumpsNow=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c)return false;
if(TY.isAR(c)||TY.isPermanent(c))return true;
const fx=PR.fxParse(c);
return(+fx.self||0)> 0
||(fx.modes||[]).some(m=> m&&(+m.self||0)> 0)
||(fx.conds||[]).some(k=> k&&k.op&&k.op[0]==="self")
||(fx.ops||[]).some(o=> o&&PUMP_OPS.indexOf(o[0])>=0);
};









const SHORT_OPS=["noop","piercing"];
const pumpShortNow=(g,seat,uid,from)=>{
const sd=at(g,seat),ln=linkNow(g);
if(!sd||!ln)return false;
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c||TY.isPermanent(c))return false;
const fx=PR.fxParse(c);
if(fx.ga||fx.gaQ)return false;
if((fx.ops||[]).some(o=> !o||SHORT_OPS.indexOf(o[0])< 0))return false;

const open=(fx.conds||[]).some(k=> k&&k.op&&k.op[0]!=="self")
?withFx(g,f=> f.gatesOpenNow(g,seat,c,from)).map(x=> x[0]):[];
if((fx.conds||[]).some(k=> !k||!k.op||(k.op[0]!=="self"&&open.indexOf(k.cond)>=0)))return false;
if((fx.modes||[]).some(m=> !m||(m.ops||[]).length||m.ga))return false;

const dsd=at(g,1 - seat)||{};
const pierce=(dsd.blockG||[]).length?(fx.ops||[]).filter(o=> o[0]==="piercing").reduce((n,o)=> n +(+o[1]||0),0):0;
const deb=fx.defDebuff?Math.min(+fx.defDebuff.amt||0,Math.max(0,...Object.values(ln.vals||{}).map(v=> +v||0))):0;
const reach=Math.max(+fx.self||0,...(fx.modes||[]).map(m=> +m.self||0))
+(fx.conds||[]).filter(k=> k.op[0]==="self").reduce((n,k)=> n +(+k.op[1]||0),0)+ pierce + deb;
if(reach <=0)return false;
return ln.power + reach <=ln.wall;
};






const grantedInstant=(g,seat)=>{
const c=at(g,seat).arsenal;
if(!c||g.turnPlayer===seat||TY.isInstant(c)||TY.isAR(c)||TY.isDR(c))return null;
return legal(g,{t:"play",uid:c.uid,from:"arsenal"},seat)==null?c.uid:null;
};








const oppTurnTrigger=(g,seat,uid,from)=>{
if(!bOf(g,seat).iceFrostbite)return false;
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
return !!c&&TY.isInstant(c)&&(c.ty||[]).some(t=> /^ice$/i.test(String(t)));
};




const oppTurnTriggerPlay=(g,seat)=>{
const c=at(g,seat).arsenal;
if(!c||g.turnPlayer===seat||!oppTurnTrigger(g,seat,c.uid,"arsenal"))return null;
return legal(g,{t:"play",uid:c.uid,from:"arsenal"},seat)==null?{uid:c.uid,from:"arsenal"}:null;
};






const TOKEN_PIECE_OP=o=> o&&(o[0]==="rune"||(o[0]==="token"&&o[3]==="self"));
const tokenPiece=(g,seat,uid,maxDef)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&!PR.isWeapon(piece)?piece.powCard:null;
if(!pc||!(pc.sd||pc._selfBanish)||(+pc.cost||0)> 0)return false;
if((+piece.def||0)>(maxDef||0))return false;
const fx=PR.fxParse(pc);
if(!fx.ga||(fx.conds||[]).length||fx.optCost)return false;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
return ops.length > 0&&ops.every(TOKEN_PIECE_OP)&&legal(g,{t:"activate",uid},seat)==null;
};


const abResOps=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&piece.powCard;
if(!pc||!(pc.sd||pc._selfBanish))return null;
const ops=(PR.fxParse(pc).ops||[]).filter(o=> o[0]!=="noop");
return ops.length > 0&&ops.every(o=> o[0]==="res")?ops:null;
};



const abSpendsPiece=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&piece.powCard;
return !!(pc&&(pc.sd||pc._selfBanish));
};


const abIsWeapon=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
return !!(piece&&(piece.ty||[]).indexOf("Weapon")>=0);
};



const abPieceForRes=(g,seat,uid)=> !!abResOps(g,seat,uid);



const abAttacks=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
return !!(piece&&PR.isWeapon(piece));
};





const abPieceResGain=(g,seat,uid)=>
(abResOps(g,seat,uid)||[]).reduce((t,o)=> t +(typeof o[1]==="number"&&o[1]> 0?o[1]:0),0);






const cloakFor=(g,seat,owe,except)=>{
if(!(owe > 0))return null;
const sd=at(g,seat);
const byU=(a,b)=>(String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0);
for(const x of(sd.gear||[]).slice().sort(byU)){
if(!x||x.uid===except||x.power !=null||(+x.def||0)> 0)continue;
const gain=abPieceResGain(g,seat,x.uid);
let ok=false;
try{ok=gain >=owe&&!legal(g,{t:"activate",uid:x.uid},seat);}catch(e){ok=false;}
if(ok)return{uid:x.uid,name:x.name,gain};
}
return null;
};
































const arsenalUsable=(g,seat,uid)=>{
const c=(at(g,seat).hand||[]).find(x=> x&&x.uid===uid);
return !!c&&TY.isPlayable(c);
};









const arsenalPayable=(g,seat,uid,maxPitch)=>{
const sd=at(g,seat),c=(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c)return false;
const need=+c.cost||0;
if(need <=0)return true;
const keep=(sd.hand||[]).filter(x=> x&&x.uid !==uid);
const deck=(sd.deck||[]).filter(Boolean);
const mean=deck.length?deck.reduce((t,x)=> t +(+x.pitch||0),0) / deck.length:0;
const draws=Math.max(0,Math.min(deck.length,(+sd.int||0)- keep.length));
const pitches=keep.map(x=> +x.pitch||0).concat(Array(draws).fill(mean)).sort((a,b)=> b - a);
return pitches.slice(0,Math.max(0,maxPitch|0)).reduce((t,x)=> t + x,0)>=need;
};
const arsenalAttack=(g,seat,uid)=>{
const c=(at(g,seat).hand||[]).find(x=> x&&x.uid===uid);
return !!c&&TY.isAttack(c);
};







const arsenalPower=(g,seat,uid)=>{
const c=(at(g,seat).hand||[]).find(x=> x&&x.uid===uid);
if(!c||!c.name)return null;
const base=E.basePowOf(c,"arsenal",g)||0;
const pump=(PR.fxParse(c).conds||[]).filter(e=> e&&e.cond==="arsenal"&&!e.instead&&e.op&&e.op[0]==="self")
.reduce((t,e)=> t +(+e.op[1]||0),0);
return base + pump;
};





const playGate=(g,seat,uid)=>{
const sd=at(g,seat);
const c=(sd.hand||[]).find(x=> x&&x.uid===uid)||(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null);
const pif=c&&c.name?PR.fxParse(c).playIf:null;
return pif?{kind:pif.kind,pitch:pif.pitch==null?null:pif.pitch,open:E.playIfOk({...g,actor:seat},c)}:null;
};


const gateColourWanted=(g,seat)=>{
const sd=at(g,seat);
const held=[...(sd.hand||[]),...(sd.arsenal?[sd.arsenal]:[])]
.filter(c=> c&&c.name).sort((a,b)=> String(a.uid)< String(b.uid)?-1:1);
for(const c of held){
const v=playGate(g,seat,c.uid);
if(v&&v.kind==="soulPitch"&&!v.open)return v.pitch;
}
return null;
};




const gateRaises=(g,seat,uid,from)=>{
const want=gateColourWanted(g,seat);
if(want==null)return false;
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c||!c.name)return false;
const fx=PR.fxParse(c);
return !!fx.chargeCost&&(fx.conds||[]).some(e=> e&&e.cond==="chargedPitch" + want&&e.op&&e.op[0]==="self"&&(+e.op[1]||0)> 0);
};



const gateReserve=(g,seat,card)=>{
if(!card||!card.name||!PR.fxParse(card).chargeCost)return null;
const want=gateColourWanted(g,seat);
if(want==null)return null;
const sd=at(g,seat);
const c=(sd.hand||[]).filter(h=> h&&h.uid !==card.uid&&(+h.pitch||0)===want
&&!playGate(g,seat,h.uid)&&(sd.paySel||[]).indexOf(h.uid)< 0)
.sort((a,b)=> String(a.uid)< String(b.uid)?-1:1)[0];
if(!c)return null;


const inArs=sd.arsenal&&sd.arsenal.name&&playGate(g,seat,sd.arsenal.uid);
const gated=inArs?[]:(sd.hand||[]).filter(h=> h&&h.name&&playGate(g,seat,h.uid))
.sort((a,b)=> String(a.uid)< String(b.uid)?-1:1).slice(0,1).map(h=> h.uid);
return[c.uid,...gated];
};

const chargePitchWanted=(g)=>{
const p=g&&g.pending;
if(!p||p.kind !=="charge"||!p.card)return null;


const fx=PR.fxParse(p.card);
const hit=[...(fx.conds||[]),...(fx.condOnHit||[])]
.map(e=> e&& /^chargedPitch(\d)$/.exec(e.cond)).find(Boolean);
return hit?+hit[1]:null;
};





const abAmpTakers=(g,seat,uid)=>{
const sd=at(g,seat);
const piece=(sd.gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&!PR.isWeapon(piece)?piece.powCard:null;
if(!pc)return null;
const ops=(PR.fxParse(pc).ops||[]).filter(o=> o&&o[0]!=="noop");
if(!ops.length||!ops.every(o=> o[0]==="amp"))return null;
const takers=[];
(sd.hand||[]).forEach(c=>{if(c&&arcaneOf(g,seat,c.uid,"hand")> 0)takers.push({uid:c.uid,from:"hand",cost:c.cost});});
if(sd.arsenal&&arcaneOf(g,seat,sd.arsenal.uid,"arsenal")> 0)takers.push({uid:sd.arsenal.uid,from:"arsenal",cost:sd.arsenal.cost});
return{cost:effCost(pc,sd,PR.costCtx(g,seat)),takers};
};
























const arenaUseful=(g,seat,o)=>{
o=o||{};
const sd=at(g,seat);
const want=k=> !o.kinds||o.kinds.indexOf(k)>=0;
const maxPitch=o.maxPitch||2;
const zoneCard=x=> !x?null:x.from==="arsenal"?((sd.arsenal&&sd.arsenal.uid===x.uid)?sd.arsenal:null)
:(sd.hand||[]).find(c=> c&&c.uid===x.uid)||null;
const pitchOf=skip=>(sd.hand||[]).filter(c=> c&&skip.indexOf(c.uid)< 0&&(+c.pitch||0)> 0)
.map(c=> +c.pitch).sort((a,b)=> b - a).slice(0,maxPitch).reduce((a,b)=> a + b,0);
const ents=(sd.board||[]).filter(b=> b&&b.uid !=null).slice()
.sort((a,b)=> String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0);
for(const b of ents){
if(boardAttackOf(g,seat,b.uid))continue;
const ab=BD.boardPow(b);
if(!ab||legal(g,{t:"activate",uid:b.uid},seat)!=null)continue;
const fx=PR.fxParse(ab);
const ops=(fx.ops||[]).filter(x=> x&&x[0]!=="noop");
const gain=k=> ops.reduce((n,x)=> n +(x[0]===k?(+x[1]||0):0),0);
const cost=effCost(ab,sd,PR.costCtx(g,seat));
if(!ops.length){
if(want("pump")&&(fx.self||0)> 0)return{uid:b.uid,kind:"pump"};
continue;
}
if(ops.every(x=> x[0]==="draw")){
if(want("draw")&&fx.ga&&(sd.deck||[]).length&&cost <=(sd.res||0))return{uid:b.uid,kind:"draw"};
continue;
}
if(ops.every(x=> x[0]==="res")){
const nx=o.next&&o.next.t==="play"?zoneCard(o.next):null;
if(want("res")&&nx){
const c=effCost(nx,sd,PR.costCtx(g,seat));
if(c >(sd.res||0)&&c <=(sd.res||0)+ gain("res")- cost)return{uid:b.uid,kind:"res"};
}
continue;
}
if(ops.every(x=> x[0]==="ap")){
if(want("ap")&&o.next&&o.next.t==="play"&&(sd.ap||0)===1){
const plays=[];
[...(sd.hand||[]),...(sd.arsenal?[sd.arsenal]:[])].forEach(c=>{
const from=(sd.arsenal&&c.uid===sd.arsenal.uid)?"arsenal":"hand";
if(c&&!keepsActionPoint(g,seat,c.uid,from)&&legal(g,{t:"play",uid:c.uid,from},seat)==null)
plays.push(c);
});
plays.sort((a,c)=> effCost(a,sd,PR.costCtx(g,seat))- effCost(c,sd,PR.costCtx(g,seat)));
if(plays.length >=2){
const need=effCost(plays[0],sd,PR.costCtx(g,seat))+ effCost(plays[1],sd,PR.costCtx(g,seat))+ cost;
if(need <=(sd.res||0)+ pitchOf([plays[0].uid,plays[1].uid]))return{uid:b.uid,kind:"ap"};
}
}
continue;
}
}
return null;
};











const allyPumpFirst=(g,seat,next,o)=>{
if(!next||next.t !=="activate"||next.from !=null||typeof next.uid==="string")return null;
const sd=at(g,seat);
const atk=boardAttackOf(g,seat,next.uid);
const ally=(sd.board||[]).find(x=> x&&x.uid===next.uid);
if(!atk||atk.kind !=="ally"||!ally)return null;
const maxPitch=(o&&o.maxPitch)||2;
const ents=(sd.board||[]).filter(b=> b&&b.uid !=null).slice()
.sort((a,b)=> String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0);
for(const b of ents){
const ab=BD.boardPow(b);
if(!ab||ab.uid !=="bp" + b.uid||legal(g,{t:"activate",uid:ab.uid},seat)!=null)continue;
const fx=PR.fxParse(ab);
const ops=(fx.ops||[]).filter(x=> x&&x[0]!=="noop");
if(!fx.ga||!ops.length||!ops.every(x=> x[0]==="buffNext"&&(+x[1]||0)> 0
&&PR.qualMatches(x[2]||null,ally.card,{from:"ally",atk:true})))continue;
const cost=effCost(ab,sd,PR.costCtx(g,seat));
const need=cost +(+atk.cost||0)-(sd.res||0);
const got=(sd.hand||[]).filter(c=> c&&(+c.pitch||0)> 0).map(c=> +c.pitch)
.sort((a,c)=> c - a).slice(0,maxPitch).reduce((a,c)=> a + c,0);
if(need > got)continue;
return{uid:ab.uid,cost,amt:ops.reduce((n,x)=> n +(+x[1]||0),0)};
}
return null;
};




const traverseOffer=(g,seat)=>{
const p=g&&g.prompt;
if(!p||p.tag !=="modal"||p.choice !=null||(p.side||0)!==seat)return null;
const opts=p.options||[];
const go=opts.findIndex(o=>(o&&o.ops||[]).some(op=> op&&op[0]==="traverse"));
if(go < 0||opts.length !==2)return null;
return{go,stay:1 - go};
};
const keepsActionPoint=(g,seat,uid,from)=>{
const sd=at(g,seat);
let c=null,route=from,atk=false;
if(from==="board"){
const b=(sd.board||[]).find(x=> x&&x.uid===uid);
const ba=b&&boardAttackOf(g,seat,uid);
if(!ba)return false;
c=b.card;route=ba.kind;atk=true;
if(ba.kind==="ally"){
if(PR.allyAttack(c).ga)return true;
}else{
const aa=PR.auraAttackOf(c,sd,{yourTurn:seat===g.turnPlayer,
discount:bOf(g,seat).auraDiscount});
if(aa&&aa.ga)return true;
if(aa&&aa.gaWithCounters&&(((sd.counters||{})[uid]||{}).pow||0)> 0)return true;
}
}else if(from==="weapon"){



c=(sd.gear||[]).find(x=> x&&x.uid===uid&&x.power !=null)||null;
if(!c)return false;
if(PR.fxParse(c).ga===true)return true;
atk=true;
}else{
c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;






if(from==="banish"){
const bc=(sd.banish||[]).find(x=> x&&x.uid===uid),fk=bOf(g,seat).firstAtkGaKw;
return !!(bc&&fk&&TY.isAttack(bc)&&PR.printedKw(bc,fk)&&((sd.hist||{}).atkKws||[]).indexOf(fk)< 0);
}
if(!c)return false;
if(!PR.abilityGa(c)&&PR.fxParse(c).ga===true)return true;
atk=TY.isAttack(c);
if(atk&&c._arsGA&&c._upTurn===g.turn)return true;



{const fk=bOf(g,seat).firstAtkGaKw;
if(atk&&fk&&PR.printedKw(c,fk)&&((sd.hist||{}).atkKws||[]).indexOf(fk)< 0)return true;}
}
if(atk&&sd.gaNext)return true;
const qc=atk?{from:route,atk:true}:{from:route};
return(sd.gaNextQ||[]).some(x=> x&&x.q&&PR.qualMatches(x.q,c,qc));
};










const condGaNow=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c)return false;
return withFx(g,fx=> fx.gatesMetNow(g,seat,c,from)).some(x=> x[1]==="ga");
};














const GRANT_Q={buffNext:2,gaNext:1};











const idlePick=(op,c,sd)=>{
if(!op||op[0]!=="pickPrompt"||!op[1]||op[1].min !==0)return false;
if(!(PM.promptPickPool(sd||{},op[1])||[]).length)return true;


if((op[1].cost||0)> 0)return true;
const left=((sd&&sd.res)||0)-(+c.cost||0)
+((sd&&sd.hand)||[]).reduce((t,h)=> t +(h&&h.uid !==c.uid?(+h.pitch||0):0),0);
return(op[1].cost||0)> left;
};
const grantQs=(c,sd,o)=>{
const fx=PR.fxParse(c);
const ops=(fx.ops||[]).filter(x=> x&&x[0]!=="noop"&&!(o&&o.idlePick&&idlePick(x,c,sd)));
if(!ops.length||(fx.conds||[]).length||fx.optCost)return null;
if(!ops.every(o=> GRANT_Q[o[0]]!=null||o[0]==="boo"))return null;
const grants=ops.filter(o=> GRANT_Q[o[0]]!=null);
return grants.length?grants.map(o=> o[GRANT_Q[o[0]]]||null):null;
};
const grantTakers=(g,seat,uid,from,o)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c)return null;
const qs=grantQs(c,sd,o);
if(!qs)return null;
const takes=(card,route)=> qs.some(q=> !q||PR.qualMatches(q,card,{from:route,atk:true}));
const out=[];
const cards=(sd.hand||[]).map(h=>({h,f:"hand"}))
.concat(sd.arsenal?[{h:sd.arsenal,f:"arsenal"}]:[]);
for(const{h,f}of cards)
if(h&&h.uid !==uid&&TY.isAttack(h)&&takes(h,f)
&&legal(g,{t:"play",uid:h.uid,from:f,target:"hero"},seat)==null)
out.push({uid:h.uid,from:f,cost:+h.cost||0});
for(const b of sd.board||[]){
const ba=b&&boardAttackOf(g,seat,b.uid);
if(ba&&takes(b.card,ba.kind)
&&legal(g,{t:"activate",uid:b.uid,target:"hero"},seat)==null)
out.push({uid:b.uid,from:"board",cost:ba.cost||0});
}
for(const w of sd.gear||[])
if(w&&PR.isWeapon(w)&&takes(w,"weapon")
&&legal(g,{t:"activate",uid:w.uid},seat)==null)
out.push({uid:w.uid,from:"weapon",cost:+w.cost||0});
return out;
};




















const LANDS_ZONES=["hand","arsenal","grave","banish"];






const takerPlays=(g,seat,uid,z)=>{
if(z==="hand"||z==="arsenal"){
const t=grantTakers(g,seat,uid,z);
if(t&&!t.length)return false;


if(TAKER_DEPTH < 1){
TAKER_DEPTH++;
try{if(landsNothing(g,seat,uid,z))return false;}finally{TAKER_DEPTH--;}
}
}
return true;
};
let TAKER_DEPTH=0;
const nonAtkPlayable=(g,seat,except)=>{
const sd=at(g,seat);
for(const z of LANDS_ZONES){
const cs=z==="arsenal"?(sd.arsenal?[sd.arsenal]:[]):(sd[z]||[]);
for(const c of cs)
if(c&&c.uid !=null&&c.uid !==except&&TY.isAction(c)&&!TY.isAttack(c)
&&legal(g,{t:"play",uid:c.uid,from:z},seat)==null
&&takerPlays(g,seat,c.uid,z))return true;
}
return false;
};



const nonAtkHeld=(g,seat)=>{
const sd=at(g,seat),out=[];
for(const z of LANDS_ZONES){
const cs=z==="arsenal"?(sd.arsenal?[sd.arsenal]:[]):(sd[z]||[]);
for(const c of cs)
if(c&&c.uid !=null&&TY.isAction(c)&&!TY.isAttack(c)
&&legal(g,{t:"play",uid:c.uid,from:z},seat)==null
&&takerPlays(g,seat,c.uid,z))out.push({uid:c.uid,from:z});
}
return out;
};
const opLandsNothing=(g,seat,op,except)=>{
const k=op&&op[0],spec=(op&&op[1])||{};
if(k==="ctrPut")return !E.ctrPutCands(at(g,seat),spec).length;
if(k==="token"){
const where=op[4]||null;
if(!where||where.zone !=="exposed")return false;
return !GM.hasExposedZone(at(g,op[3]==="foe"?1 - seat:seat));
}
if(k==="gaNext")return !!(spec&&spec.nonAtk)&&!nonAtkPlayable(g,seat,except);
return false;
};
const landsNothing=(g,seat,uid,from)=>{
const sd=at(g,seat);
let c=null;
if(from==="gear"){
const piece=(sd.gear||[]).find(x=> x&&x.uid===uid);
c=piece&&!PR.isWeapon(piece)?piece.powCard:null;
}else if(from==="arsenal")c=sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null;
else if(from==="hand")c=(sd.hand||[]).find(x=> x&&x.uid===uid)||null;
if(!c)return false;
const fx=PR.fxParse(c);
if((fx.conds||[]).length||fx.optCost)return false;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
return ops.length > 0&&ops.every(o=> opLandsNothing(g,seat,o,uid));
};









const instantNextTakers=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c)return null;
const fx=PR.fxParse(c);
if((fx.conds||[]).length||fx.optCost)return null;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
if(!ops.length||!ops.every(o=> o[0]==="instantNext"&&o[1]&&o[1].q))return null;
const takes=(card,f)=> ops.some(o=> PR.qualMatches(o[1].q,card,{from:f}));
return{hand:(sd.hand||[]).filter(h=> h&&h.uid !==uid&&takes(h,"hand")).length,
arsenal:sd.arsenal&&sd.arsenal.uid !==uid&&takes(sd.arsenal,"arsenal")?1:0};
};









const discardDrawPiece=(g,seat,uid)=>{
const sd=at(g,seat);
const piece=(sd.gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&!PR.isWeapon(piece)?piece.powCard:null;
if(!pc||!(sd.deck||[]).length)return false;
const fx=PR.fxParse(pc);
if(!fx.ga||(fx.conds||[]).length||fx.optCost||(+pc.cost||0)> 0)return false;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
if(!ops.length||!ops.every(o=> o[0]==="draw"))return false;
const dc=PR.abDiscardCost(pc);
if(!dc||legal(g,{t:"activate",uid},seat)!=null)return false;
const cands=(sd.hand||[]).filter(c=> c&&PM.promptFilter(dc)(c));
if(!cands.length)return false;
return cands.every(c=>{
const moved=Object.assign({},sd,{hand:sd.hand.filter(x=> x !==c),
grave:[...(sd.grave||[]),Object.assign({},c,{_gy:g.turn})]});
const rich=Object.assign({},g,{sides:g.sides.map((s,i)=> i===seat?moved:s)});
return legal(rich,{t:"play",uid:c.uid,from:"grave"},seat)==null;
});
};






const gaNextPiece=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&!PR.isWeapon(piece)?piece.powCard:null;
if(!pc)return false;
const fx=PR.fxParse(pc);
if((fx.conds||[]).length||fx.optCost||(fx.onHit||[]).length||fx.self)return false;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
return ops.length > 0&&ops.every(o=> o[0]==="gaNext"&&o[1]&&o[1].nonAtk);
};









const weaponPumpOf=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid)||null:null;
if(!c)return null;
const fx=PR.fxParse(c);
if((fx.conds||[]).length||fx.optCost||fx.self||(fx.onHit||[]).length)return null;
const ops=(fx.ops||[]).filter(o=> o&&o[0]!=="noop");
const puts=ops.filter(o=> o[0]==="ctrPut");
if(!puts.length||!ops.every(o=> o[0]==="ctrPut"||o[0]==="ctrEnd"))return null;
let n=0,weapon=null;
for(const o of puts){
const spec=o[1]||{};
if(spec.kind !=="pow"||!spec.filter||spec.filter.ty !=="weapon")return null;
n +=+spec.n||0;
const w=E.ctrPutCands(sd,spec).filter(x=> PR.isWeapon(x)&&x.uid !=null)
.sort((a,b)=> String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0)
.find(x=> legal(g,{t:"activate",uid:x.uid},seat)==null);
if(w&&weapon==null)weapon=w.uid;
}
return n > 0&&weapon !=null?{n,weapon}:null;
};







const linkGoesAgain=g=>{
const p=g&&g.pend;
if(!p||!p.card)return false;
if(p.ga||g._gaGrant)return true;
return(p.lateConds||[]).some(x=> x&&x.cond==="pumped"&&x.op&&x.op[0]==="ga")&&E.pendPumped(g);
};




const gaAbilityRedundant=(g,seat,uid)=>{
const piece=(at(g,seat).gear||[]).find(x=> x&&x.uid===uid);
const pc=piece&&!PR.isWeapon(piece)?piece.powCard:null;
if(!pc)return false;
const fx=PR.fxParse(pc);
const more=(fx.ops||[]).some(o=> o&&o[0]!=="noop")||(fx.onHit||[]).length
||(fx.onHitHero||[]).length||(fx.conds||[]).length||fx.self;
return !!fx.ga&&!more&&linkGoesAgain(g);
};










const apBuys=(g,seat,except)=>{
const sd=at(g,seat),hand=sd.hand||[];
const pitch=skip=> hand.reduce((t,c)=> t +(c&&c.uid !==skip?(+c.pitch||0):0),0);
const pays=c=>(+c.cost||0)<=(sd.res||0)+ pitch(c.uid);
const cards=hand.concat(sd.arsenal?[sd.arsenal]:[]);
if(cards.some(c=> c&&TY.isAttack(c)&&pays(c)))return true;
return(sd.gear||[]).some(w=> w&&w.uid !==except&&PR.isWeapon(w)&&w.power !=null
&&!(sd.weaponUsed||{})[w.uid]&&pays(w));
};
const payBuysGoAgain=(g,seat)=>{
const p=g&&g.prompt;
if(!p||p.tag !=="pay"||(p.side||0)!==seat||(p.cost||0)> 0)return false;
const ops=(p.ops||[]).filter(o=> o&&o[0]!=="noop");
if(!ops.length||!ops.every(o=> o[0]==="ga"))return false;
if(!g.pend||g.pend.by !==seat||linkGoesAgain(g))return false;
return apBuys(g,seat,p.destroyUid);
};











const lookChoice=(g,seat)=>{
const p=g&&g.prompt;
if(!p||p.tag !=="modal"||(p.side||0)!==seat||!Array.isArray(p.options))return null;
const whose=p.options.map(o=>{
const ops=((o&&o.ops)||[]).filter(x=> x&&x[0]!=="noop");
if(ops.length !==1||ops[0][0]!=="reveal"||ops[0][2]!=="look")return null;
return ops[0][3]==="foe"?1 - seat:seat;
});
if(whose.some(w=> w==null))return null;
const r=g.revealed;
const knows=owner=>{
const top=((at(g,owner)||{}).deck||[])[0];
if(!top)return true;
if(top._kt)return true;
return !!(r&&r._to===seat&&String(r.uid)===String(top.uid)
&&(owner===seat?r._from==null:r._from===owner));
};
const foe=1 - seat;
const want=knows(foe)&&!knows(seat)?seat:foe;
const i=whose.indexOf(want);
return i >=0?{i,own:want===seat}:null;
};

















const grantedSwings=(g,seat)=>{
const sd=at(g,seat)||{};
const q=sd.buffQ||[],bn=sd.buffNext||0;
if(!q.length&&!bn)return[];
const handAtks=(sd.hand||[]).map(c=>({c,f:"hand"}))
.concat(sd.arsenal?[{c:sd.arsenal,f:"arsenal"}]:[])
.filter(x=> x.c&&TY.isAttack(x.c)&&(+x.c.power||0)> 0);
const exclusive=e=> !handAtks.some(x=> !e.q||PR.qualMatches(e.q,x.c,{from:x.f,atk:true}));
return(sd.gear||[]).filter(w=> w&&PR.isWeapon(w)&&w.power !=null
&&legal(g,{t:"activate",uid:w.uid},seat)==null)
.map(w=>{
const bonus=(bn&&!handAtks.length?bn:0)
+ q.filter(e=> e&&(!e.q||PR.qualMatches(e.q,w,{from:"weapon",atk:true}))&&exclusive(e))
.reduce((t,e)=> t +(e.amt||0),0);
const ctr=((sd.counters||{})[w.uid]||{}).pow||0;
return bonus > 0?{uid:w.uid,power:(+w.power||0)+ ctr + bonus,bonus}:null;
}).filter(Boolean);
};






const grantReserve=(g,seat,card)=>{
const qs=card&&card.name?grantQs(card):null;
if(!qs)return null;
return(at(g,seat).hand||[]).filter(h=> h&&h.uid !==card.uid&&TY.isAttack(h)
&&qs.some(q=> !q||PR.qualMatches(q,h,{from:"hand",atk:true})))
.map(h=>({uid:h.uid,cost:+h.cost||0,power:+h.power||0}));
};


















const markFirst=(g,seat)=>{
const sd=at(g,seat);
if(at(g,P.other(seat)).marked)return null;
const buff=(bOf(g,seat).stealthMarkedBuff||0)> 0;
const cashes=c=> TY.isAttack(c)
&&((buff&&PR.printedKw(c,"stealth"))
||(PR.fxParse(c).condOnHit||[]).some(e=> e&&e.cond==="marked"));
const marker=(sd.hand||[]).filter(c=>{
const ha=c&&PR.fxParse(c).handAbility;
return ha&&(ha.ops||[]).some(o=> o&&o[0]==="mark");
}).sort((a,b)=> String(a.uid)< String(b.uid)?-1:1)
.find(c=> legal(g,{t:"activate",from:"hand",uid:c.uid},seat)==null);
if(!marker)return null;
const src=(sd.hand||[]).map(c=>({c,f:"hand"})).concat(sd.arsenal?[{c:sd.arsenal,f:"arsenal"}]:[]);
const taker=src.find(x=> x.c&&x.c.uid !==marker.uid&&cashes(x.c)
&&legal(g,{t:"play",uid:x.c.uid,from:x.f,target:"hero"},seat)==null);
return taker?{uid:marker.uid,takers:[taker.c.uid]}:null;
};







const boostShare=(g,seat)=>{
const deck=(at(g,seat).deck||[]);
if(!deck.length)return 0;
return deck.filter(c=> PR.boostPays(c)).length / deck.length;
};







const arcaneOf=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"||from==="banish"?(sd[from]||[]).find(x=> x&&x.uid===uid):null;
return c?PR.arcAmount(c):0;
};









const ctrPickTakers=(g,seat)=>{
const sd=at(g,seat),ab=bOf(g,seat).HPOW;
if(!ab)return null;
const pk=(PR.fxParse(ab).ops||[]).find(op=> op[0]==="pickPrompt"&&op[1]&&op[1].ctrSpend);
if(!pk)return null;
const held=((sd.counters||{}).hero||{})[pk[1].ctrSpend]||0;
const f=PM.promptFilter(Object.assign({},pk[1].filter,{arcLe:held}));
return(sd[pk[1].zone||"hand"]||[]).filter(c=> c&&f(c))
.map(c=>({uid:c.uid,card:c,arc:PR.arcAmount(c),cost:c.cost||0}));
};










const arsTurnPays=(g,seat,uid)=>{
const sd=at(g,seat);
const ab=(uid==="hpow"||uid==="hero")?bOf(g,seat).HPOW
:((sd.gear||[]).find(x=> x&&x.uid===uid)||{}).powCard;
if(!ab)return null;
const op=(PR.fxParse(ab).ops||[]).find(o=> o&&o[0]==="arsTurn");
if(!op||!op[1])return null;
const c=sd.arsenal;
return{pays:!!c&&!c._faceUp&&PR.arsGrantMet(c,op[1]),cost:+ab.cost||0,uid:c?c.uid:null};
};













const chargeView=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="weapon"?(sd.gear||[]).find(x=> x&&x.uid===uid&&PR.isWeapon(x))
:from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c||!c.name)return null;
const fx=PR.fxParse(c);
const charged=(((sd.hist||{}).charged)||0)> 0;
const conds=(fx.conds||[]).filter(e=> e&&e.cond==="charged"&&e.op);
const base=E.basePowOf(c,from==="weapon"?"weapon":from,g)||0;
const ctr=from==="weapon"?(((sd.counters||{})[uid]||{}).pow||0):0;
const pump=charged?conds.filter(e=> e.op[0]==="self").reduce((t,e)=> t +(+e.op[1]||0),0):0;
return{charged,offers:!!fx.chargeCost,gaIf:conds.some(e=> e.op[0]==="ga"),
base,power:base + ctr + pump};
};







const effPowerNow=(g,seat,uid,from,opts)=>{
const sd=at(g,seat);
const c=from==="weapon"?(sd.gear||[]).find(x=> x&&x.uid===uid&&PR.isWeapon(x))
:from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c||!c.name)return null;
return withFx(g,fx=> fx.effPowerNow(g,seat,c,from,opts));
};






const handNow=(g,seat,uid,from)=>{
const sd=at(g,seat),ars=from==="arsenal";
const c=ars?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null):(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c||!c.name||c.hidden)return null;
const num=n=> n !=null&&n !==""&&!isNaN(+n);
const ep=num(c.power)?effPowerNow(g,seat,uid,ars?"arsenal":"hand"):null;
return{cost:num(c.cost)?effCost(c,sd,PR.costCtx(g,seat)):null,power:ep?ep.power:null};
};




const lifeGainOf=(g,seat,uid,from)=>{
const sd=at(g,seat);
const c=from==="arsenal"?(sd.arsenal&&sd.arsenal.uid===uid?sd.arsenal:null)
:from==="hand"?(sd.hand||[]).find(x=> x&&x.uid===uid):null;
if(!c||!c.name)return null;
return withFx(g,fx=> fx.lifeNow(g,seat,c,from));
};























const chargeMore=(g,seat)=>{
const p=g&&g.pending;
if(!p||p.kind !=="charge"||!p.multi||!p.card||p.seat !==seat)return null;
const sd=at(g,seat);
const per=(PR.fxParse(p.card).ops||[]).reduce((t,o)=>
t +(Array.isArray(o)&&o[o.length - 1]==="perChargedLight"&&+o[1]> 0?+o[1]:0),0);
if(!per)return null;
const taken=new Set([p.card.uid,...(p.picked||[])]);
const rest=PR.handFree(sd,p.card).filter(c=> c&&!taken.has(c.uid));
const light=c=>(c.ty||[]).some(t=> /^light$/i.test(String(t)));
const byU=(a,b)=> String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0;
const follow=(sd.ap||0)- 1 +(keepsActionPoint(g,seat,p.card.uid,p.from)?1:0)> 0;
let hold=[];
if(follow){


const pool0=Math.max(0,(sd.res||0)- effCost(p.card,sd,PR.costCtx(g,seat)));
const nextOf=c=>{
const need=effCost(c,sd,PR.costCtx(g,seat))- pool0;
if(need <=0)return[c];
const pool=rest.filter(h=> h.uid !==c.uid&&(+h.pitch||0)> 0)
.sort((a,b)=>(b.pitch - a.pitch)||((light(a)?1:0)-(light(b)?1:0))||byU(a,b));
const pay=[];let got=0;
for(const h of pool){if(got >=need||pay.length >=2)break;pay.push(h);got +=h.pitch;}
return got >=need?[c,...pay]:null;
};
const plays=rest.filter(c=>(TY.isAction(c)||TY.isAttack(c))&&!TY.isAR(c)&&!TY.isDR(c))
.map(c=>({c,set:nextOf(c)})).filter(x=> x.set)
.sort((a,b)=>(+b.c.power||0)-(+a.c.power||0)||byU(a.c,b.c));
if(plays.length)hold=plays[0].set.map(c=> c.uid);
}
const free=rest.filter(c=> hold.indexOf(c.uid)< 0);
return{per,follow,spare:free.length,lights:free.filter(light).sort(byU).map(c=> c.uid)};
};
const targetOf=(g,seat,spec)=>{
const def=P.other(seat);
if(spec==null||spec==="hero")return{kind:"hero",side:def,uid:null};
const list=GM.attackTargets(g,def,null,ATTACKABLE);
const hit=list.find(t=> t._target.kind !=="hero"&&t._target.uid===spec);
return hit?hit._target:null;
};




















const targetSpec=t=>(t&&t._target&&t._target.kind !=="hero"&&t._target.uid !=null)
?t._target.uid:"hero";

function targetWhy(g,seat,c,spec){
if(spec==null)return null;


if(!isAttack(c)){
if(!PR.arcAnyTarget(c))return null;
const t=targetOf(g,seat,spec);
return t&&(t.kind==="hero"||t.kind==="ally")?null:"no such target";
}
return targetOf(g,seat,spec)?null:"no such attack-target";
}





const payCeiling=PR.payCeiling;





function abPayCeiling(sd,ab){
const dc=PR.abDiscardCost(ab);
if(!dc)return payCeiling(sd,null);
const can=PR.handFree(sd).filter(PM.promptFilter(dc));
return can.length?Math.max(...can.map(c=> payCeiling(sd,c))):payCeiling(sd,null);
}







const paySum=sd=>(sd.paySel||[]).reduce((t,uid)=>{
const c=(sd.hand||[]).find(x=> x.uid===uid);
return t +((c&&c.pitch)||0);
},0);


































const chiShort=(sd,ab)=> Math.max(0,PR.abChiCost(ab)- PR.chiFloating(sd));

function chiNeed(g,seat){
const p=pendingOf(g);
const sd=at(g,seat);
const none={short:0,uids:[]};
if(!p||p.kind !=="pay"||p.seat !==seat||!p.card)return none;
const want=PR.abChiCost(p.card);
if(!want)return none;
const sel=(sd.paySel||[]).map(u=>(sd.hand||[]).find(x=> x.uid===u)).filter(Boolean);
const have=PR.chiFloating(sd)+ PR.chiSum(sel);
return{short:Math.max(0,want - have),





uids:PR.handFree(sd,p.card)
.filter(c=> PR.chiValue(c)> 0)
.map(c=> c.uid)
.sort((a,b)=> String(a).localeCompare(String(b)))};
}









function settle(g){
for(let guard=0;guard < 24;guard++){
if(g.over)return g;






if(g.step==="close"){
const nx=P.advance(g);
if(nx===g)return g;
g=closeChain(nx);
continue;
}











if(P.actionPhaseEnds(g))return doEndTurn(g,g.turnPlayer);

const out=P.passOutcome(g);





if(out==="resolve-layer"){
g=resolveLayer(g);
continue;
}
if(out !=="advance")return g;

const before=g.step;
const next=P.advance(g);
if(next===g)return g;
g=next;















if(g.step==="reaction"&&before==="defend")g=afterDefenders(g);
if(g.step==="damage"&&before !=="damage")g=strike(g);
if(g.step==="resolution"&&before !=="resolution")g=resolveLink(g);
}
return g;
}








function resolveLayer(g){
const top=g.stack[g.stack.length - 1];



if(top&&top.k==="play")return resolveHeld(g);
let n=P.reset({...g,stack:g.stack.slice(0,-1)});




























if(top&&top.k==="rx"&&top.pump&&n.pend)
n={...n,pend:{...n.pend,rxPump:(n.pend.rxPump||0)+ top.pump}};












const who=(top&&(top.name||top.label))?(top.name||top.label)+ " — the layer":"A layer";
return say(n,who + " resolves.");
}
















function afterDefenders(g){
const link=g.pend;
if(!link)return g;
const def=P.defendingPlayer(g),sd=at(g,def);
const wall=(sd.blockH||[]).map(uid=>(sd.hand||[]).find(c=> c.uid===uid)).filter(Boolean);




const gearWall=(sd.blockG||[]).map(uid=>(sd.gear||[]).find(c=> c.uid===uid)).filter(Boolean);
const out=withEffects({...g,actor:P.attackingPlayer(g)},
(fx,s)=> fx.afterDefenders(s,wall,gearWall));





if(!out._fizzled)return out;
if(E.EAR.fn){const gave=[],power=(linkNow(g,gave)||{}).power||0;
E.EAR.fn({k:"pop",by:link.by !=null?link.by:P.attackingPlayer(g),to:def,card:link.card,power,gave,wall:wall.map(c=> c.uid)});}
let n={...out};delete n._fizzled;



n=E.fileWall(n,def,wall.map(c=> c.uid),gearWall.map(c=> c.uid));
n=closeChain(P.reset(n));
return withEffects(n,(fx,st)=> fx.fileDestroyedGear(st));
}




function wallTally(sd,link,turn){




const parts=[],vals={},holds={};
let wall=0,handBlockers=0;
const spentGear=[],spentHand=[];





const handDefenders=(sd.blockH||[])
.filter(u=>(sd.hand||[]).some(c=> c.uid===u)).length
+ PR.rxDefenders(sd).fromHand;
for(const uid of(sd.blockG||[])){
const gi=find(sd.gear,uid);
if(gi < 0)continue;
const piece=sd.gear[gi];


const gv=E.defendValue(sd,piece,
{base:gearDef(piece),weaponAttack:link.from==="weapon",atkCard:link.card,
turn,handDefenders});
wall +=gv;vals[uid]=gv;holds[uid]=E.temperHold(sd,piece,handDefenders,turn);
parts.push(piece.name + " " + gv);
spentGear.push(uid);
}
for(const uid of(sd.blockH||[])){
const c=(sd.hand||[]).find(x=> x.uid===uid);
if(!c)continue;




const dv=E.defendValue(sd,c,
{weaponAttack:link.from==="weapon",atkCard:link.card,turn,handDefenders});
wall +=dv;vals[uid]=dv;
handBlockers++;
parts.push(c.name + " " + dv);
spentHand.push(c);
}













for(const l of(sd.blockRx||[])){
wall +=l.def||0;
parts.push(l.label||"defence reaction");
}





const rxDef=PR.rxDefenders(sd);
return{parts,vals,wall,handBlockers,spentGear,spentHand,rxDef,holds};
}












function linkNow(g,gave){
const link=g&&g.pend;
if(!link||!link.card)return null;
const atk=P.attackingPlayer(g),def=P.defendingPlayer(g),sd=at(g,def);
if(!sd)return null;
const n={...g,actor:link.by !=null?link.by:atk};
const t=wallTally(sd,link,g.turn);
let power=link.total||0;
const ear=E.EAR.fn;E.EAR.fn=null;
try{
const pre=withEffects(n,(fx,s)=> fx.linkPumps(s,{gave,equipDefenders:t.spentGear.length,
defenders:t.spentGear.length + t.handBlockers + t.rxDef.all,handBlockers:t.handBlockers + t.rxDef.all,
defAtkAction:t.spentHand.some(c=> PR.isAtkActionCard(c))}));
if(pre&&pre.total !=null)power=pre.total;
}catch(e){}
finally{E.EAR.fn=ear;}
return{power,wall:t.wall,vals:t.vals,n:Math.max(0,power - t.wall)};
}





function agentsNow(g,seat){
const b=bOf(g,seat),home=b._brood?BD.heroAbilities(b._brood,b._brood.n):b,cls=home&&home.becomeAgent;
if(!cls)return null;
const agents=BD.agentsOf(getDb(),cls).map(c=>(C.resolveEntry(getDb(),{name:c.n,p:0,code:null,q:1})||null)).filter(Boolean);
return{cls,agents,now:b._brood&&b.heroRec?b.heroRec.n:null};
}






function linkKwsNow(g,names){
const p=g&&g.pend;
if(!p||!p.card||p.dealt !=null||!Array.isArray(names))return[];
const cap=p.defCap&&p.defCap.n===1?(p.defCap.count||"hand"):null,lost=Array.isArray(p.loseKw)?p.loseKw.map(x=> String(x).toLowerCase()):[];
const carried={dominate:cap==="hand",overpower:cap==="action",piercing:(p.lateOps||[]).some(o=> o&&o[0]==="piercing")};
return names.filter(k=>{if(lost.indexOf(k)>=0)return false;try{return !!carried[k]||PR.hasKwNow(p.card,k);}catch(e){return false;}});
}







function hitNow(g){
const p=g&&g.pend;
if(!p||!p.card||p.dealt !=null)return null;
const n=(p.onHit||[]).length +(p.onHitHero||[]).length +(p.condOnHit||[]).length +(p.runeOnHit?1:0);
if(!n)return null;
const from=(p.hitSrc||[]).filter(x=> typeof x==="string"&&x);
return{from,more:!!p.runeOnHit||!from.length};
}









function hitDmgNow(g){
const p=g&&g.pend;
if(!p||!p.card||p.dealt !=null)return 0;
const sum=ops=>(ops||[]).reduce((t,o)=> t +(Array.isArray(o)&&(o[0]==="arcane"||o[0]==="dmg"||o[0]==="loseLife")&&typeof o[1]==="number"&&o[1]> 0?o[1]:0),0);
let n=sum(p.onHit)+ sum(p.onHitHero);
const a=at(g,P.attackingPlayer(g));
if(a){
for(const e of a.hitNext||[])if(e)n +=sum(e.ops);
for(const w of[...(a.gear||[]),...((a.board||[]).map(b=> b&&b.card))]){
if(!w||w.destroyed||!PR.abilitiesLive(w))continue;
let hw=null;try{hw=PR.fxParse(w).hitWatch;}catch(e){hw=null;}
if(hw&&PR.qualMatches(hw.q,p.card,{}))n +=sum(hw.ops);
}
}
return n;
}
















function defValueNow(g,seat,uid){
const sd=at(g,seat)||{},link=g&&g.pend;
const gi=(sd.gear||[]).findIndex(x=> x&&x.uid===uid),piece=gi >=0?sd.gear[gi]:null;
const c=piece||(sd.hand||[]).find(x=> x&&x.uid===uid);
if(!c)return null;
if(!link)return piece?gearDef(piece):(c.def !=null?c.def:null);
const bh=sd.blockH||[];
const handDefenders=bh.filter(u=>(sd.hand||[]).some(x=> x.uid===u)).length
+(!piece&&bh.indexOf(uid)< 0?1:0)+ PR.rxDefenders(sd).fromHand;
return E.defendValue(sd,c,{...(piece?{base:gearDef(piece)}:{}),weaponAttack:link.from==="weapon",atkCard:link.card,turn:g.turn,handDefenders});
}






function strike(g){
const link=g.pend;
if(!link)return g;
if(PR.wardBearers(at(g,P.defendingPlayer(g))).length > 1){
let held=null;E.EAR.hush=true;
try{held=strikeNow(g,true);}finally{E.EAR.hush=false;}
if(held)return{...g,pend:{...link,wardHold:true},prompt:held};
}
return strikeNow(g,false);
}

function strikeNow(g,asking){
const link=g.pend;
const atk=P.attackingPlayer(g),def=P.defendingPlayer(g);
let n=g;
const sd=at(n,def);





n={...n,actor:link.by !=null?link.by:atk};
const{parts,vals,wall,handBlockers,spentGear,spentHand,rxDef,holds}=wallTally(sd,link,n.turn);






















n=put(n,def,s=>({...s,
gear:(s.gear||[]).map(x=> spentGear.indexOf(x.uid)>=0?gearBlockApply(x,holds[x.uid]):x),
chainBlocked:[...(s.chainBlocked||[]),...spentGear],
hand:(s.hand||[]).filter(c=> spentHand.indexOf(c)< 0),
blockH:[],blockG:[],blockRx:[],
blockedHand:handBlockers}));
if(spentHand.length)n=toGrave(n,def,spentHand);







const gave=E.EAR.fn?[]:null;
const pre=withEffects(n,(fx,s)=> fx.linkPumps(s,{gave,equipDefenders:spentGear.length,
defenders:spentGear.length + handBlockers + rxDef.all,


handBlockers:handBlockers + rxDef.all,




defAtkAction:spentHand.some(c=> PR.isAtkActionCard(c))}));
n=pre.game;

let total=Math.max(0,(pre.total||0)- wall);






if(link.target&&link.target.kind==="ally"
&&!((at(n,link.target.side)||{}).board||[]).some(b=> b&&b.uid===link.target.uid))total=0;


















const afterWall=total;
if(!(link.target&&link.target.kind==="ally")){
const pv=withEffects(n,(fx,st)=>
fx.preventDamage(st,def,total,(link.card||{}).name,
{unpreventable:!!(link.card&&link.card.name&&PR.fxParse(link.card).unpreventable),ask:asking,picks:link.wards}));
if(asking)return pv.ask?PM.buildPrompt(pv.game,{tag:"pick",side:def,src:(link.card||{}).name,by:P.other(def),
ward:{kind:"strike",amount:afterWall,left:pv.ask.left,only:pv.ask.only,stopped:0}}):null;
n=pv.game;
total=pv.dealt;
}
if(asking)return null;


if(E.EAR.fn)E.EAR.fn({k:"atk",by:link.by !=null?link.by:atk,to:def,card:link.card,from:link.from||null,power:pre.total||0,gave,
wall:[...spentGear,...spentHand.map(c=> c.uid)].map(u=>({uid:u,n:vals[u]||0})).concat((sd.blockRx||[]).map(l=>({label:l.label||"",n:l.def||0}))),
blocked:Math.min(wall,pre.total||0),prevented:afterWall - total,dealt:total,ally:!!(link.target&&link.target.kind==="ally"),
gone:afterWall < Math.max(0,(pre.total||0)- wall)});





if(link.target&&link.target.kind==="ally"){


const dying=((at(n,link.target.side).board)||[])
.find(b=> b&&b.uid===link.target.uid);
const out=GM.damageAlly(n,link.target.side,link.target.uid,total,{ceases:c=> PR.ceasesToExist(c)});
n=out.game;

if(total > 0)n=withEffects(n,(fx,st)=> fx.creditDmg(st,P.other(def),total));
(out.msgs||[]).forEach(m=>{n=say(n,m);});





if(out.killed)n=put(n,link.target.side,s=>({...s,
grave:(s.grave||[]).map(c=> c._gy==null?{...c,_gy:n.turn}:c)}));




if(out.killed&&dying){






const dth=withEffects(n,(fx,st)=> fx.allyDeath(st,dying.card,link.target.side,false).game);
n=dth;
}
}else{
n=put(n,def,s=>({...s,hp:s.hp - total}));


if(total > 0)n=withEffects(n,(fx,st)=> fx.creditHeroDmg(st,P.other(def),total));
}














n={...n,pend:{...link,...(n.pend||{}),power:pre.total||0,dealt:total,wall,handBlockers}};



















const blkNote=parts.length
?` Wall of ${wall} — ${parts.join(", ")} — stops ${Math.min(wall,pre.total||0)}.`
:"";





const heroHit=total > 0&&!(link.target&&link.target.kind==="ally");
const paid=withEffects(n,(fx,s)=> fx.linkPayload(s,{
total,pumps:pre.pumps,blkNote,heroHit,afterWall,power:pre.total||0}));
n=paid.game;



if(total > 0){n={...n,hitSeq:(n.hitSeq||0)+ 1,lastDmg:total};}




n=withEffects(n,(fx,st)=> fx.fileDestroyedGear(st));

return openPrompt(winCheck(n,atk));
}













function resolveLink(g){
return g;
}




















function declaredWall(g,defSeat){
const sd=at(g,defSeat)||{};
const hand=(sd.blockH||[])
.map(u=>(sd.hand||[]).find(c=> c.uid===u)).filter(Boolean);
const gear=(sd.blockG||[])
.map(u=>(sd.gear||[]).find(c=> c.uid===u)).filter(Boolean);




return{handBlockers:hand.length + PR.rxDefenders(sd).fromHand,defenders:[...gear,...hand]};
}

function closeChain(g){
let n=g;
const spent=n.chainCards||[];






const keepActor=n.actor;
for(const{by,card,from}of spent){
n=withEffects({...n,actor:by},(fx,s)=> fx.fileAttack(s,card,from||"hand"));
}
if(spent.length)n={...n,actor:keepActor};








let filedAny=false;
for(let i=0;i < 2;i++){
const sd=at(n,i)||{};
if((sd.blockH||[]).length||(sd.blockG||[]).length){
n=E.fileWall(n,i,sd.blockH||[],sd.blockG||[]);
filedAny=true;
}
n=put(n,i,s=>({...s,blockH:[],blockG:[],blockRx:[],chainBlocked:[]}));
}
if(filedAny)n=withEffects(n,(fx,st)=> fx.fileDestroyedGear(st));




n=E.closeChainGrants(n);



return{...n,pend:null,stack:[],chainCards:[]};
}
















const winCheck=(g,by)=>{
for(let i=0;i < 2;i++){
if(at(g,i).hp <=0){
const down=at(g,i).hp < 0?put(g,i,s=>({...s,hp:0})):g;
return say({...down,over:{winner:P.other(i),how:"life"},priority:null},
at(g,i).name + " is down. " + at(g,P.other(i)).name + " takes it.");
}
}
return g;
};





















































































const STALEMATE_TURNS=20;
const LOOP_RING=8;
const STILL_ZONES=["deck","hand","pitch","grave","banish","soul","board","gear"];
const _uidListRaw=z=>(z||[]).map(e=>(e&&e.uid !=null)?e.uid:(e&&e.card?e.card.uid:"?")).join(".");




const _uidMemo=new WeakMap();
const _uidList=z=>{
if(!z)return "";
let v=_uidMemo.get(z);
if(v===undefined){v=_uidListRaw(z);_uidMemo.set(z,v);}
return v;
};







const HIDDEN_ZONES=new Set(["deck","hand","intimidated"]);
const _faceDownAt=(z,c)=> !!c&&((z==="arsenal"&&!c._faceUp)||(z==="gear"&&c._faceDown));
const _pubUids=z=> _uidList((z||[]).filter(c=> !_faceDownAt("gear",c)))+ "#" +(z||[]).filter(c=> _faceDownAt("gear",c)).length;
function stillSig(g){
return(g.sides||[]).map(sd=>
sd.hp + "|" + STILL_ZONES.map(z=> HIDDEN_ZONES.has(z)?"n" +(sd[z]||[]).length
:z==="pitch"?(sd.pitch||[]).map(e=> String(e&&e.uid)).sort().join(".")
:z==="gear"?_pubUids(sd.gear):_uidList(sd[z])).join("/")+ "|"
+(!sd.arsenal?"-":_faceDownAt("arsenal",sd.arsenal)?"#":(sd.arsenal.uid !=null?sd.arsenal.uid:"-"))+ "|" +(sd.intimidated||[]).length
).join("||");
}
const decksSpent=g=>(g.sides||[]).every(sd=> !(sd.deck||[]).length);


const _loopId=e=>{
const c=e&&e.card?e.card:e;
if(!c)return "?";
if(PR.isToken(c))return "~" + c.name;
return String(e.uid !=null?e.uid:(c.uid !=null?c.uid:"?"));
};
const _loopSet=z=>(z||[]).map(_loopId).sort().join(".");

const _loopZone=(sd,z)=> HIDDEN_ZONES.has(z)?"n" +(sd[z]||[]).length
:z==="gear"?_loopSet((sd.gear||[]).filter(c=> !_faceDownAt("gear",c)))+ "#" +(sd.gear||[]).filter(c=> _faceDownAt("gear",c)).length
:_loopSet(sd[z]);
function loopSig(g){
return(g.sides||[]).map(sd=>{
const names={};
for(const z of STILL_ZONES)for(const e of(sd[z]||[])){
if(!e||e.uid==null)continue;

if(HIDDEN_ZONES.has(z)||_faceDownAt(z,e)){names[e.uid]="#";continue;}
const c=e.card?e.card:e;
if(c&&c.uid !=null)names[c.uid]=_loopId(e);
}
const ctr=Object.keys(sd.counters||{}).map(u=>{
const bag=sd.counters[u]||{};
const held=Object.keys(bag).filter(k=> bag[k]).sort().map(k=> k + bag[k]).join(",");
return held?(names[u]||u)+ "{" + held + "}":"";
}).filter(Boolean).sort().join(";");
return sd.hp + "|" + STILL_ZONES.map(z=> _loopZone(sd,z)).join("/")+ "|"
+(!sd.arsenal?"-":_faceDownAt("arsenal",sd.arsenal)?"#":_loopId(sd.arsenal))+ "|" +(sd.intimidated||[]).length + "|" + ctr;
}).join("||");
}
const LIGHT_DRAW="Last Light ends with both heroes level: a draw.";
const DRAW_LINE="Draw \u2014 nothing can change any more, so neither hero can win.";






function recapStep(g){
const sides=g.sides||[];
if(sides.length !==2)return g;
const hp=sides.map(sd=> Math.max(0,+sd.hp||0)),was=g.recap;
if(!was||!Array.isArray(was.hp))return{...g,recap:{hp,lost:[0,0],gain:[0,0],big:[null,null]}};
if(hp[0]===was.hp[0]&&hp[1]===was.hp[1])return g;
const lost=was.lost.slice(),gain=was.gain.slice(),big=was.big.slice();
hp.forEach((h,i)=>{const d=was.hp[i]- h;
if(d > 0){lost[i]+=d;if(!big[i]||d > big[i].amt)big[i]={amt:d,turn:g.turn};}
else if(d < 0)gain[i]-=d;});
return{...g,recap:{hp,lost,gain,big}};
}
function stalemateCheck(g){



g=GM.resetLeavers(g);
g=recapStep(g);
if(g.over)return g;
const was=g.still||{},sig=stillSig(g);
let still=was.sig===sig?was:{...was,sig,since:g.turn};

const lp=was.loop;
if(!lp||lp.turn !==g.turn){
const ps=loopSig(g),ring=lp?lp.ring:[];
still={...still,loop:{turn:g.turn,ring:[ps].concat(ring).slice(0,LOOP_RING),
since:(lp&&ring.includes(ps))?lp.since:g.turn}};
}


const idle=Math.max(g.turn - still.since,g.turn - still.loop.since);
if(idle >=STALEMATE_TURNS)
return say({...g,still,over:{winner:null,how:"stalemate"},priority:null},DRAW_LINE);
return still===g.still?g:{...g,still};
}







const LIGHT_TURNS=4;
function lastLight(g,o){
if(!g||g.over||g.lastLight)return g;
return say({...g,lastLight:{from:g.turn,ends:g.turn + LIGHT_TURNS,cup:!!(o&&o.cup)}},
"LAST LIGHT: this turn is finished, then each player has two more. Higher life wins.");
}

function lightOut(g){
const l=g.lastLight;
if(!l||g.over||g.turn <=l.ends)return g;
const[a,b]=g.sides.map(sd=> sd.hp);
let n=g,winner=a > b?0:b > a?1:null;
if(winner==null&&l.cup){
if(l.ends < l.from + 2 * LIGHT_TURNS)return say({...g,lastLight:{...l,ends:g.turn}},"Level on life: one more turn.");
const d=RNG.int(g.rng,2);
n=say({...g,rng:d.rng},"Level on life to the last. The dice decide.");winner=d.v;
}
return say({...n,over:{winner,how:"clock",light:true},priority:null},
winner==null?LIGHT_DRAW:GM.sv(at(n,winner),"win")+ " at Last Light, " + Math.max(a,b)+ " life to " + Math.min(a,b)+ ".");
}



function drawText(over,sides){
if(!over||over.winner !==null)return null;
if(over.how==="clock")return{status:LIGHT_DRAW,title:"A DRAW",
names:(sides[0]?sides[0].name:"")+ " and " +(sides[1]?sides[1].name:""),
note:"Time ran low for both, and Last Light ended with the heroes level on life."};
return{status:DRAW_LINE,title:"A DRAW",
names:(sides[0]?sides[0].name:"")+ " and " +(sides[1]?sides[1].name:""),
note:"Nothing has changed for ten turns each, so neither hero can win."};
}





function reduce(g,a,seat){
if(!(g&&g.lean))return reduceBody(g,a,seat);
g=unreveal(g,a);
const r=PM.leanScope(()=> reduceBody(g,a,seat));
return !r.error&&r.state&&r.state.viewSeat !=null&&VW?{...r,state:VW.reView(r.state,r.state.viewSeat)}:r;
}
function reduceBody(g,a,seat){













const why=legal(g,a,seat);
if(why)return{state:g,error:why};



let n={...g,actor:seat};

switch(a.t){
case "concede":

n={...n,over:{winner:P.other(seat),how:"concession"},priority:null};
n=say(n,at(n,seat).name + " concedes.");
break;

case "timeout":
n={...n,over:{winner:P.other(seat),how:"clock"},priority:null};
n=say(n,GM.sv(at(n,seat),"run")+ " out of time.");
break;


case "pitchOrder":{
const pz=at(g,seat).pitch,by=new Map(pz.map(c=>[String(c.uid),c]));
n=put(n,seat,s=>({...s,pitch:a.uids.map(u=> by.get(String(u)))}));
n=say(n,"(c) " + GM.sv(at(n,seat),"put")+ " the pitch zone in order.");
const tp=g.turnPlayer;
n=endPhasePitch({...n,pitchFor:null,actor:tp},tp,seat===tp?1:2);
break;
}





case "promptSel":n={...n,prompt:PM.promptToggleSel(n.prompt,a.i)};break;
case "promptChoose":n={...n,prompt:PM.promptChoose(n.prompt,a.choice)};break;
case "promptDecline":n={...n,prompt:PM.promptDecline(n.prompt)};break;
case "promptTakeBack":n={...n,prompt:PM.promptTakeBack(n.prompt)};break;
case "promptMove":n={...n,prompt:PM.promptMove(n.prompt,a.i,a.dir)};break;
case "promptConfirm":{
const owed=soakOwed(n,seat);
if(owed){n=owed;break;}
n=unseal(n,a);
n=withEffects(n,(fx,s2)=> fx.applyAnswer(s2,s2.prompt,a.pitch !=null?{pitch:a.pitch}:null));
break;
}

case "play":n=doPlay(n,a,seat);break;
case "activate":n=doActivate(n,a,seat);break;
case "paySel":n=doPaySel(n,a,seat);break;
case "payConfirm":n=doPayConfirm(n,seat);break;
case "payCancel":n=doPayCancel(n,seat);break;
case "split":n=doSplit(n,a,seat);break;
case "xval":n=doXval(n,a,seat);break;
case "discost":n=doDiscCost(n,a,seat);break;
case "soulcost":n=doSoulCost(n,a,seat);break;
case "boardcost":n=doBoardCost(n,a,seat);break;
case "abtarget":n=doAbTarget(n,a,seat);break;
case "usurp":n=doUsurp(n,a,seat);break;
case "bancost":n=doBanCost(n,a,seat);break;
case "addPay":n=doAddPay(n,a,seat);break;
case "boost":n=doBoost(n,a,seat);break;
case "fuse":n=doFuse(n,a,seat);break;
case "charge":n=doCharge(n,a,seat);break;
case "defend":n=doDefend(n,a,seat);break;
case "arsenal":n=doArsenal(n,a,seat);break;
case "pass":n=settle(P.pass(n));break;





case "endTurn":
n=say(n,at(n,seat).name + " passes the turn.");
n=settle(P.pass(n));
break;
}

if(n.pend&&n.pend.wardHold&&!n.prompt&&!n.over)n=settle(strike({...n,pend:{...n.pend,wardHold:false},actor:seat}));

if(n.endHold !=null&&!n.prompt&&!n.over)n=resumeEnd(n);








if(!n.over&&n.priority !=null&&!n.prompt)n=winCheck(n);
return{state:stalemateCheck(clearKnown(n,g)),error:null};
}



























function clearKnown(g,prev){
let out=g;
(g.sides||[]).forEach((sd,i)=>{
const deck=sd.deck||[],hand=sd.hand||[];
const anyMark=c=> c&&(c._kb||c._kt||c._kh);


const hasMark=anyMark(sd.arsenal)||hand.some(anyMark)||deck.some(anyMark)||(sd.intimidated||[]).some(anyMark)||(sd.pitch||[]).some(anyMark);
if(!hasMark)return;
let kb=0;while(kb < deck.length&&deck[deck.length - 1 - kb]&&deck[deck.length - 1 - kb]._kb)kb++;
let kt=0;while(kt < deck.length - kb&&deck[kt]&&deck[kt]._kt)kt++;

let privateOut=false;
const was=prev&&prev.sides&&prev.sides[i];
if(was){
const now=new Set(hand.map(c=> c&&String(c.uid)));
const hiddenNow=new Map();
deck.forEach(c=> c&&hiddenNow.set(String(c.uid),c));
if(sd.arsenal&&!sd.arsenal._faceUp)hiddenNow.set(String(sd.arsenal.uid),sd.arsenal);
(sd.intimidated||[]).forEach(c=> c&&hiddenNow.set(String(c.uid),c));
for(const c of(was.hand||[])){
if(!c||now.has(String(c.uid)))continue;
const went=hiddenNow.get(String(c.uid));
if(went&&!went._kt&&!went._kb){privateOut=true;break;}
}
}
if((sd.intimidated||[]).length)privateOut=privateOut||hand.some(c=> c&&c._kh);



let kbBroken=false;
if(was&&kb){
const pdk=was.deck||[];let pk=0;
while(pk < pdk.length&&pdk[pdk.length - 1 - pk]&&pdk[pdk.length - 1 - pk]._kb)pk++;
const nowKb=new Set(deck.slice(deck.length - kb).map(c=> String(c.uid)));
const hidNow=new Set(hand.filter(c=> c&&!c._kh).map(c=> String(c.uid)));
if(sd.arsenal&&!sd.arsenal._faceUp)hidNow.add(String(sd.arsenal.uid));
(sd.intimidated||[]).forEach(c=> c&&hidNow.add(String(c.uid)));
deck.slice(0,deck.length - kb).forEach(c=> c&&hidNow.add(String(c.uid)));



kbBroken=pdk.slice(pdk.length - pk).concat(was.pitch||[]).some(c=> c&&!nowKb.has(String(c.uid))&&hidNow.has(String(c.uid)));
}



let drewTop=new Set();
if(was&&hand.some(c=> c&&c._kt)){
const pd=(was.deck||[]).map(c=> c&&String(c.uid)),nd0=deck.map(c=> c&&String(c.uid));


const m=nd0.length?pd.indexOf(nd0[0]):pd.length;
const old=new Set(pd);
if(m > 0&&pd.slice(m).join(",")===nd0.slice(0,pd.length - m).join(",")
&&nd0.slice(pd.length - m).every(u=> !old.has(u)))drewTop=new Set(pd.slice(0,m));
}
let ch=false;
const fixHand=c=>{
if(!c)return c;
let x=c;
if(x._kb)x=GM.unmark(x,"_kb");
if(x._kt)x=drewTop.has(String(x.uid))?GM.markKnown(x,"_kh"):GM.unmark(x,"_kt");
if(x._kh&&privateOut)x=GM.unmark(x,"_kh");
if(x !==c)ch=true;
return x;
};
const fixDeck=(c,j)=>{
if(!c)return c;
let x=c;
if(x._kh)x=GM.unmark(x,"_kh");
if(x._kb&&(kbBroken||j < deck.length - kb))x=GM.unmark(x,"_kb");
if(x._kt&&j >=kt)x=GM.unmark(x,"_kt");
if(x !==c)ch=true;
return x;
};
const fixElse=c=>{const x=GM.unknown(c);if(x !==c)ch=true;return x;};
const nh=hand.map(fixHand),nd=deck.map(fixDeck);
const na=sd.arsenal?fixElse(sd.arsenal):sd.arsenal;
const ni=(sd.intimidated||[]).map(fixElse),np=sd.pitch?sd.pitch.map(fixElse):sd.pitch;
if(!ch)return;
out=put(out,i,s=>({...s,hand:nh,deck:nd,arsenal:na,intimidated:ni,pitch:np}));
});





const lk=out.revealed;
if(lk&&lk._from !=null&&prev&&prev.sides&&out.sides&&out.sides[lk._from]){
const ids=sd=>((sd&&sd.deck)||[]).map(c=> c&&String(c.uid));
const was=ids(prev.sides[lk._from]),now=ids(out.sides[lk._from]);
if(was.some((u,j)=> now[j]!==u))out={...out,revealed:null};
}




const pr=out.revealed;
if(pr&&pr._to==null&&pr.uid !=null&&out.sides){
const u=String(pr.uid);
const hid=out.sides.some(sd=> sd&&(
(sd.hand||[]).some(c=> c&&String(c.uid)===u&&!c._kh)
||(sd.deck||[]).some(c=> c&&String(c.uid)===u&&!c._kt&&!c._kb)
||(sd.arsenal&&!sd.arsenal._faceUp&&String(sd.arsenal.uid)===u)
||(sd.intimidated||[]).some(c=> c&&String(c.uid)===u)));
if(hid)out={...out,revealed:null};
}
return out;
}


function doPlay(g,a,seat){
const zone=a.from||"hand";











{
const sd0=at(g,seat);
const c0=zone==="arsenal"?sd0.arsenal:(sd0[zone]||[])[find(sd0[zone]||[],a.uid)];
if(c0&&PR.isSplit(c0)&&a.half===undefined&&g._half==null){
const hs=PR.splitHalves(c0)||[];
return say({...g,pending:{kind:"split",seat,card:c0,from:zone,
target:a.target,halves:hs.map(h=> h.name)}},
c0.name + " is a split card — " + at(g,seat).name + " declares "
+ hs.map(h=> h.name).join(" or ")
+(PR.hasKw(c0,"meld")?", or melds both.":"."));
}
}












{
const sdx=at(g,seat);
const cx0=zone==="arsenal"?sdx.arsenal:(sdx[zone]||[])[find(sdx[zone]||[],a.uid)];
if(cx0&&cx0.cx&&g._x==null){
const base=effCost(cx0,sdx,PR.costCtx(g,seat));




const max=Math.max(0,Math.floor(((sdx.res||0)+ payCeiling(sdx,cx0)- base) / cx0.cx));
return say({...g,pending:{kind:"xval",seat,card:cx0,from:zone,
target:a.target,max,per:cx0.cx}},
cx0.name + " costs X " + cx0.cx + " times — " + sdx.name + " declares X.");
}
}




const target=targetOf(g,seat,a.target);
const sd=at(g,seat);
const card=zone==="arsenal"?sd.arsenal:sd[zone][find(sd[zone],a.uid)];
const cost=effCost(card,sd,PR.costCtx(g,seat));




const window=playWindowFor(g,seat,card,g._half,zone);








if(cost > sd.res){







return say({...g,pending:{kind:"pay",seat,card,from:zone,need:cost,window,target}},
card.name + " costs " + cost + " and " + GM.sv(sd,"hold")+ " " + sd.res + " — pitch, or cancel.");
}





return maybeUsurp(g,card,zone,seat,window,target);
}



























function cardWindows(card,half){
if(!PR.isSplit(card))return TY.playWindows(card);
const hs=PR.splitHalves(card)||[];
if(!hs.length)return TY.playWindows(card);
if(half===0||half===1)return TY.playWindows(hs[half]);
const union=[...new Set([].concat(...hs.map(h=> TY.playWindows(h))))];
if(half==="both")return union.indexOf("action")>=0?["action"]:union;
return union;
}















function windowsNow(g,seat,card,half,zone){
if(card&&card._attackRx)return["attack-reaction"];
if(card&&card._instant)return["instant"];
const base=cardWindows(card,half);
if(base.indexOf("instant")>=0)return base;
const grant=PR.playsAsInstant(card,{
notYourTurn:g.turnPlayer !==seat,
board:at(g,seat).board,
zone:zone||"hand",
arsenalInstant:!!bOf(g,seat).arsenalInstant,



grants:at(g,seat).instantNextQ||[],



hist:at(g,seat).hist||{}
});
return grant?base.concat(["instant"]):base;
}

function playWindowFor(g,seat,card,half,zone){
if(card&&card._attackRx)return "attack-reaction";
if(card&&card._instant)return "instant";
const mine=windowsNow(g,seat,card,half,zone);
const open=P.speedAllowed(g,seat).filter(w=> mine.indexOf(w)>=0);
if(!open.length)return null;
return open.find(w=> !PR.splitCostsAP(card,half,w))||open[0];
}






function doActivate(g,a,seat){
const sd=at(g,seat);
if(a.from==="hand"){
const c=sd.hand[find(sd.hand,a.uid)];





{const q=askDiscCost(g,seat,c,a);if(q)return q;}
const _hat=PR.handAbilityTax(c,sd,PR.costCtx(g,seat));
if(_hat > sd.res)
return say({...g,pending:{kind:"pay",seat,card:c,from:"handAbility",need:_hat,target:null}},
c.name + "'s ability costs " + _hat + " to activate and " + GM.sv(sd,"hold")+ " " + sd.res
+ " — pitch, or cancel.");
const out=withEffects({...g,actor:seat},(fx,s)=>{
const r=fx.activateHandAbility(s,c);
return r.why?say(s,r.why + "."):r.game;
});
return settle(out);
}



if(a.from==="hero"||a.uid==="hpow"){














const ab=bOf(g,seat).HPOW;
{const q=askDiscCost(g,seat,ab,a)||askSoulCost(g,seat,ab,a)||askBoardCost(g,seat,ab,a)||askAbTarget(g,seat,ab,a);if(q)return q;}
const acost=effCost(ab,sd,PR.costCtx(g,seat));
if(acost > sd.res||chiShort(sd,ab)> 0)
return say({...g,pending:{kind:"pay",seat,card:ab,from:"hero",need:acost,target:null}},
ab.name + " costs " + acost + " and " + GM.sv(sd,"hold")+ " " + sd.res + " — pitch, or cancel.");
return commitPlay(g,ab,"hero",seat,null,null);
}





{
const _bpUid=typeof a.uid==="string"&& /^bp/.test(a.uid);
const bi=(sd.board||[]).findIndex(b=> b&&(_bpUid?("bp" + b.uid)===a.uid:b.uid===a.uid));
if(bi >=0){
const b=sd.board[bi];






const _ally=_bpUid?null:PR.allyAttack(b.card);
const _aura=(_ally||_bpUid)?null
:PR.auraAttackOf(b.card,sd,{yourTurn:seat===g.turnPlayer,
discount:bOf(g,seat).auraDiscount});















if(!_ally&&!_aura){
const ab=BD.boardPow(b);
{const q=askDiscCost(g,seat,ab,a)||askSoulCost(g,seat,ab,a)||askBoardCost(g,seat,ab,a)||askAbTarget(g,seat,ab,a);if(q)return q;}
const bcost=effCost(ab,sd,PR.costCtx(g,seat));
if(bcost > sd.res||chiShort(sd,ab)> 0)
return say({...g,pending:{kind:"pay",seat,card:ab,from:"board",
need:bcost,target:null}},
ab.name + " costs " + bcost + " and " + GM.sv(sd,"hold")+ " " + sd.res
+ " — pitch, or cancel.");
return commitPlay(g,ab,"board",seat,null,null);
}
const aa=_ally||_aura||{cost:0};
const route=_ally?"ally":_aura?"aura":"ally";
const target=targetOf(g,seat,a.target);
const _abc=boardAtkCost(g,seat,b.card,aa,route);
if(_abc > sd.res)
return say({...g,pending:{kind:"pay",seat,card:b.card,from:route,need:_abc,target}},
b.card.name + " costs " + _abc + " to attack and " + GM.sv(sd,"hold")
+ " " + sd.res + " — pitch, or cancel.");
return commitPlay(g,b.card,route,seat,null,target);
}
}




const _abUid=typeof a.uid==="string"&& /^gp/.test(a.uid);
const piece=sd.gear[_abUid
?(sd.gear||[]).findIndex(x=> x&&("gp" + x.uid)===a.uid)
:find(sd.gear,a.uid)];




if(_abUid||!PR.isWeapon(piece)){
const ab=piece.powCard;
{const q=askDiscCost(g,seat,ab,a)||askSoulCost(g,seat,ab,a)||askBoardCost(g,seat,ab,a)||askAbTarget(g,seat,ab,a);if(q)return q;}
const acost=effCost(ab,sd,PR.costCtx(g,seat));
if(acost > sd.res||chiShort(sd,ab)> 0)
return say({...g,pending:{kind:"pay",seat,card:ab,from:"hero",need:acost,target:null}},
ab.name + " costs " + acost + " and " + GM.sv(sd,"hold")+ " " + sd.res + " — pitch, or cancel.");
return commitPlay(g,ab,"hero",seat,null,null);
}
const wc=PR.weaponCost(piece.tx||"");




const cost=effCost(piece,sd,PR.costCtx(g,seat));
const target=targetOf(g,seat,a.target);
if(cost > sd.res){
return say({...g,pending:{kind:"pay",seat,card:piece,from:"weapon",need:cost,target}},
piece.name + " costs " + cost + " to swing and " + GM.sv(sd,"hold")+ " " + sd.res + " — pitch, or cancel.");
}
return commitPlay(g,piece,"weapon",seat,null,target);
}












function soakOwed(g,seat){
const pr=g.prompt,sd=at(g,seat);
if(!pr||!sd||!sd.askPitch)return null;
if(pr.tag==="pay"){
const cost=pr.choice==="pay"?(pr.cost||0):0;
if(cost <=(sd.res||0))return null;
const zs=s=>[...(s.gear||[]),...(s.board||[]).map(b=> b&&b.card),...(s.hand||[]),...(s.grave||[]),s.arsenal];
const src=[g.pend&&g.pend.card,...(g.chainCards||[]).map(e=>(e&&e.card)||e),...zs(at(g,seat)),...zs(at(g,1 - seat))]
.find(c=> c&&c.name&&c.name===pr.src)||{uid:"pay:" +(pr.src||"?"),name:pr.src||"the payment"};
return say({...g,prompt:null,pending:{kind:"pay",seat,card:src,from:"prompt",need:cost,prompt:pr,target:null}},
GM.sv(sd,"pitch")+ " " + cost + "{r} for " +(pr.src||"the payment")+ ".");
}
if(pr.tag !=="soak")return null;
const chosen=(pr.sel||[]).map(i=>(pr.options||[])[i]).filter(Boolean);
const cost=chosen.reduce((a,o)=> a +(o.cost||0),0);
if(cost <=(sd.res||0))return null;
const first=chosen.find(o=>(o.cost||0)> 0)||chosen[0];
const piece=[...(sd.gear||[]),...(sd.board||[]).map(b=> b&&b.card)]
.find(c=> c&&first&&c.uid===first.uid)||{uid:"soak:" +(first?first.uid:"?"),name:first?first.name:"Arcane Barrier"};
return say({...g,prompt:null,pending:{kind:"pay",seat,card:piece,from:"prompt",need:cost,prompt:pr,target:null}},
GM.sv(sd,"pitch")+ " for " + chosen.map(o=> o.name).join(", ")+ " — " + cost + "{r} to prevent the arcane.");
}

function doPaySel(g,a,seat){
const sel=(at(g,seat).paySel||[]);
const next=sel.indexOf(a.uid)>=0?sel.filter(u=> u !==a.uid):[...sel,a.uid];
return put(g,seat,s=>({...s,paySel:next}));
}

function doPayCancel(g,seat){




let n=put(g,seat,s=>({...s,paySel:[]}));






const was=g.pending;
n={...n,pending:null};

if(was&&was.from==="prompt"&&was.prompt)return say({...n,prompt:was.prompt},"Payment cancelled — choose again.");
for(const k of HELD_DECL)delete n[k];
return say(n,"Payment cancelled.");
}






function doPayConfirm(g,seat){
const p=g.pending;
const sd=at(g,seat);
const sel=sd.paySel||[];
const pitched=sel.map(u=> sd.hand.find(c=> c.uid===u)).filter(Boolean);
const gained=pitched.reduce((t,c)=> t +(c.pitch||0),0);

let n=put(g,seat,s=>({...s,
hand:s.hand.filter(c=> sel.indexOf(c.uid)< 0),
pitch:[...(s.pitch||[]),...pitched],
res:(s.res||0)+ gained,
paySel:[]}));
n=say(n,"Pitched " + pitched.map(c=> c.name).join(" and ")+ " for " + gained + ".");
n={...n,pending:null};

if(p.from==="prompt"&&p.prompt)return withEffects(n,(fx,s2)=> fx.applyAnswer(s2,p.prompt));



if(p.from==="handAbility")return doActivate(n,{t:"activate",uid:p.card.uid,from:"hand"},seat);



return maybeUsurp(n,p.card,p.from,seat,p.window,p.target);
}















































const boostable=(card,sd)=> !!card&&PR.printedKw(card,"boost")
&&!!sd&&(sd.deck||[]).length > 0;








function commitPlayBoosted(g,card,zone,seat,window,target,doBoost,addPaid){
const out=commitPlay({...g,_doBoost:!!doBoost,_addPaid:!!addPaid},
card,zone,seat,window,target);
if(out&&(out._doBoost !==undefined||out._addPaid !==undefined
||out._half !==undefined||out._fuseUid !==undefined
||out._chargeUids !==undefined||out._x !==undefined
||out._usurpUid !==undefined||out._banCostUid !==undefined)){
const n={...out};delete n._doBoost;delete n._addPaid;delete n._half;
delete n._fuseUid;delete n._chargeUids;delete n._x;delete n._usurpUid;delete n._banCostUid;return n;
}
return out;
}










































































function maybeUsurp(g,card,zone,seat,window,target){
const offer=g._usurpUid===undefined?PR.usurpOffer(card,at(g,seat)):null;
if(!offer)return maybeBanCost(g,card,zone,seat,window,target);
return say({...g,pending:{kind:"usurp",seat,card,from:zone,window,target,uids:offer.uids}},
card.name + " has usurp — " + at(g,seat).name + " chooses which Runechant to destroy.");
}
function doUsurp(g,a,seat){
const p=g.pending;
const uid=(p.uids||[]).indexOf(a.uid)>=0?a.uid:(p.uids||[])[0];
return maybeBanCost({...g,pending:null,_usurpUid:uid},p.card,p.from,seat,p.window,p.target);
}









function maybeBanCost(g,card,zone,seat,window,target){
const uids=g._banCostUid===undefined&&PR.isCardPlay(zone)?PM.banCostChoice(card,at(g,seat)):null;
if(!uids)return maybeCharge(g,card,zone,seat,window,target);
return say({...g,pending:{kind:"bancost",seat,card,from:zone,window,target,uids}},
card.name + " has an additional cost — " + at(g,seat).name + " may banish a card from the graveyard.");
}
function doBanCost(g,a,seat){
const p=g.pending;
const uid=a.uid !=null&&(p.uids||[]).indexOf(a.uid)>=0?a.uid:null;
return maybeCharge({...g,pending:null,_banCostUid:uid},p.card,p.from,seat,p.window,p.target);
}






function banCostWorth(g,seat,uid){
const c=((at(g,seat)||{}).grave||[]).find(x=> x&&x.uid===uid);
if(!c)return -99;
return(PR.fxParse(c).fromBan?1:0)-(PR.printedKw(c,"blood debt")?1:0);
}
function banCostAnswer(g){
const p=pendingOf(g);
if(!p||p.kind !=="bancost")return null;
const by=(x,y)=> banCostWorth(g,p.seat,y)- banCostWorth(g,p.seat,x)
||(String(x)< String(y)?-1:String(x)> String(y)?1:0);
const best=[...(p.uids||[])].sort(by)[0];
return best !=null&&banCostWorth(g,p.seat,best)>=0?best:null;
}


function usurpWorth(g,seat,uid,noUsurp){
const b=((at(g,seat)||{}).board||[]).find(x=> x&&x.uid===uid);
if(!b)return -99;
const fx=PR.fxParse(b.card);
const made=ops=>(ops||[]).filter(o=> o[0]==="rune").reduce((t,o)=> t +(+o[1]||0),0);


const lost=((fx.atkTrigger&&fx.atkTrigger.ops)||[]).filter(o=> o[0]==="arcane").reduce((t,o)=> t +(+o[1]||0),0);
if(noUsurp)return made(fx.onDestroy)- lost;
const ga=(fx.onUsurp||[]).some(o=> o[0]==="ga")?1:0;
return made(fx.onUsurp)+ made(fx.onDestroy)+ ga - lost;
}
function usurpAnswer(g){
const p=pendingOf(g);
if(!p||p.kind !=="usurp")return null;
const by=(x,y)=> usurpWorth(g,p.seat,y)- usurpWorth(g,p.seat,x)
||(String(x)< String(y)?-1:String(x)> String(y)?1:0);
return[...(p.uids||[])].sort(by)[0]||null;
}

function maybeCharge(g,card,zone,seat,window,target,picked){
const got=picked||[];
let offer=PR.chargeOffer(card,at(g,seat),card&&card.uid,got);



if(offer&&g.lean&&g.viewSeat !=null&&g.viewSeat !==seat){
const hand=at(g,seat).hand||[],held=new Set(hand.map(c=> c&&String(c.uid)));
let k=got.filter(u=> !held.has(String(u))).length;
const uids=offer.uids.filter(u=> !(k > 0&& /^\?/.test(String(u))&&k--));
offer=uids.length?{...offer,uids}:null;
}



const nx=got.length?{...g,_chargeUids:got}:g;
if(!offer)return maybeFuse(nx,card,zone,seat,window,target);
return say({...nx,pending:{kind:"charge",seat,card,from:zone,window,target,
uids:offer.uids,picked:got,multi:offer.multi}},






got.length
?card.name + " charges again — " + at(g,seat).name
+ " may put ANOTHER card from hand into " + GM.sp(at(g,seat))+ " soul ("
+ got.length + " so far)."
:card.name + " has charge — " + at(g,seat).name
+ " may put a card from hand into " + GM.sp(at(g,seat))+ " soul.");
}

function doCharge(g,a,seat){
const p=g.pending;
const n={...g,pending:null};



const uid=(a.uid !=null&&(p.uids||[]).indexOf(a.uid)>=0)?a.uid:null;
const got=uid==null?(p.picked||[]):[...(p.picked||[]),uid];




if(uid !=null&&p.multi)
return maybeCharge(n,p.card,p.from,seat,p.window,p.target,got);
return maybeFuse(got.length?{...n,_chargeUids:got}:n,
p.card,p.from,seat,p.window,p.target);
}

function maybeFuse(g,card,zone,seat,window,target){
let offer=PR.fusionOffer(card,at(g,seat),card&&card.uid);



const fc=card&&PR.fxParse(card).fusionCost,veiled=!!fc&&PR.handVeiled(at(g,seat),card.uid);
if(!offer&&veiled)offer={types:fc.types,uids:[]};
if(!offer)return maybeAddPay(g,card,zone,seat,window,target);
const blind=veiled&&g.lean&&g.viewSeat !=null&&g.viewSeat !==seat;
return say({...g,pending:{kind:"fuse",seat,card,from:zone,window,target,
types:offer.types,uids:blind?null:offer.uids,...(veiled?{veiled:true}:{})}},
card.name + " has " + offer.types.join("/")+ " fusion — " + at(g,seat).name
+ " may reveal " +(/^[aeiou]/i.test(offer.types[0]||"")?"an ":"a ")
+ offer.types.join("/")+ " card from hand.");
}

function doFuse(g,a,seat){
const p=g.pending;
const n={...g,pending:null};




const uid=(a.uid !=null&&(p.uids==null?!!g.lean:p.uids.indexOf(a.uid)>=0))?a.uid:null;
return maybeAddPay(uid==null?n:{...n,_fuseUid:uid},
p.card,p.from,seat,p.window,p.target);
}












const addPayable=(g,card,sd,seat)=>{
const ap=PR.fxParse(card).addPay;



return !!ap&&!!sd&&(sd.res||0)>=effCost(card,sd,PR.costCtx(g,seat))+ ap.cost;
};

function maybeAddPay(g,card,zone,seat,window,target){
if(!addPayable(g,card,at(g,seat),seat))
return maybeBoost(g,card,zone,seat,window,target);
const ap=PR.fxParse(card).addPay;
return say({...g,pending:{kind:"addPay",seat,card,from:zone,window,target,cost:ap.cost}},
card.name + " has an additional cost — " + at(g,seat).name
+ " may pay " + ap.cost + " more.");
}





function doSplit(g,a,seat){
const p=g.pending;
const half=(a.half==="both"||a.half===1)?a.half:0;
const n={...g,pending:null,_half:half};
return doPlay(n,{t:"play",uid:p.card.uid,from:p.from,target:p.target,half},seat);
}









function askDiscCost(g,seat,ab,a){
if(g._discCostUid !=null)return null;



const veiled=PR.handVeiled(at(g,seat),ab&&ab.uid);
const uids=PM.discCostChoice(ab,at(g,seat),veiled);
if(!uids)return null;
const blind=veiled&&g.lean&&g.viewSeat !=null&&g.viewSeat !==seat;
return say({...g,pending:{kind:"discost",seat,card:ab,act:{...a},uids:blind?null:uids,...(veiled?{veiled:true}:{})}},
ab.name + " costs a discard — which " +(ab._discardSubject||"card")+ "?");
}








function askSoulCost(g,seat,ab,a,picked){
if(g._soulCostUids !=null)return null;
const uids=PM.soulCostChoice(ab,at(g,seat),picked);
if(!uids)return null;
return say({...g,pending:{kind:"soulcost",seat,card:ab,act:{...a},uids,picked:picked||[]}},
String(ab.name).replace(/ — (?:ability|hero power)$/,"")+ " costs a card from the soul — which one?");
}
function doSoulCost(g,a,seat){
const p=g.pending;
const picked=[...(p.picked||[]),a.uid];
const n0={...g,pending:null};
const more=askSoulCost(n0,seat,p.card,p.act,picked);
if(more)return more;
const names=picked.map(u=>((at(g,seat).soul||[]).find(x=> x&&x.uid===u)||{}).name||"that card");
const n=say({...n0,_soulCostUids:picked},
at(g,seat).name + " will banish " + names.join(" and ")+ " from the soul to pay for "
+ String(p.card.name).replace(/ — (?:ability|hero power)$/,"")+ ".");
return doActivate(n,p.act,seat);
}









function askBoardCost(g,seat,ab,a){
if(g._destroyUid !==undefined)return null;
const offer=PR.boardCostOffer(ab,at(g,seat));
if(!offer)return null;
const name=offer.name;
return say({...g,pending:{kind:"boardcost",seat,card:ab,act:{...a},uids:offer.uids,name}},
String(ab.name).replace(/ — (?:ability|hero power)$/,"")+ " costs a " + name + " — which one?");
}
function doBoardCost(g,a,seat){
const p=g.pending;
const b=((at(g,seat).board)||[]).find(x=> x&&x.uid===a.uid);
const n=say({...g,pending:null,_destroyUid:a.uid},
at(g,seat).name + " will destroy " +(b?b.card.name:"that permanent")+ " to pay for "
+ String(p.card.name).replace(/ — (?:ability|hero power)$/,"")+ ".");
return doActivate(n,p.act,seat);
}



function boardCostAnswer(g){
const p=pendingOf(g);
if(!p||p.kind !=="boardcost")return null;
const by=(x,y)=> usurpWorth(g,p.seat,y,true)- usurpWorth(g,p.seat,x,true)
||(String(x)< String(y)?-1:String(x)> String(y)?1:0);
return[...(p.uids||[])].sort(by)[0]||null;
}











function soulCostAnswer(g){
const p=pendingOf(g);
if(!p||p.kind !=="soulcost")return null;
const soul=at(g,p.seat).soul||[];
const c=(p.uids||[]).map(u=> soul.find(x=> x&&x.uid===u)).filter(Boolean)
.sort((x,y)=>(+x.pitch||0)-(+y.pitch||0)
||(String(x.uid)< String(y.uid)?-1:String(x.uid)> String(y.uid)?1:0))[0];
return c?c.uid:(p.uids||[])[0];
}

















const abName=ab=> String(ab.name).replace(/ — (?:ability|hero power)$/,"");
function abTargetPool(g,seat,ab){
const sd=at(g,seat);
const spec=PR.abPickBound(sd,ab,PR.costCtx(g,seat));
return spec?PM.promptPickPool(sd,spec):[];
}
function declareAbTarget(g,seat,ab,card){
const x=PR.abTargetSpec(ab).xOf==="cost"?(card.cost||0):null;
return say({...g,_actTarget:{uid:card.uid,name:card.name},...(x !=null?{_x:x}:{})},
GM.sv(at(g,seat),"declare")+ " " + card.name + " as the target of " + abName(ab)
+(x !=null?" — X is " + x + ".":"."));
}
function askAbTarget(g,seat,ab,a){
if(g._actTarget !==undefined)return null;
if(!PR.abTargetSpec(ab))return null;
const pool=abTargetPool(g,seat,ab);
if(pool.length===1)return doActivate(declareAbTarget(g,seat,ab,pool[0]),a,seat);
if(!pool.length)return doActivate({...g,_actTarget:null},a,seat);
return say({...g,pending:{kind:"abtarget",seat,card:ab,act:{...a},uids:pool.map(c=> c.uid)}},
GM.sv(at(g,seat),"activate")+ " " + abName(ab)+ " — choose its target.");
}
function doAbTarget(g,a,seat){
const p=g.pending;
const card=abTargetPool(g,seat,p.card).find(c=> c.uid===a.uid);
const n={...g,pending:null};
return doActivate(declareAbTarget(n,seat,p.card,card),p.act,seat);
}






function abTargetAnswer(g){
const p=pendingOf(g);
if(!p||p.kind !=="abtarget")return null;
const cs=abTargetPool(g,p.seat,p.card).filter(c=>(p.uids||[]).indexOf(c.uid)>=0);
let best=null;
for(const c of cs)
if(!best||(c.power||0)>(best.power||0)
||((c.power||0)===(best.power||0)&&String(c.uid)< String(best.uid)))best=c;
return best?best.uid:(p.uids||[])[0];
}
function doDiscCost(g,a,seat){
const p=g.pending;
const c=(at(g,seat).hand||[]).find(x=> x&&x.uid===a.uid);
const n=say({...g,pending:null,_discCostUid:a.uid},
at(g,seat).name + " will discard " +(c?c.name:"that card")+ " to pay for " + p.card.name + ".");
return doActivate(n,p.act,seat);
}

function doXval(g,a,seat){
const p=g.pending;
const n=say({...g,pending:null,_x:a.x},at(g,seat).name + " declares X = " + a.x + ".");


return doPlay(n,{t:"play",uid:p.card.uid,from:p.from,target:p.target},seat);
}

function doAddPay(g,a,seat){



const p=g.pending;
const n={...g,pending:null};



if(!a.yes)return maybeBoost(n,p.card,p.from,seat,p.window,p.target);
return commitPlayBoosted({...n,_addPaid:true},p.card,p.from,seat,p.window,p.target,
false,true);
}





function maybeBoost(g,card,zone,seat,window,target){
if(!boostable(card,at(g,seat)))
return commitPlayBoosted(g,card,zone,seat,window,target,false);
return say({...g,pending:{kind:"boost",seat,card,from:zone,window,target}},
card.name + " has boost — " + at(g,seat).name
+ " may banish the top card of the deck as an additional cost.");
}

function doBoost(g,a,seat){
const p=g.pending;
const n={...g,pending:null};
return commitPlayBoosted(n,p.card,p.from,seat,p.window,p.target,!!a.yes);
}




































const HELD_DECL=["_half","_doBoost","_addPaid","_fuseUid","_chargeUids","_x","_discCostUid","_addDiscPaid","_soulCostUids","_actTarget","_usurpUid","_banCostUid","_destroyUid"];
const HELD_LIFT={hand:1,arsenal:1,grave:1,banish:1};






const heldSpeed=(card,zone,window)=>
window==="action"||
(window==null&&(zone==="weapon"||zone==="ally"||zone==="aura"||
((zone==="hero"||zone==="board")&&PR.abWindow(card)==="action")));

function holdPlay(g,card,zone,seat,window,target){



const sd=at(g,seat);
const lifted=!!HELD_LIFT[zone];
const decl={};
let n={...g};






for(const k of HELD_DECL)if(n[k]!==undefined)decl[k]=n[k];
for(const k of HELD_DECL)delete n[k];
n=put(n,seat,s=>{
const o={...s,res:0};
if(lifted){
if(zone==="arsenal")o.arsenal=null;
else o[zone]=(s[zone]||[]).filter(c=> !(c&&c.uid===card.uid));
}
return o;
});




















if(lifted){
const afx=card&&card.name?PR.fxParse(card):null;
if(afx&&afx.addCost&&afx.addCost.discard){
const r=withEffects({...n,actor:seat},(fx,s)=> fx.payAddCost(s,card,afx));
n=r.game;
decl._addDiscPaid=r.discarded;
}
}
const shown=String(card.name||"").replace(/ — (?:ability|hero power)$/,"");


const aimed=decl._actTarget&&decl._actTarget.name?" → " + decl._actTarget.name:"";







const frostAt=(sd.board||[]).filter(PR.isFrostbite).map(b=> b.uid);









const price=PR.effCost(card,sd,PR.costCtx(g,seat));



















const layer={k:"play",label:shown + aimed + " (on the stack)",seat,card,zone,window,
target:target||null,decl,res:sd.res||0,lifted,frostAt,price};




n={...n,stack:[...(n.stack||[]),layer],
featured:{card,chip:"ON THE STACK"}};






n=P.give(n,seat);




if(!n.lean&&!someoneCanRespond(n))return resolveHeld(n);
return say(n,shown + " is on the stack — either seat may answer at instant speed before it resolves.");
}





function someoneCanRespond(g){
return canRespond(g,0)||canRespond(g,1);
}

function canRespond(g,s){
const h={...g,priority:s,passed:[false,false]};
const sd=at(h,s);
const cands=[];
for(const z of["hand","grave","banish"])
for(const c of(sd[z]||[]))if(c&&c.uid !=null)cands.push({t:"play",uid:c.uid,from:z});
if(sd.arsenal)cands.push({t:"play",uid:sd.arsenal.uid,from:"arsenal"});
for(const x of(sd.gear||[]))if(x){
cands.push({t:"activate",uid:x.uid});
if(x.pow)cands.push({t:"activate",uid:"gp" + x.uid});
}
for(const b of(sd.board||[]))if(b&&b.uid !=null){
cands.push({t:"activate",uid:b.uid});
if(b.kind==="ally"&&PR.allyAttack(b.card)&&BD.boardPow(b))cands.push({t:"activate",uid:"bp" + b.uid});
}
cands.push({t:"activate",from:"hero",uid:"hpow"});
for(const c of(sd.hand||[]))if(c&&c.uid !=null)cands.push({t:"activate",from:"hand",uid:c.uid});
for(const a of cands){
let why;
try{why=legal(h,a,s);}catch(e){why="threw";}
if(why==null)return true;
}
return false;
}











function resolveHeld(g){
const L=g.stack[g.stack.length - 1];
let n={...g,stack:g.stack.slice(0,-1)};
let parked=null;
n=put(n,L.seat,s=>{
const o={...s,res:(s.res||0)+(L.res||0)};
if(L.lifted){
if(L.zone==="arsenal"){parked=s.arsenal||null;o.arsenal=L.card;}
else o[L.zone]=[...(s[L.zone]||[]),L.card];
}
return o;
});

let lateFrost=[];
if(L.frostAt)n=put(n,L.seat,s=>{
lateFrost=(s.board||[]).filter(b=> PR.isFrostbite(b)&&L.frostAt.indexOf(b.uid)< 0);
return lateFrost.length?{...s,board:(s.board||[]).filter(b=> lateFrost.indexOf(b)< 0)}:s;
});
n={...n,...L.decl,_resolvingHeld:true};
if(L.price !=null&&L.card&&L.card.uid !=null)n._heldPrice={uid:L.card.uid,cost:L.price};
let out=commitPlay(n,L.card,L.zone,L.seat,L.window,L.target);
if(lateFrost.length)out=put(out,L.seat,s=>({...s,board:[...(s.board||[]),...lateFrost]}));
out={...out};
delete out._resolvingHeld;
delete out._heldPrice;
for(const k of HELD_DECL)delete out[k];




if(parked&&!at(out,L.seat).arsenal)out=put(out,L.seat,s=>({...s,arsenal:parked}));
return out;
}

function commitPlay(g,card,zone,seat,window,target){




if(target&&target.kind==="spectra"
&&(isAttack(card)||zone==="weapon"||zone==="ally"||zone==="aura"))
g=withEffects({...g,actor:seat},(fx,s)=> fx.spectraStrike(s,target.side,target.uid,card.name));
if(!g._resolvingHeld&&heldSpeed(card,zone,window))
return holdPlay(g,card,zone,seat,window,target);



const fromWeapon=zone==="weapon";
const sd=at(g,seat);


const idx=zone==="arsenal"?0:find(sd[zone]||[],card.uid);














const _wall=declaredWall(g,P.other(seat));
let n=withEffects({...g,actor:seat},
(fx,s)=> fx.execute(s,card,zone,idx,
{window,target,handBlockers:_wall.handBlockers,defenders:_wall.defenders}));





if(zone==="hero"||zone==="board"){delete n._actTarget;delete n._x;delete n._destroyUid;}

delete n._arcTgt;delete n._dmgWayAlly;
if(n._declared){
const d=n._declared;delete n._declared;
return declareAttack(n,card,seat,zone,target,d);
}


















if(PR.isDR(card)&&n.pend){
const atkSeat=n.pend.by !=null?n.pend.by:n.turnPlayer;
if(seat !==atkSeat){
const dsd=at(n,seat);
const dv=E.defendValue(dsd,card,
{weaponAttack:n.pend.from==="weapon",atkCard:n.pend.card,turn:n.turn,

fromArsenal:zone==="arsenal",




addPaid:g._addPaid===true});
if(dv > 0){
n=put(n,seat,s=>({...s,
blockRx:[...(s.blockRx||[]),{label:card.name + " " + dv,def:dv,from:zone}]}));



const pd=card.def||0;
n=say(n,card.name + " joins the wall at instant speed — it defends for " + dv +
(dv !==pd?" (printed " + pd + ")":"")+ ".");
}
}
}



























return P.reset(n);
}

function declareAttack(g,card,seat,fromZone,target,declared){
const fromWeapon=fromZone==="weapon";








































const inPlay=fromWeapon||fromZone==="ally"||fromZone==="aura";
const tgt=target||{kind:"hero",side:P.other(seat),uid:null};












if(tgt.kind==="spectra"){
const inArena=fromWeapon||fromZone==="ally"||fromZone==="aura";
let c=say({...g,pend:null,stack:[],featured:null,
chainCards:inArena?(g.chainCards||[]):[...(g.chainCards||[]),{by:seat,card,from:fromZone}]},
card.name + " has no attack-target left — the attack is cleared and the combat chain closes.");



c=put(c,seat,s=>({...s,ap:Math.max(0,(s.ap||0)- 1)}));
c=closeChain(c);
return openPrompt(settle(P.breakChain({...c,step:"close"})));
}








const link=g.pend||{};
const total=declared?declared.total:(card.power||0);
const ga=link.ga !=null?link.ga:fxParse(card).ga;
let n={...g,











pend:{...link,name:card.name,card,by:seat,total,ga,target:tgt},



stack:[],




















chainCards:inPlay?(g.chainCards||[])
:[...(g.chainCards||[]),{by:seat,card,from:fromZone}],
featured:{card,chip:"LINK " +((g.chain||[]).length + 1)}};
n=P.declareAttack(n,seat);











if(declared&&declared.declNote&&declared.declNote.trim())n=say(n,declared.declNote.trim());





















n=winCheck(n);
if(n.over)return n;
return openPrompt(settle(n));
}




function doDefend(g,a,seat){
const sd=at(g,seat);
const isGear=find(sd.gear,a.uid)>=0;
const key=isGear?"blockG":"blockH";
const cur=sd[key]||[];
const on=cur.indexOf(a.uid)< 0;
const name=(isGear?sd.gear.find(x=> x.uid===a.uid):sd.hand.find(x=> x.uid===a.uid)).name;
let n=put(g,seat,s=>({...s,
[key]:on?[...cur,a.uid]:cur.filter(u=> u !==a.uid)}));
n=say(n,at(n,seat).name +(on?" declares ":" withdraws ")+ name + ".");







return P.reset(n);
}






function doArsenal(g,a,seat){
let n=g;
if(a.heave){
const h=E.heave(n,seat,a.uid);
n=h.game;
for(const m of h.msgs)n=say(n,m);
















n=withEffects({...n,actor:seat},
(fx,s2)=> fx.faceUpArsenal(s2,[],"Heave","hand",true));
if(h.ops.length)
n=withEffects({...n,actor:seat},(fx,s2)=> fx.runOps(s2,h.ops,"Heave"));
return endPhaseAfterArsenal({...n,arsenalFor:null},seat);
}
const uid=arsUid(n,a,seat);
if(uid !=null){
const c=at(n,seat).hand.find(x=> x.uid===uid);
n=put(n,seat,s=>({...s,hand:s.hand.filter(x=> x.uid !==uid),arsenal:c}));



n=say(n,"(b) " + GM.sv(at(n,seat),"set")+ " a card face down in the arsenal.");
}else{
n=say(n,"(b) Arsenal left empty — nothing set.");
}
return endPhaseAfterArsenal({...n,arsenalFor:null},seat);
}













function resumeEnd(g){
const seat=g.endHold;
return endPhaseAfterBegin({...g,endHold:null},seat);
}
function doEndTurn(g,seat){
let n=say({...g},"— End phase —");
n=P.toPhase(n,"end");
























{
const be=E.beginEndPhase(n,seat,getDb());
n=be.game;
for(const m of be.msgs)n=say(n,m);
if(be.ops.length)
n=withEffects({...n,actor:seat},(fx,s2)=> fx.runOps(s2,be.ops,be.src||be.fired.join(", ")));


n=winCheck(n);
if(n.over)return n;
}











if((n.promptQ||[]).length){
n=openPrompt(n);
if(n.prompt)return{...n,endHold:seat};
}
return endPhaseAfterBegin(n,seat);
}




function endPhaseAfterBegin(g,seat){
let n=g;










for(let i=0;i < 2;i++)n=GM.resetAllyLife(n,i);
n=say(n,"(a) Allies recover.");


const hand=at(n,seat).hand;
if(!at(n,seat).arsenal&&hand.length&&PR.arsFree(at(n,seat))> 0)
return say({...n,arsenalFor:seat},"(b) " + at(n,seat).name + " may set a card in the arsenal, or skip.");
return endPhaseAfterArsenal(say(n,"(b) No arsenal set."),seat);
}





const pitchChoice=(g,i)=>{
const sd=at(g,i),pz=sd.pitch||[];
return !!sd.askPitch&&pz.length > 1&&new Set(pz.map(c=> c?c.name + "|" +(c.pitch||0):"")).size > 1;
};
function endPhaseAfterArsenal(g,seat){return endPhasePitch(g,seat,0);}
function endPhasePitch(g,seat,k){
const order=[seat,P.other(seat)];
for(;k < 2;k++)if(pitchChoice(g,order[k]))return{...g,pitchFor:order[k]};
return endPhaseAfterPitch(g,seat);
}
function endPhaseAfterPitch(g,seat){
let n=g;


for(let i=0;i < 2;i++){
const pz=at(n,i).pitch||[];




if(pz.length)n=put(n,i,s=>({...s,deck:[...s.deck,...pz.map(c=> c?{...GM.unknown(c),_kb:true}:c)],pitch:[]}));
}
n=say(n,"(c) Pitch zones go to the bottom of their decks.");


















n=put(n,seat,s=>({...s,
weaponUsed:{},heroTapped:false,
board:(s.board||[]).map(b=> b.spent?{...b,spent:false}:b)}));
n=say(n,"(d) " + GM.sv(at(n,seat),"untap")+ ".");





const wasted=at(n,seat).res;
n=P.endTurn(n);
if(wasted)n=say(n,"(e) " + wasted + " floating resource(s) fizzle.");
else n=say(n,"(e) Points clear.");

















const first=g.turn===1;
const seats=first?[seat,P.other(seat)]:[seat];
for(const i of seats)n=drawTo(n,i);
n=say(n,"(f) " +(seats.length > 1?seats.map(i=> at(n,i).name).join(" and ")+ " draw":GM.sv(at(n,seats[0]),"draw"))+ " to intellect."
+(first&&seats.length > 1?" (CR 4.4.3f — first turn only.)":""));









{
const si=E.settleIntellect(n,seat);
n=si.game;
for(const m of si.msgs)n=say(n,m);
}




















for(let i=0;i < 2;i++)n=put(n,i,s=>({...s,
hist:S.freshHist(),weaponUsed:perTurnCleared(s)}));


















n=lightOut(n);
if(n.over)return n;



n=say(n,"— " + at(n,n.turnPlayer).name + "'s turn " + n.turn + " —");
{
const inc=n.turnPlayer;



const fz=E.thawFreeze(n,inc);
if(fz.thawed.length){n=say(fz.game,fz.thawed.join(", ")+ " thaws — free to be played again.");}



{const aw=E.armNextTurn(n,inc);n=aw.game;
for(const m of aw.msgs)n=say(n,m);}
const sp=E.tickSuspense(n,inc);
if(sp.msgs.length){
n=sp.game;
for(const m of sp.msgs)n=say(n,m);


if(sp.ops.length)
n=withEffects({...n,actor:inc},(fx,s2)=> fx.runOps(s2,sp.ops,sp.src||sp.fired.join(", ")));
}





const sw=E.sweepArena(n,inc,"turn");
if(sw.msgs.length){
n=sw.game;
for(const m of sw.msgs)n=say(n,m);
if(sw.ops.length)
n=withEffects({...n,actor:inc},(fx,s2)=> fx.runOps(s2,sw.ops,sw.src||sw.fired.join(", ")));
}
}

return P.toPhase(n,"action");
}













const perTurnCleared=PR.perTurnCleared;




















function drawTo(g,i){
const sd=at(g,i);
const need=Math.max(0,(sd.int||0)- sd.hand.length);
if(!need)return g;
const drawn=sd.deck.slice(0,need);
let n=put(g,i,s=>({...s,hand:[...s.hand,...drawn],deck:s.deck.slice(drawn.length)}));
if(drawn.length < need)
n=say(n,GM.sv(at(n,i),"draw")+ " " + drawn.length + " of " + need
+ " — the deck is empty. (CR 4.5.3: that is not a loss.)");
return n;
}










function moves(g,seat){
if(!g||g.over||(seat !==0&&seat !==1))return[];
const sd=g.sides[seat],out=[];
const add=a=>{if(legal(g,a,seat)===null)out.push(a);};

if(g.phase==="end"&&g.pitchFor===seat){const u=(sd.pitch||[]).map(c=> c.uid);
add({t:"pitchOrder",uids:u});add({t:"pitchOrder",uids:u.slice().reverse()});return out;}
(sd.hand||[]).forEach(c=>{if(!c)return;
add({t:"play",uid:c.uid,from:"hand"});
add({t:"activate",from:"hand",uid:c.uid});
add({t:"defend",uid:c.uid});});


if(sd.arsenal)add({t:"play",uid:sd.arsenal.uid,from:"arsenal"});
["banish","grave"].forEach(z=>(sd[z]||[]).forEach(c=> c&&add({t:"play",uid:c.uid,from:z})));
(sd.gear||[]).forEach(c=>{if(!c)return;

if(PR.isWeapon(c)||!(c.pow&&c.powCard))add({t:"activate",uid:c.uid});
add({t:"activate",uid:"gp" + c.uid});
add({t:"defend",uid:c.uid});});
(sd.board||[]).forEach(b=>{if(!b)return;add({t:"activate",uid:b.uid});

if(b.kind==="ally"&&PR.allyAttack(b.card)&&BD.boardPow(b))add({t:"activate",uid:"bp" + b.uid});});
add({t:"activate",from:"hero",uid:"hpow"});
return out;
}

return{seal,reveals,ownReveals,unreveal,canRespond,STALEMATE_TURNS,LOOP_RING,STILL_ZONES,stillSig,loopSig,recapStep,stalemateCheck,clearKnown,drawText,ACTIONS,newMatch,legal,moves,reduce,settle,strike,closeChain,
playableWhy,drawTo,winCheck,linkNow,linkKwsNow,agentsNow,hitNow,hitDmgNow,defValueNow,abTargetAnswer,targets,spectraOf,targetOf,targetSpec,boardAttackOf,boardAbilityOf,abWindowOf,defActGainNow,keepsActionPoint,traverseOffer,freePick,cyclePick,riderPick,riderLead,arsenalAttack,arsenalUsable,arsenalPayable,arsenalPower,playGate,gateColourWanted,gateReserve,gateRaises,chargePitchWanted,soulCostAnswer,boardCostAnswer,usurpAnswer,usurpWorth,banCostAnswer,banCostWorth,abAmpTakers,abIsWeapon,abAttacks,ctrPickTakers,condGaNow,arsTurnPays,cloakFor,markFirst,arenaUseful,allyPumpFirst,defendsNow,drCoverNow,foePumpOdds,DEFENDS_OPS,pumpsNow,pumpShortNow,grantedInstant,oppTurnTrigger,oppTurnTriggerPlay,tokenPiece,grantReserve,abPieceForRes,abSpendsPiece,abPieceResGain,boostShare,grantTakers,grantedSwings,landsNothing,instantNextTakers,weaponPumpOf,gaNextPiece,nonAtkHeld,discardDrawPiece,lifeGainOf,linkGoesAgain,gaAbilityRedundant,payBuysGoAgain,lookChoice,arcaneOf,chargeView,effPowerNow,handNow,chargeMore,
actorOf,act,foe,at,put,bAct,bOf,say,toGrave,mint,paySum,chiNeed,pendingOf,waitingOn,defaultFor,lastLight,
handFree:PR.handFree,

setDb,effectsFor,withEffects,openPrompt,autoAnswer,
PENDING_KINDS,PROMPT_ACTIONS};
});
