/* ============================================================
   CRESCENDO — ui/notices.js  ·  DawnUINotices: THE PILE (user, 2026-12-22: "The action needs to be clearly narrated and easy to follow,
   when multiple things happen they need to stack down the screen and pile up, each with their own timer of how long to disappear").

   A NOTICE is one thing that happened, in words. The newest stands at the top, large, always in the same place; the older ones step
   down under it as single lines, each under its own bar that runs down to nothing. Because every notice lives equally long the oldest is
   always the lowest, so one leaving never moves another. A notice outlives the beat that brought it: the card lands, the words stay.
   The pile takes no touch, so it never stands between a thumb and the board.

     noticeOf(d)      PURE: a descriptor of ui/announce-view.js -> {label, line, seat, fx, n, card} or null. It adds no fact of its own.
     roomFor(o)       PURE: how many older lines show over a big card, and the room that leaves the card.
     create(o)        the pile: push(notice) -> {release}, hold(on), clear(), count(), over(rows | null), dispose()
     Sample(props)    one notice on its own clock, for the Fine-tune page
   Styles: ui/announce.css (.an-pile, .an-n). The bar is a CSS animation of the notice's own length; the clock that removes it is here.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUINotices = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

var upper = function(s){ return String(s == null ? "" : s).toUpperCase(); };

/* what the pile says for each descriptor; null = the board already shows it (a pitch of yours, a draw, a turn's own banner) */
function noticeOf(d, name){
  if(!d) return null;
  var who = function(seat){ return name ? name(seat) : ""; };
  if(d.kind === "hit"){
    var own = who(d.side) === "YOU";
    return {label: who(d.side) + (own ? " · TAKE " : " · TAKES ") + d.dmg, line: d.source ? upper(d.source) : "DAMAGE", seat: 1 - d.side, n: "−" + d.dmg, bad: true, card: null};
  }
  if(d.kind === "lifegain") return {label: who(d.side) + (who(d.side) === "YOU" ? " · GAIN " : " · GAINS ") + d.n, line: d.line && d.line.sub ? upper(d.line.sub) : "LIFE", seat: d.side, n: "+" + d.n, card: null};
  if(d.kind === "prevent") return {label: who(d.side), line: "DAMAGE PREVENTED", seat: d.side, card: null};
  if(!d.slab || d.kind === "turn") return null;
  return {label: d.slab.label || "", line: d.slab.line || "", seat: d.slab.seat, fx: !!d.slab.fx, card: d.src || d.card || null};
}

/* THE ENGINE'S SENTENCE, SAID TO THIS READER (v8.99). The feed is shared, so it names both heroes in full ("Gravy Bones looks at the top card
   of Gravy Bones's deck"); a notice speaks to one person: "You look at the top card of your deck". Nothing is added: names become you / a
   first name, a token's own rules text and a rule's number stay in the log, a clause said twice is said once with its count. Pure.
   `me`, `foe`: {full, short}; two of the same hero keep their names (who is who could not be told). */
var NOT_VERBS = {as: 1, its: 1, "this": 1, unless: 1, across: 1, plus: 1, always: 1};
var ODD = {is: "are", has: "have", was: "were", does: "do", goes: "go", isn: "aren", doesn: "don"};
function youForm(v){
  if(ODD[v]) return ODD[v]; if(NOT_VERBS[v] || !/[^s]s$/.test(v)) return v;
  return /ies$/.test(v) ? v.slice(0, -3) + "y" : /(?:sh|ch|x|ss|zz)es$/.test(v) ? v.slice(0, -2) : v.slice(0, -1);
}
var quoted = function(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
function toReader(text, me, foe){
  var t = String(text || "").replace(/\s*\(CR [^)]*\)/g, "").replace(/( created on .+?'s board) — [^·]+/g, "$1");
  var mirror = me && foe && me.short === foe.short;
  var names = function(x){ return [x.full, x.short].filter(function(n, i, a){ return n && a.indexOf(n) === i; }).map(quoted).join("|"); };
  if(foe && foe.full && !mirror) t = t.replace(new RegExp("\\b" + quoted(foe.full), "g"), foe.short);
  if(me && me.full && !mirror){
    t = t.replace(new RegExp("\\b(?:" + names(me) + ")'s\\b", "g"), "your")
      .replace(new RegExp("\\b(?:" + names(me) + ") ([a-z]+)\\b", "g"), function(_, v){ return "you " + youForm(v); })
      .replace(new RegExp("\\b(?:" + names(me) + ")\\b(?! \\/\\/)", "g"), "you");
  }
  var out = [], n = [];
  t.split(" · ").forEach(function(c){
    c = c.trim().replace(/^hero power — /i, "").replace(/^is (?=(?:destroyed|marked|set|put|returned|banished|prevented)\b)/, "").replace(/([^.])\.$/, "$1");
    if(!c) return; c = c.charAt(0).toUpperCase() + c.slice(1);
    var i = out.indexOf(c); if(i >= 0) n[i]++; else { out.push(c); n.push(1); }
  });
  return out.map(function(c, i){ return n[i] > 1 ? c + " ×" + n[i] : c; }).join(" · ");
}
/* who or what an effect line speaks for, beside its seat's name: a hero's own line is its ability, not its name twice */
function headFor(head, hero){
  var h = String(head || ""), own = hero && [hero.full, hero.short].some(function(n){ return n && h.toLowerCase().indexOf(n.toLowerCase()) === 0; });
  if(/(?:'s hero ability| — hero power)$/i.test(h) || own && (h === hero.full || h === hero.short)) return "HERO ABILITY";
  return upper(h.replace(/ — ability$/i, ""));
}

/* THE ROOM UNDER THE PILE. All in layer px. `top` where the pile starts, `floor` the lowest a card may reach, `card` its full height,
   `n` notices, `max` how many the player lets show, `head` the newest one's height, `row` an older line's step.
   Alone, a notice costs the card nothing (the slab's own place). With company the head goes to its short form and the card steps down, giving
   up to SHRINK of its size; when even that is not enough, fewer lines show over the card (they come back when it lands). */
var SHORT = 48, ROW = 26, GAP = 6, SHRINK = .84;
function roomFor(o){
  var rows = Math.min(o.n, o.max) - 1, solo = {rows: 0, head: o.head, y: Math.min(o.top + o.head + GAP, o.floor - o.card), k: 1};
  for(; rows > 0; rows--){
    var y = o.top + SHORT + rows * ROW + GAP, k = Math.min(1, (o.floor - y) / o.card);
    if(k >= SHRINK) return {rows: rows, head: SHORT, y: y, k: k};
  }
  return solo;
}

function create(o){
  var G = typeof globalThis !== "undefined" ? globalThis : root;
  var el = o.el, doc = o.document, viewer = o.viewer;
  var setT = o.setTimer || function(f, ms){ return G.setTimeout(f, ms); }, clrT = o.clearTimer || function(h){ G.clearTimeout(h); };
  var now = o.now || function(){ return Date.now(); };
  var live = [], held = false, overRows = null, gone = false;

  function node(n, ms){
    var e = doc.createElement("div"); e.className = "an-n an-slab " + (n.seat === viewer ? "you" : "opp") + (n.fx ? " fx" : "") + (n.bad ? " bad" : "");
    var b = doc.createElement("div"); b.className = "an-nb"; e.appendChild(b);
    if(n.card && n.card.img){ var im = doc.createElement("img"); im.className = "an-th"; im.alt = ""; im.decoding = "async"; im.src = n.card.img; b.appendChild(im); }
    var t = doc.createElement("div"); t.className = "an-tx"; b.appendChild(t);
    var s = doc.createElement("small"); s.textContent = n.label; t.appendChild(s);
    var w = doc.createElement("b"); w.textContent = n.line; e.style.setProperty("--len", String(Math.max(1, n.line.length + (n.n ? 4 : 0)))); t.appendChild(w);
    if(n.n){ var f = doc.createElement("em"); f.textContent = n.n; b.appendChild(f); }
    var bar = doc.createElement("i"); bar.className = "an-t"; bar.style.animationDuration = ms + "ms"; b.appendChild(bar);
    return e;
  }
  /* places: the newest first. Only transform and opacity move (ui/announce.css transitions them) */
  function place(){
    var max = o.max(), rows = overRows == null ? max - 1 : overRows, short = live.length > 1 && (overRows == null || overRows > 0);
    live.forEach(function(x, i){
      var e = x.el, show = i <= rows;
      e.className = e.className.replace(/ (head|row|short|away)\b/g, "") + (i ? " row" : " head") + (!i && short ? " short" : "") + (show ? "" : " away");
      if(i) e.removeAttribute("data-b"); else e.setAttribute("data-b", "slab");
      e.style.transform = "translate3d(0," + (i ? SHORT + (i - 1) * ROW + 2 : 0) + "px,0)";
    });
    if(o.onChange) o.onChange(live.length);
  }
  function drop(x, now_){
    var i = live.indexOf(x); if(i < 0) return;
    live.splice(i, 1); clrT(x.t);
    var rm = function(){ if(x.el.parentNode) x.el.parentNode.removeChild(x.el); };
    if(now_) rm(); else { x.el.className += " out"; x.el.removeAttribute("data-b"); setT(rm, 180); }
    place();
  }
  function due(x){ x.t = 0; x.left = 0; if(x.pinned) return; drop(x); }
  function run(x){ if(!x.t && x.left > 0){ x.since = now(); x.t = setT(function(){ due(x); }, x.left); } }
  function halt(x){ if(x.t){ clrT(x.t); x.t = 0; x.left = Math.max(1, x.left - (now() - x.since)); } }
  return {
    /* `pinned`: a notice never leaves before the beat that brought it (a long card hold, a short notice time); `release` lets it go */
    push: function(n, pinned){
      if(gone || !el || !n) return {release: function(){}};
      var ms = Math.max(400, o.ms() | 0), x = {el: node(n, ms), left: ms, t: 0, since: 0, pinned: !!pinned};
      live.unshift(x); el.appendChild(x.el);
      while(live.length > o.max()) drop(live[live.length - 1]);
      place(); if(!held) run(x);
      return {release: function(){ x.pinned = false; if(!x.t && x.left <= 0) drop(x); }};
    },
    /* a finger resting on the table keeps every notice (and its bar) where it is */
    hold: function(on){ if(held === !!on) return; held = !!on; el.classList.toggle("held", held); live.forEach(held ? halt : run); },
    over: function(rows){ if(overRows === rows) return; overRows = rows; place(); },
    clear: function(){ live.slice().forEach(function(x){ drop(x, true); }); },
    count: function(){ return live.length; },
    dispose: function(){ gone = true; live.slice().forEach(function(x){ clrT(x.t); if(x.el.parentNode) x.el.parentNode.removeChild(x.el); }); live = []; }
  };
}

/* the Fine-tune page's own notice: it runs down in the time chosen, then says so */
var P = root.htmPreact || {};
var html = P.html;
function Sample(p){
  return html`<div class="an-n an-slab an-sample you head short" data-b="tune-sample" aria-hidden="true"><div class="an-nb"><div class="an-tx"><small>You · example</small><b>${"A notice stays " + p.ms / 1000 + " s"}</b></div>
    <i class="an-t" style=${"animation-duration:" + p.ms + "ms"}></i></div></div>`;
}

return {noticeOf: noticeOf, toReader: toReader, headFor: headFor, roomFor: roomFor, create: create, Sample: Sample, SHORT: SHORT, ROW: ROW, GAP: GAP, SHRINK: SHRINK};
});
