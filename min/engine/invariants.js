
































(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(require("./sides.js"),require("./priority.js"),require("./parser.js"),require("./game.js"),require("./types.js"));
else root.DawnInvariants=factory(root.DawnSides,root.DawnPriority,root.DawnParser,root.DawnGame,root.DawnTypes);
})(typeof self!=="undefined"?self:this,function(S,P,PR,GM,TY){











































const CR_ZONES={
arms:{field:"gear",owned:true,arena:true,pub:true},
arsenal:{field:"arsenal",owned:true,arena:false,pub:false},
banished:{field:"banish",owned:true,arena:false,pub:true},
chest:{field:"gear",owned:true,arena:true,pub:true},
"combat chain":{field:"chainCards",owned:false,arena:true,pub:true},
deck:{field:"deck",owned:true,arena:false,pub:false},
graveyard:{field:"grave",owned:true,arena:false,pub:true},
hand:{field:"hand",owned:true,arena:false,pub:false},
head:{field:"gear",owned:true,arena:true,pub:true},
hero:{field:"hero",owned:true,arena:true,pub:true},
legs:{field:"gear",owned:true,arena:true,pub:true},
permanent:{field:"board",owned:false,arena:true,pub:true},
pitch:{field:"pitch",owned:true,arena:false,pub:true},
stack:{field:"stack",owned:false,arena:false,pub:true},
weapon:{field:"gear",owned:true,arena:true,pub:true}
};



const LIST_ZONES=["deck","hand","pitch","grave","banish","soul","board","gear"];



function uidOf(entry){
if(entry==null)return null;
if(typeof entry !=="object")return null;
if(entry.uid !=null)return entry.uid;
if(entry.card&&entry.card.uid !=null)return entry.card.uid;
return null;
}
function nameOf(entry){
if(entry==null)return "(null)";
return(entry.name)||(entry.card&&entry.card.name)||"(unnamed)";
}


function census(side,si){
const out=[];
for(const z of LIST_ZONES){
const list=side[z];
if(!Array.isArray(list))continue;
list.forEach((entry,i)=>{
const uid=uidOf(entry);
if(uid !=null)out.push({uid,zone:"sides[" + si + "]." + z,idx:i,name:nameOf(entry)});
});
}
if(side.arsenal){
const uid=uidOf(side.arsenal);
if(uid !=null)out.push({uid,zone:"sides[" + si + "].arsenal",idx:0,name:nameOf(side.arsenal)});
}
return out;
}

function check(game){
const V=[];
const err=(code,msg,where)=> V.push({code,severity:"error",msg,where:where||""});
const warn=(code,msg,where)=> V.push({code,severity:"warn",msg,where:where||""});

if(!game||typeof game !=="object"){err("NO-GAME","game state is not an object");return V;}


if(!Array.isArray(game.sides)){err("NO-SIDES","game.sides is not an array");return V;}
if(game.sides.length !==2)err("SIDE-COUNT","expected exactly 2 sides, found " + game.sides.length);
const sides=game.sides.filter(Boolean);
if(sides.length !==game.sides.length){err("NULL-SIDE","a side is null/undefined");return V;}

if(sides.length===2){
const k0=Object.keys(sides[0]).sort(),k1=Object.keys(sides[1]).sort();

const mine=game.viewSeat !=null?["_unordered","unseen","unseenGear"]:[];
const only=(a,b)=> a.filter(x=> b.indexOf(x)< 0&&mine.indexOf(x)< 0);
const l=only(k0,k1),r=only(k1,k0);
if(l.length||r.length)
err("SIDES-ASYMMETRIC",
"the two seats do not declare the same fields — a second human cannot occupy a seat that is a different shape" +
(l.length?"; only on side 0: " + l.join(", "):"")+
(r.length?"; only on side 1: " + r.join(", "):""));

for(let i=0;i < 2;i++){
const missing=S.SIDE_FIELDS.filter(f=> !(f in sides[i]));
if(missing.length)err("SIDE-MISSING-FIELDS","sides[" + i + "] is missing: " + missing.join(", "));
}
}







for(const f of S.SIDE_FIELDS){
if(Object.prototype.hasOwnProperty.call(game,f))
err("SIDE-FIELD-ON-GAME",
"`" + f + "` is a per-side field but is set on the game object — the write went to the wrong place " +
"and the side kept its old value. Use youMut()/oppMut().",f);
}


sides.forEach((sd,si)=>{
for(const z of LIST_ZONES){
if(!Array.isArray(sd[z]))
err("ZONE-NOT-ARRAY","sides[" + si + "]." + z + " should be an array, got " + typeof sd[z],z);
}
if(sd.arsenal !==null&&sd.arsenal !==undefined&&typeof sd.arsenal !=="object")
err("ARSENAL-SHAPE","sides[" + si + "].arsenal holds a single card or null, got " + typeof sd.arsenal);
if(Array.isArray(sd.arsenal))
err("ARSENAL-SHAPE","sides[" + si + "].arsenal is an array — it holds ONE card or null");
});











if(PR&&PR.isToken)sides.forEach((sd,si)=>{
const out=[];
for(const z of LIST_ZONES){
if(PR.ARENA_ZONES.indexOf(z)>=0||!Array.isArray(sd[z]))continue;
for(const c of sd[z])if(PR.isToken(c))out.push([z,c]);
}
if(sd.arsenal&&PR.isToken(sd.arsenal))out.push(["arsenal",sd.arsenal]);
for(const[z,c]of out)
err("TOKEN-OUT-OF-ARENA","\"" + nameOf(c)+ "\" is a token in sides[" + si + "]." + z +
" — a token that leaves the arena ceases to exist",String(uidOf(c)));
});



sides.forEach((sd,si)=>{
for(const z of LIST_ZONES){
if(z==="board"||!Array.isArray(sd[z]))continue;
for(const c of sd[z])if(c&&c._front)
err("BACK-FACE-OFF-ARENA","\"" + nameOf(c)+ "\" is an awakened face in sides[" + si + "]." + z +
" — off the arena a flip-card's front face is active",String(uidOf(c)));
}
if(sd.arsenal&&sd.arsenal._front)
err("BACK-FACE-OFF-ARENA","\"" + nameOf(sd.arsenal)+ "\" is an awakened face in sides[" + si + "].arsenal",String(uidOf(sd.arsenal)));
});
(game.chainCards||[]).forEach(entry=>{
const c=entry&&(entry.card||entry);
if(PR&&PR.isToken&&PR.isToken(c))
err("TOKEN-OUT-OF-ARENA","\"" + nameOf(c)+ "\" is a token on the combat chain — an activation leaves its card where it is",
String(uidOf(c)));
});






if(GM&&GM.resetUids){
const gone=GM.resetUids(game);
sides.forEach((sd,si)=>{
for(const k of Object.keys(sd.counters||{}))
if(gone.has(String(k)))
err("COUNTERS-OUTLIVE-CARD","sides[" + si + "].counters holds a bag for " + k +
", a card now outside the arena — it became a new object and its counters ceased to exist",String(k));
});
}








sides.forEach((sd,si)=>{
const a=sd.arsenal,bag=a&&a.uid !=null&&(sd.counters||{})[a.uid];
if(!bag)return;
const odd=Object.keys(bag).filter(k=> k !=="aim"&&bag[k]);
if(odd.length)
err("COUNTERS-INTO-ARSENAL","sides[" + si + "].arsenal (" + nameOf(a)+ ") carries " + odd.join(", ")+
" counters — a card that enters the arsenal is a new object (CR 3.0.9)",String(a.uid));
});









sides.forEach((sd,si)=>{
for(const z of LIST_ZONES){
if(z==="board"||!Array.isArray(sd[z]))continue;
for(const c of sd[z])if(c&&c._owner !=null)
err("STOLEN-CARD-OFF-BOARD","\"" + nameOf(c)+ "\" still carries its owner (seat " + c._owner +
") in sides[" + si + "]." + z + " — it left the board without going home",String(uidOf(c)));
}
if(sd.arsenal&&sd.arsenal._owner !=null)
err("STOLEN-CARD-OFF-BOARD","\"" + nameOf(sd.arsenal)+ "\" still carries its owner in sides[" + si + "].arsenal",
String(uidOf(sd.arsenal)));
for(const b of(Array.isArray(sd.board)?sd.board:[]))
if(b&&b.owner !=null&&(b.owner===si||!b.card||b.card._owner !==b.owner))
err("STOLEN-ENTRY-SHAPE","a board entry in sides[" + si + "] names owner " + b.owner +
" — an owner stamp is only ever the OTHER seat, on the entry and its card alike",String(b.uid));
});






const all=sides.flatMap((sd,si)=> census(sd,si));






(game.chainCards||[]).forEach((entry,i)=>{
const card=entry&&(entry.card||entry);
const uid=uidOf(card);
if(uid !=null)all.push({uid,zone:"chain",idx:i,name:nameOf(card)});
});






(game.stack||[]).forEach((l,i)=>{
if(!(l&&l.k==="play"&&l.lifted))return;
const uid=uidOf(l.card);
if(uid !=null)all.push({uid,zone:"stack",idx:i,name:nameOf(l.card)});
});
const byUid=new Map();
for(const rec of all){
if(!byUid.has(rec.uid))byUid.set(rec.uid,[]);
byUid.get(rec.uid).push(rec);
}
for(const[uid,recs]of byUid){
if(recs.length < 2)continue;
const zones=recs.map(r=> r.zone);
const uniq=[...new Set(zones)];
if(uniq.length > 1)
err("CARD-IN-TWO-ZONES",
"\"" + recs[0].name + "\" (uid " + uid + ") is in " + uniq.length + " zones at once: " + uniq.join(" + "),
String(uid));
else
err("CARD-DUP-IN-ZONE",
"\"" + recs[0].name + "\" (uid " + uid + ") appears " + recs.length + " times in " + uniq[0],
String(uid));
}


const NUMS=["hp","maxHp","int","res","ap","wasted","amp","ward","awd","rune",
"arcShield","buffNext","blockedHand"];
sides.forEach((sd,si)=>{
for(const f of NUMS){
const v=sd[f];
if(v===undefined||v===null)continue;
if(typeof v !=="number"||Number.isNaN(v))
err("NAN-FIELD","sides[" + si + "]." + f + " is not a number (" + String(v)+ ")",f);
}

if(sd.res < 0)err("NEGATIVE-RES","sides[" + si + "].res is " + sd.res + " — a player cannot owe resources","res");
if(sd.ap < 0)err("NEGATIVE-AP","sides[" + si + "].ap is " + sd.ap + " — a player cannot owe action points","ap");
















});


if(game.phase !=null&&P.PHASES.indexOf(game.phase)< 0)
err("BAD-PHASE","phase \"" + game.phase + "\" is not one of " + P.PHASES.join("/"),"phase");
if(game.step !=null&&P.STEPS.indexOf(game.step)< 0)
err("BAD-STEP","step \"" + game.step + "\" is not one of " + P.STEPS.join("/"),"step");


if((game.phase==="start"||game.phase==="end")&&game.priority !=null)
err("PRIORITY-IN-CLOSED-PHASE",
"someone holds priority during the " + game.phase + " phase — CR 4.2.1/4.4.1 say players do not get priority there",
"priority");



if(game.step==="close"&&game.priority !=null)
err("PRIORITY-IN-CLOSE-STEP",
"someone holds priority during the close step — CR 7.7.1 says players do not get priority there",
"priority");
if(game.priority !=null&&game.priority !==0&&game.priority !==1)
err("BAD-PRIORITY","priority is " + game.priority + " — must be seat 0 or 1","priority");
if(game.turnPlayer !=null&&game.turnPlayer !==0&&game.turnPlayer !==1)
err("BAD-TURN-PLAYER","turnPlayer is " + game.turnPlayer + " — must be seat 0 or 1","turnPlayer");






if(Array.isArray(game.chain)){
const seen=new Map();
game.chain.forEach((link,li)=>{
const defs=(link&&(link.defs||link.defenders))||[];
(Array.isArray(defs)?defs:[]).forEach(d=>{
const uid=uidOf(d);
if(uid==null)return;
if(seen.has(uid))
err("DEFENDER-REUSED-ON-CHAIN",
"\"" + nameOf(d)+ "\" is declared as a defending card on chain links " +
seen.get(uid)+ " and " +(li + 1)+ " — CR 7.3.2b forbids re-declaring a card already defending",
String(uid));
else seen.set(uid,li + 1);
});
});



























for(const e of(game.chainCards||[]))
if(!e||!e.card||e.card.uid==null||!e.card.name)
warn("CHAIN-NON-CARD","the combat chain holds an entry that is not a card","chainCards");
if(!game.chainOpen&&(game.chainCards||[]).length)
warn("CHAIN-CLOSED-WITH-LINKS",
"the chain is closed but " + game.chainCards.length + " card(s) are still on it — "
+ "the chain zone should empty when the chain closes (CR 7.7)",
"chainCards");
}





sides.forEach((sd,si)=>{
for(const e of(sd.board||[]))
if(e&&e.card&&TY&&!TY.isPermanent(e.card))
warn("BOARD-NON-PERMANENT",(e.card.name||"a card")+ " sits in the permanent zone but is no permanent","sides[" + si + "].board");
for(const c of(sd.pitch||[]))
if(c&&(c.token||(c._owner !=null&&c._owner !==si)))
warn("PITCH-NOT-OWNED",(c.name||"a card")+ " is in seat " + si + "'s pitch zone but is not its deck-card","sides[" + si + "].pitch");
});












const chainClosed=!game.chainOpen&&!game.pend&&(game.mode==null||game.mode==="act");
sides.forEach((sd,si)=>{
const left=["blockH","blockG","blockRx"].filter(f=> Array.isArray(sd[f])&&sd[f].length);
if(chainClosed&&left.length)
err("DECLARATION-AFTER-CLOSE",
"sides[" + si + "] still declares " + left.map(f=> f + " (" + sd[f].length + ")").join(", ")+
" with no combat chain open — the close step files every defending card (CR 7.7)",left.join(","));



for(const u of(Array.isArray(sd.blockH)?sd.blockH:[]))
if(!(Array.isArray(sd.hand)&&sd.hand.some(c=> c&&c.uid===u)))
err("DECLARED-NOT-IN-HAND",
"sides[" + si + "].blockH declares uid " + u + ", which is not in that seat's hand — a declared " +
"defender left the hand while it was defending (CR 7.3)",String(u));
});


if(game.prompt){
const ps=game.prompt.side;
if(ps !==0&&ps !==1)
err("PROMPT-BAD-SIDE","the open prompt is addressed to side " + ps + " — must be 0 or 1","prompt.side");
}
if(game.promptQ&&!Array.isArray(game.promptQ))
err("PROMPTQ-SHAPE","promptQ must be an array","promptQ");


sides.forEach((sd,si)=>{
if(sd.hp <=0&&!game.over)
warn("DEAD-BUT-RUNNING","sides[" + si + "] is at " + sd.hp + " life but the game is not marked over","hp");
});

return V;
}


const errors=game=> check(game).filter(v=> v.severity==="error");
const clean=game=> errors(game).length===0;

function describe(violations){
if(!violations.length)return "state is clean";
return violations.map(v=>
(v.severity==="error"?"✗ ":"! ")+ v.code + " — " + v.msg).join("\n");
}



function assertClean(game,label){
const bad=errors(game);
if(bad.length)throw new Error("invariant violation" +(label?" after " + label:"")+ ":\n" + describe(bad));
return game;
}

return{CR_ZONES,LIST_ZONES,census,check,errors,clean,describe,assertClean};
});
