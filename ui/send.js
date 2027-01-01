/* ============================================================
   ui/send.js — DawnUISend: A GAME AS A LINK (A6, v9.41; docs/AFTER-THE-GAME.md sections 5 to 7b). A finished game against the computer is its deal and its
   moves, about 1 KB packed: small enough to be the link itself. It stands after the #, so no server is ever sent it, and whoever opens it watches the real
   game on the real table, or plays it themself.

   WHAT IS IN IT is written out by name in `pack`, never copied whole: the two heroes, the seed, who began, the sender's board, the moves, how it ended.
   No name, no seconds, no note, and nothing of a game between two phones (its `deckSeed`, `#k=` and signing key can not get in: test/ui-send.test.js).
   WHAT COMES OUT is a stranger's text: it is measured before it is read, checked before it is dealt, and played by the rules or not at all. Nothing the link
   says is ever shown as words, and every number on the page is counted from the moves played here.
     pack(rec, end, more, env) -> Promise of the code      `end`: {over, turn, life} · more: {steady}. Kind, base64url, four characters of check
     link(code, spot, env)     the address. `spot` {turn, from, to}: opens at that moment, `to` null: stands there. It rides behind the code, so one code serves all
     read(text, env)           -> {rec, res, steady, me, foe, spot, moment} | {why: "damaged"} | {why: "version" | "newer", me, foe, end}
     inflate(bytes, most)      deflate undone, RFC 1951: a phone too old for DecompressionStream opens the link too, and a bomb stops at `most`
     words(o)                  the line that goes with the link
     useSend({...})            Look back's and the replay's way to send: {go(spot, nth highlight), said}
     Page(props)               what the link opens: who played, how it ended, Watch, Play it yourself, the numbers, Dawnblade. A guest keeps nothing.
   Loaded with Look back (ui/lazy.js, group "review"); only the reading of the # stands before the title (ui/friend.js `gameOf`).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUISend = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";

var V = 1, LONG = 24000, WIDE = 400000, MOVES = 8000;   /* a code's characters, its bytes opened, a game's moves: ten times the longest game measured */

/* ---- bytes and letters ---- */
function letters(bytes){
  var s = ""; for(var i = 0; i < bytes.length; i += 4096) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 4096));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function bytesOf(s){
  var t = atob(s.replace(/-/g, "+").replace(/_/g, "/")), out = new Uint8Array(t.length); for(var i = 0; i < t.length; i++) out[i] = t.charCodeAt(i);
  return out;
}
/* a link cut short by a messenger is found before anything is made of it. Four letters or digits at the very end: a messenger that drops a last - or _ drops nothing */
function tailOf(s){ var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ("000" + h.toString(36)).slice(-4); }

/* RFC 1951. `most`: more than this and it is refused */
var LB = [3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258], LX = [0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
var DB = [1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577], DX = [0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
var ORDER = [16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
function tree(lens){
  var n = new Uint16Array(16), at = new Uint16Array(16), sym = new Uint16Array(lens.length), i;
  for(i = 0; i < lens.length; i++) n[lens[i]]++;
  n[0] = 0; for(i = 1; i < 16; i++) at[i] = at[i - 1] + n[i - 1];
  for(i = 0; i < lens.length; i++) if(lens[i]) sym[at[lens[i]]++] = i;
  return {n: n, sym: sym};
}
function inflate(src, most){
  var pos = 0, hold = 0, have = 0, out = new Uint8Array(4096), len = 0, last, i;
  var bad = function(){ throw new Error("the packed game is damaged"); };
  var bits = function(k){ while(have < k){ if(pos >= src.length) bad(); hold |= src[pos++] << have; have += 8; } var v = hold & (1 << k) - 1; hold >>>= k; have -= k; return v; };
  var next = function(t){ for(var l = 1, code = 0, first = 0, at = 0; l < 16; l++){ code |= bits(1); var c = t.n[l]; if(code - first < c) return t.sym[at + code - first]; at += c; first = first + c << 1; code <<= 1; } return bad(); };
  var put = function(b){ if(len >= most) bad(); if(len === out.length){ var w = new Uint8Array(len * 2); w.set(out); out = w; } out[len++] = b; };
  do {
    last = bits(1); var kind = bits(2), L, D;
    if(kind === 0){
      hold = have = 0; if(pos + 4 > src.length) bad(); var n = src[pos] | src[pos + 1] << 8; if((n ^ 65535) !== (src[pos + 2] | src[pos + 3] << 8)) bad(); pos += 4;
      while(n--){ if(pos >= src.length) bad(); put(src[pos++]); } continue;
    }
    if(kind === 3) bad();
    var ls = [];
    if(kind === 1){ for(i = 0; i < 288; i++) ls.push(i < 144 ? 8 : i < 256 ? 9 : i < 280 ? 7 : 8); L = tree(ls); ls = []; for(i = 0; i < 30; i++) ls.push(5); D = tree(ls); }
    else {
      var nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, cl = []; for(i = 0; i < 19; i++) cl.push(0); for(i = 0; i < nc; i++) cl[ORDER[i]] = bits(3);
      var C = tree(cl);
      while(ls.length < nl + nd){ var s = next(C), was = ls[ls.length - 1], r = s < 16 ? 1 : s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7), v = s < 16 ? s : s === 16 ? was : 0; if(v == null) bad(); while(r--) ls.push(v); }
      if(ls.length > nl + nd) bad(); L = tree(ls.slice(0, nl)); D = tree(ls.slice(nl));
    }
    for(;;){
      var y = next(L); if(y < 256){ put(y); continue; } if(y === 256) break; y -= 257; if(y > 28) bad();
      var m = LB[y] + bits(LX[y]), z = next(D); if(z > 29) bad(); var back = DB[z] + bits(DX[z]); if(back > len) bad();
      while(m--) put(out[len - back]);
    }
  } while(!last);
  return out.subarray(0, len);
}
function deflate(bytes, env){
  try {
    var c = new env.CompressionStream("deflate-raw"), w = c.writable.getWriter(); w.write(bytes).catch(function(){}); w.close().catch(function(){});
    return new env.Response(c.readable).arrayBuffer().then(function(b){ return new Uint8Array(b); }, function(){ return null; });
  } catch(e){ return Promise.resolve(null); }   /* an older phone: the link is longer, not missing */
}

/* ---- a game, packed ---- */
function packGame(rec, end, more, env){
  env = env || root; var SH = env.DawnUIShelf || root.DawnUIShelf, w = end.over && end.over.winner;
  var p = SH.packRec({actions: rec.actions.map(function(x){ return {s: x.s, a: x.a}; })});
  var o = {v: V, a: String(env.APP_VER || ""), h: rec.hero, f: rec.foe, s: String(rec.seed), g: rec.first === 1 ? 1 : 0, q: rec.askPitch === true ? 1 : 0, w: rec.wear === 2 ? 2 : 0, b: rec.board ? {gearIdx: rec.board.gearIdx, cuts: rec.board.cuts, ...(Number.isInteger(rec.board.start) ? {start: rec.board.start} : {})} : 0,
    y: more && more.steady ? 1 : 0, e: [w == null ? -1 : w, end.turn, end.life[0], end.life[1]], k: p.shapes, m: p.actions};
  var bytes = new TextEncoder().encode(JSON.stringify(o)), done = function(kind, b){ var s = kind + letters(b); return s + tailOf(s); };
  return deflate(bytes, env).then(function(z){ return z && z.length < bytes.length ? done("1", z) : done("0", bytes); });
}
function link(code, spot, env){
  env = env || root; var F = env.DawnUIFlow || root.DawnUIFlow, at = spot ? [spot.turn, spot.from].concat(spot.to == null ? [] : [spot.to]) : [];
  return F.pageOf(env) + "#g=" + code + at.map(function(n){ return "." + n; }).join("");
}

/* ---- and opened: a stranger's text ---- */
function whole(x, lo, hi){ return Number.isInteger(x) && x >= lo && x <= hi; }
function sound(o){
  return !!o && typeof o.h === "string" && typeof o.f === "string" && typeof o.s === "string" && o.s.length < 80 && whole(o.g, 0, 1) && whole(o.q, 0, 1) && whole(o.y, 0, 1)
    && (o.b === 0 || !!o.b && typeof o.b === "object" && Array.isArray(o.b.gearIdx) && o.b.gearIdx.length < 40)
    && Array.isArray(o.e) && o.e.length === 4 && whole(o.e[0], -1, 1) && o.e.every(function(n){ return whole(n, -999, 9999); })
    && Array.isArray(o.k) && o.k.every(function(s){ return Array.isArray(s) && s.length === 3 && (s[0] === null || typeof s[0] === "string") && Array.isArray(s[1]) && Array.isArray(s[2]) && !s[2].length && s[1].every(function(k){ return typeof k === "string" && /^[a-z]\w*$/i.test(k); }); })
    && Array.isArray(o.m) && o.m.length > 0 && o.m.length <= MOVES && o.m.every(function(r){ return Array.isArray(r) && whole(r[0], 0, 2 * o.k.length - 1) && r.length === 1 + o.k[r[0] >> 1][1].length; });
}
function older(a, b){ var x = String(a).split("."), y = String(b).split("."); return (x[0] - y[0] || x[1] - y[1]) < 0; }
function read(text, env){
  env = env || root;
  var TL = env.DawnUITally || root.DawnUITally, SH = env.DawnUIShelf || root.DawnUIShelf, M = env.DawnUIMoments || root.DawnUIMoments, o = null, damaged = {why: "damaged"};
  var m = /^([01][0-9A-Za-z_-]{8,})((?:\.\d{1,5}){2,3})?$/.exec(String(text || "").slice(0, LONG).replace(/(?:%[0-9A-Fa-f]{2}|[^0-9A-Za-z])+$/, "")), code = m && m[1], body = code && code.slice(0, -4);
  if(!m || tailOf(body) !== code.slice(-4)) return damaged;
  try { var raw = bytesOf(body.slice(1)); o = JSON.parse(new TextDecoder().decode(body.charAt(0) === "1" ? inflate(raw, WIDE) : raw)); } catch(e){ return damaged; }
  var has = function(k){ return (env.HEROES || []).filter(function(h){ return h.k === k; })[0]; }, stale = !!o && older(env.APP_VER, o.a), v = o && has(o.h), w = o && has(o.f);
  if(stale && (o.v !== V || !v || !w)) return {why: "newer"};
  if(!o || o.v !== V || !sound(o) || !v || !w) return damaged;
  var names = namesOf(v.n, w.n), end = {over: o.e[0] < 0 ? {winner: null} : {winner: o.e[0]}, turn: o.e[1], life: [o.e[2], o.e[3]]}, no = {why: stale ? "newer" : "version", me: names[0], foe: names[1], heroes: [o.h, o.f], end: end}, rec, res;
  try {
    rec = {hero: o.h, foe: o.f, seed: o.s, first: o.g, askPitch: o.q === 1, board: o.b || null, wear: o.w === 2 ? 2 : undefined, actions: SH.openRec({actions: o.m, shapes: o.k}).actions};
    res = TL.count(rec, env);
  } catch(e){ return no; }   /* a move the rules do not allow here */
  if(!SH.sameEnd(res, end)) return no;
  var spot = m[2] ? m[2].slice(1).split(".").map(Number) : null, t = spot && res.turns.filter(function(x){ return x.turn === spot[0]; })[0];
  spot = t && spot[1] < rec.actions.length && (spot[2] == null || spot[2] >= spot[1] && spot[2] < rec.actions.length) ? {turn: spot[0], from: spot[1], to: spot[2] == null ? null : spot[2]} : null;
  var moment = spot && spot.to != null ? M.momentsOf(res, names[1], names[0]).filter(function(x){ return x.at.from === spot.from && x.at.to === spot.to; })[0] || null : null;
  return {rec: rec, res: res, steady: o.y === 1, me: names[0], foe: names[1], heroes: [o.h, o.f], spot: spot, moment: moment};
}
/* a hero against its own mirror is two of one name */
function namesOf(a, b){ var s = function(n){ return String(n || "").split(/[ ,]/)[0]; }; a = s(a); b = s(b); return [a, a === b ? "The other " + b : b]; }

/* THE GUEST'S OWN CHOICE nearest to what the link shows: before an attack of the hero they sit as, inside an attack at them (the block); else the first of all */
function seatOf(rec, spot, by, env){
  var cs = (env || root).DawnUIAgain.choices(rec, env), last = null, inside = null;
  if(!cs.length) return null; if(!spot) return bare(cs[0]);
  cs.forEach(function(c){ if(c.i <= spot.from) last = c; else if(spot.to != null && c.i <= spot.to && !inside) inside = c; });
  return bare(by === 1 && inside || last || cs[0]);
}
function bare(c){ var d = Object.assign({}, c); delete d.state; return d; }

/* ---- words ---- */
function words(o){
  var who = o.me + " against " + (/^The other /.test(o.foe) ? o.foe.charAt(0).toLowerCase() + o.foe.slice(1) : o.foe), n = o.turns + (o.turns === 1 ? " turn" : " turns");
  return o.title ? o.title + ", on turn " + o.turn + ". " + who + " in Dawnblade. Watch it, or play it yourself." : who + " in Dawnblade, " + n + ". Watch it, or play it yourself.";
}
var SAID = {shared: "Sent.", copied: "Link copied. Paste it to a friend."}, INSIDE = " It holds the whole game, both decks and every move, and nothing about you.";

/* ---- sending ---- */
var P = root.htmPreact || {}, html = P.html;
/* p: {rec, end (the count, or what `markOf` says), steady}. The code is made ready before the tap, because a phone opens its share sheet only straight from one */
function useSend(p){
  var code = P.useRef(null), sd = P.useState(null), said = sd[0], setSaid = sd[1], live = P.useRef(true), F = root.DawnUIFlow, end = p.end;
  P.useEffect(function(){ return function(){ live.current = false; }; }, []);
  P.useEffect(function(){ if(end && p.rec) packGame(p.rec, end, {steady: p.steady}, root).then(function(c){ code.current = c; }, function(){}); }, [!!end]);
  if(!end || !p.rec) return {go: null, said: null};
  var go = function(spot, nth){
    var n = namesOf((F.catalog.byKey(p.rec.hero) || {}).n, (F.catalog.byKey(p.rec.foe) || {}).n), mo = nth == null ? null : root.DawnUIMoments.momentsOf(end, n[1], n[0])[nth];   /* told by name: "You stayed alive" means nobody to the one who reads it */
    var give = function(c){ var u = link(c, spot, root); return F.share(root, u, words({me: n[0], foe: n[1], turns: end.turn, turn: spot && spot.turn, title: mo && mo.title})).then(function(r){ if(live.current) setSaid(r === "closed" ? null : {r: r, url: u}); }); };
    return code.current ? give(code.current) : packGame(p.rec, end, {steady: p.steady}, root).then(give);
  };
  return {go: go, said: said ? html`<${Said} x=${said} onClose=${function(){ setSaid(null); }}/>` : null};
}
/* what came of it. A browser with neither a share sheet nor a clipboard gets the address itself, whole, in a box that selects it */
function Said(p){
  var bare = p.x.r === "shown";
  return html`<div class="lk-sent" data-b="send-said" role="status"><div><b>${bare ? "Copy this link." : SAID[p.x.r]}</b>${INSIDE}${bare ? html`<input readonly aria-label="The link" data-b="send-url" value=${p.x.url} onFocus=${function(e){ e.target.select(); }} onClick=${function(e){ e.target.select(); }}/>` : null}</div>
    <button data-tap data-b="send-ok" aria-label="Close this note" onClick=${p.onClose}><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-x"/></svg></button></div>`;
}
/* the button: the page's own share mark, drawn here because the replay stands on the table, where the flow screens' marks are not */
function Button(p){ return html`<button class=${p.cls || "lk-send"} data-tap data-b=${p.b || "look-send"} aria-label=${p.label} onClick=${p.onClick}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 7.5L12 4l4 3.5M6 11v8h12v-8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`; }

/* ---------------- WHAT THE LINK OPENS ----------------
   `look` = {code} at first; then what `read` said, and `sheet` while Look back is open over it. ui/app.js holds it, and the replay or a second try hands it back whole. */
function Page(p){
  var look = p.look, K = root.DawnUIFlow, AG = root.DawnUIAgain, ready = !!(look.rec || look.why), doors = AG.doors(p.onExit, p.pace);
  /* the page is drawn first, then the game is played through (tens of milliseconds on a phone) */
  P.useEffect(function(){
    if(ready) return;
    var t = setTimeout(function(){ var x; try { x = read(look.code, root); } catch(e){ x = {why: "damaged"}; } p.onLook(Object.assign({guest: true, tries: {}}, x)); }, 30);
    return function(){ clearTimeout(t); };
  }, []);
  var home = function(sheet){ return Object.assign({}, look, {sheet: sheet}); }, wrap = function(x){ return html`<div class="scr sg" data-b="shared"><${K.Sprite}/><div class="frame">${x}</div></div>`; };
  if(!ready) return wrap(html`<p class="sg-wait" role="status">Opening the game…</p>`);
  if(look.why === "damaged" || !look.me) return wrap(html`<div class="failbox"><b>${look.why === "newer" ? "This game was played on a newer Dawnblade." : "This link is not whole."}</b><p data-b="shared-why">${look.why === "newer" ? "Yours is still being brought up to date. Load the page again in a moment." : "Part of it was lost on the way. Ask for it once more, or have it sent another way."}</p>
    ${look.why === "newer" ? html`<button class="btn" data-tap data-b="shared-again" onClick=${function(){ root.location.reload(); }}>Load it again</button>` : null}<button class=${"btn" + (look.why === "newer" ? " sec" : "")} data-tap data-b="shared-play" onClick=${p.onPlay}>Play Dawnblade</button></div>`);
  if(look.sheet) return wrap(html`<${root.DawnUILook.Sheet} rec=${look.rec} foe=${look.foe} me=${look.me} steady=${look.steady} res=${look.res} at=${look.at} turn=${look.turn} tab=${look.tab} tries=${look.tries} closeLabel="Back" onClose=${function(){ p.onLook(Object.assign(home(false), {at: null, turn: null, tab: null})); }}
    onTry=${function(d){ doors.again(home(true), d); }} onWatch=${function(t, c, span){ doors.watch(home(true), t, span); }}/>`);
  var end = AG.ending(look.res || look.end, look.foe, look.me), S = look.spot, mo = look.moment, C = K.catalog;
  var watch = function(){ if(S) doors.watch(home(false), S.turn, S); else doors.watch(home(false), null); };
  var face = function(i){ var a = C.art(look.heroes[i]); return html`<i class=${i ? "foe" : "me"} style=${a ? "background-image:url('" + a + "')" : ""}></i>`; };
  return wrap(html`<div class="sg-sky" aria-hidden="true">${face(1)}${face(0)}<b></b></div>
    <div class="sg-col"><span class="k">A game of Dawnblade, sent to you</span>
      <h1 data-b="shared-title"><span>${look.me}</span> <small>against</small> <span>${look.foe}</span></h1>
      <p class="sg-end" data-b="shared-end">${end.line}.</p>
      ${look.why ? html`<p class="sg-old" data-b="shared-why">${look.why === "newer" ? "It was played on a newer Dawnblade than the one on this phone. Load the page again in a moment to watch it." : "It was played on another version of Dawnblade. This one plays the same moves out differently, so it can not be watched here."}</p>` : null}
      ${mo ? html`<div class=${"sg-mo " + (mo.by ? "o" : "y")} data-b="shared-moment">${mo.face && mo.face.img ? html`<img alt="" class=${mo.face.hz ? "hzt" : ""} src=${mo.face.img}/>` : null}<div><span class="k">${mo.k[0]} · ${"Turn " + mo.turn}</span><b>${root.DawnUILook.near(mo.title)}</b><p>${root.DawnUILook.near(mo.say)}</p></div></div>`
        : S ? html`<p class="sg-at" data-b="shared-at">It opens at a moment on turn ${S.turn}.</p>` : null}
      ${look.why ? html`<div class="sg-acts">${look.why === "newer" ? html`<button class="btn" data-tap data-b="shared-again" onClick=${function(){ root.location.reload(); }}>Load it again</button>` : null}<button class=${"btn" + (look.why === "newer" ? " sec" : "")} data-tap data-b="shared-play" onClick=${p.onPlay}>Play Dawnblade</button></div>`
      : html`<div class="sg-acts"><button class="btn" data-tap data-b="shared-watch" onClick=${watch}>${mo ? "Watch this moment" : "Watch it"}</button>
        <button class="btn sec" data-tap data-b="shared-try" onClick=${function(){ var d = seatOf(look.rec, S, mo && mo.by, root); if(d) doors.again(home(false), d); }}>Play it yourself<small>${"You are " + look.me + ", with the same cards"}</small></button>
        <button class="btn sec" data-tap data-b="shared-look" onClick=${function(){ p.onLook(Object.assign(home(true), {at: null, turn: null, tab: null})); }}>See the numbers</button></div>`}
      ${look.why ? null : html`<button class="sg-play" data-tap data-b="shared-play" onClick=${p.onPlay}><span>New here? <b>Play Dawnblade</b></span><small>Flesh and Blood against the computer. Free, in your browser.</small></button>`}</div>`);
}

return {V: V, pack: packGame, link: link, read: read, inflate: inflate, tailOf: tailOf, letters: letters, bytesOf: bytesOf, seatOf: seatOf, namesOf: namesOf, words: words, useSend: useSend, Button: Button, Page: Page};
});
