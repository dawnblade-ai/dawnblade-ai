



























































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnTypes=factory();
})(typeof self!=="undefined"?self:this,function(){




















const CARD_TYPES=[
"Attack Reaction","Defense Reaction",
"Action","Instant","Equipment","Weapon","Block",
"Demi-Hero","Hero","Token","Resource","Macro"
];



































const PERMANENT_SUBTYPES=["Aura","Item","Ally","Landmark","Figment"];
const SUBTYPES=["Attack","Arrow","Trap"].concat(PERMANENT_SUBTYPES);



const SLOT_WORDS={
"head":"head","chest":"chest","arms":"arms","legs":"legs",
"off-hand":"off","offhand":"off","quiver":"qvr"
};

const clean=s=> String(s==null?"":s).replace(/\s+/g," ").trim();







const frontFace=line=> clean(line).split("//")[0];
























const TYPE_MEMO=typeof WeakMap==="function"?new WeakMap():null;
function cardType(c){
if(TYPE_MEMO&&c&&typeof c==="object"){
const m=TYPE_MEMO.get(c);
if(m&&m.tt===c.tt&&m.ty===c.ty&&m.tyN===(Array.isArray(c.ty)?c.ty.length:-1))return m.res;
const res=cardTypeRaw(c);
TYPE_MEMO.set(c,{tt:c.tt,ty:c.ty,tyN:Array.isArray(c.ty)?c.ty.length:-1,res});
return res;
}
return cardTypeRaw(c);
}
function cardTypeRaw(c){
const obj=typeof c==="object"&&c?c:null;
const raw=typeof c==="string"?c:(obj&&obj.tt)||"";
const line=frontFace(raw);
const dash=line.split(/\s+[-—]\s+/);
const left=dash[0]||"";
const right=dash.slice(1).join(" ");












const dfc=raw.indexOf("//")>=0;
const arr=(!dfc&&obj&&Array.isArray(obj.ty)&&obj.ty.length)?obj.ty.map(String):null;

const has=w=> arr.some(a=> a.toLowerCase()===w.toLowerCase());
const hasS=w=> new RegExp("\\b" + w.replace(/[-\s]/g,"[-\\s]")+ "\\b","i");




const types=[],subtypes=[];
let scan=left;
for(const t of CARD_TYPES){
if(arr?has(t):hasS(t).test(scan)){types.push(t);if(!arr)scan=scan.replace(hasS(t)," ");}
}
for(const s of SUBTYPES)if(arr?has(s):hasS(s).test(right))subtypes.push(s);






let slot=null;
if(arr){
for(const k of Object.keys(SLOT_WORDS))if(has(k)){slot=SLOT_WORDS[k];break;}
}else{
const key=clean(right).toLowerCase().replace(/\s*\(.*$/,"");
if(SLOT_WORDS[key])slot=SLOT_WORDS[key];
}

const hm=arr?(arr.find(a=> /^\dH$/i.test(a))||"").match(/(\d)/)
:right.match(/\((\d)H\)/i);
let hands=hm?+hm[1]:0;
if(types.indexOf("Weapon")>=0&&!hm)hands=1;
if(slot==="off")hands=1;
if(slot==="qvr")hands=0;
if(types.indexOf("Weapon")>=0&&!slot)slot=hands===2?"2h":"1h";












const known=new Set(CARD_TYPES.concat(SUBTYPES,Object.keys(SLOT_WORDS)).map(x=> x.toLowerCase()));
const isMeta=w=> known.has(String(w).toLowerCase())|| /^\dH$/i.test(w);








const shapeWord=types.indexOf("Weapon")>=0
?(clean(right.replace(/\(.*$/,""))||null)
:null;
const isShape=w=> shapeWord !=null&&String(w).toLowerCase()===shapeWord.toLowerCase();

const classGroups=clean(left).split("/").map(x=> clean(x)).filter(Boolean)
.map(x=> x.split(" ").filter(w=> w&&!isMeta(w)&&!isShape(w)));
const classes=arr
?arr.filter(a=> !isMeta(a)&&!isShape(a))
:[...new Set([].concat(...classGroups))];

return{line,classes,classGroups,types,subtypes,slot,shape:shapeWord,hands};
}




const T=x=>(x&&x.types)?x:cardType(x);
const hasType=(c,t)=> T(c).types.indexOf(t)>=0;
const hasSubtype=(c,s)=> T(c).subtypes.indexOf(s)>=0;

const isAction=c=> hasType(c,"Action");
const isInstant=c=> hasType(c,"Instant");
const isAR=c=> hasType(c,"Attack Reaction");
const isDR=c=> hasType(c,"Defense Reaction");
const isEquipment=c=> hasType(c,"Equipment");
const isWeaponType=c=> hasType(c,"Weapon");
const isBlock=c=> hasType(c,"Block");
const isAttack=c=> hasSubtype(c,"Attack");
const isPermanent=c=> T(c).subtypes.some(s=> PERMANENT_SUBTYPES.indexOf(s)>=0);
const isAllyCard=c=> hasSubtype(c,"Ally");
const isAura=c=> hasSubtype(c,"Aura");
const isItem=c=> hasSubtype(c,"Item");



























const NO_PLAY=["Equipment","Weapon","Block","Hero","Token"];
const isPlayable=c=>{
const t=T(c);
if(!t.types.length)return false;
if(t.types.every(x=> NO_PLAY.indexOf(x)>=0))return false;













return playWindows(t).length > 0;
};




function noPlayReason(c){
const t=T(c);
if(isPlayable(t))return null;
if(t.types.includes("Weapon"))return "a weapon is equipped and activated, not played";
if(t.types.includes("Equipment"))return "equipment is worn, not played";
if(t.types.includes("Block"))return "a block card can only be pitched or declared as a defender";
if(!t.types.length)return "no printed card type";

if(!playWindows(t).length)return "a " + t.types[0].toLowerCase()+ " card can only be pitched";
return t.types[0]+ " cards are not played from hand";
}





function playWindows(c){
const t=T(c);
const w=[];
if(t.types.includes("Action"))w.push("action");
if(t.types.includes("Instant"))w.push("instant");
if(t.types.includes("Attack Reaction"))w.push("attack-reaction");
if(t.types.includes("Defense Reaction"))w.push("defense-reaction");
return w;
}





function typeCostsAP(c,window){
const t=T(c);
if(window&&window !=="action")return false;
if(t.types.includes("Action"))return true;

return false;
}
























function destination(c){
const t=T(c);
if(isAttack(t))return "chain";
if(isPermanent(t))return "arena";
return "grave";
}



function permanentKind(c){
const t=T(c);
if(isAllyCard(t))return "ally";
if(isAura(t))return "aura";
if(isItem(t))return "item";
if(hasSubtype(t,"Figment"))return "figment";
return "permanent";
}

return{CARD_TYPES,SUBTYPES,PERMANENT_SUBTYPES,SLOT_WORDS,NO_PLAY,
cardType,frontFace,hasType,hasSubtype,
isAction,isInstant,isAR,isDR,isEquipment,isWeaponType,isBlock,
isAttack,isPermanent,isAllyCard,isAura,isItem,
isPlayable,noPlayReason,playWindows,typeCostsAP,destination,permanentKind};
});
