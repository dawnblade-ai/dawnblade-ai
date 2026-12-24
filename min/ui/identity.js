
















(function(root,factory){
var api=factory(root);
if(typeof module==="object"&&module.exports)module.exports=api;
root.DawnUIIdentity=api;
})(typeof self !=="undefined"?self:this,function(root){

var KEY="dawnblade.id",V=1,NAME_MAX=24;
var CROCK="0123456789ABCDEFGHJKMNPQRSTVWXYZ";
var SECRET_RE= /^[0-9a-f]{32}$/;
var memory=null;

function sha(){return root.DawnSHA||(typeof require==="function"?require("../engine/sha256.js"):null);}
function st(storage){try{var s=typeof storage==="function"?storage():storage;return s||(root.localStorage||null);}catch(e){return null;}}



var INVIS= /[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Zl}\p{Zp}ᅟᅠㅤﾠ⠀]/gu;
function cleanName(s){
var t=String(s==null?"":s);
try{t=t.normalize("NFC");}catch(e){}
t=t.replace(/\s+/g," ").replace(INVIS,"").replace(/\s+/g," ").trim();
return Array.from(t).slice(0,NAME_MAX).join("").trim();
}

function publicId(secret){
var hex=sha().sha256("dawnblade-public|" + secret),bits="";
for(var i=0;i < 10;i++)bits +=parseInt(hex[i],16).toString(2).padStart(4,"0");
var out="";
for(var j=0;j < 40;j +=5)out +=CROCK[parseInt(bits.slice(j,j + 5),2)];
return out;
}
function fmtId(id){return id?String(id).slice(0,4)+ "-" + String(id).slice(4):"";}

function cleanRec(raw){
if(!raw||typeof raw !=="object"||raw.v !==V||!SECRET_RE.test(raw.secret))return null;
return{v:V,secret:raw.secret,name:cleanName(raw.name),created:typeof raw.created==="number"?raw.created:Date.now(),
welcomed:raw.welcomed===true,id:publicId(raw.secret)};
}
function load(storage){
var s=st(storage),raw=null;
try{raw=s?JSON.parse(s.getItem(KEY)):null;}catch(e){raw=null;}
return cleanRec(raw)||(memory?cleanRec(memory):null);
}
function save(rec,storage){
var keep={v:V,secret:rec.secret,name:cleanName(rec.name),created:rec.created,welcomed:!!rec.welcomed};
memory=keep;
var s=st(storage);
try{if(s){s.setItem(KEY,JSON.stringify(keep));return true;}}catch(e){}
return false;
}
function ensure(storage){
var r=load(storage);
if(r)return r;
r=cleanRec({v:V,secret:sha().nonce(),name:"",created:Date.now(),welcomed:false});
save(r,storage);
return r;
}
function renameTo(storage,name){var r=ensure(storage);r.name=cleanName(name);save(r,storage);return r;}
function welcome(storage){var r=ensure(storage);r.welcomed=true;save(r,storage);return r;}

return{KEY:KEY,NAME_MAX:NAME_MAX,cleanName:cleanName,publicId:publicId,fmtId:fmtId,load:load,save:save,ensure:ensure,
setName:renameTo,welcome:welcome,cleanRec:cleanRec};
});
