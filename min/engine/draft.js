










































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sha256.js"),require("./rng.js"));
else root.DawnDraft=factory(root.DawnSHA,root.DawnRNG);
})(typeof self!=="undefined"?self:this,function(SHA,RNG){

const MIN_POOL=9,HOLD=3;

const WORDS=[["call","w"],["call","o"],["ban",0],["ban",1],["ban",0],["ban",1],["pick",0],["pick",1],["pick",0],["pick",1],["pick",0],["pick",1]];
const DRAFT=["draft-first","draft-second"],PLAY=["play-first","play-second"],CALLS=DRAFT.concat(PLAY);
const HERO_RE= /^[a-z0-9]{1,32}$/,SEAL_RE= /^[0-9a-f]{64}$/;
const isSeat=x=>x===0||x===1;

function newDraft(o){
const pool=o&&o.pool;
if(!Array.isArray(pool)||pool.length<MIN_POOL||!isSeat(o.winner)||new Set(pool).size!==pool.length||!pool.every(h=>typeof h==="string"&&HERO_RE.test(h)))return null;
return{pool:pool.slice(),winner:o.winner,log:[],seals:[null,null],open:[null,null]};
}



function called(s,pair){
const e=s.log.slice(0,2).find(x=>pair.indexOf(x.x)>=0);if(!e)return null;
return e.x===pair[0]?e.seat:1-e.seat;
}
const drafter=s=>called(s,DRAFT),starter=s=>called(s,PLAY);
function stepOf(s){
const n=s.log.length;
if(n<WORDS.length){const[k,w]=WORDS[n];return{k,seat:w==="w"?s.winner:w==="o"?1-s.winner:w===0?drafter(s):1-drafter(s),n};}
if(s.seals[0]==null||s.seals[1]==null)return{k:"choice"};
return s.open[0]==null||s.open[1]==null?{k:"open"}:{k:"done"};
}
const banned=s=>s.log.filter(e=>e.k==="ban"&&e.x!=null).map(e=>e.x);
const holds=(s,seat)=>s.log.filter(e=>e.k==="pick"&&e.seat===seat).map(e=>e.x);

function mirrors(s,seat){let n=0;const theirs=new Set();s.log.forEach(e=>{if(e.k!=="pick")return;if(e.seat!==seat)theirs.add(e.x);else if(theirs.has(e.x))n++;});return n;}
function waitingOn(s){
const st=stepOf(s);if(st.seat!=null)return[st.seat];if(st.k==="done")return[];
const slots=st.k==="choice"?s.seals:s.open;return[0,1].filter(i=>slots[i]==null);
}
function legal(s,seat){
const st=stepOf(s);if(waitingOn(s).indexOf(seat)<0)return[];
if(st.k==="call"){const e=s.log[0];return!e?CALLS.slice():(DRAFT.indexOf(e.x)>=0?PLAY:DRAFT).slice();}
if(st.k==="choice"||st.k==="open")return holds(s,seat);
const out=new Set(banned(s));if(st.k==="ban")return[null].concat(s.pool.filter(h=>!out.has(h)));
const mine=holds(s,seat),theirs=holds(s,1-seat),spent=mirrors(s,seat)>0;
return s.pool.filter(h=>!out.has(h)&&mine.indexOf(h)<0&&!(spent&&theirs.indexOf(h)>=0));
}
const result=s=>stepOf(s).k==="done"?{heroes:s.open.slice(),first:starter(s)}:null;


function word(s,seat,x,auto){const st=stepOf(s),m={t:"draft",k:st.k,n:s.log.length,seat,x};if(auto)m.auto=1;return m;}
const choiceValue=(seat,hero)=>"draft|"+seat+"|"+hero;
function chooseFor(seat,hero,rand){
const k=SHA.makeCommit(choiceValue(seat,hero),rand);
return{seal:{t:"draft",k:"seal",seat,c:k.c},open:{t:"draft",k:"open",seat,x:hero,nonce:k.nonce}};
}
const canOpen=(s,seat)=>stepOf(s).k==="open"&&s.open[seat]==null;

function whyNot(s,st,seat,x){
if(st.k==="call")return CALLS.indexOf(x)<0?"no such call":"the other pair is what is left to choose from";
if(s.pool.indexOf(x)<0)return "that hero is not in this draft";
if(banned(s).indexOf(x)>=0)return "that hero is banned";
if(holds(s,seat).indexOf(x)>=0)return "you hold that hero already";
return "one mirror each: you have picked yours";
}
function reduce(s,m){
const no=(why,dup)=>({state:s,error:dup?{why,dup:true}:{why}});
if(!s)return no("no draft");if(!m||typeof m!=="object"||m.t!=="draft")return no("not a word of the draft");if(!isSeat(m.seat))return no("no such seat");
if(m.auto!=null&&m.auto!==1)return no("a word is said by the clock or it is not");
const st=stepOf(s),put=(slot,v)=>{const a=s[slot].slice();a[m.seat]=v;return{state:{...s,[slot]:a},error:null};};
if(m.k==="seal"){
if(typeof m.c!=="string"||!SEAL_RE.test(m.c))return no("that is no seal");
if(s.seals[m.seat]!=null)return s.seals[m.seat]===m.c?no("sealed already",true):no("a choice cannot change once it is sealed");
if(st.k!=="choice")return no("too early: the picks are not over");
return put("seals",m.c);
}
if(m.k==="open"){
if(s.open[m.seat]!=null)return s.open[m.seat]===m.x?no("shown already",true):no("a choice cannot change once it is shown");
if(st.k!=="open")return no("too early: a choice shown now could be answered");
if(holds(s,m.seat).indexOf(m.x)<0)return no("that is not one of the three");
if(!SHA.opens(s.seals[m.seat],choiceValue(m.seat,m.x),m.nonce))return no("that is not the hero that was sealed");
return put("open",m.x);
}
if(!Number.isInteger(m.n)||m.n<0)return no("a word without its place");
if(m.n<s.log.length){const e=s.log[m.n];return e.seat===m.seat&&e.k===m.k&&e.x===m.x?no("said already",true):no("that place is filled");}
if(m.n>s.log.length||m.n>=WORDS.length)return no("too early: there is a word before it");
if(m.k!==st.k)return no("this is the time for a "+st.k);if(m.seat!==st.seat)return no("it is the other player's "+st.k);
if(legal(s,m.seat).indexOf(m.x)<0)return no(whyNot(s,st,m.seat,m.x));
const e={seat:m.seat,k:m.k,x:m.x};if(m.auto)e.auto=1;
return{state:{...s,log:s.log.concat(e)},error:null};
}
function defaultFor(s,seat,most){
const can=legal(s,seat);if(!can.length)return undefined;
const k=stepOf(s).k;if(k==="call")return can.indexOf("draft-first")>=0?"draft-first":"play-second";if(k==="ban")return null;
return(most||[]).find(h=>can.indexOf(h)>=0)||can[0];
}



const TASTE=30;
const LAST=3;
const TURNS=240,NEAR=5,TOP=6;


function mix(A){
const R=A.length,C=A[0].length,row=new Array(R).fill(0),col=new Array(C).fill(0),won=new Array(R).fill(0),lost=new Array(C).fill(0);
const at=(a,up)=>a.reduce((b,v,i)=>(up?v>a[b]:v<a[b])?i:b,0);
for(let t=0;t<TURNS;t++){const i=at(won,true),j=at(lost,false);row[i]++;col[j]++;for(let r=0;r<R;r++)won[r]+=A[r][j];for(let c=0;c<C;c++)lost[c]+=A[i][c];}
return{v:(Math.max(...won)+Math.min(...lost)) / 2 / TURNS,p:row.map(n=>n / TURNS)};
}
function reader(table){const at={};table.heroes.forEach((h,i)=>{at[h]=i;});return(a,b)=>{const x=table.w[at[a]],v=x&&at[b]!=null?x[at[b]]:null;return v==null?50:v;};}
function tasteOf(pool,rng){const taste={};pool.forEach(h=>{const r=RNG.next(rng);rng=r.rng;taste[h]=Math.round((r.v*2-1)*TASTE*10) / 10;});return{taste,rng};}

function near(list,rng){
const a=list.slice().sort((p,q)=>q[1]-p[1]||(p[0]<q[0]?-1:1)).slice(0,TOP),w=a.map(e=>Math.exp((e[1]-a[0][1]) / NEAR)),r=RNG.next(rng);let x=r.v*w.reduce((p,q)=>p+q,0);
let k=a.findIndex((e,i)=>{x-=w[i];return x<0;});if(k<0)k=0;
return{x:a[k][0],rng:r.rng,eyes:a.filter((e,i)=>i!==k).slice(0,2).map(e=>e[0])};
}
function draftAct(s,seat,table,rng,taste){
const can=legal(s,seat),k=stepOf(s).k;if(!can.length)return{x:undefined,rng};
if(k==="call"){const f=table.first==null?50:table.first,want=f>=52?["play-first","draft-second"]:f<=48?["play-second","draft-second"]:["draft-second","play-first"];return{x:want.find(x=>can.indexOf(x)>=0)||can[0],rng};}
const likes=h=>taste&&taste[h]||0,W=reader(table),foe=holds(s,1-seat),mine=holds(s,seat);
if(k==="choice"||k==="open"){const m=mix(mine.map(a=>foe.map(b=>W(a,b)+likes(a) / LAST))),r=RNG.next(rng);let x=r.v;for(let i=0;i<mine.length;i++){x-=m.p[i];if(x<0)return{x:mine[i],rng:r.rng};}return{x:mine[mine.length-1],rng:r.rng};}
const out=new Set(banned(s)),left=s.pool.filter(h=>!out.has(h)),good=h=>left.reduce((n,o)=>n+(o===h?0:W(h,o)),0) / Math.max(1,left.length-1);
if(k==="ban")return near(left.map(h=>[h,good(h)-likes(h)]),rng);

const more=left.filter(h=>foe.indexOf(h)<0).map(h=>[h,good(h)]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1)).slice(0,HOLD-foe.length).map(e=>e[0]),all=foe.concat(more);
return near(can.map(h=>{const m=mine.concat(h);return[h,mix(m.map(a=>all.map(b=>W(a,b)))).v+good(h) / 5+likes(h) / 2];}),rng);
}

return{MIN_POOL,HOLD,WORDS,CALLS,newDraft,stepOf,waitingOn,legal,reduce,word,chooseFor,canOpen,defaultFor,holds,banned,mirrors,drafter,starter,result,mix,nearBest:near,ratesOf:reader,tasteOf,draftAct};
});
