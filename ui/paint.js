/* ============================================================
   ui/paint.js — DawnUIPaint: THE PLAYER'S COLORS (user, 2026-12-28: "a few color choices here and there"). Three of them:
     you   your color at the table (jade as it came)
     opp   the other player's, on this phone (orchid as it came; RULING, user, 2027-01-02: each player picks both). Never one the eye takes for yours (`near`): such a
           one cannot be picked, and where yours comes too close to theirs, theirs is orchid again, or jade. Pick exactly theirs and the two are traded
     sky   the table and every page behind it (slate as it came); the sun on the title turns to the next one when it is touched
   A color is an attribute on <html>, and ui/tokens.css says what it looks like: nothing here holds a hex, and a swatch wears the same attribute.
   Kept on this phone alone: nothing goes to another player. `dawn` is found, not given: it opens with a first win as Dorinthea, who carries the Dawnblade.
   Loaded before the title, so the first frame is already in the player's colors.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIPaint = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){
"use strict";
var SETS = {
  you: {key: "dawnui.you", ids: ["jade", "tide", "lime", "ember", "bone", "pink", "lavender", "dawn"], name: "Your color"},
  opp: {key: "dawnui.opp", ids: ["orchid", "jade", "tide", "lime", "ember", "bone", "pink", "lavender"], name: "Their color"},
  sky: {key: "dawnui.sky", ids: ["slate", "night", "wine", "moss", "ash", "rose", "iris"], name: "Table"}
};
/* MEASURED, never judged by eye (test/ui-story.test.js reads ui/tokens.css): no farther apart than lavender and orchid, the first pair that was too close */
var ALIKE = ["bone dawn", "lime dawn", "pink lavender", "bone lavender", "ember dawn", "tide lavender", "jade lime", "jade tide", "lavender orchid"];
function near(a, b){ return a === b || ALIKE.indexOf(a + " " + b) >= 0 || ALIKE.indexOf(b + " " + a) >= 0; }
var FOUND = {dawn: "dorinthea"}, HINT = "She who carries the Dawnblade knows.";
function env(e){ return e || root; }
function opened(id, e){
  if(!FOUND[id]) return true;
  try { var C = env(e).DawnCircuit, V = env(e).DawnUICircuitView, s = V && V.store ? V.store() : C.load(); return C.mastery(s, FOUND[id]).wins > 0; } catch(x){ return false; }
}
function kept(set, e){
  var d = SETS[set], v = null; try { v = env(e).localStorage.getItem(d.key); } catch(x){}
  return d.ids.indexOf(v) >= 0 && opened(v, e) ? v : d.ids[0];
}
function get(set, e){ var v = kept(set, e), me = set === "opp" ? kept("you", e) : null; return me == null ? v : [v, "orchid", "jade"].filter(function(c){ return !near(me, c); })[0]; }
function apply(e){
  var h = env(e).document && env(e).document.documentElement; if(!h) return;
  Object.keys(SETS).forEach(function(k){ h.setAttribute("data-" + k, get(k, e)); });
  /* the phone's own bar over the page */
  try { var m = env(e).document.querySelector('meta[name="theme-color"]'), c = env(e).getComputedStyle(h).getPropertyValue("--mat-1").trim(); if(m && c) m.setAttribute("content", c); } catch(x){}
}
function set(name, id, e){
  if(SETS[name].ids.indexOf(id) < 0 || !opened(id, e) || name === "opp" && near(get("you", e), id)) return false;
  var was = get("you", e), trade = name === "you" && id !== was && id === kept("opp", e) && SETS.opp.ids.indexOf(was) >= 0;
  try { env(e).localStorage.setItem(SETS[name].key, id); if(trade) env(e).localStorage.setItem(SETS.opp.key, was); } catch(x){}
  apply(e); return true;
}
function turn(name, e){ var ids = SETS[name].ids; for(var i = ids.indexOf(get(name, e)) + 1, n = 0; n < ids.length; i++, n++) if(set(name, ids[i % ids.length], e)) return ids[i % ids.length]; return null; }

/* COLOR SAYS WHO, THE SIDE SAYS WHEN (RULING, user, 2027-01-02): left is who goes first. Two sides that trade places do it in sight, one over the other:
   the draft's board and the hero select call this on what stands left and right NOW */
function cross(a, b){
  try {
    if(!a || !b || !a.animate || root.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    var x = b.getBoundingClientRect().left - a.getBoundingClientRect().left, go = function(e, dx, dy){ e.animate([{transform: "translateX(" + dx + "px)"}, {transform: "translate(" + dx / 2 + "px," + dy + "px) scale(.92)", offset: .5}, {transform: "none"}], {duration: 520, easing: "cubic-bezier(.4,0,.2,1)"}); };
    go(a, x, -22); go(b, -x, 22);
  } catch(e){}
}

/* the rows in Settings: swatches and no words. One not found yet is a question mark, and answers a touch with a hint; one too close to yours lies dark */
var P = root.htmPreact || {}, html = P.html;
function Rows(){
  var b = P.useState(0), h = P.useState(false), draw = function(){ b[1](b[0] + 1); };
  return Object.keys(SETS).map(function(k){ var on = get(k);
    return html`<div class="mrow sp paint" data-b=${"paint-" + k}><span class="t">${SETS[k].name}</span><div class="sws" role="radiogroup" aria-label=${SETS[k].name}>${SETS[k].ids.map(function(id){
      var ok = opened(id), close = k === "opp" && near(get("you"), id), at = {}; at["data-" + k] = id;
      return html`<button class=${"swt" + (on === id ? " on" : "") + (ok ? "" : " shut") + (close ? " close" : "")} ...${at} disabled=${close} role="radio" aria-checked=${on === id ? "true" : "false"} aria-label=${!ok ? "Not found yet" : close ? id + ", too close to yours" : id} data-tap data-b=${k + "-" + id}
        onClick=${function(){ h[1](!ok); if(ok) set(k, id); draw(); }}><i>${ok ? "" : "?"}</i></button>`; })}</div>${k === "you" && h[0] ? html`<small class="hint" role="status" data-b="paint-hint">${HINT}</small>` : null}</div>`; });
}
if(root.document) apply();
return {SETS: SETS, ALIKE: ALIKE, near: near, get: get, set: set, turn: turn, opened: opened, apply: apply, cross: cross, Rows: Rows};
});
