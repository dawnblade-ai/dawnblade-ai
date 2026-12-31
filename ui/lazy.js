/* ============================================================
   ui/lazy.js — DawnUILazy: LOAD ON DEMAND (S3, v8.60). The multiplayer modules (engine/referee.js, net.js, lobby.js,
   room.js) are not <script> tags on play.html: a first visit that only plays the AI never downloads them. play.html names them as
   <link rel="dawn-later" data-group="net" href="..."> in the order they must load; a browser fetches nothing for an unknown
   rel, sw.js still precaches every href (offline keeps working), and tools/weight.js counts them apart from the first visit.
     load(group, env) -> Promise   appends the group's scripts (async=false keeps their order) and style sheets once; a failure can be tried again
     can(group, env)               the page names that group (so a mode it serves may light before it is loaded)
     (group "draft": a draft against the computer, B8. Some of its files are group "net"'s too: whichever is asked for first brings them, once)
     (group "review": Look back, its count, a second try from it and a game sent as a link, with their sheet, asked for from the result page; V7, W4, A1, A6)
     listOf(group, doc)            the group's files, in page order
     worker(env)                   where the AI worker's file stands: the page's own tag says (group "worker")
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILazy = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";
var pending = {};
function listOf(group, doc){
  if(!doc || !doc.querySelectorAll) return [];
  return Array.prototype.map.call(doc.querySelectorAll('link[rel="dawn-later"][data-group="' + group + '"]'), function(l){ return l.getAttribute("href"); });
}
function can(group, env){ env = env || root; return listOf(group, env.document).length > 0; }
function has(doc, src){
  return Array.prototype.some.call(doc.querySelectorAll('script[src],link[rel="stylesheet"]'), function(s){ return (s.getAttribute("src") || s.getAttribute("href")) === src; });
}
function load(group, env){
  env = env || root;
  if(pending[group]) return pending[group];
  var doc = env.document, srcs = listOf(group, doc);
  if(!srcs.length) return Promise.reject(new Error("this page cannot load " + group));
  var p = Promise.all(srcs.filter(function(src){ return !has(doc, src); }).map(function(src){
    return new Promise(function(res, rej){
      var css = /\.css$/.test(src), s = doc.createElement(css ? "link" : "script");
      if(css){ s.rel = "stylesheet"; s.href = src; } else { s.src = src; s.async = false; }
      s.onload = function(){ res(); };
      s.onerror = function(){ if(s.parentNode) s.parentNode.removeChild(s); rej(new Error("could not load " + src)); };
      doc.head.appendChild(s);
    });
  }));
  pending[group] = p.catch(function(e){ delete pending[group]; throw e; });
  return pending[group];
}
function worker(env){ return env.AI_WORKER_URL || listOf("worker", env.document)[0] || "ui/worker/ai.js"; }
return {load: load, can: can, listOf: listOf, worker: worker};
});
