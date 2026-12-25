










(function(root,factory){
if(typeof module==="object"&&module.exports)module.exports=factory(root);
else root.DawnUILazy=factory(root);
})(typeof self !=="undefined"?self:this,function(root){
"use strict";
var pending={};
function listOf(group,doc){
if(!doc||!doc.querySelectorAll)return[];
return Array.prototype.map.call(doc.querySelectorAll('link[rel="dawn-later"][data-group="' + group + '"]'),function(l){return l.getAttribute("href");});
}
function can(group,env){env=env||root;return listOf(group,env.document).length > 0;}
function has(doc,src){
return Array.prototype.some.call(doc.querySelectorAll('script[src],link[rel="stylesheet"]'),function(s){return(s.getAttribute("src")||s.getAttribute("href"))===src;});
}
function load(group,env){
env=env||root;
if(pending[group])return pending[group];
var doc=env.document,srcs=listOf(group,doc);
if(!srcs.length)return Promise.reject(new Error("this page cannot load " + group));
var p=Promise.all(srcs.filter(function(src){return !has(doc,src);}).map(function(src){
return new Promise(function(res,rej){
var css= /\.css$/.test(src),s=doc.createElement(css?"link":"script");
if(css){s.rel="stylesheet";s.href=src;}else{s.src=src;s.async=false;}
s.onload=function(){res();};
s.onerror=function(){if(s.parentNode)s.parentNode.removeChild(s);rej(new Error("could not load " + src));};
doc.head.appendChild(s);
});
}));
pending[group]=p.catch(function(e){delete pending[group];throw e;});
return pending[group];
}
function worker(env){return env.AI_WORKER_URL||listOf("worker",env.document)[0]||"ui/worker/ai.js";}
return{load:load,can:can,listOf:listOf,worker:worker};
});
