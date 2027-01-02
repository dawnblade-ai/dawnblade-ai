



































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sha256.js"),require("./rng.js"),require("./draft.js"));
else root.DawnCup=factory(root.DawnSHA,root.DawnRNG,root.DawnDraft);
})(typeof self!=="undefined"?self:this,function(SHA,RNG,DR){

const SIZES=[4,8],TAKE=[2,1],HOLD=3,TRIES=3,HERO_RE= /^[a-z0-9]{1,32}$/,SEAL_RE= /^[0-9a-f]{64}$/,ID_RE= /^[A-Za-z0-9_-]{1,64}$/;
const CROWD=14;
const HOWS=["life","concession","stalemate","clock","forfeit","away"];
const none=n=>new Array(n).fill(null),whole=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const rounds=n=>Math.log2(n);

function roundOf(n,i){let r=0,at=0,k=n / 2;while(i>=at+k){at+=k;k /=2;r++;}return r;}
const from=(n,i)=>i<n / 2?null:[2*(i-n / 2),2*(i-n / 2)+1];

function newCup(o){
if(!o||SIZES.indexOf(o.n)<0||typeof o.id!=="string"||!ID_RE.test(o.id))return null;const pool=o.pool,n=o.n;
if(!Array.isArray(pool)||pool.length<n+HOLD||new Set(pool).size!==pool.length||!pool.every(h=>typeof h==="string"&&HERO_RE.test(h)))return null;
const out=none(n);for(const x of o.out||[]){if(!whole(x,0,n-1))return null;out[x]="bye";}if(out.filter(x=>x==null).length<2)return null;
return{id:o.id,n,pool:pool.slice(),out,bans:{c:none(n),o:none(n)},order:null,picks:[],choice:{c:none(n),o:none(n)},tree:null,salt:null,games:Array.from({length:n-1},()=>({n:0,says:[],win:null,how:null}))};
}


const seatsOf=s=>s.out.map((x,i)=>i),here=s=>seatsOf(s).filter(i=>s.out[i]==null);
const banned=s=>Array.from(new Set(s.bans.o.filter(Boolean).map(e=>e.x).filter(x=>x!=null)));
const holds=(s,seat)=>s.picks.filter(e=>e.seat===seat).reduce((a,e)=>a.concat(e.x),[]);

function pickers(s){
if(!s.order)return[];const at=new Array(s.n).fill(0);s.picks.forEach(e=>{at[e.seat]++;});
return TAKE.reduce((a,take,r)=>a.concat((r%2?s.order.slice().reverse():s.order).filter(i=>s.out[i]==null&&at[i]<=r).map(seat=>({seat,take,round:r}))),[]);
}
function stepOf(s){
const owes=l=>here(s).some(i=>l[i]==null);
if(!s.order)return{k:owes(s.bans.c)?"ban":"ban-open"};
if(!s.tree){const t=pickers(s)[0];return t?{k:"pick",...t}:{k:owes(s.choice.c)?"choice":"choice-open"};}
const g=bracket(s).filter(x=>x.live);return g.length?{k:"play",round:g[0].round}:{k:"done"};
}
const slotOf=(s,k)=>k==="ban"?s.bans.c:k==="ban-open"?s.bans.o:k==="choice"?s.choice.c:k==="choice-open"?s.choice.o:null;
function waitingOn(s){
const st=stepOf(s),slot=slotOf(s,st.k);if(slot)return here(s).filter(i=>slot[i]==null);
return st.k==="pick"?[st.seat]:bracket(s).filter(g=>g.live).reduce((a,g)=>a.concat(g.seats),[]).sort((a,b)=>a-b);
}
function legal(s,seat){
const st=stepOf(s);if(waitingOn(s).indexOf(seat)<0)return[];
if(st.k==="ban"||st.k==="ban-open")return[null].concat(s.pool);
if(st.k==="choice"||st.k==="choice-open")return holds(s,seat);
if(st.k!=="pick")return[];const no=banned(s).concat(holds(s,seat));return s.pool.filter(h=>no.indexOf(h)<0);
}

const chance=(s,i,what)=>RNG.next(RNG.make(SHA.sha256("cup|"+s.salt+"|"+i+"|"+s.games[i].n+"|"+what))).v;

const seedOf=(s,i)=>SHA.sha256("cup-deal|"+s.salt+"|"+i+"|"+s.games[i].n).slice(0,16);
function bracket(s){
if(!s.tree)return[];const w=[];
return s.games.map((g,i)=>{
const f=from(s.n,i),seats=f?f.map(k=>w[k]==null?null:w[k]):[s.tree[2*i],s.tree[2*i+1]];w[i]=g.win;
const over=g.how!=null,both=seats[0]!=null&&seats[1]!=null;
return{i,round:roundOf(s.n,i),seats,heroes:seats.map(x=>x==null||!s.choice.o[x]?null:s.choice.o[x].x),first:chance(s,i,"coin")<.5?0:1,win:g.win,how:g.how,life:g.life||null,turn:g.turn||null,try:g.n,live:both&&!over};
});
}
const gameFor=(s,seat)=>bracket(s).find(g=>g.live&&g.seats.indexOf(seat)>=0)||null;
const champion=s=>s.games[s.n-2].win;
const beaten=(s,seat)=>{const g=bracket(s).find(x=>x.how!=null&&x.win!==seat&&x.seats.indexOf(seat)>=0);return g?g.round:null;};
const roundName=(n,r)=>["The final","Semifinal","Quarterfinal"][rounds(n)-1-r];


const value=(s,at,seat,x)=>"cup|"+s.id+"|"+at+"|"+seat+"|"+x;
function sealFor(s,seat,x,rand){
const at=stepOf(s).k.split("-")[0],k=SHA.makeCommit(value(s,at,seat,x),rand);
return{seal:{t:"cup",k:"seal",at,seat,c:k.c},open:{t:"cup",k:"open",at,seat,x,nonce:k.nonce}};
}
const canOpen=(s,seat)=> /-open$/.test(stepOf(s).k)&&waitingOn(s).indexOf(seat)>=0;
const pickWord=(s,seat,x,auto)=>{const m={t:"cup",k:"pick",seat,n:s.picks.length,x};if(auto)m.auto=1;return m;};
const outWord=(seat,other)=>({t:"cup",k:"out",seat,...(other==null?{}:{with:other})});
const endWord=(s,i,by,win,note)=>{const m={t:"cup",k:"end",i,n:s.games[i].n,by,win};["life","turn","how"].forEach(k=>{if(note&&note[k]!=null)m[k]=note[k];});return m;};


function settle(s){
const all=(o,l)=>here(s).every(i=>l[i]!=null),salt=l=>SHA.sha256("cup|"+s.id+"|"+l.map(e=>e?e.nonce:"-").join("|"));
if(!s.order&&all(s,s.bans.o))s={...s,order:RNG.shuffle(RNG.make(salt(s.bans.o)),seatsOf(s)).arr};
if(s.order&&!s.tree&&!pickers(s).length&&all(s,s.choice.o)){
const key=salt(s.choice.o);let r=RNG.make(key),t;

const twin=l=>{let k=0;for(let i=0;i<l.length;i+=2)if(s.out[l[i]]!=null&&s.out[l[i+1]]!=null)k++;return k;},least=Math.max(0,s.out.filter(x=>x!=null).length-s.n / 2);
do{t=RNG.shuffle(r,seatsOf(s));r=t.rng;}while(twin(t.arr)>least);
s={...s,tree:t.arr,salt:key};
}
if(!s.tree)return s;

const gs=s.games.slice();let moved=false;
for(let i=0;i<gs.length;i++){
if(gs[i].how!=null)continue;const f=from(s.n,i);if(f&&f.some(k=>gs[k].how==null))continue;
const seats=f?f.map(k=>gs[k].win):[s.tree[2*i],s.tree[2*i+1]],on=seats.filter(x=>x!=null&&s.out[x]==null);if(on.length===2)continue;
gs[i]={...gs[i],says:[],win:on.length?on[0]:null,how:"walkover"};moved=true;
}
return moved?{...s,games:gs}:s;
}
function reduce(s,m){
const no=(why,dup)=>({state:s,error:dup?{why,dup:true}:{why}}),yes=x=>({state:settle(x),error:null});
if(!s)return no("no tournament");if(!m||typeof m!=="object"||m.t!=="cup")return no("not a word of a tournament");
if(m.k==="end")return end(s,m,no,yes);
if(!whole(m.seat,0,s.n-1))return no("no such chair");
if(m.k==="out"){if(s.out[m.seat]!=null)return no("gone already",true);const st=stepOf(s).k;if(st==="done")return no("the tournament is over");if(m.with!==undefined&&!whole(m.with,0,s.n-1))return no("no such chair");
const out=s.out.slice();out[m.seat]=st;if(m.with!==undefined&&out[m.with]==null)out[m.with]=st;return yes({...s,out});}
if(s.out[m.seat]!=null)return no("that chair is empty");
const st=stepOf(s);
if(m.k==="seal"||m.k==="open"){
const key=m.at==="ban"?"bans":m.at==="choice"?"choice":null;if(!key)return no("sealed for nothing");const box=s[key],put=(f,v)=>{const a=box[f].slice();a[m.seat]=v;return yes({...s,[key]:{...box,[f]:a}});};
if(m.k==="seal"){
if(typeof m.c!=="string"||!SEAL_RE.test(m.c))return no("that is no seal");
if(box.c[m.seat]!=null)return box.c[m.seat]===m.c?no("sealed already",true):no("what is sealed cannot change");
return st.k===m.at?put("c",m.c):no("not the time for a "+m.at);
}
if(box.o[m.seat]!=null)return box.o[m.seat].x===m.x&&box.o[m.seat].nonce===m.nonce?no("shown already",true):no("what is shown cannot change");
if(st.k!==m.at+"-open")return no(m.at==="ban"||m.at==="choice"?"too early: what is shown now could be answered":"not the time");
if(!SHA.opens(box.c[m.seat],value(s,m.at,m.seat,m.x),m.nonce))return no("that is not what was sealed");
if(legal(s,m.seat).indexOf(m.x)<0)return no(m.at==="ban"?"that hero is not in this tournament":"that is not one of the three");
return put("o",{x:m.x,nonce:m.nonce});
}
if(m.k!=="pick")return no("no such word");if(m.auto!=null&&m.auto!==1)return no("a word is said by the clock or it is not");
if(!whole(m.n,0,2*s.n))return no("a word without its place");const e={seat:m.seat,x:m.x};if(m.auto)e.auto=1;
if(m.n<s.picks.length)return same(s.picks[m.n].x,m.x)&&s.picks[m.n].seat===m.seat?no("said already",true):no("that place is filled");
if(st.k!=="pick"||m.n>s.picks.length)return no("not the time to pick");if(st.seat!==m.seat)return no("it is another player's pick");
if(!Array.isArray(m.x)||m.x.length!==st.take||new Set(m.x).size!==m.x.length)return no(st.take===2?"two different heroes":"one hero");const can=legal(s,m.seat);
const bad=m.x.find(h=>can.indexOf(h)<0);if(bad!==undefined)return no(s.pool.indexOf(bad)<0?"that hero is not in this tournament":banned(s).indexOf(bad)>=0?"that hero is banned":"you hold that hero already");
return yes({...s,picks:s.picks.concat({...e,x:m.x.slice()})});
}

function end(s,m,no,yes){
if(!s.tree||!whole(m.i,0,s.n-2))return no("no such game");const g=bracket(s)[m.i],was=s.games[m.i],judge=m.by==="judge",at=judge?-1:g.seats.indexOf(m.by);
if(!judge&&(m.by==null||at<0))return no("only its two players know how it ended");if(m.win!==null&&(m.win===undefined||g.seats.indexOf(m.win)<0))return no("the winner is one of the two");
if(m.how!=null&&HOWS.indexOf(m.how)<0)return no("no such ending");if(m.turn!=null&&!whole(m.turn,0,999))return no("no such turn");if(m.life!=null&&!(Array.isArray(m.life)&&m.life.length===2&&m.life.every(x=>whole(x,-99,999))))return no("no such life");
if(!whole(m.n,0,TRIES))return no("which try?");if(m.n<was.n)return no("that try is over",true);if(m.n>was.n)return no("too early");
if(was.how!=null)return was.win===m.win?no("known already",true):no("that game is decided");if(!g.live)return no("that game has not begun");
const says=was.says.slice();if(!judge){if(says[at]!==undefined&&says[at]!==null)return says[at]===(m.win===null?"draw":m.win)?no("said already",true):no("said already, and otherwise");says[at]=m.win===null?"draw":m.win;if(says[1-at]===undefined)says[1-at]=null;}
const put=x=>{const a=s.games.slice();a[m.i]=x;return yes({...s,games:a});},lost=!judge&&m.win!==null&&m.win!==m.by,agree=!judge&&says[0]!=null&&says[0]===says[1];
if(!judge&&!lost&&!agree)return put({...was,says});
if(m.win!==null){const x={n:was.n,says,win:m.win,how:m.how||"life"};if(m.life)x.life=m.life.slice();if(m.turn!=null)x.turn=m.turn;return put(x);}

if(was.n+1<TRIES)return put({n:was.n+1,says:[],win:null,how:null});
return put({n:was.n,says,win:g.seats[chance(s,m.i,"draw")<.5?0:1],how:"coin"});
}


function act(s,seat,table,rng,taste){
const can=legal(s,seat),st=stepOf(s);if(!can.length)return{x:undefined,rng};
const likes=h=>taste&&taste[h]||0,W=DR.ratesOf(table),out=banned(s),left=s.pool.filter(h=>out.indexOf(h)<0);

const held={};seatsOf(s).forEach(i=>{if(i!==seat)holds(s,i).forEach(h=>{held[h]=(held[h]||0)+1;});});
const good=h=>{let v=0,k=0;left.forEach(o=>{if(o===h)return;const w=1+3*(held[o]||0);v+=w*W(h,o);k+=w;});return k?v / k:50;},crowd=h=>CROWD*(held[h]||0);
if(st.k==="ban"||st.k==="ban-open")return DR.nearBest(left.map(h=>[h,good(h)-likes(h)]),rng);
if(st.k==="choice"||st.k==="choice-open")return DR.nearBest(can.map(h=>[h,good(h)+likes(h) / 2-crowd(h)]),rng);
const want=h=>good(h)+likes(h)-crowd(h),first=DR.nearBest(can.map(h=>[h,want(h)]),rng);if(st.take===1)return{...first,x:[first.x]};
const two=DR.nearBest(can.filter(h=>h!==first.x).map(h=>[h,want(h)]),first.rng);return{x:[first.x,two.x],rng:two.rng,eyes:first.eyes};
}

return{SIZES,TAKE,HOLD,TRIES,newCup,stepOf,waitingOn,legal,reduce,sealFor,canOpen,pickWord,outWord,endWord,bracket,gameFor,champion,beaten,rounds,roundName,roundOf,holds,banned,pickers,seedOf,act};
});
