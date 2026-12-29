/* ============================================================
   ui/takeback.js — DawnUITakeBack: TAKE BACK A MOVE, ASKED AND ANSWERED (B6c, the sheet's `back`; engine/back.js holds the rule, docs/MULTIPLAYER.md "B6c as built").
   On demand, with the two-phone modules (ui/lazy.js, group "net").

     make({sess, seat, post(m), rest(), every}) -> t
       can()              {to, at, move} | {why}: what the Menu's row says and does
       ask() · off()      this player asks for their newest move back; or lets it be
       answer(yes)        the other one's question. Yes plays the move back, from this phone
       open()             a question stands: the clock rests and the table waits
       hear(m)            the other phone's word · tell()  said again on a new line · moved(seat, action)  the game went on
       state()            {asks: true} | {asked: {to, at, line}} | {said: "no"|"off"|"done"|"gave"} | null · on(fn) · stop()
     Ask {t, name}      the question over the table, on both phones (how it ended is a note on the table, ui/table.js)
     Row {t, onClose}        the Menu's row

   THE WORD on the wire: {ask: {to, at, n}} · {no: at} · {off: at, n}. A yes is not a word, it is the move itself, in the log. Every word names the move it was said at,
   so one that comes late is about a game that has gone on, and is nothing. A question that stands is SAID AGAIN every `every` ms (J359): said once, it was lost on a page
   that was just loading again, and the asker waited for nobody. `n` names the question, so one that was turned down is turned down again and does not come back.
   TWO QUESTIONS THAT CROSS: seat 0's stands, seat 1's is let be ({off}), so one phone always answers.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("../engine/back.js"));
  else root.DawnUITakeBack = factory(root, root.DawnBack);
})(typeof self !== "undefined" ? self : this, function(root, B){

var EVERY = 2500, AWAKE = 600;      /* the sheet comes by itself: a finger may be on its way to a card (ui/pub.js) */
var seqish = function(n){ return Number.isInteger(n) && n >= 0 && n < 1e6; };
/* the move in words, from what either phone can see: "played Buckwild". A card from the hand is named by the reveal that rode on the move */
var PLACES = ["hand", "gear", "board", "grave", "banish", "pitch"];
function nameIn(g, a, uid){
  var id = String(uid).replace(/^[gb]p(?=\d)/, ""), hit = null, eye = function(c){ var k = c && (c.card || c); if(!hit && c && String(c.uid) === id && k.name) hit = k.name; };
  (a.rv || []).forEach(function(r){ eye(r && r.card); });
  g.sides.forEach(function(d){ eye(d.arsenal); PLACES.forEach(function(z){ (d[z] || []).forEach(eye); }); });
  return hit;
}
var DID = {play: "played ", activate: "used ", defend: "blocked with "};
function wordsOf(L, to){
  var m = L.moves.filter(function(x){ return x.from === to; })[0], a = m && m.action, n;
  if(!a) return null;
  if(a.uid === "hpow") return "used their hero\u2019s ability";
  if(DID[a.t] && (n = nameIn(L.pts[m.from].state, a, a.uid) || nameIn(L.pts[m.seq].state, a, a.uid))) return DID[a.t] + n;
  if(a.t === "arsenal") return a.uid == null ? "put no card in the arsenal" : "put a card in the arsenal";
  return {pass: "passed", endTurn: "ended the turn"}[a.t] || null;
}
function backOf(o){
  var s = o.sess, mine = null, theirs = null, said = null, subs = [], refused = null, dropped = null, timer = null;
  var again = function(){ clearTimeout(timer); if(!mine) return; timer = setTimeout(function(){ t.tell(); again(); }, o.every || EVERY); if(timer.unref) timer.unref(); };
  var go = function(){ again(); if(o.rest) o.rest(); subs.slice().forEach(function(f){ f(); }); };
  var t = {
    can: function(){ var f = s.back(); return !f ? {why: "Not at this table."} : f.why ? f : theirs || mine ? {why: "One question at a time."} : s.pending() || s.status() !== "ready" ? {why: "Wait a moment: the last move is on its way."} : f; },
    ask: function(){ var f = t.can(); if(f.why) return f.why; mine = {to: f.to, at: f.at, n: Math.floor(Math.random() * 1e6)}; said = null; s.wish(mine); o.post({ask: mine}); go(); return null; },
    off: function(){ if(!mine) return; o.post({off: mine.at, n: mine.n}); mine = null; go(); },
    answer: function(yes){
      if(!theirs) return "nobody asks"; var a = theirs;
      if(!yes){ theirs = null; refused = a.at + "|" + a.n; o.post({no: a.at}); go(); return null; }
      var why = s.submit({t: "back", to: a.to, at: a.at}); if(why && /way|session is/.test(why)) return why;
      theirs = null; if(why){ refused = a.at + "|" + a.n; o.post({no: a.at}); } go(); return why;
    },
    open: function(){ return !!(mine || theirs); },
    hear: function(m){
      if(!m || typeof m !== "object") return;
      if(m.ask){ var a = m.ask; if(!seqish(a.to) || !seqish(a.at) || !seqish(a.n) || a.at !== s.seq() || !s.line()) return; if(B.mayBack(s.line(), o.seat, {t: "back", to: a.to, at: a.at})) return o.post({no: a.at});
        if(dropped === a.at + "|" + a.n) return;   /* let be before it arrived (J375) */
        if(theirs) return; if(refused === a.at + "|" + a.n) return o.post({no: a.at});
        /* both asked before either had heard the other (J368): the guest lets theirs be and answers; the host's question stands */
        if(mine){ if(!o.seat) return; o.post({off: mine.at, n: mine.n}); mine = null; }
        theirs = {to: a.to, at: a.at, n: a.n, line: wordsOf(s.line(), a.to)}; said = null; return go(); }
      if(seqish(m.no) && mine && mine.at === m.no){ mine = null; said = "no"; return go(); }
      if(seqish(m.off) && seqish(m.n)) dropped = m.off + "|" + m.n;
      if(seqish(m.off) && theirs && theirs.at === m.off){ theirs = null; said = "off"; return go(); }
    },
    tell: function(){ if(mine) o.post({ask: mine}); },
    moved: function(seat, a){ var was = mine || theirs; if(B.isBack(a)) said = seat === o.seat ? "gave" : "done"; else if(!was) return; mine = theirs = null; go(); },
    words: function(){ var f = t.can(); return f.why ? null : wordsOf(s.line(), f.to); },
    state: function(){ return mine ? {asks: true} : theirs ? {asked: theirs} : said ? {said: said} : null; },
    heard: function(){ said = null; },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    stop: function(){ clearTimeout(timer); subs = []; mine = theirs = null; }
  };
  return t;
}
var SAID = {no: function(n){ return n + " said no. The game goes on."; }, off: function(n){ return n + " let it be. The game goes on."; }, done: function(n){ return n + " said yes. Your move is taken back."; }, gave: function(n){ return "The move is taken back. " + n + " plays again."; }};
var useT = function(t){ var P = root.htmPreact, b = P.useState(0); P.useEffect(function(){ return t.on(function(){ b[1](function(n){ return n + 1; }); }); }, [t]); return t.state(); };
function Ask(p){
  var P = root.htmPreact, html = P.html, st = useT(p.t), up = P.useState(false), key = st && st.asked ? "their" : st && st.asks ? "my" : "";
  P.useEffect(function(){ up[1](false); if(!key) return; var x = setTimeout(function(){ up[1](true); }, AWAKE); return function(){ clearTimeout(x); }; }, [key]);
  if(!key) return null;
  var q = st.asked;
  return html`<div class="scr bellwrap" data-b="takeback"><div class="scrim full"></div><div class="sheet bell" role="alertdialog" aria-modal="true" aria-label=${q ? p.name + " asks for a move back" : "Asking " + p.name}>
    <span class="grab"></span><h2>${q ? p.name + " asks for a move back" : "Asking " + p.name}</h2><p data-b="takeback-line">${q ? "They " + (q.line || "made a choice") + ". The game would go back to before that." : "Your move comes back if they say yes." + (p.clock ? " The clock stands still." : "")}</p>
    <div class="brow">${q ? html`<button class="btn sec" disabled=${!up[0]} data-tap data-b="takeback-no" onClick=${function(){ p.t.answer(false); }}>No, play on</button><button class="btn" disabled=${!up[0]} data-tap data-b="takeback-yes" onClick=${function(){ p.t.answer(true); }}>Let them</button>`
      : html`<button class="btn sec" data-tap data-b="takeback-off" onClick=${p.t.off}>Never mind</button>`}</div>
  </div></div>`;
}
function Row(p){
  var html = root.htmPreact.html, Ico = root.DawnUIFlow.Ico, c = p.t.can(), w = c.why ? null : p.t.words();
  return html`<button class="mrow" disabled=${!!c.why} data-tap=${c.why ? undefined : ""} data-b="row-takeback" onClick=${function(){ if(!p.t.ask()) p.onClose(); }}><${Ico} n="back"/><span class="t">Take back my move<small>${c.why || (w ? "You " + w.replace("their hero", "your hero") + ". " : "") + "The other player must say yes"}</small></span></button>`;
}
return {make: backOf, wordsOf: wordsOf, SAID: SAID, Ask: Ask, Row: Row};
});
