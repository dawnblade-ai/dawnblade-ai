/* ============================================================
   ui/paint.js — DawnUIPaint: THE PLAYER'S COLORS (user, 2026-12-28: "a few color choices here and there"). Two of them:
     you   the color on your side of the table (jade as it came); theirs stays orchid (jade when you pick lavender), so the two seats are told apart whatever you pick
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
  sky: {key: "dawnui.sky", ids: ["slate", "night", "wine", "moss", "ash", "rose", "iris"], name: "Table"}
};
var FOUND = {dawn: "dorinthea"}, HINT = "She who carries the Dawnblade knows.";
function env(e){ return e || root; }
function opened(id, e){
  if(!FOUND[id]) return true;
  try { var C = env(e).DawnCircuit, V = env(e).DawnUICircuitView, s = V && V.store ? V.store() : C.load(); return C.mastery(s, FOUND[id]).wins > 0; } catch(x){ return false; }
}
function get(set, e){
  var d = SETS[set], v = null; try { v = env(e).localStorage.getItem(d.key); } catch(x){}
  return d.ids.indexOf(v) >= 0 && opened(v, e) ? v : d.ids[0];
}
function apply(e){
  var h = env(e).document && env(e).document.documentElement; if(!h) return;
  Object.keys(SETS).forEach(function(k){ h.setAttribute("data-" + k, get(k, e)); });
  /* the phone's own bar over the page */
  try { var m = env(e).document.querySelector('meta[name="theme-color"]'), c = env(e).getComputedStyle(h).getPropertyValue("--mat-1").trim(); if(m && c) m.setAttribute("content", c); } catch(x){}
}
function set(name, id, e){
  if(SETS[name].ids.indexOf(id) < 0 || !opened(id, e)) return false;
  try { env(e).localStorage.setItem(SETS[name].key, id); } catch(x){}
  apply(e); return true;
}
function turn(name, e){ var ids = SETS[name].ids; for(var i = ids.indexOf(get(name, e)) + 1, n = 0; n < ids.length; i++, n++) if(set(name, ids[i % ids.length], e)) return ids[i % ids.length]; return null; }

/* the two rows in Settings: swatches and no words. One not found yet is a question mark, and answers a touch with a hint */
var P = root.htmPreact || {}, html = P.html;
function Rows(){
  var b = P.useState(0), h = P.useState(false), draw = function(){ b[1](b[0] + 1); };
  return Object.keys(SETS).map(function(k){ var on = get(k);
    return html`<div class="mrow sp paint" data-b=${"paint-" + k}><span class="t">${SETS[k].name}</span><div class="sws" role="radiogroup" aria-label=${SETS[k].name}>${SETS[k].ids.map(function(id){
      var ok = opened(id), at = {}; at["data-" + k] = id;
      return html`<button class=${"swt" + (on === id ? " on" : "") + (ok ? "" : " shut")} ...${at} role="radio" aria-checked=${on === id ? "true" : "false"} aria-label=${ok ? id : "Not found yet"} data-tap data-b=${k + "-" + id}
        onClick=${function(){ h[1](!ok); if(ok) set(k, id); draw(); }}><i>${ok ? "" : "?"}</i></button>`; })}</div>${k === "you" && h[0] ? html`<small class="hint" role="status" data-b="paint-hint">${HINT}</small>` : null}</div>`; });
}
if(root.document) apply();
return {SETS: SETS, get: get, set: set, turn: turn, opened: opened, apply: apply, Rows: Rows};
});
