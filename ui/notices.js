/* ============================================================
   CRESCENDO — ui/notices.js  ·  DawnUINotices: THE PILE (user, 2026-12-22: "The action needs to be clearly narrated and easy to follow,
   when multiple things happen they need to stack down the screen and pile up, each with their own timer of how long to disappear").

   A NOTICE is one thing that happened, in words. The newest stands at the top, large, always in the same place; the older ones step
   down under it as single lines, each under its own bar that runs down to nothing. Because every notice lives equally long the oldest is
   always the lowest, so one leaving never moves another. A notice outlives the beat that brought it: the card lands, the words stay.
   The pile takes no touch, so it never stands between a thumb and the board.

     noticeOf(d)      PURE: a descriptor of ui/announce-view.js -> {label, line, seat, fx, n, card} or null. It adds no fact of its own.
     roomFor(o)       PURE: how many older lines show over a big card, and the room that leaves the card.
     restRows(o)      PURE: how many lines the pile keeps up once the story is told, so that it ends above the centre
     create(o)        the pile: push(notice) -> {release}, hold(on), rest(on), clear(), count(), over(rows | null), dispose()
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
/* THE JUDGE'S WORDS, SAID TO A PLAYER (v9.15): the feed keeps the engine's exact sentence; a notice is read in two seconds. Each row is one shape
   the engine writes, the same fact in the words of the table */
var PLAINLY = [
  [/^that bonus REPLACES the printed (\S+) — .*$/, "This bonus counts in place of the $1"],
  [/^the condition holds — ([a-z]+) (\d+) REPLACES the printed value$/, "$2 $1 now, not the printed amount"],
  [/^a restriction on this chain link — the defending hero cannot play those defense reactions$/, "Some defense reactions can't be played here"],
  [/^defen[cs]e restriction — the opponent may not raise equipment against this$/, "Equipment can't defend this"],
  [/^that grant's go again needed this to be fused$/, "No go again: it was not fused"],
  [/^only \d+ of (\d+) floating, and pitching the hand can't raise the rest — it lands on (.+)$/, function(_, k, w){ return "The " + k + " can't be paid — it lands on " + w; }],
  [/ — which for .+? costs? them nothing they were using$/, ""],
  [/ — untaps in their own untap step$/, ""],
  [/^go again on an instant — /, "go again — "],
  [/^(go again — an action point gained), because .*$/, "$1"],
  [/^it happened this way — go again$/, "go again"],
  [/ — \+0 power$/, " — no bonus"],
  [/^(.+? loses? \d+ life) — life loss, not damage, so nothing prevents it$/, "$1 — it can't be prevented"],
  [/ is banished out of (.+?) — not the graveyard, so nothing fetches it back$/, " is banished from $1"],
  [/^(\d+ of that damage is prevented) — the other .*$/, "$1"],
  [/^(intimidate — a card is pulled at random from .+? and banished face-down) \((\d+) left\); it comes back at the end phase$/, "$1 until the end phase ($2 left)"],
  [/\bdefence\b/g, "defense"]
];
function plainly(c){ PLAINLY.forEach(function(r){ var i = c.charAt(0).toLowerCase() + c.slice(1), o = i.replace(r[0], r[1]); if(o !== i) c = o; }); return c; }
var quoted = function(s){ return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
function toReader(text, me, foe){
  var t = String(text || "").replace(/\s*\(CR [^)]*\)/g, "").replace(/( created on .+?'s board) — [^·]+?(?= ·|$)/g, "$1");
  var mirror = me && foe && me.short === foe.short;
  var names = function(x){ return [x.full, x.short].filter(function(n, i, a){ return n && a.indexOf(n) === i; }).map(quoted).join("|") + ")(?!, [A-Z]"; };   /* "Viserai, Usurper" is a card's name, not a word to you */
  if(foe && foe.full && !mirror) t = t.replace(new RegExp("\\b" + quoted(foe.full), "g"), foe.short);
  if(me && me.full && !mirror){
    t = t.replace(new RegExp("\\b(?:" + names(me) + ")'s\\b", "g"), "your")
      .replace(new RegExp("\\b(?:" + names(me) + ") (?!again\\b)([a-z]+)\\b", "g"), function(_, v){ return "you " + youForm(v); })
      .replace(new RegExp("\\b(?:" + names(me) + ")\\b(?! \\/\\/| again)", "g"), "you");
  }
  /* "Enigma looks at the top card of Enigma's deck": the second time it is "their" (never in a mirror, where it could be yours) */
  var f = foe && foe.short && !mirror ? quoted(foe.short) : "", own = f ? new RegExp("^(" + f + " [a-z].*?)\\b" + f + "'s\\b") : null;
  var out = [], n = [];
  t.split(" · ").forEach(function(c){
    c = plainly(c.trim().replace(/^hero power — /i, "").replace(/^is (?=(?:destroyed|discarded|marked|set|put|returned|banished|prevented)\b)/, "").replace(/([^.])\.$/, "$1"));
    if(!c) return; c = c.charAt(0).toUpperCase() + c.slice(1);
    if(own) c = c.replace(own, "$1their");
    var i = out.indexOf(c); if(i >= 0) n[i]++; else { out.push(c); n.push(1); }
  });
  /* "Your arsenal is empty — nothing to turn · Your arsenal is empty": the second says nothing the first did not */
  var more = out.filter(function(c, i){ return !out.some(function(d, j){ return j !== i && d.indexOf(c + " — ") === 0; }) || (n[i] = 0); });
  /* beside another event, "destroyed" is the card's own end: "Agility created on your board · Destroyed" read as the token's */
  return more.map(function(c){ var k = n[out.indexOf(c)]; if(c === "Destroyed" && more.length > 1) c = "This card is destroyed"; return k > 1 ? c + " ×" + k : c; }).join(" · ");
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
/* LONG: the short head of a sentence of three lines (over CHARS letters): the newest one is never cut */
var SHORT = 48, LONG = 64, CHARS = 80, ROW = 26, GAP = 6, SHRINK = .84;
function roomFor(o){
  var rows = Math.min(o.n, o.max) - 1, sh = o.short || SHORT, y0 = o.top + o.head + GAP, k0 = Math.max(SHRINK, Math.min(1, (o.floor - y0) / o.card)), solo = {rows: 0, head: o.head, y: Math.min(y0, o.floor - o.card * k0), k: k0};
  for(; rows > 0; rows--){
    var y = o.top + sh + rows * ROW + GAP, k = Math.min(1, (o.floor - y) / o.card);
    if(k >= SHRINK) return {rows: rows, head: sh, y: y, k: k};
  }
  return solo;
}

/* THE STORY IS TOLD AND THE MOVE IS YOURS (V5, the crowded table): the notices stood over the foe's permanents while you decided. They step back
   to single lines, over the foe's marker row; each keeps its own time. A sentence too long for one line keeps its room: the newest is never
   cut. No line comes down over the centre (`avail`: from the pile's top to the centre's): one that would waits out its time unseen. */
var LINE = 300, WHOLE = 120, REACH = 700;   /* LINE: a row's words in px on the narrowest phone, a label's letter 7.6 and a sentence's 6.6 · WHOLE: the letters a short head's three lines hold for certain */
var wide = function(n){ return !!n.fx && String(n.label).length * 7.6 + String(n.line).length * 6.6 > LINE; };
function restRows(avail, head){ return Math.max(head ? 0 : 1, Math.floor((avail - (head || 0)) / ROW)); }

/* what a finger that has lifted meant: `dx` 0 = it never slid. A slide of a third of an inch, or a quick flick, closes; so does a plain tap */
var REST = 260, SLIP = 7, CLOSE = 44;
function gesture(dx, dy, ms, kept){
  if(!dx) return kept || Math.abs(dy) > 14 ? null : "close";
  return Math.abs(dx) >= CLOSE || (Math.abs(dx) >= 18 && Math.abs(dx) / Math.max(1, ms) > .35) ? "close" : null;
}

function create(o){
  var G = typeof globalThis !== "undefined" ? globalThis : root;
  var el = o.el, doc = o.document, viewer = o.viewer;
  var setT = o.setTimer || function(f, ms){ return G.setTimeout(f, ms); }, clrT = o.clearTimer || function(h){ G.clearTimeout(h); };
  var now = o.now || function(){ return Date.now(); };
  var live = [], held = false, overRows = null, gone = false, resting = false, avail = 1e4, top = null;

  function node(n, ms){
    var e = doc.createElement("div"); e.className = "an-n an-slab " + (n.seat === viewer ? "you" : "opp") + (n.fx ? " fx" : "") + (isLong(n) ? " long" : "") + (n.bad ? " bad" : "");
    var b = doc.createElement("div"); b.className = "an-nb"; e.appendChild(b);
    if(n.card && n.card.img){ var im = doc.createElement("img"); im.className = "an-th" + (n.card.hz ? " hzt" : ""); im.alt = ""; im.decoding = "async"; im.src = n.card.img; b.appendChild(im); }
    var t = doc.createElement("div"); t.className = "an-tx"; b.appendChild(t);
    var s = doc.createElement("small"); s.textContent = n.label; t.appendChild(s);
    var w = doc.createElement("b"); w.textContent = n.line; e.style.setProperty("--len", String(Math.max(1, n.line.length + (n.n ? 4 : 0)))); t.appendChild(w);
    if(n.n){ var f = doc.createElement("em"); f.textContent = n.n; b.appendChild(f); }
    var xx = doc.createElement("span"); xx.className = "an-x"; xx.setAttribute("aria-hidden", "true"); xx.textContent = "\u00d7"; b.appendChild(xx);
    e.setAttribute("title", "Tap or swipe to close");
    var bar = doc.createElement("i"); bar.className = "an-t"; bar.style.animationDuration = ms + "ms"; b.appendChild(bar);
    return e;
  }
  var isLong = function(n){ return !!n.fx && n.line.length > CHARS; }, shortOf = function(){ return live.length && live[0].long ? LONG : SHORT; };
  /* places: the newest first. Only transform and opacity move (ui/announce.css transitions them) */
  function place(){
    var max = o.max(), rows = overRows == null ? max - 1 : overRows, short = live.length > 1 && (overRows == null || overRows > 0) || resting && !!live[0] && String(live[0].words).length <= WHOLE;
    /* one that stepped back stays back: its words are not said large twice */
    if(resting && overRows == null){ if(live[0] && !live[0].wide) live[0].small = true;
      rows = Math.min(rows, live[0] && live[0].small ? restRows(avail) - 1 : restRows(avail, shortOf())); }
    /* a small phone's centre starts 84 px under the pile: a third line stood on the step marker and on "Any blocks?" (v9.15). Told or at rest, no
       line comes down over the centre; one that would waits out its time unseen. (Over a big card roomFor has already counted.) */
    else if(overRows == null && rows > 0) rows = Math.max(0, Math.min(rows, Math.floor((avail - shortOf() - 2) / ROW)));
    var back = !!(live[0] && live[0].small), had = back && top && / head\b/.test(top.className) ? [top.offsetWidth | 0, top.offsetHeight | 0] : null;
    live.forEach(function(x, i){
      var e = x.el, show = i <= rows, line = i > 0 || back;
      e.className = e.className.replace(/ (head|row|short|away|back)\b/g, "") + (line ? " row" : " head") + (!i && back ? " back" : "") + (!line && short ? " short" : "") + (show ? "" : " away");
      if(i) e.removeAttribute("data-b"); else e.setAttribute("data-b", "slab");
      e.style.transform = "translate3d(0," + (back ? i * ROW : i ? shortOf() + (i - 1) * ROW + 2 : 0) + "px,0)";
    });
    top = live[0] ? live[0].el : null; if(had && had[1]) reach(top, had);
    if(o.onChange) o.onChange(live.length);
  }
  /* a finger already on its way to the tall notice still lands on one: for REACH ms the slim line answers where the tall one stood. Without it the
     press fell through to the table, and a swipe meant for the notice turned the page */
  function reach(e, box){ e.style.setProperty("--was-w", box[0] + "px"); e.style.setProperty("--was-h", box[1] + "px"); e.classList.add("reach"); setT(function(){ e.classList.remove("reach"); }, REACH); }
  function hold(on){ if(held === !!on) return; held = !!on; el.classList.toggle("held", held); live.forEach(held ? halt : run); }
  function drop(x, now_){
    var i = live.indexOf(x); if(i < 0) return;
    live.splice(i, 1); clrT(x.t); if(x.lift) x.lift();   /* it may leave from under a resting finger (a fifth notice, an undo): the clocks must not stay stopped */
    var rm = function(){ if(x.el.parentNode) x.el.parentNode.removeChild(x.el); };
    if(now_) rm(); else { x.el.className += " out"; x.el.removeAttribute("data-b"); setT(rm, 180); }
    place();
  }
  /* CLOSED BY HAND (J196, user, 2026-12-22: "give us a little x or make it so we can close notices with swipes"): a tap anywhere on a notice (its × says so)
     or a swipe either way sends that one off; a finger resting on it stops every clock until it lifts. The pager never hears these: the pile is not in it */
  function finger(x){
    var e = x.el, at = null, rest = 0, kept = false; if(!e.addEventListener) return;
    var end = function(){ clrT(rest); rest = 0; if(kept){ kept = false; hold(false); } at = null; e.classList.remove("drag"); };
    x.lift = end;
    e.addEventListener("pointerdown", function(v){ if(at || (v.pointerType === "mouse" && v.button)) return; at = {x: v.clientX, y: v.clientY, id: v.pointerId, t: now(), dx: 0};
      try { e.setPointerCapture(v.pointerId); } catch(_){}
      rest = setT(function(){ if(at && !at.dx){ kept = true; hold(true); } }, REST); });
    e.addEventListener("pointermove", function(v){ if(!at || v.pointerId !== at.id) return; var dx = v.clientX - at.x; if(!at.dx && Math.abs(dx) < SLIP) return;
      at.dx = dx || 1; e.classList.add("drag"); e.style.translate = Math.round(dx) + "px 0"; e.style.opacity = String(Math.max(.25, 1 - Math.abs(dx) / 260)); });
    e.addEventListener("pointerup", function(v){ if(!at || v.pointerId !== at.id) return; var g = gesture(at.dx, v.clientY - at.y, now() - at.t, kept); end();
      if(g === "close"){ if(e.style.translate){ e.style.translate = (parseInt(e.style.translate, 10) < 0 ? "-110%" : "110%") + " 0"; } e.style.opacity = "0"; drop(x); }
      else { e.style.translate = ""; e.style.opacity = ""; } });
    e.addEventListener("pointercancel", function(){ end(); e.style.translate = ""; e.style.opacity = ""; });
  }
  /* its own clock let it go: for the moment it still shows, it still takes the finger that was coming for it (v9.23: that swipe turned the page, in both engines) */
  function due(x){ x.t = 0; x.left = 0; if(x.pinned) return; x.el.classList.add("late"); drop(x); }
  function run(x){ if(!x.t && x.left > 0){ x.since = now(); x.t = setT(function(){ due(x); }, x.left); } }
  function halt(x){ if(x.t){ clrT(x.t); x.t = 0; x.left = Math.max(1, x.left - (now() - x.since)); } }
  return {
    /* `pinned`: a notice never leaves before the beat that brought it (a long card hold, a short notice time); `release` lets it go */
    push: function(n, pinned){
      if(gone || !el || !n) return {release: function(){}};
      var ms = Math.max(400, o.ms() | 0), x = {el: node(n, ms), long: isLong(n), wide: wide(n), words: n.line, small: false, left: ms, t: 0, since: 0, pinned: !!pinned};
      if(!resting && o.avail) avail = o.avail();
      live.unshift(x); el.appendChild(x.el);
      finger(x);
      while(live.length > o.max()) drop(live[live.length - 1]);
      place(); if(!held) run(x);
      return {release: function(){ x.pinned = false; if(!x.t && x.left <= 0) drop(x); }};
    },
    /* a finger resting on the table keeps every notice (and its bar) where it is */
    hold: hold,
    /* on: no beat is playing and this seat is asked (ui/table.js) */
    rest: function(on){ on = !!on; if(resting === on) return; resting = on; if(on) avail = o.avail ? o.avail() : 1e4; place(); },
    over: function(rows){ if(overRows === rows) return; overRows = rows; place(); },
    clear: function(){ live.slice().forEach(function(x){ drop(x, true); }); },
    count: function(){ return live.length; },
    /* the newest notice's own height as it stands: an effect's sentence may run to three lines */
    short: shortOf,
    tall: function(){ return live.length ? live[0].el.offsetHeight || 0 : 0; },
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

return {noticeOf: noticeOf, gesture: gesture, toReader: toReader, headFor: headFor, roomFor: roomFor, restRows: restRows, create: create, Sample: Sample, SHORT: SHORT, LONG: LONG, ROW: ROW, GAP: GAP, SHRINK: SHRINK};
});
