
























































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./game.js"));
else root.DawnPriority=factory(root.DawnGame);
})(typeof self!=="undefined"?self:this,function(GM){


const PHASES=["start","action","end"];


const STEPS=["layer","attack","defend","reaction","damage","resolution","close"];




const other=i=> i===0?1:0;








function seat(g,first){
return{...g,firstPlayer:first,turnPlayer:first,priority:null,




attacker:null,
passed:[false,false],turn:1,round:1,phase:"start",step:"layer"};
}






const CLOSED_PHASES=["start","end"];





const CLOSED_STEPS=["close"];
const phaseGivesPriority=g=>
CLOSED_PHASES.indexOf(g.phase)< 0&&CLOSED_STEPS.indexOf(g.step)< 0;

const holder=g=>(g.over||g.priority==null)?null:g.priority;
const hasPriority=(g,i)=> !g.over&&g.priority !=null&&g.priority===i;
const allPassed=g=> !!(g.passed&&g.passed[0]&&g.passed[1]);


























const stackEmpty=g=> !(g.stack&&g.stack.length);







const queueEmpty=g=> !(g.queue&&g.queue.length);



const windowClosed=g=> allPassed(g)&&stackEmpty(g);







function passOutcome(g){
if(g.over||g.priority==null)return "hold";
if(!allPassed(g))return "hold";
return stackEmpty(g)?"advance":"resolve-layer";
}



const actionPhaseEnds=g=>
g.phase==="action"&&!g.chainOpen&&windowClosed(g);














function give(g,i){
if(!phaseGivesPriority(g))return{...g,priority:null,passed:[false,false]};
return{...g,priority:i,passed:[false,false]};
}


function reset(g){return give(g,g.turnPlayer);}












function pass(g){
if(g.over||g.priority==null)return g;
const passed=(g.passed||[false,false]).slice();
passed[g.priority]=true;
const o=other(g.priority);
return{...g,passed,priority:passed[o]?g.priority:o};
}





function speedAllowed(g,i){
if(g.over||g.priority !==i)return[];





if(windowClosed(g))return[];
if(g.step==="reaction"){



const atk=attackingPlayer(g);
if(i===atk)return["attack-reaction","instant"];








return GM.targetCanBeDefended(g.pend&&g.pend.target)?["defense-reaction","instant"]:["instant"];
}






if(g.step==="defend")return["instant"];










if(g.phase==="action"&&(g.step==="layer"||g.step==="resolution")&&i===g.turnPlayer)
return(g.stack||[]).length?["instant"]:["action","instant"];
return["instant"];
}
const canAct=(g,i)=> speedAllowed(g,i).length > 0;


const canDeclareDefenders=(g,i)=>
!g.over&&g.step==="defend"&&i===defendingPlayer(g);

const attackingPlayer=g=> g.attacker !=null?g.attacker:g.turnPlayer;
const defendingPlayer=g=> other(attackingPlayer(g));











function declareAttack(g,attacker){
const a=attacker !=null?attacker:g.turnPlayer;


return{...give({...g,attacker:a,chainOpen:true,step:"attack"},g.turnPlayer),step:"attack"};
}









function toDefend(g){return{...give(g,g.turnPlayer),step:"defend"};}






function toReaction(g){return{...give(g,g.turnPlayer),step:"reaction"};}


function toDamage(g){return{...give(g,g.turnPlayer),step:"damage"};}





function toResolution(g){return{...give(g,g.turnPlayer),step:"resolution"};}




function toClose(g){
return give({...g,step:"close"},g.turnPlayer);
}

function breakChain(g){
const hist=g.chain&&g.chain.length
?[{turn:g.turn,links:g.chain},...(g.chainHist||[])].slice(0,8)
:(g.chainHist||[]);




return reset({...g,chainOpen:false,chain:[],chainHist:hist,
attacker:null,boostChain:0,featured:null,step:"layer"});
}















function advance(g){
if(g.over)return g;


if(g.step !=="close"&&!windowClosed(g))return g;
switch(g.step){
case "attack":return toDefend(g);
case "defend":return toReaction(g);
case "reaction":return toDamage(g);
case "damage":return toResolution(g);


case "resolution":return queueEmpty(g)?toClose(g):{...give({...g,step:"attack"},g.turnPlayer),step:"attack"};

case "close":return breakChain(g);


default:return g;
}
}





function toPhase(g,phase){
let n={...g,phase};


if(phase==="action"&&n.sides){
const sides=n.sides.slice();
sides[n.turnPlayer]={...sides[n.turnPlayer],ap:1};
n={...n,sides};
}
return{...reset(n),step:phase==="action"?"layer":g.step};
}
















function endTurn(g){

const i=g.turnPlayer,nxt=other(i);
const sides=g.sides?g.sides.slice():null;
if(sides){
for(let s=0;s < sides.length;s++){
sides[s]={...sides[s],
wasted:(sides[s].wasted||0)+(sides[s].res||0),res:0,ap:0};
}
}
const wrapped=nxt===g.firstPlayer;
return{...g,...(sides?{sides}:{}),
turnPlayer:nxt,priority:null,passed:[false,false],
turn:(g.turn||1)+1,round:(g.round||1)+(wrapped?1:0),
phase:"start",step:"layer",attacker:null,chainOpen:false,chain:[]};
}





















function fromTrainer(t,foeFirst){
t=t||{};
let p=seat({},foeFirst?1:0);
if(t.over)return{...p,phase:"end",step:"layer",priority:null,
passed:[false,false],attacker:null};

if(t.mode==="block"){






p=toPhase({...p,turnPlayer:1},"action");
p=toDefend(declareAttack(p,1));



return t.bphase==="react"?pass(toReaction(p)):p;
}














if(t.mode==="foeturn")
return pass(toPhase({...p,turnPlayer:1},"action"));

p=toPhase({...p,turnPlayer:0},"action");
if(t.mode==="stack"){



return toReaction(toDefend(declareAttack(p,0)));
}






if(t.mode==="arsenal")return{...p,phase:"end",step:"layer",priority:null};










return t.chainOpen?{...p,step:"resolution"}:p;
}



const PRI_FIELDS=["phase","step","priority","passed","turnPlayer","firstPlayer","attacker"];





return{
PHASES,STEPS,CLOSED_PHASES,CLOSED_STEPS,other,PRI_FIELDS,fromTrainer,
seat,holder,hasPriority,allPassed,give,reset,pass,
stackEmpty,queueEmpty,windowClosed,passOutcome,actionPhaseEnds,
speedAllowed,canAct,canDeclareDefenders,
attackingPlayer,defendingPlayer,
declareAttack,toDefend,toReaction,toDamage,toResolution,
toClose,breakChain,advance,toPhase,endTurn
};
});
