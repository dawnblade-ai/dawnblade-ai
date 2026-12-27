/* ============================================================
   ui/openhand.js — DawnUIOpenHand: BOTH HANDS LIE OPEN (B6c, the sheet's `open`; docs/MULTIPLAYER.md "B6c as built"). On demand, with the two-phone modules
   (ui/lazy.js, group "net"); its styles stand in ui/house.css.

     make({db, seat, state(), post(m), up?()}) -> hands
       tell(again)        this phone says its own hand, when it changed (again: on every new line)
       hear(m)            the other phone's word. A stranger's text: read strictly, or not at all
       now()              {hand: [card], ars: [card]} as the other phone last said it, or null: what is not known is drawn as a back
       on(fn) · stop()
     Row {o, onOpen}      their cards where the backs stood; one tap opens them as a sheet

   NO PHONE LEARNS ANYTHING IT COULD PLAY BY. The two copies of the game stay as they are, masked: the word is only shown, no rule and no clock reads it, and neither
   phone's deck seed travels before the game is over (sent early, it would open the whole deck, and the order of it). So a changed page could show a false hand; it can
   play no card it does not hold. The other phone's word is believed only where it fits the table: as many cards as their hand holds, a card in the arsenal where one lies there.
   A move comes a moment before the word about it: for that moment (`LATE`) the last hand stays, so nothing flickers.
   A WORD MAY BE LOST (the other page was just being loaded again): the phone whose cards do not fit the table asks, `{ask: 1}`, and asks again, `TRIES` times at most; not once
   the game is over, and not while the line is down (J337): both phones say their hands by themselves when it is back.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/cards.js"));
  else root.DawnUIOpenHand = factory(root, root.DawnCards);
})(typeof self !== "undefined" ? self : this, function(root, C){

var MOST = 40, LATE = 1500, AGAIN = 3000, TRIES = 20;
var cardNames = function(cs){ return (cs || []).filter(Boolean).slice(0, MOST).map(function(c){ return [c.name, c.pitch || 0]; }); };
var arsOf = function(s){ var a = s && s.arsenal; return !a ? [] : Array.isArray(a) ? a : [a]; };
/* [[name, pitch]] -> cards, or null: a name this phone's own card data does not know is no card */
function readHand(x, db, w){
  if(!Array.isArray(x) || x.length > MOST) return null;
  var out = [];
  for(var i = 0; i < x.length; i++){
    var e = x[i]; if(!Array.isArray(e) || e.length !== 2 || typeof e[0] !== "string" || !e[0] || e[0].length > 80 || [0, 1, 2, 3].indexOf(e[1]) < 0) return null;
    var c = C.resolveEntry(db, {name: e[0], p: e[1], code: null, q: 1}); if(!c || !c.dbName || (c.pitch || 0) !== e[1]) return null;
    out.push(Object.assign({}, c, {uid: "open-" + w + i}));
  }
  return out;
}
function handsOf(o){
  var foe = 1 - o.seat, said = null, last = null, late = null, subs = [], asked = 0, tries = 0, dead = false;
  var bump = function(){ subs.slice().forEach(function(f){ f(); }); };
  var fits = function(){ var g = o.state(), s = g && g.sides && g.sides[foe]; return !!s && !!last && s.hand.length === last.hand.length && arsOf(s).length === last.ars.length; };
  var over = function(){ var g = o.state(); return !!(g && g.over); };
  var fine = function(){ if(late){ clearTimeout(late.t); late = null; } tries = 0; };
  /* nothing that fits came in time: a back is drawn, and the other phone is asked for its word */
  var chase = function(l){ return function(){ if(dead || late !== l) return; if(fits() || over()){ fine(); return bump(); } var first = !l.over; l.over = true; if(o.up && !o.up()) l.t = setTimeout(chase(l), o.again || AGAIN); else if(tries++ < TRIES){ o.post({ask: 1}); l.t = setTimeout(chase(l), o.again || AGAIN); } if(first) bump(); }; };
  var wait = function(){ if(!late && !dead){ var l = late = {over: false, t: 0}; l.t = setTimeout(chase(l), o.late || LATE); } };
  return {
    tell: function(again){ var g = o.state(), s = g && g.sides && g.sides[o.seat]; if(!s) return; var m = {h: cardNames(s.hand), a: cardNames(arsOf(s))}, k = JSON.stringify(m); if(k === said && !again) return; said = k; o.post(m); },
    hear: function(m){ if(m && m.ask === 1){ var t = Date.now(); if(t - asked < 400) return; asked = t; return this.tell(true); } var h = m && readHand(m.h, o.db, "h"), a = m && readHand(m.a, o.db, "a"); if(!h || !a) return; last = {hand: h, ars: a}; if(fits()) fine(); bump(); },
    now: function(){
      if(fits()){ fine(); return last; }
      if(!over()) wait(); return !late || late.over ? null : last;
    },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    stop: function(){ dead = true; if(late){ clearTimeout(late.t); late = null; } subs = []; }
  };
}
/* what the sheet says over the cards */
var handNote = function(o){ return o.hand.length + " in hand" + (o.ars.length ? ", " + o.ars.length + " in the arsenal" : ""); };
function Row(p){
  var html = root.htmPreact.html, F = root.DawnUICard.Face;
  var all = p.o.hand.map(function(c){ return {c: c}; }).concat(p.o.ars.map(function(c){ return {c: c, ars: true}; }));
  return html`<button class="hf ohand" data-b="their-hand" data-open data-tap aria-label=${"Their open hand: " + handNote(p.o)} onClick=${p.onOpen}>${all.map(function(x, i){ return html`<${F} key=${i} card=${x.c} muid=${"open" + i} cls=${"hb" + (x.ars ? " ars" : "")} place="none"/>`; })}</button>`;
}
var TELL = "Both hands lie open. Tap their cards to read them.";
return {TELL: TELL, make: handsOf, read: readHand, note: handNote, Row: Row, LATE: LATE};
});
