/* ============================================================
   CRESCENDO — ui/lastact.js  ·  DawnUILastAct: THE TABLE AT REST (V2, the visual chapter, 2026-12-22).

   Between plays the middle of the table was empty, and once a notice had gone nothing said what the last play did. The last act stays
   there, small, until the next one or the next turn (J292, v9.40): WHO, WHAT (the notice's own words, ui/notices.js `noticeOf`) and WHAT CAME OF IT ("KAYO −4",
   "BLOCKED"). It adds no fact: every part of it was a notice first, so it knows only what this viewer was told.

     fold(s, d, n, name)  PURE: {act, atk} + a descriptor of ui/announce-view.js + its notice -> the next {act, atk}. `atk` is the last
                          attack: its hit may land after other cards were played on top of it, and the result belongs to the attack.
     Plate(props)         {act, on}: the plate. The table draws it only while no card stands in the stage (ui/table.js).
   Styles: ui/table.css (.last). Not a [data-uid]: a flight looks for the real card, never for this picture of it.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILastAct = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* a source as the feed names it, without what follows the card's name ("Romping Club — ability") */
var base = function(s){ return String(s || "").replace(/ — .*$/, "").trim().toLowerCase(); };
var shown = function(s){ return String(s || "").replace(/ — (?:hero power|ability)$/i, ""); };
var EMPTY = {act: null, atk: null};

function fold(s, d, n, name){
  s = s || EMPTY;
  if(!d) return s;
  if(d.kind === "ko" || d.kind === "turn") return EMPTY;   /* a new turn starts on a clean table (J292): the plate is what was just played, and nothing of this turn has been */
  if(!n) return s;
  var who = function(i){ return name ? name(i) : ""; };
  /* the act a result or a sentence speaks of: the last attack or the last act, by the card's name */
  var find = function(src){ var b = base(src); return !b ? null : s.atk && base(s.atk.src) === b ? s.atk : s.act && base(s.act.src) === b ? s.act : null; };
  var put = function(was, now){ return {act: now, atk: was && was === s.atk ? now : s.atk}; };
  var fresh = function(x){ return Object.assign({seat: n.seat, label: n.label, line: n.line, card: n.card || null, src: "", fx: false, note: "", out: []}, x); };
  var result = function(a, r){
    var out = a.out.slice(), i = r.n == null ? -1 : out.findIndex(function(o){ return o.seat === r.seat && o.n != null && (o.n < 0) === (r.n < 0); });
    if(i >= 0) out[i] = Object.assign({}, out[i], {n: out[i].n + r.n}); else out.push(r);
    return Object.assign({}, a, {out: out});
  };
  var src, a;
  /* "resolves" is what the announcer says of a card that left nothing to name: on the plate it is an empty word (J204) */
  var note = /^resolves\.?$/i.test(n.line || "") ? "" : n.line;
  switch(d.kind){
    case "play":
      /* "go again" was news while the link stood; at rest the action point it left is on the table */
      a = fresh({label: n.label.replace(/ · GO AGAIN$/, ""), line: shown(d.line && d.line.head) || n.line, card: d.card || n.card || null, src: (d.line && d.line.head) || ""});
      return {act: a, atk: d.attack ? a : s.atk};
    case "effect":
      src = (d.line && d.line.head) || ""; a = find(src);
      if(a) return put(a, note ? Object.assign({}, a, {note: note}) : a);
      /* told like a play: who, the card that did it, what it did (its name beside the seat's was cut); a line with no source stays a sentence */
      var at = n.label.indexOf(" · ");
      return put(null, fresh(at < 0 ? {src: src, fx: true} : {src: src, label: n.label.slice(0, at), line: n.label.slice(at + 3), note: note}));
    case "form": return put(null, fresh({}));
    case "hit": case "lifegain": {
      var gain = d.kind === "lifegain", r = {seat: d.side, who: who(d.side), n: gain ? d.n : -d.dmg};
      src = gain ? d.line && d.line.sub : d.source; a = find(src);
      return a ? put(a, result(a, r)) : put(null, result(fresh({seat: gain ? d.side : 1 - d.side, label: gain ? "LIFE" : "DAMAGE", line: src ? shown(src) : gain ? who(d.side) : "An effect", src: src || ""}), r));
    }
    case "tell":
      a = find(d.src && d.src.name) || find(d.line && d.line.sub);
      return a ? put(a, result(a, {word: "Blocked"})) : s;
    case "prevent": return s.act ? put(s.act, result(s.act, {word: "Prevented"})) : s;
    default: return s;   /* a pitch, a block, a card set face down: the board shows it, and the last play stays said */
  }
}

var P = root.htmPreact || {}, html = P.html;
var signed = function(n){ return (n < 0 ? "−" : "+") + Math.abs(n); };
function Plate(p){
  var a = p.act, img = a.card && (a.card.img || a.card.dbImg), tap = p.on ? p.on(a.card) : null;
  return html`<div class=${"lastact " + (a.seat === p.me ? "you" : "opp") + (a.fx ? " fx" : "")} data-b="last" data-tap=${tap ? "" : undefined} role=${tap ? "button" : undefined} aria-label=${"The last play: " + a.label + ", " + a.line} ...${tap || {}}>
    ${!img ? null : a.card.hz ? html`<span class="lp hz"><img src=${img} alt=""/></span>` : html`<img class="lp" src=${img} alt="" decoding="async"/>`}
    <div class="lt"><small data-b="last-who">${a.label}</small><b data-b="last-what" class=${a.line.length > 22 ? "long" : ""} style=${"--len:" + Math.max(1, a.line.length)}>${a.line}</b>
      ${a.out.length ? html`<span class="lr" data-b="last-out">${a.out.map(function(o, i){ return html`<i key=${i} class=${o.n == null ? "w" : o.n < 0 ? "bad" : "good"}>${o.n == null ? o.word : o.who + " " + signed(o.n)}</i>`; })}</span>`
        : a.note ? html`<span class="ln" data-b="last-note">${a.note}</span>` : null}</div>
  </div>`;
}

return {fold: fold, Plate: Plate, EMPTY: EMPTY};
});
