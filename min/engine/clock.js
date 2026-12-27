






























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./judge.js"),require("./priority.js"),require("./game.js"));
else root.DawnClock=factory(root.DawnJudge,root.DawnPriority,root.DawnGame);
})(typeof self !=="undefined"?self:this,function(J,P,GM){


const T={
FREE:2,
ROPE:{turn:75,block:45,other:30},
SHOW:15,
CANDLE:45,CANDLES:2,
CANDLE_TURNS:3,
DEFAULTS:3,
MATCH:15 * 60,
LIGHT:30,LIGHT_ROPE:15
};

const ROPES={
normal:{...T.ROPE,candle:T.CANDLE},
slow:{turn:120,block:75,other:45,candle:60},
fast:{turn:40,block:25,other:20,candle:20}
};

function allow(g){
const seat=J.waitingOn(g);
if(seat==null)return null;
if(g.pending||g.prompt||g.phase !=="action")return "other";
if(g.step==="layer"&&!g.chainOpen&&!(g.stack||[]).length&&seat===g.turnPlayer)return "turn";
if(g.step==="defend"&&seat===P.defendingPlayer(g)&&GM.targetCanBeDefended(g.pend&&g.pend.target))return "block";
return "other";
}


const SAME=["paySel","payCancel","defend","promptSel","promptChoose","promptDecline","promptTakeBack","promptMove"];

const UNPAID=["pay","split","xval","discost","soulcost","boardcost","abtarget"];
const goesOn=(a,after)=> SAME.indexOf(a.t)>=0||
!!(after.pending&&UNPAID.indexOf(after.pending.kind)>=0&&a.t !=="payConfirm");

function open(c,g){
const seat=J.waitingOn(g);
if(seat==null)return{...c,now:null};
const kind=allow(g),id=c.n + 1;
return{...c,n:id,now:{id,seat,kind,spent:0,left:c.light?T.LIGHT_ROPE:c.of[kind],
candle:false,more:false,played:false,light:c.light}};
}
function openClock(g,o){
o=o||{};
const rope=o.rope !==false,whole=o.match===true?T.MATCH:Number.isInteger(o.match)&&o.match > 0?o.match:0;
const seat=()=>({left:whole||null,candles:T.CANDLES,clean:0,defaults:0,used:0});
return open({v:2,n:0,rope,match:!!whole,cup:!!o.cup,light:false,of:{...(ROPES[o.rope]||ROPES.normal),match:whole},
turn:g.turn,turnPlayer:g.turnPlayer,seats:[seat(),seat()],now:null},g);
}

const withSeat=(c,i,o)=>({...c,seats:c.seats.map((s,k)=> k===i?{...s,...o}:s)});




function spend(c,secs){
let n=c.now;
secs=Number.isInteger(secs)&&secs > 0?secs:0;
if(!n||!secs)return c;
const me={...c.seats[n.seat]},foe=c.seats[1 - n.seat];
if(c.match&&!c.light&&foe.left >=T.LIGHT)secs=Math.min(secs,me.left);
n={...n};
let burnt=c.rope?0:secs,togo=c.rope?secs:0;
while(togo > 0&&n.left > 0){
const d=Math.min(togo,n.left);
n.left -=d;togo -=d;burnt +=d;
if(n.left===0&&me.candles > 0&&!n.light){me.candles--;me.clean=n.seat===c.turnPlayer?-1:0;
n.left=c.of.candle;n.candle=true;}
}
n.spent +=burnt;me.used +=burnt;
let light=c.light;
if(c.match&&!light){

if(foe.left < T.LIGHT){me.left=Math.max(me.left - burnt,T.LIGHT - 1);light=me.left < T.LIGHT;}
else me.left -=burnt;
}
return{...withSeat(c,n.seat,me),light,now:n};
}

function step(c,entry,after){
const seat=entry[0],a=entry[1]||{};
const mine=!!(c.now&&c.now.seat===seat);
if(mine){
c=spend(c,entry[2]);
if(entry[3]&&!c.now.played){
c={...c,now:{...c.now,played:true}};
if(!c.light)c=withSeat(c,seat,{defaults:c.seats[seat].defaults + 1});
}
}

if(after.turn !==c.turn){
const i=c.turnPlayer,s=c.seats[i];
if(s.candles < T.CANDLES){
const back=s.clean + 1 >=T.CANDLE_TURNS;
c=withSeat(c,i,{clean:back?0:s.clean + 1,candles:s.candles +(back?1:0)});
}
c={...c,turn:after.turn,turnPlayer:after.turnPlayer};
}
const next=J.waitingOn(after);

if(c.now&&next===c.now.seat&&(mine?goesOn(a,after):allow(after)===c.now.kind)){
if(after.pending&&!c.now.more)
c={...c,now:{...c.now,more:true,left:Math.max(c.now.left,c.now.light?T.LIGHT_ROPE:c.of.other)}};
return c;
}
return open(c,after);
}

function playEntry(g,c,entry,reduce){
const r=(reduce||J.reduce)(g,entry[1],entry[0]);
if(r.error)return{state:g,clock:c,error:r.error};
const clock=step(c,entry,r.state);
const state=clock.light&&!r.state.lastLight?J.lastLight(r.state,{cup:clock.cup}):r.state;
return{state,clock,error:null};
}
function foldLog(g,log,o){
let c=openClock(g,o);
for(let i=0;i <(log||[]).length;i++){
const r=playEntry(g,c,log[i]);
if(r.error)return{state:g,clock:c,error:r.error,at:i};
g=r.state;c=r.clock;
}
return{state:g,clock:c,error:null,at:null};
}

const seconds=(c,ms)=> c.now?Math.max(0,Math.floor((ms > 0?ms:0) / 1000)- T.FREE - c.now.spent):0;


function verdict(c){
const n=c.now;
if(!n)return null;
if(c.match&&!c.light&&c.seats[n.seat].left <=0)return "lost";
if(n.played)return "default";
if(c.rope&&n.left <=0)return !c.light&&c.seats[n.seat].defaults >=T.DEFAULTS - 1?"lost":"default";
return n.candle?"candle":null;
}
const burn=(c,ms)=> verdict(spend(c,seconds(c,ms)));


function most(c){
const n=c.now;if(!n)return 0;
const me=c.seats[n.seat],rope=c.rope?n.left +(c.light?0:me.candles * c.of.candle):Infinity;
return T.FREE + n.spent + Math.min(rope,c.match&&!c.light&&c.seats[1 - n.seat].left >=T.LIGHT?me.left:Infinity);
}








const eq=(x,y)=> JSON.stringify(x)===JSON.stringify(y);
function late(c,entry,g,whole){
const n=c.now,seat=entry[0],a=entry[1]||{};
if(!n||n.seat !==seat||!(c.rope||c.match)||a.t==="concede"||a.t==="timeout")return null;
const is=verdict(spend(c,entry[2])),out=is==="default"||is==="lost";
if(!entry[3])return out?"its time was gone before it was played":null;
if(is==="lost")return "a third default loses the game";
if(!out)return "the clock played it before the time was gone";
if(!g||(!whole&&(g.pending||g.prompt||g.phase !=="action")))return null;
const want=J.defaultFor(g,seat);
if(!want)return null;
const full=whole?J.seal(g,want,seat):want;
return Object.keys(want).every(k=> eq(want[k],a[k]))&&["cards","pitch"].every(k=> a[k]===undefined||eq(a[k],full[k]))?null:"the clock plays the plainest answer, and this is another";
}
function look(c,ms){
if(!c.now)return null;
const at=spend(c,seconds(c,ms)),n=at.now;
return{seat:n.seat,kind:n.kind,left:c.rope?n.left:null,burning:c.rope&&(n.candle||n.left <=T.SHOW),
candle:n.candle,candles:at.seats[n.seat].candles,match:at.seats.map(s=> s.left),light:at.light,is:verdict(at)};
}



function playDefault(g,c,secs){
const log=[];
if(!c.now)return{state:g,clock:c,log,error:null};
const id=c.now.id,seat=c.now.seat;
for(let i=0;i < 200&&c.now&&c.now.id===id&&!g.over;i++){
const a=J.defaultFor(g,seat);
if(!a)return{state:g,clock:c,log,error:"no default"};
const e=log.length?[seat,a,0,1]:[seat,a,secs||0,1];
const r=playEntry(g,c,e);
if(r.error)return{state:g,clock:c,log,error:r.error};
log.push(e);g=r.state;c=r.clock;
}
return{state:g,clock:c,log,error:c.now&&c.now.id===id&&!g.over?"the default went nowhere":null};
}

return{T,ROPES,allow,openClock,step,playEntry,foldLog,seconds,look,burn,most,late,playDefault};
});
