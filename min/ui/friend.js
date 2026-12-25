












(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIFriend=factory(root);
})(typeof self !=="undefined"?self:this,function(root){

var KEY="dawnblade.crescendo.friend",MARK="dawnui.attable",V=1,MAX_AGE=3 * 24 * 3600 * 1000;
function read(env,now){
try{
var o=JSON.parse((env||root).localStorage.getItem(KEY)||"null");
return o&&o.v===V&& /^[A-Z0-9]{4}$/.test(o.code||"")&&(o.seat===0||o.seat===1)&&o.lob&&o.deckSeed&&o.net&&Array.isArray(o.net.log)
&&(now||Date.now())- o.at < MAX_AGE?o:null;
}catch(e){return null;}
}
function clear(env){try{(env||root).localStorage.removeItem(KEY);}catch(e){}mark(env,null);}

function keeper(env,head){
var n=0,text="",top=null;
return function(k){
if(top==null)top=JSON.stringify(Object.assign({v:V},head)).slice(0,-1);
if(k.log.length < n){n=0;text="";}
for(;n < k.log.length;n++)text +=(n?",":"")+ JSON.stringify(k.log[n]);
try{(env||root).localStorage.setItem(KEY,top + ',"at":' + Date.now()+ ',"net":{"log":[' + text + '],"out":' + JSON.stringify(k.out)+ ',"next":' + k.next + "}}");return true;}catch(e){return false;}
};
}
function mark(env,code){try{var s=(env||root).sessionStorage;if(code)s.setItem(MARK,code);else s.removeItem(MARK);}catch(e){}}
function marked(env){try{return(env||root).sessionStorage.getItem(MARK);}catch(e){return null;}}

function straight(env,join){var o=read(env);return o&&(marked(env)===o.code||join===o.code)?o:null;}


function words(name,why){
if(why==="old")return{title:"Two different versions",text:"One of you has an older page. Both close Dawnblade and open it again. The game is kept on both phones.",busy:false};
if(why==="elsewhere")return{title:"This game is open in another window",text:"Play it there, or close that window and come back from the title.",busy:false};
if(why==="parted")return{title:"This game cannot go on",text:"The two phones no longer agree on what happened, so nothing more can be played here. Start a new table together.",busy:false,gone:true};
return{title:"Waiting for " + name + "\u2019s phone",text:"The link dropped. The game is kept on both phones and goes on by itself when they are back. They may need to open Dawnblade again.",busy:true};
}

function refused(why,code){
if(why==="old-save")return{title:"That game cannot be picked up",text:"Dawnblade was updated while you were away and this game no longer plays the same. Start a new table together.",dim:true};
return{title:"No connection",text:"Your game at table " + code + " is kept on this phone. Check your connection, then try again.",dim:true,again:true};
}

function table(a,hero,how,code0,slot){
var S=root.DawnUISession,there=slot?{screen:"f9",kind:"rejoin",v:"rejoin",rj:{code:slot.code,friend:slot}}:{screen:"f9",kind:"phones",v:"phone"};
var fail=function(e){e=e||new Error("the table could not open");if(e.why==="old-save")clear(root);a.nav(Object.assign({},there,slot?{}:{v:"fail"},{netErr:e}));};
if(slot){mark(root,null);root.DawnUIFlow.spendLink(root);a.nav(Object.assign({},there,{net:null,netErr:null,hero:slot.hero,join:null}));}
if(!root.DawnRoom&&root.DawnUILazy)return root.DawnUILazy.load("net",root).then(function(){table(a,hero,how,code0,slot);},fail);
try{
var code=slot?slot.code:code0||root.DawnRoom.makeCode();
var net=S.openNetworked(Object.assign({how:how,hero:hero,code:code,manual:a.manual,resume:slot||null,
onStatus:function(st){if(st==="closed"||st==="error"){net.dropped=true;a.bump();}}},a.peer),root);
net.start().then(function(){if(!slot)return a.bump();if(a.still())a.nav({net:net});else net.dispose();},function(e){if(!slot)a.nav({netErr:e||new Error("the table could not open")});else if(a.still())fail(e);});
if(!slot)a.nav(Object.assign({},there,{net:net,netErr:null,hero:hero,roomCode:code,guest:how==="room-guest",join:null}));
}catch(e){fail(e);}
}
function Gone(p){
var w=words(p.name||"your friend",p.why),html=root.htmPreact.html;
return html`<${root.DawnUIFlow.Waiting} v="quiet" title=${w.title} text=${w.text} busy=${w.busy} busyLabel="Calling" leaveLabel=${w.gone?"Back to the title":"Leave for now"} onLeave=${function(){if(w.gone)clear(root);else mark(root,null);p.onLeave();}}/>`;
}
return{KEY:KEY,read:read,clear:clear,keeper:keeper,mark:mark,marked:marked,straight:straight,words:words,refused:refused,table:table,Gone:Gone};
});
