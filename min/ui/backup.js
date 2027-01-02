



















(function(root,factory){
var api=factory(root);
if(typeof module==="object"&&module.exports)module.exports=api;
root.DawnUIBackup=api;
})(typeof self!=="undefined"?self:this,function(root){

var V=1,KIND="dawnblade-backup";
function I(){return root.DawnUIIdentity||(typeof require==="function"?require("./identity.js"):null);}
function st(storage){try{var s=typeof storage==="function"?storage():storage;return s||(root.localStorage||null);}catch(e){return null;}}


var NOTE_MAX=600,TEXT_MAX=262144,KEYS_MAX=6000;
var KEEPS=[
{what:"board",re: /^dawnblade\.(loadout\.[a-z0-9]+|board\.[a-z0-9]+\.[a-z0-9]+\.(1st|2nd))$/},
{what:"note",re: /^dawnblade\.guide\.[a-z0-9]+\.[a-z0-9]+$/},
{what:"shelf",re: /^dawnblade\.shelf\.[A-Za-z0-9_.:-]{1,120}$/},
{what:"sum",re: /^dawnblade\.sum\.[A-Za-z0-9_.:-]{1,120}$/},
{what:"game",re: /^dawnblade\.crescendo\.save$/},
{what:"done",re: /^(dawnui\.tut\.[a-z0-9]+|dawnui\.tip\.[A-Za-z0-9]+|dawn\.tip\.pay|dawnui\.quickpay\.said)$/},
{what:"old",re: /^dawnblade\.(aiRecord|best|cup(s|\.end)?)$/},
{what:"set",re: /^(dawnblade\.crescendo\.(last|ranked)|dawnui\.(table\.rules|speed|coach|story|you|opp|sky|quickpay|tips|notice|pile|bigcard|holdact|holdgo|holdcareful|holdplay|holdread|autopitch|autopass|allart|clock|audio\.(muted|volume)))$/}
];
function whatOf(k){for(var i=0;i<KEEPS.length;i++)if(KEEPS[i].re.test(k))return KEEPS[i].what;return null;}
function parsedOr(t,f){try{return JSON.parse(t);}catch(e){return f;}}

function sound(k,v){
var w=whatOf(k);
if(!w||typeof v!=="string"||v.length>TEXT_MAX)return null;
if(/^dawnblade\./.test(k)){var o=parsedOr(v,null);if(o==null||(w==="note"&&(typeof o!=="string"||!o.trim()))||(w==="game"&&!(o.rec&&typeof o.rec==="object")))return null;}
return w;
}
function cleanKept(raw){
var out={},n=0;
if(raw&&typeof raw==="object"&&!Array.isArray(raw))Object.keys(raw).forEach(function(k){if(n<KEYS_MAX&&sound(k,raw[k])){out[k]=raw[k];n++;}});
return out;
}
function kept(storage){
var s=st(storage),raw={};
try{for(var i=0;s&&i<s.length;i++){var k=s.key(i);if(whatOf(k||""))raw[k]=s.getItem(k);}}catch(e){}
return cleanKept(raw);
}

function joinNotes(here,file){
var a=parsedOr(here,""),b=parsedOr(file,"");
if(typeof a!=="string"||b.indexOf(a)>=0)return file;
if(a.indexOf(b)>=0)return here;
return a.length+b.length<NOTE_MAX?JSON.stringify(b+"\n"+a):file;
}

function playedOut(save,circuit){
var r=save&&save.rec;
return!!(r&&circuit&&(circuit.games||[]).some(function(g){return g.seed!=null&&String(g.seed)===String(r.seed)&&g.me===r.hero&&g.foe===r.foe&&g.at>=(save.at||0);}));
}
var LAST={sum:1,shelf:2};

function putKept(storage,map,circuit){
var s=st(storage),left={};if(!s)return left;
Object.keys(map).sort(function(a,b){return(LAST[whatOf(a)]||0)-(LAST[whatOf(b)]||0);}).forEach(function(k){
try{
var w=whatOf(k),v=map[k],here=s.getItem(k);
if(here!=null&&here!==""){
if(w==="old"||w==="shelf"||w==="sum")return;
if(w==="done"){if(!(+v>+here))return;}
if(w==="game"&&sound(k,here))return;
if(w==="note")v=joinNotes(here,v);
}
if(w==="game"&&playedOut(parsedOr(v,null),circuit))return;
s.setItem(k,v);
}catch(e){left[k]=map[k];}
});
return left;
}

function contents(circuit,map){
var n={},out=[],many=function(c,one,more){if(c)out.push(c===1?one:c+" "+more);};
Object.keys(map||{}).forEach(function(k){var w=whatOf(k);n[w]=(n[w]||0)+1;});
if((circuit&&circuit.games&&circuit.games.length)||n.old)out.push("your record");
many(n.board,"a sideboard","sideboards");many(n.note,"a matchup note","matchup notes");
if(n.set||n.done)out.push("your settings");
many(n.shelf,"a game to look back on","games to look back on");many(n.sum,"the numbers of a game","games' numbers");
if(n.game)out.push("your game in progress");
return out.length>1?out.slice(0,-1).join(", ")+" and "+out[out.length-1]:out[0]||"";
}

function exportText(rec,circuit,more){
return JSON.stringify({kind:KIND,v:V,secret:rec.secret,name:I().cleanName(rec.name),created:rec.created,circuit:circuit||null,kept:cleanKept(more)});
}
function importText(text){
var o,t=String(text==null?"":text).trim();
if(!t)return{ok:false,why:"That file is empty."};
try{o=JSON.parse(t);}catch(e){return{ok:false,why:t.indexOf('{"kind":"'+KIND+'"')===0?"That backup is cut short: part of the file is missing. Save it again where you made it.":"That file is not a Dawnblade backup."};}
if(!o||o.kind!==KIND)return{ok:false,why:"That file is not a Dawnblade backup."};
if(o.v!==V)return{ok:false,why:"That backup was made by a newer Dawnblade. Update the page and try again."};
var rec=I().cleanRec({v:V,secret:o.secret,name:o.name,created:o.created,welcomed:true});
if(!rec)return{ok:false,why:"That backup is damaged: its player ID cannot be read."};
return{ok:true,rec:rec,circuit:o.circuit&&typeof o.circuit==="object"&&!Array.isArray(o.circuit)?o.circuit:null,kept:cleanKept(o.kept)};
}


function restoreFrom(storage,parsed,Circuit){
storage=st(storage);
I().save(parsed.rec,storage);
var C=Circuit||root.DawnCircuit;
if(parsed.circuit&&C){
var here=C.load(storage),back=C.cleanStore(parsed.circuit);
if(back)C.save(kin(C,here)?merge(C,here,back):back,storage);
}
parsed.left=putKept(storage,parsed.kept||{},C?C.load(storage):null);
return I().load(storage);
}





function copy(x){return JSON.parse(JSON.stringify(x));}
function weight(s){var n=s.games.length;Object.keys(s.folded).forEach(function(k){Object.keys(s.folded[k]).forEach(function(h){var c=s.folded[k][h];n+=c.w+c.l+c.d;});});return n;}

function kin(C,s){return weight(s)>0||JSON.stringify(s.marks)!==JSON.stringify(C.empty("d").marks);}
function merge(C,a,b,heroes){
var bBase=weight(b)>weight(a),base=bBase?b:a,other=bBase?a:b,out=copy(base),from=-Infinity;
if(weight(base)>base.games.length)from=base.games.reduce(function(m,g){return Math.min(m,g.at);},Infinity);
other.games.forEach(function(g){var r=g.at>=from?C.record(out,g,heroes):null;if(r)out=r.store;});
out.games.sort(function(x,y){return x.at-y.at;});
var m=out.marks,o=other.marks;
Object.keys(o.beat).forEach(function(h){var l=m.beat[h]=m.beat[h]||[];o.beat[h].forEach(function(f){if(l.indexOf(f)<0)l.push(f);});});
Object.keys(o.road).forEach(function(f){if(!m.road[f]||o.road[f].at<m.road[f].at)m.road[f]=copy(o.road[f]);});
Object.keys(o.days).forEach(function(d){if(!m.days[d])m.days[d]=copy(o.days[d]);});
if(o.best.fastWin&&(!m.best.fastWin||o.best.fastWin.turns<m.best.fastWin.turns))m.best.fastWin=copy(o.best.fastWin);
if(o.best.closeWin&&(!m.best.closeWin||o.best.closeWin.life<m.best.closeWin.life))m.best.closeWin=copy(o.best.closeWin);
if(o.best.peak&&(!m.best.peak||o.best.peak.rating>m.best.peak.rating))m.best.peak=copy(o.best.peak);
m.best.run=Math.max(m.best.run,o.best.run,C.runOf(out.games));
m.streak.best=Math.max(m.streak.best,o.streak.best);
if(o.summit&&(!m.summit||o.summit.at<m.summit.at))m.summit=copy(o.summit);
out.device=a.device;out.created=Math.min(a.created,b.created);out.flag=null;
return out;
}

return{KEEPS:KEEPS,kept:kept,contents:contents,exportText:exportText,importText:importText,merge:merge,restore:restoreFrom};
});
