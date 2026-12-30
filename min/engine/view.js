



















































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./rng.js"));
else root.DawnView=factory(root.DawnRNG);
})(typeof self!=="undefined"?self:this,function(RNG){













const SWITCHES={SOUL_PUBLIC:true,OWNER_SEES_INTIMIDATED:true,PITCH_ORDER_PUBLIC:false};

















const CARRIERS={
pending:"public",pend:"public",chainCards:"public",featured:"public",stack:"public",
_actTarget:"public",




builds:"sweep",
prompt:"addressed",
promptQ:"sweep",_discWay:"sweep",_costWay:"sweep",_tookWay:"sweep",
revealed:"revealed",
chain:"names",chainHist:"names",
"sides.name":"names","sides.hero":"names","sides.hist":"names","sides.wardNext":"names",
"sides.hitNext":"names","sides.buffQ":"names","sides.gaNextQ":"names"
};

const ZONES=["deck","hand","arsenal","pitch","grave","banish","soul","board","gear","intimidated"];

const ZONE={hand:"h",deck:"d",arsenal:"a",intimidated:"i",gear:"g",soul:"s"};
const blank=uid=>({uid,name:"(hidden)",hidden:true,
q:1,pitch:0,cost:0,power:0,def:0,ty:[],kw:[],gkw:[],tx:"",tt:""});
const ph=(owner,zone,i)=> blank("?" + owner + ZONE[zone]+ i);
const phCarrier=owner=> blank("?" + owner + "x");
const RNG_HIDDEN={seed:0,s:0,n:0,hidden:true};
const isPh=c=> !!(c&&c.hidden===true&& /^\?/.test(String(c.uid)));


const num=(c,k)=>(c&&c[k]!=null)?c[k]:0;
const canon=(a,b)=> String(a.name)< String(b.name)?-1:String(a.name)> String(b.name)?1
:num(a,"pitch")- num(b,"pitch")||(String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0);

const uidsIn=(v,out,d)=>{if(v==null||typeof v !=="object"||(d||0)> 6)return out;
if(Array.isArray(v)){v.forEach(x=> uidsIn(x,out,(d||0)+ 1));return out;}
if(v.uid !=null)out.add(String(v.uid));

if(v._flipGear !=null)out.add(String(v._flipGear));
for(const k of Object.keys(v))if(k !=="uid")uidsIn(v[k],out,(d||0)+ 1);
return out;};


function publicUids(g,seat){
const s=new Set();
for(const k of Object.keys(CARRIERS))if(CARRIERS[k]==="public")uidsIn(g[k],s);
if(g.prompt&&g.prompt.side===seat)uidsIn(g.prompt,s);
for(const sd of g.sides)for(const u of[...(sd.blockH||[]),...(sd.paySel||[])])s.add(String(u));
return s;
}

const revealFor=(g,seat)=>{
const r=g.revealed;
return r&&(r._to==null||r._to===seat)?r:null;
};

const knownTop=(deck,kb)=>{let k=0;while(k < deck.length -(kb||0)&&deck[k]&&deck[k]._kt)k++;return k;};

const knownBottom=deck=>{let k=0;for(let i=deck.length - 1;i >=0&&deck[i]&&deck[i]._kb;i--)k++;return k;};















function slots(g,seat){
const pub=publicUids(g,seat);
return g.sides.map((sd,owner)=>{
const deck=sd.deck||[],kb=knownBottom(deck);




const top=knownTop(deck,kb);
const out={deck:[],kb,top,hand:[],arsenal:[],intimidated:[],gear:[],soul:[]};





const lk=revealFor(g,seat);
const looked=!!(lk&&lk._to===seat&&lk._from===owner&&owner !==seat
&&deck[0]&&String(deck[0].uid)===String(lk.uid));
for(let i=top;i < deck.length - kb;i++)if(!(deck[i]&&pub.has(String(deck[i].uid)))&&!(looked&&i===0))out.deck.push(i);
const foe=owner !==seat;
if(foe){


(sd.hand||[]).forEach((c,i)=>{if(c&&!c._kh&&!pub.has(String(c.uid)))out.hand.push(i);});
if(sd.arsenal&&!sd.arsenal._faceUp&&!pub.has(String(sd.arsenal.uid)))out.arsenal.push(0);
(sd.gear||[]).forEach((c,i)=>{if(c&&c._faceDown&&!pub.has(String(c.uid)))out.gear.push(i);});
if(!SWITCHES.SOUL_PUBLIC)(sd.soul||[]).forEach((c,i)=>{if(c&&!pub.has(String(c.uid)))out.soul.push(i);});
}
if(foe||!SWITCHES.OWNER_SEES_INTIMIDATED)(sd.intimidated||[]).forEach((c,i)=>{if(c&&!pub.has(String(c.uid)))out.intimidated.push(i);});
return out;
});
}
const zoneArr=(sd,z)=> z==="arsenal"?[sd.arsenal]:(sd[z]||[]);



function hiddenFrom(g,seat,sl){
const out=new Map();
(sl||slots(g,seat)).forEach((h,owner)=>{
const sd=g.sides[owner];
for(const z of["hand","deck","arsenal","intimidated","gear","soul"]){
if(z==="deck"&&owner===seat)continue;
const arr=zoneArr(sd,z);
for(const i of h[z])if(arr[i]&&arr[i].uid !=null)out.set(String(arr[i].uid),{owner,zone:z,i,card:arr[i]});
}
});
return out;
}



function sweep(v,hid,d){
if(v==null||typeof v !=="object"||(d||0)> 8)return v;
if(Array.isArray(v)){let ch=false;const o=v.map(x=>{const y=sweep(x,hid,(d||0)+ 1);if(y !==x)ch=true;return y;});return ch?o:v;}
if(v.uid !=null&&hid.has(String(v.uid)))return phCarrier(hid.get(String(v.uid)).owner);
let o=null;
for(const k of Object.keys(v)){const y=sweep(v[k],hid,(d||0)+ 1);if(y !==v[k]){o=o||{...v};o[k]=y;}}
return o||v;
}








const KEYED=["weaponUsed","counters"];

const KEYED_MAPS=["sides.weaponUsed","sides.counters","sides.hist.wpnHits"];
const KEY_PREFIX= /^(?:ct|ally|aura|gp)/;
function redactKeyed(m,hid){
if(!m||typeof m !=="object"||!hid.size)return m;
let out=null;
for(const k of Object.keys(m))if(hid.has(k)||hid.has(k.replace(KEY_PREFIX,""))){out=out||{...m};delete out[k];}
return out||m;
}

function view(g,seat){
if(!g||!g.sides)return g;
if(g.viewSeat===seat)return g;
return mask(g,seat,false);
}








function reView(L,seat){
if(!L||!L.sides)return L;
if(L.viewSeat==null)return view(L,seat);
return mask(L,seat,true);
}




function leanCopy(g,seat){
const v=view(g,seat),sides=v.sides.slice();
sides[seat]=g.sides[seat];
return{...v,sides,rng:g.rng,lean:true};
}

function mask(g,seat,lean){
const sl=slots(g,seat),hid=hiddenFrom(g,seat,sl);
const sides=g.sides.map((sd,owner)=>{
if(lean&&owner===seat)return sd;
const h=sl[owner],o={...sd},deck=sd.deck||[],foe=owner !==seat;
if(foe&&sd.shuf)o.shuf=RNG_HIDDEN;
for(const f of KEYED){const m=redactKeyed(sd[f],hid);if(m !==sd[f])o[f]=m;}
if(sd.hist&&sd.hist.wpnHits){const m=redactKeyed(sd.hist.wpnHits,hid);if(m !==sd.hist.wpnHits)o.hist={...sd.hist,wpnHits:m};}
const unseen=lean?(sd.unseen||[]).slice():[],unseenGear=lean?(sd.unseenGear||[]).slice():[];
const a=h.top,b=deck.length - h.kb;
const mid=deck.slice(a,b);
let block=deck.slice(b);
if(foe&&!SWITCHES.PITCH_ORDER_PUBLIC)block=block.slice().sort(canon);


if(foe&&!SWITCHES.PITCH_ORDER_PUBLIC&&(sd.pitch||[]).length > 1)o.pitch=sd.pitch.slice().sort(canon);
const dh=new Set(h.deck);
o.deck=deck.slice(0,a).concat(foe?mid.map((c,j)=> dh.has(a + j)?ph(owner,"deck",a + j):c):mid.slice().sort(canon),block);
o._unordered=[a,b];
if(foe)unseen.push(...mid.filter((c,j)=> dh.has(a + j)&&!isPh(c)));
const hide=(z,hidIdx)=>{
if(!hidIdx.length)return;
const set=new Set(hidIdx);
o[z]=(sd[z]||[]).map((c,i)=>{if(!set.has(i))return c;if(!isPh(c))(z==="gear"?unseenGear:unseen).push(c);return z==="gear"?{...ph(owner,z,i),_faceDown:true}:ph(owner,z,i);});
};
hide("hand",h.hand);hide("intimidated",h.intimidated);hide("gear",h.gear);hide("soul",h.soul);
if(h.arsenal.length){


const fz=sd.arsenal._frozenBy,bare={...sd.arsenal};delete bare._frozenBy;
if(!isPh(sd.arsenal))unseen.push(fz !=null?bare:sd.arsenal);
o.arsenal=fz !=null?{...ph(owner,"arsenal",0),_frozenBy:fz}:ph(owner,"arsenal",0);
}
o.unseen=unseen.sort(canon);
o.unseenGear=unseenGear.sort(canon);
return o;
});
const out={...g,sides,rng:lean?g.rng:RNG_HIDDEN,viewSeat:seat};
for(const k of Object.keys(CARRIERS)){
if(k.indexOf(".")>=0||g[k]==null)continue;
const rule=CARRIERS[k];
if(rule==="names")continue;
if(rule==="revealed"){out.revealed=sweep(revealFor(g,seat),hid);continue;}
out[k]=sweep(g[k],hid);
}





if(out.pending&&out.pending.veiled&&out.pending.seat !==seat&&out.pending.uids !=null)out.pending={...out.pending,uids:null};
if(out.pending&&out.pending.seat !==seat){
let pd=null;



for(const f of["uids"]){
const l=out.pending[f];
if(!Array.isArray(l)||!l.some(u=> u !=null&&typeof u !=="object"&&hid.has(String(u))))continue;
pd=pd||{...out.pending};
pd[f]=l.map(u=>{const r=u !=null&&typeof u !=="object"?hid.get(String(u)):null;return r?phCarrier(r.owner).uid:u;});
}
if(pd)out.pending=pd;
}

if(out.prompt&&out.prompt.veiled&&out.prompt.side !==seat)out.prompt=veilPrompt(out.prompt);





if(out.pending&&out.pending.kind==="xval"&&out.pending.max !=null&&out.pending.seat !==seat
&&((sides[out.pending.seat]||{}).hand||[]).some(isPh))out.pending={...out.pending,max:null};
if(out.prompt&&out.prompt.avail !=null&&out.prompt.side !==seat
&&((sides[out.prompt.side]||{}).hand||[]).some(isPh))out.prompt={...out.prompt,avail:null};
return out;
}





const veilPrompt=p=>({...p,cards:null,sel:[],down:[],min:null,max:null,optional:null,veiled:true});


const hiddenUids=(g,seat)=> hiddenFrom(g,seat);



function reveal(v,r){
const sides=v.sides.slice(),sd={...sides[r.owner]};
if(r.zone==="arsenal")sd.arsenal=sd.arsenal&&sd.arsenal._frozenBy !=null?{...r.card,_frozenBy:sd.arsenal._frozenBy}:r.card;
else{const arr=(sd[r.zone]||[]).slice();arr[r.i]=r.card;sd[r.zone]=arr;}
for(const k of["unseen","unseenGear"])if(sd[k]){const j=sd[k].findIndex(c=> c&&String(c.uid)===String(r.card.uid));
if(j >=0)sd[k]=sd[k].slice(0,j).concat(sd[k].slice(j + 1));}
sides[r.owner]=sd;
return{...v,sides};
}










function liveUids(g){
const out=new Set(),walk=(v,d)=>{
if(v==null||typeof v !=="object"||d > 8)return;
if(Array.isArray(v)){for(const x of v)walk(x,d + 1);return;}
if(v.uid !=null&&!isPh(v))out.add(String(v.uid));
for(const k of Object.keys(v))if(k !=="log"&&k !=="feed")walk(v[k],d + 1);
};
walk(g,0);
return out;
}


function revealsOf(before,after,owner){
const out=[],seen=new Set();
let live=null;
for(const v of owner==null?[0,1]:[1 - owner]){
const was=hiddenFrom(before,v),now=hiddenFrom(after,v);
for(const[u,r]of was){
if(r.owner===v||(owner !=null&&r.owner !==owner)||isPh(r.card)||now.has(u)||seen.has(u))continue;
live=live||liveUids(after);
if(!live.has(u))continue;
seen.add(u);out.push({owner:r.owner,zone:r.zone,i:r.i,card:r.card});
}






if(SWITCHES.PITCH_ORDER_PUBLIC)continue;
for(const o of[0,1]){
if(o===v||(owner !=null&&o !==owner))continue;
const deck=(before.sides[o]||{}).deck||[],kb=knownBottom(deck);
if(kb < 2)continue;
const ad=(after.sides[o]||{}).deck||[],akb=knownBottom(ad);
const stays=new Set(ad.slice(ad.length - akb).map(c=> c&&String(c.uid)));



let named=null;
for(let i=deck.length - kb;i < deck.length;i++){
const c=deck[i],u=c&&String(c.uid);
if(!c||isPh(c)||seen.has(u)||now.has(u))continue;
if(stays.has(u)){
if(!named){const sides=after.sides.slice();sides[o]={...sides[o],deck:[]};named=liveUids({...after,sides});}
if(!named.has(u))continue;
}
live=live||liveUids(after);
if(!live.has(u))continue;
seen.add(u);out.push({owner:o,zone:"deck",i,card:c});
}
}
}
return out;
}







const LEVEL_SKIP=new Set(["log","feed","inspect","boostOn","_unmapped","img","dbImg","prs","still","viewSeat","unseen","unseenGear","_unordered"]);
function level(v,d){
d=d||0;
if(v==null||typeof v !=="object"||d > 12)return v;
if(isPh(v))return(v._faceDown?"?FD":"?")+(v._frozenBy !=null?"F" + v._frozenBy:"");
if(Array.isArray(v))return v.map(x=> level(x,d + 1));
const o={};for(const k of Object.keys(v))if(!LEVEL_SKIP.has(k))o[k]=level(v[k],d + 1);return o;
}
const COMMON_HIDDEN=["hand","deck","arsenal","intimidated","soul"];
function common(L){
if(!L||!L.sides||L.viewSeat==null)return null;
const v=level(reView(L,1 - L.viewSeat),0);
v.sides=v.sides.map(sd=>{const o={...sd};
for(const z of COMMON_HIDDEN)if(Array.isArray(o[z]))o[z]=o[z].length;else if(o[z]&&typeof o[z]==="object")o[z]=1;
return o;});
return v;
}












function determinize(v,k,salt,redeal){
const seat=v.viewSeat,op=1 - seat,sides=v.sides.slice();
const me=sides[seat],o=sides[op];
const pub=[v.turn,seat,k,salt !=null?salt:(v.feed||[]).length,(o.hand||[]).length,(o.deck||[]).length,
(me.deck||[]).length,(me.hand||[]).map(c=> c.uid).join(".")].join("|");
let r=RNG.make("la|" + pub);
const strip=sd=>{const x={...sd};delete x.unseen;delete x.unseenGear;delete x._unordered;return x;};

const hidArs=!!(o.arsenal&&!o.arsenal._faceUp);
const real=c=> c&&!isPh(c);
const extra=[];
for(const z of["intimidated","soul"])(o[z]||[]).forEach((c,i)=>{if(isPh(c))extra.push([z,i]);});
const seen=redeal?[]:(o.hand||[]).filter(real),hide=c=> seen.indexOf(c)< 0;
const pool=(o.hand||[]).filter(hide).concat(o.deck||[],hidArs?[o.arsenal]:[]).filter(real)
.concat(o.unseen||[]).sort(canon);
let sh=RNG.shuffle(r,pool);r=sh.rng;
const nh=(o.hand||[]).filter(hide).length,nd=(o.deck||[]).length,na=hidArs?1:0;
const so=strip(o);
let hi=0;so.hand=(o.hand||[]).map(c=> hide(c)?sh.arr[hi++]:c);
so.arsenal=hidArs?(o.arsenal._frozenBy !=null?{...sh.arr[nh],_frozenBy:o.arsenal._frozenBy}:sh.arr[nh]):o.arsenal;
so.deck=sh.arr.slice(nh + na,nh + na + nd);
dealExtra(so,o,extra,sh.arr.slice(nh + na + nd));


const gearAt=[];
(o.gear||[]).forEach((c,i)=>{if(isPh(c))gearAt.push(["gear",i]);});
dealExtra(so,o,gearAt,o.unseenGear||[]);
sides[op]=so;

const mine=[];
for(const z of["intimidated"])(me[z]||[]).forEach((c,i)=>{if(isPh(c))mine.push([z,i]);});
sh=RNG.shuffle(r,(me.deck||[]).concat(me.unseen||[]).slice().sort(canon));r=sh.rng;
const sm=strip(me),md=(me.deck||[]).length;
sm.deck=sh.arr.slice(0,md);
dealExtra(sm,me,mine,sh.arr.slice(md));
sides[seat]=sm;
const out={...v,sides,rng:RNG.make("la-game|" + pub),feed:[],log:[]};
delete out.viewSeat;
return out;
}
function dealExtra(dst,src,at,cards){
let j=0;
for(const[z,i]of at){
const arr=(dst[z]===src[z]?(src[z]||[]).slice():dst[z]);
const c=cards[j++];
arr[i]=c&&z==="gear"?{...c,_faceDown:true}:c;
dst[z]=arr;
}
}

return{level,common,LEVEL_SKIP,view,reView,leanCopy,veilPrompt,hiddenUids,reveal,revealsOf,determinize,canon,isPh,SWITCHES,CARRIERS,ZONES,KEYED_MAPS,RNG_HIDDEN};
});
