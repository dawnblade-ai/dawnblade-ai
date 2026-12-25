



























(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./rng.js"));
else root.DawnSides=factory(root.DawnRNG);
})(typeof self!=="undefined"?self:this,function(RNG){






const SIDE_FIELDS=[

"id","name","hero","heroKey",


"hp","maxHp","int","baseInt","intWas",

"deck","hand","arsenal","pitch","grave","banish","soul","board","gear",

"res","ap","wasted",

"shuf",

"counters","weaponUsed","heroTapped","buffNext","buffQ","atkBuff","defMod","gaNext","gaNextQ","costOff","instantNextQ","defCapNext","defActionBuff","wardNext","runeHitNext","hitNext","ctrEnd",






















"amp","ward","awd","wardTurn","awdTurn",







"arcShield","lifeLock","namedBuff","dracNext","dracChain","dracCard","marked",


"hist",



"blockH","blockG","blockRx","blockedHand","chainBlocked",

"intimidated",

"paySel",









"nextTurn",



"askPitch"
];






























































const freshHist=()=>({atk:0,non:0,arc:0,aura:0,made:0,booed:0,blue:0,red:0,trans:0,blueGY:0,atkNames:[],auraAtkNames:[],playTy:[],playNames:[],arcTaken:0,gyFirstKw:[],soulPut:[],madeNames:[],attacked:0,heroDmg:0,dmg:0,banPlay:0,runes:0,actNames:[],atkKws:[],atkTy:[]});

function makeSide(o){
o=o||{};
const hp=o.hp!=null?o.hp:20;
const int=o.int!=null?o.int:4;
return{
id:o.id!=null?o.id:0,
name:o.name||(o.id===1?"Opponent":"You"),
hero:o.hero||null,
heroKey:o.heroKey||null,
hp,maxHp:o.maxHp!=null?o.maxHp:hp,
int,baseInt:o.baseInt!=null?o.baseInt:int,intWas:null,
deck:o.deck||[],hand:o.hand||[],arsenal:o.arsenal!=null?o.arsenal:null,









pitch:[],grave:o.grave||[],banish:[],soul:[],board:o.board||[],gear:o.gear||[],

shuf:o.shuf||null,










res:0,ap:1,wasted:0,
counters:{},weaponUsed:{},heroTapped:false,buffNext:0,buffQ:[],atkBuff:[],defMod:[],gaNext:false,gaNextQ:[],costOff:[],instantNextQ:[],defCapNext:[],defActionBuff:0,wardNext:[],runeHitNext:0,hitNext:[],ctrEnd:[],
amp:0,ward:0,awd:0,wardTurn:0,awdTurn:0,





arcShield:0,lifeLock:false,namedBuff:null,dracNext:false,dracChain:false,dracCard:false,
marked:false,
hist:freshHist(),
nextTurn:[],
blockH:[],blockG:[],blockRx:[],blockedHand:0,chainBlocked:[],
intimidated:[],
paySel:[],
askPitch:!!o.askPitch
};
}










const P_MAP={};




const O_MAP={};













const NATIVE={0:SIDE_FIELDS.slice(),1:SIDE_FIELDS.slice()};


const GAME_KEYS=[
"turn","mode","bphase","pending","incoming",
"log","feed","flags","over","inspect",
"prompt","promptQ","revealed","lastRoll","boostOn",
"chain","chainHist","chainOpen","boostChain","stack","pend","featured",
"hitSeq","lastDmg",




"still",

"recap",

"lastLight",





"costTax",



"feedTo",







"deckFlip",




"actor",

















"builds",





"rng",












"phase","step","priority","passed","turnPlayer","firstPlayer","attacker",


"_opening"
];


const META=["id","name","hero","heroKey","maxHp","baseInt"];










function symmetryGap(){
const skip=new Set(META);
const owned=SIDE_FIELDS.filter(f=>!skip.has(f));
const nat=i=> new Set(NATIVE[i].filter(f=>!skip.has(f)));
const has=(map,i)=>{const s=nat(i);Object.values(map).forEach(f=>s.add(f));return s;};
const pHas=has(P_MAP,0),oHas=has(O_MAP,1);
return{
fields:owned.length,
player:owned.filter(f=>pHas.has(f)),
opponent:owned.filter(f=>oHas.has(f)),
missingForPlayer:owned.filter(f=>!pHas.has(f)),
missingForOpponent:owned.filter(f=>!oHas.has(f)),
nativeForPlayer:[...nat(0)],
nativeForOpponent:[...nat(1)],
flatRemaining:Object.keys(P_MAP).length + Object.keys(O_MAP).length
};
}


function makeGame(o){
o=o||{};
const sides=o.sides||[makeSide({id:0}),makeSide({id:1})];





const seated=sides.map(sd=> sd&&sd.ap?{...sd,ap:0}:sd);
return{
sides:seated,




firstPlayer:o.firstPlayer!=null?o.firstPlayer:0,
turnPlayer:o.firstPlayer!=null?o.firstPlayer:0,


actor:o.actor!=null?o.actor:(o.firstPlayer!=null?o.firstPlayer:0),



rng:o.rng||RNG.make(o.seed),




priority:null,
passed:[false,false],
turn:1,phase:"start",step:"layer",
mode:"act",bphase:"defend",pending:null,incoming:0,
chain:[],chainHist:[],chainOpen:false,boostChain:0,
stack:[],pend:null,featured:null,hitSeq:0,lastDmg:0,
log:[],feed:[],flags:{},over:null,still:null,inspect:false,
prompt:null,promptQ:[],revealed:null,lastRoll:null,boostOn:true
};
}

const other=i=> i===0?1:0;










const activeSide=g=> g.sides[g.turnPlayer];



function withSide(g,i,patch){
const sides=g.sides.slice();
sides[i]=typeof patch==="function"?patch(sides[i]):{...sides[i],...patch};
return{...g,sides};
}


function toSides(flat){
const p=makeSide({id:0}),o=makeSide({id:1});
const game=makeGame({sides:[p,o]});
const unmapped=[];
const seats=[p,o];
for(const k of Object.keys(flat)){

if(k==="sides"){
const src=Array.isArray(flat.sides)?flat.sides:[];
src.forEach((seat,i)=>{if(seats[i])Object.assign(seats[i],seat||{});});
continue;
}
if(P_MAP[k]!==undefined)p[P_MAP[k]]=flat[k];
else if(O_MAP[k]!==undefined)o[O_MAP[k]]=flat[k];
else if(GAME_KEYS.indexOf(k)>=0)game[k]=flat[k];
else unmapped.push(k);
}
game.sides=[p,o];
game._unmapped=unmapped;
return game;
}






function fromSides(game){
const flat={};
const[p,o]=game.sides;
for(const k of Object.keys(P_MAP))flat[k]=p[P_MAP[k]];
for(const k of Object.keys(O_MAP))flat[k]=o[O_MAP[k]];
for(const k of GAME_KEYS)if(k in game)flat[k]=game[k];


flat.sides=[p,o].map((seat,i)=>{
const out={};
for(const f of NATIVE[i])out[f]=seat[f];
return out;
});
return flat;
}

return{
SIDE_FIELDS,P_MAP,O_MAP,GAME_KEYS,NATIVE,META,
makeSide,makeGame,freshHist,symmetryGap,
toSides,fromSides,withSide,other,activeSide
};
});
