/* ============================================================
   CRESCENDO — ui/art.js  ·  DawnUIArt: THE CARD ART IS HERE BEFORE IT IS NEEDED (user, 2026-12-22: "I wish we could make some kind of
   preload of all the card images so there is no delay in their presentation").

   Until v8.99 a match asked for its art at the deal, both decks at once, and never for its tokens or heroes. Now:
     warm(env, db, builds)   everything a match can show: both decks, gear, heroes, and every TOKEN their text names (and the tokens those
                             name); asked for as soon as both heroes are known (ui/app.js, on the seating screen), again at the deal (free)
     stock(env, urls)        every card of every deck, for a player who turned "All card art" on (Menu > Fine-tune, off by default: it is
                             about 25 MB). It waits behind any match's own art, and is only downloaded, never decoded or held in memory
   Six at a time; a match's pictures are DECODED, not only downloaded, and held for the page's life. The files are the card database's
   public pictures: the browser keeps them on its own (sw.js leaves them alone, they come without CORS).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIArt = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var LANES = 6;
var keep = new Map();          /* url -> {im, ok}: asked for once per page */
var queue = [], busy = 0, subs = [];

/* the art of one match, in the order it is wanted: decks and gear, heroes, then what their text can make. Pure. */
function urlsOf(db, builds, heroes){
  var out = [], seen = new Set(), text = [], names = new Set(), add = function(c){ if(!c) return; text.push(String(c.tx || "")); names.add(c.name); if(c.img && !seen.has(c.img)){ seen.add(c.img); out.push(c.img); } };
  (builds || []).forEach(function(b){ if(!b) return; [].concat(b.deck || [], b.gear || [], b.startItem ? [b.startItem.card] : []).forEach(add); });
  (heroes || []).forEach(add);
  /* the other face of a double-faced card, when a match can turn it (Suraya; CR 9.1) */
  var BD = root.DawnBuild; if(BD && BD.flipBackOf) names.forEach(function(n){ var k = BD.flipBackOf(db, n), u = k && faceOf(db, k); if(u && !seen.has(u)){ seen.add(u); out.push(u); } });
  /* and a hero's own other side (J557) */
  if(BD && BD.facesOf) (heroes || []).forEach(function(h){ var e = h && ((db.byName || {})[String(h.name).toLowerCase()] || []).filter(function(c){ return c.n === h.name; })[0]; BD.facesOf(db, e).forEach(function(k){ var u = faceOf(db, k); if(u && !seen.has(u)){ seen.add(u); out.push(u); } }); });
  var also = tokensNamed(db, text);
  /* the Agents a hero may become ("you become a random agent of chaos"), by the engine's own reader of them */
  text.forEach(function(t){ var m = /become a random agent of ([a-z]+)/i.exec(t); if(m && BD && BD.agentsOf) also = also.concat(BD.agentsOf(db, m[1].toLowerCase())); });
  /* a card that transcends comes back as its other face, and both faces of it are one name in the database (engine/effects.js "transcends") */
  if(text.some(function(t){ return /\btranscends?\b/i.test(t); })) also = also.concat(((db.byName || {})["inner chi"] || []).slice(0, 1));
  also.forEach(function(c){ var u = faceOf(db, c); if(u && !seen.has(u)){ seen.add(u); out.push(u); } });
  return out;
}
/* the picture a card made in play wears: the resolver's own pick for its bare name, as the engine asks it (effects.js) */
function faceOf(db, c){
  var C = root.DawnCards; if(c.img) return c.img;
  var r = C && C.resolveEntry ? C.resolveEntry(db, {name: c.n, p: 0, code: null, q: 1}) : null;
  return (r && r.img) || (c.pr && c.pr._first) || null;
}
/* every token a text names, and every token THOSE name; and any other card named outright ("create a Crouching Tiger"), in the printed
   capitals, so a word of the rules is not taken for a card. Read off the printed names: no list is kept */
function tokensNamed(db, texts){
  var all = [], got = new Set(), out = [], todo = texts.slice();
  Object.keys((db && db.byName) || {}).forEach(function(k){ (db.byName[k] || []).forEach(function(c){ var n = String(c.n || ""); if(n) all.push({c: c, n: n, low: (c.ty || []).indexOf("Token") >= 0 ? n.toLowerCase() : null}); }); });
  while(todo.length){
    var t = todo.pop(), low = t.toLowerCase(); if(!t) continue;
    all.forEach(function(x){ if(!got.has(x.n) && (x.low ? low.indexOf(x.low) >= 0 : t.indexOf(x.n) >= 0)){ got.add(x.n); out.push(x.c); if(x.low) todo.push(String(x.c.tx || "")); } });
  }
  return out;
}

function pump(env){
  while(busy < LANES && queue.length){
    (function(u){
      var rec = keep.get(u), im = new env.Image(), done = function(ok){ if(rec.done) return; rec.done = true; rec.ok = ok; busy--; subs.slice().forEach(function(f){ f(); }); pump(env); };
      busy++; rec.im = im; im.decoding = "async";
      im.onload = function(){ if(rec.lite){ rec.im = null; done(true); } else if(im.decode) im.decode().then(function(){ done(true); }, function(){ done(true); }); else done(true); };
      im.onerror = function(){ keep.delete(u); done(false); };   /* a dropped line may be asked for again */
      im.src = u;
    })(queue.shift());
  }
}
/* ask for these, once each. `lite` (stock) goes behind what is waiting; a match's go in front, one that was only stocked again, to be decoded */
function load(env, urls, lite){
  if(!env || typeof env.Image !== "function") return 0;
  var fresh = (urls || []).filter(function(u){ var r = u && keep.get(u); return u && (!r || (!lite && r.lite)); });
  fresh.forEach(function(u){ var r = keep.get(u); if(r && !r.done && r.im) r.lite = false; else keep.set(u, {im: null, ok: false, done: false, lite: !!lite}); });
  if(!lite) queue = queue.filter(function(u){ return fresh.indexOf(u) < 0; });
  var go = fresh.filter(function(u){ return !keep.get(u).im; });
  queue = lite ? queue.concat(go) : go.concat(queue);
  pump(env);
  return fresh.length;
}
function stock(env, urls){ return load(env, urls, true); }
/* a player who turned it off again: what is still waiting is not asked for (a match's own is) */
function stop(){ queue = queue.filter(function(u){ var r = keep.get(u); if(r && r.lite){ keep.delete(u); return false; } return true; }); subs.slice().forEach(function(f){ f(); }); }
function progress(urls){ var n = 0; urls.forEach(function(u){ var r = keep.get(u); if(r && r.done) n++; }); return {done: n, of: urls.length}; }

function warm(env, db, builds, heroes){ try { return load(env, urlsOf(db, builds, heroes)); } catch(e){ return 0; } }

function onChange(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; }

return {urlsOf: urlsOf, tokensNamed: tokensNamed, load: load, warm: warm, progress: progress, stock: stock, stop: stop, onChange: onChange, LANES: LANES, waiting: function(){ return queue.length + busy; }};
});
