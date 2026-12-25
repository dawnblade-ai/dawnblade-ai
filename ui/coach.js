/* ============================================================
   CRESCENDO — ui/coach.js  ·  DawnUICoach: THE COACH BESIDE YOUR HAND (V5, the crowded table, 2026-12-23).

   The Coach's card used to lie over the foe's board for as long as the move was yours, on top of the notices and on top of a question
   sheet's own heading. It now stands where the thumb is, takes only room nothing else is using, and speaks once the story is told.

     placeOf(o)       PURE: where it stands now, or null. {sheet, near, busy, roomy, perms, tip} -> "sheet" | "hand" | "centre" | "line" | null
     wordsOf(c, sub)  PURE: the call as it is said here (`k`: another heading than "Coach's call"; ui/again.js). A pass that lets a card resolve says so first; no fact is added (`sub` is the primary's own line)
     restOf(o)        THE STORY IS TOLD: false from the moment a beat is heard until the director has been quiet for HUSH ms
     Call(props)      the card: {call, at, log}. In "line" it is one line and a tap opens the reason; elsewhere the reason shows, clamped, with "more"
   The ring on the card the call names is the table's (`m.point`). Styles: ui/announce.css (.ccall).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUICoach = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* sheet: a question lies over the table · near: a name plate, a refusal, a target chooser or a note stands just above the hand ·
   busy: a card stands in the centre · roomy: your half has a free row (a tall phone, one row of permanents) · perms: how many you have ·
   tip: the payment's own hint hangs down into your half (a small phone) */
function placeOf(o){
  if(o.sheet) return "sheet";
  if(o.near) return null;
  if(o.roomy) return "hand";
  if(!o.busy) return "centre";
  return o.perms || o.tip ? "line" : "hand";
}

function wordsOf(c, sub){
  if(!c || !c.line) return null;
  var why = c.why || "", m = /^(?:Next: )?(.+ resolves)$/.exec(sub || "");
  /* "Nothing you hold is worth playing" beside your own card on the stack read as a verdict on that card */
  if(c.action && c.action.t === "pass" && m) { var x = m[1]; why = x.charAt(0).toUpperCase() + x.slice(1) + " next." + (why ? " " + why : ""); }
  /* "End your turn" over "End your turn. Nothing worth doing is left." said it twice (v9.20) */
  if(why.toLowerCase().indexOf(c.line.toLowerCase() + ". ") === 0) why = why.slice(c.line.length + 2);
  return c.k ? {line: c.line, why: why, k: c.k} : {line: c.line, why: why};
}

var HUSH = 160;
/* o: {idle() -> promise, depth(), onChange(bool), setTimer?} */
function restOf(o){
  var on = !(o.depth() > 0), waiting = false, gone = false, setT = o.setTimer || function(f, ms){ return setTimeout(f, ms); };
  var set = function(v){ if(on === v || gone) return; on = v; o.onChange(v); };
  var wait = function(){
    if(waiting || gone) return; waiting = true;
    o.idle().then(function(){ setT(function(){ waiting = false; if(gone) return; if(o.depth() > 0) wait(); else set(true); }, HUSH); });
  };
  if(!on) wait();
  return {now: function(){ return on; }, heard: function(){ set(false); wait(); }, dispose: function(){ gone = true; }};
}

var P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
/* R30 (J167, J170, J178): "more" shows only while the reason is really clipped; a new call starts folded: what is open is one call's own key,
   never a flag an effect clears (on a busy phone that effect ran after the tap and shut it again) */
function Call(p){
  var c = p.call, key = c.line + "|" + c.why + "|" + p.at, op = useState(null), open = op[0] === key, cl = useState(false), clip = cl[0], setClip = cl[1], ref = useRef(null);
  useEffect(function(){
    var e = ref.current && ref.current.querySelector('[data-b="coach-why"]'), was = false;
    if(e && !open){ var h = e.clientHeight, s = e.style; s.webkitLineClamp = s.lineClamp = "unset"; s.display = "block"; was = e.scrollHeight > h + 1; s.webkitLineClamp = s.lineClamp = s.display = ""; }
    setClip(was);
  });
  var line = p.at === "line" || p.at === "sheet", can = open || clip || line && !!c.why, flip = function(){ op[1](open ? null : key); };
  var log = p.log && !(line && !open) ? html`<button class="clog" data-tap data-b="log-strip" aria-label="Open the game log" onClick=${function(e){ e.stopPropagation(); p.log(); }}>Log</button>` : null;
  return html`<div class=${"ccall at-" + p.at + (line ? " slim" : "")} ref=${ref} data-b="coach-call" data-at=${p.at} role="status" style=${p.pips ? "--pips:" + p.pips : undefined} data-open=${open ? "1" : null} data-more=${can ? "1" : null} data-tap=${can ? "" : undefined} onClick=${can ? flip : null}>
    ${log}<span class="k" aria-label=${c.k || "Coach's call"}>${c.k || (line && !open ? "Coach" : "Coach's call")}</span><b data-b="coach-line" class=${c.line.length > 30 ? "long" : ""}>${c.line}</b>
    ${c.why ? html`<p data-b="coach-why">${c.why}</p>` : null}${can ? html`<span class="more" data-b="coach-more">${open ? "less" : line ? "why" : "more"}</span>` : null}</div>`;
}

return {placeOf: placeOf, wordsOf: wordsOf, restOf: restOf, Call: Call, HUSH: HUSH};
});
