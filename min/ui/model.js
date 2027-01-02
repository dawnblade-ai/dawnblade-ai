







(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIModel=factory(root);
})(typeof self!=="undefined"?self:this,function(root){

const PAN=root.DawnUIPanels||(typeof require==="function"?require("./panels.js"):{});
const PRS=root.DawnParser||(typeof require==="function"?require("../engine/parser.js"):{});


const firstName=n=>String(n||"").split(",")[0];

const heroName=n=>String(n||"").split(/[ ,]/)[0];
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);



function excessNow(state,seat,uid){
const pd=state&&state.pending,sd=state&&state.sides[seat];if(!pd||pd.kind!=="pay"||!PRS.pitchExcessWhy)return false;
const sel=[...(sd.paySel||[]),...(uid==null?[]:[uid])].map(u=>sd.hand.find(c=>c.uid===u)).filter(Boolean);
return!!PRS.pitchExcessWhy(sd,sel,pd.need,PRS.abChiCost(pd.card));
}


function pillOf(v){
if(v.over)return "Game over";
if(v.step&&v.step!=="layer")return cap(v.step)+" step";
return{start:"Start phase",action:"Action phase",end:"End phase"}[v.phase]||"";
}










function countersOf(sd,uid,b){
const bag=Object.assign({},uid!=null&&sd&&sd.counters?sd.counters[uid]:null);if(b&&b.susp>0)bag.suspense=b.susp;
return Object.keys(bag).filter(k=>+bag[k]>0).sort().map(k=>({k,n:+bag[k],t:k==="pow"?"+"+bag[k]:cap(k)+" "+bag[k]}));
}


function formOf(state,i){const b=((state&&state.builds)||[])[i],sd=((state&&state.sides)||[])[i];return b&&b.heroRec&&(b._brood||b._face&&!(sd&&sd.name===b.heroRec.n))?b.heroRec:null;}


const STRIP=[.26,.13];

function rowsFor(units,per){let rows=1,at=0;if(units.some(u=>u>per+1e-6))return Infinity;units.forEach(u=>{if(at>0&&at+u>per+1e-6){rows++;at=0;}at+=u;});return rows;}
function arenaOf(sd,fit,o){
const by=new Map(),rows=(o&&o.rows)||1,lead=(o&&o.lead)||0;
(sd.board||[]).forEach((b,at)=>{const c=b&&(b.card||b);if(!c||!c.name)return;
const ctrs=countersOf(sd,b.uid!=null?b.uid:c.uid,b);

const ally=b.kind==="ally"||b.life!=null,k=ally?"ally:"+b.uid:c.name+(b.spent?"|spent":"")+ctrs.map(x=>"|"+x.t).join("");

const G=root.DawnGame,life=ally?(G&&G.allyLife?G.allyLife(b):b.life):null;
const u=b.uid!=null?b.uid:c.uid,x={card:c,n:1,uid:u,uids:[u],life:life!=null?life:null,spent:!!b.spent,ally,ctrs,k,at};
if(by.has(k))by.get(k).push(x);else by.set(k,[x]);});
const groups=[...by.values()],per=fit!=null?Math.max(1,fit / rows):0,room=t=>rowsFor([...Array(lead).fill(1),...groups.map(g=>1+(g.length-1)*t)],per);
if(fit!=null)for(let t=0;t<STRIP.length;t++){const r=room(STRIP[t]);if(r>rows)continue;
return{perms:groups.flatMap(g=>g.length<2?g:g.map((x,i)=>({...x,fan:[i,g.length],thin:t>0}))),rows:r,full:false};}
return{perms:groups.map(g=>g.length<2?g[0]:{...g[0],n:g.length,uids:g.map(x=>x.uid)}),rows,full:true};
}
const permsOf=(sd,fit,o)=>arenaOf(sd,fit,o).perms;




function nextOf(v,me,foe,defending){
if(v.over)return "";
const st=v.stack||[];
if(st.length){const c=(st[st.length-1]||{}).card;return c&&c.name?(ABIL.test(c.name)?own(c.name.replace(ABIL,""))+" ability":c.name)+" resolves":"the stack resolves";}
if(defending)return "Reaction step";
const nx={attack:(v.turnPlayer===me?foe+" blocks":"you block"),defend:"Reaction step",reaction:"Damage step",
damage:"Resolution step",resolution:"the chain closes"}[v.step];
if(nx)return nx;


const yo=(v.sides||[])[me]||{},ars=v.turnPlayer===me&&!yo.arsenal&&(yo.hand||[]).length>0;


if(v.phase==="action"){if(v.turnPlayer!==me)return "End phase · your turn";
const head=ars?"arsenal · ":"End phase · ",s=head+foe+"’s turn";
return("Next: "+s).length>30?head+"their turn":s;}
return "";
}

const lenClass=s=>s.length>20?" fit15":s.length>17?" fit17":"";
const ABIL= / — (?:ability|hero power)$/,own=s=>String(s)+(/s$/i.test(s)?"’":"’s");

const selI0=(sel,selArs,hand)=>{const u=selArs?selArs.uid:sel&&sel.from==="hand"?sel.uid:null;return u==null?-1:hand.findIndex(x=>x.card.uid===u);};





function seenCard(v,name){
const hit=c=>c&&c.name===name&&!c.hidden?c:null;

const zone=z=>(Array.isArray(z)?z:z&&typeof z==="object"?[z]:[]).map(x=>x&&x.card?x.card:x).find(hit)||null;
if(v.pend&&hit(v.pend.card))return v.pend.card;
const f=zone(v.chainCards)||zone((v.stack||[]).map(e=>e&&e.card));
if(f)return f;
for(const sd of(v.sides||[])){if(!sd)continue;
const g=zone(sd.grave)||zone(sd.board)||zone(sd.gear)||zone(sd.pitch)||zone(sd.banished)||zone(sd.hand)||zone(sd.arsenal);
if(g)return g;}
return null;
}

function model(v,ctx){
const me=ctx.seat,you=v.sides[me],opp=v.sides[1-me],L=ctx.legal,ui=ctx.ui||{};
const mine=ctx.holder===me&&!v.over;
const pend=v.pending&&v.pending.seat===me?v.pending:null;
const pay=pend&&pend.kind==="pay"?pend:null;
const prompt=v.prompt&&(v.prompt.side||0)===me?v.prompt:null;
const asked=!!prompt||!!(pend&&!pay);
const arsStep=mine&&v.phase==="end"&&v.arsenalFor===me&&!asked&&!pay;

const pitchStep=mine&&v.phase==="end"&&v.pitchFor===me&&!asked&&!pay;
const defending=!!ctx.defending&&!asked&&!pay;
const blockH=new Set(you.blockH||[]),blockG=new Set(you.blockG||[]);
const paySel=new Set(you.paySel||[]);


const chi=pay&&ctx.chi?ctx.chi():null,paid=pay?(you.res||0)+ctx.paySum(you):0,chiOnly=!!(chi&&chi.short>0&&pay.need-paid<=chi.short);
const foe=heroName(opp.name);

const own=(z,uid)=>(z||[]).find(c=>c&&c.uid===uid);


const defOf=c=>{const d=ctx.defOf?ctx.defOf(c.uid):null;
return d!=null?d:(you.gear||[]).some(g=>g&&g.uid===c.uid)?ctx.game.gearDef(c):c.def;};

const open=mine&&!asked&&!pay&&!defending&&!arsStep&&!pitchStep;



const boardAct=(uid,ab)=>{
const r=ctx.board&&ctx.board(uid);
if(ab)return r&&r.attack&&r.ability?{a:{t:"activate",uid:"bp"+uid},verb:"Activate "}:null;
return r?{a:{t:"activate",uid},verb:r.attack?"Attack with ":"Activate "}:null;
};
const boardLive=uid=>{const b=boardAct(uid),x=boardAct(uid,true);
return b&&L(b.a)==null?b:x&&L(x.a)==null?x:null;};


const extras=(()=>{
if(pay||arsStep||v.over)return[];
const isW=g=> /weapon/i.test(g.tt||"")||(g.ty||[]).indexOf("Weapon")>=0;
const out=[],gear=(you.gear||[]).filter(g=>g&&!g.hidden&&!g.destroyed).sort((x,y)=>isW(y)-isW(x));
const st=a=>defending?(L(a)==null?"ready":"dim"):!open?"idle":L(a)==null?"ready":"dim";
if(defending){
gear.forEach(g=>{const a={t:"defend",uid:g.uid},on=blockG.has(g.uid);
if(on||L(a)==null)out.push({card:g,a,from:"gear",key:"def:"+g.uid,tag:"Equipment",state:on?"blk":"ready",def:defOf(g)});});
}
if(you.arsenal&&!you.arsenal.hidden){const a={t:"play",uid:you.arsenal.uid,from:"arsenal"};
out.push({card:you.arsenal,a,from:"arsenal",key:"arsenal:"+you.arsenal.uid,tag:"Arsenal",live:ctx.live?ctx.live(you.arsenal.uid,"arsenal"):null,state:defending?(L(a)==null?"ready":"idle"):st(a)});}
if(defending)return out;
gear.forEach(g=>{
const weapon=isW(g);


if(weapon&&PRS.isWeapon(g)){const a={t:"activate",uid:g.uid};out.push({card:g,a,from:"gear",key:"gear:"+g.uid,tag:"Weapon",verb:"Attack with ",ctrs:countersOf(you,g.uid),state:st(a)});}
if(g.pow&&g.powCard){const a={t:"activate",uid:"gp"+g.uid};
out.push({card:{...g.powCard,img:g.powCard.img||g.img,uid:"gp"+g.uid},a,from:"ability",key:"ability:"+g.uid,tag:weapon?"Weapon":"Equipment",verb:"Activate ",ctrs:countersOf(you,g.uid),state:st(a)});}
else if(!weapon){const a={t:"activate",uid:g.uid};if(L(a)==null)out.push({card:g,a,from:"gear",key:"gear:"+g.uid,tag:"Equipment",verb:"Activate ",ctrs:countersOf(you,g.uid),state:st(a)});}
});
if(ctx.heroPow){const a={t:"activate",from:"hero",uid:"hpow"};
out.push({card:ctx.heroPow,a,from:"hero",key:"hero",tag:"Hero",verb:"Activate ",ctrs:countersOf(you,"hero"),state:st(a)});}
[["grave","Graveyard"],["banish","Banished"]].forEach(([z,tag])=>(you[z]||[]).forEach(c=>{
if(!c||c.hidden)return;const a={t:"play",uid:c.uid,from:z};
if(L(a)==null)out.push({card:c,a,from:z,key:z+":"+c.uid,tag,state:st(a)});}));
return out;
})();

const selOf=()=>{
if(!ui.sel||!open)return null;
const u=ui.sel.uid,f=ui.sel.from;


if(f==="hand"){const c=own(you.hand,u);if(!c)return null;
const h={t:"activate",from:"hand",uid:c.uid},two=L({t:"play",uid:c.uid,from:"hand"})==null&&L(h)==null;
const a=two&&ui.route&&ui.route.uid===u&&ui.route.spec==="ability"?h:handAct(c);
return L(a)==null?{...ui.sel,a,card:c,two}:null;}
if(f==="board"){const c=(you.board||[]).find(x=>x&&x.uid===u),at=boardAct(u),ab=boardAct(u,true);
const two=!!(at&&ab&&L(at.a)==null&&L(ab.a)==null);
const b=two&&ui.route&&ui.route.uid===u&&ui.route.spec==="ability"?ab:boardLive(u);
return b&&c?{...ui.sel,a:b.a,verb:b.verb,card:c.card||c,two}:null;}
const x=extras.find(e=>e.from===f&&e.card.uid===u);
return x&&x.state==="ready"?{...ui.sel,a:x.a,verb:x.verb,card:x.card}:null;
};

function handAct(c){const p={t:"play",uid:c.uid,from:"hand"};if(L(p)==null)return p;const h={t:"activate",from:"hand",uid:c.uid};return L(h)==null?h:p;}
const sel=selOf();
const selArs=arsStep&&ui.sel&&ui.sel.from==="hand"&&own(you.hand,ui.sel.uid)?ui.sel:null;

const bout=(sd,seatIdx)=>{
const frac=sd.maxHp>0?Math.max(0,Math.min(1,sd.hp / sd.maxHp)):0;

return{life:sd.hp,frac,low:frac<=0.25,turn:v.turnPlayer===seatIdx,prio:ctx.holder===seatIdx&&!v.over,art:ctx.art[seatIdx],name:String(ctx.name(seatIdx)).split(" ")[0],

marked:!!sd.marked};
};




const half=(sd,isYou)=>{
const have=isYou&&pay?(sd.res||0)+ctx.paySum(sd):(sd.res||0);


const mark=sd.marked&&ctx.markCard?ctx.markCard:null;
const row=arenaOf(sd,ctx.fit,{rows:ctx.rows,lead:mark?1:0}),perms=row.perms.map(x=>{
if(!isYou||!open)return x;

const u=(x.uids||[x.uid]).find(id=>!!boardLive(id)),a=(u!=null&&boardLive(u))||boardAct(x.uid);
if(!a)return x;
return{...x,uid:u!=null?u:x.uid,a:a.a,verb:a.verb,ready:L(a.a)==null,sel:!!sel&&sel.from==="board"&&(x.uids||[x.uid]).indexOf(sel.uid)>=0};
});




const sp=new Set(sd.blockH||[]);
if(v.pending&&v.pending.kind==="pay"&&v.pending.seat===(isYou?me:1-me))[...(sd.paySel||[]),v.pending.card&&v.pending.card.uid].forEach(u=>sp.add(u));

const cards=(sd.hand||[]).filter(c=>!(c&&sp.has(c.uid)));
return{ctrs:countersOf(sd,"hero"),ap:sd.ap||0,coins:have,cards,handN:cards.length,deckN:(sd.deck||[]).length,perms,rows:row.rows,full:row.full,mark};
};

const handState=c=>{

if(pay)return paySel.has(c.uid)?"pitched":chiOnly&&chi.uids.indexOf(c.uid)<0?"dim":L({t:"paySel",uid:c.uid})==null&&!(ctx.excess&&ctx.excess(c.uid))?"ready":"dim";
if(asked||pitchStep||!mine&&!defending)return "idle";
if(arsStep)return selArs&&selArs.uid===c.uid?"sel":L({t:"arsenal",uid:c.uid})==null?"ready":"dim";
if(defending)return blockH.has(c.uid)?"blk":L({t:"defend",uid:c.uid})==null?"ready":"dim";
if(sel&&sel.from==="hand"&&sel.uid===c.uid)return "sel";
return L(handAct(c))==null?"ready":"dim";
};




const feat=v.pend?(v.pend.card?v.pend:v.featured&&v.featured.card?v.featured:null):null;
const stackE=(v.stack||[]).length?(v.stack[v.stack.length-1]||{}):null,stackTop=stackE&&stackE.card;
let staged=null,chain=null,hit=null,wall=[],rail=null,links=[];
const have=chi&&chi.short?Math.min(paid,Math.max(0,pay.need-chi.short)):paid;
if(pay){
staged={card:pay.card,need:pay.need};
hit={kind:"cost",need:pay.need,have,...(ctx.tip&&have<pay.need&&!chiOnly?{tip:true}:{})};
}else if(feat){
const atkSeat=v.attacker!=null?v.attacker:v.turnPlayer,defSd=v.sides[1-atkSeat];
chain={card:feat.card,mine:atkSeat===me};


const ln=ctx.link?ctx.link(v):null;
const power=ln?ln.power:ctx.hitOf(v),wallN=ln?ln.wall:defSd?ctx.wallOf(defSd,v):0;
const wallDef=c=>ln&&ln.vals[c.uid]!=null?ln.vals[c.uid]:c.def;
if(ln)chain.pow=ln.power;

if(ctx.goesAgain&&ctx.goesAgain(v))chain.ga=true;

const oh=ctx.onHit?ctx.onHit(v):null;
if(oh){const cards=oh.from.map(nm=>seenCard(v,nm)).filter(Boolean);
chain.onHit={n:oh.from.length+(oh.more&&oh.from.length?1:0)||1,cards,more:oh.more,
text:oh.more&&!cards.length?"A granted ability pays out if this hits":null};}


const dealt=v.pend&&v.pend.dealt!=null?v.pend.dealt:null;
if(dealt!=null)hit={kind:"hit",n:Math.max(0,dealt),dealt:true};
else if(power!=null){
const eq=defending||wallN>0||v.step==="reaction"||v.step==="damage";
hit={kind:"hit",n:Math.max(0,power-wallN),...(eq?{eq:{p:power,d:wallN}}:{})};
}



if(defSd){const bh=new Set(defSd.blockH||[]),bg=new Set(defSd.blockG||[]);
wall=(defSd.hand||[]).filter(c=>bh.has(c.uid)&&!c.hidden).map(c=>({...c,def:wallDef(c)}))
.concat((defSd.gear||[]).filter(g=>bg.has(g.uid)&&!g.hidden).map(g=>({...g,def:ln&&ln.vals[g.uid]!=null?ln.vals[g.uid]:ctx.game.gearDef(g)})));}
if(stackTop&&stackE.k!=="rx")rail={card:stackTop,who:heroName(v.sides[stackE.seat!=null?stackE.seat:1-me].name),kind:cap(String(stackE.window||"instant"))};
if(!rail)links=(v.chainCards||[]).slice(0,-1).map(e=>(e&&e.card)||e).filter(c=>c&&c.name).slice(-4);
}else if(stackTop){

chain={card:stackTop,mine:false,lone:true,own:(stackE.seat!=null?stackE.seat:1-me)===me};
}
const walled=new Set(wall.map(c=>c.uid));






let crail=null,band=null;
if((feat||stackTop)&&!v.over){
const seen=new Set(),items=[];
for(const e of(v.chainCards||[])){const c=e&&(e.card||e);if(!c||!c.name)continue;if(c.uid!=null)seen.add(c.uid);items.push({mine:e.by===me,name:c.name});}
for(const e of(v.stack||[])){const c=e&&e.card;if(!c||!c.name||(c.uid!=null&&seen.has(c.uid)))continue;items.push({mine:e.seat===me,name:c.name,layer:true});}
const shut=v.step==="close"||ctx.holder==null;
if(items.length>=2){
const n=items.length,top=(v.stack||[]).length&&items[n-1].layer?n:null;
crail={items:items.map((x,i)=>({...x,n:i+1,isNew:i===n-1,old:i<n-3})),more:Math.max(0,n-10),
note:shut?null:top?top+" resolves first":n+" links",
brk:shut?"Chain closes: "+items.map((x,i)=>i+1).reverse().join(", ").replace(/, (\d+)$/,", then $1"):null};
}
band=shut?{brk:true,word:"Chain closing"}:{up:ctx.holder!==me,word:ctx.holder===me?"Your priority":"Their priority"};
}


const wallAct={};
if(open&&chain&&!chain.mine)
for(const c of wall){if(!blockH.has(c.uid))continue;const hc=own(you.hand,c.uid);
if(hc&&handAct(hc).t==="activate"&&L(handAct(hc))==null)wallAct[c.uid]=sel&&sel.from==="hand"&&sel.uid===c.uid?"sel":"ready";}

const mineWall={};
if(defending&&chain&&!chain.mine)for(const c of wall)if(blockH.has(c.uid)||blockG.has(c.uid))mineWall[c.uid]=true;

const ordI=c=>{const k=(ui.order||[]).indexOf(c.uid);return k<0?1e4+(you.hand||[]).indexOf(c):k;};
const hand=(you.hand||[]).filter(c=>!(pay&&c.uid===pay.card.uid)&&!walled.has(c.uid)).sort((a,b)=>ordI(a)-ordI(b))
.map(c=>({card:c,state:handState(c),def:blockH.has(c.uid)?defOf(c):null,from:"hand",live:ctx.live?ctx.live(c.uid,"hand"):null}));
const xtra=extras.filter(x=>!walled.has(x.card.uid)).map(x=>({...x,state:sel&&sel.from===x.from&&sel.uid===x.card.uid?"sel":x.state}));


let primary;
const nm=sel?sel.card.name:"";




let targets=null,tgtSpec=null;
const routes=!(sel&&sel.two)?null:sel.from==="board"
?[{spec:"play",name:"Attack",note:"Attack with it",cap:"Attack, or use its ability",on:!/^bp/.test(String(sel.a.uid))},
{spec:"ability",name:"Its ability",note:"Activate it",cap:"Attack, or use its ability",on: /^bp/.test(String(sel.a.uid))}]
:[{spec:"play",name:"Play it",note:"Cast the card",cap:"Play it, or use its ability",on:sel.a.t==="play"},
{spec:"ability",name:"Its ability",note:"From your hand",cap:"Play it, or use its ability",on:sel.a.t==="activate"}];
if(sel&&ctx.targets){
const T=ctx.targets(sel.a,sel.card);
if(T&&T.length>=2){
const want=ui.tgt&&ui.tgt.uid===sel.uid?ui.tgt.spec:null;
const k=Math.max(0,T.findIndex(t=>t.spec===want));
tgtSpec=T[k].spec;
targets=T.map((t,i)=>({...t,on:i===k,ok:L({...sel.a,target:t.spec})==null}));
}
}
if(v.over)primary={label:"",disabled:true};
else if(ui.insp||ui.menu)primary={label:"Close",close:true};
else if(asked)primary={label:"Your call",disabled:true};
else if(pay){
primary=L({t:"payConfirm"})==null?{label:(pay.from==="prompt"?"Pay for ":ABIL.test(pay.card.name)?"Use ":"Play ")+pay.card.name.replace(ABIL,""),act:{t:"payConfirm"}}
:ctx.excess&&ctx.excess(null)?{label:"Take one back",sub:"More than it costs",disabled:true}
:{label:chiOnly?"Pitch a Chi":"Pitch "+Math.max(1,pay.need-have)+" more",disabled:true};
}else if(pitchStep)primary={label:"Done",pitchDone:true};
else if(arsStep)primary=selArs?{label:"Set in arsenal",act:{t:"arsenal",uid:selArs.uid}}:{label:"No arsenal",act:{t:"arsenal",uid:null}};
else if(defending){
const n=blockH.size+blockG.size;
primary=L({t:"pass"})==null?{label:n?"Block with "+n:"No block",act:{t:"pass"}}:{label:"Waiting for "+foe,disabled:true};
}else if(mine){

if(sel&&targets&&tgtSpec!=="hero"){const on=targets.find(t=>t.on);
primary={label:(on.arc?"Play at ":"Attack ")+on.name,play:{...sel,a:{...sel.a,target:tgtSpec}}};}
else if(sel)primary={label:(sel.verb||(sel.a.t==="activate"?"Activate ":"Play "))+nm,play:targets?{...sel,a:{...sel.a,target:tgtSpec}}:sel};
else if(L({t:"endTurn"})==null)primary={label:"End turn",act:{t:"endTurn"}};
else if(L({t:"pass"})==null)primary={label:"Pass",act:{t:"pass"}};
else primary={label:"Resolving…",disabled:true,stuck:true};
}else primary={label:v.turnPlayer===me?"Waiting for "+foe:foe+"’s turn",disabled:true};


const passLike=primary.act&&(primary.act.t==="pass"||primary.act.t==="endTurn"||primary.act.t==="arsenal"&&primary.act.uid==null);
if(passLike&&!sel&&!selArs)primary.go=arsStep?!(you.hand||[]).some(c=>L({t:"arsenal",uid:c.uid})==null):!!ctx.moves&&ctx.moves().length===0;




if(!primary.disabled&&!primary.close&&(primary.act||primary.play||primary.pitchDone)){
if(passLike){primary.hold=1000;if(!primary.go)primary.careful=true;}
else primary.hold=1000;
}

if(passLike&&!arsStep&&(primary.act.t==="pass"||primary.act.t==="endTurn")){primary.next=nextOf(v,me,foe,defending);
primary.sub="Next: "+(primary.next.length>32?primary.next.replace(/ resolves$/,""):primary.next);}
if(primary.sub==="Next: ")delete primary.sub;
primary.tone=primary.go?"go":primary.careful?"careful":"";
primary.cls=lenClass(primary.label)+(primary.tone&&" "+primary.tone);

primary.prio=mine&&!primary.disabled&&!v.over;



const cue=v.over||pay?null:band||(ctx.holder==null?null:{rest:true,up:ctx.holder!==me,word:ctx.holder===me?"Your move":foe+"'s move"});
const stage=defending?{ask:"Any blocks?"}:pitchStep?{ask:"Pitch order?"}:arsStep?{ask:"Arsenal?"}:{pill:pay?"Paying":pillOf(v),hot:!!pay||v.step==="reaction"};

return{


payAuto:ctx.quickPay!==false&&!!pay&&pay.from!=="handAbility"&&pay.from!=="prompt"&&!ui.insp&&!ui.menu&&have===pay.need&&ctx.paySum(you)>0&&L({t:"payConfirm"})==null,
seat:me,over:!!v.over,mine,pay:!!pay,payCancel:pay&&PAN.cancelWord?PAN.cancelWord(pay):null,defending,arsStep,pitchStep,

bout:[bout(you,me),bout(opp,1-me)].map((x,i)=>{const d=chain&&hit&&hit.kind==="hit"&&!hit.dealt&&hit.n>0&&(chain.mine?1:0)===i,
max=(i?opp:you).maxHp||1;return d?{...x,threat:{at:Math.max(0,x.life-hit.n) / max,w:Math.min(hit.n,x.life) / max}}:x;}),
medal:{n:v.turn,mine:v.turnPlayer===me},second:v.firstPlayer===1-me,
stage,primary,staged,chain,hit,wall,wallAct,mineWall,rail,links,crail,band,cue,lit:v.over?null:ctx.holder,targets,routes,
menu:!!ui.menu,
opp:half(opp,false),you:half(you,true),hand,xtra,
selUid:sel?sel.uid:selArs?selArs.uid:null,
where:!chain?"":(chain.lone?"On the stack":"On the chain")+" · played by "+((chain.lone?chain.own:chain.mine)?"you":foe),
plateL:selI0(sel,selArs,hand)===0&&!(ui.sl>8),
insp:ui.insp||null,ref:ui.ref||null,sl:ui.sl||0
};
}



const markLine=you=>you?"Your hero is marked: some of their cards do more against you until one hits":"Their hero is marked: some cards do more against them until you hit";

return{model,markLine,excessNow,pillOf,permsOf,arenaOf,rowsFor,STRIP,countersOf,formOf,firstName,heroName,cap,seenCard};
});
