









(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./parser.js"));
else root.DawnCards=factory(root.DawnParser||{norm:s=>root.DawnParser.norm(s)});
})(typeof self!=="undefined"?self:this,function(P){

const{norm}=P;
let CDN="";
const setCDN=url=>{CDN=url||"";};

const cdnImg=code=>code?(CDN+code+".webp"):null;
const toNum=v=>{const n=parseInt(v,10);return isNaN(n)?null:n;};






















const SA_SETS=["SKA","SIY","SVI","SDA","SBR","SAZ","SDO","SFA","SEN","SAR","SBZ","SBL","SBA","SGB","SLY","SBW","SAT"];
function pickPrinting(card,code,prefer){





if(code)return(card&&card.pr[code])||cdnImg(code);
if(!card)return null;
if(prefer&&card.prs&&card.prs[prefer])return card.prs[prefer];
if(card.prs){
for(const s of SA_SETS)if(card.prs[s])return card.prs[s];
}
return card.pr._first||null;
}
function resolveEntry(db,e,prefer){
const k=norm(e.name);
let cands=db.byName[k];
if(!cands&&e.name.includes("//"))cands=db.byName[norm(e.name.split("//")[0])];
let card=null;
if(!cands&&e.code&&db.byCode&&db.byCode[e.code])cands=[db.byCode[e.code]];
if(cands){
if(e.p>0)card=cands.find(c=>c.p===e.p)||null;
if(!card&&e.code)card=cands.find(c=>c.pr[e.code])||null;
if(!card)card=cands.slice().sort((a,b)=>(a.p??9)-(b.p??9))[0];
}




const img=pickPrinting(card,e.code,prefer)||cdnImg(e.code)||null;
const dbImg=card?(pickPrinting(card,null,prefer)||card.pr._first||null):null;
return{
name:e.name,q:e.q||1,code:e.code,












dbName:card?card.n:null,






hz:card?!!card.hz:false,


...(card&&card.cx?{cx:card.cx}:{}),
pitch:card&&card.p!=null?card.p:(e.p||0),
cost:card?card.c:null,power:card?card.pw:null,def:card?card.d:null,






life:card&&card.hp!=null?card.hp:null,
tt:card?card.tt:"",






ty:card?(card.ty||[]).slice():[],
kw:card?card.kw:[],gkw:card?(card.gkw||[]):[],tx:card?card.tx:"",
img,dbImg,resolved:!!card
};
}
function resolveHero(db,e){
if(!db||db.status!=="ready")return null;
const k=norm(e.name);
let c=(db.byName[k]||[])[0]||null;
if(!c&&e.code&&db.byCode)c=db.byCode[e.code]||null;
if(!c){
let best=null;
Object.keys(db.byName).forEach(nm=>{
if(!nm.includes(k))return;
db.byName[nm].forEach(x=>{
if(!/hero/i.test(x.tt||""))return;
if(best==null||(x.hp!=null?x.hp:99)<(best.hp!=null?best.hp:99))best=x;
});
});
c=best;
}
return c;
}





function plainText(c){
return(c&&c.functional_text_plain)||String((c&&c.functional_text)||"").split("**").join("").replace(/\n\n+/g,"\n");
}
function mapDbCard(c){
const prints={},bySet={};
(c.printings||[]).forEach(pr=>{
const id=pr.id||pr.identifier||pr.set_printing_unique_id||null;
const url=pr.image_url||pr.image||null;
if(url){
if(id)prints[id]=url;



if(pr.set_id&&!bySet[pr.set_id])bySet[pr.set_id]=url;
if(!prints._first)prints._first=url;
}
});
























return{






















n:c.name,p:toNum(c.pitch),c:toNum(c.cost),pw:toNum(c.power),
d:toNum(c.defense),hp:toNum(c.health),int:toNum(c.intelligence),
tt:c.type_text||((c.types||[]).join(" ")),




























hz:!!c.played_horizontally,








cx:(String(c.cost||"").match(/x/gi)||[]).length||undefined,
ty:(c.types||[]).slice(),
kw:(c.card_keywords||[]),gkw:(c.granted_keywords||[]),


tx:plainText(c),pr:prints,prs:bySet
};
}
function buildMaps(cards){
const byNP={},byName={},byCode={};
cards.forEach(c=>{
const k=norm(c.n);




byNP[k+"|"+(c.p==null?0:c.p)]=c;
(byName[k]=byName[k]||[]).push(c);
Object.keys(c.pr||{}).forEach(id=>{if(id!=="_first"&&!(byCode[id]&& /_BACK\.[a-z0-9]+$/i.test(String(c.pr[id]))))byCode[id]=c;});
});
return{status:"ready",byNP,byName,byCode,count:cards.length};
}


let _pool=null,_poolDb=null;
const poolDb=pool=>{
if(!Array.isArray(pool))throw new Error("the card pool did not load");
if(pool!==_pool){_poolDb=buildMaps(pool.filter(c=>c&&c.name).map(mapDbCard));_pool=pool;}
return _poolDb;
};















const DECKBUILD_KW= /^(legendary|unlimited|.* specialization|specialization)$/i;
const deckKeywords=entries=>{
const m=new Map();
(entries||[]).forEach(c=>{
if(!c)return;
const q=+c.q||1,seen=new Set();
(c.kw||[]).forEach(k=>{
const name=String(k||"").trim().replace(/\s+(\d+|X)$/i,"");
const key=name.toLowerCase();
if(!key||seen.has(key)||DECKBUILD_KW.test(name))return;
seen.add(key);
const row=m.get(key)||{k:name,n:0};
row.n+=q;m.set(key,row);
});
});
return[...m.values()].sort((a,b)=>(b.n-a.n)||(a.k.toLowerCase()<b.k.toLowerCase()?-1:1));
};








const _toks=new WeakMap();
const tokensIn=db=>{
if(!_toks.has(db)){
const ns=new Set();Object.keys(db.byName).forEach(k=>db.byName[k].forEach(r=>{if((r.ty||[]).includes("Token"))ns.add(r.n);}));
_toks.set(db,[...ns].map(n=>{const e=n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");return{n,any:new RegExp("\\b"+e+"s?\\b(?!(?:\\*\\*)?\\s+-\\s)"),tok:new RegExp("\\b"+e+" tokens?\\b")};}));
}
return _toks.get(db);
};
const deckTokens=(cards,db)=>{
if(!db||db.status!=="ready")return[];
const own=new Set((cards||[]).map(c=>c&&c.name)),out=[],texts=(cards||[]).map(c=>String(c&&c.tx||""));
for(let i=0;i<texts.length;i++)tokensIn(db).map(t=>({t,at:texts[i].search(own.has(t.n)?t.tok:t.any)})).filter(x=>x.at>=0&&!out.includes(x.t.n)).sort((a,b)=>a.at-b.at)
.forEach(({t})=>{out.push(t.n);texts.push(...(db.byName[norm(t.n)]||[]).filter(r=>(r.ty||[]).includes("Token")).map(r=>String(r.tx||"")));});
return out;
};









const crKeyword=(name,rows)=>{
const key=String(name||"").trim().toLowerCase();
if(!key)return null;
let best=null,bl=0;
(rows||[]).forEach(r=>{
String(r&&r.n||"").split("/").map(x=>x.replace(/\[[^\]]*\]|\([^)]*\)/g,"").trim().toLowerCase())
.filter(Boolean).forEach(n=>{
const exact=n===key,tail=!exact&&key.endsWith(" "+n);
const score=exact?1e6:tail?n.length:0;
if(score>bl){best=r;bl=score;}
});
});
return best;
};











const sameV=(a,b)=>{
if(a===b)return true;
if(a==null||b==null||typeof a!=="object"||typeof b!=="object")return a!==a&&b!==b;
if(Array.isArray(a)!==Array.isArray(b))return false;
const ka=Object.keys(a),kb=Object.keys(b);
return ka.length===kb.length&&ka.every(k=>Object.prototype.hasOwnProperty.call(b,k)&&sameV(a[k],b[k]));
};
const bareOf=(db,name,pitch)=>resolveEntry(db,{name:String(name),p:pitch||0,code:null,q:1});
function slimCard(c,db){
if(!c||c.uid==null||c.name==null)return c;
const base=bareOf(db,c.name,c.pitch),out={uid:c.uid,name:c.name,pitch:c.pitch};
let x=null,d=null;
for(const k of Object.keys(c))if(k!=="uid"&&k!=="name"&&k!=="pitch"&&!sameV(c[k],base[k]))(x=x||{})[k]=c[k];
for(const k of Object.keys(base))if(!(k in c))(d=d||[]).push(k);
if(!("pitch" in c))(d=d||[]).push("pitch");
if(x)out.x=x;
if(d)out.d=d;
return out;
}
function fatCard(s,db){
if(!s||s.uid==null||s.name==null)return s;
const out={...bareOf(db,s.name,s.pitch),...(s.x||{}),uid:s.uid,name:s.name,pitch:s.pitch};
for(const k of(s.d||[]))delete out[k];
return out;
}

return{setCDN,cdnImg,toNum,resolveEntry,resolveHero,mapDbCard,plainText,buildMaps,poolDb,
SA_SETS,pickPrinting,deckKeywords,deckTokens,crKeyword,slimCard,fatCard};
});
