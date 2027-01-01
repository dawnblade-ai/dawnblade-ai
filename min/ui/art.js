











(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUIArt=factory(root);
})(typeof self!=="undefined"?self:this,function(root){

var LANES=6;
var keep=new Map();
var queue=[],busy=0,subs=[];


function urlsOf(db,builds,heroes){
var out=[],seen=new Set(),text=[],names=new Set(),add=function(c){if(!c)return;text.push(String(c.tx||""));names.add(c.name);if(c.img&&!seen.has(c.img)){seen.add(c.img);out.push(c.img);}};
(builds||[]).forEach(function(b){if(!b)return;[].concat(b.deck||[],b.gear||[],b.startItem?[b.startItem.card]:[]).forEach(add);});
(heroes||[]).forEach(add);

var BD=root.DawnBuild;if(BD&&BD.flipBackOf)names.forEach(function(n){var k=BD.flipBackOf(db,n),u=k&&faceOf(db,k);if(u&&!seen.has(u)){seen.add(u);out.push(u);}});

if(BD&&BD.facesOf)(heroes||[]).forEach(function(h){var e=h&&((db.byName||{})[String(h.name).toLowerCase()]||[]).filter(function(c){return c.n===h.name;})[0];BD.facesOf(db,e).forEach(function(k){var u=faceOf(db,k);if(u&&!seen.has(u)){seen.add(u);out.push(u);}});});
var also=tokensNamed(db,text);

text.forEach(function(t){var m= /become a random agent of ([a-z]+)/i.exec(t);if(m&&BD&&BD.agentsOf)also=also.concat(BD.agentsOf(db,m[1].toLowerCase()));});

if(text.some(function(t){return /\btranscends?\b/i.test(t);}))also=also.concat(((db.byName||{})["inner chi"]||[]).slice(0,1));
also.forEach(function(c){var u=faceOf(db,c);if(u&&!seen.has(u)){seen.add(u);out.push(u);}});
return out;
}

function faceOf(db,c){
var C=root.DawnCards;if(c.img)return c.img;
var r=C&&C.resolveEntry?C.resolveEntry(db,{name:c.n,p:0,code:null,q:1}):null;
return(r&&r.img)||(c.pr&&c.pr._first)||null;
}


function tokensNamed(db,texts){
var all=[],got=new Set(),out=[],todo=texts.slice();
Object.keys((db&&db.byName)||{}).forEach(function(k){(db.byName[k]||[]).forEach(function(c){var n=String(c.n||"");if(n)all.push({c:c,n:n,low:(c.ty||[]).indexOf("Token")>=0?n.toLowerCase():null});});});
while(todo.length){
var t=todo.pop(),low=t.toLowerCase();if(!t)continue;
all.forEach(function(x){if(!got.has(x.n)&&(x.low?low.indexOf(x.low)>=0:t.indexOf(x.n)>=0)){got.add(x.n);out.push(x.c);if(x.low)todo.push(String(x.c.tx||""));}});
}
return out;
}

function pump(env){
while(busy<LANES&&queue.length){
(function(u){
var rec=keep.get(u),im=new env.Image(),done=function(ok){if(rec.done)return;rec.done=true;rec.ok=ok;busy--;subs.slice().forEach(function(f){f();});pump(env);};
busy++;rec.im=im;im.decoding="async";
im.onload=function(){if(rec.lite){rec.im=null;done(true);}else if(im.decode)im.decode().then(function(){done(true);},function(){done(true);});else done(true);};
im.onerror=function(){keep.delete(u);done(false);};
im.src=u;
})(queue.shift());
}
}

function load(env,urls,lite){
if(!env||typeof env.Image!=="function")return 0;
var fresh=(urls||[]).filter(function(u){var r=u&&keep.get(u);return u&&(!r||(!lite&&r.lite));});
fresh.forEach(function(u){var r=keep.get(u);if(r&&!r.done&&r.im)r.lite=false;else keep.set(u,{im:null,ok:false,done:false,lite:!!lite});});
if(!lite)queue=queue.filter(function(u){return fresh.indexOf(u)<0;});
var go=fresh.filter(function(u){return!keep.get(u).im;});
queue=lite?queue.concat(go):go.concat(queue);
pump(env);
return fresh.length;
}
function stock(env,urls){return load(env,urls,true);}

function stop(){queue=queue.filter(function(u){var r=keep.get(u);if(r&&r.lite){keep.delete(u);return false;}return true;});subs.slice().forEach(function(f){f();});}
function progress(urls){var n=0;urls.forEach(function(u){var r=keep.get(u);if(r&&r.done)n++;});return{done:n,of:urls.length};}

function warm(env,db,builds,heroes){try{return load(env,urlsOf(db,builds,heroes));}catch(e){return 0;}}

function onChange(f){subs.push(f);return function(){subs=subs.filter(function(x){return x!==f;});};}

return{urlsOf:urlsOf,tokensNamed:tokensNamed,load:load,warm:warm,progress:progress,stock:stock,stop:stop,onChange:onChange,LANES:LANES,waiting:function(){return queue.length+busy;}};
});
