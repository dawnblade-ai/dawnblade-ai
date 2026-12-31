



















































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnWire=factory();
})(typeof self!=="undefined"?self:this,function(){




































































































































































































































































































































const WIRE_V=68;
const PROTO="dawnblade/1";












const CARD_ZONES=["deck","hand","pitch","grave","banish","soul","gear"];
const SLOT_ZONES=["arsenal"];
const ENTRY_ZONES=["board"];





const VIEW_ZONES=["unseen","unseenGear"];



const NON_CARD_SIDE_FIELDS=[
"id","name","hero","heroKey","hp","maxHp","int","baseInt","intWas",
"res","ap","wasted","counters","weaponUsed","heroTapped","buffNext","buffQ","atkBuff","defMod","gaNext","gaNextQ","costOff","instantNextQ","defCapNext","defActionBuff","wardNext","hitNext","ctrEnd",
"runeHitNext","amp","ward","awd","wardTurn","awdTurn","arcShield",
"lifeLock","namedBuff","dracNext","dracChain","dracCard","marked","hist",
"blockH","blockG","blockRx","blockedHand","chainBlocked","intimidated","paySel",
"nextTurn","askPitch","shuf"
];






const isInstanceKey=k=> k==="uid"||k.charCodeAt(0)===95;


const VOLATILE_GAME=["log","feed","feedTo","inspect","boostOn","_unmapped"];
const VOLATILE_CARD=["img","dbImg","prs"];
const VOLATILE=new Set([...VOLATILE_GAME,...VOLATILE_CARD]);










function emitCanon(v,emit,skip){
if(v===undefined)return emit("u");
if(v===null)return emit("z");
const t=typeof v;
if(t==="number"){
if(v !==v)return emit("#N");
if(v===Infinity)return emit("#+");
if(v===-Infinity)return emit("#-");

return emit("#" +(v===0?0:v));
}
if(t==="boolean")return emit(v?"T":"F");
if(t==="string")return emit("s" + v.length + ":" + v);



if(t==="function"||t==="symbol")throw new Error("wire: non-serializable " + t + " in game state");
if(Array.isArray(v)){
emit("[");
for(let i=0;i < v.length;i++){if(i)emit(",");emitCanon(v[i],emit,skip);}
return emit("]");
}
const keys=Object.keys(v).filter(k=> !skip.has(k)&&v[k]!==undefined).sort();
emit("{");
for(let i=0;i < keys.length;i++){
if(i)emit(";");
emit("s" + keys[i].length + ":" + keys[i]);
emit("=");
emitCanon(v[keys[i]],emit,skip);
}
return emit("}");
}




function canon(v,skip){
const out=[];
emitCanon(v,s=> out.push(s),skip||VOLATILE);
return out.join("");
}












function hash(value,skip){
let a=0x811c9dc5,b=0x01000193;
const feed=s=>{
for(let i=0;i < s.length;i++){
const c=s.charCodeAt(i);
a=Math.imul(a ^ c,0x01000193);
b=Math.imul(b ^ c,0x85ebca6b);
b=(b ^(b >>> 13))>>> 0;
}
};
emitCanon(value,feed,skip||VOLATILE);
const hx=n=>((n >>> 0).toString(16).padStart(8,"0"));
return hx(a)+ hx(b);
}











function diffPaths(a,b,limit,skip){
const cap=limit==null?24:limit;
const sk=skip||VOLATILE;
const out=[];
(function walk(x,y,path){
if(out.length >=cap)return;
const cx=canon(x,sk),cy=canon(y,sk);
if(cx===cy)return;
const bothObj=x&&y&&typeof x==="object"&&typeof y==="object"&&
Array.isArray(x)===Array.isArray(y);
if(!bothObj){out.push(path||"/");return;}
if(Array.isArray(x)){
const n=Math.max(x.length,y.length);


if(x.length !==y.length){out.push(path + "/#length " + x.length + " vs " + y.length);}
for(let i=0;i < n&&out.length < cap;i++)walk(x[i],y[i],path + "/" + i);
return;
}
const keys=[...new Set([...Object.keys(x),...Object.keys(y)])].filter(k=> !sk.has(k)).sort();
for(const k of keys){if(out.length >=cap)return;walk(x[k],y[k],path + "/" + k);}
})(a,b,"");
return out;
}






const cardKey=c=> String((c&&c.name)||"")+ "|" +((c&&c.pitch)||0);




function catalogHash(catalog){
if(!catalog)return null;
const keys=Object.keys(catalog).sort();
return hash(keys.map(k=>[k,stripInstance(catalog[k])]));
}

function stripInstance(card){
const out={};
for(const k of Object.keys(card))if(!isInstanceKey(k))out[k]=card[k];
return out;
}





function overrides(card,base){
const set={},del=[];
let any=false;
for(const k of Object.keys(card)){
if(!(k in base)||canon(card[k],VOLATILE)!==canon(base[k],VOLATILE)){set[k]=card[k];any=true;}
}
for(const k of Object.keys(base))if(!(k in card)){del.push(k);any=true;}
return any?{set,del}:null;
}















function encode(game,opts){
opts=opts||{};
const catalog=opts.catalog||null;
const dict=[],index=new Map();

const encCard=card=>{
if(!card)return card;
const k=cardKey(card);
let slot=index.get(k);
if(!slot){




const fromCat=catalog&&catalog[k];
const base=fromCat?stripInstance(fromCat):stripInstance(card);
slot={i:dict.length,base};
dict.push(fromCat?{k}:{k,d:base});
index.set(k,slot);
}
const ov=overrides(card,slot.base);
if(!ov)return[slot.i];
return ov.del.length?[slot.i,ov.set,ov.del]:[slot.i,ov.set];
};

const out={...game,sides:(game.sides||[]).map(sd=> mapZones(sd,encCard))};
if(opts.log===false){delete out.log;delete out.feed;delete out.feedTo;}

return{
v:WIRE_V,proto:PROTO,


h:hash(game),
cat:catalog?catalogHash(catalog):null,
dict,game:out
};
}










function decode(w,opts){
opts=opts||{};
if(!w||typeof w !=="object")throw new Error("WIRE-EMPTY: nothing to decode");
if(w.v !==WIRE_V)throw new Error("WIRE-VERSION: payload v" + w.v + ", this build speaks v" + WIRE_V);
const catalog=opts.catalog||null;
if(w.cat !=null&&catalogHash(catalog)!==w.cat)
throw new Error("WIRE-CATALOG: peers hold different card data — check DATA_VER on both clients");

const shape=ok=>{if(!ok)throw new Error("WIRE-SHAPE: this payload is damaged");};
const listOr=x=> x==null||Array.isArray(x),thing=x=> !!x&&typeof x==="object"&&!Array.isArray(x);
shape(listOr(w.dict)&&thing(w.game)&&listOr(w.game.sides));
const bases=(w.dict||[]).map(e=>{
shape(thing(e));
const base=(catalog&&catalog[e.k])?stripInstance(catalog[e.k]):e.d;
if(!base)throw new Error("WIRE-NO-DEF: no definition for " + e.k + " and no catalog to rehydrate it");
return base;
});

const decCard=enc=>{
if(!enc)return enc;
if(!Array.isArray(enc))return enc;
shape(thing(bases[enc[0]])&&listOr(enc[2]));
const card={...bases[enc[0]],...(enc[1]||{})};
if(enc[2])for(const k of enc[2])delete card[k];
return card;
};

const game={...w.game,sides:(w.game.sides||[]).map(sd=> mapZones(sd,decCard))};




if(w.h !=null&&hash(game)!==w.h)
throw new Error("WIRE-HASH: rebuilt state does not match the sender's fingerprint");
return game;
}



function mapZones(side,fn){
if(!side)return side;
const out={...side};
for(const z of CARD_ZONES)if(Array.isArray(side[z]))out[z]=side[z].map(fn);
for(const z of VIEW_ZONES)if(Array.isArray(side[z]))out[z]=side[z].map(fn);
for(const z of SLOT_ZONES)if(side[z])out[z]=fn(side[z]);
for(const z of ENTRY_ZONES)if(Array.isArray(side[z]))
out[z]=side[z].map(e=>(e&&e.card)?{...e,card:fn(e.card)}:e);
return out;
}




function makeCatalog(cards){
const out={};
for(const c of cards||[]){const k=cardKey(c);if(!(k in out))out[k]=stripInstance(c);}
return out;
}



const sizeOf=w=> JSON.stringify(w).length;

return{
WIRE_V,PROTO,
CARD_ZONES,SLOT_ZONES,ENTRY_ZONES,VIEW_ZONES,NON_CARD_SIDE_FIELDS,
VOLATILE_GAME,VOLATILE_CARD,VOLATILE,
canon,hash,diffPaths,
cardKey,catalogHash,makeCatalog,stripInstance,overrides,
encode,decode,mapZones,sizeOf
};
});
