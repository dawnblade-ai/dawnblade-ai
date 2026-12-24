









(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnGame=factory();
})(typeof self!=="undefined"?self:this,function(){












function parseDeck(raw){
const gear=[],deck=[];let hero=null;
raw.trim().split("\n").forEach(line=>{
const[a,name,p,code]=line.split("|");
const e={name:name.trim(),p:parseInt(p,10)||0,code:(code||"").trim()||null};
if(a==="H")hero=e;else if(a==="G")gear.push(e);else{e.q=parseInt(a,10)||1;deck.push(e);}
});
return{hero,gear,deck};
}

const gearDef=gr=> gr.destroyed?0:(gr.curDef!=null?gr.curDef:(gr.def||0));
















const gearDeclareWhy=gr=> !gr?"that piece is not there"
:gr.destroyed?gr.name + " is destroyed"
:(gr.def==null&&gr.curDef==null)?gr.name + " prints no defence"
:null;











function gearBlockApply(gr,hold){
const kws=(gr.kw||[]).map(k=>String(k).toLowerCase());
const d=gearDef(gr);const n={...gr};


if(gr.brk||kws.some(k=>k.includes("blade break")))n.destroyed=true;
else if(kws.some(k=>k.includes("guardwell"))){n.curDef=0;}
else if(kws.some(k=>k.includes("temper"))){n.curDef=Math.max(0,d-1);if(n.curDef + Math.max(0,+hold||0)<=0)n.destroyed=true;}
else if(kws.some(k=>k.includes("battleworn"))){n.curDef=Math.max(0,d-1);}
return n;
}















function slotOf(c){
const t=((c&&c.tt)||"").toLowerCase();
if(/off[\s-]?hand/.test(t))return{z:"off",h:1,lab:"off"};
if(/\bquiver\b/.test(t))return{z:"qvr",h:0,lab:"quiver"};
if(/\b2h\b/.test(t))return{z:"2h",h:2,lab:"2h"};
if(/\b1h\b/.test(t))return{z:"1h",h:1,lab:"1h"};
if(/\bhead\b/.test(t))return{z:"head",h:0,lab:"head"};
if(/\bchest\b/.test(t))return{z:"chest",h:0,lab:"chest"};
if(/\barms\b/.test(t))return{z:"arms",h:0,lab:"arms"};
if(/\blegs\b/.test(t))return{z:"legs",h:0,lab:"legs"};
if(/weapon/.test(t)||(c&&c.power!=null))return{z:"1h",h:1,lab:"1h?"};
return{z:"misc",h:0,lab:"gear"};
}












const HANDS=2;
const handsUsed=cards=>(cards||[])
.filter(c=> c&&!c.destroyed)
.reduce((a,c)=> a + slotOf(c).h,0);
const handsFree=cards=> HANDS - handsUsed(cards);










const EQUIP_SUBTYPES= /\b(1h|2h|arms|chest|head|heads|legs|off-hand|quiver)\b/i;
function equipWhy(gear,c){
const t=(c&&c.tt)||"";
if(!EQUIP_SUBTYPES.test(t)&&!((c&&c.ty)||[]).some(w=> EQUIP_SUBTYPES.test(String(w))))
return "it has no subtype that can be equipped";
const sl=slotOf(c),live=(gear||[]).filter(g=> g&&!g.destroyed);
if(sl.h > 0)return sl.h > handsFree(live)?"no free hand":null;
return live.some(g=> slotOf(g).z===sl.z)?"its " + sl.lab + " zone is taken":null;
}


























const isSecondPerson=nm=> /^you$/i.test(String(nm||""));
const thirdPerson=base=> base==="have"?"has":base==="are"?"is"
: /(?:s|sh|ch|x|z)$/.test(base)?base + "es":base + "s";
const svName=(nm,base)=>
String(nm||"")+ " " +(isSecondPerson(nm)?base:thirdPerson(base));
const sv=(sd,base)=> svName((sd&&sd.name)||"",base);




























const spName=nm=> isSecondPerson(nm)?"your":String(nm||"")+ "'s";
const sp=sd=> spName((sd&&sd.name)||"");










function typeAbbr(c){
const t=((c&&c.tt)||"").toLowerCase();
if(/attack reaction/.test(t))return "React";
if(/defense reaction/.test(t))return "D-React";
if(/\binstant\b/.test(t))return "Instant";
if(/\bally\b/.test(t))return "Ally";
if(/\bitem\b/.test(t))return "Item";
if(/\baura\b/.test(t))return "Aura";
if(/\btrap\b/.test(t))return "Trap";
if(/\bhero\b/.test(t))return "Hero";
if(/weapon|off[\s-]?hand|\b[12]h\b/.test(t))return slotOf(c).lab.toUpperCase();
if(/attack/.test(t)&& /action/.test(t))return "Attack";
if(/equipment/.test(t))return "Block";
if(/action/.test(t))return "Non-attack";
return "";
}




















const ARMOR_SLOTS=["head","chest","arms","legs"];
const gearLive=p=> !!p&&!p.destroyed;



const exposedZones=sd=>
ARMOR_SLOTS.filter(z=> !((sd&&sd.gear)||[]).some(p=> gearLive(p)&&slotOf(p).z===z));
const hasExposedZone=sd=> exposedZones(sd).length > 0;








































const isAlly=b=> !!(b&&b.kind==="ally"&&b.card);
const allyBaseLife=b=>(b&&b.card&&b.card.life !=null)?b.card.life:null;
const allyLife=b=>{
if(!b)return null;
if(b.life !=null)return b.life;
return allyBaseLife(b);
};
const isAttackable=b=> isAlly(b)&&allyLife(b)!=null&&allyLife(b)> 0;

















function attackTargets(game,defIdx,heroCard,opts){
const sd=game&&game.sides&&game.sides[defIdx];
if(!sd)return[];
const spectra=(opts&&typeof opts.attackable==="function")?opts.attackable:null;
const hero=Object.assign({},heroCard||{name:sd.name||"Hero",tt:"Hero",tx:""},{
_target:{kind:"hero",side:defIdx,uid:null},
_life:sd.hp
});
const isSpectra=b=> !!(spectra&&b&&b.card&&!b._dead&&spectra(b.card));
const allies=(sd.board||[]).filter(b=> isAttackable(b)&&!isSpectra(b)).map(b=>
Object.assign({},b.card,{
_target:{kind:"ally",side:defIdx,uid:b.uid},
_life:allyLife(b)
}));
const made=(sd.board||[]).filter(isSpectra).map(b=>
Object.assign({},b.card,{_target:{kind:"spectra",side:defIdx,uid:b.uid}}));
return[hero,...allies,...made];
}


const targetCanBeDefended=t=> !t||t.kind==="hero";











function damageAlly(game,side,uid,amount,opts){
const msgs=[];
const sides=game.sides.slice();
const sd=Object.assign({},sides[side]);
let killed=null;
sd.board=(sd.board||[]).map(b=>{
if(b.uid !==uid)return b;
const before=allyLife(b);






const after=before - amount;
if(after <=0){killed=b;return Object.assign({},b,{life:0,_dead:true});}
return Object.assign({},b,{life:after});
});





if(killed){






















const wg=(killed.card.kw||[]).some(k=> String(k).toLowerCase()==="watery grave");
msgs.push(killed.card.name + " takes " + amount + " and goes down" +
(wg?" — face-down in the graveyard, so it will not be replayed.":"."));
sd.board=sd.board.filter(b=> !b._dead);




const dead=Object.assign({},killed.card._front||killed.card,{_fd:true});
if(opts&&opts.ceases&&opts.ceases(killed.card)){}
else if(killed.owner !=null&&killed.owner !==side&&sides[killed.owner]){
delete dead._owner;
sides[killed.owner]=Object.assign({},sides[killed.owner],
{grave:[dead,...(sides[killed.owner].grave||[])]});
}else
sd.grave=[dead,...(sd.grave||[])];
}else{
const now=(sd.board.find(b=> b.uid===uid)||{});
msgs.push("Ally takes " + amount +(now.life !=null?" — " + now.life + " life left.":"."));
}
sides[side]=sd;
return{game:Object.assign({},game,{sides}),msgs,killed:killed?killed.card.name:null};
}




function resetAllyLife(game,side){
const sides=game.sides.slice();
const sd=Object.assign({},sides[side]);
sd.board=(sd.board||[]).map(b=> isAlly(b)&&b.life !=null
?Object.assign({},b,{life:allyBaseLife(b)}):b);
sides[side]=sd;
return Object.assign({},game,{sides});
}






























const isRunechantEntry=b=> !!(b&&b.card&&String(b.card.name||"").toLowerCase()==="runechant");




function addRunechants(game,side,n,template,mkUid){
if(!(n > 0)||!template)return game;
const sides=game.sides.slice();
const sd=Object.assign({},sides[side]);
const made=[];
for(let i=0;i < n;i++){






const seq=mkUid?mkUid():(i + "-" + Math.random().toString(36).slice(2));
const uid=String(seq).indexOf("rune")===0?String(seq):"rune" + seq;
made.push({card:Object.assign({},template,{uid}),kind:"aura",spent:false,uid});
}
sd.board=[...(sd.board||[]),...made];
sides[side]=sd;
return Object.assign({},game,{sides});
}






function popRunechants(game,side,limit,dmgEach){
const sd=game.sides[side];
const board=(sd&&sd.board)||[];
const cap=limit==null?board.filter(isRunechantEntry).length:Math.max(0,limit);
if(!cap)return{game,popped:0,damage:0,cards:[]};
const sides=game.sides.slice();
const s2=Object.assign({},sd);
const popped=[];
s2.board=board.filter(b=>{
if(popped.length < cap&&isRunechantEntry(b)){popped.push(b.card);return false;}
return true;
});


sides[side]=s2;
return{game:Object.assign({},game,{sides}),
popped:popped.length,
damage:popped.length *(dmgEach==null?1:dmgEach),
cards:popped};
}













const PIP_WORD={p:"power",d:"defense",h:"life",i:"intellect",
r:"resource",c:"chi",t:"tap",u:"untap"};
const PIP_COUNT={r:"resources",c:"chi"};
function pipParts(line){
const s=String(line==null?"":line),out=[];
const re= /(\d+)?((\{([a-z])\})\3*)/g;
let at=0,m;
const text=t=>{if(!t)return;const last=out[out.length - 1];
if(last&&last[1]===null)last[0]+=t;else out.push([t,null]);};
while((m=re.exec(s))){
const k=m[4],word=PIP_WORD[k];
if(!word){continue;}
text(s.slice(at,m.index));
const run=m[2].length / 3,num=m[1];
if(PIP_COUNT[k]){
const n=num?Number(num)* run:run;
out.push([n + " " +(n===1?word:PIP_COUNT[k]),k]);
}else{
if(num)text(num + " ");
out.push([Array(run).fill(word).join(" "),k]);
}
at=m.index + m[0].length;
}
text(s.slice(at));
return out;
}
const pipWords=line=> pipParts(line).map(x=> x[0]).join("");







const KNOWN_MARKS=["_kb","_kt","_kh"];

const unknown=c=>(c&&(c._kb||c._kt||c._kh))?(({_kb,_kt,_kh,...rest})=> rest)(c):c;

const unmark=(c,k)=>(c&&c[k])?(({[k]:_drop,...rest})=> rest)(c):c;

const markKnown=(c,k)=> c?{...unknown(c),[k]:true}:c;


const markTop=deck=>(deck||[]).map((c,j)=> j===0?markKnown(c,"_kt"):c);














































const RESET_ZONES=["deck","hand","pitch","grave","banish","soul"];
function resetUids(game){
const out=new Set();
for(const sd of((game&&game.sides)||[])){
if(!sd)continue;
for(const z of RESET_ZONES)
for(const c of(Array.isArray(sd[z])?sd[z]:[]))
if(c&&c.uid !=null)out.add(String(c.uid));
}
return out;
}
function resetLeavers(game){
if(!game||!Array.isArray(game.sides))return game;
let gone=null,sides=null;
game.sides.forEach((sd,si)=>{
const bag=sd&&sd.counters;
if(!bag)return;
const keys=Object.keys(bag);
if(!keys.length)return;
gone=gone||resetUids(game);
const stale=keys.filter(k=> gone.has(String(k)));
if(!stale.length)return;
const nb=Object.assign({},bag);
for(const k of stale)delete nb[k];
sides=sides||game.sides.slice();
sides[si]=Object.assign({},sd,{counters:nb});
});
return sides?Object.assign({},game,{sides}):game;
}

return{parseDeck,gearDef,gearDeclareWhy,gearBlockApply,slotOf,HANDS,handsUsed,handsFree,equipWhy,
isSecondPerson,thirdPerson,svName,sv,spName,sp,typeAbbr,pipParts,pipWords,
ARMOR_SLOTS,exposedZones,hasExposedZone,
isAlly,allyBaseLife,allyLife,isAttackable,
attackTargets,targetCanBeDefended,damageAlly,resetAllyLife,
isRunechantEntry,addRunechants,popRunechants,RESET_ZONES,resetUids,resetLeavers,unknown,unmark,markKnown,markTop,KNOWN_MARKS};
});
