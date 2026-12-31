

































































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./rps.js"),require("./sha256.js"),require("./house.js"),require("./draft.js"));
else root.DawnLobby=factory(root.DawnRPS,root.DawnSHA,root.DawnHouse,root.DawnDraft);
})(typeof self!=="undefined"?self:this,function(RPS,SHA,HS,DR){


























const LOBBY_V=10;


const RANKED_RULES=HS.STANDARD,RANKED_DRAFT=HS.DRAFTED,ranksTo=r=> HS.sameRules(r,RANKED_RULES)||HS.sameRules(r,RANKED_DRAFT);
const NO_RULES="the host's page sent table rules this page does not know. Reload the page on both phones.";
const PK_RE= /^[A-Za-z0-9_-]{87}$/;


const JUDGE=2;

const MSG={
HELLO:"hello",
HERO:"hero",
THROW:"throw",
OPEN:"open",
SEAT:"seat",
BOARDC:"boardc",
BOARD:"board",
SEEDC:"seedc",
SEEDG:"seedg",
DECKC:"deckc",
SEEDR:"seedr",
DRAFT:"draft",
DECKR:"deckr"
};

const STEPS=["fault","hero","throw","draft","seat","board","seed","ready"];




function newLobby(o){
o=o||{};
const judge=!!o.judge;
return{
v:LOBBY_V,
code:o.code||null,


judge,
builds:judge?[null,null,null]:[null,null],
heroes:[null,null],
round:0,
seals:[null,null],
throws:[null,null],
rounds:[],
ties:0,
winner:isSeat(o.chooser)?o.chooser:null,
held:o.held?o.held.map(k=> k==null?null:String(k)):undefined,
first:null,
boardCs:[null,null],
boards:[null,null],
seedC:null,
seedG:null,
seedGs:judge?[null,null]:undefined,
fault:null,







lean:!!o.lean||undefined,
deckCs:o.lean?[null,null]:undefined,
deckRs:o.lean?[null,null]:undefined,
seedH:o.lean?null:undefined,
rules:o.lean?null:undefined,
pks:o.lean?[null,null]:undefined,


pool:o.lean&&o.pool?o.pool.map(String):undefined,draft:o.lean?null:undefined,salt:undefined
};
}




function stepOf(s){
if(!s)return "fault";
if(s.fault)return "fault";
if(s.heroes[0]==null||s.heroes[1]==null)return !drafts(s)?"hero":s.draft?"draft":"throw";

if(s.first==null)return s.winner==null?"throw":"seat";
if(s.boards[0]==null||s.boards[1]==null)return "board";
if(s.seedC==null||s.seedG==null)return "seed";
if(s.lean&&(s.deckCs[0]==null||s.deckCs[1]==null||s.seedH==null))return "seed";
return "ready";
}

const isSeat=i=> i===0||i===1;
const drafts=s=> !!(s.rules&&s.rules.heroes==="draft");
const NO_DRAFT="This table's rules leave too few heroes for a draft. It needs " + DR.MIN_POOL + ".";

const drafted=(s,winner)=> DR.newDraft({pool:s.pool.filter(h=> s.rules.ban.indexOf(h)< 0),winner});









function reduce(s,m){
const no=(why,dup)=>({state:s,error:dup?{why,dup:true}:{why}});
if(!s)return{state:s,error:{why:"no lobby state"}};
if(!m||typeof m !=="object")return no("not a message");
if(m.v !=null&&m.v !==s.v)return no("lobby version mismatch: " + m.v + " vs " + s.v);

const judgeMsg=s.judge&&m.seat===JUDGE&&(m.t===MSG.HELLO||m.t===MSG.SEEDC||m.t===MSG.SEEDR);
if(!isSeat(m.seat)&&!judgeMsg)return no("no such seat: " + m.seat);
if(s.fault&&m.t !==MSG.HELLO)return no("the lobby has faulted: " + s.fault);

switch(m.t){

















case MSG.HELLO:{
if(s.builds[m.seat]!=null)return no("seat " + m.seat + " has already said hello",true);
const builds=s.builds.slice();
builds[m.seat]=m.build==null?null:String(m.build);
const rules=s.lean&&m.seat===0?HS.readRules(m.rules):null;
let n={...s,builds,...(rules?{rules,...(rules.first==="host"||rules.first==="guest"?{first:rules.first==="host"?0:1}:{})}:{})};

if(!!m.lean !==!!s.lean)
n={...n,fault:"the two phones play different table protocols (one is the classic board's room). Open the room on the same page on both phones."};
else if(builds[0]!=null&&builds[1]!=null&&builds[0]!==builds[1])
n={...n,fault:"the two phones run different builds — seat 0 runs " + builds[0]+
", seat 1 runs " + builds[1]+ ". Reload the page on both."};
else if(s.lean&&m.seat===0&&!rules)n={...n,fault:NO_RULES};

else if(rules&&drafts(n)){const d=n.pool?drafted(n,isSeat(n.winner)?n.winner:0):null;n=!d?{...n,fault:NO_DRAFT}:isSeat(n.winner)?{...n,draft:d}:n;}

else if(s.judge&&builds[JUDGE]!=null&&[0,1].some(i=> builds[i]!=null&&builds[i]!==builds[JUDGE]))
n={...n,fault:"a phone runs a different build from the judge's device — the judge runs " + builds[JUDGE]+
", seat 0 runs " + builds[0]+ ", seat 1 runs " + builds[1]+ ". Reload the page on every device."};
return{state:n,error:null};
}

case MSG.HERO:{
if(drafts(s))return no("the heroes of this table are drafted");
if(stepOf(s)!=="hero")return no("heroes are settled",true);
if(s.heroes[m.seat]!=null)return no("seat " + m.seat + " has already chosen",true);
if(!m.key)return no("no hero");
if(s.pool&&s.pool.indexOf(String(m.key))< 0)return no("this page has no such hero: " + m.key);


if(s.lean){
if(!s.rules)return no("too early: a hero is chosen under the table's rules, and the host has not said them");
if(s.rules.ban.indexOf(String(m.key))>=0)return no("that hero is not allowed at this table: " + m.key);
if(s.rules.heroes==="same"&&m.seat===1&&s.heroes[0]!==String(m.key))return no("both play the same hero at this table");
}
if(s.held&&s.held[m.seat]!=null&&s.held[m.seat]!==String(m.key))return no("seat " + m.seat + " keeps its hero in this round: " + s.held[m.seat]);
const heroes=s.heroes.slice();
heroes[m.seat]=String(m.key);
return{state:{...s,heroes},error:null};
}

















case MSG.THROW:{
if(stepOf(s)!=="throw")return no("the throw is settled",true);
if(m.round !==s.round)return no("throw for round " + m.round + ", we are on " + s.round,true);
if(s.seals[m.seat]!=null)return no("seat " + m.seat + " has already thrown this round",true);
if(m.pick !=null)return no("an uncommitted throw is refused: seal it first");
if(typeof m.c !=="string"||!/^[0-9a-f]{64}$/.test(m.c))return no("a throw is sealed with a commitment");
const seals=s.seals.slice();
seals[m.seat]=m.c;
return{state:{...s,seals},error:null};
}

case MSG.OPEN:{
if(stepOf(s)!=="throw")return no("the throw is settled",true);
if(m.round !==s.round)return no("throw for round " + m.round + ", we are on " + s.round,true);
if(s.seals[m.seat]==null)return no("an uncommitted throw is refused: seat " + m.seat + " never sealed one");
if(s.seals[1 - m.seat]==null)return no("too early: seat " +(1 - m.seat)+ " has not sealed its throw, and a throw shown now could be answered");
if(s.throws[m.seat]!=null)return no("seat " + m.seat + " has already opened this round",true);





if(RPS.RPS_THROWS.indexOf(m.pick)< 0)return no("not a throw: " + m.pick);
if(!SHA.opens(s.seals[m.seat],throwValue(m.round,m.seat,m.pick),m.nonce))
return no("seat " + m.seat + "'s throw does not open its seal — a throw cannot change once sealed");
const throws=s.throws.slice(),salt=drafts(s)?(s.salt||[null,null]).slice():null;
throws[m.seat]=m.pick;if(salt){salt[m.seat]=String(m.nonce);s={...s,salt};}
if(throws[0]==null||throws[1]==null)return{state:{...s,throws},error:null};


const v=RPS.rpsResolve(throws[0],throws[1]);
const rounds=[...s.rounds,[throws[0],throws[1]]];
if(v===0)return{state:{...s,rounds,throws:[null,null],seals:[null,null],
round:s.round + 1,ties:s.ties + 1},error:null};

const winner=v===1?0:1;
return{state:{...s,rounds,throws,winner,...(s.rules&&s.rules.first==="random"?{first:winner}:{}),...(salt?{draft:drafted(s,winner)}:{})},error:null};
}


case MSG.DRAFT:{
if(!s.draft)return no(drafts(s)?"too early: nobody has won the flip":"nobody drafts at this table");
const r=DR.reduce(s.draft,m);if(r.error)return no(r.error.why,r.error.dup);
return{state:{...s,draft:r.state,...(DR.result(r.state)||{})},error:null};
}




case MSG.SEAT:{
if(stepOf(s)!=="seat")return no("seating is settled",true);
if(m.seat !==s.winner)return no("seat " + m.seat + " did not win the throw");
const first=RPS.rpsSeat(s.winner,m.choice);
if(first==null)return no("not a seating call: " + m.choice);
return{state:{...s,first},error:null};
}









case MSG.BOARDC:{
if(stepOf(s)!=="board")return no("the boards are settled",true);
if(s.boardCs[m.seat]!=null)return no("seat " + m.seat + " has already sealed its sideboard",true);
if(typeof m.c !=="string"||!/^[0-9a-f]{64}$/.test(m.c))return no("a sealed sideboard is a sha256");
const boardCs=s.boardCs.slice();
boardCs[m.seat]=m.c;
return{state:{...s,boardCs},error:null};
}
case MSG.BOARD:{
if(stepOf(s)!=="board")return no("the boards are settled",true);
if(s.boards[m.seat]!=null)return no("seat " + m.seat + " has already sideboarded",true);
if(s.boardCs[0]==null||s.boardCs[1]==null)return no("too early: a sideboard is opened only once both are sealed");
if(!Array.isArray(m.gearIdx))return no("a board needs a gearIdx list");
const b=normBoard(m);
if(!SHA.opens(s.boardCs[m.seat],boardValue(m.seat,b),m.nonce))return no("that sideboard does not open seat " + m.seat + "'s seal");
const boards=s.boards.slice();
boards[m.seat]=b;
return{state:{...s,boards},error:null};
}






case MSG.SEEDC:{
if(s.judge?m.seat !==JUDGE:m.seat !==0)return no(s.judge?"only the judge commits to the seed":"only the host commits to the seed");
if(s.seedC !=null)return no("the host has already committed to the seed",true);
if(typeof m.c !=="string"||!/^[0-9a-f]{64}$/.test(m.c))return no("a seed commitment is a sha256");
return{state:{...s,seedC:m.c},error:null};
}
case MSG.SEEDG:{




if(s.lean&&(s.deckCs[0]==null||s.deckCs[1]==null))
return no("too early: the seed is answered only once both seats have committed to their decks");



if(s.judge){
if(s.seedC==null)return no("too early: a player answers the judge's seed commitment, never before it");
if(s.seedGs[m.seat]!=null)return no("seat " + m.seat + " has already answered the seed",true);
if(typeof m.g !=="string"||!/^[0-9a-f]{16,64}$/.test(m.g))return no("a player's half of the seed is hex");
const seedGs=s.seedGs.slice();
seedGs[m.seat]=m.g;
return{state:{...s,seedGs,seedG:seedGs[0]!=null&&seedGs[1]!=null?seedGs[0]+ seedGs[1]:null},error:null};
}
if(m.seat !==1)return no("only the guest answers the seed");
if(s.seedC==null)return no("too early: the guest answers the host's seed commitment, never before it");
if(s.seedG !=null)return no("the guest has already answered the seed",true);
if(typeof m.g !=="string"||!/^[0-9a-f]{16,128}$/.test(m.g))return no("the guest's half of the seed is hex");
return{state:{...s,seedG:m.g},error:null};
}


case MSG.DECKC:{
if(!s.lean)return no("a deck commitment belongs to a lean lobby");
if(s.boards[m.seat]==null)return no("too early: a seat commits to its deck after it sideboards");
if(s.deckCs[m.seat]!=null)return no("seat " + m.seat + " has already committed to its deck",true);
if(typeof m.c !=="string"||!/^[0-9a-f]{64}$/.test(m.c))return no("a deck commitment is a sha256");
if(m.pk !=null&&!(typeof m.pk==="string"&&PK_RE.test(m.pk)))return no("a game key is a P-256 point");
const deckCs=s.deckCs.slice(),pks=s.pks.slice();
deckCs[m.seat]=m.c;pks[m.seat]=m.pk||null;
return{state:{...s,deckCs,pks},error:null};
}


case MSG.SEEDR:{
if(!s.lean)return no("a seed reveal belongs to a lean lobby (the plain host keeps its half to the end)");
if(s.judge?m.seat !==JUDGE:m.seat !==0)return no("only the seed's committer reveals it");
if(s.seedG==null)return no("too early: the seed is revealed after it is answered");
if(s.seedH !=null)return no("the seed is already revealed",true);
if(typeof m.h !=="string"||SHA.seedCommit(m.h)!==s.seedC)return no("that reveal does not open the seed commitment");
return{state:{...s,seedH:m.h},error:null};
}



case MSG.DECKR:{
if(!s.lean)return no("a deck reveal belongs to a lean lobby");
if(stepOf(s)!=="ready")return no("too early: a deck is revealed after the match is dealt");
if(m.seat !==0&&m.seat !==1)return no("only a player reveals a deck");
if(s.deckRs[m.seat]!=null)return no("seat " + m.seat + " has already revealed its deck",true);
if(typeof m.deckSeed !=="string"||!deckOpens(s,m.seat,m.deckSeed))return no("that deck seed does not open seat " + m.seat + "'s commitment");
const deckRs=s.deckRs.slice();
deckRs[m.seat]=m.deckSeed;
return{state:{...s,deckRs},error:null};
}
}
return no("unknown lobby message: " + m.t);
}






function normBoard(m){
const cuts={};
Object.keys(m.cuts||{}).forEach(k=>{
const q=Math.max(0,Math.floor(Number((m.cuts||{})[k])||0));
if(q > 0&& /^\d+$/.test(String(k)))cuts[String(k)]=q;
});

return{gearIdx:(m.gearIdx||[]).map(Number).filter(n=> Number.isFinite(n)).sort((a,b)=> a - b),cuts,...(Number.isInteger(m.start)&&m.start >=-1?{start:m.start}:{})};
}
const copyBoard=b=>({...b,gearIdx:b.gearIdx.slice(),cuts:{...b.cuts}});
const boardValue=(seat,b)=> "board|" + seat + "|" + boardKey(b);



const boardKey=b=> b?JSON.stringify({gearIdx:(b.gearIdx||[]).slice(),
cuts:Object.keys(b.cuts||{}).sort((x,y)=> Number(x)- Number(y)).map(k=>[k,b.cuts[k]]),...(b.start===undefined?{}:{start:b.start})}):"null";
const deckCommit=(seat,deckSeed,board)=> SHA.sha256("dawnblade-deckc|" + seat + "|" + String(deckSeed)+ "|" + boardKey(board));


const deckSeedOf=(deckSeed,seed)=> SHA.sha256("dawnblade-deck|" + String(deckSeed)+ "|" + String(seed));

const deckOpens=(s,seat,deckSeed)=> !!(s&&s.lean&&s.deckCs&&s.deckCs[seat]&&
deckCommit(seat,deckSeed,s.boards[seat])===s.deckCs[seat]);



















function matchSpec(s,seedH){
if(stepOf(s)!=="ready")return null;
if(s.lean)return leanSpec(s,seedH);
let seed=null;
if(seedH !=null){
if(SHA.seedCommit(seedH)!==s.seedC)return null;
seed=SHA.seedOf(seedH,s.seedG);
}
return{heroes:s.heroes.slice(),boards:s.boards.map(copyBoard),
first:s.first,seed,seedC:s.seedC,seedG:s.seedG,build:s.builds[0]};
}


function leanSpec(s,seedH){
const seed=SHA.seedOf(s.seedH,s.seedG);
const own=seedH||{};
const given=own.deckSeeds?own.deckSeeds:[0,1].map(i=> i===own.seat?own.deckSeed:null);
const seeds=[null,null];
for(const i of[0,1]){
if(given[i]==null)continue;
if(!deckOpens(s,i,given[i]))return null;
seeds[i]=deckSeedOf(given[i],seed);
}
return{heroes:s.heroes.slice(),boards:s.boards.map(copyBoard),
first:s.first,seed,seeds,seedC:s.seedC,seedG:s.seedG,seedH:s.seedH,deckCs:s.deckCs.slice(),
rules:HS.readRules(s.rules),build:s.builds[0]};
}




















const RECORD_V=5;
const chainStep=(chain,h)=> SHA.sha256("dawnblade-chain|" +(chain||"")+ "|" +(h||"")).slice(0,32);


function leanRecord(s,log,o){
const half=o&&(o.half===0||o.half===1)?o.half:null;
const deckRs=s&&s.deckRs?s.deckRs.map((x,i)=> i===half&&x==null&&o.deckSeed !=null?String(o.deckSeed):x):null;
if(!s||!s.lean||!HS.readRules(s.rules)||!deckRs||(half===null?deckRs.some(x=> x==null):deckRs[half]==null))return null;
let chain="",seq=0;
const out=[];
for(const c of(log||[])){
if(!c||c.seq !==seq + 1)return null;
seq=c.seq;chain=chainStep(chain,c.h);
const{rv,...a}=c.action||{};
out.push(c.d?[c.seat,a,c.s||0,1]:c.s?[c.seat,a,c.s]:[c.seat,a]);
}
return{rec:RECORD_V,match:(o&&o.match)||null,build:s.builds[0],heroes:s.heroes.slice(),
boards:s.boards.map(copyBoard),first:s.first,
seedC:s.seedC,seedG:s.seedG,deckCs:s.deckCs.slice(),seedH:s.seedH,deckRs,rules:HS.readRules(s.rules),pks:s.pks.slice(),log:out,chain,

...(half !==null&&o.proof?{proof:o.proof}:{}),


...(o&&o.over?{end:{winner:o.over.winner,how:o.over.how,turns:Number.isInteger(o.turns)?o.turns:0}}:{})};
}

function recordSpec(r){
const str=v=> typeof v==="string"&&v.length > 0&&v.length <=128;
if(!r||r.rec !==RECORD_V||!Array.isArray(r.heroes)||r.heroes.length !==2||!r.heroes.every(str))return null;
if(!Array.isArray(r.boards)||r.boards.length !==2||!Array.isArray(r.deckRs)||r.deckRs.length !==2)return null;
if(!(r.first===0||r.first===1)||!str(r.seedH)||!str(r.seedG)||!str(r.seedC)||!r.deckRs.every(str)||!Array.isArray(r.log))return null;
if(!Array.isArray(r.deckCs)||r.deckCs.length !==2||!r.deckCs.every(str)||SHA.seedCommit(r.seedH)!==r.seedC)return null;
const rules=HS.readRules(r.rules);
if(!rules||JSON.stringify(rules)!==JSON.stringify(r.rules)||!Array.isArray(r.pks)||r.pks.length !==2||!r.pks.every(k=> k===null||(typeof k==="string"&&PK_RE.test(k))))return null;
let boards;
try{boards=r.boards.map(b=> normBoard(b));}catch(e){return null;}
const s={lean:true,heroes:r.heroes,boards,first:r.first,seedH:r.seedH,seedG:r.seedG,
seedC:r.seedC,deckCs:r.deckCs.slice(),rules,builds:[r.build||null]};
return leanSpec(s,{deckSeeds:r.deckRs});
}













const hello=(seat,build,lean,rules)=>({t:MSG.HELLO,v:LOBBY_V,seat,build,...(lean?{lean:true}:{}),...(lean&&seat===0?{rules:rules||HS.QUIET}:{})});




const buildId=(appVer,dataVer)=> "v" + appVer + " · " + dataVer;
const hero=(seat,key)=>({t:MSG.HERO,v:LOBBY_V,seat,key});


function seedCommitMsg(rand,seat){const seedH=SHA.nonce(rand);return{seedH,msg:{t:MSG.SEEDC,v:LOBBY_V,seat:seat==null?0:seat,c:SHA.seedCommit(seedH)}};}

const seedAnswer=(rand,seat)=>({t:MSG.SEEDG,v:LOBBY_V,seat:seat==null?1:seat,g:SHA.nonce(rand)});

const seedReveal=(seedH,seat)=>({t:MSG.SEEDR,v:LOBBY_V,seat:seat==null?0:seat,h:seedH});



const deckReveal=(seat,deckSeed)=>({t:MSG.DECKR,v:LOBBY_V,seat,deckSeed});

function deckCommitMsg(rand,seat,board,pk){const deckSeed=SHA.nonce(rand);return{deckSeed,msg:{t:MSG.DECKC,v:LOBBY_V,seat,c:deckCommit(seat,deckSeed,board),...(pk?{pk}:{})}};}


const throwValue=(round,seat,pick)=> "throw|" + round + "|" + seat + "|" + pick;




function lineKeys(s,seat){const k=i=> SHA.sha256("dawnblade-line|" + i + "|" + s.seedH + "|" + s.seedG + "|" + s.deckCs.join("|"));return{mine:k(seat),theirs:k(1 - seat)};}

function draftKeys(s,seat){const k=i=> SHA.sha256("dawnblade-line|draft|" + i + "|" + s.salt.join("|"));return{mine:k(seat),theirs:k(1 - seat)};}
const draftWord=m=>({...m,v:LOBBY_V});
const newToken=()=> SHA.nonce().slice(0,24);
function throwSeal(seat,round,pick,rand){
const k=SHA.makeCommit(throwValue(round,seat,pick),rand);
return{seal:{t:MSG.THROW,v:LOBBY_V,seat,round,c:k.c},
open:{t:MSG.OPEN,v:LOBBY_V,seat,round,pick,nonce:k.nonce}};
}

const canOpen=(s,seat)=> !!s&&stepOf(s)==="throw"&&s.seals[0]!=null&&s.seals[1]!=null&&s.throws[seat]==null;
const seating=(seat,choice)=>({t:MSG.SEAT,v:LOBBY_V,seat,choice});


function sideboard(seat,gearIdx,cuts,rand,start){
const board=normBoard({gearIdx,cuts,start});
const k=SHA.makeCommit(boardValue(seat,board),rand);
return{board,seal:{t:MSG.BOARDC,v:LOBBY_V,seat,c:k.c},
open:{t:MSG.BOARD,v:LOBBY_V,seat,...copyBoard(board),nonce:k.nonce}};
}
const canOpenBoard=(s,seat)=> !!s&&stepOf(s)==="board"&&s.boardCs[0]!=null&&s.boardCs[1]!=null&&s.boards[seat]==null;




function waitingOn(s){
switch(stepOf(s)){
case "hero":return[s.heroes[0]==null?0:null,s.heroes[1]==null?1:null].filter(x=> x !=null);
case "throw":return[s.seals[0]==null?0:null,s.seals[1]==null?1:null].filter(x=> x !=null);
case "draft":return DR.waitingOn(s.draft);
case "seat":return s.winner==null?[]:[s.winner];
case "board":{
const unsealed=[0,1].filter(i=> s.boardCs[i]==null);
return unsealed.length?unsealed:[0,1].filter(i=> s.boards[i]==null);
}
case "seed":{
const who=s.lean?[0,1].filter(i=> s.deckCs[i]==null):[];
if(who.length)return who;
if(s.lean&&s.seedC !=null&&s.seedG !=null)return[s.judge?JUDGE:0];
return s.judge?(s.seedC==null?[JUDGE]:[0,1].filter(i=> s.seedGs[i]==null))
:[s.seedC==null?0:1];
}
default:return[];
}
}

return{LOBBY_V,JUDGE,MSG,STEPS,newLobby,stepOf,reduce,matchSpec,
waitingOn,hello,buildId,hero,throwSeal,throwValue,canOpen,seating,sideboard,canOpenBoard,
seedCommitMsg,seedAnswer,seedReveal,deckCommitMsg,deckCommit,deckReveal,lineKeys,draftKeys,draftWord,newToken,deckSeedOf,deckOpens,boardKey,
RECORD_V,leanRecord,recordSpec,chainStep,RANKED_RULES,RANKED_DRAFT,ranksTo,clockOf:HS.clockOf,PK_RE};
});
