





































(function(root,factory){
if(typeof module==="object"&&module.exports)
module.exports=factory(require("./parser.js"),require("./game.js"),require("./invariants.js"));
else root.DawnReport=factory(root.DawnParser,root.DawnGame,root.DawnInvariants);
})(typeof self!=="undefined"?self:this,function(PR,GM,IV){

const REPORT_V=3;
const REPORT_KINDS=["rules","ai","screen","other"];

const nm=c=> c?((c.name||"?")+(c.uid !=null?"#" + c.uid:"")):null;
const list=a=> Array.isArray(a)?a:[];





function seat(sd){
if(!sd)return null;
return{
name:sd.name,hero:sd.hero,heroKey:sd.heroKey,
hp:sd.hp,maxHp:sd.maxHp,int:sd.int,baseInt:sd.baseInt,
res:sd.res,ap:sd.ap,wasted:sd.wasted,askPitch:!!sd.askPitch,
shuf:sd.shuf?(sd.shuf.hidden?"hidden":"n" + sd.shuf.n):null,
counts:{deck:list(sd.deck).length,hand:list(sd.hand).length,grave:list(sd.grave).length,
pitch:list(sd.pitch).length,banish:list(sd.banish).length,soul:list(sd.soul).length,
board:list(sd.board).length,gear:list(sd.gear).length,arsenal:sd.arsenal?1:0},
hand:list(sd.hand).map(nm),
arsenal:nm(sd.arsenal),
board:list(sd.board).map(b=>((b.card&&b.card.name)||b.name||"?")
+(b.kind?" [" + b.kind + "]":"")+(b.life !=null?" life " + b.life:"")
+(b.spent?" (spent)":"")+(b.sd?" [dies:" + b.sd + "]":"")


+(b.owner !=null?" [stolen from seat " + b.owner + "]":"")),
gear:list(sd.gear).map(gr=> gr.name +(gr.destroyed?" (destroyed)":"")
+ " d" +(GM.gearDef?GM.gearDef(gr):(gr.curDef !=null?gr.curDef:gr.def))),
grave:list(sd.grave).map(c=> c.name +(c._gy !=null?" _gy" + c._gy:"")),
pitch:list(sd.pitch).map(c=> c.name + " p" +(c.pitch||0)),
soul:list(sd.soul).map(c=> c.name),
banish:list(sd.banish).map(c=> c.name),
counters:sd.counters,
blockH:list(sd.blockH).length,blockG:list(sd.blockG).length,
chainBlocked:sd.chainBlocked,
paySel:list(sd.paySel).length,




nextTurn:list(sd.nextTurn).map(e=> e&&(e.kind +(e.amt !=null?" " + e.amt:"")
+(e.ready?" (live)":" (armed)"))),
intimidated:list(sd.intimidated).map(c=> c.name),
status:{amp:sd.amp,ward:sd.ward,awd:sd.awd,wardTurn:sd.wardTurn,awdTurn:sd.awdTurn,
rune:PR.runeCount?PR.runeCount(sd):undefined,
auras:PR.auraCount?PR.auraCount(sd):undefined,
frailty:PR.frailtyCount?PR.frailtyCount(sd):undefined,arcShield:sd.arcShield,



frost:PR.frostCount?PR.frostCount(sd):undefined,
lifeLock:sd.lifeLock,marked:sd.marked,buffNext:sd.buffNext,buffQ:sd.buffQ,
dracNext:sd.dracNext,dracChain:sd.dracChain,dracCard:sd.dracCard,
atkBuff:sd.atkBuff,defMod:sd.defMod,gaNext:sd.gaNext,gaNextQ:sd.gaNextQ,costOff:sd.costOff,instantNextQ:sd.instantNextQ,defCapNext:sd.defCapNext,defActionBuff:sd.defActionBuff,wardNext:sd.wardNext,hitNext:sd.hitNext,ctrEnd:sd.ctrEnd,weaponUsed:sd.weaponUsed,heroTapped:sd.heroTapped},
hist:sd.hist
};
}





function build(g,ctx){
ctx=ctx||{};
g=g||{};
const sides=list(g.sides);
let invNow=[],invErr=null;



try{invNow=IV.check(g).map(v=> v.severity + " " + v.code + ": " + v.msg);}
catch(e){invErr=String((e&&e.message)||e);}

return{
_what:"Dawnblade bug report — open an issue or paste this to Claude.",
_v:REPORT_V,
note:ctx.note||"",


kind:REPORT_KINDS.includes(ctx.kind)?ctx.kind:null,
page:ctx.page||null,
client:ctx.client||null,
screen:ctx.screen||null,
at:new Date().toISOString(),
source:ctx.source||"trainer",
appVer:ctx.appVer,dataVer:ctx.dataVer,

rng:g.rng?{seed:g.rng.seed,s:g.rng.s,draws:g.rng.n}:null,
hero:ctx.hero,heroName:ctx.heroName,seating:ctx.seating,
mySeat:ctx.mySeat,table:ctx.table,

turn:g.turn,turnPlayer:g.turnPlayer,actor:g.actor,









machine:{lang:(ctx.source==="table"?"phase":"mode"),
mode:g.mode,bphase:g.bphase,incoming:g.incoming,
phase:g.phase,step:g.step,priority:g.priority,
passed:g.passed,arsenalFor:g.arsenalFor,pitchFor:g.pitchFor,endHold:g.endHold},





heroes:list(g.builds).map(b=>(b&&b.heroRec&&b.heroRec.n)
+(b&&b._brood?" (as an Agent; brood: " + b._brood.n + ")":"")

+(b&&b._face?" (traversed; other face: " + b._face.n + ")":"")),
chainOpen:g.chainOpen,
chain:list(g.chain).map(l=> l.n||l.label||l.k||"link"),
chainCards:list(g.chainCards).map(x=>(x.by !=null?"s" + x.by + " ":"")+ nm(x.card)),
stack:list(g.stack).map(l=> l.label||l.k),
pending:g.pending?{kind:g.pending.kind,seat:g.pending.seat,
card:g.pending.card&&g.pending.card.name,from:g.pending.from,need:g.pending.need}:null,
pend:g.pend?{card:g.pend.card&&g.pend.card.name,total:g.pend.total,
by:g.pend.by,target:g.pend.target}:null,
prompt:g.prompt?{tag:g.prompt.tag,side:g.prompt.side,src:g.prompt.src,
cards:list(g.prompt.cards).map(c=> c.name),sel:g.prompt.sel,choice:g.prompt.choice}:null,
promptQ:list(g.promptQ).map(p=> p.tag + ":" +(p.src||"")),
lastRoll:g.lastRoll,lastDmg:g.lastDmg,flags:g.flags,over:g.over,





turnMods:{costTax:g.costTax||0,deckFlip:g.deckFlip||null},

sides:sides.map(seat),


you:seat(sides[ctx.mySeat !=null?ctx.mySeat:0]),
opponent:seat(sides[ctx.mySeat !=null?1 - ctx.mySeat:1]),

invariantsNow:invNow,
invariantsError:invErr,
invariantsSeen:ctx.invariantsSeen||[],
net:ctx.net||null,


replay:ctx.replay||null,

hash:ctx.hash||null,

events:list(ctx.events).slice(-20),
feed:list(g.feed)
};
}




function fit(rep,max){
const size=r=> JSON.stringify(r).length;
if(!rep||size(rep)<=max)return rep;
const out=Object.assign({},rep,{trimmed:{feed:0,replay:false}});
let feed=list(rep.feed);
while(feed.length&&size(Object.assign(out,{feed}))> max){
const cut=Math.max(1,Math.ceil(feed.length / 4));
feed=feed.slice(cut);out.trimmed.feed +=cut;
}
out.feed=feed;
if(size(out)> max&&out.replay){out.replay=Object.assign({},out.replay,{actions:null});out.trimmed.replay=true;}
return out;
}

const text=(g,ctx)=> JSON.stringify(build(g,ctx),null,2);

const filename=(g,ctx)=> "dawnblade-bug-"
+((ctx&&ctx.hero)||(g&&g.sides&&g.sides[0]&&g.sides[0].heroKey)||"game")
+ "-t" +((g&&g.turn)||0)+ "-" + Date.now()+ ".json";

return{REPORT_V,REPORT_KINDS,build,text,filename,seat,fit};
});
