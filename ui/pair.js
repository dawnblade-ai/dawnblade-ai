/* ============================================================
   CRESCENDO — ui/pair.js  ·  DawnUIPair: THE CLOCK AT A RANKED TABLE BETWEEN TWO PEOPLE (docs/MULTIPLAYER.md "B4b as built"). On demand, with the
   two-phone modules (ui/lazy.js, group "net"): a visit that only plays the computer never downloads it. ui/rope.js holds what it shares with the practice clock.

     pair(o) -> k                  a table between two people (B4b; a friends' one with a clock too, B6a: `judge` null): o = {env, sess, seat, judge()|null, away(), foe(), every?}. The session measures (engine/net.js
                                   `ms`); this plays only THIS seat's default, and says and draws both clocks. The same k as above, with `them` and `judge` in its view.
                                   NOTHING STOPS IT: no menu, no picture, no hidden page. The table's story runs on your clock and is cut short at TOLD ms (ui/app.js `cut`)
     bench(j, foe) · Foe · Bench   the judge in words; their rope's plate; the card (ui/rope.css)
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root, require("./rope.js"));
  else root.DawnUIPair = factory(root, root.DawnUIRope);
})(typeof self !== "undefined" ? self : this, function(root, R){

var TOLD = 4000;          /* against a person the pictures may use this much of a decision, two of its seconds free; then the rest lands at once */
var CALLED = 3000;        /* the judge's clock is told of once it has run this long: a line that is only slow never shows it */
var held = R.held, did = R.did, mmss = R.mmss, LATE = R.LATE, OPTS = R.OPTS, EVERY = R.EVERY, useK = R.useK, Secs = R.Secs, UNIT = R.UNIT, html = (root.htmPreact || {}).html;

/* ---------------- a table with a person (B4b) ---------------- */
/* one seat's face of an open decision, as a screen draws it */
function face(K, L, id, of){
  return {burning: L.burning, n: L.burning ? L.left : null, of: L.candle ? of.candle : L.light ? K.T.LIGHT_ROPE : K.T.SHOW, candle: L.candle, candles: L.candles, id: id};
}
function pair(o){
  var env = o.env || root, K = env.DawnClock, J = env.DawnJudge, T = K.T, s = o.sess, seat = o.seat, foe = 1 - seat;
  var subs = [], ears = [], beat = null, dead = false, drawn = null, drawnKey = "", shown = null, began = false, over = false;
  var owed = null, ended = false, seen = {candles: T.CANDLES, rope: null}, long = null, last = null, calledAt = null;
  var clock = function(){ return s.clock(); };
  var ms = function(){ return Math.max(0, s.ms() - held()); };
  var say = function(kind, text){ ears.slice().forEach(function(f){ f({kind: kind, text: text}); }); };
  var cue = function(name){ var A = env.DawnUIAudio; if(!A || A.muted()) return; A.cue(name); try { if(env.navigator && env.navigator.vibrate) env.navigator.vibrate(name === "candle" ? [30, 60, 30] : 30); } catch(e){} };
  var over_ = function(){ var g = s.state(); return !g || !!g.over || over; };
  /* a line that is being picked up again answers "session is ...": not a refusal, it is asked again at the next look */
  var busy = function(why){ return /^session is/.test(why || ""); };

  /* this seat's time is gone: the plainest answer, one entry at a time (each crosses to the other phone), or the game */
  function out(v){
    var g = s.state(), c = clock(), n = c.now, why, r, more;
    if(v === "lost"){
      why = s.submit({t: "timeout"});
      if(why){ if(!busy(why) && o.fault) o.fault(why); return; }
      if(!ended){ ended = true; say("lost", c.match && c.seats[seat].left - K.seconds(c, ms()) <= 0 ? "Your " + c.of.match / 60 + " minutes are gone, so the game is lost." : "Your time ran out a third time, so the game is lost."); }
      return;
    }
    if(owed !== n.id){      /* what it will come to, on this phone's own copy: the words, and nothing else, are read off it */
      try { r = K.playDefault(g, c, K.seconds(c, ms())); } catch(e){ r = {log: []}; }
    }
    var a = J.defaultFor(g, seat);
    why = a ? s.submit(a, {isDefault: true}) : "no default";
    if(why){ if(!busy(why) && o.fault) o.fault(why); return; }
    if(owed === n.id) return;
    owed = n.id; more = T.DEFAULTS - c.seats[seat].defaults - (c.light ? 0 : 1);
    say("default", "Out of time, so the clock " + did(r.log.length ? r.log : [[seat, a]], g) + ". " + (c.light ? "" : more > 1 ? "Twice more and the game is lost." : "Once more and the game is lost."));
  }
  function look(){
    if(dead) return;
    var c = clock(), n = c && c.now;
    if(n && !over_()){
      if(last && last.id !== n.id && last.seat === seat && last.s && (!long || last.s > long.s)) long = last;
      var L = K.look(c, ms());
      last = {id: n.id, seat: n.seat, s: K.seconds(c, ms()) + n.spent, turn: s.state().turn | 0, kind: n.kind};
      if(!began){ began = true; if(!o.resumed) say("start", "This game has a clock: " + [c.rope ? c.of.turn + " seconds for a turn, " + c.of.block + " to block, " + c.of.other + " for the rest" : "", c.match ? c.of.match / 60 + " minutes each" : ""].filter(Boolean).join(", and ") + "." + (o.judge ? "" : " It stands still while one of you is away.")); }
      if(n.seat === seat && !s.pending()){
        if(L.is === "default" || L.is === "lost") out(L.is);
        else if(L.candles < seen.candles){ cue("candle"); say("candle", "Out of rope: a candle gives you " + c.of.candle + " more seconds. " + (L.candles ? "You have one more." : "It is your last.")); }
        else if(L.burning && !L.candle && seen.rope !== n.id) cue("rope");
        if(L.burning) seen.rope = n.id;
        seen.candles = L.candles;
        if(api.cut && s.ms() >= TOLD) api.cut();
      } else if(n.seat !== seat) seen.candles = c.seats[seat].candles;
    }
    draw();
  }
  function draw(){ if(view() !== shown){ shown = drawn; subs.slice().forEach(function(f){ f(); }); } }
  /* whom the judge is timing now, or that a line is down: null in every game that goes as it should */
  function bench(c){
    var t = Date.now(), j = o.judge ? o.judge() : null, far = o.away ? o.away() : 0, on = j && j.on != null && s.seq() <= j.n && !(j.on === seat && s.pending()) ? j.on : null;
    if(!o.judge) return null;      /* a friends' table has no judge: the panel of ui/friend.js says who is away */
    if(o.parted && o.parted()) return {k: "parted"};
    if(on == null) calledAt = null; else if(calledAt == null) calledAt = t;
    if(on != null && (on === seat || t - calledAt >= CALLED)) return {k: on === seat ? "you" : "foe", n: Math.max(0, Math.ceil((j.left + (j.grace || 0) - (t - j.at)) / 1000))};
    return far && t - far > 2500 ? {k: "away"} : null;
  }
  function view(){
    var c = clock(), end = over_(), n = !end && c ? c.now : null, L = n ? K.look(c, n.seat === seat ? ms() : s.ms()) : null, out_ = n && n.seat === seat && s.pending();
    var base = {burning: false, n: null, of: null, candle: false, id: null};
    var mine = n && n.seat === seat && !out_ ? face(K, L, n.id, c.of) : base, them = n && n.seat === foe ? face(K, L, n.id, c.of) : base;
    var left = function(i){ return c && c.match ? L ? L.match[i] : c.seats[i].left : null; };
    var v = {mine: mine !== base, burning: mine.burning, n: mine.n, of: mine.of, candle: mine.candle, id: mine.id, candles: mine.candles != null ? mine.candles : c ? c.seats[seat].candles : T.CANDLES, left: left(seat),
      them: {mine: them !== base, burning: them.burning, n: them.n == null ? null : Math.max(0, them.n), of: them.of, candle: them.candle, id: them.id, candles: them.candles != null ? them.candles : c ? c.seats[foe].candles : T.CANDLES, left: left(foe)},
      light: !!(c && c.light), judge: end ? null : bench(c), foe: o.foe ? o.foe() : "They"};
    var key = JSON.stringify(v);
    if(key !== drawnKey){ drawnKey = key; drawn = v; }
    return drawn;
  }
  var set = o.every || function(f, t){ return setInterval(f, t); };
  beat = set(look, EVERY); if(beat && beat.unref) beat.unref();
  if(env.document && env.document.addEventListener) env.document.addEventListener("visibilitychange", look);
  var api = {
    cut: null,      /* what ends the pictures (ui/app.js): they run on the player's clock, so they get TOLD of it and no more */
    opts: OPTS, two: true, judged: !!o.judge, look: look, view: view, clock: clock,
    submit: function(a){
      var c = clock(), n = c && c.now, h = held(), why = s.submit(a, n && n.seat === seat && h ? {ms: ms(), of: n.id} : undefined);
      if(/^out of time/.test(why || "")){ look(); why = LATE; }
      draw(); return why;
    },
    end: function(){ over = true; draw(); },
    stop: function(){ dead = true; if(beat != null && !o.every) clearInterval(beat); if(env.document && env.document.removeEventListener) env.document.removeEventListener("visibilitychange", look); },
    on: function(f){ subs.push(f); return function(){ subs = subs.filter(function(x){ return x !== f; }); }; },
    onSay: function(f){ ears.push(f); return function(){ ears = ears.filter(function(x){ return x !== f; }); }; },
    line: function(){
      var c = clock(), u = c && c.seats[seat].used; if(!u) return null;
      return "You thought " + mmss(u) + "." + (long && long.s ? " Longest: " + mmss(long.s) + ", T" + long.turn + " " + (long.kind === "other" ? "answer" : long.kind) + "." : "");
    }
  };
  return api;
}

/* the other player's rope: their cord on their seam (table.js), and who decides with the seconds left */
function Foe(p){
  var v = useK(p.k), t = v && v.them; if(!t || !t.burning || v.judge) return null;
  return html`<div class="rope-foe" data-b="rope-foe-n" role="timer"><b>${v.foe} decides</b><${Secs} v=${t}/></div>`;
}
/* THE JUDGE, IN WORDS: only when a phone has gone quiet, the line is down, or the two games disagree. It asks for nothing except a move, and covers no button */
function bench(j, foe){
  if(j.k === "foe") return {k: "The other phone has gone quiet", h: "The judge is timing " + foe, p: "If they are not back in time, you win this game. Nothing you do is needed.", n: j.n};
  if(j.k === "you") return {k: "The judge is timing you", h: "Make a move", p: "Your phone went quiet. When this runs out, the game is lost.", n: j.n};
  if(j.k === "parted") return {k: "The two phones do not agree", h: "The judge is playing it again", p: "The server goes through every move of both games. It takes a moment."};
  return {k: "The line to " + foe + " is down", h: null, p: "Both phones are calling. The clocks run on, and your moves go through the judge."};
}
function Bench(p){
  var v = useK(p.k), j = v && v.judge; if(!j) return null;
  var w = bench(j, v.foe);
  return html`<div class=${"bench " + j.k} data-b="bench" role="status"><span class="k">${w.k}</span>${w.h ? html`<h2>${w.h}</h2>` : null}<p>${w.p}</p>${w.n != null ? html`<div class="big" role="timer">${mmss(w.n)}</div>` : null}</div>`;
}

return {pair: pair, bench: bench, TOLD: TOLD, Foe: Foe, Bench: Bench};
});
