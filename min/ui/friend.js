













(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIFriend=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var KEY="dawnblade.crescendo.friend",KEY_RK="dawnblade.crescendo.friend.ranked",MARK="dawnui.attable",V=1,MAX_AGE=3 * 24 * 3600 * 1000,BETWEEN_AGE=3600 * 1000;
var keyOf=function(ranked){return ranked?KEY_RK:KEY;};
function kept(env,ranked,now){
try{
var o=JSON.parse((env||root).localStorage.getItem(keyOf(ranked))||"null");
if(o&&o.v===V&&o.between===true&&!ranked)return /^[A-Z0-9]{4}$/.test(o.code||"")&&(o.seat===0||o.seat===1)&&o.pair&&o.pair.keys&&o.rules&&(now||Date.now())- o.at < BETWEEN_AGE?o:null;
return o&&o.v===V&&(ranked? /^[A-Z0-9]{6}$/.test(o.code||"")&&o.srv&&typeof o.srv.key==="string"&&o.srv.seat===o.seat: /^[A-Z0-9]{4}$/.test(o.code||""))&&(o.seat===0||o.seat===1)&&o.lob&&o.deckSeed&&o.net&&Array.isArray(o.net.log)
&&(now||Date.now())- o.at < MAX_AGE?o:null;
}catch(e){return null;}
}

function read(env,now){return kept(env,true,now)||kept(env,false,now);}

function ahead(o,save){return !!(o&&o.between&&save&&save.at > o.at);}
function clear(env,ranked){try{(env||root).localStorage.removeItem(keyOf(ranked));}catch(e){}mark(env,null);}

function keeper(env,head){
var n=0,text="",top=null,KEY=keyOf(!!head.srv);
return function(k){
if(top==null)top=JSON.stringify(Object.assign({v:V},head)).slice(0,-1);
if(k.log.length < n){n=0;text="";}
for(;n < k.log.length;n++)text +=(n?",":"")+ JSON.stringify(k.log[n]);
try{(env||root).localStorage.setItem(KEY,top + ',"at":' + Date.now()+ ',"net":{"log":[' + text + '],"out":' + JSON.stringify(k.out)+ ',"next":' + k.next + ',"began":' + JSON.stringify(k.began||null)+ ',"head":' + JSON.stringify(k.head||null)+(k.asked&&k.asked.length?',"asked":' + JSON.stringify(k.asked):"")+ "}}");return true;}catch(e){return false;}
};
}

function between(env,o){try{(env||root).localStorage.setItem(KEY,JSON.stringify(Object.assign({v:V,between:true,at:Date.now()},o)));}catch(e){}mark(env,o.code);}
function mark(env,code){try{var s=(env||root).sessionStorage;if(code)s.setItem(MARK,code);else s.removeItem(MARK);}catch(e){}}
function marked(env){try{return(env||root).sessionStorage.getItem(MARK);}catch(e){return null;}}

function straight(env,join){var at=marked(env);return[kept(env,true),kept(env,false)].filter(function(o){return o&&(at===o.code||(!o.srv&&join===o.code));})[0]||null;}


function words(name,why){
if(why==="old")return{title:"Two different versions",text:"One of you has an older page. Both close Dawnblade and open it again. The game is kept on both phones.",busy:false};
if(why==="elsewhere")return{title:"This game is open in another window",text:"Play it there, or close that window and come back from the title.",busy:false};
if(why==="parted")return{title:"This game cannot go on",text:"The two phones no longer agree on what happened, so nothing more can be played here. Start a new table together.",busy:false,gone:true};
return{title:"Waiting for " + name + "\u2019s phone",text:"The link dropped. The game is kept on both phones and goes on by itself when they are back. They may need to open Dawnblade again.",busy:true};
}

function refused(why,code,ranked){
if(ranked&& /^(no-table|auth|taken)$/.test(why||""))return rejoinWords(why,code);
if(ranked&&why==="old-save")return{title:"That game cannot be picked up",text:"Dawnblade was updated while you were away and this ranked game no longer plays the same. The judge gives it to the player who is still there.",dim:true};
if(why==="old-save")return{title:"That game cannot be picked up",text:"Dawnblade was updated while you were away and this game no longer plays the same. Start a new table together.",dim:true};
return{title:"No connection",text:"Your game at table " + code + " is kept on this phone. Check your connection, then try again.",dim:true,again:true};
}


function pipe(env,key){
var P=env.DawnPipe,ST=env.DawnServerTable,tr=P&&P.canSeal()&&ST&&env.SERVER_TABLE?ST.defaultTransport(env.SERVER_TABLE,env):null;
return tr&&tr.channel?{key:key||null,pipe:function(secret){return P.lib({secret:secret,channel:tr.channel});}}:{};
}

function onShow(env,fn){
var d=env.document,w=function(){if(!d.hidden)fn();};
if(!d||!d.addEventListener)return function(){};
d.addEventListener("visibilitychange",w);return function(){d.removeEventListener("visibilitychange",w);};
}

function gameOf(hash){var m= /^#g=(.+)$/.exec(hash||"");return m?m[1]:null;}
function linkKey(hash){var m= /^#k=([0-9a-f]{32})$/.exec(hash||"");return m?m[1]:null;}

function table(a,hero,how,code0,slot){
var S=root.DawnUISession,there=slot?{screen:"f9",kind:"rejoin",v:"rejoin",rj:{code:slot.code,friend:slot}}:{screen:"f9",kind:"phones",v:"phone"};
var fail=function(e){e=e||new Error("the table could not open");if(e.why==="old-save"||(slot&&slot.srv&& /^(no-table|auth|taken)$/.test(e.why||"")))clear(root,!!(slot&&slot.srv));a.nav(Object.assign({},there,slot?{}:{v:"fail"},{netErr:e}));};

if(slot){mark(root,null);root.DawnUIFlow.spendLink(root);a.nav(Object.assign({},there,{net:null,netErr:null,hero:slot.hero,join:null}));}
if(!root.DawnRoom&&root.DawnUILazy)return root.DawnUILazy.load("net",root).then(function(){table(a,hero,how,code0,slot);},fail);
try{
var code=slot?slot.code:code0||root.DawnRoom.makeCode();
var P=root.DawnPipe,key=slot?null:code0?a.key:P&&P.canSeal()?P.newKey():null,line=pipe(root,key);

var net=S.openNetworked(Object.assign(slot&&slot.srv?a.door():{},{how:slot&&slot.srv?"lean-join":how,hero:hero,code:code,rules:a.rules||null,manual:a.manual,resume:slot||null,line:line,
onStatus:function(st){if(st==="waiting"&&a.onWaiting)a.onWaiting();if(st==="closed"||st==="error"){net.dropped=true;a.bump();}}},a.peer),root);
net.start().then(function(){if(!slot)return a.bump();if(a.still())a.nav({net:net});else net.dispose();},function(e){if(!slot)a.nav({netErr:e||new Error("the table could not open")});else if(a.still())fail(e);});
if(!slot)a.nav(Object.assign({},there,{net:net,netErr:null,roomCode:code,key:line.pipe?key:null,guest:how==="room-guest",join:null}));
}catch(e){fail(e);}
}
function Gone(p){
var w=words(p.name||"your friend",p.why),html=root.htmPreact.html;
return html`<${root.DawnUIFlow.Waiting} v="quiet" title=${w.title} text=${w.text} busy=${w.busy} busyLabel="Calling" leaveLabel=${w.gone?"Back to the title":"Leave for now"} onLeave=${function(){if(w.gone)clear(root);else mark(root,null);p.onLeave();}}/>`;
}



const SEAT_MAX_AGE=3 * 24 * 3600 * 1000;
function savedSeat(r){
try{
const ST=r.DawnServerTable,ls=r.localStorage,names=[];
if(!ST||!ST.savedSeats||!ls)return null;
for(let i=0;i < ls.length;i++){const k=ls.key(i);if(/^dawnblade\.srv\.[A-Z0-9]+$/.test(k||""))names.push(k.slice("dawnblade.".length));}
return ST.savedSeats(r.DawnUISession.pageStore(r),names,Date.now(),SEAT_MAX_AGE)[0]||null;
}catch(e){return null;}
}

function rejoinWords(why,code){
if(why==="no-table")return{title:"That table is gone",text:"Table " + code + " closed while you were away. It is not coming back.",dim:true};
if(why==="taken")return{title:"Your seat was taken",text:"Another phone has claimed your seat at table " + code + ".",dim:true};
if(why==="auth")return{title:"That seat is not yours now",text:"Table " + code + " no longer knows this phone's seat.",dim:true};
return{title:"The server did not answer",text:"Your seat at table " + code + " is kept. Check your connection, then try again.",dim:true,again:true};
}
return{ahead:ahead,between:between,keyOf:keyOf,kept:kept,savedSeat:savedSeat,rejoinWords:rejoinWords,pipe:pipe,onShow:onShow,linkKey:linkKey,gameOf:gameOf,KEY:KEY,read:read,clear:clear,keeper:keeper,mark:mark,marked:marked,straight:straight,words:words,refused:refused,table:table,Gone:Gone};
});
