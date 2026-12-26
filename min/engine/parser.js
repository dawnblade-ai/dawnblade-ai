










(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory();
else root.DawnParser=factory();
})(typeof self!=="undefined"?self:this,function(){



const strMemo=f=>{const m=new Map();return s=>{if(typeof s !=="string")return f(s);
let r=m.get(s);if(r===undefined){r=f(s);if(m.size > 20000)m.clear();m.set(s,r);}return r;};};
const norm=strMemo(s=> s.toLowerCase().replace(/[^a-z0-9]+/g," ").trim());






const noopFeedText=why=> String(why==null?"":why)
.replace(/\s*\((?:[a-z]+[A-Z][\w]*|[A-Za-z_$][\w$]*\.[\w$.]+)(?:\s*[\/,]\s*(?:[a-z]+[A-Z][\w]*|[A-Za-z_$][\w$]*\.[\w$.]+|[a-z]+))*\)\s*$/,"");





const noopIsQuiet=why=> /^(?:printed keyword|a cost reduction|a condition on the ability|deckbuilding marker|hero-locked card|qualifier|ward \d|Revered is a static)/.test(String(why==null?"":why));
const isAttack=c=> /attack/i.test(c.tt)&& /action/i.test(c.tt)&&c.power!=null;
const isArrow=c=> /arrow/i.test(c.tt);

































const isWeapon=c=> !!(c&& /weapon/i.test(c.tt||"")
&&weaponCost(String(c.tx||"").replace(/"[^"]*"/g,"")));










const KW_VOCAB_SRC="crush|stealth|dominate|go again|piercing|intimidate|blade break|battleworn|temper|guardwell|phantasm|reprise|boost|ward|watery grave|blood debt";





















const KW_PREFIX=new Set(["lightning flow","solflare"]);














const COLOR_PITCH={red:1,yellow:2,blue:3};
const KW_VOCAB=new RegExp("^(?:" + KW_VOCAB_SRC + ")$","i");
const hasGA=c=>(c.kw||[]).some(k=>/go again/i.test(k))|| /\bgo again\b/i.test(c.tx||"");
const arcaneDmg=c=>{const m=(c.tx||"").match(/deals? (\d+) arcane damage/i);return m?+m[1]:null;};

const NWORD={a:1,an:1,one:1,two:2,three:3,four:4};
const num=w=> NWORD[w]||parseInt(w,10)||1;




const clean=strMemo(t=>(t||"").replace(/\*\*?/g,"").replace(/__?/g,"").replace(/\s+/g," ").trim());













const PROPER_NOUN= /^[A-Z][A-Za-z'\-]*(?: [A-Z][A-Za-z'\-]*)*$/;



const ORDINAL={first:1,second:2,third:3,fourth:4,fifth:5};




























































const DECL_OPS=new Set(["arcane","rune","costTax","pickPrompt"]);






















const SYNONYMS=[

[/\byou've\b/g,"you have"],
[/\bthey've\b/g,"they have"],
[/\byou'd\b/g,"you would"],








[/\bit's\b/g,"it is"],


[/\bthis card's\b/g,"this's"],
[/\bthis card\b/g,"this"],

[/\bor greater\b/g,"or more"],
[/\bface-up\b/g,"face up"],
[/\b(\d+)-sided die\b/g,"$1 sided die"],





[/\b(?:gains|has)(?=\s*\+\d+\s*\{[pdhi]\})/g,"gets"],
[/\b(?:gains|has) go again\b/g,"gets go again"]
];
const levelIdiom=c=> SYNONYMS.reduce((s,[re,to])=> s.replace(re,to),c);















































const PER_COUNT={
"{p}":{
"equipment defending it":"perEquipDef",
"time you have boosted this combat chain":"perBoost",
"attack that has hit this combat chain":"perChainHit",








"light card charged this way":"perChargedLight"
},
"{d}":{}
};











const DEF_PER={
"blue card you have pitched this turn":"bluePitched"
};


















const perCountKey=(tab,phrase)=>{
const k=String(phrase||"").trim();
return tab[k]||tab[k.replace(/^(\w+?)s\b/,"$1")]||null;
};



























function quotedText(txt){
const g=txt.match(/\band (["\u201c\u2018'])(.+?)\1/)||txt.match(/\band ["\u201c](.+?)["\u201d]/);
if(g)return g[2]!=null?g[2]:g[1];



















const d=txt.match(/(["\u201c])(.+?)["\u201d]/);
return d?d[2]:null;
}












function quotedRider(txt){
const q=quotedText(txt);
if(q==null)return null;































const parts=String(q).split(/\.\s+/).map(x=> x.trim().replace(/\.$/,"")).filter(Boolean);
if(parts.length > 2)return null;
if(parts.length===2){
if(!/^if (?:you|they) do,\s*/i.test(parts[1]))return null;
const head=classifyClause(parts[0]);
if(!(head&&head.status==="run"&&head.onHit&&head.ops.length))return null;
const tail=classifyClause(parts[1].replace(/^if (?:you|they) do,\s*/i,""));
if(!(tail&&tail.status==="run"&&tail.ops&&tail.ops.length))return null;



return{ops:head.ops,heroOnly:!!head.heroOnly,
condOnHit:tail.ops.map(op=>({cond:"way:took",op,heroOnly:!!head.heroOnly}))};
}
const sub=classifyClause(q);
if(!(sub&&sub.status==="run"&&sub.onHit&&sub.ops.length))return null;
return{ops:sub.ops,heroOnly:!!sub.heroOnly};
}

function quotedOnHit(txt){
const r=quotedRider(txt);
return r?r.ops:null;
}














function quotedStatic(txt){
const q=quotedText(txt);
if(q==null)return null;
const sub=classifyClause(q);
return sub&&sub.status==="run"&&sub.noDrx?{noDrx:sub.noDrx}:null;
}











function quotedAtkHero(txt){
const q=quotedText(txt);
if(q==null)return null;
const sub=classifyClause(q);
return sub&&sub.status==="run"&&sub.atkHero&&!sub.cond&&!sub.onHit
&&(sub.ops||[]).length?sub.ops:null;
}








const RX_FOE_TOP= /^put (.+) from their hand on top of their deck$/;
const RX_FOE_GY= /^banish target (.+) from an opposing hero'?s graveyard$/;
const RX_GY_DECK= /^put target (.+) from your graveyard on (?:the )?(top|bottom) of your deck$/;























const RX_GY_DECK2= /^put target (.+?) and target (.+?) from your graveyard on (?:the )?(top|bottom) of your deck in any order$/;
const RX_GY_HAND= /^(you may )?return (.+) from your graveyard to your hand$/;








const RX_BAN_PLAY= /^you may play target (.+) from your banished zone this turn$/;
const RX_RETRIEVE= /^(you may )?retrieve (.+) from your graveyard$/;


























const RX_DECK_SEARCH= /^(you may )?search your deck for (.+), (?:reveal it, put it into your hand|(put it into the arena)), then shuffle$/;

















const RX_SHUF_DRAW= /^shuffle any number of (.+) from your hand into your deck,? then (.+)$/;







const RX_DRAW_THEN= /^draw (a|an|one|two|three|\d+) cards?,? (?:and then|then|and) (.+)$/;









const RX_RUNE_MAKE= /create (a|an|one|two|three|\d+) runechants?/;


const RX_TOKEN_THEN_CTR= /^create an? (.+?) token, then if you control no other ([a-z]+) auras, put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on it$/;
const RX_TOKEN_TAIL= /^(?:under (?:their|the attacking hero'?s?|target hero'?s?) control|in .*\bexposed\b.* zones?|with (?:a|an|one|two|three|four|five|six|\d+) [a-z+{}0-9-]+ counters?)$/;
const RX_PUT_BACK= /^put (a|an|one|two|three|\d+) cards? from your hand on (?:the )?(top or bottom|bottom|top) of your deck$/;






























const CTR_KINDS={"steam":"steam","rust":"rust","aim":"aim","+1{p}":"pow","verse":"verse"};








const ARS_DESTROY_TYPES={"defense reaction":"dr","defence reaction":"dr"};
const CTR_WORDS={a:1,an:1,one:1,two:2,three:3,four:4,five:5,six:6};
const RX_CTR_PUT= /^put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on (.+)$/;



















function ctrSubject(raw){
const subj=String(raw||"").trim()
.replace(/\s+you control\b/i," ")
.replace(/^target\s+/i,"")
.replace(/\s+/g," ").trim();
const f=pickSubject(subj);
if(!f||!Object.keys(f).length)return null;
return f;
}







const RX_CTR_SPREAD= /^distribute (?:up to )?(a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? among any number of (.+)$/;






const RX_CTR_END= /^at the beginning of your end phase, remove all ([a-z+{}0-9-]+) counters from (.+)$/;










const HITNEXT_SUBJ={"an attack you control hits a hero":true,"you hit":false};

function classifyClause(raw){

const c=levelIdiom(clean(raw).toLowerCase().replace(/\.$/,"").replace(/^-\s*/,""));
if(!c)return null;
const R=(ops,extra)=> Object.assign({status:"run",ops},extra||{});
const NOOP=why=>({status:"noop",ops:[["noop",why]]});




const soulAnd=c.match(/^put (?:it|this card) into your (?:hero'?s? )?soul and (.+)$/);
if(soulAnd){
const sub=classifyClause(soulAnd[1]);
if(!sub||sub.status!=="run")return null;
return R([["soulSelf"],...sub.ops]);
}








if(/^if you are marked, you can't play this$/.test(c))
return NOOP("a play gate — a marked hero cannot play this (playIfOk)");
{const mk=c.match(/^if the attacking hero is marked, their next attack this turn gets -(\d+)\s*\{p\}$/);
if(mk)return R([["markedFoeNext",-mk[1]]]);}




if(/^the defending hero can't play cards from their banished zone until the end of their next turn$/.test(c))
return R([["foeNextTurn","noBanPlay",0]]);










const GATED=(payload,cond)=>{
const sub=classifyClause(payload);
if(!sub||sub.status!=="run")return null;
if(/\binstead\b/i.test(payload))sub.instead=true;
return Object.assign(sub,{cond});
};
















const CASED=clean(raw).replace(/\.$/,"").replace(/^-\s*/,"");
const cased=(rx,gi,fallback)=>{
const mm=CASED.match(new RegExp(rx.source,rx.flags.replace("i","")+ "i"));
return(mm&&mm[gi]!=null)?mm[gi]:fallback;
};
let m;
























if(/^(?:once per turn )?(?:action|instant)\s*[-—]/.test(c)){




if(weaponCost(raw))return NOOP("it attacks through its own ability — the cost is paid each time it attacks");
if(parseHeroPower(raw,true))return NOOP("an activated ability — used from its own button");
return null;
}













if(/^(?:once per turn )?(?:attack|defense) reaction\s*[-—]/.test(c))return null;

















if(m=c.match(/^if it has an arcane damage effect, instead it deals that much arcane damage plus (\d+)$/))
return R([["amp",+m[1]]]);






























if(m=c.match(/^(?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*(?:gets?|gains?|has)\s*["\u201c\u2018']/)){
const q0=attackQual(m[1],m[3]);
if(!q0)return null;
let full=Object.assign({},q0);
if(m[2]==="non-attack"){delete full.aac;full.nonAtk=true;}
else full.atk=true;
const ro=quotedRider(c);
if(!ro)return null;




const _r=ro.heroOnly?{onHitHero:ro.ops}:{onHit:ro.ops};
if(ro.condOnHit&&ro.condOnHit.length)_r.condOnHit=ro.condOnHit;
return R([["buffNext",0,full,_r]]);
}

if(/^when this is discarded at random, put it on the bottom of (?:its owner'?s?|your) deck$/.test(c))
return NOOP("it applies whenever this is discarded");
if(/^when you win a clash revealing this, deal \d+ damage to the other hero$/.test(c))
return NOOP("reveal payoff — fires if this is the card revealed on a winning clash");




















































if(m=c.match(/^equip an? ([a-z][a-z' -]*?) token$/))
return R([["equipTok",m[1].trim()]]);
if(m=c.match(/^if it is (red|yellow|blue), pitch it$/))
return R([["revColorPitch",COLOR_PITCH[m[1]]]]);
if(/^if you win, this gets \+\d+\s*\{d\}(?: until end of turn)?$/.test(c))
return NOOP("clash payoff — the defence step applies this to the clash's winner");


if(/^if a hero has more \{h\} than (?:any|each) other hero, they can'?t gain \{h\}$/.test(c))
return R([["lifeLock",1]]);



if(m=c.match(/^if (?:your hero|you) would be dealt arcane damage, prevent (\d+) (?:arcane damage that source would deal|of that damage)$/))
return R([["arcShield",+m[1]]]);



if(/^if you control (?:a|an) [a-z' -]+, this costs \{r\} less to play$/.test(c))
return NOOP("a cost reduction — taken off the price when it is played");
if(/^this costs \{r\} less to play for each runechant(?: token)? you control$/.test(c))
return NOOP("a cost reduction — taken off the price when it is played");





if(/^if the defending hero is marked, this costs (?:\{r\})+ less to play$/.test(c))
return NOOP("a cost reduction — taken off the price against a marked defending hero");


if(/^the winner creates? (?:a|an|\d+) [a-z' -]+ tokens?$/.test(c))
return NOOP("clash payoff — the clash block creates this for whoever wins");

























if(m=c.match(/^this'?s attacks? (?:gets?|gains?|has|have) (.+)$/)){
const tail=m[1].trim();
const ops=[];
const pm=tail.match(/^\+(\d+)\s*\{p\}(?:\s+and\s+go again)?$/);
if(pm){ops.push(["self",+pm[1]]);if(/go again/.test(tail))ops.push(["ga"]);}
else if(/^go again$/.test(tail))ops.push(["ga"]);

if(!ops.length)return null;
return R(ops,{wpnOnly:true});
}
























if(m=c.match(/^the (first|second|third|fourth|fifth) time this hits each turn, put an? \+(\d+)\s*\{p\} counter on it$/))
return R([["hitCounter",ORDINAL[m[1]],+m[2]]]);
if(/^at the beginning of your end phase, if this hasn'?t hit this turn, remove all \+\d+\s*\{p\} counters from it$/.test(c))
return R([["wipePowIfIdle"]]);


































if((m=c.match(/^if this has no ([a-z+{}0-9-]+) counters?, put (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? on (?:it|this)$/))
&&CTR_KINDS[m[1]]&&CTR_KINDS[m[3]]){
const cn=CTR_WORDS[m[2]]!=null?CTR_WORDS[m[2]]:parseInt(m[2],10);
if(cn > 0)return R([["ctrSrc",{kind:CTR_KINDS[m[3]],n:cn,label:m[3]}]],
{cond:"noCtr:" + CTR_KINDS[m[1]]});
}














if(/^until end of turn, if one or more cards would be put on top of a deck, instead (?:they'?re|they are) put on the bottom$/.test(c))
return R([["deckFlip",1]]);


















if(m=c.match(/^then (if [^,:]+[,:] ?.+)$/)){
const inner=classifyClause(cased(/^then (if [^,:]+[,:] ?.+)$/,1,m[1]));
if(!inner||inner.status !=="run"||inner.cond !=="fused"||inner.onHit)return null;
return Object.assign({},inner,{cond:"way:fused"});
}







if(m=c.match(/^deal arcane damage to (?:that hero|them) equal to the number of ([a-z][a-z' -]*?)s they control$/)){
const nm=cased(/^deal arcane damage to (?:that hero|them) equal to the number of ([A-Za-z][A-Za-z' -]*?)s they control$/i,1,m[1]);
return R([["arcaneCount",{name:nm.charAt(0).toUpperCase()+ nm.slice(1),side:"foe"}]]);
}








if(m=c.match(/^(?:if|when(?:ever)?|while) ([^,:]+)[,:] ?(.+)$/)){

















const cond=m[1],rest=classifyClause(cased(/^(?:if|when(?:ever)?|while) [^,:]+[,:] ?(.+)$/,1,m[2]));
if(!rest)return null;




if(rest.status!=="run")return rest;




if(/\binstead\b/i.test(m[2]))rest.instead=true;











if(/\battacks?\s+a\s+hero\b/.test(cond))rest.atkHero=true;











if(/^when/.test(m[0])&& /^this attacks$/.test(cond.trim()))rest.onAtk=true;






if(/\b(?:put|turned)\b/.test(cond)&& /\barsenal\b/.test(cond)&& /face.?up/.test(cond))







return Object.assign(rest,{arsUp:true,arsUpTurn:/\bturned\b/.test(cond)});
















if(/\bputs? this face.?up\b/.test(cond)&& /\bfrom your deck\b/.test(cond))
return Object.assign(rest,{deckUp:true});



























if(/\bleaves the arena\b/.test(cond)){

































return Object.assign(rest, /\benters?\b/.test(cond)?{onLeave:true,onEnter:true}:{onLeave:true});
}









if(/^this dies$/.test(cond))return Object.assign(rest,{onDeath:true});





















if(/^this is charged to your (?:hero'?s? )?soul$/.test(cond.trim()))
return Object.assign(rest,{onChargeSoul:true});
if(/^this hits a marked hero$/.test(cond))return Object.assign(rest,{cond:"marked",onHit:true,heroOnly:true});








































if(/\bhits?\b/.test(cond)){
if(!/^(?:this|it)\b/.test(cond))return null;





const _both= /^when/.test(m[0])&& /^this attacks or hits$/.test(cond.trim());
return Object.assign(rest,{onHit:true,heroOnly: /\bhits?\s+(?:a\s+)?(?:marked\s+)?hero\b|\bhits?\s+them\b/.test(cond)},
_both?{alsoAtk:true}:{});
}





if(/^there are no cards in your (?:hero'?s? )?soul$/.test(cond))return Object.assign(rest,{cond:"soulEmpty"});
if(/another attack action card this turn/.test(cond))return Object.assign(rest,{cond:"atk"});
if(/another non-attack action card this turn/.test(cond))return Object.assign(rest,{cond:"non"});
if(/6 or more \{p\}[^.]*pitch zone/.test(cond))return Object.assign(rest,{cond:"pitch6"});
if(/defended by fewer than 2 non-equipment/.test(cond))return Object.assign(rest,{cond:"defLt2"});











if(/6 or more \{p\}[^.]*discard/.test(cond)&& /this way|that cost|as an additional cost/.test(cond))
return Object.assign(rest,{cond:"discard6way"});
















if(/^damage is dealt this way$/.test(cond))return Object.assign(rest,{cond:"way:dealt"});
if(m=cond.match(/^an? (yellow|blue|red) card is discarded this way$/))
return Object.assign(rest,{cond:"way:discardPitch" + COLOR_PITCH[m[1]]});
if(/6 or more \{p\}[^.]*discard/.test(cond))return Object.assign(rest,{cond:"discard6"});











if(/discarded a card with 6 or more \{p\} this turn/.test(cond))
return Object.assign(rest,{cond:"discard6"});
if(/^you attack with /.test(cond))return rest;













if(/^this enters the arena/.test(cond))return rest;










if(/^(?:this is played|you play this|this attacks(?: a hero)?)$/.test(cond))return rest;



if(/^this defends(?: an attack)?$/.test(cond))return Object.assign(rest,{onDef:true});














if(/^this defends an attack with go again$/.test(cond))
return Object.assign(rest,{cond:"defGA"});
if(/^this defends an attack with \{p\} greater than its base$/.test(cond))
return Object.assign(rest,{cond:"defPumped"});








if(/^this attacks or defends$/.test(cond))return Object.assign(rest,{alsoDef:true});


if(/(?:is|was) played during an opponent'?s? turn/.test(cond))return Object.assign(rest,{cond:"foeTurn"});

if(/you have dealt arcane damage this turn/.test(cond))return Object.assign(rest,{cond:"arcDealt"});






if(/you have been dealt arcane damage this turn/.test(cond))return Object.assign(rest,{cond:"arcTakenTurn"});


if(/you'?(?:ve| have) played or created an aura this turn/.test(cond))return Object.assign(rest,{cond:"auraTurn"});
if(/you'?(?:ve| have) created a card this turn/.test(cond))return Object.assign(rest,{cond:"madeCard"});

if(/you'?(?:ve| have) been booed this turn/.test(cond))return Object.assign(rest,{cond:"booed"});

























if(m=cond.match(/^you'?(?:ve| have) played an? ([a-z]+) card this turn$/))
return Object.assign(rest,{cond:"playedCls:"+m[1]});
if(/you'?(?:ve| have) pitched a blue card this turn/.test(cond))return Object.assign(rest,{cond:"pitchBlue1"});
if(/you'?(?:ve| have) played another blue card this turn/.test(cond))return Object.assign(rest,{cond:"blue"});
if(/you'?(?:ve| have) played another red card this turn/.test(cond))return Object.assign(rest,{cond:"red"});
if(/you'?(?:ve| have) transcended this turn/.test(cond))return Object.assign(rest,{cond:"transcended"});


if(/^(?:this was |it was |this is )?played from (?:your )?arsenal/.test(cond)
|| /^this was played from arsenal/.test(cond))return Object.assign(rest,{cond:"arsenal"});

if(/you have less \{h\} than (?:an|the) opposing hero/.test(cond))return Object.assign(rest,{cond:"lifeLt"});
if(/you have more \{h\} than (?:them|an opposing hero)/.test(cond))return Object.assign(rest,{cond:"lifeGt"});


if(m=cond.match(/you control (\d+) or more draconic chain links/))return Object.assign(rest,{cond:"drac"+m[1]});
if(/^this is attacking a marked hero/.test(cond)|| /the defending hero is marked/.test(cond))
return Object.assign(rest,{cond:"marked"});

















if(/^this attacks a marked hero$/.test(cond))
return Object.assign(rest,{cond:"marked",atkHero:true});




if(/^this has an aim counter$/.test(cond))return Object.assign(rest,{cond:"aim"});
if(m=cond.match(/^you control (\d+) or more auras$/))return Object.assign(rest,{cond:"auras"+m[1]});
if(/^you have a card in your arsenal$/.test(cond))return Object.assign(rest,{cond:"hasArsenal"});
if(/^you control a seismic surge token$/.test(cond))return Object.assign(rest,{cond:"seismic"});



if(/^you control an aura of suspense$/.test(cond))return Object.assign(rest,{cond:"suspenseAura"});























if(/^you control (?:a|an) [a-z][a-z' -]*$/.test(cond)){
const nm=cased(/you control (?:a|an) ([^,.]+?)(?:,|\.|$)/,1,null);
if(nm&&PROPER_NOUN.test(nm))
return Object.assign(rest,{cond:"board:"+nm.toLowerCase()});
}


if(m=cond.match(/^there is a card with cost (\d+) or more in your pitch zone$/))
return Object.assign(rest,{cond:"pitchCost"+m[1]});
if(/^an ally has been put into your graveyard this turn$/.test(cond))
return Object.assign(rest,{cond:"allyDied"});
if(/^you have attacked with a weapon this turn$/.test(cond))
return Object.assign(rest,{cond:"weaponSwung"});
if(/^this is defended by fewer than 2 cards$/.test(cond))
return Object.assign(rest,{cond:"defLt2any"});














if(/^it is defended by an attack action card$/.test(cond))
return Object.assign(rest,{cond:"defAtkAction"});
if(/^you'?(?:ve| have) dealt damage this turn$/.test(cond))
return Object.assign(rest,{cond:"dealtDmg"});









if(/^you'?(?:ve| have) dealt damage to the defending hero this turn$/.test(cond))
return Object.assign(rest,{cond:"dealtHero"});



if(/^you'?(?:ve| have) played a card from your banished zone this turn$/.test(cond))
return Object.assign(rest,{cond:"banPlayed"});



















if(/^this(?: has|'s) \{p\} (?:is )?greater than its base$/.test(cond))
return Object.assign(rest,{cond:"pumped"});















if(/^it is draconic$/.test(cond))return Object.assign(rest,{cond:"isDraconic"});

if(/^there is a card in your pitch zone with \{p\} greater than this'?s? base \{p\}$/.test(cond))
return Object.assign(rest,{cond:"pitchOverBase"});















if(m=cond.match(/^you'?(?:ve| have) attacked with a ([a-z' -]+) this turn$/))
return Object.assign(rest,{cond:"atkNamed:"+m[1].trim()});
if(m=cond.match(/^you'?(?:ve| have) hit (\d+) or more times this combat chain$/))
return Object.assign(rest,{cond:"hit"+m[1]});







if(/you'?(?:ve| have) charged this turn/.test(cond))return Object.assign(rest,{cond:"charged"});
if(m=cond.match(/^an? (red|yellow|blue) card (?:is|was) charged this way$/))
return Object.assign(rest,{cond:"chargedPitch" + COLOR_PITCH[m[1]]});








if(/^(?:this|it) was fused and deals damage to a hero$/.test(cond))
return Object.assign(rest,{cond:"fused",onHit:true});
if(/^(?:this|it) was fused$/.test(cond))return Object.assign(rest,{cond:"fused"});
return null;
}






















if(m=c.match(/^(?:this|it) (?:gains?|gets|has) ["“'](.+)["”']$/)){
const inner=classifyClause(m[1]);
return(inner&&inner.status==="run")?inner:null;
}
if(/^go again$/.test(c))return R([["ga"]]);





if(/^reload$/.test(c))return R([["reload"]]);





if(/^(?:this|it) (?:gains?|gets?|has) go again(?: this turn)?$/.test(c))return R([["ga"]]);














if(/^the attack (?:gains?|gets?|has) go again(?: this turn)?$/.test(c))return R([["ga"]]);





if(/^(?:boost|battleworn|temper|guardwell|blade break|crush)$/.test(c))return NOOP("printed keyword — applied by the rules when the card is used");






if(/^usurp$/.test(c))return NOOP("printed keyword — as it is played, its owner destroys a Runechant if they have one, and if they do it gets +2 power");






if(/^blood debt$/.test(c))return NOOP("printed keyword — while this sits in its owner's banished zone, they lose 1 life at the beginning of each of their end phases");









if(/^heave \d+$/.test(c))return NOOP("printed keyword — offered at the arsenal step, when the card can be heaved (heaveOffer)");









if(/^(?:arcane barrier|spellvoid)(?: \d+| x)?$/.test(c))return NOOP("live — paid at the moment arcane damage is dealt (arcaneSoaks)");








if(/^inertia$/.test(c))return NOOP("live — a hand wipe at the beginning of its controller's end phase (resolveInertia)");
if(/^watery grave$/.test(c))return NOOP("a hero ability lets it be played from the graveyard");

















if(/^ephemeral$/.test(c))return NOOP("live — if it would be put into a graveyard, it ceases to exist instead");



if(/^reprise$/.test(c))return NOOP("qualifier — the payload clause below carries the condition");





if(m=c.match(/^reprise\s*[-—]\s*if the defending hero has defended with a card from their hand this chain link, (.+)$/))
return GATED(m[1],"reprise");










if(m=c.match(/^high tide\s*[-—]\s*if there are (\d+) or more blue cards in your pitch zone,\s*(.+)$/i))
return GATED(m[2],"pitchBlue"+m[1]);










if(m=c.match(/^surge\s*[-—]\s*if this deals more than (\d+) damage,\s*(.+)$/i))
return GATED(m[2],"way:dealtOver"+m[1]);





























































if(m=c.match(/^the first card with ([a-z' ]+?) you play from your graveyard each turn gets go again$/)){
const kwName=m[1].trim();
if(!KW_VOCAB.test(kwName))return null;
return R([["noop","a standing ability — it applies when its controller plays that card from the graveyard"]],{gyFirstGa:kwName});
}



if(m=c.match(/^quickstrike\s*[-—]\s*if this (?:gets|has) go again,\s*(.+)$/i))
return GATED(m[1],"hasGa");



if(m=c.match(/^rupture\s*[-—]\s*if (?:this|[a-z' ]+) is played as chain link (\d+) or higher,\s*(.+)$/i))
return GATED(m[2],"chainLinkGe"+m[1]);








































if(m=c.match(/^([a-z][a-z' ]{2,20}?)\s*[-—]\s+(.+)$/)){
if(KW_PREFIX.has(m[1].trim())){
const inner=classifyClause(m[2]);
return inner||null;
}
}


















if(/^(?:once per turn, )?when you [a-z ]+, remove (?:a|an|one|two|three|four|five|six|\d+) [a-z+{}0-9-]+ counters? from (?:this|it)\b/.test(c))
return null;







if(/^legendary$/.test(c))return NOOP("deckbuilding marker — one copy per deck");
if(/^unlimited$/.test(c))return NOOP("deckbuilding marker — any number of copies per deck");







if(/^[a-z]+(?:(?:, ?| and\/or | and )[a-z]+)* fusion$/.test(c))return NOOP("additional cost — enforced when played (Fusion)");






if(/^stealth$/.test(c))return NOOP("qualifier only — other cards check an attack for it");
















if(/^cloaked$/.test(c))return NOOP("this is equipped face-down, and its own ability pays to turn it up");











if(/^crank$/.test(c))return NOOP("offered as this enters the arena — a counter for an action point");













if(/^meld$/.test(c))return NOOP("declared when the card is played — one half, the other, or both");


if(/^\/\/$/.test(c))return NOOP("the cut between a split card's two halves");












if(/^choose \d+;?$/.test(c))return NOOP("a choice of the modes printed below");




if(/^suspense$/.test(c))return NOOP("qualifier only — tags this as an aura of Suspense for cards that check the board");












if(/^spectra$/.test(c))return NOOP("static — this can be attacked, and it is destroyed when an attack targets it (the attack is then cleared)");
if(/^phantasm$/.test(c))return NOOP("drawback — a non-Illusionist attack action card with 6 or more power destroys this attack (checked when defenders are declared)");


if(/^the crowd boos (?:you|each reviled hero)$/.test(c))return R([["boo",1]]);
if(/^the crowd cheers each revered hero$/.test(c))return NOOP("Revered is a static talent — nothing to resolve");
if(/^(?:mark|marked)$/.test(c))return NOOP("qualifier only — marking is a state other cards read");




if(/^[a-z' ]+ specialization$/.test(c))return NOOP("hero-locked card — deckbuilding marker");



























if(m=c.match(/^crush\s*[-—]\s*when this deals (\d+) or more damage to a hero, (.+?)\.?$/)){




const sub=classifyClause(m[2]);
if(!sub||sub.status !=="run"||!sub.ops.length)return null;
return R([["crushRider",+m[1],sub.ops]]);
}




















if(m=c.match(/^their first attack during their next turn gets -(\d+)\{p\}$/))
return R([["foeNextTurn","firstAtkMinus",+m[1]]]);
if(/^their first action during their next turn costs an additional \{r\} to play or activate$/.test(c))
return R([["foeNextTurn","firstActionTax",1]]);








if(/^attack action cards they control can'?t gain \{p\} during their next action phase$/.test(c))
return R([["foeNextTurn","noPump",0]]);




if(m=c.match(/^they can'?t play attack action cards with (\d+) or less base \{p\} during their next action phase$/))
return R([["foeNextTurn","noSmallAtk",+m[1]]]);











if(/^until the end of their next turn, the base \{p\} and \{d\} of attack action cards they control are halved, rounded up$/.test(c))
return R([["foeNextTurn","halveBase",0]]);

if(/^they put a card from their hand on top of their deck$/.test(c))
return R([["foeHandToDeck",1]]);
if(m=c.match(/^put a -(\d+)\{d\} counter on (?:target |an )?equipment they control$/))
return R([["foeGearDef",-(+m[1])]]);











if(/^\{u\} an ally they control, then steal it until the end of this action phase$/.test(c))
return R([["stealAlly",1]]);
if(/^destroy a card in their arsenal$/.test(c))
return R([["foeArsDestroy",1]]);





















































if(m=c.match(/^you may turn a card in their arsenal face up, then destroy an? (.+?) in their arsenal$/)){
const kind=ARS_DESTROY_TYPES[m[1]];
if(!kind)return null;
return R([["mayOffer",{
label:"Turn their arsenal card face up, then destroy a " + m[1],
ops:[["foeArsUp",1],["foeArsDestroy",1,kind]]}]]);
}














if(/^(?:they )?banish a card in their arsenal$/.test(c))
return R([["foeArsBanish",1]]);





if(/^destroy the top card of their deck$/.test(c))
return R([["foeDeckDestroy",1]]);
if(/^put a card from their arsenal on the bottom of (?:its owner'?s|their) deck$/.test(c))
return R([["foeArsBottom",1]]);
if(/^put all cards in all arsenals on the bottom of (?:their owner'?s|its owner'?s) decks?$/.test(c))
return R([["allArsBottom",1]]);
if(m=c.match(/^destroy an? ([a-z' -]+?) token they control$/))
return R([["destroyFoeToken",m[1].trim()]]);
if(/^as an additional cost/.test(c))return NOOP("additional cost — enforced when played");

















if(m=c.match(/^(?:this(?: attack)?|it) gets \+(\d+)\s*(\{p\}|\{d\}) for each (.+?)\.?$/)){
const _pk=perCountKey(PER_COUNT[m[2]]||{},m[3]);
if(!_pk)return null;
return R([[_pk,+m[1]]]);
}
if(m=c.match(/(?:target )?defending card (?:gains?|gets?) \+(\d+)\s*(?:\{d\}|defense)/))return R([["defBuff",+m[1]]]);






if(m=c.match(/^(?:this|it) (?:gains?|gets?) \+(\d+)\s*(?:\{d\}|defense) and "?when the combat chain closes, destroy (?:this|it)\.?"?$/))return R([["defBuff",+m[1]],["breakAtClose"]]);
if(m=c.match(/(?:^|this |it )(?:gains?|gets?|has) \+(\d+)\s*(?:\{d\}|defense)/))return R([["defBuff",+m[1]]]);


if(m=c.match(/(?:target )?attack(?:ing card)? (?:gets?|gains?) -(\d+)\s*(?:\{p\}|power)/))
return R([/^target /.test(m[0])?["atkMinus",+m[1],{target:true}]:["atkMinus",+m[1]]]);












































if(m=c.match(/^target ([^.]*?)\battack\b([^.]*?) (?:gets?|gains?|has) \+(\d+)\s*(?:\{p\}|power)(?: and (go again|piercing \d+))?/)){









const q1=attackQual(m[1],m[2]);
if(q1===false)return null;
const rider=quotedOnHit(c);




const ops=[["self",+m[3],q1]];





if(m[4]==="go again")ops.push(["ga",1,q1]);
else if(m[4])ops.push(["piercing",+m[4].match(/\d+/)[0],q1]);
return rider?R(ops,{riderOnHit:rider}):R(ops);
}


























if(m=c.match(/^(?:this|it) (?:gets?|gains?|has) piercing (\d+)$/))
return R([["piercing",+m[1]]]);






if(m=c.match(/^target (.*?\battack\b.*?) or (.*?\battack\b.*?) (?:gets?|gains?) go again$/)){
const alt=s=>{const a=s.match(/^(.*?)\battack\b(.*)$/);return a?attackQual(a[1],a[2]):false;};
const qs=[alt(m[1]),alt(m[2])];
if(qs.some(q=> !q))return null;
return R([["ga",1,{any:qs}]]);
}

if(m=c.match(/^target ([^.]*?)\battack\b([^.]*?) (?:gets?|gains?) go again$/)){
const q2=attackQual(m[1],m[2]);
if(q2===false)return null;
return R([["ga",1,q2]]);
}



if(m=c.match(/^(?:they|the defending hero|target hero) loses? (\d+)\s*\{h\}$/))return R([["loseLife",+m[1]]]);










if(m=c.match(/^it deals (\d+) damage to you unless you pay ((?:\{r\})+|\d+)$/))
return R([["selfPayOr",rCost(m[2]),[["dmgSelf",+m[1]]]]]);








if(/^attack action cards you'?(?:ve| have) played from arsenal and your weapon attacks get -1\{p\}$/.test(c))
return NOOP("frailty's debuff — it applies as an attack is declared (frailtyCount)");

if(m=c.match(/^(?:this|it) gets -(\d+)\s*\{p\}$/))return R([["atkMinus",+m[1]]]);





if(m=c.match(/^(?:this|it) gets -(\d+)\s*\{p\} unless you pay ((?:\{r\})+|\d+)$/)){
const cost= /^\d+$/.test(m[2])?+m[2]:(m[2].match(/\{r\}/g)||[]).length;
return R([["payOrLose",+m[1],cost]]);
}

















if(SPELLVOID_X.test(c))
return NOOP("X is the number of chain links its wearer controls, counted when the arcane damage is dealt");








if(m=c.match(/^at the beginning of your end phase, if this has (\d+) or more rust counters(?: on it)?, destroy it$/))
return R([["rustDestroy",+m[1]]]);









if(m=c.match(/^each opponent destroys an aura(?: permanent)? they control$/))
return R([["foeDestroyAura",1]]);

if(/^target opponent reveals their hand$/.test(c))return R([["foeReveal",1]]);

if(m=c.match(/^cards cost \{r\} more to play this turn$/))return R([["costTax",1]]);






if(/^dominate$/.test(c))return NOOP("a defence restriction — it applies when this attacks");
if(/^intimidate$/.test(c))return NOOP("it fires when this attacks — a card is banished from their hand for the turn");








if(/(?:they|the defending hero|target hero|defending hero|opponent) discards? a card unless (?:they|he|she) reveals? a card from (?:their|his|her) hand with \{p\} greater than the damage dealt/.test(c))
return R([["foeDiscardUnlessReveal",1]]);
























if(m=c.match(/(?:they|the defending hero|target hero|defending hero|opponent) discards? a card unless (?:they|he|she) pays? ((?:\{r\})+|\d+)/))
return R([["payOr",rCost(m[1]),[["selfDiscard",1]]]]);
if(/(?:they|the defending hero|target hero|defending hero|opponent|each opponent) discards?/.test(c))return R([["foeDiscard",1]]);

if(/(?:they|the defending hero|target hero|defending hero|opponent|each opponent) banish(?:es)? a card from (?:their|his|her) hand/.test(c))
return R([["foeBanish",1]]);







































if(m=c.match(/^the next time ([^,]*\bhits?\b[^,]*) this turn, (.+)$/)){
























const heroOnly=HITNEXT_SUBJ[m[1]];
if(heroOnly===undefined)return null;
const sub=classifyClause(m[2]);
if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length||sub.cond)return null;
return R([["hitNext",sub.ops,heroOnly]]);
}




















if(m=c.match(/^ward (\d+)/))
return NOOP("ward " + m[1]+ " — it destroys itself to prevent that much damage to its controller");












if(m=c.match(/prevent (?:the next )?(\d+) (?:points? of |of )?(arcane )?(?:that )?damage/)){
const win= /\bthis turn\b/.test(c)?{until:"turn"}:null;






if(win&& /^the next time you would be dealt damage\b/.test(c))win.next=true;
return R([[m[2]?"awd":"ward",+m[1],...(win?[win]:[])]]);
}




if(m=c.match(/(?:next card you play this turn with an (?:effect that deals arcane damage|arcane damage effect), instead deals|(?:effect that deals arcane damage|arcane damage effect), instead (?:that effect|it) deals) that much arcane damage plus (\d+)/))
return R([["amp",+m[1]]]);













if(m=c.match(/^(?:your|the) next([^.]*?)\battack\b([^.]*?) costs? ((?:\{r\})+|\d+) less to play$/)){
const q=attackQual(m[1],m[2]);
if(q===false)return null;
const amt= /^\d+$/.test(m[3])?+m[3]:(m[3].match(/\{r\}/g)||[]).length;
return R([["costOff",amt,q]]);
}























if(m=c.match(/^at the (?:beginning|start) of your (action phase|turn|end phase), destroy (?:this|it) unless you remove (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? from (?:it|this)$/)){
const kind=CTR_KINDS[m[3]];
const cn=CTR_WORDS[m[2]]!=null?CTR_WORDS[m[2]]:parseInt(m[2],10);
if(kind&&cn > 0)
return R([["selfDestruct",m[1]==="end phase"?"end":"turn",{kind,n:cn}]]);
}

if(/^at the (?:beginning|start) of your (?:action phase|turn), destroy this$/.test(c))
return R([["selfDestruct","turn"]]);
if(/^at the beginning of your end phase, destroy this$/.test(c))
return R([["selfDestruct","end"]]);












if(m=c.match(/^at the beginning of your end phase, if you haven'?t (.+) this turn, destroy (?:this|it)$/)){
const spare=m[1].split(/\s+or\s+/).map(alt=>{
let a;
if(/^created an? this token$/.test(alt))return{made:"self"};
if(a=alt.match(/^played an? ([a-z]+) card$/))return{playedCls:a[1]};
return null;
});
if(spare.length&&spare.every(Boolean))return R([["selfDestruct","end",{spare}]]);
}
























if(m=c.match(/^at the (?:beginning|start) of your (action phase|turn|end phase), destroy (?:this|it)(?:, then |,? and )(.+)$/)){
const rest=classifyClause(m[2]);
if(!rest||!rest.ops||!rest.ops.length)return null;
if(rest.ops.some(o=>o[0]==="noop"))return null;
return R([["selfDestruct",m[1]==="end phase"?"end":"turn"],...rest.ops]);
}






if(m=c.match(/^(?:this|it) (?:gets|gains|has) (dominate|intimidate|overpower|crush|phantasm)$/))
return R([["gainKw",m[1]]]);



if(m=c.match(/deals? (\d+) arcane damage to any target/))return R([["arcane",+m[1],"any"]]);
if(m=c.match(/deals? (\d+) arcane damage/))return R([["arcane",+m[1]]]);














if(m=c.match(/(deals?) (\d+) damage to (?:any target|target hero|them|the other hero|the defending hero)/)){
const subj=c.slice(0,m.index).trim();
if(m[1]==="deals"&&!/\b(this|it)$/.test(subj))return null;
return R([["dmg",+m[2]]]);
}












if(m=c.match(RX_PUT_BACK)){
const k=num(m[1]);
const one=k===1?"a card":k + " cards";
const pick=to=>["pickPrompt",{zone:"hand",to,filter:{},min:k,max:k,
title:`Put ${one} from your hand on the ${to==="deckTop"?"top":"bottom"} of your deck`,
hint:to==="deckTop"?"It is the next card you draw.":"It goes under everything else."}];
if(m[2]==="top or bottom")return R([["modalPrompt",{
title:`Top or bottom of your deck?`,
hint:`Then choose ${one} from your hand to put there.`,
options:[{label:`Put ${one} from your hand on top of your deck`,ops:[pick("deckTop")]},
{label:`Put ${one} from your hand on the bottom of your deck`,ops:[pick("deckBottom")]}]}]]);
return R([pick(m[2]==="top"?"deckTop":"deckBottom")]);
}



















if(m=c.match(/draws? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)discards? (a|an|one|two|three|\d+) (?:cards? at )?random(?: cards?)?/))
return R([["draw",num(m[1])],["discardRandom",num(m[2])]]);
if(m=c.match(/^discards? (a|an|one|two|three|\d+) random cards?$/))return R([["discardRandom",num(m[1])]]);
















if(m=c.match(/^draws? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)discards? (a|an|one|two|three|\d+) cards?$/))
return R([["draw",num(m[1])],["selfDiscard",num(m[2])]]);
if(m=c.match(/^discards? (a|an|one|two|three|\d+) cards?,? (?:then |and (?:then )?)draws? (a|an|one|two|three|\d+) cards?$/))
return R([["selfDiscard",num(m[1])],["draw",num(m[2])]]);

































if(m=c.match(RX_SHUF_DRAW)){










if(!/^draw that many cards?$/.test(m[2]))return null;
const filter=pickSubject(String(cased(RX_SHUF_DRAW,1,m[1])||"").trim());
if(!filter)return null;
return R([["pickPrompt",{zone:"hand",to:"deck",filter,
min:0,maxAll:true,shuffleDraw:true,
title:"Shuffle any number of cards back?",
hint:"They go into your deck, it is shuffled, and you draw that many — what you put back can come off the top again."}]]);
}























if(m=c.match(/^draw (a|an|one|two|three|\d+) cards?$/))return R([["draw",num(m[1])]]);
if(m=c.match(RX_DRAW_THEN)){
const tail=classifyClause(cased(RX_DRAW_THEN,2,m[2]));



if(!tail||tail.status !=="run"||!(tail.ops||[]).length
||Object.keys(tail).some(k=> k !=="status"&&k !=="ops"))return null;
return R([["draw",num(m[1])],...tail.ops]);
}
if(m=c.match(/gains? (\d+)\s*(?:\{r\}|resource)/))return R([["res",+m[1]]]);

if(m=c.match(/gains? ((?:\{r\})+)/))return R([["res",m[1].split("{r}").length-1]]);
if(m=c.match(/gains? (\d+) action points?/))return R([["ap",+m[1]]]);
if(m=c.match(/gains? (\d+)\s*(?:\{h\}|life)/))return R([["life",+m[1]]]);






































if(m=c.match(/^(?:this|it) (?:gains?|gets|has) (go again|\+\d+\s*\{p\}) and ["\u201c'].+["\u201d']$/)){
const head= /go again/.test(m[1])?["ga"]:["self",+m[1].match(/\d+/)[0]];
const rider=quotedRider(c);
if(rider)return R([head],{riderOnHit:rider.ops,riderHeroOnly:rider.heroOnly});


const atk=quotedAtkHero(c);
return atk?R([head],{riderAtkHero:atk}):R([head]);
}
if(m=c.match(/(?:your|the) next([^.+]{0,70}?)attack([^+]*)\+(\d+)\s*(?:\{p\}|power)/)){



const q=attackQual(m[1],m[2]);
if(q===false)return null;



















const ro=quotedRider(c);


const rider=ro?(ro.heroOnly?{onHitHero:ro.ops}:{onHit:ro.ops}):quotedStatic(c);
const op=["buffNext",+m[3]];
if(q||rider)op[2]=q||null;
if(rider)op[3]=rider;
return R([op]);
}



















if(m=c.match(/(?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*(?:gets?|gains?|has)\s*go again/)){
const q=attackQual(m[1],m[3]);
if(q===false)return null;




let full=q;
if(m[2]==="non-attack"){
full=Object.assign({},q||{});delete full.aac;full.nonAtk=true;
}















else if(full)full=Object.assign({},full,{atk:true});



const o=[full?["gaNext",full]:["gaNext"]];
const rn=c.match(RX_RUNE_MAKE);
if(rn)o.push(["runeHitNext",num(rn[1])]);














if(!rn&&full){
const ro=quotedRider(c);
if(ro)o[0]=["gaNext",full,ro.heroOnly?{onHitHero:ro.ops}:{onHit:ro.ops}];
}
return R(o);
}















if(m=c.match(/^you may play (?:your|the) next([^.]*?)\b(non-attack|attack)\b([^.]*?)\s*as though (?:it|they) (?:were|was) an instant$/)){
const q=attackQual(m[1],m[3]);
if(!q)return null;
let full=Object.assign({},q);
if(m[2]==="non-attack"){delete full.aac;full.nonAtk=true;}
return R([["instantNext",{q:full}]]);
}




















if(m=c.match(/^the next([^.]*?)\battack\b([^.]*?) can'?t be defended by more than (\d+) (non-block|non-equipment) cards?$/)){
const q=attackQual(m[1],m[2]);
if(q===false)return null;
return R([["defCapNext",+m[3],Object.assign({},q||{}),
m[4]==="non-block"?"nonBlock":"hand"]]);
}































if(m=c.match(/(?:^|this(?: attack)? |it )(?:gains?|gets?|has) \+(\d+)\s*(?:\{p\}|power)( and go again)?/)){
const ops=[["self",+m[1]]];
if(m[2])ops.push(["ga"]);
return R(ops);
}
if(m=c.match(/\bamp (\d+)/))return R([["amp",+m[1]]]);
if(m=c.match(RX_RUNE_MAKE))return R([["rune",num(m[1])]]);

















if(/^(?:you may )?\{t\} (?:target hero|them)$/.test(c))return R([["tapFoeHero",1]]);
if(/^(?:you may )?\{t\} them and all allies they control$/.test(c))
return R([["tapFoeHero",1,{allies:true}]]);
if(/^(?:you may )?\{t\} your hero$/.test(c))return R([["tapSelfHero",1]]);












if(/^\{u\} target ally you control$/.test(c))return R([["untapAlly",1]]);










if(/^opt x, where x is the damage dealt by this$/.test(c))return R([["opt","dealt"]],{cond:"way:dealt"});
if(m=c.match(/^opt (\d+)\b/))return R([["opt",+m[1]]]);
if(/^opt x\b/.test(c))return null;

















if(m=c.match(/^look at the top (\d+|a|one|two|three) cards? of your deck,? then put (?:them|it) back in any order$/))
return R([["lookOrder",{a:1,one:1,two:2,three:3}[m[1]]||+m[1]]]);



if(/^reveal the top card of your deck$/.test(c))return R([["reveal",1]]);



if(/^look at the top card of your deck$/.test(c))return R([["reveal",1,"look"]]);









if(/^look at the top card of target hero'?s? deck$/.test(c))return R([["modalPrompt",{
title:"Whose deck do you look at?",
hint:"Target either hero. Only you see the card, and it stays on top.",
options:[{label:"Look at the top card of the opposing hero's deck",ops:[["reveal",1,"look","foe"]]},
{label:"Look at the top card of your own deck",ops:[["reveal",1,"look"]]}]}]]);
if(m=c.match(/this gets ([+-])x\s*\{p\}, where x is the pitch value of the card revealed/))
return R([["revPitch",m[1]==="-"?-1:1]]);

















if(/^the next time you would be dealt damage this turn, prevent x of that damage, where x is the pitch value of the card revealed/.test(c))
return R([["revWard",1]]);




if(/^roll a (?:6|six) sided die$/.test(c))return R([["roll",6]]);
if(/^until end of turn, your base \{i\} is the number rolled$/.test(c))return R([["intRoll"]]);


if(/^this can only defend an attack with \d+ or less base \{p\}$/.test(c))
return NOOP("defender restriction — checked when it is declared as a blocker");
if(/^play this only if /.test(c))return NOOP("play restriction — checked before the card can be played");

if(/^this can'?t be defended by equipment$/.test(c))
return NOOP("defence restriction — the opponent may not raise equipment against this");








































if(/^return this to (?:its owner'?s?|your) hand, then charge your (?:hero'?s? )?soul$/.test(c))
return R([["returnSelf",1],["charge",1]]);
if(/^put (?:it|this) on the bottom of (?:its owner'?s?|your) deck$/.test(c))
return R([["bottomSelf",1]]);



if(/^transcend$/.test(c))return R([["transcend"]]);




if(m=c.match(/\bmark (?:them|the attacking hero|target (?:opposing )?hero)\b/))return R([["mark",1]]);
if(m=c.match(/put an aim counter on it/))return R([["aim",1]]);

if(/^banish the top card of their deck$/.test(c))return R([["foeBanishTop",1]]);





if(/^banish the top card of your deck$/.test(c))return R([["banTop",1]]);










if(m=c.match(RX_FOE_TOP)){
const filter=pickSubject(cased(RX_FOE_TOP,1,m[1]));
if(!filter)return null;
return R([["foePick",{zone:"hand",to:"deckTop",filter,
title:"Put one of their cards on top of their deck",
hint:"It leaves their hand and becomes the next card they draw."}]]);
}
















if(m=c.match(RX_FOE_GY)){
const filter=pickSubject(cased(RX_FOE_GY,1,m[1]));
if(!filter)return null;
return R([["foePick",{zone:"grave",to:"banish",filter,
title:"Banish a card from their graveyard",
hint:"It goes to their banished zone."}]]);
}






































if(m=c.match(RX_GY_DECK2)){




const subA=cased(RX_GY_DECK2,1,m[1]),subB=cased(RX_GY_DECK2,2,m[2]);
const fA=pickSubject(subA),fB=pickSubject(subB);
if(!fA||!fB)return null;
const top2=m[3]==="top";
const where=top2?"top":"the bottom";
return R([["pickPrompt",{zone:"grave",to:top2?"deckTop":"deckBottom",
filters:[fA,fB],
title:"Put two cards from your graveyard on " + where + " of your deck",
hint:"One of each — " + subA + ", and " + subB + "."
+(top2?" The first you tap is the first you draw.":"")}]]);
}
if(m=c.match(RX_GY_DECK)){
const filter=pickSubject(cased(RX_GY_DECK,1,m[1]));
if(!filter)return null;
const top=m[2]==="top";
return R([["pickPrompt",{zone:"grave",to:top?"deckTop":"deckBottom",
filter,min:1,max:1,
title:"Put a card from your graveyard on " +(top?"top":"the bottom")+ " of your deck"}]]);
}



























if(m=c.match(RX_GY_HAND)){
let sub=cased(RX_GY_HAND,2,m[2]);
const tgt= /^target\s+/i.test(sub);
sub=sub.replace(/^target\s+/i,"");
const xm=sub.match(/^(.+?) with cost x$/i);
if(xm)sub=xm[1];
const filter=pickSubject(sub);
if(!filter)return null;
const may=!!m[1];
return R([["pickPrompt",Object.assign({zone:"grave",to:"hand",filter,
min:may?0:1,max:1,
title:xm?"Return an aura from your graveyard — X is its cost"
:may?"Return a card from your graveyard to your hand?"
:"Return a card from your graveyard to your hand",
hint:xm?"Only what you can pay for is offered.":may?"You don't have to.":undefined},
xm?{xOf:"cost"}:{},tgt?{tgt:true}:{})]]);
}



if(/^awaken target figment you control$/.test(c))
return R([["pickPrompt",{zone:"board",filter:{ty:"figment"},min:1,max:1,tgt:true,awaken:true,
title:"Choose a figment you control — it awakens"}]]);





if(m=c.match(RX_BAN_PLAY)){
const filter=pickSubject(cased(RX_BAN_PLAY,1,m[1]));
if(!filter)return null;
return R([["pickPrompt",{zone:"banish",filter,min:1,max:1,tgt:true,
banStamp:{playThisTurn:true},
title:"Choose a card in your banished zone — it may be played this turn"}]]);
}










if(m=c.match(RX_DECK_SEARCH)){
const filter=pickSubject(cased(RX_DECK_SEARCH,2,m[2]));
if(!filter)return null;
const may=!!m[1];

const arena=!!m[3];
return R([["pickPrompt",Object.assign({zone:"deck",to:arena?"arena":"hand",filter},
arena?{}:{reveal:true},{min:may?0:1,max:1,shuffleAfter:true,
title:may?"Search your deck?":"Search your deck",
hint:may?"You don't have to. Your deck is shuffled either way."
:"Your deck is shuffled afterwards."})]]);
}























if((m=c.match(/^this enters the arena with (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?$/))
&&CTR_KINDS[m[2]]){
const kind=CTR_KINDS[m[2]];
const cn=CTR_WORDS[m[1]]!=null?CTR_WORDS[m[1]]:parseInt(m[1],10);
if(cn > 0)return R([["ctrSelf",{kind,n:cn,label:m[2]}]]);
}





























































if(m=c.match(/^sharpen (.+)$/)){
let subj=String(cased(/^sharpen (.+)$/,1,m[1])||"").trim()
.replace(/\s+you control\b/i," ")
.replace(/^target\s+/i,"")
.replace(/\s+/g," ").trim();
const filter=pickSubject(subj);
if(!filter)return null;

return R([["ctrPut",{kind:"pow",n:1,filter,label:"+1{p}",wipeEnd:true,
...(/^target\b/.test(m[1])?{target:true}:{})}]]);
}
if((m=c.match(RX_CTR_PUT))&&CTR_KINDS[m[2]]){
const kind=CTR_KINDS[m[2]];
const n=CTR_WORDS[m[1]]!=null?CTR_WORDS[m[1]]:parseInt(m[1],10);
if(!(n > 0))return null;




const filter=ctrSubject(cased(RX_CTR_PUT,3,m[3]));
if(!filter)return null;






return R([["ctrPut",{kind,n,filter,label:m[2],
...(/^target\b/.test(m[3])?{target:true}:{})}]]);
}



































if((m=c.match(RX_CTR_SPREAD))&&CTR_KINDS[m[2]]){
const kind=CTR_KINDS[m[2]];
const n=CTR_WORDS[m[1]]!=null?CTR_WORDS[m[1]]:parseInt(m[1],10);
if(!(n > 0))return null;
const filter=ctrSubject(cased(RX_CTR_SPREAD,3,m[3]));
if(!filter)return null;
return R([["ctrPut",{kind,n,filter,label:m[2],spread:true}]]);
}





















if((m=c.match(RX_CTR_END))&&CTR_KINDS[m[1]]){
const kind=CTR_KINDS[m[1]];
const filter=ctrSubject(cased(RX_CTR_END,2,m[2]));
if(!filter)return null;





return R([["ctrEnd",{kind,filter,label:m[1],subj:String(m[2]).trim()}]]);
}






























if(m=c.match(RX_RETRIEVE)){
const raw2=String(cased(RX_RETRIEVE,2,m[2])||"").trim();
const may=!!m[1];
let filter=pickSubject(raw2);
if(!filter){
const sub=raw2.replace(/^(?:a|an|one)\s+/i,"");
if(!/^[A-Za-z][A-Za-z-]*$/.test(sub))return null;
filter={tt:"\\b" + sub.toLowerCase()+ "\\b"};
}
return R([["pickPrompt",{zone:"grave",to:"gear",filter,
min:may?0:1,max:1,

cost:1,equipStamp:true,
title:"Retrieve from your graveyard?",
hint:"Pay {r} to equip it."}]]);
}


















if(m=c.match(/^banish (.+?) from your hand with an effect that deals arcane damage equal to x$/)){
const filter=staticFilter(optFilter(m[1]));
if(!filter)return null;



return R([["pickPrompt",{zone:"hand",to:"banish",
filter:Object.assign({},filter,{arcGe:1}),
min:0,max:1,ctrSpend:"energy",playThisTurn:true,
title:"Banish a card? You pay energy equal to its arcane damage"}]]);
}



















if(/^put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul$/.test(c))
return R([["pickPrompt",{zone:"hand",to:"soul",min:1,max:1,
title:"Put a card into your soul"}]]);







if(m=c.match(/^your first attack each turn gets \+(\d+)\s*\{p\}$/))
return R([["noop","it applies to the turn's first attack"]],{firstAtk:+m[1]});











if(m=c.match(/^your first (.+?) attack each turn loses and can't gain (phantasm)$/)){
const q=attackQual(m[1],"");
if(q===false)return null;
return R([["noop","it applies to the first such attack each turn"]],{firstLoseKw:{q,kw:m[2]}});
}
if(m=c.match(/^the next (.+?) attack (action cards?) you play this turn loses and can't gain (phantasm)$/)){
const q=attackQual(m[1],m[2]+ " you play this turn");
if(q===false)return null;
return R([["buffNext",0,q,{loseKw:m[3]}]]);
}









if(m=c.match(/^attack action cards get -(\d+)\s*\{p\} while defending this$/))
return R([["noop","it applies to the attack action cards that defend against this"]],{defAtkPow:-m[1]});
if(m=c.match(/^until end of turn, attack action cards your opponents control get -(\d+)\s*\{p\} while attacking and defending$/))
return R([["foeAtkBuff",-m[1],{aac:true},"turn"]]);



if(m=c.match(/^the first (.+?) attack (action cards?) you play each turn gets \+(\d+)\s*\{p\}$/)){
const q=attackQual(m[1],m[2]+ " you play");
if(q===false)return null;
return R([["noop","it applies to the first such card played each turn"]],{firstPlayBuff:{q,n:+m[3]}});
}




if(/^intimidate target hero$/.test(c))return R([["intimidate"]]);



if(m=c.match(/^create a ([a-z][a-z' -]*?) in your banished zone$/))
return R([["mkBanish",m[1].trim()]]);
if(/^you may play it this turn$/.test(c))
return NOOP("it may be played from the banished zone this turn");
if(m=c.match(/^the next ([a-z][a-z' -]*?) you play this turn gets \+(\d+)\s*\{p\}$/))



return R([["namedBuff",String(cased(/^the next (.+?) you play this turn gets \+\d+\s*\{p\}$/,1,m[1])).trim(),+m[2]]]);


if(/^activate this(?: ability)? only (?:if|while|during)/.test(c))
return NOOP("a condition on the ability — it can only be used when that holds");


if(/^clash with the attacking hero$/.test(c))
return NOOP("clash — resolved when this blocks, off the clash keyword");









if(/^your next attack this combat chain is draconic(?: in addition to its other card types)?$/.test(c))
return R([["dracNext",1]]);

















if(/^your attacks are draconic this combat chain(?: in addition to their other card types)?$/.test(c))
return R([["dracChain",1]]);









if(/^the next card you play this turn is draconic(?: in addition to its other card types)?$/.test(c))
return R([["dracCard",1]]);


if(/^destroy it at the beginning of the end phase$/.test(c))
return R([["selfDestruct","end"]]);





if(/^damage that would be dealt by this can'?t be prevented$/.test(c))
return R([["noop","its damage can't be prevented"]],{unpreventable:true});









if(/^you may play this from your banished zone$/.test(c))
return R([["noop","a standing permission — it may be played from its owner's banished zone"]],{fromBan:true});



































































if(m=c.match(/^defense reaction(?: card)?s can'?t be played (?:(from arsenal) )?(?:to )?this(?:'s)? chain link$/))
return R([["noop","a restriction on this chain link — the defending hero cannot play those defense reactions"]],
{noDrx:m[1]?"arsenal":true});















































if(m=c.match(RX_TOKEN_THEN_CTR)){
const cn=CTR_WORDS[m[3]]!=null?CTR_WORDS[m[3]]:parseInt(m[3],10);
if(!CTR_KINDS[m[4]]||!(cn > 0))return null;
return R([["token",m[1].trim(),1,"self",
{ctr:{kind:CTR_KINDS[m[4]],n:cn,label:m[4]},ctrIf:{noOther:m[2]}}]]);
}



if(m=c.match(/create (a|an|\d+|one|two|three|x) ([a-z][a-z' ,-]*?) tokens?(?: in| under| on| with|,|\.|$)/)){




















const _tail=(c.match(/tokens?((?:\s.*|,.*)?)$/)||[])[1]||"";
if(_tail.trim()&&!RX_TOKEN_TAIL.test(_tail.trim()))return null;
const QTY={a:1,an:1,one:1,two:2,three:3};
const qty=m[1]==="x"?"X":QTY[m[1]]!=null?QTY[m[1]]:+m[1];




















const exposed= /\bexposed\b/.test(c);
const ez=c.match(/\bin (?:an?|their|the|target(?: hero'?s?)?|an opponent'?s?) (?:opponent'?s? )?exposed ((?:head|chest|arms|legs)(?:,?\s*(?:or\s+)?(?:head|chest|arms|legs))*) zones?\b/);
if(exposed&&!ez)return null;
const foe=!!ez|| /under (?:their|the attacking hero'?s?|target hero'?s?) control/.test(c);



const names=m[2].split(/\s*,\s*|\s+and\s+/)
.map(x=>x.replace(/^(?:a|an|one|two|three)\s+/,"").trim()).filter(Boolean);
if(!names.length)return null;




































const cw=c.match(/tokens? with (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?\b/);
if(/tokens? with\b/.test(c)&&!(cw&&CTR_KINDS[cw[2]]))return null;
const cn=cw?(CTR_WORDS[cw[1]]!=null?CTR_WORDS[cw[1]]:parseInt(cw[1],10)):0;
if(cw&&!(cn > 0))return null;
const extra=(ez||cw)?Object.assign({},ez?{zone:"exposed"}:{},
cw?{ctr:{kind:CTR_KINDS[cw[2]],n:cn,label:cw[2]}}:{}):null;
return R(names.map(nm=> extra?["token",nm,qty,foe?"foe":"self",extra]
:["token",nm,qty,foe?"foe":"self"]));
}
if(/inertia/.test(c))return NOOP("live — see the Inertia token; the wipe resolves in its controller's end phase");
if(/put (?:it|this card) into your (?:hero'?s? )?soul/.test(c))return R([["soulSelf"]]);
if(m=c.match(/banish (a|an|one|two|three|\d+) cards? from your (?:hero'?s? )?soul[:,]? ?(.*)/)){
const sub=m[2]?classifyClause(m[2]):null;
if(!sub||sub.status!=="run")return null;
return R([["soulSpend",num(m[1]),sub.ops]]);
}
return null;
}

const FXMEMO=new Map();










































function attackTail(raw){
let t=String(raw||"").toLowerCase().replace(/[\u2019]/g,"'")
.replace(/\s+/g," ").trim();
const f={};





const drop=()=>{t=t.replace(/^[,;]\s*/,"").replace(/[,;]\s*$/,"").trim();};
drop();

t=t.replace(/\b(?:gets?|gains?|has)$/,"").trim();drop();
t=t.replace(/\bthis (?:turn|combat chain)$/,"").trim();drop();
let m;


if(/^action cards?\b/.test(t)){f.aac=true;t=t.replace(/^action cards?\b/,"").trim();}




if(m=t.match(/^with stealth\b/)){f.kw="stealth";t=t.slice(m[0].length).trim();}



if(m=t.match(/^with ([a-z][a-z'-]*) in (?:its|their) names?\b/)){f.named=m[1];t=t.slice(m[0].length).trim();}
if(m=t.match(/^with cost (\d+) or (less|more)\b/)){
f[m[2]==="less"?"costLe":"costGe"]=+m[1];t=t.slice(m[0].length).trim();}
if(m=t.match(/^with (\d+) or (less|more) base \{p\}/)){
f[m[2]==="less"?"powLe":"powGe"]=+m[1];t=t.slice(m[0].length).trim();}








if(m=t.match(/^with \{p\} greater than (?:its|their) base/)){
f.pumped=true;t=t.slice(m[0].length).trim();}



if(m=t.match(/^you play from arsenal\b/)){f.from="arsenal";t=t.slice(m[0].length).trim();}
else if(m=t.match(/^you play\b/)){t=t.slice(m[0].length).trim();}
if(m=t.match(/^you boost\b/)){f.boosted=true;t=t.slice(m[0].length).trim();}
drop();
t=t.replace(/\bthis (?:turn|combat chain)$/,"").trim();drop();
return t?null:f;
}










function attackQual(phrase,tail){
const t=attackTail(tail);
if(t===null)return false;
const p=String(phrase||"").toLowerCase()
.replace(/[^a-z ]+/g," ")
.replace(/\b(a|an|the|your|this|turn|other|another)\b/g," ")
.replace(/\s+/g," ").trim();
const groups=p?p.split(/\s+or\s+/).map(g=> g.split(/\s+/).filter(Boolean)).filter(g=> g.length):[];
const q=Object.assign({},t);
if(groups.length)q.g=groups;
return Object.keys(q).length?q:null;
}
















const CLASS_TALENT_WORDS=new Set([
"adjudicator","assassin","bard","brute","guardian","illusionist","mechanologist",
"merchant","necromancer","ninja","pirate","ranger","runeblade","shapeshifter",
"thief","warrior","wizard","generic",
"chaos","draconic","earth","elemental","ice","light","lightning","mystic",
"revered","reviled","royal","shadow"]);
const qualWord=w=> CLASS_TALENT_WORDS.has(w)?w[0].toUpperCase()+ w.slice(1):w;





const qualColour=qual=> !qual||qual.pitch==null?null
:(Object.keys(COLOR_PITCH).find(k=> COLOR_PITCH[k]===qual.pitch)||("pitch " + qual.pitch));
function qualLabel(qual,o){
if(!qual)return "an attack";
if(Array.isArray(qual.any))return qual.any.map(q=> qualLabel(q,o)).join(" or ");
const pre=qual.g?qual.g.map(g=> g.map(qualWord).join(" ")).join(" or ")+ " ":"";
const post=[];
if(qual.kw)post.push("with " + qual.kw);
if(qual.named)post.push("with " + qual.named[0].toUpperCase()+ qual.named.slice(1)+ " in its name");
if(qual.pitch !=null&&!(o&&o.colour===false))post.push("if it is " + qualColour(qual));
if(qual.costLe !=null)post.push("with cost " + qual.costLe + " or less");
if(qual.costGe !=null)post.push("with cost " + qual.costGe + " or more");
if(qual.powLe !=null)post.push("with " + qual.powLe + " or less base {p}");
if(qual.powGe !=null)post.push("with " + qual.powGe + " or more base {p}");
if(qual.from)post.push("played from the " + qual.from);
if(qual.boosted)post.push("that is boosted");
if(qual.pumped)post.push("with {p} above its base");
const noun=pre +(qual.nonAtk?"non-attack action card"
:qual.aac?"attack action card":"attack")
+(post.length?" " + post.join(" "):"");
return(/^[aeiou]/.test(noun)?"an ":"a ")+ noun;
}




function qualMatches(qual,card,opts){
if(!qual)return true;






if(Array.isArray(qual))return false;
opts=opts||{};

if(Array.isArray(qual.any))return qual.any.some(q=> !!q&&qualMatches(q,card,opts));
const c=card||{};
if(qual.g){


const tt=String(c.tt||"").toLowerCase()+(c._drac?" draconic":"");
if(!qual.g.some(group=> group.every(word=> tt.indexOf(word)>=0)))return false;
}
if(qual.aac&&!isAtkActionCard(c))return false;
if(qual.nonAtk&&!isNonAtkActionCard(c))return false;
if(qual.kw&&!printedKw(c,qual.kw))return false;




if(qual.named&&!new RegExp("(?:^|[^a-z])" + qual.named.replace(/[^a-z'-]/g,"")+ "(?:$|[^a-z])")
.test(String(c.name||"").toLowerCase()))return false;







if(qual.pitch !=null&&!(c.pitch !=null&&+c.pitch===qual.pitch))return false;








if(qual.costLe !=null&&!(c.cost !=null&&+c.cost <=qual.costLe))return false;
if(qual.costGe !=null&&!(c.cost !=null&&+c.cost >=qual.costGe))return false;
if(qual.powLe !=null&&!(c.power !=null&&+c.power <=qual.powLe))return false;
if(qual.powGe !=null&&!(c.power !=null&&+c.power >=qual.powGe))return false;
if(qual.from&&opts.from !==qual.from)return false;
if(qual.boosted&&!opts.boosted)return false;



if(qual.pumped&&!opts.pumped)return false;













if(qual.atk&&!opts.atk)return false;
return true;
}




const CLS_SUBJECTS= /^(?:non-attack action cards?|attack action cards?|action cards?)$/;


const WPN_SUBTYPES= /^(?:swords?|daggers?)$/;




































const JAB_HEAD= /^target (.+?) you control that (?:isn't|is not) on the active chain link deals (\d+) damage to the defending hero$/i;
const JAB_HIT= /^if damage is dealt this way, the (.+?) has hit$/i;
const JAB_KILL= /^destroy the (.+?)$/i;























const CARD_CLASSES= /^(?:assassin|shadow)$/;










const ACTION_CLASSES= /^(?:wizard|runeblade)$/;




const RIDER_CLASSES= /^(?:runeblade|shadow)$/;








const staticFilter=f=>(f&&f.costLtDrac)?null:f;

function optFilter(phrase){
let rest=String(phrase||"").trim();
if(!rest)return null;



















const notSelf= /^another\s+/i.test(rest);
if(notSelf)rest=rest.replace(/^another\s+/i,"");
rest=rest.replace(/^(?:a|an|one)\s+/i,"");

const f={};
if(notSelf)f.notSelf=true;























const dm=rest.match(/\s*\bwith cost less than the number of draconic chain links you control\b/i);
if(dm){f.costLtDrac=true;rest=(rest.slice(0,dm.index)+ " " + rest.slice(dm.index + dm[0].length)).trim();}
const cm=rest.match(/\s*\bwith cost (\d+) or less\b/i);
if(cm){f.costLe=+cm[1];rest=(rest.slice(0,cm.index)+ " " + rest.slice(cm.index + cm[0].length)).trim();}




else{
const ce=rest.match(/\s*\bwith cost (\d+)\b/i);
if(ce){f.costLe=+ce[1];f.costGe=+ce[1];
rest=(rest.slice(0,ce.index)+ " " + rest.slice(ce.index + ce[0].length)).trim();}
}



















const km=rest.match(new RegExp("\\s*\\bwith (" + KW_VOCAB_SRC + ")\\b","i"));
if(km){f.kw=km[1].toLowerCase();rest=(rest.slice(0,km.index)+ " " + rest.slice(km.index + km[0].length)).trim();}












let low=rest.toLowerCase();














let cls=null;
if(!CLS_SUBJECTS.test(low)){
const cm2=low.match(/^([a-z]+) (.+)$/);
if(cm2&&CLS_SUBJECTS.test(cm2[2])&&ACTION_CLASSES.test(cm2[1])){cls=cm2[1];low=cm2[2];}




else if(cm2&& /^cards?$/.test(cm2[2])&&CARD_CLASSES.test(cm2[1]))
return staticFilter(Object.assign(f,{ty:[cm2[1]]}));
}
const withCls=(o)=>{if(cls)o.ty=[cls].concat(o.ty?[].concat(o.ty):[]);return o;};
if(/^auras?$/.test(low)){f.tt="aura";return f;}








if(/^allies$|^ally$/.test(low)){f.tt="ally";return f;}












if(WPN_SUBTYPES.test(low)){f.tt=low.replace(/s$/,"");return f;}













if(/^weapons?$/.test(low)){f.ty="weapon";return f;}




if(/^figments?$/.test(low)){f.ty="figment";return f;}
if(/^attack action cards?$/.test(low)){f.type="attack";return withCls(f);}




if(/^non-attack action cards?$/.test(low)){f.ty="action";f.type="nonAttack";return withCls(f);}






if(/^action cards?$/.test(low)){f.ty="action";return withCls(f);}
if(/^yellow cards?$/.test(low)){f.pitch=2;return f;}
if(/^blue cards?$/.test(low)){f.pitch=3;return f;}
if(/^red cards?$/.test(low)){f.pitch=1;return f;}









if(/^cards?$/.test(low)&&f.kw)return f;


if(PROPER_NOUN.test(rest)&&!/^cards?$/i.test(rest)){
f.name="^" + rest.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+ "$";
return f;
}
return null;
}

























function pickSubject(phrase){
const rest=String(phrase||"").trim().replace(/^(?:a|an|one)\s+/i,"");
if(/^cards?$/i.test(rest))return{};





return staticFilter(optFilter(phrase));
}






const ARS_PUT= /put an? [a-z ]+?(?: card)? (?:from your hand )?face.?up into your arsenal/i;











const CYC_BOTTOM= /^put a card from your arsenal on the bottom of your deck\.?$/i;
const CYC_PUT= /^if you do, put the top card of your deck face.?up into your arsenal\.?$/i;

const ARS_TURN= /^turn a face.?down card in your arsenal face.?up\.?$/i;





















const ARS_GRANT= /^if it (?:is an?|(has)) ([a-z]+), it (?:gets?|gains?) (.+?)(?:\s+(?:until end of turn|this turn))?\.?$/;





const ARS_GRANT_KW= /^dominate$/;
function arsGrant(rawClause){
const m=levelIdiom(String(rawClause||"").toLowerCase()).match(ARS_GRANT);
if(!m)return null;
const g={ifTt:m[1]?null:m[2],ifKw:m[1]?m[2]:null,pow:0,kw:[]};

for(const part of m[3].split(/\s+and\s+/)){
const pm=part.trim().match(/^\+(\d+)\s*\{p\}$/);
if(pm){g.pow +=+pm[1];continue;}
if(ARS_GRANT_KW.test(part.trim())){g.kw.push(part.trim());continue;}
return null;
}
return(g.pow||g.kw.length)?g:null;
}
const ARS_STAMP= /^\s*it (?:gains?|gets?)\s*\+\d+\s*\{p\}\s*until end of turn/i;


























const CARD_OVERRIDES={



};
function applyOverride(card,fx){
const key=norm(card.name)+"|"+(card.pitch||0);
const ov=CARD_OVERRIDES[key];
if(!ov)return;
const live=clean(card.tx||"");
const expect=clean(ov.text||"");
if(live !==expect){
fx.overrideRefused=key;
return;
}
const patch=ov.read(card,fx);
if(!patch)return;
if(patch.ops&&patch.ops.length)fx.ops.push(...patch.ops);
if(patch.onHit&&patch.onHit.length)fx.onHit.push(...patch.onHit);
if(patch.conds&&patch.conds.length)fx.conds.push(...patch.conds);
if(patch.self)fx.self +=patch.self;
if(patch.ga)fx.ga=true;
if(patch.perm)fx.perm=patch.perm;
["arsenalPut","arsenalUp","addCost","addPay","playIf","activateIf","defLimit",
"noEquipDefend","fromGY","fromBan","optCost","bottomOnDiscard"].forEach(k=>{
if(patch[k]!==undefined)fx[k]=patch[k];
});
if(patch.clausesRun===true)fx.clauses.forEach(c=>{c.st="run";});
else if(Array.isArray(patch.clausesRun)){
patch.clausesRun.forEach(sub=>{
fx.clauses.forEach(c=>{if(c.t.includes(sub))c.st="run";});
});
}
fx.overrideApplied=key;
}

















function fxParse(card){
const key=norm(card.name)+"|"+(card.pitch||0);
if(FXMEMO.has(key))return FXMEMO.get(key);
const tt=(card.tt||"").toLowerCase();
const kw=(card.kw||[]).map(k=>String(k).toLowerCase());


















const gaStandalone=(card.tx||"").split(/\n+/).some(l=> /^\**go again\**\.?$/i.test(clean(l)));
const gaMentioned= /\bgo again\b/i.test(card.tx||"");





const fusionLine=(card.tx||"").split(/\n+/).map(l=>clean(l))
.find(l=> /^[a-z]+(?:(?:, ?| and\/or | and )[a-z]+)* fusion$/i.test(l));
const fusionTypes=fusionLine
?fusionLine.replace(/\s*fusion$/i,"").split(/,\s*| and\/or | and /i).map(s=>s.trim().toLowerCase()).filter(Boolean)
:null;
const fx={ga:gaStandalone||(!gaMentioned&&kw.some(k=>k==="go again")),



self:0,ops:[],onHit:[],onHitHero:[],onAtkHero:[],onAtk:[],onDeath:[],conds:[],clauses:[],perm:null,dr:isDR(card),defDebuff:null,millCost:null,tapCost:null};
if(fusionTypes)fx.fusionCost={types:fusionTypes};
if(/\bally\b/.test(tt))fx.perm="ally";
else if(/\bitem\b/.test(tt))fx.perm="item";
else if(/\baura\b/.test(tt))fx.perm="aura";
else if(/\bfigment\b/.test(tt))fx.perm="figment";


















if(fx.dr)fx.perm=null;
















const splitSentences=seg=>{
const out=[];let buf="",q=null;
for(let i=0;i < seg.length;i++){
const ch=seg[i];
if(q){if(ch===q)q=null;}
else if(ch==='"'||ch==="\u201c"){q=ch==="\u201c"?"\u201d":ch;}




else if(ch==="."&&seg[i+1]!==undefined&& /\s/.test(seg[i+1])){out.push(buf);buf="";continue;}
buf +=ch;
}
if(buf.trim())out.push(buf);
return out;
};
let clauses=(card.tx||"").split(/\n+/).map(seg=>clean(seg)).filter(Boolean)
.reduce((acc,seg)=>acc.concat(splitSentences(seg)),[]).map(s=>s.trim()).filter(Boolean);





if(card.name){
const esc=String(card.name).replace(/[.*+?^${}()|[\]\\]/g,"\\$&");





const selfRe=new RegExp("\\b"+esc+"(?:'s)?\\b","gi");
clauses=clauses.map(s=> s.replace(selfRe,mm=> /'s$/i.test(mm)?"this's":"this"));




const shortName=String(card.name).split(",")[0].trim();
if(shortName&&shortName !==card.name){
const escS=shortName.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
const shortRe=new RegExp("\\b"+escS+"(?:'s)?\\b","gi");
clauses=clauses.map(s=> s.replace(shortRe,mm=> /'s$/i.test(mm)?"this's":"this"));
}
}


















const handled=new Set();


















for(let i=0;i < clauses.length - 1;i++){




const offer=clauses[i].match(/^target hero may pay ((?:\{r\})+|\d+)\.?$/i);
if(!offer)continue;
if(!/^if they don'?t, freeze .+ until the start of your next turn\.?$/i.test(clauses[i+1]))continue;
fx.ops.push(["payOr",rCost(offer[1]),[["freeze",1]]]);




handled.add(i);handled.add(i+1);
break;
}














for(let ci=0;ci < clauses.length;ci++){
const dg=clauses[ci].match(
/^(non-attack action cards) you control get \+(\d+)\{d\} while defending\.?$/i);
if(!dg)continue;
fx.defGrant={amt:+dg[2],subject:"nonAttackAction"};
handled.add(ci);
break;
}




















for(let ci=0;ci < clauses.length;ci++){
const lg=clauses[ci].match(
/^defending action cards you control get \+(\d+)\{d\} this turn\.?$/i);
if(!lg)continue;
fx.ops.push(["defActBuff",+lg[1]]);
handled.add(ci);
break;
}



























for(let ci=0;ci < clauses.length;ci++){





const agl=levelIdiom(String(clauses[ci]).toLowerCase());
const ag=agl.match(
/^your (.*?)attacks(?: (this turn|this combat chain))?( .+?)? gets? \+(\d+)\{p\}(?: (this turn|this combat chain))?(?: for each ([^.]+?))?\.?$/i);
if(!ag)continue;





































const win=ag[2]||ag[5];
if(!win||(ag[2]&&ag[5]))continue;




const q=attackQual(ag[1]||"",ag[3]||"");




if(q===false)continue;












let per=null;
if(ag[6]){
per=perCountKey(PER_COUNT["{p}"],ag[6].trim());
if(!per)continue;
}








fx.ops.push(per?["atkBuff",+ag[4],q||null, /this turn/i.test(win)?"turn":"chain",per]
:["atkBuff",+ag[4],q||null, /this turn/i.test(win)?"turn":"chain"]);
handled.add(ci);
break;
}













for(let ci=0;ci < clauses.length;ci++){
const cl=clauses[ci];
let ds=null;

let m=cl.match(/^this gets \+(\d+)\{d\} while defending a weapon attack\.?$/i);
if(m)ds={amt:+m[1],when:"weaponAttack"};



if(!ds){
m=cl.match(/^if you.?ve dealt arcane damage this turn, this gets \+(\d+)\{d\}\.?$/i);
if(m)ds={amt:+m[1],when:"arcDealt"};
}





if(!ds){
m=cl.match(/^if you(?:.?ve| have) been attacked (\d+) or more times this turn, this gets \+(\d+)\{d\}\.?$/i);
if(m)ds={amt:+m[2],when:"attackedN",n:+m[1]};
}














if(!ds){
m=cl.match(/^while this is defending an attack action card with cost (\d+), this gets \+(\d+)\{d\}\.?$/i);
if(m)ds={amt:+m[2],when:"atkActionCostLe",cost:+m[1]};
}




if(!ds){



m=cl.match(/^unity\s*[-—]\s*when this defends together with a card from hand, this gets \+(\d+)\{d\}(?: until end of turn)?\.?$/i);
if(m)ds={amt:+m[1],when:"withHandDefender"};
}



if(!ds){
m=cl.match(/^if this was played from arsenal, it gets \+(\d+)\{d\}\.?$/i);
if(m)ds={amt:+m[1],when:"fromArsenal"};
}




if(!ds){
m=cl.match(/^if the additional cost is paid, (?:this|it) gets \+(\d+)\{d\}\.?$/i);
if(m)ds={amt:+m[1],when:"addCostPaid"};
}

























if(!ds){
m=cl.match(/^this gets \+(\d+)\{d\} for each (.+?)\.?$/i);
const _dk=m&&perCountKey(DEF_PER,levelIdiom(m[2].toLowerCase()));
if(_dk)ds={amt:+m[1],per:_dk};
}
if(!ds)continue;
fx.defSelf=ds;
handled.add(ci);
break;
}





























for(let ci=0;ci < clauses.length;ci++){
const cl=clauses[ci];




const m=cl.match(
/^(?:if (.+?), )?you may play this as though it were an instant\.?$/i);
if(!m)continue;
const when=asInstantCond(m[1]);
if(!when)continue;
fx.asInstant=when;
handled.add(ci);
break;
}


























































for(let ci=0;ci < clauses.length;ci++){
const cl=clauses[ci];
const m=cl.match(
/^(at the beginning of your action phase or )?when you (?:play an? (attack|non-attack) action card( or activate a weapon attack)?|activate a weapon attack), destroy (?:this|it)(?: and (.+?))?\.?$/i);
if(!m)continue;
const lead=!!m[1];
m.splice(1,1);
const on=!m[1]?["weapon"]
:m[1].toLowerCase()==="non-attack"?["nonAtk"]
:(m[2]?["atk","weapon"]:["atk"]);
const tail=(m[3]||"").trim().replace(/\.$/,"");
let ops=null;





const subj=on[0]==="nonAtk"?"card":"attack";
if(!tail)ops=[];
else if(new RegExp("^the " + subj + " (?:gains?|gets?|has) go again$","i").test(tail))ops=[["ga"]];
else{
const pm=tail.match(/^the attack (?:gains?|gets?|has) \+(\d+)\{p\}$/i);
if(pm)ops=[["pump",+pm[1]]];
else{
const am=tail.match(/^deal (\d+) arcane damage to target opposing hero$/i);
if(am)ops=[["arcane",+am[1]]];








else if(/^you may attack with the weapon twice this turn$/i.test(tail))ops=[["wpnAgain"]];
}
}
if(!ops)continue;
fx.atkTrigger={on,ops};
if(lead)fx.ops.push(["selfDestruct","turn"]);






handled.add(ci);
break;
}














































for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const m=clauses[ci].match(
/^(once per turn, )?when you (play an attack action card|boost a card), remove (a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters? from (?:this|it)(?:[,.]? and (.+?))?\.?$/i);
if(!m)continue;
const kind=CTR_KINDS[m[4].toLowerCase()];
if(!kind)continue;
const cn=CTR_WORDS[m[3].toLowerCase()]!=null?CTR_WORDS[m[3].toLowerCase()]
:parseInt(m[3],10);
if(!(cn > 0))continue;



let tail=m[5]?m[5].trim():null,used=-1;
if(!tail){
const nx=clauses[ci + 1]||"";
const im=nx.match(/^if you do,\s*(.+?)\.?$/i);
if(im){tail=im[1].trim();used=ci + 1;}
}
if(!tail)continue;
const pay=classifyClause(tail);








if(!pay||pay.status !=="run"||!pay.ops.length)continue;
fx.ctrTick={on:m[2].toLowerCase()==="boost a card"?"boost":"atkPlay",
kind,n:cn,once:!!m[1],ops:pay.ops};
handled.add(ci);
if(used >=0)handled.add(used);
break;
}















for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const m=clauses[ci].match(/^when (?:it|this) has (?:none|no ([a-z+{}0-9-]+) counters?), destroy (?:it|this)\.?$/i);
if(!m)continue;
let kind=m[1]?CTR_KINDS[m[1].toLowerCase()]:null;
if(!kind&&!m[1]){





const en=clauses.map(x=> x.match(/enters the arena with (?:a|an|one|two|three|four|five|six|\d+) ([a-z+{}0-9-]+) counters?/i))
.find(Boolean);
kind=(fx.ctrTick&&fx.ctrTick.kind)
||(en&&CTR_KINDS[en[1].toLowerCase()])||null;
}
if(!kind)continue;
fx.emptyDies=kind;
handled.add(ci);
break;
}


















for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const dm=clauses[ci].match(/^when this is destroyed, (.+)$/i);
if(!dm)continue;
const sub=classifyClause(dm[1]);
if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length)continue;



if(sub.cond)continue;
fx.onDestroy=sub.ops;
handled.add(ci);
break;
}



for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const am=clauses[ci].match(/^when this is awakened, (.+)$/i);
if(!am)continue;
const sub=classifyClause(am[1]);
if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length||sub.cond)continue;
fx.onAwaken=sub.ops;
handled.add(ci);
break;
}
















for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;



const cm=clauses[ci].match(/^this counts as an? ([a-z][a-z' -]*?)\.?$/i);
if(!cm||!/^runechant$/i.test(cm[1]))continue;
fx.countsAs=cm[1].toLowerCase();
handled.add(ci);
break;
}










for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const um=clauses[ci].match(/^when an attack usurps this, (.+?)\.?$/i);
if(!um)continue;
let ops=null;
if(/^it (?:gains?|gets?) (?:\*\*)?go again(?:\*\*)?$/i.test(um[1].trim()))ops=[["ga"]];
else{
const sub=classifyClause(um[1]);
if(sub&&sub.status==="run"&&!sub.cond&&sub.ops&&sub.ops.length
&&sub.ops.every(o=> o[0]==="rune"))ops=sub.ops;
}
if(!ops)continue;
fx.onUsurp=ops;
handled.add(ci);
break;
}



















for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const bm=clauses[ci].match(/^when this is banished from boosting, (.+)$/i);
if(!bm)continue;
const sub=classifyClause(bm[1]);
if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length)continue;


if(sub.cond)continue;
fx.boostBanish=sub.ops;
handled.add(ci);
break;
}




























for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
if(!/^at the beginning of your end phase, destroy this, then put all cards from your hand and arsenal on the bottom of your deck$/i
.test(clauses[ci].replace(/\.$/,"").trim()))continue;
fx.handWipe={when:"end"};
handled.add(ci);
break;
}
































for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
if(!/^when this defends, clash with the attacking hero$/i.test(levelIdiom(clauses[ci]).trim().replace(/\.$/,"")))continue;
const cl={token:null,defBuff:null};

const nx=clauses[ci + 1]==null?"":String(clauses[ci + 1]).trim().replace(/\.$/,"");
const tm=nx.match(/^the winner creates? (?:a|an|\d+) ([A-Za-z' -]+?) tokens?$/i);
const dm=nx.match(/^if you win, this gets \+(\d+)\s*\{d\}( until end of turn)?$/i);
if(tm)cl.token=tm[1].trim();
else if(dm)cl.defBuff={amt:+dm[1],until:dm[2]?"turn":"chain"};


if(!cl.token&&!cl.defBuff)continue;
fx.clash=cl;
handled.add(ci);handled.add(ci + 1);
break;
}





for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const rm=String(clauses[ci]).trim().replace(/\.$/,"")
.match(/^when you win a clash revealing this, deal (\d+) damage to the other hero$/i);
if(!rm)continue;
fx.clashReveal={dmg:+rm[1]};
handled.add(ci);
break;
}












{const g=auraWeaponGrant(card);
if(g){
fx.auraWeapon=g;
for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const t=clauses[ci].toLowerCase();
if(/auras you control (?:with ward )?are weapons/.test(t)
||(g.gaWithCounters&& /your aura attacks with one or more/.test(t)))
handled.add(ci);
}
}}



















for(let i=0;i < clauses.length - 1;i++){
if(handled.has(i))continue;
if(!/^when this attacks, you may banish a card from your hand\.?$/i.test(String(clauses[i]).trim()))continue;
const riders=[],used=[];
let ok=true;
for(let j=i + 1;j < clauses.length&&!handled.has(j);j++){
const rm=levelIdiom(String(clauses[j]).toLowerCase().trim().replace(/\.$/,""))
.match(/^if it is ([a-z]+), (.+)$/);
if(!rm)break;
const pay=RIDER_CLASSES.test(rm[1])?classifyClause(rm[2]):null;
if(!pay||pay.status !=="run"||!(pay.ops||[]).length
||Object.keys(pay).some(k=> k !=="status"&&k !=="ops")){ok=false;break;}
riders.push({cls:rm[1],ops:pay.ops});
used.push(j);
}
if(!ok||!riders.length)continue;
fx.optCost={trigger:"attacks",kind:"banish",zone:"hand",filter:{},ops:[],classRiders:riders};
handled.add(i);used.forEach(j=> handled.add(j));
break;
}

for(let i=0;i < clauses.length - 1;i++){
const rider=clauses[i+1];
if(!/^if you do\b/i.test(rider))continue;
const cm=clauses[i].match(
/^(?:when(?:ever)? (this attacks|this defends|this hits|this enters or leaves the arena|you play an aura),\s*)?you may (banish|discard|destroy|reveal) (.+)$/i);
if(!cm)continue;
let subject=cm[3].trim();
let zone=null;











if(cm[2].toLowerCase()==="destroy"){
zone="board";
subject=subject.replace(/\s+you control$/i,"").trim();
}







if(cm[2].toLowerCase()==="reveal")zone=zone||"hand";




const zm=subject.match(/\s*\bfrom your (graveyard|hand)\b/i);
if(zm){zone=zm[1].toLowerCase();subject=(subject.slice(0,zm.index)+ " " + subject.slice(zm.index + zm[0].length)).trim();}







const filter=(cm[2].toLowerCase()==="banish"&&zm&&zone==="hand"&& /^(?:a|one) card$/i.test(subject))
?{}:optFilter(subject);
if(!filter)continue;

















const _rid=rider.replace(/^if you do,?\s*/i,"").trim().replace(/\.$/,"");





const _bp=_rid.match(/^it (?:gains?|gets?|has) \+(\d+)\{p\} and you may play it this turn$/i);
const _bc=_rid.match(/^it costs ((?:\{r\})+|\d+) less to play and you may play it this turn$/i);
if(_bp||_bc){
const filter2=filter;
fx.optCost={
trigger:cm[1]?cm[1].toLowerCase().replace(/^this /,"")
.replace(/^enters or leaves the arena$/,"entersLeaves")
.replace(/^you play an aura$/,"playAura"):"play",
kind:cm[2].toLowerCase(),
zone:zone||(cm[2].toLowerCase()==="discard"?"hand":"grave"),
filter:filter2,
ops:[],

banStamp:Object.assign({playThisTurn:true},
_bp?{pow:+_bp[1]}
:{costOff: /^\d+$/.test(_bc[1])?+_bc[1]:(_bc[1].match(/\{r\}/g)||[]).length})
};
if(fx.optCost.zone==="graveyard")fx.optCost.zone="grave";
handled.add(i);handled.add(i+1);
continue;
}
const rr=classifyClause(rider.replace(/^if you do,?\s*/i,""));
if(!rr||!rr.ops||!rr.ops.length)continue;
fx.optCost={





trigger:cm[1]?cm[1].toLowerCase().replace(/^this /,"")
.replace(/^enters or leaves the arena$/,"entersLeaves")
.replace(/^you play an aura$/,"playAura"):"play",
kind:cm[2].toLowerCase(),


zone:zone||(cm[2].toLowerCase()==="discard"?"hand":"grave"),


filter,
ops:rr.ops
};
if(fx.optCost.zone==="graveyard")fx.optCost.zone="grave";
handled.add(i);handled.add(i+1);
break;
}





















if(!fx.optCost){
for(let i=0;i < clauses.length - 1;i++){
const bm=levelIdiom(clean(clauses[i]).toLowerCase().replace(/\.$/,""))
.match(/^as an additional cost to play this, you may banish (.+) from your graveyard$/);
if(!bm)continue;
const rider=clauses[i+1];
if(!/^if you do\b/i.test(rider))continue;
const pw=bm[1].match(/^(?:a|an|one) card with (\d+)\{p\}$/);
const filter=pw?{powerGe:+pw[1],powerLe:+pw[1]}:optFilter(bm[1]);
if(!filter)continue;
const rr=classifyClause(rider.replace(/^if you do,?\s*/i,""));
if(!rr||!rr.ops||!rr.ops.length||rr.cond)continue;
if(rr.ops.some(o=> o[0]==="noop"))continue;
fx.banCost={zone:"grave",filter};
rr.ops.forEach(op=> fx.conds.push({cond:"banCostPaid",op,instead:false,atkHero:false}));
handled.add(i);handled.add(i+1);
break;
}
}









for(let i=0;i < clauses.length - 1;i++){
if(handled.has(i)||handled.has(i+1))continue;
const rider=clauses[i+1];
if(!/^if you do\b/i.test(rider))continue;


































const dm=clauses[i].match(/^when(?:ever)? (.+?), you may destroy this$/i);
if(dm){
const trig=payTrigger(dm[1]);




if(!trig||OFFER_TRIGGERS.indexOf(trig.trigger)< 0)continue;
const rr2=classifyClause(rider.replace(/^if you do,?\s*/i,""));














if(!rr2||rr2.status !=="run"||!rr2.ops||!rr2.ops.length)continue;
fx.payCost=Object.assign({cost:0,taps:false,destroySelf:true,ops:rr2.ops},trig);
handled.add(i);handled.add(i+1);
break;
}







const cm=clauses[i].match(/^(?:when(?:ever)? (.+?),\s*)?you may (\{t\} this and )?pay ((?:\{r\})+|\d+)$/i);
if(!cm)continue;
const trigP=cm[1]?payTrigger(cm[1]):{trigger:"play"};
if(!trigP)continue;
















let tail=rider.replace(/^if you do,?\s*/i,"").trim(),selfDestroy=false;
const sd1=tail.match(/^destroy this and (.+?)\.?$/i);
if(sd1){selfDestroy=true;tail=sd1[1].trim();}


















const rr=classifyClause(tail);
if(!rr||rr.status !=="run"||!rr.ops||!rr.ops.length)continue;
const cost= /^\d+$/.test(cm[3])?+cm[3]:(cm[3].match(/\{r\}/g)||[]).length;
fx.payCost=Object.assign({cost,taps:!!cm[2],ops:rr.ops},trigP);
if(selfDestroy)fx.payCost.selfDestroy=true;
handled.add(i);handled.add(i+1);
break;
}







































if(!fx.payCost)for(let i=0;i < clauses.length;i++){
if(handled.has(i))continue;
const dm1=clauses[i].match(/^when(?:ever)? (.+?), you may (?:choose to )?destroy this and (.+?)\.?$/i);
if(!dm1)continue;
const trig1=payTrigger(dm1[1]);
if(!trig1||OFFER_TRIGGERS.indexOf(trig1.trigger)< 0)continue;
const rr1=classifyClause(dm1[2].trim());
if(!rr1||rr1.status !=="run"||!rr1.ops||!rr1.ops.length)continue;












fx.payCost=Object.assign({cost:0,taps:false,destroySelf:true,ops:rr1.ops},
/\byou may choose to destroy\b/i.test(clauses[i])?{chooseTo:true}:{},trig1);
handled.add(i);
break;
}




































for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const m=clauses[ci].match(/^when (?:a|an) ([^.,]*?)\battack\b([^.,]*?) you control hits( a hero)?, (.+?)\.?$/i);
if(!m)continue;









const q=attackQual(m[1],m[2]);
if(q===false)continue;
let tail=m[4].trim(),selfDestroy=false;
const dm=tail.match(/^destroy (?:this|it),? and (.+)$/i);
if(dm){selfDestroy=true;tail=dm[1].trim();}
const pay=classifyClause(tail);








if(!pay||pay.status !=="run"||!pay.ops.length)continue;
fx.hitWatch={q,heroOnly:!!m[3],selfDestroy,ops:pay.ops};
handled.add(ci);
break;
}



const modal= /\bchoose \d/i.test(clean(card.tx||"").toLowerCase());




























for(let ci=0;ci < clauses.length - 1;ci++){
if(handled.has(ci)||handled.has(ci+1))continue;
if(!/^if this deals damage, you may \{t\} your hero$/i.test(clauses[ci].trim().replace(/\.$/,"")))continue;
const tr=clauses[ci+1].match(/^if you do,?\s*(.+?)\.?$/i);
if(!tr)continue;
const rr3=classifyClause(tr[1]);


if(!rr3||rr3.status !=="run"||!rr3.ops||!rr3.ops.length)continue;
fx.tapCost={when:"dealt",ops:rr3.ops};
handled.add(ci);handled.add(ci+1);
break;
}
































for(let ci=0;ci < clauses.length - 1;ci++){
if(handled.has(ci)||handled.has(ci+1))continue;
const mc=clauses[ci].match(
/^when(?:ever)? this (attacks|defends|hits), you may discard a card or destroy the top card of your deck$/i);
if(!mc)continue;
const mr=clauses[ci+1].match(/^if that card has ([a-z' ]+?), (.+?)\.?$/i);
if(!mr)continue;
const rr2=classifyClause(mr[2]);



if(!rr2||rr2.status !=="run"||!rr2.ops||!rr2.ops.length)continue;
fx.millCost={trigger:mc[1].toLowerCase(),kw:mr[1].trim().toLowerCase(),ops:rr2.ops};
handled.add(ci);handled.add(ci+1);
break;
}























for(let ci=0;ci < clauses.length;ci++){





const sh=clauses[ci].match(
/^target card defending (?:an?\s+)?(.*?)attack\b(.*?) gets -(\d+)\{d\} this combat chain\.?$/i);
if(!sh)continue;
const q=attackQual(sh[1]||"",sh[2]||"");




if(q===false)continue;
fx.defDebuff={amt:+sh[3],q:q||null};
handled.add(ci);
break;
}


























{
const ci=clauses.findIndex(c=>
/^when this attacks, each hero puts the top card of their deck face.?down into their arsenal$/i
.test(levelIdiom(c.trim().replace(/\.$/,""))));
const wi=clauses.findIndex(c=>
/^if (\d+) or more cards are put into arsenals this way, this gets go again\.?$/i
.test(levelIdiom(c.trim())));
if(ci >=0&&wi >=0&&!handled.has(ci)&&!handled.has(wi)){
const nm=levelIdiom(clauses[wi].trim())
.match(/^if (\d+) or more cards are put into arsenals this way/i);
fx.ops.push(["eachArsPut"]);
fx.conds.push({cond:"way:arsPut" +(+nm[1]),op:["ga"],instead:false,atkHero:false});
handled.add(ci);handled.add(wi);
}
}

const ladderBad=new Set();








































{
for(let ci=0;ci < clauses.length;ci++){
if(handled.has(ci))continue;
const lc=levelIdiom(clauses[ci].toLowerCase().trim()).replace(/\.$/,"");
const hm=lc.match(/^(?:when this attacks, )?if ([^,]+), (.+)$/);
if(!hm)continue;
const head=hm[1],tail=hm[2];



if(!/,\s*\d+ or more,/.test(tail))continue;
if(!/\b\d+\b/.test(head))continue;
const parts=tail.split(/,\s*(\d+) or more,\s*/);
const rungs=[[head,parts[0]]];
for(let k=1;k < parts.length;k +=2)
rungs.push([head.replace(/\b\d+\b/,parts[k]),parts[k + 1]]);
const got=[];
let ok=rungs.length > 1;
for(const[cnd,pay]of rungs){
const r=pay==null?null:classifyClause("if " + cnd + ", " + pay);
if(!r||r.status !=="run"||!r.cond||!(r.ops||[]).length){ok=false;break;}
for(const op of r.ops)got.push({cond:r.cond,op,instead:!!r.instead,atkHero:!!r.atkHero});
}









if(!ok){ladderBad.add(ci);continue;}
fx.conds=[...(fx.conds||[]),...got];
handled.add(ci);
}
}










































{
const hi=clauses.findIndex(c=>
/^your next attack this turn gets go again\.?$/i.test(levelIdiom(c.trim())));
if(hi >=0&&!handled.has(hi)){
for(let ri=0;ri < clauses.length;ri++){
if(ri===hi||handled.has(ri))continue;
const rm=levelIdiom(clauses[ri].toLowerCase().trim())
.match(/^if it is (red|yellow|blue), it (?:gets|gains) \+(\d+)\{p\}\.?$/);
if(!rm)continue;



fx.ops.push(["buffNext",+rm[2],{pitch:COLOR_PITCH[rm[1]]},null,true]);
handled.add(ri);
break;
}
}
}














































{
const hi=clauses.findIndex(c=>
/^prevent the next \d+ damage that would be dealt to target hero this turn/i
.test(levelIdiom(c.trim())));
if(hi >=0&&!handled.has(hi)){
for(let ri=0;ri < clauses.length;ri++){
if(ri===hi||handled.has(ri))continue;
const rm=levelIdiom(clauses[ri].toLowerCase().trim())
.match(/^if they have less \{h\} than each other hero, they may gain (\d+)\s*\{h\}\.?$/);
if(!rm)continue;
fx.conds.push({cond:"lifeLt",op:["life",+rm[1]],instead:false,atkHero:false});
handled.add(ri);
break;
}
}
}













































{



const HEAD= /^if you have the same \{h\} as (?:a|another) hero, it also counts as (.+?)\.?$/;
for(let ri=0;ri < clauses.length;ri++){
if(handled.has(ri))continue;
const m=levelIdiom(clauses[ri].toLowerCase().trim()).match(HEAD);
if(!m)continue;
const tail=m[1];
const ahead= /\byou having more \{h\} than them\b/.test(tail);
const behind= /\bthem having less \{h\} than you\b/.test(tail);
if(!ahead&&!behind)continue;
fx.lifeTie={ahead,behind};
handled.add(ri);
break;
}
}

















{
const strip=c=> levelIdiom(String(c).toLowerCase().trim())
.replace(/^(?:once per turn )?attack reaction\s*[-—]\s*[^:]*:\s*/i,"")
.replace(/\.$/,"").trim();
let hi=-1,hm=null;
for(let i=0;i < clauses.length&&hi < 0;i++){
if(handled.has(i))continue;
const m0=strip(clauses[i]).match(JAB_HEAD);
if(m0){hi=i;hm=m0;}
}
if(hi >=0){
const sub=hm[1].trim(),filt=optFilter(sub);
let hit=-1,kill=-1;
for(let i=0;i < clauses.length;i++){
if(i===hi||handled.has(i))continue;
const c0=strip(clauses[i]);
const mh=c0.match(JAB_HIT),mk=c0.match(JAB_KILL);



if(hit < 0&&mh&&mh[1].trim()===sub)hit=i;
else if(kill < 0&&mk&&mk[1].trim()===sub)kill=i;
}
if(filt&&hit >=0&&kill >=0){
fx.daggerJab={sub,amt:+hm[2],filter:filt};
handled.add(hit);handled.add(kill);
}
}
}

clauses.forEach((raw,ci)=>{
if(handled.has(ci)){fx.clauses.push({t:raw,st:"run"});return;}


if(ladderBad.has(ci)){fx.clauses.push({t:raw,st:"skip"});return;}
const r=classifyClause(raw);
if(!r){fx.clauses.push({t:raw,st:"skip"});return;}








if(r.gyFirstGa)fx.gyFirstGa=r.gyFirstGa;




if(r.noDrx)fx.noDrx=r.noDrx;

if(r.unpreventable)fx.unpreventable=true;

if(r.fromBan)fx.fromBan=true;


if(r.firstAtk)fx.firstAtk=(fx.firstAtk||0)+ r.firstAtk;

if(r.firstLoseKw)fx.firstLoseKw=[...(fx.firstLoseKw||[]),r.firstLoseKw];
if(r.firstPlayBuff)fx.firstPlayBuff=[...(fx.firstPlayBuff||[]),r.firstPlayBuff];
if(r.defAtkPow)fx.defAtkPow=(fx.defAtkPow||0)+ r.defAtkPow;




















fx.clauses.push({t:raw,st:r.status});






























if(modal&& /^-\s/.test(raw)){
const pump=(r.ops||[]).find(op=> op[0]==="self");
fx.modes=[...(fx.modes||[]),{
label:raw.replace(/^-\s*/,"").replace(/\.$/,""),
self:pump?pump[1]:0,
q:pump?(pump[2]||null):null,
riderOnHit:r.riderOnHit||null,
ops:(r.ops||[]).filter(op=> op[0]!=="self")
}];
return;
}
if(r.riderOnHit)
for(const rop of r.riderOnHit)
if(r.cond)fx.condOnHit=[...(fx.condOnHit||[]),{cond:r.cond,op:rop,heroOnly:!!r.riderHeroOnly}];
else(r.riderHeroOnly?fx.onHitHero:fx.onHit).push(rop);
r.ops.forEach(op=>{




if(r.arsUp){fx.arsenalUp=[...(fx.arsenalUp||[]),op];
if(r.arsUpTurn)fx.arsenalUpTurn=true;
return;}




if(r.deckUp){fx.deckFaceUp=[...(fx.deckFaceUp||[]),op];return;}





if(op[0]==="hitCounter"){fx.hitCounter={nth:op[1],amt:op[2]};return;}








if(op[0]==="crushRider"){fx.crush={n:op[1],ops:op[2],heroOnly:true};return;}
if(op[0]==="wipePowIfIdle"){fx.wipePowIfIdle=true;return;}



if(op[0]==="rustDestroy"){fx.rustDestroy=op[1];return;}
if(op[0]==="ga"&&!r.cond&&!r.onHit){fx.ga=true;if(op[2])fx.gaQ=op[2];return;}





if(op[0]==="self"&&ARS_STAMP.test(raw)&&ARS_PUT.test(clean(card.tx||"")))return;






if(op[0]==="self"&&op[2]&&!fx.selfQ)fx.selfQ=op[2];
if(op[0]==="self"&&!r.cond&&!r.onHit){fx.self+=op[1];return;}











if(r.onHit&&r.cond){














if(!isAttack(card)&&r.cond==="fused"){
fx.conds.push({cond:"way:dealtFused",op,instead:false,atkHero:false});
return;
}
fx.condOnHit=[...(fx.condOnHit||[]),{cond:r.cond,op,heroOnly:!!r.heroOnly}];return;}














if(r.onLeave&&r.cond&&!r.onEnter){
fx.condOnLeave=[...(fx.condOnLeave||[]),{cond:r.cond,op}];
return;}
if(r.onLeave){fx.onLeave=[...(fx.onLeave||[]),op];



if(r.onEnter)fx.ops.push(op);
return;}





if(r.onHit){(r.heroOnly?fx.onHitHero:fx.onHit).push(op);

if(r.alsoAtk&&DECL_OPS.has(op[0]))fx.onAtk.push(op);
return;}







else if(r.cond)fx.conds.push(Object.assign(
{cond:r.cond,op,instead:!!r.instead,atkHero:!!r.atkHero},
r.wpnOnly?{wpnOnly:true}:{},

r.alsoDef?{alsoDef:true}:{}));







else if(r.onDef&&((card.ty||[]).length?(card.ty||[]).some(t=> t==="Block"||t==="Equipment")
: /\b(?:block|equipment)\b/.test(tt))){
fx.onDef=[...(fx.onDef||[]),op];return;}
else if(r.atkHero){fx.onAtkHero.push(op);return;}






else if(r.onAtk&&DECL_OPS.has(op[0])){fx.onAtk.push(op);return;}



else if(r.onChargeSoul){fx.chargeSoul=[...(fx.chargeSoul||[]),op];return;}
else if(r.onDeath){fx.onDeath.push(op);return;}
else fx.ops.push(op);
});




if(r.riderAtkHero)
for(const rop of r.riderAtkHero)
if(r.cond)fx.conds.push({cond:r.cond,op:rop,instead:false,atkHero:true});
else fx.onAtkHero.push(rop);
});





























{













const op=(fx.ops||[]).find(o=> o[0]==="buffNext");














if(op)for(let ri=0;ri <(fx.clauses||[]).length;ri++){
if(!/^if it is fused, it (?:gets|gains) go again\.?$/i
.test(levelIdiom(String(fx.clauses[ri].t||"").toLowerCase().trim())))continue;
op[3]=Object.assign({},op[3]||{},{gaIf:"fused"});
fx.clauses[ri].st="run";
break;
}
}



















{
const bop=[...(fx.onHitHero||[]),...(fx.onHit||[])].find(o=> o[0]==="foeBanishTop"&&!o[2]);
if(bop)for(let ri=0;ri <(fx.clauses||[]).length;ri++){
const bm=levelIdiom(String(fx.clauses[ri].t||"").toLowerCase().trim().replace(/\.$/,""))
.match(/^whenever this banishes an? (red|yellow|blue) card, (.+)$/);
if(!bm)continue;
const pay=classifyClause(bm[2]);


if(!pay||pay.status !=="run"||!(pay.ops||[]).length
||Object.keys(pay).some(k=> k !=="status"&&k !=="ops"))break;
bop[2]={pitch:COLOR_PITCH[bm[1]],word:bm[1],ops:pay.ops};
fx.clauses[ri].st="run";
break;
}
}



















{
const bi=(fx.clauses||[]).findIndex(c=>
/^banish the top card of your deck\.?$/i.test(String(c.t||"").trim()));
const bop=bi >=0?(fx.ops||[]).find(o=> o[0]==="banTop"&&!o[2]):null;
if(bop){
const nx=fx.clauses[bi + 1];
const bm=nx?levelIdiom(String(nx.t||"").toLowerCase().trim().replace(/\.$/,""))
.match(/^if it is (red|yellow|blue), (.+)$/):null;
if(bm&&nx.st==="skip"){
const pay=classifyClause(bm[2]);
if(pay&&pay.status==="run"&&(pay.ops||[]).length
&&!Object.keys(pay).some(k=> k !=="status"&&k !=="ops")){
bop[2]={pitch:COLOR_PITCH[bm[1]],word:bm[1],ops:pay.ops};
nx.st="run";
}
}
const oi=fx.ops.findIndex(o=> o[0]==="opt"&&typeof o[1]==="number"&&!o[2]);
const at=fx.ops.indexOf(bop);
if(oi >=0&&oi < at){
fx.ops[oi]=[fx.ops[oi][0],fx.ops[oi][1],{then:[bop]}];
fx.ops.splice(at,1);
}
}
}




































if(fx.selfQ&&(fx.clauses||[]).length > 1){
for(let ci=1;ci < fx.clauses.length;ci++){
const raw2=String((fx.clauses[ci]||{}).t||"");
const km=levelIdiom(raw2.toLowerCase().trim())
.match(/^if it has ([a-z ]+?), it (?:gets|gains) (.+?)\.?$/);
if(!km)continue;
const kw=km[1].trim();
if(!new RegExp("^(?:" + KW_VOCAB_SRC + ")$").test(kw))continue;









const pay=classifyClause("it gets " + km[2]);
if(!pay)continue;
const q=Object.assign({},fx.selfQ,{kw});
let took=false;
for(const op of pay.ops){
if(op[0]==="ga"){fx.ga=true;fx.gaQ=q;took=true;}
else if(pay.onHit){
const list=pay.heroOnly?"onHitHero":"onHit";
fx[list]=[...(fx[list]||[]),op];
fx.onHitQ=q;
took=true;
}
}
if(took)fx.clauses[ci].st="run";
}
}

























{
const gi=fx.ops.findIndex(o=> o[0]==="instantNext");
if(gi >=0){
const ai=fx.ops.findIndex(o=> o[0]==="amp");
if(ai >=0){









fx.ops[gi]=["instantNext",{q:fx.ops[gi][1].q,amp:fx.ops[ai][1]}];
fx.ops.splice(ai,1);
}
}
}























{
const wi=fx.ops.findIndex(o=> o[0]==="ward");
if(wi >=0){
for(let k=0;k < clauses.length;k++){
if(handled.has(k))continue;
const pm=clauses[k].match(/^if you prevent damage this way, (.+)$/i);
if(!pm)continue;
const sub=classifyClause(pm[1]);
if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length||sub.cond)continue;





fx.ops[wi]=["ward",fx.ops[wi][1],Object.assign({},fx.ops[wi][2],{ops:sub.ops})];
const RIDER= /^if you prevent damage this way,/i;
fx.clauses.forEach(cl=>{if(cl.st==="skip"&&RIDER.test(clean(cl.t)))cl.st="run";});
handled.add(k);
break;
}
}
}




















{
const ci=fx.ops.findIndex(o=> o[0]==="ctrPut"&&o[1]&&o[1].wipeEnd);
if(ci >=0){
for(let k=0;k < clauses.length;k++){
if(handled.has(k))continue;
const rm=clauses[k].match(
/^if it has (\d+) or more \+1\{p\} counters?, (.+)$/i);
if(!rm)continue;
const sub=classifyClause(rm[2]);


if(!sub||sub.status !=="run"||!sub.ops||!sub.ops.length||sub.cond)continue;
fx.ops[ci]=["ctrPut",Object.assign({},fx.ops[ci][1],
{then:{min:+rm[1],ops:sub.ops}})];






const RIDER= /^if it has \d+ or more \+1\{p\} counters?,/i;
fx.clauses.forEach(cl=>{if(cl.st==="skip"&&RIDER.test(clean(cl.t)))cl.st="run";});
handled.add(k);
break;
}
}
}














{
const ui=fx.ops.findIndex(o=> o[0]==="untapAlly");
if(ui >=0){
const di=fx.ops.findIndex(o=> o[0]==="selfDestruct"&&o[1]==="end");
if(di >=0){
fx.ops[ui]=["untapAlly",fx.ops[ui][1],{sd:"end"}];
fx.ops.splice(di,1);
}
}
}























fx.clauses.forEach(cl=>{
if(cl.st !=="run")return;
const low=levelIdiom(clean(cl.t).toLowerCase().replace(/\.$/,"").replace(/^-\s*/,""));
const q=quotedText(low);
if(q==null||quotedOnHit(low)||quotedStatic(low)||quotedAtkHero(low))return;










if(fx.auraWeapon&& /are weapons with (?:\d+ )?base/.test(low))return;

if(/^when the combat chain closes, destroy this\.?$/.test(q)
&&[fx.payCost,fx.optCost].some(x=> x&&(x.ops||[]).some(o=> o[0]==="breakAtClose")))return;
fx.quotedUnread=[...(fx.quotedUnread||[]),q];
});
applyOverride(card,fx);
const tl=clean(card.tx||"").toLowerCase();















const am=tl.match(/as an additional cost to play(?: this| [a-z',\-! ]{2,30}?)?,? (you may )?discard (a|an|one|two|\d+) (random )?cards?/);
if(am&&!am[1])fx.addCost={discard:num(am[2]),random:!!am[3]};












{
const ap=clean(card.tx||"").toLowerCase()
.match(/as an additional cost to (?:play|activate) this, you may pay ((?:\{r\})+|\d+)/);
if(ap)fx.addPay={cost: /^\d+$/.test(ap[1])?+ap[1]:(ap[1].match(/\{r\}/g)||[]).length};
}



















{





const pf=levelIdiom(tl).match(/this(?:'s)? \{p\} is equal to (\d+) plus the number of ([^.]+)\.?/);
const pk=pf&&perCountKey(PER_COUNT["{p}"],pf[2]);
if(pk){
fx.powFormula={base:+pf[1],per:pk};






const FORM= /\{p\} is equal to \d+ plus the number of /i;
fx.clauses.forEach(cl=>{if(cl.st==="skip"&&FORM.test(clean(cl.t)))cl.st="run";});
}
}






















const chgm=tl.match(/as an additional cost to play(?: this| [a-z' ]+)?,? you may charge your (?:hero'?s? )?soul( any number of times)?/);
if(chgm)fx.chargeCost={multi:!!chgm[1]};

const dl=tl.match(/can only defend an attack with (\d+) or less base \{p\}/);
if(dl)fx.defLimit=+dl[1];










let pm;
if(pm=tl.match(/play this only if you'?(?:ve| have) pitched a card with (\d+) or more \{p\} this turn/))
fx.playIf={kind:"pitchPow",n:+pm[1],why:`you haven't pitched a card with ${pm[1]} or more power this turn`};
else if(pm=tl.match(/play this only if you'?(?:ve| have) discarded a card with (\d+) or more \{p\} this turn/))
fx.playIf={kind:"discardPow",n:+pm[1],why:`you haven't discarded a card with ${pm[1]} or more power this turn`};
else if(pm=tl.match(/play this only if an? (red|yellow|blue) card has been put into your soul this turn/))
fx.playIf={kind:"soulPitch",pitch:{red:1,yellow:2,blue:3}[pm[1]],
why:`no ${pm[1]} card has been put into your soul this turn`};

else if(/\bif you are marked, you can.?t play this/.test(tl))
fx.playIf={kind:"notMarked",why:"you are marked"};


else if(/play this only if/.test(tl))
fx.playIf={kind:"unreadable",why:"its printed play condition isn't modelled yet"};


if(/when this is discarded at random, put it on the bottom of (?:its owner'?s?|your) deck/.test(tl))
fx.bottomOnDiscard=true;

if(/can'?t be defended by equipment/.test(tl))fx.noEquipDefend=true;













let ag;
const ACT_ONLY="activate this(?: ability)? only ";
const A=re=> new RegExp(ACT_ONLY + re);
const YOUVE="you'?(?:ve| have) ";
if(ag=tl.match(A("if " + YOUVE + "attacked with a ([a-z' -]+) this turn")))
fx.activateIf={kind:"atkNamed",name:ag[1].trim(),why:`you haven't attacked with a ${ag[1].trim()} this turn`};
else if(ag=tl.match(A("if " + YOUVE + "hit (\\d+) or more times this combat chain")))
fx.activateIf={kind:"hits",n:+ag[1],why:`you haven't hit ${ag[1]} or more times on this chain`};
else if(tl.match(A("if " + YOUVE + "boosted this turn")))
fx.activateIf={kind:"boosted",why:"you haven't boosted this turn"};
else if(ag=tl.match(A("if you control a card with (\\d+) or more \\{p\\}")))
fx.activateIf={kind:"controlPow",n:+ag[1],why:`you control nothing with ${ag[1]} or more power`};
else if(tl.match(A("while this card is defending")))
fx.activateIf={kind:"defending",why:"this card isn't defending"};
else if(tl.match(A("during an opponent'?s? turn")))
fx.activateIf={kind:"foeTurn",why:"it's your turn, not your opponent's"};








else if(tl.match(A("if " + YOUVE + "played a card from (?:a|your) banished zone this turn")))
fx.activateIf={kind:"banPlayed",why:"you haven't played a card from a banished zone this turn"};
else if(ag=tl.match(A("if " + YOUVE + "played an? ([a-z' -]+) this turn")))
{



const nm=ag[1].trim(),at=tl.indexOf(nm);
const shown=at >=0?clean(card.tx||"").substr(at,nm.length):nm;
fx.activateIf={kind:"playedNamed",name:nm,why:`you haven't played a ${shown} this turn`};
}





else if(ag=tl.match(A("if you control an aura of (suspense)\\b")))
fx.activateIf={kind:"auraOf",kw:ag[1],why:`you control no aura of ${ag[1]}`};















else if(ag=tl.match(A("if you control an? ([a-z]+) attack\\b"))){
const at=tl.indexOf(ag[1],tl.indexOf("only if you control"));
const shown=at >=0?clean(card.tx||"").substr(at,ag[1].length):ag[1];
fx.activateIf={kind:"ctrlAtkOf",cls:ag[1],why:`you control no ${shown} attack on the combat chain`};
}











else if(new RegExp(ACT_ONLY).test(tl))
fx.activateIf={kind:"unreadable",why:"its printed activation condition isn't modelled yet"};















if(/\b(?:play|played)\b[^.]{0,20}\bthis\b[^.]{0,30}?\bfrom (?:your |the |its owner'?s )?graveyard/.test(tl)
|| /\bthis\b[^.]{0,30}?\b(?:may|can) be played from (?:your |the )?graveyard/.test(tl))fx.fromGY=true;
if(/\b(?:play|played)\b[^.]{0,20}\bthis\b[^.]{0,30}?\bfrom (?:your |the |its owner'?s )?banish/.test(tl)
|| /\bthis\b[^.]{0,30}?\b(?:may|can) be played from (?:your |the )?banish/.test(tl))fx.fromBan=true;




























{
const ti=fx.clauses.findIndex(c=> ARS_TURN.test(c.t.trim()));
if(ti >=0){
let grant=null,gi=-1;
fx.clauses.forEach((c,i)=>{
const g2=arsGrant(c.t);
if(g2&&!grant){grant=g2;gi=i;}
});
fx.ops=[...fx.ops,["arsTurn",grant]];
[ti,gi].forEach(i=>{if(i >=0&&fx.clauses[i].st==="skip")fx.clauses[i].st="run";});
}
}




















{
const tm=fx.clauses.map(c=> c.t.toLowerCase().match(
/^whenever an? ([a-z]+) is put face.?up into your arsenal from your deck, you may pay ((?:\{r\})+)$/));
const ti=tm.findIndex(Boolean);
if(ti >=0){
const ri=fx.clauses.findIndex(c=> /^if you do,/i.test(c.t));
const rc=ri >=0?classifyClause(fx.clauses[ri].t.toLowerCase().replace(/^if you do,\s*/,"")):null;


if(rc&&rc.status==="run"&&rc.ops&&rc.ops.length&&!rc.cond){
fx.arsUpDeck={
tt:tm[ti][1],
pay:(tm[ti][2].match(/\{r\}/g)||[]).length,
ops:rc.ops.map(op=> op[0]==="aim"?["aim",op[1],"arsenal"]:op)
};
[ti,ri].forEach(i=>{if(i >=0&&fx.clauses[i].st==="skip")fx.clauses[i].st="run";});
}
}
}






















{













const soulPut=t=> /^put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul\.?$/i.test(t)
||(/:\s*put (?:a|an|one) card from your hand into your (?:hero'?s? )?soul\.?$/i.test(t)
&&!!parseHeroPower(card.tx||"",true));
const pi=fx.clauses.findIndex(c=> soulPut(clean(c.t)));
if(pi >=0){
const ri=fx.clauses.findIndex(c=>
/^if it(?:'|\u2019)?s? (?:is )?[a-z]+, /i.test(clean(c.t)));
const rm=ri >=0?clean(fx.clauses[ri].t)
.match(/^if it(?:'|\u2019)?s? (?:is )?([a-z]+),\s*(.+?)\.?$/i):null;
const rc=rm?classifyClause(rm[2].toLowerCase()):null;
if(rc&&rc.status==="run"&&rc.ops&&rc.ops.length&&!rc.cond&&!rc.onHit){
const put=(fx.ops||[]).find(o=> o[0]==="pickPrompt"&&o[1]&&o[1].to==="soul");






if(put)put[1].classRider={cls:rm[1].toLowerCase(),ops:rc.ops};
if(fx.clauses[ri].st==="skip")fx.clauses[ri].st="run";
}
}
}




















{
const ci=fx.clauses.findIndex(c=> CYC_BOTTOM.test(c.t));
const pi=fx.clauses.findIndex(c=> CYC_PUT.test(c.t));
if(ci >=0&&pi >=0){





let grant=null,gi=-1;
fx.clauses.forEach((c,i)=>{
const g2=arsGrant(c.t);
if(g2&&!grant){grant=g2;gi=i;}
});




fx.ops=[...fx.ops,["arsCycle",grant]];
[ci,pi,gi].forEach(i=>{if(i >=0&&fx.clauses[i].st==="skip")fx.clauses[i].st="run";});
}
}
const apm=tl.match(/you may put an? ([a-z ]+?) (?:card )?from your hand face.?up into your arsenal/)
||tl.match(/you may put an? ([a-z ]+?) (?:card )?face.?up into your arsenal/);
if(apm){
const subj=apm[1].trim();
if(/^arrows?$/.test(subj)){
fx.arsenalPut={filter:{tt:"arrow"}};















const pc=fx.clauses.find(c=> c.st==="skip"&&ARS_PUT.test(c.t));
if(pc)pc.st="run";





if(/if you have no cards in your arsenal/.test(tl))fx.arsenalPut.needEmpty=true;




const stm=tl.match(/\bit (?:gains?|gets?)\s*\+(\d+)\s*\{p\}\s*until end of turn/);
if(stm)fx.arsenalPut.stamp=[["self",+stm[1]]];



const rdm=tl.match(/into your arsenal\.\s*if you do,\s*([^.]+)\./);
if(rdm){
const rc=classifyClause(rdm[1]);
if(rc&&rc.status==="run"&&rc.ops&&rc.ops.length&&!rc.cond){
fx.arsenalPut.ops=rc.ops;





const ic=fx.clauses.find(c=> c.st==="skip"&& /if you do/i.test(c.t));
if(ic)ic.st="run";
}
}
}
}







































fx.handAbility=parseHandAbility(card);
if(fx.handAbility){
const HA= /^(?:once per turn )?instant\s*[-—]/i;
fx.clauses.forEach(cl=>{if(cl.st==="skip"&&HA.test(cl.t))cl.st="run";});
}













{
const rxAb=parseHeroPower(card.tx||"",true);
if(rxAb&&rxAb.kind==="attackRx"){
const RA= /^(?:once per turn )?attack reaction\s*[-—]/i;
fx.clauses.forEach(cl=>{if(cl.st==="skip"&&RA.test(cl.t))cl.st="run";});
}
}
const runs=fx.clauses.filter(x=>x.st!=="skip").length;
fx.tier=fx.clauses.length===0?"full":runs===fx.clauses.length?"full":runs>0?"part":"none";











fx.playable=!!fx.daggerJab
||fx.ops.length>0||fx.onHit.length>0||(fx.onHitHero||[]).length>0
||(fx.onAtkHero||[]).length>0||(fx.onDeath||[]).length>0
||(fx.onLeave||[]).length>0
||fx.conds.length>0||!!fx.perm||fx.ga;
FXMEMO.set(key,fx);
return fx;
}
function parseHeroPower(tx,allowDestroy){
const t=clean(tx);



















const m=t.match(/(?:^|[^a-z])(once per turn )?(attack reaction|action|instant)\s*[-—]*\s*([^:]{0,40}?):\s*([^.]+)/i);
if(!m)return null;
const costStr=(m[3]||"").trim();




const kind=m[2].toLowerCase()==="attack reaction"?"attackRx":m[2].toLowerCase();
const sd=allowDestroy&& /\bdestroy\b/i.test(costStr);










const ctrM=costStr.match(/^remove (x|\d+) ([a-z]+) counters? from /i);
if(ctrM){
const eff0=classifyClause(m[4]);
if(!eff0||eff0.status !=="run")return null;
const after0=t.slice(m.index + m[0].length);
return{cost:0,ga: /^\.?\s*go again/i.test(after0),sd:false,
kind,
ctr:{kind:ctrM[2].toLowerCase(),x: /^x$/i.test(ctrM[1])?"x":+ctrM[1]},
eff:m[4].trim(),
label:(m[1]?"once/turn: ":"")+ m[4].trim()};
}













































const pipM=costStr.match(/^((?:\{r\})+),\s*(banish .*)$/i);
const pips=pipM?(pipM[1].match(/\{r\}/gi)||[]).length:0;
const soulM=(pipM?pipM[2]:costStr).match(/^banish (this and )?(a|an|one|two|three|\d+) cards? from (?:your|[a-z][a-z' -]*'s) (?:hero'?s? )?soul$/i);
if(soulM){



if(/^attack\b/i.test(String(m[4]||"").trim()))return null;
const eff1=classifyClause(m[4]);
if(!eff1||eff1.status !=="run"||eff1.cond||eff1.onHit)return null;
const after1=t.slice(m.index + m[0].length);
const nSoul={a:1,an:1,one:1,two:2,three:3}[soulM[2].toLowerCase()]||+soulM[2];
const selfB=!!soulM[1];
return{cost:pips,ga: /^\.?\s*go again/i.test(after1),sd:false,kind,
soul:nSoul,selfBanish:selfB,eff:m[4].trim(),
label:(m[1]?"once/turn: ":"")+(pips?"{r}".repeat(pips)+ ", ":"")+ "banish "
+(selfB?"this and ":"")+ nSoul
+ " from your soul: " + m[4].trim()};
}







































































const destM=costStr.match(/^(?:\{t\},? )?[Dd]estroy (this and )?(?:a|an|one) ([A-Z][A-Za-z'\u2019 -]*?) you control$/);









if(destM&&destM[1]&&!allowDestroy)return null;
if(destM){
const eff2=classifyClause(m[4]);
if(!eff2||eff2.status !=="run"||eff2.cond||eff2.onHit)return null;
const after2=t.slice(m.index + m[0].length);
return{cost:0,ga: /^\.?\s*go again/i.test(after2),sd:!!destM[1],kind,
destroyBoard:destM[2].trim(),eff:m[4].trim(),
label:(m[1]?"once/turn: ":"")+ "destroy "
+(destM[1]?"this and ":"")+ "a " + destM[2].trim()
+ ": " + m[4].trim()};
}


























const flipM=costStr.match(/^((?:\{r\})*)\s*,?\s*turn this face-?up$/i);
if(flipM){
const eff3=classifyClause(m[4]);
if(!eff3||eff3.status !=="run"||eff3.cond||eff3.onHit)return null;
const after3=t.slice(m.index + m[0].length);
return{cost:(flipM[1].match(/\{r\}/gi)||[]).length,ga: /^\.?\s*go again/i.test(after3),
sd:false,kind,flipUp:true,eff:m[4].trim(),
label:(m[1]?"once/turn: ":"")+ "turn face-up: " + m[4].trim()};
}













if(kind==="attackRx"&& /^(?:this|it)\b/i.test((m[4]||"").trim()))return null;



































{
const dcm=costStr.match(/^discard (an?|another) ([a-z][a-z -]*?)(, destroy this)?$/i);
if(dcm&&(!dcm[3]||allowDestroy)){
const filt=dcm[2]&&optFilter(dcm[1]+ " " + dcm[2]);
if(!filt)return null;
const eff2=classifyClause(m[4]);
if(!eff2||eff2.status !=="run")return null;
return{cost:0,ga: /^\.?\s*go again/i.test(t.slice(m.index + m[0].length)),
sd:!!dcm[3],kind,discardCost:{filter:filt,subject:dcm[2].trim()},
eff:m[4].trim(),
label:(m[1]?"once/turn: ":"")+ "discard " + dcm[2].trim()
+(dcm[3]?", destroy this":"")+ ": " + m[4].trim()};
}
}
if(!sd&& /(discard|banish|remove|destroy|sacrifice|put |reveal|soul|life|\{h\})/i.test(costStr))return null;
if(sd&& /(discard|banish|remove|sacrifice|put |reveal|soul|life|\{h\})/i.test(costStr))return null;



















if(sd&& /^destroy this and /i.test(costStr))return null;
const dm=costStr.match(/(\d+)/);
const rsym=(costStr.match(/\{r\}/gi)||[]).length;
















const csym=(costStr.match(/\{c\}/gi)||[]).length;
const cost=dm?+dm[1]:rsym + csym;
const eff=classifyClause(m[4]);











const xsym=(costStr.match(/\{x\}/gi)||[]).length;
const xPick=!!(eff&&eff.status==="run"
&&(eff.ops||[]).some(o=> o[0]==="pickPrompt"&&o[1]&&o[1].xOf));
if(!!xsym !==xPick)return null;



































const _jabM=m[4].trim().match(JAB_HEAD);

















const ctrFill=!!(eff&&eff.status==="run"&&eff.ops.every(o=> o[0]==="ctrSrc"));
const arsPut=ARS_PUT.test(m[4])||CYC_BOTTOM.test(m[4].trim())||ARS_TURN.test(m[4].trim())
||!!(_jabM&&optFilter(_jabM[1].trim()))||ctrFill;
if(!arsPut&&(!eff||eff.status!=="run"||eff.cond||eff.onHit))return null;
const after=t.slice(m.index + m[0].length);
const ga= /^\.?\s*go again/i.test(after);
return Object.assign({cost,ga,sd:!!sd,kind,eff:m[4].trim(),
label:(sd?"destroy: ":(m[1]?"once/turn: ":""))+m[4].trim()
+(xsym?" [" + "X".repeat(xsym)+(cost?"+" + cost + "r":"")+ "]"
:cost?" ["+cost+(csym?"c":"r")+"]":"")+(ga?" · go again":"")},



csym?{chi:csym}:{},xsym?{x:xsym}:{});
}





















function parseHandAbility(c){
const t=clean((c&&c.tx)||"");
const m=t.match(/(once per turn )?instant\s*[-—]*\s*discard (this|a card)\s*:\s*([^.]+)/i);
if(!m)return null;
const eff=classifyClause(m[3]);


if(!eff||eff.status !=="run"||eff.cond||eff.onHit)return null;
return{oncePerTurn:!!m[1],cost: /this/i.test(m[2])?"self":"card",
kind:"instant",eff:m[3].trim(),ops:eff.ops};
}




function runeRed(c){const m=clean(c.tx||"").toLowerCase().match(/costs? (?:\{r\}|\{?(\d+)\}?|a|an|one) less(?: to play)? for each runechant/);return m?(m[1]?+m[1]:1):0;}









function boardRed(c,sd){
const m=clean(c.tx||"").toLowerCase().match(/if you control (?:a|an) ([a-z' -]+), this costs \{r\} less to play/);
if(!m||!sd||!sd.board)return 0;
const want=norm(m[1]);
return sd.board.some(b=> norm(((b&&b.card&&b.card.name)||""))===want)?1:0;
}

























const isRunechantCard=c=> !!c&&(norm(c.name)==="runechant"||fxParse(c).countsAs==="runechant");
const isRunechant=b=> !!(b&&b.card&&isRunechantCard(b.card));
const runeCount=sd=>(sd&&sd.board)?sd.board.filter(isRunechant).length:0;

const isAura=b=> !!(b&&(b.kind==="aura"||(b.card&& /\baura\b/i.test(b.card.tt||""))));
const auraCount=sd=>(sd&&sd.board)?sd.board.filter(isAura).length:0;






























const rCost=s=> /^\d+$/.test(String(s||""))?+s:(String(s||"").match(/\{r\}/g)||[]).length;

const isFrostbite=b=> !!(b&&b.card&&norm(b.card.name)==="frostbite");




const frostCount=sd=>(sd&&sd.board)?sd.board.filter(isFrostbite).length:0;






const isFrailty=b=> !!(b&&b.card&&norm(b.card.name)==="frailty");
const frailtyCount=sd=>(sd&&sd.board)?sd.board.filter(isFrailty).length:0;



































const CHI_TYPE="Chi";















const PITCH_CEIL=3;
let LEAN=0;
function leanScope(fn){LEAN++;try{return fn();}finally{LEAN--;}}
const leanPh=c=> LEAN > 0&&!!c&&c.hidden===true&& /^\?/.test(String(c.uid));
const pitchOf=c=> leanPh(c)?PITCH_CEIL:((c&&c.pitch)||0);










const chiValue=c=> leanPh(c)?PITCH_CEIL:(c&&(c.ty||[]).indexOf(CHI_TYPE)>=0)?(c.pitch||0):0;



const chiSum=cards=>(cards||[]).reduce((t,c)=> t + chiValue(c),0);







const chiFloating=sd=> !sd?0:Math.min(sd.res||0,chiSum(sd.pitch||[]));





























const pitchExcessWhy=(sd,sel,need,chiCost)=>{
sel=(sel||[]).filter(Boolean);
if(!sel.length)return null;
const res=(sd&&sd.res)||0,chi0=chiFloating(sd);
const unmet=T=> res + T.reduce((t,c)=> t +((c&&c.pitch)||0),0)<(need||0)
||((chiCost||0)> 0&&chi0 + chiSum(T)< chiCost);
if(sel.some((_,i)=> unmet(sel.filter((__,j)=> j !==i))))return null;
return "that is more than the cost needs — a card is pitched only while the cost is unpaid, so take one back";
};




























const handFree=(sd,self)=> !sd?[]:(sd.hand||[])
.filter(c=> c&&!(self&&c.uid===self.uid)&&(sd.blockH||[]).indexOf(c.uid)< 0);
const isDeclaredDefender=(sd,uid)=> !!sd&&(sd.blockH||[]).indexOf(uid)>=0;











const rxDefenders=sd=>{
const ls=(sd&&sd.blockRx)||[];
return{all:ls.length,fromHand:ls.filter(l=> l&&l.from==="hand").length};
};
const payCeiling=(sd,self)=> handFree(sd,self)
.reduce((t,c)=> t + pitchOf(c),0);
const chiCeiling=(sd,self)=> !sd?0:chiFloating(sd)+ chiSum(handFree(sd,self));




































const kwAmount=(c,kw)=>{
const list=(c&&c.kw)||[];
for(const raw of list){
const m=String(raw).trim().match(new RegExp("^" + kw + "\\s*(\\d+|x)?$","i"));
if(!m)continue;
if(!m[1]||String(m[1]).toLowerCase()==="x")return null;
return +m[1];
}
return 0;
};
const arcaneBarrier=c=> kwAmount(c,"arcane barrier");
const spellvoid=c=> kwAmount(c,"spellvoid");




const SPELLVOID_X= /^spellvoid x, where x is the number of chain links you control$/;
function spellvoidX(c){
if(!c||kwAmount(c,"spellvoid")!==null)return false;
return String(c.tx||"").split(/\n+/).some(l=> SPELLVOID_X.test(clean(l).toLowerCase().replace(/\.\s*$/,"")));
}






function linksControlled(g,seat){
if(!g)return 0;
const p=g.pend;
const mine=p?(p.by==null?g.turnPlayer===seat:p.by===seat):g.turnPlayer===seat;
if(!mine)return 0;
return(g.chain||[]).filter(l=> l&&l.kind==="atk").length +(p?1:0);
}













function arcaneSoaks(sd,o){
const out=[];
for(const p of((sd&&sd.gear)||[])){
if(!abilitiesLive(p))continue;
const ab=arcaneBarrier(p);
if(ab)out.push({uid:p.uid,name:p.name,kind:"barrier",amount:ab,cost:ab});



const sv=spellvoidX(p)?((o&&o.links)||0):spellvoid(p);
if(sv)out.push({uid:p.uid,name:p.name,kind:"spellvoid",amount:sv,cost:0});
}


return out.sort((a,b)=> b.amount - a.amount||String(a.uid).localeCompare(String(b.uid)));
}


















const arsCap=sd=>(sd&&sd.arsCap)||1;
const arsCount=sd=>(sd&&sd.arsenal)?1:0;
const arsFree=sd=> arsCap(sd)- arsCount(sd);
const arsEmpty=sd=> arsCount(sd)===0;



















function nextTurnTax(sd){
return((sd&&sd.nextTurn)||[])
.filter(e=> e&&e.ready&&!e.spent&&e.kind==="firstActionTax")
.reduce((a,e)=> a +(e.amt||0),0);
}




function nextTurnHas(sd,kind){
return((sd&&sd.nextTurn)||[])
.some(e=> e&&e.ready&&!e.spent&&e.kind===kind);
}

















function nextTurnBars(sd,card,from){
if(!card)return null;




if(from==="banish"&&((sd&&sd.nextTurn)||[]).some(e=> e&&!e.spent&&e.kind==="noBanPlay"))
return "cards can't be played from the banished zone until the end of this hero's next turn";
if(!isAtkActionCard(card))return null;
for(const e of((sd&&sd.nextTurn)||[])){
if(!e||!e.ready||e.spent||e.kind !=="noSmallAtk")continue;
if((card.power||0)<=(e.amt||0))
return "the crush still holds — attack action cards with "
+ e.amt + " or less base power can't be played this phase";
}
return null;
}
function nextTurnDebuff(sd,kind){
return((sd&&sd.nextTurn)||[])
.filter(e=> e&&e.ready&&!e.spent&&e.kind===kind)
.reduce((a,e)=> a +(e.amt||0),0);
}


































function heaveOf(c){
const kws=[...((c&&c.kw)||[]),...String((c&&c.tx)||"").split("\n")];
for(const k of kws){
const m=clean(String(k)).match(/^heave (\d+)$/i);
if(m)return{n:+m[1]};
}
return null;
}

function costOffFor(c,sd){
const e=((sd&&sd.costOff)||[]).find(x=> x&&qualMatches(x.q,c));
return e?(e.amt||0):0;
}






























function markRed(c){
const m=clean((c&&c.tx)||"").toLowerCase()
.match(/if the defending hero is marked, this costs ((?:\{r\})+|\d+) less to play/);
if(!m)return 0;
return /^\d+$/.test(m[1])?+m[1]:(m[1].match(/\{r\}/g)||[]).length;
}


























function isActivation(c,route){
if(route==="ally"||route==="aura"||route==="handAbility")return true;
return !!c&&(/\b(?:Hero|Equipment|Arena) Ability$/.test(c.tt||"")
||(c.ty||[]).indexOf("Weapon")>=0);
}





function isActionPaid(c,route){
if(route==="ally"||route==="aura")return true;


if(route==="handAbility"){
const ha=c&&fxParse(c).handAbility;
return !!ha&&ha.kind !=="instant";
}
if(!c)return false;
if(isActivation(c))return !c._instant&&!c._attackRx;
return(c.ty||[]).indexOf("Action")>=0;
}




function handAbilityTax(c,sd,o){
return(c&&fxParse(c).handAbility)?costTaxes(c,sd,o,"handAbility"):0;
}


function costTaxes(c,sd,o,route){
o=o||{};
return frostCount(sd)
+(isActionPaid(c,route)?nextTurnTax(sd):0)
+(isActivation(c,route)?0:(o.costTax||0));
}











function effCost(c,sd,o){
o=o||{};





const stamp=(c&&c._banCostOff)||0;

const mk=o.foeMarked?markRed(c):0;
const dyn=((c&&c._dracDiscount)?c._dracDiscount *(o.dracLinks||0):0)+ stamp + mk;













const xPart=(c&&(c.cx||c._xPips))?(c.cx||c._xPips)*(o.x||0):0;
return Math.max(0,(c.cost||0)+xPart-runeRed(c)*runeCount(sd)-boardRed(c,sd)-costOffFor(c,sd)-dyn)
+ costTaxes(c,sd,o);
}


















function costCtx(g,seat){
g=g||{};
const i=seat==null?(g.actor||0):seat;

return{dracLinks:dracLinksNow(g,i),






costTax:+(g.costTax||0),


x:+(g._x||0),
foeMarked:!!(g.pend&&(((g.sides||[])[1 - i])||{}).marked)};
}








function dracLinks(chain,seat){
return(chain||[]).filter(l=> l&&l.drac&&l.kind==="atk"
&&(seat==null||l.by==null||l.by===seat)).length;
}


















const dracNow=(card,sd)=> !!card&&(/draconic/i.test(card.tt||"")||!!card._drac
||!!(sd&&(sd.dracNext||sd.dracChain)));
function dracLinksNow(g,seat){
g=g||{};
const p=g.pend;
const open=!!(p&&p.card&&!p.linked&&(seat==null||p.by==null||p.by===seat)
&&dracNow(p.card,(g.sides||[])[p.by !=null?p.by:(g.actor||0)]));
return dracLinks(g.chain,seat)+(open?1:0);
}






















function chainHits(chain){
return(chain||[]).filter(l=> l&&l.kind==="atk"&&(l.dmg||0)> 0).length;
}
function weaponCost(tx){




const t=clean(tx||"");
const m=t.match(/((?:once per turn )?)action\s*[-—]*\s*([^:]{0,90}?):\s*attack\b/i);
if(!m)return null;
const cs=(m[2]||"").trim();


































const dm=cs.match(/(\d+)\s*(?:resource|\{r\})/i);
const rs=(cs.match(/\{r\}/gi)||[]).length;





















return{cost:dm?+dm[1]:rs,
addRust:/rust counter/i.test(cs),
needSteam:/remove a steam counter/i.test(cs),
taps: /\{t\}/i.test(cs),
oncePerTurn:!!m[1]};
}































function allyAttack(c){
if(!c)return null;
const wc=weaponCost(c.tx||"");
if(!wc)return null;
if(!(c.power !=null&&c.power !==""&&+c.power > 0))return null;
return{cost:wc.cost,taps:wc.taps,oncePerTurn:wc.oncePerTurn,ga:attackLineGa(c)};
}






























const RX_AURA_GRANT= /(?:^|\. )(?:during your (turn|action phase), )?(?:auras you control with ward|([a-z]+) auras you control) are weapons with (?:base \{p\} equal to their ward|(\d+) base \{p\}) and "([^"]+)"/;
function auraWeaponGrant(c){
if(!c)return null;
const t=clean(c.tx||"").toLowerCase();
const m0=t.match(RX_AURA_GRANT);
if(!m0)return null;

if(!m0[2]!==!m0[3])return null;
const m=[m0[0],m0[4]];
const wc=weaponCost(m[1]);
if(!wc)return null;





const ga= /your aura attacks with one or more \+1\{p\} counters get go again/.test(t);
return{cost:wc.cost,taps:wc.taps,oncePerTurn:wc.oncePerTurn,
gaWithCounters:ga,ownTurnOnly:!!m0[1],
cls:m0[2]||null,basePow:m0[3]?+m0[3]:null,
ga: /:\s*attack\.?\s*go again\b/.test(m[1])};
}

















function wardValue(c){
if(!c)return 0;
const line=String(c.tx||"").split(/\n+/).map(l=> clean(l).trim().toLowerCase())
.find(l=> /^ward\s+\d+$/.test(l));
return line?+line.split(/\s+/)[1]:0;
}


































function wardBearers(sd){
if(!sd)return[];
const out=[];
for(const b of(sd.board||[])){
if(!b||!b.card)continue;
const w=wardValue(b.card);
if(w > 0)out.push({where:"board",uid:b.uid,card:b.card,ward:w,ent:b});
}
for(const gp of(sd.gear||[])){
if(!abilitiesLive(gp))continue;
const w=wardValue(gp);
if(w > 0)out.push({where:"gear",uid:gp.uid,card:gp,ward:w,ent:gp});
}
const zone=x=> x.where==="board"?0:1;
const held=x=> Object.values((sd.counters||{})[x.uid]||{}).reduce((n,v)=> n +(typeof v==="number"?v:0),0);
return out.sort((a,b)=>
a.ward - b.ward||zone(a)- zone(b)||held(a)- held(b)
||(String(a.uid)< String(b.uid)?-1:String(a.uid)> String(b.uid)?1:0));
}



function wardDefault(bearers,left){
if(!bearers||!bearers.length)return null;
const most=bearers[bearers.length - 1].ward;
return bearers.find(x=> x.ward >=left)||bearers.find(x=> x.ward===most);
}






function wardAsk(sd,left,only){
if(!sd||!(left > 0))return null;
const ok=only?new Set(only.map(String)):null;
const list=wardBearers(sd).filter(x=> !ok||ok.has(String(x.uid)));
if(list.length < 2||list.reduce((a,x)=> a + x.ward,0)<=left)return null;
const used=sd.weaponUsed||{},ctr=x=>(sd.counters||{})[x.uid]||{};
const face=x=>[x.where,x.card.name,x.ward,!!x.ent.spent,x.ent.susp||0,!!used["aura" + x.uid],
Object.keys(ctr(x)).filter(k=> ctr(x)[k]).sort().map(k=> k + ":" + ctr(x)[k]).join(",")].join("|");
const kinds=new Map();
for(const x of list)kinds.set(face(x),[...(kinds.get(face(x))||[]),x]);
if(kinds.size < 2)return null;
const first=wardDefault(list,left);
const shown=[...kinds.values()].map(k=>({...k[0],ctr:ctr(k[0]),same:k.length}));
return[...shown.filter(x=> x.uid===first.uid),...shown.filter(x=> x.uid !==first.uid)];
}












function wardTotal(sd){
if(!sd)return 0;

return(sd.ward||0)+(sd.wardNext||[]).reduce((a,x)=> a +((x&&x.n)||0),0)
+ wardBearers(sd).reduce((a,x)=> a + x.ward,0);
}


















function auraAttackOf(card,sd,o){
o=o||{};
if(!card||!sd)return null;
const w=wardValue(card);
if(o.yourTurn !==true)return null;





const tys=(card.ty||[]).map(x=> String(x).toLowerCase());
const g=(sd.gear||[])
.map(x=> abilitiesLive(x)?auraWeaponGrant(x):null)
.find(gr=> gr&&(gr.cls?(tys.indexOf("aura")>=0&&tys.indexOf(gr.cls)>=0):w > 0));
if(!g)return null;











let cost=g.cost;
const d=o.discount;
if(d&&d.amt&&d.name
&&String(card.name||"").toLowerCase()===String(d.name).toLowerCase()
&&!((sd.hist||{}).auraAtkNames||[])
.some(n=> String(n).toLowerCase()===String(d.name).toLowerCase()))
cost=Math.max(0,cost - d.amt);
return{cost,taps:g.taps,oncePerTurn:g.oncePerTurn,
power:g.basePow !=null?g.basePow:w,gaWithCounters:!!g.gaWithCounters,ga:!!g.ga};
}






function attackLineGa(c){
if(!c||printedKw(c,"go again"))return false;
return String(c.tx||"").split(/\n+/).some(l=>
/^(?:once per turn\s+)?(?:action|instant)\s*[-\u2014][^\n]*:\s*attack\b[^\n]*\bgo again\b/i.test(l.trim()));
}










function abilityGa(c){
if(!c)return false;
if(printedKw(c,"go again"))return false;
return String(c.tx||"").split(/\n+/).some(l=>
/^(?:once per turn\s+)?(?:action|instant)\s*[-\u2014][^\n]*\bgo again\b/i.test(l.trim()));
}






















function tapsToActivate(tx){












const line=String(tx||"").split(/\n+/).map(l=> clean(l))
.find(l=> /^(?:once per turn )?(?:action|instant)\s*[-—]/i.test(l))||"";
const cost=(line.split(":")[0]||"");
return /\{t\}/i.test(cost);
}















function instantAbilityReady(gr,sd){
if(!gr||!gr.pow||gr.destroyed)return false;
if(!gr.powCard||!gr.powCard._instant)return false;
const used=(sd&&sd.weaponUsed)||{};
return !used["gp" + gr.uid];
}
function perTurnCleared(sd){
const used=(sd&&sd.weaponUsed)||{};
const out={};
for(const uid of Object.keys(used)){
if(!used[uid])continue;




const bare=String(uid).replace(/^(?:gp|bp)/,"");







const piece=((sd&&sd.gear)||[])
.find(x=> x&&(String(x.uid)===String(uid)||String(x.uid)===bare));
if(!piece)continue;
const wc=weaponCost(piece.tx||"");
if((wc&&wc.taps)||tapsToActivate(piece.tx||""))
out[uid]=true;
}
return out;
}












const hasKw=(c,k)=>(c.kw||[]).some(x=>String(x).toLowerCase().includes(k))||new RegExp("\\b"+k+"\\b","i").test(c.tx||"");




































const isSplit=c=> !!(c&&(c.hz|| /\/\//.test(String(c.tt||""))));



function splitHalves(c){
if(!isSplit(c))return null;
const tts=String(c.tt||"").split("//").map(x=> x.trim());
const nms=String(c.name||"").split("//").map(x=> x.trim());


const lines=String(c.tx||"").split(/\n/);
const at=lines.findIndex(l=> l.trim()==="//");
const txs=at < 0?[c.tx||"",""]
:[lines.slice(0,at).join("\n"),lines.slice(at + 1).join("\n")];
if(tts.length < 2)return null;
return tts.slice(0,2).map((tt,i)=>({



name:nms[i]||nms[0]||c.name,tt,
ty:tt.split(/\s+/).filter(Boolean),
tx:(txs[i]||"").trim(),







kw:[],
pitch:c.pitch,cost:c.cost,def:c.def,power:c.power,
uid:c.uid,_half:i,_of:c.name
}));
}

















function splitFx(card,half){
if(!isSplit(card))return fxParse(card);
const hs=splitHalves(card);
if(!hs)return fxParse(card);
if(half===0||half===1)return fxParse(hs[half]);
const a=fxParse(hs[0]),b=fxParse(hs[1]);





return Object.assign({},a,b,{
ops:[...(b.ops||[]),...(a.ops||[])],
onHit:[...(a.onHit||[]),...(b.onHit||[])],
conds:[...(a.conds||[]),...(b.conds||[])],
ga:!!(a.ga||b.ga),
self:(a.self||0)+(b.self||0),
tier:(a.tier==="full"&&b.tier==="full")?"full":"part"
});
}





function splitCostsAP(card,half,window){
if(!isSplit(card))return costsAP(card,window);
const hs=splitHalves(card);
if(!hs)return costsAP(card,window);
if(half===0||half===1)return costsAP(hs[half],window);










if(half==="both")return costsAP(hs[0],window)||costsAP(hs[1],window);
return costsAP(hs[0],window)&&costsAP(hs[1],window);
}

const frontFace=c=> String((c&&c.tt)||"").split("//")[0];
const isAR=c=> /attack reaction/i.test(frontFace(c));
const isDR=c=> /defense reaction/i.test(frontFace(c));
const isRx=c=> isAR(c)||isDR(c);
const isInstantT=c=> /\binstant\b/i.test(frontFace(c))&&!/reaction/i.test(frontFace(c));



























const isAtkActionCard=c=>{
if(!c)return false;





if(Array.isArray(c.ty)&&c.ty.length&&!/\/\//.test(c.tt||""))
return c.ty.indexOf("Action")>=0&&c.ty.indexOf("Attack")>=0;
const ff=frontFace(c);
return /attack/i.test(ff)&& /action/i.test(ff)&&!/reaction/i.test(ff);
};



const isNonAtkActionCard=c=>{
const ty=(c&&c.ty)||[];
return ty.some(t=> /^action$/i.test(String(t)))
&&!ty.some(t=> /^attack$/i.test(String(t)));
};






const isActionCard=c=>{
const ty=(c&&c.ty)||[];
return ty.some(t=> /^action$/i.test(String(t)));
};




const isArrowCard=c=>{
if(!c)return false;
if(Array.isArray(c.ty)&&c.ty.length&&!/\/\//.test(c.tt||""))
return c.ty.some(t=> /^arrow$/i.test(String(t)));
return /\barrow\b/i.test(frontFace(c));
};







const boostPays=c=>{
if(!c)return false;
if(Array.isArray(c.ty)&&c.ty.length)
return c.ty.some(t=> /^mechanologist$/i.test(String(t)));
return /mechanologist/i.test(String(c.tt||""));
};














































const phantasmPops=c=>{
if(!c)return false;
if((c.power||0)< 6)return false;
if(!isAtkActionCard(c))return false;
return !((c.ty||[]).some(t=> /^illusionist$/i.test(String(t))));
};












const arcAmount=c=> !c?0:(fxParse(c).ops||[])
.filter(o=> o&&o[0]==="arcane"&&typeof o[1]==="number")
.reduce((a,o)=> a + o[1],0);

const zonePow=(c,b)=>(c&&c.power !=null?+c.power:0)
+((b&&b.atkPowOffChain&&isAtkActionCard(c))?b.atkPowOffChain:0);


















































const OFFER_TRIGGERS=["discardRandom","weaponHit","selfHitHero",
"playAura","allyDiesOrPhantasm"];

function payTrigger(phrase){
const p=String(phrase||"").trim().toLowerCase();
let m;
if((m=p.match(/^you discard a random card with (\d+) or more \{p\}$/)))
return{trigger:"discardRandom",trigN:+m[1]};
if(/^an? weapon attack you control hits$/.test(p))
return{trigger:"weaponHit"};











if(/^this hits a hero$/.test(p))
return{trigger:"selfHitHero"};






















if(/^this defends$/.test(p))return{trigger:"defends"};
if(/^you play an aura$/.test(p))return{trigger:"playAura"};




















if(/^an attacking ally you control dies or an attack action card you control is destroyed by phantasm$/.test(p))
return{trigger:"allyDiesOrPhantasm"};
return null;
}

const pow6=(c,b)=> zonePow(c,b)>=6;

























const kwGated=(c,k)=>{
if(!c||!k)return false;
const raw=String(c.tx||"");
const tx=clean(raw);
if(!tx)return false;
const kw=String(k).toLowerCase();
const rx=new RegExp("\\b" + kw.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+ "\\b","i");
if(!rx.test(tx))return false;









if(raw.split(/\n+/).some(l=> new RegExp("^\\**" + kw + "\\**\\.?$","i").test(l.trim())))return false;

const sentences=tx.split(/(?<=\.)\s+|\n+/).filter(s=> rx.test(s));
if(!sentences.length)return false;
return sentences.every(s=>{
const before=s.slice(0,s.search(rx)).toLowerCase();
if(/\b(if|unless)\b/.test(before))return true;
return false;
});
};

const hasKwNow=(c,k)=> hasKw(c,k)&&!kwGated(c,k);



























const printedKw=(c,k)=>{
if(!c||!k)return false;
const raw=String(c.tx||""),kw=String(k).toLowerCase();
const esc=kw.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");


















if(raw.split(/\n+/).some(l=> new RegExp(
"^\\**" + esc + "(?:\\s*\\d+)?\\**\\.?(?:\\s*[-\u2014]\\s|$)","i").test(l.trim())))
return true;
if(!new RegExp("\\b" + esc + "\\b","i").test(raw))
return(c.kw||[]).some(x=> String(x).toLowerCase().includes(kw));
return false;
};




const arsGrantMet=(c,grant)=> !!c&&!!grant
&&(grant.ifKw?printedKw(c,grant.ifKw)
:grant.ifTt?new RegExp("\\b" + grant.ifTt + "\\b","i").test(c.tt||"")
:true);


































const usurps=c=> !!c&&printedKw(c,"usurp");
const usurpTargets=sd=>((sd&&sd.board)||[]).filter(isRunechant);
function usurpOffer(card,sd){
if(!usurps(card))return null;
const seen=new Set(),uids=[];
for(const b of usurpTargets(sd)){
const k=norm(b.card.name);
if(seen.has(k))continue;
seen.add(k);uids.push(b.uid);
}
return uids.length > 1?{uids}:null;
}
function usurpTarget(sd,uid){
const all=usurpTargets(sd);
return(uid !=null&&all.find(b=> b.uid===uid))||all[0]||null;
}

















function bloodDebt(banish){
return(banish||[]).filter(c=> c&&printedKw(c,"blood debt"));
}




































































const handVeiled=(sd,except)=>((sd&&sd.hand)||[]).some(c=> c&&(except==null||c.uid !==except)&&!c._kh);
function fusionOffer(card,sd,uid){
const fx=fxParse(card);
if(!fx.fusionCost||!sd)return null;
const types=fx.fusionCost.types;

const uids=(sd.hand||[])
.filter(c=> c&&c.uid !==(uid !=null?uid:(card&&card.uid)))
.filter(c=> leanPh(c)||types.some(t=>(c.ty||[]).some(x=> String(x).toLowerCase()===t)))
.map(c=> c.uid);
return uids.length?{types,uids}:null;
}

const crankCost=c=> printedKw(c,"crank")
?{kind:"steam",n:1,ops:[["ap",1]]}:null;













































function chargeOffer(card,sd,uid,taken){
const fx=fxParse(card);
if(!fx.chargeCost||!sd)return null;







const skip=new Set([uid !=null?uid:(card&&card.uid),...(taken||[])]);
const uids=(sd.hand||[]).filter(c=> c&&!skip.has(c.uid)).map(c=> c.uid);




return uids.length?{uids,multi:!!fx.chargeCost.multi}:null;
}




















































const blueToGraveThisTurn=o=>(o.blueGY||0)> 0||
(o.grave||[]).some(g=> g&&g._gy !=null&&g._gy===o.turn&&Number(g.pitch)===3);
const playZoneWhy=(c,zone,o)=>{
o=o||{};
if(!c)return "there is no such card";






if(c._frozenBy !=null)return "it is frozen until the start of its freezer's next turn";



if(isArrowCard(c)&&zone !=="arsenal")
return "an arrow is played only from the arsenal; set it there at the end of your turn";

if(zone==="hand"||zone==="arsenal"||zone==="weapon"||zone==="hero")return null;
if(zone==="grave"){
if(fxParse(c).fromGY)return null;




if(c._fd)return "it died face-down, so it cannot be replayed";
return(o.wateryGrave&&blueToGraveThisTurn(o)&&printedKw(c,"watery grave"))?null
:"nothing lets it be played from the graveyard";
}
if(zone==="banish"){
if(fxParse(c).fromBan)return null;
return(c._playTurn !=null&&c._playTurn===o.turn)?null
:"nothing lets it be played from banishment this turn";
}
return "cards are not played from there";
};
const playableFromZone=(c,zone,o)=> !!c&&!playZoneWhy(c,zone,o);













const PLAY_GRANT_STAMPS=["_playTurn","_asInstant","_banPow","_banCostOff","_drac"];
const spendPlayGrant=c=>{
if(!c||!PLAY_GRANT_STAMPS.some(k=> k in c))return c;
const out={...c};
PLAY_GRANT_STAMPS.forEach(k=>{delete out[k];});
return out;
};

















const PLAY_ROUTES=["hand","arsenal","grave","banish"];
const isCardPlay=from=> PLAY_ROUTES.indexOf(from)>=0;
const isNonAtkActionPlay=(c,from,half)=>{
if(!c||!isCardPlay(from))return false;
if(isSplit(c)&&(half===0||half===1)){
const hs=splitHalves(c);
if(hs)return isNonAtkActionCard(hs[half]);
}
return isNonAtkActionCard(c);
};





























const addCostWhy=(sd,c,cost)=>{
const ac=c&&fxParse(c).addCost;
if(!ac||!ac.discard)return null;
const others=((sd&&sd.hand)||[]).filter(x=> !(x&&c&&x.uid===c.uid));
let need=Math.max(0,(cost||0)-((sd&&sd.res)||0));
const ps=others.map(pitchOf).sort((a,b)=> b - a);
let spent=0;
while(need > 0&&spent < ps.length){need -=ps[spent];spent++;}
const left=others.length - spent;
if(left >=ac.discard)return null;
return "its additional cost discards " + ac.discard +(ac.random?" at random":"")
+ ", and " +(spent?"after paying for it ":"")+ "you would hold "
+(left > 0?left:"no")+ " card" +(left===1?"":"s")+ " to discard";
};











function asInstantCond(gate){



if(gate==null)return{when:"always"};




const g=levelIdiom(String(gate).trim().toLowerCase());


if(/^it is not your turn$/.test(g))return{when:"notYourTurn"};




let m=g.match(/^you control an? (.+)$/);
if(m)return{when:"controls",name:m[1].trim()};










m=g.match(/^you have played another ([a-z]+) non-attack action card this turn$/);
if(m)return{when:"playedAnotherCls",cls:m[1]};
return null;
}

function asInstantMet(g,o){
if(!g)return false;
o=o||{};
switch(g.when){
case "always":return true;
case "notYourTurn":return !!o.notYourTurn;



case "controls":
return(o.board||[]).some(b=> b&&b.card
&&String(b.card.name||"").toLowerCase()===g.name);




case "playedAnotherCls":
return((o.hist||{}).playTy||[]).some(ty=>
ty.indexOf(g.cls)>=0&&ty.indexOf("action")>=0&&ty.indexOf("attack")< 0);
}




return false;
}














const playsAsInstant=(c,o)=>{
if(!c)return false;
o=o||{};










if(c._asInstant)return true;
if(o.arsenalInstant&&o.zone==="arsenal"&&o.notYourTurn
&&isNonAtkActionCard(c)&&(c.pitch||0)>=3)return true;






if((o.grants||[]).some(gq=> qualMatches(gq&&gq.q,c,o)))return true;
return asInstantMet(fxParse(c).asInstant,o);
};






















function rxAllowed(c,win){
if(!c)return false;
const inst=isInstantT(c)&&fxParse(c).ops.length > 0;
if(win==="attack-reaction")return isAR(c)||inst;
if(win==="defense-reaction")return isDR(c)||inst;
return inst;
}


















































function drxBarred(link,from){
if(!link)return null;
const own=link.card?fxParse(link.card).noDrx:null;
if(own===true||(own&&own===from))return{src:link.card.name,from:own===true?null:own};
for(const b of link.noDrx||[])
if(b&&(b.from==null||b.from===from))return{src:b.src||link.card&&link.card.name,from:b.from};
return null;
}










function noEquipDefendWhy(atk){
if(!atk||!atk.name||!fxParse(atk).noEquipDefend)return null;
return atk.name + " can't be defended by equipment";
}
function drxBarWhy(link,c,from){
if(!c||!isDR(c))return null;
const bar=drxBarred(link,from);
if(!bar)return null;
const onto=link.card&&bar.src !==link.card.name?" on " + link.card.name:"";
return bar.from
?c.name + " is in an arsenal, and " + bar.src + onto
+ " says no defence reaction can be played from arsenal to this chain link."
:c.name + " is a defence reaction, and " + bar.src + onto
+ " says none can be played to this chain link.";
}









































const abWindow=ab=> ab&&ab._attackRx?"attack-reaction"
:ab&&ab._instant?"instant":"action";



























































const isHandWipe=c=> !!(c&&fxParse(c).handWipe);








const isEphemeral=c=> printedKw(c,"ephemeral");



const isToken=c=>{
if(!c)return false;
if(Array.isArray(c.ty)&&c.ty.length&&!/\/\//.test(c.tt||""))
return c.ty.some(t=> /^token$/i.test(String(t)));
return /\btoken\b/i.test(frontFace(c));
};




















const ARENA_ZONES=["board","gear"];











function arsenalPutSource(text){
const c=norm(String(text||""));
if(!/\b(?:put|puts|return|returns)\b/.test(c)||!/\b(?:into|in|to) (?:your|their|its owner s|target hero s|an?) (?:face (?:up|down) )?arsenal\b/.test(c))return null;


if(/\bwhen(?:ever)? (?:this|it|an? [a-z]+) (?:is|are) put\b/.test(c))return null;
if(/\bfrom (?:your|their) hand\b/.test(c))return "hand";
if(/\btop card of (?:your|their) deck\b|\bfrom (?:your|their) deck\b/.test(c))return "deck";
if(/\byou control\b|\bin the arena\b|\bpermanent\b|\b(?:aura|item|ally|equipment|weapon|token)\b/.test(c))return "arena";
return "unknown";
}





function offArenaFace(c){return c&&c._front?c._front:c;}










const ceasesToExist=(c,to)=>{
const dest=to||"grave";
if(ARENA_ZONES.indexOf(dest)>=0)return false;
return isToken(c)||(dest==="grave"&&isEphemeral(c));
};
const abSoulCost=ab=>(ab&&ab._soulCost)||0;







const soulPutNote=(hist,cards)=>({...(hist||{}),
soulPut:[...((hist&&hist.soulPut)||[]),...(cards||[]).map(c=> +(c&&c.pitch)||0)]});
const soulPutThisTurn=(sd,pitch)=>((sd&&sd.hist&&sd.hist.soulPut)||[]).indexOf(pitch)>=0;



const abSelfBanish=ab=> !!(ab&&ab._selfBanish);




const abDestroyBoard=ab=>(ab&&ab._destroyBoard)||null;





const abDiscardCost=ab=>(ab&&ab._discardCost)||null;














function gyFirstGaSource(sd){
if(!sd)return null;
const carriers=[...(sd.gear||[]).filter(abilitiesLive),
...(sd.board||[]).map(b=> b&&b.card).filter(Boolean)];
for(const c of carriers){
const f=fxParse(c);
if(f&&f.gyFirstGa)return c;
}
return null;
}
function gyFirstGaKw(sd){
const c=gyFirstGaSource(sd);
return c?fxParse(c).gyFirstGa:null;
}
const abFlipUp=ab=> !!(ab&&ab._flipUp);






































const handPitch=sd=>((sd&&sd.hand)||[]).reduce((t,c)=> t +((c&&c.pitch)||0),0);
function abPickBound(sd,ab,ctx){
const spec=abPickSpec(ab);
if(!spec||!spec.xOf)return spec;
const per=(ab&&ab._xPips)||0;
const fixed=effCost(ab,sd||{},Object.assign({},ctx,{x:0}));
const avail=((sd&&sd.res)||0)+ handPitch(sd)- fixed;
const bound=per > 0?Math.floor(Math.max(0,avail) / per):-1;
return Object.assign({},spec,{filter:Object.assign({},spec.filter||{},{costLe:bound})});
}








function abTargetSpec(ab){
const sp=abPickSpec(ab);
return sp&&sp.tgt?sp:null;
}












function swingSpentWhy(sd,piece){
if(!piece)return null;
const wc=weaponCost(piece.tx||"");
if(!wc||!(wc.oncePerTurn||wc.taps))return null;
if(!((sd&&sd.weaponUsed)||{})[piece.uid])return null;
return piece.name +(wc.taps?" is tapped until your end phase":" has already swung this turn");
}
function abPickSpec(ab){




if(!ab||typeof ab.name !=="string")return null;
const fx=fxParse(ab);
const op=(fx.ops||[]).find(o=> o[0]==="pickPrompt"&&o[1]);
return op?op[1]:null;
}















const deckTopTo=game=>(game&&game.deckFlip)?"deckBottom":"deckTop";














function abSourceUid(sd,card){
if(!card)return null;
const u=card.uid;
if(typeof u==="string"&& /^gp/.test(u)){
const e=((sd&&sd.gear)||[]).find(x=> x&&("gp" + x.uid)===u);
return e?e.uid:null;
}
if(typeof u==="string"&& /^bp/.test(u)){
const e=((sd&&sd.board)||[]).find(x=> x&&("bp" + x.uid)===u);
return e?e.uid:null;
}
return u==null?null:u;
}






















function abCtrGateFails(sd,ab){
if(!ab||typeof ab.name !=="string")return null;
const fx=fxParse(ab);
const cs=fx.conds||[];
if((fx.ops||[]).length||!cs.length)return null;
if(!cs.every(x=> /^noCtr:/.test(x.cond)&&x.op&&x.op[0]==="ctrSrc"))return null;
const u=abSourceUid(sd,ab);
if(u==null)return null;
const bag=((sd&&sd.counters)||{})[u]||{};
const held=cs.filter(x=>(bag[x.cond.slice(6)]||0)> 0);
if(held.length !==cs.length)return null;
return ctrLabel(held[0].cond.slice(6));
}



const ctrLabel=k=> Object.keys(CTR_KINDS).find(w=> CTR_KINDS[w]===k)||k;







const abChiCost=ab=>(ab&&ab._chiCost)||0;






const isCloaked=c=> printedKw(c,"cloaked");





















const abilitiesLive=c=>{
if(!c)return false;
const p=c.card&&!c.name?c.card:c;
return !c.destroyed&&!p.destroyed&&!c._faceDown&&!p._faceDown;
};











function boardEntryNamed(sd,name,uid){






const all=boardCostTargets(sd,name);
return(uid !=null&&all.find(b=> b.uid===uid))||all[0]||null;
}


function boardCostTargets(sd,name){
if(!sd||!name)return[];
const want=String(name).toLowerCase();
const board=(sd.board||[]).filter(b=> b&&b.card);
return[...board.filter(b=> String(b.card.name||"").toLowerCase()===want),
...board.filter(b=> String(b.card.name||"").toLowerCase()!==want&&fxParse(b.card).countsAs===want)];
}









function boardCostOffer(ab,sd){
const name=abDestroyBoard(ab);
if(!name)return null;
const seen=new Set(),uids=[];
for(const b of boardCostTargets(sd,name)){
const k=norm(b.card.name);
if(seen.has(k))continue;
seen.add(k);uids.push(b.uid);
}
return uids.length > 1?{uids,name}:null;
}

function defCap(card,held,opts){
const caps=[];






const granted=((opts&&opts.kwGrant)||[]).indexOf("dominate")>=0;
if(granted||(card&&hasKwNow(card,"dominate")))caps.push({n:1,count:"hand"});






















const over=((opts&&opts.kwGrant)||[]).indexOf("overpower")>=0;
if(over||(card&&hasKwNow(card,"overpower")))caps.push({n:1,count:"action"});
if(held&&held.n !=null)caps.push({n:held.n,count:held.count||"hand"});
if(!caps.length)return null;


return caps.reduce((a,b)=> b.n < a.n?b:a);
}







const isBlockCard=c=> /\bblock\b/i.test((c&&c.tt)||"");
function defCounts(cap,card,fromGear){
if(!cap)return false;
if(cap.count==="hand")return !fromGear;






if(cap.count==="action")return isActionCard(card);
return !isBlockCard(card);
}

















function defCapWhy(pend,declared,card,fromGear){
const cap=defCap(pend&&pend.card,pend&&pend.defCap);
if(!cap||!defCounts(cap,card,fromGear))return null;
const n=(declared||[]).filter(d=> d&&d.card&&defCounts(cap,d.card,!!d.gear)).length;
if(n < cap.n)return null;
return(((pend&&pend.card)||{}).name||"that attack")+ " can't be defended by more than "
+ cap.n +(cap.count==="nonBlock"?" non-block"
:cap.count==="action"?" action":"")+ " card"
+(cap.n===1?"":"s")
+(cap.count==="hand"?" from hand":"");
}


















function defCapRxWhy(pend,declared,rx,card,zone){
const cap=defCap(pend&&pend.card,pend&&pend.defCap);
if(!cap)return null;
const ds=declared||[],r=rx||{all:0,fromHand:0};
let n;
if(cap.count==="hand"){
if(zone !=="hand")return null;
n=ds.filter(d=> d&&!d.gear).length +(r.fromHand||0);
}else{
if(!defCounts(cap,card,false))return null;
n=ds.filter(d=> d&&(d.card?defCounts(cap,d.card,!!d.gear):!!d.gear)).length
+(cap.count==="nonBlock"?(r.all||0):0);
}
if(n < cap.n)return null;
return defCapWhy(pend,Array.from({length:n},()=>({card,gear:false})),card,false);
}

const costsAP=(c,window)=>{




if(c&&c._attackRx)return false;
if(c&&c._instant)return false;
if(window&&window !=="action")return false;
return !isInstantT(c);
};















const routeCostsAP=(c,from)=>(from==="ally"||from==="aura")?true:costsAP(c);





























function rxPump(fx,fired){
const on=new Set(fired||[]);
let cond=0,replaced=false;
(fx.conds||[]).forEach(c=>{
if(!on.has(c.cond)||c.op[0]!=="self")return;
cond +=c.op[1];


if(c.instead)replaced=true;
});
const base=replaced?0:(fx.self||0);
return{pump:base + cond,base,cond,replaced};
}






















function idleCounterWipes(gear,counters,hits){
return(gear||[])
.filter(gr=> abilitiesLive(gr)&&((counters||{})[gr.uid]||{}).pow > 0
&&fxParse(gr).wipePowIfIdle
&&!(((hits||{})[gr.uid]||0)> 0))
.map(gr=> gr.uid);
}





function rustedThrough(gear,counters){
return(gear||[])
.filter(gr=>{
if(!abilitiesLive(gr))return false;
const n=fxParse(gr).rustDestroy;
return n !=null&&(((counters||{})[gr.uid]||{}).rust||0)>=n;
})
.map(gr=> gr.uid);
}


const fxReset=()=> FXMEMO.clear();




function arcAnyTarget(c){
if(!c||!c.name||isAttack(c))return false;
try{return(fxParse(c).ops||[]).some(o=> o&&o[0]==="arcane"&&o[2]==="any");}catch(e){return false;}
}

return{norm,noopFeedText,noopIsQuiet,isAttack,arcAnyTarget,isArrow,isWeapon,hasGA,arcaneDmg,num,clean,optFilter,
PER_COUNT,DEF_PER,perCountKey,chainHits,pickSubject,attackQual,markRed,costCtx,qualMatches,abWindow,defCap,defCounts,defCapWhy,defCapRxWhy,isBlockCard,
nextTurnTax,nextTurnDebuff,nextTurnHas,nextTurnBars,qualLabel,qualColour,CLASS_TALENT_WORDS,attackTail,isSplit,splitHalves,splitFx,splitCostsAP,isNonAtkActionCard,isActionCard,costOffFor,heaveOf,
classifyClause,fxParse,fxReset,playableFromZone,playZoneWhy,addCostWhy,isArrowCard,boostPays,playsAsInstant,asInstantCond,asInstantMet,arcAmount,parseHeroPower,parseHandAbility,runeRed,boardRed,effCost,isActivation,isActionPaid,costTaxes,handAbilityTax,
DECL_OPS,dracLinks,dracNow,dracLinksNow,weaponCost,payTrigger,OFFER_TRIGGERS,allyAttack,auraWeaponGrant,wardValue,wardBearers,wardDefault,wardAsk,wardTotal,auraAttackOf,abilityGa,attackLineGa,perTurnCleared,tapsToActivate,instantAbilityReady,hasKw,isAR,isDR,isRx,isInstantT,costsAP,routeCostsAP,rxAllowed,drxBarred,drxBarWhy,noEquipDefendWhy,rxPump,
idleCounterWipes,rustedThrough,bloodDebt,usurps,usurpTarget,usurpTargets,usurpOffer,isRunechantCard,
isAtkActionCard,phantasmPops,zonePow,pow6,kwGated,hasKwNow,printedKw,arsGrantMet,
crankCost,fusionOffer,handVeiled,chargeOffer,
isRunechant,runeCount,isAura,auraCount,isFrostbite,frostCount,
isFrailty,frailtyCount,
arcaneBarrier,spellvoid,spellvoidX,linksControlled,arcaneSoaks,
ARS_PUT,ARS_STAMP,arsCap,arsCount,arsFree,arsEmpty,
chiValue,chiSum,chiFloating,pitchExcessWhy,chiCeiling,payCeiling,PITCH_CEIL,leanScope,leanPh,handFree,isDeclaredDefender,rxDefenders,PLAY_ROUTES,isCardPlay,isNonAtkActionPlay,abChiCost,abSoulCost,soulPutNote,soulPutThisTurn,abSelfBanish,abDestroyBoard,abDiscardCost,abFlipUp,abPickSpec,abTargetSpec,swingSpentWhy,abPickBound,handPitch,abSourceUid,abCtrGateFails,ctrLabel,deckTopTo,isCloaked,abilitiesLive,boardEntryNamed,boardCostTargets,boardCostOffer,isEphemeral,isToken,ceasesToExist,offArenaFace,PLAY_GRANT_STAMPS,spendPlayGrant,ARENA_ZONES,arsenalPutSource,isHandWipe,gyFirstGaKw,gyFirstGaSource,
CARD_OVERRIDES};
});
