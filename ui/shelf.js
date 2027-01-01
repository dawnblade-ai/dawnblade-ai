/* ============================================================
   ui/shelf.js — DawnUIShelf: GAMES KEPT (A4, v9.35; docs/AFTER-THE-GAME.md section 6). The last 30 games against the computer stay on this phone, moves and
   numbers, and open again from the Circuit's list of games: Look back whole, with its highlights, the replay and Play from here.

   THE NUMBERS ARE KEPT WITH THE GAME, not worked out later: a new version of Dawnblade can play an old record out differently. On opening, the record is
   counted again; when it reaches the same winner, life and turn, that count is shown and everything works. When it does not, the kept numbers are shown and
   the page says that the replay is gone (`old`).
     keep(id, rec, env, c?)  `id` is the game's own in the Circuit's store (its last part is when it ended). Oldest out past MOST, or when the phone is full.
     has(id) · ids() · clear()                          open(id, env) -> {rec, res, old} | null
     packRec/openRec · packCount/openCount              small and lossless, held by test/ui-shelf.test.js
     Page({look, pace, onExit, onClose})                the page: `look` = {shelf: id, foe, steady, rec?, res?, ...} (a second try or the replay hands it back whole)
   One key a game (KEY + id), so one that is damaged takes no other with it; ui/backup.js carries them. Never a friend's game: its other hand is not yours to see.
   ui/send.js packs a game for a link with the same `packRec`, and asks `sameEnd` the same question.
   Loaded with Look back (ui/lazy.js, group "review"); ui/circuit-play.js `finish` keeps, ui/circuit-view.js offers.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIShelf = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var KEY = "dawnblade.shelf.", MOST = 30, V = 1;
function box(env){ try { return (env || root).localStorage || null; } catch(e){ return null; } }

/* ---- the record: every move has one of a few shapes ("play" with a uid and a zone); a move is the shape's number and its values ---- */
function packRec(rec){
  var shapes = [], at = {}, o = Object.assign({}, rec);
  o.actions = rec.actions.map(function(x){
    var a = x.a || {}, ks = Object.keys(a).filter(function(k){ return k !== "t"; }), more = Object.keys(x).filter(function(k){ return k !== "s" && k !== "a"; });
    var key = JSON.stringify([a.t, ks, more]); if(at[key] == null){ at[key] = shapes.length; shapes.push([a.t, ks, more]); }
    return [at[key] * 2 + (x.s ? 1 : 0)].concat(ks.map(function(k){ return a[k]; }), more.map(function(k){ return x[k]; }));
  });
  o.shapes = shapes; return o;
}
function openRec(o){
  var rec = Object.assign({}, o); delete rec.shapes;
  rec.actions = o.actions.map(function(r){
    var sh = o.shapes[r[0] >> 1], a = {}, x = {s: r[0] & 1, a: a}, j = 1; if(sh[0] !== undefined && sh[0] !== null) a.t = sh[0];
    sh[1].forEach(function(k){ a[k] = r[j++]; }); sh[2].forEach(function(k){ x[k] = r[j++]; }); return x;
  });
  return rec;
}

/* ---- the count (ui/tally.js): every number of it, the cards by name; a picture is found again when it is opened ---- */
var CELL = ["sent", "through", "blocked", "prevented", "past", "ally"], HIT = CELL.concat(["i", "from", "hp"]);
var ROW = ["sent", "through", "extra", "blocked", "prevented", "gained", "attacks", "hits", "played", "blocks", "pitched", "pitch", "spent", "lost", "gave", "took", "got"];   /* the last three since v9.37: a game kept before has none, and none is not 0 */
function nums(x, ks){ return ks.map(function(k){ return x[k] | 0; }); }
function named(v, ks, o){ ks.forEach(function(k, i){ if(i < v.length) o[k] = v[i]; }); return o; }
function packCount(c, env){
  var names = [], at = {}, id = function(name, face){ var p = face ? face.pitch | 0 : 0; if(at[name] == null){ at[name] = names.length; names.push([name, p]); } return at[name]; }, TL = (env || root).DawnUITally || root.DawnUITally;
  var o = {turns: c.turns.map(function(t){ return {t: t.turn, w: t.who, s: t.seat.map(function(x){ return nums(x, CELL); }), l: t.life, o: t.own, g: t.gained,
      h: t.hits.map(function(h){ return [id(h.name, h.face), h.by, (h.attack ? 1 : 0) + (h.arcane ? 2 : 0)].concat(nums(h, HIT), h.gifts ? [h.gifts.map(function(g){ return [id(g.name, c.seats[g.by].rows[g.name].face), g.by, g.n]; })] : []); })}; }),
    seats: c.seats.map(function(s){ var x = Object.assign({}, s); x.rows = Object.keys(s.rows).map(function(k){ return [id(k, s.rows[k].face)].concat(nums(s.rows[k], ROW)); }); return x; }),
    over: c.over, turn: c.turn, life: c.life, loose: c.loose, unnamed: c.unnamed, line: c.line.map(function(p){ return [p.i, p.life[0], p.life[1]]; }),
    left: c.left || [0, 1].map(function(i){ return TL.left(c.end, i, env); }), next: nextOf(c).map(function(x){ return id(x.name, x); })};
  o.names = names; return o;
}
/* `face(name, pitch)`: the card's picture as it is today */
function openCount(o, face){
  var faces = o.names.map(function(n){ return face(n[0], n[1]); }), name = function(i){ return o.names[i][0]; };
  return {turns: o.turns.map(function(t){
      var T = {turn: t.t, who: t.w, seat: t.s.map(function(v){ return named(v, CELL, {}); }), life: t.l, at: null,
        hits: t.h.map(function(v){ var gf = v[3 + HIT.length]; return named(v.slice(3, 3 + HIT.length), HIT, Object.assign(gf ? {gifts: gf.map(function(g){ return {name: name(g[0]), by: g[1], n: g[2]}; })} : {}, {name: name(v[0]), face: faces[v[0]], by: v[1], to: 1 - v[1], attack: !!(v[2] & 1), arcane: !!(v[2] & 2)})); })};
      if(t.o) T.own = t.o; if(t.g) T.gained = t.g; return T; }),
    seats: o.seats.map(function(s){ var x = Object.assign({}, s); x.rows = {}; s.rows.forEach(function(v){ x.rows[name(v[0])] = named(v.slice(1), ROW, {name: name(v[0]), face: faces[v[0]]}); }); return x; }),
    over: o.over, turn: o.turn, life: o.life, loose: o.loose, unnamed: o.unnamed, line: o.line.map(function(p){ return {i: p[0], life: [p[1], p[2]]}; }), left: o.left, next: o.next.map(function(i){ return faces[i]; })};
}
/* the cards the player would have drawn next (Look back's last card) */
function nextOf(c){ return c.next || (c.end.sides[0].deck || []).slice(0, c.end.sides[0].int || 4).map(function(x){ return Object.assign({name: x.name, pitch: x.pitch | 0, img: x.img || null}, x.hz ? {hz: true} : null); }); }

/* ---- the shelf ---- */
function when(id){ return parseInt(String(id).split(".").pop(), 36) || 0; }
/* newest first */
function ids(env){
  var s = box(env), out = [];
  try { for(var i = 0; s && i < s.length; i++){ var k = s.key(i); if(k && k.indexOf(KEY) === 0) out.push(k.slice(KEY.length)); } } catch(e){}
  return out.sort(function(a, b){ return when(b) - when(a); });
}
function has(id, env){ var s = box(env); try { return !!(s && s.getItem(KEY + id)); } catch(e){ return false; } }
function drop(id, env){ try { box(env).removeItem(KEY + id); } catch(e){} }
function clear(env){ ids(env).forEach(function(id){ drop(id, env); }); }
function keep(id, rec, env, c){
  env = env || root; var s = box(env), TL = env.DawnUITally || root.DawnUITally; if(!s) return false;
  c = c || TL.count(rec, env); var SM = env.DawnUISums || root.DawnUISums; if(SM) SM.keep(id, rec, c, env);   /* its small sum outlives it (your numbers over many games) */
  var text = JSON.stringify({v: V, r: packRec(rec), c: packCount(c, env)}), all = ids(env).filter(function(x){ return x !== String(id); });
  while(all.length >= MOST) drop(all.pop(), env);
  /* a full phone: the oldest kept games give way, and nothing else on the phone does */
  for(;;){ try { s.setItem(KEY + id, text); return true; } catch(e){ if(!all.length) return false; drop(all.pop(), env); } }
}
function sameEnd(a, b){ var w = function(c){ return c.over && c.over.winner != null ? c.over.winner : null; }; return w(a) === w(b) && a.turn === b.turn && a.life[0] === b.life[0] && a.life[1] === b.life[1]; }
/* -> {rec, res: the count, old: true when this version does not play it out as it was}, or null when there is nothing to open */
function open_(id, env){
  env = env || root; var s = box(env), TL = env.DawnUITally || root.DawnUITally, AG = env.DawnUIAgain || root.DawnUIAgain, o, rec, was, now = null;
  try { o = JSON.parse(s.getItem(KEY + id)); if(!o || o.v !== V) return null; rec = openRec(o.r); was = openCount(o.c, picturesOf(rec, AG, env)); } catch(e){ return null; }
  try { now = TL.count(rec, env); } catch(e){}
  return now && sameEnd(now, was) ? {rec: rec, res: now, old: false} : {rec: rec, res: was, old: true};
}
/* the pictures of both decks as they are dealt today; a token's, or a card that left, out of the card pool */
function picturesOf(rec, AG, env){
  var by = {}, C = env.DawnCards, F = root.DawnUIFlow, db = null, TL = env.DawnUITally || root.DawnUITally;
  try { AG.dealt(rec, env).sides.forEach(function(sd){ Object.keys(sd).forEach(function(k){ [].concat(sd[k] || []).forEach(function(x){ var c = x && x.card ? x.card : x; if(c && c.name && c.img){ var n = TL.plain(c.name); by[n + "|" + (c.pitch | 0)] = c; by[n] = by[n] || c; } }); }); }); } catch(e){}
  try { db = F && F.catalog && F.catalog.db ? F.catalog.db() : null; } catch(e){}
  return function(name, pitch){
    var c = by[name + "|" + pitch] || by[name] || null;
    if(!c && db && C) try { var r = C.resolveEntry(db, {name: name, p: pitch, code: null, q: 1}); c = r && r.resolved ? r : null; } catch(e){}
    return Object.assign({name: name, pitch: pitch, img: c && c.img || null}, c && c.hz ? {hz: true} : null);   /* a split card lies on its side here too (J527) */
  };
}

/* ---- the page ---- */
var P = root.htmPreact || {}, html = P.html;
function Page(p){
  var st = P.useState(p.look.res ? p.look : null), look = st[0], set = st[1], K = root.DawnUIFlow, AG = root.DawnUIAgain;
  /* the page is drawn first, then the game is opened (tens of milliseconds on a phone) */
  P.useEffect(function(){
    if(look) return;
    var t = setTimeout(function(){ var x = open_(p.look.shelf, root); set(Object.assign({}, p.look, x || {gone: true})); }, 30);
    return function(){ clearTimeout(t); };
  }, []);
  var doors = AG.doors(p.onExit, p.pace), wrap = function(x){ return html`<div class="scr" data-b="shelf"><${K.Sprite}/><div class="frame">${x}</div></div>`; };
  if(!look) return wrap(html`<p class="lk-p" role="status" style="padding:24px 16px">Opening the game…</p><div class="foot"><${K.Thumb} onBack=${p.onClose}/></div>`);
  if(look.gone) return wrap(html`<div class="failbox"><b>This game could not be opened.</b><p data-b="shelf-gone">What was kept of it on this phone cannot be read. Its line in your list of games stays.</p><button class="btn" data-tap data-b="shelf-back" aria-label="Back" onClick=${p.onClose}>Back</button></div>`);
  var home = function(){ return Object.assign({}, look, {tries: look.tries || {}}); };
  return wrap(html`<${root.DawnUILook.Sheet} rec=${look.rec} foe=${look.foe} steady=${look.steady} res=${look.res} at=${look.at} turn=${look.turn} tab=${look.tab} tries=${look.tries} old=${look.old} closeLabel="Back" onClose=${p.onClose}
    onTry=${look.old ? null : function(d){ doors.again(home(), d); }} onWatch=${look.old ? null : function(t, c, span){ doors.watch(home(), t, span); }}/>`);
}

return {KEY: KEY, MOST: MOST, packRec: packRec, openRec: openRec, packCount: packCount, openCount: openCount, nextOf: nextOf, ids: ids, has: has, clear: clear, keep: keep, open: open_, sameEnd: sameEnd, Page: Page};
});
